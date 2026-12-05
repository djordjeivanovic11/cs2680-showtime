#!/usr/bin/env node
// Empty-picture gate for a short's master (added 2026-11-12 after a dive scene rendered as flat cyan for 5 s while verify said "No problems"):
// samples the encoded film every 0.25 s, crops the middle of the frame (clear of the plates and the meter), and flags a frame whose picture is
// near-empty: a floor on the luminance contrast together with the colour variety, and a ceiling on the share of one flat colour. The close (the
// collapse into the "?") is skipped on purpose. Reports the times.
//   node toolkits/pixel-space/tools/short-blank.mjs films/<channel>/<slug>/out/film.mp4 [--close 56.4] [--every 0.25]
import { spawnSync } from "node:child_process";
import { pathToFileURL } from "node:url";

const W = 94, H = 84;
// crop x 72..1008, y 440..1280 of the 1080x1920 master, scaled to 94x84
export function sampleFrames(mp4, every = 0.5) {
  const r = spawnSync("ffmpeg", ["-v", "error", "-i", mp4, "-vf", `fps=${1 / every},crop=936:840:72:440,scale=${W}:${H}:flags=area`, "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], { maxBuffer: 1 << 28 });
  if (r.status !== 0) throw new Error("ffmpeg could not sample " + mp4);
  const n = W * H * 3, out = [];
  for (let i = 0; i + n <= r.stdout.length; i += n) out.push(r.stdout.subarray(i, i + n));
  return out;
}

/** Stats of one frame: luminance std (0-1), channel-std mean (colour variety, 0-1), share of the most common flat colour (4 bits a channel). */
export function frameStats(buf) {
  const N = W * H, lum = new Float32Array(N), bins = new Map();
  let sl = 0, sr = 0, sg = 0, sb = 0;
  for (let i = 0; i < N; i++) {
    const r = buf[i * 3] / 255, g = buf[i * 3 + 1] / 255, b = buf[i * 3 + 2] / 255;
    lum[i] = 0.2126 * r + 0.7152 * g + 0.0722 * b; sl += lum[i]; sr += r; sg += g; sb += b;
    const k = (buf[i * 3] >> 4) * 256 + (buf[i * 3 + 1] >> 4) * 16 + (buf[i * 3 + 2] >> 4);
    bins.set(k, (bins.get(k) || 0) + 1);
  }
  const ml = sl / N, mr = sr / N, mg = sg / N, mb = sb / N;
  let vl = 0, vr = 0, vg = 0, vb = 0;
  for (let i = 0; i < N; i++) {
    vl += (lum[i] - ml) ** 2;
    const r = buf[i * 3] / 255 - mr, g = buf[i * 3 + 1] / 255 - mg, b = buf[i * 3 + 2] / 255 - mb;
    vr += r * r; vg += g * g; vb += b * b;
  }
  const flat = Math.max(...bins.values()) / N;
  return { mean: ml, lumStd: Math.sqrt(vl / N), colourStd: (Math.sqrt(vr / N) + Math.sqrt(vg / N) + Math.sqrt(vb / N)) / 3, flat };
}

/** Frames (time, why) that are near-empty. Floors chosen against the real films: a healthy frame has lumStd above 0.09. */
export function blankFrames(mp4, { every = 0.25, close = Infinity, minLumStd = 0.06, minColourStd = 0.07, maxFlat = 0.6, minMean = 0.04 } = {}) {
  const bad = [];
  sampleFrames(mp4, every).forEach((f, i) => {
    const t = i * every;
    if (t >= close) return;
    const s = frameStats(f), why = [];
    if (s.lumStd < minLumStd && s.colourStd < minColourStd) why.push(`contrast ${s.lumStd.toFixed(3)} < ${minLumStd} and colour variety ${s.colourStd.toFixed(3)} < ${minColourStd}`);
    if (s.flat > maxFlat) why.push(`${(100 * s.flat).toFixed(0)}% one flat colour`);
    if (s.mean < minMean) why.push(`almost black (mean ${s.mean.toFixed(3)})`);
    if (why.length) bad.push({ t, why: why.join("; "), ...s });
  });
  return bad;
}

if (process.argv[1] && pathToFileURL((await import("node:fs")).realpathSync(process.argv[1])).href === import.meta.url) {
  const a = process.argv.slice(2), mp4 = a[0];
  const opt = (k, d) => (a.includes(k) ? Number(a[a.indexOf(k) + 1]) : d);
  if (!mp4) { console.error("usage: short-blank.mjs <film.mp4> [--close s] [--every s] [--all]"); process.exit(2); }
  if (a.includes("--all")) sampleFrames(mp4, opt("--every", 0.25)).forEach((f, i) => { const s = frameStats(f); console.log((i * opt("--every", 0.25)).toFixed(1).padStart(5), "lumStd", s.lumStd.toFixed(3), "colStd", s.colourStd.toFixed(3), "flat", s.flat.toFixed(2), "mean", s.mean.toFixed(2)); });
  const bad = blankFrames(mp4, { every: opt("--every", 0.25), close: opt("--close", Infinity) });
  console.log(bad.length ? bad.map((b) => `${b.t.toFixed(1)} s: ${b.why}`).join("\n") : "no near-empty frames");
  process.exit(bad.length ? 1 : 0);
}
