'use strict';
// 3x nearest-neighbour upscale, then smooth vector type on top at full resolution.
const { createCanvas, ImageData } = require('@napi-rs/canvas');
const { BEATS, byName, beatAt } = require('./beats');
const { clamp, smooth, ease, easeOut, mix } = require('./sdf');
const { W, H } = require('./engine');

const OW = W * 3, OH = H * 3;
const canvas = createCanvas(OW, OH);
const ctx = canvas.getContext('2d');
const big = new Uint8ClampedArray(OW * OH * 4);
const FONT = "'Avenir Next'";
const INK = '#2a160c', PAPER = '#fff4e0';

function upscale(src) {
  const s32 = new Uint32Array(src.buffer, src.byteOffset, W * H);
  const d32 = new Uint32Array(big.buffer);
  for (let y = 0; y < H; y++) {
    const row = y * W;
    for (let x = 0; x < W; x++) {
      const v = s32[row + x];
      const o = (y * 3) * OW + x * 3;
      d32[o] = v; d32[o + 1] = v; d32[o + 2] = v;
    }
    const r0 = (y * 3) * OW;
    d32.copyWithin(r0 + OW, r0, r0 + OW);
    d32.copyWithin(r0 + 2 * OW, r0, r0 + OW);
  }
}

function drawText(txt, x, y, size, alpha, align = 'center', weight = 700) {
  if (alpha <= 0.001) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.lineJoin = 'round';
  // soft shadow for depth, then a dark stroke, then paper fill (no boxes)
  ctx.shadowColor = 'rgba(30,14,6,0.45)';
  ctx.shadowBlur = size * 0.25;
  ctx.shadowOffsetY = size * 0.06;
  ctx.strokeStyle = INK;
  ctx.lineWidth = size * 0.16;
  ctx.strokeText(txt, x, y);
  ctx.shadowColor = 'transparent';
  ctx.fillStyle = PAPER;
  ctx.fillText(txt, x, y);
  ctx.restore();
}

// counter: counts toward 238 from the throw beat to the record reveal
const ANSWER = 238;
function counterValue(t) {
  const t0 = byName.throw.start, t1 = byName.record.start + byName.record.dur * 0.62;
  const f = clamp((t - t0) / (t1 - t0), 0, 1);
  return Math.round(ANSWER * Math.pow(f, 1.7));
}

function overlay(t) {
  const b = beatAt(t);
  const u = (t - b.start) / b.dur;
  // ---- caption ----
  let cap = null, capStart = 0, capEnd = b.dur;
  for (let i = 0; i < b.captions.length; i++) {
    const c = b.captions[i];
    if (u >= c[0]) { cap = c.slice(1); capStart = c[0] * b.dur; capEnd = i + 1 < b.captions.length ? b.captions[i + 1][0] * b.dur : b.dur; }
  }
  if (cap) {
    const lt = t - b.start;
    const isFirstFrameHook = b.name === 'hook';
    const aIn = isFirstFrameHook ? 1 : easeOut(clamp((lt - capStart) / 0.25, 0, 1));
    const aOut = b.name === 'catch' && capEnd >= b.dur ? 1 : 1 - clamp((lt - (capEnd - 0.18)) / 0.18, 0, 1);
    const a = Math.min(aIn, aOut);
    const rise = (1 - aIn) * 24;
    const size = b.name === 'hook' ? 104 : 88;
    const baseY = b.name === 'record' ? 760 : 330;
    let fs = b.name === 'record' ? 64 : size;
    ctx.font = `700 ${fs}px ${FONT}`;
    const wmax = Math.max(...cap.map((l) => ctx.measureText(l).width));
    if (wmax > OW - 140) fs = Math.floor(fs * (OW - 140) / wmax);
    cap.forEach((line, k) => drawText(line, OW / 2, baseY + rise + k * fs * 1.18, fs, a));
  }
  // ---- live counter ----
  const t0 = byName.throw.start;
  if (t >= t0) {
    const v = counterValue(t);
    const appear = easeOut(clamp((t - t0) / 0.4, 0, 1));
    const rec = byName.record;
    // fly to centre and grow during the record beat, back to the corner in the last beat
    const toC = ease(clamp((t - (rec.start + 0.1 * rec.dur)) / (0.3 * rec.dur), 0, 1)) * (1 - ease(clamp((t - (rec.end - 0.5)) / 0.5, 0, 1)));
    const label = `${v} m`;
    ctx.font = `800 68px ${FONT}`;
    const w0 = ctx.measureText(label).width;
    const x = mix(OW - 64 - w0 / 2, OW / 2, toC), y = mix(150, 640, toC);
    const size = mix(68, 230, toC);
    drawText(label, x, y, size, appear, 'center', 800);
  }
}

function compose(src, t) {
  upscale(src);
  ctx.putImageData(new ImageData(big, OW, OH), 0, 0);
  overlay(t);
  return ctx.getImageData(0, 0, OW, OH).data;
}

module.exports = { compose, OW, OH, canvas };
