// Sets: whole places and their furniture, drawn as general, parametric
// assets. A TV studio (anchor desk, wall screen, pedestal cameras, ticker),
// a polling place (voting booth, ballot box, a school gym or library hall
// with its line of voters), a report card and a thermometer gauge, a
// driving-lesson car (side view, front-on interior with a footwell cutaway
// and dual brake pedals, a pedal insert) and a pigeon, a gallery of gilt
// portrait frames, and an office with a desk in front of a tall window.
//
// Added 2026-11 (films/lab/midterms v2, kit builder "sets"). The functions
// are re-exported through the module the gallery names them by
// (props.tvStudio, vehicles.lessonCar, charts.thermometer, ...), and this
// file imports nothing from props.js or vehicles.js, so no import cycle can
// reach a half-evaluated module.
//
// Nothing here names a country, a party or a person. Party-like colours
// come in as palette keys; people come in as callbacks (a film draws its
// own figures in the slots these sets return) with plain generic defaults.
// Every function is a pure function of its arguments: time is `t` (s),
// every random choice is `hash(seed, ...)`, sprites step at 8-12 fps.

import { grid, paintEllipse, paintPoly, paintLimb, paintMask, rows, memo } from "./sprites.js";
import { person, outfit } from "./people.js";
import { hash } from "../runtime/rng.js";
import { step, cycle } from "../runtime/clock.js";
import { Framebuffer } from "../runtime/framebuffer.js";
import { Surface } from "../runtime/surface.js";
import { measureText } from "../runtime/text.js";

// ---------------------------------------------------------------- helpers

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const smooth = (u) => (u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u));
const lerp = (a, b, u) => a + (b - a) * u;
const R = Math.round;

/** Overshooting ease for things that pin, spring or settle (0 -> 1, peaks ~1.1). */
const backOut = (u) => {
  if (u <= 0) return 0;
  if (u >= 1) return 1;
  const s = 1.9;
  const v = u - 1;
  return 1 + v * v * ((s + 1) * v + s);
};

/** Render `draw(surface)` into a w x h offscreen buffer in g's palette (0 = clear). */
function offscreen(g, w, h, draw) {
  const fb = new Framebuffer(Math.max(1, Math.ceil(w)), Math.max(1, Math.ceil(h)));
  draw(new Surface(fb, g.palette));
  return fb;
}

/** Bitmap text width in px (visible box from measureText). */
const textW = (s, o) => measureText(String(s), o).w;

/** Centre a line of text on cx with its top at y. */
function textC(g, s, cx, y, o) {
  const w = textW(s, o);
  g.text(String(s), R(cx - w / 2), R(y), o);
  return w;
}

/** A 1-px ink outlined rectangle filled with `fill` (light top edge optional). */
function slab(g, x, y, w, h, fill, { ink = "K", light = null, shade = null } = {}) {
  if (w <= 0 || h <= 0) return;
  g.rect(x, y, w, h, ink);
  if (w > 2 && h > 2) {
    g.rect(x + 1, y + 1, w - 2, h - 2, fill);
    if (light) g.rect(x + 1, y + 1, w - 2, 1, light);
    if (shade) g.rect(x + 1, y + h - 2, w - 2, 1, shade);
  }
}

/** A small 5-point star (r 2..5 px) with ink rim, gold fill and a light glint. */
function star(g, cx, cy, r, { fill = "y", light = "Y", ink = "K", glint = false } = {}) {
  const pts = [];
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rr = i % 2 === 0 ? r + 0.6 : r * 0.48;
    pts.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]);
  }
  const out = pts.map(([px, py]) => [cx + (px - cx) * 1.3 + 0, cy + (py - cy) * 1.3]);
  if (ink) g.poly(out, ink);
  g.poly(pts, fill);
  g.px(R(cx) - 1, R(cy) - 1, light);
  if (glint) {
    g.px(R(cx) + r + 1, R(cy) - r - 1, "W");
    g.px(R(cx) + r + 2, R(cy) - r - 1, "l");
    g.px(R(cx) + r + 1, R(cy) - r - 2, "l");
  }
}

// A generic upper body (no likeness): the seated anchor, the driver, the
// instructor, the default portrait. Two scales: "small" (head 7 px wide, the
// studio's anchor) and "hero" (head 10 px wide, the 56 px template's head).
// look: { skin: [base, shade], hair: [base, shade], hairStyle: "bob" |
//   "short" | "parted" | "bald", coat: [base, shade], shirt, tie (key | null),
//   scarf (key | null), glasses }
const DEFAULT_LOOK = { skin: ["1", "2"], hair: ["d", "K"], hairStyle: "short", coat: ["c", "a"], shirt: "W", tie: "m", scarf: null, glasses: false };

const busts = memo((size, look, pose, frame) => {
  const hero = size === "hero";
  const W = hero ? 30 : 20;
  const H = hero ? 34 : 22;
  const G = grid(W, H);
  const cx = W / 2;
  const headW = hero ? 10 : 7;
  const headH = hero ? 12 : 8;
  const top = hero ? 1 : 1;
  const [sk, skS] = look.skin;
  const [hr, hrS] = look.hair;
  const [ct, ctS] = look.coat;
  const torsoTop = top + headH + (hero ? 2 : 1);
  const shoulder = hero ? 9 : 6;
  const turn = pose === "turn" ? 1 : 0; // head turned toward screen-right/back
  // Torso: a straight-cut jacket with rounded shoulders.
  paintPoly(G, [[cx - shoulder, H], [cx - shoulder, torsoTop + 3], [cx - shoulder + 2, torsoTop], [cx + shoulder - 2, torsoTop], [cx + shoulder, torsoTop + 3], [cx + shoulder, H]], { fill: ct, shade: null, light: null });
  // Shade side (screen right) and a lit left edge.
  for (let y = torsoTop + 1; y < H; y++) {
    for (let x = R(cx + 2); x < W; x++) if (G[y][x] === ct && G[y][x + 1] === "K") G[y][x] = ctS;
  }
  // Collar V, shirt, tie or scarf.
  const vDepth = hero ? 6 : 4;
  for (let i = 0; i < vDepth; i++) {
    const hw = Math.max(0, R((vDepth - i) * (hero ? 0.55 : 0.5)));
    for (let x = R(cx) - hw; x < R(cx) + hw; x++) if (G[torsoTop + i] && G[torsoTop + i][x] !== "K") G[torsoTop + i][x] = look.shirt;
  }
  if (look.tie) for (let y = torsoTop + 1; y < Math.min(H, torsoTop + (hero ? 12 : 7)); y++) G[y][R(cx) - 1] = look.tie, (hero && y > torsoTop + 2) && (G[y][R(cx)] = look.tie);
  if (look.scarf) {
    for (let x = R(cx) - (hero ? 4 : 3); x <= R(cx) + (hero ? 3 : 2); x++) G[torsoTop][x] = look.scarf;
    for (let y = torsoTop + 1; y < torsoTop + (hero ? 7 : 5); y++) G[y][R(cx) + (hero ? 1 : 0)] = look.scarf;
    G[torsoTop + 1][R(cx) - 1] = look.scarf;
  }
  // Neck.
  const neckW = hero ? 4 : 3;
  for (let y = top + headH - 1; y < torsoTop + 1; y++) for (let x = R(cx - neckW / 2); x < R(cx - neckW / 2) + neckW; x++) G[y][x] = skS;
  // Head.
  const hx = cx + turn;
  paintEllipse(G, hx, top + headH / 2, headW / 2, headH / 2, { fill: sk, shade: skS, light: null });
  // Ears.
  if (!turn) {
    G[top + R(headH * 0.5)][R(hx - headW / 2) - 1] = sk;
    G[top + R(headH * 0.5)][R(hx + headW / 2)] = skS;
  }
  // Hair.
  const hs = look.hairStyle;
  const hy0 = top - 1;
  for (let y = hy0; y < top + headH; y++) {
    for (let x = 0; x < W; x++) {
      const dx = x + 0.5 - hx;
      const dy = y + 0.5 - (top + headH / 2);
      const inHead = (dx / (headW / 2 + 0.6)) ** 2 + (dy / (headH / 2 + 0.6)) ** 2 <= 1;
      if (!inHead) continue;
      let hair = false;
      const rel = (y - top) / headH;
      if (hs === "bald") hair = rel < 0.18 && Math.abs(dx) > headW * 0.32;
      else if (hs === "bob") hair = rel < 0.3 || Math.abs(dx) > headW * 0.34 || (rel < 0.42 && dx < 0);
      else if (hs === "parted") hair = rel < 0.28 || (rel < 0.4 && dx < -1) || (Math.abs(dx) > headW * 0.42 && rel < 0.55);
      else hair = rel < 0.26 || (Math.abs(dx) > headW * 0.42 && rel < 0.5);
      if (turn && dx < -headW * 0.15 && rel < 0.8) hair = true; // the back of the head
      if (hair) G[y][x] = dx > headW * 0.2 || rel < 0.1 ? hrS : hr;
    }
  }
  if (hs === "bob") {
    // The bob falls to the jaw on both sides.
    for (let y = top + R(headH * 0.4); y < top + headH + (hero ? 1 : 0); y++) {
      G[y][R(hx - headW / 2) - 1] = hr;
      G[y][R(hx + headW / 2)] = hrS;
      if (hero) G[y][R(hx - headW / 2)] = hr;
    }
  }
  if (hs !== "bald") G[hy0][R(hx) - 1] = hr, G[hy0][R(hx)] = hr;
  // Face.
  const eyeY = top + R(headH * (hero ? 0.5 : 0.48));
  const look2 = pose === "down" || pose === "read" ? 1 : 0;
  const blink = frame === 9;
  if (!turn) {
    const ex = hero ? 2 : 1;
    const eye = blink ? skS : "K";
    if (hero) {
      G[eyeY][R(hx) - ex - 1] = eye;
      G[eyeY][R(hx) - ex - 2] = eye;
      G[eyeY][R(hx) + ex] = eye;
      G[eyeY][R(hx) + ex + 1] = eye;
      G[eyeY - 2][R(hx) - ex - 2] = hrS;
      G[eyeY - 2][R(hx) - ex - 1] = hrS;
      G[eyeY - 2][R(hx) + ex] = hrS;
      G[eyeY - 2][R(hx) + ex + 1] = hrS;
      G[eyeY + 2][R(hx)] = skS;
      const my = eyeY + 4;
      if (pose === "gulp") G[my][R(hx) - 1] = "K", G[my][R(hx)] = "K", G[my - 1][R(hx) - 1] = skS;
      else for (let x = R(hx) - 2; x < R(hx) + 2; x++) G[my][x] = x === R(hx) - 2 || x === R(hx) + 1 ? skS : "d";
      if (look.glasses) for (const ox of [-ex - 3, ex - 1]) for (let i = 0; i < 4; i++) G[eyeY - 1][R(hx) + ox + i] = "m";
    } else {
      G[eyeY + look2][R(hx) - 2] = eye;
      G[eyeY + look2][R(hx) + 1] = eye;
      G[eyeY + 2 + look2][R(hx) - 1] = skS;
      G[eyeY + 2 + look2][R(hx)] = skS;
    }
  } else {
    // Profile toward screen right: one eye at the far edge.
    G[eyeY][R(hx + headW / 2) - 2] = "K";
    G[eyeY + 2][R(hx + headW / 2)] = sk;
  }
  return { rows: rows(G), w: W, h: H, neck: [R(cx), torsoTop] };
});

/** Draw a generic seated upper body with its hip/desk line at (cx, baseY). Returns { w, h, top }. */
function genericBust(g, cx, baseY, { size = "small", look = DEFAULT_LOOK, pose = "front", t = 0, seed = 1, flip = false } = {}) {
  const n = step(t, 10);
  const period = 37 + Math.floor(hash(seed, 3) * 13);
  const frame = (n + Math.floor(hash(seed, 4) * period)) % period === 0 ? 9 : 0;
  const lk = { ...DEFAULT_LOOK, ...look };
  const key = `${size}|${pose}|${frame}|${JSON.stringify(lk)}`;
  const b = busts(key, size, lk, pose, frame);
  const x = R(cx - b.w / 2);
  const y = R(baseY - b.h);
  g.sprite(b.rows, x, y, { flip });
  return { x, y, w: b.w, h: b.h };
}

// ================================================================ STUDIO

/**
 * Layout of `tvStudio` for a w x h frame (pure, so scenes know the rects
 * without drawing): { screen: {x, y, w, h}, ticker: {x, y, w, h}, desk:
 * {cx, top, w}, anchor: [x, y] (the seat point on the desk line), floorY,
 * window: {x, y, w, h}, cameras: [{x, y, facing}], manager: [x, y] }.
 * Designed for 480 x 270; other sizes keep the sizes and spread the layout.
 */
export function tvStudioLayout({ w = 480, h = 270, screenW = 200, screenH = 120 } = {}) {
  const sx = R(w / 2 - screenW / 2 + 20 * (w / 480));
  const sy = R(30 * (h / 270));
  const floorY = sy + screenH + 30;
  return {
    w,
    h,
    floorY,
    screen: { x: sx, y: sy, w: screenW, h: screenH },
    ticker: { x: 0, y: sy + screenH + 6, w, h: 21 },
    window: { x: R(18 * (w / 480)), y: sy + 4, w: R(84 * (w / 480)), h: screenH - 4 },
    desk: { cx: R(118 * (w / 480)), top: floorY + 28, w: 170 },
    anchor: [R(112 * (w / 480)), floorY + 28],
    cameras: [
      { x: R(352 * (w / 480)), y: h - 6, facing: -1 },
      { x: R(438 * (w / 480)), y: h - 14, facing: -1 },
    ],
    manager: [R(268 * (w / 480)), floorY + 12],
  };
}

const STATIC_KEYS = ["K", "a", "c", "m", "w", "W", "v", "n"];

/**
 * A big studio wall screen, w x h with its top-left at (x, y).
 * screen(g, w, h, t): draws the picture at native size (the surface is
 * translated and clipped to the glass). static 0-1: share of the glass lost
 * to seeded palette static (it boils every frame). rewind 0-1: VHS tracking:
 * the picture rolls upward and two tracking bars tear whole-pixel row shifts
 * through it, with static riding in the bars (no alpha anywhere). glow: the
 * cool spill on the wall around it. scan: a slow rolling scan row. tiles:
 * [cols, rows] of video-wall seams shown as notches in the bezel. on: false
 * shows a dark dead screen. Returns the glass rect {x, y, w, h}.
 */
export function wallScreen(g, x, y, { w = 200, h = 120, t = 0, seed = 1, screen = null, static: noise = 0, rewind = 0, glow = true, scan = true, tiles = [4, 3], on = true, bezel = "m" } = {}) {
  x = R(x);
  y = R(y);
  if (glow && on) {
    // Cool spill on the wall: a dithered rim, then a sparse fringe.
    g.dither(x - 7, y - 6, w + 14, h + 12, "n", ".");
    g.sparse(x - 12, y - 10, w + 24, h + 20, "n");
  }
  // Bezel: ink, metal, a dark inner lip.
  g.rect(x - 3, y - 3, w + 6, h + 6, "K");
  g.rect(x - 2, y - 2, w + 4, h + 4, bezel);
  g.rect(x - 2, y - 2, w + 4, 1, "w");
  g.rect(x - 1, y - 1, w + 2, h + 2, "K");
  if (tiles) {
    const [tc, tr] = tiles;
    for (let i = 1; i < tc; i++) {
      const xx = x + R((i * w) / tc);
      g.px(xx, y - 2, "K");
      g.px(xx, y + h + 1, "K");
    }
    for (let j = 1; j < tr; j++) {
      const yy = y + R((j * h) / tr);
      g.px(x - 2, yy, "K");
      g.px(x + w + 1, yy, "K");
    }
  }
  const glass = g.clip(x, y, w, h);
  if (!on) {
    glass.rect(x, y, w, h, "a");
    glass.line(x + 6, y + h - 8, x + 30, y + 6, "c");
    glass.line(x + 12, y + h - 8, x + 36, y + 6, "c");
    return { x, y, w, h };
  }
  const draw = screen || defaultScreen;
  if (rewind > 0) {
    // Draw offscreen, then copy rows with the roll and the tracking tears.
    const fb = offscreen(g, w, h, (s) => {
      s.rect(0, 0, w, h, "K");
      draw(s, w, h, t);
    });
    const roll = R(rewind * (t * 90 + 17)) % h;
    const bars = [0, 1].map((i) => {
      const period = 1.1 + i * 0.37;
      const c = ((t / period + hash(seed, 41, i)) % 1) * (h + 30) - 15;
      return { c, hw: R(3 + rewind * (5 + i * 3)) };
    });
    const n = step(t, 30);
    for (let yy = 0; yy < h; yy++) {
      let shift = 0;
      let tear = 0;
      for (const b of bars) {
        const d = Math.abs(yy - b.c);
        if (d <= b.hw) {
          tear = 1 - d / (b.hw + 1);
          shift += R((hash(seed, yy, n) * 2 - 1) * 10 * rewind * (0.4 + tear));
        }
      }
      if (!tear && rewind > 0.35 && hash(seed, 7, yy, n) < 0.06 * rewind) shift = hash(seed, 8, yy, n) < 0.5 ? -1 : 1;
      const srcY = (yy + roll) % h;
      for (let xx = 0; xx < w; xx++) {
        let c;
        if (tear && hash(seed, xx, yy, n, 3) < tear * 0.7) c = g.color(STATIC_KEYS[Math.floor(hash(seed, xx, yy, n, 4) * STATIC_KEYS.length)]);
        else c = fb.get(((xx - shift) % w + w) % w, srcY);
        if (c >>> 24) glass.px(x + xx, y + yy, c);
      }
    }
  } else {
    const sub = glass.translate(x, y);
    sub.rect(0, 0, w, h, "K");
    draw(sub, w, h, t);
  }
  if (noise > 0) {
    const n = step(t, 30);
    for (let yy = 0; yy < h; yy++) {
      for (let xx = 0; xx < w; xx++) {
        if (hash(seed, xx, yy, n) >= noise) continue;
        glass.px(x + xx, y + yy, STATIC_KEYS[Math.floor(hash(seed, xx, yy, n, 1) * STATIC_KEYS.length)]);
      }
    }
  }
  if (scan) {
    const sy = R((t * 18) % (h + 8)) - 4;
    glass.opacity(0.4).rect(x, y + sy, w, 1, "h");
  }
  // Glass glint, top-left.
  glass.px(x, y, "W");
  glass.px(x + 1, y, "h");
  glass.px(x, y + 1, "h");
  return { x, y, w, h };
}

/** The screen's own default picture: a dark field with a slow LIVE chip (no logo). */
function defaultScreen(g, w, h, t) {
  g.rect(0, 0, w, h, "M");
  for (let yy = 4; yy < h; yy += 8) g.rect(0, yy, w, 1, "N");
  for (let xx = 6; xx < w; xx += 12) g.rect(xx, 0, 1, h, "N");
  g.ellipse(w / 2, h / 2, w * 0.3, h * 0.26, "j");
  g.ellipse(w / 2, h / 2, w * 0.3 - 1, h * 0.26 - 1, "g");
  const on = cycle(t, 2, 1) === 0;
  g.rect(6, 6, 30, 11, "K");
  g.rect(7, 7, 28, 9, on ? "Y" : "y");
  g.text("LIVE", 9, 6, { font: "silkscreen", color: "K" });
}

/**
 * A horizontal news ticker strip, w px wide with its top-left at (x, y), 21 px
 * tall: a slug chip at the left and `text` crawling in vt323 from the right
 * edge from t0 at `speed` px/s (it loops when `loop`). Returns {x, y, w, h}.
 */
export function newsTicker(g, x, y, { w = 480, t = 0, t0 = 0, text = "", slug = null, speed = 34, loop = true, band = "K", ink = "W", slugKey = "Y", rule = "y" } = {}) {
  x = R(x);
  y = R(y);
  const h = 21;
  g.rect(x, y, w, h, band);
  g.rect(x, y, w, 1, rule);
  g.rect(x, y + h - 1, w, 1, "a");
  let x0 = x;
  if (slug) {
    const sw = textW(slug, { font: "silkscreen" }) + 6;
    g.rect(x, y + 3, sw, h - 6, slugKey);
    g.text(slug, x + 3, y + 5, { font: "silkscreen", color: "K" });
    x0 = x + sw + 2;
  }
  const area = g.clip(x0, y + 1, x + w - x0, h - 2);
  if (text && t >= t0) {
    const tw = textW(text, { font: "vt323" }) + 40;
    let off = (t - t0) * speed;
    if (loop) off %= tw + (x + w - x0);
    const tx = R(x + w - off);
    area.text(text, tx, y - 2, { font: "vt323", color: ink });
    if (loop && tx + tw < x + w) area.text(text, tx + tw + (x + w - x0), y - 2, { font: "vt323", color: ink });
  }
  return { x, y, w, h };
}

/**
 * A pedestal studio camera standing on (x, y) (floor point under the column),
 * about 52 px tall, lens toward `facing` (1 right, -1 left). tally: true
 * lights the tally lamp (key `tallyKey`, default "R"). t drives a slight
 * operator sway on the pan bars. Returns { lens: [x, y], tally: [x, y] }.
 */
export function studioCamera(g, x, y, { t = 0, seed = 1, facing = -1, tally = false, tallyKey = "R", body = "m", trim = "c", height = 52 } = {}) {
  x = R(x);
  y = R(y);
  const f = facing < 0 ? -1 : 1;
  const X = (dx) => x + f * dx;
  const rectF = (dx, dy, w, h, k) => g.rect(f > 0 ? x + dx : x - dx - w + 1, y + dy, w, h, k);
  const top = y - height;
  // Base: three-wheel skirt seen side-on.
  g.ellipse(x, y - 1, 18, 3, "a");
  rectF(-16, -6, 33, 4, "K");
  rectF(-15, -5, 31, 2, "c");
  rectF(-15, -5, 31, 1, "m");
  for (const dx of [-13, 0, 13]) {
    g.rect(X(dx) - 2, y - 3, 5, 3, "K");
    g.px(X(dx), y - 2, "m");
  }
  // Column and steering ring.
  const colTop = top + 22;
  g.rect(x - 3, colTop, 7, y - 6 - colTop, "K");
  g.rect(x - 2, colTop, 5, y - 6 - colTop, trim);
  g.rect(x - 2, colTop, 1, y - 6 - colTop, "m");
  const ringY = colTop + R((y - colTop) * 0.45);
  g.rect(x - 10, ringY, 21, 3, "K");
  g.rect(x - 9, ringY + 1, 19, 1, "w");
  // Head: the camera body with the lens hood toward `facing`.
  const sway = cycle(t, 4, 2, hash(seed, 5) * 4) === 1 ? 1 : 0;
  const by = top + 8;
  rectF(-12, by - y, 26, 14, "K");
  rectF(-11, by - y + 1, 24, 12, body);
  rectF(-11, by - y + 1, 24, 1, "w");
  rectF(-11, by - y + 11, 24, 1, trim);
  // Lens hood and glass.
  rectF(14, by - y + 2, 8, 10, "K");
  rectF(15, by - y + 3, 6, 8, "a");
  g.px(X(21), by + 4, "h");
  g.px(X(21), by + 5, "W");
  // Prompter hood on the front (a dark box) and viewfinder at the back.
  rectF(12, by - y - 5, 9, 6, "K");
  rectF(13, by - y - 4, 7, 4, "a");
  rectF(-16, by - y - 6, 9, 7, "K");
  rectF(-15, by - y - 5, 7, 5, "c");
  rectF(-14, by - y - 4, 5, 3, "v");
  // Pan bars reaching back, with handles.
  const bar0 = [X(-12), by + 10];
  const bar1 = [X(-26), by + 15 + sway];
  g.line(bar0[0], bar0[1], bar1[0], bar1[1], "K");
  g.line(bar0[0], bar0[1] + 1, bar1[0], bar1[1] + 1, "a");
  g.rect(bar1[0] - 1, bar1[1] - 1, 3, 4, "K");
  // Cable to the floor.
  for (let i = 0; i <= 10; i++) {
    const u = i / 10;
    const cxp = lerp(X(-8), X(-20), u);
    const cyp = lerp(by + 14, y - 1, u) + Math.sin(u * Math.PI) * 4;
    g.px(R(cxp), R(cyp), "K");
  }
  // Tally lamp on top.
  const tx = X(4);
  const ty = by - 2;
  g.rect(tx - 2, ty - 1, 5, 3, "K");
  g.rect(tx - 1, ty, 3, 1, tally ? tallyKey : "a");
  if (tally) {
    g.px(tx, ty - 2, tallyKey);
    g.px(tx - 3, ty, tallyKey);
    g.px(tx + 3, ty, tallyKey);
    g.px(tx - 1, ty, "l");
  }
  return { lens: [X(22), by + 6], tally: [tx, ty] };
}

/**
 * A curved news desk centred on cx with its top surface at `top`, `w` wide.
 * anchor: "front" | "read" | "turn" | "tap" | "away" | null (no one) or a
 * callback (g, x, y, t) drawn at the seat point (x, desk line y) before the
 * desk front. look: the default anchor's look (see genericBust). papers:
 * true draws a stack (tap 0-1 lifts and taps it square on steps). mug:
 * "empty" | "full" | null. strip: the desk's accent light key. Returns
 * { seat: [x, y], papers: [x, y], mug: [x, y] }.
 */
export function anchorDesk(g, cx, top, { w = 150, t = 0, seed = 1, anchor = "front", look = null, papers = true, tap = 0, mug = "full", strip = "Y", front = "u", edge = "v", surface = "w", chair = "a" } = {}) {
  cx = R(cx);
  top = R(top);
  const x0 = cx - R(w / 2);
  const deskH = 26;
  const seat = [cx - 6, top];
  // Chair back behind the anchor.
  if (chair) {
    g.rect(seat[0] - 11, top - 36, 23, 38, "K");
    g.rect(seat[0] - 10, top - 35, 21, 36, chair);
    g.rect(seat[0] - 10, top - 35, 21, 1, "c");
    g.rect(seat[0] - 10, top - 34, 1, 34, "c");
  }
  const lk = look || { skin: ["3", "4"], hair: ["K", "a"], hairStyle: "bob", coat: ["c", "a"], shirt: "W", tie: null, scarf: "P" };
  if (typeof anchor === "function") anchor(g, seat[0], seat[1], t);
  else if (anchor && anchor !== "away") {
    const pose = anchor === "tap" ? "read" : anchor;
    genericBust(g, seat[0], top + 3, { size: "hero", look: lk, pose, t, seed });
  }
  // Top surface: a shallow curve, lit along the front lip.
  const curve = (u) => R(Math.sin(u * Math.PI) * 5);
  for (let i = 0; i < w; i++) {
    const u = i / (w - 1);
    const yy = top + curve(u);
    g.rect(x0 + i, yy - 4, 1, 6, "K");
    g.rect(x0 + i, yy - 3, 1, 3, surface);
    g.px(x0 + i, yy, "W");
  }
  // Front panel: two-tone with a light strip and a cool glow band.
  for (let i = 1; i < w - 1; i++) {
    const u = i / (w - 1);
    const yy = top + curve(u) + 1;
    const bottom = top + deskH + R(Math.sin(u * Math.PI) * 9);
    g.rect(x0 + i, yy, 1, bottom - yy, front);
    g.px(x0 + i, yy, edge);
    g.px(x0 + i, yy + 5, strip);
    if (i % 3 !== 0) g.px(x0 + i, yy + 6, "y");
    g.px(x0 + i, bottom - 1, "a");
    g.px(x0 + i, bottom, "K");
  }
  // Vertical panel seams (flat, neutral: no logo).
  for (const u of [0.25, 0.5, 0.75]) {
    const xx = x0 + R(u * (w - 1));
    const yy = top + curve(u) + 8;
    g.rect(xx, yy, 1, deskH - 9 + R(Math.sin(u * Math.PI) * 9) - 1, "n");
  }
  g.rect(x0, top - 3, 1, deskH + 3, "K");
  g.rect(x0 + w - 1, top - 3, 1, deskH + 3, "K");
  // Items on the desk.
  const pp = [seat[0] + 2, top - 3];
  if (papers) {
    const n = step(t, 10);
    const lift = tap > 0 && tap < 1 ? [0, 2, 3, 1, 0, 2, 0][Math.floor(tap * 7) % 7] : 0;
    const skew = tap > 0 && tap < 0.6 ? (n % 2) : 0;
    g.rect(pp[0] - 6, pp[1] - 2 - lift, 13, 2, "K");
    g.rect(pp[0] - 5 + skew, pp[1] - 2 - lift, 11, 1, "W");
    g.rect(pp[0] - 5, pp[1] - 1 - lift, 11, 1, "w");
    if (lift) g.rect(pp[0] - 6, pp[1] - lift + 1, 13, 1, "a");
  }
  const mp = [seat[0] + 22, top - 2];
  if (mug) {
    g.rect(mp[0] - 2, mp[1] - 6, 6, 6, "K");
    g.rect(mp[0] - 1, mp[1] - 5, 4, 5, "W");
    g.rect(mp[0] + 3, mp[1] - 4, 2, 3, "K");
    g.px(mp[0] + 3, mp[1] - 3, "W");
    g.rect(mp[0] - 1, mp[1] - 5, 4, 1, mug === "full" ? "d" : "w");
    if (mug === "full") {
      const s = cycle(t, 4, 3, seed);
      g.px(mp[0] + (s & 1), mp[1] - 8 - (s >> 1), "w");
      g.px(mp[0] + 1 - (s & 1), mp[1] - 10 - (s >> 1), "w");
    }
  }
  // A small flat monitor facing the anchor.
  const mx = cx + R(w * 0.32);
  g.rect(mx - 9, top - 13, 18, 11, "K");
  g.rect(mx - 8, top - 12, 16, 8, hash(seed, step(t, 6)) < 0.1 ? "v" : "n");
  g.rect(mx - 8, top - 12, 16, 1, "v");
  g.rect(mx - 1, top - 3, 3, 2, "K");
  return { seat, papers: pp, mug: mp };
}

/**
 * The election-night TV studio, a full set filling w x h from (x, y): a
 * lighting grid with lamp banks, a giant wall screen (any picture through
 * `screen`), a ticker strip, an optional back window to the city (night to
 * dawn), a glossy floor, the curved anchor desk with a fictional anchor,
 * two pedestal cameras, a floor manager in a headset and a stagehand. No
 * network logo or colour scheme. Everything a scene animates is a param:
 *   screen(g, w, h, t), static 0-1, rewind 0-1 (the wall screen's),
 *   anchor (see anchorDesk), look, tap 0-1, mug,
 *   ticker: { text, t0, slug, speed } | null,
 *   window: null | 0-1 (0 night ... 1 pale dawn), tally: 0 | 1 | 2 (which
 *   camera is live), lights 0-1 (lamp banks on, left to right; the room
 *   falls to a dithered dark as they go off, the wall screen stays lit
 *   unless screenOn is false), manager: null | { count 0-3 | "point" },
 *   stagehand: null | u 0-1 (crossing right to left with a coffee),
 *   exclude: clothing keys the crew may not wear.
 * Returns tvStudioLayout(...) plus the camera/desk points.
 */
export function tvStudio(g, x = 0, y = 0, o = {}) {
  const { w = 480, h = 270, t = 0, seed = 1, screen = null, static: noise = 0, rewind = 0, anchor = "front", look = null, tap = 0, mug = "full", ticker = null, window: dawn = null, tally = 1, lights = 1, screenOn = true, manager = null, stagehand = null, exclude = null } = o;
  const L = tvStudioLayout({ w, h });
  const s = g.translate(x, y);
  const { floorY } = L;
  // Back wall: tall panels with dim seams, a darker band at the top.
  s.rect(0, 0, w, floorY, "N");
  s.rect(0, 26, w, floorY - 26, "B");
  for (let px = 0; px < w; px += 32) s.rect(px, 26, 1, floorY - 26, "N");
  for (let px = 16; px < w; px += 32) s.sparse(px - 1, 30, 3, floorY - 34, "n");
  // Cool light columns flanking the screen and a stack of monitors at the right.
  for (const lx of [L.screen.x - 22, L.screen.x + L.screen.w + 20]) {
    s.rect(lx - 1, 30, 4, floorY - 34, "K");
    s.rect(lx, 31, 2, floorY - 36, "v");
    s.px(lx, 31 + R((t * 30) % (floorY - 36)), "h");
    s.sparse(lx - 4, 30, 10, floorY - 34, "n");
  }
  {
    const mx0 = L.screen.x + L.screen.w + 34;
    const cols = Math.max(0, Math.min(3, Math.floor((w - mx0 - 6) / 26)));
    for (let c = 0; c < cols; c++) {
      for (let r = 0; r < 3; r++) {
        const mx = mx0 + c * 26;
        const my = 40 + r * 30;
        const k = hash(seed, 70 + c, r, step(t, 2 + ((c + r) % 3)));
        s.rect(mx, my, 24, 26, "K");
        s.rect(mx + 1, my + 1, 22, 24, k < 0.5 ? "n" : "u");
        s.rect(mx + 3, my + 4 + R(k * 12), 18, 2, "v");
        s.rect(mx + 3, my + 20, 8 + R(k * 10), 2, "y");
        s.rect(mx + 1, my + 1, 22, 1, "v");
      }
    }
  }
  // Back window to the city.
  if (dawn != null) {
    const W0 = L.window;
    s.rect(W0.x - 2, W0.y - 2, W0.w + 4, W0.h + 4, "K");
    const glass = s.clip(W0.x, W0.y, W0.w, W0.h);
    glass.rect(W0.x, W0.y, W0.w, W0.h, "N");
    // Dawn creeps up from the horizon with ordered dither (never alpha).
    const u = clamp(dawn, 0, 1);
    glass.opacity(u).rect(W0.x, W0.y, W0.w, W0.h, "n");
    glass.opacity(u * 0.9).rect(W0.x, W0.y + R(W0.h * 0.45), W0.w, W0.h, "v");
    glass.opacity(u).rect(W0.x, W0.y + R(W0.h * 0.7), W0.w, W0.h, "l");
    // Skyline silhouette with a few lit windows (fewer at dawn).
    let bx = W0.x - 2;
    let i = 0;
    while (bx < W0.x + W0.w) {
      const bw = 8 + Math.floor(hash(seed, 61, i) * 12);
      const bh = 22 + Math.floor(hash(seed, 62, i) * 50);
      const by = W0.y + W0.h - bh;
      glass.rect(bx, by, bw, bh, "K");
      glass.rect(bx + 1, by + 1, bw - 2, bh - 1, "a");
      for (let wy = by + 4; wy < W0.y + W0.h - 3; wy += 5) {
        for (let wx = bx + 2; wx < bx + bw - 2; wx += 3) {
          if (hash(seed, wx, wy) < 0.32 * (1 - u * 0.7)) glass.px(wx, wy, "y");
        }
      }
      bx += bw + 1;
      i++;
    }
    for (let mx = W0.x + R(W0.w / 3); mx < W0.x + W0.w; mx += R(W0.w / 3)) s.rect(mx, W0.y, 2, W0.h, "K");
    s.rect(W0.x, W0.y + R(W0.h * 0.42), W0.w, 2, "K");
    s.rect(W0.x - 2, W0.y + W0.h + 2, W0.w + 4, 2, "c");
  }
  // Lighting grid: two trusses with lamp cans in four banks.
  const banks = 4;
  const on = Math.round(clamp(lights, 0, 1) * banks);
  for (const ty of [6, 15]) {
    s.rect(0, ty, w, 3, "K");
    s.rect(0, ty + 1, w, 1, "c");
  }
  for (let px = 0; px < w; px += 6) s.line(px, 7, px + 5, 16, "a");
  const cans = Math.floor(w / 30);
  for (let i = 0; i < cans; i++) {
    const cx = 15 + i * 30;
    const bank = Math.min(banks - 1, Math.floor((i / cans) * banks));
    const lit = bank < on;
    s.rect(cx, 18, 1, 3, "K");
    s.rect(cx - 3, 20, 7, 6, "K");
    s.rect(cx - 2, 21, 5, 3, "c");
    s.rect(cx - 2, 25, 5, 1, lit ? "Y" : "a");
    if (lit) {
      s.px(cx, 26, "l");
      s.sparse(cx - 4, 27, 9, 3, "y");
    }
  }
  // Wall screen.
  const S = L.screen;
  wallScreen(s, S.x, S.y, { w: S.w, h: S.h, t, seed, screen, static: noise, rewind, on: screenOn });
  // Ticker strip under the screen.
  newsTicker(s, L.ticker.x, L.ticker.y, { w: L.ticker.w, t, ...(ticker || {}), text: ticker ? ticker.text : "" });
  // Glossy floor: bands, the screen's reflection, warm pools under the lamps.
  s.rect(0, floorY - 3, w, 3, "K");
  s.rect(0, floorY, w, h - floorY, "u");
  for (let fy = floorY + 4, k = 0; fy < h; fy += 6 + k * 2, k++) s.rect(0, fy, w, 1, "n");
  for (let i = -6; i <= 6; i++) s.line(R(w / 2 + i * 22), floorY, R(w / 2 + i * 70), h, "n");
  if (screenOn) {
    // The wall screen mirrored in the gloss: a cool band, then a sparse fade.
    s.dither(S.x + 4, floorY + 1, S.w - 8, 8, "v", ".");
    s.sparse(S.x + 12, floorY + 9, S.w - 24, 12, "v");
  }
  for (let i = 0; i < on; i++) {
    const px = R(((i + 0.5) / banks) * w);
    s.sparse(px - 30, floorY + 18 + (i % 2) * 8, 60, 6, "v");
  }
  // Floor monitors along the wall's foot.
  for (const [mx, k] of [[S.x + 10, 0], [S.x + S.w - 28, 1], [w - 40, 2]]) {
    const my = floorY - 1;
    s.rect(mx, my - 11, 20, 12, "K");
    s.rect(mx + 1, my - 10, 18, 8, hash(seed, k, step(t, 5)) < 0.15 ? "v" : "u");
    s.rect(mx + 1, my - 10, 18, 1, "v");
    s.rect(mx + 2, my - 1, 16, 1, "c");
  }
  // Floor manager (headset) and stagehand.
  const crewLook = (sd) => outfit(sd, exclude ? { era: "modern", role: "worker", exclude } : { era: "modern", role: "worker" });
  if (manager) {
    const [mx, my] = L.manager;
    const count = manager.count ?? 0;
    const pose = manager === "point" || manager.point ? "point" : count > 0 ? "wave" : "stand";
    person(s, mx, my, { pose, t: count > 0 ? 0 : t, seed: seed + 5, facing: -1, look: crewLook(seed + 5), aim: -15 });
    // Headset: band and mic.
    s.px(mx - 1, my - 23, "K");
    s.px(mx, my - 23, "K");
    s.px(mx + 2, my - 20, "K");
    s.px(mx + 1, my - 18, "m");
    if (count > 0) {
      // Fingers held up over the raised hand.
      for (let i = 0; i < count; i++) s.rect(mx - 6 + i * 2, my - 31, 1, 3, "2");
    }
  }
  if (stagehand != null && stagehand > 0 && stagehand < 1) {
    const sxp = lerp(w + 12, -12, stagehand);
    const travel = (1 - stagehand) * (w + 24);
    const r = person(s, sxp, floorY + 18, { pose: "walk", travel, facing: -1, seed: seed + 9, look: crewLook(seed + 9) });
    s.rect(r.hand[0] - 2, r.hand[1] - 3, 3, 4, "K");
    s.rect(r.hand[0] - 1, r.hand[1] - 2, 1, 2, "W");
    s.px(r.hand[0] - 1, r.hand[1] - 5 - cycle(t, 2, 4), "w");
  }
  // Anchor desk.
  const D = anchorDesk(s, L.desk.cx, L.desk.top, { w: L.desk.w, t, seed, anchor, look, tap, mug });
  // Cameras (foreground).
  const cams = L.cameras.map((c, i) => studioCamera(s, c.x, c.y, { t, seed: seed + i, facing: c.facing, tally: tally === i + 1 }));
  // Lights off: the whole room drops one ordered-dither step per bank.
  if (on < banks) {
    const dark = 1 - on / banks;
    s.opacity(dark * 0.8).rect(0, 0, w, h, "K");
    if (screenOn) {
      // Keep the screen itself clean: redraw its glass on top of the veil.
      wallScreen(s, S.x, S.y, { w: S.w, h: S.h, t, seed, screen, static: noise, rewind, glow: false });
    }
  }
  return { ...L, seat: D.seat, papers: D.papers, mug: D.mug, cams };
}

// ================================================================ POLLING PLACE

/**
 * A voting booth standing on (x, y) (floor centre). scale: px per metre
 * (11 = street scale, about 14 x 26 px). curtain 0-1 (0 closed, 1 drawn
 * to the left); swish: seconds since the curtain moved (the bunched cloth
 * sways and settles) or null. occupied: feet show under a closed curtain.
 * hood: the top panel key; label (drawn when it fits) e.g. "VOTE".
 * Returns { inside: [x, y] } (where a voter stands to vote).
 */
export function votingBooth(g, x, y, { scale = 11, curtain = 0, swish = null, occupied = false, cloth = ["p", "q"], hood = "W", label = "VOTE", shelf = "D" } = {}) {
  x = R(x);
  y = R(y);
  const k = scale / 11;
  const w = Math.max(10, R(14 * k));
  const h = Math.max(18, R(26 * k));
  const x0 = x - R(w / 2);
  const top = y - h;
  const hoodH = Math.max(3, R(4 * k));
  // Back panel and shelf (seen when the curtain opens).
  g.rect(x0, top + hoodH, w, h - hoodH - R(2 * k), "K");
  g.rect(x0 + 1, top + hoodH, w - 2, h - hoodH - R(2 * k) - 1, "w");
  g.rect(x0 + 1, top + hoodH, w - 2, 1, "m");
  const shY = top + hoodH + R(9 * k);
  g.rect(x0 + 1, shY, w - 2, Math.max(1, R(1.5 * k)), shelf);
  g.rect(x0 + 1, shY + Math.max(1, R(1.5 * k)), w - 2, 1, "K");
  g.rect(x0 + R(w / 2) - R(2 * k), shY - 1, R(4 * k), 1, "W");
  // Legs.
  g.rect(x0, y - R(2 * k), 1, R(2 * k), "K");
  g.rect(x0 + w - 1, y - R(2 * k), 1, R(2 * k), "K");
  g.rect(x0, y, w, 1, "a");
  // Curtain on its rail: folds as stripes; it bunches to the left as it opens.
  const sway = swish != null && swish >= 0 ? R(Math.sin(step(swish, 10) * 1.6) * 2 * Math.exp(-swish * 3)) : 0;
  const open = clamp(curtain, 0, 1);
  const cw = Math.max(3, R(lerp(w, Math.max(3, R(w * 0.24)), open)));
  const cTop = top + hoodH;
  const cBot = y - Math.max(2, R(4 * k));
  const [cl, cs] = cloth;
  g.rect(x0, cTop - 1, w, 1, "K");
  for (let i = 0; i < cw; i++) {
    const xx = x0 + i;
    const fold = i % 3 === 2 ? cs : cl;
    const hem = cBot + (i === cw - 1 && sway ? Math.sign(sway) : 0);
    g.rect(xx, cTop, 1, hem - cTop, fold);
  }
  // The leading edge: an ink line that swings with the follow-through.
  for (let yy = cTop; yy < cBot; yy++) {
    const u = (yy - cTop) / (cBot - cTop);
    g.px(x0 + cw - 1 + R(sway * u), yy, "K");
  }
  g.rect(x0, cBot, cw, 1, "K");
  if (occupied && open < 0.3) {
    // Two shoes under the hem.
    g.rect(x0 + R(w / 2) - 3, y - 2, 2, 2, "K");
    g.rect(x0 + R(w / 2) + 1, y - 2, 2, 2, "K");
  }
  // Hood with its label.
  g.rect(x0 - 1, top, w + 2, hoodH, "K");
  g.rect(x0, top + 1, w, hoodH - 2, hood);
  g.rect(x0, top + 1, w, 1, "W");
  if (label && textW(label, { font: "silkscreen" }) - 2 <= w - 2 && hoodH >= 9) textC(g, label, x + 1, top + R((hoodH - 9) / 2), { font: "silkscreen", color: "K" });
  else if (label) for (let i = 0; i < 3; i++) g.px(x0 + R(w / 2) - 2 + i * 2, top + R(hoodH / 2), "K");
  return { inside: [x, y] };
}

/**
 * A ballot box on legs standing on (x, y). scale px/m (11 street; 33 for a
 * close-up). Clear sides show the ballots inside up to `fill` 0-1. drop 0-1
 * (or null): a folded ballot falls into the slot; the lid bumps when it
 * lands (around 0.85). label: a small plaque (drawn when it fits).
 * Returns { slot: [x, y] }.
 */
export function ballotBox(g, x, y, { scale = 16, seed = 1, fill = 0.35, drop = null, clear = true, label = "BALLOTS", body = "W", trim = "m", ballot = "W" } = {}) {
  x = R(x);
  y = R(y);
  const k = scale / 11;
  const w = Math.max(9, R(10 * k));
  const h = Math.max(8, R(9 * k));
  const legH = Math.max(3, R(5 * k));
  const x0 = x - R(w / 2);
  const top = y - legH - h;
  const bump = drop != null && drop > 0.82 && drop < 0.95 ? 1 : 0;
  // Legs.
  g.rect(x0 + 1, y - legH, Math.max(1, R(k * 0.7)), legH, "K");
  g.rect(x0 + w - 1 - Math.max(1, R(k * 0.7)), y - legH, Math.max(1, R(k * 0.7)), legH, "K");
  g.rect(x0 + 1, y - legH + R(legH * 0.6), w - 2, 1, "K");
  // Box.
  if (clear) {
    g.frame(x0, top, w, h, "K");
    // Clear sides: the wall shows through a faint cool tint.
    g.sparse(x0 + 1, top + 1, w - 2, h - 2, "h");
    // Ballots inside: folded slips heaped up to the fill level.
    const lvl = R((h - 2) * clamp(fill, 0, 1));
    const sw = Math.max(3, R(3 * k));
    const contour = (i) => clamp(lvl + R(Math.sin(i * 0.5 + seed) * 0.8 * k), 0, h - 2);
    for (let i = 0; i < w - 2; i++) for (let j = 0; j < contour(i); j++) g.px(x0 + 1 + i, top + h - 2 - j, ballot);
    for (let i = 0; i < w - 2; i++) if (contour(i) > 0) g.px(x0 + 1 + i, top + h - 1 - contour(i), "m");
    for (let n = 0; n < (w * lvl) / (sw * 3); n++) {
      const sx = x0 + 1 + Math.floor(hash(seed, n, 1) * (w - 2 - sw));
      const sy = top + h - 2 - Math.floor(hash(seed, n, 2) * Math.max(1, lvl - 1));
      const tilt = hash(seed, n, 3) < 0.5 ? 1 : -1;
      for (let i = 0; i < sw; i++) {
        const yy = sy + (tilt > 0 ? Math.floor(i / 2) : -Math.floor(i / 2));
        if (yy < top + h - 1 - contour(sx - x0 - 1 + i) + 1 || yy > top + h - 2) continue;
        g.px(sx + i, yy, "w");
      }
    }
    // The glass: a lit edge and a diagonal glint.
    g.rect(x0 + 1, top + 1, 1, h - 2, "h");
    for (let i = 0; i < Math.min(h, w) - 4; i += 1) if (i % 3 !== 2) g.px(x0 + 3 + i, top + h - 3 - i, "h");
  } else {
    g.rect(x0, top, w, h, "K");
    g.rect(x0 + 1, top + 1, w - 2, h - 2, body);
    g.rect(x0 + 1, top + h - 2, w - 2, 1, "w");
  }
  // Lid with the slot.
  const lidH = Math.max(2, R(2 * k));
  g.rect(x0 - 1, top - lidH - bump, w + 2, lidH + 1, "K");
  g.rect(x0, top - lidH + 1 - bump, w, lidH - 1, trim);
  g.rect(x0, top - lidH + 1 - bump, w, 1, "w");
  const slotW = Math.max(3, R(w * 0.5));
  g.rect(x - R(slotW / 2), top - lidH + 1 - bump, slotW, 1, "K");
  // Plaque.
  if (label && w >= 30) {
    const lw = textW(label, { font: "silkscreen" });
    if (lw <= w - 4) {
      g.rect(x - R(lw / 2) - 2, top + 2, lw + 3, 9, "K");
      g.rect(x - R(lw / 2) - 1, top + 3, lw + 1, 7, "W");
      g.text(label, x - R(lw / 2), top + 1, { font: "silkscreen", color: "K" });
    }
  }
  // The falling ballot.
  if (drop != null && drop > 0 && drop < 0.85) {
    const u = drop / 0.85;
    const bw = Math.max(3, R(slotW * 0.8));
    const bh = Math.max(3, R(4 * k));
    const by = R(lerp(top - lidH - bh - R(14 * k), top - lidH + 1, u * u));
    const clipped = g.clip(x0 - 20, by - 4, w + 40, top - lidH + 1 - (by - 4));
    clipped.rect(x - R(bw / 2) - 1, by - 1, bw + 2, bh + 2, "K");
    clipped.rect(x - R(bw / 2), by, bw, bh, ballot);
    clipped.rect(x - R(bw / 2), by + R(bh / 2), bw, 1, "w");
  }
  return { slot: [x, top - lidH] };
}

/** A small dog on (x, y) facing `facing`, tail wag on steps, sitting or walking (travel). */
export function dog(g, x, y, { t = 0, seed = 1, facing = 1, travel = null, coat = "D", shade = "d", sit = false } = {}) {
  x = R(x);
  y = R(y);
  const f = facing < 0 ? -1 : 1;
  const P = (dx, dy, k) => g.px(x + f * dx, y + dy, k);
  const legs = travel != null ? Math.floor(Math.abs(travel) / 3) % 2 : 0;
  // Body.
  for (let dx = -4; dx <= 3; dx++) for (let dy = -5; dy <= -3; dy++) P(dx, dy, dy === -3 ? shade : coat);
  for (let dx = -5; dx <= 4; dx++) P(dx, -6, "K"), P(dx, -2, "K");
  P(-5, -5, "K"), P(-5, -4, "K"), P(-5, -3, "K");
  // Head.
  for (let dx = 3; dx <= 6; dx++) for (let dy = -8; dy <= -5; dy++) P(dx, dy, coat);
  P(7, -6, "K"), P(7, -7, coat), P(6, -8, "K"), P(5, -8, "K"), P(4, -9, shade), P(3, -9, "K");
  P(5, -7, "K");
  P(7, -6, "K");
  // Legs.
  if (sit) {
    P(-3, -1, "K"), P(-4, -1, "K"), P(2, -1, "K"), P(3, -1, "K");
  } else {
    P(-3 - legs, -1, "K"), P(-3 + legs, 0, "K"), P(-3 - legs, 0, "K");
    P(2 + legs, -1, "K"), P(2 - legs, 0, "K"), P(2 + legs, 0, "K");
  }
  // Tail wag.
  const wag = cycle(t, 2, 8, seed);
  P(-6, -6 - wag, "K");
  P(-7, -7 - wag, "K");
}

/**
 * The line of voters: n people (22 px street scale) along a polyline `path`
 * ([[x, y], ...], the head of the line first), facing the head. spacing px;
 * advance (px the line has shuffled forward; walkers' feet follow it);
 * exclude: clothing keys nobody may wear; extras: { kid, dog, wheelchair }
 * indexes into the line. Returns the people's [x, y].
 */
export function voterLine(g, path, { n = 8, spacing = 11, advance = 0, t = 0, seed = 1, exclude = null, extras = { kid: 2, dog: 4, wheelchair: 6 }, moving = false } = {}) {
  const segs = [];
  let total = 0;
  for (let i = 1; i < path.length; i++) {
    const L = Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]);
    segs.push({ a: path[i - 1], b: path[i], L, s0: total });
    total += L;
  }
  const at = (s) => {
    s = clamp(s, 0, total);
    for (const sg of segs) if (s <= sg.s0 + sg.L) {
      const u = (s - sg.s0) / (sg.L || 1);
      return [lerp(sg.a[0], sg.b[0], u), lerp(sg.a[1], sg.b[1], u), Math.sign(sg.a[0] - sg.b[0]) || 1];
    }
    const e = segs[segs.length - 1];
    return [e.b[0], e.b[1], Math.sign(e.a[0] - e.b[0]) || 1];
  };
  const pts = [];
  for (let i = 0; i < n; i++) {
    const s = i * spacing + R((hash(seed, i, 2) - 0.5) * 3) - advance;
    if (s < -spacing) continue;
    pts.push({ i, s: Math.max(0, s) });
  }
  // Draw back to front by y so nearer people overlap.
  const placed = pts.map((p) => ({ ...p, pos: at(p.s) })).sort((a, b) => a.pos[1] - b.pos[1]);
  const out = [];
  for (const p of placed) {
    const [px, py, face] = p.pos;
    const sd = seed * 31 + p.i * 7;
    const kid = extras && extras.kid === p.i;
    const opt = { era: "modern", kid, ...(exclude ? { exclude } : {}) };
    const look = outfit(sd, opt);
    if (extras && extras.wheelchair === p.i) {
      person(g, px, py - 1, { pose: "sit", chair: false, look, t, seed: sd, facing: face });
      g.ring(R(px) - face, R(py) - 4, 4, 4, 1, "K");
      g.px(R(px) - face, R(py) - 4, "m");
      g.rect(R(px) - face * 5, R(py) - 12, 1, 8, "K");
    } else {
      person(g, px, py, { pose: moving ? "walk" : "stand", travel: advance + p.i * 3, look, t, seed: sd, facing: face });
    }
    if (extras && extras.dog === p.i) dog(g, px - face * 7, py, { t, seed: sd, facing: face, travel: moving ? advance : null });
    out.push([R(px), R(py)]);
  }
  return out;
}

/** A neutral flag on a pole: pole base at (x, y), cloth in `field` with `stripe` bands, waving on steps. */
function poleFlag(g, x, y, { pole = 60, w = 22, h = 14, t = 0, seed = 1, field = "W", stripe = "w", canton = "m" } = {}) {
  x = R(x);
  y = R(y);
  g.rect(x, y - pole, 1, pole, "K");
  g.rect(x + 1, y - pole, 1, pole, "w");
  g.rect(x - 1, y - pole - 2, 3, 2, "y");
  const ph = step(t, 10) + hash(seed, 1) * 10;
  for (let i = 0; i < w; i++) {
    const wave = R(Math.sin(i * 0.45 - ph * 0.9) * 1.6 * (i / w));
    const top = y - pole + 1 + wave;
    for (let j = 0; j < h; j++) {
      let k = Math.floor(j / 2) % 2 ? stripe : field;
      if (i < w * 0.42 && j < h * 0.55) k = canton;
      if (i === w - 1 || j === 0 || j === h - 1) k = j === 0 && i < w - 1 ? k : "K";
      g.px(x + 2 + i, top + j, k);
    }
    g.px(x + 2 + i, top - 1, "K");
    g.px(x + 2 + i, top + h, "K");
  }
}

/**
 * The polling place, exterior: a tan-brick school gym standing on groundY,
 * `w` wide from x, with a flat parapet roof, high clerestory windows (lit
 * when `lit`), an entrance vestibule with glass double doors (door 0-1),
 * a VOTE HERE sign board with an arrow, an optional banner over the door
 * (banner, with bannerNext and flip 0-1 swapping it on a step), a neutral
 * flag, a sidewalk and the line of voters out of the door and round the
 * corner toward the viewer (queue n, advance, exclude, extras).
 * Returns { door: [x, y], path: [[x, y], ...], people }.
 */
export function pollingPlace(g, x, groundY, o = {}) {
  const { w = 260, height = 88, t = 0, seed = 1, kind = "gym", lit = false, door = 0, sign = "VOTE HERE", banner = null, bannerNext = null, flip = 0, name = null, queue = 10, advance = 0, exclude = null, extras = undefined, spacing = 11, moving = false, flag = {}, brick = ["T", "Q"], cornerDepth = 50 } = o;
  x = R(x);
  const y = R(groundY);
  const top = y - height;
  const [bk, bs] = brick;
  // Sidewalk in front.
  g.rect(x - 20, y, w + 60, 10, "v");
  g.rect(x - 20, y, w + 60, 1, "u");
  for (let sx = x - 20; sx < x + w + 40; sx += 16) g.rect(sx, y + 1, 1, 9, "u");
  g.rect(x - 20, y + 10, w + 60, 2, "u");
  // Main hall: brick with mortar courses and staggered joints.
  g.rect(x, top, w, height, "K");
  g.rect(x + 1, top + 1, w - 2, height - 1, bk);
  for (let yy = top + 6; yy < y; yy += 3) {
    g.rect(x + 1, yy, w - 2, 1, bs);
    const off = ((yy - top) / 3) % 2 ? 0 : 4;
    for (let xx = x + 2 + off; xx < x + w - 1; xx += 8) g.px(xx, yy + 1, bs);
  }
  // Soldier course and parapet coping.
  g.rect(x + 1, top + 1, w - 2, 4, bs);
  g.rect(x - 2, top - 3, w + 4, 4, "K");
  g.rect(x - 1, top - 2, w + 2, 2, "v");
  g.rect(x - 1, top - 2, w + 2, 1, "W");
  // Clerestory windows: a high band (gyms light from above).
  const winY = top + 10;
  const winH = 16;
  for (let wx = x + 12; wx + 20 < x + w - 8; wx += 28) {
    g.rect(wx - 1, winY - 1, 22, winH + 2, "K");
    const glass = lit ? "Y" : "N";
    g.rect(wx, winY, 20, winH, glass);
    if (lit) g.rect(wx, winY + winH - 4, 20, 4, "y");
    else {
      g.rect(wx, winY, 20, 5, "n");
      g.line(wx + 2, winY + winH - 2, wx + 9, winY + 1, "B");
    }
    for (let mx = wx + 5; mx < wx + 20; mx += 5) g.rect(mx, winY, 1, winH, "K");
    g.rect(wx - 2, winY + winH + 1, 24, 2, "v");
    if (lit) g.sparse(wx - 2, winY + winH + 3, 24, 6, "y");
  }
  if (kind === "library") {
    // A library: tall arched lower windows instead of blank gym brick.
    for (let wx = x + 104; wx + 14 < x + w - 8; wx += 30) {
      g.rect(wx - 1, y - 38, 16, 30, "K");
      g.rect(wx, y - 37, 14, 28, lit ? "y" : "B");
      g.rect(wx + 6, y - 37, 2, 28, "K");
    }
  }
  // Entrance vestibule near the left end.
  const ex = x + 34;
  const ew = 58;
  const eh = 46;
  const etop = y - eh;
  g.rect(ex - 2, etop - 6, ew + 4, eh + 6, "K");
  g.rect(ex - 1, etop - 5, ew + 2, eh + 5, "v");
  g.rect(ex - 1, etop - 5, ew + 2, 1, "W");
  g.rect(ex - 1, etop - 1, ew + 2, 1, "u");
  if (name) {
    const nw = textW(name, { font: "silkscreen" });
    g.text(name, ex + R(ew / 2 - nw / 2), etop - 6, { font: "silkscreen", color: "K" });
  }
  // Glass double doors.
  const dw = 34;
  const dx0 = ex + R((ew - dw) / 2);
  const dTop = etop + 8;
  g.rect(dx0 - 1, dTop - 1, dw + 2, y - dTop + 1, "K");
  g.rect(dx0, dTop, dw, y - dTop, lit ? "y" : "a");
  if (lit) g.sparse(dx0, dTop, dw, y - dTop, "Y");
  const op = clamp(door, 0, 1);
  const leaf = R(dw / 2 * (1 - op * 0.75));
  for (const side of [0, 1]) {
    const lx = side ? dx0 + dw - leaf : dx0;
    g.rect(lx, dTop, leaf, y - dTop, "K");
    if (leaf > 2) {
      g.rect(lx + 1, dTop + 1, leaf - 2, y - dTop - 2, lit ? "Y" : "n");
      g.line(lx + 1, y - 4, lx + leaf - 2, dTop + 4, lit ? "l" : "v");
      g.rect(side ? lx + 1 : lx + leaf - 2, dTop + 18, 1, 4, "m");
    }
  }
  // Banner over the door (flips on a step).
  const bannerText = flip >= 0.5 && bannerNext != null ? bannerNext : banner;
  if (bannerText) {
    const squash = flip > 0 && flip < 1 ? Math.abs(Math.cos(flip * Math.PI)) : 1;
    const bw = textW(bannerText, { font: "silkscreen" }) + 8;
    const bh = Math.max(1, R(11 * squash));
    const bx = Math.max(x + 3, ex + R(ew / 2 - bw / 2));
    const by = etop - 20 + R((11 - bh) / 2);
    g.rect(bx - 1, by - 1, bw + 2, bh + 2, "K");
    g.rect(bx, by, bw, bh, "W");
    if (squash > 0.8) g.text(bannerText, bx + 4, by + 1, { font: "silkscreen", color: "K" });
    g.px(bx - 1, by - 3, "K");
    g.px(bx + bw, by - 3, "K");
  }
  // VOTE HERE sign board on legs beside the door, with an arrow.
  if (sign) {
    const sw = textW(sign, { font: "silkscreen" }) + 6;
    const sx = ex + ew + 6;
    const sy = y - 26;
    g.rect(sx + 2, sy + 14, 1, 12, "K");
    g.rect(sx + sw - 3, sy + 14, 1, 12, "K");
    g.rect(sx - 1, sy - 1, sw + 2, 16, "K");
    g.rect(sx, sy, sw, 14, "W");
    g.text(sign, sx + 3, sy - 1, { font: "silkscreen", color: "K" });
    // Arrow pointing at the door.
    const ay = sy + 10;
    g.rect(sx + 6, ay, sw - 10, 1, "K");
    g.px(sx + 7, ay - 1, "K");
    g.px(sx + 7, ay + 1, "K");
    g.px(sx + 8, ay - 2, "K");
    g.px(sx + 8, ay + 2, "K");
  }
  // Flagpole at the right end of the lawn strip.
  poleFlag(g, x + w - 18, y, { pole: height + 14, t, seed, ...flag });
  // The line of voters: from the door along the sidewalk, round the corner.
  const doorPt = [ex + R(ew / 2), y + 5];
  const path = [doorPt, [x + w + 8, y + 5], [x + w + 8 + R(cornerDepth * 0.4), y + 5 + cornerDepth]];
  const people = queue > 0 ? voterLine(g, path, { n: queue, spacing, advance, t, seed, exclude, extras, moving }) : [];
  return { door: doorPt, path, people };
}

/**
 * The polling place inside: a school gym (or a library hall) filling w x h
 * from (x, y), floor line at 62 % of h: painted block walls, high windows
 * throwing shafts of light, a basketball hoop on the end wall (gym), wooden
 * floor with court lines, a row of voting booths, the poll workers' folding
 * table with a sticker roll, a ballot box, a VOTE HERE sign and a neutral
 * flag. booths: n; curtains: [0-1 per booth]; swish: [s since moved | null];
 * occupied: [bool]; box: { fill, drop }; workers: n (seated behind the
 * table; vest keys), exclude. Returns { floorY, booths: [[x, y]], box: [x,
 * y], table: [x, y], door: [x, y] }.
 */
export function pollingInterior(g, x = 0, y = 0, o = {}) {
  const { w = 480, h = 270, t = 0, seed = 1, kind = "gym", booths = 4, curtains = [], swish = [], occupied = [], box = {}, workers = 2, vest = ["z", "Z"], exclude = null, sign = "VOTE HERE", flag = {}, shafts = true, line = 4, advance = 0, moving = false } = o;
  const s = g.translate(x, y);
  const floorY = R(h * 0.55);
  // Walls: painted block, a darker dado, a coloured stripe.
  s.rect(0, 0, w, floorY, "v");
  for (let yy = 4; yy < floorY; yy += 5) s.rect(0, yy, w, 1, "u");
  for (let yy = 4, r = 0; yy < floorY; yy += 5, r++) for (let xx = (r % 2) * 6; xx < w; xx += 12) s.rect(xx, yy - 4, 1, 4, "u");
  s.rect(0, floorY - 34, w, 30, "u");
  s.rect(0, floorY - 36, w, 2, "y");
  for (let yy = floorY - 30; yy < floorY - 4; yy += 5) s.rect(0, yy, w, 1, "n");
  // High windows with light shafts falling across the room.
  const winY = 10;
  for (let wx = 20; wx + 36 < w; wx += 70) {
    s.rect(wx - 1, winY - 1, 38, 24, "K");
    s.rect(wx, winY, 36, 22, "l");
    s.rect(wx, winY, 36, 6, "W");
    for (let mx = wx + 9; mx < wx + 36; mx += 9) s.rect(mx, winY, 1, 22, "K");
    s.rect(wx, winY + 11, 36, 1, "K");
  }
  if (kind === "gym") {
    // Basketball hoop on the end wall.
    const hx = R(w * 0.5);
    s.rect(hx - 16, 30, 32, 22, "K");
    s.rect(hx - 15, 31, 30, 20, "W");
    s.frame(hx - 6, 40, 12, 9, "K");
    s.rect(hx - 1, 52, 2, 3, "K");
    s.rect(hx - 7, 54, 14, 2, "y");
    s.rect(hx - 7, 55, 14, 1, "K");
    for (let i = 0; i < 6; i++) s.px(hx - 6 + i * 2 + (i % 2), 57 + (i % 3), "w");
    s.line(hx - 6, 56, hx - 3, 64, "w");
    s.line(hx + 6, 56, hx + 3, 64, "w");
    s.line(hx - 3, 64, hx + 3, 64, "w");
  } else {
    // Library: bookshelves along the back wall.
    for (let bx = 8; bx + 60 < w; bx += 70) {
      s.rect(bx, floorY - 70, 60, 70, "K");
      s.rect(bx + 1, floorY - 69, 58, 68, "d");
      for (let sy = floorY - 66; sy < floorY - 4; sy += 13) {
        s.rect(bx + 1, sy + 10, 58, 2, "D");
        for (let bk = bx + 2; bk < bx + 58; bk += 3) s.rect(bk, sy + R(hash(seed, bk, sy) * 3), 2, 10 - R(hash(seed, bk, sy) * 3), ["P", "W", "y", "q", "m", "D"][Math.floor(hash(seed, bk, sy, 2) * 6)]);
      }
    }
  }
  // Floor: wooden planks, court lines.
  s.rect(0, floorY, w, h - floorY, "D");
  for (let yy = floorY + 3, k = 0; yy < h; yy += 3 + k, k++) s.rect(0, yy, w, 1, "d");
  for (let yy = floorY, r = 0; yy < h; yy += 4, r++) for (let xx = (r * 13) % 40; xx < w; xx += 40) s.px(xx, yy + 1, "d");
  s.rect(0, floorY, w, 1, "K");
  if (shafts) {
    // Sunlight from the high windows lands on the floor as slanted pools.
    for (let wx = 20; wx + 36 < w; wx += 70) {
      for (let r = 0; r < 26; r += 2) {
        const yy = floorY + 8 + r;
        const xx = wx + 40 + R(r * 1.2);
        s.sparse(xx, yy, 40, 2, "y");
      }
    }
  }
  if (kind === "gym") {
    s.rect(0, floorY + 14, w, 1, "W");
    s.ring(R(w * 0.5), floorY + 14, 80, 18, 1, "W");
  }
  // Neutral flag in the corner.
  poleFlag(s, 14, floorY + 30, { pole: 70, t, seed, ...flag });
  // VOTE HERE sign on the wall.
  if (sign) {
    const sw = textW(sign, { font: "silkscreen" }) * 2 + 10;
    const sx = R(w * 0.5) - R(sw / 2);
    const sy = floorY - 62 + (kind === "gym" ? -0 : 0);
    if (kind !== "gym") {
      s.rect(sx - 1, 6, sw + 2, 22, "K");
      s.rect(sx, 7, sw, 20, "W");
      s.text(sign, sx + 5, 7, { font: "silkscreen", color: "K", scale: 2 });
    } else {
      const sw1 = textW(sign, { font: "silkscreen" }) + 8;
      const sx1 = R(w * 0.5) + 30;
      s.rect(sx1 - 1, sy - 1, sw1 + 2, 13, "K");
      s.rect(sx1, sy, sw1, 11, "W");
      s.text(sign, sx1 + 4, sy, { font: "silkscreen", color: "K" });
    }
  }
  // Booths along the back.
  const bScale = 15;
  const out = { floorY, booths: [], box: null, table: null, door: [w - 12, floorY + 20] };
  const by = floorY + 30;
  for (let i = 0; i < booths; i++) {
    const bx = R(w * 0.16) + i * 32;
    votingBooth(s, bx, by, { scale: bScale, curtain: curtains[i] ?? 0, swish: swish[i] ?? null, occupied: occupied[i] ?? false, t, seed: seed + i });
    out.booths.push([bx + x, by + y]);
  }
  // Poll workers' folding table with a sticker roll.
  const tx = R(w * 0.72);
  const ty = floorY + 64;
  for (let i = 0; i < workers; i++) {
    const wx = tx - 18 + i * 30;
    const look = { ...outfit(seed * 5 + i, { era: "modern", ...(exclude ? { exclude } : {}) }), coat: vest[0], coatShade: vest[1] };
    person(s, wx, ty - 2, { pose: "sit", chair: false, look, t, seed: seed * 5 + i, facing: 1 });
  }
  s.rect(tx - 34, ty - 10, 68, 3, "K");
  s.rect(tx - 33, ty - 10, 66, 1, "W");
  s.rect(tx - 33, ty - 9, 66, 1, "w");
  s.rect(tx - 30, ty - 7, 1, 8, "K");
  s.rect(tx + 29, ty - 7, 1, 8, "K");
  s.line(tx - 30, ty - 7, tx - 26, ty, "K");
  s.line(tx + 29, ty - 7, tx + 25, ty, "K");
  // Papers, a pen cup and the sticker roll.
  s.rect(tx - 24, ty - 12, 10, 2, "W");
  s.rect(tx - 24, ty - 11, 10, 1, "w");
  s.rect(tx + 14, ty - 15, 5, 5, "K");
  s.rect(tx + 15, ty - 14, 3, 4, "m");
  s.rect(tx - 4, ty - 15, 7, 5, "K");
  s.rect(tx - 3, ty - 14, 5, 3, "W");
  s.px(tx - 1, ty - 13, "y");
  out.table = [tx + x, ty + y];
  // The line of voters waiting at the table, back to the door at the right.
  if (line > 0) out.line = voterLine(s, [[tx + 44, ty + 2], [w + 12, ty + 2]], { n: line, spacing: 14, advance, t, seed: seed + 3, exclude, extras: { kid: 1, dog: -1, wheelchair: -1 }, moving });
  // Ballot box near the table.
  const bxp = R(w * 0.56);
  const byp = floorY + 76;
  ballotBox(s, bxp, byp, { scale: 16, t, seed, ...box });
  out.box = [bxp + x, byp + y];
  return out;
}

// ================================================================ REPORT CARD + THERMOMETER

/**
 * A school report card, w x h with its top-left at (x, y): an ink header
 * band with the title, ruled rows (label at the left, a mark box at the
 * right), a grade box with a big letter, a row of gold stars and a thumb
 * tack. rows: [label | [label, mark]]; grade: a letter or "" (empty box);
 * stars: how many of starMax are gold (the rest are outlines); glint: index
 * of a star that sparkles (or -1); pin 0-1 (null = pinned): the card flies
 * down from above and pins with a bounce; marks 0-1: marker ticks drawn
 * into the row boxes one after another; flutter: the free corners lift on
 * steps (0 still, 1 breezy). paper / ink / rule / header keys. Under w 44
 * the words become greeking lines (a card in a hand). Returns { pin: [x, y] }.
 */
export function reportCard(g, x, y, { w = 84, h = 104, title = "REPORT CARD", rows: lines = ["READING", "MATH", "CONDUCT", "EFFORT"], grade = "A", stars = 3, starMax = 5, glint = -1, pin = null, marks = 0, flutter = 0.5, t = 0, seed = 1, paper = "b", ink = "K", rule = "w", header = "K", gold = ["y", "Y"], shadow = true, gradeLabel = "GRADE" } = {}) {
  x = R(x);
  y = R(y);
  let dy = 0;
  let dx = 0;
  if (pin != null && pin < 1) {
    const u = clamp(pin, 0, 1);
    const fall = backOut(clamp(u / 0.7, 0, 1));
    dy = R((1 - fall) * -(h + 30));
    dx = R(Math.sin(u * 9) * 3 * (1 - u));
  }
  const X = x + dx;
  const Y = y + dy;
  const mini = w < 44;
  // Corner flutter: the bottom corners lift by 0-2 px on 10 fps steps.
  const n = step(t, 10);
  const lift = (c) => (flutter > 0 ? Math.floor(hash(seed, c, Math.floor(n / 2)) * (1 + 2 * flutter)) : 0);
  const liftL = lift(1);
  const liftR = lift(2);
  if (shadow && (pin == null || pin >= 0.7)) g.rect(X + 2, Y + 2, w, h, "a");
  g.rect(X - 1, Y - 1, w + 2, h + 2, ink);
  g.rect(X, Y, w, h, paper);
  // Lifted corners: cut a small triangle and show the underside.
  const corner = (cx, dir, l) => {
    for (let i = 0; i <= l; i++) {
      for (let j = 0; j <= l - i; j++) g.px(cx + dir * i, Y + h - 1 - j, i + j === l ? ink : i + j === l - 1 ? "w" : shadow ? "a" : paper);
    }
  };
  if (liftL) corner(X, 1, liftL + 1);
  if (liftR) corner(X + w - 1, -1, liftR + 1);
  // Header band.
  const hh = mini ? 5 : 13;
  g.rect(X, Y, w, hh, header);
  if (!mini && title) {
    const tw = textW(title, { font: "silkscreen" });
    if (tw <= w - 4) g.text(title, X + R((w - tw) / 2), Y + 2, { font: "silkscreen", color: paper });
    else g.text(title, X + R((w - textW(title, { font: "pixelify" })) / 2), Y + 1, { font: "pixelify", color: paper });
  }
  // Rows: label + mark box, full width under the header.
  const rowH = mini ? 4 : 12;
  const rowTop = Y + hh + (mini ? 2 : 3);
  const footH = mini ? 11 : 40;
  const items = (lines || []).map((r) => (Array.isArray(r) ? r : [r, null]));
  const nRows = items.length;
  const shown = clamp(marks, 0, 1) * nRows;
  items.forEach(([label, mark], i) => {
    const ry = rowTop + i * rowH;
    if (ry + rowH > Y + h - footH) return;
    const right = X + w - 4;
    g.rect(X + 3, ry + rowH - 1, right - X - 3, 1, rule);
    if (mini) {
      g.rect(X + 2, ry + 1, R((right - X - 6) * (0.45 + hash(seed, i) * 0.45)), 1, "m");
      return;
    }
    const bx = right - 10;
    g.clip(X + 2, ry, bx - X - 4, rowH).text(String(label), X + 4, ry, { font: "pixelify", color: ink });
    // Mark box at the right end of the row.
    g.frame(bx, ry + 2, 9, 8, ink);
    g.rect(bx + 1, ry + 3, 7, 6, "W");
    const tick = clamp(shown - i, 0, 1);
    if (mark) g.text(String(mark), bx + 2, ry + 1, { font: "pixelify", color: ink });
    else if (tick > 0) {
      // A marker tick in two strokes (short down, long up).
      const pts = [[bx + 2, ry + 5], [bx + 4, ry + 7], [bx + 9, ry]];
      const segA = clamp(tick * 2, 0, 1);
      const segB = clamp(tick * 2 - 1, 0, 1);
      g.line(pts[0][0], pts[0][1], R(lerp(pts[0][0], pts[1][0], segA)), R(lerp(pts[0][1], pts[1][1], segA)), ink);
      if (segB > 0) g.line(pts[1][0], pts[1][1], R(lerp(pts[1][0], pts[2][0], segB)), R(lerp(pts[1][1], pts[2][1], segB)), ink);
    }
  });
  // Footer: the grade box at the right, the stars to its left.
  const gb = mini ? 9 : 24;
  const gx = X + w - gb - (mini ? 2 : 4);
  const gy = Y + h - gb - (mini ? 2 : 4);
  g.rect(gx, gy, gb, gb, ink);
  g.rect(gx + 1, gy + 1, gb - 2, gb - 2, "W");
  if (grade) {
    if (mini) g.rect(gx + 3, gy + 2, 3, 5, ink);
    else textC(g, grade, gx + gb / 2 + 1, gy + 3, { font: "silkscreen", color: ink, scale: 2 });
  }
  if (!mini && gradeLabel) g.text(gradeLabel, gx - textW(gradeLabel, { font: "silkscreen" }) - 2, gy + 8, { font: "silkscreen", color: ink });
  // Stars: their own row above the footer (beside the grade box on a mini card).
  const sr = mini ? 2 : 4;
  const sp = mini ? 5 : Math.min(14, Math.floor((w - 10) / Math.max(1, starMax)));
  const sy = mini ? gy + R(gb / 2) : gy - 8;
  const s0 = mini ? X + 4 : X + R(w / 2 - ((starMax - 1) * sp) / 2);
  for (let i = 0; i < starMax; i++) {
    const sx = s0 + i * sp;
    if (mini && sx + sr > gx - 1) break;
    if (i < stars) star(g, sx, sy, sr, { fill: gold[0], light: gold[1], ink, glint: i === glint && cycle(t, 4, 8) < 2 });
    else star(g, sx, sy, sr, { fill: paper, light: paper, ink: "w" });
  }
  // Thumb tack.
  const tp = [X + R(w / 2), Y + 2];
  if (pin == null || pin >= 0.78) {
    g.rect(tp[0] - 2, tp[1] - 2, 5, 4, ink);
    g.rect(tp[0] - 1, tp[1] - 1, 3, 2, "m");
    g.px(tp[0] - 1, tp[1] - 1, "W");
  }
  return { pin: tp };
}

/**
 * A thermometer gauge standing on (x, y) (ground point under its stand),
 * h px tall: a cream board with a rounded top, a glass tube with ink
 * outline, a bulb, a liquid column at `value` (0-100) in `liquid` keys,
 * ticks every 10 and a long `half` line (an accent dashed line across the
 * board, labelled `halfLabel`), the `label` stacked down the board when it
 * fits, optional `tag` lines on a card swinging from the top, and
 * `markers` [{ value, label }] little flags at given levels. settle: seconds
 * since the level last moved (the meniscus sloshes and settles; null = still).
 * rise 0-1 (overshoot allowed): springs up out of the ground (clipped at y).
 * Small h (< 50) draws a mini gauge without words. Returns { top: [x, y],
 * level: [x, y] } (the liquid's top).
 */
export function thermometer(g, x, y, { h = 96, value = 50, half = 50, halfLabel = null, label = "APPROVAL", tag = null, markers = [], settle = null, rise = 1, t = 0, seed = 1, liquid = ["R", "r"], board = "b", ink = "K", accent = "Y", ticks = 10, numbers = null } = {}) {
  x = R(x);
  y = R(y);
  const mini = h < 50;
  const bw = mini ? 9 : 30;
  const off = R((1 - rise) * (h + 4));
  // Everything is clipped at the ground line, so a rising gauge pops out of it.
  const G = g.clip(x - 300, y - 600, 600, 600);
  const Y = y + off;
  const top = Y - h;
  const bx = x - R(bw / 2);
  // Stand (hidden in the ground when rising).
  G.rect(x - R(bw / 2) - 2, Y - 3, bw + 4, 3, ink);
  G.rect(x - R(bw / 2) - 1, Y - 2, bw + 2, 1, "m");
  // Board with a rounded top.
  const bh = h - 3;
  const btop = Y - 3 - bh;
  G.rect(bx - 1, btop + 3, bw + 2, bh - 3, ink);
  G.ellipse(x, btop + R(bw / 2), R(bw / 2) + 1, R(bw / 2) + 1, ink);
  G.rect(bx, btop + 3, bw, bh - 4, board);
  G.ellipse(x, btop + R(bw / 2), R(bw / 2), R(bw / 2), board);
  G.rect(bx, btop + R(bw / 2), 1, bh - R(bw / 2) - 1, "W");
  // Tube and bulb.
  const tw = mini ? 3 : 6;
  const tubeX = mini ? x - 1 : x - 1;
  const br = mini ? 3 : 7;
  const bulbY = Y - 3 - br - (mini ? 2 : 4);
  const tubeTop = btop + (mini ? 4 : 8);
  const tubeBot = bulbY - br + 2;
  G.rect(tubeX - 1, tubeTop - 1, tw + 2, tubeBot - tubeTop + 2, ink);
  G.rect(tubeX, tubeTop, tw, tubeBot - tubeTop, "h");
  const bcx = tubeX + (tw >> 1);
  G.ellipse(bcx, bulbY, br + 1, br + 1, ink);
  G.ellipse(bcx, bulbY, br, br, liquid[0]);
  G.px(bcx - R(br / 2), bulbY - R(br / 2), "W");
  for (let i = 0; i < br; i++) G.px(bcx + R(br * 0.4) + (i % 2), bulbY + i - 1, liquid[1]);
  // Level.
  const scaleTop = tubeTop + (mini ? 1 : 3);
  const scaleBot = tubeBot - 1;
  const lvlY = (v) => R(lerp(scaleBot, scaleTop, clamp(v, 0, 100) / 100));
  let slosh = 0;
  if (settle != null && settle >= 0) slosh = R(Math.sin(step(settle, 10) * 2.1) * 1.4 * Math.exp(-settle * 2.5));
  const ly = clamp(lvlY(value) + slosh, tubeTop, scaleBot);
  G.rect(tubeX, ly, tw, tubeBot - ly + 1, liquid[0]);
  G.rect(tubeX + tw - 1, ly + 1, 1, tubeBot - ly, liquid[1]);
  G.rect(tubeX, ly, tw, 1, liquid[1] === "r" ? "l" : "l");
  G.px(tubeX, ly, "W");
  // Glass highlight.
  for (let yy = tubeTop + 1; yy < ly; yy += 1) if (yy % 4 !== 0) G.px(tubeX, yy, "W");
  // Ticks.
  const tickX = tubeX + tw + 1;
  for (let v = 0; v <= 100; v += ticks) {
    const yy = lvlY(v);
    const major = v % 50 === 0;
    G.rect(tickX, yy, mini ? 1 : major ? 4 : 2, 1, ink);
    if (numbers && !mini && major) G.text(String(v), tickX + 5, yy - 5, { font: "pixelify", color: ink });
  }
  // The half line across the board (dashed accent on ink).
  if (half != null) {
    const yy = lvlY(half);
    for (let xx = bx - (mini ? 2 : 5); xx < bx + bw + (mini ? 2 : 5); xx++) G.px(xx, yy, (xx - bx) % 3 === 2 ? ink : accent);
    G.rect(bx - (mini ? 2 : 5), yy - 1, 1, 3, ink);
    G.rect(bx + bw + (mini ? 1 : 4), yy - 1, 1, 3, ink);
    if (halfLabel && !mini) {
      const lw = textW(halfLabel, { font: "silkscreen" });
      G.rect(bx + bw + 6, yy - 5, lw + 3, 10, ink);
      G.text(halfLabel, bx + bw + 7, yy - 4, { font: "silkscreen", color: accent });
    }
  }
  // Label stacked down the left half of the board.
  if (label && !mini) {
    const chars = String(label).split("");
    const pitch = 7;
    const room = tubeBot - tubeTop - 4;
    if (chars.length * pitch <= room) {
      const lx = bx + 4;
      chars.forEach((ch, i) => G.text(ch, lx + (ch === "I" ? 1 : 0), tubeTop + 1 + i * pitch, { font: "silkscreen", color: ink }));
    }
  }
  // Markers: little flags on the right at given levels.
  for (const m of markers) {
    const yy = lvlY(m.value);
    const mx = bx + bw + 2;
    G.rect(mx, yy, 6, 1, ink);
    if (m.label && !mini) {
      const lw = textW(m.label, { font: "silkscreen" });
      G.rect(mx + 6, yy - 5, lw + 3, 10, ink);
      G.rect(mx + 7, yy - 4, lw + 1, 8, "W");
      G.text(m.label, mx + 7, yy - 5, { font: "silkscreen", color: ink });
    }
  }
  // A tag swinging from the top on a string.
  if (tag && !mini) {
    const linesT = Array.isArray(tag) ? tag : tag.lines || [];
    const swing = R(Math.sin(t * 2.2 + seed) * 2);
    const ax = bx + bw - 3;
    const ay = btop + 4;
    const tw2 = Math.max(...linesT.map((s) => textW(s, { font: "pixelify" }))) + 6;
    const th = linesT.length * 11 + 4;
    const tx = ax + 10 + swing;
    const ty = ay + 6;
    G.line(ax, ay, tx + 3, ty, "m");
    G.rect(tx - 1, ty - 1, tw2 + 2, th + 2, ink);
    G.rect(tx, ty, tw2, th, "W");
    G.rect(tx + 2, ty + 1, 2, 2, "m");
    linesT.forEach((s, i) => G.text(s, tx + 3, ty + 1 + i * 11, { font: "pixelify", color: ink }));
  }
  return { top: [x, btop], level: [x, ly] };
}

// ================================================================ LESSON CAR

/**
 * A pigeon standing on (x, y), about 9 x 8 px (scale 2 doubles it). pose:
 * "walk" (head bobs with `travel`, so it never slides), "peck", "stand",
 * "flap" (wings up on steps). facing 1 | -1.
 */
export function pigeon(g, x, y, { t = 0, seed = 1, travel = null, facing = 1, pose = "walk", scale = 1, body = "m", light = "w", sheen = "p" } = {}) {
  x = R(x);
  y = R(y);
  let frame = 0;
  if (pose === "walk") frame = Math.floor(Math.abs(travel ?? t * 12) / 2) % 4;
  else if (pose === "peck") frame = cycle(t, 6, 8, seed) < 2 ? 4 : 0;
  else if (pose === "flap") frame = cycle(t, 2, 12, seed) ? 5 : 0;
  // 12 x 10 grid, head at the right (facing 1): m body, w wing, s neck sheen.
  const BASE = [
    "........KKK.",
    ".......KmmmK",
    ".......KmKmKx",
    ".......KssmK",
    "...KKKKsssK.",
    "..KwwwwwssK.",
    "KKmwKwKwwwK.",
    "KmmmwKwKwK..",
    ".KKKmmmmK...",
    ".....T..T...",
  ];
  const PECK = [
    "............",
    "............",
    "............",
    "............",
    "...KKKKK....",
    "..KwwwwwKKK.",
    "KKmwKwKwssmK",
    "KmmmwKwKwsmKx",
    ".KKKmmmmK.K.",
    ".....T..T...",
  ];
  const FLAP = [
    "..KK....KKK.",
    ".KwwK..KmmmK",
    ".KwwwK.KmKmKx",
    "..KwwwKKssmK",
    "...KwwwsssK.",
    "..KmmwwwssK.",
    "KKmmmmmmmmK.",
    "KmmmmmmmmK..",
    ".KKKmmmmK...",
    ".....T..T...",
  ];
  const map = { m: body, w: light, s: sheen, x: "Q" };
  let src = frame === 4 ? PECK : frame === 5 ? FLAP : BASE;
  const bob = [0, 1, 0, 0][frame] ?? 0;
  const rowsP = src.map((r, j) => {
    let line = r;
    if (pose === "walk" && j === 9) line = frame % 2 ? "....T...T..." : ".....T.T....";
    return line.split("").map((c) => (c === "." || c === "K" || c === "T" ? c : map[c] || c)).join("");
  });
  const s = Math.max(1, scale | 0);
  const W0 = 12;
  const top = y - 10 * s + 1;
  const flip = facing < 0;
  rowsP.forEach((r, j) => {
    for (let i = 0; i < r.length; i++) {
      const c = r[i];
      if (c === ".") continue;
      const yy = top + (j + (j < 4 && frame < 4 ? bob : 0)) * s;
      const xx = flip ? x + (W0 - 1 - i - 6) * s : x + (i - 6) * s;
      g.rect(xx, yy, s, s, c);
    }
  });
}

// Side-view body profile in metres (x forward, y up from the ground).
const CAR_SIDE = [[-2.0, 0.28], [2.0, 0.28], [2.06, 0.62], [1.96, 0.82], [1.0, 0.98], [0.32, 1.46], [-1.38, 1.48], [-1.92, 1.0], [-2.02, 0.62]];
const CAR_GLASS = [[0.86, 1.02], [0.34, 1.38], [-1.3, 1.4], [-1.74, 1.02]];

/**
 * A small driving-school car, side view, standing on (x, y) (ground under
 * the car's middle), facing 1 (right) or -1. scale px/m (16: about 66 px
 * long, a 1.5x hero-prop exaggeration beside 11 px/m street people).
 * body: [fill, shade] (cream by default); text: painted along the doors
 * (e.g. "LEARNER") when it fits; topper: a roof sign with a big `letter`;
 * the roof `badge` slot point is returned for a scene to pin a badge on.
 * travel: px rolled (turns the hubcaps; never slides); jolt 0-1: a brake
 * jolt (the nose dips and springs back, the heads lurch, dust at the
 * tyres); skid 0-1: tyre smoke and skid marks behind; heads: two occupant
 * silhouettes. Returns { badge: [x, y], front: [x, y], rear: [x, y] }.
 */
export function lessonCar(g, x, y, { scale = 16, facing = 1, t = 0, seed = 1, travel = 0, jolt = 0, skid = 0, body = ["b", "w"], light = "W", text = null, sign = "LEARNER", topper = true, letter = "L", heads = true, lamps = true, shadow = true } = {}) {
  x = R(x);
  y = R(y);
  const k = scale;
  const f = facing < 0 ? -1 : 1;
  const ju = clamp(jolt, 0, 1);
  const dip = ju > 0 && ju < 1 ? Math.sin(ju * Math.PI) * (ju < 0.5 ? 1 : 0.6) : 0;
  // Pitch: the nose drops `dip` * 2 px, the tail lifts 1.
  const pitch = (mx) => (mx / 2) * dip * 2;
  const P = (mx, my) => [x + f * mx * k, y - my * k + pitch(mx)];
  if (shadow) g.ellipse(x, y + 1, R(2.1 * k), 2, "a");
  // Skid marks and smoke (behind the car).
  if (skid > 0) {
    const len = R(skid * 3 * k);
    for (const wx of [-1.3, 1.3]) {
      const [sx] = P(wx, 0);
      g.rect(f > 0 ? R(sx) - len : R(sx), y, len, 1, "K");
    }
    for (let i = 0; i < 5; i++) {
      const u = (skid * 2 + i * 0.21) % 1;
      const [sx] = P(-1.3 - u * 1.6, 0);
      const r = 2 + u * 5;
      g.opacity(0.75 - u * 0.5).ellipse(sx, y - 3 - u * 6, r, r * 0.7, i % 2 ? "w" : "h");
    }
  }
  // Wheels.
  const wr = Math.max(4, R(0.33 * k));
  const wheel = (mx) => {
    const [wx] = P(mx, 0);
    const cx = R(wx);
    const cy = y - wr;
    g.ellipse(cx, cy, wr, wr, "K");
    g.ellipse(cx, cy, wr - 1, wr - 1, "a");
    g.ellipse(cx, cy, R(wr * 0.5), R(wr * 0.5), "w");
    const ang = (travel / wr) * f;
    for (let i = 0; i < 2; i++) {
      const a = ang + (i * Math.PI) / 2;
      g.px(R(cx + Math.cos(a) * (wr * 0.5 - 1)), R(cy + Math.sin(a) * (wr * 0.5 - 1)), "m");
      g.px(R(cx - Math.cos(a) * (wr * 0.5 - 1)), R(cy - Math.sin(a) * (wr * 0.5 - 1)), "m");
    }
    g.px(cx, cy, "K");
  };
  // Body polygon (ink, then fill a pixel inside).
  const pts = CAR_SIDE.map(([mx, my]) => P(mx, my));
  const grow = (list, d) => {
    const cx = list.reduce((a, p) => a + p[0], 0) / list.length;
    const cy = list.reduce((a, p) => a + p[1], 0) / list.length;
    return list.map(([px, py]) => [px + Math.sign(px - cx) * d, py + Math.sign(py - cy) * d]);
  };
  g.poly(grow(pts, 1), "K");
  g.poly(pts, body[0]);
  // Lower body shade and a lit shoulder line.
  const [ax, ay] = P(-2.0, 0.55);
  const [bx2] = P(2.0, 0.55);
  g.clip(Math.min(ax, bx2), ay, Math.abs(bx2 - ax) + 1, R(0.3 * k)).poly(pts, body[1]);
  for (let i = 0; i <= 40; i++) {
    const mx = lerp(-1.85, 1.9, i / 40);
    const [px, py] = P(mx, mx > 0.95 ? 0.9 : 0.96);
    g.px(R(px), R(py), light);
  }
  // Wheel arches.
  for (const mx of [-1.3, 1.3]) {
    const [wx] = P(mx, 0);
    g.ellipse(R(wx), y - wr, wr + 2, wr + 2, "K");
    g.ellipse(R(wx), y - wr + 1, wr + 1, wr + 1, "a");
  }
  wheel(-1.3);
  wheel(1.3);
  // Glass and pillars.
  const glass = CAR_GLASS.map(([mx, my]) => P(mx, my));
  g.poly(glass, "K");
  g.poly(grow(glass, -1), "n");
  const [pbx, pby] = P(-0.42, 1.4);
  g.rect(R(pbx) - 1, R(pby), 3, R(0.38 * k), body[0]);
  g.rect(R(pbx) - 1, R(pby), 1, R(0.38 * k), "K");
  g.rect(R(pbx) + 1, R(pby), 1, R(0.38 * k), "K");
  // Occupants: far driver (dark), near passenger.
  if (heads) {
    const lurch = R(dip * 2) * f;
    for (const [mx, near] of [[0.0, false], [-0.15, true]]) {
      const [hx, hy] = P(mx, 1.3);
      const cx = R(hx + (near ? 0 : f * 4) + lurch);
      const cy = R(hy);
      const hr = Math.max(2, R(0.19 * k));
      g.ellipse(cx, cy, hr, hr, near ? "K" : "a");
      if (near) {
        g.ellipse(cx, cy, hr - 1, hr - 1, "2");
        g.rect(cx - hr + 1, cy - hr, hr * 2 - 2, 2, "d");
        g.px(cx + f * (hr - 1), cy - 1, "K");
      }
      g.rect(cx - hr + 1, cy + hr, hr * 2 - 1, 3, near ? "K" : "a");
    }
  }
  // Glass glint.
  const [gx0, gy0] = P(0.7, 1.12);
  g.px(R(gx0), R(gy0), "h");
  g.px(R(gx0) - f, R(gy0) + 1, "h");
  // Door line and handle.
  const [dx0, dy0] = P(-0.42, 1.0);
  const [dx1, dy1] = P(-0.42, 0.35);
  g.line(R(dx0), R(dy0), R(dx1), R(dy1), body[1]);
  const [hx2, hy2] = P(-0.62, 0.88);
  g.rect(R(hx2) - 1, R(hy2), 3, 1, "K");
  // Lights.
  if (lamps) {
    const [fx, fy] = P(1.98, 0.74);
    g.rect(R(fx) - (f > 0 ? 2 : 0), R(fy), 3, 2, "K");
    g.px(R(fx) - (f > 0 ? 1 : -1), R(fy), "l");
    const [rx, ry] = P(-1.98, 0.84);
    g.rect(R(rx) - (f > 0 ? 0 : 2), R(ry), 3, 3, "K");
    g.px(R(rx) + (f > 0 ? 1 : -1), R(ry) + 1, "R");
  }
  // Painted lettering along the doors.
  if (text) {
    const tw = textW(text, { font: "silkscreen" });
    const [lx0] = P(-1.95, 0);
    const [lx1] = P(1.95, 0);
    if (tw <= Math.abs(lx1 - lx0)) {
      const [cxT, cyT] = P(0, 0.74);
      g.text(text, R(cxT - tw / 2), R(cyT) - 4, { font: "silkscreen", color: "K" });
    }
  }
  // Roof topper: a sign reading `sign` (or the big `letter` when it would
  // not fit); the badge slot sits above it.
  let badge = P(-0.6, 1.7);
  if (topper) {
    const [rx, ry] = P(-0.55, 1.48);
    const signW = sign ? textW(sign, { font: "silkscreen" }) + 4 : 0;
    const useText = sign && signW <= 3.6 * k;
    const tw = useText ? signW : Math.max(9, R(0.9 * k));
    const th = useText ? 9 : Math.max(7, R(0.5 * k));
    const tx0 = R(rx - tw / 2);
    const ty0 = R(ry) - th - 1;
    g.rect(R(rx) - 4, ty0 + th, 1, 2, "K");
    g.rect(R(rx) + 4, ty0 + th, 1, 2, "K");
    g.rect(tx0 - 1, ty0 - 1, tw + 2, th + 2, "K");
    g.rect(tx0, ty0, tw, th, "W");
    g.rect(tx0, ty0 + th - 1, tw, 1, "w");
    if (useText) g.text(sign, tx0 + 2, ty0 - 2, { font: "silkscreen", color: "K" });
    else {
      const lh = th - 3;
      const lx = R(rx - 2);
      g.rect(lx, ty0 + 1, 2, lh, "K");
      g.rect(lx, ty0 + 1 + lh - 2, 5, 2, "K");
    }
    badge = [R(rx), ty0 - 6];
  }
  // Dust kicked up by a brake jolt.
  if (ju > 0 && ju < 0.6) {
    for (const mx of [-1.3, 1.3]) {
      const [wx] = P(mx, 0);
      const r = 1 + ju * 6;
      g.opacity(0.7 * (1 - ju / 0.6)).ellipse(R(wx) + f * R(ju * 6), y - 2, r, r * 0.6, "T");
    }
  }
  return { badge: [R(badge[0]), R(badge[1])], front: P(2.06, 0.5).map(R), rear: P(-2.02, 0.5).map(R) };
}

/** Shoe sprite at (x, y) = the ball of the foot, pointing right; kind "sneaker" | "dress". */
function shoe(g, x, y, { kind = "sneaker", size = 1, flip = false } = {}) {
  const S = kind === "sneaker"
    ? ["..KKKK....", ".KWWWWKK..", "KWWWhWWWK.", "KWwWWWWWWK", "KmmmmmmmmK", ".KKKKKKKK."]
    : ["..KKKK....", ".KaaaaKK..", "KaaaaaaaK.", "KacaaaaaaK", "KKKKKKKKKK"];
  const s = Math.max(1, size | 0);
  S.forEach((r, j) => {
    for (let i = 0; i < r.length; i++) {
      const c = r[i];
      if (c === ".") continue;
      const xx = flip ? x - (i - 5) * s - s : x + (i - 5) * s;
      g.rect(xx, y + (j - 3) * s, s, s, c);
    }
  });
}

/** A pedal: arm from (ax, ay) down to a pad centred on (px, py), padW wide; pressed pads sink. */
function pedal(g, ax, ay, px, py, { padW = 9, padH = 4, glint = false, t = 0 } = {}) {
  g.line(ax, ay, px, py - 1, "K");
  g.line(ax + 1, ay, px + 1, py - 1, "m");
  g.rect(px - R(padW / 2) - 1, py - 1, padW + 2, padH + 2, "K");
  g.rect(px - R(padW / 2), py, padW, padH, "a");
  for (let i = 0; i < padW; i += 2) g.rect(px - R(padW / 2) + i, py + 1, 1, padH - 2, "c");
  g.rect(px - R(padW / 2), py, padW, 1, "m");
  if (glint) {
    const n = cycle(t, 4, 10);
    const gx = px + R(padW / 2) - 1;
    const gy = py - 2;
    g.px(gx, gy, "W");
    if (n > 0) {
      g.px(gx - 1, gy, "l");
      g.px(gx + 1, gy, "l");
      g.px(gx, gy - 1, "l");
      g.px(gx, gy + 1, "l");
    }
    if (n === 2) {
      g.px(gx - 2, gy, "Y");
      g.px(gx + 2, gy, "Y");
      g.px(gx, gy - 2, "Y");
      g.px(gx, gy + 2, "Y");
    }
  }
}

/**
 * The lesson car as a front cutaway two-shot, w x h from (x, y): the front
 * of the car sliced away like a dollhouse, showing the cabin shell in
 * section, both front seats, the dashboard with the steering wheel on the
 * driver's side, and below it the footwells: the driver's accelerator and
 * brake and the passenger's SECOND brake pedal, joined by the dual-control
 * rod. driverSide: "right" | "left" (seen from the front, a left-hand-drive
 * car has its driver on the right). driver / passenger: callbacks (g, x, y,
 * t) at each seat point (an upper body sits on it; the dashboard covers the
 * lap) or null for the generic defaults (a suited driver with a lapel slot,
 * a passenger in a neutral sweater with a clipboard). steer -1..1 turns the
 * wheel; press: [driver brake 0-1, passenger brake 0-1]; hover 0-1 lifts the
 * passenger's sneaker over the pedal and wiggles it; glint 0-1 sparkles the
 * passenger pedal; jolt 0-1 lurches everyone forward; card: { text, flip
 * 0-1 } a card on the dashboard. wheelDy (default 0) lowers the steering
 * wheel by that many px (clear of a short driver's face). Returns { driver: [x, y], passenger: [x,
 * y], lapel: [x, y], pedal: [x, y], card: [x, y], wheel: [x, y] }.
 */
export function lessonCarInterior(g, x = 0, y = 0, o = {}) {
  const { w = 240, h = 170, t = 0, seed = 1, driverSide = "right", driver = null, passenger = null, steer = 0, press = [0, 0], hover = 0, glint = 0, jolt = 0, card = null, body = ["b", "w"], seat = ["q", "a"], back = "p", driverLook = null, passengerLook = null, wheelDy = 0 } = o;
  const s = g.translate(x, y);
  const cx = R(w / 2);
  const dSide = driverSide === "left" ? -1 : 1;
  const lurch = jolt > 0 && jolt < 1 ? R(Math.sin(jolt * Math.PI) * 2) : 0;
  // Shell geometry.
  const shellW = Math.min(w - 16, 176);
  const x0 = cx - R(shellW / 2);
  const x1 = x0 + shellW;
  const roofY = 26;
  const dashY = 86;
  const floorY = h - 34;
  const sill = h - 22;
  // Wheels peeking under the sills.
  for (const wx of [x0 + 14, x1 - 14]) {
    s.rect(wx - 9, sill - 4, 18, 22, "K");
    s.rect(wx - 8, sill - 3, 16, 20, "a");
    for (let yy = sill - 1; yy < sill + 16; yy += 3) s.rect(wx - 8, yy, 16, 1, "c");
  }
  // Outer shell: roof curve, pillars, sills (body colour) in section.
  const shell = [[x0 + 18, roofY], [x1 - 18, roofY], [x1 - 6, roofY + 26], [x1, sill - 20], [x1, sill], [x0, sill], [x0, sill - 20], [x0 + 6, roofY + 26]];
  const grow = (list, d) => list.map(([px, py]) => [px + Math.sign(px - cx) * d, py + Math.sign(py - (roofY + sill) / 2) * d]);
  s.poly(grow(shell, 1), "K");
  s.poly(shell, body[0]);
  // Cut face: hatched band just inside the outline.
  const inner = grow(shell, -4);
  s.poly(inner, "K");
  const cav = grow(shell, -5);
  s.poly(cav, back);
  // Cabin back: upholstered rear seats and the rear window strip.
  s.rect(x0 + 16, roofY + 6, shellW - 32, 16, "K");
  s.rect(x0 + 17, roofY + 7, shellW - 34, 14, "n");
  s.rect(x0 + 17, roofY + 7, shellW - 34, 4, "B");
  for (let i = 0; i < 6; i++) s.px(x0 + 30 + i * 22, roofY + 16 - (i % 3), "y");
  s.rect(x0 + 10, roofY + 24, shellW - 20, floorY - roofY - 24, back);
  for (let xx = x0 + 14; xx < x1 - 10; xx += 8) s.rect(xx, roofY + 28, 1, floorY - roofY - 32, "q");
  // Front seats (behind the occupants) with headrests.
  const seatX = { d: cx + dSide * 38, p: cx - dSide * 38 };
  for (const sx of [seatX.d, seatX.p]) {
    s.rect(sx - 18, 66, 36, floorY - 66, "K");
    s.rect(sx - 17, 67, 34, floorY - 68, seat[0]);
    s.rect(sx - 17, 67, 2, floorY - 68, "p");
    s.rect(sx - 9, 50, 18, 13, "K");
    s.rect(sx - 8, 51, 16, 11, seat[0]);
    s.rect(sx - 8, 51, 16, 1, "p");
    s.rect(sx - 4, 63, 1, 3, "K");
    s.rect(sx + 3, 63, 1, 3, "K");
  }
  // Occupants (upper bodies; the dashboard hides their laps).
  const seatY = dashY + 10;
  const dPt = [seatX.d + lurch * dSide * 0, seatY + lurch];
  const pPt = [seatX.p, seatY + lurch];
  const dl = driverLook || { skin: ["1", "2"], hair: ["d", "K"], hairStyle: "parted", coat: ["a", "K"], shirt: "W", tie: "m" };
  const pl = passengerLook || { skin: ["3", "4"], hair: ["K", "a"], hairStyle: "short", coat: ["P", "q"], shirt: "W", tie: null };
  const lapel = [dPt[0] - 5, dPt[1] - 26];
  if (driver) driver(s, dPt[0], dPt[1], t);
  else genericBust(s, dPt[0], dPt[1] - 2 + lurch, { size: "hero", look: dl, pose: "front", t, seed: seed + 1 });
  if (passenger) passenger(s, pPt[0], pPt[1], t);
  else {
    genericBust(s, pPt[0], pPt[1] - 2 + lurch, { size: "hero", look: pl, pose: "front", t, seed: seed + 2 });
    // Clipboard held at the chest.
    const bx = pPt[0] - 7;
    const by = pPt[1] - 22 + lurch;
    s.rect(bx - 1, by - 1, 14, 17, "K");
    s.rect(bx, by, 12, 15, "D");
    s.rect(bx + 1, by + 2, 10, 12, "W");
    s.rect(bx + 4, by - 1, 4, 2, "m");
    for (let i = 0; i < 4; i++) s.rect(bx + 2, by + 4 + i * 3, 6 + (i % 2) * 2, 1, "m");
    s.rect(bx - 2, by + 8, 4, 3, pl.skin[0]);
    s.rect(bx + 11, by + 8, 3, 3, pl.skin[0]);
  }
  // Dashboard across the cabin.
  s.rect(x0 + 8, dashY, shellW - 16, 14, "K");
  s.rect(x0 + 9, dashY + 1, shellW - 18, 3, "c");
  s.rect(x0 + 9, dashY + 4, shellW - 18, 9, "a");
  s.rect(x0 + 9, dashY + 1, shellW - 18, 1, "m");
  for (const vx of [cx - 10, cx + 4]) {
    s.rect(vx, dashY + 6, 7, 4, "K");
    for (let i = 0; i < 3; i++) s.rect(vx + 1, dashY + 7 + i, 5, 1, i % 2 ? "c" : "m");
  }
  // Steering wheel in front of the driver (turning with `steer`).
  const wcx = seatX.d;
  const wcy = dashY - 5 + wheelDy;
  const wrx = 15;
  const wry = 10;
  s.ring(wcx, wcy, wrx + 1, wry + 1, 3, "K");
  s.ring(wcx, wcy, wrx, wry, 1, "c");
  const ang = steer * 0.9;
  for (const base of [Math.PI / 2, Math.PI * 1.2, -Math.PI * 0.2]) {
    const a = base + ang;
    s.line(wcx, wcy, R(wcx + Math.cos(a) * wrx), R(wcy + Math.sin(a) * wry), "K");
  }
  s.rect(wcx - 3, wcy - 2, 7, 4, "K");
  s.rect(wcx - 2, wcy - 1, 5, 2, "m");
  // Hands on the rim at ten and two (they travel with the wheel).
  for (const base of [Math.PI * 1.15, -Math.PI * 0.15]) {
    const a = base + ang;
    const hx = R(wcx + Math.cos(a) * wrx);
    const hy = R(wcy + Math.sin(a) * wry);
    s.rect(hx - 2, hy - 2, 5, 4, "K");
    s.rect(hx - 1, hy - 1, 3, 2, dl.skin[0]);
  }
  // The lesson card on the passenger side of the dash.
  const cardPt = [cx, dashY + 13];
  if (card) {
    const flip = clamp(card.flip ?? 1, 0, 1);
    const squash = Math.abs(Math.cos(flip * Math.PI));
    const cw = card.text ? textW(card.text, { font: "silkscreen" }) + 6 : 24;
    const ch = 12;
    const ww = Math.max(1, R(cw * squash));
    const cxp = cardPt[0] - R(ww / 2);
    s.rect(cxp - 1, cardPt[1] - ch - 1, ww + 2, ch + 2, "K");
    s.rect(cxp, cardPt[1] - ch, ww, ch, flip >= 0.5 ? "W" : "b");
    if (flip >= 0.5 && squash > 0.85 && card.text) s.text(card.text, cxp + 3, cardPt[1] - ch, { font: "silkscreen", color: "K" });
    else if (flip < 0.5 && ww > 6) for (let i = 0; i < 3; i++) s.rect(cxp + 2, cardPt[1] - ch + 3 + i * 3, ww - 4, 1, "w");
  }
  // Footwells under the dash.
  const fwY = dashY + 14;
  s.rect(x0 + 10, fwY, shellW - 20, floorY - fwY, "a");
  s.rect(x0 + 10, floorY - 3, shellW - 20, 3, "c");
  s.rect(cx - 6, fwY, 12, floorY - fwY, "K");
  s.rect(cx - 5, fwY, 10, floorY - fwY - 3, "c");
  for (let yy = fwY + 3; yy < floorY - 3; yy += 4) s.rect(cx - 4, yy, 8, 1, "a");
  // Pedals: driver's accelerator and brake, the passenger's second brake.
  const pd = clamp(press[0], 0, 1);
  const pp = clamp(press[1], 0, 1);
  const pivotY = fwY + 1;
  const dBrakeX = seatX.d - dSide * 6;
  const gasX = seatX.d + dSide * 9;
  const pBrakeX = seatX.p + dSide * 2;
  const padY = (u) => fwY + 20 + R(u * 4);
  // The dual-control rod joins the two brake arms across the tunnel.
  s.line(pBrakeX, pivotY + 2 + R(pp * 2), dBrakeX, pivotY + 2 + R(Math.max(pd, pp) * 2), "m");
  s.line(pBrakeX, pivotY + 3 + R(pp * 2), dBrakeX, pivotY + 3 + R(Math.max(pd, pp) * 2), "K");
  pedal(s, gasX, pivotY, gasX, fwY + 16, { padW: 4, padH: 8 });
  pedal(s, dBrakeX, pivotY, dBrakeX + R(Math.max(pd, pp) * 1), padY(Math.max(pd, pp)), { padW: 12, padH: 5 });
  pedal(s, pBrakeX, pivotY, pBrakeX + R(pp * 1), padY(pp), { padW: 12, padH: 5, glint: glint > 0 && glint < 1, t });
  // Legs and feet: shins from under the dash to the shoes.
  const dShoeX = gasX - dSide * 2;
  const dShoeY = fwY + 24;
  s.rect(seatX.d - 2, fwY, 9, dShoeY - fwY - 4, "K");
  s.rect(seatX.d - 1, fwY, 7, dShoeY - fwY - 4, "a");
  shoe(s, dShoeX, dShoeY, { kind: "dress", flip: dSide < 0 });
  const wig = hover > 0 ? [0, 1, 0, -1][cycle(t, 4, 10)] : 0;
  const lift = R(hover * 9) + (hover > 0 ? Math.abs(wig) : 0);
  const pShoeY = padY(pp) + 2 - lift;
  const pShoeX = pBrakeX + wig;
  s.rect(pShoeX - 4, fwY, 9, pShoeY - fwY - 3, "K");
  s.rect(pShoeX - 3, fwY, 7, pShoeY - fwY - 3, "q");
  s.rect(pShoeX - 3, fwY, 1, pShoeY - fwY - 3, "p");
  shoe(s, pShoeX, pShoeY, { kind: "sneaker", flip: dSide > 0 });
  // Floor mats.
  s.rect(seatX.d - 16, floorY - 4, 32, 1, "K");
  s.rect(seatX.p - 16, floorY - 4, 32, 1, "K");
  return { driver: [dPt[0] + x, dPt[1] + y], passenger: [pPt[0] + x, pPt[1] + y], lapel: [lapel[0] + x, lapel[1] + y], pedal: [pBrakeX + x, padY(pp) + y], card: [cardPt[0] + x, cardPt[1] + y], wheel: [wcx + x, wcy + y] };
}

/**
 * The pedal insert: a close-up of a footwell, w x h from (x, y): a big brake
 * pedal (grooved rubber pad, steel arm from under the dash) with the
 * dual-control rod running off toward the other footwell, and a sneaker
 * (scale 3) that hovers (hover 0-1, wiggling on steps), presses (press 0-1:
 * the pad sinks) or lifts away (lift 0-1). glint 0-1 sparkles the pad.
 * Returns { pad: [x, y] }.
 */
export function dualPedals(g, x = 0, y = 0, { w = 160, h = 100, t = 0, press = 0, hover = 0, lift = 0, glint = 0, shoeKind = "sneaker", leg = ["q", "p"], floor = "c" } = {}) {
  const s = g.translate(x, y);
  s.rect(0, 0, w, h, "a");
  // Under-dash shadow, carpet with a mat.
  s.rect(0, 0, w, 14, "K");
  s.rect(0, 14, w, 1, "c");
  s.rect(0, h - 22, w, 22, floor);
  for (let xx = 0; xx < w; xx += 3) s.px(xx + ((xx / 3) % 2), h - 20 + (xx % 5), "a");
  s.rect(12, h - 18, w - 24, 2, "K");
  // The rod to the other pedal.
  const pu = clamp(press, 0, 1);
  const armX = R(w * 0.58);
  const padCX = armX - 6 + R(pu * 2);
  const padCY = R(h * 0.58) + R(pu * 10);
  s.rect(0, 22 + R(pu * 3), armX, 3, "K");
  s.rect(0, 23 + R(pu * 3), armX, 1, "m");
  // Arm.
  for (let i = -2; i <= 2; i++) s.line(armX + i, 10, padCX + i, padCY - 4, i === -2 ? "w" : i === 2 ? "K" : "m");
  s.rect(armX - 4, 8, 9, 6, "K");
  s.rect(armX - 3, 9, 7, 4, "c");
  // Pad.
  const pw = 40;
  const ph = 14;
  s.rect(padCX - pw / 2 - 1, padCY - 1, pw + 2, ph + 2, "K");
  s.rect(padCX - pw / 2, padCY, pw, ph, "c");
  for (let i = 2; i < pw - 2; i += 4) s.rect(padCX - pw / 2 + i, padCY + 2, 2, ph - 4, "a");
  s.rect(padCX - pw / 2, padCY, pw, 1, "m");
  if (glint > 0 && glint < 1) {
    const n = cycle(t, 4, 10);
    const gx = padCX + pw / 2 - 3;
    const gy = padCY - 2;
    const L = [0, 2, 4, 2][n];
    s.rect(gx - L, gy, L * 2 + 1, 1, "l");
    s.rect(gx, gy - L, 1, L * 2 + 1, "l");
    s.px(gx, gy, "W");
  }
  // Sneaker and shin.
  const wig = hover > 0 && pu < 0.1 ? [0, 2, 0, -2][cycle(t, 4, 10)] : 0;
  const up = R(clamp(hover, 0, 1) * 18 + clamp(lift, 0, 1) * 70) - (hover > 0 && pu < 0.1 ? Math.abs(wig) : 0);
  const shoeX = padCX - 4 + wig;
  const shoeY = padCY - 5 - up + R(pu * 2);
  const shinX = shoeX - 28;
  s.poly([[shinX - 12, -2], [shinX + 12, -2], [shoeX + 2, shoeY - 6], [shoeX - 16, shoeY - 6]], "K");
  s.poly([[shinX - 10, -2], [shinX + 10, -2], [shoeX, shoeY - 7], [shoeX - 14, shoeY - 7]], leg[0]);
  s.line(shinX - 9, -2, shoeX - 13, shoeY - 7, leg[1]);
  shoe(s, shoeX, shoeY, { kind: shoeKind, size: 3 });
  return { pad: [padCX + x, padCY + y] };
}

// ================================================================ PORTRAIT HALL

/** The default painting inside a frame: a dark varnished backdrop, a drape, a generic sitter. */
function defaultPortrait(g, x, y, w, h, t, seed) {
  g.rect(x, y, w, h, "a");
  g.dither(x, y, w, R(h * 0.45), "d", "a");
  g.rect(x, y, R(w * 0.3), h, "d");
  for (let yy = y; yy < y + h; yy += 3) g.px(x + R(w * 0.3) - 1, yy, "D");
  genericBust(g, x + R(w / 2), y + h + 2, { size: "hero", look: { skin: ["1", "2"], hair: ["d", "K"], hairStyle: "parted", coat: ["K", "K"], shirt: "W", tie: "m" }, pose: "front", t, seed });
}

/**
 * A gilt picture frame, outer w x h with its top-left at (x, y): ink rim,
 * gold moulding lit top-left and shaded bottom-right, corner rosettes and a
 * beaded lip, the canvas inside (portrait(g, x, y, w, h, t) paints it, or a
 * generic painted sitter; empty: true leaves only the painted backdrop, for
 * a figure who has stepped out), a brass name plaque under it and a picture
 * lamp over it (lampOn: warm spill on the frame, dust motes in the beam).
 * Returns { inner: {x, y, w, h}, sill: [x, y], plaque: [x, y] }.
 */
export function giltFrame(g, x, y, { w = 54, h = 72, t = 0, seed = 1, portrait = null, empty = false, plaque = null, lamp = true, lampOn = true, gold = ["y", "Y", "d"], border = 5 } = {}) {
  x = R(x);
  y = R(y);
  const [gf, gl, gs] = gold;
  const b = border;
  g.rect(x - 1, y - 1, w + 2, h + 2, "K");
  g.rect(x, y, w, h, gf);
  g.rect(x, y, w, 1, gl);
  g.rect(x, y, 1, h, gl);
  g.rect(x, y + h - 1, w, 1, gs);
  g.rect(x + w - 1, y, 1, h, gs);
  // Beading along the moulding's middle.
  const mid = R(b / 2);
  for (let i = 2; i < w - 2; i += 2) {
    g.px(x + i, y + mid, gl);
    g.px(x + i, y + h - 1 - mid, gs);
  }
  for (let j = 2; j < h - 2; j += 2) {
    g.px(x + mid, y + j, gl);
    g.px(x + w - 1 - mid, y + j, gs);
  }
  // Corner rosettes.
  for (const [cx, cy] of [[x + mid, y + mid], [x + w - 1 - mid, y + mid], [x + mid, y + h - 1 - mid], [x + w - 1 - mid, y + h - 1 - mid]]) {
    g.rect(cx - 1, cy - 1, 3, 3, "K");
    g.px(cx, cy, gl);
  }
  // Inner lip and canvas.
  const ix = x + b;
  const iy = y + b;
  const iw = w - 2 * b;
  const ih = h - 2 * b;
  g.rect(ix - 1, iy - 1, iw + 2, ih + 2, "K");
  const canvas = g.clip(ix, iy, iw, ih);
  if (empty) {
    canvas.rect(ix, iy, iw, ih, "a");
    canvas.dither(ix, iy, iw, R(ih * 0.45), "d", "a");
    canvas.rect(ix, iy, R(iw * 0.3), ih, "d");
    for (let yy = iy; yy < iy + ih; yy += 3) canvas.px(ix + R(iw * 0.3) - 1, yy, "D");
  } else if (portrait) portrait(canvas, ix, iy, iw, ih, t);
  else defaultPortrait(canvas, ix, iy, iw, ih, t, seed);
  // Varnish glint.
  canvas.px(ix + 1, iy + 1, "w");
  // Picture lamp.
  if (lamp) {
    const lx = x + R(w / 2);
    const ly = y - 7;
    g.rect(lx, ly + 1, 1, 6, "K");
    g.rect(lx - 9, ly - 1, 19, 4, "K");
    g.rect(lx - 8, ly, 17, 2, gf);
    g.rect(lx - 8, ly, 17, 1, gl);
    if (lampOn) {
      g.rect(lx - 7, ly + 2, 15, 1, "l");
      g.sparse(x + 2, y + 1, w - 4, 3, "l");
      canvas.sparse(ix, iy, iw, 5, "y");
      // Dust motes drifting in the beam.
      for (let i = 0; i < 4; i++) {
        const u = (t * 0.15 + hash(seed, i, 9)) % 1;
        g.px(lx - 8 + R(hash(seed, i, 3) * 16 + Math.sin(t + i) * 2), ly + 3 + R(u * 10), "l");
      }
    }
  }
  // Name plaque.
  let pl = [x + R(w / 2), y + h + 3];
  if (plaque) {
    const font = textW(plaque, { font: "silkscreen" }) <= w - 4 ? "silkscreen" : "pixelify";
    const pw = Math.min(w + 10, textW(plaque, { font }) + 6);
    const px0 = x + R(w / 2 - pw / 2);
    const py0 = y + h + 3;
    g.rect(px0 - 1, py0 - 1, pw + 2, 11, "K");
    g.rect(px0, py0, pw, 9, gf);
    g.rect(px0, py0, pw, 1, gl);
    g.clip(px0 + 1, py0, pw - 2, 9).text(plaque, px0 + 3, py0 + (font === "silkscreen" ? -1 : -2), { font, color: "K" });
    pl = [px0 + R(pw / 2), py0];
  }
  return { inner: { x: ix, y: iy, w: iw, h: ih }, sill: [x + R(w / 2), y + h], plaque: pl };
}

/**
 * The hall of portraits, filling w x h from (x, y): a long gallery wall
 * (damask-patterned upper wall in N/B/n, a gold dado rail, dark wainscot),
 * a skylight band at the top, a herringbone parquet floor, velvet ropes on
 * brass posts, and a row of identical gilt frames. frames: a count (spaced
 * in `slot` px slots, default 60, so 8 fill 480) or an explicit list of
 * { x (centre), w, h, plaque, tall }. portrait(g, i, x, y, w, h, t) paints
 * frame i (the film draws its sitters here); empty: [bool] or (i) => bool
 * (the sitter has stepped out). wallText: painted letters on the wall above
 * the frames (an in-world act card). guard / tourist: x positions or null.
 * rope: velvet key. Returns { floorY, frames: [{ outer, inner, sill,
 * plaque, stand: [x, y] }] } (stand: where a figure lands on the parquet).
 */
export function portraitHall(g, x = 0, y = 0, o = {}) {
  const { w = 480, h = 270, t = 0, seed = 1, frames = 8, slot = 60, frameW = 50, frameH = 72, portrait = null, empty = null, plaques = null, wallText = null, guard = null, tourist = null, rope = "P", ropes = true, lampsOn = true, exclude = null } = o;
  const s = g.translate(x, y);
  const floorY = R(h * 0.74);
  // Wall: damask diamonds on the upper wall.
  s.rect(0, 0, w, floorY, "B");
  for (let yy = 22, r = 0; yy < floorY - 34; yy += 8, r++) {
    for (let xx = (r % 2) * 6; xx < w; xx += 12) {
      s.px(xx, yy, "n");
      s.px(xx - 1, yy + 1, "n");
      s.px(xx + 1, yy + 1, "n");
      s.px(xx, yy + 2, "n");
    }
  }
  // Skylight band and cornice.
  s.rect(0, 0, w, 12, "N");
  s.rect(0, 2, w, 6, "v");
  for (let xx = 0; xx < w; xx += 20) s.rect(xx, 2, 2, 6, "u");
  s.sparse(0, 12, w, 10, "n");
  s.rect(0, 12, w, 3, "K");
  s.rect(0, 13, w, 1, "y");
  s.rect(0, 15, w, 4, "N");
  // Wainscot and dado rail.
  s.rect(0, floorY - 32, w, 32, "d");
  for (let xx = 6; xx < w; xx += 40) {
    s.frame(xx, floorY - 26, 32, 20, "K");
    s.rect(xx + 1, floorY - 25, 30, 1, "D");
  }
  s.rect(0, floorY - 34, w, 3, "K");
  s.rect(0, floorY - 33, w, 1, "y");
  // Painted wall text (an act card).
  if (wallText) {
    const tw = textW(wallText, { font: "silkscreen", scale: 2 });
    s.text(wallText, R(w / 2 - tw / 2), 22, { font: "silkscreen", scale: 2, color: "y", shadow: "K" });
  }
  // Frames.
  const list = Array.isArray(frames) ? frames : Array.from({ length: frames }, (_, i) => ({ x: R(slot / 2 + i * slot), plaque: plaques ? plaques[i] : null }));
  const out = [];
  list.forEach((f, i) => {
    const fw = f.w ?? (f.tall ? R(frameW * 1.3) : frameW);
    const fh = f.h ?? (f.tall ? R(frameH * 1.35) : frameH);
    const fx = R(f.x - fw / 2);
    const fy = floorY - 40 - fh;
    const isEmpty = typeof empty === "function" ? empty(i) : Array.isArray(empty) ? !!empty[i] : false;
    const r = giltFrame(s, fx, fy, { w: fw, h: fh, t, seed: seed + i, plaque: f.plaque ?? null, empty: isEmpty, lampOn: lampsOn, portrait: portrait ? (cg, ix, iy, iw, ih, tt) => portrait(cg, i, ix + x, iy + y, iw, ih, tt) : null });
    out.push({ outer: { x: fx + x, y: fy + y, w: fw, h: fh }, inner: { x: r.inner.x + x, y: r.inner.y + y, w: r.inner.w, h: r.inner.h }, sill: [r.sill[0] + x, r.sill[1] + y], plaque: [r.plaque[0] + x, r.plaque[1] + y], stand: [R(f.x) + x, floorY + 18 + y] });
  });
  // Parquet: staggered blocks with dark seams and a sheen on alternate blocks.
  s.rect(0, floorY, w, h - floorY, "D");
  for (let yy = floorY + 3, r = 0; yy < h; yy += 5, r++) {
    s.rect(0, yy, w, 1, "d");
    for (let xx = (r % 2) * 8 - 8; xx < w; xx += 16) {
      s.rect(xx, yy - 4, 1, 4, "d");
      if ((xx / 16 + r) % 3 === 0) s.rect(xx + 2, yy - 4, 6, 1, "y");
    }
  }
  s.rect(0, floorY, w, 3, "d");
  s.rect(0, floorY, w, 1, "K");
  // Velvet ropes on brass posts in front of the wall.
  if (ropes) {
    const ry = floorY + 8;
    const posts = [];
    for (let px = 0; px <= w; px += slot) posts.push(px);
    posts.forEach((px) => {
      s.rect(px - 1, ry - 14, 3, 16, "K");
      s.rect(px, ry - 13, 1, 14, "y");
      s.rect(px - 2, ry - 16, 5, 3, "K");
      s.rect(px - 1, ry - 15, 3, 1, "Y");
      s.rect(px - 3, ry + 1, 7, 2, "K");
    });
    for (let i = 0; i + 1 < posts.length; i++) {
      const a = posts[i];
      const b2 = posts[i + 1];
      for (let xx = a + 1; xx < b2; xx++) {
        const u = (xx - a) / (b2 - a);
        const sag = R(Math.sin(u * Math.PI) * 6 + Math.sin(t * 1.3 + i) * 0.4 * Math.sin(u * Math.PI));
        s.px(xx, ry - 12 + sag, "K");
        s.px(xx, ry - 11 + sag, rope);
        s.px(xx, ry - 10 + sag, "K");
      }
    }
  }
  // Staff and visitors (texture): a guard rocking on his heels, a tourist with an audio guide.
  if (guard != null) {
    const rock = cycle(t, 4, 3, seed) === 1 ? 1 : 0;
    const look = { ...outfit(seed + 40, { era: "modern", role: "office", ...(exclude ? { exclude } : {}) }), coat: "a", coatShade: "K", pants: "a", pantsShade: "K", tie: null };
    person(s, guard, floorY + 30 - rock, { pose: "stand", look, t, seed: seed + 40, facing: -1 });
    s.rect(guard - 3, floorY + 30 - rock - 23, 7, 2, "K");
  }
  if (tourist != null) {
    const look = outfit(seed + 41, { era: "modern", ...(exclude ? { exclude } : {}) });
    const r = person(s, tourist, floorY + 34, { pose: "hold", item: "photo", look, t, seed: seed + 41, facing: 1 });
    s.rect(r.hand[0], r.hand[1] - 8, 2, 4, "K");
  }
  return { floorY: floorY + y, frames: out };
}

// ================================================================ OFFICE

/**
 * An executive office (illustrative, not a copy of any real room), w x h
 * from (x, y): warm panelled walls, a tall window behind the desk with
 * drapes (window(g, w, h, t) paints the view; the glass, mullions and a
 * glint go over it), two furled flags on stands (neutral cloth keys), a
 * wall clock whose hand ticks each second, a big carved wooden desk with a
 * name plate (nameplate: { text, chip: key | null, flip 0-1 } - the chip
 * spins edge-on and swaps on the half), a pen stand, an in-tray and a desk
 * lamp, and a tall chair. sitter(g, x, y, t): drawn at the seat point (the
 * desk line hides the lap) or null for an empty chair; sitterLook: the
 * generic default's look. stir: the drapes' hems sway on steps. Layout
 * follows w, so two w = 240 offices side by side make an identical split.
 * Returns { window: {x, y, w, h}, seat: [x, y], deskTop, nameplate: [x, y],
 * tray: [x, y] }.
 */
export function office(g, x = 0, y = 0, o = {}) {
  const { w = 480, h = 270, t = 0, seed = 1, window: view = null, sitter = undefined, sitterLook = null, nameplate = null, stir = 1, drapes = ["y", "D"], flags = [{ cloth: "W", shade: "w" }, { cloth: "W", shade: "w" }], wood = ["D", "d"], lamp = true, clock = true } = o;
  const s = g.translate(x, y);
  const cx = R(w / 2);
  const deskTop = R(h * 0.78);
  // Walls: warm panels with mouldings.
  s.rect(0, 0, w, h, "u");
  s.rect(0, 0, w, 10, "v");
  s.rect(0, 10, w, 2, "K");
  s.rect(0, 12, w, 2, "y");
  for (let px = 10; px < w; px += 56) {
    s.frame(px, 22, 44, deskTop - 40, "n");
    s.rect(px + 1, 23, 42, 1, "v");
  }
  // The window.
  const ww = Math.min(140, R(w * 0.3));
  const wh = Math.min(R(h * 0.48), 130);
  const wx = cx - R(ww / 2);
  const wy = deskTop - 14 - wh;
  s.rect(wx - 8, wy - 8, ww + 16, wh + 16, "K");
  s.rect(wx - 7, wy - 7, ww + 14, wh + 14, "W");
  s.rect(wx - 7, wy - 7, ww + 14, 1, "W");
  s.rect(wx - 7, wy + wh + 3, ww + 14, 4, "v");
  s.rect(wx - 1, wy - 1, ww + 2, wh + 2, "K");
  const glass = s.clip(wx, wy, ww, wh);
  if (view) view(glass.translate(wx, wy), ww, wh, t);
  else {
    glass.rect(wx, wy, ww, wh, "N");
    glass.rect(wx, wy + R(wh * 0.4), ww, wh, "B");
    glass.rect(wx, wy + R(wh * 0.7), ww, wh, "n");
    for (let i = 0; i < 8; i++) {
      const bw = 12 + R(hash(seed, i) * 14);
      const bh = 12 + R(hash(seed, i, 2) * 26);
      glass.rect(wx + i * 22 - 4, wy + wh - bh, bw, bh, "v");
    }
  }
  // Mullions and a glint.
  for (let i = 1; i < 3; i++) s.rect(wx + R((i * ww) / 3) - 1, wy, 3, wh, "W");
  s.rect(wx, wy + R(wh * 0.42) - 1, ww, 3, "W");
  for (let i = 1; i < 3; i++) s.rect(wx + R((i * ww) / 3) + 1, wy, 1, wh, "w");
  s.rect(wx, wy + R(wh * 0.42) + 1, ww, 1, "w");
  s.px(wx + 2, wy + 2, "W");
  s.line(wx + 4, wy + 10, wx + 10, wy + 4, "h");
  // Drapes with tiebacks; the hems sway on steps.
  const [dk, ds] = drapes;
  for (const side of [-1, 1]) {
    const dx0 = side < 0 ? wx - 30 : wx + ww + 8;
    const sway = stir ? R(Math.sin(step(t, 8) * 0.7 + side) * stir) : 0;
    for (let i = 0; i < 22; i++) {
      const fold = i % 5 === 4 || i % 5 === 0 ? ds : dk;
      const tie = R(wy + wh * 0.6);
      const pinch = side < 0 ? R(Math.max(0, i - 10) * 0.6) : R(Math.max(0, 11 - i) * 0.6);
      for (let yy = wy - 14; yy < deskTop + 8; yy++) {
        const nearTie = Math.abs(yy - tie) < 14 ? pinch * (1 - Math.abs(yy - tie) / 14) : 0;
        const xx = dx0 + i - side * R(nearTie) + (yy > deskTop - 10 ? sway : 0);
        s.px(xx, yy, fold);
      }
    }
    s.rect(dx0 - 1, wy - 15, 24, 1, "K");
    s.rect(dx0, R(wy + wh * 0.6), 22, 2, "y");
    s.rect(dx0, R(wy + wh * 0.6) + 1, 22, 1, "K");
  }
  s.rect(wx - 34, wy - 17, ww + 68, 3, "K");
  s.rect(wx - 33, wy - 16, ww + 66, 1, "y");
  // Furled flags on stands, beyond the drapes.
  flags.slice(0, 2).forEach((fl, i) => {
    const side = i === 0 ? -1 : 1;
    const fx = side < 0 ? wx - 46 : wx + ww + 46;
    const top = wy - 10;
    s.rect(fx, top, 1, deskTop - top + 4, "K");
    s.rect(fx + 1, top, 1, deskTop - top + 4, "y");
    s.rect(fx - 2, top - 5, 5, 5, "K");
    s.rect(fx - 1, top - 4, 3, 3, "Y");
    const mir = (pts) => pts.map(([a, b]) => [side < 0 ? a : 2 * fx - a + 1, b]);
    s.poly(mir([[fx - 2, top + 1], [fx + 12, top + 6], [fx + 10, top + 34], [fx + 5, top + 58], [fx - 3, top + 60], [fx - 4, top + 30]]), "K");
    s.poly(mir([[fx - 1, top + 2], [fx + 10, top + 7], [fx + 9, top + 34], [fx + 4, top + 57], [fx - 2, top + 58], [fx - 3, top + 30]]), fl.cloth);
    for (let yy = top + 8; yy < top + 54; yy += 7) s.line(...(side < 0 ? [fx - 1, yy, fx + 8, yy + 5] : [fx + 2, yy, fx - 7, yy + 5]), fl.shade);
    for (let i = -2; i <= 4; i += 2) s.px(side < 0 ? fx + i : fx - i + 1, top + 59 + (i & 2 ? 1 : 0), "y");
    s.rect(fx - 3, top + 62, 7, 2, "y");
    for (const by of [top + 20, top + 40]) s.rect(side < 0 ? fx - 3 : fx - 8, by, 12, 1, "y");
    s.rect(fx - 4, deskTop + 2, 9, 3, "K");
  });
  // Wall clock (left wall), the hand ticks once a second.
  if (clock) {
    const ccx = R(w * 0.12);
    const ccy = 46;
    s.ellipse(ccx, ccy, 10, 10, "K");
    s.ellipse(ccx, ccy, 9, 9, "y");
    s.ellipse(ccx, ccy, 7, 7, "W");
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      s.px(R(ccx + Math.cos(a) * 6), R(ccy + Math.sin(a) * 6), i % 3 === 0 ? "K" : "w");
    }
    const sec = Math.floor(t + hash(seed, 5) * 60);
    const a = (sec / 60) * Math.PI * 2 - Math.PI / 2;
    s.line(ccx, ccy, R(ccx + Math.cos(a) * 6), R(ccy + Math.sin(a) * 6), "K");
    s.line(ccx, ccy, ccx + 3, ccy - 2, "K");
    s.px(ccx, ccy, "y");
  }
  // Chair back, then the sitter.
  const seat = [cx, deskTop];
  s.rect(cx - 17, deskTop - 44, 35, 46, "K");
  s.rect(cx - 16, deskTop - 43, 33, 44, "a");
  s.rect(cx - 16, deskTop - 43, 33, 2, "c");
  for (let yy = deskTop - 38; yy < deskTop; yy += 7) for (let xx = cx - 12; xx < cx + 14; xx += 7) s.px(xx, yy, "c");
  if (typeof sitter === "function") sitter(s, seat[0], seat[1], t);
  else if (sitter !== null) genericBust(s, cx, deskTop + 3, { size: "hero", look: sitterLook || { skin: ["1", "2"], hair: ["w", "m"], hairStyle: "parted", coat: ["a", "K"], shirt: "W", tie: "m" }, pose: "front", t, seed });
  // Desk: top slab, carved front panels, plinth.
  const [wd, wds] = wood;
  const dw = Math.min(w - 40, 180);
  const dx = cx - R(dw / 2);
  s.rect(dx - 4, deskTop - 1, dw + 8, 6, "K");
  s.rect(dx - 3, deskTop, dw + 6, 4, wd);
  s.rect(dx - 3, deskTop, dw + 6, 1, "y");
  s.rect(dx, deskTop + 5, dw, h - deskTop - 5, "K");
  s.rect(dx + 1, deskTop + 5, dw - 2, h - deskTop - 5, wds);
  const panels = 3;
  const pw = R((dw - 8) / panels);
  for (let i = 0; i < panels; i++) {
    const px0 = dx + 4 + i * pw;
    const py0 = deskTop + 9;
    const ph = h - py0 - 6;
    if (ph < 8) continue;
    s.rect(px0, py0, pw - 4, ph, "K");
    s.rect(px0 + 1, py0 + 1, pw - 6, ph - 2, wd);
    s.rect(px0 + 1, py0 + 1, pw - 6, 1, "y");
    s.frame(px0 + 5, py0 + 5, pw - 14, ph - 10, wds);
    if (i === 1 && pw > 30) {
      // A carved medallion (plain, no emblem).
      s.ellipse(px0 + R((pw - 4) / 2), py0 + R(ph / 2), 8, 7, "K");
      s.ellipse(px0 + R((pw - 4) / 2), py0 + R(ph / 2), 7, 6, wd);
      s.ring(px0 + R((pw - 4) / 2), py0 + R(ph / 2), 5, 4, 1, "y");
    }
  }
  // Desk items.
  const npx = cx - R(dw * 0.3);
  const tray = [cx + R(dw * 0.3), deskTop - 1];
  if (lamp) {
    const lx = dx + 12;
    s.rect(lx, deskTop - 18, 1, 18, "K");
    s.rect(lx + 1, deskTop - 18, 1, 18, "y");
    s.rect(lx - 3, deskTop - 2, 9, 2, "K");
    s.poly([[lx - 7, deskTop - 18], [lx + 9, deskTop - 18], [lx + 6, deskTop - 26], [lx - 4, deskTop - 26]], "K");
    s.poly([[lx - 6, deskTop - 19], [lx + 8, deskTop - 19], [lx + 5, deskTop - 25], [lx - 3, deskTop - 25]], "W");
    s.sparse(lx - 10, deskTop - 4, 24, 4, "l");
  }
  // In-tray with papers.
  s.rect(tray[0] - 12, tray[1] - 5, 24, 5, "K");
  s.rect(tray[0] - 11, tray[1] - 4, 22, 3, wds);
  s.rect(tray[0] - 9, tray[1] - 6, 18, 2, "W");
  s.rect(tray[0] - 9, tray[1] - 5, 18, 1, "w");
  // Pen stand.
  s.rect(cx + 18, deskTop - 4, 8, 4, "K");
  s.rect(cx + 19, deskTop - 3, 6, 2, "y");
  s.line(cx + 21, deskTop - 4, cx + 17, deskTop - 12, "K");
  s.line(cx + 23, deskTop - 4, cx + 27, deskTop - 11, "K");
  // Name plate with its chip.
  if (nameplate) {
    const text = nameplate.text || "";
    const tw = text ? textW(text, { font: "silkscreen" }) : 0;
    const chipW = nameplate.chip !== undefined ? 9 : 0;
    const pw2 = tw + chipW + 8;
    const p0 = npx - R(pw2 / 2);
    s.rect(p0 - 1, deskTop - 11, pw2 + 2, 11, "K");
    s.rect(p0, deskTop - 10, pw2, 9, "d");
    s.rect(p0, deskTop - 10, pw2, 1, "y");
    if (chipW) {
      const flip = clamp(nameplate.flip ?? 0, 0, 1);
      const squash = Math.abs(Math.cos(flip * Math.PI));
      const cw = Math.max(1, R(6 * squash));
      const key = flip < 0.5 ? nameplate.chip : nameplate.next ?? nameplate.chip;
      if (key) s.rect(p0 + 3 + R((6 - cw) / 2), deskTop - 8, cw, 5, key);
      else s.rect(p0 + 3 + R((6 - cw) / 2), deskTop - 8, cw, 5, "W");
    }
    if (text) s.text(text, p0 + 4 + chipW, deskTop - 11, { font: "silkscreen", color: "Y" });
  }
  return { window: { x: wx + x, y: wy + y, w: ww, h: wh }, seat: [seat[0] + x, seat[1] + y], deskTop: deskTop + y, nameplate: [npx + x, deskTop - 6 + y], tray: [tray[0] + x, tray[1] + y] };
}

// ================================================================ META

const sky = (g, w, h, top = "N", band = "B") => (g.rect(0, 0, w, h, top), g.rect(0, R(h * 0.45), w, h, band));
const wallBg = (g, w, h, k = "u") => g.rect(0, 0, w, h, k);

export const meta = [
  { name: "props.tvStudio", tags: ["set", "studio", "tv", "news", "election", "interior"], params: { w: "px (480)", h: "px (270)", t: "s", seed: "int", screen: "(g, w, h, t)", static: "0-1", rewind: "0-1", anchor: "front|read|turn|tap|away|null|(g, x, y, t)", look: "bust look", tap: "0-1", mug: "full|empty|null", ticker: "{ text, t0, slug, speed }", window: "null | 0-1 night..dawn", tally: "0|1|2", lights: "0-1 banks on", screenOn: "bool", manager: "{ count 0-3 } | 'point'", stagehand: "u 0-1", exclude: "[keys]" },
    demo: { w: 480, h: 270, draw: (g, t) => tvStudio(g, 0, 0, { t, window: t, ticker: { text: "POLLS CLOSE ACROSS THE COUNTRY", slug: "WIRE", t0: -6 }, manager: { count: 3 - Math.min(3, Math.floor(t * 3)) }, stagehand: 0.2 + t * 0.6, tally: t < 0.5 ? 1 : 2, tap: t }) } },
  { name: "props.wallScreen", tags: ["studio", "screen", "tv", "static", "rewind"], params: { w: "px", h: "px", t: "s", screen: "(g, w, h, t)", static: "0-1", rewind: "0-1 (VHS roll + tracking tears)", glow: "bool", scan: "bool", tiles: "[cols, rows] | null", on: "bool" },
    demo: { w: 150, h: 100, draw: (g, t) => (wallBg(g, 150, 100, "B"), wallScreen(g, 15, 12, { w: 120, h: 72, t, rewind: Math.max(0, t - 0.4) * 1.6, static: Math.max(0, t - 0.7) })) } },
  { name: "props.newsTicker", tags: ["studio", "ticker", "text", "vt323"], params: { w: "px", t: "s", t0: "s", text: "string", slug: "string | null", speed: "px/s", loop: "bool" },
    demo: { w: 200, h: 25, draw: (g, t) => newsTicker(g, 0, 2, { w: 200, t: t * 2 + 4, text: "BREAKING NEWS · RESULTS COMING IN", slug: "LIVE" }) } },
  { name: "props.studioCamera", tags: ["studio", "camera", "tv", "pedestal"], params: { t: "s", facing: "1|-1", tally: "bool", tallyKey: "key", body: "key", height: "px" },
    demo: { w: 110, h: 64, draw: (g, t) => (wallBg(g, 110, 64, "a"), studioCamera(g, 30, 62, { t, tally: t > 0.5 }), studioCamera(g, 82, 62, { t, facing: 1, tally: t <= 0.5 })) } },
  { name: "props.anchorDesk", tags: ["studio", "desk", "anchor", "news", "person"], params: { w: "px", t: "s", anchor: "front|read|turn|tap|away|(g, x, y, t)", look: "{ skin, hair, hairStyle, coat, shirt, tie, scarf }", papers: "bool", tap: "0-1", mug: "full|empty|null", strip: "key" },
    demo: { w: 190, h: 80, draw: (g, t) => (wallBg(g, 190, 80, "N"), anchorDesk(g, 95, 48, { t, anchor: t < 0.5 ? "front" : "turn", tap: t })) } },
  { name: "props.votingBooth", tags: ["polling", "election", "booth", "curtain"], params: { scale: "px/m (11)", curtain: "0-1 open", swish: "s since moved | null", occupied: "bool", cloth: "[light, shade]", hood: "key", label: "string" },
    demo: { w: 90, h: 70, draw: (g, t) => (wallBg(g, 90, 70, "v"), g.rect(0, 60, 90, 10, "D"), votingBooth(g, 26, 64, { scale: 22, curtain: t, swish: t }), votingBooth(g, 70, 64, { occupied: true })) } },
  { name: "props.ballotBox", tags: ["polling", "election", "ballot", "box"], params: { scale: "px/m (16)", fill: "0-1", drop: "0-1 | null", clear: "bool", label: "string (when it fits)", body: "key", ballot: "key" },
    demo: { w: 90, h: 70, draw: (g, t) => (wallBg(g, 90, 70, "v"), g.rect(0, 62, 90, 8, "D"), ballotBox(g, 32, 64, { scale: 33, drop: t, fill: 0.4 }), ballotBox(g, 76, 64, { scale: 16, drop: (t + 0.5) % 1 })) } },
  { name: "props.voterLine", tags: ["people", "queue", "polling", "crowd"], params: { n: "people", spacing: "px", advance: "px", moving: "bool", exclude: "[keys]", extras: "{ kid, dog, wheelchair } indexes" },
    demo: { w: 160, h: 50, draw: (g, t) => (wallBg(g, 160, 50, "v"), g.rect(0, 36, 160, 14, "c"), voterLine(g, [[10, 42], [150, 42]], { n: 10, advance: t * 11, moving: true, t })) } },
  { name: "props.dog", tags: ["animal", "dog", "street"], params: { t: "s", facing: "1|-1", travel: "px | null", sit: "bool", coat: "key", shade: "key" },
    demo: { w: 40, h: 16, draw: (g, t) => (wallBg(g, 40, 16, "v"), dog(g, 12, 14, { t, travel: t * 20 }), dog(g, 30, 14, { t, sit: true, facing: -1, coat: "W", shade: "w" })) } },
  { name: "props.pollingPlace", tags: ["set", "polling", "election", "school", "gym", "library", "building", "queue"], params: { w: "px", height: "px", t: "s", kind: "gym|library", lit: "bool", door: "0-1", sign: "string", banner: "string", bannerNext: "string", flip: "0-1", name: "string", queue: "n", advance: "px", moving: "bool", exclude: "[keys]", extras: "{ kid, dog, wheelchair }", flag: "{ field, stripe, canton }", brick: "[fill, mortar]" },
    demo: { w: 340, h: 140, draw: (g, t) => (sky(g, 340, 140), g.rect(0, 112, 340, 28, "f"), pollingPlace(g, 14, 108, { t, banner: "ELECTION DAY", bannerNext: "VOTE TODAY", flip: t, door: t, queue: 10, advance: t * 11, moving: true })) } },
  { name: "props.pollingInterior", tags: ["set", "polling", "election", "gym", "library", "interior"], params: { w: "px", h: "px", t: "s", kind: "gym|library", booths: "n", curtains: "[0-1]", swish: "[s|null]", occupied: "[bool]", box: "ballotBox opts", workers: "n", vest: "[fill, shade]", line: "n", advance: "px", exclude: "[keys]", sign: "string", shafts: "bool" },
    demo: { w: 480, h: 270, draw: (g, t) => pollingInterior(g, 0, 0, { t, curtains: [0, t, 1, 0], swish: [null, t, null, null], occupied: [true, false, false, true], box: { drop: t } }) } },
  { name: "props.reportCard", tags: ["paper", "card", "school", "grade", "stars"], params: { w: "px", h: "px", title: "string", rows: "[label | [label, mark]]", grade: "string", gradeLabel: "string", stars: "n gold", starMax: "n", glint: "star index", pin: "0-1 | null", marks: "0-1", flutter: "0-1", paper: "key", header: "key", gold: "[fill, light]" },
    demo: { w: 150, h: 120, draw: (g, t) => (wallBg(g, 150, 120, "v"), reportCard(g, 8, 10, { t, pin: Math.min(1, t * 1.5), marks: t, stars: 4, glint: 2 }), reportCard(g, 108, 40, { w: 30, h: 38, t, stars: 3, starMax: 3 })) } },
  { name: "charts.thermometer", tags: ["chart", "gauge", "thermometer", "approval", "poll"], params: { h: "px", value: "0-100", half: "value | null", halfLabel: "string", label: "string (stacked)", tag: "[lines]", markers: "[{ value, label }]", settle: "s since moved | null", rise: "0-1+", liquid: "[fill, shade]", board: "key", numbers: "bool", ticks: "step" },
    demo: { w: 180, h: 120, draw: (g, t) => (sky(g, 180, 104), g.rect(0, 104, 180, 16, "f"), thermometer(g, 24, 108, { t, value: 30 + t * 40, settle: t, rise: Math.min(1.06, t * 2.2), halfLabel: "HALF" }), thermometer(g, 66, 108, { h: 100, t, value: 61, tag: ["POLL 61%", "OCTOBER"] }), [0, 1, 2, 3].forEach((i) => thermometer(g, 140 + i * 11, 108, { h: 30, value: 30 + i * 12 }))) } },
  { name: "props.pigeon", tags: ["animal", "bird", "pigeon", "street"], params: { t: "s", travel: "px | null", facing: "1|-1", pose: "walk|peck|stand|flap", scale: "int", body: "key", light: "key", sheen: "key" },
    demo: { w: 80, h: 30, draw: (g, t) => (wallBg(g, 80, 30, "c"), pigeon(g, 10, 27, { t, travel: t * 30 }), pigeon(g, 26, 27, { t, pose: "peck" }), pigeon(g, 40, 27, { t, pose: "flap" }), pigeon(g, 64, 28, { t, pose: "stand", scale: 2, facing: -1 })) } },
  { name: "vehicles.lessonCar", tags: ["vehicle", "car", "learner", "driving", "lesson"], params: { scale: "px/m (16)", facing: "1|-1", t: "s", travel: "px", jolt: "0-1", skid: "0-1", body: "[fill, shade]", sign: "string (roof topper; letter when it won't fit)", letter: "string", text: "door lettering (when it fits)", heads: "bool" },
    demo: { w: 220, h: 60, draw: (g, t) => (sky(g, 220, 40), g.rect(0, 40, 220, 20, "c"), g.rect(0, 52, 220, 1, "Y"), lessonCar(g, 60, 50, { t, travel: t * 90, jolt: t }), lessonCar(g, 170, 50, { t, facing: -1, skid: t, scale: 11 }), pigeon(g, 120, 56, { t, travel: t * 24 })) } },
  { name: "vehicles.lessonCarInterior", tags: ["vehicle", "car", "cutaway", "interior", "pedals", "driving", "lesson"], params: { w: "px", h: "px", t: "s", driverSide: "right|left", driver: "(g, x, y, t)", passenger: "(g, x, y, t)", steer: "-1..1", press: "[driver, passenger] 0-1", hover: "0-1", glint: "0-1", jolt: "0-1", card: "{ text, flip }", body: "[fill, shade]", seat: "[fill, shade]", wheelDy: "px" },
    demo: { w: 240, h: 170, draw: (g, t) => (wallBg(g, 240, 170, "n"), lessonCarInterior(g, 0, 0, { t, steer: Math.sin(t * 5), hover: t < 0.5 ? t * 2 : 0, press: [0, t > 0.5 ? (t - 0.5) * 2 : 0], glint: t, jolt: t > 0.5 ? (t - 0.5) * 2 : 0, card: { text: "LESSON 1", flip: t } })) } },
  { name: "vehicles.dualPedals", tags: ["vehicle", "car", "pedals", "brake", "insert", "foot"], params: { w: "px", h: "px", t: "s", press: "0-1", hover: "0-1", lift: "0-1", glint: "0-1", shoeKind: "sneaker|dress", leg: "[fill, shade]" },
    demo: { w: 160, h: 100, draw: (g, t) => dualPedals(g, 0, 0, { t, hover: t < 0.5 ? 1 : 0, press: t >= 0.5 ? (t - 0.5) * 2 : 0, glint: 0.5 }) } },
  { name: "props.giltFrame", tags: ["frame", "portrait", "museum", "gallery", "gold"], params: { w: "px", h: "px", t: "s", portrait: "(g, x, y, w, h, t)", empty: "bool", plaque: "string", lamp: "bool", lampOn: "bool", gold: "[fill, light, shade]" },
    demo: { w: 130, h: 100, draw: (g, t) => (wallBg(g, 130, 100, "B"), giltFrame(g, 8, 14, { t, plaque: "1954" }), giltFrame(g, 70, 14, { t, empty: t > 0.5, plaque: "1962" })) } },
  { name: "props.portraitHall", tags: ["set", "museum", "gallery", "portraits", "interior"], params: { w: "px", h: "px", t: "s", frames: "n | [{ x, w, h, plaque, tall }]", slot: "px", frameW: "px", frameH: "px", portrait: "(g, i, x, y, w, h, t)", empty: "[bool] | (i) => bool", plaques: "[string]", wallText: "string", guard: "x | null", tourist: "x | null", rope: "key", lampsOn: "bool", exclude: "[keys]" },
    demo: { w: 480, h: 270, draw: (g, t) => portraitHall(g, 0, 0, { t, empty: [false, false, t > 0.5], plaques: ["I", "II", "III", "IV", "V", "VI", "VII", "VIII"], wallText: "THE GALLERY", guard: 440, tourist: 50 }) } },
  { name: "props.office", tags: ["set", "office", "desk", "window", "interior"], params: { w: "px", h: "px", t: "s", window: "(g, w, h, t)", sitter: "(g, x, y, t) | null", sitterLook: "bust look", nameplate: "{ text, chip, next, flip }", stir: "0-1", drapes: "[fill, shade]", flags: "[{ cloth, shade }]", wood: "[fill, shade]", lamp: "bool", clock: "bool" },
    demo: { w: 480, h: 270, draw: (g, t) => office(g, 0, 0, { t, nameplate: { text: "THE CHIEF", chip: "O", next: "C", flip: t } }) } },
];
