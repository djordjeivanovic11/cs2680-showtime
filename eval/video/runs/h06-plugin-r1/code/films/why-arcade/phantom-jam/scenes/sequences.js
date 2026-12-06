// The phantom-jam film's sequences. Every shot is the same ring world (scenes/world.js) at a ring-sim time from short.js
// simTime(t), seen by a camera that is a pure function of film time t. Scenes bind to beat ids through START.
import { sequence, layer } from "../../../../toolkits/pixel-space/runtime/index.js";
import { START, simTime, COUNT_AT } from "../short.js";
import { drawRing, drawHighway, chaseCam, overCam, blendCam, ringPose, seg, ease, io2, lerp, lerp3 } from "./world.js";
import { RING, RING_R, TAPPER, stateAt } from "./sim.js";

const { sin, cos, PI, max, min } = Math;
const S = (id) => START[id];
const loc = (t, id) => t - START[id];

/** A point on the ring at arc s, radius offset dr, height y. */
const onRing = (s, dr = 0, y = 0) => { const th = s / RING_R; return [cos(th) * (RING_R + dr), y, sin(th) * (RING_R + dr)]; };
const yellowS = (st) => stateAt(RING, st)[TAPPER].s;

// frame one (and the close): behind the yellow car as it brakes into the red lamps
export const frameOne = (g, t) => { const st = 36 + t; drawRing(g, st, chaseCam(st)); };

/** The high camera that b2 rises to: above and behind the yellow car, looking far down the road. */
const riseCam = (st) => { const s = yellowS(st); return { pos: onRing(s - 8, 2, 16), target: onRing(s + 30, -3, 0), fov: 52 }; };
/** The overhead camera placed on the yellow car's side of the ring. */
const overOn = (st, extra = 0, o = {}) => { const th = yellowS(st) / RING_R; return overCam(PI / 2 - th + extra, o); };

// b1: frame one
export const s01 = sequence({ id: "s01-inside", span: ["b1"], layers: [layer("w", (g, t) => frameOne(g, t))] });

// b2-b3: rise off the yellow car, then crane up to the whole ring (one continuous move)
export const s02 = sequence({ id: "s02-rise", span: ["b2"], layers: [layer("w", (g, t) => {
  const st = simTime(t), u = io2(seg(loc(t, "b2"), 0, 2.4));
  drawRing(g, st, blendCam(chaseCam(st), riseCam(st), u));
})] });
const TH3 = yellowS(simTime(START.b3)) / RING_R;
export const s03 = sequence({ id: "s03-circle", span: ["b3"], layers: [layer("w", (g, t) => {
  const st = simTime(t), u = ease(seg(loc(t, "b3"), 0, 2.6));
  const over = overCam(PI / 2 - TH3 + loc(t, "b3") * 0.03, { el: 0.9, dist: 158 });
  drawRing(g, st, blendCam(riseCam(st), over, u), { wave: 0 });
})] });

// b4: down by the 360-degree camera at the centre, the ring of cars turning behind it
export const s04 = sequence({ id: "s04-rig", span: ["b4"], enter: { kind: "dissolve", dur: "0.4s", align: "center" }, layers: [layer("w", (g, t) => {
  const st = simTime(t), τ = loc(t, "b4");
  const az = 0.6 + τ * 0.07;
  const pos = [sin(az) * 7.5, 2.1 + τ * 0.12, cos(az) * 7.5];
  drawRing(g, st, { pos, target: [0, 3.2, 0], fov: 46 }, { tally: (Math.floor(t * 2) % 2) ? 1 : 0.3 });
})] });

// b5: rewind to the test's start: even gaps, same speed, seen from above
export const s05 = sequence({ id: "s05-start", span: ["b5"], enter: { kind: "dissolve", dur: "0.5s", align: "center" }, layers: [layer("w", (g, t) => {
  const st = simTime(t), τ = loc(t, "b5");
  drawRing(g, st, overCam(0.9 - τ * 0.05, { el: 0.95 - τ * 0.02, dist: 152 }));
})] });

// b6: low beside the yellow car: one light tap of the brakes, the car behind closes in
export const s06 = sequence({ id: "s06-tap", span: ["b6"], layers: [layer("w", (g, t) => {
  const st = simTime(t), s = yellowS(st);
  const τ = loc(t, "b6");
  drawRing(g, st, { pos: onRing(s - 24 + τ * 0.4, 2.6, 4.6), target: onRing(s - 2, -0.6, 0.4), fov: 42 });
})] });

// b7: behind the queue looking forward: brake lamps come on car after car, toward the camera
const S7 = 176;
export const s07 = sequence({ id: "s07-chain", span: ["b7"], layers: [layer("w", (g, t) => {
  const st = simTime(t), τ = loc(t, "b7");
  const s = S7 + τ * 2.0;
  drawRing(g, st, { pos: onRing(s, 3.6, 4.2), target: onRing(s + 30, -1, 0.3), fov: 50 });
})] });

// b8: it comes all the way round: the yellow car brakes to a full stop
export const s08 = sequence({ id: "s08-back-for-you", span: ["b8"], enter: { kind: "dissolve", dur: "0.3s", align: "center" }, layers: [layer("w", (g, t) => {
  const st = simTime(t);
  drawRing(g, st, chaseCam(st));
})] });

// b9: above the ring, the jam painted red on the road, crawling backward while the cars drive forward
export const s09 = sequence({ id: "s09-backward", span: ["b9"], enter: { kind: "dissolve", dur: "0.4s", align: "center" }, layers: [layer("w", (g, t) => {
  const st = simTime(t), τ = loc(t, "b9");
  drawRing(g, st, overCam(2.2 + τ * 0.04), { wave: Math.min(1, τ / 0.8) });
})] });

// b10: the number: each car blinks as it is counted to 22
export const s10 = sequence({ id: "s10-count", span: ["b10"], layers: [layer("w", (g, t) => {
  const st = simTime(t), τ = loc(t, "b10");
  const cars = stateAt(RING, st);
  // count from the yellow car backward round the ring (by position)
  const order = cars.map((c, i) => i).sort((a, b) => ((cars[TAPPER].s - cars[a].s + 460) % 230) - ((cars[TAPPER].s - cars[b].s + 460) % 230));
  const flash = new Array(22).fill(0);
  order.forEach((i, k) => { const d = t - COUNT_AT(k); if (d >= 0) flash[i] = d < 0.25 ? 1 : max(0, 0.35 - (d - 0.25) * 0.2); });
  drawRing(g, st, overCam(2.2 + (τ + 5) * 0.04, { dist: 150 - τ * 1.2 }), { wave: 1, flash });
})] });

// b11: a dusk highway: three lanes of tail lamps, red patches crawling backward toward the camera
export const s11 = sequence({ id: "s11-highway", span: ["b11"], enter: { kind: "dissolve", dur: "0.4s", align: "center" }, layers: [layer("w", (g, t) => {
  const st = simTime(t), τ = loc(t, "b11");
  const cz = 40 - τ * 1.5;
  drawHighway(g, st, { pos: [-9, 16 - τ * 0.4, cz], target: [-4, 0, cz - 62], fov: 52 }, { wave: Math.min(1, 0.3 + τ / 1.2) });
})] });

// b12: side-on along the ring: tight gaps, a brake lamp passes back car to car
export const s12 = sequence({ id: "s12-because", span: ["b12"], enter: { kind: "dissolve", dur: "0.4s", align: "center" }, layers: [layer("w", (g, t) => {
  const st = simTime(t), τ = loc(t, "b12");
  const s = 214 - τ * 1.2;
  drawRing(g, st, { pos: onRing(s - 12, 13, 2.6), target: onRing(s - 6, 0, 0.6), fov: 46 }, { wave: Math.min(1, τ / 1.5) });
})] });

// b13: back behind the yellow car as it pulls away from one stop toward the next (it flows into frame one)
export const s13 = sequence({ id: "s13-again", span: ["b13"], enter: { kind: "dissolve", dur: "0.4s", align: "center" }, layers: [layer("w", (g, t) => {
  const st = simTime(t);
  drawRing(g, st, chaseCam(st));
})] });

// the close: frame one again, held, which the brand close collapses into the square (the loop)
export const s14 = sequence({ id: "s14-close", span: ["b14"], layers: [layer("w", (g) => frameOne(g, 0))] });

export const SEQUENCES = [s01, s02, s03, s04, s05, s06, s07, s08, s09, s10, s11, s12, s13, s14];
