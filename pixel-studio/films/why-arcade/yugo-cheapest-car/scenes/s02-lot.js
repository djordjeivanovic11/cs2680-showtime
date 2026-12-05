// Shot groups 2-3 (b2, b3): the sales boom, then the jokes.
// b2: from above the lot the car is parked at the showroom door and the buyers hop round it while two more cars roll in; at 2.6 s a
// long lens down the queue, which runs out of frame. b3: the car at a petrol pump, the pump's drums of digits rolling (the joke people
// told is quoted by the narrator); at 3.0 s head-on and low, laughter marks pop round the car (vector layer), it sinks on its springs
// and its lamps dim.
// Cuts: above the lot (b2) / down the queue (b2+2.6) / the pump (b3) / head-on (b3+3.0).
import { sequence, layer } from "../../../../toolkits/pixel-space/runtime/index.js";
import { shot, frameInk, daySky, lotGround, lotSet, queue, person, tree, cam, ease, seg, lerp, bounce, SUN, LOT } from "./common.js";
import { station, pump, PUMP } from "./worlds.js";
import { yugo, driver, carPoint } from "./yugo.js";
import { B } from "./plan.js";

export const T_QUEUE = 2.6, T_HEAD = 3.0;
const FOG = { color: [0.98, 0.9, 0.78], density: 0.006, steps: 6 };
// ---- b2 ----
export const PARK = { pos: [-2.0, 0, LOT.kerb + 3.4], yaw: 0.5 };
export const lotCam = (τ) => cam([PARK.pos[0] + 0.9, 0.9, PARK.pos[2] + 0.4], lerp(11.5, 10, ease.out(seg(τ, 0, T_QUEUE))), -0.25 + 0.12 * seg(τ, 0, T_QUEUE), 0.36, 40);
function drawLot(g, τ) {
  const pose = { ...PARK, bounce: 0.02 * Math.abs(Math.sin(τ * 6)), lamps: 0.5, card: true };
  const fans = [[-4.3, 1.2, 1.9], [-3.4, -1.9, 1.0], [0.0, -1.6, -0.6], [0.6, 1.6, -1.9], [-1.6, 2.6, 3.1]].map(([dx, dz, yaw], i) =>
    person(i + 1, τ, { pos: [PARK.pos[0] + dx + 1.2, 0, PARK.pos[2] + dz], yaw, act: i % 2 ? "wave" : "hop", lookAt: PARK.pos, id: `fan${i}` }));
  const c2 = { pos: [lerp(9.5, 3.4, ease.out(seg(τ, 0.2, 2.2))), 0, -3.2], yaw: -1.25, spin: τ * 6, bounce: 0.03 * Math.abs(Math.sin(τ * 8)), lamps: 0.7, id: "second" };
  const c3 = { pos: [lerp(14, 6.2, ease.out(seg(τ, 0.7, 2.6))), 0, 1.4], yaw: -1.35, spin: τ * 6, bounce: 0.03 * Math.abs(Math.cos(τ * 8)), lamps: 0.7, id: "third", paint: [0.96, 0.92, 0.82] };
  shot(g, {
    camera: lotCam(τ), sky: daySky(τ), ground: lotGround(), light: SUN,
    objects: [lotSet(τ), queue(τ, { lookAt: PARK.pos, act: (i) => (i % 2 ? "hop" : "wait") }), fans, yugo(pose), driver(pose, { face: { mood: "happy", mouth: "grin", open: 0.6 } }), yugo(c2), yugo(c3)],
    fog: FOG,
  });
  frameInk(g.fb);
}
export const lineCam = (τ) => cam([lerp(6, 9, seg(τ, T_QUEUE, 5.0)), 1.15, LOT.kerb + 0.9], 7.4, -1.25 + 0.1 * seg(τ, T_QUEUE, 5.0), 0.07, 30);
function drawLine(g, τ) {
  // the queue seen from its head: it runs along the showroom's glass and out of frame
  const wave = (i) => ((τ - T_QUEUE) * 5 - i * 0.6 > 0 && (τ - T_QUEUE) * 5 - i * 0.6 < 3 ? "hop" : "wait");
  shot(g, {
    camera: lineCam(τ), sky: daySky(τ), ground: lotGround(), light: SUN,
    objects: [lotSet(τ), queue(τ, { n: 20, lookAt: [-2, 1, -8], act: wave })],
    fog: FOG,
  });
  frameInk(g.fb);
}
// ---- b3 ----
const JOKE = (τ) => {
  const sink = ease.inOut(seg(τ, T_HEAD + 0.5, T_HEAD + 2.6));
  return { pos: [0, 0, 0], yaw: 0, squash: 1 - 0.08 * sink - 0.03 * bounce(seg(τ, 0, 0.8), 2), pitch: 0.02 * sink, lamps: τ < T_HEAD ? 0.5 : lerp(0.9, 0.05, sink), roll: 0.012 * Math.sin(τ * 2.2) };
};
export const pumpCam = (τ) => cam([0.8, 1.0, -0.5], lerp(9.4, 8.0, ease.out(seg(τ, 0, T_HEAD))), -0.95 + 0.25 * seg(τ, 0, T_HEAD), 0.16, 38);
export const headCam = (τ) => cam([0.5, 1.15, 0.6], lerp(8.8, 7.8, ease.out(seg(τ, T_HEAD, T_HEAD + 3.6))), 0.16 - 0.08 * seg(τ, T_HEAD, T_HEAD + 3.6), 0.0, 46);
function jokeShot(g, τ, camera) {
  const pose = JOKE(τ), sink = ease.inOut(seg(τ, T_HEAD + 0.5, T_HEAD + 2.6));
  const filler = carPoint(pose, [0.8, 0.8, -1.2]);
  shot(g, {
    camera, sky: daySky(τ + 40, { sunAz: 2.2 }), ground: lotGround({ seed: 9 }), light: SUN,
    objects: [station(), pump(τ, { to: τ < T_HEAD + 0.2 ? filler : null, rate: τ < T_HEAD ? 1 : 0.15 }), pump(τ, { pos: [PUMP.x, 0.18, PUMP.z + 2.6], rate: τ < T_HEAD ? 1 : 0.15, id: "pump2" }),
      yugo(pose), driver(pose, { face: { mood: sink > 0.3 ? "worry" : "happy", mouth: sink > 0.3 ? "frown" : "smile", open: 0.2, look: [0, sink > 0.3 ? -0.3 : 0], blink: Math.abs(τ - T_HEAD - 1.4) < 0.06 ? 1 : 0 }, head: { pitch: 0.25 * sink, yaw: τ < T_HEAD ? 0.5 : 0 } }),
      person(3, τ, { pos: [PUMP.x + 0.1, 0.18, PUMP.z - 1.5], yaw: 0.3, act: "wait", lookAt: [0, 1, -1], id: "attendant" }),
      tree({ pos: [-12, 0, -16], h: 8, seed: 3, id: "t1" }), tree({ pos: [12, 0, -15], h: 7, seed: 6, id: "t2" }), tree({ pos: [-9, 0, 9], h: 6.5, seed: 9, id: "t3" })],
    fog: FOG,
  });
  frameInk(g.fb);
}
export const jokePose = JOKE;
export default [
  sequence({ id: "s02-lot", span: ["b2"], layers: [layer("lot", (g, t) => { const τ = t - B("b2"); if (τ < T_QUEUE) drawLot(g, τ); else drawLine(g, τ); })] }),
  sequence({ id: "s02-joke", span: ["b3"], layers: [layer("joke", (g, t) => { const τ = t - B("b3"); jokeShot(g, τ, τ < T_HEAD ? pumpCam(τ) : headCam(τ)); })] }),
];
export const shots = { drawLot, drawLine, jokeShot };
