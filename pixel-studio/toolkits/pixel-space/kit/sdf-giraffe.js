// A rigged 3D giraffe with a real face for the SDF renderer (kit/sdf.js), plus its cutaway anatomy (Why Arcade "giraffe-blood", 2026-11-13).
// Pure functions of their pose: no clocks, no randomness. Registered by import only (not in kit/index.js).
//
// Space: +x forward (nose), +y up, +z the animal's left, hooves on y = 0, metres. An adult is about 5 m to the ossicone tips:
// shoulder hump about 3.1 m, back sloping down to a 2.7 m rump, a 2.1 m neck, head 0.65 m, legs about 2.1 m, heart at about 2.35 m.
// Reference photos in films/why-arcade/giraffe-blood/review/refs (Wikimedia Commons).
// pose = {
//   pos [x,y,z], yaw, pitch, roll       root transform (radians)
//   drop                                 metres the withers are lowered (a splayed drinking stance)
//   neck: { angle, yaw, curve }          angle above horizontal (rad, rest 1.1), sideways yaw, S-curve amount
//   head: { pitch, yaw, tilt }           pitch ABSOLUTE from horizontal (rad, + = up), yaw, tilt
//   face: { blink 0-1, look:[x,y], mood: "calm" | "happy" | "wide" }     ears: { l, r } 0-1 flick     tail: { swing, phase }
//   splay 0-1                            front legs spread wide sideways (drinking)
//   lift: { fl, fr, hl, hr }             a foot raised (metres) for steps
//   cut 0-1                              sagittal cutaway: the near half of body and neck sweeps away, showing flesh, the neck's seven bones
//                                        and the carotid artery (camera on the +z side)
//   flow 0-1                             the artery glows from the heart upward (a front moving up), 0 = plain red
//   id
// }
import { sdfObject, sdEllipsoid, sdCapsule, sdRoundCone, sdSphere, sdRoundBox, smin, setPart, clamp01, mix, mixCol, smoothstep, noise3, lodFade, voronoi2, vor } from "./sdf.js";
import { rotY, rotZ, rotX, mul3, tr3, ap3 } from "./sdf-assets.js";

const { abs, max, min, sin, cos, PI, atan2, sqrt } = Math;
const BODY = 0, HEAD = 1, EAR = 2, NOSE = 3, EYE = 4, LEG = 5, HOOF = 6, MANE = 7, TAIL = 8, MUZZLE = 9, TUFT = 10, NECK = 11, OSSI = 12, TIP = 13, LIP = 14, JOINT = 15, ARTERY = 16, BONE = 17, HEARTP = 18;

export const GIRAFFE = { heart: [0.5, 2.3, 0], neckBase: [0.5, 2.8], neckLen: 2.15, legL: 1.05, hipY: 2.08, hipX: [0.45, -0.85], legZ: 0.19 };

/** 2-bone IK: the knee position for a hip, a foot, two bone lengths and a pole (the knee bends towards the pole). */
function ik2(hip, foot, L1, L2, pole) {
  let dx = foot[0] - hip[0], dy = foot[1] - hip[1], dz = foot[2] - hip[2];
  let d = sqrt(dx * dx + dy * dy + dz * dz);
  const dm = L1 + L2 - 0.004;
  if (d > dm) { const k = dm / d; dx *= k; dy *= k; dz *= k; d = dm; }
  const ux = dx / d, uy = dy / d, uz = dz / d;
  const a = (L1 * L1 - L2 * L2 + d * d) / (2 * d), h = sqrt(max(L1 * L1 - a * a, 0));
  let px = pole[0], py = pole[1], pz = pole[2];
  const pd = px * ux + py * uy + pz * uz; px -= ux * pd; py -= uy * pd; pz -= uz * pd;
  const pl = sqrt(px * px + py * py + pz * pz) || 1;
  const kn = [hip[0] + ux * a + (px / pl) * h, hip[1] + uy * a + (py / pl) * h, hip[2] + uz * a + (pz / pl) * h];
  const ft = [hip[0] + dx, hip[1] + dy, hip[2] + dz];
  return { knee: kn, foot: ft };
}

/** Everything a pose fixes: legs, neck chain, head frame (body-local, before the root transform). */
function layout(pose) {
  const P = { pos: [0, 0, 0], yaw: 0, pitch: 0, roll: 0, drop: 0, splay: 0, ...pose };
  const neck = { angle: 1.1, yaw: 0, curve: 0.12, ...pose.neck };
  const head = { pitch: -0.5, yaw: 0, tilt: 0, ...pose.head };
  const lift = { fl: 0, fr: 0, hl: 0, hr: 0, ...pose.lift };
  const G = GIRAFFE, drop = P.drop, sp = clamp01(P.splay);
  const Rroot = mul3(rotY(P.yaw), mul3(rotZ(P.pitch), rotX(P.roll)));
  // legs: front pair (hx = 0.45), hind pair
  const legs = [];
  for (const [hx, s, key, front] of [[G.hipX[0], 1, "fl", true], [G.hipX[0], -1, "fr", true], [G.hipX[1], 1, "hl", false], [G.hipX[1], -1, "hr", false]]) {
    const hip = [hx, G.hipY - drop * (front ? 1 : 0.15), s * G.legZ];
    const foot = [hx + (front ? 0.5 * sp : 0), 0.05 + lift[key], s * (G.legZ + (front ? 1.0 * sp : 0))];
    const pole = front ? [0.8, 0, s * (0.6 * sp)] : [-1, 0, 0];
    legs.push({ ...ik2(hip, foot, G.legL, G.legL, pole), hip, front, s });
  }
  // neck: three points on an S-curve, pitched about the base, yawed about the vertical
  const nb = [G.neckBase[0], G.neckBase[1] - drop, 0];
  const a1 = neck.angle + neck.curve, a2 = neck.angle - neck.curve * 0.7;
  const half = G.neckLen / 2;
  const cy = cos(neck.yaw), sy = sin(neck.yaw);
  const step = (p, a) => [p[0] + half * cos(a) * cy, p[1] + half * sin(a), p[2] + half * cos(a) * sy];
  const n1 = step(nb, a1), n2 = step(n1, a2);
  const Rh = mul3(rotY(head.yaw + neck.yaw), mul3(rotZ(head.pitch), rotX(head.tilt)));
  return { P, neck, head, legs, nb, n1, n2, Rroot, Rh, RhT: tr3(Rh), RrT: tr3(Rroot), drop, sp };
}
/** The four legs of a pose in world space: [{ hip, knee, foot, front, s }] (fl, fr, hl, hr), for labels and contact checks. */
export function giraffeLegs(pose = {}) {
  const L = layout(pose);
  return L.legs.map((g) => { const f = (v) => { const o = [0, 0, 0]; ap3(L.Rroot, v[0], v[1], v[2], o); return [L.P.pos[0] + o[0], L.P.pos[1] + o[1], L.P.pos[2] + o[2]]; }; return { hip: f(g.hip), knee: f(g.knee), foot: f(g.foot), front: g.front, s: g.s }; });
}
/** World point on the neck's centreline (u = 0 at the base, 1 at the head). */
export function giraffeNeckPoint(pose = {}, u = 0.5) {
  const L = layout(pose);
  const a = L.nb, b = L.n1, c = L.n2;
  const v = u < 0.5 ? [mix(a[0], b[0], u * 2), mix(a[1], b[1], u * 2), mix(a[2], b[2], u * 2)] : [mix(b[0], c[0], u * 2 - 1), mix(b[1], c[1], u * 2 - 1), mix(b[2], c[2], u * 2 - 1)];
  const o = [0, 0, 0]; ap3(L.Rroot, v[0], v[1], v[2], o);
  return [L.P.pos[0] + o[0], L.P.pos[1] + o[1], L.P.pos[2] + o[2]];
}
/** World point of a body-local point (or a head-local one when head = true; the head origin is the top of the neck). */
export function giraffePoint(pose = {}, local = [0, 1, 0], head = false) {
  const L = layout(pose);
  let v = local;
  if (head) { const o = [0, 0, 0]; ap3(L.Rh, local[0], local[1], local[2], o); v = [o[0] + L.n2[0], o[1] + L.n2[1], o[2] + L.n2[2]]; }
  const o = [0, 0, 0]; ap3(L.Rroot, v[0], v[1], v[2], o);
  return [L.P.pos[0] + o[0], L.P.pos[1] + o[1], L.P.pos[2] + o[2]];
}
export const giraffeHeart = (pose = {}) => giraffePoint(pose, [GIRAFFE.heart[0], GIRAFFE.heart[1] - (pose.drop || 0) * 0.7, 0]);
/** The artery's centreline in body-local space (heart up the neck to the head), n + 1 points. */
export function arteryPath(pose = {}, n = 24) {
  const L = layout(pose), pts = [];
  const hc = [GIRAFFE.heart[0], GIRAFFE.heart[1] - L.drop * 0.7, 0];
  const ventral = (u, c) => { // below the neck centreline
    const a = u < 0.5 ? [mix(L.nb[0], L.n1[0], u * 2), mix(L.nb[1], L.n1[1], u * 2)] : [mix(L.n1[0], L.n2[0], u * 2 - 1), mix(L.n1[1], L.n2[1], u * 2 - 1)];
    const tx = u < 0.5 ? L.n1[0] - L.nb[0] : L.n2[0] - L.n1[0], ty = u < 0.5 ? L.n1[1] - L.nb[1] : L.n2[1] - L.n1[1];
    const tl = sqrt(tx * tx + ty * ty) || 1, r = (0.27 - 0.15 * u) * 0.42;
    return [a[0] + (ty / tl) * r, a[1] - (tx / tl) * r, 0];
  };
  const base = ventral(0, 0);
  for (let i = 0; i <= n; i++) {
    const w = i / n;
    if (w < 0.2) { const k = w / 0.2, s = k * k * (3 - 2 * k); pts.push([mix(hc[0], base[0], s), mix(hc[1], base[1], s), 0]); }
    else pts.push(ventral((w - 0.2) / 0.8, 0));
  }
  return pts;
}

/** Coat value: 0 = patch colour, 1 = the pale web; sets vor.id for the patch shade. Cylindrical wrap per region. */
function coat(u, v, scale, width, seed) {
  const f1 = voronoi2(u * scale, v * scale, seed, 0.85);
  const e = (vor.f2 - f1) * 0.5;
  return smoothstep(width, width * 0.35, e);   // 1 on the web
}

export function giraffe(pose = {}) {
  const L = layout(pose);
  const { P, neck, head, legs, nb, n1, n2, RhT, RrT } = L;
  const face = { mood: "calm", blink: 0, look: [0, 0], ...pose.face };
  const ears = { l: 0, r: 0, ...pose.ears };
  const tail = { swing: 0, phase: 0, ...pose.tail };
  const cut = clamp01(pose.cut || 0), flow = pose.flow === undefined ? 1 : pose.flow;
  const zc = mix(2.5, 0.0, cut * cut * (3 - 2 * cut));
  const legCut = clamp01(pose.legCut || 0), zl = mix(1.2, GIRAFFE.legZ, legCut * legCut * (3 - 2 * legCut));
  const bph = (pose.beat || 0) - Math.floor(pose.beat || 0), pulse = Math.exp(-(((bph - 0.1) / 0.07) ** 2)) + 0.5 * Math.exp(-(((bph - 0.32) / 0.08) ** 2));
  const FL = legs[0];
  const segDist = (qx, qy, qz, a, b) => { const ax = b[0] - a[0], ay = b[1] - a[1], az = b[2] - a[2]; const t = clamp01(((qx - a[0]) * ax + (qy - a[1]) * ay + (qz - a[2]) * az) / (ax * ax + ay * ay + az * az + 1e-9)); const dx = qx - a[0] - ax * t, dy = qy - a[1] - ay * t, dz = qz - a[2] - az * t; return [sqrt(dx * dx + dy * dy + dz * dz), t]; };
  const drop = L.drop;
  const G = GIRAFFE;
  const blink = clamp01(face.blink);
  let lid = face.mood === "wide" ? 1.2 : face.mood === "happy" ? 0.78 : 1;
  lid = mix(lid, 0.06, blink);
  const eyeR = 0.05;
  const heartC = [G.heart[0], G.heart[1] - drop * 0.7, 0];
  const aPath = arteryPath(pose, 20);
  const tailEnd = [-1.55 - 0.03 * tail.swing, 1.1 - drop * 0.15, sin(tail.phase * PI * 2) * 0.12 * tail.swing];
  const tailTop = [-1.36, 2.3 - drop * 0.15, 0];

  const headD = (x, y, z) => {
    const az = abs(z);
    let pid = HEAD;
    let d = sdEllipsoid(x - 0.07, y + 0.0, z, 0.2, 0.12, 0.11);
    d = smin(d, sdEllipsoid(x - 0.2, y - 0.07, z, 0.12, 0.06, 0.07), 0.08);   // forehead dome
    const mz = sdRoundCone(x, y, z, 0.14, -0.02, 0, 0.47, -0.08, 0, 0.1, 0.074);
    if (mz < d) pid = MUZZLE;
    d = smin(d, mz, 0.06);
    const lp = sdEllipsoid(x - 0.49, y + 0.08, z, 0.062, 0.058, 0.082);
    if (lp < d + 0.004) pid = LIP;
    d = smin(d, lp, 0.02);
    // brow ridge above the eye and cheek
    d = smin(d, sdEllipsoid(x - 0.14, y - 0.045, az - 0.07, 0.07, 0.03, 0.04), 0.03);
    // nostril slits are dark paint (material); mouth line is paint too
    // ears: big, flat, out to the side and a little back
    const fl = z >= 0 ? ears.l : ears.r;
    const sw = 0.5 * sin(fl * PI * 6) * fl;
    const e = sdRoundCone(x, y, az, -0.06, 0.07, 0.09, -0.11 - 0.04 * sw, 0.1 + 0.03 * sw, 0.23, 0.055, 0.04) * 0.85;
    if (e < d) pid = EAR;
    d = smin(d, e, 0.02);
    // ossicones: two skin-covered horns with dark hair tufts, and a small median bump
    const os = sdRoundCone(x, y, az, -0.03, 0.08, 0.05, -0.055, 0.2, 0.058, 0.036, 0.024);
    if (os < d) pid = OSSI;
    d = smin(d, os, 0.025);
    const tp = sdEllipsoid(x + 0.056, y - 0.225, az - 0.058, 0.032, 0.05, 0.032);
    if (tp < d) pid = TIP;
    d = smin(d, tp, 0.01);
    const md = sdSphere(x - 0.13, y - 0.115, z, 0.045);
    if (md < d) pid = OSSI;
    d = smin(d, md, 0.03);
    // eye: large, set to the side, sunk in the socket
    const ee = sdEllipsoid(x - 0.115, y - 0.025, az - 0.094, eyeR * 0.95, eyeR * 0.85 * lid, 0.024);
    if (ee < d + 0.003) pid = EYE;
    d = ee < d ? ee : smin(d, ee, 0.012);
    return [d, pid];
  };
  const dBones = (x, y, z) => {   // the seven neck bones: blocks along the centreline, dorsal side
    let d = 1e9;
    for (let i = 0; i < 7; i++) {
      const u0 = 0.05 + i * 0.135, u1 = u0 + 0.105;
      const r = (0.27 - 0.15 * (u0 + u1) / 2) * 0.42;
      const p0 = bonePoint(u0, r), p1 = bonePoint(u1, r);
      d = Math.min(d, sdCapsule(x, y, z, p0[0], p0[1], 0, p1[0], p1[1], 0, 0.055 - 0.02 * (u0)));
    }
    return d;
  };
  const bonePoint = (u, r) => {
    const a = u < 0.5 ? [mix(nb[0], n1[0], u * 2), mix(nb[1], n1[1], u * 2)] : [mix(n1[0], n2[0], u * 2 - 1), mix(n1[1], n2[1], u * 2 - 1)];
    const tx = u < 0.5 ? n1[0] - nb[0] : n2[0] - n1[0], ty = u < 0.5 ? n1[1] - nb[1] : n2[1] - n1[1];
    const tl = sqrt(tx * tx + ty * ty) || 1;
    return [a[0] - (ty / tl) * r * 0.5, a[1] + (tx / tl) * r * 0.5];
  };
  const dArtery = (x, y, z) => {
    let d = 1e9;
    for (let i = 0; i < aPath.length - 1; i++) {
      const a = aPath[i], b = aPath[i + 1];
      d = Math.min(d, sdCapsule(x, y, z, a[0], a[1], 0.0, b[0], b[1], 0.0, 0.04));
    }
    return d;
  };

  const map = (x, y, z) => {
    const q = [0, 0, 0], hq = [0, 0, 0];
    ap3(RrT, x, y, z, q);
    const qx = q[0], qy = q[1], qz = q[2];
    let pid = BODY;
    // torso: barrel, deep chest, shoulder hump (withers), and a sloping back to a lower rump
    const dy = drop;
    let d = sdEllipsoid(qx + 0.05, qy - 2.36 + dy * 0.7, qz, 1.0, 0.54, 0.34);
    d = smin(d, sdEllipsoid(qx - 0.45, qy - 2.52 + dy, qz, 0.56, 0.68, 0.34), 0.25);          // chest and shoulder
    d = smin(d, sdEllipsoid(qx - 0.4, qy - 3.0 + dy, qz, 0.46, 0.36, 0.2), 0.24);      // withers hump
    d = smin(d, sdEllipsoid(qx + 0.95, qy - 2.3 + dy * 0.2, qz, 0.46, 0.46, 0.32), 0.22);  // rump
    d = smin(d, sdEllipsoid(qx + 0.4, qy - 2.62 + dy * 0.45, qz, 0.6, 0.3, 0.2), 0.2);     // the back's slope
    // neck: S-curve of two tapering cones, with a slight thickening at the base
    let nk = sdRoundCone(qx, qy, qz, nb[0] - 0.05, nb[1] - 0.12, nb[2], n1[0], n1[1], n1[2], 0.38, 0.23);
    nk = Math.min(nk, sdRoundCone(qx, qy, qz, n1[0], n1[1], n1[2], n2[0], n2[1], n2[2], 0.23, 0.13));
    if (nk < d) pid = NECK;
    d = smin(d, nk, 0.14);
    // stiff mane on the neck's top edge
    for (let i = 0; i < 10; i++) {
      const u = (i + 0.5) / 10;
      const a = u < 0.5 ? [mix(nb[0], n1[0], u * 2), mix(nb[1], n1[1], u * 2)] : [mix(n1[0], n2[0], u * 2 - 1), mix(n1[1], n2[1], u * 2 - 1)];
      const tx = u < 0.5 ? n1[0] - nb[0] : n2[0] - n1[0], ty = u < 0.5 ? n1[1] - nb[1] : n2[1] - n1[1];
      const tl = sqrt(tx * tx + ty * ty) || 1;
      const rr = 0.27 - 0.15 * u;
      const bx = a[0] - (ty / tl) * rr * 0.85, by = a[1] + (tx / tl) * rr * 0.85;
      const m = sdCapsule(qx, qy, qz, bx + 0.02, by - 0.05, 0, bx - 0.025, by + 0.012, 0, 0.034);
      if (m < d) pid = MANE;
      d = smin(d, m, 0.03);
    }
    // legs: thigh/shoulder muscle fills, then two bones with a knuckle joint
    let dl = 1e9, pl = LEG;
    for (const Lg of legs) {
      const up = sdRoundCone(qx, qy, qz, Lg.hip[0], Lg.hip[1], Lg.hip[2], Lg.knee[0], Lg.knee[1], Lg.knee[2], Lg.front ? 0.14 : 0.16, 0.095);
      const lo = sdRoundCone(qx, qy, qz, Lg.knee[0], Lg.knee[1], Lg.knee[2], Lg.foot[0], Lg.foot[1] + 0.11, Lg.foot[2], 0.085, 0.065);
      const kn = Math.min(sdSphere(qx - Lg.knee[0], qy - Lg.knee[1], qz - Lg.knee[2], 0.135), sdSphere(qx - Lg.foot[0], qy - Lg.foot[1] - 0.16, qz - Lg.foot[2], 0.075));   // knee and fetlock
      const hf = sdEllipsoid(qx - Lg.foot[0] - 0.045, qy - Lg.foot[1] - 0.02, qz - Lg.foot[2], 0.12, 0.07, 0.075);
      const l = smin(smin(smin(up, lo, 0.05), kn, 0.015), hf, 0.03);
      if (l < dl) { dl = l; pl = hf < min(up, lo) ? HOOF : (kn < min(up, lo) ? JOINT : LEG); }
    }
    if (dl < d) pid = pl;
    d = smin(d, dl, 0.07);
    // tail
    const tl = sdCapsule(qx, qy, qz, tailTop[0], tailTop[1], 0, tailEnd[0], tailEnd[1], tailEnd[2], 0.036);
    const tf = sdEllipsoid(qx - tailEnd[0], qy - tailEnd[1] + 0.1, qz - tailEnd[2], 0.07, 0.2, 0.07);
    if (tl < d) pid = TAIL;
    d = smin(d, tl, 0.02);
    if (tf < d) pid = TUFT;
    d = smin(d, tf, 0.03);
    // head (bounded)
    const hx = qx - n2[0], hy = qy - n2[1], hz = qz - n2[2];
    if (hx * hx + hy * hy + hz * hz < 0.95 * 0.95) {
      ap3(RhT, hx, hy, hz, hq);
      const [dh0, ph2] = headD(hq[0] / 1.12, hq[1] / 1.12, hq[2] / 1.12), dh = dh0 * 1.12;
      if (dh < d) pid = ph2;
      d = smin(d, dh, pid === EYE ? 0.004 : 0.05);
    }
    if (legCut > 0.001) {
      const cutter = Math.max(zl - qz, qy - 1.8, 0.1 - qx, qx - 1.1);
      const dd = Math.max(d, -cutter);
      setPart(dd > d + 1e-4 ? 20 : pid);
      return dd;
    }
    if (cut > 0.001) {
      // sagittal cut: the camera-side half goes; the flat face is at z = zc; the heart sits in a pocket;
      // the bones, artery and heart stand a little proud of the face
      const dc = qz - zc;
      const hp = sdEllipsoid(qx - heartC[0] + 0.04, qy - heartC[1], qz, 0.3, 0.34, 0.3);
      let dd = Math.max(d, dc, -(hp - 0.03));
      let p = dd > d + 1e-4 ? 19 : pid;
      const ar = dArtery(qx, qy, qz), bn = dBones(qx, qy, qz);
      const pk = 1 + 0.08 * pulse, hx0 = qx - heartC[0] + 0.03, hy0 = qy - heartC[1], ht = smin(sdEllipsoid(hx0, hy0 - 0.03, qz, 0.25 * pk, 0.27 * pk, 0.21 * pk), sdRoundCone(hx0, hy0, qz, 0.0, 0.0, 0.0, 0.1, -0.4, 0.0, 0.2 * pk, 0.05), 0.12);
      const inner = Math.min(ar, bn, ht);
      if (inner < dd) { p = ar < min(bn, ht) ? ARTERY : (bn < ht ? BONE : HEARTP); dd = smin(dd, inner, 0.01); }
      setPart(p);
      return dd;
    }
    setPart(pid);
    return d;
  };

  const material = (h) => {
    const part = h.part, q = [0, 0, 0], hq = [0, 0, 0];
    ap3(RrT, h.lx, h.ly, h.lz, q);
    ap3(RhT, q[0] - n2[0], q[1] - n2[1], q[2] - n2[2], hq);
    h.spec = 0.06; h.rim = 1.2; h.wrap = 0.25; h.shin = 20;
    if (part === EYE) {
      const facing = clamp01(h.nx * h.vx + h.ny * h.vy + h.nz * h.vz);
      h.r = 0.1; h.g = 0.06; h.b = 0.045; h.spec = 0.3; h.shin = 90; h.wrap = 0.1; h.outlineMul = 0.0;
      if (facing > 0.95 && h.ny > 0.2) { h.r = 1; h.g = 1; h.b = 0.95; h.unlit = 1; }
      return;
    }
    if (part === 19 && cut > 0) {   // the flesh of the cut face
      const nz = noise3(q[0] * 9, q[1] * 9, 0, 6);
      h.r = 0.78 + 0.1 * nz; h.g = 0.34 + 0.06 * nz; h.b = 0.3 + 0.05 * nz; h.spec = 0.12; h.shin = 18; h.wrap = 0.35; h.outlineMul = 0.5;
      // the outer rim shows the coat edge: a thin line where the cut meets the skin
      return;
    }
    if (part === 20) {   // the cut face of the front-left leg: skin layer, flesh, the cannon bone
      const lo = segDist(q[0], q[1], q[2], FL.knee, [FL.foot[0], FL.foot[1] + 0.11, FL.foot[2]]), up = segDist(q[0], q[1], q[2], FL.hip, FL.knee);
      const Rlo = mix(0.098, 0.082, lo[1]), Rup = mix(0.17, 0.105, up[1]);
      const useLo = lo[0] / Rlo < up[0] / Rup;
      const da = useLo ? lo[0] : up[0], R = useLo ? Rlo : Rup;
      const skin = smoothstep(R - 0.05, R - 0.044, da), bone = smoothstep(0.036, 0.028, da);
      const nz = noise3(q[0] * 14, q[1] * 14, 0, 6);
      h.r = mix(0.84 + 0.06 * nz, 0.74, skin); h.g = mix(0.4 + 0.05 * nz, 0.44, skin); h.b = mix(0.36 + 0.04 * nz, 0.22, skin);
      h.r = mix(h.r, 0.96, bone); h.g = mix(h.g, 0.92, bone); h.b = mix(h.b, 0.82, bone);
      h.spec = 0.1; h.wrap = 0.35; h.outlineMul = 0.6; return;
    }
    if (part === ARTERY) {
      const bright = 1.0;
      // a pulse front climbing from the heart: brighter up to flow
      let u = 0, best = 1e9;
      for (let i = 0; i < aPath.length; i++) { const a = aPath[i]; const dd = (q[0] - a[0]) ** 2 + (q[1] - a[1]) ** 2; if (dd < best) { best = dd; u = i / (aPath.length - 1); } }
      const on = smoothstep(flow + 0.04, flow - 0.04, u);
      h.r = mix(0.55, 1, on); h.g = mix(0.06, 0.2, on); h.b = mix(0.06, 0.16, on); h.er = on * 0.5 * bright; h.eg = on * 0.08; h.eb = on * 0.05; h.spec = 0.5; h.shin = 30; h.wrap = 0.2;
      return;
    }
    if (part === BONE) { h.r = 0.95; h.g = 0.9; h.b = 0.78; h.spec = 0.3; h.shin = 24; return; }
    if (part === HEARTP) { h.r = 0.62; h.g = 0.12; h.b = 0.14; h.spec = 0.4; h.shin = 26; h.er = 0.04 * (1 + sin((pose.beat || 0) * PI * 2)); return; }
    if (part === HOOF) { h.r = 0.1; h.g = 0.08; h.b = 0.07; h.spec = 0.3; h.shin = 22; return; }
    if (part === TIP) { h.r = 0.1; h.g = 0.07; h.b = 0.05; return; }
    if (part === NOSE || part === LIP) { h.r = 0.22; h.g = 0.12; h.b = 0.13; h.spec = 0.35; h.shin = 22; h.wrap = 0.1; return; }
    if (part === TUFT) { h.r = 0.07; h.g = 0.055; h.b = 0.05; return; }
    if (part === MANE) { h.r = 0.34; h.g = 0.17; h.b = 0.07; return; }
    let r, g, b;
    // coat: reticulated patches, one cylindrical wrap per region
    const PATCH = [0.6, 0.26, 0.09], PATCH2 = [0.46, 0.18, 0.065], WEB = [0.96, 0.88, 0.7];
    let web, id;
    if (part === NECK) {
      // along the neck: parameter from the base, around the axis
      let u = 0, bd = 1e9;
      const nbp = [nb, n1, n2];
      for (let k = 0; k < 2; k++) {
        const a = nbp[k], b2 = nbp[k + 1], ax = b2[0] - a[0], ay = b2[1] - a[1], l2 = ax * ax + ay * ay;
        const t = clamp01(((q[0] - a[0]) * ax + (q[1] - a[1]) * ay) / l2);
        const px = a[0] + ax * t - q[0], py = a[1] + ay * t - q[1], dd = px * px + py * py;
        if (dd < bd) { bd = dd; u = (k + t) / 2; }
      }
      const ang = atan2(q[2], sqrt(bd)) * 1.25;
      web = coat(u * 2.15 * (3.4 + 1.8 * u), ang * 0.2 * (3.4 + 1.8 * u), 1.0, 0.1, 3); id = vor.id;
    } else if (part === LEG || part === JOINT) {
      web = coat(q[0] * 4.0 + q[2] * 2.8, q[1] * 3.8, 1.0, 0.11, 5); id = vor.id;
    } else if (part === TAIL) { web = 1; id = 0; }
    else if (part === BODY) {
      const th = atan2(q[2], q[1] - 2.35);
      web = coat(q[0] * 3.3, th * 1.2 + q[1] * 0.9, 1.0, 0.105, 8); id = vor.id;
    } else { // head
      web = coat(hq[0] * 8 + hq[1] * 1.0, hq[2] * 13 + hq[1] * 8, 1.0, 0.13, 12); id = vor.id;
    }
    const pc = mixCol(PATCH, PATCH2, id);
    // leg patches fade to pale cream near the hooves; the belly and the chest underside are cream
    let w = web;
    if (part === LEG || part === JOINT) w = Math.max(w, smoothstep(0.8, 0.3, h.y) * 0.9);
    if (part === BODY) w = Math.max(w, smoothstep(2.12, 1.9, q[1] + drop * 0.7) * 0.8 + smoothstep(-0.6, -0.9, q[0]) * 0.0);
    if (part === NECK) w = Math.max(w, smoothstep(0.2, 0.9, -(q[2] * 0.0 - 0.0)) * 0.0);
    if (part === TAIL) { r = 0.55; g = 0.35; b = 0.2; }
    else { r = mix(pc[0], WEB[0], w); g = mix(pc[1], WEB[1], w); b = mix(pc[2], WEB[2], w); }
    if (part === EAR) { const inner = hq[1] < 0.075 - 0.0; r = mix(r, 0.92, 0.6); g = mix(g, 0.84, 0.6); b = mix(b, 0.7, 0.6); void inner; }
    if (part === JOINT) { r = mix(r, 0.35, 0.55); g = mix(g, 0.22, 0.55); b = mix(b, 0.14, 0.55); }
    { const er = Math.hypot(hq[0] - 0.115, hq[1] - 0.02, abs(hq[2]) - 0.085); if (part !== EYE && er < 0.06 && hq[0] > 0.0) { const k = smoothstep(0.06, 0.04, er) * 0.55; r = mix(r, 0.34, k); g = mix(g, 0.19, k); b = mix(b, 0.11, k); } }
    if (part === OSSI) { r = mix(r, 0.62, 0.5); g = mix(g, 0.42, 0.5); b = mix(b, 0.22, 0.5); }
    if (part === MUZZLE || part === HEAD) { const k = smoothstep(0.2, 0.34, hq[0]) * (part === MUZZLE ? 1 : 0.6); r = mix(r, 0.8, k); g = mix(g, 0.62, k); b = mix(b, 0.45, k); }
    // face paint: nostril slits and the mouth line
    if (part === MUZZLE || part === LIP || part === HEAD) {
      if (hq[0] > 0.5 && abs(hq[1] + 0.06) < 0.012 && abs(abs(hq[2]) - 0.028) < 0.012) { r = 0.04; g = 0.02; b = 0.02; h.outlineMul = 0; }
      if (hq[0] > 0.3 && abs(hq[1] + 0.112 + 0.015 * (face.mood === "happy" ? (hq[0] - 0.3) * 1.5 : 0)) < 0.005 && abs(hq[2]) < 0.07) { r = 0.1; g = 0.05; b = 0.05; h.outlineMul = 0; }
    }
    const fn = noise3(h.x * 40, h.y * 40, h.z * 40, 5), fade = lodFade(1 / 40, h.px);
    if (fn > 0.72) { r = mix(r, r * 1.08, fade); g = mix(g, g * 1.07, fade); b = mix(b, b * 1.06, fade); }
    else if (fn < 0.26) { r = mix(r, r * 0.93, fade); g = mix(g, g * 0.93, fade); b = mix(b, b * 0.93, fade); }
    h.r = r; h.g = g; h.b = b;
  };
  return sdfObject({ map, bound: [0.5, 2.4, 0, 3.6], origin: P.pos, scale: 1, material, id: "giraffe" + (pose.id || "") });
}

/** The giraffe's left ventricle in cross-section, big (about 1 unit tall): a thick muscular wall around a small chamber, beating. pose = { beat (cycles), cut 0-1, yaw, pos, scale, id } */
export function ventricle(pose = {}) {
  const P = { pos: [0, 0, 0], scale: 1, yaw: 0, beat: 0, cut: 1, ...pose };
  const R = rotY(P.yaw), RT = tr3(R);
  const ph = P.beat - Math.floor(P.beat);
  // squeeze: the chamber empties fast (systole 0-0.35) and refills slowly
  const sq = ph < 0.35 ? Math.sin(ph / 0.35 * PI * 0.5) : 1 - Math.sin((ph - 0.35) / 0.65 * PI * 0.5) * 0.0 - ((ph - 0.35) / 0.65) ** 1.5;
  const squeeze = clamp01(sq);
  const out = [0.5, 0.58, 0.42];            // outer radii (x, y, z)
  const cav = [0.2 - 0.07 * squeeze, 0.34 - 0.1 * squeeze, 0.16 - 0.055 * squeeze];
  const map = (x, y, z) => {
    const q = [0, 0, 0]; ap3(RT, x, y, z, q);
    const qx = q[0], qy = q[1], qz = q[2];
    const grow = 1 + 0.035 * squeeze;
    let d = sdEllipsoid(qx, qy + 0.02 * (1 - qy), qz, out[0] * grow, out[1] * grow, out[2] * grow);
    d = smin(d, sdEllipsoid(qx + 0.1, qy - 0.5, qz, 0.28, 0.2, 0.26), 0.1);              // the atrium end
    const tip = sdRoundCone(qx, qy, qz, 0.0, -0.1, 0, 0.04, -0.62, 0, 0.3, 0.05);
    d = smin(d, tip, 0.12);
    const aorta = sdCapsule(qx, qy, qz, 0.18, 0.55, 0, 0.3, 0.95, 0, 0.1);
    d = smin(d, aorta, 0.1);
    const ch = sdEllipsoid(qx - 0.02, qy - 0.02, qz, cav[0], cav[1], cav[2]);
    const ach = sdCapsule(qx, qy, qz, 0.18, 0.5, 0, 0.3, 0.92, 0, 0.055);
    let dd = Math.max(d, -Math.min(ch, ach));
    const cutz = P.cut > 0 ? mix(1.5, 0.0, P.cut) : 9;
    dd = Math.max(dd, qz - cutz);
    setPart(abs(dd - (qz - cutz)) < 0.004 ? 1 : (ch < 0.012 || ach < 0.012 ? 2 : 0));
    return dd;
  };
  const material = (h) => {
    h.spec = 0.18; h.shin = 24; h.wrap = 0.3;
    const q = [0, 0, 0]; ap3(RT, h.lx, h.ly, h.lz, q);
    if (h.part === 1) {    // the cut wall: striped muscle fibres, with a lighter inner line
      const e = (sqrt(((q[0] - 0.02) / (out[0])) ** 2 + ((q[1] - 0.02) / (out[1])) ** 2) );
      const fib = sin(atan2(q[1] - 0.02, q[0] - 0.02) * 26 + e * 7) * 0.5 + 0.5;
      h.r = 0.7 + 0.1 * fib; h.g = 0.22 + 0.05 * fib; h.b = 0.2 + 0.04 * fib; h.wrap = 0.4;
    } else if (h.part === 2) { h.r = 0.98; h.g = 0.68; h.b = 0.64; h.unlit = 1; }
    else { h.r = 0.58; h.g = 0.12; h.b = 0.13; h.spec = 0.3; h.shin = 26; }
  };
  return sdfObject({ map, bound: [0.1, 0.1, 0, 1.4], origin: P.pos, scale: P.scale, material, id: "ventricle" + (pose.id || "") });
}

export const meta = [
  { name: "sdfGiraffe.giraffe", tags: ["3d", "sdf", "animal", "rig", "giraffe", "face", "ik", "cutaway", "anatomy"],
    params: { neck: "{angle,yaw,curve}", head: "{pitch,yaw,tilt}", face: "{mood,blink,look}", ears: "{l,r}", splay: "0-1 drinking stance", drop: "m", cut: "0-1 sagittal cutaway", flow: "0-1 artery pulse front" } },
  { name: "sdfGiraffe.ventricle", tags: ["3d", "sdf", "heart", "anatomy", "cutaway"], params: { beat: "cycles", cut: "0-1" } },
];
