// Renderer benchmark (spec §6): drawing backends, parallel throughput,
// encoders, and a projection for a 20-minute film.
//
//   node toolkits/pixel-space/tools/bench.mjs [films/tests/night-street-spike] [--frames 150] [--jobs N]
//
// Backends draw the identical calls (the s01 street sequence, frames 0..N-1:
// sky, parallax skylines, lamps, bus, people, card) and must hand the encoder
// RGBA bytes:
//   (a) pure-JS framebuffer in Node (the engine's renderer)
//   (b) @napi-rs/canvas 2D fillRect in Node + getImageData readback
//   (c) Chromium canvas 2D fillRect via Playwright + getImageData readback
//   (c') pure-JS framebuffer inside Chromium (the preview path)
// HyperFrames is not run: it needs Node 22+ (this machine runs Node 20) and
// renders HTML/CSS pages, which a framebuffer renderer does not need.
// Writes toolkits/pixel-space/tools/out/bench.md.

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { loadFilm, args } from "../render/load.mjs";
import { plan, renderChunks, encodeFinal, ENCODERS } from "../render/render.mjs";
import { verifyMp4 } from "./verify-mp4.mjs";
import { CanvasTarget } from "./canvas-target.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const A = args();
const dir = path.resolve(A._[0] || path.join(ROOT, "films/tests/night-street-spike"));
const N = Number(A.frames || 150);
const jobs = Number(A.jobs || Math.max(1, os.cpus().length - 1));
const loaded = await loadFilm(dir);
const { film } = loaded;
const seq = film.sequences[0];
const times = Array.from({ length: N }, (_, i) => i / film.fps);
const out = path.join(ROOT, "toolkits/pixel-space/tools/out");
fs.mkdirSync(out, { recursive: true });
const rows = [];
const log = (s) => console.log(s);

// (a) framebuffer in Node
{
  const fb = film.newFramebuffer();
  for (let i = 0; i < 10; i++) seq.render(fb, times[i]); // warm-up
  const t0 = performance.now();
  for (const t of times) {
    seq.render(fb, t);
    fb.bytes();
  }
  const ms = (performance.now() - t0) / N;
  rows.push({ backend: "(a) pure-JS framebuffer, Node", msPerFrame: ms });
  log(`(a) framebuffer/Node: ${ms.toFixed(2)} ms/frame`);
}

// (b) @napi-rs/canvas
try {
  const { createCanvas } = await import("@napi-rs/canvas");
  const c = createCanvas(film.W, film.H);
  const target = new CanvasTarget(c.getContext("2d"), film.W, film.H);
  for (let i = 0; i < 5; i++) {
    seq.render(target, times[i]);
    target.readback();
  }
  const t0 = performance.now();
  for (const t of times) {
    seq.render(target, t);
    target.readback();
  }
  const ms = (performance.now() - t0) / N;
  rows.push({ backend: "(b) @napi-rs/canvas 2D, Node", msPerFrame: ms });
  log(`(b) napi-canvas: ${ms.toFixed(2)} ms/frame`);
} catch (e) {
  rows.push({ backend: "(b) @napi-rs/canvas 2D, Node", msPerFrame: null, note: String(e.message) });
}

// (c) and (c') in Chromium
{
  const { chromium } = await import("playwright");
  const { startServer } = await import("../preview/serve.mjs");
  const srv = await startServer({ port: 0, quiet: true });
  const b = await chromium.launch();
  try {
    const page = await b.newPage();
    await page.goto(`${srv.url}/toolkits/pixel-space/preview/?film=${path.relative(ROOT, dir)}`);
    await page.waitForFunction(() => document.body.dataset.ready === "1", null, { timeout: 30000 });
    const res = await page.evaluate(async ({ N, fps }) => {
      const { CanvasTarget } = await import("/toolkits/pixel-space/tools/canvas-target.js");
      const film = window.__pf.film;
      const seq = film.sequences[0];
      const cv = document.createElement("canvas");
      cv.width = film.W;
      cv.height = film.H;
      const target = new CanvasTarget(cv.getContext("2d", { willReadFrequently: true }), film.W, film.H);
      for (let i = 0; i < 5; i++) seq.render(target, i / fps);
      let t0 = performance.now();
      for (let i = 0; i < N; i++) {
        seq.render(target, i / fps);
        target.readback();
      }
      const canvasMs = (performance.now() - t0) / N;
      const fb = film.newFramebuffer();
      for (let i = 0; i < 10; i++) seq.render(fb, i / fps);
      t0 = performance.now();
      for (let i = 0; i < N; i++) seq.render(fb, i / fps);
      const fbMs = (performance.now() - t0) / N;
      return { canvasMs, fbMs };
    }, { N, fps: film.fps });
    rows.push({ backend: `(c) Chromium ${b.version()} canvas 2D (+ readback)`, msPerFrame: res.canvasMs });
    rows.push({ backend: "(c') pure-JS framebuffer in Chromium (preview)", msPerFrame: res.fbMs });
    log(`(c) chromium canvas: ${res.canvasMs.toFixed(2)} ms/frame; (c') framebuffer in chromium: ${res.fbMs.toFixed(2)} ms/frame`);
  } finally {
    await b.close();
    await srv.close();
  }
}

// Parallel throughput of the real pipeline (render + lossless FFV1 chunk
// encode), every worker rendering the whole film once.
let parallelFps;
{
  const tmp = path.join(out, "bench-chunks");
  fs.rmSync(tmp, { recursive: true, force: true });
  fs.mkdirSync(tmp, { recursive: true });
  const chunks = Array.from({ length: jobs * 2 }, (_, i) => ({ f0: 0, f1: film.frameCount, file: path.join(tmp, `c${i}.mkv`), cached: false }));
  const t0 = performance.now();
  const st = await renderChunks(dir, chunks, jobs);
  const s = (performance.now() - t0) / 1000;
  parallelFps = st.frames / s;
  fs.rmSync(tmp, { recursive: true, force: true });
  log(`parallel: ${st.frames} frames on ${jobs} workers in ${s.toFixed(2)} s = ${parallelFps.toFixed(0)} fps (render + FFV1 chunk encode)`);
}

// Encoders: final pass on the film's cached chunks, with a fidelity check.
const P = await plan(loaded);
await renderChunks(dir, P.chunks, jobs);
const encoders = [];
for (const enc of Object.keys(ENCODERS)) {
  const file = path.join(out, `bench-${enc}.mp4`);
  const ms = await encodeFinal({ film, chunks: P.chunks, cacheDir: P.cacheDir, out: file, encoder: enc });
  const size = fs.statSync(file).size;
  const v = await verifyMp4(film, file, [Math.floor(film.frameCount / 3), Math.floor((2 * film.frameCount) / 3)]);
  const e = {
    encoder: enc,
    settings: ENCODERS[enc].join(" "),
    fps: film.frameCount / (ms / 1000),
    mbps: (size * 8) / film.duration / 1e6,
    clean: Math.min(...v.map((x) => x.uniform)),
    meanErr: Math.max(...v.map((x) => x.meanErr)),
  };
  encoders.push(e);
  fs.rmSync(file);
  log(`encoder ${enc}: ${e.fps.toFixed(1)} fps, ${e.mbps.toFixed(1)} Mbps, clean blocks ${(e.clean * 100).toFixed(2)}%, mean colour error ${e.meanErr.toFixed(2)}`);
}

// Projection for a 20-minute film.
const F20 = 20 * 60 * film.fps;
const proj = encoders.map((e) => ({ ...e, renderMin: F20 / parallelFps / 60, encodeMin: F20 / e.fps / 60 }));
const cpu = os.cpus()[0].model;
const md = [
  "# Renderer benchmark",
  "",
  `Machine: ${cpu}, ${os.cpus().length} cores, Node ${process.version}, ffmpeg ${await ffmpegVersion()}. Fixture: \`${path.relative(ROOT, dir)}\` at ${film.W}x${film.H}.`,
  "",
  `## Drawing backends (s01 street, ${N} frames, single thread, includes handing RGBA bytes to the encoder)`,
  "",
  "| backend | ms / frame | frames / s |",
  "|---|---|---|",
  ...rows.map((r) => `| ${r.backend} | ${r.msPerFrame == null ? "n/a" : r.msPerFrame.toFixed(2)} | ${r.msPerFrame ? (1000 / r.msPerFrame).toFixed(0) : r.note || "-"} |`),
  "| HyperFrames | not run | needs Node 22+; renders HTML pages, not needed for framebuffer art |",
  "",
  `## Pipeline throughput`,
  "",
  `${jobs} worker threads rendering the whole film and writing lossless FFV1 chunks: **${parallelFps.toFixed(0)} frames/s**.`,
  "",
  "## 4K encode (concat + nearest-neighbour x8 + BT.709 4:2:0 + H.264)",
  "",
  "| encoder | settings | encode fps | bitrate (this clip) | clean 8x8 blocks | mean colour error |",
  "|---|---|---|---|---|---|",
  ...encoders.map((e) => `| ${e.encoder} | \`${e.settings}\` | ${e.fps.toFixed(1)} | ${e.mbps.toFixed(1)} Mbps | ${(e.clean * 100).toFixed(2)}% | ${e.meanErr.toFixed(2)} |`),
  "",
  `## Projection: 20-minute film (${F20.toLocaleString()} frames)`,
  "",
  "| encoder | render (all cores) | 4K encode | total |",
  "|---|---|---|---|",
  ...proj.map((p) => `| ${p.encoder} | ${p.renderMin.toFixed(1)} min | ${p.encodeMin.toFixed(1)} min | **${(p.renderMin + p.encodeMin).toFixed(1)} min** |`),
  "",
  "Projection assumes the fixture's per-frame cost; denser films scale render time, not encode time. After the first render, the cache means an edit re-renders only the changed sequences, and the final encode dominates.",
  "",
].join("\n");
fs.writeFileSync(path.join(out, "bench.md"), md);
console.log("\n" + md);

function ffmpegVersion() {
  return new Promise((resolve) => {
    const p = spawn("ffmpeg", ["-version"]);
    let s = "";
    p.stdout.on("data", (d) => (s += d));
    p.on("close", () => resolve((s.split("\n")[0].match(/version (\S+)/) || [])[1] || "?"));
  });
}
