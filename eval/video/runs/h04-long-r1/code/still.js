// usage: node still.js outdir t1 t2 ...   (times in seconds, or beatname[:offset])
const path = require('path');
const fs = require('fs');
const { savePNG, FPS } = require('./src/film');
const { B } = require('./src/beats');
const out = process.argv[2];
fs.mkdirSync(out, { recursive: true });
for (const a of process.argv.slice(3)) {
  let t;
  if (/^[a-z]/.test(a)) { const [n, o] = a.split(':'); t = B(n).start + parseFloat(o || '0'); } else t = parseFloat(a);
  const f = Math.round(t * FPS);
  const t0 = Date.now();
  savePNG(f, path.join(out, `f${String(f).padStart(4, '0')}_${a.replace(':', '-')}.png`));
  console.log(a, 'frame', f, (Date.now() - t0) + 'ms');
}
