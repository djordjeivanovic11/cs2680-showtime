// Word timing for the narrator's lines (fast format). Pure: no files, no network, no clocks.
//
// A line's words come from runtime/beatsheet.js parseSay (marks removed, `emph` on *marked* words). Their times come from
//   1. the character alignment ElevenLabs returns with every take (/with-timestamps; cached as audio/chunks/<key>.align.json), or
//   2. an estimate spread over the take's speech (proportional to characters), marked `estimated: true`.
// Times are seconds from the start of the sound file the mix uses, so they are divided by the film's atempo (voice.tempo).

const r3 = (x) => Math.round(x * 1000) / 1000;

/**
 * Words with times from an ElevenLabs alignment ({ characters, character_start_times_seconds, character_end_times_seconds }).
 * `parsed` is parseSay(say). Returns null when the alignment does not belong to this text (then estimate instead).
 */
export function wordsFromAlignment(parsed, alignment, { tempo = 1 } = {}) {
  if (!alignment || !Array.isArray(alignment.characters)) return null;
  const chars = alignment.characters, st = alignment.character_start_times_seconds, en = alignment.character_end_times_seconds;
  if (!Array.isArray(st) || !Array.isArray(en) || chars.length !== st.length || chars.length !== en.length) return null;
  if (chars.join("") !== parsed.text) return null;
  return parsed.words.map((w) => {
    const o = { w: w.w, start: r3(st[w.c0] / tempo), end: r3(en[w.c1 - 1] / tempo) };
    if (w.emph) o.emph = true;
    return o;
  });
}

/**
 * Words spread over [from, to] seconds (the take's speech, after tempo) in proportion to their characters; each word
 * owns its letters plus the space after it, so long words take longer. Every word is marked `estimated: true`.
 */
export function wordsEstimated(parsed, { from = 0, to }) {
  const ws = parsed.words;
  if (!ws.length) return [];
  const weight = ws.map((w, i) => w.w.length + (i < ws.length - 1 ? 1 : 0));
  const total = weight.reduce((a, b) => a + b, 0);
  const span = Math.max(0, to - from);
  let acc = 0;
  return ws.map((w, i) => {
    const a = from + (span * acc) / total;
    acc += weight[i];
    const b = from + (span * (acc - (i < ws.length - 1 ? 1 : 0))) / total;
    const o = { w: w.w, start: r3(a), end: r3(b), estimated: true };
    if (w.emph) o.emph = true;
    return o;
  });
}

/** Words a second over a set of lines: spoken words / seconds of their takes (as placed: after tempo). */
export function wordsPerSecond(lines) {
  const words = lines.reduce((n, l) => n + l.words, 0), secs = lines.reduce((n, l) => n + l.seconds, 0);
  return secs > 0 ? Math.round((words / secs) * 100) / 100 : null;
}

/** The film's ElevenLabs voice speed (short.voice.speed), validated; null when the film does not set one. */
export function filmSpeed(short) {
  const s = short?.voice?.speed;
  if (s == null) return null;
  if (typeof s !== "number" || !Number.isFinite(s) || s < 0.7 || s > 1.2) throw new Error(`short.voice.speed must be a number from 0.7 to 1.2 (got ${JSON.stringify(s)})`);
  return s;
}

/** voice_settings for a film's lines: the persona's, with speed overridden only when the film sets it (so old cache keys hold). */
export function filmSettings(personaSettings, short) {
  const s = filmSpeed(short);
  return s == null ? personaSettings : { ...personaSettings, speed: s };
}
