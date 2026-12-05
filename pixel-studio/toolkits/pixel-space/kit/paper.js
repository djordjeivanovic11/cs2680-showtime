// Paper: a notebook world on graph paper. Generic (any channel can recolour it
// through palette keys), deterministic, t-aware. First used by Pixel Paper.
//
// Keys used (with the paper defaults a palette should define):
//   paper, grid, shadow, back, crease, K (ink), graphite, C (pen blue),
//   blueD, Y (highlighter), YD, R (red pen), r (red shade), G (green tick).
//
// The house reveal is `fillIn`: a drawing appears cell by cell on the grid,
// each cell flashing a graphite hatch for a moment before its final art,
// like someone shading graph paper with a pen.

import { Framebuffer } from "../runtime/framebuffer.js";
import { Surface } from "../runtime/surface.js";
import { hash } from "../runtime/rng.js";
import { measureText } from "../runtime/text.js";
import { definePalette } from "../runtime/palette.js";

const clamp01 = (u) => (u < 0 ? 0 : u > 1 ? 1 : u);

// --- the sheet --------------------------------------------------------------

/**
 * A sheet of graph paper: paper fill, 1-px grid lines every `cell` px, and a
 * few seeded paper flecks. The grid phase is (ox, oy) in the surface's own
 * coordinates, so a camera move carries the grid with the paper.
 */
export function sheet(g, { x = 0, y = 0, w = g.width, h = g.height, cell = 8, ox = 0, oy = 0, flecks = 0, seed = 1, key = "paper", line = "grid" } = {}) {
  g.rect(x, y, w, h, key);
  const sx = x + ((((ox - x) % cell) + cell) % cell);
  const sy = y + ((((oy - y) % cell) + cell) % cell);
  for (let gx = sx; gx < x + w; gx += cell) g.rect(gx, y, 1, h, line);
  for (let gy = sy; gy < y + h; gy += cell) g.rect(x, gy, w, 1, line);
  if (flecks > 0) {
    const n = Math.round(w * h * flecks);
    for (let i = 0; i < n; i++) {
      const fx = x + Math.floor(hash(seed, i, 1) * w);
      const fy = y + Math.floor(hash(seed, i, 2) * h);
      g.px(fx, fy, "shadow");
    }
  }
}

// --- fill-in reveal ---------------------------------------------------------

const scratchPool = new Map();
function scratch(w, h, slot) {
  const k = `${w}x${h}#${slot}`;
  let fb = scratchPool.get(k);
  if (!fb) scratchPool.set(k, (fb = new Framebuffer(w, h)));
  fb.clear(0);
  return fb;
}

/**
 * Reveal a drawing cell by cell. `draw(s)` draws the finished art into a
 * scratch surface whose (0, 0) is the region's top-left (x, y), w x h. Cells
 * (aligned to the sheet grid through `ox, oy`) that contain art are ranked by
 * `order` and the first `u * n` are copied across; the newest few show a
 * graphite hatch first. u = 1 draws the art directly.
 *
 * order: "stroke" (top-left to bottom-right with seeded jitter, the default),
 *        "rows", "spiral" (centre out), or "random".
 */
export function fillIn(g, x, y, w, h, draw, { u = 1, cell = 8, ox = 0, oy = 0, order = "stroke", hatch = 0.06, seed = 1, slot = 0 } = {}) {
  u = clamp01(u);
  x = Math.round(x);
  y = Math.round(y);
  if (u >= 1) {
    draw(g.translate(x, y));
    return;
  }
  if (u <= 0) return;
  const fb = scratch(w, h, slot);
  draw(new Surface(fb, g.palette));
  // grid-aligned cells covering the region
  const c0x = Math.floor((x - ox) / cell) * cell + ox;
  const c0y = Math.floor((y - oy) / cell) * cell + oy;
  const cells = [];
  for (let cy = c0y; cy < y + h; cy += cell) {
    for (let cx = c0x; cx < x + w; cx += cell) {
      let any = false;
      for (let py = Math.max(cy, y); py < Math.min(cy + cell, y + h) && !any; py++)
        for (let px = Math.max(cx, x); px < Math.min(cx + cell, x + w); px++)
          if (fb.data[(py - y) * w + (px - x)] >>> 24) { any = true; break; }
      if (!any) continue;
      const i = (cx - c0x) / cell;
      const j = (cy - c0y) / cell;
      let r;
      if (order === "rows") r = j * 1000 + i;
      else if (order === "random") r = hash(seed, i, j);
      else if (order === "spiral") r = Math.hypot(cx + cell / 2 - (x + w / 2), cy + cell / 2 - (y + h / 2)) + hash(seed, i, j) * cell;
      else r = i + j * 1.3 + hash(seed, i, j) * 3;
      cells.push({ cx, cy, r });
    }
  }
  cells.sort((a, b) => a.r - b.r);
  const n = cells.length;
  const shown = u * n;
  const band = Math.max(1, Math.round(n * hatch));
  for (let k = 0; k < n && k < shown; k++) {
    const { cx, cy } = cells[k];
    const fresh = k > shown - band;
    for (let py = Math.max(cy, y); py < Math.min(cy + cell, y + h); py++) {
      for (let px = Math.max(cx, x); px < Math.min(cx + cell, x + w); px++) {
        const c = fb.data[(py - y) * w + (px - x)];
        if (!(c >>> 24)) continue;
        if (fresh) {
          if ((px + py) % 2 === 0) g.px(px, py, "graphite");
        } else g.px(px, py, c);
      }
    }
  }
}

// --- marks: highlighter, red pen ---------------------------------------------

/** A highlighter swipe, growing left to right with progress u, ragged ends. */
export function highlight(g, x, y, w, h, { u = 1, key = "Y", edge = "YD" } = {}) {
  const ww = Math.round(w * clamp01(u));
  if (ww <= 0) return;
  g.rect(x + 1, y, Math.max(0, ww - 2), h, key);
  g.rect(x, y + 1, 1, h - 2, key);
  if (ww >= w) g.rect(x + w - 1, y + 2, 1, h - 3, key);
  else g.rect(x + ww - 1, y, 2, h, key); // the chisel tip, square
  g.rect(x + 2, y + h - 1, Math.max(0, Math.min(ww, w - 3) - 2), 1, edge);
}

/** A red-pen strike through a run, hand-wobbled; progress u draws it left to right. */
export function strike(g, x, y, w, { u = 1, width = 2, key = "R" } = {}) {
  const wob = [0, 0, -1, -1, 0, 0, 1, 1];
  const n = Math.round(w * clamp01(u));
  for (let i = 0; i < n; i++) g.rect(x + i, y + wob[(i >> 2) % wob.length], 1, width, key);
}

/** A diagonal red-pen slash from (x0, y0) to (x1, y1), drawn to progress u. */
export function slash(g, x0, y0, x1, y1, { u = 1, width = 3, key = "R", shade = "r" } = {}) {
  const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
  const m = Math.round(n * clamp01(u));
  for (let i = 0; i <= m; i++) {
    const px = Math.round(x0 + ((x1 - x0) * i) / n);
    const py = Math.round(y0 + ((y1 - y0) * i) / n + (((i >> 3) % 2) ? 1 : 0));
    g.rect(px + 1, py + 1, width, width, shade);
    g.rect(px, py, width, width, key);
  }
}

// --- tools (the film's hands) ------------------------------------------------

/**
 * A pen-like tool lying at 45 degrees, nib at (x, y) pointing down-left.
 * kind: "redPen" | "pencil" | "ballpoint" | "highlighter". `lift` raises it
 * off the paper (the shadow detaches further).
 */
export function tool(g, kind, x, y, { lift = 1, len } = {}) {
  const spec = {
    redPen: { len: 48, body: "K", cap: "R", nib: "R", w: 4 },
    ballpoint: { len: 44, body: "C", cap: "blueD", nib: "K", w: 3 },
    pencil: { len: 44, body: "Y", cap: "shadow", nib: "graphite", w: 4 },
    highlighter: { len: 40, body: "Y", cap: "YD", nib: "Y", w: 6 },
  }[kind];
  const L = len || spec.len;
  const sh = 1 + Math.round(lift * 3);
  // shadow, then body: a staircase of w-wide squares along the 45-degree line
  for (let i = 0; i < L; i++) g.rect(x + i + sh, y - i + sh, spec.w, 1, "shadow");
  for (let i = 0; i < L; i++) {
    const k = i < 5 ? spec.nib : i > L - 8 ? spec.cap : spec.body;
    g.rect(x + i, y - i, spec.w, 1, k);
    g.px(x + i, y - i, "K");
    g.px(x + i + spec.w - 1, y - i, "K");
  }
  g.rect(x, y, 2, 1, "K"); // the point
}

// --- crumble ------------------------------------------------------------------

/**
 * A drawing breaking into grid cells that fall and scatter (progress u, 0-1).
 * `draw(s)` draws the intact art at its own (0, 0) into a w x h region at
 * (x, y). Each cell drops under gravity with a seeded delay and drift, and
 * fades out by Bayer dither near the end.
 */
export function crumble(g, x, y, w, h, draw, { u = 0, cell = 8, fall = 140, seed = 3, slot = 1 } = {}) {
  u = clamp01(u);
  if (u <= 0) return draw(g.translate(x, y));
  const fb = scratch(w, h, slot);
  draw(new Surface(fb, g.palette));
  for (let cy = 0; cy < h; cy += cell) {
    for (let cx = 0; cx < w; cx += cell) {
      const i = cx / cell;
      const j = cy / cell;
      const delay = hash(seed, i, j) * 0.35 + (1 - cy / h) * 0.15;
      const v = clamp01((u - delay) / (1 - delay));
      const dy = Math.round(fall * v * v);
      const dx = Math.round((hash(seed, i, j + 99) - 0.5) * 30 * v);
      const gg = v > 0.7 ? g.opacity(1 - (v - 0.7) / 0.3) : g;
      for (let py = cy; py < Math.min(cy + cell, h); py++)
        for (let px = cx; px < Math.min(cx + cell, w); px++) {
          const c = fb.data[py * w + px];
          if (c >>> 24) gg.px(x + px + dx, y + py + dy, c);
        }
    }
  }
}

// --- peel -----------------------------------------------------------------

/**
 * A corner peel over a w x h rectangle at (x, y). Progress u lifts the
 * bottom-right corner along a 45-degree crease until, at u = 1, the flap
 * reaches `max` (fraction of min(w, h)). `under(s)` draws what the peel
 * reveals, at the rectangle's own (0, 0); `over(s)` draws the face.
 */
export function peel(g, x, y, w, h, { u = 0, max = 0.9, over, under, flap = "back", crease = "crease", shadow = "shadow" } = {}) {
  u = clamp01(u);
  const f = Math.round(Math.min(w, h) * max * u); // crease distance from the corner, along each edge
  const inCut = (c, r) => c + r + 1 > w + h - f; // beyond the crease (bottom-right)
  // the face, minus the peeled corner
  const fb = scratch(w, h, 2);
  if (over) over(new Surface(fb, g.palette));
  const ub = scratch(w, h, 3);
  if (under) under(new Surface(ub, g.palette));
  for (let r = 0; r < h; r++)
    for (let c = 0; c < w; c++) {
      const src = inCut(c, r) ? ub.data[r * w + c] : fb.data[r * w + c];
      if (src >>> 24) g.px(x + c, y + r, src);
    }
  if (f <= 0) return;
  // the flap: the cut triangle reflected across the crease, onto the face
  for (let r = 0; r < h; r++)
    for (let c = 0; c < w; c++) {
      if (inCut(c, r)) continue;
      // reflection of (c, r) across the line c + r = w + h - f lies at (w+h-f-r-1, w+h-f-c-1)
      const rc = w + h - f - r - 1;
      const rr = w + h - f - c - 1;
      if (rc < w && rr < h && inCut(rc, rr)) {
        const near = c + r > w + h - f - 2 * Math.max(2, Math.round(f / 6));
        g.px(x + c, y + r, near ? crease : flap);
      }
    }
  // the flap's shadow on the face: a 2-px line along its outer edges
  for (let r = 0; r < h; r++)
    for (let c = 0; c < w; c++) {
      if (inCut(c, r)) continue;
      const rc = w + h - f - r - 1;
      const rr = w + h - f - c - 1;
      const onFlap = rc < w && rr < h && inCut(rc, rr);
      if (onFlap) continue;
      const nb = (dc, dr) => {
        const c2 = c + dc;
        const r2 = r + dr;
        if (c2 >= w || r2 >= h || inCut(c2, r2)) return false;
        const a = w + h - f - r2 - 1;
        const b = w + h - f - c2 - 1;
        return a < w && b < h && inCut(a, b);
      };
      if (nb(1, 0) || nb(0, 1) || nb(2, 0) || nb(0, 2)) g.px(x + c, y + r, shadow);
    }
}

// --- the brand mark and wordmark (moved from channels/pixel-paper/brand) ------

/**
 * One square of pen blue, n x n at (x, y), its bottom-right corner peeled up
 * along a 45-degree crease `fold` px from the corner.
 */
export function peeledPixel(g, x, y, n, fold, { face = "C", shade = "blueD", back = "back", crease = "crease", shadow = 0 } = {}) {
  x = Math.round(x);
  y = Math.round(y);
  const cut = (c, r) => c + r + 1 > 2 * n - fold;
  const flap = (c, r) => !cut(c, r) && c >= n - fold && r >= n - fold;
  if (shadow) {
    for (let r = 0; r < n; r++)
      for (let c = 0; c < n; c++) if (!cut(c, r)) g.px(x + c + shadow, y + r + shadow, "shadow");
  }
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (cut(c, r)) continue;
      if (flap(c, r)) {
        const nearCrease = c + r + 1 > 2 * n - fold - Math.max(2, Math.round(fold / 5)) * 2;
        g.px(x + c, y + r, nearCrease ? crease : back);
      } else g.px(x + c, y + r, face);
    }
  }
  const s = fold >= 3 ? Math.max(1, Math.round(fold / 10)) : 0;
  for (let i = 0; i < s; i++) {
    g.rect(x + n - fold, y + n - fold - 1 - i, fold, 1, shade);
    g.rect(x + n - fold - 1 - i, y + n - fold, 1, fold, shade);
  }
}

const ASC = 4;
const GLYPHS = {
  p: ["#######..", "########.", "###...###", "##.....##", "##.....##", "##.....##", "##.....##", "###...###", "########.", "#######..", "##.......", "##.......", "##.......", "##......."],
  i: ["##", "##", "##", "##", "##", "##", "##", "##", "##", "##"],
  x: ["##.....##", "###...###", ".###.###.", "..#####..", "...###...", "...###...", "..#####..", ".###.###.", "###...###", "##.....##"],
  e: ["..#####..", ".#######.", "###...###", "##.....##", "#########", "#########", "##.......", "###......", ".########", "..######."],
  l: ["##", "##", "##", "##", "##", "##", "##", "##", "##", "##", "##", "##", "##", "##"],
  a: ["..#######", ".########", "###...###", "##.....##", "##.....##", "##.....##", "##.....##", "###...###", ".########", "..#######"],
  r: ["######.", "#######", "###....", "##.....", "##.....", "##.....", "##.....", "##.....", "##.....", "##....."],
};
const TOP = { l: 0 };
const TRACK = 2;
const SPACE = 7;

/** Width and height of the wordmark at integer scale k. */
export function wordmarkSize(str = "pixel paper", k = 1) {
  let w = 0;
  for (const ch of str) w += (ch === " " ? SPACE : GLYPHS[ch][0].length + TRACK) * k;
  return { w: w - TRACK * k, h: 18 * k };
}

/** The "pixel paper" wordmark, top-left at (x, y); the i's dot is a small peeled pixel. */
export function wordmark(g, x, y, { str = "pixel paper", k = 1, color = "K", dot = "C", u = 1 } = {}) {
  let pen = Math.round(x);
  const letters = [...str].filter((c) => c !== " ").length;
  let drawn = 0;
  for (const ch of str) {
    if (ch === " ") {
      pen += SPACE * k;
      continue;
    }
    const rows = GLYPHS[ch];
    if (drawn++ >= Math.ceil(clamp01(u) * letters)) break;
    const top = y + (TOP[ch] ?? ASC) * k;
    rows.forEach((row, r) => {
      for (let c = 0; c < row.length; c++) if (row[c] === "#") g.rect(pen + c * k, top + r * k, k, k, color);
    });
    if (ch === "i") {
      const n = 4 * k;
      peeledPixel(g, pen - k, y - k, n, Math.max(2, Math.round(n * 0.38)), { face: dot, back: "blueL", crease: "blueL" });
    }
    pen += (rows[0].length + TRACK) * k;
  }
}

/** Pixelify sentences with readable 4-px word spaces (the atlas space is 2 px). */
export const words = (s) => s.replace(/ /g, "  ");

/** "FIG. 3" style caption in Silkscreen. */
export function figLabel(g, text, x, y, color = "graphite") {
  return g.text(text, x, y, { font: "silkscreen", color });
}

/** An index card: white, a red top rule, blue lines. */
export function indexCard(g, x, y, w, h) {
  g.rect(x + 2, y + 2, w, h, "shadow");
  g.rect(x, y, w, h, "back");
  g.frame(x, y, w, h, "K");
  g.rect(x + 1, y + 11, w - 2, 1, "R");
  for (let ly = y + 23; ly < y + h - 2; ly += 12) g.rect(x + 1, ly, w - 2, 1, "blueL");
}

/**
 * The evidence ribbon: a fixed two-row card that says what kind of picture
 * this is. kind: "MEASURED" | "CALCULATED" | "ILLUSTRATIVE" | "SIMPLIFIED";
 * scope: the second row (model, source). Readable on a phone (pixelify x1).
 */
export function evidenceRibbon(g, x, y, { kind = "MEASURED", scope = "", u = 1 } = {}) {
  if (u <= 0) return;
  // kind row silkscreen x2 (cap 10, tier A on a phone), scope row pixelify x1 (tier B)
  const a = measureText(kind, { font: "silkscreen", scale: 2 }).w;
  const b = measureText(words(scope), { font: "pixelify" }).w;
  const w = Math.max(a, b) + 10;
  const h = scope ? 30 : 18;
  const gg = u < 1 ? g.opacity(u) : g;
  gg.rect(x + 1, y + 1, w, h, "shadow");
  gg.rect(x, y, w, h, "back");
  gg.frame(x, y, w, h, "graphite");
  gg.rect(x, y, 3, h, kind === "ILLUSTRATIVE" || kind === "SIMPLIFIED" ? "graphite" : "C");
  gg.text(kind, x + 6, y - 2, { font: "silkscreen", scale: 2, color: "K" });
  if (scope) gg.text(words(scope), x + 6, y + 17, { font: "pixelify", color: "graphite" });
}

/** A chapter tab: circled number and title, silkscreen x2. */
export function chapterTab(g, x, y, { n, title, u = 1 } = {}) {
  if (u <= 0) return;
  const gg = u < 1 ? g.opacity(u) : g;
  const tw = measureText(title, { font: "silkscreen", scale: 2 }).w;
  gg.rect(x + 2, y + 2, tw + 42, 26, "shadow");
  gg.rect(x, y, tw + 42, 26, "back");
  gg.frame(x, y, tw + 42, 26, "K");
  gg.ellipse(x + 15, y + 13, 10, 10, "C");
  const nw = measureText(String(n), { font: "silkscreen", scale: 2 }).w;
  gg.text(String(n), x + 15 - Math.floor(nw / 2), y + 2, { font: "silkscreen", scale: 2, color: "back" }); // caps rows 8-17
  gg.text(title, x + 32, y + 4, { font: "silkscreen", scale: 2, color: "K" });
}

// --- gallery ----------------------------------------------------------------

const bg = (g, w, h) => sheet(g, { w, h });
export const meta = [
  { name: "paper.sheet", tags: ["paper", "grid", "background"], params: { cell: "px", ox: "px", oy: "px", flecks: "0-1", seed: "int" },
    demo: { w: 96, h: 64, draw: (g) => sheet(g, { w: 96, h: 64, flecks: 0.01 }) } },
  { name: "paper.fillIn", tags: ["paper", "reveal", "transition"], params: { u: "0-1", cell: "px", order: "stroke|rows|spiral|random", seed: "int" },
    demo: { w: 96, h: 64, draw: (g, t) => (bg(g, 96, 64), fillIn(g, 8, 8, 80, 48, (s) => (s.rect(0, 0, 80, 48, "C"), s.frame(0, 0, 80, 48, "K")), { u: (t % 2) / 1.6 })) } },
  { name: "paper.highlight", tags: ["paper", "mark", "highlighter"], params: { u: "0-1" },
    demo: { w: 96, h: 24, draw: (g, t) => (bg(g, 96, 24), highlight(g, 6, 6, 84, 11, { u: Math.min(1, t) })) } },
  { name: "paper.strike", tags: ["paper", "mark", "red pen"], params: { u: "0-1", width: "px" },
    demo: { w: 96, h: 24, draw: (g, t) => (bg(g, 96, 24), strike(g, 6, 11, 84, { u: Math.min(1, t) })) } },
  { name: "paper.slash", tags: ["paper", "mark", "red pen"], params: { u: "0-1", width: "px" },
    demo: { w: 64, h: 64, draw: (g, t) => (bg(g, 64, 64), slash(g, 6, 6, 56, 56, { u: Math.min(1, t) })) } },
  { name: "paper.tool", tags: ["paper", "tool", "pen", "pencil"], params: { kind: "redPen|ballpoint|pencil|highlighter", lift: "0-1" },
    demo: { w: 120, h: 64, draw: (g) => (bg(g, 120, 64), tool(g, "redPen", 4, 58), tool(g, "ballpoint", 32, 58), tool(g, "pencil", 60, 58), tool(g, "highlighter", 84, 58)) } },
  { name: "paper.crumble", tags: ["paper", "fx", "break"], params: { u: "0-1", cell: "px", fall: "px", seed: "int" },
    demo: { w: 96, h: 96, draw: (g, t) => (bg(g, 96, 96), crumble(g, 24, 8, 48, 40, (s) => (s.rect(0, 0, 48, 40, "graphite"), s.frame(0, 0, 48, 40, "K")), { u: (t % 2) / 2, fall: 50 })) } },
  { name: "paper.peel", tags: ["paper", "reveal", "peel"], params: { u: "0-1", max: "0-1" },
    demo: { w: 96, h: 72, draw: (g, t) => (bg(g, 96, 72), peel(g, 8, 8, 80, 56, { u: Math.min(1, (t % 2) / 1.5), max: 0.6, over: (s) => (s.rect(0, 0, 80, 56, "C"), s.frame(0, 0, 80, 56, "K")), under: (s) => s.text("HI", 50, 30, { font: "silkscreen", color: "K" }) })) } },
  { name: "paper.peeledPixel", tags: ["paper", "brand", "mark"], params: { n: "px", fold: "px", shadow: "px" },
    demo: { w: 48, h: 48, draw: (g) => (bg(g, 48, 48), peeledPixel(g, 8, 8, 32, 11, { shadow: 2 })) } },
  { name: "paper.wordmark", tags: ["paper", "brand", "text"], params: { k: "int", u: "0-1" },
    demo: { w: 110, h: 28, draw: (g) => (bg(g, 110, 28), wordmark(g, 6, 6)) } },
  { name: "paper.evidenceRibbon", tags: ["paper", "label", "honesty"], params: { kind: "MEASURED|CALCULATED|ILLUSTRATIVE|SIMPLIFIED", scope: "string" },
    demo: { w: 150, h: 34, draw: (g) => (bg(g, 150, 34), evidenceRibbon(g, 4, 4, { kind: "MEASURED", scope: "a small open model" })) } },
  { name: "paper.chapterTab", tags: ["paper", "label", "chapter"], params: { n: "int", title: "string", u: "0-1" },
    demo: { w: 150, h: 30, draw: (g) => (bg(g, 150, 30), chapterTab(g, 4, 4, { n: 2, title: "TOKENS" })) } },
  { name: "paper.indexCard", tags: ["paper", "card"], params: { w: "px", h: "px" },
    demo: { w: 110, h: 56, draw: (g) => (bg(g, 110, 56), indexCard(g, 4, 4, 100, 44)) } },
];

/**
 * The paper inks as a palette, for the gallery: catalog demos draw under any
 * palette the gallery picks (nightCity in the tests), so they bring their own.
 */
export const PAPER_INKS = definePalette(
  {
    paper: "#F6F2E9", grid: "#E6DFCF", shadow: "#DCD3C0", crease: "#E9E3D5", back: "#FFFDF8",
    K: "#16161D", graphite: "#6F6A60", C: "#2F54FF", blueD: "#1D35B3", blueL: "#B3C2FF",
    Y: "#FFE14D", YD: "#F0C419", R: "#F0452D", r: "#B8321F", G: "#17A86B", H: "#6CC4F0", E: "#2E86BF",
  },
  "paperInks",
);
for (const m of meta) {
  const draw = m.demo.draw;
  m.demo.draw = (g, t) => draw(g.withPalette(PAPER_INKS), t);
}
