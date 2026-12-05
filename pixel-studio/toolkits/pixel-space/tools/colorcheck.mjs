// Colour check for Gate 3 and QA: is every shot as vivid as the film promises?
//
//   node toolkits/pixel-space/tools/colorcheck.mjs <film-dir>             # report + sheet; exit 1 if any shot is flagged
//   node toolkits/pixel-space/tools/colorcheck.mjs <film-dir> --warn      # same, but always exit 0
//   options: --every 2 (extra sample every N s inside a shot), --cols 4,
//            --sheet-scale 1, --out <dir> (default <film>/out/colorcheck),
//            --timing draft|<file> (estimated-timing preview -> <film>/out/draft/colorcheck),
//            --config <file> (overrides file, default <film>/colorcheck.json)
//
// A shot is a beat span (audio/timing.json) intersected with a sequence. Each
// shot is sampled at its start, middle and last frame plus every --every
// seconds, rendered headless at logical resolution, and measured from the
// pooled colour histogram: mean HSV saturation, mean brightness (V) and
// relative luminance, near-grey share, accent-role share, Hasler-Süsstrunk
// colourfulness M, hue spread, dominant hue and warmth.
//
// Writes out/colorcheck/report.md (per-shot table, film-wide averages, a
// per-act summary for the colour script), report.json and sheet.png (one
// frame per shot, a flag bar, the shot's colour strip and the numbers).
//
// Per-film overrides (optional) in <film>/colorcheck.json:
//   { "night": ["b12", "s04-harbour"],          // beat, sequence or shot ids: DARK is expected
//     "exempt": ["b1"],                          // deliberate (a black title card): flags shown, exit 0
//     "thresholds": { "dullColourfulness": 25 }, // any key of THRESHOLDS
//     "accentKeys": ["Y", "O", "C", "R", "G", "L"] }

import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

// ---------------------------------------------------------------------------
// Thresholds. Every one is a named constant with its reason; a film may
// override any of them in colorcheck.json.

export const THRESHOLDS = {
  // Hasler & Süsstrunk (2003) rate M ~15 "slightly", ~33 "moderately", ~45
  // "averagely" colourful. A vibrant pixel film should never sit in the
  // slightly-colourful band, so anything under the midpoint of slightly and
  // moderately (24) reads as dull.
  dullColourfulness: 24,
  // Near-grey pixels (saturation < greySaturation, or nearly black) carry no
  // hue. When they cover more than 55% of a shot, the frame reads as grey
  // even if a small accent is vivid.
  greyShareMax: 0.55,
  // HSV saturation under 0.15 is perceived as grey (white, metal, concrete).
  greySaturation: 0.15,
  // Pixels whose brightest channel is under 20/255 have no visible hue at
  // video levels, so they count as grey whatever their HSV saturation says.
  greyFloor: 20,
  // Mean relative luminance (WCAG, 0-1). A typical daylight frame averages
  // about 0.2; 0.05 (about L* 27) is a quarter of that, where a frame turns
  // to mud on a phone at default brightness. Shots marked night in
  // colorcheck.json are exempt.
  darkLuma: 0.05,
  // A sampled frame with fewer distinct colours than this is a blank frame
  // (a layer failed to draw: flat sky only, empty canvas).
  flatColours: 4,
  // Beat pieces shorter than this (s) are a sequence boundary grazing a beat,
  // not a shot; they are dropped when the beat has a longer piece.
  minShotSeconds: 0.5,
};

// Palette keys of the semantic accent roles (pixel-art-bible.md): accent,
// data 1, data 2, alarm, fix and fix highlight.
export const ACCENT_KEYS = ["Y", "O", "C", "R", "G", "L"];

// ---------------------------------------------------------------------------
// Pure metrics.

/** Colour histogram of RGBA bytes: Map(rgb packed as 0xBBGGRR -> pixel count). Alpha is ignored (transparent = black on video). */
export function histogram(rgba, hist = new Map()) {
  const px =
    rgba.byteOffset % 4 === 0 ? new Uint32Array(rgba.buffer, rgba.byteOffset, rgba.byteLength >> 2) : new Uint32Array(Uint8Array.from(rgba).buffer);
  for (let i = 0; i < px.length; i++) {
    const c = px[i] >>> 24 ? px[i] & 0xffffff : 0;
    hist.set(c, (hist.get(c) || 0) + 1);
  }
  return hist;
}

/** Add histogram b into a (returns a). */
export function mergeHistogram(a, b) {
  for (const [c, n] of b) a.set(c, (a.get(c) || 0) + n);
  return a;
}

const lin = (v) => {
  const s = v / 255;
  return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
};

/** Per-colour properties of an rgb packed as 0xBBGGRR. */
export function colourInfo(c, { greySaturation = THRESHOLDS.greySaturation, greyFloor = THRESHOLDS.greyFloor } = {}) {
  const r = c & 255;
  const g = (c >>> 8) & 255;
  const b = (c >>> 16) & 255;
  const mx = Math.max(r, g, b);
  const mn = Math.min(r, g, b);
  const d = mx - mn;
  let hue = 0;
  if (d) {
    if (mx === r) hue = ((g - b) / d + 6) % 6;
    else if (mx === g) hue = (b - r) / d + 2;
    else hue = (r - g) / d + 4;
    hue *= 60;
  }
  const sat = mx ? d / mx : 0;
  return {
    r,
    g,
    b,
    hue,
    sat,
    val: mx / 255,
    chroma: d / 255,
    luma: 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b),
    grey: sat < greySaturation || mx < greyFloor,
  };
}

const HUE_NAMES = [
  [15, "red"],
  [40, "orange"],
  [65, "yellow"],
  [150, "green"],
  [190, "cyan"],
  [255, "blue"],
  [285, "violet"],
  [330, "magenta"],
  [360, "red"],
];
export const hueName = (h) => (h == null ? "none" : HUE_NAMES.find(([lim]) => h < lim)[1]);

/**
 * Metrics of a colour histogram (one frame, or the pooled frames of a shot).
 * accent: Set of rgb (0xBBGGRR) values in the palette's accent roles.
 */
export function histogramStats(hist, { accent = new Set(), thresholds = THRESHOLDS } = {}) {
  let n = 0;
  let sat = 0;
  let val = 0;
  let luma = 0;
  let grey = 0;
  let acc = 0;
  let srg = 0;
  let syb = 0;
  let hx = 0;
  let hy = 0;
  let hw = 0;
  let warm = 0;
  let cool = 0;
  const infos = [];
  for (const [c, k] of hist) {
    const ci = colourInfo(c, thresholds);
    infos.push([ci, k]);
    n += k;
    sat += ci.sat * k;
    val += ci.val * k;
    luma += ci.luma * k;
    if (ci.grey) grey += k;
    if (accent.has(c)) acc += k;
    srg += (ci.r - ci.g) * k;
    syb += (0.5 * (ci.r + ci.g) - ci.b) * k;
    if (!ci.grey) {
      // Hue statistics weight each pixel by its chroma, so a faint tint
      // counts less than a pure colour.
      const w = ci.chroma * k;
      const a = (ci.hue * Math.PI) / 180;
      hx += Math.cos(a) * w;
      hy += Math.sin(a) * w;
      hw += w;
      if (ci.hue >= 330 || ci.hue < 90) warm += w;
      else if (ci.hue >= 150 && ci.hue < 270) cool += w;
    }
  }
  if (!n) throw new Error("histogramStats: empty histogram");
  const mrg = srg / n;
  const myb = syb / n;
  let vrg = 0;
  let vyb = 0;
  for (const [ci, k] of infos) {
    vrg += (ci.r - ci.g - mrg) ** 2 * k;
    vyb += (0.5 * (ci.r + ci.g) - ci.b - myb) ** 2 * k;
  }
  const colourfulness = Math.sqrt(vrg / n + vyb / n) + 0.3 * Math.sqrt(mrg * mrg + myb * myb);
  const R = hw ? Math.hypot(hx, hy) / hw : 1;
  const dominantHue = hw ? ((Math.atan2(hy, hx) * 180) / Math.PI + 360) % 360 : null;
  const top = [...hist]
    .sort((a, b) => b[1] - a[1] || a[0] - b[0])
    .slice(0, 8)
    .map(([c, k]) => ({ rgb: c, share: k / n }));
  return {
    pixels: n,
    colours: hist.size,
    saturation: sat / n,
    brightness: val / n,
    luminance: luma / n,
    greyShare: grey / n,
    accentShare: acc / n,
    colourfulness,
    // 1 - mean resultant length of the chroma-weighted hue circle: 0 = one
    // hue, towards 1 = hues spread round the wheel.
    hueSpread: 1 - R,
    dominantHue,
    // (warm - cool) / chromatic weight: +1 all reds/oranges/yellows, -1 all
    // cyans/blues.
    warmth: hw ? (warm - cool) / hw : 0,
    top,
  };
}

/** Stats of one RGBA frame. */
export const frameStats = (rgba, opts) => histogramStats(histogram(rgba), opts);

/**
 * Flags for a shot's stats. minColours is the fewest distinct colours in any
 * sampled frame; night exempts the shot from DARK.
 */
export function flagShot(stats, { thresholds = THRESHOLDS, night = false, minColours = stats.colours } = {}) {
  const T = { ...THRESHOLDS, ...thresholds };
  const flags = [];
  if (minColours < T.flatColours) flags.push("FLAT");
  if (stats.colourfulness < T.dullColourfulness || stats.greyShare > T.greyShareMax) flags.push("DULL");
  if (!night && stats.luminance < T.darkLuma) flags.push("DARK");
  return flags;
}

// ---------------------------------------------------------------------------
// Pure timeline helpers.

/**
 * Shots: each beat span intersected with each sequence. beats {id: t},
 * sequences [{id, start, end}]. Time before the first beat belongs to it;
 * with no beats, each sequence is one shot.
 */
export function shotsFor({ beats, sequences, duration, fps, minShotSeconds = THRESHOLDS.minShotSeconds }) {
  const bs = Object.entries(beats || {})
    .filter(([, t]) => t < duration)
    .sort((a, b) => a[1] - b[1] || a[0].localeCompare(b[0], "en", { numeric: true }));
  const spans = bs.length
    ? bs.map(([id, t], i) => ({ beat: id, t0: i === 0 ? 0 : t, t1: i + 1 < bs.length ? bs[i + 1][1] : duration }))
    : [{ beat: "", t0: 0, t1: duration }];
  const shots = [];
  for (const sp of spans) {
    const pieces = [];
    for (const s of sequences) {
      const t0 = Math.max(sp.t0, s.start);
      const t1 = Math.min(sp.t1, s.end, duration);
      const f0 = Math.max(0, Math.ceil(t0 * fps - 1e-6));
      const f1 = Math.max(0, Math.ceil(t1 * fps - 1e-6));
      if (f1 > f0) pieces.push({ beat: sp.beat, seq: s.id, t0, t1, f0, f1 });
    }
    const keep = pieces.length > 1 && pieces.some((p) => p.t1 - p.t0 >= minShotSeconds) ? pieces.filter((p) => p.t1 - p.t0 >= minShotSeconds) : pieces;
    const multi = keep.length > 1 || !sp.beat;
    for (const p of keep) shots.push({ ...p, id: sp.beat ? (multi ? `${sp.beat}/${p.seq}` : sp.beat) : p.seq });
  }
  return shots;
}

/** Frames to sample in [f0, f1): start, middle, last, plus every `every` s. */
export function sampleFrames(f0, f1, fps, every = 2) {
  const out = new Set([f0, Math.floor((f0 + f1 - 1) / 2), f1 - 1]);
  const step = Math.max(1, Math.round(every * fps));
  for (let f = f0 + step; f < f1 - 1; f += step) out.add(f);
  return [...out].sort((a, b) => a - b);
}

/** Acts from timing.json as [{id, title, t}] sorted by start; one "all" act when absent. */
export function actsFrom(timing) {
  const acts = Object.entries(timing.acts || {}).map(([id, a]) => ({
    id,
    title: a.title || id,
    t: typeof a.t === "number" ? a.t : (timing.beats || {})[a.beat ?? a.at] ?? 0,
  }));
  if (!acts.length) return [{ id: "all", title: "whole film", t: 0 }];
  acts.sort((a, b) => a.t - b.t);
  acts[0].t = Math.min(acts[0].t, 0);
  return acts;
}

/** Duration-weighted mean of numeric fields over shots ({dur, stats}). */
export function weightedMeans(shots, fields) {
  const tot = shots.reduce((s, x) => s + x.dur, 0) || 1;
  const out = {};
  for (const k of fields) out[k] = shots.reduce((s, x) => s + x.stats[k] * x.dur, 0) / tot;
  // Circular mean for hue, weighted by duration and by how chromatic the shot is.
  let hx = 0;
  let hy = 0;
  for (const x of shots) {
    if (x.stats.dominantHue == null) continue;
    const w = x.dur * x.stats.saturation;
    hx += Math.cos((x.stats.dominantHue * Math.PI) / 180) * w;
    hy += Math.sin((x.stats.dominantHue * Math.PI) / 180) * w;
  }
  out.dominantHue = hx || hy ? ((Math.atan2(hy, hx) * 180) / Math.PI + 360) % 360 : null;
  return out;
}

/** Validate and merge <film>/colorcheck.json. */
export function parseOverrides(json) {
  const o = json || {};
  if (typeof o !== "object" || Array.isArray(o)) throw new Error("colorcheck.json: must be an object");
  for (const k of Object.keys(o)) if (!["night", "exempt", "thresholds", "accentKeys", "note"].includes(k)) throw new Error(`colorcheck.json: unknown key "${k}"`);
  for (const k of ["night", "exempt", "accentKeys"])
    if (o[k] != null && !(Array.isArray(o[k]) && o[k].every((x) => typeof x === "string"))) throw new Error(`colorcheck.json: "${k}" must be an array of strings`);
  if (o.thresholds != null && (typeof o.thresholds !== "object" || Array.isArray(o.thresholds))) throw new Error('colorcheck.json: "thresholds" must be an object');
  for (const k of Object.keys(o.thresholds || {})) {
    if (!(k in THRESHOLDS)) throw new Error(`colorcheck.json: unknown threshold "${k}" (known: ${Object.keys(THRESHOLDS).join(", ")})`);
    if (typeof o.thresholds[k] !== "number") throw new Error(`colorcheck.json: threshold "${k}" must be a number`);
  }
  return {
    night: new Set(o.night || []),
    exempt: new Set(o.exempt || []),
    thresholds: { ...THRESHOLDS, ...(o.thresholds || {}) },
    accentKeys: o.accentKeys || ACCENT_KEYS,
  };
}

/** Does a shot match an id list (shot, beat or sequence ids)? Used for night and exempt. */
export const isNight = (shot, night) => night.has(shot.id) || night.has(shot.beat) || night.has(shot.seq);

/** Shots that count against the exit code: flagged and not exempt. */
export const failing = (shots) => shots.filter((s) => s.flags.length && !s.exempt);

// ---------------------------------------------------------------------------
// Report.

const f2 = (v) => v.toFixed(2);
const pct = (v) => `${Math.round(v * 100)}%`;
const sgn = (v) => (v >= 0 ? "+" : "") + v.toFixed(2);
const hueStr = (h) => (h == null ? "-" : `${Math.round(h)}° ${hueName(h)}`);

/** Flags column / sheet label of a shot. */
export const statusOf = (s) => (s.flags.length ? s.flags.join(" ") + (s.exempt ? " (exempt)" : "") : s.night ? "night" : "ok");

export function reportMarkdown({ slug, title, timing, shots, acts, overrides, film }) {
  const T = overrides.thresholds;
  const flagged = failing(shots);
  const fields = ["colourfulness", "saturation", "brightness", "luminance", "greyShare", "accentShare", "hueSpread", "warmth"];
  const L = [];
  L.push(`# Colour check: ${title} (${slug})`, "");
  L.push(
    `${shots.length} shots, ${shots.reduce((s, x) => s + x.frames.length, 0)} sampled frames at ${film.W}x${film.H}. ` +
      (flagged.length ? `**${flagged.length} flagged:** ${flagged.map((s) => `${s.id} (${s.flags.join(", ")})`).join(", ")}.` : "**No shot flagged.**"),
  );
  if (timing.synthetic) L.push("", "Timing is synthetic: shots follow placeholder beats.");
  L.push("");
  L.push(
    `Flags: **DULL** colourfulness M < ${T.dullColourfulness} or grey share > ${pct(T.greyShareMax)}; ` +
      `**DARK** mean luminance < ${T.darkLuma} (not for night shots); **FLAT** a sampled frame with < ${T.flatColours} colours. ` +
      `Grey = HSV saturation < ${T.greySaturation} or brightest channel < ${T.greyFloor}. Accent = palette keys ${overrides.accentKeys.join(" ")}.`,
  );
  if (overrides.night.size) L.push("", `Night (DARK exempt): ${[...overrides.night].join(", ")}.`);
  if (overrides.exempt.size) L.push("", `Exempt (flags shown, not failing): ${[...overrides.exempt].join(", ")}.`);
  L.push("", "M is Hasler-Süsstrunk colourfulness: ~15 slightly, ~33 moderately, ~45 averagely, ~59 quite, ~82 highly colourful.", "");

  L.push("## Film", "");
  const all = weightedMeans(shots, fields);
  L.push("| M | sat | V | luma | grey | accent | hue spread | hue | warmth |", "|---|---|---|---|---|---|---|---|---|");
  L.push(
    `| ${all.colourfulness.toFixed(1)} | ${f2(all.saturation)} | ${f2(all.brightness)} | ${all.luminance.toFixed(3)} | ${pct(all.greyShare)} | ${pct(all.accentShare)} | ${f2(all.hueSpread)} | ${hueStr(all.dominantHue)} | ${sgn(all.warmth)} |`,
  );
  L.push("", "Duration-weighted means over all shots.", "");

  L.push("## Acts (colour script)", "");
  L.push("| act | title | time | shots | M | sat | luma | grey | hue | warmth | flagged |", "|---|---|---|---|---|---|---|---|---|---|---|");
  for (const a of acts) {
    const ss = shots.filter((s) => s.act === a.id);
    if (!ss.length) continue;
    const m = weightedMeans(ss, fields);
    const t0 = Math.min(...ss.map((s) => s.t0));
    const t1 = Math.max(...ss.map((s) => s.t1));
    L.push(
      `| ${a.id} | ${a.title} | ${t0.toFixed(1)}-${t1.toFixed(1)}s | ${ss.length} | ${m.colourfulness.toFixed(1)} | ${f2(m.saturation)} | ${m.luminance.toFixed(3)} | ${pct(m.greyShare)} | ${hueStr(m.dominantHue)} | ${sgn(m.warmth)} | ${failing(ss).length} |`,
    );
  }
  L.push("", "Compare each act's hue and warmth with the colour script in world.md: acts should be distinguishable here.", "");

  L.push("## Shots", "");
  L.push(
    "| shot | sequence | time | frames | M | sat | V | luma | grey | accent | hue spread | hue | warmth | min colours | flags |",
    "|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|",
  );
  for (const s of shots) {
    const st = s.stats;
    L.push(
      `| ${s.id} | ${s.seq} | ${s.t0.toFixed(2)}-${s.t1.toFixed(2)}s | ${s.frames.join(" ")} | ${st.colourfulness.toFixed(1)} | ${f2(st.saturation)} | ${f2(st.brightness)} | ${st.luminance.toFixed(3)} | ${pct(st.greyShare)} | ${pct(st.accentShare)} | ${f2(st.hueSpread)} | ${hueStr(st.dominantHue)} | ${sgn(st.warmth)} | ${s.minColours} | ${statusOf(s)} |`,
    );
  }
  L.push("");
  return L.join("\n");
}

// ---------------------------------------------------------------------------
// CLI.

const FLAG_COLOURS = { OK: "G", FLAT: "Y", DULL: "R", DARK: "C", NIGHT: "v" };

async function main() {
  const { loadFilm, args } = await import("../render/load.mjs");
  const { writePNG } = await import("../render/png.mjs");
  const { Framebuffer } = await import("../runtime/framebuffer.js");
  const { Surface } = await import("../runtime/surface.js");
  const { definePalette } = await import("../runtime/palette.js");
  await import("../kit/fonts/index.js");

  const A = args();
  const dir = A._[0];
  if (!dir) {
    console.error("usage: node toolkits/pixel-space/tools/colorcheck.mjs <film-dir> [--warn] [--every 2] [--cols 4] [--sheet-scale 1] [--out dir] [--config file]");
    process.exit(2);
  }
  const { timingBanner, draftOut } = await import("../render/draft-timing.mjs");
  const { film, slug, def, dir: abs, timingSel } = await loadFilm(dir, { timing: A.timing });
  const banner = timingBanner(timingSel);
  if (banner) console.log(banner);
  const ovFile = path.resolve(A.config || path.join(abs, "colorcheck.json"));
  if (A.config && !fs.existsSync(ovFile)) throw new Error(`no such config ${ovFile}`);
  let ovJson = null;
  if (fs.existsSync(ovFile)) {
    try {
      ovJson = JSON.parse(fs.readFileSync(ovFile, "utf8"));
    } catch (e) {
      throw new Error(`${ovFile}: ${e.message}`);
    }
  }
  const overrides = parseOverrides(ovJson);
  const T = overrides.thresholds;
  const accent = new Set();
  for (const k of overrides.accentKeys) {
    try {
      accent.add(def.palette.get(k) & 0xffffff);
    } catch {
      // A palette without this role simply has no pixels in it.
    }
  }
  const outDir = path.resolve(A.out || (banner ? draftOut(abs, "colorcheck") : path.join(abs, "out", "colorcheck")));
  const num = (k, d, min) => {
    const v = A[k] == null ? d : Number(A[k]);
    if (!Number.isFinite(v) || v < min) throw new Error(`--${k} must be a number >= ${min} (got ${A[k]})`);
    return v;
  };
  const every = num("every", 2, 0.1);
  const colsArg = Math.floor(num("cols", 4, 1));
  const sheetScale = Math.floor(num("sheet-scale", 1, 1));
  const { fps } = film;

  const shots = shotsFor({ beats: film.timing.beats, sequences: film.sequences, duration: film.duration, fps, minShotSeconds: T.minShotSeconds });
  const acts = actsFrom(film.timing.json);
  const fb = new Framebuffer(film.W, film.H);
  for (const s of shots) {
    s.dur = s.t1 - s.t0;
    s.frames = sampleFrames(s.f0, s.f1, fps, every);
    s.act = acts.filter((a) => a.t <= s.t0 + 1e-6).pop()?.id ?? acts[0].id;
    s.night = isNight(s, overrides.night);
    s.exempt = isNight(s, overrides.exempt);
    const pooled = new Map();
    s.minColours = Infinity;
    const rep = s.frames[Math.floor(s.frames.length / 2)];
    for (const f of s.frames) {
      film.renderFrame(fb, f);
      const h = histogram(fb.bytes());
      s.minColours = Math.min(s.minColours, h.size);
      mergeHistogram(pooled, h);
      if (f === rep) {
        s.fb = new Framebuffer(film.W, film.H);
        s.fb.copyFrom(fb);
        s.rep = f;
      }
    }
    s.stats = histogramStats(pooled, { accent, thresholds: T });
    s.flags = flagShot(s.stats, { thresholds: T, night: s.night, minColours: s.minColours });
  }

  // Ids in colorcheck.json that match no shot are most likely typos.
  for (const k of ["night", "exempt"])
    for (const id of overrides[k]) if (!shots.some((s) => isNight(s, new Set([id])))) console.warn(`colorcheck.json: ${k} id "${id}" matches no shot, beat or sequence`);

  // Report.
  fs.mkdirSync(outDir, { recursive: true });
  const md = reportMarkdown({ slug, title: film.title, timing: film.timing, shots, acts, overrides, film });
  fs.writeFileSync(path.join(outDir, "report.md"), md);
  const json = shots.map(({ fb: _fb, stats, ...s }) => ({ ...s, stats: { ...stats, top: stats.top.map((c) => ({ hex: hexOf(c.rgb), share: +c.share.toFixed(4) })) } }));
  fs.writeFileSync(path.join(outDir, "report.json"), JSON.stringify({ slug, thresholds: T, night: [...overrides.night], shots: json }, null, 2) + "\n");

  // Contact sheet: frame, 3 px flag bar, 4 px colour strip, two text lines,
  // on a neutral grey surround (colours are judged against grey, not ink).
  const cols = Math.max(1, Math.min(colsArg, shots.length));
  const gap = 4;
  const head = 18;
  const cellH = film.H + 3 + 1 + 4 + 2 + 24;
  const rowsN = Math.ceil(shots.length / cols);
  const sheet = new Framebuffer(cols * (film.W + gap) + gap, head + rowsN * (cellH + gap) + gap);
  const pal = definePalette({ K: "#1c1c1e", e: "#4a4a4e", w: "#b9bccb", W: "#f4f1e8", m: "#6b6f88", G: "#2bb58f", Y: "#ffd447", R: "#ff5a5f", C: "#4fd6e8", v: "#3d4688" }, "colorcheck");
  const g = new Surface(sheet, pal);
  g.rect(0, 0, sheet.w, sheet.h, "K");
  const nFlag = failing(shots).length;
  let hx = gap + 2;
  hx += g.text(`${slug}: colour check, ${shots.length} shots, ${nFlag} flagged`, hx, 3, { font: "pixelify", color: "W" }).w + 16;
  for (const [name, key] of Object.entries(FLAG_COLOURS)) {
    g.rect(hx, 7, 8, 3, key);
    hx += 11 + g.text(name.toLowerCase(), hx + 11, 3, { font: "pixelify", color: "w" }).w + 10;
  }
  shots.forEach((s, i) => {
    const x = gap + (i % cols) * (film.W + gap);
    const y = head + gap + Math.floor(i / cols) * (cellH + gap);
    sheet.blit(s.fb, x, y);
    // Flag bar, split between flags.
    const keys = s.flags.length ? s.flags.map((f) => FLAG_COLOURS[f]) : [s.night ? FLAG_COLOURS.NIGHT : FLAG_COLOURS.OK];
    keys.forEach((k, j) => {
      const x0 = x + Math.round((j * film.W) / keys.length);
      g.rect(x0, y + film.H, x + Math.round(((j + 1) * film.W) / keys.length) - x0, 3, k);
    });
    // Colour strip: the shot's most used colours, width by share, framed so
    // dark colours stay readable against the surround.
    g.rect(x - 1, y + film.H + 3, film.W + 2, 6, "e");
    let cx = x;
    const tot = s.stats.top.reduce((a, c) => a + c.share, 0);
    s.stats.top.forEach((c, j) => {
      const nx = j === s.stats.top.length - 1 ? x + film.W : cx + Math.round((c.share / tot) * film.W);
      g.rect(cx, y + film.H + 4, nx - cx, 4, (c.rgb | 0xff000000) >>> 0);
      cx = nx;
    });
    const ty = y + film.H + 10;
    const st = s.stats;
    const right = statusOf(s);
    g.text(`${s.id}  ${s.seq}  ${s.t0.toFixed(1)}-${s.t1.toFixed(1)}s  f${s.rep}`, x + 2, ty, { font: "pixelify", color: "W" });
    g.text(right, x + film.W - 2, ty, { font: "pixelify", color: s.flags.length && !s.exempt ? FLAG_COLOURS[s.flags[0]] : s.night || s.exempt ? "w" : "G", align: "right" });
    g.text(
      `M ${st.colourfulness.toFixed(0)}  sat ${f2(st.saturation)}  V ${f2(st.brightness)}  lum ${st.luminance.toFixed(3)}  grey ${pct(st.greyShare)}  acc ${pct(st.accentShare)}  ${hueName(st.dominantHue)} ${sgn(st.warmth)}`,
      x + 2,
      ty + 12,
      { font: "pixelify", color: "w" },
    );
  });
  writePNG(path.join(outDir, "sheet.png"), sheet.w, sheet.h, sheet.bytes(), sheetScale);

  const rel = (p) => path.relative(process.cwd(), p);
  console.log(`${slug}: ${shots.length} shots, ${shots.reduce((a, s) => a + s.frames.length, 0)} frames sampled, ${nFlag} flagged -> ${rel(outDir)}/report.md, sheet.png`);
  for (const s of shots.filter((x) => x.flags.length)) {
    console.log(`  ${statusOf(s).padEnd(10)} ${s.id} (${s.seq}, ${s.t0.toFixed(1)}-${s.t1.toFixed(1)}s): M ${s.stats.colourfulness.toFixed(1)}, grey ${pct(s.stats.greyShare)}, lum ${s.stats.luminance.toFixed(3)}, min colours ${s.minColours}`);
  }
  if (nFlag && !A.warn) process.exit(1);
}

function hexOf(rgb) {
  return "#" + [rgb & 255, (rgb >>> 8) & 255, (rgb >>> 16) & 255].map((v) => v.toString(16).padStart(2, "0")).join("");
}

if (import.meta.url === pathToFileURL((await import("node:fs")).realpathSync(process.argv[1])).href)
  await main().catch((e) => {
    console.error(`colorcheck: ${e.message}`);
    process.exit(2);
  });
