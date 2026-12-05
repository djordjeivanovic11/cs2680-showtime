// node --test toolkits/pixel-space/tools/animatic.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { fitScale, fmtTime, beatNotes, actsOf, buildHolds, pickFrame, transitionFrames, coverage, wrapText, beatsTable } from "./animatic.mjs";

test("fitScale picks the largest integer scale inside 1920x1080", () => {
  assert.equal(fitScale(480, 270), 4);
  assert.equal(fitScale(640, 360), 3);
  assert.equal(fitScale(500, 270), 3);
  assert.equal(fitScale(4000, 3000), 1);
});

test("fmtTime", () => {
  assert.equal(fmtTime(0), "0:00.00");
  assert.equal(fmtTime(75.4), "1:15.40");
  assert.equal(fmtTime(599.999), "10:00.00");
});

const MD = `# Script

## Outline
- [b99] {not narration}

## Narration

[act:0 "Night street"]
[b1] {wide street · label: LOOP 8} On a quiet night,[c1] [b2] {pause 1s} the buses run.
<!-- [b98] {commented out} -->

[act:1 "The map"]
[b3] Inside its map. {pause 1.5s}
[b4] {route lights up}
the route comes alive.

## Sources
[b97] {after the section}
`;

test("beatNotes reads notes, labels, text and acts per beat", () => {
  const n = beatNotes(MD);
  assert.deepEqual(Object.keys(n), ["b1", "b2", "b3", "b4"]);
  assert.deepEqual(n.b1.notes, ["wide street"]);
  assert.deepEqual(n.b1.labels, ["LOOP 8"]);
  assert.equal(n.b1.text, "On a quiet night,");
  assert.deepEqual(n.b2.notes, []); // {pause} is not a visual note
  assert.equal(n.b2.text, "the buses run.");
  assert.deepEqual(n.b3.act, { n: 1, title: "The map" });
  assert.equal(n.b4.text, "the route comes alive.");
  assert.deepEqual(n.b4.notes, ["route lights up"]);
  assert.deepEqual(beatNotes("no narration"), {});
});

test("actsOf prefers timing.acts and falls back to the script", () => {
  const beats = { b1: 0.4, b2: 3, b3: 7, b4: 9 };
  assert.deepEqual(actsOf({ beats, acts: { act0: { n: 0, title: "A", beat: "b1", t: 0 } } }), [{ n: 0, title: "A", beat: "b1", t: 0 }]);
  assert.deepEqual(actsOf({ beats, acts: { act1: { at: "b3", title: "B" } } }), [{ n: 1, title: "B", beat: "b3", t: 7 }]);
  const fromScript = actsOf({ beats }, beatNotes(MD));
  assert.deepEqual(fromScript.map((a) => [a.n, a.beat, a.t]), [[0, "b1", 0.4], [1, "b3", 7]]);
});

test("buildHolds: one hold per beat frame, lead-in merged, ties shared, acts split", () => {
  const beats = { b1: 0.4, b2: 3.04, b3: 7.12, b3a: 7.12, b4: 10 };
  const acts = [{ n: 0, title: "A", t: 0, beat: "b1" }, { n: 1, title: "B", t: 8.5, beat: "b4" }];
  const h = buildHolds({ beats, acts, duration: 12, fps: 30 });
  assert.deepEqual(h.map((x) => [x.beats.join("+"), x.f0, x.f1, x.act?.n, x.actStart]), [
    ["b1", 0, 91, 0, true], // 0-0.4 s act lead-in merged into b1
    ["b2", 91, 214, 0, false],
    ["b3+b3a", 214, 255, 0, false],
    ["", 255, 300, 1, true], // act 1 starts 1.5 s before its first beat: its own hold
    ["b4", 300, 360, 1, false],
  ]);
  // contiguous and covering the whole film
  for (let i = 1; i < h.length; i++) assert.equal(h[i].f0, h[i - 1].f1);
  assert.equal(h.at(-1).f1, 360);
  // a short act gap merges forward
  const h2 = buildHolds({ beats: { b1: 0, b2: 5 }, acts: [{ n: 1, t: 4.8, title: "B" }], duration: 8, fps: 30 });
  assert.deepEqual(h2.map((x) => [x.beats.join(), x.f0, x.act?.n ?? null]), [["b1", 0, null], ["b2", 144, 1]]);
});

test("pickFrame: half a second in, at most the middle, out of transitions", () => {
  assert.equal(pickFrame({ f0: 0, f1: 300 }), 15);
  assert.equal(pickFrame({ f0: 100, f1: 110 }), 104);
  assert.equal(pickFrame({ f0: 100, f1: 101 }), 100);
  assert.equal(pickFrame({ f0: 100, f1: 300 }, [{ f0: 100, f1: 140 }]), 140); // after the transition
  assert.equal(pickFrame({ f0: 100, f1: 200 }, [{ f0: 110, f1: 260 }]), 109); // before it
  assert.equal(pickFrame({ f0: 100, f1: 130 }, [{ f0: 90, f1: 200 }]), 114); // no way out: stays mid-transition
});

test("transitionFrames matches renderFrame's t >= t0 && t < t1", () => {
  const fps = 30;
  for (const tr of [{ t0: 8.96, t1: 10.26 }, { t0: 8.97, t1: 10.2 }, { t0: 0.613, t1: 1.001 }, { t0: 7, t1: 8.3 }]) {
    const [w] = transitionFrames([tr], fps);
    const inTr = (f) => f / fps >= tr.t0 && f / fps < tr.t1;
    assert.ok(inTr(w.f0) && !inTr(w.f0 - 1), `f0 for ${tr.t0}`);
    assert.ok(!inTr(w.f1) && inTr(w.f1 - 1), `f1 for ${tr.t1}`);
  }
  assert.deepEqual(transitionFrames([{ t0: 8.97, t1: 10.2 }]), [{ f0: 270, f1: 306 }]); // Math.round would say 269
});

test("coverage ends where the last sequence declares", () => {
  assert.deepEqual(coverage([[0, null], [5, null]]), [0, Infinity]);
  assert.deepEqual(coverage([[0.4, null], [5, 9]]), [0, 9]);
  assert.deepEqual(coverage([]), [0, 0]);
});

test("wrapText wraps greedily and never drops a long word", () => {
  const m = (s) => s.length;
  assert.deepEqual(wrapText("aa bb cc dd", 5, m), ["aa bb", "cc dd"]);
  assert.deepEqual(wrapText("supercalifragilistic ok", 5, m), ["supercalifragilistic", "ok"]);
  assert.deepEqual(wrapText("", 5, m), []);
});

test("beatsTable flags holds over the limit", () => {
  const rows = [
    { label: "b1", act: "0 (start)", t0: 0, t1: 3, dur: 3, seq: "s01", file: "frames/h001-b1.png", tf: 0.5 },
    { label: "b2", act: "0", t0: 3, t1: 12.5, dur: 9.5, seq: "(placeholder)", file: "frames/h002-b2.png", tf: 3.5, placeholder: true, flag: "no visual note" },
  ];
  const md = beatsTable(rows, { maxHold: 8, title: "x" });
  assert.match(md, /holds over 8 s: 1 \(b2\)/);
  assert.match(md, /\| b2 \| 0 \| 3\.00 \| 12\.50 \| 9\.50 \| \(placeholder\) \| frames\/h002-b2\.png \| - \| \*\*static risk: 9\.5 s hold\*\*; no visual note \|/);
  assert.match(md, /\| b1 \| 0 \(start\) \| 0\.00 \| 3\.00 \| 3\.00 \| s01 \| frames\/h001-b1\.png \| 0\.50 \| {2}\|/);
});
