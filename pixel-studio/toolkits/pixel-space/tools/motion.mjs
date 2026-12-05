// Motion check: find stretches where the picture stops changing.
//
//   node toolkits/pixel-space/tools/motion.mjs <film-dir> [--from b30] [--to b54] [--step 0.25] [--still 3] [--min 0.004] [--timing draft|<file>]
//
// Samples a frame every `step` seconds over [from, to) (cues or seconds) and
// measures the share of logical pixels that changed since the previous
// sample. A run of samples below `min` (0.4% of the frame by default) that
// lasts longer than `still` seconds is reported as STILL. The house
// quality bar asks for a picture change every 2-4 s in the hook and 3-6 s after;
// this makes that checkable. Cursor blinks and 1-px life count as change, so
// treat a pass as necessary, not sufficient: read the contact sheet too.
//
// Exit 1 when any STILL run is found (--warn to always exit 0).

import { loadFilm, args } from "../render/load.mjs";
import { timingBanner } from "../render/draft-timing.mjs";
import { Framebuffer } from "../runtime/framebuffer.js";
import "../kit/fonts/index.js";

const A = args();
const dir = A._[0];
if (!dir) {
  console.error("usage: motion.mjs <film-dir> [--from cue] [--to cue] [--step s] [--still s] [--min share]");
  process.exit(2);
}
const { film, slug, timingSel } = await loadFilm(dir, { timing: A.timing });
if (timingBanner(timingSel)) console.log(timingBanner(timingSel));
const res = (c, dflt) => (c == null ? dflt : isNaN(Number(c)) ? film.timing.resolve(c) : Number(c));
const t0 = res(A.from, 0);
const t1 = Math.min(film.duration, res(A.to, film.duration));
const step = Number(A.step || 0.25);
const still = Number(A.still || 3);
const min = Number(A.min || 0.004);

const a = new Framebuffer(film.W, film.H);
const b = new Framebuffer(film.W, film.H);
let prev = null;
const samples = [];
for (let t = t0; t < t1; t += step) {
  const cur = prev === a ? b : a;
  film.renderFrame(cur, Math.round(t * film.fps));
  if (prev) {
    let diff = 0;
    const p = prev.data;
    const c = cur.data;
    for (let i = 0; i < c.length; i++) if (p[i] !== c[i]) diff++;
    samples.push({ t, share: diff / c.length });
  }
  prev = cur;
}

const beatOf = (t) => {
  let best = null;
  for (const [id, bt] of Object.entries(film.timing.beats)) if (bt <= t + 1e-9 && (!best || bt >= best[1])) best = [id, bt];
  return best ? best[0] : "";
};
const fmt = (t) => `${Math.floor(t / 60)}:${(t % 60).toFixed(1).padStart(4, "0")}`;
const runs = [];
let run = null;
for (const s of samples) {
  if (s.share < min) {
    if (!run) run = { from: s.t - step, to: s.t };
    else run.to = s.t;
  } else if (run) {
    runs.push(run);
    run = null;
  }
}
if (run) runs.push(run);
const bad = runs.filter((r) => r.to - r.from > still);
const avg = samples.reduce((n, s) => n + s.share, 0) / Math.max(1, samples.length);
console.log(`${slug}: ${fmt(t0)}-${fmt(t1)}, ${samples.length} samples every ${step}s, mean change ${(avg * 100).toFixed(2)}% per step`);
for (const r of bad) console.log(`STILL ${fmt(r.from)}-${fmt(r.to)} (${(r.to - r.from).toFixed(1)} s) from ${beatOf(r.from)} to ${beatOf(r.to)}`);
console.log(bad.length ? `motion: ${bad.length} still run(s) longer than ${still}s` : "motion: clean");
process.exit(bad.length && !A.warn ? 1 : 0);
