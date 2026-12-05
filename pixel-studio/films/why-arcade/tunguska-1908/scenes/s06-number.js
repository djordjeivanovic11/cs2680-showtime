// b7: the number. The searcher's map on the crate table at the camp, the fallen area hatched in, complete. Held: the voice rests here.
import { sequence, layer } from "../../../../toolkits/pixel-space/runtime/index.js";
import { worldShot, mapTable, ease, seg, CAMP, TABLE, blinkAt } from "./common.js";
import { B } from "./plan.js";
import { tableCam } from "./cuts.js";

export const AT_TABLE = [TABLE[0], 0, TABLE[1] - 1.25];
export function tableShot(g, t, v, { camera, ink = 1, tap = 0, mood = "happy" }) {
  worldShot(g, t, { camera, camp: true, focus: CAMP, big: false, pit: 1, extra: [mapTable({ ink })],
    hero: { pos: AT_TABLE, yaw: 0, head: { pitch: -0.36 + 0.3 * tap, yaw: 0.08 * Math.sin(v * 1.1) }, arms: { r: { raise: 1.15 - 0.2 * Math.abs(Math.sin(v * 5)) * (1 - tap), swing: -0.12, fwd: 0.22 }, l: { raise: 0.5, swing: 0.5 } },
      face: { mood, look: [0, -0.6 + 0.9 * tap], mouth: 0.3, blink: blinkAt(v, 10) } } });
}
export default sequence({ id: "s06-number", span: ["b7"], layers: [layer("number", (g, t) => {
  const v = t - B("b7");
  tableShot(g, t, v, { camera: tableCam(t), ink: ease.out(seg(v, -0.2, 0.9)), tap: ease.inOut(seg(v, 2.2, 2.8)) });
})] });
