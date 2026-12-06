// Render chosen times to PNG for checking: node src/still.js out_dir t1 t2 ...  (or beat names)
const fs = require('fs');
const path = require('path');
const { renderFrame } = require('./render');
const { compose, canvas } = require('./overlay');
const { beat } = require('./beats');

const outDir = process.argv[2];
fs.mkdirSync(outDir, { recursive: true });
for (const arg of process.argv.slice(3)) {
  let t;
  if (/^[a-z]+(@[\d.]+)?$/.test(arg)) { const [n, off] = arg.split('@'); t = beat(n).start + (off ? parseFloat(off) : beat(n).dur / 2); }
  else t = parseFloat(arg);
  const f = Math.round(t * 60); t = f / 60;
  const t0 = Date.now();
  const { rgba, st } = renderFrame(t);
  const ms = Date.now() - t0;
  compose(rgba, t, st);
  const file = path.join(outDir, `f${String(f).padStart(4, '0')}_${arg.replace('@', '_')}.png`);
  fs.writeFileSync(file, canvas.toBuffer('image/png'));
  console.log(file, ms + 'ms');
}
