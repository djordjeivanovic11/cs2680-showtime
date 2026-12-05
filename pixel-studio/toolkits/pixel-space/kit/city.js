// Night city props, ported from Pixel Quest and made time-aware: windows
// switch on and off on staggered schedules, TVs flicker, lamps buzz, LED
// signs scroll. Coordinates are whole logical pixels.

import { rng, hash } from "../runtime/rng.js";
import { step } from "../runtime/clock.js";

/** Far silhouettes (no windows), for a slow parallax layer. */
export function skylineFar(g, { t = 0, seed = 11, baseY = 190, x0 = -10, width = g.width + 20 } = {}) {
  const r = rng(seed);
  for (let x = x0; x < x0 + width; ) {
    const w = 18 + Math.floor(r() * 26);
    const top = baseY - 60 - Math.floor(r() * 70);
    g.rect(x, top, w, baseY - top, "n");
    if (r() < 0.3) g.rect(x + Math.floor(w / 2), top - 8, 1, 8, "n");
    if (r() < 0.15) {
      // Aircraft warning light on a mast, blinking on its own phase.
      g.rect(x + Math.floor(w / 2), top - 8, 1, 8, "n");
      if ((step(t, 1.2) + Math.floor(hash(seed, x) * 2)) % 2 === 0) g.px(x + Math.floor(w / 2), top - 9, "R");
    }
    x += w;
  }
}

/**
 * Near buildings with window grids. Each window has a base state from the
 * seed and flips on a private schedule (period 10-30 s), so a handful of
 * windows change every second across a wide skyline. ~3% are TVs.
 * windowKeys (optional) recolours the windows: { bright, dim, glow, off, tv,
 * tvShade }, defaults Y y l n C i (WINDOW_KEYS). A film whose data keys must
 * stay off the set passes e.g. { tv: "p", tvShade: "q" } (role-key hygiene).
 */
export const WINDOW_KEYS = Object.freeze({ bright: "Y", dim: "y", glow: "l", off: "n", tv: "C", tvShade: "i" });
export function skylineNear(g, { t = 0, seed = 21, baseY = 190, x0 = -6, width = g.width + 12, skip = null, lit = 0.42, windowKeys = null } = {}) {
  const WK = windowKeys ? { ...WINDOW_KEYS, ...windowKeys } : WINDOW_KEYS;
  const r = rng(seed);
  for (let x = x0; x < x0 + width; ) {
    const w = 34 + Math.floor(r() * 40);
    const top = baseY - 34 - Math.floor(r() * 74);
    g.rect(x, top, w, baseY - top, "u");
    g.rect(x, top, w, 1, "v");
    g.rect(x, top, 1, baseY - top, "v");
    g.rect(x + 2, top - 3, w - 4, 3, "u");
    g.rect(x + 2, top - 3, w - 4, 1, "v");
    if (r() < 0.35) {
      // Rooftop water tank or vent.
      const tx = x + 4 + Math.floor(r() * (w - 14));
      g.rect(tx, top - 9, 7, 6, "u");
      g.rect(tx, top - 9, 7, 1, "v");
      g.rect(tx + 1, top - 3, 1, 3, "u");
      g.rect(tx + 5, top - 3, 1, 3, "u");
    }
    for (let wy = top + 6; wy < baseY - 10; wy += 9) {
      for (let wx = x + 5; wx + 4 < x + w - 3; wx += 8) {
        const roll = r();
        if (skip && skip(wx, wy)) continue;
        const period = 10 + hash(seed, wx, wy, 1) * 20;
        const phase = hash(seed, wx, wy, 2) * period;
        const flipped = hash(seed, wx, wy, Math.floor((t + phase) / period)) < 0.08;
        let on = roll < lit;
        if (flipped) on = !on;
        const tv = hash(seed, wx, wy, 3) < 0.03;
        if (on && tv) {
          const k = hash(seed, wx, wy, step(t, 6)) < 0.5;
          g.rect(wx, wy, 4, 5, k ? WK.tvShade : WK.tv);
          g.rect(wx, wy + 4, 4, 1, WK.tvShade);
        } else if (on) {
          const bright = roll < lit * 0.43;
          g.rect(wx, wy, 4, 5, bright ? WK.bright : WK.dim);
          if (bright) g.rect(wx, wy, 4, 1, WK.glow);
        } else {
          g.rect(wx, wy, 4, 5, WK.off);
        }
      }
    }
    x += w + Math.floor(r() * 4);
  }
}

/** Road from y0 to y1 with dashed centre line and kerb. */
export function road(g, y0, y1, { x0 = 0, width = g.width } = {}) {
  g.rect(x0, y0 - 6, width, 6, "c");
  g.rect(x0, y0 - 6, width, 1, "m");
  g.rect(x0, y0, width, y1 - y0, "a");
  g.dither(x0, y0, width, 2, "a", "K");
  const mid = Math.round((y0 + y1) / 2);
  for (let x = x0 + 4 - (x0 % 24); x < x0 + width; x += 24) g.rect(x, mid, 12, 1, "y");
}

/** Near sidewalk with tile joints from y0 down to y1. */
export function sidewalk(g, y0, { x0 = 0, width = g.width, y1 = g.height } = {}) {
  g.rect(x0, y0, width, y1 - y0, "c");
  g.rect(x0, y0, width, 1, "w");
  g.rect(x0, y0 + 1, width, 2, "m");
  for (let x = x0 - (x0 % 24); x < x0 + width; x += 24) g.rect(x, y0 + 3, 1, y1 - y0 - 3, "a");
  g.rect(x0, y0 + 14, width, 1, "a");
}

/** Manhole cover in perspective on the road surface. */
export function manhole(g, x, y) {
  g.ellipse(x, y, 9, 2.5, "K");
  g.ellipse(x, y, 8, 2, "c");
  g.rect(x - 5, y, 11, 1, "a");
}

/**
 * Street lamp: a dithered glow around the head and a half-tone pool on the
 * ground. The cone between them is only a faint haze (one cool pixel in
 * sixteen, thinning out toward the ground): a bright dotted cone reads as a
 * Christmas tree. flicker: true makes it buzz (brief dim frames, 15 fps step).
 */
export function lamp(g, x, baseY, { height = 84, poolTo = null, t = 0, flicker = false, seed = 1 } = {}) {
  const top = baseY - height;
  const dim = flicker && hash(seed, step(t, 15)) < 0.07;
  const hx = x + 10;
  const hy = top + 5;
  if (!dim) {
    if (poolTo) {
      for (let y = top + 10; y < poolTo - 6; y += 4) {
        const f = (y - top) / (poolTo - top);
        const half = Math.floor((y - top) * 0.3);
        for (let px = hx - half; px < hx + half; px += 4) {
          if (hash(seed, px, y) < 0.75 - f * 0.55) g.px(px + ((y / 4) % 2) * 2, y, "v");
        }
      }
      g.ditherEllipse(hx, poolTo, 36, 4, "u");
      g.ditherEllipse(hx, poolTo, 26, 3, "y");
    }
    g.ditherEllipse(hx, hy + 1, 9, 6, "u");
  }
  g.rect(x - 1, top, 3, height, "K");
  g.rect(x, top, 1, height, "m");
  g.rect(x - 3, baseY - 3, 7, 3, "K");
  g.rect(x, top, 10, 2, "K");
  g.rect(x + 6, top + 1, 9, 4, "K");
  g.rect(x + 7, top + 2, 7, 2, "w");
  g.rect(x + 7, top + 4, 7, 2, dim ? "y" : "Y");
  if (!dim) g.rect(x + 8, top + 6, 5, 1, "l");
}

/** Bus stop flag on a pole; base at (x, baseY). */
export function stopPole(g, x, baseY, { height = 100 } = {}) {
  const top = baseY - height;
  g.rect(x - 1, top, 3, height, "K");
  g.rect(x, top, 1, height, "w");
  g.box(x - 7, top - 2, 16, 15, { fill: "G", border: "K" });
  g.rect(x - 6, top - 1, 14, 1, "L");
  g.rect(x - 4, top + 2, 10, 6, "W");
  g.rect(x - 3, top + 3, 8, 2, "t");
  g.rect(x - 3, top + 8, 2, 2, "K");
  g.rect(x + 3, top + 8, 2, 2, "K");
}

/** Open bus shelter frame (roof, posts, glass glints, bench). */
export function shelter(g, x, roofY, groundY, { w = 104 } = {}) {
  g.rect(x - 4, roofY, w + 8, 7, "K");
  g.rect(x - 3, roofY + 1, w + 6, 2, "w");
  g.rect(x - 3, roofY + 3, w + 6, 3, "m");
  g.rect(x + 2, roofY + 7, w - 4, 1, "l");
  for (const px of [x + 2, x + w - 5]) {
    g.rect(px, roofY + 7, 4, groundY - roofY - 7, "K");
    g.rect(px + 1, roofY + 7, 2, groundY - roofY - 7, "m");
  }
  // Back glass: only glints, so vehicles behind still read.
  const hgt = groundY - roofY;
  g.rect(x + 6, roofY + 9, w - 12, 1, "v");
  for (const f of [0.1, 0.16, 0.66]) {
    const gx = Math.round(x + w * f);
    g.line(gx, roofY + Math.round(hgt * 0.62), gx + Math.round(hgt * 0.18), roofY + 14, "v");
  }
  const bw = Math.min(36, Math.round(w * 0.38));
  g.rect(x + 8, groundY - 12, bw, 3, "K");
  g.rect(x + 9, groundY - 11, bw - 2, 1, "D");
  g.rect(x + 10, groundY - 9, 2, 9, "K");
  g.rect(x + bw + 4, groundY - 9, 2, 9, "K");
}

/** Lightbox frame (metal, lit edge) around an inner map area (x+4, y+4, w-8, h-8). */
export function lightbox(g, x, y, w, h) {
  g.rect(x, y, w, h, "K");
  g.rect(x + 1, y + 1, w - 2, h - 2, "m");
  g.rect(x + 1, y + 1, w - 2, 1, "w");
  g.rect(x + 3, y + 3, w - 6, h - 6, "K");
  g.rect(x + 4, y + 4, w - 8, h - 8, "M");
}

/**
 * LED ticker: scrolling dot-matrix text in a dark strip, stepped at 12 fps.
 * Clipped to its strip; the text loops with a gap.
 */
export function ledTicker(g, x, y, w, text, { t = 0, speed = 12, color = "O", font = "silkscreen" } = {}) {
  g.rect(x, y, w, 9, "K");
  const strip = g.clip(x + 1, y + 1, w - 2, 7);
  const m = g.measure(text, { font });
  const loop = m.w + 24;
  const off = Math.floor((step(t, 12) * speed) / 12) % loop;
  for (const k of [0, 1]) strip.text(text, x + w - off + k * loop - loop + 2, y + 1, { font, color });
  // Unlit LED grid between the letters.
  for (let gx = x + 1; gx < x + w - 1; gx += 2) g.px(gx, y + 8, "a");
}

/** Marquee billboard with chasing bulbs (8 fps step). */
export function marquee(g, x, y, w, h, { t = 0 } = {}) {
  g.rect(x, y, w, h, "K");
  g.rect(x + 1, y + 1, w - 2, h - 2, "d");
  g.rect(x + 1, y + 1, w - 2, 1, "D");
  g.rect(x + 7, y + 7, w - 14, h - 14, "K");
  const tick = step(t, 8);
  let n = 0;
  const bulb = (bx, by) => {
    const on = (n + tick) % 3 !== 0;
    g.rect(bx, by, 3, 3, on ? "Y" : "y");
    if (on) g.px(bx, by, "l");
    n++;
  };
  for (let bx = x + 3; bx < x + w - 4; bx += 7) bulb(bx, y + 2);
  for (let by = y + 9; by < y + h - 8; by += 7) bulb(x + w - 5, by);
  for (let bx = x + w - 5 - ((w - 8) % 7); bx >= x + 3; bx -= 7) bulb(bx, y + h - 5);
  for (let by = y + h - 12; by >= y + 9; by -= 7) bulb(x + 2, by);
}

/** Pixel arrow along a straight segment with a head at the end. */
export function arrow(g, x0, y0, x1, y1, key = "Y") {
  g.line(x0, y0, x1, y1, key);
  const ang = Math.atan2(y1 - y0, x1 - x0);
  for (const s of [-1, 1]) {
    const a = ang + Math.PI + s * 0.6;
    g.line(x1, y1, x1 + Math.cos(a) * 4, y1 + Math.sin(a) * 4, key);
  }
}

// meta: catalogue for the kit gallery (toolkits/pixel-space/tools/kitsheet.mjs); `demo` is
// one small cell showing the asset with its default params at time t.
export const meta = [
  { name: "city.skylineFar", tags: ["city", "night", "skyline", "parallax"], params: { t: "s", seed: "int", baseY: "y" },
    demo: { w: 240, h: 100, draw: (g, t) => skylineFar(g, { t, baseY: 100 }) } },
  { name: "city.skylineNear", tags: ["city", "night", "skyline", "windows"], params: { t: "s", seed: "int", baseY: "y", lit: "0-1", windowKeys: "{ bright, dim, glow, off, tv, tvShade } keys (default Y y l n C i)" },
    demo: { w: 240, h: 110, draw: (g, t) => skylineNear(g, { t, baseY: 110 }) } },
  { name: "city.skylineNear.windowKeys", tags: ["city", "night", "skyline", "windows", "role-keys"], params: { windowKeys: "{ tv: 'p', tvShade: 'q' }: no data keys in the windows" },
    demo: { w: 240, h: 110, draw: (g, t) => skylineNear(g, { t, baseY: 110, lit: 0.6, windowKeys: { tv: "p", tvShade: "q" } }) } },
  { name: "city.road", tags: ["city", "street"], params: { y0: "y", y1: "y" }, demo: { w: 160, h: 40, draw: (g) => road(g, 0, 40) } },
  { name: "city.sidewalk", tags: ["city", "street"], params: { y0: "y" }, demo: { w: 160, h: 30, draw: (g) => sidewalk(g, 0) } },
  { name: "city.manhole", tags: ["city", "street"], params: { x: "px", y: "px" }, demo: { w: 48, h: 24, draw: (g) => (road(g, 0, 24), manhole(g, 24, 12)) } },
  { name: "city.lamp", tags: ["city", "light", "street"], params: { height: "px", poolTo: "y", t: "s", flicker: "bool" },
    demo: { w: 80, h: 110, draw: (g, t) => (g.rect(0, 0, 80, 110, "N"), sidewalk(g, 100), lamp(g, 40, 104, { t, poolTo: 104 })) } },
  { name: "city.stopPole", tags: ["city", "transit"], params: { height: "px" }, demo: { w: 48, h: 110, draw: (g) => stopPole(g, 24, 106) } },
  { name: "city.shelter", tags: ["city", "transit"], params: { w: "px" }, demo: { w: 120, h: 96, draw: (g) => shelter(g, 8, 8, 90) } },
  { name: "city.lightbox", tags: ["city", "info", "map"], params: { w: "px", h: "px" }, demo: { w: 100, h: 70, draw: (g) => lightbox(g, 2, 2, 96, 66) } },
  { name: "city.ledTicker", tags: ["info", "sign", "text"], params: { text: "string", t: "s", speed: "px/s" },
    demo: { w: 140, h: 20, draw: (g, t) => ledTicker(g, 2, 2, 136, "NEXT STOP IN 2 MIN", { t }) } },
  { name: "city.marquee", tags: ["city", "sign", "light"], params: { t: "s" }, demo: { w: 100, h: 44, draw: (g, t) => marquee(g, 2, 2, 96, 40, { t }) } },
  { name: "city.arrow", tags: ["info", "diagram"], params: { key: "palette key" }, demo: { w: 80, h: 40, draw: (g) => arrow(g, 6, 32, 72, 8) } },
];

// ---------------------------------------------------------------------------
// Cut-away building (appended, 2026-11): a model building on a plinth with
// its front wall removed, for dollhouse views of any institution.

/**
 * A cut-away building on a plinth, front wall removed: wings of rooms in a
 * marble frame (cut walls and floor slabs), a balustraded roofline with
 * optional pediments, a raised centre block carrying an optional dome (a
 * colonnaded drum with a lit window, an attic, a ribbed cupola, a lantern
 * and a flagpole), the plinth with a plaque, and a basement strip cut
 * through the base board below it. (x, y) is the building's top-left; it is
 * w x h with the plinth and basement below y + h.
 *
 *   wings      [{ w, rooms: [{ id, h, columns, kind }], pediment, roof }]
 *              left to right; widths sum to w. A room without h takes what
 *              is left of its wing; rooms stack top to bottom. columns: n
 *              thin front columns (an arcade); kind "shaft" = an unlit void.
 *   roomsTop   y offset (from y) of the wings' balustrade top
 *   centre     { w, attic } the raised centre block under the dome
 *   dome       null | { w, drumH, window: { w, h }, columns, cupolaH,
 *              cupolaW, ribs, lantern: { w, h }, flag, rim } (rim: the cool
 *              rim-light key on the dome's left edge)
 *   plinth     null | { h, over, plaque, key }
 *   basement   null | { h, lit: 0-1, draw(g, rect, t) }
 *   lit        0-1, or { [roomId]: 0-1 }: the rooms' warm light
 *   interior   (g, room, t) => {} draws a room's contents (after its shell,
 *              before the frame), room = { id, x, y, w, h, lit }
 *   silhouette (g, parts, t) => {} a one-off overlay (a particular dome
 *              profile, a portico) drawn last, with parts as returned
 *   keys       { marble, shade, ink, wall, wallLit, floor, trim } (default
 *              marble W / w; a film's hero building passes its hero keys)
 * Returns { rooms: { id: rect }, dome, drum, window, lantern, flag: { x,
 * y0, y1 }, plinth, plaque, basement, bbox }. Idle life: lantern and drum
 * window flicker a ramp step, lit attic windows blink on long schedules.
 */
export function cutawayHouse(g, x, y, opts = {}) {
  const {
    w = 416,
    h = 196,
    roomsTop = 80,
    wall = 4,
    slab = 4,
    wings = [
      { w: 188, rooms: [{ id: "left" }], pediment: true },
      { w: 40, rooms: [{ id: "centre", kind: "shaft" }] },
      { w: 188, rooms: [{ id: "upper", h: 62 }, { id: "lower", columns: 7 }], pediment: true },
    ],
    centre = { w: 136, attic: 10 },
    dome = {},
    plinth = {},
    basement = {},
    lit = 1,
    interior = null,
    silhouette = null,
    keys = {},
    t = 0,
    seed = 3,
  } = opts;
  const K = { marble: "W", shade: "w", ink: "K", wall: "u", wallLit: "v", floor: "d", trim: "D", ...keys };
  x = Math.round(x);
  y = Math.round(y);
  const cx = x + Math.round(w / 2);
  const Yw = y + roomsTop; // balustrade top
  const Yc = Yw + 8; // ceiling slab top (after balustrade 5 + cornice 3)
  const Y0 = Yc + slab; // room interiors start
  const Yb = y + h; // building bottom (top of plinth)
  const litOf = (id) => (typeof lit === "number" ? lit : lit && lit[id] != null ? lit[id] : 1);
  const out = { rooms: {} };

  // ---- dome and centre block (behind the roofline) ----
  if (dome) {
    const D = { w: 112, drumH: 22, window: { w: 66, h: 13 }, columns: 15, cupolaH: 30, cupolaW: 94, ribs: 9, lantern: { w: 14, h: 11 }, flag: 22, rim: "v", ...dome };
    const cw = centre ? centre.w : D.w + 16;
    const attic = centre ? centre.attic : 6;
    // Centre attic block.
    const Ya = Yw - attic;
    g.rect(cx - cw / 2 - 1, Ya - 1, cw + 2, attic + 9, K.ink);
    g.rect(cx - cw / 2, Ya, cw, attic + 8, K.shade);
    g.rect(cx - cw / 2, Ya, cw, 1, K.marble);
    g.rect(cx - cw / 2, Ya + 2, cw, 1, K.marble);
    for (let wx = cx - cw / 2 + 6; wx < cx + cw / 2 - 6; wx += 10) {
      g.rect(wx, Ya + 4, 4, attic - 3, K.ink);
      const on = hash(seed, wx, Math.floor((t + hash(seed, wx) * 20) / 20)) < 0.5;
      g.rect(wx + 1, Ya + 5, 2, attic - 5, on ? "y" : "a");
    }
    // Drum base step.
    const Yd = Ya - D.drumH; // drum top
    g.rect(cx - D.w / 2 - 5, Ya - 3, D.w + 10, 3, K.ink);
    g.rect(cx - D.w / 2 - 4, Ya - 3, D.w + 8, 2, K.marble);
    // Drum wall and colonnade (peristyle).
    g.rect(cx - D.w / 2, Yd, D.w, D.drumH - 3, K.ink);
    g.rect(cx - D.w / 2 + 1, Yd + 3, D.w - 2, D.drumH - 6, "c");
    g.dither(cx - D.w / 2 + 1, Yd + 3, D.w - 2, 2, "a", "c");
    const pitch = (D.w - 4) / (D.columns - 1);
    for (let k = 0; k < D.columns; k++) {
      const px = Math.round(cx - D.w / 2 + 1 + k * pitch);
      // Columns foreshorten toward the drum's edges.
      const edge = Math.abs(k - (D.columns - 1) / 2) / ((D.columns - 1) / 2);
      const cwid = edge > 0.85 ? 1 : 2;
      g.rect(px, Yd + 3, cwid, D.drumH - 6, k < D.columns / 2 ? K.marble : K.shade);
      if (cwid === 2) g.px(px + 1, Yd + 3, K.marble);
    }
    g.rect(cx - D.w / 2 - 2, Yd, D.w + 4, 3, K.ink);
    g.rect(cx - D.w / 2 - 1, Yd, D.w + 2, 2, K.marble);
    g.rect(cx - D.w / 2 - 1, Yd + 2, D.w + 2, 1, K.shade);
    // The window (lit), framed; contents are the caller's (a date drum).
    const WW = D.window.w;
    const WH = D.window.h;
    const wx0 = cx - Math.floor(WW / 2);
    const wy0 = Yd + 3 + Math.floor((D.drumH - 6 - WH) / 2);
    const flick = hash(seed, step(t, 12)) < 0.03;
    g.rect(wx0 - 2, wy0 - 2, WW + 4, WH + 4, K.ink);
    g.rect(wx0 - 1, wy0 - 1, WW + 2, WH + 2, K.shade);
    g.rect(wx0, wy0, WW, WH, flick ? "y" : "Y");
    g.rect(wx0, wy0, WW, 1, "l");
    out.window = { x: wx0, y: wy0, w: WW, h: WH };
    // Attic drum above the colonnade.
    const aw = D.w - 14;
    const Yt = Yd - 8;
    g.rect(cx - aw / 2 - 1, Yt - 1, aw + 2, 9, K.ink);
    g.rect(cx - aw / 2, Yt, aw, 8, K.shade);
    g.rect(cx - aw / 2, Yt, Math.round(aw * 0.45), 8, K.marble);
    g.rect(cx - aw / 2, Yt + 7, aw, 1, K.ink);
    for (let k = 0; k < 9; k++) {
      const px = Math.round(cx - aw / 2 + 5 + (k * (aw - 12)) / 8);
      g.rect(px, Yt + 2, 2, 4, k === 4 ? "y" : "a");
    }
    // Cupola: a tall ellipse cap, lit from the left, ribbed.
    const CW = D.cupolaW;
    const CH = D.cupolaH;
    const Ycb = Yt; // cupola base
    const cup = g.clip(cx - CW / 2 - 2, Ycb - CH - 2, CW + 4, CH + 2);
    cup.ellipse(cx, Ycb, CW / 2 + 1, CH + 1, K.ink);
    cup.ellipse(cx, Ycb, CW / 2, CH, K.shade);
    cup.ellipse(cx - 5, Ycb, CW / 2 - 7, CH - 2, K.marble);
    cup.ellipse(cx - 13, Ycb - 2, CW / 2 - 22, CH - 7, "W");
    cup.ellipse(cx - 10, Ycb, CW / 2 - 22, CH - 7, K.marble);
    for (let k = 1; k < D.ribs; k++) {
      const u = k / D.ribs; // 0..1 across
      const bx = cx - CW / 2 + u * CW;
      for (let yy = 0; yy < CH - 1; yy++) {
        const f = 1 - yy / CH;
        const rx = cx + (bx - cx) * Math.sqrt(Math.max(0, 1 - (1 - f) * (1 - f)));
        if (yy % 1 === 0) cup.px(Math.round(rx), Ycb - yy - 1, u < 0.5 ? K.shade : "c");
      }
    }
    // Dormer ring at the cupola's base.
    for (let k = 0; k < 8; k++) {
      const px = Math.round(cx - CW / 2 + 8 + (k * (CW - 18)) / 7);
      g.rect(px, Ycb - 5, 2, 3, K.ink);
      g.px(px, Ycb - 4, k === 3 || k === 4 ? "y" : "a");
    }
    // Cool rim light on the left edge.
    if (D.rim) {
      for (let yy = 1; yy < CH - 2; yy++) {
        const half = (CW / 2) * Math.sqrt(1 - (yy / CH) ** 2);
        g.px(Math.round(cx - half) + 1, Ycb - yy, D.rim);
      }
      g.rect(cx - D.w / 2 - 1, Yd + 3, 1, D.drumH - 6, D.rim);
    }
    // Lantern.
    const LW = D.lantern.w;
    const LH = D.lantern.h;
    const Yl = Ycb - CH - LH + 2;
    const lflick = hash(seed, step(t, 10), 5) < 0.04;
    g.rect(cx - LW / 2 - 1, Yl - 1, LW + 2, LH + 2, K.ink);
    g.rect(cx - LW / 2, Yl + 3, LW, LH - 4, lflick ? "y" : "Y");
    for (let k = 0; k < 4; k++) g.rect(cx - LW / 2 + 1 + Math.round((k * (LW - 3)) / 3), Yl + 3, 1, LH - 4, k < 2 ? K.marble : K.shade);
    g.rect(cx - LW / 2 - 1, Yl + LH - 2, LW + 2, 2, K.marble);
    g.ellipse(cx, Yl + 3, LW / 2, 4, K.ink);
    g.ellipse(cx, Yl + 3, LW / 2 - 1, 3, K.marble);
    g.rect(cx - LW / 2, Yl + 3, LW, 1, K.shade);
    if (!lflick) g.ditherEllipse(cx, Yl + 7, LW / 2 + 1, 3, "y");
    // Flagpole with a finial ball.
    const fy0 = Yl - 1 - D.flag;
    g.rect(cx, fy0, 1, D.flag, "m");
    g.px(cx, fy0, "w");
    g.rect(cx - 1, fy0 - 2, 3, 2, K.ink);
    g.px(cx, fy0 - 2, "W");
    out.flag = { x: cx, y0: fy0, y1: Yl - 1 };
    out.drum = { x: cx - D.w / 2, y: Yd, w: D.w, h: D.drumH };
    out.lantern = { x: cx - LW / 2, y: Yl, w: LW, h: LH };
    out.dome = { x: cx - CW / 2, y: Ycb - CH, w: CW, h: Ya - (Ycb - CH) };
  }

  // ---- rooms (shells, interiors), wing by wing ----
  let wx = x;
  const frames = [];
  for (const wing of wings) {
    const iw = wing.w;
    let ry = Y0;
    const fixed = wing.rooms.reduce((s, r) => s + (r.h || 0), 0);
    const free = wing.rooms.filter((r) => !r.h).length;
    const total = Yb - slab - Y0 - (wing.rooms.length - 1) * slab;
    for (const r of wing.rooms) {
      const rh = r.h || Math.floor((total - fixed) / Math.max(1, free));
      const left = wx === x ? wall : Math.floor(wall / 2);
      const right = wx + iw === x + w ? wall : Math.ceil(wall / 2);
      const room = { id: r.id, x: wx + left, y: ry, w: iw - left - right, h: rh, lit: litOf(r.id), kind: r.kind || "room" };
      out.rooms[r.id] = room;
      // Shell: back wall, wainscot, floor, ceiling shadow; a warm wash when lit.
      const L = room.lit;
      if (room.kind === "shaft") {
        g.rect(room.x, room.y, room.w, room.h, "N");
        g.dither(room.x, room.y, room.w, room.h, "N", "K");
      } else {
        g.rect(room.x, room.y, room.w, room.h, L > 0 ? K.wall : "N");
        if (L > 0) {
          g.dither(room.x, room.y + 3, room.w, 4, "n", K.wall);
          // the light's line on the floor's front edge (a hard, warm stripe)
          g.rect(room.x + Math.round(room.w * 0.2), room.y + room.h - 4, Math.round(room.w * 0.6), 1, "y");
          g.rect(room.x, room.y + room.h - Math.min(10, Math.floor(room.h / 5)) - 3, room.w, 1, K.trim);
        }
        g.rect(room.x, room.y + room.h - 3, room.w, 3, L > 0 ? K.floor : "a");
        g.rect(room.x, room.y + room.h - 3, room.w, 1, L > 0 ? K.trim : "a");
        g.dither(room.x, room.y, room.w, 3, K.ink, L > 0 ? K.wall : "N");
      }
      if (interior) interior(g, room, t);
      // Lit edge inside the frame (the warm spill on the cut faces).
      if (room.kind !== "shaft" && L > 0) {
        g.rect(room.x, room.y, 1, room.h, "y");
      }
      if (r.columns) frames.push({ kind: "columns", room, n: r.columns });
      ry += rh + slab;
      if (ry < Yb - slab) frames.push({ kind: "slab", x: wx, y: ry - slab, w: iw });
    }
    frames.push({ kind: "wall", x: wx, w: iw, first: wx === x, last: wx + iw === x + w });
    wx += iw;
  }

  // ---- the marble frame: cut walls, slabs, front columns ----
  const cutV = (X, Wd) => {
    g.rect(X, Yc, Wd, Yb - Yc, K.shade);
    g.rect(X, Yc, 1, Yb - Yc, K.marble);
    g.rect(X + Wd - 1, Yc, 1, Yb - Yc, K.ink);
  };
  const cutH = (X, Y, Wd, Ht) => {
    g.rect(X, Y, Wd, Ht, K.shade);
    g.rect(X, Y, Wd, 1, K.marble);
    g.rect(X, Y + Ht - 1, Wd, 1, K.ink);
  };
  for (const f of frames) {
    if (f.kind === "slab") cutH(f.x, f.y, f.w, slab);
    else if (f.kind === "columns") {
      const { room, n } = f;
      for (let k = 0; k < n; k++) {
        const px = Math.round(room.x + ((k + 0.5) * room.w) / n) - 1;
        g.rect(px - 1, room.y, 4, 2, K.marble);
        g.rect(px, room.y + 2, 2, room.h - 5, K.marble);
        g.rect(px + 1, room.y + 2, 1, room.h - 5, K.shade);
        g.rect(px - 1, room.y + room.h - 3, 4, 1, K.marble);
        g.rect(px + 2, room.y + 2, 1, room.h - 5, "K");
      }
    }
  }
  // Ceiling and floor slabs across the whole building; walls between wings.
  cutH(x, Yc, w, slab);
  cutH(x, Yb - slab, w, slab);
  let vx = x;
  for (const f of frames.filter((q) => q.kind === "wall")) {
    if (f.first) cutV(f.x, wall);
    if (!f.last) cutV(f.x + f.w - Math.floor(wall / 2), wall);
    else cutV(f.x + f.w - wall, wall);
    vx = f.x + f.w;
  }
  // Rusticated quoins on the outer ends.
  for (let qy = Yc + 6; qy < Yb - 4; qy += 6) {
    g.rect(x, qy, wall - 1, 1, K.ink);
    g.rect(x + w - wall + 1, qy, wall - 2, 1, K.ink);
  }

  // ---- roofline: cornice, balustrade with urns, pediments ----
  g.rect(x - 2, Yw + 5, w + 4, 3, K.ink);
  g.rect(x - 2, Yw + 5, w + 4, 2, K.marble);
  g.rect(x - 1, Yw + 7, w + 2, 1, K.shade);
  g.rect(x, Yw, w, 1, K.ink);
  g.rect(x, Yw + 1, w, 1, K.marble);
  g.rect(x, Yw + 4, w, 1, K.shade);
  for (let bx = x + 1; bx < x + w - 1; bx += 2) g.rect(bx, Yw + 2, 1, 2, K.marble);
  for (let bx = x + 1; bx < x + w - 1; bx += 2) g.px(bx + 1, Yw + 3, K.ink);
  for (let ux = x + 4; ux <= x + w - 6; ux += 24) {
    g.rect(ux, Yw - 3, 3, 3, K.ink);
    g.px(ux + 1, Yw - 3, K.marble);
    g.px(ux + 1, Yw - 2, K.shade);
  }
  wx = x;
  for (const wing of wings) {
    if (wing.pediment) {
      const pw = Math.round(wing.pediment.w || wing.w * 0.42);
      const ph = Math.round(wing.pediment.h || pw * 0.2);
      const pcx = wx + wing.w / 2;
      const by = Yw + 5;
      g.poly([[pcx - pw / 2 - 2, by + 1], [pcx, by - ph - 2], [pcx + pw / 2 + 2, by + 1]], K.ink);
      g.poly([[pcx - pw / 2, by], [pcx, by - ph], [pcx + pw / 2, by]], K.marble);
      g.poly([[pcx - pw / 2 + 5, by - 1], [pcx, by - ph + 3], [pcx + pw / 2 - 5, by - 1]], K.shade);
      g.line(pcx, by - ph, pcx + pw / 2, by, K.shade);
      g.px(pcx, by - ph - 3, K.ink);
      g.px(pcx, by - ph - 2, K.marble);
    }
    wx += wing.w;
  }

  // ---- plinth with its plaque ----
  if (plinth) {
    const P = { h: 16, over: 16, plaque: null, key: "u", ...plinth };
    const px0 = x - P.over;
    const pw = w + 2 * P.over;
    g.rect(px0, Yb, pw, P.h, K.ink);
    g.rect(px0 + 1, Yb, pw - 2, P.h - 1, P.key);
    g.rect(px0 + 1, Yb, pw - 2, 1, K.wallLit);
    g.rect(px0 + 1, Yb + 2, pw - 2, 1, K.ink);
    g.rect(px0 + 1, Yb + P.h - 3, pw - 2, 1, K.wallLit);
    out.plinth = { x: px0, y: Yb, w: pw, h: P.h };
    if (P.plaque) {
      const m = g.measure(P.plaque, { font: "silkscreen" });
      const qw = m.w + 8;
      const qh = 9;
      const qx = Math.round(cx - qw / 2);
      const qy = Yb + 4;
      g.rect(qx - 1, qy - 1, qw + 2, qh + 2, K.ink);
      g.rect(qx, qy, qw, qh, "W");
      g.rect(qx, qy + qh - 1, qw, 1, "b");
      g.px(qx + 1, qy + 1, "m");
      g.px(qx + qw - 2, qy + 1, "m");
      g.text(P.plaque, qx + 4, qy + 1, { font: "silkscreen", color: "K" });
      out.plaque = { x: qx, y: qy, w: qw, h: qh };
    }
    // ---- basement strip cut through the base board ----
    if (basement) {
      const B = { h: 40, lit: 0, draw: null, ...basement };
      const by = Yb + P.h;
      g.rect(px0, by, pw, B.h, K.ink);
      g.rect(px0 + 1, by, pw - 2, B.h - 1, P.key);
      const inner = { x: px0 + 6, y: by + 3, w: pw - 12, h: B.h - 7 };
      g.rect(inner.x - 1, inner.y - 1, inner.w + 2, inner.h + 2, K.ink);
      g.rect(inner.x, inner.y, inner.w, inner.h, "K");
      const Lb = B.lit;
      if (Lb > 0) g.dither(inner.x, inner.y, inner.w, inner.h, "K", "N");
      // Arches receding (only their edges catch any light).
      for (let ax = inner.x + 10; ax < inner.x + inner.w - 10; ax += 34) {
        const k = Lb > 0.5 ? "c" : Lb > 0 ? "a" : "N";
        g.rect(ax, inner.y + 6, 1, inner.h - 6, k);
        g.rect(ax + 22, inner.y + 6, 1, inner.h - 6, k);
        g.line(ax, inner.y + 6, ax + 4, inner.y + 2, k);
        g.line(ax + 22, inner.y + 6, ax + 18, inner.y + 2, k);
        g.rect(ax + 5, inner.y + 2, 13, 1, k);
      }
      if (B.draw) B.draw(g.clip(inner.x, inner.y, inner.w, inner.h), inner, t);
      g.rect(px0 + 1, by + B.h - 3, pw - 2, 1, K.wallLit);
      out.basement = inner;
    }
  }

  out.bbox = { x, y, w, h };
  if (silhouette) silhouette(g, out, t);
  return out;
}

meta.push({
  name: "city.cutawayHouse",
  tags: ["city", "building", "cutaway", "dollhouse", "dome", "section"],
  params: { w: "px", h: "px", wings: "[{ w, rooms: [{ id, h, columns, kind }], pediment }]", roomsTop: "px", centre: "{ w, attic }", dome: "null | { w, drumH, window, columns, cupolaH, cupolaW, ribs, lantern, flag, rim }", plinth: "{ h, over, plaque }", basement: "{ h, lit, draw }", lit: "0-1 | { id: 0-1 }", interior: "(g, room, t)", silhouette: "(g, parts, t)", t: "s" },
  demo: {
    w: 460,
    h: 270,
    draw: (g, t) => {
      g.rect(0, 0, 460, 270, "B");
      cutawayHouse(g, 22, 8, { plinth: { plaque: "MODEL" }, lit: { left: 1, upper: 1, lower: 0.5 }, t });
    },
  },
});

// ---------------------------------------------------------------------------
// Landmarks (appended 2026-11-06, kit v2 "capitol"): a white executive mansion
// (north front) and a domed legislature (east front), each at hero / avenue /
// small scales. Code in ./landmarks.js; see the doc comments there.
export { whiteHouse, capitol, stripedFlag, LANDMARK_EXCLUDE } from "./landmarks.js";
import { meta as landmarksMeta } from "./landmarks.js";
meta.push(...landmarksMeta);
