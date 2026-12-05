// Diagram pieces for slides, in the lit pixel look: every one is a pure function that draws on the
// slide's logical canvas (480 x 270) through a Surface `g`. Colours are "#hex" or a look role passed
// in by the caller (ctx.look.hue, ...). Text never goes here: labels are vector text in deck.js.
//
// Systems and computing pictures recur (chips, memory, tables, bits, queues, disks, wires, processes
// with faces), so they live here once and look the same on every slide that uses them. Add a piece
// when a deck needs a new kind of object; keep it parametric and general.

import * as lit from "../../../toolkits/pixel-space/kit/lit.js";

const { ramp, gradient, glow, tint, dotGrid, orb, block, mixRGB, rgb } = lit;
const toHex = (c) => "#" + rgb(c).map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0")).join("");
export const mix = (a, b, u) => toHex(mixRGB(a, b, u));
export const shade = (c, u) => mix(c, "#000000", u);
export const lift = (c, u) => mix(c, "#ffffff", u);

/** The calm backdrop every slide starts from: warm ink, a faint pull of the deck hue, a dot lattice.
 * The text areas of the layout are kept darker and quiet so vector text reads. */
export function backdrop(g, ctx) {
  const { look, W, H } = ctx;
  gradient(g, 0, 0, W, H, ramp([[0, mix(look.ink, look.hueDeep, 0.22)], [0.6, look.ink], [1, mix(look.ink, "#000000", 0.25)]]), { steps: 18, wobble: 0.15, seed: 3 });
  const a = ctx.area;
  glow(g, a.x + a.w * 0.5, a.y + a.h * 0.5, Math.max(a.w, a.h) * 0.6, look.hueDeep, 0.35, { sy: 0.8 });
  dotGrid(g, 0, 0, W, H, { pitch: 6, amount: 0.05, color: look.paper });
  for (const r of ctx.textAreas) tint(g, r[0] - 6, r[1] - 4, r[2] + 12, r[3] + 8, look.ink, 0.35);
}

/** A lit 3D tile (a memory cell, a table row, a page): front w x h plus a top and side of depth d. */
export function tile(g, x, y, w, h, color, { d = 3, on = false, glowColor = null, fog = 0 } = {}) {
  block(g, x, y, w, h, d, { base: color, fog });
  if (on) glow(g, x + w / 2, y + h / 2, Math.max(w, h) * 0.9, glowColor || lift(color, 0.3), 0.55, { sy: h / Math.max(w, h) + 0.3 });
}

/** A row of tiles: n cells, each `cw` wide, `gap` apart; colorAt(i) picks each colour, onAt(i) lights it. */
export function row(g, x, y, n, cw, h, colorAt, { gap = 1, d = 2, onAt = () => false } = {}) {
  for (let i = 0; i < n; i++) tile(g, x + i * (cw + gap), y, cw, h, typeof colorAt === "function" ? colorAt(i) : colorAt, { d, on: onAt(i) });
}

/** A column of tiles (memory, a stack, a table): n rows `rh` tall, top to bottom. */
export function column(g, x, y, w, n, rh, colorAt, { gap = 1, d = 3, onAt = () => false } = {}) {
  for (let i = n - 1; i >= 0; i--) tile(g, x, y + i * (rh + gap), w, rh, typeof colorAt === "function" ? colorAt(i) : colorAt, { d, on: onAt(i) });
}

/** Bits as tiles: `bits` is a string like "0110" or an array; groups [[from, to, colour], ...] colour runs. */
export function bits(g, x, y, value, { cell = 6, gap = 1, h = 9, groups = [], zero = "#2c2620", one = "#f2e9d8", d = 2 } = {}) {
  const v = Array.isArray(value) ? value : String(value).split("");
  v.forEach((b, i) => {
    const grp = groups.find(([a, z]) => i >= a && i <= z);
    const base = grp ? grp[2] : b === "1" || b === 1 ? one : zero;
    const c = b === "1" || b === 1 ? lift(base, 0.25) : shade(base, 0.35);
    tile(g, x + i * (cell + gap), y, cell, h, c, { d });
  });
}

/** A straight pixel line `w` px thick. */
export function thick(g, x0, y0, x1, y1, w, color) {
  const r = Math.floor(w / 2);
  for (let k = -r; k < w - r; k++) {
    if (Math.abs(x1 - x0) >= Math.abs(y1 - y0)) g.line(x0, y0 + k, x1, y1 + k, color);
    else g.line(x0 + k, y0, x1 + k, y1, color);
  }
}

/** An arrow from (x0, y0) to (x1, y1) along right-angle or straight paths, with a glow if `lit`.
 *  points: optional bends [[x, y], ...] between start and end. */
export function arrow(g, x0, y0, x1, y1, color, { w = 2, head = 5, points = [], lit: isLit = true, dash = 0 } = {}) {
  const P = [[x0, y0], ...points, [x1, y1]];
  for (let i = 0; i < P.length - 1; i++) {
    const [ax, ay] = P[i], [bx, by] = P[i + 1];
    if (dash) {
      const L = Math.hypot(bx - ax, by - ay), n = Math.max(1, Math.floor(L / dash));
      for (let k = 0; k < n; k += 2) {
        const u0 = k / n, u1 = Math.min(1, (k + 1) / n);
        thick(g, Math.round(ax + (bx - ax) * u0), Math.round(ay + (by - ay) * u0), Math.round(ax + (bx - ax) * u1), Math.round(ay + (by - ay) * u1), w, color);
      }
    } else thick(g, ax, ay, bx, by, w, color);
    if (isLit) {
      const n = Math.max(1, Math.round(Math.hypot(bx - ax, by - ay) / 10));
      for (let k = 0; k <= n; k++) glow(g, ax + ((bx - ax) * k) / n, ay + ((by - ay) * k) / n, 7, color, 0.18);
    }
  }
  const [px, py] = P[P.length - 2];
  const a = Math.atan2(y1 - py, x1 - px);
  const tip = [x1, y1];
  const l = [x1 - head * Math.cos(a) + head * 0.75 * Math.sin(a), y1 - head * Math.sin(a) - head * 0.75 * Math.cos(a)];
  const r = [x1 - head * Math.cos(a) - head * 0.75 * Math.sin(a), y1 - head * Math.sin(a) + head * 0.75 * Math.cos(a)];
  g.poly([tip, l, r].map(([x, y]) => [Math.round(x), Math.round(y)]), color);
}

/** A processor die: a lit block with pins on all four sides and a glowing core area. */
export function chip(g, x, y, w, h, { color = "#3a4a5a", core = "#3fb6a8", pins = 6, on = true } = {}) {
  const pin = shade("#d8c8a0", 0.1);
  for (let i = 0; i < pins; i++) {
    const px = Math.round(x + ((i + 0.5) * w) / pins);
    const py = Math.round(y + ((i + 0.5) * h) / pins);
    g.rect(px - 1, y - 6, 2, 5, pin); g.rect(px - 1, y + h + 1, 2, 5, pin);
    g.rect(x - 5, py - 1, 4, 2, pin); g.rect(x + w + 4, py - 1, 4, 2, pin);
  }
  block(g, x, y, w, h, 4, { base: color });
  const ix = x + Math.round(w * 0.2), iy = y + Math.round(h * 0.2), iw = Math.round(w * 0.6), ih = Math.round(h * 0.6);
  gradient(g, ix, iy, iw, ih, ramp([[0, lift(core, 0.15)], [1, shade(core, 0.45)]]), { steps: 8 });
  g.frame(ix, iy, iw, ih, shade(color, 0.6));
  if (on) glow(g, ix + iw / 2, iy + ih / 2, Math.max(iw, ih), core, 0.45);
}

/** A disk drive as a lit cylinder (seen slightly from above). */
export function disk(g, cx, y, rx, h, { color = "#6a5a8a", on = false } = {}) {
  const ry = Math.max(3, Math.round(rx * 0.32));
  for (let k = h; k >= 0; k--) {
    const u = k / h;
    g.ellipse(cx, y + ry + k, rx, ry, mix(shade(color, 0.55), color, 1 - u));
  }
  g.ellipse(cx, y + ry, rx, ry, lift(color, 0.25));
  g.ring(cx, y + ry, rx, ry, 1, shade(color, 0.6));
  g.ellipse(cx, y + ry, Math.round(rx * 0.25), Math.max(1, Math.round(ry * 0.25)), shade(color, 0.5));
  if (on) glow(g, cx, y + ry, rx * 1.2, lift(color, 0.4), 0.4, { sy: 0.5 });
}

/** A process (or any actor) as a lit orb with a face: the hero of a systems slide. */
export function actor(g, cx, cy, r, color, { mood = "happy", look = [0, 0], rim = "#ffd9a8", blink = 0 } = {}) {
  glow(g, cx, cy + r * 0.9, r * 1.4, shade(color, 0.6), 0.3, { sy: 0.35 });
  orb(g, cx, cy, r, { base: color, rim, face: { mood, look, blink } });
}

/** A soft pool of light under or behind something that matters. */
export function spot(g, cx, cy, r, color, strength = 0.5, sy = 0.6) {
  glow(g, cx, cy, r, color, strength, { sy });
}

/** Floor plane: a lit band with perspective lines, for objects to stand on. */
export function floor(g, y, look, { from = 0, to = 480 } = {}) {
  gradient(g, from, y, to - from, 270 - y, ramp([[0, mix(look.ink, look.hueDeep, 0.35)], [1, look.ink]]), { steps: 10 });
  g.line(from, y, to, y, mix(look.hueDeep, look.paper, 0.15));
}

export { lit };
