// House grade: a pure, deterministic colour pass on the logical canvas (after the 3D/lit scene, before the
// integer upscale). It is how a channel's films share one look whatever world each film draws:
//   - shadows are pulled to a warm ink (never a purple or blue black),
//   - highlights lean to paper (a small lift, so whites are never pure),
//   - saturation is capped,
//   - one dominant hue per film: hues near it are kept, others are rotated part of the way towards it,
//     and a banned hue range (default purple/magenta 255-335 degrees) is rotated out of the picture.
//   - a designed palette instead of one hue (2026-11-12): `keep: [hue, ...]` lists the film's other hues (the complementary
//     accent, the blood red...), which are never pulled; `pull: 0` stops the collapse altogether; `gamma` < 1 lifts the
//     midtones, `vibrance` adds saturation to dull colours without pushing saturated ones, and `satCap` caps only the extremes.
//
//   const post = makeGrade({ hue: 38, ink: "#121110", paper: "#F3F0E8" });   // film def: { post }
//
// Output colours are cached in a lookup table keyed on 6 bits a channel, which is exact for render3d output
// (64 levels) and a barely visible quantisation for other sources. No clocks, no randomness.

const hex = (c) => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];

function rgb2hsl(r, g, b) {
  r /= 255; g /= 255; b /= 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2;
  if (mx === mn) return [0, 0, l];
  const d = mx - mn, s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
  let h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, s, l];
}
function hsl2rgb(h, s, l) {
  h = ((h % 360) + 360) % 360 / 360;
  if (s === 0) return [l, l, l];
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q;
  const f = (t) => { t = (t + 1) % 1; return t < 1 / 6 ? p + (q - p) * 6 * t : t < 1 / 2 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p; };
  return [f(h + 1 / 3), f(h), f(h - 1 / 3)];
}
const hueDist = (a, b) => { const d = Math.abs(a - b) % 360; return d > 180 ? 360 - d : d; };
const sstep = (a, b, v) => { const u = Math.min(1, Math.max(0, (v - a) / (b - a))); return u * u * (3 - 2 * u); };
/** Rotate hue h towards target by fraction k along the short way. */
const toward = (h, target, k) => { let d = ((target - h + 540) % 360) - 180; return h + d * k; };

/**
 * opts: hue (dominant hue, degrees), ink, paper (hex), satCap (0-1, default 0.78), pull (0-1, how far other hues
 * move towards the dominant one, default 0.28), near (degrees kept as they are around the dominant hue, default 70),
 * ban: [from, to] hue range rotated out (default [255, 335]), banTo (hue they go to, default hue + 180 limited to
 * a blue 205), shadow (0-1 strength of the warm ink pull, default 0.75), lift (highlight paper lean, default 0.22).
 * Designed palettes: keep (hues never pulled, default none), keepWidth (degrees around each kept hue that stay as drawn,
 * default 40), gamma (default 1; 0.8 lifts midtones), vibrance (0-1, default 0), shadowEnd (luminance where the ink pull
 * ends, default 0.34).
 */
export function makeGrade(opts = {}) {
  const o = { satCap: 0.78, pull: 0.28, near: 70, ban: [255, 335], banTo: 205, shadow: 0.75, lift: 0.22, keep: [], keepWidth: 40, gamma: 1, vibrance: 0, shadowEnd: 0.34, ink: "#121110", paper: "#F3F0E8", ...opts };
  if (o.hue == null) throw new Error("makeGrade: hue (the film's dominant hue in degrees) is required");
  const ink = hex(o.ink).map((v) => v / 255), paper = hex(o.paper).map((v) => v / 255);
  const lut = new Uint32Array(1 << 18); // key: r6 g6 b6; value: 0xff000000 | b << 16 | g << 8 | r, 0 = not computed
  const grade = (r8, g8, b8) => {
    let [h, s, l] = rgb2hsl(r8, g8, b8);
    if (s > 0.04) {
      if (h >= o.ban[0] && h <= o.ban[1]) h = toward(h, o.banTo, 1);
      let far = sstep(o.near * 0.5, o.near * 2.2, hueDist(h, o.hue));
      for (const kh of o.keep) far *= sstep(o.keepWidth * 0.5, o.keepWidth * 1.5, hueDist(h, kh));
      h = toward(h, o.hue, o.pull * far);
    }
    if (o.vibrance) s += o.vibrance * s * (1 - s);
    s = Math.min(s, o.satCap);
    let [r, g, b] = hsl2rgb(h, s, l);
    if (o.gamma !== 1) { r = Math.pow(r, o.gamma); g = Math.pow(g, o.gamma); b = Math.pow(b, o.gamma); }
    // luminance for the tone pulls
    const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    const sh = (1 - sstep(0.0, o.shadowEnd, lum)) * o.shadow;
    r += (ink[0] - r) * sh; g += (ink[1] - g) * sh; b += (ink[2] - b) * sh;
    const hi = sstep(0.72, 1.0, lum) * o.lift;
    r += (paper[0] - r) * hi; g += (paper[1] - g) * hi; b += (paper[2] - b) * hi;
    const c = (v) => Math.max(0, Math.min(255, Math.round(v * 255)));
    return [c(r), c(g), c(b)];
  };
  /** The film's `post`: grades fb in place. */
  return function post(fb) {
    const d = fb.data; // Uint32 little-endian ABGR: byte0 = r
    for (let i = 0; i < d.length; i++) {
      const p = d[i];
      const r = p & 255, g = (p >>> 8) & 255, b = (p >>> 16) & 255;
      const k = ((r >> 2) << 12) | ((g >> 2) << 6) | (b >> 2);
      let v = lut[k];
      if (!v) {
        // evaluate at the bucket centre so the result depends only on the key
        const [gr, gg, gb] = grade(Math.min(255, (r >> 2 << 2) + 2), Math.min(255, (g >> 2 << 2) + 2), Math.min(255, (b >> 2 << 2) + 2));
        v = lut[k] = (0xff000000 | (gb << 16) | (gg << 8) | gr) >>> 0;
      }
      d[i] = v;
    }
  };
}

export const meta = [{ id: "grade", note: "house grade pass: warm ink shadows, paper highlights, saturation cap, one dominant hue, banned hue range rotated out" }];
