// node --test skills/voiceover/scripts/words.test.mjs  (fast format: word timing, per-film speed)
import test from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import { parseSay } from "../../../toolkits/pixel-space/runtime/beatsheet.js";
import { wordsFromAlignment, wordsEstimated, wordsPerSecond, filmSettings, filmSpeed } from "./words.mjs";

const align = (text, step = 0.05, lead = 0.1) => ({
  characters: [...text],
  character_start_times_seconds: [...text].map((_, i) => lead + i * step),
  character_end_times_seconds: [...text].map((_, i) => lead + (i + 1) * step),
});

test("words from the ElevenLabs character alignment, with emph and tempo", () => {
  const p = parseSay("Way *too* fast");
  const w = wordsFromAlignment(p, align(p.text));
  assert.deepEqual(w.map((x) => x.w), ["Way", "too", "fast"]);
  assert.equal(w[1].start, 0.3); assert.equal(w[1].end, 0.45); assert.equal(w[1].emph, true);
  assert.equal("emph" in w[0], false);
  const fast = wordsFromAlignment(p, align(p.text), { tempo: 1.5 });
  assert.equal(fast[1].start, 0.2);
});

test("an alignment for other text is refused (then the words are estimated)", () => {
  const p = parseSay("Way too fast");
  assert.equal(wordsFromAlignment(p, align("Way too slow")), null);
  assert.equal(wordsFromAlignment(p, null), null);
});

test("estimated words fill the speech span in order, by characters", () => {
  const p = parseSay("a *bbbb* cc");
  const w = wordsEstimated(p, { from: 1, to: 2 });
  assert.equal(w[0].start, 1); assert.equal(w[2].end, 2);
  assert.ok(w.every((x) => x.estimated));
  assert.ok(w[1].end - w[1].start > w[0].end - w[0].start, "a long word takes longer");
  assert.equal(w[1].emph, true);
  for (let i = 1; i < w.length; i++) assert.ok(w[i].start >= w[i - 1].end);
});

test("voice.speed overrides only when set, so old films keep their cache keys", () => {
  const persona = { stability: 0.5, similarity_boost: 0.75, speed: 1.0 };
  assert.equal(filmSettings(persona, { voice: { tempo: 1.05, gap: 0.2 } }), persona);
  const key = (settings) => crypto.createHash("sha256").update(JSON.stringify({ text: "x", settings })).digest("hex");
  assert.equal(key(filmSettings(persona, {})), key(persona));
  assert.notEqual(key(filmSettings(persona, { voice: { speed: 1.15 } })), key(persona));
  assert.equal(filmSettings(persona, { voice: { speed: 1.15 } }).speed, 1.15);
  assert.throws(() => filmSpeed({ voice: { speed: 1.4 } }), /0.7 to 1.2/);
  assert.equal(filmSpeed({}), null);
});

test("words a second", () => {
  assert.equal(wordsPerSecond([{ words: 10, seconds: 4 }, { words: 5, seconds: 1 }]), 3);
});
