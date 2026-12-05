// Atmosphere and effects: pure functions of t, seeded.

import { rng, hash } from "../runtime/rng.js";
import { step } from "../runtime/clock.js";

/**
 * Steam rising from a vent at (x, y): puffs on staggered cycles grow,
 * drift and thin out through ordered-dither opacity.
 */
export function steam(g, x, y, { t = 0, seed = 1, puffs = 7, period = 3.2, height = 46, drift = 10, key = "w", shade = "m" } = {}) {
  for (let i = 0; i < puffs; i++) {
    const a = (((t + (i * period) / puffs + hash(seed, i) * 0.4) % period) + period) % period / period;
    const px = x + Math.sin(a * 4 + i * 1.7) * 2 + a * drift + (hash(seed, i, 1) - 0.5) * 6;
    const py = y - a * height;
    const r = 2 + a * 6;
    const op = a < 0.15 ? a / 0.15 : 1 - (a - 0.15) / 0.85;
    const gg = g.opacity(op * 0.75);
    gg.ellipse(px, py + 1, r, r * 0.7, shade);
    gg.ellipse(px - 1, py, r - 1, r * 0.6, key);
  }
}

/** Moths circling a light at (cx, cy); wings flap on a 12 fps step. */
export function moths(g, cx, cy, { t = 0, seed = 2, count = 3, radius = 9 } = {}) {
  const r = rng(seed);
  for (let i = 0; i < count; i++) {
    const fx = 0.6 + r() * 0.9;
    const fy = 1.1 + r() * 1.2;
    const ph = r() * Math.PI * 2;
    const rad = radius * (0.6 + r() * 0.5);
    const x = Math.round(cx + Math.cos(t * fx * 2 + ph) * rad);
    const y = Math.round(cy + Math.sin(t * fy * 2 + ph * 1.3) * rad * 0.6);
    g.px(x, y, "W");
    if ((step(t, 12) + i) % 2 === 0) {
      g.px(x - 1, y - 1, "w");
      g.px(x + 1, y - 1, "w");
    } else {
      g.px(x - 1, y, "m");
      g.px(x + 1, y, "m");
    }
  }
}

/** Soft dithered bokeh discs (out-of-focus lights) that breathe. */
export function bokeh(g, lights, { t = 0, seed = 4 } = {}) {
  lights.forEach(([x, y, r, key], i) => {
    const breathe = hash(seed, i, step(t, 2)) < 0.15 ? -1 : 0;
    g.ditherEllipse(x, y, r + breathe, r + breathe, key);
  });
}

/** Ground light pool: a dithered ellipse, dimmer at the rim. */
export function lightPool(g, cx, cy, rx, ry, { key = "y", rim = null } = {}) {
  if (rim) g.ditherEllipse(cx, cy, rx + 4, ry + 1, rim);
  g.ditherEllipse(cx, cy, rx, ry, key);
}

// meta: catalogue for the kit gallery (toolkits/pixel-space/tools/kitsheet.mjs); `demo` is
// one small cell showing the asset with its default params at time t.
export const meta = [
  { name: "fx.steam", tags: ["fx", "steam", "smoke", "atmosphere"], params: { t: "s", seed: "int", puffs: "n", period: "s", height: "px", drift: "px" },
    demo: { w: 60, h: 64, draw: (g, t) => (g.rect(0, 0, 60, 64, "N"), steam(g, 30, 60, { t })) } },
  { name: "fx.moths", tags: ["fx", "night", "life"], params: { t: "s", count: "n", radius: "px" }, demo: { w: 40, h: 40, draw: (g, t) => (g.rect(0, 0, 40, 40, "N"), moths(g, 20, 20, { t })) } },
  { name: "fx.bokeh", tags: ["fx", "light", "depth"], params: { lights: "[[x, y, r, key]]", t: "s" },
    demo: { w: 100, h: 56, draw: (g, t) => (g.rect(0, 0, 100, 56, "N"), bokeh(g, [[16, 18, 7, "y"], [44, 36, 9, "v"], [70, 16, 5, "l"], [86, 40, 6, "y"]], { t })) } },
  { name: "fx.lightPool", tags: ["fx", "light"], params: { rx: "px", ry: "px", key: "palette key" }, demo: { w: 90, h: 30, draw: (g) => (g.rect(0, 0, 90, 30, "c"), lightPool(g, 45, 15, 34, 9, { rim: "a" })) } },
];

// ---------------------------------------------------------------------------
// Weather and paper (yugo kit pass): leaves, snow, rain, rain on glass,
// puddle drops, and paper slips that curl into a "?". All particles are
// computed from t and the seed (no state), wrapping inside their area.

const pmodF = (v, m) => ((v % m) + m) % m;
const clamp01F = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const smoothF = (u) => {
  const v = clamp01F(u);
  return v * v * (3 - 2 * v);
};
// A leaf's shade key (a ramp step darker, warm stays warm).
const LEAF_SHADE = { T: "Q", y: "D", Q: "d", D: "d", J: "f", f: "F", Y: "y", O: "o", k: "P", l: "y" };

// Leaf frames: F fill, S shade, "." clear. Small (3x2-ish) for wide shots,
// big (5x3) for near leaves. A tumble cycles 0 -> 1 -> 2 -> 3.
const LEAF_SMALL = [["FF.", ".FS"], ["F", "S"], [".FF", "FS."], ["FFS"]];
const LEAF_BIG = [[".FFF.", "FFFFS", ".SS.."], ["..F", ".FS", "FS."], [".F", "FS", "S."], ["F..", "SF.", ".SF"]];

function leafSprite(g, x, y, frame, fill, shade, flip) {
  const w = frame[0].length;
  for (let r = 0; r < frame.length; r++) {
    for (let c = 0; c < w; c++) {
      const ch = frame[r][flip ? w - 1 - c : c];
      if (ch === "F") g.px(x + c, y + r, fill);
      else if (ch === "S") g.px(x + c, y + r, shade);
    }
  }
}

/**
 * Autumn leaves blowing through `area` [x, y, w, h] (default: the whole
 * surface), wrapping at its edges so the gust never runs out. Each leaf
 * drifts with `wind` (px/s, sign = direction) and sinks at `fall` px/s,
 * flutters on a seeded sine with an occasional eddy loop, and tumbles
 * through four sprite frames at 8-12 fps. `keys` are the fills (shades come
 * from the ramp). `near` 0-1 is the share drawn as big 5x3 leaves (close to
 * the lens). `ground` (a y) adds `skitter` leaves that hop and slide along
 * that line in gusts (a lot, a pavement).
 */
export function leaves(g, { t = 0, seed = 1, count = 14, area = null, wind = 40, fall = 14, keys = ["T", "y", "Q", "D"], near = 0.3, flutter = 1, ground = null, skitter = 0 } = {}) {
  const [ax, ay, aw, ah] = area || [0, 0, g.width, g.height];
  const m = 8;
  const W = aw + 2 * m;
  const H = ah + 2 * m;
  for (let i = 0; i < count; i++) {
    const vx = wind * (0.6 + 0.8 * hash(seed, i, 1));
    const vy = fall * (0.5 + hash(seed, i, 2));
    let x = ax - m + pmodF(t * vx + hash(seed, i, 3) * W, W);
    let y = ay - m + pmodF(t * vy + hash(seed, i, 4) * H, H);
    const ph = hash(seed, i, 5) * 6.28;
    x += Math.sin(t * (1.1 + hash(seed, i, 6)) + ph) * 2 * flutter;
    y += Math.sin(t * (2.3 + hash(seed, i, 7) * 1.5) + ph) * 3 * flutter;
    // an eddy: a small loop every few seconds
    const eddy = Math.sin(t * 0.7 + ph * 2);
    if (eddy > 0.75) {
      const e = (eddy - 0.75) * 4;
      x += Math.cos(t * 6 + ph) * 4 * e;
      y += Math.sin(t * 6 + ph) * 3 * e;
    }
    const big = hash(seed, i, 8) < near;
    const frames = big ? LEAF_BIG : LEAF_SMALL;
    const f = frames[cycle4(t, 7 + hash(seed, i, 9) * 5, hash(seed, i, 10) * 4)];
    const fill = keys[Math.floor(hash(seed, i, 11) * keys.length)];
    leafSprite(g, Math.round(x), Math.round(y), f, fill, LEAF_SHADE[fill] || "d", wind < 0);
  }
  if (ground != null && skitter > 0) {
    for (let i = 0; i < skitter; i++) {
      const vx = wind * 0.45 * (0.6 + 0.8 * hash(seed, i, 21));
      const ph = hash(seed, i, 22) * 6.28;
      // gusty but monotonic travel: d' = vx (1 + 0.7 cos) >= 0.3 vx
      const d = vx * (t + (0.7 * Math.sin(t * 1.3 + ph)) / 1.3) + hash(seed, i, 23) * W;
      const x = ax - m + pmodF(d, W);
      const gust = Math.cos(t * 1.3 + ph) > 0.4;
      const hop = gust ? Math.round(Math.abs(Math.sin(d / 5)) * 2) : 0;
      const fill = keys[Math.floor(hash(seed, i, 24) * keys.length)];
      const f = gust ? LEAF_SMALL[cycle4(t, 10, hash(seed, i, 25) * 4)] : LEAF_SMALL[3];
      leafSprite(g, Math.round(x), Math.round(ground - f.length - hop), f, fill, LEAF_SHADE[fill] || "d", wind < 0);
    }
  }
}

function cycle4(t, rate, phase) {
  return ((Math.floor(t * rate + phase) % 4) + 4) % 4;
}

/**
 * Falling snow in `area` (default: the surface), wrapping. Flakes sit on
 * `layers` depths: far ones are 1 px in `far`, slow and small-swayed; near
 * ones are 1 px `key` then 2x2 blobs (a corner missing, turning at 6 fps)
 * falling faster. `wind` px/s drifts them sideways; `gust` 0-1 adds a slow
 * sideways surge.
 */
export function snow(g, { t = 0, seed = 1, count = 60, area = null, wind = 8, speed = 18, key = "W", far = "h", layers = 3, gust = 0.5 } = {}) {
  const [ax, ay, aw, ah] = area || [0, 0, g.width, g.height];
  const m = 4;
  const W = aw + 2 * m;
  const H = ah + 2 * m;
  const L = Math.max(1, layers);
  for (let i = 0; i < count; i++) {
    const layer = L === 1 ? 0 : Math.floor(hash(seed, i, 1) * L);
    const depth = L === 1 ? 1 : layer / (L - 1); // 0 far .. 1 near
    const sp = speed * (0.45 + 0.75 * depth) * (0.85 + 0.3 * hash(seed, i, 2));
    const ph = hash(seed, i, 3) * 6.28;
    const surge = gust * 10 * Math.sin(t * 0.35 + hash(seed, 9) * 6);
    const x = ax - m + pmodF(t * wind * (0.6 + 0.6 * depth) + surge * (0.5 + depth) + hash(seed, i, 4) * W + Math.sin(t * (0.8 + hash(seed, i, 5)) + ph) * (1 + 2 * depth), W);
    const y = ay - m + pmodF(t * sp + hash(seed, i, 6) * H, H);
    const X = Math.round(x);
    const Y = Math.round(y);
    if (depth < 0.34) g.px(X, Y, far);
    else if (depth < 0.67) g.px(X, Y, key);
    else {
      const c = cycle4(t, 6, hash(seed, i, 7) * 4);
      g.rect(X, Y, 2, 2, key);
      g.px(X + (c & 1), Y + (c >> 1), far);
    }
  }
}

/**
 * Falling rain streaks in `area`: `count` streaks `len` px long, slanted by
 * `angle` (px sideways per px down), at `speed` px/s, on `layers` depths
 * (far ones short, in `far`). `ground` (a y) stops streaks there and throws
 * a 2-pixel splash where each one lands.
 */
export function rain(g, { t = 0, seed = 1, count = 50, area = null, angle = 0.25, speed = 260, len = 6, key = "h", far = "v", layers = 2, ground = null } = {}) {
  const [ax, ay, aw, ah] = area || [0, 0, g.width, g.height];
  const bottom = ground != null ? ground : ay + ah;
  const H = bottom - ay + len;
  const W = aw + Math.abs(angle) * H + 4;
  for (let i = 0; i < count; i++) {
    const depth = layers <= 1 ? 1 : Math.floor(hash(seed, i, 1) * layers) / (layers - 1);
    const sp = speed * (0.6 + 0.4 * depth) * (0.9 + 0.2 * hash(seed, i, 2));
    const ln = Math.max(2, Math.round(len * (0.5 + 0.5 * depth)));
    const fallT = H / sp;
    const k = Math.floor((t + hash(seed, i, 3) * fallT) / fallT); // which drop this streak is now
    const u = pmodF(t + hash(seed, i, 3) * fallT, fallT) * sp; // px fallen
    const x0 = ax - Math.max(0, angle) * H + hash(seed, i, k, 4) * W;
    const y = ay - len + u;
    const x = x0 + angle * u;
    const kk = depth < 0.5 ? far : key;
    const y1 = Math.min(y, bottom);
    if (y1 - ln < bottom) g.line(Math.round(x - angle * ln), Math.round(y1 - ln), Math.round(x - angle * (y - y1)), Math.round(y1), kk);
    if (ground != null && y >= bottom && y < bottom + 3 * (sp / 30)) {
      const sx = Math.round(x0 + angle * (bottom - ay + len));
      g.px(sx - 1, bottom - 1, kk);
      g.px(sx + 1, bottom - 1, kk);
    }
  }
}

/**
 * Rain on a window pane (x, y, w, h): seeded beads that come and go (1 px
 * `key`, bigger ones with a `glint` catch-light), and `runs` rivulets that
 * gather near the top and slide down in stick-slip jerks, wobbling, each
 * leaving a thinning `trail`. Draw it over the view through the glass.
 */
export function rainGlass(g, x, y, w, h, { t = 0, seed = 1, beads = 24, runs = 5, key = "h", trail = "v", glint = "W" } = {}) {
  const gg = g.clip(x, y, w, h);
  for (let i = 0; i < beads; i++) {
    const life = 3 + hash(seed, i, 1) * 5;
    const k = Math.floor((t + hash(seed, i, 2) * life) / life);
    const bx = x + Math.floor(hash(seed, i, k, 3) * w);
    const by = y + Math.floor(hash(seed, i, k, 4) * h);
    if (hash(seed, i, k, 5) < 0.35) {
      gg.rect(bx, by, 2, 2, key);
      gg.px(bx, by, glint);
    } else gg.px(bx, by, key);
  }
  for (let i = 0; i < runs; i++) {
    const per = 3 + hash(seed, i, 11) * 3;
    const k = Math.floor((t + hash(seed, i, 12) * per) / per);
    const u = pmodF(t + hash(seed, i, 12) * per, per) / per;
    const x0 = Math.floor(hash(seed, i, k, 13) * (w - 4)) + 2;
    const y0 = Math.floor(hash(seed, i, k, 14) * h * 0.4);
    // stick-slip: monotonic progress with pauses, accelerating
    const p = clamp01F(u * u * 1.3 + 0.04 * Math.sin(u * Math.PI * 6));
    const head = y0 + p * (h - y0 + 4);
    const wob = (yy) => Math.round(Math.sin(yy / 5 + hash(seed, i, k, 15) * 6) * 1.2 + Math.sin(yy / 2.3 + i) * 0.4);
    for (let yy = y0; yy < head - 2; yy++) {
      const age = (head - yy) / (h + 4);
      if (age > 0.25 && (yy & 1)) continue;
      if (age > 0.55 && (yy & 3)) continue;
      gg.px(x + x0 + wob(yy), y + yy, trail);
    }
    const hx = x + x0 + wob(Math.round(head));
    const hy = y + Math.round(head);
    gg.rect(hx, hy - 2, 2, 3, key);
    gg.px(hx, hy - 2, glint);
  }
}

/**
 * Raindrops landing in puddles: `pools` [[cx, cy, rx, ry], ...]. Each pool
 * takes about `rate` drops a second at seeded spots: a 2-pixel crown, then a
 * flattened ring that widens and thins on a 12 fps step. `reflect` (a key)
 * lays a short light streak in each pool (a lamp's reflection) that breaks
 * up while a ring crosses it.
 */
export function puddles(g, pools, { t = 0, seed = 1, rate = 3, key = "h", ring = "v", reflect = null } = {}) {
  const life = 0.75;
  pools.forEach(([cx, cy, rx, ry], p) => {
    let broken = false;
    const k1 = Math.floor(t * rate);
    for (let k = Math.floor((t - life) * rate) - 1; k <= k1; k++) {
      const tk = (k + hash(seed, p, k, 1)) / rate;
      const a = t - tk;
      if (a < 0 || a >= life) continue;
      const ang = hash(seed, p, k, 2) * 6.28;
      const rr = Math.sqrt(hash(seed, p, k, 3)) * 0.7;
      const dx = Math.round(cx + Math.cos(ang) * rx * rr);
      const dy = Math.round(cy + Math.sin(ang) * ry * rr);
      const s = Math.floor(a * 12);
      if (s === 0) {
        g.px(dx, dy - 1, key);
        g.px(dx - 1, dy - 2, key);
        g.px(dx + 1, dy - 2, key);
        continue;
      }
      const R = 1 + s * 0.85;
      const Ry = Math.max(1, R * Math.min(0.5, ry / Math.max(1, rx)));
      const kk = s < 6 ? key : ring;
      const n = Math.max(6, Math.round(R * 4));
      for (let j = 0; j < n; j++) {
        if (s >= 6 && j % 2) continue;
        const th = (j / n) * 6.28;
        const px = Math.round(dx + Math.cos(th) * R);
        const py = Math.round(dy + Math.sin(th) * Ry);
        if (((px - cx) / rx) ** 2 + ((py - cy) / ry) ** 2 <= 1) g.px(px, py, kk);
      }
      if (Math.abs(dy - cy) <= Ry + 1) broken = true;
    }
    if (reflect) {
      const len = Math.max(2, Math.round(rx * 0.5));
      for (let i = -len; i <= len; i++) {
        if (broken && hash(seed, p, i, step(t, 12)) < 0.45) continue;
        g.px(Math.round(cx + i), Math.round(cy), reflect);
      }
    }
  });
}

// Paper slip sprites by orientation: W paper, w shade, m print line. Two
// sizes: 5x3 slips, and 7x4 for a "?" 80 px or taller.
const SLIP_S = {
  h: ["WWWWW", "WmmmW", "wwwww"],
  v: ["WWw", "WmW", "WmW", "WmW", "Www"],
  d1: ["...WW", "..WWw", ".WmW.", "WWw..", "Ww..."], // "/"
  d2: ["WW...", "wWW..", ".WmW.", "..wWW", "...wW"], // "\\"
  e: ["Wwwww"],
};
const SLIP_L = {
  h: ["WWWWWWW", "WmmmmWW", "WmmWWWW", "wwwwwww"],
  v: ["WWWw", "WmmW", "WmWW", "WmmW", "WmWW", "WWWW", "Wwww"],
  d1: ["....WWW", "...WWmw", "..WWmW.", ".WWmW..", "WWmW...", "WWw....", "ww....."],
  d2: ["WWW....", "wmWW...", ".WmWW..", "..WmWW.", "...WmWW", "....wWW", ".....ww"],
  e: ["WWwwwww"],
};
const SLIP_ORDER = ["h", "d1", "v", "d2"];
const SLIP_FLUTTER = ["h", "d1", "e", "d2"];

function slipSprite(g, cx, cy, kind, glint, big, shadow) {
  const s = (big ? SLIP_L : SLIP_S)[kind];
  const ox = Math.round(cx - s[0].length / 2);
  const oy = Math.round(cy - s.length / 2);
  for (let r = 0; r < s.length; r++) {
    for (let c = 0; c < s[r].length; c++) {
      const ch = s[r][c];
      if (ch === ".") continue;
      if (shadow) g.px(ox + c + 1, oy + r + 1, shadow);
      else g.px(ox + c, oy + r, ch === "w" && glint ? "Y" : ch === "W" && glint === 2 ? "l" : ch);
    }
  }
}

/** Points along a "?" of height `size` centred on (0, 0): the hook, the stem, then the dot. */
function questionPath(size) {
  const r = size * 0.24;
  const cy = -size * 0.2;
  const pts = [];
  for (let a = 168; a <= 420; a += 6) {
    const th = (a * Math.PI) / 180;
    pts.push([Math.cos(th) * r, cy + Math.sin(th) * r]);
  }
  const [ex, ey] = pts[pts.length - 1];
  const sx = 0;
  const sy = cy + r + size * 0.04;
  for (let u = 0.1; u <= 1; u += 0.1) pts.push([ex + (sx - ex) * u, ey + (sy - ey) * u]);
  for (let u = 0.1; u <= 1; u += 0.1) pts.push([sx, sy + size * 0.18 * u]);
  const cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  return { pts, cum, len: cum[cum.length - 1], dot: [0, sy + size * 0.18 + size * 0.17] };
}

function alongQ(q, s) {
  let i = 1;
  while (i < q.cum.length - 1 && q.cum[i] < s) i++;
  const a = q.pts[i - 1];
  const b = q.pts[i];
  const f = (s - q.cum[i - 1]) / (q.cum[i] - q.cum[i - 1] || 1);
  return { x: a[0] + (b[0] - a[0]) * f, y: a[1] + (b[1] - a[1]) * f, ang: Math.atan2(b[1] - a[1], b[0] - a[0]) };
}

/**
 * Paper slips (order slips, joke slips) that flutter in and curl into a big
 * "?" centred on (cx, cy), `size` px tall. Three 0-1 progress values, each
 * staggered per slip (the caller eases them on cues):
 *   enter    the slips blow in from `from` [x, y] (default off the left
 *            edge) into a loose swirl round the "?"
 *   form     each slip leaves the swirl and locks into place along the "?",
 *            from the hook's tip to the dot, turning to the stroke's angle
 *   scatter  they lift and fly up out of frame (keep a dive path clear)
 * Formed, the "?" bobs a pixel and single slips stir. `glint` 0-1 runs a warm
 * catch-light (`Y` edges) along the stroke. Slips are 5x3 paper (W/w with a
 * print line) whatever the size; `count` defaults to fill the stroke.
 * paper "card": fewer, bigger slips (8x5 with a K outline, a fold crease and
 * a print line, at any angle, tumbling edge-on in flight) so the "?" reads
 * as paper at a distance; the default "slip" is unchanged.
 */
export function slips(g, cx, cy, { t = 0, seed = 1, size = 48, count = null, enter = 1, form = 0, scatter = 0, from = null, glint = null, shadow = "K", paper = "slip" } = {}) {
  const q = questionPath(size);
  const big = size >= 80;
  const card = paper === "card";
  const n = count ?? (card ? Math.max(8, Math.round(q.len / 6.5) + 1) : Math.max(8, Math.round(q.len / (big ? 3.6 : 2.8)) + 1));
  const [fx, fy] = from || [cx - 260, cy + size * 0.2];
  const bob = Math.round(Math.sin(t * 1.7) * 0.6);
  const out = [];
  for (let i = 0; i < n; i++) {
    const dot = i === n - 1;
    const k = n > 1 ? i / (n - 1) : 0;
    const tgt = dot ? { x: q.dot[0], y: q.dot[1], ang: 0 } : alongQ(q, (i / (n - 2 || 1)) * q.len);
    // slips overlap in a loose pile: a pixel or two off the stroke
    const jit = dot ? 0 : (hash(seed, i, 20) - 0.5) * (card ? 2.4 : big ? 4 : 3);
    tgt.x += -Math.sin(tgt.ang) * jit;
    tgt.y += Math.cos(tgt.ang) * jit;
    const ph = hash(seed, i, 1) * 6.28;
    // swirl position round the "?"
    const R = size * (0.35 + 0.3 * hash(seed, i, 2));
    const w = 1.2 + hash(seed, i, 3) * 0.8;
    const sw = { x: cx + Math.cos(t * w + ph) * R, y: cy + Math.sin(t * w * 1.3 + ph) * R * 0.55 };
    // entry: from the left, along a lifting curve, staggered
    const e = smoothF(enter * 1.6 - hash(seed, i, 4) * 0.6);
    const sx = fx + (hash(seed, i, 5) - 0.5) * 30;
    const sy = fy + (hash(seed, i, 6) - 0.5) * size * 0.6;
    const lift = Math.sin(e * Math.PI) * size * 0.4;
    let x = sx + (sw.x - sx) * e;
    let y = sy + (sw.y - sy) * e - lift;
    // form: into the stroke, hook tip first
    const f = smoothF(form * 1.7 - k * 0.7);
    const tx = cx + tgt.x;
    const ty = cy + tgt.y + bob;
    x += (tx - x) * f;
    y += (ty - y) * f;
    // scatter: up and away
    const s = smoothF(scatter * 1.5 - hash(seed, i, 7) * 0.5);
    if (s > 0) {
      x += (hash(seed, i, 8) - 0.5) * size * 2.4 * s;
      y -= s * s * (cy + size + 60);
    }
    if (e <= 0 && f <= 0) continue;
    let kind;
    if (f >= 1 && s <= 0) {
      if (dot) kind = "h";
      else {
        const a = (((tgt.ang * 180) / Math.PI) % 180 + 180) % 180;
        // most slips follow the stroke; a few lie a step askew, like a pile
        const skew = hash(seed, i, 21) < 0.25 ? (hash(seed, i, 22) < 0.5 ? -1 : 1) : 0;
        kind = SLIP_ORDER[(Math.round(a / 45) + skew + 4) % 4];
      }
      // a slip stirs now and then
      if (hash(seed, i, step(t, 3)) < 0.05) kind = SLIP_FLUTTER[cycle4(t, 10, i)];
    } else kind = SLIP_FLUTTER[cycle4(t, 9 + hash(seed, i, 9) * 4, i)];
    let lit = 0;
    if (glint != null && f >= 1) {
      const d = Math.abs(k - glint * 1.2 + 0.1);
      lit = d < 0.05 ? 2 : d < 0.12 ? 1 : 0;
    }
    if (card) {
      // cards: any angle; formed they lie along the stroke (a few askew),
      // flying they tumble (spin, and flip edge-on through `squash`)
      let ang;
      let squash = 1;
      if (f >= 1 && s <= 0) {
        ang = dot ? 0.35 : tgt.ang + (hash(seed, i, 21) < 0.25 ? (hash(seed, i, 22) - 0.5) * 0.9 : 0);
        if (hash(seed, i, step(t, 3)) < 0.05) squash = [1, 0.6, 0.3, 0.6][cycle4(t, 10, i)];
      } else {
        const rate = 2 + hash(seed, i, 9) * 2.5;
        ang = ph + t * rate * 0.6;
        squash = Math.max(0.25, Math.abs(Math.cos(t * rate + ph * 2)));
        // settling: blend toward the stroke angle as the slip locks in
        if (f > 0) ang += ((dot ? 0.35 : tgt.ang) - ang) * f;
      }
      out.push([x, y, ang, lit, Math.round(squash * 8) / 8]);
    } else out.push([x, y, kind, lit]);
  }
  if (card) {
    if (shadow) for (const [x, y, ang, , sq] of out) cardSlip(g, x + 1, y + 1, ang, sq, 0, shadow);
    for (const [x, y, ang, lit, sq] of out) cardSlip(g, x, y, ang, sq, lit, null);
    return;
  }
  if (shadow) for (const [x, y, kind] of out) slipSprite(g, x, y, kind, 0, big, shadow);
  for (const [x, y, kind, lit] of out) slipSprite(g, x, y, kind, lit, big, null);
}

// Card slips (slips paper "card"): a 8x5 paper slip with a K outline, folded
// across the middle (W half, w half, an h crease) and a printed m line,
// rasterised at any angle; squash < 1 narrows it toward edge-on.
const CARD_CACHE = new Map();
function cardRows(ang, squash) {
  const qa = Math.round((((ang % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)) / (Math.PI / 16)) % 32;
  const key = `${qa}|${squash}`;
  if (CARD_CACHE.has(key)) return CARD_CACHE.get(key);
  const a = (qa * Math.PI) / 16;
  const ca = Math.cos(a);
  const sa = Math.sin(a);
  const hw = Math.max(0.7, 4 * squash);
  const hh = 2.5;
  const Rr = 6;
  const N = Rr * 2 + 1;
  const inside = (x, y) => {
    const dx = x - Rr;
    const dy = y - Rr;
    const u = dx * ca + dy * sa;
    const v = -dx * sa + dy * ca;
    return Math.abs(u) <= hw && Math.abs(v) <= hh ? [u, v] : null;
  };
  const rows = [];
  for (let y = 0; y < N; y++) {
    let r = "";
    for (let x = 0; x < N; x++) {
      const p = inside(x, y);
      if (p) {
        const [u, v] = p;
        if (Math.abs(u) < 0.5 && hw > 2) r += "h";
        else if (u > 0) r += "w";
        else if (Math.abs(v) < 0.6 && u < -1 && u > -hw + 1) r += "m";
        else r += "W";
      } else if (inside(x - 1, y) || inside(x + 1, y) || inside(x, y - 1) || inside(x, y + 1)) r += "K";
      else r += ".";
    }
    rows.push(r);
  }
  CARD_CACHE.set(key, rows);
  return rows;
}

function cardSlip(g, cx, cy, ang, squash, glint, shadow) {
  const rows = cardRows(ang, squash);
  const ox = Math.round(cx) - 6;
  const oy = Math.round(cy) - 6;
  for (let r = 0; r < rows.length; r++) {
    for (let c = 0; c < rows[r].length; c++) {
      const ch = rows[r][c];
      if (ch === ".") continue;
      if (shadow) {
        if (ch !== "K") g.px(ox + c, oy + r, shadow);
      } else g.px(ox + c, oy + r, glint && ch === "K" ? "Y" : glint === 2 && ch === "W" ? "l" : glint && ch === "w" ? "Y" : ch);
    }
  }
}


meta.push(
  { name: "fx.leaves", tags: ["fx", "weather", "autumn", "leaves", "wind"], params: { t: "s", seed: "int", count: "n", area: "[x, y, w, h]", wind: "px/s", fall: "px/s", keys: "[keys]", near: "0-1", flutter: "n", ground: "y", skitter: "n" },
    demo: { w: 120, h: 60, draw: (g, t) => { g.rect(0, 0, 120, 48, "B"); g.rect(0, 48, 120, 12, "c"); leaves(g, { t, count: 16, area: [0, 0, 120, 46], ground: 56, skitter: 4 }); } } },
  { name: "fx.snow", tags: ["fx", "weather", "winter", "snow"], params: { t: "s", seed: "int", count: "n", area: "[x, y, w, h]", wind: "px/s", speed: "px/s", key: "key", far: "key", layers: "n", gust: "0-1" },
    demo: { w: 100, h: 60, draw: (g, t) => { g.rect(0, 0, 100, 60, "N"); g.rect(0, 30, 100, 30, "B"); snow(g, { t, count: 70 }); } } },
  { name: "fx.rain", tags: ["fx", "weather", "rain"], params: { t: "s", seed: "int", count: "n", area: "[x, y, w, h]", angle: "px/px", speed: "px/s", len: "px", key: "key", far: "key", layers: "n", ground: "y" },
    demo: { w: 100, h: 60, draw: (g, t) => { g.rect(0, 0, 100, 50, "B"); g.rect(0, 50, 100, 10, "a"); rain(g, { t, count: 40, ground: 52 }); } } },
  { name: "fx.rainGlass", tags: ["fx", "weather", "rain", "window", "glass"], params: { x: "px", y: "px", w: "px", h: "px", t: "s", seed: "int", beads: "n", runs: "n", key: "key", trail: "key", glint: "key" },
    demo: { w: 80, h: 70, draw: (g, t) => { g.rect(0, 0, 80, 70, "d"); g.rect(6, 6, 68, 58, "B"); g.rect(6, 46, 68, 18, "u"); rainGlass(g, 6, 6, 68, 58, { t }); } } },
  { name: "fx.puddles", tags: ["fx", "weather", "rain", "puddle", "reflection"], params: { pools: "[[cx, cy, rx, ry]]", t: "s", seed: "int", rate: "drops/s", key: "key", ring: "key", reflect: "key | null" },
    demo: { w: 100, h: 36, draw: (g, t) => { g.rect(0, 0, 100, 36, "c"); const pools = [[28, 18, 20, 6], [74, 24, 16, 5]]; pools.forEach(([x, y, rx, ry]) => g.ellipse(x, y, rx, ry, "a")); puddles(g, pools, { t, rate: 4, reflect: "y" }); } } },
  { name: "fx.slips", tags: ["fx", "paper", "question", "metaphor"], params: { cx: "px", cy: "px", t: "s", seed: "int", size: "px", count: "n", enter: "0-1", form: "0-1", scatter: "0-1", from: "[x, y]", glint: "0-1 | null", shadow: "key | null", paper: "slip | card" },
    demo: { w: 140, h: 80, draw: (g, t) => { g.rect(0, 0, 140, 80, "N"); g.rect(0, 50, 140, 30, "B"); const u = t % 3; slips(g, 70, 40, { t, size: 52, from: [-30, 50], enter: Math.min(1, u * 1.2), form: Math.max(0, Math.min(1, (u - 0.9) * 1.2)), glint: u > 2.2 ? (u - 2.2) / 0.8 : null }); } } },
);

// ---------------------------------------------------------------------------
// Dust and fog (stage kit pass, films/lab/midterms): dust motes drifting in
// light (maskable to a beam or a pool, and a pour from the joists), and a
// rolling fog flat in ordered dither. Both pure functions of t and the seed.

import { noise1 as noise1D } from "../runtime/rng.js";
import { BAYER8 as BAYER8D } from "../runtime/bayer.js";

const pmodD = (v, m) => ((v % m) + m) % m;

/**
 * Dust motes drifting in light. Plan: 1 px motes in `area` [x, y, w, h]
 * (default the surface), each drifting on its own slow current (`drift`
 * px/s sideways, `fall` px/s down, a noise wander), wrapping inside the
 * area; they twinkle as they turn: bright `key`, dim `dim`, or edge-on
 * (skipped) on a 5 fps step; a few near the lens show as a 2 px fleck.
 * `mask(x, y)` keeps only motes inside light (a beam's cone, a pool).
 * `pour: { x, w, y, to, amount 0-1 }` adds a sheet of dust falling from a
 * joist (x..x+w from y to `to`), with streaks for the fast grains.
 */
export function dust(g, { area = null, mask = null, count = 24, t = 0, seed = 1, key = "l", dim = "y", drift = 2.5, fall = 1.2, twinkle = 0.4, near = 0.08, pour = null } = {}) {
  const [ax, ay, aw, ah] = area || [0, 0, g.width, g.height];
  for (let i = 0; i < count; i++) {
    const vx = drift * (hash(seed, i, 1) - 0.5) * 2;
    const vy = fall * (0.3 + hash(seed, i, 2));
    const x = Math.round(ax + pmodD(hash(seed, i, 3) * aw + t * vx + noise1D(seed + i, t * 0.35) * 5, aw));
    const y = Math.round(ay + pmodD(hash(seed, i, 4) * ah + t * vy + noise1D(seed + 97 + i, t * 0.3) * 3, ah));
    if (mask && !mask(x, y)) continue;
    const tw = hash(seed, i, Math.floor(t * 5 + hash(seed, i, 5) * 5));
    if (tw < twinkle * 0.3) continue;
    const k = tw < twinkle ? dim : key;
    g.px(x, y, k);
    if (hash(seed, i, 6) < near && tw > 0.6) g.px(x + 1, y, dim);
  }
  if (pour && (pour.amount ?? 1) > 0) {
    const { x: px0, w: pw = 6, y: py0, to } = pour;
    const amt = Math.max(0, Math.min(1, pour.amount ?? 1));
    const H = Math.max(4, to - py0);
    const n = Math.round(amt * Math.max(10, pw * H * 0.08));
    for (let j = 0; j < n; j++) {
      const v = 55 + hash(seed, j, 11) * 70;
      const fy = pmodD(t * v + hash(seed, j, 12) * H, H);
      const spread = 1 + (fy / H) * 0.6; // the sheet widens a little as it falls
      const fx = Math.round(px0 + pw / 2 + (hash(seed, j, 13) - 0.5) * pw * spread + Math.sin(t * 2 + j) * 0.6);
      const yy = Math.round(py0 + fy);
      if (mask && !mask(fx, yy)) continue;
      if (v > 105) g.rect(fx, yy - 1, 1, 2, dim);
      else g.px(fx, yy, hash(seed, j, 14) < 0.6 ? key : dim);
    }
  }
}

/**
 * A rolling fog flat in `area` [x, y, w, h] (default the lower half of the
 * surface). Plan: `bands` layers of ordered-dither haze (never alpha), back
 * to front, each with a soft rolling top edge (two octaves of value noise)
 * that drifts sideways at its own speed (`speed` px/s, nearer bands faster),
 * thickening from nothing at its edge to `density` (0-1; keep it at 0.5 or
 * under so the world shows through) over `ramp` px. Back bands draw in
 * `shade` (default `key`), front bands in `key`. Draw it in front of what it
 * should veil and behind any text.
 */
export function fog(g, { area = null, t = 0, seed = 1, density = 0.3, key = "p", shade = null, speed = 5, bands = 3, amp = 6, scale = 40, ramp = 10 } = {}) {
  const [ax, ay, aw, ah] = area || [0, Math.round(g.height / 2), g.width, Math.round(g.height / 2)];
  const x0 = Math.round(ax);
  const y1 = Math.round(ay + ah);
  for (let b = 0; b < bands; b++) {
    const front = bands === 1 ? 1 : b / (bands - 1);
    const kk = front < 0.5 && shade ? shade : key;
    const d = Math.min(0.75, density * (0.45 + 0.55 * front));
    const base = ay + (b / bands) * ah * 0.45;
    const v = speed * (0.6 + front * 0.8) * (b % 2 ? -1 : 1);
    for (let c = 0; c < Math.round(aw); c++) {
      const X = x0 + c;
      const e = base + noise1D(seed + b * 7, (X + t * v) / scale) * amp + noise1D(seed + b * 13, (X - t * v * 0.4) / (scale * 0.35)) * amp * 0.35;
      const top = Math.max(Math.round(ay), Math.round(e));
      for (let Y = top; Y < y1; Y++) {
        const u = Math.min(1, (Y - e) / ramp);
        const lvl = d * u * u * 64;
        if (BAYER8D[(((Y + b * 3) & 7) << 3) | ((X + b * 5) & 7)] < lvl) g.px(X, Y, kk);
      }
    }
  }
}

meta.push(
  { name: "fx.dust", tags: ["fx", "dust", "light", "atmosphere", "beam"], params: { area: "[x, y, w, h]", mask: "fn(x, y) -> bool", count: "n", t: "s", seed: "int", key: "key", dim: "key", drift: "px/s", fall: "px/s", twinkle: "0-1", near: "0-1", pour: "{ x, w, y, to, amount }" },
    demo: { w: 120, h: 70, draw: (g, t) => { g.rect(0, 0, 120, 70, "K"); g.ditherEllipse(40, 35, 30, 26, "a"); dust(g, { area: [10, 6, 60, 58], mask: (x, y) => ((x - 40) / 30) ** 2 + ((y - 35) / 26) ** 2 < 1, count: 30, t }); g.rect(76, 4, 40, 3, "d"); dust(g, { count: 0, t, pour: { x: 92, w: 6, y: 7, to: 66, amount: 0.5 + 0.5 * Math.sin(t * 2) ** 2 } }); } } },
  { name: "fx.fog", tags: ["fx", "fog", "atmosphere", "weather", "night"], params: { area: "[x, y, w, h]", t: "s", seed: "int", density: "0-1", key: "key", shade: "key", speed: "px/s", bands: "n", amp: "px", scale: "px", ramp: "px" },
    demo: { w: 160, h: 70, draw: (g, t) => { g.rect(0, 0, 160, 70, "N"); g.rect(0, 40, 160, 30, "S"); for (let i = 0; i < 6; i++) g.rect(10 + i * 26, 30 - (i % 3) * 6, 12, 40, "n"); fog(g, { area: [0, 22, 160, 48], t, density: 0.3, shade: "q" }); } } },
);
