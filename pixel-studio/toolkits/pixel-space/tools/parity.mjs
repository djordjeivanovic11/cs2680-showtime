// Parity check for the render V8 settings (render/fast.mjs): renders the same frames of a film twice, once with default
// V8 settings and once with the render flags, each in a fresh Node process, and compares SHA-256 hashes of the logical frame and of the composited output frame (what the render cache stores).
// Run it after any change to the flags (or a Node upgrade, against a reference from the old Node), on several films. Exit 1 on any mismatch.
//
//   node toolkits/pixel-space/tools/parity.mjs <film-dir> [--n 8] [--frames 0,120,...] [--node <bin>] [--json out.json]
//   node toolkits/pixel-space/tools/parity.mjs <film-dir> --emit host.json [--n 8]  then  --compare a.json b.json  (two machines)
// The reference is always this Node with default settings (run it on Node 20); --node tests another Node (with the
// flags render/fast.mjs gives it) against that reference.

import path from "node:path";
import crypto from "node:crypto";
import fs from "node:fs";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { args } from "../render/load.mjs";
import { flagsFor } from "../render/fast.mjs";

const SELF = fileURLToPath(import.meta.url);

if (process.env.PARITY_CHILD) {
  const { loadFilm } = await import("../render/load.mjs");
  const { makeCompositor } = await import("../render/composite.mjs");
  const { dir, frames } = JSON.parse(process.env.PARITY_CHILD);
  const { film } = await loadFilm(dir);
  const fb = film.newFramebuffer();
  const comp = await makeCompositor(film);
  const out = { node: process.version, flags: process.execArgv.join(" "), frames: {} };
  const t0 = performance.now();
  for (const f of frames) {
    film.renderFrame(fb, f);
    const logical = crypto.createHash("sha256").update(fb.bytes()).digest("hex");
    const composited = comp ? crypto.createHash("sha256").update(comp.frame(f)).digest("hex") : logical;
    out.frames[f] = { logical, composited };
  }
  out.msPerFrame = (performance.now() - t0) / frames.length / (comp ? 2 : 1);
  process.stdout.write(JSON.stringify(out));
  process.exit(0);
}

const A = args();
// Cross-machine mode: --emit writes this machine's hashes (one run with the renderer's own flags,
// i.e. what render.mjs computes here) to JSON; --compare a.json b.json checks two machines frame by frame. Exit 1 on any mismatch.
//   node tools/parity.mjs <film-dir> --emit mac.json [--n 8 | --frames a,b]      (on each machine, same frames)
//   node tools/parity.mjs --compare mac.json vm.json
if (A.compare) {
  const [fa, fb] = [String(A.compare), A._[0]];
  if (!fb) { console.error("usage: parity.mjs --compare a.json b.json"); process.exit(2); }
  const a = JSON.parse(fs.readFileSync(fa, "utf8")), b = JSON.parse(fs.readFileSync(fb, "utf8"));
  let bad = 0, logicalBad = 0, compBad = 0, n = 0;
  for (const f of a.frames) {
    const x = a.hashes[f], y = b.hashes?.[f];
    if (!y) { bad++; console.log(`  f${f}: missing on ${b.machine}`); continue; }
    n++;
    const lo = x.logical === y.logical, co = x.composited === y.composited;
    if (!lo) logicalBad++;
    if (!co) compBad++;
    if (!lo || !co) { bad++; console.log(`  MISMATCH f${f}: logical ${lo ? "=" : "!="}, composited ${co ? "=" : "!="}`); }
  }
  console.log(`${a.film}: ${n} frames, ${a.machine} vs ${b.machine}: ${bad ? `${bad} MISMATCHED (logical ${logicalBad}, composited ${compBad})` : "all bit-identical (logical and composited)"}`);
  process.exit(bad ? 1 : 0);
}
const dir = path.resolve(A._[0] || "");
if (!A._[0]) { console.error("usage: node tools/parity.mjs <film-dir> [--n 8] [--frames a,b,c]"); process.exit(2); }
const { loadFilm } = await import("../render/load.mjs");
const { film } = await loadFilm(dir);
let frames;
if (A.frames) frames = String(A.frames).split(",").map(Number);
else { const n = Number(A.n || 8); frames = Array.from({ length: n }, (_, k) => Math.floor(((k + 0.5) / n) * film.frameCount)); }
const run = (bin, flags, env) => {
  const r = spawnSync(bin, [...flags, SELF], { encoding: "utf8", maxBuffer: 1 << 26, env: { ...process.env, ...env, PARITY_CHILD: JSON.stringify({ dir, frames }) } });
  if (r.status !== 0) throw new Error(`${bin} failed: ${r.stderr}`);
  return JSON.parse(r.stdout);
};
if (A.emit) {
  const r = run(process.execPath, flagsFor(process.execPath), {});
  const ROOT = path.resolve(path.dirname(SELF), "../../..");
  const outJ = { film: path.relative(ROOT, dir), frames, machine: `${process.platform}-${process.arch} (${(await import("node:os")).cpus()[0]?.model?.trim()})`, node: r.node, flags: r.flags, msPerFrame: +r.msPerFrame.toFixed(1), hashes: r.frames };
  fs.writeFileSync(String(A.emit), JSON.stringify(outJ, null, 1));
  console.log(`${outJ.film}: ${frames.length} frames hashed on ${outJ.machine} (${r.node}, ${outJ.msPerFrame} ms/frame) -> ${A.emit}`);
  process.exit(0);
}
if (Number(process.versions.v8.split(".")[0]) >= 12) console.warn(`warning: the reference runs on ${process.version}; run parity on Node 20, the renderer the films were made with`);
const a = run(process.execPath, [], { PIXEL_RENDER_FAST: "0" });
const fastBin = A.node ? path.resolve(A.node) : process.execPath;
const b = run(fastBin, flagsFor(fastBin), {});
let bad = 0;
for (const f of frames) {
  const x = a.frames[f], y = b.frames[f];
  if (x.logical !== y.logical || x.composited !== y.composited) { bad++; console.log(`  MISMATCH f${f}: logical ${x.logical === y.logical ? "=" : "!="}, composited ${x.composited === y.composited ? "=" : "!="}`); }
}
const line = `${path.basename(dir)}: ${frames.length} frames, ${bad ? `${bad} MISMATCHED` : "all bit-identical"} (plain ${a.node} ${a.msPerFrame.toFixed(0)} ms/frame; fast ${b.node} ${b.flags ? "+ flags " : ""}${b.msPerFrame.toFixed(0)} ms/frame)`;
console.log(line);
if (A.json) fs.writeFileSync(A.json, JSON.stringify({ film: dir, frames, plain: a, fast: b, mismatches: bad }, null, 1));
process.exit(bad ? 1 : 0);
