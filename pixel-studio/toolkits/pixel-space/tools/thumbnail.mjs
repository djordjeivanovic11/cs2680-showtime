// The film's thumbnail: pixel key art with 0-4 big bitmap words (no words is a real option;
// skills/thumbnail/SKILL.md says when).
//
//   node toolkits/pixel-space/tools/thumbnail.mjs <film-dir> --at b3+0.5s --text "LAST *BUS*"
//   node toolkits/pixel-space/tools/thumbnail.mjs <film-dir>                 # uses <film>/thumbnail.js
//   options: --at <cue | seconds>   film frame to use as the key art
//            --text "TWO WORDS"     0-4 words; *word* marks accent words; "" (or no text in the module) = none
//            --size 1080|4k         1920x1080 (default) or 3840x2160, YouTube's recommended size; both stay under 2 MB or fail
//            --font vt323|pixelify|silkscreen (default vt323)
//            --place top|center|bottom (default top), --align center|left
//            --color W --accent Y --outline K (palette keys)
//            --max-scale 4, --small-filter box|nearest, --out <dir> (default <film>/out)
//            --kicker "THE CAR THAT" (a small lead-in line above the words), --kicker-scale 1
//            --module <file> key-art module instead of <film>/thumbnail.js (a Test & Compare variant)
//            --name thumbnail-b  output basename (writes <name>.png and <name>-small.png)
//            --timing draft|<file> estimated preview timing; defaults to out/draft
//
// Key art comes from <film>/thumbnail.js when present: a default export that
// is either draw(g, ctx) or { draw?, at?, text?, place?, align?, font?, color?,
// accent?, outline?, maxScale?, kicker?, kickerScale? }. draw gets a Surface over the logical canvas
// with the film palette and ctx = { W, H, t, palette, film, frame(cue) };
// ctx.frame(cue) paints that film frame first, so key art can start from a
// shot and add to it. Without draw, --at picks the frame. CLI flags win.
//
// Words are bitmap text (runtime/text.js) at an integer glyph scale, the
// largest whose block fits the safe area and keeps clear of YouTube's
// duration badge (bottom right), with a 1-px outline and a 1-glyph-px drop
// shadow for contrast.
//
// Writes out/thumbnail.png at 1920x1080 (exact nearest-neighbour 4x of
// 480x270, 3x of 640x360; YouTube wants 16:9, >= 1280x720, <= 2 MB; 1280x720
// is not an integer scale of 480x270) and out/thumbnail-small.png at 320x180,
// the size of a thumbnail in a feed, to judge readability. The small preview
// is area-averaged by default, the way a browser shrinks it; nearest would
// drop a third of the logical rows and lie about thin strokes.

import fs from "node:fs";
import path from "node:path";
import { draftOut, timingBanner } from "../render/draft-timing.mjs";
import { fileURLToPath, pathToFileURL } from "node:url";
import { loadFilm, args } from "../render/load.mjs";
import { encodePNG, upscale } from "../render/png.mjs";
import { Framebuffer } from "../runtime/framebuffer.js";
import { Surface } from "../runtime/surface.js";
import { measureText, getFont } from "../runtime/text.js";
import "../kit/fonts/index.js";

export const OUT_SIZE = [1920, 1080];
export const SMALL_SIZE = [320, 180];
export const MAX_BYTES = 2 * 1000 * 1000; // YouTube's 2 MB, read conservatively

export const SIZES = { 1080: [1920, 1080], "4k": [3840, 2160] };

/** "LAST *BUS*" -> [{ w: "LAST", accent: false }, { w: "BUS", accent: true }]; "" or undefined -> [] (no words). */
export function parseWords(text) {
  const words = String(text ?? "")
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((tok) => {
      const accent = /^\*.+\*$/.test(tok);
      return { w: accent ? tok.slice(1, -1) : tok, accent };
    });
  if (words.length > 4) throw new Error(`thumbnail: ${words.length} words in "${text ?? ""}"; use 0-4 words (1-3 is better)`);
  return words;
}

/** Integer scale from the logical canvas to the output size, or throw. */
export function outputScale(W, H, [OW, OH] = OUT_SIZE) {
  const k = OW / W;
  if (!Number.isInteger(k) || H * k !== OH) throw new Error(`thumbnail: ${W}x${H} does not scale by an integer to ${OW}x${OH}`);
  return k;
}

/**
 * Safe area in logical px: 5% side and 6% top/bottom margins, plus the
 * keep-out box YouTube's duration badge covers (bottom-right 22% x 15%).
 */
export function safeArea(W, H) {
  const mx = Math.round(W * 0.05);
  const my = Math.round(H * 0.06);
  const kw = Math.round(W * 0.22);
  const kh = Math.round(H * 0.15);
  return { x: mx, y: my, w: W - 2 * mx, h: H - 2 * my, keepOut: { x: W - kw, y: H - kh, w: kw, h: kh } };
}

const overlaps = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

/** Every way to break words into 1..maxLines lines, in order. */
function splits(words, maxLines) {
  const out = [];
  const n = words.length;
  for (let mask = 0; mask < 1 << (n - 1); mask++) {
    const lines = [[words[0]]];
    for (let i = 1; i < n; i++) {
      if (mask & (1 << (i - 1))) lines.push([words[i]]);
      else lines[lines.length - 1].push(words[i]);
    }
    if (lines.length <= maxLines) out.push(lines);
  }
  return out;
}

/**
 * Lay out 2-4 words as a text block. Picks the largest integer glyph scale
 * (<= maxScale) and, at that scale, the fewest lines, then the narrowest
 * block. The block, including outline and shadow, sits inside the safe area,
 * is at most maxHeight of its height, and never covers the duration badge.
 * Returns { scale, lines: [{ text, words, x, y, w, h }], box, outline, shadow }
 * where (x, y) is the drawText origin of a line (top of its line box).
 */
export function layoutTitle(words, opts) {
  const { W, H, font = "vt323", place = "top", align = "center", maxScale = 4, maxHeight = 0.55, maxLines = 3, outline = 1, reserveTop = 0 } = opts;
  const measure = opts.measure || ((str, scale) => measureText(str, { font, scale }));
  const safe = safeArea(W, H);
  // reserveTop: rows kept free above the block (for a kicker line).
  safe.y += reserveTop;
  safe.h -= reserveTop;
  let best = null;
  for (let scale = Math.max(1, Math.floor(maxScale)); scale >= 1 && !best; scale--) {
    const shadow = opts.shadow ?? scale;
    const padL = outline;
    const padT = outline;
    const padR = outline + shadow;
    const padB = outline + shadow;
    for (const groups of splits(words, maxLines)) {
      const lines = groups.map((ws) => {
        const text = ws.map((w) => w.w).join(" ");
        const m = measure(text, scale);
        return { text, words: ws, w: m.w, h: m.h };
      });
      const innerW = Math.max(...lines.map((l) => l.w));
      const gap = scale;
      const innerH = lines.reduce((s, l) => s + l.h, 0) + gap * (lines.length - 1);
      const bw = innerW + padL + padR;
      const bh = innerH + padT + padB;
      if (bw > safe.w || bh > safe.h * maxHeight) continue;
      const bx = align === "left" ? safe.x : safe.x + Math.floor((safe.w - bw) / 2);
      let by = place === "bottom" ? safe.y + safe.h - bh : place === "center" ? safe.y + Math.floor((safe.h - bh) / 2) : safe.y;
      if (overlaps({ x: bx, y: by, w: bw, h: bh }, safe.keepOut)) by = safe.keepOut.y - bh;
      if (by < safe.y) continue;
      let y = by + padT;
      for (const l of lines) {
        l.x = bx + padL + (align === "left" ? 0 : Math.floor((innerW - l.w) / 2));
        l.y = y;
        y += l.h + gap;
      }
      const cand = { scale, lines, box: { x: bx, y: by, w: bw, h: bh }, outline, shadow, font };
      if (!best || lines.length < best.lines.length || (lines.length === best.lines.length && bw < best.box.w)) best = cand;
    }
  }
  if (!best) throw new Error(`thumbnail: "${words.map((w) => w.w).join(" ")}" does not fit the safe area in ${font}; use fewer or shorter words or a smaller font`);
  return best;
}

/** Draw a layout: shadow, then outline, then the words (accent words in `accent`). */
export function drawTitle(g, layout, { color = "W", accent = "Y", outline: ink = "K" } = {}) {
  const { scale, font, outline: o, shadow: s } = layout;
  const ring = [];
  for (let dy = -o; dy <= o; dy++) for (let dx = -o; dx <= o; dx++) if (dx || dy) ring.push([dx, dy]);
  for (const l of layout.lines) {
    const t = (x, y, c) => g.text(l.text, x, y, { font, scale, color: c });
    if (s) for (const [dx, dy] of [[0, 0], ...ring]) t(l.x + dx + s, l.y + dy + s, ink);
    for (const [dx, dy] of ring) t(l.x + dx, l.y + dy, ink);
    t(l.x, l.y, color);
    let prefix = "";
    for (const w of l.words) {
      if (w.accent) g.text(w.w, l.x + (prefix ? measureText(prefix, { font, scale }).w : 0), l.y, { font, scale, color: accent });
      prefix += `${w.w} `;
    }
  }
}

/** Shrink RGBA bytes by an integer factor k: "box" averages k x k blocks, "nearest" takes each block's centre. */
export function downscale(w, h, rgba, k, filter = "box") {
  if (!Number.isInteger(k) || k < 1 || w % k || h % k) throw new Error(`downscale: ${w}x${h} is not divisible by ${k}`);
  const W = w / k;
  const H = h / k;
  const out = new Uint8Array(W * H * 4);
  const c = Math.floor(k / 2);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const o = (y * W + x) * 4;
      if (filter === "nearest") {
        const i = ((y * k + c) * w + x * k + c) * 4;
        for (let ch = 0; ch < 4; ch++) out[o + ch] = rgba[i + ch];
        continue;
      }
      for (let ch = 0; ch < 4; ch++) {
        let sum = 0;
        for (let yy = 0; yy < k; yy++) for (let xx = 0; xx < k; xx++) sum += rgba[((y * k + yy) * w + x * k + xx) * 4 + ch];
        out[o + ch] = Math.round(sum / (k * k));
      }
    }
  }
  return out;
}

/** Characters of the words that the font has no glyph for (space excluded). */
export function missingChars(words, font) {
  const f = getFont(font);
  const chars = new Set(words.flatMap((w) => [...w.w]));
  return [...chars].filter((ch) => !f.glyphs.has(ch));
}

/** Seconds for a cue or a plain number of seconds. */
export function resolveAt(at, timing) {
  const s = String(at).trim();
  return /^\d+(\.\d+)?$/.test(s) ? Number(s) : timing.resolve(s);
}

async function main() {
  const A = args();
  const dir = A._[0];
  if (!dir) {
    console.error('usage: node toolkits/pixel-space/tools/thumbnail.mjs <film-dir> [--at <cue|s>] [--text "TWO WORDS"] [--size 1080|4k] [--font vt323] [--place top|center|bottom] [--align center|left]');
    process.exit(2);
  }
  const { film, def, slug, dir: abs, timingSel } = await loadFilm(dir, A.timing == null ? {} : { timing: A.timing });
  const banner = timingBanner(timingSel);
  if (banner) console.log(banner);
  const { W, H, fps } = film;
  const outDir = path.resolve(A.out || (banner ? draftOut(abs, "") : path.join(abs, "out")));

  let mod = {};
  const modFile = A.module ? path.resolve(A.module) : path.join(abs, "thumbnail.js");
  if (A.module && !fs.existsSync(modFile)) throw new Error(`thumbnail: no module ${A.module}`);
  if (fs.existsSync(modFile)) {
    const d = (await import(pathToFileURL(modFile).href)).default;
    mod = typeof d === "function" ? { draw: d } : d || {};
  }
  const o = {
    at: A.at ?? mod.at,
    text: typeof A.text === "string" ? A.text : mod.text,
    font: A.font || mod.font || "vt323",
    place: A.place || mod.place || "top",
    align: A.align || mod.align || "center",
    color: A.color || mod.color || "W",
    accent: A.accent || mod.accent || "Y",
    outline: A.outline || mod.outline || "K",
    maxScale: Number(A["max-scale"] || mod.maxScale || 4),
    kicker: typeof A.kicker === "string" ? A.kicker : mod.kicker,
    kickerScale: Number(A["kicker-scale"] || mod.kickerScale || 1),
  };
  const oneOf = (k, v, ok) => {
    if (!ok.includes(v)) throw new Error(`thumbnail: --${k} "${v}"; use ${ok.join("|")}`);
  };
  oneOf("place", o.place, ["top", "center", "bottom"]);
  oneOf("align", o.align, ["center", "left"]);
  oneOf("small-filter", A["small-filter"] ?? "box", ["box", "nearest"]);
  if (!Number.isInteger(o.maxScale) || o.maxScale < 1) throw new Error(`thumbnail: --max-scale must be a positive integer`);
  const sizeKey = String(A.size ?? mod.size ?? "1080");
  if (!SIZES[sizeKey]) throw new Error(`thumbnail: --size "${sizeKey}"; use ${Object.keys(SIZES).join("|")}`);
  const OUT = SIZES[sizeKey];
  const k = outputScale(W, H, OUT);
  const words = parseWords(o.text);
  if (o.kicker && !words.length) throw new Error("thumbnail: a kicker needs words under it");
  // Check the title's own glyphs (the runtime's missingGlyphs() is global and
  // would also report text the film frame itself drew).
  const kickerWords = o.kicker ? o.kicker.trim().split(/\s+/).map((w) => ({ w, accent: false })) : [];
  const missing = missingChars([...words, ...kickerWords], o.font);
  if (missing.length) throw new Error(`thumbnail: ${o.font} has no glyph for ${missing.map((c) => JSON.stringify(c)).join(", ")}`);

  const frameOf = (cue) => Math.max(0, Math.min(film.frameCount - 1, Math.round(resolveAt(cue, film.timing) * fps)));
  const fb = new Framebuffer(W, H);
  const g = new Surface(fb, def.palette);
  g.rect(0, 0, W, H, o.outline); // opaque base: draw-only key art may leave gaps
  let source;
  if (mod.draw) {
    const ctx = { W, H, t: o.at != null ? resolveAt(o.at, film.timing) : 0, palette: def.palette, film, frame: (cue) => film.renderFrame(fb, frameOf(cue)) };
    if (o.at != null) ctx.frame(o.at);
    mod.draw(g, ctx);
    source = `${path.basename(modFile)}${o.at != null ? ` over frame ${frameOf(o.at)}` : ""}`;
  } else if (o.at != null) {
    film.renderFrame(fb, frameOf(o.at));
    source = `frame ${frameOf(o.at)} (${(frameOf(o.at) / fps).toFixed(2)}s, ${film.sequencesAt(frameOf(o.at)).join(" > ")})`;
  } else {
    throw new Error("thumbnail: no key art; add <film>/thumbnail.js or pass --at <cue|seconds>");
  }

  // The kicker: a small lead-in line set just above the big words, in the
  // same font and inks at kickerScale ("THE CAR THAT" over "OUTLIVED ITS COUNTRY").
  let kick = null;
  if (o.kicker) {
    const m = measureText(o.kicker, { font: o.font, scale: o.kickerScale });
    kick = { text: o.kicker, words: kickerWords, w: m.w, h: m.h };
  }
  const kickGap = kick ? o.kickerScale + 1 : 0;
  const kickH = kick ? kick.h + 1 + o.kickerScale + kickGap : 0;
  const layout = words.length ? layoutTitle(words, { W, H, font: o.font, place: o.place, align: o.align, maxScale: o.maxScale, reserveTop: kickH }) : null;
  if (kick) {
    const inner = layout.box.x + 1;
    const innerW = layout.box.w - 2 - layout.shadow;
    kick.x = o.align === "left" ? inner : inner + Math.floor((innerW - kick.w) / 2);
    kick.y = layout.box.y - kickGap - kick.h - o.kickerScale;
    drawTitle(g, { scale: o.kickerScale, font: o.font, outline: 1, shadow: o.kickerScale, lines: [kick] }, o);
  }
  if (layout) drawTitle(g, layout, o);

  const big = upscale(W, H, fb.bytes(), k);
  const png = encodePNG(OUT[0], OUT[1], big);
  if (png.length > MAX_BYTES) throw new Error(`thumbnail: ${png.length} bytes is over the 2 MB limit (mobile and API uploads); simplify the key art (less dither/noise)${sizeKey === "4k" ? " or use --size 1080" : ""}`);
  const smallK = OUT[0] / SMALL_SIZE[0];
  const filter = A["small-filter"] ?? "box";
  const small = downscale(OUT[0], OUT[1], big, smallK, filter);
  fs.mkdirSync(outDir, { recursive: true });
  const name = typeof A.name === "string" && A.name ? A.name : "thumbnail";
  if (!/^[\w.-]+$/.test(name)) throw new Error(`thumbnail: --name "${name}"; use letters, digits, '.', '_' or '-'`);
  const bigFile = path.join(outDir, `${name}.png`);
  const smallFile = path.join(outDir, `${name}-small.png`);
  fs.writeFileSync(bigFile, png);
  fs.writeFileSync(smallFile, encodePNG(SMALL_SIZE[0], SMALL_SIZE[1], small));

  const rel = (p) => path.relative(process.cwd(), p);
  console.log(`${slug}: ${source}`);
  console.log(layout ? `  text "${layout.lines.map((l) => l.text).join(" / ")}" ${o.font} x${layout.scale}, box ${layout.box.w}x${layout.box.h} at ${layout.box.x},${layout.box.y}` : "  no words (image only)");
  console.log(`  ${rel(bigFile)} ${OUT.join("x")} (x${k}), ${(png.length / 1000).toFixed(0)} kB`);
  console.log(`  ${rel(smallFile)} ${SMALL_SIZE.join("x")} (${filter})`);
}

if (process.argv[1] && (await import("node:fs")).realpathSync(path.resolve(process.argv[1])) === fileURLToPath(import.meta.url)) {
  main().catch((e) => {
    console.error(e.message);
    process.exit(1);
  });
}
