// Benchmark-only drawing target: the Framebuffer interface the Surface uses
// (clear, fillRect, fillRectMasked), backed by a Canvas 2D context instead
// of a Uint32Array. Works with @napi-rs/canvas in Node and with a browser
// canvas, so the benchmark compares backends on identical drawing calls.

import { unpack } from "../runtime/color.js";
import { BAYER8 } from "../runtime/bayer.js";

export class CanvasTarget {
  constructor(ctx, w, h) {
    this.ctx = ctx;
    this.w = w;
    this.h = h;
    this.css = new Map();
    ctx.imageSmoothingEnabled = false;
  }

  style(c) {
    let s = this.css.get(c);
    if (!s) {
      const [r, g, b, a] = unpack(c);
      s = `rgba(${r},${g},${b},${a / 255})`;
      this.css.set(c, s);
    }
    return s;
  }

  clear(c = 0) {
    this.ctx.clearRect(0, 0, this.w, this.h);
    if (c) {
      this.ctx.fillStyle = this.style(c);
      this.ctx.fillRect(0, 0, this.w, this.h);
    }
  }

  fillRect(x, y, w, h, c, cx0 = 0, cy0 = 0, cx1 = this.w, cy1 = this.h) {
    const x0 = Math.max(x, cx0);
    const y0 = Math.max(y, cy0);
    const x1 = Math.min(x + w, cx1);
    const y1 = Math.min(y + h, cy1);
    if (x1 <= x0 || y1 <= y0) return;
    this.ctx.fillStyle = this.style(c);
    this.ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
  }

  fillRectMasked(x, y, w, h, c, level, invert, cx0 = 0, cy0 = 0, cx1 = this.w, cy1 = this.h) {
    this.ctx.fillStyle = this.style(c);
    for (let yy = Math.max(y, cy0); yy < Math.min(y + h, cy1); yy++) {
      for (let xx = Math.max(x, cx0); xx < Math.min(x + w, cx1); xx++) {
        if ((BAYER8[((yy & 7) << 3) | (xx & 7)] < level) !== invert) this.ctx.fillRect(xx, yy, 1, 1);
      }
    }
  }

  /** Read the frame back as RGBA bytes (what the encoder needs). */
  readback() {
    return this.ctx.getImageData(0, 0, this.w, this.h).data;
  }
}
