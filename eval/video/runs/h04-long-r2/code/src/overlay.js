// Upscale 3x nearest-neighbour, then draw lowercase vector type at full resolution.
import { createCanvas } from '@napi-rs/canvas';
import { W, H, sat, easeOut, easeInOut, mix } from './core.js';
import { B, beatAt, prog, local } from './beats.js';
import { counterAt } from './timeline.js';

const S = 3, OW = W * S, OH = H * S;
const canvas = createCanvas(OW, OH);
const ctx = canvas.getContext('2d');
const big = new Uint8ClampedArray(OW * OH * 4);
const big32 = new Uint32Array(big.buffer);
const FONT = '"Avenir Next"';
const PAPER = '#fff3dc';

export function upscale(rgba) {
  const src32 = new Uint32Array(rgba.buffer, rgba.byteOffset, W * H);
  for (let y = 0; y < H; y++) {
    const row = y * S * OW;
    for (let x = 0; x < W; x++) {
      const v = src32[y * W + x];
      const o = row + x * S;
      big32[o] = v; big32[o + 1] = v; big32[o + 2] = v;
    }
    big32.copyWithin(row + OW, row, row + OW);
    big32.copyWithin(row + 2 * OW, row, row + OW);
  }
}

// caption schedule: [beat, from (s into beat), to, text]
const CAPS = [
  ['hook', 0, 2.3, "why don't spiders stick"],
  ['hook', 2.3, 4.5, 'to their own webs?'],
  ['trap', 0.9, 5.0, 'this web is a trap'],
  ['beads', 0.4, 4.5, 'beads of glue'],
  ['spokes', 0.3, 4.5, 'the spokes stay dry'],
  ['build', 0.4, 5.0, 'building means touching glue'],
  ['count', 0.3, 4.5, 'again and again'],
  ['hairs', 0.4, 5.5, '1. a forest of hairs'],
  ['driptip', 0.4, 5.5, 'glue slides off the tips'],
  ['pullback', 0.3, 5.0, '2. pull straight back'],
  ['coat', 0.3, 5.0, '3. a non-stick coat'],
  ['washed', 0.6, 5.0, 'wash it off: it sticks'],
  ['answer', 1.0, 3.4, 'pushes per hind leg, one web'],
  ['answer', 3.4, 6.0, 'never once stuck'],
];

function shadowText(txt, x, y, alpha, size, weight = 700, align = 'center') {
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.globalAlpha = alpha;
  ctx.shadowColor = 'rgba(28,14,6,0.75)';
  ctx.shadowBlur = size * 0.35;
  ctx.shadowOffsetY = size * 0.06;
  ctx.fillStyle = PAPER;
  ctx.fillText(txt, x, y);
  ctx.shadowBlur = 0; ctx.shadowOffsetY = 0; ctx.shadowColor = 'transparent';
  ctx.globalAlpha = 1;
}

const fmt = (n) => Math.round(n).toLocaleString('en-US');

export function drawOverlay(t) {
  // captions
  for (const [bn, a, b, txt] of CAPS) {
    const t0 = B[bn].t0 + a, t1 = B[bn].t0 + b;
    if (t < t0 - 0.001 || t >= t1) continue;
    const isFirst = bn === 'hook' && a === 0;
    const fin = isFirst ? 1 : easeOut((t - t0) / 0.25);
    const last = t1 >= B.answer.t1 - 0.01;
    const fout = last ? 1 : sat((t1 - t) / 0.2);
    const al = Math.min(fin, fout);
    const rise = (1 - fin) * 24;
    const y = 1590 + rise;
    let size = 84;
    ctx.font = `700 ${size}px ${FONT}`;
    while (ctx.measureText(txt).width > 960) { size -= 2; ctx.font = `700 ${size}px ${FONT}`; }
    shadowText(txt, OW / 2, y, al, size);
  }
  // live counter
  const c = counterAt(t);
  if (c.visible > 0) {
    const m = c.move; // 0 corner, 1 centre
    const x = mix(1020, OW / 2, m), y = mix(190, 560, m);
    const size = mix(104, 250, m);
    const align = m > 0.5 ? 'center' : 'right';
    const xx = align === 'center' ? x : x;
    shadowText(fmt(c.value), m > 0.5 ? OW / 2 : xx, y, c.visible, size, 700, align);
    // label
    if (c.label > 0) shadowText('pushes', m > 0.5 ? OW / 2 : xx, y + 52, c.visible * c.label, 46, 700, align);
    if (c.credit > 0) shadowText('briceño & eberhard, 2012', OW / 2, 1700, c.credit, 38, 500, 'center');
  }
}

export async function compose(rgba, t, fmt_ = 'raw') {
  upscale(rgba);
  const img = ctx.createImageData(OW, OH);
  img.data.set(big);
  ctx.putImageData(img, 0, 0);
  drawOverlay(t);
  if (fmt_ === 'png') return canvas.encode('png');
  return ctx.getImageData(0, 0, OW, OH).data;
}
