#!/usr/bin/env node
// Composited stills of a short (picture + grade + brand overlay, exactly what the render writes) and a contact sheet.
//   node toolkits/pixel-space/tools/short-frames.mjs <film> --at 0,0.5,3.2 [--out dir] [--sheet name.png] [--cols 6]
//   node toolkits/pixel-space/tools/short-frames.mjs <film> --every 3          # one frame every 3 s
//   node toolkits/pixel-space/tools/short-frames.mjs <film> --logical          # the bare graded 360x640 picture instead
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { loadFilm, args } from "../render/load.mjs";
import { makeCompositor } from "../render/composite.mjs";
const require = createRequire(import.meta.url);
const { createCanvas } = require("@napi-rs/canvas");

const A = args();
const dir = A._[0];
if (!dir) { console.error("usage: short-frames.mjs <film> --at t,t | --every s [--sheet f.png] [--cols n] [--logical]"); process.exit(2); }
const { film, dir: abs } = await loadFilm(dir);
const comp = await makeCompositor(film);
const times = A.at ? String(A.at).split(",").map(Number) : (() => { const e = Number(A.every || 3); const o = []; for (let t = 0; t < film.duration; t += e) o.push(+t.toFixed(3)); return o; })();
const out = path.resolve(A.out || path.join(abs, "out", "frames"));
fs.mkdirSync(out, { recursive: true });
const cells = [];
for (const t of times) {
  const f = Math.min(film.frameCount - 1, Math.round(t * film.fps));
  const c = A.logical ? comp.picture(f) : comp.canvas(f);
  const name = `t${String(t.toFixed(2)).padStart(6, "0")}.png`;
  fs.writeFileSync(path.join(out, name), c.toBuffer("image/png"));
  const cc = createCanvas(c.width, c.height); cc.getContext("2d").drawImage(c, 0, 0);
  cells.push({ t, c: cc });
}
const cols = Number(A.cols || Math.min(times.length, 6));
const cw = A.logical ? 180 : 270, ch = A.logical ? 320 : 480;
const rows = Math.ceil(cells.length / cols);
const sheet = createCanvas(cols * cw, rows * (ch + 22)), x = sheet.getContext("2d");
x.fillStyle = "#222"; x.fillRect(0, 0, sheet.width, sheet.height);
x.font = "16px sans-serif";
cells.forEach(({ t, c }, i) => {
  const cx = (i % cols) * cw, cy = Math.floor(i / cols) * (ch + 22);
  x.imageSmoothingEnabled = true; x.drawImage(c, cx, cy + 22, cw, ch);
  x.fillStyle = "#fff"; x.fillText(`${t.toFixed(2)} s`, cx + 4, cy + 16);
});
const sheetFile = path.join(out, A.sheet || "sheet.png");
fs.writeFileSync(sheetFile, sheet.toBuffer("image/png"));
console.log(`${cells.length} frames -> ${path.relative(process.cwd(), out)}, sheet ${path.relative(process.cwd(), sheetFile)}`);
