// `plateAt` on a beat (runtime/beatsheet.js, kit/shortbrand.js): the plate comes on that many seconds into its beat.
//   node --test toolkits/pixel-space/runtime/beatsheet.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { planShort, plateAtProblem, parseSay, sayWords } from "./beatsheet.js";
import { planOf } from "./shortplan.js";
import { makeOverlay, LAYOUT } from "../kit/shortbrand.js";

const short = (b2 = {}) => ({
  bpm: 120,
  beats: [
    { id: "b1", plate: ["why is it *so*?"], beats: 4 },
    { id: "b2", plate: ["because of *this*"], src: "someone, 2005", beats: 8, ...b2 },
    { id: "b3", plate: ["and that"], beats: 8 },
  ],
});

test("without plateAt, or with plateAt 0, the plan is what it was", () => {
  const base = planShort(short());
  assert.deepEqual(base.problems, []);
  assert.equal(base.beats[1].start, 2);
  assert.equal(base.words.find((w) => w.chunk === "b2").start, 2.1);        // start + lead, as before
  const zero = planShort(short({ plateAt: 0 }));
  assert.deepEqual(zero.problems, []);
  assert.deepEqual(zero.words, base.words);
  assert.deepEqual(zero.beats.map(({ plateAt, ...b }) => b), base.beats);
  assert.equal(zero.duration, base.duration);
});

test("plateAt moves the plate's word times, not the beats", () => {
  const base = planShort(short()), late = planShort(short({ plateAt: 1.5 }));
  assert.deepEqual(late.problems, []);
  assert.deepEqual(late.beats.map((b) => [b.start, b.end]), base.beats.map((b) => [b.start, b.end]));
  const w0 = base.words.filter((w) => w.chunk === "b2"), w1 = late.words.filter((w) => w.chunk === "b2");
  assert.deepEqual(w1.map((w) => w.start), w0.map((w) => Math.round((w.start + 1.5) * 1000) / 1000));
  assert.deepEqual(late.words.filter((w) => w.chunk !== "b2"), base.words.filter((w) => w.chunk !== "b2"));
});

test("a negative plateAt, one at or past the end of the beat, or one that is not a number is a plan problem", () => {
  assert.match(planShort(short({ plateAt: -0.5 })).problems.join("\n"), /b2: plateAt is -0\.5 s \(it cannot be negative\)/);
  assert.match(planShort(short({ plateAt: 4 })).problems.join("\n"), /b2: plateAt is 4 s, past the end of the beat \(4 s long\)/);
  assert.match(planShort(short({ plateAt: 9 })).problems.join("\n"), /past the end of the beat/);
  assert.match(planShort(short({ plateAt: "1" })).problems.join("\n"), /b2: plateAt must be a number of seconds/);
  assert.match(planShort(short({ plateAt: NaN })).problems.join("\n"), /b2: plateAt must be a number of seconds/);
  assert.deepEqual(planShort(short({ plateAt: 3.9 })).problems, []);
  assert.equal(plateAtProblem({ id: "b2", dur: 4 }), null);
});

test("a beat lengthened for the voice is checked on its final length", () => {
  // b1's line runs 5 s, so b1 (2 s on the grid) is stretched until b2's line can start: a plateAt inside the stretched beat is fine
  const s = { bpm: 120, voice: { durations: { b1: 5, b2: 1 } }, beats: [
    { id: "b1", plate: ["one"], beats: 4, say: "a long line", plateAt: 3 },
    { id: "b2", plate: ["two"], beats: 4, say: "short" } ] };
  const plan = planShort(s);
  assert.ok(plan.beats[0].dur > 3);
  assert.deepEqual(plan.problems, []);
});

// A recording 2D context: enough of the Canvas API for the overlay's words, noting each text draw and its alpha.
function recorder() {
  const texts = [];
  const ctx = {
    globalAlpha: 1, font: "", fillStyle: "", textBaseline: "", imageSmoothingEnabled: false,
    _stack: [],
    save() { this._stack.push(this.globalAlpha); }, restore() { this.globalAlpha = this._stack.pop() ?? 1; },
    measureText: (s) => ({ width: [...s].length * 10 }),
    fillText(text, x, y) { texts.push({ text, a: this.globalAlpha, y }); },
    createLinearGradient: () => ({ addColorStop() {} }),
    clearRect() {}, fillRect() {}, drawImage() {}, translate() {}, scale() {}, beginPath() {}, rect() {}, clip() {},
  };
  return { ctx, texts };
}
const brand = {
  ink: "#121110", paper: "#f4efe6", accent: "#e8452c", wordmark: "why arcade",
  fonts: { words: { family: "w" }, number: { family: "n" }, display: { family: "d" } },
  drawMark: () => ({ R: 1, box: {} }), markBox: () => ({ x0: 0, x1: 1, y0: 0, y1: 1 }),
};
const drawn = (s, t) => {
  const { ctx, texts } = recorder();
  makeOverlay(planOf(s), brand).draw(ctx, { t, pic: {}, pic0: () => ({}) });
  return texts;
};
const peak = (hit) => (hit.length ? Math.max(...hit.map((x) => x.a)) : 0);
const plateAlpha = (s, t, word) => peak(drawn(s, t).filter((x) => x.text.includes(word)));
// the source cue is drawn a letter at a time on the line under the plate
const srcAlpha = (s, t) => peak(drawn(s, t).filter((x) => x.y > LAYOUT.words.bottom + 30));

test("the overlay holds a late plate (and its source cue) back until plateAt, then brings it on as it would at the beat's start", () => {
  const base = short(), late = short({ plateAt: 1.5 });
  // unchanged film: the plate is coming on 0.1 s into its beat and is full by 0.3 s
  assert.ok(plateAlpha(base, 2.1, "because") > 0);
  assert.equal(plateAlpha(base, 2.3, "because"), 1);
  // late plate: nothing before plateAt, the same fade 1.5 s later, and the same fade out at the beat's end
  for (const t of [2.0, 2.1, 2.3, 3.0, 3.5]) {
    assert.equal(plateAlpha(late, t, "because"), 0, `plate at ${t}`);
    assert.equal(srcAlpha(late, t), 0, `source cue at ${t}`);
  }
  assert.equal(plateAlpha(late, 3.6, "because"), plateAlpha(base, 2.1, "because"));
  assert.equal(plateAlpha(late, 3.8, "because"), 1);
  assert.equal(srcAlpha(late, 3.8), srcAlpha(base, 2.3));
  assert.ok(srcAlpha(base, 2.3) > 0);
  assert.equal(plateAlpha(late, 5.95, "because"), plateAlpha(base, 5.95, "because"));
  // the other beats' plates are untouched
  for (const t of [0, 0.5, 1.9, 6.1, 7]) for (const w of ["why", "and"]) assert.equal(plateAlpha(late, t, w), plateAlpha(base, t, w), `${w} at ${t}`);
});

test("a late plate on the first beat is not on frame one", () => {
  const s = short(); s.beats[0].plateAt = 0.8;
  assert.equal(plateAlpha(s, 0, "why"), 0);
  assert.equal(plateAlpha(s, 1.2, "why"), 1);
  assert.equal(plateAlpha(short(), 0, "why"), 1);
});

test("the overlay refuses a plan with a bad plateAt, so a film with one does not load", () => {
  assert.throws(() => makeOverlay(planOf(short({ plateAt: -1 })), brand), /b2: plateAt is -1 s/);
  assert.throws(() => makeOverlay(planOf(short({ plateAt: 4.5 })), brand), /past the end of the beat/);
});

// Fast format: *emphasis* in a spoken line never reaches what is spoken.
test("parseSay strips the marks and flags the marked words", () => {
  const p = parseSay("It is *taller* than a *whole skyscraper*.");
  assert.equal(p.text, "It is taller than a whole skyscraper.");
  assert.deepEqual(p.words.filter((w) => w.emph).map((w) => w.w), ["taller", "whole", "skyscraper."]);
  for (const w of p.words) assert.equal(p.text.slice(w.c0, w.c1), w.w);
  assert.equal(sayWords("a *b* c"), 3);
});

test("an unmarked line is spoken exactly as written (old cache keys hold)", () => {
  const line = "  Gravity pulls you down,  faster and faster.  ";
  assert.equal(parseSay(line).text, line.trim());
  assert.ok(parseSay(line).words.every((w) => !w.emph));
});

test("plan.voice carries the spoken text, and emph only on marked lines", () => {
  const plan = planShort({ bpm: 120, beats: [
    { id: "b1", plate: ["one"], beats: 8, say: "This is *huge*." },
    { id: "b2", plate: ["two"], beats: 8, say: "Plain line." } ] });
  assert.equal(plan.voice[0].text, "This is huge.");
  assert.deepEqual(plan.voice[0].emph, ["huge."]);
  assert.equal(plan.voice[1].text, "Plain line.");
  assert.equal("emph" in plan.voice[1], false);
  assert.deepEqual(plan.problems, []);
});

test("an unclosed emphasis mark is a plan problem", () => {
  const plan = planShort({ bpm: 120, beats: [{ id: "b1", plate: ["one"], beats: 8, say: "This is *huge." }] });
  assert.ok(plan.problems.some((p) => /unclosed/.test(p)));
});
