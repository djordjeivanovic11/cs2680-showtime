// Keyframe tracks over resolved time. Each key: { t, ease?, ...values }.
// Numbers interpolate with the arriving key's easing; anything else (a look,
// a pose, a string) switches at its key. Missing fields carry forward, so a
// key only names what changes.

import { ease as easeOf, clamp01 } from "./ease.js";

/** Fill-forward and sort keys; returns compiled keys. */
export function compileKeys(keys) {
  const sorted = [...keys].sort((a, b) => a.t - b.t);
  const out = [];
  let prev = {};
  for (const k of sorted) {
    const { t, ease, ...vals } = k;
    const full = { ...prev, ...vals };
    out.push({ t, ease: easeOf(ease), vals: full, own: vals });
    prev = full;
  }
  return out;
}

/** Values at time t, plus the time the current non-numeric fields changed. */
export function evalKeys(keys, t) {
  if (!keys.length) return {};
  if (t <= keys[0].t) return { ...keys[0].vals };
  const last = keys[keys.length - 1];
  if (t >= last.t) return { ...last.vals };
  let i = 1;
  while (keys[i].t <= t) i++;
  const a = keys[i - 1];
  const b = keys[i];
  const u = b.ease(clamp01((t - a.t) / (b.t - a.t)));
  const out = { ...a.vals };
  for (const [k, v] of Object.entries(b.vals)) {
    const from = a.vals[k];
    if (typeof v === "number" && typeof from === "number") out[k] = from + (v - from) * u;
  }
  return out;
}

/** Index of the last key at or before t (-1 if before the first). */
export function keyIndexAt(keys, t) {
  let i = -1;
  for (let k = 0; k < keys.length; k++) if (keys[k].t <= t) i = k;
  return i;
}

/** Eased 0-1 progress of t through [a, b]. */
export function progress(t, a, b, e = "linear") {
  if (b <= a) return t >= b ? 1 : 0;
  return easeOf(e)(clamp01((t - a) / (b - a)));
}
