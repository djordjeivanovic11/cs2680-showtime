// Props and interiors: dealerships, showrooms, price staircases, TVs, paper
// (newspapers, magazines, letters, spec sheets, typed pages, quote cards),
// faxes, desks, signs, stickers, checkpoints, border posts, flags, calendars,
// speech bubbles, gavels, doors and crash-test sleds.
//
// Pure, seeded, t-aware; palette keys only; no brands, logos or badges (any
// words come in as parameters). Conventions:
// - (x, y) is the ground-contact point (bottom-centre) for things that stand
//   on the ground, and the top-left corner for flat things (pages, stickers,
//   cards, bubbles, calendars, clipboards).
// - Street scale is 11 px/m unless an option says otherwise.
// - Light comes from the upper left: lit top/left edges, shaded bottom/right.
// - Sprite-like motion (flutter, flips, blinks, the fax feed) steps at
//   8-12 fps; glow, bob and drift move every frame.

import { rng, hash } from "../runtime/rng.js";
import { step, cycle } from "../runtime/clock.js";
import * as vehicles from "./vehicles.js";
import { Framebuffer } from "../runtime/framebuffer.js";
import { Surface } from "../runtime/surface.js";
import { measureText } from "../runtime/text.js";

// ---------------------------------------------------------------- helpers

/** One ramp step darker / lighter for a key (fallbacks keep any key usable). */
const SHADE = {
  W: "w", w: "m", m: "c", c: "a", a: "K", b: "w", h: "p", p: "q", q: "a",
  Y: "y", y: "d", l: "Y", O: "o", o: "d", C: "i", i: "a", R: "r", r: "K",
  G: "t", t: "a", L: "G", P: "q", k: "P", D: "d", d: "K", T: "Q", Q: "K",
  S: "s", s: "K", J: "f", f: "F", F: "K", u: "n", v: "u", n: "u", B: "N",
  N: "K", M: "K", g: "j", j: "d", H: "E", E: "K", e: "H", x: "o",
};
const LIGHT = {
  w: "W", m: "w", c: "m", a: "c", b: "W", p: "h", q: "p", y: "Y", Y: "l",
  O: "Y", C: "h", i: "C", R: "k", G: "L", t: "G", P: "k", k: "W", D: "y",
  d: "D", T: "k", Q: "T", S: "h", u: "v", v: "h", J: "L", f: "J", H: "e",
};
const shadeOf = (k) => SHADE[k] ?? "a";
const lightOf = (k) => LIGHT[k] ?? k;

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const smooth = (u) => (u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u));
const lerp = (a, b, u) => a + (b - a) * u;

// Silkscreen: 1 px left bearing and 1 px trailing space per glyph at scale 1,
// cap 5 px sitting 3 px under the line top. Visible width = measure - 2.
const SS = { lead: 3, cap: 5 };

/** Word-wrap `str` to `maxW` px in a font; "\n" forces a break. */
export function wrapText(g, str, maxW, { font = "pixelify", scale = 1 } = {}) {
  const out = [];
  for (const para of String(str ?? "").split("\n")) {
    let line = "";
    for (const word of para.split(/\s+/).filter(Boolean)) {
      const next = line ? `${line} ${word}` : word;
      if (!line || g.measure(next, { font, scale }).w <= maxW) line = next;
      else {
        out.push(line);
        line = word;
      }
    }
    out.push(line);
  }
  return out;
}

/**
 * Greeking: rows of 1 px word bars standing in for body text (never fake
 * readable sentences). Every `para`-th row ends a paragraph (shorter).
 */
export function greek(g, x, y, w, rows, { seed = 1, key = "m", pitch = 3, para = 5 } = {}) {
  for (let r = 0; r < rows; r++) {
    const yy = y + r * pitch;
    const end = (r + 1) % para === 0 || r === rows - 1;
    const len = end ? Math.round(w * (0.3 + hash(seed, r, 7) * 0.45)) : w - Math.floor(hash(seed, r, 3) * 3);
    let cx = x;
    let k = 0;
    while (cx < x + len) {
      const e = Math.min(x + len, cx + 2 + Math.floor(hash(seed, r, k++) * 6));
      g.rect(cx, yy, e - cx, 1, key);
      cx = e + 1;
    }
  }
}

/**
 * Rubber stamp centred on (cx, cy): silkscreen caps in a 2 px frame. It
 * thumps in: the first two frames after `age` 0 draw at twice the scale (the
 * first at half ink), then it settles. `paper` knocks seeded gaps out of the
 * frame for a worn-rubber look; `fill` backs it with a placard (doors).
 */
export function inkStamp(g, cx, cy, { text = "STAMP", key = "R", scale = 2, age = Infinity, seed = 1, paper = null, fill = null } = {}) {
  if (age < 0) return;
  const s = age < 2 / 30 ? scale * 2 : scale;
  const gg = age < 1 / 30 ? g.opacity(0.5) : g;
  const bt = Math.min(3, Math.max(1, s));
  const pad = 2 * s;
  const tw = g.measure(text, { font: "silkscreen", scale: s }).w - 2 * s;
  const W = tw + 2 * pad + 2 * bt;
  const H = SS.cap * s + 2 * pad + 2 * bt;
  const X = Math.round(cx - W / 2);
  const Y = Math.round(cy - H / 2);
  if (fill) gg.rect(X, Y, W, H, fill);
  for (let i = 0; i < bt; i++) gg.frame(X + i, Y + i, W - 2 * i, H - 2 * i, key);
  gg.text(text, X + bt + pad - s, Y + bt + pad - SS.lead * s, { font: "silkscreen", scale: s, color: key });
  if (paper) {
    const n = Math.round((W + H) / 6);
    for (let i = 0; i < n; i++) {
      const u = hash(seed, i, 1) * (2 * W + 2 * H);
      const d = Math.floor(hash(seed, i, 2) * bt);
      let px;
      let py;
      if (u < W) [px, py] = [X + u, Y + d];
      else if (u < 2 * W) [px, py] = [X + u - W, Y + H - 1 - d];
      else if (u < 2 * W + H) [px, py] = [X + d, Y + u - 2 * W];
      else [px, py] = [X + W - 1 - d, Y + u - 2 * W - H];
      gg.px(Math.floor(px), Math.floor(py), paper);
    }
  }
}

/**
 * Run `fn(surface)` with a dog-ear cut out of the rect: `c` px off the
 * "br" (bottom-right) or "tr" (top-right) corner, so curled corners show
 * whatever lies behind. Returns nothing; the flap is drawn by `flap()`.
 */
function drawCut(g, x, y, w, h, c, corner, fn) {
  if (c <= 0) return fn(g);
  for (let r = 0; r < h; r++) {
    const cut = corner === "br" ? Math.max(0, c - (h - 1 - r)) : Math.max(0, c - r);
    if (w - cut > 0) fn(g.clip(x, y + r, w - cut, 1));
  }
}

/** The folded-over flap of a dog-eared corner (back of the paper, inked). */
function flap(g, x, y, w, h, c, corner, back = "w") {
  if (c <= 1) return;
  const pts =
    corner === "br"
      ? [[x + w - c, y + h], [x + w, y + h - c], [x + w - c, y + h - c]]
      : [[x + w - c, y], [x + w, y + c], [x + w - c, y + c]];
  g.poly(pts, "K");
  const [a, b, m] = pts;
  const inset = corner === "br" ? [[a[0] + 1, a[1] - 2], [b[0] - 2, b[1] + 1], [m[0] + 1, m[1] + 1]] : [[a[0] + 1, a[1] + 2], [b[0] - 2, b[1] - 1], [m[0] + 1, m[1] - 1]];
  g.poly(inset, back);
  g.line(a[0], a[1] + (corner === "br" ? -1 : 1), b[0] + (corner === "br" ? -1 : -1), b[1], "K");
}

/**
 * Generic side-view car for diagrams (no badge). (cx, gy) = bottom-centre.
 * Sedans and hatchbacks come from vehicles.js at the scale that makes them
 * about `len` px long, so the staircase cars match the film's cars; a
 * wagon is drawn here as a silhouette.
 */
function carShape(g, cx, gy, { len = 44, kind = "sedan", key = "C", facing = 1, travel = 0 } = {}) {
  if (kind === "sedan" || kind === "hatch") {
    const o = { facing, travel, body: key, shade: shadeOf(key), light: lightOf(key), shadow: false };
    if (kind === "sedan") vehicles.sedan(g, cx, gy, { ...o, scale: Math.max(4, Math.round(len / 5.4)) });
    else vehicles.hatchback(g, cx, gy, { ...o, scale: Math.max(4, Math.round(len / 3.49)) });
    return;
  }
  const x0 = Math.round(cx - len / 2);
  gy = Math.round(gy);
  const sh = shadeOf(key);
  const f = (u) => (facing > 0 ? x0 + Math.round(u * len) : x0 + len - Math.round(u * len));
  // Cabin first (the body overlaps its foot).
  const cab = kind === "hatch" ? [0.12, 0.2, 0.86, 0.95] : kind === "wagon" ? [0.14, 0.24, 0.92, 0.96] : [0.22, 0.32, 0.66, 0.78];
  const roof = gy - (kind === "hatch" ? 15 : 14);
  const [a, b, c, d] = cab.map(f);
  g.poly([[a - 1 * facing, gy - 9], [b - 1 * facing, roof - 1], [c + 1 * facing, roof - 1], [d + 1 * facing, gy - 9]], "K");
  g.poly([[a, gy - 9], [b, roof], [c, roof], [d, gy - 9]], key);
  g.poly([[a + 2 * facing, gy - 9], [b + 1 * facing, roof + 2], [c - 1 * facing, roof + 2], [d - 2 * facing, gy - 9]], "h");
  g.rect(Math.round((b + c) / 2), roof + 1, 1, 7, key);
  // Body.
  g.rect(x0, gy - 11, len, 8, "K");
  g.rect(x0 + 1, gy - 10, len - 2, 6, key);
  g.rect(x0 + 1, gy - 10, len - 2, 1, lightOf(key));
  g.rect(x0 + 1, gy - 5, len - 2, 1, sh);
  g.px(f(0.02), gy - 9, facing > 0 ? "T" : "l");
  g.px(f(0.98) - (facing > 0 ? 1 : 0), gy - 9, facing > 0 ? "l" : "T");
  const spoke = [[0, -1], [1, 0], [0, 1], [-1, 0]][Math.floor(Math.abs(travel) / 1.5) & 3];
  for (const u of [0.2, 0.8]) {
    const wx = f(u);
    g.ellipse(wx, gy - 3, 3.5, 3.5, "K");
    g.rect(wx - 1, gy - 4, 2, 2, "m");
    g.px(wx + (spoke[0] > 0 ? 0 : spoke[0]) , gy - 4 + (spoke[1] > 0 ? 1 : spoke[1] < 0 ? -1 : 0), "w");
  }
}

// ----------------------------------------------------- dealership + lot

/**
 * A pennant string between two points: a sagging line of small triangular
 * flags cycling through `colors`, each fluttering on its own 10 fps phase;
 * the whole string sways a pixel with the wind.
 */
export function pennantString(g, x0, y0, x1, y1, { t = 0, seed = 1, colors = ["k", "l", "P", "W", "S"], sag = 8, spacing = 7, line = "a" } = {}) {
  const len = Math.hypot(x1 - x0, y1 - y0);
  const n = Math.max(1, Math.floor(len / spacing));
  const sway = sag + Math.sin(t * 1.3 + seed) * 1.2;
  const at = (u) => [lerp(x0, x1, u), lerp(y0, y1, u) + sway * 4 * u * (1 - u)];
  let [px, py] = at(0);
  const segs = Math.max(2, Math.ceil(len / 4));
  for (let i = 1; i <= segs; i++) {
    const [qx, qy] = at(i / segs);
    g.line(px, py, qx, qy, line);
    [px, py] = [qx, qy];
  }
  const off = Math.floor(hash(seed, 9) * colors.length);
  for (let i = 0; i < n; i++) {
    const [cx, cy] = at((i + 0.5) / n);
    const fl = [0, 1, 1, 0, -1, -1][cycle(t, 6, 10, Math.floor(hash(seed, i) * 6))];
    const key = colors[(i + off) % colors.length];
    const X = Math.round(cx);
    const Y = Math.round(cy) + 1;
    g.poly([[X - 2.5, Y], [X + 2.5, Y], [X + 0.5 + fl, Y + 6]], key);
    g.px(X + 1 + (fl > 0 ? 1 : 0), Y + 1, shadeOf(key));
  }
}

/**
 * A party balloon floating at (x, y) (its centre at rest), tied by a string
 * to `tie` [x, y]. Bobs and drifts every frame on a seeded phase.
 */
export function balloon(g, x, y, { t = 0, seed = 1, key = "k", tie = null } = {}) {
  const ph = hash(seed, 3) * 6.28;
  const bx = Math.round(x + Math.sin(t * 1.1 + ph) * 1.2);
  const by = Math.round(y + Math.sin(t * 2.0 + ph * 1.7) * 1.6);
  const [tx, ty] = tie || [x, y + 24];
  const mx = Math.round((bx + tx) / 2 + Math.sin(t * 2.4 + ph) * 2);
  const my = Math.round((by + 6 + ty) / 2);
  g.line(bx, by + 6, mx, my, "w");
  g.line(mx, my, tx, ty, "w");
  g.ellipse(bx + 0.5, by + 0.5, 4.5, 5.5, "K");
  g.ellipse(bx + 0.5, by + 0.5, 3.5, 4.5, key);
  g.px(bx + 2, by + 2, shadeOf(key));
  g.px(bx + 1, by + 3, shadeOf(key));
  g.px(bx + 3, by + 1, shadeOf(key));
  g.px(bx - 1, by - 2, "W");
  g.px(bx - 2, by - 1, lightOf(key));
  g.rect(bx, by + 5, 1, 1, "K");
  g.rect(bx - 1, by + 6, 3, 1, key);
}

function chaseBulbs(g, x, y, w, h, t, inset = 2) {
  const tick = step(t, 8);
  let n = 0;
  const bulb = (bx, by) => {
    const on = (n + tick) % 3 !== 0;
    g.rect(bx, by, 2, 2, on ? "Y" : "y");
    if (on) g.px(bx, by, "l");
    n++;
  };
  for (let bx = x + inset; bx <= x + w - inset - 2; bx += 6) bulb(bx, y + inset);
  for (let by = y + inset + 6; by <= y + h - inset - 2; by += 6) bulb(x + w - inset - 2, by);
  for (let bx = x + w - inset - 8; bx >= x + inset; bx -= 6) bulb(bx, y + h - inset - 2);
  for (let by = y + h - inset - 8; by > y + inset; by -= 6) bulb(x + inset, by);
}

/**
 * Car dealership at street scale: a glass showroom box `w` x `h` standing on
 * (x, y) (bottom-centre), a fascia carrying sign.lines[0], a tall price pole
 * (`poleH` px, chase bulbs, sign.price in silkscreen x`priceScale` in data
 * orange, sign.lines[1] above it), pennant strings to the pole and to a lot
 * post, and balloons. No brand signs: the film passes generic words.
 * lit: the showroom glows (dusk/night). interior: see through the glass.
 * pole: "right" | "left" | null (the pole stands 50 px off that side).
 */
export function dealership(g, x, y, { w = 260, h = 80, t = 0, seed = 1, sign = { lines: ["NEW CARS"], price: null }, pennants = ["k", "l", "P", "W", "S"], balloons = 3, lit = false, interior = false, pole = "right", poleH = 110, fascia = "P", priceScale = 2 } = {}) {
  x = Math.round(x);
  y = Math.round(y);
  const bx = x - Math.floor(w / 2);
  const top = y - h;
  const lines = sign?.lines || [];
  const fh = 16;
  const side = pole === "left" ? -1 : 1;
  const postX = side > 0 ? bx - 40 : bx + w + 40;
  const poleX = pole ? (side > 0 ? bx + w + 50 : bx - 50) : null;

  // Lot post (pennants and balloons tie to it).
  g.rect(postX - 1, y - 48, 3, 48, "K");
  g.rect(postX, y - 47, 1, 46, "m");
  g.rect(postX - 3, y - 50, 7, 3, "K");
  g.rect(postX - 2, y - 49, 5, 1, lit ? "l" : "w");

  // Kerb and plinth.
  g.rect(bx - 4, y - 3, w + 8, 3, "c");
  g.rect(bx - 4, y - 3, w + 8, 1, "w");
  // Glass front.
  const gy0 = top + fh;
  const gy1 = y - 6;
  const panes = Math.max(2, Math.round(w / 42));
  const pw = (w - 2) / panes;
  g.rect(bx, gy0, w, gy1 - gy0 + 3, "K");
  for (let i = 0; i < panes; i++) {
    const px0 = Math.round(bx + 2 + i * pw);
    const px1 = Math.round(bx + 2 + (i + 1) * pw) - 2;
    const pane = g.clip(px0, gy0, px1 - px0, gy1 - gy0);
    const ph = gy1 - gy0;
    if (lit) {
      pane.rect(px0, gy0, px1 - px0, ph, "y");
      pane.rect(px0, gy0, px1 - px0, Math.round(ph * 0.35), "l");
      pane.dither(px0, gy0 + Math.round(ph * 0.35), px1 - px0, 2, "l", "y");
    } else {
      pane.rect(px0, gy0, px1 - px0, ph, "n");
      pane.rect(px0, gy0, px1 - px0, Math.round(ph * 0.45), "B");
      pane.dither(px0, gy0 + Math.round(ph * 0.45), px1 - px0, 2, "B", "n");
    }
    if (interior) {
      const fy = gy1 - 9;
      pane.rect(px0, fy, px1 - px0, 9, lit ? "W" : "w");
      pane.rect(px0, fy, px1 - px0, 1, lit ? "d" : "c");
      for (let lx = px0 + 6; lx < px1 - 4; lx += 16) pane.rect(lx, gy0 + 1, 6, 1, lit ? "W" : "l");
      if (i % 2 === 1) {
        // A poster on the back wall.
        pane.rect(px0 + 8, gy0 + 9, 11, 14, "K");
        pane.rect(px0 + 9, gy0 + 10, 9, 12, "W");
        pane.rect(px0 + 9, gy0 + 16, 9, 3, "O");
      }
      if (i === panes - 2) {
        // Sales desk.
        pane.rect(px0 + 4, fy - 7, 20, 7, "K");
        pane.rect(px0 + 5, fy - 6, 18, 2, "D");
        pane.rect(px0 + 5, fy - 4, 18, 4, "d");
      }
    }
    // Glints slide across the glass.
    const per = px1 - px0 + 40;
    const gx = px0 - 20 + ((((i * 23 + t * 5 + seed * 7) % per) + per) % per);
    for (let k = 0; k < 2; k++) pane.line(gx + k * 4, gy1, gx + k * 4 + Math.round(ph * 0.6), gy0, k ? "h" : "W");
    if (!lit) pane.line(gx + 1, gy1, gx + 1 + Math.round(ph * 0.6), gy0, "h");
  }
  // Door in the first pane: frame and push bar.
  const dx = side > 0 ? bx + 8 : bx + w - 30;
  g.frame(dx, gy0 + 14, 22, gy1 - gy0 - 14, "K");
  g.rect(dx + 11, gy0 + 15, 1, gy1 - gy0 - 16, "K");
  g.rect(dx + 3, gy0 + 34, 6, 1, "w");
  g.rect(dx + 14, gy0 + 34, 6, 1, "w");
  // Sill.
  g.rect(bx, gy1, w, 3, "m");
  g.rect(bx, gy1, w, 1, "w");
  // Fascia band with the sign words.
  g.rect(bx - 3, top, w + 6, fh, "K");
  g.rect(bx - 2, top + 1, w + 4, fh - 2, fascia);
  g.rect(bx - 2, top + 1, w + 4, 1, lightOf(fascia));
  g.rect(bx - 2, top + fh - 3, w + 4, 2, shadeOf(fascia));
  if (lines[0]) g.text(lines[0], x, top + 2, { font: "silkscreen", color: "W", align: "center", shadow: "K" });

  // Price pole.
  let poleTop = null;
  if (pole) {
    const head = lines[1] ?? (sign?.price ? "SALE" : null);
    const big = sign?.price ?? lines[1] ?? lines[0] ?? "";
    const bigS = sign?.price ? priceScale : 2;
    const bw = g.measure(big, { font: "silkscreen", scale: bigS }).w - 2 * bigS;
    const hw = head && sign?.price ? g.measure(head, { font: "silkscreen" }).w - 2 : 0;
    const pW = Math.max(bw, hw) + 18;
    const pH = SS.cap * bigS + (head && sign?.price ? 9 : 0) + 18;
    const pX = poleX - Math.floor(pW / 2);
    const pY = y - poleH;
    poleTop = pY + pH;
    g.rect(poleX - 2, pY + pH, 5, poleH - pH, "K");
    g.rect(poleX - 1, pY + pH, 2, poleH - pH, "m");
    g.rect(poleX - 1, pY + pH, 1, poleH - pH, "w");
    g.rect(poleX - 4, y - 3, 9, 3, "K");
    g.rect(pX, pY, pW, pH, "K");
    g.rect(pX + 1, pY + 1, pW - 2, pH - 2, fascia);
    g.rect(pX + 1, pY + 1, pW - 2, 1, lightOf(fascia));
    chaseBulbs(g, pX, pY, pW, pH, t, 2);
    g.rect(pX + 6, pY + 6, pW - 12, pH - 12, "K");
    let ty = pY + 9;
    if (head && sign?.price) {
      g.text(head, poleX, ty - SS.lead, { font: "silkscreen", color: "Y", align: "center" });
      ty += 9;
    }
    g.text(big, poleX + 1, ty - SS.lead * bigS, { font: "silkscreen", scale: bigS, color: sign?.price ? "O" : "W", align: "center" });
  }

  // Pennant strings: roof corner to the lot post, roof corner to the pole.
  const roofNear = side > 0 ? [bx - 3, top + 1] : [bx + w + 3, top + 1];
  const roofFar = side > 0 ? [bx + w + 3, top + 1] : [bx - 3, top + 1];
  pennantString(g, postX, y - 49, roofNear[0], roofNear[1], { t, seed: seed + 1, colors: pennants, sag: 7 });
  if (pole) pennantString(g, roofFar[0], roofFar[1], poleX, poleTop + 4, { t, seed: seed + 2, colors: pennants, sag: 9 });
  pennantString(g, bx + 2, top + fh, bx + w - 2, top + fh, { t, seed: seed + 3, colors: pennants, sag: 4, spacing: 9 });

  // Balloons tied to the lot post.
  const bal = pennants.filter((k) => k !== "W");
  for (let i = 0; i < balloons; i++) {
    const bxp = postX + Math.round((i - (balloons - 1) / 2) * 8);
    balloon(g, bxp, y - 72 - (i % 2) * 7, { t, seed: seed * 31 + i, key: bal[i % bal.length] || "k", tie: [postX, y - 50] });
  }
}

// ----------------------------------------------------------- showroom

/**
 * Showroom interior backdrop filling (x, y, w, h) (top-left): ceiling with
 * lamps and a turning ceiling fan, a back wall of tall windows onto the day,
 * posters, a sales desk, and a polished `floor` whose window reflections
 * slide with the camera (`camX`, the camera's x in px). Returns { floorY }.
 * posters: [{ at: 0-1 across the wall, w, h, title, key, draw(g, w, h, t) }].
 */
export function showroom(g, x, y, w, h, { t = 0, seed = 1, floor = "w", reflect = true, posters = [], desk = true, fan = true, camX = 0, wall = "v", lit = false } = {}) {
  x = Math.round(x);
  y = Math.round(y);
  const ceilH = 10;
  const floorY = y + Math.round(h * 0.64);
  // Wall.
  g.rect(x, y, w, floorY - y, wall);
  // Windows: a band of tall panes.
  const wy0 = y + ceilH + 8;
  const wy1 = floorY - 12;
  const panes = Math.max(1, Math.floor((w - 40) / 44));
  const paneW = 36;
  const gap = (w - panes * paneW) / (panes + 1);
  const paneXs = [];
  for (let i = 0; i < panes; i++) {
    const px = Math.round(x + gap + i * (paneW + gap));
    paneXs.push(px);
    g.rect(px - 2, wy0 - 2, paneW + 4, wy1 - wy0 + 4, "K");
    g.rect(px - 1, wy1 + 1, paneW + 2, 1, "w");
    const pane = g.clip(px, wy0, paneW, wy1 - wy0);
    const ph = wy1 - wy0;
    pane.rect(px, wy0, paneW, ph, lit ? "N" : "B");
    pane.rect(px, wy0 + Math.round(ph * 0.55), paneW, ph, lit ? "B" : "n");
    pane.dither(px, wy0 + Math.round(ph * 0.55) - 1, paneW, 2, lit ? "N" : "B", lit ? "B" : "n");
    // Far street through the window: a low strip of roofs and a tree.
    const r = rng(seed * 97 + i);
    for (let bxp = px - 4; bxp < px + paneW; ) {
      const bw = 8 + Math.floor(r() * 12);
      const bh = 4 + Math.floor(r() * 8);
      pane.rect(bxp, wy1 - bh, bw, bh, "u");
      pane.rect(bxp, wy1 - bh, bw, 1, "v");
      bxp += bw + 1;
    }
    if (i % 2 === 0) {
      pane.ellipse(px + 10 + (i * 7) % 14, wy1 - 9, 5, 5, "f");
      pane.ellipse(px + 9 + (i * 7) % 14, wy1 - 10, 3, 3, "J");
    }
    pane.rect(px + Math.floor(paneW / 2), wy0, 1, ph, "K");
    const gx = px + Math.round(((t * 3 + i * 13) % (paneW + 24)) - 12);
    pane.line(gx, wy1, gx + 14, wy0, "h");
    pane.line(gx + 3, wy1, gx + 17, wy0, "h");
  }
  // Posters.
  posters.forEach((p, i) => {
    const pw = p.w ?? 22;
    const phh = p.h ?? 30;
    const px = Math.round(x + (p.at ?? (i + 0.5) / posters.length) * w - pw / 2);
    const py = y + ceilH + 6;
    g.rect(px + 1, py + 1, pw, phh, "a");
    g.rect(px - 1, py - 1, pw + 2, phh + 2, "K");
    g.rect(px, py, pw, phh, "W");
    const key = p.key ?? "O";
    if (p.draw) p.draw(g.clip(px + 1, py + 1, pw - 2, phh - 2).translate(px + 1, py + 1), pw - 2, phh - 2, t);
    else {
      g.rect(px + 1, py + 1, pw - 2, Math.round(phh * 0.55), key);
      g.ellipse(px + pw / 2, py + phh * 0.32, pw * 0.25, phh * 0.14, lightOf(key));
      greek(g, px + 3, py + Math.round(phh * 0.7), pw - 6, 3, { seed: seed + i, key: "m" });
    }
    if (p.title) g.text(p.title, px + pw / 2 + 1, py + phh - 10, { font: "silkscreen", color: "K", align: "center" });
  });
  // Skirting.
  g.rect(x, floorY - 3, w, 3, shadeOf(wall));
  g.rect(x, floorY - 3, w, 1, "K");
  // Ceiling with lamps.
  g.rect(x, y, w, ceilH, "u");
  g.rect(x, y + ceilH - 1, w, 1, "K");
  for (let lx = x + 20; lx < x + w - 12; lx += 48) {
    g.rect(lx, y + ceilH - 1, 12, 2, "K");
    g.rect(lx + 1, y + ceilH, 10, 1, "l");
    g.sparse(lx - 4, y + ceilH + 1, 20, 4, "l");
  }
  // Floor.
  const fh = y + h - floorY;
  g.rect(x, floorY, w, fh, floor);
  g.rect(x, floorY, w, 1, lightOf(floor));
  const fs = shadeOf(floor);
  let gy = floorY + 2;
  for (let k = 2; gy < y + h; k += 2) {
    g.rect(x, gy, w, 1, fs);
    gy += k;
  }
  const vx = x + w / 2;
  for (let k = -12; k <= 12; k++) {
    const x0 = vx + k * 14;
    const x1 = vx + k * 40;
    g.clip(x, floorY + 1, w, fh).line(x0, floorY + 1, x1, y + h, fs);
  }
  if (reflect) {
    // Window reflections on the polish, shifted against the camera.
    const shift = Math.round(-camX * 0.4);
    const fl = g.clip(x, floorY + 1, w, fh);
    for (const px of paneXs) {
      fl.dither(px + 4 + shift, floorY + 2, paneW - 8, Math.min(fh - 2, 18), "h", ".");
      fl.sparse(px + 6 + shift, floorY + 20, paneW - 12, Math.min(fh - 20, 10), "h");
    }
  }
  // Sales desk.
  if (desk) {
    const dx = x + w - 70;
    const dy = floorY + 10;
    g.rect(dx, dy - 15, 46, 15, "K");
    g.rect(dx + 1, dy - 14, 44, 3, "D");
    g.rect(dx + 1, dy - 14, 44, 1, "y");
    g.rect(dx + 1, dy - 11, 44, 10, "d");
    g.rect(dx + 4, dy - 9, 38, 1, "D");
    // Phone, papers.
    g.rect(dx + 6, dy - 18, 8, 3, "K");
    g.rect(dx + 7, dy - 17, 6, 1, "c");
    g.rect(dx + 28, dy - 16, 10, 2, "W");
    g.rect(dx + 29, dy - 17, 10, 1, "w");
  }
  // Ceiling fan.
  if (fan) {
    const fx = x + Math.round(w * 0.3);
    const fy = y + ceilH + 6;
    g.rect(fx, y + ceilH, 1, 5, "K");
    const fr = cycle(t, 4, 10);
    const L = [[14, 14], [10, 6], [4, 4], [6, 10]][fr];
    g.rect(fx - L[0], fy, L[0] + 1, 2, "K");
    g.rect(fx, fy, L[1] + 1, 2, "K");
    g.rect(fx - L[0] + 1, fy, L[0] - 1, 1, "d");
    g.rect(fx + 1, fy, L[1] - 1, 1, "d");
    g.rect(fx - 2, fy - 1, 5, 4, "K");
    g.rect(fx - 1, fy, 3, 2, "m");
  }
  return { floorY };
}

// ------------------------------------------------------ price staircase

/** Geometry of a priceStair, shared by the asset and by stairPoint(). */
function stairGeo(x, y, n, rise, tread) {
  const x0 = Math.round(x - (n * tread) / 2);
  return {
    x0,
    n,
    rise,
    tread,
    floorY: (i) => y - 6 - i * rise,
    left: (i) => x0 + i * tread,
    centre: (i) => x0 + i * tread + tread / 2,
  };
}

/**
 * A point on the price staircase path at stair coordinate `s` (0 = centre
 * of the ground floor, 1 = the next floor, 1.5 = hopping up the riser),
 * returning { x, y } (a car's bottom-centre). Same options as priceStair.
 */
export function stairPoint(x, y, s, { floors = 5, step: rise = 34, tread = 64 } = {}) {
  const n = typeof floors === "number" ? floors : floors.length;
  const G = stairGeo(x, y, n, rise, tread);
  s = clamp(s, 0, n - 1);
  const i = Math.min(n - 2, Math.floor(s));
  const u = s - i;
  if (n < 2) return { x: G.centre(0), y: G.floorY(0) };
  const px = lerp(G.centre(i), G.centre(i + 1), u);
  // The hop: up the riser between u 0.05 and 0.3, with a small arc.
  const v = clamp((u - 0.05) / 0.25, 0, 1);
  const py = lerp(G.floorY(i), G.floorY(i + 1), smooth(v)) - Math.sin(Math.PI * v) * 6;
  return { x: Math.round(px), y: Math.round(py) };
}

/**
 * The showroom staircase of prices: a cutaway building built as a staircase,
 * one floor (tread `tread` px wide, `step` px rise) per price band, standing
 * on (x, y) (bottom-centre). Each floor has a back wall with a window, a
 * label plate (price in silkscreen, label in pixelify) and a price tag
 * hanging from its ceiling (`tag` key, or `heroKey` when hero: true).
 * floors: [{ label, price, tag, hero, cars: [{ at 0-1, len, key, kind, draw(g, cx, gy, t) }] }]
 * movers: cars on the path, [{ s, len, key, kind, draw }] (see stairPoint).
 */
export function priceStair(g, x, y, { floors = DEFAULT_FLOORS, t = 0, seed = 1, step: rise = 34, tread = 64, movers = [], tagKey = "C", heroKey = "O", wall = "u" } = {}) {
  x = Math.round(x);
  y = Math.round(y);
  const n = floors.length;
  const G = stairGeo(x, y, n, rise, tread);
  const roomH = rise + 26;
  // Back walls (stepped rooms).
  for (let i = 0; i < n; i++) {
    const lx = G.left(i);
    const fy = G.floorY(i);
    const cy = fy - roomH;
    g.rect(lx, cy, tread, roomH, wall);
    g.rect(lx, cy, tread, 2, shadeOf(wall));
    g.rect(lx, cy, 1, roomH, shadeOf(wall));
    // A ceiling lamp and its pool on the back wall.
    g.rect(lx + tread - 20, cy, 8, 1, "l");
    g.sparse(lx + tread - 24, cy + 1, 16, 4, lightOf(wall));
    // Ceiling slab and roof edge.
    g.rect(lx - 1, cy - 3, tread + 2, 3, "K");
    g.rect(lx, cy - 2, tread, 1, "m");
  }
  // Outer walls of the cutaway.
  g.rect(G.left(0) - 3, G.floorY(0) - roomH - 3, 3, roomH + 3 + 6, "K");
  g.rect(G.left(n - 1) + tread, G.floorY(n - 1) - roomH - 3, 3, y - (G.floorY(n - 1) - roomH - 3), "K");
  // The stepped mass and the polished treads.
  for (let i = 0; i < n; i++) {
    const lx = G.left(i);
    const fy = G.floorY(i);
    g.rect(lx, fy, tread, y - fy, "c");
    for (let hy = fy + 5; hy < y - 1; hy += 4) g.rect(lx + ((hy >> 2) % 2) * 4 + 2, hy, tread - 6, 1, "a");
    g.rect(lx, fy, tread, 3, "K");
    g.rect(lx + (i ? 0 : 1), fy, tread - 1, 1, "W");
    g.rect(lx + 1, fy + 1, tread - 2, 1, "w");
    if (i > 0) g.rect(lx - 1, fy, 1, G.floorY(i - 1) - fy, "K");
  }
  g.rect(G.x0 - 3, y - 1, n * tread + 6, 1, "K");
  // Plates, tags, cars.
  floors.forEach((f, i) => {
    const lx = G.left(i);
    const fy = G.floorY(i);
    const cy = fy - roomH;
    const pTxt = f.price ?? "";
    const lTxt = f.label ?? "";
    const pw = Math.max(g.measure(pTxt, { font: "silkscreen" }).w - 2, lTxt ? g.measure(lTxt, { font: "pixelify" }).w : 0) + 6;
    g.rect(lx + 4, cy + 4, pw, lTxt ? 20 : 11, "K");
    if (pTxt) g.text(pTxt, lx + 6, cy + 7 - SS.lead, { font: "silkscreen", color: "W" });
    if (lTxt) g.text(lTxt, lx + 7, cy + 13, { font: "pixelify", color: "w" });
    // Hanging price tag, swinging a pixel.
    const key = f.tag ?? (f.hero ? heroKey : tagKey);
    const tx = lx + tread - 12;
    const sw = [0, 1, 0, -1][cycle(t, 4, 3, i)];
    g.line(tx + 3, cy, tx + 3 + sw, cy + 8, "w");
    g.rect(tx + sw, cy + 8, 8, 6, "K");
    g.rect(tx + sw + 1, cy + 9, 6, 4, key);
    g.px(tx + sw + 3, cy + 10, "K");
    g.rect(tx + sw + 1, cy + 9, 6, 1, lightOf(key));
    (f.cars || []).forEach((c, k) => {
      const cx = lx + Math.round((c.at ?? 0.5) * tread);
      if (c.draw) c.draw(g, cx, fy, t);
      else carShape(g, cx, fy, { len: c.len ?? 44, key: c.key ?? "C", kind: c.kind ?? "sedan", facing: c.facing ?? -1 });
    });
  });
  for (const m of movers) {
    const p = stairPoint(x, y, m.s ?? 0, { floors: n, step: rise, tread });
    if (m.draw) m.draw(g, p.x, p.y, t);
    else carShape(g, p.x, p.y, { len: m.len ?? 36, key: m.key ?? "H", kind: m.kind ?? "hatch", facing: 1, travel: (m.s ?? 0) * tread });
  }
}

const DEFAULT_FLOORS = [
  { price: "$4,000", label: "under", cars: [], hero: true },
  { price: "$6,000", label: "small", cars: [{ at: 0.45, len: 40, kind: "hatch", key: "w" }] },
  { price: "$8,000", label: "compact", cars: [{ at: 0.45, key: "b" }] },
  { price: "$10,000", label: "family", cars: [{ at: 0.45, key: "C", len: 48 }] },
  { price: "$14,000", label: "import", cars: [{ at: 0.45, key: "P", len: 50, kind: "wagon" }] },
];

// ------------------------------------------------------------------ TV

/**
 * A default TV programme for tv(): a studio with a curtain, a host as a
 * plain silhouette at a desk (never a real person), an audience of heads
 * that bob when `laugh` is high, a laugh-meter bar, and a caption strip
 * (silkscreen; it crawls when wider than the screen).
 */
export function tvShow(g, w, h, t, { caption = "LATE SHOW", laugh = null, seed = 1, backdrop = "P" } = {}) {
  const lv = laugh ?? 0.5 + 0.5 * Math.sin(t * 2.2);
  g.rect(0, 0, w, h, backdrop);
  for (let cx = 1; cx < w; cx += 4) g.rect(cx, 0, 1, h, shadeOf(backdrop));
  g.rect(0, 0, w, 2, shadeOf(backdrop));
  // Spotlight on the host.
  g.ditherEllipse(w * 0.42, h * 0.5, w * 0.22, h * 0.32, lightOf(backdrop));
  // Host silhouette at a desk.
  const hx = Math.round(w * 0.42);
  const hy = Math.round(h * 0.62);
  const k = Math.max(1, Math.floor(h / 36));
  const nod = step(t, 3) % 4 === 0 ? 1 : 0;
  g.ellipse(hx, hy - 10 * k + nod, 3.5 * k, 4 * k, "K");
  g.poly([[hx - 7 * k, hy], [hx - 5 * k, hy - 5 * k], [hx + 5 * k, hy - 5 * k], [hx + 7 * k, hy]], "K");
  g.rect(hx - 12 * k, hy, 24 * k, 6 * k, "D");
  g.rect(hx - 12 * k, hy, 24 * k, 1, "y");
  // Audience.
  const ay = h - 9 - 4 * (k - 1);
  for (let ax = 2, i = 0; ax < w - 2; ax += 5 * k, i++) {
    const up = lv > 0.55 && (step(t, 8) + i) % 2 === 0 ? k : 0;
    g.ellipse(ax + 1.5 * k, ay + 1 - up, 2 * k, 2 * k, "a");
    g.rect(ax - k, ay + 2 * k - up, 5 * k, 6 * k + 2, "a");
  }
  // Laugh meter.
  const mw = Math.max(6, w - 8);
  g.rect(3, 3, mw + 2, 4, "K");
  g.rect(4, 4, Math.round(mw * clamp(lv, 0, 1)), 2, "Y");
  // Caption strip.
  const ch = 9;
  g.rect(0, h - ch, w, ch, "K");
  const cw = g.measure(caption, { font: "silkscreen" }).w;
  const strip = g.clip(0, h - ch, w, ch);
  if (cw <= w - 2) strip.text(caption, Math.floor(w / 2), h - ch + 1 - 1, { font: "silkscreen", color: "W", align: "center" });
  else {
    const loop = cw + 16;
    const off = Math.floor(step(t, 12) * 1.5) % loop;
    for (const k of [0, 1]) strip.text(caption, w - off + k * loop - loop + 2, h - ch, { font: "silkscreen", color: "W" });
  }
}

/**
 * A television set, `w` x `h` with its top-left at (x, y). era "1980s" is
 * a wood-veneer console with a rounded CRT, knobs and a speaker grille;
 * "modern" a thin dark panel on a foot. screen(g, sw, sh, t) draws the
 * picture on a clipped surface (default tvShow); a rolling scan bar and a
 * glass glint go over it. glow throws a flickering C/h wash on the room.
 */
export function tv(g, x, y, { w = 64, h = 48, t = 0, seed = 1, screen = null, glow = true, era = "1980s", on = true, show = {} } = {}) {
  x = Math.round(x);
  y = Math.round(y);
  const flick = hash(seed, step(t, 8));
  if (on && glow) {
    const op = 0.12 + flick * 0.1;
    g.opacity(op).ellipse(x + w / 2, y + h / 2, w * 0.72, h * 0.72, "i");
    g.opacity(op * 1.6).ellipse(x + w / 2, y + h / 2 - 2, w * 0.58, h * 0.58, "C");
  }
  let sx;
  let sy;
  let sw;
  let sh;
  if (era === "modern") {
    g.rect(x, y, w, h - 4, "K");
    g.rect(x + 1, y + 1, w - 2, 1, "a");
    g.rect(x + Math.round(w / 2) - 6, y + h - 4, 12, 2, "a");
    g.rect(x + Math.round(w / 2) - 10, y + h - 2, 20, 2, "K");
    [sx, sy, sw, sh] = [x + 2, y + 2, w - 4, h - 8];
  } else {
    const ch = h - 3;
    g.rect(x + 3, y + ch, 3, 3, "K");
    g.rect(x + w - 6, y + ch, 3, 3, "K");
    g.rect(x, y, w, ch, "K");
    g.rect(x + 1, y + 1, w - 2, ch - 2, "D");
    g.rect(x + 1, y + 1, w - 2, 1, "y");
    g.rect(x + 1, y + ch - 3, w - 2, 2, "d");
    for (let gx = x + 3; gx < x + w - 3; gx += 9) g.rect(gx, y + 2, 1, ch - 5, "d");
    const panel = 14;
    [sx, sy, sw, sh] = [x + 4, y + 4, w - panel - 8, ch - 9];
    // Bezel with rounded corners.
    g.rect(sx - 2, sy - 2, sw + 4, sh + 4, "K");
    g.rect(sx - 1, sy - 1, sw + 2, sh + 2, "a");
    // Control panel: two knobs and a grille.
    const px = x + w - panel - 2;
    g.rect(px, y + 3, panel - 1, ch - 7, "c");
    g.rect(px, y + 3, panel - 1, 1, "m");
    for (const ky of [y + 9, y + 18]) {
      g.ellipse(px + 6.5, ky, 3.5, 3.5, "K");
      g.ellipse(px + 6.5, ky, 2.5, 2.5, "m");
      g.px(px + 5, ky - 2, "w");
      const k = cycle(t, 4, 0.5, ky);
      g.px(px + 6 + [0, 1, 0, -1][k], ky - 1 + [0, 1, 2, 1][k], "K");
    }
    for (let gy = y + 25; gy < y + ch - 6; gy += 2) g.rect(px + 2, gy, panel - 5, 1, "a");
    g.px(px + 2, y + ch - 6, on ? "L" : "a");
  }
  const scr = g.clip(sx, sy, sw, sh);
  if (on) {
    const sub = scr.translate(sx, sy);
    sub.rect(0, 0, sw, sh, "K");
    (screen || ((gg, ww, hh, tt) => tvShow(gg, ww, hh, tt, { seed, ...show })))(sub, sw, sh, t);
    // Rolling scan bar (full rate) and a flicker frame now and then.
    const roll = Math.round(((t * 22) % (sh + 6)) - 3);
    scr.opacity(0.45).rect(sx, sy + roll, sw, 2, "h");
    if (flick < 0.08) scr.opacity(0.25).rect(sx, sy, sw, sh, "h");
  } else {
    scr.rect(sx, sy, sw, sh, "a");
    scr.line(sx + 2, sy + sh - 4, sx + 8, sy + 2, "c");
  }
  // Curved-glass corners and a glint.
  if (era !== "modern") {
    for (const [cx, cy] of [[sx, sy], [sx + sw - 1, sy], [sx, sy + sh - 1], [sx + sw - 1, sy + sh - 1]]) g.px(cx, cy, "a");
  }
  g.px(sx + 1, sy + 1, "W");
  g.px(sx + 2, sy + 1, "h");
  g.px(sx + 1, sy + 2, "h");
}

// ---------------------------------------------------------------- paper

// A big opening quote mark ("66"), drawn at x2.
const QUOTE_MARK = [".OO..OO", "O....O.", "OOO.OOO", "OOO.OOO", ".O...O."];

const PAPER = { newspaper: "b", magazine: "W", letter: "W", spec: "W", typed: "W", quote: "W" };

/**
 * A sheet of paper, `w` x `h` with its top-left at (x, y), in one of six
 * kinds: "newspaper" (masthead, silkscreen x2 headline, pixelify lines, a
 * photo box, columns of greeking), "magazine" (a masthead bar, a cover
 * picture, cover lines), "letter" (letterhead, lines, a signature), "spec"
 * (a title bar and label/value rows: lines as [label, value]), "typed" (a
 * typed page with a centred heading) and "quote" (a big quote mark, lines,
 * and `source`). Readable words come only from headline / lines / masthead
 * / source; body text is greeking (`greek` 0-1 of the space left).
 *
 * stamp: { text, key = "R", age, scale = 2, at: [fx, fy] } thumps in.
 * highlight: { line: index into lines, key = "Y", sweep: 0-1 } a marker
 * bar sweeps behind that line. curl 0-1 turns the bottom-right corner up.
 * land 0-1: below 1 the page is still falling (lifted over its shadow, the
 * corner flapping on a 10 fps step); it lands at 1.
 * photo(g, w, h, t) draws the picture (newspaper and magazine).
 */
export function page(g, x, y, { kind = "newspaper", w = 120, h = 160, headline = null, lines = [], greek: greekAmt = 0.6, stamp = null, highlight = null, t = 0, seed = 1, curl = 0, land = 1, masthead = null, source = null, photo = null, bar = "K", shadow = "a" } = {}) {
  x = Math.round(x);
  y = Math.round(y);
  const lift = Math.round((1 - clamp(land, 0, 1)) * 14);
  if (land < 1) curl = Math.max(curl, 0.25 + 0.15 * [0, 1, 2, 1][cycle(t, 4, 10)]);
  if (shadow) {
    const sg = lift ? g.opacity(0.5) : g;
    sg.rect(x + 2 + Math.round(lift / 3), y + 2 + lift, w, h, shadow);
  }
  y -= lift;
  const paper = PAPER[kind] || "W";
  const c = Math.round(clamp(curl, 0, 1) * Math.min(w, h) * 0.35);
  drawCut(g, x, y, w, h, c, "br", (gg) => pageBody(gg, x, y, w, h, { kind, paper, headline, lines, greekAmt, highlight, t, seed, masthead, source, photo, bar }));
  // Paper edge: ink outline with the cut corner.
  const pts = c > 1 ? [[x, y], [x + w, y], [x + w, y + h - c], [x + w - c, y + h], [x, y + h]] : null;
  if (pts) {
    g.rect(x, y, w, 1, "K");
    g.rect(x, y, 1, h, "K");
    g.rect(x + w - 1, y, 1, h - c, "K");
    g.rect(x, y + h - 1, w - c, 1, "K");
    flap(g, x, y, w, h, c, "br", shadeOf(paper));
  } else g.frame(x, y, w, h, "K");
  if (stamp) {
    const [fx, fy] = stamp.at || [0.5, 0.42];
    inkStamp(g, x + w * fx, y + h * fy, { text: stamp.text, key: stamp.key ?? "R", scale: stamp.scale ?? 2, age: stamp.age ?? Infinity, seed, paper });
  }
}

function pageBody(g, x, y, w, h, o) {
  const { kind, paper, headline, lines, greekAmt, highlight, t, seed, masthead, source, photo, bar } = o;
  g.rect(x, y, w, h, paper);
  g.rect(x + 1, y + h - 2, w - 2, 1, shadeOf(paper));
  g.rect(x + w - 2, y + 1, 1, h - 2, shadeOf(paper));
  const m = kind === "magazine" ? 0 : 5;
  const iw = w - 2 * m;
  let cy = y + 4;
  const ink = "K";
  const body = () => {
    // Readable lines (pixelify), with an optional highlight sweep behind one.
    const L = [];
    (lines || []).forEach((ln) => {
      if (Array.isArray(ln)) L.push(ln);
      else for (const s of wrapText(g, ln, iw - 2)) L.push(s);
    });
    L.forEach((ln, i) => {
      if (Array.isArray(ln)) {
        const [lab, val] = ln;
        g.text(lab, x + m, cy, { font: "pixelify", color: "a" });
        g.text(val, x + w - m - 1, cy, { font: "pixelify", color: ink, align: "right" });
        const lw = g.measure(lab, { font: "pixelify" }).w;
        const vw = g.measure(val, { font: "pixelify" }).w;
        for (let dx = x + m + lw + 2; dx < x + w - m - vw - 3; dx += 2) g.px(dx, cy + 8, "w");
        g.rect(x + m, cy + 11, iw, 1, "w");
        cy += 13;
        return;
      }
      if (highlight && highlight.line === i) {
        const lw = g.measure(ln, { font: "pixelify" }).w + 2;
        g.rect(x + m - 1, cy, Math.round(lw * clamp(highlight.sweep ?? 1, 0, 1)), 11, highlight.key ?? "Y");
      }
      const jitter = kind === "typed";
      if (jitter) {
        let px = x + m;
        for (let k = 0; k < ln.length; k++) {
          const ch = ln[k];
          g.text(ch, px, cy + (hash(seed, i, k) < 0.2 ? 1 : 0), { font: "pixelify", color: hash(seed, i, k, 2) < 0.12 ? "a" : ink });
          px += g.measure(ch, { font: "pixelify" }).w;
        }
      } else g.text(ln, x + m, cy, { font: "pixelify", color: ink });
      cy += 11;
    });
  };
  const head = (scale = 2, color = ink, center = false) => {
    if (!headline) return;
    for (const ln of wrapText(g, headline, iw, { font: "silkscreen", scale }).slice(0, 3)) {
      g.text(ln, center ? x + w / 2 : x + m - scale, cy - SS.lead * scale, { font: "silkscreen", scale, color, align: center ? "center" : "left" });
      cy += SS.cap * scale + 3 * scale;
    }
  };
  const rest = (cols, key = "m") => {
    const avail = y + h - 6 - cy;
    const rows = Math.floor((avail * clamp(greekAmt, 0, 1)) / 3);
    if (rows <= 0) return;
    const gut = 4;
    const cw = Math.floor((iw - gut * (cols - 1)) / cols);
    for (let k = 0; k < cols; k++) {
      greek(g, x + m + k * (cw + gut), cy, cw, rows, { seed: seed * 13 + k, key });
      if (k) g.rect(x + m + k * (cw + gut) - 2 - 1, cy, 1, rows * 3 - 2, "w");
    }
    cy += rows * 3;
  };
  if (kind === "newspaper") {
    const mt = masthead ?? "THE DAILY";
    g.text(mt, x + w / 2, cy - SS.lead, { font: "silkscreen", color: ink, align: "center" });
    cy += 8;
    g.rect(x + m, cy, iw, 1, ink);
    g.rect(x + m, cy + 2, iw, 1, ink);
    greek(g, x + m, cy + 4, Math.round(iw * 0.4), 1, { seed, key: "m" });
    cy += 8;
    head(2);
    cy += 1;
    body();
    if (photo || h >= 120) {
      const phH = Math.round(Math.min(44, h * 0.24));
      const pw = Math.round(iw * 0.55);
      g.rect(x + m, cy + 1, pw, phH, "K");
      const pg = g.clip(x + m + 1, cy + 2, pw - 2, phH - 2).translate(x + m + 1, cy + 2);
      if (photo) photo(pg, pw - 2, phH - 2, t);
      else {
        pg.rect(0, 0, pw - 2, phH - 2, "w");
        for (let k = -phH; k < pw; k += 3) pg.line(k, phH, k + phH, 0, "m");
      }
      greek(g, x + m + pw + 4, cy + 1, iw - pw - 4, Math.floor(phH / 3), { seed: seed + 5, key: "m" });
      cy += phH + 4;
    }
    rest(w >= 100 ? 3 : 2);
  } else if (kind === "magazine") {
    const bh = 18;
    g.rect(x, y, w, bh, bar);
    g.rect(x, y + bh, w, 2, "Y");
    const mt = masthead ?? "MAGAZINE";
    const ms = g.measure(mt, { font: "silkscreen", scale: 2 }).w - 4 <= w - 6 ? 2 : 1;
    g.text(mt, x + w / 2 + ms / 2, y + Math.round((bh - SS.cap * ms) / 2) - SS.lead * ms, { font: "silkscreen", scale: ms, color: "W", align: "center" });
    const py = y + bh + 2;
    const ph = h - bh - 2;
    const pg = g.clip(x, py, w, ph).translate(x, py);
    if (photo) photo(pg, w, ph, t);
    else {
      pg.rect(0, 0, w, ph, "n");
      pg.rect(0, Math.round(ph * 0.62), w, ph, "J");
      pg.ellipse(w * 0.7, ph * 0.25, 9, 9, "Y");
      pg.ellipse(w * 0.7, ph * 0.25, 6, 6, "l");
    }
    cy = py + 4;
    // Cover lines down the left, the headline across the bottom.
    for (const ln of (lines || []).slice(0, 4)) {
      g.text(ln, x + 4, cy, { font: "pixelify", color: "K", outline: "W" });
      cy += 12;
    }
    if (headline) {
      const hl = wrapText(g, headline, w - 8, { font: "silkscreen", scale: 2 }).slice(0, 3);
      let hy = y + h - 6 - hl.length * 13;
      for (const ln of hl) {
        g.text(ln, x + w / 2 + 1, hy - SS.lead * 2, { font: "silkscreen", scale: 2, color: "W", align: "center", outline: "K" });
        hy += 13;
      }
    }
    g.rect(x + w - 16, y + bh + 4, 12, 7, "Y");
    g.rect(x + w - 15, y + bh + 6, 10, 1, "K");
    g.rect(x + w - 15, y + bh + 8, 6, 1, "K");
  } else if (kind === "letter") {
    if (masthead) {
      g.text(masthead, x + m - 1, cy - SS.lead, { font: "silkscreen", color: bar === "K" ? "i" : bar });
      cy += 7;
    } else {
      g.rect(x + m, cy, 12, 4, "C");
      cy += 6;
    }
    g.rect(x + m, cy, iw, 1, "w");
    cy += 4;
    greek(g, x + w - m - 28, cy, 28, 1, { seed: seed + 2, key: "m" });
    cy += 5;
    head(1);
    body();
    cy += 2;
    const sigY = y + h - 16;
    const avail = sigY - 4 - cy;
    if (avail > 0) {
      greek(g, x + m, cy, iw, Math.floor((avail * clamp(greekAmt, 0, 1)) / 3), { seed: seed * 3, key: "m" });
    }
    // Signature: a seeded squiggle.
    const r = rng(seed * 17);
    let px = x + m;
    let py = sigY;
    for (let k = 0; k < 9; k++) {
      const nx = px + 2 + Math.floor(r() * 3);
      const ny = sigY + Math.round(Math.sin(k * 1.9 + r()) * 3);
      g.line(px, py, nx, ny, "i");
      [px, py] = [nx, ny];
    }
    g.rect(x + m, sigY + 6, 26, 1, "w");
  } else if (kind === "spec") {
    g.rect(x, y, w, 16, bar);
    g.text(headline ?? "SPECIFICATIONS", x + w / 2 + 1, y + 6 - SS.lead, { font: "silkscreen", color: "W", align: "center" });
    cy = y + 20;
    body();
    rest(1, "w");
  } else if (kind === "typed") {
    cy += 4;
    head(1, ink, true);
    g.rect(x + w / 2 - 20, cy - 2, 40, 1, ink);
    cy += 4;
    body();
    cy += 3;
    rest(1);
  } else if (kind === "quote") {
    g.sprite(QUOTE_MARK, x + m, cy + 1, { scale: 2 });
    cy += 14;
    const L = (lines || []).flatMap((ln) => wrapText(g, ln, iw - 2));
    L.forEach((ln, i) => {
      if (highlight && highlight.line === i) g.rect(x + m - 1, cy, Math.round((g.measure(ln).w + 2) * clamp(highlight.sweep ?? 1, 0, 1)), 11, highlight.key ?? "Y");
      g.text(ln, x + m, cy, { font: "pixelify", color: ink });
      cy += 12;
    });
    if (source) {
      cy += 3;
      for (const ln of wrapText(g, `— ${source}`, iw, { font: "pixelify" })) {
        g.text(ln, x + w - m, cy, { font: "pixelify", color: "a", align: "right" });
        cy += 11;
      }
    }
  }
}

// ------------------------------------------------------------------ fax

/**
 * A 1980s fax machine standing on (x, y) (bottom-centre, on a desk top),
 * 30x18 at scale 22 px/m (sizes follow `scale`). Paper feeds out of the
 * front slot on a 10 fps step: `printed` px of paper, or, when printed is
 * null, (t - start) x speed px, so the roll unrolls over t. By default the
 * paper hangs `drop` px down to the floor and runs along it toward `dir`,
 * curling at its leading edge; `path` ([[x, y], ...], screen px, starting
 * near the slot) instead lays the paper flat along any route (a top-down
 * run down the hall). `text` lines are printed at the slot and travel with
 * the paper: real type (vt323, else pixelify) where the strip is wide
 * enough (`paperW`), word bars otherwise. A status light blinks while busy.
 */
export function fax(g, x, y, { t = 0, seed = 1, printed = null, start = 0, speed = 8, roll = true, text = [], scale = 22, drop = 20, dir = 1, path = null, paperW = null, busy = null, font = null } = {}) {
  x = Math.round(x);
  y = Math.round(y);
  const k = scale / 22;
  const R = (v) => Math.round(v * k);
  const mw = R(30);
  const mh = R(18);
  const x0 = x - Math.floor(mw / 2);
  if (printed == null) printed = Math.max(0, (step(t, 10) / 10 - start) * speed);
  printed = Math.max(0, Math.floor(printed));
  const isBusy = busy ?? (printed > 0 && (printed < 4000));
  // Body: a wedge, higher at the back.
  const body = [[x0, y], [x0, y - R(11)], [x0 + R(6), y - mh], [x0 + mw, y - mh], [x0 + mw, y]];
  g.poly(body.map(([a, b], i) => [a + (i === 0 || i === 1 ? -1 : i >= 3 ? 1 : 0), b + (i >= 2 && i <= 3 ? -1 : 0)]), "K");
  g.poly(body, "b");
  g.rect(x0, y - R(6), mw, R(6), "w");
  g.rect(x0, y - 1, mw, 1, "m");
  g.line(x0, y - R(11), x0 + R(6), y - mh, "W");
  g.rect(x0 + R(6), y - mh, mw - R(6), 1, "W");
  // Paper roll hump at the back and the feed tray.
  if (roll) {
    g.rect(x0 + R(14), y - mh - R(3), R(14), R(3) + 1, "K");
    g.rect(x0 + R(15), y - mh - R(2), R(12), R(2), "W");
  }
  // Handset on the left.
  g.rect(x0 - R(2), y - R(12), R(9), R(3), "K");
  g.rect(x0 - R(1), y - R(12) + 1, R(7), Math.max(1, R(1)), "a");
  // Keypad and display.
  g.rect(x0 + R(16), y - R(15), R(10), R(3), "K");
  g.rect(x0 + R(17), y - R(14), R(8), Math.max(1, R(1)), "C");
  for (let r = 0; r < 2; r++) for (let c = 0; c < 3; c++) g.px(x0 + R(9) + c * R(2), y - R(14) + r * R(2), "m");
  // Status light.
  const blink = isBusy ? step(t, 4) % 2 === 0 : true;
  g.rect(x0 + mw - R(4), y - R(10), Math.max(1, R(2)), Math.max(1, R(1)), isBusy ? (blink ? "L" : "t") : "y");
  // Output slot.
  const slotY = y - R(7);
  const slotW = R(18);
  const slotX = x - Math.floor(slotW / 2);
  g.rect(slotX, slotY, slotW, Math.max(1, R(1)), "K");
  if (printed <= 0) return;

  const pw = paperW ?? Math.max(5, R(14));
  const lines = text || [];
  // Choose the type: real text where it fits the strip, word bars otherwise.
  const fits = (f) => lines.every((s) => g.measure(s, { font: f }).w <= pw - 4);
  const ft = font && fits(font) ? font : lines.length && fits("vt323") ? "vt323" : lines.length && fits("pixelify") ? "pixelify" : null;
  const lh = ft === "vt323" ? 22 : ft === "pixelify" ? 11 : 3;
  const margin = ft ? 4 : 3;
  // Distance from the slot of line i. Lines feed last-first, so the paper
  // reads top to bottom (text[0] nearest the slot) once it has all come out.
  const lineAt = (i) => printed - margin - (lines.length - 1 - i) * lh;

  if (path && path.length) {
    const pts = [[x, slotY + 1], ...path];
    stripAlong(g, pts, printed, pw, { seed, lines, lineAt, lh, ft });
    return;
  }
  // Hanging part (front view), then the floor run.
  const px = x - Math.floor(pw / 2);
  const hang = Math.max(0, y + drop - (slotY + 1));
  const down = Math.min(printed, hang);
  g.rect(px - 1, slotY + 1, pw + 2, down, "K");
  g.rect(px, slotY + 1, pw, down, "W");
  g.rect(px + pw - 1, slotY + 1, 1, down, "w");
  // Rows printed so far (they ride down with the paper).
  lines.forEach((s, i) => {
    const d = lineAt(i);
    if (d < 0 || d > down - (ft ? 4 : 1)) return;
    const ly = slotY + 1 + d;
    if (ft) g.clip(px, slotY + 1, pw, down).text(s, px + 2, ly - (ft === "vt323" ? 18 : 9), { font: ft, color: "K" });
    else greek(g, px + 1, ly, Math.max(2, Math.min(pw - 2, Math.round(s.length * 0.5))), 1, { seed: seed + i, key: "a" });
  });
  if (!ft && !lines.length) {
    for (let d = 3; d < down - 1; d += 3) if (d < printed) greek(g, px + 1, slotY + 1 + d, pw - 2, 1, { seed: seed + d, key: "m" });
  }
  const floorRun = printed - hang;
  if (floorRun > 0) {
    // On the floor: a foreshortened strip that waves, curled at its end.
    const fy = y + drop;
    const run = Math.min(floorRun, 400);
    for (let d = 0; d < run; d++) {
      const fx = x + dir * (Math.floor(pw / 2) + d);
      const wv = Math.round(Math.sin(d * 0.18 + seed) * 1.2 * Math.min(1, d / 10));
      g.rect(fx, fy - 3 + wv, 1, 1, "K");
      g.rect(fx, fy - 2 + wv, 1, 2, d % 7 < 4 ? "W" : "w");
      g.rect(fx, fy + wv, 1, 1, "K");
    }
    const ex = x + dir * (Math.floor(pw / 2) + run);
    g.ring(ex, fy - 3, 2.5, 2.5, 1, "K");
    g.ellipse(ex, fy - 3, 2, 2, "W");
    g.px(ex, fy - 3, "w");
  }
}

/** Paper strip of width `pw` along polyline `pts` for its first `len` px (top-down). */
function stripAlong(g, pts, len, pw, { seed, lines, lineAt, ft }) {
  const segs = [];
  let total = 0;
  for (let i = 0; i + 1 < pts.length; i++) {
    const [ax, ay] = pts[i];
    const [bx, by] = pts[i + 1];
    const l = Math.hypot(bx - ax, by - ay);
    if (l > 0) segs.push({ ax, ay, dx: (bx - ax) / l, dy: (by - ay) / l, l, s0: total });
    total += l;
  }
  if (!segs.length) return;
  const at = (s) => {
    let sg = segs[segs.length - 1];
    for (const q of segs) if (s <= q.s0 + q.l) { sg = q; break; }
    const u = Math.min(s - sg.s0, sg.l + 999);
    return [sg.ax + sg.dx * u, sg.ay + sg.dy * u, sg.dx, sg.dy];
  };
  const L = Math.min(len, total);
  const half = pw / 2;
  for (const [pass, key, ext] of [[0, "K", 1], [1, "W", 0]]) {
    for (let s = 0; s <= L; s += 0.5) {
      const [px, py, dx, dy] = at(s);
      for (let q = -half - ext; q <= half + ext - 1; q += 0.5) g.px(Math.floor(px - dy * q), Math.floor(py + dx * q), key);
    }
    void pass;
  }
  // Rows across the strip.
  const rows = lines.length ? lines.map((s, i) => [lineAt(i), s]) : [];
  if (!rows.length) for (let d = 3; d < L; d += 3) rows.push([d, "xxxxxxxxxxxx"]);
  for (const [d, s] of rows) {
    if (d < 1 || d > L - 1) continue;
    const s0 = L - d; // measured from the slot end toward the leading edge
    const [px, py, dx, dy] = at(L - s0 >= 0 ? d : 0);
    const n = Math.min(pw - 2, Math.max(3, Math.round(s.length * 0.6)));
    for (let q = -half + 1; q < -half + 1 + n; q++) {
      if (hash(seed, Math.round(d), q) < 0.18) continue;
      g.px(Math.floor(px - dy * q), Math.floor(py + dx * q), "a");
    }
    void ft;
  }
  // Leading edge curl.
  const [ex, ey] = at(L);
  g.ring(ex, ey, 2, 2, 1, "K");
}

// ----------------------------------------------------------------- desk

/**
 * An office desk standing on (x, y) (bottom-centre), `w` px wide at `scale`
 * px/m (default 22: medium shots). items left to right from "phone" (a
 * 1980s desk phone whose coiled cord hangs over the edge and sways),
 * "photo" (a standing frame; `photo(g, w, h)` draws it), "lamp" (an
 * angle lamp with a warm pool and a rare flicker), "papers" (a stack that
 * shuffles), "typewriter", "mug" (steam wisps) and "nameplate" (`name`).
 */
export function desk(g, x, y, { w = 80, items = ["phone", "photo", "lamp", "papers"], t = 0, seed = 1, scale = 22, chair = true, photo = null, name = null, wood = "D" } = {}) {
  x = Math.round(x);
  y = Math.round(y);
  const k = scale / 22;
  const R = (v) => Math.max(1, Math.round(v * k));
  const dh = R(17);
  const x0 = x - Math.floor(w / 2);
  const topY = y - dh;
  const dk = shadeOf(wood);
  // Chair back behind the desk.
  if (chair) {
    const cx = x - R(8);
    const cw = R(14);
    const c0 = cx - Math.floor(cw / 2);
    const ct = topY - R(14);
    g.rect(c0 + 2, ct, cw - 4, R(16), "K");
    g.rect(c0 + 1, ct + 1, cw - 2, R(16), "K");
    g.rect(c0, ct + 2, cw, R(16), "K");
    g.rect(c0 + 2, ct + 1, cw - 4, R(16), "q");
    g.rect(c0 + 1, ct + 2, cw - 2, R(16), "q");
    g.rect(c0 + 2, ct + 1, cw - 4, 1, "p");
    g.rect(c0 + 1, ct + 2, 1, R(12), "p");
    for (let sx = c0 + 4; sx < c0 + cw - 3; sx += 3) g.rect(sx, ct + 4, 1, R(9), "a");
  }
  // Pedestals and modesty panel.
  const ped = R(18);
  g.rect(x0 + 2, topY + 2, w - 4, dh - 2, "K");
  g.rect(x0 + 3, topY + 3, w - 6, dh - 4, dk);
  for (const px of [x0 + 2, x0 + w - 2 - ped]) {
    g.rect(px, topY + 2, ped, dh - 2, "K");
    g.rect(px + 1, topY + 3, ped - 2, dh - 4, wood);
    for (let dyy = topY + 3 + R(4); dyy < y - 2; dyy += R(5)) {
      g.rect(px + 1, dyy, ped - 2, 1, dk);
      g.rect(px + Math.floor(ped / 2) - 1, dyy - R(2), 3, 1, "y");
    }
  }
  // Desktop slab.
  g.rect(x0, topY - 1, w, R(3) + 1, "K");
  g.rect(x0 + 1, topY, w - 2, R(3) - 1, wood);
  g.rect(x0 + 1, topY, w - 2, 1, "y");
  // Items.
  const n = items.length;
  items.forEach((it, i) => {
    const cx = Math.round(x0 + ((i + 0.5) / n) * w);
    const sy = topY - 1;
    if (it === "phone") {
      g.rect(cx - R(5), sy - R(4), R(10), R(4), "K");
      g.rect(cx - R(4), sy - R(3), R(8), R(2), "c");
      g.rect(cx - R(2), sy - R(3), R(4), 1, "m");
      g.rect(cx - R(6), sy - R(6), R(12), R(2) + 1, "K");
      g.rect(cx - R(5), sy - R(6) + 1, R(10), 1, "a");
      // Coiled cord over the desk edge, swaying.
      const sway = Math.sin(t * 1.8 + seed) * 1.5;
      const ax = cx - R(5);
      const ay = sy - R(2);
      const bx = cx - R(1);
      const by = sy;
      const mx = (ax + bx) / 2 - R(4) + sway;
      const my = topY + R(9);
      let lastX = ax;
      let lastY = ay;
      for (let s = 1; s <= 24; s++) {
        const u = s / 24;
        const qx = (1 - u) * (1 - u) * ax + 2 * u * (1 - u) * mx + u * u * bx;
        const qy = (1 - u) * (1 - u) * ay + 2 * u * (1 - u) * my + u * u * by;
        const zx = qx + (s % 2 ? 1 : 0);
        g.line(lastX, lastY, zx, qy, "a");
        [lastX, lastY] = [zx, qy];
      }
    } else if (it === "photo") {
      const fw = R(10);
      const fh = R(9);
      g.rect(cx - Math.floor(fw / 2), sy - fh, fw, fh, "K");
      g.rect(cx - Math.floor(fw / 2) + 1, sy - fh + 1, fw - 2, fh - 2, "d");
      const ix = cx - Math.floor(fw / 2) + 2;
      const iy = sy - fh + 2;
      const pg = g.clip(ix, iy, fw - 4, fh - 4).translate(ix, iy);
      if (photo) photo(pg, fw - 4, fh - 4, t);
      else {
        pg.rect(0, 0, fw, fh, "B");
        pg.rect(0, Math.round((fh - 4) * 0.6), fw, fh, "f");
        pg.px(fw - 6, 1, "Y");
      }
    } else if (it === "lamp") {
      const dim = hash(seed, step(t, 15)) < 0.04;
      const hx0 = cx + R(4);
      if (!dim) {
        // The house lamp rule (city.lamp): a glow at the shade's mouth, a
        // pool on the desktop, and between them only a faint cool haze (one
        // pixel in sixteen, in the lit-edge v). A warm 22 % cone read as a
        // dotted Christmas-tree triangle.
        g.opacity(0.0625).poly([[hx0 + R(1), sy - R(11)], [hx0 + R(6), sy - R(11)], [hx0 + R(12), sy], [hx0 - R(4), sy]], "v");
        g.ditherEllipse(hx0 + R(3.5), sy - R(10), R(3), R(1.5), "l");
        g.clip(x0 + 1, sy - R(3), w - 2, R(4)).ditherEllipse(hx0 + R(4), sy, R(11), R(2.5), "y");
      }
      g.rect(cx - R(4), sy - R(2), R(8), R(2), "K");
      g.rect(cx - R(3), sy - R(2), R(6), 1, "m");
      g.line(cx - R(1), sy - R(2), cx - R(3), sy - R(12), "K");
      g.line(cx - R(3), sy - R(12), cx + R(4), sy - R(15), "K");
      const hx = cx + R(4);
      const hy = sy - R(15);
      g.poly([[hx - R(2), hy - R(1)], [hx + R(3), hy - R(3)], [hx + R(7), hy + R(5)], [hx + R(1), hy + R(5)]], "K");
      g.poly([[hx - R(1), hy], [hx + R(3), hy - R(2)], [hx + R(6), hy + R(4)], [hx + R(1), hy + R(4)]], "m");
      g.px(hx + R(1), hy - R(1), "w");
      g.rect(hx + R(1), hy + R(4), R(5), 1, dim ? "y" : "l");
    } else if (it === "papers") {
      const sh = cycle(t, 3, 0.7, seed) === 0 ? 1 : 0;
      for (let s = 0; s < 3; s++) {
        const ox = (s % 2 ? 1 : -1) * (s === 2 ? sh : 0);
        g.rect(cx - R(7) + ox, sy - 1 - s * 2, R(14), 2, "K");
        g.rect(cx - R(7) + 1 + ox, sy - 1 - s * 2, R(14) - 2, 1, s === 2 ? "W" : "w");
      }
    } else if (it === "typewriter") {
      g.rect(cx - R(8), sy - R(6), R(16), R(6), "K");
      g.rect(cx - R(7), sy - R(5), R(14), R(4), "c");
      g.rect(cx - R(6), sy - R(2), R(12), 1, "m");
      g.rect(cx - R(5), sy - R(11), R(10), R(5), "K");
      g.rect(cx - R(4), sy - R(11), R(8), R(5), "W");
    } else if (it === "mug") {
      g.rect(cx - R(2), sy - R(4), R(4), R(4), "K");
      g.rect(cx - R(2) + 1, sy - R(4) + 1, R(4) - 2, R(4) - 1, "C");
      g.px(cx + R(2), sy - R(3), "K");
      for (let s = 0; s < 2; s++) {
        const a = ((t * 0.6 + s * 0.5) % 1);
        g.opacity(1 - a).px(cx - 1 + s + Math.round(Math.sin(a * 6 + s) * 1), sy - R(5) - Math.round(a * 6), "w");
      }
    } else if (it === "nameplate") {
      const label = name ?? "NAME";
      const tw = g.measure(label, { font: "silkscreen" }).w;
      const px0 = cx - Math.floor((tw + 4) / 2);
      g.rect(px0, sy - 9, tw + 4, 9, "K");
      g.rect(px0 + 1, sy - 8, tw + 2, 7, "y");
      g.rect(px0 + 1, sy - 8, tw + 2, 1, "Y");
      g.text(label, px0 + 2, sy - 7 - SS.lead, { font: "silkscreen", color: "K" });
    }
  });
}

// --------------------------------------------------------- small paper

/**
 * A handwritten paper sign with its top-left at (x, y): pixelify lines
 * centred, each glyph nudged ±1 px by a seeded hash (fixed per seed, never
 * per frame), so it reads as marker on paper. tape: translucent strips on
 * the top corners whose free ends lift a pixel now and then. The card grows
 * to fit its words if `w` x `h` is too small.
 */
export function signCard(g, x, y, { lines = [], hand = true, tape = true, w = 50, h = 22, seed = 1, t = 0, paper = "W", ink = "K", fold = true } = {}) {
  x = Math.round(x);
  y = Math.round(y);
  const lw = lines.map((s) => g.measure(s, { font: "pixelify" }).w);
  w = Math.max(w, Math.max(0, ...lw) + 8);
  h = Math.max(h, lines.length * 11 + 6);
  g.rect(x + 1, y + 1, w, h, "a");
  g.rect(x, y, w, h, "K");
  g.rect(x + 1, y + 1, w - 2, h - 2, paper);
  g.rect(x + 1, y + h - 2, w - 2, 1, shadeOf(paper));
  if (fold) g.rect(x + Math.floor(w / 2), y + 1, 1, h - 2, lightOf(paper) === paper ? shadeOf(paper) : lightOf(paper));
  if (fold) g.rect(x + Math.floor(w / 2) + 1, y + 1, 1, h - 2, shadeOf(paper));
  const top = y + Math.round((h - lines.length * 11) / 2) - 1;
  lines.forEach((s, i) => {
    let px = x + Math.round((w - lw[i]) / 2);
    const ly = top + i * 11;
    if (!hand) {
      g.text(s, px, ly, { font: "pixelify", color: ink });
      return;
    }
    for (let k = 0; k < s.length; k++) {
      const ch = s[k];
      const hv = hash(seed, i, k);
      const dy = hv < 0.28 ? -1 : hv > 0.72 ? 1 : 0;
      g.text(ch, px, ly + dy, { font: "pixelify", color: ink });
      px += g.measure(ch, { font: "pixelify" }).w;
    }
  });
  if (tape) {
    const lift = (c) => ((step(t, 1.5) + c * 2 + seed) % 5 === 0 ? 1 : 0);
    const strip = (cx, cy, dir, c) => {
      const l = lift(c);
      const pts = [[cx - 4 * dir, cy - 3 - l], [cx - 1 * dir, cy - 4 - l], [cx + 5 * dir, cy + 2], [cx + 2 * dir, cy + 3]];
      g.opacity(0.7).poly(pts, "h");
      g.line(cx - 4 * dir, cy - 3 - l, cx - 1 * dir, cy - 4 - l, "w");
    };
    strip(x + 1, y + 1, 1, 0);
    strip(x + w - 2, y + 1, -1, 1);
  }
}

/**
 * A clipboard, 30x40 by default, top-left at (x, y): hardboard, a steel
 * clip, and a paper list of `rows` name bars with tick boxes that grows
 * downward with `grow` 0-1. With `curl` the paper rolls up from the bottom
 * (0-0.5) and then unfurls into a big "?" ribbon (0.5-1).
 */
export function clipboard(g, x, y, { rows = 9, grow = 1, curl = 0, t = 0, seed = 1, w = 30, h = 40, title = null, tick = 0 } = {}) {
  x = Math.round(x);
  y = Math.round(y);
  // Board.
  g.rect(x + 1, y + 2, w - 2, h - 2, "K");
  g.rect(x, y + 3, w, h - 4, "K");
  g.rect(x + 1, y + 3, w - 2, h - 4, "D");
  g.rect(x + 1, y + 3, w - 2, 1, "y");
  g.rect(x + 1, y + h - 3, w - 2, 1, "d");
  const px = x + 3;
  const pw = w - 6;
  const py = y + 5;
  const ph = h - 8;
  const c = clamp(curl, 0, 1);
  if (c < 0.5) {
    const up = Math.round(ph * (c / 0.5) * 0.8);
    const vh = ph - up;
    g.rect(px, py, pw, vh, "W");
    g.rect(px + pw - 1, py, 1, vh, "w");
    // Title row and the list.
    if (title && g.measure(title, { font: "silkscreen" }).w - 2 <= pw - 2) g.text(title, px + 1, py + 2 - SS.lead, { font: "silkscreen", color: "K" });
    else g.rect(px + 2, py + 3, Math.round(pw * 0.6), 1, "K");
    const shown = clamp(grow, 0, 1) * rows;
    for (let r = 0; r < rows; r++) {
      const ry = py + 7 + r * 3;
      if (ry > py + vh - 2) break;
      const part = clamp(shown - r, 0, 1);
      if (part <= 0) break;
      g.frame(px + 1, ry - 1, 2, 2, "m");
      if (r < tick) g.px(px + 2, ry - 1, "G");
      const len = Math.round((pw - 7) * (0.45 + hash(seed, r) * 0.5) * part);
      greek(g, px + 5, ry, len, 1, { seed: seed + r * 7, key: "a" });
    }
    if (up > 0) {
      // The roll climbing the page.
      const rr = 2 + Math.round(c * 4);
      g.rect(px - 1, py + vh - rr, pw + 2, rr * 2, "K");
      g.rect(px, py + vh - rr + 1, pw, rr * 2 - 2, "W");
      g.rect(px, py + vh + rr - 3, pw, 1, "w");
      g.rect(px, py + vh - rr + 2, pw, 1, "h");
    }
  } else {
    // Unfurled into a "?" ribbon rising over the board.
    const u = (c - 0.5) / 0.5;
    const cx = x + w / 2;
    const top = y - 10;
    const pts = [];
    for (let a = 200; a <= 450; a += 10) {
      const r = (a * Math.PI) / 180;
      pts.push([cx + Math.cos(r) * 8, top + 10 + Math.sin(r) * 9]);
    }
    pts.push([cx, top + 24], [cx, top + 30]);
    const n = Math.max(2, Math.round(pts.length * smooth(u * 1.2)));
    const sub = pts.slice(0, n);
    for (const [pass, key, rad] of [[0, "K", 3.2], [1, "W", 2.2]]) {
      for (let i = 0; i + 1 < sub.length; i++) {
        const [ax, ay] = sub[i];
        const [bx, by] = sub[i + 1];
        const L = Math.ceil(Math.hypot(bx - ax, by - ay));
        for (let s = 0; s <= L; s++) g.ellipse(lerp(ax, bx, s / (L || 1)), lerp(ay, by, s / (L || 1)), rad, rad, key);
      }
      void pass;
    }
    for (let i = 1; i < sub.length; i += 3) g.px(Math.round(sub[i][0]), Math.round(sub[i][1]), "a");
    // The stem runs into the clip; the dot lands last.
    g.rect(cx - 2, top + 30, 5, y + 6 - (top + 30), "K");
    g.rect(cx - 1, top + 30, 3, y + 6 - (top + 30), "W");
    if (u >= 0.95) {
      g.rect(x + 3, y + 26, w - 6, 8, "K");
      g.ellipse(cx + 0.5, y + 30, 3.5, 3.5, "K");
      g.ellipse(cx + 0.5, y + 30, 2.5, 2.5, "W");
      g.rect(x + 3, y + 26, w - 6, 8, "D");
      g.ellipse(cx + 0.5, y + 30, 3.5, 3.5, "K");
      g.ellipse(cx + 0.5, y + 30, 2.5, 2.5, "W");
    }
  }
  // Steel clip.
  const cx = x + Math.floor(w / 2);
  g.rect(cx - 7, y, 14, 7, "K");
  g.rect(cx - 6, y + 1, 12, 5, "m");
  g.rect(cx - 6, y + 1, 12, 1, "w");
  g.rect(cx - 2, y - 2, 4, 3, "K");
  g.px(cx - 1, y - 1, "w");
  g.rect(cx - 6, y + 5, 12, 1, "c");
}

/**
 * A window price sticker, top-left at (x, y): a data-coloured header bar,
 * small print (greeking plus `lines` in pixelify), and the price boxed at
 * the bottom in silkscreen. stretch scales the sticker (x3 for a big
 * average); the price type steps up with it. peel 0-1 folds the top-right
 * corner back. `age` (s since it was slapped on) adds impact ticks for two
 * frames. stamp: { text, key, age } over the sticker. The sticker widens to
 * fit its price.
 */
export function priceSticker(g, x, y, { price = "$0", lines = [], w = 26, h = 34, peel = 0, stamp = null, stretch = 1, key = "O", t = 0, seed = 1, age = Infinity, title = null } = {}) {
  x = Math.round(x);
  y = Math.round(y);
  const s = Math.max(1, stretch);
  const ts = Math.max(1, Math.floor(s + 1e-6));
  const pwid = g.measure(price, { font: "silkscreen", scale: ts }).w - 2 * ts;
  const W = Math.max(Math.round(w * s), pwid + 8);
  const H = Math.round(h * s);
  const c = Math.round(clamp(peel, 0, 1) * Math.min(W, H) * 0.8);
  g.rect(x + 1, y + 1, W, H, "a");
  drawCut(g, x, y, W, H, c, "tr", (gg) => {
    gg.rect(x, y, W, H, "K");
    gg.rect(x + 1, y + 1, W - 2, H - 2, "W");
    const hb = Math.max(4, Math.round(6 * s));
    gg.rect(x + 1, y + 1, W - 2, hb, key);
    gg.rect(x + 1, y + hb, W - 2, 1, shadeOf(key));
    if (title && gg.measure(title, { font: "silkscreen" }).w - 2 <= W - 4) gg.text(title, x + 2, y + 1 + Math.floor((hb - 5) / 2) - SS.lead + 1, { font: "silkscreen", color: "W" });
    else greek(gg, x + 3, y + Math.floor(hb / 2) + 1, W - 8, 1, { seed, key: "W" });
    let cy = y + hb + 3;
    for (const ln of lines) {
      gg.text(ln, x + 3, cy - 1, { font: "pixelify", color: "K" });
      cy += 11;
    }
    const boxH = SS.cap * ts + 6;
    const rows = Math.max(0, Math.floor((y + H - boxH - 4 - cy) / 3));
    greek(gg, x + 3, cy, W - 6, rows, { seed: seed + 3, key: "m", para: 3 });
    const by = y + H - boxH - 2;
    gg.rect(x + 2, by, W - 4, boxH, "K");
    gg.rect(x + 3, by + 1, W - 6, boxH - 2, "W");
    gg.text(price, x + Math.round((W - pwid) / 2) - ts, by + 3 - SS.lead * ts, { font: "silkscreen", scale: ts, color: "K" });
  });
  if (c > 1) flap(g, x, y, W, H, c, "tr", "w");
  if (age >= 0 && age < 2 / 30) {
    for (const [ax, ay, bx, by] of [[x - 2, y - 2, x - 5, y - 5], [x + W + 1, y - 2, x + W + 4, y - 5], [x - 2, y + H + 1, x - 5, y + H + 4], [x + W + 1, y + H + 1, x + W + 4, y + H + 4]]) g.line(ax, ay, bx, by, "W");
  }
  if (stamp) inkStamp(g, x + W / 2, y + H * 0.45, { text: stamp.text, key: stamp.key ?? "R", scale: stamp.scale ?? 1, age: stamp.age ?? Infinity, seed, paper: "W" });
}

// ------------------------------------------------------ gates and posts

const CHECK = ["....11", "...11.", "11.11.", ".111..", "..1..."];

/** Rotated striped bar from pivot (px, py) at angle a (rad, 0 = right, -pi/2 = up). */
function stripedArm(g, px, py, a, len, keys, width = 3) {
  const dx = Math.cos(a);
  const dy = Math.sin(a);
  for (const [k, ext] of [["K", 1], [null, 0]]) {
    for (let s = 0; s <= len; s += 0.5) {
      for (let q = -width / 2 - ext; q <= width / 2 + ext - 0.5; q += 0.5) {
        const key = k ?? keys[Math.floor(s / 4) % keys.length];
        g.px(Math.floor(px + dx * s - dy * q), Math.floor(py + dy * s + dx * q), key);
      }
    }
  }
}

/**
 * A pass/fail checkpoint standing on (x, y), about 40x50: a label plate
 * (silkscreen), a signal lamp that is dark ("off"), green with a check
 * ("pass") or red with a bar ("fail"), pulsing a halo, and a hazard-striped
 * gate arm that lifts on pass (`lift` 0-1 overrides, for the animation).
 */
export function checkpoint(g, x, y, { label = "CHECK", state = "off", t = 0, lift = null, arm = 24 } = {}) {
  x = Math.round(x);
  y = Math.round(y);
  const up = lift ?? (state === "pass" ? 1 : 0);
  // Base and post.
  g.rect(x - 6, y - 3, 12, 3, "K");
  g.rect(x - 5, y - 2, 10, 1, "m");
  g.rect(x - 2, y - 36, 5, 34, "K");
  g.rect(x - 1, y - 36, 3, 34, "m");
  g.rect(x - 1, y - 36, 1, 34, "w");
  // Gate arm with a counterweight.
  const ang = -smooth(up) * (Math.PI / 2) * 0.72;
  g.rect(x - 6, y - 17, 5, 5, "K");
  g.rect(x - 5, y - 16, 3, 3, "a");
  stripedArm(g, x + 4, y - 15, ang, arm, ["Y", "K"]);
  g.rect(x + 1, y - 17, 5, 4, "K");
  g.px(x + 3, y - 16, "w");
  // Signal lamp.
  const lx = x - 6;
  const ly = y - 46;
  const lit = state === "pass" ? "G" : state === "fail" ? "R" : null;
  if (lit) {
    const pulse = 0.3 + 0.25 * (step(t, 4) % 2);
    g.opacity(pulse).ellipse(x + 0.5, ly + 6.5, 11, 11, lit === "G" ? "L" : "k");
  }
  g.rect(lx, ly, 13, 13, "K");
  g.rect(lx + 1, ly + 1, 11, 11, "a");
  g.ellipse(x + 0.5, ly + 6.5, 4.5, 4.5, "K");
  g.ellipse(x + 0.5, ly + 6.5, 4, 4, lit ?? "c");
  if (lit === "G") g.sprite(CHECK.map((r) => r.replace(/1/g, "W")), x - 2, ly + 4);
  else if (lit === "R") g.rect(x - 2, ly + 6, 6, 2, "W");
  else g.px(x - 1, ly + 4, "m");
  if (lit) g.px(x - 2, ly + 4, "W");
  // Label plate above.
  const tw = g.measure(label, { font: "silkscreen" }).w - 2;
  g.rect(x - Math.floor(tw / 2) - 3, ly - 11, tw + 7, 10, "K");
  g.rect(x - Math.floor(tw / 2) - 2, ly - 10, tw + 5, 1, "a");
  g.text(label, x - Math.floor(tw / 2) - 1, ly - 9 - SS.lead + 1, { font: "silkscreen", color: "W" });
}

/**
 * A border post standing on (x, y). scale "map": a 6x8 token (a hut with a
 * lamp and a barrier stub). scale 11 (street, or any px/m): a guard booth
 * with a roof lamp and a red-and-white barrier arm. "closed" drops the arm
 * and blinks the lamp R; "open" raises it. `drop` 0-1 overrides the arm.
 */
export function borderPost(g, x, y, { scale = 11, state = "closed", t = 0, drop = null, seed = 1 } = {}) {
  x = Math.round(x);
  y = Math.round(y);
  const closed = state === "closed";
  const d = drop ?? (closed ? 1 : 0);
  const blink = closed && (step(t, 2) + Math.floor(hash(seed) * 2)) % 2 === 0;
  if (scale === "map") {
    const hx = x - 3;
    g.rect(hx, y - 6, 4, 6, "K");
    g.rect(hx + 1, y - 5, 2, 4, "w");
    g.px(hx + 1, y - 4, "n");
    g.rect(hx - 1, y - 7, 6, 1, "K");
    g.px(hx + 1, y - 8, closed ? (blink ? "R" : "r") : "G");
    if (d > 0.5) {
      g.rect(hx + 4, y - 3, 5, 1, "W");
      g.px(hx + 6, y - 3, "T");
      g.rect(hx + 4, y - 2, 5, 1, "K");
    } else {
      g.rect(hx + 4, y - 8, 1, 6, "W");
      g.px(hx + 4, y - 6, "T");
    }
    return;
  }
  const k = scale / 11;
  const R = (v) => Math.max(1, Math.round(v * k));
  const bw = R(16);
  const bh = R(26);
  const bx = x - bw;
  // Booth.
  g.rect(bx - 1, y - bh, bw + 2, bh, "K");
  g.rect(bx, y - bh + 1, bw, bh - 1, "w");
  g.rect(bx, y - bh + 1, 1, bh - 1, "W");
  g.rect(bx + bw - 2, y - bh + 1, 1, bh - 1, "m");
  g.rect(bx + R(3), y - bh + R(6), bw - R(6), R(7), "K");
  g.rect(bx + R(3) + 1, y - bh + R(6) + 1, bw - R(6) - 2, R(7) - 2, "n");
  g.px(bx + R(3) + 1, y - bh + R(6) + 1, "h");
  g.rect(bx, y - R(9), bw, 1, "T");
  // Roof and lamp.
  g.rect(bx - R(3), y - bh - R(3), bw + R(6), R(3), "K");
  g.rect(bx - R(2), y - bh - R(3) + 1, bw + R(4), 1, "c");
  const lc = closed ? (blink ? "R" : "r") : "G";
  g.rect(x - Math.floor(bw / 2) - 1, y - bh - R(3) - 3, 3, 3, "K");
  g.px(x - Math.floor(bw / 2), y - bh - R(3) - 2, lc);
  if (closed && blink) g.opacity(0.4).ellipse(x - Math.floor(bw / 2) + 0.5, y - bh - R(3) - 1.5, 5, 4, "k");
  // Barrier post and arm.
  const px = x + R(4);
  g.rect(px - 1, y - R(11), 3, R(11), "K");
  g.rect(px, y - R(11), 1, R(11), "m");
  const ang = -(1 - smooth(d)) * (Math.PI / 2) * 0.92;
  stripedArm(g, px + 1, y - R(10), ang, R(40), ["W", "T"], 2);
  g.rect(px - 1, y - R(11) - 1, 4, 4, "K");
  g.px(px, y - R(11), "w");
}

// ------------------------------------------------------------------ flag

/**
 * A flag on a pole standing on (x, y): a plain `field` cloth (w x h) whose
 * columns ride a travelling sine on a 10 fps step (more swing toward the
 * fly end; slopes shade and catch light), hoisted `raise` 0-1 up a pole of
 * `pole` px. emblem(g, cx, cy, w, h) may draw a plain mark on the cloth.
 */
export function flag(g, x, y, { w = 30, h = 20, field = "C", emblem = null, pole = 60, t = 0, wind = 1, raise = 1, seed = 1, shade = null } = {}) {
  x = Math.round(x);
  y = Math.round(y);
  const sh = shade ?? shadeOf(field);
  const lt = lightOf(field);
  const top = y - pole;
  // Pole and finial.
  g.rect(x - 1, top, 3, pole, "K");
  g.rect(x, top, 1, pole, "w");
  g.ellipse(x + 0.5, top - 1, 2, 2, "K");
  g.px(x, top - 2, "W");
  g.rect(x - 3, y - 2, 7, 2, "K");
  // Halyard.
  g.line(x + 2, top + 2, x + 2, y - 8, "m");
  const fy = Math.round(top + 2 + (1 - clamp(raise, 0, 1)) * (pole - h - 8));
  const ph = step(t, 10) / 10;
  const off = (c) => Math.round(Math.sin(c * 0.32 - ph * 7 + seed) * 1.8 * wind * Math.min(1, (c + 2) / 10));
  const fx = x + 2;
  const droop = Math.round((1 - clamp(wind, 0, 1)) * h * 0.25);
  for (let c = 0; c < w; c++) {
    const o = off(c) + Math.round((droop * c) / w);
    const d = off(c + 1) - off(c);
    const key = d > 0 ? sh : d < 0 ? lt : field;
    g.rect(fx + c, fy + o, 1, h, key);
    g.px(fx + c, fy + o - 1, "K");
    g.px(fx + c, fy + o + h, "K");
  }
  const oe = off(w) + droop;
  g.rect(fx + w, fy + oe, 1, h, "K");
  if (emblem) {
    const mc = Math.floor(w / 2);
    const mo = off(mc) + Math.round((droop * mc) / w);
    emblem(g.clip(fx, fy + mo, w, h).translate(fx, fy + mo), w / 2, h / 2, w, h);
  }
}

// -------------------------------------------------------------- calendar

const MONTHS = ["JANUARY", "FEBRUARY", "MARCH", "APRIL", "MAY", "JUNE", "JULY", "AUGUST", "SEPTEMBER", "OCTOBER", "NOVEMBER", "DECEMBER"];
const monthName = (m) => (typeof m === "number" ? MONTHS[(m - 1 + 12) % 12] : String(m ?? "").toUpperCase());

function calendarPage(g, x, y, w, h, { month, day, year, grid, startDay, days, shade, header }) {
  const hh = Math.round(h * 0.27);
  g.rect(x, y, w, h, "K");
  g.rect(x + 1, y + 1, w - 2, h - 2, "W");
  g.rect(x + 1, y + h - 2, w - 2, 1, "w");
  g.rect(x + 1, y + 1, w - 2, hh, header);
  g.rect(x + 1, y + 1, w - 2, 1, lightOf(header));
  let name = monthName(month);
  if (g.measure(name, { font: "silkscreen" }).w - 2 > w - 4) name = name.slice(0, 3);
  g.text(name, x + w / 2 + 1, y + 1 + Math.round((hh - SS.cap) / 2) - SS.lead + 1, { font: "silkscreen", color: "W", align: "center" });
  const by = y + hh + 1;
  const bh = h - hh - 2;
  if (!grid && day != null) {
    if (shade) {
      const sg = g.clip(x + 1, by, w - 2, bh);
      for (let k = -bh; k < w; k += 4) sg.line(x + k, by + bh, x + k + bh, by, shade.key ?? "R");
    }
    const s = h >= 44 ? 3 : 2;
    const dw = g.measure(String(day), { font: "silkscreen", scale: s }).w - 2 * s;
    const ty = by + Math.round((bh - SS.cap * s - (year ? 8 : 0)) / 2);
    if (shade) g.rect(x + Math.round((w - dw) / 2) - 2, ty - 2, dw + 4, SS.cap * s + (year ? 12 : 4), "W");
    g.text(String(day), x + Math.round((w - dw) / 2) - s, ty - SS.lead * s, { font: "silkscreen", scale: s, color: "K" });
    if (year) g.text(String(year), x + w / 2 + 1, ty + SS.cap * s + 3 - SS.lead, { font: "silkscreen", color: "m", align: "center" });
    return;
  }
  // Month grid: 7 columns, Monday first.
  const cols = 7;
  const cw = Math.floor((w - 4) / cols);
  const rowsN = Math.ceil((startDay + days) / 7);
  const ch = Math.max(2, Math.floor((bh - 3) / rowsN));
  const gx = x + Math.floor((w - cw * cols) / 2) + 1;
  for (let dn = 1; dn <= days; dn++) {
    const idx = startDay + dn - 1;
    const cx = gx + (idx % 7) * cw;
    const cy = by + 2 + Math.floor(idx / 7) * ch;
    const inShade = shade && dn >= (shade.from ?? 1) && dn <= (shade.to ?? days);
    const key = inShade ? shade.key ?? "R" : idx % 7 >= 5 ? "m" : "w";
    g.rect(cx, cy, cw - 1, ch - 1, key);
    if (dn === day) {
      g.frame(cx - 1, cy - 1, cw + 1, ch + 1, "K");
      g.rect(cx, cy, cw - 1, ch - 1, "Y");
    }
  }
}

/**
 * A wall calendar, 40x48 by default, top-left at (x, y): spiral rings, a
 * header with the month (silkscreen; abbreviated when it would not fit),
 * and either a tear-off day (`day` big in silkscreen, `year` under it) or,
 * with grid: true, a month grid (`startDay` 0 = Monday, `days`) with `day`
 * marked. shade: { from, to, key = "R" } hatches a span (a whole page in
 * day mode). flip 0-1 curls the page up and over in three frames to show
 * `next` ({ month, day, year, shade }). With `back` ({ lines, title,
 * source, paper = "b", ink }), flip instead turns the whole calendar over
 * on its hanger in four drawings to a parchment back face (mtCalendarTurn).
 */
export function calendar(g, x, y, { month = 1, day = 1, year = null, flip = 0, next = null, shade = null, grid = false, startDay = 0, days = 31, t = 0, w = 40, h = 48, header = "T", back = null } = {}) {
  x = Math.round(x);
  y = Math.round(y);
  const base = { month, day, year, grid, startDay, days, shade, header };
  const f = clamp(flip, 0, 1);
  if (!back) g.rect(x + 2, y + 3, w, h, "a");
  if (back) mtCalendarTurn(g, x, y, w, h, f, back, (o) => calendarPage(o, 0, 0, w, h, base));
  else if (f <= 0) calendarPage(g, x, y, w, h, base);
  else {
    calendarPage(g, x, y, w, h, { ...base, ...(next || { month, day: null, year: null, shade: null }) });
    if (f < 1) {
      const fr = Math.min(2, Math.floor(f * 3));
      if (fr < 2) {
        // The page lifting from the bottom: shortened, with a roll.
        const keep = Math.round(h * (fr === 0 ? 0.62 : 0.3));
        g.clip(x, y, w, keep).translate(0, 0);
        calendarPage(g.clip(x, y, w, keep), x, y, w, h, base);
        g.rect(x - 1, y + keep - 2, w + 2, 5, "K");
        g.rect(x, y + keep - 1, w, 3, "w");
        g.rect(x, y + keep - 1, w, 1, "W");
      } else {
        // Flipped over the top: the page back, thin above the rings.
        g.rect(x, y - 7, w, 6, "K");
        g.rect(x + 1, y - 6, w - 2, 4, "w");
        g.rect(x + 1, y - 6, w - 2, 1, "W");
      }
    }
  }
  // Spiral binding.
  for (let rx = x + 4; rx < x + w - 3; rx += 5) {
    g.rect(rx, y - 2, 2, 4, "K");
    g.px(rx, y - 1, "w");
  }
}

// ---------------------------------------------------------------- bubble

/**
 * A speech bubble, top-left at (x, y), w x h, with a tail ("left" |
 * "right" | "down" | null) pointing out of its bottom edge. It grows from
 * the tail in steps of 0.25 (`grow` 0-1), bobs a pixel once full, and sets
 * `text` (pixelify, wrapped and centred) when fully grown.
 */
export function bubble(g, x, y, { w = 70, h = 26, tail = "left", text = null, grow = 1, t = 0, key = "W", ink = "K", font = "pixelify" } = {}) {
  const s = Math.ceil(clamp(grow, 0, 1) * 4) / 4;
  if (s <= 0) return;
  x = Math.round(x);
  y = Math.round(y);
  const bw = Math.max(8, Math.round(w * s));
  const bh = Math.max(6, Math.round(h * s));
  const bob = s === 1 && step(t, 2) % 2 === 1 ? -1 : 0;
  // Anchor at the tail's corner of the full bubble.
  const ax = tail === "right" ? x + w : tail === "down" ? x + w / 2 : x;
  const bx = Math.round(tail === "right" ? ax - bw : tail === "down" ? ax - bw / 2 : ax);
  const by = y + h - bh + bob;
  const tl = Math.max(3, Math.round(6 * s));
  let tri = null;
  if (tail === "left") tri = [[bx + 4, by + bh - 1], [bx + 4 + tl + 2, by + bh - 1], [bx + 1, by + bh + tl]];
  else if (tail === "right") tri = [[bx + bw - 5 - tl - 2, by + bh - 1], [bx + bw - 5, by + bh - 1], [bx + bw - 2, by + bh + tl]];
  else if (tail === "down") tri = [[bx + bw / 2 - tl / 2 - 1, by + bh - 1], [bx + bw / 2 + tl / 2 + 1, by + bh - 1], [bx + bw / 2, by + bh + tl]];
  if (tri) {
    const grown = tri.map(([px, py], i) => [px + (i === 0 ? -1 : i === 1 ? 1 : 0), py + (i === 2 ? 1 : 0)]);
    g.poly(grown, ink);
  }
  // Rounded body.
  g.rect(bx + 2, by, bw - 4, bh, ink);
  g.rect(bx + 1, by + 1, bw - 2, bh - 2, ink);
  g.rect(bx, by + 2, bw, bh - 4, ink);
  g.rect(bx + 2, by + 1, bw - 4, bh - 2, key);
  g.rect(bx + 1, by + 2, bw - 2, bh - 4, key);
  g.rect(bx + 2, by + bh - 2, bw - 4, 1, shadeOf(key));
  if (tri) {
    g.poly([[tri[0][0] + 1, tri[0][1] - 1], [tri[1][0] - 1, tri[1][1] - 1], [tri[2][0], tri[2][1] - 1]], key);
  }
  if (text && s === 1) {
    const L = wrapText(g, text, bw - 6, { font });
    const f = g.measure("Ag", { font });
    const lh = font === "silkscreen" ? 8 : 11;
    const blockH = (L.length - 1) * lh + (font === "silkscreen" ? SS.cap : 8);
    let ty = by + Math.round((bh - blockH) / 2) - (font === "silkscreen" ? SS.lead : 1);
    void f;
    for (const ln of L) {
      g.text(ln, bx + bw / 2 + (font === "silkscreen" ? 1 : 0), ty, { font, color: ink, align: "center" });
      ty += lh;
    }
  }
}

// ------------------------------------------------------ gavel and door

/**
 * A judge's gavel coming down on its sound block, the block's bottom-centre
 * at (x, y): anticipation (lift higher), a fast strike at `strike` s, a
 * bounce and settle, impact ticks and a dust puff. Stepped at 12 fps. A
 * hand in a dark sleeve holds the handle (hand: false for the gavel only).
 * len: handle length in px (28 for a medium insert).
 */
export function gavel(g, x, y, { t = 0, strike = 0.6, len = 28, hand = true, skin = "2", sleeve = "K", seed = 1 } = {}) {
  x = Math.round(x);
  y = Math.round(y);
  const a = Math.floor((t - strike) * 12) / 12;
  // Angle of the gavel (deg, head up positive).
  let th;
  if (a < -0.5) th = 30 + Math.sin(t * 2) * 2;
  else if (a < -0.17) th = lerp(30, 58, smooth((a + 0.5) / 0.33));
  else if (a < 0) th = lerp(58, 0, (a + 0.17) / 0.17);
  else if (a < 0.09) th = 0;
  else if (a < 0.25) th = lerp(0, 12, Math.sin(((a - 0.09) / 0.16) * Math.PI)) + lerp(0, 6, (a - 0.09) / 0.16);
  else th = 6;
  // Block.
  g.rect(x - 12, y - 5, 24, 5, "K");
  g.rect(x - 11, y - 4, 22, 3, "D");
  g.rect(x - 11, y - 4, 22, 1, "y");
  g.rect(x - 11, y - 2, 22, 1, "d");
  // Gavel: pivot (hand) at the right.
  const P = [x + len, y - 11];
  const r = (th * Math.PI) / 180;
  const C = [P[0] - Math.cos(r) * len, P[1] - Math.sin(r) * len];
  const d = [Math.cos(r), Math.sin(r)];
  const nrm = [-d[1], d[0]];
  const quad = (c, ha, hb) => [
    [c[0] - d[0] * ha - nrm[0] * hb, c[1] - d[1] * ha - nrm[1] * hb],
    [c[0] + d[0] * ha - nrm[0] * hb, c[1] + d[1] * ha - nrm[1] * hb],
    [c[0] + d[0] * ha + nrm[0] * hb, c[1] + d[1] * ha + nrm[1] * hb],
    [c[0] - d[0] * ha + nrm[0] * hb, c[1] - d[1] * ha + nrm[1] * hb],
  ];
  // Handle.
  const mid = [(C[0] + P[0]) / 2, (C[1] + P[1]) / 2];
  g.poly(quad(mid, len / 2 + 1, 2.5), "K");
  g.poly(quad(mid, len / 2, 1.2), "D");
  // Head.
  g.poly(quad(C, 4.5, 7.5), "K");
  g.poly(quad(C, 3.5, 6.5), "D");
  g.poly(quad([C[0] - nrm[0] * 4.5, C[1] - nrm[1] * 4.5], 3.5, 0.9), "d");
  g.poly(quad([C[0] + nrm[0] * 4.5, C[1] + nrm[1] * 4.5], 3.5, 0.9), "d");
  g.poly(quad([C[0] - d[0] * 2, C[1] - d[1] * 2], 1, 6), "y");
  // Hand and sleeve.
  if (hand) {
    g.rect(P[0] + 3, P[1] - 5, 30, 11, "K");
    g.rect(P[0] + 4, P[1] - 4, 29, 9, sleeve === "K" ? "a" : sleeve);
    g.rect(P[0] + 4, P[1] - 4, 29, 1, sleeve === "K" ? "c" : lightOf(sleeve));
    g.ellipse(P[0] + 1, P[1] + 0.5, 5.5, 5, "K");
    g.ellipse(P[0] + 1, P[1] + 0.5, 4.5, 4, skin);
    g.rect(P[0] - 3, P[1] - 1, 1, 2, shadeOf(skin) === "a" ? "3" : "3");
    g.px(P[0] - 1, P[1] - 3, "1");
    g.rect(P[0] - 2, P[1] + 2, 5, 1, "3");
  }
  // Impact: ticks on the strike frame, then a dust puff.
  if (a >= 0 && a < 0.09) {
    for (const [ax, ay, bx, by] of [[x - 12, y - 10, x - 16, y - 13], [x + 10, y - 10, x + 14, y - 13], [x - 2, y - 22, x - 2, y - 25]]) g.line(ax, ay, bx, by, "W");
  }
  if (a >= 0 && a < 0.7) {
    const u = a / 0.7;
    const gg = g.opacity(1 - u);
    for (let i = 0; i < 8; i++) {
      const side = i % 2 ? 1 : -1;
      const sp = 6 + hash(seed, i) * 10;
      const px = x + side * (6 + u * sp);
      const py = y - 5 - u * (4 + hash(seed, i, 1) * 6) + u * u * 4;
      gg.rect(Math.round(px), Math.round(py), i < 4 ? 2 : 1, 1, "w");
    }
  }
}

/**
 * An office door standing on (x, y), w x h (default 40x80, a medium-close
 * scale): casing, a wood slab with panels, a frosted glass light with the
 * `label` lettered on it (pixelify, wrapped), a knob and a kick plate.
 * The door widens to fit the longest word of its label. stamp: { text, key
 * = "R", age, scale = 2, fill = "W" } thumps across the door (it may overhang the
 * casing).
 */
export function door(g, x, y, { w = 40, h = 80, label = null, stamp = null, t = 0, seed = 1, wood = "D", glass = "h" } = {}) {
  x = Math.round(x);
  y = Math.round(y);
  if (label) w = Math.max(w, ...String(label).split(/\s+/).map((s) => g.measure(s, { font: "pixelify" }).w + 12));
  const x0 = x - Math.floor(w / 2);
  const top = y - h;
  // Casing.
  g.rect(x0 - 4, top - 4, w + 8, h + 4, "K");
  g.rect(x0 - 3, top - 3, w + 6, h + 3, "m");
  g.rect(x0 - 3, top - 3, w + 6, 1, "w");
  g.rect(x0 - 1, top - 1, w + 2, h + 1, "K");
  // Slab.
  g.rect(x0, top, w, h, wood);
  g.rect(x0, top, 1, h, lightOf(wood));
  g.rect(x0 + w - 2, top, 2, h, shadeOf(wood));
  // Lower panels.
  const py = top + Math.round(h * 0.55);
  for (const [px, pw] of [[x0 + 4, Math.floor(w / 2) - 6], [x0 + Math.floor(w / 2) + 2, Math.floor(w / 2) - 6]]) {
    g.frame(px, py, pw, h - (py - top) - 12, shadeOf(wood));
    g.rect(px + 1, py + 1, pw - 2, 1, lightOf(wood));
  }
  g.rect(x0 + 2, y - 7, w - 4, 5, "m");
  g.rect(x0 + 2, y - 7, w - 4, 1, "w");
  // Frosted glass with the lettering.
  const gx = x0 + 4;
  const gy = top + 5;
  const gw = w - 8;
  const gh = Math.round(h * 0.38);
  g.rect(gx - 1, gy - 1, gw + 2, gh + 2, "K");
  g.rect(gx, gy, gw, gh, glass);
  g.rect(gx, gy, gw, 2, "W");
  g.rect(gx + gw - 1, gy, 1, gh, shadeOf(glass));
  if (label) {
    const L = wrapText(g, label, gw - 2);
    let ly = gy + Math.round((gh - L.length * 10) / 2) - 1;
    for (const ln of L) {
      g.text(ln, gx + gw / 2, ly, { font: "pixelify", color: "K", align: "center" });
      ly += 10;
    }
  }
  // Knob.
  g.rect(x0 + w - 8, py - 6, 4, 4, "K");
  g.rect(x0 + w - 7, py - 5, 2, 2, "Y");
  g.px(x0 + w - 7, py - 5, "l");
  // Light under the door and a floor shadow.
  g.rect(x0 - 4, y, w + 8, 1, "a");
  if (stamp) inkStamp(g, x, top + Math.round(h * 0.5), { text: stamp.text ?? "STAMP", key: stamp.key ?? "R", scale: stamp.scale ?? 2, age: stamp.age ?? Infinity, seed, fill: stamp.fill ?? "W", paper: stamp.fill ?? "W" });
}

// ------------------------------------------------------------- crash sled

/**
 * A crash-test sled run, about 60x30, its rail's bottom-left at (x, y): a
 * sled on a rail, a concrete barrier with hazard stripes and a turning
 * warning beacon at the right end. hit 0-1 slides the sled to the barrier;
 * `impact` (s since it hit) shakes the barrier, throws the seat load forward
 * and kicks up dust. dummy(g, hipX, seatY, { t, lurch }) draws the rider
 * (a plain test dummy by default). result: { text, key = "R", age } flips a
 * card in above the barrier (back, edge, face on a 12 fps step).
 */
export function crashSled(g, x, y, { t = 0, hit = 0, impact = null, result = null, seed = 1, len = 60, dummy = null, flash = null } = {}) {
  x = Math.round(x);
  y = Math.round(y);
  const bxp = x + len - 7;
  const shake = impact != null && impact < 0.12 ? (step(impact, 30) % 2 ? 1 : -1) : 0;
  // Rail.
  g.rect(x, y - 2, len - 6, 2, "K");
  g.rect(x, y - 2, len - 6, 1, "m");
  for (let tx = x + 2; tx < bxp; tx += 5) g.px(tx, y - 1, "c");
  // Sled.
  const sl = 22;
  const sx = Math.round(x + 1 + clamp(hit, 0, 1) * (bxp - sl - 1 - x));
  g.rect(sx, y - 6, sl, 4, "K");
  g.rect(sx + 1, y - 5, sl - 2, 2, "m");
  g.rect(sx + 1, y - 5, sl - 2, 1, "w");
  g.rect(sx + 2, y - 2, 3, 2, "K");
  g.rect(sx + sl - 5, y - 2, 3, 2, "K");
  // Seat.
  g.rect(sx + 3, y - 18, 3, 13, "K");
  g.rect(sx + 4, y - 17, 1, 11, "q");
  g.rect(sx + 3, y - 9, 12, 3, "K");
  g.rect(sx + 4, y - 8, 10, 1, "q");
  // Rider.
  const lurch = impact == null ? 0 : impact < 0.1 ? 3 : impact < 0.25 ? 1 : 0;
  if (dummy) dummy(g, sx + 6, y - 9, { t, lurch });
  else {
    const hx = sx + 6 + lurch;
    const fl = flash && step(t, 4) % 2 === 0 ? flash : "Y";
    g.rect(hx - 1, y - 18, 6, 9, "K");
    g.rect(hx, y - 17, 4, 7, fl);
    g.ellipse(hx + 2.5 + lurch * 0.4, y - 21.5, 3, 3, "K");
    g.ellipse(hx + 2.5 + lurch * 0.4, y - 21.5, 2, 2, fl);
    g.px(hx + 2 + Math.round(lurch * 0.4), y - 22, "K");
    g.px(hx + 3 + Math.round(lurch * 0.4), y - 21, "K");
    g.rect(hx + 3, y - 10, 7, 3, "K");
    g.rect(hx + 4, y - 9, 5, 1, fl);
    g.rect(hx + 9, y - 10, 2, 7, "K");
    g.rect(hx + 3, y - 15, 6, 2, "K");
    g.px(hx + 1, y - 14, "K");
  }
  // Barrier.
  const bx = bxp + shake;
  g.rect(bx, y - 18, 8, 18, "K");
  g.rect(bx + 1, y - 17, 6, 17, "c");
  g.rect(bx + 1, y - 17, 6, 1, "w");
  // Hazard bands on the face.
  for (let r = 0; r < 12; r++) for (let c = 0; c < 6; c++) g.px(bx + 1 + c, y - 13 + r, ((c + r) >> 1) & 1 ? "Y" : "K");
  // Beacon.
  const bk = cycle(t, 4, 8);
  g.rect(bx + 2, y - 21, 4, 3, "K");
  g.rect(bx + 3, y - 20, 2, 2, "Y");
  g.px(bx + 2 + [1, 2, 3, 2][bk], y - 21, "l");
  if (bk % 2 === 0) g.opacity(0.35).ellipse(bx + 4, y - 20, 6, 3, "Y");
  // Impact dust and chips.
  if (impact != null && impact < 0.6) {
    const u = impact / 0.6;
    const gg = g.opacity(1 - u);
    for (let i = 0; i < 7; i++) {
      const px = bxp - 2 - u * (4 + hash(seed, i) * 12);
      const py = y - 6 - hash(seed, i, 2) * 10 - u * 6 + u * u * 8;
      gg.px(Math.round(px), Math.round(py), i % 3 ? "w" : "W");
    }
  }
  // Result card.
  if (result && (result.age ?? Infinity) >= 0) {
    const age = result.age ?? Infinity;
    const fr = Math.floor(age * 12);
    const text = result.text ?? "";
    const tw = g.measure(text, { font: "silkscreen" }).w - 2;
    const cw = Math.max(26, tw + 8);
    const chh = 11;
    const cx = Math.round(sx + sl / 2 + 6);
    const cy = y - 38;
    const scaleW = [1, 0.5, 0.12, 0.5][Math.min(3, fr)] ?? 1;
    const face = fr >= 3;
    const ww = Math.max(2, Math.round(cw * (fr >= 4 ? 1 : scaleW)));
    const key = result.key ?? "R";
    g.rect(cx - Math.floor(ww / 2) - 1, cy - 1, ww + 2, chh + 2, "K");
    g.rect(cx - Math.floor(ww / 2), cy, ww, chh, face ? key : "a");
    g.rect(cx - Math.floor(ww / 2), cy, ww, 1, face ? lightOf(key) : "c");
    if (face && fr >= 4) g.text(text, cx + 1, cy + 3 - SS.lead, { font: "silkscreen", color: "W", align: "center" });
    else if (!face && ww > 6) g.text("?", cx + 1, cy + 3 - SS.lead, { font: "silkscreen", color: "m", align: "center" });
  }
}

// ---------------------------------------------------------------- catalogue

// Demo backdrops so each cell reads in context.
const wallBg = (g, w, h, key = "u") => g.rect(0, 0, w, h, key);
const skyBg = (g, w, h, ground) => {
  g.rect(0, 0, w, h, "N");
  g.rect(0, Math.round(h * 0.35), w, h, "B");
  g.rect(0, Math.round(h * 0.65), w, h, "n");
  if (ground != null) {
    g.rect(0, ground, w, h - ground, "c");
    g.rect(0, ground, w, 1, "w");
  }
};
const tableBg = (g, w, h) => {
  g.rect(0, 0, w, h, "d");
  for (let yy = 3; yy < h; yy += 7) g.rect(0, yy, w, 1, "D");
};

export const meta = [
  { name: "props.dealership", tags: ["props", "dealership", "showroom", "street", "sign", "1980s"], params: { w: "px", h: "px", t: "s", seed: "int", sign: "{ lines, price }", pennants: "[keys]", balloons: "n", lit: "bool", interior: "bool", pole: "right|left|null", poleH: "px", fascia: "key", priceScale: "int" },
    demo: { w: 420, h: 140, draw: (g, t) => (skyBg(g, 420, 140, 132), dealership(g, 190, 134, { t, w: 220, sign: { lines: ["NEW CARS", "SALE"], price: "$3,990" }, interior: true })) } },
  { name: "props.pennantString", tags: ["props", "pennant", "flags", "lot", "fx"], params: { t: "s", seed: "int", colors: "[keys]", sag: "px", spacing: "px" },
    demo: { w: 120, h: 30, draw: (g, t) => (skyBg(g, 120, 30), pennantString(g, 4, 4, 116, 6, { t })) } },
  { name: "props.balloon", tags: ["props", "balloon", "lot"], params: { t: "s", seed: "int", key: "key", tie: "[x, y]" },
    demo: { w: 40, h: 44, draw: (g, t) => (skyBg(g, 40, 44), balloon(g, 13, 12, { t, key: "k", tie: [20, 42] }), balloon(g, 26, 16, { t, seed: 2, key: "Y", tie: [20, 42] })) } },
  { name: "props.showroom", tags: ["props", "interior", "showroom", "backdrop"], params: { w: "px", h: "px", t: "s", floor: "key", reflect: "bool", posters: "[{ at, w, h, title, key, draw }]", desk: "bool", fan: "bool", camX: "px", lit: "bool" },
    demo: { w: 240, h: 120, draw: (g, t) => showroom(g, 0, 0, 240, 120, { t, camX: t * 20, posters: [{ at: 0.12, title: "NEW" }] }) } },
  { name: "props.priceStair", tags: ["props", "diagram", "price", "staircase", "showroom"], params: { floors: "[{ label, price, tag, hero, cars }]", step: "px", tread: "px", movers: "[{ s, len, key, kind, draw }]", t: "s" },
    demo: { w: 340, h: 210, draw: (g, t) => (skyBg(g, 340, 210), priceStair(g, 170, 206, { t, movers: [{ s: (t * 0.8) % 1, key: "H" }] })) } },
  { name: "props.tv", tags: ["props", "tv", "screen", "1980s", "interior", "light"], params: { w: "px", h: "px", t: "s", screen: "(g, w, h, t)", glow: "bool", era: "1980s|modern", on: "bool", show: "tvShow opts" },
    demo: { w: 120, h: 80, draw: (g, t) => (wallBg(g, 120, 80, "a"), g.rect(0, 64, 120, 16, "d"), tv(g, 28, 18, { t })) } },
  { name: "props.tvShow", tags: ["props", "tv", "screen"], params: { caption: "string", laugh: "0-1", backdrop: "key" },
    demo: { w: 64, h: 44, draw: (g, t) => tvShow(g, 64, 44, t, { caption: "LATE SHOW" }) } },
  { name: "props.page", tags: ["props", "paper", "newspaper", "magazine", "letter", "text"], params: { kind: "newspaper|magazine|letter|spec|typed|quote", w: "px", h: "px", headline: "string", lines: "[string | [label, value]]", greek: "0-1", stamp: "{ text, key, age, scale, at }", highlight: "{ line, key, sweep }", curl: "0-1", land: "0-1", masthead: "string", source: "string", photo: "(g, w, h, t)" },
    demo: { w: 140, h: 176, draw: (g, t) => (tableBg(g, 140, 176), page(g, 8, 6, { t, headline: "SMALL CAR, BIG JOKE", lines: ["Late-night hosts", "trade punchlines."], highlight: { line: 0, sweep: Math.min(1, t) } })) } },
  { name: "props.fax", tags: ["props", "fax", "office", "paper", "1980s"], params: { t: "s", printed: "px | null", start: "s", speed: "px/s", text: "[string]", scale: "px/m", drop: "px", dir: "1|-1", path: "[[x, y]]", paperW: "px" },
    demo: { w: 120, h: 70, draw: (g, t) => (wallBg(g, 120, 70), g.rect(0, 64, 120, 6, "c"), desk(g, 40, 64, { w: 60, items: [], chair: false }), fax(g, 40, 47, { t: t + 3, drop: 17, text: ["ORDER", "MORE"] })) } },
  { name: "props.desk", tags: ["props", "office", "desk", "interior"], params: { w: "px", items: "[phone|photo|lamp|papers|typewriter|mug|nameplate]", t: "s", scale: "px/m", chair: "bool", photo: "(g, w, h, t)", name: "string" },
    demo: { w: 120, h: 60, draw: (g, t) => (wallBg(g, 120, 60), g.rect(0, 54, 120, 6, "c"), desk(g, 60, 54, { t, w: 96, items: ["phone", "photo", "papers", "lamp"] })) } },
  { name: "props.signCard", tags: ["props", "sign", "paper", "handwritten", "text"], params: { lines: "[string]", hand: "bool", tape: "bool", w: "px", h: "px", seed: "int", t: "s", paper: "key", ink: "key" },
    demo: { w: 90, h: 40, draw: (g, t) => (g.rect(0, 0, 90, 40, "H"), signCard(g, 10, 8, { t, lines: ["The last one"] })) } },
  { name: "props.clipboard", tags: ["props", "paper", "list", "office"], params: { rows: "n", grow: "0-1", curl: "0-1", t: "s", w: "px", h: "px", title: "string", tick: "n" },
    demo: { w: 48, h: 56, draw: (g, t) => (tableBg(g, 48, 56), clipboard(g, 9, 12, { t, grow: Math.min(1, 0.3 + t * 0.7) })) } },
  { name: "props.priceSticker", tags: ["props", "price", "sticker", "paper", "text"], params: { price: "string", lines: "[string]", w: "px", h: "px", peel: "0-1", stamp: "{ text, key, age }", stretch: "x", key: "key", age: "s", title: "string" },
    demo: { w: 60, h: 48, draw: (g, t) => (g.rect(0, 0, 60, 48, "n"), priceSticker(g, 8, 6, { price: "$3,990", peel: Math.max(0, t - 0.5) * 0.6 })) } },
  { name: "props.checkpoint", tags: ["props", "gate", "check", "pass", "fail", "diagram"], params: { label: "string", state: "off|pass|fail", t: "s", lift: "0-1", arm: "px" },
    demo: { w: 150, h: 60, draw: (g, t) => (skyBg(g, 150, 60, 56), checkpoint(g, 22, 56, { t, label: "SAFETY", state: "pass" }), checkpoint(g, 72, 56, { t, label: "TEST", state: "fail" }), checkpoint(g, 122, 56, { t, label: "OFF" })) } },
  { name: "props.borderPost", tags: ["props", "border", "gate", "map", "street"], params: { scale: "11 | px/m | 'map'", state: "open|closed", t: "s", drop: "0-1" },
    demo: { w: 130, h: 50, draw: (g, t) => (skyBg(g, 130, 50, 46), borderPost(g, 30, 46, { t }), borderPost(g, 84, 46, { t, state: "open" }), borderPost(g, 112, 30, { t, scale: "map" }), borderPost(g, 112, 44, { t, scale: "map", state: "open" })) } },
  { name: "props.flag", tags: ["props", "flag", "wind", "pole"], params: { w: "px", h: "px", field: "key", emblem: "(g, cx, cy, w, h)", pole: "px", t: "s", wind: "0-1", raise: "0-1" },
    demo: { w: 70, h: 72, draw: (g, t) => (skyBg(g, 70, 72), flag(g, 14, 70, { t, field: "h" }), flag(g, 52, 70, { t, field: "P", w: 14, h: 10, pole: 40, raise: Math.min(1, t) })) } },
  { name: "props.calendar", tags: ["props", "calendar", "date", "paper", "time"], params: { month: "1-12 | name", day: "int", year: "int", flip: "0-1", next: "{ month, day, year }", shade: "{ from, to, key }", grid: "bool", startDay: "0-6", days: "n", w: "px", h: "px", header: "key", back: "{ lines, title, source, paper, ink } (flip turns it over)" },
    demo: { w: 110, h: 64, draw: (g, t) => (wallBg(g, 110, 64), calendar(g, 6, 10, { month: 4, day: 6, year: 1992, flip: (t % 1.2) / 1.2, next: { month: 5, day: 30, year: 1992 } }), calendar(g, 60, 10, { month: 5, day: 30, grid: true, startDay: 4, shade: { from: 30, to: 31 } })) } },
  { name: "props.bubble", tags: ["props", "speech", "bubble", "text", "joke"], params: { w: "px", h: "px", tail: "left|right|down|null", text: "string", grow: "0-1", t: "s", key: "key", font: "pixelify|silkscreen" },
    demo: { w: 100, h: 44, draw: (g, t) => (wallBg(g, 100, 44, "B"), bubble(g, 8, 4, { t, w: 84, h: 28, text: "What's on the radio?", grow: Math.min(1, t * 2 + 0.25) })) } },
  { name: "props.gavel", tags: ["props", "court", "gavel", "hand"], params: { t: "s", strike: "s", len: "px", hand: "bool", skin: "1-4", sleeve: "key" },
    demo: { w: 110, h: 60, draw: (g, t) => (wallBg(g, 110, 60, "d"), gavel(g, 30, 54, { t: t * 0.6 + 0.3, strike: 0.6 })) } },
  { name: "props.door", tags: ["props", "office", "door", "stamp"], params: { w: "px", h: "px", label: "string", stamp: "{ text, key, age, scale }", wood: "key", glass: "key" },
    demo: { w: 110, h: 100, draw: (g, t) => (wallBg(g, 110, 100, "v"), door(g, 55, 94, { label: "Imports Inc.", stamp: t > 0.4 ? { text: "CLOSED", age: t - 0.4 } : null })) } },
  { name: "props.crashSled", tags: ["props", "crash", "test", "lab", "diagram"], params: { t: "s", hit: "0-1", impact: "s since hit", result: "{ text, key, age }", len: "px", dummy: "(g, hipX, seatY, { t, lurch })", flash: "key" },
    demo: { w: 80, h: 56, draw: (g, t) => (wallBg(g, 80, 56, "h"), crashSled(g, 8, 52, { t, hit: Math.min(1, t * 1.5), impact: t >= 2 / 3 ? t - 2 / 3 : null, result: t >= 0.8 ? { text: "POOR", age: t - 0.8 } : null })) } },
];

// ---------------------------------------------------------------------------
// Yugo kit pass: signpost, briefcase, coin tray, radio, chalkboard.

/** Render `draw(surface)` into a w x h offscreen buffer in g's palette (0 = clear). */
function offscreen(g, w, h, draw) {
  const fb = new Framebuffer(Math.max(1, Math.ceil(w)), Math.max(1, Math.ceil(h)));
  draw(new Surface(fb, g.palette));
  return fb;
}

/**
 * Blit `fb` with its pixel (px, py) landing on (ax, ay), rotated by `ang`
 * (radians, clockwise on screen) and scaled `sx` horizontally (negative
 * mirrors). Inverse-mapped, nearest neighbour, so no holes; `pick(x, y)`
 * (source coords) can veto pixels (a broken half).
 */
function blitT(g, fb, px, py, ax, ay, { ang = 0, sx = 1, pick = null } = {}) {
  const c = Math.cos(ang);
  const s = Math.sin(ang);
  const corners = [[0, 0], [fb.w, 0], [0, fb.h], [fb.w, fb.h]].map(([u, v]) => {
    const dx = (u - px) * sx;
    const dy = v - py;
    return [ax + dx * c - dy * s, ay + dx * s + dy * c];
  });
  const x0 = Math.floor(Math.min(...corners.map((p) => p[0]))) - 1;
  const x1 = Math.ceil(Math.max(...corners.map((p) => p[0]))) + 1;
  const y0 = Math.floor(Math.min(...corners.map((p) => p[1]))) - 1;
  const y1 = Math.ceil(Math.max(...corners.map((p) => p[1]))) + 1;
  const isx = Math.abs(sx) < 1e-3 ? 0 : 1 / sx;
  if (!isx) return;
  for (let Y = y0; Y <= y1; Y++) {
    for (let X = x0; X <= x1; X++) {
      const dx = X + 0.5 - ax;
      const dy = Y + 0.5 - ay;
      const u = (dx * c + dy * s) * isx + px;
      const v = -dx * s + dy * c + py;
      const sxp = Math.floor(u);
      const syp = Math.floor(v);
      if (sxp < 0 || syp < 0 || sxp >= fb.w || syp >= fb.h) continue;
      if (pick && !pick(sxp, syp)) continue;
      const col = fb.get(sxp, syp);
      if (col) g.px(X, Y, col);
    }
  }
}

// Silkscreen visible width of a string at a scale.
const ssW = (str, scale = 1) => measureText(str, { font: "silkscreen", scale }).w - 2 * scale;

/** Signpost arm geometry for a text at text scale ts. */
function armSize(text, k, ts) {
  const hb = Math.max(9, Math.round(9 * k));
  const tip = Math.round(hb / 2) + 1;
  const pad = Math.round(4 * k);
  const tw = text ? ssW(text, ts) : Math.round(30 * k);
  return { hb, tip, pad, Lb: tw + pad * 2 + tip + 2, tw };
}

// One arm board drawn canonical (top-left 0, 0): tip on the right for
// dir 1, on the left for dir -1; text unmirrored. `bare` hides the text
// (the back of the board).
function drawArm(s, { text, dir, paint, ink, wood, seed, glint, k, ts, bare, weather }) {
  const { hb, tip, pad, Lb } = armSize(text, k, ts);
  const body = Lb - tip;
  const left = dir > 0 ? 0 : tip;
  const shape = (x, y) => {
    if (y < 0 || y >= hb) return false;
    const xx = dir > 0 ? x : Lb - 1 - x;
    if (xx < 0 || xx >= Lb) return false;
    if (xx < body) return true;
    const d = xx - body; // into the tip
    const half = (hb - 1) / 2;
    return Math.abs(y - half) <= half * (1 - d / tip) + 0.25;
  };
  const face = bare ? wood : paint;
  const faceS = bare ? shadeOf(wood) : shadeOf(paint);
  for (let y = -1; y <= hb; y++) {
    for (let x = -1; x <= Lb; x++) {
      if (shape(x, y)) continue;
      if (shape(x - 1, y) || shape(x + 1, y) || shape(x, y - 1) || shape(x, y + 1)) s.px(x + 1, y + 1, "K");
    }
  }
  for (let y = 0; y < hb; y++) {
    for (let x = 0; x < Lb; x++) {
      if (!shape(x, y)) continue;
      let key = face;
      if (!shape(x, y + 1)) key = faceS;
      else if (!shape(x, y - 1)) key = bare ? lightOf(wood) : face;
      const hv = hash(seed, x, y, 31);
      if (key === face && hv < weather * 0.08) key = faceS;
      if (!bare && key === face && hash(seed, x >> 2, y >> 1, 32) < weather * 0.05) key = wood; // a chip of bare wood
      if (bare && hv < 0.2) key = shadeOf(wood); // grain
      if (glint != null && !bare) {
        const gx = glint * (Lb + 16) - 8 - y;
        if (Math.abs(x - gx) < 2.2 && key === face) key = "l";
      }
      s.px(x + 1, y + 1, key);
    }
  }
  // nails at the post end
  const nx = dir > 0 ? 2 : Lb - 1;
  s.px(nx + 1, 3, "m");
  s.px(nx + 1, hb - 2, "m");
  if (text && !bare) {
    const tx = left + pad + 1 + (dir > 0 ? 0 : 1);
    const ty = Math.round((hb - 5 * ts) / 2) - 3 * ts + 1;
    s.text(text, tx + 1, ty + 1, { font: "silkscreen", color: ink, scale: ts });
  }
  return { Lb: Lb + 2, hb: hb + 2 };
}

/**
 * A wooden signpost standing on (x, y) (the post's foot), street scale 11
 * px/m (`scale` 22 doubles it; text scale follows). `arms`: [{ text, dir: 1
 * east | -1 west, at (px below the post top), paint = "W", ink = "K", glint
 * (0-1: a sun catch sweeps the paint), snap (s since it cracked, or null),
 * breakAt = 0.5, dropAt = 1.4 (s), swing (0-1, or null), from (text on the
 * old face, null = the bare back) }].
 *   snap:  the arm cracks at breakAt with a shake and splinters; the outer
 *          half swings down on its last nail (pendulum, overshoot), hangs,
 *          then drops into the dust at dropAt (a puff) and lies there.
 *   swing: the arm turns round the post: from pointing -dir (showing its
 *          back or `from`) through edge-on to pointing dir (its front).
 * Wood `wood`, paint weathered (`weather` 0-1). Returns the arm boxes
 * [{ x, y, w, h }] (intact pose), for labels and camera framing.
 */
export function signpost(g, x, y, { arms = [{ text: "EAST", dir: 1 }], t = 0, seed = 1, scale = 11, height = null, wood = "D", paint = "W", ink = "K", weather = 1 } = {}) {
  const k = scale / 11;
  const ts = Math.max(1, Math.round(k));
  x = Math.round(x);
  y = Math.round(y);
  const pw = Math.max(3, Math.round(3 * k));
  const ph = height ?? Math.round(32 * k);
  const top = y - ph;
  const px0 = x - Math.floor(pw / 2);
  // post: ink, wood with a lit left edge, a shaded right edge and grain; a pointed cap
  g.rect(px0 - 1, top, pw + 2, ph, "K");
  g.rect(px0 - 1 + 1, top - 1, pw, 1, "K");
  g.rect(px0, top, pw, ph, wood);
  g.rect(px0, top, 1, ph, lightOf(wood));
  g.rect(px0 + pw - 1, top, 1, ph, shadeOf(wood));
  for (let yy = top + 2; yy < y - 1; yy += 3) if (hash(seed, yy, 7) < 0.5) g.px(px0 + 1 + (yy % 2), yy, shadeOf(wood));
  g.px(px0 + Math.floor(pw / 2), top - 2, "K");
  g.rect(px0 - 1, y - 1, pw + 2, 1, shadeOf(wood));
  const boxes = [];
  let stack = Math.round(2 * k);
  arms.forEach((a, i) => {
    const dir = a.dir < 0 ? -1 : 1;
    const aSeed = seed * 31 + i;
    const sz = armSize(a.text, k, ts);
    const at = a.at ?? stack;
    stack = at + sz.hb + Math.round(3 * k);
    const ay = top + at;
    const W = sz.Lb + 2;
    // post end of the board sits on the post, one pixel past its far edge
    const ax = dir > 0 ? px0 - 1 : px0 + pw + 1 - W;
    boxes.push({ x: ax, y: ay, w: W, h: sz.hb + 2 });
    const opts = { text: a.text, dir, paint: a.paint || paint, ink: a.ink || ink, wood, seed: aSeed, glint: a.glint ?? null, k, ts, bare: false, weather };
    if (a.swing != null) {
      const u = clamp(a.swing, 0, 1);
      const c = Math.cos(Math.PI * u);
      const front = u >= 0.5;
      const fdir = front ? dir : -dir;
      const fb = offscreen(g, W, sz.hb + 2, (s) => drawArm(s, front ? opts : { ...opts, dir: -dir, text: a.from ?? a.text, bare: a.from == null }));
      const wd = Math.max(1, Math.round(W * Math.abs(c)));
      if (wd <= 2) {
        g.rect(x - 1, ay, 3, sz.hb + 2, "K");
        g.rect(x, ay + 1, 1, sz.hb, wood);
      } else {
        const anchor = fdir > 0 ? px0 - 1 : px0 + pw + 1 - wd;
        for (let i2 = 0; i2 < wd; i2++) {
          const sc = Math.min(W - 1, Math.floor(((i2 + 0.5) / wd) * W));
          for (let r = 0; r < fb.h; r++) {
            const col = fb.get(sc, r);
            if (col) g.px(anchor + i2, ay + r, col);
          }
        }
      }
      return;
    }
    if (a.snap == null || a.snap < 0) {
      const fb = offscreen(g, W, sz.hb + 2, (s) => drawArm(s, opts));
      g.withPalette(g.palette); // no-op: keeps the surface API uniform
      blitT(g, fb, 0, 0, ax, ay);
      return;
    }
    // ---- the snap
    const sn = a.snap;
    const fb = offscreen(g, W, sz.hb + 2, (s) => drawArm(s, opts));
    const split = Math.round((a.breakAt ?? 0.5) * W);
    const cut = (r) => split + Math.round((hash(aSeed, r, 41) - 0.5) * 3);
    const inner = (sx, sy) => (dir > 0 ? sx < cut(sy) : sx >= W - cut(sy));
    const outer = (sx, sy) => !inner(sx, sy);
    const shake = sn < 0.25 ? (step(sn, 20) % 2 ? 1 : -1) : 0;
    blitT(g, fb, 0, 0, ax, ay + shake, { pick: inner });
    const pivX = dir > 0 ? split : W - split; // source column of the last nail
    const pax = ax + pivX;
    const pay = ay + 1;
    const dropAt = a.dropAt ?? 1.4;
    const Lo = dir > 0 ? W - split : W - split; // outer length
    if (sn < dropAt) {
      const s2 = Math.max(0, sn - 0.06);
      const th = sn < 0.06 ? 0 : (Math.PI / 2) * (1 - Math.cos(7 * s2) * Math.exp(-2.4 * s2));
      blitT(g, fb, pivX, 1, pax, pay + shake, { ang: th * dir, pick: outer });
      // the nail
      g.px(pax, pay, "m");
    } else {
      const fall = sn - dropAt;
      const ground = a.ground ?? y;
      const D = Math.max(0, ground - (pay + Lo));
      const tl = Math.sqrt((2 * D) / 600);
      if (fall < tl) {
        blitT(g, fb, pivX, 1, pax, pay + 0.5 * 600 * fall * fall, { ang: (Math.PI / 2) * dir, pick: outer });
      } else {
        // lying in the dust: a foreshortened plank, paint up
        const lx = dir > 0 ? pax - 2 : pax - Lo + 2;
        const lw = Lo;
        g.rect(lx - 1, ground - 3, lw + 2, 4, "K");
        g.rect(lx, ground - 2, lw, 2, wood);
        for (let i2 = 0; i2 < lw; i2++) if (hash(aSeed, i2, 51) < 0.7) g.px(lx + i2, ground - 2, a.paint || paint);
        g.rect(lx, ground - 1, lw, 1, shadeOf(wood));
        const pu = fall - tl;
        if (pu < 0.9) {
          // dust puff
          const u = pu / 0.9;
          const gg = g.opacity(1 - u);
          for (let j = 0; j < 5; j++) {
            const r = 2 + u * (5 + j);
            gg.ellipse(lx + lw / 2 + (j - 2) * (3 + u * 6), ground - 2 - u * 5 - (j % 2) * 2, r, r * 0.6, j % 2 ? "w" : "y");
          }
        }
      }
    }
    // splinters thrown from the break
    if (sn < 0.5) {
      const [bx, by] = [ax + (dir > 0 ? split : W - split), ay + sz.hb / 2];
      for (let j = 0; j < 7; j++) {
        const vx = (hash(aSeed, j, 61) - 0.3) * 70 * dir;
        const vy = -30 - hash(aSeed, j, 62) * 50;
        g.px(Math.round(bx + vx * sn), Math.round(by + vy * sn + 0.5 * 400 * sn * sn), ["y", "D", "W"][j % 3]);
      }
    }
  });
  return boxes;
}

/**
 * A briefcase standing on its base at (x, y) (bottom-centre), front view,
 * `scale` px/m (default 44: a 0.46 x 0.33 m case is 20 x 15 px; 22 halves
 * it). Leather `body` with a lit top edge and seams, brass `latch` catches,
 * a handle. `open` 0-1 swings the lid back on its rear hinge: the front
 * panel foreshortens, the dark mouth opens (lining `lining`) and the lid
 * stands up behind it; `contents` dollar coins show in the mouth. `tag`
 * { text, drop 0-1 } hangs a paper tag from the handle, dropping in with a
 * bounce. Returns { mouth: [x, y, w, h] } (aim coins there), and the lid top.
 */
export function briefcase(g, x, y, { scale = 44, open = 0, t = 0, seed = 1, body = "d", latch = "y", lining = "a", contents = 0, coin = "G", coinRim = "t", tag = null } = {}) {
  const k = scale / 44;
  const W = Math.max(10, Math.round(20 * k));
  const H = Math.max(7, Math.round(15 * k));
  const x0 = Math.round(x - W / 2);
  const base = Math.round(y);
  const u = clamp(open, 0, 1);
  const th = u * (Math.PI * 0.6); // lid angle back from closed
  const bodyH = Math.round(H * 0.62);
  const lidH = H - bodyH;
  const depth = Math.max(3, Math.round(6 * k));
  const mouth = Math.round(Math.sin(Math.min(th, Math.PI / 2)) * depth);
  const lidVis = Math.round(Math.abs(Math.cos(th)) * lidH);
  const lidUp = th > Math.PI / 2 ? Math.round(Math.sin(th) * lidH) : 0; // lid standing behind, seen from inside
  const bTop = base - bodyH;
  const hi = lightOf(body);
  const lo = shadeOf(body);
  // body: ink, leather, lit top edge, shade bottom, a seam line
  g.rect(x0 - 1, bTop - 1, W + 2, bodyH + 2, "K");
  g.rect(x0, bTop, W, bodyH, body);
  g.rect(x0, base - 1, W, 1, lo);
  g.rect(x0 + 1, bTop + 1, W - 2, 1, lo);
  g.rect(x0, bTop, 1, bodyH - 1, hi);
  // mouth (seen from above): dark lining, with dollar coins inside
  const mTop = bTop - mouth;
  if (mouth > 0) {
    g.rect(x0 - 1, mTop - 1, W + 2, mouth + 1, "K");
    g.rect(x0, mTop, W, mouth, lining);
    g.rect(x0, mTop, W, 1, shadeOf(lining));
    const n = Math.min(contents, 40);
    for (let i = 0; i < n; i++) {
      const cx = x0 + 2 + Math.floor(hash(seed, i, 1) * (W - 5));
      const cy = mTop + 1 + Math.floor(hash(seed, i, 2) * Math.max(1, mouth - 2));
      g.rect(cx, cy, 3, 1, coin);
      g.px(cx + 1, cy, lightOf(coin));
      if (mouth > 2) g.rect(cx, cy + 1, 3, 1, coinRim);
    }
  }
  // lid: the front panel foreshortening as it opens, then the lining of the
  // lid standing up behind the mouth
  let lidTop;
  if (th <= Math.PI / 2) {
    lidTop = mTop - lidVis;
    if (lidVis > 0) {
      g.rect(x0 - 1, lidTop - 1, W + 2, lidVis + 1, "K");
      g.rect(x0, lidTop, W, lidVis, body);
      g.rect(x0, lidTop, W, 1, hi);
      if (lidVis > 2) g.rect(x0, lidTop + lidVis - 1, W, 1, lo);
    }
  } else {
    lidTop = mTop - lidUp;
    g.rect(x0 - 1, lidTop - 1, W + 2, lidUp + 1, "K");
    g.rect(x0, lidTop, W, lidUp, lining);
    g.rect(x0 + 1, lidTop + 1, W - 2, Math.max(1, lidUp - 2), shadeOf(lining));
    g.rect(x0, lidTop, W, 1, body);
    // a document pocket
    if (lidUp > 4) g.rect(x0 + 2, lidTop + Math.round(lidUp / 2), W - 4, 1, lining);
  }
  // latches on the seam between lid and body (on the body when open)
  const ly = th <= 0.15 ? bTop - 1 : bTop;
  for (const lx of [x0 + Math.round(W * 0.2), x0 + W - Math.round(W * 0.2) - 2]) {
    g.rect(lx - 1, ly - 1, 4, 4, "K");
    g.rect(lx, ly, 2, 2, latch);
    g.px(lx, ly, lightOf(latch));
  }
  // handle on the lid's top edge, closed only (it tips away as the lid opens)
  const hw = Math.max(5, Math.round(8 * k));
  const hx = Math.round(x - hw / 2);
  if (th < Math.PI / 2) {
    const hy = lidTop - 1 - Math.max(2, Math.round(3 * k * Math.cos(th)));
    g.rect(hx - 1, hy - 1, hw + 2, 2, "K");
    g.rect(hx, hy, hw, 1, lo);
    g.rect(hx - 1, hy, 2, lidTop - hy, "K");
    g.rect(hx + hw - 1, hy, 2, lidTop - hy, "K");
    g.px(hx + 1, hy, body);
  }
  // paper tag on a string from the handle, landing across the case front
  if (tag && tag.text) {
    const d = clamp(tag.drop ?? 1, 0, 1);
    const bounce = d < 1 ? Math.round(-(1 - d) * 40 + Math.sin(d * Math.PI * 3) * 3 * (1 - d)) : 0;
    const tw = ssW(tag.text) + 8;
    const sway = [0, 1, 0, -1][cycle(t, 4, 3, seed)];
    const tx = Math.round(x - tw / 2) + sway + 3;
    const ty = Math.round(bTop + bodyH * 0.3) + bounce;
    const hx2 = Math.round(x);
    g.line(hx2, lidTop - 1, tx + 3, ty + 1, "m");
    g.rect(tx + 1, ty + 1, tw, 11, "K");
    g.rect(tx, ty, tw, 11, "W");
    g.frame(tx, ty, tw, 11, "K");
    g.px(tx + 3, ty + 2, "K");
    g.text(tag.text, tx + 6, ty + 1, { font: "silkscreen", color: "K" });
  }
  return { mouth: [x0, mTop, W, Math.max(1, mouth)], lid: lidTop, w: W, h: H };
}

/**
 * A shallow metal tray of coins, its base centred on (x, y), side view at
 * `scale` px/m (44: 18 x 4 px). `tilt` 0-1 lifts the left end about its
 * right lip (to 40 deg) to tip the coins out; `coins` is how many still
 * show heaped inside (grey, bronze, cream and green-rimmed dollar coins).
 * Returns the lip point [x, y] the coins pour from.
 */
export function coinTray(g, x, y, { scale = 44, tilt = 0, coins = 12, key = "m", t = 0, seed = 1 } = {}) {
  const k = scale / 44;
  const W = Math.max(10, Math.round(18 * k));
  const H = Math.max(3, Math.round(4 * k));
  const ang = -clamp(tilt, 0, 1) * 0.7;
  const pvx = x + W / 2;
  const pvy = y;
  const rot = ([px, py]) => {
    const dx = px - pvx;
    const dy = py - pvy;
    return [pvx + dx * Math.cos(ang) - dy * Math.sin(ang), pvy + dx * Math.sin(ang) + dy * Math.cos(ang)];
  };
  const x0 = x - W / 2;
  const pts = [[x0, y - H], [x0 + 2, y], [x0 + W - 2, y], [x0 + W, y - H], [x0 + W - 1, y - H], [x0 + W - 3, y - 1], [x0 + 3, y - 1], [x0 + 1, y - H]].map(rot);
  for (const [dx, dy] of [[-1, 0], [1, 0], [0, 1], [0, -1]]) g.poly(pts.map(([a, b]) => [a + dx, b + dy]), "K");
  g.poly(pts, key);
  const [l1x, l1y] = rot([x0, y - H]);
  const [l2x, l2y] = rot([x0 + W, y - H]);
  g.line(l1x, l1y, l2x, l2y, lightOf(key));
  const [bx1, by1] = rot([x0 + 2, y]);
  const [bx2, by2] = rot([x0 + W - 2, y]);
  g.line(bx1, by1, bx2, by2, shadeOf(key));
  // coins heaped above the rim
  const kinds = [["w", "m"], ["D", "d"], ["b", "j"], ["G", "t"]];
  const n = Math.min(coins, 30);
  for (let i = 0; i < n; i++) {
    const kd = kinds[Math.floor(hash(seed, i, 1) * kinds.length)];
    const row = Math.floor(i / 5);
    const per = Math.max(1, 5 - row);
    const cx = x0 + 3 + row * 2 + ((i % 5) % per) * Math.max(3, Math.floor((W - 8 - row * 4) / per));
    const [rx, ry] = rot([cx, y - H - row * 2]);
    const X = Math.round(rx);
    const Y = Math.round(ry);
    g.rect(X - 1, Y - 1, 5, 3, "K");
    g.rect(X, Y, 3, 1, kd[0]);
    g.px(X + 1, Y, lightOf(kd[0]));
  }
  return [Math.round(l1x), Math.round(l1y)];
}

/**
 * A 1980s kitchen radio standing on (x, y) (bottom-centre), `w` px wide
 * (default 120, height about 0.46 w): a wood cabinet with a carry handle and
 * a telescopic aerial, a slatted speaker grille (left), a dial plate with a
 * tuning scale and `label` (string or lines, silkscreen), a VU meter whose
 * needle bounces with `level` 0-1 (laughter, music) on a 12 fps step, and
 * two knobs. `on` lights the dial plate and throws a warm glow round it.
 * The grille's cone pumps a pixel with the level. Returns { speaker: [x, y,
 * w, h], pitch (slat spacing), plate: [x, y, w, h] } for match cuts.
 */
export function radio(g, x, y, { w = 120, t = 0, seed = 1, label = "RADIO", on = true, level = 0.5, body = "D", face = "w", glow = true, aerial = true } = {}) {
  const lines = Array.isArray(label) ? label : label ? String(label).split("\n") : [];
  const W = Math.round(w);
  const H = Math.round(W * 0.46);
  const x0 = Math.round(x - W / 2);
  const y0 = Math.round(y) - H;
  const lw = lines.length ? Math.max(...lines.map((l) => ssW(l))) : 0;
  const plateW = Math.max(Math.round(W * 0.42), lw + 10);
  const lit = on ? "l" : face;
  if (on && glow) {
    g.ditherEllipse(x0 + W - plateW / 2 - 4, y0 + H * 0.4, plateW * 0.85, H * 0.62, "y");
  }
  // aerial (behind the cabinet), a slight sway
  if (aerial) {
    const ax = x0 + W - 8;
    const sway = Math.round(Math.sin(t * 1.3 + seed) * 0.6);
    const tx = ax - Math.round(H * 0.5) + sway;
    const ty = y0 - Math.round(H * 0.85);
    g.line(ax, y0, tx, ty, "m");
    g.line(ax + 1, y0, tx + 1, ty, "c");
    g.rect(tx - 1, ty - 1, 3, 3, "K");
    g.px(tx, ty, "w");
  }
  // carry handle
  const hx0 = x0 + Math.round(W * 0.25);
  const hx1 = x0 + Math.round(W * 0.75);
  g.rect(hx0, y0 - 5, hx1 - hx0, 2, "K");
  g.rect(hx0 + 1, y0 - 4, hx1 - hx0 - 2, 1, shadeOf(body));
  g.rect(hx0, y0 - 5, 2, 5, "K");
  g.rect(hx1 - 2, y0 - 5, 2, 5, "K");
  // cabinet: rounded corners, lit top/left, shaded bottom/right, grain
  g.rect(x0, y0 - 1, W, H + 1, "K");
  g.rect(x0 - 1, y0, W + 2, H - 1, "K");
  g.rect(x0, y0, W, H - 1, body);
  g.rect(x0 + 1, y0, W - 2, 1, lightOf(body));
  g.rect(x0, y0 + 1, 1, H - 3, lightOf(body));
  g.rect(x0, y0 + H - 2, W, 1, shadeOf(body));
  g.rect(x0 + W - 1, y0 + 1, 1, H - 3, shadeOf(body));
  for (let i = 0; i < W / 6; i++) {
    const gx = x0 + 2 + Math.floor(hash(seed, i, 71) * (W - 4));
    const gy = y0 + 2 + Math.floor(hash(seed, i, 72) * (H - 5));
    g.rect(gx, gy, 2 + Math.floor(hash(seed, i, 73) * 4), 1, shadeOf(body));
  }
  // face panel
  const fx0 = x0 + 4;
  const fy0 = y0 + 4;
  const fw = W - 8;
  const fh = H - 9;
  g.rect(fx0 - 1, fy0 - 1, fw + 2, fh + 2, "K");
  g.rect(fx0, fy0, fw, fh, face);
  g.rect(fx0, fy0 + fh - 1, fw, 1, shadeOf(face));
  // speaker grille: horizontal slats, the cone pumping with the level
  const sx0 = fx0 + 3;
  const sy0 = fy0 + 3;
  const sw = fw - plateW - 9;
  const sh = fh - 6;
  g.rect(sx0 - 1, sy0 - 1, sw + 2, sh + 2, "K");
  g.rect(sx0, sy0, sw, sh, shadeOf(face));
  const beat = step(t, 12);
  const pump = on && hash(seed, beat, 81) < level ? 1 : 0;
  const pitch = 3;
  for (let yy = sy0 + 1; yy < sy0 + sh - 1; yy += pitch) {
    g.rect(sx0 + 1, yy, sw - 2, 1, "K");
    g.rect(sx0 + 1, yy + 1, sw - 2, 1, lightOf(face));
  }
  if (pump) {
    const cx = sx0 + sw / 2;
    const cy = sy0 + sh / 2;
    const rr = Math.min(sw, sh) * 0.32;
    for (let yy = sy0 + 1; yy < sy0 + sh - 1; yy += pitch) {
      const dy = (yy - cy) / rr;
      if (Math.abs(dy) >= 1) continue;
      const half = Math.round(rr * Math.sqrt(1 - dy * dy));
      g.rect(Math.round(cx - half), yy + 1, half * 2, 1, "K");
    }
  }
  // dial plate: tuning scale, label, needle
  const px0 = sx0 + sw + 5;
  const py0 = sy0;
  const pwid = plateW;
  const phgt = Math.round(sh * 0.55);
  g.rect(px0 - 1, py0 - 1, pwid + 2, phgt + 2, "K");
  g.rect(px0, py0, pwid, phgt, lit);
  if (on) g.dither(px0, py0 + phgt - 2, pwid, 2, lit, "y");
  for (let i = 0; i <= 20; i++) {
    const tx = px0 + 3 + Math.round((i / 20) * (pwid - 7));
    g.rect(tx, py0 + phgt - 4, 1, i % 5 === 0 ? 3 : 1, "K");
  }
  const needle = px0 + 3 + Math.round((0.62 + Math.sin(seed) * 0.05) * (pwid - 7));
  g.rect(needle, py0 + 1, 1, phgt - 2, "T");
  lines.forEach((l, i) => g.text(l, px0 + Math.round(pwid / 2), py0 + 1 + i * 8, { font: "silkscreen", color: "K", align: "center" }));
  // VU meter and knobs under the plate
  const vy = py0 + phgt + 3;
  const vh = sy0 + sh - vy;
  const vw = Math.max(12, Math.round(pwid * 0.42));
  if (vh >= 6) {
    g.rect(px0 - 1, vy - 1, vw + 2, vh + 2, "K");
    g.rect(px0, vy, vw, vh, on ? "W" : face);
    g.rect(px0 + vw - Math.round(vw * 0.28), vy + 1, Math.round(vw * 0.28) - 1, 1, "T");
    for (let i = 0; i < 5; i++) g.px(px0 + 2 + Math.round((i / 4) * (vw - 5)), vy + 1, "K");
    const lv = on ? clamp(level * (0.55 + 0.6 * hash(seed, beat, 82)), 0, 1) : 0;
    const a = (-0.75 + 1.5 * lv) - Math.PI / 2;
    const pvx = px0 + vw / 2;
    const pvy = vy + vh - 1;
    const len = vh - 2;
    g.line(Math.round(pvx), pvy, Math.round(pvx + Math.cos(a) * len), Math.round(pvy + Math.sin(a) * len), "K");
    // knobs
    const kr = Math.max(2, Math.round(vh / 2) - 1);
    [px0 + vw + kr + 4, px0 + vw + kr * 3 + 8].forEach((kx, i) => {
      if (kx + kr > px0 + pwid + 1) return;
      const ky = vy + vh / 2;
      g.ellipse(kx, ky, kr + 1, kr + 1, "K");
      g.ellipse(kx, ky, kr, kr, "m");
      g.px(Math.round(kx - kr / 2), Math.round(ky - kr / 2), "w");
      const ka = i === 0 ? -1.1 : 0.4 + lv * 0.0;
      g.px(Math.round(kx + Math.cos(ka) * (kr - 1)), Math.round(ky + Math.sin(ka) * (kr - 1)), "K");
    });
  }
  // feet
  g.rect(x0 + 4, y0 + H - 1, 4, 2, "K");
  g.rect(x0 + W - 8, y0 + H - 1, 4, 2, "K");
  return { speaker: [sx0, sy0, sw, sh], pitch, plate: [px0, py0, pwid, phgt] };
}

/**
 * A wall chalkboard, top-left (x, y), w x h, in a wooden frame with a
 * chalk ledge. `lines`: strings or { text, x, y, scale }, written in chalk
 * (pixelify by default, each word riding its own seeded baseline, chalky
 * texture) as `write` 0-1 runs across all the characters (a stroke grows
 * left to right). Old smudges and ghost lines sit on the `board`. While it
 * is being written, chalk dust falls from the tip; `dust` adds motes
 * drifting in the light. Returns { tip: [x, y] | null } (where the chalk is).
 */
export function chalkboard(g, x, y, { w = 90, h = 54, lines = [], write = 1, t = 0, seed = 1, board = "F", chalk = "W", frame = "D", font = "pixelify", dust = 6, smudge = 1 } = {}) {
  x = Math.round(x);
  y = Math.round(y);
  const boardL = lightOf(board) === board ? "f" : lightOf(board);
  // frame
  g.rect(x - 1, y - 1, w + 2, h + 2, "K");
  g.rect(x, y, w, h, frame);
  g.rect(x, y, w, 1, lightOf(frame));
  g.rect(x, y + h - 1, w, 1, shadeOf(frame));
  const bx = x + 3;
  const by = y + 3;
  const bw = w - 6;
  const bh = h - 7;
  g.rect(bx - 1, by - 1, bw + 2, bh + 2, "K");
  g.rect(bx, by, bw, bh, board);
  // smudges and ghost lines of old chalk
  for (let i = 0; i < 4 * smudge; i++) {
    const sx = bx + 6 + hash(seed, i, 1) * (bw - 12);
    const sy = by + 4 + hash(seed, i, 2) * (bh - 8);
    g.opacity(0.22).ellipse(sx, sy, 6 + hash(seed, i, 3) * 10, 2 + hash(seed, i, 4) * 3, boardL);
  }
  for (let i = 0; i < 3 * smudge; i++) {
    const gy = by + 4 + Math.floor(hash(seed, i, 5) * (bh - 6));
    const gx = bx + 3 + Math.floor(hash(seed, i, 6) * bw * 0.4);
    const gl = 8 + Math.floor(hash(seed, i, 7) * bw * 0.4);
    for (let k2 = 0; k2 < gl; k2++) if (hash(seed, i, k2, 8) < 0.35) g.px(gx + k2, gy, boardL);
  }
  // chalk text: char by char into a buffer, then copied with chalk texture
  const L = lines.map((l, i) => (typeof l === "string" ? { text: l } : l));
  const total = L.reduce((s, l) => s + l.text.length, 0);
  let budget = clamp(write, 0, 1) * total;
  let tip = null;
  const lh = font === "silkscreen" ? 9 : 12;
  L.forEach((l, li) => {
    const sc = l.scale || 1;
    const lx = bx + (l.x ?? 4);
    const ly = by + (l.y ?? 3 + li * lh * sc);
    const n = l.text.length;
    const show = Math.min(n, budget);
    budget -= n;
    if (show <= 0) return;
    const full = Math.floor(show);
    const frac = show - full;
    const fb = offscreen(g, bw + 8, lh * sc + 6, (s) => {
      let word = 0;
      for (let ci = 0; ci < Math.min(n, full + 1); ci++) {
        const ch = l.text[ci];
        if (ch === " ") {
          word++;
          continue;
        }
        const ox = measureText(l.text.slice(0, ci), { font, scale: sc }).w;
        const dy = Math.round((hash(seed, li, word, 9) - 0.5) * 2.2);
        s.text(ch, ox, 2 + dy, { font, color: chalk, scale: sc });
      }
    });
    const revealX = measureText(l.text.slice(0, full), { font, scale: sc }).w + frac * measureText(l.text[full] || " ", { font, scale: sc }).w;
    for (let yy = 0; yy < fb.h; yy++) {
      for (let xx = 0; xx < Math.min(fb.w, Math.ceil(revealX)); xx++) {
        if (!fb.get(xx, yy)) continue;
        const hv = hash(seed, xx, yy, li, 10);
        g.px(lx + xx, ly - 2 + yy, hv < 0.2 ? shadeOf(chalk) : hv < 0.24 ? boardL : chalk);
      }
    }
    if (show < n) tip = [lx + Math.round(revealX), ly + Math.round(lh * sc * 0.6)];
  });
  // falling chalk dust from the tip while writing
  if (tip) {
    for (let j = 0; j < 7; j++) {
      const a = (((t * 1.4 + j / 7) % 1) + 1) % 1;
      const dx = Math.round(Math.sin(a * 5 + j) * 2);
      const dy = Math.round(a * 16);
      if (a > 0.6 && j % 2) continue;
      g.px(tip[0] + dx, tip[1] + dy, a < 0.4 ? chalk : boardL);
    }
  }
  // ledge with chalk and an eraser
  const ly2 = y + h - 4;
  g.rect(x - 2, ly2, w + 4, 4, "K");
  g.rect(x - 1, ly2 + 1, w + 2, 2, frame);
  g.rect(x - 1, ly2 + 1, w + 2, 1, lightOf(frame));
  g.rect(x + 8, ly2 - 1, 5, 2, chalk);
  g.rect(x + 16, ly2, 3, 1, chalk);
  g.rect(x + w - 18, ly2 - 3, 10, 4, "K");
  g.rect(x + w - 17, ly2 - 2, 8, 1, frame);
  g.rect(x + w - 17, ly2 - 1, 8, 1, "w");
  // motes drifting in the light
  for (let j = 0; j < dust; j++) {
    const mx = bx + ((hash(seed, j, 11) * bw + t * (2 + hash(seed, j, 12) * 3)) % bw);
    const my = by + ((hash(seed, j, 13) * bh + t * (3 + hash(seed, j, 14) * 2)) % bh);
    if (hash(seed, j, step(t, 4)) < 0.75) g.px(Math.round(mx), Math.round(my), boardL);
  }
  return { tip };
}

meta.push(
  { name: "props.signpost", tags: ["props", "sign", "wood", "road", "1948"], params: { arms: "[{ text, dir, at, paint, ink, glint, snap, breakAt, dropAt, swing, from, ground }]", scale: "px/m (11)", height: "px", wood: "key", paint: "key", ink: "key", weather: "0-1", t: "s", seed: "int" },
    demo: { w: 260, h: 70, draw: (g, t) => {
      skyBg(g, 260, 70, 62);
      signpost(g, 40, 62, { t, arms: [{ text: "SOVIET UNION", dir: 1, glint: (t % 1.5) / 1.5 }] });
      signpost(g, 140, 62, { t, arms: [{ text: "SOVIET UNION", dir: 1, snap: (t * 1.2) % 2.6 }] });
      signpost(g, 224, 62, { t, arms: [{ text: "THE WEST", dir: -1, swing: Math.min(1, (t % 2) * 0.8) }] });
    } } },
  { name: "props.briefcase", tags: ["props", "case", "money", "office", "ministry"], params: { scale: "px/m (44)", open: "0-1", contents: "coins", body: "key", latch: "key", lining: "key", tag: "{ text, drop }", t: "s", seed: "int" },
    demo: { w: 150, h: 50, draw: (g, t) => {
      wallBg(g, 150, 50, "u");
      g.rect(0, 40, 150, 10, "D");
      briefcase(g, 24, 41, { t });
      briefcase(g, 62, 41, { t, open: Math.min(1, (t % 2) / 1.2) });
      briefcase(g, 104, 41, { t, open: 1, contents: 12, tag: { text: "DOLLARS", drop: Math.min(1, t * 1.5) } });
    } } },
  { name: "props.coinTray", tags: ["props", "money", "coins", "tray"], params: { scale: "px/m (44)", tilt: "0-1", coins: "n", key: "key", t: "s", seed: "int" },
    demo: { w: 80, h: 34, draw: (g, t) => { wallBg(g, 80, 34, "u"); g.rect(0, 26, 80, 8, "D"); coinTray(g, 22, 26, { t }); coinTray(g, 60, 22, { t, tilt: Math.min(1, t), coins: 5 }); } } },
  { name: "props.radio", tags: ["props", "radio", "1980s", "kitchen", "light"], params: { w: "px", label: "string | [lines]", on: "bool", level: "0-1", body: "key", face: "key", glow: "bool", aerial: "bool", t: "s", seed: "int" },
    demo: { w: 170, h: 100, draw: (g, t) => { wallBg(g, 170, 100, "B"); g.rect(0, 90, 170, 10, "d"); radio(g, 85, 90, { t, w: 140, label: ["RADIO", "DECEMBER 1987"], level: 0.4 + 0.5 * Math.abs(Math.sin(t * 3)) }); } } },
  { name: "props.chalkboard", tags: ["props", "chalk", "board", "hall", "text"], params: { w: "px", h: "px", lines: "[string | { text, x, y, scale }]", write: "0-1", board: "key", chalk: "key", frame: "key", font: "pixelify | silkscreen", dust: "n", smudge: "0-1", t: "s", seed: "int" },
    demo: { w: 120, h: 70, draw: (g, t) => { wallBg(g, 120, 70, "u"); chalkboard(g, 10, 8, { t, w: 100, h: 56, lines: ["LESS THAN", "HALF"], write: Math.min(1, t * 0.8) }); } } },
);

// ---------------------------------------------------------------------------
// Theatre-model pass (2026-11, films/lab/midterms): split-flap displays and
// flap boards, enamel tags, silhouette cameos, flown placards, ticket stubs,
// ballots, tin-toy instruments (needle dial, gauge post, seesaw), lineup wall
// parts (mugshot frame, height chart), clock rings and a wire teleprinter.
// Role colours come in as keys (`key`, `chip`, `face`): nothing here knows a
// party, a country or a person. Text is bitmap only; flips step at ~12 fps,
// sway, bob and glow move every frame.

/** Visible width of a string (advance minus the 1 px bearings) at scale s. */
const mtVisW = (str, font = "silkscreen", s = 1) => (str ? measureText(str, { font, scale: s }).w - 2 * s : 0);
// Where the cap top sits under g.text's y, and the cap height (both at scale 1).
const MT_TOP = { silkscreen: 3, pixelify: 1, vt323: 2 };
const MT_CAP = { silkscreen: 5, pixelify: 7, vt323: 14 };

/** g.text with its cap top at `capTop` (left edge of the ink at x for align left). */
function mtText(g, str, x, capTop, { font = "silkscreen", s = 1, color = "K", align = "left" } = {}) {
  const lx = align === "left" ? x - s : x;
  return g.text(str, lx, capTop - MT_TOP[font] * s, { font, scale: s, color, align });
}

/**
 * A role chip centred on (cx, cy): shape "diamond" (lit top pixel), "square"
 * (1 px ink notch on top) or "dot"; r = 1 gives the 3x3 room-scale lamp.
 */
function mtChip(g, cx, cy, key, { shape = "diamond", r = 2, ink = "K", lit = true } = {}) {
  cx = Math.round(cx);
  cy = Math.round(cy);
  if (shape === "square") {
    g.rect(cx - r - 1, cy - r - 1, 2 * r + 3, 2 * r + 3, ink);
    g.rect(cx - r, cy - r, 2 * r + 1, 2 * r + 1, key);
    g.px(cx, cy - r, ink);
    return;
  }
  if (shape === "dot") {
    g.ellipse(cx + 0.5, cy + 0.5, r + 1.5, r + 1.5, ink);
    g.ellipse(cx + 0.5, cy + 0.5, r + 0.5, r + 0.5, key);
    if (lit) g.px(cx - Math.ceil(r / 2), cy - Math.ceil(r / 2), lightOf(key));
    return;
  }
  for (let dy = -r - 1; dy <= r + 1; dy++) {
    const half = r + 1 - Math.abs(dy);
    g.rect(cx - half, cy + dy, 2 * half + 1, 1, ink);
  }
  for (let dy = -r; dy <= r; dy++) {
    const half = r - Math.abs(dy);
    g.rect(cx - half, cy + dy, 2 * half + 1, 1, key);
  }
  if (lit) g.px(cx, cy - r, lightOf(key));
}

/**
 * Flown-piece motion: drops `dist` px from above at `at` (ease out, 1 px
 * bounce), sways +-`sway` px while it hangs, and at `out` lifts 2 px and flies
 * back up. Returns { dx, dy, on }.
 */
function mtFlown(t, at, out, dist, seed, sway = 1) {
  let dy = 0;
  let on = true;
  if (at != null) {
    const age = t - at;
    if (age < 0) return { dx: 0, dy: -dist, on: false };
    if (age < 0.22) dy = -dist * (1 - age / 0.22) ** 2;
    else if (age < 0.29) dy = 1;
  }
  if (out != null && t >= out) {
    const a = t - out;
    dy = a < 0.1 ? -2 * (a / 0.1) : -2 - dist * ((a - 0.1) / 0.3) ** 2;
    if (dy < -dist - 4) on = false;
  }
  const dx = sway ? Math.round(sway * Math.sin((t * 2 * Math.PI) / 3.4 + hash(seed, 71) * 6.283)) : 0;
  return { dx, dy: Math.round(dy), on };
}

/** Copy rows [sy0, sy1) of fb to dstH rows at (X, Y), nearest-neighbour squash. */
function mtRows(g, fb, X, Y, sy0, sy1, dstH, x0 = 0, x1 = fb.w) {
  if (dstH <= 0 || sy1 <= sy0) return;
  for (let j = 0; j < dstH; j++) {
    const sy = sy0 + Math.floor(((j + 0.5) * (sy1 - sy0)) / dstH);
    for (let xx = x0; xx < x1; xx++) {
      const col = fb.get(xx, sy);
      if (col) g.px(X + xx, Y + j, col);
    }
  }
}

// ------------------------------------------------------------- split flap

const MT_FACES = new WeakMap();
const MT_SPIN = "0123456789ABCDEFGHJKLMNPRSTUVWXYZ";

/** One flap face (memoised per palette): face fill, hinge, centred text lines. */
function mtFace(g, cw, ch, text, face, ink, font, s, edge) {
  let m = MT_FACES.get(g.palette);
  if (!m) MT_FACES.set(g.palette, (m = new Map()));
  const k = `${cw}|${ch}|${text}|${face}|${ink}|${font}|${s}|${edge}`;
  let fb = m.get(k);
  if (fb) return fb;
  fb = offscreen(g, cw, ch, (o) => {
    const mid = Math.floor(ch / 2);
    o.rect(0, 0, cw, ch, face);
    if (lightOf(face) !== face) o.rect(0, 0, cw, s > 1 ? 1 : 0, lightOf(face));
    o.rect(0, ch - 1, cw, 1, shadeOf(face));
    if (edge) o.rect(cw - s, 0, s, ch, shadeOf(face));
    o.rect(0, mid, cw, 1, shadeOf(face));
    if (s > 1) {
      o.rect(0, mid, s, 1, "K");
      o.rect(cw - s, mid, s, 1, "K");
    }
    if (text) {
      const lines = String(text).split("\n");
      const cap = MT_CAP[font] * s;
      const total = lines.length * cap + (lines.length - 1) * 2 * s;
      let cy = Math.round((ch - total) / 2);
      for (const line of lines) {
        let f = font;
        if (mtVisW(line, f, s) > cw && f === "silkscreen") f = "pixelify";
        const vis = mtVisW(line, f, s);
        mtText(o, line, Math.floor((cw - vis) / 2), cy + (f !== font ? -s : 0), { font: f, s, color: ink });
        cy += cap + 2 * s;
      }
    }
  });
  if (m.size > 4000) m.clear();
  m.set(k, fb);
  return fb;
}

/** Where cell i of a flap run is at time t: { a: shown/old text, b: new text, d: drawing 0-2 | -1 settled, land }. */
function mtFlapState(t, i, o, oldText, newText) {
  const settled = { a: newText, b: newText, d: -1, land: Infinity };
  if (o.flipAt == null || oldText == null || (oldText === newText && !o.spins)) return settled;
  const rate = o.mode === "slam" ? o.rate * 2 : o.rate;
  const t0 = o.flipAt + i * o.stagger;
  const ds = (t - t0) * rate;
  if (ds < 0) return { a: oldText, b: oldText, d: -1, land: Infinity };
  const spins = o.mode === "flip" ? o.spins : 0;
  const seq = [oldText];
  for (let k = 0; k < spins; k++) seq.push(o.word ? "" : MT_SPIN[Math.floor(hash(o.seed, i, k, 3) * MT_SPIN.length)]);
  seq.push(newText);
  const n = seq.length - 1;
  let k = Math.floor(ds / 3);
  let d = Math.floor(ds) % 3;
  if ((o.mode === "freeze" || o.mode === "tremble") && (k > n - 1 || (k === n - 1 && d >= o.freezeAt))) {
    k = n - 1;
    d = o.freezeAt;
    if (o.mode === "tremble") {
      const st = step(t, 12);
      if (hash(o.seed, i, st, 5) < 0.55) d = clamp(o.freezeAt + (hash(o.seed, i, st, 6) < 0.5 ? -1 : 1), 0, 2);
    }
    return { a: seq[k], b: seq[k + 1], d, land: Infinity, frozen: true };
  }
  if (k >= n) return { ...settled, land: (ds - 3 * n) / rate };
  return { a: seq[k], b: seq[k + 1], d, land: Infinity };
}

/**
 * A split-flap display, top-left (x, y). `chars` is shown one character per
 * cell (cellW x cellH, default 7x9 at scale 1, `gap` px of `bg` between), or,
 * with `w`, as one word flap w x cellH holding the whole string ("\n" stacks
 * lines). From `from` (same layout) it flips at `flipAt`: each cell (staggered
 * `stagger` s) runs through `spins` random flaps, three drawings per flap at
 * `rate` drawings/s (top half drops, edge-on, lower half lands). `mode`:
 * "flip" | "freeze" (stops on drawing `freezeAt` of the last flap: half old,
 * half new) | "tremble" (frozen and quivering) | "slam" (double speed, a
 * 2-frame jolt on landing). `key` is the flap face, `ink` the text. Settled
 * flaps twitch now and then (`twitch` chance per cell per half second).
 * Returns { w, h, settled }.
 */
export function splitFlap(g, x, y, { chars = "0", from = null, flipAt = null, rate = 12, scale = 1, key = "W", ink = "K", bg = "K", mode = "flip", font = "silkscreen", w = null, cellW = null, cellH = null, gap = null, spins = 0, stagger = 0.04, freezeAt = 1, twitch = 0.04, frame = true, t = 0, seed = 1 } = {}) {
  x = Math.round(x);
  y = Math.round(y);
  const s = Math.max(1, Math.round(scale));
  const word = w != null;
  const ch = cellH ?? 9 * s;
  const cw = word ? Math.round(w) : cellW ?? 7 * s;
  const gp = word ? 0 : gap ?? s;
  const newT = String(chars ?? "");
  const oldT = from == null ? null : String(from);
  const n = word ? 1 : Math.max(newT.length, oldT ? oldT.length : 0, 1);
  const W = n * cw + (n - 1) * gp;
  const o = { flipAt, rate, mode, spins, stagger, freezeAt, seed, word };
  if (frame) g.rect(x - s, y - s, W + 2 * s, ch + 2 * s, "K");
  if (gp) g.rect(x, y, W, ch, bg);
  const edge = !word && gp === 0;
  let allSettled = true;
  for (let i = 0; i < n; i++) {
    const X = x + i * (cw + gp);
    const nt = word ? newT : newT[i] ?? " ";
    const ot = oldT == null ? null : word ? oldT : oldT[i] ?? " ";
    const st = mtFlapState(t, i, o, ot, nt);
    let Y = y;
    if (mode === "slam" && st.land < 2 / 30) Y += st.land < 1 / 30 ? s : -Math.max(1, s >> 1);
    const cg = g.clip(X, y - s, cw, ch + 2 * s);
    const fNew = mtFace(g, cw, ch, (st.d < 0 ? st.b : st.b).trim() ? st.b : "", key, ink, font, s, edge);
    if (st.d < 0) {
      mtRows(cg, fNew, X, Y, 0, ch, ch);
      if (twitch && st.land > 0.4) {
        const win = Math.floor(t * 2);
        if (hash(seed, i, win, 9) < twitch && t * 2 - win < 0.2) cg.rect(X, Y + Math.floor(ch / 2) + 1, cw, 1, lightOf(key));
      }
      continue;
    }
    allSettled = false;
    const mid = Math.floor(ch / 2);
    const fOld = mtFace(g, cw, ch, st.a.trim() ? st.a : "", key, ink, font, s, edge);
    mtRows(cg, fNew, X, Y, 0, mid, mid);
    mtRows(cg, fOld, X, Y + mid, mid, ch, ch - mid);
    if (st.d === 0) {
      const fSh = mtFace(g, cw, ch, st.a.trim() ? st.a : "", shadeOf(key), ink, font, s, edge);
      const hh = Math.max(1, Math.round(mid * 0.6));
      mtRows(cg, fSh, X, Y + mid - hh, 0, mid, hh);
      cg.rect(X, Y + mid - hh - 1, cw, 1, "K");
    } else if (st.d === 1) {
      cg.rect(X, Y + mid - 1, cw, 1, lightOf(key) === key ? "W" : lightOf(key));
      cg.rect(X, Y + mid, cw, s, "K");
    } else {
      const hh = Math.max(1, Math.round((ch - mid) * 0.55));
      mtRows(cg, fNew, X, Y + mid, mid, ch, hh);
      cg.rect(X, Y + mid + hh, cw, s, "K");
      cg.rect(X, Y + mid, cw, 1, lightOf(key) === key ? "W" : lightOf(key));
    }
  }
  return { w: W, h: ch, settled: allSettled };
}

// ------------------------------------------------------------- flap board

const MT_ARROW = { down: "▼", up: "▲" };

/** Seeded zig-zag seam points from (x0, y0) down to y1 (crack lines). */
function mtSeam(seed, x0, y0, y1, s, wob = 2) {
  const pts = [[x0, y0]];
  let yy = y0;
  let xx = x0;
  let i = 0;
  while (yy < y1) {
    yy = Math.min(y1, yy + (3 + Math.floor(hash(seed, i, 1) * 4)) * s);
    xx = x0 + Math.round((hash(seed, i, 2) - 0.5) * 2 * wob * s);
    pts.push([xx, yy]);
    i++;
  }
  return pts;
}

/** Draw the first fraction u of a polyline seam (1 px ink, lit chips on its left when s > 1). */
function mtDrawSeam(g, pts, u, s, ink = "K", lit = "W") {
  let total = 0;
  for (let i = 1; i < pts.length; i++) total += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  let left = clamp(u, 0, 1) * total;
  for (let i = 1; i < pts.length && left > 0; i++) {
    const [ax, ay] = pts[i - 1];
    const [bx, by] = pts[i];
    const L = Math.hypot(bx - ax, by - ay);
    const f = Math.min(1, left / L);
    const ex = Math.round(ax + (bx - ax) * f);
    const ey = Math.round(ay + (by - ay) * f);
    if (s > 1) g.line(ax - 1, ay, ex - 1, ey, lit);
    g.line(ax, ay, ex, ey, ink);
    if (s > 2) g.line(ax + 1, ay, ex + 1, ey, ink);
    left -= L;
  }
}

/**
 * A results board of split flaps, top-left (x, y), 28x52 at scale 1 (56x104,
 * 112x208 at 2 and 4) in a walnut frame. Rows: a header lamp chip (`header`:
 * { letter, key, shape, keys: [a, b] swings between two keys }), the year (4
 * cells), the main flap ({ glyph: "down"|"up"|null, text, key: face, mode,
 * from, flipAt }: arrow over number) and the sub flap (same, one line, plus
 * hatch: true for a hatched face). States: `flip` { at, stagger } flips every
 * row in from blank (dominoes), `slam` (time: a 2-frame board jolt), `crack`
 * 0-1 (an ink seam grows down the board), `glow` 0-1 (a pulsing dithered
 * halo), `tag` (string or enamelTag opts, hung under the board),
 * `preliminary` (accent rims + PRELIMINARY where it fits), `hook`.
 * Returns { w, h, header, year, main, sub, tag } rects ([x, y, w, h]).
 */
export function flapBoard(g, x, y, { scale = 1, header = null, year = null, main = null, sub = null, crack = 0, glow = 0, tag = null, preliminary = false, slam = null, flip = null, hook = false, frame = "D", accent = "k", hatchKey = "w", twitch = 0.03, t = 0, seed = 1 } = {}) {
  const s = Math.max(1, Math.round(scale));
  x = Math.round(x);
  y = Math.round(y);
  const W = 28 * s;
  const H = 52 * s;
  if (slam != null && t >= slam && t - slam < 2 / 30) y += t - slam < 1 / 30 ? 2 * s : -s;
  const R = { header: [x + 2 * s, y + 2 * s, 24 * s, 8 * s], year: [x + 2 * s, y + 11 * s, 24 * s, 9 * s], main: [x + 2 * s, y + 21 * s, 24 * s, 16 * s], sub: [x + 2 * s, y + 38 * s, 24 * s, 10 * s] };
  // glow halo (behind)
  if (glow > 0) {
    const pulse = glow * (0.8 + 0.2 * Math.sin((t * 2 * Math.PI) / 1.6));
    const n = 3 * s;
    for (let k = n; k >= 1; k--) g.opacity(pulse * 0.62 * (1 - (k - 1) / n) ** 1.5).frame(x - k, y - k, W + 2 * k, H + 2 * k, "l");
    g.opacity(pulse * 0.5).frame(x - 1, y - 1, W + 2, H + 2, "Y");
  }
  if (hook) {
    const hx = x + W / 2;
    g.ring(hx, y - 2 * s, 2 * s, 2 * s, 1, "m");
    g.rect(hx - s, y - s, 2 * s, s, "K");
  }
  // frame and housing
  g.rect(x, y, W, H, "K");
  g.rect(x + s, y + s, W - 2 * s, H - 2 * s, frame);
  g.rect(x + s, y + s, W - 2 * s, 1, lightOf(frame));
  g.rect(x + s, y + H - 2 * s, W - 2 * s, s, shadeOf(frame));
  g.rect(x + 2 * s, y + 2 * s, W - 4 * s, H - 4 * s, "K");
  if (s > 1) {
    for (const [sx, sy] of [[x + s, y + s], [x + W - 2 * s, y + s], [x + s, y + H - 2 * s], [x + W - 2 * s, y + H - 2 * s]]) g.px(sx + (s >> 1), sy + (s >> 1), "m");
    for (let i = 0; i < 6 * s; i++) g.rect(x + 2 * s + Math.floor(hash(seed, i, 41) * (W - 6 * s)), y + (hash(seed, i, 43) < 0.5 ? s : H - 2 * s) + (s >> 1), 1 + Math.floor(hash(seed, i, 42) * 2 * s), 1, shadeOf(frame));
  }
  const fl = flip || {};
  const rowAt = (r) => (fl.at == null ? null : fl.at + r * (fl.stagger ?? 0.12));
  // header: chip lamp + letter
  {
    const [hx, hy, hw, hh] = R.header;
    g.rect(hx, hy, hw, hh, "a");
    g.rect(hx, hy, hw, 1, "c");
    const h0 = header || {};
    let key = h0.key ?? "w";
    let dx = 0;
    if (h0.keys && h0.keys.length) {
      const ph = t * 1.1 + hash(seed, 7);
      key = h0.keys[Math.floor(ph) % h0.keys.length];
      dx = Math.round(Math.sin(ph * Math.PI * 2) * s);
    }
    const on = rowAt(0) == null || t >= rowAt(0);
    const flick = hash(seed, step(t, 10), 13) < 0.015;
    const letter = h0.letter && on ? String(h0.letter) : null;
    const lw = letter ? mtVisW(letter, "silkscreen", s) : 0;
    const gw = 5 * s + (letter ? 3 * s + lw : 0);
    const cx0 = hx + Math.floor((hw - gw) / 2) + Math.floor(5 * s / 2) + dx;
    if (on) mtChip(g, cx0, hy + Math.floor(hh / 2), flick ? shadeOf(key) : key, { shape: h0.shape ?? "diamond", r: 2 * s - (s > 1 ? 1 : 0) });
    else mtChip(g, cx0, hy + Math.floor(hh / 2), "a", { r: 2 * s - (s > 1 ? 1 : 0), lit: false });
    if (letter) mtText(g, letter, hx + Math.floor((hw - gw) / 2) + 5 * s + 3 * s, hy + Math.floor((hh - 5 * s) / 2), { s, color: "W" });
  }
  // year cells
  {
    const [yx, yy] = R.year;
    const yt = year == null ? "    " : String(year).padStart(4, " ").slice(-4);
    splitFlap(g, yx, yy, { chars: yt, from: rowAt(1) == null ? null : "    ", flipAt: rowAt(1), scale: s, cellW: 6 * s, cellH: 9 * s, gap: 0, frame: false, spins: fl.spins ?? 2, stagger: 0.05, twitch, t, seed: seed * 7 + 1 });
  }
  const flapText = (f) => {
    if (!f) return [];
    const a = f.glyph ? MT_ARROW[f.glyph] ?? f.glyph : "";
    const n = f.text == null ? "" : String(f.text);
    return [a, n].filter(Boolean);
  };
  // main flap: arrow over number
  {
    const [mx, my, mw, mh] = R.main;
    const parts = flapText(main);
    const txt = parts.join("\n");
    const face = main?.key ?? "W";
    const from = main?.from !== undefined ? (main.from ? flapText(main.from).join("\n") : "") : rowAt(2) == null ? null : "";
    const fFace = main?.from?.key;
    const flipAt = main?.flipAt ?? rowAt(2);
    if (fFace && fFace !== face && flipAt != null && t < flipAt) {
      splitFlap(g, mx, my, { chars: from, w: mw, cellH: mh, key: fFace, frame: false, scale: s, t, seed: seed * 7 + 2 });
    } else {
      splitFlap(g, mx, my, { chars: txt, from, flipAt, w: mw, cellH: mh, key: face, mode: main?.mode ?? (slam != null ? "slam" : "flip"), freezeAt: main?.freezeAt ?? 1, spins: main?.spins ?? fl.spins ?? 1, frame: false, scale: s, twitch, t, seed: seed * 7 + 2 });
    }
    if (preliminary) g.frame(mx - s, my - s, mw + 2 * s, mh + 2 * s, accent);
  }
  // sub flap: one line, optional hatch
  {
    const [sx, sy, sw, sh] = R.sub;
    const parts = flapText(sub);
    const txt = parts.join(" ");
    const face = sub?.key ?? "W";
    const from = sub?.from !== undefined ? (sub.from ? flapText(sub.from).join(" ") : "") : rowAt(3) == null ? null : "";
    splitFlap(g, sx, sy, { chars: txt, from, flipAt: sub?.flipAt ?? rowAt(3), w: sw, cellH: sh, key: face, mode: sub?.mode ?? "flip", spins: sub?.spins ?? fl.spins ?? 1, frame: false, scale: s, twitch, t, seed: seed * 7 + 3 });
    if (sub?.hatch && (rowAt(3) == null || t >= rowAt(3) + 0.3)) {
      const hg = g.clip(sx, sy, sw, sh - 1);
      for (let k = -sh; k < sw; k += 3 * s) hg.line(sx + k, sy + sh, sx + k + sh, sy, hatchKey);
      // keep the text legible over the hatch
      const vis = mtVisW(txt, "silkscreen", s);
      if (txt) {
        hg.rect(sx + Math.floor((sw - vis) / 2) - s, sy + Math.round((sh - 5 * s) / 2) - s, vis + 2 * s, 7 * s, face);
        mtText(hg, txt, sx + Math.floor((sw - vis) / 2), sy + Math.round((sh - 5 * s) / 2), { s, color: "K" });
      }
    }
  }
  if (preliminary) {
    g.frame(x, y, W, H, accent);
    if (s >= 2) {
      const word = "PRELIMINARY";
      const ps = s >= 4 ? 2 : 1;
      const fits = mtVisW(word, "pixelify", ps) <= W - 4 * s;
      if (fits) {
        const bw = mtVisW(word, "pixelify", ps) + 4 * ps;
        const bx = x + Math.floor((W - bw) / 2);
        const by = y + H - s - 9 * ps;
        g.rect(bx - 1, by - 1, bw + 2, 9 * ps + 2, "K");
        g.rect(bx, by, bw, 9 * ps, accent);
        mtText(g, word, bx + 2 * ps, by + ps, { font: "pixelify", s: ps, color: "W" });
      }
    }
  }
  if (crack > 0) {
    const pts = mtSeam(seed * 13 + 5, x + Math.round(W * (0.4 + 0.2 * hash(seed, 31))), y, y + H - 1, s);
    mtDrawSeam(g, pts, crack, s);
  }
  // tag hung under the board
  let tagRect = null;
  if (tag) {
    const to = typeof tag === "string" ? { lines: [tag] } : { ...tag };
    const maxW = W - 2 * s;
    tagRect = enamelTag(g, x + W / 2, y + H, { string: 3 * s, maxW, t, seed: seed + 3, ...to });
  }
  return { w: W, h: H, ...R, tag: tagRect };
}

// ------------------------------------------------------------- enamel tag

/** Split tag lines so each fits maxW (on " · " first, then words). */
function mtFitLines(g, lines, maxW, font, s) {
  const out = [];
  for (const l of lines) {
    if (mtVisW(l, font, s) <= maxW) out.push(l);
    else {
      const parts = String(l).split(" · ");
      for (const p of parts) for (const q of wrapText(g, p, maxW + 2 * s, { font, scale: s })) out.push(q);
    }
  }
  return out;
}

/**
 * An enamel tag: cream face, `rim` key border, ink outline, clipped corners,
 * silkscreen caps (lines centred; `font` "pixelify" for mixed case: its 1x
 * "5" reads as an S, so numbers stay in silkscreen), an optional role chip ({ key, shape } or a
 * key) before the text. It hangs on a `string` px string from (x, y) (hang:
 * "string"), on a small clip below (x, y) ("clip"), or sits with its top
 * centre at (x, y) ("none"). Sized to its text; `w`/`h` or `maxW` force a
 * size, and text that cannot fit is drawn as greek dashes (a tag seen from
 * afar). Life: a pendulum sway (`swing` 0-1), a glint now and then (or
 * `glint` 0-1 driven), `at` drops it in with a bigger swing, `turn` 0-1 spins
 * it about its string (0 front, 0.5 edge-on, 1 back). Returns [x, y, w, h].
 */
export function enamelTag(g, x, y, { lines = ["TAG"], rim = "k", chip = null, scale = 1, swing = 0.5, string = 6, hang = "string", paper = "W", ink = "K", font = "silkscreen", w = null, h = null, maxW = null, glint = null, turn = 0, at = null, wire = "m", t = 0, seed = 1 } = {}) {
  const s = Math.max(1, Math.round(scale));
  let age = Infinity;
  if (at != null) {
    age = t - at;
    if (age < 0) return null;
  }
  const L0 = (Array.isArray(lines) ? lines : [lines]).map(String);
  const chipO = chip == null ? null : typeof chip === "string" ? { key: chip } : chip;
  const chipW = chipO ? 8 * s : 0;
  const lim = maxW != null ? maxW - 6 * s - chipW : Infinity;
  let L = Number.isFinite(lim) ? mtFitLines(g, L0, lim, font, s) : L0;
  const cap = MT_CAP[font] * s;
  const pitch = cap + 3 * s;
  let tw = Math.max(...L.map((l) => mtVisW(l, font, s)));
  let TW = w ?? tw + 6 * s + chipW;
  let TH = h ?? L.length * pitch - 3 * s + 6 * s;
  if (maxW != null && TW > maxW) TW = maxW;
  let greek = w != null || maxW != null ? tw + 6 * s + chipW > TW || L.length * pitch - 3 * s + 6 * s > TH : false;
  if (greek && h == null) TH = Math.min(TH, Math.max(7 * s, Math.min(L.length, 2) * 3 * s + 4 * s));
  // swing
  const amp = swing * 0.16 * (1 + (Number.isFinite(age) ? 3.5 * Math.exp(-age * 2.2) : 0));
  const ang = amp * Math.sin((t * 2 * Math.PI) / 1.7 + hash(seed, 5) * 6.283);
  let ox = 0;
  let oy = 0;
  if (Number.isFinite(age) && age < 0.18) oy = -Math.round((1 - age / 0.18) ** 2 * (string + TH + 6));
  const len = hang === "string" ? string : 0;
  const tx = Math.round(x + Math.sin(ang) * (len + TH * 0.5) + ox);
  const ty = Math.round(y + (hang === "string" ? len + 2 : hang === "clip" ? 3 * s : 0) + oy);
  const X = tx - Math.floor(TW / 2);
  const Y = ty;
  // string or clip
  if (hang === "string") {
    g.line(Math.round(x), Math.round(y), tx, Y - 2, wire);
    g.rect(tx - 1, Y - 2, 3, 2, "K");
    g.px(tx, Y - 2, wire);
  } else if (hang === "clip") {
    g.rect(tx - 3 * s, Y - 3 * s - 1, 6 * s + 1, 3 * s + 2, "K");
    g.rect(tx - 3 * s + 1, Y - 3 * s, 6 * s - 1, 3 * s, wire);
    g.rect(tx - 3 * s + 1, Y - 3 * s, 6 * s - 1, 1, lightOf(wire));
  }
  const draw = (o, back) => {
    o.rect(1, 0, TW - 2, TH, "K");
    o.rect(0, 1, TW, TH - 2, "K");
    o.rect(1, 1, TW - 2, TH - 2, rim);
    o.rect(1 + s, 1 + s, TW - 2 - 2 * s, TH - 2 - 2 * s, paper);
    o.rect(1 + s, TH - 1 - s - 1, TW - 2 - 2 * s, 1, shadeOf(paper));
    if (back) {
      for (let r = 3 * s + 1; r < TH - 3 * s; r += 3 * s) o.rect(3 * s, r, TW - 6 * s, 1, shadeOf(paper));
      return;
    }
    // glint band (rim flashes pale, a sparkle at the corner)
    let gu = glint;
    if (gu == null) {
      const per = 5.5 + hash(seed, 17) * 3;
      const ph = (t + hash(seed, 18) * per) % per;
      gu = ph < 0.45 ? ph / 0.45 : null;
    }
    if (gu != null && gu >= 0 && gu <= 1) {
      const bx = Math.round(-TH + gu * (TW + 2 * TH));
      for (let r = 1; r < TH - 1; r++) {
        for (let c = 0; c < 2 * s + 1; c++) {
          const xx = bx + c + (TH - r);
          if (xx < 1 || xx >= TW - 1) continue;
          const isRim = r < 1 + s || r >= TH - 1 - s || xx < 1 + s || xx >= TW - 1 - s;
          o.px(xx, r, isRim ? lightOf(rim) === rim ? "W" : lightOf(rim) : "l");
        }
      }
    }
    let cx = 3 * s + 1;
    if (chipO && !greek) cx += 0;
    if (chipO) {
      mtChip(o, cx + 2 * s, Math.floor((TH - 1) / 2), chipO.key, { shape: chipO.shape ?? "diamond", r: 2 * s - (s > 1 ? 1 : 0) });
      cx += chipW;
    }
    const areaW = TW - cx - 3 * s;
    if (greek) {
      const rows = Math.max(1, Math.floor((TH - 4 * s) / (3 * s)));
      for (let r = 0; r < rows; r++) {
        const yy = 2 * s + 1 + r * 3 * s + Math.floor((TH - 4 * s - rows * 3 * s) / 2) + s;
        let xx = cx;
        let k = 0;
        while (xx < cx + areaW - 1) {
          const wl = Math.min(cx + areaW - xx, (2 + Math.floor(hash(seed, r, k, 23) * 5)) * s);
          o.rect(xx, yy, wl, s, ink);
          xx += wl + s + 1;
          k++;
        }
      }
      return;
    }
    const total = L.length * pitch - 3 * s;
    let cy = Math.floor((TH - total) / 2);
    for (const l of L) {
      const vis = mtVisW(l, font, s);
      mtText(o, l, cx + Math.floor((areaW - vis) / 2), cy, { font, s, color: ink });
      cy += pitch;
    }
  };
  const tu = ((turn % 2) + 2) % 2;
  if (!tu) {
    draw(g.translate(X, Y), false);
  } else {
    const c = Math.cos(tu * Math.PI);
    const fb = offscreen(g, TW, TH, (o) => draw(o, c < 0));
    blitT(g, fb, TW / 2, 0, tx, Y, { sx: Math.max(0.12, Math.abs(c)) });
  }
  return [X, Y, TW, TH];
}

// ------------------------------------------------------------------ cameo

/**
 * A silhouette cameo: an ink bust on a cream oval, top-left (x, y), w x h
 * (26x32 default; any size, drawn per pixel). One shared template for
 * everyone: no face, no features, no skin. Only these vary: `hair` "short" |
 * "parted" | "full" | "wavy" | "bald" (+ `volume` -2..2 px), `collar` "tie" |
 * "bow" | "high" | "open" | "none", and `glasses` (two thin rims). `frame`:
 * a key for an inner ring (null = ink rim only).
 */
export function cameo(g, x, y, { w = 26, h = 32, hair = "short", volume = 0, collar = "tie", glasses = false, paper = "W", ink = "K", frame = null, rim = "m", t = 0 } = {}) {
  x = Math.round(x);
  y = Math.round(y);
  const sx = 26 / w;
  const sy = 32 / h;
  const cx = w / 2;
  const cy = h / 2;
  const vol = clamp(volume, -2, 2) * 0.45;
  const inE = (u, v, ex, ey, rx, ry) => ((u - ex) / rx) ** 2 + ((v - ey) / ry) ** 2 <= 1;
  const silhouette = (u, v) => {
    // head and hair (base units 26 x 32)
    if (inE(u, v, 13, 11.8, 5.6, 6.9)) return true;
    if (inE(u, v, 7.4, 12.6, 1, 1.7) || inE(u, v, 18.6, 12.6, 1, 1.7)) return true;
    if (v < 12.5) {
      let hit = false;
      if (hair === "full") hit = inE(u, v, 13, 10.0 - vol, 6.5 + vol, 6.4 + vol);
      else if (hair === "wavy") {
        const a = Math.atan2(v - 10.4, u - 13);
        const rr = 6.1 + vol + 0.45 * Math.sin(a * 7);
        hit = Math.hypot((u - 13) / rr, (v - 10.4) / (6.2 + vol)) <= 1;
      } else if (hair === "bald") hit = inE(u, v, 13, 12.4, 5.7, 7.1) && v > 8.8 + vol;
      else hit = inE(u, v, 13, 10.8 - vol * 0.6, 5.95 + vol * 0.5, 6.7 + vol * 0.6);
      if (hair === "parted" && Math.abs(u - 10.4) < 0.5 && v < 6 && v > 3.8) hit = false;
      if (hit) return true;
    }
    if (u > 10.5 && u < 15.5 && v > 16.5 && v < 24) return true;
    return inE(u, v, 13, 30.6, 12.8, 8.2);
  };
  const collarCut = (u, v) => {
    if (collar === "none") return false;
    const vee = (u0, v0, depth) => v > v0 && v < v0 + depth && Math.abs(u - 13) < (2.6 * (v0 + depth - v)) / depth;
    if (collar === "tie") return vee(13, 22.2, 4.6) && Math.abs(u - 13) > 0.55;
    if (collar === "open") return vee(13, 22.2, 4.6);
    if (collar === "bow") return (v > 21.5 && v < 23 && Math.abs(u - 13) < 2.6 && Math.abs(u - 13) > 1.3) || (vee(13, 23, 2.8) && Math.abs(u - 13) > 0.55);
    if (collar === "high") return (v > 20.4 && v < 22.6 && Math.abs(u - 13) < 2.5) || (v >= 22.6 && v < 24.4 && Math.abs(u - 13) < 2.3 - (v - 22.6) && Math.abs(u - 13) > 0.6);
    return false;
  };
  const lens = (u, v) => {
    if (!glasses) return false;
    for (const ex of [10.7, 15.3]) {
      const d = ((u - ex) / 1.7) ** 2 + ((v - 12.9) / 1.25) ** 2;
      if (d <= 1 && d >= 0.3) return true;
    }
    return Math.abs(v - 12.6) < 0.45 && u > 12.2 && u < 13.8;
  };
  for (let py = 0; py < h; py++) {
    for (let px = 0; px < w; px++) {
      const dO = ((px + 0.5 - cx) / (w / 2)) ** 2 + ((py + 0.5 - cy) / (h / 2)) ** 2;
      if (dO > 1) continue;
      const dI = ((px + 0.5 - cx) / (w / 2 - 1)) ** 2 + ((py + 0.5 - cy) / (h / 2 - 1)) ** 2;
      if (dI > 1) {
        g.px(x + px, y + py, ink);
        continue;
      }
      if (frame) {
        const dF = ((px + 0.5 - cx) / (w / 2 - 2)) ** 2 + ((py + 0.5 - cy) / (h / 2 - 2)) ** 2;
        if (dF > 1) {
          g.px(x + px, y + py, frame);
          continue;
        }
      }
      const u = (px + 0.5) * sx;
      const v = (py + 0.5) * sy;
      let key = paper;
      if (silhouette(u, v)) key = collarCut(u, v) ? paper : lens(u, v) ? rim : ink;
      g.px(x + px, y + py, key);
    }
  }
}

// ---------------------------------------------------------------- placard

/** Lay out placard lines into { text, font, s, color, w, cap } that fit maxW. */
function mtPlacardLines(g, lines, maxW, maxH) {
  const specs = lines.map((l, i) => (typeof l === "string" ? { text: l, auto: true, first: i === 0 } : { ...l, first: i === 0 }));
  const split = (text, font, sc) => {
    if (mtVisW(text, font, sc) <= maxW) return [text];
    const out = [];
    for (const p of String(text).split(" · ")) for (const q of wrapText(g, p, maxW + 2 * sc, { font, scale: sc })) out.push(q);
    return out;
  };
  const build = (big) => {
    const out = [];
    for (const sp of specs) {
      const color = sp.key ?? sp.color ?? "K";
      if (!sp.auto && sp.font) {
        const sc = sp.scale ?? 1;
        for (const q of split(sp.text, sp.font, sc)) out.push({ text: q, font: sp.font, s: sc, color });
        continue;
      }
      // Caps go in silkscreen (pixelify's 1x digits blur: its 5 reads as S); mixed case in pixelify.
      const caps = sp.text === sp.text.toUpperCase();
      if (sp.first && big && mtVisW(sp.text, "silkscreen", 2) <= maxW) out.push({ text: sp.text, font: "silkscreen", s: 2, color });
      else if (caps) for (const q of split(sp.text, "silkscreen", 1)) out.push({ text: q, font: "silkscreen", s: 1, color });
      else for (const q of split(sp.text, "pixelify", 1)) out.push({ text: q, font: "pixelify", s: 1, color });
    }
    return out;
  };
  let tight = false;
  const gapOf = (l) => (tight ? 2 : l.font === "silkscreen" ? 3 * l.s + 1 : 3);
  const height = (L) => L.reduce((a, l, i) => a + MT_CAP[l.font] * l.s + (i ? gapOf(L[i - 1]) : 0), 0);
  let L = build(true);
  if (height(L) > maxH) L = build(false);
  if (height(L) > maxH) tight = true;
  return { L, H: height(L), gapOf };
}

/**
 * A flown placard: a cream card with an ink border, accent corner rivets and
 * an inner rule, hung on two `wire` strings that run up to `stringTop`.
 * Top-left (x, y) at rest, w x h (120x44). `lines`: strings (the first set
 * in silkscreen x2 when it fits, else x1; the rest pixelify, wrapped) or
 * { text, font, scale, key }. `cameo` (cameo opts) sits on the left, `chip`
 * (key or { key, shape }) in the top-right corner. Motion: `at` drops it in
 * from above (or `age` = t - at), `out` flies it back up, `sway` px while
 * it hangs. Returns { x, y, w, h, on }.
 */
export function placard(g, x, y, { w = 120, h = 44, lines = [], cameo: cam = null, chip = null, strings = true, stringTop = null, at = null, age = null, out = null, sway = 1, drop = null, paper = "W", ink = "K", rivet = "k", wire = "m", align = "center", t = 0, seed = 1 } = {}) {
  const atT = age != null ? t - age : at;
  const dist = drop ?? Math.max(40, Math.round(y + h + 8));
  const m = mtFlown(t, atT, out, dist, seed, sway);
  if (!m.on) return { x, y, w, h, on: false };
  const X = Math.round(x + m.dx);
  const Y = Math.round(y + m.dy);
  // strings
  if (strings) {
    const top = stringTop ?? Math.min(y - 200, -10);
    for (const ax of [x + 3, x + w - 4]) g.line(Math.round(ax), Math.round(top), Math.round(ax + m.dx), Y + 2, wire);
  }
  // card
  g.rect(X + 1, Y + h, w - 1, 1, "K");
  g.rect(X, Y, w, h, ink);
  g.rect(X + 1, Y + 1, w - 2, h - 2, paper);
  g.rect(X + 1, Y + h - 2, w - 2, 1, shadeOf(paper));
  g.rect(X + w - 2, Y + 2, 1, h - 4, shadeOf(paper));
  if (h >= 24 && w >= 40) g.frame(X + 5, Y + 4, w - 10, h - 8, shadeOf(paper));
  for (const [rx, ry] of [[X + 2, Y + 2], [X + w - 4, Y + 2], [X + 2, Y + h - 4], [X + w - 4, Y + h - 4]]) {
    g.rect(rx, ry, 2, 2, rivet);
    g.px(rx, ry, lightOf(rivet));
  }
  // content
  let ax = X + 7;
  let aw = w - 14;
  if (cam) {
    const chh = Math.min(h - 10, Math.round((h - 10) * 1));
    const cww = Math.round((chh * 26) / 32);
    cameo(g, X + 8, Y + Math.floor((h - chh) / 2), { w: cww, h: chh, ...(cam === true ? {} : cam) });
    ax = X + 8 + cww + 5;
    aw = X + w - 7 - ax;
  }
  if (chip) {
    const c = typeof chip === "string" ? { key: chip } : chip;
    mtChip(g, X + w - 11, Y + 10, c.key, { shape: c.shape ?? "diamond", r: 3 });
    aw -= 10;
  }
  if (lines.length) {
    const { L, H, gapOf } = mtPlacardLines(g, lines, aw, h - 10);
    const tg = g.clip(X + 2, Y + 2, w - 4, h - 4);
    let cy = Y + Math.max(3, Math.floor((h - H) / 2));
    for (const l of L) {
      const vis = mtVisW(l.text, l.font, l.s);
      const lx = align === "left" ? ax : ax + Math.floor((aw - vis) / 2);
      mtText(tg, l.text, lx, cy, { font: l.font, s: l.s, color: l.color });
      cy += MT_CAP[l.font] * l.s + gapOf(l);
    }
  }
  return { x: X, y: Y, w, h, on: true };
}

// ----------------------------------------------------------------- ticket

/**
 * A theatre ticket stub, top-left (x, y): a perforated stub on the left
 * (notched top and bottom), an accent double rule, and `lines` in silkscreen
 * (strings or { text, chip: key | { key, shape }, at, key }; a line with
 * `at` stamps in then). Sized to its lines (about 160x27 for three) unless
 * `w`/`h` are given. `at` slides it in from the left. A punch (`punchAt` +
 * `next` lines, or `punches`: [{ at, lines }]) clips a hole in the stub,
 * drops the chad, jolts the ticket 1 px and swaps the text (blank for two
 * frames, then the new lines). Returns [x, y, w, h].
 */
export function ticket(g, x, y, { lines = [], w = null, h = null, punchAt = null, next = null, punches = null, at = null, paper = "W", ink = "K", rule = "k", t = 0, seed = 1 } = {}) {
  const P = punches ? [...punches] : punchAt != null ? [{ at: punchAt, lines: next }] : [];
  P.sort((a, b) => a.at - b.at);
  let cur = lines;
  let blank = false;
  let lastPunch = null;
  for (const p of P) {
    if (t >= p.at) {
      lastPunch = p.at;
      if (p.lines && t >= p.at + 0.1) cur = p.lines;
      else if (p.lines) blank = true;
    }
  }
  const all = [lines, ...P.map((p) => p.lines).filter(Boolean)];
  const L = (cur || []).map((l) => (typeof l === "string" ? { text: l } : l));
  const anyChip = all.flat().some((l) => typeof l === "object" && l.chip);
  const lineW = (l) => (anyChip ? 8 : 0) + mtVisW(l.text, "silkscreen", 1);
  const maxLW = Math.max(40, ...all.flat().map((l) => lineW(typeof l === "string" ? { text: l } : l)));
  const nMax = Math.max(1, ...all.map((a) => a.length));
  const stubW = 12;
  const W = w ?? stubW + 3 + 4 + maxLW + 6;
  const H = h ?? 8 * nMax + 7;
  let X = Math.round(x);
  let Y = Math.round(y);
  if (at != null) {
    if (t < at) return null;
    const u = smooth(Math.min(1, (t - at) / 0.3));
    X = Math.round(lerp(x - W - 12, x, 1 - (1 - u) ** 2));
  }
  if (lastPunch != null && t - lastPunch < 2 / 30) Y += 1;
  const px = X + stubW;
  const inside = (c, r) => {
    if (c < 0 || r < 0 || c >= W || r >= H) return false;
    const dTop = Math.hypot(c + 0.5 - stubW, r + 0.5);
    const dBot = Math.hypot(c + 0.5 - stubW, r + 0.5 - H);
    return dTop > 3 && dBot > 3;
  };
  for (let r = 0; r < H; r++) {
    for (let c = 0; c < W; c++) {
      if (!inside(c, r)) continue;
      const edge = !inside(c - 1, r) || !inside(c + 1, r) || !inside(c, r - 1) || !inside(c, r + 1);
      g.px(X + c, Y + r, edge ? "K" : r === H - 2 ? shadeOf(paper) : paper);
    }
  }
  g.rect(X + 1, Y + H, W - 1, 1, "a");
  // perforation and stub
  for (let r = 4; r < H - 4; r += 2) g.px(px, Y + r, shadeOf(paper));
  g.frame(px + 2, Y + 2, W - stubW - 4, H - 4, rule);
  for (let i = 0; i < 3; i++) g.rect(X + 3, Y + 5 + i * 3, stubW - 6, 1, i === 1 ? rule : shadeOf(paper));
  // punches: holes in the stub, chad falling
  P.forEach((p, i) => {
    if (t < p.at) return;
    const hx = X + 3 + Math.floor(hash(seed, i, 61) * (stubW - 7));
    const hy = Y + H - 8 + (i % 2 ? -4 : 0);
    g.rect(hx, hy, 3, 3, "K");
    g.px(hx + 1, hy + 1, "a");
    const a = t - p.at;
    if (a < 0.6) {
      const cy = hy + Math.round(a * 12 + 30 * a * a);
      const cx = hx + Math.round(Math.sin(a * 14) * 2);
      g.rect(cx, cy, 2, step(a, 12) % 2 ? 1 : 2, paper);
    }
  });
  // idle glint across the face
  const per = 7 + hash(seed, 3) * 2;
  const ph = (t + hash(seed, 4) * per) % per;
  if (ph < 0.6) {
    const gx = Math.round(lerp(-H, W, ph / 0.6));
    for (let r = 1; r < H - 1; r++) {
      const c = gx + (H - r);
      for (const cc of [c, c + 1]) if (cc > stubW + 2 && cc < W - 3 && inside(cc, r)) g.px(X + cc, Y + r, "l");
    }
  }
  // text
  if (!blank) {
    L.forEach((l, i) => {
      if (l.at != null && t < l.at) return;
      const fresh = l.at != null && t - l.at < 2 / 30;
      let lx = px + 6;
      const ly = Y + 5 + i * 8 + Math.floor((H - 7 - 8 * L.length) / 2);
      if (l.chip) {
        const c = typeof l.chip === "string" ? { key: l.chip } : l.chip;
        mtChip(g, lx + 2, ly + 2, c.key, { shape: c.shape ?? "diamond", r: 1 });
      }
      if (anyChip) lx += 8;
      if (fresh) mtText(g, l.text, lx + 1, ly + 1, { s: 1, color: shadeOf(paper) });
      mtText(g, l.text, lx, ly, { s: 1, color: l.key ?? ink });
    });
  }
  return [X, Y, W, H];
}

// ----------------------------------------------------------------- ballot

/** Greek text: seeded dash runs on one row (text seen from too far to read). */
function mtGreek(g, x, y, w, key, seed, row = 0, th = 1) {
  let xx = x;
  let k = 0;
  while (xx < x + w - 1) {
    const wl = Math.min(x + w - xx, 2 + Math.floor(hash(seed, row, k, 29) * 6));
    g.rect(xx, y, wl, th, key);
    xx += wl + 2;
    k++;
  }
}

/**
 * A generic ballot sheet, top-left (x, y), w x h (60x80 at desk scale; pass
 * a bigger w/h for closer shots, text stays 1x and greeks where it cannot
 * fit). A header band with `title` and a lamp socket in its corner (lit in
 * `chip` key when given), then candidate rows (`lines`: [{ name, party }];
 * a null name draws an unnamed candidate bar; `party` sits on a cream label
 * on the right), each with a tick oval on the left (`marks`: row indices
 * filled). `yesNo`: { question, lamps: [yes, no] 0-1 } replaces the rows
 * with YES / NO boxes that each carry a tiny lamp. `glow` 0-1 (or an array
 * per row) lights the party labels; `blankLine` adds an empty write-in row.
 * Idle: the lower corner flutters. Returns { labels, ovals, chip, yes, no }
 * rects for pointers and dotted lines.
 */
export function ballot(g, x, y, { w = 60, h = 80, title = "BALLOT", lines = [{ name: null, party: "PARTY A" }, { name: null, party: "PARTY B" }], yesNo = null, chip = null, glow = 0, marks = [], blankLine = false, paper = "W", ink = "K", label = "b", t = 0, seed = 1 } = {}) {
  x = Math.round(x);
  y = Math.round(y);
  const out = { labels: [], ovals: [], chip: null, yes: null, no: null };
  // paper
  g.rect(x + 2, y + 2, w, h, "a");
  g.rect(x, y, w, h, ink);
  g.rect(x + 1, y + 1, w - 2, h - 2, paper);
  g.rect(x + 1, y + h - 2, w - 2, 1, shadeOf(paper));
  g.rect(x + w - 2, y + 1, 1, h - 2, shadeOf(paper));
  // corner flutter (idle): the bottom-right corner lifts 1-2 px now and then
  const lift = hash(seed, step(t, 6), 3) < 0.3 ? 2 : 1;
  for (let i = 0; i < lift + 1; i++) g.rect(x + w - 1 - (lift - i), y + h - 1 - i, lift - i + 1, 1, i === 0 ? "a" : shadeOf(paper));
  // header band
  const hh = Math.max(7, Math.min(11, Math.round(h * 0.11)));
  g.rect(x + 2, y + 2, w - 4, hh, ink);
  const sx = x + w - 3 - Math.ceil(hh / 2);
  const sy = y + 2 + Math.floor(hh / 2);
  out.chip = [sx, sy];
  if (chip) {
    const c = typeof chip === "string" ? { key: chip } : chip;
    g.opacity(0.5).ellipse(sx + 0.5, sy + 0.5, 5, 5, "l");
    mtChip(g, sx, sy, c.key, { shape: c.shape ?? "diamond", r: hh >= 9 ? 2 : 1 });
  } else {
    g.rect(sx - 1, sy - 1, 3, 3, "a");
  }
  const tw = sx - 4 - (x + 4);
  if (title && mtVisW(title, "silkscreen") <= tw) mtText(g, title, x + 4, y + 2 + Math.floor((hh - 5) / 2), { color: paper });
  else mtGreek(g, x + 4, y + 2 + Math.floor(hh / 2), tw, paper, seed, 9);
  // instructions
  let cy = y + hh + 5;
  for (let r = 0; r < 2; r++) mtGreek(g, x + 4, cy + r * 3, w - 10 - (r ? 12 : 0), shadeOf(paper), seed, 20 + r);
  cy += 8;
  g.rect(x + 3, cy, w - 6, 1, shadeOf(paper));
  cy += 3;
  if (yesNo) {
    const q = yesNo.question ?? "";
    const qs = q ? wrapText(g, q, w - 10, { font: "silkscreen" }) : [];
    const qFits = qs.length && qs.length <= 3 && qs.every((l) => mtVisW(l, "silkscreen") <= w - 8);
    if (qFits) qs.forEach((l, i) => mtText(g, l, x + 4, cy + i * 8, { color: ink }));
    else for (let r = 0; r < 2; r++) mtGreek(g, x + 4, cy + 1 + r * 3, w - 12, ink, seed, 30 + r);
    cy += qFits ? qs.length * 8 + 4 : 10;
    const bw = Math.max(12, Math.floor((w - 16) / 2));
    const bh = Math.max(14, Math.min(26, y + h - cy - 6));
    ["YES", "NO"].forEach((word, i) => {
      const bx = x + 5 + i * (bw + 6);
      g.rect(bx, cy, bw, bh, ink);
      g.rect(bx + 1, cy + 1, bw - 2, bh - 2, paper);
      const lit = (yesNo.lamps || [])[i] ?? 0;
      const lx = bx + Math.floor(bw / 2) - 1;
      g.rect(lx - 1, cy + 2, 4, 4, ink);
      if (lit > 0) {
        g.opacity(0.4 * lit).ellipse(lx + 1, cy + 4, 5, 4, "y");
        g.rect(lx, cy + 3, 2, 2, "Y");
      } else g.rect(lx, cy + 3, 2, 2, "a");
      const ty = cy + 6 + Math.max(1, Math.floor((bh - 6 - 5) / 2));
      if (mtVisW(word) <= bw - 4) mtText(g, word, bx + Math.floor((bw - mtVisW(word)) / 2), ty, { color: ink });
      else mtGreek(g, bx + 2, ty + 2, bw - 4, ink, seed, 40 + i);
      out[i ? "no" : "yes"] = [bx, cy, bw, bh];
    });
    return out;
  }
  const rows = [...lines, ...(blankLine ? [{ name: "", party: null, blank: true }] : [])];
  const foot = h >= 100 ? 12 : 0;
  const pitch = Math.max(8, Math.min(16, Math.floor((y + h - 5 - foot - cy) / Math.max(1, rows.length))));
  if (foot) {
    g.rect(x + 3, y + h - foot - 3, w - 6, 1, shadeOf(paper));
    for (let r = 0; r < 2; r++) mtGreek(g, x + 4, y + h - foot + r * 3, w - 10 - (r ? 20 : 0), shadeOf(paper), seed, 70 + r);
  }
  rows.forEach((ln, i) => {
    const ry = cy + i * pitch;
    if (ry + 7 > y + h - 3) return;
    // tick oval
    g.ellipse(x + 6.5, ry + 3.5, 3, 2.5, ink);
    g.ellipse(x + 6.5, ry + 3.5, 2, 1.5, marks.includes(i) ? ink : paper);
    out.ovals.push([x + 3, ry + 1, 7, 5]);
    // party label on the right
    let lw = 0;
    if (ln.party) {
      const pw = mtVisW(ln.party);
      const maxLW = Math.max(Math.floor(w * 0.45), w - 34);
      lw = Math.min(maxLW, pw + 6);
      const lx = x + w - 4 - lw;
      const gl = Array.isArray(glow) ? glow[i] ?? 0 : glow;
      if (gl > 0) {
        for (let k = 3; k >= 1; k--) g.opacity(gl * 0.45 * (1 - (k - 1) / 3)).frame(lx - k, ry - k, lw + 2 * k, 8 + 2 * k, "Y");
      }
      g.rect(lx, ry, lw, 8, ink);
      g.rect(lx + 1, ry + 1, lw - 2, 6, gl > 0.5 ? "l" : label);
      if (pw + 4 <= lw) mtText(g, ln.party, lx + Math.floor((lw - pw) / 2), ry + 2 - 1 + 1, { color: ink });
      else mtGreek(g, lx + 2, ry + 3, lw - 4, ink, seed, 50 + i);
      out.labels.push([lx, ry, lw, 8]);
    } else out.labels.push(null);
    // candidate name or bar
    const nx = x + 12;
    const nw = w - 12 - 4 - lw - 4;
    if (ln.blank) g.rect(nx, ry + 6, nw, 1, shadeOf(paper));
    else if (ln.name && mtVisW(ln.name) <= nw) mtText(g, ln.name, nx, ry + 1, { color: ink });
    else {
      g.rect(nx, ry + 2, Math.max(4, Math.round(nw * (0.55 + 0.4 * hash(seed, i, 61)))), 3, shadeOf(paper));
      g.rect(nx, ry + 2, Math.max(4, Math.round(nw * (0.55 + 0.4 * hash(seed, i, 61)))), 1, "m");
    }
  });
  return out;
}

// ------------------------------------------------------- tin-toy suspects

/** Tin-toy chassis on casters (or a plinth), bottom-centre (x, y). Returns its top y. */
function mtChassis(g, x, y, half, { s = 1, toy = true, travel = 0, rail = false, body = "q", t = 0, seed = 1, key = true } = {}) {
  if (rail) {
    g.rect(x - half - 10 * s, y, 2 * half + 20 * s, s, "m");
    g.rect(x - half - 10 * s, y + s, 2 * half + 20 * s, 1, "K");
  }
  if (!toy) {
    g.rect(x - half, y - 4 * s, 2 * half, 4 * s, "K");
    g.rect(x - half + 1, y - 4 * s + 1, 2 * half - 2, 4 * s - 2, "D");
    g.rect(x - half + 1, y - 4 * s + 1, 2 * half - 2, 1, lightOf("D"));
    return y - 4 * s;
  }
  const top = y - 8 * s;
  g.rect(x - half, top, 2 * half, 5 * s, "K");
  g.rect(x - half + 1, top + 1, 2 * half - 2, 5 * s - 2, body);
  g.rect(x - half + 1, top + 1, 2 * half - 2, 1, lightOf(body));
  g.rect(x - half + 1, top + 5 * s - 2, 2 * half - 2, 1, shadeOf(body));
  // rivets along the skirt
  for (let rx = x - half + 3 * s; rx < x + half - 2 * s; rx += 5 * s) g.px(rx, top + 2 * s, lightOf(body));
  // casters: wheels turn with distance travelled
  const wr = 2.5 * s;
  for (const wx of [x - half + 4 * s, x + half - 4 * s]) {
    const wy = y - wr;
    g.ellipse(wx, wy, wr + 0.5, wr + 0.5, "K");
    g.ellipse(wx, wy, wr - 0.5, wr - 0.5, "m");
    const a = travel / wr;
    g.px(Math.floor(wx + Math.cos(a) * (wr - 1.2)), Math.floor(wy + Math.sin(a) * (wr - 1.2)), "a");
    g.px(Math.floor(wx), Math.floor(wy), "K");
  }
  // wind-up key on the right side, turning slowly (3 drawings)
  if (key) {
    const kx = x + half;
    const ky = top + 2 * s;
    g.rect(kx, ky, 2 * s, s, "K");
    const fr = cycle(t, 4, 3, hash(seed, 2) * 4);
    const kw = [1, 2, 3, 2][fr] * s;
    g.rect(kx + 2 * s, ky - 2 * s, kw + 1, 5 * s, "K");
    g.rect(kx + 2 * s, ky - 2 * s + 1, kw, 5 * s - 2, "m");
    if (kw > s) g.px(kx + 2 * s, ky - 2 * s + 1, "w");
  }
  return top;
}

/**
 * A needle dial on a tin-toy trolley, bottom-centre (x, y), 32x40 at scale 1:
 * a round face (0-100 over the top arc, `ticks`), a `needle` "thumb" (a fist
 * at the pivot, the thumb as the pointer) or "arrow", an accent tick at
 * `mark`, a glass glint and a wind-up key. `value` 0-100; `twitch` jitters
 * the needle on a 10 fps step. `toy` puts it on casters (`travel` px turns
 * the wheels, `rail` draws the track); `crack` 0-1 splits the glass.
 * Returns { cx, cy, r, tip: [x, y] }.
 */
export function dial(g, x, y, { value = 50, needle = "thumb", face = "W", body = "b", trim = "q", mark = null, ticks = 10, toy = true, travel = 0, rail = false, twitch = 1, crack = 0, scale = 1, t = 0, seed = 1 } = {}) {
  const s = Math.max(1, Math.round(scale));
  x = Math.round(x);
  y = Math.round(y);
  const top = mtChassis(g, x, y, 11 * s, { s, toy, travel, rail, body: trim, t, seed });
  // post
  g.rect(x - 2 * s, top - 5 * s, 4 * s + 1, 5 * s, "K");
  g.rect(x - 2 * s + 1, top - 5 * s, 4 * s - 1, 5 * s, "m");
  g.px(x - 2 * s + 1, top - 5 * s, "w");
  const R = 13 * s;
  const cx = x + 0.5;
  const cy = top - 5 * s - R + 1;
  g.ellipse(cx, cy, R + 0.5, R + 0.5, "K");
  g.ellipse(cx, cy, R - 0.5, R - 0.5, body);
  // lit rim upper-left, shaded lower-right
  for (let a = 0; a < 64; a++) {
    const an = (a / 64) * Math.PI * 2;
    const px = Math.floor(cx + Math.cos(an) * (R - 1));
    const py = Math.floor(cy + Math.sin(an) * (R - 1));
    const lit = Math.cos(an + Math.PI * 0.75);
    if (lit > 0.45) g.px(px, py, lightOf(body));
    else if (lit < -0.45) g.px(px, py, shadeOf(body));
  }
  const Rf = R - 3 * s;
  g.ellipse(cx, cy, Rf + 0.5, Rf + 0.5, "K");
  g.ellipse(cx, cy, Rf - 0.5, Rf - 0.5, face);
  g.rect(Math.floor(cx - Rf + 2), Math.floor(cy) + 1, Math.ceil(2 * Rf - 3), 1, shadeOf(face));
  // ticks over the top arc
  for (let i = 0; i <= ticks; i++) {
    const an = Math.PI + (i / ticks) * Math.PI;
    const major = i === 0 || i === ticks || i * 2 === ticks;
    const r1 = Rf - (major ? 3 * s : 2 * s);
    for (let rr = r1; rr <= Rf - 1; rr += 0.5) g.px(Math.floor(cx + Math.cos(an) * rr), Math.floor(cy + Math.sin(an) * rr), "K");
  }
  if (mark != null) {
    const an = Math.PI + (clamp(mark, 0, 100) / 100) * Math.PI;
    for (let rr = Rf - 4 * s; rr <= Rf - 1; rr += 0.5) {
      g.px(Math.floor(cx + Math.cos(an) * rr), Math.floor(cy + Math.sin(an) * rr), "k");
      g.px(Math.floor(cx + Math.cos(an) * rr) + 1, Math.floor(cy + Math.sin(an) * rr), "k");
    }
  }
  // needle
  const st = step(t, 10);
  const jit = twitch && hash(seed, st, 1) < 0.4 ? (hash(seed, st, 2) - 0.5) * 8 * twitch : 0;
  const v = clamp(value + jit, 0, 100);
  const an = Math.PI + (v / 100) * Math.PI;
  const L = Rf - 2 * s;
  const ux = Math.cos(an);
  const uy = Math.sin(an);
  const tip = [Math.round(cx + ux * L), Math.round(cy + uy * L)];
  if (needle === "thumb") {
    for (let rr = 0; rr <= L - 1; rr += 0.5) {
      const px = cx + ux * rr;
      const py = cy + uy * rr;
      g.rect(Math.floor(px - 0.5), Math.floor(py - 0.5), s + 1, s + 1, "K");
    }
    // thumb tip with a nail
    g.ellipse(tip[0] + 0.5, tip[1] + 0.5, 1.5 * s, 1.5 * s, "K");
    g.px(Math.round(cx + ux * (L - 0.5) - uy), Math.round(cy + uy * (L - 0.5) + ux), "w");
    // fist at the pivot, knuckles lit
    g.ellipse(cx, cy + 0.5, 3 * s, 2.5 * s, "K");
    g.rect(Math.floor(cx) - 2 * s, Math.floor(cy) - s, 4 * s, 1, "c");
    g.px(Math.floor(cx) - s, Math.floor(cy) - s, "m");
  } else {
    g.line(Math.round(cx), Math.round(cy), tip[0], tip[1], "K");
    const bx = cx + ux * (L - 3 * s);
    const by = cy + uy * (L - 3 * s);
    g.poly([[tip[0] + 0.5, tip[1] + 0.5], [bx - uy * 2 * s + 0.5, by + ux * 2 * s + 0.5], [bx + uy * 2 * s + 0.5, by - ux * 2 * s + 0.5]], "K");
    g.ellipse(cx, cy, 1.5 * s, 1.5 * s, "K");
    g.px(Math.floor(cx), Math.floor(cy), "m");
  }
  // glass glint (upper left) and crack
  for (let k = 0; k < 3 * s; k++) g.px(Math.floor(cx - Rf * 0.55) + k, Math.floor(cy - Rf * 0.5) - k, "W");
  g.px(Math.floor(cx - Rf * 0.55) + 1, Math.floor(cy - Rf * 0.5) + 1, "h");
  if (crack > 0) mtDrawSeam(g.clip(Math.floor(cx - Rf), Math.floor(cy - Rf), 2 * Rf, 2 * Rf), mtSeam(seed + 77, Math.floor(cx + Rf * 0.4), Math.floor(cy - Rf), Math.floor(cy + Rf), s, 3), crack, s, "K", "W");
  return { cx: Math.round(cx), cy: Math.round(cy), r: R, tip };
}

/** A crescent (finial or painted moon) centred (cx, cy), radius r. */
function mtCrescent(g, cx, cy, r, key = "h", shade = "p") {
  for (let yy = -r - 1; yy <= r + 1; yy++) {
    for (let xx = -r - 1; xx <= r + 1; xx++) {
      const d = Math.hypot(xx + 0.5, yy + 0.5);
      const d2 = Math.hypot(xx + 0.5 - r * 0.7, yy + 0.5 + r * 0.25);
      const inC = d <= r && d2 > r * 0.85;
      const near = d <= r + 1 && d2 > r * 0.85 - 1;
      if (inC) g.px(cx + xx, cy + yy, d > r - 1 && xx < 0 ? key : d2 < r * 0.85 + 1.2 ? shade : key);
      else if (near) g.px(cx + xx, cy + yy, "K");
    }
  }
}

/**
 * A graduated gauge post on a tin-toy trolley, bottom-centre (x, y), 20x48
 * at scale 1 (`h` px tall): a painted staff with tide-staff ticks, a moon
 * (or ball) finial, a float riding at `level` 0-1 that bobs, and optional
 * label plates (`labels`: { top, bottom }, on `labelSide`). `crack` 0-1 runs
 * a seam down the staff. Returns { floatY, top }.
 */
export function gauge(g, x, y, { h = 48, level = 0.5, labels = null, labelSide = "left", crack = 0, toy = true, travel = 0, rail = false, finial = "moon", float = "P", floatLight = "p", post = "W", trim = "q", bob = 1, scale = 1, t = 0, seed = 1 } = {}) {
  const s = Math.max(1, Math.round(scale));
  x = Math.round(x);
  y = Math.round(y);
  const base = mtChassis(g, x, y, 9 * s, { s, toy, travel, rail, body: trim, t, seed: seed + 1 });
  const pw = 7 * s;
  const px0 = x - 3 * s;
  const topY = y - h * s + 7 * s;
  const len = base - topY;
  // staff
  g.rect(px0 - 1, topY - 1, pw + 2, len + 1, "K");
  g.rect(px0, topY, pw, len, post);
  g.rect(px0 + pw - s, topY, s, len, shadeOf(post));
  for (let k = 0, yy = base - 3 * s; yy > topY + s; yy -= 2 * s, k++) {
    const major = k % 4 === 0;
    const mid = k % 2 === 0;
    g.rect(px0, yy, major ? 5 * s : mid ? 3 * s : 2 * s, s, "K");
  }
  // finial
  g.rect(x, topY - 2 * s, s, 2 * s, "K");
  if (finial === "moon") mtCrescent(g, x, topY - 2 * s - 3 * s, 3 * s, "h", "p");
  else if (finial === "ball") {
    g.ellipse(x + 0.5, topY - 4 * s, 2.5 * s, 2.5 * s, "K");
    g.ellipse(x + 0.5, topY - 4 * s, 1.5 * s, 1.5 * s, "m");
  }
  // label plates
  if (labels) {
    const side = labelSide === "right" ? 1 : -1;
    const plate = (text, py) => {
      if (!text) return;
      const ps = s >= 4 ? 2 : 1;
      const tw = mtVisW(text, "silkscreen", ps);
      const W = tw + 6 * ps;
      const H = 9 * ps;
      const X = side < 0 ? px0 - 2 - 2 * s - W : px0 + pw + 1 + 2 * s;
      g.rect(side < 0 ? X + W : px0 + pw + 1, py + 3 * ps, 2 * s, ps, "m");
      g.rect(X, py, W, H, "K");
      g.rect(X + 1, py + 1, W - 2, H - 2, "b");
      g.rect(X + 1, py + H - 2, W - 2, 1, shadeOf("b"));
      mtText(g, text, X + 3 * ps, py + 2 * ps, { s: ps, color: "K" });
    };
    plate(labels.top, topY);
    plate(labels.bottom, base - 4 * s - (s >= 4 ? 18 : 9));
  }
  // float
  const lv = clamp(level, 0, 1);
  const bobPx = bob ? Math.round(Math.sin((t * 2 * Math.PI) / 1.3 + hash(seed, 9) * 6.28) * bob * s * 0.8) : 0;
  const fy = Math.round(base - 6 * s - lv * (len - 12 * s)) + bobPx;
  g.ellipse(x + 0.5, fy, 6 * s + 1, 2.5 * s + 1, "K");
  g.ellipse(x + 0.5, fy, 6 * s, 2.5 * s, float);
  g.rect(x - 5 * s + 1, fy - Math.ceil(2.5 * s) + 1, 10 * s - 1, s, floatLight);
  g.rect(x - 5 * s + 1, fy + Math.floor(2.5 * s) - s, 10 * s - 1, s, shadeOf(float));
  if (crack > 0) mtDrawSeam(g.clip(px0, topY, pw, len), mtSeam(seed + 91, x, topY, base - 2 * s, s, 2), crack, s, "K", "W");
  return { floatY: fy, top: topY };
}

/**
 * A seesaw on a tin-toy trolley, bottom-centre (x, y), 44x30 at scale 1: a
 * walnut plank on a triangular fulcrum with a pivot bolt, trays at both
 * ends. `tilt` -1..1 (positive: the right end goes down); `creak` jiggles it
 * 1 px on a step. `left` / `right`: a draw fn (g, cx, baseY, { t }) or a
 * block { w, h, key, label } or { weights: [keys] } stacked in the tray.
 * Returns { left: [x, y], right: [x, y], angle } (tray tops).
 */
export function seesaw(g, x, y, { w = 44, tilt = 0, left = null, right = null, toy = true, travel = 0, rail = false, plank = "D", fulcrum = "q", creak = 1, scale = 1, t = 0, seed = 1 } = {}) {
  const s = Math.max(1, Math.round(scale));
  x = Math.round(x);
  y = Math.round(y);
  const top = mtChassis(g, x, y, 8 * s, { s, toy, travel, rail, body: fulcrum, t, seed: seed + 2, key: true });
  const ax = x + 0.5;
  const ay = top - 11 * s;
  g.poly([[x - 7 * s - 1, top + 0.5], [x + 7 * s + 2, top + 0.5], [ax, ay - 1.5]], "K");
  g.poly([[x - 6 * s, top], [x + 6 * s + 1, top], [ax, ay]], fulcrum);
  g.line(x - 6 * s + 1, top - 1, Math.floor(ax) - 1, Math.ceil(ay) + 1, lightOf(fulcrum));
  const L = (w * s) / 2;
  const st = step(t, 8);
  const jig = creak && hash(seed, st, 4) < 0.18 ? (hash(seed, st, 5) < 0.5 ? -1 : 1) / L : 0;
  const ang = clamp(tilt, -1, 1) * 0.22 + jig;
  const c = Math.cos(ang);
  const sn = Math.sin(ang);
  const rot = (dx, dy) => [ax + dx * c - dy * sn, ay - 1 + dx * sn + dy * c];
  const th = 1.5 * s;
  g.poly([rot(-L - 1, -th - 1), rot(L + 1, -th - 1), rot(L + 1, th + 1), rot(-L - 1, th + 1)], "K");
  g.poly([rot(-L, -th), rot(L, -th), rot(L, th), rot(-L, th)], plank);
  const [l0x, l0y] = rot(-L + 1, -th + 0.5);
  const [l1x, l1y] = rot(L - 1, -th + 0.5);
  g.line(l0x, l0y, l1x, l1y, lightOf(plank));
  g.ellipse(ax, ay - 1, 1.6 * s + 0.6, 1.6 * s + 0.6, "K");
  g.ellipse(ax, ay - 1, 1.6 * s - 0.4, 1.6 * s - 0.4, "m");
  const ends = [-1, 1].map((d) => {
    const [ex, ey] = rot(d * (L - 5 * s), -th);
    return [Math.round(ex), Math.round(ey)];
  });
  // trays and loads
  ends.forEach(([ex, ey], i) => {
    g.rect(ex - 5 * s, ey - 2 * s, 10 * s + 1, 2 * s + 1, "K");
    g.rect(ex - 5 * s + 1, ey - 2 * s + 1, 10 * s - 1, s, "m");
    const load = i ? right : left;
    const by = ey - 2 * s;
    if (typeof load === "function") load(g, ex, by, { t });
    else if (load && load.weights) {
      load.weights.forEach((k, j) => {
        const wy = by - (j + 1) * 3 * s;
        const wx = ex - 3 * s + (j % 2 ? 1 : 0);
        g.rect(wx - 1, wy - 1, 6 * s + 2, 3 * s + 1, "K");
        g.rect(wx, wy, 6 * s, 3 * s - 1, k);
        g.rect(wx, wy, 6 * s, 1, lightOf(k));
      });
    } else if (load) {
      const bw = (load.w ?? 12) * s;
      const bh = (load.h ?? 10) * s;
      const bx = ex - Math.floor(bw / 2);
      g.rect(bx, by - bh, bw, bh, "K");
      g.rect(bx + 1, by - bh + 1, bw - 2, bh - 2, load.key ?? "b");
      g.rect(bx + 1, by - bh + 1, bw - 2, 1, lightOf(load.key ?? "b"));
      if (load.label && mtVisW(load.label) <= bw - 2) mtText(g, load.label, bx + Math.floor((bw - mtVisW(load.label)) / 2), by - bh + Math.floor((bh - 5) / 2), { color: "K" });
    }
  });
  return { left: [ends[0][0], ends[0][1] - 2 * s], right: [ends[1][0], ends[1][1] - 2 * s], angle: ang };
}

// --------------------------------------------------------- lineup wall

/**
 * A mugshot frame for the lineup wall, top-left (x, y), w x h (40x24) at
 * `scale`: a nickel-framed card with an optional `title` strip and stamp
 * spaces (`slots`, dashed). `stamps`: [{ text, at, key, crack }] land in
 * order with the ink-stamp thump at the largest size that fits (a worn ink
 * blot when no size fits); `crack` (time) splits that stamp with a seam.
 * Idle: a glint runs along the frame now and then. Returns the slot rects.
 */
export function mugshotFrame(g, x, y, { w = 40, h = 24, scale = 1, stamps = [], slots = null, title = null, key = "k", frame = "m", paper = "W", t = 0, seed = 1 } = {}) {
  const s = Math.max(1, Math.round(scale));
  x = Math.round(x);
  y = Math.round(y);
  const W = w * s;
  const H = h * s;
  g.rect(x + 1, y + H, W, 1, "a");
  g.rect(x, y, W, H, "K");
  g.rect(x + 1, y + 1, W - 2, H - 2, frame);
  g.rect(x + 1, y + 1, W - 2, 1, lightOf(frame));
  g.rect(x + 1, y + H - 2, W - 2, 1, shadeOf(frame));
  const bt = 2 * s;
  g.rect(x + bt, y + bt, W - 2 * bt, H - 2 * bt, "K");
  g.rect(x + bt + 1, y + bt + 1, W - 2 * bt - 2, H - 2 * bt - 2, paper);
  // pins
  for (const px of [x + 2, x + W - 4]) {
    g.rect(px, y - 1, 2, 2, "K");
    g.px(px, y - 1, "w");
  }
  // frame glint
  const per = 6.5 + hash(seed, 3) * 2;
  const ph = (t + hash(seed, 4) * per) % per;
  if (ph < 0.5) g.rect(x + 1 + Math.round((ph / 0.5) * (W - 6)), y + 1, 4, 1, "W");
  let iy = y + bt + 1;
  let ih = H - 2 * bt - 2;
  const ix = x + bt + 1;
  const iw = W - 2 * bt - 2;
  if (title) {
    const th = 7 * s;
    g.rect(ix, iy, iw, th, "K");
    const ts = mtVisW(title, "silkscreen", s) <= iw - 4 ? s : 1;
    if (mtVisW(title, "silkscreen", ts) <= iw - 4) mtText(g, title, ix + Math.floor((iw - mtVisW(title, "silkscreen", ts)) / 2), iy + Math.floor((th - 5 * ts) / 2), { s: ts, color: paper });
    else mtGreek(g, ix + 2, iy + Math.floor(th / 2), iw - 4, paper, seed, 7);
    iy += th;
    ih -= th;
  }
  const n = Math.max(1, slots ?? stamps.length);
  const pad = 2 * s;
  const sw = Math.floor((iw - pad * (n + 1)) / n);
  const sh = ih - 2 * pad;
  const rects = [];
  for (let i = 0; i < n; i++) {
    const sx = ix + pad + i * (sw + pad);
    const sy = iy + pad;
    rects.push([sx, sy, sw, sh]);
    for (let k = 0; k < sw; k += 2) {
      g.px(sx + k, sy, shadeOf(paper));
      g.px(sx + k, sy + sh - 1, shadeOf(paper));
    }
    for (let k = 0; k < sh; k += 2) {
      g.px(sx, sy + k, shadeOf(paper));
      g.px(sx + sw - 1, sy + k, shadeOf(paper));
    }
    const st = stamps[i];
    if (!st || t < (st.at ?? 0)) continue;
    const age = t - (st.at ?? 0);
    const sk = st.key ?? key;
    const cx = sx + sw / 2;
    const cy = sy + sh / 2;
    let sc = 0;
    for (let k = 4; k >= 1; k--) {
      const bt2 = Math.min(3, k);
      const SW = mtVisW(st.text, "silkscreen", k) + 4 * k + 2 * bt2;
      const SH = 5 * k + 4 * k + 2 * bt2;
      if (SW <= sw - 2 && SH <= sh - 2) {
        sc = k;
        break;
      }
    }
    if (sc) inkStamp(g, cx, cy, { text: st.text, key: sk, scale: sc, age: age >= 2 / 30 ? Infinity : age, seed: seed + i, paper });
    else {
      const big = age < 2 / 30 ? 1 : 0;
      g.frame(sx + 1 - big, sy + 1 - big, sw - 2 + 2 * big, sh - 2 + 2 * big, sk);
      for (let r = 0; r * 3 + 4 < sh - 2; r++) mtGreek(g, sx + 3, sy + 3 + r * 3, sw - 6, sk, seed + i, r);
    }
    if (st.crack != null && t >= st.crack) {
      const u = clamp((t - st.crack) / 0.25, 0, 1);
      const pts = [];
      const nP = 6;
      for (let k = 0; k <= nP; k++) pts.push([Math.round(sx + 1 + ((sw - 3) * k) / nP), Math.round(sy + 1 + ((sh - 3) * k) / nP + (k % 2 ? -s : s) * (k > 0 && k < nP ? 1 : 0))]);
      let total = 0;
      for (let k = 1; k < pts.length; k++) total += Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]);
      let left = u * total;
      for (let k = 1; k < pts.length && left > 0; k++) {
        const [ax0, ay0] = pts[k - 1];
        const [bx0, by0] = pts[k];
        const Ls = Math.hypot(bx0 - ax0, by0 - ay0);
        const f = Math.min(1, left / Ls);
        g.line(ax0, ay0, Math.round(ax0 + (bx0 - ax0) * f), Math.round(ay0 + (by0 - ay0) * f), "K");
        if (s > 1) g.line(ax0, ay0 + 1, Math.round(ax0 + (bx0 - ax0) * f), Math.round(ay0 + (by0 - ay0) * f) + 1, "K");
        left -= Ls;
      }
    }
  }
  return rects;
}

/**
 * A wall height chart, top-left (x, y), w x h: a line every `step` px from
 * the bottom up, every `major`-th one solid and the rest dashed, each
 * numbered in silkscreen at both ends (`labels` array, or start + i * inc).
 * `wall` fills the backing first (null draws only the lines); seeded scuffs.
 */
export function heightChart(g, x, y, { w = 60, h = 64, step: pitch = 8, key = "W", wall = null, labels = null, start = 1, inc = 1, major = 4, numbers = "both", t = 0, seed = 1 } = {}) {
  x = Math.round(x);
  y = Math.round(y);
  if (wall) g.rect(x, y, w, h, wall);
  const scuff = shadeOf(wall ?? "p");
  for (let i = 0; i < Math.round((w * h) / 260); i++) g.px(x + Math.floor(hash(seed, i, 1) * w), y + Math.floor(hash(seed, i, 2) * h), scuff);
  for (let i = 0, yy = y + h - 1; yy >= y; i++, yy -= pitch) {
    const lab = labels ? labels[i] : String(start + i * inc);
    const lw = lab ? mtVisW(lab) : 0;
    const left = numbers === "both" || numbers === "left";
    const right = numbers === "both" || numbers === "right";
    const x0 = x + (left && lab ? lw + 3 : 0);
    const x1 = x + w - (right && lab ? lw + 3 : 0);
    if (i % major === 0) g.rect(x0, yy, x1 - x0, 1, key);
    else for (let xx = x0; xx < x1; xx += 3) g.rect(xx, yy, 2, 1, key);
    if (lab && yy - 3 >= y) {
      if (left) mtText(g, lab, x + 1, yy - 3, { color: key });
      if (right) mtText(g, lab, x + w - lw - 1, yy - 3, { color: key });
    }
  }
}

// -------------------------------------------------------------- clock ring

/**
 * A labelled clock ring centred (cx, cy), radius r (10-16 on a dome): an
 * ink-edged ring in `key` with `steps` tick marks and a stepping hand.
 * `hand` is the start position (in steps); each time in `ticks` advances it
 * one step (2-frame overshoot). `label` sits on a cream plate below (or
 * above). `squash` < 1 flattens it onto a curved surface; `at` fades it in
 * (Bayer dither, 0.5 s); the ring breathes a faint halo. Returns { hand }.
 */
export function clockRing(g, cx, cy, { r = 12, label = null, hand = 0, steps = 12, ticks = [], squash = 1, key = "l", ink = "K", handKey = null, at = null, fade = 1, labelSide = "below", plate = "W", t = 0, seed = 1 } = {}) {
  let u = clamp(fade, 0, 1);
  if (at != null) u *= clamp((t - at) / 0.5, 0, 1);
  if (u <= 0) return { hand };
  const gg = u < 1 ? g.opacity(u) : g;
  const ry = r * squash;
  cx = Math.round(cx) + 0.5;
  cy = Math.round(cy) + 0.5;
  const breathe = 0.18 + 0.12 * Math.sin((t * 2 * Math.PI) / 2.4 + hash(seed, 1) * 6);
  g.opacity(u * breathe).ring(cx, cy, r + 2.5, ry + 2.5, 1, key);
  gg.ring(cx, cy, r, ry, 3.2, ink);
  gg.ring(cx, cy, r, ry, 1.2, key);
  for (let i = 0; i < steps; i++) {
    const an = (i / steps) * Math.PI * 2 - Math.PI / 2;
    const q = steps % 4 === 0 && i % (steps / 4) === 0;
    for (let rr = r - (q ? 4 : 3); rr <= r - 2.5; rr += 0.5) gg.px(Math.floor(cx + Math.cos(an) * rr), Math.floor(cy + Math.sin(an) * rr * squash), key);
  }
  const passed = ticks.filter((tt) => t >= tt);
  let count = hand + passed.length;
  const last = passed.length ? Math.max(...passed) : null;
  if (last != null && t - last < 2 / 30) count += 0.22;
  const an = (count / steps) * Math.PI * 2 - Math.PI / 2;
  const L = r - 3.5;
  const hx = Math.round(cx + Math.cos(an) * L);
  const hy = Math.round(cy + Math.sin(an) * L * squash);
  const c0x = Math.floor(cx);
  const c0y = Math.floor(cy);
  for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) gg.line(c0x + dx, c0y + dy, hx + dx, hy + dy, ink);
  gg.line(c0x, c0y, hx, hy, handKey ?? key);
  gg.px(hx, hy, "Y");
  gg.rect(c0x - 1, c0y - 1, 3, 3, ink);
  gg.px(c0x, c0y, key);
  if (label) {
    const tw = mtVisW(label);
    const pw = tw + 6;
    const ph = 9;
    const px = Math.round(cx - pw / 2);
    const py = labelSide === "above" ? Math.round(cy - ry - 4 - ph) : Math.round(cy + ry + 3);
    gg.rect(px, py, pw, ph, ink);
    gg.rect(px + 1, py + 1, pw - 2, ph - 2, plate);
    gg.rect(px + 1, py + ph - 2, pw - 2, 1, shadeOf(plate));
    mtText(gg, label, px + 3, py + 2, { color: ink });
  }
  return { hand: Math.floor(count) };
}

// ------------------------------------------------------------- teleprinter

/** Printing timeline: for each line its start and end time. */
function mtPrintPlan(lines, printAt, rate) {
  let tt = printAt;
  return lines.map((l) => {
    const st = tt;
    const en = st + Math.max(1, l.length) / rate;
    tt = en + 0.25;
    return { st, en };
  });
}

/**
 * A wire teleprinter on a wall bracket, bottom-centre (x, y), 48x40: a grey
 * enamel cabinet with a keyboard deck, a label plate (`label`, greeked when
 * it cannot fit), a platen window whose print head chatters along each line,
 * a serrated tear bar and paper rising from the slit. `lines` print from
 * `printAt` at `rate` chars/s (in `font` vt323 when the paper is wide
 * enough, else as greek rows); at each time in `tearAt` the printed paper is
 * torn off. A pilot lamp blinks while it prints. Returns { slit: [x, y],
 * head: [x, y], printing, paperTop, slips: [{ at, lines }] } so a scene can
 * hand torn slips to fx.slips or strings.
 */
export function teleprinter(g, x, y, { w = 48, h = 40, lines = [], printAt = 0, rate = 14, tearAt = null, label = null, font = "vt323", paperW = null, body = "m", paper = "W", bracket = true, lamp = true, t = 0, seed = 1 } = {}) {
  x = Math.round(x);
  y = Math.round(y);
  const X0 = x - Math.floor(w / 2);
  if (bracket) {
    for (const bx of [X0 + 3, X0 + w - 5]) {
      const d = bx < x ? 1 : -1;
      g.rect(bx - 1, y + 3, 3, 12, "K");
      g.rect(bx, y + 3, 1, 11, "m");
      g.line(bx, y + 13, bx + d * 9, y + 4, "K");
      g.line(bx, y + 12, bx + d * 8, y + 4, "m");
    }
    g.rect(X0 - 4, y, w + 8, 4, "K");
    g.rect(X0 - 3, y + 1, w + 6, 2, "D");
    g.rect(X0 - 3, y + 1, w + 6, 1, lightOf("D"));
  }
  // timeline
  const plan = mtPrintPlan(lines, printAt, rate);
  const tears = (tearAt == null ? [] : Array.isArray(tearAt) ? tearAt : [tearAt]).filter((v) => v != null).sort((a, b) => a - b);
  const pastTears = tears.filter((v) => t >= v);
  const lastTear = pastTears.length ? pastTears[pastTears.length - 1] : -Infinity;
  const slips = [];
  let prev = -Infinity;
  for (const tv of pastTears) {
    slips.push({ at: tv, lines: lines.filter((_, i) => plan[i].en <= tv && plan[i].en > prev) });
    prev = tv;
  }
  let cur = -1;
  let curChars = 0;
  const shown = [];
  lines.forEach((l, i) => {
    if (t < plan[i].st || plan[i].en <= lastTear) return;
    const n = t >= plan[i].en ? l.length : Math.floor((t - plan[i].st) * rate);
    shown.push(l.slice(0, n));
    if (t < plan[i].en) {
      cur = i;
      curChars = n;
    }
  });
  const printing = cur >= 0;
  // proportions: a projecting keyboard deck, a body with the label plate, a rounded hood with a window
  const deckH = Math.max(7, Math.round(h * 0.17));
  const hoodH = Math.max(11, Math.round(h * 0.36));
  const ky = y - 2 - deckH;
  const bx0 = X0 + 4;
  const bw = w - 8;
  const hy = y - h + 4;
  const by = hy + hoodH;
  // feet and deck
  g.rect(X0 + 4, y - 2, 4, 2, "K");
  g.rect(X0 + w - 8, y - 2, 4, 2, "K");
  g.rect(X0, ky, w, deckH, "K");
  g.rect(X0 + 1, ky + 1, w - 2, deckH - 2, shadeOf(body));
  g.rect(X0 + 1, ky + 1, w - 2, 1, body);
  const kRows = Math.max(2, Math.floor((deckH - 3) / 2));
  for (let r = 0; r < kRows; r++) for (let k = X0 + 3 + (r % 2); k < X0 + w - 3; k += 2) g.px(k, ky + 3 + r * 2, r === kRows - 1 && k > X0 + w * 0.3 && k < X0 + w * 0.7 ? "w" : hash(seed, r, k, 3) < 0.08 ? "W" : "w");
  // body
  g.rect(bx0, by, bw, ky - by, "K");
  g.rect(bx0 + 1, by, bw - 2, ky - by, body);
  g.rect(bx0 + 1, by, 1, ky - by, lightOf(body));
  g.rect(bx0 + bw - 2, by, 1, ky - by, shadeOf(body));
  const ly = by + 2;
  const lw = bw - 12;
  const plateFits = ly + 7 <= ky - 1;
  if (plateFits) {
    g.rect(bx0 + 4, ly, lw, 7, "K");
    g.rect(bx0 + 5, ly + 1, lw - 2, 5, "b");
    if (label && mtVisW(label) <= lw - 4) mtText(g, label, bx0 + 4 + Math.floor((lw - mtVisW(label)) / 2), ly + 1, { color: "K" });
    else if (label) mtGreek(g, bx0 + 7, ly + 3, lw - 6, "K", seed, 2);
  }
  for (let vy = plateFits ? ly + 10 : by + 3; vy + 2 < ky - 1; vy += 3) g.rect(bx0 + 6, vy, bw - 12, 1, shadeOf(body));
  // hood: rounded, lighter enamel, with a glass window onto the platen
  const hx0 = bx0 - 1;
  const hw = bw + 2;
  g.rect(hx0 + 3, hy, hw - 6, 1, "K");
  g.rect(hx0 + 1, hy + 1, hw - 2, 2, "K");
  g.rect(hx0, hy + 3, hw, hoodH - 2, "K");
  const hood = lightOf(body);
  g.rect(hx0 + 3, hy + 1, hw - 6, 1, lightOf(hood));
  g.rect(hx0 + 2, hy + 2, hw - 4, 1, hood);
  g.rect(hx0 + 1, hy + 3, hw - 2, hoodH - 3, hood);
  g.rect(hx0 + 1, hy + hoodH - 1, hw - 2, 1, body);
  const wx = hx0 + 4;
  const wy = hy + 4;
  const ww = hw - 8;
  const wh = hoodH - 7;
  const pw = Math.min(paperW ?? Math.max(8, w - 18), w - 12);
  const px0 = x - Math.floor(pw / 2);
  g.rect(wx - 1, wy - 1, ww + 2, wh + 2, "K");
  g.rect(wx, wy, ww, wh, "a");
  // inside: paper over the roller, the line being printed, the head
  const rollY = wy + wh - 3;
  g.rect(wx, rollY, ww, 3, "c");
  g.rect(wx, rollY, ww, 1, "m");
  g.rect(Math.max(wx, px0), wy, Math.min(pw, ww), wh - 2, paper);
  const frac = printing ? curChars / Math.max(1, lines[cur].length) : 0;
  if (printing && curChars > 0) mtGreek(g, Math.max(wx, px0) + 1, rollY - 3, Math.max(2, Math.round((Math.min(pw, ww) - 3) * frac)), "a", seed + cur, cur);
  const hx = Math.max(wx, px0) + 1 + Math.round(frac * (Math.min(pw, ww) - 5));
  const chatter = printing && step(t, 15) % 2 ? 1 : 0;
  g.rect(hx - 1, rollY - 5 + chatter, 5, 4, "K");
  g.rect(hx, rollY - 4 + chatter, 3, 2, "w");
  g.px(hx, rollY - 4 + chatter, "W");
  for (let k = 0; k < Math.min(4, ww - 2); k++) g.px(wx + 1 + k, wy + 2 - Math.floor(k / 2), "h");
  // slit, paper rising out of the hood, tear bar
  const sy = hy;
  const useFont = font && shown.length && Math.max(...lines.map((l) => mtVisW(l, font))) <= pw - 4;
  const pitch = useFont ? MT_CAP[font] + 5 : 3;
  const feed = printing ? 0 : clamp((t - (plan[shown.length - 1]?.en ?? -1)) / 0.25, 0, 1);
  const paperLen = 4 + shown.length * pitch + Math.round(feed * 2);
  const ptop = sy - paperLen;
  const torn = lastTear > -Infinity;
  g.rect(px0 - 1, ptop, pw + 2, paperLen + 1, "K");
  g.rect(px0, ptop, pw, paperLen + 1, paper);
  g.rect(px0 + pw - 1, ptop, 1, paperLen + 1, shadeOf(paper));
  if (torn) for (let k = 0; k < pw; k += 2) g.px(px0 + k, ptop, "K");
  else {
    g.rect(px0, ptop, pw, 2, shadeOf(paper));
    if (hash(seed, step(t, 6), 8) < 0.3) g.px(px0 + pw - 1, ptop - 1, paper);
  }
  shown.forEach((l, k) => {
    const rowY = sy - 3 - (shown.length - 1 - k) * pitch - (useFont ? MT_CAP[font] : 1);
    if (!l) return;
    if (useFont) mtText(g, l, px0 + 2, rowY, { font, color: "K" });
    else {
      const frac2 = l.length / Math.max(1, ...lines.map((q) => q.length));
      mtGreek(g, px0 + 2, rowY, Math.max(2, Math.round((pw - 4) * Math.min(1, frac2))), "a", seed + k, k);
    }
  });
  for (let k = -1; k <= pw; k++) g.px(px0 + k, sy - 1, k % 2 ? "K" : "w");
  // pilot lamp on the hood
  if (lamp) {
    const lx = hx0 + hw - 4;
    const lyy = hy + 4;
    const on = printing ? step(t, 4) % 2 === 0 : true;
    if (on) g.opacity(0.4).ellipse(lx + 1, lyy + 1, 3.5, 3.5, "y");
    g.rect(lx, lyy, 2, 2, on ? "Y" : "x");
  }
  return { slit: [x, sy], head: [hx + 1, rollY - 3], printing, paperTop: ptop, slips };
}

// ------------------------------------------------------- calendar (back)

/**
 * The calendar's flip-over to its back face, used by props.calendar's
 * `back` option: the page turns on its hanger in four drawings (front
 * tilting away, edge-on, back coming round, back nearly flat), then rests on
 * the back: a parchment card (`paper`, default "b") with an optional
 * `title`, `lines` in silkscreen (wrapped) and `source` lines in nickel at
 * the foot (each greeks if it cannot fit).
 */
function mtCalendarTurn(g, x, y, w, h, f, back, drawFront) {
  const paperK = back.paper ?? "b";
  const drawBack = (o) => {
    o.rect(0, 0, w, h, "K");
    o.rect(1, 1, w - 2, h - 2, paperK);
    o.rect(1, h - 2, w - 2, 1, shadeOf(paperK));
    if (w >= 24 && h >= 24) o.frame(3, 4, w - 6, h - 7, shadeOf(paperK));
    const maxW = w - 10;
    let cy = 7;
    if (back.title) {
      if (mtVisW(back.title) <= maxW) mtText(o, back.title, Math.floor((w - mtVisW(back.title)) / 2), cy, { color: back.ink ?? "K" });
      else mtGreek(o, 5, cy + 2, maxW, "K", 3, 0);
      cy += 10;
    }
    const src = back.source ? (Array.isArray(back.source) ? back.source : [back.source]) : [];
    const srcLines = src.flatMap((s0) => (mtVisW(s0) <= maxW ? [s0] : wrapText(o, s0, maxW + 2, { font: "silkscreen" })));
    const srcH = srcLines.length * 8;
    const body = (back.lines || []).flatMap((l) => wrapText(o, l, maxW + 2, { font: "silkscreen" }));
    const fits = body.every((l) => mtVisW(l) <= maxW) && cy + body.length * 8 <= h - 6 - srcH;
    if (fits) body.forEach((l, i) => mtText(o, l, Math.floor((w - mtVisW(l)) / 2), cy + i * 8, { color: back.ink ?? "K" }));
    else for (let r = 0; cy + r * 3 < h - 8 - srcH; r++) mtGreek(o, 5, cy + r * 3, maxW, "K", 5, r);
    const srcFits = srcLines.every((l) => mtVisW(l) <= maxW);
    srcLines.forEach((l, i) => {
      const yy = h - 5 - srcH + i * 8;
      if (srcFits) mtText(o, l, Math.floor((w - mtVisW(l)) / 2), yy, { color: "m" });
      else mtGreek(o, 5, yy + 2, maxW, "m", 7, i);
    });
  };
  const d = f <= 0 ? -1 : f >= 1 ? 4 : Math.floor(f * 4);
  const fbF = offscreen(g, w, h, drawFront);
  const fbB = offscreen(g, w, h, drawBack);
  const H = [h, Math.round(h * 0.5), 2, Math.round(h * 0.45), Math.round(h * 0.85), h][d + 1];
  g.rect(x + 2, y + 3, w, Math.max(2, H), "a");
  if (d === 1) {
    g.rect(x, y, w, 2, "K");
    g.rect(x + 1, y, w - 2, 1, shadeOf(paperK));
    return;
  }
  const fb = d <= 0 ? fbF : fbB;
  mtRows(g, fb, x, y, 0, h, H);
  if (d >= 0 && d < 4) g.rect(x, y + H - 1, w, 1, "K");
}

meta.push(
  { name: "props.splitFlap", tags: ["props", "split-flap", "display", "counter", "text", "flip"], params: { chars: "string ('\\n' stacks lines in a word flap)", from: "string", flipAt: "s", rate: "drawings/s (12)", scale: "int", key: "face key", ink: "key", bg: "key", mode: "flip|freeze|tremble|slam", font: "silkscreen|pixelify", w: "px (word flap)", cellW: "px", cellH: "px", gap: "px", spins: "n", stagger: "s", freezeAt: "0-2", twitch: "0-1", frame: "bool", t: "s", seed: "int" },
    demo: { w: 150, h: 46, draw: (g, t) => {
      wallBg(g, 150, 46, "u");
      splitFlap(g, 6, 6, { chars: "NOV 3", from: "NOV 8", flipAt: 0.1, spins: 2, t });
      splitFlap(g, 6, 24, { chars: "2026", from: "2022", flipAt: 0.2, scale: 2, t, seed: 2 });
      splitFlap(g, 72, 6, { chars: "▼\n18", from: "▲\n4", flipAt: 0, w: 24, cellH: 16, key: "C", mode: "freeze", t: t + 0.4 });
      splitFlap(g, 104, 6, { chars: "▲ 2", w: 24, cellH: 10, key: "O", t });
    } } },
  { name: "props.flapBoard", tags: ["props", "split-flap", "board", "results", "data", "wall"], params: { scale: "1|2|4 (28x52 per unit)", header: "{ letter, key, shape, keys }", year: "int|string", main: "{ glyph: down|up, text, key, mode, from, flipAt, freezeAt }", sub: "{ glyph, text, key, hatch, from, flipAt }", flip: "{ at, stagger, spins }", slam: "s", crack: "0-1", glow: "0-1", tag: "string | enamelTag opts", preliminary: "bool", hook: "bool", frame: "key", accent: "key", hatchKey: "key", twitch: "0-1", t: "s", seed: "int" },
    demo: { w: 236, h: 76, draw: (g, t) => {
      wallBg(g, 236, 76, "u");
      flapBoard(g, 6, 6, { header: { letter: "A", key: "O" }, year: 1954, main: { glyph: "down", text: "18", key: "C" }, sub: { glyph: "down", text: "1", key: "C" }, tag: "TAG", t });
      flapBoard(g, 40, 6, { header: { letter: "B", key: "O" }, year: 1998, main: { glyph: "up", text: "4", key: "O" }, sub: { text: "0", key: "W" }, glow: 1, t, seed: 2 });
      flapBoard(g, 74, 6, { header: { keys: ["O", "C"] }, year: 1866, main: { key: "w" }, sub: { key: "w", hatch: true }, t, seed: 3 });
      flapBoard(g, 108, 6, { header: { letter: "A", key: "O" }, year: 1894, main: { glyph: "down", text: "125", key: "C" }, sub: { glyph: "up", text: "5", key: "O", hatch: true }, flip: { at: 0 }, crack: Math.max(0, t - 0.5) * 2, t, seed: 4 });
      flapBoard(g, 142, 6, { scale: 1, header: { letter: "A", key: "O" }, year: 2026, main: { glyph: "down", key: "C" }, sub: { glyph: "down", key: "C" }, preliminary: true, t, seed: 5 });
      flapBoard(g, 176, 6, { header: { letter: "B", key: "O" }, year: 1962, main: { glyph: "down", text: "4", key: "C", mode: "tremble", from: { glyph: "up", text: "4" }, flipAt: 0 }, sub: { glyph: "up", text: "3", key: "O" }, hook: true, t, seed: 6 });
    } } },
  { name: "props.enamelTag", tags: ["props", "tag", "label", "enamel", "text", "clue"], params: { lines: "[string]", rim: "key", chip: "key | { key, shape }", scale: "int", swing: "0-1", string: "px", hang: "string|clip|none", paper: "key", ink: "key", font: "silkscreen|pixelify", w: "px", h: "px", maxW: "px (wrap, else greek)", glint: "0-1 | null (auto)", turn: "0-1 (0.5 edge-on, 1 back)", at: "s (drop in)", wire: "key", t: "s", seed: "int" },
    demo: { w: 200, h: 46, draw: (g, t) => {
      wallBg(g, 200, 46, "u");
      g.rect(0, 0, 200, 2, "m");
      enamelTag(g, 58, 2, { lines: ["WON 6 YEARS AGO"], t });
      enamelTag(g, 156, 2, { lines: ["POLL · OCT 15-20 · 61%"], maxW: 80, chip: "O", t, seed: 2 });
      enamelTag(g, 58, 30, { lines: ["CALLED 8:23 PM"], hang: "clip", chip: { key: "C", shape: "square" }, t, seed: 3 });
      enamelTag(g, 124, 32, { lines: ["THE TAG"], hang: "none", turn: (t * 0.7) % 1, t, seed: 4 });
    } } },
  { name: "props.cameo", tags: ["props", "portrait", "silhouette", "cameo", "placard"], params: { w: "px (26)", h: "px (32)", hair: "short|parted|full|wavy|bald", volume: "-2..2", collar: "tie|bow|high|open|none", glasses: "bool", paper: "key", ink: "key", frame: "key | null", rim: "key (glasses)" },
    demo: { w: 166, h: 40, draw: (g) => {
      g.rect(0, 0, 166, 40, "W");
      ["short", "parted", "full", "wavy", "bald"].forEach((hair, i) => cameo(g, 4 + i * 32, 4, { hair, collar: ["tie", "bow", "high", "open", "tie"][i], glasses: i === 3 }));
    } } },
  { name: "props.placard", tags: ["props", "card", "label", "flown", "theatre", "text"], params: { w: "px (120)", h: "px (44)", lines: "[string | { text, font, scale, key }]", cameo: "cameo opts | true", chip: "key | { key, shape }", strings: "bool", stringTop: "y", at: "s (drop in)", age: "s", out: "s (fly out)", sway: "px", drop: "px", paper: "key", ink: "key", rivet: "key", wire: "key", align: "center|left", t: "s", seed: "int" },
    demo: { w: 280, h: 62, draw: (g, t) => {
      wallBg(g, 280, 62, "B");
      placard(g, 6, 12, { lines: ["THE TITLE", "A SECOND LINE"], cameo: { hair: "parted" }, chip: "O", at: 0, stringTop: 0, t });
      placard(g, 136, 12, { w: 136, h: 36, lines: ["CONGRESS", "THE LAWMAKERS"], at: 0.4, stringTop: 0, t, seed: 2 });
    } } },
  { name: "props.ticket", tags: ["props", "ticket", "stub", "legend", "theatre", "text"], params: { lines: "[string | { text, chip, at, key }]", w: "px (auto)", h: "px (auto)", punchAt: "s", next: "lines", punches: "[{ at, lines }]", at: "s (slide in)", paper: "key", ink: "key", rule: "key", t: "s", seed: "int" },
    demo: { w: 190, h: 40, draw: (g, t) => {
      wallBg(g, 190, 40, "N");
      ticket(g, 6, 6, { lines: [{ text: "YELLOW = FIRST ROLE", chip: "O" }, { text: "PARTY A", at: 0.2 }, { text: "MINT = SECOND ROLE", chip: { key: "C", shape: "square" } }], punchAt: 0.6, next: [{ text: "YELLOW = FIRST ROLE", chip: "O" }, { text: "PARTY B" }, { text: "MINT = SECOND ROLE", chip: { key: "C", shape: "square" } }], t });
    } } },
  { name: "props.ballot", tags: ["props", "ballot", "paper", "vote", "form"], params: { w: "px (60)", h: "px (80)", title: "string", lines: "[{ name, party }]", yesNo: "{ question, lamps: [0-1, 0-1] }", chip: "key | { key, shape }", glow: "0-1 | [per row]", marks: "[row]", blankLine: "bool", paper: "key", ink: "key", label: "key", t: "s", seed: "int" },
    demo: { w: 250, h: 120, draw: (g, t) => {
      tableBg(g, 250, 120);
      ballot(g, 6, 6, { t });
      ballot(g, 72, 6, { w: 100, h: 108, title: "BALLOT", lines: [{ name: null, party: "PARTY A" }, { name: null, party: "PARTY B" }, { name: null, party: "PARTY A" }], chip: "O", glow: [Math.min(1, t), 0, Math.min(1, t)], marks: [1], t });
      ballot(g, 178, 6, { w: 66, h: 80, yesNo: { question: "YES OR NO?", lamps: [t % 1 < 0.5 ? 1 : 0, t % 1 < 0.5 ? 0 : 1] }, t });
    } } },
  { name: "props.dial", tags: ["props", "toy", "dial", "gauge", "meter", "needle"], params: { value: "0-100", needle: "thumb|arrow", face: "key", body: "key", trim: "key", mark: "0-100", ticks: "n", toy: "bool", travel: "px", rail: "bool", twitch: "0-1", crack: "0-1", scale: "int", t: "s", seed: "int" },
    demo: { w: 120, h: 50, draw: (g, t) => {
      wallBg(g, 120, 50, "u");
      g.rect(0, 44, 120, 6, "n");
      dial(g, 26, 46, { value: 30 + t * 30, mark: 50, rail: true, travel: t * 20, t });
      dial(g, 82, 46, { value: 70, needle: "arrow", t, seed: 2 });
    } } },
  { name: "props.gauge", tags: ["props", "toy", "gauge", "tide", "post", "float"], params: { h: "px (48)", level: "0-1", labels: "{ top, bottom }", labelSide: "left|right", crack: "0-1", toy: "bool", travel: "px", rail: "bool", finial: "moon|ball|null", float: "key", floatLight: "key", post: "key", trim: "key", bob: "px", scale: "int", t: "s", seed: "int" },
    demo: { w: 110, h: 62, draw: (g, t) => {
      wallBg(g, 110, 62, "u");
      g.rect(0, 56, 110, 6, "n");
      gauge(g, 70, 58, { level: (t * 0.6) % 1, labels: { top: "HIGH", bottom: "LOW" }, crack: Math.max(0, t - 0.5) * 2, t });
    } } },
  { name: "props.seesaw", tags: ["props", "toy", "seesaw", "balance", "lever"], params: { w: "px (44)", tilt: "-1..1", left: "fn(g, cx, baseY, { t }) | { w, h, key, label } | { weights: [keys] }", right: "same", toy: "bool", travel: "px", rail: "bool", plank: "key", fulcrum: "key", creak: "0-1", scale: "int", t: "s", seed: "int" },
    demo: { w: 80, h: 50, draw: (g, t) => {
      wallBg(g, 80, 50, "u");
      g.rect(0, 44, 80, 6, "n");
      seesaw(g, 40, 46, { tilt: -0.7 + Math.min(1, t) * 0.7, left: { w: 14, h: 10, key: "b" }, right: { weights: ["C", "C", "C"].slice(0, 1 + Math.floor(Math.min(1, t) * 2.9)) }, t });
    } } },
  { name: "props.mugshotFrame", tags: ["props", "lineup", "frame", "stamp", "wall"], params: { w: "px (40)", h: "px (24)", scale: "int", stamps: "[{ text, at, key, crack }]", slots: "n", title: "string", key: "key", frame: "key", paper: "key", t: "s", seed: "int" },
    demo: { w: 160, h: 70, draw: (g, t) => {
      wallBg(g, 160, 70, "p");
      mugshotFrame(g, 6, 6, { stamps: [{ text: "OK", at: 0.2 }, { text: "?", at: 0.5 }], t });
      mugshotFrame(g, 6, 38, { stamps: [{ text: "✓", at: 0.3, crack: 0.7 }], slots: 2, t, seed: 2 });
      mugshotFrame(g, 52, 6, { scale: 2, w: 50, h: 28, title: "NUMBER 3", stamps: [{ text: "STAMPED", at: 0.4 }], slots: 1, t, seed: 3 });
    } } },
  { name: "props.heightChart", tags: ["props", "lineup", "wall", "chart", "ruler"], params: { w: "px", h: "px", step: "px (8)", key: "key", wall: "key | null", labels: "[string]", start: "n", inc: "n", major: "n", numbers: "both|left|right|none" },
    demo: { w: 100, h: 70, draw: (g) => heightChart(g, 0, 0, { w: 100, h: 70, wall: "p" }) } },
  { name: "props.clockRing", tags: ["props", "clock", "ring", "time", "label"], params: { r: "px (10-16)", label: "string", hand: "steps", steps: "n", ticks: "[s] (each advances the hand)", squash: "0-1", key: "key", ink: "key", handKey: "key", at: "s (fade in)", fade: "0-1", labelSide: "below|above", plate: "key", t: "s", seed: "int" },
    demo: { w: 120, h: 56, draw: (g, t) => {
      wallBg(g, 120, 56, "B");
      g.ellipse(60, 64, 56, 40, "H");
      clockRing(g, 34, 22, { r: 12, label: "2-STEP", ticks: [0.5], at: 0, t });
      clockRing(g, 86, 24, { r: 14, label: "6-STEP", steps: 6, hand: 2, squash: 0.85, t });
    } } },
  { name: "props.teleprinter", tags: ["props", "teleprinter", "wire", "machine", "paper", "print"], params: { w: "px (48)", h: "px (40)", lines: "[string]", printAt: "s", rate: "chars/s", tearAt: "s | [s]", label: "string", font: "vt323 (greek when too narrow)", paperW: "px", body: "key", paper: "key", bracket: "bool", lamp: "bool", t: "s", seed: "int" },
    demo: { w: 170, h: 90, draw: (g, t) => {
      wallBg(g, 170, 90, "u");
      teleprinter(g, 34, 66, { lines: ["LINE ONE", "LINE TWO", "THREE"], printAt: 0, rate: 20, label: "WIRE", t: t * 1.4 });
      teleprinter(g, 116, 72, { w: 88, h: 52, paperW: 76, lines: ["AB 8:23", "CD 9:10"], printAt: 0, rate: 14, tearAt: [0.85], label: "THE WIRE", t });
    } } },
);

// ---------------------------------------------------------------------------
// Walking seats (appended 2026-11-06, kit v2 "capitol"): a chair or desk that
// stands up on two little legs and waddles off, and a crowd of them (one per
// seat) along a path, with the exact count on the leader's placard. Code in
// ./seats.js.
export { walkingChair, chairCrowd, pathAt, pathLength } from "./seats.js";
import { meta as seatsMeta } from "./seats.js";
meta.push(...seatsMeta);

// Sets (2026-11, films/lab/midterms v2, builder "sets"): a TV studio and its
// parts, a polling place (booth, ballot box, gym/library hall, the line of
// voters), a report card, a pigeon and a dog, gilt frames and a portrait
// hall, an office with a window. Code and catalogue entries in ./sets.js
// (listed by kit/index.js).
export { tvStudio, tvStudioLayout, wallScreen, newsTicker, studioCamera, anchorDesk, votingBooth, ballotBox, voterLine, dog, pollingPlace, pollingInterior, reportCard, pigeon, giltFrame, portraitHall, office } from "./sets.js";

// Rosette badge (2026-11-06, kit v2, builder g1): pins itself on with a bounce,
// flips edge-on and swaps, or goes blank. Code in ./badge.js.
export { rosette } from "./badge.js";
import { meta as badgeMeta } from "./badge.js";
meta.push(...badgeMeta);
