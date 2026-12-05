// Render a film to a 4K MP4.
//
//   node toolkits/pixel-space/render/render.mjs <film-dir> [--encoder x264|x264-fast|vt] [--jobs N] [--no-cache]
//                                 [--audio <wav>] [--out <file>] [--chunk 150] [--allow-silent]
//   node toolkits/pixel-space/render/render.mjs <film-dir> --chunks-only [--chunk-list f.txt] [--split N] [--jobs N]
//     fill <film>/out/.cache only (the optional remote render machine, off by default); --no-remote skips the remote fill.
//   node toolkits/pixel-space/render/render.mjs <film-dir> --timing draft [--encoder x264-fast] [--preview-scale 4]
//     SILENT PREVIEW against estimated timing (or --timing <file>): never muxes
//     audio, writes <film>/out/draft/film.draft.mp4 and its report; see ../DRAFT_TIMING.md.
//
// Speed (fast.mjs): V8 GC and inlining flags for the worker isolates; the frames are bit-identical to default V8
// settings (../REPORT.md). PIXEL_RENDER_FAST=0 renders exactly as before.
//
// 1. Split the timeline into segments: runs of frames drawn by the same
//    sequence(s) (a transition is its own segment). Each segment's cache key
//    hashes engine + kit, the film's shared files, the scene modules that draw
//    it, the timing, and its frame range, so editing one sequence re-renders
//    only that sequence's segments.
// 2. Worker threads render missing chunks as raw RGBA at logical size into
//    ffmpeg, stored losslessly (FFV1) in <film>/out/.cache/.
// 3. One final pass concatenates the chunks, upscales x8 (x6 for 640x360, x4
//    for the vertical 270x480 Shorts canvas -> 1080x1920) with
//    nearest-neighbour, converts to BT.709 4:2:0 and encodes H.264, muxing
//    audio/mix.wav (required: films ship with sound; engine fixtures pass
//    --allow-silent). Loudness is measured on the encoded file.

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";
import { Worker } from "node:worker_threads";
import { fileURLToPath } from "node:url";
import { loadFilm, args } from "./load.mjs";
import { sha, engineHash, filmHashes, hashFiles } from "./hashing.mjs";
import { timingBanner, timingProvenance, draftOut } from "./draft-timing.mjs";
import { applyRenderFlags, maybeReexec, runtimeLabel } from "./fast.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));

export const ENCODERS = {
  // Master (default): near-transparent x264. Hard pixel edges survive with no
  // ringing (99.99% clean 8x8 blocks in bench.mjs); flat colour keeps files small.
  // "-bf 2": YouTube's recommended upload settings ask for 2 consecutive
  // B-frames (support.google.com/youtube/answer/1722171); -tune animation
  // alone gives 5. The GOP (half the frame rate, closed) is set in encodeFinal.
  x264: ["-c:v", "libx264", "-preset", "medium", "-tune", "animation", "-crf", "6", "-profile:v", "high", "-level:v", "5.1", "-bf", "2"],
  // Faster x264: ~1.5x quicker, faint ringing on ~1% of blocks.
  "x264-fast": ["-c:v", "libx264", "-preset", "medium", "-tune", "animation", "-crf", "14", "-profile:v", "high", "-level:v", "5.1", "-bf", "2"],
  // Draft: Apple VideoToolbox hardware encoder; quick looks only (visibly softer).
  vt: ["-c:v", "h264_videotoolbox", "-b:v", "60M", "-maxrate", "80M", "-profile:v", "high"],
};

/**
 * Encoder arguments for a film's output size. 4K films use ENCODERS as is.
 * Outputs of 1080p class or smaller (the 1080x1920 vertical Shorts: YouTube
 * takes Shorts at up to 1080p) get the same quality settings signalled at
 * High@4.2 with its VBV limits (62.5 Mbit/s, 62.5 Mbit buffer), so the stream
 * is conformant for phones; vt gets a 1080p-sized bitrate.
 */
export function encoderArgs(encoder, film) {
  const base = ENCODERS[encoder];
  if (!base) throw new Error(`unknown encoder "${encoder}" (${Object.keys(ENCODERS).join(", ")})`);
  const outW = film.outW ?? film.W * film.scale;
  const outH = film.outH ?? film.H * film.scale;
  if (outW * outH > 1920 * 1080) return base;
  if (encoder === "vt") return ["-c:v", "h264_videotoolbox", "-b:v", "30M", "-maxrate", "40M", "-profile:v", "high"];
  const argv = [...base];
  const li = argv.indexOf("-level:v");
  if (li >= 0) argv[li + 1] = "4.2";
  argv.push("-maxrate", "62500k", "-bufsize", "62500k");
  return argv;
}

function run(cmd, argv) {
  return new Promise((resolve, reject) => {
    const p = spawn(cmd, argv, { stdio: ["ignore", "pipe", "pipe"] });
    let out = "";
    let err = "";
    p.stdout.on("data", (d) => (out += d));
    p.stderr.on("data", (d) => (err += d));
    p.on("error", reject);
    p.on("close", (code) => (code === 0 ? resolve(out) : reject(new Error(`${cmd} exited ${code}: ${err.slice(-2000)}`))));
  });
}

/** Plan segments and chunks with cache keys. */
export async function plan(loaded, { chunk = 150 } = {}) {
  const { film, dir, def } = loaded;
  const eng = engineHash(dir);
  const fh = await filmHashes(dir, def);
  // Production keys hash audio/timing.json as before; any other selected
  // timing is hashed by content, so draft and real frames never share a key.
  const sel = loaded.timingSel;
  const timingHash = !sel || sel.production ? hashFiles([path.join(dir, "audio", "timing.json")]) : sha("timing", sel.json);
  const segments = [];
  let cur = null;
  for (let f = 0; f < film.frameCount; f++) {
    const ids = film.sequencesAt(f).join("+");
    if (!cur || cur.ids !== ids) {
      cur = { ids, f0: f, f1: f + 1 };
      segments.push(cur);
    } else cur.f1 = f + 1;
  }
  const cacheDir = path.join(dir, "out", ".cache");
  const chunks = [];
  for (const s of segments) {
    s.key = sha(eng, fh.shared, s.ids.split("+").map((id) => fh.bySeq[id]), timingHash, [film.W, film.H, film.fps], [s.f0, s.f1]).slice(0, 20);
    s.chunks = [];
    for (let f = s.f0; f < s.f1; f += chunk) {
      const c = { f0: f, f1: Math.min(s.f1, f + chunk), file: path.join(cacheDir, `${s.key}-${f}.mkv`), seg: s };
      c.cached = fs.existsSync(c.file);
      s.chunks.push(c);
      chunks.push(c);
    }
  }
  return { segments, chunks, cacheDir };
}

/**
 * Render missing chunks with a worker pool; returns timing stats.
 * opts.split (remote render machine, many cores): when there are fewer missing chunks than jobs, each chunk is
 * rendered as up to `split` parts by different workers and the parts are joined losslessly (FFV1 is all
 * keyframes; ffmpeg concat with stream copy), so the cache file decodes to the very same frames. Off by default.
 */
export async function renderChunks(dir, chunks, jobs, timingSel = null, opts = {}) {
  applyRenderFlags(); // V8 settings for the worker isolates (fast.mjs): speed only, same pixels
  let todo = chunks.filter((c) => !c.cached);
  const stats = { frames: 0, renderMs: 0, workers: 0 };
  if (!todo.length) return stats;
  // about 4 parts per worker, so the slowest parts do not leave most cores idle at the end
  const split = Math.max(1, Math.min(Number(opts.split || 1), Math.ceil((4 * jobs) / todo.length)));
  const joins = [];
  if (split > 1) {
    const parts = [];
    for (const c of todo) {
      const n = Math.max(1, Math.min(split, Math.floor((c.f1 - c.f0) / 10)));
      const files = [];
      for (let i = 0; i < n; i++) {
        const f0 = c.f0 + Math.floor(((c.f1 - c.f0) * i) / n), f1 = c.f0 + Math.floor(((c.f1 - c.f0) * (i + 1)) / n);
        const file = `${c.file}.p${i}.mkv`;
        files.push(file);
        parts.push({ f0, f1, file });
      }
      joins.push({ file: c.file, files });
    }
    todo = parts;
  }
  const n = Math.max(1, Math.min(jobs, todo.length));
  stats.workers = n;
  let next = 0;
  await new Promise((resolve, reject) => {
    let live = n;
    for (let w = 0; w < n; w++) {
      const worker = new Worker(path.join(HERE, "worker.mjs"), { workerData: { filmDir: dir, timingSel } });
      const feed = () => {
        if (next >= todo.length) {
          worker.postMessage({ type: "exit" });
          return;
        }
        const c = todo[next++];
        worker.postMessage({ type: "chunk", id: next, f0: c.f0, f1: c.f1, file: c.file });
      };
      worker.on("message", (m) => {
        if (m.type === "ready" || m.type === "done") feed();
        else if (m.type === "stats") {
          stats.frames += m.frames;
          stats.renderMs += m.renderMs;
        } else if (m.type === "error") reject(new Error(m.error));
      });
      worker.on("error", reject);
      worker.on("exit", () => {
        if (--live === 0) resolve();
      });
    }
  });
  for (const j of joins) {
    if (j.files.length === 1) { fs.renameSync(j.files[0], j.file); continue; }
    const list = `${j.file}.list.txt`;
    fs.writeFileSync(list, j.files.map((f) => `file '${f.replace(/'/g, "'\\''")}'`).join("\n") + "\n");
    // re-timed while joined (lossless FFV1 again): a stream-copied join keeps each part's rounded millisecond times, the
    // chunk then runs a few ms long, and the final pass's -r would drop or repeat a frame at chunk joins
    const fps = Number(opts.fps || 60);
    await run("ffmpeg", ["-hide_banner", "-loglevel", "error", "-y", "-f", "concat", "-safe", "0", "-i", list, "-vf", `setpts=N/(${fps}*TB)`, "-fps_mode", "passthrough", "-c:v", "ffv1", "-level", "3", "-pix_fmt", "bgr0", `${j.file}.part.mkv`]);
    fs.renameSync(`${j.file}.part.mkv`, j.file);
    for (const f of [list, ...j.files]) fs.rmSync(f, { force: true });
  }
  return stats;
}

/** Concatenate cached chunks, upscale x(scale) nearest-neighbour, encode. */
export async function encodeFinal({ film, chunks, cacheDir, out, encoder = "x264", audio = null, scale = film.scale, metadata = null }) {
  const list = path.join(cacheDir, `concat-${process.pid}.txt`);
  fs.writeFileSync(list, chunks.map((c) => `file '${c.file.replace(/'/g, "'\\''")}'`).join("\n") + "\n");
  const W = film.W * scale;
  const H = film.H * scale;
  const argv = ["-hide_banner", "-loglevel", "error", "-y", "-f", "concat", "-safe", "0", "-i", list];
  if (audio) argv.push("-i", audio);
  argv.push(
    "-vf",
    `scale=${W}:${H}:flags=neighbor:out_color_matrix=bt709:out_range=tv,format=yuv420p,` +
      `setparams=color_primaries=bt709:color_trc=bt709:colorspace=bt709:range=tv`,
    "-r",
    String(film.fps),
    ...encoderArgs(encoder, scale === film.scale ? film : { W: film.W, H: film.H, scale, outW: W, outH: H }),
    // YouTube: closed GOP of half the frame rate (x264's GOPs are closed by default).
    "-g",
    String(Math.max(1, Math.round(film.fps / 2))),
    "-colorspace",
    "bt709",
    "-color_primaries",
    "bt709",
    "-color_trc",
    "bt709",
    "-color_range",
    "tv",
    "-pix_fmt",
    "yuv420p",
    "-movflags",
    "+faststart",
    // YouTube: "No Edit Lists (or the video might not get processed correctly)".
    // Without one, the B-frame delay starts both tracks 2 frames (67 ms) late
    // together; audio/video sync stays within 0.3 ms (measured 2026-11-03 with a
    // flash + click test). negative_cts_offsets would keep video at 0 but
    // leaves the AAC priming in, so audio would play 21 ms late. Don't use it.
    "-use_editlist",
    "0",
  );
  // apad + -shortest: the picture sets the length. A mix a fraction of a frame
  // shorter than the film (601.96 s vs 18059 frames) would otherwise drop the
  // last frame; the pad is silence. AAC-LC 384 kbps stereo 48 kHz is YouTube's
  // recommendation.
  if (audio) argv.push("-map", "0:v", "-map", "1:a", "-c:a", "aac", "-b:a", "384k", "-ar", "48000", "-af", "apad", "-shortest");
  if (metadata) for (const [k, v] of Object.entries(metadata)) argv.push("-metadata", `${k}=${v}`);
  argv.push("-frames:v", String(film.frameCount), out);
  const t0 = performance.now();
  await run("ffmpeg", argv);
  fs.rmSync(list);
  return performance.now() - t0;
}

// Machine-wide render slots: at most PIXEL_RENDER_SLOTS (default 4) films render frames at once, so
// parallel film builders queue here instead of overloading the CPU. A slot is a file holding the pid;
// a slot whose process is gone is stale and reused. Orchestration only: never touches frame content.
async function acquireRenderSlot(label) {
  const n = Math.max(1, Number(process.env.PIXEL_RENDER_SLOTS || 4));
  const dir = path.join(os.tmpdir(), "pixel-space-render-slots");
  fs.mkdirSync(dir, { recursive: true });
  const alive = (pid) => { try { process.kill(pid, 0); return true; } catch (e) { return e.code === "EPERM"; } };
  let waited = 0;
  for (;;) {
    for (let i = 0; i < n; i++) {
      const f = path.join(dir, `slot-${i}`);
      try {
        const pid = Number(fs.readFileSync(f, "utf8").split(" ")[0]);
        if (pid && alive(pid)) continue;
        fs.rmSync(f, { force: true });
      } catch {}
      try {
        fs.writeFileSync(f, `${process.pid} ${label}`, { flag: "wx" });
        const release = () => { try { if (fs.readFileSync(f, "utf8").startsWith(`${process.pid} `)) fs.rmSync(f); } catch {} };
        process.on("exit", release);
        for (const sig of ["SIGINT", "SIGTERM"]) process.once(sig, () => { release(); process.exit(130); });
        if (waited) console.log(`render slot ${i} acquired after ${waited}s`);
        return release;
      } catch {}
    }
    if (!waited) console.log(`waiting for a render slot (${n} films already rendering)...`);
    await new Promise((r) => setTimeout(r, 15000));
    waited += 15;
  }
}

async function main() {
  await maybeReexec(fileURLToPath(import.meta.url)); // PIXEL_RENDER_NODE (opt-in): same pixels, see fast.mjs
  const A = args();
  const dir = A._[0];
  if (!dir) {
    console.error("usage: node toolkits/pixel-space/render/render.mjs <film-dir> [--encoder x264|x264-fast|vt] [--jobs N] [--no-cache] [--audio f.wav] [--out f.mp4] [--allow-silent] [--timing draft|file --preview-scale N]");
    process.exit(2);
  }
  const t0 = performance.now();
  const loaded = await loadFilm(dir, { timing: A.timing });
  const { film } = loaded;
  // Non-production timing: a silent preview, kept apart from the master.
  const preview = !loaded.timingSel.production;
  if (preview) {
    console.log(timingBanner(loaded.timingSel));
    if (A.audio) throw new Error("--audio with --timing: audio cannot be synced to estimated timing; draft renders are silent");
  } else if (A["preview-scale"]) throw new Error("--preview-scale is for --timing draft previews only");
  const scale = preview && A["preview-scale"] ? Number(A["preview-scale"]) : film.scale;
  if (!Number.isInteger(scale) || scale < 1 || scale > film.scale) throw new Error(`--preview-scale must be an integer 1-${film.scale}`);
  const P = await plan(loaded, { chunk: Number(A.chunk || 150) });
  if (A["no-cache"]) for (const c of P.chunks) c.cached = false;
  // --chunk-list <file> (the remote render machine): render only the chunk files named in it (basenames); the rest count as cached.
  if (A["chunk-list"]) {
    const want = new Set(fs.readFileSync(String(A["chunk-list"]), "utf8").split(/\s+/).filter(Boolean));
    const names = new Set(P.chunks.map((c) => path.basename(c.file)));
    const unknown = [...want].filter((n) => !names.has(n));
    if (unknown.length) console.log(`chunk-list: ${unknown.length} of ${want.size} names are not in this plan (sources differ): ${unknown.slice(0, 3).join(", ")}`);
    for (const c of P.chunks) if (!want.has(path.basename(c.file))) c.cached = true;
  }
  fs.mkdirSync(P.cacheDir, { recursive: true });
  const jobs = Number(A.jobs || Math.max(1, os.cpus().length - 1));
  const cachedSegs = P.segments.filter((s) => s.chunks.every((c) => c.cached)).length;
  console.log(
    `${loaded.slug}: ${film.frameCount} frames (${film.duration.toFixed(2)} s @ ${film.fps} fps), ${film.W}x${film.H} x${film.scale} -> ${film.outW}x${film.outH}, ` +
      `${P.segments.length} segments (${cachedSegs} cached), ${P.chunks.length} chunks`,
  );
  for (const s of P.segments) console.log(`  ${s.chunks.every((c) => c.cached) ? "cached  " : "render  "} f${s.f0}-${s.f1 - 1}  ${s.ids}`);
  console.log(`runtime: ${runtimeLabel()}`);
  // Remote frame fill (remote.mjs; on when render/remote.json says {"enabled": true}): the render machine renders the
  // missing chunks into the very same cache files (same keys, proved same pixels), they are synced back, and this run
  // carries on as usual with whatever is still missing. Any failure falls back to the local render. Production timing only.
  if (!A["chunks-only"] && !A["no-remote"] && !A["no-cache"] && !preview && P.chunks.some((c) => !c.cached)) {
    const { remoteEnabled, fillRemote } = await import("./remote.mjs");
    if (remoteEnabled()) {
      try {
        await fillRemote(loaded, P, { chunk: Number(A.chunk || 150) });
      } catch (e) {
        console.log(`remote render: failed (${String(e.message || e).split("\n")[0]}); rendering locally instead`);
      }
      for (const c of P.chunks) c.cached = fs.existsSync(c.file);
    }
  }
  const needsFrames = P.chunks.some((c) => !c.cached);
  const releaseSlot = needsFrames && !process.env.PIXEL_RENDER_NO_SLOT ? await acquireRenderSlot(loaded.slug) : () => {};
  // a chunk may have been filled while this run waited for a slot (the remote machine, another run of the same film)
  if (needsFrames && !A["no-cache"] && !A["chunk-list"]) for (const c of P.chunks) if (!c.cached && fs.existsSync(c.file)) c.cached = true;
  const tr0 = performance.now();
  const stats = await renderChunks(loaded.dir, P.chunks, jobs, loaded.timingSel, { split: A.split, fps: film.fps });
  releaseSlot();
  const renderWall = performance.now() - tr0;
  // --chunks-only (the remote render machine): fill the frame cache and stop; the master is encoded where the film lives.
  if (A["chunks-only"]) {
    console.log(`chunks-only: rendered ${stats.frames} frames on ${stats.workers} workers in ${(renderWall / 1000).toFixed(1)} s`);
    console.log(`CHUNKS-ONLY-REPORT ${JSON.stringify({ frames: stats.frames, workers: stats.workers, renderWallS: +(renderWall / 1000).toFixed(2), runtime: runtimeLabel(), platform: `${process.platform}-${process.arch}` })}`);
    return;
  }
  const audioDefault = path.join(loaded.dir, "audio", "mix.wav");
  const audio = preview ? null : A.audio || (fs.existsSync(audioDefault) ? audioDefault : null);
  if (!audio && !A["allow-silent"] && !preview) {
    throw new Error("no audio/mix.wav: every film ships with sound. Run the voiceover, then " +
      "skills/score-and-sfx (sound.mjs, mix.mjs). Engine fixtures can pass --allow-silent.");
  }
  const master = path.join(loaded.dir, "out", "film.mp4");
  const out = path.resolve(A.out || (preview ? draftOut(loaded.dir, "film.draft.mp4") : master));
  if (preview && out === master) throw new Error("a draft-timing preview cannot be written to out/film.mp4 (the master)");
  fs.mkdirSync(path.dirname(out), { recursive: true });
  const encoder = A.encoder || (preview ? "x264-fast" : "x264");
  const metadata = preview ? { comment: `PREVIEW: ${loaded.timingSel.label}; silent, not for upload` } : null;
  // an overlay film's chunks are already at output size (1080x1920): no further upscale
  const encFilm = film.overlay ? { ...film, W: film.outW, H: film.outH, scale: 1 } : film;
  const encMs = await encodeFinal({ film: encFilm, chunks: P.chunks, cacheDir: P.cacheDir, out, encoder, audio, scale: film.overlay ? 1 : scale, metadata });
  const total = performance.now() - t0;
  const report = {
    film: loaded.slug,
    frames: film.frameCount,
    rendered: stats.frames,
    workers: stats.workers,
    renderWallS: +(renderWall / 1000).toFixed(2),
    renderFps: stats.frames ? +(stats.frames / (renderWall / 1000)).toFixed(1) : null,
    perFrameMs: stats.frames ? +(stats.renderMs / stats.frames).toFixed(2) : null,
    runtime: runtimeLabel(),
    encoder,
    encodeS: +(encMs / 1000).toFixed(2),
    encodeFps: +(film.frameCount / (encMs / 1000)).toFixed(1),
    totalS: +(total / 1000).toFixed(2),
    audio: audio ? path.relative(loaded.dir, audio) : null,
    out: path.relative(process.cwd(), out),
  };
  if (preview) Object.assign(report, { preview: true, silent: true, outSize: [film.W * scale, film.H * scale], timing: timingProvenance(loaded.timingSel) });
  if (audio) {
    // Loudness on the encoded file, not the pre-encode mix: AAC can raise the true peak.
    const { measure } = await import("../../../skills/score-and-sfx/scripts/mix.mjs");
    const m = await measure(out);
    report.loudness = { lufs: m.lufs, truePeak: m.truePeak, ok: Math.abs(m.lufs + 14) <= 1 && m.truePeak <= -1 };
    console.log(`audio: ${m.lufs} LUFS, true peak ${m.truePeak} dBTP${report.loudness.ok ? "" : "  ** outside -14 ±1 LUFS / -1 dBTP **"}`);
  }
  const reportFile = preview ? draftOut(loaded.dir, "render-report.json") : path.join(loaded.dir, "out", "render-report.json");
  fs.mkdirSync(path.dirname(reportFile), { recursive: true });
  fs.writeFileSync(reportFile, JSON.stringify(report, null, 2));
  console.log(
    `rendered ${stats.frames} frames on ${stats.workers} workers in ${report.renderWallS}s` +
      (stats.frames ? ` (${report.renderFps} fps, ${report.perFrameMs} ms/frame/worker)` : "") +
      `; encoded ${encoder} in ${report.encodeS}s (${report.encodeFps} fps); total ${report.totalS}s -> ${report.out}`,
  );
}

if (process.argv[1] && (await import("node:fs")).realpathSync(path.resolve(process.argv[1])) === fileURLToPath(import.meta.url)) {
  main().catch((e) => {
    console.error(e.stack || e);
    process.exit(1);
  });
}
