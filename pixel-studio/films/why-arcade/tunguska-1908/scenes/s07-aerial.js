// b6: the survey. From high above, the fallen area fills in from the middle, wings out like a butterfly (a stylised outline), the
// standing middle a dark dot; then back to the searcher, a finger on the middle of the map.
import { sequence, layer } from "../../../../toolkits/pixel-space/runtime/index.js";
import { aerialShot, cam, ease, seg, lerp, TABLE } from "./common.js";
import { B } from "./plan.js";
import { CUT, at, aerialCam } from "./cuts.js";
import { tableShot } from "./s06-number.js";

export const fillAt = (t) => 0.12 + 0.9 * ease.inOut(seg(t, B("b6") + 0.3, B("b6") + 3.2));
export default sequence({ id: "s07-aerial", span: ["b6"], layers: [layer("aerial", (g, t) => {
  const c = at("b6", CUT.b6);
  if (t < c) { aerialShot(g, t, { camera: aerialCam(t), fill: fillAt(t) }); return; }
  const w = t - c;
  tableShot(g, t, w, { camera: cam([TABLE[0], 1.3, TABLE[1] - 0.5], lerp(3.3, 2.9, ease.out(seg(w, 0, 3))), -0.35, 0.42, 44), tap: ease.inOut(seg(w, 1.2, 1.9)), mood: "wide" });
})] });
