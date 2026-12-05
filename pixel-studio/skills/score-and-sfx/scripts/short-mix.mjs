#!/usr/bin/env node
// Sound of a short (Why Arcade; music, effects and, an optional light narrator): compose the music in code from the film's spec, add library effects,
// the channel's fixed brand sounds, and master to -14 LUFS -> audio/mix.wav. No ElevenLabs credits.
//
//   node skills/score-and-sfx/scripts/short-mix.mjs films/<channel>/<slug>
//
// Reads <film>/short.js:  sound: { music: { style, key, mode, progression, seed, sections: [{ from, energy }], level },
//                                  sfx: [{ at, file: "ui/soft-blip", level, gain? }] , sfxLevel }
// and the plan (runtime/shortplan.js) for the fixed brand sounds, in this order of meaning:
//   - a click when the square pops in (0.3 s) and a one-beat recoil (the click is the "wha?" for muted viewers' haptics),
//   - a thunk when the number lands (payoff) and "Whaaaat?" (brand/sound/whaaa.mp3) at the hop,
//   - "Whaaaat?" again at the close, always over the square.
// Levels are dB relative to the music's loudness; the mix is mastered with the shared loudnorm helper (mix.mjs).
// Owner 2026-11-12 (moon draft): the music was overpowering the narrator, so the defaults are now voice +6 dB over the unducked
// music and the music ducked 12 dB under every line (override per film with sound.voiceDb / sound.duckDb).
// Voice: when audio/narration.wav exists (skills/voiceover/scripts/short-voice.mjs --assemble puts each `say` line on the film's
// clock), it is added about 1 dB over the unducked music and the music (not the effects) is ducked about 8 dB under every line
// (attack 120 ms before it, release 350 ms after, gaps under 0.5 s stay down).
// Fast format, both opt-in, so a film without them mixes exactly as before:
//   sound.music.hits  = true (a stab on every *marked* spoken word) | { emph: true, kind, level } |
//                       [{ at: "b3", word: "skyscraper", kind: "stab"|"impact"|"bass", level?, nth?, file?: "impacts/x" } | { at: "b5+0.4", kind }]
//                       on the word's onset from audio/voice-timing.json (snapped to the 16th only within 50 ms). Hits are their own stem:
//                       added after the ducking (the bed dips under the voice, the hit does not), short, and capped 3 dB under the
//                       voice's peak around them (sound.music.hitUnderVoiceDb), so a hit under a line reads as punctuation.
//   sound.music.drops = [{ at: "b7", beats: 2, tail: "cut"|"filter", snap: "beat"|"bar", slam: true, level? }]: the bed drops out
//                       for N music beats and comes back on the grid with an impact (slam: false for none).
// Both work on a recorded bed (music.file, e.g. ElevenLabs) the same way: hits are code-made one-shots or library files (file).
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL, fileURLToPath } from "node:url";
import { compose, writeWav, resolveHits, dropWindows, applyDrops, hitFor } from "./compose.mjs";
import { decode, addInto, writeWavF32, master, measure, sourceLoudness, duckEnvelope, SR } from "./mix.mjs";
import { planOf, HALLMARK, resolveCue } from "../../../toolkits/pixel-space/runtime/shortplan.js";
import { timingFromPlan, parseSay } from "../../../toolkits/pixel-space/runtime/beatsheet.js";
import { wordsEstimated } from "../../voiceover/scripts/words.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const db = (x) => Math.pow(10, x / 20);

/** Fixed brand sounds that are synthesized (deterministic): the click and the thunk. */
export function brandClick() {
  const n = Math.round(0.09 * SR), L = new Float32Array(n);
  for (let i = 0; i < n; i++) { const t = i / SR; L[i] = (Math.sin(2 * Math.PI * 1850 * t) * 0.6 + Math.sin(2 * Math.PI * 3700 * t) * 0.25) * Math.exp(-t * 70) * (t < 0.0006 ? t / 0.0006 : 1); }
  return { L, R: L.slice() };
}
export function brandThunk() {
  const n = Math.round(0.5 * SR), L = new Float32Array(n);
  let p = 0, s = 12345;
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    p += (48 + 120 * Math.exp(-t * 26)) / SR;
    s = (s * 1103515245 + 12345) >>> 0;
    const nz = (s / 2147483648 - 1) * Math.exp(-t * 60) * 0.35;
    L[i] = (Math.sin(2 * Math.PI * p) * Math.exp(-t * 9) + nz) * (t < 0.001 ? t / 0.001 : 1);
  }
  return { L, R: L.slice() };
}

/**
 * The narrator's lines with word times on the film's clock: from audio/voice-timing.json (written by short-voice.mjs --assemble;
 * aligned or estimated per take), re-anchored to the current plan's line starts; a line that is not there (or whose text changed)
 * is estimated over its planned span. `emph` always comes from the current short.js marks.
 */
export function lineWords(dir, plan) {
  const f = path.join(dir, "audio", "voice-timing.json");
  const vt = fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, "utf8")).lines || [] : [];
  return (plan.voice || []).map((v) => {
    const beat = plan.beats.find((b) => b.id === v.id);
    const parsed = parseSay(beat?.say ?? v.text);
    const old = vt.find((x) => x.id === v.id && x.text === v.text && Array.isArray(x.words) && x.words.length === parsed.words.length);
    const words = old
      ? old.words.map((w, i) => ({ w: w.w, start: v.start + (w.start - old.start), end: v.start + (w.end - old.start), emph: parsed.words[i].emph, estimated: !!w.estimated }))
      : wordsEstimated(parsed, { from: v.start, to: v.end });
    return { id: v.id, start: v.start, end: v.end, words, timing: old ? old.wordTiming || "aligned" : "estimated (no voice-timing.json words)" };
  });
}

export async function shortMix(dir, { log = console.log } = {}) {
  dir = path.resolve(dir);
  const short = (await import(pathToFileURL(path.join(dir, "short.js")).href + `?v=${fs.statSync(path.join(dir, "short.js")).mtimeMs}`)).default;
  const plan = planOf(short);
  const timing = timingFromPlan(plan, { title: short.title });
  const snd = short.sound || {};
  const D = plan.duration;
  const n = Math.ceil(D * SR);
  const out = { L: new Float32Array(n), R: new Float32Array(n) };
  const placed = [];

  // music
  const spec = { seed: 1, ...(snd.music || {}) };
  // Optional recorded track (e.g. an ElevenLabs take from short-music.mjs): music.file (relative to the film), music.offset (s into the
  // track where the film starts), music.fadeOut (s, default 0.25), music.composed (dB: also lay the code-composed score under it; omit = off),
  // music.fills (patch a silent hole in the take from an earlier bar; below).
  let music;
  if (spec.file) {
    const src = await decode(path.resolve(dir, spec.file));
    const off = Math.round((spec.offset || 0) * SR), fo = Math.round((spec.fadeOut ?? 0.25) * SR);
    music = { L: new Float32Array(n), R: new Float32Array(n), sr: SR };
    for (let i = 0; i < n && i + off < src.L.length; i++) {
      const g = i > n - fo ? (n - i) / fo : 1;
      music.L[i] = src.L[i + off] * g; music.R[i] = src.R[i + off] * g;
    }
    // music.fills: [{ at, to, from, fade }] patch a hole in the recorded track (a take that goes silent between two sections): the film
    // seconds at..to are replaced by the same track from `from` s on (a whole number of bars earlier), crossfaded over `fade` s (default 0.04).
    for (const f of spec.fills || []) {
      const i0 = Math.max(0, Math.round(f.at * SR)), i1 = Math.min(n, Math.round(f.to * SR)), s0 = Math.round(f.from * SR) + off, fd = Math.max(1, Math.round((f.fade ?? 0.04) * SR));
      for (let i = i0; i < i1 && s0 + i - i0 < src.L.length; i++) {
        const g = Math.min(1, (i - i0) / fd, (i1 - i) / fd) * (i > n - fo ? (n - i) / fo : 1), j = s0 + i - i0;
        music.L[i] = music.L[i] * (1 - g) + src.L[j] * g; music.R[i] = music.R[i] * (1 - g) + src.R[j] * g;
      }
    }
    if (Number.isFinite(spec.composed)) {
      const comp = compose(spec, timing);
      // music.composedFrom (cue): lay the composed score only from there on (e.g. under a close where the recorded track has ended)
      if (spec.composedFrom != null) {
        const c0 = Math.round(resolveCue(spec.composedFrom, plan) * SR), cf = Math.round(0.3 * SR);
        for (let i = 0; i < comp.L.length; i++) { const g = i < c0 ? 0 : i < c0 + cf ? (i - c0) / cf : 1; comp.L[i] *= g; comp.R[i] *= g; }
      }
      addInto(music, comp, 0, db(spec.composed));
    }
    // music.gains: [{ at, to, db, ramp }] gain automation on the recorded track (a drop at a turn, a lift), cues as in short.js
    for (const gsp of spec.gains || []) {
      const a = resolveCue(gsp.at, plan), b = resolveCue(gsp.to, plan), r = gsp.ramp ?? 0.15, k = db(gsp.db);
      const i0 = Math.max(0, Math.round((a - r) * SR)), i1 = Math.min(n, Math.round((b + r) * SR));
      for (let i = i0; i < i1; i++) {
        const t = i / SR;
        const u = t < a ? (t - (a - r)) / r : t > b ? ((b + r) - t) / r : 1;
        const g = 1 + (k - 1) * Math.max(0, Math.min(1, u));
        music.L[i] *= g; music.R[i] *= g;
      }
    }
  } else music = compose(spec, timing);
  fs.mkdirSync(path.join(dir, "audio", "music"), { recursive: true });
  writeWav(path.join(dir, "audio", "music", "m01.wav"), music);
  const mLufs = (await measure(path.join(dir, "audio", "music", "m01.wav"))).lufs;
  // fast format: drops on the bed (opt-in), and the bed's peak, which the hits are levelled against
  let musicPeak = 1e-9;
  for (let i = 0; i < music.L.length; i++) musicPeak = Math.max(musicPeak, Math.abs(music.L[i]), Math.abs(music.R[i]));
  const drops = spec.drops?.length ? dropWindows(spec.drops, { resolve: (c) => resolveCue(c, plan), bpm: plan.bpm }) : [];
  if (drops.length) applyDrops(music, drops, music.sr || SR);
  // the narrator (optional): duck the music under each line, then place the voice
  const narrationFile = path.join(dir, "audio", "narration.wav");
  const hasVoice = plan.voice?.length && fs.existsSync(narrationFile);
  if (hasVoice) {
    const env = duckEnvelope(music.L.length, music.sr || SR, plan.voice.map((v) => ({ start: v.start, end: v.end })), { db: snd.duckDb ?? -12, attack: 0.12, release: 0.35, mergeGap: 0.5 });
    for (let i = 0; i < music.L.length; i++) { music.L[i] *= env[i]; music.R[i] *= env[i]; }
  }
  // music at a fixed place in the mix; every other layer is relative to it
  addInto(out, music, 0, db(-3));
  placed.push({ layer: "music", id: spec.file ? `file ${spec.file}${Number.isFinite(spec.composed) ? ` + composed ${spec.composed} dB` : ""}` : `${spec.style || "arcade"} ${spec.key || "D"} ${spec.mode || "major"} ${plan.bpm} BPM`, at: 0 });

  let nar = null, narGain = 0;
  if (hasVoice) {
    nar = await decode(narrationFile);
    const nl = await sourceLoudness(narrationFile);
    narGain = db((snd.voiceDb ?? 6) + (mLufs - nl)) * db(-3);
    addInto(out, nar, 0, narGain);
    for (const v of plan.voice) placed.push({ layer: "voice", id: `${v.text.slice(0, 48)}${v.text.length > 48 ? "..." : ""}`, at: v.start });
  }
  for (const w of drops) placed.push({ layer: "music", id: `drop (${w.tail}) until ${w.t1.toFixed(2)} s`, at: w.t0 });

  // fast format: hits on the stressed words (and the slam after each drop), never ducked, capped under the voice
  const hitProblems = [];
  if (spec.hits || drops.some((w) => w.slam)) {
    const lines = lineWords(dir, plan);
    const { hits, problems } = resolveHits(spec.hits, { lines, resolve: (c) => resolveCue(c, plan), bpm: plan.bpm });
    if (problems.length) {
      const hard = problems.filter((p) => !/no spoken word is marked/.test(p));
      if (hard.length) throw new Error(`sound.music.hits: ${hard.join("; ")}`);
      hitProblems.push(...problems);
    }
    for (const w of drops) if (w.slam) hits.push({ t: w.t1, onset: w.t1, snapped: true, kind: w.kind, level: w.level ?? 0, word: null, line: null, file: null, slam: true });
    const capDb = snd.music?.hitUnderVoiceDb ?? -3;
    for (const [k, h] of hits.entries()) {
      let src;
      if (h.file) {
        src = await decode(path.join(ROOT, "assets", "sfx", h.file + ".mp3"));
        let pk = 1e-9; for (let i = 0; i < src.L.length; i++) pk = Math.max(pk, Math.abs(src.L[i]), Math.abs(src.R[i]));
        src = { L: src.L.map((x) => x / pk), R: src.R.map((x) => x / pk) };
      } else src = hitFor(h, spec, timing, k);
      let g = musicPeak * db(h.level) * db(-3);
      // under a line: keep the hit's peak below the voice's peak around it (punctuation, not mud)
      let capped = false;
      if (nar) {
        const i0 = Math.max(0, Math.round((h.t - 0.05) * SR)), i1 = Math.min(nar.L.length, Math.round((h.t + 0.35) * SR));
        let vp = 0; for (let i = i0; i < i1; i++) vp = Math.max(vp, Math.abs(nar.L[i]));
        vp *= narGain;
        if (vp > 1e-4 && g > vp * db(capDb)) { g = vp * db(capDb); capped = true; }
      }
      addInto(out, src, Math.round(h.t * SR), g);
      placed.push({ layer: "hit", id: `${h.slam ? "slam after drop" : h.word ? `"${h.word}" (${h.line})` : "cue"}: ${h.file || h.kind}${h.snapped && !h.slam ? " (on the 16th)" : ""}${capped ? `, capped ${capDb} dB under the voice` : ""}`, at: h.t });
    }
  }

  const cache = new Map();
  const lib = async (rel) => {
    if (!cache.has(rel)) cache.set(rel, decode(path.join(ROOT, "assets", "sfx", rel + ".mp3")));
    return cache.get(rel);
  };
  const lufsOf = async (rel) => (await sourceLoudness(path.join(ROOT, "assets", "sfx", rel + ".mp3")));
  const put = async (src, t, level, name, lufs) => {
    // level in dB relative to the music's loudness
    const g = db(level + (mLufs - (lufs ?? -20)));
    addInto(out, src, Math.round(t * SR), g * db(-3));
    placed.push({ layer: "sfx", id: name, at: t, level });
  };
  for (const e of snd.sfx || []) {
    const src = await lib(e.file);
    await put(src, e.at != null && typeof e.at === "number" ? e.at : resolveCue(e.at, plan, 0) /* "b7" or "b7+0.4" (added 2026-11-12, cat-feet) */, e.level ?? -3, e.file, await lufsOf(e.file));
  }
  // brand sounds (levels fixed across films)
  const B = short.brand || {};
  const ev = plan.events;
  const click = brandClick(), thunk = brandThunk();
  await put(click, ev.pop, 2, "brand: click (square pops in)", -24);
  const brandFile = B.whaaa || path.join(ROOT, "channels", "why-arcade", "brand", "sound", "whaaa.mp3");
  const whaaa = await decode(brandFile);
  const wl = (await sourceLoudness(brandFile));
  if (ev.payoff != null) {
    await put(thunk, ev.payoff, 4, "brand: thunk (number lands)", -22);
    addInto(out, whaaa, Math.round(ev.hop * SR), db(mLufs - wl + 3) * db(-3));
    placed.push({ layer: "brand", id: "Whaaaat? (hop)", at: ev.hop });
  }
  addInto(out, whaaa, Math.round(ev.closeWhaaa * SR), db(mLufs - wl + 3) * db(-3));
  placed.push({ layer: "brand", id: "Whaaaat? (close)", at: ev.closeWhaaa });

  const pre = path.join(dir, "audio", "mix-premaster.wav"), mix = path.join(dir, "audio", "mix.wav");
  writeWavF32(pre, out);
  const mm = await master(pre, mix, { lufs: -14, true_peak: -1.5 });
  fs.unlinkSync(pre);
  const m = await measure(mix);
  const lines = [`# Mix: ${short.title}`, "", `${D.toFixed(2)} s · ${m.lufs} LUFS · true peak ${m.truePeak} dBTP · ${mm.normalization} loudnorm`, "",
    "| layer | what | at s |", "|---|---|---|", ...placed.sort((a, b) => a.at - b.at).map((p) => `| ${p.layer} | ${p.id} | ${p.at.toFixed(2)} |`), "",
    ...(hitProblems.length ? ["## Notes", "", ...hitProblems.map((p) => `- ${p}`), ""] : [])];
  fs.writeFileSync(path.join(dir, "audio", "mix-report.md"), lines.join("\n"));
  log(`mix: ${m.lufs} LUFS, true peak ${m.truePeak} dBTP, ${placed.length} events -> ${path.relative(process.cwd(), mix)}`);
  return { lufs: m.lufs, truePeak: m.truePeak, events: placed.length };
}

if (process.argv[1] && pathToFileURL((await import("node:fs")).realpathSync(process.argv[1])).href === import.meta.url) {
  const dir = process.argv[2];
  if (!dir) { console.error("usage: short-mix.mjs <film-dir>"); process.exit(2); }
  shortMix(dir).catch((e) => { console.error(e.stack || e); process.exit(1); });
}
