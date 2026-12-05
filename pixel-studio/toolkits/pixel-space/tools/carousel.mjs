#!/usr/bin/env node
// Instagram carousel from a finished film: the "guess the number" save magnet, 1080x1350 (4:5) slides.
//   node toolkits/pixel-space/tools/carousel.mjs films/<channel>/<slug> [--spec carousel.json] [--init] [--force]
// Slide words are authored in <film>/carousel.json (see skills/carousel/SKILL.md); --init writes a first draft from short.js
// (question, number plate, source) and films.js `guess` options when there are any. Pictures come from the compositor's graded
// 360x640 picture (no audio, no film overlay), cropped to 360x450 and integer-scaled x3. Words are crisp vector at 1080x1350.
// Writes out/carousel/01.png..NN.png, contact.png (all slides) and grid-preview.png (slide 1 in Instagram's 3:4 grid crop).
// Deterministic: a slide is a pure function of the spec and the frame index.
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import { loadFilm, args } from "../render/load.mjs";
import { makeCompositor } from "../render/composite.mjs";
const require = createRequire(import.meta.url);

export const SIZE = { w: 1080, h: 1350 };
export const SCALE = 3;                       // logical 360x640 -> 1080x1920; the crop is 360x450 logical
export const CROP = { w: SIZE.w / SCALE, h: SIZE.h / SCALE };
export const KINDS = ["cover", "option", "answer", "close"];
export const MAX_WORDS = 12;
const MARGIN = 72;

export const wordCount = (lines) => (Array.isArray(lines) ? lines : [lines ?? ""]).join(" ").split(/\s+/).filter(Boolean).length;

/** y of the crop's top edge in the logical canvas, an integer, centred on the hero's y and kept inside the canvas. */
export function cropRect(focus = [180, 320], canvasH = 640) {
  const y = Math.max(0, Math.min(canvasH - CROP.h, Math.round(focus[1] - CROP.h / 2)));
  return { sx: 0, sy: y, sw: CROP.w, sh: CROP.h };
}

/** Validate a carousel spec; returns { spec, warnings } or throws with every error listed. */
export function parseSpec(raw) {
  const errors = [], warnings = [];
  const s = typeof raw === "string" ? JSON.parse(raw) : raw;
  if (!s || !Array.isArray(s.slides)) throw new Error("carousel spec needs a slides array");
  if (s.slides.length < 3 || s.slides.length > 10) errors.push(`slides: ${s.slides.length} (3 to 10)`);
  if (typeof s.source !== "string" || !s.source.trim()) errors.push("source is required (the number's primary source, one line)");
  s.slides.forEach((sl, i) => {
    const n = i + 1;
    if (!KINDS.includes(sl.kind)) errors.push(`slide ${n}: kind must be one of ${KINDS.join(", ")}`);
    if (!Number.isFinite(sl.at) || sl.at < 0) errors.push(`slide ${n}: at must be seconds >= 0`);
    if (sl.focus && !(Array.isArray(sl.focus) && sl.focus.length === 2 && sl.focus.every(Number.isFinite))) errors.push(`slide ${n}: focus is [x, y] in the 360x640 canvas`);
    if ((sl.kind === "option" || sl.kind === "answer") && !String(sl.number ?? "").trim()) errors.push(`slide ${n}: ${sl.kind} needs a number`);
    if ((sl.kind === "option" || sl.kind === "answer") && !String(sl.unit ?? "").trim()) errors.push(`slide ${n}: ${sl.kind} needs a unit`);
    if (sl.kind === "answer" && !wordCount(sl.text)) errors.push(`slide ${n}: the answer needs its one plain because-line in text`);
    if (sl.kind === "close" && !wordCount(sl.text)) errors.push(`slide ${n}: close needs text`);
    const all = JSON.stringify([sl.number, sl.unit, sl.text, s.source]);
    if (/"\?"|rewrite:/.test(all) || /"\?"/.test(JSON.stringify(sl.unit ?? ""))) errors.push(`slide ${n}: still a placeholder from --init (number, unit, text or source)`);
    const words = wordCount(sl.text) + wordCount(sl.unit) + (sl.kind === "cover" ? wordCount(s.question) : 0);
    if (words > MAX_WORDS) warnings.push(`slide ${n}: ${words} words (at most ${MAX_WORDS})`);
  });
  if (s.slides[0]?.kind !== "cover") errors.push("slide 1 must be the cover");
  if (s.slides.filter((x) => x.kind === "answer").length !== 1) errors.push("exactly one answer slide");
  const ai = s.slides.findIndex((x) => x.kind === "answer");
  if (ai >= 0 && s.slides.slice(0, ai).filter((x) => x.kind === "option").length < 2) errors.push("guess before reveal: at least two option slides before the answer");
  if (errors.length) throw new Error("carousel spec:\n  " + errors.join("\n  "));
  return { spec: s, warnings };
}

/** Split a number plate like "*0* beats a minute" into { number, unit }; null when it does not start with a figure. */
export function splitNumberPlate(lines) {
  const t = (Array.isArray(lines) ? lines.join(" ") : String(lines)).replace(/\*/g, "").trim();
  const m = t.match(/^([~<>]?[\d][\d.,]*)\s*(.*)$/);
  return m ? { number: m[1], unit: m[2] } : null;
}

/** A first draft from short.js (+ films.js guess options): words to rewrite, not to ship. */
export function defaultSpec({ short, timing, guess = null, slug = "" }) {
  const dur = timing?.duration ?? 60;
  const ids = Object.keys(timing?.beats ?? {});
  const startOf = (k) => timing?.beats?.[ids[Math.min(ids.length - 1, Math.max(0, k))]] ?? dur * 0.3;
  const numBeat = (short.beats || []).find((b) => b.src && b.plate?.length);
  const plate = numBeat ? splitNumberPlate(numBeat.plate) : null;
  const opts = guess && guess.length === 3 ? guess : ["?", "?", "?"];
  const split = (v) => { const m = String(v).match(/^([~<>]?[\d][\d.,]*)\s*(.*)$/); return m ? { number: m[1], unit: m[2] || plate?.unit || "?" } : { number: String(v), unit: plate?.unit || "?" }; };
  const n = ids.length;
  const picks = [0.25, 0.42, 0.58].map((f) => startOf(Math.round(n * f)) + 1);
  const slides = [{ kind: "cover", at: short.cover?.at ?? +(dur * 0.15).toFixed(1) }];
  opts.forEach((o, i) => slides.push({ kind: "option", at: +picks[i].toFixed(1), letter: "abc"[i], ...split(o) }));
  const numAt = numBeat ? (timing?.beats?.[numBeat.id] ?? dur * 0.75) + 1 : dur * 0.75;
  slides.push({ kind: "answer", at: +numAt.toFixed(1), number: plate?.number ?? "?", unit: plate?.unit ?? "?", text: ["rewrite: one plain because-line, 12 words or fewer"] });
  slides.push({ kind: "close", at: 0.5, text: ["the whole minute is on our page"] });
  return { question: (short.question || short.title || slug).replace(/\?$/, "").trim(), source: numBeat?.src ?? "rewrite: the number's source", slides };
}

function guessFromSite(rootDir, slug) {
  try {
    const txt = fs.readFileSync(path.join(rootDir, "site/assets/js/films.js"), "utf8");
    const line = txt.split("\n").find((l) => l.includes(`slug: "${slug}"`));
    const m = line && line.match(/guess:\s*(\[[^\]]*\])/);
    return m ? JSON.parse(m[1]) : null;
  } catch { return null; }
}

function wrap(x, text, maxW) {
  const out = []; let cur = "";
  for (const w of text.split(/\s+/)) { const t = cur ? cur + " " + w : w; if (x.measureText(t).width > maxW && cur) { out.push(cur); cur = w; } else cur = t; }
  if (cur) out.push(cur);
  return out;
}
function fit(x, text, family, weight, size, maxW, min = 48) {
  for (; size > min; size -= 8) { x.font = `${weight} ${size}px "${family}"`; if (x.measureText(text).width <= maxW) break; }
  x.font = `${weight} ${size}px "${family}"`;
  return size;
}
function fade(x, from, to, a0, a1, mid = null) {
  const g = x.createLinearGradient(0, from, 0, to);
  g.addColorStop(0, `rgba(18,17,16,${a0})`); if (mid != null) g.addColorStop(0.45, `rgba(18,17,16,${mid})`); g.addColorStop(1, `rgba(18,17,16,${a1})`);
  x.fillStyle = g; x.fillRect(0, from, SIZE.w, to - from);
}
function dots(x, i, n, paper) {
  const r = 9, gap = 36, w = (n - 1) * gap;
  for (let k = 0; k < n; k++) { x.fillStyle = paper; x.globalAlpha = k === i ? 1 : 0.4; x.beginPath(); x.arc(SIZE.w - MARGIN - w + k * gap, 84, r, 0, 7); x.fill(); }
  x.globalAlpha = 1;
}

export function drawSlide(c, pic, sl, ctx) {
  const { brand, spec, i, n, question } = ctx;
  const x = c.getContext("2d");
  const F = brand.fonts, paper = brand.paper;
  x.imageSmoothingEnabled = false;
  const r = cropRect(sl.focus ?? spec.focus);
  x.drawImage(pic, r.sx, r.sy, r.sw, r.sh, 0, 0, SIZE.w, SIZE.h);
  x.textBaseline = "alphabetic";
  x.fillStyle = paper;
  const words = F.words.family, mono = F.number.family, disp = F.display.family;
  if (sl.kind === "cover") {
    const markH = 360, mw = markH * 0.589, maxW = SIZE.w - MARGIN * 2 - mw - 40;
    let size = 124, lines = [];
    for (; size > 60; size -= 8) { x.font = `600 ${size}px "${disp}"`; lines = wrap(x, question, maxW); if (Math.max(...lines.map((l) => x.measureText(l).width)) <= maxW) break; }
    const lineH = Math.round(size * 1.08), blockH = Math.max(lines.length * lineH, markH * 0.9), bottom = SIZE.h - 110, top = bottom - blockH;
    fade(x, top - 420, SIZE.h, 0, 0.9, 0.55);
    x.fillStyle = paper; x.font = `600 ${size}px "${disp}"`;
    lines.forEach((ln, k) => x.fillText(ln, MARGIN, top + (k + 1) * lineH - 24));
    const widest = Math.max(...lines.map((l) => x.measureText(l).width));
    const lastBase = top + lines.length * lineH - 24;
    brand.drawMark(x, MARGIN + Math.min(widest + 36, maxW + 36) + mw / 2, lastBase + 22 - markH / 2, markH, { fg: paper, acc: brand.accent });
    return;
  }
  if (sl.kind === "option") {
    fade(x, 480, SIZE.h, 0, 0.93);
    dots(x, i, n, paper);
    const num = String(sl.number);
    x.fillStyle = paper;
    const size = fit(x, num, mono, 500, 260, SIZE.w - MARGIN * 2, 96);
    const baseNum = SIZE.h - 215;
    x.fillText(num, MARGIN, baseNum);
    x.font = `500 64px "${words}"`; x.fillText(sl.unit, MARGIN, baseNum + 84);
    x.globalAlpha = 0.92; x.font = `500 56px "${mono}"`;
    const ly = baseNum - size * 0.78 - 24, lab = sl.letter ? `${sl.letter})` : `${i}`;
    x.fillText(lab, MARGIN, ly);
    if (sl.text) { const lw = x.measureText(lab).width; x.font = `500 52px "${words}"`; x.fillText((Array.isArray(sl.text) ? sl.text.join(" ") : sl.text), MARGIN + lw + 28, ly); }
    x.globalAlpha = 1;
    return;
  }
  if (sl.kind === "answer") {
    x.fillStyle = "rgba(18,17,16,0.68)"; x.fillRect(0, 0, SIZE.w, SIZE.h);
    fade(x, 380, SIZE.h, 0, 0.5);
    dots(x, i, n, paper);
    const num = String(sl.number), sqW = 1;
    x.fillStyle = paper;
    let size = 360; size = fit(x, num, mono, 500, size, SIZE.w - MARGIN * 2 - 120, 120);
    const base = 560;
    x.globalAlpha = 0.75; x.font = `500 40px "${mono}"`; x.fillText(sl.label ?? "the answer", MARGIN, base - size * 0.78 - 36); x.globalAlpha = 1;
    x.font = `500 ${size}px "${mono}"`; x.fillStyle = paper; x.fillText(num, MARGIN, base);
    const nw = x.measureText(num).width, sq = Math.round(size * 0.2);
    x.fillStyle = brand.accent; x.fillRect(MARGIN + nw + Math.round(size * 0.14), base - Math.round(size * 0.72), sq, sq);      // the square beside the number, as in the film
    x.fillStyle = paper; x.font = `500 68px "${words}"`; x.fillText(sl.unit, MARGIN, base + 96);
    x.font = `500 58px "${words}"`;
    const bl = wrap(x, (Array.isArray(sl.text) ? sl.text.join(" ") : sl.text), SIZE.w - MARGIN * 2);
    bl.forEach((ln, k) => x.fillText(ln, MARGIN, base + 250 + k * 78));
    x.globalAlpha = 0.7; x.font = `500 32px "${mono}"`;
    const sl2 = wrap(x, "source: " + spec.source, SIZE.w - MARGIN * 2);
    sl2.forEach((ln, k) => x.fillText(ln, MARGIN, SIZE.h - 90 - (sl2.length - 1 - k) * 44)); x.globalAlpha = 1;
    return;
  }
  // close
  x.fillStyle = "rgba(18,17,16,0.8)"; x.fillRect(0, 0, SIZE.w, SIZE.h);
  dots(x, i, n, paper);
  brand.drawMark(x, SIZE.w / 2, 430, 360, { fg: paper, acc: brand.accent });
  x.fillStyle = paper; x.textAlign = "center";
  x.font = `600 84px "${disp}"`; x.fillText(brand.wordmark, SIZE.w / 2, 770);
  x.font = `500 56px "${words}"`;
  const tl = wrap(x, (Array.isArray(sl.text) ? sl.text.join(" ") : sl.text), SIZE.w - MARGIN * 2 - 80);
  tl.forEach((ln, k) => x.fillText(ln, SIZE.w / 2, 920 + k * 76));
  x.textAlign = "left";
}

export async function makeCarousel(dir, { specPath = "carousel.json", init = false, force = false, log = console.log } = {}) {
  const abs = path.resolve(dir), slug = path.basename(abs);
  const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../../..");
  const short = (await import(pathToFileURL(path.join(abs, "short.js")).href)).default;
  const timing = JSON.parse(fs.readFileSync(path.join(abs, "audio/timing.json"), "utf8"));
  const sp = path.resolve(abs, specPath);
  if (init) {
    if (fs.existsSync(sp) && !force) throw new Error(`${sp} exists (use --force to overwrite)`);
    const d = defaultSpec({ short, timing, guess: guessFromSite(root, slug), slug });
    fs.writeFileSync(sp, JSON.stringify(d, null, 2) + "\n");
    log(`wrote ${path.relative(root, sp)}: rewrite the words (options, because-line, source) before rendering`);
    return null;
  }
  if (!fs.existsSync(sp)) throw new Error(`no ${specPath} in ${abs}; run with --init for a first draft`);
  const { spec, warnings } = parseSpec(fs.readFileSync(sp, "utf8"));
  warnings.forEach((w) => log("WARN " + w));
  const { film } = await loadFilm(abs);
  const brand = (await import(pathToFileURL(path.join(abs, "film.js")).href)).default.overlay.brand;
  const comp = await makeCompositor(film);
  const { createCanvas } = require("@napi-rs/canvas");
  const out = path.join(abs, "out", "carousel");
  fs.mkdirSync(out, { recursive: true });
  const question = (spec.question || short.question || short.title).replace(/\?$/, "").trim();
  const n = spec.slides.length, files = [], canvases = [];
  spec.slides.forEach((sl, i) => {
    if (sl.at > film.duration) throw new Error(`slide ${i + 1}: at ${sl.at}s is past the film (${film.duration}s)`);
    const pic = comp.picture(Math.round(sl.at * film.fps));
    const c = createCanvas(SIZE.w, SIZE.h);
    drawSlide(c, pic, sl, { brand, spec, i, n, question });
    const f = path.join(out, String(i + 1).padStart(2, "0") + ".png");
    fs.writeFileSync(f, c.toBuffer("image/png")); files.push(f); canvases.push(c);
  });
  // the Instagram grid shows slide 1 as a 3:4 centre crop; and a contact sheet of every slide
  const gw = Math.round(SIZE.h * 3 / 4), g = createCanvas(gw, SIZE.h);
  g.getContext("2d").drawImage(canvases[0], -(SIZE.w - gw) / 2, 0);
  fs.writeFileSync(path.join(out, "grid-preview.png"), g.toBuffer("image/png"));
  const tw = 360, th = 450, cols = Math.min(n, 3), rows = Math.ceil(n / cols);
  const sheet = createCanvas(cols * tw + (cols + 1) * 12, rows * th + (rows + 1) * 12), sx = sheet.getContext("2d");
  sx.fillStyle = "#121110"; sx.fillRect(0, 0, sheet.width, sheet.height); sx.imageSmoothingEnabled = true;
  canvases.forEach((c, i) => sx.drawImage(c, 12 + (i % cols) * (tw + 12), 12 + Math.floor(i / cols) * (th + 12), tw, th));
  fs.writeFileSync(path.join(out, "contact.png"), sheet.toBuffer("image/png"));
  log(`${slug}: ${n} slides ${SIZE.w}x${SIZE.h} -> ${path.relative(root, out)}/ (01..${String(n).padStart(2, "0")}.png, contact.png, grid-preview.png)`);
  return files;
}

if (process.argv[1] && pathToFileURL((await import("node:fs")).realpathSync(process.argv[1])).href === import.meta.url) {
  const A = args();
  if (!A._[0]) { console.error("usage: carousel.mjs <film-dir> [--spec carousel.json] [--init] [--force]"); process.exit(2); }
  makeCarousel(A._[0], { specPath: typeof A.spec === "string" ? A.spec : "carousel.json", init: !!A.init, force: !!A.force }).catch((e) => { console.error(e.message || e); process.exit(1); });
}
