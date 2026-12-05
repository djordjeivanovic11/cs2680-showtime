// Sea and ports: daylight (or night) water, ships, quays with cranes and car
// rows, harbour backdrops and gulls. Every function is a pure function of its
// arguments, including t (seconds); randomness comes from rng/hash(seed).
//
// Scales: street 11 px/m (dock, cranes, parked cars, bollards); far
// landscape 4 px/m; ships default to 1.4 px/m (a 160 m carrier is 220 px).
// Light comes from the upper left, like the rest of the kit.

import { hash, noise1 } from "../runtime/rng.js";
import { step, cycle } from "../runtime/clock.js";
import { grid, paintEllipse, paintLimb, paintPoly, paintRows, rows, memo } from "./sprites.js";
import * as vehicles from "./vehicles.js";

const TAU = Math.PI * 2;
const pmod = (v, m) => ((v % m) + m) % m;
const clamp01 = (v) => Math.max(0, Math.min(1, v));

// ---------------------------------------------------------------------------
// Water

/**
 * Sea surface filling the rectangle (x0, y0, w, h). With `perspective` the
 * top edge is the horizon: a bright glare line, then light water `key`
 * dithering (Bayer) into deep water `deep` toward the viewer. Wave crests are
 * seeded strokes in rows that get longer and further apart toward the bottom,
 * scrolling sideways at two speeds (alternate rows), each crest bobbing on
 * the swell (1-2 px). Glints twinkle on a 6 fps step; `glare` (an x) adds a
 * sun or moon glitter path below that point. `perspective: false` gives a
 * flat chart sea (map tables): small even ripples and glints, no bands.
 * `fill: false` draws only crests and glints (a near swell crossing in
 * front of a hull, with `seamY` treated as the top). Clipped to its rectangle.
 */
export function water(
  g,
  x0,
  y0,
  w,
  h,
  {
    t = 0,
    seed = 1,
    key = "S",
    deep = "s",
    glint = "h",
    sparkle = "W",
    swell = 2,
    speed = 8,
    horizon = true,
    perspective = true,
    glare = null,
    glareKey = "l",
    density = 1,
    fill = true,
  } = {},
) {
  x0 = Math.round(x0);
  y0 = Math.round(y0);
  w = Math.round(w);
  h = Math.round(h);
  if (w <= 0 || h <= 0) return;
  const c = g.clip(x0, y0, w, h);
  if (fill) c.rect(x0, y0, w, h, key);
  const near = (y) => (perspective ? clamp01((y - y0) / h) : 0.3);

  // Depth band: light water dithers into deep water toward the viewer.
  let seamY = fill ? Infinity : y0;
  if (perspective && h >= 14 && fill) {
    seamY = y0 + Math.round(h * 0.4);
    const n = Math.max(3, Math.min(10, Math.round(h * 0.14)));
    for (let i = 0; i < n; i++) c.opacity((i + 1) / (n + 1)).rect(x0, seamY + i, w, 1, deep);
    c.rect(x0, seamY + n, w, y0 + h - seamY - n, deep);
    seamY += Math.floor(n / 2);
  }
  if (horizon && fill) {
    c.rect(x0, y0, w, 1, glint);
    c.opacity(0.5).rect(x0, y0 + 1, w, 1, glint);
    c.opacity(0.2).rect(x0, y0 + 2, w, 1, glint);
  }

  // Wave rows. Far rows: short slow strokes; near rows: long fast arcs.
  let row = 0;
  for (let y = y0 + (horizon ? 4 : 2); y < y0 + h + 2; row++) {
    const u = near(y);
    const inDeep = y >= seamY;
    const L = perspective ? Math.round(2 + u * u * 14) : 3;
    const gap = Math.round(L * 2 + 7 + u * 14 + (hash(seed, row, 9) * 8) / density);
    const v = speed * (0.2 + 0.8 * u) * (row % 2 ? 1 : 0.55);
    const span = Math.ceil((w + L + gap) / gap) * gap;
    const off = t * v + hash(seed, row) * span;
    for (let k = 0; k * gap < span; k++) {
      const jit = Math.floor(hash(seed, row, k) * gap * 0.5);
      const lk = Math.max(2, L + Math.round((hash(seed, row, k, 7) - 0.5) * L * 0.6));
      const xx = x0 - L - 2 + Math.floor(pmod(k * gap + jit + off, span));
      const ph = hash(seed, row, k, 3) * TAU;
      const bob = perspective ? Math.round(Math.sin(t * 1.9 + ph) * swell * (0.2 + 0.8 * u)) : 0;
      const yy = y + bob;
      if (!perspective) {
        // Chart ripple: a 3 px tick, every other one lit.
        c.rect(xx, yy, lk, 1, hash(seed, row, k, 5) < 0.72 ? deep : glint);
        continue;
      }
      if (!inDeep) {
        // Light water: a deep trough line under a short lit crest.
        if (lk <= 3) c.rect(xx, yy, lk, 1, deep);
        else {
          c.rect(xx + 1, yy, lk - 2, 1, deep);
          c.px(xx, yy + 1, deep);
          c.px(xx + lk - 1, yy + 1, deep);
          if (hash(seed, row, k, 4) < 0.55) c.rect(xx + 1, yy - 1, Math.max(1, Math.floor(lk / 2) - 1), 1, glint);
        }
      } else {
        // Deep water: the lit face of a wave, an arc of `key` with a glint cap.
        const thick = u > 0.72 ? 2 : 1;
        c.rect(xx + 1, yy, lk - 2, 1, key);
        c.px(xx, yy + 1, key);
        c.px(xx + lk - 1, yy + 1, key);
        if (thick === 2) c.rect(xx + 2, yy + 1, Math.max(1, lk - 5), 1, key);
        if (lk >= 5) c.rect(xx + 1, yy - 1, Math.max(1, Math.floor(lk / 3)), 1, glint);
        // Foam on the nearest crests, flickering on a 10 fps step.
        if (u > 0.75 && hash(seed, row, k, step(t, 10)) < 0.35) c.px(xx + 2, yy - 1, sparkle);
      }
    }
    y += perspective ? Math.max(2, Math.round(2 + u * u * 9)) : 4;
  }

  // Glitter path under the sun or moon: stepped streaks, wider near the viewer.
  if (glare != null && perspective) {
    const s6 = step(t, 6);
    for (let y = y0 + 1; y < y0 + h; y += 2) {
      const u = near(y);
      const half = 3 + u * Math.min(w * 0.18, 70);
      const n = 1 + Math.round(u * 3);
      for (let i = 0; i < n; i++) {
        if (hash(seed, y, i, s6) > 0.75) continue;
        const sx = Math.round(glare + (hash(seed, y, i, s6, 1) * 2 - 1) * half * (0.3 + 0.7 * hash(seed, y, i, 2)));
        const sl = 1 + Math.round(hash(seed, y, i, 3) * (1 + u * 5));
        c.rect(sx - (sl >> 1), y, sl, 1, glareKey);
        if (sl >= 3 && hash(seed, y, i, s6, 4) < 0.4) c.px(sx, y, sparkle);
      }
    }
  }

  // Glints: each lives six 6 fps steps (dot, cross, dot), then moves on.
  const count = Math.round(((w * h) / (perspective ? 260 : 420)) * density);
  const s6 = step(t, 6);
  for (let i = 0; i < count; i++) {
    const life = 7 + Math.floor(hash(seed, i, 11) * 6);
    const local = s6 + Math.floor(hash(seed, i, 12) * life);
    const gen = Math.floor(local / life);
    const f = local - gen * life;
    if (f > 3) continue;
    const gx = x0 + Math.floor(hash(seed, i, gen, 1) * w);
    const gy = y0 + 2 + Math.floor(Math.pow(hash(seed, i, gen, 2), perspective ? 1.4 : 1) * (h - 3));
    const big = perspective && hash(seed, i, gen, 3) < 0.25 + near(gy) * 0.3;
    if (f === 0 || f === 3) c.px(gx, gy, glint);
    else if (f === 1 && big) {
      c.px(gx, gy, sparkle);
      c.px(gx - 1, gy, glint);
      c.px(gx + 1, gy, glint);
      c.px(gx, gy - 1, glint);
      c.px(gx, gy + 1, glint);
    } else c.px(gx, gy, sparkle);
  }
}

// ---------------------------------------------------------------------------
// Gulls

// Far gull, 5x3: wings up (V), level, down (A), and the glide "M".
const GULL_FAR = {
  up: ["K...K", ".W.W.", "..W.."],
  level: [".....", "KWWWK", "....."],
  down: ["..W..", ".W.W.", "K...K"],
  glide: [".W.W.", "K.W.K", "....."],
};
const FLAP = ["up", "level", "down", "level"];

// Near gull in profile, 21x17, facing right: white body and head, a yellow
// beak, a grey mantle wing (rotated ellipse with carved feather fingers) with
// a black tip, ink outline. The wing changes the silhouette per pose.
const nearGull = memo((pose) => {
  const G = grid(21, 17);
  const ang = { up: -108, level: -148, down: 128, glide: -166 }[pose];
  const wingLen = { up: 12, level: 10, down: 10, glide: 12 }[pose];
  const sh = [10.5, 9];
  const wing = { fill: "w", shade: "m", light: "W" };
  // Far wing peeks out above the back on the up stroke.
  if (pose === "up") paintLimb(G, sh[0] + 1, sh[1] - 1, -92, 8, 1.4, wing, { fingers: true });
  paintPoly(G, [[2, 9], [7, 9], [7, 12], [3, 11]], { fill: "W", shade: "w" }); // tail
  paintEllipse(G, 10.5, 10.5, 5.5, 2.2, { fill: "W", shade: "w", light: "W" }); // body
  paintEllipse(G, 16, 9, 2.4, 2.2, { fill: "W", shade: "w", light: "W" }); // head
  paintRows(G, ["YY"], 18, 9); // beak
  G[8][16] = "K"; // eye
  const inside = paintLimb(G, sh[0], sh[1], ang, wingLen, 2, wing, { fingers: true });
  // Black wingtip: the last 3 px of the wing.
  const a = (ang * Math.PI) / 180;
  for (let y = 0; y < 17; y++)
    for (let x = 0; x < 21; x++) {
      if (!inside(x, y)) continue;
      const u = (x + 0.5 - sh[0]) * Math.cos(a) + (y + 0.5 - sh[1]) * Math.sin(a);
      if (u > wingLen - 3) G[y][x] = "K";
    }
  return rows(G);
});

/**
 * One gull at (x, y) (its centre). `pose`: up | level | down | glide.
 * size "far" is 5x3 (white with black wingtips), "near" 21x17 in profile (foreground,
 * depth ~1.3). facing flips the near gull's head.
 */
export function gull(g, x, y, { pose = "glide", size = "far", facing = 1 } = {}) {
  if (size === "near") return g.sprite(nearGull(pose, pose), Math.round(x) - 10, Math.round(y) - 9, { flip: facing < 0 });
  g.sprite(GULL_FAR[pose] || GULL_FAR.glide, Math.round(x) - 2, Math.round(y) - 1);
}

/**
 * Gulls wheeling in area [x, y, w, h]: each drifts across at its own speed
 * and wraps, rides a slow gliding arc, and alternates flapping (wings on an
 * 8 fps cycle) with glides. 5x3 px each ("far"), or 21x17 ("near").
 */
export function gulls(g, { t = 0, seed = 5, count = 4, area = [0, 0, g.width, 80], size = "far", speed = 1 } = {}) {
  const [ax, ay, aw, ah] = area;
  const pad = size === "near" ? 12 : 4;
  for (let i = 0; i < count; i++) {
    const dir = hash(seed, i, 1) < 0.5 ? -1 : 1;
    const v = (6 + hash(seed, i, 2) * 12) * speed * (size === "near" ? 2.5 : 1);
    const span = aw + pad * 2;
    const x = ax - pad + pmod(hash(seed, i, 3) * span + dir * v * t, span);
    const ph = hash(seed, i, 4) * TAU;
    const arc = Math.sin(t * (0.35 + hash(seed, i, 5) * 0.3) + ph);
    const y = ay + ah * (0.2 + 0.6 * hash(seed, i, 6)) + arc * ah * 0.18 + Math.sin(t * 1.3 + ph) * 1.5;
    // Flap for a while, then glide (period 3-5 s, seeded).
    const per = 3 + hash(seed, i, 7) * 2;
    const k = Math.floor((t + ph) / per);
    const flapping = pmod(t + ph, per) < per * (0.35 + 0.3 * hash(seed, i, k, 8));
    const pose = flapping ? FLAP[cycle(t, 4, 8, i * 2)] : "glide";
    gull(g, x, y, { pose, size, facing: dir });
  }
}

// ---------------------------------------------------------------------------
// Ships

/**
 * Funnel smoke: solid puffs born at (x, y) that rise, swell and drift
 * (`drift` px over a puff's life, negative = left), thinning out through
 * ordered dither in the second half of their life. Every frame moves.
 */
export function plume(g, x, y, { t = 0, seed = 1, puffs = 11, period = 3.4, height = 30, drift = -30, size = 1, key = "w", shade = "m", light = "W" } = {}) {
  const list = [];
  for (let i = 0; i < puffs; i++) list.push(pmod(t / period + i / puffs + hash(seed, i) * 0.08, 1));
  list.sort((a, b) => b - a); // oldest first, so new puffs sit on top
  list.forEach((a, i) => {
    const wob = Math.sin(a * 5 + hash(seed, i, 2) * 6) * 1.5 * size;
    const px = x + a * drift + wob;
    const py = y - Math.pow(a, 0.7) * height;
    const r = (2 + a * 6) * size;
    const gg = a < 0.5 ? g : g.opacity(1 - (a - 0.5) / 0.5);
    gg.ellipse(px + 1, py + 1, r, r * 0.8, shade);
    gg.ellipse(px, py, r, r * 0.8, key);
    if (a < 0.6 && r > 2) gg.ellipse(px - r * 0.35, py - r * 0.3, r * 0.4, r * 0.35, light);
  });
}

/** Mirror helper: local ship coordinates (lx from the stern, ly from the waterline, up < 0) to screen. */
function frame(g, left, y, L, facing) {
  const X = (lx, w = 1) => (facing > 0 ? left + lx : left + L - lx - w);
  return {
    X,
    g,
    y,
    facing,
    rect: (lx, ly, w, h, k) => g.rect(X(lx, w), y + ly, w, h, k),
    px: (lx, ly, k) => g.px(X(lx), y + ly, k),
    line: (a, b, c2, d, k) => g.line(X(a), y + b, X(c2), y + d, k),
    poly: (pts, k) => g.poly(pts.map(([a, b]) => [facing > 0 ? left + a : left + L - a, y + b]), k),
    dither: (lx, ly, w, h, a, b) => g.dither(X(lx, w), y + ly, w, h, a, b),
  };
}

/**
 * Side-on car (cw x ch slot) standing on (lx, ly), nose toward the bow. A
 * slot 14 px or longer (a ship of length 640+, about 4 px/m) gets the film's
 * real far car (vehicles.hatchback at that scale) so a close deck crop shows
 * cars, not red bars; smaller slots get a block icon. `body` is a key or
 * { body, shade, light }.
 */
function carIcon(F, lx, ly, cw, ch, body) {
  if (cw >= 14) {
    const o = typeof body === "string" ? { body } : body || { body: "H" };
    vehicles.hatchback(F.g, F.X(lx, cw) + Math.floor(cw / 2), F.y + ly, { view: "side", scale: Math.round(cw / 3.49), facing: F.facing, shadow: false, ...o });
    return;
  }
  if (typeof body !== "string") body = (body && body.body) || "H";
  F.rect(lx, ly - ch, cw, ch, body);
  if (ch >= 2) {
    F.rect(lx, ly - ch, 1, 1, "a");
    F.rect(lx + cw - 1, ly - ch, 1, 1, "a");
    F.px(lx + cw - 2, ly - ch, "h"); // windscreen glint
  }
}

/** Ship scales by distance (px/m): far landscape, across the basin, at the quay. */
export const SHIP_RANGES = { far: 1.375, berth: 4, quay: 11 };

/**
 * Ship side-on, waterline centre at (x, y), bow toward `facing` (1 = right).
 * kind "carCarrier": a white car-deck superstructure with open tiers showing
 * rows of tiny cars (`carBody(i)` keys), bridge and funnel aft. kind "cargo":
 * forecastle, hatches with derricks, cargo on deck ("sacks", "crates",
 * "cars", "none"), bridge aft. `length` in px (220 = 160 m at 1.4 px/m).
 * Scale against the quay: the ship is 160 m, so pick its size by distance,
 * never 220 px right behind 38 px street cars. `range` (or `scale`, px/m)
 * sets the length: "far" (1.4 px/m, 220 px: the landscape ship, on the 0.3
 * layer behind a wide strip of water; the default), "berth" (4 px/m, 640 px:
 * across the basin from a street-scale quay, its deck cars are real 14 px
 * far cars) or "quay" (11 px/m, 1760 px: berthed right at the street-scale
 * quay; a cropped wall whose deck cars are full 38 px hatchbacks).
 * Heaves `pitch` px on a slow sine; a bow wave climbs the stem with spray,
 * wake foam streams aft at `speed` px/s (0 = moored: only lapping foam);
 * funnel smoke drifts aft; `lights` turns on bridge windows, portholes and a
 * masthead light for night. kind "ferry": a 100 m coastal car ferry (sized
 * by `range` / `scale` at 100 m, not 160): a white hull (`hull` defaults to
 * W) with a `band` stripe and a stern car door, three stepped decks with
 * window rows, lifeboats, the bridge forward and the funnel aft.
 * `deck(g, { x0, x1, y, facing, t, ppm })` draws
 * extra deck cargo in screen coordinates. No names, logos or funnel marks.
 */
export function ship(
  g,
  x,
  y,
  {
    kind = "carCarrier",
    facing = 1,
    length = 220,
    range = null,
    scale = null,
    hull = null,
    band = "q",
    boot = "T",
    superstructure = null,
    funnel = "T",
    deck = null,
    cargo = "cars",
    carBody = () => "H",
    t = 0,
    seed = 3,
    pitch = 1,
    speed = 18,
    smoke = true,
    bowWave = true,
    lights = false,
    reflect = true,
    sea = "s",
  } = {},
) {
  const ppm0 = scale ?? (range ? SHIP_RANGES[range] : null);
  const ferry = kind === "ferry";
  const metres = ferry ? 100 : 160; // a coastal car ferry is about 100 m
  const L = Math.max(60, Math.round(ppm0 ? metres * ppm0 : length));
  const hullK = hull ?? (ferry ? "W" : "a");
  const f = L / 220;
  const S = (n) => Math.max(1, Math.round(n * f));
  const ppm = L / metres;
  const left = Math.round(x - L / 2);
  const wl = Math.round(y);
  const heave = Math.round(Math.sin((t * TAU) / 6.5) * pitch);
  const F = frame(g, left, wl + heave, L, facing);
  const W0 = frame(g, left, wl, L, facing); // water-fixed (foam, wake)
  const sup = superstructure || (lights ? "v" : "W");
  const supShade = sup === "W" ? "w" : "m";
  const supLit = sup === "W" ? "W" : "h";
  const fb = kind === "cargo" ? S(10) : ferry ? S(14) : S(12); // freeboard

  // Reflection: a dithered dark band under the hull.
  if (reflect) {
    const r = g.opacity(0.5);
    r.rect(W0.X(S(4), L - S(10)), wl + 2, L - S(10), S(3), sea);
    g.opacity(0.25).rect(W0.X(S(10), L - S(24)), wl + 2 + S(3), L - S(24), S(2), sea);
  }

  // Wake: foam fixed in the water, so it streams aft at the ship's speed.
  // It fans out (the far edge rises a little, the near edge drops more),
  // churns solid white at the stern and breaks up with distance.
  if (bowWave && speed > 0) {
    const len = Math.round(L * 0.6);
    for (let d = 0; d < len; d++) {
      const q = d / len;
      const top = -1 - Math.round(q * S(2));
      const bot = 1 + Math.round(q * S(6));
      const cell = Math.floor((d - t * speed) / 2);
      for (let r = top; r <= bot; r++) {
        const edge = r === top || r === bot;
        const p = d < S(6) ? 1 : 0.95 * Math.pow(1 - q, 0.9) * (edge ? 0.55 : 1);
        if (hash(seed, cell, r + 20) < p) W0.px(-1 - d, r, hash(seed, cell, r, 3) < 0.7 - q * 0.5 ? "W" : "h");
      }
    }
  }

  // Hull: raked bow, sheer rising forward, transom stern; ink outline.
  const bowRake = S(10);
  const hullPts = [
    [S(3), 2],
    [L - bowRake - S(2), 2],
    [L - bowRake, 0],
    [L, -fb - S(3)],
    [Math.round(L * 0.78), -fb],
    [0, -fb],
    [0, -S(3)],
  ];
  for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1]]) F.poly(hullPts.map(([a, b]) => [a + dx * (facing > 0 ? 1 : -1), b + dy]), "K");
  F.poly(hullPts, hullK);
  // Rubbing strake (lit) under the deck edge, boot-topping at the waterline.
  if (ferry) {
    // white hull: a lit sheer line, a coloured band, the shade low down
    F.line(1, -fb + 1, Math.round(L * 0.78), -fb + 1, "W");
    F.line(Math.round(L * 0.78), -fb + 1, L - 2, -fb - S(3) + 2, "W");
    F.rect(S(2), -fb + S(6), L - bowRake - S(4), Math.max(1, S(2)), band);
    F.rect(S(2), -S(4), L - bowRake - S(6), 1, "w");
    // the stern car-deck door, open a crack
    F.rect(S(2), -fb + S(9), S(7), S(3), "K");
    F.rect(S(3), -fb + S(10), S(5), 1, "y");
  } else {
    F.line(1, -fb + 1, Math.round(L * 0.78), -fb + 1, "m");
    F.line(Math.round(L * 0.78), -fb + 1, L - 2, -fb - S(3) + 2, "m");
    F.dither(2, -fb + 2, Math.round(L * 0.78) - 3, 1, "c", hullK);
  }
  F.rect(S(2), -S(2), L - bowRake - S(4), S(2) + 2, boot);
  F.rect(S(2), -S(2), L - bowRake - S(4), 1, "K");
  F.poly([[L - bowRake - S(2), -S(2)], [L - bowRake + S(2), -S(2)], [L - bowRake, 2], [L - bowRake - S(2), 2]], boot);
  // Anchor at the hawse.
  F.rect(L - S(14), -fb + S(2), S(3), S(2), "K");
  F.px(L - S(13), -fb + S(2) + S(2), "m");
  // Portholes along the hull.
  const port = lights ? "y" : "c";
  for (let lx = S(20); lx < L - S(28); lx += S(7)) F.px(lx, -fb + S(5), port);

  const deckY = -fb;
  let funnelX = 0;
  let funnelTop = 0;
  let mastTop = null;

  if (kind === "carCarrier") {
    // Car decks: open tiers between white frames, tiny cars inside.
    const a = S(38);
    const b = L - S(18);
    // Three tall tiers on a far ship; a close ship splits the same height
    // into real car decks (about 2.2 m), so 38 px cars do not float in caves.
    const tiersH = 3 * Math.max(4, S(6));
    const tiers = Math.max(3, Math.floor(tiersH / (2.2 * ppm + 2)));
    const th = Math.floor(tiersH / tiers);
    const top = deckY - tiers * th - 2;
    const gapX = Math.max(1, Math.round(0.4 * ppm));
    F.rect(a - 1, top - 1, b - a + 2, deckY - top + 1, "K");
    F.rect(a, top, b - a, deckY - top, sup);
    F.rect(a, top, b - a, 1, supLit);
    const cw = Math.max(4, Math.round(3.49 * ppm));
    const ch = Math.max(2, Math.round(1.4 * ppm));
    let ci = 0;
    for (let k = 0; k < tiers; k++) {
      const y0 = top + 2 + k * th;
      const y1 = y0 + th - 2; // deck plate row
      const inner = lights ? "u" : "K";
      F.rect(a + 2, y0, b - a - 4, th - 2, inner);
      F.rect(a + 2, y1, b - a - 4, 1, supShade);
      if (cargo === "cars") {
        for (let lx = a + 3; lx + cw < b - 2; lx += cw + gapX) {
          if (hash(seed, k, lx) < 0.06) continue;
          carIcon(F, lx, y1, cw, Math.min(ch, th - 3), carBody(ci++));
        }
      }
      // Frames between openings.
      for (let lx = a + S(18); lx < b - 4; lx += S(18)) F.rect(lx, y0, Math.max(1, S(2)), th - 2, sup);
      if (lights) for (let lx = a + S(9); lx < b - 4; lx += S(18)) F.px(lx, y0, "l");
    }
    // Weather deck: a rail and a row of cars in the open.
    for (let lx = a + 1; lx < b - 1; lx += 2) F.px(lx, top - 2, "w");
    if (cargo === "cars") for (let lx = a + 2; lx + cw < b - 2; lx += cw + gapX + 1) carIcon(F, lx, top - 1, cw, ch, carBody(ci++));
    // Bridge block aft.
    const bx0 = S(6);
    const bx1 = a + 2;
    const bTop = top - S(12);
    F.rect(bx0 - 1, bTop - 1, bx1 - bx0 + 1, deckY - bTop + 1, "K");
    F.rect(bx0, bTop, bx1 - bx0, deckY - bTop, sup);
    F.rect(bx0, bTop, bx1 - bx0, 1, supLit);
    F.rect(bx0, bTop + 1, 1, deckY - bTop - 1, supLit);
    // Bridge windows (wide, near the top) and cabin rows.
    F.rect(bx0 + 2, bTop + 2, bx1 - bx0 - 4, Math.max(1, S(2)), lights ? "Y" : "K");
    if (!lights) F.rect(bx0 + 3, bTop + 2, Math.max(1, S(3)), 1, "h");
    for (let ry = bTop + S(6); ry < deckY - 2; ry += S(4))
      for (let lx = bx0 + 2; lx < bx1 - 2; lx += S(4)) F.px(lx, ry, lights && hash(seed, lx, ry) < 0.6 ? "y" : "K");
    // Bridge wing.
    F.rect(bx1 - 1, bTop + 2, S(4), 1, "K");
    funnelX = bx0 + S(6);
    funnelTop = bTop - S(11);
    mastTop = [bx0 + S(22), bTop - S(9)];
    F.rect(mastTop[0], mastTop[1], 1, bTop - mastTop[1], "m");
  } else if (ferry) {
    // Coastal car ferry: three stepped white decks with raked fronts, window
    // rows, lifeboats, the bridge forward, the funnel aft. No names or marks.
    const deck = (x0, x1, top, h, rake) => {
      const pts = [[x0, top + h], [x0, top], [x1 - rake, top], [x1, top + h]];
      for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1]]) F.poly(pts.map(([a, b]) => [a + dx * (facing > 0 ? 1 : -1), b + dy]), "K");
      F.poly(pts, sup);
      F.line(x0, top, x1 - rake - 1, top, supLit);
      F.line(x0, top + h - 1, x1 - 1, top + h - 1, supShade);
    };
    const d1t = deckY - S(9);
    const d2t = d1t - S(8);
    const d3t = d2t - S(7);
    const a1 = S(8);
    const b1 = L - S(34);
    const a2 = S(14);
    const b2 = L - S(48);
    const a3 = L - S(84);
    const b3 = L - S(58);
    deck(a1, b1, d1t, deckY - d1t, S(6));
    deck(a2, b2, d2t, d1t - d2t + 1, S(6));
    deck(a3, b3, d3t, d2t - d3t + 1, S(5));
    // panoramic lounge windows (deck 1), cabin rows (deck 2), the bridge (deck 3)
    const win = lights ? "Y" : "K";
    F.rect(a1 + S(4), d1t + S(3), b1 - a1 - S(14), Math.max(1, S(3)), win);
    for (let lx = a1 + S(8); lx < b1 - S(10); lx += S(9)) F.rect(lx, d1t + S(3), 1, Math.max(1, S(3)), sup);
    if (!lights) for (let lx = a1 + S(5); lx < b1 - S(12); lx += S(18)) F.px(lx, d1t + S(3), "h");
    for (let lx = a2 + S(4); lx < b2 - S(8); lx += S(4)) F.rect(lx, d2t + S(3), Math.max(1, S(2)), Math.max(1, S(2)), lights && hash(seed, lx, 2) < 0.7 ? "y" : "K");
    F.rect(a3 + S(3), d3t + S(2), b3 - a3 - S(9), Math.max(1, S(2)), lights ? "Y" : "K");
    if (!lights) F.rect(a3 + S(4), d3t + S(2), Math.max(1, S(3)), 1, "h");
    // bridge wings
    F.rect(b3 - S(3), d3t + S(2), S(5), 1, "K");
    // rails on the open decks
    for (let lx = b2 + 1; lx < b1 - S(6); lx += 2) F.px(lx, d1t - 1, "w");
    for (let lx = b3 + 1; lx < b2 - S(6); lx += 2) F.px(lx, d2t - 1, "w");
    for (let lx = a1; lx < a2; lx += 2) F.px(lx, d1t - 1, "w");
    // lifeboats under davits along deck 2
    for (let k = 0; k < 3; k++) {
      const lx = a2 + S(10) + k * S(16);
      if (lx + S(10) > a3) break;
      F.rect(lx - 1, d2t + S(1), S(10) + 2, S(3) + 1, "K");
      F.rect(lx, d2t + S(1), S(10), S(3), "y");
      F.rect(lx, d2t + S(1), S(10), 1, "l");
      F.rect(lx + S(1), d2t + S(1) + S(3) - 1, S(8), 1, "D");
    }
    funnelX = S(24);
    funnelTop = d2t - S(13);
    mastTop = [a3 + S(10), d3t - S(10)];
    F.rect(mastTop[0], mastTop[1], 1, d3t - mastTop[1], "m");
  } else {
    // General cargo ship: forecastle, hatches with derricks, bridge aft.
    const fc0 = L - S(34);
    const stemAt = (ly) => L - bowRake + (bowRake * -ly) / (fb + S(3)); // the raked stem's x at height ly
    const fcPts = [[fc0, deckY + 1], [fc0, deckY - S(5)], [L, deckY - S(3) - S(5)], [L, deckY - S(3)], [stemAt(deckY + 1), deckY + 1]];
    for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1]]) F.poly(fcPts.map(([a, b]) => [a + dx * (facing > 0 ? 1 : -1), b + dy]), "K");
    F.poly(fcPts, hullK);
    F.line(fc0 + 1, deckY - S(5) + 1, L - 2, deckY - S(3) - S(5) + 1, "m");
    for (let lx = fc0 + 1; lx < L - 2; lx += 2) F.px(lx, deckY - S(5) - 1 - Math.round(((lx - fc0) / (L - fc0)) * S(3)), "w");
    const bx0 = S(8);
    const bx1 = S(46);
    const bTop = deckY - S(22);
    F.rect(bx0 - 1, bTop - 1, bx1 - bx0 + 2, deckY - bTop + 1, "K");
    F.rect(bx0, bTop, bx1 - bx0, deckY - bTop, sup);
    F.rect(bx0, bTop, bx1 - bx0, 1, supLit);
    F.rect(bx0 + 2, bTop + 2, bx1 - bx0 - 4, Math.max(1, S(2)), lights ? "Y" : "K");
    if (!lights) F.rect(bx0 + 3, bTop + 2, Math.max(1, S(3)), 1, "h");
    for (let ry = bTop + S(7); ry < deckY - 2; ry += S(4))
      for (let lx = bx0 + 2; lx < bx1 - 2; lx += S(4)) F.px(lx, ry, lights && hash(seed, lx, ry) < 0.6 ? "y" : "K");
    funnelX = bx0 + S(10);
    funnelTop = bTop - S(12);
    mastTop = [bx1 - S(6), bTop - S(10)];
    F.rect(mastTop[0], mastTop[1], 1, bTop - mastTop[1], "m");
    // Hatches with cargo.
    const h0 = bx1 + S(8);
    const h1 = fc0 - S(6);
    const nH = 3;
    const hw = Math.floor((h1 - h0 - (nH - 1) * S(10)) / nH);
    for (let k = 0; k < nH; k++) {
      const hx = h0 + k * (hw + S(10));
      F.rect(hx - 1, deckY - S(4) - 1, hw + 2, S(4) + 1, "K");
      F.rect(hx, deckY - S(4), hw, S(4), "m");
      F.rect(hx, deckY - S(4), hw, 1, "w");
      const cy = deckY - S(4) - 1;
      if (cargo === "sacks") {
        for (let r = 0; r < 3; r++)
          for (let lx = hx + r * S(2); lx + S(4) <= hx + hw - r * S(2); lx += S(4) + 1) {
            const sy = cy - r * S(3);
            F.rect(lx, sy - S(3) + 1, S(4), S(3), hash(seed, k, r, lx) < 0.5 ? "y" : "D");
            F.rect(lx, sy - S(3) + 1, S(4), 1, "l");
            F.rect(lx, sy, S(4), 1, "d");
          }
      } else if (cargo === "crates") {
        for (let lx = hx + 1; lx + S(6) <= hx + hw - 1; lx += S(6) + 1) {
          const ht = S(4) + Math.floor(hash(seed, k, lx) * S(4));
          F.rect(lx - 1, cy - ht, S(6) + 2, ht + 1, "K");
          F.rect(lx, cy - ht + 1, S(6), ht, "D");
          F.rect(lx, cy - ht + 1, S(6), 1, "y");
          F.rect(lx, cy - 1, S(6), 1, "d");
        }
      } else if (cargo === "cars") {
        const cw = Math.max(4, Math.round(3.49 * ppm));
        const ch = Math.max(2, Math.round(1.4 * ppm));
        let ci = k * 20;
        for (let lx = hx + 1; lx + cw <= hx + hw - 1; lx += cw + 1) carIcon(F, lx, cy + 1, cw, ch, carBody(ci++));
      }
      // Derrick post with a boom between hatches.
      if (k < nH - 1) {
        const px = hx + hw + S(5);
        F.rect(px, deckY - S(26), Math.max(1, S(2)), S(26), "m");
        F.rect(px, deckY - S(26), 1, S(26), "w");
        F.line(px, deckY - S(10), px + S(16), deckY - S(22), "m");
        F.line(px, deckY - S(25), px + S(16), deckY - S(22), "K");
      }
    }
  }

  // Funnel (plain: no marks), radar that turns (4 fps), masthead light.
  const fw = Math.max(3, S(8));
  F.rect(funnelX - 1, funnelTop - 1, fw + 2, S(14) + 1, "K");
  F.rect(funnelX, funnelTop, fw, S(14), funnel);
  F.rect(funnelX, funnelTop, 1, S(14), "W");
  F.rect(funnelX, funnelTop, fw, Math.max(1, S(2)), "K");
  F.rect(funnelX, funnelTop + S(5), fw, Math.max(1, S(2)), "W");
  if (mastTop) {
    const rad = [3, 2, 1, 2][cycle(t, 4, 4, seed)];
    F.rect(mastTop[0] - (rad >> 1), mastTop[1] + 1, rad, 1, "w");
    if (lights) {
      const mx = F.X(mastTop[0]);
      g.ditherEllipse(mx + 0.5, wl + heave + mastTop[1] - 1.5, 2.6, 2.6, "l");
      g.px(mx, wl + heave + mastTop[1] - 2, "W");
      g.px(F.X(L - 2), wl + heave - fb - S(4), "Y");
    }
  }

  // Waterline: lapping foam fixed to the water.
  for (let lx = 1; lx < L - bowRake; lx++) {
    const hv = hash(seed, lx >> 1, step(t, 8), 41);
    if (hv < 0.4) W0.px(lx, 1, hv < 0.15 ? "W" : "h");
  }

  // Bow wave: a white wedge pressed against the stem and sloping aft along
  // the hull (its height breathes on a 10 fps step), a cushion of foam
  // ahead of the stem, and spray thrown forward on arcs (every frame).
  if (bowWave && speed > 0) {
    const bf = L - bowRake;
    const climb = S(4) + cycle(t, 3, 10, seed) + Math.max(0, -heave);
    const run = S(28);
    const s10 = step(t, 10);
    for (let d = 0; d < run; d++) {
      const hgt = Math.round(climb * (1 - d / run));
      for (let r = -hgt; r <= 1; r++) {
        if (d > S(8) && hash(seed, d, r, s10) < (d / run) * 0.7) continue;
        W0.px(bf - d, r, r === -hgt ? "h" : "W");
      }
    }
    for (let i = 0; i <= climb; i++) {
      const sx = bf + Math.round((i * bowRake) / (fb + S(3)));
      const wdt = Math.max(1, climb - i);
      W0.rect(sx, -i, wdt, 1, "W");
      W0.px(sx + wdt, -i, "h");
    }
    for (let d = 1; d < S(7) + 2; d++) W0.px(bf + d, 1, hash(seed, d, s10) < 0.7 ? "W" : "h");
    const n = 10 + S(6);
    for (let i = 0; i < n; i++) {
      const a = pmod(t * 1.5 + hash(seed, i, 51), 1);
      const reach = (4 + hash(seed, i, 52) * 10) * f + 2;
      const lift = (3 + hash(seed, i, 53) * 6) * f + 1;
      const lx = bf + S(3) + Math.round(a * reach);
      const ly = -Math.round(Math.sin(a * Math.PI) * lift) - 1;
      W0.px(lx, ly, a < 0.6 ? "W" : "h");
    }
  }

  if (smoke) plume(g, F.X(funnelX + (fw >> 1)) + 0.5, wl + heave + funnelTop - 2, { t, seed: seed + 7, height: 26 * f + 6, drift: -facing * (speed > 0 ? 46 : 14) * f, size: Math.max(0.6, f), ...(lights ? { key: "m", shade: "c", light: "w" } : {}) });

  if (lights) {
    // Light streaks on the water under the lit decks.
    for (let i = 0; i < 6; i++) {
      const lx = Math.round(L * (0.12 + i * 0.13));
      if (hash(seed, i, step(t, 5)) < 0.3) continue;
      W0.rect(lx, 3 + (i % 2) * 2, 2 + (i % 3), 1, "y");
    }
  }

  if (deck) {
    const xa = F.X(0);
    const xb = F.X(L - 1);
    deck(g, { x0: Math.min(xa, xb), x1: Math.max(xa, xb), y: wl + heave + deckY, facing, t, ppm });
  }
}

// ---------------------------------------------------------------------------
// Port pieces: cranes, bollards, parked cars, the quay

/** A side-on street-scale car on the quay: the film's hatchback (vehicles.js). */
function sideCar(g, x, y, o) {
  return vehicles.hatchback(g, x, y, { view: "side", scale: 11, ...o });
}

/**
 * Mooring bollard standing at (x, y) (bottom-centre), street scale 6x6.
 * `rope: [x1, y1]` runs a sagging mooring line from its head to that point.
 */
export function bollard(g, x, y, { rope = null, key = "a", rim = "m", line = "D" } = {}) {
  x = Math.round(x);
  y = Math.round(y);
  if (rope) {
    const [x1, y1] = rope;
    const n = Math.max(4, Math.ceil(Math.abs(x1 - x) / 2));
    let prev = [x, y - 5];
    for (let i = 1; i <= n; i++) {
      const q = i / n;
      const p = [x + (x1 - x) * q, y - 5 + (y1 - y + 5) * q + Math.sin(q * Math.PI) * Math.min(10, Math.abs(x1 - x) * 0.08)];
      g.line(prev[0], prev[1], p[0], p[1], line);
      prev = p;
    }
  }
  g.rect(x - 2, y - 4, 5, 4, "K");
  g.rect(x - 3, y - 6, 7, 3, "K");
  g.rect(x - 1, y - 4, 3, 4, key);
  g.rect(x - 2, y - 5, 5, 1, key);
  g.rect(x - 2, y - 5, 2, 1, rim);
  g.px(x - 1, y - 3, rim);
}

/**
 * Port crane standing on its rail at (x, y), street scale (about 120 px
 * tall). kind "portal": a level-luffing jib crane on a gantry, the jib
 * nodding slowly, its hook cable swinging. kind "container": an A-frame
 * gantry with a horizontal boom; the trolley glides out and back and the
 * spreader rises and lowers. Painted in `paint` with `light`/`shade` ramp
 * keys; boom toward `facing`. `phase` (s) staggers several cranes.
 */
export function crane(
  g,
  x,
  y,
  { kind = "portal", facing = 1, t = 0, phase = 0, height = 120, paint = null, light = null, shade = null, load = "none" } = {},
) {
  x = Math.round(x);
  y = Math.round(y);
  const s = height / 120;
  const S = (n) => Math.round(n * s);
  const fx = (dx) => x + dx * facing;
  const tt = t + phase;
  const legs = (pts, k) => g.poly(pts, k);
  if (kind === "container") {
    const P = paint || "p";
    const Lt = light || "h";
    const D = shade || "q";
    const top = y - S(78);
    // Legs and bracing (seaside and landside), ink-outlined columns.
    for (const dx of [-22, 18]) {
      g.rect(x + S(dx) - 1, top, 6, y - top, "K");
      g.rect(x + S(dx), top, 4, y - top, P);
      g.rect(x + S(dx), top, 1, y - top, Lt);
      g.rect(x + S(dx) + 3, top, 1, y - top, D);
      g.rect(x + S(dx) - 2, y - 3, 8, 3, "K");
      g.px(x + S(dx), y - 2, "m");
      g.px(x + S(dx) + 3, y - 2, "m");
    }
    g.rect(x + S(-22), y - S(44), S(44), 3, "K");
    g.rect(x + S(-22), y - S(43), S(44), 1, D);
    g.line(x + S(-18), y - S(42), x + S(18), top + 4, D);
    g.line(x + S(-18), top + 4, x + S(18), y - S(42), D);
    // Boom: back-reach and out-reach, with stays from the apex.
    const b0 = fx(S(-46));
    const b1 = fx(S(96));
    const bx = Math.min(b0, b1);
    const bw = Math.abs(b1 - b0);
    g.rect(bx - 1, top - 5, bw + 2, 6, "K");
    g.rect(bx, top - 4, bw, 4, P);
    g.rect(bx, top - 4, bw, 1, Lt);
    for (let k = 0; k < bw; k += 5) g.px(bx + k, top - 2, D);
    const apex = [x, y - S(118)];
    legs([[x - 3, top - 5], [x + 3, top - 5], [apex[0] + 1, apex[1]], [apex[0] - 1, apex[1]]], "K");
    g.line(apex[0], apex[1], fx(S(96)), top - 4, "K");
    g.line(apex[0], apex[1], fx(S(60)), top - 4, "K");
    g.line(apex[0], apex[1], fx(S(-46)), top - 4, "K");
    // Machinery house on the back-reach.
    g.rect(fx(S(-40)) - (facing > 0 ? 0 : S(16)), top - S(12), S(16), S(8), "K");
    g.rect(fx(S(-40)) - (facing > 0 ? 0 : S(16)) + 1, top - S(11), S(16) - 2, S(6), "w");
    // Trolley: out over the water and back, eased (period 14 s).
    const u = (1 - Math.cos((tt * TAU) / 14)) / 2;
    const tx = fx(Math.round(S(-10) + u * S(96)));
    g.rect(tx - 4, top, 9, 4, "K");
    g.rect(tx - 3, top + 1, 7, 2, "m");
    g.rect(tx - 2, top + 4, 5, 4, "K");
    g.px(tx - 1, top + 5, "h");
    // Spreader hoists and lowers twice per trip.
    const drop = S(22) + Math.round((1 - Math.cos((tt * TAU) / 7)) * S(14));
    g.rect(tx, top + 8, 1, drop, "K");
    g.rect(tx - 6, top + 8 + drop, 13, 2, "K");
    g.rect(tx - 5, top + 8 + drop, 11, 1, "Y");
    return;
  }
  // Portal crane.
  const P = paint || "y";
  const Lt = light || "l";
  const D = shade || "d";
  const py = y - S(36);
  // Gantry legs (trapezoid portal) on rail bogies.
  for (const sgn of [-1, 1]) {
    const foot = x + sgn * S(15);
    const head = x + sgn * S(8);
    legs([[foot - 2, y - 3], [foot + 2, y - 3], [head + 2, py], [head - 2, py]], "K");
    legs([[foot - 1, y - 3], [foot + 1, y - 3], [head + 1, py], [head - 1, py]], P);
    g.line(foot - 1, y - 4, head - 1, py + 1, Lt);
    g.rect(foot - 4, y - 3, 9, 3, "K");
    g.px(foot - 2, y - 2, "m");
    g.px(foot + 2, y - 2, "m");
  }
  g.line(x - S(12), y - S(12), x + S(12), y - S(12), "K");
  g.rect(x - S(11), py - 3, S(22), 4, "K");
  g.rect(x - S(10), py - 2, S(20), 2, P);
  g.rect(x - S(10), py - 2, S(20), 1, Lt);
  // Slewing house with a cab window, counterweight behind.
  const hx = x - S(9);
  const hy = py - S(14);
  g.rect(hx - 1, hy - 1, S(22) + 2, S(12) + 1, "K");
  g.rect(hx, hy, S(22), S(11), P);
  g.rect(hx, hy, S(22), 1, Lt);
  g.rect(hx, hy, 1, S(11), Lt);
  g.rect(hx, hy + S(11) - 2, S(22), 2, D);
  const cabX = facing > 0 ? hx + S(22) - S(7) : hx + 1;
  g.rect(cabX, hy + 2, S(6), S(4), "K");
  g.rect(cabX + 1, hy + 3, S(4), 1, "h");
  const cw = facing > 0 ? hx - S(5) : hx + S(22);
  g.rect(cw - 1, hy + S(3) - 1, S(5) + 2, S(7) + 2, "K");
  g.rect(cw, hy + S(3), S(5), S(7), "c");
  // A-frame and the jib, nodding slowly (luffing), lattice-drawn.
  const ax = x - S(2) * facing;
  const ay = hy - S(22);
  g.line(hx + 2, hy, ax, ay, "K");
  g.line(hx + S(20), hy, ax, ay, "K");
  const ang = ((-52 + Math.sin((tt * TAU) / 16) * 5) * Math.PI) / 180;
  const jl = S(84);
  const jx0 = x + S(4) * facing;
  const jy0 = hy + S(3);
  const tipX = jx0 + Math.cos(ang) * jl * facing;
  const tipY = jy0 + Math.sin(ang) * jl;
  const nx = -Math.sin(ang) * facing;
  const ny = Math.cos(ang);
  g.line(jx0, jy0, tipX, tipY, "K");
  g.line(jx0 + nx * 3, jy0 + ny * 3 - 1, tipX + nx, tipY + ny, "K");
  g.line(jx0 + nx * 1.5, jy0 + ny * 1.5, tipX + nx * 0.5, tipY + ny * 0.5, P);
  for (let k = 4; k < jl - 3; k += 5) {
    const q0 = k / jl;
    const q1 = (k + 2.5) / jl;
    const wa = 3 * (1 - q0) + 1;
    const wb = 3 * (1 - q1) + 1;
    g.line(jx0 + (tipX - jx0) * q0, jy0 + (tipY - jy0) * q0, jx0 + (tipX - jx0) * q1 + nx * wb, jy0 + (tipY - jy0) * q1 + ny * wb - 0, "K");
    void wa;
  }
  g.line(ax, ay, jx0 + (tipX - jx0) * 0.62, jy0 + (tipY - jy0) * 0.62, "K");
  g.rect(Math.round(tipX) - 1, Math.round(tipY) - 1, 3, 3, "K");
  g.px(Math.round(tipX), Math.round(tipY), Lt);
  // Hook cable: a pendulum sway (every frame) and a slow hoist.
  const len = S(44) + Math.round(Math.sin((tt * TAU) / 11) * S(12));
  const sway = Math.sin(tt * 1.4) * 2.2;
  const hookX = Math.round(tipX + sway);
  const hookY = Math.round(tipY) + len;
  g.line(Math.round(tipX), Math.round(tipY) + 1, hookX, hookY, "K");
  g.rect(hookX - 1, hookY, 3, 2, "K");
  g.px(hookX, hookY + 2, "K");
  g.px(hookX + 1, hookY + 3, "K");
  if (load === "crate") {
    g.line(hookX, hookY + 3, hookX - 5, hookY + 7, "K");
    g.line(hookX, hookY + 3, hookX + 5, hookY + 7, "K");
    g.rect(hookX - 7, hookY + 7, 15, 10, "K");
    g.rect(hookX - 6, hookY + 8, 13, 8, "D");
    g.rect(hookX - 6, hookY + 8, 13, 1, "y");
    g.rect(hookX - 6, hookY + 11, 13, 1, "d");
  }
}

/**
 * A quay seen from the land side, street scale (11 px/m). (x, y) is the left
 * end of the berth edge (the quay's back edge against the water); the apron
 * runs down from it toward the viewer. Cranes stand on the rail behind a
 * service lane; `rows` rows of parked side-on cars (38x15) fill the front.
 * `carBody(i)` gives each car's body key (or { body, shade, light });
 * `empty` 0-1 removes that share of cars in a seeded order. `queue` cars
 * roll down `ramp` ({ x, h = 10, len = 56, dir = 1 }: the ramp's top at x on
 * the ship side, descending toward dir) out of a stern door and drive off
 * along the lane, wheels turning by travel. `lamps` flood masts glow.
 * `car(g, x, y, opts)` overrides the car drawer (default vehicles.hatchback).
 */
export function dock(
  g,
  x,
  y,
  {
    w = 480,
    cranes = 2,
    craneKind = "portal",
    rows: nRows = 4,
    carBody = () => "H",
    empty = 0,
    t = 0,
    seed = 9,
    bollards = true,
    lamps = 0,
    queue = 0,
    queueSpeed = 30,
    ramp = null,
    car = null,
    apron = "m",
    joint = "c",
    paint = "w",
    edge = "y",
  } = {},
) {
  x = Math.round(x);
  y = Math.round(y);
  const drawCar = car || sideCar;
  const laneY = y + 22;
  const row0 = y + 40;
  const pitch = 13;
  const depth = row0 - y + (nRows - 1) * pitch + 6;
  const bodyOf = (i) => {
    const b = carBody(i);
    return typeof b === "string" ? { body: b } : b || { body: "H" };
  };

  // Apron: concrete with joints, a cap stone and a safety line at the berth.
  g.rect(x, y, w, depth, apron);
  g.rect(x, y, w, 1, "W");
  g.rect(x, y + 1, w, 2, "w");
  g.rect(x, y + 3, w, 1, joint);
  for (let k = 0; k < w; k += 3) g.rect(x + k, y + 5, 2, 1, edge);
  g.rect(x, y + 9, w, 1, joint); // crane rail
  g.rect(x, y + 10, w, 1, "a");
  for (let jx = x + 30 - (pmod(x, 30)); jx < x + w; jx += 30) g.rect(jx, y + 12, 1, depth - 12, joint);
  g.rect(x, laneY + 6, w, 1, joint);
  for (let k = 0; k < w; k += 18) g.rect(x + k, laneY + 9, 10, 1, paint);
  // Parking bays: painted lines between slots.
  const slotW = 44;
  for (let r = 0; r < nRows; r++) {
    const gy = row0 + r * pitch;
    const offs = (r % 2) * 10;
    for (let sx = x + 4 + offs; sx < x + w; sx += slotW) g.rect(sx, gy - 2, 1, 3, paint);
  }

  // Lamps (flood masts) light pools first, under everything on the apron.
  const lampXs = [];
  for (let i = 0; i < lamps; i++) lampXs.push(x + Math.round(((i + 0.5) * w) / Math.max(1, lamps)));
  for (const lx of lampXs) {
    g.ditherEllipse(lx, laneY + 12, 40, 9, "y");
    g.ditherEllipse(lx, laneY + 12, 24, 5, "l");
  }

  if (bollards) for (let bx = x + 14; bx < x + w; bx += 46) bollard(g, bx, y + 2);

  // Cranes on the rail, evenly spaced, alternating boom direction.
  for (let i = 0; i < cranes; i++) {
    const cx = x + Math.round(((i + 0.5) * w) / cranes);
    crane(g, cx, y + 10, { kind: craneKind, facing: i % 2 ? -1 : 1, t, phase: hash(seed, i) * 10 });
  }

  // Ramp and the queue rolling off the ship.
  if (ramp && queue > 0) {
    const { x: rx, h: rh = 10, len = 56, dir = 1 } = ramp;
    const top = y - rh;
    const foot = rx + dir * len;
    // Stern door (dark opening) and the ramp slab.
    const dx0 = dir > 0 ? rx - 26 : rx;
    g.rect(dx0 - 1, top - 15, 28, 16, "K");
    g.rect(dx0, top - 14, 26, 14, "a");
    g.rect(dx0, top - 14, 26, 2, "K");
    g.rect(dx0 + 2, top - 3, 22, 3, "c");
    g.poly([[rx, top - 1], [rx, top + 5], [foot, laneY + 5], [foot, laneY - 1]], "K");
    g.poly([[rx, top], [rx, top + 4], [foot, laneY + 4], [foot, laneY]], "m");
    g.poly([[rx, top + 3], [rx, top + 4], [foot, laneY + 4], [foot, laneY + 3]], "c");
    g.line(rx, top, foot, laneY, "w");
    for (let k = 6; k < len; k += 6) g.px(rx + dir * k, Math.round(top + ((laneY - top) * k) / len) + 2, "c");
    const runEnd = dir > 0 ? x + w + 30 : x - 30;
    const pathLen = len + Math.abs(runEnd - foot);
    const gap = 46;
    const period = Math.max(pathLen + 40, queue * gap);
    const clip = dir > 0 ? g.clip(rx, -9999, 99999, 19999) : g.clip(-99999, -9999, rx + 99999, 19999);
    for (let i = 0; i < queue; i++) {
      const s = pmod(t * queueSpeed - i * gap, period) - 20;
      if (s > pathLen + 20) continue;
      let cx;
      let cy;
      if (s < len) {
        cx = rx + dir * s;
        cy = top + ((laneY - top) * Math.max(0, s)) / len;
      } else {
        cx = foot + dir * (s - len);
        cy = laneY;
      }
      drawCar(clip, Math.round(cx), Math.round(cy), { ...bodyOf(1000 + i), facing: dir, travel: s, t, seed: seed + i });
    }
  }

  // Parked rows, back to front.
  let i = 0;
  for (let r = 0; r < nRows; r++) {
    const gy = row0 + r * pitch;
    const offs = (r % 2) * 10;
    for (let sx = x + 4 + offs; sx + slotW <= x + w + slotW / 2; sx += slotW, i++) {
      if (hash(seed, r, sx - x, 77) < empty) continue;
      drawCar(g, sx + slotW / 2, gy, { ...bodyOf(i), facing: 1, travel: 0, t, seed: seed + i });
    }
  }

  // Flood masts last (in front of the rows behind them).
  for (const lx of lampXs) {
    const top = y - 70;
    g.rect(lx - 1, top, 3, laneY + 8 - top, "K");
    g.rect(lx, top, 1, laneY + 8 - top, "m");
    g.rect(lx - 6, top - 3, 13, 4, "K");
    for (const k of [-4, 0, 4]) g.rect(lx + k - 1, top - 2, 3, 2, "Y");
    g.ditherEllipse(lx, top, 11, 6, "l");
    g.rect(lx - 3, laneY + 6, 7, 2, "K");
  }
}

// ---------------------------------------------------------------------------
// Harbour backdrop

/** Bare limestone ridges at the horizon with a white town and a lighthouse. */
function mountainBackdrop(g, { t, seed, horizon, x0, width, town, lighthouse }) {
  const far = (x) => horizon - 34 - Math.round((noise1(seed, x / 46) * 0.5 + 0.5) * 52 + noise1(seed + 1, x / 13) * 6);
  const nearH = (x) => horizon - 8 - Math.round((noise1(seed + 2, x / 34) * 0.5 + 0.5) * 30 + noise1(seed + 3, x / 9) * 3);
  // Far range: haze violet `u`, faces turned to the light in `v`.
  for (let x = x0; x < x0 + width; x++) {
    const top = far(x);
    g.rect(x, top, 1, horizon - top, "u");
    const rising = far(x + 2) > top; // ground falls to the right: face lit from the left
    const lit = rising ? 2 + Math.round((noise1(seed + 5, x / 7) * 0.5 + 0.5) * 9) : 1;
    g.rect(x, top, 1, lit, "v");
    // Bare-rock strata: broken lit streaks.
    if (rising && hash(seed, x, 3) < 0.35) g.rect(x, top + lit + 2 + Math.floor(hash(seed, x, 4) * 10), 1, 2, "v");
  }
  // Haze: a sparse band drifting slowly at the mountains' foot.
  for (let yy = horizon - 30; yy < horizon; yy++) {
    const p = ((yy - (horizon - 30)) / 30) * 0.5;
    for (let x = x0; x < x0 + width; x++) {
      if ((x + yy) % 2) continue;
      if (hash(seed, Math.floor(x - t * 3) >> 2, yy, 9) < p) g.px(x, yy, "n");
    }
  }
  // Near coastal hills: scrub green with rock, lit tops.
  for (let x = x0; x < x0 + width; x++) {
    const top = nearH(x);
    g.rect(x, top, 1, horizon - top, "F");
    g.rect(x, top, 1, 1, "f");
    if (nearH(x + 2) > top) g.rect(x, top + 1, 1, 2, "f");
    if (hash(seed, x >> 1, 6) < 0.22) g.px(x, top + 3 + Math.floor(hash(seed, x >> 1, 7) * (horizon - top - 3)), "f");
  }
  // White town along the shore: tiny houses with clay roofs, windows glinting.
  if (town) {
    for (let k = 0; k < 26; k++) {
      const hx = x0 + Math.floor(hash(seed, k, 21) * width);
      const hy = horizon - 2 - Math.floor(hash(seed, k, 22) * 10);
      const hw = 4 + Math.floor(hash(seed, k, 23) * 4);
      g.rect(hx, hy - 3, hw, 4, "W");
      g.rect(hx + hw - 1, hy - 3, 1, 4, "w");
      g.rect(hx, hy - 4, hw, 1, "T");
      g.rect(hx + 1, hy - 5, hw - 2, 1, "Q");
      const gl = hash(seed, k, step(t, 2)) < 0.12;
      g.px(hx + 1, hy - 2, gl ? "l" : "c");
    }
  }
  // Breakwater with a lighthouse that flashes every 4 s.
  if (lighthouse) {
    const lx = x0 + Math.round(width * 0.78);
    g.rect(lx - 50, horizon - 2, 54, 2, "w");
    g.rect(lx - 50, horizon - 1, 54, 1, "m");
    g.rect(lx - 1, horizon - 13, 4, 11, "K");
    g.rect(lx, horizon - 12, 2, 10, "W");
    g.rect(lx, horizon - 9, 2, 2, "T");
    g.rect(lx - 1, horizon - 15, 4, 2, "K");
    if (pmod(t, 4) < 0.4) {
      g.px(lx, horizon - 14, "Y");
      g.px(lx + 1, horizon - 14, "Y");
      g.ditherEllipse(lx + 1, horizon - 14, 5, 3, "l");
    } else g.rect(lx, horizon - 14, 2, 1, "y");
  }
}

/** Low brick-and-glass port skyline: warehouses, offices, a few glass towers whose windows catch a sweeping glint. */
function skylineBackdrop(g, { t, seed, horizon, x0, width }) {
  let x = x0;
  let k = 0;
  while (x < x0 + width) {
    const kind = hash(seed, k, 1);
    const bw = 14 + Math.floor(hash(seed, k, 2) * 26);
    const tall = kind < 0.25;
    const bh = tall ? 60 + Math.floor(hash(seed, k, 3) * 40) : 16 + Math.floor(hash(seed, k, 3) * 34);
    const top = horizon - bh;
    if (tall) {
      // Glass tower: banded glazing, a glint band sweeping across (every frame).
      g.rect(x, top, bw, bh, "u");
      g.rect(x, top, 1, bh, "v");
      g.rect(x, top, bw, 1, "v");
      for (let yy = top + 3; yy < horizon - 2; yy += 3) g.rect(x + 2, yy, bw - 4, 1, "q");
      const sweep = pmod(t * 9 + hash(seed, k, 4) * 200, 200);
      for (let yy = top + 3; yy < horizon - 2; yy += 3) {
        for (let xx = x + 2; xx < x + bw - 2; xx++) {
          const d = xx - x + (yy - top) * 0.5 - sweep;
          if (d >= 0 && d < 3) g.px(xx, yy, d < 1 ? "W" : "h");
        }
      }
      if (hash(seed, k, 5) < 0.6) g.rect(x + (bw >> 1), top - 8, 1, 8, "u");
    } else if (kind < 0.62) {
      // Brick block: clay with a darker window grid.
      g.rect(x, top, bw, bh, "Q");
      g.rect(x, top, 1, bh, "T");
      g.rect(x, top, bw, 1, "T");
      for (let yy = top + 3; yy < horizon - 3; yy += 4)
        for (let xx = x + 2; xx < x + bw - 2; xx += 3) {
          const per = 6 + hash(seed, xx, yy) * 10;
          const on = hash(seed, xx, yy, Math.floor((t + hash(seed, yy, xx) * per) / per)) < 0.08;
          g.px(xx, yy, on ? "l" : "a");
        }
      if (hash(seed, k, 6) < 0.35) {
        // Rooftop water tank.
        const tx = x + 3 + Math.floor(hash(seed, k, 7) * (bw - 9));
        g.rect(tx, top - 6, 5, 4, "d");
        g.rect(tx, top - 6, 5, 1, "D");
        g.rect(tx + 1, top - 2, 1, 2, "d");
        g.rect(tx + 3, top - 2, 1, 2, "d");
      }
    } else {
      // Concrete office / warehouse in haze.
      g.rect(x, top, bw, bh, "v");
      g.rect(x + bw - 2, top, 2, bh, "u");
      g.rect(x, top, bw, 1, "h");
      for (let yy = top + 3; yy < horizon - 2; yy += 4) g.rect(x + 2, yy, bw - 5, 1, "u");
    }
    x += bw + (hash(seed, k, 8) < 0.3 ? 2 : 0);
    k++;
  }
  // Haze at the foot.
  for (let i = 0; i < 6; i++) g.opacity((i + 1) / 14).rect(x0, horizon - 6 + i, width, 1, "n");
}

/**
 * Harbour backdrop standing on `horizon`, for the far layer (depth ~0.3).
 * backdrop "mountains": bare limestone ridges in violet haze, green coastal
 * hills, a white town with clay roofs, a breakwater lighthouse, drifting
 * haze. backdrop "skyline": a low brick-and-glass port city whose glass
 * catches a sweeping glint. Gulls wheel above. Draw the sky first and
 * `water(...)` from the horizon down after it.
 */
export function harbour(
  g,
  { backdrop = "mountains", t = 0, seed = 13, horizon = 160, x0 = -20, width = g.width + 40, gulls: nGulls = 3, town = true, lighthouse = true } = {},
) {
  if (backdrop === "skyline") skylineBackdrop(g, { t, seed, horizon, x0, width });
  else mountainBackdrop(g, { t, seed, horizon, x0, width, town, lighthouse });
  if (nGulls > 0) gulls(g, { t, seed: seed + 1, count: nGulls, area: [x0, Math.max(0, horizon - 120), width, 70] });
}

// ---------------------------------------------------------------------------
// meta: catalogue for the kit gallery (toolkits/pixel-space/tools/kitsheet.mjs); `demo` is
// one small cell showing the asset with its default params at time t.

/** Demo sky: three bands with Bayer seams (sky.day lives in sky.js). */
function demoSky(g, w, horizon) {
  g.rect(0, 0, w, horizon, "N");
  const b = Math.round(horizon * 0.35);
  for (let i = 0; i < 8; i++) g.opacity((i + 1) / 9).rect(0, b + i, w, 1, "B");
  g.rect(0, b + 8, w, horizon - b - 8, "B");
  const c = Math.round(horizon * 0.7);
  for (let i = 0; i < 8; i++) g.opacity((i + 1) / 9).rect(0, c + i, w, 1, "n");
  g.rect(0, c + 8, w, horizon - c - 8, "n");
}

export const meta = [
  {
    name: "sea.water",
    tags: ["sea", "water", "harbour", "map", "atmosphere"],
    params: { t: "s", seed: "int", key: "key", deep: "key", glint: "key", swell: "px", speed: "px/s", horizon: "bool", perspective: "bool", glare: "x | null", density: "n" },
    demo: { w: 240, h: 90, draw: (g, t) => water(g, 0, 0, 240, 90, { t, glare: 170 }) },
  },
  {
    name: "sea.ship",
    tags: ["sea", "ship", "vehicle", "cargo"],
    params: { kind: "carCarrier|cargo", facing: "1|-1", length: "px", hull: "key", superstructure: "key", cargo: "cars|sacks|crates|none", t: "s", pitch: "px", speed: "px/s", lights: "bool", deck: "fn" },
    demo: {
      w: 280,
      h: 90,
      draw: (g, t) => {
        demoSky(g, 280, 56);
        water(g, 0, 56, 280, 34, { t });
        ship(g, 150, 76, { t });
      },
    },
  },
  {
    name: "sea.crane",
    tags: ["sea", "port", "crane", "industry"],
    params: { kind: "portal|container", facing: "1|-1", t: "s", phase: "s", height: "px", paint: "key", load: "none|crate" },
    demo: {
      w: 280,
      h: 130,
      draw: (g, t) => {
        demoSky(g, 280, 130);
        crane(g, 60, 126, { t, load: "crate" });
        crane(g, 190, 126, { kind: "container", t, facing: -1 });
      },
    },
  },
  {
    name: "sea.dock",
    tags: ["sea", "port", "quay", "cars"],
    params: { w: "px", cranes: "n", craneKind: "portal|container", rows: "n", carBody: "(i) => key", empty: "0-1", queue: "n", ramp: "{ x, h, len, dir }", lamps: "n", t: "s" },
    demo: {
      w: 300,
      h: 200,
      draw: (g, t) => {
        demoSky(g, 300, 100);
        water(g, 0, 60, 300, 60, { t, horizon: false });
        ship(g, 150, 108, { t, length: 200, speed: 0, facing: -1 });
        dock(g, 0, 112, { w: 300, rows: 3, cranes: 2, t, queue: 3, ramp: { x: 222, dir: -1 }, empty: 0.15 });
      },
    },
  },
  {
    name: "sea.harbour",
    tags: ["sea", "harbour", "backdrop", "parallax"],
    params: { backdrop: "mountains|skyline", t: "s", seed: "int", horizon: "y", gulls: "n" },
    demo: {
      w: 300,
      h: 130,
      draw: (g, t) => {
        demoSky(g, 300, 100);
        harbour(g, { t, horizon: 100, x0: 0, width: 150 });
        harbour(g.clip(150, 0, 150, 130), { backdrop: "skyline", t, horizon: 100, x0: 150, width: 150, gulls: 0 });
        water(g, 0, 100, 300, 30, { t });
      },
    },
  },
  {
    name: "sea.gulls",
    tags: ["sea", "birds", "life"],
    params: { t: "s", seed: "int", count: "n", area: "[x, y, w, h]", size: "far|near" },
    demo: {
      w: 160,
      h: 70,
      draw: (g, t) => {
        demoSky(g, 160, 70);
        gulls(g, { t, count: 6, area: [0, 0, 160, 40] });
        gulls(g, { t, count: 1, area: [0, 36, 160, 30], size: "near", seed: 8 });
      },
    },
  },
  {
    name: "sea.gull",
    tags: ["sea", "birds", "sprite"],
    params: { pose: "up|level|down|glide", size: "far|near", facing: "1|-1" },
    demo: {
      w: 110,
      h: 34,
      draw: (g) => {
        g.rect(0, 0, 110, 34, "B");
        ["up", "level", "down", "glide"].forEach((pose, i) => (gull(g, 14 + i * 27, 12, { pose, size: "near" }), gull(g, 14 + i * 27, 28, { pose })));
      },
    },
  },
  {
    name: "sea.plume",
    tags: ["sea", "smoke", "fx", "ship", "industry"],
    params: { t: "s", seed: "int", puffs: "n", period: "s", height: "px", drift: "px", size: "x", key: "key" },
    demo: { w: 70, h: 50, draw: (g, t) => (g.rect(0, 0, 70, 50, "B"), g.rect(50, 40, 5, 10, "T"), plume(g, 52.5, 39, { t })) },
  },
  {
    name: "sea.bollard",
    tags: ["sea", "port", "prop"],
    params: { rope: "[x1, y1]", key: "key" },
    demo: { w: 60, h: 30, draw: (g) => (g.rect(0, 0, 60, 30, "m"), bollard(g, 10, 26, { rope: [58, 2] })) },
  },
];

meta.push({
  name: "sea.ship ferry",
  tags: ["sea", "ship", "ferry", "adriatic", "summer"],
  params: { kind: "ferry", range: "far | berth | quay", scale: "px/m", band: "key", hull: "key (W)", facing: "1 | -1", speed: "px/s", lights: "bool", t: "s", seed: "int" },
  demo: {
    w: 220,
    h: 70,
    draw: (g, t) => {
      g.rect(0, 0, 220, 70, "B");
      g.rect(0, 0, 220, 20, "N");
      water(g, 0, 44, 220, 26, { t });
      ship(g, 110, 58, { kind: "ferry", range: "far", t, speed: 16 });
    },
  },
});

// ---------------------------------------------------------------------------
// The toy harbour (added 2026-11; general): a theatre wave machine of cut-out
// wave flats on rails, painted toy boats that each carry one lamp, and a
// model beach of boats whose tide is a parameter.
//
// Beach coordinate p (0-1), shared by waveFlats and boatBeach: 0 is just
// below the horizon (far out), 1 the front edge of the bay (nearest the
// viewer). The tide `level` is a p: water covers every p below it, so a
// rising tide moves the waterline toward the viewer, and a boat parked at
// p > level sits on the sand. Moonlight comes from the upper left.

/** Screen y of beach coordinate p in a bay whose horizon is y and depth h. */
export function beachY(y, h, p) {
  return Math.round(y + h * (0.1 + 0.9 * Math.max(0, Math.min(1.05, p))));
}

// One wave of a cut-out flat, u in [0, 1): a long rise to a crest at 0.62,
// then a steep face. Returns 0-1.
function flatProfile(u) {
  if (u < 0.62) {
    const v = u / 0.62;
    return v * v * (3 - 2 * v);
  }
  const v = (u - 0.62) / 0.38;
  return (1 - v) * (1 - v);
}

/**
 * Theatre wave flats: `layers` cut-out boards with curling wave tops,
 * standing across the bay between the horizon `y` and the waterline set by
 * `level` (a beach coordinate, see beachY), in the rectangle x..x+w,
 * y..y+h. Each flat rocks sideways on its rail (a wave machine, not a
 * scroll), the nearer ones with longer waves and a wider swing; painted
 * curls catch the moon. The front flat's foot meets the sand in a foam lip
 * that swashes 1 px, over a wet band.
 *   amp: wave height of the front flat (px); speed: swing scale.
 *   glare: x of a moon glitter path (null for none), twinkling on 6 fps.
 *   reflections: [{ x, y, key, len }] streaked lamp reflections (y defaults
 *   to the horizon; len 3-5 px).
 *   view "top": the tide line seen from above (water at the top, sand
 *   below, the flats as thin boards on rails, a scalloped foam edge).
 *   rails: nickel rail ends with stage wheels at the flats' feet (side view).
 * Keys: key / deep water, crest highlight, foam, ink, sand (top view), wet.
 * Returns { waterline, flats: [crest y, ...] }.
 */
export function waveFlats(g, {
  x = 0, y = 0, w = g.width, h = g.height - y, level = 0.5, layers = 3, amp = 5, t = 0, seed = 1, speed = 1,
  key = "S", deep = "s", crest = "h", foam = "W", ink = "K", far = "n", sand = "T", wet = "Q", rail = "m",
  glare = null, glareKey = "l", reflections = [], view = "side", rails = true, horizon = true,
} = {}) {
  x = Math.round(x);
  y = Math.round(y);
  w = Math.round(w);
  if (view === "top") return topTide(g, { x, y, w, h, level, layers, t, seed, speed, key, deep, crest, foam, sand, wet, rail, glare, glareKey });
  const yW = beachY(y, h, level);
  const c = g.clip(x, y, w, Math.max(0, yW - y + 8));
  // Open water behind the flats: lighter at the horizon, deeper in front.
  c.rect(x, y, w, yW - y, key);
  const span = yW - y;
  if (span > 10) {
    const s0 = y + Math.round(span * 0.45);
    for (let i = 0; i < 6; i++) c.opacity((i + 1) / 7).rect(x, s0 + i, w, 1, deep);
    c.rect(x, s0 + 6, w, yW - s0 - 6, deep);
  }
  if (horizon) {
    c.rect(x, y, w, 1, crest);
    c.opacity(0.5).rect(x, y + 1, w, 1, crest);
  }
  const flats = [];
  const L = Math.max(1, layers);
  for (let k = 0; k < L; k++) {
    const near = L === 1 ? 1 : k / (L - 1);
    const top = y + Math.round(span * ((k + 0.55) / L));
    const bottom = k === L - 1 ? yW : y + Math.round(span * ((k + 1.55) / L));
    const A = Math.max(2, Math.round(amp * (0.5 + 0.5 * near)));
    const P = Math.round(18 + 22 * near + hash(seed, k, 1) * 4);
    const swing = P * (0.3 + 0.15 * near);
    const ph = hash(seed, k, 2) * Math.PI * 2;
    const off = Math.sin((t * speed * (2 * Math.PI)) / (3.2 + k * 0.7) + ph) * swing + hash(seed, k, 3) * P;
    const body = k === L - 1 ? key : k % 2 ? deep : key;
    const paint = k % 2 ? key : deep;
    flats.push(top);
    for (let xx = x; xx < x + w; xx++) {
      const uu = pmod(xx - off, P) / P;
      const hh = Math.round(flatProfile(uu) * A);
      const ty = top - hh;
      c.rect(xx, ty, 1, Math.max(1, bottom - ty + 1), body);
      c.px(xx, ty, ink);
      // the lit top band, then a painted stripe following the profile
      if (hh >= A - 1 || uu < 0.62) c.px(xx, ty + 1, uu > 0.3 && uu < 0.66 ? crest : body === key ? deep : key);
      if (pmod(xx - off + 3, P) / P < 0.5) c.px(xx, ty + 3, paint);
    }
    // Curls: a hooked crest of foam on each wave top, on the steep side.
    for (let i = -1; i * P < w + P; i++) {
      const cx = Math.round(x + pmod(off, P) + i * P + 0.62 * P);
      const cy = top - A;
      c.px(cx, cy - 1 < y ? cy : cy, crest);
      c.px(cx + 1, cy, foam);
      c.px(cx + 2, cy + 1, foam);
      c.px(cx + 1, cy + 2, crest);
      c.px(cx, cy + 1, deep);
      if (near > 0.5) c.px(cx + 2, cy + 2, crest);
    }
    // Rail and stage wheels under the flat's foot (seen at the far flats only,
    // where the next flat does not cover it).
    if (rails && k < L - 1) {
      c.rect(x, bottom + 1, w, 1, rail);
      for (let i = 0; i * 37 < w + 37; i++) {
        const wx = Math.round(x + pmod(off * 0.5 + i * 37, w + 37)) - 18;
        c.px(wx, bottom, ink);
        c.px(wx + 1, bottom, rail);
      }
    }
  }
  // Moon glitter path: short twinkling dashes widening toward the viewer.
  if (glare != null) {
    const tw = step(t, 6);
    for (let yy = y + 2; yy < yW - 1; yy++) {
      const u = (yy - y) / Math.max(1, span);
      const half = 3 + u * 22;
      for (let j = 0; j < 3; j++) {
        if (hash(seed, yy, j, tw) > 0.42) continue;
        const dx = Math.round((hash(seed, yy, j, 7) * 2 - 1) * half);
        const len = 1 + Math.floor(hash(seed, yy, j, 8) * (1 + u * 3));
        c.rect(Math.round(glare) + dx, yy, len, 1, hash(seed, yy, j, tw, 2) < 0.2 ? foam : glareKey);
      }
    }
  }
  for (const r of reflections) streak(c, r.x, r.y ?? y, r.key ?? "Y", r.len ?? 4, t, seed);
  // The front flat's foot on the sand: a wet band and a swashing foam lip.
  const sw = Math.round(Math.sin(t * 1.7 + hash(seed, 9) * 6));
  const lip = g.clip(x, yW - 1, w, 8);
  for (let i = 0; i < 4; i++) lip.opacity(0.6 - i * 0.14).rect(x, yW + 1 + i, w, 1, wet);
  lip.rect(x, yW, w, 1, wet);
  for (let xx = x; xx < x + w; xx++) {
    const v = hash(seed, Math.floor((xx - x + step(t, 5) * 0) / 3), 31);
    if (v < 0.55) lip.px(xx, yW + (sw > 0 && v < 0.2 ? 1 : 0), foam);
    else if (v < 0.75) lip.px(xx, yW, crest);
  }
  return { waterline: yW, flats };
}

// A lamp's streaked reflection: broken 1 px rows below (x, y), shimmering.
function streak(g, x, y, key, len, t, seed) {
  const n = step(t, 8);
  for (let i = 1; i <= len; i++) {
    if (hash(seed, Math.round(x), i, n) < 0.25 * (i / len)) continue;
    const dx = hash(seed, Math.round(x), i, n, 1) < 0.3 ? (i % 2 ? 1 : -1) : 0;
    const wdt = i < len - 1 ? 1 : 1;
    (i > len / 2 ? g.opacity(0.5) : g).rect(Math.round(x) + dx, Math.round(y) + i, wdt, 1, key);
  }
}

// The tide line from above: water at the top, scalloped foam, wet band, sand.
function topTide(g, { x, y, w, h, level, layers, t, seed, speed, key, deep, crest, foam, sand, wet, rail, glare, glareKey }) {
  const yW = beachY(y, h, level);
  const c = g.clip(x, y, w, h);
  c.rect(x, y, w, h, sand);
  // sand speckle (seeded, fixed to the sand)
  for (let i = 0; i < (w * h) / 40; i++) {
    const sx = x + Math.floor(hash(seed, i, 41) * w);
    const sy = y + Math.floor(hash(seed, i, 42) * h);
    c.px(sx, sy, hash(seed, i, 43) < 0.5 ? wet : "w");
  }
  for (let i = 0; i < 6; i++) c.opacity(0.7 - i * 0.11).rect(x, yW + 2 + i, w, 1, wet);
  c.rect(x, y, w, yW - y + 2, key);
  const span = yW - y;
  for (let i = 0; i < 5; i++) c.opacity((i + 1) / 6).rect(x, y + Math.round(span * 0.25) - i, w, 1, deep);
  c.rect(x, y, w, Math.round(span * 0.25) - 5, deep);
  // the flats from above: thin boards on rails, rocking sideways
  for (let k = 0; k < layers; k++) {
    const by = y + Math.round(span * ((k + 0.6) / layers));
    const off = Math.sin((t * speed * 2 * Math.PI) / (3.2 + k * 0.7) + hash(seed, k, 2) * 6.28) * 10;
    c.rect(x, by + 2, w, 1, rail);
    for (let xx = x; xx < x + w; xx++) {
      const u = pmod(xx - off, 30) / 30;
      c.px(xx, by, u < 0.62 ? crest : key);
      c.px(xx, by + 1, deep);
    }
  }
  // scalloped foam edge, swashing
  const sw = Math.sin(t * 1.7 + hash(seed, 9) * 6);
  for (let xx = x; xx < x + w; xx++) {
    const u = pmod(xx + Math.round(sw * 2), 14) / 14;
    const d = Math.round(Math.sin(u * Math.PI) * 2 + sw);
    c.rect(xx, yW - 1, 1, d + 2, foam);
    if (hash(seed, xx, 5) < 0.3) c.px(xx, yW - 2, crest);
  }
  if (glare != null) {
    const tw = step(t, 6);
    for (let yy = y + 1; yy < yW - 2; yy++) {
      if (hash(seed, yy, tw) > 0.5) continue;
      c.rect(Math.round(glare + (hash(seed, yy, 7) * 2 - 1) * 8), yy, 2, 1, glareKey);
    }
  }
  return { waterline: yW, flats: [] };
}

// ---- the toy boat ---------------------------------------------------------

// Role lamp shapes (room scale and closer): data 1 (O) a diamond with a lit
// top pixel, data 2 (C) a square with a 1 px ink notch, anything else a dot.
const LAMP_SHAPE = { O: "diamond", C: "square" };
const LAMP_LIGHT = { O: "l", C: "h", w: "W", l: "W", Y: "W", k: "W", m: "w", a: "c" };

/** A role lamp centred on (cx, cy): r 1 (3x3) or 2 (5x5), with an ink rim that follows its shape. */
function roleLamp(g, cx, cy, key, { shape = null, r = 1, ink = "K", rim = true } = {}) {
  const s = shape || LAMP_SHAPE[key] || "dot";
  const hi = LAMP_LIGHT[key] || "W";
  const R = r + (rim ? 1 : 0);
  const diamond = (rr, k) => {
    for (let dy = -rr; dy <= rr; dy++) g.rect(cx - (rr - Math.abs(dy)), cy + dy, 2 * (rr - Math.abs(dy)) + 1, 1, k);
  };
  const square = (rr, k, cut) => {
    g.rect(cx - rr, cy - rr, 2 * rr + 1, 2 * rr + 1, k);
    if (cut) for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) g.px(cx + sx * rr, cy + sy * rr, ".");
  };
  if (s === "diamond") {
    if (rim) diamond(R, ink);
    diamond(r, key);
    g.px(cx, cy - r, hi);
    if (r > 1) g.px(cx - 1, cy - 1, hi);
  } else if (s === "square") {
    if (rim) {
      g.rect(cx - R + 1, cy - R, 2 * R - 1, 2 * R + 1, ink);
      g.rect(cx - R, cy - R + 1, 2 * R + 1, 2 * R - 1, ink);
    }
    square(r, key);
    // the ink notch top right, as chamber.lens draws a data-2 lamp
    g.px(cx + r, cy - r, ink);
    if (r > 1) g.rect(cx - r, cy - r, 1, 2, hi);
  } else {
    if (rim) diamond(R, ink), square(R - 1, ink);
    g.ellipse(cx, cy, r + 0.5, r + 0.5, key);
    g.px(cx - (r > 1 ? 1 : 0), cy - r, hi);
  }
}

// Wide boats (5 px hull, a 2x2 lamp on a 1 px mast, so a 2x2 seat lamp
// can become a boat lamp): three drawings. L lamp, m mast, h moon rim,
// q hull, a keel shade.
const BOAT_WIDE = [
  [".LL..", ".LL..", "..m..", "hqqqq", ".aaa."],
  ["...LL", "...LL", "..m..", ".hqqq", "..aaq"],
  ["......", "......", "....LL", "hqqmLL", ".aaa.."],
];
const WIDE_LAMP = [[1, 0], [3, 0], [4, 2]];
// Medium boats (10 px hull): ink outline, cabin, purple band, mast; the 3x3
// lamp is drawn over the mast top. w cabin, P band (the `band` key).
const BOAT_MED = [
  ["......m...", "..KKK.m...", ".KhwwKm..K", "KhbbbbbbbK", "KPPPPPPPPK", ".KqqqqqqK.", "..KKKKKK.."],
  ["........m.", "..KKK..m..", ".KhwwKm...", "KhbbbbbbKK", "KPPPPPPPPK", ".KqqqqqqqK", "..KKKKKKK."],
  [".............", "..KKKK.......", ".KhwwwK......", "KhbbbbbKmmmm.", "KPPPPPPPK....", ".KqqqqqK.....", "..KKKKK......"],
];
const MED_LAMP = [[6, -2], [9, -1], [13, 3]];

// The hero boat (40 x 28) as polygons in local px: origin at the waterline
// centre, bow to the right. Each tip drawing tilts the hull about its keel
// (bow down), leans the mast further toward the bow and sinks it into the sand.
const HERO = {
  hull: [[-19, -9], [-6, -10], [8, -11], [20, -13], [18, -8], [14, -3], [8, 1], [-13, 1], [-17, -3]],
  bottom: -3,
  cabin: [[-11, -17], [3, -17], [3, -10], [-11, -10]],
  roof: [[-13, -19], [5, -19], [5, -17], [-13, -17]],
  mastBase: [7, -11],
  mastLen: 13,
  pivot: [0, 1],
};
const HERO_TIP = [{ a: 0, m: 0, sink: 0 }, { a: 0.06, m: 0.45, sink: 0 }, { a: 0.12, m: 1.25, sink: 2 }];

function rot([px, py], a, [ox, oy]) {
  const c = Math.cos(a);
  const s = Math.sin(a);
  return [ox + (px - ox) * c - (py - oy) * s, oy + (px - ox) * s + (py - oy) * c];
}

const buildHero = memo((d, facing, hull, band, shade, rim, cabin, roof, bottomKey) => {
  const W = 64;
  const H = 46;
  const ox = 30;
  const oy = 32;
  const G = grid(W, H);
  const tip = HERO_TIP[d];
  const tr = (p) => {
    const [rx, ry] = rot(p, tip.a, HERO.pivot);
    return [ox + rx * facing, oy + ry + tip.sink];
  };
  const poly = (pts) => pts.map(tr);
  const inside = paintPoly(G, poly(HERO.hull), { fill: hull, shade, light: rim });
  // bottom paint below the boot line, and a painted band under the sheer
  const [bx0, by0] = tr([-20, HERO.bottom]);
  const [bx1, by1] = tr([22, HERO.bottom]);
  const [sx0, sy0] = tr([-20, -7]);
  const [sx1, sy1] = tr([22, -9]);
  const dist = (x0, y0, x1, y1, px, py) => (((x1 - x0) * (py - y0) - (y1 - y0) * (px - x0)) * facing) / Math.hypot(x1 - x0, y1 - y0);
  for (let yy = 0; yy < H; yy++) {
    for (let xx = 0; xx < W; xx++) {
      if (!inside(xx, yy) || G[yy][xx] === "K") continue;
      const px = xx + 0.5;
      const py = yy + 0.5;
      const dB = dist(bx0, by0, bx1, by1, px, py);
      const dS = dist(sx0, sy0, sx1, sy1, px, py);
      if (dB > 0) G[yy][xx] = G[yy][xx] === shade ? "K" : dB < 1 ? "K" : bottomKey;
      else if (dS > 0 && dS < 2.2) G[yy][xx] = band;
    }
  }
  paintPoly(G, poly(HERO.roof), { fill: roof, shade: "K", light: rim });
  paintPoly(G, poly(HERO.cabin), { fill: cabin, shade, light: rim });
  for (const wx of [-8, -3]) {
    const [cx, cy] = tr([wx, -14]);
    const X = Math.round(cx - 0.5);
    const Y = Math.round(cy - 0.5);
    for (const [dx, dy, k] of [[0, 0, "Y"], [1, 0, "y"], [0, 1, "y"], [1, 1, "y"]]) if (G[Y + dy] && G[Y + dy][X + dx] !== undefined) G[Y + dy][X + dx] = k;
  }
  // the mast: from its deck step, leaning toward the bow
  const [m0x, m0y] = tr(HERO.mastBase);
  const ma = tip.a + tip.m;
  const m1x = m0x + Math.sin(ma) * HERO.mastLen * facing;
  const m1y = m0y - Math.cos(ma) * HERO.mastLen;
  const n = 30;
  for (let i = 0; i <= n; i++) {
    const X = Math.round(m0x + ((m1x - m0x) * i) / n - 0.5);
    const Y = Math.round(m0y + ((m1y - m0y) * i) / n - 0.5);
    if (G[Y] && G[Y][X] === ".") G[Y][X] = "m";
  }
  const lamp = [m0x + Math.sin(ma) * (HERO.mastLen + 3) * facing, m0y - Math.cos(ma) * (HERO.mastLen + 3)];
  return { rows: rows(G), ox, oy, lamp };
});

/**
 * A small painted toy boat with one role lamp, standing on (x, y): the
 * centre of its waterline. size "wide" (4 px hull, 1 px lamp on a mast),
 * "medium" (10 px hull, 3x3 lamp) or "hero" (40x28, 5x5 lamp); `scale`
 * 1 | 2 | 4 picks the same three. lamp: a palette key (from medium up the
 * data keys carry shapes: O a diamond, C a notched square), null for an
 * unlit lens. tip 0-1 tips it over in three drawings (upright, leaning,
 * lying on the sand); on the last drawing the lamp flashes one step, then
 * swaps to `lampTo` (if given). afloat: bobs 1 px on a 10 fps step (phase
 * from `phase`, else the seed), a water lip across the hull and a streaked
 * lamp reflection; aground: a sand shadow down-right instead. facing 1 bow
 * right, -1 left. Keys: hull, band, shade, rim (moonlight), cabin, roof,
 * bottom, water, crest, shadow. Returns { lamp: [x, y], drawing }.
 */
export function toyBoat(g, x, y, {
  lamp = "O", lampTo = null, tip = 0, size = null, scale = 1, t = 0, seed = 1, phase = null, afloat = true, reflect = null,
  facing = 1, hull = "b", band = "P", shade = "q", rim = "h", cabin = "w", roof = "u", bottom = "u", water = "S", crest = "h", shadow = "Q", off = "a",
} = {}) {
  const sz = size || (scale >= 4 ? "hero" : scale >= 2 ? "medium" : "wide");
  const d = tip < 0.34 ? 0 : tip < 0.67 ? 1 : 2;
  const flash = d === 2 && tip < 0.76;
  const realKey = d === 2 && lampTo ? lampTo : lamp;
  const lk = flash ? "l" : realKey || off;
  const shape = realKey ? LAMP_SHAPE[realKey] || "dot" : "dot";
  const ph = phase ?? hash(seed, 77) * 6.28;
  const bob = afloat && d === 0 ? (Math.sin(step(t, 10) * 0.22 + ph) > 0.25 ? -1 : 0) : 0;
  const X = Math.round(x);
  const Y = Math.round(y) + bob;
  const showReflect = (reflect ?? afloat) && realKey;
  const fx = (w, c) => (facing < 0 ? w - 1 - c : c);
  if (sz === "wide") {
    const spr = BOAT_WIDE[d];
    const w = spr[0].length;
    const left = X - 2;
    const top = Y - 4;
    if (!afloat) g.rect(left + 1, Y + 1, 5, 1, shadow);
    for (let r = 0; r < spr.length; r++) {
      for (let cI = 0; cI < w; cI++) {
        const ch = spr[r][fx(w, cI)];
        if (ch === ".") continue;
        g.px(left + cI, top + r, ch === "L" ? lk : ch === "h" ? rim : ch === "q" ? shade : ch === "m" ? "m" : "a");
      }
    }
    const lx = left + (facing < 0 ? w - 2 - WIDE_LAMP[d][0] : WIDE_LAMP[d][0]);
    const ly = top + WIDE_LAMP[d][1];
    if (afloat && showReflect) streak(g, lx + 1, Y + 1, lk, 3, t, seed);
    return { lamp: [lx, ly], drawing: d };
  }
  if (sz === "medium") {
    const spr = BOAT_MED[d];
    const w = spr[0].length;
    const left = X - 5;
    const top = Y - 5;
    if (!afloat) g.rect(left + 2, Y + 2, 9, 1, shadow);
    for (let r = 0; r < spr.length; r++) {
      for (let cI = 0; cI < w; cI++) {
        const ch = spr[r][fx(w, cI)];
        if (ch === ".") continue;
        const k = { K: "K", h: rim, b: hull, q: shade, P: band, w: cabin, m: "m" }[ch];
        g.px(left + cI, top + r, k);
      }
    }
    const lx = left + fx(w, MED_LAMP[d][0]);
    const ly = top + MED_LAMP[d][1];
    if (afloat) {
      const sh = cycle(t, 5, 6, Math.floor(ph * 3));
      for (let i = -1; i < 11; i++) g.px(left + i, Y + 1, (i + sh + 10) % 5 === 0 ? crest : water);
      if (showReflect) streak(g, lx, Y + 2, lk, 4, t, seed);
    }
    roleLamp(g, lx, ly, lk, { shape });
    return { lamp: [lx, ly], drawing: d };
  }
  // hero
  const spr = buildHero(`${d}:${facing}:${hull}${band}${shade}${rim}${cabin}${roof}${bottom}`, d, facing, hull, band, shade, rim, cabin, roof, bottom);
  const left = X - spr.ox;
  const top = Y - spr.oy;
  if (!afloat) {
    g.rect(X - 15, Y + 2, 36, 1, shadow);
    g.opacity(0.5).rect(X - 12, Y + 3, 34, 1, shadow);
  }
  const lx = Math.round(left + spr.lamp[0] - 0.5);
  const ly = Math.round(top + spr.lamp[1] - 0.5);
  if (realKey && !flash) g.opacity(0.25).ring(lx, ly, 5.5, 5.5, 1.5, lk);
  g.sprite(spr.rows, left, top);
  if (d === 2) {
    // sand drifted against the hull where it lies
    for (let i = -16; i < 18; i++) if (hash(seed, i, 61) < 0.6) g.px(X + i, Y + 1 + (hash(seed, i, 62) < 0.5 ? 0 : 1), shadow);
  }
  roleLamp(g, lx, ly, lk, { shape, r: 2 });
  g.rect(lx - 1, ly - 4, 3, 1, "m");
  if (afloat) {
    const sh = step(t, 6) + Math.floor(ph * 5);
    for (let i = -22; i < 24; i++) {
      const v = Math.sin((i + sh) * 0.55);
      g.px(X + i, Y + (v > 0.6 ? 0 : 1), v > 0.85 ? crest : water);
      g.px(X + i, Y + 1, water);
      if (Math.abs(i) < 19) g.px(X + i, Y + 2, water);
    }
    if (showReflect) streak(g, lx, Y + 3, lk, 8, t, seed);
  }
  return { lamp: [lx, ly], drawing: d };
}

/**
 * Where boatBeach puts each boat (no drawing): n boats in `rows` rows,
 * filled column by column from the viewer's left (index i: column
 * floor(i / rows), row i % rows; row 0 farthest out), so a list ordered
 * left to right (a seat chart's angle order) lands left to right. Default
 * beach heights spread the rows from p 0.04 to `usualLine - 0.06`;
 * heights[i] replaces and lift[i] adds to a boat's height. Returns
 * [{ i, x, y, p, row, col, afloat }] in screen px (y the waterline/keel).
 */
export function beachLayout({ x = 0, y = 0, w = 480, h = 120, n = 435, rows: R = 8, level = 0.5, usualLine = 0.55, heights = [], lift = [], seed = 1, margin = 8 } = {}) {
  const cols = Math.ceil(n / R);
  const pitch = (w - margin * 2) / cols;
  const out = [];
  for (let i = 0; i < n; i++) {
    const col = Math.floor(i / R);
    const row = i % R;
    const base = 0.04 + ((usualLine - 0.1) * row) / Math.max(1, R - 1);
    const p = (heights[i] ?? base) + (lift[i] || 0);
    const bx = Math.round(x + margin + (col + 0.5) * pitch + (row % 2 ? pitch * 0.5 : 0) - pitch * 0.25);
    out.push({ i, x: bx, y: beachY(y, h, p), p, row, col, afloat: p <= level + 1e-9 });
  }
  return out;
}

/**
 * A moonlit model beach of n toy boats in the rectangle x..x+w, y..y+h
 * (y is the horizon): pink-beige sand with a painted dashed `usualLine`
 * (beach coordinate, labelled `usualLabel` in paint), the wave flats at
 * the tide `level` (pass water: false to draw them as separate parallax
 * layers), and the boats from beachLayout, drawn back to front. A boat
 * below the tide floats (bob, lip, reflection); above it, it sits on the
 * sand. states[i]: a lamp key or { lamp, lampTo, tip }; tips[i] 0-1 tips a
 * stranded boat over (three drawings, the lamp swapping to lampTo).
 * size "wide" | "medium" for every boat. flats: options for waveFlats.
 * Returns the layout with each boat's lamp position.
 */
export function boatBeach(g, {
  x = 0, y = 0, w = g.width, h = g.height - y, n = 435, rows: R = 8, level = 0.5, usualLine = 0.55, usualLabel = "USUAL LINE",
  states = [], heights = [], lift = [], tips = [], t = 0, seed = 1, water = true, flats = {}, size = "wide",
  sand = "T", wet = "Q", paint = "W", margin = 8,
} = {}) {
  const c = g.clip(x, y, w, h);
  // sand: smooth paint with seeded grit and a few drag marks
  c.rect(x, y, w, h, sand);
  for (let i = 0; i < (w * h) / 60; i++) {
    const sx = x + Math.floor(hash(seed, i, 11) * w);
    const sy = y + Math.floor(hash(seed, i, 12) * h);
    c.px(sx, sy, hash(seed, i, 13) < 0.85 ? wet : "l");
  }
  // the painted usual line (drawn on the sand, so water covers it)
  if (usualLine != null) {
    const uy = beachY(y, h, usualLine);
    for (let xx = x + 2; xx < x + w - 2; xx++) if (pmod(xx - x, 9) < 6) c.px(xx, uy, paint);
    if (usualLabel) {
      const m = c.measure(usualLabel, { font: "pixelify" });
      c.text(usualLabel, x + w - m.w - 10, uy + 3, { font: "pixelify", color: paint });
    }
  }
  let res = { waterline: beachY(y, h, level) };
  if (water) res = waveFlats(c, { x, y, w, h, level, t, seed, ...flats });
  const lay = beachLayout({ x, y, w, h, n, rows: R, level, usualLine, heights, lift, seed, margin });
  const order = lay.slice().sort((a, b) => a.y - b.y || a.i - b.i);
  for (const b of order) {
    const st = states[b.i];
    const o = st && typeof st === "object" ? st : { lamp: st === undefined ? "O" : st };
    const r = toyBoat(c, b.x, b.y, { lamp: o.lamp, lampTo: o.lampTo, tip: o.tip ?? tips[b.i] ?? 0, size, t, seed: seed * 1000 + b.i, phase: b.x * 0.09 + b.row * 0.8, afloat: b.afloat, facing: hash(seed, b.i, 5) < 0.5 ? 1 : -1 });
    b.lamp = r.lamp;
  }
  return Object.assign(lay, { waterline: res.waterline });
}

meta.push(
  { name: "sea.waveFlats", tags: ["sea", "water", "theatre", "tide", "toy", "wave machine"], params: { x: "px", y: "horizon y", w: "px", h: "bay depth px", level: "tide 0-1 (beach coordinate)", layers: "n flats", amp: "px", speed: "swing scale", t: "s", seed: "int", glare: "x | null (moon glitter)", reflections: "[{ x, y, key, len }]", view: "side | top", rails: "bool", keys: "key deep crest foam ink sand wet rail" },
    demo: { w: 240, h: 90, draw: (g, t) => {
      g.rect(0, 0, 240, 22, "N");
      g.rect(0, 22, 240, 68, "T");
      waveFlats(g, { y: 22, h: 68, level: 0.55 + 0.25 * Math.sin(t * 1.4), glare: 70, t, reflections: [{ x: 200, key: "Y", len: 5 }] });
      g.rect(199, 17, 3, 5, "Y");
    } } },
  { name: "sea.waveFlats top", tags: ["sea", "tide", "top-down", "toy"], params: { view: "top", level: "0-1", t: "s" },
    demo: { w: 160, h: 70, draw: (g, t) => waveFlats(g, { y: 0, h: 70, level: 0.45 + 0.2 * Math.sin(t * 1.4), view: "top", glare: 50, t }) } },
  { name: "sea.toyBoat", tags: ["sea", "boat", "toy", "lamp", "data"], params: { lamp: "key | null", lampTo: "key (swap when tipped)", tip: "0-1 (3 drawings)", size: "wide | medium | hero", scale: "1 | 2 | 4", afloat: "bool", facing: "1 | -1", phase: "rad (bob)", t: "s", seed: "int", keys: "hull band shade rim cabin roof bottom water crest shadow" },
    demo: { w: 260, h: 64, draw: (g, t) => {
      g.rect(0, 0, 112, 64, "s");
      g.rect(112, 0, 148, 64, "T");
      toyBoat(g, 8, 18, { lamp: "O", t, seed: 1 });
      toyBoat(g, 20, 18, { lamp: "C", t, seed: 2 });
      toyBoat(g, 46, 20, { lamp: "O", size: "medium", t, seed: 3 });
      toyBoat(g, 70, 20, { lamp: "C", size: "medium", t, seed: 4, facing: -1 });
      toyBoat(g, 50, 54, { lamp: "O", size: "hero", t });
      const tip = Math.min(1, (t % 1.5) / 1.2);
      toyBoat(g, 126, 22, { lamp: "O", lampTo: "C", tip, afloat: false, t });
      toyBoat(g, 146, 22, { lamp: "O", lampTo: "C", tip, size: "medium", afloat: false, t });
      toyBoat(g, 206, 56, { lamp: "O", lampTo: "C", tip, size: "hero", afloat: false, t });
    } } },
  { name: "sea.boatBeach", tags: ["sea", "boats", "beach", "tide", "data", "435"], params: { x: "px", y: "horizon y", w: "px", h: "px", n: "boats", rows: "n", level: "tide 0-1", usualLine: "0-1 | null", usualLabel: "string", states: "[key | { lamp, lampTo, tip }]", heights: "[p]", lift: "[dp]", tips: "[0-1]", size: "wide | medium", water: "bool", flats: "waveFlats options", t: "s", seed: "int", returns: "[{ i, x, y, p, row, col, afloat, lamp }] + waterline" },
    demo: { w: 300, h: 150, draw: (g, t) => {
      g.rect(0, 0, 300, 60, "N");
      const n = 160;
      const surge = 0.5 + 0.5 * Math.sin(t * 1.3);
      const lift = Array.from({ length: n }, (_, i) => (i < 72 ? surge * (0.15 + 0.2 * hash(3, i)) : 0));
      boatBeach(g, { y: 60, h: 90, n, rows: 5, level: 0.5 + 0.3 * surge, usualLine: 0.5, states: Array.from({ length: n }, (_, i) => (i < 72 ? "O" : "C")), lift, t, flats: { glare: 90 } });
    } } },
);

// ---------------------------------------------------------------------------
// The sail beach (added 2026-11; general): little sailing boats whose sail
// carries a colour, a shape and a letter, a natural beach with a tide (the
// beach coordinate of beachY / beachLayout), a harbour wall with a tide
// gauge, a lighthouse and a crab. Night (moon) or day (sun).

const sbClamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));

// Small boats (7 px hull, 9 px tall), facing right: m mast, s sail, S sail
// shade, b hull, q hull shade, K ink. One drawing per sail shape; the two
// tipped drawings lean the mast and lie the sail on the sand.
const SB_SMALL = {
  tri: [".m.....", ".ms....", ".mss...", ".msss..", ".mssSS.", ".msSSS.", "KbbbbbK", ".KqqqK."],
  square: [".m.....", ".msss..", ".mssss.", ".mssSs.", ".mssSs.", ".mSSSS.", "KbbbbbK", ".KqqqK."],
  diamond: [".m.....", ".m.s...", ".mssS..", ".msssS.", ".mssS..", ".m.s...", "KbbbbbK", ".KqqqK."],
};
const SB_SMALL_TIP = [
  ["...m...", "..mss..", ".mssS..", "mssSS..", "KbbbbbK", ".KqqqK."],
  [".......", ".......", "sssS...", "KbbbbbK", ".KqqqKm"],
];
const SB_SMALL_FOLD = [".m.....", ".m.....", ".m.....", ".m.....", ".msS...", ".mSSS..", "KbbbbbK", ".KqqqK."];

// Medium and hero boats from geometry in "medium" units (scale 1: a 14 px
// hull, mast 15 px), origin at the waterline centre, bow right, y down.
const SB_GEO = {
  hull: [[-7.5, -2.5], [7.8, -3.4], [6.2, -0.4], [4, 1.6], [-4.8, 1.6], [-6.8, -0.2]],
  mastX: -1.2,
  mastTop: -18.5,
  boomY: -3.6,
};

function sbSailInside(shape, u, v, fold) {
  // u: x from the mast (0 at the mast, right +), v: height above the boom
  // (0 at the boom, up +). Sail height 14 at fold 0.
  const H = 14 * (1 - 0.82 * fold);
  if (v < 0 || v > H) return false;
  const k = v / H;
  if (shape === "square") {
    const wv = 9.5 * (1 - 0.15 * fold);
    if (u < 0.3 || u > wv) return false;
    if (u > wv - 2.2 && v > H - 2.2) return false; // the notch, top right
    return true;
  }
  if (shape === "diamond") {
    const half = H / 2;
    const hw = 5.2 * (1 - Math.abs(v - half) / half);
    return u >= 0.3 && Math.abs(u - 5.5) <= hw + (u < 5.5 ? 0.4 : 0);
  }
  // tri: a bellied mainsail, the leech curving out
  const w = 9.6 * Math.pow(1 - k, 0.85) + Math.sin(Math.PI * k) * 1.4;
  return u >= 0.3 && u <= w;
}

const sbBuild = memo((size, shape, d, facing, foldQ, sail, sailShade, hull, hullShade, rim, ink, mast, crew) => {
  const S = size === "hero" ? 2.6 : 1;
  const fold = foldQ / 8;
  // tipping: the hull settles a little bow-down, the rig falls toward the bow
  const ang = [0, 0.1, 0.18][d];
  const rigAng = [0, 0.5, 1.35][d];
  const W = Math.ceil(60 * S);
  const H = Math.ceil(46 * S);
  const ox = Math.floor(W / 2);
  const oy = Math.floor(H * 0.68);
  const rotAbout = (lx, ly, a, [px0, py0]) => {
    const c = Math.cos(a);
    const s = Math.sin(a);
    const dx = lx - px0;
    const dy = ly - py0;
    return [dx * c + dy * s + px0, -dx * s + dy * c + py0];
  };
  const pivot = [0, 1.6];
  const foot = [SB_GEO.mastX, SB_GEO.boomY];
  // local hull coordinates and local rig coordinates (unrotated, medium
  // units, bow right) for a device px
  const local = (px, py) => {
    const lx = ((px + 0.5 - ox) / S) * facing;
    const ly = (py + 0.5 - oy) / S;
    return rotAbout(lx, ly, -ang, pivot);
  };
  const localRig = (px, py) => {
    const [hx, hy] = local(px, py);
    return rotAbout(hx, hy, -rigAng, foot);
  };
  const inPoly = (pts, px, py) => {
    let hit = false;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const [xi, yi] = pts[i];
      const [xj, yj] = pts[j];
      if (yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) hit = !hit;
    }
    return hit;
  };
  const part = new Array(W * H).fill(0); // 0 none, 1 hull, 2 sail, 3 mast, 4 crew head, 5 crew hair
  for (let py = 0; py < H; py++) {
    for (let px = 0; px < W; px++) {
      const [lx, ly] = local(px, py);
      const [rx, ry] = localRig(px, py);
      let p = 0;
      if (inPoly(SB_GEO.hull, lx, ly)) p = 1;
      else if (Math.abs(rx - SB_GEO.mastX) < 0.5 + 0.2 / S && ry < SB_GEO.boomY + 0.6 && ry > SB_GEO.mastTop) p = 3;
      else if (sbSailInside(shape, rx - SB_GEO.mastX, SB_GEO.boomY - 0.4 - ry, fold)) p = 2;
      else if (crew && Math.hypot(lx + 4.2, ly + 4.4) < 1.35) p = ly < -4.9 ? 5 : 4;
      part[py * W + px] = p;
    }
  }
  const at = (x, y) => (x < 0 || y < 0 || x >= W || y >= H ? 0 : part[y * W + x]);
  const G = [];
  let maxY = 0;
  for (let py = 0; py < H; py++) {
    let line = "";
    for (let px = 0; px < W; px++) {
      const p = at(px, py);
      let k = ".";
      if (p === 1) k = !at(px, py + 1) || !at(px, py + 2) ? hullShade : !at(px, py - 1) ? rim : hull;
      else if (p === 2) {
        const [rx] = localRig(px, py);
        const uu = rx - SB_GEO.mastX;
        // the sail's shade: the far panel and the belly, in a step
        k = uu > (shape === "tri" ? 4.6 : 6.2) || at(px, py + 1) !== 2 ? sailShade : sail;
      } else if (p === 3) k = mast;
      else if (p === 4) k = "1";
      else if (p === 5) k = "K";
      else if (at(px - 1, py) === 1 || at(px + 1, py) === 1 || at(px, py - 1) === 1 || at(px, py + 1) === 1 || at(px - 1, py) === 2 || at(px + 1, py) === 2 || at(px, py - 1) === 2 || at(px, py + 1) === 2) k = ink;
      if (k !== ".") maxY = Math.max(maxY, py);
      line += k;
    }
    G.push(line);
  }
  // sail centre for the letter (device px in the sprite), at rest only
  let sx = 0, sy = 0, n = 0;
  for (let py = 0; py < H; py++) for (let px = 0; px < W; px++) if (at(px, py) === 2) (sx += px), (sy += py), n++;
  return { rows: G, ox, oy, maxY, letterAt: n ? [sx / n, sy / n] : null };
});

/**
 * A little sailing boat standing on (x, y), the centre of its waterline (or
 * keel on the sand). The sail is the boat's colour (`sail`, `sailShade`
 * keys), its `shape` ("tri" | "square" with a notch top right | "diamond")
 * and, from medium up, its `letter` (silkscreen, `letterKey`). size "small"
 * (7 px hull: a crowd of hundreds), "medium" (14 px hull, crew head) or
 * "hero" (36 px hull, letter x2). tip 0-1 tips it over in three drawings
 * (upright, leaning, on its side with the sail on the sand); fold 0-1
 * lowers the sail down the mast. afloat: bobs 1 px on a 10 fps step (phase
 * from `phase`, else the seed), a water lip across the hull and a broken
 * reflection of the sail; aground: a sand shadow instead. facing 1 bow
 * right, -1 left. crew: a lawmaker's head over the gunwale (medium, hero).
 * Keys: sail sailShade hull hullShade rim ink mast water crest shadow.
 * Returns { top: [x, y] (mast head), sail: [x, y] (sail centre), drawing }.
 */
export function sailBoat(g, x, y, {
  sail = "O", sailShade = "o", shape = "tri", letter = null, letterKey = "W", size = "small", tip = 0, fold = 0,
  afloat = true, facing = 1, crew = true, t = 0, seed = 1, phase = null, reflect = null,
  hull = "b", hullShade = "q", rim = "W", ink = "K", mast = "m", water: waterKey = "S", crest = "h", shadow = "Q",
} = {}) {
  const d = tip < 0.34 ? 0 : tip < 0.67 ? 1 : 2;
  const ph = phase ?? hash(seed, 77) * 6.28;
  const bob = afloat && d === 0 ? (Math.sin(step(t, 10) * 0.22 + ph) > 0.25 ? -1 : 0) : 0;
  const X = Math.round(x);
  const Y = Math.round(y) + bob;
  const showReflect = reflect ?? afloat;
  if (size === "small") {
    const spr = d === 0 ? (fold > 0.5 ? SB_SMALL_FOLD : SB_SMALL[shape] || SB_SMALL.tri) : SB_SMALL_TIP[d - 1];
    const w = spr[0].length;
    const left = X - 3;
    const topY = Y - spr.length + 2;
    if (!afloat) g.rect(left + 1, Y + 2, 6, 1, shadow);
    const map = { m: mast, s: sail, S: sailShade, b: hull, q: hullShade, K: ink };
    const rowsK = spr.map((r) => {
      let out = "";
      for (let c = 0; c < w; c++) {
        const ch = r[facing < 0 ? w - 1 - c : c];
        out += ch === "." ? "." : map[ch];
      }
      return out;
    });
    g.sprite(rowsK, left, topY);
    if (afloat) {
      const sh = step(t, 6) + Math.floor(ph * 3);
      for (let i = -1; i < 8; i++) g.px(left + i, Y + 1, (i + sh) % 5 === 0 ? crest : waterKey);
      if (showReflect) for (let i = 0; i < 3; i++) if (hash(seed, i, step(t, 8)) > 0.35) g.px(left + 2 + (facing < 0 ? 1 : 0) + (i % 2), Y + 2 + i, i === 0 ? sail : sailShade);
    }
    return { top: [left + (facing < 0 ? w - 2 : 1), topY], sail: [left + 3, topY + 3], drawing: d };
  }
  const foldQ = Math.round(sbClamp(fold) * 8);
  const spr = sbBuild(`${size}|${shape}|${d}|${facing}|${foldQ}|${sail}${sailShade}${hull}${hullShade}${rim}${ink}${mast}|${crew ? 1 : 0}`, size, shape, d, facing, foldQ, sail, sailShade, hull, hullShade, rim, ink, mast, crew);
  const S = size === "hero" ? 2.6 : 1;
  // on the sand the lowest pixel rests on the ground line
  const sink = d === 0 ? 0 : Math.round(1.6 * S + 1) - (spr.maxY - spr.oy);
  const left = X - spr.ox;
  const topY = Y - spr.oy + sink;
  if (!afloat) {
    const sw = Math.round((d === 2 ? 15 : 12) * S);
    g.rect(X - Math.round(sw / 2) + 1, Y + Math.round(2 * S), sw, 1, shadow);
  }
  g.sprite(spr.rows, left, topY);
  if (letter && d < 2 && spr.letterAt && foldQ < 3) {
    const sc = size === "hero" ? 2 : 1;
    const lx = Math.round(left + spr.letterAt[0] + 0.5);
    const ly = Math.round(topY + spr.letterAt[1] - 2.5 * sc + (shape === "tri" ? 2 * sc : 0));
    g.text(letter, lx + (shape === "tri" ? -1 : 0) * facing, ly, { font: "silkscreen", color: letterKey, align: "center", scale: sc });
  }
  if (afloat && d === 0) {
    const hw = Math.round(8 * S);
    const sh = step(t, 6) + Math.floor(ph * 5);
    for (let i = -hw; i <= hw; i++) {
      const v = Math.sin((i + sh) * (0.9 / S));
      g.px(X + i, Y + (v > 0.6 ? 0 : 1), v > 0.85 ? crest : waterKey);
      g.px(X + i, Y + 1, waterKey);
      if (S > 1 && Math.abs(i) < hw - 2) g.px(X + i, Y + 2, waterKey);
    }
    if (showReflect) {
      const n8 = step(t, 8);
      const rx = X + Math.round(3 * S) * facing;
      for (let i = 0; i < Math.round(5 * S); i++) {
        if (hash(seed, i, n8) < 0.3) continue;
        const ww = Math.max(1, Math.round((3 - i * 0.4) * S));
        g.rect(rx - (ww >> 1) + (hash(seed, i, n8, 2) < 0.3 ? 1 : 0), Y + 2 + i + (S > 1 ? 1 : 0), ww, 1, i < 2 ? sail : sailShade);
      }
    }
  }
  return { top: [X + Math.round(SB_GEO.mastX * S * facing), topY + Math.round(spr.oy + SB_GEO.mastTop * S)], sail: spr.letterAt ? [left + spr.letterAt[0], topY + spr.letterAt[1]] : [X, Y - 10 * S], drawing: d };
}

/**
 * A lighthouse standing on (x, y) (its foot centre), `h` px tall: a tapered
 * tower in bands (`band`, `paint` keys), a gallery rail, the lantern room
 * whose lamp turns (`lit`), and a sweeping beam: a narrow wedge of
 * one-in-four `beamKey` pixels that swings round every `period` s, longest
 * when it points across the frame, with a bright lit cap. Keys: paint band
 * shade ink lamp beamKey roof.
 */
export function lighthouse(g, x, y, { h = 44, t = 0, seed = 1, lit = true, beam = true, period = 6, reach = 140, paint = "W", band = "c", shade = "w", ink = "K", lamp = "Y", beamKey = "l", roof = "a", rock = "c" } = {}) {
  const X = Math.round(x);
  const Y = Math.round(y);
  const topW = Math.max(4, Math.round(h * 0.16));
  const botW = Math.max(6, Math.round(h * 0.26));
  const towerH = Math.round(h * 0.72);
  const ty = Y - towerH;
  const lampY = ty - Math.round(h * 0.12);
  // beam behind the tower
  if (lit && beam) {
    const a = ((t / period) % 1) * Math.PI * 2 + hash(seed, 1) * 6.28;
    const c = Math.cos(a);
    const len = Math.abs(c) * reach;
    const dir = c >= 0 ? 1 : -1;
    const front = Math.sin(a) > 0;
    if (len > 6) {
      for (let i = 4; i < len; i++) {
        const half = 1 + Math.floor(i * 0.06);
        const fade = 1 - i / len;
        for (let j = -half; j <= half; j++) {
          const px = X + dir * i;
          const py = lampY + j;
          // a solid core that thins out at its far end, and a faint
          // one-in-four haze either side of it near the lamp
          const core = j === 0 && (i < len * 0.6 || i % 2 === 0);
          const haze = j !== 0 && Math.abs(j) <= half && i < len * 0.5 && (px + py * 2) % 4 === 0;
          if (core || haze) g.px(px, py, beamKey);
        }
      }
    }
    if (front) g.ellipse(X, lampY, 3.5, 3.5, beamKey);
  }
  // tower: tapered, banded, ink edged, shade on the right
  for (let r = 0; r < towerH; r++) {
    const k = r / towerH;
    const w = Math.round(topW + (botW - topW) * k);
    const yy = ty + r;
    const b = Math.floor((r / towerH) * 4) % 2 === 1;
    g.rect(X - (w >> 1) - 1, yy, w + 2, 1, ink);
    g.rect(X - (w >> 1), yy, w, 1, b ? band : paint);
    g.rect(X + (w >> 1) - Math.max(1, Math.round(w * 0.3)), yy, Math.max(1, Math.round(w * 0.3)), 1, b ? ink : shade);
  }
  // door, and the rock it stands on
  g.rect(X - 1, Y - 4, 3, 4, ink);
  if (rock) {
    const rw = botW + 8;
    g.ellipse(X, Y + 2, rw / 2 + 1, 4, ink);
    g.ellipse(X, Y + 2, rw / 2, 3, rock);
    g.rect(X - (rw >> 1) + 2, Y, Math.round(rw * 0.35), 1, shade);
  }
  // gallery and lantern
  g.rect(X - (topW >> 1) - 3, ty - 1, topW + 6, 2, ink);
  g.rect(X - (topW >> 1) - 2, ty - 1, topW + 4, 1, "m");
  const lw = topW;
  const lh = Math.max(4, Math.round(h * 0.12));
  g.rect(X - (lw >> 1) - 1, ty - 1 - lh, lw + 2, lh, ink);
  g.rect(X - (lw >> 1), ty - lh, lw, lh - 2, lit ? lamp : "a");
  if (lit) g.px(X - (lw >> 1) + (step(t, 4) % Math.max(1, lw)), ty - lh + 1, "W");
  g.poly([[X - (lw >> 1) - 2, ty - lh], [X + (lw >> 1) + 2, ty - lh], [X, ty - lh - Math.round(lh * 0.8)]], ink);
  g.poly([[X - (lw >> 1) - 1, ty - lh - 1], [X + (lw >> 1) + 1, ty - lh - 1], [X, ty - lh - Math.round(lh * 0.8) + 1]], roof);
  return { lamp: [X, lampY], top: ty - lh - Math.round(lh * 0.8) };
}

/**
 * A harbour wall seen end-on, running from the horizon (y) straight toward
 * the viewer to the frame foot (y + h) and splitting a bay in two: a stone
 * trapezoid `wTop` -> `wBot` wide, block courses spaced by perspective, a
 * lit cap, and on its near end a tide gauge: a cream staff with ink ticks
 * (every `tick` px, longer every fourth) whose water column stands at
 * `level` 0-1 of the staff (sloshing 1 px), and a mark at `mark` 0-1 with a
 * plate (`markLabel`) that lights (`markLit` 0-1, accent) when reached.
 * `label`: a small plate on the staff top (an illustrative sign). gulls: n
 * sleeping gulls on the cap. Keys: stone stoneShade lit ink staff water
 * accent plateInk. Returns { gauge: [x, top, bottom], waterY }.
 */
export function harbourWall(g, x, y, {
  h = 160, wTop = 14, wBot = 42, t = 0, seed = 1, gauge = true, gaugeH = null, level = 0.3, mark = 0.7, markLabel = "HIGH TIDE",
  markLit = 0, label = null, tick = 3, gulls = 2,
  stone = "u", stoneShade = "c", lit = "v", ink = "K", staff = "W", waterKey = "S", accent = "Y", plateInk = "K",
} = {}) {
  const X = Math.round(x);
  const Y = Math.round(y);
  const H = Math.round(h);
  // the pier in perspective: a paved top running to the horizon, its two
  // side faces widening toward the viewer, and the near end face (faceH).
  const faceH = Math.round(H * 0.16);
  const topH = H - faceH;
  const geo = (r) => {
    const k = r / Math.max(1, topH);
    const w = Math.round(wTop + (wBot - wTop) * k);
    const side = Math.max(1, Math.round(1 + 5 * k));
    return { w, side, l: X - (w >> 1) };
  };
  for (let r = 0; r < topH; r++) {
    const { w, side, l } = geo(r);
    g.rect(l - side - 1, Y + r, w + 2 * side + 2, 1, ink);
    g.rect(l - side, Y + r, side, 1, stone);
    g.rect(l + w, Y + r, side, 1, stoneShade);
    g.rect(l, Y + r, w, 1, lit);
  }
  // paving joints across the top, further apart toward the viewer
  for (let r = 2, c = 0; r < topH; c++) {
    const { w, l } = geo(r);
    g.rect(l, Y + r, w, 1, stone);
    const k = r / topH;
    const gap = Math.max(2, Math.round(2 + 14 * k * k));
    const jx = l + Math.round(w * (c % 2 ? 0.33 : 0.66));
    g.rect(jx, Y + r - gap + 1, 1, Math.max(0, gap - 1), stone);
    r += gap;
  }
  // near end face: stone blocks
  {
    const { w, side, l } = geo(topH);
    const fx = l - side;
    const fw = w + 2 * side;
    const fy = Y + topH;
    g.rect(fx - 1, fy, fw + 2, faceH + 1, ink);
    g.rect(fx, fy, fw, faceH - 1, stone);
    g.rect(fx, fy, fw, 1, lit);
    for (let rr = 0, row = 0; rr < faceH - 2; rr += 5, row++) {
      g.rect(fx, fy + rr + 4, fw, 1, stoneShade);
      for (let cx = fx + (row % 2 ? 4 : 0); cx < fx + fw; cx += 9) g.rect(cx, fy + rr, 1, 4, stoneShade);
    }
  }
  // sleeping gulls on the cap
  for (let i = 0; i < gulls; i++) {
    const gr = Math.round(topH * (0.35 + 0.25 * i + hash(seed, i) * 0.08));
    const gy = Y + gr;
    const { w, l } = geo(gr);
    const gx = l + Math.round(w * (0.3 + 0.4 * hash(seed, i, 2)));
    g.rect(gx - 1, gy - 2, 3, 2, "W");
    g.px(gx - 2, gy - 1, "W");
    g.px(gx + 1, gy - 2, "w");
    g.px(gx - 1, gy, ink);
    if (step(t + i * 0.7, 0.5) % 3 === 0) g.px(gx + 2, gy - 2, "w");
  }
  if (!gauge) return { gauge: null, waterY: null };
  // gauge staff on the near end
  const gh = Math.round(gaugeH ?? H * 0.34);
  const gb = Y + H - 3;
  const gt = gb - gh;
  const gx = X - 3;
  g.rect(gx - 1, gt - 1, 8, gh + 2, ink);
  g.rect(gx, gt, 6, gh, staff);
  const lv = sbClamp(level);
  const slosh = Math.round(Math.sin(t * 3.1 + seed) * 0.8);
  const wy = Math.round(gb - lv * gh) + (lv > 0 && lv < 1 ? slosh : 0);
  if (wy < gb) g.rect(gx, Math.max(gt, wy), 6, gb - Math.max(gt, wy), waterKey);
  for (let yy = gb - tick, i = 1; yy > gt; yy -= tick, i++) {
    const long = i % 4 === 0;
    g.rect(gx, yy, long ? 4 : 2, 1, yy >= wy ? staff : ink);
  }
  if (wy < gb && wy >= gt) g.rect(gx, wy, 6, 1, "h");
  // the mark and its plate
  if (mark != null) {
    const my = Math.round(gb - sbClamp(mark) * gh);
    const on = markLit > 0.5;
    g.rect(gx - 3, my, 12, 1, on ? accent : ink);
    if (markLabel) {
      const m = g.measure(markLabel, { font: "silkscreen" });
      const pw = m.w + 4;
      const px = gx + 9;
      const py = my - 4;
      g.rect(px - 1, py - 1, pw + 2, 10, ink);
      g.rect(px, py, pw, 8, on ? accent : staff);
      g.text(markLabel, px + 2, py + 1, { font: "silkscreen", color: plateInk });
      if (on && step(t, 3) % 2 === 0) {
        g.px(px - 3, py + 1, accent);
        g.px(px + pw + 2, py + 6, accent);
      }
    }
  }
  if (label) {
    const m = g.measure(label, { font: "silkscreen" });
    const pw = m.w + 4;
    g.rect(gx + 3 - (pw >> 1) - 1, gt - 11, pw + 2, 10, ink);
    g.rect(gx + 3 - (pw >> 1), gt - 10, pw, 8, staff);
    g.text(label, gx + 3 - (pw >> 1) + 2, gt - 9, { font: "silkscreen", color: plateInk });
  }
  return { gauge: [gx, gt, gb], waterY: wy };
}

/** A little beach crab (7x4) on (x, y), its feet. walk: px travelled (legs step by distance); claws snap on 4 fps when `snap`. Keys: key shade ink. */
export function crab(g, x, y, { walk = 0, t = 0, snap = true, facing = 1, key = "D", shade = "d", ink = "K" } = {}) {
  const X = Math.round(x + walk * facing);
  const Y = Math.round(y);
  const legs = Math.floor(Math.abs(walk) / 2) % 2;
  const claw = snap && step(t, 4) % 2 === 0;
  g.rect(X - 2, Y - 3, 5, 2, key);
  g.rect(X - 2, Y - 1, 5, 1, shade);
  g.px(X - 1, Y - 4, ink);
  g.px(X + 1, Y - 4, ink);
  g.px(X - 3, Y - (claw ? 4 : 3), key);
  g.px(X + 3, Y - (claw ? 4 : 3), key);
  g.px(X - 4, Y - 4, shade);
  g.px(X + 4, Y - 4, shade);
  for (const s of [-1, 1]) {
    g.px(X + s * 2 + (legs ? s : 0), Y, ink);
    g.px(X + s * 3 - (legs ? s : 0), Y, ink);
  }
}

/**
 * A beach with a tide, in x..x+w, y..y+h (y is the horizon): the sea from
 * the horizon to the waterline at `level` (a beach coordinate, see beachY),
 * with the kit's perspective water and a moon or sun glitter path at
 * `glare`; the swash (a foam lip that runs up and back, a wet band behind
 * it) and dry sand with grit. light "moon" (dark sand, cool foam) or "sun"
 * (bright sand). n little sail boats from beachLayout (rows, usualLine,
 * heights, lift as there): a boat below the tide floats, above it it sits
 * on the sand. boats[i]: { sail, sailShade, shape, letter, tip, fold,
 * afloat } (missing fields from `boat`); size "small" | "medium" for all.
 * Keys: sand grit wet foam, and the water keys.
 * Returns the layout ([{ i, x, y, p, afloat, top }]) plus waterline.
 */
export function sailBeach(g, {
  x = 0, y = 0, w = g.width, h = g.height - y, level = 0.5, light = "moon", t = 0, seed = 1, glare = null,
  n = 0, rows: R = 8, usualLine = 0.55, heights = [], lift = [], boats = [], boat = {}, size = "small", margin = 8,
  sand = null, grit = null, wet = null, foam = "W", waterKeys = {},
} = {}) {
  const night = light === "moon";
  const sandK = sand ?? (night ? "Q" : "T");
  const gritK = grit ?? (night ? "T" : "Q");
  const wetK = wet ?? (night ? "d" : "Q");
  const c = g.clip(x, y, w, h);
  c.rect(x, y, w, h, sandK);
  for (let i = 0; i < (w * h) / 70; i++) {
    const sx = x + Math.floor(hash(seed, i, 11) * w);
    const sy = y + Math.floor(hash(seed, i, 12) * h);
    c.px(sx, sy, hash(seed, i, 13) < 0.8 ? gritK : wetK);
  }
  const yW = beachY(y, h, level);
  // swash: the lip runs up the sand and back on a 4 s cycle; wet band behind it
  const sw = Math.sin((t * Math.PI * 2) / 4 + hash(seed, 3) * 6);
  const run = Math.round(1 + sw * 1.5);
  c.rect(x, yW, w, 3 + Math.max(0, run) + 2, wetK);
  c.opacity(0.5).rect(x, yW + 5 + Math.max(0, run), w, 2, wetK);
  if (yW > y) water(c, x, y, w, yW - y + 1, { t, seed, glare, ...(night ? { glareKey: "l" } : {}), ...waterKeys });
  for (let xx = x; xx < x + w; xx++) {
    const u = (xx - x) / 9;
    const sc = Math.round(Math.sin(u * 1.3 + hash(seed, Math.floor(u)) * 3 + t * 0.6) * 1.2 + run);
    c.rect(xx, yW, 1, Math.max(1, sc + 1), waterKeys.key ?? "S");
    c.px(xx, yW + Math.max(0, sc + 1), foam);
    if (hash(seed, xx, 7) < 0.35) c.px(xx, yW + Math.max(0, sc), "h");
  }
  const lay = beachLayout({ x, y, w, h, n, rows: R, level, usualLine, heights, lift, seed, margin });
  const order = lay.slice().sort((a, b) => a.y - b.y || a.i - b.i);
  for (const b of order) {
    const o = { ...boat, ...(boats[b.i] || {}) };
    const af = o.afloat ?? b.afloat;
    const r = sailBoat(c, b.x, b.y, { size, t, seed: seed * 1000 + b.i, phase: b.x * 0.09 + b.row * 0.8, facing: hash(seed, b.i, 5) < 0.5 ? 1 : -1, rim: night ? "h" : "W", ...o, afloat: af });
    b.top = r.top;
  }
  return Object.assign(lay, { waterline: yW });
}

meta.push(
  { name: "sea.sailBoat", tags: ["sea", "boat", "sail", "toy", "data", "tide"], params: { sail: "key", sailShade: "key", shape: "tri | square | diamond", letter: "string (medium+)", size: "small | medium | hero", tip: "0-1 (3 drawings)", fold: "0-1", afloat: "bool", facing: "1 | -1", crew: "bool", t: "s", seed: "int", keys: "hull hullShade rim ink mast water crest shadow letterKey" },
    demo: { w: 300, h: 100, draw: (g, t) => {
      g.rect(0, 0, 300, 56, "S");
      g.rect(0, 56, 300, 44, "T");
      const A = { sail: "O", sailShade: "o", letter: "A" };
      const B = { sail: "C", sailShade: "i", letter: "B" };
      sailBoat(g, 10, 30, { ...A, shape: "diamond", t });
      sailBoat(g, 20, 30, { ...B, shape: "square", t, seed: 2 });
      sailBoat(g, 30, 30, { ...A, t, seed: 3 });
      sailBoat(g, 58, 38, { ...B, size: "medium", t });
      sailBoat(g, 84, 38, { ...A, size: "medium", t, facing: -1 });
      sailBoat(g, 140, 46, { ...B, size: "hero", t });
      const tip = Math.min(1, (t % 1.5) / 1.2);
      sailBoat(g, 14, 88, { ...A, tip, afloat: false, t });
      sailBoat(g, 50, 90, { ...B, size: "medium", tip, afloat: false, t });
      sailBoat(g, 90, 90, { ...A, size: "medium", fold: Math.min(1, t % 1.5), afloat: false, t });
      sailBoat(g, 230, 94, { ...A, size: "hero", tip, afloat: false, t });
    } } },
  { name: "sea.sailBeach", tags: ["sea", "beach", "tide", "boats", "data", "night", "day"], params: { x: "px", y: "horizon y", w: "px", h: "px", level: "tide 0-1 (beach coordinate)", light: "moon | sun", glare: "x | null", n: "boats", rows: "n", usualLine: "0-1", heights: "[p]", lift: "[dp]", boats: "[{ sail, sailShade, shape, letter, tip, fold, afloat }]", boat: "defaults", size: "small | medium", t: "s", seed: "int", keys: "sand grit wet foam waterKeys" },
    demo: { w: 300, h: 150, draw: (g, t) => {
      g.rect(0, 0, 300, 56, "N");
      g.ellipse(230, 22, 11, 11, "n");
      g.ellipse(230, 22, 8, 8, "W");
      const n = 120;
      const surge = 0.5 + 0.5 * Math.sin(t * 1.3);
      const boats = Array.from({ length: n }, (_, i) => (i < 56 ? { sail: "C", sailShade: "i", shape: "square" } : { sail: "O", sailShade: "o", shape: "diamond" }));
      const lift = Array.from({ length: n }, (_, i) => (i < 56 && hash(3, i) < 0.4 ? surge * 0.3 : 0));
      sailBeach(g, { y: 56, h: 94, n, rows: 5, level: 0.45 + 0.3 * surge, boats, lift, t, glare: 230 });
      lighthouse(g, 20, 58, { h: 30, t });
    } } },
  { name: "sea.sailBeach sun", tags: ["sea", "beach", "day"], params: { light: "sun" },
    demo: { w: 300, h: 120, draw: (g, t) => {
      g.rect(0, 0, 300, 40, "B");
      const boats = Array.from({ length: 20 }, (_, i) => (i < 10 ? { sail: "C", sailShade: "i", letter: "B" } : { sail: "O", sailShade: "o", letter: "A" }));
      sailBeach(g, { y: 40, h: 80, n: 20, rows: 2, level: 0.35 + 0.2 * Math.sin(t * 1.5), light: "sun", size: "medium", boats, t, glare: 150, margin: 14 });
      crab(g, 260, 112, { walk: (t * 10) % 20, t });
    } } },
  { name: "sea.harbourWall", tags: ["sea", "harbour", "pier", "tide", "gauge"], params: { x: "centre px", y: "horizon y", h: "px", wTop: "px", wBot: "px", level: "0-1 (gauge water)", mark: "0-1", markLabel: "string", markLit: "0-1", label: "string", tick: "px", gulls: "n", keys: "stone stoneShade lit ink staff waterKey accent plateInk" },
    demo: { w: 160, h: 150, draw: (g, t) => {
      g.rect(0, 0, 160, 20, "N");
      water(g, 0, 20, 160, 70, { t });
      g.rect(0, 90, 160, 60, "T");
      const lv = 0.5 + 0.45 * Math.sin(t * 1.2);
      harbourWall(g, 70, 20, { h: 130, t, level: lv, mark: 0.75, markLit: lv > 0.75 ? 1 : 0 });
    } } },
  { name: "sea.lighthouse", tags: ["sea", "lighthouse", "night", "light"], params: { x: "foot centre", y: "foot y", h: "px", lit: "bool", beam: "bool", period: "s", reach: "px", keys: "paint band shade ink lamp beamKey roof rock" },
    demo: { w: 200, h: 70, draw: (g, t) => {
      g.rect(0, 0, 200, 70, "N");
      g.rect(0, 58, 200, 12, "s");
      lighthouse(g, 100, 60, { h: 44, t: t * 4 });
    } } },
  { name: "sea.crab", tags: ["sea", "beach", "critter"], params: { x: "px", y: "feet y", walk: "px travelled", snap: "bool", facing: "1 | -1", keys: "key shade ink" },
    demo: { w: 60, h: 20, draw: (g, t) => (g.rect(0, 0, 60, 20, "T"), crab(g, 14, 14, { walk: (t * 16) % 32, t })) } },
);

// ---------------------------------------------------------------------------
// The voter wave (added 2026-11, g4 of the midterms film; general): a breaking
// wave whose crest is a row of tiny people holding hands, and which can
// freeze and turn out to be made of people all the way down.

const VW_CLOTHES = ["p", "q", "P", "D", "m", "b", "T", "z", "W", "d"];
const VW_HAIR = ["K", "d", "D", "a", "m", "W", "y"];
const VW_SKINS = ["1", "2", "3", "4"];

/**
 * One tiny standing person (3 px wide, 7 px tall), feet on (x, y).
 * arms "down" | "up" (both hands raised) | "link" (hands out sideways at
 * shoulder height, to hold the neighbours'); lean -1..1 shifts the head and
 * shoulders 1 px; walk (px travelled) scissors the legs; keys from `look`
 * { coat, hair, skin, legs } (callers pick neutral keys). Returns the head [x, y].
 */
export function tinyVoter(g, x, y, { look = {}, arms = "down", lean = 0, walk = null, seed = 1 } = {}) {
  const X = Math.round(x);
  const Y = Math.round(y);
  const coat = look.coat ?? VW_CLOTHES[Math.floor(hash(seed, 1) * VW_CLOTHES.length)];
  const hair = look.hair ?? VW_HAIR[Math.floor(hash(seed, 2) * VW_HAIR.length)];
  const skin = look.skin ?? VW_SKINS[Math.floor(hash(seed, 3) * VW_SKINS.length)];
  const legs = look.legs ?? "a";
  const L = Math.round(Math.max(-1, Math.min(1, lean)));
  // legs (rows y-1, y-2)
  const st = walk == null ? 0 : Math.floor(Math.abs(walk) / 2) % 2;
  g.px(X - 1 + (st ? 1 : 0), Y - 1, legs);
  g.px(X + 1 - (st ? 1 : 0), Y - 1, legs);
  g.px(X, Y - 2, legs);
  // body (rows y-4, y-3)
  g.rect(X - 1 + (L > 0 ? 1 : 0) - (L < 0 ? 1 : 0) * 0, Y - 4, 3, 2, coat);
  // head (rows y-6 hair, y-5 face)
  const hx = X + L;
  g.px(hx, Y - 6, hair);
  g.px(hx, Y - 5, skin);
  if (arms === "up") {
    g.px(X - 2 + L, Y - 5, skin);
    g.px(X + 2 + L, Y - 5, skin);
    g.px(X - 2 + L, Y - 4, coat);
    g.px(X + 2 + L, Y - 4, coat);
  } else if (arms === "link") {
    g.px(X - 2 + L, Y - 4, skin);
    g.px(X + 2 + L, Y - 4, skin);
  }
  return [hx, Y - 6];
}

const vwSmooth = (v) => {
  const c = Math.max(0, Math.min(1, v));
  return c * c * (3 - 2 * c);
};

/**
 * A breaking wave made of voters, side view, travelling `dir` (1 = to the
 * right). (x, y): the foot of the wave face on the sand line; the swell
 * runs back `w` px behind it and rises `h` px. curl 0-1 rolls the lip over
 * into a barrel; crest: a row of tiny people (tinyVoter) standing on the
 * water surface holding hands, leaning `lean` (-1..1, toward dir when
 * positive) with their arms up when `cheer` > 0.5. freeze 0-1: the water
 * goes glassy (0-0.5: an ice sheen spreads from the crest), then the body
 * of the wave turns out to be packed people (0.5-1: revealed by an ordered
 * dither). view "front": a band seen from the beach instead (x..x+w at the
 * crest line y, h px of falling water and foam below it, the crest row of
 * people along the top). Keys: water deep foam crest ice iceLight, people
 * keys clothes hair skins (lists). Returns { crest: [[x, y], ...] (people
 * on the crest), cells: [[x, y], ...] (the people packed inside, feet
 * points; drawn when freeze > 0.5), lip: [x, y] }.
 */
export function voterWave(g, x, y, {
  w = 260, h = 90, curl = 1, dir = 1, lean = 0, cheer = 0, freeze = 0, t = 0, seed = 1, view = "side",
  water: waterKey = "S", deep = "s", foam = "W", crest: crestKey = "h", ice = "h", iceLight = "W",
  clothes = VW_CLOTHES, hair = VW_HAIR, skins = VW_SKINS, spacing = 4,
} = {}) {
  const X = Math.round(x);
  const Y = Math.round(y);
  const fz = Math.max(0, Math.min(1, freeze));
  const look = (i) => ({
    coat: clothes[Math.floor(hash(seed, i, 1) * clothes.length)],
    hair: hair[Math.floor(hash(seed, i, 2) * hair.length)],
    skin: skins[Math.floor(hash(seed, i, 3) * skins.length)],
  });
  const n10 = step(t, 10);
  const iceShare = Math.min(1, fz * 2);
  const out = { crest: [], cells: [], lip: [X, Y - h] };
  if (view === "front") {
    // a long breaking band: green-glass face, then a foam fall, then the run-up
    const W = Math.round(w);
    for (let i = 0; i < W; i++) {
      const wob = Math.round(Math.sin((i + n10 * 2) * 0.21 + seed) * 1.5);
      const top = Y + wob;
      g.rect(X + i, top, 1, h, waterKey);
      g.rect(X + i, top, 1, Math.max(1, Math.round(h * 0.35)), deep);
      const fy = top + Math.round(h * 0.55) + (hash(seed, i, n10) < 0.3 ? 1 : 0);
      g.rect(X + i, fy, 1, h - (fy - top), foam);
      if (hash(seed, i, 7) < 0.4) g.px(X + i, fy - 1, crestKey);
    }
    if (iceShare > 0) {
      const ig = g.opacity(iceShare);
      ig.rect(X, Y - 1, W, h + 2, ice);
      for (let i = 0; i < W; i += 7) ig.line(X + i, Y + h - 2, X + i + 4, Y + 1, iceLight);
    }
    for (let i = 0, k = 0; i < W - 2; i += spacing, k++) {
      const wob = Math.round(Math.sin((i + n10 * 2) * 0.21 + seed) * 1.5);
      const px = X + 1 + i;
      const py = Y + wob;
      tinyVoter(g, px, py, { look: look(k), arms: cheer > 0.5 ? "up" : "link", lean: dir * lean, seed: seed * 97 + k });
      out.crest.push([px, py]);
    }
    if (fz > 0.5) {
      const rows = Math.max(1, Math.floor((h - 2) / 8));
      const pg = g.opacity((fz - 0.5) * 2);
      for (let r = 0; r < rows; r++)
        for (let i = (r % 2) * 2, k = 0; i < W - 2; i += spacing, k++) {
          const px = X + 1 + i;
          const py = Y + 9 + r * 8;
          tinyVoter(pg, px, py, { look: look(1000 + r * 400 + k), arms: "link", seed: seed * 31 + r * 400 + k });
          out.cells.push([px, py]);
        }
    }
    return out;
  }
  // ---- side view ----
  const H = Math.max(8, Math.round(h));
  const W = Math.max(H, Math.round(w));
  const r = Math.max(4, Math.round(H * 0.3 * (0.4 + 0.6 * curl)));
  const crestX = X - Math.round(dir * r * 0.4);
  const surf = []; // surface y per column offset (back -> face)
  // body columns: a long back slope that steepens into the face at X
  for (let k = 0; k <= W; k++) {
    const s = k / W; // 0 back, 1 face
    const hh = Math.round(H * Math.pow(vwSmooth(s * 1.08), 1.6));
    const cx = X - dir * (W - k);
    const wob = Math.round(Math.sin((k + n10 * 1.5) * 0.3 + seed) * (s < 0.9 ? 1 : 0));
    const top = Y - hh + wob;
    surf.push([cx, top]);
    g.rect(cx, top, 1, Y - top, waterKey);
    // deeper water low in the body, a lit band near the surface
    g.rect(cx, top + 3, 1, Math.max(0, Math.round((Y - top) * 0.45)), deep);
    if (hash(seed, k, n10) < 0.25) g.px(cx, top + 1, crestKey);
  }
  // the face under the lip: concave, steep at the crest, flat at the foot
  const F = Math.round(r * 1.5);
  for (let d = 1; d <= F; d++) {
    const hh = Math.round(H * Math.pow(1 - d / (F + 1), 2.2));
    const cx = X + dir * d;
    g.rect(cx, Y - hh, 1, hh, waterKey);
    g.rect(cx, Y - hh + 2, 1, Math.max(0, Math.round(hh * 0.4)), deep);
    surf.push([cx, Y - hh]);
  }
  // the lip: a thick arc rolling over in front of the face
  const C = [crestX, Y - H + r];
  const sweep = (220 * curl * Math.PI) / 180;
  const N = Math.max(8, Math.round(r * 4));
  let tip = [crestX, Y - H];
  for (let j = 0; j <= N; j++) {
    const a = -Math.PI / 2 + (sweep * j) / N;
    const px = C[0] + dir * Math.cos(a) * r;
    const py = C[1] + Math.sin(a) * r;
    const th = Math.max(1, Math.round(r * 0.55 * (1 - (j / N) * 0.7)));
    g.ellipse(Math.round(px), Math.round(py), th, th, waterKey);
    tip = [Math.round(px), Math.round(py)];
  }
  // the barrel under the lip
  if (curl > 0.35) g.ellipse(Math.round(C[0] + dir * r * 0.15), Math.round(C[1] + r * 0.2), Math.max(1, Math.round(r * 0.45)), Math.max(1, Math.round(r * 0.5)), deep);
  // foam where the lip comes down, and the run-up on the sand
  for (let j = 0; j < 9; j++) {
    const fx = tip[0] + dir * Math.round((hash(seed, j, n10) - 0.3) * r);
    const fy = Math.min(Y - 1, tip[1] + Math.round(hash(seed, j, n10, 2) * 4));
    g.ellipse(fx, fy, 2, 1, foam);
  }
  const runL = Math.round(r * 1.2);
  g.rect(dir > 0 ? X + F : X - F - runL, Y - 1, runL, 1, foam);
  if (step(t, 6) % 2) g.px(X + dir * (F + runL), Y - 1, crestKey);
  out.lip = tip;
  // freeze: an ice sheen spreads down from the crest
  if (iceShare > 0) {
    const ig = g.opacity(iceShare);
    for (const [cx, top] of surf) ig.rect(cx, top, 1, Y - top, ice);
    for (let j = 0; j <= N; j++) {
      const a = -Math.PI / 2 + (sweep * j) / N;
      const th = Math.max(1, Math.round(r * 0.55 * (1 - (j / N) * 0.7)));
      ig.ellipse(Math.round(C[0] + dir * Math.cos(a) * r), Math.round(C[1] + Math.sin(a) * r), th, th, ice);
    }
    for (let k = 0; k < surf.length; k += 9) {
      const [cx, top] = surf[k];
      ig.line(cx, Y - 2, cx + dir * 5, Math.max(top + 1, Y - 2 - Math.round((Y - top) * 0.6)), iceLight);
    }
  }
  // packed people inside (revealed by the freeze)
  if (fz > 0.5) {
    const pg = g.opacity((fz - 0.5) * 2);
    let k = 0;
    for (let row = 0; row < 40; row++) {
      const py = Y - 1 - row * 7;
      if (py < Y - H + 4) break;
      for (let i = (row % 2) * 2; i < surf.length; i += spacing) {
        const [cx, top] = surf[Math.min(surf.length - 1, i)];
        if (py - 7 < top + 1) continue;
        tinyVoter(pg, cx, py, { look: look(2000 + k), arms: "link", seed: seed * 53 + k });
        out.cells.push([cx, py]);
        k++;
      }
    }
  }
  // the crest row: people standing on the surface, holding hands
  for (let k = Math.round(W * 0.25), i = 0; k <= W; k += spacing, i++) {
    const [cx, top] = surf[k];
    tinyVoter(g, cx, top, { look: look(i), arms: cheer > 0.5 ? "up" : "link", lean: dir * lean, seed: seed * 97 + i });
    out.crest.push([cx, top]);
  }
  for (let j = 0, i = 500; j <= N * 0.45; j += 2, i++) {
    const a = -Math.PI / 2 + (sweep * j) / N;
    const th = Math.max(1, Math.round(r * 0.55 * (1 - (j / N) * 0.7)));
    const px = Math.round(C[0] + dir * Math.cos(a) * r);
    const py = Math.round(C[1] + Math.sin(a) * r) - th + 1;
    if (Math.sin(a) > -0.2) break;
    tinyVoter(g, px, py, { look: look(i), arms: cheer > 0.5 ? "up" : "link", lean: dir * (lean + 0.6), seed: seed * 97 + i });
    out.crest.push([px, py]);
  }
  return out;
}

meta.push(
  { name: "sea.voterWave", tags: ["sea", "wave", "people", "crowd", "tide", "freeze"], params: { x: "face foot x", y: "sand line y", w: "px back", h: "px", curl: "0-1", dir: "1 | -1", lean: "-1..1", cheer: "0-1", freeze: "0-1 (ice, then people)", view: "side | front", spacing: "px", keys: "water deep foam crest ice iceLight; clothes hair skins (lists)" },
    demo: { w: 300, h: 110, draw: (g, t) => {
      g.rect(0, 0, 300, 60, "N");
      g.rect(0, 60, 300, 50, "T");
      const u = (t % 2) / 2;
      voterWave(g, 120 + Math.round(u * 40), 96, { w: 110, h: 64, curl: Math.min(1, u * 1.5), lean: u, t, seed: 3 });
      voterWave(g, 196, 70, { view: "front", w: 100, h: 14, t, seed: 4, freeze: Math.max(0, (t % 2) - 0.6) });
      tinyVoter(g, 280, 100, { arms: "up", seed: 5 });
      tinyVoter(g, 286, 100, { walk: t * 10, seed: 6 });
    } } },
  { name: "sea.voterWave freeze", tags: ["sea", "wave", "people", "freeze"], params: { freeze: "0-1" },
    demo: { w: 240, h: 100, draw: (g, t) => {
      g.rect(0, 0, 240, 50, "N");
      g.rect(0, 50, 240, 50, "T");
      voterWave(g, 150, 92, { w: 130, h: 70, curl: 0.8, t, seed: 3, freeze: Math.min(1, t) });
    } } },
);
