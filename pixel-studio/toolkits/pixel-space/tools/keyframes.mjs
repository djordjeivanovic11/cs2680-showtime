// Keyframe dumps and contact sheets: the "look at it" half of every visual loop.
//
//   node toolkits/pixel-space/tools/keyframes.mjs <film-dir>                 # one frame per beat + mid-transitions
//   node toolkits/pixel-space/tools/keyframes.mjs <film-dir> --every 10      # one frame every 10 s (QA contact sheet)
//   node toolkits/pixel-space/tools/keyframes.mjs <film-dir> --at 2.5,7.6    # specific times (s)
//   node toolkits/pixel-space/tools/keyframes.mjs <film-dir> --frames 0,75   # specific frames
//   options: --scale 2 (PNG upscale), --cols 4, --out <dir> (default <film>/out/keyframes)
//            --timing draft|<file>  estimated timing preview (default out dir <film>/out/draft/keyframes)
//
// Writes one PNG per frame and contact-sheet.png with a label under each
// frame (time, frame, beat, sequence), drawn in the house pixel font.

import path from "node:path";
import { loadFilm, args } from "../render/load.mjs";
import { timingBanner, draftOut } from "../render/draft-timing.mjs";
import { writePNG } from "../render/png.mjs";
import { Framebuffer } from "../runtime/framebuffer.js";
import { Surface } from "../runtime/surface.js";
import { definePalette } from "../runtime/palette.js";
import "../kit/fonts/index.js";

const A = args();
const dir = A._[0];
if (!dir) {
  console.error("usage: node toolkits/pixel-space/tools/keyframes.mjs <film-dir> [--every s | --at t,t | --frames f,f] [--scale 2] [--cols 4]");
  process.exit(2);
}
const { film, slug, timingSel } = await loadFilm(dir, { timing: A.timing });
const banner = timingBanner(timingSel);
if (banner) console.log(banner);
const { fps } = film;
const outDir = path.resolve(A.out || (banner ? draftOut(dir, "keyframes") : path.join(dir, "out", "keyframes")));
const scale = Number(A.scale || 2);

// Choose frames.
let picks = [];
const beatAt = (f) => {
  const t = f / fps;
  let best = null;
  for (const [id, bt] of Object.entries(film.timing.beats)) if (bt <= t + 1e-9 && (!best || bt >= best[1])) best = [id, bt];
  return best ? best[0] : "";
};
if (A.frames) picks = String(A.frames).split(",").map(Number);
else if (A.at) picks = String(A.at).split(",").map((s) => Math.min(film.frameCount - 1, Math.round(Number(s) * fps)));
else if (A.every) {
  for (let t = 0; t < film.duration; t += Number(A.every)) picks.push(Math.round(t * fps));
} else {
  // A frame shortly after each beat (the change has started), plus the
  // middle of every transition, plus the last frame.
  for (const bt of Object.values(film.timing.beats)) picks.push(Math.min(film.frameCount - 1, Math.round((bt + 0.5) * fps)));
  for (const tr of film.transitions) {
    picks.push(Math.round(((tr.t0 * 3 + tr.t1) / 4) * fps));
    picks.push(Math.round(((tr.t0 + tr.t1) / 2) * fps));
  }
  picks.push(film.frameCount - 1);
}
picks = [...new Set(picks.filter((f) => f >= 0 && f < film.frameCount))].sort((a, b) => a - b);

const fb = new Framebuffer(film.W, film.H);
const shots = [];
for (const f of picks) {
  film.renderFrame(fb, f);
  const name = `f${String(f).padStart(5, "0")}.png`;
  writePNG(path.join(outDir, name), film.W, film.H, fb.bytes(), scale);
  const copy = new Framebuffer(film.W, film.H);
  copy.copyFrom(fb);
  shots.push({ f, fb: copy, label: `${banner ? "DRAFT " : ""}${(f / fps).toFixed(2)}s  f${f}  ${beatAt(f)}  ${film.sequencesAt(f).join(" > ")}` });
}

// Contact sheet at logical resolution with a 14 px label strip per cell.
const cols = Math.min(Number(A.cols || 3), shots.length);
const rowsN = Math.ceil(shots.length / cols);
const gap = 4;
const cellH = film.H + 14;
const sheet = new Framebuffer(cols * (film.W + gap) + gap, rowsN * (cellH + gap) + gap);
const pal = definePalette({ K: "#0d0b1a", w: "#b9bccb" }, "sheet");
const sg = new Surface(sheet, pal);
sg.rect(0, 0, sheet.w, sheet.h, "K");
shots.forEach((s, i) => {
  const x = gap + (i % cols) * (film.W + gap);
  const y = gap + Math.floor(i / cols) * (cellH + gap);
  sheet.blit(s.fb, x, y);
  sg.text(s.label, x + 2, y + film.H + 2, { font: "pixelify", color: "w" });
});
const sheetFile = path.join(path.dirname(outDir), A.every ? "contact-sheet.png" : "keyframes-sheet.png");
writePNG(sheetFile, sheet.w, sheet.h, sheet.bytes(), Number(A["sheet-scale"] || 1));
console.log(`${slug}: ${shots.length} frames -> ${path.relative(process.cwd(), outDir)}/, sheet -> ${path.relative(process.cwd(), sheetFile)}`);
