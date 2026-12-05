#!/usr/bin/env node
// Beat sheet -> audio/timing.json for a short (a beat may carry a `say` line for the light narrator, see runtime/beatsheet.js).
//   node toolkits/pixel-space/tools/beatsheet.mjs films/<channel>/<slug>          # write timing.json + beats.md
//   node toolkits/pixel-space/tools/beatsheet.mjs films/<channel>/<slug> --check  # print the plan only
// Reads <film>/short.js (default export: { bpm, beats: [{ id, plate, meter, ... }] }); see runtime/beatsheet.js.
// Exit 1 on plate problems (over 7 words a line, over 3 lines, bad ids).

import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { planShort, timingFromPlan } from "../runtime/beatsheet.js";

const dir = process.argv[2] && path.resolve(process.argv[2]);
if (!dir) {
  console.error("usage: node toolkits/pixel-space/tools/beatsheet.mjs <film-dir> [--check]");
  process.exit(2);
}
const file = path.join(dir, "short.js");
if (!fs.existsSync(file)) throw new Error(`no short.js in ${dir}`);
const short = (await import(pathToFileURL(file).href + `?v=${fs.statSync(file).mtimeMs}`)).default;
const plan = planShort(short);

const rows = plan.beats.map((b) =>
  `| ${b.id} | ${b.start.toFixed(2)} | ${b.dur.toFixed(2)} (${b.musicBeats}) | ${(b.plate || []).join(" / ").replace(/\|/g, "\\|")} | ${b.meter ?? ""} | ${b.scene ?? ""} |`);
const md = [
  `# Beat sheet: ${short.title || path.basename(dir)}`,
  "",
  `${plan.beats.length} beats · ${plan.duration.toFixed(2)} s · ${plan.bpm} BPM (${plan.beatSec.toFixed(3)} s a beat)`,
  "",
  "| beat | start s | length s (music beats) | plate | meter | scene |",
  "|---|---|---|---|---|---|",
  ...rows,
  "",
  plan.problems.length ? "## Problems\n\n" + plan.problems.map((p) => `- ${p}`).join("\n") : "No plate problems.",
  "",
].join("\n");

console.log(md);
if (!process.argv.includes("--check")) {
  fs.mkdirSync(path.join(dir, "audio"), { recursive: true });
  fs.writeFileSync(path.join(dir, "audio", "timing.json"), JSON.stringify(timingFromPlan(plan, { title: short.title }), null, 1) + "\n");
  fs.writeFileSync(path.join(dir, "beats.md"), md);
  console.log(`wrote ${path.relative(process.cwd(), path.join(dir, "audio", "timing.json"))} and beats.md`);
}
if (plan.problems.length) process.exit(1);
