// The dusk highway (b1-b2, b13-b17): three lanes, each the ring model unrolled (common.js), so the stop-and-go bands are the
// same physics as the ring. Shots:
//   b1 frame one: chase view behind the yellow car as the brake lamps ahead stack up and it stops
//   b2 the camera lifts and flies forward over the queue to the jam's front: cars pulling away into empty road
//   b13 high above: red bands slide backward down the road while cars stream forward through them
//   b14 behind the yellow car again, craning up to the long line of lamps ahead
//   b15 over the road, the camera drifting back with one band (the wave stays under us, the cars pass through it)
//   b16-b17 home: the yellow car arrives into frame one's exact pose (the loop); the close holds frame one.
import { sequence, layer } from "../../../../toolkits/pixel-space/runtime/index.js";
import { shot, frameInk, duskSky, hwGround, hwSide, hwCars, heroZ, cam, ease, seg, lerp, DUSK } from "./common.js";
import { B, LEN } from "./plan.js";
import { jamCentre, RING } from "./sim.js";
import { LANES, HW_S0 } from "./common.js";
/** The middle lane's jam (highway z) at shot time τ, in the 230 m tile nearest `near`. */
export function jamZ(τ, near, lane = 1) { const L = LANES[lane]; let z = (jamCentre(HW_S0 + τ + L.ds) ?? 0) + L.dz; return z + RING * Math.round((near - z) / RING); }

const { PI } = Math;
export function openCam(τ) {
  const hz = heroZ(τ);
  const u = ease.inOut(seg(τ, 3.0, 6.0));
  return cam([0.3 + 1.0 * u, 0.4, hz + lerp(-2.0, 58, u)], lerp(17, 38, u), PI - 0.2 + 0.1 * u, lerp(0.42, 0.66, u), 40);
}
export function drawOpening(g, τ, camera = openCam(τ)) {
  const hz = heroZ(τ), far = hz + (τ > 2.5 ? 200 : 150);
  shot(g, {
    camera, sky: duskSky(), ground: hwGround(τ, { near: hz + 40, span: 130 }), light: DUSK,
    objects: [hwSide(), hwCars(τ, hz - 30, far)],
    fog: { color: [0.62, 0.6, 0.66], density: 0.006, steps: 6 }, bloomK: 0.5, vig: 0.24,
  });
  frameInk(g.fb);
}
const T13 = 22, T14 = 4, T15 = 30;            // the highway clock (τ) at the start of b13, b14 and b15
const Z13 = () => jamZ(T13 + 2.6, heroZ(T13) + 40);
export const aerialCam = (τ) => { const z = Z13(); return cam([0, 0, z], 88, PI - 0.5 + 0.015 * (τ - T13), 1.05, 38); };
export const craneCam = (τ) => { const hz = heroZ(τ), u = ease.inOut(seg(τ, T14, T14 + LEN("b13"))); return cam([0.3, 0.6, hz + lerp(-1, -3, u)], lerp(17, 46, u), PI - 0.15 + 0.1 * u, lerp(0.42, 0.75, u), 40); };
const Z15 = (τ) => jamZ(T15, heroZ(T15) + 60) + 8 - 5.9 * (τ - T15);
export const waveCam = (τ) => { const z = Z15(τ); return cam([0, 0, z], 80, PI - 0.95, 0.95, 38); };
function drawAt(g, τ, camera, z0, z1, near) {
  shot(g, {
    camera, sky: duskSky(), ground: hwGround(τ, { near, span: 160 }), light: DUSK,
    objects: [hwSide(), hwCars(τ, z0, z1)],
    fog: { color: [0.5, 0.52, 0.62], density: 0.0016, steps: 6 }, bloomK: 0.5, vig: 0.24,
  });
  frameInk(g.fb);
}
function draw(g, t) {
  if (t < B("b3")) return drawOpening(g, t);
  if (t < B("b13")) { const τ = T13 + t - B("b12"), z = Z13(); return drawAt(g, τ, aerialCam(τ), z - 150, z + 170, z); }
  if (t < B("b14")) { const τ = T14 + t - B("b13"), hz = heroZ(τ); return drawAt(g, τ, craneCam(τ), hz - 30, hz + 200, hz + 50); }
  if (t < B("b15")) { const τ = T15 + t - B("b14"), z = Z15(τ); return drawAt(g, τ, waveCam(τ), z - 90, z + 120, z); }
  return drawOpening(g, Math.min(0, t - B("b16")));
}
export const opening = sequence({ id: "hw-open", span: ["b1"], layers: [layer("hw", draw)] });
export const later = sequence({ id: "hw-late", span: ["b12"], layers: [layer("hw", draw)] });
