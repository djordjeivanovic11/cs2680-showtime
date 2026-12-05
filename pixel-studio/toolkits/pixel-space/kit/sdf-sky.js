// A dusk-to-night sky for the SDF renderer (kit/sdf.js `render3d` scene.sky): an elevation gradient that slides from a warm
// dusk (gold at the horizon, rose, warm brown, warm ink) to night (warm ink, a faint amber horizon) with `night` 0-1,
// banded with an ordered dither; a moon at any azimuth and elevation with its true or any angular size, maria, limb
// darkening and a halo, coloured deep orange low and pale gold high; streaks of cloud lit from below; stars that come out
// with the night; and far-land silhouettes (barn, poplar, round tree, water tower, house with chimney, hay bale, hill)
// defined in angle space, so they stay crisp at any lens from 60 degrees down to a 2 degree telephoto, backlit with a
// rim from the moon. Never a lit-window skyline: the silhouettes carry no windows.
//
//   const sky = duskSky({ night: 0.2, moon: { az: 0, el: 0.004, r: 0.00454 }, land: FARM, pxAngle: fovRad / 640 });
//   render3d(fb, { ..., sky });
//
// Angles in radians; az is measured from +z towards +x (atan2(dx, dz)); el is the elevation above the horizon.
// land items: { kind, az, w (angular width), h (angular height), depth 0-1 (0 near and dark, 1 far and hazy), base (el
// of the foot, default -0.003), seed, hi 0-1 (a warm highlight, to point at it) }. Several moons: `moons: [m1, m2]`. Pure function of its arguments: no clocks, no randomness (integer hashes only).

import { ramp3, mixCol, clamp01, smoothstep, hash3, noise3, fbm3 } from "./sdf.js";

const { abs, sqrt, min, max, atan2, asin, floor, cos, sin, PI } = Math;
const B4 = [0, 32, 8, 40, 2, 34, 10, 42, 48, 16, 56, 24, 50, 18, 58, 26];

export const DUSK_RAMP = [[0, "#ffc06a"], [0.025, "#ff9d5c"], [0.07, "#f07a64"], [0.14, "#c9555a"], [0.26, "#8a3a42"], [0.45, "#4a2429"], [0.7, "#2a171b"], [1, "#1a1012"]];
// the anti-sunset side at dusk: the earth's shadow (dusky rose-brown) low down, the pink band above it, then warm ink
export const EAST_RAMP = [[0, "#6a363c"], [0.03, "#7e444a"], [0.07, "#a85e62"], [0.13, "#cf8580"], [0.2, "#bd7676"], [0.34, "#6e4048"], [0.6, "#38222a"], [1, "#1a1012"]];
export const NIGHT_RAMP = [[0, "#7a4228"], [0.04, "#4a2a22"], [0.12, "#2c1a1a"], [0.35, "#1d1314"], [1, "#130d0e"]];

/** Silhouette coverage of one land item at local (u -0.5..0.5 across, v 0..1 up); returns 0 (none) or 1, and sets SIL.edge (distance to the top in v). */
export const SIL = { edge: 1, plank: 0 };
function shape(kind, u, v, seed) {
  const au = abs(u);
  SIL.plank = 0;
  if (kind === "barn") {
    // gambrel roof barn: walls to 0.55, two-slope roof to 1, a small cupola
    if (au > 0.5 || v < 0) return 0;
    const roof = au < 0.27 ? 1 - au * 0.55 : 0.85 - (au - 0.27) * 1.3;
    let top = max(0.55, roof);
    if (au < 0.06 && v < 1.13) top = max(top, 1.13 - (au > 0.045 ? 0.08 : 0));
    if (v > top) return 0;
    SIL.edge = top - v; SIL.plank = (u * 40) % 1;
    return 1;
  }
  if (kind === "poplar") {
    // tall narrow column, pointed top, a short trunk
    if (v < 0.08) { if (au < 0.06) { SIL.edge = 1; return 1; } return 0; }
    const yy = (v - 0.08) / 0.92;
    const wob = 0.04 * sin(v * 23 + seed * 3) + 0.03 * sin(v * 51 + seed);
    const half = 0.5 * sqrt(max(0, 1 - ((yy - 0.42) / 0.58) ** 2)) * (1 - 0.35 * yy) + wob;
    if (au > half) return 0;
    SIL.edge = min(1 - v, half - au); return 1;
  }
  if (kind === "tree") {
    if (v < 0.3) { if (au < 0.07) { SIL.edge = 1; return 1; } return 0; }
    const lob = 0.06 * sin(atan2(v - 0.62, u) * 7 + seed * 2);
    const r = sqrt((u / 0.5) ** 2 + ((v - 0.62) / 0.38) ** 2);
    if (r > 1 + lob) return 0;
    SIL.edge = (1 + lob - r) * 0.4; return 1;
  }
  if (kind === "tower") {
    // water tower: a tank with a cone cap on four splayed legs
    if (v > 0.5 && v < 0.84 && au < 0.42) { SIL.edge = 0.92 - v; SIL.plank = (v * 18) % 1 < 0.15 ? 0.5 : 0; return 1; }
    if (v >= 0.84 && v < 1 && au < 0.42 * (1 - (v - 0.84) / 0.16)) { SIL.edge = 1 - v; return 1; }
    if (v <= 0.5 && v >= 0) {
      for (const lx of [-0.3, 0.3]) { const x = lx * (1 + (0.5 - v) * 0.6); if (abs(u - x) < 0.035) { SIL.edge = 1; return 1; } }
      if (abs(v - 0.28) < 0.018 && au < 0.38) { SIL.edge = 1; return 1; }
    }
    return 0;
  }
  if (kind === "house") {
    if (au > 0.5 || v < 0) return 0;
    let top = 0.55 + 0.4 * (1 - au / 0.5);
    if (u > 0.18 && u < 0.3 && v < 1.0) top = max(top, 1.0);
    if (v > top) return 0;
    SIL.edge = top - v; return 1;
  }
  if (kind === "bale") {
    const r = sqrt((u / 0.5) ** 2 + (v / 1) ** 2);
    if (r > 1 || v < 0) return 0;
    SIL.edge = (1 - r) * 0.6; SIL.plank = (r * 6) % 1;
    return 1;
  }
  if (kind === "hill") {
    const top = 0.5 + 0.5 * cos(u * PI) + 0.08 * sin(u * 17 + seed);
    if (au > 0.5 || v > top || v < 0) return 0;
    SIL.edge = top - v; return 1;
  }
  return 0;
}

/**
 * The sky function. opts:
 *   night 0-1, t (seconds, for twinkle), moon: { az, el, r (angular radius; true moon 0.00454), glow 0-1, color? } | null,
 *   land: [...], pxAngle (radians per screen pixel, for 1 px stars and crisp rims), clouds 0-1, ink [r,g,b] (silhouette base),
 *   dusk / nightRamp: custom ramps (arrays of [u, "#hex"]).
 */
export function duskSky(opts = {}) {
  // several moons (diagrams: the low and the high moon in one sky): the first is drawn with the land, each other one replaces the
  // sky within its halo (14 radii + 0.06 rad; keep them apart, away from the land)
  if (opts.moons && opts.moons.length > 1) {
    const [first, ...rest] = opts.moons;
    const base = duskSky({ ...opts, moons: null, moon: first });
    const extra = rest.map((m) => ({ m, f: duskSky({ ...opts, moons: null, moon: m, land: [] }), v: [cos(m.el) * sin(m.az), sin(m.el), cos(m.el) * cos(m.az)], lim: 2 - 2 * cos((m.r ?? 0.00454) * 14 + 0.06) }));
    return function sky(dx, dy, dz, X, Y) {
      for (const E of extra) { const ch = (dx - E.v[0]) ** 2 + (dy - E.v[1]) ** 2 + (dz - E.v[2]) ** 2; if (ch < E.lim) return E.f(dx, dy, dz, X, Y); }
      return base(dx, dy, dz, X, Y);
    };
  }
  if (opts.moons && opts.moons.length === 1) opts = { ...opts, moon: opts.moons[0], moons: null };
  const o = { night: 0, t: 0, moon: null, land: [], pxAngle: 0.0025, clouds: 0.6, ink: [0.14, 0.07, 0.06], ...opts };
  const dusk = ramp3(o.dusk || DUSK_RAMP), nightR = ramp3(o.nightRamp || NIGHT_RAMP), east = ramp3(o.east || EAST_RAMP);
  // the dusk gradient leans to EAST_RAMP towards antiAz (where the moon rises), to DUSK_RAMP towards the sunset
  const antiAz = o.antiAz ?? 0;
  const grad = (q, a) => { const w = ((Math.cos(a - antiAz) + 1) / 2) ** 1.5; return mixCol(mixCol(dusk(q), east(q), w), nightR(q), n); };
  const n = clamp01(o.night);
  const M = o.moon;
  const mr = M ? M.r ?? 0.00454 : 0;
  // moon colour: deep harvest orange near the horizon, pale gold high up
  const lowK = M ? clamp01(1 - (M.el - 0.01) / 0.35) : 0;
  const moonCol = M ? (M.color || mixCol([1.0, 0.93, 0.7], [1.0, 0.5, 0.13], lowK)) : null;
  const mx = M ? cos(M.el) * sin(M.az) : 0, my = M ? sin(M.el) : 0, mz = M ? cos(M.el) * cos(M.az) : 1;
  const px = o.pxAngle;
  const land = o.land.map((L) => ({ base: -0.003, depth: 0.5, seed: 1, ...L }));
  return function sky(dx, dy, dz, X, Y) {
    const e = asin(dy < -1 ? -1 : dy > 1 ? 1 : dy), a = atan2(dx, dz);
    const bt = B4[((Y & 3) << 2) | (X & 3)] / 64;
    // gradient (banded)
    const u = clamp01(e / (PI / 2)) ** 0.8;
    const bands = 18, k = u * bands;
    const q = (floor(k) + (k - floor(k) > 0.5 + (bt - 0.5) * 0.8 ? 1 : 0)) / bands;
    let c = grad(q, a);
    // warm light around the moon
    let md = 1;
    if (M) {
      const cosd = dx * mx + dy * my + dz * mz;
      md = sqrt(max(0, 2 - 2 * cosd)); // chord ~ angle
      const g = (M.glow ?? 0.7) * clamp01(1 - md / (mr * 14 + 0.05)) ** 2;
      if (g > 0.01) { const gq = floor(g * 8 + bt * 0.9) / 8; c = mixCol(c, mixCol(moonCol, [1, 0.8, 0.5], 0.4), gq * 0.55); }
    }
    // clouds: thin streaks low in the sky, lit from below at dusk, dark at night
    if (o.clouds > 0 && e > 0.012 && e < 0.2) {
      const s = fbm3(a * 9, e * 70, 1.7, 4, 3) - 0.18 * (1 - o.clouds);
      const band = smoothstep(0.012, 0.03, e) * (1 - smoothstep(0.12, 0.2, e));
      if (s * band > 0.5) {
        const lit = mixCol([1, 0.62, 0.48], [0.36, 0.2, 0.18], n);
        const under = s * band > 0.58 ? mixCol(lit, [1, 0.85, 0.6], 0.3 * (1 - n)) : mixCol(c, lit, 0.6);
        c = under;
      }
    }
    // stars
    if (n > 0.05 && e > 0.03) {
      const cell = 0.018, fx = a / cell, fy = e / cell, cx = floor(fx), cy = floor(fy);
      const hv = hash3(cx, cy, 3, 41);
      if (hv > 1 - 0.32 * n) {
        const sx = (hash3(cx, cy, 4, 41) * 0.8 + 0.1) * cell, sy = (hash3(cx, cy, 5, 41) * 0.8 + 0.1) * cell;
        const ddx = (fx - cx) * cell - sx, ddy = (fy - cy) * cell - sy;
        const big = hash3(cx, cy, 6, 41) > 0.85 ? 1.6 : 0.8;
        const tw = 0.6 + 0.4 * sin(o.t * 2.3 + hv * 40);
        if (abs(ddx) < px * big && abs(ddy) < px * big) c = mixCol(c, [1, 0.94, 0.78], n * tw);
        else if (big > 1 && (abs(ddx) < px * 0.6 && abs(ddy) < px * 2.6 || abs(ddy) < px * 0.6 && abs(ddx) < px * 2.6)) c = mixCol(c, [1, 0.85, 0.6], 0.6 * n * tw);
      }
    }
    // the moon
    if (M && md < mr * 1.02) {
      const rr = md / mr;
      // disc coordinates (approximate, for texture): offsets along the local east and up
      const ex = cos(M.az), ez = -sin(M.az);
      const ox = (dx - mx) * ex + (dz - mz) * ez, oy = dy - my;
      const su = ox / mr, sv = oy / mr;
      const maria = fbm3(su * 1.3 + 3, sv * 1.3 + 1, 2.2, 7, 3) + 0.25 * (su * 0.3 - sv * 0.2);
      const crater = noise3(su * 9, sv * 9, 1, 9);
      let m = moonCol;
      const limb = 1 - 0.35 * rr * rr * rr;
      let kk = (0.12 + limb) * (maria > 0.6 ? 0.84 : maria > 0.54 ? 0.92 : 1) * (crater > 0.8 ? 0.9 : 1);
      // band the shading so it stays pixel art
      kk = floor(kk * 7 + bt * 0.8) / 7;
      c = [min(1.15, m[0] * kk), min(1.1, m[1] * kk), min(1.0, m[2] * kk)];
      if (rr > 0.985) c = mixCol(c, moonCol, 0.5);
    }
    // far land
    for (let i = 0; i < land.length; i++) {
      const L = land[i];
      let du = a - L.az;
      if (du > PI) du -= 2 * PI; else if (du < -PI) du += 2 * PI;
      const uu = du / L.w;
      if (uu < -0.6 || uu > 0.6) continue;
      const vv = (e - L.base) / L.h;
      if (vv < -0.02 || vv > 1.2) continue;
      if (!shape(L.kind, uu, vv, L.seed)) continue;
      // base colour: warm ink, hazier with depth and with the dusk horizon colour
      const haze = grad(0.02, a);
      let col = mixCol(o.ink, haze, 0.15 + 0.5 * L.depth * L.depth);
      if (SIL.plank > 0 && SIL.plank < 0.12 && L.depth < 0.6) col = mixCol(col, [0, 0, 0], 0.25);
      // backlit rim along the top edges, strongest close to the moon
      const edgePx = (SIL.edge * L.h) / px;
      if (edgePx < 1.6) {
        const near = M ? clamp01(1 - md / 0.25) : 0.3;
        col = mixCol(col, mixCol([1, 0.6, 0.3], moonCol || [1, 0.7, 0.4], 0.5), 0.35 + 0.5 * near * (1 - n * 0.4));
      }
      // a highlighted item (a cue being pointed at): warm light washes over it
      if (L.hi > 0) col = mixCol(col, [1, 0.8, 0.45], 0.8 * clamp01(L.hi));
      c = col;
    }
    return c;
  };
}

/** A harvest farm horizon (the default land for duskSky): a barn, a water tower, a farmhouse with a chimney, poplar rows, round trees, bales. */
export function farmLand({ az = 0, scale = 1, seed = 3 } = {}) {
  const L = [];
  const S = scale;
  // far hills first (drawn under everything; later items cover earlier ones)
  for (let k = -3; k <= 3; k++) L.push({ kind: "hill", az: az + k * 0.09 * S + 0.02 * hash3(k, 1, 1, seed), w: 0.16 * S, h: 0.006 * S, depth: 0.95, seed: k });
  // poplar rows
  for (let k = 0; k < 9; k++) L.push({ kind: "poplar", az: az - 0.055 * S + k * 0.0042 * S, w: 0.0026 * S, h: (0.014 + 0.004 * hash3(k, 2, 1, seed)) * S, depth: 0.7, seed: k });
  for (let k = 0; k < 6; k++) L.push({ kind: "poplar", az: az + 0.03 * S + k * 0.0045 * S, w: 0.0028 * S, h: (0.012 + 0.004 * hash3(k, 3, 1, seed)) * S, depth: 0.75, seed: k + 9 });
  for (let k = 0; k < 7; k++) L.push({ kind: "tree", az: az - 0.12 * S + k * 0.03 * S + 0.008 * hash3(k, 4, 1, seed), w: 0.009 * S, h: 0.007 * S, depth: 0.85, seed: k });
  L.push({ kind: "tower", az: az + 0.016 * S, w: 0.0042 * S, h: 0.0145 * S, depth: 0.55, seed: 1 });
  L.push({ kind: "house", az: az - 0.019 * S, w: 0.0085 * S, h: 0.0062 * S, depth: 0.45, seed: 2 });
  L.push({ kind: "barn", az: az - 0.0035 * S, w: 0.0105 * S, h: 0.0082 * S, depth: 0.35, seed: 3 });
  for (let k = 0; k < 5; k++) L.push({ kind: "bale", az: az - 0.04 * S + k * 0.017 * S, w: 0.0026 * S, h: 0.0012 * S, depth: 0.4, seed: k });
  return L;
}

export const meta = [
  { name: "sdfSky.duskSky", tags: ["3d", "sdf", "sky", "dusk", "night", "moon", "silhouette"],
    params: { night: "0-1", moon: "{az, el, r, glow}", land: "[{kind: barn|poplar|tree|tower|house|bale|hill, az, w, h, depth}]", pxAngle: "rad per px" },
    note: "dusk-to-night sky in angle space: banded gradient, true-size moon with maria and halo, cloud streaks, stars, backlit far-land silhouettes crisp at any lens (no lit windows)" },
  { name: "sdfSky.farmLand", tags: ["3d", "sky", "silhouette", "farm"], params: { az: "rad", scale: "1" }, note: "a harvest farm horizon for duskSky" },
];
