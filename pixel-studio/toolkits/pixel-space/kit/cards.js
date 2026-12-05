// Cards and type: overlays drawn in screen space by sequence events
// ({ at, until, card: kit.cards.stamp({...}) }). Each factory returns
// card(g, k, ctx) where k = { t, age, left, start, end } in seconds.

import { step } from "../runtime/clock.js";

/**
 * Location or date stamp: a dark chip with an accent bar, typed on at
 * `rate` characters per second with a blinking cursor, dithered out at the end.
 * `shadow` is the key of the 1 px drop shadow (default the ink K).
 */
export function stamp({ text, sub = null, x = 8, y = null, rate = 26, accent = "Y", out = 0.35, shadow = "K" } = {}) {
  return (g, k) => {
    const shown = Math.min(text.length, Math.floor(k.age * rate));
    const subShown = sub ? Math.max(0, Math.min(sub.length, Math.floor(k.age * rate) - text.length - 3)) : 0;
    const main = g.measure(text, { font: "silkscreen" });
    const subM = sub ? g.measure(sub, { font: "pixelify" }) : { w: 0, h: 0 };
    const w = Math.max(main.w, subM.w) + 14;
    const h = sub ? 27 : 15;
    const Y = y ?? g.height - h - 10;
    const gg = k.left < out ? g.opacity(k.left / out) : g;
    gg.rect(x + 1, Y + 1, w, h, shadow);
    gg.rect(x, Y, w, h, "K");
    gg.rect(x, Y, 2, h, accent);
    gg.text(text.slice(0, shown), x + 8, Y + 4, { font: "silkscreen", color: "W" });
    if (sub && subShown) gg.text(sub.slice(0, subShown), x + 8, Y + 14, { font: "pixelify", color: "w" });
    const typing = shown < text.length || (sub && subShown < sub.length);
    if (typing || step(k.age, 2.5) % 2 === 0) {
      const done = shown >= text.length;
      const cx = done && sub ? x + 8 + g.measure(sub.slice(0, subShown), { font: "pixelify" }).w + 1 : x + 8 + g.measure(text.slice(0, shown), { font: "silkscreen" }).w + 1;
      const cy = done && sub ? Y + 15 : Y + 4;
      gg.rect(cx, cy, 4, done && sub ? 8 : 5, accent);
    }
  };
}

// meta: catalogue for the kit gallery (toolkits/pixel-space/tools/kitsheet.mjs); `demo` is
// one small cell showing the asset with its default params at time t.
export const meta = [
  { name: "cards.stamp", tags: ["card", "type", "location", "date"], params: { text: "string", sub: "string", rate: "chars/s", accent: "palette key", shadow: "palette key" },
    // Shown 2 s into the card, so the type has finished.
    demo: { w: 120, h: 44, draw: (g, t) => stamp({ text: "A PLACE", sub: "a year", x: 6, y: 8 })(g, { t, age: 2 + t, left: 5, start: 0, end: 7 + t }) } },
];
