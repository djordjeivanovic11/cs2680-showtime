#!/usr/bin/env node
// pixel-deck: build a 16:9 PPTX whose slides are lit pixel art drawn in code, with native, editable
// vector text on top, plus a PNG preview of every slide (picture and text composited) to look at.
//
//   node <plugin>/skills/pixel-deck/scripts/deck.mjs <deck dir or deck.js> [--only 3,5] [--no-preview] [--no-pptx]
//
// Reads <dir>/deck.js, writes <dir>/out/<slug>.pptx, <dir>/out/art/slide-NN.png (the picture alone)
// and <dir>/out/preview/slide-NN.png + contact.png (picture plus text, how the slide should look).
// Prints a warning for every text box whose words overflow it. Exit 1 on a draw error.
//
// The deck format is documented in ../references/deck-format.md. A slide's art(g, ctx) is a pure
// function: same input, same pixels (no Date, no Math.random; use ctx.rng / the kit's seeded hash).

import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const PLUGIN = path.resolve(HERE, "../../..");
const TK = path.join(PLUGIN, "toolkits", "pixel-space");
const imp = (p) => import(pathToFileURL(path.join(TK, p)).href);

const { Framebuffer } = await imp("runtime/framebuffer.js");
const { Surface } = await imp("runtime/surface.js");
const { definePalette } = await imp("runtime/palette.js");
const { rng, hash } = await imp("runtime/rng.js");
const { encodePNG, upscale } = await imp("render/png.mjs");
const lit = await imp("kit/lit.js");
const art = await import(pathToFileURL(path.join(HERE, "art.js")).href);

// ---------- geometry ----------
export const W = 480, H = 270, SCALE = 4; // logical canvas, x4 = 1920 x 1080
export const SLIDE_W = 13.333, SLIDE_H = 7.5; // inches (16:9)
const IN = SLIDE_W / W; // inches per logical px
const PT_PX = (W * SCALE) / SLIDE_W / 72; // output px per point (2 at 1920 wide)

/** Text regions per layout, in logical px. The art should keep these areas calm (no busy detail). */
export const LAYOUTS = {
  title: { art: [0, 0, W, H], title: [28, 150, 280, 60], kicker: [28, 132, 280, 16], body: [28, 212, 280, 44] },
  split: { art: [0, 0, 292, H], title: [304, 26, 160, 74], kicker: [304, 12, 160, 14], body: [304, 106, 162, 150] },
  full: { art: [0, 46, W, H - 46], title: [20, 10, 440, 32], kicker: null, body: null },
  text: { art: [0, 0, W, H], title: [28, 22, 424, 36], kicker: [28, 10, 424, 14], body: [28, 66, 424, 190] },
};

// ---------- deck defaults (profiles/default.md) ----------
export const DEFAULT_LOOK = {
  ink: "#17130f", ink2: "#241c16", paper: "#f2e9d8", muted: "#9c9081",
  hue: "#3fb6a8", hueDeep: "#145a55", accent: "#ff6a3d", warn: "#f0c24b",
};
export const DEFAULT_FONTS = { head: "Jost", body: "Instrument Sans", mono: "Geist Mono" };
const FONT_FILES = { Jost: "Jost.ttf", "Instrument Sans": "InstrumentSans.ttf", "Geist Mono": "GeistMono.ttf" };
const SIZES = {
  title: { title: 40, kicker: 14, body: 18 },
  split: { title: 26, kicker: 12, body: 16 },
  full: { title: 24, kicker: 12, body: 16 },
  text: { title: 28, kicker: 12, body: 18 },
};

// ---------- args ----------
function parseArgs(argv) {
  const o = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith("--")) {
      const k = a.slice(2);
      const v = argv[i + 1] && !argv[i + 1].startsWith("--") ? argv[++i] : true;
      o[k] = v;
    } else o._.push(a);
  }
  return o;
}

const hex6 = (c) => String(c).replace("#", "").toUpperCase();
const colorOf = (look, c, fallback) => (c == null ? look[fallback] : look[c] || c);

// ---------- art ----------
function drawSlideArt(deck, slide, i, look) {
  const fb = new Framebuffer(W, H);
  const pal = definePalette(look, "deck");
  const g = new Surface(fb, pal);
  const L = LAYOUTS[slide.layout || "split"];
  const ctx = {
    W, H, look, lit, art, layout: L, index: i, slide, deck,
    area: { x: L.art[0], y: L.art[1], w: L.art[2], h: L.art[3] },
    textAreas: [L.title, L.kicker, L.body].filter(Boolean),
    seed: (slide.seed ?? i + 1) * 7919,
    hash,
  };
  ctx.rng = rng(ctx.seed);
  if (slide.backdrop !== false) art.backdrop(g, ctx);
  if (typeof slide.art === "function") slide.art(g, ctx);
  if (slide.bloom !== false) lit.bloom(fb, { threshold: 0.78, radius: 6, strength: 0.45 });
  if (slide.vignette !== false) lit.vignette(fb, { amount: 0.3, color: look.ink });
  const rgba = new Uint8Array(fb.data.buffer);
  return encodePNG(W * SCALE, H * SCALE, upscale(W, H, rgba, SCALE));
}

// ---------- text model (shared by PPTX and preview) ----------
/** Every text box on a slide: { kind, text|runs, x, y, w, h (logical px), size (pt), font, color, align, bold, bullets } */
function textBoxes(deck, slide, i, n, look, fonts) {
  const layout = slide.layout || "split";
  const L = LAYOUTS[layout];
  const S = { ...SIZES[layout], ...(slide.sizes || {}) };
  const boxes = [];
  const rect = (r, o = {}) => ({ x: r[0], y: r[1], w: r[2], h: r[3], ...o });
  if (slide.kicker && L.kicker) boxes.push(rect(L.kicker, { kind: "kicker", text: slide.kicker, size: S.kicker, font: fonts.mono, color: look.hue }));
  if (slide.title) boxes.push(rect(slide.titleBox || L.title, { kind: "title", text: slide.title, size: S.title, font: fonts.head, color: look.paper, bold: false, valign: layout === "title" ? "bottom" : "top" }));
  // on the title slide the title sits on the bottom of its box: put the kicker just above its first line
  const kb = boxes.find((b) => b.kind === "kicker");
  const tbx = boxes.find((b) => b.kind === "title");
  if (layout === "title" && kb && tbx) kb.y = Math.round(tbx.y + tbx.h - layoutBox(tbx).total / SCALE - kb.h - 4);
  if (slide.body?.length && L.body) {
    // the body follows the title's real height (one line or three), unless the deck pins it
    let bodyR = slide.bodyBox || L.body;
    const tb = boxes.find((b) => b.kind === "title");
    if (!slide.bodyBox && tb && layout !== "title") {
      const y = Math.ceil(tb.y + layoutBox(tb).total / SCALE + 14);
      bodyR = [L.body[0], y, L.body[2], L.body[1] + L.body[3] - y];
    }
    boxes.push(rect(bodyR, {
      kind: "body", lines: slide.body, size: S.body, font: fonts.body, color: look.paper,
      bullets: slide.bullets !== false && layout !== "title",
    }));
  }
  for (const lb of slide.labels || []) {
    const size = lb.size || 13;
    const font = lb.mono ? fonts.mono : fonts.body;
    const w = lb.w ?? Math.ceil(measure(lb.text, font, size) / SCALE) + 4;
    const h = lb.h ?? Math.ceil((size * 1.35 * PT_PX * String(lb.text).split("\n").length) / SCALE) + 2;
    const align = lb.align || "left";
    const x = align === "center" ? lb.x - w / 2 : align === "right" ? lb.x - w : lb.x;
    boxes.push({ kind: "label", text: lb.text, x, y: lb.y, w, h, size, font, align, color: colorOf(look, lb.color, "paper"), bold: !!lb.bold });
  }
  if (deck.pageNumbers !== false && i > 0) {
    boxes.push({ kind: "page", text: `${i + 1}/${n}`, x: W - 52, y: H - 16, w: 40, h: 10, size: 9, font: fonts.mono, color: look.muted, align: "right" });
  }
  return boxes;
}

// ---------- measuring (canvas when available, else an estimate) ----------
let canvasMod = null;
let measureCtx = null;
async function loadCanvas() {
  if (canvasMod !== null) return canvasMod;
  try {
    const req = createRequire(path.join(PLUGIN, "package.json"));
    canvasMod = req("@napi-rs/canvas");
    for (const [fam, file] of Object.entries(FONT_FILES)) {
      const p = path.join(PLUGIN, "fonts", file);
      if (fs.existsSync(p)) canvasMod.GlobalFonts.registerFromPath(p, fam);
    }
    measureCtx = canvasMod.createCanvas(8, 8).getContext("2d");
  } catch {
    canvasMod = false;
  }
  return canvasMod;
}
/** Width of a string in output px (1920-wide) at `size` pt. */
function measure(text, font, size) {
  const px = size * PT_PX;
  if (measureCtx) {
    measureCtx.font = `${px}px "${font}"`;
    return Math.max(...String(text).split("\n").map((s) => measureCtx.measureText(s).width));
  }
  return Math.max(...String(text).split("\n").map((s) => s.length)) * px * 0.52;
}
function wrap(text, font, size, maxW) {
  const out = [];
  for (const para of String(text).split("\n")) {
    let line = "";
    for (const word of para.split(/\s+/).filter(Boolean)) {
      const t = line ? `${line} ${word}` : word;
      if (line && measure(t, font, size) > maxW) { out.push(line); line = word; } else line = t;
    }
    out.push(line);
  }
  return out;
}

/** Laid-out lines for a box in output px; also reports overflow. */
function layoutBox(b) {
  const X = b.x * SCALE, Y = b.y * SCALE, Wd = b.w * SCALE, Hd = b.h * SCALE;
  const px = b.size * PT_PX;
  const lh = px * (b.kind === "title" ? 1.12 : 1.3);
  const lines = [];
  if (b.lines) {
    for (const [k, l] of b.lines.entries()) {
      const indent = b.bullets ? px * 1.1 : 0;
      wrap(l, b.font, b.size, Wd - indent).forEach((s, j) => lines.push({ s, indent, bullet: b.bullets && j === 0, gap: j === 0 && k > 0 ? px * 0.45 : 0 }));
    }
  } else {
    wrap(b.text, b.font, b.size, Wd).forEach((s) => lines.push({ s, indent: 0, gap: 0 }));
  }
  const total = lines.reduce((a, l) => a + lh + l.gap, 0);
  const widest = Math.max(0, ...lines.map((l) => measure(l.s, b.font, b.size) + l.indent));
  return { X, Y, Wd, Hd, px, lh, lines, total, overflow: total > Hd + 1 || widest > Wd + 1 };
}

// ---------- preview ----------
async function preview(png, boxes, file) {
  const C = await loadCanvas();
  if (!C) return false;
  const img = await C.loadImage(png);
  const cv = C.createCanvas(W * SCALE, H * SCALE);
  const c = cv.getContext("2d");
  c.drawImage(img, 0, 0);
  for (const b of boxes) {
    const lb = layoutBox(b);
    c.fillStyle = b.color;
    c.font = `${b.bold ? "600 " : ""}${lb.px}px "${b.font}"`;
    c.textBaseline = "alphabetic";
    let y = lb.Y;
    if (b.valign === "bottom") y = lb.Y + lb.Hd - lb.total;
    for (const l of lb.lines) {
      y += l.gap + lb.lh;
      let x = lb.X + l.indent;
      const w = measure(l.s, b.font, b.size);
      if (b.align === "center") x = lb.X + (lb.Wd - w) / 2;
      if (b.align === "right") x = lb.X + lb.Wd - w;
      if (l.bullet) {
        c.fillStyle = "#" + hex6(b.bulletColor || b.color);
        c.fillRect(lb.X + lb.px * 0.15, y - lb.px * 0.42, lb.px * 0.32, lb.px * 0.32);
        c.fillStyle = b.color;
      }
      c.fillText(l.s, x, y - lb.lh * 0.22);
    }
  }
  fs.writeFileSync(file, await cv.encode("png"));
  return true;
}

async function contactSheet(files, out) {
  const C = await loadCanvas();
  if (!C || !files.length) return;
  const cols = 4, tw = 480, th = 270, gap = 12;
  const rows = Math.ceil(files.length / cols);
  const cv = C.createCanvas(cols * tw + (cols + 1) * gap, rows * th + (rows + 1) * gap);
  const c = cv.getContext("2d");
  c.fillStyle = "#0d0b09";
  c.fillRect(0, 0, cv.width, cv.height);
  for (const [k, f] of files.entries()) {
    const img = await C.loadImage(fs.readFileSync(f));
    c.drawImage(img, gap + (k % cols) * (tw + gap), gap + Math.floor(k / cols) * (th + gap), tw, th);
  }
  fs.writeFileSync(out, await cv.encode("png"));
}

// ---------- PPTX ----------
function addPptxText(slide, b, look) {
  const common = {
    x: b.x * IN, y: b.y * IN, w: b.w * IN, h: b.h * IN,
    fontFace: b.font, fontSize: b.size, color: hex6(b.color), margin: 0,
    valign: b.valign || "top", align: b.align || "left", bold: !!b.bold, fit: "none",
  };
  if (b.lines) {
    const runs = b.lines.map((l, k) => ({
      text: l,
      options: {
        bullet: b.bullets ? { characterCode: "25A0", indent: b.size * 1.1 } : false,
        breakLine: k < b.lines.length - 1,
        paraSpaceBefore: k > 0 ? b.size * 0.45 : 0,
      },
    }));
    slide.addText(runs, { ...common, lineSpacingMultiple: 1.05 });
  } else {
    slide.addText(String(b.text), { ...common, lineSpacingMultiple: b.kind === "title" ? 0.95 : 1.05 });
  }
}

// ---------- main ----------
export async function build(target, opts = {}) {
  let file = path.resolve(target);
  if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, "deck.js");
  if (!fs.existsSync(file)) throw new Error(`pixel-deck: no deck at ${file}`);
  const dir = path.dirname(file);
  const deck = (await import(pathToFileURL(file).href + `?v=${fs.statSync(file).mtimeMs}`)).default;
  const slug = deck.slug || path.basename(dir);
  const look = { ...DEFAULT_LOOK, ...(deck.look || {}) };
  const fonts = { ...DEFAULT_FONTS, ...(deck.fonts || {}) };
  const out = path.join(dir, "out");
  for (const d of ["art", "preview"]) fs.mkdirSync(path.join(out, d), { recursive: true });
  await loadCanvas();

  const only = opts.only ? new Set(String(opts.only).split(",").map(Number)) : null;
  const n = deck.slides.length;
  const pngs = [];
  const previews = [];
  const warnings = [];
  let errors = 0;
  for (const [i, s] of deck.slides.entries()) {
    if (!LAYOUTS[s.layout || "split"]) throw new Error(`slide ${i + 1}: unknown layout "${s.layout}" (have ${Object.keys(LAYOUTS).join(", ")})`);
    const nn = String(i + 1).padStart(2, "0");
    const artFile = path.join(out, "art", `slide-${nn}.png`);
    if (!only || only.has(i + 1)) {
      try {
        fs.writeFileSync(artFile, drawSlideArt(deck, s, i, look));
      } catch (e) {
        errors++;
        console.error(`slide ${i + 1} art failed: ${e.stack || e}`);
        continue;
      }
    }
    pngs[i] = artFile;
    const boxes = textBoxes(deck, s, i, n, look, fonts);
    for (const b of boxes) {
      const lb = layoutBox(b);
      if (lb.overflow) warnings.push(`slide ${i + 1} ${b.kind}: text overflows its box ("${String(b.text || b.lines.join(" / ")).slice(0, 40)}...")`);
    }
    if (opts.preview !== false && (!only || only.has(i + 1)) && fs.existsSync(artFile)) {
      const pf = path.join(out, "preview", `slide-${nn}.png`);
      await preview(fs.readFileSync(artFile), boxes, pf);
    }
    const pf = path.join(out, "preview", `slide-${nn}.png`);
    if (opts.preview !== false && fs.existsSync(pf)) previews[i] = pf;
  }
  if (opts.preview !== false) await contactSheet(previews.filter(Boolean), path.join(out, "preview", "contact.png"));

  let pptxFile = null;
  if (opts.pptx !== false && !errors) {
    const req = createRequire(path.join(PLUGIN, "package.json"));
    let PptxGenJS;
    try { PptxGenJS = req("pptxgenjs"); } catch {
      throw new Error(`pixel-deck: pptxgenjs is missing. Run: node ${path.join(HERE, "setup.mjs")}`);
    }
    const pptx = new PptxGenJS();
    pptx.layout = "LAYOUT_WIDE"; // 13.333 x 7.5 in
    pptx.title = deck.title || slug;
    if (deck.author) pptx.author = deck.author;
    for (const [i, s] of deck.slides.entries()) {
      const sl = pptx.addSlide();
      sl.background = { color: hex6(look.ink) };
      if (pngs[i] && fs.existsSync(pngs[i])) sl.addImage({ path: pngs[i], x: 0, y: 0, w: SLIDE_W, h: SLIDE_H });
      for (const b of textBoxes(deck, s, i, n, look, fonts)) addPptxText(sl, b, look);
      const notes = [s.notes, s.sources?.length ? `Sources:\n${s.sources.map((x) => `- ${x}`).join("\n")}` : null].filter(Boolean).join("\n\n");
      if (notes) sl.addNotes(notes);
    }
    pptxFile = path.join(out, `${slug}.pptx`);
    await pptx.writeFile({ fileName: pptxFile });
  }
  return { pptx: pptxFile, previews: previews.filter(Boolean), warnings, errors, canvas: !!canvasMod };
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const a = parseArgs(process.argv.slice(2));
  if (!a._[0]) {
    console.error("usage: node deck.mjs <deck dir | deck.js> [--only 3,5] [--no-preview] [--no-pptx]");
    process.exit(2);
  }
  const r = await build(a._[0], { only: a.only, preview: !a["no-preview"], pptx: !a["no-pptx"] });
  for (const w of r.warnings) console.warn(`warn: ${w}`);
  if (!r.canvas) console.warn("warn: @napi-rs/canvas not installed: no previews and estimated text widths (run setup.mjs)");
  if (r.pptx) console.log(`pptx: ${r.pptx}`);
  if (r.previews.length) console.log(`preview: ${path.dirname(r.previews[0])} (${r.previews.length} slides + contact.png)`);
  process.exit(r.errors ? 1 : 0);
}
