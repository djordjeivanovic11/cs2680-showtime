// The locked plan of the film (beat starts and ends) and the live meter, for the scenes.
import short from "../short.js";
import { planOf, meterAt } from "../../../../toolkits/pixel-space/runtime/shortplan.js";

export const PLAN = (() => { const p = planOf(short); const beat = {}; for (const b of p.beats) beat[b.id] = b; return { ...p, beat }; })();
/** The meter's value at film time t (= glue kicks so far = spiral crossings laid on this web). */
export const meterValue = (t) => meterAt(PLAN, t).value;
export const B = (id) => PLAN.beat[id];
export const S = (id) => PLAN.beat[id].start;
export const E = (id) => PLAN.beat[id].end;
