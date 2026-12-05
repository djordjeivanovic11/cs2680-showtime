#!/usr/bin/env node
// Why Arcade brand assets: the "?" mark with its vermilion square, at every platform's upload size.
//   node channels/why-arcade/brand/export.mjs   -> channels/why-arcade/brand/assets/*.png
// Deterministic: pure functions of the fonts in brand/fonts and the constants below.

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createCanvas, GlobalFonts } from "../../../node_modules/@napi-rs/canvas/index.js";
import { drawMark, markBox, STROKE } from "./mark.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(here, "assets");
fs.mkdirSync(OUT, { recursive: true });
GlobalFonts.registerFromPath(path.join(here, "fonts", "Jost.ttf"), "Jost");
GlobalFonts.registerFromPath(path.join(here, "fonts", "GeistMono.ttf"), "Geist Mono");

export const INK = "#121110", PAPER = "#F3F0E8", VERMILION = "#FF4A1C";

function canvas(w, h, bg) {
  const c = createCanvas(w, h), x = c.getContext("2d");
  if (bg) { x.fillStyle = bg; x.fillRect(0, 0, w, h); }
  return { c, x };
}
const save = (c, name) => { fs.writeFileSync(path.join(OUT, name), c.toBuffer("image/png")); console.log("  " + name, `${c.width}x${c.height}`); };

/** The mark centred on (cx, cy), `height` px tall. */
const markCentered = (x, cx, cy, height, opts = {}) => drawMark(x, cx, cy, height, opts);

/** Lockup: ? why arcade, centred on (cx, cy); `height` = the mark's height. */
function lockup(x, cx, cy, height, { fg = PAPER, acc = VERMILION } = {}) {
  const b = markBox(STROKE), R = height / (b.y1 - b.y0), mw = (b.x1 - b.x0) * R;
  const wordSize = height * 0.56;
  x.font = `600 ${wordSize}px "Jost"`; x.letterSpacing = "0px"; x.textBaseline = "alphabetic";
  const word = "why arcade", ww = x.measureText(word).width;
  const gap = height * 0.26;
  const total = mw + gap + ww, left = cx - total / 2;
  drawMark(x, left + mw / 2, cy, height, { fg, acc });
  const m = x.measureText("x"); const xh = m.actualBoundingBoxAscent;
  x.fillStyle = fg;
  x.fillText(word, left + mw + gap, cy + height * 0.5 - (height * 0.5 - xh) * 0.15 - height * 0.12);
}

console.log("Why Arcade brand assets ->", path.relative(process.cwd(), OUT));

// Profile picture (Instagram, TikTok, YouTube, Facebook): square, platforms crop to a circle.
for (const [name, bg, fg] of [["avatar-ink-1080.png", INK, PAPER]]) {
  const { c, x } = canvas(1080, 1080, bg);
  markCentered(x, 540, 540, 640, { fg });
  save(c, name);
}
{ // YouTube asks for 800x800
  const { c, x } = canvas(800, 800, INK);
  markCentered(x, 400, 400, 474, { fg: PAPER });
  save(c, "avatar-ink-800.png");
}

// YouTube banner 2560x1440; everything inside the 1546x423 safe area (centre).
{
  const { c, x } = canvas(2560, 1440, INK);
  lockup(x, 1280, 720, 300);
  save(c, "youtube-banner-2560x1440.png");
}

// YouTube video watermark 150x150 (shown small in the corner of every video).
{
  const { c, x } = canvas(150, 150, null);
  x.fillStyle = INK; x.beginPath(); x.roundRect(0, 0, 150, 150, 34); x.fill();
  markCentered(x, 75, 75, 100, { fg: PAPER });
  save(c, "youtube-watermark-150.png");
}

// Facebook Page cover 1640x624 (lockup kept inside the centre that shows on phones).
{
  const { c, x } = canvas(1640, 624, INK);
  lockup(x, 820, 312, 220);
  save(c, "facebook-cover-1640x624.png");
}
