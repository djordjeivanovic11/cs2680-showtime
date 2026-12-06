// The locked plan of the film (beat starts and ends) for the scenes.
import short from "../short.js";
import { planOf, meterAt } from "../../../../toolkits/pixel-space/runtime/shortplan.js";

export const PLAN = (() => { const p = planOf(short); const beat = {}; for (const b of p.beats) beat[b.id] = b; return { ...p, beat }; })();
export const meterValue = (t) => meterAt(PLAN, t).value;
export const B = (id) => PLAN.beat[id];
export const S = (id) => PLAN.beat[id].start;
export const E = (id) => PLAN.beat[id].start + PLAN.beat[id].dur;
export const cue = (id, dt = 0) => S(id) + dt;
