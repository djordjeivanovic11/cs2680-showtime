// Beat sheets: the timing of a short (a light narrator may speak over it).
//
// A short's `short.js` exports { bpm, beats: [{ id: "b1", plate: ["line", "*key* word"], meter, ... }] }.
// On-screen reading time sets each beat's length and the music's beat grid snaps it:
//   reading = words / wps + hold, at least `min` seconds, then rounded up to whole music beats
//   (60 / bpm s each; a beat may set `beats: n` to fix its length in music beats, or `dur` in seconds,
//   which is snapped too). Each plate word gets a time (typed on at `typeGap` s per word) so `w:` cues
//   work in scenes, exactly as with narration.
// A beat may carry `plateAt`: seconds after the beat starts at which its plate (and source cue) comes on, default 0
//   (the beat's first frame); for a plate that should wait for its picture. The plate's word times move with it.
//   It must be a number from 0 up to, not including, the beat's length; anything else is a plan problem, and the
//   overlay (kit/shortbrand.js) refuses it.
// planShort() is pure and isomorphic: the beat-sheet tool writes its result to audio/timing.json, and the
// arcade overlay (kit/arcade.js) reads the same plan, so a film's timing has one source.
//
// Voice: a beat may carry `say: "spoken line"` (+ `sayAt`: seconds after the beat starts, default voice.lead).
// short.voice = { durations: { b1: 3.1, ... }, lead: 0.3, gap: 0.25 } holds each line's measured length (written by
// skills/voiceover/scripts/short-voice.mjs into <film>/audio/voice-durations.js, which short.js imports); a line without a
// measurement is estimated at 2.6 words a second. A line may run on into the beats after its own (they simply have no line
// of their own); when the next line would start before this one ends (plus `gap`), the beat before it is lengthened by whole
// music beats. plan.voice lists [{ id, text, start, end }] on the film's clock.
// Fast format: `say` may mark stressed words `*like this*`; plan.voice[].text is the spoken text without
// the marks, and a marked line also carries `emph: ["word", ...]`. short.voice.speed / tempo are read by the voice step only.

export const SHORT_DEFAULTS = { bpm: 120, wps: 3.5, hold: 0.7, min: 1.2, typeGap: 0.07, lead: 0.1 };
export const VOICE_DEFAULTS = { lead: 0.3, gap: 0.25, wps: 2.6, tailBreath: 0.2 };

/** Spoken words in a line (emphasis marks do not count). */
export const sayWords = (text = "") => text.replace(/\*/g, "").split(/\s+/).filter(Boolean).length;

/**
 * A spoken line with emphasis marks (`*word*` or `*two words*`, as on plates) ->
 * { text, words: [{ w, c0, c1, emph }] }. `text` is what is spoken (marks removed; otherwise the line exactly as written, trimmed): it is the only form that
 * reaches the TTS, the cache key, the character estimate and the caption files. c0/c1 index the word's characters in `text`
 * (c1 exclusive). A word is emphasized when any of its letters sits inside a mark. A line without marks gives text === line.trim().
 */
export function parseSay(line = "") {
  let text = "", emph = false, cur = null;
  const words = [];
  for (const ch of String(line).trim()) {
    if (ch === "*") { emph = !emph; continue; }
    if (/\s/.test(ch)) { if (cur) { words.push(cur); cur = null; } text += ch; continue; }
    if (!cur) cur = { w: "", c0: text.length, c1: text.length, emph: false };
    cur.w += ch; text += ch; cur.c1 = text.length;
    if (emph) cur.emph = true;
  }
  if (cur) words.push(cur);
  return { text: text.trim(), words: words.map((w) => ({ ...w, c0: w.c0 - (text.length - text.trimStart().length), c1: w.c1 - (text.length - text.trimStart().length) })) };
}

/** What is wrong with a beat's `plateAt` (a string), or null. `dur` is the beat's length in seconds. */
export function plateAtProblem(b, dur = b.dur) {
  const p = b.plateAt;
  if (p == null) return null;
  if (typeof p !== "number" || !Number.isFinite(p)) return `${b.id}: plateAt must be a number of seconds (got ${JSON.stringify(p)})`;
  if (p < 0) return `${b.id}: plateAt is ${p} s (it cannot be negative)`;
  if (p >= dur) return `${b.id}: plateAt is ${p} s, past the end of the beat (${dur} s long)`;
  return null;
}

/** Words in a plate (markup stripped). */
export function plateWords(plate = []) {
  return plate.join(" ").replace(/\*/g, "").split(/\s+/).filter(Boolean);
}

/** Plan a short: { duration, bpm, beatSec, beats: [{ id, start, end, dur, plate, words, ... }], words, problems }. */
export function planShort(short) {
  const o = { ...SHORT_DEFAULTS, ...short };
  const beatSec = 60 / o.bpm;
  const problems = [];
  let t = 0;
  const beats = [];
  const words = [];
  const V = { ...VOICE_DEFAULTS, ...(short.voice || {}) };
  const voice = [];
  let voiceEnd = -Infinity;      // end of the last line plus the gap
  (short.beats || []).forEach((b, i) => {
    if (b.id !== `b${i + 1}`) problems.push(`beat ${i + 1} has id "${b.id}", expected "b${i + 1}"`);
    const ws = plateWords(b.plate);
    for (const line of b.plate || []) {
      const n = line.replace(/\*/g, "").split(/\s+/).filter(Boolean).length;
      if (n > 7) problems.push(`${b.id}: plate line "${line}" has ${n} words (max 7)`);
    }
    if ((b.plate || []).length > 3) problems.push(`${b.id}: ${b.plate.length} plate lines (max 3)`);
    let d;
    if (b.beats) d = b.beats * beatSec;
    else {
      const want = b.dur != null ? b.dur : Math.max(o.min, ws.length / o.wps + o.hold);
      d = Math.max(1, Math.ceil(want / beatSec - 0.15)) * beatSec;
    }
    // a line that starts before the previous one has finished pushes this beat later: the previous beat is lengthened
    if (b.say) {
      const sayAt0 = b.sayAt ?? V.lead;
      const deficit = voiceEnd - (t + sayAt0);
      if (deficit > 0.001 && beats.length) {
        const extra = Math.ceil(deficit / beatSec - 1e-6) * beatSec;
        const pb = beats[beats.length - 1];
        pb.end = round(pb.end + extra); pb.dur = round(pb.dur + extra); pb.musicBeats = Math.round(pb.dur / beatSec);
        t += extra;
      }
    }
    const start = round(t);
    if (b.say) {
      const at = start + (b.sayAt ?? V.lead);
      const dur = V.durations?.[b.id] ?? sayWords(b.say) / V.wps + 0.15;
      const ps = parseSay(b.say);
      if ((b.say.match(/\*/g) || []).length % 2) problems.push(`${b.id}: say has an unclosed *emphasis* mark`);
      const line = { id: b.id, text: ps.text, start: round(at), end: round(at + dur), estimated: V.durations?.[b.id] == null };
      if (ps.words.some((w) => w.emph)) line.emph = ps.words.filter((w) => w.emph).map((w) => w.w); // only marked lines carry it
      voice.push(line);
      voiceEnd = at + dur + V.gap;
    }
    const plate0 = typeof b.plateAt === "number" && Number.isFinite(b.plateAt) ? start + b.plateAt : start;
    ws.forEach((w, k) => {
      const ws0 = round(plate0 + o.lead + k * o.typeGap);
      words.push({ w, start: ws0, end: round(ws0 + o.typeGap), chunk: b.id });
    });
    beats.push({ ...b, start, end: round(t + d), dur: round(d), musicBeats: Math.round(d / beatSec), words: ws });
    t += d;
  });
  // a late plate must still come on inside its beat (checked on the final lengths, after any lengthening for the voice)
  for (const b of beats) { const p = plateAtProblem(b); if (p) problems.push(p); }
  // the last line must end before the film does
  if (voice.length && voice[voice.length - 1].end > t) problems.push(`the last voice line ends at ${voice[voice.length - 1].end.toFixed(2)} s, after the film (${round(t).toFixed(2)} s)`);
  return { duration: round(t), bpm: o.bpm, beatSec, beats, words, voice, problems };
}

/** timing.json for a planned short (the renderer's and the mixer's input). */
export function timingFromPlan(plan, meta = {}) {
  return {
    source: "beatsheet",
    synthetic: false,
    note: "Timing from the short's beat sheet (reading time snapped to the music grid); the narrator's lines (if any) are in `voice`.",
    ...meta,
    bpm: plan.bpm,
    duration: plan.duration,
    beats: Object.fromEntries(plan.beats.map((b) => [b.id, b.start])),
    words: plan.words,
    voice: plan.voice || [],
  };
}

function round(x) {
  return Math.round(x * 1000) / 1000;
}
