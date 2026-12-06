'use strict';
const C = require('./core');
const { mkObj, K_BOOM, K_ROBOT, K_ARROW, K_ROD, K_ARC, K_MESA, K_STAKE, K_TUFTS, K_SPH, PAL, BM } = C;

// ---------- vectors ----------
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const len = a => Math.hypot(a[0], a[1], a[2]);
const norm = a => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const lerp3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const mix = (a, b, t) => a + (b - a) * t;
const sat = x => x < 0 ? 0 : x > 1 ? 1 : x;
const clamp = (x, a, b) => x < a ? a : x > b ? b : x;

// easing
const ease = t => { t = sat(t); return t * t * (3 - 2 * t); };
const easeIO = t => { t = sat(t); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
const easeOut = t => { t = sat(t); return 1 - Math.pow(1 - t, 3); };
const easeIn = t => { t = sat(t); return t * t * t; };
const ramp = (t, a, b) => sat((t - a) / (b - a));

// column-major 3x3 from axes
const M3 = (ax, ay, az) => [ax[0], ax[1], ax[2], ay[0], ay[1], ay[2], az[0], az[1], az[2]];
const mApply = (m, v) => [m[0] * v[0] + m[3] * v[1] + m[6] * v[2], m[1] * v[0] + m[4] * v[1] + m[7] * v[2], m[2] * v[0] + m[5] * v[1] + m[8] * v[2]];
function rotY(a) { const c = Math.cos(a), s = Math.sin(a); return M3([c, 0, -s], [0, 1, 0], [s, 0, c]); }
function rotX(a) { const c = Math.cos(a), s = Math.sin(a); return M3([1, 0, 0], [0, c, s], [0, -s, c]); }
function mMul(A, B) { // A*B column-major
  const c0 = mApply(A, [B[0], B[1], B[2]]), c1 = mApply(A, [B[3], B[4], B[5]]), c2 = mApply(A, [B[6], B[7], B[8]]);
  return M3(c0, c1, c2);
}

// ---------- boomerang ----------
// heading a (in-plane), normal n (curved face), spin phi (CCW seen from n)
function boomBasis(a, n, phi) {
  n = norm(n);
  a = norm(sub(a, mul(n, dot(a, n))));
  const c = cross(a, n);
  const cp = Math.cos(phi), sp = Math.sin(phi);
  const lx = sub(mul(a, cp), mul(c, sp));
  const lz = add(mul(a, sp), mul(c, cp));
  return M3(lx, n, lz);
}
function boomObj(pos, m, opts = {}) {
  const o = mkObj(K_BOOM, pos[0], pos[1], pos[2], m, 1, 0.27);
  o.bm = 0.03;
  if (opts.cut) o.cut = opts.cut;
  if (opts.piece) o.piece = opts.piece;
  if (opts.piece) o.br = 1.5;
  return o;
}
const TIP1 = [BM.T1[0], 0.0, BM.T1[1]], TIP2 = [BM.T2[0], 0.0, BM.T2[1]], ELBOW = [BM.E[0], 0, BM.E[1]];

// ---------- robot ----------
const SHOULDER_Y = 0.62, SHOULDER_X = 0.235, UPPER = 0.18, FORE = 0.19;
function armFK(side, al, be, ga) {
  const S = [side * SHOULDER_X, SHOULDER_Y, 0];
  const phi = side * ga;
  const dir = a => { const c = Math.cos(a); return [c * Math.sin(phi), -c * Math.cos(phi), -Math.sin(a)]; };
  const U = dir(al), F = dir(al + be);
  const E = add(S, mul(U, UPPER)), Hd = add(E, mul(F, FORE));
  return { S, E, H: Hd, F };
}
function robotPose(p) {
  const r = armFK(1, p.aR ?? 0.12, p.bR ?? 0.25, p.gR ?? 0.18);
  const l = armFK(-1, p.aL ?? 0.12, p.bL ?? 0.25, p.gL ?? 0.18);
  const hm = mMul(rotY(p.yaw || 0), rotX(p.pitch || 0));
  return { rS: r.S, rE: r.E, rH: r.H, rF: r.F, lS: l.S, lE: l.E, lH: l.H, hm, bob: p.bob || 0,
    blink: p.blink || 0, happy: p.happy || 0, wide: p.wide || 0, chest: p.chest || 0 };
}
function robotObj(pos, yaw, pose) {
  const o = mkObj(K_ROBOT, pos[0], pos[1], pos[2], rotY(yaw), 1, 0.95);
  o.bc = [0, 0.62, 0]; o.pose = pose; o.bm = 0.08;
  return o;
}
function robotToWorld(pos, yaw, pose, v) {
  return add(pos, mApply(rotY(yaw), [v[0], v[1] + pose.bob, v[2]]));
}

// ---------- diagram things ----------
function arrowObj(a, b, r, col, emis = 1) {
  const d = sub(b, a), L = len(d), u = mul(d, 1 / L);
  const headLen = Math.min(L * 0.5, r * 7);
  const hb = sub(b, mul(u, headLen));
  const mid = lerp3(a, b, 0.5);
  const o = mkObj(K_ARROW, mid[0], mid[1], mid[2], null, 1, L / 2 + r * 2.5);
  o.a = a; o.b = b; o.r = r; o.data = hb; o.col = col; o.emis = emis; o.bm = r * 2; o.cast = false;
  return o;
}
function rodObj(a, b, r, col, emis = 1) {
  const mid = lerp3(a, b, 0.5);
  const o = mkObj(K_ROD, mid[0], mid[1], mid[2], null, 1, len(sub(b, a)) / 2 + r);
  o.a = a; o.b = b; o.r = r; o.col = col; o.emis = emis; o.bm = r * 2; o.cast = false;
  return o;
}
// arc in plane with basis m (local y = axis), radius R, angles a0->a1 (head at a1)
function arcObj(center, m, R, r, a0, a1, col) {
  const o = mkObj(K_ARC, center[0], center[1], center[2], m, 1, R + r * 3);
  o.R = R; o.r = r; o.a0 = a0; o.a1 = a1; o.col = col; o.emis = 1; o.cast = false; o.bm = r * 3;
  const dirSign = Math.sign(a1 - a0);
  const hl = r * 5.5 / R; // head angular length
  const ab = a1 - dirSign * hl;
  o.a1 = ab; // shaft ends at head base
  // head from base to tip along the tangent
  const bx = Math.cos(ab) * R, bz = Math.sin(ab) * R;
  const tx = Math.cos(a1) * R, tz = Math.sin(a1) * R;
  o.data = [bx, bz, tx, tz];
  return o;
}
function sphObj(c, r, col, emis = 1) {
  const o = mkObj(K_SPH, c[0], c[1], c[2], null, 1, r); o.r = r; o.col = col; o.emis = emis; o.bm = 0.01; o.cast = false; return o;
}

// ---------- environment ----------
const MESA_CLUSTERS = [
  { p: [-260, 0, -420], b: [0, 0, 40, 38, 22, 55, 15, 22, 26, 18, -40, 10, 16, 20, 14] },
  { p: [160, 0, -480], b: [0, 0, 60, 30, 25, -50, 20, 18, 22, 14] },
  { p: [420, 0, -150], b: [0, 0, 25, 44, 30, 10, 40, 20, 28, 18] },
  { p: [-480, 0, 60], b: [0, 0, 50, 34, 30, 40, -30, 18, 22, 16] },
  { p: [-120, 0, 480], b: [0, 0, 45, 40, 24, 60, 10, 20, 24, 18] },
  { p: [380, 0, 360], b: [0, 0, 35, 30, 28] },
];
function mesas() {
  return MESA_CLUSTERS.map(c => {
    const o = mkObj(K_MESA, c.p[0], c.p[1], c.p[2], null, 1, 110);
    o.data = c.b; o.bc = [0, 20, 0]; o.bm = 5; o.cast = false; o.fogK = 0.3;
    return o;
  });
}
// scattered spinifex tufts and rocks inside a disc (deterministic)
function tufts(center, radius, count = 24, seed = 3, avoid = null) {
  const out = [];
  for (let i = 0; i < count * 3 && out.length < count; i++) {
    const a = C.hash1(i * 17 + seed) * Math.PI * 2, r = Math.sqrt(C.hash1(i * 23 + seed * 7)) * radius;
    const x = center[0] + Math.cos(a) * r, z = center[2] + Math.sin(a) * r;
    if (avoid && Math.hypot(x - avoid[0], z - avoid[2]) < avoid[3]) continue;
    const rock = C.hash1(i * 5 + seed) < 0.3;
    const sc = 0.6 + 0.8 * C.hash1(i * 11 + seed);
    const o = mkObj(K_TUFTS, x, 0, z, null, 1, 0.45 * sc);
    o.r = sc; o.a0 = rock ? 1 : 0; o.R = C.hash1(i * 3 + seed) * 6; o.bc = [0, 0.12 * sc, 0]; o.bm = 0.03;
    out.push(o);
  }
  return out;
}
function stakeObj(p, yaw = 0) {
  const o = mkObj(K_STAKE, p[0], p[1], p[2], rotY(yaw), 1, 1.0);
  o.bc = [-0.2, 0.9, 0]; o.bm = 0.1;
  return o;
}

function envBase(t, opts = {}) {
  const sunAz = opts.sunAz ?? -0.6, sunEl = opts.sunEl ?? 0.2;
  const sunDir = norm([Math.sin(sunAz) * Math.cos(sunEl), Math.sin(sunEl), -Math.cos(sunAz) * Math.cos(sunEl)]);
  return {
    time: t,
    sunDir, sunCol: [1.0, 0.86, 0.62],
    sky: { top: PAL.skyTop, mid: PAL.skyMid, low: PAL.skyLow, halo: [1.0, 0.85, 0.58], cloud: [0.95, 0.62, 0.40] },
    clouds: true,
    fog: opts.fog ?? 0.006,
    fogCol: [0.98, 0.64, 0.36],
    bloom: 1.0,
    shafts: opts.shafts ?? 0,
    objects: [],
    points: [],
  };
}

// dust motes floating around a point (world space), drawn as tiny glints
function dust(t, center, radius, n, seed = 1) {
  const pts = [];
  for (let i = 0; i < n; i++) {
    const h1 = C.hash1(i * 7 + seed), h2 = C.hash1(i * 13 + seed * 3), h3 = C.hash1(i * 29 + seed * 5);
    const sp = 0.15 + 0.2 * C.hash1(i * 31 + seed);
    let x = center[0] + (h1 - 0.5) * 2 * radius + Math.sin(t * 0.7 + i) * 0.2 + t * sp;
    let y = center[1] + (h2 - 0.5) * 2 * radius * 0.6 + Math.sin(t * 1.1 + i * 2.3) * 0.15;
    let z = center[2] + (h3 - 0.5) * 2 * radius;
    // wrap x inside the box so motes never run out
    const span = 2 * radius; x = center[0] - radius + ((((x - center[0] + radius) % span) + span) % span);
    if (y < 0.05) y = 0.05 + (0.05 - y);
    const tw = 0.5 + 0.5 * Math.sin(t * 3 + i * 1.7);
    pts.push([x, y, z, 1.0, 0.9, 0.7, 0.35 + 0.5 * tw, 1, 0.25]);
  }
  return pts;
}

module.exports = { add, sub, mul, dot, cross, len, norm, lerp3, mix, sat, clamp, ease, easeIO, easeOut, easeIn, ramp,
  M3, mApply, rotY, rotX, mMul, boomBasis, boomObj, TIP1, TIP2, ELBOW, armFK, robotPose, robotObj, robotToWorld,
  arrowObj, rodObj, arcObj, sphObj, mesas, tufts, stakeObj, envBase, dust };
