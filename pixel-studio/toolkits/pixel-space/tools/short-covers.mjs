#!/usr/bin/env node
// Covers for a short, one per platform at its cover size (all 9:16, 1080x1920): the film's best frame full bleed (graded picture,
// no words), the lowercase question bottom-left in the display face ending in the brand mark (its square at least 14 px on a
// 360 px tile = 42 px at 1080), a soft ink fade, never a box. Each platform places the block clear of its own UI.
//   node toolkits/pixel-space/tools/short-covers.mjs films/<channel>/<slug> [--at 6.5]
// Writes out/covers/{instagram,tiktok,youtube}.png, instagram-grid-preview.png (the 3:4 centre crop) and a 360 px tile test.
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import { loadFilm, args } from "../render/load.mjs";
import { makeCompositor } from "../render/composite.mjs";
const require = createRequire(import.meta.url);
const { createCanvas } = require("@napi-rs/canvas");

export const COVER_SIZES = {
  // bottom = lowest y the question block may reach; see skills/virality-* safe zones
  instagram: { w: 1080, h: 1920, bottom: 1600, note: "inside the 3:4 grid crop (y 240-1680), clear of the caption" },
  tiktok: { w: 1080, h: 1920, bottom: 1470, note: "above the caption and sound row, left of the buttons" },
  youtube: { w: 1080, h: 1920, bottom: 1500, note: "above the Shorts title and channel row" },
};

export async function makeCovers(dir, { at = null, log = console.log } = {}) {
  const abs = path.resolve(dir);
  const { film } = await loadFilm(abs);
  const shortMod = (await import(pathToFileURL(path.join(abs, "short.js")).href)).default;
  const brandMod = (await import(pathToFileURL(path.join(abs, "film.js")).href)).default.overlay.brand;
  const comp = await makeCompositor(film);
  const t = at ?? shortMod.cover?.at ?? film.duration * 0.15;
  const pic = comp.picture(Math.round(t * film.fps));
  const q = (shortMod.question || shortMod.title).replace(/\?$/, "").trim();
  const F = brandMod.fonts.display.family;
  const out = path.join(abs, "out", "covers");
  fs.mkdirSync(out, { recursive: true });
  const report = [];
  for (const [name, S] of Object.entries(COVER_SIZES)) {
    const c = createCanvas(S.w, S.h), x = c.getContext("2d");
    x.imageSmoothingEnabled = false;
    // full-bleed picture, integer-scaled crop of the 360x640 canvas
    x.drawImage(pic, 0, 0, S.w, S.h);
    // a film's own vector layer (kit/shortbrand.js opts.art), when it has one, sits on the picture as in the film
    if (film.overlay?.art) { x.save(); x.scale(S.w / 1080, S.h / 1920); film.overlay.art(x, { t, W: 1080, H: 1920, fonts: brandMod.fonts, brand: brandMod }); x.restore(); }
    // block layout: wrap the question so the last line plus the mark fits
    const markH = 360;
    const mw = markH * 0.589;                  // mark width (box 2.52 R over 4.28 R)
    const maxW = S.w - 72 * 2 - mw - 40;     // the mark stands to the right of the text block, bottom-aligned
    const words = q.split(/\s+/);
    // 2026-11-13 (hummingbird-pee): a single word wider than maxW ("hummingbirds") ran into the mark; shrink the type until every
    // line fits (unchanged for questions that already fit at 124 px)
    let size = 124, lineH = 134, lines = [];
    for (let k = 0; k < 8; k++) {
      x.font = `600 ${size}px "${F}"`;
      lines = []; let cur = "";
      for (const w of words) { const test = cur ? cur + " " + w : w; if (x.measureText(test).width > maxW && cur) { lines.push(cur); cur = w; } else cur = test; }
      lines.push(cur);
      if (Math.max(...lines.map((l) => x.measureText(l).width)) <= maxW) break;
      size -= 8; lineH = Math.round(size * 1.08);
    }
    const blockH = Math.max(lines.length * lineH, markH * 0.9);
    const bottom = S.bottom;
    const top = bottom - blockH;
    // soft ink fade (a gradient, not a box)
    const g = x.createLinearGradient(0, top - 380, 0, S.h);
    g.addColorStop(0, "rgba(18,17,16,0)"); g.addColorStop(0.35, "rgba(18,17,16,0.55)"); g.addColorStop(1, "rgba(18,17,16,0.86)");
    x.fillStyle = g; x.fillRect(0, top - 380, S.w, S.h - top + 380);
    x.fillStyle = brandMod.paper; x.textBaseline = "alphabetic";
    lines.forEach((ln, i) => x.fillText(ln, 72, top + (i + 1) * lineH - 24));
    const widest = Math.max(...lines.map((l) => x.measureText(l).width));
    // the mark ends the question: right of the block (after the last line), its square's bottom a little under the last baseline
    const lastW = x.measureText(lines[lines.length - 1]).width;
    const mcx = 72 + Math.max(lastW + 28, Math.min(widest + 28, maxW + 28)) + mw / 2;
    const lastBase = top + lines.length * lineH - 24;
    const mcy = lastBase + 22 - markH / 2;
    const { R } = brandMod.drawMark(x, mcx, mcy, markH, { fg: brandMod.paper, acc: brandMod.accent });
    const sq = 0.52 * R;
    const tile = createCanvas(360, 640); const tx = tile.getContext("2d"); tx.imageSmoothingEnabled = true; tx.drawImage(c, 0, 0, 360, 640);
    fs.writeFileSync(path.join(out, `${name}.png`), c.toBuffer("image/png"));
    fs.writeFileSync(path.join(out, `${name}-tile-360.png`), tile.toBuffer("image/png"));
    if (name === "instagram") {
      const g2 = createCanvas(1080, 1440); g2.getContext("2d").drawImage(c, 0, -240);
      fs.writeFileSync(path.join(out, "instagram-grid-preview.png"), g2.toBuffer("image/png"));
    }
    const sqTile = sq / 3, inside = lastBase + 40 <= S.bottom + 60;
    report.push(`${name}: ${S.w}x${S.h}, square ${sq.toFixed(0)} px (${sqTile.toFixed(1)} px on a 360 tile ${sqTile >= 14 ? "ok" : "TOO SMALL"}), lines ${lines.length}, block bottom ${bottom} (${S.note})`);
    if (sqTile < 14 || !inside) throw new Error(`cover ${name}: ${report[report.length - 1]}`);
  }
  log(report.join("\n"));
  return report;
}

if (process.argv[1] && pathToFileURL((await import("node:fs")).realpathSync(process.argv[1])).href === import.meta.url) {
  const A = args();
  if (!A._[0]) { console.error("usage: short-covers.mjs <film-dir> [--at s]"); process.exit(2); }
  makeCovers(A._[0], { at: A.at ? Number(A.at) : null }).catch((e) => { console.error(e.stack || e); process.exit(1); });
}
