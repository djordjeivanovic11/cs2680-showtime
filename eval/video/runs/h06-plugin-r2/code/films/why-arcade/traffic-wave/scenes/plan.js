// The plan of the film (beat starts from short.js) for the scenes and the vector layer.
import short from "../short.js";
import { planOf } from "../../../../toolkits/pixel-space/runtime/shortplan.js";

export const PLAN = (() => { const p = planOf(short); const beat = {}; for (const b of p.beats) beat[b.id] = b; return { ...p, beat }; })();
/** Start of a beat (s on the film clock). */
export const B = (id) => PLAN.beat[id].start;
/** Length of a beat (s). */
export const LEN = (id) => PLAN.beat[id].end - PLAN.beat[id].start;
export const END = PLAN.duration;
/** Ring sim time at film time t: the tap (sim 1.0) lands half a second into b6. */
export const simOf = (t) => t - (B("b6") - 0.5);
/** The ring's hero (yellow): it stops at the back of the jam at sim 19.3 and leaves the front at 23.4 (film 34.8-38.9, b11). */
export const RING_HERO = 8;
/** The driver who eases off. */
export const TAPPER = 0;
/** The first car to stop dead (sim 8.1, film 23.6, in b8): eleven cars behind the tapper. */
export const FIRST_STOP = 10;
/** Seconds between one driver braking and the next one back (measured from the model, sim.js). */
export const WAVE_STEP = 0.36;
