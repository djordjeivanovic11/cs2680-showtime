'use strict';
// node src/still.js <outdir> <t1> [t2 ...]   -> renders frames as PNG (full 1080x1920 composite, saved at half size)
// Use "beat:name:frac" to address a moment by beat.
const fs = require('fs');
const path = require('path');
const { createCanvas, loadImage } = require('@napi-rs/canvas');
const C = require('./core');
const S = require('./scenes');
const O = require('./overlay');
const { B } = require('./beats');

const out = process.argv[2];
fs.mkdirSync(out, { recursive: true });
(async () => {
  for (const arg of process.argv.slice(3)) {
    let t;
    if (arg.startsWith('beat:')) { const [, name, frac] = arg.split(':'); const b = B(name); t = b.t0 + b.dur * parseFloat(frac); }
    else t = parseFloat(arg);
    const f = Math.round(t * 60); t = f / 60;
    const t0 = Date.now();
    const sc = S.buildFrame(t);
    const buf = C.render(sc);
    O.compose(buf, sc.overlay);
    const png = O.toPNG();
    // save half-size for viewing
    const im = await loadImage(png);
    const cv = createCanvas(540, 960); const cx = cv.getContext('2d'); cx.drawImage(im, 0, 0, 540, 960);
    const name = path.join(out, `f${String(f).padStart(4, '0')}_${sc.overlay.beat}.png`);
    fs.writeFileSync(name, cv.toBuffer('image/png'));
    console.log(name, (Date.now() - t0) + 'ms', 'counter', sc.overlay.counter);
  }
})();
