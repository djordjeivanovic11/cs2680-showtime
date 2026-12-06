// The web world of "why don't spiders stick?": a golden silk orb-weaver's orb at golden hour on a Costa Rican forest edge.
// Units: the web's radius is about 1; the web lies in the plane z = 0 (x right, y up), the hub at the origin; the camera
// sits on the +z side, the low sun is behind the web (so the silk is backlit and glows).
//   - goldSky(): the out-of-focus forest behind (dark leaves, warm haze, bokeh discs), pixel-dithered;
//   - the web: spokes (radii), frame, hub rings, and the sticky spiral laid crossing by crossing (crossing k = kick k);
//   - drawSilk(): threads drawn after render3d as 1-3 px lines, depth-tested against the 3D scene (lastDepth), lit with a
//     hair-fibre (Kajiya-Kay) highlight so backlit silk glows in bands; glue beads as sparkles (or spheres in close-ups).
import { render3d, sphereSet, clamp01, mixCol, noise3, fbm3, hash3, makeCamera, lastDepth } from "../../../../toolkits/pixel-space/kit/sdf.js";
import { bloom } from "../../../../toolkits/pixel-space/kit/lit.js";
import { BAYER8 } from "../../../../toolkits/pixel-space/runtime/bayer.js";

export const TAU = Math.PI * 2;
const { sin, cos, sqrt, abs, min, max, floor, atan2, asin, exp, round } = Math;
export const bayer = (X, Y) => BAYER8[((Y & 7) << 3) | (X & 7)] / 64;
export const seg = (t, a, b) => clamp01((t - a) / (b - a));
export const lerp = (a, b, u) => a + (b - a) * u;
export const lerp3 = (a, b, u) => [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u)];
export const ease = {
  io: (u) => u * u * (3 - 2 * u),
  inOut: (u) => (u < 0.5 ? 4 * u * u * u : 1 - (-2 * u + 2) ** 3 / 2),
  out: (u) => 1 - (1 - u) ** 3,
  in: (u) => u * u * u,
  outBack: (u) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * (u - 1) ** 3 + c1 * (u - 1) ** 2; },
};
export const add3 = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub3 = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const mul3s = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
export const dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross3 = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const norm3 = (a) => { const l = sqrt(dot3(a, a)) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

// ---------- light and sky ----------

/** Towards the low sun: behind the web, up and to the right. */
export const SUN = norm3([0.38, 0.42, -0.82]);
export const LIGHT = {
  dir: [0.35, 0.75, 0.6], color: [0.92, 0.74, 0.5], ambSky: [0.42, 0.3, 0.18], ambGround: [0.16, 0.1, 0.06],
  rimDir: [SUN[0], SUN[1], SUN[2]], rimColor: [1.7, 1.15, 0.5], bands: 3, shadowK: 7, spec: [1.0, 0.85, 0.6],
};
export const OUTLINE = { mul: 0.36, tint: [0.12, 0.06, 0.02] };

/** The forest behind the web, out of focus: warm haze around the sun, dark leaf masses, bokeh discs. `dim` darkens (0-1). */
export function goldSky({ t = 0, dim = 0, seed = 7, sun = SUN } = {}) {
  const sa = atan2(sun[0], -sun[2]), se = asin(sun[1]);
  return (dx, dy, dz, X, Y) => {
    const a = atan2(dx, -dz), e = asin(max(-1, min(1, dy)));
    const bt = bayer(X, Y);
    const ds = Math.hypot((a - sa) * 0.9, e - se);
    // haze: umber far from the sun, amber to gold near it
    const glow = exp(-ds * 1.7);
    let c = mixCol([0.2, 0.11, 0.045], [0.72, 0.42, 0.12], clamp01(glow * 1.5 + 0.12 * e + 0.1));
    c = mixCol(c, [1.0, 0.78, 0.4], clamp01((glow - 0.55) * 2.2));
    // leaf masses: soft dark olive blobs (out of focus), dithered edges
    const n = fbm3(a * 2.3 + 11, e * 2.6, t * 0.01, seed, 3);
    const leaf = clamp01((n - 0.47) * 6 + (bt - 0.5) * 0.5);
    c = mixCol(c, mixCol([0.06, 0.06, 0.02], [0.22, 0.2, 0.06], glow * 0.8), leaf * 0.92);
    // a second, nearer layer of leaves at the edges of frame
    const n2 = fbm3(a * 1.3 - 4, e * 1.5 + 2, 0.5, seed + 3, 2);
    const leaf2 = clamp01((n2 - 0.6) * 6 + (bt - 0.5) * 0.4) * clamp01(abs(a - sa) * 1.2 - 0.15);
    c = mixCol(c, [0.05, 0.04, 0.02], leaf2 * 0.9);
    // bokeh: round discs of sun through leaves (distance between unit directions), brighter near the sun
    const cs = 0.13;
    const ca = floor(a / cs), ce = floor(e / cs);
    let bk = 0;
    for (let ia = ca - 1; ia <= ca + 1; ia++) for (let ie = ce - 1; ie <= ce + 1; ie++) {
      const hh = hash3(ia, ie, 3, seed);
      if (hh < 0.7) continue;
      const cx = (ia + 0.2 + 0.6 * hash3(ia, ie, 4, seed)) * cs, cy = (ie + 0.2 + 0.6 * hash3(ia, ie, 5, seed)) * cs;
      const r = cs * (0.18 + 0.32 * hash3(ia, ie, 6, seed));
      const ce2 = cos(cy), vx = sin(cx) * ce2, vy = sin(cy), vz = -cos(cx) * ce2;
      const d = Math.hypot(dx - vx, dy - vy, dz - vz) / r;
      if (d < 1) {
        const near = exp(-Math.hypot((cx - sa) * 0.9, cy - se) * 1.6);
        const rim = d > 0.84 ? 1.3 : 1;
        bk = max(bk, (0.2 + 0.8 * near) * rim * (0.4 + 0.6 * (hh - 0.7) / 0.3));
      }
    }
    if (bk > 0) {
      const q = floor(bk * 4 + bt * 0.9) / 4;
      c = mixCol(c, [1.0, 0.8, 0.45], clamp01(q * (1 - leaf2)) * 0.6);
    }
    const k = 1 - dim;
    return [c[0] * k, c[1] * k, c[2] * k];
  };
}

// ---------- the web ----------

export const WEB = { N: 50, total: 1500, rOut: 0.9, rIn: 0.3, hubR: 0.13 };
const N = WEB.N;
/** The frame's radius at angle th (an irregular polygon, like a real orb). */
export const frameR = (th) => 1.0 + 0.07 * sin(2 * th + 0.7) + 0.05 * sin(3 * th + 2.1) + 0.03 * sin(5 * th + 0.3);
/** The angle of spoke j (slightly irregular). */
export const SPOKE0 = 1.728;
export const spokeAng = (j) => ((j % N) + N) % N * TAU / N + SPOKE0 + 0.02 * sin(j * 7.31 + 1.3);
/** Crossing k of the sticky spiral (k = 0 the outermost, the spiral winds inward, anticlockwise): its point on spoke k mod N. */
export function crossing(k) {
  const j = ((k % N) + N) % N, th = spokeAng(j);
  const r = frameR(th) * (WEB.rOut - (WEB.rOut - WEB.rIn) * (k / WEB.total));
  return [r * cos(th), r * sin(th), 0];
}
/** A continuous point along the spiral at progress p (between crossings floor(p) and floor(p)+1). */
export function spiralAt(p) {
  const k = floor(p), u = p - k;
  return lerp3(crossing(k), crossing(k + 1), u);
}
/** The unit direction of travel along the spiral at progress p. */
export function spiralDir(p) { return norm3(sub3(crossing(floor(p) + 1), crossing(floor(p)))); }

/**
 * The web's threads as segments { a, b, kind, w } (kind: "spoke" | "frame" | "hub" | "spiral" | "anchor"), for progress P
 * (crossings laid; the spiral is drawn up to P). Options: bow(seg point) -> z offset for a bulge (the fly's pull).
 */
export function webSegments(P, { from = 0, tail = null } = {}) {
  const segs = [];
  for (let j = 0; j < N; j++) {
    const th = spokeAng(j), R = frameR(th);
    segs.push({ a: [0.02 * cos(th), 0.02 * sin(th), 0], b: [R * cos(th), R * sin(th), 0], kind: "spoke" });
    const th2 = spokeAng(j + 1), R2 = frameR(th2);
    segs.push({ a: [R * cos(th), R * sin(th), 0], b: [R2 * cos(th2), R2 * sin(th2), 0], kind: "frame" });
    for (const hr of [0.035, 0.055, 0.075, 0.095, 0.115]) segs.push({ a: [hr * cos(th), hr * sin(th), 0], b: [hr * cos(th2), hr * sin(th2), 0], kind: "hub" });
  }
  // anchor lines from the frame out to the twigs
  for (const [th, L] of [[0.55, 2.4], [1.75, 2.6], [2.9, 2.2], [4.2, 2.6], [5.3, 2.5]]) {
    const R = frameR(th);
    segs.push({ a: [R * cos(th), R * sin(th), 0], b: [L * cos(th), L * sin(th), -0.05], kind: "anchor" });
  }
  const top = floor(P);
  for (let k = max(0, from); k < top; k++) segs.push({ a: crossing(k), b: crossing(k + 1), kind: "spiral", k });
  if (tail) segs.push(...tail);
  return segs;
}

// ---------- silk drawing ----------

const SILK = [1.0, 0.8, 0.42];
/** Project a world point with a render3d camera c (from makeCamera): returns [X, Y, dist, zc] or null behind. */
export function project(c, p) {
  const vx = p[0] - c.px, vy = p[1] - c.py, vz = p[2] - c.pz;
  const zc = vx * c.fx + vy * c.fy + vz * c.fz;
  if (zc < 1e-4) return null;
  const sx = (vx * c.rx + vy * c.ry + vz * c.rz) / zc, sy = (vx * c.ux + vy * c.uy + vz * c.uz) / zc;
  const hh = c.H / 2;
  return [sx / c.tanH * hh + c.W / 2 - 0.5, hh - sy / c.tanH * hh - 0.5, sqrt(vx * vx + vy * vy + vz * vz), zc];
}

function addPx(d, W, H, x, y, r, g, b) {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const i = y * W + x, p = d[i];
  const R = min(255, (p & 255) + r), G = min(255, ((p >>> 8) & 255) + g), Bb = min(255, ((p >>> 16) & 255) + b);
  d[i] = (255 << 24) | (Bb << 16) | (G << 8) | R;
}

/**
 * Draw silk segments over the frame. cam: the render3d camera spec; segs from webSegments (+ extras).
 * opts: { glow (overall), beads (true: bead sparkles on spiral segments), beadSpacing, silkR (world radius), hot: [p, r] a hot
 *         spot (the kick) where beads flash, beadFlash: 0-1, skipBeadsNear: [p, r] (beads drawn as spheres there) }
 */
export function drawSilk(fb, cam, segs, opts = {}) {
  const W = fb.w, H = fb.h, d = fb.data;
  const c = makeCamera(cam, W, H);
  const T = lastDepth(W, H);
  const glow = opts.glow ?? 1, silkR = opts.silkR ?? 0.00035, spacing = opts.beadSpacing ?? 0.009;
  const sun = opts.sun || SUN;
  const skip = opts.skipBeadsNear, hot = opts.hot;
  for (const s of segs) {
    const a = s.a, b = s.b;
    const pa = project(c, a), pb = project(c, b);
    if (!pa || !pb) continue;
    if ((pa[0] < -4 && pb[0] < -4) || (pa[0] > W + 4 && pb[0] > W + 4) || (pa[1] < -4 && pb[1] < -4) || (pa[1] > H + 4 && pb[1] > H + 4)) continue;
    // fibre highlight (Kajiya-Kay) with the view direction at the midpoint
    const Tn = norm3(sub3(b, a));
    const mid = mul3s(add3(a, b), 0.5);
    const V = norm3([c.px - mid[0], c.py - mid[1], c.pz - mid[2]]);
    const tl = dot3(Tn, sun), tv = dot3(Tn, V);
    const kk = max(0, sqrt(max(0, 1 - tl * tl)) * sqrt(max(0, 1 - tv * tv)) - tl * tv);
    const spec = kk ** 6;
    const kind = s.kind;
    const base = kind === "anchor" ? 0.4 : kind === "spiral" ? 0.42 : kind === "hub" ? 0.32 : 0.36;
    let I = (base + 1.1 * spec) * glow * (s.glow ?? 1);
    const col = s.color || SILK;
    const n = Math.ceil(max(abs(pb[0] - pa[0]), abs(pb[1] - pa[1]))) + 1;
    if (n > 4000) continue;
    for (let i = 0; i <= n; i++) {
      const u = i / n;
      // perspective-correct parameter along the 3D segment
      const iz = (1 - u) / pa[3] + u / pb[3];
      const w3 = (u / pb[3]) / iz;
      const X = round(lerp(pa[0], pb[0], u)), Y = round(lerp(pa[1], pb[1], u));
      if (X < 0 || Y < 0 || X >= W || Y >= H) continue;
      const dist = lerp(pa[2], pb[2], w3);
      if (T && dist > T[Y * W + X] - 0.002) continue;
      const px = dist * c.pixAng;
      const wpx = (2 * silkR) / px;
      const alpha = min(1, wpx) * I;
      const r = round(col[0] * 255 * alpha), g = round(col[1] * 255 * alpha), bb = round(col[2] * 255 * alpha);
      addPx(d, W, H, X, Y, r, g, bb);
      if (wpx > 1.6) { addPx(d, W, H, X + 1, Y, r >> 1, g >> 1, bb >> 1); addPx(d, W, H, X, Y + 1, r >> 1, g >> 1, bb >> 1); }
    }
    // glue beads on the sticky spiral: sparkles spaced along the thread
    if (kind === "spiral" && opts.beads !== false) {
      const L = sqrt(dot3(sub3(b, a), sub3(b, a)));
      const nb = floor(L / spacing);
      for (let i = 1; i < nb; i++) {
        const u = i / nb;
        const p = lerp3(a, b, u);
        if (skip && Math.hypot(p[0] - skip[0][0], p[1] - skip[0][1], p[2] - skip[0][2]) < skip[1]) continue;
        const pp = project(c, p);
        if (!pp) continue;
        const X = round(pp[0]), Y = round(pp[1]);
        if (X < 0 || Y < 0 || X >= W || Y >= H) continue;
        if (T && pp[2] > T[Y * W + X] - 0.002) continue;
        const hsh = hash3(s.k ?? 0, i, 9, 1);
        let k = (0.25 + 0.9 * spec + 0.5 * (hsh > 0.9 ? 1 : 0)) * glow;
        if (hot) { const dh = Math.hypot(p[0] - hot[0][0], p[1] - hot[0][1], p[2] - hot[0][2]); if (dh < hot[1]) k += (opts.beadFlash ?? 0) * (1 - dh / hot[1]) * 1.5; }
        const px = pp[2] * c.pixAng;
        const rpx = 0.0022 / px;
        const r = round(255 * min(1, k)), g = round(215 * min(1, k)), bb = round(120 * min(1, k));
        addPx(d, W, H, X, Y, r, g, bb);
        if (rpx > 0.9) { for (const [ox, oy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) addPx(d, W, H, X + ox, Y + oy, r >> 1, g >> 1, bb >> 1); }
      }
    }
  }
}

/**
 * Glue beads as real spheres near a point (close-ups): returns a sphereSet for the spiral beads within `radius` of `center`.
 * segs: spiral segments; pull(p) -> displaced point (optional).
 */
export function beadSpheres(segs, center, radius, { spacing = 0.009, r = 0.0022, flash = 0, hot = null, pull = null } = {}) {
  const X = [], Y = [], Z = [], R = [], F = [];
  for (const s of segs) {
    if (s.kind !== "spiral") continue;
    const a = s.a, b = s.b;
    const L = sqrt(dot3(sub3(b, a), sub3(b, a)));
    const nb = floor(L / spacing);
    for (let i = 1; i < nb; i++) {
      let p = lerp3(a, b, i / nb);
      if (Math.hypot(p[0] - center[0], p[1] - center[1], p[2] - center[2]) > radius) continue;
      if (pull) p = pull(p);
      X.push(p[0]); Y.push(p[1]); Z.push(p[2]);
      R.push(r * (0.8 + 0.4 * hash3(s.k ?? 0, i, 2, 3)));
      let f = 0;
      if (hot) { const dh = Math.hypot(p[0] - hot[0][0], p[1] - hot[0][1], p[2] - hot[0][2]); if (dh < hot[1]) f = flash * (1 - dh / hot[1]); }
      F.push(f);
    }
  }
  const n = X.length;
  const material = (h) => {
    const f = F[h.part] || 0;
    h.r = 1.0; h.g = 0.82; h.b = 0.45; h.spec = 1.2; h.shin = 60; h.rim = 2.2; h.wrap = 0.5;
    h.er = 0.18 + f * 0.8; h.eg = 0.13 + f * 0.6; h.eb = 0.05 + f * 0.3; h.outlineMul = 0;
  };
  return sphereSet({ n, x: Float32Array.from(X), y: Float32Array.from(Y), z: Float32Array.from(Z), r: Float32Array.from(R), material, outline: false, shadowOnGround: false });
}

/** Render a web-world frame: 3D objects over the forest, then silk, then bloom. */
export function drawWebWorld(g, { camera, objects = [], spheres = [], segs = [], silk = {}, sky = null, bloomK = 0.42, dof = null, fog = null }) {
  render3d(g.fb, { camera, light: LIGHT, sky: sky || goldSky({}), objects, spheres, outline: OUTLINE, levels: 48, dof, fog });
  if (segs.length) drawSilk(g.fb, camera, segs, silk);
  if (bloomK > 0) bloom(g.fb, { threshold: 0.78, strength: bloomK, radius: 3 });
}
