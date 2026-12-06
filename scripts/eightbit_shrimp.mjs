// Draws the pistol-shrimp moment (t = 31.0 s, beat b5) as flat 2D 8-bit pixel art, the look I first set out to
// make, and puts it beside the real lit 3D frame. Pure code, no randomness: same output every run.
//   node scripts/eightbit_shrimp.mjs        (from the repo root, after `cd pixel-studio && npm ci`)
// Writes blog/figures/fig19_flat_8bit_1080x1920.png and blog/figures/fig19_flat_vs_lit.png.
import { createRequire } from "node:module";
import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const require = createRequire(join(ROOT, "pixel-studio", "package.json"));
const { createCanvas, loadImage, GlobalFonts } = require("@napi-rs/canvas");
GlobalFonts.registerFromPath(join(ROOT, "pixel-studio/toolkits/pixel-space/kit/fonts/Silkscreen-Bold.ttf"), "Silk");
GlobalFonts.registerFromPath(join(ROOT, "pixel-studio/fonts/InstrumentSans.ttf"), "Instrument");

const W = 108, H = 192, S = 10; // logical canvas, scale to 1080x1920
// A small fixed palette in the spirit of 8-bit consoles: flat colours, no gradients.
const P = {
  ink: "#101418", waterHi: "#008888", water: "#006870", waterLo: "#004850",
  rock: "#003840", rockHi: "#00787c", hole: "#001c20", sand: "#c89848", sandLo: "#987028",
  weed: "#00a844", weedLo: "#006c28", body: "#e45c10", bodyLo: "#a83000", bodyHi: "#fca044",
  claw: "#f83800", clawLo: "#a81000", eye: "#fcfcfc", bub: "#3cbcfc", bubLo: "#0078f8",
  bubHi: "#a4e4fc", white: "#fcfcfc", band: "#182024",
};
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));

const px = new Array(W * H).fill(P.water);   // colour per pixel
const obj = new Int16Array(W * H).fill(-1);  // which object owns a pixel, for outlines
const set = (x, y, c, id = -1) => {
  x = Math.round(x); y = Math.round(y);
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  px[y * W + x] = c; obj[y * W + x] = id;
};
const rect = (x0, y0, x1, y1, c, id) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) set(x, y, c, id); };
const ellipse = (cx, cy, rx, ry, c, id, shade) => {
  for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++)
    for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
      const dx = (x - cx) / rx, dy = (y - cy) / ry;
      if (dx * dx + dy * dy <= 1) set(x, y, shade ? shade(dx, dy) : c, id);
    }
};
const line = (x0, y0, x1, y1, c, id) => {
  const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) | 0;
  for (let i = 0; i <= n; i++) set(x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n, c, id);
};
// Two flat tones per object: the lower part darker. That is all the "lighting" an 8-bit sprite gets.
const twoTone = (hi, lo, cut = 0.25) => (dx, dy) => (dy > cut ? lo : hi);

// Water: three flat bands.
rect(0, 0, W - 1, 34, P.waterHi); rect(0, 35, W - 1, 70, P.water); rect(0, 71, W - 1, 100, P.waterLo);
// Back rock arch with its dark hole.
ellipse(40, 78, 46, 30, P.rock, 1, twoTone(P.rockHi, P.rock, -0.55));
ellipse(28, 82, 16, 16, P.hole, 1);
// Seaweed on the right: zig-zag stalks.
for (const [x0, h, ph] of [[88, 52, 0], [96, 60, 2], [103, 46, 1]])
  for (let i = 0; i < h; i++) { const x = x0 + ((((i + ph * 3) / 6) | 0) % 2 ? 1 : -1); set(x, 100 - i, i % 9 < 5 ? P.weed : P.weedLo, 2); set(x + 1, 100 - i, P.weedLo, 2); }
// Sand floor with a fixed speckle pattern, and the dark band at the bottom of the frame.
rect(0, 98, W - 1, 155, P.sand);
for (let y = 100; y < 156; y += 4) for (let x = (y / 4) % 2 ? 2 : 0; x < W; x += 7) { set(x, y, P.sandLo); set(x + 1, y, P.sandLo); }
rect(0, 156, W - 1, H - 1, P.band);

// The shrimp, side-on, facing right: tail fan, five body segments, head, eye on a stalk, antennae, legs, big claw.
const SH = 3;
line(14, 99, 12, 104, P.bodyLo, SH); line(20, 100, 19, 105, P.bodyLo, SH); line(26, 100, 26, 105, P.bodyLo, SH); line(32, 99, 33, 104, P.bodyLo, SH);
ellipse(5, 92, 5, 7, P.body, SH, twoTone(P.bodyHi, P.bodyLo, 0.3));
[[11, 92, 5, 6], [17, 91, 5, 7], [23, 90, 5, 8], [29, 89, 5, 8], [35, 88, 6, 9]].forEach(([x, y, rx, ry]) =>
  ellipse(x, y, rx, ry, P.body, SH, twoTone(P.body, P.bodyLo, 0.35)));
for (const x of [14, 20, 26, 32]) line(x, 84, x, 96, P.bodyLo, SH); // seams between segments
ellipse(43, 86, 9, 10, P.body, SH, twoTone(P.bodyHi, P.body, -0.2));
line(14, 86, 36, 82, P.bodyHi, SH); // a one-pixel shine line along the back
line(46, 78, 30, 52, P.bodyLo, 4); line(47, 78, 40, 46, P.bodyLo, 4); // antennae
line(49, 92, 54, 101, P.bodyLo, SH); line(44, 95, 46, 103, P.bodyLo, SH);
ellipse(59, 86, 11, 9, P.claw, 7, twoTone(P.claw, P.clawLo, 0.2)); // the snapping claw (its own outline)
ellipse(66, 79, 5, 3, P.claw, 7, twoTone(P.bodyHi, P.claw, 0.2));  // its upper finger, cocked open
ellipse(48, 76, 3, 3, P.eye, 5); set(49, 76, P.ink, 5); set(49, 75, P.ink, 5);
// The bubble, two flat tones and a square highlight.
ellipse(80, 86, 14, 14, P.bub, 6, twoTone(P.bub, P.bubLo, 0.45));
rect(73, 78, 76, 80, P.bubHi, 6); rect(74, 77, 75, 77, P.white, 6);
for (const [x, y] of [[84, 66], [22, 30], [90, 45]]) { set(x, y, P.bubHi); set(x + 1, y, P.bubHi); }

// Hard one-pixel outline around every object, the way sprites were drawn by hand.
const out = px.slice();
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  const id = obj[y * W + x]; if (id < 3) continue;
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const nx = x + dx, ny = y + dy;
    if (nx >= 0 && ny >= 0 && nx < W && ny < H && obj[ny * W + nx] !== id && obj[ny * W + nx] < 3) out[ny * W + nx] = P.ink;
  }
}

// The brand mark as pixels: a question mark whose dot is a vermilion square; and a degree sign for the label.
const glyph = (rows, x0, y0, c) => rows.forEach((r, y) => [...r].forEach((ch, x) => { if (ch === "#") out[(y0 + y) * W + x0 + x] = c; }));
glyph([".###.", "#...#", "....#", "...#.", "..#..", "..#..", "....."], 7, 15, P.white);
glyph(["##", "##"], 9, 22, "#ff4a1c");
glyph(["###", "#.#", "###"], 93, 18, P.white);

// Scale up 10x (nearest neighbour), then the words and number in a pixel font, same layout as the real frame.
const big = createCanvas(W * S, H * S), g = big.getContext("2d");
const img = g.createImageData(W * S, H * S);
for (let y = 0; y < H * S; y++) for (let x = 0; x < W * S; x++) {
  const [r, gg, b] = rgb(out[((y / S) | 0) * W + ((x / S) | 0)]), i = (y * W * S + x) * 4;
  img.data[i] = r; img.data[i + 1] = gg; img.data[i + 2] = b; img.data[i + 3] = 255;
}
g.putImageData(img, 0, 0);
g.fillStyle = P.white; g.textBaseline = "alphabetic";
g.fillStyle = "#ff4a1c"; g.fillRect(940, 260, 70, 70);
g.fillStyle = P.white; g.textAlign = "right";
g.font = "44px Silk"; g.fillText("lava,   c", 1010, 215);
g.font = "130px Silk"; g.fillText("1,170", 915, 335);
g.textAlign = "left"; g.font = "100px Silk"; g.fillText("bubble", 70, 1420);
writeFileSync(join(ROOT, "blog/figures/fig19_flat_8bit_1080x1920.png"), big.toBuffer("image/png"));

// Side by side: what I set out to make, and what the pipeline draws.
const lit = await loadImage(join(ROOT, "poster/process/layers/11-composite-1080x1920.png"));
const pw = 540, ph = 960, pad = 40, cap = 150;
const fig = createCanvas(pw * 2 + pad * 3, ph + pad + cap), f = fig.getContext("2d");
f.fillStyle = "#ffffff"; f.fillRect(0, 0, fig.width, fig.height);
f.imageSmoothingEnabled = false; f.drawImage(big, pad, pad, pw, ph);
f.imageSmoothingEnabled = true; f.drawImage(lit, pad * 2 + pw, pad, pw, ph);
f.fillStyle = "#1a1a1a"; f.font = "600 30px Instrument";
f.fillText("what I set out to make", pad, pad + ph + 50);
f.fillText("what it makes", pad * 2 + pw, pad + ph + 50);
f.fillStyle = "#555555"; f.font = "24px Instrument";
f.fillText("flat 2D sprites, 8-bit palette, hard outlines", pad, pad + ph + 88);
f.fillText("(drawn for this post, same moment)", pad, pad + ph + 120);
f.fillText("lit 3D: distance functions, light, shadow,", pad * 2 + pw, pad + ph + 88);
f.fillText("fog, dither (the film, t = 31.0 s)", pad * 2 + pw, pad + ph + 120);
writeFileSync(join(ROOT, "blog/figures/fig19_flat_vs_lit.png"), fig.toBuffer("image/png"));
console.log("wrote blog/figures/fig19_flat_8bit_1080x1920.png and fig19_flat_vs_lit.png");
