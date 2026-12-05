// Parametric 3D props for a festive dinner table, for the SDF renderer (kit/sdf.js): a roast bird (turkey or chicken), a
// serving platter, a lit candle in a brass stick, a glass measuring tube with a glowing fill, bowls (sauce, mash, peas), a pie,
// a dinner table with a cloth and a wooden chair. 2026-11-13 (Why Arcade "turkey-sleepy"); general for any meal, kitchen or
// lab-bench scene.
//
// Units: a dinner table top sits at y = 0 of the table object (its legs go down to y = -1); a roast turkey is about 0.9 units
// long (toy scale beside sdfMarket.folk, which is about 2 units tall); a candle about 0.5 tall. Every asset is a pure function of
// its arguments (no clocks, no randomness: integer hashes only) and returns an sdfObject for render3d(). Colours are 0-1 RGB.

import { sdfObject, sdSphere, sdCapsule, sdRoundCone, sdEllipsoid, sdBox, sdRoundBox, sdTorus, sdCylinder, smin, smax, setPart, clamp01, mix, smoothstep, noise3, fbm3, hash3, render3d } from "./sdf.js";

const { sqrt, abs, min, max, sin, cos, atan2, floor, PI } = Math;
const yawIn = (x, z, c, s) => [x * c - z * s, x * s + z * c];

// ---------- the roast bird ----------

const BIRDS = {
  turkey: { len: 0.46, wid: 0.34, hgt: 0.26, skin: [0.86, 0.5, 0.2], dark: [0.56, 0.26, 0.1], light: [1.0, 0.76, 0.38], leg: 0.16, frills: true },
  chicken: { len: 0.34, wid: 0.27, hgt: 0.22, skin: [0.96, 0.66, 0.32], dark: [0.72, 0.4, 0.16], light: [1.0, 0.86, 0.52], leg: 0.12, frills: false },
};

/**
 * roastBird({ pos, yaw, scale, kind: "turkey" | "chicken", carved 0-1, sheen 0-1, steam, t }): a roast bird breast-up on its
 * back, legs (drumsticks) towards local +x, sitting on y = 0. carved cuts a slice gap into the near breast (shows pale meat).
 * Part ids: 1 skin, 2 meat, 3 paper frills, 4 bone ends.
 */
export function roastBird({ pos = [0, 0, 0], yaw = 0, scale = 1, kind = "turkey", carved = 0, sheen = 0.6, look = {} } = {}) {
  const B = { ...BIRDS[kind] || BIRDS.turkey, ...look };
  const cy = cos(yaw), sy = sin(yaw);
  const L = B.len, W = B.wid, H = B.hgt;
  const legA = (sd) => [L * 0.45, H * 0.55, sd * W * 0.62], legB = (sd) => [L * 1.02, H * 0.95, sd * W * 0.42];
  const map = (X, Y, Z) => {
    const [x, z] = yawIn(X, Z, cy, sy);
    const y = Y;
    // the body: a plump ellipsoid with a breastbone ridge and a flat base
    let d = sdEllipsoid(x, y - H * 0.75, z, L, H, W);
    d = smin(d, sdEllipsoid(x + L * 0.15, y - H * 1.05, z, L * 0.72, H * 0.72, W * 0.55), 0.08);
    d = smax(d, -(y - 0.02), 0.05);
    let pid = 1;
    // wings tucked at the sides
    const dw = min(sdEllipsoid(x + L * 0.35, y - H * 0.7, z - W * 0.86, L * 0.4, H * 0.42, W * 0.22), sdEllipsoid(x + L * 0.35, y - H * 0.7, z + W * 0.86, L * 0.4, H * 0.42, W * 0.22));
    d = smin(d, dw, 0.05);
    // drumsticks: thick round cones angled up and out at the front, bone tips with paper frills (turkey)
    for (const sd of [-1, 1]) {
      const a = legA(sd), b = legB(sd);
      const dl = sdRoundCone(x, y, z, a[0], a[1], a[2], b[0], b[1], b[2], B.leg, B.leg * 0.42);
      d = smin(d, dl, 0.05);
      const tip = [b[0] + L * 0.16, b[1] + H * 0.18, b[2] * 0.95];
      const db = sdCapsule(x, y, z, b[0], b[1], b[2], tip[0], tip[1], tip[2], B.leg * 0.22);
      if (db < d) { pid = 4; d = db; }
      if (B.frills) {
        const fc = [tip[0] + L * 0.04, tip[1] + H * 0.05, tip[2]];
        let df = sdEllipsoid(x - fc[0], y - fc[1], z - fc[2], B.leg * 0.42, B.leg * 0.5, B.leg * 0.5);
        df += 0.012 * sin(atan2(y - fc[1], z - fc[2]) * 10);
        if (df < d) { pid = 3; d = df; }
      }
    }
    if (carved > 0) {
      // a slice gap across the near breast, wedge from the top towards +z
      const cx = -L * 0.1, gap = 0.03 + 0.05 * carved;
      const dc = max(abs(x - cx) - gap, -(z - W * (0.9 - 0.9 * carved)));
      if (-dc > d - 0.001 && dc < 0.02) pid = 2;
      d = smax(d, -dc, 0.01);
    }
    setPart(pid);
    return d;
  };
  const material = (h) => {
    const [x, z] = yawIn(h.lx, h.lz, cy, sy);
    const y = h.ly;
    h.wrap = 0.35; h.rim = 1.1;
    if (h.part === 3) { const k = 0.92 + 0.08 * sin(atan2(y, z) * 20); h.r = 1.0 * k; h.g = 0.98 * k; h.b = 0.92 * k; h.spec = 0.05; return; }
    if (h.part === 4) { h.r = 0.96; h.g = 0.9; h.b = 0.76; h.spec = 0.2; return; }
    if (h.part === 2) { const n = noise3(h.lx * 50, h.ly * 50, h.lz * 50, 4); h.r = 0.98; h.g = n > 0.6 ? 0.86 : 0.9; h.b = n > 0.6 ? 0.72 : 0.78; h.spec = 0.1; return; }
    // skin: golden with darker roast patches on the top, crisp freckles, glossy highlights
    const top = smoothstep(H * 0.6, H * 1.6, y);
    const n = fbm3(h.lx * 9, h.ly * 9, h.lz * 9, 7, 3), f = noise3(h.lx * 60, h.ly * 60, h.lz * 60, 2);
    let c = [mix(B.skin[0], B.dark[0], top * 0.55 + (n - 0.5) * 0.6), mix(B.skin[1], B.dark[1], top * 0.55 + (n - 0.5) * 0.6), mix(B.skin[2], B.dark[2], top * 0.55 + (n - 0.5) * 0.6)];
    if (n > 0.66) c = [mix(c[0], B.light[0], 0.5), mix(c[1], B.light[1], 0.5), mix(c[2], B.light[2], 0.5)];
    if (f > 0.82) c = [c[0] * 0.72, c[1] * 0.64, c[2] * 0.58];
    h.r = c[0]; h.g = c[1]; h.b = c[2];
    h.spec = sheen; h.shin = 30;
  };
  return sdfObject({ map, bound: [L * 0.35, H * 0.8, 0, L * 1.55], origin: pos, scale, material, id: "bird-" + kind });
}

// ---------- platter, bowls, pie ----------

/** platter({ pos, rx, rz, rim, color, garnish }): an oval serving platter on y = 0 with a raised rim and optional herb garnish. */
export function platter({ pos = [0, 0, 0], yaw = 0, scale = 1, rx = 0.75, rz = 0.52, color = [0.97, 0.95, 0.9], rimColor = [0.8, 0.62, 0.3], garnish = 10, seed = 3 } = {}) {
  const cy = cos(yaw), sy = sin(yaw);
  const herbs = [];
  for (let i = 0; i < garnish; i++) { const a = (i / garnish) * PI * 2 + hash3(i, seed, 1, 2) * 0.4; herbs.push([cos(a) * rx * 0.82, 0.04, sin(a) * rz * 0.8, 0.045 + 0.02 * hash3(i, seed, 3, 4), hash3(i, seed, 5, 6) > 0.6 ? 1 : 0]); }
  const map = (X, Y, Z) => {
    const [x, z] = yawIn(X, Z, cy, sy);
    const q = sqrt((x / rx) ** 2 + (z / rz) ** 2);
    const R = (rx + rz) / 2;
    let d = max((q - 1) * R, abs(Y - 0.015) - 0.015);
    const rim = sqrt(((q - 0.93) * R) ** 2 + (Y - 0.035) ** 2) - 0.03;
    let pid = 1;
    if (rim < d) pid = 2;
    d = min(d, rim);
    for (let i = 0; i < herbs.length; i++) { const hb = herbs[i]; const dh = sdSphere(x - hb[0], Y - hb[1], z - hb[2], hb[3]); if (dh < d) { d = dh; pid = 10 + i; } }
    setPart(pid);
    return d;
  };
  const material = (h) => {
    h.spec = 0.5; h.shin = 40; h.wrap = 0.3;
    if (h.part === 2) { h.r = rimColor[0]; h.g = rimColor[1]; h.b = rimColor[2]; h.spec = 0.8; return; }
    if (h.part >= 10) { const o = herbs[h.part - 10][4]; if (o) { h.r = 1.0; h.g = 0.55; h.b = 0.2; } else { h.r = 0.36; h.g = 0.58; h.b = 0.26; } h.spec = 0.1; return; }
    h.r = color[0]; h.g = color[1]; h.b = color[2];
  };
  return sdfObject({ map, bound: [0, 0.03, 0, max(rx, rz) + 0.1], origin: pos, scale, material, id: "platter" });
}

/** bowl({ pos, r, depth, color, fill: [r,g,b] | null, lumpy 0-1, glaze }): a round bowl on y = 0 holding a food surface. */
export function bowl({ pos = [0, 0, 0], scale = 1, r = 0.2, h = 0.13, color = [0.95, 0.93, 0.88], band = [0.75, 0.2, 0.25], fill = [0.75, 0.1, 0.18], lumpy = 0.3, glossy = 0.6, seed = 5 } = {}) {
  const map = (x, y, z) => {
    const rho = sqrt(x * x + z * z);
    let d = sdEllipsoid(x, y - h, z, r, h, r);
    d = smax(d, y - h * 1.05, 0.01);
    d = max(d, -(y - 0.0));
    const inner = sdEllipsoid(x, y - h * 1.08, z, r * 0.88, h * 0.95, r * 0.88);
    let pid = 1;
    d = smax(d, -inner, 0.01);
    if (fill) {
      const top = h * 0.88 + lumpy * 0.03 * (noise3(x * 25, 0, z * 25, seed) - 0.5) + lumpy * 0.04 * smoothstep(r * 0.8, 0, rho);
      const df = max(rho - r * 0.86, y - top);
      if (df < d) { pid = 2; d = df; }
    }
    setPart(pid);
    return d;
  };
  const material = (h2) => {
    h2.wrap = 0.3;
    if (h2.part === 2) { h2.r = fill[0]; h2.g = fill[1]; h2.b = fill[2]; h2.spec = glossy; h2.shin = 50; const n = noise3(h2.lx * 40, h2.ly * 40, h2.lz * 40, seed); if (n > 0.75) { h2.r *= 1.2; h2.g *= 1.2; h2.b *= 1.2; } return; }
    const yy = h2.ly / h;
    if (abs(yy - 0.75) < 0.07) { h2.r = band[0]; h2.g = band[1]; h2.b = band[2]; } else { h2.r = color[0]; h2.g = color[1]; h2.b = color[2]; }
    h2.spec = 0.5; h2.shin = 40;
  };
  return sdfObject({ map, bound: [0, h, 0, r + h], origin: pos, scale, material, id: "bowl" });
}

/** pie({ pos, r, filling, crust, lattice }): a lattice-top pie in a dish on y = 0. */
export function pie({ pos = [0, 0, 0], scale = 1, r = 0.28, filling = [0.85, 0.42, 0.14], crust = [0.95, 0.72, 0.4], lattice = 6 } = {}) {
  const map = (x, y, z) => {
    const rho = sqrt(x * x + z * z);
    let d = sdCylinder(x, y - 0.045, z, r, 0.045) - 0.01;
    const lip = sdTorus(x, y - 0.09, z, r * 0.95, 0.03);
    let pid = 1;
    d = smin(d, lip, 0.02);
    setPart(pid);
    return d;
  };
  const material = (h) => {
    const rho = sqrt(h.lx * h.lx + h.lz * h.lz);
    h.spec = 0.25; h.shin = 20; h.wrap = 0.35;
    if (h.ly > 0.08 && rho < r * 0.9) {
      const u = (h.lx / r) * lattice * 0.5, v = (h.lz / r) * lattice * 0.5;
      const fu = u - floor(u), fv = v - floor(v);
      const onU = fu > 0.62, onV = fv > 0.62;
      if (onU || onV) { h.r = crust[0] * (onU && onV ? 1.05 : 0.95); h.g = crust[1]; h.b = crust[2]; return; }
      h.r = filling[0]; h.g = filling[1]; h.b = filling[2]; h.spec = 0.5; return;
    }
    const k = 0.9 + 0.15 * noise3(h.lx * 30, h.ly * 30, h.lz * 30, 2);
    h.r = crust[0] * k; h.g = crust[1] * k * 0.95; h.b = crust[2] * k * 0.9;
  };
  return sdfObject({ map, bound: [0, 0.06, 0, r + 0.1], origin: pos, scale, material, id: "pie" });
}

// ---------- candle ----------

/**
 * candle({ pos, h, r, wax, t, flicker 0-1, lit, brass }): a tall taper in a brass candlestick on y = 0, its flame an unlit
 * (emissive) teardrop that sways with t. Returns an sdfObject; the flame tip in world space is candleFlame(opts).
 */
export function candle({ pos = [0, 0, 0], scale = 1, h = 0.42, r = 0.035, wax = [0.98, 0.94, 0.84], t = 0, seed = 1, lit = 1, flare = 0, brass = [0.9, 0.66, 0.28] } = {}) {
  const sway = 0.012 * sin(t * 7.3 + seed * 1.7) + 0.008 * sin(t * 13.1 + seed);
  const fh = (0.07 + 0.012 * sin(t * 11 + seed * 3)) * (1 + 0.8 * flare) * lit;
  const base = 0.1;
  const map = (x, y, z) => {
    // stick: a foot disc, a knop and a cup
    let d = sdCylinder(x, y - 0.012, z, 0.09, 0.012) - 0.006;
    d = smin(d, sdCylinder(x, y - 0.05, z, 0.022, 0.05), 0.02);
    d = smin(d, sdSphere(x, y - 0.06, z, 0.035), 0.02);
    d = smin(d, sdCylinder(x, y - base, z, 0.05, 0.012), 0.015);
    let pid = 1;
    const dw = sdCylinder(x, y - (base + h / 2), z, r, h / 2) - 0.004;
    if (dw < d) pid = 2;
    d = min(d, dw);
    if (lit > 0) {
      const fy = y - (base + h + 0.01);
      const fx = x - sway * clamp01(fy / fh) * 2;
      const df = sdRoundCone(fx, fy, z, 0, 0.0, 0, 0, fh, 0, 0.022 * (1 + 0.3 * flare), 0.003);
      if (df < d) pid = 3;
      d = min(d, df);
    }
    setPart(pid);
    return d;
  };
  const material = (hh) => {
    if (hh.part === 3) {
      const fy = clamp01((hh.ly - (base + h + 0.01)) / max(fh, 1e-3));
      hh.unlit = 1; hh.outlineMul = 0;
      if (fy < 0.25) { hh.r = 1.0; hh.g = 0.98; hh.b = 0.85; } else if (fy < 0.6) { hh.r = 1.0; hh.g = 0.86; hh.b = 0.42; } else { hh.r = 1.0; hh.g = 0.6; hh.b = 0.18; }
      return;
    }
    if (hh.part === 2) {
      hh.r = wax[0]; hh.g = wax[1]; hh.b = wax[2]; hh.wrap = 0.6; hh.spec = 0.15;
      // warm glow near the top of the wax from the flame
      const near = smoothstep(base + h - 0.08, base + h, hh.ly) * lit;
      hh.er = 0.25 * near; hh.eg = 0.14 * near; hh.eb = 0.03 * near;
      return;
    }
    hh.r = brass[0]; hh.g = brass[1]; hh.b = brass[2]; hh.spec = 0.9; hh.shin = 50;
  };
  return sdfObject({ map, bound: [0, (base + h + fh) / 2, 0, (base + h + fh) / 2 + 0.12], origin: pos, scale, material, id: "candle", castShadow: false });
}
/** World position of a candle's flame centre (for glows and light direction). */
export function candleFlame({ pos = [0, 0, 0], scale = 1, h = 0.42 } = {}) { return [pos[0], pos[1] + (0.1 + h + 0.045) * scale, pos[2]]; }

// ---------- measuring tube ----------

/**
 * measureTube({ pos, h, r, fill 0-1, color, glow 0-1, ticks, mark (0-1 level of a line) }): a tall glass measuring cylinder on a
 * foot, filled to `fill` with glowing grains. The glass above the fill is drawn as pale tinted glass with a bright edge (the
 * renderer has no transparency), so the fill reads as the contents. Part ids: 1 foot, 2 glass, 3 fill, 4 tick, 5 mark line.
 */
export function measureTube({ pos = [0, 0, 0], scale = 1, h = 0.9, r = 0.11, fill = 0.5, color = [1, 0.7, 0.25], glow = 0.4, ticks = 10, mark = null, glass = [0.86, 0.9, 0.92], seed = 2 } = {}) {
  const foot = 0.04;
  const level = foot + 0.01 + (h - 0.03) * clamp01(fill);
  const map = (x, y, z) => {
    let d = sdCylinder(x, y - foot / 2, z, r * 1.7, foot / 2) - 0.006;
    let pid = 1;
    const dg = sdCylinder(x, y - (foot + h / 2), z, r, h / 2);
    if (dg < d) pid = 2;
    d = min(d, dg);
    const rim = sdTorus(x, y - (foot + h), z, r, 0.012);
    if (rim < d) { pid = 2; d = rim; }
    setPart(pid);
    return d;
  };
  const material = (hh) => {
    const y = hh.ly;
    if (hh.part === 1) { hh.r = 0.3; hh.g = 0.2; hh.b = 0.16; hh.spec = 0.6; hh.shin = 40; return; }
    const a = atan2(hh.lz, hh.lx);
    if (y < level && y > foot) {
      // the contents: grains, a bright top surface, a glow
      const n = noise3(hh.lx * 120, hh.ly * 120, hh.lz * 120, seed);
      const k = n > 0.7 ? 1.18 : n < 0.3 ? 0.82 : 1;
      hh.r = color[0] * k; hh.g = color[1] * k; hh.b = color[2] * k; hh.spec = 0.3; hh.wrap = 0.6;
      hh.er = color[0] * glow * 0.45; hh.eg = color[1] * glow * 0.45; hh.eb = color[2] * glow * 0.45;
      if (level - y < 0.018) { hh.r = mix(hh.r, 1, 0.5); hh.g = mix(hh.g, 1, 0.5); hh.b = mix(hh.b, 0.9, 0.5); }
    } else {
      hh.r = glass[0]; hh.g = glass[1]; hh.b = glass[2]; hh.spec = 1.0; hh.shin = 60; hh.rim = 1.6; hh.wrap = 0.7;
      hh.er = 0.06; hh.eg = 0.07; hh.eb = 0.08;
      // a vertical highlight streak on the glass
      if (abs(sin(a * 0.5 + 0.9)) > 0.97) { hh.r = 1; hh.g = 1; hh.b = 1; }
    }
    // graduation ticks on the front
    const tv = (y - foot) / h * ticks;
    if (abs(tv - Math.round(tv)) < 0.045 && cos(a - PI / 2) > 0.86 && y > foot + 0.02) { hh.r *= 0.45; hh.g *= 0.4; hh.b *= 0.4; }
    if (mark != null && abs(y - (foot + 0.01 + (h - 0.03) * mark)) < 0.008) { hh.r = 1; hh.g = 0.98; hh.b = 0.92; hh.unlit = 1; }
  };
  return sdfObject({ map, bound: [0, (foot + h) / 2, 0, (foot + h) / 2 + r * 2], origin: pos, scale, material, id: "tube" });
}
/** World height of a measureTube's fill level (for labels and sparkles). */
export function tubeLevel({ pos = [0, 0, 0], scale = 1, h = 0.9, fill = 0.5 } = {}) { return pos[1] + (0.05 + (h - 0.03) * clamp01(fill)) * scale; }

// ---------- table and chair ----------

/**
 * dinnerTable({ pos, w, d, cloth, runner, legs }): a table whose top is at local y = 0 (legs down to y = -1), with a cloth that
 * drapes over the edges (a scalloped hem) and an optional runner down the middle. Part ids: 1 cloth, 2 runner, 3 wood.
 */
export function dinnerTable({ pos = [0, 0, 0], scale = 1, w = 3, d = 1.4, cloth = [0.96, 0.93, 0.86], runner = [0.62, 0.08, 0.16], drop = 0.28, seed = 4 } = {}) {
  const map = (x, y, z) => {
    let dd = sdBox(x, y + 0.03, z, w / 2, 0.03, d / 2);
    // the draped cloth: a thin skirt hanging off each edge with a wavy hem
    const hem = -drop + 0.03 * sin(x * 18) * sin(z * 18 + 1);
    const sk = max(sdBox(x, y + drop / 2, z, w / 2 + 0.015, drop / 2, d / 2 + 0.015), -sdBox(x, y + drop / 2, z, w / 2 - 0.01, drop, d / 2 - 0.01));
    dd = min(dd, max(sk, hem - y));
    let pid = 1;
    // legs below the hem
    const lx = abs(x) - (w / 2 - 0.12), lz = abs(z) - (d / 2 - 0.12);
    const dl = sdCylinder(lx, y + 0.65, lz, 0.05, 0.35);
    if (dl < dd) pid = 3;
    dd = min(dd, dl);
    if (runner && y > -0.002 && abs(z) < d * 0.17) pid = pid === 1 ? 2 : pid;
    setPart(pid);
    return dd;
  };
  const material = (h) => {
    h.wrap = 0.35; h.spec = 0.05;
    if (h.part === 3) { h.r = 0.42; h.g = 0.24; h.b = 0.14; h.spec = 0.3; return; }
    if (h.part === 2 && h.ly > -0.01 && abs(h.lz) < d * 0.17) {
      const st = abs(abs(h.lz) - d * 0.14) < 0.012;
      const k = 0.92 + 0.08 * sin(h.lx * 60) * sin(h.lz * 60);
      h.r = st ? 0.95 : runner[0] * k; h.g = st ? 0.78 : runner[1] * k; h.b = st ? 0.4 : runner[2] * k; h.spec = 0.15;
      return;
    }
    // linen: a faint weave and soft folds
    const k = 0.95 + 0.05 * sin(h.lx * 140) * sin(h.lz * 140) + 0.04 * sin(h.lx * 9 + h.ly * 14);
    h.r = cloth[0] * k; h.g = cloth[1] * k; h.b = cloth[2] * k;
  };
  return sdfObject({ map, bound: [0, -0.5, 0, sqrt((w / 2) ** 2 + (d / 2) ** 2 + 0.6)], origin: pos, scale, material, id: "table" });
}

/** chair({ pos, yaw, scale, wood, seatH }): a high-backed wooden dining chair seen mostly from behind a seated person. Seat at y = seatH. */
export function chair({ pos = [0, 0, 0], yaw = 0, scale = 1, wood = [0.48, 0.26, 0.14], seatH = 0.5, backH = 1.2 } = {}) {
  const cy = cos(yaw), sy = sin(yaw);
  const map = (X, Y, Z) => {
    const [x, z] = yawIn(X, Z, cy, sy);
    let d = sdRoundBox(x, Y - seatH, z, 0.3, 0.035, 0.28, 0.02);
    // back posts and a carved top rail
    d = min(d, sdCapsule(x, Y, z, 0.26, 0, -0.26, 0.26, seatH + backH, -0.27, 0.035));
    d = min(d, sdCapsule(x, Y, z, -0.26, 0, -0.26, -0.26, seatH + backH, -0.27, 0.035));
    d = min(d, sdRoundBox(x, Y - (seatH + backH - 0.08), z + 0.27, 0.3, 0.09 + 0.02 * cos(x * 6), 0.03, 0.02));
    d = min(d, sdRoundBox(x, Y - (seatH + backH * 0.55), z + 0.27, 0.24, 0.03, 0.02, 0.01));
    d = min(d, sdCapsule(x, Y, z, 0.26, 0, 0.24, 0.26, seatH, 0.24, 0.03), sdCapsule(x, Y, z, -0.26, 0, 0.24, -0.26, seatH, 0.24, 0.03));
    setPart(1);
    return d;
  };
  const material = (h) => {
    const g = 0.9 + 0.12 * sin((h.lx + h.ly * 0.2) * 70 + noise3(h.lx * 6, h.ly * 6, h.lz * 6, 2) * 4);
    h.r = wood[0] * g; h.g = wood[1] * g; h.b = wood[2] * g; h.spec = 0.35; h.shin = 30;
  };
  return sdfObject({ map, bound: [0, (seatH + backH) / 2, 0, (seatH + backH) / 2 + 0.4], origin: pos, scale, material, id: "chair" });
}

// ---------- gallery demos ----------
function demo(objects, camera, sky = [0.36, 0.08, 0.12]) {
  return (g) => render3d(g.fb, { camera, light: { dir: [0.4, 0.7, 0.6], color: [1.25, 1.0, 0.72], ambSky: [0.42, 0.3, 0.32], ambGround: [0.3, 0.16, 0.14], rimDir: [-0.6, 0.4, -0.7], rimColor: [1, 0.78, 0.5] }, sky: () => sky, objects, outline: { mul: 0.38, tint: [0.18, 0.05, 0.05] } });
}

export const meta = [
  { name: "sdfFeast.roastBird", tags: ["3d", "sdf", "food", "turkey", "chicken", "holiday"], params: { kind: "turkey|chicken", carved: "0-1", sheen: "0-1" },
    demo: { w: 120, h: 80, draw: (g) => demo([roastBird({ pos: [-0.35, 0, 0], kind: "turkey", yaw: 0.5 }), roastBird({ pos: [0.75, 0, 0.1], kind: "chicken", yaw: 0.5, carved: 0.5 })], { pos: [0.3, 1.2, 2.4], target: [0.2, 0.2, 0], fov: 36 })(g) } },
  { name: "sdfFeast.platter", tags: ["3d", "sdf", "tableware"], params: { rx: "u", rz: "u", garnish: "n" },
    demo: { w: 90, h: 60, draw: (g) => demo([platter({}), roastBird({ pos: [-0.1, 0.03, 0], kind: "chicken" })], { pos: [0, 1.1, 1.6], target: [0, 0.1, 0], fov: 40 })(g) } },
  { name: "sdfFeast.bowl", tags: ["3d", "sdf", "tableware", "food"], params: { r: "u", fill: "rgb|null", lumpy: "0-1" },
    demo: { w: 90, h: 60, draw: (g) => demo([bowl({ pos: [-0.25, 0, 0] }), bowl({ pos: [0.25, 0, 0], fill: [0.98, 0.94, 0.8], band: [0.3, 0.4, 0.6], glossy: 0.1, lumpy: 1 })], { pos: [0, 0.7, 1.1], target: [0, 0.08, 0], fov: 40 })(g) } },
  { name: "sdfFeast.pie", tags: ["3d", "sdf", "food", "dessert"], params: { r: "u", lattice: "n" },
    demo: { w: 90, h: 60, draw: (g) => demo([pie({})], { pos: [0, 0.7, 0.8], target: [0, 0.05, 0], fov: 40 })(g) } },
  { name: "sdfFeast.candle", tags: ["3d", "sdf", "light", "candle", "holiday"], params: { h: "u", t: "s", lit: "0-1", flare: "0-1" },
    demo: { w: 60, h: 90, draw: (g, t) => demo([candle({ t }), candle({ pos: [0.2, 0, -0.1], h: 0.3, t, seed: 3 })], { pos: [0.1, 0.45, 1.1], target: [0.1, 0.3, 0], fov: 40 }, [0.2, 0.06, 0.08])(g) } },
  { name: "sdfFeast.measureTube", tags: ["3d", "sdf", "lab", "chart", "meter"], params: { h: "u", fill: "0-1", color: "rgb", glow: "0-1", mark: "0-1" },
    demo: { w: 70, h: 100, draw: (g, t) => demo([measureTube({ pos: [-0.17, 0, 0], fill: 0.3 + 0.3 * sin(t) ** 2 }), measureTube({ pos: [0.17, 0, 0], fill: 0.7, color: [1, 0.85, 0.4], mark: 0.6 })], { pos: [0, 0.7, 1.6], target: [0, 0.45, 0], fov: 40 })(g) } },
  { name: "sdfFeast.dinnerTable", tags: ["3d", "sdf", "furniture", "table"], params: { w: "u", d: "u", cloth: "rgb", runner: "rgb|null" },
    demo: { w: 120, h: 80, draw: (g) => demo([dinnerTable({ w: 2, d: 1 }), chair({ pos: [0, -1, -0.8] })], { pos: [1.6, 1.0, 2.4], target: [0, -0.3, 0], fov: 40 })(g) } },
];
