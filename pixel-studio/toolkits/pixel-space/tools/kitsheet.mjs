// Kit gallery: render world-kit assets to a labelled PNG contact sheet, so
// whoever builds or changes an asset can look at what they drew.
//
//   node toolkits/pixel-space/tools/kitsheet.mjs                                # every kit.catalog entry
//   node toolkits/pixel-space/tools/kitsheet.mjs --only vehicles.busSide,sky     # names, or module prefixes
//   node toolkits/pixel-space/tools/kitsheet.mjs --t 0,0.5,1                     # one cell per asset per time (s)
//   node toolkits/pixel-space/tools/kitsheet.mjs --palette nightCity             # export of toolkits/pixel-space/kit/palettes.js
//   node toolkits/pixel-space/tools/kitsheet.mjs --palette films/x/palettes.js:dusk   # <module>:<export>
//   node toolkits/pixel-space/tools/kitsheet.mjs --spec films/x/kit/hatch.sheet.mjs   # custom cells
//   options: --scale 2 (integer PNG upscale), --out <file.png>
//            (default toolkits/pixel-space/tools/out/kit/<catalog | spec name | only>.png)
//
// Catalog cells come from each meta entry's `demo: { w, h, draw(g, t) }`, a
// small composition of the asset with its default params. An entry without
// a demo gets a grey "no demo" note cell (the tool never guesses arguments:
// kit signatures differ, and a wrong guess can hang a draw loop).
//
// A --spec module exports an array of { name, w, h, draw(g, t) } cells (as
// its default export or `cells`, or a function ({ kit }) returning one), and
// may export `palette` to use when --palette is not given.
//
// Every cell is its own w x h Framebuffer (so g.width / g.height are the
// cell's), drawn over a checkerboard that shows through transparent pixels,
// then laid out in rows under a silkscreen label. A cell that throws (or a
// kit module that fails to import) becomes a red error cell with the
// message; the sheet is still written, and the exit code is 1.

import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
import { fileURLToPath, pathToFileURL } from "node:url";
import { args } from "../render/load.mjs";
import { encodePNG, upscale } from "../render/png.mjs";
import { Framebuffer } from "../runtime/framebuffer.js";
import { Surface } from "../runtime/surface.js";
import { definePalette } from "../runtime/palette.js";
import { measureText } from "../runtime/text.js";
import "../kit/fonts/index.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const KIT_DIR = path.join(ROOT, "toolkits", "pixel-space", "kit");

export const USAGE =
  "usage: node toolkits/pixel-space/tools/kitsheet.mjs [--only name,prefix] [--palette nightCity|<module>:<export>] [--t 0,0.5,1] [--scale 2] [--out file.png] [--spec file.mjs]";
export const FALLBACK_CELL = [160, 90];
const MAX_CELL = 2048;
const GAP = 8;
const LABEL_H = 11;
const MARGIN = 8;
const HEADER_H = 16;
const MIN_SHEET_W = 960;

// The sheet's own chrome. Assets never see it: they draw with the chosen palette.
export const CHROME = definePalette(
  {
    bg: "#16151f",
    ink: "#0b0a10",
    frame: "#4a4860",
    label: "#e9e6da",
    dim: "#8f8ca6",
    chkA: "#2b2a38",
    chkB: "#353445",
    err: "#7a1e26",
    errInk: "#ffd6d6",
    note: "#3a3950",
  },
  "kitsheet",
);

const textW = (s, font = "silkscreen") => measureText(s, { font }).w;

/** Comma list "0,0.5,1" -> [0, 0.5, 1]. */
export function parseTimes(s) {
  if (s == null || s === true) return [0];
  const ts = String(s)
    .split(",")
    .map((v) => v.trim())
    .filter(Boolean)
    .map(Number);
  if (!ts.length || ts.some((v) => !Number.isFinite(v))) throw new Error(`kitsheet: --t "${s}" is not a list of seconds`);
  return ts;
}

/** Keep cells whose name equals a filter, or starts with "<filter>." (a module). */
export function filterOnly(cells, only) {
  if (!only || only === true) return cells;
  const keys = String(only)
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  const match = (name, k) => name === k || name.startsWith(`${k}.`);
  const out = cells.filter((c) => keys.some((k) => match(c.name, k)));
  const missed = keys.filter((k) => !cells.some((c) => match(c.name, k)));
  if (missed.length) out.push(...missed.map((k) => ({ name: k, w: FALLBACK_CELL[0], h: 40, error: `--only: no asset named "${k}"`, once: true })));
  return out;
}

/**
 * Palette from "nightCity" (an export of toolkits/pixel-space/kit/palettes.js) or
 * "<module path>:<export>" (relative to cwd). Returns null for null.
 */
export async function loadPalette(spec, cwd = process.cwd()) {
  if (spec == null || spec === true) return null;
  const s = String(spec);
  const colon = s.lastIndexOf(":");
  let file = path.join(KIT_DIR, "palettes.js");
  let name = s;
  if (colon > 0) {
    file = path.resolve(cwd, s.slice(0, colon));
    name = s.slice(colon + 1);
  }
  if (!fs.existsSync(file)) throw new Error(`kitsheet: --palette: no module ${file}`);
  const mod = await import(pathToFileURL(file).href);
  const pal = mod[name];
  if (!pal || typeof pal.get !== "function") {
    const names = Object.keys(mod).filter((k) => mod[k] && typeof mod[k].get === "function");
    throw new Error(`kitsheet: --palette: "${name}" is not a palette in ${path.relative(cwd, file) || file}; have ${names.join(", ") || "none"}`);
  }
  return pal;
}

/** Resolve "module.fn" against a namespace of kit modules. */
function resolveFn(mods, name) {
  const [m, fn, ...rest] = String(name).split(".");
  if (rest.length || !fn) return null;
  const f = mods[m]?.[fn];
  return typeof f === "function" ? f : null;
}

/** One cell per catalog entry, from its demo or a best-effort default call. */
export function catalogCells(catalog, mods) {
  return catalog.map((m) => {
    const name = String(m.name);
    const d = m.demo;
    if (d && typeof d.draw === "function") return { name, w: d.w, h: d.h, draw: d.draw };
    if (d) return { name, w: FALLBACK_CELL[0], h: 40, error: "meta.demo needs { w, h, draw(g, t) }" };
    // No guessed call: kit signatures differ, and a wrong guess can loop forever.
    const what = resolveFn(mods, name) ? "no demo" : "not a kit function, no demo";
    return { name, w: FALLBACK_CELL[0], h: 30, note: `${what}: add meta.demo { w, h, draw(g, t) }` };
  });
}

/**
 * kit.catalog from toolkits/pixel-space/kit/index.js. If index.js fails to import (a kit
 * module is broken mid-edit), import every module on its own instead, so the
 * broken one becomes an error cell and the rest still render.
 */
export async function loadCatalog(kitDir = KIT_DIR) {
  try {
    const kit = await import(pathToFileURL(path.join(kitDir, "index.js")).href);
    return { cells: catalogCells(kit.catalog, kit), kit };
  } catch (e) {
    const cells = [{ name: "kit/index.js", w: 240, h: 40, error: e.message }];
    const mods = {};
    const files = fs.readdirSync(kitDir).filter((f) => f.endsWith(".js") && f !== "index.js" && f !== "palettes.js").sort();
    for (const f of files) {
      const id = f.replace(/\.js$/, "");
      try {
        mods[id] = await import(pathToFileURL(path.join(kitDir, f)).href);
        cells.push(...catalogCells(mods[id].meta || [], mods));
      } catch (err) {
        cells.push({ name: `kit/${f}`, w: 240, h: 40, error: err.message });
      }
    }
    return { cells, kit: mods };
  }
}

/** Cells from a --spec module (default export or `cells`; may be a function of { kit }). */
export async function loadSpec(file, kit) {
  const mod = await import(pathToFileURL(path.resolve(file)).href);
  let cells = mod.default ?? mod.cells;
  if (typeof cells === "function") cells = await cells({ kit });
  if (!Array.isArray(cells)) throw new Error(`kitsheet: ${file} must export an array of { name, w, h, draw(g, t) } (default or \`cells\`)`);
  return { cells: cells.map((c, i) => ({ ...c, name: String(c?.name ?? `cell ${i + 1}`) })), palette: mod.palette || null };
}

/** Word-wrap `str` to `maxW` px in `font`; at most `maxLines` lines (the last ends in "..."). */
export function wrap(str, maxW, maxLines, font = "silkscreen") {
  const words = String(str).replace(/\s+/g, " ").trim().split(" ");
  const lines = [];
  let cur = "";
  for (let w of words) {
    while (textW(w, font) > maxW && w.length > 1) {
      // Hard-break a word that is wider than the cell.
      let n = w.length - 1;
      while (n > 1 && textW(w.slice(0, n), font) > maxW) n--;
      if (cur) lines.push(cur);
      lines.push(w.slice(0, n));
      cur = "";
      w = w.slice(n);
    }
    const next = cur ? `${cur} ${w}` : w;
    if (textW(next, font) <= maxW) cur = next;
    else {
      lines.push(cur);
      cur = w;
    }
  }
  if (cur) lines.push(cur);
  if (lines.length > maxLines) {
    const kept = lines.slice(0, maxLines);
    let last = kept[maxLines - 1];
    while (last && textW(`${last}...`, font) > maxW) last = last.slice(0, -1);
    kept[maxLines - 1] = `${last}...`;
    return kept;
  }
  return lines;
}

function validSize(c) {
  const ok = (v) => Number.isInteger(v) && v > 0 && v <= MAX_CELL;
  return ok(c.w) && ok(c.h);
}

function messageCell(w, h, msg, fill, ink) {
  const fb = new Framebuffer(w, h);
  const g = new Surface(fb, CHROME);
  g.rect(0, 0, w, h, fill);
  const lines = wrap(msg, w - 6, Math.max(1, Math.floor((h - 4) / 9)));
  lines.forEach((l, i) => g.text(l, 3, 3 + i * 9, { font: "silkscreen", color: ink }));
  return fb;
}

/**
 * Draw one cell at time t: { fb, error }. The asset draws on a transparent
 * buffer with `palette`; anything it throws becomes a red error cell.
 */
export function renderCell(cell, palette, t) {
  if (cell.error) {
    const w = validSize(cell) ? cell.w : FALLBACK_CELL[0];
    const h = validSize(cell) ? Math.max(cell.h, 30) : 40;
    return { fb: messageCell(w, h, cell.error, "err", "errInk"), error: cell.error };
  }
  if (cell.note) return { fb: messageCell(cell.w, cell.h, cell.note, "note", "dim"), error: null };
  if (!validSize(cell)) {
    const msg = `bad cell size ${cell.w}x${cell.h} (integers 1-${MAX_CELL})`;
    return { fb: messageCell(FALLBACK_CELL[0], 40, msg, "err", "errInk"), error: msg };
  }
  if (typeof cell.draw !== "function") {
    const msg = "cell has no draw(g, t)";
    return { fb: messageCell(Math.max(cell.w, 120), Math.max(cell.h, 30), msg, "err", "errInk"), error: msg };
  }
  const fb = new Framebuffer(cell.w, cell.h);
  try {
    cell.draw(new Surface(fb, palette), t);
    return { fb, error: null };
  } catch (e) {
    const msg = (e && e.message) || String(e);
    return { fb: messageCell(Math.max(cell.w, 120), Math.max(cell.h, 40), msg, "err", "errInk"), error: msg };
  }
}

/**
 * Lay out and draw the sheet at logical resolution. cells: [{ name, w, h,
 * draw }], one rendered per time in `ts`. Returns { fb, errors: [{ name, t,
 * message }], count }.
 */
export function composeSheet(cells, { palette, ts = [0], title = "kit" } = {}) {
  if (!palette) throw new Error("kitsheet: composeSheet needs a palette");
  const items = [];
  for (const c of cells) {
    for (const t of c.once ? ts.slice(0, 1) : ts) {
      const r = renderCell(c, palette, t);
      const label = ts.length > 1 && !c.once ? `${c.name}  t=${t}` : c.name;
      items.push({ ...r, name: c.name, t, label, labelW: textW(label), once: !!c.once });
    }
  }
  // Shelf packing: each slot is the cell plus its label strip, rows wrap at sheet width.
  const slotW = (it) => Math.max(it.fb.w + 2, it.labelW);
  const sheetW = Math.max(MIN_SHEET_W, ...items.map((it) => slotW(it) + 2 * MARGIN));
  const placed = [];
  let x = MARGIN;
  let y = MARGIN + HEADER_H;
  let rowH = 0;
  for (const it of items) {
    const sw = slotW(it);
    const sh = LABEL_H + it.fb.h + 2;
    if (x > MARGIN && x + sw > sheetW - MARGIN) {
      x = MARGIN;
      y += rowH + GAP;
      rowH = 0;
    }
    placed.push({ it, x, y });
    x += sw + GAP;
    rowH = Math.max(rowH, sh);
  }
  const sheetH = y + rowH + MARGIN;
  const fb = new Framebuffer(sheetW, sheetH);
  const g = new Surface(fb, CHROME);
  g.rect(0, 0, sheetW, sheetH, "bg");
  const errors = items.filter((it) => it.error).map((it) => ({ name: it.name, t: it.t, message: it.error, once: !!it.once }));
  const head = `${title}  ·  palette ${palette.name}  ·  t=${ts.join(",")}  ·  ${items.length} cells${errors.length ? `  ·  ${errors.length} errors` : ""}`;
  g.text(head, MARGIN, MARGIN, { font: "silkscreen", color: errors.length ? "errInk" : "dim" });
  for (const { it, x: px, y: py } of placed) {
    g.text(it.label, px, py, { font: "silkscreen", color: it.error ? "errInk" : "label" });
    const cx = px + 1;
    const cy = py + LABEL_H + 1;
    g.frame(cx - 1, cy - 1, it.fb.w + 2, it.fb.h + 2, it.error ? "errInk" : "frame");
    // Checkerboard (4 px squares) under the cell shows transparent pixels.
    for (let yy = 0; yy < it.fb.h; yy += 4)
      for (let xx = 0; xx < it.fb.w; xx += 4) g.rect(cx + xx, cy + yy, Math.min(4, it.fb.w - xx), Math.min(4, it.fb.h - yy), ((xx + yy) / 4) % 2 ? "chkB" : "chkA");
    fb.blit(it.fb, cx, cy);
  }
  return { fb, errors, count: items.length };
}

/** sha256 of a framebuffer's RGBA bytes (tests and logs). */
export function fbHash(fb) {
  return createHash("sha256").update(fb.bytes()).digest("hex");
}

function defaultOut(A) {
  let name = "catalog";
  if (typeof A.spec === "string") name = path.basename(A.spec).replace(/\.(m?js)$/, "").replace(/\.sheet$/, "");
  else if (typeof A.only === "string") name = `only-${A.only.replace(/[^A-Za-z0-9._-]+/g, "_")}`.slice(0, 80);
  return path.join(ROOT, "toolkits", "pixel-space", "tools", "out", "kit", `${name}.png`);
}

export async function main(argv = process.argv.slice(2)) {
  const A = args(argv);
  if (A.help || A.h || A._.length) {
    console.log(USAGE);
    return A._.length ? 2 : 0;
  }
  const scale = A.scale == null ? 2 : Number(A.scale);
  if (!Number.isInteger(scale) || scale < 1 || scale > 16) throw new Error(`kitsheet: --scale must be an integer 1-16`);
  const ts = parseTimes(A.t);

  let cells;
  let kit = null;
  let specPalette = null;
  let title;
  if (typeof A.spec === "string") {
    try {
      kit = await import(pathToFileURL(path.join(KIT_DIR, "index.js")).href);
    } catch {
      kit = null; // the spec may not need the kit; its own imports will say what broke
    }
    try {
      const s = await loadSpec(A.spec, kit);
      cells = s.cells;
      specPalette = s.palette;
    } catch (e) {
      cells = [{ name: path.basename(A.spec), w: 320, h: 60, error: e.message }];
    }
    title = `spec ${path.basename(A.spec)}`;
  } else {
    ({ cells } = await loadCatalog());
    title = "kit.catalog";
  }
  cells = filterOnly(cells, A.only);
  const palette = (await loadPalette(A.palette)) || specPalette || (await loadPalette("nightCity"));

  const { fb, errors, count } = composeSheet(cells, { palette, ts, title });
  const out = path.resolve(typeof A.out === "string" ? A.out : defaultOut(A));
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, encodePNG(fb.w * scale, fb.h * scale, upscale(fb.w, fb.h, fb.bytes(), scale)));
  console.log(`kitsheet: ${count} cells (${cells.length} assets x ${ts.length} t), palette ${palette.name} -> ${path.relative(process.cwd(), out)} ${fb.w * scale}x${fb.h * scale} (x${scale})`);
  for (const e of errors) console.error(`  ERROR ${e.name}${ts.length > 1 && !e.once ? ` t=${e.t}` : ""}: ${e.message}`);
  return errors.length ? 1 : 0;
}

if (process.argv[1] && (await import("node:fs")).realpathSync(path.resolve(process.argv[1])) === fileURLToPath(import.meta.url)) {
  main().then(
    (code) => process.exit(code),
    (e) => {
      console.error(e.message);
      process.exit(1);
    },
  );
}
