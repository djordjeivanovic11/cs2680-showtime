// Mix a film's audio: narration (lead) + music cues + ambience beds + spot SFX -> audio/mix.wav.
//
//   node skills/score-and-sfx/scripts/mix.mjs films/<channel>/<slug>
//
// Everything is placed from the compiled film, so picture and sound share one clock:
//   - narration.wav starts at 0 (its timeline is timing.json's, pauses included);
//   - music cues span their resolved cues, with fades and crossfades;
//   - each bed covers its sequence and crossfades across that boundary's transition;
//   - each spot effect lands on its scene event (align "peak" puts the loudest
//     sample on the event, for impacts).
// Music and beds are ducked under the voice by gain automation built from the word
// timestamps (sound-design.md: attack ~200 ms before a phrase, release ~600 ms after,
// gaps under 1.5 s stay down). The sum is mastered with two-pass loudnorm to -14 LUFS
// integrated and about -1.5 dBTP, at 48 kHz stereo. render.mjs then muxes mix.wav.

import fs from "node:fs";
import path from "node:path";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { fileURLToPath, pathToFileURL } from "node:url";
import { readSound, resolvePlan } from "./sound.mjs";

const run = promisify(execFile);
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
export const SR = 48000;
const dbToGain = (db) => Math.pow(10, db / 20);

/** Merge words into phrases; gaps shorter than mergeGap stay inside one phrase. */
export function phrases(words, mergeGap) {
  const out = [];
  for (const w of words) {
    const last = out[out.length - 1];
    if (last && w.start - last.end < mergeGap) last.end = Math.max(last.end, w.end);
    else out.push({ start: w.start, end: w.end });
  }
  return out;
}

/** Per-sample gain: 1 in the clear, dbToGain(db) under each phrase, with linear ramps. */
export function duckEnvelope(n, sr, words, { db, attack, release, mergeGap }) {
  const env = new Float32Array(n).fill(1);
  const low = dbToGain(db);
  for (const p of phrases(words, mergeGap)) {
    const a0 = Math.max(0, Math.round((p.start - attack) * sr));
    const a1 = Math.round(p.start * sr);
    const r0 = Math.round(p.end * sr);
    const r1 = Math.min(n, Math.round((p.end + release) * sr));
    for (let i = a0; i < Math.min(a1, n); i++) env[i] = Math.min(env[i], 1 + (low - 1) * ((i - a0) / Math.max(1, a1 - a0)));
    for (let i = Math.max(0, a1); i < Math.min(r0, n); i++) env[i] = Math.min(env[i], low);
    for (let i = Math.max(0, r0); i < r1; i++) env[i] = Math.min(env[i], low + (1 - low) * ((i - r0) / Math.max(1, r1 - r0)));
  }
  return env;
}

/** A gain ramp over [t0, t1] (seconds) from g0 to g1, as a function of sample index. */
export function ramps(points, sr) {
  // points: [[t, gain], ...] sorted by t; linear between, flat outside
  return (i) => {
    const t = i / sr;
    if (t <= points[0][0]) return points[0][1];
    for (let k = 1; k < points.length; k++) {
      const [ta, ga] = points[k - 1];
      const [tb, gb] = points[k];
      if (t <= tb) return tb === ta ? gb : ga + (gb - ga) * ((t - ta) / (tb - ta));
    }
    return points[points.length - 1][1];
  };
}

/** Index of the loudest sample (for transient alignment). */
export function peakIndex(src) {
  let best = 0;
  let idx = 0;
  for (let i = 0; i < src.L.length; i++) {
    const v = Math.max(Math.abs(src.L[i]), Math.abs(src.R[i]));
    if (v > best) (best = v), (idx = i);
  }
  return idx;
}

/** Repeat a loop to n samples, crossfading each seam over xf samples. */
export function loopTo(src, n, xf) {
  const L = new Float32Array(n);
  const R = new Float32Array(n);
  const len = src.L.length;
  if (!len) return { L, R };
  xf = Math.min(xf, Math.floor(len / 4));
  const step = len - xf;
  for (let start = 0; start < n; start += step) {
    for (let j = 0; j < len && start + j < n; j++) {
      let g = 1;
      if (start > 0 && j < xf) g = j / xf; // fade in over the seam
      if (j >= len - xf && start + step < n) g = Math.min(g, (len - j) / xf); // fade out into the next pass
      L[start + j] += src.L[j] * g;
      R[start + j] += src.R[j] * g;
    }
  }
  return { L, R };
}

/** Add src into dst starting at sample `at`, times gain(i) for dst index i. */
export function addInto(dst, src, at, gain) {
  const n = dst.L.length;
  const from = Math.max(0, -at);
  for (let j = from; j < src.L.length; j++) {
    const i = at + j;
    if (i >= n) break;
    const g = typeof gain === "function" ? gain(i) : gain;
    dst.L[i] += src.L[j] * g;
    dst.R[i] += src.R[j] * g;
  }
}

export async function decode(file, sr = SR) {
  const { stdout } = await run("ffmpeg", ["-v", "error", "-i", file, "-f", "f32le", "-ac", "2", "-ar", String(sr), "-"],
    { encoding: "buffer", maxBuffer: 2 ** 31 });
  const all = new Float32Array(stdout.buffer, stdout.byteOffset, Math.floor(stdout.length / 4));
  const L = new Float32Array(all.length / 2);
  const R = new Float32Array(all.length / 2);
  for (let i = 0; i < L.length; i++) (L[i] = all[2 * i]), (R[i] = all[2 * i + 1]);
  return { L, R };
}

export function writeWavF32(file, { L, R }, sr = SR) {
  const n = L.length;
  const inter = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) (inter[2 * i] = L[i]), (inter[2 * i + 1] = R[i]);
  const data = Buffer.from(inter.buffer); // little-endian on every platform we run
  const h = Buffer.alloc(44);
  h.write("RIFF", 0);
  h.writeUInt32LE(36 + data.length, 4);
  h.write("WAVEfmt ", 8);
  h.writeUInt32LE(16, 16);
  h.writeUInt16LE(3, 20); // IEEE float
  h.writeUInt16LE(2, 22);
  h.writeUInt32LE(sr, 24);
  h.writeUInt32LE(sr * 8, 28);
  h.writeUInt16LE(8, 32);
  h.writeUInt16LE(32, 34);
  h.write("data", 36);
  h.writeUInt32LE(data.length, 40);
  fs.writeFileSync(file, Buffer.concat([h, data]));
}

export async function measure(file) {
  const { stderr } = await run("ffmpeg", ["-hide_banner", "-nostats", "-i", file, "-af", "ebur128=peak=true", "-f", "null", "-"],
    { maxBuffer: 1 << 26 });
  const s = stderr.slice(stderr.lastIndexOf("Summary:"));
  const lufs = Number(/I:\s+(-?[\d.]+) LUFS/.exec(s)?.[1]);
  const tp = Number(/Peak:\s+(-?[\d.]+) dBFS/.exec(s)?.[1]);
  return { lufs, truePeak: tp };
}

async function loudnormPass1(file, base) {
  const { stderr } = await run("ffmpeg", ["-hide_banner", "-nostats", "-i", file, "-af", `${base}:print_format=json`, "-f", "null", "-"],
    { maxBuffer: 1 << 26 });
  return JSON.parse(stderr.slice(stderr.lastIndexOf("{"), stderr.lastIndexOf("}") + 1));
}

/** Two-pass loudnorm, kept LINEAR (one gain for the whole film). When the gain to reach the target would
 *  push the true peak over the ceiling (narration peaks: a peak-to-loudness ratio above ~12.5 dB),
 *  loudnorm silently switches to its dynamic AGC mode; instead, apply the gain and a look-ahead limiter
 *  first, so only the few voice transients over the ceiling are shaved and the second pass stays linear. */
export async function master(pre, out, { lufs, true_peak }) {
  const base = `loudnorm=I=${lufs}:TP=${true_peak}:LRA=11`;
  let src = pre;
  let m = await loudnormPass1(src, base);
  let limited = null;
  const fits = (x) => Number(x.input_tp) + (lufs - Number(x.input_i)) <= true_peak - 0.1;
  if (!fits(m)) {
    limited = pre.replace(/\.wav$/, "-limited.wav");
    const first = m;
    // alimiter is a sample-peak limiter: leave room for inter-sample peaks, and go lower if it is not enough
    for (const below of [1.5, 2.5, 3.5]) {
      const ceiling = Math.pow(10, (true_peak - below) / 20);
      let gain = lufs - Number(first.input_i);
      for (let k = 0; k < 3; k++) { // the limiter costs a little loudness: correct the gain
        await run("ffmpeg", ["-v", "error", "-y", "-i", pre, "-af",
          `volume=${gain.toFixed(2)}dB,alimiter=limit=${ceiling.toFixed(4)}:attack=5:release=60:level=disabled:asc=1`, "-c:a", "pcm_f32le", limited]);
        m = await loudnormPass1(limited, base);
        if (Math.abs(lufs - Number(m.input_i)) < 0.15) break;
        gain += lufs - Number(m.input_i);
      }
      if (fits(m)) break;
    }
    src = limited;
  }
  const second = `${base}:measured_I=${m.input_i}:measured_TP=${m.input_tp}:measured_LRA=${m.input_lra}:measured_thresh=${m.input_thresh}:offset=${m.target_offset}:linear=true:print_format=json`;
  const { stderr } = await run("ffmpeg", ["-hide_banner", "-nostats", "-y", "-i", src, "-af", second, "-ar", String(SR), "-c:a", "pcm_s24le", out], { maxBuffer: 1 << 26 });
  if (limited) fs.unlinkSync(limited);
  const m2 = JSON.parse(stderr.slice(stderr.lastIndexOf("{"), stderr.lastIndexOf("}") + 1));
  return { ...m, limited: !!limited, normalization: m2.normalization_type };
}

/** Integrated loudness of a source file (LUFS); short or very quiet files fall back to RMS dBFS. */
export async function sourceLoudness(file) {
  const { lufs } = await measure(file);
  if (Number.isFinite(lufs) && lufs > -69) return lufs;
  const { stderr } = await run("ffmpeg", ["-hide_banner", "-nostats", "-i", file, "-af", "astats=measure_perchannel=none", "-f", "null", "-"],
    { maxBuffer: 1 << 26 });
  const rms = Number(/RMS level dB:\s+(-?[\d.]+)/.exec(stderr)?.[1]);
  return Number.isFinite(rms) ? rms : -30;
}

/** Linear gain that puts a source `levelDb` relative to the voice. */
export const relGain = (voiceLufs, levelDb, srcLufs) => dbToGain(voiceLufs + levelDb - srcLufs);

/** Build the mix in memory. `sources` maps file -> {L,R} (decoded); `loud` = { voice, files: {file: LUFS} }.
 *  Levels in sound.json are relative to the voice, so the same numbers work for any source loudness. */
export function buildMix(film, plan, sound, sources, narration, loud, { duck = true } = {}) {
  const n = Math.ceil(film.duration * SR);
  const out = { L: new Float32Array(n), R: new Float32Array(n) };
  // a no-narration short (timing from the beat sheet) has plate words, not speech: nothing to duck under
  const words = duck ? film.timing.words || [] : [];
  const placed = [];

  addInto(out, narration, 0, 1);
  placed.push({ layer: "narration", at: 0, len: narration.L.length / SR });

  const musicDuck = duckEnvelope(n, SR, words, { db: sound.duck.music_db, attack: sound.duck.attack, release: sound.duck.release, mergeGap: sound.duck.merge_gap });
  plan.music.forEach((m, k) => {
    const src = sources[m.file];
    const next = plan.music[k + 1];
    const tailEnd = next && Math.abs(next.start - m.end) < 0.05 ? m.end + m.xfade : m.end + m.fade_out;
    const inEnd = k > 0 && Math.abs(plan.music[k - 1].end - m.start) < 0.05 ? m.start + plan.music[k - 1].xfade : m.start + m.fade_in;
    // a cue that runs to the end of the film fades out before the last frame, never after it
    const endAt = Math.min(tailEnd, film.duration);
    const fadeFrom = tailEnd > film.duration ? Math.max(inEnd, film.duration - m.fade_out) : m.end;
    const shape = ramps([[m.start, 0], [inEnd, 1], [fadeFrom, 1], [endAt, 0]], SR);
    const g = relGain(loud.voice, m.level_db, loud.files[m.file]);
    // dips are in film time; addInto's index is film time too (src placed at m.start)
    const dipShapes = (m.dips || []).map((d) => {
      const low = 10 ** (d.db / 20);
      return ramps([[d.from - d.ramp, 1], [d.from, low], [d.to, low], [d.to + d.ramp, 1]], SR);
    });
    const dip = dipShapes.length ? (i) => dipShapes.reduce((p, f) => p * f(i), 1) : () => 1;
    addInto(out, src, Math.round(m.start * SR), (i) => g * shape(i) * dip(i) * musicDuck[i]);
    placed.push({ layer: "music", id: m.id, at: m.start, until: endAt, src: loud.files[m.file],
                  gap: m.level_db, speech: m.level_db + sound.duck.music_db });
  });

  const bedDuck = duckEnvelope(n, SR, words, { db: sound.duck.bed_db, attack: sound.duck.attack, release: sound.duck.release, mergeGap: sound.duck.merge_gap });
  // Consecutive sequences with the same bed (same library item and level) joined by a hard cut play as ONE
  // continuous run: the loop keeps its phase and there is no fade to silence at each cut.
  const runs = [];
  const bedsInOrder = plan.beds.map((b) => ({ ...b, i: film.sequences.findIndex((s) => s.id === b.seq) })).sort((a, b) => a.i - b.i);
  for (const b of bedsInOrder) {
    const prev = runs[runs.length - 1];
    if (prev && prev.lib === b.lib && prev.level_db === b.level_db && prev.last === b.i - 1 && !film.transitions.some((t) => t.i === b.i)) {
      prev.last = b.i;
      prev.seqs.push(b.seq);
    } else runs.push({ ...b, first: b.i, last: b.i, seqs: [b.seq] });
  }
  for (const b of runs) {
    const enter = film.transitions.find((t) => t.i === b.first);
    const leave = film.transitions.find((t) => t.i === b.last + 1);
    const bStart = film.sequences[b.first].start;
    const bEnd = film.sequences[b.last].end;
    const fi = enter ? [enter.t0, enter.t1] : [bStart, bStart + 0.1];
    const last = b.last === film.sequences.length - 1;
    const fo = leave ? [leave.t0, leave.t1] : last ? [Math.max(bStart, film.duration - 1.5), film.duration] : [bEnd - 0.1, bEnd];
    const start = Math.max(0, fi[0]);
    const len = Math.ceil((fo[1] - start) * SR);
    const file = plan.library.find((l) => l.id === b.lib).file;
    const looped = loopTo(sources[file], len, Math.round(0.5 * SR));
    const shape = ramps([[fi[0], b.first === 0 ? 1 : 0], [fi[1], 1], [fo[0], 1], [fo[1], 0]], SR);
    const g = relGain(loud.voice, b.level_db, loud.files[file]);
    addInto(out, looped, Math.round(start * SR), (k) => g * shape(k) * bedDuck[k]);
    const seqLabel = b.seqs.length > 1 ? `${b.seqs[0]} … ${b.seqs[b.seqs.length - 1]} (${b.seqs.length} seqs)` : b.seq;
    placed.push({ layer: "bed", id: b.lib, seq: seqLabel, at: start, until: fo[1], src: loud.files[file],
                  gap: b.level_db, speech: b.level_db + sound.duck.bed_db });
  }

  for (const s of plan.sfx) {
    const file = plan.library.find((l) => l.id === s.lib).file;
    const src = sources[file];
    const shift = s.align === "peak" ? peakIndex(src) : 0;
    const at = Math.round(s.t * SR) - shift;
    addInto(out, src, at, relGain(loud.voice, s.level_db, loud.files[file]));
    placed.push({ layer: "sfx", id: s.name, lib: s.lib, event: s.t, at: at / SR, align: s.align, src: loud.files[file], gap: s.level_db });
  }
  return { out, placed };
}

async function main() {
  const dir = process.argv[2] && path.resolve(process.argv[2]);
  if (!dir) {
    console.error("usage: node skills/score-and-sfx/scripts/mix.mjs films/<channel>/<slug>");
    process.exit(2);
  }
  const { loadFilm } = await import(pathToFileURL(path.join(ROOT, "toolkits/pixel-space/render/load.mjs")).href);
  const loaded = await loadFilm(dir);
  const narrationFile = path.join(dir, "audio", "narration.wav");
  const timingJson = JSON.parse(fs.readFileSync(path.join(dir, "audio", "timing.json"), "utf8"));
  // No-narration shorts: timing comes from the beat sheet (toolkits/pixel-space/tools/beatsheet.mjs).
  // Levels are then relative to a virtual -16 LUFS lead, nothing is ducked, and --placeholder mixes without
  // music cues that are not generated yet (SFX only), for a draft render; never released that way.
  const noVoice = timingJson.source === "beatsheet";
  const placeholder = process.argv.includes("--placeholder");
  if (!noVoice && !fs.existsSync(narrationFile)) throw new Error("no audio/narration.wav: run the voiceover skill first (audio is required for every film)");
  // a scratch voice (toolkits/illustrated/tools/scratch-voice.mjs) mixes only with --scratch, for a draft cut; never released
  if (loaded.film.timing.synthetic && !(timingJson.source === "scratch-say" && process.argv.includes("--scratch"))) throw new Error("audio/timing.json is synthetic; voice the film before mixing (a scratch-voice draft mixes with --scratch)");
  const sound = readSound(dir);
  const plan = resolvePlan(loaded.film, sound, { dir });
  if (plan.problems.length) throw new Error("sound plan problems:\n  " + plan.problems.join("\n  "));
  if (placeholder && noVoice) {
    const skipped = plan.music.filter((m) => m.state !== "cached").map((m) => m.id);
    if (skipped.length) console.warn(`PLACEHOLDER MIX: music not generated yet, mixed without it: ${skipped.join(", ")}`);
    plan.music = plan.music.filter((m) => m.state === "cached");
  }
  const missing = [...plan.music.filter((m) => m.state !== "cached").map((m) => m.id), ...plan.library.filter((l) => !l.exists).map((l) => l.id)];
  if (missing.length) throw new Error(`not generated yet: ${missing.join(", ")} (run sound.mjs --generate after the owner approves)`);

  const files = [...new Set([...plan.music.map((m) => m.file), ...plan.library.map((l) => l.file)])];
  const sources = Object.fromEntries(await Promise.all(files.map(async (f) => [f, await decode(f)])));
  const silence = () => { const n = Math.ceil(loaded.film.duration * SR); return { L: new Float32Array(n), R: new Float32Array(n) }; };
  const narration = noVoice ? silence() : await decode(narrationFile);
  const loud = { voice: noVoice ? -16 : (await measure(narrationFile)).lufs, files: {} };
  for (const f of files) loud.files[f] = await sourceLoudness(f);
  const { out, placed } = buildMix(loaded.film, plan, sound, sources, narration, loud, { duck: !noVoice });

  const pre = path.join(dir, "audio", "mix-premaster.wav");
  const mixFile = path.join(dir, "audio", "mix.wav");
  writeWavF32(pre, out);
  const mm = await master(pre, mixFile, sound.master);
  fs.unlinkSync(pre);
  const m = await measure(mixFile);
  const ok = Math.abs(m.lufs - sound.master.lufs) <= 1 && m.truePeak <= -1;
  const report = [
    `# Mix: ${loaded.slug}`,
    "",
    `Film ${loaded.film.duration.toFixed(2)} s · mix.wav ${SR} Hz stereo · ${m.lufs} LUFS integrated · true peak ${m.truePeak} dBTP · ${ok ? "within target" : "**outside target (-14 ±1 LUFS, ≤ -1 dBTP)**"}`,
    `Master: ${mm.normalization} loudnorm${mm.limited ? ", after a look-ahead limiter on the few peaks over the ceiling" : ""}` +
      `${mm.normalization === "linear" ? "" : " (**dynamic**: loudnorm rode the gain; relative levels were not kept)"}. Measure again on the encoded film.mp4 (render.mjs reports it): AAC can raise the true peak.`,
    "",
    (noVoice ? `No narration (beat-sheet short): levels are relative to a virtual ${loud.voice} LUFS lead, nothing ducked${placeholder ? "; **PLACEHOLDER: music cues not generated were left out**" : ""}. ` :
    `Levels are relative to the voice (narration measured at ${loud.voice.toFixed(1)} LUFS before mastering): `) +
      "\"gap\" is where nobody speaks, \"under speech\" is while the narrator talks.",
    "",
    "| layer | id | event | placed at | until | source | gap | under speech |",
    "|---|---|---|---|---|---|---|---|",
    ...placed.map((p) => `| ${p.layer} | ${p.id ?? ""}${p.seq ? ` (${p.seq})` : ""} | ${p.event != null ? p.event.toFixed(3) + " s" : ""} | ${p.at.toFixed(3)} s | ` +
      `${p.until != null ? p.until.toFixed(2) + " s" : p.len != null ? (p.at + p.len).toFixed(2) + " s" : ""} | ` +
      `${p.src != null ? p.src.toFixed(1) + " LUFS" : p.layer === "narration" ? loud.voice.toFixed(1) + " LUFS" : ""} | ` +
      `${p.gap != null ? `voice ${p.gap} dB` : p.layer === "narration" ? "reference" : ""} | ${p.speech != null ? `voice ${p.speech} dB` : p.layer === "sfx" ? "(short event)" : ""} |`),
    "",
  ].join("\n");
  fs.writeFileSync(path.join(dir, "audio", "mix-report.md"), report);
  console.log(report);
  console.log(`wrote ${path.relative(ROOT, mixFile)}. Next: node toolkits/pixel-space/render/render.mjs ${path.relative(ROOT, dir)}`);
}

if (import.meta.url === pathToFileURL((await import("node:fs")).realpathSync(process.argv[1])).href) {
  main().catch((e) => {
    console.error(e.stack || String(e));
    process.exit(1);
  });
}
