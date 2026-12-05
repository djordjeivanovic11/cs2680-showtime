// Narration timing and cue resolution. Scenes never contain raw seconds:
// every time is a cue resolved against audio/timing.json.
//
// timing.json: { words: [{ w, start, end, chunk }], beats: { b1: 0.0, ... },
//                acts?: { act1: { at: "b1", title } }, duration, synthetic? }
//
// Cue grammar:  <base><offset>*
//   base    b12 (any key of `beats`) | w:word | w:word#2 (nth occurrence in
//           the sequence span) | start | end (of the sequence span)
//   offset  +0.4s | -0.25s | +3f | -2f
// A number is accepted only from engine code (lint rejects it in scenes).

const CUE = /^(start|end|w:[^+\-#\s]+(?:#\d+)?|[a-z][a-z0-9_]*)((?:[+-]\d+(?:\.\d+)?[sf])*)$/i;

export function normWord(w) {
  return String(w)
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]/g, "");
}

export function createTiming(json, { fps = 30 } = {}) {
  if (!json || typeof json.duration !== "number") throw new Error("timing.json: missing numeric duration");
  const words = (json.words || []).map((w, i) => ({ ...w, i, norm: normWord(w.w) }));
  const beats = { ...(json.beats || {}) };
  const cache = new Map();

  function base(name, span) {
    if (name === "start" || name === "end") {
      if (!span) throw new Error(`cue "${name}" needs a sequence span`);
      return name === "start" ? span[0] : span[1];
    }
    if (name.startsWith("w:")) {
      const [word, nth] = name.slice(2).split("#");
      const target = normWord(word);
      const want = nth ? Number(nth) : 1;
      let seen = 0;
      for (const w of words) {
        if (w.norm !== target) continue;
        if (span && (w.start < span[0] - 1e-6 || w.start >= span[1])) continue;
        if (++seen === want) return w.start;
      }
      const where = span ? ` inside ${span[0].toFixed(2)}-${span[1].toFixed(2)}s` : "";
      throw new Error(`cue "${name}": word not found${where}`);
    }
    if (!(name in beats)) throw new Error(`cue "${name}": no such beat in timing.json`);
    return beats[name];
  }

  /** Seconds for a cue; `span` is the resolved [start, end] of the sequence. */
  function resolve(cue, span = null) {
    if (typeof cue === "number") return cue;
    const key = span ? `${cue}@${span[0]},${span[1]}` : cue;
    const hit = cache.get(key);
    if (hit !== undefined) return hit;
    const m = CUE.exec(String(cue).trim());
    if (!m) throw new Error(`bad cue "${cue}" (use b12, w:word, start, end, with +0.4s / -2f offsets)`);
    let t = base(m[1], span);
    for (const [, sign, num, unit] of m[2].matchAll(/([+-])(\d+(?:\.\d+)?)([sf])/g)) {
      const v = unit === "s" ? Number(num) : Number(num) / fps;
      t += sign === "+" ? v : -v;
    }
    cache.set(key, t);
    return t;
  }

  /** Duration value: number of seconds, "1.2s" or "18f". */
  function dur(v) {
    if (typeof v === "number") return v;
    const m = /^(\d+(?:\.\d+)?)([sf])$/.exec(String(v));
    if (!m) throw new Error(`bad duration "${v}"`);
    return m[2] === "s" ? Number(m[1]) : Number(m[1]) / fps;
  }

  return { json, words, beats, duration: json.duration, fps, synthetic: !!json.synthetic, resolve, dur };
}
