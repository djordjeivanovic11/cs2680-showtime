// Draft timing: an explicit, opt-in OFFLINE estimate of beat and word times
// from script.md, for keyframes, animatics, lint/motion/determinism and silent
// preview renders before any voice exists. It never touches audio/timing.json
// and never calls a speech service. See ../DRAFT_TIMING.md.
//
//   node toolkits/pixel-space/render/draft-timing.mjs <film-dir>            # -> <film>/out/draft/timing.json + summary
//   node toolkits/pixel-space/render/draft-timing.mjs <film-dir> --wpm 140  # override voice.json wpm_estimate
//   options: --out <file> (anywhere except audio/timing.json), --print (JSON to stdout)
//
// Tools select it with `--timing draft` (estimate in memory from script.md) or
// `--timing <file>` (a saved timing JSON). Without --timing every tool reads
// audio/timing.json exactly as before.
//
// Method: script.md is parsed with the voiceover's own parser and number
// normaliser. Silences follow the voiceover's assembly (lead, paragraph, act,
// {pause Ns}, tail, from audio/voice.json or its defaults). Each paragraph
// lasts words / wpm * 60 s, the voiceover dry run's estimate; inside it words
// share that time by spoken syllable count, plus a short weight after
// commas and sentence ends. No randomness, no clock: same script, same timing.

import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";
import { parseScript, mergeShortParagraphs } from "../../../skills/voiceover/scripts/parse-script.mjs";
import { normalizeTokens } from "../../../skills/voiceover/scripts/normalize.mjs";

export const DRAFT_SOURCE = "draft-estimate";
// Mirrors DEFAULT_VOICE in skills/voiceover/scripts/voiceover.mjs (a test keeps them equal).
export const DRAFT_DEFAULTS = { wpm_estimate: 150, pause: { lead: 0.4, paragraph: 0.6, act: 1.2, tail: 1.0 } };
const COMMA_WEIGHT = 0.6;
const SENTENCE_WEIGHT = 1.2;

/** Rough spoken syllables of a spoken string (vowel groups per word, min 1). */
export function syllables(spoken) {
  let n = 0;
  for (const w of String(spoken).toLowerCase().split(/[^a-z0-9']+/).filter(Boolean)) {
    if (/^\d+$/.test(w)) {
      n += w.length;
      continue;
    }
    const groups = w.replace(/e$/, "").match(/[aeiouy]+/g);
    n += Math.max(1, groups ? groups.length : 0);
  }
  return Math.max(1, n);
}

const round = (x) => +x.toFixed(3);

/**
 * Estimated timing.json-shaped object from script.md text.
 * voice: parsed audio/voice.json (optional): wpm_estimate, pause,
 * pronunciations, merge_short_paragraphs_chars. wpm overrides wpm_estimate.
 */
export function estimateDraftTiming(scriptMd, { voice = {}, wpm = null, scriptPath = "script.md" } = {}) {
  const rate = Number(wpm ?? voice.wpm_estimate ?? DRAFT_DEFAULTS.wpm_estimate);
  if (!(rate > 0)) throw new Error(`draft timing: wpm must be > 0 (got ${wpm ?? voice.wpm_estimate})`);
  const pause = { ...DRAFT_DEFAULTS.pause, ...(voice.pause || {}) };
  const paragraphs = mergeShortParagraphs(parseScript(scriptMd), Number(voice.merge_short_paragraphs_chars || 0));
  const words = [];
  const beats = {};
  const acts = {};
  let t = 0;
  let pauseBefore = null;
  paragraphs.forEach((p, pi) => {
    // Same silences the voiceover inserts before each paragraph.
    t += pi === 0 ? pause.lead : p.act ? Math.max(pause.act, pauseBefore ?? 0) : pauseBefore ?? pause.paragraph;
    const id = `p${String(pi + 1).padStart(2, "0")}`;
    const spoken = normalizeTokens(p.tokens, voice.pronunciations || {});
    const speech = (p.tokens.length / rate) * 60;
    const parts = p.tokens.map((tok, i) => {
      const sy = syllables(spoken[i]);
      const after = i === p.tokens.length - 1 ? 0 : /[.!?…]["”’)]*$/.test(tok.text) ? SENTENCE_WEIGHT : /[,;:—–]["”’)]*$/.test(tok.text) ? COMMA_WEIGHT : 0;
      return { sy, after };
    });
    const total = parts.reduce((n, x) => n + x.sy + x.after, 0);
    const k = speech / total;
    const first = words.length;
    p.tokens.forEach((tok, i) => {
      const start = t;
      const end = t + parts[i].sy * k;
      t = end + parts[i].after * k;
      const w = { w: tok.text, start: round(start), end: round(end), chunk: id };
      if (spoken[i] !== tok.text) w.said = spoken[i];
      words.push(w);
      for (const b of tok.beats) beats[b] = w.start;
    });
    if (p.act) acts[`act${p.act.n}`] = { n: p.act.n, title: p.act.title, beat: p.tokens[0].beats[0] || null, t: p.act.n === 0 || pi === 0 ? 0 : words[first].start };
    pauseBefore = p.pauseAfter ?? null;
  });
  const duration = round(t + pause.tail);
  return {
    source: DRAFT_SOURCE,
    synthetic: true,
    draft: true,
    estimate: {
      warning: "ESTIMATED from script.md word counts. Not narration: no voice, no audio sync, no real captions or chapters.",
      method: `parse-script + normalize; ${rate} wpm per paragraph, syllable-weighted words, voiceover pauses`,
      wpm: rate,
      pause,
      script: scriptPath,
      scriptSha256: crypto.createHash("sha256").update(scriptMd).digest("hex"),
    },
    duration,
    beats,
    acts,
    words,
  };
}

/** Estimate for a film folder from its script.md and audio/voice.json. */
export function estimateFilmTiming(dir, { wpm = null } = {}) {
  const abs = path.resolve(dir);
  const scriptFile = path.join(abs, "script.md");
  if (!fs.existsSync(scriptFile)) throw new Error(`--timing draft: no script.md in ${abs}`);
  const voiceFile = path.join(abs, "audio", "voice.json");
  const voice = fs.existsSync(voiceFile) ? JSON.parse(fs.readFileSync(voiceFile, "utf8")) : {};
  return estimateDraftTiming(fs.readFileSync(scriptFile, "utf8"), { voice, wpm, scriptPath: path.basename(scriptFile) });
}

const PRODUCTION = (dir) => path.join(dir, "audio", "timing.json");

/**
 * Pick the timing a tool uses. sel: undefined/null/"audio" -> audio/timing.json
 * (the production default, unchanged); "draft" -> estimate from script.md;
 * any other string -> a timing JSON file at that path.
 * Returns { json, kind: "audio" | "draft" | "file", file, label, production }.
 */
export function selectTiming(dir, sel = null, { wpm = null } = {}) {
  const abs = path.resolve(dir);
  if (sel === true) throw new Error('--timing needs a value: "draft" or a timing JSON path');
  if (sel == null || sel === "audio") {
    const file = PRODUCTION(abs);
    if (!fs.existsSync(file)) throw new Error(`no audio/timing.json in ${abs} (run the voiceover skill first, or pass --timing draft for an estimated preview)`);
    const json = JSON.parse(fs.readFileSync(file, "utf8"));
    if (json.draft || json.source === DRAFT_SOURCE) throw new Error(`${file} holds draft estimated timing; production timing only comes from the voiceover. Move it out and use --timing <file>.`);
    return { json, kind: "audio", file, label: "audio/timing.json", production: true };
  }
  if (sel === "draft") {
    const json = estimateFilmTiming(abs, { wpm });
    return { json, kind: "draft", file: null, label: draftLabel(json), production: false };
  }
  const file = path.resolve(String(sel));
  if (!fs.existsSync(file)) throw new Error(`--timing ${sel}: no such file`);
  const json = JSON.parse(fs.readFileSync(file, "utf8"));
  const isDraft = !!(json.draft || json.source === DRAFT_SOURCE);
  return { json, kind: isDraft ? "draft" : "file", file, label: isDraft ? draftLabel(json, file) : `${path.relative(process.cwd(), file)} (not audio/timing.json)`, production: false };
}

function draftLabel(json, file = null) {
  return `DRAFT ESTIMATED TIMING${file ? ` (${path.relative(process.cwd(), file)})` : ""}: script.md at ${json.estimate?.wpm ?? "?"} wpm, not narration`;
}

/** One-line banner tools print when a non-production timing is selected. */
export function timingBanner(sel) {
  return sel.production ? null : `TIMING: ${sel.label}. Preview only; nothing here is synced to a voice.`;
}

/** Provenance block for reports. */
export function timingProvenance(sel) {
  const p = { kind: sel.kind, production: sel.production, file: sel.file ? path.relative(process.cwd(), sel.file) : null, source: sel.json.source ?? null, synthetic: !!sel.json.synthetic };
  if (sel.json.estimate) p.estimate = { wpm: sel.json.estimate.wpm, scriptSha256: sel.json.estimate.scriptSha256, warning: sel.json.estimate.warning };
  return p;
}

/** Where a tool writes when timing is not production: <film>/out/draft/<name>. */
export function draftOut(dir, name) {
  return path.join(path.resolve(dir), "out", "draft", name);
}

/** Write a draft timing file; refuses audio/timing.json. Returns the path. */
export function writeDraftTiming(dir, json, out = null) {
  const file = path.resolve(out || draftOut(dir, "timing.json"));
  if (file === path.resolve(PRODUCTION(path.resolve(dir))) || path.basename(file) === "timing.json" && path.basename(path.dirname(file)) === "audio") {
    throw new Error(`refusing to write draft timing to ${file}: audio/timing.json is production timing from the voiceover`);
  }
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(json, null, 1) + "\n");
  return file;
}

const fmt = (t) => `${Math.floor(t / 60)}:${(t % 60).toFixed(1).padStart(4, "0")}`;

async function main() {
  const { args } = await import("./load.mjs");
  const A = args();
  const dir = A._[0];
  if (!dir || (A.wpm != null && !(Number(A.wpm) > 0))) {
    console.error("usage: node toolkits/pixel-space/render/draft-timing.mjs <film-dir> [--wpm N] [--out file] [--print]");
    process.exit(2);
  }
  const json = estimateFilmTiming(dir, { wpm: A.wpm != null ? Number(A.wpm) : null });
  if (A.print) {
    process.stdout.write(JSON.stringify(json, null, 1) + "\n");
    return;
  }
  const file = writeDraftTiming(dir, json, A.out);
  const beats = Object.entries(json.beats).sort((a, b) => a[1] - b[1]);
  console.log(`DRAFT ESTIMATED TIMING (not narration) -> ${path.relative(process.cwd(), file)}`);
  console.log(`  ${json.words.length} words, ${beats.length} beats, ${Object.keys(json.acts).length} acts, ${fmt(json.duration)} at ${json.estimate.wpm} wpm`);
  for (const a of Object.values(json.acts).sort((x, y) => x.t - y.t)) console.log(`  act ${a.n} ${fmt(a.t)}  ${a.title}`);
}

if (process.argv[1] && (await import("node:fs")).realpathSync(path.resolve(process.argv[1])) === fileURLToPath(import.meta.url)) {
  main().catch((e) => {
    console.error(e.stack || e);
    process.exit(1);
  });
}
