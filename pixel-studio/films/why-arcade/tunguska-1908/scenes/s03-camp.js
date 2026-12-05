// b3: 1927. The camp among the fallen trunks: tent, fire, crates, a level on its tripod. The searcher digs for the hole and the rock,
// then holds up an empty sieve.
import { sequence, layer } from "../../../../toolkits/pixel-space/runtime/index.js";
import { worldShot, ease, seg, lerp, CAMP, PIT, blinkAt } from "./common.js";
import { B } from "./plan.js";
import { CUT, at, campCam } from "./cuts.js";

export const DIG = [PIT[0] + 1.25, 0, PIT[1] + 0.9];
export default sequence({ id: "s03-camp", span: ["b3"], layers: [layer("camp", (g, t) => {
  const v = t - B("b3"), c = at("b3", CUT.b3), dig = t < c, sw = Math.sin(v * 7.5), done = ease.inOut(seg(t, c, c + 0.5));
  worldShot(g, t, { camera: campCam(t), camp: true, spade: dig ? 0 : 1, focus: CAMP, big: false, pit: ease.out(seg(v, 0.2, c - B("b3"))),
    hero: { pos: DIG, yaw: -0.5 + 0.5 * done, hold: dig ? "spade" : "sieve", bob: dig ? 0.035 * sw : 0.012 * Math.sin(v * 2.4),
      head: { pitch: dig ? -0.2 + 0.08 * sw : 0.05, yaw: dig ? 0.25 : 0.1 * Math.sin(v * 1.3) },
      arms: dig ? { r: { raise: 0.35 + 0.2 * sw, swing: 0.35, fwd: 0.08 }, l: { raise: 0.3 + 0.15 * sw, swing: -0.2 } } : { r: { raise: lerp(0.8, 1.7, done), swing: 0.25 }, l: { raise: 0.3, swing: 0.5 } },
      face: { mood: dig ? "focus" : "worry", look: dig ? [-0.3, -0.6] : [0.3, 0.3], mouth: dig ? 0.15 : 0.32, blink: blinkAt(v, 5) } } });
})] });
