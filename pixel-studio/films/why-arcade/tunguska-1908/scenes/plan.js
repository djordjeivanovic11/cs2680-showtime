// The film's clock: beat starts from the beat sheet (short.js), so scenes bind to beat ids, never raw seconds.
import short from "../short.js";
import { planOf, meterAt } from "../../../../toolkits/pixel-space/runtime/shortplan.js";

export const PLAN = (() => {
  const p = planOf(short);
  const beat = {};
  for (const b of p.beats) beat[b.id] = b;
  return { ...p, beat };
})();
export const B = (id) => PLAN.beat[id].start;
export const LEN = (id) => PLAN.beat[id].end - PLAN.beat[id].start;
export const END = PLAN.duration;
export const meter = (t) => meterAt(PLAN, t);
