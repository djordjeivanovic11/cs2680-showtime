// Shared helpers and the night-wood world of the owl film (film-specific, not kit).
// Palette (designed, not collapsed into one hue): deep night blue to teal sky and forest, a warm tawny owl and amber
// fireflies against them (the complementary pair), ivory bone, crimson only for blood.
import { ramp3, mixCol, clamp01, hash3 } from "../../../../toolkits/pixel-space/kit/sdf.js";

import { warpFromCtx } from "../timewarp.js";

// v3 (fully narrated): the scenes keep v2's clock; each beat's picture is stretched to the beat's new length (timewarp.js)
export const local = (t, ctx) => { const w = warpFromCtx(ctx); return w.toOrig(t) - w.toOrig(ctx.start); };
export const ease = {
  inOut: (u) => (u < 0.5 ? 4 * u * u * u : 1 - (-2 * u + 2) ** 3 / 2),
  out: (u) => 1 - (1 - u) ** 3,
  in: (u) => u * u * u,
  outBack: (u) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * (u - 1) ** 3 + c1 * (u - 1) ** 2; },
  snap: (u) => 1 - Math.pow(1 - u, 5),
  io2: (u) => u * u * (3 - 2 * u),
};
export const seg = (t, a, b) => clamp01((t - a) / (b - a));
export const lerp = (a, b, u) => a + (b - a) * u;
export const DEG = Math.PI / 180;

// lighting shared by every lit shot: a warm key from the upper left, blue-teal shadows, a cyan rim that makes the warm owl pop
export const LIGHT = { dir: [-0.45, 0.8, 0.65], color: [1.3, 1.08, 0.82], ambSky: [0.5, 0.68, 0.98], ambGround: [0.28, 0.42, 0.55], rimDir: [0.3, 0.35, -0.8], rimColor: [0.4, 0.95, 1.0], shadowK: 5 };
export const OUTLINE = { mul: 0.3, tint: [0.03, 0.07, 0.16] };

const SKY = ramp3([[0, "#86f5d2"], [0.1, "#38cfcb"], [0.28, "#1b95c6"], [0.52, "#1d58b8"], [0.78, "#15348a"], [1, "#0c1b5a"]]);
export const FOG = [0.17, 0.62, 0.72];
export const MOON = [0.62, 0.34, -0.7];
const ml = Math.hypot(...MOON);

/** The night sky: banded teal-to-navy gradient, a big lemon moon, stars, a mint aurora ribbon, two rows of spruces. */
export function nightSky(t = 0) {
  return function sky(dx, dy, dz, X, Y) {
    const u = Math.pow(clamp01((dy + 0.05) / 0.95), 0.72);
    const bands = 16, k = u * bands;
    const bt = [0, 32, 8, 40, 2, 34, 10, 42, 48, 16, 56, 24, 50, 18, 58, 26][((Y & 3) << 2) | (X & 3)] / 64;
    const q = (Math.floor(k) + (k - Math.floor(k) > 0.5 + (bt - 0.5) * 0.7 ? 1 : 0)) / bands;
    let c = SKY(q);
    const a = Math.atan2(dx, dz), e = Math.asin(Math.max(-1, Math.min(1, dy)));
    // aurora ribbon
    if (dy > 0.14) {
      const ctr = 0.46 + 0.1 * Math.sin(a * 2 + t * 0.35) + 0.04 * Math.sin(a * 6 - t * 0.5);
      const kk = 1 - Math.abs(dy - ctr) / (0.1 + 0.04 * Math.sin(a * 3));
      if (kk > 0) { const qk = Math.ceil(kk * 3) / 3; c = mixCol(c, [0.45, 1.0, 0.72], 0.5 * qk); }
    }
    // stars
    if (dy > 0.2) {
      const fx = a * 46, fy = e * 46, cx = Math.floor(fx), cy = Math.floor(fy);
      if (hash3(cx, cy, 5, 11) > 0.93) {
        const rx = fx - cx - 0.5, ry = fy - cy - 0.5;
        const tw = 0.55 + 0.45 * Math.sin(t * 2 + hash3(cx, cy, 6, 11) * 20);
        if (rx * rx + ry * ry < 0.03 * (0.5 + tw)) c = [1, 0.97, 0.78];
      }
    }
    // moon
    const sd = (dx * MOON[0] + dy * MOON[1] + dz * MOON[2]) / ml;
    if (sd > 0.9962) { c = [1, 0.96, 0.7]; if (Math.abs(sd - 0.9985) < 0.0006 && (X * 7 + Y * 3) % 11 < 3) c = [0.96, 0.86, 0.55]; }
    else if (sd > 0.9935) c = mixCol(c, [1, 0.93, 0.62], 0.8);
    else if (sd > 0.985) c = mixCol(c, [0.8, 1, 0.9], 0.35 + (sd - 0.985) * 40);
    else if (sd > 0.94) c = mixCol(c, [0.6, 0.98, 0.95], (sd - 0.94) * 3.2);
    // two rows of spruces on the horizon: far (teal) and near (deep blue)
    if (dy < 0.2 && dy > -0.4) {
      for (let row = 0; row < 2; row++) {
        const n = row ? 40 : 62, bin = Math.floor(a * n), fr = a * n - bin;
        const h0 = (row ? 0.045 : 0.07) + (row ? 0.08 : 0.07) * hash3(bin, 3 + row, 3, 1) ** 1.5;
        const tri = h0 * (1 - Math.abs(fr - 0.5) * 2) ** 0.85;
        if (dy < tri + 0.012 * hash3(bin >> 1, 5, 5, 2)) {
          const sh = clamp01(dy * 4);
          c = row ? [0.035 + 0.04 * sh, 0.16 + 0.05 * sh, 0.27 + 0.04 * sh] : [0.05 + 0.04 * sh, 0.34 + 0.06 * sh, 0.46 + 0.05 * sh];
          if (row === 0) break;
        }
      }
    }
    return c;
  };
}

/** A bright studio backdrop for the cutaway shots: teal glow behind the subject over deep blue, rising pale sparks. */
export function studioSky(t = 0, { glowY = 0.46, glow = [0.2, 0.78, 0.8], top = [0.05, 0.16, 0.5], bot = [0.06, 0.4, 0.62] } = {}) {
  const dots = [];
  for (let k = 0; k < 30; k++) {
    const sp = 9 + 16 * hash3(k, 2, 2, 9), sz = hash3(k, 3, 2, 9) > 0.7 ? 4 : 2;
    dots.push({ x: Math.floor(hash3(k, 1, 2, 9) * 360), y: 640 - ((t * sp + hash3(k, 4, 2, 9) * 760) % 760) + 60, s: sz, wob: hash3(k, 5, 2, 9) });
  }
  return function sky(dx, dy, dz, X, Y) {
    const v = Y / 640;
    const bt = [0, 32, 8, 40, 2, 34, 10, 42, 48, 16, 56, 24, 50, 18, 58, 26][((Y & 3) << 2) | (X & 3)] / 64;
    const dgl = Math.hypot((X - 180) / 250, (Y - glowY * 640) / 320);
    const g = clamp01(1 - dgl);
    const gq = (Math.floor(g * 9) + (g * 9 - Math.floor(g * 9) > 0.5 + (bt - 0.5) * 0.7 ? 1 : 0)) / 9;
    const base = mixCol(top, bot, v);
    let c = mixCol(base, glow, gq * 0.85);
    for (const d of dots) {
      const x = d.x + Math.sin(t * 1.3 + d.wob * 9) * 6;
      if (Math.abs(X - x) < d.s && Math.abs(Y - d.y) < d.s) c = [0.78, 1, 0.95];
    }
    return c;
  };
}

/** Darkens the top and bottom of the finished picture toward deep navy (the overlay's words and meter are paper white and need a dark ground
 *  behind them even when the shot is a big pale bone). A smooth ramp; top covers the meter, bottom the plates. */
export function frameInk(fb, { top = 0.62, bottom = 0.6, color = [6, 20, 58] } = {}) {
  const W = fb.w, H = fb.h, d = fb.data;
  const sm = (a, b, v) => { const u = Math.min(1, Math.max(0, (v - a) / (b - a))); return u * u * (3 - 2 * u); };
  for (let y = 0; y < H; y++) {
    const v = y / H;
    const k = Math.max(top * (1 - sm(0.06, 0.34, v)), bottom * sm(0.52, 0.74, v));
    if (k <= 0.004) continue;
    for (let x = 0; x < W; x++) {
      const p = d[y * W + x];
      const r = p & 255, g = (p >>> 8) & 255, b = (p >>> 16) & 255;
      d[y * W + x] = (0xff000000 | (Math.round(b + (color[2] - b) * k) << 16) | (Math.round(g + (color[1] - g) * k) << 8) | Math.round(r + (color[0] - r) * k)) >>> 0;
    }
  }
}
