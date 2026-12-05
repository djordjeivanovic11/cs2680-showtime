// Shot groups 4-5 (b4, b5): the dock, and the number. A red-hulled ship at a quay, its ramp down; red cars drive off in a stream and park
// in bays while the meter counts what the importer said it sold in 1986. A: quay level, the cars coming down the ramp toward the lens;
// B (b4+1.9): the camera cranes up and back as the bays fill; b5: held high over the quay, cars in rows to the horizon: 35,959 lands.
// Cuts: the ramp (b4) / the crane up (b4+1.9) / the field from above (b5).
import { sequence, layer } from "../../../../toolkits/pixel-space/runtime/index.js";
import { shot, frameInk, daySky, cam, mixCam, ease, seg, lerp, hash3, SUN } from "./common.js";
import { dockGround, carField, ship, crane, DOCK } from "./worlds.js";
import { yugo } from "./yugo.js";
import { B, LEN, soldAt, SOLD } from "./plan.js";

export const T_CRANE = 1.9;
/** How full the bays are (0-1) at film time t: it follows the meter. */
export const fillAt = (t) => soldAt(t) / SOLD;
/** Is bay (ix, iz) full when the field is `f` full? Bays fill outward from the ramp. */
export function bayFull(f) {
  return (ix, iz) => {
    const x = DOCK.x0 + (ix + 0.5) * DOCK.bayX, z = DOCK.z0 + (iz + 0.5) * DOCK.bayZ;
    if (iz < 5 && Math.abs(x - DOCK.ramp) < 7.5) return false;   // the lane from the ramp stays clear: the moving cars drive through it
    const d = Math.hypot((x - DOCK.ramp) * 0.5, z - DOCK.z0) / 240 + hash3(ix, iz, 5, 2) * 0.03;
    return d < f * f * 1.03 + 0.012;
  };
}
/** The cars still moving: a stream from the ramp's foot fanning out to the bays. */
function stream(τ, n = 3) {
  // every car runs the same path at the same speed until the fan (u 0.4), a third of the path apart (about 7 m, so 3.5 m
  // of clear quay between bumpers); each then fans out sideways before it drifts on toward its own row, so none ever touch
  const out = [];
  for (let i = 0; i < n; i++) {
    const u = ((τ * 0.34 + i / n) % 1 + 1) % 1;
    const fan = ease.inOut(seg(u, 0.4, 1));
    const x = DOCK.ramp + lerp(0, (i % 2 ? 1 : -1) * (2.5 + i * 1.6), fan);
    const z = lerp(DOCK.edge + 2.5, DOCK.z0 + 16, u) + i * 2.5 * fan;
    const y = Math.max(0, 1.9 * (1 - u * 5));
    out.push(yugo({ pos: [x, y, z], yaw: (i % 2 ? 0.25 : -0.25) * seg(u, 0.4, 0.8) * (1 - seg(u, 0.85, 1)), pitch: u < 0.2 ? 0.3 : 0, spin: -z / 0.3, bounce: 0.03 * Math.abs(Math.sin(τ * 9 + i)), lamps: 0.9, id: `s${i}` }));
  }
  return out;
}
const RAMP_CAM = (τ) => cam([DOCK.ramp + 1.5, 4.5, DOCK.z0 + 2], lerp(30, 27, seg(τ, 0, T_CRANE)), 0.38 + 0.05 * τ, 0.1, 46);
const HIGH_CAM = (k) => cam([DOCK.ramp + 6 + 8 * k, 6, DOCK.z0 + 20 + 16 * k], lerp(60, 84, k), 0.5 + 0.12 * k, lerp(0.26, 0.2, k), 46);
function dockShot(g, t, camera, { cars = [] } = {}) {
  const f = fillAt(t);
  shot(g, {
    camera, sky: daySky(t, { hills: 0.6, sunAz: -0.6 }), ground: dockGround(t, { fill: f * f }), light: SUN,
    objects: [ship({}), crane({ pos: [34, 0, DOCK.edge + 6], id: "craneA" }), crane({ pos: [-52, 0, DOCK.edge + 6], id: "craneB" }), carField({ filled: bayFull(f), near: [camera.target[0], camera.target[2]], radius: 150 }), cars],
    fog: { color: [0.96, 0.9, 0.8], density: 0.0032, steps: 6 }, bloomK: 0.25,
  });
  frameInk(g.fb);
}
function drawRamp(g, τ) { dockShot(g, B("b4") + τ, RAMP_CAM(τ), { cars: stream(τ, 3) }); }
function drawCrane(g, τ) {
  const k = ease.inOut(seg(τ, T_CRANE, LEN("b4") + 0.6));
  dockShot(g, B("b4") + τ, mixCam(cam([DOCK.ramp + 2, 1, DOCK.z0 + 8], 26, 0.42, 0.24, 44), HIGH_CAM(0), k), { cars: stream(τ, 3) });
}
export function drawField(g, τ) { dockShot(g, B("b5") + τ, HIGH_CAM(ease.out(seg(τ, 0, LEN("b5")))), { cars: stream(τ + 9, 3) }); }
export default [
  sequence({ id: "s03-dock", span: ["b4"], layers: [layer("dock", (g, t) => { const τ = t - B("b4"); if (τ < T_CRANE) drawRamp(g, τ); else drawCrane(g, τ); })] }),
  sequence({ id: "s03-number", span: ["b5"], layers: [layer("number", (g, t) => drawField(g, t - B("b5")))] }),
];
export const shots = { drawRamp, drawCrane, drawField };
