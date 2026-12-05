#!/usr/bin/env node
// The feed test: see a thumbnail the way a stranger meets it, next to the videos it competes with.
//
//   node skills/thumbnail/scripts/feed.mjs <film>                      # every out/thumbnail*.png, title from youtube.json
//   node skills/thumbnail/scripts/feed.mjs <film> --query "bridge sway"   # who it competes with (default: the title)
//   options: --title "..."            the title shown under ours (default youtube.json titleChoice.chosen / titles[0])
//            --thumbs a.png,b.png     thumbnails to test (default <film>/out/thumbnail.png + thumbnail-*.png, not -small)
//            --channel "Name"         channel name under ours (default channels/<id>/channel.yaml title)
//            --duration "10:01"       the badge on ours (default youtube.json duration, the publish manifest's video, else 7:12)
//            --refresh                re-download the competitors (cached per query in <out>/cache/)
//            --offline                never touch the network: cache or grey placeholders
//            --out <dir>              default <film>/out/feed
//
// Writes to <out>/:
//   feed-competitors.png  the competition alone (run this before drawing; works with no thumbnail yet)
//   feed-<name>.png   a desktop Home grid at 320x180 per card, light theme on top and dark below,
//                     ours among real YouTube search results for the query, with titles and duration badges
//   sidebar.png       the Suggested column (168x94): every variant among competitors
//   mobile.png        the phone feed (full-width cards, 360 px), one column per variant
//   squint.png        each variant at 320x180, greyscale, blurred, 168x94 and 120x68: what survives
//   report.md         spec checks and glance metrics per variant, against the competitors' median
//
// Glance metrics are measured on the 320x180 downscale (area-averaged, the way a browser shrinks it):
//   luma      mean Rec.601 luma, 0-255 (brightness: dark thumbnails underperform; skills/thumbnail/SKILL.md)
//   contrast  luma standard deviation (value range: does the subject separate from the ground?)
//   colour    Hasler-Susstrunk colourfulness M (33 moderate, 45 quite, 59 high, 82 extreme)
//   busy      share of pixels on a strong luma edge (clutter proxy; small-size detail turns to noise)
//   centre    luma contrast of the centre third against the frame (is there one place to look?)
//   apart     colour distance (CIE76 deltaE of the mean Lab colour) to the nearest competitor
// They are flags for a human or agent to look at, not a score. Read the PNGs.
//
// Tooling, not film code: network and wall-clock are fine here (never during a render).

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import crypto from "node:crypto";

const here = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(here, "..", "..", "..");

// YouTube's custom-thumbnail spec (help answer 72431, read 2026-11-07): 16:9, at least 640 px wide,
// 3840x2160 recommended, JPG or PNG; 50 MB from desktop Studio but 2 MB from mobile, and the Data
// API limit (the Data API's thumbnails.set) is not documented, so we keep 2 MB and 1280x720 as the floor.
export const SPEC = { minW: 1280, minH: 720, maxBytes: 2 * 1000 * 1000, ratio: 16 / 9 };

// Surface sizes in CSS px (measured on youtube.com / the app, 2026; see SKILL.md "Where it is seen").
export const SURFACES = { grid: [320, 180], sidebar: [168, 94], mobile: [360, 203], tiny: [120, 68] };

// ---------------------------------------------------------------- search results

function* walk(o, key) {
  if (Array.isArray(o)) for (const v of o) yield* walk(v, key);
  else if (o && typeof o === "object") for (const [k, v] of Object.entries(o)) { if (k === key) yield v; yield* walk(v, key); }
}

const text = (t) => t?.simpleText ?? (t?.runs ?? []).map((r) => r.text).join("") ?? "";

/** ytInitialData from a YouTube page's HTML, or null. */
export function initialData(html) {
  const m = String(html).match(/var ytInitialData = (\{.*?\});<\/script>/s);
  if (!m) return null;
  try { return JSON.parse(m[1]); } catch { return null; }
}

/** Search-result videos from ytInitialData: { id, title, channel, views, age, duration }. Shorts and live are skipped. */
export function parseResults(data) {
  const out = [];
  const seen = new Set();
  for (const v of walk(data, "videoRenderer")) {
    const id = v.videoId;
    const duration = text(v.lengthText);
    if (!id || seen.has(id) || !duration) continue; // no length = live or upcoming
    seen.add(id);
    out.push({
      id,
      title: text(v.title),
      channel: text(v.ownerText) || text(v.longBylineText),
      views: (() => { const t = v.shortViewCountText ? text(v.shortViewCountText) : text(v.viewCountText); return /^[\d.,]+[KMB]?$/.test(t) ? `${t} views` : t; })(),
      age: text(v.publishedTimeText),
      duration,
    });
  }
  return out;
}

async function getText(url) {
  const r = await fetch(url, { headers: { "User-Agent": "Mozilla/5.0 (Macintosh) showtime-feed-test", "Accept-Language": "en-US,en" } });
  if (!r.ok) throw new Error(`${url}: HTTP ${r.status}`);
  return r.text();
}

async function getBytes(url) {
  const r = await fetch(url, { headers: { "User-Agent": "Mozilla/5.0 (Macintosh) showtime-feed-test" } });
  if (!r.ok) throw new Error(`${url}: HTTP ${r.status}`);
  return Buffer.from(await r.arrayBuffer());
}

/** Competitors for a query, cached in cacheDir/<slug>/ (results.json + <id>.jpg at 320x180). */
async function competitors(query, cacheDir, { refresh = false, offline = false, exclude = "", n = 14 } = {}) {
  const slug = query.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60) || "query";
  const dir = path.join(cacheDir, slug);
  const file = path.join(dir, "results.json");
  let list = null;
  if (!refresh && fs.existsSync(file)) list = JSON.parse(fs.readFileSync(file, "utf8"));
  if (!list && !offline) {
    try {
      const data = initialData(await getText(`https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`));
      list = parseResults(data ?? {}).filter((v) => !exclude || v.channel.toLowerCase() !== exclude.toLowerCase()).slice(0, n);
      fs.mkdirSync(dir, { recursive: true });
      for (const v of list) {
        const jpg = path.join(dir, `${v.id}.jpg`);
        if (!fs.existsSync(jpg)) {
          try { fs.writeFileSync(jpg, await getBytes(`https://i.ytimg.com/vi/${v.id}/mqdefault.jpg`)); } catch { /* placeholder later */ }
        }
      }
      fs.writeFileSync(file, JSON.stringify({ query, fetched: new Date().toISOString(), results: list }, null, 2));
      list = { query, results: list };
    } catch (e) {
      console.warn(`feed: could not fetch competitors (${e.message}); using placeholders`);
    }
  }
  const results = (list?.results ?? []).map((v) => ({ ...v, file: path.join(dir, `${v.id}.jpg`) }));
  while (results.length < n) results.push({ id: `placeholder-${results.length}`, title: "(no competitor: offline)", channel: "", views: "", age: "", duration: "10:00", file: null });
  return results;
}

// ---------------------------------------------------------------- metrics

/** Glance metrics of an RGBA buffer (w x h). See the header for what each means. */
export function glance(rgba, w, h) {
  const n = w * h;
  const Y = new Float64Array(n);
  let sy = 0, srg = 0, syb = 0, srg2 = 0, syb2 = 0;
  let L = 0, A = 0, B = 0;
  for (let i = 0; i < n; i++) {
    const r = rgba[4 * i], g = rgba[4 * i + 1], b = rgba[4 * i + 2];
    const y = 0.299 * r + 0.587 * g + 0.114 * b;
    Y[i] = y; sy += y;
    const rg = r - g, yb = 0.5 * (r + g) - b;
    srg += rg; syb += yb; srg2 += rg * rg; syb2 += yb * yb;
    const [l, a, bb] = lab(r, g, b);
    L += l; A += a; B += bb;
  }
  const luma = sy / n;
  let v = 0;
  for (let i = 0; i < n; i++) v += (Y[i] - luma) ** 2;
  const contrast = Math.sqrt(v / n);
  const mrg = srg / n, myb = syb / n;
  const colour = Math.sqrt(Math.max(0, srg2 / n - mrg * mrg) + Math.max(0, syb2 / n - myb * myb)) + 0.3 * Math.hypot(mrg, myb);
  let edges = 0;
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
    const p = (dx, dy) => Y[(y + dy) * w + x + dx];
    const gx = p(1, -1) + 2 * p(1, 0) + p(1, 1) - p(-1, -1) - 2 * p(-1, 0) - p(-1, 1);
    const gy = p(-1, 1) + 2 * p(0, 1) + p(1, 1) - p(-1, -1) - 2 * p(0, -1) - p(1, -1);
    if (Math.hypot(gx, gy) > 160) edges++;
  }
  const busy = edges / ((w - 2) * (h - 2));
  // centre third vs the whole frame: how far the middle's values stand out from the mean
  let cs = 0, cn = 0;
  for (let y = Math.floor(h / 3); y < Math.ceil((2 * h) / 3); y++) for (let x = Math.floor(w / 3); x < Math.ceil((2 * w) / 3); x++) {
    cs += Math.abs(Y[y * w + x] - luma); cn++;
  }
  const centre = cs / cn;
  return { luma, contrast, colour, busy, centre, lab: [L / n, A / n, B / n] };
}

function lab(r, g, b) {
  const lin = (c) => { c /= 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
  const R = lin(r), G = lin(g), Bl = lin(b);
  const X = (0.4124 * R + 0.3576 * G + 0.1805 * Bl) / 0.95047;
  const Yv = 0.2126 * R + 0.7152 * G + 0.0722 * Bl;
  const Z = (0.0193 * R + 0.1192 * G + 0.9505 * Bl) / 1.08883;
  const f = (t) => (t > 216 / 24389 ? Math.cbrt(t) : (24389 / 27 * t + 16) / 116);
  return [116 * f(Yv) - 16, 500 * (f(X) - f(Yv)), 200 * (f(Yv) - f(Z))];
}

export const deltaE = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const median = (xs) => { const s = [...xs].sort((a, b) => a - b); return s.length ? (s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2) : NaN; };

/** Flags for one variant's metrics against the competitors' medians. */
export function flags(m, comp) {
  const f = [];
  if (m.luma < 85) f.push("DARK: mean luma under 85; dark thumbnails underperform and vanish in dark mode");
  if (m.contrast < 45) f.push("FLAT: low value contrast; the subject won't separate from the ground at feed size");
  if (m.colour < 33) f.push("DULL: colourfulness under 33 (moderate); it will read grey next to the feed");
  if (comp && m.busy > Math.max(0.12, comp.busy * 1.5)) f.push("BUSY: far more small edges than the competitors; detail turns to noise at 320x180");
  if (m.centre < 18) f.push("NO CENTRE: the middle third doesn't stand out; check there is one place to look");
  if (comp && m.apart < 12) f.push("BLENDS IN: its average colour is close to a competitor's; look at the grid");
  return f;
}

// ---------------------------------------------------------------- drawing

let canvasMod = null;
async function canvas() {
  if (!canvasMod) {
    try { canvasMod = await import("@napi-rs/canvas"); } catch {
      throw new Error("feed: needs @napi-rs/canvas (npm install; it is a devDependency)");
    }
  }
  return canvasMod;
}

const THEMES = {
  light: { bg: "#ffffff", title: "#0f0f0f", meta: "#606060", ph: "#e5e5e5" },
  dark: { bg: "#0f0f0f", title: "#f1f1f1", meta: "#aaaaaa", ph: "#272727" },
};
const FONT = "Helvetica Neue, Helvetica, Arial, sans-serif";

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}

function wrap(ctx, s, maxW, maxLines) {
  const words = String(s).split(/\s+/);
  const lines = [];
  let cur = "";
  for (const w of words) {
    const t = cur ? `${cur} ${w}` : w;
    if (ctx.measureText(t).width <= maxW) cur = t;
    else { if (cur) lines.push(cur); cur = w; }
  }
  if (cur) lines.push(cur);
  if (lines.length > maxLines) {
    const keep = lines.slice(0, maxLines);
    let last = keep[maxLines - 1];
    while (ctx.measureText(`${last}…`).width > maxW && last.length) last = last.slice(0, -1);
    keep[maxLines - 1] = `${last.trimEnd()}…`;
    return keep;
  }
  return lines;
}

function drawThumb(ctx, img, x, y, w, h, theme, duration, radius) {
  ctx.save();
  roundRect(ctx, x, y, w, h, radius);
  ctx.clip();
  if (img) { ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = "high"; ctx.drawImage(img, x, y, w, h); }
  else { ctx.fillStyle = THEMES[theme].ph; ctx.fillRect(x, y, w, h); }
  ctx.restore();
  if (duration) {
    const fs_ = Math.max(9, Math.round(h * 0.067));
    ctx.font = `600 ${fs_}px ${FONT}`;
    const tw = ctx.measureText(duration).width;
    const bw = tw + fs_ * 0.7, bh = fs_ * 1.45;
    ctx.fillStyle = "rgba(0,0,0,0.8)";
    roundRect(ctx, x + w - bw - 4, y + h - bh - 4, bw, bh, 4); ctx.fill();
    ctx.fillStyle = "#fff"; ctx.textBaseline = "middle";
    ctx.fillText(duration, x + w - bw - 4 + fs_ * 0.35, y + h - bh / 2 - 4);
  }
}

function drawCard(ctx, c, x, y, w, h, theme, { titleSize = 14, metaSize = 12, side = false } = {}) {
  const T = THEMES[theme];
  drawThumb(ctx, c.img, x, y, w, h, theme, c.duration, side ? 6 : 10);
  if (c.ours) { ctx.strokeStyle = "#ff3b30"; ctx.lineWidth = 2; roundRect(ctx, x - 3, y - 3, w + 6, h + 6, 12); ctx.stroke(); }
  const tx = side ? x + w + 8 : x, ty = side ? y : y + h + 10, tw = side ? 200 : w;
  ctx.textBaseline = "top";
  ctx.fillStyle = T.title; ctx.font = `600 ${titleSize}px ${FONT}`;
  const lines = wrap(ctx, c.title, tw, 2);
  lines.forEach((l, i) => ctx.fillText(l, tx, ty + i * (titleSize + 5)));
  ctx.fillStyle = T.meta; ctx.font = `${metaSize}px ${FONT}`;
  const my = ty + lines.length * (titleSize + 5) + 3;
  ctx.fillText(c.channel || "", tx, my);
  ctx.fillText([c.views, c.age].filter(Boolean).join(" · "), tx, my + metaSize + 4);
}

// ---------------------------------------------------------------- main

function args(argv) {
  const a = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const t = argv[i];
    if (t.startsWith("--")) { const k = t.slice(2); const nx = argv[i + 1]; if (nx === undefined || nx.startsWith("--")) a[k] = true; else { a[k] = nx; i++; } }
    else a._.push(t);
  }
  return a;
}

function readJSON(f) { try { return JSON.parse(fs.readFileSync(f, "utf8")); } catch { return null; } }

function channelTitle(film, yt) {
  const id = yt?.channel ?? path.basename(path.dirname(film));
  const y = path.join(ROOT, "channels", id, "channel.yaml");
  if (!fs.existsSync(y)) return id;
  const m = fs.readFileSync(y, "utf8").match(/^title:\s*"?([^"#\n]+)"?/m);
  return m ? m[1].trim() : id;
}

/** The first publish manifest (publish/*.json with a snippet), for films without youtube.json titles. */
function publishManifest(film) {
  const dir = path.join(film, "publish");
  if (!fs.existsSync(dir)) return null;
  for (const f of fs.readdirSync(dir).filter((f) => f.endsWith(".json")).sort()) {
    const d = readJSON(path.join(dir, f));
    if (d?.snippet?.title) return d;
  }
  return null;
}
const publishedTitle = (film) => publishManifest(film)?.snippet?.title?.trim() || null;

/** "m:ss" (or "h:mm:ss") the way YouTube's badge shows a duration in seconds. */
export function badge(seconds) {
  const s = Math.floor(seconds), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), r = s % 60;
  return h ? `${h}:${String(m).padStart(2, "0")}:${String(r).padStart(2, "0")}` : `${m}:${String(r).padStart(2, "0")}`;
}

/** Words of a title, normalised for comparison. */
export const titleWords = (t) => String(t).toLowerCase().replace(/[^a-z0-9 ]+/g, " ").split(/\s+/).filter(Boolean);

/** Competitor titles that say nearly the same thing (Jaccard >= 0.7 on words, or one contains the other). */
export function titleCollisions(title, others) {
  const a = new Set(titleWords(title));
  const norm = titleWords(title).join(" ");
  return others.filter((o) => {
    const b = new Set(titleWords(o));
    const inter = [...a].filter((w) => b.has(w)).length;
    const jac = inter / (a.size + b.size - inter || 1);
    const ob = titleWords(o).join(" ");
    return jac >= 0.7 || (norm.length > 8 && ob.includes(norm));
  });
}

function thumbsIn(film) {
  const out = path.join(film, "out");
  if (!fs.existsSync(out)) return [];
  return fs.readdirSync(out)
    .filter((f) => /^thumbnail(-[\w]+)?\.png$/.test(f) && !/-small\.png$/.test(f))
    .sort((a, b) => (a === "thumbnail.png" ? -1 : b === "thumbnail.png" ? 1 : a.localeCompare(b)))
    .map((f) => path.join(out, f));
}

async function pixels(img, w, h) {
  const { createCanvas } = await canvas();
  const c = createCanvas(w, h);
  const ctx = c.getContext("2d");
  ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = "high";
  ctx.drawImage(img, 0, 0, w, h);
  return ctx.getImageData(0, 0, w, h).data;
}

async function main() {
  const A = args(process.argv.slice(2));
  const film = A._[0] ? path.resolve(A._[0]) : null;
  if (!film && !A.thumbs) { console.error("usage: node skills/thumbnail/scripts/feed.mjs <film> [--query q] [--title t] [--thumbs a.png,b.png]"); process.exit(2); }
  const yt = film ? readJSON(path.join(film, "youtube.json")) : null;
  const title = A.title ?? yt?.titleChoice?.chosen ?? yt?.titles?.[0] ?? (film && publishedTitle(film)) ?? (film ? path.basename(film) : "Untitled");
  const chan = A.channel ?? (film ? channelTitle(film, yt) : "Why Arcade");
  const thumbs = A.thumbs ? String(A.thumbs).split(",").map((f) => path.resolve(f)) : thumbsIn(film);
  if (!thumbs.length) console.log("feed: no thumbnails yet; drawing the competition only (feed-competitors.png)");
  const outDir = path.resolve(A.out ?? path.join(film ?? ".", "out", "feed"));
  fs.mkdirSync(outDir, { recursive: true });
  const query = A.query ?? title;

  const { createCanvas, loadImage } = await canvas();
  const comps = await competitors(query, path.join(outDir, "cache"), { refresh: !!A.refresh, offline: !!A.offline, exclude: chan });
  for (const c of comps) c.img = c.file && fs.existsSync(c.file) ? await loadImage(fs.readFileSync(c.file)).catch(() => null) : null;

  const ours = [];
  for (const f of thumbs) {
    const buf = fs.readFileSync(f);
    const img = await loadImage(buf);
    const name = path.basename(f, ".png");
    ours.push({ name, file: f, bytes: buf.length, w: img.width, h: img.height, img, ours: true, title, channel: chan, views: "New", age: "1 day ago", duration: A.duration ?? yt?.duration ?? (film && publishManifest(film)?.video?.duration_s ? badge(publishManifest(film).video.duration_s) : "7:12") });
  }

  // metrics at the grid size
  const [GW, GH] = SURFACES.grid;
  const compM = [];
  for (const c of comps) if (c.img) compM.push(glance(await pixels(c.img, GW, GH), GW, GH));
  const compMed = compM.length ? {
    luma: median(compM.map((m) => m.luma)), contrast: median(compM.map((m) => m.contrast)),
    colour: median(compM.map((m) => m.colour)), busy: median(compM.map((m) => m.busy)), centre: median(compM.map((m) => m.centre)),
  } : null;
  for (const o of ours) {
    o.m = glance(await pixels(o.img, GW, GH), GW, GH);
    o.m.apart = compM.length ? Math.min(...compM.map((m) => deltaE(m.lab, o.m.lab))) : NaN;
    o.spec = [];
    if (o.w < SPEC.minW || o.h < SPEC.minH) o.spec.push(`size ${o.w}x${o.h} is under ${SPEC.minW}x${SPEC.minH}`);
    if (Math.abs(o.w / o.h - SPEC.ratio) > 0.01) o.spec.push(`aspect ${(o.w / o.h).toFixed(3)} is not 16:9`);
    if (o.bytes > SPEC.maxBytes) o.spec.push(`file ${(o.bytes / 1e6).toFixed(2)} MB is over 2 MB`);
    o.flags = flags(o.m, compMed);
  }

  const collisions = titleCollisions(title, comps.filter((c) => c.img).map((c) => c.title));

  const COLS = 4, CW = GW, CH = GH + 78, GAP = 16, PAD = 24;

  // the competition alone (step 1 of the skill: look before drawing), light, 4 x 3
  {
    const W = PAD * 2 + COLS * CW + (COLS - 1) * GAP, H = PAD * 2 + 3 * CH + 2 * GAP;
    const cv = createCanvas(W, H); const ctx = cv.getContext("2d");
    ctx.fillStyle = THEMES.light.bg; ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < 12; i++) drawCard(ctx, comps[i % comps.length], PAD + (i % COLS) * (CW + GAP), PAD + Math.floor(i / COLS) * (CH + GAP), GW, GH, "light");
    fs.writeFileSync(path.join(outDir, "feed-competitors.png"), cv.toBuffer("image/png"));
  }

  // desktop grids: light (ours at slot 1) over dark (ours at slot 6), 4 x 2 each
    for (const o of ours) {
    const W = PAD * 2 + COLS * CW + (COLS - 1) * GAP, H = PAD * 2 + 2 * (2 * CH + GAP) + 24;
    const cv = createCanvas(W, H); const ctx = cv.getContext("2d");
    let k = 0;
    for (const [band, theme, slot] of [[0, "light", 1], [1, "dark", 6]]) {
      const by = band * (H / 2);
      ctx.fillStyle = THEMES[theme].bg; ctx.fillRect(0, by, W, H / 2);
      for (let i = 0; i < 8; i++) {
        const c = i === slot ? o : comps[k++ % comps.length];
        const x = PAD + (i % COLS) * (CW + GAP), y = by + PAD + Math.floor(i / COLS) * (CH + GAP);
        drawCard(ctx, c, x, y, GW, GH, theme);
      }
    }
    fs.writeFileSync(path.join(outDir, `feed-${o.name}.png`), cv.toBuffer("image/png"));
  }

  // sidebar: variants among competitors, 168 x 94
  if (ours.length) {
    const [SW, SH] = SURFACES.sidebar, ROW = SH + 10;
    const rows = []; let k = 0;
    ours.forEach((o, i) => { rows.push(comps[k++ % comps.length]); rows.push(o); if (i === ours.length - 1) rows.push(comps[k++ % comps.length]); });
    const W = 16 * 2 + SW + 8 + 200, H = 16 * 2 + rows.length * ROW;
    const cv = createCanvas(W, H); const ctx = cv.getContext("2d");
    ctx.fillStyle = THEMES.light.bg; ctx.fillRect(0, 0, W, H);
    rows.forEach((c, i) => drawCard(ctx, c, 16, 16 + i * ROW, SW, SH, "light", { titleSize: 13, metaSize: 11, side: true }));
    fs.writeFileSync(path.join(outDir, "sidebar.png"), cv.toBuffer("image/png"));
  }

  // mobile: one 360-wide column per variant, competitor / ours / competitor, dark theme
  if (ours.length) {
    const [MW, MH] = SURFACES.mobile, CARD = MH + 84;
    const W = ours.length * (MW + 24) + 24, H = 24 + 3 * CARD;
    const cv = createCanvas(W, H); const ctx = cv.getContext("2d");
    ctx.fillStyle = THEMES.dark.bg; ctx.fillRect(0, 0, W, H);
    ours.forEach((o, j) => {
      const col = [comps[(2 * j) % comps.length], o, comps[(2 * j + 1) % comps.length]];
      col.forEach((c, i) => drawCard(ctx, c, 24 + j * (MW + 24), 16 + i * CARD, MW, MH, "dark", { titleSize: 15, metaSize: 12 }));
    });
    fs.writeFileSync(path.join(outDir, "mobile.png"), cv.toBuffer("image/png"));
  }

  // squint: what survives (normal, greyscale, blurred at 320x180; then 168x94 and 120x68 at real size)
  if (ours.length) {
    const [TW, TH] = SURFACES.tiny, [SW, SH] = SURFACES.sidebar;
    const W = 16 + 3 * (GW + 16) + SW + 16 + TW + 16, H = 16 + ours.length * (GH + 36);
    const cv = createCanvas(W, H); const ctx = cv.getContext("2d");
    ctx.fillStyle = "#ffffff"; ctx.fillRect(0, 0, W, H);
    ctx.font = `12px ${FONT}`; ctx.textBaseline = "top";
    ours.forEach((o, i) => {
      const y = 16 + i * (GH + 36);
      ctx.fillStyle = "#0f0f0f"; ctx.fillText(`${o.name}: as seen · values only (greyscale) · squint (blur) · sidebar · tiny`, 16, y);
      const yy = y + 18;
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(o.img, 16, yy, GW, GH);
      ctx.save(); ctx.filter = "grayscale(1)"; ctx.drawImage(o.img, 16 + (GW + 16), yy, GW, GH); ctx.restore();
      ctx.save(); ctx.filter = "blur(4px)"; ctx.drawImage(o.img, 16 + 2 * (GW + 16), yy, GW, GH); ctx.restore();
      ctx.drawImage(o.img, 16 + 3 * (GW + 16), yy, SW, SH);
      ctx.drawImage(o.img, 16 + 3 * (GW + 16) + SW + 16, yy, TW, TH);
    });
    fs.writeFileSync(path.join(outDir, "squint.png"), cv.toBuffer("image/png"));
  }

  // report
  const f1 = (x) => (Number.isFinite(x) ? x.toFixed(1) : "-");
  const f2 = (x) => (Number.isFinite(x) ? x.toFixed(3) : "-");
  const L = [];
  L.push(`# Feed test: ${title}`, "");
  L.push(`Query: "${query}" (${comps.filter((c) => c.img).length} competitor thumbnails${A.offline ? ", offline" : ""}). Channel shown: ${chan}.`, "");
  if (collisions.length) L.push(`TITLE COLLISION: ${collisions.length} competitor(s) use nearly the same title; the thumbnail must carry the difference, or change the angle:`, "", ...collisions.map((t) => `- ${t}`), "");
  L.push("Look at the PNGs first; the numbers only point at problems. Metrics at 320x180 (see the script header).", "");
  L.push("| | luma | contrast | colour | busy | centre | apart (ΔE) |", "|---|---|---|---|---|---|---|");
  for (const o of ours) L.push(`| ${o.name} | ${f1(o.m.luma)} | ${f1(o.m.contrast)} | ${f1(o.m.colour)} | ${f2(o.m.busy)} | ${f1(o.m.centre)} | ${f1(o.m.apart)} |`);
  if (compMed) L.push(`| competitors' median | ${f1(compMed.luma)} | ${f1(compMed.contrast)} | ${f1(compMed.colour)} | ${f2(compMed.busy)} | ${f1(compMed.centre)} | |`);
  L.push("");
  let specFail = false;
  for (const o of ours) {
    L.push(`## ${o.name}`, "", `- file: ${path.relative(ROOT, o.file)} (${o.w}x${o.h}, ${(o.bytes / 1e6).toFixed(2)} MB)`);
    for (const s of o.spec) { L.push(`- SPEC: ${s}`); specFail = true; }
    for (const f of o.flags) L.push(`- ${f}`);
    if (!o.spec.length && !o.flags.length) L.push("- no flags (still read the grid: does it name the topic in one second?)");
    L.push(`- grid: feed-${o.name}.png`, "");
  }
  L.push("Also: sidebar.png, mobile.png, squint.png.", "");
  L.push("Competitors:", "", ...comps.filter((c) => c.img).map((c) => `- ${c.title} (${c.channel}, ${c.views}) https://youtu.be/${c.id}`), "");
  fs.writeFileSync(path.join(outDir, "report.md"), L.join("\n"));

  const rel = (p) => path.relative(process.cwd(), p);
  console.log(`feed: "${title}" vs "${query}" -> ${rel(outDir)}/`);
  for (const o of ours) console.log(`  ${o.name}: luma ${f1(o.m.luma)} contrast ${f1(o.m.contrast)} colour ${f1(o.m.colour)} busy ${f2(o.m.busy)} centre ${f1(o.m.centre)} apart ${f1(o.m.apart)}${o.spec.length || o.flags.length ? "\n    " + [...o.spec.map((s) => "SPEC: " + s), ...o.flags].join("\n    ") : ""}`);
  if (collisions.length) console.log(`  TITLE COLLISION: ${collisions.length} competitor(s) use nearly the same title (see report.md)`);
  if (compMed) console.log(`  competitors' median: luma ${f1(compMed.luma)} contrast ${f1(compMed.contrast)} colour ${f1(compMed.colour)} busy ${f2(compMed.busy)} centre ${f1(compMed.centre)}`);
  console.log(`  read: feed-*.png, sidebar.png, mobile.png, squint.png, report.md`);
  if (specFail) process.exit(1);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === (await import("node:fs")).realpathSync(process.argv[1])) {
  main().catch((e) => { console.error(e.message); process.exit(1); });
}
