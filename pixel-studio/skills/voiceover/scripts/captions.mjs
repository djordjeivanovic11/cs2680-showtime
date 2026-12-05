// SRT captions from word timings (written words, so names and numbers read
// as written). Sentence first: a cue never joins the end of one sentence to
// the start of the next. A long sentence splits into cues of at most 2 lines
// x 42 characters and ~6 s, preferring breaks after commas, semicolons and
// dashes; each cue's two lines are balanced, again preferring punctuation.

const fmt = (t) => {
  const ms = Math.max(0, Math.round(t * 1000));
  const h = Math.floor(ms / 3600000);
  const m = Math.floor((ms % 3600000) / 60000);
  const s = Math.floor((ms % 60000) / 1000);
  const r = ms % 1000;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")},${String(r).padStart(3, "0")}`;
};

const SENTENCE_END = /[.!?…]["”’)]*$/;
// Initials and abbreviations end in a period but do not end a sentence.
const NOT_END = /^(?:[A-Z]\.|(?:[A-Z]\.){2,}|Mr\.|Mrs\.|Ms\.|Dr\.|St\.|Mt\.|Jr\.|Sr\.|Gen\.|Capt\.|Lt\.|Sgt\.|Prof\.|vs\.|No\.|ca\.|approx\.)$/;
const endsSentence = (w) => SENTENCE_END.test(w) && !NOT_END.test(w);
const SOFT_BREAK = /[,;:—–-]["”’)]*$/;
const textOf = (ws) => ws.map((w) => w.w).join(" ");

/** Split a word run into sentences (also at chunk changes and long gaps). */
function sentences(words) {
  const out = [];
  let cur = [];
  words.forEach((w, i) => {
    const prev = words[i - 1];
    if (cur.length && (w.chunk !== prev.chunk || w.start - prev.end > 0.6)) {
      out.push(cur);
      cur = [];
    }
    cur.push(w);
    if (endsSentence(w.w)) {
      out.push(cur);
      cur = [];
    }
  });
  if (cur.length) out.push(cur);
  return out;
}

/** Can these words sit in at most two lines of maxLine characters? Returns the line split or null. */
function lineSplit(ws, maxLine) {
  if (textOf(ws).length <= maxLine) return [ws.length];
  let best = null;
  let bestScore = -Infinity;
  for (let k = 1; k < ws.length; k++) {
    const a = textOf(ws.slice(0, k)).length;
    const b = textOf(ws.slice(k)).length;
    if (a > maxLine || b > maxLine) continue;
    const score = -Math.abs(a - b) + (SOFT_BREAK.test(ws[k - 1].w) ? 12 : 0);
    if (score > bestScore) {
      bestScore = score;
      best = [k];
    }
  }
  return best;
}

/** How many words of `ws` go in the next cue: fits two lines and maxDur, prefers punctuation. */
function cueTake(ws, maxLine, maxDur) {
  const ok = (k) => lineSplit(ws.slice(0, k), maxLine) && (k === 1 || ws[k - 1].end - ws[0].start <= maxDur);
  if (ok(ws.length)) return ws.length;
  let best = 1;
  let bestScore = -Infinity;
  for (let k = 1; k < ws.length; k++) {
    if (!ok(k)) continue;
    const a = textOf(ws.slice(0, k)).length;
    const score = a + (SOFT_BREAK.test(ws[k - 1].w) && a >= 20 ? 50 : 0);
    if (score > bestScore) {
      bestScore = score;
      best = k;
    }
  }
  return best;
}

export function buildCues(words, { maxLine = 42, maxDur = 6, minDur = 1 } = {}) {
  const cues = [];
  for (const sentence of sentences(words)) {
    let rest = sentence;
    while (rest.length) {
      const cw = rest.slice(0, cueTake(rest, maxLine, maxDur));
      rest = rest.slice(cw.length);
      const split = lineSplit(cw, maxLine) || [cw.length];
      const lines = split[0] < cw.length ? [cw.slice(0, split[0]), cw.slice(split[0])] : [cw];
      cues.push({ start: cw[0].start, end: cw[cw.length - 1].end, lines: lines.map(textOf) });
    }
  }
  // Minimum display time without overlapping the next cue.
  for (let i = 0; i < cues.length; i++) {
    const limit = i + 1 < cues.length ? cues[i + 1].start - 0.04 : Infinity;
    cues[i].end = Math.min(Math.max(cues[i].end + 0.15, cues[i].start + minDur), limit);
  }
  return cues;
}

export function toSrt(cues) {
  return cues.map((c, i) => `${i + 1}\n${fmt(c.start)} --> ${fmt(c.end)}\n${c.lines.join("\n")}\n`).join("\n");
}
