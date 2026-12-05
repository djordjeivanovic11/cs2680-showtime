// b11, turn two: nobody has a piece of it. The searcher holds up an empty sample jar and shrugs.
import { sequence, layer } from "../../../../toolkits/pixel-space/runtime/index.js";
import { worldShot, ease, seg, CAMP, blinkAt } from "./common.js";
import { B } from "./plan.js";
import { jarCam } from "./cuts.js";
import { DIG } from "./s03-camp.js";

export default sequence({ id: "s10-home", span: ["b11"], layers: [layer("home", (g, t) => {
  const v = t - B("b11"), up = ease.back(seg(v, 0.2, 0.9)), sh = ease.inOut(seg(v, 1.6, 2.2));
  worldShot(g, t, { camera: jarCam(t), camp: true, focus: CAMP, big: false, pit: 1,
    hero: { pos: DIG, yaw: 0.1, hold: "jar", head: { tilt: 0.14 * sh, yaw: -0.15 + 0.1 * Math.sin(v * 1.3), pitch: 0.08 }, arms: { r: { raise: 0.4 + 1.2 * up, swing: 0.35 }, l: { raise: 0.4, swing: 0.3 + 0.8 * sh } },
      face: { mood: sh > 0.5 ? "worry" : "focus", look: [0.5 - 0.5 * sh, 0.3 - 0.3 * sh], mouth: 0.15 + 0.2 * sh, blink: blinkAt(v, 13) } } });
})] });
