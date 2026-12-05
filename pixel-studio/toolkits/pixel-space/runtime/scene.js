// Sequences: one location with continuous camera work over a span of beats.
//
// sequence({
//   id, span: ["b3", "b9"],            // end defaults to the next sequence's start
//   palette, background: "K",
//   camera: [...keys] | { keys, shake, drift, follow },
//   layers: [layer(...), parallax(...), actor(...)],   // back to front unless z
//   events: [{ at, sfx, note, card: (g, k, ctx) => {}, until }],
//   enter: { kind: "dive" | "dissolve" | "iris" | "whip" | "cut", dur, ... },
// })
//
// layer(id, draw, opts)          draw(g, t, ctx); opts { depth, zoomDepth, z, from, to, screen }
// parallax(id, depth, draw, o)   layer with a parallax depth (0 = fixed sky, 1 = street, >1 foreground)
// actor(id, { keys, draw, ... }) a persistent object: keys [{ at, x, y, look, ...params }],
//                                draw(g, s, t, ctx) with g translated to (s.x, s.y).
//                                Numbers tween; a new `look` dither-crossfades over
//                                `xfade` s; enter/exit { kind, dur } at from/to.
//
// ctx: { t, start, end, local, cue(name), progress(a, b, ease), between(a, b),
//        cam, palette, W, H, seq }

import { Surface } from "./surface.js";
import { Framebuffer, blitScaled } from "./framebuffer.js";
import { compileCamera } from "./camera.js";
import { compileKeys, evalKeys, progress as prog } from "./tween.js";
import { ease as easeOf, clamp01 } from "./ease.js";

export function sequence(def) {
  if (!def.id) throw new Error("sequence: id is required");
  if (!def.span || !def.span[0]) throw new Error(`sequence ${def.id}: span [startCue, endCue?] is required`);
  return { kind: "sequence", layers: [], events: [], ...def };
}

export function layer(id, draw, opts = {}) {
  return { kind: "layer", id, draw, depth: 1, ...opts };
}

export function parallax(id, depth, draw, opts = {}) {
  return { kind: "layer", id, draw, depth, ...opts };
}

export function actor(id, opts) {
  if (!opts.keys || !opts.keys.length) throw new Error(`actor ${id}: keys are required`);
  return { kind: "actor", id, depth: 1, xfade: 0.3, ...opts };
}

const ENTER_OFFSETS = {
  none: () => [0, 0],
  dither: () => [0, 0],
  rise: (u) => [0, Math.round((1 - u) * 8)],
  drop: (u) => [0, Math.round((1 - easeOf("outBack")(u)) * -14)],
  "slide-left": (u) => [Math.round((1 - u) * 16), 0],
  "slide-right": (u) => [Math.round((1 - u) * -16), 0],
};

/** Scratch framebuffers reused across frames (cleared before each use). */
export function createScratch() {
  const pool = new Map();
  return (w, h, slot = 0) => {
    const key = `${w}x${h}#${slot}`;
    let fb = pool.get(key);
    if (!fb) {
      fb = new Framebuffer(w, h);
      pool.set(key, fb);
    }
    fb.clear();
    return fb;
  };
}

export function compileSequence(def, { timing, W, H, palette, start, end, scratch }) {
  const span = [start, end];
  const resolve = (cue) => timing.resolve(cue, span);
  const home = { x: W / 2, y: H / 2 };
  const camera = compileCamera(def.camera, { resolve, dur: timing.dur, home, span });
  const pal = def.palette || palette;
  const background = def.background ?? "K";

  const layers = def.layers
    .map((L, i) => {
      const from = L.from != null ? resolve(L.from) : -Infinity;
      const to = L.to != null ? resolve(L.to) : Infinity;
      const out = { ...L, order: i, from, to, zoomDepth: L.zoomDepth ?? (L.screen ? 0 : 1) };
      if (L.screen) out.depth = 0;
      if (L.kind === "actor") {
        out.keys = compileKeys(L.keys.map(({ at, ...k }) => ({ t: resolve(at), ...k })));
        if (L.from == null) out.from = out.keys[0].t;
        out.enter = L.enter ? { kind: L.enter.kind || L.enter, dur: timing.dur(L.enter.dur ?? 0.4) } : null;
        out.exit = L.exit ? { kind: L.exit.kind || L.exit, dur: timing.dur(L.exit.dur ?? 0.3) } : null;
        // Times at which the look changes, for crossfades.
        out.lookChanges = [];
        for (let k = 1; k < out.keys.length; k++) {
          const a = out.keys[k - 1].vals.look;
          const b = out.keys[k].vals.look;
          if (a !== b) out.lookChanges.push({ t: out.keys[k].t, from: a, to: b });
        }
        out.xfade = timing.dur(L.xfade);
      }
      return out;
    })
    .sort((a, b) => (a.z ?? 0) - (b.z ?? 0) || a.order - b.order);

  const events = (def.events || []).map((e) => ({
    ...e,
    t: resolve(e.at),
    until: e.until != null ? resolve(e.until) : null,
    seq: def.id,
  }));
  const cards = events.filter((e) => e.card);

  function makeCtx(t, cam) {
    return {
      t,
      start,
      end,
      local: t - start,
      cam,
      palette: pal,
      W,
      H,
      seq: def.id,
      cue: resolve,
      progress: (a, b, e = "linear") => prog(t, resolve(a), resolve(b), e),
      between: (a, b) => t >= resolve(a) && t < resolve(b),
    };
  }

  function drawActor(g, L, t, ctx) {
    const s = evalKeys(L.keys, t);
    let mask = null;
    let [dx, dy] = [0, 0];
    if (L.enter && t < L.from + L.enter.dur) {
      const u = clamp01((t - L.from) / L.enter.dur);
      [dx, dy] = (ENTER_OFFSETS[L.enter.kind] || ENTER_OFFSETS.dither)(easeOf("outCubic")(u));
      if (L.enter.kind !== "none") mask = u;
    }
    if (L.exit && Number.isFinite(L.to) && t > L.to - L.exit.dur) {
      const u = clamp01((L.to - t) / L.exit.dur);
      const [ex, ey] = (ENTER_OFFSETS[L.exit.kind] || ENTER_OFFSETS.dither)(easeOf("inCubic")(u));
      dx += ex;
      dy += ey;
      mask = mask == null ? u : Math.min(mask, u);
    }
    const base = g.translate(Math.round(s.x ?? 0) + dx, Math.round(s.y ?? 0) + dy);
    const change = L.lookChanges.filter((c) => t >= c.t && t < c.t + L.xfade).pop();
    if (change) {
      const u = (t - change.t) / L.xfade;
      L.draw(base.opacity(u, true), { ...s, look: change.from }, t, ctx);
      L.draw(base.opacity(u), s, t, ctx);
    } else {
      L.draw(mask != null ? base.opacity(mask) : base, s, t, ctx);
    }
  }

  /** Render this sequence at time t into fb (W x H). */
  function render(fb, t) {
    const cam = camera(t);
    const ctx = makeCtx(t, cam);
    const g0 = new Surface(fb, pal);
    fb.clear(pal.get(background));
    let slot = 0;
    for (const L of layers) {
      if (t < L.from || t >= L.to) continue;
      if (L.kind === "actor" && L.exit && t >= L.to) continue;
      const f = L.depth;
      const z = 1 + (cam.zoom - 1) * L.zoomDepth;
      const cx = home.x + (cam.x - home.x) * f + (L.screen ? 0 : cam.shakeX);
      const cy = home.y + (cam.y - home.y) * f + (L.screen ? 0 : cam.shakeY);
      if (Math.abs(z - 1) < 1e-6) {
        const g = g0.translate(Math.round(W / 2 - cx), Math.round(H / 2 - cy));
        if (L.kind === "actor") drawActor(g, L, t, ctx);
        else L.draw(g, t, ctx);
      } else {
        // Zoomed layer: draw the visible world window at 1x, then scale it up
        // nearest-neighbour. Integer zoom at rest keeps every pixel square.
        const sw = Math.ceil(W / z) + 2;
        const sh = Math.ceil(H / z) + 2;
        const sx = cx - W / 2 / z;
        const sy = cy - H / 2 / z;
        const fx = Math.floor(sx);
        const fy = Math.floor(sy);
        const buf = scratch(sw, sh, slot++);
        const g = new Surface(buf, pal).translate(-fx, -fy);
        if (L.kind === "actor") drawActor(g, L, t, ctx);
        else L.draw(g, t, ctx);
        blitScaled(fb, buf, sx - fx, sy - fy, z);
      }
    }
    for (const e of cards) {
      const out = e.until ?? end;
      if (t < e.t || t >= out) continue;
      e.card(g0, { t, age: t - e.t, left: out - t, start: e.t, end: out }, ctx);
    }
  }

  /** Screen rect of a world rect on a layer depth at time t (for dives). */
  function screenRect([x, y, w, h], t, depth = 1) {
    const cam = camera(t);
    const z = cam.zoom;
    const cx = home.x + (cam.x - home.x) * depth;
    const cy = home.y + (cam.y - home.y) * depth;
    return [(x - cx) * z + W / 2, (y - cy) * z + H / 2, w * z, h * z];
  }

  return { id: def.id, def, start, end, render, camera, events, screenRect, layers };
}
