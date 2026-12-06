// The locked plan of the film (beat starts and ends on the narrated clock) and the live meter, for the scenes.
import short from "../short.js";
import { planOf, meterAt } from "../../../../toolkits/pixel-space/runtime/shortplan.js";

export const PLAN = (() => { const p = planOf(short); const beat = {}; for (const b of p.beats) beat[b.id] = b; return { ...p, beat }; })();
/** The meter's value at film time t. */
export const meterValue = (t) => meterAt(PLAN, t).value;
export const B = (id) => PLAN.beat[id];
/** Local time inside a beat (s). */
export const loc = (t, id) => t - PLAN.beat[id].start;
