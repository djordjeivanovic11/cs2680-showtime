// usage: node sheet.js dir out.png [cols]  -> contact sheet of all PNGs in dir (each scaled to 360x640)
const fs = require('fs'), path = require('path');
const { createCanvas, loadImage } = require('@napi-rs/canvas');
(async () => {
  const dir = process.argv[2], out = process.argv[3], cols = +(process.argv[4] || 4);
  const files = fs.readdirSync(dir).filter((f) => f.endsWith('.png')).sort();
  const rows = Math.ceil(files.length / cols);
  const c = createCanvas(360 * cols, 640 * rows), ctx = c.getContext('2d');
  ctx.imageSmoothingEnabled = true;
  for (let i = 0; i < files.length; i++) {
    const im = await loadImage(path.join(dir, files[i]));
    ctx.drawImage(im, (i % cols) * 360, Math.floor(i / cols) * 640, 360, 640);
    ctx.fillStyle = '#fff'; ctx.font = '16px sans-serif'; ctx.fillText(files[i], (i % cols) * 360 + 6, Math.floor(i / cols) * 640 + 630);
  }
  fs.writeFileSync(out, c.toBuffer('image/png'));
})();
