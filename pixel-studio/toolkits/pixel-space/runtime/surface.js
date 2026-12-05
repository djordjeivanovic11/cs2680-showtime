// Whole-pixel drawing surface over a Framebuffer: the film's only way to put
// pixels on screen. Ported from Pixel Quest's PQ.surface (same primitives and
// rounding), plus translate / clip / ordered-dither opacity and bitmap text.
//
// Colours are palette keys ("K", "W", ...), "#rrggbb", or packed numbers.
// Coordinates are logical pixels; fractional inputs are rounded exactly as
// canvas fillRect would be given Math.round()ed arguments.

import { level as bayerLevel } from "./bayer.js";
import { drawText, measureText } from "./text.js";
import { finite4 } from "./framebuffer.js";

export class Surface {
  /**
   * @param fb       target Framebuffer
   * @param palette  palette from definePalette()
   * @param o        { ox, oy } origin offset, clip [x0, y0, x1, y1] in
   *                 framebuffer pixels, mask { level 0-64, invert }
   */
  constructor(fb, palette, o = {}) {
    this.fb = fb;
    this.palette = palette;
    this.ox = o.ox || 0;
    this.oy = o.oy || 0;
    this.clipRect = o.clip || [0, 0, fb.w, fb.h];
    this.mask = o.mask || null;
    this.width = fb.w;
    this.height = fb.h;
  }

  _derive(o) {
    return new Surface(this.fb, o.palette || this.palette, {
      ox: o.ox ?? this.ox,
      oy: o.oy ?? this.oy,
      clip: o.clip || this.clipRect,
      mask: o.mask === undefined ? this.mask : o.mask,
    });
  }

  /** Surface whose (0, 0) sits at local (dx, dy). */
  translate(dx, dy) {
    return this._derive({ ox: this.ox + Math.round(dx), oy: this.oy + Math.round(dy) });
  }

  /** Surface clipped to a local rect (intersected with the current clip). */
  clip(x, y, w, h) {
    const [a, b, c, d] = this.clipRect;
    const X = Math.round(x) + this.ox;
    const Y = Math.round(y) + this.oy;
    return this._derive({
      clip: [Math.max(a, X), Math.max(b, Y), Math.min(c, X + Math.round(w)), Math.min(d, Y + Math.round(h))],
    });
  }

  /**
   * Surface that only writes an ordered-dither share `u` (0-1) of its pixels.
   * `invert` writes exactly the complementary pixels, for crossfades.
   */
  opacity(u, invert = false) {
    return this._derive({ mask: { level: bayerLevel(u), invert } });
  }

  /** Surface drawing with another palette (recolour a whole asset). */
  withPalette(palette) {
    return this._derive({ palette });
  }

  color(key) {
    return this.palette.get(key);
  }

  _fill(x, y, w, h, key) {
    const c = typeof key === "number" ? key : this.palette.get(key);
    // Non-finite geometry draws nothing (see Framebuffer.fillRect).
    if (!c || !(w > 0) || !(h > 0) || !finite4(x, y, w, h)) return;
    const X = Math.round(x) + this.ox;
    const Y = Math.round(y) + this.oy;
    const W = Math.round(w);
    const H = Math.round(h);
    const [a, b, cc, d] = this.clipRect;
    if (this.mask) {
      if (this.mask.level <= 0 && !this.mask.invert) return;
      this.fb.fillRectMasked(X, Y, W, H, c, this.mask.level, this.mask.invert, a, b, cc, d);
    } else {
      this.fb.fillRect(X, Y, W, H, c, a, b, cc, d);
    }
  }

  px(x, y, key) {
    this._fill(x, y, 1, 1, key);
  }

  rect(x, y, w, h, key) {
    this._fill(x, y, w, h, key);
  }

  /** One-pixel outline whose outer edge is the rectangle. */
  frame(x, y, w, h, key) {
    if (!finite4(x, y, w, h)) return;
    this._fill(x, y, w, 1, key);
    this._fill(x, y + h - 1, w, 1, key);
    this._fill(x, y + 1, 1, h - 2, key);
    this._fill(x + w - 1, y + 1, 1, h - 2, key);
  }

  /** Bresenham line, endpoints inclusive. */
  line(x0, y0, x1, y1, key) {
    // A NaN endpoint would never meet the other one: the loop below would not end.
    if (!finite4(x0, y0, x1, y1)) return;
    let x = Math.round(x0);
    let y = Math.round(y0);
    const xe = Math.round(x1);
    const ye = Math.round(y1);
    const dx = Math.abs(xe - x);
    const dy = -Math.abs(ye - y);
    const sx = x < xe ? 1 : -1;
    const sy = y < ye ? 1 : -1;
    let err = dx + dy;
    for (;;) {
      this._fill(x, y, 1, 1, key);
      if (x === xe && y === ye) break;
      const e2 = 2 * err;
      if (e2 >= dy) {
        err += dy;
        x += sx;
      }
      if (e2 <= dx) {
        err += dx;
        y += sy;
      }
    }
  }

  /** Filled ellipse sampled at pixel centres. */
  ellipse(cx, cy, rx, ry, key) {
    if (!(rx > 0) || !(ry > 0) || !finite4(cx, cy, rx, ry)) return;
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) {
      const dy = (y + 0.5 - cy) / ry;
      if (Math.abs(dy) > 1) continue;
      const half = rx * Math.sqrt(1 - dy * dy);
      const x0 = Math.round(cx - half);
      const x1 = Math.round(cx + half);
      this._fill(x0, y, x1 - x0, 1, key);
    }
  }

  /** Elliptical ring of the given width around the centre line rx, ry. */
  ring(cx, cy, rx, ry, width, key) {
    if (!finite4(cx, cy, rx, ry) || !Number.isFinite(width)) return;
    const ro = [rx + width / 2, ry + width / 2];
    const ri = [rx - width / 2, ry - width / 2];
    for (let y = Math.floor(cy - ro[1]); y <= Math.ceil(cy + ro[1]); y++) {
      for (let x = Math.floor(cx - ro[0]); x <= Math.ceil(cx + ro[0]); x++) {
        const ox = (x + 0.5 - cx) / ro[0];
        const oy = (y + 0.5 - cy) / ro[1];
        const ix = (x + 0.5 - cx) / ri[0];
        const iy = (y + 0.5 - cy) / ri[1];
        if (ox * ox + oy * oy <= 1 && ix * ix + iy * iy > 1) this._fill(x, y, 1, 1, key);
      }
    }
  }

  /** Filled polygon (scanline, even-odd) from [[x, y], ...]. */
  poly(points, key) {
    let minY = Infinity;
    let maxY = -Infinity;
    for (const p of points) {
      if (p[1] < minY) minY = p[1];
      if (p[1] > maxY) maxY = p[1];
    }
    if (!finite4(minY, maxY, 0, 0)) return; // no finite rows (or an infinite vertex)
    for (let y = Math.floor(minY); y <= Math.ceil(maxY); y++) {
      const yc = y + 0.5;
      const xs = [];
      for (let i = 0; i < points.length; i++) {
        const [ax, ay] = points[i];
        const [bx, by] = points[(i + 1) % points.length];
        if ((ay <= yc && by > yc) || (by <= yc && ay > yc)) xs.push(ax + ((yc - ay) / (by - ay)) * (bx - ax));
      }
      xs.sort((p, q) => p - q);
      for (let k = 0; k + 1 < xs.length; k += 2) {
        const x0 = Math.round(xs[k]);
        this._fill(x0, y, Math.round(xs[k + 1]) - x0, 1, key);
      }
    }
  }

  /** Checkerboard blend; "." as one key gives a see-through half-tone. */
  dither(x, y, w, h, keyA, keyB) {
    if (!finite4(x, y, w, h)) return;
    x = Math.round(x);
    y = Math.round(y);
    for (let r = 0; r < h; r++) {
      for (let c = 0; c < w; c++) {
        // Parity in local space, so dithered art moves rigidly with its layer.
        const key = (x + c + y + r) % 2 === 0 ? keyA : keyB;
        this._fill(x + c, y + r, 1, 1, key);
      }
    }
  }

  /** Sparse quarter-tone: one pixel in four, for soft light pools. */
  sparse(x, y, w, h, key) {
    if (!finite4(x, y, w, h)) return;
    x = Math.round(x);
    y = Math.round(y);
    for (let r = 0; r < h; r++) {
      for (let c = 0; c < w; c++) {
        if ((x + c) % 2 === 0 && (y + r) % 2 === 0) this._fill(x + c, y + r, 1, 1, key);
      }
    }
  }

  /** Half-tone disc: checkerboard pixels inside an ellipse (bokeh, pools). */
  ditherEllipse(cx, cy, rx, ry, key) {
    if (!finite4(cx, cy, rx, ry)) return;
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) {
      for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
        const d = ((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2;
        if (d <= 1 && (x + y) % 2 === 0) this._fill(x, y, 1, 1, key);
      }
    }
  }

  /** Draw sprite rows (strings of palette keys) with top-left at x, y. */
  sprite(rows, x, y, { flip = false, scale = 1 } = {}) {
    x = Math.round(x);
    y = Math.round(y);
    for (let r = 0; r < rows.length; r++) {
      const line = rows[r];
      const w = line.length;
      let c = 0;
      while (c < w) {
        const key = line[c];
        let e = c + 1;
        while (e < w && line[e] === key) e++;
        if (key !== ".") {
          const start = flip ? w - e : c;
          this._fill(x + start * scale, y + r * scale, (e - c) * scale, scale, key);
        }
        c = e;
      }
    }
  }

  /** Pixel panel: fill, 1-px border, optional 1-px drop shadow. */
  box(x, y, w, h, { fill = "K", border = "m", shadow = null } = {}) {
    if (shadow) this._fill(x + 1, y + 1, w, h, shadow === true ? "K" : shadow);
    this._fill(x, y, w, h, fill);
    if (border) this.frame(x, y, w, h, border);
  }

  /** Bitmap text; see runtime/text.js for options. Returns the drawn box. */
  text(str, x, y, opts) {
    return drawText(this, str, x, y, opts);
  }

  measure(str, opts) {
    return measureText(str, opts);
  }
}
