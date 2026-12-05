// Build 1-bit bitmap atlases from the bundled pixel fonts.
//
//   node toolkits/pixel-space/tools/build-fonts.mjs            # writes toolkits/pixel-space/kit/fonts/<id>.atlas.js
//   node toolkits/pixel-space/tools/build-fonts.mjs --specimen # also writes toolkits/pixel-space/tools/out/fonts-specimen.png
//
// Each font is rasterized at its native design-pixel size (found from the
// outline grid: Silkscreen 125 units/px, Pixelify Sans 90, VT323 40, all on a
// 1000-unit em) by 8x supersampled coverage with a 50% threshold, so every
// glyph is exactly the font's pixel drawing and there is no anti-aliasing to
// differ between machines. Glyphs a font lacks (checked against its cmap) are
// hand-drawn from the font's own cap height, x-height and stem width.
// Runtime text never touches a font rasterizer: see toolkits/pixel-space/runtime/text.js.

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createCanvas, GlobalFonts } from "@napi-rs/canvas";
import { writePNG } from "../render/png.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const FONT_DIR = path.join(ROOT, "toolkits/pixel-space/kit/fonts");

const FONTS = [
  // Silkscreen Bold's 4 fills its counter at 8 px (a block with a stem): draw it.
  // Its W rasterizes at 8 px as 110011/111111/111111/111111/011110, a solid heart
  // ("NE♥EST" at 2-3x), and its w is the same: draw a 7-wide W with a centre stroke
  // and two feet for both (2026-11-04).
  { id: "silkscreen", file: "Silkscreen-Bold.ttf", unitsPerPx: 125, role: "titles, cards, big numbers, labels", draw: "4Ww" },
  // Pixelify's own Σ and × threshold into a Ξ and a blob at this size: draw them.
  // Its 5 rasterizes with a round top (01110/10001/10001/01000/...), so "1975"
  // reads as 197S or 1978 on cards: draw a flat-topped 5 (2026-11-04).
  { id: "pixelify", file: "PixelifySans.ttf", unitsPerPx: 90, role: "mixed-case labels, small print", draw: "Σ×5" },
  // VT323 is drawn on a 40-unit grid with two-cell strokes, so its native
  // size is 25 px (cap 14): large CRT, terminal and typewriter text only.
  { id: "vt323", file: "VT323-Regular.ttf", unitsPerPx: 40, role: "large terminal, CRT and typewriter text" },
];

const ASCII = Array.from({ length: 95 }, (_, i) => String.fromCharCode(32 + i)).join("");
const EXTRA =
  "–—‘’“”…·•°×÷±→←↑↓Σ€£¥¢§©®™¹²³½¼¾" +
  "ÀÁÂÃÄÅÆÇÈÉÊËÌÍÎÏÑÒÓÔÕÖØÙÚÛÜÝßàáâãäåæçèéêëìíîïñòóôõöøùúûüýÿ" +
  "ČčĆćŠšŽžĐđŁłŃńŚśŹźŻżĘęĄąŒœ" +
  // Data marks (films/lab/midterms, 2026-11-04): true minus, gain/loss
  // triangles, the yellow diamond, the mint square, a tick.
  "−▲▼◆■✓";
const SS = 8; // supersampling factor

// ------------------------------------------------------------ TTF tables
function tables(buf) {
  const n = buf.readUInt16BE(4);
  const t = {};
  for (let i = 0; i < n; i++) {
    const o = 12 + i * 16;
    t[buf.toString("latin1", o, o + 4)] = buf.readUInt32BE(o + 8);
  }
  return t;
}

/** Set of code points present in the font's Unicode cmap (formats 4 and 12). */
function cmapCodepoints(buf) {
  const T = tables(buf);
  const base = T.cmap;
  const num = buf.readUInt16BE(base + 2);
  const cps = new Set();
  for (let i = 0; i < num; i++) {
    const rec = base + 4 + i * 8;
    const platform = buf.readUInt16BE(rec);
    const off = base + buf.readUInt32BE(rec + 4);
    const format = buf.readUInt16BE(off);
    if (platform !== 0 && platform !== 3) continue;
    if (format === 4) {
      const segX2 = buf.readUInt16BE(off + 6);
      const ends = off + 14;
      const starts = ends + segX2 + 2;
      const deltas = starts + segX2;
      const ranges = deltas + segX2;
      for (let s = 0; s < segX2 / 2; s++) {
        const end = buf.readUInt16BE(ends + s * 2);
        const start = buf.readUInt16BE(starts + s * 2);
        const delta = buf.readInt16BE(deltas + s * 2);
        const ro = buf.readUInt16BE(ranges + s * 2);
        for (let c = start; c <= end && c !== 0xffff; c++) {
          let gid;
          if (ro === 0) gid = (c + delta) & 0xffff;
          else {
            const p = ranges + s * 2 + ro + (c - start) * 2;
            gid = buf.readUInt16BE(p);
            if (gid) gid = (gid + delta) & 0xffff;
          }
          if (gid) cps.add(c);
        }
      }
    } else if (format === 12) {
      const groups = buf.readUInt32BE(off + 12);
      for (let g = 0; g < groups; g++) {
        const p = off + 16 + g * 12;
        const s = buf.readUInt32BE(p);
        const e = buf.readUInt32BE(p + 4);
        if (buf.readUInt32BE(p + 8)) for (let c = s; c <= e; c++) cps.add(c);
      }
    }
  }
  return cps;
}

function metrics(buf) {
  const T = tables(buf);
  return {
    upm: buf.readUInt16BE(T.head + 18),
    asc: buf.readInt16BE(T.hhea + 4),
    desc: -buf.readInt16BE(T.hhea + 6),
  };
}

// -------------------------------------------------------- rasterization
function rasterize(family, sizePx, ch, ascPx) {
  const pad = 4;
  const cellW = Math.ceil(sizePx * 2.2) + pad * 2;
  const cellH = Math.ceil(sizePx * 1.8) + pad * 2;
  const baseline = pad + ascPx;
  const c = createCanvas(cellW * SS, cellH * SS);
  const ctx = c.getContext("2d");
  ctx.font = `${sizePx * SS}px ${family}`;
  ctx.fillStyle = "#fff";
  ctx.textBaseline = "alphabetic";
  ctx.fillText(ch, pad * SS, baseline * SS);
  const advance = Math.round(ctx.measureText(ch).width / SS);
  const data = ctx.getImageData(0, 0, cellW * SS, cellH * SS).data;
  const bits = [];
  let x0 = Infinity, y0 = Infinity, x1 = -1, y1 = -1;
  for (let y = 0; y < cellH; y++) {
    const row = [];
    for (let x = 0; x < cellW; x++) {
      let sum = 0;
      for (let sy = 0; sy < SS; sy++) {
        let i = ((y * SS + sy) * cellW * SS + x * SS) * 4 + 3;
        for (let sx = 0; sx < SS; sx++, i += 4) sum += data[i];
      }
      const on = sum >= 255 * SS * SS * 0.5;
      row.push(on ? 1 : 0);
      if (on) {
        x0 = Math.min(x0, x);
        x1 = Math.max(x1, x);
        y0 = Math.min(y0, y);
        y1 = Math.max(y1, y);
      }
    }
    bits.push(row);
  }
  if (x1 < 0) return { a: advance, x: 0, y: 0, w: 0, h: 0, rows: [] };
  const rows = [];
  for (let y = y0; y <= y1; y++) rows.push(bits[y].slice(x0, x1 + 1).join(""));
  return { a: advance, x: x0 - pad, y: y0 - baseline, w: x1 - x0 + 1, h: y1 - y0 + 1, rows };
}

// ------------------------------------------------------ hand-drawn glyphs
function blank(w, h) {
  return Array.from({ length: h }, () => Array(w).fill(0));
}
function toGlyph(grid, { yTop, advance, x = 1 }) {
  return {
    a: advance,
    x,
    y: yTop,
    w: grid[0].length,
    h: grid.length,
    rows: grid.map((r) => r.join("")),
    drawn: true,
  };
}

/**
 * Glyphs for code points the font lacks, sized from its own letters.
 * sw = vertical stem width (from H), hb = horizontal bar height (from T).
 */
function fallbacks(G, sw, hb) {
  const capH = G.H.h;
  const xH = G.x.h;
  const gap = Math.max(1, G.H.a - G.H.w - G.H.x); // right side bearing of H
  const out = {};
  const odd = (n) => (n % 2 ? n : n - 1);
  {
    // → filled head, shaft as thick as the font's horizontal bars, centred.
    let arrowH = capH;
    if ((arrowH - hb) % 2) arrowH -= 1;
    const top = (arrowH - hb) / 2;
    const headLen = Math.ceil(arrowH / 2);
    const arrowW = Math.max(arrowH + 2, headLen + 3);
    const g = blank(arrowW, arrowH);
    for (let x = 0; x < arrowW; x++) for (let s = 0; s < hb; s++) g[top + s][x] = 1;
    for (let k = 0; k < headLen; k++) {
      const x = arrowW - headLen + k;
      for (let y = k; y < arrowH - k; y++) g[y][x] = 1;
    }
    const yTop = -capH + Math.floor((capH - arrowH) / 2);
    out["→"] = toGlyph(g, { yTop, advance: arrowW + 1 + gap });
    out["←"] = toGlyph(g.map((r) => [...r].reverse()), { yTop, advance: arrowW + 1 + gap });
    const t = blank(arrowH, arrowW);
    for (let y = 0; y < arrowW; y++) for (let x = 0; x < arrowH; x++) t[y][x] = g[x][arrowW - 1 - y];
    const vTop = -capH - Math.max(0, arrowW - capH);
    out["↑"] = toGlyph(t, { yTop: vTop, advance: arrowH + 1 + gap });
    out["↓"] = toGlyph([...t].reverse(), { yTop: vTop, advance: arrowH + 1 + gap });
  }
  {
    // Σ: bars as thick as the font's bars, a chevron as wide as its stems.
    const h = Math.max(5, capH);
    const w = Math.max(4 + sw, Math.ceil(h * 0.75));
    const g = blank(w, h);
    for (let x = 0; x < w; x++) {
      for (let s = 0; s < hb; s++) {
        g[s][x] = 1;
        g[h - 1 - s][x] = 1;
      }
    }
    const inner = h - 2 * hb; // rows between the bars
    const half = (inner - 1) / 2;
    for (let i = 0; i < inner; i++) {
      const d = half - Math.abs(i - half); // 0 at the bars, half at the waist
      const x = Math.round((d / Math.max(1, half)) * (w - sw - 1));
      for (let s = 0; s < sw; s++) g[hb + i][Math.min(w - 1, x + s)] = 1;
    }
    out["Σ"] = toGlyph(g, { yTop: -h, advance: w + gap });
  }
  {
    // × and ÷ in the x-height.
    const n = odd(Math.max(3, xH - 1));
    const g = blank(n, n);
    for (let i = 0; i < n; i++) {
      g[i][i] = 1;
      g[i][n - 1 - i] = 1;
    }
    out["×"] = toGlyph(g, { yTop: -Math.round((xH + n) / 2), advance: n + gap });
    const d = blank(n, 5);
    const c = Math.floor(n / 2);
    d[0][c] = 1;
    d[4][c] = 1;
    for (let x = 0; x < n; x++) d[2][x] = 1;
    out["÷"] = toGlyph(d, { yTop: -Math.round((xH + 5) / 2), advance: n + gap });
    const p = blank(n, n + 2);
    for (let i = 0; i < n; i++) {
      p[i][c] = 1;
      p[c][i] = 1;
      p[n + 1][i] = 1;
    }
    out["±"] = toGlyph(p, { yTop: -(n + 2), advance: n + gap });
  }
  out["°"] = toGlyph([[0, 1, 0], [1, 0, 1], [0, 1, 0]], { yTop: -capH, advance: 3 + gap });
  out["·"] = toGlyph(blank(sw, sw).map((r) => r.map(() => 1)), { yTop: -Math.round((xH + sw) / 2), advance: sw + gap + 1 });
  out["•"] = toGlyph(blank(sw + 1, sw + 1).map((r) => r.map(() => 1)), { yTop: -Math.round((xH + sw + 1) / 2), advance: sw + 1 + gap + 1 });
  {
    const dot = G["."];
    const e = blank(dot.w * 3 + 2 * gap, dot.h);
    for (let i = 0; i < 3; i++) for (let y = 0; y < dot.h; y++) for (let x = 0; x < dot.w; x++) e[y][i * (dot.w + gap) + x] = 1;
    out["…"] = toGlyph(e, { yTop: dot.y, advance: e[0].length + gap, x: dot.x });
  }
  {
    const hy = G["-"];
    const en = Math.max(hy.w + 1, Math.round(capH * 0.9));
    out["–"] = toGlyph(blank(en, hy.h).map((r) => r.map(() => 1)), { yTop: hy.y, advance: en + gap, x: 0 });
    const em = Math.round(capH * 1.6);
    out["—"] = toGlyph(blank(em, hy.h).map((r) => r.map(() => 1)), { yTop: hy.y, advance: em + gap, x: 0 });
  }
  for (const [curly, straight] of [["‘", "'"], ["’", "'"], ["“", '"'], ["”", '"']]) out[curly] = { ...G[straight], drawn: true };
  Object.assign(out, dataMarks(G, sw, capH, gap));
  // 5 (only for fonts that list it in `draw`): a flat top bar, a left stem down
  // to a mid bar, then the font's own round bowl (the bottom of its 6 and 3),
  // in the width and bearings of its 0, so a 5 can't be read as S, 6 or 8.
  const zero = G["0"];
  if (zero && zero.h && capH >= 5) {
    const w = zero.w;
    const mid = Math.floor((capH - 1) / 2);
    const g = blank(w, capH).map((r, y) =>
      r.map((_, x) => {
        if (y < hb) return 1; // top bar
        if (y < mid) return x < sw ? 1 : 0; // left stem
        if (y < mid + hb) return x < w - sw ? 1 : 0; // mid bar into the bowl's shoulder
        if (y < capH - 1 - hb) return x >= w - sw ? 1 : 0; // the bowl's right side
        if (y < capH - hb) return x < sw || x >= w - sw ? 1 : 0; // the bowl's tail
        return x >= sw && x < w - sw ? 1 : 0; // the bowl's bottom
      }),
    );
    out["5"] = toGlyph(g, { yTop: -capH, advance: zero.a, x: zero.x });
  }
  // W (only for fonts that list it in `draw`; bold 5 px caps): the outer stems in the font's stem
  // width, a 1 px centre stroke rising from the base, and two feet, one cell wider than the M, so it
  // can't read as M, H or a heart at any scale.
  if (G.M && G.M.h === 5 && sw === 2) {
    const rows = ["1100011", "1100011", "1101011", "1111111", "0110110"].map((r) => [...r].map(Number));
    out["W"] = toGlyph(rows, { yTop: G.M.y, advance: G.M.a + 1, x: G.M.x });
    out["w"] = out["W"]; // Silkscreen's lowercase is its caps
  }
  return out;
}

/**
 * Data marks for on-screen counts: − (as wide as the font's +, on its bar),
 * ▲ ▼ (gain / loss), ◆ (a yellow lamp), ■ (a mint lamp), ✓. Bold 5 px caps
 * (Silkscreen) get solid 2 px shapes; thinner fonts get the 7 px-cap set,
 * scaled by whole cells for fonts drawn on a doubled grid (VT323: x2).
 */
function dataMarks(G, sw, capH, gap) {
  const bold = sw >= 2 && capH <= 6;
  const k = bold ? 1 : Math.max(1, Math.round(capH / 7));
  const SETS = {
    bold: {
      "▲": ["0001000", "0011100", "0111110", "1111111"],
      "◆": ["00100", "01110", "11111", "01110", "00100"],
      "■": ["1111", "1111", "1111", "1111"],
      "✓": ["0000011", "0000110", "1101100", "0111000", "0010000"],
    },
    thin: {
      "▲": ["0001000", "0011100", "0111110", "1111111"],
      "◆": ["0001000", "0011100", "0111110", "1111111", "0111110", "0011100", "0001000"],
      "■": ["11111", "11111", "11111", "11111", "11111"],
      "✓": ["0000001", "0000010", "1000100", "0101000", "0010000"],
    },
  };
  const set = SETS[bold ? "bold" : "thin"];
  set["▼"] = [...set["▲"]].reverse();
  const out = {};
  for (const [ch, rows] of Object.entries(set)) {
    const grid = [];
    for (const r of rows) {
      const line = [...r].flatMap((c) => Array(k).fill(Number(c)));
      for (let i = 0; i < k; i++) grid.push([...line]);
    }
    const h = grid.length;
    const w = grid[0].length;
    out[ch] = toGlyph(grid, { yTop: -capH + Math.ceil((capH - h) / 2), advance: w + 1 + gap });
  }
  // − : the font's own + without its stem (same width, same bar), so −42 and +7 line up.
  const plus = G["+"];
  if (plus && plus.h) {
    const barRows = plus.rows.map((r, i) => [r, i]).filter(([r]) => !r.includes("0"));
    if (barRows.length) {
      const bar = barRows.map(([r]) => [...r].map(Number));
      out["−"] = toGlyph(bar, { yTop: plus.y + barRows[0][1], advance: plus.a, x: plus.x });
    }
  }
  // 4 (only for fonts that list it in `draw`): an open-top four in the font's
  // own stems, the width and bearings of its 0. Silkscreen Bold's 4 rasterizes
  // at 8 px with its counter filled (11110/11110/...), which reads as a block.
  const zero = G["0"];
  if (zero && zero.h) {
    const w = zero.w;
    const bar = Math.floor((capH - 1) / 2);
    const g = blank(w, capH).map((r, y) => r.map((_, x) => (y < bar ? (x < sw || x >= w - sw ? 1 : 0) : y === bar ? 1 : x >= w - sw ? 1 : 0)));
    out["4"] = toGlyph(g, { yTop: -capH, advance: zero.a, x: zero.x });
  }
  return out;
}

// ---------------------------------------------------------------- build
function build(font) {
  const file = path.join(FONT_DIR, font.file);
  const buf = fs.readFileSync(file);
  const m = metrics(buf);
  const size = m.upm / font.unitsPerPx;
  const family = `PF_${font.id}`;
  GlobalFonts.registerFromPath(file, family);
  const cps = cmapCodepoints(buf);
  const ascPx = Math.ceil((m.asc / m.upm) * size);
  const glyphs = {};
  const missing = [];
  const forceDraw = font.draw || "";
  for (const ch of ASCII + EXTRA) {
    if (cps.has(ch.codePointAt(0)) && !forceDraw.includes(ch)) glyphs[ch] = rasterize(family, size, ch, ascPx);
    else missing.push(ch);
  }
  // Stem width from H's left stem (second row, clear of any crossbar) and bar
  // height from the rows of T that are fully inked.
  const stemRow = glyphs.H.rows[1];
  const sw = Math.max(1, stemRow.indexOf("0") > 0 ? stemRow.indexOf("0") : 1);
  const tRows = glyphs.T.rows;
  let hb = 0;
  while (hb < tRows.length && !tRows[hb].includes("0")) hb++;
  hb = Math.max(1, hb);
  const drawn = fallbacks(glyphs, sw, hb);
  const handDrawn = [];
  for (const ch of missing) {
    if (drawn[ch]) {
      glyphs[ch] = drawn[ch];
      handDrawn.push(ch);
    }
  }
  const stillMissing = missing.filter((ch) => !glyphs[ch]);
  // Line metrics from ASCII ink only, so accents may rise above the line box.
  let ascent = 0;
  let descent = 0;
  for (const ch of ASCII) {
    const g = glyphs[ch];
    if (!g || !g.h) continue;
    ascent = Math.max(ascent, -g.y);
    descent = Math.max(descent, g.y + g.h);
  }
  return {
    id: font.id,
    source: font.file,
    role: font.role,
    sizePx: Number(size.toFixed(4)),
    ascent,
    descent,
    capHeight: glyphs.H.h,
    xHeight: glyphs.x.h,
    stem: sw,
    bar: hb,
    lineHeight: ascent + descent + Math.max(1, Math.round(glyphs.H.h / 3)),
    space: glyphs[" "].a,
    handDrawn: handDrawn.join(""),
    missing: stillMissing.join(""),
    glyphs,
  };
}

function writeAtlas(atlas) {
  const { glyphs, ...meta } = atlas;
  const lines = Object.entries(glyphs).map(([ch, g]) => {
    const rows = g.rows.length ? `[${g.rows.map((r) => `"${r}"`).join(",")}]` : "[]";
    return `    ${JSON.stringify(ch)}: { a: ${g.a}, x: ${g.x}, y: ${g.y}, w: ${g.w}, h: ${g.h}, rows: ${rows}${g.drawn ? ", drawn: true" : ""} },`;
  });
  const body =
    `// GENERATED by toolkits/pixel-space/tools/build-fonts.mjs from ${atlas.source} (SIL OFL 1.1).\n` +
    `// Do not edit by hand: change the tool and re-run it.\n` +
    `export default {\n` +
    Object.entries(meta)
      .map(([k, v]) => `  ${k}: ${JSON.stringify(v)},`)
      .join("\n") +
    `\n  glyphs: {\n${lines.join("\n")}\n  },\n};\n`;
  fs.writeFileSync(path.join(FONT_DIR, `${atlas.id}.atlas.js`), body);
}

const atlases = FONTS.map(build);
for (const a of atlases) {
  writeAtlas(a);
  console.log(
    `${a.id.padEnd(11)} ${String(a.sizePx).padEnd(8)}px  cap ${a.capHeight}  x ${a.xHeight}  line ${a.lineHeight}  ` +
      `glyphs ${Object.keys(a.glyphs).length}  hand-drawn "${a.handDrawn}"  missing "${a.missing}"`,
  );
}

if (process.argv.includes("--specimen")) {
  const { Framebuffer } = await import("../runtime/framebuffer.js");
  const { Surface } = await import("../runtime/surface.js");
  const { definePalette } = await import("../runtime/palette.js");
  const { registerFont } = await import("../runtime/text.js");
  for (const a of atlases) registerFont(a.id, a);
  const fb = new Framebuffer(480, 270);
  const g = new Surface(fb, definePalette({ K: "#0d0b1a", W: "#f4f1e8", Y: "#ffd447", w: "#b9bccb", C: "#4fd6e8" }));
  g.rect(0, 0, 480, 270, "K");
  let y = 4;
  for (const a of atlases) {
    g.text(`${a.id} ${a.sizePx}px`, 4, y, { font: a.id, color: "Y" });
    y += a.lineHeight + 1;
    for (const line of ["ABCDEFGHIJKLMNOPQRSTUVWXYZ 0123456789", "abcdefghijklmnopqrstuvwxyz five fi fl", "5.0 → 9.1 min  Σ gap² ÷ 2 · 40×  1969 — “quote” …", "▲ +7  ▼ −42  ◆ YELLOW  ■ MINT  ✓ 11/11  - − +"]) {
      g.text(line, 4, y, { font: a.id, color: "W" });
      y += a.lineHeight;
    }
    y += 4;
  }
  g.text("JULY 16, 1969", 4, y, { font: "silkscreen", color: "C", scale: 2, shadow: "#000000" });
  writePNG(path.join(ROOT, "toolkits/pixel-space/tools/out/fonts-specimen.png"), 480, 270, fb.bytes(), 3);
  console.log("specimen: toolkits/pixel-space/tools/out/fonts-specimen.png");
}
