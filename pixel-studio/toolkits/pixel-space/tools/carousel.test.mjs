// Tests for the carousel tool: node --test toolkits/pixel-space/tools/carousel.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { SIZE, SCALE, CROP, cropRect, parseSpec, defaultSpec, splitNumberPlate, wordCount, drawSlide } from "./carousel.mjs";
const { createCanvas } = createRequire(import.meta.url)("@napi-rs/canvas");

const good = () => ({
  source: "wells et al., j exp biol 1987",
  slides: [
    { kind: "cover", at: 1 },
    { kind: "option", at: 5, letter: "a", number: "45", unit: "beats a minute" },
    { kind: "option", at: 9, letter: "b", number: "120", unit: "beats a minute" },
    { kind: "answer", at: 12, number: "0", unit: "beats a minute", text: ["jetting stops its main heart."] },
  ],
});

test("size is 4:5 and the crop is an integer scale of the 360x640 canvas", () => {
  assert.deepEqual([SIZE.w, SIZE.h], [1080, 1350]);
  assert.equal(SIZE.w / SCALE, 360); assert.equal(CROP.h, 450); assert.ok(Number.isInteger(CROP.h));
});
test("cropRect centres on the hero and stays inside the canvas", () => {
  assert.equal(cropRect([180, 320]).sy, 95);
  assert.equal(cropRect([180, 10]).sy, 0);
  assert.equal(cropRect([180, 630]).sy, 190);
  assert.ok(Number.isInteger(cropRect([180, 301.4]).sy));
});
test("parseSpec accepts a good spec and counts words", () => {
  const { spec, warnings } = parseSpec(JSON.stringify(good()));
  assert.equal(spec.slides.length, 4); assert.deepEqual(warnings, []);
  assert.equal(wordCount(["a b", "c"]), 3);
});
test("parseSpec lists every error", () => {
  const s = good(); s.source = ""; s.slides[0].kind = "option"; delete s.slides[3].text;
  assert.throws(() => parseSpec(s), /source is required[\s\S]*because-line[\s\S]*slide 1 must be the cover/);
});
test("guess before reveal, one answer, placeholders refused", () => {
  const a = good(); a.slides.splice(1, 2);
  a.slides.push({ kind: "close", at: 0.5, text: ["x"] });
  assert.throws(() => parseSpec(a), /guess before reveal/);
  const b = good(); b.slides[1].number = "?";
  assert.throws(() => parseSpec(b), /placeholder/);
});
test("a slide over 12 words is a warning, not an error", () => {
  const s = good(); s.slides[3].text = ["one two three four five six seven eight nine ten eleven twelve thirteen"];
  assert.ok(parseSpec(s).warnings[0].includes("words"));
});
test("splitNumberPlate and defaultSpec", () => {
  assert.deepEqual(splitNumberPlate(["*0* beats", "a minute"]), { number: "0", unit: "beats a minute" });
  assert.equal(splitNumberPlate(["gone *before*", "you can move"]), null);
  const d = defaultSpec({ short: { question: "why x?", beats: [{ id: "b2", plate: ["*0* beats", "a minute"], src: "s 1987" }] },
    timing: { duration: 60, beats: { b1: 0, b2: 10, b3: 20, b4: 30 } }, guess: ["1", "2", "0"] });
  assert.equal(d.slides.length, 6); assert.equal(d.slides[4].number, "0"); assert.equal(d.question, "why x");
  assert.throws(() => parseSpec(d), /placeholder/);   // the draft must be rewritten before it renders
});
test("every slide kind draws at 1080x1350", () => {
  const brand = { paper: "#F3F0E8", accent: "#FF4A1C", wordmark: "why arcade", drawMark: () => ({ R: 80 }),
    fonts: { words: { family: "sans-serif" }, number: { family: "monospace" }, display: { family: "sans-serif" } } };
  const pic = createCanvas(360, 640);
  const { spec } = parseSpec(good());
  for (const sl of [...spec.slides, { kind: "close", at: 0, text: ["the whole minute is on our page"] }]) {
    const c = createCanvas(SIZE.w, SIZE.h);
    drawSlide(c, pic, sl, { brand, spec, i: 1, n: 5, question: "why x" });
    assert.equal(c.width, 1080); assert.equal(c.height, 1350);
  }
});
