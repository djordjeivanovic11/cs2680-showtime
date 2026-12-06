// Upscale 3x nearest-neighbour, then draw lowercase vector type on top at full res.
const { createCanvas, GlobalFonts } = require('@napi-rs/canvas');
const { beatAt, beat, BEATS } = require('./beats');
const { W, H } = require('./render');

const OW = 1080, OH = 1920, S = 3;
let FONT = 'sans-serif';
try {
  GlobalFonts.registerFromPath('/System/Library/Fonts/Avenir Next.ttc', 'AvenirNext');
  FONT = 'AvenirNext';
} catch (e) { /* fallback */ }

const canvas = createCanvas(OW, OH);
const ctx = canvas.getContext('2d');
const img = ctx.createImageData(OW, OH);

const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
const easeOut = u => 1 - Math.pow(1 - clamp(u, 0, 1), 3);

function upscale(rgba) {
  const d = img.data;
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const si = (y * W + x) * 4;
      const r = rgba[si], g = rgba[si + 1], b = rgba[si + 2];
      for (let dy = 0; dy < S; dy++) {
        let di = ((y * S + dy) * OW + x * S) * 4;
        for (let dx = 0; dx < S; dx++) { d[di] = r; d[di + 1] = g; d[di + 2] = b; d[di + 3] = 255; di += 4; }
      }
    }
  }
  ctx.putImageData(img, 0, 0);
}

function fontFor(w, b, size) {
  const isNum = /^\d/.test(w) && b.number;
  return isNum ? `700 ${Math.round(size * 1.25)}px ${FONT}` : `600 ${size}px ${FONT}`;
}
// balanced wrap: try every split into 1-3 lines, keep the one with the smallest max width
function wrapWords(words, b, size, maxW) {
  ctx.font = `600 ${size}px ${FONT}`;
  const space = ctx.measureText(' ').width;
  const wd = words.map(w => { ctx.font = fontFor(w, b, size); return ctx.measureText(w).width; });
  const lineW = (i, j) => wd.slice(i, j).reduce((a, c) => a + c, 0) + space * (j - i - 1);
  let best = null;
  const n = words.length;
  const consider = cuts => {
    const bounds = [0, ...cuts, n]; let mx = 0;
    for (let k = 0; k < bounds.length - 1; k++) mx = Math.max(mx, lineW(bounds[k], bounds[k + 1]));
    const score = (mx > maxW ? 1e6 : 0) + bounds.length * 1000 + mx;
    if (!best || score < best.score) best = { score, bounds };
  };
  consider([]);
  for (let i = 1; i < n; i++) { consider([i]); for (let j = i + 1; j < n; j++) consider([i, j]); }
  const lines = [];
  for (let k = 0; k < best.bounds.length - 1; k++) lines.push(words.slice(best.bounds[k], best.bounds[k + 1]));
  return { lines, space, wd };
}

function drawCaption(t) {
  const b = beatAt(t);
  const lt = t - b.start, out = b.end - t;
  const words = b.text.split(' ');
  const size = b.small ? 54 : 84;
  const { lines, space, wd } = wrapWords(words, b, size, 940);
  const lineH = size * 1.18;
  const top = b.small ? 1500 : 250;
  let wi = 0;
  const fadeOut = b === BEATS[BEATS.length - 1] ? 1 : clamp(out / 0.22, 0, 1);
  ctx.textBaseline = 'alphabetic';
  lines.forEach((ln, li) => {
    const widths = ln.map((w, k) => wd[wi + k]);
    const total = widths.reduce((a, c) => a + c, 0) + space * (ln.length - 1);
    let x = (OW - total) / 2;
    const y = top + li * lineH;
    ln.forEach((w, k) => {
      const u = b === BEATS[0] ? 1 : easeOut((lt - 0.05 - wi * 0.07) / 0.35);
      const a = u * fadeOut;
      if (a > 0.01) {
        const isNum = /^\d/.test(w) && b.number;
        ctx.save();
        ctx.globalAlpha = a;
        ctx.font = fontFor(w, b, size);
        ctx.shadowColor = 'rgba(34,17,10,0.75)'; ctx.shadowBlur = 22; ctx.shadowOffsetY = 4;
        ctx.fillStyle = isNum ? '#ffd27a' : '#fff3df';
        ctx.fillText(w, x, y + (1 - u) * 26);
        ctx.restore();
      }
      x += widths[k] + space; wi++;
    });
  });
}

function drawCounter(t, st) {
  const count = beat('count'), tap = beat('tap');
  let n = null, label = '';
  if (t >= count.start && t < tap.start) {
    const u = clamp((t - count.start - 0.3) / (count.dur - 0.9), 0, 1);
    n = Math.min(22, Math.floor(u * 22 + (u > 0 ? 1 : 0)));
    if (t - count.start < 0.3) n = 0;
    label = 'cars counted';
  } else if (t >= tap.start) {
    n = st.stuck; label = 'cars stuck so far';
  }
  if (n == null) return;
  const fadeIn = clamp((t - (t >= tap.start ? tap.start : count.start)) / 0.3, 0, 1);
  ctx.save();
  ctx.globalAlpha = fadeIn;
  ctx.shadowColor = 'rgba(34,17,10,0.7)'; ctx.shadowBlur = 16; ctx.shadowOffsetY = 3;
  ctx.textBaseline = 'alphabetic';
  ctx.font = `700 120px ${FONT}`;
  ctx.fillStyle = n >= 22 && t >= tap.start ? '#ffd27a' : '#fff3df';
  const ns = String(n);
  ctx.fillText(ns, 80, 1790);
  const nw = ctx.measureText(ns).width;
  ctx.font = `600 56px ${FONT}`;
  ctx.fillStyle = 'rgba(255,243,223,0.8)';
  ctx.fillText('/ 22', 80 + nw + 16, 1790);
  ctx.font = `500 40px ${FONT}`;
  ctx.fillStyle = 'rgba(255,243,223,0.9)';
  ctx.fillText(label, 84, 1648);
  ctx.restore();
}

function compose(rgba, t, st) {
  upscale(rgba);
  drawCaption(t);
  drawCounter(t, st);
  return ctx.getImageData(0, 0, OW, OH).data;
}

module.exports = { compose, canvas, OW, OH };
