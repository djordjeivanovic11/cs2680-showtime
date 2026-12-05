#!/usr/bin/env node
// One command for a Why Arcade short: beat sheet -> timing -> music + effects + mix -> render (60 fps) ->
// verify -> covers (one per platform) -> captions (.srt) -> publish.md drafts -> keyframe contact sheet.
//
//   node toolkits/pixel-space/tools/short.mjs films/<channel>/<slug> [--skip sound,render,covers,captions,publish,sheet] [--only render]
//                                              [--force] [--jobs N] [--encoder x264|x264-fast|vt] [--clean]
// --clean (after a good master: verify passed and film.mp4 exists) deletes the render's chunk caches (out/.cache, about 3 GB per film) and
// keeps film.mp4, covers/, contact-sheet.png, side-by-side.png, frames/, review/, captions.srt and the reports. A later render starts cold.
// Each step is cached: it re-runs only when its inputs changed (sha of short.js / the sound plan / the film's code, kept in
// out/.short-stamps.json); render.mjs additionally caches per sequence. --force re-runs the chosen steps.
// Steps: beatsheet, sound, render, verify, covers, captions, publish, sheet (verify always runs after render).
// Voice: a beat with `say` gets a narrator line. Step "voice" (skills/voiceover/scripts/short-voice.mjs) measures every line (cached
// ElevenLabs take if one exists, else the beat's audition file, else the SCRATCH macOS voice), writes audio/voice-durations.js (which short.js
// imports so the beat sheet leaves room for each line) and, after the beat sheet, audio/narration.wav for the mix. It never generates paid
// audio: that is `short-voice.mjs --generate --yes`, after the owner's yes.
// Never posts anything and never calls a paid API.
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import { pathToFileURL, fileURLToPath } from "node:url";
import { loadFilm, args } from "../render/load.mjs";
import { makeCompositor } from "../render/composite.mjs";
import { planOf, HALLMARK } from "../runtime/shortplan.js";
import { layoutWords, SAFE, LAYOUT } from "../kit/shortbrand.js";
import { shortMix } from "../../../skills/score-and-sfx/scripts/short-mix.mjs";
import { makeCovers } from "./short-covers.mjs";
import { moduleClosure, hashFiles } from "../render/hashing.mjs";
import { blankFrames } from "./short-blank.mjs";
const require = createRequire(import.meta.url);
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const STEPS = ["voice", "beatsheet", "sound", "render", "verify", "covers", "captions", "publish", "sheet"];

const A = args();
const dir = A._[0] && path.resolve(A._[0]);
if (!dir) { console.error("usage: short.mjs <film-dir> [--skip a,b] [--only a,b] [--force] [--jobs N] [--encoder x264|x264-fast|vt]"); process.exit(2); }
const only = A.only ? String(A.only).split(",") : null, skip = A.skip ? String(A.skip).split(",") : [];
const want = (s) => (!only || only.includes(s)) && !skip.includes(s);
const out = path.join(dir, "out");
fs.mkdirSync(out, { recursive: true });
const stampFile = path.join(out, ".short-stamps.json");
const stamps = fs.existsSync(stampFile) ? JSON.parse(fs.readFileSync(stampFile, "utf8")) : {};
const save = () => fs.writeFileSync(stampFile, JSON.stringify(stamps, null, 1));
const sha = (...p) => { const h = crypto.createHash("sha256"); for (const x of p) h.update(typeof x === "string" ? x : JSON.stringify(x)); return h.digest("hex").slice(0, 16); };
const fileHash = (...f) => hashFiles(f.filter((x) => fs.existsSync(x)));
const T0 = performance.now();
const times = {};
async function step(name, inputs, outputs, fn) {
  if (!want(name)) { console.log(`- ${name}: skipped`); return; }
  const key = sha(inputs);
  const have = outputs.every((o) => fs.existsSync(o));
  if (!A.force && have && stamps[name] === key) { console.log(`- ${name}: cached`); return; }
  const t = performance.now();
  console.log(`- ${name}: running`);
  await fn();
  times[name] = (performance.now() - t) / 1000;
  stamps[name] = key; save();
}

const shortFile = path.join(dir, "short.js");
if (!fs.existsSync(shortFile)) throw new Error(`no short.js in ${dir}`);
const hasSay = /\bsay\s*:/.test(fs.readFileSync(shortFile, "utf8"));
const voiceScript = path.join(ROOT, "skills/voiceover/scripts/short-voice.mjs");
// 0. voice, measure: before short.js is imported here (it imports audio/voice-durations.js, which this step may rewrite)
if (hasSay && want("voice")) {
  const t = performance.now();
  const r = spawnSync("node", [voiceScript, dir], { stdio: "inherit" });
  if (r.status !== 0) throw new Error("voice step failed (see above)");
  times.voice = (performance.now() - t) / 1000;
}
const importShort = async () => (await import(pathToFileURL(shortFile).href + `?v=${fs.statSync(shortFile).mtimeMs}`)).default;
const short = await importShort();
const plan = planOf(short);
const shortSha = fileHash(shortFile);
const codeSha = () => {
  const closure = moduleClosure([path.join(dir, "film.js")]);
  return hashFiles([path.join(dir, "film.js"), ...closure]);
};

// 1. beat sheet -> timing.json
await step("beatsheet", [shortSha, fileHash(path.join(dir, "audio", "voice-durations.js"))], [path.join(dir, "audio", "timing.json"), path.join(dir, "beats.md")], async () => {
  const r = spawnSync("node", [path.join(ROOT, "toolkits/pixel-space/tools/beatsheet.mjs"), dir], { stdio: "inherit" });
  if (r.status !== 0) throw new Error("beat sheet has problems (see above)");
});

// 1b. voice, assemble: the lines on the film's clock -> audio/narration.wav (after the beat sheet; free)
if (hasSay && want("voice")) {
  const narr = path.join(dir, "audio", "narration.wav");
  const durFile = path.join(dir, "audio", "voice-durations.js");
  const sayFiles = [...fs.readFileSync(shortFile, "utf8").matchAll(/sayFile:\s*"([^"]+)"/g)].map((m) => path.resolve(dir, m[1]));
  const key = sha(shortSha, fileHash(durFile), fileHash(...sayFiles), fileHash(...fs.readdirSync(path.join(dir, "audio", "chunks")).filter((f) => !f.startsWith("audition-")).map((f) => path.join(dir, "audio", "chunks", f))));
  if (A.force || !fs.existsSync(narr) || stamps.voiceAssemble !== key) {
    const r = spawnSync("node", [voiceScript, dir, "--assemble"], { stdio: "inherit" });
    if (r.status !== 0) throw new Error("voice assemble failed (see above)");
    stamps.voiceAssemble = key; save();
  } else console.log("- voice: cached");
}

// 2. music + effects + brand sounds + narrator -> audio/mix.wav
await step("sound", [shortSha, fileHash(path.join(dir, "audio", "voice-durations.js")), "sound", fileHash(path.join(ROOT, "skills/score-and-sfx/scripts/compose.mjs"), path.join(ROOT, "skills/score-and-sfx/scripts/short-mix.mjs"), path.join(dir, "audio", "narration.wav"))], [path.join(dir, "audio", "mix.wav")], async () => {
  await shortMix(dir);
});

// 3. render
const mp4 = path.join(out, "film.mp4");
await step("render", [shortSha, codeSha(), fileHash(path.join(dir, "audio", "mix.wav")), fileHash(...[path.join(ROOT, "toolkits/pixel-space/render/render.mjs")])], [mp4], async () => {
  const argv = [path.join(ROOT, "toolkits/pixel-space/render/render.mjs"), dir];
  if (A.jobs) argv.push("--jobs", String(A.jobs));
  if (A.encoder) argv.push("--encoder", String(A.encoder));
  const r = spawnSync("node", argv, { stdio: "inherit", maxBuffer: 1 << 28 });
  if (r.status !== 0) throw new Error("render failed");
});

// 4. verify: the file, the loop seam, the safe zones, the rhythm
async function verify() {
  const lines = ["# Verify: " + short.title, ""];
  const problems = [], notes = [];
  const probe = JSON.parse(spawnSync("ffprobe", ["-v", "error", "-show_streams", "-show_format", "-of", "json", mp4], { encoding: "utf8" }).stdout);
  const v = probe.streams.find((s) => s.codec_type === "video"), a = probe.streams.find((s) => s.codec_type === "audio");
  const fps = eval(v.r_frame_rate);
  lines.push(`- file: ${v.width}x${v.height}, ${fps} fps, ${v.nb_frames ?? "?"} frames, ${Number(probe.format.duration).toFixed(2)} s, audio ${a ? a.codec_name + " " + a.sample_rate + " Hz" : "MISSING"}`);
  if (v.width !== 1080 || v.height !== 1920) problems.push("size is not 1080x1920");
  if (Math.round(fps) !== 60) problems.push("not 60 fps");
  if (!a) problems.push("no audio track");
  if (Math.abs(Number(probe.format.duration) - plan.duration) > 0.1) problems.push(`duration ${probe.format.duration} s differs from the beat sheet's ${plan.duration} s`);
  const rep = JSON.parse(fs.readFileSync(path.join(out, "render-report.json"), "utf8"));
  if (rep.loudness) { lines.push(`- loudness: ${rep.loudness.lufs} LUFS, true peak ${rep.loudness.truePeak} dBTP ${rep.loudness.ok ? "(ok)" : "(OUTSIDE -14 ±1 / -1)"}`); if (!rep.loudness.ok) problems.push("loudness outside target"); }
  // empty-picture gate: sample the master every 0.25 s; a near-empty picture (flat colour, no contrast) fails, with the times
  const blank = blankFrames(mp4, { every: 0.25, close: plan.events.closeStart });
  lines.push(`- picture check: ${blank.length ? `${blank.length} near-empty frame(s)` : "no near-empty frames"} (every 0.25 s, middle of the frame, close skipped)`);
  if (blank.length) {
    const runs = []; for (const b of blank) { const last = runs[runs.length - 1]; if (last && b.t - last.to < 0.3) last.to = b.t; else runs.push({ from: b.t, to: b.t, why: b.why }); }
    for (const r of runs) problems.push(`near-empty picture at ${r.from.toFixed(2)}${r.to > r.from ? `-${r.to.toFixed(2)}` : ""} s: ${r.why}`);
  }
  // loop seam: first frame vs last frame (decoded from the mp4)
  const raw = (t) => spawnSync("ffmpeg", ["-v", "error", "-ss", String(t), "-i", mp4, "-frames:v", "1", "-vf", "scale=270:480", "-f", "rawvideo", "-pix_fmt", "gray", "-"], { maxBuffer: 1 << 26 }).stdout;
  const f0 = raw(0), fN = raw(Math.max(0, plan.duration - 1.5 / 60));
  let sum = 0; for (let i = 0; i < Math.min(f0.length, fN.length); i++) sum += Math.abs(f0[i] - fN[i]);
  const seam = sum / Math.min(f0.length, fN.length);
  lines.push(`- loop seam: mean difference between the last frame and frame one = ${seam.toFixed(2)} of 255 ${seam < 6 ? "(ok)" : "(TOO LARGE: the loop will jump)"}`);
  if (seam >= 6) problems.push("loop seam too large");
  // safe zones: every beat's word block, the mark and the meter
  const { film } = await loadFilm(dir);
  const { createCanvas, GlobalFonts } = require("@napi-rs/canvas");
  for (const f of film.overlay.fonts) if (!GlobalFonts.has?.(f.family)) GlobalFonts.registerFromPath(f.path, f.family);
  const cx = createCanvas(10, 10).getContext("2d");
  let worst = 0;
  for (const b of plan.beats) {
    if (!b.plate?.length) continue;
    const ls = layoutWords(cx, b.plate, film.overlay.brand);
    const w = Math.max(...ls.map((l) => l.w)), left = LAYOUT.margin, right = left + w;
    const topY = LAYOUT.words.bottom - (ls.length - 1) * LAYOUT.words.line - LAYOUT.words.size;
    const bottomY = LAYOUT.words.bottom + (b.src ? 70 : 12);
    worst = Math.max(worst, right);
    if (right > SAFE.rightButtonsFrom) problems.push(`${b.id}: words reach x=${Math.round(right)} (platform buttons start at ${SAFE.rightButtonsFrom})`);
    if (bottomY > SAFE.bottom + 20 || topY < SAFE.top) problems.push(`${b.id}: words outside the vertical safe zone (${Math.round(topY)}-${Math.round(bottomY)})`);
    if (ls.length > 3) problems.push(`${b.id}: ${ls.length} display lines`);
  }
  lines.push(`- safe zones: widest word line ends at x=${Math.round(worst)} px (limit ${SAFE.rightButtonsFrom}); words sit between y=${SAFE.top} and ${SAFE.bottom}; mark top-left at y>=${LAYOUT.mark.cy - LAYOUT.mark.h / 2 | 0}; meter right margin ${1080 - LAYOUT.meter.right} px`);
  // rhythm and hallmarks
  const gaps = plan.beats.filter((b) => b.plate?.length).map((b) => b.dur);
  const slow = plan.beats.filter((b) => b.dur > 4.3 && b.plate?.length).map((b) => `${b.id} ${b.dur.toFixed(1)} s`);
  lines.push(`- rhythm: ${plan.beats.length} beats, plate length ${Math.min(...gaps).toFixed(1)}-${Math.max(...gaps).toFixed(1)} s${slow.length ? `; slow: ${slow.join(", ")}` : ""}`);
  if (plan.voice?.length) {
    const vw = plan.voice.reduce((n, v) => n + v.text.split(/\s+/).filter(Boolean).length, 0);
    const vt = fs.existsSync(path.join(dir, "audio", "voice-timing.json")) ? JSON.parse(fs.readFileSync(path.join(dir, "audio", "voice-timing.json"), "utf8")).lines : [];
    const kinds = [...new Set(vt.map((v) => v.kind))];
    const spoken = plan.voice.reduce((n, v) => n + (v.end - v.start), 0);
    lines.push(`- voice: ${plan.voice.length} lines, ${vw} words, ${spoken.toFixed(1)} s of speech (${(100 * spoken / plan.duration).toFixed(0)}% of the film); sound: ${kinds.length ? kinds.join(" + ") : "not assembled"}${kinds.includes("scratch") ? " (SCRATCH VOICE: macOS say, not the narrator; the owner has not approved the paid voice yet)" : ""}`);
    if (plan.voice.some((v) => v.estimated)) notes.push("some voice lines are timed from an estimate, not a measured take: run the voice step");
    const rests = [["the number landing", plan.events.payoff != null ? [plan.events.payoff - 0.1, plan.events.payoff + 0.5] : null], ["the hop and its Whaaaat?", plan.events.hop != null ? [plan.events.hop - 0.05, plan.events.hop + 1.3] : null], ["the close's Whaaaat?", [plan.events.closeWhaaa - 0.05, plan.events.closeWhaaa + 1.3]], ["the close", [plan.events.closeStart - 0.01, plan.duration]]];
    for (const v of plan.voice) for (const [what, r] of rests) if (r && v.start < r[1] && v.end > r[0]) problems.push(`voice line ${v.id} ("${v.text.slice(0, 30)}...", ${v.start.toFixed(1)}-${v.end.toFixed(1)} s) talks over ${what}`);
    // full narration, the voice tells the whole minute (about 120-155 words at Annika's ~2.6 words a second, resting only at the number, the hop and the close)
    if (vw < 110) notes.push(`${vw} spoken words: under the full-narration budget (about 120-155); parts of the film are not told`);
    if (vw > 165) notes.push(`${vw} spoken words: over the full-narration budget (about 120-155); the voice will crowd the picture`);
    if (spoken / plan.duration < 0.7) notes.push(`speech covers ${(100 * spoken / plan.duration).toFixed(0)}% of the film: the house format wants the voice through nearly all of it (about 80%+, rests at the number, the hop and the close)`);
  }
  const q = plan.beats.find((b) => /\?/.test((b.plate || []).join(" ")));
  lines.push(`- question on screen at ${q ? q.start.toFixed(1) : "never"} s ${q && q.start <= 3 ? "(by 3 s: ok)" : "(NOT by 3 s)"}`);
  if (!q || q.start > 3.01) problems.push("question not open by 3 s");
  lines.push(`- hallmarks: pop-in ${HALLMARK.popAt} s, payoff lands ${plan.events.payoff?.toFixed(1) ?? "none"} s (hop ${plan.events.hop?.toFixed(1) ?? "-"} s), close from ${plan.events.closeStart.toFixed(1)} s`);
  if (plan.events.payoff != null && (plan.events.payoff < 20 || plan.events.payoff > 36)) notes.push(`payoff at ${plan.events.payoff.toFixed(1)} s is outside the 20-36 s window`);
  lines.push("", problems.length ? "## Problems\n\n" + problems.map((p) => `- ${p}`).join("\n") : "No problems.", notes.length ? "\n## Notes\n\n" + notes.map((p) => `- ${p}`).join("\n") : "", "");
  fs.writeFileSync(path.join(out, "verify.md"), lines.join("\n"));
  console.log(lines.join("\n"));
  if (problems.length) throw new Error("verify found problems (out/verify.md)");
}
if (want("verify") && fs.existsSync(mp4)) { const t = performance.now(); await verify(); times.verify = (performance.now() - t) / 1000; } else console.log("- verify: skipped");

// 5. covers
await step("covers", [shortSha, codeSha(), fileHash(path.join(ROOT, "toolkits/pixel-space/tools/short-covers.mjs"))], [path.join(out, "covers", "tiktok.png")], async () => {
  await makeCovers(dir, { at: short.cover?.at });
});

// 6. captions: the on-screen words as .srt (accessibility)
const srtTime = (t) => { const ms = Math.round(t * 1000); const p = (n, w = 2) => String(n).padStart(w, "0"); return `${p(Math.floor(ms / 3600000))}:${p(Math.floor(ms / 60000) % 60)}:${p(Math.floor(ms / 1000) % 60)},${p(ms % 1000, 3)}`; };
await step("captions", [shortSha, fileHash(path.join(dir, "audio", "voice-durations.js"))], [path.join(out, "captions.srt")], async () => {
  let n = 0, s = "";
  // a narrated film's captions are the spoken words (in chunks of about 7 words, timed across each line), so a muted viewer
  // reads the story; a film without a narrator keeps its on-screen words.
  if (plan.voice?.length) {
    for (const v of plan.voice) {
      const w = v.text.split(/\s+/).filter(Boolean), k = Math.max(1, Math.ceil(w.length / 7)), per = Math.ceil(w.length / k);
      for (let i = 0; i < k; i++) {
        const a = v.start + (v.end - v.start) * (i * per) / w.length, e = v.start + (v.end - v.start) * Math.min(w.length, (i + 1) * per) / w.length;
        s += `${++n}\n${srtTime(a)} --> ${srtTime(Math.max(a + 0.4, e))}\n${w.slice(i * per, (i + 1) * per).join(" ")}\n\n`;
      }
    }
    fs.writeFileSync(path.join(out, "captions.srt"), s);
    return;
  }
  for (const b of plan.beats) {
    if (!b.plate?.length) continue;
    const text = b.plate.map((l) => l.replace(/\*/g, "")).join("\n") + (b.src ? `\n(${b.src})` : "");
    s += `${++n}\n${srtTime(b.start)} --> ${srtTime(Math.max(b.start + 0.5, b.end - 0.05))}\n${text}\n\n`;
  }
  fs.writeFileSync(path.join(out, "captions.srt"), s);
});

// 7. publish.md: per-platform drafts from short.publish (validated)
await step("publish", [shortSha], [path.join(dir, "publish.md")], async () => {
  const P = short.publish;
  if (!P) throw new Error("short.js has no `publish` (instagram, tiktok, youtube drafts); write them with the human-voice skill");
  const problems = [];
  const bad = /\b(ai|a\.i\.|artificial|generated|chatgpt|claude|gpt)\b/i;
  const chk = (label, text) => { if (bad.test(text)) problems.push(`${label}: mentions AI`); if (/(link in bio|follow for|comment below|tag a friend|like and subscribe)/i.test(text)) problems.push(`${label}: engagement bait`); };
  const tags = (arr) => arr.map((t) => "#" + t.replace(/^#/, "")).join(" ");
  const md = ["# Publish drafts: " + short.title, "", `Source: ${P.source}`, `Never post from here: the owner approves the batch. No AI mention anywhere (CLAUDE.md). Labels per platform are decided in the batch review (Instagram: "AI info" for code-composed music is an owner decision).`, ""];
  if (P.youtube.title.length >= 40) problems.push(`youtube title is ${P.youtube.title.length} characters (limit under 40)`);
  if (P.instagram.hashtags.length > 5) problems.push("instagram: more than 5 hashtags");
  if (P.tiktok.hashtags.length < 3 || P.tiktok.hashtags.length > 5) problems.push("tiktok: 3-5 hashtags");
  md.push("## Instagram Reels", "", "Cover: `out/covers/instagram.png`", "", P.instagram.caption, "", tags(P.instagram.hashtags), "");
  md.push("## TikTok", "", "Cover frame: `out/covers/tiktok.png`", "", P.tiktok.caption, "", tags(P.tiktok.hashtags), "");
  md.push("## YouTube Shorts", "", "Cover: `out/covers/youtube.png`", "", `Title (${P.youtube.title.length} characters): ${P.youtube.title}`, "", P.youtube.description, "", tags(P.youtube.hashtags || []), "");
  for (const [k, v] of Object.entries({ ig: P.instagram.caption, tt: P.tiktok.caption, ytTitle: P.youtube.title, ytDesc: P.youtube.description })) chk(k, v);
  // Never overwrite hand-written publish notes (full citations, reconstruction notes, cover choices, sendable lines): publish.md is
  // replaced only when it is missing or still carries the marker this step writes; otherwise the draft goes to publish.generated.md.
  const MARK = "<!-- written by short.mjs (publish step); delete this line before editing by hand, or the next run replaces the file -->";
  const pubMd = path.join(dir, "publish.md");
  const handWritten = fs.existsSync(pubMd) && !fs.readFileSync(pubMd, "utf8").includes(MARK);
  const target = handWritten ? path.join(dir, "publish.generated.md") : pubMd;
  fs.writeFileSync(target, [MARK, ...md].join("\n"));
  if (handWritten) console.log(`  publish.md has hand-written content; kept it and wrote ${path.relative(ROOT, target)} (merge by hand)`);
  const tl = spawnSync("python3", [path.join(ROOT, "skills/human-voice/scripts/tells.py"), target], { encoding: "utf8" });
  if (tl.stdout) fs.writeFileSync(path.join(out, "publish-tells.md"), tl.stdout);
  if (problems.length) throw new Error("publish drafts: " + problems.join("; "));
});

// 8. keyframe contact sheet (composited frames, what the render writes)
await step("sheet", [shortSha, codeSha()], [path.join(out, "contact-sheet.png")], async () => {
  const r = spawnSync("node", [path.join(ROOT, "toolkits/pixel-space/tools/short-frames.mjs"), dir, "--every", "2.4", "--cols", "10", "--sheet", "../contact-sheet.png"], { stdio: "inherit" });
  if (r.status !== 0) throw new Error("contact sheet failed");
});

// 9. --clean: free the chunk caches once the master is good
if (A.clean) {
  const vmd = path.join(out, "verify.md");
  const good = fs.existsSync(mp4) && fs.existsSync(vmd) && /No problems\./.test(fs.readFileSync(vmd, "utf8"));
  const cache = path.join(out, ".cache");
  if (!good) console.log("- clean: skipped (no good master: film.mp4 and a verify.md with no problems are required)");
  else if (!fs.existsSync(cache)) console.log("- clean: nothing to remove");
  else {
    const size = spawnSync("du", ["-sk", cache], { encoding: "utf8" }).stdout.split("\t")[0];
    fs.rmSync(cache, { recursive: true, force: true });
    console.log(`- clean: removed out/.cache (${(Number(size) / 1048576).toFixed(2)} GB); film.mp4, covers, sheets and captions kept. The next render starts cold.`);
  }
}

const total = (performance.now() - T0) / 1000;
const rep = fs.existsSync(path.join(out, "render-report.json")) ? JSON.parse(fs.readFileSync(path.join(out, "render-report.json"), "utf8")) : null;
console.log(`\nshort done in ${total.toFixed(0)} s` + (rep ? ` (render ${rep.renderWallS} s on ${rep.workers} workers for ${rep.rendered}/${rep.frames} frames, encode ${rep.encodeS} s)` : "") + ` -> ${path.relative(process.cwd(), mp4)}`);
