'use strict';
// node still.js outdir t1 t2 ...   (times in seconds) -> PNGs with text, plus raw 360x640 PNG
const fs = require('fs');
const path = require('path');
const { render } = require('./src/engine');
const { sceneAt } = require('./src/scenes');
const { compose, canvas } = require('./src/compose');
const out = process.argv[2];
fs.mkdirSync(out, { recursive: true });
for (const a of process.argv.slice(3)) {
  const t = parseFloat(a);
  const f = Math.round(t * 60);
  const t0 = Date.now();
  const fb = render(sceneAt(f / 60));
  const ms = Date.now() - t0;
  compose(fb, f / 60);
  fs.writeFileSync(path.join(out, `f${String(f).padStart(4, '0')}.png`), canvas.toBuffer('image/png'));
  console.log(`t=${(f / 60).toFixed(2)} frame ${f}: ${ms} ms`);
}
