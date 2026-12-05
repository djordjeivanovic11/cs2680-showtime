// Tests for the kit gallery: node --test toolkits/pixel-space/tools/kitsheet.test.mjs

import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { composeSheet, renderCell, filterOnly, parseTimes, loadPalette, loadCatalog, wrap, fbHash, CHROME } from "./kitsheet.mjs";
import { definePalette } from "../runtime/palette.js";
import { nightCity } from "../kit/palettes.js";

const TOOL = fileURLToPath(new URL("./kitsheet.mjs", import.meta.url));
const PAL = definePalette({ K: "#000000", W: "#ffffff", Y: "#ffd447", R: "#ff5a5f" }, "test");

// Runtime primitives only, so the pinned hash moves only when the sheet's
// layout, chrome or fonts do.
const CELLS = [
  { name: "box.a", w: 40, h: 24, draw: (g, t) => (g.rect(2, 2, 20, 10, "Y"), g.rect(4 + Math.round(t * 10), 14, 6, 6, "W")) },
  { name: "box.b", w: 24, h: 24, draw: (g) => (g.frame(0, 0, 24, 24, "K"), g.ellipse(12, 12, 8, 8, "R")) },
];
// Re-pinned 2026-11-04: the silkscreen "4" was redrawn on purpose (the "4 CELLS" title glyph, 8 px; nothing else moved).
const PINNED = "5f2bb68295f83788defaca556b0435e0b5bcc340f4305c0625adf3c2cea441b9";

const hasColour = (fb, c) => fb.data.includes(c);

test("composeSheet is deterministic and matches the pinned hash", () => {
  const a = composeSheet(CELLS, { palette: PAL, ts: [0, 0.5], title: "test" });
  const b = composeSheet(CELLS, { palette: PAL, ts: [0, 0.5], title: "test" });
  assert.equal(a.count, 4);
  assert.deepEqual(a.errors, []);
  assert.equal(fbHash(a.fb), fbHash(b.fb));
  assert.equal(fbHash(a.fb), PINNED);
  // Different time, different pixels.
  const c = composeSheet(CELLS, { palette: PAL, ts: [0, 1], title: "test" });
  assert.notEqual(fbHash(a.fb), fbHash(c.fb));
});

test("a throwing cell becomes a red error cell and the rest still render", () => {
  const cells = [
    CELLS[0],
    { name: "bad.throws", w: 60, h: 40, draw: () => { throw new Error("boom in the asset"); } },
    { name: "bad.key", w: 30, h: 30, draw: (g) => g.rect(0, 0, 4, 4, "Z") },
    { name: "bad.size", w: 0, h: 10, draw: () => {} },
    { name: "bad.nodraw", w: 30, h: 30 },
  ];
  const s = composeSheet(cells, { palette: PAL });
  assert.equal(s.count, 5);
  assert.deepEqual(s.errors.map((e) => e.name), ["bad.throws", "bad.key", "bad.size", "bad.nodraw"]);
  assert.match(s.errors[0].message, /boom in the asset/);
  assert.match(s.errors[1].message, /unknown palette key "Z"/);
  assert.ok(hasColour(s.fb, CHROME.get("err")), "error cells are red");
  assert.ok(hasColour(s.fb, PAL.get("Y")), "the good cell still drew");
  const r = renderCell(cells[1], PAL, 0);
  assert.ok(r.fb.w >= 120 && r.fb.h >= 40, "error cells are big enough to read");
});

test("parseTimes, filterOnly and wrap", () => {
  assert.deepEqual(parseTimes(undefined), [0]);
  assert.deepEqual(parseTimes("0,0.5,1"), [0, 0.5, 1]);
  assert.throws(() => parseTimes("0,x"), /not a list/);
  const cells = [{ name: "sky.night" }, { name: "sky.moon" }, { name: "skyline.far" }, { name: "sea.ship" }];
  assert.deepEqual(filterOnly(cells, "sky").map((c) => c.name), ["sky.night", "sky.moon"]);
  assert.deepEqual(filterOnly(cells, "sea.ship,sky.moon").map((c) => c.name), ["sky.moon", "sea.ship"]);
  const missed = filterOnly(cells, "vehicles.hatchback");
  assert.equal(missed.length, 1);
  assert.match(missed[0].error, /no asset named "vehicles.hatchback"/);
  const lines = wrap("a fairly long error message that needs wrapping into a small cell", 60, 3);
  assert.ok(lines.length === 3 && lines[2].endsWith("..."));
});

test("loadPalette reads kit exports and <module>:<export>", async () => {
  assert.equal(await loadPalette("nightCity"), nightCity);
  assert.equal(await loadPalette(undefined), null);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "kitsheet-"));
  const file = path.join(dir, "pal.mjs");
  const runtime = new URL("../runtime/palette.js", import.meta.url).href;
  fs.writeFileSync(file, `import { definePalette } from ${JSON.stringify(runtime)};\nexport const dusk = definePalette({ K: "#000000" }, "dusk");\n`);
  assert.equal((await loadPalette(`${file}:dusk`)).name, "dusk");
  await assert.rejects(loadPalette(`${file}:dawn`), /not a palette .* have dusk/);
  await assert.rejects(loadPalette("noSuchPalette"), /not a palette/);
});

test("every kit.catalog entry has a demo that draws cleanly under nightCity", async () => {
  const { cells } = await loadCatalog();
  assert.ok(cells.length > 0);
  for (const c of cells) {
    assert.equal(c.error, undefined, `${c.name}: ${c.error}`);
    assert.equal(c.note, undefined, `${c.name}: ${c.note}`);
    for (const t of [0, 1.3]) assert.equal(renderCell(c, nightCity, t).error, null, `${c.name} at t=${t}: ${renderCell(c, nightCity, t).error}`);
  }
});

test("CLI --spec renders custom cells, keeps going past a bad one, exits 1", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "kitsheet-"));
  const spec = path.join(dir, "demo.sheet.mjs");
  fs.writeFileSync(
    spec,
    [
      "export default [",
      '  { name: "ok.square", w: 32, h: 20, draw: (g, t) => g.rect(2, 2, 10 + Math.round(t), 10, "Y") },',
      '  { name: "bad.cell", w: 32, h: 20, draw: () => { throw new Error("spec cell broke"); } },',
      "];",
    ].join("\n"),
  );
  const out = path.join(dir, "sheet.png");
  const run = () => spawnSync(process.execPath, [TOOL, "--spec", spec, "--t", "0,2", "--scale", "3", "--out", out], { encoding: "utf8" });
  const r = run();
  assert.equal(r.status, 1, r.stderr);
  assert.match(r.stdout, /4 cells \(2 assets x 2 t\)/);
  assert.match(r.stderr, /ERROR bad\.cell t=0: spec cell broke/);
  const png = fs.readFileSync(out);
  assert.equal(png.subarray(1, 4).toString("latin1"), "PNG");
  assert.equal(png.readUInt32BE(16) % 3, 0, "width is an integer upscale");
  assert.equal(png.readUInt32BE(20) % 3, 0, "height is an integer upscale");
  // Same command, same bytes.
  const first = png.toString("base64");
  assert.equal(run().status, 1);
  assert.equal(fs.readFileSync(out).toString("base64"), first);
});

test("CLI refuses a bad --scale and a spec that exports no array", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "kitsheet-"));
  const spec = path.join(dir, "empty.mjs");
  fs.writeFileSync(spec, "export const nothing = 1;\n");
  const out = path.join(dir, "x.png");
  const bad = spawnSync(process.execPath, [TOOL, "--spec", spec, "--scale", "1.5", "--out", out], { encoding: "utf8" });
  assert.equal(bad.status, 1);
  assert.match(bad.stderr, /--scale/);
  const r = spawnSync(process.execPath, [TOOL, "--spec", spec, "--out", out], { encoding: "utf8" });
  assert.equal(r.status, 1);
  assert.match(r.stderr, /must export an array/);
  assert.ok(fs.existsSync(out), "the sheet (one error cell) is still written");
});
