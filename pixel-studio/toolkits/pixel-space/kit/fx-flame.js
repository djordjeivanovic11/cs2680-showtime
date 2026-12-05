// Fire on the logical framebuffer (after render3d, before bloom): a gas flame column with flickering tongues, a blue base fringe,
// banded pixel-art colour (white-gold core, gold, orange, ember red at the edges) with Bayer-dithered seams, rising sparks; and a
// warm light that the flame throws on everything near it.
//
// Coordinates are logical pixels on fb (fb.w x fb.h, ABGR Uint32 data). Pure functions of their arguments (t in seconds, seeded
// noise): no clocks, no randomness.
//
//   gasFlame(fb, x, y, { t, h, w, seed, lean, intensity, blue, sparks, occlude })
//        x, y: the base of the flame (px); h: height (px); w: half-width at its widest (px); lean: sideways drift of the tip (px,
//        + right); intensity 0-1 (0 = out); blue 0-1: the blue fringe at the base (burning gas); sparks: count;
//        occlude(X, Y) -> true where the flame is hidden (something in front)
//   flameGlow(fb, x, y, { r, strength, color, sy })   warm light around (x, y): radius r px, falls off smoothly; lifts dark pixels
//        toward the flame colour in proportion to strength (a light, not a fog)
import { BAYER8 } from "../runtime/bayer.js";
import { noise3, hash3, clamp01 } from "./sdf.js";

const { floor, abs, max, min, exp, sin, round } = Math;

const BANDS = [
  [0.82, [255, 250, 222]],   // core: white-gold
  [0.6, [255, 214, 92]],     // gold
  [0.38, [255, 146, 40]],    // orange
  [0.18, [222, 72, 24]],     // ember red
];

function put(fb, X, Y, c, a) {
  if (X < 0 || Y < 0 || X >= fb.w || Y >= fb.h || a <= 0) return;
  const i = Y * fb.w + X, p = fb.data[i];
  const r = p & 255, g = (p >>> 8) & 255, b = (p >>> 16) & 255;
  const k = min(1, a);
  const R = round(r + (c[0] - r) * k), G = round(g + (c[1] - g) * k), B = round(b + (c[2] - b) * k);
  fb.data[i] = (0xff000000 | (B << 16) | (G << 8) | R) >>> 0;
}

/** A gas flame column rising from (x, y). */
export function gasFlame(fb, x, y, { t = 0, h = 80, w = 16, seed = 1, lean = 0, intensity = 1, blue = 0.6, sparks = 6, occlude = null } = {}) {
  if (intensity <= 0.01 || h < 2) return;
  const H = h * (0.75 + 0.25 * intensity), Wd = w * (0.6 + 0.4 * intensity);
  const x0 = floor(x - Wd * 1.6 - abs(lean)), x1 = floor(x + Wd * 1.6 + abs(lean)) + 1;
  const y0 = floor(y - H * 1.15), y1 = floor(y + 2);
  for (let Y = max(0, y0); Y <= min(fb.h - 1, y1); Y++) {
    const v = clamp01((y - Y) / H);                                   // 0 at the base, 1 at the tip
    // the column's profile: a quick swell from the base, widest low, tapering to a ragged tip
    const prof = Wd * (1 - v) ** 0.55 * (0.72 + 0.55 * exp(-(((v - 0.22) / 0.2) ** 2)));
    const sway = lean * v * v + Wd * 0.35 * v * (noise3(v * 2.2, t * 1.7, 0.5, seed) - 0.5) * 2;
    for (let X = max(0, x0); X <= min(fb.w - 1, x1); X++) {
      if (occlude && occlude(X, Y)) continue;
      if (prof < 1.6) continue;                                        // no 1-px spikes at the tip
      const u = (X - x - sway) / max(1, prof);
      // tongues: noise scrolling upward
      const n = noise3(u * 1.6 + 3, v * 3.4 - t * 5.2, t * 0.6, seed) * 0.6 + noise3(u * 3.4, v * 7 - t * 9, 1.7, seed + 5) * 0.4;
      let d = (1 - abs(u)) * (1.1 - v * 0.7) - (n - 0.42) * (0.7 + 1.1 * v);
      d *= intensity ** 0.5;
      if (d <= 0.06) continue;
      const th = BAYER8[(Y & 7) * 8 + (X & 7)] / 64 - 0.5;
      let c = null;
      for (const [lim, col] of BANDS) if (d + th * 0.08 > lim) { c = col; break; }
      let a = 1;
      if (!c) { c = BANDS[3][1]; a = clamp01((d - 0.06) / 0.12) * 0.85; }
      // burning gas shows blue at the root
      if (blue > 0 && v < 0.08 && abs(u) > 0.6) c = [90, 150, 255], a = blue * 0.7 * (1 - v / 0.08);
      put(fb, X, Y, c, a);
    }
  }
  // sparks: tiny embers riding up out of the tip
  for (let i = 0; i < sparks; i++) {
    const per = 0.7 + hash3(i, 0, 0, seed) * 0.8;
    const ph = ((t / per) + hash3(i, 1, 0, seed)) % 1;
    const cyc = floor(t / per + hash3(i, 1, 0, seed));
    const sx = x + lean * 0.6 + (hash3(i, 2, cyc, seed) - 0.5) * Wd * 2.2 + sin(ph * 6 + i) * 3;
    const sy = y - H * (0.55 + ph * 0.9);
    if (ph > 0.85) continue;
    put(fb, round(sx), round(sy), ph < 0.4 ? [255, 230, 140] : [255, 120, 40], intensity * (1 - ph));
  }
}

/** Warm light from a flame at (x, y): lifts what is near toward the flame's colour. */
export function flameGlow(fb, x, y, { r = 120, strength = 0.5, color = [255, 150, 60], sy = 1 } = {}) {
  if (strength <= 0.01) return;
  const x0 = max(0, floor(x - r)), x1 = min(fb.w - 1, floor(x + r)), y0 = max(0, floor(y - r * sy)), y1 = min(fb.h - 1, floor(y + r * sy));
  for (let Y = y0; Y <= y1; Y++) {
    for (let X = x0; X <= x1; X++) {
      const dx = (X - x) / r, dy = (Y - y) / (r * sy);
      const q = dx * dx + dy * dy;
      if (q >= 1) continue;
      const f = (1 - q) ** 2 * strength;
      const th = (BAYER8[(Y & 7) * 8 + (X & 7)] / 64 - 0.5) * 0.04;
      const i = Y * fb.w + X, p = fb.data[i];
      const R = p & 255, G = (p >>> 8) & 255, B = (p >>> 16) & 255;
      // a light: lit surfaces take the colour (multiply-ish), plus a little lift so the dark side warms too
      const k = clamp01(f + th);
      const nr = min(255, R + (R * (color[0] / 255) * 0.9 + color[0] * 0.18) * k);
      const ng = min(255, G + (G * (color[1] / 255) * 0.9 + color[1] * 0.18) * k);
      const nb = min(255, B * (1 - 0.35 * k) + color[2] * 0.12 * k);
      fb.data[i] = (0xff000000 | (round(nb) << 16) | (round(ng) << 8) | round(nr)) >>> 0;
    }
  }
}

export const meta = [
  { id: "fx-flame.gasFlame", tags: ["fire", "flame", "gas", "methane", "fx"], params: { h: "px", w: "px", lean: "px", intensity: "0-1", blue: "0-1" }, note: "a flickering gas flame column with tongues, a blue root and sparks (logical px)" },
  { id: "fx-flame.flameGlow", tags: ["fire", "light", "glow", "fx"], params: { r: "px", strength: "0-1" }, note: "the warm light a flame throws on what is near it" },
];
