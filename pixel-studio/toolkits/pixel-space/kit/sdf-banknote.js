// A generic paper banknote with a face, for the SDF renderer (kit/sdf.js). Our own design, never a copy of a real currency:
// a vertical note (long side up) in a muted paper colour with a white margin, a patterned border, fine wavy lines, a pale oval
// in the middle holding a cartoon face (eyes from kit faceLayer, its own mouth set), and a plain "1" (or any digit 0-9) in two
// corners; the back has the border and a big digit, no face. It bends across its width, flutters along its length and has a
// thickness that reads at pixel scale. 2026-11-13 (Why Arcade "falling-dollar"); general for any money, ticket or paper-slip prop.
//
// Note space: the note's centre at the origin, its long side along +y (top edge at +halfLen), its width along x, the front
// (face) on +z. Units are the caller's; defaults are metres for a 6.14 x 2.61 inch note (156 x 66 mm).
//
// opts = {
//   pos [x,y,z], R (3x3 row-major, note -> world), scale,
//   halfLen 0.078, halfWid 0.0331, thick 0.0011 (half thickness, exaggerated so the edge reads),
//   bend   curl across the width (+ curls the edges towards +z), as a sagitta in units at the edge,
//   wave   { amp, freq (waves along the length), phase }  a flutter along the length (z offset),
//   face   { mood ("neutral"|"wide"|"happy"|"worry"|"focus"|"smug"|"scared"), look [x,y], blink 0-1,
//            mouth "smile"|"grin"|"o"|"tongue"|"flat"|"wobble", open 0-1 } | false,
//   digit  "1", colors { paper, ink, margin, oval, eye }, id
// }
// Exports banknote(opts) -> sdfObject; banknotePoint(opts, [u, v, side]) -> world point of a spot on the note (u, v in -1..1
// across the width and up the length, side +1 front / -1 back). Pure functions: no clocks, no randomness (integer hashes only).

import { sdfObject, sdBox, setPart, clamp01, mix, mixCol, smoothstep, noise3, faceLayer, lodFade } from "./sdf.js";

const { abs, min, max, sin, sqrt } = Math;

export const BANKNOTE_COLORS = {
  // a muted grey-green paper with deep slate-green ink (not a real currency's colours)
  sage: { paper: [0.7, 0.76, 0.66], ink: [0.24, 0.36, 0.33], margin: [0.92, 0.93, 0.86], oval: [0.93, 0.94, 0.87], eye: [0.3, 0.5, 0.46] },
  // a dusty rose ticket
  rose: { paper: [0.92, 0.7, 0.7], ink: [0.5, 0.2, 0.26], margin: [0.98, 0.93, 0.9], oval: [0.99, 0.95, 0.92], eye: [0.5, 0.25, 0.3] },
  // a butter-yellow voucher
  butter: { paper: [0.96, 0.86, 0.56], ink: [0.46, 0.34, 0.12], margin: [0.99, 0.97, 0.88], oval: [1, 0.98, 0.9], eye: [0.42, 0.32, 0.14] },
};

// 3 x 5 pixel digits (rows top to bottom)
const DIGITS = {
  0: ["XXX", "X.X", "X.X", "X.X", "XXX"], 1: [".X.", "XX.", ".X.", ".X.", "XXX"], 2: ["XXX", "..X", "XXX", "X..", "XXX"],
  3: ["XXX", "..X", ".XX", "..X", "XXX"], 4: ["X.X", "X.X", "XXX", "..X", "..X"], 5: ["XXX", "X..", "XXX", "..X", "XXX"],
  6: ["XXX", "X..", "XXX", "X.X", "XXX"], 7: ["XXX", "..X", ".X.", ".X.", ".X."], 8: ["XXX", "X.X", "XXX", "X.X", "XXX"],
  9: ["XXX", "X.X", "XXX", "..X", "XXX"],
};
/** Is (u, v) inside a pixel digit whose box has centre (cx, cy), cell size cs (cells: 3 wide, 5 tall)? */
function inDigit(d, u, v, cx, cy, cs) {
  const g = DIGITS[d] || DIGITS[1];
  const gx = Math.floor((u - cx) / cs + 1.5), gy = Math.floor((cy - v) / cs + 2.5);
  if (gx < 0 || gx > 2 || gy < 0 || gy > 4) return false;
  return g[gy][gx] === "X";
}

const app = (m, v) => [m[0] * v[0] + m[1] * v[1] + m[2] * v[2], m[3] * v[0] + m[4] * v[1] + m[5] * v[2], m[6] * v[0] + m[7] * v[1] + m[8] * v[2]];
const tr = (m) => [m[0], m[3], m[6], m[1], m[4], m[7], m[2], m[5], m[8]];

function surfZ(O, x, y) {
  let z = 0;
  if (O.bend) { const u = x / O.halfWid; z += O.bend * u * u; }
  if (O.wave && O.wave.amp) z += O.wave.amp * sin((y / O.halfLen) * Math.PI * (O.wave.freq ?? 1) + (O.wave.phase ?? 0));
  return z;
}

function opts(o) {
  const O = { pos: [0, 0, 0], R: [1, 0, 0, 0, 1, 0, 0, 0, 1], scale: 1, halfLen: 0.078, halfWid: 0.0331, thick: 0.0011, bend: 0, wave: null, face: { mood: "neutral" }, digit: "1", ovalY: 0.02, ovalR: 0.42, ...o };
  if (!O.R) O.R = [1, 0, 0, 0, 1, 0, 0, 0, 1];
  if (!O.pos) O.pos = [0, 0, 0];
  const pal = typeof O.colors === "string" ? BANKNOTE_COLORS[O.colors] : { ...BANKNOTE_COLORS.sage, ...(O.colors || {}) };
  O.pal = pal;
  return O;
}

/** The note as an sdfObject. */
export function banknote(o = {}) {
  const O = opts(o);
  const RT = tr(O.R);
  const s = O.scale;
  const q = [0, 0, 0];
  const local = (px, py, pz) => { const v = app(RT, [px / s, py / s, pz / s]); q[0] = v[0]; q[1] = v[1]; q[2] = v[2]; return q; };
  const hl = O.halfLen, hw = O.halfWid, ht = O.thick;
  const lip = 1 / sqrt(1 + (O.bend ? (2 * O.bend / hw) ** 2 : 0) + (O.wave && O.wave.amp ? (O.wave.amp * Math.PI * (O.wave.freq ?? 1) / hl) ** 2 : 0));
  const map = (px, py, pz) => {
    const p = local(px, py, pz);
    const z = p[2] - surfZ(O, p[0], p[1]);
    setPart(z >= 0 ? 1 : 2);
    return sdBox(p[0], p[1], z, hw, hl, ht) * lip * s;
  };
  const pal = O.pal;
  const F = O.face;
  const material = (h) => {
    const p = local(h.lx, h.ly, h.lz);
    const u = p[0] / hw, v = p[1] / hl;
    const front = h.part === 1;
    const zc = p[2] - surfZ(O, p[0], p[1]);
    const edge = abs(zc) < ht * 0.7 && (abs(u) > 0.985 || abs(v) > 0.994);
    let c = pal.paper;
    h.spec = 0.06; h.shin = 10; h.wrap = 0.35; h.rim = 0.8;
    const fade = lodFade(hw * 0.02, h.px);
    if (edge) { c = mixCol(pal.margin, pal.paper, 0.3); }
    else if (abs(u) > 0.9 || abs(v) > 0.955) c = pal.margin;
    else if (abs(u) > 0.8 || abs(v) > 0.9) {
      // the border: a band of diagonal hatching in the ink colour
      const hatch = sin((u * hw + v * hl) * 900) > 0.1;
      c = mixCol(pal.ink, pal.paper, hatch ? 0.25 : 0.55);
      if (abs(u) > 0.885 || abs(v) > 0.947) c = mixCol(pal.ink, pal.paper, 0.1);
    } else {
      // the field: fine wavy lines and paper fibres
      const wl = sin(v * 46 + sin(u * 5.5) * 2.2);
      c = wl > 0.82 ? mixCol(pal.paper, pal.ink, 0.22 * fade) : pal.paper;
      const fib = noise3(u * 30, v * 70, 3, 11);
      if (fib > 0.8) c = mixCol(c, pal.margin, 0.25 * fade);
      // corner digits (front: top-left and bottom-right; back: all four)
      const cs = 0.075;
      const dg = O.digit;
      const high = O.ovalY > 0.2; // a raised oval: both front digits go to the bottom corners
      const d1 = inDigit(dg, u, v * (hl / hw), -0.56, ((high ? -0.74 : 0.74) * hl) / hw, cs);
      const d2 = inDigit(dg, u, v * (hl / hw), 0.56, (-0.74 * hl) / hw, cs);
      const d3 = !front && (inDigit(dg, u, v * (hl / hw), 0.56, (0.74 * hl) / hw, cs) || inDigit(dg, u, v * (hl / hw), -0.56, (-0.74 * hl) / hw, cs));
      if (d1 || d2 || d3) c = pal.ink;
      // the oval
      const ox = u / 0.66, oy = (v - O.ovalY) / O.ovalR;
      const rr = ox * ox + oy * oy;
      if (rr < 1.16 && rr > 1.0) c = mixCol(pal.ink, pal.paper, 0.35);
      if (rr < 1.0) {
        c = pal.oval;
        // a soft rosette ring inside the oval
        if (rr > 0.84 && sin(Math.atan2(oy, ox) * 28) > 0.2) c = mixCol(pal.oval, pal.ink, 0.25 * fade);
        if (!front) {
          if (inDigit(dg, u, v * (hl / hw), 0, O.ovalY * hl / hw, 0.2 * O.ovalR / 0.42)) c = pal.ink;
        }
      }
      if (front && F && rr < 0.84) {
        h.r = c[0]; h.g = c[1]; h.b = c[2];
        const fu = u / 0.56, fv = (v - O.ovalY) / (O.ovalR * 0.81);
        if (paintFace(h, fu, fv, F, pal)) { return; }
      }
    }
    h.r = c[0]; h.g = c[1]; h.b = c[2];
  };
  const bound = [0, 0, 0, (hl + abs(O.bend) + (O.wave?.amp || 0) + 0.01) * 1.05];
  return sdfObject({ id: O.id || "banknote", map, bound, origin: O.pos, material, scale: s });
}

/** The face in the oval: eyes and brows (kit faceLayer) and a mouth. Returns true if it painted. */
function paintFace(h, fu, fv, F, pal) {
  const mood = F.mood || "neutral";
  if (faceLayer(h, fu, fv, { eyeX: 0.4, eyeY: 0.22, eyeW: 0.2, eyeH: 0.27, mood, look: F.look, blink: F.blink, iris: pal.eye, irisR: 0.62, slit: 0.5, brow: true, cheek: F.cheek ?? true })) {
    // faceLayer's brows are brown; ink them
    if (h.r > 0.3 && h.r < 0.34 && h.g > 0.1 && h.g < 0.15) { h.r = pal.ink[0] * 0.6; h.g = pal.ink[1] * 0.6; h.b = pal.ink[2] * 0.6; }
    return true;
  }
  const m = F.mouth || (mood === "happy" || mood === "smug" ? "smile" : mood === "wide" || mood === "scared" ? "o" : "flat");
  const open = F.open ?? 0.6;
  const my = -0.42;
  const dark = [0.2, 0.08, 0.1], pink = [1, 0.5, 0.56], white = [1, 0.99, 0.95];
  const set = (c) => { h.r = c[0]; h.g = c[1]; h.b = c[2]; h.spec = 0; return true; };
  const au = abs(fu);
  if (m === "smile" || m === "flat") {
    const k = m === "smile" ? (mood === "smug" ? 0.9 : 1.4) : 0;
    const arc = my + k * fu * fu * 0.9 - (m === "smile" ? 0.06 : 0) + (mood === "smug" ? fu * 0.18 : 0);
    if (au < 0.36 && abs(fv - arc) < 0.045) return set(dark);
    return false;
  }
  if (m === "o") {
    const e = (fu / (0.1 + 0.06 * open)) ** 2 + ((fv - my) / (0.1 + 0.12 * open)) ** 2;
    if (e < 1) return set(e < 0.55 ? dark : mixCol(dark, pink, 0.3));
    return false;
  }
  if (m === "wobble") {
    const wv = my + 0.04 * sin(fu * 26);
    if (au < 0.34 && abs(fv - wv) < 0.04) return set(dark);
    return false;
  }
  // grin / tongue: a wide D-shaped open mouth with a row of teeth (and a tongue sticking out)
  const top = my + 0.05, depth = 0.1 + 0.2 * open;
  if (au < 0.42 && fv < top && fv > top - depth * (1 - (au / 0.42) ** 2)) {
    if (fv > top - 0.06) return set(white);
    if (m === "tongue" && au < 0.16 && fv < top - depth * 0.45) return set(pink);
    return set(dark);
  }
  if (m === "tongue") {
    const tx = fu / 0.15, ty = (fv - (top - depth - 0.06)) / 0.14;
    if (tx * tx + ty * ty < 1) return set(ty < -0.2 && abs(tx) < 0.12 ? mixCol(pink, dark, 0.4) : pink);
  }
  return false;
}

/** World position of a spot on the note: u, v in -1..1 (across the width, up the length), side +1 front, -1 back. */
export function banknotePoint(o = {}, [u = 0, v = 0, side = 1] = []) {
  const O = opts(o);
  const x = u * O.halfWid, y = v * O.halfLen, z = surfZ(O, x, y) + side * O.thick;
  const w = app(O.R, [x, y, z]);
  return [O.pos[0] + w[0] * O.scale, O.pos[1] + w[1] * O.scale, O.pos[2] + w[2] * O.scale];
}

export const meta = [
  { name: "sdfBanknote.banknote", tags: ["3d", "sdf", "money", "paper", "character", "prop"], params: { pos: "[x,y,z]", R: "3x3", bend: "sagitta", wave: "{amp,freq,phase}", face: "{mood,look,blink,mouth,open}|false", digit: "0-9", ovalY: "-1..1 (oval centre up the note)", ovalR: "oval half-height (v units)", colors: "sage|rose|butter|{paper,ink,margin,oval,eye}" },
    note: "a generic vertical banknote (our design, no real currency): margin, hatched border, wavy field lines, corner digits, an oval with a cartoon face (mouths smile, grin, o, tongue, flat, wobble); the back has a big digit; bends and flutters; banknotePoint for props and labels" },
];
