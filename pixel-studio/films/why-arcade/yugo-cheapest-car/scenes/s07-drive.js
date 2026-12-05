// Shot group 10 (b10): the car outlasts its country. A bright avenue in Washington in 2010 (a labelled reconstruction, ledger L13): the
// red car trundles along past an iron fence, a lawn and a white house with columns, its driver grinning, people on the pavement
// waving. At 4.6 s front-on and low: the lamps bright again (the answer to the head-on shot at the petrol pump), the car bobbing.
// Cuts: past the house (b10) / front-on (b10+4.6).
import { sequence, layer } from "../../../../toolkits/pixel-space/runtime/index.js";
import { shot, frameInk, daySky, person, tree, cam, ease, seg, lerp, SUN } from "./common.js";
import { avenueGround, whiteHouse, ironFence, AVE } from "./worlds.js";
import { yugo, driver } from "./yugo.js";
import { B, LEN } from "./plan.js";

export const T_FRONT = 4.6;
export function drivePose(τ) {
  const x = lerp(6, -9.5, seg(τ, -0.5, LEN("b10") + 0.5));
  return { pos: [x, 0, -1.2], yaw: -Math.PI / 2, spin: -x / 0.3, bounce: 0.05 * Math.abs(Math.sin(τ * 7.5)), pitch: 0.015 * Math.sin(τ * 7.5), roll: 0.02 * Math.sin(τ * 3.7), lamps: τ < T_FRONT ? 0.7 : 1.0 };
}
export const sideCam = (τ) => { const p = drivePose(τ).pos; return cam([p[0] - 0.5, 2.5, p[2]], lerp(13.5, 12.5, seg(τ, 0, T_FRONT)), -0.3 + 0.18 * ease.inOut(seg(τ, 0, T_FRONT)), 0.05, 40); };
export const frontCam = (τ) => { const p = drivePose(τ).pos; return cam([p[0] - 0.3, 1.5, p[2]], lerp(8.4, 7.0, seg(τ, T_FRONT, LEN("b10"))), -0.62 + 0.14 * seg(τ, T_FRONT, LEN("b10")), 0.03, 40); };
export const driveCam = (τ) => (τ < T_FRONT ? sideCam(τ) : frontCam(τ));
function draw(g, t) {
  const τ = t - B("b10"), pose = drivePose(τ);
  // walkers stand clear of the stone posts (every 7 m), so no raised hand lines up with a post's ball
  const walkers = [[-3.2, 1], [-1.5, 4], [3.5, 2], [9, 5], [-12, 0]].map(([x, i], k) =>
    person(i, t, { pos: [x, 0.02, AVE.fence + 1.6 + (k % 2) * 0.7], yaw: 0, act: Math.abs(pose.pos[0] - x) < 5 ? (k % 2 ? "hop" : "wave") : "wait", lookAt: pose.pos, id: `walker${k}` }));
  shot(g, {
    camera: driveCam(τ), sky: daySky(t, { sunAz: 0.3, seed: 8 }), ground: avenueGround(), light: SUN,
    objects: [whiteHouse(), ironFence(), walkers,
      tree({ pos: [-9, 0, -15], h: 9, seed: 2, id: "ta" }), tree({ pos: [25, 0, -17], h: 9.5, seed: 5, id: "tb" }), tree({ pos: [-22, 0, -22], h: 10, seed: 7, id: "tc" }), tree({ pos: [37, 0, -26], h: 10, seed: 9, id: "td" }),
      yugo(pose), driver(pose, { face: { mood: "happy", mouth: "grin", open: 0.5 + 0.25 * Math.sin(τ * 5), blink: Math.abs(τ - 2.2) < 0.06 || Math.abs(τ - 6.4) < 0.06 ? 1 : 0, look: [0.2, 0] }, head: { yaw: τ < T_FRONT ? 0.7 : 0.4, tilt: 0.07 * Math.sin(τ * 3.7) } })],
    fog: { color: [0.98, 0.92, 0.8], density: 0.004, steps: 6 },
  });
  frameInk(g.fb);
}
export default sequence({ id: "s07-drive", span: ["b10"], layers: [layer("drive", draw)] });
