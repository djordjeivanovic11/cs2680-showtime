#!/usr/bin/env node
// The voice step of a Why Arcade short: the narrator's lines live in short.js (`say` on a beat), are measured, and become
// audio/narration.wav for score-and-sfx/scripts/short-mix.mjs, which ducks the music under them.
//
//   node skills/voiceover/scripts/short-voice.mjs films/<channel>/<slug>                  # LINES (default): measure each line, write
//                                                                                          audio/voice-durations.js + voice-plan.md; FREE
//   node skills/voiceover/scripts/short-voice.mjs films/<channel>/<slug> --assemble        # place the lines on the film's clock -> audio/narration.wav; FREE
//   node skills/voiceover/scripts/short-voice.mjs films/<channel>/<slug> --generate --yes  # ElevenLabs for the uncached lines (needs the owner's yes)
//
// Where each line's sound comes from, best first, per beat:
//   1. a cached ElevenLabs take: audio/chunks/<key>.mp3 (key = sha of text + voice + model + settings + seed; paid, keep it);
//   2. the beat's `sayFile` (a take generated elsewhere, e.g. films/tests/owl-voice/audio/b4.mp3, or an owner-heard one such as
//      films/tests/voice-audition/audio/annika.mp3), cut at its `sayTrimPauses`-th pause when only the opening of a longer take is wanted;
//      a sayFile that does not exist yet is skipped, so the cut still renders on the scratch voice until the take arrives;
//   3. the SCRATCH voice (macOS `say`, clearly not the narrator: audio/scratch/): only so timing and the cut can be judged.
// The voice is channels/_persona/voices.json's default (Annika), overridable per film in audio/voice.json.
// Never spends credits without --generate AND --yes; the dry run (always printed) gives the character count and the estimate.
//
// Fast format:
//   - `say` may mark stressed words `*like this*`; the marks never reach the TTS, the cache key or the character count.
//   - short.voice.speed (0.7-1.2) overrides voice_settings.speed for this film's lines (and joins the cache key only when set);
//     short.voice.tempo (ffmpeg atempo on the take) and short.voice.gap (beat sheet) work as before.
//   - every take is generated through /with-timestamps (same per-character billing); its character alignment is cached as
//     audio/chunks/<key>.align.json, and --assemble writes each line's words with start/end on the film's clock (after tempo)
//     into audio/voice-timing.json (`emph: true` on marked words). A take without alignment is estimated from its characters
//     over the take's speech and marked `estimated`. No network outside --generate/--estimate.
//   - the dry run reports the pace: words a second per line and overall, as the lines will be placed (after tempo).
//   --no-write: print the dry run without writing the plan files (for checks).
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { spawnSync } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";
import { planOf } from "../../../toolkits/pixel-space/runtime/shortplan.js";
import { sayWords, parseSay } from "../../../toolkits/pixel-space/runtime/beatsheet.js";
import { wordsFromAlignment, wordsEstimated, wordsPerSecond, filmSettings, filmSpeed } from "./words.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const SR = 48000;
const sha = (o) => crypto.createHash("sha256").update(JSON.stringify(o)).digest("hex").slice(0, 16);

function args(argv) {
  const o = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith("--")) { const v = argv[i + 1]; if (v != null && !v.startsWith("--")) { o[a.slice(2)] = v; i++; } else o[a.slice(2)] = true; } else o._.push(a);
  }
  return o;
}
function loadEnv() {
  const f = path.join(ROOT, ".env");
  if (!fs.existsSync(f)) return;
  for (const line of fs.readFileSync(f, "utf8").split("\n")) {
    const m = /^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/.exec(line);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
}
const sh = (cmd, a, opt = {}) => { const r = spawnSync(cmd, a, { encoding: opt.buffer ? "buffer" : "utf8", maxBuffer: 1 << 28 }); if (r.status !== 0) throw new Error(`${cmd} failed: ${String(r.stderr).slice(-600)}`); return r.stdout; };
const duration = (f) => Number(sh("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "default=nw=1:nk=1", f]).trim());

/** Cut `file` at the n-th pause (silence of at least 0.3 s: a sentence end) with a short fade, into `out` (wav). */
function trimAtPause(file, n, out) {
  const log = spawnSync("ffmpeg", ["-hide_banner", "-i", file, "-af", "silencedetect=noise=-35dB:d=0.3", "-f", "null", "-"], { encoding: "utf8" }).stderr;
  const starts = [...log.matchAll(/silence_start: ([0-9.]+)/g)].map((m) => Number(m[1]));
  const end = starts[n - 1];
  if (end == null) throw new Error(`${file}: fewer than ${n} pauses found (${starts.length})`);
  sh("ffmpeg", ["-v", "error", "-y", "-i", file, "-t", String(end + 0.05), "-af", `afade=t=out:st=${Math.max(0, end - 0.05)}:d=0.1`, "-ar", "44100", "-ac", "1", out]);
  return end;
}

async function loadShort(dir) {
  const f = path.join(dir, "short.js");
  return (await import(pathToFileURL(f).href + `?v=${fs.statSync(f).mtimeMs}-${Date.now()}`)).default;
}

const A = args(process.argv.slice(2));
const dir = A._[0] && path.resolve(A._[0]);
if (!dir || !fs.existsSync(path.join(dir, "short.js"))) { console.error("usage: short-voice.mjs <film-dir> [--assemble] [--generate --yes]"); process.exit(2); }
const audioDir = path.join(dir, "audio"), chunkDir = path.join(audioDir, "chunks"), scratchDir = path.join(audioDir, "scratch");
fs.mkdirSync(chunkDir, { recursive: true });
const stub = path.join(audioDir, "voice-durations.js");
if (!fs.existsSync(stub)) fs.writeFileSync(stub, "// generated by skills/voiceover/scripts/short-voice.mjs\nexport default { durations: {}, kinds: {} };\n");

const persona = JSON.parse(fs.readFileSync(path.join(ROOT, "channels/_persona/voices.json"), "utf8")).default;
const filmVoice = fs.existsSync(path.join(audioDir, "voice.json")) ? JSON.parse(fs.readFileSync(path.join(audioDir, "voice.json"), "utf8")) : {};
const voice = { ...persona, ...filmVoice };
const short = await loadShort(dir);
// text = the spoken line (emphasis marks removed; identical to say.trim() for an unmarked line, so old cache keys hold)
const lines = (short.beats || []).filter((b) => b.say).map((b) => { const parsed = parseSay(b.say); return { id: b.id, say: b.say.trim(), text: parsed.text, parsed, file: b.sayFile && path.resolve(dir, b.sayFile), trim: b.sayTrimPauses }; });
if (!lines.length) { console.log("short-voice: no `say` lines in short.js; nothing to do"); process.exit(0); }
const scratchVoice = short.voice?.scratchVoice || "Samantha", scratchRate = short.voice?.scratchRate || 125;

const settings = filmSettings(voice.voice_settings, short); // short.voice.speed overrides speed only when set
const speedSet = filmSpeed(short);
for (const l of lines) {
  l.key = sha({ text: l.text, voice: voice.voice_id, model: voice.model_id, settings, seed: voice.seed });
  l.real = path.join(chunkDir, `${l.key}.mp3`);
}

// ---------- ElevenLabs generation (only with --generate --yes) ----------
const chars = lines.reduce((n, l) => n + l.text.length, 0);
const todo = lines.filter((l) => !fs.existsSync(l.real));
const todoChars = todo.reduce((n, l) => n + l.text.length, 0);
let account = null, perChar = 1.0;
async function provider() {
  loadEnv();
  const { elevenlabs } = await import("./providers/elevenlabs.mjs");
  return elevenlabs({ apiKey: process.env.ELEVENLABS_API_KEY });
}
if (A.generate || A.estimate) {
  try {
    const p = await provider();
    const [models, sub] = await Promise.all([p.models(), p.subscription()]);
    perChar = models.find((m) => m.id === voice.model_id)?.costPerChar ?? 1;
    account = sub;
  } catch (e) { console.log(`(account not read: ${e.message.split("\n")[0]})`); }
}
if (A.generate) {
  if (!A.yes) { console.error("REFUSED: --generate needs --yes (the owner must approve the estimate in audio/voice-plan.md)."); process.exit(3); }
  const p = await provider();
  const prov = path.join(audioDir, "provenance.json");
  const provenance = fs.existsSync(prov) ? JSON.parse(fs.readFileSync(prov, "utf8")) : [];
  for (const l of todo) {
    process.stdout.write(`generating ${l.id} (${l.text.length} chars)... `);
    const r = await p.synthesize({ text: l.text, voiceId: voice.voice_id, modelId: voice.model_id, settings, seed: voice.seed, formats: ["mp3_44100_128"] });
    fs.writeFileSync(l.real, r.audio);
    // the character alignment that came with the take (same request, no extra cost): word timing for the mix's hits
    if (r.alignment || r.normalizedAlignment) fs.writeFileSync(l.real.replace(/\.mp3$/, ".align.json"), JSON.stringify({ text: l.text, alignment: r.alignment ?? null, normalized_alignment: r.normalizedAlignment ?? null }) + "\n");
    provenance.push({ line: l.id, key: l.key, provider: "elevenlabs", model: voice.model_id, voice: voice.voice_id, seed: voice.seed, speed: settings.speed, characters: l.text.length, creditsReported: Number.isFinite(r.characterCost) ? r.characterCost : null, requestId: r.requestId, generatedAt: new Date().toISOString() });
    fs.writeFileSync(prov, JSON.stringify(provenance, null, 2) + "\n");
    console.log("ok");
  }
}

// ---------- pick each line's sound ----------
fs.mkdirSync(scratchDir, { recursive: true });
const pick = {};
for (const l of lines) {
  if (fs.existsSync(l.real)) { pick[l.id] = { kind: "narrator", file: l.real }; continue; }
  if (l.file && fs.existsSync(l.file)) {
    let f = l.file;
    if (l.trim) { f = path.join(chunkDir, `audition-${sha({ f: l.file, n: l.trim, m: fs.statSync(l.file).mtimeMs })}.wav`); if (!fs.existsSync(f)) trimAtPause(l.file, l.trim, f); }
    pick[l.id] = { kind: l.trim ? "audition" : "take", file: f }; continue;
  }
  const f = path.join(scratchDir, `scratch-${sha({ t: l.text, v: scratchVoice, r: scratchRate })}.wav`);
  if (!fs.existsSync(f)) {
    const aiff = f.replace(/\.wav$/, ".aiff");
    sh("say", ["-v", scratchVoice, "-r", String(scratchRate), "-o", aiff, l.text]);
    sh("ffmpeg", ["-v", "error", "-y", "-i", aiff, "-ar", "44100", "-ac", "1", f]); fs.unlinkSync(aiff);
  }
  pick[l.id] = { kind: "scratch", file: f };
}
// optional per-film delivery tempo (short.voice.tempo, e.g. 1.1): ffmpeg atempo on the picked take, cached in audio/tempo/. Free;
// for a fully narrated film whose takes run long when the model ignores voice_settings.speed. Default 1 = untouched.
const tempo = Number(short.voice?.tempo) || 1;
if (tempo !== 1) {
  const tdir = path.join(audioDir, "tempo");
  fs.mkdirSync(tdir, { recursive: true });
  for (const l of lines) {
    const src = pick[l.id].file;
    const out = path.join(tdir, `tempo-${sha({ f: path.basename(src), m: fs.statSync(src).size, tempo })}.wav`);
    if (!fs.existsSync(out)) sh("ffmpeg", ["-v", "error", "-y", "-i", src, "-filter:a", `atempo=${tempo}`, "-ar", "44100", "-ac", "1", out]);
    pick[l.id] = { ...pick[l.id], file: out, tempo };
  }
}
for (const l of lines) pick[l.id].dur = Math.round(duration(pick[l.id].file) * 1000) / 1000;
const pace = (ls) => wordsPerSecond(ls.map((l) => ({ words: sayWords(l.text), seconds: pick[l.id].dur })));

if (!A.assemble) {
  const durations = Object.fromEntries(lines.map((l) => [l.id, pick[l.id].dur]));
  const kinds = Object.fromEntries(lines.map((l) => [l.id, pick[l.id].kind]));
  const body = `// generated by skills/voiceover/scripts/short-voice.mjs (do not edit): measured length of each spoken line, in seconds\nexport default ${JSON.stringify({ durations, kinds }, null, 1)};\n`;
  if (!A["no-write"] && (!fs.existsSync(stub) || fs.readFileSync(stub, "utf8") !== body)) { fs.writeFileSync(stub, body); console.log("voice: durations changed -> audio/voice-durations.js"); }
  if (!A["no-write"]) fs.writeFileSync(path.join(audioDir, "voice-lines.json"), JSON.stringify(pick, null, 1));
  const words = lines.reduce((n, l) => n + sayWords(l.text), 0);
  const md = [
    `# Voice plan: ${short.title}`, "",
    `Narrator: ${voice.voice_name} (\`${voice.voice_id}\`), ${voice.model_id}, stability ${settings.stability}, similarity ${settings.similarity_boost}, speed ${settings.speed}${speedSet != null ? " (short.voice.speed)" : ""}, seed ${voice.seed}${tempo !== 1 ? `; atempo ${tempo} (short.voice.tempo)` : ""}.`,
    `${lines.length} lines, ${words} words, ${chars} characters.`,
    `Pace: ${pace(lines) ?? "-"} words a second over the takes as placed${tempo !== 1 ? ` (after atempo ${tempo})` : ""}${lines.some((l) => pick[l.id].kind === "scratch") ? "; scratch lines are not the narrator's pace" : ""}. Fast format target: about 3.0-3.4.`, "",
    "| beat | words | chars | sound now | seconds | words/s | line |", "|---|---|---|---|---|---|---|",
    ...lines.map((l) => `| ${l.id} | ${sayWords(l.text)} | ${l.text.length} | ${pick[l.id].kind === "scratch" ? "SCRATCH (macOS say, not the narrator)" : pick[l.id].kind === "audition" ? "Annika audition take (owner-heard, trimmed)" : pick[l.id].kind === "take" ? "provided take (sayFile)" : "Annika (ElevenLabs, cached)"} | ${pick[l.id].dur.toFixed(2)} | ${pace([l]) ?? "-"} | ${l.say} |`), "",
    `To generate with the real narrator: ${todo.length} line(s) not cached, ${todoChars} characters.`,
    `Credit estimate: ceiling ${Math.ceil(todoChars * perChar)} credits (${perChar} credit a character, the dry run's ceiling); observed spend has run 0.22-0.85 a character (about ${Math.round(todoChars * 0.22)}-${Math.round(todoChars * 0.85)}); the audition take of Annika cost 88 credits for 144 characters (0.61 a character), so about ${Math.round(todoChars * 0.61)} is the best guess.`,
    account ? `Account: ${account.tier}, ${account.remaining} credits remaining.` : "Account: not read (pass --estimate to read the balance, free).",
    "Nothing is generated without `--generate --yes` after the owner's yes.", "",
  ].join("\n");
  if (!A["no-write"]) {
    fs.writeFileSync(path.join(audioDir, "voice-plan.md"), md);
    // the spoken text only (marks removed): what tells.py and the ear review read
    fs.writeFileSync(path.join(audioDir, "voice-lines.txt"), lines.map((l) => l.text).join("\n") + "\n");
  }
  console.log(md);
  process.exit(0);
}

// ---------- assemble: lines on the film's clock -> audio/narration.wav (mono, 48 kHz, levelled per line) ----------
const plan = planOf(short);
const total = Math.ceil((plan.duration + 0.5) * SR);
const track = new Float32Array(total);
for (const v of plan.voice) {
  const p = pick[v.id];
  if (!p) throw new Error(`no sound for line ${v.id}`);
  const raw = sh("ffmpeg", ["-v", "error", "-i", p.file, "-af", "loudnorm=I=-18:TP=-2:LRA=7,aresample=48000", "-ac", "1", "-f", "f32le", "-"], { buffer: true });
  const f = new Float32Array(raw.buffer, raw.byteOffset, Math.floor(raw.length / 4));
  const at = Math.round(v.start * SR);
  for (let i = 0; i < f.length && at + i < total; i++) track[at + i] += f[i];
}
const pcm = Buffer.alloc(total * 2);
for (let i = 0; i < total; i++) pcm.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(track[i] * 32767))), i * 2);
const h = Buffer.alloc(44);
h.write("RIFF", 0); h.writeUInt32LE(36 + pcm.length, 4); h.write("WAVE", 8); h.write("fmt ", 12); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22);
h.writeUInt32LE(SR, 24); h.writeUInt32LE(SR * 2, 28); h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34); h.write("data", 36); h.writeUInt32LE(pcm.length, 40);
fs.writeFileSync(path.join(audioDir, "narration.wav"), Buffer.concat([h, pcm]));
// word timing per line, on the film's clock: from the take's cached alignment, else estimated over the take's speech
/** Speech bounds of a file (first and last non-silent moment), in seconds. */
function speechBounds(file, dur) {
  const log = spawnSync("ffmpeg", ["-hide_banner", "-i", file, "-af", "silencedetect=noise=-40dB:d=0.05", "-f", "null", "-"], { encoding: "utf8" }).stderr;
  const starts = [...log.matchAll(/silence_start: ([0-9.]+)/g)].map((m) => Number(m[1]));
  const ends = [...log.matchAll(/silence_end: ([0-9.]+)/g)].map((m) => Number(m[1]));
  // pair the silences: [start, end]; one still open at the end of the file runs to `dur`
  const sil = starts.map((st, i) => [st, ends.find((e) => e > st) ?? dur]);
  let from = 0, to = dur;
  if (sil.length && sil[0][0] <= 0.01) from = sil[0][1];
  const last = sil[sil.length - 1];
  if (last && last[1] >= dur - 0.02 && last[0] > from) to = last[0];
  return { from: Math.min(from, dur), to: Math.max(Math.min(from, dur), to) };
}
const timed = plan.voice.map((v) => {
  const l = lines.find((x) => x.id === v.id), p = pick[v.id];
  const alignFile = p.kind === "narrator" ? l.real.replace(/\.mp3$/, ".align.json") : null;
  let rel = null, source = "estimated";
  if (alignFile && fs.existsSync(alignFile)) {
    const a = JSON.parse(fs.readFileSync(alignFile, "utf8"));
    rel = wordsFromAlignment(l.parsed, a.alignment, { tempo });
    if (rel) source = "aligned";
  }
  if (!rel) { const b = speechBounds(p.file, p.dur); rel = wordsEstimated(l.parsed, b); }
  const words = rel.map((w) => ({ ...w, start: Math.round((v.start + w.start) * 1000) / 1000, end: Math.round((v.start + w.end) * 1000) / 1000 }));
  return { ...v, kind: p.kind, wordTiming: source, wps: pace([l]), words };
});
fs.writeFileSync(path.join(audioDir, "voice-timing.json"), JSON.stringify({ lines: timed, pace: pace(lines), tempo, speed: settings.speed, note: "the narrator's lines on the film's clock (from the beat plan and the measured line lengths); words: per-word start/end on the film's clock, from the take's ElevenLabs alignment (wordTiming aligned) or spread over the take's speech by characters (estimated); emph marks *stressed* words" }, null, 1));
console.log(`voice: ${plan.voice.length} lines assembled -> audio/narration.wav (${[...new Set(plan.voice.map((v) => pick[v.id].kind))].join(" + ")})`);
