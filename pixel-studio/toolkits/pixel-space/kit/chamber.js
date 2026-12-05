// Chambers: the seat charts and furniture of an assembly room, as a model.
// A hemicycle of lamp seats in tiers, desks in arcs, a rostrum and a
// figurine gallery. Every seat or desk carries a state lamp whose colour AND
// shape say what it is, so the chart reads without colour alone:
//
//   state    lens (scale 2+)             keys (fill / shade)
//   yellow   diamond with a lit top px   O / o
//   mint     square with an ink notch    C / i
//   lit      soft round bulb             l / y     lit, no party
//   flood    soft round, cream           W / l     under a flood light
//   off      dark round lens             a / K     not on the ballot
//   grey     round, blinking 2 Hz        w / c     not called / not scored
//   other    plain square                m / c     a third party
//
// Nothing here names a country, a party or a person: the film passes the
// states (in angle order: index 0 is the viewer's leftmost seat), counts and
// tag text in. Scales are native redraws, never zooms:
//   hemicycle seats   1: 2x2 on a 3 px pitch   2: 5x5 (3x3 lens)   4: 12x10   8: 24 px lamp with filament
//   desks             1: 4x3   2: 8x6   4: 40x24 (tag readable)   8: 120x70 (enamel tag 64x14)
// Model scale (world.md): a figurine is 6 px at scale 1, 12 px at scale 2.
//
// Times (t0, strikeAt, clickAt, bolt.t0) are on the same clock as `t`
// (absolute film seconds when a scene passes ctx.cue(...)).

import { hash } from "../runtime/rng.js";
import { step, cycle } from "../runtime/clock.js";

const FRAME = 1 / 30;
const TAU = Math.PI * 2;
const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);

// ------------------------------------------------------------------ lamps

/** Keys per seat/desk state: lens fill, shade, light (top rim), glow (halo, scale 4+). */
export const STATE_KEYS = Object.freeze({
  yellow: { fill: "O", shade: "o", light: "W", glow: "o", on: true },
  mint: { fill: "C", shade: "i", light: "W", glow: "i", on: true },
  lit: { fill: "l", shade: "y", light: "W", glow: "y", on: true },
  flood: { fill: "W", shade: "l", light: "W", glow: "l", on: true },
  off: { fill: "a", shade: "K", light: "c", glow: null, on: false },
  grey: { fill: "w", shade: "c", light: "W", glow: null, on: false },
  other: { fill: "m", shade: "c", light: "w", glow: null, on: false },
  // Neutral party aliases (appended 2026-11-06): d1 draws as yellow (O o,
  // diamond), d2 as mint (C i, notched square); the film maps its parties to them.
  d1: { fill: "O", shade: "o", light: "W", glow: "o", on: true },
  d2: { fill: "C", shade: "i", light: "W", glow: "i", on: true },
});
const GREY_DIM = { fill: "c", shade: "a", light: "w", glow: null, on: false };
const FLASH = { fill: "W", shade: "l", light: "W", glow: "l", on: true };
const SHAPES = { yellow: "diamond", mint: "notch", lit: "round", flood: "round", off: "round", grey: "round", other: "square", d1: "diamond", d2: "notch" };
export const SEAT_STATES = Object.freeze(Object.keys(STATE_KEYS).filter((k) => k !== "d1" && k !== "d2"));
/** The neutral party aliases (d1 = O o diamond, d2 = C i notch); SEAT_STATES keeps its original list. */
export const PARTY_STATES = Object.freeze(["d1", "d2"]);

function keysFor(state, t, seed = 0) {
  if (state === "grey") return cycle(t, 2, 4) === 0 ? STATE_KEYS.grey : GREY_DIM; // 2 Hz, in unison
  return STATE_KEYS[state] || STATE_KEYS.off;
}

/** Inside test of an L x L lens (L odd) for a shape, dx/dy in -r..r. */
function lensInside(shape, L, dx, dy) {
  const r = (L - 1) / 2;
  if (Math.abs(dx) > r || Math.abs(dy) > r) return false;
  if (shape === "diamond") return Math.abs(dx) + Math.abs(dy) <= r;
  if (shape === "round") return L <= 3 ? true : dx * dx + dy * dy <= r * r + r * 0.5;
  return true; // notch, square
}

/**
 * One state lens, L x L (odd), centred on (cx, cy). Shapes: diamond, notch
 * (square with an ink notch top right), round, square. Lit lenses of 9 px and
 * more show a filament.
 */
export function lens(g, cx, cy, L, state, { t = 0, keys = null, shape = null, filament = null } = {}) {
  const K = keys || keysFor(state, t);
  const sh = shape || SHAPES[state] || "round";
  const r = (L - 1) / 2;
  const n = Math.max(1, Math.floor(L / 5));
  cx = Math.round(cx);
  cy = Math.round(cy);
  for (let dy = -r; dy <= r; dy++) {
    for (let dx = -r; dx <= r; dx++) {
      if (!lensInside(sh, L, dx, dy)) continue;
      let key = K.fill;
      if (sh === "notch" && dx > r - n && dy < -r + n) key = "K";
      else if (sh === "round" && L <= 3 && Math.abs(dx) === 1 && Math.abs(dy) === 1) key = K.shade;
      else if (!lensInside(sh, L, dx + 1, dy + 1) && (dx > 0 || dy > 0)) key = K.shade;
      else if (!lensInside(sh, L, dx - 1, dy - 1) && dy < 0) key = K.light;
      g.px(cx + dx, cy + dy, key);
    }
  }
  if (L >= 9) {
    // Filament: a zigzag across the middle; a glass glint top left.
    const fk = filament || (K.on ? "W" : "c");
    const half = Math.floor(r * 0.6);
    for (let dx = -half; dx <= half; dx++) {
      const up = Math.abs(dx) % 2 === 0 ? 0 : -1;
      g.px(cx + dx, cy + up, fk);
      if (K.on && dx > -half && dx < half) g.px(cx + dx, cy + up + 1, "Y");
    }
    g.px(cx - half - 1, cy + 1, K.on ? "Y" : "a");
    g.px(cx + half + 1, cy + 1, K.on ? "Y" : "a");
    g.px(cx - Math.ceil(r * 0.5), cy - Math.ceil(r * 0.5), K.on ? "W" : "w");
    g.px(cx - Math.ceil(r * 0.5) + 1, cy - Math.ceil(r * 0.5), K.on ? "W" : "w");
  }
}

// ------------------------------------------------------------- geometry

const deg = (d) => (d * Math.PI) / 180;

function arcTable(a, b, span, samples = 96) {
  const th0 = Math.PI / 2 + deg(span) / 2;
  const th1 = Math.PI / 2 - deg(span) / 2;
  const cum = [0];
  const ths = [th0];
  let L = 0;
  for (let k = 1; k <= samples; k++) {
    const thA = th0 + ((th1 - th0) * (k - 1)) / samples;
    const thB = th0 + ((th1 - th0) * k) / samples;
    L += Math.hypot(a * (Math.cos(thB) - Math.cos(thA)), b * (Math.sin(thB) - Math.sin(thA)));
    cum.push(L);
    ths.push(thB);
  }
  return { L, cum, ths };
}

function thetaAt(tab, s) {
  const { cum, ths } = tab;
  let lo = 0;
  let hi = cum.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (cum[mid] <= s) lo = mid;
    else hi = mid;
  }
  const u = (s - cum[lo]) / (cum[hi] - cum[lo] || 1);
  return ths[lo] + (ths[hi] - ths[lo]) * u;
}

/** Split `n` items over weights by largest remainder (each part >= 0, sum exact). */
function apportion(n, weights) {
  const tot = weights.reduce((s, w) => s + w, 0) || 1;
  const raw = weights.map((w) => (n * w) / tot);
  const out = raw.map(Math.floor);
  let left = n - out.reduce((s, v) => s + v, 0);
  const order = raw.map((v, i) => [v - Math.floor(v), i]).sort((p, q) => q[0] - p[0] || p[1] - q[1]);
  for (let k = 0; left > 0; k = (k + 1) % order.length, left--) out[order[k][1]]++;
  return out;
}

const HEMI = { seats: 435, rows: 10, rx0: 26, rx1: 80, squash: 0.5, span: 180 };

/**
 * Seats per tier (inner -> outer) for `seats` in `rows` tiers, each tier's
 * share proportional to its arc length (the standard parliament-chart
 * allocation). Same option names as hemicycle (scale-1 radii).
 */
export function hemicycleTiers(seats = HEMI.seats, rows = HEMI.rows, { rx0 = HEMI.rx0, rx1 = HEMI.rx1, squash = HEMI.squash, span = HEMI.span } = {}) {
  const lens = [];
  for (let i = 0; i < rows; i++) {
    const a = rows > 1 ? rx0 + ((rx1 - rx0) * i) / (rows - 1) : rx0;
    lens.push(arcTable(a, a * squash, span, 48).L);
  }
  return apportion(seats, lens);
}

/**
 * Seat centres of a hemicycle, in angle order (index 0 = the viewer's
 * leftmost seat, sweeping to the right; ties inner tier first), so a wedge
 * of consecutive indices is a wedge of the chart. Seats in a tier sit evenly
 * by arc length. facing "up": the classic chart (arcs above the centre);
 * "down": the room seen from its open side (the rostrum at the back, the
 * tiers curving toward the camera). `tiers` overrides the allocation (e.g.
 * an extra outer tier bolted on: [...hemicycleTiers(357, 10), 29]).
 * order "exact": sort by each seat's arc fraction (2k+1)/2n in integers
 * (every tier is the same ellipse scaled, so that fraction fixes the angle),
 * ties inner tier first. Same positions; only seats at exactly the same
 * angle can change places. Use it when the index must be identical in every
 * JS engine: the default float-theta sort orders those exact ties by
 * Math.sin/cos rounding, which differs between V8 builds (Node 20 vs
 * Chromium 130). The default stays as it is so existing films keep their pixels.
 * Returns [{ x, y, i, tier, theta }] (theta in radians, pi = left).
 */
export function hemicycleLayout(cx, cy, { seats = HEMI.seats, rows = HEMI.rows, tiers = null, rx0 = HEMI.rx0, rx1 = HEMI.rx1, squash = HEMI.squash, span = HEMI.span, scale = 1, facing = "up", order = "theta" } = {}) {
  const counts = tiers || hemicycleTiers(seats, rows, { rx0, rx1, squash, span });
  const nT = counts.length;
  const step0 = rows > 1 ? (rx1 - rx0) / (rows - 1) : 6;
  const sgn = facing === "down" ? 1 : -1;
  const out = [];
  for (let i = 0; i < nT; i++) {
    const a = (rx0 + step0 * i) * scale;
    const b = a * squash;
    const tab = arcTable(a, b, span);
    const n = counts[i];
    for (let k = 0; k < n; k++) {
      const th = thetaAt(tab, ((k + 0.5) / n) * tab.L);
      out.push({ x: Math.round(cx + a * Math.cos(th)), y: Math.round(cy + sgn * b * Math.sin(th)), tier: i, theta: th, k });
    }
  }
  if (order === "exact") out.sort((p, q) => (2 * p.k + 1) * counts[q.tier] - (2 * q.k + 1) * counts[p.tier] || p.tier - q.tier);
  else out.sort((p, q) => q.theta - p.theta || p.tier - q.tier);
  out.forEach((s, i) => (s.i = i));
  return out;
}

/** Ripple timing: for each seat index, the time its state changes (or null). */
function rippleTimes(states, ripple, layout) {
  const { from, t0 = 0, rate = 12, by = "angle", start = "auto" } = ripple;
  const n = states.length;
  const before = (i) => (Array.isArray(from) ? from[i] : from);
  const changed = [];
  for (let i = 0; i < n; i++) if (before(i) != null && before(i) !== states[i]) changed.push(i);
  const times = new Array(n).fill(null);
  if (!changed.length) return { times, before };
  const lo = changed[0];
  const hi = changed[changed.length - 1];
  let dir = start === "left" ? 1 : start === "right" ? -1 : 0;
  if (!dir) dir = hi + 1 < n && states[hi + 1] === states[hi] ? -1 : lo - 1 >= 0 && states[lo - 1] === states[lo] ? 1 : -1;
  const origin = dir === 1 ? lo : hi;
  const ord = changed.slice().sort((p, q) => {
    if (by === "tier") {
      const dt = layout[p].tier - layout[q].tier;
      if (dt) return dt;
    }
    return Math.abs(p - origin) - Math.abs(q - origin);
  });
  ord.forEach((i, k) => (times[i] = t0 + k / rate));
  return { times, before };
}

// --------------------------------------------------------------- seats

/**
 * One hemicycle seat centred on (x, y) at `scale` 1 | 2 | 4 | 8, in a
 * state. `flash` draws the 1-frame cream flash of a ripple. Scale 1 is a
 * 2x2 lamp; 2 a 3x3 lens on a bench; 4 a 5x5 lens under a hood on a bench
 * (12x10); 8 a 24 px lamp with its filament, hood and glow.
 */
export function seat(g, x, y, { state = "off", scale = 1, t = 0, flash = false, seed = 1, dim = false, bench = true, flood = false } = {}) {
  x = Math.round(x);
  y = Math.round(y);
  const K0 = flash ? FLASH : keysFor(state, t);
  const K = dim && K0.on ? { ...K0, fill: K0.shade, light: K0.fill } : K0;
  const wood = flood ? { top: "l", body: "D", edge: "y" } : { top: "D", body: "d", edge: "D" };
  if (scale <= 1) {
    g.px(x - 1, y - 1, K.fill);
    g.px(x, y - 1, flash ? "W" : K.fill);
    g.px(x - 1, y, K.fill);
    g.px(x, y, K.shade === "K" ? K.fill : K.shade);
    return;
  }
  if (scale === 2) {
    if (bench) {
      g.rect(x - 2, y + 1, 5, 1, wood.top);
      g.rect(x - 2, y + 2, 5, 1, wood.body);
    }
    lens(g, x, y - 1, 3, state, { t, keys: K, shape: flash ? "round" : null });
    return;
  }
  if (scale === 4) {
    if (bench) {
      g.rect(x - 6, y + 1, 12, 1, wood.edge === "y" ? "y" : "D");
      g.rect(x - 6, y + 2, 12, 2, wood.body);
      g.rect(x - 6, y + 4, 12, 1, "K");
      if (hash(seed, x, y) < 0.5) g.px(x - 4 + Math.floor(hash(seed, y, x) * 8), y + 3, "D");
    }
    if (K.on) g.ditherEllipse(x, y - 2, 5, 4, K.glow);
    g.rect(x - 1, y, 3, 1, "K"); // lamp foot
    lens(g, x, y - 2, 5, state, { t, keys: K, shape: flash ? "round" : null });
    g.rect(x - 3, y - 6, 7, 1, "K");
    g.rect(x - 2, y - 7, 5, 1, "K");
    g.rect(x - 2, y - 6, 5, 1, "m");
    g.px(x - 1, y - 6, "w");
    return;
  }
  // scale 8: the ECU lamp (24 px).
  if (bench) {
    g.rect(x - 12, y + 1, 24, 1, "K");
    g.rect(x - 12, y + 2, 24, 2, flood ? "l" : "D");
    g.rect(x - 12, y + 3, 24, 1, flood ? "y" : "D");
    g.rect(x - 12, y + 4, 24, 4, wood.body);
    g.rect(x - 12, y + 8, 24, 1, "K");
    for (let k = 0; k < 3; k++) {
      const gx = x - 10 + Math.floor(hash(seed, x, y, k) * 18);
      g.rect(gx, y + 5 + (k % 3), 2 + (k % 2), 1, "D");
    }
  }
  if (K.on) {
    g.ditherEllipse(x, y - 6, 11, 10, K.glow);
    g.ditherEllipse(x, y - 6, 8, 7, K.glow);
  }
  // Stalk and foot.
  g.rect(x - 3, y, 7, 1, "K");
  g.rect(x - 2, y - 1, 5, 1, "m");
  g.rect(x - 1, y - 1, 1, 1, "w");
  // Glass with a 1 px ink rim.
  const sh = flash ? "round" : SHAPES[state] || "round";
  for (let dy = -6; dy <= 6; dy++) for (let dx = -6; dx <= 6; dx++) if (lensInside(sh, 13, dx, dy) && !lensInside(sh, 11, dx, dy)) g.px(x + dx, y - 7 + dy, "K");
  lens(g, x, y - 7, 11, state, { t, keys: K, shape: sh, filament: K.on ? (flash ? "W" : "Y") : "c" });
  if (K.on) {
    g.px(x - 1, y - 7, "W");
    g.px(x + 1, y - 7, "W");
  }
  // Hood.
  g.rect(x - 7, y - 15, 15, 1, "K");
  g.rect(x - 6, y - 16, 13, 1, "K");
  g.rect(x - 4, y - 17, 9, 1, "K");
  g.rect(x - 6, y - 15, 13, 1, "m");
  g.rect(x - 4, y - 16, 9, 1, "m");
  g.rect(x - 3, y - 16, 3, 1, "w");
  g.rect(x - 7, y - 14, 15, 1, "a");
}

// Seat pitch per scale (px between seat centres along a tier at rest).
const SEAT_BAND = { 1: { lip: 1 }, 2: { lip: 1 }, 4: { lip: 1 }, 8: { lip: 2 } };

/**
 * A hemicycle of `seats` lamp seats in `rows` tiers around (cx, cy). The
 * floor bands are drawn first (each tier a walnut step with a lit lip), then
 * every seat in angle order.
 *
 *   states   array of states in angle order (index 0 = viewer's left), a
 *            single state for all, or fn(i, seat) -> state. null hides a seat.
 *   ripple   { from: states | state, t0, rate: seats/s (12), by: "angle" |
 *            "tier", start: "auto" | "left" | "right", flash: true }: seats
 *            whose state differs from `from` change one by one from the
 *            boundary, each with a 1-frame cream flash.
 *   cord     true | { key: "k", at: seat index boundary (default the axis) }:
 *            a 1 px cord on two nickel stanchions down the axis.
 *   bolt     { tier, t0, rate }: that tier's seats appear one by one in
 *            angle order (a tier bolted on), each with a bolt flash.
 *   ticks    n: angle ticks round the outer rim every 180/n degrees.
 *   life     one seat a second dims a ramp step for 3 frames (default true).
 *   floor    draw the tier bands (default true); keys { floor, step, lip }.
 *   flood    0/1: the bands and benches lit by a flood (lips cream).
 * Returns the layout with each seat's drawn state: [{ x, y, i, tier, state }].
 */
export function hemicycle(g, cx, cy, opts = {}) {
  const {
    seats = HEMI.seats,
    rows = HEMI.rows,
    tiers = null,
    rx0 = HEMI.rx0,
    rx1 = HEMI.rx1,
    squash = HEMI.squash,
    span = HEMI.span,
    scale = 1,
    facing = "up",
    states = "off",
    ripple = null,
    cord = null,
    bolt = null,
    ticks = 0,
    life = true,
    floor = true,
    flood = 0,
    keys = {},
    t = 0,
    seed = 1,
  } = opts;
  const layout = hemicycleLayout(cx, cy, { seats, rows, tiers, rx0, rx1, squash, span, scale, facing });
  const n = layout.length;
  const counts = tiers || hemicycleTiers(seats, rows, { rx0, rx1, squash, span });
  const stepR = rows > 1 ? (rx1 - rx0) / (rows - 1) : 6;
  const sgn = facing === "down" ? 1 : -1;
  const FK = { floor: "u", step: "d", lip: flood ? "l" : "D", edge: "K", ...keys };
  const stateOf = (i) => (typeof states === "function" ? states(i, layout[i]) : Array.isArray(states) ? states[i] : states);

  // Bolt-on tier: which of its seats are on yet.
  let boltShown = null;
  if (bolt) {
    const bt = bolt.tier ?? counts.length - 1;
    const inTier = layout.filter((s) => s.tier === bt);
    boltShown = new Map();
    inTier.forEach((s, k) => boltShown.set(s.i, (bolt.t0 ?? 0) + k / (bolt.rate ?? 10)));
  }

  if (floor) {
    // Floor bands, outer to inner, clipped to the open half.
    const half = Math.ceil(((rx1 + stepR) * squash + 3) * scale);
    const span2 = Math.ceil((rx1 + stepR) * scale) + 2;
    const gc = sgn > 0 ? g.clip(cx - span2, cy - 1, span2 * 2, half + 2) : g.clip(cx - span2, cy - half, span2 * 2, half + 2);
    const lip = Math.max(1, SEAT_BAND[scale]?.lip ?? 1);
    for (let i = counts.length - 1; i >= 0; i--) {
      const shown = !boltShown || i !== (bolt.tier ?? counts.length - 1) || t >= (bolt.t0 ?? 0);
      if (!shown) continue;
      const A = (rx0 + stepR * (i + 0.5)) * scale;
      const B = A * squash;
      gc.ellipse(cx, cy, A + 1, B + 1, FK.edge);
      gc.ellipse(cx, cy, A, B, FK.lip);
      gc.ellipse(cx, cy - sgn * lip, A, B, FK.step);
    }
    const A0 = (rx0 - stepR * 0.5) * scale;
    gc.ellipse(cx, cy, A0 + 1, A0 * squash + 1, FK.edge);
    gc.ellipse(cx, cy, A0, A0 * squash, FK.floor);
  }

  if (ticks > 0) {
    const R = (rx1 + stepR) * scale + 2;
    for (let k = 0; k <= ticks; k++) {
      const th = Math.PI - (Math.PI * k) / ticks;
      const major = k % (ticks / 2 === Math.round(ticks / 2) ? ticks / 2 : ticks) === 0 || k % Math.max(1, Math.round(ticks / 4)) === 0;
      const len = (major ? 4 : 2) * Math.max(1, scale / 2);
      const x0 = cx + R * Math.cos(th);
      const y0 = cy + sgn * R * squash * Math.sin(th);
      const x1 = cx + (R + len) * Math.cos(th);
      const y1 = cy + sgn * (R + len) * squash * Math.sin(th);
      g.line(x0, y0, x1, y1, major ? "W" : "m");
    }
  }

  const rip = ripple ? rippleTimes(Array.from({ length: n }, (_, i) => stateOf(i)), ripple, layout) : null;
  const flashOn = ripple ? ripple.flash !== false : false;
  // Life: one seat a second dims a ramp step for 3 frames.
  const lifeSec = Math.floor(t);
  const lifeSeat = life && t - lifeSec < 3 * FRAME ? Math.floor(hash(seed, lifeSec, 77) * n) : -1;
  const [c0, , c2] = [g.clipRect[0], 0, g.clipRect[2]];
  const pad = 14 * scale;
  const drawn = [];
  for (let i = 0; i < n; i++) {
    const s = layout[i];
    let state = stateOf(i);
    let flash = false;
    if (rip && rip.times[i] != null) {
      const ts = rip.times[i];
      if (t < ts) state = rip.before(i);
      else if (flashOn && t < ts + FRAME * 1.01) flash = true;
    }
    if (boltShown && boltShown.has(i)) {
      const tb = boltShown.get(i);
      if (t < tb) state = null;
      else if (t < tb + 2 * FRAME) flash = true;
    }
    drawn.push({ ...s, state });
    if (state == null) continue;
    const X = s.x + g.ox;
    if (X < c0 - pad || X > c2 + pad) continue;
    seat(g, s.x, s.y, { state, scale, t, flash, seed: seed + i, dim: i === lifeSeat, flood: !!flood });
  }

  if (cord) {
    const C = cord === true ? {} : cord;
    const key = C.key || "k";
    const y0 = cy + sgn * Math.round((rx0 - stepR * 0.5) * squash * scale);
    const y1 = cy + sgn * Math.round(((rx1 + stepR * 0.5) * squash + 2) * scale);
    const sway = Math.round(Math.sin(t * 1.3 + seed) * 0.6);
    const top = Math.min(y0, y1);
    const bot = Math.max(y0, y1);
    const post = (px, py) => {
      const ph = 3 * Math.max(1, scale / 2);
      g.rect(px, py - ph, 1, ph, "m");
      g.px(px, py - ph - 1, "w");
      g.rect(px - 1, py, 3, 1, "K");
    };
    for (let y = top; y <= bot; y++) {
      const mid = 1 - Math.abs((y - (top + bot) / 2) / ((bot - top) / 2 || 1));
      const dx = Math.round(sway * mid);
      g.px(cx + dx + 1, y, "K");
      g.px(cx + dx, y, key);
      if (scale >= 4) g.px(cx + dx - 1, y, key);
    }
    post(cx, top);
    post(cx, bot);
  }
  return drawn;
}

/**
 * A row of seat-back silhouettes along y (the foreground lip of a room
 * shot, parallax 1.3): rounded dark backs at `pitch`, a 1 px rim in `rim`.
 */
export function seatBacks(g, y, { x0 = -8, w = g.width + 16, pitch = 22, h = 16, seed = 3, rim = "u", fill = "K" } = {}) {
  for (let x = x0, k = 0; x < x0 + w; x += pitch, k++) {
    const bw = pitch - 4 - Math.floor(hash(seed, k) * 3);
    const bh = h - Math.floor(hash(seed, k, 1) * 3);
    const top = y - bh;
    const r = Math.max(2, Math.floor(bw / 5));
    // a round-shouldered back: rounded top corners, a rim catching the room light
    g.rect(x + 2, top + r, bw, bh - r, fill);
    g.rect(x + 2 + r, top, bw - 2 * r, r, fill);
    g.ellipse(x + 2 + r, top + r, r, r, fill);
    g.ellipse(x + 2 + bw - r, top + r, r, r, fill);
    g.rect(x + 2 + r, top, bw - 2 * r, 1, rim);
    g.px(x + 2 + Math.floor(r / 3), top + Math.floor(r / 3) + 1, rim);
    g.rect(x + 2, top + r, 1, Math.floor(bh / 2), rim);
    if (bh > 12) g.rect(x + 2 + r, top + Math.floor(bh / 2), bw - 2 * r, 1, "a");
  }
}

// ---------------------------------------------------------------- desks

/** Desk box [w, h] and layout radius factor per scale. */
export const DESK_SIZE = Object.freeze({ 1: [4, 3, 1], 2: [8, 6, 2], 4: [40, 24, 10], 8: [120, 70, 30] });
const WOOD = {
  room: { top: "D", hi: "y", body: "d", grain: "D", line: "K", panel: "d" },
  glow: { top: "y", hi: "l", body: "d", grain: "D", line: "K", panel: "d" },
  beam: { top: "l", hi: "W", body: "D", grain: "y", line: "K", panel: "d" },
  dark: { top: "a", hi: "u", body: "K", grain: "a", line: "K", panel: "a" },
};

/** The struck-match spark ring and flash (age in s since the strike). */
function sparks(g, cx, cy, age, R0, R1, seed) {
  if (age < 0 || age > 0.3) return;
  const u = age / 0.3;
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * TAU + 0.26 + (hash(seed, k) - 0.5) * 0.3;
    const r = R0 + (R1 - R0) * Math.sqrt(u);
    const x = Math.round(cx + Math.cos(a) * r);
    const y = Math.round(cy + Math.sin(a) * r * 0.8 + u * u * 2);
    g.px(x, y, u < 0.5 ? "x" : "y");
    if (R1 > 8 && u < 0.6) g.px(x - Math.sign(Math.cos(a)), y, "x");
  }
}

function tagBox(g, x, y, lines, { scale, swing, t, font = "pixelify" }) {
  const ls = (Array.isArray(lines) ? lines : [lines]).filter(Boolean);
  if (!ls.length) return null;
  const ms = ls.map((s) => g.measure(s, { font }));
  const lineH = scale >= 8 ? 11 : 9;
  const w = Math.max(scale >= 8 ? 64 : 36, ...ms.map((m) => m.w + 8));
  const h = (scale >= 8 ? 14 : 9) + (ls.length - 1) * lineH;
  const sw = swing ? [0, 1, 1, 0, -1, -1][cycle(t, 6, 6)] : 0;
  const X = Math.round(x - w / 2 + sw);
  const Y = Math.round(y);
  // Strings from the rivets, a shadow, the rim, the cream face.
  g.line(x - 6, Y - 3, X + 4, Y, "m");
  g.line(x + 5, Y - 3, X + w - 5, Y, "m");
  g.px(x - 6, Y - 4, "k");
  g.px(x + 5, Y - 4, "k");
  g.rect(X + 1, Y + 1, w, h, "K");
  g.rect(X, Y, w, h, "k");
  g.rect(X + 1, Y + 1, w - 2, h - 2, "W");
  g.rect(X + 1, Y + h - 2, w - 2, 1, "b");
  ls.forEach((s, k) => {
    const m = ms[k];
    g.text(s, X + Math.round((w - m.w) / 2), Y + (scale >= 8 ? 2 : 1) + k * lineH, { font, color: "K" });
  });
  return { x: X, y: Y, w, h };
}

/**
 * One desk centred on (x, y) at scale 1 | 2 | 4 | 8 (4x3, 8x6, 40x24,
 * 120x70), with its role lamp and, from scale 2, a cream enamel tag (pink
 * rim) on the front edge; the tag's text reads from scale 4.
 *   state        lamp state (see STATE_KEYS)
 *   from         the state before a strike or click
 *   strikeAt     the struck match: 1 frame cream flash, a 6-spark ember
 *                ring, then the new lamp (the same move for either side)
 *   clickAt      a dry click: 2 frames dark, then the new lamp
 *   light        "room" | "beam" (in a hard light) | "dark" (outside it)
 *   glow         a faint glow on the desk and round the lamp (0/1)
 *   wobble       rock 1 px on a 10 fps step
 *   tag          a line or [lines]; swing (default true) swings it 1 px
 *   chair        a chair back behind the desk (scale 4 and 8)
 * Returns the desk rect { x, y, w, h }.
 */
export function desk(g, x, y, opts = {}) {
  const { state = "off", from = null, strikeAt = null, clickAt = null, light = "room", glow = 0, wobble = 0, tag = null, swing = true, chair = true, scale = 1, t = 0, seed = 1 } = opts;
  const [w, h] = DESK_SIZE[scale] || DESK_SIZE[1];
  const wob = wobble ? [0, 1, 0, -1][cycle(t, 4, 10)] * (scale >= 4 ? 2 : 1) : 0;
  x = Math.round(x) + wob;
  y = Math.round(y);
  const X = x - Math.floor(w / 2);
  const Y = y - Math.floor(h / 2);
  const Wd = WOOD[light === "beam" ? "beam" : light === "dark" ? "dark" : glow ? "glow" : "room"];

  // Which lamp now: before/after a strike or click.
  let lamp = state;
  let flash = false;
  let strikeAge = -1;
  if (strikeAt != null) {
    if (t < strikeAt) lamp = from ?? state;
    else {
      strikeAge = t - strikeAt;
      if (strikeAge < FRAME * 1.01) flash = true;
    }
  } else if (clickAt != null) {
    if (t < clickAt) lamp = from ?? state;
    else if (t < clickAt + 2 * FRAME) lamp = "off";
  }
  const K = flash ? FLASH : keysFor(lamp, t);

  if (scale <= 1) {
    g.px(x - 1, Y, K.fill);
    g.px(x, Y, K.on ? K.fill : K.shade === "K" ? K.fill : K.shade);
    if (flash) {
      g.px(x - 2, Y, "l");
      g.px(x + 1, Y, "l");
    }
    // a walnut top over two dark legs, so close-packed rows keep their gaps
    g.rect(X, Y + 1, w, 1, Wd.top);
    g.px(X, Y + 2, "K");
    g.px(X + w - 1, Y + 2, "K");
    if (strikeAge >= 0) sparks(g, x - 0.5, Y, strikeAge, 1.5, 4, seed);
    return { x: X, y: Y, w, h };
  }

  if (scale === 2) {
    if (glow) g.ditherEllipse(x - 1, Y + 1, 5, 3, "y");
    if (flash) g.ditherEllipse(x, Y + 1, 5, 4, "l");
    lens(g, x, Y + 1, 3, lamp, { t, keys: K, shape: flash ? "round" : null });
    g.rect(X, Y + 3, w, 1, Wd.top);
    g.px(X, Y + 3, Wd.line);
    g.px(X + w - 1, Y + 3, Wd.line);
    g.rect(X, Y + 4, w, 1, Wd.body === "K" ? "a" : "d");
    g.rect(X, Y + 5, w, 1, "K");
    if (tag) {
      g.rect(x - 2, Y + 4, 3, 1, "W");
      g.px(x + 1, Y + 4, "k");
    }
    if (strikeAge >= 0) sparks(g, x, Y + 1, strikeAge, 2.5, 6, seed);
    return { x: X, y: Y, w, h };
  }

  if (scale === 4) {
    // 40x24: chair back, lamp at right, lid, two panels, tag.
    if (chair) {
      g.rect(x - 6, Y + 1, 12, 8, "K");
      g.rect(x - 4, Y, 8, 1, "K");
      g.rect(x - 5, Y + 1, 10, 8, light === "dark" ? "a" : "d");
      g.rect(x - 3, Y + 1, 6, 1, light === "dark" ? "u" : "D");
      g.rect(x - 5, Y + 2, 1, 6, light === "dark" ? "u" : "D");
      g.px(x - 2, Y + 4, "K");
      g.px(x + 2, Y + 4, "K");
    }
    const lx = x + 11;
    const ly = Y + 6;
    if (K.on || glow) g.ditherEllipse(lx, ly, 7, 5, K.on ? K.glow : "y");
    if (flash) g.ditherEllipse(lx, ly, 8, 6, "l");
    g.rect(lx, ly + 3, 1, 2, "m");
    lens(g, lx, ly, 5, lamp, { t, keys: K, shape: flash ? "round" : null });
    g.rect(lx - 3, ly - 4, 7, 1, "K");
    g.rect(lx - 2, ly - 5, 5, 1, "K");
    g.rect(lx - 2, ly - 4, 5, 1, "m");
    // Lid.
    const top = Y + 9;
    g.rect(X, top, w, 1, Wd.line);
    g.rect(X, top + 1, w, 1, Wd.hi);
    g.rect(X, top + 2, w, 2, Wd.top);
    g.rect(X + 4, top + 1, 6, 1, "W"); // papers
    g.rect(X + 4, top + 2, 6, 1, "w");
    g.rect(X + 12, top + 1, 2, 2, "K"); // inkwell
    g.rect(X, top + 4, w, 1, Wd.line);
    // Front.
    const fy = top + 5;
    const fh = h - (fy - Y) - 1;
    g.rect(X, fy, w, fh, Wd.body);
    for (const px of [X + 3, X + w / 2 + 1]) {
      g.rect(px, fy + 2, 16, 1, "K");
      g.rect(px, fy + 2, 1, fh - 4, "K");
      g.rect(px + 1, fy + fh - 2, 15, 1, Wd.grain);
      g.rect(px + 15, fy + 3, 1, fh - 5, Wd.grain);
    }
    g.rect(X, Y + h - 1, w, 1, "K");
    g.rect(X, fy, 1, fh, "K");
    g.rect(X + w - 1, fy, 1, fh, "K");
    if (tag) tagBox(g, x, fy + 1, tag, { scale, swing, t });
    if (strikeAge >= 0) sparks(g, lx, ly, strikeAge, 4, 11, seed);
    return { x: X, y: Y, w, h };
  }

  // scale 8: 120x70, the ECU desk.
  const dark = light === "dark";
  if (chair) {
    // A tufted, round-shouldered chair back.
    const cx0 = x - 24;
    g.ellipse(x, Y + 12, 25, 13, "K");
    g.rect(cx0 - 1, Y + 12, 50, 13, "K");
    g.ellipse(x, Y + 12, 23, 11, dark ? "a" : "d");
    g.rect(cx0 + 1, Y + 12, 46, 13, dark ? "a" : "d");
    g.ellipse(x - 2, Y + 10, 18, 7, dark ? "a" : "D");
    g.ellipse(x - 1, Y + 11, 18, 7, dark ? "a" : "d");
    g.rect(cx0 + 1, Y + 12, 2, 12, dark ? "u" : "D");
    for (let r = 0; r < 2; r++) for (let c = 0; c < 5; c++) {
      const bx = cx0 + 8 + c * 8 + r * 4;
      const by = Y + 7 + r * 7;
      if (r === 0 && (c === 0 || c === 4)) continue;
      g.px(bx, by, "K");
      g.px(bx - 1, by - 1, dark ? "u" : "D");
    }
  }
  const lx = x + 34;
  const ly = Y + 16;
  if (K.on) {
    g.ditherEllipse(lx, ly, 17, 13, K.glow);
    g.ditherEllipse(lx, ly, 12, 9, K.glow);
  } else if (glow) g.ditherEllipse(lx, ly, 15, 11, "y");
  if (flash) g.ditherEllipse(lx, ly, 18, 14, "l");
  // Stalk.
  g.rect(lx - 1, ly + 6, 3, 8, "K");
  g.rect(lx, ly + 6, 1, 8, "m");
  // Glass with an ink rim, then the lens.
  const sh = flash ? "round" : SHAPES[lamp] || "round";
  for (let dy = -6; dy <= 6; dy++) for (let dx = -6; dx <= 6; dx++) if (lensInside(sh, 13, dx, dy) && !lensInside(sh, 11, dx, dy)) g.px(lx + dx, ly + dy, "K");
  lens(g, lx, ly, 11, lamp, { t, keys: K, shape: sh, filament: K.on ? (flash ? "W" : "Y") : "c" });
  // Hood.
  g.rect(lx - 8, ly - 8, 17, 1, "K");
  g.rect(lx - 7, ly - 9, 15, 1, "K");
  g.rect(lx - 5, ly - 10, 11, 1, "K");
  g.rect(lx - 7, ly - 8, 15, 1, "m");
  g.rect(lx - 5, ly - 9, 11, 1, "m");
  g.rect(lx - 4, ly - 9, 4, 1, "w");
  g.rect(lx - 8, ly - 7, 17, 1, "a");
  // Lid (12 rows) with grain and a lit sheen.
  const top = Y + 24;
  g.rect(X, top, w, 1, Wd.line);
  g.rect(X + 1, top + 1, w - 2, 2, Wd.hi);
  g.rect(X + 1, top + 3, w - 2, 7, Wd.top);
  for (let k = 0; k < 7; k++) {
    const gx = X + 4 + Math.floor(hash(seed, k, 3) * (w - 30));
    g.rect(gx, top + 4 + (k % 5), 8 + Math.floor(hash(seed, k, 4) * 14), 1, dark ? "a" : Wd.top === "D" ? "d" : "D");
  }
  // Papers, inkwell, pen.
  g.rect(X + 8, top + 3, 26, 5, "K");
  g.rect(X + 9, top + 2, 24, 5, "W");
  g.rect(X + 9, top + 6, 24, 1, "w");
  for (let k = 0; k < 3; k++) g.rect(X + 12, top + 3 + k * 1, 14 - k * 4, 1, k % 2 ? "w" : "b");
  g.rect(X + 42, top + 2, 6, 5, "K");
  g.rect(X + 43, top + 1, 4, 1, "m");
  g.px(X + 43, top + 3, "c");
  g.line(X + 50, top + 7, X + 60, top + 4, "K");
  g.rect(X, top + 10, w, 1, dark ? "u" : Wd.hi);
  g.rect(X, top + 11, w, 1, "K");
  // Front with three bevelled panels.
  const fy = top + 12;
  const fh = h - (fy - Y) - 3;
  g.rect(X, fy, w, fh, Wd.body);
  const pw = 34;
  for (let k = 0; k < 3; k++) {
    const px = X + 5 + k * (pw + 4);
    g.rect(px, fy + 4, pw, 1, "K");
    g.rect(px, fy + 4, 1, fh - 8, "K");
    g.rect(px + 1, fy + fh - 4, pw - 1, 1, Wd.grain);
    g.rect(px + pw - 1, fy + 5, 1, fh - 9, Wd.grain);
    for (let j = 0; j < 3; j++) {
      const gy = fy + 7 + Math.floor(hash(seed, k, j) * (fh - 14));
      g.rect(px + 4 + Math.floor(hash(seed, j, k) * 10), gy, 6 + Math.floor(hash(seed, k + j) * 10), 1, dark ? "a" : "D");
    }
  }
  g.rect(X, fy, 1, fh, "K");
  g.rect(X + w - 1, fy, 1, fh, "K");
  g.rect(X - 1, Y + h - 3, w + 2, 3, "K");
  g.rect(X + 2, Y + h - 3, w - 4, 1, dark ? "a" : "d");
  if (tag) tagBox(g, x, fy + 7, tag, { scale, swing, t });
  if (strikeAge >= 0) sparks(g, lx, ly, strikeAge, 7, 26, seed);
  return { x: X, y: Y, w, h };
}

const ARCS = { arcs: [33, 33, 34], rowsPerArc: 2, rx0: 34, rowStep: 8, arcGap: 3, squash: 0.5, span: 180 };

/**
 * Desk centres in arcs (one arc per group, e.g. a class of seats), each
 * arc `rowsPerArc` rows deep, in order: arc by arc (arc 0 innermost), and
 * inside an arc by angle from the viewer's left (ties inner row first), so
 * a state list fills each arc from the left. Radii are at scale 1 and
 * scaled by the desk scale's layout factor (1, 2, 10, 30).
 * Returns [{ x, y, i, arc, row, theta }].
 */
export function deskArcsLayout(cx, cy, { arcs = ARCS.arcs, rowsPerArc = ARCS.rowsPerArc, rx0 = ARCS.rx0, rowStep = ARCS.rowStep, arcGap = ARCS.arcGap, squash = ARCS.squash, span = ARCS.span, scale = 1, facing = "up" } = {}) {
  const F = (DESK_SIZE[scale] || DESK_SIZE[1])[2];
  const sgn = facing === "down" ? 1 : -1;
  const out = [];
  let rowIdx = 0;
  arcs.forEach((count, ai) => {
    const rowsA = [];
    for (let r = 0; r < rowsPerArc; r++, rowIdx++) {
      const a = (rx0 + rowIdx * rowStep + ai * arcGap) * F;
      rowsA.push({ a, b: a * squash, tab: arcTable(a, a * squash, span) });
    }
    const per = apportion(count, rowsA.map((r) => r.tab.L));
    const inArc = [];
    rowsA.forEach((R, r) => {
      for (let k = 0; k < per[r]; k++) {
        const th = thetaAt(R.tab, ((k + 0.5) / per[r]) * R.tab.L);
        inArc.push({ x: Math.round(cx + R.a * Math.cos(th)), y: Math.round(cy + sgn * R.b * Math.sin(th)), arc: ai, row: r, theta: th });
      }
    });
    inArc.sort((p, q) => q.theta - p.theta || p.row - q.row);
    out.push(...inArc);
  });
  out.forEach((d, i) => (d.i = i));
  return out;
}

/**
 * Desks in arcs around (cx, cy) (one arc per class: 33/33/34 by default),
 * each with its own lamp state, tag and moves (see desk()).
 *   desks    [{ state, from, strikeAt, clickAt, tag, glow, wobble, light }]
 *            in layout order, or fn(i, d) -> opts; missing = { state };
 *            false hides that desk (a close shot keeps one row).
 *   state    default state ("off")
 *   beam     { arc } or fn(i, d) -> bool: those desks lit by the beam, the
 *            rest dark ("in the beam" highlighting); null = room light
 *   floor    draw the arcs' walnut platforms (default true)
 * Draws back to front (far rows first). Returns the desk rects in layout
 * order: [{ x, y, w, h, i, arc, row, cx, cy }].
 */
export function deskArcs(g, cx, cy, opts = {}) {
  const { arcs = ARCS.arcs, rowsPerArc = ARCS.rowsPerArc, rx0 = ARCS.rx0, rowStep = ARCS.rowStep, arcGap = ARCS.arcGap, squash = ARCS.squash, span = ARCS.span, scale = 1, facing = "up", desks = null, state = "off", beam = null, floor = true, keys = {}, t = 0, seed = 1 } = opts;
  const layout = deskArcsLayout(cx, cy, { arcs, rowsPerArc, rx0, rowStep, arcGap, squash, span, scale, facing });
  const [w, h, F] = DESK_SIZE[scale] || DESK_SIZE[1];
  const sgn = facing === "down" ? 1 : -1;
  const FK = { floor: "u", step: "a", lip: "d", edge: "K", ...keys };
  if (floor) {
    const nRows = arcs.length * rowsPerArc;
    const outerA = (rx0 + (nRows - 1) * rowStep + (arcs.length - 1) * arcGap) * F + w;
    const half = Math.ceil(outerA * squash + h + 2);
    const gc = sgn > 0 ? g.clip(cx - outerA - 2, cy - 1, outerA * 2 + 4, half + 2) : g.clip(cx - outerA - 2, cy - half, outerA * 2 + 4, half + 2);
    for (let ai = arcs.length - 1; ai >= 0; ai--) {
      const inLo = (rx0 + ai * rowsPerArc * rowStep + ai * arcGap) * F;
      const inHi = (rx0 + (ai * rowsPerArc + rowsPerArc - 1) * rowStep + ai * arcGap) * F;
      const lit = beam && typeof beam === "object" && beam.arc === ai;
      const A1 = inHi + (rowStep * F) / 2 + w / 2;
      const A0 = inLo - (rowStep * F) / 2;
      gc.ellipse(cx, cy, A1 + 1, A1 * squash + 1 + h / 2, FK.edge);
      gc.ellipse(cx, cy, A1, A1 * squash + h / 2, lit ? "y" : beam ? "a" : FK.lip);
      gc.ellipse(cx, cy - sgn * Math.max(1, scale >> 1), A1, A1 * squash + h / 2, lit ? "d" : beam ? "K" : FK.step);
      gc.ellipse(cx, cy, A0, A0 * squash, FK.edge);
      gc.ellipse(cx, cy, A0 - 1, A0 * squash - 1, FK.floor);
    }
  }
  const order = layout.slice().sort((p, q) => (sgn > 0 ? p.y - q.y : q.y - p.y) || p.x - q.x);
  const rects = new Array(layout.length);
  const [c0, , c2] = [g.clipRect[0], 0, g.clipRect[2]];
  for (const d of order) {
    const o0 = typeof desks === "function" ? desks(d.i, d) : desks && desks[d.i];
    if (o0 === false) continue; // hidden (a close shot keeps one row)
    const o = o0 || {};
    let light = o.light;
    if (!light && beam) {
      const inB = typeof beam === "function" ? beam(d.i, d) : beam.arc === d.arc;
      light = inB ? "beam" : "dark";
    }
    const X = d.x + g.ox;
    if (X < c0 - w || X > c2 + w) {
      rects[d.i] = { x: d.x - Math.floor(w / 2), y: d.y - Math.floor(h / 2), w, h, i: d.i, arc: d.arc, row: d.row, cx: d.x, cy: d.y };
      continue;
    }
    const r = desk(g, d.x, d.y, { state, ...o, light: light || "room", scale, t, seed: seed * 131 + d.i });
    rects[d.i] = { ...r, i: d.i, arc: d.arc, row: d.row, cx: d.x, cy: d.y };
  }
  return rects;
}

// --------------------------------------------------------------- rostrum

/**
 * The presiding officer's rostrum, bottom-centre at (x, y): a stone base
 * step, a panelled clerk's tier, the raised presiding desk with its small
 * lamp and a tall chair, against a draped cloth panel. 24x18 at scale 1;
 * scale 2 and 4 redraw it with panel and fluting detail.
 *   keys     { stone, stoneLight, wood, woodShade, cloth, clothShade }
 *   lamp     the desk lamp (peach, flickers rarely)
 *   figure   a tiny presiding figurine at the desk (shifts its weight)
 */
export function rostrum(g, x, y, { scale = 1, t = 0, seed = 5, keys = {}, lamp = true, figure = false, drape = true } = {}) {
  const u = scale;
  const K = { stone: "c", stoneLight: "w", wood: "D", woodShade: "d", cloth: "P", clothShade: "q", ...keys };
  x = Math.round(x);
  y = Math.round(y);
  const R = (dx, dy, w, h, key) => g.rect(x + dx * u, y + dy * u, w * u, h * u, key);
  // Draped cloth panel behind (with folds that breathe 1 px).
  if (drape) {
    R(-7, -24, 14, 12, K.cloth);
    g.rect(x - 7 * u, y - 24 * u, 1, 12 * u, "K");
    g.rect(x + 7 * u - 1, y - 24 * u, 1, 12 * u, "K");
    R(-8, -25, 16, 2, K.woodShade);
    g.rect(x - 8 * u, y - 25 * u, 16 * u, 1, K.wood);
    const sway = cycle(t, 2, 0.5, seed % 2);
    for (let k = -2; k <= 2; k++) {
      const fx = x + k * 3 * u + (k === 0 ? 0 : sway * (k > 0 ? 1 : -1) * (u > 1 ? 1 : 0));
      g.rect(fx, y - 23 * u, Math.max(1, u >> 1), 11 * u, K.clothShade);
    }
    // Scalloped valance.
    for (let k = -3; k < 4; k++) g.rect(x + k * 2 * u, y - 23 * u, u, u, K.clothShade);
  }
  // Tall chair behind the presiding desk.
  R(-2, -17, 4, 6, "K");
  g.rect(x - 2 * u + 1, y - 17 * u + 1, 4 * u - 2, 6 * u - 1, K.woodShade);
  g.rect(x - 2 * u + 1, y - 17 * u + 1, 4 * u - 2, 1, K.wood);
  if (figure) {
    const dx = cycle(t + hash(seed, 1) * 3, 2, 0.35) === 0 ? 0 : 1;
    const fx = x + (dx - 1) * Math.max(1, u >> 1);
    const fy = y - 12 * u;
    g.rect(fx - u, fy - 4 * u, 3 * u, 4 * u, "K");
    g.rect(fx - u + (u > 1 ? 1 : 0), fy - 4 * u + (u > 1 ? 1 : 0), 3 * u - (u > 1 ? 2 : 0), 2 * u, "q");
    g.rect(fx - (u >> 1), fy - 6 * u, Math.max(2, 2 * u), 2 * u, "2");
    g.rect(fx - (u >> 1), fy - 6 * u, Math.max(2, 2 * u), Math.max(1, u >> 1), "K");
  }
  // Presiding desk (top tier).
  R(-7, -12, 14, 5, "K");
  g.rect(x - 7 * u + 1, y - 12 * u + 1, 14 * u - 2, 1, "y");
  g.rect(x - 7 * u + 1, y - 12 * u + 2, 14 * u - 2, 5 * u - 3, K.wood);
  g.rect(x - 7 * u + 1, y - 7 * u - 1, 14 * u - 2, 1, K.woodShade);
  if (u >= 2) for (let k = -2; k <= 2; k++) g.rect(x + k * 2 * u, y - 10 * u, 1, 2 * u, K.woodShade);
  if (lamp) {
    const off = hash(seed, step(t, 10)) < 0.02;
    g.px(x - 5 * u, y - 13 * u, "K");
    g.rect(x - 5 * u, y - 13 * u, Math.max(1, u), Math.max(1, u >> 1), off ? "y" : "Y");
    if (!off) g.ditherEllipse(x - 5 * u, y - 12 * u, 3 * u, 2 * u, "y");
    g.rect(x - 5 * u, y - 13 * u, Math.max(1, u), Math.max(1, u >> 1), off ? "y" : "Y");
  }
  // Clerk's tier (stone, fluted).
  R(-10, -7, 20, 4, "K");
  g.rect(x - 10 * u + 1, y - 7 * u + 1, 20 * u - 2, 4 * u - 1, K.stone);
  g.rect(x - 10 * u + 1, y - 7 * u + 1, 20 * u - 2, 1, K.stoneLight);
  for (let k = -9; k <= 9; k += 3) g.rect(x + k * u, y - 6 * u + 1, 1, 3 * u - 2, k % 2 ? "a" : K.stoneLight);
  // Base step (walnut, panelled).
  R(-12, -3, 24, 3, "K");
  g.rect(x - 12 * u + 1, y - 3 * u + 1, 24 * u - 2, 1, K.wood);
  g.rect(x - 12 * u + 1, y - 3 * u + 2, 24 * u - 2, 3 * u - 2, K.woodShade);
  if (u >= 2) for (let k = -10; k <= 8; k += 6) g.rect(x + k * u, y - 2 * u, 4 * u, 1, K.wood);
  return { x: x - 12 * u, y: y - 25 * u, w: 24 * u, h: 25 * u };
}

// --------------------------------------------------------------- gallery

const GALLERY_CLOTH = ["q", "d", "a", "c", "u", "P", "D", "n", "E", "m"];
const GALLERY_HAIR = ["K", "d", "4", "m", "a", "3", "w"];

/**
 * A public gallery along a back wall: a dark recess with figurines seen
 * from the chest up behind a balustraded parapet. (x, y) is the top-left;
 * w wide, 9 px tall at scale 1 (6 px figurines), 18 at scale 2 (12 px).
 * Figurines shift their weight on their own seeded schedules; `fill` is the
 * share of places taken. Clothes never use role keys.
 *   keys { stone, stoneLight, recess }
 */
export function gallery(g, x, y, { w = 120, scale = 1, t = 0, seed = 9, fill = 0.8, keys = {}, lit = 1 } = {}) {
  const u = scale;
  const K = { stone: "c", stoneLight: "w", recess: "K", back: "a", ...keys };
  const h = 9 * u;
  x = Math.round(x);
  y = Math.round(y);
  g.rect(x, y, w, h, K.recess);
  g.rect(x, y + 1, w, h - 1, K.back);
  g.dither(x, y + 1, w, 2 * u, K.recess, K.back);
  // Arches in the recess.
  for (let ax = x + 3 * u; ax < x + w - 6 * u; ax += 10 * u) g.rect(ax, y + 2 * u, 1, h - 5 * u, K.recess);
  const pitch = 4 * u;
  for (let k = 0, fx = x + 2 * u; fx < x + w - 3 * u; fx += pitch, k++) {
    if (hash(seed, k, 1) > fill) continue;
    const per = 1.6 + hash(seed, k, 2) * 3.2;
    const ph = hash(seed, k, 3) * per;
    const beat = Math.floor((t + ph) / per);
    const shift = hash(seed, k, beat) < 0.5 ? 0 : hash(seed, k, beat, 1) < 0.5 ? -1 : 1;
    const bob = hash(seed, k, step(t, 0.7, ph)) < 0.15 ? 1 : 0;
    const cloth = GALLERY_CLOTH[Math.floor(hash(seed, k, 4) * GALLERY_CLOTH.length)];
    const skin = String(1 + Math.floor(hash(seed, k, 5) * 4));
    const hair = GALLERY_HAIR[Math.floor(hash(seed, k, 6) * GALLERY_HAIR.length)];
    const px = fx + shift * Math.max(1, u >> 1);
    const top = y + 2 * u + bob + (hash(seed, k, 7) < 0.3 ? u : 0);
    if (u === 1) {
      g.rect(px, top + 3, 3, 4, cloth);
      g.px(px + 2, top + 3, "K");
      g.rect(px + 1, top + 1, 2, 2, skin);
      g.rect(px + 1, top, 2, 1, hair);
      if (lit) g.px(px + 1, top + 1, skin === "4" ? "3" : "1");
    } else {
      g.rect(px - 1, top + 6, 7, h - 6, "K");
      g.rect(px, top + 7, 5, h - 7, cloth);
      g.rect(px + 1, top + 2, 3, 4, "K");
      g.rect(px + 1, top + 2, 3, 3, skin);
      g.rect(px + 1, top + 1, 3, 2, hair);
      g.px(px, top + 2, hair);
      if (lit) g.px(px + 1, top + 3, skin === "4" ? "3" : "1");
    }
  }
  // Parapet: rail, balusters, plinth.
  const py = y + h - 3 * u;
  g.rect(x, py, w, 3 * u, K.stone);
  g.rect(x, py, w, 1, K.stoneLight);
  for (let bx = x + 1; bx < x + w - 1; bx += 2 * u) g.rect(bx, py + 1, Math.max(1, u >> 1), 2 * u - 1, "a");
  g.rect(x, py + 3 * u - 1, w, 1, "K");
  if (lit) g.rect(x, py, w, 1, "l");
  return { x, y, w, h };
}

// ------------------------------------------------------------------ meta

const darkCell = (g, key = "B") => g.rect(0, 0, g.width, g.height, key);
const demoStates = (n) => Array.from({ length: n }, (_, i) => (i < n * 0.45 ? "yellow" : i < n * 0.5 ? "grey" : "mint"));

export const meta = [
  {
    name: "chamber.hemicycle",
    tags: ["chamber", "seats", "parliament", "chart", "data", "lamps"],
    params: { seats: "n (50-450)", rows: "tiers", rx0: "px", rx1: "px", squash: "0-1", scale: "1|2|4|8", facing: "up|down", states: "[state] | state | fn", ripple: "{ from, t0, rate, by, start, flash }", cord: "bool|{key}", bolt: "{ tier, t0, rate }", ticks: "n", t: "s", seed: "int" },
    demo: {
      w: 200,
      h: 64,
      draw: (g, t) => {
        darkCell(g);
        const n = 435;
        const to = Array.from({ length: n }, (_, i) => (i < 199 ? "yellow" : "mint"));
        hemicycle(g, 100, 58, { states: to, ripple: { from: Array.from({ length: n }, (_, i) => (i < 241 ? "yellow" : "mint")), t0: 0.1, rate: 60 }, cord: true, t });
      },
    },
  },
  {
    name: "chamber.hemicycle.room",
    tags: ["chamber", "seats", "room"],
    params: { scale: "2", facing: "down" },
    demo: {
      w: 360,
      h: 112,
      draw: (g, t) => {
        darkCell(g);
        hemicycle(g, 180, 6, { seats: 180, rows: 6, rx0: 22, rx1: 52, scale: 2, facing: "down", states: demoStates(180), t });
      },
    },
  },
  {
    name: "chamber.hemicycle.pie",
    tags: ["chamber", "seats", "pie", "schematic"],
    params: { squash: "1", ticks: "n", bolt: "{ tier, t0, rate }" },
    demo: {
      w: 200,
      h: 112,
      draw: (g, t) => {
        darkCell(g);
        const tiers = [...hemicycleTiers(357, 10, { squash: 1 }), 29];
        hemicycle(g, 100, 104, { tiers, rows: 11, rx0: 26, rx1: 86, squash: 1, rx: 0, states: (i) => (i < 200 ? "yellow" : "mint"), ticks: 12, bolt: { t0: 0.2, rate: 40 }, t, scale: 1 });
      },
    },
  },
  {
    name: "chamber.seat",
    tags: ["chamber", "seat", "lamp"],
    params: { state: SEAT_STATES.join("|"), scale: "1|2|4|8", flash: "bool" },
    demo: {
      w: 300,
      h: 52,
      draw: (g, t) => {
        darkCell(g, "u");
        SEAT_STATES.forEach((s, k) => {
          seat(g, 8 + k * 6, 10, { state: s, scale: 1, t });
          seat(g, 8 + k * 8, 26, { state: s, scale: 2, t });
          seat(g, 70 + k * 14, 18, { state: s, scale: 4, t });
        });
        seat(g, 190, 32, { state: "yellow", scale: 8, t });
        seat(g, 220, 32, { state: "mint", scale: 8, t });
        seat(g, 250, 32, { state: "lit", scale: 8, t });
        seat(g, 280, 32, { state: "off", scale: 8, t });
      },
    },
  },
  {
    name: "chamber.deskArcs",
    tags: ["chamber", "desks", "arcs", "data", "lamps"],
    params: { arcs: "[33,33,34]", rowsPerArc: "n", scale: "1|2|4|8", facing: "up|down", desks: "[{ state, from, strikeAt, clickAt, tag, glow, wobble, light }] | fn", beam: "{ arc } | fn", t: "s" },
    demo: {
      w: 360,
      h: 100,
      draw: (g, t) => {
        darkCell(g);
        deskArcs(g, 90, 6, { facing: "down", desks: (i) => ({ state: i % 33 < 14 ? "yellow" : "mint", ...(i === 40 ? { from: "mint", state: "yellow", strikeAt: 0.4 } : {}) }), t });
        deskArcs(g, 270, 6, { facing: "down", scale: 1, beam: { arc: 1 }, desks: (i) => ({ state: i >= 33 && i < 66 ? (i < 41 ? "yellow" : "mint") : "off" }), t });
      },
    },
  },
  {
    name: "chamber.deskArcs.room",
    tags: ["chamber", "desks", "room"],
    params: { scale: "2" },
    demo: {
      w: 360,
      h: 120,
      draw: (g, t) => {
        darkCell(g);
        deskArcs(g, 180, 8, { facing: "down", scale: 2, rx0: 30, rowStep: 7, arcs: [17, 17, 17], desks: (i) => ({ state: i % 17 < 7 ? "yellow" : "mint", tag: "T", glow: i < 17 ? 1 : 0 }), t });
      },
    },
  },
  {
    name: "chamber.desk",
    tags: ["chamber", "desk", "tag", "lamp", "close"],
    params: { state: "lamp state", from: "state", strikeAt: "s", clickAt: "s", light: "room|beam|dark", glow: "0/1", wobble: "0/1", tag: "text | [lines]", scale: "1|2|4|8", t: "s" },
    demo: {
      w: 330,
      h: 84,
      draw: (g, t) => {
        darkCell(g, "u");
        desk(g, 10, 12, { state: "yellow", scale: 1, t });
        desk(g, 18, 12, { state: "mint", scale: 1, t });
        desk(g, 14, 24, { state: "mint", scale: 2, tag: "x", t });
        desk(g, 28, 24, { state: "yellow", from: "mint", strikeAt: 0.4, scale: 2, t, seed: 3 });
        desk(g, 32, 60, { state: "mint", scale: 4, tag: "UP 2030", t });
        desk(g, 80, 60, { state: "yellow", from: "mint", strikeAt: 0.45, scale: 4, light: "beam", t });
        desk(g, 260, 42, { state: "yellow", scale: 8, tag: "WON 6 YEARS AGO", t });
        desk(g, 130, 60, { state: "off", scale: 4, light: "dark", t });
      },
    },
  },
  {
    name: "chamber.rostrum",
    tags: ["chamber", "rostrum", "furniture"],
    params: { scale: "1|2|4", keys: "{ stone, stoneLight, wood, woodShade, cloth, clothShade }", lamp: "bool", figure: "bool", t: "s" },
    demo: {
      w: 120,
      h: 64,
      draw: (g, t) => {
        darkCell(g, "u");
        rostrum(g, 20, 40, { t, figure: true });
        rostrum(g, 80, 60, { t, scale: 2, keys: { stone: "E", stoneLight: "H" }, figure: true });
      },
    },
  },
  {
    name: "chamber.gallery",
    tags: ["chamber", "gallery", "figurines", "crowd", "life"],
    params: { w: "px", scale: "1|2", fill: "0-1", keys: "{ stone, stoneLight, recess }", t: "s", seed: "int" },
    demo: {
      w: 160,
      h: 40,
      draw: (g, t) => {
        darkCell(g, "u");
        gallery(g, 4, 4, { w: 150, t });
        gallery(g, 4, 18, { w: 150, scale: 2, t, keys: { stone: "E", stoneLight: "H" } });
      },
    },
  },
  {
    name: "chamber.seatBacks",
    tags: ["chamber", "foreground", "silhouette"],
    params: { pitch: "px", h: "px", rim: "key" },
    demo: { w: 160, h: 30, draw: (g) => (darkCell(g, "u"), seatBacks(g, 30, { x0: 0, w: 160 })) },
  },
];

// ---------------------------------------------------------------------------
// Rooms (appended 2026-11-06, kit v2 "capitol"): a lower-house room of 435
// CHAIRS in a hemicycle (seen from the public gallery behind the members, the
// rostrum at the back), and an upper-house room of 100 desks that slide from
// arcs into three straight rows lit by their own beams. The seats are the
// same drawings as props.walkingChair (seats.js), so a seat that stands up
// and walks out is visibly the seat from the room. Every seat carries its
// colour, its shape and (close up) its letter; states use the names above
// (d1 / d2 / grey / off / other / lit), mapped to keys and shapes by
// SEAT_STYLES (override with `styles`).

import { walkingChair } from "./seats.js";
import { beam as stageBeam } from "./stage.js";

/** Seat state -> walker style { fill, shade, shape }. grey blinks at 2 Hz in unison. */
export const SEAT_STYLES = Object.freeze({
  d1: { fill: "O", shade: "o", shape: "diamond" },
  d2: { fill: "C", shade: "i", shape: "notch" },
  yellow: { fill: "O", shade: "o", shape: "diamond" },
  mint: { fill: "C", shade: "i", shape: "notch" },
  grey: { fill: "w", shade: "m", shape: "round" },
  other: { fill: "m", shade: "c", shape: "square" },
  lit: { fill: "l", shade: "y", shape: "round" },
  flood: { fill: "W", shade: "l", shape: "round" },
  off: { fill: "a", shade: "K", shape: "round" },
});
const ROOM_HAIR = ["K", "d", "a", "m", "w", "D", "4", "3"];
const ROOM_CLOTH = ["a", "c", "m", "q", "p", "u", "d", "K", "P"];
const ROOM_SKIN = ["1", "2", "3", "4"];

function seatStyle(state, styles, t) {
  const S = styles[state] || SEAT_STYLES[state] || SEAT_STYLES.off;
  if (state === "grey" && cycle(t, 2, 4) !== 0) return { ...S, fill: "c", shade: "a" };
  return S;
}

/** A tiny member seen from behind over a chair back whose top row is `top` (x = chair centre). */
function memberBack(g, x, top, { seed, wave = false, t = 0, lift = 0 }) {
  const hair = ROOM_HAIR[Math.floor(hash(seed, 1) * ROOM_HAIR.length)];
  const cloth = ROOM_CLOTH[Math.floor(hash(seed, 2) * ROOM_CLOTH.length)];
  const y = top - lift;
  g.rect(x - 1, y - 3, 3, 3, hair);
  g.px(x - 1, y - 3, "K");
  g.px(x + 1, y - 3, "K");
  g.rect(x - 3, y, 1, 2, cloth);
  g.rect(x + 3, y, 1, 2, cloth);
  if (lift > 0) g.rect(x - 2, y, 5, lift, cloth);
  if (wave) {
    const side = hash(seed, 3) < 0.5 ? -1 : 1;
    const up = cycle(t + hash(seed, 4), 2, 5) === 0;
    const ax = x + side * (up ? 3 : 4);
    g.rect(ax, y - 3, 1, 3, cloth);
    g.px(ax, y - 4, ROOM_SKIN[Math.floor(hash(seed, 5) * 4)]);
  }
}

/**
 * The lower-house room, full frame: a back wall with a hanging striped flag
 * and a public gallery, the rostrum at the back centre (cx, cy), and tiers
 * of chairs curving toward the camera (index 0 = the viewer's leftmost seat,
 * as hemicycleLayout facing "down"). Chairs are seen from behind; their
 * backs carry the state's colour and shape.
 *   seats, rows, rx0, rx1, squash   the layout (default 435 in 9 tiers, 50-224 px, 0.7)
 *   states     [state] | state | fn(i, seat); null hides a seat
 *   styles     { state: { fill, shade, shape } } overrides SEAT_STYLES
 *   ripple     as hemicycle: { from, t0, rate, by, start, flash } (re-sort click-click-click)
 *   occupants  null | { fill 0-1 share seated, t0 (drop-in start, null = already in),
 *              rate seats/s, wave 0-1 share waving, hop: [t0, t1] (everyone up) }
 *   majority   null | { at: seat index where the line falls (e.g. 218), t0, dur, key }
 *   wall, rostrum, gallery  draw the room around the chairs (default true)
 *   keys       { floor, step, lip, edge, wall, wallLit, trim }
 * Returns [{ x, y (feet), i, tier, state }] in angle order.
 */
export function houseRoom(g, cx, cy, opts = {}) {
  const {
    seats = 435, rows = 9, rx0 = 50, rx1 = 224, squash = 0.7, states = "off", styles = {}, ripple = null, occupants = null,
    majority = null, wall = true, rostrum: drawRostrum = true, gallery: drawGallery = true, keys = {}, t = 0, seed = 1,
  } = opts;
  const K = { floor: "q", step: "p", lip: "v", edge: "K", wall: "u", wallLit: "v", trim: "D", ...keys };
  const layout = hemicycleLayout(cx, cy, { seats, rows, rx0, rx1, squash, facing: "down", order: "exact" });
  const n = layout.length;
  const stepR = (rx1 - rx0) / Math.max(1, rows - 1);
  const W = Math.ceil(rx1 + stepR + 12);
  // Back wall, flag and gallery.
  if (wall) {
    const wy = cy - 74;
    g.rect(cx - W, wy, W * 2, 78, K.wall);
    g.rect(cx - W, wy + 18, W * 2, 1, K.wallLit);
    for (let px = cx - W + 8; px < cx + W; px += 26) {
      g.rect(px, wy + 20, 3, 56, K.wallLit);
      g.rect(px + 3, wy + 20, 1, 56, "a");
    }
    if (drawGallery) {
      gallery(g, cx - W, wy + 4, { w: W - 34, t, seed: seed + 3 });
      gallery(g, cx + 34, wy + 4, { w: W - 34, t, seed: seed + 4 });
    }
    // The hanging flag behind the rostrum: stripes with a canton, ink rim.
    const fw = 34;
    const fh = 22;
    const fx = cx - fw / 2;
    const fy = wy + 2;
    g.rect(fx - 1, fy - 1, fw + 2, fh + 2, "K");
    for (let r = 0; r < fh; r++) g.rect(fx, fy + r, fw, 1, Math.floor((r * 7) / fh) % 2 === 0 ? "Q" : "W");
    g.rect(fx, fy, 14, 12, "q");
    for (let r = 1; r < 11; r += 2) for (let c = 1 + (r % 4 === 1 ? 0 : 1); c < 13; c += 2) g.px(fx + c, fy + r, "W");
    g.rect(fx + fw, fy, 1, fh, "a");
  }
  // Floor and tier bands (the open half toward the camera).
  const half = Math.ceil((rx1 + stepR) * squash + 6);
  const gc = g.clip(cx - W, cy - 2, W * 2, half + 10);
  gc.ellipse(cx, cy, rx1 + stepR + 1, (rx1 + stepR) * squash + 1, K.edge);
  for (let i = rows - 1; i >= 0; i--) {
    const A = rx0 + stepR * (i + 0.5);
    gc.ellipse(cx, cy, A + 1, A * squash + 1, K.edge);
    gc.ellipse(cx, cy, A, A * squash, i % 2 ? K.step : K.floor);
    gc.ellipse(cx, cy - 1, A, A * squash, K.lip);
    gc.ellipse(cx, cy - 2, A, A * squash, i % 2 ? K.step : K.floor);
  }
  const A0 = rx0 - stepR * 0.5;
  gc.ellipse(cx, cy, A0 + 1, A0 * squash + 1, K.edge);
  gc.ellipse(cx, cy, A0, A0 * squash, "D");
  gc.ellipse(cx, cy - 1, A0 - 2, A0 * squash - 2, "d");
  if (drawRostrum) {
    // A wide dais under the rostrum, then the rostrum (its lamp off: its glow reads as noise at x1).
    g.rect(cx - 40, cy + 2, 80, 8, "K");
    g.rect(cx - 39, cy + 3, 78, 1, "y");
    g.rect(cx - 39, cy + 4, 78, 5, "D");
    for (let k = -34; k < 34; k += 10) g.rect(cx + k, cy + 5, 6, 3, "d");
    rostrum(g, cx, cy + 3, { scale: 2, t, seed: seed + 5, figure: true, lamp: false, keys: { cloth: "q", clothShade: "a" } });
  }

  // Seats.
  const stateOf = (i) => (typeof states === "function" ? states(i, layout[i]) : Array.isArray(states) ? states[i] : states);
  const rip = ripple ? rippleTimes(Array.from({ length: n }, (_, i) => stateOf(i)), ripple, layout) : null;
  const flashOn = ripple ? ripple.flash !== false : false;
  const O = occupants ? { fill: 1, t0: null, rate: 80, wave: 0.12, hop: null, ...occupants } : null;
  const order = layout.slice().sort((p, q) => p.y - q.y || p.i - q.i);
  const drawn = new Array(n);
  for (const s of order) {
    const i = s.i;
    let state = stateOf(i);
    let flash = false;
    if (rip && rip.times[i] != null) {
      const ts = rip.times[i];
      if (t < ts) state = rip.before(i);
      else if (flashOn && t < ts + FRAME * 1.01) flash = true;
    }
    const fx = s.x;
    const fy = s.y + 4;
    drawn[i] = { x: fx, y: fy, i, tier: s.tier, state };
    if (state == null) continue;
    const st = flash ? { fill: "W", shade: "l", shape: "round" } : seatStyle(state, styles, t);
    const occ = O && state !== "off" && hash(seed, i, 11) < O.fill;
    // The member sits low behind the back: draw first, the chair over the body.
    let drop = 0;
    let shown = occ;
    if (occ && O.t0 != null) {
      const rank = Math.floor(hash(seed, i, 12) * n);
      const ta = O.t0 + rank / O.rate;
      if (t < ta) shown = false;
      else if (t < ta + 0.25) drop = Math.round((1 - (t - ta) / 0.25) ** 2 * 10);
    }
    const r = walkingChair(g, fx, fy, { size: "s", keys: { fill: st.fill, shade: st.shade }, shape: st.shape, stand: 0, t, seed: seed + i });
    if (shown) {
      const hopping = O.hop && t >= O.hop[0] && t < O.hop[1];
      const lift = hopping ? 4 + (cycle(t + hash(seed, i, 13), 2, 6) ? 1 : 0) : 0;
      memberBack(g, fx, r.top - drop, { seed: seed * 977 + i, wave: !hopping && hash(seed, i, 14) < O.wave, t, lift });
    }
  }
  // The majority line: sweeps in from the left and settles between seats at-1 and at.
  if (majority && majority.at > 0 && majority.at < n) {
    const { at, t0 = 0, dur = 0.6, key = "Y" } = majority;
    const u = clamp01((t - t0) / Math.max(0.01, dur));
    if (u > 0) {
      const thB = (layout[at - 1].theta + layout[at].theta) / 2;
      const e = 1 - (1 - u) ** 3;
      const th = Math.PI + (thB - Math.PI) * e;
      const r0 = rx0 - stepR;
      const r1 = rx1 + stepR;
      const P = (r) => [cx + r * Math.cos(th), cy + r * squash * Math.sin(th)];
      const [ax, ay] = P(r0);
      const [bx, by] = P(r1);
      g.line(ax + 1, ay + 1, bx + 1, by + 1, "K");
      g.line(ax, ay, bx, by, key);
      g.line(ax - 1, ay, bx - 1, by, key);
      g.ellipse(bx, by, 2, 2, key);
    }
  }
  return drawn;
}

/**
 * The upper-house room: 100 desks facing the camera across a dais at the
 * bottom centre (cx, cy), in arcs (one per class, 2 rows deep) that slide
 * into three straight rows, each row under its own beam.
 *   arcs        [33, 33, 34]; rx0, rowStep, arcGap, squash as deskArcsLayout (scale 1)
 *   slide       0-1: arcs -> rows (each desk eases with a seeded stagger)
 *   rowsY       y of the three rows (nearest first); rowW their width
 *   states      [state] in layout order (arc by arc, left to right) | state | fn
 *   styles      as houseRoom
 *   lit         [r0, r1, r2] 0-1 per row/arc: 1 = in its beam, 0 = dark (desks
 *               drop to dark tones; null = room light everywhere)
 *   beams       draw the three beams (stage.beam) for lit rows
 *   senators    null | { fill 0-1, pose: "sit" | "stand" | "sleep" | [per row] }
 *   blink       null | { row, t0, rate }: the lit row's desk lids flash one by one
 *   floor, wall draw the floor and dais / the back wall with its gallery (default true)
 *   size        desk drawing "m" (11 px, default) | "s" (7 px, for small inserts)
 *   keys        { floor, dais, edge, wall, wallLit }
 * Returns [{ x, y (feet), i, arc, row, state }] in layout order.
 */
export function senateRoom(g, cx, cy, opts = {}) {
  const {
    arcs = [33, 33, 34], rx0 = 96, rowStep = 17, arcGap = 8, squash = 0.78, slide = 0, rowsY = null, rowW = 452, states = "off",
    styles = {}, lit = null, beams = true, senators = null, blink = null, floor = true, wall = true, size = "m", keys = {}, t = 0, seed = 1,
  } = opts;
  // In beam mode (lit given) the room is dark: the floor drops to a / K.
  const K = { floor: lit ? "a" : "d", floorLine: lit ? "K" : "a", dais: "D", edge: "K", wall: "u", wallLit: "v", ...keys };
  const L = deskArcsLayout(cx, cy, { arcs, rowsPerArc: 2, rx0, rowStep, arcGap, squash, scale: 1, facing: "up" });
  const RY = rowsY || [cy - 40, cy - 82, cy - 124];
  const n = L.length;
  const stateOf = (i) => (typeof states === "function" ? states(i, L[i]) : Array.isArray(states) ? states[i] : states);
  // Row positions: each arc's desks, left to right, evenly across rowW.
  const target = new Array(n);
  arcs.forEach((count, ai) => {
    const inArc = L.filter((d) => d.arc === ai).sort((p, q) => p.x - q.x || p.row - q.row);
    inArc.forEach((d, k) => {
      target[d.i] = [Math.round(cx - rowW / 2 + ((k + 0.5) / count) * rowW), RY[Math.min(ai, RY.length - 1)]];
    });
  });
  const litOf = (ai) => (lit ? lit[ai] ?? 0 : 1);
  const floorTop = Math.min(RY[RY.length - 1], cy - Math.round((rx0 + 6 * rowStep + 2 * arcGap) * squash)) - 22;
  if (wall) {
    // Back wall: panels and a public gallery, the clock's place left to the film.
    const top = -g.oy - 2;
    g.rect(cx - 260, top, 520, floorTop - top, K.wall);
    for (let px = cx - 250; px < cx + 260; px += 30) {
      g.rect(px, floorTop - 46, 3, 46, K.wallLit);
      g.rect(px + 3, floorTop - 46, 1, 46, "a");
    }
    g.rect(cx - 260, floorTop - 48, 520, 2, K.wallLit);
    gallery(g, cx - 240, floorTop - 64, { w: 480, t, seed: seed + 3, lit: lit ? 0 : 1 });
    g.rect(cx - 260, floorTop - 1, 520, 1, "K");
  }
  if (floor) {
    g.rect(cx - 260, floorTop, 520, cy - floorTop + 40, K.floor);
    for (let y = floorTop + 4; y < cy + 30; y += 7) g.rect(cx - 260, y, 520, 1, K.floorLine);
    // Dais at the bottom centre.
    g.rect(cx - 46, cy + 4, 92, 30, "K");
    g.rect(cx - 45, cy + 5, 90, 2, "y");
    g.rect(cx - 45, cy + 7, 90, 27, K.dais);
    for (let k = -40; k <= 36; k += 12) g.rect(cx + k, cy + 11, 8, 14, "d");
  }
  // Beams first (pool under the desks); shafts after.
  const beamOf = (ai, parts) => {
    const lv = litOf(ai);
    if (!lit || !beams || lv <= 0) return;
    const ry = RY[ai] + (slide > 0.5 ? 0 : 0);
    stageBeam(g, cx, -g.oy - 4, { pool: [cx, ry + 2, rowW / 2 + 10, 7], head: Math.round(rowW * 0.3), level: lv, parts, t, seed: seed + ai, dust: 5, hazeDensity: 1 / 64 });
  };
  for (let ai = arcs.length - 1; ai >= 0; ai--) beamOf(ai, "pool");
  const pos = L.map((d, i) => {
    const h = hash(seed, i, 21);
    const u = clamp01((slide * 1.35 - h * 0.35) / 1);
    const e = u < 0.5 ? 2 * u * u : 1 - (-2 * u + 2) ** 2 / 2;
    const [tx, ty] = target[i];
    return { x: Math.round(d.x + (tx - d.x) * e), y: Math.round(d.y + (ty - d.y) * e), moving: u > 0 && u < 1 };
  });
  const order = L.map((d, i) => i).sort((a, b) => pos[a].y - pos[b].y || a - b);
  const S = senators ? { fill: 1, pose: "sit", ...senators } : null;
  const out = new Array(n);
  for (const i of order) {
    const d = L[i];
    const p = pos[i];
    let state = stateOf(i);
    const lv = litOf(d.arc);
    const dark = lit && lv < 0.5;
    out[i] = { x: p.x, y: p.y, i, arc: d.arc, row: d.row, state };
    if (state == null) continue;
    let st = seatStyle(state, styles, t);
    if (blink && blink.row === d.arc) {
      const inRow = L.filter((q) => q.arc === d.arc).sort((a, b) => a.x - b.x || a.row - b.row);
      const k = inRow.indexOf(d);
      const tb = (blink.t0 ?? 0) + k / (blink.rate ?? 20);
      if (t >= tb && t < tb + 2 * FRAME) st = { ...st, fill: "W", shade: "l" };
    }
    // The senator behind the desk, facing the camera.
    if (S && hash(seed, i, 31) < S.fill) {
      const pose = Array.isArray(S.pose) ? S.pose[d.arc] : S.pose;
      senatorFront(g, p.x, p.y - (size === "m" ? 9 : 6), { seed: seed * 613 + i, pose, t, dark });
    }
    const wob = p.moving ? (cycle(t, 2, 10) ? 1 : 0) : 0;
    walkingChair(g, p.x, p.y - wob, { kind: "desk", size, keys: { fill: st.fill, shade: st.shade }, shape: st.shape, stand: 0, t, seed: seed + i, tone: dark ? "dark" : null });
  }
  for (let ai = arcs.length - 1; ai >= 0; ai--) beamOf(ai, "shaft");
  return out;
}

/** A tiny member facing the camera, head top at (x, top + ...), shoulders at `y` (behind a desk lid). */
function senatorFront(g, x, y, { seed, pose = "sit", t = 0, dark = false }) {
  const hair = dark ? "K" : ROOM_HAIR[Math.floor(hash(seed, 1) * ROOM_HAIR.length)];
  const cloth = dark ? "a" : ROOM_CLOTH[Math.floor(hash(seed, 2) * ROOM_CLOTH.length)];
  const skinI = Math.floor(hash(seed, 5) * 4);
  const skin = dark ? (skinI < 2 ? "m" : "c") : ROOM_SKIN[skinI];
  const lift = pose === "stand" ? 3 : 0;
  const sleep = pose === "sleep";
  const hy = y - 4 - lift + (sleep ? 2 : 0);
  g.rect(x - 2, y - lift, 5, 3 + lift, cloth);
  g.rect(x - 1, hy, 3, 3, skin);
  g.rect(x - 1, hy - 1, 3, 1, hair);
  if (hash(seed, 6) < 0.5) g.px(x - 2, hy, hair);
  if (sleep) {
    g.rect(x - 1, hy + 1, 3, 1, "P"); // a sleep mask
    // A little z rises now and then.
    const per = 2.2 + hash(seed, 7) * 1.5;
    const u = ((t + hash(seed, 8) * per) % per) / per;
    if (hash(seed, 9) < 0.35 && u < 0.6) {
      const zx = x + 2 + Math.round(u * 3);
      const zy = hy - 3 - Math.round(u * 10);
      g.rect(zx, zy, 3, 1, "W");
      g.px(zx + 1, zy + 1, "W");
      g.rect(zx, zy + 2, 3, 1, "W");
    }
  } else if (!dark) {
    const blink = cycle(t + hash(seed, 10) * 5, 37, 10) === 0;
    g.px(x - 1, hy + 1, blink ? skin : "K");
    g.px(x + 1, hy + 1, blink ? skin : "K");
  }
}

const roomDemoStates = (n, split) => Array.from({ length: n }, (_, i) => (i < split - 6 ? "d2" : i < split ? "grey" : "d1"));

meta.push(
  {
    name: "chamber.houseRoom",
    tags: ["chamber", "room", "chairs", "seats", "hemicycle", "party", "data"],
    params: { seats: "n (435)", rows: "tiers", states: "[d1|d2|grey|off|...] | state | fn", styles: "{ state: { fill, shade, shape } }", ripple: "{ from, t0, rate, by, start, flash }", occupants: "{ fill, t0, rate, wave, hop: [t0, t1] }", majority: "{ at, t0, dur, key }", wall: "bool", keys: "{ floor, step, lip, edge, wall, wallLit }", t: "s", seed: "int" },
    demo: {
      w: 480,
      h: 270,
      draw: (g, t) => {
        g.rect(0, 0, 480, 270, "u");
        const to = roomDemoStates(435, 215);
        const from = roomDemoStates(435, 240);
        houseRoom(g, 240, 82, { states: to, ripple: { from, t0: 0.2, rate: 40 }, occupants: { t0: 0, rate: 600, wave: 0.15 }, majority: { at: 218, t0: 0.6 }, t });
      },
    },
  },
  {
    name: "chamber.senateRoom",
    tags: ["chamber", "room", "desks", "rows", "spotlight", "party", "data"],
    params: { arcs: "[33,33,34]", slide: "0-1 arcs -> rows", rowsY: "[y, y, y]", states: "[state] | state | fn", lit: "[r0, r1, r2] 0-1 | null", beams: "bool", senators: "{ fill, pose: sit|stand|sleep | [per row] }", blink: "{ row, t0, rate }", t: "s" },
    demo: {
      w: 480,
      h: 270,
      draw: (g, t) => {
        g.rect(0, 0, 480, 270, "N");
        const states = (i) => (i % 33 < 15 ? "d2" : i % 33 < 17 ? "grey" : "d1");
        senateRoom(g, 240, 236, { states, slide: Math.min(1, t), lit: t < 1 ? null : [1, 0, 0], senators: { pose: ["stand", "sleep", "sleep"] }, blink: { row: 0, t0: 1.1, rate: 30 }, t });
      },
    },
  },
);
