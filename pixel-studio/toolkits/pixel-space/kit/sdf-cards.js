// Playing cards for the SDF renderer (kit/sdf.js): a card that bends (riffles, bridges, flicks), faces with real pip layouts,
// corner indices and court cards with faces (king, queen, jack: moods, blinks, looks, an open mouth), a back with a lattice in
// any colour, a squared deck or pile with striped edges; many cards in one sdfObject with per-card bounds (a riffle of 52 cards
// costs about one object); plus the arithmetic of real shuffles: the Gilbert-Shannon-Reeds riffle (Bayer & Diaconis 1992),
// rising sequences ("runs"), and a sorted order.
//
// Card space: the card lies in its x-z plane, width along x (half `hw`), length along z (half `hl`), thickness along y (half
// `ht`); the face is +y (`up: false` turns it over). Units default to hand units (kit/sdf-hands.js: 1 = the length of a hand),
// so a standard 63 x 88 mm card is hw 0.175, hl 0.245; pass `size` to scale. `bend` curves the card along its length
// (curvature in 1/units; positive lifts both ends towards +y), as fingers bend a card in a riffle or a bridge.
// Card index c (0-51): suit = floor(c / 13) in SUITS order, rank = c % 13 + 1 (1 ace ... 11 jack, 12 queen, 13 king).
// Pure functions of their arguments: no clocks, no randomness (integer hashes and seeded generators only).

import { sdfObject, setPart, faceLayer, clamp01, mix, mixCol, hash3, lodFade, render3d } from "./sdf.js";
import { tr3 } from "./sdf-assets.js";

const { sqrt, abs, min, max, floor, atan2 } = Math;
const hypot = (a, b, c = 0) => sqrt(a * a + b * b + c * c);   // Math.hypot is slow in V8

export const CARD = { hw: 0.175, hl: 0.245, ht: 0.0035, corner: 0.022, perCard: 0.0009 };
export const SUITS = ["spades", "hearts", "diamonds", "clubs"];
export const RANKS = ["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"];
export const suitOf = (c) => floor(c / 13), rankOf = (c) => (c % 13) + 1;
export const cardName = (c) => RANKS[rankOf(c) - 1] + "shdc"[suitOf(c)];

export const CARD_LOOKS = {
  // a classic look: ivory faces, red and ink suits, a coloured back with an ivory border and a lattice
  classic: { face: [0.97, 0.94, 0.86], red: [0.72, 0.08, 0.14], ink: [0.1, 0.07, 0.07], back: [0.56, 0.06, 0.12], backInk: [0.36, 0.03, 0.08], backLine: [0.95, 0.88, 0.76], edge: [0.93, 0.89, 0.8], gold: [0.98, 0.72, 0.24], skin: [1.0, 0.8, 0.64] },
};

// ---------- the arithmetic of shuffles ----------

/** The sorted order 0..n-1 (spades A-K, hearts A-K, diamonds A-K, clubs A-K for 52). */
export const sortedOrder = (n = 52) => Array.from({ length: n }, (_, i) => i);

function lcg(seed) { let s = (seed * 2654435761) >>> 0 || 1; return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; }

/**
 * One riffle shuffle by the Gilbert-Shannon-Reeds model (Bayer & Diaconis 1992): cut the deck by a binomial(n, 1/2), then drop
 * cards from the bottoms of the two packets with chance proportional to each packet's size. `order` lists card ids top to bottom.
 * Returns { order (new, top to bottom), packet: 0|1 per new position, cut, drops: [{ card, packet }] in drop order (bottom first) }.
 */
export function gsrRiffle(order, seed = 1) {
  const r = lcg(seed);
  const n = order.length;
  let cut = 0; for (let i = 0; i < n; i++) if (r() < 0.5) cut++;
  const A = order.slice(0, cut), B = order.slice(cut);   // A: the top packet (left hand), B: the bottom packet (right hand)
  let a = A.length, b = B.length;
  const drops = [];
  while (a + b > 0) {
    if (r() < a / (a + b)) { drops.push({ card: A[a - 1], packet: 0 }); a--; } else { drops.push({ card: B[b - 1], packet: 1 }); b--; }
  }
  const outBottomUp = drops.map((d) => d.card);
  const neworder = outBottomUp.slice().reverse();
  const packet = drops.map((d) => d.packet).reverse();
  return { order: neworder, packet, cut, drops };
}

/** m riffles from `order` (seeds seed, seed+1, ...): the list of states after each riffle (0 = the start). */
export function riffles(order, m, seed = 1) {
  const out = [{ order: order.slice(), packet: order.map(() => 0), cut: 0, drops: [] }];
  for (let i = 0; i < m; i++) out.push(gsrRiffle(out[out.length - 1].order, seed + i * 7919));
  return out;
}

/** Rising sequences: for each position, the run id (0, 1, 2 ...) of its card, with values ranked by `ref` (default sorted ids). */
export function risingRuns(order, ref = null) {
  const val = ref ? (() => { const m = new Map(); ref.forEach((c, i) => m.set(c, i)); return (c) => m.get(c); })() : (c) => c;
  const n = order.length, pos = new Array(n);
  order.forEach((c, i) => { pos[val(c)] = i; });
  const runOfVal = new Array(n); let run = 0;
  for (let v = 0; v < n; v++) { if (v > 0 && pos[v] < pos[v - 1]) run++; runOfVal[v] = run; }
  return { runs: run + 1, runAt: order.map((c) => runOfVal[val(c)]) };
}

// ---------- drawing helpers (2D, card units: X across in [-1, 1] = hw, Z along in [-hl/hw, hl/hw]) ----------

const GLYPH = { // 3 x 5 bitmaps, top row first
  A: ["010", "101", "111", "101", "101"], 2: ["110", "001", "010", "100", "111"], 3: ["110", "001", "010", "001", "110"],
  4: ["101", "101", "111", "001", "001"], 5: ["111", "100", "110", "001", "110"], 6: ["011", "100", "110", "101", "010"],
  7: ["111", "001", "010", "010", "010"], 8: ["010", "101", "010", "101", "010"], 9: ["010", "101", "011", "001", "110"],
  0: ["010", "101", "101", "101", "010"], 1: ["010", "110", "010", "010", "111"], J: ["001", "001", "001", "101", "010"],
  Q: ["010", "101", "101", "110", "011"], K: ["101", "110", "100", "110", "101"],
};
function glyphAt(ch, gx, gy) { // gx, gy in 0..1 inside the glyph box
  const g = GLYPH[ch]; if (!g) return false;
  const c = floor(gx * 3), r = floor(gy * 5);
  if (c < 0 || c > 2 || r < 0 || r > 4) return false;
  return g[r][c] === "1";
}
/** Rank text inside a box (x0, z0 top-left, cell size s, z grows downward in the box). */
function rankAt(label, X, Z, x0, z0, s) {
  const chars = label === "10" ? ["1", "0"] : [label];
  for (let k = 0; k < chars.length; k++) {
    const gx = (X - (x0 + k * s * 3.4)) / (s * 3), gy = (z0 - Z) / (s * 5);
    if (gx >= 0 && gx < 1 && gy >= 0 && gy < 1 && glyphAt(chars[k], gx, gy)) return true;
  }
  return false;
}
/** Suit shape test at (x, y) in units of the pip's half size (y up). */
export function suitShape(suit, x, y) {
  const ax = abs(x);
  if (suit === 2) return ax * 1.05 + abs(y) * 0.8 < 0.95;                                      // diamond
  if (suit === 1) {                                                                         // heart
    if (hypot(ax - 0.42, y - 0.28) < 0.47) return true;
    return y < 0.4 && y > -0.95 && ax < (y + 0.95) * 0.68;
  }
  if (suit === 0) {                                                                         // spade
    if (hypot(ax - 0.4, y + 0.1) < 0.44) return true;
    if (y > -0.2 && y < 0.95 && ax < (0.95 - y) * 0.72) return true;
    return y < -0.3 && y > -0.95 && ax < 0.08 + (-0.3 - y) * 0.35;
  }
  // club
  if (hypot(x, y - 0.42) < 0.36 || hypot(ax - 0.42, y + 0.08) < 0.36) return true;
  return y < 0 && y > -0.95 && ax < 0.08 + (-0.3 - y > 0 ? (-0.3 - y) * 0.35 : 0);
}
// pip positions for 2-10 (X, Z in card units; Z up), and whether the pip is drawn upside down (lower half)
const PIPS = (() => {
  const L = -0.42, Rr = 0.42, C = 0, T = 0.9, B = -0.9;
  return {
    2: [[C, T], [C, B]], 3: [[C, T], [C, 0], [C, B]], 4: [[L, T], [Rr, T], [L, B], [Rr, B]],
    5: [[L, T], [Rr, T], [C, 0], [L, B], [Rr, B]], 6: [[L, T], [Rr, T], [L, 0], [Rr, 0], [L, B], [Rr, B]],
    7: [[L, T], [Rr, T], [C, 0.45], [L, 0], [Rr, 0], [L, B], [Rr, B]],
    8: [[L, T], [Rr, T], [C, 0.45], [L, 0], [Rr, 0], [C, -0.45], [L, B], [Rr, B]],
    9: [[L, T], [Rr, T], [L, 0.3], [Rr, 0.3], [C, 0], [L, -0.3], [Rr, -0.3], [L, B], [Rr, B]],
    10: [[L, T], [Rr, T], [C, 0.6], [L, 0.3], [Rr, 0.3], [L, -0.3], [Rr, -0.3], [C, -0.6], [L, B], [Rr, B]],
  };
})();

/** Paint a card face into hit record h at card coords X (across, -1..1), Z (along, up), aspect a = hl / hw. Returns colour. */
function paintFace(h, X, Z, a, cd, look) {
  const suit = cd.suit, rank = cd.rank;
  const red = suit === 1 || suit === 2;
  const sc = red ? look.red : look.ink;
  let c = look.face;
  const fade = lodFade(0.05, h.px / (cd.hw || CARD.hw)); // fine detail fades out when a card is a few pixels
  // corner indices (top-left and, turned round, bottom-right)
  for (const s of [1, -1]) {
    const x = X * s, z = Z * s;
    if (rankAt(RANKS[rank - 1], x, z, -0.9, a - 0.1, 0.075)) return sc;
    if (suitShape(suit, (x + 0.78) / 0.12, (z - (a - 0.62)) / 0.12)) return sc;
  }
  if (rank === 1) {
    if (suitShape(suit, X / 0.42, Z / 0.42)) return sc;
    return c;
  }
  if (rank <= 10) {
    for (const [px, pz] of PIPS[rank]) {
      const zz = pz * (a - 0.42);
      const flip = pz < -0.01 ? -1 : 1;
      if (suitShape(suit, (X - px) / 0.2, ((Z - zz) / 0.2) * flip)) return sc;
    }
    return c;
  }
  // court cards: a framed portrait with a face
  const fx = 0.66, fz = a - 0.36;
  if (abs(X) > fx || abs(Z) > fz) return c;
  if (abs(X) > fx - 0.05 || abs(Z) > fz - 0.05) return mixCol(look.gold, look.ink, 0.15);   // frame line
  const robe = [look.back, look.gold, [0.16, 0.24, 0.5]][rank - 11];
  const trim = [look.gold, look.back, look.gold][rank - 11];
  const hx = 0, hz = 0.32, hr = 0.34;
  const u = (X - hx) / hr, v = (Z - hz) / hr;
  // background of the frame: a warm cream with a faint diamond pattern
  let bg = mixCol(look.face, look.gold, 0.18);
  if (fade > 0.3 && ((floor((X + Z) * 6) + floor((X - Z) * 6)) & 1)) bg = mixCol(bg, look.gold, 0.12);
  // body / robe below the head, shoulders
  if (Z < hz - hr * 0.7) {
    const sh = abs(X) < 0.6 - max(0, (hz - hr * 0.7 - Z)) * 0.0;
    if (sh) {
      let rc = robe;
      if (abs(X) < 0.07) rc = trim;                                       // a placket down the middle
      if (Z > hz - hr * 0.95 && Z < hz - hr * 0.75) rc = trim;            // a collar band
      if (suitShape(suit, (X + 0.33) / 0.11, (Z - (hz - hr * 1.4)) / 0.11)) rc = sc === look.ink ? look.face : look.face;
      return rc;
    }
    return bg;
  }
  // hair or beard behind / around the head
  const hairCol = [[0.3, 0.17, 0.08], [0.42, 0.18, 0.08], [0.2, 0.12, 0.06]][rank - 11];
  if (rank === 12 && u * u * 0.8 + (v - 0.05) * (v - 0.05) < 1.55 && v < 0.6 && !(u * u + v * v < 1)) return hairCol;  // queen: long hair
  if (rank === 13 && v < -0.2 && abs(u) < 0.95 - (v + 0.2) * -0.2 && v > -1.35 && !(u * u + v * v < 0.85 && v > -0.55)) return mixCol(look.face, [0.7, 0.66, 0.6], 0.5); // king: beard
  // the head
  if (u * u + v * v < 1) {
    h.r = look.skin[0]; h.g = look.skin[1]; h.b = look.skin[2];
    if (fade > 0.15) {
      const f = { eyeX: 0.36, eyeY: 0.06, eyeW: 0.17, eyeH: 0.22, mood: cd.mood || "neutral", blink: cd.blink || 0, look: cd.look || [0, 0], iris: [0.25, 0.16, 0.08], irisR: 0.75, slit: 1, mouth: cd.mouth || 0, mouthY: -0.48, mouthW: 0.26, cheek: true, brow: true };
      if (faceLayer(h, u, v, f)) return [h.r, h.g, h.b];
      // closed mouth: a small smile (or a frown for worry)
      const sm = (cd.mood === "worry" || cd.mood === "scared") ? -1 : 1;
      if (!(cd.mouth > 0.05) && abs(u) < 0.22 && abs(v - (-0.5 + sm * 1.2 * u * u)) < 0.05) return [0.42, 0.1, 0.12];
      if (rank === 11 && v > 0.55) return hairCol;
    }
    return look.skin;
  }
  // headwear above the head
  if (rank === 13) { // crown with three points
    if (v > 0.6 && v < 1.55 && abs(u) < 0.85) {
      const pts = [-0.62, 0, 0.62].some((p) => abs(u - p) < 0.25 - (v - 1.0) * 0.45);
      if (v < 1.05 || pts) return (v > 0.9 && v < 1.0) ? look.back : look.gold;
    }
  } else if (rank === 12) { // tiara
    if (v > 0.75 && v < 1.25 && abs(u) < 0.7 - (v - 0.75) * 0.8) return abs(u) < 0.12 && v > 1.0 ? look.back : look.gold;
  } else { // jack's cap with a feather
    if (v > 0.55 && v < 1.25 && abs(u) < 1.0 - (v - 0.55) * 0.5) return robe;
    if (u > 0.3 && u < 0.95 && v > 1.0 && v < 1.6 && abs(v - 1.0 - (u - 0.3) * 0.9) < 0.12) return look.face;
  }
  return bg;
}

function paintBack(X, Z, a, look, h) {
  const m = 0.1;
  if (abs(X) > 1 - m || abs(Z) > a - m) return look.backLine;                 // the ivory border
  const fade = lodFade(0.03, h.px);
  const p = 7;
  const gu = (X + Z) * p, gv = (X - Z) * p;
  const lu = gu - floor(gu), lv = gv - floor(gv);
  if (fade > 0.25 && (lu < 0.12 || lv < 0.12)) return mixCol(look.back, look.backLine, 0.5);   // lattice lines
  if (abs(X) > 1 - m - 0.05 || abs(Z) > a - m - 0.05) return look.backInk;     // inner frame
  if (hypot(X, Z) < 0.3 && hypot(X, Z) > 0.2) return look.backLine;            // a ring at the centre
  return (floor(gu) + floor(gv)) & 1 ? look.back : look.backInk;
}

// ---------- geometry ----------

/** Unbend a point of a bent card: returns [x, y', z'] in flat card space (s = curvature). */
function unbend(x, y, z, k, out) {
  if (abs(k) < 1e-4) { out[0] = x; out[1] = y; out[2] = z; return out; }
  const s = k > 0 ? 1 : -1, R = 1 / abs(k);
  const yy = s * y;
  const dy = R - yy;
  const th = atan2(z, dy), r = hypot(z, dy);
  out[0] = x; out[1] = s * (R - r); out[2] = R * th;
  return out;
}

/**
 * A card description for cardSet(): { c (0-51) | suit + rank, pos, R (3x3 card -> world, row-major), bend, up (face +y),
 * layers (cards in a pile: 1), mood, blink, look, mouth (court cards), tint: [r, g, b, amount], glow: [r, g, b] (emission),
 * size (scale, default 1) }.
 */
export function card(o) {
  const c = o.c ?? ((o.suit ?? 0) * 13 + (o.rank ?? 1) - 1);
  return { ...o, c, suit: suitOf(c), rank: rankOf(c), up: o.up !== false, layers: o.layers ?? 1, bend: o.bend ?? 0, size: o.size ?? 1, R: o.R || [1, 0, 0, 0, 1, 0, 0, 0, 1], pos: o.pos || [0, 0, 0] };
}

/**
 * Many cards (and piles) in one sdfObject. Each card gets a bounding sphere; the map only evaluates cards near the ray.
 * opts: { look: CARD_LOOKS key or object (back colour etc.), id, outline, castShadow }.
 */
export function cardSet(cards, { look = "classic", id = "cards", outline = true, castShadow = true, overrides = null } = {}) {
  const L = { ...(typeof look === "string" ? CARD_LOOKS[look] : look), ...(overrides || {}) };
  const n = cards.length;
  if (!n) return null;
  const C = cards.map((cd) => {
    const s = cd.size;
    const hw = CARD.hw * s, hl = CARD.hl * s;
    const ht = max(CARD.ht * s, CARD.perCard * s * cd.layers);
    const RT = tr3(cd.R);
    // bound: the card's half diagonal plus its bend sag
    const sag = abs(cd.bend) * hl * hl * 0.6;
    return { ...cd, hw, hl, ht, RT, br: hypot(hw, hl) + ht + sag + 0.01 * s };
  });
  // overall bound
  let cx = 0, cy = 0, cz = 0;
  for (const k of C) { cx += k.pos[0]; cy += k.pos[1]; cz += k.pos[2]; }
  cx /= n; cy /= n; cz /= n;
  let R = 0;
  for (const k of C) R = max(R, hypot(k.pos[0] - cx, k.pos[1] - cy, k.pos[2] - cz) + k.br);
  const q = [0, 0, 0];
  const local = (k, x, y, z) => {
    const dx = x - k.pos[0], dy = y - k.pos[1], dz = z - k.pos[2];
    const m = k.RT;
    const lx = m[0] * dx + m[1] * dy + m[2] * dz, ly = m[3] * dx + m[4] * dy + m[5] * dz, lz = m[6] * dx + m[7] * dy + m[8] * dz;
    return unbend(lx, ly, lz, k.bend, q);
  };
  const sdCard = (k, x, y, z) => {
    const p = local(k, x, y, z);
    const cr = CARD.corner * k.size;
    const ax = abs(p[0]) - (k.hw - cr), az = abs(p[2]) - (k.hl - cr);
    const d2 = hypot(max(ax, 0), max(az, 0)) + min(max(ax, az), 0) - cr;
    const dy = abs(p[1]) - k.ht;
    const ex = max(d2, 0), ey = max(dy, 0);
    return (hypot(ex, ey) + min(max(d2, dy), 0)) * (abs(k.bend) > 1e-4 ? 0.85 : 1);
  };
  const map = (x, y, z) => {
    let d = 1e9, best = -1;
    for (let i = 0; i < n; i++) {
      const k = C[i];
      const bd = hypot(x - k.pos[0], y - k.pos[1], z - k.pos[2]) - k.br;
      if (bd > d) continue;
      const di = sdCard(k, x, y, z);
      if (di < d) { d = di; best = i; }
    }
    if (d > 1e8) d = hypot(x - cx, y - cy, z - cz) - R * 0.9;
    setPart(best + 1);
    return d;
  };
  const material = (h) => {
    const i = h.part - 1;
    const k = C[i] || C[0];
    const p = local(k, h.lx, h.ly, h.lz);
    const X = p[0] / k.hw, Z = p[2] / k.hw, a = k.hl / k.hw;
    let col;
    h.spec = 0.25; h.shin = 22; h.wrap = 0.1;
    const top = p[1] > 0;
    if (abs(p[1]) < k.ht * 0.8 && (k.layers > 1 || abs(X) > 0.97 || abs(Z) > a - 0.03)) {
      // the edge: ivory, with fine stripes for a pile
      col = L.edge;
      if (k.layers > 1) { const st = floor((p[1] + k.ht) / (CARD.perCard * k.size * 2)); if (st & 1) col = mixCol(col, [0.7, 0.62, 0.52], 0.35); }
      h.spec = 0.08;
    } else if (top === k.up) {
      // the face seen from its own side, upright: from +y the card's up is -z and its right +x; from -y its right is -x
      const z = -Z;
      const x = top ? X : -X;
      col = paintFace(h, x, z, a, { ...k, hw: k.hw }, L);
    } else {
      const x = top ? X : -X;
      col = paintBack(x, -Z, a, L, h);
      h.spec = 0.35;
    }
    if (k.tint) col = mixCol(col, k.tint, k.tint[3] ?? 0.5);
    h.r = col[0]; h.g = col[1]; h.b = col[2];
    if (k.glow) { h.er = k.glow[0]; h.eg = k.glow[1]; h.eb = k.glow[2]; }
    if (k.dim != null) { h.r *= k.dim; h.g *= k.dim; h.b *= k.dim; }
  };
  return sdfObject({ id, map, bound: [cx, cy, cz, R], origin: [0, 0, 0], material, outline, castShadow, minPx: 0.3 });
}

/** Rotation that lays a card flat on a table (face up), turned by `yaw` about the vertical axis. */
export function flatR(yaw = 0, up = true) {
  const c = Math.cos(yaw), s = Math.sin(yaw);
  return up ? [c, 0, s, 0, 1, 0, -s, 0, c] : [c, 0, -s, 0, -1, 0, -s, 0, -c];
}

const DEMO = (cards, cam) => (g) => render3d(g.fb, { camera: cam, light: { dir: [0.3, 0.9, 0.5] }, sky: () => [0.3, 0.08, 0.1], objects: [cardSet(cards)] });
const STAND = (th) => { const c = Math.cos(th), s = Math.sin(th); return [c, 0, -s, -s, 0, -c, 0, 1, 0]; };

export const meta = [
  { name: "sdfCards.cardSet", tags: ["3d", "sdf", "prop", "card", "playing card", "deck", "character", "face"],
    params: { "cards[]": "{ c 0-51, pos, R, bend, up, layers, mood, blink, look, mouth, tint, glow, size }", look: "classic|{face, red, ink, back, backInk, backLine, edge, gold, skin}" },
    note: "many playing cards in one object: bendable cards, real pip layouts and corner indices, court cards with faces and moods, a lattice back in any colour, piles with striped edges",
    demo: { w: 120, h: 90, draw: (g, t) => DEMO([card({ c: 25, pos: [-0.36, 0, 0], R: STAND(0.2), mood: "happy", blink: (t % 2) > 1.8 ? 1 : 0 }), card({ c: 7, pos: [0, 0.02, 0], R: STAND(0) }), card({ c: 3, pos: [0.36, 0, 0], R: STAND(-0.2), up: false, bend: 0.8 * Math.sin(t * 3) })], { pos: [0, 0.05, 1.6], target: [0, 0.02, 0], fov: 40 })(g) } },
  { name: "sdfCards.gsrRiffle", tags: ["math", "shuffle", "probability"], params: { order: "card ids top to bottom", seed: "int" }, note: "one Gilbert-Shannon-Reeds riffle (Bayer & Diaconis 1992): binomial cut, drops proportional to packet sizes; riffles() for m in a row",
    demo: { w: 120, h: 40, draw: (g) => { const o = gsrRiffle(sortedOrder(), 3).order; o.forEach((c, i) => g.rect(4 + i * 2, 36 - Math.round(c * 0.6), 2, Math.round(c * 0.6), "W")); } } },
  { name: "sdfCards.risingRuns", tags: ["math", "shuffle"], params: { order: "ids", ref: "reference order" }, note: "rising sequences of a shuffled order: the run id of every card (one riffle of a sorted deck leaves 2)",
    demo: { w: 120, h: 20, draw: (g) => { const o = gsrRiffle(sortedOrder(), 3).order; const r = risingRuns(o).runAt; o.forEach((c, i) => g.rect(4 + i * 2, 4, 2, 12, r[i] % 2 ? "W" : "Y")); } } },
];
