// Animatic: one keyframe per beat, held until the next beat, played against
// the narration (pipeline step 7, the gate before the scenes are built).
//
//   node toolkits/pixel-space/tools/animatic.mjs <film-dir>                 # -> out/animatic/animatic.mp4 + beats.md + frames/
//   options: --audio <wav>   (default audio/narration.wav, else audio/mix.wav, else silent with a warning)
//            --no-video      (frames + beats.md only)
//            --max-hold 8    (seconds; longer holds are flagged as static-shot risks)
//            --png-scale 1   --out <dir> (default <film>/out/animatic)
//            --timing draft|<file>  holds from estimated timing (script.md), SILENT,
//                                   default out dir <film>/out/draft/animatic; see ../DRAFT_TIMING.md
//
// Holds start at every beat in audio/timing.json and at every act boundary.
// Each hold shows the film frame shortly after its beat (moved out of a
// transition when the hold allows), labelled with beat, act and time in the
// engine's bitmap font. A beat with no scene yet (no film.js, a film.js that
// does not compile, or a beat past the last sequence's declared end) gets a
// placeholder card with its {visual note} and narration from script.md, so the
// animatic can be cut as soon as the voice exists. The MP4 is the largest
// integer nearest-neighbour upscale that fits 1920x1080 (x4 for 480x270,
// x3 for 640x360; 1080x1920 at x4 for the vertical 270x480), frame-exact: raw frames are piped to ffmpeg, no fonts.

import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";
import { pathToFileURL, fileURLToPath } from "node:url";
import { args } from "../render/load.mjs";
import { selectTiming, timingBanner, draftOut } from "../render/draft-timing.mjs";
import { writePNG } from "../render/png.mjs";
import { compileFilm } from "../runtime/film.js";
import { createTiming } from "../runtime/timing.js";
import { Framebuffer } from "../runtime/framebuffer.js";
import { Surface } from "../runtime/surface.js";
import { definePalette } from "../runtime/palette.js";
import "../kit/fonts/index.js";

const OUT_W = 1920;
const OUT_H = 1080;

// ---------------------------------------------------------------- pure helpers

/** Largest integer scale of w x h that fits maxW x maxH (at least 1). */
export function fitScale(w, h, maxW = OUT_W, maxH = OUT_H) {
  return Math.max(1, Math.min(Math.floor(maxW / w), Math.floor(maxH / h)));
}

/** 75.4 -> "1:15.40" */
export function fmtTime(t) {
  const cs = Math.round(Math.max(0, t) * 100);
  const m = Math.floor(cs / 6000);
  const s = (cs % 6000) / 100;
  return `${m}:${s.toFixed(2).padStart(5, "0")}`;
}

/**
 * Per-beat notes from script.md (mirrors lint_script.py beat_table): the
 * {visual notes} (not {pause Ns}) and spoken text between [bN] and the next
 * beat, the `label: X` parts of notes, and the act the beat sits in.
 * Returns { b1: { notes: [..], labels: [..], text, act: { n, title } | null } }.
 */
export function beatNotes(md) {
  const start = md.search(/^##\s+Narration\s*$/m);
  if (start < 0) return {};
  let body = md.slice(start).split("\n").slice(1).join("\n");
  const next = body.search(/^##\s+/m);
  if (next >= 0) body = body.slice(0, next);
  body = body.replace(/<!--[\s\S]*?-->/g, " ");
  const out = {};
  let act = null;
  // Walk act lines and beat markers in file order.
  const re = /^\s*\[act:(\d+)\s+"([^"]*)"\]\s*$|\[(b\d+[a-z]?)\]/gm;
  const marks = [];
  for (let m; (m = re.exec(body)); ) marks.push({ i: m.index, end: m.index + m[0].length, act: m[1] != null ? { n: Number(m[1]), title: m[2] } : null, beat: m[3] });
  marks.forEach((mk, k) => {
    if (mk.act) {
      act = mk.act;
      return;
    }
    const seg = body.slice(mk.end, k + 1 < marks.length ? marks[k + 1].i : body.length);
    const notes = [...seg.matchAll(/\{([^{}]*)\}/g)].map((x) => x[1].trim()).filter((n) => n && !/^pause\s+[\d.]+\s*s$/i.test(n));
    const labels = [];
    const visual = [];
    for (const n of notes) {
      const parts = n.split(/\s*·\s*/);
      for (const p of parts) {
        const l = /^label:\s*(.+)$/i.exec(p);
        if (l) labels.push(l[1].trim());
        else if (p) visual.push(p);
      }
    }
    const text = seg
      .replace(/\{[^{}]*\}/g, " ")
      .replace(/\[c\d+(?:\s*,\s*c?\d+)*\]/g, " ")
      .replace(/\s+/g, " ")
      .trim();
    out[mk.beat] = { notes: visual, labels, text, act };
  });
  return out;
}

/** Acts as [{ n, title, t, beat }] sorted by time, from timing.acts or the script's act lines. */
export function actsOf(timingJson, notes = {}) {
  const beats = timingJson.beats || {};
  // voiceover.mjs writes { n, title, beat, t }; runtime/timing.js documents { at, title }.
  let acts = Object.entries(timingJson.acts || {}).map(([key, a]) => {
    const beat = a.beat ?? a.at;
    return { n: a.n ?? Number(key.replace(/\D/g, "")), title: a.title || "", beat, t: a.t ?? beats[beat] ?? 0 };
  });
  if (!acts.length) {
    const seen = new Map();
    for (const [b, info] of Object.entries(notes)) if (info.act && !seen.has(info.act.n) && b in beats) seen.set(info.act.n, { ...info.act, beat: b, t: beats[b] });
    acts = [...seen.values()];
  }
  return acts.sort((a, b) => a.t - b.t || a.n - b.n);
}

/**
 * Holds on a frame grid: one per distinct beat frame and act boundary, each
 * running to the next. Beats on the same frame share a hold ("b4+b5"). An
 * act boundary with no beat of its own shorter than minHold, or the lead-in
 * before the first beat, merges into the hold after it.
 * Returns [{ beats: [ids], act, f0, f1, t0, t1, dur }].
 */
export function buildHolds({ beats = {}, acts = [], duration, fps = 30, minHold = 0.75 }) {
  const total = Math.max(1, Math.round(duration * fps));
  const marks = new Map(); // frame -> { beats, act }
  const at = (f) => {
    f = Math.min(Math.max(0, f), total - 1);
    if (!marks.has(f)) marks.set(f, { beats: [], acts: [] });
    return marks.get(f);
  };
  const ordered = Object.entries(beats).sort((a, b) => a[1] - b[1]);
  for (const [id, t] of ordered) at(Math.round(t * fps)).beats.push(id);
  for (const a of acts) at(Math.round(a.t * fps)).acts.push(a);
  at(0);
  const frames = [...marks.keys()].sort((a, b) => a - b);
  let holds = frames.map((f, i) => ({ f0: f, f1: i + 1 < frames.length ? frames[i + 1] : total, ...marks.get(f) }));
  // Merge beat-less holds forward when short (or when they are the lead-in at 0).
  const merged = [];
  for (let i = 0; i < holds.length; i++) {
    const h = holds[i];
    const nxt = holds[i + 1];
    if (!h.beats.length && nxt && (h.f1 - h.f0 < minHold * fps || (h.f0 === 0 && !h.acts.length))) {
      nxt.f0 = h.f0;
      nxt.acts = [...h.acts, ...nxt.acts];
      continue;
    }
    merged.push(h);
  }
  holds = merged;
  let act = null;
  return holds.map((h) => {
    if (h.acts.length) act = h.acts[h.acts.length - 1];
    return { beats: h.beats, act, actStart: h.acts.length > 0, f0: h.f0, f1: h.f1, t0: h.f0 / fps, t1: h.f1 / fps, dur: (h.f1 - h.f0) / fps };
  });
}

/**
 * Frame to show for a hold [f0, f1): `lead` frames after its start (the
 * change has begun), at most its middle; moved after (or else before) a
 * transition window [{ f0, f1 }] that it lands in, if that stays in the hold.
 */
export function pickFrame(hold, transitions = [], fps = 30, lead = 0.5) {
  const { f0, f1 } = hold;
  let f = Math.min(f0 + Math.round(lead * fps), f0 + Math.floor((f1 - f0 - 1) / 2));
  f = Math.max(f0, f);
  const tr = transitions.find((x) => f >= x.f0 && f < x.f1);
  if (tr) {
    if (tr.f1 < f1) f = tr.f1;
    else if (tr.f0 - 1 >= f0) f = tr.f0 - 1;
  }
  return f;
}

/**
 * Transition windows as frames [f0, f1), using the same test as
 * renderFrame (t >= t0 && t < t1), so a window starting mid-frame is exact.
 */
export function transitionFrames(transitions, fps = 30) {
  const first = (t) => {
    let f = Math.max(0, Math.ceil(t * fps) - 1);
    while (f / fps < t) f++;
    return f;
  };
  return transitions.map((x) => ({ f0: first(x.t0), f1: first(x.t1) }));
}

/** Declared coverage [start, end) of a film's sequences (end Infinity unless the last sequence states one). */
export function coverage(spans) {
  if (!spans.length) return [0, 0];
  const last = spans[spans.length - 1];
  return [Math.min(spans[0][0], 0), last[1] ?? Infinity];
}

/** Greedy word wrap with a measure(str) -> px function; returns lines. */
export function wrapText(str, maxW, measure) {
  const lines = [];
  let cur = "";
  for (const word of String(str).split(/\s+/).filter(Boolean)) {
    const tryLine = cur ? `${cur} ${word}` : word;
    if (!cur || measure(tryLine) <= maxW) cur = tryLine;
    else {
      lines.push(cur);
      cur = word;
    }
  }
  if (cur) lines.push(cur);
  return lines;
}

/** beats.md: one row per hold, long holds flagged. */
export function beatsTable(rows, { maxHold = 8, title = "", meta = [] } = {}) {
  const long = rows.filter((r) => r.dur > maxHold + 1e-9);
  const out = [`# Animatic: ${title}`, "", ...meta.map((m) => `- ${m}`)];
  out.push(`- Holds: ${rows.length}; placeholders (no scene yet): ${rows.filter((r) => r.placeholder).length}; holds over ${maxHold} s: ${long.length}${long.length ? ` (${long.map((r) => r.label).join(", ")})` : ""}`);
  out.push("", "| beat | act | t start | t end | duration | sequence id | frame file | frame t | flag |", "|---|---|---|---|---|---|---|---|---|");
  for (const r of rows) {
    const flag = [r.dur > maxHold + 1e-9 ? `**static risk: ${r.dur.toFixed(1)} s hold**` : "", r.flag || ""].filter(Boolean).join("; ");
    out.push(`| ${r.label} | ${r.act ?? "-"} | ${r.t0.toFixed(2)} | ${r.t1.toFixed(2)} | ${r.dur.toFixed(2)} | ${r.seq} | ${r.file} | ${r.placeholder ? "-" : r.tf.toFixed(2)} | ${flag} |`);
  }
  return out.join("\n") + "\n";
}

// ---------------------------------------------------------------- drawing

const PAL = definePalette({ K: "#0d0b1a", N: "#17142b", n: "#2a2550", m: "#7c7891", w: "#e8e6f0", Y: "#ffcf4a", R: "#ff6b5a" }, "animatic");

function drawLabel(fb, text, progress) {
  const g = new Surface(fb, PAL);
  const m = g.measure(text, { font: "silkscreen" });
  g.rect(0, 0, m.w + 6, 11, "K");
  g.text(text, 3, 1, { font: "silkscreen", color: "w" });
  // Film position strip along the bottom: elapsed in Y, this hold in w.
  const y = fb.h - 2;
  const x0 = Math.round(progress[0] * fb.w);
  const x1 = Math.max(x0 + 1, Math.round(progress[1] * fb.w));
  g.rect(0, y, fb.w, 2, "K");
  g.rect(0, y, x0, 2, "Y");
  g.rect(x0, y, x1 - x0, 2, "w");
}

function drawPlaceholder(fb, { label, actLine, notes, labels, text, reason }) {
  const g = new Surface(fb, PAL);
  const W = fb.w;
  const H = fb.h;
  g.rect(0, 0, W, H, "N");
  g.dither(0, 0, W, H, "N", "K");
  g.rect(10, 16, W - 20, H - 26, "N");
  g.frame(10, 16, W - 20, H - 26, "n");
  g.text("NO SCENE YET", W - 20, 22, { font: "silkscreen", color: "Y", align: "right" });
  g.text(reason, W - 20, 33, { font: "silkscreen", color: "m", align: "right" });
  g.text(label, 20, 20, { font: "vt323", color: "w" });
  let y = 50;
  if (actLine) {
    g.text(actLine, 20, y, { font: "pixelify", color: "m" });
    y += 16;
  }
  const maxW = W - 40;
  const measure = (s) => g.measure(s, { font: "pixelify" }).w;
  const note = notes.length ? notes.join(" / ") : "(no visual note in script.md)";
  for (const line of wrapText(note, maxW, measure).slice(0, 7)) {
    g.text(line, 20, y, { font: "pixelify", color: notes.length ? "w" : "m" });
    y += 12;
  }
  for (const l of labels.slice(0, 2)) {
    y += 2;
    g.text(`LABEL: ${l}`, 20, y, { font: "silkscreen", color: "Y" });
    y += 11;
  }
  if (text) {
    y = Math.max(y + 8, H - 14 - 12 * 4);
    g.rect(20, y - 5, maxW, 1, "n");
    let lines = wrapText(`"${text}"`, maxW, measure);
    if (lines.length > 4) lines = [...lines.slice(0, 3), lines[3].replace(/\s*\S*$/, "") + " ..."];
    for (const line of lines) {
      g.text(line, 20, y, { font: "pixelify", color: "m" });
      y += 12;
    }
  }
}

// ---------------------------------------------------------------- main

function ffmpeg(argv, feed) {
  return new Promise((resolve, reject) => {
    const p = spawn("ffmpeg", argv, { stdio: [feed ? "pipe" : "ignore", "ignore", "pipe"] });
    let err = "";
    p.stderr.on("data", (d) => (err += d));
    let closed = false;
    p.on("error", reject);
    p.on("close", (code) => {
      closed = true;
      p.stdin?.emit("drain"); // release a writer waiting on a dead pipe
      code === 0 ? resolve() : reject(new Error(`ffmpeg exited ${code}: ${err.slice(-2000)}`));
    });
    if (feed) {
      p.stdin.on("error", () => {}); // EPIPE when ffmpeg dies early: the close handler reports why
      feed(p.stdin, () => closed).then(() => p.stdin.end(), reject);
    }
  });
}

async function loadAnimaticFilm(dir, timing = null) {
  const timingSel = selectTiming(dir, timing);
  const timingJson = timingSel.json;
  const filmFile = path.join(dir, "film.js");
  let def = null;
  let film = null;
  let problem = null;
  if (!fs.existsSync(filmFile)) problem = "no film.js";
  else {
    try {
      def = (await import(pathToFileURL(filmFile).href)).default;
      film = compileFilm(def, timingJson);
    } catch (e) {
      problem = `film.js does not compile: ${e.message.split("\n")[0]}`;
      film = null;
    }
  }
  return { timingJson, timingSel, def, film, problem };
}

async function main() {
  const A = args();
  const dir = A._[0] && path.resolve(A._[0]);
  if (!dir) {
    console.error("usage: node toolkits/pixel-space/tools/animatic.mjs <film-dir> [--audio f.wav] [--no-video] [--max-hold 8] [--png-scale 1] [--out dir]");
    process.exit(2);
  }
  const slug = path.basename(dir);
  const { timingJson, timingSel, def, film, problem } = await loadAnimaticFilm(dir, A.timing);
  const banner = timingBanner(timingSel);
  if (banner) console.log(banner);
  if (banner && A.audio) throw new Error("--audio with --timing: audio cannot be synced to estimated timing; draft animatics are silent");
  if (problem) console.warn(`warning: ${problem}; every hold is a placeholder card`);
  const fps = film?.fps || def?.fps || 30;
  const [W, H] = film ? [film.W, film.H] : def?.size || [480, 270];
  const timing = film?.timing || createTiming(timingJson, { fps });
  const duration = film?.duration ?? timing.duration;
  const scriptFile = path.join(dir, "script.md");
  const notes = fs.existsSync(scriptFile) ? beatNotes(fs.readFileSync(scriptFile, "utf8")) : {};
  const acts = actsOf(timingJson, notes);
  const holds = buildHolds({ beats: timingJson.beats || {}, acts, duration, fps });
  const maxHold = Number(A["max-hold"] || 8);

  // Declared sequence spans (a partial film ends where its last sequence says).
  let cover = [0, 0];
  if (film) {
    const spans = def.sequences.map((s) => [timing.resolve(s.span[0]), s.span[1] != null ? timing.resolve(s.span[1]) : null]);
    cover = coverage(spans);
  }
  const trFrames = film ? transitionFrames(film.transitions, fps) : [];

  const outDir = path.resolve(A.out || (banner ? draftOut(dir, "animatic") : path.join(dir, "out", "animatic")));
  const framesDir = path.join(outDir, "frames");
  fs.rmSync(framesDir, { recursive: true, force: true });
  fs.mkdirSync(framesDir, { recursive: true });
  const pngScale = Number(A["png-scale"] || 1);
  const totalFrames = holds.length ? holds[holds.length - 1].f1 : 1;

  const rows = [];
  const images = [];
  holds.forEach((h, i) => {
    const label = h.beats.length ? h.beats.join("+") : h.act ? `act ${h.act.n}` : "lead-in";
    const actLabel = h.act ? `${h.act.n}${h.actStart ? " (start)" : ""}` : null;
    const fb = new Framebuffer(W, H);
    let f = pickFrame(h, trFrames, fps);
    const covered = film && h.t0 >= cover[0] - 1e-9 && h.t0 < cover[1];
    let seq = "-";
    let flag = "";
    if (covered) {
      f = Math.min(f, Math.max(h.f0, Math.ceil(cover[1] * fps) - 1));
      film.renderFrame(fb, f);
      seq = film.sequencesAt(f).join(" > ");
      const later = film.sequences.filter((s) => s.start > f / fps && s.start < h.t1).map((s) => s.id);
      if (later.length) seq += ` (then ${later.join(", ")})`;
      if (trFrames.some((x) => f >= x.f0 && f < x.f1)) flag = "frame is mid-transition";
    } else {
      const info = h.beats.map((b) => notes[b]).filter(Boolean);
      drawPlaceholder(fb, {
        label,
        actLine: h.act ? `Act ${h.act.n}: ${h.act.title}` : "",
        notes: info.flatMap((x) => x.notes),
        labels: info.flatMap((x) => x.labels),
        text: info.map((x) => x.text).join(" "),
        reason: film ? "PAST THE LAST SEQUENCE" : problem.startsWith("no film") ? "NO FILM.JS" : "FILM.JS FAILS",
      });
      seq = "(placeholder)";
      flag = h.beats.some((b) => !notes[b]?.notes.length) ? "no visual note" : "";
    }
    const actText = h.act ? ` · ACT ${h.act.n} ${h.act.title.length > 22 ? h.act.title.slice(0, 21) + "…" : h.act.title}` : "";
    drawLabel(fb, `${banner ? "DRAFT · " : ""}${label.toUpperCase()}${actText} · ${fmtTime(h.t0)}–${fmtTime(h.t1)}`, [h.f0 / totalFrames, h.f1 / totalFrames]);
    const file = `h${String(i + 1).padStart(3, "0")}-${label.replace(/[^a-z0-9+]+/gi, "-")}.png`;
    writePNG(path.join(framesDir, file), W, H, fb.bytes(), pngScale);
    images.push({ fb, n: h.f1 - h.f0 });
    rows.push({ label, act: actLabel, t0: h.t0, t1: h.t1, dur: h.dur, seq, file: `frames/${file}`, tf: f / fps, placeholder: !covered, flag });
  });

  // Audio: the narration (the animatic is judged against the voice), else the mix.
  if (A.audio && !fs.existsSync(path.resolve(String(A.audio)))) throw new Error(`--audio ${A.audio}: no such file`);
  const cands = A.audio ? [path.resolve(String(A.audio))] : [path.join(dir, "audio", "narration.wav"), path.join(dir, "audio", "mix.wav")];
  const audio = banner ? null : cands.find((p) => fs.existsSync(p)) || null;
  if (!audio && !banner && !A["no-video"]) console.warn("warning: no audio/narration.wav or audio/mix.wav; the animatic is silent");

  // Portrait canvases (the 270x480 Shorts size) go in a 1080x1920 frame.
  const [FW, FH] = H > W ? [OUT_H, OUT_W] : [OUT_W, OUT_H];
  const k = fitScale(W, H, FW, FH);
  const meta = [
    ...(banner ? [`**${banner}** Hold lengths are estimates; judge order and pictures, not sync.`] : []),
    `Film: ${slug} (${W}x${H}, ${fps} fps), ${fmtTime(duration)} (${totalFrames} frames)${banner ? ", **draft estimated timing**" : timing.synthetic ? ", **synthetic timing**" : ""}`,
    `Scenes: ${film ? `${film.sequences.length} sequence${film.sequences.length === 1 ? "" : "s"}, declared to ${Number.isFinite(cover[1]) ? fmtTime(cover[1]) : "the end"}` : problem}`,
    `Video: ${A["no-video"] ? "not written (--no-video)" : `animatic.mp4, ${W * k}x${H * k} (x${k}) in ${FW}x${FH}`}; audio: ${audio ? path.relative(dir, audio) : "none (silent)"}`,
  ];
  fs.writeFileSync(path.join(outDir, "beats.md"), beatsTable(rows, { maxHold, title: slug, meta }));

  if (!A["no-video"]) {
    const out = path.join(outDir, "animatic.mp4");
    const argv = ["-hide_banner", "-loglevel", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgba", "-s", `${W}x${H}`, "-r", String(fps), "-i", "pipe:0"];
    if (audio) argv.push("-i", audio);
    argv.push(
      "-vf",
      `scale=${W * k}:${H * k}:flags=neighbor:out_color_matrix=bt709:out_range=tv,pad=${FW}:${FH}:(ow-iw)/2:(oh-ih)/2:color=black,format=yuv420p,` +
        `setparams=color_primaries=bt709:color_trc=bt709:colorspace=bt709:range=tv`,
      "-c:v", "libx264", "-preset", "veryfast", "-tune", "stillimage", "-crf", "18", "-pix_fmt", "yuv420p",
      "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-color_range", "tv",
      "-map", "0:v",
    );
    if (audio) argv.push("-map", "1:a", "-c:a", "aac", "-b:a", "192k", "-ar", "48000");
    argv.push("-t", String(totalFrames / fps), "-movflags", "+faststart", out);
    await ffmpeg(argv, async (stdin, closed) => {
      for (const { fb, n } of images) {
        const buf = Buffer.from(fb.bytes());
        for (let j = 0; j < n && !closed(); j++) if (!stdin.write(buf)) await new Promise((r) => stdin.once("drain", r));
      }
    });
    console.log(`video -> ${path.relative(process.cwd(), out)} (${W * k}x${H * k} x${k}, ${fmtTime(totalFrames / fps)}, audio: ${audio ? path.relative(dir, audio) : "none"})`);
  }
  const long = rows.filter((r) => r.dur > maxHold + 1e-9);
  console.log(
    `${slug}: ${rows.length} holds (${rows.filter((r) => r.placeholder).length} placeholders, ${long.length} over ${maxHold} s), ` +
      `frames -> ${path.relative(process.cwd(), framesDir)}/, table -> ${path.relative(process.cwd(), path.join(outDir, "beats.md"))}`,
  );
  for (const r of long) console.log(`  static risk: ${r.label} holds ${r.dur.toFixed(1)} s (${r.t0.toFixed(2)}-${r.t1.toFixed(2)})`);
}

if (process.argv[1] && (await import("node:fs")).realpathSync(path.resolve(process.argv[1])) === fileURLToPath(import.meta.url)) {
  main().catch((e) => {
    console.error(e.stack || e);
    process.exit(1);
  });
}
