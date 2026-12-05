// node --test toolkits/pixel-space/tools/colorcheck.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import {
  THRESHOLDS,
  actsFrom,
  colourInfo,
  failing,
  flagShot,
  frameStats,
  histogram,
  histogramStats,
  hueName,
  isNight,
  mergeHistogram,
  parseOverrides,
  sampleFrames,
  shotsFor,
  statusOf,
  weightedMeans,
} from "./colorcheck.mjs";

const W = 48;
const H = 27;

/** RGBA buffer filled by fn(x, y) -> [r, g, b]. */
function image(fn) {
  const px = new Uint8Array(W * H * 4);
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const [r, g, b] = fn(x, y);
      px.set([r, g, b, 255], (y * W + x) * 4);
    }
  return px;
}

const rgb = (r, g, b) => r | (g << 8) | (b << 16);
const grey = image((x) => (x < W / 2 ? [90, 90, 92] : [140, 140, 140]));
// Bars of the night-city accents: yellow, orange, cyan, red, green, pink.
const BARS = [
  [255, 212, 71],
  [255, 154, 60],
  [79, 214, 232],
  [255, 90, 95],
  [43, 181, 143],
  [255, 143, 168],
];
const vivid = image((x) => BARS[Math.floor((x * BARS.length) / W)]);
const dark = image((x) => (x % 2 ? [17, 19, 46] : [27, 31, 71])); // night sky ramp only

test("colourInfo: hue, saturation and grey", () => {
  const red = colourInfo(rgb(255, 0, 0));
  assert.equal(red.hue, 0);
  assert.equal(red.sat, 1);
  assert.ok(Math.abs(red.luma - 0.2126) < 1e-4);
  assert.equal(colourInfo(rgb(0, 0, 255)).hue, 240);
  assert.equal(colourInfo(rgb(128, 128, 128)).grey, true);
  // Near-black navy is saturated in HSV but has no visible hue.
  assert.equal(colourInfo(rgb(13, 11, 18)).grey, true);
  assert.equal(colourInfo(rgb(17, 19, 46)).grey, false);
  assert.equal(hueName(0), "red");
  assert.equal(hueName(45), "yellow");
  assert.equal(hueName(230), "blue");
  assert.equal(hueName(null), "none");
});

test("a grey image is flagged DULL", () => {
  const st = frameStats(grey);
  assert.equal(st.greyShare, 1);
  assert.ok(st.colourfulness < 2, `M ${st.colourfulness}`);
  assert.equal(st.dominantHue, null);
  assert.ok(flagShot(st).includes("DULL"));
});

test("a vivid image passes", () => {
  const accent = new Set(BARS.slice(0, 5).map(([r, g, b]) => rgb(r, g, b)));
  const st = frameStats(vivid, { accent });
  assert.ok(st.colourfulness > 59, `M ${st.colourfulness} should be "quite colourful"`);
  assert.ok(st.saturation > 0.6);
  assert.equal(st.greyShare, 0);
  assert.ok(st.hueSpread > 0.3, `hue spread ${st.hueSpread}`);
  assert.ok(st.warmth > 0, "mostly reds, oranges and yellows");
  assert.ok(Math.abs(st.accentShare - 5 / 6) < 0.05, `accent ${st.accentShare}`);
  assert.equal(st.colours, 6);
  assert.deepEqual(flagShot(st), []);
});

test("a dark night frame is DARK unless marked night", () => {
  const st = frameStats(dark);
  assert.ok(st.luminance < THRESHOLDS.darkLuma);
  assert.ok(st.warmth < -0.9, "all blue");
  // Two tones of one navy are dull as well as dark: night is no excuse for one hue.
  assert.deepEqual(flagShot(st, { minColours: 2 }), ["FLAT", "DULL", "DARK"]);
  assert.deepEqual(flagShot(st, { night: true, minColours: 12 }), ["DULL"]);
  // Thresholds override per film.
  assert.deepEqual(flagShot(st, { night: true, minColours: 12, thresholds: { dullColourfulness: 0 } }), []);
});

test("a vivid accent on a grey field is still DULL by grey share", () => {
  const img = image((x) => (x < 8 ? [255, 90, 95] : [128, 128, 130]));
  const st = frameStats(img);
  assert.ok(st.greyShare > THRESHOLDS.greyShareMax);
  assert.ok(flagShot(st).includes("DULL"));
});

test("histograms pool frames; alpha 0 counts as black", () => {
  const h = mergeHistogram(histogram(grey), histogram(vivid));
  const st = histogramStats(h);
  assert.equal(st.pixels, 2 * W * H);
  assert.ok(Math.abs(st.greyShare - 0.5) < 1e-9);
  const t = new Uint8Array(8); // two transparent pixels
  assert.deepEqual([...histogram(t)], [[0, 2]]);
  // Unaligned views are copied, not misread.
  const buf = new Uint8Array(9);
  buf.set([255, 0, 0, 255, 0, 0, 255, 255], 1);
  assert.deepEqual([...histogram(buf.subarray(1))].sort(), [[rgb(0, 0, 255), 1], [rgb(255, 0, 0), 1]].sort());
});

test("stats are deterministic", () => {
  assert.deepEqual(frameStats(vivid), frameStats(vivid));
});

test("shots: beat spans intersected with sequences", () => {
  const seqs = [
    { id: "s01", start: 0, end: 7.1 },
    { id: "s02", start: 7.1, end: 12.76 },
  ];
  const shots = shotsFor({ beats: { b2: 3.04, b1: 0.4, b3: 7.12, b4: 8.96 }, sequences: seqs, duration: 12.76, fps: 30 });
  // b3 begins 0.02 s after s02 starts: the sliver of b2 inside s02 is dropped.
  assert.deepEqual(
    shots.map((s) => [s.id, s.seq, s.f0, s.f1]),
    [
      ["b1", "s01", 0, 92],
      ["b2", "s01", 92, 213],
      ["b3", "s02", 214, 269],
      ["b4", "s02", 269, 383],
    ],
  );
  // A beat spanning two sequences becomes two shots.
  const two = shotsFor({ beats: { b1: 0, b2: 5 }, sequences: [{ id: "a", start: 0, end: 2 }, { id: "b", start: 2, end: 10 }], duration: 10, fps: 30 });
  assert.deepEqual(two.map((s) => s.id), ["b1/a", "b1/b", "b2"]);
  // No beats: one shot per sequence.
  assert.deepEqual(shotsFor({ beats: {}, sequences: seqs, duration: 12.76, fps: 30 }).map((s) => s.id), ["s01", "s02"]);
});

test("sampleFrames: start, middle, end and every 2 s", () => {
  assert.deepEqual(sampleFrames(0, 300, 30, 2), [0, 60, 120, 149, 180, 240, 299]);
  assert.deepEqual(sampleFrames(10, 11, 30), [10]);
  assert.deepEqual(sampleFrames(10, 13, 30), [10, 11, 12]);
});

test("acts, weighted means, overrides", () => {
  const acts = actsFrom({ beats: { b1: 0.4, b9: 60 }, acts: { act1: { title: "Two", beat: "b9" }, act0: { title: "One", t: 0.4 } } });
  assert.deepEqual(acts.map((a) => [a.id, a.t]), [["act0", 0], ["act1", 60]]);
  assert.deepEqual(actsFrom({ beats: {} }).map((a) => a.id), ["all"]);

  const m = weightedMeans(
    [
      { dur: 1, stats: { colourfulness: 10, saturation: 0.5, dominantHue: 350 } },
      { dur: 3, stats: { colourfulness: 50, saturation: 0.5, dominantHue: 10 } },
    ],
    ["colourfulness"],
  );
  assert.equal(m.colourfulness, 40);
  assert.ok(m.dominantHue > 0 && m.dominantHue < 10, `circular mean ${m.dominantHue}`);

  const o = parseOverrides({ night: ["b12", "s04"], thresholds: { darkLuma: 0.02 } });
  assert.equal(o.thresholds.darkLuma, 0.02);
  assert.equal(o.thresholds.dullColourfulness, THRESHOLDS.dullColourfulness);
  assert.ok(isNight({ id: "b12", beat: "b12", seq: "s01" }, o.night));
  assert.ok(isNight({ id: "b3/s04", beat: "b3", seq: "s04" }, o.night));
  assert.ok(!isNight({ id: "b3", beat: "b3", seq: "s01" }, o.night));
  assert.throws(() => parseOverrides({ thresholds: { darkness: 1 } }), /unknown threshold/);
  assert.throws(() => parseOverrides({ nite: [] }), /unknown key/);
  assert.throws(() => parseOverrides({ night: "b12" }), /array of strings/);
  assert.throws(() => parseOverrides({ thresholds: [1] }), /must be an object/);
  // timing.js documents acts as { at: "b9" }.
  assert.deepEqual(actsFrom({ beats: { b1: 0, b9: 60 }, acts: { act1: { at: "b9" }, act0: { at: "b1" } } }).map((a) => a.t), [0, 60]);
});

test("exempt shots keep their flags but do not fail", () => {
  const o = parseOverrides({ exempt: ["b1"] });
  const shots = [
    { id: "b1", beat: "b1", seq: "s01", flags: ["DULL", "DARK"] },
    { id: "b2", beat: "b2", seq: "s01", flags: [] },
  ];
  for (const s of shots) s.exempt = isNight(s, o.exempt);
  assert.deepEqual(failing(shots), []);
  assert.equal(statusOf(shots[0]), "DULL DARK (exempt)");
  assert.equal(statusOf(shots[1]), "ok");
  assert.equal(statusOf({ flags: [], night: true }), "night");
});
