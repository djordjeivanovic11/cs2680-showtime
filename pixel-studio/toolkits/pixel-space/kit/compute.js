// Compute: computers and language models as paper props. Generic (no topic
// text baked in), deterministic, t-aware. First used by Pixel Paper.
//
// Keys: paper, back, shadow, grid, K, graphite, C (pen blue), blueD, blueL,
// R (stop), H (hero stripe, a film's topic colour), E (its shade).

import { measureText } from "../runtime/text.js";
import { words, PAPER_INKS } from "./paper.js";

const clamp01 = (u) => (u < 0 ? 0 : u > 1 ? 1 : u);

// --- the Enter key -------------------------------------------------------------

/**
 * An ISO Enter keycap (the inverted L), top-left at (x, y), w x h (default
 * 72 x 84) at rest. `press` 0-1 sinks the cap `travel` px into its 3-D sides.
 */
export function keycap(g, x, y, { w = 72, h = 84, press = 0, travel = 6, label = "ENTER" } = {}) {
  const d = travel;
  const p = Math.round(clamp01(press) * travel);
  const notch = Math.round(w * 0.22); // the bottom part is narrower on the left
  const split = Math.round(h * 0.45);
  const shape = (ox, oy, key) => {
    g.rect(x + ox, y + oy, w, split, key);
    g.rect(x + ox + notch, y + oy + split, w - notch, h - split, key);
  };
  // drop shadow and the key's sides (visible below the cap by d - p px)
  shape(d + 2, d + 2, "shadow");
  for (let i = d; i > p; i--) shape(0, i, i === d ? "K" : "grid");
  // the cap
  shape(0, p, "K");
  g.rect(x + 1, y + p + 1, w - 2, split - 1, "back");
  g.rect(x + notch + 1, y + p + split - 1, w - notch - 2, h - split, "back");
  // a soft top-left highlight edge
  g.rect(x + 2, y + p + 2, w - 4, 1, "paper");
  g.rect(x + 2, y + p + 2, 1, split - 3, "paper");
  // label and return arrow
  const tw = measureText(label, { font: "silkscreen", scale: 2 }).w;
  g.text(label, x + Math.round((w - tw) / 2), y + p + 8, { font: "silkscreen", scale: 2, color: "K" });
  const ax = x + notch + Math.round((w - notch) / 2) + 10;
  const ay = y + p + split + Math.round((h - split) / 2) - 2;
  g.rect(ax, ay - 12, 3, 14, "K"); // the up stroke
  g.rect(ax - 22, ay, 25, 3, "K"); // the shaft
  for (let i = 0; i < 6; i++) g.rect(ax - 22 + i, ay + 1 - i, 1, 1 + 2 * i, "K"); // the head
}

// --- tiles -------------------------------------------------------------------

const TILE = {
  XL: { h: 56, font: "silkscreen", scale: 4, pad: 10, ty: 18, d: 4, clip: 9 },
  L: { h: 24, font: "silkscreen", scale: 2, pad: 6, ty: 7, d: 2, clip: 5 },
  M: { h: 13, font: "silkscreen", scale: 1, pad: 4, ty: 4, d: 1, clip: 3 },
  S: { h: 6, font: null, scale: 1, pad: 0, ty: 0, d: 1, clip: 2 },
};

/** Width of a token tile for `text` at `size` (without its side depth). */
export function tileWidth(text, size = "L") {
  const s = TILE[size];
  if (!s.font) return 6;
  const body = text.replace(/^ /, "").toUpperCase();
  const space = /^ /.test(text) ? 2 * s.scale + 2 : 0;
  // a blank tile (no word shown) is as wide as a two-letter one
  const bw = body ? measureText(body, { font: s.font, scale: s.scale }).w : 10 * s.scale;
  return bw + 2 * s.pad + space;
}

/**
 * A paper token tile, top-left at (x, y). owner: "you" (white), "model" (pen
 * blue), "thinking" (hatched graphite), "stop" (red). `hero` clips the
 * top-right corner and adds a stripe in H, so the tile is findable in every
 * shot by shape and colour. A leading space in `text` is drawn as a small
 * bracket before the word. `lift` raises it (detached shadow). Returns its width.
 */
export function tokenTile(g, x, y, { text = "", size = "L", owner = "you", hero = false, lift = 0, squash = 0, eyes = null } = {}) {
  const s = TILE[size];
  x = Math.round(x);
  y = Math.round(y);
  const w = tileWidth(text, size);
  const h = s.h - squash;
  const ty = y + squash;
  const face = owner === "model" ? "C" : owner === "stop" ? "R" : "back";
  const ink = owner === "model" || owner === "stop" ? "back" : owner === "thinking" ? "graphite" : "K";
  const c = hero ? s.clip : 0;
  const sh = s.d + Math.round(lift);
  // shadow / thickness
  g.rect(x + sh, ty + sh, w, h, "shadow");
  // face with a clipped top-right corner for the hero
  for (let r = 0; r < h; r++) {
    const cut = c && r < c ? c - r : 0;
    g.rect(x, ty + r, w - cut, 1, face);
  }
  // outline
  g.rect(x, ty, w - c, 1, "K");
  g.rect(x, ty + h - 1, w, 1, "K");
  g.rect(x, ty, 1, h, "K");
  g.rect(x + w - 1, ty + c, 1, h - c, "K");
  for (let i = 0; i < c; i++) g.px(x + w - c + i, ty + i, "K");
  if (owner === "thinking") for (let r = 1; r < h - 1; r += 2) for (let q = 1 + (r % 4 === 1 ? 0 : 2); q < w - 1; q += 4) g.px(x + q, ty + r, "grid");
  if (hero) g.rect(x + 1, ty + h - 1 - Math.max(1, Math.round(s.h / 12)), w - 2, Math.max(1, Math.round(s.h / 12)), "H");
  if (!s.font) {
    g.rect(x + 1, ty + 2, w - 2, 1, ink === "back" ? "blueL" : "graphite"); // a text stripe, no letters
    return w;
  }
  let tx = x + s.pad;
  if (/^ /.test(text)) {
    // the space mark: a centred dot before the word (a bracket read as the letter "u" on phones;
    // final screening 2026-11-07), in a lighter tone than the letters. Same width as before.
    const d = Math.max(1, s.scale);
    const dy = ty + s.ty + Math.round((5 * s.scale - d) / 2); // caps occupy ty + s.ty .. + 5*scale
    g.rect(tx + Math.floor((2 * s.scale - d) / 2), dy, d, d, ink === "K" ? "graphite" : ink === "back" ? "blueL" : ink);
    tx += 2 * s.scale + 2;
  }
  const body = text.replace(/^ /, "").toUpperCase();
  if (body) g.text(body, tx, ty + s.ty - 3 * s.scale, { font: s.font, scale: s.scale, color: ink }); // silkscreen caps sit 3 rows below the line top
  if (eyes && (size === "L" || size === "XL")) {
    const k = size === "XL" ? 2 : 1;
    const ex = x + (eyes === "left" ? 3 : w - 9 * k);
    g.rect(ex, ty + 3 * k, k, 2 * k, "K");
    g.rect(ex + 3 * k, ty + 3 * k, k, 2 * k, "K");
  }
  return w;
}

/** A row of tiles from token records [{ text }], left to right; returns the end x. */
export function tileRow(g, x, y, tiles, { size = "L", gap = 3, owner = "you", hero = -1, lifts = [] } = {}) {
  let pen = x;
  tiles.forEach((tk, i) => {
    pen += tokenTile(g, pen, y - (lifts[i] || 0), { text: tk.text, size, owner, hero: i === hero, lift: lifts[i] || 0 }) + gap;
  });
  return pen - gap;
}

// --- the chat box ----------------------------------------------------------------

/**
 * A generic chat window, top-left (x, y), w x h. A typed `title` in the bar
 * (no logo), a question typed into the input row up to `typed` (0-1), a blink
 * cursor, and an answer pane the caller fills (returns its rect).
 */
export function chatBox(g, x, y, { w = 264, h = 132, title = "", question = "", typed = 1, cursor = true, t = 0, font = "pixelify", scale = 2 } = {}) {
  g.rect(x + 2, y + 2, w, h, "shadow");
  g.rect(x, y, w, h, "back");
  g.frame(x, y, w, h, "K");
  // title bar
  g.rect(x + 1, y + 1, w - 2, 14, "paper");
  g.rect(x, y + 15, w, 1, "K");
  for (let i = 0; i < 3; i++) {
    g.ellipse(x + 9 + i * 9, y + 8, 3, 3, "K");
    g.ellipse(x + 9 + i * 9, y + 8, 2, 2, "back");
  }
  if (title) {
    // silkscreen x2 so the name reads on a phone (cap 10)
    const tw = measureText(title, { font: "silkscreen", scale: 2 }).w;
    g.text(title, x + Math.round((w - tw) / 2), y - 4, { font: "silkscreen", scale: 2, color: "graphite" });
  }
  // input row
  const iy = y + h - 30;
  g.rect(x + 8, iy, w - 16, 22, "paper");
  g.frame(x + 8, iy, w - 16, 22, "graphite");
  const q = words(question);
  const shown = q.slice(0, Math.round(clamp01(typed) * q.length));
  const qw = shown ? measureText(shown, { font, scale }).w : 0;
  if (shown) g.text(shown, x + 14, iy + 2, { font, scale, color: "K" });
  if (cursor && Math.floor(t * 2) % 2 === 0) g.rect(x + 15 + qw, iy + 4, 2, 15, "K");
  return { pane: [x + 8, y + 22, w - 16, h - 60], input: [x + 8, iy, w - 16, 22] };
}

// --- gallery ----------------------------------------------------------------

const bg = (g, w, h) => {
  g.rect(0, 0, w, h, "paper");
  for (let i = 0; i < w; i += 8) g.rect(i, 0, 1, h, "grid");
  for (let j = 0; j < h; j += 8) g.rect(0, j, w, 1, "grid");
};
export const meta = [
  { name: "compute.keycap", tags: ["compute", "keyboard", "key", "enter"], params: { w: "px", h: "px", press: "0-1", travel: "px", label: "string" },
    demo: { w: 96, h: 104, draw: (g, t) => (bg(g, 96, 104), keycap(g, 10, 6, { press: (t * 2) % 1 < 0.2 ? 1 : 0 })) } },
  { name: "compute.tokenTile", tags: ["compute", "token", "tile", "text"], params: { text: "string", size: "XL|L|M|S", owner: "you|model|thinking|stop", hero: "bool", lift: "px", eyes: "left|right|null" },
    demo: { w: 240, h: 100, draw: (g) => { bg(g, 240, 100); let x = 6; for (const o of [{ text: "Why" }, { text: " blue", hero: true }, { text: " sky", owner: "model" }]) x += tokenTile(g, x, 6, o) + 6; x = 6; for (const o of [{ text: "STOP", owner: "stop", size: "M" }, { text: " is", size: "M", owner: "thinking" }, { text: "", size: "S", hero: true }]) x += tokenTile(g, x, 40, o) + 6; tokenTile(g, 120, 38, { text: "hi", size: "XL", eyes: "left" }); } } },
  { name: "compute.tileRow", tags: ["compute", "token", "tile", "text"], params: { size: "XL|L|M|S", gap: "px", owner: "key", hero: "index" },
    demo: { w: 220, h: 34, draw: (g) => (bg(g, 220, 34), tileRow(g, 4, 4, [{ text: "Why" }, { text: " is" }, { text: " the" }, { text: " sky" }, { text: " blue" }, { text: "?" }], { hero: 4 })) } },
  { name: "compute.chatBox", tags: ["compute", "chat", "window", "ui"], params: { w: "px", h: "px", title: "string", question: "string", typed: "0-1", cursor: "bool", t: "s" },
    demo: { w: 280, h: 148, draw: (g, t) => (bg(g, 280, 148), chatBox(g, 6, 6, { title: "CHAT", question: "Why is the sky blue?", typed: Math.min(1, t / 2), t })) } },
];

// gallery demos bring the paper inks (see paper.js PAPER_INKS)
for (const m of meta) {
  const draw = m.demo.draw;
  m.demo.draw = (g, t) => draw(g.withPalette(PAPER_INKS), t);
}
