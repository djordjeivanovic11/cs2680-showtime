// b10: the blast from above, a reconstruction (not to scale). The front comes down from the burst: under it the trees keep standing and
// lose their branches, further out they go over, pointing away. Then the searcher among those same bare trunks.
import { sequence, layer } from "../../../../toolkits/pixel-space/runtime/index.js";
import { blastShot, finish, worldShot, cam, ease, seg, lerp, toOut, BURST_Y, blinkAt } from "./common.js";
import { glowDot } from "../../../../toolkits/pixel-space/kit/sdf-meteor.js";
import { B } from "./plan.js";
import { CUT, at, blastCam, BURST } from "./cuts.js";
import { MID_HERO } from "./s05-centre.js";

export const waveAt = (t) => lerp(2, BURST_Y + 34, seg(t, B("b10") + 0.5, at("b10", CUT.b10) - 0.2) ** 1.15);
export default sequence({ id: "s09-blast", span: ["b10"], layers: [layer("blast", (g, t) => {
  const v = t - B("b10"), c = at("b10", CUT.b10);
  if (t < c) {
    const camera = blastCam(t), fl = Math.exp(-Math.max(0, v - 0.5) * 1.6) * seg(v, 0.3, 0.5);
    blastShot(g, t, { camera, wave: waveAt(t), flash: fl });
    const P = toOut(camera, BURST);
    if (P) glowDot(g.fb, P.x / 3, P.y / 3, { r: 7 + 20 * fl, color: [1, 0.96, 0.8], strength: 0.5 + fl, reach: 3.4 });
    finish(g, 0.4);
    return;
  }
  const w = t - c;
  worldShot(g, t, { camera: cam([0, 1.75, 2], lerp(4.6, 4.0, ease.out(seg(w, 0, 2))), -0.35, 0.02, 48), poles: true, big: false, focus: [0, 4], poleClear: [[0, 2.6, 2.6]], fogK: 0.5,
    hero: { pos: MID_HERO, yaw: -0.3, head: { yaw: 0.45 * Math.sin(w * 2.2), pitch: 0.25 }, arms: { r: { raise: 0.4, swing: 0.7 }, l: { raise: 0.4, swing: 0.7 } },
      face: { mood: "wide", look: [0.6 * Math.sin(w * 2.2), 0.4], mouth: 0.42, blink: blinkAt(w, 12) } } });
})] });
