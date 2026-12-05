// The picture's clock for v3. The scenes were choreographed in v2 on a fixed 60 s clock (19 beats, 100 music
// beats at 100 BPM). v3 is fully narrated: Annika's measured lines lengthen some beats. Rather than re-key every
// camera move, each beat's picture is stretched to the beat's new length (piecewise linear, beat by beat), so a shot that
// was at 40% of its beat stays at 40%. A pin keeps the head of a beat at real speed (b11: the 270 landing and the hop), and
// only the rest stretches. short.js maps its effects and meter through toNew; scenes/common.js reads time through toOrig,
// building the same warp from the scene's own cues (ctx.cue, i.e. audio/timing.json), so the picture never imports short.js
// and a sound edit in short.js does not invalidate the render cache.

/** v2's beat lengths in music beats (0.6 s each), b1..b19. */
export const V2_BEATS = [3, 4, 5, 4, 5, 4, 5, 4, 4, 4, 7, 6, 6, 7, 6, 7, 6, 7, 6];
const SEC = 0.6;
/** Beats whose head plays at real speed (seconds): b11, the 270 landing, the hop and its "Whaaaat?". */
export const PINS = { b11: 2.7 };

/** plan: planShort() output (beats with start/end). pins: { b11: 2.0 } = the first 2.0 s of b11 play at real speed. */
export function makeWarp(plan, pins = PINS) {
  const o0 = [];
  let t = 0;
  for (const n of V2_BEATS) { o0.push(t); t += n * SEC; }
  const origEnd = t;
  const segs = plan.beats.map((b, i) => {
    const os = o0[i], ol = V2_BEATS[i] * SEC, ns = b.start, nl = b.dur;
    const p = Math.min(pins[b.id] ?? 0, ol, nl);
    return { id: b.id, os, ol, ns, nl, p };
  });
  const last = segs[segs.length - 1];
  const fwd = (s, x) => (x <= s.p ? x : s.p + (x - s.p) * (s.nl - s.p) / Math.max(1e-9, s.ol - s.p));
  const inv = (s, y) => (y <= s.p ? y : s.p + (y - s.p) * (s.ol - s.p) / Math.max(1e-9, s.nl - s.p));
  return {
    origEnd,
    duration: plan.duration,
    stretch: Object.fromEntries(segs.map((s) => [s.id, Math.round((s.nl / s.ol) * 100) / 100])),
    /** v2 seconds -> v3 seconds */
    toNew(x) {
      if (x >= origEnd) return last.ns + last.nl + (x - origEnd);
      const s = segs.findLast((q) => q.os <= x) || segs[0];
      return s.ns + fwd(s, x - s.os);
    },
    /** v3 seconds -> v2 seconds (what the scenes were written in) */
    toOrig(y) {
      if (y >= last.ns + last.nl) return origEnd + (y - last.ns - last.nl);
      const s = segs.findLast((q) => q.ns <= y) || segs[0];
      return s.os + inv(s, y - s.ns);
    },
  };
}

/** The same warp from a scene's ctx (ctx.cue("bN") = the beat's start in the film, from audio/timing.json). Memoised. */
let memo = null;
export function warpFromCtx(ctx) {
  const starts = V2_BEATS.map((_, i) => ctx.cue(`b${i + 1}`));
  const key = starts.join(",");
  if (memo?.key === key) return memo.warp;
  const beats = starts.map((s, i) => ({ id: `b${i + 1}`, start: s, dur: i + 1 < starts.length ? starts[i + 1] - s : V2_BEATS[i] * SEC }));
  const last = beats[beats.length - 1];
  memo = { key, warp: makeWarp({ beats, duration: last.start + last.dur }) };
  return memo.warp;
}
