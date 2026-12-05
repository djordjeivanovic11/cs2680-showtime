// A rosette badge (2026-11-06, kit v2, builder g1): a round pleated rosette
// with two ribbon tails and a letter, that can pin itself on with a bounce,
// flip edge-on and swap on a step, or be blank. Pure, seeded, t-aware,
// palette keys only; names no party: keys and letter come in as params.

import { step } from "../runtime/clock.js";

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));

/**
 * A rosette centred on (x, y), `size` px across (5 = icon, 9 = avenue,
 * 15-21 = hero). keys { fill, shade } (the colour), letter (drawn when the
 * rosette is 9 px or more), blank: a cream rosette with no letter (keys
 * ignored, uses `blankKeys`). pin 0-1 (null = pinned): it flies in from
 * `from` [dx, dy] (relative), spinning, then lands and bounces (0.75-1).
 * flip 0-1: the rosette turns edge-on (width shrinks to 1 px) and comes back;
 * at the half way it swaps to `next` ({ keys, letter, blank }). tails: the
 * two ribbon tails. Returns { x, y, r } (the drawn centre).
 */
export function rosette(g, x, y, { size = 9, keys = { fill: "W", shade: "w" }, letter = null, blank = false, blankKeys = { fill: "W", shade: "w" }, pin = null, from = [-40, -30], flip = null, next = null, tails = true, t = 0, ink = "K", letterKey = "W" } = {}) {
  let cx = x;
  let cy = y;
  let sx = 1;
  let face = { keys, letter, blank };
  if (pin != null && pin < 1) {
    const p = clamp(pin);
    if (p <= 0) return { x, y, r: 0 };
    if (p < 0.75) {
      const e = 1 - (1 - p / 0.75) ** 2;
      cx = Math.round(x + from[0] * (1 - e));
      cy = Math.round(y + from[1] * (1 - e) - Math.sin(Math.PI * e) * 10);
      sx = Math.abs(Math.cos(step(t, 12) * 0.9));
    } else {
      const b = (p - 0.75) / 0.25;
      cy = Math.round(y - Math.sin(Math.PI * b) * Math.max(1, size * 0.25));
    }
  }
  if (flip != null && flip > 0 && flip < 1) {
    sx = Math.abs(Math.cos(Math.PI * flip));
    if (flip >= 0.5 && next) face = { keys: next.keys ?? keys, letter: next.letter ?? null, blank: !!next.blank };
  } else if (flip != null && flip >= 1 && next) {
    face = { keys: next.keys ?? keys, letter: next.letter ?? null, blank: !!next.blank };
  }
  const k = face.blank ? blankKeys : face.keys;
  const r = Math.max(2, Math.floor(size / 2));
  const rx = Math.max(0.6, r * sx);
  // Ribbon tails (behind), splayed, notched.
  if (tails && size >= 5) {
    const tl = Math.max(2, Math.round(r * 0.9));
    const tw = Math.max(1, Math.round(r * 0.45));
    for (const s of [-1, 1]) {
      const tx = Math.round(cx + s * Math.max(1, rx * 0.35) - (s < 0 ? tw : 0));
      g.rect(tx - 1, cy + r - 1, tw + 2, tl + 1, ink);
      g.rect(tx, cy + r - 1, tw, tl, k.shade);
      if (tw >= 2) g.px(tx + (s < 0 ? 0 : tw - 1), cy + r - 1 + tl - 1, ink);
    }
  }
  // The pleated disc.
  g.ellipse(cx, cy, rx + 1, r + 1, ink);
  g.ellipse(cx, cy, rx, r, k.fill);
  if (size >= 9 && sx > 0.5) {
    // pleats: a ring of shade ticks, and a lit inner disc
    const n = 10;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      g.px(Math.round(cx + Math.cos(a) * (rx - 0.5)), Math.round(cy + Math.sin(a) * (r - 0.5)), k.shade);
    }
    g.ellipse(cx, cy, rx * 0.62, r * 0.62, k.fill);
  }
  if (size >= 7) g.px(Math.round(cx - rx * 0.5), cy - Math.round(r * 0.5), "l");
  const L = face.blank ? null : face.letter;
  if (L && size >= 9 && sx > 0.6) {
    const sc = size >= 19 ? 2 : 1;
    const m = g.measure(L, { font: "silkscreen", scale: sc });
    g.text(L, Math.round(cx - m.w / 2), Math.round(cy - 4 * sc), { font: "silkscreen", scale: sc, color: letterKey });
  }
  return { x: cx, y: cy, r };
}

export const meta = [
  { name: "props.rosette", tags: ["props", "badge", "rosette", "pin", "flip", "election"], params: { size: "px (5/9/15-21)", keys: "{fill, shade}", letter: "string", blank: "bool", pin: "0-1 (flies in, bounces)", from: "[dx, dy]", flip: "0-1 (edge-on swap)", next: "{keys, letter, blank}", tails: "bool", t: "s" },
    demo: { w: 150, h: 50, draw: (g, t) => {
      g.rect(0, 0, 150, 50, "B");
      rosette(g, 18, 22, { size: 5, keys: { fill: "R", shade: "r" } });
      rosette(g, 40, 22, { size: 9, keys: { fill: "R", shade: "r" }, letter: "A" });
      rosette(g, 70, 20, { size: 17, keys: { fill: "G", shade: "t" }, letter: "B", pin: (t % 1.5) / 1.2, t });
      rosette(g, 104, 20, { size: 17, keys: { fill: "R", shade: "r" }, letter: "A", flip: (t % 1) , next: { keys: { fill: "G", shade: "t" }, letter: "B" } });
      rosette(g, 134, 20, { size: 15, blank: true });
    } } },
];
