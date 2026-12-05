// Camera: where the view looks (x, y = world point at the screen centre) and
// how close (zoom). The home framing is { x: W/2, y: H/2, zoom: 1 }, where
// world coordinates equal screen coordinates, so layers are authored in
// screen space for the home shot and the world extends beyond it.
//
// spec: [keys] or { keys, shake, drift, follow }
//   keys   [{ at, x, y, zoom, ease }]  (ease shapes the move arriving at the key)
//   shake  [{ at, dur, amp, freq }]    decaying, seeded, whole-pixel
//   drift  { amp, period }             slow breathing so no hold is fully static
//   follow [{ from, to, target: (t) => ({ x, y }), blend }]
// Zoom should rest on integers; positions snap to whole pixels in the renderer.

import { compileKeys, evalKeys, progress } from "./tween.js";
import { noise1 } from "./rng.js";

export function compileCamera(spec, { resolve, dur, home, span }) {
  const s = Array.isArray(spec) ? { keys: spec } : spec || {};
  const user = (s.keys || []).map(({ at, ...k }) => ({ t: resolve(at, span), ...k })).sort((a, b) => a.t - b.t);
  if (!user.length) user.push({ t: span ? span[0] : 0 });
  // The first key holds before itself; fields it omits come from the home framing.
  user[0] = { x: home.x, y: home.y, zoom: 1, ...user[0] };
  const keys = compileKeys(user);
  const shakes = (s.shake || []).map((k) => ({
    t: resolve(k.at, span),
    dur: dur(k.dur ?? 0.5),
    amp: k.amp ?? 2,
    freq: k.freq ?? 18,
    seed: k.seed ?? 1,
  }));
  const follows = (s.follow || []).map((f) => ({
    from: resolve(f.from, span),
    to: resolve(f.to, span),
    target: f.target,
    blend: dur(f.blend ?? 0.6),
  }));
  const drift = s.drift || null;

  return function camera(t) {
    const v = evalKeys(keys, t);
    let { x, y } = v;
    const zoom = v.zoom ?? 1;
    for (const f of follows) {
      if (t < f.from - f.blend || t > f.to + f.blend) continue;
      const w = Math.min(progress(t, f.from - f.blend, f.from, "inOutSine"), 1 - progress(t, f.to, f.to + f.blend, "inOutSine"));
      const p = f.target(t);
      x += (p.x - x) * w;
      y += (p.y - y) * w;
    }
    let sx = 0;
    let sy = 0;
    if (drift) {
      const period = drift.period ?? 9;
      sx += Math.sin((t / period) * Math.PI * 2) * (drift.amp ?? 1);
      sy += Math.sin((t / period) * Math.PI * 2 * 0.7 + 1.3) * (drift.amp ?? 1) * 0.5;
    }
    for (const k of shakes) {
      if (t < k.t || t > k.t + k.dur) continue;
      const decay = 1 - (t - k.t) / k.dur;
      sx += noise1(k.seed, (t - k.t) * k.freq) * k.amp * decay;
      sy += noise1(k.seed + 7, (t - k.t) * k.freq) * k.amp * decay;
    }
    return { x, y, zoom, shakeX: Math.round(sx), shakeY: Math.round(sy) };
  };
}
