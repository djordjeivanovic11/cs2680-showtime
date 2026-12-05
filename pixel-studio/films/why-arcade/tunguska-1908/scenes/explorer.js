// The film's hero: "the searcher", a small explorer in a fur hat with ear flaps, big round glasses, a red scarf, a quilted blue coat and
// a pack with a rolled map on top. Film-local rig (one SDF object): the body turns (yaw), the head turns, nods and tilts on the neck,
// both arms raise and swing, the legs step (walk), the chest breathes (bob), the ear flaps sway, and the face (kit faceLayer) blinks,
// looks and changes mood behind the glasses. Not a portrait of anyone on the 1927 expedition (research/ledger.md, stylised).
import { sdfObject, sdCapsule, sdRoundCone, sdSphere, sdEllipsoid, sdRoundBox, sdCylinder, sdTorus, sdBox, smin, setPart, faceLayer, noise3, mix, smoothstep }
  from "../../../../toolkits/pixel-space/kit/sdf.js";

const { sin, cos, abs, min, max, floor, sqrt, PI } = Math;
const COAT = 1, LEG = 2, BOOT = 3, MITT = 4, SCARF = 5, SKIN = 6, FUR = 7, RIM = 8, PACK = 9, PAPER = 10, WOOD = 11, IRON = 12, GLASS = 13, BOOK = 14;
const NECK = [0, 0.86, 0], HEAD_Y = 0.27, HR = 0.3, ARM = 0.36;
const DEF_ARM = { raise: 0.15, swing: 0.25 };

function frame(pose) {
  const yaw = pose.yaw || 0, hd = pose.head || {};
  const cy = cos(yaw), sy = sin(yaw);
  const hy = hd.yaw || 0, hp = hd.pitch || 0, ht = hd.tilt || 0;
  return { cy, sy, chy: cos(hy), shy: sin(hy), chp: cos(hp), shp: sin(hp), cht: cos(ht), sht: sin(ht) };
}
function handOf(pose, k) {
  const a = { ...DEF_ARM, ...((pose.arms || {})[k] || {}) }, s = k === "l" ? -1 : 1, bob = pose.bob || 0;
  const co = cos(a.swing), so = sin(a.swing);
  return [s * (0.25 + ARM * so), 0.74 + bob - ARM * cos(a.raise) * co, ARM * sin(a.raise) * co + (a.fwd || 0)];
}
const toWorld = (pose, p) => { const f = frame(pose), s = pose.scale || 1, o = pose.pos || [0, 0, 0]; return [o[0] + (p[0] * f.cy + p[2] * f.sy) * s, o[1] + p[1] * s, o[2] + (-p[0] * f.sy + p[2] * f.cy) * s]; };
/** World position of a mitt ("l" | "r"). */
export const explorerHand = (pose = {}, k = "r") => toWorld(pose, handOf(pose, k));
/** World position between the eyes (on the glasses). */
export function explorerEye(pose = {}) {
  const f = frame(pose), bob = pose.bob || 0;
  let x = 0, y = HEAD_Y, z = HR;                       // head-local -> body-local: tilt (z), pitch (x), yaw (y)
  let t = x * f.cht - y * f.sht; y = x * f.sht + y * f.cht; x = t;
  t = y * f.chp + z * f.shp; z = -y * f.shp + z * f.chp; y = t;      // pitch > 0 looks up
  t = x * f.chy + z * f.shy; z = -x * f.shy + z * f.chy; x = t;
  return toWorld(pose, [NECK[0] + x, NECK[1] + bob + y, NECK[2] + z]);
}

/**
 * pose: { pos, yaw (0 faces +z), scale, head: { yaw, pitch (up +), tilt }, face: { mood, look, blink, mouth }, arms: { l: { raise, swing, fwd }, r },
 *         walk (phase, rad; 0 = standing), bob (m), flap (-1..1 ear-flap sway), hold: null | "spade" | "jar" | "notebook" | "sieve", id }
 */
export function explorer(pose = {}) {
  const f = frame(pose), bob = pose.bob || 0, flap = pose.flap || 0, hold = pose.hold || null;
  const face = { mood: "neutral", blink: 0, mouth: 0, look: [0, 0], ...(pose.face || {}) };
  const hl = handOf(pose, "l"), hr = handOf(pose, "r");
  const w = pose.walk == null ? null : pose.walk, st = w == null ? 0 : sin(w), lift = w == null ? 0 : max(0, cos(w));
  const footL = [-0.11, 0.07 + 0.07 * lift, 0.03 + 0.13 * st], footR = [0.11, 0.07 + 0.07 * max(0, -cos(w || 0)) * (w == null ? 0 : 1), 0.03 - 0.13 * st];
  let hx = 0, hy = 0, hz = 0;
  const head = (x, y, z) => {                           // body-local -> head-local (inverse of explorerEye's turn)
    x -= NECK[0]; y -= NECK[1] + bob; z -= NECK[2];
    let t = x * f.chy - z * f.shy; z = x * f.shy + z * f.chy; x = t;
    t = y * f.chp - z * f.shp; z = y * f.shp + z * f.chp; y = t;
    t = x * f.cht + y * f.sht; y = -x * f.sht + y * f.cht; x = t;
    hx = x; hy = y - HEAD_Y; hz = z;
  };
  const map = (X, Y, Z) => {
    const x = X * f.cy - Z * f.sy, z = X * f.sy + Z * f.cy, y = Y, ax = abs(x);
    let p = COAT, d = sdRoundCone(x, y, z, 0, 0.42 + bob * 0.5, 0, 0, 0.76 + bob, 0, 0.27, 0.2);
    d = smin(d, sdTorus(x, y - 0.4, z, 0.25, 0.035), 0.04);                                   // the coat's hem
    let e = min(sdCapsule(x, y, z, -0.11, 0.4, 0, footL[0], footL[1] + 0.08, footL[2] - 0.03, 0.085), sdCapsule(x, y, z, 0.11, 0.4, 0, footR[0], footR[1] + 0.08, footR[2] - 0.03, 0.085)); if (e < d) { d = e; p = LEG; }
    e = min(sdEllipsoid(x - footL[0], y - footL[1], z - footL[2] - 0.04, 0.1, 0.075, 0.16), sdEllipsoid(x - footR[0], y - footR[1], z - footR[2] - 0.04, 0.1, 0.075, 0.16)); if (e < d) { d = e; p = BOOT; }
    e = min(sdRoundCone(x, y, z, -0.25, 0.74 + bob, 0, hl[0], hl[1], hl[2], 0.078, 0.066), sdRoundCone(x, y, z, 0.25, 0.74 + bob, 0, hr[0], hr[1], hr[2], 0.078, 0.066)); if (e < d) { d = e; p = COAT; }
    e = min(sdSphere(x - hl[0], y - hl[1], z - hl[2], 0.088), sdSphere(x - hr[0], y - hr[1], z - hr[2], 0.088)); if (e < d) { d = e; p = MITT; }
    e = min(sdTorus(x, y - 0.85 - bob, z, 0.16, 0.065), sdCapsule(x, y, z, -0.1, 0.84 + bob, 0.15, -0.14, 0.58 + bob, 0.25 + 0.02 * flap, 0.05)); if (e < d) { d = e; p = SCARF; }
    e = sdRoundBox(x, y - 0.64 - bob, z + 0.29, 0.2, 0.21, 0.1, 0.05); if (e < d) { d = e; p = PACK; }
    e = max(sqrt((y - 0.93 - bob) ** 2 + (z + 0.29) ** 2) - 0.062, ax - 0.3); if (e < d) { d = e; p = PAPER; }
    // the head, on the neck
    head(x, y, z);
    const ahx = abs(hx);
    e = sdSphere(hx, hy, hz, HR); if (e < d) { d = e; p = SKIN; }
    e = max(sdSphere(hx, hy, hz, HR + 0.04), 0.13 - hy);                // the fur hat's crown
    e = min(e, sdTorus(hx, hy - 0.155, hz, HR - 0.022, 0.058));                                    // its rolled fur band
    e = min(e, sdEllipsoid(ahx - (HR + 0.025) - 0.02 * abs(flap), hy + 0.08, hz - 0.02 + 0.03 * flap, 0.06, 0.2, 0.15));   // the ear flaps
    e = min(e, sdSphere(hx, hy - HR - 0.06, hz, 0.05));                                           // the tie on top
    if (e < d) { d = e; p = FUR; }
    const gx = ahx - 0.128, gy = hy + 0.035, q = sqrt(gx * gx + gy * gy) - 0.105;
    e = min(sqrt(q * q + (hz - 0.275) ** 2) - 0.017, max(sdCapsule(ahx, hy, hz, 0, -0.02, 0.29, 0.03, -0.02, 0.285, 0.014), -1));   // the glasses' rims and bridge
    e = min(e, sdCapsule(ahx, hy, hz, 0.23, -0.02, 0.26, 0.3, 0.0, 0.06, 0.012));                 // the arms of the glasses
    if (e < d) { d = e; p = RIM; }
    // what the right mitt holds
    if (hold === "spade") {
      // review 2026-11-14: the shaft runs from just above the mitt down to the blade, held out to the side, so it never crosses the face
      e = sdCapsule(x, y, z, hr[0] - 0.02, hr[1] + 0.1, hr[2] - 0.03, hr[0] + 0.06, hr[1] - 0.66, hr[2] + 0.2, 0.022); if (e < d) { d = e; p = WOOD; }
      e = sdRoundBox(x - hr[0] - 0.065, y - hr[1] + 0.78, z - hr[2] - 0.24, 0.085, 0.12, 0.012, 0.01); if (e < d) { d = e; p = IRON; }
    } else if (hold === "jar") {
      e = sdCylinder(x - hr[0], y - hr[1] - 0.17, z - hr[2], 0.075, 0.1) - 0.01; if (e < d) { d = e; p = GLASS; }
      e = sdCylinder(x - hr[0], y - hr[1] - 0.295, z - hr[2], 0.08, 0.022); if (e < d) { d = e; p = IRON; }
    } else if (hold === "sieve") {
      e = max(abs(sdCylinder(x - hr[0], y - hr[1] - 0.1, z - hr[2] - 0.08, 0.17, 0.035)) - 0.012, -1); if (e < d) { d = e; p = WOOD; }
    } else if (hold === "notebook") {
      const mx = (hl[0] + hr[0]) / 2, my = (hl[1] + hr[1]) / 2 + 0.06, mz = (hl[2] + hr[2]) / 2 + 0.03;
      e = sdRoundBox(x - mx, (y - my) * 0.8 + (z - mz) * 0.6, (z - mz) * 0.8 - (y - my) * 0.6, 0.2, 0.13, 0.015, 0.01); if (e < d) { d = e; p = BOOK; }
    }
    setPart(p); return d;
  };
  const material = (h) => {
    const x = h.lx * f.cy - h.lz * f.sy, z = h.lx * f.sy + h.lz * f.cy, y = h.ly;
    let c = [0.2, 0.36, 0.5];
    if (h.part === COAT) {                               // quilted: stitched diamonds, a belt, buttons down the front
      const u = (Math.atan2(x, z) * 0.27) / 0.09, v = y / 0.09, qa = abs(((u + v) % 1 + 1) % 1 - 0.5), qb = abs(((u - v) % 1 + 1) % 1 - 0.5);
      c = [0.2, 0.36, 0.5];
      if (min(qa, qb) < 0.07 && h.px < 0.03) c = [0.13, 0.25, 0.37];
      if (abs(y - 0.56 - bob) < 0.028 && abs(x) < 0.3 && sqrt(x * x + z * z) > 0.2) c = [0.36, 0.2, 0.08];
      if (z > 0 && abs(x) < 0.022 && y > 0.44 && y < 0.8 && floor((y - 0.44) / 0.045) % 2 === 0) c = [0.98, 0.84, 0.5];
      h.wrap = 0.2;
    } else if (h.part === LEG) c = [0.3, 0.24, 0.16];
    else if (h.part === BOOT) { c = y < 0.035 ? [0.1, 0.07, 0.05] : [0.22, 0.13, 0.07]; h.spec = 0.25; }
    else if (h.part === MITT) { c = [0.96, 0.9, 0.76]; if (noise3(x * 60, y * 60, z * 60, 3) > 0.62) c = [0.86, 0.78, 0.62]; }
    else if (h.part === SCARF) { c = floor(y * 34 + x * 6) % 3 === 0 ? [0.62, 0.12, 0.08] : [0.86, 0.22, 0.14]; h.wrap = 0.3; }
    else if (h.part === PACK) { c = [0.52, 0.46, 0.22]; if (abs(abs(x) - 0.1) < 0.022) c = [0.33, 0.2, 0.09]; if (abs(y - 0.7 - bob) < 0.018) c = [0.36, 0.3, 0.14]; }
    else if (h.part === PAPER) { c = [0.98, 0.93, 0.78]; if (abs(abs(x) - 0.2) < 0.018) c = [0.75, 0.2, 0.14]; if (abs(x) > 0.285) c = [0.8, 0.7, 0.5]; }
    else if (h.part === WOOD) c = [0.66, 0.46, 0.24];
    else if (h.part === IRON) { c = [0.5, 0.5, 0.5]; h.spec = 0.7; h.shin = 30; }
    else if (h.part === GLASS) { c = [0.86, 0.95, 0.92]; h.spec = 0.9; h.shin = 40; h.rim = 1.2; }
    else if (h.part === BOOK) { const bx = x - (hl[0] + hr[0]) / 2; c = (h.nz * f.cy + h.nx * f.sy) > -0.1 ? [0.4, 0.22, 0.1] : abs(bx) < 0.012 ? [0.7, 0.6, 0.44] : floor(y * 60) % 2 ? [0.99, 0.95, 0.84] : [0.86, 0.8, 0.66]; }
    else if (h.part === RIM) { c = [0.13, 0.08, 0.05]; h.spec = 0.5; }
    else if (h.part === FUR) {                           // fur: speckled tufts, darker in the folds, paler tips
      head(x, y, z);
      const n = noise3(hx * 70, hy * 34, hz * 70, 7), n2 = noise3(hx * 15, hy * 15, hz * 15, 2);
      c = [0.5, 0.33, 0.17];
      if (n > 0.64) c = [0.62, 0.43, 0.23]; else if (n < 0.3) c = [0.4, 0.26, 0.13];
      c = [c[0] * (0.85 + 0.3 * n2), c[1] * (0.85 + 0.3 * n2), c[2] * (0.85 + 0.3 * n2)];
      h.wrap = 0.35; h.rim = 0.8;
    } else if (h.part === SKIN) {
      head(x, y, z);
      c = [0.97, 0.78, 0.62];
      h.r = c[0]; h.g = c[1]; h.b = c[2]; h.wrap = 0.3;
      if (hz > 0.02) {
        const u = hx / HR, v = hy / HR, gx = abs(hx) - 0.128, gy = hy + 0.035;
        if (gx * gx + gy * gy < 0.098 ** 2) { h.r = mix(h.r, 1, 0.22); h.g = mix(h.g, 1, 0.22); h.b = mix(h.b, 0.95, 0.22); }   // the lenses lighten what is behind them
        faceLayer(h, u, v, { eyeX: 0.43, eyeY: -0.115, eyeW: 0.2, eyeH: 0.23, mood: face.mood, blink: face.blink, look: face.look, iris: [0.36, 0.24, 0.12], irisR: 0.74, slit: 0.5,
          nose: [0.9, 0.6, 0.48], noseY: -0.44, brow: 0, cheek: 1, mouthY: -0.62, mouthW: 0.17, mouth: face.mouth });
        const gl = (gx + 0.03) * 0.7 + (gy - 0.045);     // a glint on each lens
        if (gx * gx + gy * gy < 0.09 ** 2 && abs(gl) < 0.008 && gy > 0.01) { h.r = 1; h.g = 1; h.b = 1; }
      }
      return;
    }
    h.r = c[0]; h.g = c[1]; h.b = c[2];
  };
  return sdfObject({ id: pose.id || "searcher", origin: pose.pos || [0, 0, 0], scale: pose.scale || 1, bound: [0, 0.75, 0.05, hold === "spade" ? 1.35 : 1.12], map, material, minPx: 0.3 });
}
