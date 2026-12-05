// A sunny flower garden for the SDF renderer (kit/sdf.js), 2026-11-13 (Why Arcade "hummingbird-pee"): a garden sky by view
// direction (blue sky, soft clouds, a far hedge with blossoms, dusk and night with stars), a lawn ground, hanging fuchsia
// flowers on an arching sprig with leaves, a bottle-and-saucer nectar feeder with a fill level, a perch twig, a two-litre drink
// bottle (standing or lying), a pile of them by domain repetition, and a little round garden table.
// General: any garden, balcony or park scene; colours are parameters. Pure functions of their arguments: no clocks, no
// randomness (integer hashes only); `t` drives sway and the light.
import { sdfObject, sdSphere, sdCapsule, sdRoundCone, sdEllipsoid, sdCylinder, sdBox, sdTorus, smin, smax, setPart, clamp01, mix, mixCol, smoothstep, hash3, noise3, fbm3, ramp3, render3d } from "./sdf.js";

const { abs, floor, sin, cos, atan2, asin, max, min, sqrt, PI, round } = Math;
const BAYER4 = [0, 32, 8, 40, 2, 34, 10, 42, 48, 16, 56, 24, 50, 18, 58, 26];

export const GARDEN_LOOKS = {
  // a bright summer garden: clear blue, white clouds, deep green hedge with magenta blossoms
  summer: { skyLo: [0.98, 0.93, 0.82], skyMid: [0.62, 0.82, 0.96], skyHi: [0.32, 0.6, 0.92], cloud: [1.0, 0.99, 0.96], cloudShade: [0.8, 0.84, 0.92],
    hedge: [0.12, 0.34, 0.2], hedgeLight: [0.3, 0.56, 0.28], hedgeDark: [0.05, 0.16, 0.1], bloom: [0.96, 0.18, 0.56], bloom2: [1.0, 0.5, 0.76],
    duskLo: [1.0, 0.72, 0.36], duskHi: [0.22, 0.42, 0.62], nightLo: [0.08, 0.2, 0.26], nightHi: [0.02, 0.08, 0.12], star: [1.0, 0.97, 0.88] },
};

/** The garden around everything, by view direction. opts: look, sunAz (azimuth of the sun), dusk 0-1, night 0-1, bokeh 0-1. */
export function gardenSky(t = 0, { look = GARDEN_LOOKS.summer, sunAz = -0.7, dusk = 0, night = 0, hedgeTop = 0.1, seed = 5, drift = 0.01, blossoms = 0.5, blossomScale = 1 } = {}) {
  const L = look;
  const dayRamp = ramp3([[0, L.skyLo], [0.18, L.skyMid], [1, L.skyHi]]);
  const duskRamp = ramp3([[0, L.duskLo], [0.25, mixCol(L.duskLo, L.duskHi, 0.55)], [1, L.duskHi]]);
  const nightRamp = ramp3([[0, L.nightLo], [1, L.nightHi]]);
  return function (dx, dy, dz, X, Y) {
    const a = atan2(dx, -dz), e = asin(max(-1, min(1, dy)));
    const bt = BAYER4[((Y & 3) << 2) | (X & 3)] / 64;
    const u = clamp01((e + 0.05) / 1.1);
    let c = dayRamp(u);
    if (dusk > 0) c = mixCol(c, duskRamp(u), dusk);
    if (night > 0) c = mixCol(c, nightRamp(u), night);
    // the sun's glow (day) low and warm (dusk)
    const sa = a - sunAz, se = e - 0.5 + 0.35 * dusk;
    const sd = sqrt(sa * sa * 0.6 + se * se);
    c = mixCol(c, [1, 0.98, 0.86], clamp01(0.55 - sd) * 0.6 * (1 - night));
    // clouds: soft banded puffs drifting
    if (e > 0.12 && night < 0.95) {
      const cx = a * 3 + t * drift, cy = e * 7;
      const n = fbm3(cx * 1.4, cy * 1.6, 1, seed, 3);
      const k = smoothstep(0.55, 0.62, n + (e - 0.5) * 0.08);
      if (k > 0) {
        const shade = smoothstep(0.62, 0.72, n) ;
        let cc = mixCol(L.cloudShade, L.cloud, shade);
        if (dusk > 0) cc = mixCol(cc, [1, 0.7, 0.55], dusk * 0.7);
        if (night > 0) cc = mixCol(cc, [0.12, 0.16, 0.26], night);
        c = mixCol(c, cc, (k > 0.5 + (bt - 0.5) * 0.4 ? 1 : 0) * 0.92);
      }
    }
    // stars at night
    if (night > 0.3 && e > 0.15) {
      const sx = floor(a * 140), sy = floor(e * 140);
      const h = hash3(sx, sy, seed, 9);
      if (h > 0.985) c = mixCol(c, L.star, (night - 0.3) / 0.7 * (0.5 + 0.5 * hash3(sx, sy, seed, 4)));
    }
    // the far hedge: a soft wavy band of foliage with blossoms (out of focus)
    const top = hedgeTop + 0.05 * sin(a * 3 + 1.3) + 0.03 * sin(a * 7.3) + 0.02 * noise3(a * 9, 0, 0, seed);
    if (e < top) {
      const n = noise3(a * 26, e * 26, 0, seed + 1);
      let hc = mixCol(L.hedgeDark, L.hedge, smoothstep(0.25, 0.75, n));
      hc = mixCol(hc, L.hedgeLight, smoothstep(0.7, 0.9, n) * 0.7);
      // blossoms: soft round clusters of magenta and pink in two sizes (out of focus), overlapping
      for (let layer = 0; layer < 2; layer++) {
        const sc2 = (layer ? 46 : 22) * blossomScale;
        const bx = a * sc2 + layer * 17.3, by = e * sc2 + layer * 5.1;
        const ix = floor(bx), iy = floor(by);
        for (let oy = -1; oy <= 1; oy++) for (let ox = -1; ox <= 1; ox++) {
          const jx = ix + ox, jy = iy + oy;
          const hb = hash3(jx, jy, seed + layer * 31, 3);
          if (hb < 1 - blossoms * (layer ? 0.6 : 1)) continue;
          const cx = jx + 0.5 + (hash3(jx, jy, seed, 5) - 0.5) * 0.6, cy = jy + 0.5 + (hash3(jx, jy, seed, 6) - 0.5) * 0.6;
          const rr = (layer ? 0.3 : 0.38) + 0.32 * hash3(jx, jy, seed, 7);
          const r2 = ((bx - cx) ** 2 + (by - cy) ** 2) / (rr * rr);
          if (r2 < 1) {
            const col = hb > 0.93 ? L.bloom2 : mixCol(L.bloom, L.bloom2, hash3(jx, jy, seed, 8) * 0.4);
            const k = r2 < 0.6 + (bt - 0.5) * 0.3 ? (layer ? 0.95 : 0.8) : 0.5;
            hc = mixCol(hc, col, k);
          }
        }
      }
      // depth: the hedge is a little hazed toward the sky colour
      hc = mixCol(hc, dayRamp(0.1), 0.18);
      if (dusk > 0) hc = mixCol(hc, [0.45, 0.25, 0.18], dusk * 0.5);
      if (night > 0) hc = mixCol(hc, [0.03, 0.05, 0.08], night * 0.85);
      c = hc;
    }
    return c;
  };
}

/** Lawn ground material (mown stripes, clover speckle). Set `night`/`dusk` through the scene light, not here. */
export function lawnGround(h) {
  const n = fbm3(h.x * 0.6, h.z * 0.6, 1, 3, 3);
  const blade = noise3(h.x * 9, h.z * 9, 2, 5);
  const stripe = (floor(h.x * 0.12 + 1000) & 1) ? 0.06 : 0;
  let c = [0.22 + stripe * 0.7, 0.46 + stripe, 0.17];
  c = mixCol(c, [0.2, 0.46, 0.18], smoothstep(0.4, 0.7, n) * 0.6);
  if (blade > 0.78) c = mixCol(c, [0.5, 0.78, 0.32], 0.6); else if (blade < 0.18) c = mixCol(c, [0.14, 0.34, 0.14], 0.6);
  h.r = c[0]; h.g = c[1]; h.b = c[2]; h.spec = 0; h.rim = 0; // no rim light on a floor (it washes out at grazing angles)
}

export const FUCHSIA_LOOKS = {
  // hot magenta-red sepals and tube, deep violet skirt, pale pink stamens
  classic: { sepal: [1.0, 0.16, 0.52], sepalTip: [0.62, 0.9, 0.42], tube: [0.98, 0.2, 0.5], skirt: [0.7, 0.1, 0.55], skirtLight: [0.95, 0.3, 0.7],
    stamen: [0.98, 0.62, 0.72], anther: [0.98, 0.9, 0.86], stem: [0.5, 0.16, 0.2], ovary: [0.32, 0.5, 0.18], leaf: [0.2, 0.52, 0.22], leafLight: [0.44, 0.74, 0.3], leafVein: [0.55, 0.2, 0.25], branch: [0.38, 0.22, 0.16] },
};

/** One hanging fuchsia flower in flower space (y up, hanging from the origin): returns [distance, part] for compositing. */
function fuchsiaFlower(x, y, z, open = 1, out = [0, 0]) {
  let d = 1e9, part = 0;
  const take = (dd, p) => { if (dd < d) { d = dd; part = p; } };
  take(sdCapsule(x, y, z, 0, 0, 0, 0, -0.1, 0, 0.018), 1);                       // pedicel stub
  take(sdEllipsoid(x, y + 0.14, z, 0.05, 0.065, 0.05), 2);                       // ovary
  take(sdRoundCone(x, y, z, 0, -0.18, 0, 0, -0.44, 0, 0.038, 0.06), 3);           // tube
  // four sepals flaring out and up from the tube's mouth
  const fl = 0.25 + 0.75 * open;
  for (let k = 0; k < 4; k++) {
    const a = k * PI / 2 + PI / 4, ca = cos(a), sa = sin(a);
    // local: along the sepal radially (r), across (t), thickness normal
    const r = x * ca + z * sa, tt = -x * sa + z * ca;
    const ex = 0.36 * fl, ey = -0.3 + 0.12 * fl;
    const ds = sdRoundCone(r, y, tt * 2.2, 0.02, -0.44, 0, ex, ey, 0, 0.05, 0.012) / 2.2;
    take(ds, 4);
  }
  // the skirt: a bell of petals below the sepals, scalloped hem
  const by = y + 0.62;
  const bell = sdEllipsoid(x, by, z, 0.15 * (0.8 + 0.2 * open), 0.19, 0.15 * (0.8 + 0.2 * open));
  const inner = sdEllipsoid(x, by + 0.03, z, 0.115, 0.17, 0.115);
  take(max(max(bell, -inner), y + 0.76 + 0.02 * sin(atan2(z, x) * 4)), 5);
  // stamens and the longer style hanging out of the skirt
  for (let k = 0; k < 6; k++) {
    const a = k * PI / 3 + 0.3, sx = cos(a) * 0.045, sz = sin(a) * 0.045;
    const ly = -0.98 - 0.05 * ((k * 7) % 3) / 2;
    take(sdCapsule(x, y, z, sx * 0.4, -0.55, sz * 0.4, sx, ly, sz, 0.007), 6);
    take(sdEllipsoid(x - sx, y - ly + 0.015, z - sz, 0.02, 0.012, 0.012), 7);
  }
  take(sdCapsule(x, y, z, 0, -0.55, 0, 0.01, -1.12, 0, 0.008), 6);
  take(sdSphere(x - 0.01, y + 1.13, z, 0.024), 7);
  out[0] = d; out[1] = part;
  return out;
}

/** A fuchsia sprig: an arching branch with leaves and hanging flowers.
 *  flowers: [{ at: 0-1 along the branch, drop (stem length), yaw, tilt (swing of the flower, rad), open 0-1 }]
 *  t and sway swing the flowers gently; `nudge` [flowerIndex, amount] pushes one flower (a bill in it). */
export function fuchsiaSprig({ pos = [0, 0, 0], yaw = 0, length = 3, arch = 0.6, droop = 0.8, r = 0.045, flowers = [{ at: 0.6, drop: 0.4 }, { at: 0.85, drop: 0.3 }, { at: 1, drop: 0.25 }], leaves = 10, t = 0, sway = 1, nudge = null, look = FUCHSIA_LOOKS.classic, seed = 1, id = "fuchsia", flowerScale = 1, glow = 1 } = {}) {
  const fs = flowerScale;
  const cy = cos(yaw), sy = sin(yaw);
  // branch centreline (sprig space: x along, y up): a quadratic arch from the origin
  const P = (u) => [length * u, arch * 4 * u * (1 - u) * length * 0.25 - droop * u * u, 0];
  const segs = 6, pts = []; for (let i = 0; i <= segs; i++) pts.push(P(i / segs));
  const FL = flowers.map((f, i) => {
    const b = P(f.at);
    const sw = sway * (0.08 * sin(t * 1.7 + i * 2.1 + seed) + (nudge && nudge[0] === i ? nudge[1] : 0));
    const tilt = (f.tilt || 0) + sw;
    const drop = f.drop ?? 0.35;
    // the flower hangs from the branch point by its stem, swung by tilt about the sprig's z and x axes
    const ct = cos(tilt), st = sin(tilt), fyaw = f.yaw || 0;
    const top = [b[0] + st * drop, b[1] - ct * drop, b[2]];
    return { b, top, ct, st, cyaw: cos(fyaw), syaw: sin(fyaw), open: f.open ?? 1, drop };
  });
  const LV = [];
  for (let i = 0; i < leaves; i++) {
    const u = 0.12 + 0.86 * (i / max(1, leaves - 1));
    const b = P(u), s = i % 2 ? 1 : -1;
    const a = (hash3(i, seed, 3, 1) - 0.5) * 0.8;
    LV.push({ b, s, a, len: 0.32 + 0.14 * hash3(i, seed, 3, 2), up: 0.15 + 0.2 * hash3(i, seed, 3, 4) });
  }
  const tmp = [0, 0];
  const map = (wx, wy, wz) => {
    // into sprig space
    const x = wx * cy - wz * sy, z = wx * sy + wz * cy, y = wy;
    let d = 1e9, part = 0;
    for (let i = 0; i < segs; i++) {
      const a = pts[i], b = pts[i + 1];
      const dd = sdRoundCone(x, y, z, a[0], a[1], a[2], b[0], b[1], b[2], r * (1 - i / segs * 0.6), r * (1 - (i + 1) / segs * 0.6));
      if (dd < d) { d = dd; part = 10; }
    }
    for (const L of LV) {
      const lx = x - L.b[0], ly = y - L.b[1], lz = z - L.b[2];
      if (lx * lx + ly * ly + lz * lz > 0.5) continue;
      // a leaf: an elongated flattened ellipsoid pointing out sideways and a little forward
      const ca = cos(L.a), sa = sin(L.a);
      const ax = lx * ca - lz * L.s * sa, az = lx * sa + lz * L.s * ca;
      const dd = sdEllipsoid(ax - 0.05, ly - L.up * az, az - L.len * 0.5, 0.08, 0.012, L.len * 0.5);
      if (dd < d) { d = dd; part = 11; }
    }
    for (const F of FL) {
      // stem
      const ds = sdCapsule(x, y, z, F.b[0], F.b[1], F.b[2], F.top[0], F.top[1], F.top[2], 0.014);
      if (ds < d) { d = ds; part = 1; }
      const fx = x - F.top[0], fy = y - F.top[1], fz = z - F.top[2];
      if (fx * fx + fy * fy + fz * fz > 1.6 * fs * fs) continue;
      // un-swing: rotate by -tilt about z, then the flower's own yaw
      const qx = fx * F.ct + fy * F.st, qy = -fx * F.st + fy * F.ct;
      const rx = qx * F.cyaw - fz * F.syaw, rz = qx * F.syaw + fz * F.cyaw;
      fuchsiaFlower(rx / fs, qy / fs, rz / fs, F.open, tmp);
      if (tmp[0] * fs < d) { d = tmp[0] * fs; part = tmp[1]; }
    }
    setPart(part);
    return d;
  };
  const material = (h) => {
    const L = look;
    let c;
    h.spec = 0; h.wrap = 0.25;
    switch (h.part) {
      case 1: c = L.stem; break;
      case 2: c = L.ovary; break;
      case 3: c = L.tube; h.spec = 0.25; break;
      case 4: { c = L.sepal; h.spec = 0.35; h.shin = 20; h.rim = 1.6; h.er = 0.12 * glow; h.eg = 0.02 * glow; h.eb = 0.06 * glow; break; }
      case 5: { const n = noise3(h.lx * 20, h.ly * 20, h.lz * 20, seed); c = mixCol(L.skirt, L.skirtLight, smoothstep(0.4, 0.8, n)); h.spec = 0.2; break; }
      case 6: c = L.stamen; break;
      case 7: c = L.anther; break;
      case 10: c = L.branch; break;
      case 11: { const n = noise3(h.lx * 30, h.ly * 30, h.lz * 30, 2); c = mixCol(L.leaf, L.leafLight, smoothstep(0.45, 0.8, n) * 0.6); h.spec = 0.15; break; }
      default: c = [0.5, 0.5, 0.5];
    }
    h.r = c[0]; h.g = c[1]; h.b = c[2];
  };
  const reach = length + 1.8 * fs;
  return sdfObject({ map, bound: [length * 0.5 * cy, -0.4, -length * 0.5 * sy, reach * 0.75], origin: pos, material, id });
}

/** World position of a sprig flower's mouth (the opening of its skirt), for a bill to reach. */
export function fuchsiaMouth(opts, i) {
  const { pos = [0, 0, 0], yaw = 0, length = 3, arch = 0.6, droop = 0.8, flowers, t = 0, sway = 1, nudge = null, seed = 1 } = opts;
  const P = (u) => [length * u, arch * 4 * u * (1 - u) * length * 0.25 - droop * u * u, 0];
  const f = flowers[i], b = P(f.at), drop = f.drop ?? 0.35;
  const sw = sway * (0.08 * sin(t * 1.7 + i * 2.1 + seed) + (nudge && nudge[0] === i ? nudge[1] : 0));
  const tilt = (f.tilt || 0) + sw;
  const top = [b[0] + sin(tilt) * drop, b[1] - cos(tilt) * drop, b[2]];
  // the skirt opening is 0.7 below the flower top along its hanging axis
  const fs = opts.flowerScale ?? 1;
  const m = [top[0] + sin(tilt) * 0.72 * fs, top[1] - cos(tilt) * 0.72 * fs, top[2]];
  const cy = cos(yaw), sy = sin(yaw);
  return [pos[0] + m[0] * cy + m[2] * sy, pos[1] + m[1], pos[2] - m[0] * sy + m[2] * cy];
}

/** A hanging bottle feeder: a clear upturned bottle with nectar to `level` (0-1), a red saucer base with yellow flower ports. */
export function feeder({ pos = [0, 0, 0], level = 0.8, ports = 4, t = 0, id = "feeder", wire = 3 } = {}) {
  const BH = 1.6, BR = 0.42, SY = -0.12;
  const map = (x, y, z) => {
    let d = 1e9, part = 0;
    const rr = sqrt(x * x + z * z);
    // bottle: a rounded cylinder from y 0.05 to BH, shoulder to a neck at the top (the bottle hangs upside down: neck down)
    const body = sdCylinder(x, y - (BH * 0.5 + 0.15), z, BR, BH * 0.45) - 0.05;
    if (body < d) { d = body; part = 1; }
    // red saucer base with a lid ring
    const sauc = max(sdEllipsoid(x, y - SY, z, 0.82, 0.2, 0.82), -(y - SY + 0.0) - 0.12);
    if (sauc < d) { d = sauc; part = 2; }
    const ring = sdTorus(x, y - 0.05, z, BR + 0.06, 0.05);
    if (ring < d) { d = ring; part = 2; }
    // yellow flower ports round the saucer rim
    for (let k = 0; k < ports; k++) {
      const a = k * 2 * PI / ports + 0.4, px = cos(a) * 0.62, pz = sin(a) * 0.62;
      const dp = sdCylinder(x - px, y - SY - 0.12, z - pz, 0.11, 0.03) - 0.02;
      if (dp < d) { d = dp; part = 3; }
    }
    // the hanger wire up from the bottle's top
    const dw = sdCapsule(x, y, z, 0, BH + 0.2, 0, 0, BH + 0.2 + wire, 0, 0.018);
    if (dw < d) { d = dw; part = 4; }
    setPart(part);
    void rr;
    return d;
  };
  const top = 0.15 + BH * 0.05, fillTop = top + (BH * 0.9) * clamp01(level);
  const material = (h) => {
    let c;
    h.spec = 0;
    if (h.part === 1) {
      // glass: clear with a tint; below the fill line the nectar (pale, clear) with a bright meniscus
      if (h.ly < fillTop) { c = [0.92, 0.86, 0.72]; h.spec = 0.9; h.shin = 60; h.er = 0.06; h.eg = 0.05; h.eb = 0.03; if (h.ly > fillTop - 0.04) c = [1, 0.98, 0.92]; }
      else { c = [0.72, 0.84, 0.9]; h.spec = 1; h.shin = 80; }
      h.wrap = 0.4;
    } else if (h.part === 2) { c = [0.88, 0.1, 0.12]; h.spec = 0.5; h.shin = 30; }
    else if (h.part === 3) { c = [1.0, 0.85, 0.15]; h.spec = 0.3; }
    else { c = [0.3, 0.3, 0.32]; h.spec = 0.4; }
    h.r = c[0]; h.g = c[1]; h.b = c[2];
  };
  return sdfObject({ map, bound: [0, BH * 0.5 + wire * 0.5, 0, BH + wire + 0.3], origin: pos, material, id });
}
/** World position of a feeder port (index k), for a bill. */
export function feederPort({ pos = [0, 0, 0], ports = 4 } = {}, k = 0) {
  const a = k * 2 * PI / ports + 0.4;
  return [pos[0] + cos(a) * 0.62, pos[1] - 0.12 + 0.15, pos[2] + sin(a) * 0.62];
}

/** A twig (perch): a thin bent branch from a to b with a fork and a leaf or two. */
export function twig({ a = [0, 0, 0], b = [2, 0.2, 0], r = 0.05, id = "twig", seed = 2 } = {}) {
  const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 0.08, (a[2] + b[2]) / 2];
  const f = [m[0] + 0.5, m[1] + 0.5, m[2] - 0.15];
  const map = (x, y, z) => {
    let d = sdRoundCone(x, y, z, a[0], a[1], a[2], m[0], m[1], m[2], r * 1.2, r);
    d = min(d, sdRoundCone(x, y, z, m[0], m[1], m[2], b[0], b[1], b[2], r, r * 0.6));
    d = min(d, sdRoundCone(x, y, z, m[0], m[1], m[2], f[0], f[1], f[2], r * 0.8, r * 0.4));
    let part = 1;
    const dl = sdEllipsoid(x - f[0] - 0.12, y - f[1] - 0.05, z - f[2], 0.22, 0.02, 0.08);
    if (dl < d) { d = dl; part = 2; }
    setPart(part);
    return d;
  };
  const material = (h) => {
    if (h.part === 2) { h.r = 0.24; h.g = 0.52; h.b = 0.22; return; }
    const n = noise3(h.lx * 40, h.ly * 40, h.lz * 40, seed);
    h.r = 0.36 + 0.08 * n; h.g = 0.22 + 0.05 * n; h.b = 0.15; h.spec = 0;
  };
  const cx = (a[0] + b[0]) / 2, cy = (a[1] + b[1]) / 2, cz = (a[2] + b[2]) / 2;
  const R = sqrt((b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2 + (b[2] - a[2]) ** 2) / 2 + 1;
  return sdfObject({ map, bound: [cx, cy, cz, R], material, id });
}

// ---- drink bottles (metres: a two-litre bottle is about 0.33 tall, 0.11 wide) ----
function bottleSdf(x, y, z) {
  // standing bottle, base at y 0: body, shoulder, neck, cap
  const body = sdCylinder(x, y - 0.12, z, 0.052, 0.11) - 0.004;
  const shoulder = sdRoundCone(x, y, z, 0, 0.22, 0, 0, 0.29, 0, 0.055, 0.016);
  const cap = sdCylinder(x, y - 0.305, z, 0.016, 0.012) - 0.002;
  let d = smin(body, shoulder, 0.02), part = 1;
  if (cap < d) { d = cap; part = 2; }
  return [d, part];
}
const BOTTLE_MAT = (h, cap = [0.15, 0.4, 0.9]) => {
  if (h.part === 2) { h.r = cap[0]; h.g = cap[1]; h.b = cap[2]; h.spec = 0.4; return; }
  // clear plastic full of water: cool, glossy, a label band
  const band = h.ly0 != null ? h.ly0 : 0;
  void band;
  h.r = 0.66; h.g = 0.84; h.b = 0.96; h.spec = 1; h.shin = 70; h.wrap = 0.45; h.er = 0.04; h.eg = 0.06; h.eb = 0.08;
};

/** One standing two-litre bottle (metres), label band `label` colour or null. */
export function bottle({ pos = [0, 0, 0], yaw = 0, tilt = 0, id = "bottle", cap = [0.15, 0.4, 0.9], label = [0.95, 0.95, 0.92] } = {}) {
  // yaw about y, then tilt (tumble) about the bottle's own middle (0.16 up)
  const cy = cos(yaw), sy = sin(yaw), ct = cos(tilt), st = sin(tilt);
  const map = (x, y, z) => {
    const ax = x * cy - z * sy, az = x * sy + z * cy, ay = y - 0.16;
    const bx = ax * ct + ay * st, by = -ax * st + ay * ct + 0.16;
    const [d, p] = bottleSdf(bx, by, az); setPart(p); return d;
  };
  const material = (h) => { BOTTLE_MAT(h, cap); if (h.part === 1 && label && tilt === 0 && h.ly > 0.09 && h.ly < 0.16) { h.r = label[0]; h.g = label[1]; h.b = label[2]; h.spec = 0.2; h.er = h.eg = h.eb = 0; } };
  return sdfObject({ map, bound: [0, 0.16, 0, 0.21], origin: pos, material, id });
}

/** A heap of two-litre bottles lying every which way: a mound of radius R and height Hm (metres), `fill` 0-1 grows it from the
 *  middle (bottles appear cell by cell), falling bottles above it are drawn by the caller. Domain repetition, one bottle a cell. */
export function bottlePile({ pos = [0, 0, 0], R = 1.0, Hm = 0.7, fill = 1, seed = 4, id = "pile" } = {}) {
  const CELL = 0.36, LAY = 0.1;
  const NL = Math.ceil(Hm / LAY) + 1;
  const mound = (x, z) => Hm * max(0, 1 - (x * x + z * z) / (R * R)) ** 0.7;
  const tmp = [0, 0];
  const cellBottle = (x, y, z, ix, iz, k) => {
    const hx = hash3(ix, iz, k, seed), hz = hash3(ix, iz, k, seed + 1), hy = hash3(ix, iz, k, seed + 2);
    const cx = (ix + 0.5 + (hx - 0.5) * 0.25) * CELL, cz = (iz + 0.5 + (hz - 0.5) * 0.25) * CELL;
    const cyy = 0.055 + k * LAY;
    const m = mound(cx, cz);
    // grow from the middle: a cell appears once fill passes its distance (plus a little jitter)
    const order = sqrt(cx * cx + cz * cz) / R * 0.85 + hy * 0.15 + k * 0.03;
    if (cyy > m || order > fill) return 1e9;
    const a = hy * PI * 2, ca = cos(a), sa = sin(a);
    // lying bottle: its axis along (ca, 0, sa); local: u along the axis from the base, v up, w across
    const lx = x - cx, ly = y - cyy, lz = z - cz;
    const u = lx * ca + lz * sa + 0.16, w = -lx * sa + lz * ca;
    const [d] = bottleSdf(w, u, ly);
    return d;
  };
  const map = (x, y, z) => {
    if (y > Hm + 0.15) return y - Hm - 0.1;
    const bx = floor(x / CELL - 0.5), bz = floor(z / CELL - 0.5);
    let d = 1e9;
    const k0 = max(0, floor((y - 0.055) / LAY));
    for (let k = k0; k <= min(NL, k0 + 1); k++) for (let ox = 0; ox <= 1; ox++) for (let oz = 0; oz <= 1; oz++) {
      const dd = cellBottle(x, y, z, bx + ox, bz + oz, k);
      if (dd < d) d = dd;
    }
    setPart(1);
    // keep the march safe outside the mound
    return min(d, max(0.05, sqrt(x * x + z * z) - R - 0.1));
  };
  const material = (h) => { BOTTLE_MAT(h); const n = hash3(floor(h.lx / CELL), floor(h.lz / CELL), floor(h.ly / LAY), seed + 9); if (n > 0.6) { h.r *= 0.92; h.g *= 0.96; } };
  return sdfObject({ map, bound: [0, Hm * 0.5, 0, R + 0.4], origin: pos, material, id });
}

/** A little round garden table (metres): top at about 0.72, one pedestal, painted `color`. */
export function gardenTable({ pos = [0, 0, 0], color = [0.96, 0.94, 0.9], id = "table" } = {}) {
  const map = (x, y, z) => {
    let d = sdCylinder(x, y - 0.71, z, 0.4, 0.015) - 0.008;
    d = min(d, sdCapsule(x, y, z, 0, 0.05, 0, 0, 0.7, 0, 0.025));
    d = min(d, sdCylinder(x, y - 0.02, z, 0.2, 0.012) - 0.006);
    setPart(1);
    return d;
  };
  const material = (h) => { h.r = color[0]; h.g = color[1]; h.b = color[2]; h.spec = 0.3; h.shin = 25; };
  return sdfObject({ map, bound: [0, 0.4, 0, 0.7], origin: pos, material, id });
}

const demoScene = (objs, cam, t) => ({ camera: cam, light: { dir: [0.5, 0.8, 0.5] }, sky: gardenSky(t), objects: objs });
export const meta = [
  { name: "sdfGarden.gardenSky", tags: ["3d", "sdf", "sky", "garden", "clouds", "night"], params: { sunAz: "rad", dusk: "0-1", night: "0-1", hedgeTop: "rad" } },
  { name: "sdfGarden.fuchsiaSprig", tags: ["3d", "sdf", "plant", "flower", "fuchsia", "garden"], params: { flowers: "[{at,drop,tilt,yaw,open}]", leaves: "n", t: "s", nudge: "[i, rad]" },
    demo: { w: 90, h: 120, draw: (g, t) => { render3d(g.fb, demoScene([fuchsiaSprig({ pos: [-1.2, 1.2, 0], t })], { pos: [0.5, 0.4, 4], target: [0.5, 0.3, 0], fov: 50 }, t)); } } },
  { name: "sdfGarden.feeder", tags: ["3d", "sdf", "prop", "feeder", "garden"], params: { level: "0-1", ports: "n" } },
  { name: "sdfGarden.twig", tags: ["3d", "sdf", "prop", "branch", "perch"], params: { a: "[x,y,z]", b: "[x,y,z]" } },
  { name: "sdfGarden.bottle", tags: ["3d", "sdf", "prop", "bottle", "water"], params: { cap: "rgb", label: "rgb|null" } },
  { name: "sdfGarden.bottlePile", tags: ["3d", "sdf", "prop", "bottle", "pile", "crowd"], params: { R: "m", Hm: "m", fill: "0-1" } },
  { name: "sdfGarden.gardenTable", tags: ["3d", "sdf", "prop", "table", "garden"], params: { color: "rgb" } },
];
