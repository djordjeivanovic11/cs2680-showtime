// Shot group 1 (b1): the hook, and frame one. A small red hatchback bounces onto a sunny dealer's lot under strings of pennants, a white
// price card in its windscreen, its driver grinning; behind it the showroom and a queue of buyers at a rope. Low three-quarter view; the
// car lands on its springs at 0.4 s (the square's pop) and rolls toward the lens. At 2.9 s a cut to the queue's side: the buyers hop as
// the car rolls past them. The film's last frame is drawOpening at τ = 0 (the loop).
// Cuts: low three-quarter (0) / along the queue (2.9).
import { sequence, layer } from "../../../../toolkits/pixel-space/runtime/index.js";
import { shot, frameInk, daySky, lotGround, lotSet, queue, cam, ease, seg, lerp, bounce, SUN } from "./common.js";
import { yugo, driver } from "./yugo.js";
import { B } from "./plan.js";

export const CUT = 2.9;
/** The hero's pose on the lot at local time τ (τ < 0: still arriving, so the loop can come here). */
export function openPose(τ) {
  const roll = ease.out(seg(τ, -1.2, 2.6));
  const z = lerp(-4.8, 0.4, roll), x = lerp(3.2, 0.0, roll);
  // the hop: up off the kerb just before frame one (the loop arrives into it), down on its springs at 0.25 s, two rebounds
  const land = τ <= 0 ? ease.out(seg(τ, -0.35, 0)) : bounce(seg(τ, 0, 1.5), 3);
  return {
    pos: [x, 0, z], yaw: -0.6, bounce: 0.34 * land, squash: 1 - 0.1 * (τ > 0.25 ? bounce(seg(τ, 0.25, 0.9), 1) : 0),
    pitch: -0.07 * land + 0.04 * seg(τ, 2.0, 2.6) * (1 - seg(τ, 2.6, 3.4)), roll: 0.03 * Math.sin(τ * 3.3) * (1 - roll),
    spin: -(z + 4.8) / 0.26, steer: 0.1 * (1 - roll), lamps: 0.6, card: true,
  };
}
export function openCam(τ) {
  const p = openPose(τ).pos;
  const u = ease.out(seg(τ, -1.2, CUT));
  return cam([p[0] + 0.5, 0.75, p[2] + 0.1], lerp(9.4, 8.2, u), -0.3 - 0.06 * u, 0.07, 36);
}
const face = (τ) => ({ mood: "happy", mouth: "grin", open: 0.5 + 0.2 * Math.sin(τ * 6), blink: τ > 1.5 && τ < 1.62 ? 1 : 0, look: [0.2, 0] });
export function drawOpening(g, τ, camera = openCam(τ)) {
  const pose = openPose(τ);
  shot(g, {
    camera, sky: daySky(τ), ground: lotGround(), light: SUN,
    objects: [lotSet(τ), queue(τ, { lookAt: pose.pos, act: (i) => (i % 3 === 1 ? "hop" : i % 3 === 2 ? "wave" : "wait") }), yugo(pose), driver(pose, { face: face(τ), head: { yaw: 0.3, tilt: 0.06 * Math.sin(τ * 3) } })],
    fog: { color: [0.98, 0.9, 0.78], density: 0.006, steps: 6 },
  });
  frameInk(g.fb);
}
export const queueCam = (τ) => cam([lerp(6.4, 4.2, seg(τ, CUT, CUT + 2.8)), 1.05, -8.2], 8.2, 0.3 + 0.25 * seg(τ, CUT, CUT + 2.8), 0.06, 40);
function drawQueue(g, τ) {
  const x = lerp(10.5, 2.6, ease.inOut(seg(τ, CUT - 0.5, CUT + 3.0)));
  const pose = { pos: [x, 0, -6.6], yaw: -Math.PI / 2, bounce: 0.03 * Math.abs(Math.sin(τ * 7)), spin: x / 0.3, lamps: 0.6, card: true };
  shot(g, {
    camera: queueCam(τ), sky: daySky(τ), ground: lotGround(), light: SUN,
    objects: [lotSet(τ), queue(τ, { lookAt: pose.pos, act: (i) => (x < 2.4 + i * 1.45 + 2.2 ? "hop" : "wait") }), yugo(pose), driver(pose, { face: face(τ), head: { yaw: 0.9 } })],
    fog: { color: [0.98, 0.9, 0.78], density: 0.006, steps: 6 },
  });
  frameInk(g.fb);
}
export default sequence({
  id: "s01-hook", span: ["b1"],
  layers: [layer("hook", (g, t) => { const τ = t - B("b1"); if (τ < CUT) drawOpening(g, τ); else drawQueue(g, τ); })],
});
export const shots = { drawOpening, drawQueue };
