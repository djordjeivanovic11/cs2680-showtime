// A rigged 3D Greenland shark (Somniosus microcephalus) with a face, for the SDF renderer (kit/sdf.js), 2026-11-13 (Why Arcade
// "greenland-shark"). Real proportions: a thick cylindrical body, a short blunt rounded snout, two small dorsal fins of nearly
// equal size and no spines, small rounded pectoral fins low on the flanks, small pelvic and anal fins, a low-set tail whose
// upper lobe is longer than the lower, five short gill slits, tiny eyes set far forward on the sides, a short mouth near the
// front of the snout. Dark grey-brown above, paler grey below, a few pale scars. It swims with a slow side-to-side wave that
// grows toward the tail (sharks beat the tail sideways, never up and down).
// The face is stylised to read at phone size but sits where a real one does: the eye on the side of the head just in front
// of the first gill slit, the mouth line from the snout tip back along the side, a small upturn at the corner when `happy`.
// Optional `lens` 0-1: a pale glowing disc in the pupil (for the eye close-up: the lens whose core the film dates).
// Pure function of its pose: no clocks, no randomness (integer hashes only).
//
// Shark space: +x forward (the snout tip at x = 0.5, the tail's upper lobe tip at about x = -0.54), +y up, +z the shark's left;
// units are body lengths (the object's `scale` = the length in world units, e.g. 5 for a 502 cm shark in metres).
// pose = { pos [x,y,z], length (default 5), yaw, pitch (+ raises the snout), roll,  stroke (cycles), amp 0-1 (1 = a hard stroke),
//          bend -1..1 (turns the head to one side: a banking curve), face: { mood, blink 0-1, look [x,y] },
//          lens 0-1, skin: { back, belly, mottle, eye } }
// sharkPoint(pose, x, theta, out = 1) -> world point on the body at station x and angle theta around the section
//   (0 = top of the back, PI/2 = the shark's left flank, PI = the belly); sharkFrame(pose) -> (p) => world point of a shark-space point.
import { sdfObject, sdEllipsoid, sdRoundCone, smin, setPart, clamp01, mix, smoothstep, noise3, fbm3, lodFade, render3d } from "./sdf.js";
import { rotY, rotZ, rotX, mul3, tr3, ap3 } from "./sdf-assets.js";

const { sqrt, abs, max, min, sin, cos, PI, exp } = Math;
const TAU = PI * 2;

export const SHARK_SKINS = {
  greenland: { back: [0.36, 0.35, 0.35], belly: [0.55, 0.54, 0.52], mottle: [0.44, 0.43, 0.43], eye: [0.08, 0.06, 0.06], lip: [0.17, 0.16, 0.18] },
};

const PROF = [
  // x,     w,     h     (checked against side and three-quarter photos: a long cylinder, blunt rounded snout)
  [0.5, 0.0, 0.0],
  [0.49, 0.028, 0.024],
  [0.46, 0.046, 0.042],
  [0.4, 0.062, 0.058],
  [0.3, 0.074, 0.072],
  [0.18, 0.08, 0.08],
  [0.04, 0.078, 0.079],
  [-0.1, 0.066, 0.068],
  [-0.22, 0.05, 0.054],
  [-0.32, 0.034, 0.04],
  [-0.4, 0.021, 0.031],
  [-0.46, 0.015, 0.029],
  [-0.5, 0.01, 0.026],
];
const NT = 512, X0 = -0.5, X1 = 0.5;
const TW = new Float64Array(NT + 1), TH = new Float64Array(NT + 1);
(() => {
  for (let i = 0; i <= NT; i++) {
    const x = X0 + (X1 - X0) * (i / NT);
    let w = 0, h = 0;
    for (let k = 0; k < PROF.length - 1; k++) {
      const a = PROF[k], b = PROF[k + 1];
      if (x <= a[0] && x >= b[0]) {
        const u = (a[0] - x) / (a[0] - b[0]), s = u * u * (3 - 2 * u), m = 0.5 * u + 0.5 * s;
        w = a[1] + (b[1] - a[1]) * m; h = a[2] + (b[2] - a[2]) * m; break;
      }
    }
    // round the snout: an elliptic cap over the last 4% so the head ends blunt
    if (x > 0.46) { const c = sqrt(clamp01(1 - ((x - 0.46) / 0.04) ** 2)); w = 0.046 * c; h = 0.042 * c; }
    TW[i] = w; TH[i] = h;
  }
})();
function prof(x, out) {
  const f = (x - X0) / (X1 - X0) * NT;
  if (f <= 0) { out[0] = TW[0]; out[1] = TH[0]; return out; }
  if (f >= NT) { out[0] = TW[NT]; out[1] = TH[NT]; return out; }
  const i = f | 0, u = f - i;
  out[0] = TW[i] + (TW[i + 1] - TW[i]) * u; out[1] = TH[i] + (TH[i + 1] - TH[i]) * u;
  return out;
}
const BODY = 1, TAIL = 2, FIN = 3, EYE = 5;

function rigOf(pose) {
  const P = { pos: [0, 0, 0], length: 5, yaw: 0, pitch: 0, roll: 0, stroke: 0, amp: 0, bend: 0, lens: 0, ...pose };
  P.face = { mood: "calm", blink: 0, look: [0, 0], ...(pose.face || {}) };
  P.skin = { ...SHARK_SKINS.greenland, ...(pose.skin || {}) };
  P.R = mul3(rotY(P.yaw), mul3(rotZ(P.pitch), rotX(P.roll)));
  P.RT = tr3(P.R);
  const ph = P.stroke * TAU, A = 0.075 * P.amp;
  // the centre line's sideways offset zc(x) in body lengths: a wave that grows toward the tail, plus a banking bend
  P.zc = (x) => {
    let z = 0;
    if (x < 0.3) { const s = (0.3 - x) / 0.84; z += A * s * s * sin(ph - 3.6 * s); }
    z += P.bend * 0.3 * (0.3 - x) * (0.3 - x) * (x < 0.3 ? 1 : 0);
    return z;
  };
  return P;
}

export function sharkFrame(pose = {}) {
  const P = rigOf(pose), o = [0, 0, 0];
  return (p) => {
    ap3(P.R, p[0], p[1], p[2] + P.zc(p[0]), o);
    return [P.pos[0] + o[0] * P.length, P.pos[1] + o[1] * P.length, P.pos[2] + o[2] * P.length];
  };
}
export function sharkPoint(pose = {}, x = 0, theta = 0, out = 1) {
  const pr = prof(x, [0, 0]);
  return sharkFrame(pose)([x, cos(theta) * pr[1] * out, sin(theta) * pr[0] * out]);
}

function sdEll2(a, b, ra, rb) {
  const k0 = sqrt((a / ra) ** 2 + (b / rb) ** 2);
  const k1 = sqrt((a / (ra * ra)) ** 2 + (b / (rb * rb)) ** 2);
  return k1 > 1e-9 ? (k0 * (k0 - 1)) / k1 : -min(ra, rb);
}

export function greenlandShark(pose = {}) {
  const P = rigOf(pose), face = P.face, skin = P.skin;
  const mood = face.mood;
  let lid = mood === "wide" ? 1.15 : mood === "squint" ? 0.4 : mood === "happy" ? 0.7 : mood === "calm" ? 0.82 : 0.95;
  lid = mix(lid, 0, clamp01(face.blink));
  const pr = [0, 0], q = [0, 0, 0];
  const EX = 0.385; prof(EX, pr); const eyeY = pr[1] * 0.16, eyeZ = pr[0] * 0.86, ER = 0.0098;
  const D1 = -0.1, D2 = -0.29;

  const map = (lx, ly, lz) => {
    ap3(P.RT, lx, ly, lz, q);
    const x = q[0], y = q[1], z = q[2] - P.zc(q[0]);
    prof(x, pr);
    let d;
    if (x > 0.5) d = sqrt((x - 0.5) ** 2 + y * y + z * z);
    else if (x < -0.5) d = sqrt((x + 0.5) ** 2 + max(sdEll2(y, z, 0.026, 0.01), 0) ** 2);
    else d = sdEll2(y, z, max(pr[1], 1e-4), max(pr[0], 1e-4)) * 0.8;
    let pid = BODY;
    // tail: a low-set caudal fin, the upper lobe longer (a vertical blade in the x-y plane, thin in z)
    if (x < -0.36) {
      const up = sdRoundCone(x, y, z * 3.2, -0.44, 0.02, 0, -0.55, 0.115, 0, 0.036, 0.007) * 0.36;
      const lo = sdRoundCone(x, y, z * 3.2, -0.45, -0.014, 0, -0.52, -0.078, 0, 0.026, 0.006) * 0.36;
      const td = smin(up, lo, 0.012); if (td < d) pid = TAIL; d = smin(d, td, 0.01);
    }
    // two small dorsal fins
    for (const [fx, fh, fl] of [[D1, 0.036, 0.05], [D2, 0.028, 0.04]]) {
      if (x < fx + 0.06 && x > fx - 0.07 && y > 0) {
        prof(fx, pr); const base = pr[1] * 0.9;
        const fd = sdRoundCone(x, y, z * 3, fx + 0.025, base, 0, fx - fl * 0.5, base + fh, 0, 0.02, 0.006) * 0.38;
        if (fd < d) pid = FIN; d = smin(d, fd, 0.008);
      }
    }
    // pectoral fins: low on the flank, a rounded paddle drooping a little; pelvic and anal fins small and flat
    const az = abs(z);
    if (x > 0.04 && x < 0.3 && y < 0) {
      prof(0.14, pr);
      const droop = 0.3 * max(0, az - pr[0]);
      const fd = sdEllipsoid(x - 0.14, y + 0.05 + droop, az - (pr[0] + 0.012), 0.05, 0.008, 0.048) * 0.8;
      if (fd < d) pid = FIN; d = smin(d, fd, 0.01);
    }
    if (x > -0.16 && x < -0.02 && y < 0) { const fd = sdEllipsoid(x + 0.09, y + 0.062, az - 0.05, 0.03, 0.006, 0.03) * 0.8; if (fd < d) pid = FIN; d = smin(d, fd, 0.008); }
    if (x > -0.4 && x < -0.2 && y < 0) { const fd = sdEllipsoid(x + 0.3, y + 0.04, z, 0.032, 0.026, 0.006) * 0.8; if (fd < d) pid = FIN; d = smin(d, fd, 0.008); }
    // eyes: glossy beads in a soft socket
    if (x > EX - 0.03 && x < EX + 0.03) {
      for (const s of [-1, 1]) {
        if (s * z < 0) continue;
        prof(EX, pr);
        const e = sdEllipsoid(x - EX, y - eyeY, z - s * eyeZ, ER * 1.1, ER * max(0.18, lid), ER * 0.95);
        if (e < d) { d = e; pid = EYE; }
      }
    }
    setPart(pid);
    return d;
  };

  const material = (hh) => {
    const part = hh.part;
    ap3(P.RT, hh.lx, hh.ly, hh.lz, q);
    const x = q[0], z = q[2] - P.zc(q[0]), y = q[1];
    prof(x, pr);
    const w = max(pr[0], 1e-4), h = max(pr[1], 1e-4);
    const vside = clamp01(0.5 - 0.5 * (y / h));
    const bel = smoothstep(0.58, 0.8, vside + 0.04 * sin(x * 31));
    let r = mix(skin.back[0], skin.belly[0], bel), g = mix(skin.back[1], skin.belly[1], bel), b = mix(skin.back[2], skin.belly[2], bel);
    const fade = lodFade(1 / 220, hh.px / P.length);
    const m = fbm3(x * 40, y * 90, z * 90, 17, 2);
    if (m > 0.55) { const k = smoothstep(0.55, 0.7, m) * 0.6 * fade; r = mix(r, skin.mottle[0], k); g = mix(g, skin.mottle[1], k); b = mix(b, skin.mottle[2], k); }
    // small dark speckles all over the back and flanks (as in the photographs)
    const sp = noise3(x * 260, y * 420, z * 420, 33);
    if (sp > 0.72 && bel < 0.75) { const k = smoothstep(0.72, 0.8, sp) * 0.55 * fade; r *= 1 - k; g *= 1 - k; b *= 1 - k * 0.9; }
    // a few pale scars (thin bands across the flank)
    const sc = noise3(x * 55, y * 12, z * 12, 29);
    if (sc > 0.86 && bel < 0.6) { const k = 0.4 * fade; r = mix(r, 0.62, k); g = mix(g, 0.6, k); b = mix(b, 0.58, k); }
    hh.spec = 0.18; hh.shin = 18; hh.rim = 1.3; hh.wrap = 0.14;
    hh.ao = part === FIN || part === TAIL ? -1 : 1;
    if (part === EYE) {
      r = skin.eye[0]; g = skin.eye[1]; b = skin.eye[2]; hh.spec = 1; hh.shin = 90; hh.wrap = 0; hh.rim = 0.3;
      const ey = y - eyeY, ex = x - EX, lk = face.look || [0, 0];
      const dr = sqrt(ex * ex + ey * ey);
      if (P.lens > 0 && dr < ER * 0.62) { const k = P.lens; r = mix(r, 0.75, k); g = mix(g, 0.9, k); b = mix(b, 1.0, k); hh.er += 0.7 * k; hh.eg += 0.95 * k; hh.eb += 1.2 * k; }
      else if (lid > 0.3 && ex > 0.002 + lk[0] * 0.002 && ex < 0.0065 + lk[0] * 0.002 && ey > 0.002 + lk[1] * 0.002 && ey < 0.0068 + lk[1] * 0.002) { r = 1; g = 1; b = 0.97; hh.unlit = 1; }
      else if (dr < ER * 0.42) { r = 0.04; g = 0.03; b = 0.035; }
      else if (dr < ER * 0.9) { r = 0.62; g = 0.68; b = 0.7; hh.er += 0.1; hh.eg += 0.12; hh.eb += 0.13; }
      else { r = 0.18; g = 0.18; b = 0.2; }
    } else if (part === TAIL || part === FIN) {
      r = skin.back[0] * 0.92; g = skin.back[1] * 0.92; b = skin.back[2] * 0.93; hh.spec = 0.04; hh.rim = 0.7;
    }
    if (part === BODY) {
      const az = abs(z);
      // five short gill slits behind the eye
      if (az > w * 0.55 && y > -h * 0.5 && y < h * 0.45) {
        for (let i = 0; i < 5; i++) {
          const gx = 0.292 - i * 0.021;
          if (abs(x - gx) < 0.0016 && y > -h * 0.2 - 0.01 * (1 - i / 4) && y < h * 0.28) { r *= 0.35; g *= 0.35; b *= 0.38; hh.outlineMul = 0; }
        }
      }
      // two nostrils on the top of the snout
      if (x > 0.455 && x < 0.48 && y > h * 0.4) for (const s of [-1, 1]) { const dz = z - s * 0.012, dx = x - 0.468; if ((dx / 0.004) ** 2 + (dz / 0.003) ** 2 < 1) { r = 0.07; g = 0.06; b = 0.07; hh.outlineMul = 0; } }
      // the mouth line: from the snout's front back along the side, a slight upturn at the corner
      if (x > 0.405 && x < 0.488 && az > w * 0.4) {
        const u = clamp01((x - 0.405) / 0.083);
        const curl = mood === "happy" ? 0.5 : mood === "wide" ? -0.05 : 0.2;
        const my = -h * (0.42 + 0.1 * sin(u * PI * 0.5)) + h * curl * 0.5 * (1 - smoothstep(0, 0.2, u));
        if (abs(y - my) < 0.0022 + 0.001 * (1 - u)) { r = skin.lip[0]; g = skin.lip[1]; b = skin.lip[2]; hh.outlineMul = 0; hh.spec = 0.05; }
      }
      // eye socket ring and the upper lid
      if (x > EX - 0.03 && x < EX + 0.03 && az > w * 0.6) {
        const ey = y - eyeY, ex = x - EX, dr = sqrt(ex * ex + ey * ey);
        if (dr < ER * 2 && dr > ER * 0.95) { const k = 0.2 * (1 - smoothstep(ER * 1.3, ER * 2, dr)); r *= 1 - k; g *= 1 - k; b *= 1 - k * 0.8; }
        const lidY = ER * (max(0.18, lid) + 0.15);
        if (abs(ex) < ER * 1.3 && ey > 0 && abs(ey - lidY * (1 - (ex / (ER * 1.35)) ** 2)) < 0.0018) { r = skin.lip[0]; g = skin.lip[1]; b = skin.lip[2]; hh.outlineMul = 0; }
      }
    }
    hh.r = r; hh.g = g; hh.b = b;
  };
  return sdfObject({ map, bound: [0, 0, 0, 0.62 + 0.1 * P.amp + 0.2 * abs(P.bend)], origin: P.pos, scale: P.length, material, id: "gshark" + (pose.id || "") });
}

const demoScene = (obj, cam) => ({ camera: cam, light: { dir: [0.4, 0.9, 0.4] }, sky: () => [0.2, 0.3, 0.4], objects: [obj] });
export const meta = [
  {
    name: "sdfGreenlandShark.greenlandShark", tags: ["3d", "sdf", "animal", "rig", "character", "face", "shark", "sea", "ocean", "arctic"],
    params: { length: "world units", stroke: "tail-wave cycles", amp: "0-1", bend: "-1..1", face: "{mood,blink,look}", lens: "0-1 pale pupil glow" },
    demo: { w: 160, h: 100, draw: (g, t) => { render3d(g.fb, demoScene(greenlandShark({ length: 1, stroke: t * 0.3, amp: 0.8, face: { mood: "happy" } }), { pos: [0.2, 0.15, 0.85], target: [0, 0, 0], fov: 50 })); } },
  },
];
