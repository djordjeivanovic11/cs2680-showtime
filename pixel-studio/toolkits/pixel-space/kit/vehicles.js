// Vehicles. Wheels turn by distance travelled (no sliding), lights glow.

import { hash } from "../runtime/rng.js";
import { step, cycle } from "../runtime/clock.js";
import { Framebuffer } from "../runtime/framebuffer.js";
import { Surface } from "../runtime/surface.js";
/**
 * Side-view city bus facing left, 76x34 with its top-left at (x, y).
 * o: { beam, doorOpen, letter, travel (px driven, turns the wheels), livery: [stripe, dark] }
 */
export function busSide(g, x, y, o = {}) {
  const L = 76;
  const H = 34;
  const [stripe, dark] = o.livery || ["G", "t"];
  if (o.beam) {
    for (let i = 0; i < 30; i++) {
      const spread = Math.floor(i / 3);
      g.dither(x - 1 - i, y + 22 - Math.floor(spread / 2), 1, 3 + spread, "l", ".");
    }
    g.ditherEllipse(x - 34, y + 34, 16, 2, "y");
  }
  g.rect(x + 2, y, L - 4, 1, "K");
  g.rect(x + 1, y + 1, L - 2, 1, "K");
  g.rect(x, y + 2, L, H - 7, "K");
  g.rect(x + 2, y + 1, L - 4, 1, "W");
  g.rect(x + 1, y + 2, L - 2, H - 9, "b");
  g.rect(x + 2, y + 2, L - 4, 1, "W");
  g.box(x + L - 30, y - 3, 18, 4, { fill: "m", border: "K" });
  g.rect(x + 1, y + 4, 8, 15, "K");
  g.rect(x + 2, y + 5, 6, 13, "n");
  g.line(x + 3, y + 15, x + 6, y + 6, "v");
  g.rect(x + 2, y + 5, 6, 2, "K");
  g.rect(x + 3, y + 5, 4, 1, "Y");
  const winTop = y + 5;
  for (let wx = x + 22; wx + 10 <= x + L - 3; wx += 13) {
    g.rect(wx, winTop, 11, 11, "K");
    g.rect(wx + 1, winTop + 1, 9, 9, "y");
    g.rect(wx + 1, winTop + 1, 9, 2, "l");
    if (((wx - x) / 13) % 2 < 1) {
      g.rect(wx + 3, winTop + 5, 3, 3, "u");
      g.rect(wx + 2, winTop + 8, 5, 2, "u");
    }
  }
  g.rect(x + 10, y + 4, 10, 23, "K");
  if (o.doorOpen) {
    g.rect(x + 11, y + 5, 8, 21, "a");
    g.rect(x + 11, y + 23, 8, 2, "Y");
  } else {
    g.rect(x + 11, y + 5, 3, 21, "n");
    g.rect(x + 16, y + 5, 3, 21, "n");
    g.rect(x + 11, y + 5, 3, 1, "v");
    g.rect(x + 16, y + 5, 3, 1, "v");
  }
  g.rect(x + 1, y + 18, L - 2, 3, stripe);
  g.rect(x + 21, y + 21, L - 22, 1, dark);
  g.rect(x + 1, y + H - 8, L - 2, 1, dark);
  g.rect(x + 1, y + 21, 3, 3, "Y");
  g.rect(x + L - 3, y + 20, 2, 4, "R");
  // Wheels: a hub highlight steps around the rim as the bus moves.
  const spoke = [[0, -2], [2, 0], [0, 2], [-2, 0]][Math.floor((o.travel || 0) / 3) & 3];
  for (const cx of [x + 15, x + L - 15]) {
    g.ellipse(cx, y + H - 6, 7, 6, "K");
    g.ellipse(cx, y + H - 5, 5, 5, "K");
    g.ellipse(cx, y + H - 5, 3, 3, "m");
    g.rect(cx - 1, y + H - 6, 2, 2, "w");
    g.px(cx + spoke[0] - (spoke[0] > 0 ? 1 : 0), y + H - 6 + spoke[1] - (spoke[1] > 0 ? 0 : 0), "W");
  }
  g.rect(x + 22, y + 1, 22, 4, "K");
  for (let i = 0; i < 9; i++) g.px(x + 24 + i * 2, y + 2 + (i % 2), "Y");
  if (o.letter) {
    g.ellipse(x + 59, y + 24.5, 6.5, 5.5, "K");
    g.ellipse(x + 59, y + 24.5, 5.5, 4.5, "W");
    g.text(o.letter, x + 59, y + 21, { font: "silkscreen", color: "K", align: "center" });
  }
}

/** Map badge for a vehicle on a route map, 22x16, with a centred letter. */
export function busBadge(g, x, y, { letter = null, ring = null } = {}) {
  g.rect(x + 1, y, 20, 16, "K");
  g.rect(x, y + 1, 22, 14, "K");
  g.rect(x + 1, y + 1, 20, 14, "b");
  g.rect(x + 1, y + 1, 20, 1, "W");
  g.rect(x + 1, y + 12, 20, 3, "G");
  g.rect(x + 1, y + 14, 20, 1, "t");
  if (ring) g.frame(x - 2, y - 2, 26, 20, ring);
  if (letter) g.text(letter, x + 11, y + 3, { font: "silkscreen", color: "K", align: "center" });
}


// ---------------------------------------------------------------------------
// Cars: one renderer for every small car in the kit. Each model is described
// in metres (side profile from the rear bumper, y up from the ground) and is
// rasterised natively at the requested scale (px per metre), so a car at
// 11 px/m and the same car at 66 px/m share proportions but each is drawn
// pixel by pixel at its own size (never a zoomed sprite). Static parts are
// memoised per (model, view, scale, look); wheels, lamps, heater lines, frost,
// bob and exhaust are drawn per call from t / travel.
//
// Keys: body / shade / light (the hero uses H / E / e), glass u (side) and
// a (rear, dark interior), reflections v, rubber and outline K, trim m / w,
// tail lamps r (off) / R (lit), headlamps w / l, heater lines E (off) / x (on),
// frost h / W. No badge, logo or lettering is ever drawn on a car.


const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const ease = (u) => u * u * (3 - 2 * u);

/** Car models in metres: x from the rear bumper, y up from the ground. */
export const CAR_MODELS = {
  // The small boxy 1980s three-door hatchback (3.49 x 1.55 x 1.39 m, 2.15 m wheelbase).
  classic: {
    L: 3.49, H: 1.39, W: 1.55, R: 0.275, axles: [0.64, 2.79], crease: 0.5, belt: 0.92, inset: 0.09,
    lower: [[0.04, 0.22], [0, 0.32], [0, 0.86], [0.08, 0.92], [2.55, 0.94], [3.38, 0.86], [3.49, 0.78], [3.49, 0.32], [3.43, 0.22]],
    cabin: [[0.08, 0.91], [0.24, 1.32], [0.4, 1.39], [1.95, 1.39], [2.6, 0.93]],
    windshield: 3,
    glass: [
      [[0.4, 0.97], [1.18, 0.97], [1.18, 1.31], [0.56, 1.31]],
      [[1.29, 0.97], [2.44, 0.97], [1.9, 1.31], [1.29, 1.31]],
    ],
    seams: [[1.25, 0.24, 1.36], [2.58, 0.26, 0.93]],
    handle: [1.4, 0.8],
    bumpers: [0.3, 0.41, 0.22, 0.3],
    tail: [0, 0.55, 0.07, 0.75],
    head: [3.42, 0.6, 3.49, 0.76],
    pipe: 0.3,
    // rear view (x from the centre line)
    rear: { shoulder: 0.82, ghTop: 0.6, win: [0.85, 1.34], pillar: 0.075, lamp: [0.5, 0.75, 0.5, 0.71], plate: [0.24, 0.47, 0.61], hatch: 0.6, bumper: [0.28, 0.41] },
  },
  // A rival small car: 4.0 m, lower, with a raked hatch.
  rival: {
    L: 4.0, H: 1.33, W: 1.6, R: 0.29, axles: [0.78, 3.16], crease: 0.5, belt: 0.88, inset: 0.1,
    lower: [[0.05, 0.22], [0, 0.32], [0, 0.85], [0.1, 0.89], [3.0, 0.9], [3.88, 0.8], [4.0, 0.72], [4.0, 0.32], [3.93, 0.22]],
    cabin: [[0.1, 0.88], [0.62, 1.3], [0.82, 1.33], [2.32, 1.33], [3.0, 0.89]],
    windshield: 3,
    glass: [
      [[0.72, 0.93], [1.46, 0.93], [1.46, 1.27], [0.98, 1.27]],
      [[1.57, 0.93], [2.86, 0.93], [2.3, 1.27], [1.57, 1.27]],
    ],
    seams: [[1.51, 0.24, 1.3], [2.95, 0.26, 0.9]],
    handle: [1.66, 0.79],
    bumpers: [0.3, 0.41, 0.22, 0.3],
    tail: [0, 0.55, 0.06, 0.73],
    head: [3.9, 0.58, 4.0, 0.7],
    pipe: 0.35,
    rear: { shoulder: 0.8, ghTop: 0.58, win: [0.86, 1.27], pillar: 0.1, lamp: [0.46, 0.78, 0.5, 0.68], plate: [0.24, 0.46, 0.6], hatch: 0.58, bumper: [0.28, 0.41] },
  },
  // A newer, rounder small hatchback (the 2000s car): long raked windscreen.
  modern: {
    L: 3.8, H: 1.48, W: 1.66, R: 0.3, axles: [0.62, 3.08], crease: 0.48, belt: 0.95, inset: 0.12,
    lower: [[0.08, 0.22], [0, 0.36], [0.01, 0.9], [0.1, 0.96], [2.7, 0.98], [3.5, 0.86], [3.74, 0.74], [3.8, 0.58], [3.78, 0.36], [3.64, 0.22]],
    cabin: [[0.1, 0.95], [0.17, 1.3], [0.32, 1.44], [0.55, 1.48], [1.9, 1.48], [2.12, 1.45], [2.82, 0.97]],
    windshield: 5,
    glass: [
      [[0.36, 1.0], [1.24, 1.0], [1.24, 1.38], [0.48, 1.38]],
      [[1.35, 1.0], [2.66, 1.0], [2.08, 1.39], [1.35, 1.39]],
    ],
    seams: [[1.3, 0.24, 1.44], [2.78, 0.26, 0.98]],
    handle: [1.46, 0.86],
    bumpers: [0.28, 0.44, 0.0, 0.0],
    tail: [0, 0.74, 0.08, 0.92],
    head: [3.6, 0.68, 3.78, 0.8],
    pipe: 0.32,
    rear: { shoulder: 0.88, ghTop: 0.6, win: [0.93, 1.38], pillar: 0.12, lamp: [0.52, 0.8, 0.72, 0.92], plate: [0.26, 0.48, 0.62], hatch: 0.62, bumper: [0.26, 0.44] },
  },
  // A 5.4 m 1980s American full-size sedan: long hood, square trunk.
  sedan: {
    L: 5.4, H: 1.42, W: 1.95, R: 0.33, axles: [1.24, 4.2], crease: 0.55, belt: 0.98, inset: 0.14,
    lower: [[0.08, 0.24], [0, 0.36], [0, 0.95], [0.05, 0.99], [3.6, 1.0], [5.3, 0.92], [5.4, 0.88], [5.4, 0.36], [5.32, 0.24]],
    cabin: [[1.12, 0.99], [1.62, 1.4], [3.0, 1.42], [3.64, 1.0]],
    windshield: 2,
    glass: [
      [[1.42, 1.03], [2.25, 1.03], [2.25, 1.35], [1.72, 1.35]],
      [[2.35, 1.03], [3.48, 1.03], [3.02, 1.35], [2.35, 1.35]],
    ],
    seams: [[2.3, 0.26, 1.38], [3.62, 0.27, 1.0], [1.4, 0.26, 0.98]],
    handle: [2.42, 0.86],
    bumpers: [0.3, 0.46, 0.3, 0.3],
    tail: [0, 0.6, 0.06, 0.88],
    head: [5.34, 0.66, 5.4, 0.84],
    pipe: 0.5,
    rear: { shoulder: 0.96, ghTop: 0.7, win: [1.02, 1.36], pillar: 0.14, lamp: [0.42, 0.92, 0.6, 0.86], plate: [0.25, 0.5, 0.66], hatch: 0.0, bumper: [0.28, 0.46] },
  },
  // A small rounded 1950s two-door saloon (3.75 x 1.45 x 1.47 m, 2.34 m
  // wheelbase): domed roof, a short sloping tail, a round-shouldered nose,
  // chrome bumpers, round lamps. Generic (no maker's grille or badge).
  fifties: {
    L: 3.75, H: 1.5, W: 1.45, R: 0.3, axles: [0.68, 3.02], crease: 0.5, belt: 0.9, inset: 0.13, lines: 0,
    lower: [[0.1, 0.22], [0.02, 0.3], [0, 0.45], [0.04, 0.6], [0.14, 0.72], [0.3, 0.82], [0.55, 0.88], [0.85, 0.9], [2.75, 0.92], [3.15, 0.89], [3.45, 0.82], [3.62, 0.72], [3.72, 0.58], [3.75, 0.42], [3.72, 0.3], [3.64, 0.22]],
    cabin: [[0.75, 0.89], [0.95, 1.15], [1.12, 1.33], [1.32, 1.44], [1.55, 1.5], [2.05, 1.5], [2.22, 1.46], [2.76, 0.92]],
    windshield: 6,
    glass: [
      [[1.05, 0.97], [1.6, 0.97], [1.6, 1.41], [1.38, 1.41], [1.16, 1.26], [1.08, 1.12]],
      [[1.72, 0.97], [2.62, 0.97], [2.18, 1.42], [1.72, 1.42]],
    ],
    seams: [[1.66, 0.26, 1.44], [2.68, 0.3, 0.92]],
    handle: [1.8, 0.8],
    bumpers: [0.26, 0.38, 0.26, 0.24],
    tail: [0, 0.52, 0.06, 0.66],
    head: [3.66, 0.58, 3.75, 0.7],
    pipe: 0.28,
    rear: { shoulder: 0.82, ghTop: 0.48, win: [0.98, 1.4], pillar: 0.14, lamp: [0.5, 0.62, 0.52, 0.66], plate: [0.2, 0.42, 0.56], hatch: 0.0, bumper: [0.26, 0.38] },
  },
};

// --- grid helpers ----------------------------------------------------------

function grid(w, h) {
  return { w, h, k: new Array(w * h).fill(null) };
}
const gget = (G, i, j) => (i >= 0 && j >= 0 && i < G.w && j < G.h ? G.k[j * G.w + i] : null);
const gset = (G, i, j, key) => {
  if (i >= 0 && j >= 0 && i < G.w && j < G.h) G.k[j * G.w + i] = key;
};
function insidePoly(pts, x, y) {
  let hit = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i];
    const [xj, yj] = pts[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) hit = !hit;
  }
  return hit;
}
/** Fill a polygon given in pixel coordinates (pixel centres inside). */
function gpoly(G, pts, key, mask = null) {
  let y0 = Infinity;
  let y1 = -Infinity;
  let x0 = Infinity;
  let x1 = -Infinity;
  for (const [x, y] of pts) {
    y0 = Math.min(y0, y);
    y1 = Math.max(y1, y);
    x0 = Math.min(x0, x);
    x1 = Math.max(x1, x);
  }
  for (let j = Math.max(0, Math.floor(y0)); j <= Math.min(G.h - 1, Math.ceil(y1)); j++) {
    for (let i = Math.max(0, Math.floor(x0)); i <= Math.min(G.w - 1, Math.ceil(x1)); i++) {
      if (insidePoly(pts, i + 0.5, j + 0.5)) {
        gset(G, i, j, key);
        if (mask) mask[j * G.w + i] = 1;
      }
    }
  }
}
/** Ink every filled pixel that touches an empty one (an inner 1-px outline). */
function inkOutline(G, ink = "K") {
  const edge = [];
  for (let j = 0; j < G.h; j++) {
    for (let i = 0; i < G.w; i++) {
      if (!gget(G, i, j)) continue;
      if (!gget(G, i - 1, j) || !gget(G, i + 1, j) || !gget(G, i, j - 1) || !gget(G, i, j + 1)) edge.push(j * G.w + i);
    }
  }
  for (const n of edge) G.k[n] = ink;
}
/** Draw a grid at (x, y) as horizontal runs; flip mirrors it left-right. */
function blit(g, G, x, y, flip = false) {
  x = Math.round(x);
  y = Math.round(y);
  for (let j = 0; j < G.h; j++) {
    let i = 0;
    while (i < G.w) {
      const key = G.k[j * G.w + i];
      let e = i + 1;
      while (e < G.w && G.k[j * G.w + e] === key) e++;
      if (key) g.rect(x + (flip ? G.w - e : i), y + j, e - i, 1, key);
      i = e;
    }
  }
}
const cache = new Map();
function memo(key, build) {
  let v = cache.get(key);
  if (!v) {
    if (cache.size > 400) cache.clear();
    v = build();
    cache.set(key, v);
  }
  return v;
}

// --- shared parts ------------------------------------------------------------

/**
 * Side-on wheel centred at (cx, cy), radius r px. `turn` is the rotation in
 * radians (quantised by the caller so it steps). Larger wheels get spokes.
 */
function wheel(g, cx, cy, r, turn, { whitewall = false, hub = "m", hubLight = "w", tread = "a" } = {}) {
  const hubR = Math.max(1, r * 0.5);
  const spokes = r >= 7 ? 5 : 0;
  for (let j = Math.floor(cy - r); j < Math.ceil(cy + r); j++) {
    for (let i = Math.floor(cx - r); i < Math.ceil(cx + r); i++) {
      const dx = i + 0.5 - cx;
      const dy = j + 0.5 - cy;
      const d = Math.hypot(dx, dy);
      if (d > r) continue;
      let key;
      if (d > r - 1) key = "K";
      else if (whitewall && r >= 4 && d > hubR + 0.4 && d <= hubR + (r >= 8 ? 2.2 : 1.2)) key = "W";
      else if (d > hubR) key = tread;
      else {
        key = dx + dy < -0.6 ? hubLight : hub;
        if (spokes) {
          const a = Math.atan2(dy, dx) - turn;
          const f = (((a / (2 * Math.PI)) * spokes) % 1 + 1) % 1;
          if (d > hubR * 0.3 && d < hubR - 0.5 && f < 0.22) key = "K";
          if (d <= Math.max(1, hubR * 0.25)) key = "K";
        }
      }
      g.px(i, j, key);
    }
  }
  // The spoke highlight: one bright pixel that steps around the hub rim.
  if (!spokes) {
    const rr = Math.max(0.6, hubR - 0.5);
    g.px(Math.floor(cx + Math.cos(turn - 2.2) * rr), Math.floor(cy + Math.sin(turn - 2.2) * rr), "W");
  }
}

/** Exhaust puffs from a pipe at (x, y): scale-aware, drifting `dir` and up. */
function exhaust(g, x, y, { t = 0, seed = 1, size = 6, dir = -1, rise = 1.6, alpha = 0.8, key = "w", shade = "m" } = {}) {
  const n = 5;
  const period = 1.6;
  for (let i = 0; i < n; i++) {
    const a = ((((t + (i * period) / n + hash(seed, i) * 0.3) % period) + period) % period) / period;
    const px = x + dir * a * size * 2.2 + Math.sin(a * 5 + i) * size * 0.15;
    const py = y - a * size * rise - size * 0.1;
    const r = Math.max(0.6, size * (0.15 + a * 0.45));
    const op = a < 0.12 ? a / 0.12 : 1 - (a - 0.12) / 0.88;
    const gg = g.opacity(op * alpha);
    gg.ellipse(px, py + r * 0.25, r, r * 0.75, shade);
    gg.ellipse(px - dir * 0.3, py, r * 0.8, r * 0.6, key);
  }
}

/** Ground shadow under a car: a solid core and a dithered rim (key a). */
function groundShadow(g, x0, x1, y, S) {
  const h = Math.max(1, Math.round(S * 0.06));
  g.rect(x0 + 1, y - 1, x1 - x0 - 2, 1, "a");
  g.dither(x0 - 1, y, x1 - x0 + 2, h, "a", ".");
}

/** 1 px bob from bumps on the road (by distance), or an idle shake (by t). */
function bobOf({ bob, moving, idle, travel, t, seed, S, period = 0.7 }) {
  if (bob != null) return bob;
  if (moving) return hash(seed, Math.floor(Math.abs(travel) / (S * period))) < 0.35 ? 1 : 0;
  if (idle) return [0, 0, 1, 0, 0, 0, 1, 0][((step(t, 10) % 8) + 8) % 8];
  return 0;
}

// --- side view ---------------------------------------------------------------

function sideSprite(m, S, look) {
  const w = Math.round(m.L * S);
  const h = Math.round(m.H * S);
  const G = grid(w, h);
  const P = (pts) => pts.map(([x, y]) => [x * S, h - y * S]);
  const body = new Uint8Array(w * h);
  const { body: B, shade: E, light: e, glass, state } = look;
  gpoly(G, P(m.lower), B, body);
  gpoly(G, P(m.cabin), B, body);
  const cy = h - m.R * S;
  // Shade the lower body below the crease.
  for (let j = 0; j < h; j++) {
    const my = (h - j - 0.5) / S;
    for (let i = 0; i < w; i++) if (body[j * w + i] && my < m.crease) G.k[j * w + i] = E;
  }
  // Wheel arches: a dark well around each wheel.
  for (const ax of m.axles) {
    const cx = ax * S;
    const ar = m.R * S + Math.max(1, S * 0.07);
    for (let j = 0; j < h; j++) {
      for (let i = 0; i < w; i++) {
        if (!body[j * w + i]) continue;
        if (Math.hypot(i + 0.5 - cx, j + 0.5 - cy) <= ar) G.k[j * w + i] = "K";
      }
    }
  }
  inkOutline(G);
  // Light along the top: the first body pixel under the outline catches it.
  for (let i = 0; i < w; i++) {
    for (let j = 1; j < h; j++) {
      if (G.k[j * w + i] === "K" && body[j * w + i]) {
        const below = gget(G, i, j + 1);
        if (below === B) gset(G, i, j + 1, e);
        if (below && below !== "K") break;
      }
      if (G.k[j * w + i] && G.k[j * w + i] !== "K") break;
    }
  }
  // Windows: glass (or a dark opening on an unglazed body).
  const big = S >= 20;
  for (const gp of m.glass) {
    const pts = P(gp);
    const fill = glass ? "u" : "a";
    if (big) {
      // a rubber seal: grow the polygon by one pixel in ink first
      const cxm = pts.reduce((s, p) => s + p[0], 0) / pts.length;
      const cym = pts.reduce((s, p) => s + p[1], 0) / pts.length;
      gpoly(G, pts.map(([x, y]) => [x + Math.sign(x - cxm) * 1, y + Math.sign(y - cym) * 1]), "K");
    }
    gpoly(G, pts, fill);
    if (glass) {
      // one diagonal reflection streak per pane, and a lighter top edge
      const xs = pts.map((p) => p[0]);
      const ys = pts.map((p) => p[1]);
      const x0 = Math.min(...xs);
      const x1 = Math.max(...xs);
      const y0 = Math.min(...ys);
      const sw = Math.max(1, Math.round(S / 16));
      for (let j = Math.floor(y0); j < Math.ceil(Math.max(...ys)); j++) {
        for (let i = Math.floor(x0); i < Math.ceil(x1); i++) {
          if (gget(G, i, j) !== "u") continue;
          const u = i - x0 - (x1 - x0) * 0.42 + (j - y0) * 0.8;
          if (u >= 0 && u < sw) gset(G, i, j, "v");
          else if (big && u >= sw + 1 && u < sw * 2 + 1) gset(G, i, j, "v");
          if (big && (j === Math.floor(y0) || gget(G, i, j - 1) === "K") && gget(G, i, j) === "u") gset(G, i, j, "B");
        }
      }
      // seat headrests through the glass
      if (big && gp === m.glass[1]) {
        const hx = (gp[0][0] + 0.25) * S;
        const hy = h - (m.belt + 0.2) * S;
        gpoly(G, [[hx, hy], [hx + S * 0.18, hy], [hx + S * 0.18, h - (gp[0][1]) * S], [hx, h - gp[0][1] * S]], "a");
      }
    }
  }
  // A bare shell on the line has no doors yet: a dark opening.
  if (!look.doors && m.seams.length >= 2) {
    const [s0, s1] = [m.seams[0][0], m.seams[1][0]];
    gpoly(G, P([[s0 + 0.03, 0.3], [s1 - 0.03, 0.3], [s1 - 0.03, m.belt + 0.02], [s0 + 0.03, m.belt + 0.02]]), "a");
  }
  // Door seams, the handle, and a highlight along the shoulder on a glossy car.
  for (const [sx, y0, y1] of m.seams || []) {
    const i = Math.round(sx * S);
    for (let j = Math.round(h - y1 * S); j < Math.round(h - y0 * S); j++) {
      const k = gget(G, i, j);
      if (k === B || k === E || k === e) gset(G, i, j, S >= 20 ? "K" : E);
    }
  }
  if (S >= 9) {
    const [hx, hy] = m.handle;
    const j = Math.round(h - hy * S);
    const i = Math.round(hx * S);
    gset(G, i, j, "K");
    if (S >= 20) gset(G, i + 1, j, "K");
  }
  if (state === "new" || state === "painted") {
    const j = Math.round(h - (m.belt - 0.06) * S);
    for (let i = 0; i < w; i++) if (gget(G, i, j) === B && gget(G, i, j - 1) !== "K" && hash(look.seed, i) < 0.85) gset(G, i, j, e);
  }
  // Bumpers (thin, chrome-grey; full chrome and longer on a sedan).
  const [b0, b1, rl, fl] = m.bumpers;
  const bj0 = Math.round(h - b1 * S);
  const bj1 = Math.max(bj0 + 1, Math.round(h - b0 * S));
  for (let j = bj0; j < bj1; j++) {
    for (let i = 0; i < w; i++) {
      const mx = (i + 0.5) / S;
      if (!(mx < rl || mx > m.L - fl) || !body[j * w + i]) continue;
      gset(G, i, j, j === bj0 ? (look.chrome ? "W" : "w") : look.chrome ? "w" : "m");
    }
  }
  if (look.chrome && S >= 9) {
    // a chrome strip along the flank
    const j = Math.round(h - (m.crease + 0.04) * S);
    for (let i = 0; i < w; i++) {
      const k = gget(G, i, j);
      if (k === B || k === E) gset(G, i, j, "w");
    }
  }
  // Lamps (static, off): tail r, head w. Lit versions are drawn per call.
  const lampRect = (r) => [Math.floor(r[0] * S), Math.round(h - r[3] * S), Math.max(1, Math.round((r[2] - r[0]) * S)), Math.max(1, Math.round((r[3] - r[1]) * S))];
  const tl = lampRect(m.tail);
  const hl = lampRect(m.head);
  hl[0] = Math.min(hl[0], w - hl[2]);
  for (let j = tl[1]; j < tl[1] + tl[3]; j++) for (let i = tl[0]; i < tl[0] + tl[2]; i++) gset(G, i, j, "r");
  for (let j = hl[1]; j < hl[1] + hl[3]; j++) for (let i = hl[0]; i < hl[0] + hl[2]; i++) gset(G, i, j, "w");
  return { G, w, h, tail: tl, head: hl, wheelY: cy };
}

/** Price sticker on the rear side window: a paper square with greeked lines. */
function sideSticker(g, m, S, x0, top, h, flip, w, sticker) {
  const gp = m.glass[0];
  const sw = Math.max(3, Math.round(S * 0.3));
  const sh = Math.max(3, Math.round(S * 0.28));
  let sx = Math.round(((gp[0][0] + gp[1][0]) / 2) * S - sw / 2);
  if (flip) sx = w - sx - sw;
  const sy = top + Math.round(h - gp[2][1] * S) + Math.max(1, Math.round(S * 0.04));
  g.rect(x0 + sx, sy, sw, sh, "W");
  g.rect(x0 + sx, sy, sw, Math.max(1, Math.round(sh / 5)), sticker.key || "O");
  for (let j = sy + Math.round(sh / 5) + 1; j < sy + sh - 1; j += 2) g.rect(x0 + sx + 1, j, sw - 2 - (j % 4 === 0 ? 1 : 0), 1, "m");
  if (sticker.text && S >= 40) g.text(sticker.text, x0 + sx + sw / 2, sy + sh + 2, { font: "pixelify", color: sticker.textKey || "W", align: "center" });
}

function drawSide(g, x, y, m, S, o, look) {
  const spr = memo(`side|${o.model}|${S}|${look.id}`, () => sideSprite(m, S, look));
  const { G, w, h } = spr;
  const flip = o.facing < 0;
  const x0 = Math.round(x - w / 2);
  const bob = bobOf({ ...o, S });
  const top = y - h - bob;
  const X = (i) => x0 + (flip ? w - 1 - i : i);
  const wheels = look.wheels;
  if (o.shadow !== false) groundShadow(g, x0 + Math.round(S * 0.1), x0 + w - Math.round(S * 0.1), y, S);
  if (o.beam) {
    // house lamp rule: a glow at the lamp, a faint cool haze, a pool on the road
    const dir = flip ? -1 : 1;
    const hx = flip ? x0 - 1 : x0 + w;
    const hy = top + spr.head[1] + 1;
    const len = Math.round(S * 7);
    for (let i = 2; i < len; i++) {
      const spread = Math.floor(i * 0.3);
      for (let j = -Math.floor(spread / 3); j <= spread; j++) {
        const gx = hx + dir * i;
        const gy = hy + j;
        if (gy < y - 1 && ((gx & 3) === 0) && ((gy & 3) === ((gx >> 2) & 1) * 2) && hash(7, i) < 1 - i / len) g.px(gx, gy, "h");
      }
    }
    g.ditherEllipse(hx + dir * len * 0.62, y, len * 0.42, Math.max(1, S * 0.12), "y");
    g.ditherEllipse(hx + dir * 1, hy, Math.max(1.5, S * 0.18), Math.max(1.5, S * 0.14), "l");
  }
  blit(g, G, x0, top, flip);
  if (o.sticker) sideSticker(g, m, S, x0, top, h, flip, w, o.sticker === true ? {} : o.sticker);
  if (o.lights) {
    const [ti, tj, tw, th] = spr.tail;
    for (let j = 0; j < th; j++) for (let i = 0; i < tw; i++) g.px(X(ti + i), top + tj + j, "R");
    const [hi, hj, hw, hh] = spr.head;
    for (let j = 0; j < hh; j++) for (let i = 0; i < hw; i++) g.px(X(hi + i), top + hj + j, i === hw - 1 || hw === 1 ? "W" : "l");
    // a soft red catch on the road behind
    const rx = flip ? x0 + w + 1 : x0 - 1;
    g.ditherEllipse(rx + (flip ? 1 : -1) * S * 0.25, y - 1, S * 0.35, Math.max(1, S * 0.08), "r");
  }
  if (wheels) {
    const r = m.R * S;
    const stepPx = (1.5 * S) / 11;
    const travel = o.travel || 0;
    const q = Math.floor(travel / stepPx) * stepPx;
    const turn = (q / r) * (flip ? -1 : 1);
    for (const ax of m.axles) {
      const cx = flip ? x0 + w - ax * S : x0 + ax * S;
      wheel(g, Math.round(cx * 2) / 2, y - r, r, turn, { whitewall: look.whitewall });
    }
  }
  if (o.exhaust) {
    const px = flip ? x0 + w + 1 : x0 - 1;
    g.px(flip ? x0 + w - 1 : x0, y - Math.max(2, Math.round(S * m.pipe)) , "m");
    exhaust(g, px, y - Math.round(S * m.pipe), { t: o.t, seed: o.seed, size: Math.max(2, S * 0.3), dir: flip ? 1 : -1 });
  }
  return { x: x0, y: top, w, h, view: "side" };
}

// --- rear view ---------------------------------------------------------------

function rearSprite(m, S, look) {
  const r = m.rear;
  const { body: B, shade: E, light: e, glass } = look;
  const mir = Math.max(1, Math.round(S * 0.08));
  const bw = Math.round(m.W * S);
  const w = bw + 2 * mir;
  const h = Math.round(m.H * S);
  const half = (bw / 2) / S;
  const cxp = w / 2;
  const MX = (i) => (i + 0.5 - cxp) / S;
  const MY = (j) => (h - j - 0.5) / S;
  const lowerHalf = (my) => (my < 0.34 ? half - (0.34 - my) * 0.5 : half);
  const ghHalf = (my) => {
    const u = (my - r.shoulder) / (m.H - r.shoulder);
    let v = half - m.inset + (r.ghTop - (half - m.inset)) * u;
    const k = Math.max(0.08, 1.5 / S);
    if (my > m.H - k) v -= (1 - Math.sqrt(Math.max(0, 1 - ((my - (m.H - k)) / k) ** 2))) * k;
    return v;
  };
  const sill = 0.24;
  // wheels and underbody (their own grid, so the body can bob over them)
  const U = grid(w, h);
  for (let j = 0; j < h; j++) {
    const my = MY(j);
    for (let i = 0; i < w; i++) {
      const ax = Math.abs(MX(i));
      if (my < 0.38 && ax >= half - 0.25 && ax <= half - 0.04) gset(U, i, j, (j + (i < cxp ? 0 : 1)) % 3 === 0 && S >= 20 ? "c" : "a");
      else if (my > 0.08 && my < 0.3 && ax < half - 0.25) gset(U, i, j, "K");
    }
  }
  inkOutline(U);
  // body
  const G = grid(w, h);
  const winRows = [];
  for (let j = 0; j < h; j++) {
    const my = MY(j);
    for (let i = 0; i < w; i++) {
      const mx = MX(i);
      const ax = Math.abs(mx);
      let key = null;
      if (my >= sill && my <= r.shoulder && ax <= lowerHalf(my)) key = my < r.bumper[1] + 0.07 ? E : B;
      else if (my > r.shoulder && my <= m.H && ax <= ghHalf(my)) key = B;
      else if (my > r.shoulder + 0.04 && my < r.shoulder + 0.17 && ax > half - 0.05 && ax <= half + 0.08) key = my < r.shoulder + 0.09 ? E : B;
      else if (my > r.shoulder + 0.06 && my < r.shoulder + 0.06 + Math.max(0.05, 1 / S) && ax > ghHalf(my) - 0.02 && ax <= half) key = E;
      if (my >= r.bumper[0] && my <= r.bumper[1] && ax <= half + 0.02 && !(my < r.bumper[0] + 0.03 && ax > half - 0.02)) key = "m";
      if (key) gset(G, i, j, key);
    }
  }
  inkOutline(G);
  for (let j = 0; j < h; j++) {
    const my = MY(j);
    let i0 = -1;
    let i1 = -1;
    for (let i = 0; i < w; i++) {
      const mx = MX(i);
      const ax = Math.abs(mx);
      const k = gget(G, i, j);
      if (!k || k === "K") continue;
      // right flank turns away from the light
      if ((k === B) && mx > 0 && gget(G, i + 1, j) === "K" && my > r.bumper[1]) gset(G, i, j, E);
      // the rear window
      if (my >= r.win[0] && my <= r.win[1] && ax <= ghHalf(my) - r.pillar) {
        gset(G, i, j, glass ? "a" : "a");
        if (i0 < 0) i0 = i;
        i1 = i;
      }
      // tail lamps, plate, the hatch seams
      const [l0, l1, l2, l3] = r.lamp;
      if (ax >= l0 && ax <= l1 && my >= l2 && my <= l3) gset(G, i, j, "r");
      const [p0, p1, p2] = r.plate;
      if (ax <= p0 && my >= p1 && my <= p2) gset(G, i, j, "w");
      if (my >= r.bumper[0] && my <= r.bumper[1] && ax <= half + 0.02) gset(G, i, j, my > r.bumper[1] - 1 / S ? "w" : "m");
    }
    if (i0 >= 0) winRows.push([j, i0, i1]);
  }
  // window frame details: a light lip above and below the glass
  const jTop = winRows.length ? winRows[0][0] : 0;
  const jBot = winRows.length ? winRows[winRows.length - 1][0] : 0;
  for (const [j, i0, i1] of [winRows[0], winRows[winRows.length - 1]]) {
    const jj = j === jTop ? j - 1 : j + 1;
    for (let i = i0; i <= i1; i++) if (gget(G, i, jj) === B) gset(G, i, jj, j === jTop ? E : e);
  }
  // roof rim catches the light; the outline rows of the lamps and plate
  for (let i = 0; i < w; i++) {
    for (let j = 0; j < h; j++) {
      const k = gget(G, i, j);
      if (!k) continue;
      if (k === "K") {
        if (gget(G, i, j + 1) === B && MY(j) > r.win[1]) gset(G, i, j + 1, e);
        break;
      }
    }
  }
  const box = (a0, a1, b0, b1, key) => {
    for (let j = 0; j < h; j++) {
      const my = MY(j);
      for (let i = 0; i < w; i++) {
        const ax = Math.abs(MX(i));
        if (my >= b0 && my <= b1 && ax >= a0 && ax <= a1) {
          const inner = MY(j - 1) <= b1 && MY(j + 1) >= b0 && Math.abs(MX(i - 1)) >= a0 && Math.abs(MX(i - 1)) <= a1 && Math.abs(MX(i + 1)) >= a0 && Math.abs(MX(i + 1)) <= a1;
          if (!inner) gset(G, i, j, key);
        }
      }
    }
  };
  if (S >= 20) {
    const [l0, l1, l2, l3] = r.lamp;
    box(l0, l1, l2, l3, "K");
    if (S >= 40) {
      // a reversing lens at the inner end of each lamp
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
        const ax = Math.abs(MX(i));
        const my = MY(j);
        if (gget(G, i, j) === "r" && ax < l0 + (l1 - l0) * 0.24) gset(G, i, j, "w");
      }
    }
    const [p0, p1, p2] = r.plate;
    box(0, p0, p1, p2, "m");
    if (r.hatch) {
      for (const sgn of [-1, 1]) {
        const i = Math.round(cxp + sgn * r.hatch * S - 0.5);
        for (let j = 0; j < h; j++) {
          const my = MY(j);
          if (my > r.bumper[1] + 0.02 && my < r.shoulder && (gget(G, i, j) === B || gget(G, i, j) === E)) gset(G, i, j, "K");
        }
      }
    }
    // bumper ink edges
    for (let j = 0; j < h; j++) {
      const my = MY(j);
      if (Math.abs(my - r.bumper[0]) < 0.5 / S || Math.abs(my - (r.bumper[1] + 1 / S)) < 0.5 / S) {
        for (let i = 0; i < w; i++) if (gget(G, i, j) && Math.abs(MX(i)) <= half + 0.02) gset(G, i, j, "K");
      }
    }
  }
  // a pressed crease across the hatch above the lamps catches the light
  if (S >= 40) {
    const jc = Math.round(h - (r.lamp[3] + 0.05) * S);
    for (let i = 0; i < w; i++) if (gget(G, i, jc) === B && Math.abs(MX(i)) < half - 0.05) gset(G, i, jc, e);
    for (let i = 0; i < w; i++) if (gget(G, i, jc + 1) === B && Math.abs(MX(i)) < half - 0.05) gset(G, i, jc + 1, E);
  }
  // headrests through the glass
  if (S >= 20 && winRows.length) {
    for (const sgn of [-1, 1]) {
      const hcx = cxp + sgn * 0.3 * S;
      const hw = 0.11 * S;
      const hh = 0.16 * S;
      for (let j = jBot - Math.round(hh); j <= jBot; j++) {
        for (let i = Math.floor(hcx - hw); i < Math.ceil(hcx + hw); i++) {
          const dx = (i + 0.5 - hcx) / hw;
          const dy = (j + 0.5 - (jBot - hh + hw)) / hw;
          if (gget(G, i, j) === "a" && (j > jBot - hh + hw || dx * dx + dy * dy <= 1)) gset(G, i, j, "K");
        }
      }
    }
  }
  // a cool sky reflection across the upper left of the glass
  if (glass && winRows.length) {
    const sw = Math.max(1, Math.round(S / 14));
    for (const [j, i0, i1] of winRows) {
      for (let i = i0; i <= i1; i++) {
        const u = (i - i0) * 0.9 - (j - jTop) * 1.6 - (i1 - i0) * 0.08;
        if (u >= 0 && u < sw && gget(G, i, j) === "a") gset(G, i, j, "c");
        if (S >= 40 && u >= sw + 2 && u < sw + 3 && gget(G, i, j) === "a") gset(G, i, j, "c");
      }
    }
  }
  const lampPx = [];
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (gget(G, i, j) === "r") lampPx.push([i, j]);
  return { G, U, w, h, winRows, lampPx, mir };
}

// A 3x5 hand font for finger writing that must fit small glass (writingFont
// "tiny"): one row string per glyph row, "#" = stroke. Unknown characters are blank.
const TINY = {
  A: ["###", "#.#", "###", "#.#", "#.#"], B: ["##.", "#.#", "##.", "#.#", "##."], C: ["###", "#..", "#..", "#..", "###"],
  D: ["##.", "#.#", "#.#", "#.#", "##."], E: ["###", "#..", "##.", "#..", "###"], F: ["###", "#..", "##.", "#..", "#.."],
  G: ["###", "#..", "#.#", "#.#", "###"], H: ["#.#", "#.#", "###", "#.#", "#.#"], I: ["###", ".#.", ".#.", ".#.", "###"],
  J: ["..#", "..#", "..#", "#.#", "###"], K: ["#.#", "#.#", "##.", "#.#", "#.#"], L: ["#..", "#..", "#..", "#..", "###"],
  M: ["#.#", "###", "###", "#.#", "#.#"], N: ["##.", "#.#", "#.#", "#.#", "#.#"], O: ["###", "#.#", "#.#", "#.#", "###"],
  P: ["###", "#.#", "###", "#..", "#.."], Q: ["###", "#.#", "#.#", "###", "..#"], R: ["##.", "#.#", "##.", "#.#", "#.#"],
  S: ["###", "#..", "###", "..#", "###"], T: ["###", ".#.", ".#.", ".#.", ".#."], U: ["#.#", "#.#", "#.#", "#.#", "###"],
  V: ["#.#", "#.#", "#.#", "#.#", ".#."], W: ["#.#", "#.#", "###", "###", "#.#"], X: ["#.#", "#.#", ".#.", "#.#", "#.#"],
  Y: ["#.#", "#.#", ".#.", ".#.", ".#."], Z: ["###", "..#", ".#.", "#..", "###"],
  0: ["###", "#.#", "#.#", "#.#", "###"], 1: [".#.", "##.", ".#.", ".#.", "###"], 2: ["###", "..#", "###", "#..", "###"],
  3: ["###", "..#", ".##", "..#", "###"], 4: ["#.#", "#.#", "###", "..#", "..#"], 5: ["###", "#..", "###", "..#", "###"],
  6: ["###", "#..", "###", "#.#", "###"], 7: ["###", "..#", "..#", ".#.", ".#."], 8: ["###", "#.#", "###", "#.#", "###"],
  9: ["###", "#.#", "###", "..#", "###"], "'": [".#.", ".#.", "...", "...", "..."], ".": ["...", "...", "...", "...", ".#."],
  "-": ["...", "...", "###", "...", "..."], "!": [".#.", ".#.", ".#.", "...", ".#."], "?": ["###", "..#", ".##", "...", ".#."],
};

/** Columns of a tiny-font line: [[dx, [row, ...]], ...] and its width (1 px between glyphs, 2 for a space). */
function tinyLine(line) {
  const cols = [];
  let x = 0;
  for (const ch of String(line).toUpperCase()) {
    if (ch === " ") {
      x += 2;
      continue;
    }
    const gl = TINY[ch];
    if (gl) for (let c = 0; c < 3; c++) {
      const px = [];
      for (let r = 0; r < 5; r++) if (gl[r][c] === "#") px.push(r);
      if (px.length) cols.push([x + c, px]);
    }
    x += 4;
  }
  return { cols, w: Math.max(0, x - 1) };
}

/**
 * Pixels of finger writing in window-row coordinates (j * 4096 + i): lines of
 * text set in a bitmap font through an offscreen surface (g.text), centred on
 * the window, revealed stroke-column by column (`write` 0-1, line by line).
 */
function writingMask(g, writing, rows, write, font) {
  const lines = Array.isArray(writing) ? writing : String(writing).split("\n");
  const i0 = Math.min(...rows.map((r) => r[1]));
  const i1 = Math.max(...rows.map((r) => r[2]));
  const jTop = rows[0][0];
  const W = i1 - i0 + 1;
  const H = rows.length;
  const key = `write|${lines.join("\n")}|${W}|${H}|${font}`;
  const cols = memo(key, () => {
    if (font === "tiny") {
      // The 3x5 hand font, each line centred on its own window row.
      const lh = 7;
      const top = Math.round((H - lines.length * lh + 2) / 2);
      const out = [];
      lines.forEach((line, k) => {
        const { cols: lc, w: lw } = tinyLine(line);
        const rj = rows[Math.min(H - 1, Math.max(0, top + k * lh + 2))];
        const lx = Math.round((rj[1] + rj[2]) / 2 - i0 - lw / 2);
        for (const [dx, px] of lc) {
          const ys = px.map((r) => top + k * lh + r).filter((j) => j >= 0 && j < H);
          if (ys.length) out.push([lx + dx, ys]);
        }
      });
      return out;
    }
    const fb = new Framebuffer(W, H);
    const s = new Surface(fb, g.palette);
    const lh = font === "silkscreen" ? 9 : 11;
    const top = Math.round((H - lines.length * lh) / 2) - (font === "silkscreen" ? 1 : 2);
    const out = [];
    lines.forEach((line, k) => {
      // fit the glass: the narrowest window row this line crosses, less a margin
      let room = W;
      for (let j = Math.max(0, top + k * lh); j < Math.min(H, top + k * lh + lh - 1); j++) room = Math.min(room, rows[j][2] - rows[j][1] - 3);
      const ls = s.measure(line, { font }).w <= room ? 0 : -1;
      const lw = s.measure(line, { font, letterSpacing: ls }).w;
      const rj = rows[Math.min(H - 1, Math.max(0, top + k * lh + 4))];
      const lx = Math.round((rj[1] + rj[2]) / 2 - i0 - lw / 2);
      s.text(line, lx, top + k * lh, { font, color: "W", letterSpacing: ls });
      for (let i = 0; i < W; i++) {
        const px = [];
        for (let j = Math.max(0, top + k * lh); j < Math.min(H, top + (k + 1) * lh); j++) if (fb.data[j * W + i] >>> 24) px.push(j);
        if (px.length) out.push([i, px]);
      }
      for (let j = Math.max(0, top + k * lh); j < Math.min(H, top + (k + 1) * lh); j++) fb.data.fill(0, j * W, (j + 1) * W);
    });
    return out;
  });
  const set = new Set();
  const nShow = Math.round(clamp01(write) * cols.length);
  for (let c = 0; c < nShow; c++) for (const j of cols[c][1]) set.add((jTop + j) * 4096 + i0 + cols[c][0]);
  return set;
}

/** Heater lines and frost on the rear window (drawn per call). */
function heaterGlass(g, ox, oy, spr, S, o, seed) {
  const rows = spr.winRows;
  if (!rows.length) return;
  const n = o.lines ?? (S >= 60 ? 9 : S >= 40 ? 7 : S >= 20 ? 3 : 2);
  const pitch = S >= 20 ? 3 : 2;
  const jTop = rows[0][0];
  const jBot = rows[rows.length - 1][0];
  const span = (n - 1) * pitch;
  const first = jTop + Math.floor((jBot - jTop - span) / 2);
  const heater = clamp01(o.heater || 0);
  const frost = clamp01(o.frost || 0);
  const mid = (n - 1) / 2;
  const kmax = Math.ceil(mid);
  const d = kmax ? 0.45 / kmax : 0;
  const act = [];
  for (let k = 0; k < n; k++) {
    const order = Math.round(Math.abs(k - mid) + (k < mid ? 0.01 : 0));
    act.push(clamp01((heater - order * d) / Math.max(0.05, 1 - kmax * d)));
  }
  const rowOf = new Map(rows.map((r) => [r[0], r]));
  const cxp = spr.w / 2;
  const margin = S >= 40 ? 2 : 1;
  const maxD = Math.max(first - jTop, jBot - (first + span), pitch) + 2;
  const shimmer = step(o.t || 0, 10);
  // frost first (under the lines): flat pale ice with a few fern streaks and
  // sparkles; each lit line clears a band around it that widens as it warms
  const frosted = new Set();
  if (frost > 0) {
    for (const [j, i0, i1] of rows) {
      let best = 1e9;
      let a = 0;
      for (let k = 0; k < n; k++) {
        const dist = Math.abs(j - (first + k * pitch));
        if (dist < best || (dist === best && act[k] > a)) {
          best = dist;
          a = act[k];
        }
      }
      const half = (i1 - i0) / 2;
      for (let i = i0; i <= i1; i++) {
        const hx = hash(seed, i, j);
        if (hx > 0.25 + frost * 0.8) continue;
        const reach = a > 0 ? ease(a) * (maxD + 0.5) - Math.max(0, Math.abs(i + 0.5 - cxp) - ease(a) * (half + 1)) * 0.8 : -9;
        const depth = best - reach;
        if (depth <= 0) {
          if (S >= 40 && depth > -1 && best >= 1 && hx < 0.3) g.px(ox + i, oy + j, "h");
          continue;
        }
        if (depth < 1.5 && (i + j) % 2) continue;
        frosted.add(j * 4096 + i);
        const fern = (i * 3 + j * 5 + Math.floor(hash(seed, i >> 3, j >> 3) * 16)) % 13 === 0;
        g.px(ox + i, oy + j, hx < 0.025 ? "W" : fern ? "h" : "p");
      }
    }
  }
  // dust (o.dust): a grimy film on the glass, thicker toward the bottom, with
  // rain-run streaks; the lit lines melt it in the same widening bands as the
  // frost, and finger writing (o.writing) is wiped through it, so melting the
  // dust also erases the writing (the window is left clear at heater 1)
  const dust = clamp01(o.dust || 0);
  const dusted = new Set();
  const wiped = new Set();
  if (dust > 0) {
    const tm = o.writing ? writingMask(g, o.writing, rows, o.write ?? 1, o.writingFont || "silkscreen") : null;
    const span1 = Math.max(1, jBot - jTop);
    for (const [j, i0, i1] of rows) {
      let best = 1e9;
      let a = 0;
      for (let k = 0; k < n; k++) {
        const dist = Math.abs(j - (first + k * pitch));
        if (dist < best || (dist === best && act[k] > a)) {
          best = dist;
          a = act[k];
        }
      }
      const half = (i1 - i0) / 2;
      const vy = (j - jTop) / span1;
      const cov = dust * (0.8 + vy * 0.3);
      for (let i = i0; i <= i1; i++) {
        const hx = hash(seed + 71, i, j);
        if (hx > cov + 0.2) continue;
        const reach = a > 0 ? ease(a) * (maxD + 0.5) - Math.max(0, Math.abs(i + 0.5 - cxp) - ease(a) * (half + 1)) * 0.8 : -9;
        const depth = best - reach;
        if (depth <= 0) continue;
        if (depth < 1.5 && (i + j) % 2) continue;
        if (tm && tm.has(j * 4096 + i)) {
          wiped.add(j * 4096 + i);
          g.px(ox + i, oy + j, "a");
          continue;
        }
        dusted.add(j * 4096 + i);
        const streak = hash(seed + 5, i) < 0.08 && hash(seed + 6, i, j >> 2) < 0.6;
        g.px(ox + i, oy + j, hx > cov + 0.1 ? "c" : streak ? "w" : vy > 0.75 && hx < 0.12 ? "c" : hx < 0.04 ? "w" : "m");
      }
    }
  }
  // the lines: dark copper when off, glowing orange from the centre outward when on
  for (let k = 0; k < n; k++) {
    const j = first + k * pitch;
    const row = rowOf.get(j);
    if (!row) continue;
    const [, i0, i1] = row;
    const a0 = i0 + margin;
    const a1 = i1 - margin;
    const c = (a0 + a1) / 2;
    const reach = ease(act[k]) * ((a1 - a0) / 2 + 1);
    for (let i = a0; i <= a1; i++) {
      const lit = act[k] > 0 && Math.abs(i + 0.5 - c - 0.5) <= reach;
      if (!lit && dusted.has(j * 4096 + i)) continue;
      if (!lit && wiped.has(j * 4096 + i)) continue;
      g.px(ox + i, oy + j, lit ? "x" : frosted.has(j * 4096 + i) ? "q" : dusted.has(j * 4096 + i) ? "c" : "E");
      if (lit && act[k] > 0.4 && S >= 20 && (i + k * 2) % 4 === 0) {
        g.px(ox + i, oy + j - 1, "o");
      }
    }
    if (S >= 40 && act[k] > 0.7) {
      const hw = S >= 60 ? 2 : 1;
      const jit = (hash(seed, k, shimmer) < 0.5 ? 0 : 1) - (hash(seed, k, shimmer, 3) < 0.5 ? 0 : 1);
      g.rect(ox + Math.round(c) - hw + jit, oy + j, hw * 2, 1, "l");
    }
  }
  // bus bars at both ends of the lines
  if (S >= 40) {
    for (let k = 0; k < n; k++) {
      const row = rowOf.get(first + k * pitch);
      if (!row) continue;
      g.px(ox + row[1] + 1, oy + row[0], "E");
      g.px(ox + row[2] - 1, oy + row[0], "E");
    }
    for (const side of [0, 1]) {
      const pick = (r) => (side ? r[2] - 1 : r[1] + 1);
      for (let j = first; j <= first + span; j++) {
        const row = rowOf.get(j);
        if (row && (j - first) % pitch !== 0) g.px(ox + pick(row), oy + j, "E");
      }
    }
  }
}

function drawSign(g, cx, y0, w, h, sign, S) {
  if (typeof sign === "function") return sign(g, { x: cx - Math.round(w / 2), y: y0, w, h });
  const lines = Array.isArray(sign) ? sign : sign.lines || [];
  const x0 = cx - Math.round(w / 2);
  g.rect(x0 + 1, y0 + 1, w, h, "K");
  g.rect(x0, y0, w, h, "W");
  g.rect(x0, y0 + h - 1, w, 1, "w");
  if (S >= 40) {
    const tape = Math.max(2, Math.round(S / 14));
    for (const [tx, ty] of [[x0 - 1, y0 - 1], [x0 + w - tape + 1, y0 - 1]]) g.rect(tx, ty, tape, Math.max(2, tape - 1), "h");
  }
  const font = "pixelify";
  const lh = 10;
  if (lines.length && S >= 40 && h >= lines.length * lh + 2) {
    const top = y0 + Math.round((h - lines.length * lh) / 2) + 1;
    lines.forEach((s, k) => g.text(s, cx, top + k * lh, { font, color: sign.ink || "K", align: "center" }));
  } else {
    for (let j = y0 + 2; j < y0 + h - 2; j += 2) g.rect(x0 + 2, j, w - 4 - ((j / 2) % 2) * 2, 1, "m");
  }
}

function drawRear(g, x, y, m, S, o, look) {
  const spr = memo(`rear|${o.model}|${S}|${look.id}`, () => rearSprite(m, S, look));
  const { G, U, w, h } = spr;
  const x0 = Math.round(x - w / 2);
  const bob = bobOf({ ...o, S });
  const top = y - h - bob;
  if (o.shadow !== false) groundShadow(g, x0 + spr.mir, x0 + w - spr.mir, y, S);
  if (o.lights) {
    // a red pool on the road from the tail lamps
    g.ditherEllipse(x, y + Math.max(1, S * 0.05), w * 0.55, Math.max(1.5, S * 0.12), "r");
  }
  const lampC = [spr.lampPx.filter(([i]) => i < w / 2), spr.lampPx.filter(([i]) => i >= w / 2)]
    .filter((pts) => pts.length)
    .map((pts) => [pts.reduce((s, p) => s + p[0], 0) / pts.length + 0.5, pts.reduce((s, p) => s + p[1], 0) / pts.length + 0.5]);
  if (o.lights && S >= 20) {
    // the lamps' glow spills past the body's edges (drawn behind it)
    for (const [cx, cy] of lampC) g.ditherEllipse(x0 + cx + (cx < w / 2 ? -1 : 1) * S * 0.08, top + cy, S * 0.2, S * 0.14, "r");
  }
  if (look.wheels) blit(g, U, x0, y - h);
  blit(g, G, x0, top);
  if (look.glass) heaterGlass(g, x0, top, spr, S, m.lines != null && o.lines == null ? { ...o, lines: m.lines } : o, o.seed);
  if (o.lights) {
    for (const [i, j] of spr.lampPx) g.px(x0 + i, top + j, "R");
    if (S >= 20) {
      const rr = Math.max(1, S / 30);
      for (const [cx, cy] of lampC) {
        g.ellipse(x0 + cx, top + cy, rr * 1.6, rr * 1.1, "k");
        if (S >= 40) g.rect(Math.round(x0 + cx - rr * 0.6), Math.round(top + cy - 0.5), Math.max(1, Math.round(rr)), 1, "W");
      }
    }
  }
  if (o.sign) {
    const sw = Math.round(m.W * S * 0.56);
    const sh = Math.round(S * 0.34);
    drawSign(g, x0 + Math.round(w / 2), top + Math.round(h - 0.82 * S), sw, sh, o.sign, S);
  }
  if (o.exhaust) {
    const px = x0 + Math.round(w / 2 - 0.42 * S);
    const py = y - Math.max(1, Math.round(S * 0.2)) - bob;
    g.rect(px - Math.floor(S / 30), py, Math.max(1, Math.round(S / 15)), Math.max(1, Math.round(S / 20)), "m");
    exhaust(g, px, py, { t: o.t, seed: o.seed, size: Math.max(2, S * 0.32), dir: -0.9, rise: 0.7, alpha: 0.6 });
  }
  const ww = spr.winRows;
  const win = ww.length ? { x: x0 + Math.min(...ww.map((r) => r[1])), y: top + ww[0][0], w: Math.max(...ww.map((r) => r[2])) - Math.min(...ww.map((r) => r[1])) + 1, h: ww.length } : null;
  return { x: x0, y: top, w, h, view: "rear", window: win };
}

// --- front three-quarter view --------------------------------------------------
// The side profile extruded across the car's width (the cabin inset by the
// tumblehome), seen from the front, 35 degrees off the side and 20 above.

const YAW = (35 * Math.PI) / 180;
const PITCH = (20 * Math.PI) / 180;
const CA = Math.cos(YAW);
const SA = Math.sin(YAW);
const CE = Math.cos(PITCH);
const SE = Math.sin(PITCH);

function f34Sprite(m, S, look) {
  const { body: B, shade: E, light: e, glass } = look;
  const pr = (x, y, z) => {
    const X = (x - m.L / 2) * CA + (z - m.W / 2) * SA;
    const Y = -y * CE + ((x - m.L / 2) * SA - (z - m.W / 2) * CA) * SE;
    return [X * S, Y * S];
  };
  // bounds
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const x of [0, m.L + 0.04]) for (const y of [0, m.H]) for (const z of [-0.02, m.W + 0.02]) {
    const [X, Y] = pr(x, y, z);
    minX = Math.min(minX, X);
    maxX = Math.max(maxX, X);
    minY = Math.min(minY, Y);
    maxY = Math.max(maxY, Y);
  }
  const ox = Math.ceil(-minX) + 1;
  const oy = Math.ceil(-minY) + 1;
  const w = Math.ceil(maxX - minX) + 3;
  const h = Math.ceil(maxY - minY) + 3;
  const G = grid(w, h);
  const P = (x, y, z) => {
    const [X, Y] = pr(x, y, z);
    return [X + ox, Y + oy];
  };
  const area = (pts) => pts.reduce((s, p, i) => s + p[0] * pts[(i + 1) % pts.length][1] - pts[(i + 1) % pts.length][0] * p[1], 0) / 2;
  const prism = (poly, z0, z1, glassEdge) => {
    const sgn = area(poly) > 0 ? 1 : -1;
    const strips = [];
    for (let k = 0; k < poly.length; k++) {
      const a = poly[k];
      const b = poly[(k + 1) % poly.length];
      const dx = b[0] - a[0];
      const dy = b[1] - a[1];
      const len = Math.hypot(dx, dy) || 1;
      const nx = (sgn * dy) / len;
      const ny = (-sgn * dx) / len;
      if (nx * SA * CE + ny * SE <= 0.02) continue;
      const near = ((a[0] + b[0]) / 2) * SA * CE + ((a[1] + b[1]) / 2) * SE;
      const key = k === glassEdge ? (glass ? "glass" : "a") : ny > 0.75 ? e : nx > 0.8 ? E : B;
      strips.push({ near, key, pts: [P(a[0], a[1], z0), P(b[0], b[1], z0), P(b[0], b[1], z1), P(a[0], a[1], z1)], a, b, k });
    }
    strips.sort((p, q) => p.near - q.near);
    for (const s of strips) {
      if (s.key === "glass") {
        gpoly(G, s.pts, "K");
        // the glass, inset by the pillars
        const f = 0.1;
        const lerp = (p, q, u) => [p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u];
        const [p0, p1, p2, p3] = s.pts;
        const zi = Math.max(1.2 / S, 0.08) / (z1 - z0);
        const A = lerp(lerp(p0, p3, zi), lerp(p1, p2, zi), f);
        const Bp = lerp(lerp(p0, p3, zi), lerp(p1, p2, zi), 1 - f * 0.5);
        const C = lerp(lerp(p3, p0, zi), lerp(p2, p1, zi), 1 - f * 0.5);
        const D = lerp(lerp(p3, p0, zi), lerp(p2, p1, zi), f);
        gpoly(G, [A, Bp, C, D], "u");
        // a reflection band across the windscreen
        const M0 = lerp(A, D, 0.3);
        const M1 = lerp(Bp, C, 0.55);
        const M2 = lerp(Bp, C, 0.7);
        const M3 = lerp(A, D, 0.45);
        gpoly(G, [M0, M1, M2, M3], "v");
      } else gpoly(G, s.pts, s.key);
    }
    return strips;
  };
  // body below the belt
  prism(m.lower, 0, m.W, -1);
  // the near side of the lower body (shaded below the crease)
  const side = m.lower.map(([x, y]) => P(x, y, 0));
  gpoly(G, side, B);
  const crease = [];
  for (const [x, y] of m.lower) crease.push([x, Math.min(y, m.crease)]);
  gpoly(G, crease.map(([x, y]) => P(x, y, 0)), E);
  // cabin
  prism(m.cabin, m.inset, m.W - m.inset, m.windshield);
  gpoly(G, m.cabin.map(([x, y]) => P(x, y, m.inset)), B);
  for (const gp of m.glass) {
    const pts = gp.map(([x, y]) => P(x, y, m.inset));
    gpoly(G, pts.map(([X, Y], i, arr) => {
      const cx = arr.reduce((s, p) => s + p[0], 0) / arr.length;
      const cy = arr.reduce((s, p) => s + p[1], 0) / arr.length;
      return [X + Math.sign(X - cx) * (S >= 20 ? 1 : 0), Y + Math.sign(Y - cy) * (S >= 20 ? 1 : 0)];
    }), "K");
    gpoly(G, pts, glass ? "u" : "a");
  }
  // front face details: headlamps, a plain slatted grille (no badge), bumper
  const L = m.L;
  const fy0 = m.head[1];
  const fy1 = m.head[3];
  const lampW = Math.min(0.32, m.W * 0.2);
  for (const z0 of [0.1, m.W - 0.1 - lampW]) {
    gpoly(G, [P(L, fy1, z0), P(L, fy1, z0 + lampW), P(L, fy0, z0 + lampW), P(L, fy0, z0)], "K");
    const zi = 0.7 / S;
    gpoly(G, [P(L, fy1 - zi, z0 + zi), P(L, fy1 - zi, z0 + lampW - zi), P(L, fy0 + zi, z0 + lampW - zi), P(L, fy0 + zi, z0 + zi)], "w");
  }
  const g0 = 0.1 + lampW + 0.06;
  const g1 = m.W - g0;
  gpoly(G, [P(L, fy1, g0), P(L, fy1, g1), P(L, fy0, g1), P(L, fy0, g0)], "K");
  const slats = Math.max(1, Math.floor(((fy1 - fy0) * S) / 2));
  for (let s = 1; s < slats; s++) {
    const yy = fy0 + ((fy1 - fy0) * s) / slats;
    const [ax, ay] = P(L, yy, g0 + 1 / S);
    const [bx, by] = P(L, yy, g1 - 1 / S);
    for (let u = 0; u <= 1; u += 1 / Math.max(1, Math.abs(bx - ax) * 2)) gset(G, Math.floor(ax + (bx - ax) * u), Math.floor(ay + (by - ay) * u), look.chrome ? "w" : "m");
  }
  const [b0, b1] = [m.bumpers[0], m.bumpers[1]];
  const bz = 0.03;
  gpoly(G, [P(L + 0.04, b1, -bz), P(L + 0.04, b1, m.W + bz), P(L + 0.04, b0, m.W + bz), P(L + 0.04, b0, -bz)], look.chrome ? "w" : "m");
  gpoly(G, [P(L - 0.25, b1, -bz), P(L + 0.04, b1, -bz), P(L + 0.04, b0, -bz), P(L - 0.25, b0, -bz)], look.chrome ? "w" : "m");
  gpoly(G, [P(0, b1, -bz), P(0.22, b1, -bz), P(0.22, b0, -bz), P(0, b0, -bz)], look.chrome ? "w" : "m");
  // wheel wells on the near side
  const wells = m.axles.map((ax) => P(ax, m.R, 0));
  for (const [cx, cy] of wells) {
    const rx = (m.R + 0.06) * S * CA;
    const ry = (m.R + 0.06) * S * CE;
    for (let j = Math.floor(cy - ry); j <= Math.ceil(cy + ry); j++) for (let i = Math.floor(cx - rx); i <= Math.ceil(cx + rx); i++) {
      if (((i + 0.5 - cx) / rx) ** 2 + ((j + 0.5 - cy) / ry) ** 2 <= 1 && gget(G, i, j)) gset(G, i, j, "K");
    }
  }
  // the far front wheel peeks out under the nose
  const far = P(m.axles[1], m.R, m.W - 0.1);
  for (let j = Math.floor(far[1]); j <= Math.ceil(far[1] + m.R * S * CE); j++) for (let i = Math.floor(far[0] - m.R * S * 0.5); i <= Math.ceil(far[0] + m.R * S * 0.5); i++) {
    if (!gget(G, i, j) && ((i + 0.5 - far[0]) / (m.R * S * 0.5)) ** 2 + ((j + 0.5 - far[1]) / (m.R * S * CE)) ** 2 <= 1) gset(G, i, j, "a");
  }
  inkOutline(G);
  // door seams
  for (const [sx, y0, y1] of m.seams || []) {
    const [ax, ay] = P(sx, y1, sx > m.glass[1][1][0] ? 0 : m.inset * 0);
    const [bx, by] = P(sx, y0, 0);
    const n = Math.ceil(Math.abs(by - ay)) + 1;
    for (let k = 0; k <= n; k++) {
      const i = Math.round(ax + ((bx - ax) * k) / n);
      const j = Math.round(ay + ((by - ay) * k) / n);
      const kk = gget(G, i, j);
      if (kk === B || kk === E) gset(G, i, j, S >= 20 ? "K" : E);
    }
  }
  const lampsAt = [0.1, m.W - 0.1 - lampW].map((z0) => P(L, (fy0 + fy1) / 2, z0 + lampW / 2));
  return { G, w, h, ox, oy, wheels: m.axles.map((ax) => P(ax, m.R, 0)), lampsAt, P };
}

function drawFront34(g, x, y, m, S, o, look) {
  const spr = memo(`f34|${o.model}|${S}|${look.id}`, () => f34Sprite(m, S, look));
  const { G, w, h, ox, oy } = spr;
  const flip = o.facing < 0;
  // (x, y) is the ground point under the middle of the car
  const x0 = Math.round(x - ox);
  const bob = bobOf({ ...o, S });
  const y0 = Math.round(y - oy);
  const X = (i) => (flip ? x0 + w - 1 - (i - 0) : x0 + i);
  if (o.shadow !== false) g.ditherEllipse(x + (flip ? -1 : 1) * S * 0.3, y + S * 0.12, w * 0.5, Math.max(2, S * 0.3), "a");
  if (o.beam) {
    for (const [lx, ly] of spr.lampsAt) g.opacity(0.6).ditherEllipse(X(lx) + (flip ? -1 : 1) * S * 1.6, y + S * 0.35, S * 1.2, S * 0.35, "y");
  }
  blit(g, G, x0, y0 - bob, flip);
  if (look.wheels) {
    const r = m.R * S;
    const stepPx = (1.5 * S) / 11;
    const q = Math.floor((o.travel || 0) / stepPx) * stepPx;
    for (const [cx, cy] of spr.wheels) {
      // an upright ellipse: the near-side wheel seen at 35 degrees
      const wx = X(cx) + (flip ? 1 : 0);
      ellipseWheel(g, wx, y0 + cy, r * CA, r * CE, q / r * (flip ? -1 : 1), look.whitewall);
    }
  }
  if (o.lights) {
    for (const [lx, ly] of spr.lampsAt) {
      const rr = Math.max(1, S * 0.07);
      g.ellipse(X(lx) + 0.5, y0 - bob + ly + 0.5, rr * 1.2, rr, "l");
      g.px(X(lx), y0 - bob + ly, "W");
    }
  }
  if (o.sticker) {
    const gp = m.glass[1];
    const [sx, sy] = spr.P((gp[0][0] + gp[1][0]) / 2, (gp[0][1] + gp[2][1]) / 2, m.inset);
    const sw = Math.max(3, Math.round(S * 0.3));
    const sh = Math.max(3, Math.round(S * 0.25));
    const px = X(Math.round(sx)) - (flip ? sw - 1 : 0) - Math.round(sw / 2);
    g.rect(px, y0 - bob + Math.round(sy) - Math.round(sh / 2), sw, sh, "W");
    g.rect(px, y0 - bob + Math.round(sy) - Math.round(sh / 2), sw, Math.max(1, Math.round(sh / 5)), (o.sticker && o.sticker.key) || "O");
    for (let j = 2; j < sh - 1; j += 2) g.rect(px + 1, y0 - bob + Math.round(sy) - Math.round(sh / 2) + j, sw - 2, 1, "m");
  }
  return { x: x0, y: y0 - bob, w, h, view: "front34" };
}

function ellipseWheel(g, cx, cy, rx, ry, turn, whitewall) {
  for (let j = Math.floor(cy - ry); j < Math.ceil(cy + ry); j++) {
    for (let i = Math.floor(cx - rx); i < Math.ceil(cx + rx); i++) {
      const dx = (i + 0.5 - cx) / rx;
      const dy = (j + 0.5 - cy) / ry;
      const d = Math.hypot(dx, dy);
      if (d > 1) continue;
      const edge = 1 - 1 / Math.min(rx, ry);
      let key = d > edge ? "K" : d > 0.55 ? (whitewall && d < 0.75 ? "W" : "a") : dx + dy < -0.3 ? "w" : "m";
      if (d <= 0.55 && rx >= 3) {
        const a = Math.atan2(dy, dx) - turn;
        const f = (((a / (2 * Math.PI)) * 4) % 1 + 1) % 1;
        if (f < 0.18 && d > 0.2) key = "K";
      }
      g.px(i, j, key);
    }
  }
}

// --- far token and map icon (hand-drawn: too small to rasterise) -------------

const FAR = {
  classic: ["..KKKKKKK.....", ".KuuKuuuuK....", "KeHHHHHHHHKKK.", "KHHHHHHHHHHHHw", "KEEEEEEEEEEEEK", ".KaK.....KaK.."],
  rival: ["....KKKKKK......", "..KKuuKuuuK.....", "KeHHHHHHHHHKKKK.", "KHHHHHHHHHHHHHHw", "KEEEEEEEEEEEEEEK", ".KaK.......KaK.."],
  modern: ["...KKKKKK......", ".KKuuKuuuKK....", "KeHHHHHHHHHHKK.", "KHHHHHHHHHHHHHw", "KEEEEEEEEEEEEEK", ".KaK.......KaK."],
  sedan: ["......KKKKKKK.........", ".....KuuuKuuuK........", "KKKKKHHHHHHHHHKKKKKKK.", "KeHHHHHHHHHHHHHHHHHHHw", "KEEEEEEEEEEEEEEEEEEEEK", "..KaaK.........KaaK..."],
  fifties: ["....KKKKK......", "...KuuKuuK.....", ".KKeHHHHHHKKK..", "KeHHHHHHHHHHHHw", "KEEEEEEEEEEEEEK", ".KaK......KaK.."],
};
const ICON = {
  classic: [".KKKK...", "KuuuuKK.", "KHHHHHHK", ".KK..KK."],
  rival: ["..KKK...", ".KuuuKK.", "KHHHHHHK", ".KK..KK."],
  modern: [".KKKK...", "KuuuKKK.", "KHHHHHHK", ".KK..KK."],
  sedan: ["...KKK....", "..KuuuKK..", "KHHHHHHHHK", ".KK....KK."],
  fifties: ["..KKK...", ".KuuuK..", "KHHHHHHK", ".KK..KK."],
};
function drawRows(g, rows, x, y, look, flip, alt = null) {
  const map = { H: look.body, E: look.shade, e: look.light };
  const w = rows[0].length;
  const h = rows.length;
  const x0 = Math.round(x - w / 2);
  const y0 = y - h;
  const tinted = rows.map((r) => r.replace(/[HEe]/g, (c) => map[c]));
  g.sprite(alt ? tinted.map((r) => r.replace(/u/g, alt)) : tinted, x0, y0, { flip });
  return { x: x0, y: y0, w, h };
}

// --- public car functions -------------------------------------------------------

/** Resolve the look (colour keys and which parts exist) from state + overrides. */
/**
 * Shade and highlight keys for a car body key: [shade, light]. A car drawn
 * with only `body` takes its ramp from here, so a "C" rival never borrows the
 * hero's shade E or highlight e (hero keys are for the hero car only).
 */
export const BODY_RAMPS = {
  C: ["i", "h"], b: ["y", "W"], G: ["t", "L"], P: ["q", "k"], w: ["m", "W"], p: ["q", "h"], q: ["u", "p"], W: ["w", "W"], y: ["D", "l"],
  D: ["d", "y"], k: ["P", "W"], T: ["Q", "k"], H: ["E", "e"], m: ["c", "w"], O: ["o", "l"], u: ["n", "v"], J: ["f", "L"], S: ["s", "h"], c: ["a", "m"],
};

function lookOf(o, def) {
  const state = o.state || "new";
  let body = o.body || def.body;
  const ramp = o.body && o.body !== def.body ? BODY_RAMPS[o.body] || ["a", "w"] : null;
  let shade = o.shade || (ramp ? ramp[0] : def.shade);
  let light = o.light || (ramp ? ramp[1] : def.light);
  if (state === "primer") [body, shade, light] = ["w", "m", "W"];
  if (state === "shell") [body, shade, light] = ["m", "c", "w"];
  const finished = state === "new";
  const look = {
    state,
    body,
    shade,
    light,
    glass: o.glass ?? finished,
    wheels: o.wheels ?? finished,
    doors: state !== "shell",
    chrome: o.chrome ?? def.chrome ?? false,
    whitewall: o.whitewall ?? def.whitewall ?? false,
    seed: o.seed ?? 1,
  };
  look.id = [state, body, shade, light, look.glass, look.wheels, look.chrome, look.whitewall, look.seed].join(",");
  return look;
}

function drawCar(g, x, y, o, def) {
  const m = CAR_MODELS[o.model] || CAR_MODELS.classic;
  const S = Math.max(2, Math.round(o.scale));
  const look = lookOf(o, def);
  const opts = { ...o, exhaust: o.exhaust ?? (!!o.lights && look.wheels), period: def.float ? 2.2 : 0.7 };
  const flip = o.facing < 0;
  if (o.view === "icon") return drawRows(g, ICON[o.model] || ICON.classic, x, y, look, flip);
  if (o.view === "far" || (o.view === "side" && S <= 6)) return drawRows(g, FAR[o.model] || FAR.classic, x, y, look, flip);
  if (o.view === "rear") return drawRear(g, x, y, m, S, opts, look);
  if (o.view === "front34") return drawFront34(g, x, y, m, S, opts, look);
  return drawSide(g, x, y, m, S, opts, look);
}

/**
 * The small boxy 1980s three-door hatchback: the film's hero car, drawn with
 * no badge, logo or lettering. (x, y) is the ground point under the middle of
 * the car (the bottom-centre of its box). Returns the drawn box
 * { x, y, w, h, view } and, for the rear view, `window` (the rear window's
 * screen rect: the `from` rect of a window dive).
 *
 * Scale is px per metre: 11 (street: side 38x15, rear 17x15, wheels 6 px), 4
 * (far: a 14x6 token), 22 (medium), 44 (close: rear 68x61, window with 7
 * heater lines at a 3 px pitch), 66 (hero: rear 102x92, 9 lines).
 *
 * o: view "side" | "rear" | "front34" | "icon" (8x4 map token) | "far";
 *    scale; facing 1 (nose right) | -1; model "classic" | "rival" (4.0 m,
 *    lower) | "modern" (rounder, raked); body / shade / light keys (H E e);
 *    state "new" | "painted" (no glass or wheels yet) | "primer" | "shell"
 *    (bare steel, no doors); glass / wheels / chrome overrides;
 *    travel (px driven: turns the wheels, a spoke step per 1.5 px at 11 px/m);
 *    moving (bob 1 px over bumps, by travel); idle (engine-idle bounce on a
 *    10 fps step); bob (force 0 | 1); t (s); seed;
 *    heater 0-1 (rear: the lines light from the middle line outward, each
 *    from its centre out), frost 0-1 (rear: frost on the glass that the lit
 *    lines clear, line by line), lines (heater line count override);
 *    lights (tail lamps R with a road glow, headlamps lit, exhaust on);
 *    beam (headlamp beam and pool); exhaust (force the puffs on or off);
 *    sticker (side / front34: true or { key, text }: a price sticker on the
 *    glass); sign (rear: lines array, { lines, ink }, or fn(g, rect): a paper
 *    sign taped across the lower hatch); shadow (default true).
 */
export function hatchback(g, x, y, o = {}) {
  return drawCar(g, x, y, { view: "side", scale: 11, facing: 1, travel: 0, t: 0, seed: 1, model: "classic", ...o }, { body: "H", shade: "E", light: "e" });
}

/** The rear window rect of a hatchback drawn at (x, y) with these options (for a dive). */
export function hatchbackWindow(x, y, o = {}) {
  const m = CAR_MODELS[o.model || "classic"];
  const S = Math.max(2, Math.round(o.scale || 11));
  const look = lookOf({ seed: 1, ...o }, { body: "H", shade: "E", light: "e" });
  const spr = memo(`rear|${o.model || "classic"}|${S}|${look.id}`, () => rearSprite(m, S, look));
  const x0 = Math.round(x - spr.w / 2);
  const top = y - spr.h - (o.bob || 0);
  const ww = spr.winRows;
  const i0 = Math.min(...ww.map((r) => r[1]));
  return { x: x0 + i0, y: top + ww[0][0], w: Math.max(...ww.map((r) => r[2])) - i0 + 1, h: ww.length };
}

/**
 * A 5.4 m 1980s American full-size sedan (59x16 side at 11 px/m): long hood,
 * square trunk, chrome bumpers and strip, white-wall tyres, a slow float bob
 * when `moving`. Same options and anchor as hatchback (view "side" |
 * "front34" | "rear" | "icon" | "far"); body / shade / light default C i h.
 * `era` is reserved for later decades (only "1980s" is drawn).
 */
export function sedan(g, x, y, o = {}) {
  const chrome = o.chrome ?? true;
  return drawCar(g, x, y, { view: "side", scale: 11, facing: 1, travel: 0, t: 0, seed: 1, era: "1980s", ...o, model: "sedan" }, { body: "C", shade: "i", light: "h", chrome, whitewall: chrome, float: true });
}

// --- freight train ------------------------------------------------------------------

/**
 * Arc-length path through points [[x, y], ...] (px): { length, point(d),
 * angle(d) } with d in px from the first point, clamped at the ends. Any
 * object with point(d) -> [x, y] can stand in for it (freightTrain).
 */
export function polyPath(points) {
  const cum = [0];
  for (let i = 1; i < points.length; i++) cum.push(cum[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]));
  const length = cum[cum.length - 1];
  const seg = (d) => {
    const dd = Math.max(0, Math.min(length, d));
    let lo = 0;
    let hi = cum.length - 1;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (cum[mid] <= dd) lo = mid;
      else hi = mid;
    }
    return [lo, (dd - cum[lo]) / Math.max(1e-9, cum[lo + 1] - cum[lo])];
  };
  return {
    length,
    point(d) {
      const [i, u] = seg(d);
      const a = points[i];
      const b = points[Math.min(i + 1, points.length - 1)];
      return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];
    },
    angle(d) {
      const [i] = seg(d);
      const a = points[i];
      const b = points[Math.min(i + 1, points.length - 1)];
      return Math.atan2(b[1] - a[1], b[0] - a[0]);
    },
  };
}

/** Bogie wheels drawn into a grid (side-on), with a highlight that ticks by `phase`. */
function gWheel(G, cx, cy, r, phase) {
  for (let j = Math.floor(cy - r); j < Math.ceil(cy + r); j++) {
    for (let i = Math.floor(cx - r); i < Math.ceil(cx + r); i++) {
      const d = Math.hypot(i + 0.5 - cx, j + 0.5 - cy);
      if (d <= r) gset(G, i, j, d > r - 1 ? "K" : "m");
    }
  }
  const a = (phase * Math.PI) / 2 - 2.2;
  const rr = Math.max(0.5, r - 1.2);
  gset(G, Math.floor(cx + Math.cos(a) * rr), Math.floor(cy + Math.sin(a) * rr), r >= 3 ? "w" : "K");
}

/** A bogie: a dark frame block over two wheels and an axle bar between them. */
function gBogie(G, c0, c1, cy, r, frameBottom, phase) {
  for (let j = Math.round(frameBottom); j < Math.round(cy); j++) for (let i = Math.round(c0 - r * 0.4); i < Math.round(c1 + r * 0.4); i++) gset(G, i, j, "K");
  gWheel(G, c0, cy, r, phase);
  gWheel(G, c1, cy, r, phase);
  for (let i = Math.round(c0); i < Math.round(c1); i++) gset(G, i, Math.floor(cy), "K");
}

/** Copy one car into a wagon grid at (i0, j0) (rows from drawRows / sideSprite). */
function stampCar(W, S, i0, j0, key) {
  const look = lookOf({ body: key, shade: key === "H" ? "E" : "K", light: key === "H" ? "e" : "w" }, { body: "H", shade: "E", light: "e" });
  if (S <= 6) {
    const rows = FAR.classic;
    const map = { H: look.body, E: look.shade, e: look.light };
    rows.forEach((r, j) => [...r].forEach((c, i) => c !== "." && gset(W, i0 + i, j0 + j, map[c] || c)));
    return rows[0].length;
  }
  const m = CAR_MODELS.classic;
  const spr = memo(`side|classic|${S}|${look.id}`, () => sideSprite(m, S, look));
  for (let j = 0; j < spr.h; j++) for (let i = 0; i < spr.w; i++) {
    const k = spr.G.k[j * spr.w + i];
    if (k) gset(W, i0 + i, j0 + j, k);
  }
  const r = m.R * S;
  for (const ax of m.axles) {
    const cx = i0 + ax * S;
    const cy = j0 + spr.h - r;
    for (let j = Math.floor(cy - r); j < Math.ceil(cy + r); j++) for (let i = Math.floor(cx - r); i < Math.ceil(cx + r); i++) {
      const d = Math.hypot(i + 0.5 - cx, j + 0.5 - cy);
      if (d <= r) gset(W, i, j, d > r - 1 ? "K" : d > r * 0.5 ? "a" : "m");
    }
  }
  return spr.w;
}

function locoSprite(S, livery, stripe, phase) {
  const L = 18;
  const w = Math.round(L * S);
  const h = Math.round(4.3 * S);
  const G = grid(w, h);
  const R = (x0, y0, x1, y1, key) => {
    for (let j = Math.round(h - y1 * S); j < Math.round(h - y0 * S); j++) for (let i = Math.round(x0 * S); i < Math.round(x1 * S); i++) gset(G, i, j, key);
  };
  const [body, light] = livery;
  R(0.3, 0.9, 17.7, 1.35, "a"); // frame
  R(0.8, 1.35, 13.0, 3.5, body); // long hood
  R(13.0, 1.35, 16.2, 4.25, body); // cab
  R(16.2, 1.35, 17.5, 3.0, body); // short nose
  R(0.8, 3.3, 13.0, 3.5, light);
  R(13.0, 4.05, 16.2, 4.25, light);
  R(5.5, 3.5, 6.6, 3.85, "a"); // exhaust stack
  inkOutline(G);
  R(1.0, 2.0, 17.3, 2.4, stripe); // livery stripe
  R(13.5, 3.15, 14.6, 3.85, "u"); // cab windows
  R(15.0, 3.15, 16.0, 3.85, "u");
  if (S >= 8) {
    for (let x = 1.6; x < 12.4; x += 1.6) R(x, 2.6, x + 0.9, 3.0, "a"); // louvres
    R(13.3, 1.5, 13.4, 3.0, "K");
  }
  R(17.2, 2.4, 17.5, 2.75, "l"); // headlamp
  R(0.0, 0.95, 0.35, 1.2, "K"); // couplers
  R(17.65, 0.95, 18.0, 1.2, "K");
  const r = Math.max(1.5, 0.5 * S);
  for (const [a, b] of [[2.4, 4.0], [14.0, 15.6]]) gBogie(G, a * S, b * S, h - r, r, h - 0.9 * S, phase);
  return { G, w, h, stack: [6.05 * S, h - 3.85 * S] };
}

function flatcarSprite(S, count, bodyKey, idx, phase) {
  const L = 25;
  const w = Math.round(L * S);
  const carH = S <= 6 ? 6 : Math.round(1.39 * S);
  const deck = Math.max(1, Math.round(0.3 * S));
  const r = Math.max(1.5, 0.45 * S);
  const lower = Math.round(r * 2) + 1;
  const h = lower + deck + carH + deck + carH + deck + 1;
  const G = grid(w, h);
  const floorL = h - lower - deck;
  const floorU = floorL - carH - deck;
  const roof = floorU - carH - deck;
  for (let i = 0; i < w; i++) {
    for (let k = 0; k < deck; k++) {
      gset(G, i, floorL + k, k === 0 ? "m" : "K");
      gset(G, i, floorU + k, k === 0 ? "m" : "K");
      gset(G, i, roof + k, "K");
    }
  }
  // stanchions
  const posts = 5;
  for (let p = 0; p < posts; p++) {
    const i = Math.min(w - 1, Math.round((p * (w - 1)) / (posts - 1)));
    for (let j = roof; j < floorL; j++) gset(G, i, j, "m");
  }
  // cars: lower deck first, then the upper
  const slot = w / 4;
  for (let k = 0; k < Math.min(8, count); k++) {
    const key = typeof bodyKey === "function" ? bodyKey(idx * 8 + k) : bodyKey;
    if (!key) continue;
    const top = k < 4 ? floorL - carH : floorU - carH;
    const cw = S <= 6 ? 14 : Math.round(CAR_MODELS.classic.L * S);
    stampCar(G, S, Math.round((k % 4) * slot + (slot - cw) / 2), top, key);
  }
  for (let i = 0; i < w; i++) gset(G, i, h - lower - 1, "a"); // underframe
  for (const [a, b] of [[2.0, 3.6], [21.4, 23.0]]) gBogie(G, a * S, b * S, h - r, r, h - lower - 1, phase);
  gset(G, 0, h - lower, "K");
  gset(G, w - 1, h - lower, "K");
  return { G, w, h };
}

/** Stamp a grid along a path: column c sits at distance dFront - (w - 1 - c). */
function stampOnPath(g, path, G, dFront) {
  for (let i = 0; i < G.w; i++) {
    const p = path.point(dFront - (G.w - 1 - i));
    const px = Math.round(p[0]);
    const py = Math.round(p[1]);
    for (let j = 0; j < G.h; j++) {
      const k = G.k[j * G.w + i];
      if (k) g.px(px, py - (G.h - j), k);
    }
  }
}

/** An export crate painted into a grid (bottom-left (i0, j1), w x h px). */
function gCrate(G, i0, j1, w, h, band) {
  const j0 = j1 - h;
  for (let j = j0; j < j1; j++) for (let i = i0; i < i0 + w; i++) {
    const edge = i === i0 || i === i0 + w - 1 || j === j0 || j === j1 - 1;
    let k = edge ? "K" : "D";
    if (!edge && w >= 6) {
      if (j === j0 + 1) k = "y";
      else if ((j - j0) % 3 === 0) k = "d";
      if (i < i0 + 3 || i > i0 + w - 4) k = j === j0 + 1 && i === i0 + 1 ? "y" : "d";
    }
    gset(G, i, j, k);
  }
  if (band) {
    const bj = j0 + Math.max(1, Math.floor(h / 2)) - (h >= 6 ? 1 : 0);
    for (let j = bj; j < bj + (h >= 6 ? 2 : 1); j++) for (let i = i0 + 1; i < i0 + w - 1; i++) gset(G, i, j, band);
  }
}

/** A 14 m low-sided flat wagon with export crates in two rows (bands: keys | null). */
function crateWagonSprite(S, bands, phase) {
  const L = 14;
  const w = Math.round(L * S);
  const r = Math.max(1.5, 0.45 * S);
  const lower = Math.round(r * 2) + 1;
  const cw = Math.max(4, Math.round(1.2 * S));
  const ch = Math.max(3, Math.round(1.0 * S));
  const deck = Math.max(1, Math.round(0.25 * S));
  const side = Math.max(1, Math.round(0.4 * S));
  const h = lower + deck + ch * 2 + 2;
  const G = grid(w, h);
  const floor = h - lower - deck;
  const cols = Math.floor((w - 4) / (cw + 1));
  const pad = Math.floor((w - cols * (cw + 1) + 1) / 2);
  bands.forEach((band, k) => {
    if (band === null || band === undefined || k >= cols * 2) return;
    const c = k % cols;
    const row = Math.floor(k / cols);
    if (row === 1 && (bands[c] === null || bands[c] === undefined)) return;
    gCrate(G, pad + c * (cw + 1), floor - row * ch, cw, ch, band === "d" ? null : band);
  });
  for (let i = 0; i < w; i++) {
    for (let k = 0; k < deck; k++) gset(G, i, floor + k, k === 0 ? "m" : "K");
    for (let j = floor - side; j < floor; j++) gset(G, i, j, j === floor - side ? "w" : (i % Math.max(4, Math.round(2 * S))) === 0 ? "K" : "m");
  }
  for (const i of [0, w - 1]) for (let j = floor - side - Math.round(0.5 * S); j < floor; j++) gset(G, i, j, "K"); // end stakes
  for (let i = 0; i < w; i++) gset(G, i, h - lower - 1, "a"); // underframe
  for (const [a, b] of [[1.6, 3.2], [10.8, 12.4]]) gBogie(G, a * S, b * S, h - r, r, h - lower - 1, phase);
  gset(G, 0, h - lower, "K");
  gset(G, w - 1, h - lower, "K");
  return { G, w, h, top: floor - side - Math.round(0.5 * S) };
}

/**
 * A string of pennants between two screen points, sagging, fluttering on a
 * 10 fps cycle; `wind` 0-1 blows the flags back toward `dir` (-1 | 1) and
 * lifts the string, as when the train starts to roll.
 */
function bunting(g, x0, y0, x1, y1, { t = 0, seed = 1, colors = ["T", "W", "z", "l"], sag = 4, size = 5, wind = 0, dir = -1, spacing = null, line = "a" }) {
  const len = Math.hypot(x1 - x0, y1 - y0);
  const sp = spacing || size + 2;
  const n = Math.max(1, Math.floor(len / sp));
  const sg = sag * (1 - wind * 0.6) + Math.sin(t * 1.3 + seed) * Math.min(1.2, sag * 0.2);
  const at = (u) => [x0 + (x1 - x0) * u, y0 + (y1 - y0) * u + sg * 4 * u * (1 - u)];
  let [px, py] = at(0);
  const segs = Math.max(2, Math.ceil(len / 3));
  for (let i = 1; i <= segs; i++) {
    const [qx, qy] = at(i / segs);
    g.line(Math.round(px), Math.round(py), Math.round(qx), Math.round(qy), line);
    [px, py] = [qx, qy];
  }
  const half = Math.max(1, size / 2);
  for (let i = 0; i < n; i++) {
    const [cx, cy] = at((i + 0.5) / n);
    const fl = [0, 1, 1, 0, -1, -1][cycle(t * (1 + wind), 6, 10, Math.floor(hash(seed, i) * 6))] * (size >= 4 ? 1 : 0);
    const key = colors[i % colors.length];
    const X = Math.round(cx);
    const Y = Math.round(cy) + 1;
    const tipX = X + 0.5 + fl + dir * wind * size * 0.9;
    const tipY = Y + size * 1.2 - wind * size * 0.6;
    g.poly([[X - half, Y], [X + half, Y], [tipX, tipY]], key);
  }
}

/**
 * A freight train of two-deck car-transport wagons following a path, corners
 * and slopes included (each sprite column sits on the path, so it reads
 * side-on along a valley line; keep slopes under about 45 degrees).
 * path: polyPath([[x, y], ...]) or any { point(d) -> [x, y] } with d in px of
 * arc length; s: the locomotive's front, in px along the path. The rail is
 * the path itself (y is rail level). At 4 px/m (far): loco 72 px, wagons 100
 * px with four 14x6 cars per deck. At 11 px/m: close side-on (38x15 cars).
 * o: cars (wagons), load(i) -> { body (key | fn(slot) -> key | null), count 0-8 }
 *    or a crate wagon { kind: "crates", crates: count | [band key | null]
 *    (bottom row from the front, then the top row; a region key 5-0 bands a
 *    crate, "d" is plain), band (key for a count, default "d") }: a 14 m
 *    low-sided wagon (154 px at 11 px/m, 1.2 x 1.0 m crates, 9 per row),
 *    scale, t, seed, smoke, livery [body, light] for the loco, stripe key, gap (px),
 *    bunting (false | true | { colors, sag, wind 0-1 (flags blow back as
 *    the train rolls), size }): pennant strings along the loco and every
 *    wagon's top, fluttering with t.
 */
export function freightTrain(g, path, s, { cars = 8, load = () => ({ body: "H", count: 8 }), scale = 4, t = 0, seed = 1, smoke = true, livery = ["s", "S"], stripe = "W", gap = null, bunting: flags = null } = {}) {
  const P = Array.isArray(path) ? polyPath(path) : path;
  const S = Math.max(2, Math.round(scale));
  const stepPx = Math.max(1, S * 0.4);
  const phase = ((Math.floor(s / stepPx) % 4) + 4) % 4;
  const loco = memo(`loco|${S}|${livery}|${stripe}|${phase}`, () => locoSprite(S, livery, stripe, phase));
  const gp = gap ?? Math.max(1, Math.round(S * 0.6));
  const ties = [];
  const at = (dFront, G, c, j) => {
    const p = P.point(dFront - (G.w - 1 - c));
    return [Math.round(p[0]), Math.round(p[1]) - (G.h - j)];
  };
  let d = s;
  stampOnPath(g, P, loco.G, d);
  if (flags) {
    const lh = loco.h;
    const row = (my) => Math.round(lh - my * S) - 1;
    ties.push([at(d, loco.G, Math.round(17.3 * S), row(3.0)), at(d, loco.G, Math.round(15.6 * S), row(4.25))]);
    ties.push([at(d, loco.G, Math.round(13.2 * S), row(4.25)), at(d, loco.G, Math.round(1.0 * S), row(3.5))]);
  }
  const head = P.point(d - (loco.w - 1 - loco.stack[0]));
  d -= loco.w + gp;
  for (let i = 0; i < cars; i++) {
    const L = load(i) || {};
    if (L.kind === "crates") {
      const n = Math.max(1, Math.floor((Math.round(14 * S) - 4) / (Math.max(4, Math.round(1.2 * S)) + 1)));
      const bands = Array.isArray(L.crates) ? L.crates : Array.from({ length: n * 2 }, (_, k) => (k < (L.crates ?? n * 2) ? L.band || "d" : null));
      const W = memo(`crateW|${S}|${bands.join(",")}|${phase}`, () => crateWagonSprite(S, bands, phase));
      stampOnPath(g, P, W.G, d);
      if (flags) ties.push([at(d, W.G, 0, W.top), at(d, W.G, W.w - 1, W.top)]);
      d -= W.w + gp;
      continue;
    }
    const body = L.body ?? "H";
    const count = L.count ?? 8;
    const key = typeof body === "function" ? `fn${i}` : body;
    const W = memo(`flat|${S}|${count}|${key}|${phase}`, () => flatcarSprite(S, count, body, i, phase));
    stampOnPath(g, P, W.G, d);
    if (flags) {
      const lift = 1 - Math.round(S * 0.3);
      for (let p = 0; p < 4; p++) ties.push([at(d, W.G, Math.round((p * (W.w - 1)) / 4), lift), at(d, W.G, Math.round(((p + 1) * (W.w - 1)) / 4), lift), 1 - lift]);
    }
    d -= W.w + gp;
  }
  if (flags) {
    const F = flags === true ? {} : flags;
    const a = P.point(s);
    const b = P.point(s - 4);
    const dir = a[0] >= b[0] ? -1 : 1;
    const size = F.size ?? Math.max(2, Math.round(S * 0.45));
    for (const [p0, p1, pole] of ties) if (pole > 0) for (const q of [p0, p1]) g.rect(q[0], q[1], 1, pole, "m");
    ties.forEach(([p0, p1], k) => bunting(g, p0[0], p0[1], p1[0], p1[1], { t, seed: seed * 31 + k, colors: F.colors, sag: F.sag ?? Math.max(2, S * 0.35), size, wind: F.wind ?? 0, dir, line: F.line }));
  }
  if (smoke) {
    const a = P.point(s);
    const b = P.point(s - 4);
    const dir = a[0] >= b[0] ? -1 : 1;
    exhaust(g, Math.round(head[0]), Math.round(head[1] - (loco.h - loco.stack[1])) - 1, { t, seed, size: Math.max(2, S * 0.9), dir, key: "w", shade: "m" });
  }
  return { length: s - d };
}

// --- car-carrier truck -----------------------------------------------------------------

function carrierSprite(S, cabKey, stripe) {
  const L = 18.6;
  const w = Math.round(L * S);
  const h = Math.round(4.1 * S);
  const G = grid(w, h);
  const R = (x0, y0, x1, y1, key) => {
    for (let j = Math.round(h - y1 * S); j < Math.round(h - y0 * S); j++) for (let i = Math.round(x0 * S); i < Math.round(x1 * S); i++) gset(G, i, j, key);
  };
  // tractor (conventional cab, long hood), facing right
  R(13.6, 0.7, 18.4, 1.05, "a"); // chassis
  R(17.0, 1.0, 18.45, 2.25, cabKey); // hood
  R(15.0, 1.0, 17.05, 3.15, cabKey); // cab
  R(14.75, 1.0, 15.05, 3.0, cabKey); // sleeper back edge
  inkOutline(G);
  R(15.25, 2.15, 16.85, 2.95, "u"); // side window
  R(15.25, 2.85, 16.85, 2.95, "B");
  R(15.1, 1.55, 18.35, 1.75, stripe); // cab stripe
  R(18.3, 1.05, 18.6, 2.15, "w"); // grille
  R(18.25, 1.85, 18.6, 2.05, "l"); // headlamp
  R(17.6, 0.6, 18.6, 0.85, "w"); // bumper
  R(15.4, 0.55, 16.6, 0.95, "w"); // fuel tank
  R(15.4, 0.55, 16.6, 0.62, "m");
  R(16.9, 2.1, 17.0, 3.1, "K"); // door seam
  // trailer: two decks between posts
  const deckL = 1.15;
  const deckU = 2.65;
  R(0.1, deckL - 0.15, 14.7, deckL, "K");
  R(0.1, deckL, 14.7, deckL + 0.05, "m");
  R(0.1, deckU - 0.15, 14.6, deckU, "K");
  R(0.1, deckU, 14.6, deckU + 0.05, "m");
  R(0.1, 3.95, 14.4, 4.05, "K"); // top rail
  R(13.6, 0.75, 14.7, deckL, "K"); // fifth wheel / gooseneck
  return { G, w, h, deckL, deckU, L };
}

/**
 * A two-deck car-carrier truck (about 18.6 m: 205 px at 11 px/m, 44 px tall
 * loaded) with a conventional cab, carrying up to four cars on each deck.
 * (x, y) is the ground point under the middle of the rig.
 * o: facing 1 (cab right) | -1; load 0-8 (lower deck first) or fn(slot) ->
 *    key | null; body (car key, default H); travel (wheels); moving (cab
 *    bob); t (exhaust stack puffs); seed; cab (cab key, default W); stripe
 *    (cab stripe key, default P); scale (default 11); smoke (default true).
 */
export function carCarrier(g, x, y, { facing = 1, load = 8, body = "H", travel = 0, t = 0, seed = 1, cab = "W", stripe = "P", scale = 11, moving = false, smoke = true } = {}) {
  const S = Math.max(4, Math.round(scale));
  const spr = memo(`carrier|${S}|${cab}|${stripe}`, () => carrierSprite(S, cab, stripe));
  const flip = facing < 0;
  const x0 = Math.round(x - spr.w / 2);
  const MX = (mx) => (flip ? x0 + spr.w - mx * S : x0 + mx * S);
  const top = y - spr.h;
  const bob = moving && hash(seed, Math.floor(Math.abs(travel) / (S * 0.9))) < 0.35 ? 1 : 0;
  groundShadow(g, x0 + 2, x0 + spr.w - 2, y, S);
  // the cab bobs on its own springs; draw the tractor rows shifted by bob
  blit(g, spr.G, x0, top, flip);
  if (bob) {
    // lift the cab by a pixel: redraw its column range one row higher
    const c0 = Math.round(14.7 * S);
    const sub = grid(spr.w - c0, spr.h);
    for (let j = 0; j < spr.h; j++) for (let i = c0; i < spr.w; i++) {
      const my = (spr.h - j - 0.5) / S;
      if (my > 1.0) gset(sub, i - c0, j, spr.G.k[j * spr.w + i]);
    }
    const sx = flip ? x0 : x0 + c0;
    // clear under-row with the row below the cab and redraw the cab one up
    blit(g, sub, sx, top - 1, flip);
  }
  // cars, chocked on the decks (wheels still)
  const slots = [];
  for (let k = 0; k < 8; k++) slots.push(typeof load === "function" ? load(k) : k < load ? (typeof body === "function" ? body(k) : body) : null);
  const carL = CAR_MODELS.classic.L;
  slots.forEach((key, k) => {
    if (!key) return;
    const mx = 0.15 + (k % 4) * (carL + 0.12) + carL / 2;
    const deck = k < 4 ? spr.deckL : spr.deckU;
    hatchback(g, MX(mx), y - Math.round(deck * S), { scale: S, facing, body: key, shade: key === "H" ? "E" : undefined, light: key === "H" ? "e" : undefined, shadow: false, seed: seed + k });
  });
  // posts in front of the cars
  for (const px of [0.1, 3.7, 7.3, 10.9, 14.45]) {
    const i = Math.round(MX(px));
    g.rect(i, top + Math.round(spr.h - 4.0 * S), 1, Math.round((4.0 - 0.95) * S), "m");
    g.rect(i + (flip ? -1 : 1), top + Math.round(spr.h - 4.0 * S), 1, Math.round((4.0 - 0.95) * S), "K");
  }
  // exhaust stack behind the cab
  const st = Math.round(MX(14.85));
  g.rect(st - 1, top + Math.round(spr.h - 3.7 * S) - bob, 3, Math.round(2.6 * S), "K");
  g.rect(st, top + Math.round(spr.h - 3.7 * S) - bob, 1, Math.round(2.6 * S) - 1, "w");
  if (smoke) exhaust(g, st, top + Math.round(spr.h - 3.8 * S) - bob, { t, seed, size: Math.max(2, S * 0.35), dir: flip ? 1 : -1, key: "m", shade: "c" });
  // wheels
  const r = 0.5 * S;
  const stepPx = (1.5 * S) / 11;
  const q = Math.floor(travel / stepPx) * stepPx;
  const turn = (q / r) * (flip ? -1 : 1);
  for (const ax of [1.2, 2.4, 12.8, 13.9, 17.7]) wheel(g, MX(ax), y - r, r, turn);
  return { x: x0, y: top, w: spr.w, h: spr.h };
}

// --- cab-over truck --------------------------------------------------------------

/**
 * One export crate drawn natively (the industry.crate "export" look: planks,
 * corner battens, a band in a region key), (x0, y1) its bottom-left, w x h px.
 */
function crateBox(g, x0, y1, w, h, band, plain = "d") {
  const y0 = y1 - h;
  g.rect(x0, y0, w, h, "K");
  if (w < 5 || h < 4) {
    g.rect(x0 + 1, y0 + 1, w - 2, h - 2, "D");
    if (h >= 4) g.rect(x0 + 1, y0 + Math.floor(h / 2), w - 2, 1, band || plain);
    return;
  }
  g.rect(x0 + 1, y0 + 1, w - 2, h - 2, "D");
  for (let py = y0 + 3; py < y1 - 1; py += 3) g.rect(x0 + 1, py, w - 2, 1, "d");
  g.rect(x0 + 1, y0 + 1, w - 2, 1, "y");
  g.rect(x0 + 1, y0 + 1, 2, h - 2, plain);
  g.rect(x0 + w - 3, y0 + 1, 2, h - 2, plain);
  g.px(x0 + 1, y0 + 1, "y");
  if (band) g.rect(x0 + 1, y0 + Math.floor(h / 2) - 1, w - 2, 2, band);
}

const TRUCK = { L: 8.6, cab0: 6.42, cabBot: 0.78, cabTop: 3.0, deck: 1.3, deck0: 0.02, deck1: 6.22, axles: [2.55, 7.55], R: 0.5, tiltTop: 3.25, W: 2.45 };

function truckSideSprite(S, kind, cab, stripe, tilt, sides) {
  const T = TRUCK;
  const w = Math.round((T.L + 0.3) * S);
  const h = Math.round(3.5 * S);
  const G = grid(w, h);
  const R = (x0, y0, x1, y1, key) => {
    for (let j = Math.round(h - y1 * S); j < Math.round(h - y0 * S); j++) for (let i = Math.round(x0 * S); i < Math.round(x1 * S); i++) gset(G, i, j, key);
  };
  const [cs, cl] = BODY_RAMPS[cab] || ["a", "w"];
  const [ts, tl] = BODY_RAMPS[tilt] || ["q", "h"];
  R(0.15, 0.8, 8.15, 1.02, "a"); // chassis rails
  R(T.deck0, 1.0, T.deck1, T.deck, "D"); // deck
  R(6.2, 1.0, 6.4, 2.95, "m"); // headboard (cab guard)
  // cab: a slightly raked flat face, a roof visor
  const cabPts = [[T.cab0, T.cabBot], [T.L, T.cabBot], [T.L, 2.0], [T.L - 0.1, T.cabTop - 0.06], [T.L - 0.2, T.cabTop], [T.cab0, T.cabTop]].map(([mx, my]) => [mx * S, h - my * S]);
  gpoly(G, cabPts, cab);
  R(7.5, T.cabTop - 0.02, T.L - 0.12, T.cabTop + 0.1, cab); // visor
  R(6.28, 1.0, 6.42, 3.32, "m"); // exhaust stack
  if (kind === "tilt") {
    const top = T.tiltTop;
    gpoly(G, [[0.0, 1.3], [6.18, 1.3], [6.18, top], [0.08, top], [0.0, top - 0.08]].map(([mx, my]) => [mx * S, h - my * S]), tilt);
  }
  // front wheel well cut into the cab skirt
  const cy = h - T.R * S;
  for (const ax of T.axles) {
    const cx = ax * S;
    const ar = T.R * S + Math.max(1, S * 0.08);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      if (!gget(G, i, j)) continue;
      if (Math.hypot(i + 0.5 - cx, j + 0.5 - cy) <= ar && j > h - 1.25 * S) G.k[j * w + i] = null;
    }
  }
  inkOutline(G);
  // cab shading: a light rim along the roof and the back edge, the lower skirt and the face in shade
  for (let i = Math.round(T.cab0 * S) + 1; i < Math.round((T.L - 0.2) * S); i++) {
    for (let j = 0; j < h; j++) if (gget(G, i, j) === cab) { gset(G, i, j, cl); break; }
  }
  R(T.cab0 + 0.08, T.cabBot + 0.05, T.L - 0.06, 1.18, cs);
  R(T.L - 0.16, 1.18, T.L - 0.06, 2.0, cs);
  R(T.cab0 + 0.08, 1.45, T.L - 0.06, 1.62, stripe); // livery stripe
  // door with its window, a step and a handle
  R(7.02, 0.9, 7.06, 2.82, "K");
  R(8.06, 0.9, 8.1, 2.82, "K");
  R(7.16, 1.92, 8.0, 2.72, "u");
  R(7.16, 2.62, 8.0, 2.72, "B");
  for (let j = Math.round(h - 2.68 * S); j < Math.round(h - 1.96 * S); j++) {
    const i = Math.round(7.62 * S) - (j - Math.round(h - 2.68 * S)) + 1;
    if (gget(G, i, j) === "u") gset(G, i, j, "v");
  }
  R(6.58, 2.12, 6.92, 2.72, "u"); // rear quarter window
  R(6.58, 2.62, 6.92, 2.72, "B");
  R(7.18, 1.72, 7.4, 1.8, "K"); // handle
  R(7.3, 0.6, 7.95, 0.68, "m"); // step
  R(8.3, 0.52, 8.74, 0.8, "m"); // bumper
  R(8.3, 0.75, 8.74, 0.8, "w");
  R(8.48, 0.84, T.L, 1.04, "w"); // headlamp (off)
  R(8.48, 1.3, T.L, 1.36, "a"); // grille slats seen edge-on
  R(8.48, 1.68, T.L, 1.74, "a");
  R(7.95, T.cabTop + 0.06, 8.1, T.cabTop + 0.12, "y"); // marker lamps (off)
  R(6.6, T.cabTop + 0.0, 6.75, T.cabTop + 0.06, "y");
  R(8.6, 2.1, 8.66, 2.7, "K"); // mirror arm and glass
  R(8.66, 2.2, 8.82, 2.66, "m");
  R(4.85, 0.46, 5.95, 0.9, "m"); // fuel tank
  R(4.85, 0.82, 5.95, 0.9, "w");
  R(4.95, 0.46, 5.85, 0.52, "c");
  R(0.0, 0.8, 0.14, 1.0, "r"); // tail lamp (off)
  // deck edge: a lit plank top, dark rub rail
  R(T.deck0 + 0.04, 1.22, T.deck1 - 0.04, 1.27, "y");
  R(T.deck0 + 0.04, 1.04, T.deck1 - 0.04, 1.1, "d");
  // a flat mudguard over the rear wheel and a mud flap behind it
  R(T.axles[0] - 0.62, 0.98, T.axles[0] + 0.62, 1.06, "K");
  R(T.axles[0] - 0.7, 0.3, T.axles[0] - 0.62, 1.04, "K");
  if (kind === "tilt") {
    const top = T.tiltTop;
    R(0.06, top - 0.12, 6.12, top - 0.06, tl); // the roof seam catches light
    for (let x = 0.55; x < 6.0; x += 0.9) R(x, 1.38, x + Math.max(0.05, 1 / S), top - 0.12, ts); // hoop folds
    for (let x = 0.55; x < 6.0; x += 0.9) R(x + 1 / S, 1.5, x + 2 / S, top - 0.12, tl);
    R(0.06, 1.38, 6.12, 1.5, ts); // hem
    for (let x = 0.3; x < 6.0; x += 0.45) R(x, 1.4, x + 0.05, 1.46, "K"); // eyelets and the lashing cord
    R(0.06, 1.33, 6.12, 1.38, "K");
  }
  // side boards (flatbed): drawn in front of the load
  const Sd = grid(w, h);
  if (kind !== "tilt" && sides > 0) {
    const SR = (x0, y0, x1, y1, key) => {
      for (let j = Math.round(h - y1 * S); j < Math.round(h - y0 * S); j++) for (let i = Math.round(x0 * S); i < Math.round(x1 * S); i++) gset(Sd, i, j, key);
    };
    const top = T.deck + sides;
    SR(T.deck0, T.deck - 0.02, T.deck1, top, "m");
    inkOutline(Sd);
    SR(T.deck0 + 0.06, top - 0.1, T.deck1 - 0.06, top - 0.05, "w");
    for (let x = 1.55; x < 6.0; x += 1.55) SR(x, T.deck, x + 0.06, top - 0.02, "K"); // board joints / stakes
    for (let x = 0.5; x < 6.0; x += 1.55) SR(x, T.deck + 0.08, x + 0.12, T.deck + 0.16, "c"); // latches
  }
  return { G, Sd, w, h, cy };
}

function truckFrontSprite(S, kind, cab, stripe, tilt) {
  const T = TRUCK;
  const w = Math.round((T.W + 0.7) * S);
  const h = Math.round(3.5 * S);
  const G = grid(w, h);
  const cx = w / 2;
  const R = (x0, y0, x1, y1, key) => {
    for (let j = Math.round(h - y1 * S); j < Math.round(h - y0 * S); j++) for (let i = Math.round(cx + x0 * S); i < Math.round(cx + x1 * S); i++) gset(G, i, j, key);
  };
  const half = T.W / 2;
  const [cs, cl] = BODY_RAMPS[cab] || ["a", "w"];
  if (kind === "tilt") R(-half + 0.02, T.cabTop, half - 0.02, T.tiltTop, tilt);
  else R(-half + 0.3, T.cabTop, -half + 0.45, 3.32, "m"); // the stack peeks over the roof
  R(-half, T.cabBot, half, T.cabTop, cab); // cab face
  R(-half + 0.1, T.cabTop - 0.02, half - 0.1, T.cabTop + 0.1, cab); // visor
  R(-half + 0.06, 0.0, -half + 0.4, 0.95, "a"); // tyres under the cab
  R(half - 0.4, 0.0, half - 0.06, 0.95, "a");
  R(-half - 0.06, 0.5, half + 0.06, 0.84, "m"); // bumper
  R(-half - 0.3, 2.05, -half, 2.12, "K"); // mirror arms + glass
  R(half, 2.05, half + 0.3, 2.12, "K");
  R(-half - 0.34, 2.0, -half - 0.18, 2.62, "m");
  R(half + 0.18, 2.0, half + 0.34, 2.62, "m");
  inkOutline(G);
  R(-half + 0.08, T.cabTop - 0.1, half - 0.08, T.cabTop - 0.04, cl); // roof rim light
  R(-half + 0.08, 0.86, half - 0.08, 1.2, cs); // lower face in shade
  R(half - 0.12, 0.86, half - 0.06, T.cabTop - 0.1, cs); // right edge turns away
  R(-half + 0.08, 1.45, half - 0.08, 1.6, stripe);
  R(-half + 0.16, 1.92, half - 0.16, 2.78, "K"); // windscreen frame
  R(-half + 0.22, 1.98, half - 0.22, 2.72, "u");
  R(-0.03, 1.98, 0.03, 2.72, "K"); // centre pillar
  R(-half + 0.22, 2.64, half - 0.22, 2.72, "B");
  R(-0.75, 1.24, 0.75, 1.42, "K"); // grille
  for (let k = 0; k < 4; k++) R(-0.7 + k * 0.38, 1.27, -0.7 + k * 0.38 + 0.26, 1.39, "a");
  R(-half + 0.06, 0.58, -half + 0.5, 0.82, "K"); // headlamp housings (off)
  R(half - 0.5, 0.58, half - 0.06, 0.82, "K");
  R(-half + 0.1, 0.62, -half + 0.46, 0.78, "w");
  R(half - 0.46, 0.62, half - 0.1, 0.78, "w");
  R(-0.3, 0.6, 0.3, 0.78, "w"); // number plate
  for (const mx of [-0.7, -0.1, 0.5]) R(mx, T.cabTop + 0.06, mx + 0.2, T.cabTop + 0.12, "y"); // roof markers
  // a wiper resting on each half of the screen
  for (const sg of [-1, 1]) {
    const x0 = Math.round(cx + sg * 0.2 * S);
    const yb = Math.round(h - 2.02 * S);
    for (let k = 0; k < Math.round(0.7 * S); k++) gset(G, x0 + sg * k, yb - Math.floor(k * 0.25), "K");
  }
  // the sky reflection across the glass
  for (let j = Math.round(h - 2.7 * S); j < Math.round(h - 2.0 * S); j++) for (let i = Math.round(cx - half * S); i < Math.round(cx + half * S); i++) {
    const u = (i - cx) + (j - (h - 2.7 * S)) * 1.4;
    if (gget(G, i, j) === "u" && u > -0.6 * S && u < -0.6 * S + Math.max(1, S * 0.12)) gset(G, i, j, "v");
  }
  return { G, w, h, lamps: [[cx - (half - 0.28) * S, h - 0.7 * S], [cx + (half - 0.28) * S, h - 0.7 * S]], markers: [-0.6, 0.0, 0.6].map((mx) => [cx + mx * S, h - (T.cabTop + 0.09) * S]) };
}

/**
 * A 1980s European cab-over rigid truck (8.6 m: 95 px long, 33 px to the cab
 * roof at 11 px/m), flatbed with drop sides or a canvas tilt, carrying export
 * crates (1.2 x 1.0 m, 13x11 px at 11 px/m) in two rows. (x, y) is the ground
 * point under the middle of the truck. No maker's badge or lettering.
 * o: view "side" | "front" (head-on); kind "flatbed" | "tilt"; facing 1 (cab
 *    right) | -1; scale (px/m, default 11); load: crate count (bottom row
 *    first, from the cab back) | array of band keys (null = an empty slot) |
 *    fn(slot) -> band key | null (a region key 5-0 bands the crate; "d" is
 *    plain); sides (drop-side height in m, default 0.32; 0 none); cab /
 *    stripe / tilt keys (default b / z / p); travel (px: turns the wheels);
 *    moving (1 px bob over bumps); idle (engine shake on a 10 fps step);
 *    t (s), seed; lights (head, tail and amber roof markers lit); beam
 *    (headlamp beam and road pool); reverse (white reversing lamp);
 *    driver true | "elbow" (an arm on the sill) | false; smoke (stack puffs,
 *    default true); shadow (default true).
 * Returns { x, y, w, h, deck } with deck { x0, x1, y } the load bed in screen
 * px (side view), so a scene can stack its own cargo or a worker.
 */
export function truck(g, x, y, { view = "side", kind = "flatbed", facing = 1, scale = 11, load = 0, sides = 0.32, cab = "b", stripe = "z", tilt = "p", travel = 0, moving = false, idle = false, t = 0, seed = 1, lights = false, beam = false, reverse = false, driver = true, smoke = true, shadow = true } = {}) {
  const T = TRUCK;
  const S = Math.max(3, Math.round(scale));
  const bob = bobOf({ moving, idle, travel, t, seed, S, period: 0.9 });
  if (view === "front") {
    const spr = memo(`truckF|${S}|${kind}|${cab}|${stripe}|${tilt}`, () => truckFrontSprite(S, kind, cab, stripe, tilt));
    const x0 = Math.round(x - spr.w / 2);
    const top = y - spr.h;
    if (shadow) g.ditherEllipse(x, y, spr.w * 0.5, Math.max(1.5, S * 0.18), "a");
    if (beam) for (const [lx] of spr.lamps) g.opacity(0.7).ditherEllipse(x0 + lx, y + S * 0.6, S * 0.9, S * 0.4, "y");
    blit(g, spr.G, x0, top - bob);
    // tyres stay on the ground (redraw the bottom rows unbobbed)
    if (bob) g.rect(x0 + Math.round(spr.w / 2 - (T.W / 2 - 0.06) * S), y - 1, Math.round((T.W - 0.12) * S), 1, "K");
    if (driver) {
      const dx = x0 + Math.round(spr.w / 2 + 0.55 * S);
      const dy = top - bob + Math.round(spr.h - 2.0 * S);
      const hr = Math.max(1, S * 0.13);
      g.rect(Math.round(dx - S * 0.25), dy - Math.round(S * 0.2), Math.round(S * 0.5), Math.round(S * 0.2), "z");
      g.ellipse(dx, dy - Math.round(S * 0.32), hr, hr * 1.15, "2");
      g.rect(Math.round(dx - hr), Math.round(dy - S * 0.32 - hr * 1.15), Math.round(hr * 2), Math.max(1, Math.round(hr * 0.7)), "d");
    }
    if (lights) {
      for (const [lx, ly] of spr.lamps) {
        g.ditherEllipse(x0 + lx, top - bob + ly, S * 0.42, S * 0.24, "l");
        g.rect(Math.round(x0 + lx - S * 0.16), Math.round(top - bob + ly - S * 0.06), Math.max(2, Math.round(S * 0.32)), Math.max(1, Math.round(S * 0.12)), "W");
      }
      for (const [mx, my] of spr.markers) g.rect(Math.round(x0 + mx) - 1, Math.round(top - bob + my) - 1, Math.max(2, Math.round(S * 0.2)), Math.max(1, Math.round(S * 0.08)), "Y");
    }
    if (smoke && kind !== "tilt") exhaust(g, x0 + Math.round(spr.w / 2 - (T.W / 2 - 0.37) * S), top - bob + Math.round(spr.h - 3.32 * S), { t, seed, size: Math.max(2, S * 0.3), dir: -0.4, rise: 1.4, alpha: 0.7, key: "m", shade: "c" });
    return { x: x0, y: top, w: spr.w, h: spr.h, view: "front" };
  }
  const spr = memo(`truckS|${S}|${kind}|${cab}|${stripe}|${tilt}|${sides}`, () => truckSideSprite(S, kind, cab, stripe, tilt, sides));
  const flip = facing < 0;
  const x0 = Math.round(x - spr.w / 2);
  const top = y - spr.h;
  const MX = (mx) => (flip ? x0 + spr.w - mx * S : x0 + mx * S);
  const MY = (my) => Math.round(y - my * S) - bob;
  if (shadow) groundShadow(g, x0 + 2, x0 + spr.w - Math.round(0.3 * S), y, S);
  if (beam) {
    const dir = flip ? -1 : 1;
    const hx = Math.round(MX(T.L + 0.05));
    const hy = MY(0.94);
    const len = Math.round(S * 6);
    for (let i = 2; i < len; i++) {
      const spread = Math.floor(i * 0.3);
      for (let j = -Math.floor(spread / 3); j <= spread; j++) {
        const gx = hx + dir * i;
        const gy = hy + j;
        if (gy < y - 1 && (gx & 3) === 0 && (gy & 3) === ((gx >> 2) & 1) * 2 && hash(7, i) < 1 - i / len) g.px(gx, gy, "h");
      }
    }
    g.ditherEllipse(hx + dir * len * 0.62, y, len * 0.42, Math.max(1, S * 0.12), "y");
  }
  blit(g, spr.G, x0, top - bob, flip);
  // the load: crates in two rows from the headboard back
  const cw = Math.max(3, Math.round(1.2 * S));
  const chh = Math.max(3, Math.round(1.0 * S));
  const deckY = MY(T.deck);
  const cols = Math.floor(((T.deck1 - T.deck0 - 0.1) * S) / cw);
  const slots = [];
  for (let k = 0; k < cols * 2; k++) slots.push(Array.isArray(load) ? load[k] ?? null : typeof load === "function" ? load(k) : k < load ? "d" : null);
  if (kind !== "tilt") {
    slots.forEach((band, k) => {
      if (!band) return;
      const c = k % cols;
      const row = Math.floor(k / cols);
      if (row === 1 && !slots[c]) return; // nothing stacks on air
      const mx = T.deck1 - 0.08 - (c + 1) * (cw / S) - c * (1 / S);
      const bx = flip ? Math.round(MX(mx)) - cw : Math.round(MX(mx));
      crateBox(g, bx, deckY - row * chh, cw, chh, band === "d" ? null : band);
    });
    blit(g, spr.Sd, x0, top - bob, flip);
  }
  // the driver in the cab window
  if (driver) {
    const hx = Math.round(MX(7.62));
    const hy = MY(2.18);
    const hr = Math.max(1, S * 0.13);
    g.rect(Math.round(hx - S * 0.28), MY(2.02), Math.round(S * 0.56), Math.max(1, Math.round(S * 0.12)), "z");
    g.ellipse(hx, hy, hr, hr * 1.15, "2");
    g.rect(Math.round(hx - hr), Math.round(hy - hr * 1.15), Math.round(hr * 2), Math.max(1, Math.round(hr * 0.7)), "d");
    if (driver === "elbow") {
      const ex = Math.round(MX(7.7));
      g.rect(flip ? ex - Math.round(S * 0.4) : ex, MY(1.98), Math.round(S * 0.4), Math.max(2, Math.round(S * 0.14)), "z");
      g.rect(flip ? ex - Math.round(S * 0.4) : ex + Math.round(S * 0.3), MY(1.98), Math.max(1, Math.round(S * 0.12)), Math.max(2, Math.round(S * 0.14)), "2");
    }
  }
  if (lights || reverse) {
    const tl = Math.round(MX(flip ? 0.14 : 0.0));
    if (lights) {
      g.rect(tl, MY(1.0), Math.max(1, Math.round(0.14 * S)), Math.max(1, Math.round(0.2 * S)), "R");
      g.ditherEllipse(Math.round(MX(-0.2)), y - 1, S * 0.4, Math.max(1, S * 0.08), "r");
    }
    if (reverse) g.rect(tl, MY(0.84), Math.max(1, Math.round(0.14 * S)), 1, "W");
  }
  if (lights) {
    const hl = Math.round(MX(flip ? T.L : 8.48));
    g.rect(hl, MY(1.04), Math.max(1, Math.round(0.12 * S)), Math.max(1, Math.round(0.2 * S)), "l");
    g.px(Math.round(MX(T.L)) - (flip ? 0 : 1), MY(0.96), "W");
    for (const mx of [6.6, 7.95]) g.rect(Math.round(MX(flip ? mx + 0.15 : mx)), MY(T.cabTop + 0.12), Math.max(1, Math.round(0.15 * S)), Math.max(1, Math.round(0.06 * S)), "Y");
    g.ditherEllipse(Math.round(MX(T.L + 0.1)), MY(0.94), Math.max(1.5, S * 0.18), Math.max(1.5, S * 0.14), "l");
  }
  // wheels: they never bob
  const r = T.R * S;
  const stepPx = (1.5 * S) / 11;
  const q = Math.floor(travel / stepPx) * stepPx;
  const turn = (q / r) * (flip ? -1 : 1);
  for (const ax of T.axles) wheel(g, Math.round(MX(ax) * 2) / 2, y - r, r, turn, { hub: "m", hubLight: "w" });
  if (smoke) exhaust(g, Math.round(MX(6.35)), MY(3.34) - 1, { t, seed, size: Math.max(2, S * 0.3), dir: flip ? 1 : -1, rise: 1.4, alpha: idle || moving ? 0.8 : 0.5, key: "m", shade: "c" });
  const dx0 = Math.round(MX(flip ? T.deck1 : T.deck0));
  const dx1 = Math.round(MX(flip ? T.deck0 : T.deck1));
  return { x: x0, y: top - bob, w: spr.w, h: spr.h, view: "side", deck: { x0: dx0, x1: dx1, y: deckY } };
}

// meta: catalogue for the kit gallery (toolkits/pixel-space/tools/kitsheet.mjs); `demo` is
// one small cell showing the asset with its default params at time t.
export const meta = [
  { name: "vehicles.busSide", tags: ["vehicle", "bus", "modern", "transit"], params: { beam: "bool", doorOpen: "bool", letter: "char", travel: "px", livery: "[key, key]" },
    demo: { w: 120, h: 44, draw: (g, t) => busSide(g, 40, 6, { beam: true, letter: "A", travel: t * 30 }) } },
  { name: "vehicles.busBadge", tags: ["vehicle", "map", "info"], params: { letter: "char", ring: "palette key" }, demo: { w: 30, h: 24, draw: (g) => busBadge(g, 4, 4, { letter: "A" }) } },
  { name: "vehicles.hatchback", tags: ["vehicle", "car", "hero", "1980s", "hatchback"],
    params: { view: "side|rear|front34|icon|far", scale: "px/m", facing: "1|-1", model: "classic|rival|modern", body: "key", shade: "key", light: "key", state: "new|painted|primer|shell", travel: "px", moving: "bool", idle: "bool", t: "s", seed: "int", heater: "0-1", frost: "0-1", lights: "bool", beam: "bool", sticker: "bool|{key,text}", sign: "[lines]|fn" },
    demo: { w: 150, h: 76, draw: (g, t) => {
      g.rect(0, 0, 150, 76, "N");
      g.rect(0, 56, 150, 20, "c");
      hatchback(g, 30, 56, { view: "side", travel: t * 60, moving: true, lights: true, t });
      hatchback(g, 110, 72, { view: "rear", scale: 44, heater: Math.min(1, t * 0.8), frost: 1, lights: true, t });
    } } },
  { name: "vehicles.sedan", tags: ["vehicle", "car", "1980s", "american"], params: { view: "side|front34|rear", scale: "px/m", facing: "1|-1", body: "key", travel: "px", moving: "bool", chrome: "bool", beam: "bool" },
    demo: { w: 80, h: 26, draw: (g, t) => (g.rect(0, 0, 80, 26, "B"), g.rect(0, 20, 80, 6, "c"), sedan(g, 40, 21, { travel: t * 60, moving: true, t })) } },
  { name: "vehicles.freightTrain", tags: ["vehicle", "train", "rail", "path"], params: { path: "{point(d)}|[[x,y]]", s: "px", cars: "n", load: "fn(i) -> {body, count}", scale: "px/m", t: "s", smoke: "bool" },
    demo: { w: 240, h: 70, draw: (g, t) => {
      g.rect(0, 0, 240, 70, "B");
      const pts = [[-20, 60], [60, 60], [140, 46], [200, 40], [260, 40]];
      const P = polyPath(pts);
      for (let d = 0; d < P.length; d++) { const [px, py] = P.point(d); g.px(Math.round(px), Math.round(py), "K"); g.px(Math.round(px), Math.round(py) + 1, "d"); }
      freightTrain(g, P, 250 + t * 40, { cars: 3, t });
    } } },
  { name: "vehicles.carCarrier", tags: ["vehicle", "truck", "transport"], params: { facing: "1|-1", load: "0-8|fn(slot)", body: "key", travel: "px", moving: "bool", t: "s", cab: "key", stripe: "key", scale: "px/m" },
    demo: { w: 230, h: 64, draw: (g, t) => (g.rect(0, 0, 230, 64, "B"), g.rect(0, 56, 230, 8, "c"), carCarrier(g, 115, 58, { travel: t * 60, moving: true, t })) } },
  { name: "vehicles.truck", tags: ["vehicle", "truck", "1980s", "cab-over", "freight"],
    params: { view: "side|front", kind: "flatbed|tilt", facing: "1|-1", scale: "px/m", load: "n | [band key|null] | fn(slot)", sides: "m", cab: "key", stripe: "key", tilt: "key", travel: "px", moving: "bool", idle: "bool", t: "s", seed: "int", lights: "bool", beam: "bool", reverse: "bool", driver: "bool|elbow", smoke: "bool" },
    demo: { w: 250, h: 50, draw: (g, t) => {
      g.rect(0, 0, 250, 50, "B");
      g.rect(0, 42, 250, 8, "c");
      truck(g, 56, 46, { load: (k) => (k < 5 ? "8" : k < 8 ? "9" : null), travel: t * 50, moving: true, t });
      truck(g, 160, 46, { kind: "tilt", facing: -1, idle: true, lights: true, t });
      truck(g, 226, 46, { view: "front", lights: true, t });
    } } },
  { name: "vehicles.freightTrain crates + bunting", tags: ["vehicle", "train", "rail", "crates", "bunting"],
    params: { load: "fn(i) -> { kind: 'crates', crates: n | [band key|null], band }", bunting: "bool | { colors, sag, wind 0-1, size }" },
    demo: { w: 480, h: 64, draw: (g, t) => {
      g.rect(0, 0, 480, 64, "B");
      const P = polyPath([[-20, 58], [500, 58]]);
      g.rect(0, 59, 480, 5, "c");
      g.rect(0, 58, 480, 1, "K");
      freightTrain(g, P, 440 + t * 30, { scale: 11, cars: 1, t, bunting: { wind: Math.min(1, t) }, load: () => ({ kind: "crates", crates: Array.from({ length: 20 }, (_, k) => (k < 17 ? (k % 2 ? "7" : "0") : null)) }) });
    } } },
  { name: "vehicles.hatchback model fifties", tags: ["vehicle", "car", "1950s", "saloon"],
    params: { model: "fifties (CAR_MODELS.fifties)", body: "key (b, w, P...)", chrome: "bool", view: "side|rear|front34|far|icon" },
    demo: { w: 200, h: 40, draw: (g, t) => {
      g.rect(0, 0, 200, 40, "u");
      g.rect(0, 32, 200, 8, "c");
      hatchback(g, 26, 34, { model: "fifties", body: "b", chrome: true, travel: t * 40, moving: true });
      hatchback(g, 72, 34, { model: "fifties", body: "P", chrome: true });
      hatchback(g, 140, 34, { model: "fifties", body: "w", chrome: true, scale: 22 });
    } } },
  { name: "vehicles.hatchback dust", tags: ["vehicle", "car", "hero", "dust", "writing"],
    params: { dust: "0-1 (rear: grime on the glass, melted by the heater lines)", writing: "string | [lines] (finger writing wiped in the dust)", write: "0-1 (writing revealed stroke by stroke)", writingFont: "silkscreen|pixelify|tiny (3x5 hand font for small glass)" },
    demo: { w: 160, h: 76, draw: (g, t) => {
      g.rect(0, 0, 160, 76, "u");
      g.rect(0, 62, 160, 14, "c");
      hatchback(g, 40, 72, { view: "rear", scale: 44, dust: 1, writing: ["LEFTOVER", "1991 CARS"], write: Math.min(1, t * 1.2), t });
      hatchback(g, 120, 72, { view: "rear", scale: 44, dust: 1, writing: ["LEFTOVER", "1991 CARS"], heater: Math.min(1, t * 0.8), lights: true, t });
    } } },
];

// A driving-school car: side view, front cutaway with dual brake pedals, the
// pedal insert (2026-11). Code and catalogue entries in ./sets.js.
export { lessonCar, lessonCarInterior, dualPedals } from "./sets.js";
