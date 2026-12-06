// Upscale 3x nearest-neighbour and draw vector type on top at full resolution.
const { createCanvas } = require('@napi-rs/canvas');
const { BEATS, beatAt, beat } = require('./beats');
const { visibleCount } = require('./scene');

const W = 1080, H = 1920;
const FONT = 'Avenir Next';
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
const easeOut = (x) => 1 - Math.pow(1 - clamp(x, 0, 1), 3);

// where the caption sits per beat (y of baseline, px) so it never covers the subject
const CAP_Y = { hook: 330, lineup: 300, count: 1560, cruise: 300, tap: 300, chain: 300, stop: 300, wave: 1650, name: 1650, why: 300, fix: 300, flow: 1650, end: 1600 };

function makeOverlay() {
  const small = createCanvas(360, 640), sctx = small.getContext('2d');
  const big = createCanvas(W, H), ctx = big.getContext('2d');
  const img = sctx.createImageData(360, 640);

  function shadowText(txt, x, y, size, weight, alpha, align = 'center') {
    ctx.font = `${weight} ${size}px "${FONT}"`;
    ctx.textAlign = align; ctx.textBaseline = 'alphabetic';
    ctx.globalAlpha = alpha;
    ctx.fillStyle = 'rgba(42,23,15,0.55)';
    ctx.shadowColor = 'rgba(42,23,15,0.65)'; ctx.shadowBlur = size * 0.35; ctx.shadowOffsetY = size * 0.04;
    ctx.fillText(txt, x, y + size * 0.05);
    ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
    ctx.fillStyle = '#fff4e2';
    ctx.fillText(txt, x, y);
    ctx.globalAlpha = 1;
  }

  // wrap to at most two lines, each within maxW
  function lines(txt, size, weight, maxW) {
    ctx.font = `${weight} ${size}px "${FONT}"`;
    if (ctx.measureText(txt).width <= maxW) return [txt];
    const w = txt.split(' ');
    let best = [txt], bestDiff = 1e9;
    for (let k = 1; k < w.length; k++) {
      const a = w.slice(0, k).join(' '), b = w.slice(k).join(' ');
      const d = Math.max(ctx.measureText(a).width, ctx.measureText(b).width);
      if (d < bestDiff) { bestDiff = d; best = [a, b]; }
    }
    return best;
  }

  return function compose(rgba, t) {
    img.data.set(rgba);
    sctx.putImageData(img, 0, 0);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(small, 0, 0, W, H);

    const b = beatAt(t);
    const local = t - b.start;
    const aIn = b.name === 'hook' ? 1 : easeOut(local / 0.35); // frame one already shows the question
    const aOut = 1 - clamp((local - (b.dur - 0.25)) / 0.25, 0, 1);
    const alpha = Math.min(aIn, aOut);
    const rise = (1 - aIn) * 40;
    const y0 = CAP_Y[b.name] + rise;

    if (b.big) {
      // big sourced number, words saying what it is beneath
      const size = 380;
      const pop = 0.85 + 0.15 * easeOut(local / 0.3);
      ctx.save(); ctx.translate(W / 2, 1020); ctx.scale(pop, pop);
      shadowText(b.big, 0, 0, size, 700, alpha);
      ctx.restore();
      const rest = b.text.replace(b.big, '').trim();
      shadowText(rest, W / 2, 1190 + rise, 84, 600, alpha);
    } else if (b.small) {
      shadowText('source:', W / 2, y0 - 70, 46, 500, alpha * 0.9);
      shadowText(b.text, W / 2, y0, 60, 600, alpha);
    } else {
      const size = b.name === 'hook' ? 96 : 84;
      const ls = lines(b.text, size, 700, 940);
      ls.forEach((ln, k) => shadowText(ln, W / 2, y0 + k * size * 1.12, size, 700, alpha));
    }

    // live counter, top-left: counts the cars up to the answer
    const lineStart = beat('lineup').start;
    if (t >= lineStart - 0.01) {
      const n = visibleCount(t);
      const ca = easeOut((t - lineStart) / 0.4) * (1 - clamp((t - (beat('end').end - 0.4)) / 0.4, 0, 1));
      shadowText(String(n), 70, 205, 120, 700, ca, 'left');
      shadowText('cars', 74, 255, 40, 600, ca * 0.9, 'left');
    }
    return ctx.getImageData(0, 0, W, H).data;
  };
}

module.exports = { makeOverlay, W, H };
