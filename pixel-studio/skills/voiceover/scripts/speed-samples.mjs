#!/usr/bin/env node
// Speed samples of the narrator for the owner (fast format): the same few lines at several speeds, so the
// owner can pick a pace by ear before a film commits to it.
//
//   node skills/voiceover/scripts/speed-samples.mjs <film> --lines b3,b5,b7 --out films/tests/annika-speed
//        [--tempos 1,1.15,1.25,1.35]      FREE: ffmpeg atempo on the film's cached takes (audio/chunks), one file per tempo + README.md
//        [--native 1.15,1.2]              prints the DRY-RUN estimate for generating the same lines at ElevenLabs voice_settings.speed
//        [--native 1.15,1.2 --generate --yes]   PAID: generates them (only after the owner's yes on that estimate); never by default
//
// Words a second = spoken words / seconds of the takes (each take as generated, leading and trailing breath included, after atempo);
// "speech only" trims each take's leading and trailing silence.
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { spawnSync } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";
import { parseSay, sayWords } from "../../../toolkits/pixel-space/runtime/beatsheet.js";
import { filmSettings } from "./words.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const sha = (o) => crypto.createHash("sha256").update(JSON.stringify(o)).digest("hex").slice(0, 16);
const sh = (cmd, a) => { const r = spawnSync(cmd, a, { encoding: "utf8", maxBuffer: 1 << 26 }); if (r.status !== 0) throw new Error(`${cmd} failed: ${String(r.stderr).slice(-400)}`); return r.stdout; };
const dur = (f) => Number(sh("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "default=nw=1:nk=1", f]).trim());
function speechSeconds(f) {
  const d = dur(f);
  const log = spawnSync("ffmpeg", ["-hide_banner", "-i", f, "-af", "silencedetect=noise=-40dB:d=0.05", "-f", "null", "-"], { encoding: "utf8" }).stderr;
  const st = [...log.matchAll(/silence_start: ([0-9.]+)/g)].map((m) => Number(m[1])), en = [...log.matchAll(/silence_end: ([0-9.]+)/g)].map((m) => Number(m[1]));
  const sil = st.map((s) => [s, en.find((e) => e > s) ?? d]);
  let a = 0, b = d;
  if (sil.length && sil[0][0] <= 0.01) a = sil[0][1];
  const last = sil[sil.length - 1];
  if (last && last[1] >= d - 0.02 && last[0] > a) b = last[0];
  return Math.max(0, b - a);
}

const argv = process.argv.slice(2);
const opt = (k, d) => { const i = argv.indexOf(`--${k}`); return i >= 0 && argv[i + 1] && !argv[i + 1].startsWith("--") ? argv[i + 1] : d; };
const film = argv[0] && !argv[0].startsWith("--") ? path.resolve(argv[0]) : null;
if (!film || !fs.existsSync(path.join(film, "short.js"))) { console.error("usage: speed-samples.mjs <film> --lines b3,b5,b7 --out <dir> [--tempos 1,1.15,1.25,1.35] [--native 1.15,1.2]"); process.exit(2); }
const out = path.resolve(opt("out", path.join(ROOT, "films/tests/annika-speed")));
const ids = opt("lines", "").split(",").filter(Boolean);
const tempos = opt("tempos", "1,1.15,1.25,1.35").split(",").map(Number);
const native = opt("native", "").split(",").filter(Boolean).map(Number);

const short = (await import(pathToFileURL(path.join(film, "short.js")).href)).default;
const persona = JSON.parse(fs.readFileSync(path.join(ROOT, "channels/_persona/voices.json"), "utf8")).default;
const vj = path.join(film, "audio", "voice.json");
const voice = { ...persona, ...(fs.existsSync(vj) ? JSON.parse(fs.readFileSync(vj, "utf8")) : {}) };
const settings = filmSettings(voice.voice_settings, short);
const lines = ids.map((id) => {
  const b = (short.beats || []).find((x) => x.id === id);
  if (!b?.say) throw new Error(`${id}: no say line in ${film}/short.js`);
  const text = parseSay(b.say).text;
  const key = sha({ text, voice: voice.voice_id, model: voice.model_id, settings, seed: voice.seed });
  const take = path.join(film, "audio", "chunks", `${key}.mp3`);
  if (!fs.existsSync(take)) throw new Error(`${id}: no cached take (${path.relative(ROOT, take)}); this tool never generates the film's takes`);
  return { id, text, words: sayWords(text), take };
});
fs.mkdirSync(out, { recursive: true });
const gap = 0.35;

/** atempo each take, join them with a gap, measure; returns the row for the README. */
function render(label, takes, tempo, file) {
  const parts = [], meas = [];
  takes.forEach((t, i) => {
    const p = path.join(out, `.part-${label}-${i}.wav`);
    sh("ffmpeg", ["-v", "error", "-y", "-i", t, "-filter:a", tempo === 1 ? "anull" : `atempo=${tempo}`, "-ar", "44100", "-ac", "1", p]);
    meas.push({ secs: dur(p), speech: speechSeconds(p) });
    parts.push(p);
  });
  const sil = path.join(out, ".gap.wav");
  sh("ffmpeg", ["-v", "error", "-y", "-f", "lavfi", "-i", `anullsrc=r=44100:cl=mono`, "-t", String(gap), sil]);
  const list = path.join(out, ".list.txt");
  fs.writeFileSync(list, parts.flatMap((p, i) => (i ? [sil, p] : [p])).map((p) => `file '${p}'`).join("\n") + "\n");
  sh("ffmpeg", ["-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", list, "-c:a", "libmp3lame", "-b:a", "192k", file]);
  for (const p of [...parts, sil, list]) fs.unlinkSync(p);
  const words = lines.reduce((n, l) => n + l.words, 0);
  const secs = meas.reduce((n, m) => n + m.secs, 0), speech = meas.reduce((n, m) => n + m.speech, 0);
  return { label, file: path.basename(file), words, secs, wps: words / secs, wpsSpeech: words / speech };
}

const rows = [];
for (const t of tempos) rows.push(render(`atempo ${t.toFixed(2)}`, lines.map((l) => l.take), t, path.join(out, `annika-atempo-${t.toFixed(2)}.mp3`)));

// native speed: the same lines generated at voice_settings.speed (paid; dry run unless --generate --yes)
const chars = lines.reduce((n, l) => n + l.text.length, 0);
const prov = path.join(film, "audio", "provenance.json");
const seen = fs.existsSync(prov) ? JSON.parse(fs.readFileSync(prov, "utf8")).filter((p) => Number.isFinite(p.creditsReported) && p.characters) : [];
const perCharSeen = seen.length ? seen.reduce((n, p) => n + p.creditsReported, 0) / seen.reduce((n, p) => n + p.characters, 0) : 0.61;
const estimate = native.length ? {
  speeds: native, lines: lines.map((l) => l.id), charsPerSpeed: chars, chars: chars * native.length,
  ceiling: Math.ceil(chars * native.length * 1.0), likely: Math.round(chars * native.length * perCharSeen), perCharSeen: Math.round(perCharSeen * 100) / 100,
} : null;
if (estimate) {
  console.log(`DRY RUN (nothing generated): ${native.length} speed(s) x ${lines.length} lines = ${estimate.chars} characters; ceiling ${estimate.ceiling} credits at 1 credit a character; this film's takes were billed ${estimate.perCharSeen} a character, so about ${estimate.likely} credits.`);
  console.log(`To generate after the owner's yes: node skills/voiceover/scripts/speed-samples.mjs ${path.relative(ROOT, film)} --lines ${ids.join(",")} --out ${path.relative(ROOT, out)} --native ${native.join(",")} --generate --yes`);
}
if (native.length && argv.includes("--generate")) {
  if (!argv.includes("--yes")) { console.error("REFUSED: --generate needs --yes (the owner must approve the estimate above)"); process.exit(3); }
  const envFile = path.join(ROOT, ".env");
  if (fs.existsSync(envFile)) for (const line of fs.readFileSync(envFile, "utf8").split("\n")) { const m = /^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/.exec(line); if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, ""); }
  const { elevenlabs } = await import("./providers/elevenlabs.mjs");
  const p = elevenlabs({ apiKey: process.env.ELEVENLABS_API_KEY });
  for (const s of native) {
    const dir = path.join(out, `native-${s.toFixed(2)}`);
    fs.mkdirSync(dir, { recursive: true });
    const takes = [];
    for (const l of lines) {
      const st = { ...voice.voice_settings, speed: s };
      const f = path.join(dir, `${sha({ text: l.text, voice: voice.voice_id, model: voice.model_id, settings: st, seed: voice.seed })}.mp3`);
      if (!fs.existsSync(f)) {
        const r = await p.synthesize({ text: l.text, voiceId: voice.voice_id, modelId: voice.model_id, settings: st, seed: voice.seed, formats: ["mp3_44100_128"] });
        fs.writeFileSync(f, r.audio);
        fs.writeFileSync(f.replace(/\.mp3$/, ".align.json"), JSON.stringify({ text: l.text, alignment: r.alignment ?? null, normalized_alignment: r.normalizedAlignment ?? null, creditsReported: r.characterCost }) + "\n");
      }
      takes.push(f);
    }
    rows.push(render(`native speed ${s.toFixed(2)}`, takes, 1, path.join(out, `annika-native-${s.toFixed(2)}.mp3`)));
  }
}

const md = [
  "# Annika at faster speeds (fast format samples)", "",
  `The same ${lines.length} lines of \`${path.relative(ROOT, film)}\` (${lines.map((l) => l.id).join(", ")}; ${lines.reduce((n, l) => n + l.words, 0)} words), each take joined by ${gap} s of silence.`,
  "The atempo files are the film's own cached ElevenLabs takes (speed 1.0) sped up with ffmpeg atempo (pitch kept): free.",
  "Words a second: spoken words / seconds of the takes (breaths at each take's start and end included); speech only trims those.", "",
  "| file | how | words/s | words/s (speech only) | seconds of takes |", "|---|---|---|---|---|",
  ...rows.map((r) => `| ${r.file} | ${r.label} | ${r.wps.toFixed(2)} | ${r.wpsSpeech.toFixed(2)} | ${r.secs.toFixed(2)} |`), "",
  "Lines:", "", ...lines.map((l) => `- ${l.id}: ${l.text}`), "",
  estimate ? `Paid comparison (not generated; owner's yes needed): the same lines at ElevenLabs voice_settings.speed ${native.join(" and ")}: ${estimate.chars} characters, ceiling ${estimate.ceiling} credits, about ${estimate.likely} at this film's billed rate (${estimate.perCharSeen} a character). Command: \`node skills/voiceover/scripts/speed-samples.mjs ${path.relative(ROOT, film)} --lines ${ids.join(",")} --out ${path.relative(ROOT, out)} --native ${native.join(",")} --generate --yes\`.` : "", "",
  "", "",
].join("\n");
fs.writeFileSync(path.join(out, "README.md"), md);
console.log(md);
