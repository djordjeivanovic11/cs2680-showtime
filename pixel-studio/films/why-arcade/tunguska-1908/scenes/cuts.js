// Where each beat cuts between its shots (a fraction of the beat, so the cut moves with the measured narration), and the cameras that
// both the picture (scenes/s*.js) and the vector labels (scenes/art.js) need.
import { B, LEN } from "./plan.js";
import { cam, lerp, lerp3, ease, seg, HERO_HOME, PIT, TABLE, CAMP, BURST_Y } from "./common.js";

export const CUT = { b3: 0.64, b4: 0, b5: 0.5, b6: 0.56, b9: 0.3, b10: 0.72 };
export const at = (id, f) => B(id) + LEN(id) * f;
const HH = [HERO_HOME[0], HERO_HOME[1] + 1.15, HERO_HOME[2]];

/** b1 (and the last shot): an orbit round the searcher on the big trunk; τ is seconds from the film's start (negative: before it). */
export const openCam = (τ) => { const u = ease.inOut(seg(τ, 0.2, 6.2)); return cam(HH, lerp(6.6, 5.2, u), lerp(1.0, 0.2, u), lerp(0.16, 0.1, u), 46); };
/** b3: the camp, the searcher digging in front of the tent. */
export const campCam = (t) => { const u = ease.out(seg(t, B("b3"), B("b3") + 5)); return cam([PIT[0] + 0.7, 0.55, PIT[1] - 0.2], lerp(9.6, 8.0, u), lerp(0.3, 0.12, u), 0.3, 46); };   // review 2026-11-14: looking down a little, so the pit and the spade sit above the bottom band
/** b4, second shot: up from the searcher on the trunk until the fallen trunks read as lines, all pointing one way. */
export const craneCam = (t) => {
  const u = ease.inOut(seg(t, at("b4", CUT.b4), B("b5") - 0.2));
  return { pos: lerp3([HH[0] + 2.2, HH[1] + 0.6, HH[2] + 4.6], [HH[0] + 5, 27, HH[2] + 19], u), target: lerp3(HH, [1, 0, 46], u), fov: 48 };
};
/** b7: over the map table. */
export const tableCam = (t) => { const u = ease.out(seg(t, B("b7"), B("b7") + 3.5)); return cam([TABLE[0], 1.05, TABLE[1] - 0.1], lerp(4.1, 3.7, u), lerp(0.1, 0, u), 0.62, 46); };
/** b6, first shot: high over the fallen area (1 unit = 1 km). */
export const aerialCam = (t) => { const u = seg(t, B("b6"), at("b6", CUT.b6)); return { pos: [lerp(-6, 4, u), lerp(50, 44, u), lerp(84, 76, u)], target: [0, 12, -10], fov: 50 }; };
/** b9: from the searcher in the middle, up the bare trunks to the sky. */
export const tiltCam = (t) => {
  const u = ease.inOut(seg(t, B("b9") + 0.7, at("b9", CUT.b9) + 0.9));
  return { pos: lerp3([2.0, 1.5, 7.6], [1.2, 1.2, 7.2], u), target: lerp3([0, 1.9, 2], [0, 15, -6], u), fov: 54 };
};
/** b10: the model forest from the side. */
export const blastCam = (t) => { const u = ease.out(seg(t, B("b10"), B("b10") + 4)); return { pos: [lerp(-5, 0, u), lerp(34, 38, u), lerp(58, 64, u)], target: [0, lerp(8, 6, u), 0], fov: 52 }; };
export const BURST = [0, BURST_Y, 0];
/** b9, second shot: low and wide, the burst high over the model forest, the blast coming down under it. */
export const airCam = () => ({ pos: [-8, 5.5, 62], target: [0, 15, 0], fov: 60 });
/** b10, first shot: the camp, the searcher with the empty jar. */
export const jarCam = (t) => { const u = ease.out(seg(t, B("b11"), B("b11") + 4)); return cam([PIT[0] + 1.4, 1.45, PIT[1] + 0.6], lerp(5.2, 4.2, u), lerp(-0.25, -0.05, u), 0.1, 46); };
