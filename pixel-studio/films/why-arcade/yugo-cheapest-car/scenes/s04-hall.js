// Shot groups 6-8 (b6, b7, b8): the factory hall, and the film's turn.
// b6: a line of body shells moves under hanging lamps (grey primer, then red) past workers in blue overalls; the camera pushes in on one
//     finished car on a turntable.
// b7: the car lifts off the turntable and comes apart in the air: the seats to one side, the bumpers and the dashboard to the other, the
//     engine and the wheels toward the lens; the shell stays. The vector layer names where each came from (ledger L9).
// b8: from above, the floor splits along dark seams and its pieces slide apart, each carrying its parts away from the shell; the lamps
//     go out one by one and the line stops. At 4.6 s, level with the stopped line: the last lamps go out over the shells.
// Cuts: the line (b6) / the push-in (b6+2.0) / the car apart (b7) / from above (b8) / along the stopped line (b8+4.6).
import { sequence, layer } from "../../../../toolkits/pixel-space/runtime/index.js";
import { shot, frameInk, person, cam, mixCam, ease, seg, lerp, clamp01 } from "./common.js";
import { hallGround, hallWall, hallSky, hangLamp, turntable, LAMPS, WORKERS, HALL, sectDir } from "./worlds.js";
import { yugo, carPoint } from "./yugo.js";
import { B, LEN } from "./plan.js";

export const T_PUSH = 2.0, T_LINE = 4.6;
const PRIMER = [0.74, 0.71, 0.68];
/** The hall's clock: `apart` 0-1 (the car's parts spread), `gap` 0-1 (the floor's pieces slid apart), `dark` 0-1, the line's travel. */
export function hallState(t) {
  const τ7 = t - B("b7"), τ8 = t - B("b8");
  const apart = ease.inOut(seg(τ7, 0.5, 2.6));
  const gap = ease.inOut(seg(τ8, 0.5, 4.4));
  const stop = seg(τ8, 0.3, 3.0);
  const run = t - B("b6");
  // the line's travel: steady, then slowing to a stop early in b8
  const travel = τ8 < 0.3 ? run * 1.1 : (B("b8") + 0.3 - B("b6")) * 1.1 + 1.1 * 2.7 * (stop - stop * stop / 2);
  return { apart, gap, travel, dark: 0.35 * seg(τ8, 2.4, T_LINE) + 0.65 * seg(τ8, T_LINE, 9.2), τ8, settle: ease.inOut(seg(τ8, 0.2, 2.2)) };
}
/** Lamp i's brightness: they go out one by one through b8, the far ones first, the one over the turntable last. */
const ORDER = [0, 3, 4, 1, 5, 2, 7, 6];
export function lampOn(i, τ8) {
  const k = ORDER.indexOf(i), at = 2.6 + k * 0.75;
  if (τ8 < at) return 1;
  const u = τ8 - at;
  return u < 0.36 ? (Math.floor(u * 22) % 2 ? 0.15 : 0.9) * (1 - u) : 0;                    // a flicker, then out
}
const LIGHT = (dark) => ({
  dir: [0.35, 0.86, 0.5], color: [lerp(1.2, 0.56, dark), lerp(1.08, 0.5, dark), lerp(0.9, 0.5, dark)], ambSky: [lerp(0.5, 0.26, dark), lerp(0.46, 0.25, dark), lerp(0.44, 0.27, dark)],
  ambGround: [lerp(0.5, 0.22, dark), lerp(0.38, 0.17, dark), lerp(0.32, 0.16, dark)], rimDir: [-0.6, 0.4, -0.6], rimColor: [1.0, 0.86, 0.7], shadowK: 5, bands: 3,
});
/** How far the floor's pieces slide (m). */
export const SLIDE = 2.0;
/**
 * Where each group of parts sits, in car space: spread in the air round the shell (`apart` 0-1, a tall layout for the tall frame), then
 * set down on its piece of floor (`settle` 0-1) and carried off with it (`gap` 0-1).
 */
export function partsAt(apart, gap, settle = 0) {
  const g = gap * SLIDE, [fx, fz] = sectDir(0), [rx, rz] = sectDir(1), [lx, lz] = sectDir(2);
  const mix3 = (a, b) => [lerp(a[0] * apart, b[0], settle), lerp(a[1] * apart, b[1], settle), lerp(a[2] * apart, b[2], settle)];
  return {
    shell: [0, 0, 0],
    seats: mix3([0, 1.75, -0.2], [-2.9 + g * lx, -0.45, 0.2 + g * lz]),
    plastic: mix3([2.1, 0.1, 0.9], [2.9 + g * rx, -0.45, 0.2 + g * rz]),
    engine: mix3([-2.1, 0.5, -0.2], [-0.9 + g * fx, -0.8, 2.3 + g * fz]),
    wheels: mix3([0, -0.25, 3.3], [0.6 + g * fx, -0.5, 3.6 + g * fz]),
  };
}
export const heroPose = (t) => {
  const { apart, gap, settle } = hallState(t), τ = t - B("b6");
  const lift = ease.inOut(seg(t - B("b7"), 0.1, 1.4)) * (1 - 0.75 * settle);
  return { pos: [0, 0.2 + 1.25 * lift + 0.04 * Math.sin(τ * 2.2) * lift, 0], yaw: 0.55 + 0.25 * Math.sin(τ * 0.5) * (1 - apart) * (1 - seg(t - B("b7"), -0.5, 0.3)) - 0.55 * ease.inOut(seg(t - B("b7"), -0.2, 1.2)), lamps: 0.7 * (1 - gap), parts: partsAt(apart, gap, settle), id: "hero" };
};
function hallObjects(t, { shells = 6, workers = true, noLamp = [] } = {}) {
  const st = hallState(t), out = [hallWall({ glow: 1 - 0.75 * st.dark }), turntable()];
  for (let i = 0; i < LAMPS.length; i++) if (!noLamp.includes(i)) out.push(hangLamp(i, lampOn(i, st.τ8)));
  const SP = 5.2;
  for (let i = 0; i < shells; i++) {
    const x = ((i * SP + st.travel) % (shells * SP)) - shells * SP / 2;
    out.push(yugo({ pos: [x, 0.42, HALL.lineZ], yaw: Math.PI / 2, lamps: 0, paint: x < -2.5 ? PRIMER : undefined, parts: { plastic: false, seats: false, wheels: false }, id: `shell${i}` }));
  }
  if (workers) {
    const look = st.dark > 0.2 ? [0, 9, -4] : null;
    out.push(person(0, t, { pos: [-5.2, 0, HALL.lineZ + 2.3], yaw: Math.PI, act: st.dark > 0.2 ? "wait" : "wave", look: WORKERS[0], lookAt: look, id: "w0" }));
    out.push(person(1, t, { pos: [4.6, 0, HALL.lineZ + 2.4], yaw: Math.PI - 0.3, act: "wait", look: WORKERS[1], lookAt: look || [0, 1, 0], id: "w1" }));
    out.push(person(2, t, { pos: [-1.2, 0, HALL.lineZ + 2.2], yaw: Math.PI + 0.4, act: "wait", look: WORKERS[2], lookAt: look, id: "w2" }));
  }
  out.push(yugo(heroPose(t)));
  return { st, out };
}
function hallShot(g, t, camera, opts = {}) {
  const { st, out } = hallObjects(t, opts);
  const gaps = [st.gap * SLIDE, st.gap * SLIDE, st.gap * SLIDE];
  const vx = camera.target[0] - camera.pos[0], vz = camera.target[2] - camera.pos[2], vl = Math.hypot(vx, vz) || 1;
  const el = Math.atan2(camera.pos[1] - camera.target[1], vl);
  shot(g, {
    camera, sky: hallSky(1 - 0.7 * st.dark), light: LIGHT(st.dark), objects: out,
    ground: hallGround({ gaps, lamps: (i) => lampOn(i, st.τ8), view: [vx / vl, vz / vl], wallK: clamp01(0.5 / Math.max(0.25, Math.tan(el))) * 1.6, move: st.travel }),
    fog: { color: [lerp(0.78, 0.2, st.dark), lerp(0.62, 0.13, st.dark), lerp(0.5, 0.13, st.dark)], density: 0.008, steps: 6 }, bloomK: 0.4, vig: 0.26,
  });
  frameInk(g.fb);
}
// the cameras (film time), shared with the vector layer
export const lineCam6 = (t) => { const τ = t - B("b6"); return cam([lerp(-2, 0, seg(τ, 0, T_PUSH)), 1.6, HALL.lineZ + 1], 11.5, -0.6 + 0.15 * seg(τ, 0, T_PUSH), 0.1, 44); };
export const pushCam = (t) => { const τ = t - B("b6"); return cam([0, 1.0, 0], lerp(10.5, 7.6, ease.out(seg(τ, T_PUSH, LEN("b6") + 0.4))), 0.2 - 0.2 * seg(τ, T_PUSH, LEN("b6")), 0.12, 40); };
export const apartCam = (t) => { const τ = t - B("b7"); return cam([0, lerp(1.0, 1.95, ease.inOut(seg(τ, 0, 1.6))), 0.8], lerp(7.6, 13.9, ease.inOut(seg(τ, 0.2, 2.6))) - 0.5 * seg(τ, 2.6, LEN("b7")), 0.0 + 0.1 * seg(τ, 0, LEN("b7")), lerp(0.12, 0.3, ease.inOut(seg(τ, 0.2, 2.6))), 40); };
export const aboveCam = (t) => { const τ = t - B("b8"); const k = ease.inOut(seg(τ, 0, 3.6)); return mixCam(apartCam(B("b8")), cam([0, 0, 0.6], lerp(23, 25, seg(τ, 0, T_LINE)), 0.1 + 0.1 * seg(τ, 0, T_LINE), 0.95, 40), k); };
export const stopCam = (t) => { const τ = t - B("b8"); return cam([lerp(-4.6, -2.6, seg(τ, T_LINE, LEN("b8"))), 1.15, HALL.lineZ + 0.5], lerp(11.5, 8.4, ease.inOut(seg(τ, T_LINE, LEN("b8")))), 0.95 - 0.12 * seg(τ, T_LINE, LEN("b8")), 0.15, 44); };
export function hallCam(t) {
  if (t < B("b6") + T_PUSH) return lineCam6(t);
  if (t < B("b7")) return pushCam(t);
  if (t < B("b8")) return apartCam(t);
  if (t < B("b8") + T_LINE) return aboveCam(t);
  return stopCam(t);
}
const draw = (g, t) => hallShot(g, t, hallCam(t), { noLamp: t >= B("b6") + T_PUSH && t < B("b8") + T_LINE ? [4, 5, 6, 7] : [] });
export default [
  sequence({ id: "s04-hall", span: ["b6"], layers: [layer("hall", draw)] }),
  sequence({ id: "s04-apart", span: ["b7"], layers: [layer("apart", draw)] }),
  sequence({ id: "s04-break", span: ["b8"], layers: [layer("break", draw)] }),
];
export { carPoint };
