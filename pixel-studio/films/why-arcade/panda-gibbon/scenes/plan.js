import short from "../short.js";
import { planOf, meterAt } from "../../../../toolkits/pixel-space/runtime/shortplan.js";

export const PLAN = (() => { const p = planOf(short); const beat = {}; for (const b of p.beats) beat[b.id] = b; return { ...p, beat }; })();
/** Start of a beat (s on the film clock). */
export const B = (id) => PLAN.beat[id].start;
/** The meter's value at film time t (percent). */
export const percentAt = (t) => meterAt(PLAN, t).value;
export const END = PLAN.duration;
/** When the number lands. */
export const LAND = PLAN.events.payoff;

// The scenes were timed in seconds inside each beat when the beats were longer (the first cut, 73.8 s). Each beat that kept its picture now
// plays it through a piecewise-linear map from the beat's own time (new s -> old s), with the knots set on the spoken words (voice-timing.json),
// so every event (the scan, the tag, the first nudges, the flip, the stickers) lands on the word that names it.
const KNOTS = {
  b2: [[0, 0], [0.4, 1.4], [3.0, 5.4], [3.25, 7.9], [5.36, 10]],
  b3: [[0, 0], [1.3, 1.5], [2.1, 3.0], [4.29, 5.63]],
  b4: [[0, 0], [0.3, 1.3], [1.6, 2.65], [2.2, 3.5], [5.36, 8.13]],
  b5: [[0, 0], [1.0, 1.0], [2.7, 3.05], [5.1, 7.7]],
  b8: [[0, 0], [3.0, 2.9], [3.4, 4.5], [4.82, 6.88]],
  b9: [[0, 0], [1.0, 0.9], [1.9, 2.7], [3.0, 4.2], [4.2, 5.4], [5.36, 7.0]],
  b10: [[0, 0], [1.0, 1.5], [2.2, 3.0], [3.2, 4.2], [5.36, 6.88]],
};
/** Time inside beat `id` (seconds on the old, longer clock the scene was drawn on) at film time t. */
export function V(t, id) {
  const k = KNOTS[id], x = t - B(id);
  if (x <= 0) return x * (k[1][1] - k[0][1]) / (k[1][0] - k[0][0]);
  for (let i = 1; i < k.length; i++) if (x <= k[i][0]) return k[i - 1][1] + (x - k[i - 1][0]) * (k[i][1] - k[i - 1][1]) / (k[i][0] - k[i - 1][0]);
  const a = k[k.length - 2], b = k[k.length - 1];
  return b[1] + (x - b[0]) * (b[1] - a[1]) / (b[0] - a[0]);
}
