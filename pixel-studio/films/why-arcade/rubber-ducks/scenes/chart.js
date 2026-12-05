// The chart (b5-b9): a warm paper chart of the North Pacific on a dark desk under a lamp. Drawn coastlines (hand-placed
// points, a drawn reconstruction, not survey data), a 10-degree grid, the spill X (44.7 N 178.1 E), pins on the Alaska
// coast where toys were found, wind streaks, the current loop (the Subpolar Gyre), the model's paths from the spill, a
// duck figurine riding the loop, and the 28,800 dots.
//
// Chart units: 1 unit = 1 degree of latitude; x = (longitude east, 0-360) - 180 scaled by 0.7 (a squashed equirectangular
// view), z = -(latitude - 45), so north is -z (away from a camera looking north). The paper lies at y = 0.
import { render3d, groundPlane, sdfObject, sdSphere, sdCapsule, setPart, clamp01, mixCol, noise3, hash3, sphereSet } from "../../../../toolkits/pixel-space/kit/sdf.js";
import { bathToy, TOY_COLORS, TOY_KINDS } from "../../../../toolkits/pixel-space/kit/sdf-bathtoys.js";
import { bloom } from "../../../../toolkits/pixel-space/kit/lit.js";
import { BAYER8 } from "../../../../toolkits/pixel-space/runtime/bayer.js";
import { look, lerp, lerp3, ease, seg, TAU } from "./common.js";

const KX = 0.7;
const lon360 = (lon) => (lon < 0 ? lon + 360 : lon);
/** Chart point from (lon, lat) in degrees (west negative). */
export const P = (lon, lat) => [(lon360(lon) - 180) * KX, -(lat - 45)];
export const SPILL = P(178.1, 44.7);
export const SITKA = P(-135.33, 57.05);

// ---------- coastlines (lon, lat), drawn by hand from an atlas; closed polygons ----------
const AMERICA = [[-168.1, 65.6], [-166, 64.6], [-164, 64.5], [-161, 64.4], [-160.8, 63.6], [-163, 63], [-165, 62.4], [-165.4, 61], [-164, 60.2], [-162.3, 59.9], [-162, 58.6], [-160, 58.6], [-158, 58.7], [-157, 57.5], [-158.7, 56.6], [-161, 55.9], [-163.5, 55], [-162, 55], [-159.5, 55.6], [-157, 56.4], [-155, 57.4], [-153.5, 57.8], [-152, 59.2], [-151.5, 59.6], [-150, 59.6], [-148, 60.2], [-146, 60.7], [-144, 60], [-141.5, 59.9], [-139.5, 59.6], [-137.5, 58.6], [-136.5, 57.9], [-135.8, 57.2], [-135.2, 56.6], [-134, 55.6], [-133, 55], [-131.5, 54.6], [-130.4, 54.2], [-129.8, 53], [-128.5, 52.2], [-127.8, 50.8], [-125, 49.2], [-124.6, 48.4], [-124.7, 47], [-124, 46.2], [-124.1, 44], [-124.5, 42.8], [-124.2, 41], [-123.7, 39], [-122.5, 37.8], [-121.9, 36.6], [-120.6, 34.6], [-118.5, 34], [-117.2, 32.7], [-116, 30.5], [-114.5, 28], [-112, 25.5], [-110, 23], [-105, 20], [-100, 18], [-100, 75], [-168.1, 75]];
const ASIA = [[190.3, 66.1], [188.5, 65.5], [187, 64.4], [184, 65], [181.5, 64.6], [178.5, 64.6], [177.5, 62.6], [174, 61.8], [170.5, 60], [166, 59.8], [163.5, 59.6], [163, 58], [162.5, 56.5], [161.8, 55.5], [160, 54], [158.6, 52.9], [156.7, 51], [156.2, 52.5], [156, 55], [156.2, 57.5], [158, 58.2], [160, 59.8], [161.5, 60.5], [160, 61.6], [156, 61.5], [154, 59.4], [150.5, 59.5], [146, 59.3], [143, 59.3], [140.5, 57.8], [138, 56.5], [137, 54.5], [139, 54.1], [140.5, 53.2], [141, 52], [140.5, 50.5], [140.3, 49], [138.5, 47], [135.5, 44], [132.5, 42.8], [130.7, 42.3], [129.8, 41], [129.4, 37], [129.2, 35.2], [126.6, 34.4], [126.5, 37], [126, 38], [125.1, 39.6], [121.6, 39], [121.2, 40.9], [118, 39.2], [119, 37], [120.5, 36.5], [122.5, 37], [121, 32], [121.9, 30.8], [120, 27], [118, 24.5], [115, 22.7], [110, 20], [110, 15], [100, 15], [100, 75], [190.3, 75]];
const ISLANDS = [
  [[141.2, 41.2], [141.5, 40.5], [142, 39.5], [141.5, 38.3], [140.9, 37], [140.6, 35.7], [139.8, 35], [138.8, 34.6], [137, 34.6], [135.8, 33.5], [135.1, 34.3], [133, 33.9], [131, 34], [130.9, 34.4], [131.7, 35], [133.2, 35.5], [135.2, 35.7], [136.7, 37], [137.4, 36.9], [138.6, 37.5], [139.6, 38.5], [140, 39.8], [140, 40.6], [140.7, 41.2]],
  [[130.9, 34], [131.9, 33.3], [131.4, 31.4], [130.6, 31], [130.1, 32.5], [129.7, 33.3]],
  [[132.4, 33], [133, 32.8], [134.7, 33.8], [134.3, 34.2], [133, 34]],
  [[140, 41.5], [141.2, 41.8], [143.2, 42], [145.6, 43.3], [145.3, 44.3], [142, 45.4], [141.6, 45.2], [141.2, 43.2], [140, 42.8]],
  [[142, 46], [143.6, 46.6], [143, 49], [144.5, 49.1], [143.5, 51], [143.2, 53], [142.8, 54.3], [142.2, 54.2], [142, 52.5], [141.7, 51], [142.1, 49], [141.9, 47.5]],
  [[-170.5, 63.8], [-168.7, 63.2], [-171.6, 63.1], [-171.6, 63.6]],                               // St Lawrence Island
  [[-154.6, 57.0], [-152.4, 57.5], [-152.2, 58.2], [-153.6, 58.6], [-154.8, 57.8]],                  // Kodiak
  [[-132.4, 52.0], [-131.0, 52.2], [-131.8, 53.4], [-132.6, 54.1], [-133.1, 53.6]],                  // Haida Gwaii
];
const DOTS = [[146.5, 43.8, 0.3], [148, 45, 0.35], [150, 46, 0.3], [152, 47.2, 0.3], [153.5, 48.3, 0.3], [155, 49.5, 0.35], [156.2, 50.4, 0.3],
  [-166.5, 53.9, 0.5], [-168.4, 53.3, 0.45], [-171.5, 52.6, 0.4], [-173.8, 52.2, 0.45], [-176.5, 51.8, 0.5], [-178.5, 51.8, 0.4], [178.5, 51.9, 0.45], [177, 51.7, 0.35], [175, 52.0, 0.35], [173.5, 52.7, 0.4], [172.6, 52.9, 0.35],
  [-155.5, 19.6, 0.6], [-157, 21.0, 0.35], [-158, 21.4, 0.3], [-159.5, 22.0, 0.3]];

// raster the land once (scanline fill, even-odd), 8 cells a degree over lon 100-260, lat 14-76
const R = 8, LON0 = 100, LAT0 = 14, GW = (260 - LON0) * R, GH = (76 - LAT0) * R;
const LAND = (() => {
  const g = new Uint8Array(GW * GH);
  const fill = (poly) => {
    const pts = poly.map(([lo, la]) => [(lon360(lo) - LON0) * R, (la - LAT0) * R]);
    for (let y = 0; y < GH; y++) {
      const yy = y + 0.5, xs = [];
      for (let i = 0; i < pts.length; i++) {
        const a = pts[i], b = pts[(i + 1) % pts.length];
        if ((a[1] <= yy && b[1] > yy) || (b[1] <= yy && a[1] > yy)) xs.push(a[0] + ((yy - a[1]) / (b[1] - a[1])) * (b[0] - a[0]));
      }
      xs.sort((p, q) => p - q);
      for (let k = 0; k + 1 < xs.length; k += 2) for (let x = Math.max(0, Math.ceil(xs[k] - 0.5)); x < Math.min(GW, xs[k + 1] - 0.5); x++) g[y * GW + x] ^= 1;
    }
  };
  [AMERICA, ASIA, ...ISLANDS].forEach(fill);
  for (const [lo, la, r] of DOTS) {
    const cx = (lon360(lo) - LON0) * R, cy = (la - LAT0) * R, rr = r * R;
    for (let y = Math.floor(cy - rr); y <= cy + rr; y++) for (let x = Math.floor(cx - rr * 1.6); x <= cx + rr * 1.6; x++) {
      if (x < 0 || y < 0 || x >= GW || y >= GH) continue;
      if (((x - cx) / 1.6) ** 2 + (y - cy) ** 2 < rr * rr) g[y * GW + x] = 1;
    }
  }
  return g;
})();
const landAt = (x, z) => {
  const lon = x / KX + 180, lat = 45 - z;
  const gx = Math.floor((lon - LON0) * R), gy = Math.floor((lat - LAT0) * R);
  if (gx < 0 || gy < 0 || gx >= GW || gy >= GH) return 0;
  return LAND[gy * GW + gx];
};

// the chart sheet on the desk (chart units)
const SHEET = { x0: (125 - 180) * KX, x1: (245 - 180) * KX, z0: -(68 - 45), z1: -(16 - 45) };
const bayer = (X, Y) => BAYER8[((Y & 7) << 3) | (X & 7)] / 64;

// ---------- the gyre loop and the paths ----------
/** The Subpolar Gyre loop as (lon, lat) points: east along about 46 N, north up the Alaska coast past Sitka, west along the
 *  Aleutians, south past Kamchatka, and back. A drawn simplification of the circulation. */
const GYRE_LL = [[178, 45.5], [-170, 46.5], [-158, 48], [-148, 50.5], [-140, 54], [-136.2, 57], [-140.5, 59.2], [-147, 59.3], [-153, 57.2], [-160, 54.6], [-168, 52.6], [-178, 51.2], [172, 51.6], [166, 52.4], [161, 51.5], [157, 48.5], [154, 45.5], [160, 44.2], [168, 44.6]];
export const GYRE = GYRE_LL.map(([lo, la]) => P(lo, la));
/** A point along a closed polyline at fraction u (0-1), and its direction. */
export function along(pts, u, closed = true) {
  const segs = [];
  let L = 0;
  const n = closed ? pts.length : pts.length - 1;
  for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; const l = Math.hypot(b[0] - a[0], b[1] - a[1]); segs.push([a, b, l]); L += l; }
  let d = (((u % 1) + 1) % 1) * L;
  if (!closed) d = clamp01(u) * L;
  for (const [a, b, l] of segs) { if (d <= l) { const k = d / l; return { p: [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k], dir: [(b[0] - a[0]) / l, (b[1] - a[1]) / l] }; } d -= l; }
  const s = segs[segs.length - 1];
  return { p: s[1], dir: [(s[1][0] - s[0][0]) / s[2], (s[1][1] - s[0][1]) / s[2]] };
}
/** The model's paths: from the spill, east, then curving up into the Gulf of Alaska to the coast near Sitka. */
export const MODEL_PATHS = [
  [[178.1, 44.7], [-172, 45.6], [-162, 47.2], [-152, 50], [-143, 54], [-136.4, 56.9]],
  [[178.1, 44.7], [-174, 46.2], [-164, 48.2], [-154, 51.5], [-145, 55.6], [-137.2, 57.9]],
  [[178.1, 44.7], [-173, 45.0], [-163, 46.2], [-150, 48.6], [-140, 52.6], [-134.4, 55.9]],
].map((p) => p.map(([lo, la]) => P(lo, la)));
/** The finds on the coast (pins), around Sitka. */
export const FINDS = [[-135.33, 57.05], [-135.9, 57.7], [-134.6, 56.3], [-136.6, 58.2], [-133.9, 55.7], [-137.6, 58.7]].map(([lo, la]) => P(lo, la));

// distance from (x, z) to a polyline (open), and the arclength fraction at the closest point
function polyDist(pts, x, z) {
  let best = 1e9, bu = 0, acc = 0, L = 0;
  const ls = [];
  for (let i = 0; i + 1 < pts.length; i++) { const l = Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]); ls.push(l); L += l; }
  for (let i = 0; i + 1 < pts.length; i++) {
    const a = pts[i], b = pts[i + 1], l = ls[i];
    const k = clamp01(((x - a[0]) * (b[0] - a[0]) + (z - a[1]) * (b[1] - a[1])) / (l * l));
    const d = Math.hypot(x - a[0] - (b[0] - a[0]) * k, z - a[1] - (b[1] - a[1]) * k);
    if (d < best) { best = d; bu = (acc + k * l) / L; }
    acc += l;
  }
  return [best, bu, L];
}
const GYRE_CLOSED = [...GYRE, GYRE[0]];

// wind streaks: particles in a westerly flow with a swirl around the Aleutian low
function windAt(x, z) {
  const c = P(-178, 52), dx = x - c[0], dz = z - c[1];
  const r2 = dx * dx + dz * dz;
  const sw = 9 / (r2 + 60);
  return [1 + dz * sw * 4, -dx * sw * 4 + 0.1];
}

/**
 * The chart's paper material. s = { t, x: spill mark 0-1, line: X-to-Sitka line reveal 0-1, wind 0-1, wt (wind time),
 *   current 0-1 (the loop chevrons), ct (their travel), model 0-1 (paths reveal), modelHi (paths highlight) }
 */
function chartMaterial(s) {
  const ink = [0.12, 0.08, 0.05], grid = [0.2, 0.42, 0.72], paper = [0.88, 0.81, 0.66], land = [0.86, 0.7, 0.46], landHatch = [0.74, 0.58, 0.36], sea0 = [0.04, 0.17, 0.4];
  const windInk = [0.6, 0.8, 1.0], curInk = [1.0, 0.82, 0.3], modelInk = [0.75, 0.95, 1.0];
  // wind particles (positions advect with s.wt)
  const WP = [];
  if (s.wind > 0) for (let i = 0; i < 90; i++) {
    let x = SHEET.x0 + hash3(i, 3, 1, 0) * (SHEET.x1 - SHEET.x0), z = SHEET.z0 + hash3(i, 3, 2, 0) * (SHEET.z1 - SHEET.z0) * 0.8;
    for (let k = 0; k < 6; k++) { const w = windAt(x, z); x += w[0] * s.wt * 1.2 / 6; z += w[1] * s.wt * 1.2 / 6; }
    if (x > SHEET.x1) x -= SHEET.x1 - SHEET.x0;
    const w = windAt(x, z), l = Math.hypot(w[0], w[1]);
    WP.push([x, z, w[0] / l, w[1] / l]);
  }
  return (h) => {
    const x = h.x, z = h.z, X = h.X, Y = h.Y;
    const bt = bayer(X, Y);
    h.spec = 0.05; h.shin = 8; h.rim = 0;
    // the desk beyond the sheet: dark slate wood
    if (x < SHEET.x0 || x > SHEET.x1 || z < SHEET.z0 || z > SHEET.z1) {
      const gr = noise3(x * 0.3, 0, z * 3, 4) * 0.06;
      h.r = 0.02 + gr * 0.3; h.g = 0.07 + gr * 0.4; h.b = 0.2 + gr; h.spec = 0.3; h.shin = 30;
      return;
    }
    const isLand = landAt(x, z);
    const fib = noise3(x * 4, 0, z * 4, 9) * 0.04;
    const sea = [sea0[0] + 0.05 * clamp01(0.5 + 0.5 * Math.sin(x * 0.5 + z * 0.3)) , sea0[1] + 0.09 * clamp01(0.5 + 0.5 * Math.sin(x * 0.4 - z * 0.5)), sea0[2] + 0.12 * clamp01(0.5 + 0.5 * Math.sin(x * 0.3 + z * 0.6))];
    let c = isLand ? land : sea;
    if (isLand && ((X + Y) % 5 === 0)) c = landHatch;
    // coastline: land next to sea
    if (isLand) {
      const e = 0.13;
      if (!landAt(x + e, z) || !landAt(x - e, z) || !landAt(x, z + e) || !landAt(x, z - e)) c = ink;
    } else {
      // water lines offshore: a faint second coast line
      const e = 0.5;
      if (landAt(x + e, z) || landAt(x - e, z) || landAt(x, z + e) || landAt(x, z - e)) { if (bt > 0.55) c = [0.35, 0.6, 0.9]; }
    }
    // the 10-degree grid
    const lon = x / KX + 180, lat = 45 - z;
    const gl = Math.abs(lon / 10 - Math.round(lon / 10)) * 10 * KX, gt = Math.abs(lat / 10 - Math.round(lat / 10)) * 10;
    if ((gl < 0.06 || gt < 0.06) && c !== ink) c = mixCol(c, grid, 0.7);
    c = [c[0] + fib, c[1] + fib, c[2] + fib];
    // wind streaks
    if (s.wind > 0) {
      for (const w of WP) {
        const dx = x - w[0], dz = z - w[1];
        const a = dx * w[2] + dz * w[3], b = -dx * w[3] + dz * w[2];
        if (a > -3.0 && a < 0 && Math.abs(b) < 0.16 + (a > -0.6 ? 0.14 * (1 + a * 1.6) : 0)) { c = mixCol(c, windInk, s.wind * (0.4 + 0.6 * (1 + a / 2.2))); break; }
      }
    }
    // the current loop: chevrons travelling around the gyre
    if (s.current > 0) {
      const [d, u, L] = polyDist(GYRE_CLOSED, x, z);
      if (d < 1.4 && u < s.current + 0.001) {
        const ph = (u * L - s.ct * 4) / 2.6;
        const f = ph - Math.floor(ph);
        c = mixCol(c, [0.2, 0.5, 0.9], 0.5 * clamp01(1 - d / 1.4));   // a soft blue ribbon of current
        const chev = (d < 0.95 && Math.abs(f - 0.5 - d * 0.4) < 0.11) || d < 0.12;
        if (chev) { c = mixCol(c, curInk, 0.95); h.er = 0.55; h.eg = 0.4; h.eb = 0.08; }
      }
    }
    // the model's paths: dotted lines drawn out from the spill
    if (s.model > 0) {
      for (const pts of MODEL_PATHS) {
        const [d, u, L] = polyDist(pts, x, z);
        if (d < 0.26 && u <= s.model) {
          const dash = ((u * L) / 0.9) % 1;
          if (dash < 0.6) { c = mixCol(c, modelInk, 0.98); h.er = 0.3; h.eg = 0.4; h.eb = 0.45; }
        }
      }
    }
    // the X-to-Sitka line (where the water carried them)
    if (s.line > 0) {
      const [d, u] = polyDist([SPILL, SITKA], x, z);
      if (d < 0.2 && u <= s.line && ((u * 60) % 1) < 0.6) { c = [1, 0.95, 0.8]; h.er = 0.4; h.eg = 0.38; h.eb = 0.3; }
    }
    // the X at the spill
    if (s.x > 0) {
      const dx = x - SPILL[0], dz = z - SPILL[1], r = 1.3 * ease.outBack(clamp01(s.x));
      const d1 = Math.abs(dx - dz) / Math.SQRT2, d2 = Math.abs(dx + dz) / Math.SQRT2;
      if (Math.abs(dx) < r && Math.abs(dz) < r && (d1 < 0.22 || d2 < 0.22)) { c = [1.0, 0.22, 0.18]; h.er = 0.5; }
      const rr = Math.hypot(dx, dz);
      if (s.x > 0.5 && Math.abs(rr - 2.0) < 0.1 && bt < 0.8) c = [1.0, 0.22, 0.18];
    }
    h.r = c[0]; h.g = c[1]; h.b = c[2];
  };
}

/** A map pin: a steel needle and a round head in a toy colour, popping in with `p` 0-1. */
function pin(id, at, color, p, glow = 0) {
  const s = ease.outBack(clamp01(p));
  const map = (x, y, z) => {
    const dn = sdCapsule(x, y, z, 0, 0, 0, 0, 1.1, 0, 0.05);
    const dh = sdSphere(x, y - 1.2, z, 0.32);
    setPart(dh < dn ? 2 : 1);
    return Math.min(dn, dh);
  };
  const material = (h) => {
    if (h.part === 2) { h.r = color[0]; h.g = color[1]; h.b = color[2]; h.spec = 0.6; h.shin = 40; h.er = 0.25; h.eg = 0.22; h.eb = 0.18; if (glow > 0) { h.er = 0.5 * glow; h.eg = 0.5 * glow; h.eb = 0.45 * glow; } }
    else { h.r = 0.75; h.g = 0.75; h.b = 0.78; h.spec = 0.8; }
  };
  return sdfObject({ map, bound: [0, 0.8, 0, 1.0], origin: [at[0], (1 - s) * 2, at[1]], scale: Math.max(0.001, s) * 1.3, material, id });
}

const DESK_LIGHT = { dir: [-0.35, 0.85, 0.35], color: [1.18, 1.06, 0.88], ambSky: [0.62, 0.62, 0.66], ambGround: [0.46, 0.42, 0.38], rimDir: [0.5, 0.4, -0.7], rimColor: [1.0, 0.92, 0.78], bands: 3, shadowK: 7 };

/** Draw the chart: s = material state (see chartMaterial), plus pins [{at, color, p, glow}], figurines (bathToy poses),
 *  dots (sphereSet) and the camera. */
export function drawChart(g, { camera, s, pins = [], toys = [], spheres = [] }) {
  const objs = pins.map((q, i) => pin("pin" + i, q.at, q.color, q.p, q.glow || 0));
  for (const t of toys) objs.push(bathToy(t));
  // the lamp's pool of light: a vignette-like falloff on the sky colour beyond the desk
  render3d(g.fb, { camera, light: DESK_LIGHT, sky: () => [0.03, 0.08, 0.2], ground: groundPlane({ y: 0, material: chartMaterial(s), maxDist: 400 }), objects: objs, spheres, outline: { mul: 0.45, tint: [0.02, 0.05, 0.14] }, levels: 48 });
  bloom(g.fb, { threshold: 0.8, strength: 0.35, radius: 4 });
}

export const PIN_COLORS = [TOY_COLORS.duck.body, TOY_COLORS.beaver.body, TOY_COLORS.turtle.body, TOY_COLORS.frog.body, TOY_COLORS.duck.body, TOY_COLORS.turtle.body];

/** The 28,800 dots around the loop (sphere impostors in the four toys' colours), the first `count` of them shown. */
export function toyDots(count, { spread = 1, t = 0 } = {}) {
  const n = Math.max(0, Math.min(28800, Math.floor(count)));
  const X = new Float32Array(n), Y = new Float32Array(n), Z = new Float32Array(n), Rr = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const u = hash3(i, 31, 1, 0);
    const a = along(GYRE, u + t * 0.01);
    const off = (hash3(i, 31, 2, 0) - 0.5) * (hash3(i, 31, 5, 0) + 0.3) * 3.2 * spread, off2 = (hash3(i, 31, 3, 0) - 0.5) * 2;
    X[i] = a.p[0] - a.dir[1] * off + a.dir[0] * off2;
    Z[i] = a.p[1] + a.dir[0] * off + a.dir[1] * off2;
    Y[i] = 0.12; Rr[i] = 0.16;
  }
  const cols = TOY_KINDS.map((k) => TOY_COLORS[k].body);
  const material = (h) => { const c = cols[Math.floor(hash3(h.part, 31, 4, 0) * 4)]; h.r = c[0]; h.g = c[1]; h.b = c[2]; h.spec = 0.4; };
  return sphereSet({ n, x: X, y: Y, z: Z, r: Rr, material, outline: false, shadowOnGround: false });
}

// ---------- the chart shots, on the film's clock (t = film seconds) ----------
const pinsAt = (t, t0, dt = 0.3, glowAt = null) => FINDS.map((at, i) => ({ at, color: PIN_COLORS[i], p: (t - (t0 + i * dt)) / 0.35, glow: glowAt != null && t > glowAt + i * 0.12 ? Math.max(0, 1 - (t - glowAt - i * 0.12) * 1.5) : 0 }));
const figurine = (at, yaw, t, { mood = "happy", scale = 1.7, kind = "duck" } = {}) => ({ kind, pos: [at[0], 0, at[1]], yaw, scale, face: { mood, blink: (t % 2.4) > 2.28 ? 1 : 0, look: [0, 0.3] }, id: "fig-" + kind });

/** b5 (22.67-31.33): the X at the spill, then the finds on the coast and the line between them. */
export function chartSpill(g, t) {
  const s = { t, x: (t - 22.9) / 0.4, line: clamp01((t - 28.5) / 1.6), wind: 0, wt: 0, current: 0, ct: 0, model: 0 };
  let camera;
  if (t < 24.8) {
    const u = ease.io2(seg(t, 22.67, 24.8));
    camera = look([SPILL[0] - 3 + u * 1.5, lerp(7.5, 6.4, u), SPILL[1] + 9.5 - u * 1.5], [SPILL[0] + 0.5, 0, SPILL[1] + 1.6], 48);
  } else if (t < 27.3) {
    const u = ease.io2(seg(t, 24.8, 27.3));
    camera = look([lerp(SPILL[0] - 1.5, SPILL[0] + 2, u), lerp(6.4, 26, u), lerp(SPILL[1] + 8, SPILL[1] + 16, u)], [lerp(SPILL[0] + 0.5, SPILL[0] + 6, u), 0, lerp(SPILL[1] + 1.6, SPILL[1] - 2, u)], 48);
  } else {
    // pins pop near Sitka, then the camera swings round behind the X so the X sits low in the frame and the line runs
    // up the frame to the pins (the portrait frame fits the line lengthwise)
    const u = ease.io2(seg(t, 27.3, 28.4)), v = ease.io2(seg(t, 28.4, 31.0));
    const dx = SITKA[0] - SPILL[0], dz = SITKA[1] - SPILL[1], L = Math.hypot(dx, dz), ux = dx / L, uz = dz / L;
    const mid = [(SPILL[0] + SITKA[0]) / 2, (SPILL[1] + SITKA[1]) / 2];
    const A = { pos: [SITKA[0] - 3, 11, SITKA[1] + 9], target: [SITKA[0] - 0.5, 0, SITKA[1] + 0.5] };
    const Bc = { pos: [SPILL[0] - ux * 14, 30, SPILL[1] - uz * 14], target: [mid[0] + ux * 3, 0, mid[1] + uz * 3] };
    camera = t < 28.4 ? look(A.pos, A.target, 46) : look(lerp3(A.pos, Bc.pos, v), lerp3(A.target, Bc.target, v), 46);
    void u;
  }
  const ring = (t > 25.2 && t < 25.6) || (t > 25.65 && t < 26.05) ? 1 : 0;
  drawChart(g, { camera, s: { ...s, x: s.x + ring * 0.0 }, pins: pinsAt(t, 27.6), toys: [figurine(SPILL, -0.4, t, { mood: t < 24.8 ? "wide" : "happy" })] });
}

/** b6 (31.33-38): the whole basin; wind streaks blow across, then the current loop draws itself. */
export function chartWind(g, t) {
  const s = { t, x: 1, line: 1 - clamp01((t - 31.33) / 0.8), wind: clamp01((t - 33.3) / 0.6) * (1 - clamp01((t - 36.6) / 1.2) * 0.6), wt: Math.max(0, t - 33.3), current: clamp01((t - 35.0) / 2.2), ct: t, model: 0 };
  const u = ease.io2(seg(t, 31.33, 38));
  const camera = look([lerp(12, 6, u), lerp(44, 58, u), lerp(18, 22, u)], [lerp(12, 6, u), 0, lerp(-5, -5, u)], 46);
  drawChart(g, { camera, s, pins: pinsAt(t, -10) });
}

/** b7 (38-45.33): the model's paths run out from the spill and end on the pins; the pins light up as they arrive. */
export function chartModel(g, t) {
  const s = { t, x: 1, line: 0, wind: 0, wt: 0, current: 0.999, ct: t, model: clamp01((t - 38.5) / 3.6) };
  let camera;
  if (t < 41.6) {
    const u = ease.io2(seg(t, 38, 41.6));
    camera = look([lerp(SPILL[0] + 2, SPILL[0] + 18, u), lerp(20, 24, u), lerp(SPILL[1] + 12, SPILL[1] + 8, u)], [lerp(SPILL[0] + 5, SITKA[0] - 6, u), 0, lerp(SPILL[1] - 2, SITKA[1] + 2, u)], 46);
  } else {
    const u = ease.io2(seg(t, 41.6, 45.33));
    camera = look([lerp(SITKA[0] - 6, SITKA[0] - 3.5, u), lerp(9, 6.5, u), lerp(SITKA[1] + 10, SITKA[1] + 7, u)], [SITKA[0] - 0.5, 0, SITKA[1]], 46);
  }
  drawChart(g, { camera, s, pins: pinsAt(t, -10, 0.3, 41.9) });
}

/** b8 (45.33-52.67): the duck figurine rides the loop round the North Pacific; the camera chases it. */
export function chartLoop(g, t) {
  const s = { t, x: 1, line: 0, wind: 0, wt: 0, current: 1, ct: t, model: 0 };
  const u = ease.inOut(seg(t, 45.6, 51.4)) * 1.0 + 0.27;   // start near Sitka (0.27) and go once round
  const a = along(GYRE, u);
  const yaw = Math.atan2(a.dir[0], a.dir[1]);
  let camera;
  if (t < 48.4) {
    // the whole circle from high above (the line "turns in a giant circle"), easing down toward the figurine
    const v = ease.io2(seg(t, 46.4, 48.4));
    camera = look([lerp(7, a.p[0] + 4, v), lerp(108, 24, v), lerp(26, a.p[1] + 18, v)], [lerp(7, a.p[0], v), 0, lerp(-5, a.p[1], v)], 46);
  } else {
    const back = 10, up = 12;
    const v = ease.io2(seg(t, 48.4, 49.2));
    const chase = look([a.p[0] - a.dir[0] * back + 2, up, a.p[1] - a.dir[1] * back + 4], [a.p[0] + a.dir[0] * 3, 0, a.p[1] + a.dir[1] * 3], 50);
    camera = chase; void v;
  }
  drawChart(g, { camera, s, pins: pinsAt(t, -10), toys: [figurine(a.p, yaw, t, { scale: t < 48.4 ? 2.6 : 1.6 })] });
}

/** b9 (52.67-56.67): pull back to the whole loop as the 28,800 dots fill it. */
export function chartDots(g, t) {
  const s = { t, x: 1, line: 0, wind: 0, wt: 0, current: 1, ct: t, model: 0 };
  const u = ease.io2(seg(t, 52.67, 54.9));
  const count = 28800 * ease.out(clamp01((t - 52.87) / 1.8));
  const camera = look([lerp(SITKA[0] - 6, 7, u), lerp(14, 110, u), lerp(SITKA[1] + 10, 22, u)], [lerp(SITKA[0] - 2, 7, u), 0, lerp(SITKA[1], -5, u)], 46);
  drawChart(g, { camera, s, pins: pinsAt(t, -10), spheres: [toyDots(count, { t })] });
}
