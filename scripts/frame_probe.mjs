// needs the author's machine; outputs are committed in data/
// Frame-render throughput probe: draw N frames of a film into an in-memory framebuffer and time them.
// No video, no encode, no files written (the same draw path lint.mjs uses: film.renderFrame(fb, f)).
//   node scripts/frame_probe.mjs films/why-arcade/<slug> [--frames 60] [--warmup 2]
// Frames are spread evenly over the film so cheap and expensive shots are both sampled.
// Prints one JSON line. Wall-clock timing is used here because this is a measurement tool, never film code.
import os from "node:os";
import { loadFilm, args } from "../toolkits/pixel-space/render/load.mjs";

const A = args();
const dir = A._[0];
const N = Number(A.frames || 60);
const W = Number(A.warmup || 2);
const t0 = process.hrtime.bigint();
const { film, slug } = await loadFilm(dir);
const loadMs = Number(process.hrtime.bigint() - t0) / 1e6;
const fb = film.newFramebuffer();
const idx = Array.from({ length: N }, (_, i) => Math.min(film.frameCount - 1, Math.floor(((i + 0.5) * film.frameCount) / N)));
for (let i = 0; i < W; i++) film.renderFrame(fb, idx[i % idx.length]);
const per = [];
for (const f of idx) {
  const s = process.hrtime.bigint();
  film.renderFrame(fb, f);
  per.push(Number(process.hrtime.bigint() - s) / 1e6);
}
const sorted = [...per].sort((a, b) => a - b);
const q = (p) => sorted[Math.min(sorted.length - 1, Math.floor(p * sorted.length))];
const sum = per.reduce((a, b) => a + b, 0);
console.log(JSON.stringify({
  slug, frames_drawn: N, warmup: W, frame_count: film.frameCount, fps: film.fps,
  canvas: `${film.W}x${film.H}`, overlay: Boolean(film.overlay),
  load_ms: +loadMs.toFixed(1), mean_ms: +(sum / N).toFixed(2), median_ms: +q(0.5).toFixed(2),
  p90_ms: +q(0.9).toFixed(2), max_ms: +sorted[sorted.length - 1].toFixed(2), min_ms: +sorted[0].toFixed(2),
  machine: os.cpus()[0].model, cores: os.cpus().length, node: process.version,
}));
