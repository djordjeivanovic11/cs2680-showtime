// Tests for the thumbnail layout helpers: node --test toolkits/pixel-space/tools/thumbnail.test.mjs

import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { estimateDraftTiming } from "../render/draft-timing.mjs";
import { SIZES, parseWords, outputScale, safeArea, layoutTitle, drawTitle, downscale, resolveAt, missingChars } from "./thumbnail.mjs";
import "../kit/fonts/index.js";
import { Framebuffer } from "../runtime/framebuffer.js";
import { Surface } from "../runtime/surface.js";
import { definePalette } from "../runtime/palette.js";

const PAL = definePalette({ K: "#000000", W: "#ffffff", Y: "#ffd447" }, "test");
const CASES = [
  ["LAST BUS", "vt323"],
  ["THE *CHEAPEST* CAR", "vt323"],
  ["WHY VENICE DOESN'T SINK", "vt323"],
  ["Four short words here", "pixelify"],
  ["TWO WORDS", "silkscreen"],
];

/** Bounding box of every non-transparent pixel. */
function inkBox(fb) {
  let x0 = Infinity, y0 = Infinity, x1 = -1, y1 = -1;
  for (let y = 0; y < fb.h; y++)
    for (let x = 0; x < fb.w; x++)
      if (fb.data[y * fb.w + x] >>> 24) {
        x0 = Math.min(x0, x);
        y0 = Math.min(y0, y);
        x1 = Math.max(x1, x);
        y1 = Math.max(y1, y);
      }
  return { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
}

test("parseWords takes 0-4 words and marks *accent* words", () => {
  assert.deepEqual(parseWords("LAST *BUS*"), [{ w: "LAST", accent: false }, { w: "BUS", accent: true }]);
  assert.deepEqual(parseWords("YUGO"), [{ w: "YUGO", accent: false }]);
  assert.deepEqual(parseWords(""), []);
  assert.deepEqual(parseWords(undefined), []);
  assert.throws(() => parseWords("one two three four five"), /0-4 words/);
});

test("outputScale is an exact integer to 1920x1080, and 1280x720 is not reachable from 480x270", () => {
  assert.equal(outputScale(480, 270), 4);
  assert.equal(outputScale(640, 360), 3);
  assert.throws(() => outputScale(480, 270, [1280, 720]), /integer/);
  assert.throws(() => outputScale(500, 270), /integer/);
  assert.equal(outputScale(480, 270, SIZES["4k"]), 8);
  assert.equal(outputScale(640, 360, SIZES["4k"]), 6);
});

for (const place of ["top", "center", "bottom"]) {
  for (const align of ["center", "left"]) {
    for (const [text, font] of CASES) {
      test(`layout ${place}/${align} "${text}" (${font}): integer scale, inside the safe area, clear of the badge`, () => {
        const W = 480;
        const H = 270;
        const L = layoutTitle(parseWords(text), { W, H, font, place, align });
        assert.ok(Number.isInteger(L.scale) && L.scale >= 1 && L.scale <= 4, `scale ${L.scale}`);
        for (const l of L.lines) assert.ok(Number.isInteger(l.x) && Number.isInteger(l.y));
        // Draw it for real and check the ink, outline and shadow included.
        const fb = new Framebuffer(W, H);
        drawTitle(new Surface(fb, PAL), L);
        const ink = inkBox(fb);
        const s = safeArea(W, H);
        assert.ok(ink.x >= s.x && ink.y >= s.y && ink.x + ink.w <= s.x + s.w && ink.y + ink.h <= s.y + s.h, `ink ${JSON.stringify(ink)} outside ${JSON.stringify(s)}`);
        const k = s.keepOut;
        const hits = ink.x < k.x + k.w && k.x < ink.x + ink.w && ink.y < k.y + k.h && k.y < ink.y + ink.h;
        if (hits) {
          // The ink box may straddle the badge corner; no actual pixel may.
          for (let y = k.y; y < k.y + k.h; y++) for (let x = k.x; x < k.x + k.w; x++) assert.equal(fb.data[y * W + x] >>> 24, 0, `pixel at ${x},${y} under the badge`);
        }
      });
    }
  }
}

test("layout prefers the larger scale, then fewer lines", () => {
  const L = layoutTitle(parseWords("LAST BUS"), { W: 480, H: 270 });
  assert.equal(L.scale, 4);
  assert.equal(L.lines.length, 1);
  const long = layoutTitle(parseWords("EXTRAORDINARY UNBELIEVABLE"), { W: 480, H: 270 });
  assert.equal(long.lines.length, 2, "two long words stack rather than shrink");
});

test("layout refuses text that cannot fit", () => {
  assert.throws(() => layoutTitle(parseWords("SUPERCALIFRAGILISTICEXPIALIDOCIOUS SUPERCALIFRAGILISTICEXPIALIDOCIOUS"), { W: 480, H: 270, maxScale: 1, maxLines: 1 }), /does not fit/);
});

test("layout is deterministic", () => {
  const a = layoutTitle(parseWords("THE *CHEAPEST* CAR"), { W: 640, H: 360, place: "bottom" });
  const b = layoutTitle(parseWords("THE *CHEAPEST* CAR"), { W: 640, H: 360, place: "bottom" });
  assert.deepEqual(a, b);
});

test("downscale box averages, nearest takes block centres", () => {
  // 4x2 RGBA: left 2x2 block black/white checker, right block solid red.
  const px = (r, g, b) => [r, g, b, 255];
  const rgba = new Uint8Array([...px(0, 0, 0), ...px(255, 255, 255), ...px(255, 0, 0), ...px(255, 0, 0), ...px(255, 255, 255), ...px(0, 0, 0), ...px(255, 0, 0), ...px(255, 0, 0)]);
  assert.deepEqual([...downscale(4, 2, rgba, 2, "box")], [128, 128, 128, 255, 255, 0, 0, 255]);
  assert.deepEqual([...downscale(4, 2, rgba, 2, "nearest")], [0, 0, 0, 255, 255, 0, 0, 255]);
  assert.throws(() => downscale(5, 2, rgba, 2), /divisible/);
});

test("resolveAt reads seconds or cues", () => {
  const timing = { resolve: (c) => ({ b3: 7.12 })[c] };
  assert.equal(resolveAt("2.5", timing), 2.5);
  assert.equal(resolveAt("b3", timing), 7.12);
});

test("missingChars checks the title's own glyphs", () => {
  assert.deepEqual(missingChars(parseWords("LAST BUS"), "vt323"), []);
  assert.deepEqual(missingChars(parseWords("LAST \u2603BUS"), "vt323"), ["\u2603"]);
});

test("thumbnail CLI supports explicit draft timing without creating production audio", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "thumbnail-draft-"));
  try {
    const script = "# Test\n\n## Narration\n\n[b1] A little machine learns to turn the paper blue.\n";
    const runtime = new URL("../runtime/index.js", import.meta.url).href;
    fs.writeFileSync(path.join(dir, "script.md"), script);
    fs.writeFileSync(path.join(dir, "film.js"), `import { film, sequence, definePalette } from ${JSON.stringify(runtime)};
export default film({ title: "Test", size: [480, 270], scale: 8, fps: 30,
  palette: definePalette({ K: "#000000", W: "#ffffff", Y: "#ffd447" }, "test"),
  sequences: [sequence({ id: "test", span: ["b1"], draw: g => g.rect(0, 0, 480, 270, "Y") })]
});`);
    const cli = fileURLToPath(new URL("./thumbnail.mjs", import.meta.url));
    const run = (...options) => spawnSync(process.execPath, [cli, dir, "--at", "b1", "--text", "DRAFT ART", ...options], { encoding: "utf8" });
    const production = run();
    assert.notEqual(production.status, 0);
    assert.match(production.stderr, /no audio\/timing.json/);
    const file = path.join(dir, "timing.json");
    fs.writeFileSync(file, JSON.stringify(estimateDraftTiming(script)));
    for (const timing of ["draft", file]) {
      const result = run("--timing", timing);
      assert.equal(result.status, 0, result.stderr);
      assert.match(result.stdout, /DRAFT ESTIMATED TIMING/);
      for (const [name, width, height] of [["thumbnail", 1920, 1080], ["thumbnail-small", 320, 180]]) {
        const png = fs.readFileSync(path.join(dir, "out", "draft", `${name}.png`));
        assert.equal(png.readUInt32BE(16), width);
        assert.equal(png.readUInt32BE(20), height);
      }
    }
    assert.equal(fs.existsSync(path.join(dir, "audio")), false);
    assert.equal(fs.existsSync(path.join(dir, "out", "thumbnail.png")), false);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
