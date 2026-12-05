// A rigged 3D giant panda with a real face for the SDF renderer (kit/sdf.js), 2026-11-13 (Why Arcade "panda-energy").
// Chunky bear body, a big round head (chibi proportions so the face reads at 30 px), round black ears, black eye patches that
// slope down and out, small glossy eyes with catchlights inside the patches, a white muzzle with a black nose and a mouth that
// smiles, frowns, opens and chews, black legs and the black shoulder band. Three postures blend: standing on four legs (with a
// gait), sitting upright with the hind legs out in front (the classic eating pose), and lying flat on its back. The front paws
// can hold something to the mouth (`hold`). Optional x-ray mode (`xray` 0-1): a pale glowing shell for anatomy shots (the scene
// draws what is inside).
// Pure function of its pose: no clocks, no randomness (integer hashes only).
//
// Panda space: +x forward (the nose when standing), +y up, +z the panda's left. About 1.5 long, 0.75 tall at the shoulder,
// feet on y = 0 (units: metres for an adult; the head is drawn about 1.5x life size).
// pose = {
//   pos [x,y,z], yaw                      root transform (radians about y)
//   sit, lie, recline 0-1                 posture weights (stand = 1 - the rest): sit upright, lie flat on the back, lean back
//                                         against a bank with the hind legs out in front; blend for the flop and the sit-up
//   walk (cycles), stride 0-1             gait (standing only)
//   hold 0-1                              front paws come to the mouth (holding a stalk)
//   arms: { l: [x,y,z], r: [x,y,z] }      optional paw targets in panda space (override hold)
//   legs: { l: [x,y,z], r: [x,y,z] }      optional hind-foot targets in panda space
//   pitch, roll                           lean back about the hip (pitch > 0 raises the head end) and roll about the spine
//   head: { yaw, pitch, tilt }            relative to the posture's head direction (radians)
//   chew (phase, cycles)                  the jaw opens and closes once a cycle (use a value that grows with time)
//   face: { mood, blink 0-1, look:[x,y], mouth 0-1 }
//         moods: neutral | happy | sleepy | puzzled | smug | wide | content
//   coat: { white, black, nose, eye, inner }
//   xray 0-1, xrayColor [r,g,b], xrayHead (default true; false keeps the face, ears and eyes in colour)
//   saddle: "shoulder"                     opt-in (2026-11-14): the black band sits over the shoulders and runs down into the
//                                         front legs, as on the real animal; default (unset) keeps the older mid-torso band
// }
// pandaHead(pose) -> world position of the head centre and pandaMouth(pose) -> world position of the mouth (for props).
import { sdfObject, sdSphere, sdEllipsoid, sdCapsule, sdRoundCone, smin, setPart, clamp01, mix, smoothstep, noise3, lodFade, render3d } from "./sdf.js";
import { rotY, rotZ, rotX, mul3, tr3, ap3 } from "./sdf-assets.js";

const { sqrt, abs, max, min, sin, cos, PI } = Math;
const TAU = PI * 2;

export const PANDA_COATS = {
  // warm cream and charcoal (never pure white or black, so the house grade keeps detail in both)
  giant: { white: [0.93, 0.9, 0.83], black: [0.15, 0.135, 0.14], nose: [0.1, 0.085, 0.09], eye: [0.2, 0.12, 0.08], inner: [0.33, 0.27, 0.27] },
  // a slightly browner, dustier coat for a second panda
  dusty: { white: [0.86, 0.81, 0.72], black: [0.21, 0.17, 0.15], nose: [0.12, 0.09, 0.08], eye: [0.22, 0.13, 0.08], inner: [0.36, 0.28, 0.27] },
};

const BODY = 0, HEAD = 1, EAR = 2, NOSE = 3, EYE = 4, ARM = 5, LEG = 6, MUZZLE = 7, TAIL = 8;

// posture tables: [hip, chest, head centre, head pitch (rad about z), shoulders y/x, hipJ, front paw rest, hind foot rest]
const P_STAND = { hip: [-0.42, 0.53, 0], chest: [0.26, 0.6, 0], head: [0.66, 0.74, 0], hpitch: -0.05,
  sh: [0.28, 0.5, 0.21], hj: [-0.42, 0.46, 0.21], paw: [0.32, 0.06, 0.23], foot: [-0.46, 0.06, 0.23], paw2: [0.62, 0.62, 0.1], rb: [0.36, 0.38] };
const P_SIT = { hip: [-0.12, 0.38, 0], chest: [-0.04, 0.86, 0], head: [0.05, 1.27, 0], hpitch: 0.0,
  sh: [0.06, 0.92, 0.27], hj: [0.0, 0.32, 0.25], paw: [0.3, 0.58, 0.24], foot: [0.5, 0.13, 0.33], paw2: [0.36, 0.92, 0.15], rb: [0.4, 0.33] };
const P_LIE = { hip: [-0.44, 0.35, 0], chest: [0.22, 0.38, 0], head: [0.6, 0.46, 0], hpitch: 1.12,
  sh: [0.24, 0.44, 0.27], hj: [-0.44, 0.42, 0.24], paw: [0.12, 0.72, 0.33], foot: [-0.58, 0.8, 0.3], paw2: [0.47, 0.74, 0.16], rb: [0.37, 0.36] };

// leaning back against a bank or a trunk, belly up, hind legs out in front: the lounging, eating pose
const P_RECLINE = { hip: [0.0, 0.34, 0], chest: [-0.32, 0.74, 0], head: [-0.3, 1.1, 0], hpitch: 0.32,
  sh: [-0.22, 0.82, 0.27], hj: [0.04, 0.32, 0.25], paw: [0.08, 0.6, 0.25], foot: [0.6, 0.3, 0.33], paw2: [0.02, 0.92, 0.15], rb: [0.4, 0.34] };
const POSTURES = [P_STAND, P_SIT, P_LIE, P_RECLINE];
const lerp = (a, b, u) => a + (b - a) * u;
const add3 = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
function blend3(k, ws, side = 1) {
  // weighted joint from the three postures; side mirrors z
  const o = [0, 0, 0];
  const T = POSTURES;
  for (let i = 0; i < 4; i++) { const v = T[i][k]; o[0] += v[0] * ws[i]; o[1] += v[1] * ws[i]; o[2] += v[2] * ws[i] * side; }
  return o;
}

/** The skeleton in panda space (before the root transform). */
function skeleton(P) {
  const sit = clamp01(P.sit || 0), lie = clamp01(P.lie || 0), rec = clamp01(P.recline || 0);
  const st = max(0, 1 - sit - lie - rec);
  const tot = st + sit + lie + rec || 1;
  const ws = [st / tot, sit / tot, lie / tot, rec / tot];
  const wsum = (k, j) => POSTURES.reduce((a, T, i) => a + (j == null ? T[k] : T[k][j]) * ws[i], 0);
  const hip = blend3("hip", ws), chest = blend3("chest", ws);
  let head = blend3("head", ws);
  const hpitch = wsum("hpitch"), ra = wsum("rb", 0), rb = wsum("rb", 1);
  // gait (standing only)
  const ph = (P.walk || 0) * TAU, stw = (P.stride || 0) * ws[0];
  const bob = abs(sin(ph)) * 0.02 * stw;
  hip[1] += bob; chest[1] += bob; head[1] += bob;
  const hold = clamp01(P.hold || 0);
  const limbs = [];
  for (const s of [1, -1]) {
    const k = s > 0 ? "l" : "r";
    // front leg / arm
    const sh = blend3("sh", ws, s); sh[1] += bob;
    let paw = blend3("paw", ws, s);
    const paw2 = blend3("paw2", ws, s);
    paw = [lerp(paw[0], paw2[0], hold), lerp(paw[1], paw2[1], hold), lerp(paw[2], paw2[2], hold)];
    if (stw > 0) { const a = ph + (s > 0 ? 0 : PI); paw[0] += sin(a) * 0.1 * stw; paw[1] += max(0, cos(a)) * 0.06 * stw; }
    if (P.arms && P.arms[k]) paw = P.arms[k];
    limbs.push({ a: sh, b: paw, r0: 0.13, r1: 0.1, part: ARM, paw: true });
    // hind leg
    const hj = blend3("hj", ws, s); hj[1] += bob;
    let foot = blend3("foot", ws, s);
    if (stw > 0) { const a = ph + (s > 0 ? PI : 0); foot[0] += sin(a) * 0.1 * stw; foot[1] += max(0, cos(a)) * 0.06 * stw; }
    if (P.legs && P.legs[k]) foot = P.legs[k];
    limbs.push({ a: hj, b: foot, r0: 0.16, r1: 0.11, part: LEG, paw: false });
  }
  return { hip, chest, head, hpitch, ra, rb, limbs, ws };
}

// the root: yaw about y, then pitch about z and roll about x, both around the pivot (the hip on the ground), so a panda lying on
// its back can lean back against a bank (pitch > 0 raises the head end) and roll over on its spine
const PIVOT = [-0.44, 0.05, 0];
function rootOf(P) {
  return mul3(rotY(P.yaw || 0), mul3(rotZ(P.pitch || 0), rotX(P.roll || 0)));
}
function toWorld(P, R, l) {
  const o = [0, 0, 0], p = P.pos || [0, 0, 0];
  ap3(R, l[0] - PIVOT[0], l[1] - PIVOT[1], l[2] - PIVOT[2], o);
  return [o[0] + PIVOT[0] + p[0], o[1] + PIVOT[1] + p[1], o[2] + PIVOT[2] + p[2]];
}

/** World position of the head centre. */
export function pandaHead(pose = {}) {
  const S = skeleton(pose);
  return toWorld(pose, rootOf(pose), S.head);
}
/** World position of the mouth (front of the muzzle, a little low). */
export function pandaMouth(pose = {}) {
  const S = skeleton(pose), head = { yaw: 0, pitch: 0, tilt: 0, ...pose.head };
  const Rh = mul3(rotZ(S.hpitch + head.pitch), mul3(rotY(head.yaw), rotX(head.tilt)));
  const m = [0, 0, 0];
  ap3(Rh, 0.3, -0.09, 0, m);
  return toWorld(pose, rootOf(pose), [S.head[0] + m[0], S.head[1] + m[1], S.head[2] + m[2]]);
}
/** World position of a front paw ("l" or "r"), for a held prop. */
export function pandaPaw(pose = {}, side = "l") {
  const S = skeleton(pose);
  return toWorld(pose, rootOf(pose), S.limbs[side === "l" ? 0 : 2].b);
}

export function panda(pose = {}) {
  const P = { pos: [0, 0, 0], yaw: 0, xray: 0, xrayColor: [0.62, 1.0, 0.86], ...pose };
  const head = { yaw: 0, pitch: 0, tilt: 0, ...pose.head };
  const face = { mood: "neutral", blink: 0, look: [0, 0], mouth: 0, ...pose.face };
  const coat = { ...PANDA_COATS.giant, ...(typeof pose.coat === "string" ? PANDA_COATS[pose.coat] : pose.coat) };
  const S = skeleton(P);
  const R = rootOf(P), RT = tr3(R);
  const Rh = mul3(rotZ(S.hpitch + head.pitch), mul3(rotY(head.yaw), rotX(head.tilt)));
  const RhT = tr3(Rh);
  const HC = S.head;
  // jaw: chew opens 0..1 once a cycle, plus the face's mouth
  const chewK = P.chew != null ? (0.5 - 0.5 * cos(P.chew * TAU)) : 0;
  const jaw = clamp01(max(face.mouth || 0, chewK * 0.7));
  const mood = face.mood;
  const blink = clamp01(face.blink);
  let lid = 1;
  if (mood === "sleepy") lid = 0.42; else if (mood === "smug" || mood === "content") lid = 0.55; else if (mood === "happy") lid = 0.0; else if (mood === "wide") lid = 1.2;
  lid = mix(lid, 0.0, blink);
  const spine = [S.chest[0] - S.hip[0], S.chest[1] - S.hip[1], S.chest[2] - S.hip[2]];
  const spineL2 = spine[0] * spine[0] + spine[1] * spine[1] + spine[2] * spine[2];
  const q = [0, 0, 0], hq = [0, 0, 0];
  const L = S.limbs;

  // head space: +x the face direction, +y the top of the head, +z the panda's left
  const headD = (x, y, z) => {
    // a big round skull with full cheeks
    let d = sdSphere(x + 0.01, y - 0.0, z, 0.27);
    let pid = HEAD;
    d = smin(d, sdEllipsoid(x - 0.06, y + 0.08, z, 0.22, 0.17, 0.3), 0.08);
    // the muzzle: a short rounded snout, the lower jaw drops when chewing
    const mz = sdEllipsoid(x - 0.24, y + 0.06, z, 0.1, 0.085, 0.12);
    const jw = sdEllipsoid(x - 0.21, y + 0.13 + jaw * 0.04, z, 0.085, 0.05, 0.09);
    const m2 = min(mz, jw);
    if (m2 < d) pid = MUZZLE;
    d = smin(d, m2, 0.06);
    // the nose: a wide black pad on the tip of the snout
    const nd = sdEllipsoid(x - 0.325, y + 0.025, z, 0.035, 0.03, 0.05);
    if (nd < d + 0.004) pid = NOSE;
    d = smin(d, nd, 0.015);
    // ears: round, black, high on the head
    for (const s of [-1, 1]) {
      const e = sdEllipsoid(x + 0.04, y - 0.24, z - s * 0.2, 0.05, 0.09, 0.09);
      if (e < d) pid = EAR;
      d = smin(d, e, 0.035);
    }
    // eyes: small glossy beads set into the patches (geometry so they catch the light)
    for (const s of [-1, 1]) {
      const e = sdEllipsoid(x - 0.228, y - 0.045, z - s * 0.105, 0.03, 0.034 * max(0.12, lid), 0.03);
      if (e < d) { d = e; pid = EYE; }
    }
    return [d, pid];
  };

  const map = (x, y, z) => {
    ap3(RT, x - PIVOT[0], y - PIVOT[1], z - PIVOT[2], q);
    const qx = q[0] + PIVOT[0], qy = q[1] + PIVOT[1], qz = q[2] + PIVOT[2];
    // body: a fat round cone from the hip to the chest, a round belly
    let d = sdRoundCone(qx, qy, qz, S.hip[0], S.hip[1], S.hip[2], S.chest[0], S.chest[1], S.chest[2], S.ra, S.rb);
    const mid = [(S.hip[0] + S.chest[0]) / 2, (S.hip[1] + S.chest[1]) / 2, 0];
    d = smin(d, sdSphere(qx - mid[0], qy - mid[1], qz, S.ra * 1.02), 0.12);
    let pid = BODY;
    // tail: a small white tuft at the hip end
    const tx = S.hip[0] - spine[0] / sqrt(spineL2) * 0.36, ty = S.hip[1] - spine[1] / sqrt(spineL2) * 0.36;
    const td = sdSphere(qx - tx, qy - ty, qz, 0.07);
    if (td < d) pid = TAIL;
    d = smin(d, td, 0.05);
    // limbs
    let dl = 1e9, pl = LEG;
    for (let i = 0; i < L.length; i++) {
      const l = L[i];
      let c = sdRoundCone(qx, qy, qz, l.a[0], l.a[1], l.a[2], l.b[0], l.b[1], l.b[2], l.r0, l.r1);
      // a round paw at the end
      c = smin(c, sdSphere(qx - l.b[0], qy - l.b[1], qz - l.b[2], l.r1 * 1.15), 0.04);
      if (c < dl) { dl = c; pl = l.part; }
    }
    if (dl < d) pid = pl;
    d = smin(d, dl, 0.07);
    // head
    const hx = qx - HC[0], hy = qy - HC[1], hz = qz - HC[2];
    if (hx * hx + hy * hy + hz * hz < 0.6 * 0.6 || d > 0.3) {
      ap3(RhT, hx, hy, hz, hq);
      const [dh, ph2] = headD(hq[0], hq[1], hq[2]);
      if (dh < d) pid = ph2;
      d = smin(d, dh, pid === EYE ? 0.004 : 0.08);
    }
    setPart(pid);
    return d;
  };

  const material = (h) => {
    const part = h.part;
    ap3(RT, h.lx - PIVOT[0], h.ly - PIVOT[1], h.lz - PIVOT[2], q);
    q[0] += PIVOT[0]; q[1] += PIVOT[1]; q[2] += PIVOT[2];
    let r = coat.white[0], g = coat.white[1], b = coat.white[2];
    const B = coat.black;
    h.spec = 0.04; h.shin = 10; h.rim = 1.3; h.wrap = 0.22;
    if (part === EYE) {
      r = coat.eye[0]; g = coat.eye[1]; b = coat.eye[2];
      h.spec = 1; h.shin = 80; h.wrap = 0; h.rim = 0.3;
      ap3(RhT, q[0] - HC[0], q[1] - HC[1], q[2] - HC[2], hq);
      const s = hq[2] > 0 ? 1 : -1;
      const lx = face.look?.[0] || 0, ly = face.look?.[1] || 0;
      const dy = hq[1] - 0.045 - 0.006 - ly * 0.008, dz = (hq[2] - s * 0.105) * s - lx * 0.008 * s;
      // a big catchlight upper front so the eye reads inside the black patch
      if (P.xray > 0.5 && P.xrayHead !== false) { h.r = P.xrayColor[0] * 0.5; h.g = P.xrayColor[1] * 0.5; h.b = P.xrayColor[2] * 0.5; h.unlit = 1; return; }
      if (lid > 0.3 && hq[0] > 0.238 && dy > -0.002 && dy < 0.02 && dz > -0.014 && dz < 0.006) { r = 1; g = 1; b = 0.96; h.unlit = 1; }
      h.r = r; h.g = g; h.b = b;
      return;
    }
    if (part === NOSE) {
      h.r = coat.nose[0]; h.g = coat.nose[1]; h.b = coat.nose[2]; h.spec = 0.7; h.shin = 30; h.wrap = 0.1;
      return;
    }
    if (part === ARM || part === LEG || part === EAR) {
      r = B[0]; g = B[1]; b = B[2];
      if (part === EAR) { ap3(RhT, q[0] - HC[0], q[1] - HC[1], q[2] - HC[2], hq); if (hq[0] > 0.02) { r = coat.inner[0]; g = coat.inner[1]; b = coat.inner[2]; } }
      h.rim = 1.6;
    } else if (part === BODY) {
      // the black shoulder band: a ring across the chest end of the spine, joining the front legs
      const vx = q[0] - S.hip[0], vy = q[1] - S.hip[1], vz = q[2] - S.hip[2];
      const t = (vx * spine[0] + vy * spine[1] + vz * spine[2]) / spineL2;
      let band = smoothstep(0.62, 0.7, t) * (1 - smoothstep(0.93, 1.0, t));
      if (P.saddle === "shoulder") {
        // (2026-11-14, opt-in) the real giant panda's saddle: the black of the front legs runs up over the shoulders as one band
        // about as wide as the legs, centred on the shoulder joints; the belly and the back behind it stay white
        const A0 = L[0].a, A1 = L[2].a, sm = [(A0[0] + A1[0]) / 2, (A0[1] + A1[1]) / 2, (A0[2] + A1[2]) / 2];
        const ts = ((sm[0] - S.hip[0]) * spine[0] + (sm[1] - S.hip[1]) * spine[1] + (sm[2] - S.hip[2]) * spine[2]) / spineL2;
        const hw = (L[0].r0 * 1.25) / sqrt(spineL2);
        // the band leans back over the top of the back (wider there), as in side-on photos: shift by the height above the spine
        const pl = vy - t * spine[1];
        const tb = ts - (0.55 * max(0, pl)) / sqrt(spineL2);
        band = abs(t - tb) < hw * (1 + 0.6 * clamp01(pl / 0.3)) ? 1 : 0;
        // no white gap at the elbow: body skin near each arm's root is black too
        for (const l of [L[0], L[2]]) {
          const dx = q[0] - l.a[0], dy = q[1] - l.a[1], dz = q[2] - l.a[2];
          if (dx * dx + dy * dy + dz * dz < (l.r0 + 0.1) ** 2) band = 1;
        }
      }
      if (band > 0.5) { r = B[0]; g = B[1]; b = B[2]; h.rim = 1.6; }
    } else if (part === HEAD || part === MUZZLE) {
      ap3(RhT, q[0] - HC[0], q[1] - HC[1], q[2] - HC[2], hq);
      const hx = hq[0], hy = hq[1], hz = hq[2];
      // eye patches: tilted ovals that droop down and out from the eyes
      for (const s of [-1, 1]) {
        const ez = (hz - s * 0.118) * s, ey = hy - 0.03;
        const c = cos(0.5), sn = sin(0.5);
        const u = ez * c + ey * sn, v = -ez * sn + ey * c;
        if (hx > 0.12 && (u / 0.072) ** 2 + (v / 0.052) ** 2 < 1) { r = B[0]; g = B[1]; b = B[2]; }
      }
      if (part === MUZZLE) { r *= 1.0; g *= 0.99; b *= 0.97; }
      // the mouth on the lower muzzle
      if (hx > 0.24) {
        const u = hz / 0.07, v = (hy + 0.12) / 0.05;
        const au = abs(u);
        let ink = false;
        if (jaw > 0.08) {
          if ((u / (0.55 + 0.2 * jaw)) ** 2 + ((v + 0.1) / (0.18 + 0.55 * jaw)) ** 2 < 1) { r = 0.32; g = 0.12; b = 0.12; ink = true; }
        } else {
          const curve = mood === "happy" || mood === "smug" || mood === "content" ? 0.4 : mood === "puzzled" ? -0.25 : 0.12;
          const tilt = mood === "puzzled" ? u * 0.25 : 0;
          const vv = -curve * (1 - (au / 0.7) ** 2) + curve * 0.4 + tilt;
          if (au < 0.7 && abs(v - vv) < 0.14) ink = true;
          if (au < 0.07 && v > 0 && v < 0.75) ink = true;
          if (ink) { r = 0.2; g = 0.15; b = 0.15; }
        }
        if (ink) h.outlineMul = 0;
      }
      // closed or happy eyes: a soft light arc inside the patch where the eye would be
      if (lid < 0.12) {
        for (const s of [-1, 1]) {
          const dz = (hz - s * 0.105) * s, dy = hy - 0.045;
          const arc = mood === "happy" ? 0.012 - 30 * dz * dz : -0.008 + 20 * dz * dz;
          if (hx > 0.2 && abs(dz) < 0.03 && abs(dy - arc) < 0.007) { r = 0.55; g = 0.52; b = 0.5; h.outlineMul = 0; }
        }
      }
    }
    // fur grain (fades with distance so it never shimmers)
    const fn = noise3(h.x * 70, h.y * 70, h.z * 70, 5);
    const fade = lodFade(1 / 70, h.px);
    if (fn > 0.74) { r = mix(r, r * 1.04, fade); g = mix(g, g * 1.04, fade); b = mix(b, b * 1.03, fade); }
    else if (fn < 0.22) { r = mix(r, r * 0.96, fade); g = mix(g, g * 0.96, fade); b = mix(b, b * 0.96, fade); }
    h.r = r; h.g = g; h.b = b;
    if (P.xray > 0 && (P.xrayHead !== false || (part !== HEAD && part !== MUZZLE && part !== EAR))) {
      const ndv = clamp01(h.nx * h.vx + h.ny * h.vy + h.nz * h.vz);
      const edge = (1 - ndv) ** 1.6;
      const c = P.xrayColor, k = P.xray;
      h.r = mix(h.r, c[0] * (0.18 + 0.82 * edge), k); h.g = mix(h.g, c[1] * (0.18 + 0.82 * edge), k); h.b = mix(h.b, c[2] * (0.18 + 0.82 * edge), k);
      h.unlit = k > 0.5 ? 1 : 0; h.er = c[0] * edge * 0.35 * k; h.eg = c[1] * edge * 0.35 * k; h.eb = c[2] * edge * 0.35 * k;
    }
  };
  const c = [(S.hip[0] + S.head[0]) / 2, 0.55, 0], o = toWorld({ pos: [0, 0, 0] }, R, c);
  return sdfObject({ map, bound: [o[0], o[1], o[2], 1.25], origin: P.pos, scale: 1, material, id: "panda" + (pose.id || "") });
}

const demoScene = (obj, cam) => ({ camera: cam, light: { dir: [0.5, 0.8, 0.5] }, sky: () => [0.78, 0.86, 0.8], objects: [obj] });
export const meta = [
  {
    name: "sdfPanda.panda", tags: ["3d", "sdf", "animal", "rig", "character", "face", "bear"],
    params: { sit: "0-1", lie: "0-1", walk: "gait cycles", stride: "0-1", hold: "0-1 paws to mouth", chew: "jaw cycles", head: "{yaw,pitch,tilt}", face: "{mood,blink,look,mouth}", coat: "giant|dusty|{...}", xray: "0-1" },
    demo: { w: 100, h: 120, draw: (g, t) => { render3d(g.fb, demoScene(panda({ sit: 1, hold: 1, chew: t * 2, face: { mood: "content" } }), { pos: [2.4, 1.2, 1.4], target: [0.1, 0.7, 0], fov: 34 })); } },
  },
];
