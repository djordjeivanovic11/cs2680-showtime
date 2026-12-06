'use strict';
// node src/sheet.js out.png img1 img2 ... -> grid contact sheet (3 per row)
const fs = require('fs');
const { createCanvas, loadImage } = require('@napi-rs/canvas');
(async () => {
  const [out, ...ims] = process.argv.slice(2);
  const imgs = await Promise.all(ims.map(p => loadImage(fs.readFileSync(p))));
  const cols = Math.min(3, imgs.length), rows = Math.ceil(imgs.length / cols);
  const w = 540, h = 960;
  const cv = createCanvas(cols * w, rows * h); const cx = cv.getContext('2d');
  imgs.forEach((im, i) => cx.drawImage(im, (i % cols) * w, Math.floor(i / cols) * h, w, h));
  fs.writeFileSync(out, cv.toBuffer('image/png'));
})();
