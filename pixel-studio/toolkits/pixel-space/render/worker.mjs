// Render worker: loads the film once, then renders chunks of frames as raw
// RGBA into ffmpeg, which stores them losslessly (FFV1) at logical size.

import { parentPort, workerData } from "node:worker_threads";
import { spawn } from "node:child_process";
import fs from "node:fs";
import { loadFilm } from "./load.mjs";
import { makeCompositor } from "./composite.mjs";

const { filmDir, timingSel } = workerData;
const { film } = await loadFilm(filmDir, { timingSel });
const fb = film.newFramebuffer();
// a film with an output-resolution overlay (shorts with the brand layer) is written at output size
const comp = await makeCompositor(film);
const [chunkW, chunkH] = comp ? comp.size : [film.W, film.H];

function encodeChunk({ f0, f1, file }) {
  return new Promise((resolve, reject) => {
    const tmp = `${file}.part.mkv`;
    const ff = spawn(
      "ffmpeg",
      ["-hide_banner", "-loglevel", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgba", "-s", `${chunkW}x${chunkH}`, "-r", String(film.fps), "-i", "-", "-c:v", "ffv1", "-level", "3", "-pix_fmt", "bgr0", tmp],
      { stdio: ["pipe", "ignore", "pipe"] },
    );
    let err = "";
    ff.stderr.on("data", (d) => (err += d));
    ff.on("error", reject);
    ff.on("close", (code) => {
      if (code !== 0) return reject(new Error(`ffmpeg chunk ${f0}-${f1} failed: ${err}`));
      fs.renameSync(tmp, file);
      resolve();
    });
    let f = f0;
    const t0 = performance.now();
    let renderMs = 0;
    const pump = () => {
      while (f < f1) {
        const r0 = performance.now();
        let buf;
        if (comp) buf = comp.frame(f);
        else { film.renderFrame(fb, f); buf = Buffer.from(fb.bytes()); }
        renderMs += performance.now() - r0;
        f++;
        const ok = ff.stdin.write(buf);
        if (!ok) return ff.stdin.once("drain", pump);
      }
      ff.stdin.end();
      parentPort.postMessage({ type: "stats", frames: f1 - f0, renderMs, wallMs: performance.now() - t0 });
    };
    pump();
  });
}

parentPort.on("message", async (task) => {
  if (task.type === "exit") process.exit(0);
  try {
    await encodeChunk(task);
    parentPort.postMessage({ type: "done", id: task.id });
  } catch (e) {
    parentPort.postMessage({ type: "error", id: task.id, error: String(e.stack || e) });
  }
});
parentPort.postMessage({ type: "ready" });
