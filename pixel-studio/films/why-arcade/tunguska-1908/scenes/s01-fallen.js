// b2: the twist, no crater. The searcher on a huge fallen trunk in a forest of fallen trunks, honey mist, low hills; the camera orbits round the
// searcher, who looks for something that is not there. (frame one of the first cut; the loop now closes on the blast, s02 / s11).
import { sequence, layer } from "../../../../toolkits/pixel-space/runtime/index.js";
import { worldShot, ease, seg, lerp, HERO_HOME, blinkAt } from "./common.js";
import { openCam } from "./cuts.js";
import { B } from "./plan.js";

/** τ: seconds from the film's start; negative = the walk along the trunk to the spot (the end of the film). */
export function drawOpening(g, τ) {
  const arr = ease.out(seg(τ, -3.2, -0.5)), z = lerp(HERO_HOME[2] - 3.6, HERO_HOME[2], arr), x = lerp(HERO_HOME[0] - 0.4, HERO_HOME[0], arr);
  const look = τ <= 0 ? 0 : Math.sin(τ * 1.1) * ease.inOut(seg(τ, 0.3, 1.6)), hand = τ <= 0 ? 0 : ease.inOut(seg(τ, 0.9, 1.6)) * (1 - ease.inOut(seg(τ, 4.6, 5.4)));
  worldShot(g, τ, { camera: openCam(τ), hero: { pos: [x, HERO_HOME[1], z], yaw: lerp(0.15, 0.55, arr) + 0.25 * look, walk: arr < 1 ? τ * 9 : null,
    head: { yaw: 0.5 * look, pitch: 0.06 - 0.1 * hand }, arms: { r: { raise: lerp(0.15, 2.25, hand), swing: lerp(0.25, 0.55, hand) }, l: { raise: 0.2, swing: 0.3 } },
    face: { mood: τ > 0.5 ? "worry" : "neutral", look: [0.7 * look, 0.1], mouth: τ > 0.5 ? 0.3 : 0.12, blink: τ <= 0 ? 0 : blinkAt(τ, 2) } } });
}
export default sequence({ id: "s01-fallen", span: ["b2"], layers: [layer("fallen", (g, t) => drawOpening(g, t - B("b2") + 0.4))] });
