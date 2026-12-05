// Determinism and preview parity: frame(t) must give identical pixels every
// time, in any order, in any worker, and in the browser preview.
//
//   node toolkits/pixel-space/tools/determinism.mjs <film-dir> [--n 5] [--seed 1234] [--no-browser] [--timing draft|<file>]
// With --timing, all three runs use that timing (the browser gets it as a
// file: a draft estimate is written to <film>/out/draft/timing.json) and the
// report goes to <film>/out/draft/determinism.md.
//
// Hashes (SHA-256 of the logical RGBA frame) for N seeded-random frames:
//   A  Node main thread, frames in order
//   B  a fresh Node worker thread, frames in reverse order
//   C  headless Chromium running the preview page (toolkits/pixel-space/preview)
// Writes <film>/out/determinism.md. Exit 1 on any mismatch.

import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { Worker, isMainThread, workerData, parentPort } from "node:worker_threads";
import { fileURLToPath } from "node:url";
import { loadFilm, args } from "../render/load.mjs";
import { timingBanner, writeDraftTiming, draftOut } from "../render/draft-timing.mjs";
import { rng } from "../runtime/rng.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const hashOf = (fb) => crypto.createHash("sha256").update(fb.bytes()).digest("hex");

async function hashFrames(dir, frames, timingSel) {
  const { film } = await loadFilm(dir, { timingSel });
  const fb = film.newFramebuffer();
  const out = {};
  for (const f of frames) {
    film.renderFrame(fb, f);
    out[f] = hashOf(fb);
  }
  return out;
}

if (!isMainThread) {
  const { dir, frames, timingSel } = workerData;
  parentPort.postMessage(await hashFrames(dir, frames, timingSel));
} else {
  const A = args();
  const dir = A._[0];
  if (!dir) {
    console.error("usage: node toolkits/pixel-space/tools/determinism.mjs <film-dir> [--n 5] [--seed 1234] [--no-browser]");
    process.exit(2);
  }
  const { film, slug, dir: abs, timingSel } = await loadFilm(dir, { timing: A.timing });
  const banner = timingBanner(timingSel);
  if (banner) console.log(banner);
  const r = rng(Number(A.seed || 1234));
  const frames = new Set();
  while (frames.size < Number(A.n || 5)) frames.add(Math.floor(r() * film.frameCount));
  const list = [...frames].sort((a, b) => a - b);

  const hA = await hashFrames(abs, list, timingSel);
  const hB = await new Promise((resolve, reject) => {
    const w = new Worker(fileURLToPath(import.meta.url), { workerData: { dir: abs, frames: [...list].reverse(), timingSel } });
    w.on("message", resolve);
    w.on("error", reject);
  });

  let hC = null;
  let browser = "skipped";
  if (!A["no-browser"]) {
    const { chromium } = await import("playwright");
    const { startServer } = await import("../preview/serve.mjs");
    const srv = await startServer({ port: 0, quiet: true });
    const b = await chromium.launch();
    try {
      const page = await b.newPage();
      const errors = [];
      page.on("pageerror", (e) => errors.push(String(e)));
      let timingQ = "";
      if (!timingSel.production) {
        const tf = timingSel.file || writeDraftTiming(abs, timingSel.json);
        timingQ = `&timing=${encodeURIComponent(path.relative(ROOT, tf))}`;
      }
      await page.goto(`${srv.url}/toolkits/pixel-space/preview/?film=${path.relative(ROOT, abs)}${timingQ}`);
      await page.waitForFunction(() => document.body.dataset.ready, null, { timeout: 30000 });
      if (errors.length) throw new Error(errors.join("\n"));
      hC = {};
      for (const f of list) hC[f] = await page.evaluate((fr) => window.__pf.hashFrame(fr), f);
      browser = `Chromium ${b.version()}`;
    } finally {
      await b.close();
      await srv.close();
    }
  }

  let ok = true;
  const rows = list.map((f) => {
    const same = hA[f] === hB[f] && (!hC || hA[f] === hC[f]);
    ok &&= same;
    const t = (f / film.fps).toFixed(3);
    return `| ${f} | ${t} | ${film.sequencesAt(f).join(" > ")} | \`${hA[f].slice(0, 16)}\` | \`${hB[f].slice(0, 16)}\` | ${hC ? `\`${hC[f].slice(0, 16)}\`` : "-"} | ${same ? "match" : "**MISMATCH**"} |`;
  });
  const md = [
    `# Determinism: ${slug}`,
    "",
    `Frames chosen by seeded RNG (seed ${A.seed || 1234}) from ${film.frameCount}. SHA-256 of the ${film.W}x${film.H} RGBA frame (first 16 hex shown).`,
    `A = Node main thread (in order) · B = fresh worker thread (reverse order) · C = ${browser} via toolkits/pixel-space/preview.`,
    ...(banner ? ["", banner] : []),
    "",
    "| frame | t (s) | sequences | A | B | C | result |",
    "|---|---|---|---|---|---|---|",
    ...rows,
    "",
    ok ? (hC ? "**PASS**: identical pixels in every run and in the browser preview." : "**PASS**: identical pixels in Node main and worker threads. Browser parity **UNTESTED** (--no-browser).") : "**FAIL**: frames differ.",
    "",
  ].join("\n");
  const mdFile = banner ? draftOut(abs, "determinism.md") : path.join(abs, "out", "determinism.md");
  fs.mkdirSync(path.dirname(mdFile), { recursive: true });
  fs.writeFileSync(mdFile, md);
  console.log(md);
  process.exit(ok ? 0 : 1);
}
