// Lit pixel art: light computed per logical pixel, then snapped to the pixel grid.
//
// The house look from 2026-11-12: rich, glowing, saturated pixel art in the
// "lit pixel" genre. Every pixel still sits on the logical canvas and is integer-upscaled, but
// its colour comes from light: smooth ramps quantised with Bayer dither (visible banding, never a
// photographic gradient), shaded volumes with a key light, a rim light and a specular spot, additive
// glow and bloom, depth haze, crowds of characters with faces.
//
// Everything here is a pure function of its arguments (seeded hash only, no clocks), and writes
// packed colours straight into g.fb inside g's clip, at g's origin. Colours are [r, g, b] 0-255
// arrays or "#hex"; a channel's palette is a set of named lights and ramps, not a 16-colour list.

import { BAYER8 } from "../runtime/bayer.js";
import { hash, noise1 } from "../runtime/rng.js";

// ---------- colour ----------

const hexCache = new Map();
/** [r, g, b] from "#rrggbb" or an [r, g, b] array. */
export function rgb(c) {
  if (Array.isArray(c)) return c;
  let v = hexCache.get(c);
  if (!v) {
    const s = c.slice(1);
    v = [parseInt(s.slice(0, 2), 16), parseInt(s.slice(2, 4), 16), parseInt(s.slice(4, 6), 16)];
    hexCache.set(c, v);
  }
  return v;
}

export const lerp = (a, b, u) => a + (b - a) * u;
export const clamp01 = (u) => (u < 0 ? 0 : u > 1 ? 1 : u);
export const smooth = (u) => { u = clamp01(u); return u * u * (3 - 2 * u); };
export function mixRGB(a, b, u) { a = rgb(a); b = rgb(b); return [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u)]; }

/** A colour ramp from stops [[u, colour], ...] (u ascending 0-1): returns u -> [r, g, b]. */
export function ramp(stops) {
  const s = stops.map(([u, c]) => [u, rgb(c)]);
  return (u) => {
    u = clamp01(u);
    for (let i = 1; i < s.length; i++) {
      if (u <= s[i][0]) {
        const [u0, c0] = s[i - 1];
        const [u1, c1] = s[i];
        const k = u1 > u0 ? (u - u0) / (u1 - u0) : 0;
        return [lerp(c0[0], c1[0], k), lerp(c0[1], c1[1], k), lerp(c0[2], c1[2], k)];
      }
    }
    return s[s.length - 1][1];
  };
}

// Channel quantisation: `steps` levels per channel with an 8x8 ordered-dither threshold, so a
// smooth light becomes stepped bands with a dithered seam (the pixel-art look of a lit gradient).
const STEPS = 20;
function q(v, x, y, steps = STEPS) {
  const s = 255 / steps;
  const t = (BAYER8[((y & 7) << 3) | (x & 7)] + 0.5) / 64;
  let n = Math.floor(v / s + t);
  if (n < 0) n = 0;
  if (n > steps) n = steps;
  return Math.round(n * s);
}

function pack(r, g, b) {
  return ((255 << 24) | (b << 16) | (g << 8) | r) >>> 0;
}

/** Write one lit pixel (frame coordinates; already clipped by the caller). */
function put(fb, x, y, r, g, b, steps) {
  fb.data[y * fb.w + x] = pack(q(r, x, y, steps), q(g, x, y, steps), q(b, x, y, steps));
}

function bounds(g, x0, y0, x1, y1) {
  const [cx0, cy0, cx1, cy1] = g.clipRect;
  return [
    Math.max(cx0, Math.floor(x0 + g.ox)), Math.max(cy0, Math.floor(y0 + g.oy)),
    Math.min(cx1, Math.ceil(x1 + g.ox)), Math.min(cy1, Math.ceil(y1 + g.oy)),
  ];
}

function readRGB(fb, i) {
  const c = fb.data[i];
  return [c & 255, (c >>> 8) & 255, (c >>> 16) & 255];
}

// ---------- backgrounds ----------

/**
 * Vertical light: a ramp from top (u 0) to bottom (u 1) over [y0, y1), banded and dithered.
 * `wobble` bends the bands with slow noise (a sky that isn't ruled with a ruler).
 */
export function gradient(g, x, y, w, h, rampFn, { steps = 14, wobble = 0, seed = 1, t = 0 } = {}) {
  const [X0, Y0, X1, Y1] = bounds(g, x, y, x + w, y + h);
  const fb = g.fb;
  for (let Y = Y0; Y < Y1; Y++) {
    for (let X = X0; X < X1; X++) {
      let u = (Y - g.oy - y) / h;
      if (wobble) u += wobble * noise1(seed, (X - g.ox) * 0.02 + t * 0.05) * 0.5;
      const c = rampFn(u);
      put(fb, X, Y, c[0], c[1], c[2], steps);
    }
  }
}

/** Radial light: colour = rampFn(distance / r) inside r (a sky glow, a nebula, a lamp pool); the outer `feather` fades into what is there. */
export function radial(g, cx, cy, r, rampFn, { steps = 14, sy = 1, feather = 0.5 } = {}) {
  const [X0, Y0, X1, Y1] = bounds(g, cx - r, cy - r * sy, cx + r, cy + r * sy);
  const fb = g.fb;
  for (let Y = Y0; Y < Y1; Y++) {
    const dy = (Y - g.oy - cy) / sy;
    for (let X = X0; X < X1; X++) {
      const dx = X - g.ox - cx;
      const d = Math.sqrt(dx * dx + dy * dy) / r;
      if (d > 1) continue;
      let c = rampFn(d);
      if (feather > 0 && d > 1 - feather) c = mixRGB(c, readRGB(fb, Y * fb.w + X), smooth((d - 1 + feather) / feather));
      put(fb, X, Y, c[0], c[1], c[2], steps);
    }
  }
}

/**
 * Additive glow: adds colour * strength * falloff(d / r) to what is already there. Light, not paint:
 * it brightens what it touches and never covers it. `core` keeps the centre at full strength.
 */
export function glow(g, cx, cy, r, color, strength = 1, { core = 0, steps = 24, sy = 1 } = {}) {
  const c = rgb(color);
  const [X0, Y0, X1, Y1] = bounds(g, cx - r, cy - r * sy, cx + r, cy + r * sy);
  const fb = g.fb;
  for (let Y = Y0; Y < Y1; Y++) {
    const dy = (Y + 0.5 - g.oy - cy) / sy;
    for (let X = X0; X < X1; X++) {
      const dx = X + 0.5 - g.ox - cx;
      const d = Math.sqrt(dx * dx + dy * dy) / r;
      if (d >= 1) continue;
      let f = d < core ? 1 : 1 - (d - core) / (1 - core);
      f = f * f * strength;
      const i = Y * fb.w + X;
      const b = readRGB(fb, i);
      put(fb, X, Y, Math.min(255, b[0] + c[0] * f), Math.min(255, b[1] + c[1] * f), Math.min(255, b[2] + c[2] * f), steps);
    }
  }
}

/** Multiply a rect towards a colour (a shadow plate, haze, a caption backing): u 0 = none, 1 = solid. */
export function tint(g, x, y, w, h, color, u, { steps = 24 } = {}) {
  const c = rgb(color);
  const [X0, Y0, X1, Y1] = bounds(g, x, y, x + w, y + h);
  const fb = g.fb;
  for (let Y = Y0; Y < Y1; Y++) {
    for (let X = X0; X < X1; X++) {
      const b = readRGB(fb, Y * fb.w + X);
      put(fb, X, Y, lerp(b[0], c[0], u), lerp(b[1], c[1], u), lerp(b[2], c[2], u), steps);
    }
  }
}

/** A fine dot lattice over a backdrop (the lit-screen texture), every `pitch` px, lifted by `amount`. */
export function dotGrid(g, x, y, w, h, { pitch = 4, amount = 0.12, color = "#ffffff" } = {}) {
  const c = rgb(color);
  const [X0, Y0, X1, Y1] = bounds(g, x, y, x + w, y + h);
  const fb = g.fb;
  for (let Y = Y0; Y < Y1; Y++) {
    if ((Y - g.oy) % pitch) continue;
    for (let X = X0; X < X1; X++) {
      if ((X - g.ox) % pitch) continue;
      const i = Y * fb.w + X;
      const b = readRGB(fb, i);
      put(fb, X, Y, lerp(b[0], c[0], amount), lerp(b[1], c[1], amount), lerp(b[2], c[2], amount), 32);
    }
  }
}

// ---------- volumes ----------

const L0 = norm3([-0.55, -0.65, 0.52]);
function norm3(v) { const l = Math.hypot(...v); return v.map((a) => a / l); }

/**
 * A lit sphere (a molecule, a cell, a planet, a character's head): key light from `light`, ramped
 * from `shadow` through `base` to `hi`, a specular spot, a rim light along the far edge from `rim`,
 * a 1 px outline of `ink`, depth haze towards `haze` by `fog` (0-1), and an optional face.
 *   face: null | { mood: "happy" | "calm" | "worried" | "shock" | "sleep" | "determined",
 *                  look: [dx, dy] (-1..1), blink: 0-1, ink }
 */
export function orb(g, cx, cy, r, o = {}) {
  const {
    base = "#3d7bf0", shadow = null, hi = null, rim = null, rimAmt = 0.55, ink = null,
    light = L0, spec = 0.85, fog = 0, haze = "#000000", face = null, squash = 1, squashX = 1, steps = STEPS,
  } = o;
  const B = rgb(base);
  const S = shadow ? rgb(shadow) : [B[0] * 0.28, B[1] * 0.22, B[2] * 0.42];
  const H = hi ? rgb(hi) : [Math.min(255, B[0] * 1.25 + 60), Math.min(255, B[1] * 1.25 + 60), Math.min(255, B[2] * 1.15 + 50)];
  const R = rim ? rgb(rim) : null;
  const K = ink ? rgb(ink) : [S[0] * 0.5, S[1] * 0.5, S[2] * 0.6];
  const Z = rgb(haze);
  const ry = r * squash;
  const rx = Math.max(0.5, r * squashX);
  const [X0, Y0, X1, Y1] = bounds(g, cx - rx - 1, cy - ry - 1, cx + rx + 2, cy + ry + 2);
  const fb = g.fb;
  const L = norm3(light);
  for (let Y = Y0; Y < Y1; Y++) {
    const ny = (Y + 0.5 - g.oy - cy) / ry;
    for (let X = X0; X < X1; X++) {
      const nx = (X + 0.5 - g.ox - cx) / rx;
      const d2 = nx * nx + ny * ny;
      const edge = 1 + 1.6 / Math.max(r, 1);
      if (d2 > edge * edge) continue;
      let c;
      if (d2 > 1) {
        c = K; // outline
      } else {
        const nz = Math.sqrt(1 - d2);
        const lam = Math.max(0, nx * L[0] + ny * L[1] + nz * L[2]);
        const u = 0.12 + 0.88 * lam;
        c = u < 0.55 ? mixRGB(S, B, u / 0.55) : mixRGB(B, H, (u - 0.55) / 0.45);
        // specular: reflect L about n, compare with view (0, 0, 1)
        const rz = 2 * lam * nz - L[2];
        const sp = Math.pow(Math.max(0, rz), 24) * spec;
        if (sp > 0.02) c = mixRGB(c, [255, 255, 255], Math.min(1, sp));
        if (R) {
          const rimF = Math.pow(1 - nz, 2.2) * Math.max(0, -(nx * L[0] + ny * L[1]) + 0.2) * rimAmt;
          if (rimF > 0.01) c = mixRGB(c, R, Math.min(1, rimF * 1.6));
        }
      }
      if (fog) c = mixRGB(c, Z, fog);
      put(fb, X, Y, c[0], c[1], c[2], steps);
    }
  }
  if (face && r >= 4) drawFace(g, cx, cy, r, face, K, fog, Z);
}

function dot(g, x, y, c) {
  const X = Math.round(x + g.ox), Y = Math.round(y + g.oy);
  const [cx0, cy0, cx1, cy1] = g.clipRect;
  if (X < cx0 || Y < cy0 || X >= cx1 || Y >= cy1) return;
  g.fb.data[Y * g.fb.w + X] = pack(Math.round(c[0]), Math.round(c[1]), Math.round(c[2]));
}

/** Pixel face: eyes and mouth sized to r, offset by `look`. Readable from r = 4 up. */
function drawFace(g, cx, cy, r, f, K, fog, Z) {
  const ink = fog ? mixRGB(f.ink ? rgb(f.ink) : K, Z, fog) : (f.ink ? rgb(f.ink) : K);
  const [lx, ly] = f.look || [0, 0];
  const s = Math.max(1, Math.round(r / 7)); // eye pixel size
  const ex = Math.max(2, Math.round(r * 0.36));
  const ey = Math.round(cy - r * 0.08 + ly * r * 0.12);
  const fx = cx + lx * r * 0.18;
  const blink = f.blink || 0;
  const mood = f.mood || "happy";
  const eyeH = mood === "sleep" || blink > 0.5 ? 0 : mood === "shock" ? s * 2 + 1 : s * 2;
  for (const side of [-1, 1]) {
    const x0 = Math.round(fx + side * ex - s / 2);
    if (eyeH === 0) {
      for (let i = -s; i <= s; i++) dot(g, x0 + i, ey + (mood === "sleep" ? Math.abs(i) > s - 1 ? 0 : 1 : 0), ink);
    } else {
      for (let yy = 0; yy < eyeH; yy++) for (let xx = 0; xx < s + (mood === "shock" ? 1 : 0); xx++) dot(g, x0 + xx, ey - Math.floor(eyeH / 2) + yy, ink);
      if (r >= 9) dot(g, x0 + s - 1 + (mood === "shock" ? 1 : 0), ey - Math.floor(eyeH / 2), [255, 255, 255]); // catch-light
    }
    if (mood === "worried") dot(g, x0 + (side < 0 ? s : -1), ey - eyeH - 1, ink);
    if (mood === "determined") { dot(g, x0 + (side < 0 ? 0 : s - 1), ey - eyeH - 1, ink); dot(g, x0 + (side < 0 ? 1 : s - 2), ey - eyeH, ink); }
  }
  // mouth
  const my = Math.round(cy + r * 0.28 + ly * r * 0.1);
  const mw = Math.max(1, Math.round(r * 0.22));
  if (mood === "happy" || mood === "determined") {
    for (let i = -mw; i <= mw; i++) dot(g, fx + i, my + (Math.abs(i) === mw ? -1 : 0), ink);
  } else if (mood === "shock") {
    for (let yy = 0; yy < s + 1; yy++) for (let xx = 0; xx < s + 1; xx++) dot(g, fx - s / 2 + xx, my + yy - 1, ink);
  } else if (mood === "worried") {
    for (let i = -mw; i <= mw; i++) dot(g, fx + i, my + (Math.abs(i) === mw ? 1 : 0), ink);
  } else if (mood === "calm" || mood === "sleep") {
    for (let i = -Math.max(1, mw - 1); i <= Math.max(1, mw - 1); i++) dot(g, fx + i, my, ink);
  }
  // cheeks
  if (r >= 8 && (mood === "happy" || mood === "sleep")) {
    const ch = [255, 120, 150];
    for (const side of [-1, 1]) dot(g, fx + side * (ex + s + 1), my - 1, fog ? mixRGB(ch, Z, fog) : ch);
  }
}

/**
 * A lit box face pair (a building, a crate, a hull block): `w x h` front plus a top of depth `d`,
 * lit from the upper left, with an outline. Cheap volume for scenery.
 */
export function block(g, x, y, w, h, d, o = {}) {
  const { base = "#5a6a8a", light = 1, ink = null, fog = 0, haze = "#000000", steps = STEPS } = o;
  const B = rgb(base);
  const top = mixRGB(B, [255, 255, 255], 0.28 * light);
  const front = B;
  const K = ink ? rgb(ink) : [B[0] * 0.3, B[1] * 0.3, B[2] * 0.4];
  const Z = rgb(haze);
  const [X0, Y0, X1, Y1] = bounds(g, x, y - d, x + w + d, y + h);
  const fb = g.fb;
  for (let Y = Y0; Y < Y1; Y++) {
    const ly = Y - g.oy - y;
    for (let X = X0; X < X1; X++) {
      const lx = X - g.ox - x;
      let c = null;
      if (ly >= 0 && lx < w) {
        const u = ly / h;
        c = mixRGB(front, [front[0] * 0.55, front[1] * 0.55, front[2] * 0.7], u * 0.8);
        if (lx === 0 || lx === w - 1 || ly === h - 1) c = K;
      } else if (ly < 0 && lx >= -ly && lx < w - ly) {
        c = top;
        if (ly === -d || lx === -ly || lx === w - ly - 1) c = K;
      } else if (ly >= -d && lx >= w && lx < w + d && ly < h - (lx - w)) {
        c = [front[0] * 0.5, front[1] * 0.5, front[2] * 0.62];
      }
      if (!c) continue;
      if (fog) c = mixRGB(c, Z, fog);
      put(fb, X, Y, c[0], c[1], c[2], steps);
    }
  }
}

// ---------- crowds ----------

/**
 * A crowd of seeded agents in a box, each a pure function of (seed, i, t): a home position on a
 * jittered grid, a wander (noise), a depth (scale and haze). `order` returns them far to near, so
 * the caller draws each with orb() or any sprite. `lattice` (0-1) pulls them onto an exact grid:
 * the same crowd can be liquid at 0 and crystal at 1. `hex` offsets odd rows (a hexagonal crystal).
 */
export function crowd({ n, x, y, w, h, seed = 7, t = 0, wander = 3, speed = 0.6, depth = [0.55, 1], lattice = 0, cols = null, hex = false }) {
  const out = [];
  const c = cols || Math.ceil(Math.sqrt((n * w) / h));
  const rows = Math.ceil(n / c);
  for (let i = 0; i < n; i++) {
    const row = Math.floor(i / c);
    const gx = (i % c) + 0.5 + (hex && row % 2 ? 0.5 * lattice : 0), gy = row + 0.5;
    const hx = x + (gx / c) * w, hy = y + (gy / rows) * h;
    const jx = (hash(seed, i, 1) - 0.5) * (w / c) * 0.9;
    const jy = (hash(seed, i, 2) - 0.5) * (h / rows) * 0.9;
    const k = 1 - lattice;
    const wx = noise1(seed * 31 + i, t * speed + i * 0.37) * wander * k;
    const wy = noise1(seed * 57 + i, t * speed * 1.13 + i * 0.71) * wander * k;
    const z = lerp(depth[0], depth[1], hash(seed, i, 3));
    out.push({ i, x: hx + jx * k + wx, y: hy + jy * k + wy, z: lerp(z, 1, lattice), r: hash(seed, i, 4) });
  }
  return out.sort((a, b) => a.z - b.z);
}

// ---------- post ----------

/**
 * Bloom: bright pixels (luma over `threshold`) bleed `radius` px of their own colour onto their
 * neighbours, additively. A deterministic box blur on a half-size buffer, then quantised back.
 */
export function bloom(fb, { threshold = 0.72, radius = 6, strength = 0.7, steps = 24 } = {}) {
  const W = fb.w, H = fb.h;
  const w = W >> 1, h = H >> 1;
  const br = new Float32Array(w * h * 3);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let r = 0, gg = 0, b = 0;
    for (let k = 0; k < 4; k++) {
      const c = fb.data[(y * 2 + (k >> 1)) * W + x * 2 + (k & 1)];
      const R = c & 255, G = (c >>> 8) & 255, B = (c >>> 16) & 255;
      const l = (0.3 * R + 0.59 * G + 0.11 * B) / 255;
      const m = Math.max(0, (l - threshold) / (1 - threshold));
      r += R * m; gg += G * m; b += B * m;
    }
    const o = (y * w + x) * 3;
    br[o] = r / 4; br[o + 1] = gg / 4; br[o + 2] = b / 4;
  }
  const rad = Math.max(1, radius >> 1);
  const tmp = new Float32Array(br.length);
  for (let pass = 0; pass < 2; pass++) {
    // horizontal then vertical box blur, twice: close to a gaussian
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      let r = 0, gg = 0, b = 0, n = 0;
      for (let d = -rad; d <= rad; d++) { const xx = x + d; if (xx < 0 || xx >= w) continue; const o = (y * w + xx) * 3; r += br[o]; gg += br[o + 1]; b += br[o + 2]; n++; }
      const o = (y * w + x) * 3; tmp[o] = r / n; tmp[o + 1] = gg / n; tmp[o + 2] = b / n;
    }
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      let r = 0, gg = 0, b = 0, n = 0;
      for (let d = -rad; d <= rad; d++) { const yy = y + d; if (yy < 0 || yy >= h) continue; const o = (yy * w + x) * 3; r += tmp[o]; gg += tmp[o + 1]; b += tmp[o + 2]; n++; }
      const o = (y * w + x) * 3; br[o] = r / n; br[o + 1] = gg / n; br[o + 2] = b / n;
    }
  }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const o = ((Math.min(h - 1, y >> 1)) * w + Math.min(w - 1, x >> 1)) * 3;
    const i = y * W + x;
    const c = fb.data[i];
    put(fb, x, y,
      Math.min(255, (c & 255) + br[o] * strength),
      Math.min(255, ((c >>> 8) & 255) + br[o + 1] * strength),
      Math.min(255, ((c >>> 16) & 255) + br[o + 2] * strength), steps);
  }
}

/** Vignette: darkens towards the corners by `amount`, towards `color`. */
export function vignette(fb, { amount = 0.35, color = "#000000", steps = 24 } = {}) {
  const c = rgb(color);
  const W = fb.w, H = fb.h;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const dx = (x - W / 2) / (W / 2), dy = (y - H / 2) / (H / 2);
    const u = Math.max(0, (dx * dx + dy * dy) * 0.5 - 0.15) * amount;
    if (u <= 0.003) continue;
    const i = y * W + x;
    const p = fb.data[i];
    put(fb, x, y, lerp(p & 255, c[0], u), lerp((p >>> 8) & 255, c[1], u), lerp((p >>> 16) & 255, c[2], u), steps);
  }
}

// ---------- the gallery ----------

export const meta = [
  { name: "lit.orb", tags: ["lit", "character", "molecule", "cell", "planet"], params: { cx: "px", cy: "px", r: "px", base: "colour", rim: "colour", fog: "0-1", face: "{mood, look, blink}", squash: "0-1", squashX: "0-1" },
    demo: { w: 80, h: 70, draw: (g, t) => { gradient(g, 0, 0, g.width, g.height, ramp([[0, "#1a1240"], [1, "#3a1a5a"]])); orb(g, 40, 34, 18, { base: "#3d7bf0", rim: "#ff7ad9", face: { mood: "happy", blink: (t % 3) > 2.85 ? 1 : 0 } }); } } },
  { name: "lit.glow", tags: ["lit", "light", "fx"], params: { cx: "px", cy: "px", r: "px", color: "colour", strength: "0-2", core: "0-1" },
    demo: { w: 80, h: 70, draw: (g) => { g.rect(0, 0, g.width, g.height, "#05030c"); glow(g, 40, 34, 30, "#ffb347", 1.2, { core: 0.1 }); } } },
];
