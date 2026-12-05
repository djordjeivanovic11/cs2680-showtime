// A frozen lake for the SDF renderer (kit/sdf.js): clear black lake ice with white gas bubbles frozen inside it at many depths
// (seen through the ice with parallax, so they sit IN the ice, not on it), stacked bubble columns, hairline cracks, snow dust,
// open holes (dark water, bubbling or still) and a snowy shore beyond an elliptical shoreline; plus a blue-hour winter sky.
//
// Units: metres, y up. Pure functions of their arguments (t in seconds, integer hashes): no clocks, no randomness.
//
//   lakeIce({ y, seed, t, reflect, shore, holes, stacks, bubbles, cellSize, depth, snow, cracks, tint })  -> groundPlane
//        reflect(dx, dy, dz) -> [r,g,b]: the sky seen in the ice (pass the scene's sky); shore: { cx, cz, rx, rz } (snow outside);
//        holes: [{ x, z, r, boil 0-1, rim 0-1 }] open water; stacks: [{ x, z, n, r, dz, top }] hand-placed bubble columns
//        (n discs, radius r, depth step dz, first disc at depth top); bubbles: 0-1 density of the random frozen bubbles
//   lakeIceAt(ice, x, z) -> "ice" | "hole" | "shore"     (where a point lies, for props and effects)
//   blueHourSky({ zenith, mid, horizon, glow, glowDir, stars, seed, pxAngle, t }) -> sky(dx, dy, dz): deep cobalt overhead,
//        a pale ice-cyan band at the horizon, a faint low glow where the sun has set (cool, never purple or peach), sparse stars
//   holeBubbles({ x, z, r, t, n, seed }) -> { n, x, y, z, r } sphere arrays for render3d spheres (bubbles breaking a hole's surface)
import { groundPlane, hash3, noise3, fbm3, voronoi2, vor, clamp01, mixCol, smoothstep } from "./sdf.js";

const { sqrt, abs, min, max, floor, exp, sin, cos, PI } = Math;
const N_ICE = 1.31;

/** The random frozen bubbles of one depth layer at (x, z): returns 0 (none) or a 0-1 coverage with the disc's radial position. */
function layerDisc(x, z, cell, k, seed, density, out) {
  const cx = floor(x / cell), cz = floor(z / cell);
  const h = hash3(cx, cz, k, seed);
  if (h > density) return 0;
  const ox = (hash3(cx, cz, k, seed + 1) * 0.6 + 0.2) * cell, oz = (hash3(cx, cz, k, seed + 2) * 0.6 + 0.2) * cell;
  const r = cell * (0.08 + 0.22 * hash3(cx, cz, k, seed + 3) ** 2);
  const dx = x - (cx * cell + ox), dz = z - (cz * cell + oz);
  const q = (dx * dx + dz * dz) / (r * r);
  if (q >= 1) return 0;
  out.q = q; out.r = r; out.dx = dx / r; out.dz = dz / r;
  return 1;
}

/** Clear black ice with frozen bubbles, cracks and snow dust; holes of open water; snow beyond the shore. */
export function lakeIce({ y = 0, seed = 11, t = 0, reflect = null, shore = null, holes = [], stacks = [], bubbles = 0.55, cellSize = 0.32, depth = 0.6,
  snow = 0.35, cracks = 0.5, tint = [0.025, 0.06, 0.1], cover = 0, maxDist = 600 } = {}) {
  const disc = { q: 0, r: 0, dx: 0, dz: 0 };
  return groundPlane({
    y, maxDist,
    material: (h) => {
      const x = h.x, z = h.z;
      // the snowy shore
      if (shore) {
        const e = ((x - shore.cx) / shore.rx) ** 2 + ((z - shore.cz) / shore.rz) ** 2;
        const wob = 0.06 * (noise3(x * 0.3, 0, z * 0.3, seed + 9) - 0.5);
        if (e > 1 + wob) {
          const n = fbm3(x * 0.2, 0, z * 0.2, seed, 3);
          const c = mixCol([0.8, 0.86, 0.94], [0.97, 0.98, 1], n);
          h.r = c[0]; h.g = c[1]; h.b = c[2]; h.spec = 0.12; h.rim = 0.4;
          if (hash3(floor(x * 30), floor(z * 30), 0, seed + 1) > 0.996 && h.px < 0.05) { h.er = 0.25; h.eg = 0.3; h.eb = 0.35; }
          return;
        }
      }
      // open holes
      for (let i = 0; i < holes.length; i++) {
        const o = holes[i];
        const d = sqrt((x - o.x) ** 2 + (z - o.z) ** 2);
        const rr = o.r * (1 + 0.35 * (noise3(x * 9, 0, z * 9, seed + i) - 0.5));
        if (d < rr) {
          const boil = o.boil ?? 0;
          // dark water with slow rings; bubbles break the surface as bright blips when boiling
          const ring = 0.5 + 0.5 * sin(d * 40 - t * 6 * (0.3 + boil));
          let c = mixCol([0.02, 0.05, 0.07], [0.05, 0.1, 0.13], ring * 0.6);
          if (reflect) { const s = reflect(-h.vx, abs(h.vy), -h.vz); c = mixCol(c, s, 0.35); }
          if (boil > 0) {
            const bx = floor(x / 0.05), bz = floor(z / 0.05), ph = hash3(bx, bz, 0, seed + 31);
            const pop = (t * (1.5 + 2.5 * boil) + ph * 7) % 1;
            const fx = x / 0.05 - bx - 0.5, fz = z / 0.05 - bz - 0.5, rq = fx * fx + fz * fz, rb = 0.12 + 0.2 * (1 - pop * 4);
            if (hash3(bx, bz, 1, seed + 31) < 0.35 * boil && pop < 0.25 && rq < rb * rb) c = mixCol(c, [0.85, 0.95, 1], 0.8);
          }
          h.r = c[0]; h.g = c[1]; h.b = c[2]; h.spec = 0.9; h.shin = 60; h.rim = 0;
          return;
        }
        // a slushy white rim round the hole
        const rim = (o.rim ?? 1) * clamp01(1 - (d - rr) / (o.r * 0.35));
        if (rim > 0.02) {
          const c = mixCol([0.5, 0.6, 0.68], [0.9, 0.95, 1], rim * (0.6 + 0.4 * noise3(x * 12, 0, z * 12, seed + 4)));
          if (rim + 0.5 * (noise3(x * 14, 0, z * 14, seed + 6) - 0.5) > 0.45) { h.r = c[0]; h.g = c[1]; h.b = c[2]; h.spec = 0.3; return; }
        }
      }
      // snow-covered ice (cover > 0): white with soft drifts, dark wet ice in a ring round each hole
      if (cover > 0) {
        let wet = 0;
        for (let i = 0; i < holes.length; i++) { const o = holes[i]; const d = sqrt((x - o.x) ** 2 + (z - o.z) ** 2); wet = max(wet, clamp01(1 - (d - o.r) / (o.r * 1.4))); }
        const dr = fbm3(x * 0.12, 0, z * 0.35, seed + 3, 3);
        let c = mixCol([0.78, 0.85, 0.94], [0.97, 0.98, 1], dr);
        const k = cover * (1 - smoothstep(0.35, 0.75, wet + 0.25 * (noise3(x * 3, 0, z * 3, seed + 4) - 0.5)));
        c = mixCol([0.1, 0.16, 0.22], c, k);
        if (k > 0.5) {
          h.r = c[0]; h.g = c[1]; h.b = c[2]; h.spec = 0.1; h.rim = 0.4;
          if (hash3(floor(x * 30), floor(z * 30), 0, seed + 1) > 0.997 && h.px < 0.05) { h.er = 0.25; h.eg = 0.3; h.eb = 0.35; }
          return;
        }
      }
      // clear black ice: the view ray refracts into the ice; frozen bubbles at depth d are found where the refracted ray reaches d
      const vx = h.vx, vy = abs(h.vy) + 1e-3, vz = h.vz;
      const sx = -vx / N_ICE, sz = -vz / N_ICE, sy = sqrt(max(0.05, 1 - (sx * sx + sz * sz)));
      let c = tint.slice();
      // the sky reflected in the polished ice, stronger at grazing angles (Fresnel)
      const fres = 0.03 + 0.75 * (1 - vy) ** 5;
      if (reflect) { const s = reflect(-vx, vy, -vz); c = mixCol(c, s, fres); }
      // soft depth glow so the ice is never a flat black
      const dg = fbm3(x * 0.6, 0, z * 0.6, seed + 5, 3);
      c = [c[0] * (0.8 + 0.4 * dg), c[1] * (0.8 + 0.4 * dg), c[2] * (0.85 + 0.35 * dg)];
      let found = false;
      // hand-placed stacks (columns of discs going down)
      for (let i = 0; i < stacks.length && !found; i++) {
        const S = stacks[i];
        const n = S.n ?? 6, step = S.dz ?? 0.06, top = S.top ?? 0.03;
        for (let k = 0; k < n; k++) {
          const d = top + k * step;
          const px = x + (sx / sy) * d, pz = z + (sz / sy) * d;
          const r = (S.r ?? 0.12) * (1 - 0.06 * k) * (0.85 + 0.3 * hash3(i, k, 0, seed + 41));
          const jx = (hash3(i, k, 1, seed + 41) - 0.5) * r * 0.5, jz = (hash3(i, k, 2, seed + 41) - 0.5) * r * 0.5;
          const q = ((px - S.x - jx) ** 2 + (pz - S.z - jz) ** 2) / (r * r);
          if (q < 1) {
            const fade = exp(-d * 1.6);
            // a frozen gas pancake: bright white, a little bluer toward its rim, a crisp darker edge line
            const cc = q > 0.86 ? [0.55, 0.7, 0.82] : mixCol([0.99, 1, 1], [0.78, 0.88, 0.95], q * q);
            c = mixCol(c, cc, 0.94 * fade + 0.06);
            h.spec = 0.2; h.shin = 40;
            // the gas pancakes catch the sky light and glow white in the black ice
            const gl = (q > 0.86 ? 0.12 : 0.42) * fade;
            h.er = gl * 0.92; h.eg = gl * 0.97; h.eb = gl;
            found = true; break;
          }
        }
      }
      // the random frozen bubbles: a few layers, nearest first
      if (!found && bubbles > 0) {
        for (let k = 0; k < 6; k++) {
          const d = 0.02 + (k / 5) * depth;
          const px = x + (sx / sy) * d, pz = z + (sz / sy) * d;
          const cell = cellSize * (0.7 + 0.15 * k);
          if (cell / h.px < 2.2) continue;
          if (layerDisc(px, pz, cell, k, seed, bubbles * 0.5, disc)) {
            const fade = exp(-d * 2.2);
            const cc = disc.q > 0.86 ? [0.5, 0.64, 0.78] : mixCol([0.95, 0.98, 1], [0.7, 0.82, 0.92], disc.q * disc.q);
            c = mixCol(c, cc, 0.85 * fade);
            const gl = (disc.q > 0.86 ? 0.08 : 0.3) * fade;
            h.er = gl * 0.92; h.eg = gl * 0.97; h.eb = gl;
            found = true; break;
          }
        }
      }
      // hairline cracks (white planes going down into the ice)
      if (cracks > 0) {
        const f1 = voronoi2(x * 0.7, z * 0.7, seed + 7, 0.95);
        const edge = (vor.f2 - f1) * 0.5 / 0.7;            // metres to the nearest cell edge
        if (edge < h.px * 0.6 + 0.003 && hash3(floor(vor.id * 1e6), 0, 0, seed + 8) < cracks) c = mixCol(c, [0.82, 0.9, 0.96], 0.5);
      }
      // a dusting of snow in drifts
      if (snow > 0) {
        const s = smoothstep(0.7 - 0.25 * snow, 0.78 - 0.2 * snow, fbm3(x * 0.5 + 3, 0, z * 1.4, seed + 2, 4));
        if (s > 0) { c = mixCol(c, [0.86, 0.91, 0.97], s * 0.92); if (s > 0.6) h.spec = 0.12; }
      }
      h.r = c[0]; h.g = c[1]; h.b = c[2];
      if (!found && h.spec === 0) { h.spec = 0.12; h.shin = 90; }
      h.rim = 0.2;
    },
  });
}

/** Where a point lies on the lake: "shore", "hole" or "ice". */
export function lakeIceAt({ shore = null, holes = [] } = {}, x, z) {
  if (shore && ((x - shore.cx) / shore.rx) ** 2 + ((z - shore.cz) / shore.rz) ** 2 > 1) return "shore";
  for (const o of holes) if ((x - o.x) ** 2 + (z - o.z) ** 2 < o.r * o.r) return "hole";
  return "ice";
}

/**
 * Blue hour after a winter sunset: deep cobalt overhead, a lighter blue in the middle, a pale ice-cyan band at the horizon and a soft
 * cool-white glow low where the sun went down. Sparse stars high up. Warm-ink based shadows elsewhere; never purple, never peach.
 */
export function blueHourSky({ zenith = [0.05, 0.12, 0.3], mid = [0.16, 0.32, 0.56], horizon = [0.62, 0.8, 0.9], glow = [0.86, 0.93, 0.95], glowDir = [0.7, 0, -0.7],
  stars = 0.012, seed = 5, pxAngle = 0.003, t = 0 } = {}) {
  const gl = sqrt(glowDir[0] ** 2 + glowDir[2] ** 2) || 1;
  const gx = glowDir[0] / gl, gz = glowDir[2] / gl;
  const Ns = max(8, floor(1 / pxAngle));
  return (dx, dy, dz) => {
    const el = dy;
    let c = el > 0.18 ? mixCol(mid, zenith, smoothstep(0.18, 0.8, el)) : mixCol(horizon, mid, smoothstep(-0.03, 0.18, el));
    const hl = sqrt(dx * dx + dz * dz) || 1;
    const al = (dx * gx + dz * gz) / hl;
    const g = max(0, al) ** 3 * exp(-max(0, el) * 7);
    c = mixCol(c, glow, g * 0.75);
    // thin high cloud streaks, faint
    const cl = smoothstep(0.55, 0.8, fbm3(dx * 3, dy * 9, dz * 3, seed + 3, 3)) * smoothstep(0.05, 0.25, el) * (1 - smoothstep(0.5, 0.8, el));
    c = mixCol(c, [c[0] * 1.25 + 0.04, c[1] * 1.2 + 0.04, c[2] * 1.1 + 0.03], cl * 0.6);
    if (el > 0.25 && stars > 0) {
      const u = floor((dx / (abs(dy) + 0.5) + 2) * Ns), v = floor((dz / (abs(dy) + 0.5) + 2) * Ns);
      const hs = hash3(u, v, 3, seed);
      if (hs < stars * smoothstep(0.25, 0.7, el)) {
        const k = hash3(u, v, 4, seed);
        const tw = 0.7 + 0.3 * sin(t * (2 + 3 * k) + hs * 911);
        c = mixCol(c, [0.95, 0.97, 1], (0.35 + 0.65 * k * k) * tw);
      }
    }
    return c;
  };
}

/** Bubbles breaking the surface of an open hole: sphere arrays for render3d's spheres (each rises, swells and pops). */
export function holeBubbles({ x = 0, z = 0, y = 0, r = 0.3, t = 0, n = 10, seed = 3, size = 0.035 } = {}) {
  const X = [], Y = [], Z = [], R = [];
  for (let i = 0; i < n; i++) {
    const per = 0.6 + hash3(i, 0, 0, seed) * 0.9;
    const ph = ((t / per) + hash3(i, 1, 0, seed)) % 1;
    const life = ph < 0.8 ? ph / 0.8 : 1;
    const a = hash3(i, 2, floor(t / per + hash3(i, 1, 0, seed)), seed) * PI * 2, rr = sqrt(hash3(i, 3, floor(t / per + hash3(i, 1, 0, seed)), seed)) * r * 0.8;
    const s = size * (0.5 + hash3(i, 4, 0, seed)) * (ph < 0.8 ? 0.4 + 0.6 * life : 1.2 - (ph - 0.8) * 5);
    if (s <= 0.002) continue;
    X.push(x + cos(a) * rr); Y.push(y + s * 0.3); Z.push(z + sin(a) * rr); R.push(s);
  }
  return { n: X.length, x: X, y: Y, z: Z, r: R };
}

export const meta = [
  { id: "sdf-lakeice.lakeIce", tags: ["ice", "lake", "frozen", "winter", "bubbles", "methane", "ground"], params: { holes: "[{x,z,r,boil}]", stacks: "[{x,z,n,r,dz,top}]", bubbles: "0-1", shore: "{cx,cz,rx,rz}" }, note: "clear black lake ice with frozen bubble stacks seen in depth (parallax), cracks, snow dust, open holes, a snowy shore" },
  { id: "sdf-lakeice.blueHourSky", tags: ["sky", "dusk", "blue hour", "winter", "stars"], params: { glowDir: "[x,y,z]", stars: "0-1" }, note: "blue hour after a winter sunset: cobalt, ice-cyan horizon, a cool glow low; never purple or peach" },
  { id: "sdf-lakeice.holeBubbles", tags: ["bubbles", "water", "hole", "boil"], params: { r: "m", n: "int" }, note: "bubbles breaking the surface of an open hole (sphere arrays)" },
];
