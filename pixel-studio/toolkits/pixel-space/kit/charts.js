// Charts drawn into the world: a column meter, raining coins that stack,
// physical bar charts under a cloth, unit grids, pies, odometer counters and
// a paper timeline ribbon. Pure, seeded, t-aware; palette keys only.
// Data keys follow the house roles: O "ours" (data 1), C "theirs" (data 2),
// R the alarm, G/t money that helps. Every number also carries a label.

import { hash } from "../runtime/rng.js";
import { step } from "../runtime/clock.js";
import { BAYER8 } from "../runtime/bayer.js";
import { token } from "./map.js";

const clamp01 = (u) => (u < 0 ? 0 : u > 1 ? 1 : u);
const smooth = (u) => {
  const v = clamp01(u);
  return v * v * (3 - 2 * v);
};
const outBack = (u) => {
  const v = clamp01(u);
  const c = 1.70158;
  return 1 + (c + 1) * (v - 1) ** 3 + c * (v - 1) ** 2;
};
const dith = (x, y, u) => BAYER8[((y & 7) << 3) | (x & 7)] < u * 64;
// lighter / darker partner of a data key (for shading without new colours)
const LIGHT = { O: "l", C: "h", R: "k", G: "L", Y: "l", H: "e", P: "k", D: "y", W: "W", w: "W", m: "w" };
const DARK = { O: "o", C: "i", R: "r", G: "t", Y: "y", H: "E", P: "u", D: "d", W: "w", w: "m", m: "c", L: "G", k: "R" };
const light = (k) => LIGHT[k] || k;
const dark = (k) => DARK[k] || "K";

function centreText(g, str, cx, y, font, color) {
  g.text(str, Math.round(cx), Math.round(y), { font, color, align: "center" });
}

/** A paper tag with lines of silkscreen text; (x, y) is the string's hook. Returns its box. */
function tagSize(g, lines) {
  const ls = Array.isArray(lines) ? lines : String(lines).split("\n");
  return [Math.max(...ls.map((l) => g.measure(l, { font: "silkscreen" }).w)) + 8, ls.length * 8 + 5, ls];
}

// align "left": the tag hangs to the right of (x, y); "right": to its left
// (its right edge under x), for a gauge standing at the frame's right edge.
function tag(g, x, y, lines, { t = 0, paper = "W", ink = "K", string = "m", drop = 6, sway = true, align = "left", from = null } = {}) {
  const [w, h, ls] = tagSize(g, lines);
  const dx = sway ? [0, 1, 1, 0, 0, -1, -1, 0][((step(t, 4) % 8) + 8) % 8] : 0;
  const tx = align === "right" ? Math.round(x + dx - w + 3) : Math.round(x + dx - 3);
  const ty = Math.round(y + drop);
  const [sx, sy] = from || [x, y];
  g.line(sx, sy, align === "right" ? tx + w - 4 : tx + 3, ty, string);
  g.rect(tx + 1, ty + 1, w, h, "K");
  g.rect(tx, ty, w, h, paper);
  g.frame(tx, ty, w, h, ink);
  g.px(tx + 3, ty + 2, ink);
  ls.forEach((l, i) => g.text(l, tx + 5, ty + 3 + i * 8, { font: "silkscreen", color: ink }));
  return [tx, ty, w, h];
}

/**
 * Brass-and-glass column gauge standing with its base centred on (x, y).
 * `value` of `max` fills the tube in `key` (the caller eases value); the
 * surface sloshes 1 px on a 10 fps step and bubbles rise. Scale plate with
 * ticks every `ticks` (numbers in silkscreen), an optional `target` notch,
 * and `label` on a paper tag hanging from the cap (string, "\n" or array).
 * Default size 40 x 140.
 */
export function meter(g, x, y, { h = 120, max = 20, value = 0, ticks = 5, key = "R", label = null, labelSide = "auto", target = null, t = 0, seed = 1, brass = "y", plate = "W" } = {}) {
  x = Math.round(x);
  y = Math.round(y);
  const tubeW = 10;
  const top = y - 10 - h; // tube top (inside the cap)
  const tubeX = x - 2;
  const base = y - 10;
  // plate: wide enough for the longest scale number (right-aligned at tubeX - 5)
  let numW = 0;
  for (let v = 0; v <= max + 1e-9; v += ticks) numW = Math.max(numW, g.measure(String(Math.round(v)), { font: "silkscreen" }).w);
  const plateL = Math.min(x - 18, tubeX - 6 - numW - 2);
  g.rect(plateL - 1, top - 2, x + 11 - plateL, h + 6, "K");
  g.rect(plateL, top - 1, x + 10 - plateL, h + 4, plate);
  // ticks and numbers
  for (let v = 0; v <= max + 1e-9; v += 1) {
    const ty = Math.round(base - 1 - (v / max) * (h - 2));
    const major = Math.abs(v / ticks - Math.round(v / ticks)) < 1e-9;
    g.rect(tubeX - (major ? 4 : 2), ty, major ? 4 : 2, 1, "K");
    if (major) g.text(String(Math.round(v)), tubeX - 5, ty - 2, { font: "silkscreen", color: "K", align: "right" });
  }
  // tube: ink, dark glass, liquid
  g.rect(tubeX - 1, top - 1, tubeW + 2, h + 2, "K");
  g.rect(tubeX, top, tubeW, h, "a");
  const lvl = Math.max(0, Math.min(1, value / max)) * (h - 2);
  const st = step(t, 10);
  for (let c = 0; c < tubeW; c++) {
    const wob = value > 0 ? Math.round(Math.sin(st * 0.9 + c * 0.8 + seed) * 0.6) : 0;
    const colTop = Math.round(base - lvl) + wob;
    const hh = base - colTop;
    if (hh <= 0) continue;
    const k = c === 0 || c === 1 ? light(key) : c >= tubeW - 2 ? dark(key) : key;
    g.rect(tubeX + c, colTop, 1, hh, k);
    g.px(tubeX + c, colTop, light(key));
  }
  // bubbles rising in the liquid
  if (lvl > 6) {
    for (let i = 0; i < 4; i++) {
      const per = 1.6 + hash(seed, i) * 1.2;
      const u = (((t + hash(seed, i, 1) * per) % per) + per) % per / per;
      const by = Math.round(base - 2 - u * (lvl - 4));
      g.px(tubeX + 3 + Math.floor(hash(seed, i, 2) * 4) + (step(t, 6) + i) % 2, by, light(key));
    }
  }
  // glass glint
  g.rect(tubeX + 2, top + 2, 1, Math.max(0, h - 6), "h");
  if (target != null) {
    const ty = Math.round(base - 1 - (target / max) * (h - 2));
    const on = step(t, 3) % 2 === 0;
    g.poly([[tubeX + tubeW + 1, ty], [tubeX + tubeW + 5, ty - 3], [tubeX + tubeW + 5, ty + 3]], on ? "Y" : "y");
  }
  // brass cap and base
  g.rect(tubeX - 4, top - 6, tubeW + 8, 6, "K");
  g.rect(tubeX - 3, top - 5, tubeW + 6, 4, brass);
  g.rect(tubeX - 3, top - 5, tubeW + 6, 1, "l");
  const bl = Math.min(x - 20, plateL - 2);
  g.rect(bl, base, x + 20 - bl, 10, "K");
  g.rect(bl + 1, base + 1, x + 18 - bl, 8, brass);
  g.rect(bl + 1, base + 1, x + 18 - bl, 1, "l");
  g.rect(bl + 1, base + 7, x + 18 - bl, 2, dark(brass));
  if (label) {
    // The tag hangs right of the cap, or left of the plate when it would
    // run off the frame (labelSide "auto"), e.g. a gauge on a table's right edge.
    const [lw] = tagSize(g, label);
    const right = labelSide === "right" || (labelSide === "auto" && !(tubeX + tubeW + lw + 2 > g.width && plateL - lw - 4 >= 0));
    if (right) tag(g, tubeX + tubeW + 3, top - 3, label, { t, drop: 8 });
    else tag(g, plateL - 3, top - 3, label, { t, drop: 8, align: "right", from: [tubeX, top - 3] });
  }
}

/**
 * Coins raining on arcs into `target` [x, y, w, h]. Coin i drops at
 * start + i / rate from a seeded point along `area` [x, y, w, h], spinning
 * (face width steps at 12 fps). Kinds whose `sticks` is true land on the
 * stacks inside the target (columns of edge-on coins, 2 px each); the others
 * hit the top, bounce away and dither out. kinds: [{ key, rim, glyph,
 * sticks, weight }]. size 5 or 9 (9 shows the glyph).
 */
export function coins(g, { t = 0, seed = 1, area = [0, 0, 100, 10], count = 30, rate = 6, start = 0, kinds = null, target = [40, 60, 20, 40], size = 7, gravity = 320 } = {}) {
  const K = kinds || [
    { key: "w", rim: "m" },
    { key: "D", rim: "d" },
    { key: "b", rim: "j" },
    { key: "G", rim: "t", glyph: "$", sticks: true, weight: 1.5 },
  ];
  const total = K.reduce((s, k) => s + (k.weight || 1), 0);
  const kindOf = (i) => {
    let u = hash(seed, i, 9) * total;
    for (const k of K) if ((u -= k.weight || 1) < 0) return k;
    return K[K.length - 1];
  };
  const [tx, ty, tw, th] = target;
  const cols = Math.max(1, Math.floor((tw + 1) / (size + 1)));
  const floor = ty + th;
  let sticky = 0;
  const stacks = new Array(cols).fill(0); // coins per column at time t
  const flying = [];
  for (let i = 0; i < count; i++) {
    const kd = kindOf(i);
    const t0 = start + i / rate + hash(seed, i, 1) * (0.6 / rate);
    const x0 = area[0] + hash(seed, i, 2) * area[2];
    const y0 = area[1] + hash(seed, i, 3) * area[3];
    const col = kd.sticks ? sticky % cols : Math.floor(hash(seed, i, 4) * cols);
    const row = kd.sticks ? Math.floor(sticky / cols) : 0;
    if (kd.sticks) sticky++;
    const landX = tx + col * (size + 1) + size / 2;
    const landY = kd.sticks ? floor - row * 2 - 2 : floor - Math.min(th, Math.ceil(sticky / cols) * 2) - 2;
    const fall = Math.sqrt((2 * Math.max(4, landY - y0)) / gravity);
    const age = t - t0;
    if (age < 0) continue;
    if (age < fall) {
      const u = age / fall;
      flying.push({ x: x0 + (landX - x0) * u, y: y0 + 0.5 * gravity * age * age, kd, i, a: 1 });
    } else if (kd.sticks) stacks[col]++;
    else {
      const b = age - fall;
      if (b > 1.1) continue;
      const dir = hash(seed, i, 5) < 0.5 ? -1 : 1;
      flying.push({ x: landX + dir * 55 * b, y: landY - 70 * b + 0.5 * gravity * b * b, kd, i, a: 1 - b / 1.1 });
    }
  }
  // stacks: edge-on coins with ink sides
  for (let c = 0; c < cols; c++) {
    const n = Math.min(stacks[c], Math.floor(th / 2));
    if (!n) continue;
    const kd = K.find((k) => k.sticks) || K[0];
    const cx = tx + c * (size + 1);
    const top = floor - n * 2;
    g.rect(cx - 1, top - 1, size + 2, n * 2 + 1, "K");
    for (let j = 0; j < n; j++) {
      const yy = floor - (j + 1) * 2;
      g.rect(cx, yy, size, 1, kd.key);
      g.rect(cx, yy + 1, size, 1, kd.rim);
    }
    g.rect(cx + 1, top, size - 2, 1, light(kd.key));
  }
  // coins in flight: spinning faces
  for (const f of flying) {
    const gg = f.a < 1 ? g.opacity(f.a) : g;
    const ph = (step(t, 12) + f.i * 3) % 4;
    const fw = [size, size - 2, 1, size - 2][ph];
    const X = Math.round(f.x - fw / 2);
    const Y = Math.round(f.y - size / 2);
    const { key, rim } = f.kd;
    if (fw <= 1) {
      gg.rect(X - 1, Y, 3, size, "K");
      gg.rect(X, Y + 1, 1, size - 2, rim);
      continue;
    }
    const r = size / 2;
    gg.ellipse(X + fw / 2, Y + r, fw / 2 + 1, r + 1, "K");
    gg.ellipse(X + fw / 2, Y + r, fw / 2, r, rim);
    gg.ellipse(X + fw / 2, Y + r, Math.max(0.6, fw / 2 - 1), r - 1, key);
    if (fw === size && size >= 7) {
      gg.px(X + 2, Y + 2, light(key));
      if (f.kd.glyph && size >= 9) gg.text(f.kd.glyph, X + Math.floor(size / 2) - 2, Y + 2, { font: "silkscreen", color: rim });
      else if (f.kd.glyph) gg.rect(X + Math.floor(size / 2), Y + 2, 1, size - 4, rim);
    }
  }
}

/** Tiny car unit embossed in a bar (7 x 3). */
function unitCar(g, x, y, k) {
  g.rect(x + 1, y, 3, 1, k);
  g.rect(x, y + 1, 7, 1, k);
  g.px(x + 1, y + 2, k);
  g.px(x + 5, y + 2, k);
}

/**
 * Physical bar chart in a w x h box, top-left (x, y): bars stand on a wooden
 * plank whose front carries the labels. series [{ label, value, key, tag }]:
 * `key` (default `key`, or `other` for series[i].other) fills a bar; stack
 * "units" embosses rows of tiny cars, "solid" a plain bar. reveal 0-1 grows
 * the bars left to right; covered 0-1 is a draped `cloth` over them, pulled
 * off to the right as it falls to 0 (rippling on 10 fps). highlight: index
 * of a bar with a pulsing accent frame. tags float above bars.
 * style "lamps" (option, 2026-11): each bar is a rack of lamps lit from the
 * bottom (per, lampCols, lampPitch, off; magnitudes, so put a sign in `tag`).
 */
export function bars(g, x, y, {
  w = 300, h = 160, series = [], max = null, key = "O", other = "C", stack = "units",
  covered = 0, cloth = "P", clothShade = "u", clothLight = "k", reveal = 1, highlight = null, labels = true, t = 0, seed = 1,
  style = null, per = null, off = "a", lampPitch = 4, lampCols = 3,
} = {}) {
  x = Math.round(x);
  y = Math.round(y);
  const n = series.length || 1;
  const M = max || Math.max(1, ...series.map((s) => s.value));
  const plankY = y + h - 11;
  const avail = plankY - y - 14;
  const slot = w / n;
  const bw = Math.max(6, Math.round(Math.min(slot * 0.64, 40)));
  const centres = series.map((_, i) => Math.round(x + slot * (i + 0.5)));
  const heights = series.map((s, i) => {
    const grow = smooth((reveal * (n + 2) - i) / 2.5);
    return Math.round((s.value / M) * avail * grow);
  });
  // bars
  const lampM = style === "lamps" ? max || Math.max(1, ...series.map((s) => Math.abs(s.value || 0))) : 0;
  series.forEach((s, i) => {
    if (style === "lamps") {
      // style "lamps" (2026-11): a lamp rack per bar, see lampRack below
      lampRack(g, centres[i], plankY, avail, bw, s, i, { M: lampM, grow: smooth((reveal * (n + 2) - i) / 2.5), key: s.other ? other : key, off, per, t, seed, highlight, pitch: lampPitch, colsCap: lampCols || 99 });
      return;
    }
    const bh = heights[i];
    if (bh < 1) return;
    const k = s.key || (s.other ? other : key);
    const bx = centres[i] - Math.floor(bw / 2);
    const by = plankY - bh;
    if (highlight === i && step(t, 4) % 2 === 0) g.frame(bx - 3, by - 3, bw + 6, bh + 4, "Y");
    g.rect(bx - 1, by - 1, bw + 2, bh + 1, "K");
    g.rect(bx, by, bw, bh, k);
    g.rect(bx, by, 1, bh, light(k));
    g.rect(bx + bw - 1, by, 1, bh, dark(k));
    if (stack === "units") {
      for (let r = 0; (r + 1) * 5 <= bh - 1; r++) {
        const yy = plankY - (r + 1) * 5;
        const off = r % 2 ? 4 : 1;
        for (let cx = bx + off; cx + 7 <= bx + bw - 1; cx += 8) unitCar(g, cx, yy + 1, dark(k));
      }
    }
    g.rect(bx, by, bw, 1, light(k));
    if (s.tag && heights[i] > 0 && covered < 0.5) {
      const m = g.measure(s.tag, { font: "silkscreen" });
      const tx = centres[i] - Math.floor(m.w / 2) - 3;
      const ty = by - 13;
      g.rect(tx, ty, m.w + 6, 10, "K");
      g.text(s.tag, tx + 3, ty + 2, { font: "silkscreen", color: "W" });
    }
  });
  // plank
  g.rect(x - 4, plankY, w + 8, 11, "K");
  g.rect(x - 3, plankY + 1, w + 6, 9, "D");
  g.rect(x - 3, plankY + 1, w + 6, 1, light("D"));
  g.rect(x - 3, plankY + 9, w + 6, 1, "d");
  if (labels) series.forEach((s, i) => centreText(g, s.label, centres[i], plankY + 3, "silkscreen", "W"));
  // the cloth
  if (covered > 0) {
    const pull = 1 - covered;
    const L = Math.round(x - 6 + pull * (w + 30));
    const Rr = x + w + 6 + Math.round(pull * 60);
    const st = step(t, 10);
    const prof = (cx) => {
      let hp = 6;
      series.forEach((_, i) => {
        const d = Math.abs(cx - centres[i]) - bw / 2;
        const f = d <= 1 ? 1 : Math.max(0, 1 - d / (slot * 0.9));
        hp = Math.max(hp, (heights[i] + 4) * (0.45 + 0.55 * f));
      });
      return hp + Math.sin(cx * 0.35 + st * 0.7) * (pull > 0 ? 1.5 : 0.6);
    };
    for (let cx = L; cx <= Rr; cx++) {
      const top = Math.round(plankY - prof(cx) - (pull > 0 ? Math.max(0, (cx - L) * 0.06) : 0));
      const bot = plankY + 10;
      g.rect(cx, top, 1, bot - top, cloth);
      g.px(cx, top, "K");
      g.px(cx, top + 1, clothLight);
      const fold = Math.sin(cx * 0.45 + hash(seed, 1) * 6 + st * 0.15 * (pull > 0 ? 3 : 1));
      if (fold > 0.82) g.rect(cx, top + 3, 1, bot - top - 3, clothShade);
      else if (fold < -0.9) g.rect(cx, top + 3, 1, bot - top - 3, clothLight);
    }
    g.rect(L - 1, Math.round(plankY - prof(L)) , 1, Math.round(prof(L)) + 11, "K");
    g.rect(L, plankY + 10, Rr - L + 1, 1, "K");
  }
}

// unit icons: 8 x 5 car (B body, w glass) and a 6 x 6 square
const UNIT_CAR = ["..KKKK..", ".KBwwBK.", "KBBBBBBK", "KBBBBBBK", ".KK..KK."];

/**
 * n of `of` as a grid of units (cols per row, top-left (x, y)): cars 8 x 5 or
 * squares 6 x 6. As reveal rises 0 -> 1 the n units turn `on` in seeded
 * order (each pops: a 1 px hop and a `flash` frame); the rest stay `off`.
 */
export function unitGrid(g, x, y, { n = 0, of = 100, cols = 10, cell = "car", on = "R", off = "w", flash = "l", order = "seeded", t = 0, seed = 1, reveal = 1, gapX = 2, gapY = 2 } = {}) {
  const cw = cell === "car" ? 8 : 6;
  const chh = cell === "car" ? 5 : 6;
  const ranks = Array.from({ length: of }, (_, i) => i);
  if (order === "seeded") ranks.sort((a, b) => hash(seed, a) - hash(seed, b) || a - b);
  const rankOf = new Int32Array(of);
  ranks.forEach((cellIdx, r) => (rankOf[cellIdx] = r));
  const lit = reveal * n;
  for (let i = 0; i < of; i++) {
    const r = rankOf[i];
    const X = x + (i % cols) * (cw + gapX);
    const Y = y + Math.floor(i / cols) * (chh + gapY);
    const isOn = r < n && r < lit;
    const fresh = isOn && lit - r < 1.2 && lit < n + 1;
    const k = isOn ? (fresh && lit - r < 0.5 ? flash : on) : off;
    const hop = fresh ? -1 : 0;
    if (cell === "car") g.sprite(UNIT_CAR.map((row) => row.replace(/B/g, k).replace(/w/g, isOn ? light(on) : "h")), X, Y + hop);
    else {
      g.rect(X, Y + hop, cw, chh, "K");
      g.rect(X + 1, Y + 1 + hop, cw - 2, chh - 2, k);
      g.px(X + 1, Y + 1 + hop, light(k));
    }
  }
}

/**
 * Pie on a short drum (`depth` px), centred (cx, cy), radius r. slices
 * [{ value, key }] clockwise from 12 o'clock. grey: index or { index: 0-1 }
 * dithers a slice to grey. pulse: { index, u } swells a slice 2 px on a sine.
 * slide: { index, u 0-1, lift = 6, to: [dx, dy] }: the slice lifts out along
 * its bisector, then slides by `to`, leaving its gap.
 */
export function pie(g, cx, cy, r, { slices = [], grey = null, pulse = null, slide = null, t = 0, depth = 3, edge = "K", greyKey = "m", greyLight = "w" } = {}) {
  const total = slices.reduce((s, v) => s + v.value, 0) || 1;
  const bounds = [];
  let acc = 0;
  for (const s of slices) {
    bounds.push([acc / total, (acc + s.value) / total]);
    acc += s.value;
  }
  const greyU = (i) => (grey == null ? 0 : typeof grey === "number" ? (grey === i ? 1 : 0) : grey[i] || 0);
  const sliceAt = (dx, dy) => {
    let a = Math.atan2(dx, -dy) / (Math.PI * 2);
    if (a < 0) a += 1;
    for (let i = 0; i < bounds.length; i++) if (a >= bounds[i][0] && a < bounds[i][1]) return i;
    return bounds.length - 1;
  };
  const rad = (i) => r + (pulse && pulse.index === i ? Math.round((0.5 + 0.5 * Math.sin(t * 6)) * 2 * (pulse.u ?? 1)) : 0);
  const offset = (i) => {
    if (!slide || slide.index !== i) return [0, 0];
    const mid = ((bounds[i][0] + bounds[i][1]) / 2) * Math.PI * 2;
    const L = (slide.lift ?? 6) * smooth(slide.u / 0.3);
    const v = smooth((slide.u - 0.3) / 0.7);
    const to = slide.to || [0, 0];
    return [Math.round(Math.sin(mid) * L + to[0] * v), Math.round(-Math.cos(mid) * L + to[1] * v)];
  };
  const keyOf = (i, X, Y, top) => {
    const k = slices[i].key;
    const gu = greyU(i);
    if (gu > 0 && dith(X, Y, gu)) return (X + Y) % 2 ? greyKey : top ? greyLight : greyKey;
    return top ? k : dark(k);
  };
  const draw = (only) => {
    const R = r + 3;
    for (let d = depth; d >= 0; d--) {
      for (let yy = -R; yy <= R; yy++) {
        for (let xx = -R; xx <= R; xx++) {
          const i = sliceAt(xx + 0.5, yy + 0.5);
          if (only != null ? i !== only : slide && slide.index === i && slide.u > 0) continue;
          const rr = rad(i);
          if ((xx + 0.5) ** 2 + (yy + 0.5) ** 2 > rr * rr) continue;
          const [ox, oy] = offset(i);
          const X = Math.round(cx) + xx + ox;
          const Y = Math.round(cy) + yy + oy + d;
          if (d > 0) {
            // drum side: only the lower rim shows
            if (yy < 0) continue;
            g.px(X, Y, d === depth || (xx + 0.5) ** 2 + (yy + 1.5) ** 2 <= rr * rr ? edge : keyOf(i, X, Y, false));
            continue;
          }
          const inside = (ax, ay) => {
            if ((ax + 0.5) ** 2 + (ay + 0.5) ** 2 > rad(sliceAt(ax + 0.5, ay + 0.5)) ** 2) return false;
            return sliceAt(ax + 0.5, ay + 0.5) === i;
          };
          const e = !inside(xx + 1, yy) || !inside(xx - 1, yy) || !inside(xx, yy + 1) || !inside(xx, yy - 1);
          g.px(X, Y, e ? edge : keyOf(i, X, Y, true));
        }
      }
    }
  };
  draw(null);
  if (slide && slide.u > 0) draw(slide.index);
  // a highlight arc on the lit (upper left) rim
  for (let a = 200; a <= 250; a += 6) {
    const rr = r - 2;
    const X = Math.round(cx + Math.cos((a * Math.PI) / 180) * rr);
    const Y = Math.round(cy + Math.sin((a * Math.PI) / 180) * rr);
    const i = sliceAt(X - cx + 0.5, Y - cy + 0.5);
    if (!(slide && slide.index === i && slide.u > 0) && !greyU(i)) g.px(X, Y, light(slices[i].key));
  }
}

/**
 * Odometer counter, top-left (x, y): `digits` drums, each rolling to the
 * next digit as the lower digits pass 9 (a fractional value rolls the units
 * drum). Thousands separators between drums; leading zeros dim. `scale`
 * multiplies the silkscreen digits.
 */
export function counter(g, x, y, { value = 0, digits = 6, font = "silkscreen", scale = 2, key = "W", bg = "K", frame = "m", dim = "c", sep = ",", t = 0 } = {}) {
  const m = g.measure("0", { font, scale });
  const cw = m.w + 2 * scale + 2;
  const ch = m.h + 2 * scale + 1;
  const sepW = sep ? 2 * scale + 1 : 0;
  const nSep = sep ? Math.floor((digits - 1) / 3) : 0;
  const W = digits * cw + nSep * sepW + 4;
  x = Math.round(x);
  y = Math.round(y);
  g.rect(x, y, W, ch + 4, "K");
  g.frame(x, y, W, ch + 4, frame);
  const v = Math.max(0, value);
  const lead = Math.max(1, String(Math.floor(v)).length);
  let px = x + 2;
  for (let p = digits - 1; p >= 0; p--) {
    const unit = 10 ** p;
    const d = Math.floor(v / unit) % 10;
    const lower = v % unit;
    const frac = p === 0 ? v % 1 : Math.max(0, lower - (unit - 1));
    const cx = px;
    const cy = y + 2;
    const cell = g.clip(cx, cy, cw, ch);
    cell.rect(cx, cy, cw, ch, bg);
    const off = Math.round(frac * ch);
    const col = p >= lead ? dim : key;
    cell.text(String(d), cx + scale + 1, cy + scale - off, { font, scale, color: col });
    cell.text(String((d + 1) % 10), cx + scale + 1, cy + scale - off + ch, { font, scale, color: p >= lead && d === 9 ? key : col });
    cell.rect(cx, cy, cw, 1, "a");
    cell.rect(cx, cy + ch - 1, cw, 1, "a");
    px += cw;
    if (sep && p > 0 && p % 3 === 0) {
      g.text(sep, px + Math.floor((sepW - g.measure(sep, { font, scale }).w) / 2), y + 2 + scale, { font, scale, color: p >= lead ? dim : key });
      px += sepW;
    }
  }
  return { w: W, h: ch + 4 };
}

/**
 * A paper timeline ribbon, top-left (x, y), `w` px long for dates from..to.
 * unroll 0-1 unrolls it left to right with a turning paper roll at the end;
 * year ticks every `ticks`, labelled every `labelEvery`. pins [{ at, label,
 * key }] drop in with a bounce as the paper reaches them. cursor: a date
 * where a little car drives along the ribbon (past `to`, it drives off).
 */
export function timeline(g, x, y, { w = 400, from = 1980, to = 2010, pins = [], unroll = 1, cursor = null, ticks = 1, labelEvery = 5, t = 0, h = 14, paper = "W", shade = "w", carKey = "H" } = {}) {
  x = Math.round(x);
  y = Math.round(y);
  const L = Math.round(w * clamp01(unroll));
  const X = (d) => x + ((d - from) / (to - from)) * w;
  if (L > 0) {
    g.rect(x - 1, y - 1, L + 1, h + 2, "K");
    g.rect(x, y, L, h, paper);
    g.rect(x, y + h - 2, L, 2, shade);
    for (let d = Math.ceil(from / ticks) * ticks; d <= to + 1e-9; d += ticks) {
      const tx = Math.round(X(d));
      if (tx > x + L - 3) break;
      const big = Math.abs(d / labelEvery - Math.round(d / labelEvery)) < 1e-9;
      g.rect(tx, y + h - (big ? 5 : 3), 1, big ? 5 : 3, "K");
      if (big && tx + 12 < x + L) {
        const lw = g.measure(String(d), { font: "silkscreen" }).w;
        const lx = tx - Math.floor(lw / 2);
        if (lx >= x + 2) g.text(String(d), lx, y + 2, { font: "silkscreen", color: "K" });
      }
    }
  }
  // the roll at the paper's end: a cylinder that turns as it unrolls
  if (unroll < 1) {
    const rx = x + L;
    const ry = 3 + Math.round((1 - unroll) * 3);
    const rcy = y + h / 2;
    g.ellipse(rx, rcy, ry + 2, h / 2 + 2, "K");
    g.ellipse(rx, rcy, ry + 1, h / 2 + 1, paper);
    g.rect(Math.round(rx) - ry, Math.round(rcy + h / 2 - 1), 2 * ry + 1, 1, shade);
    const turn = Math.floor(L / 3) % 4;
    for (let i = 0; i < 3; i++) g.px(Math.round(rx) - 1 + ((turn + i) % 3), Math.round(rcy) - 3 + i * 3, shade);
    g.ellipse(rx, rcy, 1.5, 2.5, "K");
  }
  // pins
  for (const p of pins) {
    const px = Math.round(X(p.at));
    const age = (x + L - px) / 30;
    if (age <= 0) continue;
    const drop = Math.round((1 - outBack(age)) * -18);
    const key = p.key || "R";
    const hy = y - 9 + drop;
    g.rect(px, hy + 3, 1, y + 4 - (hy + 3), "K");
    g.ellipse(px + 0.5, hy + 0.5, 3.5, 3.5, "K");
    g.ellipse(px + 0.5, hy + 0.5, 2.5, 2.5, key);
    g.px(px - 1, hy - 1, light(key));
    if (p.label && age > 0.6) {
      const m = g.measure(p.label, { font: "silkscreen" });
      const lx = px - Math.floor(m.w / 2) - 3;
      const ly = hy - 16;
      g.rect(lx, ly, m.w + 6, 10, "K");
      g.text(p.label, lx + 3, ly + 2, { font: "silkscreen", color: "W" });
      g.px(px, ly + 10, "K");
    }
  }
  if (cursor != null) {
    const cx = X(cursor);
    token(g, cx, y - 3, { kind: "car", key: carKey, t, seed: 5 });
  }
}

// meta: catalogue for the kit gallery (toolkits/pixel-space/tools/kitsheet.mjs); `demo` is
// one small cell showing the asset with its default params at time t.
export const meta = [
  { name: "charts.meter", tags: ["chart", "gauge", "money"], params: { h: "px", max: "n", value: "n", ticks: "n", key: "palette key", label: "string | [lines]", labelSide: "auto|right|left", target: "n", t: "s", seed: "int" },
    demo: { w: 140, h: 160, draw: (g, t) => (g.rect(0, 0, 140, 160, "u"), meter(g, 40, 152, { value: Math.min(19.4, 4 + t * 12), label: ["NEARLY", "$20 BILLION", "1982"], target: 20, t })) } },
  { name: "charts.coins", tags: ["chart", "money", "particles"], params: { t: "s", seed: "int", area: "[x, y, w, h]", count: "n", rate: "coins/s", start: "s", kinds: "[{ key, rim, glyph, sticks, weight }]", target: "[x, y, w, h]", size: "5 | 7 | 9" },
    demo: { w: 120, h: 100, draw: (g, t) => {
      g.rect(0, 0, 120, 100, "u");
      g.rect(0, 90, 120, 10, "D");
      coins(g, { t: t + 2.5, area: [10, -10, 100, 6], target: [44, 50, 34, 40], count: 60, rate: 10, size: 9 });
    } } },
  { name: "charts.bars", tags: ["chart", "bars", "series", "reveal"], params: { w: "px", h: "px", series: "[{ label, value, key, tag, other }]", max: "n", key: "palette key", other: "palette key", stack: "units | solid", covered: "0-1", cloth: "palette key", reveal: "0-1", highlight: "index", labels: "bool", t: "s" },
    demo: { w: 200, h: 120, draw: (g, t) => {
      g.rect(0, 0, 200, 120, "u");
      const series = [["86", 35], ["87", 49], ["88", 31], ["89", 18], ["90", 6], ["91", 3]].map(([label, value]) => ({ label, value }));
      series[1].tag = "49,000";
      bars(g, 12, 6, { w: 176, h: 110, series, max: 50, covered: Math.max(0, 1 - t * 1.2), highlight: 1, t });
    } } },
  { name: "charts.unitGrid", tags: ["chart", "units", "proportion"], params: { n: "n", of: "n", cols: "n", cell: "car | square", on: "palette key", off: "palette key", order: "seeded | linear", reveal: "0-1", t: "s", seed: "int" },
    demo: { w: 104, h: 76, draw: (g, t) => (g.rect(0, 0, 104, 76, "u"), unitGrid(g, 3, 4, { n: 87, of: 100, reveal: Math.min(1, t / 1.5), t })) } },
  { name: "charts.pie", tags: ["chart", "pie", "share"], params: { slices: "[{ value, key }]", grey: "index | { i: 0-1 }", pulse: "{ index, u }", slide: "{ index, u, lift, to: [dx, dy] }", depth: "px", t: "s" },
    demo: { w: 110, h: 80, draw: (g, t) => (g.rect(0, 0, 110, 80, "u"), pie(g, 40, 36, 28, { slices: [{ value: 7, key: "C" }, { value: 2, key: "O" }, { value: 1, key: "R" }], slide: { index: 2, u: Math.min(1, t), to: [30, 10] }, grey: { 0: Math.min(1, t) * 0.5 }, t })) } },
  { name: "charts.counter", tags: ["chart", "number", "odometer"], params: { value: "n", digits: "n", font: "font id", scale: "int", key: "palette key", bg: "palette key", sep: "string", t: "s" },
    demo: { w: 130, h: 30, draw: (g, t) => (g.rect(0, 0, 130, 30, "u"), counter(g, 4, 4, { value: 7480 + t * 40, digits: 6 })) } },
  { name: "charts.timeline", tags: ["chart", "time", "ribbon"], params: { w: "px", from: "year", to: "year", pins: "[{ at, label, key }]", unroll: "0-1", cursor: "year", ticks: "years", labelEvery: "years", t: "s" },
    demo: { w: 240, h: 60, draw: (g, t) => {
      g.rect(0, 0, 240, 60, "u");
      timeline(g, 10, 36, { w: 220, from: 1984, to: 1996, unroll: Math.min(1, 0.35 + t * 0.5), pins: [{ at: 1985, label: "1985" }, { at: 1992, label: "1992", key: "C" }], cursor: 1984 + t * 6, ticks: 1, labelEvery: 2, t });
    } } },
];

// ---------------------------------------------------------------------------
// Yugo kit pass: coins tipped across a desk (and swept into a case), and
// warning-triangle icons that pop, stack into one big sign and collapse.

const DEFAULT_DESK_KINDS = [
  { key: "w", rim: "m" },
  { key: "D", rim: "d" },
  { key: "b", rim: "j" },
  { key: "G", rim: "t", glyph: "$", sticks: true, weight: 1.2 },
];

function coinFace(g, cx, cy, fw, size, kd, glyph) {
  const r = size / 2;
  const X = Math.round(cx - fw / 2);
  const Y = Math.round(cy - r);
  if (fw <= 1) {
    g.rect(X - 1, Y, 3, size, "K");
    g.rect(X, Y + 1, 1, size - 2, kd.rim);
    return;
  }
  g.ellipse(X + fw / 2, Y + r, fw / 2 + 1, r + 1, "K");
  g.ellipse(X + fw / 2, Y + r, fw / 2, r, kd.rim);
  g.ellipse(X + fw / 2, Y + r, Math.max(0.6, fw / 2 - 1), r - 1, kd.key);
  if (fw === size && size >= 5) {
    g.px(X + 1, Y + 1, light(kd.key));
    if (glyph && kd.glyph) g.rect(X + Math.floor(size / 2), Y + 2, 1, Math.max(1, size - 4), kd.rim);
  }
}

function coinFlat(g, cx, y, size, kd) {
  const X = Math.round(cx - size / 2);
  const Y = Math.round(y) - 2;
  g.rect(X, Y - 1, size, 1, "K");
  g.rect(X - 1, Y, size + 2, 2, "K");
  g.rect(X, Y + 2, size, 1, "K");
  g.rect(X, Y, size, 1, kd.key);
  g.rect(X, Y + 1, size, 1, kd.rim);
  g.px(X + 1, Y, light(kd.key));
  if (kd.glyph) g.px(X + Math.floor(size / 2), Y, kd.rim);
}

/**
 * Coins tipped across a desk top: from `from` [x, y] (a tray's lip) coin i
 * leaves at tip + i / rate, arcs out in direction `dir` (1 right, -1 left)
 * at `spread` [min, max] px/s, lands on the desk line `desk` [x0, x1, y],
 * rolls on spinning (face width steps at 12 fps), slows, wobbles down and
 * lies flat (bouncing back off the desk ends). Kinds as charts.coins (only
 * the `sticks` kind is swept). `sweep` 0-1 slides the settled sticky coins
 * (the dollars), nearest first, along a low arc into `into` [x, y] (a case's
 * mouth), where they vanish; the rest stay on the desk. Returns { swept,
 * landed } (dollars now inside, coins at rest).
 */
export function deskCoins(g, { t = 0, seed = 1, from = [0, 0], desk = [0, 200, 100], count = 26, tip = 0, rate = 14, dir = 1, spread = [30, 130], kinds = null, size = 5, gravity = 320, sweep = 0, into = null } = {}) {
  const K = kinds || DEFAULT_DESK_KINDS;
  const total = K.reduce((s, k) => s + (k.weight || 1), 0);
  const kindOf = (i) => {
    let u = hash(seed, i, 9) * total;
    for (const k of K) if ((u -= k.weight || 1) < 0) return k;
    return K[K.length - 1];
  };
  const [dx0, dx1, dy] = desk;
  const lo = dx0 + size;
  const hi = dx1 - size;
  const coinsAt = [];
  for (let i = 0; i < count; i++) {
    const kd = kindOf(i);
    const t0 = tip + i / rate + hash(seed, i, 1) * (0.3 / rate);
    const a = t - t0;
    if (a < 0) continue;
    const vx = dir * (spread[0] + hash(seed, i, 2) * (spread[1] - spread[0]));
    const vy = -(10 + hash(seed, i, 3) * 25);
    const D = Math.max(1, dy - 1 - from[1]);
    const tl = (-vy + Math.sqrt(vy * vy + 2 * gravity * D)) / gravity;
    const fold = (x) => {
      // bounce back off the desk ends
      const span = hi - lo;
      const u = (((x - lo) % (2 * span)) + 2 * span) % (2 * span);
      return lo + (u < span ? u : 2 * span - u);
    };
    if (a < tl) {
      const ph = (step(t, 12) + i * 3) % 4;
      coinsAt.push({ i, kd, x: from[0] + vx * a, y: from[1] + vy * a + 0.5 * gravity * a * a, mode: "fly", ph });
      continue;
    }
    const b = a - tl;
    const v0 = vx * 0.7;
    const k = 1.6 + hash(seed, i, 4) * 1.6;
    const rollEnd = Math.log(Math.max(1.01, Math.abs(v0) / 4)) / k;
    const xl = from[0] + vx * tl;
    const xr = fold(xl + (v0 * (1 - Math.exp(-k * Math.min(b, rollEnd)))) / k);
    if (b < rollEnd) {
      coinsAt.push({ i, kd, x: xr, y: dy - size / 2 - 1, mode: "roll", ph: (step(t, 12) + i) % 4 });
    } else if (b < rollEnd + 0.4) {
      const w = (b - rollEnd) / 0.4;
      coinsAt.push({ i, kd, x: xr, y: dy, mode: "wobble", w, ph: (step(t, 20) + i) % 2 });
    } else coinsAt.push({ i, kd, x: xr, y: dy, mode: "flat" });
  }
  // the sweep: a hand's edge wipes along the desk toward the case; sticky
  // coins it passes bunch in front of it, then hop up into the mouth
  let swept = 0;
  if (into && sweep > 0) {
    const sticky = coinsAt.filter((c) => c.mode === "flat" && c.kd.sticks);
    if (sticky.length) {
      const side = into[0] >= sticky.reduce((s2, c) => s2 + c.x, 0) / sticky.length ? 1 : -1;
      const far = side > 0 ? Math.min(...sticky.map((c) => c.x)) : Math.max(...sticky.map((c) => c.x));
      const u = smooth(sweep);
      const front = far + (into[0] - far) * Math.min(1, u * 1.15);
      sticky.forEach((c, r) => {
        const lag = (hash(seed, c.i, 31) * 2 + (r % 3)) * (size * 0.6);
        const bunched = front - side * lag;
        const passed = side > 0 ? c.x < bunched : c.x > bunched;
        if (!passed) return;
        c.x = bunched;
        c.mode = "slide";
        const left = Math.abs(into[0] - c.x);
        if (left < size * 1.5 || u >= 1) {
          const hop = 1 - Math.min(1, left / (size * 1.5));
          if (hop >= 0.95 || u >= 1) {
            c.mode = "gone";
            swept++;
            return;
          }
          c.y += (into[1] - c.y) * hop - Math.sin(hop * Math.PI) * 4;
        }
      });
    }
  }
  // draw: flat coins first, moving coins on top
  for (const c of coinsAt) if (c.mode === "flat") coinFlat(g, c.x, c.y, size, c.kd);
  for (const c of coinsAt) {
    if (c.mode === "flat" || c.mode === "gone") continue;
    if (c.mode === "slide") coinFlat(g, c.x, c.y, size, c.kd);
    else if (c.mode === "wobble") {
      const h = Math.max(2, Math.round(size * (1 - c.w)));
      const fw = c.ph ? size : size - 2;
      const X = Math.round(c.x - fw / 2);
      g.rect(X - 1, dy - h - 1, fw + 2, h + 1, "K");
      g.rect(X, dy - h, fw, h - 1, c.kd.key);
      g.rect(X, dy - 1, fw, 1, c.kd.rim);
    } else coinFace(g, c.x, c.y, [size, size - 2, 1, size - 2][c.ph], size, c.kd, true);
  }
  return { swept, landed: coinsAt.filter((c) => c.mode === "flat").length };
}

// A warning triangle sprite (rows of keys) of width n (odd): Y fill, l lit
// left slope, K outline and a K "!".
function warnRows(n) {
  const w = Math.max(5, n | 1);
  const h = Math.ceil(w * 0.88);
  const G = Array.from({ length: h + 2 }, () => Array(w + 2).fill("."));
  const c = (w + 1) / 2;
  const inside = (x, y) => {
    if (y < 1 || y > h) return false;
    const hw = ((y - 1) / Math.max(1, h - 1)) * (w - 1) / 2;
    return Math.abs(x - c) <= hw + 0.01;
  };
  for (let y = 0; y < h + 2; y++)
    for (let x = 0; x < w + 2; x++) {
      if (inside(x, y)) G[y][x] = !inside(x - 1, y) && y < h ? "l" : y === h ? "y" : "Y";
      else if (inside(x - 1, y) || inside(x + 1, y) || inside(x, y - 1) || inside(x, y + 1) || inside(x, y + 1)) G[y][x] = "K";
    }
  // the "!"
  const ci = Math.round(c);
  const s0 = Math.round(1 + h * 0.36);
  const s1 = Math.round(1 + h * 0.66);
  for (let y = s0; y <= s1; y++) if (G[y][ci] !== ".") G[y][ci] = "K";
  const dyy = Math.min(h - 1, s1 + 2);
  if (G[dyy][ci] !== ".") G[dyy][ci] = "K";
  if (w >= 11) for (let y = s0; y < s1; y++) if (G[y][ci + 1] !== ".") G[y][ci + 1] = "K";
  if (w >= 11 && G[dyy][ci + 1] !== ".") G[dyy][ci + 1] = "K";
  return G.map((r) => r.join(""));
}
const warnCache = new Map();
function warnSprite(n, lie) {
  const key = `${n}:${lie}`;
  if (warnCache.has(key)) return warnCache.get(key);
  let rows = warnRows(n);
  if (lie) {
    // lying on its side: transpose (point to the right), or mirror (left)
    const H = rows.length;
    const W = rows[0].length;
    const T = [];
    for (let x = 0; x < W; x++) {
      let r = "";
      for (let y = H - 1; y >= 0; y--) r += rows[y][x];
      T.push(r);
    }
    rows = lie > 0 ? T : T.map((r) => [...r].reverse().join(""));
  }
  warnCache.set(key, rows);
  return rows;
}

/**
 * Warning-triangle icons (Y with a K "!") round (x, y), where y is the
 * floor line the stack stands on and collapses to.
 *   pop      how many have popped in (fractional: each pops with an
 *            overshoot); they hover at seeded spots in `spread` [w, h]
 *            above the floor, bobbing a pixel
 *   stack    0-1: they fly (bottom row first) into a pyramid of rows that
 *            reads as one tall warning sign
 *   collapse 0-1: the sign gives way: icons tumble outwards and land in a
 *            heap on the floor, some lying on their sides
 * `size` is one icon's width (odd, 7-13). Returns the stack's top [x, y].
 */
export function warnings(g, x, y, { count = 10, size = 9, pop = Infinity, stack = 0, collapse = 0, spread = [120, 50], t = 0, seed = 1 } = {}) {
  const n = Math.max(5, size | 1);
  const ih = Math.ceil(n * 0.88) + 2;
  let R = 1;
  while ((R * (R + 1)) / 2 < count) R++;
  // pyramid slots, bottom row first
  const slots = [];
  for (let r = R - 1; r >= 0 && slots.length < count; r--) {
    for (let i = 0; i <= r && slots.length < count; i++) {
      slots.push({ x: x + (i - r / 2) * (n + 1), y: y - (R - 1 - r) * (ih - 1) - ih, row: R - 1 - r });
    }
  }
  const order = [];
  for (let i = 0; i < count; i++) order.push(i);
  for (let i = 0; i < count; i++) {
    const s = slots[i];
    // hover spot: a jittered grid so icons never sit on each other
    const cols = Math.max(2, Math.ceil(Math.sqrt(count * 2)));
    const gx = (hash(seed, i, 1) * 0.5 + (i % cols) + 0.25) / cols;
    const gy = (hash(seed, i, 2) * 0.6 + Math.floor(i / cols) + 0.2) / Math.ceil(count / cols);
    const hx = x - spread[0] / 2 + gx * spread[0] - n / 2;
    const hy = y - 6 - gy * spread[1] - ih + Math.round(Math.sin(t * 2 + i * 1.7) * 0.7);
    const u = Math.max(0, Math.min(1, pop - i));
    if (u <= 0) continue;
    const st = smooth(stack * 1.5 - (0.5 * i) / Math.max(1, count - 1));
    let px = hx + (s.x - n / 2 - hx) * st;
    let py = hy + (s.y - hy) * st - Math.sin(st * Math.PI) * 10;
    let lie = 0;
    const c = smooth(collapse * 1.4 - 0.4 * (1 - s.row / Math.max(1, R - 1)));
    if (c > 0) {
      const out = (hash(seed, i, 3) - 0.5) * 2;
      const fx = s.x - n / 2 + out * (20 + s.row * 10);
      const fy = y - ih + 1 - (hash(seed, i, 4) < 0.35 ? Math.round(ih * 0.5) : 0);
      const bx = px + (fx - px) * c;
      // falls: a parabola to the floor with a small hop at the end
      const fall = c < 0.8 ? (c / 0.8) ** 2 : 1 - Math.sin(((c - 0.8) / 0.2) * Math.PI) * 0.06;
      px = bx;
      py = py + (fy - py) * fall;
      if (c > 0.75 && hash(seed, i, 5) < 0.45) lie = hash(seed, i, 6) < 0.5 ? 1 : -1;
    }
    const sc = outBack(u);
    const nn = Math.max(3, Math.round(n * sc) | 1);
    const rows = warnSprite(nn, lie);
    const ox = Math.round(px + n / 2 - rows[0].length / 2);
    const oy = Math.round(py + ih - rows.length);
    g.sprite(rows, ox, oy);
  }
  return [x, y - R * (ih - 1) - 1];
}

meta.push(
  { name: "charts.deskCoins", tags: ["chart", "money", "coins", "desk", "particles"], params: { from: "[x, y]", desk: "[x0, x1, y]", count: "n", tip: "s", rate: "coins/s", dir: "1|-1", spread: "[min, max] px/s", kinds: "[{ key, rim, glyph, sticks, weight }]", size: "px", sweep: "0-1", into: "[x, y]", t: "s", seed: "int" },
    demo: { w: 160, h: 60, draw: (g, t) => {
      g.rect(0, 0, 160, 44, "u");
      g.rect(0, 44, 160, 16, "D");
      g.rect(0, 44, 160, 1, "y");
      const u = t % 4;
      g.rect(134, 34, 20, 10, "K");
      deskCoins(g, { t: u, from: [12, 30], desk: [6, 132, 45], count: 24, tip: 0.1, sweep: Math.max(0, (u - 2.4) / 1.2), into: [144, 38] });
    } } },
  { name: "charts.warnings", tags: ["chart", "icons", "warning", "flaws"], params: { count: "n", size: "px (odd)", pop: "n popped", stack: "0-1", collapse: "0-1", spread: "[w, h]", t: "s", seed: "int" },
    demo: { w: 150, h: 90, draw: (g, t) => {
      g.rect(0, 0, 150, 80, "u");
      g.rect(0, 80, 150, 10, "D");
      const u = t % 4;
      warnings(g, 75, 80, { t, pop: u * 8, stack: Math.max(0, Math.min(1, (u - 1.4) / 1)), collapse: Math.max(0, Math.min(1, (u - 2.8) / 0.9)) });
    } } },
);

// ---------------------------------------------------------------------------
// bars style "lamps" (added 2026-11; the default style is unchanged): each
// bar is a rack of small lamps on the plank, lit from the bottom up, left to
// right, one lamp per `per` units (auto: 1, 2, 5, 10, ... so the tallest
// bar fits). Unlit lamps show the rack up to `max` as dark lenses; while
// `reveal` grows, the newest lamp flashes and the next warms on an ember.
// Lit lenses flicker rarely (seeded, 10 fps). Lamps grow up to 2x lampPitch
// when the frame has room. Bars show magnitudes (|value|): sign in `tag`.

const NICE_UNITS = [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000, 2000, 5000, 10000];

/** Lamps-per-value for a rack: the smallest nice unit that fits `M` in rows x cols. */
export function lampUnit(M, rowsMax, cols) {
  const need = M / Math.max(1, rowsMax * cols);
  return NICE_UNITS.find((u) => u >= need) || Math.ceil(need);
}

// Rack geometry: the biggest lamp (pitch from 2x the base down to the base)
// that fits the tallest bar one lamp per unit (or `per`), then the fewest
// lamps per row; failing that, base-size lamps at a nice unit.
function rackFit(M, avail, bw, base, per, colsCap) {
  for (let p = base * 2; p >= base; p--) {
    const colsMax = Math.max(1, Math.min(colsCap, Math.floor((bw - 1) / p)));
    const rowsMax = Math.max(1, Math.floor((avail - 4) / p));
    const unit = per || 1;
    if (Math.ceil(M / unit - 1e-9) > rowsMax * colsMax) continue;
    for (let c = 1; c <= colsMax; c++) if (Math.ceil(M / unit / c - 1e-9) <= rowsMax) return { pitch: p, cols: c, unit };
  }
  const colsMax = Math.max(1, Math.min(colsCap, Math.floor((bw - 1) / base)));
  const rowsMax = Math.max(1, Math.floor((avail - 4) / base));
  return { pitch: base, cols: colsMax, unit: per || lampUnit(M, rowsMax, colsMax) };
}

function lampRack(g, cx, plankY, avail, bw, s, i, { M, grow, key, off, per, t, seed, highlight, pitch: base, colsCap = 99 }) {
  const value = Math.abs(s.value || 0);
  const { pitch, cols, unit } = rackFit(M, avail, bw, base, per, colsCap);
  const target = value / unit;
  const totalRows = Math.max(1, Math.ceil(Math.max(target, M / unit) / cols - 1e-9));
  const litF = target * Math.max(0, Math.min(1, grow));
  const lit = grow >= 1 ? Math.round(target) : Math.floor(litF + 1e-9);
  const W = cols * pitch + 1;
  const left = cx - Math.floor(W / 2);
  const H = totalRows * pitch + 1;
  const top = plankY - H;
  const k = s.key || key;
  // the rack: an ink frame with a nickel cap and feet
  g.rect(left - 1, top - 3, W + 2, H + 3, "K");
  g.rect(left, top - 2, W, 1, "m");
  g.rect(left, top - 2, 1, 1, "w");
  const n10 = step(t, 10);
  for (let j = 0; j < totalRows * cols; j++) {
    const r = Math.floor(j / cols);
    const c = j % cols;
    const lx = left + 1 + c * pitch;
    const ly = plankY - (r + 1) * pitch;
    const sz = pitch - 1;
    if (j < lit) {
      const newest = grow < 1 && j === lit - 1 && litF - lit < 0.3;
      const flick = hash(seed, i, j, n10) < 0.006;
      g.rect(lx, ly, sz, sz, newest ? "l" : flick ? dark(k) : k);
      if (!newest && !flick) {
        const o = sz >= 5 ? 1 : 0;
        g.px(lx + o, ly + o, light(k));
        if (o) g.px(lx + o + 1, ly + o, light(k));
        if (sz > 2) g.rect(lx + 1, ly + sz - 1, sz - 1, 1, dark(k));
      }
    } else {
      const warming = grow < 1 && j === lit && litF - lit > 0.3;
      g.rect(lx, ly, sz, sz, warming ? "x" : off);
      if (!warming) g.px(lx + (sz >= 5 ? 1 : 0), ly + (sz >= 5 ? 1 : 0), "c");
    }
    if (sz >= 5) for (const [dx, dy] of [[0, 0], [sz - 1, 0], [0, sz - 1], [sz - 1, sz - 1]]) g.px(lx + dx, ly + dy, "K");
  }
  if (highlight === i && step(t, 4) % 2 === 0) g.frame(left - 4, top - 6, W + 8, H + 7, "Y");
  if (s.tag && lit > 0) {
    const m = g.measure(s.tag, { font: "silkscreen" });
    const tx = cx - Math.floor(m.w / 2) - 3;
    const ty = top - 15;
    g.rect(tx, ty, m.w + 6, 10, "K");
    g.text(s.tag, tx + 3, ty + 2, { font: "silkscreen", color: "W" });
  }
  return { left, top, w: W, h: H, unit, lit };
}

meta.push(
  { name: "charts.bars lamps", tags: ["chart", "bars", "lamps", "rack", "reveal"], params: { style: '"lamps"', per: "value per lamp (auto 1/2/5/10...)", lampCols: "lamps per row (3)", lampPitch: "px (4)", off: "unlit lens key", reveal: "0-1", highlight: "index", series: "[{ label, value, key, tag, other }] (magnitudes)", t: "s" },
    demo: { w: 200, h: 120, draw: (g, t) => {
      g.rect(0, 0, 200, 120, "u");
      const series = [["A", 35], ["B", 15, 1], ["C", 28], ["D", 9, 1]].map(([label, value, o]) => ({ label, value, other: !!o, tag: String(value) }));
      bars(g, 12, 6, { w: 176, h: 110, series, style: "lamps", reveal: Math.min(1, t * 0.8), highlight: 0, t });
    } } },
);

// A thermometer gauge (approval, a level against a halfway line): code and
// catalogue entry in ./sets.js (2026-11).
export { thermometer } from "./sets.js";
