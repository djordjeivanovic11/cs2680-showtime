// Shot group 9 (b9): the same quay in 1992, grey and empty. No ship, painted bays with nothing in them, gulls, one last red car rolling
// toward the quay road. At 3.6 s close on the car as it slows; at 6.4 s from the side: a striped barrier comes down across the road
// in front of it (the import ban, ledger L11), the car's nose dips and its lamps dim.
// Cuts: the empty quay (b9) / the last car (b9+3.6) / the barrier (b9+6.4).
import { sequence, layer } from "../../../../toolkits/pixel-space/runtime/index.js";
import { shot, frameInk, daySky, cam, ease, seg, lerp, bounce, OVERCAST } from "./common.js";
import { dockGround, crane, barrier, gull, DOCK } from "./worlds.js";
import { yugo, driver } from "./yugo.js";
import { B, LEN } from "./plan.js";

export const T_CAR = 3.6, T_BAR = 6.4, T_DROP = 6.6;
const GATE_Z = DOCK.z0 - 1.4;
export function lastPose(τ) {
  const u = ease.out(seg(τ, -0.5, T_BAR + 0.4));
  const z = lerp(DOCK.z0 + 15, GATE_Z + 3.0, u);
  const hit = τ - T_DROP - 0.45;                         // the arm lands
  const dip = hit > 0 ? bounce(seg(hit, 0, 1.0), 2) : 0;
  return { pos: [0, 0, z], yaw: Math.PI, spin: z / 0.3, bounce: 0.02 * Math.abs(Math.sin(τ * 6)) * (1 - u), pitch: 0.07 * dip + 0.02 * seg(hit, 0.6, 1.6), squash: 1 - 0.04 * seg(hit, 0.3, 2.2), lamps: lerp(0.8, 0.12, seg(hit, 0.2, 2.4)) };
}
export const armAt = (τ) => { const u = seg(τ, T_DROP, T_DROP + 0.45); return u * u + 0.06 * bounce(seg(τ, T_DROP + 0.45, T_DROP + 1.1), 2) * -1; };
export const wideCam = (τ) => { const p = lastPose(τ).pos; return cam([p[0] + 1, 3.0, p[2] - 4], lerp(27, 22, ease.out(seg(τ, 0, T_CAR))), 0.5 - 0.1 * seg(τ, 0, T_CAR), 0.16, 46); };
export const carCam = (τ) => { const p = lastPose(τ).pos; return cam([p[0], 1.0, p[2] - 0.6], lerp(8.6, 7.2, seg(τ, T_CAR, T_BAR)), Math.PI - 0.5 + 0.12 * seg(τ, T_CAR, T_BAR), 0.07, 38); };
export const barCam = (τ) => cam([-1.9, 0.6, GATE_Z + 2.2], lerp(10.6, 9.4, ease.out(seg(τ, T_BAR, LEN("b9")))), Math.PI - 1.0 - 0.1 * seg(τ, T_BAR, LEN("b9")), 0.1, 40);
export const quayCam = (τ) => (τ < T_CAR ? wideCam(τ) : τ < T_BAR ? carCam(τ) : barCam(τ));
function draw(g, t) {
  const τ = t - B("b9"), pose = lastPose(τ), sad = seg(τ, T_DROP + 0.4, T_DROP + 1.4);
  const gulls = [0, 1, 2, 3].map((i) => {
    const a = τ * 0.5 + i * 1.7, R = 9 + i * 3;
    return gull(i, t, { pos: [pose.pos[0] + 2 + R * Math.cos(a), 5.5 + i * 1.3 + 0.6 * Math.sin(a * 2), pose.pos[2] - 8 + R * 0.6 * Math.sin(a)], yaw: -a });
  });
  shot(g, {
    camera: quayCam(τ), sky: daySky(t, { grey: 1, hills: 0.6, sunAz: -0.6 }), ground: dockGround(t, { grey: 1, fill: 0 }), light: OVERCAST,
    objects: [crane({ pos: [34, 0, DOCK.edge + 6], id: "craneA" }), crane({ pos: [-52, 0, DOCK.edge + 6], id: "craneB" }), barrier({ pos: [-4.6, 0, GATE_Z], arm: armAt(τ), len: 9.2 }), gulls,
      yugo(pose), driver(pose, { face: { mood: sad > 0.3 ? "worry" : "happy", mouth: sad > 0.3 ? "frown" : "flat", open: 0.1, look: [0.2 * Math.sin(τ * 0.8), sad > 0.3 ? -0.2 : 0.1], blink: Math.abs(τ - T_DROP - 0.6) < 0.07 ? 1 : 0 }, head: { pitch: 0.2 * sad, yaw: 0.3 * Math.sin(τ * 0.7) * (1 - sad) } })],
    fog: { color: [0.8, 0.79, 0.78], density: 0.006, steps: 6 }, bloomK: 0.2, vig: 0.26,
  });
  frameInk(g.fb);
}
export default sequence({ id: "s06-quay92", span: ["b9"], layers: [layer("quay92", draw)] });
