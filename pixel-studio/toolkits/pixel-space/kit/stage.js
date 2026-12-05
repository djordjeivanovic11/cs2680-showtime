// Theatre stage machinery: flown props on wires, painted front cloths, a
// cotton cloud on a wire, the proscenium, a painted ruler, a floor trapdoor,
// theatre lanterns on a pipe batten (rig), their beams and pools, a flood
// bank that strikes in a ripple, and a moon on a crank arm.
//
// House rules (pixel-art-bible.md): palette keys only, 1 px ink outlines on
// props, light drawn as dithered glows and hard pools (never alpha, never a
// solid cone: the "Christmas-tree lamps" pitfall), sprites on 10 fps steps,
// light and particles every frame. Every function is a pure function of its
// arguments (t in seconds, seeded). Nothing here names a country, party or
// person: text comes in as parameters.
//
// Light keys (kit roles): Y lamp core, y warm pool, l pale glow, x filament
// ember. Metal m (housings, chains, wires), K ink. Cloth P / B / p / q / h.

import { hash, noise1 } from "../runtime/rng.js";
import { step } from "../runtime/clock.js";
import { BAYER8 } from "../runtime/bayer.js";
import { grid, paintMask, rows, memo } from "./sprites.js";
import { dust } from "./fx.js";

const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
const smooth = (u) => {
  const v = clamp(u);
  return v * v * (3 - 2 * v);
};
const outBack = (u, s = 1.70158) => 1 + (s + 1) * (u - 1) ** 3 + s * (u - 1) ** 2;
const dith = (x, y, u) => BAYER8[((y & 7) << 3) | (x & 7)] < u * 64;
const R = Math.round;
/** Rows from a text box's top to its cap top, per font (scale 1). */
const LEAD = { silkscreen: 3, pixelify: 1 };

/** Text width/height helpers (silkscreen cap 5, pixelify cap 7). */
const tw = (g, s, font = "silkscreen", scale = 1) => g.measure(String(s), { font, scale }).w;

// ---------------------------------------------------------------- flown

/**
 * A flown prop: something hung from the flies on two (or one) 1 px wires,
 * that drops in and sways. Plan: silhouette = the prop (a cream card with an
 * ink border and pink rivets by default, or `paint(g, w, h, t)` for anything
 * else) under two nickel `m` wires running up to `wireTop`; size w x h; idle
 * life = a 1 px pendulum sway and a slow wire shimmer; params drop, sway.
 *
 * (x, y) is the prop's top-left when fully lowered. `drop` 0-1 is linear
 * progress (eased here: a 2 px lift, the fall, a 1 px bounce); 0 is out of
 * frame above `wireTop`. `wires`: 2 (from the top corners, `inset` px in) or
 * 1 (from the centre). `lines` puts text on the default card (silkscreen x2
 * for the first line, pixelify for the rest). Returns { x, y } drawn.
 */
export function flown(g, x, y, { w = 80, h = 26, t = 0, seed = 1, drop = 1, wireTop = 0, sway = 1, wires = 2, inset = 8, paint = null, lines = null, card = "W", border = "K", rivet = "k", wire = "m" } = {}) {
  const fallH = y + h - wireTop + 6;
  let e;
  const d = clamp(drop);
  if (d <= 0) return { x, y: y - fallH };
  if (d < 0.12) e = -(d / 0.12) * (2 / fallH); // 2 px lift
  else e = outBack((d - 0.12) / 0.88, 1.2);
  const py = R(y - (1 - e) * fallH);
  const sw = R(Math.sin(t * 1.25 + seed * 1.7) * sway + (d < 1 ? Math.sin(d * Math.PI * 3) * 2 * (1 - d) : 0));
  const px = R(x + sw);
  // wires: from the flies straight to the hooks (the top stays put, the prop swings)
  const hooks = wires === 1 ? [w / 2] : [inset, w - inset - 1];
  for (const hx of hooks) {
    const top = R(x + hx);
    g.line(top, wireTop, px + R(hx), py - 1, wire);
    // a travelling glint on the wire, slow
    const gy = wireTop + (((t * 9 + hash(seed, hx) * 50) % Math.max(8, py - wireTop)) | 0);
    if (gy < py - 2 && hash(seed, step(t, 4), hx) < 0.5) g.px(R(top + ((px + hx - top) * (gy - wireTop)) / Math.max(1, py - wireTop)), gy, "w");
  }
  const gg = g.translate(px, py);
  if (paint) paint(gg, w, h, t);
  else {
    gg.rect(1, 1, w, h, "K");
    gg.rect(0, 0, w, h, border);
    gg.rect(1, 1, w - 2, h - 2, card);
    gg.rect(1, h - 2, w - 2, 1, "w");
    for (const hx of hooks) gg.px(R(hx), 1, rivet);
    if (wires === 2) {
      gg.px(1 + 1, h - 3, rivet);
      gg.px(w - 3, h - 3, rivet);
    }
    if (lines && lines.length) {
      // cap tops placed from the font metrics (silkscreen cap 5 at +3, pixelify cap 7 at +1)
      const big = lines[0];
      const bs = tw(g, big, "silkscreen", 2) <= w - 6 ? 2 : 1;
      const blockH = 5 * bs + (lines.length - 1) * 11;
      let cy = R((h - blockH) / 2);
      gg.text(big, R(w / 2) + bs, cy - LEAD.silkscreen * bs, { font: "silkscreen", scale: bs, color: "K", align: "center" });
      cy += 5 * bs + 4;
      for (let i = 1; i < lines.length; i++) {
        gg.text(lines[i], R(w / 2), cy - LEAD.pixelify, { font: "pixelify", color: "K", align: "center" });
        cy += 11;
      }
    }
  }
  return { x: px, y: py };
}

// ---------------------------------------------------------------- front cloth

/**
 * A painted front cloth (an act drop) that falls in front of the set and
 * flies out. Plan: a full-width canvas drop in `cloth` with vertical ripples
 * gathered toward its sides (shade/light stripes), a painted border (accent
 * line, cream inner line, corner fans), lettering in silkscreen x3 (cream on
 * an ink drop shadow) with an accent sub-line, a weighted pipe at the hem and
 * a tassel fringe; idle life = the hem breathes 1 px, the tassels swing; in
 * motion the hem ripples and lands with a bounce.
 *
 * Rect x, y, w, h is the cloth when fully in (default the whole surface).
 * `drop` 0-1 is linear progress: 0 = flown out above the rect, 1 = in (a
 * gravity fall, two small bounces). Fly-out: pass a falling `drop` (1 -> 0);
 * `out: true` flies it with an ease-in instead of the fall. The set behind
 * stays visible below the hem. Text never sits on a ripple.
 */
export function frontCloth(g, { x = 0, y = 0, w = null, h = null, drop = 1, out = false, t = 0, seed = 1, lines = ["TITLE"], sub = null, scale = 3, cloth = "P", shade = "B", light = "p", ink = "W", accent = "k", shadow = "K", fringe = true } = {}) {
  w = w ?? g.width;
  h = h ?? g.height;
  const d = clamp(drop);
  if (d <= 0) return;
  // eased hem position (fraction of h)
  let e;
  if (out) e = 1 - (1 - d) * (1 - d) * (1 - d) * 0.0 - (1 - d) ** 2; // ease-in when flying out
  else if (d < 0.7) e = (d / 0.7) ** 2;
  else {
    const b = (d - 0.7) / 0.3; // two bounces after the fall
    e = 1 - Math.abs(Math.sin(b * Math.PI * 2)) * (1 - b) * 0.035;
  }
  const hemBase = y + e * h;
  const moving = d > 0 && d < 1;
  const amp = moving ? 2.2 * Math.sin(d * Math.PI) + 0.6 : 0.6;
  const hemAt = (cx) => R(hemBase + Math.sin(cx * 0.07 + t * 5 + seed) * amp + Math.sin(cx * 0.023 - t * 1.3) * (moving ? 1.2 : 0.4));
  const top = R(hemBase - h);
  const gc = g.clip(x, Math.max(y, -1000), w, h + 8);

  // text block metrics (painted on, so ripples avoid it)
  const lh = 8 * scale + 2;
  const subH = sub ? 12 : 0;
  const blockH = lines.length * lh - 4 + subH;
  const blockW = Math.max(...lines.map((s) => tw(g, s, "silkscreen", scale)), sub ? tw(g, sub, "silkscreen", 1) : 0);
  const by0 = R(top + (h - blockH) / 2) - 2;
  const bx0 = R(x + (w - blockW) / 2) - 8;
  const bx1 = bx0 + blockW + 16;

  // body + ripples (gathered toward the sides; the painted middle hangs flat)
  for (let cx = 0; cx < w; cx++) {
    const X = x + cx;
    const hy = hemAt(cx);
    if (hy <= y) continue;
    const yt = Math.max(top, y);
    gc.rect(X, yt, 1, hy - yt, cloth);
    const edge = Math.min(cx, w - 1 - cx) / (w * 0.5); // 0 at the sides, 1 in the middle
    const gather = clamp(1 - edge * 3.6);
    if (gather <= 0) continue;
    const cm = Math.min(cx, w - 1 - cx); // mirrored, so both sides gather alike
    const ph = (cm + Math.sin(t * 0.9 + cx * 0.05) * (moving ? 2 : 0.6)) / (8 + 8 * edge);
    const sv = Math.sin(ph * Math.PI * 2);
    if (X >= bx0 && X < bx1) continue;
    // a fold: a dark core, checker shoulders, a 1 px checker highlight
    if (sv < -1 + 0.35 * gather) gc.rect(X, yt, 1, hy - yt, shade);
    else if (sv < -1 + 0.8 * gather) for (let yy = yt; yy < hy; yy++) if ((X + yy) & 1) gc.px(X, yy, shade);
    else if (sv > 1 - 0.25 * gather) for (let yy = yt; yy < hy; yy++) if ((X + yy) & 1) gc.px(X, yy, light);
  }
  // the batten's shadow across the top of the drop (ordered dither, thinning down)
  for (let r = 0; r < 14; r++) {
    const yy = top + r;
    if (yy < y) continue;
    const lvl = 0.5 * (1 - r / 14);
    for (let cx = 0; cx < w; cx++) if (dith(x + cx, yy, lvl)) gc.px(x + cx, yy, shade);
  }
  // painted border
  const inset = 8;
  const bt = top + inset;
  const bb = R(hemBase) - inset - 6;
  if (bb - bt > 20) {
    const gb = gc.clip(x, y, w, h);
    gb.frame(x + inset, bt, w - inset * 2, bb - bt, accent);
    gb.frame(x + inset + 3, bt + 3, w - inset * 2 - 6, bb - bt - 6, ink);
    for (const [cx, cy, sx, sy] of [[x + inset, bt, 1, 1], [x + w - inset - 1, bt, -1, 1], [x + inset, bb - 1, 1, -1], [x + w - inset - 1, bb - 1, -1, -1]]) {
      // corner fan: three rays and a dot
      for (let k = 1; k <= 6; k++) gb.px(cx + sx * (k + 2), cy + sy * (k + 2), accent);
      for (let k = 1; k <= 4; k++) gb.px(cx + sx * (k + 2), cy + sy * 2, accent), gb.px(cx + sx * 2, cy + sy * (k + 2), accent);
      gb.rect(cx + sx * 9 - (sx < 0 ? 1 : 0), cy + sy * 9 - (sy < 0 ? 1 : 0), 2, 2, ink);
    }
  }
  // lettering (cap tops from the font metrics; an ink drop shadow)
  let ty = by0 + 2;
  for (const line of lines) {
    const wv = tw(g, line, "silkscreen", scale);
    const tx = R(x + (w - wv) / 2) + scale;
    gc.text(line, tx + scale, ty - LEAD.silkscreen * scale + scale, { font: "silkscreen", scale, color: shadow });
    gc.text(line, tx, ty - LEAD.silkscreen * scale, { font: "silkscreen", scale, color: ink });
    ty += lh;
  }
  if (sub) gc.text(sub, R(x + w / 2) + 1, ty + 1 - LEAD.silkscreen, { font: "silkscreen", color: accent, align: "center" });
  // hem: weighted pipe, fringe, cast shadow line
  for (let cx = 0; cx < w; cx++) {
    const X = x + cx;
    const hy = hemAt(cx);
    gc.rect(X, hy - 3, 1, 1, "K");
    gc.rect(X, hy - 2, 1, 2, "m");
    gc.px(X, hy - 2, (cx + step(t, 2)) % 23 === 0 ? "l" : "w");
    gc.px(X, hy, "K");
    if (fringe && cx % 4 === 1) {
      const sw = moving ? R(Math.sin(t * 9 + cx) * 1) : (hash(seed, cx, step(t, 3)) < 0.08 ? 1 : 0);
      gc.rect(X + sw, hy + 1, 1, 2, accent);
      gc.px(X + sw, hy + 3, "K");
    } else if (fringe) gc.px(X, hy + 1, "K");
  }
}

// ---------------------------------------------------------------- the cloud

// The base cloud is 34x18 (scale 1): a flat base at y 16, crowns along the
// top. Crowns are [cx, cy, rx, ry, depth] in base units; extra crowns are
// added when the cloud is stretched. Drawn back to front.
function cloudCrowns(W0) {
  const n = Math.max(3, Math.round(W0 / 11));
  const out = [];
  for (let i = 0; i < n; i++) {
    const f = n === 1 ? 0.5 : i / (n - 1);
    const mid = 1 - Math.abs(f - 0.5) * 2; // 1 in the middle
    const cx = 6.5 + f * (W0 - 13);
    const ry = 4.6 + mid * 2.2 + (i % 2 ? -0.5 : 0.3);
    const rx = 5.6 + mid * 1.6 + (i % 2 ? 0.3 : 0);
    out.push([cx, 14.2 - ry * 1.05 - mid * 1.2, rx, ry, i % 2 ? 0.6 : -0.5]);
  }
  // back crowns first (depth), so creases fall on the front ones' edges
  return out.sort((a, b) => a[4] - b[4]);
}

const cloudSprite = memo((s, stretch, look, boil) => {
  const sc = s;
  const W0 = 34 * stretch;
  const W = Math.ceil(W0 * sc) + 8;
  const H = 18 * sc + 6;
  const ox = 4;
  const oy = 3;
  // twist on the wire: crowns swing round the axis by their depth
  const th = look * 0.9;
  const crowns = cloudCrowns(W0).map(([cx, cy, rx, ry, dp], i) => {
    const b = boil[i % boil.length] * 0.45;
    return [W0 / 2 + (cx - W0 / 2) * Math.cos(th) + dp * Math.sin(th) * 5, cy - b * 0.5, rx + b, ry + b];
  });
  // the body: a flat-bottomed slab under the crowns, rounded at its ends
  const base = 16 * sc;
  const slabTop = 9.5 * sc;
  const halfW = (W0 / 2 - 1.5) * sc;
  const cxp = (W0 / 2) * sc;
  const inSlab = (px, py) => {
    if (py < slabTop || py >= base) return false;
    const dx = Math.abs(px - cxp);
    if (dx <= halfW - 3 * sc) return true;
    const ex = (dx - (halfW - 3 * sc)) / (3 * sc);
    const ey = (py - (slabTop + base) / 2) / ((base - slabTop) / 2);
    return ex * ex + ey * ey <= 1;
  };
  const inC = (j, px, py) => {
    const [cx, cy, rx, ry] = crowns[j];
    return py < base && ((px - cx * sc) / (rx * sc)) ** 2 + ((py - cy * sc) / (ry * sc)) ** 2 <= 1;
  };
  // owner: -1 none, 0 slab, j+1 crown j (later = nearer)
  const owner = (x, y) => {
    const px = x + 0.5 - ox;
    const py = y + 0.5 - oy;
    for (let j = crowns.length - 1; j >= 0; j--) if (inC(j, px, py)) return j + 1;
    return inSlab(px, py) ? 0 : -1;
  };
  const U = (x, y) => owner(x, y) >= 0;
  const G = grid(W, H);
  paintMask(G, U, (x, y) => {
    const o = owner(x, y);
    const py = y + 0.5 - oy;
    // storm underside: solid shade at the base, a checker band above it
    if (py > base - 2 * sc) return "q";
    if (py > base - 3.5 * sc) return (x + y) % 2 ? "q" : "p";
    if (!U(x - 1, y - 1) || !U(x, y - 1)) return "h"; // rim light, top-left
    const below = owner(x, y + 1);
    if (o >= 1 && below > o && sc > 1) return "q"; // crease over a nearer crown
    if (o >= 1 && below > o && (x & 1)) return "q";
    // each crown's own lit top edge where it overlaps a farther one
    if (o >= 1 && sc > 1) {
      const up = owner(x - 1, y - 1);
      if (up >= 0 && up < o && !inC(o - 1, x - 0.5 - ox, y - 0.5 - oy)) return "h";
    }
    if (!U(x + 1, y + 1)) return "q";
    if (o >= 1) {
      const [ccx, ccy, crx, cry] = crowns[o - 1];
      const k = ((x + 0.5 - ox - ccx * sc) / (crx * sc)) * 0.55 + ((y + 0.5 - oy - ccy * sc) / (cry * sc)) * 0.85;
      if (k > 0.62 && (x + y) % 2 === 0) return "q";
      const kk = -((x + 0.5 - ox - ccx * sc) / (crx * sc)) * 0.6 - ((y + 0.5 - oy - ccy * sc) / (cry * sc)) * 0.8;
      if (sc > 1 && kk > 0.55 && kk < 0.75 && (x + y) % 2 === 0) return "h";
    }
    return "p";
  });
  return { rows: rows(G), ox, oy, w: W, h: H };
});

function cloudTag(g, ax, ay, { lines, back, turn, blink, t, sway }) {
  const font = "silkscreen";
  const face = lines.map((v) => String(v));
  const tw0 = Math.max(...face.map((v) => tw(g, v, font)), back ? Math.max(...back.map((v) => tw(g, v, font))) : 0);
  const fullW = tw0 + 3;
  const th = face.length * 7 + 2;
  const c = Math.cos(turn * Math.PI);
  const wv = Math.max(1, R(fullW * Math.abs(c)));
  // the tag hangs off the cloud's right end on a short string, its eyelet left
  const ex = ax + 2 + sway;
  const ty = ay + 4;
  const tx = R(ex - 3 * Math.abs(c));
  g.line(ax, ay, R(ex), ty - 1, "m");
  g.rect(tx - 1, ty - 1, wv + 2, th + 2, "K");
  if (wv <= 2) {
    g.rect(tx, ty, wv, th, "w");
    return;
  }
  g.rect(tx, ty, wv, th, Math.abs(c) < 0.5 ? "w" : "W");
  g.frame(tx, ty, wv, th, "k");
  const shown = c > 0.93 ? face : c < -0.93 ? back : null;
  if (!shown) {
    if (Math.abs(c) > 0.4) for (let i = 0; i < face.length; i++) g.rect(tx + 2, ty + 3 + i * 7, wv - 4, 2, "w");
    return;
  }
  shown.forEach((v, i) => {
    if (blink && i === shown.length - 1 && shown.length > 1 && step(t, 4) % 2 === 1) return;
    g.text(v, tx + R(wv / 2) + 1, ty + 2 + i * 7 - LEAD.silkscreen, { font, color: "K", align: "center" });
  });
}

/**
 * The cotton storm cloud on a wire (a stage gag). Plan: a flat-bottomed
 * cumulus (crowns along the top, a storm-dark underside), 34x18 at scale 1
 * (68x36 at scale 2, drawn natively), cool cloth ramp (p body, q shade and
 * creases, h rim), 1 px ink outline; hung on a 1 px nickel wire from
 * `wire.fromY` (optionally under a trolley on a fly rail); a cream luggage
 * tag with an accent rim tied off its right end. Idle: the crowns boil on a
 * 10 fps step, the cloud bobs, the tag sways. No face.
 *
 * (x, y) is the cloud's centre. Modes:
 *   bob      hangs and bobs (default)
 *   drift    bobs and swings a little on its wire (pass `lean` while moving)
 *   rain     rains below its footprint only (h streaks, W splash rings)
 *   rainUp   the rain runs backwards: drops leave the ground and rise into it
 *   look     twists on its wire as if looking round; the tag swivels with it
 *   miss     rains, but the rain blows sideways (`wind`, px per px) and misses
 *   stretch  pulled wide (`stretch` 1-3) and raining across the whole width
 *   wonder   hovers without raining, slow; show the tag's back (`tagTurn` 1)
 * rain: { to: ground y, area: [x, y, w, h] (overrides the footprint), count }.
 * tag: lines (scale 1 shows only `tagShort` when given, since a 34 px cloud
 * can't carry two lines); tagBack: lines on its back; tagTurn 0-1 (0 face,
 * 0.5 edge-on, 1 back); tagBlink blinks the last line at 2 Hz. drip 0-1: a
 * fat drop forms under the belly and hangs. lean: px the cloud trails its
 * wire's top (the trolley) while moving. Returns { x, y, w, h, left, top, bottom }.
 */
export function cloudProp(g, x, y, { t = 0, seed = 1, scale = 1, mode = "bob", rain = null, stretch = 1, wind = 0.9, tag = ["THE CURSE", "ILLUSTRATIVE"], tagShort = null, tagBack = null, tagTurn = 0, tagBlink = false, wire = { fromY: 0 }, trolley = false, lean = 0, look = null, drip = 0 } = {}) {
  const s = scale >= 2 ? 2 : 1;
  const st = mode === "stretch" ? Math.max(stretch, 1.6) : stretch;
  const stQ = Math.round(st * 4) / 4;
  // motion
  const fr = step(t, 10);
  const bob = R(Math.sin((fr / 10) * Math.PI * (mode === "wonder" ? 0.45 : 0.9) + seed) * (mode === "wonder" ? 1.4 : 1) * s);
  let lk = look;
  if (lk == null) lk = mode === "look" ? Math.sin(t * 1.4 + seed) * 0.9 + Math.sin(t * 0.53) * 0.3 : mode === "wonder" ? Math.sin(t * 0.5 + seed) * 0.25 : 0;
  const lookQ = Math.round(clamp(lk, -1.2, 1.2) * 4) / 4;
  let sway = lean;
  if (mode === "drift" || mode === "wonder") sway += Math.sin(t * 1.1 + seed) * 1.2 * s;
  const cx = R(x + sway);
  const cy = R(y + bob);
  // boil: each crown breathes on its own 0.3 s step
  const boil = [0, 1, 2, 3, 4, 5, 6].map((i) => {
    const k = Math.floor((fr + i * 2 + seed) / 3);
    const v = hash(seed, i, k);
    return v < 0.3 ? -1 : v < 0.7 ? 0 : 1;
  });
  const spr = cloudSprite(`${s}|${stQ}|${lookQ}|${boil.join("")}`, s, stQ, lookQ, boil);
  const W0 = 34 * stQ * s;
  const H0 = 18 * s;
  const left = R(cx - W0 / 2);
  const topY = R(cy - H0 / 2);
  const bottom = topY + 16 * s;
  // wire (and trolley) first, behind the cloud
  if (wire) {
    const wx = R(x + (wire.x ?? 0));
    const fy = wire.fromY ?? 0;
    g.line(wx, fy, cx, topY + 3 * s, "m");
    if (trolley) {
      g.rect(wx - 4, fy - 1, 9, 4, "K");
      g.rect(wx - 3, fy, 7, 2, "m");
      g.px(wx - 3, fy, "w");
      const wh = step(t, 10) % 2;
      g.rect(wx - 3, fy - 3, 2, 2, "K");
      g.rect(wx + 2, fy - 3, 2, 2, "K");
      g.px(wx - 3 + wh, fy - 3, "w");
      g.px(wx + 2 + wh, fy - 3, "w");
    }
  }
  // rain (below the footprint only)
  const raining = mode === "rain" || mode === "miss" || mode === "stretch" || (rain && rain.on);
  const up = mode === "rainUp";
  if (raining || up) {
    const area = rain && rain.area;
    const gy = area ? area[1] + area[3] : rain && rain.to != null ? rain.to : bottom + 40 * s;
    const x0 = area ? area[0] : left + 3 * s;
    const ww = area ? area[2] : W0 - 6 * s;
    const ang = mode === "miss" ? wind : 0;
    cloudRain(g, { x0, w: ww, y0: bottom, ground: gy, t, seed, up, ang, count: rain && rain.count, s });
  }
  // the body
  g.sprite(spr.rows, left - spr.ox, topY - spr.oy);
  // a fat drop forming under the belly
  if (drip > 0) {
    const dx = cx + R(3 * s);
    const k = clamp(drip);
    const by = bottom + 1;
    if (k < 0.34) g.px(dx, by, "h");
    else if (k < 0.67) {
      g.rect(dx, by, 1, 2, "h");
      g.px(dx, by + 2, "K");
    } else {
      const ds = s > 1 ? 2 : 1;
      g.rect(dx - 1, by, 3, 1, "K");
      g.px(dx, by, "h");
      g.rect(dx - 1, by + 1, 2 + ds, 2 * ds, "h");
      g.px(dx - 1, by + 1, "W");
      g.rect(dx - 1, by + 1 + 2 * ds, 2 + ds, 1, "K");
      g.rect(dx - 2, by + 1, 1, 2 * ds, "K");
      g.rect(dx + 1 + ds, by + 1, 1, 2 * ds, "K");
    }
  }
  // tag: tied off the right end, swivels with the cloud
  const lines = s === 1 && tagShort ? [].concat(tagShort) : [].concat(tag || []);
  if (lines.length) {
    const ax = R(cx + W0 / 2 - 3 * s);
    const turn = tagTurn + (mode === "look" ? clamp((Math.abs(lookQ) - 0.3) * 0.5, 0, 0.42) : 0);
    const tagSway = R(Math.sin(t * 2.1 + seed * 3) * 0.8 * s - sway * 0.3);
    const back = tagBack ? [].concat(tagBack) : null;
    cloudTag(g, ax, bottom - 3 * s, { lines, back: s === 1 && back && tagShort ? back.slice(0, 1) : back, turn: Math.abs(turn), blink: tagBlink, t, sway: tagSway });
  }
  return { x: cx, y: cy, w: W0, h: H0, left, top: topY, bottom };
}

function cloudRain(g, { x0, w, y0, ground, t, seed, up, ang, count, s }) {
  const n = count ?? Math.max(8, Math.round(w / (s > 1 ? 2.6 : 2.2)));
  const H = ground - y0;
  if (H <= 2) return;
  const len = s > 1 ? 6 : 4;
  for (let i = 0; i < n; i++) {
    const sp = (s > 1 ? 150 : 95) * (0.85 + 0.3 * hash(seed, i, 1));
    const per = H / sp + 0.14;
    const ph = hash(seed, i, 2) * per;
    const k = Math.floor((t + ph) / per);
    const a = t + ph - k * per; // seconds into this drop's life
    const fall = a * sp;
    const xs = x0 + Math.floor(hash(seed, i, k, 3) * w);
    if (fall < H) {
      const yy = up ? ground - fall : y0 + fall;
      const xx = R(xs + ang * fall);
      const ln = hash(seed, i, 4) < 0.3 ? len - 1 : len;
      if (up) g.line(xx, R(yy), R(xx - ang * ln), R(Math.min(ground, yy + ln)), "h");
      else g.line(R(xx - ang * ln), R(Math.max(y0, yy - ln)), xx, R(yy), "h");
    } else {
      // splash ring (down) or a crown leaving the floor (up)
      const fx = R(xs + ang * H);
      const f = Math.floor(((a - H / sp) / 0.14) * 3);
      if (up) {
        if (f === 0) g.px(fx, ground - 1, "W");
        if (f === 1) (g.px(fx - 1, ground - 1, "h"), g.px(fx + 1, ground - 1, "h"));
        continue;
      }
      if (f === 0) {
        g.px(fx, ground - 2, "W");
        g.px(fx - 1, ground - 1, "W");
        g.px(fx + 1, ground - 1, "W");
      } else if (f === 1) {
        g.px(fx - 2, ground - 1, "W");
        g.px(fx + 2, ground - 1, "W");
        g.px(fx - 1, ground - 2, "h");
        g.px(fx + 1, ground - 2, "h");
      } else if (f === 2) {
        g.px(fx - 3, ground - 1, "h");
        g.px(fx + 3, ground - 1, "h");
      }
    }
  }
}

// ---------------------------------------------------------------- proscenium

/**
 * A proscenium arch framing an opening (x, y, w, h = the opening). Plan: a
 * painted frame `frame` (plum) with a lit inner edge and ink outline, a
 * swagged velvet valance across the top with a cream fringe, gathered side
 * legs with tie-backs, a stage lip with footlights below the opening.
 * Idle: footlights flicker one ramp step (y <-> Y), the valance breathes.
 * `border` is the frame width; `curtain` 0-1 closes the house curtain from
 * both sides; `footlights` count (0 = none).
 */
export function proscenium(g, x, y, w, h, { t = 0, seed = 1, border = 14, valance = 16, curtain = 0, footlights = 12, frame = "u", edge = "v", velvet = "P", velvetShade = "B", trim = "W", lip = "D" } = {}) {
  const b = border;
  // frame
  g.rect(x - b, y - b, w + 2 * b, b, frame);
  g.rect(x - b, y, b, h, frame);
  g.rect(x + w, y, b, h, frame);
  g.frame(x - b, y - b, w + 2 * b, h + b + 1, "K");
  g.rect(x - 1, y - 1, 1, h + 1, edge);
  g.rect(x - 1, y - 1, w + 2, 1, edge);
  g.rect(x + w, y, 1, h, "K");
  // painted panels on the frame
  g.frame(x - b + 3, y - b + 3, w + 2 * b - 6, b - 5, edge);
  for (const px of [x - b + 3, x + w + 3]) g.frame(px, y + 2, b - 6, h - 6, edge);
  // house curtain (closes from both sides)
  if (curtain > 0) {
    const cw = R((w / 2) * clamp(curtain));
    for (const side of [0, 1]) {
      const x0 = side ? x + w - cw : x;
      for (let i = 0; i < cw; i++) {
        const X = x0 + i;
        const f = Math.sin((X - x) / 5 + (side ? 1 : 0) + Math.sin(t * 0.7) * 0.2);
        g.rect(X, y, 1, h, f < -0.4 ? velvetShade : velvet);
        if (f > 0.85) g.rect(X, y, 1, h, "p");
      }
      g.rect(side ? x0 : x0 + cw - 1, y, 1, h, "K");
    }
  }
  // side legs, gathered with tie-backs
  for (const side of [0, 1]) {
    const lw = 10;
    const lx = side ? x + w - lw : x;
    for (let yy = y; yy < y + h; yy++) {
      const pinch = yy > y + h * 0.55 && yy < y + h * 0.62;
      const flare = yy > y + h * 0.62 ? Math.min(4, (yy - (y + h * 0.62)) * 0.08) : 0;
      const ww = pinch ? lw - 4 : lw + R(flare) - 1;
      const sx = side ? x + w - ww : x;
      for (let i = 0; i < ww; i++) {
        const f = Math.sin((i + (side ? 2 : 0)) * 1.25);
        g.px(sx + i, yy, f < -0.3 ? velvetShade : f > 0.8 ? "p" : velvet);
      }
      g.px(side ? sx - 1 : sx + ww, yy, "K");
    }
    const ty = R(y + h * 0.58);
    g.rect(side ? lx + 2 : lx, ty - 1, 8, 3, "K");
    g.rect(side ? lx + 3 : lx + 1, ty, 6, 1, trim);
  }
  // valance: swags
  const sw = Math.max(24, Math.round(w / Math.max(3, Math.round(w / 48))));
  const n = Math.max(1, Math.round(w / sw));
  const real = w / n;
  for (let i = 0; i < n; i++) {
    const sx = x + i * real;
    for (let c = 0; c < real; c++) {
      const X = R(sx + c);
      const u = c / real;
      const dep = R(valance * 0.55 + Math.sin(u * Math.PI) * valance * 0.45 + Math.sin(t * 0.8 + i) * 0.4);
      for (let r = 0; r < dep; r++) {
        const fold = Math.sin((r / dep) * Math.PI * 2.2 + u * 3);
        g.px(X, y + r, fold > 0.6 ? "p" : fold < -0.5 ? velvetShade : velvet);
      }
      g.px(X, y + dep, "K");
      if (c % 3 === 0) {
        g.px(X, y + dep + 1, trim);
        g.px(X, y + dep + 2, trim);
      }
    }
    g.rect(R(sx), y, 1, R(valance * 0.6), "K");
  }
  g.rect(x, y, w, 1, "K");
  // stage lip and footlights
  const ly = y + h;
  g.rect(x - b, ly, w + 2 * b, 7, "K");
  g.rect(x - b + 1, ly + 1, w + 2 * b - 2, 2, lip);
  g.rect(x - b + 1, ly + 3, w + 2 * b - 2, 3, "d");
  for (let i = 0; i < footlights; i++) {
    const fx = R(x + ((i + 0.5) * w) / footlights);
    const fl = hash(seed, i, step(t, 8)) < 0.12;
    g.opacity(0.25).ellipse(fx, ly, 6, 3, "y");
    g.rect(fx - 3, ly - 2, 7, 3, "K");
    g.rect(fx - 2, ly - 1, 5, 1, fl ? "y" : "Y");
    g.px(fx, ly - 1, fl ? "Y" : "l");
  }
}

// ---------------------------------------------------------------- ruler

const POINTER = [
  "KKKKKKK",
  "KkkkkkK",
  ".KkkkK.",
  ".KkkkK.",
  "..KkK..",
  "...K...",
];

/**
 * A painted ruler batten (a term, a span, a scale). Plan: a cream board with
 * an ink outline, major ticks at segment edges, minor ticks between, a label
 * centred in each segment (silkscreen), a nickel pin with an accent head,
 * and an accent pointer on a slider that rides the top edge; idle: the
 * pointer hangs a 1 px swing while it moves. Top-left (x, y), w x h.
 * `pointer`, `pin`: positions in segment units (0..segments.length), null to
 * hide. `clicked` seats the pointer on the pin (1 px down, the pin head lit).
 */
export function ruler(g, x, y, { w = 200, h = 14, segments = ["YEAR 1", "2", "3", "4"], minor = 3, pointer = null, pin = null, clicked = false, t = 0, seed = 1, board = "W", ink = "K", accent = "k" } = {}) {
  const n = segments.length;
  const xs = (v) => R(x + 1 + (v / n) * (w - 3));
  g.rect(x + 1, y + 1, w, h, "K");
  g.rect(x, y, w, h, ink);
  g.rect(x + 1, y + 1, w - 2, h - 2, board);
  g.rect(x + 1, y + h - 2, w - 2, 1, "w");
  for (let i = 0; i <= n; i++) {
    g.rect(xs(i), y + 1, 1, h - 2, ink);
    if (i < n) {
      for (let m = 1; m <= minor; m++) g.rect(xs(i + m / (minor + 1)), y + h - 1 - R(h * 0.22), 1, R(h * 0.22), ink);
      const lab = String(segments[i]);
      g.text(lab, R((xs(i) + xs(i + 1)) / 2) + 1, y + R((h - 5) / 2) - 1 - LEAD.silkscreen, { font: "silkscreen", color: ink, align: "center" });
    }
  }
  if (pin != null) {
    const px = xs(pin);
    g.rect(px - 1, y - 4, 3, 5, "K");
    g.rect(px, y - 3, 1, 3, "m");
    g.rect(px - 1, y - 6, 3, 3, "K");
    g.px(px, y - 5, clicked && step(t, 12) % 4 !== 0 ? "l" : accent);
  }
  if (pointer != null) {
    const p = xs(pointer);
    const seat = clicked ? 1 : 0;
    const top = y - 6 - 7 + seat;
    // slider rail on the top edge and the carriage
    g.rect(x, y - 1, w, 1, "m");
    g.rect(p - 4, top - 2, 9, 2, "K");
    g.rect(p - 3, top - 1, 7, 1, "m");
    g.sprite(POINTER, p - 3, top + 0);
  }
}

// ---------------------------------------------------------------- trapdoor

/**
 * A ringed trapdoor set in a floor seen at a raked angle. Plan: an ellipse
 * w x h (36x20 at room scale) with a 2 px nickel ring (ink outline, lit
 * top-left), two semicircular leaves in the floor's stone with an ink seam
 * and a ring pull; it opens in 4 drawings (shut, ajar with a light line,
 * half, open: the leaves stand up at the sides) onto a dark shaft with a
 * ladder and a warm glow far below; idle: the glow breathes, a lamp far
 * below swings. (cx, cy) is the centre; `open` 0-1 (quantised to 4).
 */
export function trapdoor(g, cx, cy, { w = 36, h = 20, open = 0, t = 0, seed = 1, floor = "H", floorShade = "E", ring = "m", glow = "y", shaft = "K" } = {}) {
  cx = R(cx);
  cy = R(cy);
  const rx = w / 2;
  const ry = h / 2;
  const d = Math.min(3, Math.floor(clamp(open) * 3.999));
  // ring
  g.ellipse(cx, cy, rx + 1, ry + 1, "K");
  g.ellipse(cx, cy, rx, ry, ring);
  g.ellipse(cx - 0.5, cy - 0.5, rx - 1, ry - 1, "w");
  g.ellipse(cx, cy, rx - 1, ry - 1, ring);
  const irx = rx - 2;
  const iry = ry - 2;
  if (d === 0) {
    g.ellipse(cx, cy, irx + 0.5, iry + 0.5, "K");
    g.ellipse(cx, cy, irx - 0.5, iry - 0.5, floor);
    g.ellipse(cx + 1, cy + 1, irx - 2, iry - 2, floor);
    g.ditherEllipse(cx + 1, cy + 2, irx - 2, iry - 3, floorShade);
    g.ellipse(cx - 1, cy - 1, irx - 3, iry - 3, floor);
    g.rect(cx, cy - iry, 1, iry * 2, "K");
    // ring pull
    g.ring(cx + 4, cy + 1, 2, 1.5, 1, "K");
    g.px(cx + 3, cy, "w");
    return;
  }
  // shaft
  g.ellipse(cx, cy, irx + 0.5, iry + 0.5, "K");
  g.ellipse(cx, cy + 1, irx - 1, iry - 1, shaft);
  const br = 0.55 + 0.1 * Math.sin(t * 2.3 + seed);
  g.opacity(br * 0.5).ellipse(cx, cy + iry * 0.3, irx * 0.6, iry * 0.45, glow);
  g.opacity(br).ellipse(cx, cy + iry * 0.35, irx * 0.25, iry * 0.18, glow);
  // a work lamp far below, swinging
  const lx = R(cx + Math.sin(t * 1.6 + seed) * irx * 0.25);
  g.px(lx, R(cy + iry * 0.3), "Y");
  // ladder rails and rungs going down
  if (d >= 2) {
    for (const s of [-1, 1]) g.line(cx + s * 4, cy - iry + 2, cx + s * 2, cy + iry * 0.5, "a");
    for (let k = 0; k < 4; k++) {
      const yy = R(cy - iry + 3 + k * (iry * 0.4));
      const half = R(4 - k * 0.6);
      g.rect(cx - half, yy, half * 2 + 1, 1, k === 0 ? "c" : "a");
    }
  }
  // leaves
  if (d === 1) {
    // ajar: both leaves lifted a crack, light leaking at the seam
    for (const s of [-1, 1]) {
      const pts = [];
      for (let a = -90; a <= 90; a += 15) {
        const th = (a * Math.PI) / 180;
        pts.push([cx + s * Math.cos(th) * irx, cy + Math.sin(th) * iry - (Math.cos(th) < 0.3 ? 2 : 0)]);
      }
      pts.push([cx + s * 1, cy + iry], [cx + s * 1, cy - iry - 2]);
      g.poly(pts, floor);
    }
    g.rect(cx - 1, cy - iry, 2, iry * 2, glow);
    g.rect(cx, cy - iry + 2, 1, iry * 2 - 4, "Y");
    g.rect(cx - 2, cy - iry - 2, 1, iry * 2 + 2, "K");
    g.rect(cx + 2, cy - iry - 2, 1, iry * 2 + 2, "K");
    return;
  }
  // half / open: leaves swing up about their outer hinges
  const lift = d === 2 ? 0.55 : 1; // 0 flat .. 1 upright
  for (const s of [-1, 1]) {
    const hingeX = cx + s * irx;
    const spanX = irx * (1 - lift * 0.82);
    const up = R(h * 0.95 * lift);
    const inner = hingeX - s * spanX;
    const pts = [
      [hingeX, cy - iry * 0.9],
      [hingeX, cy + iry * 0.9],
      [inner, cy + iry * 0.9 - up],
      [inner, cy - iry * 0.9 - up],
    ];
    g.poly(pts.map(([px, py]) => [px - s * 0.5, py]), "K");
    const inset = pts.map(([px, py], i) => [px + (i < 2 ? -s : s) * 1, py + (i % 3 === 0 ? 1 : -1)]);
    g.poly(inset, d === 3 ? floorShade : floor);
    // underside planks seen when upright
    if (d === 3) for (let k = 1; k < 3; k++) g.line(R(hingeX - s * (spanX * k) / 3), R(cy - iry * 0.9 - (up * k) / 3) + 1, R(hingeX - s * (spanX * k) / 3), R(cy + iry * 0.9 - (up * k) / 3) - 1, "c");
  }
}

// ---------------------------------------------------------------- lamps

// Lantern bodies by kind: length, width, front narrowing, back fins.
const LAMP_KINDS = {
  profile: { L: 16, Wd: 9, neck: 2.6, fins: true, knobs: true },
  fresnel: { L: 11, Wd: 9, neck: 0, fins: true, knobs: false },
  par: { L: 9, Wd: 9, neck: 0, fins: false, knobs: false },
};

function lensState(level, flash, gel) {
  if (flash) return { lens: "l", core: "l", halo: 0.5, haloKey: "l" };
  if (level <= 0.04) return { lens: "a", core: "a", glint: "v", halo: 0 };
  if (level < 0.35) return { lens: "a", core: "x", halo: 0 };
  if (level < 0.7) return { lens: gel || "y", core: "x", halo: 0.15, haloKey: "y" };
  return { lens: gel || "Y", core: "l", halo: 0.25, haloKey: gel ? "y" : "y" };
}

const lampSprite = memo((kind, aimQ, s, tone, lensK, coreK, glintK) => {
  const spec = LAMP_KINDS[kind] || LAMP_KINDS.profile;
  const L = spec.L * s;
  const Wd = spec.Wd * s;
  const N = Math.ceil(L + Wd) + 6;
  const C = N / 2;
  const a = (aimQ * Math.PI) / 180;
  const dx = Math.cos(a);
  const dy = Math.sin(a);
  const uv = (x, y) => {
    const px = x + 0.5 - C;
    const py = y + 0.5 - C;
    return [px * dx + py * dy, -px * dy + py * dx];
  };
  const inside = (x, y) => {
    const [u, v] = uv(x, y);
    if (u < -L / 2 || u > L / 2) return false;
    const half = u > L * 0.05 && spec.neck ? Wd / 2 - spec.neck * s * 0.75 : Wd / 2;
    if (Math.abs(v) > half) return false;
    // round the back corners
    if (u < -L / 2 + 1.2 * s && Math.abs(v) > half - 1.2 * s) return false;
    return true;
  };
  const dark = tone === "dark";
  const fill = dark ? "a" : "m";
  const shade = dark ? "K" : "c";
  const light = dark ? "u" : "w";
  const G = grid(N, N);
  paintMask(G, inside, (x, y) => {
    const [u, v] = uv(x, y);
    if (u > L / 2 - 2 * s) {
      // lens face
      const half = (spec.neck ? Wd / 2 - spec.neck * s * 0.75 : Wd / 2) - 1;
      if (Math.abs(v) < Math.max(1, half * 0.45)) return coreK;
      if (glintK && v < -half * 0.4) return glintK;
      return lensK;
    }
    if (spec.fins && u < -L / 2 + L * 0.3 && Math.floor((u + L) / Math.max(1, s)) % 2 === 0) return shade;
    if (!inside(x + 1, y + 1)) return shade;
    if (!inside(x - 1, y - 1)) return light;
    return fill;
  });
  // shutter knobs (profile): stubs on the barrel
  if (spec.knobs) {
    for (const sv of [-1, 1]) {
      const u = L * 0.1;
      const v = sv * (Wd / 2 + 1);
      const px = R(C + u * dx - v * dy - 0.5);
      const py = R(C + u * dy + v * dx - 0.5);
      if (G[py] && G[py][px] !== undefined) G[py][px] = "K";
    }
  }
  return { rows: rows(G), C, N, front: [C + (L / 2) * dx, C + (L / 2) * dy] };
});

/**
 * A theatre lantern hung from a pipe at (x, y) (the clamp). Plan: a C-clamp
 * and stem, a yoke arm to a pivot knob, a body rotated to `aim` (degrees, 90
 * = straight down, 0 = right) drawn natively at `scale`; kinds profile (a
 * long barrel with shutter knobs, 16x8), fresnel (11x9), par (9x9); nickel
 * housing with ink outline and back fins (tone "dark" for an unlit rig).
 * The lens tells the state: `level` 0 dark (a glint only), < 0.35 filament
 * ember (x), < 0.7 warm, full (Y, an l core and a dithered head glow);
 * `flash` = overbright (the 2 frames after a clunk); `gel` a key that tints
 * the lens when lit; `flicker` 0-1 drops it a step now and then. `pilot`
 * adds a 1 px Y pilot lamp on the back. `tag` hangs a stencil plate on two strings,
 * swaying: under the lantern (tagSide 0), beside it (1 / -1, clear of the
 * beam), or on the pipe above the clamp ("up"); tagDrop moves it down. Returns { lens: [x, y], dir: [dx, dy] }.
 */
export function lamp(g, x, y, { kind = "profile", aim = 90, level = 0, flash = false, gel = null, flicker = 0, pilot = false, tag = null, tagSide = 0, tagDrop = 6, scale = 1, tone = "lit", t = 0, seed = 1, swing = 0 } = {}) {
  const s = scale >= 2 ? 2 : 1;
  x = R(x);
  y = R(y);
  let lv = level;
  if (flicker > 0 && lv > 0.1) {
    const h1 = hash(seed, step(t, 15));
    if (h1 < flicker * 0.5) lv = 0.5;
    if (h1 < flicker * 0.15) lv = 0.2;
  }
  const st = lensState(lv, flash, gel);
  const aimQ = Math.round((aim + swing) / 5) * 5;
  const spr = lampSprite(`${kind}|${aimQ}|${s}|${tone}|${st.lens}|${st.core}|${st.glint || ""}`, kind, aimQ, s, tone, st.lens, st.core, st.glint || null);
  const spec = LAMP_KINDS[kind] || LAMP_KINDS.profile;
  // clamp + stem + yoke
  const stem = 3 * s;
  // hang the body clear of the pipe: its back end sits just under the clamp
  const pivotY = y + stem + R((Math.max(spec.L * 0.6, spec.Wd * 0.75) * s)) + 1;
  g.rect(x - 2 * s, y - 1, 4 * s + 1, 3, "K");
  g.rect(x - 2 * s + 1, y, 4 * s - 1, 1, tone === "dark" ? "u" : "m");
  g.rect(x - 1, y + 2, 2, stem, "K");
  const ox = x - spr.C;
  const oy = pivotY - spr.C;
  const a = (aimQ * Math.PI) / 180;
  const dir = [Math.cos(a), Math.sin(a)];
  const lens = [ox + spr.front[0], oy + spr.front[1]];
  if (st.halo > 0) {
    // the head glow: a small half-tone in front of the lens (never a big dotted disc)
    const r = (st.halo >= 0.5 ? 4 : st.halo >= 0.25 ? 3 : 2) * s;
    const fx = lens[0] + dir[0] * (r * 0.6);
    const fy = lens[1] + dir[1] * (r * 0.6);
    if (st.halo >= 0.25) g.opacity(0.12).ellipse(fx, fy, r * 1.7, r * 1.7, st.haloKey);
    g.ditherEllipse(fx, fy, r, r, st.haloKey);
  }
  g.sprite(spr.rows, ox, oy);
  // yoke arm over the body and its pivot knob
  g.rect(x - 1, y + 2, 2, pivotY - y - 2, "K");
  g.rect(x, y + 2, 1, pivotY - y - 3, tone === "dark" ? "u" : "m");
  g.rect(x - 1 - (s > 1 ? 1 : 0), pivotY - 1, 3 + (s > 1 ? 1 : 0), 3, "K");
  g.px(x, pivotY, tone === "dark" ? "u" : "w");
  if (pilot) {
    const bx = R(ox + spr.C - dir[0] * (spec.L * s * 0.42));
    const by = R(oy + spr.C - dir[1] * (spec.L * s * 0.42));
    g.px(bx, by, step(t, 1.2, seed) % 7 === 0 ? "y" : "Y");
  }
  if (tag) {
    // a stencil plate hung from the pipe beside the lantern (tagSide), on two
    // strings, swinging: it never crosses the beam
    const tw0 = tw(g, tag, "silkscreen") + 3;
    const sw = R(Math.sin(t * 1.9 + seed * 2.3) * 1);
    const side = tagSide === "up" ? "up" : tagSide > 0 ? 1 : tagSide < 0 ? -1 : 0;
    let tx;
    let ty;
    if (side === "up") {
      // hung on the pipe or truss face above the clamp: clear of any beam
      tx = R(x - tw0 / 2);
      ty = y - 10 - tagDrop + 6;
      g.px(tx + 2, ty - 1, "m");
      g.px(tx + tw0 - 3, ty - 1, "m");
    } else if (side === 0) {
      tx = R(x - tw0 / 2) + sw;
      ty = pivotY + R((spec.L * s) / 2) + tagDrop;
      g.line(x - 3, pivotY + 2, tx + 2, ty - 1, "m");
      g.line(x + 3, pivotY + 2, tx + tw0 - 3, ty - 1, "m");
    } else {
      const ax = x + side * (5 * s + 2);
      tx = (side > 0 ? ax : ax - tw0) + sw;
      ty = y + tagDrop * s;
      g.line(ax + side, y + 1, tx + 2, ty - 1, "m");
      g.line(ax + side * 3, y + 1, tx + tw0 - 3, ty - 1, "m");
    }
    g.rect(tx - 1, ty - 1, tw0 + 2, 10, "K");
    g.rect(tx, ty, tw0, 8, tone === "dark" ? "w" : "W");
    g.frame(tx, ty, tw0, 8, "k");
    g.text(tag, tx + R(tw0 / 2) + 1, ty + 2 - LEAD.silkscreen, { font: "silkscreen", color: "K", align: "center" });
  }
  return { lens, dir };
}

// ---------------------------------------------------------------- flood bank

/**
 * A flood bank: `cols` x `rows` lamp heads (7x7 each at scale 1) in a nickel
 * cage, hung from (x, y) (the cage's top centre) on two stems. Each head is a
 * round reflector: dark (a glint), ember (an x filament dot), warm, full (Y
 * with an l core). `strike: { at, ripple, rise, order }` ignites the heads
 * left to right (`ripple` s between columns, each rising ember -> full over
 * `rise` s; order "ltr" | "centre"); without it `level` 0-1 sets them all.
 * `blaze` pushes past full (a bigger glow). A dithered glow behind the cage
 * grows with the mean level. Returns { x, y, w, h, level } (cage rect, mean).
 */
export function floodBank(g, x, y, { cols = 6, rows: nr = 4, head = 7, gap = 2, level = 0, strike = null, blaze = false, pilot = true, tone = "lit", t = 0, seed = 1, scale = 1 } = {}) {
  const s = scale >= 2 ? 2 : 1;
  const hd = head * s;
  const gp = gap * s;
  const cw = cols * hd + (cols + 1) * gp;
  const ch = nr * hd + (nr + 1) * gp;
  const x0 = R(x - cw / 2);
  const y0 = R(y + 4 * s);
  const lv = [];
  let sum = 0;
  for (let r = 0; r < nr; r++)
    for (let c = 0; c < cols; c++) {
      let v = level;
      if (strike) {
        const ord = strike.order === "centre" ? Math.abs(c - (cols - 1) / 2) : c;
        const at = (strike.at ?? 0) + ord * (strike.ripple ?? 0.12) + r * 0.02;
        v = clamp((t - at) / (strike.rise ?? 0.6));
        if (t >= at && v < 0.12) v = 0.12; // the ember shows at once
      }
      lv.push(v);
      sum += v;
    }
  const mean = sum / (cols * nr);
  // glow behind the cage
  if (mean > 0.3) {
    // spill round the cage: a 2-3 px half-tone rim, wider when it blazes
    const k = blaze ? 1 : mean;
    const rim = R((blaze ? 4 : 2) * s * k) + 1;
    g.opacity(0.5).rect(x0 - rim, y0 - 1, cw + 2 * rim, ch + rim + 1, blaze ? "l" : "y");
    if (blaze) g.opacity(0.12).rect(x0 - rim * 3, y0 - 2, cw + 6 * rim, ch + rim * 3, "y");
  }
  // stems from the pipe
  for (const sx of [x0 + R(cw * 0.25), x0 + R(cw * 0.75)]) {
    g.rect(sx - 1, y - 1, 3, y0 - y + 1, "K");
    g.rect(sx, y, 1, y0 - y, tone === "dark" ? "u" : "m");
  }
  // cage
  const metal = tone === "dark" ? "a" : "m";
  g.rect(x0, y0, cw, ch, "K");
  g.rect(x0 + 1, y0 + 1, cw - 2, ch - 2, metal);
  g.rect(x0 + 1, y0 + 1, cw - 2, 1, tone === "dark" ? "u" : "w");
  for (let r = 0; r < nr; r++)
    for (let c = 0; c < cols; c++) {
      const hx = x0 + gp + c * (hd + gp);
      const hy = y0 + gp + r * (hd + gp);
      const v = lv[r * cols + c];
      floodHead(g, hx, hy, hd, v, blaze, t, seed + r * cols + c);
    }
  if (pilot && mean < 0.05) g.px(x0 + cw - 3, y0 + ch - 3, step(t, 1.3, seed) % 9 === 0 ? "y" : "Y");
  return { x: x0, y: y0, w: cw, h: ch, level: mean };
}

function floodHead(g, x, y, d, v, blaze, t, seed) {
  // reflector disc with a rim
  const c = (d - 1) / 2;
  g.ellipse(x + c + 0.5, y + c + 0.5, d / 2, d / 2, "K");
  const ri = d / 2 - 1;
  let lens = "a";
  let core = null;
  let glint = "v";
  if (v > 0.04 && v < 0.35) (core = "x"), (glint = null);
  else if (v >= 0.35 && v < 0.7) (lens = "y"), (core = "x"), (glint = null);
  else if (v >= 0.7) (lens = "Y"), (core = "l"), (glint = null);
  g.ellipse(x + c + 0.5, y + c + 0.5, ri, ri, lens);
  if (glint) g.px(x + 1 + (d > 8 ? 1 : 0), y + 2, glint);
  if (core) {
    const cr = v < 0.2 ? 0 : v < 0.7 ? 1 : d > 8 ? 2 : 1;
    if (cr === 0) g.px(x + R(c), y + R(c), core);
    else g.rect(x + R(c) - cr + 1, y + R(c) - cr + 1, cr * 2 - 1, cr * 2 - 1, core);
    if (v >= 0.7 && blaze) g.rect(x + 1, y + R(c), d - 2, 1, "l");
  }
}

// ---------------------------------------------------------------- beams and pools

/**
 * A beam of light from a head at (x, y) to a pool ellipse
 * `pool` [cx, cy, rx, ry], drawn with the house beam grammar (no cone fill,
 * no alpha): a dithered glow at the head, two 1 px dithered edge lines, a
 * haze at one pixel in sixteen (ordered dither) thinning toward the floor,
 * dust motes only inside the cone, and a hard-edged bright pool. Plan
 * checked against the "Christmas-tree lamps" pitfall at x1.
 *
 * `head` is the half-width at the source (2-3 for a spot, half the bank for
 * a flood). `level` 0-1 (0 draws nothing; low levels thin everything);
 * `flash` overbright; `flicker` 0-1. `parts`: "all", "pool" (draw under the
 * objects in the pool), "shaft" (haze, edges, dust and head glow: draw over
 * them). Keys: `key` pool core and edge highlights, `poolKey` the pool fill,
 * `rim` its dithered rim, `haze` the haze. `dust` count (0 = none).
 */
export function beam(g, x, y, { pool = [x, y + 120, 30, 8], head = 3, level = 1, flash = false, flicker = 0, parts = "all", t = 0, seed = 1, key = "l", poolKey = "y", rim = "u", edge = "y", haze = "v", hazeDensity = 1 / 16, dust: dustN = 14 } = {}) {
  let lv = clamp(level);
  if (flicker > 0 && lv > 0) {
    const h1 = hash(seed, step(t, 15));
    if (h1 < flicker * 0.35) lv *= 0.35;
    else if (h1 < flicker * 0.55) lv *= 0.7;
  }
  if (lv <= 0.02) return;
  const [pcx, pcy, prx, pry] = pool;
  const doPool = parts === "all" || parts === "pool";
  const doShaft = parts === "all" || parts === "shaft";
  const H = pcy - y;
  const leftAt = (yy) => x - head + ((pcx - prx) - (x - head)) * ((yy - y) / H);
  const rightAt = (yy) => x + head + ((pcx + prx) - (x + head)) * ((yy - y) / H);
  if (doPool) {
    // pool: a dithered rim, a hard fill, a pale hot core
    const pl = flash ? 1 : lv;
    if (pl > 0.3) g.ditherEllipse(pcx, pcy, prx + 3, pry + 1.5, rim);
    if (pl > 0.15) {
      g.opacity(pl >= 0.6 ? 1 : pl).ellipse(pcx, pcy, prx, pry, poolKey);
      if (pl >= 0.6) g.ditherEllipse(pcx, pcy, prx * 0.6, pry * 0.55, flash ? key : key);
    }
  }
  if (!doShaft || H <= 2) return;
  // haze: about one pixel in sixteen near the head, thinning to a few in a
  // hundred by the floor, in a cool key; seeded (not a lattice, which reads
  // as a dotted triangle) and re-seeded on a slow step so it shimmers
  const dens = hazeDensity * lv * (flash ? 1.6 : 1);
  const y0 = R(y + 2);
  const y1 = R(pcy - pry * 0.6);
  const hs = step(t, 4);
  for (let yy = y0; yy < y1; yy++) {
    const f = (yy - y) / H;
    const d = dens * (1 - f * 0.8) ** 1.5;
    const xl = Math.ceil(leftAt(yy) + 1);
    const xr = Math.floor(rightAt(yy) - 1);
    if (d <= 0) continue;
    for (let xx = xl; xx <= xr; xx++) {
      const hv = hash(seed, xx, yy, hs + ((xx * 7 + yy * 3) & 3));
      if (hv < d) g.px(xx, yy, hv < d * 0.18 && f < 0.5 ? edge : haze);
    }
  }
  // edge lines: 1 px, dithered every other pixel; warm near the head, cool
  // below, broken up toward the pool so they never draw a hard triangle
  const steps = Math.max(2, Math.ceil(H));
  for (let i = 0; i <= steps; i++) {
    const f = i / steps;
    const yy = R(y + H * f);
    if (yy > pcy - pry * 0.5) break;
    if (i & 1) continue;
    const keep = f < 0.45 ? 1 : 1 - (f - 0.45) * 1.5;
    for (const [side, xe] of [[0, leftAt(yy)], [1, rightAt(yy)]]) {
      if (hash(seed, side, i, 9) > keep * lv + (flash ? 0.3 : 0)) continue;
      g.px(R(xe), yy, flash ? key : f < 0.22 ? edge : haze);
    }
  }
  // dust motes, masked to the cone
  if (dustN > 0) {
    const mask = (px, py) => py > y + 3 && py < pcy - 1 && px > leftAt(py) + 1 && px < rightAt(py) - 1;
    const bx = Math.min(x - head, pcx - prx);
    const bw = Math.max(x + head, pcx + prx) - bx;
    dust(g, { area: [bx, y, bw, H], mask, count: R(dustN * lv), t, seed, key, dim: edge });
  }
  // head glow
  const gy = Math.min(3, head * 0.5 + 1);
  g.opacity(0.5 * lv).ellipse(x, y + 1, head + 3, gy + 1, edge);
  g.opacity(0.75 * lv).ellipse(x, y, head + 1, gy, flash ? key : "Y");
}

/**
 * A hard pool of light on a floor (no shaft): a dithered rim, a solid fill
 * and a pale core, for a moving hand-lamp pool or a pool under a lamp
 * outside the frame. `level` 0-1 thins it.
 */
export function pool(g, cx, cy, rx, ry, { level = 1, key = "y", core = "l", rim = "u" } = {}) {
  beam(g, cx, cy - 1, { pool: [cx, cy, rx, ry], parts: "pool", level, poolKey: key, key: core, rim });
}

// ---------------------------------------------------------------- the moon on a crank

/**
 * A painted moon on a crank arm from the flies. Plan: a pivot hub at
 * (px, py), a nickel rod `arm` px long at `angle` (degrees from straight
 * down; positive swings it to the left), a painted plywood disc of radius
 * `r` (h face, p shade on the lower right, q craters, an ink outline, the
 * bolt where the arm holds it) with a dithered halo; and a spoked crank
 * wheel at `wheel` [x, y] (or none) that turns with `turn` (radians), a cord
 * running from it to the hub. Idle: the disc trembles 1 px on the arm; the
 * halo breathes. Returns { x, y } (the moon's centre).
 */
export function moonCrank(g, px, py, { arm = 90, angle = 0, r = 14, turn = null, wheel = null, wheelR = 9, t = 0, seed = 1, face = "h", shade = "p", crater = "q", halo = "p" } = {}) {
  const a = (angle * Math.PI) / 180;
  const tremble = R(Math.sin(t * 7 + seed) * 0.4);
  const mx = R(px - Math.sin(a) * arm);
  const my = R(py + Math.cos(a) * arm) + tremble;
  // cord from the wheel to the hub
  if (wheel) g.line(R(wheel[0]), R(wheel[1]), px, py, "a");
  // arm
  g.line(px, py, mx, my, "K");
  g.line(px + 1, py, mx + 1, my, "m");
  // halo
  const br = 1 + 0.08 * Math.sin(t * 1.3 + seed);
  g.opacity(0.1).ellipse(mx, my, (r + 7) * br, (r + 7) * br, halo);
  g.ditherEllipse(mx, my, r + 3, r + 3, halo);
  // disc
  g.ellipse(mx + 0.5, my + 0.5, r + 1, r + 1, "K");
  g.ellipse(mx + 0.5, my + 0.5, r, r, face);
  // shade crescent on the lower right (dithered edge, then solid)
  for (let yy = -r; yy <= r; yy++)
    for (let xx = -r; xx <= r; xx++) {
      const d = (xx + 0.5) ** 2 + (yy + 0.5) ** 2;
      if (d > r * r) continue;
      const k = ((xx + 0.5) * 0.7 + (yy + 0.5) * 0.7) / r;
      if (k > 0.55) g.px(mx + xx, my + yy, shade);
      else if (k > 0.35 && (xx + yy) % 2 === 0) g.px(mx + xx, my + yy, shade);
    }
  // painted craters
  for (const [cx, cy, cr] of [[-0.35, -0.2, 0.22], [0.25, 0.3, 0.16], [0.1, -0.45, 0.12], [-0.3, 0.42, 0.1]]) {
    const rr = Math.max(1, cr * r);
    g.ellipse(mx + cx * r + 0.5, my + cy * r + 0.5, rr, rr, crater);
    g.ellipse(mx + cx * r + 0.5 - 0.6, my + cy * r + 0.5 - 0.6, Math.max(0.6, rr - 1), Math.max(0.6, rr - 1), shade);
  }
  // highlight and the bolt
  g.px(mx - R(r * 0.55), my - R(r * 0.55), "W");
  g.px(mx - R(r * 0.45), my - R(r * 0.62), "W");
  g.rect(mx - 1, my - 1, 2, 2, "K");
  g.px(mx - 1, my - 1, "m");
  // hub
  g.rect(px - 2, py - 2, 5, 5, "K");
  g.rect(px - 1, py - 1, 3, 3, "m");
  g.px(px, py, "K");
  // crank wheel
  if (wheel) {
    const [wx, wy] = wheel;
    const rot = turn ?? -angle * 0.12;
    g.ring(wx + 0.5, wy + 0.5, wheelR, wheelR, 2, "K");
    g.ring(wx + 0.5, wy + 0.5, wheelR, wheelR, 1, "m");
    for (let k = 0; k < 5; k++) {
      const th = rot + (k * Math.PI * 2) / 5;
      g.line(R(wx), R(wy), R(wx + Math.cos(th) * (wheelR - 1)), R(wy + Math.sin(th) * (wheelR - 1)), "m");
    }
    const hx = R(wx + Math.cos(rot) * (wheelR + 3));
    const hy = R(wy + Math.sin(rot) * (wheelR + 3));
    g.line(R(wx + Math.cos(rot) * wheelR), R(wy + Math.sin(rot) * wheelR), hx, hy, "K");
    g.rect(hx - 1, hy - 1, 3, 3, "K");
    g.px(hx, hy, "D");
    g.rect(wx - 1, wy - 1, 3, 3, "K");
    g.px(wx, wy, "w");
  }
  return { x: mx, y: my };
}

// ---------------------------------------------------------------- rig

/**
 * A lighting rig: a truss (or a plain pipe batten) hung on chains from the
 * flies, carrying lanterns and flood banks. Plan: chains of 2 px links (m/K)
 * from `chainTop` to the truss, a box truss `w` x 10 (two nickel chords, ink
 * outline, zigzag lacing), lamps clamped under it; it lowers with `drop`
 * (linear 0-1, eased with a 2 px overshoot) and swings: an idle `sway` (px)
 * and a damped `settle: { at, amp }` swing after landing. Idle: the chains
 * shimmer, the whole rig sways 1 px.
 *
 * (x, y) is the truss's top-left at rest. `lamps`: [{ dx, kind, ...lamp
 * options }] (dx from the truss's left; kind "flood" draws a floodBank with
 * its own options). `pipe: true` draws a single batten pipe instead of the
 * truss. Returns { x, y, w, h, lamps: [{ lens, dir } | bank rect] }.
 */
export function rig(g, x, y, { w = 300, chains = 4, chainTop = 0, drop = 1, dropFrom = null, sway = 0.6, settle = null, lamps = [], pipe = false, tone = "lit", t = 0, seed = 1, scale = 1 } = {}) {
  const s = scale >= 2 ? 2 : 1;
  const th = pipe ? 4 : 10 * s;
  const from = dropFrom ?? chainTop - th - 60 * s;
  const d = clamp(drop);
  const e = d >= 1 ? 1 : outBack(d, 1.0);
  let ry = R(from + (y - from) * e);
  let rx = x;
  let sw = Math.sin(t * 0.9 + seed) * sway;
  if (settle && t >= settle.at) {
    const k = t - settle.at;
    sw += (settle.amp ?? 2) * Math.exp(-k * 1.6) * Math.sin(k * 6.2);
  }
  rx = R(x + sw);
  // chains
  const metal = tone === "dark" ? "a" : "m";
  const hi = tone === "dark" ? "u" : "w";
  for (let i = 0; i < chains; i++) {
    const cx = R(x + 12 * s + (i * (w - 24 * s)) / Math.max(1, chains - 1));
    const bx = cx + (rx - x);
    const len = ry - chainTop;
    for (let k = 0; k < len; k++) {
      const yy = chainTop + k;
      const xx = R(cx + ((bx - cx) * k) / Math.max(1, len));
      const link = (k + R(chainTop)) % 4;
      if (link === 0) g.rect(xx - 1, yy, 3, 1, "K");
      else if (link === 2) g.px(xx, yy, "K");
      else g.px(xx, yy, (k + step(t, 3)) % 37 === 0 ? hi : metal);
      if (link === 1 || link === 3) {
        g.px(xx - 1, yy, "K");
        g.px(xx + 1, yy, "K");
      }
    }
  }
  // truss / pipe
  if (pipe) {
    g.rect(rx - 2, ry, w + 4, 4, "K");
    g.rect(rx - 1, ry + 1, w + 2, 2, metal);
    g.rect(rx - 1, ry + 1, w + 2, 1, hi);
  } else {
    g.rect(rx, ry, w, th, "K");
    g.rect(rx + 1, ry + 1, w - 2, 2 * s, metal);
    g.rect(rx + 1, ry + 1, w - 2, 1, hi);
    g.rect(rx + 1, ry + th - 1 - 2 * s, w - 2, 2 * s, metal);
    const inner = th - 2 - 4 * s;
    const iy = ry + 1 + 2 * s;
    g.rect(rx + 1, iy, w - 2, inner, tone === "dark" ? "K" : "a");
    const pitch = 8 * s;
    for (let k = 0; k * pitch < w - 2; k++) {
      const lx = rx + 1 + k * pitch;
      const up = k % 2 === 0;
      g.line(lx, up ? iy + inner - 1 : iy, Math.min(rx + w - 2, lx + pitch), up ? iy : iy + inner - 1, metal);
    }
    g.rect(rx, ry, 1, th, "K");
    g.rect(rx + w - 1, ry, 1, th, "K");
  }
  const out = [];
  const bottom = ry + th;
  for (const L of lamps) {
    const lx = rx + (L.dx ?? 0);
    if (L.kind === "flood") out.push(floodBank(g, lx, bottom - 1, { tone, t, seed: seed + (L.dx | 0), scale: s, ...L }));
    else out.push(lamp(g, lx, bottom, { tone, t, seed: seed + (L.dx | 0), scale: s, ...L }));
  }
  return { x: rx, y: ry, w, h: th, lamps: out };
}

// ---------------------------------------------------------------- meta

const stageBg = (g, w, h) => {
  g.rect(0, 0, w, h, "N");
  g.rect(0, R(h * 0.55), w, h - R(h * 0.55), "B");
};

export const meta = [
  { name: "stage.flown", tags: ["stage", "theatre", "card", "placard", "wire"], params: { x: "px", y: "px (top-left when in)", w: "px", h: "px", drop: "0-1 linear", wireTop: "y", sway: "px", wires: "1|2", paint: "fn(g, w, h, t)", lines: "[text]" },
    demo: { w: 130, h: 70, draw: (g, t) => (stageBg(g, 130, 70), flown(g, 20, 22, { t, w: 90, h: 28, drop: Math.min(1, (t % 1.5) / 0.9), lines: ["PLACARD", "a second line"] })) } },
  { name: "stage.frontCloth", tags: ["stage", "theatre", "cloth", "title", "act card", "transition"], params: { drop: "0-1 linear", out: "bool", lines: "[text]", sub: "text", scale: "int", cloth: "key", shade: "key", light: "key", ink: "key", accent: "key" },
    demo: { w: 240, h: 135, draw: (g, t) => { stageBg(g, 240, 135); g.rect(60, 70, 120, 60, "u"); frontCloth(g, { t, drop: Math.min(1, (t % 1.6) / 1.1), lines: ["ACT 3", "THE CUE"], sub: "A PAINTED DROP", scale: 2 }); } } },
  { name: "stage.cloudProp", tags: ["stage", "theatre", "cloud", "weather", "rain", "gag", "wire"], params: { scale: "1|2", mode: "bob|drift|rain|rainUp|look|miss|stretch|wonder", rain: "{ to, area, count }", stretch: "1-3", wind: "px/px", tag: "[lines]", tagShort: "text (scale 1)", tagBack: "[lines]", tagTurn: "0-1", tagBlink: "bool", wire: "{ fromY, x } | null", trolley: "bool", lean: "px", look: "-1..1", drip: "0-1" },
    demo: { w: 230, h: 96, draw: (g, t) => { stageBg(g, 230, 96); g.rect(0, 84, 230, 12, "u"); cloudProp(g, 34, 30, { t, mode: "rain", rain: { to: 84 }, tagShort: "CURSE" }); cloudProp(g, 112, 34, { t, scale: 2, mode: t % 1.5 < 0.75 ? "rain" : "bob", rain: { to: 84 }, wire: { fromY: 0 } }); } } },
  { name: "stage.proscenium", tags: ["stage", "theatre", "frame", "curtain", "footlights"], params: { x: "px", y: "px", w: "px (opening)", h: "px", border: "px", valance: "px", curtain: "0-1", footlights: "n" },
    demo: { w: 220, h: 130, draw: (g, t) => { g.rect(0, 0, 220, 130, "K"); stageBg(g.clip(18, 18, 184, 96), 220, 130); proscenium(g, 18, 18, 184, 96, { t, curtain: 0.18 + 0.12 * Math.sin(t * 2) }); } } },
  { name: "stage.ruler", tags: ["stage", "measure", "term", "timeline", "pointer"], params: { w: "px", h: "px", segments: "[labels]", minor: "n", pointer: "segment units | null", pin: "segment units | null", clicked: "bool" },
    demo: { w: 220, h: 40, draw: (g, t) => { stageBg(g, 220, 40); const p = Math.min(2, (t % 1.5) * 2); ruler(g, 10, 20, { t, pointer: p, pin: 2, clicked: p >= 2 }); } } },
  { name: "stage.trapdoor", tags: ["stage", "floor", "trapdoor", "transition"], params: { w: "px", h: "px", open: "0-1 (4 drawings)", floor: "key", floorShade: "key" },
    demo: { w: 200, h: 40, draw: (g, t) => { g.rect(0, 0, 200, 40, "E"); g.dither(0, 0, 200, 40, "E", "H"); [0, 0.3, 0.6, 1].forEach((o, i) => trapdoor(g, 26 + i * 48, 20, { t, open: o })); } } },
  { name: "stage.lamp", tags: ["stage", "light", "lantern", "spot", "theatre"], params: { kind: "profile|fresnel|par", aim: "deg (90 = down)", level: "0-1", flash: "bool", gel: "key", flicker: "0-1", pilot: "bool", tag: "text", scale: "1|2", tone: "lit|dark" },
    demo: { w: 210, h: 60, draw: (g, t) => { g.rect(0, 0, 210, 60, "N"); g.rect(0, 6, 210, 3, "K"); g.rect(0, 7, 210, 1, "m"); [[0, "profile", 90], [0.2, "profile", 75], [0.5, "fresnel", 100], [1, "par", 90], [1, "profile", 110]].forEach(([lv, k, a], i) => lamp(g, 20 + i * 40, 9, { t, kind: k, aim: a, level: lv, pilot: lv === 0, tag: i === 4 ? "CLASS II" : null })); } } },
  { name: "stage.floodBank", tags: ["stage", "light", "flood", "strike", "stadium"], params: { cols: "n", rows: "n", head: "px", level: "0-1", strike: "{ at, ripple, rise, order }", blaze: "bool", tone: "lit|dark" },
    demo: { w: 150, h: 60, draw: (g, t) => { g.rect(0, 0, 150, 60, "K"); g.rect(0, 2, 150, 3, "a"); floodBank(g, 40, 4, { t, strike: { at: 0.1 } }); floodBank(g, 112, 4, { t, level: 0, tone: "dark" }); } } },
  { name: "stage.beam", tags: ["stage", "light", "beam", "spotlight", "pool", "haze"], params: { pool: "[cx, cy, rx, ry]", head: "px", level: "0-1", flash: "bool", flicker: "0-1", parts: "all|pool|shaft", key: "key", poolKey: "key", rim: "key", edge: "key", haze: "key", hazeDensity: "0-1", dust: "n" },
    demo: { w: 200, h: 130, draw: (g, t) => { g.rect(0, 0, 200, 130, "K"); g.rect(0, 100, 200, 30, "a"); const L = lamp(g.clip(0, 0, 0, 0), 60, 2, { level: 1, aim: 95 }); beam(g, L.lens[0], L.lens[1], { t, pool: [52, 110, 26, 7] }); beam(g, 150, 10, { t, pool: [150, 112, 34, 8], head: 2, flicker: 0.5, edge: "v" }); lamp(g, 60, 2, { level: 1, aim: 95, kind: "profile" }); } } },
  { name: "stage.pool", tags: ["stage", "light", "pool", "floor"], params: { cx: "px", cy: "px", rx: "px", ry: "px", level: "0-1", key: "key", core: "key", rim: "key" },
    demo: { w: 90, h: 30, draw: (g, t) => (g.rect(0, 0, 90, 30, "a"), pool(g, 45 + Math.sin(t * 2) * 10, 15, 26, 7)) } },
  { name: "stage.moonCrank", tags: ["stage", "theatre", "moon", "sky", "crank"], params: { px: "px", py: "px (pivot)", arm: "px", angle: "deg", r: "px", turn: "rad", wheel: "[x, y] | null", wheelR: "px" },
    demo: { w: 160, h: 110, draw: (g, t) => { stageBg(g, 160, 110); moonCrank(g, 80, 4, { t, arm: 70, angle: Math.sin(t * 1.2) * 30, wheel: [146, 14] }); } } },
  { name: "stage.rig", tags: ["stage", "light", "rig", "truss", "chains", "theatre"], params: { w: "px", chains: "n", chainTop: "y", drop: "0-1", dropFrom: "y", sway: "px", settle: "{ at, amp }", lamps: "[{ dx, kind, ... }]", pipe: "bool", tone: "lit|dark", scale: "1|2" },
    demo: { w: 320, h: 120, draw: (g, t) => { g.rect(0, 0, 320, 120, "K"); rig(g, 10, 20, { t, settle: { at: 0, amp: 2 }, lamps: [{ dx: 60, kind: "flood", strike: { at: 0.2 } }, { dx: 160, aim: 95, level: t % 1.5 > 0.5 ? 1 : 0, flash: t % 1.5 > 0.5 && t % 1.5 < 0.57, tag: "CLASS I", tagSide: "up" }, { dx: 215, aim: 90, level: 0.25, tag: "CLASS II", tagSide: "up" }, { dx: 270, aim: 80, level: 0, pilot: true, tag: "CLASS III", tagSide: "up" }] }); } } },
];
