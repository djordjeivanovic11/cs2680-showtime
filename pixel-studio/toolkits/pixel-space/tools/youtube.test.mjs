// node --test toolkits/pixel-space/tools/youtube.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { parseScript } from "../../../skills/voiceover/scripts/parse-script.mjs";
import {
  formatTimestamp, scriptActs, estimateTiming, buildChapters, validateChapters, tagsLength, checkLimits,
  parseTopTitles, parseSources, citation, briefSummary, sourcesLine, splitBlocks, buildDescription, checkHashtags, LIMITS,
} from "./youtube.mjs";

const SCRIPT = `## Narration

[act:0 "Cold open"]
[b1] One two three four five six seven eight nine ten.

[act:1 "The middle"]
[b2] One two three four five six seven eight nine ten. {pause 3s}

[b3] One two three four five.

[act:2 "The end"]
[b4] One two three four five six seven eight nine ten.
`;

test("formatTimestamp uses YouTube's forms and floors", () => {
  assert.equal(formatTimestamp(0), "0:00");
  assert.equal(formatTimestamp(9.99), "0:09");
  assert.equal(formatTimestamp(247.2), "4:07");
  assert.equal(formatTimestamp(3723), "1:02:03");
});

test("chapters come from acts; first forced to 0:00; starts floored", () => {
  const acts = scriptActs(parseScript(SCRIPT));
  assert.deepEqual(acts.map((a) => a.title), ["Cold open", "The middle", "The end"]);
  const timing = { act0: { n: 0, title: "Cold open", t: 0.4 }, act1: { n: 1, title: "The middle", t: 41.7 }, act2: { n: 2, title: "The end", t: 95.2 } };
  const { chapters, problems, warnings } = buildChapters(acts, timing, 130);
  assert.deepEqual(problems, []);
  assert.deepEqual(warnings, []);
  assert.deepEqual(chapters.map((c) => [c.t, c.end, c.title]), [[0, 41, "Cold open"], [41, 95, "The middle"], [95, 130, "The end"]]);
  assert.deepEqual(validateChapters(chapters, 130), []);
});

test("missing act time is a problem, renamed act a warning", () => {
  const acts = [{ n: 0, title: "A" }, { n: 1, title: "B" }];
  const r = buildChapters(acts, { act0: { n: 0, title: "Old A", t: 0 } }, 60);
  assert.equal(r.problems.length, 1);
  assert.match(r.problems[0], /act 1 "B"/);
  assert.match(r.warnings[0], /Old A/);
});

test("validateChapters: count, 0:00, ascending, 10 s minimum", () => {
  const ch = (pairs) => pairs.map(([t, title]) => ({ t, title }));
  assert.match(validateChapters(ch([[0, "a"], [30, "b"]]), 60).join("\n"), /at least 3/);
  assert.match(validateChapters(ch([[5, "a"], [30, "b"], [50, "c"]]), 80).join("\n"), /not 0:00/);
  assert.match(validateChapters(ch([[0, "a"], [30, "b"], [30, "c"]]), 80).join("\n"), /does not come after/);
  assert.match(validateChapters(ch([[0, "a"], [9, "b"], [30, "c"]]), 80).join("\n"), /"a" is 9\.0 s long/);
  assert.match(validateChapters(ch([[0, "a"], [20, "b"], [30, "c"]]), 39).join("\n"), /"c" is 9\.0 s long/);
  assert.deepEqual(validateChapters(ch([[0, "a"], [10, "b"], [20, "c"]]), 30), []);
});

test("estimateTiming follows the voiceover's pauses", () => {
  const p = parseScript(SCRIPT);
  const { acts, duration } = estimateTiming(p, { wpm: 60, pause: { lead: 0.5, paragraph: 1, act: 2, tail: 1 } });
  // lead 0.5 + 10 s; act gap 2 -> act1 at 12.5; +10; {pause 3s} -> 25.5 +5 = 30.5; act gap max(2, null) -> 32.5; +10 +1 tail
  assert.equal(acts.act0.t, 0);
  assert.equal(acts.act1.t, 12.5);
  assert.equal(acts.act2.t, 32.5);
  assert.equal(duration, 43.5);
  assert.throws(() => estimateTiming(p, { wpm: 0 }));
});

test("tagsLength counts commas and quotes for tags with spaces", () => {
  assert.equal(tagsLength([]), 0);
  assert.equal(tagsLength(["Foo-Baz"]), 7);
  assert.equal(tagsLength(["Foo Baz"]), 9);
  assert.equal(tagsLength(["ab", "c d"]), 2 + 5 + 1);
});

test("checkLimits: titles, description bytes, angle brackets, tags", () => {
  const ok = { titles: ["a", "b", "c"], description: "hello", tags: ["x"] };
  assert.deepEqual(checkLimits(ok), []);
  assert.match(checkLimits({ ...ok, titles: ["a", "b"] }).join(), /need 3/);
  assert.match(checkLimits({ ...ok, titles: ["a", "b", "x".repeat(101)] }).join(), /101 characters/);
  assert.deepEqual(checkLimits({ ...ok, titles: ["a", "b", "é".repeat(100)] }), []);
  assert.match(checkLimits({ ...ok, titles: ["a <b>", "b", "c"] }).join(), /< or >/);
  assert.deepEqual(checkLimits({ ...ok, description: "x".repeat(5000) }), []);
  assert.match(checkLimits({ ...ok, description: "x".repeat(4999) + "é" }).join(), /5001 bytes/);
  assert.match(checkLimits({ ...ok, description: "see <here>" }).join(), /< or >/);
  const tags = Array.from({ length: 50 }, (_, i) => `tag ${String(i).padStart(4, "0")}`); // 10 + 1 comma each
  assert.equal(tagsLength(tags), 50 * 10 + 49);
  assert.match(checkLimits({ ...ok, tags }).join(), /549 characters/);
});

test("parseTopTitles reads the Top 3 and keeps table periods", () => {
  const md = `## 30 titles
| # | Title | chars | note |
|---|---|---|---|
| 1 | Why X | 5 | |
| 2 | It Rots. It Stands. | 19 | |

## Top 3

1. **Why X.** It states the paradox.
2. **It Rots. It Stands.** Honest.
3. **What Is Under X?** Image first.

## The promise
1. **Not a title.**
`;
  assert.deepEqual(parseTopTitles(md), ["Why X", "It Rots. It Stands.", "What Is Under X?"]);
  assert.deepEqual(parseTopTitles("# nothing"), []);
});

test("parseSources joins wrapped lines and both bullet styles; citation strips markdown", () => {
  const md = `## Claims
S9. not a source
## Sources
S1. Author. *Title*, 2020.
  https://example.org/a. Archived: none captured. Accessed 2026-11-01.

- S2. Other, <https://example.org/b>

Not used (could not confirm): a rumour.
## Disputes
`;
  const s = parseSources(md);
  assert.deepEqual(s.map((x) => x.id), ["S1", "S2"]);
  assert.doesNotMatch(s[1].text, /Not used/);
  assert.equal(citation(s[0]), "S1. Author. Title, 2020. https://example.org/a. Accessed 2026-11-01.");
  assert.equal(citation(s[1]), "S2. Other, https://example.org/b");
});

test("briefSummary takes the Topic bullet, else the first paragraph", () => {
  assert.equal(briefSummary("# Brief\n\n- **Topic:** the Yugo, a small car\n  from Yugoslavia\n- **Purpose:** x\n"), "The Yugo, a small car from Yugoslavia.");
  assert.equal(briefSummary("# Brief\n\nNot a film. Uses `scenes/` here\n"), "Not a film. Uses scenes/ here.");
});

test("sourcesLine never attributes the work to AI", () => {
  assert.equal(sourcesLine({}), "Every fact is sourced below.");
  assert.equal(sourcesLine({ sourcesWhere: "in the pinned comment" }), "Every fact is sourced in the pinned comment.");
  assert.equal(sourcesLine({ sourcesWhere: null }), null);
});

test("splitBlocks never exceeds the limit", () => {
  const lines = Array.from({ length: 30 }, (_, i) => `${i}`.padEnd(40, "x"));
  const blocks = splitBlocks(lines, 100);
  assert.ok(blocks.every((b) => b.length <= 100));
  assert.equal(blocks.join("\n"), lines.join("\n"));
});

test("buildDescription moves an oversized source list to the pinned comment", () => {
  const chapters = [{ t: 0, title: "A" }, { t: 30, title: "B" }, { t: 60, title: "C" }];
  const disclosure = ({ sourcesWhere }) => sourcesLine({ sourcesWhere });
  const small = buildDescription({ intro: "Intro.", chapters, disclosure, sources: [{ id: "S1", text: "One." }] });
  assert.equal(small.sourcesIn, "description");
  assert.equal(small.description, "Intro.\n\nChapters\n0:00 A\n0:30 B\n1:00 C\n\nEvery fact is sourced below.\n\nSources\nS1. One.");
  const many = Array.from({ length: 60 }, (_, i) => ({ id: `S${i + 1}`, text: "x".repeat(250) }));
  const big = buildDescription({ intro: "Intro.", chapters, disclosure, sources: many, links: [{ label: "Site", url: "https://example.org" }] });
  assert.equal(big.sourcesIn, "pinned comment");
  assert.ok(Buffer.byteLength(big.description) <= LIMITS.descriptionBytes);
  assert.match(big.description, /full list of 60 sources is in the pinned comment/);
  assert.match(big.description, /sourced in the pinned comment/);
  assert.match(big.description, /Links\nSite: https:\/\/example.org/);
  assert.equal(big.comments.length, 2);
  assert.ok(big.comments.every((c) => c.length <= LIMITS.comment));
  const all = big.comments.join("\n");
  for (const s of many) assert.ok(all.includes(`${s.id}. `));
});

test("hashtags: at most 3, well formed, and the description's last line", () => {
  assert.deepEqual(checkHashtags(["#Midterms", "#History"]), []);
  assert.equal(checkHashtags(["#a", "#b", "#c", "#d"]).length, 1);
  assert.equal(checkHashtags(["Midterms", "#two words"]).length, 2);
  const chapters = [{ t: 0, title: "A" }, { t: 30, title: "B" }, { t: 60, title: "C" }];
  const d = buildDescription({ intro: "Intro.", chapters, disclosure: ({ sourcesWhere }) => sourcesLine({ sourcesWhere }), sources: [{ id: "S1", text: "One." }], hashtags: ["#Midterms"] });
  assert.ok(d.description.endsWith("\n\n#Midterms"));
});
