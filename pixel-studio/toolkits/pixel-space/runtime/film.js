// A film: ordered sequences tiling the narration timeline, joined by
// transitions. compileFilm() resolves every cue against timing.json and
// returns a pure renderer: renderFrame(fb, f) depends on f and nothing else.
//
// film({ title, size: [480, 270], scale: 8, fps: 30, palette, sequences: [...],
//        tail: "1.5s" })   // hold after the last word
//
// Sizes (logical canvas x integer scale -> output), see SIZES:
//   480x270 x8 and 640x360 x6 -> 3840x2160 (16:9 films, the default)
//   270x480 x4, 360x640 x3    -> 1080x1920 (9:16 Shorts, re-composed natively;
//                                YouTube takes Shorts at up to 1080p; 360x640 is the lit-pixel short)
//
// A sequence's `enter` describes the transition from the previous one:
//   { kind, dur: "1.2s", ease: "inOutCubic", align: "start" | "center" | "end", ...kind options }
// The window opens at the sequence start ("start"), straddles it ("center") or
// closes on it ("end"); both sequences render during the window.

import { createTiming } from "./timing.js";
import { compileSequence, createScratch } from "./scene.js";
import { Framebuffer } from "./framebuffer.js";
import { TRANSITIONS } from "./transitions.js";
import { ease as easeOf, clamp01 } from "./ease.js";

export const SIZES = {
  "480x270": { w: 480, h: 270, scale: 8 },
  "640x360": { w: 640, h: 360, scale: 6 },
  // Vertical Shorts: 1080x1920 output.
  "270x480": { w: 270, h: 480, scale: 4, out: [1080, 1920] },
  // Lit-pixel shorts: the finer vertical grid.
  "360x640": { w: 360, h: 640, scale: 3, out: [1080, 1920] },
};

export function film(def) {
  return { kind: "film", fps: 30, size: [480, 270], ...def };
}

export function compileFilm(def, timingJson, opts = {}) {
  const fps = def.fps || 30;
  const [W, H] = def.size || [480, 270];
  const known = SIZES[`${W}x${H}`];
  const scale = def.scale || (known ? known.scale : 3840 / W);
  const [outW, outH] = known?.out || [3840, 2160];
  // def.overlay (kit/shortbrand.js): a pass at OUTPUT resolution composited after the integer upscale
  // (crisp vector words, the live number, the mark). The renderer then writes output-size frames.
  if (W * scale !== outW || H * scale !== outH) throw new Error(`film: ${W}x${H} x${scale} does not upscale exactly to ${outW}x${outH}`);
  if (!def.palette) throw new Error("film: palette is required");
  const timing = createTiming(timingJson, { fps });
  const tail = def.tail != null ? timing.dur(def.tail) : 0;
  const duration = Math.max(timing.duration + tail, 0.1);
  const frameCount = Math.round(duration * fps);
  const scratch = createScratch();

  // Resolve spans: each sequence ends where the next begins.
  const starts = def.sequences.map((s) => timing.resolve(s.span[0]));
  starts[0] = Math.min(starts[0], 0);
  const sequences = def.sequences.map((s, i) => {
    const start = starts[i];
    const end = s.span[1] != null ? timing.resolve(s.span[1], [start, Infinity]) : i + 1 < starts.length ? starts[i + 1] : duration;
    if (i + 1 < starts.length && Math.abs(end - starts[i + 1]) > 1e-6) {
      throw new Error(`film: ${s.id} ends at ${end.toFixed(3)}s but ${def.sequences[i + 1].id} starts at ${starts[i + 1].toFixed(3)}s (sequences must tile the timeline)`);
    }
    if (end <= start) throw new Error(`film: ${s.id} has an empty span (${start.toFixed(3)}-${end.toFixed(3)}s)`);
    return compileSequence(s, { timing, W, H, palette: def.palette, start, end: i === def.sequences.length - 1 ? Math.max(end, duration) : end, scratch });
  });

  // Transitions at each boundary.
  const transitions = [];
  for (let i = 1; i < sequences.length; i++) {
    const e = def.sequences[i].enter;
    if (!e || e.kind === "cut") continue;
    const fn = TRANSITIONS[e.kind];
    if (!fn) throw new Error(`${sequences[i].id}: unknown transition "${e.kind}"`);
    const dur = timing.dur(e.dur ?? 1);
    const b = sequences[i].start;
    const t0 = e.align === "center" ? b - dur / 2 : e.align === "end" ? b - dur : b;
    const tr = { i, kind: e.kind, fn, t0, t1: t0 + dur, ease: easeOf(e.ease), opts: { ...e } };
    if ((e.kind === "dive" || e.kind === "surface") && e.from && !Array.isArray(e.from)) {
      // World rect on a layer depth -> screen rect, from the camera at t0.
      const host = e.kind === "dive" ? sequences[i - 1] : sequences[i];
      const when = e.kind === "dive" ? t0 : t0 + dur;
      tr.opts.from = host.screenRect(e.from.rect, when, e.from.depth ?? 1);
    }
    transitions.push(tr);
  }

  const bufA = new Framebuffer(W, H);
  const bufB = new Framebuffer(W, H);

  function seqIndexAt(t) {
    let i = 0;
    while (i + 1 < sequences.length && t >= sequences[i + 1].start) i++;
    return i;
  }

  /** Render frame f (0-based) into fb (W x H). Pure in f. */
  function renderFrame(fb, f) {
    const t = f / fps;
    const tr = transitions.find((x) => t >= x.t0 && t < x.t1);
    if (tr) {
      sequences[tr.i - 1].render(bufA, t);
      sequences[tr.i].render(bufB, t);
      tr.fn(fb, bufA, bufB, tr.ease(clamp01((t - tr.t0) / (tr.t1 - tr.t0))), tr.opts);
    } else sequences[seqIndexAt(t)].render(fb, t);
    // def.post(fb, t, f): a pure per-frame pass on the logical picture (the house grade, kit/grade.js)
    if (def.post) def.post(fb, t, f);
  }

  /** Which sequences contribute to frame f (for cache keys and reports). */
  function sequencesAt(f) {
    const t = f / fps;
    const tr = transitions.find((x) => t >= x.t0 && t < x.t1);
    return tr ? [sequences[tr.i - 1].id, sequences[tr.i].id] : [sequences[seqIndexAt(t)].id];
  }

  const events = sequences.flatMap((s) => s.events).sort((a, b) => a.t - b.t);

  return {
    title: def.title || "untitled",
    W,
    H,
    scale,
    outW,
    outH,
    fps,
    duration,
    frameCount,
    timing,
    sequences,
    transitions,
    events,
    renderFrame,
    overlay: def.overlay || null,
    sequencesAt,
    newFramebuffer: () => new Framebuffer(W, H),
  };
}
