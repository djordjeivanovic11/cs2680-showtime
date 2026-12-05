// node --test skills/score-and-sfx/scripts/sound.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { buildMix, duckEnvelope, loopTo, peakIndex, phrases, relGain, SR } from "./mix.mjs";
import { DEFAULTS, RATES, levelProblems, musicPrompt, resolvePlan } from "./sound.mjs";

const words = [
  { w: "On", start: 1.0, end: 1.2 },
  { w: "a", start: 1.25, end: 1.3 },
  { w: "night", start: 1.4, end: 1.8 },
  { w: "Later", start: 5.0, end: 5.5 },
];

function fakeFilm() {
  const beats = { b1: 1.0, b2: 3.0 };
  return {
    duration: 8,
    timing: {
      words,
      resolve: (cue, span) => (cue === "start" ? span[0] : cue === "end" ? span[1] : beats[cue]),
    },
    sequences: [{ id: "s1", start: 0, end: 4 }, { id: "s2", start: 4, end: 8 }],
    transitions: [{ i: 1, kind: "dive", t0: 3.5, t1: 4.5 }],
    events: [{ sfx: "hit", at: "b2", t: 3.0, seq: "s1" }],
  };
}

const sound = (over = {}) => ({
  palette: "night city, soft analog synth",
  music: [{ ...DEFAULTS.music, id: "m01", from: "start", to: "end", prompt: "calm pulse" }],
  beds: [{ ...DEFAULTS.bed, seq: "s1", lib: "ambience/street" }, { ...DEFAULTS.bed, seq: "s2", lib: "ambience/inside" }],
  sfx: { hit: { ...DEFAULTS.sfx, lib: "impacts/hit", align: "peak" } },
  library: {
    "ambience/street": { ...DEFAULTS.library, prompt: "street", duration: 10, loop: true },
    "ambience/inside": { ...DEFAULTS.library, prompt: "inside", duration: 10, loop: true },
    "impacts/hit": { ...DEFAULTS.library, prompt: "hit", duration: 1 },
  },
  duck: { ...DEFAULTS.duck },
  master: { ...DEFAULTS.master },
  ...over,
});

const tone = (seconds, v = 0.1) => ({ L: new Float32Array(Math.round(seconds * SR)).fill(v), R: new Float32Array(Math.round(seconds * SR)).fill(v) });

test("phrases merge short gaps", () => {
  assert.deepEqual(phrases(words, 1.5), [{ start: 1.0, end: 1.8 }, { start: 5.0, end: 5.5 }]);
  assert.equal(phrases(words, 0.05).length, 4);
});

test("duck envelope: down under speech, up in the clear, ramps in between", () => {
  const env = duckEnvelope(8 * SR, SR, words, { db: -12, attack: 0.2, release: 0.6, mergeGap: 1.5 });
  const low = Math.pow(10, -12 / 20);
  assert.ok(Math.abs(env[Math.round(1.5 * SR)] - low) < 1e-6, "ducked under a word");
  assert.equal(env[Math.round(3.0 * SR)], 1, "clear in a long gap");
  const mid = env[Math.round(0.9 * SR)];
  assert.ok(mid < 1 && mid > low, "attack ramp starts before the first word");
  assert.ok(env[Math.round(2.0 * SR)] < 1 && env[Math.round(2.0 * SR)] > low, "release ramp after the phrase");
});

test("loops cover the length without dropouts at the seams", () => {
  const out = loopTo(tone(1.0, 0.5), Math.round(3.3 * SR), Math.round(0.2 * SR));
  assert.equal(out.L.length, Math.round(3.3 * SR));
  const min = out.L.reduce((m, v) => Math.min(m, v), 1);
  assert.ok(min > 0.45, `no gap at a seam (min ${min})`);
});

test("plan resolves cues, reuses the library and estimates only new items", () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "sound-"));
  const lib = path.join(tmp, "lib");
  fs.mkdirSync(path.join(lib, "impacts"), { recursive: true });
  fs.writeFileSync(path.join(lib, "impacts", "hit.mp3"), "");
  const p = resolvePlan(fakeFilm(), sound(), { dir: tmp, libRoot: lib });
  assert.deepEqual(p.problems, []);
  assert.equal(p.music[0].start, 0);
  assert.equal(p.music[0].end, 8);
  assert.equal(p.music[0].genSeconds, Math.ceil(8 + 2.5 + 2.5 + 3));
  assert.equal(p.sfx[0].t, 3.0);
  assert.deepEqual(p.newLib.map((l) => l.id).sort(), ["ambience/inside", "ambience/street"], "the hit is reused");
  assert.equal(p.credits, Math.ceil(p.music[0].genSeconds * RATES.musicPerSecond + 20 * RATES.sfxPerSecond));
  assert.match(musicPrompt(sound(), sound().music[0]), /night city.*calm pulse.*Instrumental only/);
});

test("plan generates unused requests (takes) without mixing them; unused mappings only warn", () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "sound-"));
  const s = sound({
    sfx: { hit: { ...DEFAULTS.sfx, lib: "impacts/hit", align: "peak" }, later: { ...DEFAULTS.sfx, lib: "impacts/later" } },
    library: {
      ...sound().library,
      "impacts/hit-t2": { ...DEFAULTS.library, prompt: "hit, take 2", duration: 1 },
      "impacts/later": { ...DEFAULTS.library, prompt: "later", duration: 0.5 },
    },
  });
  const p = resolvePlan(fakeFilm(), s, { dir: tmp, libRoot: path.join(tmp, "lib") });
  assert.deepEqual(p.problems, []);
  assert.ok(p.warnings.some((x) => x.includes('"later"')), "a mapping no scene uses yet is a warning");
  assert.deepEqual(p.extra.map((l) => l.id).sort(), ["impacts/hit-t2", "impacts/later"]);
  assert.ok(!p.library.some((l) => l.id === "impacts/hit-t2"), "takes are not mixed");
  assert.ok(p.newLib.some((l) => l.id === "impacts/hit-t2"), "takes are generated");
  assert.equal(p.sfxSeconds, 10 + 10 + 1 + 1 + 0.5);
});

test("plan reports what would break the mix", () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "sound-"));
  const bad = sound({ sfx: {}, library: { "ambience/street": { ...DEFAULTS.library, prompt: "x", duration: 10 } } });
  const p = resolvePlan(fakeFilm(), bad, { dir: tmp, libRoot: path.join(tmp, "lib") });
  assert.ok(p.problems.some((x) => x.includes('event "hit"')), "unmapped scene sfx");
  assert.ok(p.problems.some((x) => x.includes("set \"loop\": true")), "bed must loop");
  assert.ok(p.problems.some((x) => x.includes("ambience/inside")), "missing library request");
});

test("mix: narration passes through, music ducks, the impact's peak lands on its event", () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "sound-"));
  const lib = path.join(tmp, "lib");
  const film = fakeFilm();
  const s = sound();
  const plan = resolvePlan(film, s, { dir: tmp, libRoot: lib });
  const hit = { L: new Float32Array(SR), R: new Float32Array(SR) };
  hit.L[4800] = hit.R[4800] = 0.9; // peak 0.1 s into the file
  const sources = {
    [plan.music[0].file]: tone(20, 0.2),
    [plan.library.find((l) => l.id === "ambience/street").file]: tone(10, 0.05),
    [plan.library.find((l) => l.id === "ambience/inside").file]: tone(10, 0.05),
    [plan.library.find((l) => l.id === "impacts/hit").file]: hit,
  };
  const narration = { L: new Float32Array(8 * SR), R: new Float32Array(8 * SR) };
  const loud = { voice: -20, files: Object.fromEntries(Object.keys(sources).map((f) => [f, -20])) };
  const { out, placed } = buildMix(film, plan, s, sources, narration, loud);
  assert.equal(out.L.length, 8 * SR);
  assert.equal(peakIndex(out), Math.round(3.0 * SR), "transient on the event frame");
  const clear = out.L[Math.round(3.2 * SR)];
  const ducked = out.L[Math.round(1.5 * SR)];
  assert.ok(ducked < clear, `music and bed duck under speech (${ducked.toFixed(4)} < ${clear.toFixed(4)})`);
  assert.ok(placed.some((p) => p.layer === "bed" && p.seq === "s2" && Math.abs(p.at - 3.5) < 1e-9), "the next bed starts with the dive");
});


test("levels are relative to the voice, whatever the source loudness", () => {
  // a hot music file (-6 LUFS) and a quiet one (-30 LUFS) both land 8 dB under a -23 LUFS voice
  assert.ok(Math.abs(20 * Math.log10(relGain(-23, -8, -6)) - -25) < 1e-9);
  assert.ok(Math.abs(20 * Math.log10(relGain(-23, -8, -30)) - -1) < 1e-9);
  const film = fakeFilm();
  const s = sound();
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "sound-"));
  const plan = resolvePlan(film, s, { dir: tmp, libRoot: path.join(tmp, "lib") });
  const files = [plan.music[0].file, ...plan.library.map((l) => l.file)];
  const silent = { L: new Float32Array(SR), R: new Float32Array(SR) };
  const sources = Object.fromEntries(files.map((f) => [f, silent]));
  const hot = tone(20, 0.5);
  const quiet = tone(20, 0.5 * Math.pow(10, -15 / 20));
  const level = (src, srcLufs) => {
    const loud = { voice: -23, files: Object.fromEntries(files.map((f) => [f, -40])) };
    loud.files[plan.music[0].file] = srcLufs;
    const { out } = buildMix(film, plan, s, { ...sources, [plan.music[0].file]: src }, { L: new Float32Array(SR), R: new Float32Array(SR) }, loud);
    return out.L[Math.round(3.2 * SR)];
  };
  const a = level(hot, -6);
  const b = level(quiet, -21);
  assert.ok(Math.abs(a - b) / a < 1e-4, `same placed level (${a} vs ${b})`);
});

test("levels that would compete with the voice are flagged", () => {
  assert.deepEqual(levelProblems(sound()), []);
  const loud = sound({ music: [{ ...DEFAULTS.music, id: "m01", from: "start", to: "end", prompt: "x", level_db: -1 }],
                      sfx: { hit: { ...DEFAULTS.sfx, lib: "impacts/hit", level_db: 3 } } });
  const p = levelProblems(loud);
  assert.ok(p.some((x) => x.includes("too close to the voice")));
  assert.ok(p.some((x) => x.includes("under speech")));
  assert.ok(p.some((x) => x.includes("louder than the voice")));
  const old = sound({ beds: [{ seq: "s1", lib: "ambience/street", gain_db: -20 }] });
  assert.ok(levelProblems(old).some((x) => x.includes("level_db")));
});

test("music and the last bed fade to silence by the film's last frame", () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "sound-"));
  const film = { ...fakeFilm(), events: [] };
  const s = sound({ sfx: {} });
  const plan = resolvePlan(film, s, { dir: tmp, libRoot: path.join(tmp, "lib") });
  const sources = Object.fromEntries([plan.music[0].file, ...plan.library.map((l) => l.file)].map((f) => [f, tone(30, 0.3)]));
  const loud = { voice: -20, files: Object.fromEntries(Object.keys(sources).map((f) => [f, -20])) };
  const { out } = buildMix(film, plan, s, sources, { L: new Float32Array(SR), R: new Float32Array(SR) }, loud);
  const n = out.L.length;
  assert.ok(Math.abs(out.L[n - 1]) < 1e-3, `silent at the end (${out.L[n - 1]})`);
  assert.ok(out.L[Math.round(3.2 * SR)] > 0.05, "full level in a voice-free gap mid-film");
});

// ---------- fast format: hits on stressed words and drops (compose.mjs) ----------
import { compose, snapToGrid, resolveHits, dropWindows, applyDrops, hitOneShot, HIT_KINDS } from "./compose.mjs";

test("a hit snaps to the 16th only within 50 ms of the word", () => {
  // 120 BPM: a 16th is 0.125 s
  assert.deepEqual(snapToGrid(1.02, 120), { t: 1, snapped: true });
  assert.deepEqual(snapToGrid(1.06, 120), { t: 1.06, snapped: false });
});

test("hits resolve on marked words, on named words, and on cues", () => {
  const lines = [
    { id: "b2", start: 2, end: 4, words: [{ w: "so", start: 2.1, end: 2.3 }, { w: "fast,", start: 2.4, end: 2.8, emph: true }, { w: "fast", start: 3.0, end: 3.4 }] },
    { id: "b4", start: 6, end: 8, words: [{ w: "skyscraper", start: 6.31, end: 7, emph: true }] },
  ];
  const resolve = (c) => ({ b2: 2, b4: 6, "b4+0.5": 6.5 })[c];
  const all = resolveHits(true, { lines, resolve, bpm: 120 });
  assert.deepEqual(all.hits.map((h) => [h.word, h.kind]), [["fast,", "stab"], ["skyscraper", "stab"]]);
  assert.equal(all.hits[1].t, 6.31, "60 ms from the nearest 16th: the hit stays on the voice");
  assert.equal(all.hits[0].t, 2.375, "25 ms from the 16th: snapped");
  const list = resolveHits([{ at: "b2", word: "FAST", nth: 2, kind: "bass" }, { at: "b4+0.5", kind: "impact" }], { lines, resolve, bpm: 120 });
  assert.deepEqual(list.hits.map((h) => [h.onset, h.kind]), [[3, "bass"], [6.5, "impact"]]);
  assert.match(resolveHits([{ at: "b4", word: "tower" }], { lines, resolve, bpm: 120 }).problems[0], /no spoken word "tower"/);
  assert.match(resolveHits([{ at: "b4", kind: "boom" }], { lines, resolve, bpm: 120 }).problems[0], /not one of/);
  assert.match(resolveHits(true, { lines: [], resolve, bpm: 120 }).problems[0], /no spoken word is marked/);
});

test("a drop silences the bed for N beats and it comes back on the grid", () => {
  const w = dropWindows([{ at: "b7", beats: 2 }], { resolve: () => 1.0, bpm: 120 });
  assert.deepEqual(w.map((x) => [x.t0, x.t1, x.tail, x.slam]), [[1, 2, "cut", true]]);
  assert.equal(dropWindows([{ at: "x", beats: 2, snap: "bar" }], { resolve: () => 1.0, bpm: 120 })[0].t1, 2);
  assert.equal(dropWindows([{ at: "x", beats: 1, snap: "bar" }], { resolve: () => 2.5, bpm: 120 })[0].t1, 4);
  const n = 3 * SR, m = { L: new Float32Array(n).fill(0.5), R: new Float32Array(n).fill(0.5) };
  applyDrops(m, w);
  assert.equal(m.L[Math.round(1.5 * SR)], 0, "silent inside the drop");
  assert.equal(m.L[Math.round(2.5 * SR)], 0.5, "full level after it");
  const f = { L: new Float32Array(n).fill(0.5), R: new Float32Array(n).fill(0.5) };
  applyDrops(f, dropWindows([{ at: "x", beats: 2, tail: "filter" }], { resolve: () => 1.0, bpm: 120 }));
  assert.ok(f.L[Math.round(1.9 * SR)] < 0.1 && f.L[Math.round(1.9 * SR)] > 0, "the filtered tail sinks, not cut");
});

test("hit one-shots are short, deterministic and peak-normalised", () => {
  for (const k of HIT_KINDS) {
    const a = hitOneShot(k, { seed: 3 }), b = hitOneShot(k, { seed: 3 });
    assert.deepEqual(a.L, b.L);
    assert.ok(a.L.length / SR <= 0.8, `${k} is short`);
    const pk = a.L.reduce((m, x) => Math.max(m, Math.abs(x)), 0);
    assert.ok(Math.abs(pk - 1) < 1e-6 || a.R.reduce((m, x) => Math.max(m, Math.abs(x)), 0) > 0.999);
  }
});

test("the composed score is unchanged by hits and drops fields (old films mix as before)", () => {
  const timing = { bpm: 120, duration: 3, beats: { b1: 0, b2: 1.5 } };
  const spec = { seed: 2, style: "pluck", sections: [{ from: "b1", energy: 2 }] };
  const a = compose(spec, timing), b = compose({ ...spec, hits: true, drops: [{ at: "b2", beats: 1 }] }, timing);
  assert.deepEqual(a.L, b.L);
});
