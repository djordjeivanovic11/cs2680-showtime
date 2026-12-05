// b4, turn one: no hole and no rock. The searcher shrugs beside the empty pit; then, up on the big trunk, the camera rises until the
// fallen trunks are lines, and every line points away from the same place.
import { sequence, layer } from "../../../../toolkits/pixel-space/runtime/index.js";
import { worldShot, ease, seg, lerp, CAMP, HERO_HOME, blinkAt } from "./common.js";
import { B } from "./plan.js";
import { CUT, at, campCam, craneCam } from "./cuts.js";
import { DIG } from "./s03-camp.js";

export default sequence({ id: "s04-nohole", span: ["b4"], layers: [layer("nohole", (g, t) => {
  const v = t - B("b4"), c = at("b4", CUT.b4);
  if (t < c) {
    const sh = ease.back(seg(v, 0.25, 0.8)), lk = Math.sin(v * 2.2);
    worldShot(g, t, { camera: campCam(t), camp: true, focus: CAMP, big: false, pit: 1,
      hero: { pos: DIG, yaw: 0, bob: 0.03 * sh, head: { yaw: 0.35 * lk, tilt: 0.12 * sh, pitch: -0.05 }, arms: { r: { raise: 0.5, swing: 0.3 + 0.9 * sh }, l: { raise: 0.5, swing: 0.3 + 0.9 * sh } },
        face: { mood: "worry", look: [0.6 * lk, -0.3], mouth: 0.3, blink: blinkAt(v, 6) } } });
    return;
  }
  const w = t - c, turn = ease.inOut(seg(w, 0.2, 1.4));
  worldShot(g, t, { camera: craneCam(t), radius: 78, focus: [HERO_HOME[0], HERO_HOME[2] - 10],
    hero: { pos: HERO_HOME, yaw: lerp(0.4, 0.2, turn), head: { yaw: lerp(0, -0.5, turn) + 0.2 * Math.sin(w * 1.4), pitch: 0.1 }, arms: { r: { raise: lerp(0.2, 1.5, turn), swing: lerp(0.3, 0.9, turn) }, l: { raise: 0.2, swing: 0.3 } },
      face: { mood: "wide", look: [-0.5 * turn, 0.2], mouth: 0.4, blink: blinkAt(w, 7) } } });
})] });
