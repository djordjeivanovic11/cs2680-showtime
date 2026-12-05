// A posable human hand with a forearm, a striped sleeve and a wristwatch, for the SDF renderer (kit/sdf.js).
// v2 (2026-11-13, owner: "hands are super fucked up"): real proportions, joint limits, staggered curls, readable knuckles
// and nails, a thumb rooted low on the palm with a fleshy pad, and a CONTACT SOLVER that puts fingertips on an object's
// surface and solves the joint angles, so a grip touches and never penetrates.
//
// Hand space: palm centre at the origin, fingers along +y, the palm faces +z (the back of the hand is -z), the thumb is
// on +x (a right hand; `side: -1` mirrors it into a left hand). Units: the palm (wrist crease to the knuckles) is about
// 0.37 long and the middle finger about the same. Place it with pos, R (3x3, hand -> world, row-major) and scale.
//
// Proportions (anatomy-and-motion.md section 2): the middle finger is longest, index and ring about 7/8 of it, the
// pinky's tip reaches the ring's last joint; each finger is three segments (about 2/3 each) tapering to the tip; the
// knuckles form an arc; the thumb is rooted low near the wrist, three segments, relaxed tip about the index's first joint.
//
// pose = {
//   pos, R, scale, side (1 right, -1 left),
//   curl: [index, middle, ring, pinky] 0-1 (or one number for all): natural flexion with staggered joints (the pinky
//         curls a little more and earlier), spread 0-1 (fan the fingers; they converge as they curl),
//   joints: [[mcp, pip, dip, splay?] x 4] radians, overrides curl (what the contact solver writes),
//   thumb: { abduct 0-1 (out from the palm), oppose 0-1 (across the palm), bend 0-1 (curl the two outer joints),
//            mcp, ip (radians, override bend) },
//   arm (forearm length, default 0.8), sleeve: { from, colors: [a, b], stripe, cuff } | false, watch: {...} | false,
//   skin [r,g,b], nail [r,g,b], look
// }
// Joint limits (radians, enforced by the solver and clamped here): mcp -0.35..1.6, pip 0..1.75, dip 0..1.25, splay +-0.35;
// thumb abduct -0.2..1.2, oppose -0.2..1.7, mcp -0.2..1.2, ip -0.5..1.4.
//
// Contact: solveGrip(pose, { contacts: [{ finger, p, n }], sdf }) -> pose whose fingertip pads rest on the surface points
// p (world, outward normal n); handClearance(pose, sdf) reports the signed distance of every tip and segment to an object
// (negative = inside: a bug); contactOn(sdf, aim) projects a point onto a surface.
// Pure functions of their arguments: no clocks, no randomness (integer hashes only).

import { sdfObject, sdRoundCone, sdEllipsoid, sdRoundBox, sdTorus, sdCylinder, smin, setPart, clamp01, mix, mixCol, smoothstep, hash3, noise3, lodFade } from "./sdf.js";
import { mul3, tr3, ap3 } from "./sdf-assets.js";
import { axisAngle } from "./sdf-coin.js";

const { sqrt, abs, min, max, sin, cos, floor } = Math;
// Math.hypot is several times slower than sqrt in V8 and the rig's map calls it per segment per march step (2026-11-13, card-shuffle)
const hyp = (a, b, c = 0) => sqrt(a * a + b * b + c * c);
const clampR = (v, a, b) => (v < a ? a : v > b ? b : v);

export const HAND_LOOKS = {
  warm: { skin: [1.0, 0.72, 0.55], crease: [0.78, 0.42, 0.32], nail: [1.0, 0.84, 0.78] },
  tan: { skin: [0.86, 0.56, 0.38], crease: [0.6, 0.32, 0.2], nail: [0.98, 0.78, 0.66] },
  deep: { skin: [0.55, 0.32, 0.2], crease: [0.34, 0.17, 0.1], nail: [0.86, 0.62, 0.52] },
  fair: { skin: [1.0, 0.8, 0.68], crease: [0.85, 0.5, 0.42], nail: [1.0, 0.88, 0.84] },
};

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const scl = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const nrm = (a) => { const l = hyp(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const app = (m, v) => [m[0] * v[0] + m[1] * v[1] + m[2] * v[2], m[3] * v[0] + m[4] * v[1] + m[5] * v[2], m[6] * v[0] + m[7] * v[1] + m[8] * v[2]];
// rotate v about the unit axis k by a (Rodrigues)
function rotv(v, k, a) {
  const c = cos(a), s = sin(a), d = dot(k, v) * (1 - c), x = crs(k, v);
  return [v[0] * c + x[0] * s + k[0] * d, v[1] * c + x[1] * s + k[1] * d, v[2] * c + x[2] * s + k[2] * d];
}

// ---------------------------------------------------------------- the skeleton
// index, middle, ring, pinky: knuckle (MCP) position in the palm, the three segment lengths, the radius at the knuckle,
// the fan (splay at spread = 1) and how much sooner it curls than the index.
export const FINGERS = [
  { x: 0.108, y: 0.165, len: [0.158, 0.104, 0.072], r: 0.030, fan: 0.2, early: 0.0 },
  { x: 0.036, y: 0.185, len: [0.18, 0.118, 0.078], r: 0.032, fan: 0.02, early: 0.02 },
  { x: -0.037, y: 0.17, len: [0.162, 0.106, 0.074], r: 0.029, fan: -0.15, early: 0.05 },
  { x: -0.103, y: 0.138, len: [0.125, 0.088, 0.07], r: 0.026, fan: -0.34, early: 0.09 },
];
const TAPER = [1, 0.86, 0.74, 0.64]; // radius at MCP, PIP, DIP, tip (fraction of r)
export const LIMITS = {
  finger: { mcp: [-0.35, 1.6], pip: [0, 1.75], dip: [0, 1.25], splay: [-0.35, 0.35] },
  thumb: { abduct: [-0.2, 1.2], oppose: [-0.2, 1.7], mcp: [-0.2, 1.2], ip: [-0.5, 1.4] },
};
const THUMB = { base: [0.045, -0.15, 0.015], len: [0.17, 0.112, 0.092], r: [0.05, 0.042, 0.037, 0.032], dir0: nrm([0.24, 0.86, 0.3]), T0: nrm([-0.72, 0.12, 0.68]) };

/** Natural flexion for curl c (0-1): staggered joints, the little finger a touch earlier. Returns [mcp, pip, dip]. */
export function curlToJoints(k, c) {
  const ce = clamp01(c * (1 + FINGERS[k].early) + FINGERS[k].early * 0.4 * Math.sin(Math.PI * clamp01(c)));
  return [1.42 * ce, 1.62 * ce, 1.1 * Math.pow(ce, 0.85)];
}
const curlArr = (pose) => (Array.isArray(pose.curl) ? pose.curl : [0, 0, 0, 0].map(() => pose.curl ?? 0.15));

function fingerAngles(pose, k) {
  const j = pose.joints && pose.joints[k];
  if (j) return { mcp: clampR(j[0], ...LIMITS.finger.mcp), pip: clampR(j[1], ...LIMITS.finger.pip), dip: clampR(j[2], ...LIMITS.finger.dip), splay: clampR(j[3] || 0, ...LIMITS.finger.splay), ce: clamp01(j[1] / 1.62) };
  const c = clamp01(curlArr(pose)[k] ?? 0);
  const [mcp, pip, dip] = curlToJoints(k, c);
  return { mcp, pip, dip, splay: 0, ce: c };
}

/** One finger chain in hand space: 4 joint points (MCP, PIP, DIP, tip centre), 3 directions, 3 palm-side normals, 4 radii. */
export function fingerChain(k, a, spread = 0.3) {
  const f = FINGERS[k];
  const phi = f.fan * spread * (1 - 0.7 * a.ce) + a.splay; // the fingers converge as they curl
  const u = [sin(phi), cos(phi), 0];
  let p = [f.x, f.y, 0];
  const P = [p], D = [], N = [], R = f.len.length ? TAPER.map((t) => f.r * t) : [];
  let th = 0;
  const ang = [a.mcp, a.pip, a.dip];
  for (let j = 0; j < 3; j++) {
    th += ang[j];
    const c = cos(th), s = sin(th);
    const d = [u[0] * c, u[1] * c, s]; // direction: along u, curling towards +z (the palm)
    const n = [-u[0] * s, -u[1] * s, c];
    D.push(d); N.push(n);
    p = add(p, scl(d, f.len[j]));
    P.push(p);
  }
  return { P, D, N, R };
}

function thumbParams(pose) {
  const t = { abduct: 0.35, oppose: 0.2, bend: 0.15, ...(pose.thumb || {}) };
  const bend = t.bend;
  const mcp = t.mcp != null ? t.mcp : bend < 0 ? bend * 0.4 : bend * 0.85;
  const ip = t.ip != null ? t.ip : bend < 0 ? bend * 1.4 : bend * 1.15;
  return {
    abduct: clampR(t.abduct, ...LIMITS.thumb.abduct), oppose: clampR(t.oppose, ...LIMITS.thumb.oppose),
    mcp: clampR(mcp, ...LIMITS.thumb.mcp), ip: clampR(ip, ...LIMITS.thumb.ip),
  };
}

/** The thumb chain: 4 points (CMC, MCP, IP, tip centre), 3 directions, 3 pad normals (T), 4 radii. */
export function thumbChain(th) {
  let dir = THUMB.dir0, T = THUMB.T0;
  const rz = [0, 0, 1], ry = [0, 1, 0];
  dir = rotv(dir, rz, -th.abduct * 0.9); T = rotv(T, rz, -th.abduct * 0.9);
  const rx = [1, 0, 0]; // opposition also tilts the metacarpal forward, off the palm (towards the fingertips' side of the palm)
  dir = rotv(dir, rx, th.oppose * 0.75); T = rotv(T, rx, th.oppose * 0.75);
  dir = rotv(dir, ry, -th.oppose * 1.0); T = rotv(T, ry, -th.oppose * 1.0);
  dir = nrm(dir); T = nrm(sub(T, scl(dir, dot(T, dir))));
  const P = [THUMB.base], D = [], N = [];
  let p = THUMB.base;
  const flex = [0, th.mcp, th.ip];
  for (let j = 0; j < 3; j++) {
    if (flex[j]) {
      const ax = nrm(crs(dir, T));
      dir = rotv(dir, ax, flex[j]); T = rotv(T, ax, flex[j]);
    }
    D.push(dir.slice()); N.push(T.slice());
    p = add(p, scl(dir, THUMB.len[j]));
    P.push(p);
  }
  return { P, D, N, R: THUMB.r };
}

/** Forward kinematics: the segments (capsules) of a posed hand in hand space, the tips and the joints. */
export function handSegments(pose = {}) {
  const spread = pose.spread ?? 0.3;
  const segs = []; // [a, b, ra, rb, part]
  const tips = [];
  const joints = []; // creases and bumps: { p, d (direction through), n (palm-side normal), r, kind }
  FINGERS.forEach((f, k) => {
    const a = fingerAngles(pose, k);
    const ch = fingerChain(k, a, spread);
    for (let j = 0; j < 3; j++) {
      segs.push([ch.P[j], ch.P[j + 1], ch.R[j], ch.R[j + 1], j === 2 ? 20 + k : 1]);
      joints.push({ p: ch.P[j], d: ch.D[j], n: ch.N[j], r: ch.R[j], kind: j, finger: k });
    }
    const dn = ch.N[2];
    tips.push({ tip: ch.P[3], dir: ch.D[2], dorsal: scl(dn, -1), pad: dn, r: ch.R[3], prev: ch.P[2] });
  });
  const th = thumbParams(pose);
  const tc = thumbChain(th);
  for (let j = 0; j < 3; j++) {
    segs.push([tc.P[j], tc.P[j + 1], tc.R[j], tc.R[j + 1], j === 2 ? 24 : 4]);
    joints.push({ p: tc.P[j], d: tc.D[j], n: tc.N[j], r: tc.R[j], kind: j, finger: 4 });
  }
  tips.push({ tip: tc.P[3], dir: tc.D[2], dorsal: scl(tc.N[2], -1), pad: tc.N[2], r: tc.R[3], prev: tc.P[2] });
  return { segs, tips, joints, thumb: tc };
}

// ---------------------------------------------------------------- frames
function frameOf(pose) {
  const P = { pos: [0, 0, 0], R: [1, 0, 0, 0, 1, 0, 0, 0, 1], scale: 1, side: 1, ...pose };
  const sx = P.side < 0 ? -1 : 1, RT = tr3(P.R);
  return {
    P,
    toWorld(v) { const w = app(P.R, [v[0] * sx, v[1], v[2]]); return [P.pos[0] + w[0] * P.scale, P.pos[1] + w[1] * P.scale, P.pos[2] + w[2] * P.scale]; },
    dirToWorld(v) { return app(P.R, [v[0] * sx, v[1], v[2]]); },
    toHand(w) { const v = app(RT, [(w[0] - P.pos[0]) / P.scale, (w[1] - P.pos[1]) / P.scale, (w[2] - P.pos[2]) / P.scale]); return [v[0] * sx, v[1], v[2]]; },
    dirToHand(w) { const v = app(RT, w); return [v[0] * sx, v[1], v[2]]; },
  };
}

// ---------------------------------------------------------------- the rig
/** A posed hand (with forearm, sleeve and watch) as an sdfObject. */
export function handRig(pose = {}) {
  const P = { pos: [0, 0, 0], R: [1, 0, 0, 0, 1, 0, 0, 0, 1], scale: 1, side: 1, arm: 0.8, ...pose };
  const look = { ...HAND_LOOKS.warm, ...(typeof P.look === "string" ? HAND_LOOKS[P.look] : P.look || {}) };
  const skin = P.skin || look.skin;
  const sleeve = P.sleeve === false ? null : { from: -0.45, colors: [[0.16, 0.3, 0.72], [0.98, 0.94, 0.84]], stripe: 0.055, cuff: true, ...(P.sleeve || {}) };
  const watch = P.watch === false ? null : { strap: [0.16, 0.48, 0.34], face: [1, 0.96, 0.86], rim: [1, 0.78, 0.34], ...(P.watch || {}) };
  const { segs, tips, joints } = handSegments(P);
  const sx = P.side < 0 ? -1 : 1;
  const RT = tr3(P.R);
  const n = segs.length;
  // bumps: the knuckles (MCP) and the PIP joints stand proud on the back of the hand
  const bumps = [];
  for (const j of joints) {
    if (j.finger === 4 || j.kind !== 0) continue;
    // only the big knuckles (MCP) stand a little proud on the back; the finger joints show as creases, not as balls
    bumps.push([j.p[0] - j.n[0] * j.r * 0.5, j.p[1] - j.n[1] * j.r * 0.5, j.p[2] - j.n[2] * j.r * 0.5, j.r * 0.98]);
  }
  const nb = bumps.length;
  // flatten for speed with bounding spheres
  const A = new Float64Array(n * 8), Bb = new Float64Array(n * 4), PART = new Int32Array(n);
  segs.forEach(([a, b, ra, rb, part], i) => {
    A.set([a[0], a[1], a[2], b[0], b[1], b[2], ra, rb], i * 8);
    Bb.set([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, hyp(a[0] - b[0], a[1] - b[1], a[2] - b[2]) / 2 + max(ra, rb)], i * 4);
    PART[i] = part;
  });
  const armEnd = -0.3 - P.arm;
  const q = [0, 0, 0];
  const local = (px, py, pz) => { ap3(RT, px / P.scale, py / P.scale, pz / P.scale, q); q[0] *= sx; return q; };
  const sdHand = (x, y, z) => {
    let pid = 2;
    // palm: a rounded slab that narrows to the wrist, then the thenar pad (thumb base) and the hypothenar pad (little-finger edge)
    const tp = clampR((0.12 - y) / 0.32, 0, 1);
    const xs = x / (1 - 0.34 * tp);
    let d = sdRoundBox(xs, y - 0.0, (z + 0.004) * (1 + 0.15 * tp), 0.14, 0.2, 0.046, 0.036);
    d = smin(d, sdEllipsoid(x - 0.078, y + 0.06, z - 0.018, 0.062, 0.1, 0.042), 0.045);
    d = smin(d, sdEllipsoid(x + 0.095, y + 0.02, z - 0.004, 0.034, 0.12, 0.034), 0.04);
    let raw = d;
    for (let i = 0; i < n; i++) {
      const o = i * 8, ob = i * 4;
      const bd = hyp(x - Bb[ob], y - Bb[ob + 1], z - Bb[ob + 2]) - Bb[ob + 3];
      if (bd > d + 0.04) continue;
      const di = sdRoundCone(x, y, z, A[o], A[o + 1], A[o + 2], A[o + 3], A[o + 4], A[o + 5], A[o + 6], A[o + 7]);
      if (di < raw) { raw = di; pid = PART[i]; }
      // the first finger segment melts into the palm (the web); the others stay crisp so the fingers read apart
      const first = i < 12 && i % 3 === 0;
      d = smin(d, di, PART[i] === 4 || PART[i] === 24 ? 0.03 : first ? 0.026 : 0.02);
    }
    for (let i = 0; i < nb; i++) {
      const b = bumps[i];
      const db = hyp(x - b[0], y - b[1], z - b[2]) - b[3];
      if (db < d) { d = smin(d, db, 0.02); }
    }
    // wrist and forearm: an oval section (wider than thick)
    const dw = sdRoundCone(x, y, z * 1.4, 0, -0.14, 0, 0, armEnd, 0, 0.09, 0.112);
    if (dw < raw) { raw = dw; pid = 2; }
    d = smin(d, dw, 0.05);
    if (watch) {
      const dt = sdTorus(x, y + 0.29, z * 1.45, 0.094, 0.021);
      const df = sdCylinder(x, z + 0.088, y + 0.29, 0.056, 0.016); // a disc facing -z (the back of the wrist)
      const dwt = min(dt, df);
      if (dwt < d) { d = dwt; pid = df < dt ? 8 : 7; }
    }
    if (sleeve) {
      const ds = sdRoundCone(x, y, z, 0, sleeve.from, 0, 0, armEnd - 0.1, 0, 0.15, 0.17);
      let dsl = ds;
      if (sleeve.cuff) dsl = min(dsl, sdTorus(x, y - sleeve.from - 0.0, z, 0.15, 0.03));
      if (dsl < d) { d = dsl; pid = 6; }
    }
    return { d, pid };
  };
  const map = (px, py, pz) => {
    const p = local(px, py, pz);
    const s = sdHand(p[0], p[1], p[2]);
    setPart(s.pid);
    return s.d * P.scale;
  };
  const creaseJoints = joints.filter((j) => j.kind > 0 || j.finger === 4);
  const material = (h) => {
    const p = local(h.lx, h.ly, h.lz);
    const x = p[0], y = p[1], z = p[2];
    const nl = app(RT, [h.nx, h.ny, h.nz]); nl[0] *= sx;
    let c = skin;
    h.wrap = 0.3; h.rim = 1; h.spec = 0.12; h.shin = 12;
    const part = h.part;
    if (part === 6 && sleeve) {
      const k = floor((y - sleeve.from) / sleeve.stripe);
      c = sleeve.colors[(k & 1) ? 1 : 0];
      if (y > sleeve.from - 0.03) c = sleeve.colors[1];
      h.wrap = 0.15; h.spec = 0.05;
    } else if (part === 7 && watch) { c = watch.strap; h.spec = 0.3; }
    else if (part === 8 && watch) {
      const rr = hyp(x, y + 0.29);
      c = rr > 0.044 ? watch.rim : watch.face; h.spec = 0.8; h.shin = 40;
      if (rr < 0.044 && abs(x) < 0.006 && y + 0.29 > -0.002 && y + 0.29 < 0.032) c = [0.15, 0.1, 0.08];
      if (rr < 0.044 && abs(y + 0.29) < 0.006 && x > -0.002 && x < 0.024) c = [0.15, 0.1, 0.08];
    } else {
      // nails: the back of the distal segment, from a little past the joint to the tip, with a pale half-moon
      if (part >= 20 && part <= 24) {
        const tp = tips[part - 20];
        const ax = sub(tp.tip, tp.prev), L = hyp(ax[0], ax[1], ax[2]) || 1;
        const rel = sub([x, y, z], tp.prev);
        const s = dot(rel, ax) / (L * L);
        const back = nl[0] * tp.dorsal[0] + nl[1] * tp.dorsal[1] + nl[2] * tp.dorsal[2];
        if (back > 0.55 && s > 0.28 && s < 1.12) {
          c = s < 0.42 ? mixCol(look.nail, [1, 0.97, 0.94], 0.7) : look.nail;
          h.spec = 0.6; h.shin = 30;
        } else if (back < -0.3) c = mixCol(skin, [1, 0.55, 0.5], 0.22); // the pad blushes
      }
      // flexion creases at the joints on the palm side, short knuckle wrinkles on the back
      if (c === skin) {
        for (let i = 0; i < creaseJoints.length; i++) {
          const j = creaseJoints[i];
          const rx = x - j.p[0], ry = y - j.p[1], rz = z - j.p[2];
          const al = rx * j.d[0] + ry * j.d[1] + rz * j.d[2];
          if (al > 0.013 || al < -0.013) continue;
          if (rx * rx + ry * ry + rz * rz > (j.r * 1.6) * (j.r * 1.6)) continue;
          const side = nl[0] * j.n[0] + nl[1] * j.n[1] + nl[2] * j.n[2];
          if (side > 0.25 && abs(al) < 0.006) c = mixCol(c, look.crease, 0.5);
          else if (side < -0.25 && (abs(al) < 0.004 || abs(abs(al) - 0.01) < 0.003)) c = mixCol(c, look.crease, 0.3);
        }
      }
      // a blush on the palm's pads (the heel of the thumb, under the fingers), sparse speckle on the back
      if (nl[2] > 0.5 && c === skin && (hyp(x - 0.078, y + 0.07) < 0.07 || (y > 0.08 && y < 0.16))) c = mixCol(c, [1, 0.6, 0.55], 0.22);
      if (nl[2] < -0.4 && c === skin) {
        const f = noise3(x * 60, y * 60, z * 60, 9);
        const fade = lodFade(1 / 60, h.px);
        if (f > 0.92 && y < 0.1 && y > -0.2) c = mixCol(c, look.crease, 0.3 * fade);
      }
      // the wrist under the sleeve is a touch darker (shadow of the cuff)
      if (sleeve && y < sleeve.from + 0.06 && c === skin) c = mixCol(c, look.crease, 0.25);
    }
    h.r = c[0]; h.g = c[1]; h.b = c[2];
  };
  // bounding sphere about the palm in world units (the hand may be rotated any way)
  return sdfObject({ id: P.id || "hand", map, bound: [0, 0, 0, (Math.max(0.7, -armEnd) + 0.25) * P.scale], origin: P.pos, material, scale: 1 });
}

/** Where a posed hand's fingertip or thumb tip (centre of the tip sphere) is in world space: which 0-3 fingers, 4 thumb. */
export function handTip(pose = {}, which = 4) {
  const { tips } = handSegments(pose);
  return frameOf(pose).toWorld(tips[which].tip);
}

/** The pad of a fingertip (the spot that touches things) in world space: { p, n (outward), r (world radius) }. */
export function handPad(pose = {}, which = 4) {
  const F = frameOf(pose);
  const t = handSegments(pose).tips[which];
  const r = t.r * 0.92;
  return { p: F.toWorld(add(t.tip, scl(t.pad, r))), n: nrm(F.dirToWorld(t.pad)), r: t.r * F.P.scale };
}

/** Hand-space point -> world (for placing props on the palm). */
export function handPoint(pose = {}, p = [0, 0, 0]) { return frameOf(pose).toWorld(p); }

// ---------------------------------------------------------------- named poses
/** Named poses (merge over them and animate between them with lerpPose). */
export const HAND_POSES = {
  open: { curl: [0.04, 0.04, 0.07, 0.1], spread: 0.65, thumb: { abduct: 0.7, oppose: 0.1, bend: 0.03 } },
  relaxed: { curl: [0.2, 0.26, 0.33, 0.4], spread: 0.3, thumb: { abduct: 0.35, oppose: 0.25, bend: 0.2 } },
  cup: { curl: [0.3, 0.33, 0.37, 0.42], spread: 0.15, thumb: { abduct: 0.4, oppose: 0.4, bend: 0.25 } },
  fist: { curl: [1, 1, 1, 1], spread: 0, thumb: { abduct: 0.22, oppose: -0.15, bend: 0.75, mcp: 0.75, ip: 0.78 } }, // thumb wrapped over the index and middle fingers (solved)
  // the coin flick, loaded: fingers curled, index a loose hook, thumb tucked under the index tip
  flickLoad: { curl: [0.62, 0.95, 1, 1], spread: 0, thumb: { abduct: 0.05, oppose: 0.5, bend: 0.55 } },
  // the coin flick, fired: the thumb snaps up and out
  flickFire: { curl: [0.6, 0.95, 1, 1], spread: 0, thumb: { abduct: 0.55, oppose: 0.0, bend: -0.35 } },
  point: { curl: [0, 1, 1, 1], spread: 0, thumb: { abduct: 0.22, oppose: -0.15, bend: 0.75, mcp: 0.75, ip: 0.78 } },
  // a pinch, solved: index and thumb pads meet in front of the palm (middle, ring, little curled away)
  pinch: { curl: [0.5, 0.6, 0.7, 0.8], spread: 0.08, joints: [[0.51, 1.37, 0.93, -0.3], [0.88, 1, 0.73, 0], [1.07, 1.22, 0.86, 0], [1.27, 1.45, 1, 0]], thumb: { abduct: -0.15, oppose: 0.19, bend: 0.3, mcp: 0, ip: 0.06 } },
};

const posJoints = (pose, k) => { const a = fingerAngles(pose, k); return [a.mcp, a.pip, a.dip, a.splay]; };
/** Blend two poses (curl, spread, thumb; joints when either has them) by u 0-1. */
export function lerpPose(a, b, u) {
  const ca = curlArr(a), cb = curlArr(b);
  const ta = a.thumb || {}, tb = b.thumb || {};
  const out = {
    curl: ca.map((v, i) => mix(v ?? 0, cb[i] ?? 0, u)),
    spread: mix(a.spread ?? 0.3, b.spread ?? 0.3, u),
    thumb: { abduct: mix(ta.abduct ?? 0.35, tb.abduct ?? 0.35, u), oppose: mix(ta.oppose ?? 0.2, tb.oppose ?? 0.2, u), bend: mix(ta.bend ?? 0.15, tb.bend ?? 0.15, u) },
  };
  if (a.joints || b.joints || ta.mcp != null || tb.mcp != null) {
    out.joints = [0, 1, 2, 3].map((k) => { const ja = posJoints(a, k), jb = posJoints(b, k); return ja.map((v, i) => mix(v, jb[i], u)); });
    const pa = thumbParams(a), pb = thumbParams(b);
    out.thumb.mcp = mix(pa.mcp, pb.mcp, u); out.thumb.ip = mix(pa.ip, pb.ip, u);
    out.thumb.abduct = mix(pa.abduct, pb.abduct, u); out.thumb.oppose = mix(pa.oppose, pb.oppose, u);
  }
  return out;
}

// ---------------------------------------------------------------- contact solver
const gradOf = (sdf, p, e = 1e-3) => nrm([sdf(p[0] + e, p[1], p[2]) - sdf(p[0] - e, p[1], p[2]), sdf(p[0], p[1] + e, p[2]) - sdf(p[0], p[1] - e, p[2]), sdf(p[0], p[1], p[2] + e) - sdf(p[0], p[1], p[2] - e)]);

/** Project `aim` (a world point near an object) onto the surface of an SDF: { p, n (outward), d (the start's distance) }. */
export function contactOn(sdf, aim) {
  let p = aim.slice();
  const d0 = sdf(p[0], p[1], p[2]);
  for (let i = 0; i < 10; i++) {
    const d = sdf(p[0], p[1], p[2]);
    if (abs(d) < 1e-6) break;
    const g = gradOf(sdf, p);
    p = [p[0] - g[0] * d, p[1] - g[1] * d, p[2] - g[2] * d];
  }
  return { p, n: gradOf(sdf, p), d: d0 };
}

// Compass search (pattern search) over a few bounded variables: deterministic, no derivatives, ~100-300 cost calls.
function compass(x0, lo, hi, cost, step0 = 0.3, iters = 38) {
  let x = x0.slice(), fx = cost(x), step = step0;
  for (let it = 0; it < iters && step > 1e-4; it++) {
    let better = false;
    for (let i = 0; i < x.length; i++) {
      for (const s of [step, -step]) {
        const y = x.slice(); y[i] = clampR(y[i] + s, lo[i], hi[i]);
        const fy = cost(y);
        if (fy < fx - 1e-12) { x = y; fx = fy; better = true; break; }
      }
    }
    if (!better) step *= 0.5;
  }
  return { x, fx };
}

/**
 * Solve a grip: for each contact { finger: 0 index .. 3 pinky, 4 thumb, p: world surface point, n: world outward normal of
 * the object there } the joints are solved so that finger's PAD rests on p, facing into the object (the tip sphere centre
 * lands at p + n * r), without the finger's segments entering `sdf` (world signed distance, optional). `pose` supplies pos,
 * R, scale, side and the starting angles; fingers without a contact keep their pose. Returns { pose, report } where pose is
 * the pose with `joints` and `thumb.mcp/ip` set, and report[finger] = { miss (world units, tip to target), clear (tip sphere
 * to object, world units, when sdf is given) }.
 */
export function solveGrip(pose, { contacts = [], sdf = null, tipPress = 0 } = {}) {
  const F = frameOf(pose);
  const sc = F.P.scale;
  const out = { ...pose, joints: [0, 1, 2, 3].map((k) => posJoints(pose, k)), thumb: { ...(pose.thumb || {}), ...thumbParams(pose) } };
  const report = {};
  const spread = pose.spread ?? 0.3;
  for (const c of contacts) {
    const k = c.finger;
    const ph = F.toHand(c.p), nh = nrm(F.dirToHand(c.n));
    // the target for the tip-sphere centre: the pad faces the object, so the centre sits out along the normal by the pad radius
    const rTip = (k === 4 ? THUMB.r[3] : FINGERS[k].r * TAPER[3]) * 0.92;
    const target = add(ph, scl(nh, rTip * (1 - tipPress)));
    const obstacle = (pts, rads) => {
      if (!sdf) return 0;
      let pen = 0;
      for (let i = 0; i < pts.length; i++) {
        const w = F.toWorld(pts[i]);
        const d = sdf(w[0], w[1], w[2]) / sc - rads[i]; // hand units
        if (d < -0.002) pen += (d + 0.002) * (d + 0.002) * 60;
      }
      return pen;
    };
    if (k < 4) {
      const a0 = fingerAngles(out, k);
      const lo = [LIMITS.finger.mcp[0], 0, 0, -0.3], hi = [LIMITS.finger.mcp[1], LIMITS.finger.pip[1], LIMITS.finger.dip[1], 0.3];
      const cost = (v) => {
        const ch = fingerChain(k, { mcp: v[0], pip: v[1], dip: v[2], splay: v[3], ce: clamp01(v[1] / 1.62) }, spread);
        const t = ch.P[3];
        let e = (t[0] - target[0]) ** 2 + (t[1] - target[1]) ** 2 + (t[2] - target[2]) ** 2;
        // pad faces the object: the pad normal should oppose the object's outward normal
        const al = 1 + dot(ch.N[2], nh);
        e += 0.0003 * al * al;
        // natural coupling (the last joint follows the middle one) and a mild bias against the extreme poses
        e += 0.002 * (v[2] - 0.68 * v[1]) ** 2 + 0.0004 * v[3] * v[3];
        e += obstacle([ch.P[1], ch.P[2], scl(add(ch.P[1], ch.P[2]), 0.5), scl(add(ch.P[2], ch.P[3]), 0.5), ch.P[3]], [ch.R[1], ch.R[2], (ch.R[1] + ch.R[2]) / 2, (ch.R[2] + ch.R[3]) / 2, ch.R[3] * 0.98]);
        return e;
      };
      const best = compass([a0.mcp, a0.pip, a0.dip, a0.splay], lo, hi, cost, 0.35, 60);
      out.joints[k] = best.x;
      const ch = fingerChain(k, { mcp: best.x[0], pip: best.x[1], dip: best.x[2], splay: best.x[3], ce: clamp01(best.x[1] / 1.62) }, spread);
      const t = ch.P[3];
      report[k] = { miss: hyp(t[0] - target[0], t[1] - target[1], t[2] - target[2]) * sc };
    } else {
      const t0 = thumbParams(out);
      const lo = [LIMITS.thumb.abduct[0], LIMITS.thumb.oppose[0], LIMITS.thumb.mcp[0], LIMITS.thumb.ip[0]], hi = [LIMITS.thumb.abduct[1], LIMITS.thumb.oppose[1], LIMITS.thumb.mcp[1], LIMITS.thumb.ip[1]];
      const cost = (v) => {
        const ch = thumbChain({ abduct: v[0], oppose: v[1], mcp: v[2], ip: v[3] });
        const t = ch.P[3];
        let e = (t[0] - target[0]) ** 2 + (t[1] - target[1]) ** 2 + (t[2] - target[2]) ** 2;
        const al = 1 + dot(ch.N[2], nh);
        e += 0.0003 * al * al;
        e += 0.0006 * (v[3] - 0.9 * v[2]) ** 2;
        e += obstacle([ch.P[2], scl(add(ch.P[2], ch.P[3]), 0.5), ch.P[3]], [ch.R[2], (ch.R[2] + ch.R[3]) / 2, ch.R[3] * 0.98]);
        return e;
      };
      const best = compass([t0.abduct, t0.oppose, t0.mcp, t0.ip], lo, hi, cost, 0.35, 70);
      out.thumb = { ...out.thumb, abduct: best.x[0], oppose: best.x[1], mcp: best.x[2], ip: best.x[3] };
      const ch = thumbChain({ abduct: best.x[0], oppose: best.x[1], mcp: best.x[2], ip: best.x[3] });
      const t = ch.P[3];
      report[k] = { miss: hyp(t[0] - target[0], t[1] - target[1], t[2] - target[2]) * sc };
    }
  }
  if (sdf) {
    // fingers with no contact must not sit inside the object: curl them away (or straighten) until they clear it
    const touched = new Set(contacts.map((c) => c.finger));
    for (let k = 0; k < 4; k++) {
      if (touched.has(k)) continue;
      const j0 = out.joints[k].slice();
      const tryS = [1, 0.9, 1.1, 0.8, 1.2, 0.7, 1.3, 0.6, 1.4, 0.5, 0.3, 0.1];
      for (const sK of tryS) {
        out.joints[k] = [j0[0] * sK, j0[1] * sK, j0[2] * sK, j0[3]];
        const cl = handClearance(out, sdf, 0.002, [k]);
        if (cl.min > -0.002) break;
      }
    }
    const cl = handClearance(out, sdf);
    for (const c of contacts) report[c.finger].clear = cl.tips[c.finger];
    report.min = cl.min;
  }
  return { pose: out, report };
}

/** Convenience: grip an SDF by aiming each finger at a world point near it (the nearest surface point is the contact). */
export function gripSdf(pose, sdf, aims) {
  const contacts = Object.keys(aims).map((k) => ({ finger: +k, ...contactOn(sdf, aims[k]) }));
  return solveGrip(pose, { contacts, sdf });
}

/**
 * solveGrip, plus the hand's own position: slides the hand (pos) so every contact is reachable (miss -> 0), keeping its
 * rotation. Costs a few hundred solves (about a second): call once per grip and memoise. Returns { pose, report }.
 */
export function fitGrip(pose, opts, { reach = 0.45, rounds = 18 } = {}) {
  const P0 = pose.pos || [0, 0, 0];
  const run = (d) => solveGrip({ ...pose, pos: [P0[0] + d[0], P0[1] + d[1], P0[2] + d[2]] }, opts);
  const cost = (d) => { const r = run(d); let e = 0; for (const c of opts.contacts) e += r.report[c.finger].miss ** 2; return e * 100 + (r.report.min < -0.002 ? (r.report.min + 0.002) ** 2 * 400 : 0) + 0.002 * (d[0] * d[0] + d[1] * d[1] + d[2] * d[2]); };
  const best = compass([0, 0, 0], [-reach, -reach, -reach], [reach, reach, reach], cost, 0.12, rounds * 3);
  return run(best.x);
}

/**
 * Clearance of a posed hand from an object: the signed distance (world units) from every fingertip sphere surface and every
 * finger segment sample to the SDF. Negative = inside the object (a penetration; a film asserts min >= -tol).
 * Returns { min, tips: [d0..d4] (tip sphere surface to object), worst: { finger, joint, d }, penetrates }.
 */
export function handClearance(pose, sdf, tol = 0.002, only = null) {
  const F = frameOf(pose), sc = F.P.scale;
  const { tips, joints, thumb } = handSegments(pose);
  const res = { min: Infinity, tips: [], worst: null, penetrates: false };
  const take = (w, r, finger, joint) => {
    const d = sdf(w[0], w[1], w[2]) - r * sc;
    if (d < res.min) { res.min = d; res.worst = { finger, joint, d }; }
    return d;
  };
  for (let k = 0; k < 5; k++) {
    if (only && !only.includes(k)) { res.tips[k] = NaN; continue; }
    const t = tips[k];
    const ch = k < 4 ? fingerChain(k, fingerAngles(pose, k), pose.spread ?? 0.3) : thumb;
    res.tips[k] = take(F.toWorld(t.tip), t.r * 0.92, k, "tip");
    // samples along the segments (skip the base of the first: it is the palm)
    for (let j = 0; j < 3; j++) {
      for (const u of [0.35, 0.7]) {
        const p = add(ch.P[j], scl(sub(ch.P[j + 1], ch.P[j]), u));
        take(F.toWorld(p), mix(ch.R[j], ch.R[j + 1], u) * 0.96, k, `seg${j}`);
      }
    }
  }
  // the palm: a few points over its slab
  if (!only) for (const p of [[0, 0, 0], [0.08, 0.1, 0], [-0.08, 0.1, 0], [0, -0.08, 0], [0.08, -0.07, 0.02]]) take(F.toWorld(p), 0.05, -1, "palm");
  res.penetrates = res.min < -tol;
  return res;
}

export const meta = [
  { name: "sdfHands.handRig", tags: ["3d", "sdf", "body", "hand", "character", "rig"], params: { curl: "[i,m,r,p] 0-1", joints: "[[mcp,pip,dip,splay]x4] rad", spread: "0-1", thumb: "{abduct, oppose, bend|mcp,ip}", side: "1|-1", sleeve: "{colors,stripe}|false", watch: "{strap,face}|false", look: "warm|tan|deep|fair" },
    note: "full hand rig v2 (real proportions, joint limits, staggered curls, knuckles, nails) with forearm, sleeve and watch; named poses open, relaxed, cup, fist, point, pinch, flickLoad, flickFire; handTip/handPad/handPoint; solveGrip/gripSdf/handClearance/contactOn for grips that touch and never penetrate" },
];

// ---------------------------------------------------------------- object distance helpers for grips (world space)
/** SDF of a coin (flat disc): centre pos, rotation R (face normal = the y axis of R, as kit/sdf-coin.js), radius, half thickness. */
export function coinSdf({ pos, R, radius, thick }) {
  const RT = tr3(R);
  return (x, y, z) => {
    const v = app(RT, [x - pos[0], y - pos[1], z - pos[2]]);
    const dr = sqrt(v[0] * v[0] + v[2] * v[2]) - radius, dy = abs(v[1]) - thick;
    return min(max(dr, dy), 0) + sqrt(max(dr, 0) ** 2 + max(dy, 0) ** 2);
  };
}
/** SDF of a rounded box (a card, a bill, a book): centre pos, rotation R (box axes), half extents h = [x, y, z]. */
export function boxSdf({ pos, R, h, r = 0.002 }) {
  const RT = tr3(R);
  return (x, y, z) => {
    const v = app(RT, [x - pos[0], y - pos[1], z - pos[2]]);
    const qx = abs(v[0]) - (h[0] - r), qy = abs(v[1]) - (h[1] - r), qz = abs(v[2]) - (h[2] - r);
    return sqrt(max(qx, 0) ** 2 + max(qy, 0) ** 2 + max(qz, 0) ** 2) + min(max(qx, max(qy, qz)), 0) - r;
  };
}

/**
 * Settle a hand onto an object: every fingertip (and the thumb) whose pad is within `reach` (world units) of the object's
 * surface is snapped onto the nearest surface point (a contact solved with solveGrip), and every finger is kept out of
 * the object. The pose keeps its pos and R; `skip` lists fingers to leave alone. Returns { pose, report }.
 * Use it wherever a hand touches something: paper, a card, a bill, a table, a coin.
 */
export function settleHand(pose, sdf, { reach = 0.05, skip = [], press = 0 } = {}) {
  const contacts = [];
  for (let k = 0; k < 5; k++) {
    if (skip.includes(k)) continue;
    const pad = handPad(pose, k);
    const d = sdf(pad.p[0], pad.p[1], pad.p[2]);
    if (d < reach) contacts.push({ finger: k, ...contactOn(sdf, pad.p) });
  }
  return solveGrip(pose, { contacts, sdf, tipPress: press });
}
