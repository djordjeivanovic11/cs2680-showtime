// Bitmap text from generated 1-bit atlases (toolkits/pixel-space/kit/fonts/*.atlas.js).
// No font rasterizer runs at render time, so text is pixel-identical
// everywhere, never anti-aliased, and ligatures cannot happen.
//
// drawText(g, str, x, y, {
//   font: "pixelify" | "silkscreen" | "vt323" (default "pixelify"),
//   color: palette key, scale: integer (default 1),
//   align: "left" | "center" | "right" (relative to x, or to x..x+width),
//   width, lineHeight, letterSpacing,
//   shadow: key (1 px x scale drop shadow), outline: key (4-neighbour ring),
// })
// y is the top of the first line box; the baseline is y + font.ascent.

const fonts = new Map();
const missingSeen = new Set();

/** Register an atlas (done by toolkits/pixel-space/kit/fonts/index.js). */
export function registerFont(id, atlas) {
  const glyphs = new Map();
  for (const [ch, g] of Object.entries(atlas.glyphs)) {
    // Precompute horizontal runs per row for fast drawing.
    const runs = [];
    g.rows.forEach((row, r) => {
      let c = 0;
      while (c < row.length) {
        if (row[c] === "1") {
          let e = c + 1;
          while (e < row.length && row[e] === "1") e++;
          runs.push(r, c, e - c);
          c = e;
        } else c++;
      }
    });
    glyphs.set(ch, { ...g, runs });
  }
  fonts.set(id, { ...atlas, glyphs });
}

export function getFont(id) {
  const f = fonts.get(id);
  if (!f) throw new Error(`text: font "${id}" is not registered (import toolkits/pixel-space/kit/fonts/index.js)`);
  return f;
}

/** Characters requested but absent from an atlas (for lint and QA). */
export function missingGlyphs() {
  return [...missingSeen];
}

function glyphFor(font, ch) {
  let g = font.glyphs.get(ch);
  if (g) return g;
  const base = ch.normalize("NFD")[0];
  g = font.glyphs.get(base);
  missingSeen.add(`${font.id}:${ch}`);
  return g || null;
}

function layoutLine(font, line, scale, letterSpacing) {
  let w = 0;
  for (const ch of line) {
    const g = glyphFor(font, ch);
    w += ((g ? g.a : font.capHeight) + letterSpacing) * scale;
  }
  return Math.max(0, w - letterSpacing * scale);
}

/** { w, h, lines } of a string in logical px. */
export function measureText(str, { font = "pixelify", scale = 1, letterSpacing = 0, lineHeight } = {}) {
  const f = getFont(font);
  const lines = String(str).split("\n");
  const lh = (lineHeight || f.lineHeight) * scale;
  const w = Math.max(...lines.map((l) => layoutLine(f, l, scale, letterSpacing)));
  const h = (lines.length - 1) * lh + (f.ascent + f.descent) * scale;
  return { w, h, lines: lines.length, lineHeight: lh };
}

function drawRuns(g, glyph, x, y, scale, color) {
  const r = glyph.runs;
  for (let i = 0; i < r.length; i += 3) {
    g.rect(x + r[i + 1] * scale, y + r[i] * scale, r[i + 2] * scale, scale, color);
  }
}

function drawLine(g, font, line, x, baseline, scale, letterSpacing, color) {
  let pen = x;
  for (const ch of line) {
    const glyph = glyphFor(font, ch);
    if (glyph) {
      drawRuns(g, glyph, pen + glyph.x * scale, baseline + glyph.y * scale, scale, color);
      pen += (glyph.a + letterSpacing) * scale;
    } else {
      // Tofu: an outlined box, loud on purpose.
      const h = font.capHeight * scale;
      g.frame(pen, baseline - h, h - scale, h, color);
      pen += (font.capHeight + letterSpacing) * scale;
    }
  }
}

export function drawText(g, str, x, y, opts = {}) {
  const {
    font = "pixelify",
    color = "W",
    scale = 1,
    align = "left",
    width = null,
    letterSpacing = 0,
    shadow = null,
    outline = null,
  } = opts;
  const f = getFont(font);
  const lines = String(str).split("\n");
  const lh = (opts.lineHeight || f.lineHeight) * scale;
  x = Math.round(x);
  y = Math.round(y);
  let maxW = 0;
  lines.forEach((line, i) => {
    const w = layoutLine(f, line, scale, letterSpacing);
    maxW = Math.max(maxW, w);
    let lx = x;
    if (align === "center") lx = width != null ? x + Math.floor((width - w) / 2) : x - Math.floor(w / 2);
    else if (align === "right") lx = width != null ? x + width - w : x - w;
    const base = y + i * lh + f.ascent * scale;
    if (outline) {
      for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, -1], [-1, 1], [1, 1]]) {
        drawLine(g, f, line, lx + dx * scale, base + dy * scale, scale, letterSpacing, outline);
      }
    }
    if (shadow) drawLine(g, f, line, lx + scale, base + scale, scale, letterSpacing, shadow);
    drawLine(g, f, line, lx, base, scale, letterSpacing, color);
  });
  return { w: maxW, h: (lines.length - 1) * lh + (f.ascent + f.descent) * scale };
}
