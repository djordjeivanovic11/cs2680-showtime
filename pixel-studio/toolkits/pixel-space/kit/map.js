// Maps and routes: top-down city blocks, loop routes vehicles follow by a
// route parameter (so they drive along the road, corners included), pins;
// painted region maps from projected polygon data, the jigsaw they cut into,
// smooth paths, route lines that draw themselves and snap, tokens, arrows.

import { rng, hash } from "../runtime/rng.js";
import { step } from "../runtime/clock.js";
import { BAYER8 } from "../runtime/bayer.js";
import { Framebuffer } from "../runtime/framebuffer.js";
import { Surface } from "../runtime/surface.js";
import { hatchback } from "./vehicles.js";

/** Top-down dim city blocks for a map interior (kept darker than any data). */
export function blocks(g, x, y, w, h, { seed = 5, avoid = null } = {}) {
  const r = rng(seed);
  for (let by = y + 4; by + 10 < y + h; by += 22) {
    for (let bx = x + 4; bx + 12 < x + w; ) {
      const bw = Math.min(14 + Math.floor(r() * 18), x + w - bx);
      const bh = Math.min(16, y + h - by);
      if (!avoid || !avoid(bx, by, bw, bh)) {
        const park = r() < 0.12;
        g.rect(bx, by, bw, bh, park ? "F" : "g");
        g.rect(bx, by, bw, 1, park ? "f" : "j");
        g.rect(bx, by, 1, bh, park ? "f" : "j");
        if (park) {
          for (let tx = bx + 4; tx + 3 < bx + bw; tx += 7) g.ellipse(tx + 1, by + 8, 2.5, 2.5, "f");
        } else if (bw > 18) {
          g.rect(bx + 3, by + 4, 3, 2, "j");
          if (r() < 0.3) g.rect(bx + bw - 6, by + bh - 6, 2, 2, "y");
        }
      }
      bx += bw + 6;
    }
  }
}

/**
 * Loop route on a rounded rectangle through `stops` (clockwise; stops[0] is
 * route time 0). Route time is in laps: time is split evenly between
 * consecutive stops and by arc length inside a segment.
 */
export function makeRoute({ x, y, w, h, r, stops }) {
  const pts = [];
  const stepLen = 0.5;
  const segs = [
    { k: "l", a: [x + r, y], b: [x + w - r, y] },
    { k: "c", c: [x + w - r, y + r], a0: -Math.PI / 2 },
    { k: "l", a: [x + w, y + r], b: [x + w, y + h - r] },
    { k: "c", c: [x + w - r, y + h - r], a0: 0 },
    { k: "l", a: [x + w - r, y + h], b: [x + r, y + h] },
    { k: "c", c: [x + r, y + h - r], a0: Math.PI / 2 },
    { k: "l", a: [x, y + h - r], b: [x, y + r] },
    { k: "c", c: [x + r, y + r], a0: Math.PI },
  ];
  for (const s of segs) {
    if (s.k === "l") {
      const len = Math.hypot(s.b[0] - s.a[0], s.b[1] - s.a[1]);
      for (let d = 0; d < len; d += stepLen) {
        const f = d / len;
        pts.push([s.a[0] + (s.b[0] - s.a[0]) * f, s.a[1] + (s.b[1] - s.a[1]) * f]);
      }
    } else {
      const len = (Math.PI / 2) * r;
      for (let d = 0; d < len; d += stepLen) {
        const a = s.a0 + (d / len) * (Math.PI / 2);
        pts.push([s.c[0] + Math.cos(a) * r, s.c[1] + Math.sin(a) * r]);
      }
    }
  }
  const total = pts.length * stepLen;
  const nearest = ([sx, sy]) => {
    let best = 0;
    let bestD = Infinity;
    pts.forEach(([px, py], i) => {
      const d = (px - sx) ** 2 + (py - sy) ** 2;
      if (d < bestD) {
        bestD = d;
        best = i;
      }
    });
    return best * stepLen;
  };
  const stopArc = stops.map(nearest);
  const base = stopArc[0];
  const rel = stopArc.map((s) => (s - base + total) % total);
  rel.push(total);
  const n = stops.length;
  function arcOf(t) {
    const tt = ((t % 1) + 1) % 1;
    const k = Math.min(n - 1, Math.floor(tt * n));
    const f = tt * n - k;
    return (base + rel[k] + (rel[k + 1] - rel[k]) * f) % total;
  }
  function pointAtArc(s) {
    return pts[Math.floor((((s % total) + total) % total) / stepLen)];
  }
  return {
    stops,
    total,
    /** [x, y] at route time t (laps; any real number). */
    point: (t) => pointAtArc(arcOf(t)),
    /** Paint the road band for route times t0..t1 (t1 > t0). */
    drawSpan(g, t0, t1, width, key) {
      const a0 = arcOf(t0);
      let a1 = arcOf(t1);
      if (a1 <= a0 && t1 > t0) a1 += total;
      if (t1 - t0 >= 1) a1 = a0 + total;
      const half = Math.floor(width / 2);
      for (let s = a0; s <= a1; s += stepLen) {
        const [px, py] = pointAtArc(s);
        g.rect(Math.round(px) - half, Math.round(py) - half, width, width, key);
      }
    },
  };
}

/** "You are here" pin, tip at (x, y), with a pulsing ring (1 s cycle). */
export function pin(g, x, y, { t = 0, key = "Y", pulse = true } = {}) {
  if (pulse) {
    const u = ((t % 1.2) + 1.2) % 1.2 / 1.2;
    g.opacity(1 - u).ring(x, y, 3 + u * 9, 1.5 + u * 4, 1.2, key);
  }
  g.ellipse(x, y - 9.5, 5.5, 5.5, "K");
  g.poly([[x - 3.5, y - 7], [x + 3.5, y - 7], [x, y + 1]], "K");
  g.ellipse(x, y - 9.5, 4.5, 4.5, key);
  g.poly([[x - 2.5, y - 6], [x + 2.5, y - 6], [x, y - 1]], key);
  g.ellipse(x, y - 9.5, 2, 2, "K");
  g.px(x - 2, y - 12, "l");
}


// ---------------------------------------------------------------------------
// Region maps: a painted map of regions (countries, republics, states) from
// projected polygon data, the jigsaw it can be cut into, paths and route
// lines that draw themselves, tokens and thick arrows.
//
// Region data (a film supplies it, e.g. films/<channel>/<slug>/data/<map>.js), all in
// canvas px at scale 1:
//   { regions: [{ id, name, key, poly, parts?: [poly], label: [x, y],
//                 sub?: [{ id, name, poly, label }] }],
//     neighbours?: [{ id, name, polys: [poly], label }],
//     borders?: [{ a, b, line }],          // internal borders, for draw-on
//     rivers?: [{ name, line }], lakes?: [{ name, poly }],
//     seas?: [{ id, name, at: [x, y], lines?: [..] }],
//     frame?: { clip: [x0, y0, x1, y1] } } // the area painted (sea fills it)
// Shared edges must be identical between neighbours (scanline fills then
// meet with no gap or overlap). The map is rasterised once per (data,
// scale) and cached; every frame is a pure function of the arguments.
// ---------------------------------------------------------------------------

const bay = (x, y) => BAYER8[((y & 7) << 3) | (x & 7)];
/** Ordered-dither test: true on a stable share u (0-1) of pixels. */
const dith = (x, y, u) => bay(x, y) < u * 64;
const WATER = 0;
const NB0 = 16; // neighbour ids start here; regions are 1..15
const isRegion = (v) => v >= 1 && v < NB0;

/** Fill a polygon into a grid with the same rule as Surface.poly. */
function scanPoly(buf, W, H, pts, val, test = null) {
  let minY = Infinity;
  let maxY = -Infinity;
  for (const p of pts) {
    if (p[1] < minY) minY = p[1];
    if (p[1] > maxY) maxY = p[1];
  }
  const y0 = Math.max(0, Math.floor(minY));
  const y1 = Math.min(H - 1, Math.ceil(maxY));
  const xs = [];
  for (let y = y0; y <= y1; y++) {
    const yc = y + 0.5;
    xs.length = 0;
    for (let i = 0; i < pts.length; i++) {
      const [ax, ay] = pts[i];
      const [bx, by] = pts[(i + 1) % pts.length];
      if ((ay <= yc && by > yc) || (by <= yc && ay > yc)) xs.push(ax + ((yc - ay) / (by - ay)) * (bx - ax));
    }
    xs.sort((p, q) => p - q);
    for (let k = 0; k + 1 < xs.length; k += 2) {
      const a = Math.max(0, Math.round(xs[k]));
      const b = Math.min(W, Math.round(xs[k + 1]));
      for (let x = a; x < b; x++) {
        const i = y * W + x;
        if (!test || test(i)) buf[i] = val;
      }
    }
  }
}

/** Bresenham into a grid (endpoints inclusive). */
function scanLine(buf, W, H, x0, y0, x1, y1, val) {
  let x = Math.round(x0);
  let y = Math.round(y0);
  const xe = Math.round(x1);
  const ye = Math.round(y1);
  const dx = Math.abs(xe - x);
  const dy = -Math.abs(ye - y);
  const sx = x < xe ? 1 : -1;
  const sy = y < ye ? 1 : -1;
  let err = dx + dy;
  for (;;) {
    if (x >= 0 && y >= 0 && x < W && y < H) buf[y * W + x] = val;
    if (x === xe && y === ye) break;
    const e2 = 2 * err;
    if (e2 >= dy) (err += dy), (x += sx);
    if (e2 <= dx) (err += dx), (y += sy);
  }
}

/** Remove L-corners so a 4-connected 1-px line becomes a clean 8-connected one. */
function thin(mask, W, H) {
  const at = (x, y) => x >= 0 && y >= 0 && x < W && y < H && mask[y * W + x] !== 0;
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      if (!mask[y * W + x]) continue;
      const n = at(x, y - 1);
      const e = at(x + 1, y);
      const s = at(x, y + 1);
      const w = at(x - 1, y);
      let c8 = 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if ((dx || dy) && at(x + dx, y + dy)) c8++;
      if (c8 === 2 && ((n && e) || (e && s) || (s && w) || (w && n))) mask[y * W + x] = 0;
    }
  }
}

/** Polyline with cumulative lengths: { pts, cum, length }. */
function measured(pts) {
  const cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  return { pts, cum, length: cum[cum.length - 1] };
}

/** Nearest point on a measured polyline: { d2, s }. */
function nearestOn(m, px, py) {
  let best = Infinity;
  let bs = 0;
  for (let i = 1; i < m.pts.length; i++) {
    const [ax, ay] = m.pts[i - 1];
    const [bx, by] = m.pts[i];
    const dx = bx - ax;
    const dy = by - ay;
    const L = dx * dx + dy * dy;
    const u = L ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / L)) : 0;
    const d = (px - ax - dx * u) ** 2 + (py - ay - dy * u) ** 2;
    if (d < best) {
      best = d;
      bs = m.cum[i - 1] + Math.sqrt(L) * u;
    }
  }
  return { d2: best, s: bs };
}

const rasterCache = new WeakMap();

/** Rasterise region data at a scale (cached per data object and scale). */
export function mapRaster(data, scale = 1) {
  let byScale = rasterCache.get(data);
  if (!byScale) rasterCache.set(data, (byScale = new Map()));
  const hit = byScale.get(scale);
  if (hit) return hit;
  const r = buildRaster(data, scale);
  byScale.set(scale, r);
  return r;
}

function buildRaster(data, s) {
  const regs = data.regions || [];
  const nbs = data.neighbours || [];
  let clip = data.frame?.clip;
  if (!clip) {
    clip = [Infinity, Infinity, -Infinity, -Infinity];
    for (const r of regs) for (const p of [r.poly, ...(r.parts || [])]) for (const [x, y] of p) clip = [Math.min(clip[0], x), Math.min(clip[1], y), Math.max(clip[2], x), Math.max(clip[3], y)];
    clip = [clip[0] - 8, clip[1] - 8, clip[2] + 8, clip[3] + 8];
  }
  const X0 = Math.floor(clip[0] * s);
  const Y0 = Math.floor(clip[1] * s);
  const W = Math.ceil(clip[2] * s) - X0;
  const H = Math.ceil(clip[3] * s) - Y0;
  const N = W * H;
  const tf = (pts) => pts.map(([x, y]) => [x * s - X0, y * s - Y0]);
  const id = new Uint8Array(N);
  const sub = new Uint8Array(N);
  const river = new Uint8Array(N);
  nbs.forEach((n, i) => n.polys.forEach((p) => scanPoly(id, W, H, tf(p), NB0 + i)));
  regs.forEach((r, i) => [r.poly, ...(r.parts || [])].forEach((p) => scanPoly(id, W, H, tf(p), 1 + i)));
  (data.lakes || []).forEach((l) => scanPoly(id, W, H, tf(l.poly), WATER));
  regs.forEach((r, i) => (r.sub || []).forEach((sb, j) => scanPoly(sub, W, H, tf(sb.poly), 1 + j, (k) => id[k] === 1 + i)));
  for (const rv of data.rivers || []) {
    const p = tf(rv.line);
    for (let k = 1; k < p.length; k++) scanLine(river, W, H, p[k - 1][0], p[k - 1][1], p[k][0], p[k][1], 1);
  }

  const idAt = (x, y) => (x < 0 || y < 0 || x >= W || y >= H ? -1 : id[y * W + x]);
  const D4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  const eOut = new Uint8Array(N); // region pixel touching water or a neighbour (the country outline)
  const eIn = new Uint8Array(N); // region pixel touching a lower-id region (internal borders)
  const eProv = new Uint8Array(N); // province (sub) outline
  const eCoast = new Uint8Array(N); // neighbour land touching water
  const eNb = new Uint8Array(N); // neighbour land touching another neighbour
  const pairOf = new Uint8Array(N); // the lower region id across an internal border
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const k = y * W + x;
      const a = id[k];
      if (a === WATER) continue;
      for (const [dx, dy] of D4) {
        const b = idAt(x + dx, y + dy);
        if (b < 0 || b === a) continue;
        if (isRegion(a)) {
          if (!isRegion(b)) eOut[k] = 1;
          else if (b < a) (eIn[k] = 1), (pairOf[k] = b);
        } else if (b === WATER) eCoast[k] = 1;
        else if (b >= NB0 && b < a) eNb[k] = 1;
      }
      if (sub[k]) {
        for (const [dx, dy] of D4) {
          const xx = x + dx;
          const yy = y + dy;
          if (xx < 0 || yy < 0 || xx >= W || yy >= H) continue;
          const kk = yy * W + xx;
          if (id[kk] === a && sub[kk] !== sub[k]) eProv[k] = 1;
        }
      }
    }
  }
  for (let k = 0; k < N; k++) {
    if (eOut[k]) eIn[k] = 0;
    if (eOut[k] || eIn[k]) eProv[k] = 0;
    if (eCoast[k]) eNb[k] = 0;
  }
  thin(eOut, W, H);
  thin(eIn, W, H);
  thin(eProv, W, H);
  thin(eCoast, W, H);
  thin(eNb, W, H);

  // Water: distance to land (1, 2, 3 = far). Land: distance to another id (1, 2, 3 = inside).
  const near = new Uint8Array(N).fill(3);
  const rim = new Uint8Array(N).fill(3);
  for (let pass = 1; pass <= 2; pass++) {
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const k = y * W + x;
        const a = id[k];
        let hit = false;
        for (let dy = -1; dy <= 1 && !hit; dy++) {
          for (let dx = -1; dx <= 1 && !hit; dx++) {
            const xx = x + dx;
            const yy = y + dy;
            if ((!dx && !dy) || xx < 0 || yy < 0 || xx >= W || yy >= H) continue;
            const kk = yy * W + xx;
            if (pass === 1) hit = a === WATER ? id[kk] !== WATER : id[kk] !== a;
            else hit = a === WATER ? near[kk] === 1 : rim[kk] === 1;
          }
        }
        if (!hit) continue;
        if (a === WATER && near[k] === 3) near[k] = pass;
        if (a !== WATER && rim[k] === 3) rim[k] = pass;
      }
    }
  }

  // Rivers stay off borders and coasts (a river that is a border is drawn as the border).
  for (let k = 0; k < N; k++) if (id[k] === WATER || rim[k] < 3) river[k] = 0;
  thin(river, W, H);

  // Internal borders: each border pixel's position along its border line (0-1), for draw-on and dashes.
  const bS = new Float32Array(N);
  const bLen = new Float32Array(N);
  const lines = (data.borders || []).map((b) => ({ a: regs.findIndex((r) => r.id === b.a) + 1, b: regs.findIndex((r) => r.id === b.b) + 1, m: measured(tf(b.line)) }));
  for (let k = 0; k < N; k++) {
    if (!eIn[k]) continue;
    const a = id[k];
    const b = pairOf[k];
    const px = (k % W) + 0.5;
    const py = Math.floor(k / W) + 0.5;
    let best = null;
    for (const l of lines) {
      if (!((l.a === a && l.b === b) || (l.a === b && l.b === a))) continue;
      const n = nearestOn(l.m, px, py);
      if (!best || n.d2 < best.d2) best = { ...n, len: l.m.length };
    }
    if (best) (bS[k] = best.s), (bLen[k] = best.len);
    else (bS[k] = px + py), (bLen[k] = W + H);
  }

  const info = regs.map((r, i) => {
    const lab = r.label ? [r.label[0] * s - X0, r.label[1] * s - Y0] : null;
    let maxD = 1;
    let sx = 0;
    let sy = 0;
    let n = 0;
    for (let k = 0; k < N; k++) {
      if (id[k] !== i + 1) continue;
      const x = k % W;
      const y = (k - x) / W;
      sx += x;
      sy += y;
      n++;
    }
    const c = n ? [sx / n, sy / n] : [0, 0];
    const L = lab || c;
    for (let k = 0; k < N; k++) {
      if (id[k] !== i + 1) continue;
      const x = k % W;
      const d = Math.hypot(x - L[0], (k - x) / W - L[1]);
      if (d > maxD) maxD = d;
    }
    return { id: r.id, index: i, label: L, centroid: c, maxD, n };
  });
  return { s, X0, Y0, W, H, id, sub, river, eOut, eIn, eProv, eCoast, eNb, near, rim, bS, bLen, pairOf, info };
}

/** Emit a row-major key grid as horizontal runs (null = skip). */
function emitRuns(g, keys, W, H, ox, oy) {
  for (let y = 0; y < H; y++) {
    let x = 0;
    while (x < W) {
      const k = keys[y * W + x];
      let e = x + 1;
      while (e < W && keys[y * W + e] === k) e++;
      if (k != null) g.rect(ox + x, oy + y, e - x, 1, k);
      x = e;
    }
  }
}

const pick = (o, id, dflt) => (o == null ? dflt : typeof o === "number" ? o : o[id] ?? dflt);

/**
 * A painted region map (canvas coordinates; the data sets the projection).
 * The sea fills the data's frame with turquoise shallows along every coast,
 * drifting wave dashes and twinkling glints; neighbours are plain land with a
 * `coast` shoreline and dotted borders; the regions get their fill keys and
 * a 1-px `edge` outline. Per-region controls, each a number for all regions
 * or { id: 0-1 }:
 *   reveal  fills a region with a Bayer wipe outward from its label point
 *           (unrevealed land is `land`, still outlined as one country)
 *   glow    a pulsing `glowKey` rim inside the region
 *   dim     steps the fill down with a `dimKey` ordered dither
 *   holes   the region's slot shows `hole` (a jigsaw piece lifted out)
 * borders: "auto" (internal borders appear where a fill is revealed), or a
 * draw-on progress 0-1 (number or { "A|B": u }) along each border line;
 * borderStyle "dashed" marches K/`borderAlt` dashes at `march` px/s.
 * provinces: dotted sub-region outlines. rivers: 1-px `river` lines on land.
 * Labels in `labelFont`: regions (`labelKey`, shown once revealed past
 * half), neighbours (`nbLabelKey`) and seas (`seaLabelKey`).
 */
export function regions(g, data, {
  x = 0, y = 0, scale = 1, t = 0, seed = 1,
  fills = null, edge = "K", coast = "j", sea = "M", shallow = "S", glint = "h", land = "g", foreign = null,
  reveal = null, glow = null, dim = null, holes = null, glowKey = "l", dimKey = "j", hole = "a",
  borders = "auto", borderStyle = "solid", borderAlt = "W", march = 6, dash = [3, 2],
  provinces = false, rivers = true, river = "S", waves = true,
  labels = true, labelFont = "pixelify", labelKey = "K", neighbourLabels = false, nbLabelKey = "j", seaLabels = false, seaLabelKey = "W",
} = {}) {
  const R = mapRaster(data, scale);
  const { W, H, id, info } = R;
  const regs = data.regions || [];
  const ox = Math.round(x) + R.X0;
  const oy = Math.round(y) + R.Y0;
  const fillOf = regs.map((r, i) => (fills && fills[r.id]) || r.key || String((i + 5) % 10));
  const rev = info.map((r) => pick(reveal, r.id, 1));
  const glw = info.map((r) => pick(glow, r.id, 0));
  const dm = info.map((r) => pick(dim, r.id, 0));
  const hl = info.map((r) => pick(holes, r.id, 0));
  const pulse = 0.72 + 0.28 * Math.sin(t * Math.PI * 1.6);
  const nbLand = foreign || land;
  const keys = new Array(W * H);
  // never dither behind a label
  const lboxes = [];
  if (labels) {
    regs.forEach((r, i) => {
      const at = r.tag || r.label;
      if (!at) return;
      const m = g.measure(r.name, { font: labelFont });
      lboxes.push([at[0] * scale - R.X0 - m.w / 2 - 1, at[1] * scale - R.Y0 - m.h / 2 - 1, m.w + 2, m.h + 2]);
    });
  }
  const inLabel = (lx, ly) => lboxes.some(([bx, by, bw, bh]) => lx >= bx && ly >= by && lx < bx + bw && ly < by + bh);
  const period = dash[0] + dash[1];
  const shift = t * march;
  for (let yy = 0; yy < H; yy++) {
    for (let xx = 0; xx < W; xx++) {
      const k = yy * W + xx;
      const a = id[k];
      const gx = xx + ox;
      const gy = yy + oy;
      let key;
      if (a === WATER) {
        const d = R.near[k];
        key = d === 1 ? shallow : d === 2 && (gx + gy) % 2 === 0 ? shallow : sea;
      } else if (a >= NB0) {
        key = nbLand;
        if (R.river[k] && rivers) key = river;
        if (R.eCoast[k]) key = coast;
        else if (R.eNb[k] && (gx + gy) % 2 === 0) key = coast;
      } else {
        const i = a - 1;
        const inf = info[i];
        const u = rev[i];
        const lx = xx - inf.label[0];
        const ly = yy - inf.label[1];
        const shown = u >= 1 || (u > 0 && Math.hypot(lx, ly) / inf.maxD < u * 1.25 - (0.25 * bay(gx, gy)) / 63);
        key = shown ? fillOf[i] : land;
        if (R.river[k] && rivers) key = river;
        if (hl[i] > 0 && dith(gx, gy, hl[i])) key = hole;
        else {
          if (dm[i] > 0 && !inLabel(xx, yy) && dith(gx, gy, dm[i] * 0.25)) key = dimKey;
          // glow: a band inside the outline that breathes between 1 and 2 px
          const gu = glw[i] * pulse;
          if (gu > 0.05 && R.rim[k] <= (gu > 0.6 ? 2 : 1)) key = glowKey;
        }
        if (provinces && R.eProv[k] && (gx + gy) % 2 === 0) key = edge;
        if (R.eIn[k]) {
          let draw;
          if (borders === "auto") draw = shown || rev[R.pairOf[k] - 1] >= 0.5;
          else {
            let pr = borders;
            if (typeof borders !== "number") {
              const A = regs[a - 1].id;
              const B = regs[R.pairOf[k] - 1].id;
              pr = borders[`${A}|${B}`] ?? borders[`${B}|${A}`] ?? 0;
            }
            draw = R.bLen[k] > 0 && R.bS[k] / R.bLen[k] <= pr;
          }
          if (draw) key = borderStyle === "dashed" && (((R.bS[k] - shift) % period) + period) % period >= dash[0] ? borderAlt : edge;
        }
        if (R.eOut[k]) key = edge;
      }
      keys[k] = key;
    }
  }
  // Sea life: wave dashes and glints on open water (never under a label).
  const boxes = [];
  if (seaLabels) for (const sl of data.seas || []) boxes.push(labelBox(g, sl, scale, x, y, labelFont));
  const free = (gx, gy) => !boxes.some(([bx, by, bw, bh]) => gx >= bx - 3 && gy >= by - 3 && gx < bx + bw + 3 && gy < by + bh + 3);
  if (waves) {
    const cw = 22;
    const ch = 12;
    for (let cy = 0; cy < H; cy += ch) {
      for (let cx = 0; cx < W; cx += cw) {
        const h0 = hash(seed, cx, cy);
        const life = (t / 3.2 + hash(seed, cx, cy, 7)) % 1;
        const bx = cx + Math.floor(hash(seed, cx, cy, 1) * (cw - 6)) + Math.round(Math.sin(t * 0.9 + h0 * 6.28) * 1.5);
        const by = cy + Math.floor(hash(seed, cx, cy, 2) * (ch - 2));
        const len = life < 0.15 || life > 0.85 ? 1 : life < 0.3 || life > 0.7 ? 2 : 3;
        if (life > 0.95) continue;
        for (let i = 0; i < len; i++) {
          const kx = bx + i;
          if (kx < 0 || kx >= W || by >= H) continue;
          const k = by * W + kx;
          if (id[k] === WATER && R.near[k] === 3 && free(kx + ox, by + oy)) keys[k] = shallow;
        }
      }
    }
    const st = step(t, 6);
    for (let cy = 4; cy < H; cy += 9) {
      for (let cx = 3; cx < W; cx += 13) {
        const hx = cx + Math.floor(hash(seed, cx, cy, 3) * 11);
        const hy = cy + Math.floor(hash(seed, cx, cy, 4) * 7);
        if (hx >= W || hy >= H) continue;
        const k = hy * W + hx;
        if (id[k] !== WATER || R.near[k] !== 3 || !free(hx + ox, hy + oy)) continue;
        const ph = (st + Math.floor(hash(seed, cx, cy, 5) * 40)) % 40;
        if (ph < 3) {
          keys[k] = glint;
          if (ph === 1) {
            if (hx > 0) keys[k - 1] = glint;
            if (hx + 1 < W) keys[k + 1] = glint;
          }
        }
      }
    }
  }
  emitRuns(g, keys, W, H, ox, oy);

  // Labels last, on clean ground.
  if (neighbourLabels) {
    for (const n of data.neighbours || []) {
      if (!n.label || (Array.isArray(neighbourLabels) && !neighbourLabels.includes(n.id))) continue;
      centreText(g, n.name, x + n.label[0] * scale, y + n.label[1] * scale, labelFont, nbLabelKey);
    }
  }
  if (labels) {
    info.forEach((inf, i) => {
      const r = regs[i];
      const want = labels === true ? true : labels[r.id];
      const at = r.tag || r.label;
      if (!want || !at || rev[i] < 0.5) return;
      // a name set off the shape (r.tag on the water) is written in the sea label colour
      const tx = Math.floor(at[0] * scale) - R.X0;
      const ty = Math.floor(at[1] * scale) - R.Y0;
      const wet = tx >= 0 && ty >= 0 && tx < W && ty < H && id[ty * W + tx] === WATER;
      centreText(g, typeof want === "string" ? want : r.name, x + at[0] * scale, y + at[1] * scale, labelFont, wet ? seaLabelKey : labelKey);
    });
  }
  if (seaLabels) {
    for (const sl of data.seas || []) {
      if (Array.isArray(seaLabels) && !seaLabels.includes(sl.id)) continue;
      centreText(g, (sl.lines || [sl.name]).join("\n"), x + sl.at[0] * scale, y + sl.at[1] * scale, labelFont, seaLabelKey);
    }
  }
}

function labelBox(g, sl, scale, x, y, font) {
  const str = (sl.lines || [sl.name]).join("\n");
  const m = g.measure(str, { font });
  return [Math.round(x + sl.at[0] * scale - m.w / 2), Math.round(y + sl.at[1] * scale - m.h / 2), m.w, m.h];
}

function centreText(g, str, cx, cy, font, color) {
  const m = g.measure(str, { font });
  g.text(str, Math.round(cx), Math.round(cy - m.h / 2), { font, color, align: "center" });
}

// ---------------------------------------------------------------------------
// The jigsaw: a region map, or any sprite, cut into pieces along the
// regions' shapes. Each pair of touching pieces gets one seeded jigsaw tab
// (a knob on one piece, the matching notch in the other), so every piece
// has its own edge shape. Pieces move independently; touching pieces share
// a single 1-px seam, a piece on its own gets a full outline.
// ---------------------------------------------------------------------------

/** Give every pair of touching pieces one knob/notch tab (in place on `asg`). */
function cutTabs(asg, W, H, n, { seed, r0, minEdge, allow = null, pairOk = null }) {
  // `allow` (optional mask): a tab is cut only where its whole shape falls on
  // allowed pixels of the other piece (the car keeps its tabs in the body
  // paint, out of the glass, wheels and lamps); boundary points are tried
  // from the boundary's centre outwards until one fits, else no tab. Without
  // it, the point nearest the centre takes the tab, clipped to the piece.
  const pairs = new Map();
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const a = asg[y * W + x];
      if (a < 0) continue;
      for (const [dx, dy] of [[1, 0], [0, 1]]) {
        if (x + dx >= W || y + dy >= H) continue;
        const b = asg[(y + dy) * W + x + dx];
        if (b < 0 || b === a) continue;
        const pk = Math.min(a, b) * 64 + Math.max(a, b);
        if (!pairs.has(pk)) pairs.set(pk, []);
        pairs.get(pk).push(x + dx * 0.5, y + dy * 0.5);
      }
    }
  }
  // the pixels of the other piece a tab at boundary point (px, py) claims
  const tabAt = (px, py, owner, other, r) => {
    let nx = 0;
    let ny = 0;
    for (let dy = -5; dy <= 5; dy++) {
      for (let dx = -5; dx <= 5; dx++) {
        const xx = Math.floor(px + dx);
        const yy = Math.floor(py + dy);
        if (xx < 0 || yy < 0 || xx >= W || yy >= H) continue;
        const v = asg[yy * W + xx];
        const sgn = v === other ? 1 : v === owner ? -1 : 0;
        nx += sgn * (xx + 0.5 - px);
        ny += sgn * (yy + 0.5 - py);
      }
    }
    const nl = Math.hypot(nx, ny) || 1;
    nx /= nl;
    ny /= nl;
    const hx = px + nx * (r + 0.6);
    const hy = py + ny * (r + 0.6);
    const neck = Math.max(0.9, r * 0.45);
    const take = [];
    let ok = true;
    for (let yy = Math.floor(py - 3 * r); yy <= py + 3 * r; yy++) {
      for (let xx = Math.floor(px - 3 * r); xx <= px + 3 * r; xx++) {
        const qx = xx + 0.5;
        const qy = yy + 0.5;
        const inHead = (qx - hx) ** 2 + (qy - hy) ** 2 <= r * r;
        const along = (qx - px) * nx + (qy - py) * ny;
        const across = Math.abs((qx - px) * -ny + (qy - py) * nx);
        if (!(inHead || (along >= -0.5 && along <= r + 0.6 && across <= neck))) continue;
        const inside = xx >= 0 && yy >= 0 && xx < W && yy < H;
        const k = yy * W + xx;
        if (inside && asg[k] === other && (!allow || allow[k])) take.push(k);
        else if (allow && along > 0.5 && !(inside && asg[k] === owner)) ok = false;
      }
    }
    return ok ? take : null;
  };
  const keys = [...pairs.keys()].sort((p, q) => p - q);
  for (const pk of keys) {
    const pts = pairs.get(pk);
    const m = pts.length / 2;
    if (m < minEdge) continue;
    const A = Math.floor(pk / 64);
    const B = pk % 64;
    if (pairOk && !pairOk(A, B)) continue;
    const owner = hash(seed, pk) < 0.5 ? A : B;
    const other = owner === A ? B : A;
    // the boundary point nearest the boundary's centre, nudged by the seed
    let cx = 0;
    let cy = 0;
    for (let i = 0; i < pts.length; i += 2) (cx += pts[i]), (cy += pts[i + 1]);
    cx = cx / m + (hash(seed, pk, 1) - 0.5) * Math.min(8, m / 4);
    cy = cy / m + (hash(seed, pk, 2) - 0.5) * Math.min(8, m / 4);
    const r = r0 * (0.85 + hash(seed, pk, 3) * 0.4);
    const idx = [];
    for (let i = 0; i < pts.length; i += 2) idx.push(i);
    const d2 = (i) => (pts[i] - cx) ** 2 + (pts[i + 1] - cy) ** 2;
    idx.sort((a, b) => d2(a) - d2(b) || a - b);
    for (const i of allow ? idx : idx.slice(0, 1)) {
      const take = tabAt(pts[i], pts[i + 1], owner, other, r);
      if (!take) continue;
      for (const k of take) asg[k] = owner;
      break;
    }
  }
}

/**
 * Keep each piece in one part: every 4-connected island but a piece's largest
 * joins the piece it shares the most border with (so a cut never leaves a
 * stray pixel flying with the wrong piece).
 */
function mergeIslands(asg, W, H, n) {
  for (let pass = 0; pass < 3; pass++) {
    const comp = new Int32Array(W * H).fill(-1);
    const comps = [];
    for (let k0 = 0; k0 < W * H; k0++) {
      if (asg[k0] < 0 || comp[k0] >= 0) continue;
      const id = comps.length;
      const px = [k0];
      comp[k0] = id;
      for (let q = 0; q < px.length; q++) {
        const k = px[q];
        const x = k % W;
        for (const kk of [x + 1 < W ? k + 1 : -1, x > 0 ? k - 1 : -1, k + W < W * H ? k + W : -1, k - W]) {
          if (kk >= 0 && comp[kk] < 0 && asg[kk] === asg[k0]) (comp[kk] = id), px.push(kk);
        }
      }
      comps.push({ piece: asg[k0], px });
    }
    const biggest = new Array(n).fill(-1);
    comps.forEach((c, id) => {
      if (biggest[c.piece] < 0 || c.px.length > comps[biggest[c.piece]].px.length) biggest[c.piece] = id;
    });
    let moved = false;
    comps.forEach((c, id) => {
      if (biggest[c.piece] === id) return;
      const touch = new Map();
      for (const k of c.px) {
        const x = k % W;
        for (const kk of [x + 1 < W ? k + 1 : -1, x > 0 ? k - 1 : -1, k + W < W * H ? k + W : -1, k - W]) {
          if (kk >= 0 && asg[kk] >= 0 && asg[kk] !== c.piece) touch.set(asg[kk], (touch.get(asg[kk]) || 0) + 1);
        }
      }
      let to = -1;
      let best = 0;
      for (const [p, v] of [...touch.entries()].sort((a, b) => a[0] - b[0])) if (v > best) (best = v), (to = p);
      if (to < 0) return;
      for (const k of c.px) asg[k] = to;
      moved = true;
    });
    if (!moved) break;
  }
}

/** Fill unassigned mask pixels from their nearest assigned neighbour (BFS). */
function growAssign(asg, mask, W, H) {
  let frontier = [];
  for (let k = 0; k < W * H; k++) if (mask[k] && asg[k] >= 0) frontier.push(k);
  while (frontier.length) {
    const next = [];
    for (const k of frontier) {
      const x = k % W;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const xx = x + dx;
        const yy = (k - x) / W + dy;
        if (xx < 0 || yy < 0 || xx >= W || yy >= H) continue;
        const kk = yy * W + xx;
        if (mask[kk] && asg[kk] < 0) (asg[kk] = asg[k]), next.push(kk);
      }
    }
    frontier = next;
  }
}

/** Pieces of a region map at a scale: [{ id, px: Int32Array (x,y pairs, raster coords) }]. Cached. */
const pieceCache = new WeakMap();
function mapPieces(data, scale, seed, tabs) {
  let c = pieceCache.get(data);
  if (!c) pieceCache.set(data, (c = new Map()));
  const ck = `${scale}|${seed}|${tabs}`;
  if (c.has(ck)) return c.get(ck);
  const R = mapRaster(data, scale);
  const { W, H } = R;
  const asg = new Int16Array(W * H).fill(-1);
  for (let k = 0; k < W * H; k++) if (isRegion(R.id[k])) asg[k] = R.id[k] - 1;
  if (tabs) cutTabs(asg, W, H, data.regions.length, { seed, r0: 2.6 * Math.max(0.6, scale), minEdge: 14 });
  const out = { R, asg, W, H };
  c.set(ck, out);
  return out;
}

/**
 * Jigsaw of a region map, or of a sprite cut along the regions.
 *   Map mode (sprite null): each region becomes a piece in its fill key.
 *   Sprite mode: `sprite(g)` draws in local coords inside `box` [x, y, w, h];
 *   `cut(id)` returns the piece's polygon in local coords (default: the
 *   regions stretched to fit the box), and leftover sprite pixels join the
 *   nearest piece. Pixels in `tint` keys take the piece's fill (so a red
 *   car becomes six coloured pieces), outlines and glass stay.
 * pieces: { id: { dx, dy, rot (radians), alpha 0-1 (Bayer), lift (px: a
 * dithered shadow under a raised piece), show, z } }. ghost: a key for a
 * dotted outline of an empty slot. labels: draw region names on the pieces.
 * (x, y) offsets the whole map (map mode) or places the box's local origin.
 */
export function jigsaw(g, data, {
  x = 0, y = 0, scale = 1, t = 0, seed = 1,
  fills = null, sprite = null, box = null, cut = null, tint = ["H", "e", "E"],
  pieces = {}, tabs = true, edge = "K", shadow = "a", ghost = null,
  labels = false, labelFont = "pixelify", labelKey = "K",
} = {}) {
  const regs = data.regions || [];
  const fillOf = regs.map((r, i) => (fills && fills[r.id]) || r.key || String((i + 5) % 10));
  let W;
  let H;
  let asg;
  let colour; // packed colour per local pixel
  let ox;
  let oy;
  let lab = [];
  if (!sprite) {
    const P = mapPieces(data, scale, seed, tabs);
    ({ W, H, asg } = P);
    ox = Math.round(x) + P.R.X0;
    oy = Math.round(y) + P.R.Y0;
    const pal = fillOf.map((k) => g.color(k));
    colour = (k) => pal[asg[k]];
    lab = P.R.info.map((inf) => inf.label);
  } else {
    const [bx, by, bw, bh] = box || [0, 0, 64, 32];
    W = bw;
    H = bh;
    ox = Math.round(x) + bx;
    oy = Math.round(y) + by;
    const fb = new Framebuffer(W, H);
    sprite(new Surface(fb, g.palette, { ox: -bx, oy: -by }));
    const mask = new Uint8Array(W * H);
    for (let k = 0; k < W * H; k++) mask[k] = fb.data[k] >>> 24 ? 1 : 0;
    asg = new Int16Array(W * H).fill(-1);
    let polys;
    if (cut) polys = regs.map((r) => cut(r.id).map(([px, py]) => [px - bx, py - by]));
    else {
      let b = [Infinity, Infinity, -Infinity, -Infinity];
      for (const r of regs) for (const [px, py] of r.poly) b = [Math.min(b[0], px), Math.min(b[1], py), Math.max(b[2], px), Math.max(b[3], py)];
      const sx = W / (b[2] - b[0]);
      const sy = H / (b[3] - b[1]);
      polys = regs.map((r) => r.poly.map(([px, py]) => [(px - b[0]) * sx, (py - b[1]) * sy]));
    }
    polys.forEach((p, i) => scanPoly(asg, W, H, p, i, (k) => mask[k] === 1));
    growAssign(asg, mask, W, H);
    if (tabs) cutTabs(asg, W, H, regs.length, { seed, r0: Math.max(1.6, Math.min(W, H) / 14), minEdge: 5 });
    const tintSet = new Set(tint.map((k) => g.color(k)));
    const pal = fillOf.map((k) => g.color(k));
    colour = (k) => (tintSet.has(fb.data[k]) ? pal[asg[k]] : fb.data[k]);
    lab = polys.map((p) => {
      let cx = 0;
      let cy = 0;
      let n = 0;
      for (let k = 0; k < W * H; k++) if (asg[k] === polys.indexOf(p)) (cx += k % W), (cy += Math.floor(k / W)), n++;
      return n ? [cx / n, cy / n] : [0, 0];
    });
  }
  // Pixel lists and centroids per piece.
  const n = regs.length;
  const lists = Array.from({ length: n }, () => []);
  for (let k = 0; k < W * H; k++) if (asg[k] >= 0) lists[asg[k]].push(k);
  const opt = regs.map((r) => ({ dx: 0, dy: 0, rot: 0, alpha: 1, lift: 0, show: true, z: 0, ...(pieces[r.id] || {}) }));
  const cen = lists.map((L) => {
    let cx = 0;
    let cy = 0;
    for (const k of L) (cx += k % W), (cy += Math.floor(k / W));
    return L.length ? [cx / L.length, cy / L.length] : [0, 0];
  });
  const order = regs.map((_, i) => i).filter((i) => opt[i].show && lists[i].length).sort((a, b) => {
    const za = opt[a].z || opt[a].lift + Math.hypot(opt[a].dx, opt[a].dy) * 0.01;
    const zb = opt[b].z || opt[b].lift + Math.hypot(opt[b].dx, opt[b].dy) * 0.01;
    return za - zb || a - b;
  });
  const rank = new Int16Array(n).fill(-1);
  order.forEach((i, r) => (rank[i] = r));
  // Output buffer: home box plus the farthest displacement.
  let mx = 2;
  for (const i of order) mx = Math.max(mx, Math.abs(opt[i].dx) + Math.abs(opt[i].rot) * Math.max(W, H) + 2, Math.abs(opt[i].dy) + opt[i].lift + Math.abs(opt[i].rot) * Math.max(W, H) + 2);
  const M = Math.ceil(Math.min(mx, 600));
  const BW = W + 2 * M;
  const BH = H + 2 * M;
  const own = new Int16Array(BW * BH).fill(-1);
  const col = new Uint32Array(BW * BH);
  const shad = new Uint8Array(BW * BH);
  const homeX = ox - M;
  const homeY = oy - M;
  const place = (i, write) => {
    const o = opt[i];
    const ddx = Math.round(o.dx);
    const ddy = Math.round(o.dy);
    if (!o.rot) {
      for (const k of lists[i]) {
        const lx = k % W;
        const ly = (k - lx) / W;
        const bx = lx + ddx + M;
        const by = ly + ddy + M;
        if (bx >= 0 && by >= 0 && bx < BW && by < BH) write(by * BW + bx, k);
      }
      return;
    }
    // rotation about the piece centroid, by inverse mapping (no holes)
    const [cx, cy] = cen[i];
    const c = Math.cos(o.rot);
    const s = Math.sin(o.rot);
    const set = new Set(lists[i]);
    const rad = Math.ceil(Math.sqrt(Math.max(...lists[i].map((k) => ((k % W) - cx) ** 2 + (Math.floor(k / W) - cy) ** 2)))) + 1;
    for (let ty = -rad; ty <= rad; ty++) {
      for (let tx = -rad; tx <= rad; tx++) {
        const sx = Math.round(cx + c * tx + s * ty);
        const sy = Math.round(cy - s * tx + c * ty);
        if (sx < 0 || sy < 0 || sx >= W || sy >= H) continue;
        const k = sy * W + sx;
        if (!set.has(k)) continue;
        const bx = Math.round(cx + tx) + ddx + M;
        const by = Math.round(cy + ty) + ddy + M;
        if (bx >= 0 && by >= 0 && bx < BW && by < BH) write(by * BW + bx, k);
      }
    }
  };
  // Ghost slots of pieces away from home.
  if (ghost) {
    for (let i = 0; i < n; i++) {
      const o = opt[i];
      const away = !o.show || o.alpha < 1 || Math.abs(o.dx) >= 1 || Math.abs(o.dy) >= 1 || o.rot;
      if (!away) continue;
      for (const k of lists[i]) {
        const lx = k % W;
        const ly = (k - lx) / W;
        const edgy = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => {
          const xx = lx + dx;
          const yy = ly + dy;
          return xx < 0 || yy < 0 || xx >= W || yy >= H || asg[yy * W + xx] !== i;
        });
        if (edgy && (lx + ly) % 2 === 0) g.px(ox + lx, oy + ly, ghost);
      }
    }
  }
  // Shadows under lifted pieces.
  for (const i of order) {
    const L = opt[i].lift;
    if (L < 1) continue;
    const sdx = Math.round(L * 0.6);
    const sdy = Math.round(L);
    place(i, (b) => {
      const bx = (b % BW) + sdx;
      const by = Math.floor(b / BW) + sdy;
      if (bx < BW && by < BH) shad[by * BW + bx] = 1;
    });
  }
  for (const i of order) {
    const a = opt[i].alpha;
    place(i, (b, k) => {
      if (a < 1 && !dith((b % BW) + homeX, Math.floor(b / BW) + homeY, a)) return;
      own[b] = i;
      col[b] = colour(k);
    });
  }
  const ink = g.color(edge);
  const shk = g.color(shadow);
  const keys = new Array(BW * BH);
  for (let by = 0; by < BH; by++) {
    for (let bx = 0; bx < BW; bx++) {
      const b = by * BW + bx;
      const a = own[b];
      if (a < 0) {
        keys[b] = shad[b] && (bx + homeX + by + homeY) % 2 === 0 ? shk : null;
        continue;
      }
      let e = false;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const xx = bx + dx;
        const yy = by + dy;
        const v = xx < 0 || yy < 0 || xx >= BW || yy >= BH ? -1 : own[yy * BW + xx];
        if (v !== a && (v < 0 || rank[v] < rank[a])) e = true;
      }
      keys[b] = e ? ink : col[b];
    }
  }
  emitRuns(g, keys, BW, BH, homeX, homeY);
  if (labels) {
    order.forEach((i) => {
      if (opt[i].alpha < 0.5 || !lab[i]) return;
      const want = labels === true ? regs[i].name : labels[regs[i].id];
      if (!want) return;
      centreText(g, typeof want === "string" ? want : regs[i].name, ox + lab[i][0] + Math.round(opt[i].dx), oy + lab[i][1] + Math.round(opt[i].dy), labelFont, labelKey);
    });
  }
  return { centres: Object.fromEntries(regs.map((r, i) => [r.id, [ox + cen[i][0] + opt[i].dx, oy + cen[i][1] + opt[i].dy]])) };
}

// ---------------------------------------------------------------------------
// The car jigsaw: the hero hatchback (side view) cut into six chunky
// car-part pieces with interlocking tabs, one per region, so the cut car
// still reads as a car. The map-shaped `jigsaw` above is unchanged.
// ---------------------------------------------------------------------------

/** Arc (bump) of points around a wheel centre, from angle a0 to a1 (radians), in car metres. */
const arcPts = (cx, cy, r, a0, a1, n = 9) => Array.from({ length: n }, (_, i) => {
  const a = a0 + ((a1 - a0) * i) / (n - 1);
  return [cx + Math.cos(a) * r, cy + Math.sin(a) * r];
});

/**
 * The six pieces of the side-view hatchback, in car metres (x from the rear
 * bumper, nose to the right; y up from the ground), for a 3.49 m car with
 * axles at 0.64 and 2.79 m. Later pieces overwrite earlier ones, and car
 * pixels outside every polygon join the nearest piece. Each piece follows
 * a real part: the tail (rear quarter panel and tail lamp, below the belt),
 * the roof (the whole greenhouse above the belt: hatch, C-pillar, both side
 * windows, B-pillar, windscreen and roof), the door (with its handle), the
 * nose (bonnet, front wing, headlamp), and the two wheel corners (wheel,
 * arch, sill end, bumper end). No cut runs through glass. Tabs are cut only
 * between body panels and only where the whole tab is body paint; the wheel
 * corners slot in without tabs; stray islands rejoin a neighbour.
 */
export const CAR_CUT = (() => {
  // The cuts follow the car's own lines (CAR_MODELS.classic), so no piece
  // splits a window: the greenhouse (hatch, both side windows, windscreen
  // and roof) comes off whole above the belt.
  const sh = 0.86; // the belt cut (glass at 0.97; the door handle at 0.8 stays on the door)
  const xr = 1.25; // door rear seam (the B-pillar)
  const xf = 2.58; // door front seam
  const yw = 0.5; // top of the wheel corners
  const rb = 0.37; // wheel bump radius around the axle (the tyre, 0.275, and its arch)
  const bump = (ax, xa, xb) => [[xa, -0.6], [xb, -0.6], [xb, yw], ...arcPts(ax, 0.275, rb, Math.asin((yw - 0.275) / rb), Math.PI - Math.asin((yw - 0.275) / rb)).filter(([x]) => x > xa && x < xb), [xa, yw]];
  return [
    { id: "SI", part: "tail", poly: [[-0.6, yw], [xr, yw], [xr, sh], [-0.6, sh]] },
    { id: "HR", part: "roof", poly: [[-0.6, sh], [xf + 0.06, sh], [xf + 0.06, 1.7], [-0.6, 1.7]] },
    { id: "BA", part: "door", poly: [[xr, -0.6], [xf, -0.6], [xf, sh], [xr, sh]] },
    { id: "RS", part: "nose", poly: [[xf, yw], [4.2, yw], [4.2, 1.7], [xf + 0.06, 1.7], [xf + 0.06, sh], [xf, sh]] },
    { id: "ME", part: "rear wheel", poly: bump(0.64, -0.6, xr) },
    { id: "MK", part: "front wheel", poly: bump(2.79, xf - 0.2, 4.2) },
  ];
})();

/** Default regions of the car jigsaw: ids, names and region fill keys (5 6 7 8 9 0). */
export const CAR_PIECES = [
  { id: "SI", name: "SLOVENIA", key: "5" },
  { id: "HR", name: "CROATIA", key: "6" },
  { id: "BA", name: "BOSNIA", key: "7" },
  { id: "RS", name: "SERBIA", key: "8" },
  { id: "ME", name: "MONTENEGRO", key: "9" },
  { id: "MK", name: "MACEDONIA", key: "0" },
];

// Sentinel colours: the car is drawn once with these as its body keys, so its
// body pixels can be recoloured per piece; everything else (ink, glass,
// wheels, lamps, chrome) keeps the palette's colours.
const SENT = { H: "#fe0201", E: "#fe0202", e: "#fe0203" };

const carJigCache = new WeakMap();
function carJigLayout(palette, S, facing, seed, tabs, car) {
  let c = carJigCache.get(palette);
  if (!c) carJigCache.set(palette, (c = new Map()));
  const ck = `${S}|${facing}|${seed}|${tabs}|${JSON.stringify(car)}`;
  if (c.has(ck)) return c.get(ck);
  if (c.size > 64) c.clear();
  const L = 3.49;
  const pad = Math.max(3, Math.ceil(S * 0.12));
  const cw = Math.round(L * S);
  const ch = Math.round(1.39 * S);
  const W = cw + 2 * pad;
  const H = ch + pad + 1;
  const gx = pad + Math.round(cw / 2); // ground point (box local)
  const gy = H - 1;
  const fb = new Framebuffer(W, H);
  const s = new Surface(fb, palette);
  hatchback(s, gx, gy, { scale: S, facing, shadow: false, body: SENT.H, shade: SENT.E, light: SENT.e, seed, ...car });
  const mask = new Uint8Array(W * H);
  for (let k = 0; k < W * H; k++) mask[k] = fb.data[k] >>> 24 ? 1 : 0;
  const x0 = gx - cw / 2;
  const toLocal = ([mx, my]) => [facing < 0 ? x0 + cw - mx * S : x0 + mx * S, gy + 1 - my * S];
  const asg = new Int16Array(W * H).fill(-1);
  CAR_CUT.forEach((p, i) => scanPoly(asg, W, H, p.poly.map(toLocal), i, (k) => mask[k] === 1));
  growAssign(asg, mask, W, H);
  const sent = { [palette.get(SENT.H)]: "H", [palette.get(SENT.E)]: "E", [palette.get(SENT.e)]: "e" };
  if (tabs) {
    const body = new Uint8Array(W * H);
    const inkC = palette.get("K");
    for (let k = 0; k < W * H; k++) body[k] = sent[fb.data[k]] || fb.data[k] === inkC ? 1 : 0;
    // body panels interlock; the wheel corners just slot in (a tab on the arch would be a 1-px hook)
    const wheel = (i) => CAR_CUT[i].part.endsWith("wheel");
    cutTabs(asg, W, H, CAR_CUT.length, { seed, r0: Math.max(1.5, S * 0.1), minEdge: Math.max(4, Math.round(S * 0.25)), allow: body, pairOk: (a, b) => !wheel(a) && !wheel(b) });
  }
  mergeIslands(asg, W, H, CAR_CUT.length);
  const role = new Array(W * H).fill(null); // "H" | "E" | "e" for body pixels
  for (let k = 0; k < W * H; k++) role[k] = sent[fb.data[k]] || null;
  const lists = CAR_CUT.map(() => []);
  for (let k = 0; k < W * H; k++) if (asg[k] >= 0) lists[asg[k]].push(k);
  const cen = lists.map((Lk) => {
    let sx = 0;
    let sy = 0;
    for (const k of Lk) (sx += k % W), (sy += Math.floor(k / W));
    return Lk.length ? [sx / Lk.length, sy / Lk.length] : [0, 0];
  });
  // distance (1, 2, 3+) of each body pixel from the edge of its piece's body
  const rimD = new Uint8Array(W * H).fill(9);
  let front = [];
  for (let k = 0; k < W * H; k++) {
    if (!role[k]) continue;
    const lx = k % W;
    const ly = (k - lx) / W;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const xx = lx + dx;
      const yy = ly + dy;
      const kk = yy * W + xx;
      if (xx < 0 || yy < 0 || xx >= W || yy >= H || asg[kk] !== asg[k] || (!role[kk] && fb.data[kk] === palette.get("K"))) {
        rimD[k] = 1;
        front.push(k);
        break;
      }
    }
  }
  for (let d = 2; d <= 3 && front.length; d++) {
    const next = [];
    for (const k of front) {
      const lx = k % W;
      for (const dd of [1, -1, W, -W]) {
        const kk = k + dd;
        if (kk < 0 || kk >= W * H || (dd === 1 && lx === W - 1) || (dd === -1 && lx === 0)) continue;
        if (role[kk] && asg[kk] === asg[k] && rimD[kk] > d) (rimD[kk] = d), next.push(kk);
      }
    }
    front = next;
  }
  const out = { W, H, gx, gy, fb, asg, role, lists, cen, mask, rimD };
  c.set(ck, out);
  return out;
}

const easeOut3 = (u) => 1 - (1 - u) ** 3;

/**
 * The hero hatchback, side view, cut into six car-part jigsaw pieces with
 * interlocking tabs: tail (SI, 5), roof (HR, 6), door (BA, 7), nose (RS, 8),
 * rear wheel corner (ME, 9), front wheel corner (MK, 0). (x, y) is the
 * ground point under the middle of the assembled car, as in
 * vehicles.hatchback. Scale in px/m: 22 (medium, 77x31) and 44 (close) are
 * the jigsaw scales; 11 still reads but its tabs are 1-2 px.
 *
 *   fill      "region" (each piece's body in its region key) | "body" (the
 *             red car, cut) | "rim" (red body, a 1-px region rim inside each
 *             piece's edge); per piece in `fills`: { SI: "body", HR: "5" }
 *             (a mode or any key)
 *             | "solid" (the whole piece, glass and wheels too, flat in its
 *             region key with a K outline all round: reads as six republic
 *             pieces, not car parts)
 *   bevel     solid only: key of a dithered sheen inside each piece's top
 *             edge (default "W"; null for none); bevelShade the same inside
 *             the bottom edge (default null)
 *   pieces    { id: { key, name } } overrides of CAR_PIECES (region keys)
 *   progress  0-1 assembly: each piece flies from `from[id]` (canvas px,
 *             e.g. its region's centre on the map) to its slot along an arc,
 *             one after another in `order` (`stagger` apart), lands with an
 *             ease-out and clicks in with a 1-frame flash. 1 = assembled.
 *             Run it backwards to send the pieces home.
 *   dp        progress per frame (flash length: one frame; default 1/45,
 *             a 1.5 s assembly at 30 fps); flash false turns it off
 *   arc       px the flight path rises above the straight line (default 24)
 *   lift      px of the dithered drop shadow under a piece in flight
 *   offset    { id: { dx, dy, show } }: extra per-piece offsets (a gap, a
 *             piece held out, a piece missing); show false hides it
 *   ghost     key for a dotted outline of each empty slot
 *   labels    true | { id: text }: names on the pieces in flight
 *   car       extra vehicles.hatchback options (model, state, glass...)
 *   wheels    draw the wheels (default true)
 * Pure: the same arguments give the same pixels. Returns { home: { id:
 * [x, y] }, at: { id: [x, y] }, box: [x, y, w, h] } (piece centres).
 */
export function carJigsaw(g, x, y, {
  scale = 22, facing = 1, seed = 1, t = 0,
  fill = "region", fills = null, pieces = null,
  progress = 1, from = null, order = null, stagger = 0.12, arc = 24, lift = 3,
  dp = 1 / 45, flash = true, flashKey = "W", sparkKey = "Y",
  offset = null, ghost = null, tabs = true, edge = "K", shadow = "a",
  labels = false, labelFont = "pixelify", labelKey = "W", car = null, ground = true,
  bevel = "W", bevelShade = null,
} = {}) {
  const S = Math.max(4, Math.round(scale));
  const P = carJigLayout(g.palette, S, facing < 0 ? -1 : 1, seed, tabs, car || {});
  const { W, H, fb, asg, role, lists, cen } = P;
  const n = CAR_CUT.length;
  const defs = CAR_CUT.map((c) => ({ ...CAR_PIECES.find((p) => p.id === c.id), ...((pieces && pieces[c.id]) || {}) }));
  const ox = Math.round(x) - P.gx;
  const oy = Math.round(y) - P.gy;
  // Flight schedule.
  const ids = CAR_CUT.map((c) => c.id);
  const seq = (order || ids).filter((id) => ids.includes(id));
  for (const id of ids) if (!seq.includes(id)) seq.push(id);
  const st = Math.max(0, Math.min(stagger, 0.8 / Math.max(1, n - 1)));
  const span = Math.max(0.05, 1 - st * (n - 1));
  const prog = Math.max(0, Math.min(1, progress));
  const opt = CAR_CUT.map((c, i) => {
    const slot = seq.indexOf(c.id);
    const arrive = st * slot + span;
    const u = Math.max(0, Math.min(1, (prog - st * slot) / span));
    const homeC = [ox + cen[i][0], oy + cen[i][1]];
    let dx = 0;
    let dy = 0;
    let lf = 0;
    if (from && from[c.id] && u < 1) {
      const sx = from[c.id][0] - homeC[0];
      const sy = from[c.id][1] - homeC[1];
      const e = easeOut3(u);
      // quadratic Bezier from the start offset to 0, its control point lifted by `arc`
      const mx = sx / 2;
      const my = sy / 2 - arc;
      const a = 1 - e;
      dx = a * a * sx + 2 * a * e * mx;
      dy = a * a * sy + 2 * a * e * my;
      lf = Math.round(Math.sin(Math.PI * Math.min(1, e * 1.15)) * lift);
      if (lf < 0) lf = 0;
    }
    const o = (offset && offset[c.id]) || {};
    dx += o.dx || 0;
    dy += o.dy || 0;
    // the click: one frame, the last frame before the piece is home (so a
    // progress held at 1 never keeps flashing); the piece is drawn home
    const fl = flash !== false && !!from && dp > 0 && prog < arrive && prog >= arrive - dp;
    if (fl) (dx = o.dx || 0), (dy = o.dy || 0), (lf = 0);
    return { dx: Math.round(dx), dy: Math.round(dy), lift: lf, show: o.show !== false, u, slot, flash: !!fl, home: homeC };
  });
  const away = (o) => o.dx !== 0 || o.dy !== 0 || !o.show;
  const fillOf = defs.map((d) => (fills && fills[d.id]) || fill);
  // Draw order: settled pieces first, then flying ones (later arrivals on top).
  const drawOrder = [...Array(n).keys()].filter((i) => opt[i].show && lists[i].length).sort((a, b) => (away(opt[a]) - away(opt[b])) || (opt[a].slot - opt[b].slot));
  const rank = new Int16Array(n).fill(-1);
  drawOrder.forEach((i, r) => (rank[i] = r));
  let M = 2;
  for (const i of drawOrder) M = Math.max(M, Math.abs(opt[i].dx) + 2, Math.abs(opt[i].dy) + opt[i].lift + 2);
  M = Math.ceil(Math.min(M, 700));
  const BW = W + 2 * M;
  const BH = H + 2 * M;
  const own = new Int16Array(BW * BH).fill(-1);
  const src = new Int32Array(BW * BH).fill(-1);
  const shad = new Uint8Array(BW * BH);
  const hx = ox - M;
  const hy = oy - M;
  // Ghost slots.
  if (ghost) {
    for (let i = 0; i < n; i++) {
      if (!away(opt[i])) continue;
      for (const k of lists[i]) {
        const lx = k % W;
        const ly = (k - lx) / W;
        const edgy = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([ex, ey]) => {
          const xx = lx + ex;
          const yy = ly + ey;
          return xx < 0 || yy < 0 || xx >= W || yy >= H || asg[yy * W + xx] !== i;
        });
        if (edgy && (lx + ly) % 2 === 0) g.px(ox + lx, oy + ly, ghost);
      }
    }
  }
  // A ground shadow under the assembled car (only under pieces at home).
  if (ground) {
    const homeCount = drawOrder.filter((i) => !away(opt[i])).length;
    if (homeCount) {
      const x0 = ox + P.gx - Math.round((3.49 * S) / 2) + Math.round(S * 0.1);
      const x1 = ox + P.gx + Math.round((3.49 * S) / 2) - Math.round(S * 0.1);
      g.rect(x0 + 1, oy + P.gy, x1 - x0 - 2, 1, shadow);
    }
  }
  for (const i of drawOrder) {
    const o = opt[i];
    if (o.lift < 1) continue;
    const sdx = Math.round(o.lift * 0.6);
    const sdy = o.lift;
    for (const k of lists[i]) {
      const bx = (k % W) + o.dx + M + sdx;
      const by = Math.floor(k / W) + o.dy + M + sdy;
      if (bx >= 0 && by >= 0 && bx < BW && by < BH) shad[by * BW + bx] = 1;
    }
  }
  for (const i of drawOrder) {
    const o = opt[i];
    for (const k of lists[i]) {
      const bx = (k % W) + o.dx + M;
      const by = Math.floor(k / W) + o.dy + M;
      if (bx < 0 || by < 0 || bx >= BW || by >= BH) continue;
      own[by * BW + bx] = i;
      src[by * BW + bx] = k;
    }
  }
  const ink = g.color(edge);
  const shk = g.color(shadow);
  const flk = g.color(flashKey);
  const out = new Array(BW * BH).fill(null);
  const D4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  for (let by = 0; by < BH; by++) {
    for (let bx = 0; bx < BW; bx++) {
      const b = by * BW + bx;
      const a = own[b];
      if (a < 0) {
        if (shad[b] && (bx + hx + by + hy) % 2 === 0) out[b] = shk;
        continue;
      }
      const k = src[b];
      const lx = k % W;
      const ly = (k - lx) / W;
      let edgeInk = false;
      for (const [dx, dy] of D4) {
        const xx = bx + dx;
        const yy = by + dy;
        const v = xx < 0 || yy < 0 || xx >= BW || yy >= BH ? -1 : own[yy * BW + xx];
        if (v === a) continue;
        if (v >= 0) {
          if (rank[v] < rank[a]) edgeInk = true; // one seam, drawn by the piece on top
          continue;
        }
        // open space: ink an exposed cut, keep the car's own silhouette
        const nx = lx + dx;
        const ny = ly + dy;
        if (nx >= 0 && ny >= 0 && nx < W && ny < H && P.mask[ny * W + nx]) edgeInk = true;
      }
      const own0 = fb.data[k];
      const solid = fillOf[a] === "solid";
      if (solid && !edgeInk) {
        // solid pieces: the silhouette is inked too, so each piece is one
        // clean K-outlined shape in its region key
        for (const [dx, dy] of D4) {
          const xx = bx + dx;
          const yy = by + dy;
          if (xx < 0 || yy < 0 || xx >= BW || yy >= BH || own[yy * BW + xx] < 0) edgeInk = true;
        }
      }
      if (edgeInk) out[b] = ink;
      else if (opt[a].flash) out[b] = solid ? flk : own0 === ink ? ink : flk;
      else if (solid) {
        // flat region key; a dithered sheen just inside the top edge (and an
        // optional shade inside the bottom edge) gives the piece some body
        const inA = (yy) => yy >= 0 && yy < BH && own[yy * BW + bx] === a;
        const chk = (bx + hx + by + hy) % 2 === 0;
        let key = defs[a].key;
        if (bevel && inA(by - 1) && !inA(by - 2) && chk) key = bevel;
        else if (bevelShade && inA(by + 1) && !inA(by + 2) && chk) key = bevelShade;
        out[b] = g.color(key);
      } else {
        const r = role[k];
        const f = fillOf[a];
        if (!r || f === "body") out[b] = r ? g.color(r) : own0;
        else if (f === "rim") out[b] = g.color(P.rimD[k] <= 2 ? defs[a].key : r);
        else out[b] = g.color(f === "region" ? defs[a].key : f);
      }
    }
  }
  // Click sparks: four 2-px ticks around a piece on its flash frame.
  for (const i of drawOrder) {
    if (!opt[i].flash) continue;
    const [cx, cy] = [Math.round(cen[i][0]) + M, Math.round(cen[i][1]) + M];
    const r = Math.max(4, Math.round(Math.sqrt(lists[i].length) * 0.75));
    for (const [ex, ey] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      for (let d = 0; d < 2; d++) {
        const bx = cx + ex * (r + d);
        const by = cy + ey * (Math.round(r * 0.6) + d);
        if (bx >= 0 && by >= 0 && bx < BW && by < BH && own[by * BW + bx] < 0) out[by * BW + bx] = g.color(sparkKey);
      }
    }
  }
  emitRuns(g, out, BW, BH, hx, hy);
  const at = {};
  const home = {};
  CAR_CUT.forEach((c, i) => {
    home[c.id] = [ox + cen[i][0], oy + cen[i][1]];
    at[c.id] = [home[c.id][0] + opt[i].dx, home[c.id][1] + opt[i].dy];
  });
  if (labels) {
    for (const i of drawOrder) {
      if (!away(opt[i])) continue;
      const id = CAR_CUT[i].id;
      const want = labels === true ? defs[i].name : labels[id];
      if (!want) continue;
      const m = g.measure(want, { font: labelFont });
      const [cx, cy] = at[id];
      g.text(want, Math.round(cx), Math.round(cy - H * 0.5 - m.h - 2), { font: labelFont, color: labelKey, align: "center" });
    }
  }
  return { home, at, box: [ox, oy, W, H] };
}

// ---------------------------------------------------------------------------
// Paths and route lines
// ---------------------------------------------------------------------------

/**
 * A smooth path through `points` (canvas px): a cardinal spline, `smooth`
 * 0 (straight segments) to 1 (Catmull-Rom). Distances `s` are in px along it.
 *   length, point(s) -> [x, y], angle(s) -> radians, at(u) -> point at u 0-1,
 *   pixels() -> the path's clean 1-px pixel run [{ x, y, s }],
 *   drawTo(g, s0, s1, { key, dash: [on, off] | null, march (px), width,
 *          casing, shadow, head }) draws the stretch s0..s1: dashes march
 *          with `march`, `casing` is a 1-px outline key, `shadow` a 1-px
 *          drop shadow (down-right), `head` a bright tip key.
 * Drive anything that travels the path with s, so it follows the curves.
 */
export function makePath(points, { smooth = 0.5 } = {}) {
  const P = points.map(([x, y]) => [x, y]);
  const dense = [P[0]];
  const tension = Math.max(0, Math.min(1, smooth));
  for (let i = 0; i + 1 < P.length; i++) {
    const p0 = P[Math.max(0, i - 1)];
    const p1 = P[i];
    const p2 = P[i + 1];
    const p3 = P[Math.min(P.length - 1, i + 2)];
    const m1 = [((p2[0] - p0[0]) / 2) * tension, ((p2[1] - p0[1]) / 2) * tension];
    const m2 = [((p3[0] - p1[0]) / 2) * tension, ((p3[1] - p1[1]) / 2) * tension];
    const len = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]);
    const n = Math.max(2, Math.ceil(len / 0.5));
    for (let j = 1; j <= n; j++) {
      const u = j / n;
      const u2 = u * u;
      const u3 = u2 * u;
      const h00 = 2 * u3 - 3 * u2 + 1;
      const h10 = u3 - 2 * u2 + u;
      const h01 = -2 * u3 + 3 * u2;
      const h11 = u3 - u2;
      dense.push([h00 * p1[0] + h10 * m1[0] + h01 * p2[0] + h11 * m2[0], h00 * p1[1] + h10 * m1[1] + h01 * p2[1] + h11 * m2[1]]);
    }
  }
  const m = measured(dense);
  const L = m.length;
  const locate = (s) => {
    const ss = Math.max(0, Math.min(L, s));
    let lo = 0;
    let hi = m.cum.length - 1;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (m.cum[mid] <= ss) lo = mid;
      else hi = mid;
    }
    const seg = m.cum[hi] - m.cum[lo] || 1;
    const f = (ss - m.cum[lo]) / seg;
    return [dense[lo][0] + (dense[hi][0] - dense[lo][0]) * f, dense[lo][1] + (dense[hi][1] - dense[lo][1]) * f];
  };
  let pix = null;
  const pixels = () => {
    if (pix) return pix;
    const out = [];
    let last = null;
    for (let s = 0; s <= L + 0.01; s += 0.25) {
      const [px, py] = locate(s);
      const x = Math.round(px);
      const y = Math.round(py);
      if (last && last.x === x && last.y === y) continue;
      out.push((last = { x, y, s }));
    }
    // drop L-corners against the last pixel kept, so the run is a clean 8-connected line
    pix = [];
    for (let i = 0; i < out.length; i++) {
      const a = pix[pix.length - 1];
      const b = out[i + 1];
      if (a && b && Math.abs(a.x - b.x) === 1 && Math.abs(a.y - b.y) === 1) continue;
      pix.push(out[i]);
    }
    return pix;
  };
  const path = {
    length: L,
    points: P,
    point: locate,
    at: (u) => locate(u * L),
    angle(s) {
      const a = locate(s - 1);
      const b = locate(s + 1);
      return Math.atan2(b[1] - a[1], b[0] - a[0]);
    },
    pixels,
    drawTo(g, s0, s1, { key = "x", dash = null, march = 0, width = 1, casing = null, shadow = null, head = null } = {}) {
      const px = pixels();
      const lo = Math.min(s0, s1);
      const hi = Math.max(s0, s1);
      const period = dash ? dash[0] + dash[1] : 0;
      const vis = px.filter((p) => p.s >= lo && p.s <= hi && (!dash || (((p.s - march) % period) + period) % period < dash[0]));
      const half = Math.floor((width - 1) / 2);
      if (casing) for (const p of vis) g.rect(p.x - half - 1, p.y - half - 1, width + 2, width + 2, casing);
      if (shadow) for (const p of vis) g.rect(p.x - half + 1, p.y - half + 1, width, width, shadow);
      for (const p of vis) g.rect(p.x - half, p.y - half, width, width, key);
      if (head && hi > lo) {
        const [hx, hy] = locate(s1);
        g.rect(Math.round(hx) - half, Math.round(hy) - half, width, width, head);
      }
    },
  };
  return path;
}

const asPath = (p) => (p && typeof p.drawTo === "function" ? p : makePath(p));

/**
 * A route line on a map along `path` (a makePath or a point list), drawn on
 * from `from` to `to` (fractions 0-1, so a line grows with `to`).
 *   lit:    `key` (2 px wide) on a 1-px `shadow`, light pulses `pulse`
 *           running along it toward the end (`speed` px/s) and a bright
 *           growing tip while it draws on
 *   dark:   the line in `dark`, no pulses
 *   broken: snapped at `breakAt` (0-1): `snap` 0-1 is the time since the
 *           break; the ends recoil 2 px with a spark, then the line fades
 *           from `key` to `dark` (Bayer).
 * dash [on, off] makes a dotted supply line whose dots march with t.
 */
export function routeLine(g, path, {
  from = 0, to = 1, key = "x", dark = "a", shadow = "K", casing = null, pulse = "l", state = "lit", breakAt = null, snap = 1,
  width = 2, dash = null, speed = 14, t = 0, spark = "Y",
} = {}) {
  const P = asPath(path);
  const L = P.length;
  const s0 = from * L;
  const s1 = to * L;
  if (s1 <= s0) return;
  const march = t * speed;
  const opts = { width, dash, march, casing };
  if (state === "dark") {
    P.drawTo(g, s0, s1, { ...opts, key: dark, shadow });
    return;
  }
  if (state === "broken" && breakAt != null) {
    const sb = breakAt * L;
    const u = Math.max(0, Math.min(1, snap));
    // the ends recoil 3 px fast, settle back 1 px; the colour drains after
    const recoil = u < 0.12 ? (u / 0.12) * 3 : 3 - Math.min(1, (u - 0.12) / 0.2);
    const gap = u > 0 ? Math.max(1, Math.round(recoil)) : 0;
    const fade = Math.max(0, Math.min(1, (u - 0.25) / 0.6));
    const draw = (a, b) => {
      if (b <= a) return;
      P.drawTo(g, a, b, { ...opts, key: dark, shadow });
      if (fade < 1) P.drawTo(g.opacity(1 - fade), a, b, { ...opts, key });
    };
    draw(s0, Math.min(s1, sb - gap));
    draw(Math.max(s0, sb + gap), s1);
    if (u > 0 && u < 0.35) {
      const [bx, by] = P.point(sb);
      const st = step(u * 3, 10);
      for (let i = 0; i < 5; i++) {
        const a = hash(7, i, st) * Math.PI * 2;
        const r = 2 + u * 12 * hash(9, i);
        g.px(Math.round(bx + Math.cos(a) * r), Math.round(by + Math.sin(a) * r), i % 2 ? spark : pulse);
      }
    }
    return;
  }
  P.drawTo(g, s0, s1, { ...opts, key, shadow });
  // light running along the line toward its end
  const gap = 18;
  const half = Math.floor((width - 1) / 2);
  const per = dash ? dash[0] + dash[1] : 0;
  for (const p of P.pixels()) {
    if (p.s < s0 || p.s > s1) continue;
    if (dash && (((p.s - march) % per) + per) % per >= dash[0]) continue;
    const ph = (((p.s - t * speed * 1.6) % gap) + gap) % gap;
    if (ph < 2) g.rect(p.x - half, p.y - half, width, width, pulse);
  }
  // a bright growing tip while the line draws on
  if (to < 1) {
    const [hx, hy] = P.point(s1);
    const X = Math.round(hx) - half;
    const Y = Math.round(hy) - half;
    if (shadow) g.rect(X + 1, Y + 1, width + 1, width + 1, shadow);
    g.rect(X - 1, Y, width + 2, width, pulse);
    g.rect(X, Y - 1, width, width + 2, pulse);
    g.rect(X, Y, width, width, "W");
  }
}

// ---------------------------------------------------------------------------
// Map tokens and arrows
// ---------------------------------------------------------------------------

// Token sprites: B = body key, b = body light, d = body dark, w = glass,
// W = cream, c = crate wood, C = crate dark, r = region band.
const TOKENS = {
  car: [
    "..KKKK..",
    ".KwwBBK.",
    "KBBBBBBK",
    ".KK..KK.",
  ],
  crate: [
    "KKKK",
    "KrcK",
    "KrrK",
    "KKKK",
  ],
  coin: [
    ".KKK.",
    "KbBBK",
    "KBdBK",
    "KBBdK",
    ".KKK.",
  ],
  sack: [
    ".K.K.",
    "KWKWK",
    "KWWWK",
    "KWWsK",
    ".KKK.",
  ],
  ship: [
    "......KK....",
    "....KKBKK...",
    "...KWWWWK...",
    "KKKKKKKKKKKK",
    ".KBBBBBBBBK.",
    "..KKKKKKKK..",
  ],
  train: [
    ".KKKK.......",
    "KwwBBKKKKKKK",
    "KBBBBKBBBBBK",
    ".KK.KKK.KK..",
  ],
  star: [
    "..B..",
    "BBBBB",
    ".BbB.",
    ".B.B.",
    "B...B",
  ],
};
const TOKEN_KEYS = { car: "H", crate: "6", coin: "G", sack: "W", ship: "W", train: "H", star: "Y" };
const LIGHT = { H: "e", G: "L", O: "l", C: "h", R: "k", Y: "l" };
const DARK = { H: "E", G: "t", O: "o", C: "i", R: "r", Y: "y" };

/**
 * A small map token, centred on (x, y): kind car (8x4), crate (4x4), coin
 * (5x5), sack (5x5), ship (12x6), train (12x4), star (5x5). `key` is the body
 * (the crate's band: a region key). Bobs 1 px on a 10 fps step; `facing` -1
 * mirrors it.
 */
export function token(g, x, y, { kind = "car", key = null, t = 0, seed = 1, facing = 1, bob = true } = {}) {
  const rows = TOKENS[kind] || TOKENS.car;
  const B = key || TOKEN_KEYS[kind] || "H";
  const map = { K: "K", B, b: LIGHT[B] || "W", d: DARK[B] || "K", w: "h", W: "W", c: kind === "crate" ? LIGHT[key] || "W" : "D", C: "d", s: "w", r: kind === "crate" ? key || "D" : B, ".": "." };
  const out = rows.map((row) => [...row].map((ch) => map[ch] ?? ch).join(""));
  const h = out.length;
  const w = out[0].length;
  const dy = bob && (step(t, 10) + Math.floor(hash(seed, 3) * 8)) % 8 < 2 ? -1 : 0;
  g.sprite(out, Math.round(x - w / 2), Math.round(y - h / 2) + dy, { flip: facing < 0 });
}

/**
 * A thick map arrow from (x0, y0) to (x1, y1): `width` px body in `key` with
 * a K casing, a `head` px arrowhead, bent by `curve` (fraction of its length,
 * + bows left of the direction of travel). glow 0-1 runs light dashes along
 * it. broken 0-1 snaps it in the middle: the halves part, the front half
 * droops and both go `dark`.
 */
export function arrow(g, x0, y0, x1, y1, { key = "Y", width = 3, head = 5, broken = 0, glow = 0, curve = 0, casing = "K", dark = "m", light = "l", t = 0 } = {}) {
  const len = Math.hypot(x1 - x0, y1 - y0) || 1;
  const nx = -(y1 - y0) / len;
  const ny = (x1 - x0) / len;
  const cx = (x0 + x1) / 2 + nx * curve * len;
  const cy = (y0 + y1) / 2 + ny * curve * len;
  const pts = [];
  for (let i = 0; i <= 24; i++) {
    const u = i / 24;
    pts.push([(1 - u) ** 2 * x0 + 2 * (1 - u) * u * cx + u * u * x1, (1 - u) ** 2 * y0 + 2 * (1 - u) * u * cy + u * u * y1]);
  }
  const P = makePath(pts, { smooth: 0 });
  const L = P.length;
  const sb = L * 0.5;
  const u = Math.max(0, Math.min(1, broken));
  const gap = u > 0 ? 1 + Math.round(u * 3) : 0;
  const droop = u * 0.35;
  const half = Math.floor((width - 1) / 2);
  const [bx, by] = P.point(sb);
  const rot = (p, a) => {
    const c = Math.cos(a);
    const s = Math.sin(a);
    return [bx + (p[0] - bx) * c - (p[1] - by) * s, by + (p[0] - bx) * s + (p[1] - by) * c];
  };
  const dir = Math.sign(x1 - x0) || 1;
  const body = u > 0.5 ? dark : key;
  const pieces = [];
  const end = L - head + 1;
  for (const p of P.pixels()) {
    if (p.s > end) continue;
    if (gap && Math.abs(p.s - sb) < gap + (hash(3, Math.round(p.s)) < 0.5 ? 0 : 1)) continue;
    const front = gap && p.s > sb;
    const q = front ? rot([p.x, p.y], droop * dir) : [p.x, p.y];
    pieces.push({ x: Math.round(q[0]), y: Math.round(q[1]), s: p.s });
  }
  const tip = P.point(L);
  const a = P.angle(L - 2);
  const tri = [
    [tip[0] + Math.cos(a) * 1, tip[1] + Math.sin(a) * 1],
    [tip[0] - Math.cos(a) * head * 1.6 + Math.cos(a + Math.PI / 2) * head, tip[1] - Math.sin(a) * head * 1.6 + Math.sin(a + Math.PI / 2) * head],
    [tip[0] - Math.cos(a) * head * 1.6 - Math.cos(a + Math.PI / 2) * head, tip[1] - Math.sin(a) * head * 1.6 - Math.sin(a + Math.PI / 2) * head],
  ].map((p) => (gap ? rot(p, droop * dir) : p));
  const grow = (poly, d) => {
    const mx = (poly[0][0] + poly[1][0] + poly[2][0]) / 3;
    const my = (poly[0][1] + poly[1][1] + poly[2][1]) / 3;
    return poly.map(([px, py]) => {
      const l = Math.hypot(px - mx, py - my) || 1;
      return [px + ((px - mx) / l) * d, py + ((py - my) / l) * d];
    });
  };
  for (const p of pieces) g.rect(p.x - half - 1, p.y - half - 1, width + 2, width + 2, casing);
  g.poly(grow(tri, 1.5), casing);
  for (const p of pieces) g.rect(p.x - half, p.y - half, width, width, body);
  g.poly(tri, body);
  if (glow > 0 && u < 0.5) {
    const gg = g.opacity(glow);
    for (const p of pieces) if ((((p.s - t * 20) % 12) + 12) % 12 < 3) gg.px(p.x, p.y, light);
  }
}

// A tiny generic region map for the gallery demos (three regions sharing
// edges, one neighbour, a sea). Films pass their own projected data.
const DEMO_MAP = {
  frame: { clip: [0, 0, 160, 100] },
  regions: [
    { id: "A", name: "ALPHA", key: "5", label: [44, 38], poly: [[20, 20], [70, 14], [78, 40], [60, 62], [24, 58]] },
    { id: "B", name: "BETA", key: "6", label: [102, 40], poly: [[70, 14], [120, 20], [126, 50], [96, 66], [78, 40]] },
    { id: "C", name: "GAMMA", key: "8", label: [62, 76], poly: [[24, 58], [60, 62], [78, 40], [96, 66], [90, 86], [40, 88]], parts: [[[112, 80], [124, 76], [128, 86], [116, 90]]] },
  ],
  neighbours: [{ id: "N", name: "NORTH", label: [138, 12], polys: [[[110, -8], [170, -8], [170, 40], [126, 50], [120, 20]]] }],
  borders: [
    { a: "A", b: "B", line: [[70, 14], [78, 40]] },
    { a: "A", b: "C", line: [[78, 40], [60, 62], [24, 58]] },
    { a: "B", b: "C", line: [[78, 40], [96, 66]] },
  ],
  rivers: [{ name: "R", line: [[30, 30], [44, 44], [52, 60], [58, 74]] }],
};
const DEMO_PATH = [[12, 60], [40, 20], [80, 50], [120, 16], [148, 44]];

// meta: catalogue for the kit gallery (toolkits/pixel-space/tools/kitsheet.mjs); `demo` is
// one small cell showing the asset with its default params at time t.
export const meta = [
  { name: "map.blocks", tags: ["map", "city", "top-down"], params: { seed: "int", avoid: "fn" }, demo: { w: 120, h: 80, draw: (g) => (g.rect(0, 0, 120, 80, "M"), blocks(g, 0, 0, 120, 80)) } },
  { name: "map.makeRoute", tags: ["map", "route", "diagram"], params: { x: "px", y: "px", w: "px", h: "px", r: "px", stops: "[[x, y]]" },
    demo: { w: 120, h: 80, draw: (g, t) => {
      const route = makeRoute({ x: 14, y: 12, w: 92, h: 56, r: 14, stops: [[40, 12], [106, 40], [80, 68], [14, 40]] });
      g.rect(0, 0, 120, 80, "M");
      route.drawSpan(g, 0, 1, 7, "K");
      route.drawSpan(g, 0, 1, 5, "a");
      route.drawSpan(g, 0, 0.25 + 0.1 * t, 3, "Y");
      const [px, py] = route.point(0.25 + 0.1 * t);
      g.rect(Math.round(px) - 2, Math.round(py) - 2, 5, 5, "W");
    } } },
  { name: "map.pin", tags: ["map", "marker"], params: { t: "s", key: "palette key", pulse: "bool" }, demo: { w: 40, h: 40, draw: (g, t) => (g.rect(0, 0, 40, 40, "M"), pin(g, 20, 30, { t })) } },
  { name: "map.regions", tags: ["map", "regions", "country", "explainer"],
    params: { data: "{ regions, neighbours, borders, rivers, lakes, seas, frame }", x: "px", y: "px", scale: "n", fills: "{ id: key }", reveal: "n | { id: 0-1 }", glow: "n | { id: 0-1 }", dim: "n | { id: 0-1 }", holes: "n | { id: 0-1 }", borders: '"auto" | 0-1 | { "A|B": 0-1 }', borderStyle: "solid | dashed", provinces: "bool", rivers: "bool", labels: "bool | { id: text }", neighbourLabels: "bool | [ids]", seaLabels: "bool | [ids]", t: "s", seed: "int" },
    demo: { w: 160, h: 100, draw: (g, t) => regions(g, DEMO_MAP, { t, reveal: { A: 1, B: Math.min(1, t), C: 0.5 }, glow: { A: 1 }, neighbourLabels: true, labels: true }) } },
  { name: "map.jigsaw", tags: ["map", "jigsaw", "metaphor", "explainer"],
    params: { data: "region data", x: "px", y: "px", scale: "n", pieces: "{ id: { dx, dy, rot, alpha, lift, show, z } }", tabs: "bool", sprite: "(g) => void", box: "[x, y, w, h]", cut: "(id) => poly", tint: "[keys]", ghost: "key", labels: "bool", t: "s", seed: "int" },
    demo: { w: 160, h: 100, draw: (g, t) => {
      g.rect(0, 0, 160, 100, "D");
      const u = Math.min(1, t);
      jigsaw(g, DEMO_MAP, { seed: 3, ghost: "d", pieces: { B: { dx: 14 * u, dy: -6 * u, lift: 4 * u, rot: 0.15 * u }, C: { dy: 6 * u, lift: 2 * u } } });
    } } },
  { name: "map.carJigsaw", tags: ["map", "jigsaw", "car", "metaphor", "hero"],
    params: { scale: "px/m (22 | 44 | 11)", facing: "1 | -1", fill: "region | body | rim | solid", fills: "{ id: mode | key }", bevel: "key | null (solid)", bevelShade: "key | null (solid)", pieces: "{ id: { key, name } }", progress: "0-1", from: "{ id: [x, y] }", order: "[ids]", stagger: "0-1", arc: "px", lift: "px", dp: "progress per frame", flash: "bool", offset: "{ id: { dx, dy, show } }", ghost: "key", labels: "bool | { id: text }", car: "hatchback opts", t: "s", seed: "int" },
    demo: { w: 160, h: 70, draw: (g, t) => {
      g.rect(0, 0, 160, 70, "D");
      const from = { SI: [14, 12], HR: [60, 6], BA: [80, 64], RS: [150, 10], ME: [10, 60], MK: [150, 62] };
      carJigsaw(g, 80, 56, { progress: Math.min(1, (t % 2.5) / 1.6), from, ghost: "d", t });
    } } },
  { name: "map.makePath", tags: ["map", "path", "route"], params: { points: "[[x, y]]", smooth: "0-1" },
    demo: { w: 160, h: 70, draw: (g, t) => {
      g.rect(0, 0, 160, 70, "M");
      const p = makePath(DEMO_PATH);
      p.drawTo(g, 0, p.length, { key: "a", dash: [2, 2] });
      p.drawTo(g, 0, p.length * Math.min(1, 0.3 + t * 0.5), { key: "x", casing: "K", width: 2, head: "l" });
    } } },
  { name: "map.routeLine", tags: ["map", "route", "line", "explainer"], params: { path: "makePath | [[x, y]]", from: "0-1", to: "0-1", key: "palette key", dark: "palette key", state: "lit | dark | broken", breakAt: "0-1", snap: "0-1", dash: "[on, off]", width: "px", t: "s" },
    demo: { w: 160, h: 70, draw: (g, t) => {
      g.rect(0, 0, 160, 70, "g");
      const p = makePath(DEMO_PATH);
      routeLine(g, p, { t, to: Math.min(1, 0.4 + t * 0.6), dash: [2, 2] });
      routeLine(g, p.points.map(([x, y]) => [x, y + 14]), { t, state: "broken", breakAt: 0.5, snap: t / 1.5 });
    } } },
  { name: "map.token", tags: ["map", "token", "icon"], params: { kind: "car | crate | coin | sack | ship | train | star", key: "palette key", facing: "1 | -1", bob: "bool", t: "s", seed: "int" },
    demo: { w: 120, h: 24, draw: (g, t) => {
      g.rect(0, 0, 120, 24, "g");
      ["car", "crate", "coin", "sack", "ship", "train", "star"].forEach((kind, i) => token(g, 9 + i * 16, 12, { kind, t, seed: i }));
    } } },
  { name: "map.arrow", tags: ["map", "arrow", "diagram"], params: { key: "palette key", width: "px", head: "px", broken: "0-1", glow: "0-1", curve: "fraction", t: "s" },
    demo: { w: 140, h: 60, draw: (g, t) => {
      g.rect(0, 0, 140, 60, "g");
      arrow(g, 10, 20, 126, 12, { key: "C", glow: 1, curve: 0.12, t });
      arrow(g, 10, 48, 126, 44, { key: "R", broken: Math.min(1, t), t });
    } } },
];

// ---------------------------------------------------------------------------
// Yugo kit pass: a smoke column for the map table (no flames), part tokens
// (wire loom, body panel, brake disc) and the outbound line that carries
// tokens along a path and off the table's rim.

// New token kinds. Letters the token map does not remap are palette keys.
Object.assign(TOKENS, {
  wire: [
    ".KKKK.",
    "KBdBBK",
    "KdKKdK",
    "KBKKBK",
    "KBdBBK",
    ".KKKKy",
  ],
  panel: [
    "KKKKKKK",
    "KbBBBBK",
    "KBhhBBK",
    "KBBBBBK",
    "KdddddK",
    "KKKKKKK",
  ],
  brake: [
    ".KKKK.",
    "KwBBdK",
    "KBKKBK",
    "KBKKBK",
    "KdBBdK",
    ".KKKK.",
  ],
});
Object.assign(TOKEN_KEYS, { wire: "Y", panel: "b", brake: "m" });

/**
 * A slow smoke column standing on a map at (x, y) (its base), `height` px
 * tall: puffs rise from a narrow base, widen and lean with `drift` px, and
 * thin out (Bayer) at the top. Violet-grey by default (`key` m, `shade` c,
 * `light` w); no flames, no glow. `rise` 0-1 grows the column on a cue
 * (its top climbs), `period` s for a puff to travel the whole column.
 * A soft dithered shadow sits on the map at the base.
 */
export function smoke(g, x, y, { t = 0, seed = 1, height = 56, width = 12, drift = 14, rise = 1, period = 7, puffs = 20, key = "m", shade = "c", light = "w" } = {}) {
  const top = Math.max(0, Math.min(1, rise));
  if (top <= 0) return;
  g.opacity(0.5).ellipse(x + 1, y + 1, width * 0.45, width * 0.2, "a");
  const list = [];
  for (let i = 0; i < puffs; i++) {
    const a = ((((t / period + i / puffs + hash(seed, i, 1) * 0.02) % 1) + 1) % 1);
    if (a > top) continue;
    const r = (width * 0.28 + a * width * 0.6) * (0.8 + 0.35 * hash(seed, i, 2));
    const px = x + drift * a ** 1.5 + Math.sin(a * 6 + i * 1.3 + t * 0.6) * (0.6 + a * 1.4);
    const py = y - a * height;
    let op = a < 0.06 ? a / 0.06 : 1;
    if (a > top - 0.25) op *= Math.max(0, (top - a) / 0.25);
    if (a > 0.7) op *= Math.max(0, 1 - (a - 0.7) / 0.3);
    list.push({ a, r, px, py, op });
  }
  list.sort((p, q) => q.a - p.a); // the oldest (highest) behind
  for (const p of list) {
    const gg = p.op < 1 ? g.opacity(p.op) : g;
    gg.ellipse(p.px + 1, p.py + 1, p.r, p.r * 0.8, shade);
    gg.ellipse(p.px, p.py, p.r - 0.5, p.r * 0.8 - 0.5, key);
    if (p.r > 3 && (p.a * 20) % 3 < 1.4) gg.ellipse(p.px - p.r * 0.4, p.py - p.r * 0.35, p.r * 0.4, p.r * 0.3, light);
  }
}

/**
 * The outbound line: a lit route line along `path` (makePath or points)
 * drawn on to `to` (0-1), whose last `fade` px dither out (it leaves the
 * table over the rim), carrying `carriers` tokens (`carrier` kind, e.g.
 * "car" or "ship") that ride it at `speed` px/s, spaced evenly, hidden
 * beyond the drawn end and thinning out through the fade. Options for the
 * line pass through to routeLine (key, width, dash, pulse, shadow).
 */
export function outboundLine(g, path, { to = 1, t = 0, seed = 1, fade = 24, carriers = 0, carrier = "car", carrierKey = null, speed = 20, key = "x", width = 2, dash = null, pulse = "l", shadow = "K" } = {}) {
  const P = asPath(path);
  const L = P.length;
  const end = Math.max(0, Math.min(1, to)) * L;
  if (end <= 0) return;
  const fs = Math.max(0, L - fade);
  const solid = Math.min(end, fs);
  if (solid > 0) routeLine(g, P, { to: solid / L, t, key, width, dash, pulse, shadow, speed: 14 });
  if (end > fs) {
    const steps = 6;
    for (let k = 0; k < steps; k++) {
      const a = fs + ((end - fs) * k) / steps;
      const b = fs + ((end - fs) * (k + 1)) / steps;
      const u = 1 - (a - fs) / Math.max(1, fade);
      P.drawTo(g.opacity(u), a, b, { key, width, dash, march: t * 14, shadow });
    }
  }
  for (let i = 0; i < carriers; i++) {
    const s = (((t * speed + (i * L) / carriers) % L) + L) % L;
    if (s > end) continue;
    const [cx, cy] = P.point(s);
    const ang = P.angle(s);
    const facing = Math.cos(ang) < 0 ? -1 : 1;
    const op = s > fs ? 1 - (s - fs) / Math.max(1, fade) : 1;
    token(op < 1 ? g.opacity(op) : g, cx, cy - 3, { kind: carrier, key: carrierKey, t, seed: seed + i, facing });
  }
}

meta.push(
  { name: "map.smoke", tags: ["map", "smoke", "breakup", "restrained"], params: { t: "s", seed: "int", height: "px", width: "px", drift: "px", rise: "0-1", period: "s", puffs: "n", key: "key", shade: "key", light: "key" },
    demo: { w: 90, h: 80, draw: (g, t) => (regions(g, DEMO_MAP, { t, x: -40, y: -10, labels: false }), smoke(g, 40, 70, { t, rise: Math.min(1, 0.3 + t * 0.5) })) } },
  { name: "map.token parts", tags: ["map", "token", "icon", "parts"], params: { kind: "wire | panel | brake", key: "palette key", t: "s", seed: "int" },
    demo: { w: 70, h: 20, draw: (g, t) => { g.rect(0, 0, 70, 20, "g"); ["wire", "panel", "brake"].forEach((kind, i) => token(g, 12 + i * 22, 10, { kind, t, seed: i })); token(g, 56, 10, { kind: "panel", key: "6", t }); } } },
  { name: "map.outboundLine", tags: ["map", "route", "line", "rim"], params: { path: "makePath | [[x, y]]", to: "0-1", fade: "px", carriers: "n", carrier: "token kind", carrierKey: "key", speed: "px/s", key: "key", width: "px", dash: "[on, off]", t: "s" },
    demo: { w: 160, h: 70, draw: (g, t) => {
      g.rect(0, 0, 160, 70, "M");
      g.rect(40, 0, 120, 40, "g");
      outboundLine(g, [[150, 10], [120, 30], [80, 50], [30, 60], [-10, 66]], { t, to: Math.min(1, 0.3 + t * 0.6), carriers: 3, fade: 40 });
    } } },
);

// ---------------------------------------------------------------------------
// The lighting plot (added 2026-11; general): a stage manager's plan of a
// model world, printed as a whiteprint (or a blueprint, by keys) and lit
// from below on a lightbox. Line art only: rects, arcs, lines and polygons,
// solid or dashed (hidden: below the floor), hatched for cut sections;
// lighting-plot lamp symbols (profile, flood, par) with labels and tags; a
// title block that carries a card; a pulsing cue light that travels a
// dashed route. Life: a rare lightbox flicker, the cue's pulse, the paper's
// lifted corner breathing in the air from the fly loft.
// Plan: paper `paper` (M: the film's whiteprint cream, nightCity's navy),
// lines `line` (j), shade `shade` for the paper's falloff and back,
// accent `accent` (k) for the cue and highlights. 480 x 270 at x1.

const PLOT_LAMPS = {
  // aimed down (toward the bottom of the plan); "#" outline, "o" lens / body
  profile: ["..###..", ".#ooo#.", ".#ooo#.", "#ooooo#", "#ooooo#", ".#ooo#.", ".#####.", "..#o#..", "...#..."],
  flood: ["#########", "#ooooooo#", "#ooooooo#", "#ooooooo#", "#########", ".#.....#.", "..#####.."],
  par: [".###.", "#ooo#", "#ooo#", "#ooo#", ".###."],
  lamp: [".###.", "#o#o#", "#####", "#o#o#", ".###."],
};

function plotLine(g, pts, key, dash) {
  if (pts.length < 2) return;
  const P = makePath(pts, { smooth: 0 });
  P.drawTo(g, 0, P.length, { key, dash: dash ? (Array.isArray(dash) ? dash : [3, 2]) : null });
}

function plotArcPts(cx, cy, r, a0, a1) {
  const n = Math.max(8, Math.ceil((Math.abs(a1 - a0) * Math.PI * r) / 180 / 1.5));
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const a = ((a0 + ((a1 - a0) * i) / n) * Math.PI) / 180;
    pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
  }
  return pts;
}

function plotLabel(g, text, x, y, { key, align = "center", font = "pixelify", scale = 1, bg = null } = {}) {
  const m = g.measure(text, { font, scale });
  const lx = align === "center" ? Math.round(x - m.w / 2) : align === "right" ? Math.round(x - m.w) : Math.round(x);
  if (bg) g.rect(lx - 2, Math.round(y) - 1, m.w + 4, m.h + 1, bg);
  g.text(text, lx, Math.round(y), { font, color: key, scale });
  return [lx, Math.round(y), m.w, m.h];
}

function plotSymbol(g, kind, cx, cy, { key, fill, on = 0, aim = "down" }) {
  const spr = PLOT_LAMPS[kind] || PLOT_LAMPS.lamp;
  const h = spr.length;
  const w = spr[0].length;
  const lens = on > 0 ? (on >= 1 ? "Y" : "x") : fill;
  for (let r = 0; r < h; r++) {
    for (let c = 0; c < w; c++) {
      const ch = spr[r][c];
      if (ch === ".") continue;
      let px = c - Math.floor(w / 2);
      let py = r - Math.floor(h / 2);
      if (aim === "up") py = -py;
      else if (aim === "left") [px, py] = [-py, px];
      else if (aim === "right") [px, py] = [py, -px];
      g.px(cx + px, cy + py, ch === "#" ? key : lens);
    }
  }
  return [w, h];
}

/**
 * A lighting plot on a lightbox, top-left (x, y), w x h (480 x 270 at x1).
 * Coordinates of everything inside are relative to (x, y).
 *   items: [{ kind: "rect", rect: [x, y, w, h] } | { kind: "line" | "poly",
 *           points: [[x, y], ...] } | { kind: "arc", c: [cx, cy], r, a0, a1,
 *           rings, gap } (degrees, 0 = right, 90 = down) | { kind: "circle",
 *           c, r } | { kind: "truss", from, to } | { kind: "text", at, text },
 *           each with label, labelAt ("c" | "t" | "b" | [x, y]), dashed
 *           (true or [on, off]: hidden lines), hatch (a cut section), hi 0-1
 *           (an accent outline that pulses: the place the cue is going) }
 *   lamps: [{ at: [x, y], kind: "profile" | "flood" | "par" | "lamp", aim
 *           ("down" | "up" | "left" | "right"), label, tag (an enamel tag on a
 *           string), tagAt ("right" | "left" | "below"; auto), on 0-1 }]
 *   notes: [{ at: [x, y], text, stamp (accent box) }]
 *   cue:   { path (map.makePath or points), u 0-1 }: the dashed route and
 *          the pulsing cue light on it
 *   titleBlock: { title, sub, lines: [], scale (title, default 2), w } in the
 *          bottom-right corner
 *   corner: lift of the top-right corner (px, 0 for flat); grid, border,
 *          centreLine (a dash-dot axis with its CL mark) toggles.
 * Returns { rect, title: [x, y, w, h] | null, cue: [x, y] | null }.
 */
export function plot(g, x = 0, y = 0, {
  w = 480, h = 270, items = [], lamps = [], notes = [], cue = null, titleBlock = null, t = 0, seed = 1,
  paper = "M", line = "j", shade = "w", accent = "k", glow = "Y", grid: showGrid = true, border = true, centreLine = true, corner = 12, flicker = true,
} = {}) {
  x = Math.round(x);
  y = Math.round(y);
  const G = g.translate(x, y);
  const c = G.clip(0, 0, w, h);
  // paper, with its falloff toward the lightbox frame
  c.rect(0, 0, w, h, paper);
  for (let i = 0; i < 4; i++) {
    const op = 0.32 - i * 0.08;
    c.opacity(op).frame(i, i, w - i * 2, h - i * 2, shade);
  }
  if (flicker && hash(seed, step(t, 15), 3) < 0.03) c.opacity(0.12).rect(0, 0, w, h, shade);
  // a few specks in the print
  for (let i = 0; i < (w * h) / 900; i++) c.px(Math.floor(hash(seed, i, 1) * w), Math.floor(hash(seed, i, 2) * h), shade);
  const m = 10;
  if (showGrid) {
    for (let gy = m + 16; gy < h - m; gy += 16) for (let gx = m + 16; gx < w - m; gx += 16) c.px(gx, gy, shade);
  }
  if (border) {
    c.frame(m - 4, m - 4, w - (m - 4) * 2, h - (m - 4) * 2, line);
    c.frame(m - 2, m - 2, w - (m - 2) * 2, h - (m - 2) * 2, line);
    // grid references in the margin
    const cols = Math.max(2, Math.round((w - 2 * m) / 60));
    const rws = Math.max(2, Math.round((h - 2 * m) / 60));
    for (let i = 1; i < cols; i++) {
      const gx = Math.round(m + ((w - 2 * m) * i) / cols);
      c.rect(gx, m - 4, 1, 3, line);
      c.rect(gx, h - m + 2, 1, 3, line);
    }
    for (let i = 1; i < rws; i++) {
      const gy = Math.round(m + ((h - 2 * m) * i) / rws);
      c.rect(m - 4, gy, 3, 1, line);
      c.rect(w - m + 2, gy, 3, 1, line);
    }
  }
  if (centreLine) {
    const cx = Math.round(w / 2);
    for (let yy = m + 8; yy < h - m - 2; yy++) {
      const p = (yy - m) % 12;
      if (p < 6 || p === 8) c.px(cx, yy, line);
    }
    // the CL mark: a C with an L through it
    const ly = m + 1;
    c.rect(cx - 2, ly, 3, 1, line);
    c.rect(cx - 3, ly + 1, 1, 3, line);
    c.rect(cx - 2, ly + 4, 3, 1, line);
    c.rect(cx, ly - 1, 1, 6, line);
    c.rect(cx, ly + 5, 3, 1, line);
  }
  // items
  const hiOn = step(t, 3) % 2 === 0;
  for (const it of items) {
    const key = it.key || line;
    const dash = it.dashed || null;
    let box = null;
    if (it.kind === "rect") {
      const [rx, ry, rw, rh] = it.rect.map(Math.round);
      box = [rx, ry, rw, rh];
      if (it.hatch) {
        const hc = c.clip(rx, ry, rw, rh);
        for (let d = -rh; d < rw; d += 4) hc.line(rx + d, ry + rh, rx + d + rh, ry, it.hatchKey || shade);
      }
      if (it.fill) c.rect(rx, ry, rw, rh, it.fill);
      plotLine(c, [[rx, ry], [rx + rw - 1, ry], [rx + rw - 1, ry + rh - 1], [rx, ry + rh - 1], [rx, ry]], key, dash);
    } else if (it.kind === "line" || it.kind === "poly") {
      const pts = it.points.map(([px, py]) => [Math.round(px), Math.round(py)]);
      if (it.kind === "poly") pts.push(pts[0]);
      plotLine(c, pts, key, dash);
      const xs = pts.map((p) => p[0]);
      const ys = pts.map((p) => p[1]);
      box = [Math.min(...xs), Math.min(...ys), Math.max(...xs) - Math.min(...xs) + 1, Math.max(...ys) - Math.min(...ys) + 1];
    } else if (it.kind === "arc" || it.kind === "circle") {
      const [acx, acy] = it.c;
      const a0 = it.kind === "circle" ? 0 : it.a0 ?? 180;
      const a1 = it.kind === "circle" ? 360 : it.a1 ?? 360;
      const rings = it.rings || 1;
      const gap = it.gap || 4;
      for (let k = 0; k < rings; k++) plotLine(c, plotArcPts(acx, acy, it.r - k * gap, a0, a1), key, dash);
      if (rings > 1 && it.kind === "arc") {
        // the aisles: radial ticks at the ends and the middle
        for (const a of [a0, (a0 + a1) / 2, a1]) {
          const ar = (a * Math.PI) / 180;
          plotLine(c, [[acx + Math.cos(ar) * (it.r - (rings - 1) * gap), acy + Math.sin(ar) * (it.r - (rings - 1) * gap)], [acx + Math.cos(ar) * it.r, acy + Math.sin(ar) * it.r]], key, null);
        }
      }
      const bp = plotArcPts(acx, acy, it.r, a0, a1).concat(plotArcPts(acx, acy, it.r - (rings - 1) * gap, a0, a1));
      const bxs = bp.map((p) => Math.round(p[0]));
      const bys = bp.map((p) => Math.round(p[1]));
      box = [Math.min(...bxs), Math.min(...bys), Math.max(...bxs) - Math.min(...bxs) + 1, Math.max(...bys) - Math.min(...bys) + 1];
    } else if (it.kind === "truss") {
      const [x0, y0] = it.from.map(Math.round);
      const [x1] = it.to.map(Math.round);
      c.rect(Math.min(x0, x1), y0, Math.abs(x1 - x0) + 1, 1, key);
      c.rect(Math.min(x0, x1), y0 + 3, Math.abs(x1 - x0) + 1, 1, key);
      for (let xx = Math.min(x0, x1); xx < Math.max(x0, x1); xx += 4) {
        c.px(xx + 1, y0 + 1, key);
        c.px(xx + 2, y0 + 2, key);
        c.px(xx + 3, y0 + 1, shade);
      }
      box = [Math.min(x0, x1), y0, Math.abs(x1 - x0), 4];
    } else if (it.kind === "text") {
      plotLabel(c, it.text, it.at[0], it.at[1], { key, align: it.align || "center", font: it.font || "pixelify", scale: it.scale || 1 });
    }
    if (box && it.hi > 0) {
      const pad = 2;
      const hc = it.hi >= 1 && !hiOn ? c.opacity(0.5) : it.hi < 1 ? c.opacity(it.hi) : c;
      hc.frame(box[0] - pad, box[1] - pad, box[2] + pad * 2, box[3] + pad * 2, accent);
    }
    if (box && it.label) {
      const at = it.labelAt || "c";
      const [bx, by, bw, bh] = box;
      const pos = Array.isArray(at) ? at : at === "t" ? [bx + bw / 2, by - 9] : at === "b" ? [bx + bw / 2, by + bh + 2] : [bx + bw / 2, by + bh / 2 - 4];
      plotLabel(c, it.label, pos[0], pos[1], { key, bg: at === "c" ? paper : null });
    }
  }
  // lamps
  for (const L of lamps) {
    const [lx, ly] = L.at.map(Math.round);
    if (L.on > 0) c.opacity(0.25 * Math.min(1, L.on)).ellipse(lx, ly, 7, 7, glow);
    const [sw, sh] = plotSymbol(c, L.kind || "profile", lx, ly, { key: L.key || line, fill: paper, on: L.on || 0, aim: L.aim || "down" });
    const vert = !L.aim || L.aim === "down" || L.aim === "up";
    const half = Math.ceil((vert ? sh : sw) / 2);
    if (L.label) plotLabel(c, L.label, lx, ly + half + 1, { key: L.key || line });
    if (L.tag) {
      const tm = c.measure(L.tag, { font: "pixelify" });
      const hw = Math.ceil((vert ? sw : sh) / 2);
      const side = L.tagAt || (lx + hw + 4 + tm.w + 6 <= w - m ? "right" : "left");
      const tx = side === "right" ? lx + hw + 4 : side === "left" ? lx - hw - 4 - tm.w - 6 : Math.round(lx - (tm.w + 6) / 2);
      const ty = side === "below" ? ly + half + (L.label ? 11 : 3) : ly - 5;
      if (side === "below") c.rect(lx, ty - 2, 1, 2, line);
      else c.line(side === "right" ? lx + 2 : lx - 2, ly - 2, side === "right" ? tx : tx + tm.w + 5, ty + 3, line);
      c.rect(tx, ty, tm.w + 6, 11, accent);
      c.rect(tx + 1, ty + 1, tm.w + 4, 9, "W");
      c.text(L.tag, tx + 3, ty + 1, { font: "pixelify", color: "K" });
    }
  }
  // notes
  for (const n of notes) {
    const [nx, ny] = n.at;
    if (n.stamp) {
      const tm = c.measure(n.text, { font: "silkscreen" });
      const bx = Math.round(nx - tm.w / 2) - 3;
      const by = Math.round(ny) - 2;
      c.frame(bx, by, tm.w + 6, 11, n.key || accent);
      c.text(n.text, bx + 3, by + 2, { font: "silkscreen", color: n.key || accent });
    } else plotLabel(c, n.text, nx, ny, { key: n.key || line, bg: n.bg ? paper : null });
  }
  // title block
  let title = null;
  if (titleBlock) {
    const tb = titleBlock;
    const sc = tb.scale || 2;
    const tmain = c.measure(tb.title || "", { font: "silkscreen", scale: sc });
    const subs = [tb.sub, ...(tb.lines || [])].filter(Boolean);
    const sw = Math.max(0, ...subs.map((s) => c.measure(s, { font: "pixelify" }).w));
    const tw = Math.max(tb.w || 0, tmain.w + 12, sw + 12, 90);
    const th = 8 + tmain.h + 3 + subs.length * 10 + 4;
    const tx = w - m - tw;
    const ty = h - m - th;
    c.rect(tx, ty, tw, th, paper);
    c.frame(tx, ty, tw, th, line);
    c.frame(tx + 2, ty + 2, tw - 4, th - 4, line);
    plotLabel(c, tb.title || "", tx + tw / 2, ty + 6, { key: line, font: "silkscreen", scale: sc });
    let yy = ty + 6 + tmain.h + 3;
    for (const s of subs) {
      c.rect(tx + 2, yy - 2, tw - 4, 1, line);
      plotLabel(c, s, tx + tw / 2, yy, { key: line });
      yy += 10;
    }
    title = [x + tx, y + ty, tw, th];
  }
  // the cue light and its dashed route
  let cuePos = null;
  if (cue && cue.path) {
    const P = typeof cue.path.drawTo === "function" ? cue.path : makePath(cue.path);
    const s = Math.max(0, Math.min(1, cue.u ?? 0)) * P.length;
    P.drawTo(c, s, P.length, { key: cue.key || accent, dash: [2, 3], march: -t * 6 });
    P.drawTo(c, 0, s, { key: cue.key || accent, dash: [4, 2] });
    const [qx, qy] = P.point(s).map(Math.round);
    const ph = (t % 1.1) / 1.1;
    c.opacity(1 - ph).ring(qx, qy, 3 + ph * 6, 3 + ph * 6, 1.2, cue.key || accent);
    c.ellipse(qx, qy, 3, 3, "K");
    c.ellipse(qx, qy, 2.4, 2.4, cue.key || accent);
    c.px(qx - 1, qy - 1, "W");
    cuePos = [x + qx, y + qy];
  }
  // the lifted corner (top right): the lightbox shows through, the flap
  // folds back over the paper and breathes
  if (corner > 0) {
    const cc = Math.round(corner + Math.sin(step(t, 8) * 0.18 + hash(seed, 5) * 6) * 1.2);
    for (let i = 0; i < cc; i++) c.rect(w - cc + i, i, cc - i, 1, glow);
    // the flap: mirror of the lifted triangle across the fold
    for (let i = 0; i <= cc; i++) {
      c.rect(w - cc, i, Math.max(0, i), 1, shade);
      c.px(w - cc + i, i, line);
    }
    c.opacity(0.5).rect(w - cc - 1, 1, 1, cc, line);
    c.opacity(0.5).rect(w - cc, cc + 1, cc, 1, line);
  }
  return { rect: [x, y, w, h], title, cue: cuePos };
}

// A generic stage for the plot demos (no real place): a stage box, a seating
// arc, a dome, a hatched trap, a hidden hall, a truss with lamps, a cue route.
function demoPlot(g, t, w, h, keys) {
  const sx = w / 480;
  const sy = h / 270;
  const P = (x, y) => [Math.round(x * sx), Math.round(y * sy)];
  const path = makePath([P(240, 70), P(200, 110), P(120, 128), P(96, 150)]);
  return plot(g, 0, 0, {
    w, h, t,
    items: [
      { kind: "rect", rect: [...P(40, 60), Math.round(400 * sx), Math.round(120 * sy)] },
      { kind: "arc", c: P(130, 175), r: Math.round(70 * sx), a0: 200, a1: 340, rings: 5, gap: 6, label: "SEATING", labelAt: "b", hi: 1 },
      { kind: "circle", c: P(240, 110), r: Math.round(18 * sx), label: "DOME" },
      { kind: "rect", rect: [...P(228, 140), 16, 10], hatch: true },
      { kind: "rect", rect: [...P(40, 192), Math.round(300 * sx), Math.round(36 * sy)], dashed: true, label: "BELOW", labelAt: "c" },
      { kind: "truss", from: P(60, 30), to: P(420, 30) },
    ],
    lamps: [
      { at: P(120, 44), kind: "flood", label: "FLOOD" },
      { at: P(300, 44), kind: "profile", label: "SPOT 1", on: Math.min(1, t) },
      { at: P(380, 44), kind: "profile", label: "SPOT 2", tag: "TAG", tagAt: "left" },
    ],
    notes: [{ at: P(360, 150), text: "SCHEMATIC", stamp: true }],
    cue: { path, u: Math.min(1, t / 1.5) },
    titleBlock: { title: "ACT 1", sub: "LIGHTING PLOT", scale: w >= 400 ? 2 : 1 },
    ...keys,
  });
}

meta.push(
  { name: "map.plot", tags: ["map", "plot", "plan", "blueprint", "theatre", "title block"], params: { w: "px", h: "px", items: "[{ kind: rect|line|poly|arc|circle|truss|text, rect|points|c,r,a0,a1,rings, label, labelAt, dashed, hatch, hi }]", lamps: "[{ at, kind: profile|flood|par|lamp, aim, label, tag, tagAt, on }]", notes: "[{ at, text, stamp }]", cue: "{ path, u }", titleBlock: "{ title, sub, lines, scale, w }", keys: "paper (M) line (j) shade accent (k) glow", corner: "px lift", t: "s", returns: "{ rect, title, cue }" },
    demo: { w: 320, h: 180, draw: (g, t) => demoPlot(g, t, 320, 180, { line: "h", shade: "K", glow: "l", accent: "Y" }) } },
  { name: "map.plot whiteprint keys", tags: ["map", "plot", "whiteprint"], params: { paper: "M", line: "j", shade: "w", accent: "k" },
    demo: { w: 320, h: 180, draw: (g, t) => demoPlot(g, t, 320, 180, {}) } },
);

// ---------------------------------------------------------------------------
// Baked state maps (added 2026-11; general): draws a set of projected admin
// areas baked to integer rings (the format of films/lab/midterms/data/
// us-states.json, written by that film's tools/bake-us-map.py): { tintKeys,
// sizes: { <size>: { w, h, insets: { id: [x, y, w, h] }, pins: { id: [x, y] } } },
// states: [{ id, name, tint, <size>: { rings: [[x0, y0, x1, y1, ...]], label: [x, y], bbox } }] }.

const usRasterCache = new WeakMap();

function usRaster(data, size, s) {
  let bySize = usRasterCache.get(data);
  if (!bySize) usRasterCache.set(data, (bySize = new Map()));
  const key = `${size}|${s}`;
  const hit = bySize.get(key);
  if (hit) return hit;
  const S = data.sizes[size];
  const W = S.w * s;
  const H = S.h * s;
  const id = new Uint8Array(W * H);
  data.states.forEach((st, i) => {
    const geo = st[size];
    if (!geo) return;
    // even-odd per state across all its rings (islands and holes)
    const edges = [];
    for (const r of geo.rings) {
      for (let k = 0; k < r.length; k += 2) {
        const j = (k + 2) % r.length;
        edges.push([r[k] * s, r[k + 1] * s, r[j] * s, r[j + 1] * s]);
      }
    }
    const [bx0, by0, bx1, by1] = geo.bbox || [0, 0, S.w, S.h];
    for (let y = Math.max(0, Math.floor(by0 * s) - 1); y <= Math.min(H - 1, Math.ceil(by1 * s) + 1); y++) {
      const yc = y + 0.5;
      const xs = [];
      for (const [ax, ay, bx, by] of edges) if ((ay <= yc && by > yc) || (by <= yc && ay > yc)) xs.push(ax + ((yc - ay) / (by - ay)) * (bx - ax));
      xs.sort((a, b) => a - b);
      for (let k = 0; k + 1 < xs.length; k += 2) {
        const x0 = Math.max(0, Math.round(xs[k]));
        const x1 = Math.min(W, Math.round(xs[k + 1]));
        for (let x = x0; x < x1; x++) id[y * W + x] = i + 1;
      }
    }
  });
  // coast (land touching sea), borders (1 px: a pixel whose right or lower
  // neighbour is another state), and the sea's distance to land (1, 2, 3+)
  const coast = new Uint8Array(W * H);
  const border = new Uint8Array(W * H);
  const near = new Uint8Array(W * H).fill(3);
  const idAt = (x, y) => (x < 0 || y < 0 || x >= W || y >= H ? 0 : id[y * W + x]);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const k = y * W + x;
      const a = id[k];
      if (a) {
        if (!idAt(x + 1, y) || !idAt(x - 1, y) || !idAt(x, y + 1) || !idAt(x, y - 1)) coast[k] = 1;
        else {
          const r = idAt(x + 1, y);
          const d = idAt(x, y + 1);
          if ((r && r !== a) || (d && d !== a)) border[k] = 1;
        }
      } else {
        let best = 3;
        for (let dy = -2; dy <= 2 && best > 1; dy++) for (let dx = -2; dx <= 2; dx++) if (idAt(x + dx, y + dy)) best = Math.min(best, Math.max(Math.abs(dx), Math.abs(dy)));
        near[k] = best;
      }
    }
  }
  // inner rim (distance 1 from a state's own edge) for highlights
  const rim = new Uint8Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const k = y * W + x;
    const a = id[k];
    if (!a || coast[k] || border[k]) continue;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) if (idAt(x + dx, y + dy) !== a || coast[(y + dy) * W + x + dx] || border[(y + dy) * W + x + dx]) rim[k] = 1;
  }
  const r = { W, H, id, coast, border, near, rim, S, s };
  bySize.set(key, r);
  return r;
}

const usPick = (o, id, dflt) => (o == null ? dflt : typeof o === "number" ? o : o[id] ?? dflt);

/**
 * A map of baked admin areas (states) at (x, y), top-left of the size's box
 * (`size` names data.sizes, e.g. "full" 440x250 or "screen" 200x120), drawn
 * at integer `scale`. Every state is filled with its own neutral tint
 * (data.tintKeys[state.tint], so neighbours read apart) unless `fills`
 * gives it a key ({ id: key }; `fill` a key for every state). The country
 * outline (coast) is ink, state borders are 1 px `edge` lines.
 * style "screen": a TV wall-screen map: dark `sea`, a soft glow ring off the
 * coast (`glowKey`), a faint graticule (`gridKey`, every 20 px, dotted).
 * style "table": a printed map on a table: `sea` water with chart ripples and
 * a shallow band along the coast (`shallow`).
 * reveal: number 0-1 (states dither in west to east) or { id: 0-1 }; an
 * unrevealed state is `land` inside the outline. highlight: { id: 0-1 } a
 * pulsing `highlightKey` rim inside the state. dim: { id: 0-1 } steps it
 * toward `dimKey`. insets: frames round the inset boxes (`frameKey`).
 * pin: { at: id | [x, y] (in size px), u: 0-1 (drops in and bounces;
 * default 1), key } — the kit's map.pin. labels: false | true | [ids]:
 * state ids in silkscreen at their label points. Keys: sea edge coast land
 * glowKey gridKey shallow highlightKey dimKey frameKey labelKey
 * (sea false: no sea, for a map laid over another picture).
 * Returns { x, y, w, h, at(id) -> [x, y] screen label point, pin: [x, y] }.
 */
export function usStates(g, data, {
  x = 0, y = 0, size = "full", scale = 1, style = "screen", t = 0, seed = 1,
  fills = null, fill = null, tints = null, sea = null, edge = "j", coast = "K", land = "u",
  glowKey = "n", gridKey = "j", shallow = null, highlightKey = "Y", dimKey = "j", frameKey = "j", labelKey = "K",
  reveal = null, highlight = null, dim = null, insets = true, pin: pinOpt = null, labels = false, grid = true, waves = true,
} = {}) {
  const table = style === "table";
  if (sea === null) sea = table ? "s" : "M";
  if (shallow === null) shallow = "S";
  const s = Math.max(1, Math.round(scale));
  const R = usRaster(data, size, s);
  const { W, H, id, near } = R;
  const X = Math.round(x);
  const Y = Math.round(y);
  const states = data.states;
  const tk = tints || data.tintKeys || ["5", "6", "7", "8", "9", "0"];
  const fillOf = states.map((st) => (fills && fills[st.id]) || fill || tk[(st.tint ?? 0) % tk.length]);
  const S = R.S;
  const rev = states.map((st) => {
    if (reveal == null) return 1;
    if (typeof reveal === "number") {
      const b = st[size]?.bbox;
      const xn = b ? (b[0] + b[2]) / 2 / S.w : 0.5;
      return Math.max(0, Math.min(1, (reveal * 1.25 - xn) / 0.25));
    }
    return reveal[st.id] ?? 0;
  });
  const hl = states.map((st) => usPick(highlight, st.id, 0));
  const dm = states.map((st) => usPick(dim, st.id, 0));
  const pulse = 0.6 + 0.4 * Math.sin(t * Math.PI * 2 * 0.8);
  const bay = (gx, gy) => BAYER8[((gy & 7) << 3) | (gx & 7)];
  const keys = new Array(W * H);
  const g6 = step(t, 6);
  for (let yy = 0; yy < H; yy++) {
    for (let xx = 0; xx < W; xx++) {
      const k = yy * W + xx;
      const a = id[k];
      const gx = X + xx;
      const gy = Y + yy;
      let key = sea;
      if (!a) {
        if (sea === false) key = null;
        else if (table) {
          if (near[k] === 1) key = shallow;
          else if (near[k] === 2 && (gx + gy) % 2 === 0) key = shallow;
        } else {
          if (glowKey && near[k] === 1) key = glowKey;
          else if (glowKey && near[k] === 2 && (gx + gy) % 2 === 0) key = glowKey;
          else if (grid && gridKey && ((xx % (20 * s) === 0 && yy % 2 === 0) || (yy % (20 * s) === 0 && xx % 2 === 0))) key = gridKey;
        }
      } else {
        const i = a - 1;
        const u = rev[i];
        const shown = u >= 1 || (u > 0 && bay(gx, gy) < u * 64);
        key = shown ? fillOf[i] : land;
        if (shown && dm[i] > 0 && bay(gx, gy) < dm[i] * 40) key = dimKey;
        if (shown && hl[i] > 0 && R.rim[k] && hl[i] * pulse > 0.3) key = highlightKey;
        if (R.border[k] && (shown || rev[(id[k + 1] || id[k + W] || a) - 1] > 0)) key = edge;
        if (R.coast[k]) key = coast;
      }
      keys[k] = key;
    }
  }
  // sea life on the table map: short chart ripples that drift (never on land)
  if (table && waves && sea !== false) {
    for (let cy = 3; cy < H; cy += 9) {
      for (let cx = 0; cx < W; cx += 17) {
        const bx = cx + Math.floor(hash(seed, cx, cy, 1) * 12) + (step(t, 2) + Math.floor(hash(seed, cx, cy) * 4)) % 3;
        const by = cy + Math.floor(hash(seed, cx, cy, 2) * 5);
        for (let i = 0; i < 3; i++) {
          const kx = bx + i;
          if (kx >= W || by >= H) continue;
          const k = by * W + kx;
          if (!id[k] && near[k] === 3) keys[k] = (i === 1 && hash(seed, cx, cy, g6 >> 2) < 0.3) ? "h" : shallow;
        }
      }
    }
  }
  // emit as runs
  for (let yy = 0; yy < H; yy++) {
    let xx = 0;
    while (xx < W) {
      const k = keys[yy * W + xx];
      let e = xx + 1;
      while (e < W && keys[yy * W + e] === k) e++;
      if (k != null) g.rect(X + xx, Y + yy, e - xx, 1, k);
      xx = e;
    }
  }
  if (insets && S.insets) for (const [ix, iy, iw, ih] of Object.values(S.insets)) {
    const fx = X + ix * s;
    const fy = Y + iy * s;
    for (let i = 0; i < iw * s; i += 2) (g.px(fx + i, fy, frameKey), g.px(fx + i, fy + ih * s - 1, frameKey));
    for (let i = 0; i < ih * s; i += 2) (g.px(fx, fy + i, frameKey), g.px(fx + iw * s - 1, fy + i, frameKey));
  }
  const at = (sid) => {
    const p = S.pins?.[sid] || states.find((st) => st.id === sid)?.[size]?.label;
    return p ? [X + p[0] * s, Y + p[1] * s] : null;
  };
  if (labels) {
    for (const st of states) {
      if (Array.isArray(labels) && !labels.includes(st.id)) continue;
      const p = st[size]?.label;
      if (!p) continue;
      g.text(st.id, X + p[0] * s, Y + p[1] * s - 2, { font: "silkscreen", color: labelKey, align: "center" });
    }
  }
  let pinAt = null;
  if (pinOpt) {
    const p = Array.isArray(pinOpt.at) ? [X + pinOpt.at[0] * s, Y + pinOpt.at[1] * s] : at(pinOpt.at ?? "DC");
    if (p) {
      const u = Math.max(0, Math.min(1, pinOpt.u ?? 1));
      let dy = 0;
      if (u < 0.5) dy = -Math.round(36 * (1 - (u / 0.5) ** 2));
      else if (u < 0.8) dy = -Math.round(Math.sin(((u - 0.5) / 0.3) * Math.PI) * 5);
      if (u > 0) pin(g, p[0], p[1] + dy, { t, key: pinOpt.key ?? "Y", pulse: u >= 1 });
      pinAt = p;
    }
  }
  return { x: X, y: Y, w: W, h: H, at, pin: pinAt };
}

// A tiny baked set in usStates' format, for the kit gallery only (three
// made-up areas on an island; real sets live in a film's data/).
const US_SAMPLE = {
  tintKeys: ["5", "6", "7", "8", "9", "0"],
  sizes: { demo: { w: 140, h: 80, insets: { I: [104, 56, 30, 20] }, pins: { CAP: [86, 34] } } },
  states: [
    { id: "WA", name: "West", tint: 0, demo: { rings: [[14, 22, 30, 12, 52, 10, 54, 40, 50, 64, 30, 66, 18, 54, 10, 38]], label: [32, 38], bbox: [10, 10, 54, 66] } },
    { id: "MI", name: "Middle", tint: 2, demo: { rings: [[52, 10, 84, 12, 86, 44, 80, 60, 50, 64, 54, 40]], label: [68, 36], bbox: [50, 10, 86, 64] } },
    { id: "EA", name: "East", tint: 4, demo: { rings: [[84, 12, 104, 16, 120, 26, 116, 40, 100, 44, 98, 52, 86, 44]], label: [100, 30], bbox: [84, 12, 120, 52] } },
    { id: "IS", name: "Isle", tint: 1, demo: { rings: [[110, 62, 120, 60, 126, 66, 118, 72, 110, 70]], label: [118, 66], bbox: [110, 60, 126, 72] } },
  ],
};

meta.push(
  { name: "map.usStates", tags: ["map", "states", "country", "wall screen", "map table", "reveal", "pin"], params: { data: "baked rings (see the doc)", x: "px", y: "px", size: "data.sizes key", scale: "int", style: "screen | table", fills: "{ id: key }", fill: "key", reveal: "0-1 | { id: 0-1 }", highlight: "{ id: 0-1 }", dim: "{ id: 0-1 }", insets: "bool", pin: "{ at: id | [x, y], u: 0-1, key }", labels: "bool | [ids]", t: "s", keys: "sea edge coast land glowKey gridKey shallow highlightKey dimKey frameKey labelKey" },
    demo: { w: 290, h: 80, draw: (g, t) => {
      usStates(g, US_SAMPLE, { size: "demo", t, pin: { at: "CAP", u: Math.min(1, t) }, labels: true });
      usStates(g, US_SAMPLE, { x: 150, size: "demo", style: "table", t, reveal: Math.min(1, t * 0.8), highlight: { MI: 1 } });
    } } },
);
