// Frame assembly: frame f -> 1080x1920 RGBA. Pure function of t = f/60.
'use strict';
const path = require('path');
const E = require('./engine');
const { BEATS, TOTAL, beatAt, B, lt } = require('./beats');
const { renderWebShot, kicksDone, KICKS, CONTACTS } = require('./webscene');
let macro = null;
try { macro = require('./macro'); } catch (e) { if (e.code !== 'MODULE_NOT_FOUND') throw e; }
const { createCanvas, GlobalFonts } = require('@napi-rs/canvas');

GlobalFonts.registerFromPath('/System/Library/Fonts/Avenir Next.ttc', 'Avenir Next');
const FPS = 60, OW = 1080, OH = 1920;
const FRAMES = Math.round(TOTAL * FPS);

const low = new Uint8ClampedArray(E.W * E.H * 4);
let canvas = null, ctx = null, img = null;

function renderLow(t) {
  const b = beatAt(t);
  const macroBeats = ['hairs', 'tips', 'onebyone', 'coat', 'shaved'];
  if (macroBeats.includes(b.name) && macro) macro.renderMacro(t, b.name);
  else renderWebShot(t, b.name);
  E.gradeTo(low, [1.0, 0.7, 0.36], 0.2);
  return low;
}

// ---------- counter ----------
const KICK_END = kicksDone(B('again').end);
function counterValue(t) {
  if (t < B('kick').start) return null;
  if (t < B('again').end) return kicksDone(t);
  const t0 = B('again').end, t1 = B('answer').start + 1.6;
  const u = E.clamp((t - t0) / (t1 - t0), 0, 1);
  const k = u * u * (3 - 2 * u);
  const v = Math.exp(Math.log(Math.max(1, KICK_END)) + (Math.log(1500) - Math.log(Math.max(1, KICK_END))) * k);
  return Math.min(1500, Math.round(v));
}
const fmt = (n) => n.toLocaleString('en-US');

function drawText(t) {
  const b = beatAt(t);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  const shadow = () => { ctx.shadowColor = 'rgba(30,16,6,0.85)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 4; };
  // caption (not in answer beat, which uses the big number)
  if (b.name !== 'answer') {
    const fin = E.easeOut(b.local / 0.3), fout = 1 - E.ease((b.local - (b.dur - 0.2)) / 0.2);
    const a = Math.min(fin, b.index === BEATS.length - 1 ? 1 : fout);
    const firstBeat = b.index === 0; // frame one already shows the question
    const alpha = firstBeat ? Math.min(1, fout) : a;
    ctx.globalAlpha = alpha;
    shadow();
    ctx.fillStyle = '#fff3dc';
    ctx.font = '600 84px "Avenir Next"';
    const y = 360 + (firstBeat ? 0 : (1 - fin) * 24);
    // split "trick x:" prefix to a smaller line
    const m = b.text.match(/^(trick \w+:)\s(.*)$/);
    if (m) {
      ctx.font = '500 52px "Avenir Next"'; ctx.fillStyle = '#ffd37a';
      ctx.fillText(m[1], OW / 2, y - 92);
      ctx.font = '600 88px "Avenir Next"'; ctx.fillStyle = '#fff3dc';
      ctx.fillText(m[2], OW / 2, y);
    } else {
      const w = ctx.measureText(b.text).width;
      if (w > 940) ctx.font = `600 ${Math.floor(84 * 940 / w)}px "Avenir Next"`;
      ctx.fillText(b.text, OW / 2, y);
    }
    ctx.globalAlpha = 1;
  }
  // counter
  const v = counterValue(t);
  if (v !== null) {
    const ta = lt(t, 'answer');
    const mv = E.easeIO((ta - 1.6) / 0.9); // move to centre in answer
    const appear = E.easeOut(lt(t, 'kick') / 0.4);
    const x = E.mix(1010, OW / 2, mv), y = E.mix(150, 700, mv);
    const size = E.mix(96, 250, mv);
    shadow();
    ctx.globalAlpha = appear;
    ctx.textAlign = mv > 0.5 ? 'center' : 'right';
    const xx = mv > 0.5 ? x : E.mix(1010, OW / 2 + ctx.measureText(fmt(v)).width / 2, mv);
    ctx.font = `700 ${size.toFixed(1)}px "Avenir Next"`;
    // pulse when a contact lands
    let pulse = 0;
    if (t < B('again').end) {
      for (const tc of CONTACTS) { if (t >= tc && t < tc + 0.25) pulse = 1 - (t - tc) / 0.25; }
    }
    ctx.fillStyle = pulse > 0 ? '#ffe9a8' : '#fff3dc';
    ctx.save();
    ctx.translate(mv > 0.5 ? x : xx, y);
    ctx.scale(1 + pulse * 0.12, 1 + pulse * 0.12);
    ctx.fillText(fmt(v), 0, 0);
    ctx.restore();
    // label
    ctx.font = `500 ${E.mix(40, 64, mv).toFixed(1)}px "Avenir Next"`;
    ctx.fillStyle = '#ffd37a';
    const late = E.ease((ta - 4.4) / 0.3);
    const label = mv < 0.5 ? 'pushes' : late < 0.5 ? B('answer').text : 'and she never gets stuck';
    const la = (mv < 0.5 ? 1 - mv * 2 : (mv - 0.5) * 2) * (late > 0 && late < 1 ? Math.abs(late - 0.5) * 2 : 1);
    ctx.globalAlpha = appear * la;
    ctx.fillText(label, mv > 0.5 ? x : xx, y + E.mix(56, 110, mv));
    ctx.globalAlpha = 1;
    ctx.textAlign = 'center';
  }
  ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
}

function renderFrame(f) {
  const t = f / FPS;
  renderLow(t);
  if (!canvas) { canvas = createCanvas(OW, OH); ctx = canvas.getContext('2d'); img = ctx.createImageData(OW, OH); }
  const d = img.data;
  // nearest-neighbour 3x
  for (let y = 0; y < E.H; y++) {
    for (let x = 0; x < E.W; x++) {
      const si = (y * E.W + x) * 4;
      const r = low[si], g = low[si + 1], b = low[si + 2];
      for (let dy = 0; dy < 3; dy++) {
        let o = ((y * 3 + dy) * OW + x * 3) * 4;
        for (let dx = 0; dx < 3; dx++) { d[o] = r; d[o + 1] = g; d[o + 2] = b; d[o + 3] = 255; o += 4; }
      }
    }
  }
  ctx.putImageData(img, 0, 0);
  drawText(t);
  return ctx.getImageData(0, 0, OW, OH).data;
}

function savePNG(f, file) {
  renderFrame(f);
  require('fs').writeFileSync(file, canvas.toBuffer('image/png'));
}

module.exports = { renderFrame, savePNG, FRAMES, FPS, OW, OH, renderLow };
