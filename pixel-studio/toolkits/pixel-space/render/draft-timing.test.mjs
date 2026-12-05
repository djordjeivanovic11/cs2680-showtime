import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { estimateDraftTiming, selectTiming, timingProvenance, timingBanner, writeDraftTiming, draftOut, syllables, DRAFT_SOURCE } from "./draft-timing.mjs";
import { createTiming } from "../runtime/timing.js";
import { loadFilm } from "./load.mjs";
import { plan } from "./render.mjs";

const SCRIPT = `# T

## Narration

[act:0 "Open"]
[b1] A small key goes down, [b2] and the light turns on.

[act:1 "Inside"]
[b3] Inside the box, 12 tiny gates flip. [b4] The light stays on.
`;

const RUNTIME = new URL("../runtime/index.js", import.meta.url).href;
const FILM_JS = `import { film, sequence } from ${JSON.stringify(RUNTIME)};
export default film({ title: "t", size: [480, 270], scale: 8, fps: 10, palette: { name: "t", colors: { bg: "#000000" } },
  sequences: [sequence({ id: "s", span: ["b1"], draw: (g) => {} })] });
`;

function fixture({ production = null } = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "draft-timing-"));
  fs.writeFileSync(path.join(dir, "script.md"), SCRIPT);
  fs.writeFileSync(path.join(dir, "film.js"), FILM_JS);
  if (production) {
    fs.mkdirSync(path.join(dir, "audio"));
    fs.writeFileSync(path.join(dir, "audio", "timing.json"), JSON.stringify(production));
  }
  return dir;
}

const REAL = { source: "elevenlabs", synthetic: false, duration: 5, beats: { b1: 0.1, b2: 1, b3: 2, b4: 3 }, words: [{ w: "A", start: 0.1, end: 0.2 }, { w: "light", start: 1.4, end: 1.7 }], acts: {} };

test("estimate: every scripted beat and word, monotonic, deterministic", () => {
  const a = estimateDraftTiming(SCRIPT);
  assert.deepEqual(a, estimateDraftTiming(SCRIPT));
  assert.deepEqual(Object.keys(a.beats).sort(), ["b1", "b2", "b3", "b4"]);
  assert.equal(a.words.length, SCRIPT.split("## Narration")[1].replace(/\[[^\]]*\]/g, " ").split(/\s+/).filter(Boolean).length);
  for (let i = 1; i < a.words.length; i++) assert.ok(a.words[i].start >= a.words[i - 1].end, `word ${i} overlaps`);
  for (const w of a.words) assert.ok(w.end > w.start);
  assert.ok(a.beats.b1 < a.beats.b2 && a.beats.b2 < a.beats.b3 && a.beats.b3 < a.beats.b4);
  assert.equal(a.beats.b2, a.words.find((w) => w.w === "and").start);
  assert.equal(a.words.find((w) => w.w === "12").said, "twelve");
  assert.deepEqual(Object.keys(a.acts), ["act0", "act1"]);
  assert.ok(a.duration > a.words.at(-1).end);
});

test("estimate: rate scales speech; act gap longer than a paragraph gap", () => {
  const slow = estimateDraftTiming(SCRIPT, { wpm: 100 });
  const fast = estimateDraftTiming(SCRIPT, { wpm: 200 });
  assert.ok(slow.duration > fast.duration);
  assert.throws(() => estimateDraftTiming(SCRIPT, { wpm: 0 }), /wpm/);
  const t = estimateDraftTiming(SCRIPT);
  const lastOfP1 = t.words.find((w) => w.w === "on.");
  assert.ok(t.beats.b3 - lastOfP1.end >= 1.2 - 1e-9);
});

test("estimate: provenance is explicit", () => {
  const t = estimateDraftTiming(SCRIPT);
  assert.equal(t.source, DRAFT_SOURCE);
  assert.equal(t.synthetic, true);
  assert.equal(t.draft, true);
  assert.match(t.estimate.warning, /ESTIMATED/);
  assert.match(t.estimate.scriptSha256, /^[0-9a-f]{64}$/);
});

test("cues: beat, word, repeat-word and offset cues resolve on draft timing", () => {
  const json = estimateDraftTiming(SCRIPT);
  const T = createTiming(json, { fps: 30 });
  assert.equal(T.resolve("b3"), json.beats.b3);
  const lights = json.words.filter((w) => w.w.startsWith("light"));
  assert.equal(T.resolve("w:light"), lights[0].start);
  assert.equal(T.resolve("w:light#2"), lights[1].start);
  assert.ok(Math.abs(T.resolve("b2+0.5s") - (json.beats.b2 + 0.5)) < 1e-9);
  assert.equal(T.synthetic, true);
});

test("select: default is audio/timing.json, unchanged and production", () => {
  const dir = fixture({ production: REAL });
  const sel = selectTiming(dir);
  assert.equal(sel.kind, "audio");
  assert.equal(sel.production, true);
  assert.deepEqual(sel.json, REAL);
  assert.equal(timingBanner(sel), null);
  assert.deepEqual(selectTiming(dir, "audio").json, REAL);
});

test("select: no production timing still fails without an explicit --timing", () => {
  const dir = fixture();
  assert.throws(() => selectTiming(dir), /no audio\/timing\.json/);
  assert.throws(() => selectTiming(dir, true), /needs a value/);
});

test("select: draft is opt-in, never written to audio/, and labelled", () => {
  const dir = fixture({ production: REAL });
  const sel = selectTiming(dir, "draft");
  assert.equal(sel.kind, "draft");
  assert.equal(sel.production, false);
  assert.match(timingBanner(sel), /DRAFT ESTIMATED TIMING/);
  assert.deepEqual(JSON.parse(fs.readFileSync(path.join(dir, "audio", "timing.json"), "utf8")), REAL);
  const p = timingProvenance(sel);
  assert.equal(p.source, DRAFT_SOURCE);
  assert.equal(p.production, false);
  assert.ok(p.estimate.scriptSha256);
});

test("select: a timing file is non-production; a draft file is recognised", () => {
  const dir = fixture();
  const f = writeDraftTiming(dir, estimateDraftTiming(SCRIPT));
  assert.equal(f, draftOut(dir, "timing.json"));
  const sel = selectTiming(dir, f);
  assert.equal(sel.kind, "draft");
  assert.equal(sel.production, false);
  const other = path.join(dir, "other.json");
  fs.writeFileSync(other, JSON.stringify(REAL));
  assert.equal(selectTiming(dir, other).kind, "file");
  assert.equal(selectTiming(dir, other).production, false);
});

test("guard: draft timing cannot land in or masquerade as audio/timing.json", () => {
  const dir = fixture();
  const json = estimateDraftTiming(SCRIPT);
  assert.throws(() => writeDraftTiming(dir, json, path.join(dir, "audio", "timing.json")), /refusing/);
  fs.mkdirSync(path.join(dir, "audio"));
  fs.writeFileSync(path.join(dir, "audio", "timing.json"), JSON.stringify(json));
  assert.throws(() => selectTiming(dir), /draft estimated timing/);
});

test("load + plan: selected timing drives the film and the cache key", async () => {
  const dir = fixture({ production: REAL });
  const prod = await loadFilm(dir);
  const draft = await loadFilm(dir, { timing: "draft" });
  assert.equal(prod.timingSel.production, true);
  assert.equal(draft.timingSel.kind, "draft");
  assert.equal(prod.film.frameCount, Math.ceil(REAL.duration * 10));
  assert.equal(draft.film.frameCount, Math.ceil(draft.timingSel.json.duration * 10));
  const reused = await loadFilm(dir, { timingSel: draft.timingSel });
  assert.equal(reused.film.frameCount, draft.film.frameCount);
  const [pp, pd] = [await plan(prod), await plan(draft)];
  assert.ok(pp.segments[0].key && pd.segments[0].key);
  assert.notEqual(pp.segments[0].key, pd.segments[0].key);
});
