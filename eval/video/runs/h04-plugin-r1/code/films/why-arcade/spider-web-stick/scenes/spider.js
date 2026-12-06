// A golden silk orb-weaver (Trichonephila / Nephila clavipes, the species in Briceño & Eberhard 2012) for the SDF renderer:
// a silvery furred carapace, a long olive-gold abdomen with paired cream spots, eight long legs banded dark brown and gold
// with black hair tufts ("gaiters") on legs I, II and IV, pedipalps and chelicerae; a cartoon face: two big glossy front eyes
// with catchlights and small side eyes. Legs are two-bone IK chains to feet on the web; leg IV (right) can kick: reach back to
// the sticky line by the spinnerets, press, and withdraw along its own length.
//
// Spider space: +x forward (head), +y dorsal (away from the web), +z the spider's left; feet rest at y = FOOT_Y.
// pose = { pos, fwd (world unit, heading in the web plane), up (world unit, dorsal: towards the camera side), scale,
//          kick: 0-1 phase of leg IV's kick (or null), kickSide: -1 right | 1 left, kickReach: spider-space target,
//          gait: { phase, amp }, eye: { blink 0-1, wide 0-1 }, lean: rad (abdomen raise), id }
import { sdfObject, sdEllipsoid, sdCapsule, sdRoundCone, sdSphere, smin, setPart, clamp01, noise3, mix } from "../../../../toolkits/pixel-space/kit/sdf.js";
import { norm3, cross3, dot3, add3, mul3s, lerp3 } from "./world.js";

const { sqrt, abs, min, max, sin, cos, PI } = Math;
export const FOOT_Y = -0.15;
// legs: hip (spider space), rest foot (x, z), bone lengths, tuft
const LEGS = [];
for (const s of [1, -1]) {
  LEGS.push({ n: 1, hip: [0.36, -0.02, 0.15 * s], fx: 1.18, fz: 0.5 * s, L1: 0.62, L2: 0.82, tuft: 1, s });
  LEGS.push({ n: 2, hip: [0.28, -0.02, 0.19 * s], fx: 0.8, fz: 0.95 * s, L1: 0.56, L2: 0.72, tuft: 0.8, s });
  LEGS.push({ n: 3, hip: [0.18, -0.02, 0.2 * s], fx: 0.12, fz: 0.62 * s, L1: 0.32, L2: 0.44, tuft: 0, s });
  LEGS.push({ n: 4, hip: [0.08, -0.02, 0.17 * s], fx: -0.52, fz: 0.8 * s, L1: 0.52, L2: 0.66, tuft: 1, s });
}
export const COAT = {
  carapace: [0.8, 0.79, 0.74], carapaceDark: [0.42, 0.38, 0.3], abd: [0.66, 0.56, 0.24], abdDark: [0.36, 0.3, 0.12], spot: [0.98, 0.94, 0.76],
  leg: [0.22, 0.13, 0.06], legGold: [0.95, 0.66, 0.2], tuft: [0.07, 0.05, 0.04], eye: [0.03, 0.02, 0.03], chel: [0.3, 0.12, 0.05],
};
const smoothKick = (u) => u * u * (3 - 2 * u);

/** Foot target of leg i in spider space for the pose (gait and kick). */
function footOf(L, i, P) {
  let fx = L.fx, fy = FOOT_Y, fz = L.fz;
  if (P.gait && P.gait.amp > 0) {
    const grp = (L.n + (L.s > 0 ? 0 : 1)) % 2;
    const ph = P.gait.phase + grp * 0.5;
    const w = ph - Math.floor(ph);
    const st = w < 0.5, k = st ? w / 0.5 : (w - 0.5) / 0.5;
    const a = P.gait.amp;
    fx += a * 0.22 * (st ? 0.5 - k : -0.5 + k);
    fy += st ? 0 : a * 0.18 * sin(k * PI);
  }
  if (P.kick != null && L.n === 4 && L.s === (P.kickSide ?? -1)) {
    const u = P.kick, R = P.kickReach || [-1.0, -0.06, 0.22 * L.s];
    const rest = [fx, fy, fz];
    const press = [R[0] + 0.03, R[1] - 0.09, R[2]];
    // reach back (0-0.35), press against the line (0.35-0.75), withdraw along the tarsus, quick (0.75-1)
    let p;
    if (u < 0.35) p = lerp3(rest, R, smoothKick(u / 0.35));
    else if (u < 0.75) p = lerp3(R, press, smoothKick((u - 0.35) / 0.4));
    else p = lerp3(press, rest, smoothKick((u - 0.75) / 0.25));
    p[1] += u < 0.35 ? 0.12 * sin((u / 0.35) * PI) : 0;
    return p;
  }
  return [fx, fy, fz];
}

/** Two-bone IK: hip -> knee -> foot, knee pushed dorsally and outward. */
function ik(hip, foot, L1, L2, s) {
  const dx = foot[0] - hip[0], dy = foot[1] - hip[1], dz = foot[2] - hip[2];
  const d = sqrt(dx * dx + dy * dy + dz * dz) || 1e-6;
  const dd = min(d, L1 + L2 - 0.005);
  const along = (L1 * L1 - L2 * L2 + dd * dd) / (2 * dd);
  const hh = sqrt(max(1e-6, L1 * L1 - along * along));
  const u = [dx / d, dy / d, dz / d];
  let pole = [0, 1.0, 0.45 * s];
  const pu = dot3(pole, u);
  pole = norm3([pole[0] - u[0] * pu, pole[1] - u[1] * pu, pole[2] - u[2] * pu]);
  const knee = [hip[0] + u[0] * along + pole[0] * hh, hip[1] + u[1] * along + pole[1] * hh, hip[2] + u[2] * along + pole[2] * hh];
  const end = [hip[0] + u[0] * dd, hip[1] + u[1] * dd, hip[2] + u[2] * dd];
  return { knee, foot: end };
}

function frame(pose) {
  const P = { pos: [0, 0, 0], fwd: [1, 0, 0], up: [0, 0, 1], scale: 0.16, kick: null, gait: null, eye: {}, lean: 0, ...pose };
  const F = norm3(P.fwd), U0 = norm3(P.up);
  const U = norm3(add3(U0, mul3s(F, -dot3(U0, F))));
  const Z = cross3(F, U);
  return { P, F, U, Z };
}
/** Spider-space point -> world. */
function toWorld(fr, v) { const { P, F, U, Z } = fr; return add3(P.pos, mul3s(add3(add3(mul3s(F, v[0]), mul3s(U, v[1])), mul3s(Z, v[2])), P.scale)); }
export const SPIN = [-1.08, -0.02, 0];

/** World position of a named point: "spin" (spinnerets), "foot4" (the kicking foot), "head", "eye", "abd". */
export function spiderPoint(pose, name) {
  const fr = frame(pose);
  if (name === "foot4") {
    const L = LEGS.find((l) => l.n === 4 && l.s === (fr.P.kickSide ?? -1));
    return toWorld(fr, ik(L.hip, footOf(L, 0, fr.P), L.L1, L.L2, L.s).foot);
  }
  const pts = { spin: SPIN, head: [0.45, 0.08, 0], eye: [0.5, 0.13, 0], abd: [-0.5, 0.12, 0], body: [0, 0, 0], kneeArea: [-0.5, 0.1, -0.42 * (fr.P.kickSide ?? -1) * -1] };
  return toWorld(fr, pts[name] || [0, 0, 0]);
}

export function spider(pose = {}) {
  const fr = frame(pose);
  const { P, F, U, Z } = fr;
  const C = { ...COAT, ...(pose.coat || {}) };
  const blink = clamp01(P.eye.blink || 0), wide = clamp01(P.eye.wide || 0);
  const legs = LEGS.map((L, i) => {
    const f = footOf(L, i, P); const r = ik(L.hip, f, L.L1, L.L2, L.s);
    const pad = 0.09;
    const bx0 = min(L.hip[0], r.knee[0], r.foot[0]) - pad, bx1 = max(L.hip[0], r.knee[0], r.foot[0]) + pad;
    const by0 = min(L.hip[1], r.knee[1], r.foot[1]) - pad, by1 = max(L.hip[1], r.knee[1], r.foot[1]) + pad;
    const bz0 = min(L.hip[2], r.knee[2], r.foot[2]) - pad, bz1 = max(L.hip[2], r.knee[2], r.foot[2]) + pad;
    return { ...L, knee: r.knee, foot: r.foot, box: [(bx0 + bx1) / 2, (by0 + by1) / 2, (bz0 + bz1) / 2, (bx1 - bx0) / 2, (by1 - by0) / 2, (bz1 - bz0) / 2] };
  });
  const boxD = (x, y, z, b) => { const qx = abs(x - b[0]) - b[3], qy = abs(y - b[1]) - b[4], qz = abs(z - b[2]) - b[5]; return sqrt(max(qx, 0) ** 2 + max(qy, 0) ** 2 + max(qz, 0) ** 2) + min(max(qx, qy, qz), 0); };
  const lean = P.lean;
  const cl = cos(lean), sl = sin(lean);
  const eyeR = 0.06 * (1 + 0.25 * wide), eyeSq = 1 - 0.85 * blink;
  // spider-space coordinates of a local (world-scaled) point
  const toS = (x, y, z) => [x * F[0] + y * F[1] + z * F[2], x * U[0] + y * U[1] + z * U[2], x * Z[0] + y * Z[1] + z * Z[2]];
  const map = (lx, ly, lz) => {
    const q = toS(lx, ly, lz);
    const x = q[0], y = q[1], z = q[2];
    const az = abs(z);
    let best = 1e9, pid = 1;
    // the body group (carapace, abdomen, eyes, mouthparts) inside one bounding sphere: far away, the sphere is the distance
    const dBody = Math.hypot(x + 0.3, y - 0.04, z) - 0.95;
    if (dBody > 0.06) { best = dBody; pid = 2; } else {
    // carapace + head
    let dc = sdEllipsoid(x - 0.2, y - 0.0, z, 0.27, 0.12, 0.2);
    dc = smin(dc, sdEllipsoid(x - 0.4, y - 0.04, z, 0.13, 0.1, 0.13), 0.06);
    best = dc; pid = 1;
    // abdomen: long cylinder-ish ellipsoid, raised by `lean` about the pedicel
    {
      const ax = x + 0.02, ay = y - 0.02;
      const rx = ax * cl + ay * sl, ry = -ax * sl + ay * cl;
      const da = sdEllipsoid(rx + 0.55, ry - 0.08, z, 0.56, 0.17, 0.19);
      if (da < best) { best = smin(best, da, 0.03); pid = 2; } else best = smin(best, da, 0.03);
      // spinnerets: a small cone at the tip, underside
      const dsp = sdSphere(rx + 1.08, ry - 0.04, z, 0.045);
      if (dsp < best) { best = dsp; pid = 2; }
    }
    // eyes: two big glossy front eyes and four small ones
    {
      const de = sdEllipsoid(x - 0.5, y - 0.085, az - 0.062, eyeR * 0.8, eyeR * eyeSq + 0.004, eyeR);
      if (de < best) { best = de; pid = 3; }
      const ds = sdSphere(x - 0.4, y - 0.14, az - 0.12, 0.022);
      if (ds < best) { best = ds; pid = 3; }
      const ds2 = sdSphere(x - 0.33, y - 0.13, az - 0.06, 0.018);
      if (ds2 < best) { best = ds2; pid = 3; }
    }
    // chelicerae and pedipalps
    {
      const dch = sdCapsule(x, y, az, 0.46, -0.03, 0.04, 0.54, -0.1, 0.035, 0.034);
      if (dch < best) { best = dch; pid = 4; }
      const dp1 = sdCapsule(x, y, az, 0.42, -0.04, 0.08, 0.6, 0.03, 0.13, 0.02);
      const dp2 = sdCapsule(x, y, az, 0.6, 0.03, 0.13, 0.7, -0.07, 0.14, 0.022);
      const dp = min(dp1, dp2);
      if (dp < best) { best = dp; pid = 5; }
    }
    }
    // legs
    for (let i = 0; i < 8; i++) {
      const g = legs[i];
      const db = boxD(x, y, z, g.box);
      if (db > best) continue;
      if (db > 0.06) { best = db; pid = 10 + i; continue; }
      const d1 = sdRoundCone(x, y, z, g.hip[0], g.hip[1], g.hip[2], g.knee[0], g.knee[1], g.knee[2], 0.036, 0.03);
      const d2 = sdRoundCone(x, y, z, g.knee[0], g.knee[1], g.knee[2], g.foot[0], g.foot[1], g.foot[2], 0.028, 0.013);
      let dl = min(d1, d2);
      if (g.tuft > 0) {
        // the hair tuft ("gaiter") on the tibia, a little past the knee
        const ux = g.foot[0] - g.knee[0], uy = g.foot[1] - g.knee[1], uz = g.foot[2] - g.knee[2];
        const dt = sdRoundCone(x, y, z, g.knee[0] + ux * 0.08, g.knee[1] + uy * 0.08, g.knee[2] + uz * 0.08, g.knee[0] + ux * 0.42, g.knee[1] + uy * 0.42, g.knee[2] + uz * 0.42, 0.024 + 0.022 * g.tuft, 0.03);
        if (dt < dl) { dl = dt; if (dl < best) { best = dl; pid = 20 + i; } continue; }
      }
      if (dl < best) { best = dl; pid = 10 + i; }
    }
    setPart(pid);
    return best;
  };
  const material = (h) => {
    const q = toS(h.lx, h.ly, h.lz);
    const x = q[0], y = q[1], z = q[2];
    const part = h.part;
    const fn = noise3(h.lx * 90, h.ly * 90, h.lz * 90, 5);
    h.spec = 0.25; h.shin = 22; h.rim = 1.4; h.wrap = 0.15;
    let c;
    if (part === 1) {
      // silvery fur, darker at the rim and the eye region
      const edge = clamp01((abs(z) - 0.12) * 6);
      c = [mix(C.carapace[0], C.carapaceDark[0], edge * 0.7), mix(C.carapace[1], C.carapaceDark[1], edge * 0.7), mix(C.carapace[2], C.carapaceDark[2], edge * 0.7)];
      if (abs(z) < 0.02 && x < 0.3 && x > 0.05) c = [c[0] * 0.75, c[1] * 0.72, c[2] * 0.68];   // the fovea line
      const f = fn > 0.62 ? 1.08 : fn < 0.32 ? 0.9 : 1;
      c = [c[0] * f, c[1] * f, c[2] * f]; h.rim = 1.8; h.spec = 0.35;
    } else if (part === 2) {
      // olive-gold abdomen, darker sides and tail, paired cream spots along the back
      const side = clamp01(1 - (y - 0.0) * 7);
      c = [mix(C.abd[0], C.abdDark[0], side * 0.8), mix(C.abd[1], C.abdDark[1], side * 0.8), mix(C.abd[2], C.abdDark[2], side * 0.8)];
      if (x > -0.18) c = [c[0] * 1.15, c[1] * 1.1, c[2] * 0.9];
      for (const [sx, sz, sr] of [[-0.24, 0.07, 0.04], [-0.42, 0.11, 0.04], [-0.6, 0.12, 0.038], [-0.78, 0.1, 0.034], [-0.94, 0.06, 0.028], [-0.33, 0.0, 0.025], [-0.69, 0.0, 0.025]]) {
        const dx = x - sx, dz = abs(z) - sz;
        if (dx * dx + dz * dz < sr * sr && y > 0.05) { c = C.spot.slice(); break; }
      }
      const f = fn > 0.66 ? 1.06 : fn < 0.3 ? 0.93 : 1;
      c = [c[0] * f, c[1] * f, c[2] * f]; h.spec = 0.4; h.shin = 30;
    } else if (part === 3) {
      c = C.eye.slice(); h.spec = 1.4; h.shin = 80; h.rim = 0.6; h.wrap = 0;
      // catchlights: a big one up-front, a small one below
      const n = [h.nx, h.ny, h.nz];
      const k1 = dot3(n, norm3(add3(add3(mul3s(U, 0.55), mul3s(F, 0.8)), mul3s(Z, 0.2 * (z > 0 ? 1 : -1)))));
      if (k1 > 0.9 && blink < 0.5) { c = [1, 0.97, 0.9]; h.er = 0.6; h.eg = 0.55; h.eb = 0.45; }
      else if (k1 > 0.4 && k1 < 0.5 && blink < 0.5) { c = [0.5, 0.4, 0.3]; }
    } else if (part === 4) {
      c = C.chel.slice(); h.spec = 0.6;
    } else if (part === 5) {
      c = C.leg.slice();
    } else if (part >= 20) {
      c = C.tuft.slice(); h.spec = 0.15; h.rim = 2.2;
      const f = fn > 0.5 ? 1.5 : 0.8; c = [c[0] * f, c[1] * f, c[2] * f];
    } else if (part >= 10) {
      // leg: dark brown with gold bands at the joints and the hip
      const g = legs[part - 10];
      const dk = Math.hypot(x - g.knee[0], y - g.knee[1], z - g.knee[2]);
      const dh = Math.hypot(x - g.hip[0], y - g.hip[1], z - g.hip[2]);
      const df = Math.hypot(x - g.foot[0], y - g.foot[1], z - g.foot[2]);
      const legLen = Math.hypot(g.foot[0] - g.knee[0], g.foot[1] - g.knee[1], g.foot[2] - g.knee[2]);
      const dm = abs(Math.hypot(x - g.knee[0], y - g.knee[1], z - g.knee[2]) - legLen * 0.62);
      const gold = dk < 0.05 || dh < 0.12 || dm < 0.035 || (df > 0.03 && df < 0.07);
      c = gold ? C.legGold.slice() : C.leg.slice();
      const f = fn > 0.6 ? 1.15 : 1; c = [c[0] * f, c[1] * f, c[2] * f];
      h.rim = 1.9; h.spec = 0.3;
    } else c = [0.5, 0.5, 0.5];
    h.r = c[0]; h.g = c[1]; h.b = c[2];
  };
  return sdfObject({ map, bound: [-0.1, 0.1, 0, 2.1], origin: P.pos, scale: P.scale, material, castShadow: pose.castShadow !== false, id: pose.id || "spider" });
}

/** The spider standing on the web while laying the spiral at progress p: its spinnerets on the last crossing, heading along. */
export function builderPose(p, { crossingAt, dirAt, scale = 0.16, kick = null, extra = {} }) {
  const at = crossingAt(p), fwd = dirAt(p);
  const up = [0, 0, 1];
  // spinnerets sit at the crossing: shift the body forward along the heading, and lift so the feet touch z = 0
  const pos = add3(add3(at, mul3s(fwd, -SPIN[0] * scale)), [0, 0, -FOOT_Y * scale]);
  return { pos, fwd, up, scale, kick, ...extra };
}
