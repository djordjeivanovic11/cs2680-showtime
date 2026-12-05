// The film on its clock: for film time t, which place is on screen, where the camera is, what the panda and the machine are
// doing and what the wall, the board and the sign show. Every scene and the vector layer (art.js) read the shot from here, so
// the picture and its labels always agree.
import { B, V, END, LAND, percentAt } from "./plan.js";
import { cam, mixCam, seg, ease, lerp, clamp01, hash3, PH, TAG, WALL_Z, MACH_AT, PANDA_AT, PANDA_HEAD, BN, BS, BHALF, tiles, tileTop, machineRig, signPoint, sphereSet, C } from "./common.js";

const mod = (a, n) => ((a % n) + n) % n;
/** A blink every `every` seconds (0-1). */
const blinkAt = (τ, ph = 0, every = 2.9) => { const p = mod(τ + ph, every); return p < 0.16 ? Math.sin((Math.PI * p) / 0.16) : 0; };
/** Frame one's idle: the machine looks up at the wall (0), then round at the viewer (1), every 3.2 s. */
const LOOK_P = 3.2;
const lookAt = (τ) => { const p = mod(τ, LOOK_P); return p < LOOK_P / 2 ? 1 - ease.io2(seg(p, 0, 0.4)) : ease.io2(seg(p, LOOK_P / 2, LOOK_P / 2 + 0.4)); };
const machIdle = (τ, o = {}) => ({ yaw: 0.15, pitch: 0.05, lens: 1, blink: blinkAt(τ, 1.3), bar: 0.993, barG: 1, wig: Math.sin(τ * 2.1), ...o });
const pandaIdle = (τ, o = {}) => ({ head: { yaw: 0.4 * Math.sin(τ * 0.8), pitch: 0.28 + 0.1 * Math.sin(τ * 0.55 + 1), tilt: 0.1 * Math.sin(τ * 0.4) }, face: { mood: "puzzled", blink: blinkAt(τ, 0, 3.4), look: [0.3 * Math.sin(τ * 0.8), 0.4] }, ...o });
const AT_WALL = { yaw: -1.5, pitch: 0.55 };
const HOME_T = [-0.05, 1.46, -1.4]; // targets raised 2026-11-14 so the live number clears the right photo's face

// ---- b1 and the close: frame one
const wideCam = (τ) => cam([0, 1.72, -1.5], 4.5 - 0.9 * ease.out(seg(τ, 0, 3.6)), 0, 0.03);
const tagCam = (τ) => cam([0.0, 1.86, -1.9], lerp(3.9, 3.65, seg(τ, 3.6, 7.5)), 0.0, -0.03);
function opening(τ) {
  const k = lookAt(τ);
  return { place: "room", camera: τ < 3.6 ? wideCam(τ) : tagCam(τ), plate: 0.45, tags: [1, 1], card: "", pose: pandaIdle(τ), mach: machIdle(τ, { yaw: lerp(AT_WALL.yaw, 0.2, k), pitch: lerp(AT_WALL.pitch, 0.05, k) }), wallS: {} };
}

// ---- b2: the machine reads the photo
function read(t) {
  const v = V(t, "b2"), bar = percentAt(t) / 100, got = seg(v, 7.7, 8.0);
  if (v < 5.4) {
    const u = ease.io2(seg(v, 0, 5.4));
    return { place: "room", camera: cam([0.08, 1.86, -1.5], lerp(4.1, 3.8, u), lerp(0.42, 0.3, u), 0.02), tags: [0, 0], card: "", pose: pandaIdle(t, { face: { mood: "content", blink: blinkAt(t, 0, 3.4), look: [0, 0.2] } }),
      mach: machIdle(t, { ...AT_WALL, lens: 1 + 0.25 * Math.sin(v * 5) * seg(v, 1.4, 1.8), bar: 0, barG: 0 }), wallS: { scan: v > 1.4 && v < 5.0 ? mod((v - 1.4) / 1.8, 1) : -1 } };
  }
  const u = ease.out(seg(v, 5.4, 10));
  return { place: "room", camera: cam([MACH_AT[0] - 0.05, 0.92, MACH_AT[2]], lerp(1.95, 1.7, u), 0.28, 0.06), tags: [0, 0], card: v > 7.9 ? "panda" : "", cardA: got, pose: pandaIdle(t),
    mach: machIdle(t, { yaw: lerp(AT_WALL.yaw, 0.25, ease.io2(seg(v, 7.6, 8.1))), pitch: lerp(AT_WALL.pitch, 0.0, ease.io2(seg(v, 7.6, 8.1))), lens: 1 + 0.3 * got, bar, barG: 0, hop: 0.05 * Math.sin(Math.PI * seg(v, 7.9, 8.3)) }), wallS: {} };
}

// ---- b3: into the photo, which is a grid of numbers
const diveEnd = cam([PH.L[0], PH.L[1] + 0.07, WALL_Z], 1.15, 0, 0);
const topCam = (u) => cam([0, 0.1, lerp(0, 0.1, u)], lerp(5.4, 3.7, u), lerp(0, 0.22, u), lerp(1.5, 0.78, u), 38);
function grid(t) {
  const v = V(t, "b3");
  if (v < 1.5) { const u = ease.in(seg(v, 0, 1.5)); return { place: "room", camera: mixCam(cam([0.08, 1.62, -1.5], 3.2, 0.2, 0.02), diveEnd, u), tags: [0, 0], card: "", pose: pandaIdle(t), mach: machIdle(t, { ...AT_WALL, bar: 0.577, barG: 0 }), wallS: {} }; }
  const u = ease.io2(seg(v, 1.7, 4.2));
  return { place: "board", camera: topCam(u), rise: ease.io2(seg(v, 1.7, 3.3)), nudge: 0, chips: 0, numbers: seg(v, 3.0, 3.5), numN: 3 };
}

// ---- b4: every number one step up or down
const closeCam = (v) => cam([0.04, 0.16, 0.3], lerp(1.55, 1.42, ease.out(seg(v, 0, 5.6))), lerp(0.2, 0.1, seg(v, 0, 5.6)), 0.95, 38);
function nudge(t) {
  const v = V(t, "b4");
  return { place: "board", camera: closeCam(v), rise: 1, nudgeAt: (i, j) => ease.outBack(seg(v, 1.3 + 1.1 * hash3(i, j, 7, 3), 1.55 + 1.1 * hash3(i, j, 7, 3))), nudge: seg(v, 1.3, 2.65), chips: seg(v, 1.5, 2.6), numbers: 1, numN: 4, ticked: (i, j) => v > 1.42 + 1.1 * hash3(i, j, 7, 3) };
}

// ---- b5: the pushes add up
export const ADD_MACH = [0.05, -0.04, -1.62];
const addCam = (v) => cam([0, 0.66, -0.62], 5.0, lerp(0.16, -0.1, ease.io2(seg(v, 0, 7.5))), 0.46, 38);
const addMach = (t, o = {}) => ({ pos: ADD_MACH, yaw: 0.0, pitch: -0.42, lens: 1.15, blink: 0, wig: Math.sin(t * 5), ...o });
function add(t) {
  const v = V(t, "b5"), g = percentAt(t) / 100, gib = v >= 3.05;
  const mach = addMach(t, { bar: gib ? g : 0.577 * (1 - ease.io2(seg(v, 0.9, 2.9))), barG: gib ? 1 : 0, lens: 1.1 + 0.2 * seg(v, 3, 7) });
  // a grey bead leaves each tile and flies into the lens
  const T = tiles(), n = BN * BN, L = machineRig(mach).lens;
  const X = [], Y = [], Z = [], R = [];
  for (let k = 0; k < n; k++) {
    const i = k % BN, j = (k / BN) | 0, t0 = 0.5 + 5.6 * hash3(i, j, 5, 17), u = (v - t0) / 0.95;
    if (u <= 0 || u >= 1) continue;
    const a = tileTop(i, j, 1, 1), e = ease.io2(u), arc = Math.sin(Math.PI * u) * 0.55;
    X.push(lerp(a[0], L[0], e)); Y.push(lerp(a[1] + 0.02, L[1], e) + arc); Z.push(lerp(a[2], L[2], e)); R.push(0.034 * (1 - 0.5 * u));
  }
  const beads = sphereSet({ n: X.length, x: X, y: Y, z: Z, r: R, shadowOnGround: false, outline: false, material: (h) => { h.r = C.staticHi[0]; h.g = C.staticHi[1]; h.b = C.staticHi[2]; h.unlit = 1; h.er = 0.25; h.eg = 0.26; h.eb = 0.25; } });
  return { place: "board", camera: addCam(v), rise: 1, nudge: 1, chips: 1, numbers: 0, mach, spheres: X.length ? [beads] : [] };
}

// ---- b6: the answer flips (the number lands)
const flipCam = (v) => cam([0.04, 1.5, -1.5], lerp(5.0, 4.75, ease.out(seg(v, 0, 3.1))), -0.06, 0.03);
function flip(t) {
  const v = t - B("b6"), k = seg(t, LAND - 0.12, LAND + 0.14), pop = Math.exp(-Math.max(0, t - LAND) * 2.2) * seg(t, LAND - 0.1, LAND);
  return { place: "room", camera: flipCam(v), plate: 0.5, tags: [1, seg(t, LAND, LAND + 0.1)], card: "gibbon", cardA: seg(t, LAND, LAND + 0.1), wallS: { tagR: Math.cos(Math.PI * (1 - k)) },
    pose: { head: { yaw: 0.5 * ease.out(seg(v, 0.2, 0.5)), pitch: 0.4, tilt: 0.1 * pop }, face: { mood: "wide", mouth: 0.75 * seg(t, LAND, LAND + 0.15), blink: 0, look: [0, 0.6] } },
    mach: machIdle(t, { yaw: lerp(AT_WALL.yaw, 0.2, ease.io2(seg(t, LAND + 0.5, LAND + 1.0))), pitch: lerp(AT_WALL.pitch, 0.05, ease.io2(seg(t, LAND + 0.5, LAND + 1.0))), lens: 1 + 0.4 * pop, hop: 0.09 * pop, blink: 0, bar: 0.993, barG: 1 }) };
}

// ---- b7: nothing changed for you
const slideCam = (v) => { const u = ease.io2(seg(v, 0.6, 3.9)); return cam([lerp(PH.L[0] + 0.05, PH.R[0] - 0.05, u), PH.L[1] - 0.12, WALL_Z], 2.05, 0, 0); };
function same(t) {
  const v = V(t, "b8");
  if (v < 4.5) return { place: "room", camera: slideCam(v), tags: [1, 1], card: "gibbon", pose: pandaIdle(t), mach: machIdle(t, AT_WALL), wallS: {} };
  const k = ease.io2(seg(v, 5.0, 5.6));
  return { place: "room", camera: cam([PANDA_HEAD[0] + 0.1, 1.22, PANDA_HEAD[2]], lerp(2.5, 2.25, ease.out(seg(v, 4.5, 7.5))), -0.1, 0.05), tags: [1, 1], card: "gibbon", wallS: {},
    pose: { head: { yaw: 0.55 * (1 - k), pitch: lerp(0.45, 0.02, k), tilt: 0.3 * k }, face: { mood: "puzzled", blink: blinkAt(v, 2.2, 2.6), look: [0, 0.1] } }, mach: machIdle(t) };
}

// ---- b8: stickers on a stop sign
export const ROAD_MACH = [0.42, 0, 0.5];
function sign(t) {
  const v = V(t, "b9"), stick = clamp01((v - 0.9) / 0.45) + clamp01((v - 1.5) / 0.45) + clamp01((v - 2.1) / 0.45) + clamp01((v - 2.7) / 0.45);
  const read = seg(v, 5.3, 5.5), mach = { pos: ROAD_MACH, yaw: lerp(-0.75, 0.1, ease.io2(seg(v, 5.4, 5.9))), pitch: lerp(0.55, 0.05, ease.io2(seg(v, 5.4, 5.9))), lens: 1 + 0.3 * read, blink: blinkAt(v, 0.4), wig: Math.sin(t * 2.4), bar: 0.95 * ease.io2(seg(v, 4.3, 5.3)), barG: 1, hop: 0.05 * Math.sin(Math.PI * seg(v, 5.3, 5.7)) };
  if (v < 3.7) return { place: "road", camera: cam(signPoint(0, -0.12), lerp(3.1, 2.75, ease.out(seg(v, 0, 3.7))), 0.3, -0.06), stick, mach, sign: 1, card: "" };
  return { place: "road", camera: cam([0.06, 1.3, 0.1], lerp(3.2, 3.0, ease.out(seg(v, 3.7, 7.5))), -0.08, -0.02), stick, mach, sign: 1, card: "", says: read, note: seg(v, 3.9, 4.2) };
}

// ---- b9: it never sees a bear; it adds up numbers
function sum(t) {
  const v = V(t, "b10"), rise = 1 - ease.io2(seg(v, 0.4, 1.5)) + ease.io2(seg(v, 3.0, 4.2));
  return { place: "board", camera: cam([0, 0.62, -0.55], 5.0, lerp(-0.42, 0.36, ease.io2(seg(v, 0, 6.25))), lerp(0.95, 0.62, ease.io2(seg(v, 0.2, 5))), 38), rise, nudge: 1, chips: 0, numbers: 0,
    mach: addMach(t, { bar: 0.993, barG: 1, lens: 1, blink: blinkAt(v, 0.5), wig: Math.sin(t * 2) }), flat: 1 - rise };
}

// ---- b10: the room again
function recap(t) {
  // b10 was cut from 8.75 s to 5 s when the measured voice came in (2026-11-14): the same action, played 1.5x faster
  const v = (t - B("b10")) * 1.5;
  if (v < 4.3) {
    const a = ease.io2(seg(v, 0.3, 0.9)), b = ease.io2(seg(v, 2.5, 3.1));
    return { place: "room", camera: cam([0.05, 1.48, -1.4], lerp(5.3, 5.0, ease.out(seg(v, 0, 4.3))), 0.14, 0.03), tags: [1, 1], card: "gibbon", wallS: {},
      pose: { head: { yaw: lerp(0.55 * a, 1.0, b), pitch: lerp(0.5 * a, 0.05, b), tilt: 0.12 * b }, face: { mood: "puzzled", blink: blinkAt(v, 1.9, 2.7), look: [0, lerp(0.6, 0, b)] } },
      mach: machIdle(t, { yaw: lerp(AT_WALL.yaw, -1.1, b), pitch: lerp(AT_WALL.pitch, -0.12, b), lens: 1 + 0.2 * b }) };
  }
  const k = ease.io2(seg(v, 4.8, 5.6));
  return { place: "room", camera: cam(HOME_T, lerp(5.3, 5.5, ease.io2(seg(v, 4.3, 8.75))), -0.1, 0.03), tags: [1, 1], card: "gibbon", wallS: {},
    pose: { head: { yaw: 1.0 * (1 - k), pitch: lerp(0.05, -0.12, k) + 0.1 * Math.sin(Math.PI * seg(v, 5.6, 6.6)), tilt: 0.12 * (1 - k) }, face: { mood: v > 6.2 ? "content" : "sleepy", blink: blinkAt(v, 0.6, 2.7), look: [0, -0.1] }, recline: 0.25 * ease.io2(seg(v, 5.4, 6.4)) },
    mach: machIdle(t, { yaw: lerp(-1.1, 0.2, k), pitch: lerp(-0.12, 0.05, k) }) };
}

// ---- b11, b12: back to frame one
function home(t) {
  const τ = t - END, w = t - B("b11"), u = ease.io2(seg(w, 0.1, 2.6)), o = opening(τ), from = cam(HOME_T, 5.5, -0.1, 0.03);
  const pk = seg(w, 0, 1.6), q = pandaIdle(τ), rc = { head: { yaw: 1.0, pitch: 0.05, tilt: 0.12 } };
  return { ...o, camera: u >= 1 ? o.camera : mixCam(from, o.camera, u), plate: 0.45 * seg(w, 1.5, 2.6),
    pose: { head: { yaw: lerp(rc.head.yaw, q.head.yaw, pk), pitch: lerp(rc.head.pitch, q.head.pitch, pk), tilt: lerp(rc.head.tilt, q.head.tilt, pk) }, face: { ...q.face, mood: pk > 0.5 ? "puzzled" : "content" }, recline: 0 } };
}

/** The shot at film time t. */
export function shot(t) {
  if (t < B("b2")) return opening(t);
  if (t < B("b3")) return read(t);
  if (t < B("b4")) return grid(t);
  if (t < B("b5")) return nudge(t);
  if (t < B("b6")) return add(t);
  if (t < B("b8")) return flip(t);   // b6 the number, b7 the follow line: the same wall shot
  if (t < B("b9")) return same(t);
  if (t < B("b10")) return sign(t);
  if (t < B("b11")) return sum(t);
  return home(t);
}
