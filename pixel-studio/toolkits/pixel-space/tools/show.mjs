#!/usr/bin/env node
// The show exporter: a finished short as a presentation (PPTX and/or PDF) that looks like the film, frame by frame.
//   node toolkits/pixel-space/tools/show.mjs <film-dir> [--format pptx|pdf|both] [--layout wide|portrait] [--every <s>] [--clips]
//
//   --format   pptx | pdf | both (default both)
//   --layout   wide (default, 16:9: the vertical frame at left, the rest a darkened pixelated wash of the same frame in the
//              film's own grade, the beat's spoken line in the words face, a mono time code) | portrait (9:16, the frame full bleed)
//   --every s  one slide every s seconds instead of one per beat (the denser frame-by-frame show)
//   --clips    PPTX only: cut each slide's segment from out/film.mp4 (video + audio, H.264/AAC, 720x1280) and embed it on
//              the slide with the keyframe as its poster. Files get large; the clips are deleted after the deck is written.
//   --text image  PPTX wide: bake the words into the slide picture instead of native text (the brand fonts then show on any machine)
//   --out dir  default <film>/out/show
//
// Every frame is the film's real frame (render/composite.mjs: the graded picture plus the crisp 1080x1920 vector overlay,
// exactly what render.mjs writes); nothing is re-implemented here. Beats and times come from audio/timing.json (what the
// film was rendered against), words and plates from short.js. Writes <out>/<slug>.pptx, <slug>.pdf, slides/slide-NN.png,
// contact.png (portrait: <slug>-portrait.*, slides-portrait/, contact-portrait.png). Paths: the toolkit from this file's location, the film from the argument, brand fonts through the film's
// own brand (film.overlay.brand), falling back to channels/<channel>/brand/fonts and the toolkit's fonts.
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { spawnSync } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";
import { loadFilm, args } from "../render/load.mjs";
import { makeCompositor } from "../render/composite.mjs";
import { planOf } from "../runtime/shortplan.js";
const require = createRequire(import.meta.url);
const { createCanvas, GlobalFonts } = require("@napi-rs/canvas");
const HERE = path.dirname(fileURLToPath(import.meta.url));

const A = args();
const dir = A._[0];
if (!dir) {
  console.error("usage: show.mjs <film-dir> [--format pptx|pdf|both] [--layout wide|portrait] [--every s] [--clips] [--out dir]");
  process.exit(2);
}
const FORMAT = A.format || "both";
const LAYOUT = A.layout || "wide";
if (!["pptx", "pdf", "both"].includes(FORMAT) || !["wide", "portrait"].includes(LAYOUT)) {
  console.error("--format pptx|pdf|both, --layout wide|portrait");
  process.exit(2);
}
const EVERY = A.every ? Number(A.every) : 0;
if (A.every && !(EVERY > 0)) { console.error("--every needs seconds > 0"); process.exit(2); }
const wantPptx = FORMAT !== "pdf", wantPdf = FORMAT !== "pptx";

const { film, dir: abs, slug } = await loadFilm(dir);
const comp = await makeCompositor(film);
if (!comp) throw new Error("this film has no overlay (not a short)");
const brand = film.overlay.brand;
const short = (await import(pathToFileURL(path.join(abs, "short.js")).href)).default;
const plan = planOf(short);
const ev = plan.events;
const timing = JSON.parse(fs.readFileSync(path.join(abs, "audio", "timing.json"), "utf8"));
const outDir = path.resolve(A.out || path.join(abs, "out", "show"));
const SUF = LAYOUT === "portrait" ? "-portrait" : "";
const slidesDir = path.join(outDir, "slides" + SUF);
fs.mkdirSync(slidesDir, { recursive: true });
for (const f of fs.readdirSync(slidesDir)) if (/^slide-\d+\.png$/.test(f)) fs.unlinkSync(path.join(slidesDir, f));

// ---------- fonts: the film's own brand first, then the channel's brand folder, then the toolkit's ----------
const channelFonts = path.resolve(abs, "..", "..", "..", "channels", path.basename(path.dirname(abs)), "brand", "fonts");
const fontFile = (f) => {
  if (f?.path && fs.existsSync(f.path)) return f.path;
  for (const d of [channelFonts, path.join(HERE, "..", "kit", "fonts")]) {
    const p = path.join(d, path.basename(f?.path || ""));
    if (f?.path && fs.existsSync(p)) return p;
  }
  return null;
};
for (const k of ["words", "number", "display"]) {
  const f = brand.fonts[k], p = f && fontFile(f);
  if (p && !GlobalFonts.has?.(f.family)) GlobalFonts.registerFromPath(p, f.family);
}
const FW = brand.fonts.words.family, FN = brand.fonts.number.family, FD = (brand.fonts.display || brand.fonts.words).family;
const INK = brand.ink, PAPER = brand.paper, ACCENT = brand.accent;

// ---------- slide list ----------
const beats = Object.entries(timing.beats).map(([id, start]) => ({ id, start })).sort((a, b) => a.start - b.start);
beats.forEach((b, i) => { b.end = i + 1 < beats.length ? beats[i + 1].start : timing.duration; });
const shortBeat = Object.fromEntries((short.beats || []).map((b) => [b.id, b]));
const voiceOf = Object.fromEntries((timing.voice || []).map((v) => [v.id, v]));
const plateIn = (id) => Math.max(0, ...(timing.words || []).filter((w) => w.chunk === id).map((w) => w.end));
const beatAt = (t) => beats.find((b) => t >= b.start && t < b.end) || beats[beats.length - 1];
const trs = (film.transitions || []).map((x) => [x.t0, x.t1]);
const clampT = (t) => Math.max(0, Math.min(film.duration - 1 / film.fps, t));

// The beat's best moment: the plate fully in and the action past its entrance, about 55 % through the beat, never inside
// a scene transition (a dither mid-way is not a picture); the number's beat takes the hop just after the number lands.
function bestMoment(b) {
  if (b.id === beats[0].id) return 0; // the film's first frame is the designed cover
  if (b.id === beats[beats.length - 1].id && ev.closeStart != null && ev.closeStart >= b.start - 1e-6) return ev.closeWhaaa + 0.45; // the close: the square becomes the dot
  let t = b.start + 0.55 * (b.end - b.start);
  if (ev.payoff != null && ev.payoff >= b.start && ev.payoff < b.end) t = ev.payoff + 0.4;
  t = Math.max(t, plateIn(b.id) + 0.15);
  t = Math.min(t, b.end - 0.25);
  for (const [t0, t1] of trs) if (t >= t0 - 0.05 && t <= t1 + 0.05) t = t1 + 0.1 < b.end - 0.1 ? t1 + 0.1 : Math.max(b.start, t0 - 0.1);
  return clampT(t);
}
const wantTimes = EVERY
  ? (() => { const o = []; for (let t = 0; t < film.duration - 0.01; t += EVERY) o.push(+t.toFixed(3)); return o; })()
  : beats.map(bestMoment);
if (EVERY) wantTimes.push(clampT(bestMoment(beats[beats.length - 1]))); // always end on the close
const items = wantTimes.map((t, i) => {
  const b = beatAt(t);
  const sb = shortBeat[b.id] || {};
  const say = sb.say || voiceOf[b.id]?.text || "";
  const plate = (sb.plate || []).join(" ");
  const seg = EVERY ? [t, Math.min(film.duration, t + EVERY)] : [b.start, b.end];
  return { i, t, f: Math.round(clampT(t) * film.fps), beat: b.id, say, plate, seg };
});

// ---------- drawing helpers ----------
const mmss = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, "0")}`;
/** "a *b* c" -> [{text, strong}] words */
const toks = (s) => {
  // words made of runs [{text, strong}]; punctuation touching a marked word ("*270°*?") stays in the same word
  const words = []; let cur = null, strong = false;
  for (const ch of s) {
    if (ch === "*") { strong = !strong; continue; }
    if (/\s/.test(ch)) { cur = null; continue; }
    if (!cur) { cur = []; words.push(cur); }
    const last = cur[cur.length - 1];
    if (last && last.strong === strong) last.text += ch; else cur.push({ text: ch, strong });
  }
  return words.map((runs) => ({ runs, text: runs.map((r) => r.text).join("") }));
};
const runFont = (r, size) => `${r.strong ? 700 : 500} ${size}px "${FW}"`;
const wordW = (ctx, tk, size) => tk.runs.reduce((a, r) => { ctx.font = runFont(r, size); return a + ctx.measureText(r.text).width; }, 0);
function wrap(ctx, tokens, maxW, size) {
  const lines = []; let cur = [], w = 0;
  const space = size * 0.27;
  for (const tk of tokens) {
    const tw = wordW(ctx, tk, size);
    if (cur.length && w + space + tw > maxW) { lines.push(cur); cur = []; w = 0; }
    w += (cur.length ? space : 0) + tw; cur.push({ ...tk, w: tw });
  }
  if (cur.length) lines.push(cur);
  return lines;
}
function drawLines(ctx, lines, x, y, size, lh) {
  ctx.textBaseline = "alphabetic";
  lines.forEach((ln, i) => {
    let px = x;
    for (const t of ln) {
      for (const r of t.runs) {
        ctx.font = runFont(r, size); ctx.fillStyle = r.strong ? ACCENT : PAPER;
        ctx.fillText(r.text, px, y + (i + 1) * lh - lh * 0.22);
        px += ctx.measureText(r.text).width;
      }
      px += size * 0.27;
    }
  });
}
/** Fit a token list into a box: the largest size (from max down to min) whose wrapped height fits. */
function fitText(ctx, tokens, w, h, max, min) {
  for (let s = max; s >= min; s -= 2) {
    const lh = Math.round(s * 1.18), lines = wrap(ctx, tokens, w, s);
    if (lines.length * lh <= h && lines.every((l) => l.reduce((a, t) => a + t.w, 0) <= w)) return { size: s, lh, lines };
  }
  const s = min, lh = Math.round(s * 1.18);
  return { size: s, lh, lines: wrap(ctx, tokens, w, s) };
}
const copy = (c) => { const o = createCanvas(c.width, c.height); o.getContext("2d").drawImage(c, 0, 0); return o; };

/** The wash: the logical picture (graded, no overlay) enlarged with hard pixels, softened, darkened, vignetted: the film's own grade. */
function wash(ctx, pic, W, H) {
  const s = W / pic.width, vis = H / s; // visible logical rows
  const sy = Math.max(0, Math.min(pic.height - vis, pic.height * 0.46 - vis / 2));
  const tmp = createCanvas(W, H), tx = tmp.getContext("2d");
  tx.imageSmoothingEnabled = false;
  tx.drawImage(pic, 0, sy, pic.width, vis, 0, 0, W, H);
  ctx.save();
  ctx.filter = `blur(${Math.round(W / 130)}px)`;
  ctx.drawImage(tmp, -W * 0.02, -H * 0.02, W * 1.04, H * 1.04);
  ctx.restore();
  ctx.fillStyle = INK; ctx.globalAlpha = 0.58; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1;
  const g = ctx.createRadialGradient(W * 0.6, H * 0.5, H * 0.35, W * 0.6, H * 0.5, W * 0.75);
  g.addColorStop(0, "rgba(18,17,16,0)"); g.addColorStop(1, "rgba(18,17,16,0.55)");
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
}

// ---------- compose ----------
const WIDE = { W: 2560, H: 1440 }, PORT = { W: 1080, H: 1920 };
const S = LAYOUT === "wide" ? WIDE : PORT;
const PX_IN = S.W / (LAYOUT === "wide" ? 13.333 : 7.5); // px per inch
const FX = 150, FW_ = 810, TX = FX + FW_ + 140, TW = S.W - TX - 170; // wide: frame x, frame width, text column

async function composeSlide(it) {
  const f = it.f;
  const pic = copy(comp.picture(f));
  const frame = copy(comp.canvas(f));
  it.frameCanvas = frame;
  if (LAYOUT === "portrait") {
    it.bare = frame; it.full = frame; it.texts = [];
    return;
  }
  const bare = createCanvas(S.W, S.H), bx = bare.getContext("2d");
  wash(bx, pic, S.W, S.H);
  // a soft shadow either side of the frame, then the frame at full height
  const sh = bx.createLinearGradient(FX - 90, 0, FX, 0); sh.addColorStop(0, "rgba(18,17,16,0)"); sh.addColorStop(1, "rgba(18,17,16,0.55)");
  bx.fillStyle = sh; bx.fillRect(FX - 90, 0, 90, S.H);
  const sh2 = bx.createLinearGradient(FX + FW_, 0, FX + FW_ + 90, 0); sh2.addColorStop(0, "rgba(18,17,16,0.55)"); sh2.addColorStop(1, "rgba(18,17,16,0)");
  bx.fillStyle = sh2; bx.fillRect(FX + FW_, 0, 90, S.H);
  bx.imageSmoothingEnabled = true; bx.imageSmoothingQuality = "high";
  bx.drawImage(frame, FX, 0, FW_, S.H);
  const full = copy(bare), fx = full.getContext("2d");
  const texts = [];
  const text = (it.say || it.plate || "").toLowerCase();
  const tokens = toks(text);
  let top = S.H / 2;
  if (tokens.length) {
    const fit = fitText(fx, tokens, TW, 780, 104, 56);
    const bh = fit.lines.length * fit.lh;
    top = Math.round(S.H / 2 - bh / 2);
    drawLines(fx, fit.lines, TX, top, fit.size, fit.lh);
    texts.push({ kind: "line", x: TX, y: top, w: TW, h: bh, size: fit.size, tokens });
  }
  // time code, small mono, above the line
  const tcSize = 44, tcY = top - 84;
  fx.font = `500 ${tcSize}px "${FN}"`; fx.fillStyle = PAPER; fx.globalAlpha = 0.62; fx.textBaseline = "alphabetic";
  fx.fillText(mmss(it.t), TX, tcY + tcSize); fx.globalAlpha = 1;
  texts.push({ kind: "time", x: TX, y: tcY, w: 420, h: tcSize * 1.4, size: tcSize, text: mmss(it.t) });
  it.bare = bare; it.full = full; it.texts = texts;
}

// ---------- sources slide ----------
function sourceNames() {
  const names = [];
  const add = (s) => { s = s.replace(/\s+/g, " ").replace(/[,.\s]+$/, "").trim(); if (s && !names.some((n) => n.toLowerCase() === s.toLowerCase())) names.push(s); };
  const raw = (short.publish?.source || "").replace(/See research\/ledger\.md\.?/i, "");
  raw.split(";").forEach((chunk, k) => { if (k === 0 || /["“:]/.test(chunk)) add(chunk.split(/["“:]/)[0]); }); // later chunks without a title or colon continue the description
  if (!names.length) for (const b of short.beats || []) if (b.src) add(String(b.src).split("·")[0]);
  if (!names.length) {
    const led = path.join(abs, "research", "ledger.md");
    if (fs.existsSync(led)) for (const m of fs.readFileSync(led, "utf8").matchAll(/^- \*\*S\d+[^*]*\*\*\s*([^,"(]+)/gm)) add(m[1]);
  }
  return names.map((n) => n.toLowerCase());
}
function composeSources(lastItem) {
  const names = sourceNames();
  const W = S.W, H = S.H;
  const bare = createCanvas(W, H), bx = bare.getContext("2d");
  const pic = lastItem.picCanvas;
  if (LAYOUT === "wide") wash(bx, pic, W, H); else { wash(bx, pic, W, H); bx.fillStyle = INK; bx.globalAlpha = 0.25; bx.fillRect(0, 0, W, H); bx.globalAlpha = 1; }
  const full = copy(bare), fx = full.getContext("2d");
  const colX = LAYOUT === "wide" ? 360 : 110, colW = W - colX - (LAYOUT === "wide" ? 360 : 110);
  const headSize = LAYOUT === "wide" ? 54 : 46;
  const nameSize = LAYOUT === "wide" ? 84 : 66, lh = Math.round(nameSize * 1.32);
  const blockH = headSize * 2.2 + names.length * lh;
  const y0 = Math.round(H / 2 - blockH / 2);
  fx.textBaseline = "alphabetic";
  fx.font = `500 ${headSize}px "${FN}"`; fx.fillStyle = PAPER; fx.globalAlpha = 0.6;
  fx.fillText("sources", colX, y0 + headSize); fx.globalAlpha = 1;
  const texts = [{ kind: "time", x: colX, y: y0, w: 600, h: headSize * 1.4, size: headSize, text: "sources" }];
    names.forEach((n, i) => {
    fx.font = `500 ${nameSize}px "${FW}"`; fx.fillStyle = PAPER;
    fx.fillText(n, colX, y0 + headSize * 2.2 + (i + 1) * lh - lh * 0.22);
    texts.push({ kind: "name", x: colX, y: y0 + headSize * 2.2 + i * lh, w: colW, h: lh, size: nameSize, text: n });
  });
  // the "?" with its square, small, where the eye rests
  const mh = LAYOUT === "wide" ? 200 : 220;
  brand.drawMark(fx, colX + mh * 0.3, H - 150 - mh / 2, mh, { fg: PAPER, acc: ACCENT });
  brand.drawMark(bx, colX + mh * 0.3, H - 150 - mh / 2, mh, { fg: PAPER, acc: ACCENT });
  // note: the mark is in both variants (it is picture, not text)
  return { i: items.length, t: film.duration, beat: "sources", say: "", plate: "", sources: names, bare, full, texts, seg: null, f: lastItem.f, frameCanvas: lastItem.frameCanvas };
}

console.log(`${slug}: ${items.length} slides (${EVERY ? `every ${EVERY} s` : "one per beat"}), ${LAYOUT}, ${FORMAT}${A.clips ? ", clips" : ""}`);
for (const it of items) {
  await composeSlide(it);
  it.picCanvas = copy(comp.picture(it.f));
}
const sourcesSlide = composeSources(items[items.length - 1]);
const slides = [...items, sourcesSlide];
slides.forEach((s, n) => { s.n = n + 1; fs.writeFileSync(path.join(slidesDir, `slide-${String(s.n).padStart(2, "0")}.png`), s.full.toBuffer("image/png")); });

fs.writeFileSync(path.join(outDir, `slides${SUF}.json`), JSON.stringify(slides.map((s) => ({ n: s.n, t: +s.t.toFixed(3), frame: s.f, beat: s.beat, say: s.say.replace(/\*/g, ""), plate: s.plate.replace(/\*/g, "") })), null, 1));

// ---------- contact sheet ----------
{
  const cols = LAYOUT === "wide" ? 4 : 8, cw = LAYOUT === "wide" ? 600 : 225, ch = LAYOUT === "wide" ? 338 : 400, gap = 10;
  const rows = Math.ceil(slides.length / cols);
  const sheet = createCanvas(cols * (cw + gap) + gap, rows * (ch + gap) + gap), x = sheet.getContext("2d");
  x.fillStyle = INK; x.fillRect(0, 0, sheet.width, sheet.height);
  x.imageSmoothingEnabled = true; x.imageSmoothingQuality = "high";
  slides.forEach((s, i) => x.drawImage(s.full, gap + (i % cols) * (cw + gap), gap + Math.floor(i / cols) * (ch + gap), cw, ch));
  fs.writeFileSync(path.join(outDir, `contact${SUF}.png`), sheet.toBuffer("image/png"));
}

const jpeg = (c, q = 94) => c.toBuffer("image/jpeg", q);
const notesOf = (s) => (s.sources
  ? `sources: ${s.sources.join("; ")}`
  : [s.say ? s.say.replace(/\*/g, "") : "(no spoken line in this beat)", s.plate ? `on screen: ${s.plate.replace(/\*/g, "")}` : "", `time ${mmss(s.t)} (${s.t.toFixed(2)} s), beat ${s.beat}`].filter(Boolean).join("\n"));

// ---------- PDF ----------
if (wantPdf) {
  const pw = LAYOUT === "wide" ? 960 : 540, ph = LAYOUT === "wide" ? 540 : 960;
  const parts = [], offs = [];
  let len = 0;
  const push = (b) => { const buf = Buffer.isBuffer(b) ? b : Buffer.from(b, "latin1"); parts.push(buf); len += buf.length; };
  const obj = (n, body) => { offs[n] = len; push(`${n} 0 obj\n`); push(body); push("\nendobj\n"); };
  push("%PDF-1.4\n%\xE2\xE3\xCF\xD3\n");
  const N = slides.length;
  // objects: 1 catalog, 2 pages, 3 info, then per page 3 objects (image, content, page)
  obj(1, "<< /Type /Catalog /Pages 2 0 R >>");
  obj(2, `<< /Type /Pages /Count ${N} /Kids [${slides.map((_, i) => `${6 + i * 3} 0 R`).join(" ")}] >>`);
  obj(3, `<< /Title (${(timing.title || slug).replace(/[()\\]/g, "").replace(/[^\x20-\x7e]/g, "?")}) /Producer (Why Arcade show exporter) >>`);
  slides.forEach((s, i) => {
    const jb = jpeg(s.full, 94), base = 4 + i * 3;
    offs[base] = len; push(`${base} 0 obj\n<< /Type /XObject /Subtype /Image /Width ${s.full.width} /Height ${s.full.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jb.length} >>\nstream\n`); push(jb); push("\nendstream\nendobj\n");
    const cs = `q ${pw} 0 0 ${ph} 0 0 cm /Im0 Do Q`;
    obj(base + 1, `<< /Length ${cs.length} >>\nstream\n${cs}\nendstream`);
    obj(base + 2, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pw} ${ph}] /Contents ${base + 1} 0 R /Resources << /XObject << /Im0 ${base} 0 R >> >> >>`);
  });
  // page objects are at 4+i*3+2 = 6+i*3, as listed in /Kids
  const total = 4 + N * 3;
  const xref = len;
  push(`xref\n0 ${total}\n0000000000 65535 f \n`);
  for (let n = 1; n < total; n++) push(`${String(offs[n]).padStart(10, "0")} 00000 n \n`);
  push(`trailer\n<< /Size ${total} /Root 1 0 R /Info 3 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
  fs.writeFileSync(path.join(outDir, `${slug}${SUF}.pdf`), Buffer.concat(parts));
}

// ---------- PPTX ----------
let clipDir = null;
if (wantPptx) {
  const PptxGenJS = require("pptxgenjs");
  const pptx = new PptxGenJS();
  const wIn = LAYOUT === "wide" ? 13.333 : 7.5, hIn = LAYOUT === "wide" ? 7.5 : 13.333;
  pptx.defineLayout({ name: "SHOW", width: wIn, height: hIn });
  pptx.layout = "SHOW";
  pptx.title = timing.title || slug;
  const inch = (px) => px / PX_IN;
  const ptOf = (px) => Math.round(px * 72 / PX_IN * 10) / 10;
  if (A.clips) {
    clipDir = path.join(outDir, ".clips"); fs.mkdirSync(clipDir, { recursive: true });
    if (!fs.existsSync(path.join(abs, "out", "film.mp4"))) { console.error("--clips needs out/film.mp4"); process.exit(1); }
  }
  let clipBytes = 0;
  for (const s of slides) {
    const sl = pptx.addSlide();
    sl.background = { color: INK.replace("#", "") };
    const native = LAYOUT === "wide" && A.text !== "image"; // --text image bakes the words into the picture (exact fonts on any machine)
    const img = native ? s.bare : s.full;
    sl.addImage({ data: `data:image/jpeg;base64,${jpeg(img, 93).toString("base64")}`, x: 0, y: 0, w: wIn, h: hIn });
    if (native) {
      for (const t of s.texts) {
        if (t.kind === "line") {
          sl.addText(t.tokens.flatMap((tk, k) => [...(k ? [{ text: " ", options: { color: PAPER.replace("#", "") } }] : []), ...tk.runs.map((r) => ({ text: r.text, options: { bold: r.strong, color: (r.strong ? ACCENT : PAPER).replace("#", "") } }))]),
            { x: inch(t.x), y: inch(t.y), w: inch(t.w), h: inch(t.h), fontFace: FW, fontSize: ptOf(t.size), valign: "top", margin: 0, fit: "none", paraSpaceAfter: 0, lineSpacingMultiple: 1.0 });
        } else {
          sl.addText(t.text, { x: inch(t.x), y: inch(t.y), w: inch(t.w), h: inch(t.h), fontFace: t.kind === "time" ? FN : FW, fontSize: ptOf(t.size), color: PAPER.replace("#", ""), transparency: t.kind === "time" ? 38 : 0, valign: "top", margin: 0 });
        }
      }
    }
    if (A.clips && s.seg) {
      const out = path.join(clipDir, `clip-${String(s.n).padStart(2, "0")}.mp4`);
      const r = spawnSync("ffmpeg", ["-y", "-loglevel", "error", "-i", path.join(abs, "out", "film.mp4"), "-ss", s.seg[0].toFixed(3), "-t", (s.seg[1] - s.seg[0]).toFixed(3),
        "-vf", "scale=720:1280:flags=lanczos", "-c:v", "libx264", "-preset", "veryfast", "-crf", "23", "-pix_fmt", "yuv420p", "-r", "60", "-c:a", "aac", "-b:a", "128k", "-movflags", "+faststart", out]);
      if (r.status !== 0) throw new Error(`ffmpeg: ${r.stderr}`);
      clipBytes += fs.statSync(out).size;
      const poster = createCanvas(540, 960); poster.getContext("2d").drawImage(s.frameCanvas, 0, 0, 540, 960);
      const box = LAYOUT === "wide" ? { x: inch(FX), y: 0, w: inch(FW_), h: hIn } : { x: 0, y: 0, w: wIn, h: hIn };
      sl.addMedia({ type: "video", path: out, cover: `data:image/jpeg;base64,${jpeg(poster, 90).toString("base64")}`, ...box });
    }
    sl.addNotes(notesOf(s));
  }
  await pptx.writeFile({ fileName: path.join(outDir, `${slug}${SUF}.pptx`) });
  if (A.clips) {
    console.warn(`WARNING: --clips embeds ${slides.filter((s) => s.seg).length} video clips (${(clipBytes / 1e6).toFixed(1)} MB of H.264/AAC at 720x1280); the deck is large. Open it in PowerPoint or Keynote to play.`);
    fs.rmSync(clipDir, { recursive: true, force: true });
  }
}

const size = (p) => (fs.existsSync(p) ? `${(fs.statSync(p).size / 1e6).toFixed(1)} MB` : "-");
console.log([
  `slides ${path.relative(process.cwd(), slidesDir)}/slide-01..${String(slides.length).padStart(2, "0")}.png`,
  `contact ${path.relative(process.cwd(), path.join(outDir, `contact${SUF}.png`))}`,
  wantPptx ? `pptx ${path.relative(process.cwd(), path.join(outDir, slug + SUF + ".pptx"))} (${size(path.join(outDir, slug + SUF + ".pptx"))})` : "",
  wantPdf ? `pdf ${path.relative(process.cwd(), path.join(outDir, slug + SUF + ".pdf"))} (${size(path.join(outDir, slug + SUF + ".pdf"))})` : "",
].filter(Boolean).join("\n"));
