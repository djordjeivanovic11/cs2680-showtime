// Rigged 3D hoofed animals with real faces for the SDF renderer (kit/sdf.js): a zebra, a plain bay horse and a Japanese Black cow
// share one parametric build (2026-11-13, Why Arcade "zebra-stripes"). Pure functions of their pose: no clocks, no randomness.
//
// Space: +x forward (nose), +y up, +z the animal's left, hooves on y = 0, metres. A zebra or horse is about 2.3 long and 1.4 at
// the withers; the cow is stockier with a lower neck and sideways ears.
// pose = {
//   species: "zebra" | "horse" | "cow"
//   pos [x,y,z], yaw, pitch, roll        root transform (radians)
//   walk (cycles), stride 0-1            gait phase and amplitude
//   head: { yaw, pitch, tilt, lift }     relative to the resting head (radians; lift raises the head pivot in metres)
//   face: { mood, blink 0-1, look:[x,y] } moods: calm | wide | annoyed | happy
//   ears: { l, r }   0-1 flick (an ear swivels back and forth)         tail: { swing 0-1, phase }
//   paint 0-1        cow only: white stripes painted on along the body (a sweep from the rump to the shoulder, front edge glossy wet)
//   stripesOn 0-1    cow or horse: a striped coat/paint covering body and legs, not the head (1 = full)
//   rug 0-1          horse only: a striped cloth coat over the body (head and legs bare)
//   id
// }
import { sdfObject, sdRoundBox, sdEllipsoid, sdCapsule, sdRoundCone, sdSphere, smin, setPart, clamp01, mix, mixCol, smoothstep, noise3, lodFade, render3d } from "./sdf.js";
import { rotY, rotZ, rotX, mul3, tr3, ap3 } from "./sdf-assets.js";

const { abs, max, min, sin, cos, PI, atan2, sqrt } = Math;
const BODY = 0, HEAD = 1, EAR = 2, NOSE = 3, EYE = 4, LEG = 5, HOOF = 6, MANE = 7, TAIL = 8, MUZZLE = 9, TUFT = 10, NECK = 11, UDDER = 12, TAG = 13, HORN = 14;

const SP = {
  zebra: { bodyX: 0.76, bodyY: 1.02, rx: 0.8, ry: 0.35, rz: 0.26, chest: [0.46, 0.27], rump: [-0.52, 0.31], hipY: 0.88, kneeY: 0.5, legR: 0.075, lowR: 0.042, legZ: 0.15,
    neck: [0.52, 1.12, 0.98, 1.56, 0.25, 0.145], N: [0.98, 1.56], headPitch: -0.62, hoof: 0.1 },
  horse: { bodyX: 0.76, bodyY: 1.0, rx: 0.82, ry: 0.35, rz: 0.26, chest: [0.46, 0.27], rump: [-0.52, 0.32], hipY: 0.88, kneeY: 0.5, legR: 0.07, lowR: 0.04, legZ: 0.15,
    neck: [0.52, 1.1, 0.98, 1.56, 0.24, 0.14], N: [0.98, 1.56], headPitch: -0.62, hoof: 0.1 },
  cow: { bodyX: 0.76, bodyY: 0.98, rx: 0.8, ry: 0.4, rz: 0.33, chest: [0.5, 0.31], rump: [-0.5, 0.35], hipY: 0.74, kneeY: 0.4, legR: 0.115, lowR: 0.058, legZ: 0.19,
    neck: [0.52, 1.08, 0.98, 1.2, 0.26, 0.15], N: [0.98, 1.2], headPitch: -0.5, hoof: 0.1 },
};
const PAL = {
  zebra: { white: [0.95, 0.92, 0.84], black: [0.06, 0.05, 0.05], nose: [0.07, 0.06, 0.06], ring: [0.82, 0.74, 0.62], hoof: [0.07, 0.06, 0.06] },
  horse: { coat: [0.5, 0.27, 0.13], dark: [0.1, 0.07, 0.06], star: [0.95, 0.9, 0.82], nose: [0.12, 0.08, 0.07], hoof: [0.1, 0.07, 0.06] },
  cow: { coat: [0.13, 0.115, 0.12], nose: [0.2, 0.17, 0.17], paint: [0.98, 0.97, 0.92], hoof: [0.2, 0.17, 0.15] },
};
const frac = (v) => v - Math.floor(v);

/** The shared transforms of a pose (root rotation, head pivot and rotation), used by the shape and by hoofedPoint. */
function rig(pose) {
  const species = pose.species || "zebra";
  const S = SP[species];
  const P = { pos: [0, 0, 0], yaw: 0, pitch: 0, roll: 0, walk: 0, stride: 0, ...pose };
  const head = { yaw: 0, pitch: 0, tilt: 0, lift: 0, ...pose.head };
  const TAU = PI * 2, ph = P.walk * TAU, st = P.stride;
  const bob = abs(sin(ph)) * 0.02 * st;
  const Rroot = mul3(rotY(P.yaw), mul3(rotZ(P.pitch), rotX(P.roll + sin(ph) * 0.015 * st)));
  const N = [S.N[0], S.N[1] + bob + head.lift, 0];
  const Rh = mul3(rotY(head.yaw), mul3(rotZ(head.pitch + S.headPitch), rotX(head.tilt)));
  return { S, species, P, head, ph, st, bob, Rroot, N, Rh, RrT: tr3(Rroot), RhT: tr3(Rh) };
}
/** World point of a body-local point [x,y,z] (or a head-local one when head = true). */
export function hoofedPoint(pose = {}, local = [0, 1, 0], head = false) {
  const r = rig(pose);
  let v = local;
  if (head) { const o = [0, 0, 0]; ap3(r.Rh, local[0], local[1], local[2], o); v = [o[0] + r.N[0], o[1] + r.N[1], o[2] + r.N[2]]; }
  const o = [0, 0, 0]; ap3(r.Rroot, v[0], v[1], v[2], o);
  const p = r.P.pos;
  return [p[0] + o[0], p[1] + o[1], p[2] + o[2]];
}

/** Stripe field: 1 = black (dark), 0 = white; phase picks the layout for the region. */
function stripeField(region, q, hq, px, bias = 0) {
  let ph, period;
  if (region === "cowbody") { ph = q[0] * 5.6 + (q[1] - 1.0) * 0.4; period = 1 / 5.6; }
  else
  if (region === "leg") { ph = q[1] * 8.5 + (q[0] > 0 ? 0 : 0.25); period = 1 / 8.5; }
  else if (region === "neck") { ph = q[0] * 6.2 - (q[1] - 1.1) * 4.0; period = 1 / 6.2; }
  else if (region === "head") { ph = hq[0] * 20 + hq[1] * 15 + abs(hq[2]) * 8; period = 1 / 20; }
  else {
    const flank = q[0] * 5.2 - Math.max(0, 0.98 - q[1]) * 0.45 + (q[1] - 1.0) * 0.1;
    const a = atan2(q[1] - 1.0, q[0] + 0.78) * 3.6;
    ph = mix(flank, a + 2.0, smoothstep(-0.28, -0.5, q[0]));
    ph = mix(ph, q[1] * 6.2 + q[0] * 1.2, smoothstep(0.5, 0.68, q[0]));
    period = 1 / 5.2;
  }
  const v = sin(ph * PI * 2) + bias;
  const aa = Math.min(0.95, px / (period * 0.32)) + 0.1;
  return smoothstep(-aa, aa, v);
}

export function hoofed(pose = {}) {
  const R = rig(pose);
  const { S, species, P, head, ph, st, bob, RrT, RhT, N } = R;
  const face = { mood: "calm", blink: 0, look: [0, 0], ...pose.face };
  const ears = { l: 0, r: 0, ...pose.ears };
  const tail = { swing: 0, phase: 0, ...pose.tail };
  const paint = species === "cow" ? clamp01(pose.paint || 0) : 0;
  const stripesOn = clamp01(pose.stripesOn || 0);
  const rug = species === "horse" ? clamp01(pose.rug || 0) : 0;
  const cow = species === "cow", zebra = species === "zebra";
  const blink = clamp01(face.blink);
  let lid = 1;
  if (face.mood === "wide") lid = 1.25; else if (face.mood === "annoyed") lid = 0.62; else if (face.mood === "happy") lid = 0.8;
  lid = mix(lid, 0.06, blink);
  const eyeR = cow ? 0.045 : 0.04;
  const hipX = [0.5, -0.5];
  const LEGS = [[hipX[0], 1, 0], [hipX[0], -1, 0.5], [hipX[1], 1, 0.5], [hipX[1], -1, 0]];
  const legSeg = LEGS.map(([hx, s, po]) => {
    const a = ph + po * Math.PI * 2;
    const swing = sin(a) * 0.17 * st, lift = max(0, cos(a)) * 0.12 * st;
    const hip = [hx, S.hipY + bob, s * S.legZ];
    const knee = [hx + swing * 0.5 + (hx > 0 ? 0.02 : -0.13), S.kneeY + lift * 0.5 + bob * 0.3, s * S.legZ];
    const foot = [hx + swing, 0.05 + lift, s * S.legZ];
    return { hip, knee, foot };
  });
  const tailEnd = [S.rump[0] - 0.22 - 0.05 * tail.swing, S.bodyY - 0.55, sin(tail.phase * PI * 2) * 0.16 * tail.swing];

  const headD = (x, y, z) => {
    const az = abs(z);
    let d, pid = HEAD;
    if (cow) {
      d = sdEllipsoid(x - 0.03, y + 0.01, z, 0.17, 0.125, 0.108);
      const mz = sdRoundCone(x, y, z, 0.1, -0.01, 0, 0.42, -0.15, 0, 0.1, 0.092);
      if (mz < d) pid = MUZZLE;
      d = smin(d, mz, 0.05);
      const nd = sdEllipsoid(x - 0.455, y + 0.15, z, 0.04, 0.055, 0.088);
      if (nd < d + 0.006) pid = NOSE;
      d = smin(d, nd, 0.02);
      d = smin(d, sdEllipsoid(x - 0.26, y + 0.17, z, 0.15, 0.045, 0.075), 0.04);
      // short horns curving out and up from behind the poll
      const hr = Math.min(sdCapsule(x, y, az, -0.07, 0.09, 0.08, -0.07, 0.11, 0.14, 0.022), sdCapsule(x, y, az, -0.07, 0.11, 0.14, -0.055, 0.15, 0.165, 0.014));
      if (hr < d) pid = HORN;
      d = smin(d, hr, 0.01);
      // sideways ears, an ear flick swings them
      const fl = z >= 0 ? ears.l : ears.r;
      const sw = 0.03 * sin(fl * PI * 6) * fl;
      // a leaf-shaped ear out from the poll and drooping, tag hangs below its tip
      const ex = x + 0.12, ey = y - 0.02 + 0.05 * (az - 0.14) + sw, ez = az - 0.17 - 0.03 * fl;
      const e = sdEllipsoid(ex, ey, ez, 0.05, 0.022, 0.1);
      if (e < d) pid = EAR;
      d = smin(d, e, 0.012);
      const tg = sdEllipsoid(ex, ey + 0.045, ez - 0.07, 0.018, 0.035, 0.012);
      if (tg < d) pid = TAG;
      d = Math.min(d, tg);
      const ee = sdEllipsoid(x - 0.14, y - 0.03, az - 0.082, eyeR * 0.9, eyeR * lid, eyeR);
      if (ee < d + 0.003) pid = EYE;
      d = ee < d ? ee : smin(d, ee, 0.016);
      d = smin(d, sdCapsule(x, y, az, 0.09, 0.09, 0.09, 0.19, 0.088, 0.12, 0.016), 0.02);
    } else {
      d = sdEllipsoid(x - 0.05, y, z, 0.16, 0.115, 0.09);
      const mz = sdRoundCone(x, y, z, 0.1, -0.025, 0, 0.35, -0.08, 0, 0.088, 0.072);
      if (mz < d) pid = MUZZLE;
      d = smin(d, mz, 0.05);
      const nd = sdEllipsoid(x - 0.37, y + 0.085, z, 0.04, 0.046, 0.066);
      if (nd < d + 0.006) pid = NOSE;
      d = smin(d, nd, 0.016);
      d = smin(d, sdEllipsoid(x - 0.22, y + 0.085, z, 0.12, 0.045, 0.06), 0.04);
      d = smin(d, min(sdSphere(x - 0.08, y + 0.03, z - 0.05, 0.06), sdSphere(x - 0.08, y + 0.03, z + 0.05, 0.06)), 0.05);
      // upright rounded ears; a flick tilts them
      const fl = z >= 0 ? ears.l : ears.r;
      const tilt = 0.22 + 0.6 * sin(fl * PI * 6) * fl;
      const ex = x + 0.05, ey = y - 0.1, ez = az - 0.06;
      const c = cos(tilt), sn = sin(tilt);
      // a pointed ear: a narrow cone-like ellipsoid (taller than wide), leaning out
      const e = sdEllipsoid(ex + 0.4 * ey * ey, ey * c - ez * sn, ey * sn + ez * c, 0.026, 0.085, 0.04);
      if (e < d) pid = EAR;
      d = smin(d, e, 0.03);
      const ee = sdEllipsoid(x - 0.13, y - 0.035, az - 0.052, eyeR * 0.9, eyeR * lid, eyeR);
      if (ee < d + 0.002) pid = EYE;
      d = ee < d ? ee : smin(d, ee, 0.02);
      d = smin(d, sdCapsule(x, y, az, 0.09, 0.085, 0.06, 0.17, 0.08, 0.075, 0.012), 0.02);
    }
    return [d, pid];
  };

  const map = (x, y, z) => {
    const q = [0, 0, 0], hq = [0, 0, 0];
    ap3(RrT, x, y, z, q);
    const qx = q[0], qy = q[1], qz = q[2];
    let d = sdEllipsoid(qx - 0.02, qy - S.bodyY - bob, qz, S.rx, S.ry, S.rz);
    let pid = BODY;
    d = smin(d, sdSphere(qx - S.chest[0], qy - S.bodyY - bob, qz, S.chest[1]), 0.15);
    d = smin(d, sdSphere(qx - S.rump[0], qy - S.bodyY - bob, qz, S.rump[1]), 0.15);
    if (cow) {
      d = smin(d, sdRoundBox(qx + 0.02, qy - 1.2 - bob, qz, 0.62, 0.12, 0.21, 0.06), 0.1);
      d = smin(d, Math.min(sdSphere(qx + 0.5, qy - 1.31 - bob, qz - 0.2, 0.075), sdSphere(qx + 0.5, qy - 1.31 - bob, qz + 0.2, 0.075)), 0.06);
      d = smin(d, sdEllipsoid(qx - 0.5, qy - 0.78 - bob, qz, 0.28, 0.38, 0.27), 0.1);
    }
    if (cow) { const ud = sdEllipsoid(qx + 0.36, qy - 0.66 - bob, qz, 0.12, 0.11, 0.13); if (ud < d) pid = UDDER; d = smin(d, ud, 0.08); }
    const nk = sdRoundCone(qx, qy, qz, S.neck[0], S.neck[1] + bob, 0, N[0] - 0.03, N[1] - 0.03, 0, S.neck[4], S.neck[5]);
    if (nk < d) pid = NECK;
    d = smin(d, nk, 0.12);
    // crest: stiff upright mane (zebra, horse) as short capsules along the neck top
    if (!cow) {
      for (let i = 0; i < 11; i++) {
        const u = i / 10;
        const bx = mix(S.neck[0] + 0.02, N[0] - 0.08, u), by = mix(S.neck[1] + S.neck[4] * 0.85, N[1] + 0.07, u);
        const m = sdCapsule(qx, qy, qz, bx, by - 0.03, 0, bx - 0.035, by + 0.09, 0, 0.026);
        if (m < d) pid = MANE;
        d = smin(d, m, 0.03);
      }
    }
    // chest and shoulder: fill where the neck meets the barrel
    d = smin(d, sdEllipsoid(qx - 0.5, qy - S.bodyY - 0.08 - bob, qz, 0.22, 0.3, cow ? 0.26 : 0.2), 0.12);
    // legs and hooves
    let dl = 1e9, pl = LEG;
    for (const L of legSeg) {
      const up = sdCapsule(qx, qy, qz, L.hip[0], L.hip[1], L.hip[2], L.knee[0], L.knee[1], L.knee[2], S.legR);
      const lo = sdCapsule(qx, qy, qz, L.knee[0], L.knee[1], L.knee[2], L.foot[0], L.foot[1] + 0.07, L.foot[2], S.lowR);
      const hf = sdEllipsoid(qx - L.foot[0] - 0.04, qy - L.foot[1], qz - L.foot[2], 0.1, 0.048, 0.062);
      const kn = sdSphere(qx - L.knee[0], qy - L.knee[1], qz - L.knee[2], S.legR * 1.02);
      const l = smin(smin(smin(up, lo, 0.05), kn, 0.03), hf, 0.025);
      if (l < dl) { dl = l; pl = hf < min(up, lo) ? HOOF : LEG; }
    }
    if (dl < d) pid = pl;
    d = smin(d, dl, 0.06);
    // tail
    const t0 = [S.rump[0] - 0.22, S.bodyY + 0.12 + bob, 0];
    const tl = sdCapsule(qx, qy, qz, t0[0], t0[1], 0, tailEnd[0], tailEnd[1], tailEnd[2], 0.032);
    const tf = sdEllipsoid(qx - tailEnd[0], qy - tailEnd[1] + 0.08, qz - tailEnd[2], 0.05, 0.13, 0.05);
    if (tl < d) pid = TAIL;
    d = smin(d, tl, 0.03);
    if (tf < d) pid = TUFT;
    d = smin(d, tf, 0.03);
    // head
    const hx = qx - N[0], hy = qy - N[1], hz = qz - N[2];
    if (hx * hx + hy * hy + hz * hz < 0.85 * 0.85) {
      ap3(RhT, hx, hy, hz, hq);
      const [dh, ph2] = headD(hq[0], hq[1], hq[2]);
      if (dh < d) pid = ph2;
      d = smin(d, dh, pid === EYE ? 0.004 : 0.06);
    }
    setPart(pid);
    return d;
  };

  const material = (h) => {
    let part = h.part;
    const q = [0, 0, 0], hq = [0, 0, 0];
    ap3(RrT, h.lx, h.ly, h.lz, q);
    ap3(RhT, q[0] - N[0], q[1] - N[1], q[2] - N[2], hq);
    if ((part === NECK || part === MANE) && hq[0] > -0.03 && hq[1] < 0.19 && hq[0] < 0.5) part = HEAD;   // the skull belongs to the head, not the neck
    h.spec = 0; h.rim = 1.2; h.wrap = 0.2;
    const pal = PAL[species];
    if (part === EYE) {
      const facing = clamp01(h.nx * h.vx + h.ny * h.vy + h.nz * h.vz);
      h.r = 0.05; h.g = 0.032; h.b = 0.025; h.spec = 0.4; h.shin = 110; h.wrap = 0.05; h.outlineMul = 0.0;
      if (facing > 0.955 && h.ny > 0.25) { h.r = 1; h.g = 1; h.b = 0.95; h.unlit = 1; }
      return;
    }
    if (part === NOSE && cow && hq[0] > 0.44 && abs(abs(hq[2]) - 0.038) < 0.016 && abs(hq[1] + 0.145) < 0.02) { h.r = 0.02; h.g = 0.015; h.b = 0.015; return; }
    if (part === NOSE) { const c = pal.nose; h.r = c[0]; h.g = c[1]; h.b = c[2]; h.spec = cow ? 0.7 : 0.4; h.shin = 24; h.wrap = 0.1; return; }
    if (part === HOOF) { const c = pal.hoof; h.r = c[0]; h.g = c[1]; h.b = c[2]; h.spec = 0.3; h.shin = 22; return; }
    if (part === HORN) { h.r = 0.86; h.g = 0.8; h.b = 0.66; h.spec = 0.3; return; }
    if (part === TAG) { h.r = 1; h.g = 0.85; h.b = 0.1; h.er = 0.12; h.eg = 0.1; h.spec = 0.3; return; }
    if (part === UDDER) { h.r = 0.62; h.g = 0.45; h.b = 0.43; h.spec = 0.1; return; }
    let r, g, b;
    const region = part === LEG ? "leg" : part === NECK || part === MANE ? "neck" : part === BODY || part === TAIL ? "body" : "head";
    if (zebra) {
      const sa = part === TUFT ? 1 : stripeField(region, q, hq, h.px);
      const w = pal.white, k = pal.black;
      if (part === MANE) { const m = stripeField("neck", [h.lx * 0.0 + q[0] * 1.6, q[1], 0], hq, h.px); r = mix(w[0], k[0], m); g = mix(w[1], k[1], m); b = mix(w[2], k[2], m); }
      else {
        let s = sa;
        if (part === HEAD && !cow && ((hq[0] - 0.13) ** 2 + (hq[1] - 0.035) ** 2) < 0.07 * 0.07) s = 1;   // the dark patch round the eye
        const belly = 1 - smoothstep(0.58, 0.8, q[1]);
        if (part === BODY) s *= 1 - belly;
        if (part === LEG) s *= 1 - smoothstep(0.2, 0.05, q[1]) * 0.8 + 0.0;   // thinner stripes near the hoof
        if (part === MUZZLE || part === NOSE) s = mix(sa, 1, smoothstep(0.1, 0.2, hq[0]));
        
        if (part === EAR) s = hq[1] > 0.2 ? 1 : (hq[0] > -0.06 ? 0 : 0.7);
        r = mix(w[0], k[0], s); g = mix(w[1], k[1], s); b = mix(w[2], k[2], s);
        if (part === MUZZLE && hq[0] > 0.14) { r = mix(r, 0.2, 0.7); g = mix(g, 0.17, 0.7); b = mix(b, 0.15, 0.7); }
      }
    } else if (cow) {
      const c = pal.coat;
      r = c[0]; g = c[1]; b = c[2];
      if (part === MUZZLE) { r = 0.17; g = 0.13; b = 0.13; }
      if (part === EAR && hq[0] > -0.12) { r = 0.3; g = 0.2; b = 0.2; }
      // painted stripes: a sweep from the rump forward; the front edge is wet and glossy
      const reg = (region === "head" || region === "neck") ? null : region === "leg" ? "leg" : "cowbody";
      if (reg && (paint > 0 || stripesOn > 0) && part !== TUFT) {
        const sweep = mix(-1.15, 0.95, paint);
        const edge = smoothstep(sweep + 0.45, sweep - 0.05, q[0]) * (reg === "cowbody" ? smoothstep(0.62, 0.5, q[0]) * smoothstep(-0.8, -0.6, q[0]) : 1);
        const full = stripesOn > 0 ? stripesOn : 0;
        const cover = max(edge, full * (reg === "cowbody" ? smoothstep(0.62, 0.5, q[0]) * smoothstep(-0.8, -0.6, q[0]) : 1));
        let s = stripeField(reg, q, hq, h.px, 0.3);
        const belly = 1 - smoothstep(0.5, 0.72, q[1]);
        s = (1 - s) * (reg === "cowbody" ? 1 - belly * 0.8 : 1);                  // white bands
        const pa = s * cover;
        const wet = paint > 0 && paint < 1 ? smoothstep(0.1, 0.0, abs(q[0] - sweep)) : 0;
        r = mix(r, pal.paint[0], pa); g = mix(g, pal.paint[1], pa); b = mix(b, pal.paint[2], pa);
        if (pa > 0.5) { h.spec = 0.5 + 0.4 * wet; h.shin = 30; }
        if (wet > 0.01 && s > 0.5) { h.er = 0.25 * wet; h.eg = 0.25 * wet; h.eb = 0.22 * wet; }
      }
      if (part === TUFT) { r = 0.05; g = 0.045; b = 0.05; }
      if (h.spec < 0.2) { h.spec = 0.22; h.shin = 26; }
    } else {
      // plain bay horse: chestnut coat, dark mane/tail/lower legs, a white star
      let c = pal.coat;
      const dk = pal.dark;
      r = c[0]; g = c[1]; b = c[2];
      if (part === MANE || part === TUFT || part === TAIL) { r = dk[0]; g = dk[1]; b = dk[2]; }
      if (part === LEG) { const m = smoothstep(0.55, 0.3, q[1]); r = mix(r, dk[0], m); g = mix(g, dk[1], m); b = mix(b, dk[2], m); }
      if (part === MUZZLE) { r = 0.18; g = 0.1; b = 0.07; }
      if (part === HEAD && hq[0] > 0.08 && hq[1] > 0 && abs(hq[2]) < 0.025) { r = pal.star[0]; g = pal.star[1]; b = pal.star[2]; }
      if (part === EAR) { r *= 0.85; g *= 0.85; b *= 0.85; }
      const belly = smoothstep(0.7, 0.55, q[1]);
      if (part === BODY) { r = mix(r, r * 0.8, belly); g = mix(g, g * 0.8, belly); b = mix(b, b * 0.8, belly); }
      if ((rug > 0 || stripesOn > 0) && (part === BODY || part === NECK || part === LEG) && (part !== NECK || q[0] < 0.62)) {
        const inside = smoothstep(-0.78, -0.72, q[0]) * smoothstep(0.62, 0.56, q[0]) * smoothstep(0.62, 0.7, q[1]);
        const cover = max(rug, stripesOn) * inside;
        if (cover > 0.01) {
          const s = stripeField("body", q, hq, h.px);
          const cl = mixCol([0.95, 0.92, 0.84], [0.06, 0.05, 0.05], s);
          // a pale trim on the cloth's edge
          const trim = max(smoothstep(0.05, 0.0, abs(q[0] + 0.74)), smoothstep(0.05, 0.0, abs(q[1] - 0.66)), smoothstep(0.05, 0.0, abs(q[0] - 0.58)), smoothstep(0.025, 0.0, abs(q[0] - 0.05)) * smoothstep(0.78, 0.7, q[1]));
          r = mix(r, mix(cl[0], 0.9, trim * 0.8), cover); g = mix(g, mix(cl[1], 0.85, trim * 0.8), cover); b = mix(b, mix(cl[2], 0.78, trim * 0.8), cover);
          h.spec = 0.05 * cover;
        }
      }
    }
    // coat grain
    const fn = noise3(h.x * 60, h.y * 60, h.z * 60, 5), fade = lodFade(1 / 60, h.px);
    if (fn > 0.72) { r = mix(r, r * 1.08, fade); g = mix(g, g * 1.07, fade); b = mix(b, b * 1.06, fade); }
    else if (fn < 0.26) { r = mix(r, r * 0.92, fade); g = mix(g, g * 0.92, fade); b = mix(b, b * 0.92, fade); }
    // mouth line
    if (part === MUZZLE || part === HEAD) {
      const my = cow ? -0.115 : -0.1;
      if (hq[0] > 0.18 && abs(hq[1] - my - 0.012 * (face.mood === "happy" ? (hq[0] - 0.25) * 8 : 0)) < 0.006 && abs(hq[2]) < (cow ? 0.07 : 0.05)) { r = 0.1; g = 0.06; b = 0.06; h.outlineMul = 0; }
    }
    h.r = r; h.g = g; h.b = b;
  };
  return sdfObject({ map, bound: [0.1, 0.85, 0, 1.95], origin: P.pos, scale: 1, material, id: species + (pose.id || "") });
}

const demoScene = (obj, cam) => ({ camera: cam, light: { dir: [0.5, 0.8, 0.5] }, sky: () => [0.75, 0.84, 0.9], objects: [obj] });
export const meta = [
  { name: "sdfHoofed.hoofed", tags: ["3d", "sdf", "animal", "rig", "character", "face", "zebra", "horse", "cow", "stripes"],
    params: { species: "zebra|horse|cow", walk: "gait cycles", stride: "0-1", head: "{yaw,pitch,tilt,lift}", face: "{mood,blink,look}", ears: "{l,r}", tail: "{swing,phase}", paint: "cow stripes 0-1", rug: "horse coat 0-1" },
    demo: { w: 120, h: 120, draw: (g, t) => { render3d(g.fb, demoScene(hoofed({ species: "zebra", walk: t, stride: 1 }), { pos: [2.6, 1.5, 3.0], target: [0.3, 0.9, 0], fov: 38 })); } } },
];
