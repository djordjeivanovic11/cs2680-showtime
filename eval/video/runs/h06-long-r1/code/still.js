// Render chosen moments to PNG for checking: node still.js <t|beat[:frac]> ...
const fs = require('fs');
const path = require('path');
const { createCanvas } = require('@napi-rs/canvas');
const { renderFrame } = require('./src/render');
const { makeOverlay, W, H } = require('./src/overlay');
const { beat } = require('./src/beats');

const outDir = process.env.OUT || path.join(__dirname, 'stills');
fs.mkdirSync(outDir, { recursive: true });
const compose = makeOverlay();
const raw = process.env.RAW === '1';
for (const arg of process.argv.slice(2)) {
  let t;
  if (/^[\d.]+$/.test(arg)) t = parseFloat(arg);
  else { const [n, f] = arg.split(':'); const b = beat(n); t = b.start + b.dur * (f ? parseFloat(f) : 0.5); }
  const f = Math.round(t * 60); t = f / 60;
  const t0 = Date.now();
  const fb = renderFrame(t);
  const ms = Date.now() - t0;
  let cw = W, ch = H, data;
  if (raw) { cw = 360; ch = 640; data = fb; } else data = compose(fb, t);
  const c = createCanvas(cw, ch); const ctx = c.getContext('2d');
  const id = ctx.createImageData(cw, ch); id.data.set(data); ctx.putImageData(id, 0, 0);
  const name = path.join(outDir, `f${String(f).padStart(4, '0')}_${arg.replace(/[:.]/g, '_')}.png`);
  fs.writeFileSync(name, c.toBuffer('image/png'));
  console.log(name, ms + 'ms');
}
