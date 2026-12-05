// The plan of a short: one place that turns short.js (the beat sheet plus the story's meter and sound cues)
// into times. The overlay (kit/shortbrand.js), the mixer and the covers all read it, so the picture's
// hallmarks and the sound hits cannot drift apart. Pure and isomorphic.
//
// short.js (default export):
//   { title, bpm, beats: [{ id: "b1", plate: ["line", "*key* words"], dur | beats, sfx: [{ at, name, level }] }],
//     meter: { label, unit: "°", segments: [{ at, over, to, from?, ease?, label? }], payoffAt: "b9+0.4" },
//     close: { dur: 3.6 }, question: "why can owls turn their heads 270°?", ... }
// A cue (`at`) is seconds, "bN" (a beat's start), "bN+1.2" / "bN-0.5", or "end-3.6" (from the film's end).

import { planShort } from "./beatsheet.js";

/** Hallmark timings (identity.md): fixed for every film. */
export const HALLMARK = {
  popAt: 0.3,        // the square pops in (click + recoil), inside the 0.3-0.6 s window
  popDur: 0.3,
  recoilDur: 0.5,
  hopDur: 0.5,       // the hop (up and down), with squash on landing
  hopDelay: 0.1,     // from the number landing (thunk) to take-off ("Whaaaat?")
  closeDur: 3.6,
  closeWhaaaAt: 1.05, // seconds into the close: the square becomes the dot of the "?"
};

export function resolveCue(cue, plan, fallback = 0) {
  if (cue == null) return fallback;
  if (typeof cue === "number") return cue;
  const m = /^(?:(b\d+)|(end))\s*([+-]\s*[\d.]+)?$/.exec(String(cue).trim());
  if (!m) throw new Error(`bad cue "${cue}"`);
  const base = m[1] ? plan.beats.find((b) => b.id === m[1])?.start : plan.duration;
  if (base == null) throw new Error(`cue "${cue}": no such beat`);
  return base + (m[3] ? Number(m[3].replace(/\s+/g, "")) : 0);
}

const EASE = {
  linear: (u) => u,
  out: (u) => 1 - (1 - u) ** 3,
  in: (u) => u * u * u,
  inOut: (u) => (u < 0.5 ? 4 * u * u * u : 1 - (-2 * u + 2) ** 3 / 2),
};

/** close.scale, capped so the 3.35 s collapse (scaled) ends 0.15 s before the close does; 1 when unset. */
export function closeScaleOf(close) {
  if (close.scale == null) return 1;
  return Math.max(0.05, Math.min(close.scale, (close.closeDur - 0.15) / 3.35));
}

/** The whole plan: beats (planShort), meter, events. */
export function planOf(short) {
  const plan = planShort(short);
  const D = plan.duration;
  const close = { ...HALLMARK, ...(short.close || {}) };
  const closeStart = D - close.closeDur;
  const m = short.meter || { segments: [] };
  const segs = (m.segments || []).map((s) => ({ ...s, t0: resolveCue(s.at, plan), over: s.over ?? 1, ease: s.ease || "inOut" })).sort((a, b) => a.t0 - b.t0);
  let prev = m.start ?? 0;
  for (const s of segs) { s.v0 = s.from ?? prev; prev = s.to; }
  const payoffAt = m.payoffAt != null ? resolveCue(m.payoffAt, plan) : null;
  const events = {
    duration: D,
    pop: HALLMARK.popAt,
    payoff: payoffAt,
    hop: payoffAt != null ? payoffAt + HALLMARK.hopDelay : null,
    closeStart,
    closeWhaaa: closeStart + close.closeWhaaaAt * closeScaleOf(close),
    closeDur: close.closeDur,
    // opt-in: `close.scale` runs the whole collapse (shrink, dot, hold, return; 3.35 s at 1) faster.
    // When set it is capped so the return ends 0.15 s before the film does, leaving time for the plate and meter to come
    // back (else the last frame differs from frame one and the loop seam jumps). Unset = 1: existing films unchanged.
    closeScale: closeScaleOf(close),
  };
  return { ...plan, short, meter: { label: m.label ?? "", unit: m.unit ?? "", decimals: m.decimals ?? 0, sci: m.sci ?? null, segs, start: m.start ?? 0, text: m.text ?? null, mono: m.mono !== false, maxWidth: m.maxWidth ?? null }, events };
}

/** Meter value and label at time t. */
export function meterAt(plan, t) {
  const { segs, start, label } = plan.meter;
  let v = start, lab = label, unit = plan.meter.unit, decimals = plan.meter.decimals, sci = plan.meter.sci ?? null;
  let text = plan.meter.text ?? null; // opt-in placeholder (meter or segment `text: "???"`) shown instead of the digits; a segment's `text: null` clears it (2026-11-13, venus-hotter)
  for (const s of segs) {
    if (t < s.t0) break;
    const u = Math.min(1, Math.max(0, (t - s.t0) / s.over));
    // a segment may set `log: true` to ease through orders of magnitude (52 -> 8e67) instead of linearly (2026-11-13, card-shuffle)
    v = s.log && s.v0 > 0 && s.to > 0 ? Math.exp(Math.log(s.v0) + (Math.log(s.to) - Math.log(s.v0)) * EASE[s.ease](u)) : s.v0 + (s.to - s.v0) * EASE[s.ease](u);
    if (s.label != null) lab = s.label;
    if (s.unit != null) unit = s.unit;
    if (s.decimals != null) decimals = s.decimals; // a segment may change the precision (a count, then a percentage)
    if (s.sci !== undefined) sci = s.sci;         // a segment may switch scientific notation on (a threshold) or off (null)
    if (s.text !== undefined) text = s.text;
  }
  return { value: v, label: lab, unit, decimals, sci, text };
}

export function formatMeter(plan, v, unit = plan.meter.unit, decimals = plan.meter.decimals, sci = null) {
  const d = decimals ?? plan.meter.decimals;
  // opt-in scientific notation (meter or segment `sci: threshold`): at or above the threshold, "8 × 10⁶⁷" with `decimals` on the mantissa
  if (sci != null && Math.abs(v) >= sci && v !== 0) {
    let e = Math.floor(Math.log10(Math.abs(v))), m = Math.abs(v) / 10 ** e;
    if (Number(m.toFixed(d)) >= 10) { e += 1; m /= 10; }
    const SUP = { "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴", "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹", "-": "⁻" };
    return (v < 0 ? "-" : "") + m.toFixed(d) + "×10" + String(e).split("").map((c) => SUP[c]).join("") + unit;
  }
  const s = Math.abs(v).toFixed(d).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return (v < 0 ? "-" : "") + s + unit;
}

/** Which beat shows at t (or null). */
export function beatAt(plan, t) {
  return plan.beats.find((b) => t >= b.start && t < b.end) || null;
}
