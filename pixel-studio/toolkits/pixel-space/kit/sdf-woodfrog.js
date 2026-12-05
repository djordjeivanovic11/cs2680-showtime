// A wood frog (Lithobates sylvaticus) for the SDF renderer (kit/sdf.js), 2026-11-13 (Why Arcade "frozen-frog"), rebuilt as the classic SITTING
// frog from five Wikimedia Commons photographs (films/why-arcade/frozen-frog/review/refs): a compact squat body about 1.5 times as long as wide,
// raised at the front on straight short front legs and low at the rump; a short, wide, blunt head (about a third of the body, no neck) with two
// large eyes bulging up from its top (golden ring, dark horizontal pupil); a dark brown MASK from the snout through the eye to the round
// eardrum, a cream upper-lip stripe under it, a pale ridge along each side of the back, a tan-to-rust back and a cream belly; the hind legs
// folded tightly in a Z against the body (thigh forward along the flank, shin back, long foot forward under the body) and stretching straight
// back for a hop.
//
// Frog space: +x forward (snout), +y up, +z the frog's left, the feet on y = 0. About 1.9 long from snout to rump.
// pose = { pos, yaw, scale, breath 0-1 (throat and flank pulse), eye { open 0-1, look [x,y] }, head { pitch, yaw }, crouch 0-1 (sink lower),
//   legs 0-1 (hind stretch, 0 folded in the Z, 1 stretched straight back), frozen 0-1 (frosted, a little paler), snow 0-1 (dusting on the back) }
// Exports frog(pose) -> sdfObject; frogPoint(pose, name) -> world point ("snout", "eyeL", "eyeR", "head", "back", "eardrum").
import { sdfObject, sdEllipsoid, sdCapsule, smin, setPart, clamp01, noise3, smoothstep } from "./sdf.js";
import { rotY, tr3, ap3 } from "./sdf-assets.js";

const { sqrt, abs, min, max, sin, cos } = Math;
const NECK = [0.5, 0.78, 0];
const TILT = 0.2;                                   // the body is tipped nose-up: rump low, shoulders high
export const FROG_COAT = {
  back: [0.62, 0.42, 0.22], backLight: [0.78, 0.58, 0.34], dark: [0.28, 0.16, 0.09], mask: [0.2, 0.11, 0.06], lip: [0.95, 0.9, 0.76],
  belly: [0.92, 0.86, 0.7], iris: [0.8, 0.56, 0.12], pupil: [0.02, 0.015, 0.015], frost: [0.93, 0.95, 0.97],
};
const mixc = (a, b, u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];

function frame(pose = {}) {
  const P = { pos: [0, 0, 0], yaw: 0, scale: 1, breath: 0, crouch: 0, legs: 0, frozen: 0, snow: 0, glow: 0, ...pose };
  P.eye = { open: 1, look: [0, 0], ...(pose.eye || {}) };
  P.head = { pitch: 0, yaw: 0, ...(pose.head || {}) };
  const R = rotY(P.yaw);
  return { P, R, RT: tr3(R) };
}
/** Hind-leg joints for one side s (+1 left, -1 right), stretch u: [hip, knee, ankle, toe]. Folded: thigh forward along the flank, shin back, foot forward. */
export function hindJoints(s, u) {
  const L = (a, b) => a + (b - a) * u;
  const hip = [-0.52, 0.46, s * 0.3];
  const knee = [L(0.02, -1.0), L(0.4, 0.5), s * L(0.56, 0.4)];
  const ankle = [L(-0.66, -1.6), L(0.14, 0.4), s * L(0.54, 0.34)];
  const toe = [L(-0.04, -2.25), L(0.05, 0.34), s * L(0.5, 0.3)];
  return { hip, knee, ankle, toe };
}

export function frogPoint(pose, name) {
  const { P, R } = frame(pose);
  const tmp = [0, 0, 0];
  const c = cos(P.head.pitch), s = sin(P.head.pitch);
  const hd = (v) => { const x = v[0] - NECK[0], y = v[1] - NECK[1]; return [NECK[0] + x * c - y * s, NECK[1] + x * s + y * c, v[2]]; };
  const cr = -0.18 * P.crouch;
  const pts = { snout: hd([1.18, 0.74, 0]), eyeL: hd([0.76, 0.95, 0.27]), eyeR: hd([0.76, 0.95, -0.27]), head: hd([0.78, 0.82, 0]), back: [-0.15, 0.95, 0], eardrum: hd([0.5, 0.84, 0.36]) };
  const v = pts[name] || [0, 0, 0];
  ap3(R, v[0], v[1] + cr, v[2], tmp);
  return [P.pos[0] + tmp[0] * P.scale, P.pos[1] + tmp[1] * P.scale, P.pos[2] + tmp[2] * P.scale];
}

export function frog(pose = {}) {
  const { P, RT } = frame(pose);
  const C = { ...FROG_COAT, ...(pose.coat || {}) };
  const tmp = [0, 0, 0];
  const hc = cos(P.head.pitch), hs = sin(P.head.pitch), yc = cos(P.head.yaw), ys = sin(P.head.yaw);
  const cr = -0.18 * P.crouch;
  const br = 1 + 0.05 * P.breath, thr = 1 + 0.6 * P.breath;
  const tc = cos(TILT), ts = sin(TILT);
  const HL = [hindJoints(1, P.legs), hindJoints(-1, P.legs)];
  const map = (px, py, pz) => {
    ap3(RT, px, py, pz, tmp);
    const x = tmp[0], y = tmp[1] - cr, z = tmp[2];
    // body: a short wide ovoid tipped nose-up (the shoulders high, the rump low)
    const bx = (x + 0.12) * tc + (y - 0.56) * ts, by = -(x + 0.12) * ts + (y - 0.56) * tc;
    let d = sdEllipsoid(bx, by, z, 0.66 * br, 0.4 * br, 0.43 * br);
    const bodyD = d;
    let limbD = 1e9, headD = 1e9, eyeD = 1e9;
    // hind legs: thigh (hip to knee) along the flank, shin (knee to ankle), foot (ankle to toe) with a toe fan
    for (let k = 0; k < 2; k++) {
      const J = HL[k], s = k === 0 ? 1 : -1;
      const th = sdCapsule(x, y, z, J.hip[0], J.hip[1], J.hip[2], J.knee[0], J.knee[1], J.knee[2], 0.2);
      const sh = sdCapsule(x, y, z, J.knee[0], J.knee[1], J.knee[2], J.ankle[0], J.ankle[1], J.ankle[2], 0.12);
      const ft = sdCapsule(x, y, z, J.ankle[0], J.ankle[1], J.ankle[2], J.toe[0], J.toe[1], J.toe[2], 0.06);
      let dl = min(th, sh, ft);
      const dirx = J.toe[0] > J.ankle[0] ? 1 : -1;
      for (let q = -1; q <= 1; q++) dl = min(dl, sdCapsule(x, y, z, J.toe[0], J.toe[1], J.toe[2], J.toe[0] + dirx * 0.2, J.toe[1] - 0.01, J.toe[2] + q * 0.1 * s, 0.032));
      limbD = min(limbD, dl);
      d = smin(d, min(th, sh), 0.1);
      if (ft < 0.2) d = min(d, dl);
    }
    // front legs: short and straight, braced under the shoulders; the hand flat ahead with four toes
    for (let s = -1; s <= 1; s += 2) {
      const sh0 = [0.34, 0.62, s * 0.3], wr = [0.48, 0.08, s * 0.36];
      const ua = sdCapsule(x, y, z, sh0[0], sh0[1], sh0[2], wr[0], wr[1], wr[2], 0.085);
      let dl = min(ua, sdEllipsoid(x - 0.58, y - 0.045, z - s * 0.37, 0.14, 0.045, 0.1));
      for (let q = -1.5; q <= 1.5; q += 1) dl = min(dl, sdCapsule(x, y, z, 0.6, 0.045, s * (0.37 + q * 0.035), 0.8, 0.035, s * (0.37 + q * 0.09), 0.03));
      limbD = min(limbD, dl);
      d = smin(d, ua, 0.08);
      if (ua < 0.12) d = min(d, dl);
    }
    // head in its own frame about the neck: short, wide and blunt, no neck; big eyes bulging from the top; a throat that breathes
    {
      const nx = x - NECK[0], ny = y - NECK[1], nz = z;
      const ax = nx * yc + nz * ys, az = -nx * ys + nz * yc;
      const qx = NECK[0] + ax * hc + ny * hs, qy = NECK[1] - ax * hs + ny * hc, qz = az;
      let dh = sdEllipsoid(qx - 0.7, qy - 0.8, qz, 0.4, 0.19, 0.33);
      dh = smin(dh, sdEllipsoid(qx - 1.04, qy - 0.74, qz, 0.24, 0.1, 0.15), 0.22);          // the blunt snout
      dh = smin(dh, sdEllipsoid(qx - 0.82, qy - 0.63, qz, 0.36, 0.08 * thr, 0.27), 0.1);    // jaw and throat
      let de = 1e9, dring = 1e9;
      for (let s = -1; s <= 1; s += 2) {
        de = min(de, sdEllipsoid(qx - 0.76, qy - 0.95, qz - s * 0.27, 0.16, 0.14, 0.15));
        dring = min(dring, sdEllipsoid(qx - 0.74, qy - 0.91, qz - s * 0.26, 0.21, 0.15, 0.19));
      }
      dh = smin(dh, dring, 0.07);
      headD = dh; eyeD = de;
      d = smin(d, dh, 0.1);
      d = min(d, de);
    }
    let pid = 1, m = bodyD;
    if (limbD < m) { m = limbD; pid = 5; }
    if (headD < m) { m = headD; pid = 2; }
    if (eyeD <= m + 0.004) pid = 4;
    setPart(pid);
    return d;
  };

  const material = (h) => {
    const part = h.part;
    ap3(RT, h.lx, h.ly, h.lz, tmp);
    const x = tmp[0], y = tmp[1] - cr, z = tmp[2];
    const az = abs(z);
    const n = [h.nx, h.ny, h.nz];
    h.spec = 0.16; h.rim = 1.0; h.wrap = 0.22; h.shin = 22;
    const w1 = noise3(x * 8, y * 8, z * 8, 11), w2 = noise3(x * 20, y * 20, z * 20, 13);
    let c;
    if (part === 4) {
      // the eye: golden ring, a dark horizontal oval pupil, a thin dark rim, a small catchlight toward the key light
      const sd = z > 0 ? 1 : -1;
      let d0 = [x - 0.76, y - 0.95, z - 0.27 * sd]; const dl = Math.hypot(...d0) || 1; d0 = [d0[0] / dl, d0[1] / dl, d0[2] / dl];
      let f = [0.35, 0.3, 0.88 * sd]; const fl = Math.hypot(...f); f = [f[0] / fl, f[1] / fl, f[2] / fl];
      const dotf = d0[0] * f[0] + d0[1] * f[1] + d0[2] * f[2];
      const u = d0[0] * 0.95 - d0[2] * 0.3 * sd - f[0] * 0.5 + P.eye.look[0] * 0.1, v = d0[1] - f[1] + P.eye.look[1] * 0.1;
      h.spec = 1; h.shin = 70; h.rim = 0.3; h.wrap = 0;
      const dist = sqrt(max(0, 1 - dotf * dotf));
      if (dist < 0.86) {
        const ring = smoothstep(0.4, 0.78, dist);
        c = mixc(C.iris, C.dark, 0.35 + ring * 0.6);
        if ((u / 0.5) ** 2 + (v / 0.3) ** 2 < 1) c = C.pupil;
      } else c = C.dark;
      if (dotf < 0.0) c = mixc(C.back, C.dark, 0.4);
      const cl = [d0[0] - 0.4, d0[1] - 0.75, d0[2] * sd - 0.2];
      if (cl[0] * cl[0] + cl[1] * cl[1] + cl[2] * cl[2] < 0.03) { c = [1, 0.98, 0.92]; h.er = h.eg = h.eb = 0.2; }
      const top = 0.95 - 1.7 * (1 - P.eye.open);
      if (d0[1] > top) { c = mixc(C.back, C.dark, 0.25); h.er = h.eg = h.eb = 0; h.spec = 0.05; }
    } else {
      const headLike = part === 2;
      c = mixc(C.back, C.backLight, smoothstep(0.35, 0.8, w1) * 0.7);
      c = mixc(c, C.dark, smoothstep(0.78, 0.9, w2) * 0.5);
      if (part === 5) {
        // limbs: tan with dark bars across them
        const bar = sin((x * 0.9 + y * 0.6) * 11 + z * 2.0);
        c = mixc(c, C.dark, smoothstep(0.55, 0.9, bar) * 0.65);
      }
      // dorsolateral ridge: a pale band along the upper edge of each side of the back, a dark line just under it
      if (part === 1) {
        if (abs(az - 0.3) < 0.06 && n[1] > 0.4 && x < 0.3 && x > -0.7) c = mixc(c, [0.93, 0.8, 0.55], 0.85);
        else if (az > 0.34 && az < 0.42 && n[1] > 0.2 && n[1] < 0.55 && x < 0.3 && x > -0.7) c = mixc(c, C.dark, 0.55);
        // flanks darker with speckles
        if (n[1] < 0.35 && az > 0.25) c = mixc(c, C.dark, 0.2 + 0.25 * smoothstep(0.5, 0.8, w2));
      }
      // belly and throat: cream, on the lower normals
      const bel = (n[1] < -0.1 ? 1 : 0) * smoothstep(0.45, 0.1, y);
      c = mixc(c, C.belly, clamp01(bel + (n[1] < -0.45 ? 1 : 0)));
      if (headLike) {
        // the mask: from the snout through the eye to behind the eardrum, only on the sides; the cream lip stripe under it; the eardrum a round disc
        const side = smoothstep(0.1, 0.2, az);
        const mx = smoothstep(0.3, 0.4, x) * (1 - smoothstep(1.08, 1.16, x));
        const top = 0.88 - 0.4 * max(0, x - 0.9);
        const inM = side * mx * smoothstep(0.7, 0.73, y) * (1 - smoothstep(top, top + 0.03, y));
        c = mixc(c, C.mask, inM);
        const lipY = 0.675 - 0.03 * max(0, x - 0.9);
        if (side > 0.3 && x > 0.3 && abs(y - lipY) < 0.022 && x < 1.12) c = mixc(c, C.lip, 0.95);
        const ed = Math.hypot(x - 0.5, y - 0.84, az - 0.36);
        if (ed < 0.11 && n[2] * (z > 0 ? 1 : -1) > 0.3) c = mixc(c, [0.34, 0.2, 0.12], 0.85);
      }
    }
    // frozen: a frosted, slightly paler frog (markings stay visible) with a few sparkles; snow on the upper normals
    if (P.frozen > 0) {
      const fr = P.frozen * (0.3 + 0.3 * smoothstep(0.35, 0.75, noise3(x * 12, y * 12, z * 12, 17)));
      c = mixc(c, C.frost, fr * (part === 4 ? 0.05 : 0.3));
      if (w2 > 0.93) { h.er = 0.3 * P.frozen; h.eg = 0.34 * P.frozen; h.eb = 0.38 * P.frozen; }
      h.spec = Math.max(h.spec, 0.3 * P.frozen);
    }
    if (P.snow > 0 && part !== 4) {
      const sn = P.snow * smoothstep(0.35, 0.7, n[1] + 0.35 * (noise3(x * 7, y * 7, z * 7, 19) - 0.4));
      c = mixc(c, [0.95, 0.97, 1.0], clamp01(sn));
    }
    h.r = c[0]; h.g = c[1]; h.b = c[2];
  };

  return sdfObject({ map, bound: [-0.6, 0.6, 0, 3.0], origin: P.pos, scale: P.scale, material, castShadow: pose.castShadow !== false, id: pose.id || "woodfrog" });
}

export const meta = [
  { name: "sdfWoodfrog.frog", tags: ["3d", "sdf", "animal", "amphibian", "frog", "wood frog", "face", "rig"],
    params: { breath: "0-1", eye: "{open,look}", head: "{pitch,yaw}", crouch: "0-1", legs: "0-1 hind stretch", frozen: "0-1", snow: "0-1" },
    note: "sitting wood frog from photographs: squat body tipped nose-up, short blunt head with big golden-ringed bulging eyes, dark eye mask and cream lip stripe, ridges, hind legs folded in a Z that stretch for a hop; frosted state and snow dusting; frogPoint for snout, eyes, back" },
];
