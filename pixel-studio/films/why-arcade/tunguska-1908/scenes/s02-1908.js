// b1: frame one. The blast of 30 June 1908 (a reconstruction, not to scale): the burst has just flashed kilometres up, the front sweeps outward
// over the forest and the trees go down in a widening ring. drawBlast is also the film's last picture (s11): τ is seconds from the film's
// start, negative before it (the fireball streaking in), so the loop closes on frame one.
import { sequence, layer } from "../../../../toolkits/pixel-space/runtime/index.js";
import { blastShot, finish, ease, seg, lerp, toOut, BURST_Y } from "./common.js";
import { meteorStreak, glowDot } from "../../../../toolkits/pixel-space/kit/sdf-meteor.js";

export const BURST0 = [0, BURST_Y, 0];
export const openCam = () => ({ pos: [-7, 4.2, 44], target: [0, 15, 0], fov: 62 });
export function drawBlast(g, τ) {
  const camera = openCam(), wave = τ < 0 ? 2 : lerp(36, 72, ease.out(seg(τ, 0, 4.5))), fl = τ < 0 ? 0 : Math.exp(-Math.max(0, τ) * 0.7);
  blastShot(g, τ, { camera, wave, flash: 0.8 * fl });
  const P = toOut(camera, BURST0);
  if (!P) return;
  const x = P.x / 3, y = P.y / 3;
  if (τ < 0) {   // the fireball streaking in from the upper right to the burst point
    const u = ease.in(seg(τ, -2.4, 0)), sx = lerp(x + 190, x, u), sy = lerp(y - 230, y, u);
    meteorStreak(g.fb, { x0: sx + 90 * Math.min(1, u * 3), y0: sy - 110 * Math.min(1, u * 3), x1: sx, y1: sy, width: 5, t: τ, seed: 3, sparks: 8 });
    glowDot(g.fb, sx, sy, { r: 7, strength: 1.2 });
  } else {
    const hot = Math.exp(-τ * 0.35), G = toOut(camera, [0, 0, 0]);
    glowDot(g.fb, x, y, { r: 40 + 46 * ease.out(seg(τ, 0, 1.2)), color: [1, 0.96, 0.8], strength: 1.9 * hot + 0.4, reach: 3.8 });
    glowDot(g.fb, x, y, { r: 22, color: [1, 1, 1], strength: 1.6 * hot + 0.3, reach: 2.2 });
    if (G) for (let j = 1; j <= 6; j++) glowDot(g.fb, x, lerp(y, G.y / 3, j / 8), { r: 10 + 3 * j, color: [1, 0.6, 0.2], strength: 0.9 * hot / (1 + 0.2 * j), reach: 2.4 });
  }
  finish(g, 0.5);
}
export default sequence({ id: "s02-1908", span: ["b1"], layers: [layer("blast", (g, t) => drawBlast(g, t))] });
