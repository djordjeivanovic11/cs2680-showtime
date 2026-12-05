// Non-finite geometry must draw nothing (it used to fill the whole clip rect,
// and a NaN line never terminated). Run: node --test toolkits/pixel-space/runtime/framebuffer.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { Framebuffer, finite4 } from "./framebuffer.js";
import { Surface } from "./surface.js";
import { definePalette } from "./palette.js";

const BAD = [NaN, Infinity, -Infinity];
const blank = (fb) => fb.data.every((v) => v === 0);

test("finite4", () => {
  assert.equal(finite4(0, 1.5, -3, 1e9), true);
  for (const b of BAD) {
    assert.equal(finite4(b, 0, 0, 0), false);
    assert.equal(finite4(0, 0, 0, b), false);
  }
});

test("fillRect / fillRectMasked: a non-finite x, y, w or h draws nothing", () => {
  for (const b of BAD) {
    for (let i = 0; i < 4; i++) {
      const args = [2, 2, 4, 4];
      args[i] = b;
      const fb = new Framebuffer(16, 12);
      fb.fillRect(...args, 0xff0000ff);
      assert.ok(blank(fb), `fillRect(${args}) drew pixels`);
      fb.fillRectMasked(...args, 0xff0000ff, 64, false);
      assert.ok(blank(fb), `fillRectMasked(${args}) drew pixels`);
      fb.fillRect(...args, 0xff0000ff, 1, 1, 8, 8);
      assert.ok(blank(fb), `clipped fillRect(${args}) drew pixels`);
    }
  }
  // -Infinity x with +Infinity w (x + w is NaN) used to fill the clip too.
  const fb = new Framebuffer(16, 12);
  fb.fillRect(-Infinity, 0, Infinity, 4, 0xff0000ff);
  assert.ok(blank(fb));
});

test("fillRect still fills and clips finite rects", () => {
  const fb = new Framebuffer(16, 12);
  fb.fillRect(-2, -2, 5, 4, 7);
  let n = 0;
  for (const v of fb.data) n += v === 7;
  assert.equal(n, 3 * 2);
});

test("Surface primitives ignore non-finite input and terminate", () => {
  const pal = definePalette({ K: "#000000", W: "#ffffff" });
  const fb = new Framebuffer(32, 24);
  const g = new Surface(fb, pal);
  for (const b of BAD) {
    g.rect(b, 1, 4, 4, "W");
    g.rect(1, 1, b, 4, "W");
    g.frame(1, 1, 4, b, "W");
    g.px(b, b, "W");
    g.line(0, 0, b, 5, "W");
    g.line(b, 0, 5, 5, "W");
    g.ellipse(b, 5, 3, 3, "W");
    g.ellipse(5, 5, b, 3, "W");
    g.ring(5, 5, 3, b, 1, "W");
    g.ring(5, 5, 3, 3, b, "W");
    g.dither(0, 0, b, 4, "W", "K");
    g.sparse(0, 0, 4, b, "W");
    g.ditherEllipse(5, 5, b, 3, "W");
    g.poly([[0, 0], [b, 4], [8, b]], "W");
    g.opacity(0.5).rect(b, 0, 4, 4, "W");
  }
  assert.ok(blank(fb), "a non-finite primitive drew pixels");
  g.rect(1, 1, 2, 2, "W");
  assert.ok(!blank(fb));
});
