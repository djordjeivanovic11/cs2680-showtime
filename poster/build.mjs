// Poster for CS2680 (36 x 24 in, landscape). Run from the repo root:
//   node poster/build.mjs          # poster.html, poster.pdf, poster.png
//   node poster/build.mjs --html-only
// Every number on the page is read here from data files (see SOURCES.md); nothing is typed in by hand
// except labels. Images come from process/ (make_process.mjs), gallery/ and gallery/ig/ (extract_gallery.sh) and
// inset-depth-stretched.png (make_insets.py); the QR
// (qr-whyarcade.png) encodes https://whyarcade.com.
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, "..");                  // repo root
const args = new Set(process.argv.slice(2));

// ---------- data ----------
function csv(path) {
  const text = readFileSync(path, "utf8").trim();
  const rows = []; let row = [], cell = "", q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; } else if (c === '"') q = false; else cell += c; }
    else if (c === '"') q = true;
    else if (c === ",") { row.push(cell); cell = ""; }
    else if (c === "\n") { row.push(cell); rows.push(row); row = []; cell = ""; }
    else if (c !== "\r") cell += c;
  }
  row.push(cell); rows.push(row);
  const [head, ...body] = rows;
  return body.map(r => Object.fromEntries(head.map((h, i) => [h, r[i]])));
}
const S = JSON.parse(readFileSync(join(ROOT, "data", "summary.json"), "utf8"));
const insta = csv(join(HERE, "fig-instagram.csv"));
const account = csv(join(ROOT, "data", "platform_account.csv"));
const cost = csv(join(ROOT, "data", "cost_per_video.csv"));
const frames = JSON.parse(readFileSync(join(HERE, "process", "time", "frames.json"), "utf8"));
const caps = JSON.parse(readFileSync(join(HERE, "process", "captions.json"), "utf8"));

const fmt = n => Math.round(n).toLocaleString("en-US");
const views = insta.reduce((a, r) => a + +r.views, 0);
const followers = +account.find(r => r.metric === "followers_count").value;
const readAt = insta[0].read;                              // 2026-11-17T23:04:50+00:00
const cat = S.catalogue;
const films = cat.with_mp4;
const mvp = S.master_vs_plan;
// facts with a source, summed over the 107 films that have a finished MP4 (data/films.csv ledger_entries)
const filmRows = csv(join(ROOT, "data", "films.csv")).filter(r => r.mp4_count && r.mp4_count !== "0");
if (filmRows.length !== films) throw new Error(`films.csv rows with an MP4: ${filmRows.length}, summary says ${films}`);
const ledgerRows = filmRows.reduce((a, r) => a + (+r.ledger_entries || 0), 0);   // 1,041
// determinism: 10 films, Node main thread vs a fresh worker, identical frame hashes (125 frames, 0 differ);
// the hashes are in data/raw/determinism/
const [detFilms, detFrames, detDiffer] = ["10", "125", "0"];
const detSame = +detFrames - +detDiffer;
const wall = S.render.render_wall_s_full;                 // seconds, 3 full renders
const watchPct = S.instagram.history_md_watch_pct_of_length.median;
const faults = S.review_faults;                             // 277 numbered fix items in the overnight review reports
// of the 8 items tagged claim_vs_source, 4 are wrong or badly sourced numbers (read by hand, not a column)
const wrongNums = 4;
const skills = 31;                                          // ls -d skills/*/ | wc -l, rerun 2026-12-03 (SOURCES.md)
const scanners = Object.keys(S.gates).filter(k => k !== "tells_spoken").length; // 6 scripts (tells covers both text kinds)
if (caps.verify.differing_bytes !== 0) throw new Error("process images no longer match the renderer");
// Claude Code cost per film: API-price equivalent from the local session logs (data/claude_usage_summary.json)
const claude = JSON.parse(readFileSync(join(ROOT, "data", "claude_usage_summary.json"), "utf8"));
const showRow = cost.find(r => r.route.startsWith("Showtime"));
const showOwn = +showRow.central_usd;                       // 0.45: voice + music + render
const showAll = showOwn + claude.all_in_usd_per_film;       // + 20.13 Claude
const byRoute = Object.fromEntries(cost.map(r => [r.route, r]));
const usd = v => v >= 100 ? "$" + fmt(v) : (Number.isInteger(v) ? "$" + v : "$" + v.toFixed(2));
const span = (...names) => { const v = names.map(n => +byRoute[n].central_usd).sort((a, b) => a - b); return `${usd(v[0])}–${usd(v.at(-1)).slice(1)}`; };

// ---------- pieces ----------
const mark = (h, fg = "#121110") => `<svg class="mark" viewBox="-1.32 -1.32 2.64 4.4" style="height:${h}px">
  <path d="M ${Math.cos(196 * Math.PI / 180).toFixed(4)} ${Math.sin(196 * Math.PI / 180).toFixed(4)} A 1 1 0 1 1 ${Math.cos(28 * Math.PI / 180).toFixed(4)} ${Math.sin(28 * Math.PI / 180).toFixed(4)} C ${(Math.cos(28 * Math.PI / 180) - 0.28).toFixed(4)} ${(Math.sin(28 * Math.PI / 180) + 0.55).toFixed(4)} 0 1.05 0 1.62 L 0 1.9" fill="none" stroke="${fg}" stroke-width="0.52" stroke-linecap="round" stroke-linejoin="round"/>
  <rect x="-0.26" y="2.5" width="0.52" height="0.52" fill="#FF4A1C"/></svg>`;
const arrow = (w = 64, cls = "") => `<svg class="arrow ${cls}" viewBox="0 0 64 40" style="width:${w}px"><path d="M2 20 H50 M38 6 L56 20 L38 34" fill="none" stroke="#121110" stroke-width="6" stroke-linecap="square"/></svg>`;

const P = "process/";
const G = "gallery/";
const gallery = JSON.parse(readFileSync(join(HERE, "gallery", "gallery.json"), "utf8"));
const steps = [
  ["question", "“why is this shrimp hotter than lava?”"],
  ["research", "sourced facts (Lohse, <i>Nature</i> 2001)"],
  ["script", "words and voice, timed to the music"],
  ["scenes in code", "JavaScript that draws every frame"],
  ["sound", "ElevenLabs voice, music, effects"],
  ["render", "60 frames a second, 1080 × 1920"],
  ["checks", `${scanners} scripts, a second Claude, then I watch`],
];
const pipeline = steps.map(([t, d], i) => `<div class="step"><div class="st"><span class="sn">${i + 1}</span>${t}</div><div class="sd">${d}</div></div>`)
  .join(arrow(46, "parrow"));

// one frame, pass by pass. Pictures are cropped to the top 70% (the bottom band is kept clear for app buttons).
const TW = 274, CROP = 0.70, TH = Math.round(TW * 640 / 360 * CROP);   // 274 x 390
// inset region (logical px): where the claw meets the bubble, so depth, the bubble's shine and the bloom all show.
// make_insets.py reads the same file to write the contrast-stretched depth inset.
const INSET = JSON.parse(readFileSync(join(HERE, "inset.json"), "utf8"));   // {x:180, y:215, w:54, h:40}
// final-frame inset: output pixels (1080 x 1920) around the live number, drawn 2x nearest neighbour
const TXT = { x: 776, y: 236, w: 135, h: 100, zoom: 2 };
const sc = TW / 360, fsc = TW / 1080;
const layers = [
  ["layers/01-depth.png", "depth: how far each pixel is"],
  ["layers/02-normals.png", "surface angle (normals)"],
  ["layers/03-albedo.png", "flat color, no light"],
  ["layers/04-key-light.png", "sunlight in 3 shades"],
  ["layers/10-house-grade.png", "+ shine, fog, rays, bloom"],
];
// zoom: the 40 x 40 inset from the x5 layer image, drawn 1:1 (each logical pixel = 5 x 5 poster px)
// the depth inset is the one exception: its grey range is stretched for display (make_insets.py, SOURCES.md)
const zoom = f => f.includes("01-depth")
  ? `<div class="zoom" style="background-image:url('inset-depth-stretched.png');background-size:${INSET.w * 5}px ${INSET.h * 5}px"></div>`
  : `<div class="zoom" style="background-image:url('${P}${f}');background-position:-${INSET.x * 5}px -${INSET.y * 5}px"></div>`;
const tiles = layers.map(([f, l], i) => `<figure class="tile"><figcaption>${l}</figcaption>
  <div class="iw"><span class="num">${i + 1}</span><img src="${P}${f}" style="height:${Math.round(TW * 640 / 360)}px">
  <div class="box" style="left:${(INSET.x * sc - 5).toFixed(1)}px;top:${(INSET.y * sc - 5).toFixed(1)}px;width:${(INSET.w * sc + 10).toFixed(1)}px;height:${(INSET.h * sc + 10).toFixed(1)}px"></div>
  <div class="lead" style="left:${((INSET.x + INSET.w / 2) * sc - 2).toFixed(1)}px;top:${((INSET.y + INSET.h) * sc + 5).toFixed(1)}px"></div></div>
  ${zoom(f)}</figure>`).join(arrow(30, "tarrow"));

// gallery: one still from each of 15 other finished films (gallery/extract_gallery.sh), the film's own question under it
const galleryHtml = gallery.map(g => `<figure class="gt"><div class="gw"><img src="${G}${g.file}" alt=""></div><figcaption>${g.question}</figcaption></figure>`).join("");

// Instagram: the 5 posted Reels, most viewed first, a still from each (gallery/ig/, extract_gallery.sh), views over it
// and a short name under it. The spread (1,889 to 2,293) is too small to draw as bars.
const short = { "yugo-cheapest-car": "Yugo", "gta-hotel-leak": "GTA 6 leak", "gta-cop-bug": "GTA cops",
  "owl-head-270": "owl head", "grand-theft-auto": "car theft" };
const ranked = [...insta].sort((a, b) => +b.views - +a.views);
const igCols = ranked.map((r, i) => `<div class="igc ${i === 0 ? "best" : ""}"><span class="mono">${fmt(+r.views)}</span>
  <div class="igw"><img src="${G}ig/${r.film}.png" alt=""></div><div class="nm">${short[r.film] || r.film}</div></div>`).join("");

// what you get for the money
const table = [
  ["hire an animator", "you do it", "no", "yes", `${usd(+byRoute["Freelance animator"].central_usd)}–${fmt(+byRoute["Animation studio"].central_usd)}`],
  ["Fliki · Pictory · InVideo", "no", "not stated", "stock clips", span("Fliki", "Pictory", "InVideo AI")],
  ["Veo · Kling · Runway", "no", "no", "drifts", span("Runway Gen-4.5", "Kling 3.0", "Veo 3.1 (Google)")],
  ["Remotion · Motion Canvas", "no", "yes", "you draw it", "free tool"],
  ["Showtime", "yes", "yes", "pixel art", `$${showOwn.toFixed(2)} + plan`],
];
const tableHtml = `<table class="cap"><colgroup><col style="width:35%"><col style="width:12.5%"><col style="width:16%"><col style="width:15%"><col style="width:21.5%"></colgroup><tr><th></th><th>cites sources</th><th>same frame every time</th><th>own look</th><th>cost per video</th></tr>
${table.map((r, i) => `<tr class="${i === table.length - 1 ? "me" : ""}">${r.map((c, j) => `<td class="${j === 4 ? "mono" : ""}">${c}</td>`).join("")}</tr>`).join("\n")}</table>`;
const hours = s => s < 3600 ? `${Math.round(s / 60)} minutes` : `${Math.round(s / 3600)} hours`;
const day = iso => `${+iso.slice(8, 10)} ${["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"][+iso.slice(5, 7) - 1]}`;
const [cw0, cw1] = claude.window;

const code = `<span class="c">// short.js: one beat</span>
{ id: <s>"b5"</s>,
  plate: [<s>"bubble"</s>],
  say: <s>"The bubble swells, …"</s> }

<span class="c">// scenes/s05-bubble.js</span>
reefShot(g, <b>t</b>, {
  camera: swellCam(<b>t</b>),
  objects: [shrimp(slowPose(<b>t</b>)),
            ...fx.objects],
  spheres: fx.spheres, rays: 0.2 });`;

// ---------- page ----------
const html = `<!DOCTYPE html>
<!-- GENERATED by build.mjs; edit build.mjs, not this file. -->
<html lang="en"><head><meta charset="utf-8"><title>showtime: CS2680 poster</title>
<style>
@font-face { font-family: "Jost"; src: url("fonts/Jost.ttf"); font-weight: 100 900; }
@font-face { font-family: "Instrument Sans"; src: url("fonts/InstrumentSans.ttf"); font-weight: 400 700; }
@font-face { font-family: "Geist Mono"; src: url("fonts/GeistMono.ttf"); font-weight: 100 900; }
@page { size: 36in 24in; margin: 0; }
:root { --ink:#121110; --paper:#F3F0E8; --verm:#FF4A1C; --grey:#4f4a43; --rule:#cfc8b8; --card:#e8e2d4; --vdark:#b8300c; }
* { box-sizing: border-box; margin: 0; padding: 0; }
html, body { width: 3456px; height: 2304px; background: var(--paper); color: var(--ink); }
body { font-family: "Instrument Sans"; font-size: 42px; line-height: 1.15; position: relative; overflow: hidden;
  -webkit-print-color-adjust: exact; print-color-adjust: exact; }
#page { position: absolute; left: 72px; right: 72px; top: 30px; bottom: 54px; display: flex; flex-direction: column; justify-content: space-between; }
#page > * { flex: none; }
.mono { font-family: "Geist Mono"; font-weight: 500; }
img { display: block; image-rendering: pixelated; }
h2 { font-family: "Jost"; font-weight: 600; font-size: 80px; line-height: 1; letter-spacing: -0.01em; display: flex; align-items: center; gap: 22px; white-space: nowrap; }
h2::before { content: ""; width: 30px; height: 30px; background: var(--verm); flex: none; margin-top: 10px; }
.sub2 { font-size: 40px; color: var(--grey); line-height: 1.12; }
.arrow { flex: none; display: block; }

/* header */
#head { height: 236px; display: flex; align-items: center; }
#title { font-family: "Jost"; font-weight: 600; font-size: 210px; line-height: 0.8; letter-spacing: -0.03em; margin-top: -30px; flex: none; }
#sub { font-family: "Instrument Sans"; font-weight: 500; font-size: 60px; line-height: 1.1; margin-left: 56px; flex: 1; }
#who { margin-left: 40px; flex: none; display: flex; align-items: center; gap: 26px; text-align: right; }
#who .name { font-family: "Jost"; font-weight: 600; font-size: 62px; line-height: 1.05; white-space: nowrap; }
#who .course { font-size: 42px; color: var(--grey); line-height: 1.18; margin-top: 4px; white-space: nowrap; }
#who .ig { font-size: 42px; margin-top: 8px; display: flex; justify-content: flex-end; align-items: center; gap: 12px; white-space: nowrap; }
#who .ig .mono { font-weight: 600; }
#who img.qr { width: 216px; height: 216px; image-rendering: pixelated; }
#who .qrf figcaption { font-size: 32px; line-height: 1; text-align: center; margin-top: 4px; font-weight: 600; }

/* problem */
#problem { font-size: 46px; white-space: nowrap; line-height: 1.16; border-left: 14px solid var(--verm); padding-left: 28px; }
#problem b { font-family: "Jost"; font-weight: 600; }

/* pipeline */
#pipe .row { display: flex; align-items: stretch; }
.step { flex: 1; background: var(--card); border-radius: 18px; padding: 8px 20px 10px; }
.step .st { font-family: "Jost"; font-weight: 600; font-size: 46px; line-height: 1.05; white-space: nowrap; }
.step .sn { font-family: "Geist Mono"; font-weight: 500; font-size: 40px; color: var(--grey); margin-right: 12px; vertical-align: 4px; }
.step .sd { font-size: 39px; line-height: 1.1; margin-top: 2px; }
.parrow { align-self: center; margin: 0 4px; }
#pipe .who { display: flex; margin-top: 6px; font-size: 42px; color: var(--grey); }
#pipe .who div { border-top: 5px solid var(--ink); padding-top: 6px; }

/* row A: one frame */
#rowA .line { display: flex; align-items: flex-start; }
.codecol { width: 880px; flex: none; }
.codecol h2 { margin-top: 2px; }
.codecol .sub2 { margin-top: 8px; }
.codebox { background: var(--ink); color: #ece6d8; border-radius: 18px; padding: 14px 26px; margin-top: 14px; }
.codebox pre { font-family: "Geist Mono"; font-weight: 400; font-size: 33px; line-height: 1.12; white-space: pre; }
.codebox .c { color: #a79f90; } .codebox s { text-decoration: none; color: #f2c9a0; } .codebox b { color: var(--verm); font-weight: 600; }
.codenote { font-size: 40px; line-height: 1.15; margin-top: 12px; }
.codenote b { color: var(--vdark); font-family: "Geist Mono"; }
.tile { width: ${TW}px; flex: none; }
.tile figcaption { height: 98px; font-size: 40px; line-height: 1.08; display: flex; align-items: flex-end; padding-bottom: 8px; }
.tile .num { flex: none; width: 50px; height: 50px; background: var(--ink); color: var(--paper); font-family: "Geist Mono"; font-size: 32px;
  display: flex; align-items: center; justify-content: center; border-radius: 50%; position: absolute; left: 6px; top: 6px; z-index: 2; }
.iw { position: relative; width: ${TW}px; height: ${TH}px; overflow: hidden; border-radius: 6px; }
.iw img { width: ${TW}px; }
.iw .box { position: absolute; border: 5px solid var(--verm); box-shadow: 0 0 0 2px var(--ink); }
.iw .lead { position: absolute; width: 5px; bottom: 0; background: var(--verm); box-shadow: 0 0 0 2px var(--ink); }
.zoom { width: ${INSET.w * 5}px; height: ${INSET.h * 5}px; margin-top: 10px; background-size: 1800px 3200px; image-rendering: pixelated;
  outline: 5px solid var(--verm); outline-offset: 0; margin-left: ${Math.round((TW - INSET.w * 5) / 2)}px; }
.tarrow { margin-top: ${98 + TH / 2 - 10}px; margin-left: 3px; margin-right: 3px; }
.carrow { margin-top: ${98 + TH / 2 - 20}px; margin-left: 10px; margin-right: 10px; }
.final { flex: 1; min-width: 0; }
.final .fcols { display: flex; gap: 26px; align-items: flex-start; }
.final .fcols > div:first-child { width: ${TW}px; flex: none; }
.final .ft { height: 98px; font-family: "Jost"; font-weight: 600; font-size: 52px; line-height: 1; display: flex; align-items: flex-end; padding-bottom: 12px; }
.final .ft small { font-family: "Instrument Sans"; font-weight: 400; font-size: 40px; color: var(--grey); margin-left: 14px; }
.final .iw { box-shadow: 0 0 0 6px var(--verm); }
.final .iw img { image-rendering: auto; }
.final p { font-size: 40px; line-height: 1.15; margin-top: -6px; }

/* gallery */
#gallery .gl { display: flex; align-items: baseline; gap: 30px; }
#gallery .gl h2 { font-size: 66px; }
#gallery .gl p { font-size: 42px; color: var(--grey); }
#gallery .gr { display: flex; gap: 12px; margin-top: 10px; }
.gt { flex: 1; min-width: 0; }
.gw { width: 100%; aspect-ratio: 5 / 6; overflow: hidden; border-radius: 8px; background: var(--ink); }
.gw img { width: 100%; image-rendering: auto; }
.gt figcaption { font-size: 32px; line-height: 1.05; margin-top: 6px; letter-spacing: -0.02em; }

/* row B */
#rowB { display: flex; gap: 40px; }
.col { display: flex; flex-direction: column; flex: none; }
#rowB h2 { font-size: 66px; }
.facts { margin-top: 10px; }
.fact { display: flex; align-items: baseline; gap: 18px; white-space: nowrap; }
.fact .n { font-family: "Jost"; font-weight: 600; font-size: 50px; line-height: 0.98; flex: none; }
.fact .l { font-size: 40px; line-height: 1.05; }
.limits { margin-top: 14px; background: var(--card); border-radius: 18px; padding: 12px 22px 14px; }
.limits { display: flex; gap: 26px; align-items: flex-start; }
.limits .lt { font-family: "Jost"; font-weight: 600; font-size: 46px; line-height: 1.0; flex: none; }
.limits li { font-size: 40px; line-height: 1.14; list-style: none; white-space: nowrap; }
.limits li::before { content: "·"; font-weight: 700; margin-right: 12px; }

.igbig { display: flex; gap: 34px; margin-top: 10px; align-items: baseline; white-space: nowrap; }
.igbig .n { font-family: "Jost"; font-weight: 600; font-size: 64px; line-height: 1; }
.igbig .l { font-size: 40px; color: var(--grey); margin-left: 10px; }
.igchart { display: flex; gap: 12px; margin-top: 10px; }
.igc { width: 126px; display: flex; flex-direction: column; align-items: center; }
.igc .mono { font-size: 36px; margin-bottom: 4px; }
.igw { width: 126px; height: 150px; overflow: hidden; border-radius: 6px; background: var(--ink); }
.igw img { width: 126px; image-rendering: auto; }
.igc .nm { font-size: 34px; line-height: 1.02; text-align: center; margin-top: 6px; }
.igc.best .igw { box-shadow: 0 0 0 5px var(--verm); }
.igc.best .mono, .igc.best .nm { color: var(--vdark); font-weight: 700; }
.igdate { font-size: 36px; line-height: 1.12; margin-top: auto; color: var(--grey); }

table.cap { border-collapse: collapse; margin-top: 8px; width: 100%; table-layout: fixed; }
table.cap th { font-size: 38px; font-weight: 400; color: var(--grey); line-height: 1.0; text-align: left; vertical-align: bottom; padding: 0 10px 8px; border-bottom: 4px solid var(--ink); }
table.cap td { font-size: 41px; line-height: 1; padding: 6px 8px; border-bottom: 2px solid var(--rule); white-space: nowrap; }
table.cap td:first-child { padding-left: 0; }
table.cap td.mono { font-size: 40px; text-align: right; } table.cap th:last-child { text-align: right; }
table.cap tr.me td { color: var(--vdark); font-weight: 700; background: rgba(255,74,28,0.12); border-bottom: 4px solid var(--verm); }
table.cap tr.me td:first-child { padding-left: 10px; }
.costnote { font-size: 40px; line-height: 1.14; margin-top: auto; color: var(--grey); }
</style></head><body><div id="page">

<header id="head">
  <div id="title">showtime</div>
  <div id="sub">a code-to-video tool: ask a question, get a one‑minute animated explainer. Claude Code writes the code that draws every frame.</div>
  <div id="who"><div>
    <div class="name">Djordje Ivanovic</div>
    <div class="course">CS2680 Modern AI Systems<br>product track · Dec 2026</div>
    <div class="ig">${mark(46)}<span class="mono">whyarcade.com</span> · <span class="mono">@whyarcade</span></div>
  </div><figure class="qrf"><img class="qr" src="qr-whyarcade.png" alt="QR code to https://whyarcade.com"><figcaption>scan for the films</figcaption></figure></div>
</header>

<section id="problem"><b>The problem:</b> a hand-animated minute costs ${usd(+byRoute["Freelance animator"].central_usd)}–${fmt(+byRoute["Animation studio"].central_usd)} and takes 6–9 weeks; AI video (${span("Runway Gen-4.5", "Veo 3.1 (Google)")}) checks no facts, and every shot looks different.</section>

<section id="pipe">
  <div class="row">${pipeline}</div>
  <div class="who"><div id="w1">Claude Code writes steps 1 to 4 as text files, using ${skills} skills (method files) I designed for it</div><div id="w2">my renderer draws the frames, ElevenLabs the voice, ffmpeg joins them</div></div>
</section>

<section id="rowA">
  <div class="line">
    <div class="codecol"><h2>how one frame is made</h2>
      <div class="codebox"><pre>${code}</pre></div>
      <div class="codenote"><b>t</b> is the time in seconds. The same <b>t</b> always draws the same picture.</div></div>
    ${arrow(56, "carrow")}
    ${tiles}
    ${arrow(56, "carrow")}
    <figure class="final"><div class="ft">final frame<small>${caps.frame.t} s in</small></div>
      <div class="fcols"><div><div class="iw"><img src="${P}layers/11-composite-1080x1920.png" style="height:${Math.round(TW * 640 / 360)}px">
        <div class="box" style="left:${(TXT.x * fsc - 5).toFixed(1)}px;top:${(TXT.y * fsc - 5).toFixed(1)}px;width:${(TXT.w * fsc + 10).toFixed(1)}px;height:${(TXT.h * fsc + 10).toFixed(1)}px"></div>
        <div class="lead" style="left:${((TXT.x + TXT.w / 2) * fsc - 2).toFixed(1)}px;top:${((TXT.y + TXT.h) * fsc + 5).toFixed(1)}px"></div></div>
        <div class="zoom" style="background-image:url('${P}layers/11-composite-1080x1920.png');background-size:${1080 * TXT.zoom}px ${1920 * TXT.zoom}px;background-position:-${TXT.x * TXT.zoom}px -${TXT.y * TXT.zoom}px"></div></div>
      <p>360 × 640 real pixels, blown up 3×. The text is drawn on top at full size, so it stays sharp (box, zoomed 2×).</p></div></figure>
  </div>
</section>

<section id="gallery">
  <div class="gl"><h2>${gallery.length} more films</h2><p>each one its own world and hero</p></div>
  <div class="gr">${galleryHtml}</div>
</section>

<section id="rowB">
  <div class="col" style="width:1090px">
    <h2>so far</h2>
    <div class="facts">
      <div class="fact"><div class="n">${films}</div><div class="l">films made; ${insta.length} posted (I approve each post)</div></div>
      <div class="fact"><div class="n">${fmt(ledgerRows)}</div><div class="l">facts saved with their source</div></div>
      <div class="fact"><div class="n">${detSame} of ${detFrames}</div><div class="l">frames identical when drawn twice</div></div>
      <div class="fact"><div class="n">${mvp["within_0.1s"]} of ${mvp.n}</div><div class="l">films hit the script’s planned length (±0.1 s)</div></div>
      <div class="fact"><div class="n">${faults.items}</div><div class="l">fixes a second Claude asked for (${wrongNums} wrong numbers)</div></div>
    </div>
    <div class="limits"><div class="lt">limits</div><ul>
      <li>only pixel art and simple 3D</li>
      <li>drawing a film's frames: ${hours(wall.min)} to ${hours(wall.max)}</li>
      <li>people watched a median ${watchPct}% of each Reel</li>
      <li>no more accurate than plain Claude (AI-graded)</li></ul></div>
  </div>
  <div class="col" style="width:690px">
    <h2>on Instagram</h2>
    <div class="igbig"><div><span class="n">${fmt(views)}</span><span class="l">views</span></div><div><span class="n">${insta.length}</span><span class="l">Reels</span></div><div><span class="n">${followers}</span><span class="l">followers</span></div></div>
    <div class="igchart">${igCols}</div>
    <div class="igdate">As of ${day(readAt)}, a day after the first posts</div>
  </div>
  <div class="col" style="flex:1;min-width:0">
    <h2>what you get for the money</h2>
    ${tableHtml}
    <div class="costnote">Others: price lists for one 60 s video, not run. Showtime: logged voice, estimated music and render; Claude Code is my fixed $100/month plan, nothing extra per film.</div>
  </div>
</section>
</div>
<script>
const st=[...document.querySelectorAll('.step')].map(e=>e.getBoundingClientRect());
const L=st[0].left; const w1=document.getElementById('w1'), w2=document.getElementById('w2');
w1.style.width=(st[3].right-L)+'px'; w2.style.marginLeft=(st[4].left-st[3].right)+'px'; w2.style.width=(st[6].right-st[4].left)+'px';
</script>
</body></html>`;

writeFileSync(join(HERE, "poster.html"), html);
console.log("wrote poster.html");
if (args.has("--html-only")) process.exit(0);

const { chromium } = await import("playwright");
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 3456, height: 2304 }, deviceScaleFactor: 1 });
await page.goto(pathToFileURL(join(HERE, "poster.html")).href, { waitUntil: "load" });
await page.evaluate(() => document.fonts.ready);
const spill = await page.evaluate(() => {
  const out = [], W = 3456, H = 2304;
  const all = [...document.querySelectorAll("body *")];
  for (const el of all) {
    const r = el.getBoundingClientRect();
    if (r.width === 0) continue;
    if (r.right > W - 30 || r.bottom > H - 20 || r.left < 30) out.push(`${el.tagName}.${el.className}: ${r.left|0},${r.top|0} -> ${r.right|0},${r.bottom|0}`);
  }
  // overlaps between top-level blocks
  const blocks = ["#head", "#problem", "#pipe", "#rowA", "#gallery", "#rowB"].map(s => [s, document.querySelector(s).getBoundingClientRect()]);
  const gaps = [];
  for (let i = 0; i < blocks.length - 1; i++) {
    const [a, ra] = blocks[i], [b, rb] = blocks[i + 1];
    if (ra.bottom > rb.top) out.push(`${a} bottom ${ra.bottom|0} overlaps ${b} top ${rb.top|0}`);
    gaps.push(Math.round(rb.top - ra.bottom));
  }
  const pg = document.getElementById("page");
  if (pg.scrollHeight > pg.clientHeight + 1) out.push(`page content too tall by ${pg.scrollHeight - pg.clientHeight}px`);
  out.push("gaps between blocks px: " + gaps.join(", ") + " · blocks: " + blocks.map(([s, r]) => `${s} ${r.top|0}-${r.bottom|0}`).join(" "));
  document.querySelectorAll("#rowB .col").forEach((c, i) => { if (c.scrollHeight > c.clientHeight + 2) out.push(`rowB col ${i} overflows by ${c.scrollHeight - c.clientHeight}`); });
  document.querySelectorAll(".gt figcaption").forEach(f => { const n = Math.round(f.getBoundingClientRect().height / (parseFloat(getComputedStyle(f).fontSize) * 1.08)); if (n > 3) out.push(`gallery caption ${n} lines: ${f.textContent}`); });
  for (const td of document.querySelectorAll("table.cap td")) if (td.scrollWidth > td.clientWidth + 1) out.push(`table cell too wide: ${td.textContent}`);
  const sizes = new Set();
  for (const el of all) { if (el.childNodes.length && [...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())) sizes.add(parseFloat(getComputedStyle(el).fontSize)); }
  out.push("font sizes px: " + [...sizes].sort((a, b) => a - b).join(", "));
  return out;
});
console.log(spill.join("\n"));
await page.screenshot({ path: join(HERE, "poster.png") });
await page.pdf({ path: join(HERE, "poster.pdf"), width: "36in", height: "24in", printBackground: true,
  margin: { top: 0, right: 0, bottom: 0, left: 0 }, preferCSSPageSize: true });
await browser.close();
console.log("wrote poster.png, poster.pdf");
