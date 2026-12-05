#!/usr/bin/env node
// Side-by-side quality check: N of our composited frames over N reference frames cut from contact sheets, same size.
//   node toolkits/pixel-space/tools/short-compare.mjs <film> --ours 0.4,24.5,26.9,38 --theirs sheet.png:0:0,sheet2.png:3:0,... [--cols 10] [--out file.png]
// A reference sheet is a grid of equal cells (default 10 columns); "file:col:row" picks a cell. For quality checks only, never published.
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { loadFilm, args } from "../render/load.mjs";
import { makeCompositor } from "../render/composite.mjs";
const require = createRequire(import.meta.url);
const { createCanvas, loadImage } = require("@napi-rs/canvas");
const A = args();
const { film, dir } = await loadFilm(A._[0]);
const comp = await makeCompositor(film);
const ours = String(A.ours).split(",").map(Number), theirs = String(A.theirs).split(",");
const W = 360, H = 640, cols = Number(A.cols || 10);
const c = createCanvas(W * ours.length, H * 2 + 40), x = c.getContext("2d");
x.fillStyle = "#222"; x.fillRect(0, 0, c.width, c.height); x.font = "18px sans-serif"; x.fillStyle = "#fff";
ours.forEach((t, i) => { const f = comp.canvas(Math.round(t * film.fps)); x.imageSmoothingEnabled = true; x.drawImage(f, i * W, 0, W, H); x.fillText(`ours ${t}s`, i * W + 6, H + 16); });
for (let i = 0; i < theirs.length; i++) {
  const [file, col, row] = theirs[i].split(":");
  const im = await loadImage(file);
  const cw = im.width / cols, ch = cw * (16 / 9);
  x.imageSmoothingEnabled = true;
  x.drawImage(im, Number(col) * cw, Number(row) * ch, cw, ch, i * W, H + 40, W, H);
}
x.fillText("reference (quality check only)", 6, H + 34);
const out = path.resolve(A.out || path.join(dir, "out", "side-by-side.png"));
fs.writeFileSync(out, c.toBuffer("image/png"));
console.log("wrote", out);
