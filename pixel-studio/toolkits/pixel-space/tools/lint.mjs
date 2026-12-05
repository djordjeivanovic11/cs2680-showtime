// Film and engine lint.
//
//   node toolkits/pixel-space/tools/lint.mjs                 # engine + every film
//   node toolkits/pixel-space/tools/lint.mjs films/<channel>/<slug>    # engine + one film
//   node toolkits/pixel-space/tools/lint.mjs films/<channel>/<slug> --timing draft   # cues against estimated timing (WARN)
//
// ERROR: wall-clock or unseeded randomness (Date.now, new Date(), Math.random,
//        performance.now) in toolkits/pixel-space/runtime, toolkits/pixel-space/kit or film code; raw
//        seconds where a cue belongs (at:/from:/to:/until:/span numbers) in
//        scenes; cues that do not resolve; exceptions while rendering;
//        characters missing from a font atlas.
// WARN:  synthetic timing.
// The preview's play clock and the tools' timers are exempt: they choose
// which frame to show or measure speed, they never draw.

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { loadFilm, args } from "../render/load.mjs";
import { timingBanner } from "../render/draft-timing.mjs";
import { missingGlyphs } from "../runtime/text.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const errors = [];
const warns = [];
const rel = (p) => path.relative(ROOT, p);

function walk(dir) {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) return e.name === "out" || e.name === "node_modules" ? [] : walk(p);
    return /\.m?js$/.test(p) ? [p] : [];
  });
}

const BANNED = [
  [/\bDate\.now\s*\(/, "Date.now()"],
  [/\bnew Date\s*\(/, "new Date()"],
  [/\bMath\.random\s*\(/, "Math.random() (use rng(seed) or hash())"],
  [/\bperformance\.now\s*\(/, "performance.now()"],
  [/\b(setTimeout|setInterval|requestAnimationFrame)\s*\(/, "real-time loop"],
];
const RAW_CUE = /\b(at|from|to|until)\s*:\s*-?\d/;
const RAW_SPAN = /\bspan\s*:\s*\[\s*-?\d/;

function scan(file, { cues }) {
  const lines = fs.readFileSync(file, "utf8").split("\n");
  lines.forEach((line, i) => {
    const code = line.replace(/\/\/.*$/, "");
    for (const [re, what] of BANNED) if (re.test(code)) errors.push(`${rel(file)}:${i + 1}: ${what} breaks determinism`);
    // A from/to/at that is geometry (a path fraction, a position), not a time,
    // is marked on its line with the comment "// not-a-time".
    if (cues && !/\/\/.*\bnot-a-time\b/.test(line) && (RAW_CUE.test(code) || RAW_SPAN.test(code))) errors.push(`${rel(file)}:${i + 1}: raw seconds where a cue belongs (use "b12", "w:word", "b12+0.4s")`);
  });
}

for (const f of [...walk(path.join(ROOT, "toolkits/pixel-space/runtime")), ...walk(path.join(ROOT, "toolkits/pixel-space/kit"))]) scan(f, { cues: false });

const A = args();
const target = A._[0];
// Films live at films/<channel>/<slug>/ (and films/tests/<slug>/): every folder
// under films/ that holds a film.js, at any depth.
const findFilms = (dir) => {
  if (!fs.existsSync(dir)) return [];
  if (fs.existsSync(path.join(dir, "film.js"))) return [dir];
  return fs.readdirSync(dir, { withFileTypes: true })
    .filter((e) => e.isDirectory() && e.name !== "out" && e.name !== "node_modules")
    .flatMap((e) => findFilms(path.join(dir, e.name)));
};
const filmDirs = target ? [path.resolve(target)] : findFilms(path.join(ROOT, "films"));

for (const dir of filmDirs) {
  if (!fs.existsSync(path.join(dir, "film.js"))) continue;
  // <film>/tools/ holds Node-side helpers (sound generation, dev harness) that
  // never run inside a frame, so the frame-determinism bans do not apply there.
  const filmTools = path.join(dir, "tools") + path.sep;
  for (const f of walk(dir)) if (!f.startsWith(filmTools)) scan(f, { cues: f.includes(`${path.sep}scenes${path.sep}`) });
  try {
    const { film, slug, timingSel } = await loadFilm(dir, { timing: A.timing });
    if (timingBanner(timingSel)) warns.push(`${slug}: ${timingBanner(timingSel)}`);
    else if (film.timing.synthetic) warns.push(`${slug}: timing.json is synthetic (no real narration yet)`);
    const fb = film.newFramebuffer();
    const step = Math.max(1, Math.round(film.fps / 6));
    for (let f = 0; f < film.frameCount; f += step) film.renderFrame(fb, f);
    for (const tr of film.transitions) for (let t = tr.t0; t < tr.t1; t += 1 / film.fps) film.renderFrame(fb, Math.floor(t * film.fps));
    const miss = missingGlyphs();
    if (miss.length) errors.push(`${slug}: characters missing from font atlases: ${miss.join(" ")}`);
    console.log(`${slug}: ${film.sequences.length} sequences, ${film.transitions.length} transitions, ${film.events.length} events, ${film.frameCount} frames; rendered every ${step}th frame + all transition frames`);
  } catch (e) {
    errors.push(`${rel(dir)}: ${e.message}`);
  }
}

for (const w of warns) console.log(`WARN  ${w}`);
for (const e of errors) console.log(`ERROR ${e}`);
console.log(errors.length ? `lint: ${errors.length} error(s)` : "lint: clean");
process.exit(errors.length ? 1 : 0);
