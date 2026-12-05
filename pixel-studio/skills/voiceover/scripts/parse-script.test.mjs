// node --test skills/voiceover/scripts/parse-script.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { mergeShortParagraphs, parseScript } from "./parse-script.mjs";

const SCRIPT = `## Outline

Not spoken.

## Narration

[act:0 "A tower on mud"]
[b1] {wide: the tower at dawn · label: THE TOWER} You'd think a stone tower needs rock.[c1]
[b2] {cutaway: grey mud,
under the street} This one stands on mud.[c2] {pause 1.5s} [b3] {poles} So they hammered poles.

[act:1 "The poles"]
[b4] {push-in} Each pole squeezes the mud.

{pause 2s}

[b5] {packed mud} It holds.
`;

const words = (p) => p.tokens.map((t) => t.text).join(" ");

test("visual notes and claim tags are not spoken", () => {
  const ps = parseScript(SCRIPT);
  const all = ps.map(words).join(" ");
  assert.doesNotMatch(all, /[{}[\]]|label|cutaway|pause/);
  assert.equal(words(ps[0]), "You'd think a stone tower needs rock. This one stands on mud.");
  assert.deepEqual(ps[0].tokens[0].beats, ["b1"]);
  assert.deepEqual(ps[0].act, { n: 0, title: "A tower on mud" });
});

test("{pause Ns} ends the paragraph and sets the gap", () => {
  const ps = parseScript(SCRIPT);
  assert.equal(ps.length, 4);
  assert.equal(ps[0].pauseAfter, 1.5);
  assert.equal(words(ps[1]), "So they hammered poles.");
  assert.deepEqual(ps[1].tokens[0].beats, ["b3"]);
  assert.equal(ps[1].act, null);
  assert.equal(ps[2].pauseAfter, 2, "a pause on its own line lengthens the previous gap");
  assert.equal(ps[3].pauseAfter, undefined);
});

test("headings inside Narration are refused, not spoken", () => {
  assert.throws(() => parseScript(SCRIPT.replace('[act:1 "The poles"]', "# Act 1 · The poles")), /heading/);
});

test("unbalanced braces are refused", () => {
  assert.throws(() => parseScript(SCRIPT.replace("{packed mud}", "{packed mud")), /unbalanced/);
});

test("scripts without notes parse as before", () => {
  const ps = parseScript(`## Narration\n\n[b1] One. [b2] Two.\n\n[b3] Three.\n`);
  assert.deepEqual(ps.map(words), ["One. Two.", "Three."]);
  assert.ok(ps.every((p) => p.pauseAfter === undefined));
});

test("short paragraphs can merge without crossing acts or explicit pauses", () => {
  const ps = parseScript(`## Narration

[act:0 "A"]
[b1] One.

[b2] Two. {pause 1s}

[b3] Three.

[act:1 "B"]
[b4] Four.
`);
  const merged = mergeShortParagraphs(ps, 100);
  assert.equal(merged.length, 3);
  assert.equal(words(merged[0]), "One. Two.");
  assert.equal(merged[0].pauseAfter, 1);
  assert.equal(words(merged[1]), "Three.");
  assert.deepEqual(merged[2].act, { n: 1, title: "B" });
});

test("merge is opt-in and does not mutate parsed paragraphs", () => {
  const ps = parseScript(`## Narration\n\n[b1] One.\n\n[b2] Two.\n`);
  assert.equal(mergeShortParagraphs(ps, 0), ps);
  const merged = mergeShortParagraphs(ps, 100);
  assert.deepEqual(merged.map(words), ["One. Two."]);
  assert.deepEqual(ps.map(words), ["One.", "Two."]);
});

test("voice tags give a paragraph to another speaker and block merging across speakers", () => {
  const ps = parseScript(`## Narration

[b1] One.

<!-- voice: drasko -->
[b2] Two.

<!-- glas: Glavari (knez Rogan) -->
[b3] Three.

[b4] Four.
`);
  assert.deepEqual(ps.map((p) => p.voice ?? null), [null, "drasko", "glavari", null]);
  assert.deepEqual(ps.map(words), ["One.", "Two.", "Three.", "Four."]);
  const merged = mergeShortParagraphs(ps, 100);
  assert.equal(merged.length, 4);
});
