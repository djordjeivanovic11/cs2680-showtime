// The plan of the film (beat starts from short.js: the narrator's lines on the music grid) and the live meter, for the scenes and the vector layer.
import short from "../short.js";
import { planOf, meterAt } from "../../../../toolkits/pixel-space/runtime/shortplan.js";

export const PLAN = (() => { const p = planOf(short); const beat = {}; for (const b of p.beats) beat[b.id] = b; return { ...p, beat }; })();
/** Start of a beat (s on the film clock). */
export const B = (id) => PLAN.beat[id].start;
/** Length of a beat (s). */
export const LEN = (id) => PLAN.beat[id].end - PLAN.beat[id].start;
/** The meter's count at film time t (0 before the dock, 35,959 once it has landed). */
export const soldAt = (t) => meterAt(PLAN, t).value;
export const SOLD = 35959;
export const END = PLAN.duration;
