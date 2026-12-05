// A disused wartime airfield turned weekend racetrack, for the SDF renderer (kit/sdf.js): two long parallel asphalt runways
// with faded threshold bars, painted numbers and centreline dashes, taxiway stubs and grass, the far end of one runway made
// into a drag strip (two lanes, a start line, dark burnout rubber, a steel guardrail down the middle), and at the far end the
// weekend: 1980s cars and pickups, camper trailers, ridge and dome tents, lawn chairs and small people with no faces, all
// throwing long shadows in a low sun; low base hangars to one side, aspen clumps, and a lake shore some kilometres off.
// Built for the Gimli Glider (RCAF Station Gimli, 23 July 1983; runway 32 Left, 7,200 ft in the Board of Inquiry's report),
// but every part is a parameter: runway count, length, width, numbers, the drag strip's span, the camp, the lake.
//
// World units are metres, y up. The layout lives in a local frame: u to the right of the landing direction, v along it
// (the threshold of the main runway at v = 0, landing toward +v; u is to the pilot's right as seen on screen), placed in the world with `frame: { x, z, yaw }` (yaw turns
// local +v away from world +z toward +x). People are about 1.75 m tall, a car 4.7 m long: at 11 px/m that is the house scale.
//   const L = GIMLI;                                         // the default layout (local metres)
//   render3d(fb, { camera, light, sky, ground: airfieldGround({ frame, scrape }), objects: [airfieldProps({ frame, t })],
//                  spheres: [airfieldTrees({ frame })] });
// airfieldGround({ y, frame, layout, seed, scrape: { u, v0, v1, w } }) draws a fresh grey gouge along the runway (a nose
// sliding on concrete) from v0 to v1. localToWorld(frame, u, v, y) and worldToLocal(frame, x, z) convert points; frameDir
// gives a world direction from a local bearing (0 = along the runway, + to the right) and an elevation.
// Pass the scene's sun to airfieldGround({ sun }) and it draws the camp's, the rail's and the hangars' long shadows itself (the
// props don't cast through the renderer by default: at a grazing sun its soft shadows band). The ground is lit by the scene's key (wrap keeps it in the lit band, so long shadows read); give the scene
// fog: { color: the sky's horizon haze, density: about 1/5000 } so the far field melts into the sky.
// `t` (s) gives the people a little life (a sway, a turned head). Pure function of its arguments: no clocks, no randomness.

import { groundPlane, sdfObject, sphereSet, sdBox, sdRoundBox, sdCapsule, sdEllipsoid, sdCylinder, sdSphere, setPart, smin, hash3, noise3, fbm3, clamp01, smoothstep, mixCol, lodFade } from "./sdf.js";

const { abs, min, max, floor, sqrt, sin, cos, PI, hypot } = Math;
const B4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

/** The default layout: Gimli, 1983 (local metres). Lengths from the Board of Inquiry (7,200 ft runway); the rest a reconstruction. */
export const GIMLI = {
  runways: [
    { u: 0, len: 2195, w: 61, num: "32L", disused: true },
    { u: 320, len: 2075, w: 61, num: "32R", disused: false, v0: 60 },
  ],
  drag: { v0: 1560, v1: 2120, rail: [1600, 2120], start: 1600 },       // the drag strip on the far end of the main runway
  camp: { v0: 2150, v1: 2290, u0: -95, u1: 100, n: 48 },               // cars, campers, tents beyond and beside the far end
  hangars: [{ u: -420, v: 900, w: 60, l: 45, h: 11 }, { u: -430, v: 980, w: 40, l: 30, h: 8 }, { u: -400, v: 1060, w: 70, l: 50, h: 13 }],
  apron: { u0: -480, u1: -340, v0: 840, v1: 1140 },
  taxi: [{ v: 300 }, { v: 1100 }, { v: 1900 }],
  lake: { dist: 4000, bearing: 2.27 },     // the shore's distance from the runway's middle and its bearing (rad, + to the right; 130 deg = right and behind)
};

// kit/sdf.js cameras see +x on the LEFT when looking along +z, so the local right (u) is world -x at yaw 0.
export function localToWorld(frame = {}, u = 0, v = 0, y = 0) {
  const c = cos(frame.yaw || 0), s = sin(frame.yaw || 0);
  return [(frame.x || 0) - u * c + v * s, y, (frame.z || 0) + u * s + v * c];
}
export function worldToLocal(frame = {}, x = 0, z = 0) {
  const c = cos(frame.yaw || 0), s = sin(frame.yaw || 0), X = x - (frame.x || 0), Z = z - (frame.z || 0);
  return [-X * c + Z * s, X * s + Z * c];
}
/** A world unit direction from a local bearing (rad from +v toward +u) and an elevation (rad): e.g. the sun 30 deg left of the runway, 6 deg up. */
export function frameDir(frame = {}, bearing = 0, el = 0) {
  const u = sin(bearing) * cos(el), v = cos(bearing) * cos(el);
  const p = localToWorld({ ...frame, x: 0, z: 0 }, u, v, 0);
  return [p[0], sin(el), p[2]];
}

// a 3 x 5 block font for runway numbers (rows top to bottom)
const GLYPH = {
  0: ["111", "101", "101", "101", "111"], 1: ["010", "110", "010", "010", "111"], 2: ["111", "001", "111", "100", "111"], 3: ["111", "001", "111", "001", "111"],
  4: ["101", "101", "111", "001", "001"], 5: ["111", "100", "111", "001", "111"], 6: ["111", "100", "111", "101", "111"], 7: ["111", "001", "010", "010", "010"],
  8: ["111", "101", "111", "101", "111"], 9: ["111", "101", "111", "001", "111"], L: ["100", "100", "100", "100", "111"], R: ["110", "101", "110", "101", "101"], C: ["111", "100", "100", "100", "111"],
};
/** 1 where runway text covers (cu, cv): cu across the runway from its centre, cv along it from the text's foot; cell size m. */
function runwayText(str, cu, cv, cell) {
  // two digits side by side on the upper line, the letter centred below (as painted)
  const digits = str.replace(/[LRC]/g, ""), letter = str.replace(/[0-9]/g, "");
  const lines = letter ? [letter, digits] : [digits];       // first line nearest the threshold
  const lineH = cell * 5, gap = cell * 3;
  for (let li = 0; li < lines.length; li++) {
    const s = lines[li], y0 = li * (lineH + gap);
    if (cv < y0 || cv >= y0 + lineH) continue;
    const width = s.length * cell * 3 + (s.length - 1) * cell * 1.5;
    const x = cu + width / 2;
    if (x < 0 || x >= width) continue;
    const ci = floor(x / (cell * 4.5)), cx = x - ci * cell * 4.5;
    if (ci >= s.length || cx >= cell * 3) continue;
    const g = GLYPH[s[ci]];
    if (!g) continue;
    const row = 4 - floor((cv - y0) / cell), col = floor(cx / cell);
    if (g[row] && g[row][col] === "1") return 1;
  }
  return 0;
}

/** The airfield ground: runways, markings, drag strip, taxiways, apron, grass, the lake beyond. */
export function airfieldGround(o = {}) {
  const opts = { y: 0, frame: { x: 0, z: 0, yaw: 0 }, layout: GIMLI, seed: 7, scrape: null, maxDist: 60000, wrap: 40, lum: 0.6, ...o };
  const Lo = opts.layout, sd = opts.seed, sc = opts.scrape;
  const mid = Lo.runways[0].len / 2;
  const lb = Lo.lake ? [sin(Lo.lake.bearing), cos(Lo.lake.bearing)] : null;
  const shadeAt = opts.sun ? campShadows(opts) : null;
  const material = (h) => {
    const [u, v] = worldToLocal(opts.frame, h.x, h.z);
    const px = h.px;
    let c, spec = 0.05;
    // grass: late-July prairie, warm ochre-green, with mowing bands; tone changes are an ordered (Bayer 4x4) dither at about
    // the pixel's footprint, never a flat field or a soft blur (2026-11-19 review: flat olive read as programmer art)
    const gn = noise3(u / 25, v / 25, 1.3, sd) * 0.08 + noise3(u / 4, v / 4, 2.1, sd) * 0.05 * lodFade(4, px);
    const G0 = opts.grass || [[0.56, 0.5, 0.24], [0.66, 0.56, 0.28], [0.46, 0.44, 0.2]];
    c = mixCol([G0[0][0] + gn, G0[0][1] + gn, G0[0][2]], [G0[1][0] + gn, G0[1][1] + gn, G0[1][2]], ((floor(v / 18) & 1) ? 0.4 : 0) * lodFade(18, px) + 0.2 * (1 - lodFade(18, px)));
    {
      const q = max(px, 0.05), iu = floor(u / q) & 3, iv = floor(v / q) & 3;
      const th = (B4[iv * 4 + iu] + 0.5) / 16;
      const k = noise3(u / 60, v / 60, 9.1, sd) * 0.7 + noise3(u / 14, v / 14, 9.7, sd) * 0.3 * lodFade(14, px);
      if (k > 0.42 + th * 0.2) c = mixCol(c, G0[2], 0.75);
    }
    // the lake beyond the shore
    if (lb) {
      const d = (u) * lb[0] + (v - mid) * lb[1] + (noise3(u / 400, v / 400, 3.3, sd) - 0.5) * 300;
      if (d > Lo.lake.dist) { c = mixCol([0.2, 0.26, 0.28], [0.9, 0.78, 0.55], 0.35 + 0.5 * (1 - h.vy)); h.r = c[0] * opts.lum; h.g = c[1] * opts.lum; h.b = c[2] * opts.lum; h.spec = 1.2; h.shin = 60; h.wrap = opts.wrap; h.ao = 1; h.rim = 0; return; }
      if (d > Lo.lake.dist - 40) c = [0.78, 0.7, 0.5];
    }
    // apron
    const ap = Lo.apron;
    if (ap && u > ap.u0 && u < ap.u1 && v > ap.v0 && v < ap.v1) c = [0.5, 0.48, 0.44];
    // taxiway stubs from the main runway to the apron and to the other runway
    for (const tw of Lo.taxi || []) if (abs(v - tw.v) < 12 && u > (ap ? ap.u1 - 5 : -200) && u < Lo.runways[Lo.runways.length - 1].u) c = [0.42, 0.4, 0.37];
    // runways
    for (const r of Lo.runways) {
      const ru = u - r.u, v0 = r.v0 || 0, rv = v - v0;
      if (abs(ru) > r.w / 2 || rv < 0 || rv > r.len) continue;
      const n = noise3(ru / 9, rv / 9, 5.5, sd) * 0.05 + noise3(ru / 60, rv / 60, 6.6, sd) * 0.06;
      // old asphalt, sun-bleached to a warm pale grey (the disused one paler), a few dark tar-sealed cracks (no slab joints)
      c = r.disused ? [0.44 + n, 0.42 + n, 0.39 + n] : [0.36 + n, 0.35 + n, 0.33 + n];
      if (lodFade(1.5, px) > 0.5 && abs(noise3(ru / 30, rv / 30, 4.4, sd) - 0.5) < 0.006) c = mixCol(c, [0.22, 0.21, 0.2], 0.45);
      const paint = r.disused ? [0.9, 0.88, 0.82] : [0.95, 0.94, 0.9];
      const fade = r.disused ? 0.92 : 1;
      let mark = 0;
      // threshold bars, the number, centreline dashes, aiming-point blocks
      if (rv > 6 && rv < 36 && abs(ru) < r.w / 2 - 3) { const k = ((ru + r.w / 2) / (r.w / 16)) % 2; if (k > 0.35 && k < 1.35) mark = 1; }
      if (rv > 44 && rv < 44 + 18 * 2 + 10.8) mark = max(mark, runwayText(r.num, ru, rv - 44, 3.6));
      if (rv > 120 && rv < r.len - 120 && abs(ru) < 0.5 && (rv % 60) < 36) mark = 1;
      if (rv > 300 && rv < 345 && abs(abs(ru) - 9) < 4) mark = 1;
      if (mark && lodFade(1.2, px) > 0.3) c = mixCol(c, paint, fade * (0.85 + 0.15 * noise3(ru, rv, 7.7, sd)));
      // the drag strip on the far end: lane lines, a start line, dark rubber
      const dg = r === Lo.runways[0] ? Lo.drag : null;
      if (dg && v > dg.v0 && v < dg.v1) {
        if (abs(abs(ru) - 7) < 0.3 || abs(abs(ru) - 14) < 0.3) c = mixCol(c, [0.92, 0.9, 0.82], 0.85);
        if (abs(v - dg.start) < 0.6 && abs(ru) < 14) c = [0.95, 0.94, 0.88];
        const lane = abs(abs(ru) - 3.5) < 1.2 || abs(abs(ru) - 10.5) < 1.2;
        const rub = clamp01(1 - (v - dg.start) / 160) * (v > dg.start - 8 ? 1 : 0);
        if (lane && rub > 0) c = mixCol(c, [0.12, 0.11, 0.1], rub * (0.6 + 0.4 * noise3(ru * 2, v / 3, 8.8, sd)));
      }
      // the fresh gouge of a nose sliding along the runway
      if (sc && r === Lo.runways[0] && v > sc.v0 && v < sc.v1 && abs(u - (sc.u || 0)) < (sc.w || 1.6)) {
        const k = abs(u - (sc.u || 0)) / (sc.w || 1.6);
        c = k < 0.45 ? [0.72, 0.7, 0.66] : mixCol([0.18, 0.17, 0.16], c, k);
      }
      spec = 0.12;
    }
    // the camp's long shadows (analytic, crisp at any sun height)
    if (shadeAt) { const k = shadeAt(u, v); if (k > 0) c = mixCol(c, [c[0] * 0.42, c[1] * 0.4, c[2] * 0.42], k); }
    h.r = c[0] * opts.lum; h.g = c[1] * opts.lum; h.b = c[2] * opts.lum; h.spec = spec; h.shin = 18; h.wrap = opts.wrap; h.ao = 1; h.rim = 0; h.outlineMul = 0;
  };
  return groundPlane({ y: opts.y, maxDist: opts.maxDist, material });
}

const HGT = { car: 1.45, pickup: 1.65, camper: 2.5, tent: 1.35, dome: 1.15, chair: 0.95, person: 1.75, sitter: 1.2, kart: 0.95, bike: 1.0 };
const HW = { car: 0.9, pickup: 0.92, camper: 1.2, tent: 1.25, dome: 1.2, chair: 0.28, person: 0.22, sitter: 0.25, kart: 0.65, bike: 0.12 };
const TAPER = { tent: 0.15, dome: 0.3, person: 0.5, sitter: 0.5, chair: 0.7, kart: 0.5, bike: 0.6 };
/** Shadow coverage 0-1 at local (u, v) from the camp's items, the guardrail and the hangars, for the sun opts.sun (world unit
 *  vector): each item casts a capsule away from the sun, as long as its height over the tangent of the sun's elevation. */
function campShadows(opts) {
  const Lo = opts.layout, fr = opts.frame, sun = opts.sun;
  const c = cos(fr.yaw || 0), s = sin(fr.yaw || 0);
  // the sun in local axes: right (u) = (-c, 0, s), forward (v) = (s, 0, c)
  const su = -sun[0] * c + sun[2] * s, sv = sun[0] * s + sun[2] * c, sh = hypot(su, sv) || 1;
  const el = Math.atan2(sun[1], sh), cot = 1 / Math.tan(max(0.03, el));
  const au = -su / sh, av = -sv / sh;       // away from the sun along the ground
  const items = Lo.camp ? campLayout(Lo, opts.seed) : [];
  const S = 16, grid = new Map();
  for (const it of items) {
    const L = HGT[it.kind] * cot, r = HW[it.kind] + 0.5;
    const e = [it.u + au * L, it.v + av * L];
    for (let a = floor((min(it.u, e[0]) - r) / S); a <= floor((max(it.u, e[0]) + r) / S); a++) for (let b = floor((min(it.v, e[1]) - r) / S); b <= floor((max(it.v, e[1]) + r) / S); b++) {
      const k = a * 100003 + b; if (!grid.has(k)) grid.set(k, []); grid.get(k).push({ it, L });
    }
  }
  const dg = Lo.drag, ru0 = Lo.runways[0].u, railL = 0.78 * cot;
  return (u, v) => {
    let k = 0;
    const cell = grid.get(floor(u / S) * 100003 + floor(v / S));
    if (cell) for (const { it, L } of cell) {
      const du = u - it.u, dv = v - it.v;
      const along = du * au + dv * av;
      if (along < -HW[it.kind] || along > L) continue;
      const across = abs(du * av - dv * au);
      const f = clamp01(along / L), w = HW[it.kind] * (1 - (1 - (TAPER[it.kind] ?? 1)) * f);
      if (across < w) { k = 1; break; }
    }
    // the guardrail's thin line shadow
    if (!k && dg && v > dg.rail[0] && v < dg.rail[1]) {
      const along = (u - ru0) * au + 0 * av;
      if (along > 0 && along < railL * abs(au) + 0.15) k = 0.8;
    }
    // hangars: the box's shadow, swept away from the sun
    if (!k) for (const hg of Lo.hangars || []) {
      const L = hg.h * cot;
      for (let q = 0; q <= 1; q += 0.125) {
        const cu = hg.u + au * L * q, cv = hg.v + av * L * q, hh = 1 - q * 0.45;
        if (abs(u - cu) < hg.w / 2 * hh && abs(v - cv) < hg.l / 2 * hh) { k = 1; break; }
      }
      if (k) break;
    }
    return k;
  };
}

const CAR_COLS = [[0.55, 0.4, 0.26], [0.86, 0.8, 0.64], [0.3, 0.38, 0.28], [0.55, 0.62, 0.7], [0.48, 0.18, 0.16], [0.9, 0.88, 0.82], [0.66, 0.52, 0.3], [0.32, 0.3, 0.34]];
const TENT_COLS = [[0.82, 0.62, 0.3], [0.36, 0.5, 0.36], [0.78, 0.76, 0.66], [0.4, 0.5, 0.62], [0.72, 0.42, 0.24]];
const KART_COLS = [[0.92, 0.28, 0.12], [0.98, 0.78, 0.16], [0.2, 0.42, 0.78], [0.18, 0.6, 0.34]];
const SHIRT = [[0.85, 0.82, 0.72], [0.36, 0.48, 0.62], [0.72, 0.46, 0.22], [0.3, 0.44, 0.32], [0.62, 0.3, 0.26], [0.88, 0.76, 0.4]];

/** The camp's items (local metres): seeded rows of cars, campers, tents, chairs and people beyond and beside the strip's end. */
export function campLayout(layout = GIMLI, seed = 7) {
  const cp = layout.camp, items = [];
  if (!cp) return items;
  const rows = 4, per = Math.ceil(cp.n / rows);
  for (let i = 0; i < cp.n; i++) {
    const row = floor(i / per), col = i % per;
    const h = hash3(i, 1, 9, seed);
    const kind = h < 0.32 ? "car" : h < 0.46 ? "pickup" : h < 0.64 ? "camper" : h < 0.84 ? "tent" : "dome";
    const u = cp.u0 + (col + 0.5) * (cp.u1 - cp.u0) / per + (hash3(i, 2, 9, seed) - 0.5) * 3;
    const v = cp.v0 + (row + 0.5) * (cp.v1 - cp.v0) / rows + (hash3(i, 3, 9, seed) - 0.5) * 6;
    const yaw = (hash3(i, 4, 9, seed) - 0.5) * 0.6 + (hash3(i, 5, 9, seed) > 0.5 ? PI / 2 : 0);
    items.push({ kind, u, v, yaw, col: floor(hash3(i, 6, 9, seed) * 8), i });
    // chairs and people near some of them
    if (hash3(i, 7, 9, seed) > 0.45) {
      const n = 1 + floor(hash3(i, 8, 9, seed) * 3);
      for (let k = 0; k < n; k++) {
        const a = hash3(i, 10 + k, 9, seed) * 2 * PI, r = 4 + hash3(i, 20 + k, 9, seed) * 2;
        const sit = hash3(i, 30 + k, 9, seed) > 0.5;
        if (sit) items.push({ kind: "chair", u: u + cos(a) * r, v: v + sin(a) * r, yaw: a + PI, col: k, i: i * 10 + k });
        items.push({ kind: sit ? "sitter" : "person", u: u + cos(a) * r, v: v + sin(a) * r, yaw: a + PI, col: floor(hash3(i, 40 + k, 9, seed) * 6), i: i * 10 + k });
      }
    }
  }
  // hand-placed items (layout.camp.extra: [{ kind, u, v, yaw, col }]): a film's foreground kart, bicycles or tents
  (cp.extra || []).forEach((e, k) => items.push({ col: 0, yaw: 0, ...e, i: 9000 + k }));
  return items;
}
const RAD = { car: 3.0, pickup: 3.2, camper: 4.2, tent: 2.6, dome: 2.0, chair: 0.7, person: 1.2, sitter: 1.0, kart: 1.4, bike: 1.0 };

/** One item's distance in its own frame (x across, z along its length, y up from the ground); sets ITEM.sub. */
const ITEM = { sub: 0 };
function itemDist(it, x, y, z, t) {
  let d = 1e9;
  switch (it.kind) {
    case "car": {
      d = sdRoundBox(x, y - 0.62, z, 0.88, 0.32, 2.35, 0.12); ITEM.sub = 1;
      const cab = sdRoundBox(x, y - 1.12, z + 0.15, 0.78, 0.26, 1.1, 0.1);
      if (cab < d) { d = cab; ITEM.sub = 2; }
      for (const wz of [-1.45, 1.4]) for (const wx of [-0.82, 0.82]) { const w = sdCylinder(y - 0.33, x - wx, z - wz, 0.33, 0.11); if (w < d) { d = w; ITEM.sub = 3; } }
      return d;
    }
    case "pickup": {
      d = sdRoundBox(x, y - 0.68, z, 0.9, 0.34, 2.6, 0.1); ITEM.sub = 1;
      const cab = sdRoundBox(x, y - 1.3, z + 0.9, 0.82, 0.32, 0.7, 0.08);
      if (cab < d) { d = cab; ITEM.sub = 2; }
      for (const wz of [-1.6, 1.6]) for (const wx of [-0.86, 0.86]) { const w = sdCylinder(y - 0.38, x - wx, z - wz, 0.38, 0.12); if (w < d) { d = w; ITEM.sub = 3; } }
      return d;
    }
    case "camper": {
      d = sdRoundBox(x, y - 1.45, z, 1.2, 1.05, 3.0, 0.28); ITEM.sub = 4;
      const hitch = sdCapsule(x, y, z, 0, 0.45, 3.0, 0, 0.45, 4.0, 0.06);
      if (hitch < d) { d = hitch; ITEM.sub = 3; }
      for (const wx of [-1.1, 1.1]) { const w = sdCylinder(y - 0.36, x - wx, z + 0.3, 0.36, 0.12); if (w < d) { d = w; ITEM.sub = 3; } }
      return d;
    }
    case "tent": {
      // a ridge tent: the intersection of two leaning planes over a footprint
      const hw = 1.25, hl = 1.6, ht = 1.35;
      const roof = (abs(x) * ht + y * hw - ht * hw) / hypot(ht, hw);
      d = max(roof, -y, abs(z) - hl); ITEM.sub = 5;
      return d;
    }
    case "dome": { d = max(sdEllipsoid(x, y, z, 1.25, 1.15, 1.25), -y); ITEM.sub = 5; return d; }
    case "kart": {
      // a racing go-kart, parked: a low open tube frame (z along its length), a bodywork tray, a seat, a roll hoop behind the
      // seat, a steering column, four fat little wheels (no driver)
      d = sdRoundBox(x, y - 0.2, z, 0.5, 0.06, 0.85, 0.04); ITEM.sub = 10;                       // the floor tray
      d = min(d, sdRoundBox(x, y - 0.32, z + 0.72, 0.42, 0.1, 0.16, 0.05));                       // the front nose panel
      for (const sx of [-0.55, 0.55]) d = min(d, sdCapsule(x, y, z, sx, 0.24, -0.7, sx, 0.24, 0.7, 0.035));   // side tubes
      const seat = sdRoundBox(x, y - 0.42, z + 0.05, 0.24, 0.2, 0.22, 0.08);
      if (seat < d) { d = seat; ITEM.sub = 11; }
      let bar = min(sdCapsule(x, y, z, -0.3, 0.25, -0.25, -0.26, 0.95, -0.25, 0.035), sdCapsule(x, y, z, 0.3, 0.25, -0.25, 0.26, 0.95, -0.25, 0.035));
      bar = min(bar, sdCapsule(x, y, z, -0.26, 0.95, -0.25, 0.26, 0.95, -0.25, 0.035));       // the roll hoop
      bar = min(bar, sdCapsule(x, y, z, 0, 0.3, 0.62, 0, 0.62, 0.38, 0.025), sdCapsule(x, y, z, -0.15, 0.64, 0.38, 0.15, 0.64, 0.38, 0.025));   // column, wheel
      if (bar < d) { d = bar; ITEM.sub = 12; }
      for (const wz of [-0.62, 0.66]) for (const wx of [-0.62, 0.62]) { const w = sdCylinder(y - 0.15, x - wx, z - wz, 0.15, 0.1); if (w < d) { d = w; ITEM.sub = 3; } }
      return d;
    }
    case "bike": {
      // a bicycle on its side stand: two wheels (z along it), a diamond frame, a bar and a saddle
      let w = 1e9;
      for (const wz of [-0.52, 0.52]) w = min(w, max(abs(hypot(y - 0.34, z - wz) - 0.32) - 0.025, abs(x) - 0.025));
      d = w; ITEM.sub = 3;
      let f = min(sdCapsule(x, y, z, 0, 0.34, -0.52, 0, 0.38, 0.0, 0.022), sdCapsule(x, y, z, 0, 0.38, 0.0, 0, 0.78, -0.12, 0.022));
      f = min(f, sdCapsule(x, y, z, 0, 0.78, -0.12, 0, 0.8, 0.4, 0.022), sdCapsule(x, y, z, 0, 0.38, 0.0, 0, 0.8, 0.4, 0.022), sdCapsule(x, y, z, 0, 0.8, 0.4, 0, 0.34, 0.52, 0.022));
      f = min(f, sdCapsule(x, y, z, 0, 0.78, -0.12, 0, 0.34, -0.52, 0.02), sdCapsule(x, y, z, -0.22, 0.95, 0.42, 0.22, 0.95, 0.42, 0.02), sdCapsule(x, y, z, 0, 0.8, 0.4, 0, 0.95, 0.42, 0.02));
      f = min(f, sdRoundBox(x, y - 0.86, z + 0.14, 0.06, 0.025, 0.11, 0.02));
      if (f < d) { d = f; ITEM.sub = 13; }
      return d;
    }
    case "chair": {
      d = sdBox(x, y - 0.42, z, 0.27, 0.03, 0.25); ITEM.sub = 6;
      d = min(d, sdBox(x, y - 0.7, z - 0.25, 0.27, 0.3, 0.03));
      for (const lx of [-0.25, 0.25]) d = min(d, sdCapsule(x, y, z, lx, 0, -0.22, lx, 0.42, 0.2, 0.025), sdCapsule(x, y, z, lx, 0, 0.22, lx, 0.42, -0.2, 0.025));
      return d;
    }
    case "person": case "sitter": {
      const sit = it.kind === "sitter", sw = 0.03 * sin(t * (1.1 + (it.i % 5) * 0.13) + it.i);
      const base = sit ? 0.42 : 0.0;
      // legs, body, head: a simple figure, no face
      let dl = sit ? sdCapsule(x, y, z, 0, 0.47, 0.05, 0, 0.45, -0.4, 0.09) : min(sdCapsule(x, y, z, -0.1, 0.05, 0, -0.1, 0.85, 0, 0.08), sdCapsule(x, y, z, 0.1, 0.05, 0, 0.1, 0.85, 0, 0.08));
      if (sit) dl = min(dl, sdCapsule(x, y, z, 0, 0.45, -0.4, 0, 0.05, -0.45, 0.08));
      const body = sdRoundBox(x + sw, y - base - (sit ? 0.32 : 1.15), z, 0.2, 0.3, 0.12, 0.08);
      const head = sdSphere(x + sw * 1.4, y - base - (sit ? 0.78 : 1.6), z, 0.12);
      d = dl; ITEM.sub = 7;
      if (body < d) { d = body; ITEM.sub = 8; }
      if (head < d) { d = head; ITEM.sub = 9; }
      return d;
    }
  }
  return d;
}

/** The camp and the strip's guardrail and the base hangars as one SDF object. Options: frame, layout, seed, t, camp (bool),
 *  rail (bool), hangars (bool), people (bool). Items sit on the ground at y (default 0). */
export function airfieldProps(o = {}) {
  const opts = { frame: { x: 0, z: 0, yaw: 0 }, layout: GIMLI, seed: 7, t: 0, y: 0, camp: true, rail: true, hangars: true, people: true, lum: 0.62, ...o };
  const Lo = opts.layout, fr = opts.frame, t = opts.t;
  const items = (opts.camp ? campLayout(Lo, opts.seed) : []).filter((it) => opts.people || (it.kind !== "person" && it.kind !== "sitter"));
  // spatial hash: 8 m cells; each lists every item whose bound comes within one cell (M) of it, so an item missing from a
  // cell's list is at least M away. Empty cells carry a precomputed lower bound to the nearest item (honest distances keep the
  // renderer's soft shadows clean at a low sun).
  const S = 8, M = 8, TOP = 2.7, grid = new Map(), byI = new Map(), lbGrid = new Map();
  let bu0 = 1e9, bu1 = -1e9, bv0 = 1e9, bv1 = -1e9;
  for (const it of items) {
    const r = RAD[it.kind] + M;
    byI.set(it.i, it);
    it.c = cos(it.yaw); it.s = sin(it.yaw);
    bu0 = min(bu0, it.u - r); bu1 = max(bu1, it.u + r); bv0 = min(bv0, it.v - r); bv1 = max(bv1, it.v + r);
    for (let a = floor((it.u - r) / S); a <= floor((it.u + r) / S); a++) for (let b = floor((it.v - r) / S); b <= floor((it.v + r) / S); b++) {
      const k = a * 100003 + b; if (!grid.has(k)) grid.set(k, []); grid.get(k).push(it);
    }
  }
  if (items.length) for (let a = floor(bu0 / S) - 1; a <= floor(bu1 / S) + 1; a++) for (let b = floor(bv0 / S) - 1; b <= floor(bv1 / S) + 1; b++) {
    const k = a * 100003 + b;
    if (grid.has(k)) continue;
    let lb = 1e9;
    for (const it of items) {
      const du = max(a * S - it.u, 0, it.u - (a + 1) * S), dv = max(b * S - it.v, 0, it.v - (b + 1) * S);
      lb = min(lb, hypot(du, dv) - RAD[it.kind]);
    }
    lbGrid.set(k, max(lb, 0));
  }
  const dg = Lo.drag, ru0 = Lo.runways[0].u;
  const fc = cos(fr.yaw || 0), fs = sin(fr.yaw || 0);
  let hitItem = null;
  const map = (x, y, z) => {
    // world -> local (u, v), height above the ground
    const X = x - (fr.x || 0), Z = z - (fr.z || 0);
    const u = -X * fc + Z * fs, v = X * fs + Z * fc, h = y - opts.y;
    if (h > 16) return h - 15;
    let d = 1e9, pid = 0;
    hitItem = null;
    // the guardrail: posts and a steel W-beam down the strip's centre (a reconstruction)
    if (opts.rail && dg) {
      const vc = clamp01((v - dg.rail[0]) / (dg.rail[1] - dg.rail[0]));
      const vv = dg.rail[0] + vc * (dg.rail[1] - dg.rail[0]);
      const beam = sdBox(u - ru0, h - 0.62, v - (dg.rail[0] + dg.rail[1]) / 2, 0.06, 0.16, (dg.rail[1] - dg.rail[0]) / 2);
      const pv = vv - (((vv - dg.rail[0]) % 2.0 + 2) % 2.0) + 1.0;
      const post = sdBox(u - ru0 - 0.12, h - 0.4, v - pv, 0.06, 0.4, 0.06);
      const dr = min(beam, post);
      if (dr < d) { d = dr; pid = 1; }
    }
    // hangars: low gabled sheds
    if (opts.hangars) for (const hg of Lo.hangars || []) {
      const lu = u - hg.u, lv = v - hg.v;
      if (abs(lu) > hg.w && abs(lv) > hg.l) { d = min(d, max(abs(lu) - hg.w / 2, abs(lv) - hg.l / 2, h - hg.h)); continue; }
      let dh = sdBox(lu, h - hg.h * 0.35, lv, hg.w / 2, hg.h * 0.35, hg.l / 2);
      const roof = (abs(lu) * hg.h * 0.65 + (h - hg.h * 0.7) * hg.w / 2 - 0) / hypot(hg.h * 0.65, hg.w / 2);
      dh = min(dh, max(roof, abs(lv) - hg.l / 2, -(h - hg.h * 0.7)));
      if (dh < d) { d = dh; pid = 2; }
    }
    // the camp
    if (items.length) {
      const a = floor(u / S), b = floor(v / S), k = a * 100003 + b, cell = grid.get(k);
      let lb;
      if (cell) {
        for (const it of cell) {
          const du = u - it.u, dv = v - it.v;
          const r = RAD[it.kind];
          const bd = hypot(du, dv, max(0, h - r)) - r;
          if (bd > d) continue;
          const lx = du * it.c - dv * it.s, lz = du * it.s + dv * it.c;
          const di = itemDist(it, lx, h, lz, t);
          if (di < d) { d = di; pid = 10 + ITEM.sub; hitItem = it; }
        }
        lb = M;                                                    // unlisted items are at least a margin away
      } else if (lbGrid.has(k)) lb = lbGrid.get(k);
      else lb = max(bu0 - u, u - bu1, bv0 - v, v - bv1, 0) + M;    // outside the camp's box
      const vb = max(0, h - TOP);
      d = min(d, sqrt(lb * lb + vb * vb));
    }
    setPart(pid >= 10 && hitItem ? pid + 100 * (hitItem.i + 1) : pid);
    return d;
  };
  const material = (hh) => {
    const p = hh.part, sub = p % 100, idx = floor(p / 100) - 1;
    let c = [0.6, 0.6, 0.6];
    hh.spec = 0.3; hh.shin = 30; hh.rim = 1;
    if (sub === 1 && p < 10) { c = [0.78, 0.78, 0.76]; hh.spec = 0.9; }                          // guardrail steel
    else if (sub === 2 && p < 10) {                                                              // hangar: weathered paint, dark doors
      c = [0.62, 0.58, 0.5];
      if (hh.y - opts.y < 6 && abs(-hh.nx * fc + hh.nz * fs) > 0.7) c = [0.32, 0.3, 0.28];
      if (hh.ny > 0.4) c = [0.46, 0.44, 0.42];
    } else {
      const it = byI.get(idx) || { col: 0, kind: "car" };
      const k = it.col, q = sub - 10;   // item parts are numbered 10 + ITEM.sub
      if (q === 1) c = CAR_COLS[k % CAR_COLS.length];
      else if (q === 2) { c = mixCol(CAR_COLS[k % CAR_COLS.length], [0.15, 0.17, 0.2], abs(hh.ny) < 0.5 ? 0.75 : 0.1); hh.spec = 1; }
      else if (q === 3) { c = [0.08, 0.08, 0.08]; hh.spec = 0.1; }
      else if (q === 4) { c = [0.92, 0.9, 0.84]; const yy = hh.y - opts.y; if (abs(yy - 1.15) < 0.12) c = CAR_COLS[k % CAR_COLS.length]; if (abs(yy - 1.75) < 0.25 && abs(hh.ny) < 0.5) { c = [0.16, 0.18, 0.2]; hh.spec = 1; } }
      else if (q === 5) c = TENT_COLS[k % TENT_COLS.length];
      else if (q === 6) c = [[0.3, 0.55, 0.45], [0.9, 0.75, 0.3], [0.85, 0.85, 0.82]][k % 3];
      else if (q === 7) c = [0.3, 0.32, 0.4];
      else if (q === 8) c = SHIRT[k % SHIRT.length];
      else if (q === 9) c = [0.66, 0.5, 0.38];
      else if (q === 10) { c = KART_COLS[k % KART_COLS.length]; hh.spec = 0.9; hh.shin = 40; }      // kart bodywork
      else if (q === 11) c = [0.12, 0.11, 0.11];                                                  // kart seat
      else if (q === 12) { c = [0.8, 0.8, 0.78]; hh.spec = 1.1; }                                 // chrome tube
      else if (q === 13) { c = KART_COLS[(k + 2) % KART_COLS.length]; hh.spec = 0.8; }            // bicycle frame
    }
    const lum = opts.lum;
    hh.r = c[0] * lum; hh.g = c[1] * lum; hh.b = c[2] * lum;
  };
  // bound: the whole field (the hangars to the camp)
  const cu = (Lo.camp ? (Lo.camp.u0 + Lo.camp.u1) / 2 : 0), cv = Lo.camp ? Lo.camp.v1 : 0;
  const centre = localToWorld(fr, -150, 1600, opts.y);
  return sdfObject({ id: opts.id || "airfield", map, material, castShadow: opts.castShadow ?? false, bound: [centre[0], centre[1], centre[2], 1100], minPx: opts.minPx ?? 0.4 });
}

/** Aspen clumps and shelter belts as a sphereSet (lit, outlined), seeded along the field's edges. Options: frame, layout, seed, n, y. */
export function airfieldTrees(o = {}) {
  const opts = { frame: { x: 0, z: 0, yaw: 0 }, layout: GIMLI, seed: 7, n: 140, y: 0, ...o };
  const X = [], Y = [], Z = [], R = [], K = [];
  const Lo = opts.layout;
  for (let i = 0; i < opts.n; i++) {
    const clump = floor(i / 7), k = i % 7;
    const side = hash3(clump, 1, 4, opts.seed) > 0.5 ? 1 : -1;
    const cu = side > 0 ? 420 + hash3(clump, 2, 4, opts.seed) * 400 : -560 - hash3(clump, 2, 4, opts.seed) * 300;
    const cv = -200 + hash3(clump, 3, 4, opts.seed) * (Lo.runways[0].len + 700);
    const u = cu + (hash3(i, 4, 4, opts.seed) - 0.5) * 22, v = cv + (hash3(i, 5, 4, opts.seed) - 0.5) * 22;
    const r = 2.2 + hash3(i, 6, 4, opts.seed) * 2.4;
    const p = localToWorld(opts.frame, u, v, opts.y + r * 1.4 + 2);
    X.push(p[0]); Y.push(p[1]); Z.push(p[2]); R.push(r); K.push(hash3(i, 7, 4, opts.seed));
  }
  return sphereSet({ n: X.length, x: X, y: Y, z: Z, r: R, shadowOnGround: true, shadowStrength: 0.6, material: (h) => {
    const k = K[h.part] ?? 0.5;
    const c = mixCol([0.3, 0.42, 0.18], [0.46, 0.52, 0.22], k);
    h.r = c[0]; h.g = c[1]; h.b = c[2]; h.spec = 0; h.wrap = 0.3;
  } });
}

export const meta = [
  { name: "sdfAirfield.airfieldGround", tags: ["3d", "sdf", "ground", "airfield", "runway", "drag strip", "1980s", "lake"],
    params: { frame: "{x, z, yaw}", layout: "GIMLI | custom {runways, drag, camp, hangars, apron, taxi, lake}", scrape: "{u, v0, v1, w} | null", sun: "world unit vector: draws the camp, rail and hangar shadows analytically", wrap: "light wrap (40: the ground sits in the lit band, so only shadows darken it)", lum: "albedo scale 0-1", y: "m", seed: "int" },
    note: "two parallel runways with faded markings and painted numbers, a drag strip (lanes, start line, rubber) on the far end, taxiways, apron, mown grass, a lake shore; a nose-scrape gouge on demand" },
  { name: "sdfAirfield.airfieldProps", tags: ["3d", "sdf", "airfield", "camp", "cars", "tents", "people", "guardrail", "hangar"],
    params: { frame: "{x, z, yaw}", layout: "GIMLI", t: "s (people sway)", castShadow: "bool (default false: airfieldGround({ sun }) draws their shadows)", camp: "bool", rail: "bool", hangars: "bool", people: "bool", seed: "int" },
    note: "1980s cars and pickups, camper trailers, ridge and dome tents, lawn chairs, parked go-karts and bicycles (layout.camp.extra places items by hand), small faceless people at the strip's end, a centre guardrail, low gabled hangars; spatially hashed for speed" },
  { name: "sdfAirfield.airfieldTrees", tags: ["3d", "trees", "aspen", "sphereSet"], params: { frame: "{x, z, yaw}", n: "int", seed: "int" }, note: "aspen clumps beside the field" },
];
