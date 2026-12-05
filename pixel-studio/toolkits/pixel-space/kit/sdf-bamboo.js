// Bamboo for the SDF renderer (kit/sdf.js), 2026-11-13 (Why Arcade "panda-energy"): a misty mountain bamboo grove as a sky
// function (layers of culms fading into mist, leaf sprays, sun shafts that can sweep), near culms as SDF objects (a clump with
// node rings and leaf sprays), a single held stalk with a bitten end and a few leaves, a mossy bank, and a leaf-litter ground.
// General: any bamboo forest, garden or panda enclosure; colours are parameters (default: jade culms in pale mist).
// Pure functions of their arguments: no clocks, no randomness (integer hashes only); `t` drives sway and the light.
import { sdfObject, sdCapsule, sdEllipsoid, sdSphere, smin, setPart, clamp01, mix, mixCol, smoothstep, hash3, noise3, fbm3, ramp3, render3d } from "./sdf.js";

const { abs, floor, sin, cos, atan2, asin, max, min, sqrt, PI } = Math;
const BAYER4 = [0, 32, 8, 40, 2, 34, 10, 42, 48, 16, 56, 24, 50, 18, 58, 26];

export const BAMBOO_LOOKS = {
  // jade culms, yellow-green new growth, pale mountain mist
  jade: { culm: [0.26, 0.6, 0.4], culmDark: [0.14, 0.4, 0.28], culmLight: [0.56, 0.84, 0.5], node: [0.82, 0.86, 0.56], leaf: [0.32, 0.68, 0.36], leafLight: [0.62, 0.9, 0.44], leafDark: [0.14, 0.4, 0.24],
    mist: [0.84, 0.93, 0.87], skyHi: [0.6, 0.86, 0.8], sun: [1.0, 0.95, 0.74] },
};

/** The grove behind everything, by view direction: mist, three layers of culms with leaf sprays, optional sun shafts.
 *  opts: look, sunA (azimuth of the light, radians), shaft 0-1 (shaft strength), sway (wind amount), density */
export function groveSky(t = 0, { look = BAMBOO_LOOKS.jade, sunA = -0.6, shaft = 0.5, sway = 1, density = 1, seed = 3 } = {}) {
  const L0 = look;
  const sky = ramp3([[0, L0.mist], [0.35, mixCol(L0.mist, L0.skyHi, 0.5)], [1, L0.skyHi]]);
  return function (dx, dy, dz, X, Y) {
    const a = atan2(dx, -dz), e = asin(max(-1, min(1, dy)));
    const bt = BAYER4[((Y & 3) << 2) | (X & 3)] / 64;
    let c = sky(clamp01((e + 0.1) / 1.0));
    // layers: far (palest, thinnest), mid, near; each a row of culms (vertical stripes in azimuth) with nodes and leaf sprays
    const layers = [[0.78, 46, 0.012], [0.55, 28, 0.02], [0.32, 16, 0.034]];
    for (let li = 0; li < 3; li++) {
      const [haze, n0, w0] = layers[li];
      const n = n0 * density;
      const sw = sin(t * 0.7 + li * 1.7) * 0.004 * sway * (1 + e);
      const u = (a + sw * (e + 0.3)) * n / PI + 100;
      const k = floor(u), f = u - k;
      let hit = null;
      for (let j = -1; j <= 1; j++) {
        const kk = k + j;
        const h = hash3(kk, li, seed, 5);
        if (h < 0.2) continue;
        const cx = 0.2 + 0.6 * hash3(kk, li, seed, 7);
        const lean = (hash3(kk, li, seed, 9) - 0.5) * 0.25;
        const w = w0 * n / PI * (0.7 + 0.6 * hash3(kk, li, seed, 11)) * (1 - e * 0.4);
        const fx = f - j - cx - lean * (e + 0.2) * 3;
        if (abs(fx) < w && e > -0.25) {
          // culm colour with a lit side and node rings
          const nodeS = 0.11 + 0.05 * hash3(kk, li, seed, 13);
          const nf = ((e + 2) / nodeS) % 1;
          let cc = fx > w * 0.3 ? L0.culmDark : fx < -w * 0.4 ? L0.culmLight : L0.culm;
          if (nf < 0.06) cc = L0.node;
          hit = cc;
        }
      }
      // leaf sprays: clumps of narrow leaves higher up
      const ln = fbm3(a * (16 + li * 8), e * (22 + li * 8), li * 7 + seed, 5, 3);
      const lowE = 0.12 + li * 0.04 + 0.12 * sin(a * (2 + li) + li);
      if (e > lowE && ln > 0.56 - (e - lowE) * 0.25) {
        const s = noise3(a * 90, e * 70, li + 2, 7);
        hit = s > 0.62 ? L0.leafLight : s < 0.4 ? L0.leafDark : L0.leaf;
      }
      if (hit) c = mixCol(hit, c, haze * (0.88 + bt * 0.24));
    }
    // ground mist and drifting bands
    const m = fbm3(a * 3 + t * 0.04, e * 10, 2, 9, 3);
    if (e < 0.2 && m > 0.5) c = mixCol(c, L0.mist, clamp01((m - 0.5) * 2.4) * (1 - max(0, e) * 4));
    // sun shafts: slanted bright bands from the light's side
    if (shaft > 0) {
      const sa = a - sunA + e * 0.5;
      const band = sin(sa * 9 + 0.7) * 0.5 + 0.5;
      const sh = smoothstep(0.82, 0.98, band) * shaft * smoothstep(-0.1, 0.3, e) * (0.6 + 0.4 * noise3(a * 3, e * 3, 1, 4));
      c = mixCol(c, L0.sun, sh * 0.45);
    }
    return c;
  };
}

/** One bamboo culm from a (base) to b (top) of radius r, with node rings; `leaves` sprays near the top; part ids from `part`. */
function culmD(x, y, z, a, b, r) {
  return sdCapsule(x, y, z, a[0], a[1], a[2], b[0], b[1], b[2], r);
}

/** A clump of near culms around `pos` (world), each with node rings and leaf sprays near the top. Good for foreground depth. */
export function bambooClump({ pos = [0, 0, 0], n = 5, height = 3.2, r = 0.045, spread = 0.35, seed = 1, t = 0, sway = 1, look = BAMBOO_LOOKS.jade, id = "clump" } = {}) {
  const culms = [];
  for (let i = 0; i < n; i++) {
    const ang = hash3(i, seed, 1, 3) * PI * 2, d = spread * sqrt(hash3(i, seed, 2, 5));
    const bx = cos(ang) * d, bz = sin(ang) * d;
    const H = height * (0.75 + 0.4 * hash3(i, seed, 3, 7));
    const lx = (hash3(i, seed, 4, 9) - 0.5) * 0.35 + sin(t * 0.8 + i) * 0.02 * sway, lz = (hash3(i, seed, 5, 2) - 0.5) * 0.35;
    culms.push({ a: [bx, 0, bz], b: [bx + lx, H, bz + lz], r: r * (0.8 + 0.4 * hash3(i, seed, 6, 4)), ns: 0.28 + 0.08 * hash3(i, seed, 7, 1), ph: hash3(i, seed, 8, 3) });
  }
  const R = spread + height * 0.3;
  return sdfObject({
    id, origin: pos, bound: [0, height * 0.6, 0, R + height * 0.6],
    map: (x, y, z) => {
      let d = 1e9, best = 0;
      for (let i = 0; i < culms.length; i++) {
        const c = culms[i];
        let dd = culmD(x, y, z, c.a, c.b, c.r);
        // node rings: slight bulges
        const u = (y / c.ns + c.ph) % 1;
        if (u < 0.05) dd -= 0.006;
        if (dd < d) { d = dd; best = i; }
        // leaf sprays near the top: flattened ellipsoids hanging off the culm
        if (y > c.b[1] * 0.55) {
          for (let k = 0; k < 3; k++) {
            const fy = c.b[1] * (0.62 + k * 0.13), s = k % 2 ? 1 : -1;
            const fx = c.a[0] + (c.b[0] - c.a[0]) * fy / c.b[1] + s * 0.16, fz = c.a[2] + (c.b[2] - c.a[2]) * fy / c.b[1] + 0.05 * s;
            const ld = sdEllipsoid(x - fx, y - fy + 0.05, z - fz, 0.2, 0.035, 0.07);
            if (ld < d) { d = ld; best = 100 + i; }
          }
        }
      }
      setPart(best);
      return d;
    },
    material: (h) => {
      const L0 = look;
      if (h.part >= 100) {
        const n = noise3(h.x * 30, h.y * 30, h.z * 30, 4);
        const c = n > 0.6 ? L0.leafLight : n < 0.35 ? L0.leafDark : L0.leaf;
        h.r = c[0]; h.g = c[1]; h.b = c[2]; h.spec = 0.1; h.wrap = 0.4;
        return;
      }
      const c = culms[h.part];
      const u = (h.ly / c.ns + c.ph) % 1;
      let col = L0.culm;
      if (u < 0.05) col = L0.node; else if (u > 0.92) col = L0.culmDark;
      const st = noise3(h.lx * 6, h.ly * 60, h.lz * 6, 2);
      if (st > 0.7) col = mixCol(col, L0.culmLight, 0.5);
      h.r = col[0]; h.g = col[1]; h.b = col[2]; h.spec = 0.35; h.shin = 24;
    },
  });
}

/** A single held or lying stalk from a to b (world), radius r, with node rings; `bite` 0-1 eats it back from b toward a;
 *  `leaves` puts a little spray at the a end. */
export function bambooStalk({ a, b, r = 0.035, bite = 0, leaves = 1, look = BAMBOO_LOOKS.jade, id = "stalk", ns = 0.22 } = {}) {
  const e = [a[0] + (b[0] - a[0]) * (1 - bite), a[1] + (b[1] - a[1]) * (1 - bite), a[2] + (b[2] - a[2]) * (1 - bite)];
  const L = sqrt((e[0] - a[0]) ** 2 + (e[1] - a[1]) ** 2 + (e[2] - a[2]) ** 2) || 1e-6;
  const dir = [(e[0] - a[0]) / L, (e[1] - a[1]) / L, (e[2] - a[2]) / L];
  const c = [(a[0] + e[0]) / 2, (a[1] + e[1]) / 2, (a[2] + e[2]) / 2];
  return sdfObject({
    id, origin: [0, 0, 0], bound: [c[0], c[1], c[2], L / 2 + 0.3],
    map: (x, y, z) => {
      let d = culmD(x, y, z, a, e, r);
      let part = 0;
      if (leaves > 0) {
        for (let k = 0; k < 3; k++) {
          const s = k - 1;
          const fx = a[0] - dir[0] * 0.06 + s * 0.09, fy = a[1] - dir[1] * 0.06 + (k === 1 ? 0.05 : -0.02), fz = a[2] - dir[2] * 0.06 + s * 0.05;
          const ld = sdEllipsoid(x - fx, y - fy, z - fz, 0.13 * leaves, 0.025, 0.05 * leaves);
          if (ld < d) { d = ld; part = 1; }
        }
      }
      setPart(part);
      return d;
    },
    material: (h) => {
      const L0 = look;
      if (h.part === 1) { const n = noise3(h.x * 40, h.y * 40, h.z * 40, 3); const cc = n > 0.55 ? L0.leafLight : L0.leaf; h.r = cc[0]; h.g = cc[1]; h.b = cc[2]; h.wrap = 0.4; return; }
      const t = ((h.x - a[0]) * dir[0] + (h.y - a[1]) * dir[1] + (h.z - a[2]) * dir[2]);
      const u = (t / ns) % 1;
      let col = u < 0.07 ? L0.node : L0.culm;
      // the bitten end: pale fibrous inside
      if (bite > 0 && t > L - 0.02) col = [0.86, 0.84, 0.62];
      h.r = col[0]; h.g = col[1]; h.b = col[2]; h.spec = 0.4; h.shin = 26;
    },
  });
}

/** A low mossy bank (a long soft mound) at pos, length l along x, height hgt, depth w; for a panda to lean back on. */
export function mossBank({ pos = [0, 0, 0], l = 2.4, hgt = 0.55, w = 1.0, seed = 2, id = "bank" } = {}) {
  return sdfObject({
    id, origin: pos, bound: [0, hgt * 0.4, 0, max(l, w) * 0.7 + hgt],
    map: (x, y, z) => {
      let d = sdEllipsoid(x, y + hgt * 0.15, z, l * 0.5, hgt, w * 0.5);
      d = smin(d, sdEllipsoid(x - l * 0.25, y + hgt * 0.3, z + w * 0.15, l * 0.35, hgt * 0.8, w * 0.45), 0.2);
      d += (noise3(x * 5, y * 5, z * 5, seed) - 0.5) * 0.05;
      setPart(1);
      return d;
    },
    material: (h) => {
      const n = fbm3(h.x * 7, h.y * 7, h.z * 7, seed + 3, 3);
      const tuft = noise3(h.x * 40, h.y * 40, h.z * 40, seed + 5);
      let c = n > 0.55 ? [0.44, 0.6, 0.38] : n > 0.42 ? [0.38, 0.54, 0.34] : [0.5, 0.52, 0.36];
      if (tuft > 0.72) c = [0.62, 0.74, 0.44]; else if (tuft < 0.2) c = [0.28, 0.42, 0.28];
      if (h.ny < 0.3 && n < 0.45) c = [0.46, 0.4, 0.3];
      h.r = c[0]; h.g = c[1]; h.b = c[2]; h.spec = 0.02; h.wrap = 0.3;
    },
  });
}

/** Ground: leaf litter (old bamboo leaves, straw and olive), moss patches, a few fallen culm pieces as stripes. */
export function groveGround(h) {
  const n = fbm3(h.x * 5, h.z * 5, 1, 3, 3);
  const leaf = noise3(h.x * 34, h.z * 34, 2, 5);
  let c = n > 0.56 ? [0.34, 0.6, 0.34] : n > 0.42 ? [0.46, 0.58, 0.32] : [0.62, 0.56, 0.34];
  if (leaf > 0.72) c = [0.78, 0.7, 0.4]; else if (leaf < 0.2) c = [0.24, 0.42, 0.26];
  h.r = c[0]; h.g = c[1]; h.b = c[2]; h.spec = 0;
}

const demoScene = (objs, cam, t) => ({ camera: cam, light: { dir: [0.5, 0.8, 0.5] }, sky: groveSky(t), objects: objs });
export const meta = [
  { name: "sdfBamboo.groveSky", tags: ["3d", "sdf", "sky", "forest", "bamboo", "mist"], params: { sunA: "rad", shaft: "0-1", sway: "0-1", density: "x" },
    demo: { w: 90, h: 120, draw: (g, t) => { render3d(g.fb, demoScene([bambooClump({ pos: [0.6, 0, -1.2], t })], { pos: [0, 1.2, 3], target: [0, 1.4, 0], fov: 50 }, t)); } } },
  { name: "sdfBamboo.bambooStalk", tags: ["3d", "sdf", "prop", "bamboo", "plant"], params: { a: "[x,y,z]", b: "[x,y,z]", bite: "0-1", leaves: "0-1" } },
  { name: "sdfBamboo.mossBank", tags: ["3d", "sdf", "terrain", "moss"], params: { l: "length", hgt: "height", w: "depth" } },
];
