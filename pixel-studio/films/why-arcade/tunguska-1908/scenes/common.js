// Shared world code of "what blew up over siberia in 1908?": a fallen larch forest in honey morning light, 19 years after the blast.
// 1 unit = 1 m near the camera; the middle (where the trees still stand) is at the world's origin and every fallen trunk points away
// from it. Distances between the camp, the opening trunk and the middle are squeezed (research/ledger.md, stylised). Every shot is lit
// 3D (kit/sdf.js render3d + bloom + vignette); words and arrows are the vector layer's (scenes/art.js).
import { render3d, sdfObject, groundPlane, sdBox, sdRoundBox, sdCylinder, sdCapsule, sdRoundCone, sdSphere, sdEllipsoid, setPart, clamp01, mixCol, mix, orbit,
  noise3, fbm3, hash3, smoothstep } from "../../../../toolkits/pixel-space/kit/sdf.js";
import { bloom, vignette } from "../../../../toolkits/pixel-space/kit/lit.js";
import { projectPoint } from "../../../../toolkits/pixel-space/kit/sdf-planet.js";
import { spruceForest } from "../../../../toolkits/pixel-space/kit/sdf-winter.js";
import { explorer } from "./explorer.js";

const { sin, cos, abs, min, max, floor, sqrt, atan2, PI } = Math;
export const W = 360, H = 640, TAU = PI * 2;
export const ease = {
  out: (u) => 1 - (1 - u) ** 3, in: (u) => u * u * u, inOut: (u) => (u < 0.5 ? 4 * u * u * u : 1 - (-2 * u + 2) ** 3 / 2),
  back: (u) => { const c1 = 1.7, c3 = c1 + 1; return 1 + c3 * (u - 1) ** 3 + c1 * (u - 1) ** 2; },
};
export const seg = (t, a, b) => clamp01((t - a) / (b - a));
export const lerp = (a, b, u) => a + (b - a) * u;
export const lerp3 = (a, b, u) => [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u)];
export const cam = (target, r, az, el, fov = 40, roll = 0) => ({ pos: orbit(target, r, az, el), target, fov, roll });
export const toOut = (camera, p) => { const P = projectPoint(camera, W, H, p); return P ? { x: P.x * 3, y: P.y * 3, s: P.scale * 3 } : null; };
export const blinkAt = (t, seed = 0) => { const k = (t + seed * 1.37) % 3.3; return k > 3.12 ? 1 : 0; };

// ---------- the places ----------
export const MID_R = 17;                    // inside this radius of the origin the trees still stand, stripped
export const HOME = [0, 62];                // the big trunk of frame one (x, z)
export const CAMP = [16, 84];               // the camp
export const PIT = [CAMP[0] - 3.5, CAMP[1] + 6.5, 1.4];        // where the searcher digs (x, z, radius)
export const HOME_Y = 1.13;                 // the top of that trunk where the searcher stands
export const HERO_HOME = [HOME[0] + 0.25, HOME_Y, HOME[1] + 2.2];
export const S = 6;                         // the fallen forest's grid, metres

// ---------- sky and light ----------
/** Honey sky: straw at the edge, honey above it, resin brown overhead (the white live number reads against it); three misty ridges. */
export function amberSky(t = 0, { flash = 0, seed = 5, ridges = 1 } = {}) {
  const hor = [1, 0.62, 0.22], mid = [0.82, 0.34, 0.12], zen = [0.3, 0.1, 0.06];
  return (dx, dy, dz) => {
    let c = dy < 0.2 ? mixCol(hor, mid, smoothstep(0, 0.2, dy)) : mixCol(mid, zen, smoothstep(0.2, 0.56, dy));
    if (dy < 0) c = hor;
    const a = atan2(dx, -dz);
    if (dy > 0.03) {                                  // long thin morning clouds, lit from below
      const k = 1 / (dy + 0.22), n = fbm3(dx * k * 1.5 + t * 0.006, dz * k * 4.2, 1.3, seed, 4);   // the sky as a flat ceiling: streaks, no pole overhead
      const m = smoothstep(0.5, 0.7, n) * smoothstep(0.03, 0.12, dy) * (1 - 0.45 * smoothstep(0.3, 0.8, dy));
      c = mixCol(c, mixCol([1, 0.55, 0.2], [1, 0.82, 0.45], smoothstep(0.55, 0.8, n)), 0.8 * m);
    }
    const s = dx * -0.5 + dy * 0.24 - dz * 0.83;      // a low sun in the mist, ahead and to the left
    if (s > 0.9) c = mixCol(c, [1, 0.9, 0.55], smoothstep(0.88, 0.995, s) * 0.95);
    if (ridges && dy < 0.2) {
      for (let i = 0; i < 3; i++) {                   // far to near: paler to darker, the nearest with tree tops
        const top = 0.035 + 0.03 * (2 - i) + 0.05 * (fbm3(a * (2.2 + i * 1.6), i * 3.1, 0.4, seed + i, 3) - 0.35) + (i === 2 ? 0.006 * noise3(a * 150, 1, 2, seed) : 0.002 * noise3(a * 90, i, 2, seed));
        if (dy < top) { const tx = noise3(a * (60 + 50 * i), dy * 220, i, seed + 9); c = mixCol([[0.85, 0.45, 0.2], [0.6, 0.27, 0.12], [0.36, 0.14, 0.07]][i], hor, 0.3 * smoothstep(top, 0, dy)); if (i && tx > 0.6) c = [c[0] * 0.9, c[1] * 0.9, c[2] * 0.86]; }
      }
    }
    if (flash > 0) c = mixCol(c, [1, 1, 0.96], clamp01(flash));
    return c;
  };
}
export function morningLight(k = 1) {
  return { dir: [0.5, 0.62, 0.6], color: [1.5 * k, 1.3 * k, 0.98 * k], ambSky: [0.55, 0.36, 0.26], ambGround: [0.34, 0.2, 0.12],
    rimDir: [-0.5, 0.35, -0.8], rimColor: [1.3, 1.05, 0.7], shadowK: 7, bands: 3 };
}
export const OUTLINE = { mul: 0.42, tint: [0.16, 0.09, 0.03] };
export const FOG = [0.88, 0.46, 0.2];

// ---------- the ground ----------
/** Bog ground: moss, straw grass and bare peat in patches, puddles that hold the sky, ash near the middle, the dug pit, and far off the
 *  pale streaks of trunks too small to model. */
export function bogGround({ pit = 0, green = 0, river = null, maxDist = 520 } = {}) {
  return groundPlane({ y: 0, maxDist, material: (h) => {
    const x = h.x, z = h.z, r = sqrt(x * x + z * z);
    const n = fbm3(x * 0.07, 0, z * 0.07, 11, 4), n2 = noise3(x * 0.9, 0, z * 0.9, 4), n3 = noise3(x * 3.1, 0.5, z * 3.1, 9);
    let c = mixCol([0.4, 0.29, 0.14], [0.56, 0.5, 0.2], smoothstep(0.34, 0.56, n));
    c = mixCol(c, [0.84, 0.66, 0.3], smoothstep(0.5, 0.74, n + 0.25 * (n2 - 0.5)));
    if (green) c = mixCol(c, [0.34, 0.54, 0.2], 0.8 * green);
    const k = 0.86 + 0.28 * n2; c = [c[0] * k, c[1] * k, c[2] * k];
    if (h.px < 0.05) {                                 // tufts of grass and dark sedge
      const gx = floor(x * 2.6), gz = floor(z * 2.6), hh = hash3(gx, gz, 0, 5);
      const ux = x * 2.6 - gx - 0.5, uz = z * 2.6 - gz - 0.5;
      if (hh > 0.6 && abs(ux + uz * (hh - 0.8)) < 0.07 && abs(uz) < 0.2 + 0.2 * hh) c = hh > 0.84 ? [0.93, 0.78, 0.4] : [0.33, 0.36, 0.13];
    } else if (h.px < 0.4 && !green) {                 // further off: the fallen trunks as pale streaks pointing away from the middle
      const a = atan2(z, x), sd = noise3(a * 70, r * 0.11, 3, 21);
      if (sd > 0.63 && r > MID_R + 4) c = mixCol(c, [0.8, 0.74, 0.62], 0.75 * (1 - smoothstep(0.15, 0.4, h.px)));
    }
    const pud = fbm3(x * 0.11 + 7, 0, z * 0.11, 23, 3);
    if (pud > 0.66 && !green) { const u = smoothstep(0.66, 0.7, pud); c = mixCol(c, [0.86, 0.74, 0.5], 0.85 * u); h.spec = 0.8 * u; h.shin = 40; }
    if (r < MID_R + 10 && !green) c = mixCol(c, [0.3, 0.24, 0.17], 0.6 * (1 - smoothstep(MID_R - 4, MID_R + 10, r)));   // ash and bare soil in the middle
    if (river) {                                       // a slow river (the 1908 forest)
      const d = abs(x - river[0] - 9 * sin(z * 0.03) - 4 * sin(z * 0.11 + 1)) / river[1];
      if (d < 1) { const rp = noise3(x * 0.4, t0 * 0, z * 1.6, 31); c = mixCol([0.5, 0.56, 0.44], [0.98, 0.86, 0.6], smoothstep(0.5, 0.8, rp)); h.spec = 0.9; h.shin = 50; }
      else if (d < 1.25) c = [0.72, 0.6, 0.36];
    }
    if (pit > 0) {
      const d = max(abs(x - PIT[0]), abs(z - PIT[1]) * 1.25) / (PIT[2] * pit);   // a dug test pit, square-cut, not a round crater
      if (d < 1) c = mixCol([0.15, 0.1, 0.05], [0.3, 0.2, 0.1], smoothstep(0.3, 1, d) * (0.6 + 0.4 * n3));
      else if (d < 1.7) c = mixCol([0.56, 0.4, 0.2], c, smoothstep(1.25, 1.7, d + 0.2 * (n2 - 0.5)));
    }
    h.r = c[0]; h.g = c[1]; h.b = c[2];
  } });
}
const t0 = 0;

// ---------- the fallen forest ----------
const cellTrunk = (ix, iz, seed, out) => {
  const cx = (ix + 0.5) * S + (hash3(ix, iz, 1, seed) - 0.5) * S * 0.5, cz = (iz + 0.5) * S + (hash3(ix, iz, 2, seed) - 0.5) * S * 0.5;
  const r = sqrt(cx * cx + cz * cz);
  // review 2026-11-14 (reference: the 1927-1968 expedition photos): long whole trunks, 12-17 m, combed away from the middle with
  // little scatter, root plates toward the middle; few snapped stumps
  const L = 12 + 5 * hash3(ix, iz, 4, seed);
  if (r - 0.35 * L < MID_R + 1.5) return false;
  const a = atan2(cz, cx) + (hash3(ix, iz, 3, seed) - 0.5) * 0.26;
  out.dx = cos(a); out.dz = sin(a); out.L = L; out.kind = hash3(ix, iz, 5, seed) < 0.94 ? 1 : 2;
  out.rx = cx - out.dx * L * 0.35; out.rz = cz - out.dz * L * 0.35; out.ra = 0.24 + 0.16 * hash3(ix, iz, 6, seed); out.lift = 0.7 * hash3(ix, iz, 7, seed) ** 2;
  out.cx = cx; out.cz = cz;
  return true;
};
/** The fallen forest round `focus` ([x, z]): one trunk a grid cell, lying away from the middle, its root plate at the near end, broken
 *  stubs of branches, here and there a snapped stump. clear: [[x, z, r], ...] kept free (the camp, the hero's trunk). */
export function fallenForest({ focus = HOME, radius = 64, clear = [], seed = 8, id = "fallen" } = {}) {
  const T = {};
  const map = (x, y, z) => {
    if (y > 2.4) { setPart(0); return y - 2.0; }
    const ix0 = floor(x / S), iz0 = floor(z / S);
    let d = S * 0.75, p = 0;
    for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) {
      const ix = ix0 + a, iz = iz0 + b;
      if (!cellTrunk(ix, iz, seed, T)) continue;
      let skip = false;
      for (let i = 0; i < clear.length; i++) {           // the whole trunk, not only its cell centre, keeps out of a cleared spot
        const qx = clear[i][0] - T.rx, qz = clear[i][1] - T.rz, u = Math.max(0, Math.min(T.L, qx * T.dx + qz * T.dz));
        if ((qx - T.dx * u) ** 2 + (qz - T.dz * u) ** 2 < clear[i][2] ** 2) { skip = true; break; }
      }
      if (skip) continue;
      if (T.kind === 2) {                              // a snapped stump with a splintered top
        const sx = x - T.cx, sz = z - T.cz, top = 0.9 + 0.8 * T.lift + 0.25 * noise3(x * 5, 1, z * 5, seed);
        const e = max(sqrt(sx * sx + sz * sz) - T.ra * 1.1 - 0.12 * max(0, 0.4 - y), y - top);
        if (e < d) { d = e; p = 3; }
        continue;
      }
      const tx = T.rx + T.dx * T.L, tz = T.rz + T.dz * T.L;
      let e = sdRoundCone(x, y, z, T.rx, T.ra * 0.9, T.rz, tx, T.ra * 0.5 + T.lift, tz, T.ra, T.ra * 0.42);
      if (e < d) { d = e; p = 1; }
      const al = (x - T.rx) * T.dx + (z - T.rz) * T.dz, ac = -(x - T.rx) * T.dz + (z - T.rz) * T.dx;
      e = sdEllipsoid(al + 0.1, y - 0.35, ac, 0.14, 0.5 + T.ra, 0.55 + T.ra) + 0.16 * noise3(x * 3.5, y * 3.5, z * 3.5, seed) + 0.05 * sin(atan2(y - 0.35, ac) * 7);   // ragged torn roots if (e < d) { d = e; p = 2; }   // the root plate, torn out of the bog
      const s1 = T.L * 0.42, s2 = T.L * 0.68;         // two broken stubs of branches
      e = min(sdCapsule(al, y, ac, s1, T.ra, 0, s1 + 0.25, T.ra + 0.75, 0.3, 0.06), sdCapsule(al, y, ac, s2, T.ra * 0.8 + T.lift * 0.6, 0, s2 + 0.2, T.ra + 0.5 + T.lift * 0.6, -0.42, 0.05)); if (e < d) { d = e; p = 1; }
    }
    setPart(p); return d;
  };
  return sdfObject({ id, map, bound: [focus[0], 0.5, focus[1], radius], material: trunkMaterial(seed), minPx: 0.4 });
}
function trunkMaterial(seed) {
  return (h) => {
    const r = sqrt(h.x * h.x + h.z * h.z), a = atan2(h.z, h.x);
    let c;
    if (h.part === 2) {                                // roots and the peat they hold
      const n = noise3(h.x * 13, h.y * 4, h.z * 13, seed + 2);
      c = n > 0.7 ? [0.36, 0.26, 0.15] : n < 0.34 ? [0.14, 0.09, 0.05] : [0.22, 0.14, 0.08];
    } else if (h.part === 3) {
      c = h.ny > 0.5 ? [0.92, 0.8, 0.56] : mixCol([0.5, 0.42, 0.32], [0.72, 0.66, 0.56], noise3(a * 360, h.y * 1.5, 1, seed));
    } else {                                           // weathered wood: long grain along the trunk, cracks, knots, a bleached top, moss low down
      const g = noise3(a * 420, r * 0.3, h.y * 7, seed), g2 = noise3(a * 1300, r * 0.45, h.y * 22, seed + 1);
      c = mixCol([0.6, 0.55, 0.47], [0.86, 0.82, 0.72], g);
      if (g2 < 0.3 && h.px < 0.04) c = [0.4, 0.34, 0.27];
      if (noise3(a * 100, r * 1.6, h.y * 2, seed + 5) > 0.8) c = [0.36, 0.28, 0.2];
      const top = smoothstep(0.2, 0.8, h.ny); c = mixCol(c, [0.97, 0.93, 0.8], 0.35 * top);
      const moss = (1 - smoothstep(0.12, 0.5, h.y)) * smoothstep(0.45, 0.6, noise3(h.x * 1.3, 2, h.z * 1.3, seed + 3)); c = mixCol(c, [0.5, 0.52, 0.2], 0.8 * moss);
    }
    h.r = c[0]; h.g = c[1]; h.b = c[2]; h.wrap = 0.15; h.rim = 0.6;
  };
}
/** One big fallen trunk (the one the searcher stands on): from `root` to `tip` ([x, z]), radius r. */
export function bigTrunk({ root = [HOME[0] - 0.4, HOME[1] - 3.2], tip = [HOME[0] + 0.9, HOME[1] + 8.5], r = 0.62, id = "bigtrunk", seed = 8 } = {}) {
  const L = Math.hypot(tip[0] - root[0], tip[1] - root[1]), dx = (tip[0] - root[0]) / L, dz = (tip[1] - root[1]) / L;
  return sdfObject({ id, bound: [(root[0] + tip[0]) / 2, 0.8, (root[1] + tip[1]) / 2, L * 0.62 + 1.6], material: trunkMaterial(seed), minPx: 0.4,
    map: (x, y, z) => {
      let d = sdRoundCone(x, y, z, root[0], r * 0.95, root[1], tip[0], r * 0.8, tip[1], r, r * 0.72), p = 1;
      const al = (x - root[0]) * dx + (z - root[1]) * dz, ac = -(x - root[0]) * dz + (z - root[1]) * dx;
      // the root plate (lead's check 2026-11-14): a flat, ragged disk of torn roots and peat, root spikes out of its rim, not a dome
      const ang = atan2(y - 0.7, ac), rag = 0.28 * noise3(ang * 2.2, 0.5, 0.5, seed + 5) + 0.12 * sin(ang * 7 + 1.3);
      let e = sdEllipsoid(al + 0.25, y - 0.7, ac, 0.18, 1.3 + rag, 1.4 + rag) + 0.1 * noise3(x * 6, y * 6, z * 6, seed); if (e < d) { d = e; p = 2; }
      for (let k = 0; k < 7; k++) {                    // torn roots sticking out of the rim
        const ra = k * 0.9 + 0.4 * sin(k * 3.1), c0 = cos(ra), s0 = sin(ra), len = 0.55 + 0.35 * ((k * 37) % 5) / 5;
        e = sdCapsule(al, y, ac, -0.25, 0.7 + s0 * 1.1, c0 * 1.2, -0.45 - 0.2 * (k % 2), 0.7 + s0 * (1.2 + len), c0 * (1.3 + len), 0.05); if (e < d) { d = e; p = 2; }
      }
      e = min(sdCapsule(al, y, ac, L * 0.55, r, 0, L * 0.55 + 0.4, r + 1.2, 0.6, 0.09), sdCapsule(al, y, ac, L * 0.8, r * 0.7, 0, L * 0.8 + 0.3, r + 0.7, -0.7, 0.07)); if (e < d) { d = e; p = 1; }
      setPart(p); return d;
    } });
}
/** The middle: bare poles still standing, branches and bark gone, charred low down. */
export function poleStand({ seed = 14, id = "poles", clear = [] } = {}) {
  const SP = 5;
  const map = (x, y, z) => {
    if (y > 15) { setPart(0); return y - 14; }
    const ix0 = floor(x / SP), iz0 = floor(z / SP);
    let d = SP * 0.6, p = 0;
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
      const ix = ix0 + a, iz = iz0 + b;
      const cx = (ix + 0.5) * SP + (hash3(ix, iz, 1, seed) - 0.5) * SP * 0.6, cz = (iz + 0.5) * SP + (hash3(ix, iz, 2, seed) - 0.5) * SP * 0.6;
      if (cx * cx + cz * cz > MID_R * MID_R || hash3(ix, iz, 3, seed) < 0.2) continue;
      let skip = false;
      for (let i = 0; i < clear.length; i++) if ((cx - clear[i][0]) ** 2 + (cz - clear[i][1]) ** 2 < clear[i][2] ** 2) { skip = true; break; }
      if (skip) continue;
      const hh = 8 + 5.5 * hash3(ix, iz, 4, seed), ra = 0.24 + 0.1 * hash3(ix, iz, 5, seed), lx = x - cx, lz = z - cz, ph = hash3(ix, iz, 6, seed) * TAU;
      let e = sdRoundCone(lx, y, lz, 0, 0, 0, 0.25 * sin(ph), hh, 0.25 * cos(ph), ra, ra * 0.35); if (e < d) { d = e; p = 4; }
      for (let j = 0; j < 3; j++) {                    // what is left of the branches
        const by = hh * (0.45 + 0.17 * j), an = ph + j * 2.2;
        e = sdCapsule(lx, y, lz, 0, by, 0, 0.75 * cos(an), by + 0.28, 0.75 * sin(an), 0.05); if (e < d) { d = e; p = 4; }
      }
    }
    setPart(p); return d;
  };
  return sdfObject({ id, map, bound: [0, 7, 0, MID_R + 9], minPx: 0.4, material: (h) => {
    const a = atan2(h.z, h.x), g = noise3(a * 9, h.y * 0.7, 2, seed), ch = 1 - smoothstep(0.5, 4.5, h.y + 2 * (g - 0.5));
    let c = mixCol([0.62, 0.57, 0.49], [0.88, 0.84, 0.74], g);
    if (noise3(h.x * 9, h.y * 1.2, h.z * 9, seed + 1) < 0.3 && h.px < 0.05) c = [0.42, 0.36, 0.29];
    c = mixCol(c, [0.14, 0.1, 0.07], 0.85 * ch);
    h.r = c[0]; h.g = c[1]; h.b = c[2]; h.wrap = 0.15; h.rim = 0.7;
  } });
}
/** Young trees that came up in the 19 years since: small spruces between the trunks. */
export const saplings = ({ focus = HOME, half = 46, clear = [], seed = 31 } = {}) =>
  spruceForest({ x0: focus[0] - half, x1: focus[0] + half, z0: focus[1] - half, z1: focus[1] + half, spacing: 9.5, h: 2.7, seed, snow: 0, clear, id: "saplings" });

// ---------- the camp ----------
/** The camp: a canvas tent, a fire in a ring of stones, two crates, a surveyor's tripod, a spade in the ground. */
export function camp({ pos = [CAMP[0], 0, CAMP[1]], t = 0, fire = 1, spade = 1, id = "camp" } = {}) {
  const fl = 0.75 + 0.25 * sin(t * 9) * sin(t * 5.3 + 1), TC = cos(0.85), TS = sin(0.85);
  return sdfObject({ id, origin: pos, bound: [0, 1.4, 0, 6.2], minPx: 0.35,
    map: (x, y, z) => {
      // the tent: a ridge along z at x = -2.6, 2.1 high, 1.9 half-wide, 2.4 half-long
      const tx = (x + 2.6) * TC - (z + 0.6) * TS, tz = (x + 2.6) * TS + (z + 0.6) * TC;
      let d = max((abs(tx) * 0.74 + (y - 2.1) * 0.67), abs(tz) - 2.4, -y), p = 1;
      d = max(d, -max(abs(tx) * 0.9 + (y - 1.5) * 0.45, -(tz - 2.2)));                                 // the open door, facing +z
      let e = min(sdCapsule(tx, y, tz, 0, 0, 2.42, 0, 2.2, 2.42, 0.05), sdCapsule(abs(tx), y, tz, 0, 2.1, 2.4, 2.6, 0, 3.3, 0.02)); if (e < d) { d = e; p = 2; }
      // the fire
      const fx = x + 0.3, fz = z - 4.2, fr = sqrt(fx * fx + fz * fz), fa = atan2(fz, fx);
      e = sdSphere(fr - 0.62, y - 0.08, (((fa / TAU * 9) % 1 + 1) % 1 - 0.5) * 0.42, 0.15); if (e < d) { d = e; p = 3; }
      e = min(sdCapsule(fx, y, fz, -0.35, 0.08, -0.2, 0.2, 0.3, 0.1, 0.07), sdCapsule(fx, y, fz, 0.35, 0.08, -0.25, -0.15, 0.3, 0.1, 0.07)); if (e < d) { d = e; p = 4; }
      if (fire > 0) { e = sdRoundCone(fx, y, fz, 0, 0.25, 0, 0.06 * sin(t * 7), 0.25 + 0.75 * fl * fire, 0.04 * cos(t * 6), 0.2 * fire, 0.03) + 0.04 * noise3(fx * 6, y * 5 - t * 5, fz * 6, 3); if (e < d) { d = e; p = 5; } }
      // crates
      e = min(sdRoundBox(x - 3.3, y - 0.4, z + 1.2, 0.6, 0.4, 0.45, 0.03), sdRoundBox(x - 3.5, y - 0.3, z + 0.1, 0.45, 0.3, 0.4, 0.03)); if (e < d) { d = e; p = 6; }
      e = sdRoundBox(x - 3.25, y - 1.05, z + 1.2, 0.4, 0.25, 0.35, 0.03); if (e < d) { d = e; p = 6; }
      // the tripod and its level
      const px = x - 0.2, pz = z + 2.6;
      e = min(sdCapsule(px, y, pz, 0, 1.5, 0, 0.6, 0, 0.35, 0.03), sdCapsule(px, y, pz, 0, 1.5, 0, -0.6, 0, 0.35, 0.03), sdCapsule(px, y, pz, 0, 1.5, 0, 0, 0, -0.7, 0.03)); if (e < d) { d = e; p = 2; }
      e = min(sdRoundBox(px, y - 1.62, pz, 0.14, 0.1, 0.24, 0.03), sdCylinder(px, y - 1.62, pz - 0.3, 0.07, 0.07)); if (e < d) { d = e; p = 7; }
      if (spade) {
        e = sdCapsule(x - 4.6, y, z - 1.6, 0, 0.1, 0, 0.12, 1.25, 0.05, 0.03); if (e < d) { d = e; p = 2; }
        e = sdRoundBox(x - 4.58, y - 0.18, z - 1.6, 0.11, 0.16, 0.015, 0.01); if (e < d) { d = e; p = 7; }
      }
      setPart(p); return d;
    },
    material: (h) => {
      let c = [0.95, 0.88, 0.7];
      if (h.part === 1) {                              // canvas: seams, a patch, the dark inside
        const tx = (h.lx + 2.6) * TC - (h.lz + 0.6) * TS, tz = (h.lx + 2.6) * TS + (h.lz + 0.6) * TC, nz = h.nx * TS + h.nz * TC;
        c = mixCol([0.9, 0.8, 0.58], [0.99, 0.93, 0.76], noise3(h.lx * 1.5, h.ly * 1.5, h.lz * 1.5, 4));
        if (abs(((tz / 1.2) % 1 + 1) % 1 - 0.5) < 0.03) c = [0.72, 0.6, 0.4];
        if (tz > 2.15 && abs(tx) * 0.9 + (h.ly - 1.5) * 0.45 < 0.06) c = [0.2, 0.13, 0.07];
        if (nz > 0.5 && abs(tx) * 0.9 + (h.ly - 1.5) * 0.45 < 0.12) c = [0.2, 0.13, 0.07];
      } else if (h.part === 2) c = [0.56, 0.38, 0.2];
      else if (h.part === 3) c = mixCol([0.45, 0.42, 0.38], [0.7, 0.66, 0.6], noise3(h.lx * 5, h.ly * 5, h.lz * 5, 2));
      else if (h.part === 4) c = [0.25, 0.15, 0.08];
      else if (h.part === 5) { const u = clamp01((h.ly - 0.25) / 0.8); c = mixCol([1, 0.95, 0.6], [1, 0.45, 0.1], u); h.er = c[0] * 0.9; h.eg = c[1] * 0.7; h.eb = c[2] * 0.4; }
      else if (h.part === 6) { c = [0.74, 0.54, 0.3]; if (abs(((h.ly / 0.2) % 1 + 1) % 1 - 0.5) > 0.44 || abs(abs(h.lx - 3.35) - 0.42) < 0.03) c = [0.5, 0.33, 0.16]; }
      else if (h.part === 7) { c = [0.78, 0.62, 0.25]; h.spec = 0.7; h.shin = 30; }
      h.r = c[0]; h.g = c[1]; h.b = c[2];
    } });
}

// ---------- the searcher ----------
/** Idle life on top of a pose: breathing, a blink, the ear flaps swaying, small head movement. */
export function heroPose(t, p = {}) {
  const head = { yaw: 0.05 * sin(t * 0.9), pitch: 0.03 * sin(t * 0.7 + 1), tilt: 0, ...(p.head || {}) };
  const face = { mood: "neutral", blink: blinkAt(t, 1), mouth: 0.1, look: [0, 0], ...(p.face || {}) };
  return { scale: 1.35, bob: 0.012 * sin(t * 2.4), flap: sin(t * 1.7), ...p, head, face };
}

// ---------- shots ----------
/**
 * One shot in the fallen forest of 1927.
 * o: { camera, hero (pose for heroPose | null), focus [x, z], camp (false), pit (0-1), poles (false), big (true: the hero's trunk), saplings (true),
 *      clear, extra: [objects], fogK, bloomK, flash }
 */
export function worldShot(g, t, o = {}) {
  const { camera, hero = null, focus = HOME, pit = 0, poles = false, big = true, young = true, fogK = 1, bloomK = 0.3, flash = 0, extra = [], radius = 64 } = o;
  const clear = [[HOME[0] + 0.2, HOME[1] + 2.5, 5.2], [CAMP[0], CAMP[1], 8.5], [PIT[0], PIT[1], 3.6], [TABLE[0], TABLE[1], 3.4], ...(o.clear || [])];
  const objects = [fallenForest({ focus, clear, radius })];
  if (big) objects.push(bigTrunk());
  if (young) objects.push(saplings({ focus, clear: [[HOME[0], HOME[1] + 2, 5], [CAMP[0], CAMP[1], 9], [PIT[0], PIT[1], 4], [TABLE[0], TABLE[1], 4], [0, 0, MID_R + 4], ...(o.clear || [])] }));
  if (o.camp) objects.push(camp({ t, spade: o.spade == null ? 1 : o.spade }));
  if (poles) objects.push(poleStand({ clear: o.poleClear || [] }));
  let pose = null;
  if (hero) { pose = heroPose(t, hero); objects.push(explorer(pose)); }
  if (pit > 0.05) objects.push(spoilHeap(pit));
  for (const e of extra) objects.push(e);
  render3d(g.fb, {
    camera, light: morningLight(1 + 0.8 * flash), sky: amberSky(t, { flash }), ground: bogGround({ pit }), objects,
    fog: { color: FOG, density: 0.006 * fogK, steps: 6 }, outline: OUTLINE,
  });
  bloom(g.fb, { threshold: 0.86, radius: 5, strength: bloomK });
  vignette(g.fb, { amount: 0.22, color: "#2a1606" });
  return pose;
}

// ---------- the survey: the fallen area's outline ----------
/** < 1 inside the fallen area drawn on the map and seen from the air: two wings and a short body (u, v in units of the half-width).
 *  A stylised butterfly, not the surveyed outline (research/ledger.md L7, stylised). */
export function butterfly(u, v) {
  const r = sqrt(u * u + v * v), a = atan2(v, u);
  const R = 0.34 + 0.66 * abs(cos(a)) ** 1.25 * (1 + 0.16 * cos(2 * a - 0.5)) + 0.05 * sin(5 * a + 1);
  return r / R;
}
export const TABLE = [CAMP[0] + 0.6, CAMP[1] + 7.6];
/** The map table at the camp: planks on two crates, the paper map pinned on it; `ink` 0-1 fills the fallen area in from the middle. */
export function mapTable({ ink = 1, id = "table" } = {}) {
  return sdfObject({ id, origin: [TABLE[0], 0, TABLE[1]], bound: [0, 0.6, 0, 1.5], minPx: 0.3,
    map: (x, y, z) => {
      let d = sdRoundBox(x, y - 0.86, z, 1.05, 0.04, 0.68, 0.02), p = 1;
      let e = min(sdRoundBox(abs(x) - 0.7, y - 0.41, z, 0.26, 0.41, 0.4, 0.02), 9); if (e < d) { d = e; p = 2; }
      e = sdBox(x, y - 0.905, z, 0.9, 0.006, 0.56); if (e < d) { d = e; p = 3; }
      e = min(sdCylinder(x - 0.95, y - 0.96, z + 0.45, 0.06, 0.06), sdSphere(x + 0.93, y - 0.95, z - 0.5, 0.06)); if (e < d) { d = e; p = 4; }
      setPart(p); return d;
    },
    material: (h) => {
      let c = [0.7, 0.5, 0.28];
      if (h.part === 1) { c = mixCol([0.6, 0.42, 0.22], [0.78, 0.58, 0.33], noise3(h.lx * 2, 1, h.lz * 30, 6)); if (abs(((h.lz / 0.34) % 1 + 1) % 1 - 0.5) > 0.46) c = [0.4, 0.26, 0.12]; }
      else if (h.part === 2) { c = [0.66, 0.48, 0.26]; if (abs(((h.ly / 0.2) % 1 + 1) % 1 - 0.5) > 0.44) c = [0.45, 0.3, 0.14]; }
      else if (h.part === 4) { c = [0.8, 0.62, 0.22]; h.spec = 0.8; h.shin = 30; }
      else if (h.part === 3 && h.ny > 0.5) {
        const u = h.lx / 0.56, v = h.lz / 0.56, b = butterfly(u / 1.25, v / 0.8 * 1.0), r = sqrt(u * u + v * v);
        c = mixCol([0.98, 0.93, 0.78], [0.9, 0.82, 0.62], noise3(h.lx * 9, 2, h.lz * 9, 3));
        if (abs(((h.lx / 0.2) % 1 + 1) % 1 - 0.5) > 0.47 || abs(((h.lz / 0.2) % 1 + 1) % 1 - 0.5) > 0.47) c = [0.8, 0.72, 0.54];
        if (abs(v - 0.62 - 0.12 * sin(u * 3)) < 0.035) c = [0.45, 0.62, 0.7];                       // the river
        const lim = ink * 1.02;
        if (b < lim) {                                    // hatched in, every stroke pointing away from the middle
          const a = atan2(v, u), st = noise3(a * 26, r * 2.5, 1, 9);
          c = st > 0.5 ? [0.34, 0.24, 0.14] : [0.72, 0.6, 0.4];
          if (b > lim - 0.06) c = [0.8, 0.2, 0.1];
        }
        if (r < 0.085) c = [0.8, 0.2, 0.1];
      }
      h.r = c[0]; h.g = c[1]; h.b = c[2];
    } });
}

// ---------- 1908, a reconstruction ----------
const chum = (x, z, s, id) => sdfObject({ id, origin: [x, 0, z], scale: s, bound: [0, 1.6, 0, 2.6], minPx: 0.3,
  map: (px, py, pz) => { const r = sqrt(px * px + pz * pz); let d = max(r * 0.8 + (py - 3) * 0.6, -py), p = 1; const e = min(sdCapsule(px, py, pz, -0.25, 2.6, 0, 0.35, 3.6, 0.1, 0.035), sdCapsule(px, py, pz, 0.25, 2.6, 0, -0.35, 3.6, -0.1, 0.035)); if (e < d) { d = e; p = 2; } setPart(p); return d; },
  material: (h) => { let c = mixCol([0.72, 0.52, 0.3], [0.9, 0.72, 0.46], noise3(h.lx * 3, h.ly * 3, h.lz * 3, 4)); if (abs(((h.ly / 0.7) % 1 + 1) % 1 - 0.5) > 0.45) c = [0.5, 0.32, 0.16]; if (h.part === 2) c = [0.4, 0.26, 0.13]; if (h.nz > 0.6 && abs(h.lx) < 0.4 && h.ly < 1.3) c = [0.2, 0.12, 0.06]; h.r = c[0]; h.g = c[1]; h.b = c[2]; } });
/** The living forest by the river on the morning of 30 June 1908 (a reconstruction): tall spruces, a river, two tents of the people who
 *  saw it. `flash` whitens sky and light; `bend` leans nothing (the trees here are far from the blast). */
const RIVER_X = 27, RIVER_CLEAR = [-84, -72, -60, -48, -36, -24, -12, 0, 12, 24].map((z) => [RIVER_X + 9 * sin(z * 0.03) + 4 * sin(z * 0.11 + 1), z, 8.5]);
export function pastShot(g, t, { camera, flash = 0 } = {}) {
  const forest = spruceForest({ x0: -70, x1: 70, z0: -90, z1: 30, spacing: 6.5, h: 11, seed: 19, snow: 0, clear: [[8, -4, 13], [camera.pos[0], camera.pos[2], 9], ...RIVER_CLEAR], id: "taiga" });
  render3d(g.fb, {
    camera, light: morningLight(1 + 1.6 * flash), sky: amberSky(t, { flash: flash * 0.85, seed: 12 }), ground: bogGround({ green: 1, river: [RIVER_X, 5] }),
    objects: [forest, chum(3, 1, 1, "chum1"), chum(8.5, -4, 0.85, "chum2")], fog: { color: mixCol(FOG, [1, 1, 0.95], flash), density: 0.0022, steps: 6 }, outline: OUTLINE,
  });
}

// ---------- b10: the blast from above, a reconstruction, not to scale ----------
export const BURST_Y = 24, BLAST_MID = 8.5;   // the burst's height in this model, and the half-width of the patch that stays standing
/** Model forest under the burst (at x = 0): `wave` is the blast front's radius from the burst point. Trees it has reached lose their
 *  branches; beyond BLAST_MID of the middle they also go over, away from the middle. */
export function blastForest({ wave = 0, seed = 27, id = "model-forest" } = {}) {
  const SP = 5.6, TH = 6.6;
  const map = (x, y, z) => {
    if (y > 11) { setPart(0); return y - 10; }
    const ix0 = floor(x / SP), iz0 = floor(z / SP);
    let d = SP * 0.5, p = 0;
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
      const ix = ix0 + a, iz = iz0 + b;
      if (abs(iz + 0.5) > 5 || abs(ix + 0.5) > 7) continue;
      if (hash3(ix, iz, 9, seed) < 0.14) continue;     // review 2026-11-14: gaps and uneven spacing, a taiga, not an orchard
      const cx = (ix + 0.5) * SP + (hash3(ix, iz, 1, seed) - 0.5) * 4.2, cz = (iz + 0.5) * SP + (hash3(ix, iz, 2, seed) - 0.5) * 4.2, hh = TH * (0.62 + 0.62 * hash3(ix, iz, 3, seed));
      const r = sqrt(cx * cx + cz * cz), reach = sqrt(r * r + BURST_Y * BURST_Y), hit = clamp01((wave - reach) / 5);
      const fall = r > BLAST_MID ? ease.inOut(clamp01((wave - reach - 1) / 7)) * 1.47 : 0, ca = cos(fall), sa = sin(fall), ux = r > 0 ? cx / r : 1, uz = r > 0 ? cz / r : 0;
      const lx = x - cx, lz = z - cz, al = lx * ux + lz * uz, pr = -lx * uz + lz * ux;      // along the fall, across it
      const qa = al * ca - y * sa, qy = al * sa + y * ca;                                     // the tree's own frame, tipped about its foot
      let e = sdRoundCone(qa, qy, pr, 0, 0, 0, 0, hh, 0, 0.42, 0.16); if (e < d) { d = e; p = 1; }
      const leaf = 1 - hit;
      if (leaf > 0.03) for (let j = 0; j < 3; j++) { const y0 = hh * (0.22 + 0.25 * j), rr = (1.3 - 0.36 * j) * leaf * (0.85 + 0.3 * hash3(ix, iz, 8, seed)); e = sdRoundCone(qa, qy, pr, 0, y0, 0, 0, y0 + hh * 0.34, 0, rr, 0.04); if (e < d) { d = e; p = 2; } }
      else for (let j = 0; j < 2; j++) { const y0 = hh * (0.5 + 0.2 * j); e = sdCapsule(qa, qy, pr, 0, y0, 0, 0.8 * (j ? -1 : 1), y0 + 0.4, 0.4, 0.07); if (e < d) { d = e; p = 1; } }
    }
    setPart(p); return d;
  };
  return sdfObject({ id, map, bound: [0, 4, 0, 52], minPx: 0.4, material: (h) => {
    let c;
    if (h.part === 2) { const n = noise3(h.x * 5, h.y * 5, h.z * 5, seed); c = n > 0.62 ? [0.3, 0.46, 0.2] : n < 0.36 ? [0.1, 0.24, 0.13] : [0.18, 0.35, 0.16]; const tier = ((h.y / 1.45) % 1 + 1) % 1; if (tier < 0.16) c = [c[0] * 0.6, c[1] * 0.62, c[2] * 0.6]; }
    else c = mixCol([0.74, 0.66, 0.52], [0.98, 0.92, 0.78], noise3(h.x * 6, h.y * 2, h.z * 6, seed + 1));
    h.r = c[0]; h.g = c[1]; h.b = c[2]; h.wrap = 0.2;
  } });
}
export function blastShot(g, t, { camera, wave = 0, flash = 0 } = {}) {
  const ground = groundPlane({ y: 0, maxDist: 400, material: (h) => {
    const r = sqrt(h.x * h.x + h.z * h.z), reach = sqrt(r * r + BURST_Y * BURST_Y), hit = clamp01((wave - reach) / 6), n = fbm3(h.x * 0.12, 0, h.z * 0.12, 5, 4), n2 = noise3(h.x * 1.3, 0, h.z * 1.3, 8);
    let c = mixCol([0.3, 0.44, 0.17], [0.52, 0.56, 0.22], n);
    c = mixCol(c, mixCol([0.34, 0.26, 0.14], [0.56, 0.44, 0.24], n2), 0.8 * hit);
    if (abs(reach - wave) < 1.6 && wave > BURST_Y) c = mixCol(c, [1, 0.97, 0.85], 0.7);       // the front where it meets the ground: a ring of dust
    const k = 0.85 + 0.3 * n2; h.r = c[0] * k; h.g = c[1] * k; h.b = c[2] * k;
  } });
  render3d(g.fb, { camera, light: morningLight(1 + flash), sky: amberSky(t, { flash: 0.7 * flash, seed: 12 }), ground, objects: [blastForest({ wave })],
    fog: { color: FOG, density: 0.004, steps: 6 }, outline: OUTLINE });
}

// ---------- b6: the fallen area from high above (a stylised map of the survey, 1 unit = 1 km) ----------
export const AREA_R = 26;
export function aerialShot(g, t, { camera, fill = 1 } = {}) {
  const ground = groundPlane({ y: 0, maxDist: 900, material: (h) => {
    const x = h.x, z = h.z, r = sqrt(x * x + z * z), a = atan2(z, x);
    const n = fbm3(x * 0.05, 0, z * 0.05, 3, 4), tp = noise3(x * 1.6, 0, z * 1.6, 7), tp2 = noise3(x * 4.5, 1, z * 4.5, 8);
    let c = mixCol([0.07, 0.2, 0.13], [0.2, 0.34, 0.15], n);                                   // living taiga: tree tops
    c = tp > 0.58 ? [c[0] * 1.25, c[1] * 1.2, c[2] * 1.1] : tp < 0.36 ? [c[0] * 0.7, c[1] * 0.74, c[2] * 0.7] : c;
    const hl = fbm3(x * 0.022 + 0.6, 0, z * 0.022, 17, 4) - fbm3(x * 0.022, 0, z * 0.022 + 0.6, 17, 4);     // low hills: a lit side and a shaded side
    c = [c[0] * (1 + 2.2 * hl), c[1] * (1 + 2.0 * hl), c[2] * (1 + 1.6 * hl)];
    const bog = fbm3(x * 0.06 + 40, 0, z * 0.06, 29, 3);
    if (bog > 0.63) c = mixCol(c, tp2 > 0.55 ? [0.6, 0.56, 0.26] : [0.48, 0.48, 0.22], smoothstep(0.63, 0.67, bog));                // open bog between the trees
    const rv = abs(z - 34 - 5 * sin(x * 0.07) - 2.5 * sin(x * 0.19 + 1));
    const b = butterfly(x / AREA_R, z / (AREA_R * 0.95)) + 0.07 * (fbm3(x * 0.2, 0, z * 0.2, 9, 3) - 0.5);
    if (b < fill) {                                                                            // the fallen area: pale trunks, all lying away from the middle
      const st = noise3(a * 90, r * 0.5, 2, 13), e = smoothstep(fill, fill - 0.08, b);
      const f = st > 0.52 ? [1, 0.66, 0.24] : st < 0.32 ? [0.5, 0.18, 0.07] : [0.92, 0.42, 0.13];
      c = mixCol(c, mixCol(f, [0.5, 0.5, 0.22], 0.15 * tp2), e);
    }
    if (r < 2.1) c = tp2 > 0.5 ? [0.3, 0.24, 0.16] : [0.2, 0.15, 0.1];                         // the middle: still standing, dark from above
    if (rv < 0.9) { c = mixCol([0.5, 0.62, 0.6], [1, 0.9, 0.66], smoothstep(0.5, 0.8, noise3(x * 0.6, 0, z * 2, 31))); h.spec = 0.8; h.shin = 40; }
    h.r = c[0]; h.g = c[1]; h.b = c[2];
  } });
  render3d(g.fb, { camera, light: morningLight(1), sky: amberSky(t), ground, objects: [], fog: { color: FOG, density: 0.0016, steps: 6 }, outline: OUTLINE });
  bloom(g.fb, { threshold: 0.88, radius: 5, strength: 0.25 });
  vignette(g.fb, { amount: 0.22, color: "#2a1606" });
}
/** Finish a reconstruction shot (pastShot, blastShot) after any glow has been painted on it. */
export function finish(g, k = 0.4) { bloom(g.fb, { threshold: 0.84, radius: 6, strength: k }); vignette(g.fb, { amount: 0.22, color: "#2a1606" }); }

/** The dug earth beside the test pit (2026-11-14): a lumpy heap of peat that grows as the searcher digs, and a plank across the cut. */
export function spoilHeap(k = 1, id = "spoil") {
  const hx = PIT[0] + PIT[2] * 1.9, hz = PIT[1] - 0.4;
  return sdfObject({ id, bound: [PIT[0] + 1.2, 0.3, PIT[1], PIT[2] * 2.6], minPx: 0.3,
    map: (x, y, z) => {
      let d = sdEllipsoid(x - hx, y + 0.1, z - hz, 1.0 * k + 0.1, 0.55 * k + 0.05, 0.8 * k + 0.1) + 0.09 * noise3(x * 5, y * 5, z * 5, 41), p = 2;
      const e = sdRoundBox(x - PIT[0], y - 0.04, z - PIT[1] + PIT[2] * 0.55, PIT[2] * 1.15, 0.03, 0.16, 0.01); if (e < d) { d = e; p = 1; }
      setPart(p); return d;
    },
    material: (h) => { const n = noise3(h.x * 9, h.y * 9, h.z * 9, 42); const c = h.part === 1 ? [0.66, 0.5, 0.3] : n > 0.6 ? [0.32, 0.22, 0.12] : [0.2, 0.13, 0.07]; h.r = c[0]; h.g = c[1]; h.b = c[2]; h.wrap = 0.2; } });
}
