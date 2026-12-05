// Landmarks: a white executive mansion seen from its north lawn, and a domed
// legislature seen from its east plaza, drawn as themselves (original pixel
// art, no photo traced). Re-exported as city.whiteHouse and city.capitol.
//
// Nothing here names a country, a party or a person. Party colours come in as
// keys (badge, seat colour, pop flags), labels as strings. The neutral flag on
// the roofs uses stripe/canton keys that default to non-data keys (Q, q), so
// a film that reserves its data keys for parties keeps them off the scenery.
//
// Scales are native redraws, never zooms:
//   whiteHouse  hero 256x110 (11 bays, 4-column portico)   avenue 118x50   icon 20x10 (5x5 badge slot)
//   capitol     hero 320x168 (dome ~120 px to the statue)    avenue 150x80   mini 23x20   dot 10x9
// (x, y) is always the middle of the building's foot on the ground line: the
// building occupies rows above y, grounds (lawn, fence, plaza) rows below it.

import { hash } from "../runtime/rng.js";
import { step, cycle } from "../runtime/clock.js";
import { person, outfit } from "./people.js";

const TAU = Math.PI * 2;
const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
/** Keys people near the landmarks never wear by default (the kit's data/alarm keys). */
export const LANDMARK_EXCLUDE = Object.freeze(["O", "o", "C", "i", "R", "r", "k"]);

// ------------------------------------------------------------ shared bits

/**
 * A small neutral striped flag on a pole whose top is (x, y); the cloth hangs
 * to the right and waves on 10 fps steps. keys { stripe, field, canton, star,
 * pole, finial }. Returns the cloth rect.
 */
export function stripedFlag(g, x, y, { w = 15, h = 9, t = 0, seed = 1, wind = 1, pole = 0, keys = {} } = {}) {
  const K = { stripe: "Q", field: "W", canton: "q", star: "W", pole: "m", finial: "y", ...keys };
  x = Math.round(x);
  y = Math.round(y);
  if (pole > 0) g.rect(x, y, 1, pole, K.pole);
  g.px(x, y - 1, K.finial);
  const ph = step(t, 10) * 0.9 + hash(seed, 3) * 6;
  const cw = Math.max(3, Math.round(w * 0.42));
  const ch = Math.max(2, Math.round(h * 0.55));
  const stripes = Math.max(3, Math.min(7, Math.round(h / 1.3)));
  for (let c = 0; c < w; c++) {
    const reach = c / Math.max(1, w - 1);
    const dy = Math.round(Math.sin(c * 0.8 - ph) * wind * reach * (h > 6 ? 1.2 : 0.8));
    for (let r = 0; r < h; r++) {
      let k;
      if (c < cw && r < ch) k = (r + c) % 2 === 1 && r > 0 && c > 0 && h >= 7 ? K.star : K.canton;
      else k = Math.floor((r * stripes) / h) % 2 === 0 ? K.stripe : K.field;
      g.px(x + 1 + c, y + r + dy, k);
    }
  }
  return { x: x + 1, y, w, h };
}

/** A party pennant popping up on its own pole from (x, y) (pole foot): spring rise, letter on the cloth. */
function popFlag(g, x, y, { key = "O", shade = "o", letter = null, up = 1, poleH = 22, t = 0, seed = 1, w = 13, h = 9 } = {}) {
  const u = clamp01(up);
  if (u <= 0) return null;
  // Spring: overshoot 12 % then settle.
  const s = u < 0.7 ? (u / 0.7) * 1.12 : 1.12 - 0.12 * Math.sin(((u - 0.7) / 0.3) * (Math.PI / 2));
  const H = Math.round(poleH * s);
  x = Math.round(x);
  y = Math.round(y);
  g.rect(x, y - H, 1, H, "m");
  g.px(x, y - H - 1, "K");
  const top = y - H;
  const ph = step(t, 10) * 0.9 + seed;
  for (let c = 0; c < w; c++) {
    const reach = c / (w - 1);
    const dy = Math.round(Math.sin(c * 0.7 - ph) * reach);
    // Swallowtail-free pennant: a rectangle with an ink outline.
    for (let r = -1; r <= h; r++) {
      const edge = r === -1 || r === h || c === w - 1;
      g.px(x + 1 + c, top + r + dy, edge ? "K" : r === h - 1 ? shade : key);
    }
  }
  if (letter) {
    const m = g.measure(letter, { font: "silkscreen" });
    g.text(letter, x + 1 + Math.round((w - m.w) / 2) - 1, top + Math.round((h - 5) / 2), { font: "silkscreen", color: "W" });
  }
  return { x: x + 1, y: top, w, h };
}

/** Round tree for grounds (crown in J/f/F, trunk d), (x, y) = trunk foot. */
function tree(g, x, y, { r = 10, t = 0, seed = 1 } = {}) {
  x = Math.round(x);
  y = Math.round(y);
  const sway = cycle(t + hash(seed, 1) * 4, 4, 1.2) === 1 ? 1 : 0;
  g.rect(x - 1, y - Math.round(r * 0.9), 2, Math.round(r * 0.9), "d");
  const cy = y - Math.round(r * 1.5);
  g.ellipse(x + sway, cy, r + 1, r * 0.85 + 1, "K");
  g.ellipse(x + sway, cy, r, r * 0.85, "f");
  g.ellipse(x + sway - Math.round(r * 0.25), cy - Math.round(r * 0.2), r * 0.7, r * 0.6, "J");
  g.ellipse(x + sway - Math.round(r * 0.4), cy - Math.round(r * 0.35), r * 0.3, r * 0.25, "L");
  g.ellipse(x + sway + Math.round(r * 0.35), cy + Math.round(r * 0.35), r * 0.5, r * 0.35, "F");
}

/** Ping-pong walk between x0 and x1: { x, dir, travel }. */
function patrol(t, x0, x1, speed, phase) {
  const L = Math.max(1, x1 - x0);
  const d = t * speed + phase * 2 * L;
  const m = ((d % (2 * L)) + 2 * L) % (2 * L);
  return m < L ? { x: x0 + m, dir: 1, travel: d } : { x: x1 - (m - L), dir: -1, travel: d };
}

/** One window: frame, glass (lit or not), muntins. Lit glass uses Y/y, dark glass c/a. */
function windowPane(g, x, y, w, h, { lit = false, night = false, frame = "W", reveal = "v" } = {}) {
  g.rect(x, y, w, h, frame);
  const gx = x + 1;
  const gy = y + 1;
  const gw = w - 2;
  const gh = h - 2;
  if (gw <= 0 || gh <= 0) return;
  if (lit) {
    g.rect(gx, gy, gw, gh, "Y");
    g.rect(gx, gy + gh - Math.max(1, gh >> 2), gw, Math.max(1, gh >> 2), "y");
    if (gw >= 3) g.rect(gx, gy, 1, gh, "y");
  } else {
    g.rect(gx, gy, gw, gh, night ? "a" : "c");
    if (gw >= 3) g.rect(gx, gy, 1, gh, night ? "K" : "a");
    if (!night && gw >= 3 && gh >= 5) g.px(gx + gw - 1, gy, "m"); // a sky glint
  }
  // Muntins: a cross for big panes, a mid bar for small ones.
  const mk = lit ? "D" : night ? "c" : "m";
  if (gh >= 6) g.rect(gx, gy + Math.floor(gh / 2), gw, 1, mk);
  if (gw >= 5) g.rect(gx + Math.floor(gw / 2), gy, 1, gh, mk);
  if (reveal && gw >= 3) g.rect(x, y + h, w, 1, reveal); // sill shadow
}

// ------------------------------------------------------------ White House

const WH = {
  hero: {
    bay: 18, bays: 11, margin: 7, plinth: 5, wallTop: 58, cornice: 4, balus: 6, roof: 4,
    win1: { y: 11, w: 7, h: 16, cap: 3 }, win2: { y: 37, w: 7, h: 12 },
    portico: { w: 66, cols: 4, colW: 4, pedH: 15, steps: 3, stepH: 2, door: { w: 10, h: 23 } },
    flag: { pole: 34, w: 15, h: 9 }, chimneys: [64, 88], chimney: { w: 6, h: 9 }, wing: { w: 22, h: 24 },
    badge: 7,
  },
  avenue: {
    bay: 8, bays: 11, margin: 3, plinth: 2, wallTop: 25, cornice: 2, balus: 3, roof: 2,
    win1: { y: 4, w: 4, h: 7, cap: 1 }, win2: { y: 15, w: 4, h: 6 },
    portico: { w: 30, cols: 4, colW: 2, pedH: 7, steps: 2, stepH: 1, door: { w: 4, h: 10 } },
    flag: { pole: 15, w: 8, h: 5 }, chimneys: [29, 39], chimney: { w: 3, h: 4 }, wing: { w: 12, h: 11 },
    badge: 4,
  },
};

/**
 * The north front of a white executive mansion: eleven bays of tall windows
 * (alternating triangular and arched caps on the main floor), a balustraded
 * roofline with chimneys and a flag, a pedimented portico of four columns
 * over a glazed door and a hanging lantern, low colonnade wings at the sides.
 * (x, y) = middle of the facade's foot on the ground line.
 *
 *   scale      "hero" (~256x110) | "avenue" (~118x50) | "icon" (20x10)
 *   night      dark glass, a lit lantern, warm light under the portico
 *   lit        0-1 share of windows lit (seeded order; a few flip on long schedules)
 *   door       0-1 the front door swings open (dark hall, warm light at night)
 *   badge      (g, x, y, size) => {} draws a rosette in the roof badge slot
 *              (beside the flagpole); or null. The slot is always returned.
 *   flag       true | false: the roof flag; flagKeys { stripe, field, canton, star }
 *   grounds    { lawn: px of lawn in front (0 = none), fountain, drive, fence,
 *              trees, guards: n, tourists: n, exclude: keys people never wear }
 *   outline    silhouette key (default "K" hero/avenue; null for none)
 * Returns { bbox, badge: { x, y, size }, door: { x, y, w, h }, doorStep: [x, y],
 *   flagTop: [x, y], fountain: [x, y] | null, fence: y | null, lawn: { y0, y1 } }.
 * Life: the flag waves, the fountain plays, windows flip now and then, guards
 * patrol the drive, tourists' cameras flash.
 */
export function whiteHouse(g, x, y, opts = {}) {
  const { scale = "hero", t = 0, seed = 1 } = opts;
  if (scale === "icon") return whiteHouseIcon(g, x, y, opts);
  const S = WH[scale] || WH.hero;
  const { night = false, lit = night ? 0.55 : 0, door = 0, badge = null, flag = true, flagKeys = {}, grounds = null, outline = "K" } = opts;
  x = Math.round(x);
  y = Math.round(y);
  const mainW = S.bays * S.bay + 2 * S.margin;
  const xL = x - Math.floor(mainW / 2);
  const xR = xL + mainW;
  const Y = (h) => y - h; // height above ground -> screen row
  const top = S.wallTop + S.cornice + S.balus;
  const G = grounds ? { lawn: 0, fountain: true, drive: true, fence: true, trees: true, guards: 0, tourists: 0, exclude: LANDMARK_EXCLUDE, ...grounds } : null;
  const hero = scale === "hero";

  // Trees behind the low wings.
  if (G && G.trees) {
    const r = hero ? 13 : 6;
    tree(g, xL - S.wing.w - r + 2, y, { r, t, seed: seed + 1 });
    tree(g, xR + S.wing.w + r - 2, y, { r, t, seed: seed + 2 });
  }

  // Low colonnade wings (terrace level), both sides.
  for (const side of [-1, 1]) {
    const wx = side < 0 ? xL - S.wing.w : xR;
    const wh = S.wing.h;
    g.rect(wx, Y(wh), S.wing.w, wh, "W");
    g.rect(wx, Y(wh), S.wing.w, 1, outline || "v");
    g.rect(wx, Y(wh) + 1, S.wing.w, 1, "v");
    const cp = hero ? 4 : 3;
    for (let cx = wx + 1; cx < wx + S.wing.w - 1; cx += cp) g.rect(cx + 1, Y(wh) + 3, cp - 2, wh - 3 - (hero ? 3 : 1), night ? "a" : "u");
    g.rect(wx, Y(hero ? 3 : 1), S.wing.w, hero ? 3 : 1, "v");
    if (outline) g.rect(side < 0 ? wx : wx + S.wing.w - 1, Y(wh), 1, wh, outline);
  }

  // Roof slab and chimneys (behind the balustrade).
  g.rect(xL + 14, Y(top + S.roof), mainW - 28, S.roof, "u");
  g.rect(xL + 14, Y(top + S.roof), mainW - 28, 1, outline || "v");
  for (const cxo of S.chimneys) {
    for (const s of [-1, 1]) {
      const cx = x + s * cxo - Math.floor(S.chimney.w / 2);
      const ch = S.chimney.h;
      g.rect(cx, Y(top + S.roof + ch), S.chimney.w, ch, "v");
      g.rect(cx + S.chimney.w - 1, Y(top + S.roof + ch), 1, ch, "u");
      g.rect(cx - 1, Y(top + S.roof + ch) - 1, S.chimney.w + 2, 1, outline || "u");
      if (outline) {
        g.rect(cx - 1, Y(top + S.roof + ch), 1, ch, outline);
        g.rect(cx + S.chimney.w, Y(top + S.roof + ch), 1, ch, outline);
      }
    }
  }

  // Flag on the roof, at the middle.
  const poleTop = [x, Y(top + S.roof + S.flag.pole)];
  if (flag) stripedFlag(g, x, poleTop[1], { w: S.flag.w, h: S.flag.h, t, seed, pole: S.flag.pole, keys: flagKeys });
  const badgeSlot = { x: x - (hero ? 22 : 10), y: Y(top + S.roof + (hero ? 5 : 3)), size: S.badge };

  // Main wall.
  g.rect(xL, Y(S.wallTop), mainW, S.wallTop, "W");
  g.rect(xR - 2, Y(S.wallTop), 2, S.wallTop, "v"); // the shaded east corner
  g.rect(xL, Y(S.plinth), mainW, S.plinth, "v");
  g.rect(xL, Y(S.plinth), mainW, 1, "W");
  g.rect(xL, Y(1), mainW, 1, "u");
  if (outline) {
    g.rect(xL - 1, Y(S.wallTop), 1, S.wallTop, outline);
    g.rect(xR, Y(S.wallTop), 1, S.wallTop, outline);
  }
  // Rustication lines at the corners (quoins).
  if (hero) for (let h = S.plinth + 3; h < S.wallTop - 2; h += 4) {
    g.rect(xL, Y(h), 3, 1, "v");
    g.rect(xR - 5, Y(h), 3, 1, "u");
  }

  // Windows: two floors, eleven bays (the middle three sit under the portico).
  let wi = 0;
  const lights = [];
  for (let i = 0; i < S.bays; i++) {
    const wx = xL + S.margin + i * S.bay + Math.floor((S.bay - S.win1.w) / 2);
    for (const [fl, Wn] of [[0, S.win1], [1, S.win2]]) {
      const period = 14 + hash(seed, i, fl, 7) * 20;
      const flip = hash(seed, i, fl, Math.floor((t + hash(seed, i, fl, 8) * period) / period)) < 0.1;
      let on = hash(seed, i, fl, 3) < lit;
      if (flip && lit > 0 && lit < 1) on = !on;
      const wy = Y(Wn.y + Wn.h);
      windowPane(g, wx, wy, Wn.w, Wn.h, { lit: on, night });
      if (on && night) lights.push([wx + Wn.w / 2, wy + Wn.h / 2]);
      // Caps: the main floor alternates triangle / arch; the upper floor gets a lintel.
      if (fl === 0) {
        const cw = Wn.w + (hero ? 4 : 2);
        const cx0 = wx - (hero ? 2 : 1);
        const cy = wy - 1;
        if (hero) {
          if (i % 2 === 0) {
            for (let k = 0; k < S.win1.cap; k++) g.rect(cx0 + k * 2, cy - k, cw - k * 4, 1, "u");
          } else {
            g.rect(cx0, cy, cw, 1, "u");
            g.rect(cx0 + 1, cy - 1, cw - 2, 1, "u");
            g.rect(cx0 + 3, cy - 2, cw - 6, 1, "u");
          }
        } else g.rect(cx0, cy, cw, 1, "u");
      } else {
        g.rect(wx - 1, wy - 1, Wn.w + 2, 1, "v");
      }
      wi++;
    }
  }

  // Cornice (projecting), frieze shadow, balustrade.
  const cTop = S.wallTop + S.cornice;
  g.rect(xL, Y(S.wallTop) , mainW, 1, "v");
  g.rect(xL - 2, Y(cTop), mainW + 4, S.cornice - 1, "W");
  g.rect(xL - 2, Y(S.wallTop + 1), mainW + 4, 1, "u");
  if (hero) for (let dx = xL; dx < xR; dx += 3) g.px(dx, Y(S.wallTop + 1), "v"); // dentils
  const bTop = cTop + S.balus;
  g.rect(xL, Y(bTop), mainW, S.balus, "W");
  g.rect(xL, Y(bTop), mainW, 1, outline || "v");
  g.rect(xL, Y(bTop) + 1, mainW, 1, "W");
  if (hero) {
    for (let bx = xL + 2; bx < xR - 2; bx += 2) g.rect(bx, Y(bTop) + 2, 1, S.balus - 3, "u");
    for (let k = 0; k <= S.bays; k++) {
      const px = xL + S.margin + k * S.bay - 1;
      g.rect(px, Y(bTop) + 1, 3, S.balus - 1, "W");
    }
  } else {
    for (let bx = xL + 1; bx < xR - 1; bx += 2) g.px(bx, Y(bTop) + 1, "u");
  }
  g.rect(xL, Y(cTop) - 1, mainW, 1, "v");
  if (outline) {
    g.rect(xL - 1, Y(bTop), 1, S.balus, outline);
    g.rect(xR, Y(bTop), 1, S.balus, outline);
    g.rect(xL - 3, Y(cTop), 1, S.cornice - 1, outline);
    g.rect(xR + 2, Y(cTop), 1, S.cornice - 1, outline);
  }

  // Badge slot (after the roofline so the rosette sits in front of it).
  if (typeof badge === "function") badge(g, badgeSlot.x, badgeSlot.y, badgeSlot.size);

  // ---- Portico ----
  const P = S.portico;
  const pL = x - Math.floor(P.w / 2);
  const stepsH = P.steps * P.stepH;
  const entTop = S.wallTop + S.cornice; // entablature top = cornice top
  const entH = hero ? 6 : 3;
  // Porch shade behind the columns.
  g.rect(pL + 1, Y(entTop - entH), P.w - 2, entTop - entH - stepsH, night ? "u" : "v");
  g.rect(pL + 1, Y(entTop - entH), P.w - 2, hero ? 4 : 1, "u");
  if (hero) g.dither(pL + 1, Y(entTop - entH) + 4, P.w - 2, 2, "u", "v");
  if (hero) for (const s of [-1, 0, 1]) {
    // The upper floor's three windows behind the columns.
    const ux = x + s * 19 - 3;
    let on = night && hash(seed, s, 91) < lit;
    windowPane(g, ux, Y(S.win2.y + S.win2.h), 7, S.win2.h, { lit: on, night: true, frame: "W", reveal: null });
  }
  if (night && hero) g.ditherEllipse(x, Y(stepsH + 14), 10, 12, "y");
  // Door with fanlight.
  const D = P.door;
  const dx = x - Math.floor(D.w / 2);
  const dTop = Y(stepsH + D.h);
  const open = clamp01(door);
  g.rect(dx - 1, dTop - (hero ? 5 : 2), D.w + 2, D.h + (hero ? 5 : 2), "W");
  if (hero) {
    g.ellipse(x, dTop, D.w / 2, 4, night ? "Y" : "c");
    for (let k = -1; k <= 1; k++) g.line(x, dTop, x + k * 3, dTop - 3, "W");
  }
  g.rect(dx, dTop, D.w, D.h, open > 0 ? (night ? "y" : "K") : "d");
  if (open > 0) {
    if (!night) g.dither(dx, dTop, D.w, D.h, "K", "a");
    // Two leaves fold back toward the jambs.
    const lw = Math.max(1, Math.round((D.w / 2) * (1 - open)));
    g.rect(dx, dTop, lw, D.h, "D");
    g.rect(dx + D.w - lw, dTop, lw, D.h, "D");
    g.rect(dx + lw - 1, dTop, 1, D.h, "d");
    g.rect(dx + D.w - lw, dTop, 1, D.h, "d");
  } else {
    g.rect(x, dTop, 1, D.h, "K");
    if (hero) {
      for (const s of [-1, 1]) {
        const lx = s < 0 ? dx + 1 : x + 2;
        g.rect(lx, dTop + 2, 2, 7, night ? "Y" : "a");
        g.rect(lx, dTop + 12, 2, 7, "D");
      }
      g.px(x - 2, dTop + 11, "y");
      g.px(x + 2, dTop + 11, "y");
    }
  }
  // Windows either side of the door under the portico (in shadow).
  if (hero) for (const s of [-1, 1]) windowPane(g, x + s * 19 - 3, Y(stepsH + 21), 7, 15, { lit: night && lit > 0.2, night: true, frame: "W", reveal: null });
  // Hanging lantern.
  const lanY = Y(entTop - entH) + (hero ? 3 : 1);
  if (hero) {
    g.rect(x, lanY, 1, 6, "K");
    g.rect(x - 2, lanY + 6, 5, 6, "K");
    g.rect(x - 1, lanY + 7, 3, 4, night ? "Y" : "w");
    g.px(x, lanY + 12, "K");
    if (night) g.ditherEllipse(x, lanY + 9, 6, 5, "l");
  } else {
    g.rect(x, lanY, 1, 2, "K");
    g.px(x, lanY + 2, night ? "Y" : "w");
  }
  // Steps.
  for (let k = 0; k < P.steps; k++) {
    const inset = k * (hero ? 2 : 1);
    const sy = Y((k + 1) * P.stepH);
    g.rect(pL - (hero ? 4 : 2) + inset, sy, P.w + (hero ? 8 : 4) - 2 * inset, P.stepH, k % 2 ? "W" : "v");
    g.rect(pL - (hero ? 4 : 2) + inset, sy, P.w + (hero ? 8 : 4) - 2 * inset, 1, "W");
  }
  g.rect(pL - (hero ? 4 : 2), Y(1), P.w + (hero ? 8 : 4), 1, "u");
  // Columns.
  const pitch = (P.w - P.colW) / (P.cols - 1);
  const colTop = entTop - entH;
  for (let k = 0; k < P.cols; k++) {
    const cx = Math.round(pL + k * pitch);
    const ch = colTop - stepsH;
    g.rect(cx, Y(colTop), P.colW, ch, "W");
    g.rect(cx + P.colW - 1, Y(colTop), 1, ch, "v");
    g.rect(cx + P.colW, Y(colTop) + 2, 1, ch - 2, "u");
    if (hero) {
      g.rect(cx + 1, Y(colTop) + 3, 1, ch - 6, "e" in {} ? "W" : "W");
      g.rect(cx - 1, Y(colTop), P.colW + 2, 2, "W"); // capital
      g.px(cx - 1, Y(colTop) + 1, "u"); // volutes
      g.px(cx + P.colW, Y(colTop) + 1, "u");
      g.rect(cx - 1, Y(stepsH + 2), P.colW + 2, 2, "W"); // base
      g.rect(cx - 1, Y(stepsH + 1), P.colW + 2, 1, "v");
      if (outline) {
        g.rect(cx - 1, Y(colTop) + 2, 1, ch - 4, "u");
      }
    } else if (outline) g.rect(cx - 1, Y(colTop), 1, ch, "u");
  }
  // Entablature.
  g.rect(pL - 1, Y(entTop), P.w + 2, entH, "W");
  g.rect(pL - 1, Y(entTop) + entH - 1, P.w + 2, 1, "v");
  if (hero) g.rect(pL - 1, Y(entTop) + 2, P.w + 2, 1, "v");
  // Pediment.
  const half = Math.floor(P.w / 2) + (hero ? 3 : 1);
  const baseY = Y(entTop);
  for (let r = 0; r < P.pedH; r++) {
    const hw = Math.round(half * (1 - r / P.pedH));
    const ry = baseY - 1 - r;
    g.rect(x - hw, ry, hw * 2 + 1, 1, "W");
    if (hw > 3 && r > 0 && r < P.pedH - 2) g.rect(x - hw + 2, ry, hw * 2 - 3, 1, "v");
  }
  if (outline) {
    g.line(x - half - 1, baseY - 1, x, baseY - 1 - P.pedH, outline);
    g.line(x + half + 1, baseY - 1, x, baseY - 1 - P.pedH, outline);
  }
  g.rect(x - half, baseY - 1, half * 2 + 1, 1, "W");
  if (hero) {
    g.ellipse(x, baseY - 6, 4, 3, "W");
    g.ellipse(x, baseY - 6, 2, 1.5, "u");
    for (const s of [-1, 1]) for (let k = 1; k <= 3; k++) g.px(x + s * (5 + k * 3), baseY - 4 - (k % 2), "u");
  }

  // ---- Grounds in front ----
  const out = {
    bbox: { x: xL - S.wing.w, y: Y(top + S.roof + S.flag.pole + 1), w: mainW + 2 * S.wing.w, h: top + S.roof + S.flag.pole + 1 },
    badge: badgeSlot,
    door: { x: dx, y: dTop, w: D.w, h: D.h },
    doorStep: [x, y],
    flagTop: poleTop,
    fountain: null,
    fence: null,
    lawn: null,
    lights,
  };
  if (G && G.lawn > 0) drawWhiteHouseGrounds(g, x, y, mainW, S, G, { t, seed, night, hero, out, door: out.door });
  return out;
}

function drawWhiteHouseGrounds(g, x, y, mainW, S, G, { t, seed, night, hero, out }) {
  const L = G.lawn;
  const x0 = x - Math.floor(mainW / 2) - S.wing.w - (hero ? 30 : 14);
  const w = mainW + 2 * S.wing.w + (hero ? 60 : 28);
  // Lawn with mowing stripes.
  g.rect(x0, y, w, L, "G");
  for (let k = 0; k < w; k += hero ? 16 : 8) g.rect(x0 + k, y, hero ? 8 : 4, L, "f");
  g.rect(x0, y, w, 1, "t");
  out.lawn = { y0: y, y1: y + L };
  // Drive: a pale loop from the gates to the portico.
  if (G.drive) {
    const ry = L - (hero ? 6 : 3);
    const rx = mainW * 0.32;
    for (let r = 0; r < ry; r++) {
      const v = r / ry;
      const hw = rx * Math.sqrt(Math.max(0, 1 - (1 - v) * (1 - v)));
      const lane = hero ? 4 : 2;
      g.rect(Math.round(x - hw - lane / 2), y + r, lane, 1, "w");
      g.rect(Math.round(x + hw - lane / 2), y + r, lane, 1, "w");
    }
    g.rect(x - Math.round(rx) - (hero ? 2 : 1), y, Math.round(rx * 2) + (hero ? 4 : 2), hero ? 3 : 1, "w");
  }
  // Fountain in the middle of the lawn.
  if (G.fountain) {
    const fy = y + Math.round(L * 0.55);
    const br = hero ? 13 : 6;
    g.ellipse(x, fy, br + 1, br * 0.28 + 1, "K");
    g.ellipse(x, fy, br, br * 0.28, "v");
    g.ellipse(x, fy, br - 2, br * 0.28 - 1, "S");
    g.rect(x - br + 2, fy - 1, (br - 2) * 2, 1, "h");
    // The jet and its falling drops (particles on the frame clock).
    const jh = hero ? 12 : 5;
    const sway = cycle(t, 3, 6) - 1;
    g.rect(x, fy - jh, 1, jh, "h");
    g.px(x + sway, fy - jh - 1, "W");
    const n = hero ? 14 : 6;
    for (let k = 0; k < n; k++) {
      const u = (t * 0.9 + k / n + hash(seed, k) * 0.07) % 1;
      const side = k % 2 ? 1 : -1;
      const reach = (hero ? 8 : 4) * (0.6 + hash(seed, k, 2) * 0.4);
      const px = x + side * reach * u;
      const py = fy - jh + jh * (u * u) * 1.05 - 1;
      g.px(Math.round(px), Math.round(py), u < 0.3 ? "W" : "h");
    }
    if (hero) for (let k = 0; k < 3; k++) {
      const u = (t * 0.6 + k / 3) % 1;
      const rr = 2 + u * (br - 4);
      g.px(Math.round(x - rr), fy, "W");
      g.px(Math.round(x + rr), fy, "W");
    }
    out.fountain = [x, fy];
  }
  // Fence along the front edge, with gate piers.
  if (G.fence) {
    const fy = y + L;
    const fh = hero ? 12 : 6;
    g.rect(x0, fy - 1, w, 1, "a");
    g.rect(x0, fy - fh + 2, w, 1, "K");
    g.rect(x0, fy - 3, w, 1, "K");
    for (let k = 0; k < w; k += hero ? 3 : 2) {
      g.rect(x0 + k, fy - fh, 1, fh, "K");
      if (hero) g.px(x0 + k, fy - fh - 1, k % 6 === 0 ? "a" : "K");
    }
    for (const gx of [x - Math.round(mainW * 0.32) - (hero ? 8 : 4), x + Math.round(mainW * 0.32) + (hero ? 4 : 2)]) {
      const pw = hero ? 5 : 3;
      g.rect(gx, fy - fh - (hero ? 4 : 2), pw, fh + (hero ? 4 : 2), "v");
      g.rect(gx, fy - fh - (hero ? 4 : 2), pw, 1, "W");
      g.rect(gx + pw - 1, fy - fh - (hero ? 3 : 1), 1, fh + (hero ? 3 : 1), "u");
      g.rect(gx - 1, fy - fh - (hero ? 5 : 3), pw + 2, 1, "K");
      if (hero) {
        g.rect(gx + 1, fy - fh - 7, pw - 2, 2, "K");
        g.px(gx + 2, fy - fh - 7, night ? "Y" : "w");
      }
    }
    out.fence = fy;
  }
  // Guards patrolling the drive; tourists at the fence.
  const exclude = G.exclude;
  for (let k = 0; k < (G.guards | 0); k++) {
    const p = patrol(t, x - mainW * 0.42, x + mainW * 0.42, 9, hash(seed, k, 31));
    const gy = y + (hero ? 6 + k * 4 : 3 + k * 2);
    if (hero) person(g, Math.round(p.x), gy + 22 - 4, { look: { ...outfit(seed * 7 + k), coat: "a", coatShade: "K", pants: "a", pantsShade: "K", hair: "K" }, pose: "walk", travel: p.travel, facing: p.dir });
    else {
      const fx = Math.round(p.x);
      g.rect(fx, gy, 1, 3, "K");
      g.px(fx, gy - 1, "3");
    }
  }
  for (let k = 0; k < (G.tourists | 0); k++) {
    const tx = Math.round(x0 + 10 + ((k + 0.5) / G.tourists) * (w - 20) + (hash(seed, k, 41) - 0.5) * 12);
    const ty = y + L + (hero ? 12 : 5);
    if (hero) {
      const facing = tx < x ? 1 : -1;
      const r = person(g, tx, ty, { look: outfit(seed * 13 + k * 5 + 3, { exclude }), pose: k % 3 === 0 ? "point" : "stand", aim: -30, t, seed: seed * 13 + k, facing });
      const flash = hash(seed, k, step(t, 10)) < 0.03;
      if (flash) {
        const [hx, hy] = r.hand;
        g.px(hx, hy - 1, "W");
        g.px(hx + facing, hy - 2, "W");
        g.px(hx - facing, hy - 2, "Y");
      }
    } else {
      const look = outfit(seed * 13 + k * 5 + 3, { exclude });
      g.rect(tx, ty - 4, 2, 3, look.coat);
      g.rect(tx, ty - 1, 2, 1, look.pants);
      g.px(tx, ty - 5, look.skin);
    }
  }
}

/** The 20x10 icon: roofline, flag, portico, two window rows; a 5x5 badge slot left of the flag. */
const WH_ICON = [
  "..........mQWQ.......",
  "..........mWQW.......",
  "..KK......m......KK..",
  "KKKKKKKKKWWWKKKKKKKKK",
  "KWWWWWWKWWvWWKWWWWWWK",
  "KWcWWcWKWuWuWKWcWWcWK",
  "KWWWWWWKWuWuWKWWWWWWK",
  "KWcWWcWKWuduWKWcWWcWK",
  "KvvvvvvKvvdvvKvvvvvvK",
  "KKKKKKKKKKKKKKKKKKKKK",
];
function whiteHouseIcon(g, x, y, { badge = null, t = 0, seed = 1, night = false, lit = night ? 0.6 : 0 } = {}) {
  x = Math.round(x);
  y = Math.round(y);
  const left = x - 10;
  const topY = y - WH_ICON.length;
  // A tiny wave: the flag's stripes swap every 0.3 s.
  const rows = WH_ICON.slice();
  if (cycle(t + hash(seed, 1), 2, 3) === 1) {
    rows[0] = "..........mWQW.......";
    rows[1] = "..........mQWQ.......";
  }
  g.sprite(rows.map((r, ri) => (night ? r.replace(/c/g, (m, i) => (hash(seed, i, ri) < lit ? "Y" : "a")) : r)), left, topY);
  const slot = { x: left + 6, y: topY + 1, size: 5 };
  if (typeof badge === "function") badge(g, slot.x, slot.y, slot.size);
  return { bbox: { x: left, y: topY, w: 21, h: 10 }, badge: slot, door: { x: x, y: topY + 7, w: 1, h: 2 }, doorStep: [x, y], flagTop: [x, topY] };
}

// ------------------------------------------------------------ Capitol

const CAP = {
  hero: {
    wingW: 84, connW: 26, centreW: 100, base: 12, wallTop: 44, cornice: 4, balus: 5,
    winRows: [{ y: 4, h: 6 }, { y: 17, h: 10 }, { y: 31, h: 8 }], winW: 4, winPitch: 8,
    portico: { w: 40, cols: 6, colW: 3, pedH: 9 }, centrePortico: { w: 58, cols: 8, colW: 3, pedH: 13 },
    steps: { n: 6, h: 2 }, greatSteps: { n: 6, h: 2, top: 64, bottom: 84 },
    drum: { baseW: 92, baseH: 8, colW: 82, colH: 24, cols: 17, entH: 5, atticW: 68, atticH: 12 },
    dome: { rx: 31, ry: 45, ribs: 9, windows: true },
    lantern: { w: 15, h: 11, capH: 4 }, statue: 9, flag: { pole: 16, w: 11, h: 7 },
  },
  avenue: {
    wingW: 38, connW: 12, centreW: 48, base: 6, wallTop: 21, cornice: 2, balus: 2,
    winRows: [{ y: 2, h: 3 }, { y: 9, h: 4 }, { y: 15, h: 4 }], winW: 2, winPitch: 4,
    portico: { w: 18, cols: 5, colW: 2, pedH: 4 }, centrePortico: { w: 28, cols: 7, colW: 2, pedH: 6 },
    steps: { n: 3, h: 2 }, greatSteps: { n: 3, h: 2, top: 30, bottom: 40 },
    drum: { baseW: 44, baseH: 4, colW: 40, colH: 11, cols: 11, entH: 2, atticW: 32, atticH: 6 },
    dome: { rx: 15, ry: 19, ribs: 5, windows: false },
    lantern: { w: 7, h: 5, capH: 2 }, statue: 4, flag: { pole: 8, w: 6, h: 4 },
  },
};

function capWindow(g, x, y, w, h, on, night) {
  if (on) {
    g.rect(x, y, w, h, "Y");
    g.rect(x, y + h - 1, w, 1, "y");
  } else {
    g.rect(x, y, w, h, night ? "a" : "c");
    if (w >= 3 && !night) g.px(x + w - 1, y, "m");
  }
}

/**
 * The east front of a domed legislature: the dome on its colonnaded drum,
 * an attic, a ribbed shell with a lantern and a statue on top; a central
 * portico on great steps; two wings, each with its own portico, steps and
 * door, the LEFT wing for the lower house and the RIGHT for the upper house
 * (as seen from the east plaza). (x, y) = middle of the plaza line at the
 * foot of the great steps.
 *
 *   scale      "hero" (~320x168) | "avenue" (~150x80) | "mini" (23x20) | "dot" (10x9)
 *   night      dark glass, the dome floodlit, the lantern lit (session)
 *   lit        0-1, or { left, right, centre }: share of windows lit (they light
 *              in a seeded order, so animating 0 -> 1 lights a wing window by window)
 *   doors      0-1, or { left, right, centre }: the doors swing open
 *   flags      true: a neutral striped flag over each wing; flagKeys as whiteHouse
 *   pop        { left: { key, shade, letter, up }, right: {...} }: a party
 *              pennant springs up over that wing (up 0 -> 1)
 *   interior   { left: (g, rect, t) => {}, right: ... }: cut that wing's
 *              front away and draw a room inside the marble frame
 *   plaza      px of plaza drawn in front (0 = none)
 *   outline    silhouette key (default "K"; null for none)
 *   mini/dot:  seat { key, shade } colours the wings' window band (the
 *              chamber's seats), weather "rain" | "sun" | "half" | "grey" |
 *              null draws a small cloud (with rain), a sun, a thin half-cloud
 *              over a sun, or an overcast grey cloud above it, rain 0-1
 * Returns { bbox, doors: { left, right, centre }: { x, y, w, h },
 *   paths: { left, right, centre }: [[x, y], ...] from each door down its
 *   steps to the plaza (walkers follow these), flags: { left, right }: pole
 *   tops, dome: { x, y, top }, statue: [x, y], rects: { left, right } }.
 */
export function capitol(g, x, y, opts = {}) {
  const { scale = "hero" } = opts;
  if (scale === "mini" || scale === "dot") return capitolSmall(g, x, y, opts);
  const S = CAP[scale] || CAP.hero;
  const { t = 0, seed = 1, night = false, lit = night ? 0.5 : 0, doors = 0, flags = true, flagKeys = {}, pop = null, interior = null, plaza = 0, outline = "K" } = opts;
  const hero = scale !== "avenue";
  x = Math.round(x);
  y = Math.round(y);
  const Y = (h) => y - h;
  const litOf = (side) => (typeof lit === "number" ? lit : lit && lit[side] != null ? lit[side] : 0);
  const doorOf = (side) => clamp01(typeof doors === "number" ? doors : doors && doors[side] != null ? doors[side] : 0);
  const totalW = 2 * S.wingW + 2 * S.connW + S.centreW;
  const xL = x - Math.floor(totalW / 2);
  const cL = x - Math.floor(S.centreW / 2);
  const roofTop = S.wallTop + S.cornice + S.balus;
  const out = { doors: {}, paths: {}, flags: {}, rects: {} };

  // ---------- the dome (behind everything else) ----------
  const D = S.drum;
  const baseTop = roofTop + D.baseH;
  // Drum base block.
  g.rect(x - D.baseW / 2, Y(baseTop), D.baseW, D.baseH, "v");
  g.rect(x - D.baseW / 2, Y(baseTop), D.baseW, 1, "W");
  if (outline) {
    g.rect(x - D.baseW / 2 - 1, Y(baseTop), 1, D.baseH, outline);
    g.rect(x + D.baseW / 2, Y(baseTop), 1, D.baseH, outline);
  }
  // Peristyle: a ring of columns before a shadowed drum wall.
  const colTop = baseTop + D.colH;
  const RX = D.colW / 2;
  g.rect(x - RX, Y(colTop), D.colW, D.colH, night ? "u" : "u");
  g.rect(x - RX + 2, Y(colTop) + 2, D.colW - 4, D.colH - 2, night ? "a" : "m");
  // Drum windows behind the columns (lit at night).
  for (let k = -3; k <= 3; k++) {
    const wx = Math.round(x + k * (hero ? 9 : 5)) - (hero ? 2 : 1);
    capWindow(g, wx, Y(colTop - (hero ? 6 : 3)), hero ? 4 : 2, hero ? 11 : 5, night || litOf("centre") > 0.5, night);
  }
  for (let k = 0; k < D.cols; k++) {
    const phi = -Math.PI / 2 + (Math.PI * (k + 0.5)) / D.cols;
    const cx = Math.round(x + RX * Math.sin(phi) * 0.96);
    const edge = Math.abs(Math.sin(phi));
    const cw = edge > 0.9 ? 1 : hero ? 2 : 1;
    const key = Math.sin(phi) > 0.55 ? "v" : "W";
    g.rect(cx - (cw >> 1), Y(colTop), cw, D.colH, key);
    if (hero && edge < 0.9) g.px(cx - (cw >> 1) + cw, Y(colTop) + 1, "u");
  }
  // Entablature + balustrade over the peristyle.
  g.rect(x - RX - 1, Y(colTop + D.entH), D.colW + 2, D.entH, "W");
  g.rect(x - RX - 1, Y(colTop) - 1, D.colW + 2, 1, "v");
  if (hero) for (let bx = x - RX; bx < x + RX; bx += 2) g.px(bx, Y(colTop + 2), "u");
  if (outline) {
    g.rect(x - RX - 2, Y(colTop + D.entH), 1, D.entH, outline);
    g.rect(x + RX + 1, Y(colTop + D.entH), 1, D.entH, outline);
    g.rect(x - RX - 1, Y(colTop + D.entH) - 1, D.colW + 2, 1, outline);
    g.rect(x - RX - 1, Y(colTop), 1, D.colH, outline);
    g.rect(x + RX, Y(colTop), 1, D.colH, outline);
  }
  // Attic with pilasters and windows.
  const atTop = colTop + D.entH + D.atticH;
  const AX = D.atticW / 2;
  g.rect(x - AX, Y(atTop), D.atticW, D.atticH, "W");
  g.rect(x + AX - (hero ? 6 : 3), Y(atTop), hero ? 6 : 3, D.atticH, "v");
  for (let k = -3; k <= 3; k++) {
    const ax = Math.round(x + k * (hero ? 9 : 4.5));
    if (hero) {
      capWindow(g, ax - 1, Y(atTop - 3), 3, 6, night, night);
      g.rect(ax + 4, Y(atTop) + 1, 1, D.atticH - 2, "v");
    } else g.px(ax, Y(atTop - 2), night ? "Y" : "c");
  }
  g.rect(x - AX, Y(atTop), D.atticW, 1, "W");
  g.rect(x - AX, Y(colTop + D.entH) - 1, D.atticW, 1, "v");
  if (outline) {
    g.rect(x - AX - 1, Y(atTop), 1, D.atticH, outline);
    g.rect(x + AX, Y(atTop), 1, D.atticH, outline);
  }
  // Dome shell: a tall half-ellipse, lit from the left, ribs and a ring of windows.
  const DM = S.dome;
  const dBase = atTop;
  const domeTop = dBase + DM.ry;
  for (let r = 0; r < DM.ry; r++) {
    const v = (r + 0.5) / DM.ry;
    const hw = DM.rx * Math.sqrt(Math.max(0, 1 - Math.pow(v, 2.4)));
    const ry = Y(dBase + r + 1);
    const x0 = Math.round(x - hw);
    const x1 = Math.round(x + hw);
    for (let px = x0; px < x1; px++) {
      const s = (px + 0.5 - x) / Math.max(1, hw);
      let k = s > 0.62 ? "u" : s > 0.28 ? "v" : "W";
      if (night && k === "u") k = "v";
      g.px(px, ry, k);
    }
    if (outline) {
      g.px(x0 - 1, ry, outline);
      g.px(x1, ry, outline);
    }
    // Ribs.
    for (let k = 1; k < DM.ribs; k++) {
      const phi = -Math.PI / 2 + (Math.PI * k) / DM.ribs;
      const rx = Math.round(x + hw * Math.sin(phi));
      if (rx > x0 && rx < x1 - 1 && r < DM.ry - 2) g.px(rx, ry, Math.sin(phi) > 0.28 ? "u" : "v");
    }
  }
  if (outline) g.rect(x - 2, Y(domeTop) - 0, 4, 1, outline);
  // Ring of small windows near the base of the shell.
  if (DM.windows) for (let k = 1; k < DM.ribs; k++) {
    const phi = -Math.PI / 2 + (Math.PI * (k - 0.5)) / DM.ribs;
    const wx = Math.round(x + DM.rx * 0.93 * Math.sin(phi));
    g.rect(wx - 1, Y(dBase + 7), 2, 3, night ? "Y" : "a");
  }
  // Band at the dome's foot.
  g.rect(x - DM.rx - 1, Y(dBase + 1), DM.rx * 2 + 2, 1, "v");
  // Lantern (tholos): little columns, a cap, the statue.
  const LN = S.lantern;
  const lanBase = domeTop - (hero ? 2 : 1);
  const lanTop = lanBase + LN.h;
  const LX = Math.floor(LN.w / 2);
  g.rect(x - LX, Y(lanTop), LN.w, LN.h, night ? "Y" : "u");
  for (let k = -LX; k <= LX; k += 2) g.rect(x + k, Y(lanTop), 1, LN.h, k > LX - 3 ? "v" : "W");
  g.rect(x - LX - 1, Y(lanTop) - 1, LN.w + 2, 1, "W");
  g.rect(x - LX - 1, Y(lanBase), LN.w + 2, 1, "W");
  for (let r = 0; r < LN.capH; r++) {
    const hw = Math.round(LX * (1 - r / LN.capH));
    g.rect(x - hw, Y(lanTop + r + 2), hw * 2 + 1, 1, r === 0 ? "W" : "v");
  }
  if (outline) {
    g.rect(x - LX - 2, Y(lanTop) - 1, 1, LN.h + 2, outline);
    g.rect(x + LX + 2, Y(lanTop) - 1, 1, LN.h + 2, outline);
  }
  // Statue on a small globe: a dark robed figure with a crested helmet.
  const sb = lanTop + LN.capH + 1;
  const st = S.statue;
  g.rect(x - 1, Y(sb + 2), 3, 2, "m");
  g.rect(x - 1, Y(sb + st), 3, st - 2, "a");
  g.rect(x - 2, Y(sb + 4), 1, 2, "a");
  g.px(x, Y(sb + st) - 1, "a");
  if (hero) {
    g.px(x + 1, Y(sb + st) - 1, "a");
    g.px(x + 1, Y(sb + st) - 2, "a");
    g.px(x + 2, Y(sb + 6), "a"); // the hand on the sword
  }
  g.px(x + 1, Y(sb + st - 1), "m"); // a lit edge
  out.statue = [x, Y(sb + st) - 2];
  out.dome = { x, y: Y(dBase), top: Y(domeTop), rx: DM.rx };

  // ---------- the long front: wings, connectors, centre ----------
  const blocks = [
    { id: "left", x: xL, w: S.wingW, kind: "wing" },
    { id: "connL", x: xL + S.wingW, w: S.connW, kind: "conn" },
    { id: "centre", x: cL, w: S.centreW, kind: "centre" },
    { id: "connR", x: cL + S.centreW, w: S.connW, kind: "conn" },
    { id: "right", x: cL + S.centreW + S.connW, w: S.wingW, kind: "wing" },
  ];
  for (const B of blocks) {
    const side = B.id === "left" || B.id === "connL" ? "left" : B.id === "centre" ? "centre" : "right";
    const recess = B.kind === "conn";
    const wall = recess ? "v" : "W";
    g.rect(B.x, Y(S.wallTop), B.w, S.wallTop, wall);
    // Basement storey: rusticated.
    g.rect(B.x, Y(S.base), B.w, S.base, recess ? "u" : "v");
    if (hero) for (let h = 3; h < S.base; h += 3) g.rect(B.x, Y(h), B.w, 1, "u");
    g.rect(B.x, Y(S.base), B.w, 1, "W");
    if (B.id === "right" || B.id === "connR") g.rect(B.x + B.w - 1, Y(S.wallTop), 1, S.wallTop, "u");
    // Windows: a pilaster rhythm.
    const L0 = litOf(side);
    let n = 0;
    for (let wx = B.x + 3; wx + S.winW <= B.x + B.w - 3; wx += S.winPitch, n++) {
      S.winRows.forEach((R, ri) => {
        if (ri === 0 && !hero) return;
        const on = hash(seed, B.x, wx, ri) < L0 || (L0 > 0 && L0 < 1 && hash(seed, wx, ri, Math.floor((t + hash(seed, wx, ri) * 20) / 20)) < 0.05);
        capWindow(g, wx, Y(R.y + R.h), S.winW, R.h, on, night);
        if (hero && ri === 1) g.rect(wx - 1, Y(R.y + R.h) - 1, S.winW + 2, 1, "u");
      });
      if (hero && !recess) g.rect(wx + S.winW + 1, Y(S.wallTop) + 1, 1, S.wallTop - S.base - 1, "v");
    }
    // Cornice and balustrade.
    g.rect(B.x - 1, Y(S.wallTop + S.cornice), B.w + 2, S.cornice, "W");
    g.rect(B.x - 1, Y(S.wallTop) - 1, B.w + 2, 1, "u");
    g.rect(B.x, Y(roofTop), B.w, S.balus, recess ? "v" : "W");
    if (hero) for (let bx = B.x + 1; bx < B.x + B.w - 1; bx += 2) g.rect(bx, Y(roofTop) + 2, 1, S.balus - 2, "u");
    if (outline) g.rect(B.x - 1, Y(roofTop) - 1, B.w + 2, 1, outline);
    if (outline && (B.id === "left" || B.id === "right")) {
      g.rect(B.id === "left" ? B.x - 1 : B.x + B.w, Y(roofTop), 1, roofTop, outline);
    }
    out.rects[B.id] = { x: B.x, y: Y(roofTop), w: B.w, h: roofTop };
  }

  // ---------- porticos: two wings and the centre ----------
  const portico = (cx, P, stepsSpec, id) => {
    const pL = cx - Math.floor(P.w / 2);
    const floor = S.base;
    const entH = hero ? 4 : 2;
    const colTopH = S.wallTop;
    // Projection shadow and the porch.
    g.rect(pL, Y(colTopH), P.w, colTopH - floor, night ? "u" : "v");
    g.rect(pL, Y(colTopH), P.w, hero ? 6 : 2, "u");
    if (hero) g.dither(pL, Y(colTopH) + 6, P.w, 2, "u", "v");
    // Door.
    const dw = hero ? (id === "centre" ? 8 : 7) : 3;
    const dh = hero ? (id === "centre" ? 16 : 14) : 6;
    const dx = cx - Math.floor(dw / 2);
    const dy = Y(floor + dh);
    const o = doorOf(id);
    const litIn = litOf(id === "centre" ? "centre" : id) > 0.3 || night;
    g.rect(dx - 1, dy - (hero ? 3 : 1), dw + 2, dh + (hero ? 3 : 1), "W");
    if (hero) g.ellipse(cx, dy, dw / 2, 2.5, litIn ? "Y" : "c");
    g.rect(dx, dy, dw, dh, o > 0 ? (litIn ? "y" : "K") : "d");
    if (o > 0) {
      if (litIn) g.dither(dx, dy, dw, dh, "y", "Y");
      else g.dither(dx, dy, dw, dh, "K", "a");
      const lw = Math.max(0, Math.round((dw / 2) * (1 - o)));
      if (lw > 0) {
        g.rect(dx, dy, lw, dh, "D");
        g.rect(dx + dw - lw, dy, lw, dh, "D");
      }
      g.rect(dx - 1, dy, 1, dh, "d");
      g.rect(dx + dw, dy, 1, dh, "d");
    } else {
      g.rect(cx, dy, 1, dh, "K");
      if (hero) {
        g.rect(dx + 1, dy + 2, dw - 2, 1, "D");
        g.rect(dx + 1, dy + dh - 4, dw - 2, 1, "D");
      }
    }
    out.doors[id] = { x: dx, y: dy, w: dw, h: dh };
    // Columns.
    const pitch = (P.w - P.colW) / (P.cols - 1);
    for (let k = 0; k < P.cols; k++) {
      const c = Math.round(pL + k * pitch);
      if (c + P.colW > dx - 1 && c < dx + dw + 1 && P.cols % 2 === 1 && k === (P.cols - 1) / 2) continue;
      g.rect(c, Y(colTopH - entH), P.colW, colTopH - entH - floor, "W");
      g.rect(c + P.colW - 1, Y(colTopH - entH), 1, colTopH - entH - floor, "v");
      if (hero) g.rect(c + P.colW, Y(colTopH - entH) + 1, 1, colTopH - entH - floor - 1, "u");
      if (hero) {
        g.rect(c - 1, Y(colTopH - entH), P.colW + 2, 1, "W");
        g.rect(c - 1, Y(floor + 1), P.colW + 2, 1, "W");
      }
    }
    // Entablature + pediment.
    g.rect(pL - 1, Y(colTopH + S.cornice), P.w + 2, S.cornice + entH, "W");
    g.rect(pL - 1, Y(colTopH - entH) - 1, P.w + 2, 1, "v");
    const half = Math.floor(P.w / 2) + 1;
    const baseY = Y(colTopH + S.cornice);
    for (let r = 0; r < P.pedH; r++) {
      const hw = Math.round(half * (1 - r / P.pedH));
      g.rect(cx - hw, baseY - 1 - r, hw * 2 + 1, 1, "W");
      if (hw > 3 && r > 0 && r < P.pedH - 1) g.rect(cx - hw + 2, baseY - 1 - r, hw * 2 - 3, 1, "v");
    }
    if (outline) {
      g.line(cx - half - 1, baseY - 1, cx, baseY - 1 - P.pedH, outline);
      g.line(cx + half + 1, baseY - 1, cx, baseY - 1 - P.pedH, outline);
    }
    if (hero) {
      // Tympanum figures as a frieze of little marks.
      for (let k = -half + 6; k <= half - 6; k += 3) g.rect(cx + k, baseY - 3, 1, 2 + (Math.abs(k) < half / 3 ? 1 : 0), "u");
    }
    // Steps down to the plaza, toward the camera.
    const sw0 = stepsSpec.top ?? P.w + (hero ? 4 : 2);
    const sw1 = stepsSpec.bottom ?? P.w + (hero ? 12 : 6);
    for (let k = 0; k < stepsSpec.n; k++) {
      const sw = Math.round(sw0 + ((sw1 - sw0) * k) / Math.max(1, stepsSpec.n - 1));
      const sy = Y(floor - k * stepsSpec.h);
      g.rect(cx - Math.floor(sw / 2), sy, sw, stepsSpec.h, k % 2 ? "v" : "W");
      g.rect(cx - Math.floor(sw / 2), sy + stepsSpec.h - 1, sw, 1, "u");
    }
    // Cheek walls.
    if (hero) for (const s of [-1, 1]) {
      const cxw = cx + s * (Math.floor(sw1 / 2) + 1) - (s > 0 ? 3 : 0);
      g.rect(cxw, Y(floor), 3, floor, s > 0 ? "u" : "v");
      g.rect(cxw, Y(floor), 3, 1, "W");
    }
    // A walk path for the seats: out of the door, down the middle of the steps.
    const path = [[cx, Y(floor) - 1]];
    for (let k = 0; k <= stepsSpec.n; k++) {
      const yy = Y(floor - k * stepsSpec.h) - 1;
      path.push([cx, yy]);
    }
    path.push([cx, y + 1]);
    out.paths[id] = path;
    return { pL, w: P.w };
  };
  // Wing porticos.
  const wingCx = { left: xL + Math.floor(S.wingW / 2), right: cL + S.centreW + S.connW + Math.floor(S.wingW / 2) };
  for (const side of ["left", "right"]) {
    const cx = wingCx[side];
    if (interior && typeof interior[side] === "function") {
      // Cutaway: the wing's front is gone; the room shows inside a marble frame.
      const R = out.rects[side];
      const ix = R.x + 3;
      const iy = Y(S.wallTop) + 2;
      const iw = R.w - 6;
      const ih = S.wallTop - S.base - 2;
      g.rect(ix - 1, iy - 1, iw + 2, ih + 2, "K");
      g.rect(ix, iy, iw, ih, "a");
      interior[side](g.clip(ix, iy, iw, ih), { x: ix, y: iy, w: iw, h: ih }, t);
      g.rect(ix - 3, iy + ih + 1, iw + 6, 2, "W"); // floor slab cut
      g.rect(ix - 3, iy + ih + 2, iw + 6, 1, "v");
      out.rects[side].room = { x: ix, y: iy, w: iw, h: ih };
      // Steps stay (and the path, from the slab).
      const path = [[cx, Y(S.base) - 1]];
      for (let k = 0; k <= S.steps.n; k++) path.push([cx, Y(S.base - k * S.steps.h) - 1]);
      path.push([cx, y + 1]);
      out.paths[side] = path;
      out.doors[side] = { x: cx - 3, y: Y(S.base) - 12, w: 7, h: 12 };
      for (let k = 0; k < S.steps.n; k++) {
        const sw = S.portico.w + (hero ? 4 : 2) + k * 2;
        g.rect(cx - Math.floor(sw / 2), Y(S.base - k * S.steps.h), sw, S.steps.h, k % 2 ? "v" : "W");
      }
      continue;
    }
    portico(cx, S.portico, S.steps, side);
  }
  portico(x, S.centrePortico, S.greatSteps, "centre");

  // Flags over the wings (a staff on each wing's roof).
  for (const side of ["left", "right"]) {
    const fx = wingCx[side];
    const footY = Y(roofTop);
    out.flags[side] = [fx, footY - S.flag.pole];
    if (flags) stripedFlag(g, fx, footY - S.flag.pole, { w: S.flag.w, h: S.flag.h, t, seed: seed + (side === "left" ? 3 : 5), pole: S.flag.pole, keys: flagKeys });
    const pf = pop && pop[side];
    if (pf) popFlag(g, fx + (hero ? 16 : 8), footY, { ...pf, poleH: hero ? 26 : 13, w: hero ? 13 : 8, h: hero ? 9 : 6, t, seed: seed + 9 });
  }

  // Plaza in front.
  if (plaza > 0) {
    g.rect(xL - 10, y, totalW + 20, plaza, "v");
    g.rect(xL - 10, y, totalW + 20, 1, "W");
    for (let k = 0; k < plaza; k += hero ? 6 : 4) g.rect(xL - 10, y + k + 2, totalW + 20, 1, "u");
  }
  out.bbox = { x: xL - 1, y: out.statue[1] - 1, w: totalW + 2, h: y - out.statue[1] + 1 };
  return out;
}

// ---- small Capitols: mini 23x20 and dot 10x9 ----
// '*' and '+' are the seat colour and its shade (the wings' window band);
// '#' the door; '.' transparent.
const CAP_MINI = [
  "...........K...........",
  "..........KaK..........",
  "..........KyK..........",
  ".........KWWvK.........",
  "........KWWWWvK........",
  ".......KWWWWWvvK.......",
  "......KWWWWWWWvvK......",
  "......KvvvvvvvvvK......",
  ".....KWWWWWWWWWWWK.....",
  ".....KWuWuWuWuWuvK.....",
  ".....KWuWuWuWuWuvK.....",
  "KKKKKKKKKKKWKKKKKKKKKKK",
  "KWWWWWKWWWvvvWWWKWWWWWK",
  "K*+*+*KWWWWWWWWWK*+*+*K",
  "K*****KWuWuWuWuWK*****K",
  "K+*+*+KWuWuWuWuWK+*+*+K",
  "KWW#WWKWuWu#uWuWKWW#WWK",
  "KvvvvvKvvvvvvvvvKvvvvvK",
  "KvvvvvvvvvvvvvvvvvvvvvK",
  "KKKKKKKKKKKKKKKKKKKKKKK",
];
const CAP_DOT = [
  ".....K.....",
  "....KWK....",
  "...KWWvK...",
  "...KWuWK...",
  "KKKKKKKKKKK",
  "K**KWWWK**K",
  "K**KWuWK**K",
  "KKKKKKKKKKK",
];

/** A small weather cloud over (x, y) (its bottom centre): body H/E with a rim, rain in h. */
function smallWeather(g, x, y, w, kind, { t = 0, seed = 1, rain = 1, ground = null } = {}) {
  x = Math.round(x);
  y = Math.round(y);
  const half = Math.floor(w / 2);
  if (kind === "sun" || kind === "half") {
    const r = Math.max(2, Math.round(w * 0.16));
    const sx = kind === "half" ? x + Math.round(half * 0.35) : x;
    const sy = y - r - 1;
    const spin = step(t, 4) % 2;
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * TAU + spin * (Math.PI / 8);
      g.px(Math.round(sx + Math.cos(a) * (r + 2)), Math.round(sy + Math.sin(a) * (r + 2)), "y");
    }
    g.ellipse(sx, sy, r + 0.6, r + 0.6, "y");
    g.ellipse(sx, sy, r - 0.2, r - 0.2, "Y");
    if (kind === "sun") return;
  }
  const thin = kind === "half";
  const h = thin ? Math.max(2, Math.round(w * 0.14)) : Math.max(3, Math.round(w * 0.28));
  const cw = thin ? Math.round(w * 0.6) : w;
  const cx = thin ? x - Math.round(w * 0.15) : x;
  const bob = cycle(t + hash(seed, 2) * 3, 2, 1.5);
  const top = y - h - bob;
  const body = kind === "grey" ? "E" : "H";
  // Puffs.
  g.ellipse(cx, top + h - 1, cw / 2 + 1, h / 2 + 1, "K");
  g.ellipse(cx - Math.round(cw * 0.18), top + h * 0.45, cw * 0.26 + 1, h * 0.55 + 1, "K");
  g.ellipse(cx + Math.round(cw * 0.15), top + h * 0.35, cw * 0.3 + 1, h * 0.62 + 1, "K");
  g.ellipse(cx, top + h - 1, cw / 2, h / 2, body);
  g.ellipse(cx - Math.round(cw * 0.18), top + h * 0.45, cw * 0.26, h * 0.55, body);
  g.ellipse(cx + Math.round(cw * 0.15), top + h * 0.35, cw * 0.3, h * 0.62, body);
  g.rect(cx - Math.round(cw / 2) + 1, top + h - 1, cw - 2, 1, "E");
  if (kind !== "grey") g.px(cx + Math.round(cw * 0.05), Math.round(top + h * 0.1), "e");
  // Rain.
  if ((kind === "rain") && rain > 0) {
    const n = Math.max(2, Math.round((cw / 1.6) * rain));
    const fall = (ground ?? y + 22) - (top + h);
    for (let k = 0; k < n; k++) {
      const rx = cx - Math.round(cw / 2) + 2 + Math.floor(((k + hash(seed, k) * 0.6) / n) * (cw - 3));
      const u = (t * 2.2 + hash(seed, k, 9)) % 1;
      const ry = Math.round(top + h + u * fall);
      g.px(rx, ry, "h");
      g.px(rx, ry + 1, "h");
    }
  }
}

function capitolSmall(g, x, y, { scale = "mini", seat = null, weather = null, rain = 1, t = 0, seed = 1, night = false, cloudW = null, doors = 0 } = {}) {
  const rows = scale === "dot" ? CAP_DOT : CAP_MINI;
  const W = rows[0].length;
  const H = rows.length;
  x = Math.round(x);
  y = Math.round(y);
  const left = x - Math.floor(W / 2);
  const top = y - H;
  const sk = seat ? seat.key || seat.fill || "w" : "c";
  const ss = seat ? seat.shade || sk : "a";
  const o = clamp01(typeof doors === "number" ? doors : 0);
  const drawn = rows.map((r) =>
    r
      .replace(/\*/g, sk)
      .replace(/\+/g, ss)
      .replace(/#/g, o > 0.5 ? "K" : "d")
      .replace(/y/g, night ? "Y" : "y"),
  );
  g.sprite(drawn, left, top);
  const res = {
    bbox: { x: left, y: top, w: W, h: H },
    doors: scale === "dot" ? { left: { x: left + 1, y: top + 5, w: 2, h: 2 }, right: { x: left + W - 3, y: top + 5, w: 2, h: 2 }, centre: { x, y: top + 5, w: 1, h: 2 } } : { left: { x: left + 3, y: top + 16, w: 1, h: 1 }, right: { x: left + W - 4, y: top + 16, w: 1, h: 1 }, centre: { x: left + 11, y: top + 16, w: 1, h: 1 } },
    dome: { x, y: top + (scale === "dot" ? 3 : 7), top },
  };
  res.paths = {
    left: [[res.doors.left.x, y - 1], [res.doors.left.x, y + 1]],
    right: [[res.doors.right.x, y - 1], [res.doors.right.x, y + 1]],
    centre: [[x, y - 1], [x, y + 1]],
  };
  if (weather) {
    const cw = cloudW ?? (scale === "dot" ? 12 : 22);
    smallWeather(g, x, top - (scale === "dot" ? 1 : 2), cw, weather, { t, seed, rain, ground: y });
  }
  return res;
}

// ------------------------------------------------------------ meta

const sky = (g, k = "n") => {
  g.rect(0, 0, g.width, g.height, "B");
  g.rect(0, Math.floor(g.height * 0.55), g.width, g.height, k);
};
const demoRosette = (key, shade, letter) => (g, x, y, size) => {
  const r = size / 2;
  g.ellipse(x, y, r + 1, r + 1, "K");
  g.ellipse(x, y, r, r, key);
  if (size >= 6) {
    g.rect(x - 2, y + r, 2, 3, shade);
    g.rect(x + 1, y + r, 2, 3, shade);
    g.text(letter, x - 2, y - 2, { font: "silkscreen", color: "W" });
  } else g.px(x, y, "W");
};

export const meta = [
  {
    name: "city.whiteHouse",
    tags: ["city", "landmark", "building", "mansion", "portico", "lawn"],
    params: { scale: "hero | avenue | icon", night: "bool", lit: "0-1", door: "0-1", badge: "(g, x, y, size) => {}", flag: "bool", flagKeys: "{ stripe, field, canton, star }", grounds: "{ lawn: px, fountain, drive, fence, trees, guards: n, tourists: n, exclude }", outline: "key | null", t: "s", seed: "int" },
    demo: {
      w: 330,
      h: 180,
      draw: (g, t) => {
        sky(g);
        whiteHouse(g, 165, 122, { t, badge: demoRosette("O", "o", "R"), grounds: { lawn: 44, guards: 2, tourists: 4 } });
      },
    },
  },
  {
    name: "city.whiteHouse.scales",
    tags: ["city", "landmark", "night", "icon", "avenue"],
    params: { scale: "avenue | icon", night: "bool", door: "0-1" },
    demo: {
      w: 330,
      h: 90,
      draw: (g, t) => {
        g.rect(0, 0, 330, 90, "N");
        g.rect(0, 70, 330, 20, "c");
        whiteHouse(g, 80, 70, { scale: "avenue", t, night: true, lit: 0.6, door: Math.min(1, t), badge: demoRosette("C", "i", "D"), grounds: { lawn: 14, guards: 1, tourists: 2 } });
        whiteHouse(g, 200, 70, { scale: "avenue", t });
        whiteHouse(g, 260, 50, { scale: "icon", t, badge: demoRosette("O", "o", "R") });
        whiteHouse(g, 300, 50, { scale: "icon", t, badge: demoRosette("C", "i", "D") });
      },
    },
  },
  {
    name: "city.capitol",
    tags: ["city", "landmark", "building", "dome", "legislature", "steps"],
    params: { scale: "hero | avenue | mini | dot", night: "bool", lit: "0-1 | { left, right, centre }", doors: "0-1 | { left, right, centre }", flags: "bool", pop: "{ left|right: { key, shade, letter, up } }", interior: "{ left|right: (g, rect, t) }", plaza: "px", seat: "{ key, shade } (mini/dot)", weather: "rain | sun | half | grey (mini/dot)", rain: "0-1", t: "s", seed: "int" },
    demo: {
      w: 340,
      h: 200,
      draw: (g, t) => {
        sky(g);
        capitol(g, 170, 182, { t, plaza: 18, doors: { left: Math.min(1, t * 2) }, lit: { right: t }, pop: { right: { key: "C", shade: "i", letter: "D", up: t } } });
      },
    },
  },
  {
    name: "city.capitol.night",
    tags: ["city", "landmark", "night", "avenue"],
    params: { scale: "avenue", night: "bool" },
    demo: {
      w: 340,
      h: 100,
      draw: (g, t) => {
        g.rect(0, 0, 340, 100, "N");
        g.rect(0, 84, 340, 16, "c");
        capitol(g, 90, 86, { scale: "avenue", night: true, t });
        capitol(g, 250, 86, { scale: "avenue", t, pop: { left: { key: "O", shade: "o", letter: "R", up: t } } });
      },
    },
  },
  {
    name: "city.capitol.small",
    tags: ["city", "landmark", "mini", "row", "weather", "data"],
    params: { scale: "mini | dot", seat: "{ key, shade }", weather: "rain | sun | half | grey | null", rain: "0-1" },
    demo: {
      w: 330,
      h: 64,
      draw: (g, t) => {
        g.rect(0, 0, 330, 64, "N");
        g.rect(0, 50, 330, 14, "u");
        const W = ["rain", "rain", "sun", "half", "grey", null];
        W.forEach((w, k) => capitol(g, 22 + k * 36, 50, { scale: "mini", weather: w, t, seed: k + 1, seat: k === 4 ? { key: "w", shade: "m" } : k % 2 ? { key: "C", shade: "i" } : { key: "O", shade: "o" } }));
        for (let k = 0; k < 8; k++) capitol(g, 236 + k * 12, 50, { scale: "dot", weather: k === 5 ? "sun" : "rain", t, seed: k + 3, seat: k % 2 ? { key: "C", shade: "i" } : { key: "O", shade: "o" } });
      },
    },
  },
];
