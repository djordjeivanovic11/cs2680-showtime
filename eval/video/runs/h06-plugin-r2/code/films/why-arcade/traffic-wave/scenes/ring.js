// The ring (b3-b12): the 2008 test reconstructed. A flat ring road 230 m round on grass, a mast with a 360-degree camera at its
// centre, 22 cars driven by the model in sim.js (ledger L1-L8). Shots, one or more per beat:
//   b3 the reveal from high up / b4 orbit lower while each car flashes as it is counted / b5 low at the roadside, cars passing evenly
//   b6 behind the follower: the tapper's lamps blink / b7 beside the wave as it runs back car by car / b8 higher over the wave
//   b9 behind the tapper as the car ahead stops dead / b10 top-down: one red cluster / b11 top-down closer: it slides backward
//   b12 chasing the yellow car into the back of the jam and out of the front.
import { sequence, layer } from "../../../../toolkits/pixel-space/runtime/index.js";
import { shot, frameInk, daySky, ringGround, ringSet, ringCars, ringCar, ringPoint, cam, ease, seg, lerp, lerp3, mixCam, RR, DAY, clamp01 } from "./common.js";
import { carAt, N, RING, jamCentre } from "./sim.js";
import { B, LEN, simOf, RING_HERO, TAPPER, FIRST_STOP, WAVE_STEP } from "./plan.js";

const { sin, cos, floor, exp, PI } = Math;
const up = (p, y) => [p[0], p[1] + y, p[2]];
const fwd = (rc) => [Math.sin(rc.yaw), 0, Math.cos(rc.yaw)];
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
/** A camera behind car `follow` (dist back, height), looking at a point `look` ahead. */
const chase = (rc, back, height, look, fov = 40) => ({ pos: up(add(rc.pos, fwd(rc), -back), height), target: look, fov });

/** The count in b4: how many cars have been counted at film time t (0-22). */
export const countAt = (t) => 22 * clamp01((t - B("b4") - 0.4) / 2.6);
/** The car the brake wave has reached at sim s, as a fractional ring distance (for following the wave). */
export function waveD(s) {
  const k = Math.max(0, (s - 1.0) / WAVE_STEP);          // cars behind the tapper
  const i0 = floor(k), u = k - i0;
  const a = ((TAPPER - i0) % N + N) % N, b = ((TAPPER - i0 - 1) % N + N) % N;
  let da = carAt(a, s).d, db = carAt(b, s).d;
  while (db > da) db -= RING;                            // the car behind is behind
  return lerp(da, db, u);
}

/** The orbit azimuth that puts the jam (at film time t) at the far side of the ring, top of the frame. */
function jamAz(t) { const j = jamCentre(simOf(t)) ?? 0, th = (j / RING) * 2 * PI; return Math.atan2(-cos(th), sin(th)); }
export function ringCam(t) {
  const s = simOf(t);
  if (t < B("b4")) {
    const τ = t - B("b3"), u = ease.out(seg(τ, 0, LEN("b3")));
    return cam([0, 0, -4], lerp(330, 270, u), 0.5 + 0.06 * τ, lerp(1.25, 1.05, u), 34);
  }
  if (t < B("b5")) {
    const τ = t - B("b4"), u = ease.inOut(seg(τ, 0, LEN("b4")));
    return cam([0, 0, lerp(-4, 0, u)], lerp(270, 150, u), 0.5 + 0.06 * (τ + LEN("b3")), lerp(1.05, 0.72, u), 34);
  }
  if (t < B("b6")) {
    // low at the roadside, looking along the lane as cars come toward and past the lens
    const τ = t - B("b5"), dc = 40;
    return { pos: ringPoint(dc, RR + 5.2, 1.1 + 0.1 * τ), target: ringPoint(dc - 16, RR - 0.5, 0.9), fov: 44 };
  }
  if (t < B("b7")) {
    const f = ringCar((TAPPER + N - 1) % N, s), lead = ringCar(TAPPER, s), τ = t - B("b6");
    return chase(f, lerp(7.5, 6.5, seg(τ, 0, 3)), 3.0, up(lead.pos, 0.6), 42);
  }
  if (t < B("b8")) {
    const wd = waveD(s) + 3, τ = t - B("b7");
    return { pos: ringPoint(wd - 18, RR - 9, 8 + 2 * seg(τ, 0, 3.5)), target: ringPoint(wd - 1, RR + 0.5, 0.4), fov: 46 };
  }
  if (t < B("b9")) {
    const tp = ringCar((FIRST_STOP + N - 1) % N, s), fs = ringCar(FIRST_STOP, s), τ = t - B("b8");
    const c0 = chase(tp, 8, 3.2, up(fs.pos, 0.6), 42);
    const c1 = { pos: up(add(tp.pos, fwd(tp), -16), 16), target: up(add(fs.pos, fwd(fs), 2), 0), fov: 46 };
    return mixCam(c0, c1, ease.inOut(seg(τ, 2.2, LEN("b8"))));
  }
  if (t < B("b10")) {
    const τ = t - B("b9"), u = ease.out(seg(τ, 0, 1.5));
    return cam([0, 0, 0], lerp(170, 268, u), jamAz(B("b9") + 2.5) + 0.03 * (τ - 2), lerp(1.1, 1.42, u), 34);
  }
  if (t < B("b11")) {
    const τ = t - B("b10");
    return cam([0, 0, 0], 268 - 5 * τ, jamAz(B("b10") + 2.4) + 0.03 * (τ - 2.2), 1.42, 34);
  }
  const h = ringCar(RING_HERO, s), τ = t - B("b11");
  return chase(h, lerp(11, 13, seg(τ, 0, 4.5)), lerp(6, 8, seg(τ, 0, 4.5)), up(add(h.pos, fwd(h), 1.5), 0), 44);
}

function draw(g, t) {
  const s = simOf(t);
  const n = countAt(t), inCount = t >= B("b4") && t < B("b5") + 0.6;
  const flash = inCount ? (i) => { const k = (i - RING_HERO + N) % N; return n > k ? 0.2 + 0.8 * exp(-(n - k) * 2.2) : 0; } : null;
  shot(g, {
    camera: ringCam(t), sky: daySky(t), ground: ringGround(s), light: DAY,
    objects: [ringSet(s), ringCars(s, { hero: RING_HERO, flash })],
    fog: { color: [0.7, 0.84, 0.88], density: 0.0012, steps: 6 }, bloomK: 0.4,
  });
  frameInk(g.fb);
}
export default sequence({ id: "ring", span: ["b3"], layers: [layer("ring", draw)] });
