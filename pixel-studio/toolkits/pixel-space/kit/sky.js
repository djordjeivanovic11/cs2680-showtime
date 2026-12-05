// Skies. Every function is a pure function of its options, including t.

import { rng, hash } from "../runtime/rng.js";
import { step } from "../runtime/clock.js";
import { BAYER8 } from "../runtime/bayer.js";

/**
 * Night sky: flat top, dithered band, horizon glow, seeded stars that
 * twinkle on a 4 fps step. Spans x0..x0+width so a slow parallax layer can
 * be wider than the screen.
 */
export function night(g, { t = 0, seed = 7, horizon = 190, x0 = -40, width = g.width + 80, stars = 90 } = {}) {
  g.rect(x0, 0, width, horizon, "N");
  g.dither(x0, horizon - 70, width, 30, "N", "n");
  g.rect(x0, horizon - 40, width, 40, "n");
  const r = rng(seed);
  const tick = step(t, 4);
  for (let i = 0; i < stars; i++) {
    const sx = x0 + Math.floor(r() * width);
    const sy = Math.floor(r() * (horizon - 90));
    const bright = r() < 0.25;
    const flick = hash(seed, i, tick) < 0.07;
    if (bright) {
      g.px(sx, sy, flick ? "m" : "W");
      if (!flick && hash(seed, i, 99) < 0.3) {
        // A few big stars get a 1-px cross that breathes.
        const on = hash(seed, i, step(t, 1.5)) < 0.7;
        if (on) {
          g.px(sx - 1, sy, "m");
          g.px(sx + 1, sy, "m");
          g.px(sx, sy - 1, "m");
          g.px(sx, sy + 1, "m");
        }
      }
    } else {
      g.px(sx, sy, flick ? "w" : "m");
    }
  }
}

/** Moon with a soft halo, a dark `ring` (palette key) and two maria. */
export function moon(g, x, y, { r = 10, ring = "u" } = {}) {
  g.ditherEllipse(x, y, r + 7, r + 7, "n");
  g.ellipse(x, y, r + 3, r + 3, ring);
  g.ellipse(x, y, r, r, "W");
  g.ellipse(x + 3, y - 2, r * 0.25, r * 0.25, "w");
  g.ellipse(x - 3, y + 4, r * 0.15, r * 0.15, "w");
  g.ellipse(x - 1, y - 5, r * 0.12, r * 0.12, "w");
}

/**
 * Drifting cloud banks: flat-bottomed lobed shapes moving at `speed` px/s,
 * wrapping across x0..x0+width. Shade below, a lit rim on top.
 */
export function clouds(
  g,
  { t = 0, seed = 3, y0 = 30, y1 = 110, count = 5, speed = 3, x0 = -60, width = g.width + 120, fill = "n", rim = "v", shade = "N" } = {},
) {
  const r = rng(seed);
  for (let i = 0; i < count; i++) {
    const w = 40 + Math.floor(r() * 60);
    const base = y0 + Math.floor(r() * (y1 - y0));
    const start = r() * width;
    const v = speed * (0.7 + r() * 0.6);
    const x = x0 + ((((start + t * v) % (width + w)) + width + w) % (width + w)) - w;
    const lobes = 3 + Math.floor(r() * 3);
    const lobeR = [];
    for (let k = 0; k < lobes; k++) lobeR.push(5 + r() * 7);
    const cx = Math.round(x);
    // Body: lobes along the top, flat base.
    for (let k = 0; k < lobes; k++) {
      const lx = cx + ((k + 0.5) * w) / lobes;
      g.ellipse(lx, base - lobeR[k] * 0.4, lobeR[k] * 1.2, lobeR[k], rim);
    }
    for (let k = 0; k < lobes; k++) {
      const lx = cx + ((k + 0.5) * w) / lobes;
      g.ellipse(lx, base - lobeR[k] * 0.4 + 1, lobeR[k] * 1.2 - 1, lobeR[k] - 1, fill);
    }
    g.rect(cx + 2, base - 2, w - 4, 4, fill);
    g.dither(cx + 4, base + 2, w - 8, 2, shade, ".");
  }
}

// ---------------------------------------------------------------------------
// Daylight and dusk. Bands use the palette's three sky keys (N top, B middle,
// n horizon) joined by 8x8 Bayer gradients, so a day sky reads as one smooth
// ramp without banding or alpha. Patterns are in local coordinates: they move
// rigidly with a parallax layer and never crawl.

/** Vertical ordered-dither ramp from key `a` (top row) to key `b` (bottom row). */
export function gradient(g, x0, y0, w, h, a, b) {
  x0 = Math.round(x0);
  y0 = Math.round(y0);
  w = Math.round(w);
  h = Math.round(h);
  if (w <= 0 || h <= 0) return;
  g.rect(x0, y0, w, h, a);
  for (let r = 0; r < h; r++) {
    const lv = Math.round(((r + 0.5) / h) * 64);
    const y = y0 + r;
    if (lv >= 64) {
      g.rect(x0, y, w, 1, b);
      continue;
    }
    const row = (y & 7) << 3;
    let run = null; // null, not -1: a run may start at a negative x
    for (let x = x0; x <= x0 + w; x++) {
      const on = x < x0 + w && BAYER8[row | (x & 7)] < lv;
      if (on && run === null) run = x;
      else if (!on && run !== null) {
        g.rect(run, y, x - run, 1, b);
        run = null;
      }
    }
  }
}

/** The three-band sky body shared by day and dusk. stops: fractions of the sky height. */
function bands(g, x0, width, top, horizon, stops) {
  const H = horizon - top;
  const at = (f) => top + Math.round(H * f);
  const [a, b, c, d] = stops.map(at);
  g.rect(x0, top, width, a - top, "N");
  gradient(g, x0, a, width, b - a, "N", "B");
  g.rect(x0, b, width, c - b, "B");
  gradient(g, x0, c, width, d - c, "B", "n");
  g.rect(x0, d, width, horizon - d, "n");
}

/** Every other pixel on every other row inside an ellipse: the faintest glow. */
function sparseEllipse(g, cx, cy, rx, ry, key) {
  for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) {
    if (y & 1) continue;
    for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
      if (x & 1) continue;
      if (((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2 <= 1) g.px(x, y, key);
    }
  }
}

/**
 * The sun at (x, y), radius r: a white-hot `l` core in a `Y` disc, a dithered
 * `l` halo whose rim breathes 1 px on a slow step, and a faint sparse outer
 * glow. clipY: draw nothing at or below this row (a sun setting on a horizon).
 */
export function sun(g, x, y, { r = 9, t = 0, seed = 5, clipY = null } = {}) {
  const gg = clipY == null ? g : g.clip(-10000, -10000, 20000, clipY + 10000);
  const breathe = (step(t, 0.8) + Math.floor(hash(seed, 3) * 2)) % 2;
  sparseEllipse(gg, x, y, r * 2.6, r * 2.6, "l");
  gg.ditherEllipse(x, y, r + 5 + breathe, r + 5 + breathe, "l");
  gg.ellipse(x, y, r + 1, r + 1, "Y");
  gg.ellipse(x, y, r, r, "l");
  gg.ellipse(x - 0.5, y - 0.5, r * 0.62, r * 0.62, "W");
}

/**
 * Daylight sky: N at the top, a Bayer ramp into the B middle band, a second
 * ramp into the bright n haze at the horizon. Optional sun ([x, y], radius
 * sunR) with a breathing halo. Spans x0..x0+width (wider than the screen for
 * parallax) and top..horizon. Pair with `cumulus` for clouds.
 */
export function day(g, { t = 0, seed = 5, horizon = 160, top = 0, x0 = -40, width = g.width + 80, sun: sunAt = null, sunR = 9 } = {}) {
  bands(g, x0, width, top, horizon, [0.14, 0.42, 0.56, 0.9]);
  if (sunAt) sun(g, sunAt[0], sunAt[1], { r: sunR, t, seed });
}

/**
 * Dusk sky (use under the `dusk` grade or a film's sunset palette): a short
 * N top, violet B, a deep rose n band; a wide pale glow along the horizon
 * around a half-sun sitting on it; `stars` seeded stars twinkling in the top
 * band. sun: [x, y] (y defaults to the horizon) or null.
 */
export function dusk(g, { t = 0, seed = 9, horizon = 160, top = 0, x0 = -40, width = g.width + 80, sun: sunAt = [g.width * 0.62, null], sunR = 14, stars = 12 } = {}) {
  bands(g, x0, width, top, horizon, [0.1, 0.34, 0.42, 0.78]);
  const H = horizon - top;
  if (sunAt) {
    const sx = sunAt[0];
    const sy = sunAt[1] == null ? horizon : sunAt[1];
    // Glow spread flat along the horizon, densest at the sun.
    g.ditherEllipse(sx, horizon, Math.min(width * 0.45, sunR * 11), Math.max(6, H * 0.14), "l");
    gradient(g, x0, horizon - 3, width, 3, "n", "l");
    sun(g, sx, sy, { r: sunR, t, seed, clipY: horizon });
  }
  const r = rng(seed);
  const tick = step(t, 4);
  for (let i = 0; i < stars; i++) {
    const sx = x0 + Math.floor(r() * width);
    const sy = top + 2 + Math.floor(r() * H * 0.3);
    const flick = hash(seed, i, tick) < 0.12;
    const big = r() < 0.25;
    if (flick) continue;
    g.px(sx, sy, "W");
    if (big && hash(seed, i, step(t, 1.5)) < 0.6) {
      g.px(sx - 1, sy, "h");
      g.px(sx + 1, sy, "h");
      g.px(sx, sy - 1, "h");
      g.px(sx, sy + 1, "h");
    }
  }
}

// Cumulus masks: role grids ("r" rim, "f" fill, "s" shade, "d" flat base,
// "." clear), memoised per (seed, index, size, light); keys are mapped at draw.
const CLOUDS = new Map();
function cloudRoles(seed, i, w, below) {
  const key = `${seed}:${i}:${w}:${below}`;
  let v = CLOUDS.get(key);
  if (v) return v;
  const r = rng(hash(seed, i, w) * 4294967296);
  const n = Math.min(8, 4 + Math.floor(w / 25));
  // Lobes in base-relative coordinates (base row = 0, up is negative): a big
  // crown in the middle, smaller puffs riding at different heights on the
  // shoulders, so the top edge is bumpy and each puff reads on its own.
  const raw = [];
  for (let k = 0; k < n; k++) {
    const u = n === 1 ? 0.5 : k / (n - 1);
    const crown = Math.sin(Math.PI * (0.1 + 0.8 * u));
    const rk = Math.max(3, w * (0.06 + 0.12 * crown) * (0.8 + r() * 0.4));
    const lx = w * (0.08 + 0.84 * u) + (r() - 0.5) * 4;
    const lift = rk * (0.5 + crown * 0.4 + r() * 0.5);
    raw.push({ lx, rk, rx: rk * 1.15, lift });
  }
  for (const l of raw) l.lx = Math.min(w - l.rx - 1, Math.max(l.rx + 1, l.lx));
  const topY = Math.min(...raw.map((l) => -l.lift - l.rk));
  const H = Math.ceil(-topY) + 2;
  const base = H - 1;
  // Smaller puffs sit in front of bigger ones.
  const lobes = raw.map((l) => ({ ...l, ly: base - l.lift })).sort((a, b) => b.rk - a.rk);
  const x0 = lobes.reduce((m, l) => Math.min(m, l.lx), w);
  const x1 = lobes.reduce((m, l) => Math.max(m, l.lx), 0);
  const lit = below ? [0.25, 0.97] : [-0.5, -0.86];
  const inLobe = (l, x, y) => ((x + 0.5 - l.lx) / l.rx) ** 2 + ((y + 0.5 - l.ly) / l.rk) ** 2 <= 1;
  const inside = (x, y) => y <= base && y >= 0 && x >= 0 && x < w && ((y >= base - Math.max(3, Math.round(H * 0.32)) && x >= x0 && x <= x1) || lobes.some((l) => inLobe(l, x, y)));
  const out = [];
  for (let y = 0; y < H; y++) {
    let row = "";
    for (let x = 0; x < w; x++) {
      if (!inside(x, y)) {
        row += ".";
        continue;
      }
      if (y === base) {
        row += below ? "r" : "d";
        continue;
      }
      let owner = null;
      for (const l of lobes) if (inLobe(l, x, y)) owner = l;
      const band = base - Math.max(2, Math.round(H * 0.26));
      if (!below && (y > band || (y === band && (x + y) % 2 === 0))) {
        row += "s";
        continue;
      }
      if (below && y >= base - 1) {
        row += "r";
        continue;
      }
      if (!owner) {
        row += "f";
        continue;
      }
      const nx = (x + 0.5 - owner.lx) / owner.rx;
      const ny = (y + 0.5 - owner.ly) / owner.rk;
      const d = Math.sqrt(nx * nx + ny * ny);
      const dot = (nx * lit[0] + ny * lit[1]) / (d || 1);
      const edge = !inside(x, y - 1) || (!inside(x - 1, y) && dot > 0);
      const seam = inside(x, y + 1) && (!inLobe(owner, x, y + 1) || (!inLobe(owner, x + 1, y + 1) && dot < 0));
      if (below) {
        // Sunset from beneath: lobe undersides glow, tops stay in shade.
        if (!inside(x, y + 1) || (seam && dot > 0.3)) row += "r";
        else if (dot > 0.1 || d < 0.35) row += "f";
        else row += "s";
      } else if (edge && dot > -0.3) row += "r";
      else if (seam || (d > 0.62 && dot < -0.38)) row += "s";
      else row += "f";
    }
    out.push(row);
  }
  v = { rows: out, h: H };
  if (CLOUDS.size > 256) CLOUDS.clear();
  CLOUDS.set(key, v);
  return v;
}

/**
 * Daylight cumulus: puffy lobed clouds with flat bases, drifting at `speed`
 * px/s and wrapping across x0..x0+width. Each lobe is lit from the upper
 * left (a `rim` edge), shaded on its lower right, so the lobes read apart;
 * the lower band and the flat base are `shade` and `base`. lit: "top" (day)
 * or "below" (a sunset lighting the undersides: e.g. fill "k", shade "B",
 * rim "l", base "l", shade "P"). Sizes minW-maxW px wide (40-100).
 */
export function cumulus(
  g,
  { t = 0, seed = 3, count = 5, y0 = 20, y1 = 90, speed = 3, x0 = -60, width = g.width + 120, minW = 40, maxW = 100, fill = "W", shade = "w", rim = "l", base = "v", lit = "top" } = {},
) {
  const r = rng(seed);
  const map = { r: rim, f: fill, s: shade, d: base };
  for (let i = 0; i < count; i++) {
    const w = Math.round(minW + r() * (maxW - minW));
    const by = y0 + Math.floor(r() * (y1 - y0));
    const start = r() * width;
    const v = speed * (0.75 + r() * 0.5);
    const span = width + w;
    const x = Math.round(x0 + ((((start + t * v) % span) + span) % span) - w);
    const c = cloudRoles(seed, i, w, lit === "below");
    for (let row = 0; row < c.h; row++) {
      const line = c.rows[row];
      let k = 0;
      while (k < line.length) {
        const ch = line[k];
        let e = k + 1;
        while (e < line.length && line[e] === ch) e++;
        if (ch !== ".") g.rect(x + k, by - c.h + 1 + row, e - k, 1, map[ch]);
        k = e;
      }
    }
  }
}

// meta: catalogue for the kit gallery (toolkits/pixel-space/tools/kitsheet.mjs); `demo` is
// one small cell showing the asset with its default params at time t.
export const meta = [
  { name: "sky.night", tags: ["sky", "night", "stars"], params: { t: "s", seed: "int", horizon: "y", stars: "count" },
    demo: { w: 240, h: 110, draw: (g, t) => night(g, { t, horizon: 100 }) } },
  { name: "sky.moon", tags: ["sky", "night"], params: { x: "px", y: "px", r: "px", ring: "key" },
    demo: { w: 48, h: 48, draw: (g) => (g.rect(0, 0, 48, 48, "N"), moon(g, 24, 24)) } },
  { name: "sky.clouds", tags: ["sky", "weather", "clouds"], params: { t: "s", seed: "int", y0: "y", y1: "y", count: "n", speed: "px/s" },
    demo: { w: 240, h: 90, draw: (g, t) => (g.rect(0, 0, 240, 90, "N"), clouds(g, { t, y0: 20, y1: 70 })) } },
  { name: "sky.gradient", tags: ["sky", "technique", "dither"], params: { x0: "px", y0: "px", w: "px", h: "px", a: "key", b: "key" },
    demo: { w: 120, h: 40, draw: (g) => gradient(g, 0, 0, 120, 40, "N", "n") } },
  { name: "sky.sun", tags: ["sky", "day", "light"], params: { x: "px", y: "px", r: "px", t: "s", clipY: "y" },
    demo: { w: 64, h: 64, draw: (g, t) => (g.rect(0, 0, 64, 64, "B"), sun(g, 32, 32, { t })) } },
  { name: "sky.day", tags: ["sky", "day", "sun"], params: { t: "s", seed: "int", horizon: "y", top: "y", sun: "[x, y] | null", sunR: "px" },
    demo: { w: 240, h: 110, draw: (g, t) => day(g, { t, horizon: 110, sun: [60, 30] }) } },
  { name: "sky.dusk", tags: ["sky", "dusk", "sun", "stars"], params: { t: "s", seed: "int", horizon: "y", sun: "[x, y] | null", sunR: "px", stars: "n" },
    demo: { w: 240, h: 110, draw: (g, t) => dusk(g, { t, horizon: 110, sun: [150, null] }) } },
  { name: "sky.cumulus", tags: ["sky", "day", "weather", "clouds"], params: { t: "s", seed: "int", count: "n", y0: "y", y1: "y", speed: "px/s", fill: "key", shade: "key", rim: "key", base: "key", lit: "top|below" },
    demo: { w: 240, h: 100, draw: (g, t) => (day(g, { horizon: 100 }), cumulus(g, { t, y0: 30, y1: 90, count: 4, speed: 8 })) } },
];

// ---------------------------------------------------------------------------
// The face cloud (added 2026-11; general): a small round character cloud with
// two dot eyes and no mouth. Drawn natively at any scale (no upscaled pixels),
// from five crown lobes over a flat-bottomed belly.

const FC_LOBES = [
  // [cx, cy, r] in base px (scale 1: 34x18 sprite), y down, belly at +7.5
  [-11, 2.2, 5.4],
  [-5, -2.4, 6.6],
  [3, -3.6, 7.2],
  [10.2, -0.2, 5.8],
  [13.4, 3.4, 3.6],
];
const FC_BELLY = [0.5, 3, 16, 5];
const FC_FLOOR = 7.5;
const fcClamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const fcBump = (u) => Math.sin(Math.PI * fcClamp(u));
const fcEase = (u) => {
  u = fcClamp(u);
  return u * u * (3 - 2 * u);
};

// One tiny voter in a cell (w 3 px figure; h 4-6 px): hair/cap, face, coat,
// legs. pose 0 stand, 1 arm up (ballot or wave), 2/3 walking legs.
function fcVoter(g, x, y, h, { hair, skin, coat, legs, item = null, pose = 0, walk = -1 }) {
  if (h >= 6) {
    g.px(x + 1, y, hair);
    g.px(x + 1, y + 1, skin);
    g.rect(x, y + 2, 3, 2, coat);
    if (walk < 0) {
      g.px(x, y + 4, legs);
      g.px(x + 2, y + 4, legs);
      g.px(x, y + 5, legs);
      g.px(x + 2, y + 5, legs);
    } else {
      g.px(x + 1, y + 4, legs);
      g.px(x + (walk ? 0 : 2), y + 5, legs);
      g.px(x + (walk ? 2 : 1), y + 5, legs);
    }
    if (pose === 1) {
      g.px(x + 3, y + 2, coat);
      if (item) g.rect(x + 3, y, 1, 2, item);
      else g.px(x + 3, y + 1, skin);
    }
    return;
  }
  // small: 3 px wide, h 4-5
  g.px(x + 1, y, h >= 5 ? hair : skin);
  if (h >= 5) g.px(x + 1, y + 1, skin);
  const by = y + (h >= 5 ? 2 : 1);
  g.rect(x, by, 3, h >= 5 ? 2 : 2, coat);
  if (walk < 0) g.px(x + 1, by + 2, legs);
  else g.px(x + (walk ? 0 : 2), by + 2, legs);
  if (pose === 1 && item) g.px(x + 3, y, item);
}

/**
 * The face cloud: a small, round, cheeky grey cloud with two dot eyes and no
 * mouth, centred on (x, y). Base sprite 34x18 at scale 1, drawn natively at
 * scale 2, 4 (or any): five crown lobes over a flat belly, a 1 px ink
 * outline, a lit rim on the upper left, a shaded belly and crown creases
 * (scale >= 2). Idle: the crowns boil on a 0.3 s step, the cloud bobs 1 px,
 * the eyes blink every 3-5 s (seeded). Never tinted: keys come in as roles.
 *
 * `mode` + `u` (0-1 progress) is a preset; every numeric option below can
 * also be passed directly (they combine):
 *   idle, look (eyes wander), peek (rises from behind clipBelow; u up),
 *   sniff (leans toward `toward` -1|1, eyes shut, two sniff puffs),
 *   rain (u = amount, light to heavy, only below the footprint),
 *   swell (u: x1 -> x2, belly darkens), zoom (u: stretch, forward lean,
 *   speed lines and puffs trailing behind `dir`), glass (u: presses its face
 *   flat against the viewer's glass), hop (u: one hop with squash and
 *   stretch, `hopH` px), shrug (u), shake (head shake), caught (eyes wide),
 *   shrink (u: x1 -> x0.5), sadDrop (u: one fat drop forms, falls, splashes),
 *   voters (u: the grey resolves into tiny people, see below), apart (u:
 *   the people let go, drop to `ground` and walk off both ways), missed (u:
 *   a sun takes the spot; the cloud slides in, is dazzled, backs off).
 * Options:
 *   scale, look [-1..1] or [lx, ly], blink (null auto | 0-1), rain 0-1,
 *   ground (rain/drop/apart floor y; default 40 * scale below the belly),
 *   rainKey, splash, drop 0-1, sniff 0-1, toward, swell 1-2, zoom 0-1, dir,
 *   glass 0-1, hop 0-1, hopH, shrug 0-1, shake 0-1, caught 0-1, shrink 0-1,
 *   peek 0-1 with clipBelow (y; nothing drawn at or below it),
 *   voters 0-1, voterCell [w, h] (default 4x6 at scale >= 3), clothes,
 *   hair, skins (key lists), items (keys the people hold up: ballots...),
 *   gaps 0-1 (share of people missing; their cells blink empty at 2 Hz),
 *   apart 0-1, walk (px each person walks), fill (g, cell) callback that
 *   replaces the built-in people (cell: { x, y, w, h, i, u, eye }).
 *   Keys: body, shade, rim, ink, eye.
 * Returns { x, y, left, top, right, bottom, w, h, eyes: [[x, y], [x, y]] }.
 */
export function faceCloud(g, x, y, opts = {}) {
  const {
    t = 0, seed = 1, scale = 1, mode = "idle", u = null,
    body = "w", shade = "m", rim = "W", ink = "K", eye = "K", rainKey = "h", splash = null,
    toward = 1, dir = 1, hopH = null, clipBelow = null, ground = null, walk = null,
    voterCell = null, clothes = ["p", "q", "P", "D", "m", "z", "d", "c"], hair = ["K", "d", "D", "a", "m", "W", "y"],
    skins = ["1", "2", "3", "4"], legsKeys = ["a", "c", "d", "q", "K"], items = ["W"], fill = null,
  } = opts;
  const U = u == null ? 1 : fcClamp(u);
  const pre = {};
  if (mode === "missed") return faceCloudMissed(g, x, y, { ...opts, u: u == null ? 0.5 : U });
  if (mode === "look") pre.look = [Math.sin(t * 1.3 + seed) * 0.9 + Math.sin(t * 0.47) * 0.25, Math.sin(t * 0.7 + seed) * 0.3];
  if (mode === "peek") pre.peek = u == null ? 1 : U;
  if (mode === "sniff") pre.sniff = U;
  if (mode === "rain") pre.rain = U;
  if (mode === "swell") pre.swell = 1 + U;
  if (mode === "zoom") pre.zoom = U;
  if (mode === "glass") pre.glass = U;
  if (mode === "hop") pre.hop = U;
  if (mode === "shrug") pre.shrug = U;
  if (mode === "shake") pre.shake = U;
  if (mode === "caught") pre.caught = U;
  if (mode === "shrink") pre.shrink = U;
  if (mode === "sadDrop") pre.drop = U;
  if (mode === "voters") pre.voters = U;
  if (mode === "apart") (pre.voters = 1), (pre.apart = U);
  const o = { ...pre, ...opts };
  const look = o.look ?? (mode === "peek" ? [Math.sin(t * 1.6 + seed), 0.2] : 0);
  const [lookX, lookY] = Array.isArray(look) ? look : [look, 0];
  const rain = fcClamp(o.rain ?? 0);
  const sniff = fcClamp(o.sniff ?? 0);
  const swell = Math.max(0.5, o.swell ?? 1);
  const zoom = fcClamp(o.zoom ?? 0);
  const glass = fcClamp(o.glass ?? 0);
  const hop = o.hop == null ? null : fcClamp(o.hop);
  const shrug = fcBump(o.shrug ?? 0);
  const shake = fcClamp(o.shake ?? 0);
  const caught = fcClamp(o.caught ?? 0);
  const shrink = fcClamp(o.shrink ?? 0);
  const peek = o.peek == null ? null : fcClamp(o.peek);
  const voters = fcClamp(o.voters ?? 0);
  const apart = fcClamp(o.apart ?? 0);
  const drop = fcClamp(o.drop ?? 0);
  const gaps = fcClamp(o.gaps ?? (voters > 0 ? 0.06 : 0));

  // ---- size and pose
  const S = scale * swell * (1 - 0.5 * shrink) * (1 + 0.35 * glass);
  let sx = 1 + 0.5 * zoom;
  let sy = 1 - 0.18 * zoom;
  let lift = 0;
  if (hop != null) {
    // squash (0-0.18), flight (0.18-0.82, stretched), land squash (0.82-1)
    const H = hopH ?? 10 * scale;
    if (hop < 0.18) {
      const k = fcBump(hop / 0.18 / 2);
      sx *= 1 + 0.16 * k;
      sy *= 1 - 0.18 * k;
    } else if (hop < 0.82) {
      const f = (hop - 0.18) / 0.64;
      lift = Math.sin(Math.PI * f) * H;
      const k = fcBump(Math.min(1, f * 2.2)) * 0.6 + 0.4 * (1 - Math.abs(f - 0.5) * 2) * 0;
      sx *= 1 - 0.1 * k;
      sy *= 1 + 0.12 * k;
    } else {
      const k = fcBump((hop - 0.82) / 0.18);
      sx *= 1 + 0.18 * k;
      sy *= 1 - 0.2 * k;
    }
  }
  const fr = step(t, 10);
  const bob = hop != null || apart > 0 ? 0 : Math.sin((fr / 10) * Math.PI * 0.9 + seed) > 0.3 ? -1 : 0;
  const shakeX = shake > 0 ? (fr % 4 < 2 ? -1 : 1) * Math.max(1, Math.round(scale * 0.5)) * (shake > 0.2 ? 1 : 0) : 0;
  const shiver = caught > 0.5 && fr % 2 ? 1 : 0;
  const lean = sniff > 0 ? fcBump(Math.min(1, sniff * 1.6)) * (sniff < 0.8 ? 1 : 1 - (sniff - 0.8) / 0.2) : 0;
  const leanDir = toward < 0 ? -1 : 1;
  const shear = (0.22 * lean * leanDir + 0.28 * zoom * dir) * -1; // top leans toward the target
  const cx = Math.round(x + shakeX + shiver + lean * leanDir * 2 * scale);
  let cy = Math.round(y + bob * Math.max(1, Math.round(scale / 2)) - lift + lean * 2 * scale);
  if (peek != null) cy += Math.round((1 - fcEase(peek)) * 16 * S);

  // boil: each crown breathes on its own 0.3 s step
  const boil = FC_LOBES.map((_, i) => {
    const v = hash(seed, i, Math.floor((fr + i * 2 + seed) / 3));
    return v < 0.3 ? -0.45 : v < 0.7 ? 0 : 0.45;
  });
  const lobes = FC_LOBES.map(([lx, ly, r], i) => {
    const side = i === 0 ? 1 : i >= 3 ? 1 : 0;
    return [lx, ly - shrug * 2.4 * side, r + boil[i] * (glass > 0.5 ? 0 : 1)];
  });
  const inBase = (bu, bv) => {
    if (bv > FC_FLOOR) return false;
    const [ex, ey, erx, ery] = FC_BELLY;
    if (((bu - ex) / erx) ** 2 + ((bv - ey) / ery) ** 2 <= 1) return true;
    for (const [lx, ly, r] of lobes) if ((bu - lx) ** 2 + (bv - ly) ** 2 <= r * r) return true;
    return false;
  };
  const toBase = (px, py) => {
    const ly = (py + 0.5) / (S * sy);
    const lx = (px + 0.5) / (S * sx) - shear * (ly - FC_FLOOR);
    return [lx, ly];
  };
  // device box, local to (cx, cy)
  const halfW = Math.ceil(18.5 * S * sx + Math.abs(shear) * 12 * S) + 2;
  const top = -Math.ceil(12.5 * S * sy + shrug * 3 * S) - 1;
  const bot = Math.ceil((FC_FLOOR + 0.5) * S * sy) + 1;
  const W = halfW * 2;
  const Hh = bot - top;
  const mask = new Uint8Array(W * Hh);
  for (let r = 0; r < Hh; r++) for (let c = 0; c < W; c++) {
    const [bu, bv] = toBase(c - halfW, r + top);
    if (inBase(bu, bv)) mask[r * W + c] = 1;
  }
  const at = (c, r) => (c < 0 || r < 0 || c >= W || r >= Hh ? 0 : mask[r * W + c]);
  let minC = W, maxC = 0, minR = Hh, maxR = 0;
  for (let r = 0; r < Hh; r++) for (let c = 0; c < W; c++) if (mask[r * W + c]) {
    if (c < minC) minC = c;
    if (c > maxC) maxC = c;
    if (r < minR) minR = r;
    if (r > maxR) maxR = r;
  }
  const left = cx - halfW + minC;
  const right = cx - halfW + maxC;
  const topY = cy + top + minR;
  const bottom = cy + top + maxR;
  const floorY = ground ?? bottom + Math.round(40 * scale);
  const gg = clipBelow == null ? g : g.clip(-100000, -100000, 200000, clipBelow + 100000);

  // ---- rain, under the cloud (drawn first: the belly covers the drop tops)
  if (rain > 0 && apart === 0) {
    fcRain(gg, { x0: left + Math.round(3 * S), w: right - left - Math.round(6 * S), y0: bottom - 1, ground: floorY, t, seed, amount: rain, s: scale, key: rainKey, splash: splash ?? rainKey });
  }

  // ---- zoom trail: speed lines and two puffs left behind
  if (zoom > 0.05) {
    const back = -dir;
    const s6 = step(t, 10);
    for (let i = 0; i < 3; i++) {
      const ly = Math.round(cy + (-4 + i * 4) * S * sy);
      const len = Math.round((7 + 6 * hash(seed, i, s6 >> 1)) * scale * zoom);
      const gap = Math.round((2 + 2 * hash(seed, i, 3)) * scale);
      const edge = back < 0 ? left : right;
      const x0 = edge + back * gap;
      const x1 = x0 + back * len;
      gg.rect(Math.min(x0, x1), ly, Math.abs(x1 - x0) + 1, Math.max(1, Math.round(scale / 2)), i === 1 ? rim : shade);
    }
    for (let k = 0; k < 2; k++) {
      const pr = (2.2 - k * 0.8) * scale * zoom;
      if (pr < 0.8) continue;
      const px = (back < 0 ? left : right) + back * Math.round((9 + k * 9) * scale * zoom);
      const py = cy + Math.round((3 + (fr % 2) * 0.5) * scale);
      gg.ellipse(px, py, pr + 1, pr + 1, ink);
      gg.ellipse(px, py, pr, pr, body);
      gg.px(Math.round(px - pr / 2), Math.round(py - pr / 2), rim);
    }
  }

  // ---- body (grid of keys -> sprite runs)
  const K = Math.max(1, Math.round(scale * 0.75));
  const showBody = apart < 1;
  const bodyG = apart > 0 ? gg.opacity(Math.max(0, 1 - apart * 2.2)) : gg;
  const rowsOut = [];
  const swellDark = swell > 1.25 ? Math.min(1, (swell - 1.25) / 0.6) : 0;
  for (let r = 0; r < Hh; r++) {
    let line = "";
    for (let c = 0; c < W; c++) {
      let k = ".";
      if (at(c, r)) {
        const [bu, bv] = toBase(c - halfW, r + top);
        k = body;
        const bandTop = FC_FLOOR - 2.2 - swellDark * 2.5;
        if (bv > bandTop) k = shade;
        else if (!at(c + K, r + K) || !at(c, r + K + 1)) k = shade;
        else if (!at(c - 1, r - 1) || !at(c, r - 1) || (scale >= 2 && (!at(c - K, r - K)))) k = rim;
        // creases: the lower-left arc of each crown over the one behind it
        if (scale >= 3 && k === body) {
          for (let i = 1; i < lobes.length - 1; i++) {
            const [lx, ly, rr] = lobes[i];
            const d = Math.hypot(bu - lx, bv - ly);
            const ang = Math.atan2(bv - ly, bu - lx);
            if (d > rr && d < rr + 1 / S && ang > 1.3 && ang < 2.9 && bv < -3) k = shade;
          }
        }
      } else if (at(c - 1, r) || at(c + 1, r) || at(c, r - 1) || at(c, r + 1)) k = ink;
      line += k;
    }
    rowsOut.push(line);
  }
  if (showBody) bodyG.sprite(rowsOut, cx - halfW, cy + top);

  // ---- glass: the face pressed flat on the viewer's side of the glass
  const ex = Math.round(3.6 * S * sx);
  const eyeY = cy + Math.round(1.2 * S * sy);
  let eyeW = scale >= 4 ? 3 : scale >= 2 ? 2 : 1;
  let eyeH = scale >= 4 ? 5 : scale >= 2 ? 3 : 1;
  eyeW = Math.max(1, Math.round(eyeW * (1 + 0.35 * glass)));
  if (caught > 0.3) (eyeW += 1), (eyeH += 1);
  if (glass > 0.05) {
    const prx = 9.5 * S * glass;
    const pry = 5 * S * glass;
    const pcy = cy + Math.round(1.5 * S);
    gg.ellipse(cx, pcy, prx + 1, pry + 1, shade);
    gg.ellipse(cx, pcy, prx, pry, rim);
    if (glass > 0.5) {
      // glints on the glass: two short diagonal strokes
      const gx = cx + Math.round(prx * 0.6);
      const gy = pcy - Math.round(pry * 1.1);
      for (let i = 0; i < Math.round(4 * scale); i++) gg.px(gx + i, gy + i, "W");
      for (let i = 0; i < Math.round(2 * scale); i++) gg.px(gx + i + Math.round(2 * scale), gy + i, "W");
      // breath fog: sparse rim pixels round the patch
      for (let i = 0; i < 24; i++) {
        const a = hash(seed, i, 5) * Math.PI * 2;
        const rr = 1.15 + hash(seed, i, 6) * 0.3;
        gg.px(Math.round(cx + Math.cos(a) * prx * rr), Math.round(pcy + Math.sin(a) * pry * rr), rim);
      }
    }
    eyeH = Math.max(1, Math.round(eyeH * (1 - 0.4 * glass)));
    eyeW += Math.round(glass * scale);
  }

  // ---- eyes (or, once the cloud is people, two dark caps)
  const blinkPeriod = 3 + hash(seed, 41) * 2;
  const bt = (t + hash(seed, 42) * blinkPeriod) % blinkPeriod;
  const autoBlink = bt < 0.15;
  const blink = o.blink == null ? autoBlink : o.blink > 0.5;
  const closed = blink || (sniff > 0.25 && sniff < 0.75);
  const dx = Math.round(fcClamp(lookX, -1.2, 1.2) * 2 * Math.max(1, scale)) + lean * leanDir * Math.round(scale);
  const dy = Math.round(fcClamp(lookY, -1, 1) * Math.max(1, scale)) + Math.round(lean * scale);
  const eyesAt = [[cx - ex + dx, eyeY + dy], [cx + ex + dx, eyeY + dy]];
  const capsMode = voters >= 0.6;
  if (showBody && !capsMode) {
    const eyeG = apart > 0 ? bodyG : gg;
    for (const [exx, eyy] of eyesAt) {
      const x0 = exx - Math.floor(eyeW / 2);
      const y0 = eyy - Math.floor(eyeH / 2);
      if (closed) {
        const cw = eyeW + (scale <= 1 ? 1 : 0);
        eyeG.rect(exx - Math.floor(cw / 2), y0 + eyeH - 1, cw, 1, eye);
      } else {
        eyeG.rect(x0, y0, eyeW, eyeH, eye);
        if (eyeW >= 3 && eyeH >= 3) eyeG.px(x0, y0, rim);
        else if (caught > 0.3 && eyeW >= 2) eyeG.px(x0, y0, rim);
      }
    }
  }
  // sniff puffs: two little curls at the front edge, alternating
  if (sniff > 0.25 && sniff < 0.78) {
    const fx = leanDir > 0 ? right + Math.round(2 * scale) : left - Math.round(2 * scale);
    const fy = eyeY + dy + Math.round(scale);
    const ph = step(t, 8) % 2;
    for (let k = 0; k < 2; k++) {
      if (k !== ph && scale < 2) continue;
      const px = fx + leanDir * k * Math.round(3 * scale);
      const py = fy - k * Math.round(2 * scale);
      gg.px(px, py, rim);
      gg.px(px + leanDir, py - 1, rim);
      if (scale >= 2) gg.px(px + 2 * leanDir, py, rim);
    }
  }

  // ---- people: the grey resolves into tiny voters
  if (voters > 0) {
    const [vw, vh] = voterCell || (scale >= 3 ? [4, 6] : scale >= 2 ? [4, 5] : [4, 4]);
    const capCells = eyesAt.map(([a, b]) => [a, b]);
    let i = 0;
    for (let r0 = minR; r0 + vh <= maxR + 1; r0 += vh) {
      const rowI = Math.round((r0 - minR) / vh);
      const off = rowI % 2 ? Math.floor(vw / 2) : 0;
      for (let c0 = minC + 1 + off; c0 + 3 <= maxC; c0 += vw, i++) {
        // the whole figure must sit inside the cloud
        if (!at(c0, r0) || !at(c0 + 2, r0) || !at(c0, r0 + vh - 1) || !at(c0 + 2, r0 + vh - 1) || !at(c0 + 1, r0 + 1)) continue;
        const hx = cx - halfW + c0;
        const hy = cy + top + r0;
        const isEye = capsMode ? capCells.findIndex(([a, b]) => Math.abs(a - (hx + 1)) <= Math.ceil(vw / 2) && Math.abs(b - (hy + 1)) <= Math.ceil(vh / 2)) : -1;
        const shown = hash(seed, i, 71) < voters || isEye >= 0;
        if (!shown) continue;
        const gap = isEye < 0 && hash(seed, i, 72) < gaps;
        const gapOn = gap && (step(t, 2) + Math.floor(hash(seed, i, 73) * 2)) % 2 === 0;
        if (fill) {
          fill(gg, { x: hx, y: hy, w: vw, h: vh, i, u: voters, eye: isEye >= 0, gap: gapOn });
          continue;
        }
        const look = {
          hair: isEye >= 0 ? eye : hair[Math.floor(hash(seed, i, 74) * hair.length)],
          skin: skins[Math.floor(hash(seed, i, 75) * skins.length)],
          coat: clothes[Math.floor(hash(seed, i, 76) * clothes.length)],
          legs: legsKeys[Math.floor(hash(seed, i, 77) * legsKeys.length)],
        };
        const holds = items.length && hash(seed, i, 78) < 0.35;
        let pose = holds ? 1 : 0;
        let item = holds ? items[Math.floor(hash(seed, i, 79) * items.length)] : null;
        if (isEye >= 0) (pose = step(t, 4) % 2 ? 1 : 0), (item = null);
        if (apart > 0) {
          // let go: drop to the ground, then walk off away from the centre
          const d0 = hash(seed, i, 80) * 0.35;
          const lu = fcClamp((apart - d0) / 0.65);
          if (lu <= 0) {
            if (!gapOn) fcVoter(gg, hx, hy, vh, { ...look, item, pose });
            continue;
          }
          const fallTo = floorY - vh;
          const fall = Math.min(1, lu / 0.3);
          const yy = Math.round(hy + (fallTo - hy) * fall * fall);
          const side = hx + 1 < cx ? -1 : 1;
          const dist = lu > 0.3 ? ((lu - 0.3) / 0.7) * (walk ?? 120 * scale / 4 + 40) * (0.6 + 0.4 * hash(seed, i, 81)) : 0;
          const xx = Math.round(hx + side * dist);
          fcVoter(gg, xx, yy, vh, { ...look, item: fall < 1 ? null : item, pose: fall < 1 ? 1 : pose, walk: dist > 0 ? Math.floor(dist / 2) % 2 : -1 });
          continue;
        }
        if (gapOn) {
          gg.rect(hx, hy, 3, vh, shade);
          continue;
        }
        const jig = hash(seed, i, 82) < 0.25 && step(t, 5) % 2 ? -1 : 0;
        fcVoter(gg, hx, hy + jig, vh, { ...look, item, pose });
      }
    }
  }

  // ---- one fat drop: forms under the belly, falls, splashes
  if (drop > 0) {
    const dX = cx + Math.round(2 * S);
    const ds = Math.max(1, Math.round(scale));
    if (drop < 0.3) {
      const k = drop / 0.3;
      gg.rect(dX, bottom + 1, ds, Math.max(1, Math.round(k * 2 * ds)), rainKey);
    } else if (drop < 0.85) {
      const f = (drop - 0.3) / 0.55;
      const yy = Math.round(bottom + 1 + (floorY - bottom - 3 * ds) * f * f);
      gg.rect(dX - 1, yy, ds + 2, 2 * ds + 1, ink);
      gg.rect(dX, yy - ds, ds, ds, ink);
      gg.rect(dX, yy, ds, 2 * ds, rainKey);
      gg.px(dX, yy, "W");
    } else {
      const f = Math.floor(((drop - 0.85) / 0.15) * 3);
      const sp = 1 + f * Math.max(1, Math.round(scale));
      gg.px(dX - sp, floorY - 1, rainKey);
      gg.px(dX + sp, floorY - 1, rainKey);
      if (f < 2) gg.px(dX, floorY - 2, splash ?? rainKey);
    }
  }
  return { x: cx, y: cy, left, top: topY, right, bottom, w: right - left + 1, h: bottom - topY + 1, eyes: eyesAt };
}

// Rain below a footprint: h streaks that fall to `ground` and splash.
function fcRain(g, { x0, w, y0, ground, t, seed, amount, s, key, splash }) {
  const H = ground - y0;
  if (H <= 2 || w <= 0) return;
  const n = Math.max(3, Math.round((w / (s > 1 ? 2.4 : 2.2)) * (0.25 + 0.75 * amount)));
  const len = (s > 1 ? 4 : 3) + Math.round(amount * 2);
  const sp0 = s > 1 ? 150 : 100;
  for (let i = 0; i < n; i++) {
    const sp = sp0 * (0.85 + 0.3 * hash(seed, i, 1)) * (0.8 + 0.4 * amount);
    const per = H / sp + 0.14;
    const ph = hash(seed, i, 2) * per;
    const k = Math.floor((t + ph) / per);
    const a = t + ph - k * per;
    const fall = a * sp;
    const xs = x0 + Math.floor(hash(seed, i, k, 3) * w);
    if (fall < H) {
      const yy = Math.round(y0 + fall);
      g.rect(xs, Math.max(y0, yy - len), 1, Math.min(len, yy - y0) + 1, key);
    } else {
      const f = Math.floor(((a - H / sp) / 0.14) * 3);
      if (f === 0) g.px(xs, ground - 1, splash);
      else if (f === 1) (g.px(xs - 1, ground - 1, splash), g.px(xs + 1, ground - 1, splash));
      else (g.px(xs - 2, ground - 1, key), g.px(xs + 2, ground - 1, key));
    }
  }
}

/**
 * The "missed" weather: a sun holds the spot where the face cloud wanted to
 * be. u 0-1: the shrunken cloud slides in from the right (0-0.35), the sun
 * flares and the cloud's eyes go wide with a puff of steam (0.35-0.6), then
 * it backs off out of the frame, shrinking (0.6-1). Sun keys: sun Y, core l,
 * flare W; the cloud's keys as faceCloud. (x, y) is the sun's centre.
 */
export function faceCloudMissed(g, x, y, opts = {}) {
  const { t = 0, seed = 1, scale = 1, u = 0.5, sunKey = "Y", core = "l", flare = "W", rim = "W", ink = "K" } = opts;
  const S = scale;
  const flareK = fcBump((u - 0.3) / 0.4);
  const r = Math.round(7 * S);
  // rays: 8, turning a step every 0.25 s, longer in the flare
  const rot = step(t, 4) % 2 ? Math.PI / 8 : 0;
  for (let i = 0; i < 8; i++) {
    const a = rot + (i * Math.PI) / 4;
    const r0 = r + 2 * S;
    const r1 = r + (4 + 3 * flareK + (i % 2 ? 0 : 1.5)) * S;
    g.line(Math.round(x + Math.cos(a) * r0), Math.round(y + Math.sin(a) * r0), Math.round(x + Math.cos(a) * r1), Math.round(y + Math.sin(a) * r1), sunKey);
    if (S >= 2) g.line(Math.round(x + Math.cos(a) * r0) + 1, Math.round(y + Math.sin(a) * r0), Math.round(x + Math.cos(a) * r1) + 1, Math.round(y + Math.sin(a) * r1), sunKey);
  }
  g.ellipse(x, y, r + 1, r + 1, ink);
  g.ellipse(x, y, r, r, sunKey);
  g.ellipse(x - 0.5, y - 0.5, r * 0.62, r * 0.62, core);
  if (flareK > 0.3) g.ellipse(x - S, y - S, r * 0.3, r * 0.3, flare);
  // the cloud: in, dazzled, out
  const inX = x + Math.round(22 * S);
  const fromX = x + Math.round(60 * S);
  const outX = x + Math.round(70 * S);
  let cxp;
  let shrink = 0.35;
  if (u < 0.35) cxp = fromX + (inX - fromX) * fcEase(u / 0.35);
  else if (u < 0.6) cxp = inX;
  else {
    const k = fcEase((u - 0.6) / 0.4);
    cxp = inX + (outX - inX) * k;
    shrink = 0.35 + 0.4 * k;
  }
  const caught = u >= 0.35 && u < 0.8 ? 1 : 0;
  const res = faceCloud(g, cxp, y - Math.round(4 * S), { ...opts, mode: "idle", u: null, scale: S, shrink, caught, look: [-1, 0], rain: 0, shake: u > 0.6 && u < 0.75 ? 1 : 0 });
  // steam puff where the sun touched it
  if (u > 0.4 && u < 0.7) {
    const k = (u - 0.4) / 0.3;
    const px = res.left - Math.round(2 * S);
    const py = res.top - Math.round(k * 8 * S);
    g.opacity(1 - k).ellipse(px, py, 1.5 * S + 1, 1.5 * S + 1, rim);
  }
  return { ...res, sun: [x, y, r] };
}

meta.push(
  { name: "sky.faceCloud", tags: ["sky", "weather", "cloud", "character", "eyes", "rain"], params: { x: "px (centre)", y: "px", mode: "idle|look|peek|sniff|rain|swell|zoom|glass|hop|shrug|shake|caught|shrink|sadDrop|voters|apart|missed", u: "0-1 progress", scale: "1 | 2 | 4 (34x18 base)", t: "s", seed: "int", look: "-1..1 | [x, y]", rain: "0-1", ground: "y", toward: "-1 | 1", dir: "-1 | 1", clipBelow: "y", voters: "0-1", apart: "0-1", gaps: "0-1", keys: "body shade rim ink eye rainKey" },
    demo: { w: 300, h: 100, draw: (g, t) => {
      day(g, { horizon: 92 });
      g.rect(0, 92, 300, 8, "f");
      faceCloud(g, 26, 22, { t });
      faceCloud(g, 26, 60, { t, mode: "look", seed: 2 });
      faceCloud(g, 110, 30, { t, scale: 2, mode: "rain", u: 0.5 + 0.5 * Math.sin(t * 2), ground: 92, seed: 3 });
      faceCloud(g, 230, 40, { t, scale: 2, mode: "sniff", u: (t % 1.6) / 1.6, toward: 1, seed: 4 });
    } } },
  { name: "sky.faceCloud modes", tags: ["sky", "cloud", "character"], params: { mode: "hop | zoom | glass | shrug | caught | sadDrop", u: "0-1" },
    demo: { w: 420, h: 90, draw: (g, t) => {
      g.rect(0, 0, 420, 90, "B");
      const u = (t % 1.2) / 1.2;
      faceCloud(g, 40, 55, { t, scale: 2, mode: "hop", u });
      faceCloud(g, 130, 45, { t, scale: 2, mode: "zoom", u: 1 });
      faceCloud(g, 220, 45, { t, scale: 2, mode: "glass", u: 1 });
      faceCloud(g, 300, 45, { t, scale: 1, mode: "shrug", u });
      faceCloud(g, 300, 20, { t, mode: "caught" });
      faceCloud(g, 375, 25, { t, mode: "sadDrop", u, ground: 86 });
    } } },
  { name: "sky.faceCloud voters", tags: ["sky", "cloud", "crowd", "people"], params: { voters: "0-1 (grey -> people)", apart: "0-1 (let go, drop, walk off)", ground: "y", walk: "px", voterCell: "[w, h]", clothes: "[keys]", hair: "[keys]", skins: "[keys]", items: "[keys]", fill: "(g, cell) => {}" },
    demo: { w: 330, h: 110, draw: (g, t) => {
      day(g, { horizon: 106 });
      g.rect(0, 106, 330, 4, "f");
      faceCloud(g, 80, 45, { t, scale: 4, mode: "voters", u: Math.min(1, 0.4 + t * 0.6) });
      faceCloud(g, 250, 40, { t, scale: 4, mode: "apart", u: Math.min(1, t * 0.8), ground: 106 });
    } } },
  { name: "sky.faceCloudMissed", tags: ["sky", "sun", "cloud", "weather"], params: { x: "sun centre px", y: "px", u: "0-1 (in, dazzled, out)", scale: "1 | 2", keys: "sunKey core flare + faceCloud keys" },
    demo: { w: 240, h: 60, draw: (g, t) => {
      g.rect(0, 0, 240, 60, "B");
      faceCloudMissed(g, 30, 32, { t, u: 0.5 });
      faceCloudMissed(g, 140, 32, { t, u: (t % 2) / 2 });
    } } },
);
