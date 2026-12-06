'use strict';
// 3x nearest-neighbour upscale + smooth vector type on top (full resolution).
const { createCanvas, GlobalFonts } = require('@napi-rs/canvas');
const C = require('./core');
const OW = C.W * 3, OH = C.H * 3;

let FONT = 'sans-serif';
for (const [p, name] of [['/System/Library/Fonts/Avenir Next.ttc', 'Avenir Next'], ['/System/Library/Fonts/HelveticaNeue.ttc', 'Helvetica Neue']]) {
  try { if (GlobalFonts.registerFromPath(p, name)) { FONT = name; break; } } catch (e) { /* try next */ }
}

const canvas = createCanvas(OW, OH);
const ctx = canvas.getContext('2d');
const big = new Uint8ClampedArray(OW * OH * 4);
const img = ctx.createImageData(OW, OH);

function upscale(src) {
  const W = C.W;
  for (let y = 0; y < C.H; y++) {
    for (let x = 0; x < W; x++) {
      const si = (y * W + x) * 4;
      const r = src[si], g = src[si + 1], b = src[si + 2];
      for (let dy = 0; dy < 3; dy++) {
        let di = ((y * 3 + dy) * OW + x * 3) * 4;
        for (let dx = 0; dx < 3; dx++) { big[di] = r; big[di + 1] = g; big[di + 2] = b; big[di + 3] = 255; di += 4; }
      }
    }
  }
}

function wrap(words, maxW) {
  if (ctx.measureText(words).width <= maxW) return [words];
  // two balanced lines
  const parts = words.split(' '); let best = null, bw = 1e9;
  for (let i = 1; i < parts.length; i++) {
    const a = parts.slice(0, i).join(' '), b = parts.slice(i).join(' ');
    const w = Math.max(ctx.measureText(a).width, ctx.measureText(b).width);
    if (w < bw) { bw = w; best = [a, b]; }
  }
  if (bw <= maxW) return best;
  return wrapGreedy(words, maxW);
}
function wrapGreedy(words, maxW) {
  const parts = words.split(' '); const lines = []; let cur = '';
  for (const p of parts) { const tryL = cur ? cur + ' ' + p : p; if (ctx.measureText(tryL).width > maxW && cur) { lines.push(cur); cur = p; } else cur = tryL; }
  if (cur) lines.push(cur);
  return lines;
}

const PAPER = '#fff3dc', INKS = 'rgba(40,14,4,0.55)';
function drawText(ov) {
  ctx.textBaseline = 'alphabetic';
  // caption
  if (ov.words && ov.alpha > 0.001) {
    ctx.save();
    ctx.globalAlpha = ov.alpha;
    const size = 80;
    ctx.font = `600 ${size}px "${FONT}"`;
    ctx.textAlign = 'center';
    const lines = wrap(ov.words.toLowerCase(), 990);
    const y0 = 330 + (1 - Math.min(1, ov.alpha * 1.2)) * 14;
    ctx.shadowColor = INKS; ctx.shadowBlur = 18; ctx.shadowOffsetY = 4;
    ctx.fillStyle = PAPER;
    lines.forEach((l, i) => ctx.fillText(l, OW / 2, y0 + i * size * 1.12));
    ctx.restore();
  }
  // live counter in the top-left corner
  {
    ctx.save();
    const isRec = ov.beat === 'record' || ov.beat === 'catch';
    const pop = isRec ? Math.min(1, ov.lt / 0.5) : 0;
    const size = 64 + 34 * (ov.beat === 'catch' ? 1 : pop);
    ctx.font = `700 ${size}px "${FONT}"`;
    ctx.textAlign = 'left';
    ctx.shadowColor = INKS; ctx.shadowBlur = 14; ctx.shadowOffsetY = 3;
    ctx.fillStyle = ov.counter >= 238 ? '#ffd27a' : PAPER;
    const num = String(ov.counter);
    ctx.fillText(num, 64, 150 + (size - 64) * 0.9);
    const wNum = ctx.measureText(num).width;
    ctx.font = `600 ${Math.round(size * 0.55)}px "${FONT}"`;
    ctx.fillText(' m', 64 + wNum, 150 + (size - 64) * 0.9);
    ctx.restore();
  }
}

function compose(src, ov) {
  upscale(src);
  img.data.set(big);
  ctx.putImageData(img, 0, 0);
  drawText(ov);
  return ctx.getImageData(0, 0, OW, OH).data;
}
function toPNG() { return canvas.toBuffer('image/png'); }

module.exports = { compose, toPNG, OW, OH, FONT };
