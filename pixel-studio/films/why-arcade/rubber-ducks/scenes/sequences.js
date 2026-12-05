// The film's sequences on the share-first clock (t = film seconds). Each shot is an older, tested shot function played on a warped clock
// (`warp` maps a span of the new film onto the shot's own time), so the pictures stay as they were proven on stills.
import { sequence, layer } from "../../../../toolkits/pixel-space/runtime/index.js";
import { B } from "./plan.js";
import { driftHigh, stormWide, containerFall, spillShot, fourToys, driftRide } from "./storm.js";
import { beachFind, beachLater } from "./beach.js";
import { chartSpill, chartModel, chartLoop, chartDots } from "./chart.js";
import { plastic } from "./plastic.js";

// frame one (and the close): the crane over the flock on the open sea (the payoff picture), already moving
const frameOne = (g, t) => driftHigh(g, t * 0.9, { n: 520 });
const S = (id) => B(id).start;
const E = (id) => B(id).end ?? B(id).start + B(id).dur;
/** film time t in [a, b] -> shot time in [x, y] (clamped, linear). */
const warp = (t, a, b, x, y) => x + Math.min(1, Math.max(0, (t - a) / (b - a))) * (y - x);

// b1: frame one, the crane over the flock; the close draws frame one again (frameOne(g, 0))
export const s01 = sequence({ id: "s01-flock", span: ["b1"], layers: [layer("flock", (g, t) => frameOne(g, t))] });

// b2: the storm ship, the container falls, the toys pour out
export const s02 = sequence({ id: "s02-spill", span: ["b2"], layers: [layer("spill", (g, t) => {
  const τ = t - S("b2");
  if (τ < 2.1) return containerFall(g, τ);
  return spillShot(g, 5.6 + (τ - 2.1), { age: 0.4 + (τ - 2.1), hero: false, flashes: [6.35] });
})] });

export const s03 = sequence({ id: "s03-four-toys", span: ["b3"], layers: [layer("toys", (g, t) => fourToys(g, (t - S("b3")) * 1.25))] });
export const s04 = sequence({ id: "s04-drift", span: ["b4"], layers: [layer("drift", (g, t) => driftRide(g, t - S("b4"), { t0: 14.6 }))] });
export const s05 = sequence({ id: "s05-beach", span: ["b5"], layers: [layer("beach", (g, t) => beachFind(g, t - S("b5")))] });
export const s06 = sequence({ id: "s06-chart", span: ["b6"], layers: [layer("chart", (g, t) => chartSpill(g, warp(t, S("b6"), E("b6"), 22.67, 31.33)))] });
export const s07 = sequence({ id: "s07-model", span: ["b7"], layers: [layer("model", (g, t) => chartModel(g, warp(t, S("b7"), E("b7"), 38, 45.33)))] });
export const s08 = sequence({ id: "s08-number", span: ["b8"], layers: [layer("number", (g, t) => chartDots(g, warp(t, S("b8"), E("b8"), 52.67, 56.67)))] });
// b9 and b10: the loop (the answer) and the chase while the follow line is said
export const s09 = sequence({ id: "s09-loop", span: ["b9", "b11"], layers: [layer("loop", (g, t) => chartLoop(g, warp(t, S("b9"), E("b10"), 45.6, 52.6)))] });
export const s10 = sequence({ id: "s10-years-later", span: ["b11"], layers: [layer("later", (g, t) => beachLater(g, t - S("b11")))] });
export const s11 = sequence({ id: "s11-plastic", span: ["b12"], layers: [layer("plastic", (g, t) => plastic(g, (t - S("b12")) * 2))] });

// the close: frame one again, held, which the brand close collapses into the square (the loop)
export const s12 = sequence({ id: "s12-close", span: ["b13"], layers: [layer("close", (g) => frameOne(g, 0))] });
