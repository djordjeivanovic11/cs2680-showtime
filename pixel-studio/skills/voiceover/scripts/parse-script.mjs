// Parse the spoken part of a film's script.md.
//
// Syntax (skills/pixel-film/references/story-craft.md): only text under
// `## Narration` is spoken; a blank line ends a paragraph; `[act:N "Title"]`
// on its own line opens an act; `[b12]` sits before the word a visual change
// hangs on; `[c7]` / `[c7,c9]` claim tags, `{visual notes}` and
// `<!-- notes -->` are not spoken; `{pause 1.5s}` ends the paragraph there and
// sets the silence before the next one. Markdown headings inside the section
// are refused (they would be spoken); acts use `[act:N "Title"]`.
//
// Returns paragraphs: [{ act: { n, title } | null, pauseAfter?: seconds, voice?: name,
// tokens: [{ text, beats: ["b12"] }] }] where `text` is the written word with
// its punctuation (captions use it).

const PAUSE = /\{\s*pause\s+(\d+(?:\.\d+)?)\s*s\s*\}/i;

export function parseScript(md) {
  const start = md.search(/^##\s+Narration\s*$/m);
  if (start < 0) throw new Error('script.md: no "## Narration" section');
  let body = md.slice(start).split("\n").slice(1).join("\n");
  const next = body.search(/^##\s+/m);
  if (next >= 0) body = body.slice(0, next);
  // `<!-- voice: name … -->` (or `<!-- glas: name … -->`) gives its paragraph to another voice
  // (audio/voice.json "voices"); every other comment is dropped.
  body = body.replace(/<!--\s*(?:voice|glas)\s*:\s*([\w-]+)[\s\S]*?-->/gi, " \u27E6voice:$1\u27E7 ");
  body = body.replace(/<!--[\s\S]*?-->/g, " ");

  const paragraphs = [];
  let pendingAct = null;
  let pendingBeats = [];
  const seen = new Set();
  for (let block of body.split(/\n[ \t]*\n/)) {
    let voice = null;
    block = block.replace(/\u27E6voice:([\w-]+)\u27E7/g, (_, v) => ((voice = v.toLowerCase()), " "));
    const words = [];
    for (const line of block.split("\n").map((l) => l.trim()).filter(Boolean)) {
      const act = /^\[act:(\d+)\s+"([^"]*)"\]$/.exec(line);
      if (act) {
        pendingAct = { n: Number(act[1]), title: act[2] };
        continue;
      }
      if (/^#+\s/.test(line)) throw new Error(`script.md: heading "${line}" inside ## Narration would be spoken; use [act:N "Title"]`);
      words.push(line);
    }
    if (!words.length) continue;
    const text = words.join(" ").replace(/\[c\d+(?:\s*,\s*c?\d+)*\]/g, " ");
    // [segment, seconds, segment, seconds, segment, ...]
    const parts = text.split(new RegExp(PAUSE.source, "gi"));
    for (let s = 0; s < parts.length; s += 2) {
      const segment = parts[s].replace(/\{[^{}]*\}/g, " ");
      if (/[{}]/.test(segment)) throw new Error(`script.md: unbalanced { } near "${segment.trim().slice(0, 60)}"`);
      const pauseAfter = s + 1 < parts.length ? Number(parts[s + 1]) : null;
      const tokens = [];
      for (const piece of segment.split(/\s+/).filter(Boolean)) {
        const beats = [...piece.matchAll(/\[(b\d+[a-z]?)\]/g)].map((m) => m[1]);
        for (const b of beats) {
          if (seen.has(b)) throw new Error(`script.md: beat ${b} appears twice`);
          seen.add(b);
        }
        pendingBeats.push(...beats);
        const word = piece.replace(/\[(b\d+[a-z]?)\]/g, "");
        if (/\[[^\]]*\]/.test(word)) throw new Error(`script.md: unknown marker in "${piece}"`);
        if (!word) continue;
        tokens.push({ text: word, beats: pendingBeats });
        pendingBeats = [];
      }
      if (!tokens.length) {
        // a pause with no words before it lengthens the previous gap
        if (pauseAfter != null && paragraphs.length) paragraphs[paragraphs.length - 1].pauseAfter = pauseAfter;
        continue;
      }
      const p = { act: pendingAct, tokens };
      if (voice) p.voice = voice;
      if (pauseAfter != null) p.pauseAfter = pauseAfter;
      paragraphs.push(p);
      pendingAct = null;
    }
  }
  if (pendingBeats.length) throw new Error(`script.md: beat(s) ${pendingBeats.join(", ")} at the very end have no word to attach to`);
  if (!paragraphs.length) throw new Error("script.md: the Narration section is empty");
  return paragraphs;
}

/**
 * Join short adjacent script paragraphs into longer voice passages.
 * Act boundaries and explicit {pause Ns} gaps always remain hard boundaries.
 * A maxChars value of 0 keeps the original one-paragraph-per-passage plan.
 */
export function mergeShortParagraphs(paragraphs, maxChars = 0) {
  if (!maxChars) return paragraphs;
  const chars = (p) => p.tokens.reduce((n, t, i) => n + t.text.length + (i ? 1 : 0), 0);
  const merged = [];
  for (const p of paragraphs) {
    const copy = { ...p, tokens: p.tokens.map((t) => ({ ...t, beats: [...t.beats] })) };
    const prev = merged.at(-1);
    const crossesAct = copy.act != null;
    const followsExplicitPause = prev?.pauseAfter != null;
    const sameVoice = (prev?.voice ?? null) === (copy.voice ?? null);
    if (prev && sameVoice && !crossesAct && !followsExplicitPause && chars(prev) + 1 + chars(copy) <= maxChars) {
      prev.tokens.push(...copy.tokens);
      if (copy.pauseAfter != null) prev.pauseAfter = copy.pauseAfter;
    } else {
      merged.push(copy);
    }
  }
  return merged;
}
