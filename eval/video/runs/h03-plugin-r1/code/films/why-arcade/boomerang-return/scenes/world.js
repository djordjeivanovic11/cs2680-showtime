// The world of "why does a boomerang come back?": one mown sports field on a clear morning (green stripes, white chalk,
// a poplar line on the horizon), a thrower in a cobalt shirt, and the hero: a striped wooden boomerang drawn as a real
// spinning wing pair. Also the four-arm cross, the cut wing slice, 3D arrows (yellow = speed, pink = lift), the trail,
// and the flight paths. Units: metres; ground at y = 0; the thrower stands at the origin facing +z.
// Pure functions of their arguments (no clocks, no randomness: integer hashes only).
import { render3d, sdfObject, sphereSet, groundPlane, sdRoundCone, sdCapsule, sdTorus, smin, clamp01, smoothstep, mixCol, noise3, fbm3, hash3 } from "../../../../toolkits/pixel-space/kit/sdf.js";
import { crew, crewPoint } from "../../../../toolkits/pixel-space/kit/sdf-crew.js";
import { bloom } from "../../../../toolkits/pixel-space/kit/lit.js";
import { BAYER8 } from "../../../../toolkits/pixel-space/runtime/bayer.js";

const { sqrt, abs, min, max, sin, cos, atan2, PI, hypot, floor } = Math;
export const TAU = PI * 2;
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, u) => a + (b - a) * u;
export const lerp3 = (a, b, u) => [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u)];
export const seg = (t, a, b) => clamp01((t - a) / (b - a));
export const ease = {
  io: (u) => u * u * (3 - 2 * u),
  inOut: (u) => (u < 0.5 ? 4 * u * u * u : 1 - (-2 * u + 2) ** 3 / 2),
  out: (u) => 1 - (1 - u) ** 3,
  in: (u) => u * u * u,
  outBack: (u) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * (u - 1) ** 3 + c1 * (u - 1) ** 2; },
};
const bayer = (X, Y) => BAYER8[((Y & 7) << 3) | (X & 7)] / 64;

// ---------- vectors and 3x3 (row-major, world = M * local) ----------
export const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const scl = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const norm = (a) => { const l = hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
export const mad = (a, b, k) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
export function mul3(a, b) {
  const o = new Array(9);
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) o[i * 3 + j] = a[i * 3] * b[j] + a[i * 3 + 1] * b[3 + j] + a[i * 3 + 2] * b[6 + j];
  return o;
}
export const rotY = (a) => { const c = cos(a), s = sin(a); return [c, 0, s, 0, 1, 0, -s, 0, c]; };
/** Rotation about a unit axis by angle a (Rodrigues). */
export function rotAxisM(u, a) {
  const c = cos(a), s = sin(a), k = 1 - c, [x, y, z] = u;
  return [c + x * x * k, x * y * k - z * s, x * z * k + y * s, y * x * k + z * s, c + y * y * k, y * z * k - x * s, z * x * k - y * s, z * y * k + x * s, c + z * z * k];
}
export const apply = (M, v) => [M[0] * v[0] + M[1] * v[1] + M[2] * v[2], M[3] * v[0] + M[4] * v[1] + M[5] * v[2], M[6] * v[0] + M[7] * v[1] + M[8] * v[2]];
/** The boomerang's frame: local y = spin axis n (the top face, where its lift points), local z = forward f, x = n x f; then the spin. */
export function boomFrame(n, f, spin = 0) {
  n = norm(n);
  f = norm(sub(f, scl(n, dot(f, n))));
  const x = cross(n, f);
  const B = [x[0], n[0], f[0], x[1], n[1], f[1], x[2], n[2], f[2]];
  return mul3(B, rotY(spin));
}

// ---------- colours, light ----------
export const COL = {
  wood: [0.74, 0.47, 0.25], woodDark: [0.52, 0.3, 0.15], cream: [0.98, 0.93, 0.8], band: [0.86, 0.3, 0.16], teal: [0.12, 0.62, 0.66],
  speed: [1.0, 0.84, 0.18], lift: [1.0, 0.36, 0.4], ghost: [0.82, 0.9, 1.0], chalk: [0.96, 0.97, 0.92], trail: [1, 1, 0.96], trailSoft: [0.66, 0.84, 1.0],
  grassA: [0.36, 0.62, 0.24], grassB: [0.29, 0.53, 0.2],
};
export const MORNING = { dir: [0.55, 0.72, -0.42], color: [1.22, 1.13, 0.95], ambSky: [0.55, 0.66, 0.78], ambGround: [0.42, 0.5, 0.3], rimDir: [-0.5, 0.4, 0.75], rimColor: [1.0, 0.95, 0.82], bands: 3, shadowK: 7 };
export const OUTLINE = { mul: 0.36, tint: [0.05, 0.08, 0.04] };

// ---------- sky: clear morning, soft blocky clouds, a poplar and stand line on the horizon ----------
export function morningSky({ t = 0, sunAz = 2.4, sunEl = 0.5 } = {}) {
  return (dx, dy, dz, X, Y) => {
    const e = dy, a = atan2(dx, -dz);
    const bt = bayer(X, Y);
    let c = mixCol([0.86, 0.92, 0.94], [0.32, 0.58, 0.9], clamp01(e * 2.2) ** 0.8);
    // clouds: two bands of soft cumulus, stepped with the dither
    const ca = cos(a + t * 0.006), sa = sin(a + t * 0.006);
    const n = fbm3(ca * 2.6 + 9, e * 9, sa * 2.6 + 9, 11, 4);
    const cl = clamp01((n - 0.52) * 4) * smoothstep(0.03, 0.12, e) * (1 - smoothstep(0.42, 0.7, e));
    if (cl > bt * 0.9 + 0.05) c = mixCol(c, n > 0.62 ? [1, 0.99, 0.96] : [0.84, 0.88, 0.94], 0.85);
    // sun glow
    const sd = hypot(a - sunAz, e - sunEl);
    if (sd < 0.35) c = mixCol(c, [1, 0.97, 0.86], clamp01(1 - sd / 0.35) ** 2 * 0.7);
    // the horizon: a line of poplars and round trees, dark green, with a low white stand far off
    const ta = cos(a), tb = sin(a);
    const tree = 0.018 + 0.022 * fbm3(ta * 8 + 20, 0.5, tb * 8 + 20, 5, 3) + 0.03 * max(0, sin(a * 37 + 2 * noise3(ta * 5 + 7, 0.5, tb * 5 + 7, 2))) ** 6;
    if (e < tree) {
      const lit = sin(a * 60 + e * 300 + noise3(ta * 25 + 40, e * 200, tb * 25 + 40, 4) * 3) > 0.2;
      c = e < tree - 0.004 ? (lit ? [0.17, 0.3, 0.17] : [0.12, 0.23, 0.13]) : [0.24, 0.38, 0.2];
    }
    const stand = sin(a * 5 + 0.7) > 0.82 && e < 0.012;
    if (stand) c = e > 0.008 ? [0.86, 0.86, 0.82] : [0.6, 0.62, 0.6];
    return c;
  };
}

// ---------- the field: mowing stripes, speckle, chalk lines ----------
/** lines: [{ kind: "seg", a: [x,z], b: [x,z] } | { kind: "circle", c: [x,z], r } | { kind: "arc" ... }], width in metres. */
export function field({ lines = [], width = 0.12, stripe = 5, stripeDir = "z" } = {}) {
  const material = (h) => {
    const x = h.x, z = h.z;
    const k = floor((stripeDir === "z" ? z : x) / stripe) & 1;
    let c = k ? COL.grassA : COL.grassB;
    // speckle: pixel-scale grass texture (fades with distance) plus large soft patches
    const p = max(h.px, 1e-3);
    const sp = hash3(floor(x / max(p, 0.05)), floor(z / max(p, 0.05)), 0, 7);
    const near = clamp01(1 - p / 0.6);
    const patch = noise3(x * 0.08, z * 0.08, 0, 3) - 0.5;
    const m = 1 + patch * 0.18 + (sp - 0.5) * 0.16 * near;
    c = [c[0] * m, c[1] * m, c[2] * m];
    // chalk
    const w = max(width, p * 0.9) * 0.5;
    for (const L of lines) {
      let d;
      if (L.kind === "circle") d = abs(hypot(x - L.c[0], z - L.c[1]) - L.r);
      else {
        const ax = L.a[0], az = L.a[1], bx = L.b[0] - ax, bz = L.b[1] - az;
        const u = clamp01(((x - ax) * bx + (z - az) * bz) / (bx * bx + bz * bz));
        d = hypot(x - ax - bx * u, z - az - bz * u);
      }
      if (d < w * (L.w || 1)) { c = COL.chalk; break; }
    }
    h.r = c[0]; h.g = c[1]; h.b = c[2];
    h.outlineMul = 0;
  };
  return groundPlane({ y: 0, material, maxDist: 900 });
}
/** A throwing circle with a cross line, at the origin (the small loops' field). */
export const THROW_LINES = [
  { kind: "circle", c: [0, 0], r: 1.6 },
  { kind: "seg", a: [-30, -2.5], b: [30, -2.5] },
  { kind: "seg", a: [-30, 30], b: [30, 30] },
  { kind: "seg", a: [-30, -2.5], b: [-30, 30] },
  { kind: "seg", a: [30, -2.5], b: [30, 30] },
];
/** A football pitch (length along z) from z0, 105 x 68. */
export function pitchLines(z0, L = 105, W = 68) {
  const hw = W / 2, z1 = z0 + L, zm = z0 + L / 2;
  return [
    { kind: "seg", a: [-hw, z0], b: [hw, z0] }, { kind: "seg", a: [-hw, z1], b: [hw, z1] },
    { kind: "seg", a: [-hw, z0], b: [-hw, z1] }, { kind: "seg", a: [hw, z0], b: [hw, z1] },
    { kind: "seg", a: [-hw, zm], b: [hw, zm] }, { kind: "circle", c: [0, zm], r: 9.15 },
    // penalty boxes
    { kind: "seg", a: [-20.16, z0 + 16.5], b: [20.16, z0 + 16.5] }, { kind: "seg", a: [-20.16, z0], b: [-20.16, z0 + 16.5] }, { kind: "seg", a: [20.16, z0], b: [20.16, z0 + 16.5] },
    { kind: "seg", a: [-20.16, z1 - 16.5], b: [20.16, z1 - 16.5] }, { kind: "seg", a: [-20.16, z1], b: [-20.16, z1 - 16.5] }, { kind: "seg", a: [20.16, z1], b: [20.16, z1 - 16.5] },
  ];
}

// ---------- the boomerang ----------
const ARM = { len: 0.27, half: 52.5 * PI / 180, w0: 0.03, w1: 0.024, th: 0.011 };
const EZ = 0.079;   // the elbow sits forward so the spin centre is near the middle
const D1 = [sin(ARM.half), 0, -cos(ARM.half)], D2 = [-sin(ARM.half), 0, -cos(ARM.half)];
/** distance in the boomerang's plane to an arm's centre line from (0, EZ) along d, with the along-arm fraction. */
function armD(x, z, d) {
  const px = x, pz = z - EZ;
  const u = clamp01((px * d[0] + pz * d[2]) / ARM.len) ;
  const qx = px - d[0] * ARM.len * u, qz = pz - d[2] * ARM.len * u;
  return [sqrt(qx * qx + qz * qz) - lerp(ARM.w0, ARM.w1, u), u];
}
/** A rounded slab: in-plane distance dp (negative inside), half thickness th, with a slight camber (thicker top). */
function slab(dp, y, th) {
  const yy = y > 0 ? y * 0.85 : y;   // a wing: a touch fuller on top (scaled down only, so the distance stays conservative)
  const r = th;
  const qx = dp + r, qy = abs(yy) - th + r * 0.999;
  const ox = max(qx, 0), oy = max(qy, 0);
  return sqrt(ox * ox + oy * oy) + min(max(qx, qy), 0) - r;
}
export function boomLocalSDF(x, y, z) {
  const [a] = armD(x, z, D1), [b] = armD(x, z, D2);
  const dp = smin(a, b, 0.025);
  return slab(dp, y, ARM.th);
}
const CROSS_DIRS = [[1, 0, 0], [0, 0, 1], [-1, 0, 0], [0, 0, -1]];
export function crossLocalSDF(x, y, z) {
  let dp = 1e9;
  for (const d of CROSS_DIRS) {
    const u = clamp01((x * d[0] + z * d[2]) / 0.22);
    const qx = x - d[0] * 0.22 * u, qz = z - d[2] * 0.22 * u;
    dp = smin(dp, sqrt(qx * qx + qz * qz) - lerp(0.032, 0.026, u), 0.03);
  }
  return slab(dp, y, ARM.th);
}

/**
 * A boomerang object. pos (world), M (3x3 frame from boomFrame), size (scale: 1 = real, 0.41 m tip to tip),
 * kind: "v" | "cross", look: "wood" | "ghost" | "teal", glow (0-1, elbow highlight), topTint (0-1 flashes the top arm yellow).
 */
export function boomerang({ pos, M, size = 1, kind = "v", look = "wood", glow = 0, topTint = 0, id = "boom", castShadow = false }) {
  const MT = [M[0], M[3], M[6], M[1], M[4], M[7], M[2], M[5], M[8]];
  const f = kind === "cross" ? crossLocalSDF : boomLocalSDF;
  const map = (x, y, z) => f(MT[0] * x + MT[1] * y + MT[2] * z, MT[3] * x + MT[4] * y + MT[5] * z, MT[6] * x + MT[7] * y + MT[8] * z);
  const material = (h) => {
    const lx = MT[0] * h.lx + MT[1] * h.ly + MT[2] * h.lz, ly = MT[3] * h.lx + MT[4] * h.ly + MT[5] * h.lz, lz = MT[6] * h.lx + MT[7] * h.ly + MT[8] * h.lz;
    if (look === "ghost") { h.r = COL.ghost[0]; h.g = COL.ghost[1]; h.b = COL.ghost[2]; h.unlit = 0.55; h.rim = 0.4; h.outlineMul = 0.6; return; }
    // grain along the arm
    let c = COL.wood;
    let u = 0, along = 0;
    if (kind === "v") { const A = armD(lx, lz, D1), B = armD(lx, lz, D2); u = A[0] < B[0] ? A[1] : B[1]; along = A[0] < B[0] ? 1 : -1; }
    else { u = clamp01(hypot(lx, lz) / 0.22); }
    const gr = noise3(u * 9, (lx + lz) * 60, 0, 3);
    c = mixCol(COL.wood, COL.woodDark, clamp01((gr - 0.45) * 2.2) * 0.6);
    const top = true;   // painted on both faces
    if (top) {
      // painted top: a band at the elbow, two cream stripes near each tip
      const accent = look === "teal" ? COL.teal : COL.band;
      if (u < 0.13) c = accent;
      else if ((u > 0.58 && u < 0.68) || (u > 0.78 && u < 0.86)) c = COL.cream;
      if (topTint > 0 && kind === "v") {
        // highlight the arm that is currently on top in world space (world y of the arm's mid point)
        const mid = along > 0 ? D1 : D2;
        const wy = M[3] * mid[0] + M[4] * mid[1] + M[5] * mid[2];
        if (wy > 0.25) c = mixCol(c, COL.speed, topTint * 0.75);
      }
      h.spec = 0.35; h.shin = 30;
    } else { h.spec = 0.12; }
    if (glow > 0 && u < 0.2) { h.er = COL.lift[0] * glow * 0.6; h.eg = COL.lift[1] * glow * 0.6; h.eb = COL.lift[2] * glow * 0.6; }
    h.r = c[0]; h.g = c[1]; h.b = c[2];
  };
  return sdfObject({ map, bound: [0, 0, 0, 0.3], origin: pos, scale: size, material, id, minPx: 0.3, castShadow });
}

// ---------- the cut wing (b5): one arm's slice with its airfoil face ----------
/** Airfoil in (z, y): chord c along z, leading edge at -c/2 (round), trailing edge +c/2 (thin), curved top, flat bottom. */
function airfoil2(z, y, c = 1, t = 0.2) {
  const a = z < -0.15 * c ? 0.35 * c : 0.65 * c;
  const zc = z + 0.15 * c;
  const top = (hypot(zc / a, y / t) - 1) * min(a, t);
  const bottom = -(y + 0.02 * c);
  return max(top, bottom);
}
/** A slab of wing: chord 1 (local units), span `span` along x, centred at x = cx. */
export function wingSlice({ pos, size = 1, cx = 0, span = 1.2, M = [1, 0, 0, 0, 1, 0, 0, 0, 1], id = "slice", face = 1 }) {
  const MT = [M[0], M[3], M[6], M[1], M[4], M[7], M[2], M[5], M[8]];
  const map = (X, Y, Z) => {
    const x = MT[0] * X + MT[1] * Y + MT[2] * Z, y = MT[3] * X + MT[4] * Y + MT[5] * Z, z = MT[6] * X + MT[7] * Y + MT[8] * Z;
    const d2 = airfoil2(z, y);
    const r = 0.012;
    const dx = abs(x - cx) - span / 2 + r;
    const ox = max(dx, 0), oy = max(d2 + r, 0);
    return sqrt(ox * ox + oy * oy) + min(max(dx, d2 + r), 0) - r;
  };
  const material = (h) => {
    const x = MT[0] * h.lx + MT[1] * h.ly + MT[2] * h.lz, y = MT[3] * h.lx + MT[4] * h.ly + MT[5] * h.lz, z = MT[6] * h.lx + MT[7] * h.ly + MT[8] * h.lz;
    const cut = abs(x - cx) > span / 2 - 0.02 && Math.sign(x - cx) === face;
    if (cut) {
      // end grain: light wood with growth rings
      const ring = sin(hypot(z * 3 + 2.5, y * 3 + 3) * 22 + noise3(z * 8, y * 8, 0, 4) * 2.5);
      const c = ring > 0.55 ? [0.8, 0.6, 0.36] : [0.93, 0.76, 0.5];
      h.r = c[0]; h.g = c[1]; h.b = c[2]; h.spec = 0.05;
      return;
    }
    const gr = noise3(x * 4, z * 30 + y * 40, 0, 6);
    let c = mixCol(COL.wood, COL.woodDark, clamp01((gr - 0.45) * 2.2) * 0.6);
    if (y > 0.02 && abs(x - cx + 0.3) < 0.09) c = COL.cream;
    h.r = c[0]; h.g = c[1]; h.b = c[2]; h.spec = y > 0 ? 0.3 : 0.1; h.shin = 24;
  };
  return sdfObject({ map, bound: [cx, 0, 0, span / 2 + 0.7], origin: pos, scale: size, material, id });
}

// ---------- arrows ----------
/** A 3D arrow from a to b (world), shaft radius r; colour col; grow 0-1 draws it out from a. */
export function arrow({ a, b, r = 0.02, col = COL.speed, grow = 1, id = "arrow", unlit = 0.35 }) {
  const bb = lerp3(a, b, clamp01(grow));
  const L = hypot(bb[0] - a[0], bb[1] - a[1], bb[2] - a[2]);
  const hl = min(L * 0.45, r * 5.5);
  const dir = L > 1e-6 ? scl(sub(bb, a), 1 / L) : [0, 1, 0];
  const hb = mad(bb, dir, -hl);
  const c = scl(add(a, bb), 0.5);
  const map = (x, y, z) => {
    const X = x + c[0], Y = y + c[1], Z = z + c[2];
    const s = sdCapsule(X, Y, Z, a[0], a[1], a[2], hb[0], hb[1], hb[2], r);
    const h = sdRoundCone(X, Y, Z, hb[0], hb[1], hb[2], bb[0], bb[1], bb[2], r * 2.6, r * 0.3);
    return min(s, h);
  };
  const material = (h) => { h.r = col[0]; h.g = col[1]; h.b = col[2]; h.unlit = unlit; h.spec = 0.4; h.rim = 0.6; };
  return sdfObject({ map, bound: [0, 0, 0, L / 2 + r * 4 + 0.01], origin: c, scale: 1, material, id, castShadow: false, ao: false });
}
/** A curved arrow: an arc of radius R about the axis `ax` at centre c, from angle a0 to a1 (in the plane), with a head. */
export function arcArrow({ c, ax = [0, 1, 0], R = 0.5, a0 = 0, a1 = 4, r = 0.02, col = COL.speed, id = "arc" }) {
  const u = norm(ax);
  const e1 = norm(cross(abs(u[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0], u)), e2 = cross(u, e1);
  const pt = (a) => add(c, add(scl(e1, R * cos(a)), scl(e2, R * sin(a))));
  const N = 18, pts = [];
  for (let i = 0; i <= N; i++) pts.push(pt(lerp(a0, a1, i / N)));
  const tip = pt(a1 + 0.35 * Math.sign(a1 - a0));
  const map = (x, y, z) => {
    let d = 1e9;
    for (let i = 0; i < N; i++) { const p = pts[i], q = pts[i + 1]; d = min(d, sdCapsule(x, y, z, p[0], p[1], p[2], q[0], q[1], q[2], r)); }
    const e = pts[N];
    d = min(d, sdRoundCone(x, y, z, e[0], e[1], e[2], tip[0], tip[1], tip[2], r * 2.6, r * 0.3));
    return d;
  };
  const material = (h) => { h.r = col[0]; h.g = col[1]; h.b = col[2]; h.unlit = 0.35; h.rim = 0.6; };
  return sdfObject({ map, bound: [c[0], c[1], c[2], R + r * 4 + 0.4], material, id, castShadow: false, ao: false });
}

// ---------- the trail: white dots in the air ----------
/** pts: [[x,y,z], ...]; r: dot radius; colour. */
export function trail(pts, r = 0.08, colr = COL.trail, cam = null) {
  const n = pts.length;
  const X = new Float64Array(n), Y = new Float64Array(n), Z = new Float64Array(n), R = new Float64Array(n);
  pts.forEach((p, i) => {
    X[i] = p[0]; Y[i] = p[1]; Z[i] = p[2];
    // with a camera {pos, k, lo, hi}: a radius that holds about the same pixel size at any distance
    const base = cam ? clamp(hypot(p[0] - cam.pos[0], p[1] - cam.pos[1], p[2] - cam.pos[2]) * cam.k, cam.lo, cam.hi) : r;
    R[i] = base * (0.55 + 0.45 * (i / max(1, n - 1)));
  });
  const material = (h) => { h.r = colr[0]; h.g = colr[1]; h.b = colr[2]; h.unlit = 0.8; h.outlineMul = 0; };
  return sphereSet({ n, x: X, y: Y, z: Z, r: R, material, outline: false, shadowOnGround: false });
}

// ---------- flight paths ----------
/** The small loop (radius R about the centre (R, 0, 0)): θ in [0, 2π]; returns { p, f (forward), n (spin axis, inward + layover) }. */
export function loopAt(theta, { R = 12, h0 = 1.6, hMax = 3.6, lay0 = 0.25, lay1 = 1.0 } = {}) {
  const p = [R - R * cos(theta), h0 + hMax * sin(clamp(theta, 0, TAU) / 2), R * sin(theta)];
  const f = norm([sin(theta), 0.12 * cos(theta / 2), cos(theta)]);
  const inward = norm([R - p[0], 0, -p[2]]);
  const lay = lerp(lay0, lay1, clamp01(theta / TAU));      // lays over towards flat as it comes home
  const n = norm(add(scl(inward, cos(lay)), [0, sin(lay), 0]));
  return { p, f, n };
}
/** The record long-distance loop: an oval 238 m out along +z, 70 m wide; θ in [0, 2π]. */
export function recordAt(theta) {
  const p = [36 * sin(theta) * (1 - 0.25 * cos(theta)), 1.7 + 20 * sin(clamp(theta, 0, TAU) / 2) ** 1.2, 119 * (1 - cos(theta))];
  const q = [36 * sin(theta + 0.01) * (1 - 0.25 * cos(theta + 0.01)), p[1], 119 * (1 - cos(theta + 0.01))];
  const f = norm(sub(q, p));
  const n = norm(add(scl(norm([-f[2], 0, f[0]]), -0.9), [0, 0.45, 0]));
  return { p, f, n };
}
export function pathPts(fn, th0, th1, step = 0.08, opts) {
  const pts = [];
  if (th1 <= th0) return pts;
  for (let th = th0; th < th1; th += step) pts.push(fn(th, opts).p);
  return pts;
}

// ---------- the thrower ----------
export const THROWER = { skin: [0.78, 0.55, 0.38], hair: [0.12, 0.08, 0.06], hat: null, vest: null, band: null, shirt: [0.16, 0.34, 0.86], pants: [0.94, 0.93, 0.88],
  boots: [0.96, 0.36, 0.22], iris: [0.25, 0.16, 0.08], hairStyle: "curly", beard: false, cheek: true };
/** pose helpers: "ready", "wind", "release", "catch", "cheer"; u blends wind -> release. */
export function throwerPose({ pos = [0, 0, 0], yaw = 0, phase = "ready", u = 0, mood = "focus", mouth = "smile", blink = 0, headPitch = 0.15, headYaw = 0, look = [0, 0.3] }) {
  let r, l, lean = 0.05;
  if (phase === "wind") { r = { raise: lerp(0.5, 2.7, u), swing: 0.25, bend: lerp(0.3, 1.2, u), hand: "fist" }; l = { raise: lerp(0.3, 1.1, u), swing: 0.2, bend: 0.4, hand: "open" }; lean = lerp(0.05, -0.12, u); }
  else if (phase === "release") { r = { raise: lerp(2.7, 1.25, u), swing: lerp(0.25, -0.1, u), bend: lerp(1.2, 0.1, u), hand: u > 0.45 ? "open" : "fist" }; l = { raise: lerp(1.1, 0.4, u), swing: 0.25, bend: 0.4, hand: "open" }; lean = lerp(-0.12, 0.22, u); }
  else if (phase === "catch") { r = { raise: lerp(0.4, 1.75, u), swing: lerp(0.1, -0.1, u), bend: 0.25, hand: "open" }; l = { raise: lerp(0.3, 1.7, u), swing: lerp(0.1, -0.15, u), bend: 0.25, hand: "open" }; lean = 0.05; }
  else if (phase === "cheer") { r = { raise: lerp(1.7, 2.9, u), swing: 0.2, bend: 0.2, hand: "fist" }; l = { raise: lerp(1.7, 2.6, u), swing: 0.35, bend: 0.3, hand: "open" }; }
  else { r = { raise: 0.25, swing: 0.15, bend: 0.5, hand: "fist" }; l = { raise: 0.15, swing: 0.15, bend: 0.3, hand: "open" }; }
  return { id: "thrower", look: THROWER, pos, yaw, lean, head: { pitch: headPitch, yaw: headYaw, tilt: 0 }, face: { mood, mouth, open: 0.5, blink, look },
    arms: { l, r }, legs: { stride: phase === "release" ? 0.35 * u : 0, spread: 0.25 } };
}
export const thrower = (pose) => crew(pose);
export const throwerHand = (pose, side = "handR") => crewPoint(pose, side);

// ---------- drawing ----------
export function drawWorld(g, { camera, objects = [], spheres = [], lines = THROW_LINES, t = 0, fog = 0.0016, bloomK = 0.22, light = MORNING, stripe = 5 }) {
  render3d(g.fb, { camera, light, sky: morningSky({ t }), ground: field({ lines, stripe }), objects, spheres, outline: OUTLINE, levels: 48,
    fog: fog ? { color: [0.8, 0.88, 0.92], density: fog } : null });
  if (bloomK > 0) bloom(g.fb, { threshold: 0.88, strength: bloomK, radius: 3 });
}
export const look = (pos, target, fov = 44, roll = 0) => ({ pos, target, fov, roll });
