// b5: follow the trunks back. The searcher walks against the arrows toward the middle (the camera backs away in front); there the trees
// still stand, branches and bark gone, and the searcher looks up between them.
import { sequence, layer } from "../../../../toolkits/pixel-space/runtime/index.js";
import { worldShot, ease, seg, lerp, cam, blinkAt } from "./common.js";
import { B } from "./plan.js";
import { CUT, at } from "./cuts.js";

export const MID_HERO = [0, 0, 2];
export default sequence({ id: "s05-centre", span: ["b5"], layers: [layer("centre", (g, t) => {
  const v = t - B("b5"), c = at("b5", CUT.b5);
  if (t < c) {
    const u = seg(v, 0, c - B("b5")), z = lerp(47, 39.5, u), x = 1.6 + 0.3 * Math.sin(u * 3);
    worldShot(g, t, { camera: { pos: [x + 1.3, 1.75, z - 4.4], target: [x, 1.45, z], fov: 50 }, focus: [x, z + 14], big: false, radius: 58, clear: [[2.2, 47.5, 3.3], [2.2, 44, 3.3], [2.2, 40.5, 3.3], [2.4, 37, 3.3], [2.6, 34, 3]],
      hero: { pos: [x, 0, z], yaw: Math.PI - 0.25, walk: v * 8.5, bob: 0.03 * Math.abs(Math.sin(v * 8.5)), head: { yaw: 0.3 * Math.sin(v * 1.6), pitch: 0.05 }, arms: { r: { raise: 0.5 * Math.sin(v * 8.5), swing: 0.2 }, l: { raise: -0.5 * Math.sin(v * 8.5), swing: 0.2 } },
        face: { mood: "focus", look: [0.5 * Math.sin(v * 1.6), 0.1], mouth: 0.15, blink: blinkAt(v, 8) } } });
    return;
  }
  const w = t - c, up = ease.inOut(seg(w, 0.1, 1.1));
  worldShot(g, t, { camera: cam([0, lerp(1.7, 2.3, ease.out(seg(w, 0, 3.2))), 2], 6.6, 0.42 - 0.06 * w, -0.17, 54), poles: true, big: false, focus: [0, 4], poleClear: [[0, 2.6, 2.6]], fogK: 0.5,
    hero: { pos: MID_HERO, yaw: 0.3, head: { pitch: 0.75 * up, yaw: 0.25 * Math.sin(w * 1.2) }, arms: { r: { raise: 0.3, swing: 0.5 }, l: { raise: 0.3, swing: 0.5 } },
      face: { mood: "wide", look: [0.3 * Math.sin(w * 1.2), 0.8 * up], mouth: 0.25 + 0.25 * up, blink: blinkAt(w, 9) } } });
})] });
