// dimPalette(p, steps, { keep }): a palette with every key stepped down its
// ramp by `steps` (1-2 typical), for a lamp cue or a "dim the background"
// beat. Never a blend: each key moves to another colour already in the
// palette (the nearest darker one in perceptual lightness and hue, OKLab),
// so a dimmed frame stays on palette. Keys in `keep` (role colours, text
// paper) are untouched and are not used as targets. The darkest colour is
// the floor, so nothing goes to pure black unless the palette holds it.
// Pure and memoised per (palette, steps, keep).

import { unpack, toHex } from "./color.js";

const lin = (c) => {
  const v = c / 255;
  return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
};

/** OKLab [L, a, b] of a packed colour. */
function oklab(packed) {
  const [r8, g8, b8] = unpack(packed);
  const r = lin(r8);
  const g = lin(g8);
  const b = lin(b8);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
}

const cache = new WeakMap();

/**
 * @param p      palette from definePalette()
 * @param steps  ramp steps down (integer >= 0)
 * @param o      { keep: [keys] untouched, drop: OKLab L per step (default 0.11) }
 */
export function dimPalette(p, steps = 1, { keep = [], drop = 0.11 } = {}) {
  const n = Math.max(0, Math.round(steps));
  if (n === 0) return p;
  const memoKey = `${n}|${drop}|${[...keep].sort().join("")}`;
  let per = cache.get(p);
  if (!per) cache.set(p, (per = new Map()));
  const hit = per.get(memoKey);
  if (hit) return hit;

  const keepSet = new Set(keep);
  const keys = p.keys.filter((k) => !keepSet.has(k));
  // distinct candidate colours (by packed value)
  const cand = new Map();
  for (const k of keys) {
    const c = p.get(k);
    if (!cand.has(c)) cand.set(c, oklab(c));
  }
  const entries = [...cand.entries()];
  const darkest = entries.reduce((a, b) => (b[1][0] < a[1][0] ? b : a));
  const down = (c) => {
    const [L, A, B] = cand.get(c) || oklab(c);
    const target = L - drop;
    let best = null;
    let bestCost = Infinity;
    for (const [d, [L2, A2, B2]] of entries) {
      if (L2 >= L - 0.02) continue; // strictly darker
      const cost = (L2 - target) ** 2 * 4 + ((A2 - A * 0.85) ** 2 + (B2 - B * 0.85) ** 2) * 8;
      if (cost < bestCost) (bestCost = cost), (best = d);
    }
    return best ?? darkest[0];
  };
  const over = {};
  for (const k of keys) {
    let c = p.get(k);
    for (let i = 0; i < n; i++) c = down(c);
    over[k] = toHex(c);
  }
  const out = p.derive(over, `${p.name}-dim${n}`);
  per.set(memoKey, out);
  return out;
}
