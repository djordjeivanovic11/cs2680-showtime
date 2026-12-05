// Land: daylight landscapes. Rolling hills with fields and trees, limestone
// mountains, villages, roads (side-on bands and perspective climbs),
// highways with traffic, suburbs, parking lots, billboards, bridges, fences
// and grass verges. Pure, seeded, t-aware. Static terrain is rasterised once
// per option set (memoised rows, drawn as runs); only what moves is redrawn.
//
// Scale: 11 px/m at street scale (people 20-22 px) unless a doc says
// otherwise. Light comes from the left by default (`sun = -1`; 1 = right).
// Background art carries no ink outline; props that stand near the camera do.

import { rng, hash, noise1 } from "../runtime/rng.js";
import { step, cycle } from "../runtime/clock.js";
import { BAYER8 } from "../runtime/bayer.js";
import * as vehicles from "./vehicles.js";
import * as people from "./people.js";
import * as spr from "./sprites.js";

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const wrap = (v, span) => ((v % span) + span) % span;
/** Bayer threshold of a pixel, 0 (first on) .. 63/64. */
const bay = (x, y) => BAYER8[((y & 7) << 3) | (x & 7)] / 64;

/** Small bounded memo: same key, same value (values are pure functions of the key). */
function cache(limit = 48) {
  const m = new Map();
  return (key, build) => {
    let v = m.get(key);
    if (v === undefined) {
      v = build();
      if (m.size >= limit) m.delete(m.keys().next().value);
      m.set(key, v);
    }
    return v;
  };
}

/** Draw a role/key grid (array of strings, "." clear) at (x, y) as horizontal runs. */
function blit(g, rows, x, y, map = null) {
  for (let r = 0; r < rows.length; r++) {
    const line = rows[r];
    let c = 0;
    while (c < line.length) {
      const ch = line[c];
      let e = c + 1;
      while (e < line.length && line[e] === ch) e++;
      if (ch !== ".") g.rect(x + c, y + r, e - c, 1, map ? map[ch] : ch);
      c = e;
    }
  }
}

/** A char grid (rows of arrays) -> rows of strings. */
const join = (G) => G.map((r) => r.join(""));
const blank = (w, h) => Array.from({ length: h }, () => Array(w).fill("."));

/** 1-px wind sway on a 8 fps step: -1, 0 or 1. */
function sway(seed, t, wind = 1) {
  const tq = step(t, 8) / 8;
  return Math.round(clamp(noise1(seed * 13 + 5, tq * 0.9) * 1.6 * wind, -1, 1));
}

// ---------------------------------------------------------------------------
// Trees

const TREES = cache(256);

function treeRows(kind, h, seed, k) {
  return TREES(`${kind}|${h}|${seed}|${k.fill}${k.light}${k.shade}${k.trunk}|${k.outline}`, () => {
    const r = rng(seed * 977 + h);
    const W = kind === "poplar" ? Math.max(4, Math.round(h * 0.34)) : kind === "pine" ? Math.max(5, Math.round(h * 0.7)) : Math.max(5, Math.round(h * 0.95));
    const pad = k.outline ? 1 : 0;
    const G = blank(W + 2 * pad, h + pad);
    const cx = (W + 2 * pad) / 2;
    const set = (x, y, v) => {
      if (y >= 0 && y < G.length && x >= 0 && x < G[0].length) G[y][x] = v;
    };
    let inside = () => false;
    let tone = () => k.fill;
    let crownBottom = h;
    if (kind === "round" || kind === "bush") {
      const trunkH = kind === "bush" ? 0 : Math.max(1, Math.round(h * 0.22));
      const ch = h - trunkH;
      crownBottom = pad + ch;
      const lobes = [
        [cx, pad + ch * 0.5, W * 0.46, ch * 0.5],
        [cx - W * 0.2, pad + ch * 0.62, W * 0.3, ch * 0.36],
        [cx + W * 0.2, pad + ch * 0.6, W * 0.3, ch * 0.38],
        [cx + (r() - 0.5) * W * 0.2, pad + ch * 0.32, W * 0.3, ch * 0.32],
      ];
      const inL = (l, x, y) => ((x + 0.5 - l[0]) / l[2]) ** 2 + ((y + 0.5 - l[1]) / l[3]) ** 2 <= 1;
      inside = (x, y) => lobes.some((l) => inL(l, x, y));
      tone = (x, y) => {
        const nx = (x + 0.5 - cx) / (W * 0.5);
        const ny = (y + 0.5 - (pad + ch * 0.5)) / (ch * 0.5);
        const lit = -(nx * 0.6 + ny * 0.8) + (hash(seed, x, y) - 0.5) * 0.5;
        if (!inside(x, y - 1) && nx < 0.4) return k.light;
        if (lit > 0.42) return k.light;
        if (lit < -0.38 || !inside(x, y + 1)) return k.shade;
        return k.fill;
      };
      if (trunkH) for (let y = crownBottom - 1; y < h + pad; y++) set(Math.floor(cx) - (W > 8 ? 1 : 0), y, k.trunk), W > 8 && set(Math.floor(cx), y, k.trunk);
    } else if (kind === "poplar") {
      const rx = Math.max(1.6, W * 0.46);
      const ry = h * 0.45;
      const cy = pad + h * 0.47;
      crownBottom = Math.round(cy + ry);
      inside = (x, y) => ((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2 <= 1;
      tone = (x, y) => {
        const nx = (x + 0.5 - cx) / rx;
        if (nx < -0.25 || !inside(x - 1, y)) return k.light;
        if (nx > 0.3 || !inside(x, y + 1)) return k.shade;
        return hash(seed, x, y) < 0.18 ? k.shade : k.fill;
      };
      for (let y = crownBottom - 1; y < h + pad; y++) set(Math.floor(cx), y, k.trunk);
    } else if (kind === "pine") {
      // Tiered conifer: stacked triangles, lit on the left half.
      const tiers = Math.max(2, Math.min(4, Math.round(h / 7)));
      const trunkH = Math.max(1, Math.round(h * 0.12));
      const ch = h - trunkH;
      crownBottom = pad + ch;
      const tierH = ch / (tiers * 0.75 + 0.25);
      const tri = [];
      for (let i = 0; i < tiers; i++) {
        const top = pad + i * tierH * 0.75;
        const half = (W / 2) * (0.45 + (0.55 * (i + 1)) / tiers);
        tri.push([top, top + tierH, half]);
      }
      inside = (x, y) =>
        tri.some(([t0, t1, half]) => y + 0.5 >= t0 && y + 0.5 <= t1 && Math.abs(x + 0.5 - cx) <= (half * (y + 0.5 - t0)) / (t1 - t0) + 0.3);
      tone = (x, y) => {
        if (!inside(x, y + 1)) return k.shade;
        if (x + 0.5 < cx - 0.5) return !inside(x, y - 1) || !inside(x - 1, y) ? k.light : k.fill;
        return k.shade;
      };
      for (let y = crownBottom - 1; y < h + pad; y++) set(Math.floor(cx), y, k.trunk);
    } else if (kind === "bare") {
      // Branching silhouette (winter, night): seeded forks from a trunk.
      const lines = [];
      const fork = (x, y, ang, len, depth) => {
        const x2 = x + Math.cos(ang) * len;
        const y2 = y + Math.sin(ang) * len;
        lines.push([x, y, x2, y2, depth]);
        if (depth >= 4 || len < 2) return;
        const n = depth < 2 ? 2 : 1 + (r() < 0.6 ? 1 : 0);
        for (let i = 0; i < n; i++) fork(x2, y2, ang + (i === 0 ? -1 : 1) * (0.3 + r() * 0.5), len * (0.62 + r() * 0.15), depth + 1);
      };
      fork(cx, h + pad - 1, -Math.PI / 2 + (r() - 0.5) * 0.15, h * 0.36, 0);
      for (const [x1, y1, x2, y2, d] of lines) {
        const n = Math.ceil(Math.hypot(x2 - x1, y2 - y1) * 2);
        for (let i = 0; i <= n; i++) {
          const x = Math.round(x1 + ((x2 - x1) * i) / n - 0.5);
          const y = Math.round(y1 + ((y2 - y1) * i) / n - 0.5);
          set(x, y, k.trunk);
          if (d === 0 && h > 14) set(x + 1, y, k.trunk);
        }
      }
      return { rows: join(G), w: G[0].length, h: G.length, crown: Math.round(h * 0.6) };
    }
    if (k.outline) {
      for (let y = 0; y < G.length; y++)
        for (let x = 0; x < G[0].length; x++)
          if (!inside(x, y) && G[y][x] === "." && (inside(x - 1, y) || inside(x + 1, y) || inside(x, y - 1) || inside(x, y + 1))) G[y][x] = "K";
    }
    for (let y = 0; y < G.length; y++) for (let x = 0; x < G[0].length; x++) if (inside(x, y)) G[y][x] = tone(x, y);
    return { rows: join(G), w: G[0].length, h: G.length, crown: Math.round(crownBottom * 0.55) };
  });
}

/** Palm rows for one sway state s (-1, 0, 1). Returns { rows, w, h, base }. */
function palmRows(h, seed, k, s) {
  return TREES(`palm|${h}|${seed}|${k.fill}${k.light}${k.shade}${k.trunk}${k.bark}|${k.outline}|${s}`, () => {
    const r = rng(seed * 613 + h);
    const reach = Math.max(5, Math.round(h * 0.42));
    const pad = 2;
    const W = reach * 2 + pad * 2 + Math.round(h * 0.2);
    const H = h + pad;
    const G = blank(W, H);
    const lean = (r() < 0.5 ? -1 : 1) * h * (0.08 + r() * 0.08);
    const bx = Math.round(W / 2 - lean / 2);
    const by = H - 1;
    const top = Math.round(h * 0.24) + pad;
    const cxTop = bx + lean;
    const set = (x, y, v) => {
      x = Math.round(x);
      y = Math.round(y);
      if (y >= 0 && y < H && x >= 0 && x < W) G[y][x] = v;
    };
    const get = (x, y) => (y >= 0 && y < H && x >= 0 && x < W ? G[y][x] : ".");
    // trunk: a gentle curve (more lean near the top), tapering, ringed, lit on the left
    const tw0 = Math.max(2, Math.round(h * 0.045));
    const tw1 = Math.max(1, Math.round(h * 0.03));
    for (let y = by; y >= top; y--) {
      const u = (by - y) / (by - top);
      const cx = bx + lean * u * u + (s * u * u * 0.9);
      const tw = tw0 + (tw1 - tw0) * u;
      const ring = (by - y) % 3 === 0 && h >= 24;
      for (let i = -Math.floor(tw / 2); i < Math.ceil(tw / 2) + (tw % 1 ? 1 : 0); i++) {
        const left = i < 0 || (tw < 2 && i === 0);
        set(cx + i, y, ring ? k.trunk : left ? k.bark : k.trunk);
      }
    }
    // fronds: drooping arcs from the crown, back ones (shade) first
    const C = [cxTop + s, top];
    const n = h >= 30 ? 9 : 7;
    const fronds = [];
    for (let f = 0; f < n; f++) {
      const side = f % 2 ? 1 : -1;
      const a = -Math.PI / 2 + side * (0.25 + (Math.floor(f / 2) / Math.ceil(n / 2)) * 1.55) + (r() - 0.5) * 0.25;
      fronds.push({ a, len: reach * (0.75 + r() * 0.3), back: f >= n - 3, droop: 0.9 + r() * 0.6 });
    }
    fronds.sort((p, q) => (q.back ? 1 : 0) - (p.back ? 1 : 0));
    const leafPts = new Set();
    for (const fr of fronds) {
      let x = C[0];
      let y = C[1];
      let vx = Math.cos(fr.a);
      let vy = Math.sin(fr.a);
      const steps = Math.round(fr.len * 1.6);
      for (let i = 0; i <= steps; i++) {
        const u = i / steps;
        const flex = s * u * u * 1.2;
        const px = x + flex;
        const tone = fr.back ? k.shade : vy < -0.2 && vx < 0.4 ? k.light : k.fill;
        set(px, y, tone);
        leafPts.add(`${Math.round(px)},${Math.round(y)}`);
        // hanging leaflets: longest mid-frond, short at the base and tip
        const ll = Math.round(Math.sin(Math.PI * Math.min(1, u * 1.15)) * Math.max(1, h * 0.06));
        if (i % 2 === 0 && u > 0.12) {
          for (let d = 1; d <= ll; d++) {
            const lx = px + Math.sign(vx) * d * 0.45;
            const ly = y + d;
            const lt = fr.back ? k.shade : d === ll ? k.shade : k.fill;
            set(lx, ly, lt);
            leafPts.add(`${Math.round(lx)},${Math.round(ly)}`);
          }
        }
        x += vx * 0.625;
        y += vy * 0.625;
        vy += (0.05 * fr.droop * 18) / Math.max(18, fr.len * 1.6) * 2.1;
        const m = Math.hypot(vx, vy);
        vx /= m;
        vy /= m;
      }
    }
    // the crown boss and a few nuts under it
    set(C[0], C[1], k.shade);
    set(C[0] - 1, C[1], k.fill);
    set(C[0] + 1, C[1], k.shade);
    if (h >= 24) for (const [dx, dy] of [[-1, 2], [1, 2], [0, 3]]) set(C[0] + dx, C[1] + dy, k.trunk);
    if (k.outline) {
      const isLeaf = (x, y) => get(x, y) !== "." && get(x, y) !== "K";
      const edge = [];
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (get(x, y) === "." && (isLeaf(x - 1, y) || isLeaf(x + 1, y) || isLeaf(x, y - 1) || isLeaf(x, y + 1))) edge.push([x, y]);
      for (const [x, y] of edge) G[y][x] = "K";
    }
    return { rows: join(G), w: W, h: H, base: bx };
  });
}

/**
 * A tree standing at (x, y) (ground contact, bottom-centre), `h` px tall.
 * kind: "round" (deciduous), "poplar" (tall, narrow), "pine" (tiered
 * conifer), "bush" (no trunk), "bare" (branches only: winter, night). The
 * crown sways 1 px on an 8 fps step (`wind` 0 stills it). Tones are palette
 * keys: fill / light / shade / trunk; `outline` adds a 1-px K ink edge for
 * foreground trees. A 3 m tree at street scale is h 33.
 * kind "palm": a leaning ringed trunk (`bark` lit side, default D) under a
 * crown of drooping fronds with hanging leaflets and a few nuts; the fronds
 * flex with the wind (crown 1 px, tips 2 px). A 9 m palm at street scale is
 * h 99; it reads down to about h 20.
 */
export function tree(g, x, y, { kind = "round", h = 14, t = 0, seed = 1, fill = "f", light = "J", shade = "F", trunk = "d", wind = 1, outline = false, bark = "D" } = {}) {
  h = Math.max(4, Math.round(h));
  if (kind === "palm") {
    const s = wind ? sway(seed, t, wind) : 0;
    const T = palmRows(h, seed, { fill, light, shade, trunk, bark, outline }, s);
    return blit(g, T.rows, Math.round(x) - T.base, Math.round(y) - T.h);
  }
  const T = treeRows(kind, h, seed, { fill, light, shade, trunk, outline });
  const left = Math.round(x - T.w / 2);
  const top = Math.round(y) - T.h;
  const s = wind ? sway(seed, t, wind) : 0;
  const cut = kind === "poplar" ? Math.round(T.h * 0.4) : T.crown;
  if (!s) return blit(g, T.rows, left, top);
  blit(g, T.rows.slice(0, cut), left + s, top);
  blit(g, T.rows.slice(cut), left, top + cut);
}

// ---------------------------------------------------------------------------
// Hills

/** Height of a rolling ridge at x (screen y; smaller is higher). */
function ridge(seed, x, baseY, amp, roll) {
  const n = 0.62 * noise1(seed, x / roll) + 0.28 * noise1(seed + 17, x / (roll * 0.43)) + 0.1 * noise1(seed + 31, x / (roll * 0.16));
  return baseY - amp * (0.5 + 0.5 * n);
}

function hillLayers({ seed, baseY, amp, layers, roll }) {
  const out = [];
  for (let i = 0; i < layers; i++) {
    const f = layers === 1 ? 0 : (layers - 1 - i) / (layers - 1); // 1 = farthest
    out.push({ seed: seed + i * 101, baseY: baseY - f * amp * 0.75, amp: amp * (1 - 0.15 * f), roll: roll * (1 - 0.45 * f), far: f });
  }
  return out;
}

/** The screen y of the front hill's crest at x, for placing villages, trees and roads on `hills`. */
export function hillsTop(x, { seed = 1, baseY = 200, amp = 30, layers = 2, roll = 120 } = {}) {
  const L = hillLayers({ seed, baseY, amp, layers, roll });
  const f = L[L.length - 1];
  return Math.round(ridge(f.seed, x, f.baseY, f.amp, f.roll));
}

const HILLS = cache(32);

/**
 * Rolling hills: `layers` ridges from `noise1`, back to front. Back ridges
 * fade into the haze keys (`haze`, lit crest `hazeLight`); a middle ridge (3+
 * layers) is the dark `shade` step; the front ridge is shaded per pixel from
 * its slope against the sun (light / fill / shade with Bayer edges), carries
 * patchwork fields (wheat `wheat` with `furrow` rows, meadows, orchards) on a
 * `fields` share of its length, and trees (`trees` 0-1: round trees and rows
 * of poplars) that sway. A wind gust runs over the wheat. Fills down to
 * `bottom`. Coordinates are local (the layer scrolls them). Far scale: trees
 * 6-16 px. Use `hillsTop(x, opts)` to stand things on the front crest.
 */
export function hills(
  g,
  {
    t = 0, seed = 1, baseY = 200, amp = 30, x0 = -40, width = g.width + 80, bottom = g.height, layers = 2, roll = 120,
    fill = "f", light = "J", shade = "F", haze = "u", hazeLight = "v", sun = -1, trees = 0.3, fields = 0.2,
    wheat = "y", furrow = "D", meadow = "J", wind = 1, treeSize = 1,
  } = {},
) {
  x0 = Math.round(x0);
  width = Math.round(width);
  const L = hillLayers({ seed, baseY, amp, layers, roll });
  const key = [seed, baseY, amp, x0, width, bottom, layers, roll, fill, light, shade, haze, hazeLight, sun, trees, fields, wheat, furrow, meadow, treeSize].join("|");
  const H = HILLS(key, () => {
    const top0 = Math.floor(Math.min(...L.map((l) => l.baseY - l.amp))) - 2;
    const Hh = Math.max(1, bottom - top0);
    const G = blank(width, Hh);
    const tops = [];
    const front = L[L.length - 1];
    const r = rng(seed * 31 + 7);
    // Field patches along the front ridge.
    const patches = [];
    for (let c = 0; c < width; ) {
      const pw = 18 + Math.floor(r() * 40);
      if (r() < fields) {
        const kind = ["wheat", "meadow", "wheat", "orchard", "meadow"][Math.floor(r() * 5)];
        const d1 = 3 + Math.floor(r() * 6);
        const d2 = d1 + 7 + Math.floor(r() * Math.max(4, front.amp * 0.6));
        patches.push({ a: c, b: Math.min(width, c + pw), d1, d2, kind });
      }
      c += pw + Math.floor(r() * 10);
    }
    const patchAt = (c, d) => patches.find((p) => c >= p.a && c < p.b && d >= p.d1 && d < p.d2);
    L.forEach((l, i) => {
      const isFront = i === L.length - 1;
      const isHaze = !isFront && (i === 0 || l.far > 0.5);
      const row = [];
      for (let c = 0; c < width; c++) {
        const x = x0 + c;
        const yTop = ridge(l.seed, x, l.baseY, l.amp, l.roll);
        const top = Math.round(yTop);
        row.push(top);
        const slope = ridge(l.seed, x + 3, l.baseY, l.amp, l.roll) - ridge(l.seed, x - 3, l.baseY, l.amp, l.roll);
        const lit = clamp((slope / 5) * -sun, -1, 1); // >0 faces the sun
        const folds = [top];
        const foldLit = [lit];
        if (isFront) {
          // Folds nearer the camera are bigger and further apart.
          for (let b = 1; b < 4; b++) {
            const fa = l.amp * (0.7 + 0.35 * b);
            const by = l.baseY + l.amp * 0.8 * b ** 1.35 + fa * 0.35;
            const fs = l.seed + b * 7;
            const fr = l.roll * (0.8 + 0.3 * b);
            const fy = ridge(fs, x, by, fa, fr);
            if (fy >= bottom - 4) break;
            folds.push(Math.max(folds[b - 1] + 3, Math.round(fy)));
            const sl = ridge(fs, x + 3, by, fa, fr) - ridge(fs, x - 3, by, fa, fr);
            foldLit.push(clamp((sl / 5) * -sun, -1, 1));
          }
        }
        for (let y = Math.max(top, top0); y < bottom; y++) {
          const gy = y - top0;
          const d = y - top;
          let k;
          if (isHaze) {
            // Far ridges: lit crest, then haze thickening toward the foot.
            const f2 = clamp((d - 2) / (l.amp * 0.9), 0, 1);
            k = d === 0 || (lit > 0.25 && d < 2) ? hazeLight : bay(x, y) < clamp((f2 - 0.55) * 4, 0, 1) ? hazeLight : haze;
          } else if (!isFront) {
            k = d === 0 && lit > -0.2 ? fill : shade;
          } else {
            // Rolling bands: each fold of the front hill has a sunlit crest
            // and a cast-shadow seam where the next fold rises in front of it.
            let bi = 0;
            while (bi + 1 < folds.length && y >= folds[bi + 1]) bi++;
            const ft = folds[bi];
            const next = bi + 1 < folds.length ? folds[bi + 1] : Infinity;
            const fl = bi === 0 ? lit : foldLit[bi];
            const crest = fl > 0 ? clamp(Math.round(1 + fl * 6), 1, 7) : 0;
            const e = y - ft;
            const n = next - y;
            const shadowW = fl < -0.2 ? 5 : 3;
            k = fill;
            if (e === 0) k = fl > -0.35 ? light : fill;
            else if (e < crest || (e === crest && bay(x, y) < 0.5)) k = light;
            if (n <= shadowW || (n === shadowW + 1 && bay(x, y) < 0.5)) k = shade;
            if (fl < -0.5 && e > 0 && e < 4) k = shade;
            const v = k === shade ? 0 : 1;
            const p = patchAt(c, d);
            if (p) {
              const edge = c === p.a || d === p.d2 - 1;
              const dark = v === 0;
              if (edge) k = shade;
              else if (p.kind === "wheat") k = (d - p.d1) % 3 === 2 ? furrow : dark ? furrow : wheat;
              else if (p.kind === "meadow") k = (d - p.d1) % 3 === 2 || dark ? fill : meadow;
              else k = dark ? shade : fill;
            }
          }
          G[gy][c] = k;
        }
      }
      tops.push(row);
      // Tiny tree bumps along far ridges (static texture).
      if (!isFront && trees > 0) {
        const rr = rng(l.seed * 7 + 3);
        for (let c = 2; c < width - 2; c += 3 + Math.floor(rr() * 5)) {
          if (rr() > trees * 1.4) continue;
          const tp = row[c] - top0;
          const bump = 1 + Math.floor(rr() * 2);
          for (let dy = 1; dy <= bump; dy++) for (let dx = -1; dx <= 1; dx++) if (Math.abs(dx) + dy <= bump + 1 && tp - dy >= 0) G[tp - dy][c + dx] = isHaze ? haze : shade;
        }
      }
    });
    // Orchards: baked rows of small round trees inside orchard patches.
    const ftops = tops[tops.length - 1];
    for (const p of patches.filter((q) => q.kind === "orchard")) {
      for (let d = p.d1 + 3; d < p.d2 - 1; d += 4) {
        for (let c = p.a + 2 + ((d >> 2) % 2) * 2; c < p.b - 2; c += 5) {
          const gy = ftops[c] + d - top0;
          const put = (dx, dy, v) => {
            const yy = gy + dy;
            if (yy >= 0 && yy < Hh && c + dx >= 0 && c + dx < width) G[yy][c + dx] = v;
          };
          put(-1, -1, light), put(0, -1, light), put(1, -1, fill), put(-1, 0, fill), put(0, 0, fill), put(1, 0, shade), put(0, -2, light), put(0, 1, shade);
        }
      }
    }
    // Free-standing trees on the front ridge: round trees and poplar rows.
    const plants = [];
    if (trees > 0) {
      const rr = rng(seed * 53 + 11);
      for (let c = 4; c < width - 4; ) {
        const roll2 = rr();
        if (roll2 < trees * 0.5) {
          const poplars = rr() < 0.4;
          const n = poplars ? 2 + Math.floor(rr() * 4) : 1;
          const d = 2 + Math.floor(rr() * Math.max(2, front.amp * 0.5));
          for (let k = 0; k < n; k++) {
            const cc = c + k * (poplars ? 5 : 0);
            if (cc >= width) break;
            const hh = Math.round((poplars ? 11 + rr() * 6 : 7 + rr() * 6) * treeSize);
            plants.push({ x: x0 + cc, y: ftops[cc] + d, h: hh, kind: poplars ? "poplar" : "round", seed: seed * 100 + c + k });
          }
          c += n * 5 + 6 + Math.floor(rr() * 14);
        } else c += 4 + Math.floor(rr() * 10);
      }
      plants.sort((a, b) => a.y - b.y);
    }
    return { rows: join(G), top0, tops: ftops, patches, plants };
  });
  blit(g, H.rows, x0, H.top0);
  // Wind gust over the wheat: a sparse light band sweeping along each patch.
  if (wind) {
    const span = width + 80;
    const gx = x0 - 40 + wrap(t * 26 * wind + hash(seed, 9) * span, span);
    for (const p of H.patches) {
      if (p.kind !== "wheat" || gx < x0 + p.a - 12 || gx > x0 + p.b + 12) continue;
      for (let c = p.a + 1; c < p.b; c++) {
        const x = x0 + c;
        for (let d = p.d1; d < p.d2 - 1; d++) {
          const y = H.tops[c] + d;
          const off = Math.abs(x - gx + (d - p.d1) * 0.7);
          if (off < 3 ? (x + y) % 2 === 0 : off < 7 && (x & 1) === 0 && (y & 1) === 0) g.px(x, y, light === "J" ? "l" : light);
        }
      }
    }
  }
  for (const p of H.plants) tree(g, p.x, p.y, { kind: p.kind, h: p.h, t, seed: p.seed, fill, light, shade, trunk: "d", wind });
}

// ---------------------------------------------------------------------------
// Mountains

const MOUNTAINS = cache(16);

/**
 * Limestone mountains for a coast: `peaks` jagged ridges between x0 and
 * x0+width, standing `height` px above `baseY`. Faces toward the sun in
 * `rock`, away in `shade`, with `mid`-tone gullies and spurs; scrub dots
 * (`scrubKey`) thicken toward the foot; `snow` caps the high peaks. A
 * `layers: 2` call adds a paler range behind. A haze band (`haze`) drifts
 * along the foot. Far scale (about 1-4 px/m).
 */
export function mountains(
  g,
  {
    t = 0, seed = 3, baseY = 170, height = 90, peaks = 5, x0 = -40, width = g.width + 80, bottom = null, layers = 1,
    rock = "w", mid = "v", shade = "u", snow = false, snowKey = "W", scrub = 0.4, scrubKey = "f", haze = "n", hazeH = 16, sun = -1,
  } = {},
) {
  x0 = Math.round(x0);
  width = Math.round(width);
  const bot = bottom == null ? baseY : bottom;
  const key = [seed, baseY, height, peaks, x0, width, bot, layers, rock, mid, shade, snow, snowKey, scrub, scrubKey, sun].join("|");
  const M = MOUNTAINS(key, () => {
    const top0 = Math.floor(baseY - height * 1.15) - 4;
    const Hh = bot - top0;
    const G = blank(width, Hh);
    const ranges = [];
    for (let li = 0; li < layers; li++) {
      const r = rng(seed * 71 + li * 13);
      const back = li < layers - 1;
      const pk = [];
      const n = peaks + (back ? 1 : 0);
      for (let k = 0; k < n; k++) {
        pk.push({
          x: x0 + ((k + 0.5) * width) / n + (r() - 0.5) * (width / n) * 0.6,
          h: height * (back ? 1.05 : 1) * (0.5 + 0.5 * r()),
          s: 0.55 + r() * 0.5,
        });
      }
      ranges.push({ pk, back, seed: seed + li * 41 });
    }
    for (const R of ranges) {
      // Peaks back to front: tallest first, so lower spurs overlap them with
      // slanted outlines (no vertical seams where one peak meets the next).
      const order = R.pk.map((p, i) => ({ ...p, i })).sort((p, q) => q.h - p.h);
      for (const p of order) {
        const ps = R.seed + p.i * 17;
        for (let c = 0; c < width; c++) {
          const x = x0 + c;
          const dx = x - p.x;
          const prof = p.h - Math.abs(dx) * p.s + noise1(ps, x / 9) * 3 + noise1(ps + 5, x / 3.3) * 1.3;
          if (prof <= 0) continue;
          const top = Math.round(baseY - prof);
          for (let y = Math.max(top, top0); y < bot; y++) {
            const d = y - top;
            let k;
            if (R.back) {
              k = d < 1 && dx * sun > 0 ? rock : mid;
            } else {
              const spine = dx + noise1(ps + 9, y / 7) * 4 + d * (0.25 + 0.3 * hash(ps, 1)) * (hash(ps, 2) < 0.5 ? 1 : -1);
              // sun -1 lights the left faces (spine < 0), sun 1 the right ones.
              const litFace = spine * sun > 0;
              const c2 = y - Math.abs(dx) * p.s * 0.55;
              const strata = noise1(ps + 2, c2 / 3.2 + noise1(ps + 4, x / 14) * 1.6);
              const gully = strata > 0.55 && hash(ps, x, y) < 0.85;
              k = litFace ? (gully ? mid : rock) : gully && d > 3 ? mid : shade;
              if (d === 0) k = litFace ? rock : mid;
              if (snow && prof > height * 0.62 && d < (prof - height * 0.62) * 0.6 + 1) k = litFace ? snowKey : "h";
              const lowness = clamp((y - (baseY - height * 0.5)) / (height * 0.5), 0, 1);
              if (scrub && lowness > 0) {
                const clump = noise1(ps + 7, x / 4.5 + noise1(ps + 8, y / 3.5) * 2.2);
                if (clump > 1 - scrub * lowness * 1.1 && hash(ps, x, y, 2) < 0.8) k = litFace ? scrubKey : "F";
              }
            }
            G[y - top0][c] = k;
          }
        }
      }
    }
    return { rows: join(G), top0 };
  });
  blit(g, M.rows, x0, M.top0);
  // Drifting haze at the foot: a ragged-topped band, denser toward the base.
  if (haze && hazeH > 0) {
    for (let x = x0; x < x0 + width; x++) {
      const edge = baseY - hazeH * (0.55 + 0.45 * noise1(seed + 21, (x + t * 6) / 40));
      for (let y = Math.floor(edge); y < baseY; y++) {
        const f = (y - edge) / (baseY - edge);
        if (bay(x, y) < f * 0.9) g.px(x, y, haze);
      }
    }
  }
}

// ---------------------------------------------------------------------------
// Village

/** Thin chimney smoke: three soft puffs rising and fading on a loop. */
function wisp(g, x, y, t, seed, key, size = 1) {
  for (let k = 0; k < 3; k++) {
    const a = wrap(t * 0.32 + k / 3 + hash(seed, k) * 0.1, 1);
    const px = x + a * 7 * size + Math.sin(a * 5 + seed) * size;
    const py = y - a * 15 * size;
    const r = (0.8 + a * 2.2) * size;
    g.opacity(1 - a).ellipse(px, py, r, r * 0.75, key);
  }
}

function house(g, cx, by, o) {
  const { w, wh, rh, roof, roofShade, wall, wallShade, scale, seed, lit, t, smoke, smokeKey, laundry, door } = o;
  const left = Math.round(cx - w / 2);
  const top = by - wh;
  const big = scale >= 8;
  const ov = big ? 3 : 1;
  // Walls: front face, and the side away from the sun in shade.
  g.rect(left, top, w, wh, wall);
  const side = Math.max(1, Math.round(w * 0.22));
  g.rect(left + w - side, top, side, wh, wallShade);
  // Hipped roof: lit front slope, shaded hip on the right, eave shadow.
  const rx0 = left - ov;
  const rx1 = left + w + ov;
  const inset = Math.round(rh * 0.95);
  g.poly([[rx0, top + 1], [rx0 + inset, top - rh], [rx1 - inset, top - rh], [rx1, top + 1]], roof);
  g.poly([[rx1 - inset - 1, top - rh], [rx1 - inset, top - rh], [rx1, top + 1], [rx1 - side - ov - 1, top + 1]], roofShade);
  if (big) {
    for (let y = top - rh + 3; y < top; y += 3) {
      const f = (y - (top - rh)) / (rh + 1);
      const a = Math.round(rx0 + inset * (1 - f));
      const b = Math.round(rx1 - side - ov - 1 - (inset - side - ov) * (1 - f));
      for (let x = a + 1; x < b; x += 1) if ((x + y) % 4 !== 0) g.px(x, y, roofShade);
    }
    g.rect(rx0 + inset, top - rh, rx1 - rx0 - 2 * inset, 1, roofShade);
  }
  g.rect(left, top + 1, w, 1, wallShade);
  g.rect(left - (big ? 1 : 0), top + 1, w + (big ? 2 : 0), 1, roofShade === "Q" ? "a" : roofShade);
  // Windows and a door.
  const r = rng(seed);
  const winW = big ? 4 : 1;
  const winH = big ? 6 : 1;
  const floors = Math.max(1, Math.round((wh - (big ? 4 : 1)) / (big ? 12 : 4)));
  const cols = Math.max(1, Math.floor((w - side - (big ? 6 : 2)) / (big ? 10 : 4)));
  const doorCol = door ? Math.floor(r() * cols) : -1;
  for (let f = 0; f < floors; f++) {
    for (let c = 0; c < cols; c++) {
      const wx = left + (big ? 5 : 2) + c * Math.floor((w - side - (big ? 6 : 2)) / cols);
      const wy = by - (big ? 10 : 3) - f * (big ? 12 : 4);
      const on = hash(seed, f, c) < lit || (lit > 0 && hash(seed, f, c, Math.floor((t + hash(seed, c) * 20) / 20)) < 0.05);
      if (f === 0 && c === doorCol && big) {
        g.rect(wx, by - 9, 5, 9, "d");
        g.rect(wx + 1, by - 8, 3, 8, "D");
        continue;
      }
      if (!big) {
        g.px(wx, wy, on ? "Y" : "a");
        continue;
      }
      g.rect(wx - 1, wy - 1, winW + 2, winH + 1, wallShade);
      g.rect(wx, wy, winW, winH, on ? "y" : "a");
      if (on) g.rect(wx, wy, winW, 1, "Y");
      else g.px(wx, wy, "h");
      g.rect(wx, wy + Math.floor(winH / 2), winW, 1, on ? "Y" : wallShade);
      g.rect(wx - 2, wy, 1, winH, "D");
      g.rect(wx + winW + 1, wy, 1, winH, "d");
    }
  }
  // Chimney with a wisp.
  if (smoke) {
    const chx = left + Math.round(w * 0.62);
    const cw = big ? 3 : 1;
    const ch = big ? 6 : 2;
    g.rect(chx, top - rh + (big ? 2 : 1) - ch + Math.round(rh * 0.4), cw, ch, roofShade);
    g.rect(chx - (big ? 1 : 0), top - rh + (big ? 2 : 1) - ch + Math.round(rh * 0.4), cw + (big ? 2 : 0), 1, wallShade);
    wisp(g, chx + cw / 2, top - rh - ch + Math.round(rh * 0.4), t, seed, smokeKey, big ? 1 : 0.45);
  }
  // Laundry line to a post on the sunny side.
  if (laundry && big) {
    const px = left - 16;
    const ly = by - 13;
    g.rect(px, ly - 1, 1, 14, "d");
    g.line(px, ly, left - 1, ly + 1, "m");
    const cloth = ["k", "W", "C", "P", "y", "p"];
    for (let k = 0; k < 3; k++) {
      const cx2 = px + 2 + k * 5;
      const flap = (cycle(t, 2, 6, k) === 0 ? 0 : 1) * (hash(seed, k) < 0.5 ? 1 : -1);
      const key = cloth[Math.floor(hash(seed, k, 7) * cloth.length)];
      g.rect(cx2, ly + 1, 3, 4, key);
      g.px(cx2 + (flap > 0 ? 3 : -1), ly + 4, key);
    }
  }
}

/**
 * A village of `count` small houses with hipped roofs (`roof`/`roofShade`)
 * and plain walls (`wall`/`wallShade`), clustered around (x, y): `spread`
 * px wide, back rows up to `depth` px higher. `ground(x)` (optional) returns
 * the ground y at x, so a village can sit on `hills` (`hillsTop`). Chimneys
 * smoke, `lit` 0-1 turns windows on (dusk), laundry flaps on some lines,
 * `tower` adds a plain bell tower, `trees` puts fruit trees between houses.
 * scale 11: houses about 34-50 px wide; scale 4: about 10-14 px.
 */
export function village(
  g,
  x,
  y,
  {
    count = 8, seed = 1, scale = 11, roof = "T", roofShade = "Q", wall = "W", wallShade = "w", t = 0, spread = null, depth = null,
    lit = 0, smoke = true, smokeKey = "w", laundry = 0.4, tower = false, trees = 0.5, ground = null,
  } = {},
) {
  const k = scale / 11;
  const big = scale >= 8;
  const r = rng(seed * 131 + count);
  const sp = spread ?? Math.round(count * 44 * k);
  const dp = depth ?? Math.round(18 * k);
  const items = [];
  for (let i = 0; i < count; i++) {
    const hx = Math.round(x - sp / 2 + ((i + 0.5) / count) * sp + (r() - 0.5) * 20 * k);
    const back = r();
    const gy = (ground ? ground(hx) : y) - Math.round(back * dp);
    const storeys = r() < 0.35 ? 2 : 1;
    const w = Math.max(8, Math.round((34 + r() * 16) * k));
    const wh = Math.max(4, Math.round((storeys === 2 ? 26 : 15) * k + r() * 2 * k));
    const rh = Math.max(3, Math.round((11 + r() * 4) * k));
    items.push({ kind: "house", x: hx, y: gy, w, wh, rh, seed: seed * 1000 + i, laundry: r() < laundry, smoke: smoke && r() < 0.6 });
    if (trees && r() < trees) items.push({ kind: "tree", x: hx + Math.round((r() < 0.5 ? -1 : 1) * (w / 2 + 6 * k)), y: gy - Math.round(2 * k), h: Math.round((20 + r() * 10) * k), seed: seed * 50 + i });
  }
  if (tower) {
    const tx = Math.round(x + (r() - 0.5) * sp * 0.4);
    items.push({ kind: "tower", x: tx, y: (ground ? ground(tx) : y) - dp, seed });
  }
  items.sort((a, b) => a.y - b.y);
  for (const it of items) {
    if (it.kind === "tree") tree(g, it.x, it.y, { kind: "round", h: Math.max(6, it.h), t, seed: it.seed, outline: false });
    else if (it.kind === "tower") {
      const tw = Math.max(4, Math.round(10 * k));
      const th = Math.max(16, Math.round(46 * k));
      const left = it.x - Math.floor(tw / 2);
      g.rect(left, it.y - th, tw, th, wall);
      g.rect(left + tw - Math.max(1, Math.round(tw * 0.3)), it.y - th, Math.max(1, Math.round(tw * 0.3)), th, wallShade);
      const ph = Math.round(tw * 1.2);
      g.poly([[left - 1, it.y - th + 1], [left + tw / 2, it.y - th - ph], [left + tw + 1, it.y - th + 1]], roof);
      g.poly([[left + tw / 2, it.y - th - ph], [left + tw + 1, it.y - th + 1], [left + tw / 2, it.y - th + 1]], roofShade);
      if (big) {
        g.rect(left + 3, it.y - th + 4, tw - 6, 6, "a");
        g.rect(left + 4, it.y - th + 4, tw - 8, 1, "K");
        g.rect(left + 3, it.y - th + 14, tw - 6, 1, wallShade);
      } else g.px(left + 1, it.y - th + 2, "a");
    } else {
      house(g, it.x, it.y, { ...it, roof, roofShade, wall, wallShade, scale, lit, t, smokeKey, door: big });
    }
  }
}

// ---------------------------------------------------------------------------
// Roads

/**
 * A road. Two forms:
 * - `road(g, [y0, y1], o)`: a side-on band from y0 to y1 across x0..x0+width:
 *   gravel shoulders (`shoulder`), asphalt (`surface`), edge lines and dashed
 *   lane lines (`line`) for `lanes` lanes. `travel` (px) scrolls the
 *   markings for a camera-locked follow.
 * - `road(g, [[x, y, w], ...], o)`: a perspective road climbing into the
 *   distance through centre points from near (bottom) to far (top), w the
 *   asphalt width there (L1's hill road: about 46 px near the camera at
 *   street scale). Dashes are foreshortened by depth and run toward the
 *   viewer as `travel` grows.
 */
export function road(g, path, { lanes = 2, line = "W", centre = null, surface = "c", shoulder = "a", t = 0, x0 = -40, width = g.width + 80, travel = 0, seed = 1, dash = 12 } = {}) {
  const mid = centre || line;
  if (typeof path[0] === "number") {
    const [y0, y1] = path.map(Math.round);
    const sh = Math.max(2, Math.round((y1 - y0) * 0.08));
    g.rect(x0, y0, width, y1 - y0, surface);
    g.rect(x0, y0, width, sh, shoulder);
    g.rect(x0, y1 - sh, width, sh, shoulder);
    // Gravel and asphalt grain: static specks in local space, scrolled by travel.
    const off = Math.round(travel);
    for (let y = y0; y < y1; y++) {
      for (let x = x0; x < x0 + width; x += 3) {
        const wx = x + off;
        if (hash(seed, wx, y) < 0.06) g.px(x, y, y < y0 + sh || y >= y1 - sh ? surface : shoulder);
      }
    }
    g.rect(x0, y0 + sh, width, 1, line);
    g.rect(x0, y1 - sh - 1, width, 1, line);
    const laneH = (y1 - y0 - 2 * sh) / lanes;
    for (let i = 1; i < lanes; i++) {
      const ly = Math.round(y0 + sh + laneH * i);
      for (let x = x0 - wrap(off, dash * 2) - dash * 2; x < x0 + width; x += dash * 2) g.rect(x, ly, dash, 1, i === lanes / 2 ? mid : line);
    }
    return;
  }
  // Perspective ribbon.
  const pts = path.map(([x, y, w]) => [x, y, w]);
  const yNear = Math.round(Math.max(...pts.map((p) => p[1])));
  const yFar = Math.round(Math.min(...pts.map((p) => p[1])));
  const W0 = pts[0][2];
  const at = (y) => {
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i];
      const b = pts[i + 1];
      if ((y <= a[1] && y >= b[1]) || (y >= a[1] && y <= b[1])) {
        const u = a[1] === b[1] ? 0 : (y - a[1]) / (b[1] - a[1]);
        const s = u * u * (3 - 2 * u);
        return [a[0] + (b[0] - a[0]) * s, a[2] + (b[2] - a[2]) * u];
      }
    }
    return null;
  };
  let s = 0;
  const period = dash * 2;
  for (let y = yNear; y >= yFar; y--) {
    const v = at(y + 0.5);
    if (!v) continue;
    const [cx, w] = v;
    s += W0 / Math.max(0.5, w);
    const half = w / 2;
    const shw = Math.max(1, w * 0.1);
    g.rect(Math.round(cx - half - shw), y, Math.round(w + 2 * shw), 1, shoulder);
    g.rect(Math.round(cx - half), y, Math.round(w), 1, surface);
    if (w >= 6) {
      const lw = Math.max(1, Math.round(w * 0.025));
      g.rect(Math.round(cx - half + w * 0.05), y, lw, 1, line);
      g.rect(Math.round(cx + half - w * 0.05) - lw + 1, y, lw, 1, line);
    }
    const on = wrap(s - travel * 0.5, period) < dash;
    if (on && w >= 3) {
      for (let i = 1; i < lanes; i++) {
        const lx = cx - half + (w * i) / lanes;
        g.rect(Math.round(lx - Math.max(0, w * 0.012)), y, Math.max(1, Math.round(w * 0.025)), 1, i === lanes / 2 ? mid : line);
      }
    }
  }
}

// ---------------------------------------------------------------------------
// Generic traffic (side view). Profiles in metres: x from the rear (0) to the
// front, y up from the ground. Rasterised once per (kind, scale, keys).

const PROFILES = {
  sedan: {
    L: 5.4,
    body: [[0, 0.32], [0, 0.86], [0.12, 0.98], [1.25, 1.02], [1.6, 1.04], [1.95, 1.4], [3.3, 1.42], [3.95, 1.03], [5.2, 0.95], [5.4, 0.78], [5.4, 0.32]],
    glass: [[1.82, 1.06], [2.05, 1.34], [3.24, 1.36], [3.78, 1.06]],
    pillar: 2.75,
    wheels: [1.05, 4.3],
    wr: 0.34,
    bumper: true,
  },
  wagon: {
    L: 5.3,
    body: [[0, 0.32], [0, 0.98], [0.1, 1.38], [3.3, 1.42], [3.95, 1.03], [5.15, 0.95], [5.3, 0.78], [5.3, 0.32]],
    glass: [[0.25, 1.06], [0.35, 1.32], [3.24, 1.36], [3.78, 1.06]],
    pillar: [1.3, 2.4],
    wheels: [1.0, 4.25],
    wr: 0.34,
    wood: true,
    bumper: true,
  },
  hatch: {
    L: 3.5,
    body: [[0, 0.3], [0, 1.02], [0.1, 1.32], [0.3, 1.38], [2.15, 1.38], [2.75, 0.94], [3.4, 0.86], [3.5, 0.68], [3.5, 0.3]],
    glass: [[0.2, 1.04], [0.38, 1.3], [2.1, 1.3], [2.6, 0.98]],
    pillar: 1.35,
    wheels: [0.6, 2.85],
    wr: 0.28,
  },
  van: {
    L: 4.8,
    body: [[0, 0.32], [0, 1.85], [0.15, 1.95], [3.6, 1.95], [4.4, 1.15], [4.8, 1.0], [4.8, 0.32]],
    glass: [[3.0, 1.2], [3.0, 1.82], [3.55, 1.82], [4.2, 1.2]],
    pillar: null,
    wheels: [0.95, 3.85],
    wr: 0.34,
    stripe: true,
  },
  truck: {
    L: 8.0,
    body: [[0, 0.55], [0, 3.3], [5.8, 3.3], [5.8, 2.45], [6.9, 2.5], [7.55, 1.6], [8.0, 1.4], [8.0, 0.45], [5.8, 0.45], [5.8, 0.55]],
    glass: [[6.15, 1.65], [6.15, 2.3], [6.85, 2.32], [7.4, 1.65]],
    box: [[0.05, 0.6], [0.05, 3.25], [5.75, 3.25], [5.75, 0.6]],
    pillar: null,
    wheels: [1.2, 4.4, 7.0],
    wr: 0.45,
  },
};

/** Shade, light keys for a body key, so any non-hero body gets a ramp. */
const RAMP = vehicles.BODY_RAMPS;

const CARS = cache(128);

function carRows(kind, scale, body, facing) {
  return CARS(`${kind}|${scale}|${body}|${facing}`, () => {
    const P = PROFILES[kind] || PROFILES.sedan;
    const [shadeK, lightK] = RAMP[body] || ["a", "w"];
    const Wd = Math.ceil(P.L * scale) + 2;
    const Ht = Math.ceil(Math.max(...P.body.map((p) => p[1])) * scale) + 2;
    const G = blank(Wd, Ht);
    const X = (m) => 1 + (facing > 0 ? m : P.L - m) * scale;
    const Y = (m) => Ht - m * scale;
    const poly = (pts) => pts.map(([a, b]) => [X(a), Y(b)]);
    const inPoly = (pts) => (x, y) => {
      const px = x + 0.5;
      const py = y + 0.5;
      let hit = false;
      for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
        const [xi, yi] = pts[i];
        const [xj, yj] = pts[j];
        if (yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) hit = !hit;
      }
      return hit;
    };
    const inBody = inPoly(poly(P.body));
    const inGlass = inPoly(poly(P.glass));
    const inBox = P.box ? inPoly(poly(P.box)) : () => false;
    const belt = Y(0.62);
    for (let y = 0; y < Ht; y++) {
      for (let x = 0; x < Wd; x++) {
        if (inBody(x, y)) {
          let k = body;
          if (!inBody(x, y - 1)) k = lightK;
          else if (y >= belt) k = shadeK;
          if (inGlass(x, y)) k = (x + y) % 7 === 0 && scale > 6 ? "h" : "n";
          if (inBox(x, y)) k = !inBox(x, y - 1) ? "W" : y >= belt + 2 ? "w" : "W";
          if (P.wood && y > Y(0.95) && y < Y(0.55) && !inGlass(x, y)) k = "D";
          if (P.stripe && Math.abs(y - Y(0.95)) < scale * 0.08) k = lightK;
          G[y][x] = k;
        } else if (inBody(x - 1, y) || inBody(x + 1, y) || inBody(x, y - 1) || inBody(x, y + 1)) G[y][x] = "K";
      }
    }
    // Pillars, sill line, lamps, chrome bumpers.
    const pillars = P.pillar == null ? [] : Array.isArray(P.pillar) ? P.pillar : [P.pillar];
    for (const pm of pillars) {
      const px = Math.round(X(pm));
      for (let y = 0; y < Ht; y++) if (inGlass(px, y)) G[y][px] = body;
    }
    if (scale > 6) {
      const front = facing > 0 ? Wd - 2 : 1;
      const rear = facing > 0 ? 1 : Wd - 2;
      const ly = Math.round(Y(0.8));
      if (G[ly] && G[ly][front] !== ".") G[ly][front] = "l";
      if (G[ly] && G[ly][rear] !== ".") G[ly][rear] = "R";
      if (P.bumper) {
        const by = Math.round(Y(0.42));
        for (let x = 0; x < Wd; x++) if (G[by][x] !== "." && G[by][x] !== "K") G[by][x] = "w";
      }
    }
    return { rows: join(G), w: Wd, h: Ht, wheels: P.wheels.map((m) => X(m)), wr: P.wr * scale };
  });
}

/**
 * Generic side-view traffic (no badges): kind "sedan" | "wagon" | "hatch" |
 * "van" | "truck", any non-hero body key (its shade and light come from a
 * built-in ramp). (x, y) is the ground contact, bottom-centre; wheels turn by
 * `travel`; `lights` adds lamps and a beam. 11 px/m: sedan 59x16, hatch
 * 38x15, truck 88x36. Used by `highway` and `suburb`; a film passes the
 * hero car through their `vehicle` callbacks instead.
 */
function trafficCar(g, x, y, { kind = "sedan", body = "C", facing = 1, scale = 11, travel = 0, lights = false, bob = 0 } = {}) {
  // Sedans and hatchbacks come from vehicles.js, so traffic matches every
  // other car in the film (a traffic hatchback is the lower "rival" model, in
  // a non-hero body, so it never reads as the hero). Wagons, vans and box
  // trucks are drawn here from their metre profiles.
  if (kind === "sedan" || kind === "hatch") {
    const [shade, light] = RAMP[body] || ["a", "w"];
    const o = { scale, facing, travel, body, shade, light, lights, beam: lights, bob: bob ? 1 : 0, shadow: false };
    if (kind === "sedan") vehicles.sedan(g, x, y, o);
    else vehicles.hatchback(g, x, y, { ...o, model: "rival" });
    return;
  }
  const S = carRows(kind, scale, body, facing);
  const left = Math.round(x - S.w / 2);
  const top = Math.round(y - S.h - S.wr * 0.35) + bob;
  if (lights) {
    const fx = facing > 0 ? left + S.w : left - 1;
    const ly = top + S.h - Math.round(0.8 * scale);
    for (let i = 0; i < Math.round(scale * 2.4); i++) {
      const spread = Math.floor(i / 4);
      g.dither(fx + facing * i, ly - Math.floor(spread / 2), 1, 1 + spread, "l", ".");
    }
  }
  blit(g, S.rows, left, top);
  const spokes = [[0, -1], [1, 0], [0, 1], [-1, 0]];
  const sp = spokes[wrap(Math.floor((travel * facing) / Math.max(1, scale * 0.14)), 4)];
  for (const wx of S.wheels) {
    const cx = left + wx;
    const cy = Math.round(y - S.wr);
    const r = Math.max(1, S.wr);
    g.ellipse(cx, cy, r + 0.6, r + 0.6, "K");
    if (r >= 2) {
      g.ellipse(cx, cy, r * 0.62, r * 0.62, kind === "sedan" || kind === "wagon" ? "W" : "m");
      g.ellipse(cx, cy, r * 0.36, r * 0.36, "m");
      g.px(Math.round(cx - 0.5 + sp[0] * r * 0.55), Math.round(cy - 0.5 + sp[1] * r * 0.55), "a");
    }
  }
  if (lights) {
    const ly = top + S.h - Math.round(0.8 * scale);
    g.px(facing > 0 ? left + S.w - 2 : left + 1, ly, "Y");
    g.px(facing > 0 ? left + 1 : left + S.w - 2, ly, "R");
  }
}

// ---------------------------------------------------------------------------
// Highway

// Traffic bodies: scenery keys plus C (Data 2, "other cars" in a film's
// comparisons). Never the hero keys H E e, and never G (fix: money, passes).
const BODIES = ["C", "b", "D", "P", "w", "p", "q", "y", "S", "k"];

/**
 * A highway seen side-on from the verge, top edge at y0 (back to front): a
 * far grass verge, a far shoulder with its edge line, the far lanes (flowing
 * left), a grass median with a low barrier, the near lanes (flowing right),
 * a near shoulder and a near verge. Lanes are foreshortened (a lane is
 * `pitch` px deep, about 1.55 m of screen per lane at the street scale), so
 * cars in the lane behind peek over the ones in front and the road never
 * reads as an empty grey slab. Dashed lane lines, solid edge lines, tyre
 * tracks and grain scroll with `travel` (a camera-locked follow).
 *
 * Traffic: streams `[{ lane, speed (px/s, sign = direction), count, kinds,
 * bodies, seed, draw }]`; by default every lane carries `density` (4) or
 * one more seeded cars of mixed kinds (sedan, wagon, hatch, van, truck) and
 * body colours, spaced so cars in a lane never overlap, at per-lane speeds.
 * Cars wrap across x0..x0+width; wheels turn by distance. `vehicle(g, x, y,
 * car)` may draw a car itself (return true), e.g. the hero; car is { kind,
 * body, facing, travel, lane, index, scale, lights, t }. `skip: [{ lane, x0,
 * x1 }]` keeps traffic out of a stretch, and `insert: [{ lane, draw(g, gy) }]`
 * draws your own car (the hero) in a lane, in depth order with the traffic.
 *
 * median: true (grass and barrier) | "barrier" (a concrete barrier only) |
 * false. verge: [far, near] grass px (default [6, 8]). Returns { yEnd,
 * groundY(lane), laneTop(lane) } so a scene can drop its own car in a lane.
 * scale 11: 4 lanes about 120 px deep with the median; scale 4: a far band
 * about 50 px deep.
 */
export function highway(
  g,
  y0,
  {
    lanes = 4, scale = 11, t = 0, seed = 1, x0 = -60, width = g.width + 120, traffic = null, median = true, travel = 0, lights = false,
    vehicle = null, surface = "c", line = "W", shoulder = "m", pitch = null, verge = [6, 8], density = 4, skip = null, insert = null, grass = ["f", "J", "F"],
  } = {},
) {
  const laneH = pitch || Math.max(5, Math.round(1.55 * scale));
  const sh = Math.max(2, Math.round(0.4 * scale));
  const [vf, vn] = Array.isArray(verge) ? verge : [verge, verge];
  const med = median === "barrier" ? Math.max(3, Math.round(0.45 * scale)) : median ? Math.max(4, Math.round(1.0 * scale)) : 0;
  const half = Math.ceil(lanes / 2);
  const roadTop = y0 + vf + sh;
  const laneTop = (i) => Math.round(roadTop + i * laneH + (i >= half ? med : 0));
  const roadEnd = laneTop(lanes - 1) + laneH;
  const yEnd = roadEnd + sh + vn;
  const off = Math.round(travel);
  const [gf, gl, gd] = grass;
  const grassBand = (yy, h, flip) => {
    if (h <= 0) return;
    g.rect(x0, yy, width, h, gf);
    // tufts along the edge away from the road, and darker blades at its foot
    for (let x = x0; x < x0 + width; x++) {
      const u = hash(seed, x + off, yy, 5);
      if (flip) {
        if (u < 0.35) g.px(x, yy + h - 1, gd);
        if (u > 0.82 && h > 2) g.px(x, yy + h - 2, gd);
        if (hash(seed, x + off, yy, 6) < 0.25) g.px(x, yy, gl);
      } else {
        if (u < 0.3) g.px(x, yy, gl);
        if (u > 0.85 && h > 2) g.px(x, yy + 1, gl);
        if (hash(seed, x + off, yy, 6) < 0.4) g.px(x, yy + h - 1, gd);
      }
    }
  };
  // Far verge, far shoulder.
  grassBand(y0, vf, false);
  g.rect(x0, y0 + vf, width, sh, shoulder);
  g.rect(x0, y0 + vf, width, 1, "w");
  g.rect(x0, roadTop - 1, width, 1, line);
  // Asphalt, tyre tracks, grain.
  g.rect(x0, roadTop, width, roadEnd - roadTop, surface);
  for (let i = 0; i < lanes; i++) {
    const lt = laneTop(i);
    for (const f of [0.45, 0.8]) {
      const ty = lt + Math.round(laneH * f);
      for (let x = x0; x < x0 + width; x++) if (hash(seed, x + off, ty) < 0.45) g.px(x, ty, "a");
    }
    for (let y = lt + 1; y < lt + laneH; y += 2) for (let x = x0 + ((y >> 1) % 3); x < x0 + width; x += 5) if (hash(seed, x + off, y, 3) < 0.1) g.px(x, y, "a");
  }
  // Median: grass with a low barrier, edge lines on both sides.
  if (med) {
    const my = laneTop(half) - med;
    if (median !== "barrier") {
      g.rect(x0, my, width, med, gf);
      for (let x = x0; x < x0 + width; x++) {
        if (hash(seed, x + off, my, 7) < 0.3) g.px(x, my + 1, gl);
        if (hash(seed, x + off, my, 8) < 0.45) g.px(x, my + med - 2, gd);
      }
      g.rect(x0, my, width, 1, line);
      g.rect(x0, my + med - 1, width, 1, line);
      // the barrier: a 3 px W-beam on short posts, along the middle of the grass
      const by = my + Math.floor(med / 2) - 1;
      const bh = Math.max(2, Math.round(scale * 0.25));
      g.rect(x0, by, width, bh, "w");
      g.rect(x0, by, width, 1, "W");
      g.rect(x0, by + bh - 1, width, 1, "m");
      const sp = Math.round(2 * scale);
      for (let x = x0 - wrap(off, sp); x < x0 + width; x += sp) g.rect(x, by + bh, 1, Math.max(1, med - 2 - (by + bh - my)), "a");
    } else {
      g.rect(x0, my, width, med, "m");
      g.rect(x0, my, width, 1, "W");
      g.rect(x0, my + 1, width, 1, "w");
      g.rect(x0, my + med - 1, width, 1, "a");
      for (let x = x0 - wrap(off, 3 * scale); x < x0 + width; x += Math.round(3 * scale)) g.rect(x, my + 1, 1, med - 2, "c");
    }
  }
  // Lane lines: dashes between lanes of one direction (3 m on, 6 m off).
  const dash = Math.max(3, Math.round(3 * scale));
  for (let i = 1; i < lanes; i++) {
    if (med && i === half) continue;
    const ly = laneTop(i);
    for (let x = x0 - wrap(off, dash * 3) - dash * 3; x < x0 + width; x += dash * 3) g.rect(x, ly, dash, 1, line);
  }
  // Near shoulder and verge.
  g.rect(x0, roadEnd, width, 1, line);
  g.rect(x0, roadEnd + 1, width, sh - 1, shoulder);
  g.rect(x0, roadEnd + sh - 1, width, 1, "a");
  grassBand(roadEnd + sh, vn, true);

  // Traffic, back lanes first, so near cars overlap the lane behind.
  const KINDS = ["sedan", "sedan", "wagon", "hatch", "hatch", "van", "sedan", "truck"];
  const streams = traffic || Array.from({ length: lanes }, (_, i) => ({
    lane: i,
    speed: (i < half ? -1 : 1) * (60 + hash(seed, i) * 70 + (i === half - 1 || i === half ? 0 : 25)),
    count: density + (hash(seed, i, 2) < 0.5 ? 1 : 0),
  }));
  const margin = Math.round(10 * scale);
  const span = width + margin * 2;
  const gap = Math.round(1.2 * scale);
  const groundY = (lane) => laneTop(lane) + laneH - Math.max(1, Math.round(laneH * 0.12));
  for (let lane = 0; lane < lanes; lane++) {
    streams.forEach((st, si) => {
      if (st.lane !== lane) return;
      const kinds = st.kinds || (st.kind ? [st.kind] : KINDS);
      const n = st.count || 2;
      const slot = span / n;
      for (let j = 0; j < n; j++) {
        const sd = (st.seed ?? seed) * 7 + si * 31 + j;
        const kind = kinds[Math.floor(hash(sd, 2) * kinds.length)];
        const Lpx = (PROFILES[kind] || PROFILES.sedan).L * scale;
        // anywhere in its slot that leaves a gap to the next slot
        const start = j * slot + hash(sd, 1) * Math.max(0, slot - Lpx - gap);
        const dist = start + st.speed * t;
        const x = x0 - margin + wrap(dist - off, span) + Lpx / 2;
        if (skip && skip.some((k) => k.lane === lane && x + Lpx / 2 > k.x0 && x - Lpx / 2 < k.x1)) continue;
        const body = st.bodies ? st.bodies[j % st.bodies.length] : BODIES[Math.floor(hash(sd, 3) * BODIES.length)];
        const facing = st.speed < 0 ? -1 : 1;
        const gy = groundY(lane);
        const car = { kind, body, facing, travel: Math.abs(dist), lane, index: j, scale, lights, t };
        if (st.draw && st.draw(g, x, gy, car)) continue;
        if (vehicle && vehicle(g, x, gy, car)) continue;
        const bob = scale > 6 && cycle(t, 4, 10, j) === 0 && hash(sd, step(t, 2)) < 0.3 ? -1 : 0;
        g.dither(Math.round(x - Lpx * 0.45), gy, Math.round(Lpx * 0.9), Math.max(1, Math.round(scale * 0.12)), "a", ".");
        trafficCar(g, x, gy, { kind, body, facing, scale, travel: Math.abs(dist), lights, bob });
      }
    });
    for (const ins of insert || []) if (ins.lane === lane) ins.draw(g, groundY(lane));
  }
  return { yEnd, groundY, laneTop };
}

// ---------------------------------------------------------------------------
// Fences and verges

/**
 * A fence along ground line y across x0..x0+width. kind: "rail" (wooden
 * post and two rails), "wire" (posts with two sagging wires), "picket"
 * (white pickets), "guard" (a highway W-beam guardrail on posts, with
 * reflectors). `travel` scrolls it. Street scale: posts 1.1 m.
 */
export function fence(g, y, { kind = "rail", x0 = -20, width = g.width + 40, travel = 0, scale = 11, key = null, shade = null } = {}) {
  y = Math.round(y);
  const off = Math.round(travel);
  const k = scale / 11;
  if (kind === "guard") {
    const sp = Math.round(20 * k);
    const h = Math.round(8 * k);
    for (let x = x0 - wrap(off, sp) - sp; x < x0 + width; x += sp) {
      g.rect(x, y - h, Math.max(2, Math.round(2 * k)), h, shade || "a");
      g.px(x, y - h, "m");
    }
    const by = y - h - Math.round(1 * k);
    const bh = Math.max(3, Math.round(4 * k));
    g.rect(x0, by, width, bh, key || "w");
    g.rect(x0, by, width, 1, "W");
    g.rect(x0, by + bh - 1, width, 1, "m");
    g.rect(x0, by + Math.floor(bh / 2), width, 1, "m");
    for (let x = x0 - wrap(off, sp) - sp; x < x0 + width; x += sp) g.px(x + 1, by + 1, "Y");
    return;
  }
  if (kind === "picket") {
    const h = Math.round(10 * k);
    for (let x = x0 - wrap(off, 4) - 4; x < x0 + width; x += 4) {
      g.rect(x, y - h, 3, h, key || "W");
      g.rect(x + 2, y - h + 1, 1, h - 1, shade || "w");
      g.px(x, y - h, ".");
      g.px(x + 1, y - h - 1, key || "W");
    }
    g.rect(x0, y - h + 2, width, 1, shade || "w");
    g.rect(x0, y - 3, width, 1, shade || "w");
    return;
  }
  const sp = Math.round(24 * k);
  const h = Math.round(12 * k);
  const pk = key || (kind === "wire" ? "d" : "D");
  const ps = shade || "d";
  for (let x = x0 - wrap(off, sp) - sp; x < x0 + width + sp; x += sp) {
    g.rect(x, y - h, 2, h, pk);
    g.rect(x + 1, y - h, 1, h, ps);
    g.px(x, y - h, kind === "wire" ? ps : "y");
    if (kind === "wire") {
      for (const f of [0.3, 0.65]) {
        for (let i = 2; i < sp; i++) {
          const sag = Math.round(Math.sin((i / sp) * Math.PI) * 1.4);
          g.px(x + i, Math.round(y - h + h * f) + sag, "m");
        }
      }
    }
  }
  if (kind === "rail") {
    for (const f of [0.15, 0.55]) {
      const ry = Math.round(y - h + h * f);
      g.rect(x0, ry, width, 2, pk);
      g.rect(x0, ry + 1, width, 1, ps);
    }
  }
}

/**
 * Foreground grass verge on ground line y: a dark band below and blades
 * rising up to `height` px above, swaying in a seeded wave on a 10 fps step;
 * a gust (`wind` 0-2) rolls through as a travelling wave. Back blades in
 * `mid`, front blades in `key` with `tip` highlights; `flowers` 0-1 dots a
 * few blade tips (Y, W, k, P). `travel` scrolls it.
 */
export function verge(g, y, { t = 0, seed = 1, x0 = -20, width = g.width + 40, key = "F", tip = "J", mid = "f", height = 12, density = 1, wind = 1, travel = 0, flowers = 0, bottom = g.height } = {}) {
  y = Math.round(y);
  const off = Math.round(travel);
  g.rect(x0, y, width, bottom - y, key);
  const ts = step(t, 10) / 10;
  const stepPx = Math.max(1, Math.round(2 / density));
  for (const back of [true, false]) {
    for (let x = x0 - (wrap(off, stepPx)); x < x0 + width; x += stepPx) {
      const wx = x + off + (back ? 1 : 0);
      const hh = height * (back ? 0.55 : 0.5 + 0.5 * hash(seed, wx)) * (0.5 + 0.5 * hash(seed, wx, 7));
      if (hh < 2) continue;
      const gust = Math.max(0, noise1(seed + 3, wx / 50 - ts * 0.9));
      const lean = wind * (0.25 + 0.9 * gust + 0.2 * noise1(seed, wx / 9 + ts * 1.7));
      const dx = Math.round(lean * hh * 0.35 * (hash(seed, wx, 3) < 0.15 ? -1 : 1));
      const bx = x + (back ? 1 : 0);
      const tx = bx + dx;
      const ty = y - Math.round(hh);
      g.line(bx, y, Math.round(bx + dx * 0.5), Math.round(y - hh * 0.55), back ? mid : key);
      g.line(Math.round(bx + dx * 0.5), Math.round(y - hh * 0.55), tx, ty, back ? mid : key);
      if (!back && hash(seed, wx, 5) < 0.45) g.px(tx, ty, tip);
      if (!back && flowers && hash(seed, wx, 11) < flowers * 0.2) {
        const fk = ["l", "W", "k", "P"][Math.floor(hash(seed, wx, 13) * 4)];
        g.px(tx, ty - 1, fk);
        g.px(tx - 1, ty, fk);
        g.px(tx + 1, ty, fk);
        g.px(tx, ty, "l");
      }
    }
  }
}

// ---------------------------------------------------------------------------
// Suburb

const WALL_SHADE = { W: "w", b: "y", p: "q", k: "P", y: "D", h: "p", C: "i", w: "m", v: "u", 5: "9", 6: "y", 7: "P", 0: "y" };
const ROOF_TONES = { a: ["K", "c"], c: ["a", "m"], d: ["K", "D"], Q: ["d", "T"], q: ["u", "p"], T: ["Q", "k"] };

/** Kid on a bike, about 14x15 px at street scale, pedalling by travel. */
function kidOnBike(g, x, y, { facing = 1, travel = 0, shirt = "k", skin = "2", bike = "S" } = {}) {
  const ph = wrap(Math.floor(travel / 3), 4);
  const f = facing;
  const X = (dx) => Math.round(x + dx * f);
  const spoke = [[0, -1], [1, 0], [0, 1], [-1, 0]][ph];
  for (const dx of [-5, 5]) {
    g.ring(X(dx), y - 3, 2.5, 2.5, 1.2, "K");
    g.px(X(dx) + spoke[0], y - 3 + spoke[1], "m");
  }
  // Frame: rear hub to crank to fork, seat post, handlebar.
  g.line(X(-5), y - 3, X(-1), y - 3, bike);
  g.line(X(-1), y - 3, X(3), y - 7, bike);
  g.line(X(-2), y - 7, X(-1), y - 3, bike);
  g.line(X(-2), y - 7, X(3), y - 7, bike);
  g.line(X(3), y - 7, X(5), y - 3, "K");
  g.px(X(3), y - 8, "K");
  g.px(X(2), y - 8, "K");
  // Legs: the near foot circles the crank.
  const foot = [[0, -2], [1, -1], [0, 0], [-1, -1]][ph];
  g.line(X(-2), y - 8, X(-1 + foot[0]), y - 3 + foot[1], "q");
  g.line(X(-2), y - 8, X(-1 - foot[0]), y - 3 - foot[1] - 2, "u");
  // Torso leaning to the bars, arm, head with hair.
  g.rect(Math.min(X(-3), X(-1)), y - 12, 3, 4, shirt);
  g.line(X(0), y - 11, X(2), y - 8, skin);
  g.rect(Math.min(X(-3), X(-1)), y - 15, 3, 3, skin);
  g.rect(Math.min(X(-3), X(-1)), y - 16, 3, 1, "d");
  g.px(X(-3), y - 15, "d");
}

/**
 * A row of 1980s ranch houses along a street, curb line at y, from x: low
 * gable roofs (shingle tones from `roofs`), pastel siding (`walls`), an
 * attached garage with a driveway (`driveway`), striped mown lawns (`lawn`,
 * `lawnLight`), hedges, a back-yard tree, a mailbox, a sidewalk. Life:
 * oscillating sprinklers (`sprinklers` share of lawns), plain flags on porch
 * posts (`flags`), a kid on a bike riding the sidewalk (`kid`). `cars(i)`
 * returns null, a body key (a generic car on the driveway) or a draw
 * function (g, x, groundY) for lot i. Street scale: houses about 90x40,
 * lots `spacing` px apart (default 116).
 */
export function suburb(
  g,
  x,
  y,
  {
    houses = 5, seed = 1, scale = 11, lawn = "f", lawnLight = "J", driveway = "w", t = 0, cars = () => null, spacing = 116, sprinklers = 0.5,
    flags = 0.4, kid = true, trees = 0.8, walls = ["W", "b", "p", "k", "y", "h"], roofs = ["a", "c", "d", "Q", "q"],
  } = {},
) {
  y = Math.round(y);
  const lawnD = 22;
  const baseY = y - 7 - lawnD;
  const right = x + houses * spacing;
  // Back-yard trees first.
  for (let i = 0; i < houses; i++) {
    if (hash(seed, i, 40) < trees) tree(g, x + i * spacing + 20 + Math.round(hash(seed, i, 41) * 70), baseY - 16, { kind: "round", h: 30 + Math.round(hash(seed, i, 42) * 10), t, seed: seed * 10 + i, outline: true });
  }
  // Lawns with mowing stripes.
  for (let yy = baseY; yy < y - 7; yy++) {
    for (let xx = x; xx < right; xx++) g.px(xx, yy, Math.floor((xx + (yy - baseY)) / 6) % 2 ? lawn : lawnLight);
  }
  g.rect(x, baseY, right - x, 1, "F");
  // Sidewalk and curb.
  g.rect(x, y - 7, right - x, 5, driveway);
  g.rect(x, y - 7, right - x, 1, "W");
  for (let xx = x; xx < right; xx += 12) g.rect(xx, y - 6, 1, 4, "m");
  g.rect(x, y - 2, right - x, 2, "m");
  g.rect(x, y - 1, right - x, 1, "a");
  for (let i = 0; i < houses; i++) {
    const lx = x + i * spacing;
    const r = rng(seed * 97 + i);
    const wall = walls[Math.floor(hash(seed, i, 101) * walls.length)];
    const wsh = WALL_SHADE[wall] || "w";
    const roof = roofs[Math.floor(hash(seed, i, 102) * roofs.length)];
    const [rsh, rlit] = ROOF_TONES[roof] || ["a", "w"];
    const garageLeft = r() < 0.5;
    const hw = 64 + Math.floor(r() * 10);
    const gw = 26;
    const hx = lx + 8 + Math.floor(r() * 8);
    const bodyX = garageLeft ? hx + gw : hx;
    const garX = garageLeft ? hx : hx + hw;
    const wallH = 27;
    const top = baseY - wallH;
    // Driveway: garage door down to the curb.
    g.rect(garX + 2, baseY, gw - 4, lawnD, driveway);
    g.rect(garX + 2, baseY, 1, lawnD, "m");
    g.rect(garX + 2, baseY + 10, gw - 4, 1, "m");
    // Garage block.
    g.rect(garX, top + 4, gw, wallH - 4, wall);
    g.rect(garX + 3, top + 8, gw - 6, wallH - 8, "W");
    for (let yy = top + 10; yy < baseY; yy += 3) g.rect(garX + 3, yy, gw - 6, 1, "w");
    g.rect(garX + 3, top + 8, gw - 6, 1, wsh);
    // House body with siding lines.
    g.rect(bodyX, top, hw, wallH, wall);
    for (let yy = top + 3; yy < baseY - 1; yy += 3) for (let xx = bodyX; xx < bodyX + hw; xx += 2) g.px(xx, yy, wsh);
    g.rect(bodyX, baseY - 2, hw, 2, "c");
    // Roofs: house and garage, eave overhang, shingle rows, eave shadow.
    const roofTop = top - 10;
    g.poly([[bodyX - 4, top + 1], [bodyX + 10, roofTop], [bodyX + hw - 10, roofTop], [bodyX + hw + 4, top + 1]], roof);
    for (let yy = roofTop + 2; yy < top; yy += 2) {
      const f = (yy + 0.5 - roofTop) / (top + 1 - roofTop);
      const a = Math.round(bodyX + 10 - 14 * f) + 2;
      const b = Math.round(bodyX + hw - 10 + 14 * f) - 2;
      for (let xx = a; xx < b; xx++) if ((xx + (yy >> 1) * 3) % 7 !== 0) g.px(xx, yy, rsh);
    }
    g.rect(bodyX + 10, roofTop, hw - 20, 1, rlit);
    g.line(bodyX - 4, top, bodyX + 10, roofTop, rlit);
    g.rect(bodyX - 4, top + 1, hw + 8, 1, rsh);
    g.rect(bodyX, top + 2, hw, 1, wsh);
    g.poly([[garX - 2, top + 5], [garX + 6, top], [garX + gw - 6, top], [garX + gw + 2, top + 5]], roof);
    g.rect(garX - 2, top + 5, gw + 4, 1, rsh);
    // Chimney.
    if (r() < 0.6) {
      const cx = bodyX + Math.round(hw * (0.25 + r() * 0.5));
      g.rect(cx, roofTop - 5, 5, 7, "T");
      g.rect(cx + 3, roofTop - 5, 2, 7, "Q");
      g.rect(cx - 1, roofTop - 6, 7, 1, "Q");
    }
    // Picture window, a small window, the door with a porch light.
    const pw = 16;
    const wx = bodyX + (garageLeft ? hw - pw - 8 : 8);
    g.rect(wx - 1, top + 6, pw + 2, 10, "K");
    g.rect(wx, top + 7, pw, 8, "v");
    g.rect(wx, top + 11, pw, 4, "u");
    g.line(wx + 2, top + 13, wx + 6, top + 8, "h");
    g.rect(wx + Math.floor(pw / 3), top + 7, 1, 8, "W");
    g.rect(wx + Math.floor((2 * pw) / 3), top + 7, 1, 8, "W");
    const sh = ["d", "q", "a", "T"][Math.floor(r() * 4)];
    g.rect(wx - 4, top + 6, 3, 10, sh);
    g.rect(wx + pw + 1, top + 6, 3, 10, sh);
    const dx = bodyX + Math.round(hw / 2) - 3;
    g.rect(dx - 1, top + 5, 8, wallH - 5, "K");
    g.rect(dx, top + 6, 6, wallH - 6, ["T", "D", "C", "q"][Math.floor(r() * 4)]);
    g.px(dx + 4, top + 13, "Y");
    g.rect(dx - 3, top + 4, 12, 2, rsh);
    const sx = bodyX + (garageLeft ? 6 : hw - 16);
    g.rect(sx - 1, top + 6, 10, 8, "K");
    g.rect(sx, top + 7, 8, 6, "v");
    g.rect(sx, top + 10, 8, 3, "u");
    g.rect(sx + 4, top + 7, 1, 6, "W");
    // Hedges along the front.
    for (let hxx = bodyX + 2; hxx < bodyX + hw - 4; hxx += 7) {
      if (hxx > dx - 6 && hxx < dx + 8) continue;
      g.ellipse(hxx + 3, baseY, 4, 3, "F");
      g.ellipse(hxx + 2, baseY - 1, 3, 2, "f");
      g.px(hxx + 1, baseY - 2, "J");
    }
    // Walk from the door to the sidewalk.
    g.rect(dx, baseY, 6, lawnD, "w");
    // Porch flag.
    if (r() < flags) {
      const fx = dx + 9;
      const fy = top + 2;
      g.line(fx, fy + 9, fx + 5, fy - 1, "K");
      // Scenery keys only: C, G and Y carry data, fix and accent roles.
      const fk = ["S", "k", "P", "T", "b"][Math.floor(r() * 5)];
      const fs = RAMP[fk]?.[0] || fk;
      const ph = step(t, 8);
      for (let c = 0; c < 7; c++) {
        const dy = Math.round(Math.sin(c * 0.9 - ph * 0.8) * 0.9) + (c >> 2);
        g.rect(fx + 5 + c, fy - 1 + dy, 1, 4, fk);
        g.px(fx + 5 + c, fy + 2 + dy, fs);
      }
    }
    // Mailbox at the curb.
    const mx = garX + (garageLeft ? gw + 2 : -6);
    g.rect(mx + 1, y - 13, 1, 6, "d");
    g.rect(mx - 1, y - 16, 5, 3, "K");
    g.rect(mx, y - 15, 3, 1, "w");
    // Sprinkler.
    if (r() < sprinklers) {
      const spx = bodyX + (garageLeft ? 14 : hw - 18) + (garageLeft ? 0 : 0);
      const spy = baseY + 14;
      g.px(spx, spy, "m");
      const ang = Math.sin(t * 1.3 + i) * 0.9;
      for (let k = 0; k < 14; k++) {
        const u = wrap(k / 14 + t * 1.6, 1);
        const px = spx + Math.sin(ang) * u * 22;
        const py = spy - 4 * u * (1 - u) * 16;
        g.px(Math.round(px), Math.round(py), k % 3 === 0 ? "h" : "S");
      }
      g.ditherEllipse(spx + Math.sin(ang) * 18, spy + 1, 3, 1, "S");
    }
    // Car on the driveway.
    const c = cars(i);
    if (c) {
      const cx = garX + gw / 2;
      if (typeof c === "function") c(g, Math.round(cx), baseY + 12);
      else trafficCar(g, cx, baseY + 12, { kind: hash(seed, i, 9) < 0.5 ? "wagon" : "sedan", body: c, facing: garageLeft ? 1 : -1, scale });
    }
  }
  if (kid) {
    const span = right - x + 40;
    const d = t * 24 + hash(seed, 77) * span;
    const kx = x - 20 + wrap(d, span);
    kidOnBike(g, kx, y - 2, { facing: 1, travel: d, shirt: ["k", "S", "P"][Math.floor(hash(seed, 78) * 3)] });
  }
}

// ---------------------------------------------------------------------------
// Parking lot

/**
 * A parking lot from above, top-left (x, y): `rows` x `cols` slots of
 * `slot` [w, h] px, paired rows nose to nose with an `aisle` between pairs,
 * painted lines (`line`). `body(i)` gives each slot a body key, [fill,
 * shade, light] or null (empty: an oil stain). The `highlight` slot index
 * gets a pulsing ring (`ring`). A sun glint sweeps the roofs (`shimmer`).
 * Defaults: 200 slots in 142x118 px, roofs 5x8.
 */
export function parkingLot(
  g,
  x,
  y,
  { cols = 20, rows = 10, slot = [7, 10], aisle = 4, body = (i) => BODIES[Math.floor(hash(3, i) * BODIES.length)], highlight = null, t = 0, seed = 1, surface = "c", line = "W", ring = "Y", shimmer = true } = {},
) {
  const [sw, sh] = slot;
  const W = cols * sw + 2;
  const rowY = (r) => y + 1 + r * sh + Math.floor(r / 2) * aisle;
  const H = rowY(rows - 1) + sh + 1 - y + (rows % 2 ? aisle : 0);
  g.rect(x, y, W, H, surface);
  g.frame(x - 1, y - 1, W + 2, H + 2, "w");
  for (let yy = y; yy < y + H; yy += 2) for (let xx = x + ((yy >> 1) % 2); xx < x + W; xx += 4) if (hash(seed, xx, yy) < 0.2) g.px(xx, yy, "a");
  const glint = shimmer ? wrap(t * 40, W + H + 80) - 40 : -999;
  let pulse = 0;
  for (let r = 0; r < rows; r++) {
    const ry = rowY(r);
    const nose = r % 2 === 0 ? 1 : -1; // even rows nose down, toward the aisle
    g.rect(x, r % 2 === 0 ? ry : ry + sh - 1, W, 1, line);
    for (let c = 0; c <= cols; c++) g.rect(x + 1 + c * sw - 1, ry, 1, sh, line);
    for (let c = 0; c < cols; c++) {
      const i = r * cols + c;
      const cx = x + 1 + c * sw;
      const b = body(i);
      if (!b) {
        g.ditherEllipse(cx + sw / 2 - 0.5, ry + sh / 2, 1.6, 1.6, "a");
      } else {
        const [f, s, l] = Array.isArray(b) ? b : [b, ...(RAMP[b] || ["a", "w"])];
        const bx = cx + Math.floor((sw - 1 - 5) / 2);
        const by = ry + Math.floor((sh - 8) / 2);
        // Roof-down car: outline, hood/trunk, glass, roof.
        g.rect(bx + 1, by, 3, 8, "K");
        g.rect(bx, by + 1, 5, 6, "K");
        g.rect(bx + 1, by + 1, 3, 6, f);
        g.rect(bx + 1, by + 1, 1, 6, l);
        g.rect(bx + 3, by + 1, 1, 6, s);
        const front = nose > 0 ? by + 5 : by + 2;
        const back = nose > 0 ? by + 2 : by + 5;
        g.rect(bx + 1, front, 3, 1, "n");
        g.rect(bx + 1, back, 3, 1, "a");
        if (Math.abs(bx + by - (x + y) - glint) < 2) g.px(bx + 2, by + 3, "W");
      }
      if (highlight === i) pulse = { cx, ry };
    }
  }
  if (pulse) {
    const p = cycle(t, 2, 3) ? 1 : 0;
    g.frame(pulse.cx - 2 - p, pulse.ry - 2 - p, sw + 3 + 2 * p, sh + 4 + 2 * p, "K");
    g.frame(pulse.cx - 1 - p, pulse.ry - 1 - p, sw + 1 + 2 * p, sh + 2 + 2 * p, ring);
  }
}

// ---------------------------------------------------------------------------
// Billboard

/** A default billboard face: a generic sunny ad with greeking bars (no words, no brand). */
function defaultFace(g, w, h) {
  g.rect(0, 0, w, h, "C");
  g.rect(0, Math.round(h * 0.62), w, h, "J");
  g.ellipse(w * 0.78, h * 0.32, h * 0.2, h * 0.2, "Y");
  g.rect(4, 4, Math.round(w * 0.45), 4, "W");
  g.rect(4, 10, Math.round(w * 0.3), 2, "W");
  g.rect(4, h - 7, Math.round(w * 0.35), 3, "k");
}

/**
 * A roadside billboard standing at (x, y) (ground, bottom-centre): a `w` x
 * `h` face on two steel legs `legs` px tall, with a catwalk and three lamp
 * arms. `draw(g, w, h, t)` paints the face (clipped, origin at its top-left;
 * default a generic ad with greeking bars). `lights` turns on the lamps, a
 * glow on the face and chasing bulbs along the frame.
 */
export function billboard(g, x, y, { w = 80, h = 36, legs = 40, draw = null, t = 0, lights = false, seed = 1 } = {}) {
  const left = Math.round(x - w / 2);
  const top = Math.round(y - legs - h);
  // Legs with cross bracing.
  for (const lx of [left + Math.round(w * 0.22), left + Math.round(w * 0.72)]) {
    g.rect(lx - 1, top + h, 4, legs, "K");
    g.rect(lx, top + h, 2, legs, "m");
    g.rect(lx, top + h, 1, legs, "w");
  }
  g.line(left + Math.round(w * 0.22) + 2, top + h + 4, left + Math.round(w * 0.72) - 1, y - 6, "a");
  g.line(left + Math.round(w * 0.72) - 1, top + h + 4, left + Math.round(w * 0.22) + 2, y - 6, "a");
  // Catwalk.
  g.rect(left + 2, top + h + 2, w - 4, 2, "K");
  for (let cx = left + 3; cx < left + w - 3; cx += 2) g.px(cx, top + h + 2, "m");
  // Frame and face.
  g.rect(left - 2, top - 2, w + 4, h + 4, "K");
  g.rect(left - 1, top - 1, w + 2, 1, "w");
  const face = g.clip(left, top, w, h).translate(left, top);
  (draw || defaultFace)(face, w, h, t);
  if (lights) face.ditherEllipse(w / 2, -2, w * 0.6, h * 0.45, "l");
  // Lamp arms above the face.
  for (const f of [0.18, 0.5, 0.82]) {
    const ax = left + Math.round(w * f);
    g.line(ax, top - 2, ax, top - 6, "K");
    g.rect(ax - 1, top - 7, 4, 2, "K");
    g.rect(ax, top - 6, 2, 1, lights ? "Y" : "m");
  }
  if (lights) {
    const tick = step(t, 8);
    let n = 0;
    for (let bx = left; bx < left + w; bx += 4) {
      const on = (n++ + tick) % 3 !== 0;
      g.px(bx, top - 2, on ? "Y" : "y");
      g.px(bx, top + h + 1, on ? "Y" : "y");
    }
  }
}

// ---------------------------------------------------------------------------
// Bridge

/**
 * A suspension bridge seen from afar. (x, y) is the left tower's foot at
 * deck level; `towers` towers (70 px tall by default) carry a main cable
 * over `span` px per main span, with side spans to anchorages, suspenders,
 * a trussed deck (`deck`) on piers going down `below` px to the water.
 * Traffic dots cross both ways; `lights` adds cable lights (twinkling),
 * tower-top lamps and headlights.
 */
export function bridge(g, x, y, { span = 300, towers = 2, towerH = 70, deck = "m", cable = "w", tower = "m", t = 0, seed = 1, lights = false, below = 18, side = 0.35 } = {}) {
  x = Math.round(x);
  y = Math.round(y);
  const nMain = Math.max(1, towers - 1);
  const tx = Array.from({ length: towers }, (_, i) => x + Math.round((i * span) / Math.max(1, nMain)) * (towers > 1 ? 1 : 0));
  const sideW = Math.round(span * side);
  const xa = tx[0] - sideW;
  const xb = tx[towers - 1] + sideW;
  const top = y - towerH;
  // Piers for the approaches.
  for (let px = xa - 30; px <= xb + 30; px += 24) {
    g.rect(px, y + 3, 3, below - 3, "a");
    g.rect(px, y + 3, 1, below - 3, tower);
  }
  // Cable curve: main spans sag to 6 px above the deck, side spans to the anchorage.
  const cableY = (cx) => {
    for (let i = 0; i < towers - 1; i++) {
      if (cx >= tx[i] && cx <= tx[i + 1]) {
        const u = (cx - tx[i]) / (tx[i + 1] - tx[i]);
        return top + 2 + (towerH - 8) * (1 - (2 * u - 1) ** 2);
      }
    }
    if (cx < tx[0]) {
      const u = (tx[0] - cx) / sideW;
      return top + 2 + (towerH - 2) * (u * 0.7 + u * u * 0.3);
    }
    const u = (cx - tx[towers - 1]) / sideW;
    return top + 2 + (towerH - 2) * (u * 0.7 + u * u * 0.3);
  };
  // Suspenders (every 4 px, dithered so they read as fine wire).
  for (let cx = xa + 4; cx < xb - 2; cx += 4) {
    if (tx.some((v) => Math.abs(cx - v) < 3)) continue;
    const cy = Math.round(cableY(cx));
    for (let yy = cy + 1; yy < y; yy += 2) g.px(cx, yy, cable);
  }
  // Deck: lit top, body, truss underside.
  g.rect(xa - 40, y, xb - xa + 80, 4, deck);
  g.rect(xa - 40, y, xb - xa + 80, 1, "W");
  g.rect(xa - 40, y + 3, xb - xa + 80, 1, "a");
  for (let dx = xa - 40; dx < xb + 40; dx += 3) g.px(dx, y + 2, "a");
  // Main cable.
  let prev = null;
  for (let cx = xa; cx <= xb; cx++) {
    const cy = Math.round(cableY(cx));
    if (prev != null) g.line(cx - 1, prev, cx, cy, cable);
    prev = cy;
  }
  // Towers: two legs seen as one column, with portal beams.
  for (const v of tx) {
    g.rect(v - 2, top, 5, towerH + below, "K");
    g.rect(v - 1, top, 3, towerH + below, tower);
    g.rect(v - 1, top, 1, towerH + below, "W");
    for (const f of [0.08, 0.45]) g.rect(v - 3, top + Math.round(towerH * f), 7, 2, "K");
    if (lights) g.px(v, top - 1, step(t, 1.5) % 2 ? "Y" : "y");
  }
  // Anchorages.
  for (const ax of [xa, xb]) {
    g.rect(ax - 5, y - 6, 10, 6, "K");
    g.rect(ax - 4, y - 5, 8, 5, tower);
    g.rect(ax - 4, y - 5, 8, 1, "w");
  }
  // Cable lights.
  if (lights) {
    for (let cx = xa + 3; cx < xb; cx += 7) {
      const on = hash(seed, cx, step(t, 3)) > 0.12;
      if (on) g.px(cx, Math.round(cableY(cx)), "Y");
    }
  }
  // Traffic dots in both directions.
  const len = xb - xa + 80;
  for (let k = 0; k < 10; k++) {
    const dir = k % 2 ? 1 : -1;
    const v = 18 + hash(seed, k) * 14;
    const cx = xa - 40 + wrap(hash(seed, k, 2) * len + dir * v * t, len);
    const key = lights ? (dir > 0 ? "Y" : "R") : BODIES[Math.floor(hash(seed, k, 3) * BODIES.length)];
    g.rect(Math.round(cx), y - 1, 2, 1, key);
  }
}

// ---------------------------------------------------------------------------
// Horse and cart

const HORSES = cache(96);

/**
 * A walking draught horse facing right, painted from parts on a grid: rows,
 * the grid's ground row and the shoulder / nose points (grid px). `frame`
 * 0-7 is the four-beat walk (0 stands square), `swish` -1..1 the tail.
 */
function horseRows(S, frame, swish, k) {
  return HORSES(`${S}|${frame}|${swish}|${k.coat}${k.shade}${k.light}${k.mane}`, () => {
    const M = (m) => m * S;
    const w = Math.round(M(2.9)) + 4;
    const h = Math.round(M(2.35)) + 3;
    const G = spr.grid(w, h);
    const ox = 2;
    const gy = h - 1;
    const P = (mx, my) => [ox + M(mx), gy + 0.5 - M(my)];
    const tones = { fill: k.coat, shade: k.shade, light: k.light };
    const far = { fill: k.shade, shade: k.shade, light: k.coat };
    const lw = Math.max(0.8, M(0.075));
    const walk = frame > 0;
    const ph = ((frame - 1) / 8) * Math.PI * 2;
    // four-beat walk: hind-near, fore-near, hind-far, fore-far a quarter apart
    const leg = (mx, off, tn) => {
      const sw = walk ? Math.sin(ph + off) : 0;
      const ang = 90 - sw * 22;
      const [hx, hy] = P(mx, 1.02);
      const upper = M(0.5);
      spr.paintLimb(G, hx, hy, ang, upper, lw * 1.25, tn);
      const kx = hx + Math.cos((ang * Math.PI) / 180) * upper * 0.92;
      const ky = hy + Math.sin((ang * Math.PI) / 180) * upper * 0.92;
      // the lower leg folds back while the hoof swings forward
      const bend = walk && Math.cos(ph + off) > 0.3 ? 28 : 0;
      const la = ang + (mx > 1 ? bend : -bend);
      const lower = Math.max(1, gy + 0.5 - ky - (bend ? M(0.08) : 0)) / Math.max(0.4, Math.sin((la * Math.PI) / 180));
      spr.paintLimb(G, kx, ky, la, Math.min(lower, M(0.62)), lw, tn);
      const fx = Math.round(kx + Math.cos((la * Math.PI) / 180) * Math.min(lower, M(0.62)) - 0.5);
      const fy = Math.min(gy, Math.round(ky + Math.sin((la * Math.PI) / 180) * Math.min(lower, M(0.62)) - 0.5));
      if (fy >= 0 && fx >= 0 && fx < w) G[fy][fx] = "K";
    };
    // far legs first (in shade), then the body, then the near legs
    leg(0.38, Math.PI, far);
    leg(1.78, Math.PI * 1.5, far);
    const [tx, ty] = P(0.02, 1.38);
    spr.paintLimb(G, tx, ty, 100 + swish * 14, M(0.78), Math.max(1, M(0.1)), { fill: k.mane, shade: "K", light: k.mane });
    spr.paintEllipse(G, ...P(0.38, 1.22), M(0.42), M(0.4), tones);
    spr.paintEllipse(G, ...P(1.05, 1.2), M(0.95), M(0.4), tones);
    spr.paintEllipse(G, ...P(1.74, 1.16), M(0.36), M(0.4), tones);
    const nod = walk ? Math.round(Math.sin(ph * 2) * Math.min(1, M(0.06))) : 0;
    const [nx, ny] = P(1.86, 1.36);
    spr.paintLimb(G, nx, ny, -58, M(0.9), M(0.21), tones);
    const hx = nx + Math.cos((-58 * Math.PI) / 180) * M(0.82);
    const hy = ny + Math.sin((-58 * Math.PI) / 180) * M(0.82) + nod;
    spr.paintLimb(G, hx - M(0.05), hy, 62, M(0.62), M(0.14), tones);
    // ears, eye, mane, collar
    const ex = Math.round(hx - M(0.06));
    const ey = Math.round(hy - M(0.14));
    if (ey >= 0) {
      G[ey][ex] = "K";
      if (S >= 9 && ey - 1 >= 0) G[ey - 1][ex] = "K";
    }
    if (S >= 8) {
      const eyx = Math.round(hx + M(0.08));
      const eyy = Math.round(hy + M(0.06));
      if (G[eyy] && G[eyy][eyx] !== ".") G[eyy][eyx] = "K";
    }
    for (let u = 0.1; u < 0.85; u += 0.5 / S) {
      const mx = nx + Math.cos((-58 * Math.PI) / 180) * M(0.9) * u - Math.sin((-58 * Math.PI) / 180) * M(0.12);
      const my = ny + Math.sin((-58 * Math.PI) / 180) * M(0.9) * u - M(0.14);
      const i = Math.round(mx - 1.2);
      const j = Math.round(my);
      if (G[j] && G[j][i] !== undefined && G[j][i] !== ".") G[j][i] = k.mane;
    }
    // the collar ring at the base of the neck and a belly band
    for (let j = Math.round(P(0, 1.62)[1]); j <= Math.round(P(0, 0.98)[1]); j++) {
      const i = Math.round(P(1.88, 0)[0] + (Math.round(P(0, 1.62)[1]) - j) * 0.25);
      if (G[j] && G[j][i] !== ".") G[j][i] = "d", G[j][i + 1] !== "." && (G[j][i + 1] = "K");
    }
    for (let j = Math.round(P(0, 1.5)[1]); j <= Math.round(P(0, 0.88)[1]); j++) {
      const i = Math.round(P(1.3, 0)[0]);
      if (G[j] && G[j][i] !== ".") G[j][i] = "K";
    }
    leg(0.48, 0, tones);
    leg(1.68, Math.PI * 0.5, tones);
    return { rows: spr.rows(G), w, h, ox, shaft: P(1.86, 1.12), back: P(0.0, 1.2) };
  });
}

/** A wooden spoked cart wheel centred at (cx, cy), radius r px, turned by `turn` rad. */
function cartWheel(g, cx, cy, r, turn, { rim = "d", spoke = "D", hub = "d" } = {}) {
  const n = r >= 9 ? 8 : 4;
  for (let j = Math.floor(cy - r); j < Math.ceil(cy + r); j++) {
    for (let i = Math.floor(cx - r); i < Math.ceil(cx + r); i++) {
      const dx = i + 0.5 - cx;
      const dy = j + 0.5 - cy;
      const d = Math.hypot(dx, dy);
      if (d > r) continue;
      if (d > r - 1) g.px(i, j, "K");
      else if (d > r - 2 && r >= 4) g.px(i, j, rim);
      else if (d <= Math.max(1, r * 0.22)) g.px(i, j, hub);
      else {
        const a = Math.atan2(dy, dx) - turn;
        const f = (((a / (2 * Math.PI)) * n) % 1 + 1) % 1;
        if (f < (n === 4 ? 0.14 : 0.5 / Math.max(1, r * 0.45) + 0.08)) g.px(i, j, spoke);
      }
    }
  }
}

/**
 * A horse-drawn cart side-on at street scale (11 px/m: about 58 px nose to
 * tail-board, the horse 1.6 m at the withers), (x, y) the ground point under
 * the middle of the rig. kind "farm" (a two-wheeled box cart with tall spoked
 * wheels and a ladder rail) | "wagon" (a four-wheeled flat wagon). load
 * "hay" | "sacks" | "crates" | "empty"; facing 1 (horse right) | -1; travel
 * (px: the horse's four-beat walk and the wheels both run by distance, so
 * nothing slides); t (tail swish, s); seed; horse (false: the cart stands
 * with its shafts down); driver (a seated people.person, default true, drawn
 * at street scale only, scale <= 14; look an outfit for him); coat / shade / light / mane keys for the horse (default
 * D d y a); wood keys bed / bedShade (default D d); scale (px/m).
 * Returns { x, y, w, h }.
 */
export function cart(g, x, y, { kind = "farm", load = "hay", facing = 1, travel = 0, t = 0, seed = 1, horse = true, driver = true, look = null, coat = "D", shade = "d", light = "y", mane = "a", bed = "D", bedShade = "d", scale = 11 } = {}) {
  const S = Math.max(4, Math.round(scale));
  const flip = facing < 0;
  const bedL = kind === "wagon" ? 3.0 : 2.4;
  const gap = 0.35;
  const horseL = 2.9;
  const L = bedL + gap + (horse ? horseL : 1.4);
  const W = Math.round(L * S);
  const x0 = Math.round(x - W / 2);
  const X = (mx) => (flip ? x0 + W - mx * S : x0 + mx * S);
  const Y = (my) => Math.round(y - my * S);
  const RR = (mx0, my0, mx1, my1, key) => {
    const a = Math.round(X(flip ? mx1 : mx0));
    const b = Math.round(X(flip ? mx0 : mx1));
    g.rect(a, Y(my1), Math.max(1, b - a), Math.max(1, Y(my0) - Y(my1)), key);
  };
  const r0 = hash(seed, 41);
  g.ditherEllipse(x0 + W / 2, y, W * 0.48, Math.max(1, S * 0.1), "a");
  // horse (behind the shafts' near side): frames by distance, 8 per stride
  let hr = null;
  if (horse) {
    const stride = 1.6 * S;
    const frame = travel ? (((Math.floor((Math.abs(travel) / stride) * 8) % 8) + 8) % 8) + 1 : 0;
    const sw = [0, 1, 1, 0, -1, -1][cycle(t, 6, 5, Math.floor(r0 * 6))];
    // drawn a touch over true scale (x1.12) so the horse holds its own beside the kit's people
    hr = horseRows(Math.round(S * 1.12 * 4) / 4, frame > 8 ? 1 : frame, sw, { coat, shade, light, mane });
    const hx = flip ? Math.round(X(bedL + gap) - hr.w + hr.ox) : Math.round(X(bedL + gap) - hr.ox);
    g.sprite(hr.rows, hx, y - hr.h + 1, { flip });
  }
  const floor = kind === "wagon" ? 0.82 : 0.9;
  const wr = kind === "wagon" ? 0.42 : 0.62;
  const turn = ((travel / (wr * S)) * (flip ? -1 : 1)) || 0;
  const tq = Math.floor(turn * 8 / Math.PI) * (Math.PI / 8);
  // far wheel(s) peek out darker behind the bed
  const axles = kind === "wagon" ? [0.55, bedL - 0.55] : [bedL * 0.48];
  for (const ax of axles) cartWheel(g, X(ax) + (flip ? -1 : 1), y - wr * S, wr * S, tq + 0.2, { rim: "a", spoke: "d", hub: "a" });
  // load first (behind the near side boards)
  const top = kind === "wagon" ? floor + 0.25 : floor + 0.5;
  if (load === "hay") {
    const ry = kind === "wagon" ? 0.75 : 0.85;
    for (let i = Math.round(X(flip ? bedL - 0.02 : 0.02)); i < Math.round(X(flip ? 0.02 : bedL - 0.02)); i++) {
      const mx = flip ? (x0 + W - i) / S : (i - x0) / S;
      const u = (mx - bedL / 2) / (bedL / 2 + 0.05);
      const hh = Math.sqrt(Math.max(0, 1 - u * u)) * ry * S + (hash(seed, i) - 0.5) * 2;
      const ty = Math.round(Y(top) - hh);
      for (let j = ty; j < Y(floor + 0.15); j++) {
        const hz = hash(seed, i, j);
        const key = j === ty ? (u < 0.3 ? "l" : "y") : j < ty + 2 && u < 0 ? "l" : hz < 0.12 ? "D" : u > 0.45 && hz < 0.5 ? "D" : "y";
        g.px(i, j, key);
      }
      if (hash(seed, i, 3) < 0.2) g.px(i + (hash(seed, i, 4) < 0.5 ? -1 : 1), ty - 1, "y");
    }
  } else if (load === "sacks") {
    const n = kind === "wagon" ? 5 : 4;
    for (let k = 0; k < n; k++) {
      const mx = 0.3 + (k + 0.5) * ((bedL - 0.6) / n);
      const cx = X(mx);
      const row = k % 2;
      const cy = Y(top + 0.22 + row * 0.25);
      g.ellipse(cx, cy, S * 0.28, S * 0.24, "K");
      g.ellipse(cx, cy, S * 0.28 - 1, S * 0.24 - 1, "w");
      g.ellipse(cx + (flip ? -1 : 1) * S * 0.08, cy + S * 0.06, S * 0.14, S * 0.12, "m");
      g.px(Math.round(cx), Math.round(cy - S * 0.24), "d");
    }
  } else if (load === "crates") {
    const cw = Math.max(4, Math.round(0.8 * S));
    const ch = Math.max(3, Math.round(0.65 * S));
    const n = Math.floor(((bedL - 0.2) * S) / (cw + 1));
    for (let k = 0; k < n; k++) {
      const a = Math.round(X(flip ? bedL - 0.1 : 0.1)) + (flip ? -(k + 1) * (cw + 1) : k * (cw + 1));
      const by = Y(top - 0.12);
      g.rect(a, by - ch, cw, ch, "K");
      g.rect(a + 1, by - ch + 1, cw - 2, ch - 2, "D");
      g.rect(a + 1, by - ch + 1, cw - 2, 1, "y");
      g.rect(a + 1, by - ch + Math.floor(ch / 2), cw - 2, 1, "d");
    }
  }
  // the bed: plank sides (a ladder rail on the farm cart), the floor beam
  RR(0, floor, bedL, floor + 0.12, "K");
  RR(0.02, floor + 0.12, bedL - 0.02, top, bed);
  for (let my = floor + 0.25; my < top - 0.05; my += 0.18) RR(0.04, my, bedL - 0.04, my + 1 / S, bedShade);
  RR(0, top - 1 / S, bedL, top, "y");
  RR(0, floor + 0.12, 0.06, top + (kind === "farm" ? 0.35 : 0.05), "K");
  RR(bedL - 0.06, floor + 0.12, bedL, top + (kind === "farm" ? 0.35 : 0.05), "K");
  if (kind === "farm") {
    RR(0, top + 0.3, bedL, top + 0.35, bedShade);
    for (let mx = 0.4; mx < bedL - 0.2; mx += 0.4) RR(mx, top, mx + 1 / S, top + 0.32, bedShade);
  }
  // shafts to the horse's shoulder (or resting on the ground)
  const sx0 = X(bedL - 0.1);
  const sy0 = Y(floor + 0.05);
  if (horse && hr) {
    const hx = flip ? Math.round(X(bedL + gap) - hr.w + hr.ox) : Math.round(X(bedL + gap) - hr.ox);
    const shx = flip ? hx + hr.w - 1 - hr.shaft[0] : hx + hr.shaft[0];
    const shy = y - hr.h + 1 + hr.shaft[1];
    g.line(Math.round(sx0), sy0, Math.round(shx), Math.round(shy), bedShade);
    g.line(Math.round(sx0), sy0 + 1, Math.round(shx), Math.round(shy) + 1, "K");
  } else {
    g.line(Math.round(sx0), sy0, Math.round(X(bedL + 1.3)), y - 1, bedShade);
    g.line(Math.round(sx0), sy0 + 1, Math.round(X(bedL + 1.3)), y, "K");
  }
  // near wheel(s)
  for (const ax of axles) cartWheel(g, X(ax), y - wr * S, wr * S, tq);
  // the driver on the front board
  if (driver && S <= 14) {
    const dx = X(bedL - 0.32);
    const seatY = Y(load === "hay" ? top + 0.25 : top);
    people.person(g, dx, seatY + 7, { pose: "sit", chair: false, facing, look: look || people.outfit(seed + 3, { era: "1980s", role: "worker" }), seed: seed + 3, t });
  }
  return { x: x0, y: Y(2.4), w: W, h: Math.round(2.4 * S) };
}

// meta: catalogue for the kit gallery (toolkits/pixel-space/tools/kitsheet.mjs); `demo` is
// one small cell showing the asset with its default params at time t.
const skyFill = (g, w, h) => {
  g.rect(0, 0, w, h, "n");
  g.rect(0, 0, w, Math.round(h * 0.35), "B");
};

export const meta = [
  { name: "land.tree", tags: ["land", "tree", "nature"], params: { kind: "round|poplar|pine|bush|bare", h: "px", t: "s", seed: "int", fill: "key", light: "key", shade: "key", trunk: "key", wind: "0-2", outline: "bool" },
    demo: { w: 130, h: 50, draw: (g, t) => {
      skyFill(g, 130, 50);
      g.rect(0, 44, 130, 6, "f");
      tree(g, 14, 45, { kind: "round", h: 33, t, seed: 2, outline: true });
      tree(g, 40, 45, { kind: "poplar", h: 40, t, seed: 3 });
      tree(g, 62, 45, { kind: "pine", h: 30, t, seed: 4 });
      tree(g, 86, 45, { kind: "bush", h: 10, t, seed: 5 });
      tree(g, 112, 45, { kind: "bare", h: 34, t, seed: 6, trunk: "a" });
    } } },
  { name: "land.tree palm", tags: ["land", "tree", "palm", "coast"], params: { kind: "palm", h: "px (99 = 9 m at street scale)", t: "s", seed: "int (lean side)", fill: "key", light: "key", shade: "key", trunk: "key", bark: "key (trunk lit side)", wind: "0-2", outline: "bool" },
    demo: { w: 150, h: 110, draw: (g, t) => {
      skyFill(g, 150, 110);
      g.rect(0, 100, 150, 10, "y");
      tree(g, 40, 102, { kind: "palm", h: 96, t, seed: 2 });
      tree(g, 105, 102, { kind: "palm", h: 60, t, seed: 5, outline: true });
      tree(g, 138, 102, { kind: "palm", h: 26, t, seed: 4 });
    } } },
  { name: "land.cart", tags: ["land", "vehicle", "horse", "cart", "farm", "1940s"], params: { kind: "farm|wagon", load: "hay|sacks|crates|empty", facing: "1|-1", travel: "px", t: "s", seed: "int", horse: "bool", driver: "bool", look: "outfit", coat: "key", shade: "key", light: "key", mane: "key", bed: "key", bedShade: "key", scale: "px/m" },
    demo: { w: 200, h: 44, draw: (g, t) => {
      skyFill(g, 200, 44);
      g.rect(0, 36, 200, 8, "y");
      cart(g, 50, 40, { travel: t * 18, t });
      cart(g, 150, 40, { kind: "wagon", load: "sacks", facing: -1, travel: t * 18, t, seed: 3, coat: "W", shade: "w", light: "W", mane: "m" });
    } } },
  { name: "land.hills", tags: ["land", "hills", "fields", "day", "parallax"], params: { t: "s", seed: "int", baseY: "y", amp: "px", layers: "n", roll: "px", trees: "0-1", fields: "0-1", sun: "-1|1" },
    demo: { w: 240, h: 110, draw: (g, t) => (skyFill(g, 240, 110), hills(g, { t, seed: 4, baseY: 80, amp: 40, layers: 3, x0: 0, width: 240, bottom: 110, fields: 0.5, trees: 0.5 })) } },
  { name: "land.mountains", tags: ["land", "mountains", "coast", "limestone"], params: { t: "s", seed: "int", baseY: "y", height: "px", peaks: "n", layers: "n", snow: "bool", scrub: "0-1" },
    demo: { w: 240, h: 110, draw: (g, t) => (skyFill(g, 240, 110), mountains(g, { t, seed: 3, baseY: 104, height: 84, peaks: 4, x0: 0, width: 240, layers: 2, bottom: 110 })) } },
  { name: "land.village", tags: ["land", "village", "houses", "roofs"], params: { count: "n", seed: "int", scale: "px/m", roof: "key", wall: "key", lit: "0-1", t: "s", tower: "bool", ground: "fn" },
    demo: { w: 240, h: 90, draw: (g, t) => {
      skyFill(g, 240, 90);
      g.rect(0, 70, 240, 20, "f");
      village(g, 120, 82, { count: 5, seed: 2, t, tower: true, spread: 220 });
    } } },
  { name: "land.road", tags: ["land", "road", "perspective"], params: { path: "[y0, y1] | [[x, y, w]]", lanes: "n", line: "key", surface: "key", shoulder: "key", travel: "px" },
    demo: { w: 200, h: 90, draw: (g, t) => {
      skyFill(g, 200, 30);
      g.rect(0, 30, 200, 60, "f");
      road(g, [[100, 90, 120], [96, 60, 44], [124, 38, 10], [132, 30, 2]], { travel: t * 60 });
    } } },
  { name: "land.highway", tags: ["land", "highway", "traffic", "1980s"], params: { y0: "y", lanes: "n", scale: "px/m", t: "s", seed: "int", traffic: "[{ lane, speed, count, kinds, bodies }]", median: "bool", travel: "px", lights: "bool", vehicle: "fn" },
    demo: { w: 240, h: 132, draw: (g, t) => { g.rect(0, 0, 240, 132, "f"); highway(g, 26, { t, x0: 0, width: 240 }); } } },
  { name: "land.fence", tags: ["land", "fence", "foreground"], params: { kind: "rail|wire|picket|guard", x0: "px", width: "px", travel: "px" },
    demo: { w: 160, h: 64, draw: (g) => {
      g.rect(0, 0, 160, 64, "n");
      g.rect(0, 14, 160, 2, "f");
      g.rect(0, 30, 160, 2, "f");
      g.rect(0, 46, 160, 2, "c");
      g.rect(0, 62, 160, 2, "f");
      fence(g, 15, { kind: "rail", x0: 0, width: 160 });
      fence(g, 31, { kind: "wire", x0: 0, width: 160 });
      fence(g, 47, { kind: "guard", x0: 0, width: 160 });
      fence(g, 63, { kind: "picket", x0: 0, width: 160 });
    } } },
  { name: "land.verge", tags: ["land", "grass", "foreground", "wind"], params: { y: "y", t: "s", seed: "int", key: "key", tip: "key", mid: "key", height: "px", wind: "0-2", flowers: "0-1" },
    demo: { w: 200, h: 40, draw: (g, t) => (skyFill(g, 200, 40), verge(g, 30, { t, x0: 0, width: 200, flowers: 0.5, height: 16 })) } },
  { name: "land.suburb", tags: ["land", "suburb", "houses", "1980s", "america"], params: { houses: "n", seed: "int", t: "s", cars: "(i) => key | fn | null", sprinklers: "0-1", flags: "0-1", kid: "bool" },
    demo: { w: 250, h: 90, draw: (g, t) => (skyFill(g, 250, 90), suburb(g, 2, 88, { houses: 2, t, cars: (i) => (i === 0 ? "C" : null) })) } },
  { name: "land.parkingLot", tags: ["land", "parking", "top-down", "unit grid"], params: { cols: "n", rows: "n", slot: "[w, h]", aisle: "px", body: "(i) => key | [f, s, l] | null", highlight: "index", t: "s" },
    demo: { w: 150, h: 128, draw: (g, t) => (g.rect(0, 0, 150, 128, "f"), parkingLot(g, 4, 4, { t, highlight: 87, body: (i) => (i === 87 ? ["H", "E", "e"] : i % 13 === 5 ? null : BODIES[Math.floor(hash(3, i) * BODIES.length)]) })) } },
  { name: "land.billboard", tags: ["land", "sign", "roadside"], params: { w: "px", h: "px", legs: "px", draw: "(g, w, h, t) => {}", lights: "bool", t: "s" },
    demo: { w: 110, h: 96, draw: (g, t) => (skyFill(g, 110, 96), billboard(g, 55, 94, { t, lights: true })) } },
  { name: "land.bridge", tags: ["land", "bridge", "harbour", "far"], params: { span: "px", towers: "n", towerH: "px", deck: "key", cable: "key", lights: "bool", t: "s" },
    demo: { w: 240, h: 100, draw: (g, t) => {
      skyFill(g, 240, 100);
      g.rect(0, 82, 240, 18, "S");
      bridge(g, 70, 70, { span: 100, towerH: 52, t, below: 14 });
    } } },
];
