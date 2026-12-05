// Eyes for the SDF renderer (kit/sdf.js): a real 3D eyeball with a detailed iris (radial stroma fibres, the collarette, crypts,
// a dark limbal ring, a pupil that can widen and narrow, a glossy cornea with a catchlight), whose colour follows the amount of
// melanin in the iris's front layer (0 = blue, 0.35 green, 0.65 hazel, 1 brown); and the iris cut open as a lit slab (the front
// layer of clear wavy collagen fibres over the dark pigment epithelium), with melanin granules and light packets as sphere sets.
//
// Eyeball space: the centre at the origin, radius 1, the gaze along +z unless `gaze` is given. Slab space: x along the cut,
// y up (out of the eye, towards the light), z across; the back layer from y = 0 to `backH`, the front layer from `backH` to `top`.
//
// Exports:
//   irisColor(melanin, fib, r)            -> [r,g,b] 0-1: the colour of the iris at fibre brightness fib (0-1), radius r (0 pupil edge, 1 limbus)
//   eyeMaterial(h, q, opts)               -> fills the hit h for a point q on the unit eyeball (eyeball space); used by faces
//   eyeball({ pos, r, gaze, melanin, pupil, seed, id })   -> an sdfObject (a free eye, for close-ups)
//   irisSlab({ pos, scale, w, d, top, backH, seed, glow, id })   -> an sdfObject: the cut-through of an iris
//   slabGranules({ pos, scale, w, d, top, backH, n, seed, fill })  -> a sphereSet of melanin granules in the front layer (fill 0-1)
//   lightPackets(list, { pos, scale })    -> a sphereSet of glowing light packets [{ p:[x,y,z], r, color:[r,g,b], k }]
//   packetPath(kind, i, u, opts)          -> position of packet i at progress u (0-1) on a seeded path: "scatter" (in, bounce, out),
//                                            "through" (straight down to the back layer), "stopped" (down to a depth in the front layer)
// Pure functions of their arguments: no clocks, no randomness except integer hashes.

import { sdfObject, sphereSet, clamp01, mix, smoothstep, noise3, hash3, smin, smax } from "./sdf.js";

const { sqrt, abs, min, max, sin, cos, atan2, acos, floor, PI } = Math;
const TAU = PI * 2;
const fract = (v) => v - floor(v);
const h1 = (i, s = 0) => fract(sin(i * 127.1 + s * 311.7) * 43758.5453);

// iris colours by melanin (front-layer pigment): blue (none), green, hazel, brown (lots)
const IRIS_STOPS = [
  { m: 0.0, dark: [0.16, 0.36, 0.7], light: [0.62, 0.84, 1.0] },
  { m: 0.35, dark: [0.18, 0.4, 0.24], light: [0.55, 0.78, 0.46] },
  { m: 0.65, dark: [0.32, 0.24, 0.1], light: [0.72, 0.6, 0.3] },
  { m: 1.0, dark: [0.17, 0.08, 0.03], light: [0.46, 0.27, 0.12] },
];
/** Iris colour for a melanin level, a fibre brightness and a radius (0 pupil edge, 1 limbus). */
export function irisColor(melanin, fib = 0.5, r = 0.5) {
  const m = clamp01(melanin);
  let a = IRIS_STOPS[0], b = IRIS_STOPS[1];
  for (let i = 0; i < IRIS_STOPS.length - 1; i++) if (m >= IRIS_STOPS[i].m) { a = IRIS_STOPS[i]; b = IRIS_STOPS[i + 1]; }
  const u = clamp01((m - a.m) / (b.m - a.m || 1));
  const dk = [mix(a.dark[0], b.dark[0], u), mix(a.dark[1], b.dark[1], u), mix(a.dark[2], b.dark[2], u)];
  const lt = [mix(a.light[0], b.light[0], u), mix(a.light[1], b.light[1], u), mix(a.light[2], b.light[2], u)];
  // fibres: brighter strands over a darker ground; lighter toward the middle of the iris
  const k = clamp01(fib * 0.85 + 0.15 * (1 - abs(r - 0.55) * 1.6));
  const c = [mix(dk[0], lt[0], k), mix(dk[1], lt[1], k), mix(dk[2], lt[2], k)];
  // a warm ring of pigment round the pupil grows in from green on (hazel's amber centre)
  const ring = smoothstep(0.15, 0.6, m) * (1 - smoothstep(0.1, 0.42, r)) * 0.6;
  return [mix(c[0], 0.62, ring), mix(c[1], 0.42, ring), mix(c[2], 0.14, ring)];
}

/** Surface colour of a unit eyeball at point q (eyeball space). opts: { gaze:[x,y,z] unit, melanin, pupil (0.1-0.5), irisA (angular radius, rad), seed }. */
export function eyeMaterial(h, q, { gaze = [0, 0, 1], melanin = 0, pupil = 0.32, irisA = 0.62, seed = 3, catchlight = [0.45, 0.55, 0.7] } = {}) {
  const l = sqrt(q[0] * q[0] + q[1] * q[1] + q[2] * q[2]) || 1;
  const d = [q[0] / l, q[1] / l, q[2] / l];
  const c = d[0] * gaze[0] + d[1] * gaze[1] + d[2] * gaze[2];
  const ang = acos(Math.max(-1, Math.min(1, c)));
  const r = ang / irisA;                       // 0 at the centre, 1 at the limbus
  // a frame on the iris plane: e1 perpendicular to the gaze, roughly "right"
  let e1 = [gaze[2], 0, -gaze[0]];
  const el = sqrt(e1[0] * e1[0] + e1[2] * e1[2]) || 1; e1 = [e1[0] / el, 0, e1[2] / el];
  const e2 = [gaze[1] * e1[2] - gaze[2] * e1[1], gaze[2] * e1[0] - gaze[0] * e1[2], gaze[0] * e1[1] - gaze[1] * e1[0]];
  const th = atan2(d[0] * e2[0] + d[1] * e2[1] + d[2] * e2[2], d[0] * e1[0] + d[1] * e1[1] + d[2] * e1[2]);
  h.spec = 0.9; h.shin = 70; h.wrap = 0.25; h.rim = 0.6;
  if (r < 1.0) {
    const pr = pupil;
    if (r < pr) { h.r = 0.02; h.g = 0.02; h.b = 0.03; h.spec = 1.2; }
    else {
      const rr = (r - pr) / (1 - pr);                       // 0 at the pupil edge, 1 at the limbus
      // radial fibres: many thin strands (angular noise stretched along the radius) that wave a little
      const a = th / TAU;
      const f1 = noise3(a * 90, rr * 3.0, seed, seed);
      const f2 = noise3(a * 46 + 7, rr * 1.6, seed + 3, seed + 1);
      let fib = clamp01(0.5 + 0.9 * (f1 - 0.5) + 0.6 * (f2 - 0.5));
      // the collarette: a zig-zag ridge about a third of the way out
      const cr = 0.34 + 0.04 * sin(th * 13 + seed);
      const col = 1 - smoothstep(0.0, 0.06, abs(rr - cr));
      fib = clamp01(fib + col * 0.35);
      // crypts: soft dark pits between the collarette and the edge
      const cy = noise3(a * 22, rr * 5, seed + 9, seed + 2);
      const crypt = smoothstep(0.66, 0.8, cy) * smoothstep(0.38, 0.5, rr) * (1 - smoothstep(0.82, 0.95, rr));
      fib = clamp01(fib - crypt * 0.55);
      const ic = irisColor(melanin, fib, rr);
      // the limbal ring: darker toward the edge; the pupil rim a thin dark line
      const limb = smoothstep(0.82, 1.0, rr);
      const rim = 1 - smoothstep(0.0, 0.05, rr);
      const dark = Math.max(limb * 0.7, rim * 0.6);
      h.r = ic[0] * (1 - dark); h.g = ic[1] * (1 - dark); h.b = ic[2] * (1 - dark);
      // the iris glows a little with its own scattered light (a blue iris more than a brown one)
      const glow = 0.12 * (1 - melanin) * fib;
      h.er = ic[0] * glow; h.eg = ic[1] * glow; h.eb = ic[2] * glow;
    }
    // catchlight: a soft bright window where the sky reflects off the cornea (fixed in eye space, up and to one side)
    const cl = catchlight;
    const cd = (d[0] - cl[0]) ** 2 + (d[1] - cl[1]) ** 2 + (d[2] - (cl[2])) ** 2;
    if (cd < 0.005) { const k = Math.min(1, 1.6 * (1 - cd / 0.005)); h.er += 1.1 * k; h.eg += 1.15 * k; h.eb += 1.2 * k; }
  } else {
    // sclera: warm white, a touch of pink toward the corners, a soft shadow under the lids (the caller darkens near lids)
    const side = smoothstep(1.4, 2.6, r);
    h.r = mix(0.97, 0.95, side); h.g = mix(0.95, 0.82, side); h.b = mix(0.92, 0.8, side);
    h.spec = 0.5; h.shin = 50;
  }
}

/** A free eyeball (for close-ups): pos, radius r, gaze (unit, world), melanin, pupil. */
export function eyeball({ pos = [0, 0, 0], r = 1, gaze = [0, 0, 1], melanin = 0, pupil = 0.32, seed = 3, id = "eyeball" } = {}) {
  return sdfObject({
    id, origin: pos, scale: r, bound: [0, 0, 0, 1.02], castShadow: false,
    map: (x, y, z) => sqrt(x * x + y * y + z * z) - 1,
    material: (h) => eyeMaterial(h, [h.lx, h.ly, h.lz], { gaze, melanin, pupil, seed }),
  });
}

// ---------- the iris cut open ----------

/** The front layer's fibres at (x, y, z) in slab space: distance to the nearest wavy fibre (fibres run roughly along x). */
function fibreDist(x, y, z, seed, backH, top) {
  const dy = 0.42, dz = 0.42, r = 0.075;
  let best = 1e9;
  const ky = floor((y - backH) / dy), kz = floor(z / dz);
  for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
    const j = ky + a, k = kz + b;
    const yy = backH + (j + 0.5) * dy;
    if (yy < backH + 0.1 || yy > top - 0.1) continue;
    const s1 = h1(j * 31 + k * 7, seed), s2 = h1(j * 13 + k * 17 + 5, seed);
    const yc = yy + 0.13 * sin(x * (0.9 + s1) + s2 * 6) + (s1 - 0.5) * 0.16;
    const zc = (k + 0.5) * dz + 0.13 * cos(x * (0.7 + s2) + s1 * 6) + (s2 - 0.5) * 0.16;
    const d = sqrt((y - yc) ** 2 + (z - zc) ** 2) - r * (0.75 + 0.5 * s1);
    if (d < best) best = d;
  }
  return best;
}

/** The iris cut open as a lit block: clear wavy fibres in the front layer, the dark pigment layer at the back.
 *  w, d: half extents in x and z; top: the front surface height; backH: the back layer's thickness. glow: the fibres' own blue glow (0-1). */
export function irisSlab({ pos = [0, 0, 0], scale = 1, w = 4, d = 2, top = 3.2, backH = 0.5, seed = 4, glow = 0, warm = 0, id = "iris-slab" } = {}) {
  const R = sqrt(w * w + d * d + top * top);
  return sdfObject({
    id, origin: pos, scale, bound: [0, top / 2, 0, R * 0.62 + 0.4], castShadow: true, ao: true,
    map: (x, y, z) => {
      const box = max(max(abs(x) - w, abs(z) - d), max(-y, y - top));
      // the back layer: a dark band of packed rounded cells (two rows), the full width
      const bx = (fract(x / 0.42) - 0.5) * 0.42, bz = (fract(z / 0.42 + (floor(x / 0.42) % 2) * 0.5) - 0.5) * 0.42;
      const cell = sqrt(bx * bx + bz * bz) * 0.25;
      let back = max(max(abs(x) - w, abs(z) - d), max(-y, y - backH - 0.04 + cell * 0.6));
      let dist = back, part = 1;
      // the front layer: fibres, cut by the block
      const fb = max(fibreDist(x, y, z, seed, backH, top), box);
      if (fb < dist) { dist = fb; part = 2; }
      return dist;
    },
    material: (h) => {
      if (h.part === 1 || h.ly < backH + 0.08) {
        // the pigment epithelium: dark brown-black, a faint sheen, cell rims
        const n = noise3(h.lx * 3, h.ly * 3, h.lz * 3, seed);
        h.r = 0.38 + 0.1 * n; h.g = 0.19 + 0.05 * n; h.b = 0.09 + 0.02 * n; h.spec = 0.5; h.shin = 30; h.wrap = 0.2;
      } else {
        // collagen fibres: colourless, so pale and cool in white light; a soft wrap (they let light through); their scattered blue
        const n = noise3(h.lx * 2, h.ly * 2, h.lz * 2, seed + 2);
        h.r = 0.86 + 0.06 * n; h.g = 0.9 + 0.05 * n; h.b = 0.94; h.wrap = 0.6; h.spec = 0.35; h.shin = 24; h.rim = 1.3;
        const gl = glow * (0.5 + 0.5 * clamp01((h.ly - 0.5) / 2.7));
        h.er = 0.12 * gl; h.eg = 0.32 * gl; h.eb = 0.75 * gl;
        // warm: melanin-stained fibres (a brown eye's front layer)
        if (warm > 0) { const k = warm * 0.75; h.r = mix(h.r, 0.48, k); h.g = mix(h.g, 0.3, k); h.b = mix(h.b, 0.16, k); h.er *= 1 - warm; h.eg *= 1 - warm; h.eb *= 1 - warm; }
        if (h.part === 3) { h.r *= 0.92; h.g *= 0.95; }
      }
    },
  });
}

/** Melanin granules in the front layer: a sphere set; fill 0-1 shows that share of n (seeded positions). */
export function slabGranules({ pos = [0, 0, 0], scale = 1, w = 4, d = 2, top = 3.2, backH = 0.5, n = 400, seed = 8, fill = 1, drop = 0, r = 0.075 } = {}) {
  const m = Math.max(0, Math.floor(n * clamp01(fill)));
  const X = new Float32Array(m), Y = new Float32Array(m), Z = new Float32Array(m), Rr = new Float32Array(m);
  for (let i = 0; i < m; i++) {
    const a = h1(i, seed), b = h1(i + 911, seed), c = h1(i + 1733, seed), e = h1(i + 2621, seed);
    const yy = backH + 0.2 + (top - backH - 0.3) * b;
    // drop (0-1): granules fall in from above the surface to their places
    const fall = clamp01(drop * 1.6 - e * 0.6);
    const y0 = top + 1.5 + e * 2;
    X[i] = pos[0] + (a * 2 - 1) * (w - 0.1) * scale;
    Y[i] = pos[1] + mix(yy, yy, 1) * scale + (drop > 0 ? (1 - fall) * (y0 - yy) * scale : 0);
    Z[i] = pos[2] + (c * 2 - 1) * (d - 0.1) * scale;
    Rr[i] = r * (0.7 + 0.6 * e) * scale;
  }
  return sphereSet({
    n: m, x: X, y: Y, z: Z, r: Rr, outline: false, shadowOnGround: false,
    material: (h) => { const k = h1(h.part, seed + 3); h.r = 0.36 + 0.1 * k; h.g = 0.19 + 0.06 * k; h.b = 0.08; h.spec = 0.4; h.shin = 20; },
  });
}

/** Glowing light packets: a sphere set; each { p:[x,y,z] (world), r, color:[r,g,b] 0-1, k (glow) }. */
export function lightPackets(list) {
  const m = list.length;
  const X = new Float32Array(m), Y = new Float32Array(m), Z = new Float32Array(m), Rr = new Float32Array(m);
  list.forEach((q, i) => { X[i] = q.p[0]; Y[i] = q.p[1]; Z[i] = q.p[2]; Rr[i] = q.r; });
  return sphereSet({
    n: m, x: X, y: Y, z: Z, r: Rr, outline: false, shadowOnGround: false,
    material: (h) => { const q = list[h.part]; if (!q) return; const k = q.k ?? 1; h.unlit = 1; h.r = q.color[0]; h.g = q.color[1]; h.b = q.color[2]; h.er = q.color[0] * k; h.eg = q.color[1] * k; h.eb = q.color[2] * k; },
  });
}

/** A seeded path through the slab (slab space). kind: "scatter" (in from above, three bounces among the fibres, back out),
 *  "through" (straight down to the back layer), "stopped" (down to a depth inside the front layer). u 0-1 along the path.
 *  Returns { p:[x,y,z], done } where done = 1 once the packet has ended (absorbed or gone). */
export function packetPath(kind, i, u, { top = 3.2, backH = 0.5, w = 4, d = 2, seed = 1, start = 4.8 } = {}) {
  const sx = (h1(i, seed) * 2 - 1) * (w - 0.6), sz = (h1(i + 77, seed) * 2 - 1) * (d - 0.5);
  const pts = [[sx + 0.5, start, sz]];
  if (kind === "scatter") {
    let x = sx, y = top - 0.4 - h1(i + 3, seed) * 1.2, z = sz;
    pts.push([x, y, z]);
    for (let k = 0; k < 2; k++) {
      x += (h1(i * 5 + k, seed) * 2 - 1) * 0.9; y += (h1(i * 7 + k, seed) - 0.6) * 0.9; z += (h1(i * 9 + k, seed) * 2 - 1) * 0.5;
      y = Math.max(backH + 0.6, Math.min(top - 0.3, y));
      pts.push([x, y, z]);
    }
    const ox = x + (h1(i + 13, seed) * 2 - 1) * 2.4;
    pts.push([ox, start + 2.8, z]);
  } else if (kind === "through") {
    pts.push([sx + 0.1, backH + 0.05, sz]);
  } else {
    pts.push([sx + 0.25, backH + 0.7 + (top - backH - 1.2) * (0.35 + 0.65 * h1(i + 21, seed)), sz]);
  }
  // walk the polyline by length
  const L = [];
  let tot = 0;
  for (let k = 1; k < pts.length; k++) { const a = pts[k - 1], b = pts[k]; const l = sqrt((b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2 + (b[2] - a[2]) ** 2); L.push(l); tot += l; }
  let s = clamp01(u) * tot;
  for (let k = 1; k < pts.length; k++) {
    if (s <= L[k - 1] || k === pts.length - 1) {
      const v = clamp01(s / (L[k - 1] || 1)), a = pts[k - 1], b = pts[k];
      return { p: [mix(a[0], b[0], v), mix(a[1], b[1], v), mix(a[2], b[2], v)], done: u >= 1 ? 1 : 0, seg: k };
    }
    s -= L[k - 1];
  }
  return { p: pts[pts.length - 1], done: 1, seg: pts.length - 1 };
}

export const meta = [
  { name: "eyeball", kind: "sdf", file: "sdf-eye.js", params: "pos, r, gaze, melanin (0 blue .35 green .65 hazel 1 brown), pupil, seed", note: "a 3D eye with a detailed iris (fibres, collarette, crypts, limbal ring), glossy cornea and catchlight" },
  { name: "eyeMaterial", kind: "material", file: "sdf-eye.js", params: "h, q (unit eyeball point), { gaze, melanin, pupil, irisA, seed }", note: "the eye surface for any face rig" },
  { name: "irisColor", kind: "colour", file: "sdf-eye.js", params: "melanin, fib, r", note: "iris colour from front-layer melanin: blue, green, hazel, brown" },
  { name: "irisSlab", kind: "sdf", file: "sdf-eye.js", params: "pos, scale, w, d, top, backH, seed, glow, warm", note: "the iris cut open: clear wavy collagen fibres over the dark pigment layer" },
  { name: "slabGranules", kind: "spheres", file: "sdf-eye.js", params: "pos, scale, w, d, top, backH, n, fill, drop, seed", note: "melanin granules in the front layer, falling in with drop" },
  { name: "lightPackets", kind: "spheres", file: "sdf-eye.js", params: "[{ p, r, color, k }]", note: "glowing light packets" },
  { name: "packetPath", kind: "path", file: "sdf-eye.js", params: "kind (scatter|through|stopped), i, u, { top, backH, w, d, seed, start }", note: "seeded packet paths through the slab" },
];
