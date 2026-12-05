// Node side of the output-resolution overlay (film.overlay, kit/shortbrand.js): turns a graded logical frame into a
// finished 1080x1920 RGBA frame. Shared by the render workers and the still/contact-sheet tools.
//   const C = await makeCompositor(film); const rgba = C.frame(f);   // Buffer of outW*outH*4, valid until the next call
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);

export async function makeCompositor(film) {
  const ov = film.overlay;
  if (!ov) return null;
  const { createCanvas, GlobalFonts } = require("@napi-rs/canvas");
  for (const f of ov.fonts) if (!GlobalFonts.has?.(f.family)) GlobalFonts.registerFromPath(f.path, f.family);
  const [W, H] = ov.size;
  const out = createCanvas(W, H), ctx = out.getContext("2d");
  const lc = createCanvas(film.W, film.H), lctx = lc.getContext("2d");
  const l0 = createCanvas(film.W, film.H), l0ctx = l0.getContext("2d");
  const fb = film.newFramebuffer(), fb0 = film.newFramebuffer();
  let have0 = false;
  const put = (c, cx, fbuf) => {
    const img = cx.createImageData(film.W, film.H);
    img.data.set(fbuf.bytes());
    cx.putImageData(img, 0, 0);
  };
  const pic0 = () => {
    if (!have0) { film.renderFrame(fb0, 0); put(l0, l0ctx, fb0); have0 = true; }
    return l0;
  };
  return {
    size: [W, H],
    /** Composite frame f; returns the canvas (for PNG) */
    canvas(f) {
      film.renderFrame(fb, f);
      put(lc, lctx, fb);
      ov.draw(ctx, { t: f / film.fps, f, pic: lc, pic0 });
      return out;
    },
    frame(f) {
      const c = this.canvas(f);
      return Buffer.from(ctx.getImageData(0, 0, W, H).data.buffer);
    },
    /** the graded logical picture of frame f as a canvas (covers) */
    picture(f) { film.renderFrame(fb, f); put(lc, lctx, fb); return lc; },
  };
}
