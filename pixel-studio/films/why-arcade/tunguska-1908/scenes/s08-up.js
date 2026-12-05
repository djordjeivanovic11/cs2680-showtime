// b9, the answer: most likely a space rock burst in the air. The searcher looks straight up; then a lit 3D reconstruction: a bright body comes
// in over the forest, bursts into pieces kilometres up, and the blast comes straight down in a cone over the model forest.
import { sequence, layer } from "../../../../toolkits/pixel-space/runtime/index.js";
import { worldShot, blastShot, finish, ease, seg, lerp, toOut, blinkAt, BURST_Y } from "./common.js";
import { meteorStreak, glowDot } from "../../../../toolkits/pixel-space/kit/sdf-meteor.js";
import { B } from "./plan.js";
import { CUT, at, airCam, BURST } from "./cuts.js";
import { MID_HERO } from "./s05-centre.js";

export const SKY_BURST = BURST;
export const burstAt = () => at("b9", CUT.b9) + 1.1;
export default sequence({ id: "s08-up", span: ["b9"], layers: [layer("up", (g, t) => {
  const v = t - B("b9"), c = at("b9", CUT.b9);
  if (t < c) {
    const up = ease.inOut(seg(v, 0.1, 0.9));
    worldShot(g, t, { camera: { pos: [2.0, 1.5, 7.6], target: [0, lerp(1.9, 4.5, up), 2], fov: 54 }, poles: true, big: false, focus: [0, 4], poleClear: [[0, 2.6, 2.6]], fogK: 0.5,
      hero: { pos: MID_HERO, yaw: 0.25, head: { pitch: 0.2 + 0.75 * up, yaw: 0.1 }, arms: { r: { raise: lerp(0.3, 2.6, up), swing: 0.35 }, l: { raise: 0.3, swing: 0.4 } },
        face: { mood: "wide", look: [0, 0.9 * up], mouth: 0.2 + 0.3 * up, blink: blinkAt(v, 11) } } });
    return;
  }
  const tb = burstAt(), k = t - tb, camera = airCam(t), fl = k < 0 ? 0 : Math.exp(-k * 1.4);
  blastShot(g, t, { camera, wave: k < 0 ? 2 : lerp(8, 44, ease.out(seg(k, 0.3, 3))), flash: 0.8 * fl });
  const P = toOut(camera, BURST);
  if (!P) return;
  const x = P.x / 3, y = P.y / 3, G = toOut(camera, [0, 0, 0]);
  if (k < 0) {
    const u = ease.in(seg(t, c + 0.05, tb)), sx = lerp(x + 150, x, u), sy = lerp(y - 190, y, u);
    meteorStreak(g.fb, { x0: sx + 70 * Math.min(1, u * 4), y0: sy - 88 * Math.min(1, u * 4), x1: sx, y1: sy, width: 6, t, seed: 5, sparks: 10 });
    glowDot(g.fb, sx, sy, { r: 8, strength: 1.3 });
  } else {
    const hot = Math.exp(-k * 0.5);
    glowDot(g.fb, x, y, { r: 34 + 40 * ease.out(seg(k, 0, 0.8)), color: [1, 0.95, 0.75], strength: 1.8 * hot + 0.3, reach: 3.6 });
    for (let i = 0; i < 9; i++) {   // the rock breaking into pieces, flying apart and glowing out
      const a = i * 2.4 + 0.5, sp = 30 + 24 * ((i * 7) % 5) / 4, d = ease.out(seg(k, 0, 1.6));
      glowDot(g.fb, x + Math.cos(a) * sp * d, y + Math.sin(a) * sp * 0.8 * d, { r: 5, color: [1, 0.7 - 0.04 * i, 0.3], strength: 1.1 * hot, reach: 2.2 });
    }
    if (G) { const dn = ease.out(seg(k, 0.15, 1.4)); for (let j = 1; j <= 9; j++) glowDot(g.fb, x, lerp(y, lerp(y, G.y / 3, dn), j / 9), { r: 12 + 2.4 * j, color: [1, 0.55, 0.18], strength: 0.95 * hot / (1 + 0.12 * j), reach: 2.6 }); }   // the blast coming straight down
  }
  finish(g, 0.5);
})] });
