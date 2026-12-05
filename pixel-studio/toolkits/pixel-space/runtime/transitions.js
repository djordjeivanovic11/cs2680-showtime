// Transitions between sequences. Each composes two fully rendered frames
// (outgoing A, incoming B) into dst at eased progress u in [0, 1].
//
//   cut       hard cut (also used for match cuts: the match is in the art)
//   dissolve  Bayer 8x8 ordered dither, never a blend: no off-palette colours
//   iris      the incoming scene opens in a pixel circle from a point { at: [x, y] }
//   whip      both scenes rush sideways with row streaks { dir: 1 | -1 }
//   dive      the camera flies into a rect of A until it becomes a rect of B
//             { from: [x, y, w, h] | { layer depth, rect: world rect }, to: rect of B | "full" }
//   surface   the reverse: B's rect shrinks back into the rect it came from
//             { from: rect in B (where the object sits), to: rect of A }
//
// Dive rules from Pixel Quest's pitfalls: both scenes share one zoom about a
// fixed point and one easing, so the incoming scene stays locked to the
// object, and the object's interior is opaque from the first frame (no double
// exposure). Outside the object the outgoing world keeps zooming and the
// incoming surroundings dither in over `surround` (u range), so the camera
// reads as flying through the object rather than a box pasted on top.

import { BAYER8, level } from "./bayer.js";
import { hash } from "./rng.js";

export function cut(dst, A, B) {
  dst.copyFrom(B);
}

export function dissolve(dst, A, B, u) {
  const L = level(u);
  const { w, h } = dst;
  const a = A.data;
  const b = B.data;
  const d = dst.data;
  for (let y = 0; y < h; y++) {
    const row = (y & 7) << 3;
    for (let x = 0, i = y * w; x < w; x++, i++) d[i] = BAYER8[row | (x & 7)] < L ? b[i] : a[i];
  }
}

export function iris(dst, A, B, u, { at = null, ring = 0 } = {}) {
  const { w, h } = dst;
  const [cx, cy] = at || [w / 2, h / 2];
  const maxR = Math.hypot(Math.max(cx, w - cx), Math.max(cy, h - cy)) + 2;
  const r = Math.round(u * maxR);
  const r2 = r * r;
  const ri2 = Math.max(0, r - 1) ** 2;
  const a = A.data;
  const b = B.data;
  const d = dst.data;
  for (let y = 0; y < h; y++) {
    for (let x = 0, i = y * w; x < w; x++, i++) {
      const dd = (x + 0.5 - cx) ** 2 + (y + 0.5 - cy) ** 2;
      d[i] = dd <= ri2 ? b[i] : dd <= r2 && ring && u > 0 && u < 1 ? ring : dd <= r2 ? b[i] : a[i];
    }
  }
}

export function whip(dst, A, B, u, { dir = 1, seed = 5 } = {}) {
  const { w, h } = dst;
  const shift = Math.round(u * w) * dir;
  const smear = Math.sin(u * Math.PI); // 0 at the ends, 1 mid-whip
  const a = A.data;
  const b = B.data;
  const d = dst.data;
  for (let y = 0; y < h; y++) {
    const streak = Math.round((hash(seed, y >> 1) - 0.5) * 2 * smear * w * 0.18);
    for (let x = 0, i = y * w; x < w; x++, i++) {
      const sx = x + shift + streak;
      if (dir > 0 ? sx < w : sx >= 0) {
        const ax = Math.min(w - 1, Math.max(0, sx));
        d[i] = a[y * w + ax];
      } else {
        const bx = Math.min(w - 1, Math.max(0, sx - w * dir));
        d[i] = b[y * w + bx];
      }
    }
  }
}

/**
 * Fly from rect `from` (in A's frame) into rect `to` (in B's frame).
 * k = to.w / from.w; the similarity p' = F + (p - F) * s, s = k^u, with the
 * fixed point F chosen so from's centre lands on to's centre at u = 1.
 */
export function dive(dst, A, B, u, { from, to, surround = [0.35, 0.85] }) {
  const { w, h } = dst;
  const T = to === "full" || !to ? [0, 0, w, h] : to;
  const k = T[2] / from[2];
  const s = Math.pow(k, u);
  const fcx = from[0] + from[2] / 2;
  const fcy = from[1] + from[3] / 2;
  const tcx = T[0] + T[2] / 2;
  const tcy = T[1] + T[3] / 2;
  // Fixed point of the zoom (falls back to a pure pan when k == 1).
  const Fx = Math.abs(1 - k) < 1e-9 ? fcx : (tcx - k * fcx) / (1 - k);
  const Fy = Math.abs(1 - k) < 1e-9 ? fcy : (tcy - k * fcy) / (1 - k);
  const panX = Math.abs(1 - k) < 1e-9 ? (tcx - fcx) * u : 0;
  const panY = Math.abs(1 - k) < 1e-9 ? (tcy - fcy) * u : 0;
  // B's object rect, as it currently appears on screen (in dst pixels).
  const ox0 = Fx + (from[0] - Fx) * s + panX;
  const oy0 = Fy + (from[1] - Fy) * s + panY;
  const ox1 = Fx + (from[0] + from[2] - Fx) * s + panX;
  const oy1 = Fy + (from[1] + from[3] - Fy) * s + panY;
  const L = level((u - surround[0]) / Math.max(1e-6, surround[1] - surround[0]));
  const a = A.data;
  const b = B.data;
  const d = dst.data;
  const sb = s / k; // scale of B on screen
  for (let y = 0; y < h; y++) {
    const yc = y + 0.5;
    const ay = Math.floor(Fy + (yc - panY - Fy) / s);
    const by = Math.floor(Fy + (yc - panY - Fy) / sb);
    const inRow = yc >= oy0 && yc < oy1;
    const row = (y & 7) << 3;
    for (let x = 0, i = y * w; x < w; x++, i++) {
      const xc = x + 0.5;
      const bx = Math.floor(Fx + (xc - panX - Fx) / sb);
      const insideObject = inRow && xc >= ox0 && xc < ox1;
      const bVisible = bx >= 0 && bx < w && by >= 0 && by < h;
      if (bVisible && (insideObject || BAYER8[row | (x & 7)] < L)) {
        d[i] = b[by * w + bx];
      } else {
        const ax = Math.floor(Fx + (xc - panX - Fx) / s);
        d[i] = ax >= 0 && ax < w && ay >= 0 && ay < h ? a[ay * w + ax] : 0xff000000;
      }
    }
  }
}

/** Reverse dive: A (the close-up) shrinks back into `from`, a rect of B. */
export function surface(dst, A, B, u, { from, to, surround }) {
  dive(dst, B, A, 1 - u, { from, to, surround });
}

export const TRANSITIONS = { cut, dissolve, iris, whip, dive, surface };

// flap  the screen splits into `strips` vertical strips (default 16) that
//       flip like split-flap leaves in a cascade (left to right; dir -1 for
//       right to left). In each strip a fold runs across: B's leaf opens out
//       behind it, then a 2 px `cream` flap edge and a 1 px `ink` hinge, then
//       A's leaf folding away. Each leaf is squashed into its share of the
//       strip and darkened with ordered dither as it narrows (never alpha).
//       `flip` is the share of u each strip spends turning. Colours are
//       "#rrggbb" or packed (films pass their own cream and ink).
import { hex as hexColor } from "./color.js";

export function flap(dst, A, B, u, { strips = 16, flip = 0.3, dir = 1, cream = "#f4f1e8", ink = "#0d0b1a" } = {}) {
  const { w, h } = dst;
  const a = A.data;
  const b = B.data;
  const d = dst.data;
  const CR = typeof cream === "number" ? cream : hexColor(cream);
  const INK = typeof ink === "number" ? ink : hexColor(ink);
  const n = Math.max(1, Math.round(strips));
  const fl = Math.min(1, Math.max(0.05, flip));
  const fwd = dir >= 0;
  for (let i = 0; i < n; i++) {
    const order = fwd ? i : n - 1 - i;
    const s0 = n === 1 ? 0 : (order / (n - 1)) * (1 - fl);
    const p = Math.min(1, Math.max(0, (u - s0) / fl));
    const x0 = Math.floor((i * w) / n);
    const x1 = Math.floor(((i + 1) * w) / n);
    const sw = x1 - x0;
    if (p <= 0 || p >= 1) {
      const src = p >= 1 ? b : a;
      for (let y = 0; y < h; y++) for (let x = x0, k = y * w + x0; x < x1; x++, k++) d[k] = src[k];
      continue;
    }
    // the fold's position in the strip, measured from the leading side
    const pos = Math.round(p * (sw + 3)) - 3;
    const bw = Math.max(0, pos); // B's share
    const aw = Math.max(0, sw - pos - 3); // A's share
    const LB = Math.round((1 - bw / sw) * 0.55 * 64);
    const LA = Math.round((1 - aw / sw) * 0.55 * 64);
    for (let y = 0; y < h; y++) {
      const row = (y & 7) << 3;
      const yw = y * w;
      for (let r = 0; r < sw; r++) {
        const x = fwd ? x0 + r : x1 - 1 - r;
        const q = yw + x;
        const th = BAYER8[row | (x & 7)];
        if (r < pos) {
          if (th < LB) d[q] = INK;
          else {
            const sr = Math.min(sw - 1, Math.floor(((r + 0.5) * sw) / Math.max(1, bw)));
            d[q] = b[yw + (fwd ? x0 + sr : x1 - 1 - sr)];
          }
        } else if (r < pos + 2) d[q] = CR;
        else if (r === pos + 2) d[q] = INK;
        else {
          if (th < LA) d[q] = INK;
          else {
            const sr = Math.min(sw - 1, Math.floor(((r - pos - 3 + 0.5) * sw) / Math.max(1, aw)));
            d[q] = a[yw + (fwd ? x0 + sr : x1 - 1 - sr)];
          }
        }
      }
    }
  }
}

TRANSITIONS.flap = flap;
