// A logical-resolution RGBA framebuffer. Every frame of a film is drawn here
// with integer rectangle fills, so the same code gives identical pixels in
// Node (final render) and in the browser (preview).

import { BAYER8 } from "./bayer.js";

// True when all four numbers are finite (v - v is NaN for NaN and ±Infinity).
// Cheaper than four Number.isFinite calls on the hottest path of a render.
export function finite4(a, b, c, d) {
  return a - a === 0 && b - b === 0 && c - c === 0 && d - d === 0;
}

export class Framebuffer {
  constructor(w, h) {
    this.w = w;
    this.h = h;
    this.data = new Uint32Array(w * h);
  }

  clear(c = 0) {
    this.data.fill(c);
  }

  /**
   * Fill integer rect, clipped to [cx0, cy0, cx1, cy1) (defaults to the buffer).
   * A non-finite x, y, w or h draws nothing: without the guard a NaN fails
   * every comparison below, falls back to the clip edges and fills the whole
   * clip rect (one bad tween used to paint a frame solid).
   */
  fillRect(x, y, w, h, c, cx0 = 0, cy0 = 0, cx1 = this.w, cy1 = this.h) {
    if (!finite4(x, y, w, h)) return;
    let x0 = x > cx0 ? x : cx0;
    let y0 = y > cy0 ? y : cy0;
    const x1 = x + w < cx1 ? x + w : cx1;
    const y1 = y + h < cy1 ? y + h : cy1;
    if (x1 <= x0 || y1 <= y0) return;
    const W = this.w;
    const d = this.data;
    for (let yy = y0; yy < y1; yy++) d.fill(c, yy * W + x0, yy * W + x1);
  }

  /**
   * Fill with an ordered-dither mask: a pixel is written when its Bayer
   * threshold is below `level` (0-64), or at/above it when `invert` is set.
   * Two fills with the same level and opposite `invert` never overlap, which
   * is how looks crossfade without a double exposure.
   */
  fillRectMasked(x, y, w, h, c, level, invert, cx0 = 0, cy0 = 0, cx1 = this.w, cy1 = this.h) {
    if (!finite4(x, y, w, h)) return;
    let x0 = x > cx0 ? x : cx0;
    let y0 = y > cy0 ? y : cy0;
    const x1 = x + w < cx1 ? x + w : cx1;
    const y1 = y + h < cy1 ? y + h : cy1;
    if (x1 <= x0 || y1 <= y0) return;
    const W = this.w;
    const d = this.data;
    for (let yy = y0; yy < y1; yy++) {
      const row = (yy & 7) << 3;
      for (let xx = x0; xx < x1; xx++) {
        const keep = BAYER8[row | (xx & 7)] < level;
        if (keep !== invert) d[yy * W + xx] = c;
      }
    }
  }

  get(x, y) {
    return x < 0 || y < 0 || x >= this.w || y >= this.h ? 0 : this.data[y * this.w + x];
  }

  /** Copy every non-transparent pixel of `src` with its top-left at (dx, dy). */
  blit(src, dx = 0, dy = 0) {
    const sx0 = Math.max(0, -dx);
    const sy0 = Math.max(0, -dy);
    const sx1 = Math.min(src.w, this.w - dx);
    const sy1 = Math.min(src.h, this.h - dy);
    const s = src.data;
    const d = this.data;
    for (let y = sy0; y < sy1; y++) {
      let si = y * src.w + sx0;
      let di = (y + dy) * this.w + sx0 + dx;
      for (let x = sx0; x < sx1; x++, si++, di++) {
        const c = s[si];
        if (c >>> 24) d[di] = c;
      }
    }
  }

  copyFrom(src) {
    this.data.set(src.data);
  }

  /** RGBA bytes view (no copy). */
  bytes() {
    return new Uint8Array(this.data.buffer, this.data.byteOffset, this.data.byteLength);
  }
}

/**
 * Nearest-neighbour index table: destination pixel X shows source pixel
 * floor(offset + (X + 0.5) / scale), or -1 when that falls outside the source.
 */
export function sampleMap(n, srcN, offset, scale) {
  const map = new Int32Array(n);
  for (let X = 0; X < n; X++) {
    const s = Math.floor(offset + (X + 0.5) / scale);
    map[X] = s >= 0 && s < srcN ? s : -1;
  }
  return map;
}

/**
 * Draw `src` into `dst` scaled by `scale` (nearest neighbour), where source
 * coordinate (ox, oy) lands on destination pixel (0, 0). Transparent source
 * pixels are skipped unless `opaque` is set. `region` limits the
 * destination rows/columns written ([x0, y0, x1, y1]).
 */
export function blitScaled(dst, src, ox, oy, scale, { opaque = false, region = null } = {}) {
  const cols = sampleMap(dst.w, src.w, ox, scale);
  const rows = sampleMap(dst.h, src.h, oy, scale);
  const [rx0, ry0, rx1, ry1] = region || [0, 0, dst.w, dst.h];
  const s = src.data;
  const d = dst.data;
  for (let Y = Math.max(0, ry0); Y < Math.min(dst.h, ry1); Y++) {
    const sy = rows[Y];
    if (sy < 0) continue;
    const sRow = sy * src.w;
    const dRow = Y * dst.w;
    for (let X = Math.max(0, rx0); X < Math.min(dst.w, rx1); X++) {
      const sx = cols[X];
      if (sx < 0) continue;
      const c = s[sRow + sx];
      if (opaque || c >>> 24) d[dRow + X] = c;
    }
  }
}
