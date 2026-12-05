// Check that an encoded film kept its pixels: decode frames from the MP4 and
// compare them with the renderer's logical frames.
//
//   node toolkits/pixel-space/tools/verify-mp4.mjs <film-dir> [--frames 0,100,240] [--mp4 out/film.mp4]
//
// Per frame: block uniformity (share of scale x scale blocks whose pixels all
// match the block centre within +-3 per channel) and the colour error of each
// block centre against the expected colour. YUV 4:2:0 rounding makes small
// errors normal; blur or ringing at block edges shows up as low uniformity.

import path from "node:path";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { loadFilm, args } from "../render/load.mjs";

function decode(mp4, f, W, H) {
  return new Promise((resolve, reject) => {
    const p = spawn("ffmpeg", ["-v", "error", "-i", mp4, "-vf", `select=eq(n\\,${f}),scale=in_color_matrix=bt709:in_range=tv,format=rgb24`, "-frames:v", "1", "-f", "rawvideo", "-"]);
    const bufs = [];
    p.stdout.on("data", (d) => bufs.push(d));
    p.on("close", (c) => {
      const b = Buffer.concat(bufs);
      if (c !== 0 || b.length !== W * H * 3) reject(new Error(`decode of frame ${f} failed (${b.length} bytes)`));
      else resolve(b);
    });
  });
}

/** [{ frame, uniform (0-1), meanErr, maxErr }] for the given frames. */
export async function verifyMp4(film, mp4, frames) {
  const S = film.scale;
  const W = film.W * S;
  const H = film.H * S;
  const fb = film.newFramebuffer();
  const out = [];
  for (const f of frames) {
    const rgb = await decode(mp4, f, W, H);
    film.renderFrame(fb, f);
    const exp = fb.bytes();
    let uniform = 0;
    let errSum = 0;
    let errMax = 0;
    for (let by = 0; by < film.H; by++) {
      for (let bx = 0; bx < film.W; bx++) {
        const ci = ((by * S + (S >> 1)) * W + bx * S + (S >> 1)) * 3;
        let ok = true;
        for (let y = 0; y < S && ok; y++) {
          for (let x = 0; x < S; x++) {
            const i = ((by * S + y) * W + bx * S + x) * 3;
            if (Math.abs(rgb[i] - rgb[ci]) > 3 || Math.abs(rgb[i + 1] - rgb[ci + 1]) > 3 || Math.abs(rgb[i + 2] - rgb[ci + 2]) > 3) {
              ok = false;
              break;
            }
          }
        }
        if (ok) uniform++;
        const ei = (by * film.W + bx) * 4;
        for (let c = 0; c < 3; c++) {
          const e = Math.abs(rgb[ci + c] - exp[ei + c]);
          errSum += e;
          if (e > errMax) errMax = e;
        }
      }
    }
    const n = film.W * film.H;
    out.push({ frame: f, uniform: uniform / n, meanErr: errSum / (n * 3), maxErr: errMax });
  }
  return out;
}

async function main() {
  const A = args();
  const dir = A._[0];
  const { film } = await loadFilm(dir);
  const mp4 = path.resolve(A.mp4 || path.join(dir, "out", "film.mp4"));
  const n = film.frameCount;
  const frames = String(A.frames || `0,${Math.floor(n / 3)},${Math.floor((2 * n) / 3)},${n - 1}`).split(",").map(Number);
  const res = await verifyMp4(film, mp4, frames);
  for (const r of res) {
    console.log(`frame ${String(r.frame).padStart(5)}: ${(r.uniform * 100).toFixed(2)}% clean ${film.scale}x${film.scale} blocks, colour error mean ${r.meanErr.toFixed(2)} max ${r.maxErr}`);
  }
  const worst = Math.min(...res.map((r) => r.uniform));
  console.log(worst >= 0.995 ? "PASS: pixels survive the encode as clean blocks" : "WARN: some blocks are not clean (compression ringing); consider a lower CRF");
  process.exit(worst >= 0.995 ? 0 : 1);
}

if (process.argv[1] && (await import("node:fs")).realpathSync(path.resolve(process.argv[1])) === fileURLToPath(import.meta.url)) main();
