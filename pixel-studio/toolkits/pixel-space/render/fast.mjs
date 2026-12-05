// The render process's V8 settings. They change how V8 compiles and collects garbage, never what a frame computes, so
// the pixels stay bit-identical to the plain renderer (proved film by film in ../REPORT.md; re-check after any change
// with tools/parity.mjs). The kit and runtime are unchanged, so existing render caches stay valid.
//
//   GC:  a fixed 32 MB young generation. The SDF maps allocate about 1 GB of short-lived numbers per frame; V8's default
//        1-2 MB semi-space ran a scavenge every 2 ms (12-20% of a frame, plus the GC helper threads).
//   JIT: larger TurboFan inlining budgets, so the SDF helpers (sdRoundCone, sdEllipsoid, smin, ...) are inlined into the
//        asset maps instead of being called with boxed arguments.
// Set in this process before any worker starts, they reach every worker isolate. PIXEL_RENDER_FAST=0 renders exactly as
// before (default V8 settings).
//
// Node version and pixels. Node 22+ (V8 12+) computes Math.pow and ** with fractional exponents through std::pow, which
// differs from Node 20's fdlibm pow in the last bit for about 7% of inputs (measured 2026-11-13); render3d uses pow for rim
// light and specular, so frames would change. On a V8 that has --use-std-math-pow we always turn it off (a pixel rule, so
// even with PIXEL_RENDER_FAST=0); then all 25 Math functions matched Node 20 bit for bit on 3M inputs each.
// PIXEL_RENDER_NODE=<node binary> (opt-in, e.g. Node 24, about 1.2x faster again) re-runs the render under that Node with
// these flags; only use a binary that tools/parity.mjs --node <bin> has passed on several films.

import os from "node:os";
import path from "node:path";
import v8 from "node:v8";
import { spawn, spawnSync } from "node:child_process";

export const V8_FLAGS = [
  "--min-semi-space-size=32",
  "--max-semi-space-size=32",
  "--max-inlined-bytecode-size=920",
  "--max-inlined-bytecode-size-cumulative=4000",
  "--max-inlined-bytecode-size-absolute=12000",
];
/** Pixel-parity flags a given V8 needs to compute like Node 20 (empty on Node 20). */
export const PARITY_FLAG = "--no-use-std-math-pow";

export const fastOn = () => process.env.PIXEL_RENDER_FAST !== "0";

function v8HasStdPow(bin = process.execPath) {
  if (bin === process.execPath) return Number(process.versions.v8.split(".")[0]) >= 12;
  const r = spawnSync(bin, ["--v8-options"], { encoding: "utf8", maxBuffer: 1 << 24 });
  return /--use-std-math-pow/.test(r.stdout || "");
}
/** Flags for running a render under `bin`: parity first (always), then speed (unless PIXEL_RENDER_FAST=0). */
export function flagsFor(bin = process.execPath) {
  return [...(v8HasStdPow(bin) ? [PARITY_FLAG] : []), ...(fastOn() ? V8_FLAGS : [])];
}

/** Apply the flags in this process (call before creating render workers). Returns the flags applied. */
export function applyRenderFlags() {
  const want = flagsFor();
  const have = new Set([...process.execArgv, ...(process.env.NODE_OPTIONS || "").split(/\s+/)]);
  for (const f of want) if (!have.has(f)) v8.setFlagsFromString(f);
  return want;
}

/**
 * Opt-in other Node (PIXEL_RENDER_NODE): call first in a render entry script. Re-runs the script under that Node with
 * flagsFor(it) and exits with its status; returns normally when there is nothing to do.
 */
export async function maybeReexec(scriptFile) {
  const bin = process.env.PIXEL_RENDER_NODE;
  if (!bin || process.env.PIXEL_RENDER_CHILD === "1" || path.resolve(bin) === path.resolve(process.execPath)) return;
  const child = spawn(bin, [...flagsFor(bin), scriptFile, ...process.argv.slice(2)], { stdio: "inherit", env: { ...process.env, PIXEL_RENDER_CHILD: "1" } });
  for (const sig of ["SIGINT", "SIGTERM", "SIGHUP"]) process.on(sig, () => child.kill(sig));
  const code = await new Promise((resolve) => {
    child.on("error", (e) => { console.error(`PIXEL_RENDER_NODE=${bin} failed to start: ${e.message}`); resolve(1); });
    child.on("exit", (c, s) => resolve(c ?? 128 + (os.constants.signals[s] || 1)));
  });
  process.exit(code);
}

/** One line for logs and render-report.json. */
export function runtimeLabel() {
  const fl = flagsFor();
  return `node ${process.version}${fl.length ? ` + ${fl.includes(PARITY_FLAG) ? "pow parity" : ""}${fl.includes(PARITY_FLAG) && fastOn() ? " + " : ""}${fastOn() ? "render V8 flags" : ""}` : " (default V8 settings)"}`;
}
