// node --test skills/thumbnail/scripts/feed.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { initialData, parseResults, glance, flags, deltaE, titleCollisions, titleWords, badge } from "./feed.mjs";

test("badge formats durations like YouTube", () => {
  assert.equal(badge(601.97), "10:01");
  assert.equal(badge(59), "0:59");
  assert.equal(badge(3723), "1:02:03");
});

const page = (data) => `<html><script>var ytInitialData = ${JSON.stringify(data)};</script></html>`;

test("parseResults reads videoRenderer entries and skips live (no length)", () => {
  const data = {
    contents: [
      { videoRenderer: { videoId: "a1", title: { runs: [{ text: "Why the " }, { text: "Beetle" }] }, ownerText: { runs: [{ text: "Big Car" }] },
        shortViewCountText: { simpleText: "893K views" }, publishedTimeText: { simpleText: "5y ago" }, lengthText: { simpleText: "21:09" } } },
      { videoRenderer: { videoId: "live", title: { runs: [{ text: "Live now" }] }, ownerText: { runs: [{ text: "X" }] } } },
      { nested: { videoRenderer: { videoId: "b2", title: { simpleText: "Second" }, longBylineText: { runs: [{ text: "Y" }] },
        viewCountText: { simpleText: "521" }, lengthText: { simpleText: "6:49" } } } },
      { videoRenderer: { videoId: "a1", title: { simpleText: "dup" }, lengthText: { simpleText: "1:00" } } },
    ],
  };
  const r = parseResults(initialData(page(data)));
  assert.deepEqual(r.map((v) => v.id), ["a1", "b2"]);
  assert.equal(r[0].title, "Why the Beetle");
  assert.equal(r[0].channel, "Big Car");
  assert.equal(r[0].views, "893K views");
  assert.equal(r[1].channel, "Y");
  assert.equal(r[1].views, "521 views");
  assert.equal(initialData("<html>nothing</html>"), null);
});

function img(w, h, fn) {
  const a = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const [r, g, b] = fn(x, y);
    const i = 4 * (y * w + x);
    a[i] = r; a[i + 1] = g; a[i + 2] = b; a[i + 3] = 255;
  }
  return a;
}

test("glance: a flat grey frame is dark-ish, flat, dull and has no centre", () => {
  const m = glance(img(60, 34, () => [60, 60, 60]), 60, 34);
  assert.ok(Math.abs(m.luma - 60) < 0.5);
  assert.ok(m.contrast < 0.5);
  assert.ok(m.colour < 0.5);
  assert.equal(m.busy, 0);
  const f = flags({ ...m, apart: 50 }, null).join(" ");
  for (const k of ["DARK", "FLAT", "DULL", "NO CENTRE"]) assert.match(f, new RegExp(k));
});

test("glance: a bright subject on a dark ground has a centre and contrast", () => {
  const m = glance(img(90, 51, (x, y) => (x > 30 && x < 60 && y > 17 && y < 34 ? [255, 210, 40] : [20, 30, 90])), 90, 51);
  assert.ok(m.centre > 40, `centre ${m.centre}`);
  assert.ok(m.contrast > 45, `contrast ${m.contrast}`);
  assert.ok(m.colour > 33, `colour ${m.colour}`);
  assert.ok(m.busy > 0 && m.busy < 0.12);
});

test("glance: fine stripes read as busy", () => {
  const m = glance(img(64, 36, (x, y) => (x % 4 < 2 ? [255, 255, 255] : [0, 0, 0])), 64, 36);
  assert.ok(m.busy > 0.5, `busy ${m.busy}`);
  assert.match(flags({ ...m, apart: 50 }, { busy: 0.1 }).join(" "), /BUSY/);
});

test("deltaE is zero for equal colours and symmetric", () => {
  assert.equal(deltaE([50, 10, 10], [50, 10, 10]), 0);
  assert.equal(deltaE([50, 0, 0], [60, 0, 0]), deltaE([60, 0, 0], [50, 0, 0]));
});

test("titleCollisions finds near-identical titles only", () => {
  assert.deepEqual(titleWords("Why AI Needs So Much Memory?"), ["why", "ai", "needs", "so", "much", "memory"]);
  const others = [
    "Why AI Needs So Much Memory",
    "Why AI Needs So Much Memory (It's More Than the Model)",
    "Why Does AI Need So Much Memory?",
    "Real Reason RAM Prices Are Skyrocketing",
  ];
  const hits = titleCollisions("Why AI Needs So Much Memory", others);
  assert.deepEqual(hits, others.slice(0, 2));
});
