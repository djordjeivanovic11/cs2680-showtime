// A rigged 3D reindeer (Rangifer tarandus) with a real face for the SDF renderer (kit/sdf.js), 2026-11-13 (Why Arcade "reindeer-eyes").
// Reference-led (2026-11-14, owner's physical-consistency gate; Wikimedia Commons head-on, 3/4 and side photos): a stocky deer with a
// thick neck and a pale throat mane hanging under it, a long deep head with a blunt hairy muzzle (a tiny pale nose pad, two small
// nostrils), small leaf ears standing out at the skull beside the antler bases, eyes lateral and sunk in dark sockets, antlers that
// sweep back then forward in curved beams with a short palmate brow shovel, bez and rear tines (a little asymmetric), thick legs with
// wide dark hooves, a stub tail.
// Eyes are geometry (they read head-on and from the side), with lids, and an `eyeshine`: the glow of the eye's mirror layer
// (the tapetum) as an emissive colour that the scene sets from a wavelength (see `shineColor`), plus `shineK` (0 off .. 1 full).
// `winter` 0-1 blends the coat from summer brown to pale winter grey-cream. Pure function of its pose: no clocks, no randomness.
//
// Reindeer space: +x forward (nose), +y up, +z the animal's left. About 1.9 long (nose to rump), 1.1 at the shoulder,
// hooves on y = 0 (metres).
// pose = {
//   pos [x,y,z], yaw, pitch, roll       root transform (radians)
//   walk (cycles), stride 0-1           gait phase and amplitude
//   head: { yaw, pitch, tilt, lift }    relative to the body (radians; lift raises/lowers the head pivot in metres)
//   face: { mood, blink 0-1, look:[x,y] }  moods: calm | wide | sleepy | alert
//   winter 0-1, antlers 0-1 (size), shine [r,g,b], shineK 0-1, id
// }
import { sdfObject, sdEllipsoid, sdCapsule, sdRoundCone, sdSphere, smin, setPart, clamp01, mix, mixCol, smoothstep, noise3, lodFade, render3d } from "./sdf.js";
import { rotY, rotZ, rotX, mul3, tr3, ap3 } from "./sdf-assets.js";

const { abs, max, min, sin, cos, PI } = Math;

const BODY = 0, HEAD = 1, EAR = 2, NOSE = 3, EYE = 4, LEG = 5, HOOF = 6, MANE = 7, ANTLER = 8, TAIL = 9, MUZZLE = 10;

const SUMMER = { base: [0.42, 0.3, 0.2], back: [0.3, 0.21, 0.14], belly: [0.74, 0.66, 0.54], face: [0.56, 0.44, 0.33], mane: [0.8, 0.74, 0.62], leg: [0.34, 0.24, 0.16] };
const WINTER = { base: [0.7, 0.54, 0.38], back: [0.5, 0.36, 0.26], belly: [0.92, 0.9, 0.85], face: [0.68, 0.62, 0.56], mane: [0.95, 0.94, 0.9], leg: [0.46, 0.39, 0.32] };

/** The reflected colour for a peak wavelength (nm) as a 0-1 emissive colour: 541 reads golden, 444 deep blue. */
export function shineColor(nm) {
  const u = clamp01((541 - nm) / (541 - 444));       // 0 gold .. 1 blue
  const gold = [1.0, 0.72, 0.18], blue = [0.22, 0.45, 1.0];
  const c = mixCol(gold, blue, smoothstep(0.0, 1.0, u));
  return c;
}

// antler polylines in head space (right side, z > 0 is mirrored with abs(z)): [x, y, z, r]. The main beam rises behind the eyes, sweeps
// back and out, then curves forward over the head; tines branch off it.
const BEAM = [[-0.035, 0.09, 0.045, 0.034], [-0.07, 0.15, 0.09, 0.032], [-0.13, 0.24, 0.16, 0.03], [-0.18, 0.34, 0.23, 0.028], [-0.18, 0.45, 0.29, 0.026], [-0.1, 0.55, 0.33, 0.024], [0.02, 0.62, 0.34, 0.019], [0.14, 0.67, 0.32, 0.011], [0.22, 0.7, 0.29, 0.005]];
const BROW = [[0.0, 0.1, 0.06, 0.022], [0.07, 0.15, 0.062, 0.02], [0.12, 0.19, 0.06, 0.017]];
const BEZ = [[-0.13, 0.24, 0.16, 0.02], [-0.06, 0.28, 0.17, 0.017], [0.02, 0.31, 0.16, 0.013], [0.08, 0.32, 0.15, 0.008]];
const BACK1 = [[-0.18, 0.45, 0.29, 0.016], [-0.28, 0.52, 0.31, 0.012], [-0.36, 0.6, 0.32, 0.007]];
const TOP = [[0.02, 0.62, 0.34, 0.016], [0.03, 0.74, 0.36, 0.012], [0.05, 0.82, 0.36, 0.007]];
const TOP2 = [[0.14, 0.67, 0.32, 0.013], [0.19, 0.77, 0.31, 0.01], [0.22, 0.84, 0.29, 0.006]];
const SIDE1 = [[-0.18, 0.34, 0.23, 0.016], [-0.16, 0.4, 0.34, 0.012], [-0.13, 0.44, 0.42, 0.007]];
const TINES = [BEAM, BROW, BEZ, BACK1, TOP, TOP2, SIDE1];
// the ear: a small leaf standing out sideways at the skull, below and outside the antler base (head space)
const EAR_BASE = [-0.06, 0.07, 0.085], EAR_LEN = 0.1, EAR_W = 0.032, EAR_T = 0.011;
const EAR_U = (() => { const v = [-0.5, 0.52, 0.69], n = Math.hypot(...v); return v.map((c) => c / n); })();
const EAR_T3 = (() => { const v = [-EAR_U[2], 0, EAR_U[0]], n = Math.hypot(...v); return v.map((c) => c / n); })();
const EAR_B3 = [EAR_T3[1] * EAR_U[2] - EAR_T3[2] * EAR_U[1], EAR_T3[2] * EAR_U[0] - EAR_T3[0] * EAR_U[2], EAR_T3[0] * EAR_U[1] - EAR_T3[1] * EAR_U[0]];
const EAR_C = EAR_BASE.map((c, i) => c + EAR_U[i] * EAR_LEN * 0.92);
/** Signed distance to the ear leaf (an oriented flat ellipsoid), head space, z >= 0. */
function earD(x, y, z) {
  const dx = x - EAR_C[0], dy = y - EAR_C[1], dz = z - EAR_C[2];
  const u = dx * EAR_U[0] + dy * EAR_U[1] + dz * EAR_U[2], t = dx * EAR_T3[0] + dy * EAR_T3[1] + dz * EAR_T3[2], b = dx * EAR_B3[0] + dy * EAR_B3[1] + dz * EAR_B3[2];
  return sdEllipsoid(u, b, t, EAR_LEN, EAR_W, EAR_T);
}
const EYE_C = [0.115, -0.018, 0.078], EYE_R = 0.027;

export function reindeer(pose = {}) {
  const P = { pos: [0, 0, 0], yaw: 0, pitch: 0, roll: 0, walk: 0, stride: 0, winter: 0, antlers: 1, shine: [1, 0.72, 0.18], shineK: 1, ...pose };
  const head = { yaw: 0, pitch: 0, tilt: 0, lift: 0, ...pose.head };
  const face = { mood: "calm", blink: 0, look: [0, 0], ...pose.face };
  const W = clamp01(P.winter);
  const coat = {}; for (const k of Object.keys(SUMMER)) coat[k] = mixCol(SUMMER[k], WINTER[k], W);
  const TAU = PI * 2, ph = P.walk * TAU, st = P.stride;
  const bob = abs(sin(ph)) * 0.02 * st;
  const Rroot = mul3(rotY(P.yaw), mul3(rotZ(P.pitch), rotX(P.roll + sin(ph) * 0.02 * st)));
  const RrT = tr3(Rroot);
  const N = [1.0, 1.1 + bob + head.lift, 0];            // head pivot (the poll, behind the eyes)
  const Rh = mul3(rotY(head.yaw), mul3(rotZ(head.pitch), rotX(head.tilt)));
  const RhT = tr3(Rh);
  const HS = 1.18;                                       // the head is built at 1/HS and scaled up: a real reindeer's head is large against its body
  const headq = (q, o) => { ap3(RhT, q[0] - N[0], q[1] - N[1], q[2] - N[2], o); o[0] /= HS; o[1] /= HS; o[2] /= HS; };
  const mood = face.mood, blink = clamp01(face.blink);
  let lid = 1;
  if (mood === "sleepy") lid = 0.45; else if (mood === "wide") lid = 1.2; else if (mood === "alert") lid = 1.05;
  lid = mix(lid, 0.06, blink);
  const eyeR = EYE_R;
  const LEGS = [[0.46, 1, 0], [0.46, -1, 0.5], [-0.46, 1, 0.5], [-0.46, -1, 0]];
  const legSeg = LEGS.map(([hx, s, po]) => {
    const a = ph + po * TAU;
    const swing = sin(a) * 0.14 * st, lift = max(0, cos(a)) * 0.1 * st;
    const hip = [hx, 0.8 + bob, s * 0.17];
    const knee = [hx + swing * 0.5 + (hx > 0 ? 0.03 : -0.13), 0.48 + lift * 0.5 + bob * 0.3, s * 0.17];
    const foot = [hx + swing, 0.045 + lift, s * 0.17];
    return { hip, knee, foot };
  });
  const aS = P.antlers, aT = 1.25;

  const headD = (x, y, z, wantAntler) => {
    const az = abs(z), zs = z >= 0 ? 1 : -1;
    // skull and a long, deep, blunt muzzle
    let d = sdEllipsoid(x - 0.02, y, z, 0.15, 0.125, 0.092), pid = HEAD;
    const mz = sdRoundCone(x, y, z * 1.12, 0.05, -0.005, 0, 0.4, -0.08, 0, 0.094, 0.07);
    if (mz < d) pid = MUZZLE;
    d = smin(d, mz, 0.05);
    // the hairy lip and the small pale nose pad at the front of the muzzle
    const nd = sdEllipsoid(x - 0.43, y + 0.078, z, 0.038, 0.046, 0.06);
    if (nd < d + 0.006) pid = MUZZLE;
    d = smin(d, nd, 0.02);
    // jaw and chin
    d = smin(d, sdEllipsoid(x - 0.23, y + 0.115, z, 0.15, 0.058, 0.066), 0.04);
    // cheeks
    d = smin(d, sdSphere(x - 0.04, y + 0.02, az - 0.05, 0.07), 0.05);
    // ears: small leaves at the skull beside and below the antler bases
    {
      const e = earD(x, y, az);
      if (e < d) pid = EAR;
      d = smin(d, e, 0.012);
    }
    // eyes: lateral, sunk into the skull (they bulge only a little); the brow ridge overhangs
    {
      const e = sdEllipsoid(x - EYE_C[0], y - EYE_C[1], az - EYE_C[2], eyeR * 0.95, eyeR * lid, eyeR);
      if (e < d + 0.003) { pid = EYE; }
      d = e < d ? e : smin(d, e, 0.006);
      const br = sdCapsule(x, y, az, 0.05, 0.035, 0.078, 0.165, 0.03, 0.095, 0.016);
      d = smin(d, br, 0.02);
    }
    void zs;
    if (wantAntler && aS > 0.01) {
      // a little asymmetry: the right antler is a touch lower and narrower
      const k = z >= 0 ? 1 : 0.94;
      const q = [x / aS, y / (aS * k), az / (aS * (z >= 0 ? 1 : 0.97))];
      let da = 1e9;
      for (const T of TINES) {
        for (let i = 0; i < T.length - 1; i++) {
          const A = T[i], Bp = T[i + 1];
          // tapered: each segment runs from its start radius to the next point's, so tines end in points, not sawn-off stubs
          const last = i === T.length - 2;
          da = min(da, sdRoundCone(q[0], q[1], q[2], A[0], A[1], A[2], Bp[0], Bp[1], Bp[2], max(A[3] * aT, 0.008), max(Bp[3] * aT * (last ? 0.45 : 1), 0.0035)));
        }
      }
      // the brow tine's palmate shovel: a flat plate tilted forward over the face, with two short prongs (BROW's end)
      {
        const bx = q[0] - 0.14, by = q[1] - 0.205, bz = q[2] - 0.06, c = cos(0.55), sn = sin(0.55);
        const px = bx * c + by * sn, py = -bx * sn + by * c;
        da = min(da, sdEllipsoid(px, py, bz, 0.016, 0.062, 0.017));
      }
      da *= aS;
      if (da < d) pid = ANTLER;
      d = smin(d, da, 0.03);
    }
    return [d, pid];
  };

  const map = (x, y, z) => {
    const q = [0, 0, 0], hq = [0, 0, 0];
    ap3(RrT, x, y, z, q);
    const qx = q[0], qy = q[1], qz = q[2];
    let d = sdEllipsoid(qx, qy - 0.86 - bob, qz, 0.72, 0.34, 0.25);
    let pid = BODY;
    d = smin(d, sdSphere(qx - 0.45, qy - 0.8 - bob, qz, 0.29), 0.15);       // deep chest
    d = smin(d, sdEllipsoid(qx - 0.28, qy - 1.12 - bob, qz, 0.24, 0.13, 0.18), 0.12);   // shoulder hump
    d = smin(d, sdSphere(qx + 0.5, qy - 0.86 - bob, qz, 0.3), 0.15);        // rump
    // neck with its shaggy mane
    const nk = sdRoundCone(qx, qy, qz, 0.5, 0.98 + bob, 0, N[0] - 0.02, N[1] - 0.05, 0, 0.24, 0.125);
    d = smin(d, nk, 0.12);
    // the pale throat mane: shaggy hair hanging under the neck from the throat to the chest
    const bib = smin(sdEllipsoid(qx - 0.84, qy - 0.9 - bob, qz, 0.2, 0.3, 0.13), sdEllipsoid(qx - 0.78, qy - 0.66 - bob, qz, 0.15, 0.1, 0.1), 0.06);
    d = smin(d, bib, 0.09);
    // legs, hooves
    let dl = 1e9, pl = LEG;
    for (const L of legSeg) {
      const up = sdCapsule(qx, qy, qz, L.hip[0], L.hip[1], L.hip[2], L.knee[0], L.knee[1], L.knee[2], 0.1);
      const lo = sdCapsule(qx, qy, qz, L.knee[0], L.knee[1], L.knee[2], L.foot[0], L.foot[1] + 0.07, L.foot[2], 0.066);
      const hf = sdEllipsoid(qx - L.foot[0] - 0.025, qy - L.foot[1], qz - L.foot[2], 0.115, 0.055, 0.085);
      const l = smin(smin(up, lo, 0.05), hf, 0.025);
      if (l < dl) { dl = l; pl = hf < min(up, lo) ? HOOF : LEG; }
    }
    if (dl < d) pid = pl === HOOF ? HOOF : (qy > 0.62 ? BODY : LEG);
    d = smin(d, dl, 0.06);
    // tail
    const tl = sdEllipsoid(qx + 0.84, qy - 1.0 - bob, qz, 0.07, 0.11, 0.05);
    if (tl < d) pid = BODY;
    d = smin(d, tl, 0.04);
    // head
    const hx = qx - N[0], hy = qy - N[1], hz = qz - N[2];
    if (hx * hx + hy * hy + hz * hz < 1.3 * 1.3 || d > 0.2) {
      ap3(RhT, hx, hy, hz, hq);
      hq[0] /= HS; hq[1] /= HS; hq[2] /= HS;
      const near = hq[0] * hq[0] + hq[1] * hq[1] + hq[2] * hq[2] < 0.5 * 0.5;
      const far = hq[0] * hq[0] + hq[1] * hq[1] + hq[2] * hq[2] < 1.2 * 1.2;
      if (near || far) {
        const [dh0, ph2] = headD(hq[0], hq[1], hq[2], far);
        const dh = dh0 * HS;
        if (dh < d) pid = ph2;
        d = smin(d, dh, pid === EYE || pid === ANTLER ? 0.004 : 0.06);
      }
    }
    setPart(pid);
    return d;
  };

  const material = (h) => {
    const part = h.part, q = [0, 0, 0], hq = [0, 0, 0];
    ap3(RrT, h.lx, h.ly, h.lz, q);
    h.spec = 0; h.rim = 1.2; h.wrap = 0.2;
    let r, g, b;
    if (part === EYE) {
      // a dark glossy eye in a dark socket; the eyeshine is one soft round glow (the same shape in both eyes), drawn by the film from
      // `reindeerEyeFacing`, plus a gentle emissive here that follows the surface facing the viewer (no pupil patch, no glyph)
      const fx = h.nx * h.vx + h.ny * h.vy + h.nz * h.vz;
      const facing = clamp01(fx);
      r = 0.05; g = 0.035; b = 0.03;
      h.spec = 1; h.shin = 60; h.wrap = 0;
      const gl = P.shineK * smoothstep(0.15, 0.6, facing) * (lid > 0.3 ? 1 : 0) * 0.85;
      if (gl > 0.01) {
        const c = P.shine;
        h.r = mix(r, c[0], gl); h.g = mix(g, c[1], gl); h.b = mix(b, c[2], gl);
        h.unlit = gl > 0.5 ? 1 : 0; h.er = c[0] * gl * 0.8; h.eg = c[1] * gl * 0.8; h.eb = c[2] * gl * 0.8;
      } else {
        h.r = r; h.g = g; h.b = b;
        if (facing > 0.8 && h.ny > 0.1) { h.r = 1; h.g = 1; h.b = 0.95; h.unlit = 1; }
      }
      return;
    }
    if (part === HOOF) { h.r = 0.1; h.g = 0.08; h.b = 0.07; h.spec = 0.3; h.shin = 22; return; }
    if (part === ANTLER) {
      const velvet = 1 - W * 0.9;
      const n = noise3(h.x * 40, h.y * 40, h.z * 40, 5);
      r = mix(0.78, 0.5, velvet) * (0.94 + 0.1 * n); g = mix(0.68, 0.4, velvet) * (0.94 + 0.1 * n); b = mix(0.52, 0.3, velvet) * (0.94 + 0.1 * n);
      h.r = r; h.g = g; h.b = b; h.spec = 0.1; return;
    }
    const up = q[1];
    if (part === BODY || part === LEG || part === TAIL) {
      const back = smoothstep(0.95, 1.18, up), belly = 1 - smoothstep(0.55, 0.85, up);
      const c0 = part === LEG ? coat.leg : coat.base;
      r = mix(c0[0], coat.back[0], back); g = mix(c0[1], coat.back[1], back); b = mix(c0[2], coat.back[2], back);
      r = mix(r, coat.belly[0], belly * 0.8); g = mix(g, coat.belly[1], belly * 0.8); b = mix(b, coat.belly[2], belly * 0.8);
      const mane = smoothstep(0.62, 0.78, q[0]) * smoothstep(1.02, 0.9, up) * (part === BODY ? 1 : 0);
      r = mix(r, coat.mane[0], mane); g = mix(g, coat.mane[1], mane); b = mix(b, coat.mane[2], mane);
      const rump = smoothstep(-0.35, -0.65, q[0]) * smoothstep(0.7, 0.9, up);
      r = mix(r, coat.belly[0], rump * 0.7); g = mix(g, coat.belly[1], rump * 0.7); b = mix(b, coat.belly[2], rump * 0.7);
      if (part === TAIL) { r = coat.belly[0]; g = coat.belly[1]; b = coat.belly[2]; }
    } else if (part === MANE) {
      // pale only underneath: the throat mane hangs below the neck line, the top of the neck keeps the body coat
      const axisY = 0.98 + 0.1 * clamp01((q[0] - 0.5) / 0.5);
      const under = smoothstep(-0.02, -0.1, q[1] - axisY);
      const topc = coat.back, sideC = coat.base;
      const mk = smoothstep(0.55, 0.95, q[0]);
      const nr = mix(topc[0], sideC[0], 0.5), ng = mix(topc[1], sideC[1], 0.5), nb = mix(topc[2], sideC[2], 0.5);
      r = mix(mix(nr, coat.face[0], mk), coat.mane[0], under); g = mix(mix(ng, coat.face[1], mk), coat.mane[1], under); b = mix(mix(nb, coat.face[2], mk), coat.mane[2], under);
    } else if (part === EAR) {
      // dark outside, paler fringe of hair inside
      headq(q, hq);
      const f = (hq[0] - EAR_C[0]) * EAR_T3[0] + (hq[1] - EAR_C[1]) * EAR_T3[1] + (abs(hq[2]) - EAR_C[2]) * EAR_T3[2];
      const inner = f > 0.004;
      r = inner ? 0.8 : coat.face[0] * 0.8; g = inner ? 0.62 : coat.face[1] * 0.8; b = inner ? 0.52 : coat.face[2] * 0.8;
    } else {
      headq(q, hq);
      r = coat.face[0]; g = coat.face[1]; b = coat.face[2];
      // a small bare pad and two small nostril slits at the front of the muzzle (same part as the muzzle: no seam)
      { const az2 = Math.abs(hq[2]); if (hq[0] > 0.455 && hq[1] > -0.11 && hq[1] < -0.055 && az2 < 0.03) { r = mix(r, 0.4, 0.55); g = mix(g, 0.33, 0.55); b = mix(b, 0.32, 0.55); } if (hq[0] > 0.455 && Math.abs(hq[1] + 0.075) < 0.006 && az2 > 0.012 && az2 < 0.026) { r = 0.2; g = 0.14; b = 0.13; h.outlineMul = 0; } }
      // dark orbit around each (sunk) eye and a dark forehead; paler muzzle and cheeks, a darker stripe down the nose bridge
      { const ex = hq[0] - EYE_C[0], ey = hq[1] - EYE_C[1], ez = abs(hq[2]) - EYE_C[2], er = Math.sqrt(ex * ex + ey * ey * 1.6 + ez * ez); const k = 1 - smoothstep(0.028, 0.055, er); r = mix(r, 0.14, k * 0.6); g = mix(g, 0.1, k * 0.6); b = mix(b, 0.09, k * 0.6); h.wrap = 0.55; h.rim = 0.7; h.ao = 0.92; }
      const muzzle = smoothstep(0.2, 0.4, hq[0]);
      r = mix(r, coat.belly[0], muzzle * 0.5); g = mix(g, coat.belly[1], muzzle * 0.48); b = mix(b, coat.belly[2], muzzle * 0.44);
      const cheek = smoothstep(-0.02, -0.09, hq[1]) * smoothstep(0.35, 0.05, hq[0]) * 0.45; r = mix(r, coat.mane[0], cheek); g = mix(g, coat.mane[1], cheek); b = mix(b, coat.mane[2], cheek);
      if (hq[1] > -0.02 && abs(hq[2]) < 0.05 && hq[0] > 0.0 && hq[0] < 0.46) { r *= 0.88; g *= 0.88; b *= 0.88; }
    }
    // fur grain
    const fn = noise3(h.x * 70, h.y * 70, h.z * 70, 5), fade = lodFade(1 / 70, h.px);
    if (fn > 0.72) { r = mix(r, r * 1.08, fade); g = mix(g, g * 1.07, fade); b = mix(b, b * 1.06, fade); }
    else if (fn < 0.26) { r = mix(r, r * 0.9, fade); g = mix(g, g * 0.9, fade); b = mix(b, b * 0.9, fade); }
    h.r = r; h.g = g; h.b = b;
  };
  return sdfObject({ map, bound: [0.55, 1.1, 0, 1.95], origin: P.pos, scale: 1, material, id: "reindeer" + (pose.id || "") });
}

function headFrame(pose) {
  const head = { yaw: 0, pitch: 0, tilt: 0, lift: 0, ...pose.head };
  const pos = pose.pos || [0, 0, 0];
  const ph = (pose.walk || 0) * PI * 2, st = pose.stride || 0;
  const bob = abs(sin(ph)) * 0.02 * st;
  const N = [1.0, 1.1 + bob + head.lift, 0];
  const Rh = mul3(rotY(head.yaw), mul3(rotZ(head.pitch), rotX(head.tilt)));
  const R = mul3(rotY(pose.yaw || 0), mul3(rotZ(pose.pitch || 0), rotX(pose.roll || 0)));
  const toWorld = (l, point = true) => {
    const hv = [Rh[0] * l[0] + Rh[1] * l[1] + Rh[2] * l[2], Rh[3] * l[0] + Rh[4] * l[1] + Rh[5] * l[2], Rh[6] * l[0] + Rh[7] * l[1] + Rh[8] * l[2]];
    const v = point ? [N[0] + hv[0], N[1] + hv[1], N[2] + hv[2]] : hv;
    const w = [R[0] * v[0] + R[1] * v[1] + R[2] * v[2], R[3] * v[0] + R[4] * v[1] + R[5] * v[2], R[6] * v[0] + R[7] * v[1] + R[8] * v[2]];
    return point ? [pos[0] + w[0], pos[1] + w[1], pos[2] + w[2]] : w;
  };
  return { toWorld };
}
const HS0 = 1.18;
const EYE_SURF = [EYE_C[0] + 0.012, EYE_C[1], EYE_C[2] + 0.024];

/** The world point of the eye (left = +1, right = -1) for a pose, for glow flares and leader lines. */
export function reindeerEye(pose = {}, side = 1) {
  return headFrame(pose).toWorld([EYE_SURF[0] * HS0, EYE_SURF[1] * HS0, EYE_SURF[2] * side * HS0]);
}

/** How much the eye (left = +1, right = -1) faces a camera at `camPos` (0 hidden behind the skull .. 1 square on): the eye looks out
 *  to the side and a little forward, so from the side only the near eye shows. Use it to fade a flare per eye. */
export function reindeerEyeFacing(pose = {}, side = 1, camPos = [0, 0, 0]) {
  const f = headFrame(pose), p = f.toWorld([EYE_SURF[0] * HS0, EYE_SURF[1] * HS0, EYE_SURF[2] * side * HS0]);
  const n = f.toWorld([0.45, 0.1, 0.89 * side], false);
  const v = [camPos[0] - p[0], camPos[1] - p[1], camPos[2] - p[2]], L = Math.hypot(...v) || 1;
  return (n[0] * v[0] + n[1] * v[1] + n[2] * v[2]) / L / Math.hypot(...n);
}

const demoScene = (obj, cam) => ({ camera: cam, light: { dir: [0.5, 0.8, 0.5] }, sky: () => [0.75, 0.84, 0.9], objects: [obj] });
export const meta = [
  {
    name: "sdfReindeer.reindeer", tags: ["3d", "sdf", "animal", "rig", "character", "face", "deer", "winter", "antlers", "eyeshine"],
    params: { walk: "gait cycles", stride: "0-1", head: "{yaw,pitch,tilt,lift}", face: "{mood,blink,look}", winter: "0-1 coat", antlers: "size 0-1", shine: "[r,g,b]", shineK: "0-1" },
    demo: { w: 120, h: 120, draw: (g, t) => { render3d(g.fb, demoScene(reindeer({ walk: t, stride: 1, winter: 0.5, shine: shineColor(444) }), { pos: [2.2, 1.3, 2.4], target: [0.3, 0.9, 0], fov: 38 })); } },
  },
];
