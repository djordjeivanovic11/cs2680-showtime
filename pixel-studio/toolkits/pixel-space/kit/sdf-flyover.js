// The ground seen from an airliner's altitude at a low evening sun, for the SDF renderer (kit/sdf.js `render3d`): a ground
// plane whose material paints, in one pass, a land of three kinds and a broken cloud deck floating above it, plus the sky
// to go with it. West of a big lake: a survey grid of one-mile squares (gravel roads exactly on the grid, quarter-section
// fields of stubble gold, yellow-green, green and fallow brown, dark aspen bluffs, marsh along the shore). The lake: a flat
// sheet with a fresnel sky reflection and a sun glint path. East of it: shield country, dark spruce and countless irregular
// lakes catching the light, no grid. The cloud deck is analytic (the ray is cut at the deck's height inside the ground's
// material), so it costs no geometry: lumpy tops lit gold on their sun side and in warm grey shade on the other, with their
// shadows on the land; `cover` 0-1 opens or closes the gaps. Aerial perspective (a warm haze that thickens with distance
// and brightens toward the sun) and the far horizon band come from the same function, so ground, deck and sky meet cleanly.
//
// World units are metres; y up. Place the land with `frame: { x, z, yaw }`: local u runs east and v north from (x, z) (at yaw 0 north is world +z and east world -x, which
// the renderer's cameras show on the right), yaw turns the map (radians) so a jet's track can cross the grid diagonally. Layout (local metres): the lake's west shore wobbles
// about u = lakeU, the lake is lakeW wide, shield country beyond its east shore.
//   const land = flyoverGround({ y: 0, sun, frame: { x: 0, z: 0, yaw: 0.6 }, lakeU: 4000, lakeW: 40000, cloud: { y: 2800, cover: 0.45 } });
//   render3d(fb, { camera, light, sky: flyoverSky({ sun }), ground: land, objects: [jet] });
// The camera can sit 10 km up (35,000 ft) or 300 m up; the far plane reaches 420 km and the sky draws the band beyond it.
// `t` (s) drifts the cloud deck slowly (wind) and twinkles the glint. Pure function of its arguments: no clocks, no randomness
// (integer hashes only). Colours sit in the house grade: warm ink shadows, paper highlights, never purple.

import { groundPlane, noise3, fbm3, hash3, clamp01, smoothstep, mixCol, lodFade } from "./sdf.js";
const BAYER4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

const { abs, sqrt, min, max, floor, cos, sin, exp, pow } = Math;

const norm = (v) => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
/** A low evening sun: elevation `el` (rad) at azimuth `az` (rad, from +z toward +x). Returns a unit vector toward the sun. */
export const sunAt = (az = -1.1, el = 0.14) => [sin(az) * cos(el), sin(el), cos(az) * cos(el)];

export const FLYOVER = {
  mile: 1609.34,
  hazeColor: [0.98, 0.8, 0.55], hazeFar: [0.99, 0.86, 0.64],
  sky: { zenith: [0.36, 0.5, 0.62], mid: [0.72, 0.72, 0.66], horizon: [1.0, 0.84, 0.58] },
  fields: [[0.86, 0.72, 0.38], [0.66, 0.68, 0.32], [0.48, 0.56, 0.26], [0.62, 0.48, 0.3], [0.78, 0.66, 0.36], [0.56, 0.6, 0.3]],
  spruce: [0.16, 0.2, 0.12], bluff: [0.24, 0.32, 0.16], marsh: [0.46, 0.5, 0.3], road: [0.88, 0.8, 0.62],
  waterDeep: [0.1, 0.13, 0.14], waterSky: [0.95, 0.8, 0.56],
  cloudLit: [1.0, 0.9, 0.7], cloudGold: [1.0, 0.74, 0.42], cloudShade: [0.6, 0.5, 0.44], cloudCore: [0.82, 0.72, 0.62],
};
const F = FLYOVER;

/** The sky over the flyover land: warm haze band at the horizon, a soft blue-grey zenith, the sun's glow and disc.
 *  Below the horizon it returns the far haze (the plane ends there). */
export function flyoverSky({ sun = sunAt(), haze = 1, sunSize = 0.012, glow = 1 } = {}) {
  const s = norm(sun);
  return (dx, dy, dz) => {
    const sd = max(0, dx * s[0] + dy * s[1] + dz * s[2]);
    if (dy < 0) return mixCol(F.hazeFar, [1.0, 0.9, 0.7], pow(sd, 8) * 0.6);
    const u = clamp01(dy / 0.45);
    let c = u < 0.25 ? mixCol(F.sky.horizon, F.sky.mid, u / 0.25) : mixCol(F.sky.mid, F.sky.zenith, smoothstep(0.25, 1, u));
    c = mixCol(c, F.hazeFar, (1 - smoothstep(0, 0.05, dy)) * 0.7 * haze);
    // the sun's glow: wide warm bloom low down, a hot core, the disc
    c = mixCol(c, [1.0, 0.86, 0.58], pow(sd, 6) * 0.55 * glow);
    c = mixCol(c, [1.0, 0.95, 0.8], pow(sd, 60) * 0.8 * glow);
    if (sd > 1 - sunSize * sunSize * 0.5) c = [1.0, 0.98, 0.9];
    return c;
  };
}

/**
 * The land and the cloud deck as one ground plane. Options:
 *   y (ground height, m), sun (unit vector), frame { x, z, yaw }, lakeU, lakeW (m), seed,
 *   cloud: { y (deck top, m), cover 0-1, scale (m, the size of a cloud cell), drift [m/s east, m/s north] } | null,
 *   haze (m, the distance at which the haze is about 63% thick), t (s), maxDist (m).
 */
export function flyoverGround(o = {}) {
  const opts = { y: 0, sun: sunAt(), frame: { x: 0, z: 0, yaw: 0 }, lakeU: 4000, lakeW: 40000, seed: 11, cloud: { y: 2800, cover: 0.45, scale: 5200, drift: [6, 2] }, haze: 90000, t: 0, maxDist: 420000, ...o };
  const s = norm(opts.sun);
  // opts.colors overrides any FLYOVER colour for this ground (e.g. darker, bluer shield lakes: waterDeep, lakeSky 0-1, spruce, rock)
  const F = { ...FLYOVER, lakeSky: 0.2, rock: [0.3, 0.3, 0.22], lakeGlint: [1.0, 0.86, 0.6], ...(opts.colors || {}) };
  const fr = opts.frame, cy = cos(fr.yaw || 0), sy = sin(fr.yaw || 0);
  const sd = opts.seed;
  const cl = opts.cloud;
  const skyFn = flyoverSky({ sun: s, glow: 0.6 });
  // kit/sdf.js cameras see +x on the left looking along +z: local east (u) is world -x at yaw 0, so the map reads like a map
  const toLocal = (x, z) => { const X = x - (fr.x || 0), Z = z - (fr.z || 0); return [-X * cy + Z * sy, X * sy + Z * cy]; };
  // the shore lines wobble along v (north) at several scales
  const westShore = (v) => opts.lakeU + (fbm3(v / 18000, 0.5, 1.5, sd, 3) - 0.5) * 9000 + (noise3(v / 2600, 3.1, 0.7, sd + 1) - 0.5) * 1400;
  const eastShore = (v) => opts.lakeU + opts.lakeW + (fbm3(v / 15000, 2.5, 4.5, sd + 2, 3) - 0.5) * 12000 + (noise3(v / 2200, 1.3, 2.7, sd + 3) - 0.5) * 1800;

  /** Cloud density 0-1 at a point of the deck (world x, z); detail fades with the pixel size `px` (m). */
  function cloudDensity(x, z, px) {
    const sc = cl.scale || 5200, dr = cl.drift || [6, 2];
    const X = (x + dr[0] * opts.t) / sc, Z = (z + dr[1] * opts.t) / sc;
    let n = fbm3(X, Z, 0.37, sd + 9, 2) * 0.8;
    const k = lodFade(sc * 0.25, px);
    n += (noise3(X * 4.1, Z * 4.1, 1.7, sd + 10) - 0.5) * 0.22 * k;
    n += (noise3(X * 11, Z * 11, 2.9, sd + 11) - 0.5) * 0.08 * lodFade(sc * 0.09, px);
    return n;
  }

  function landColor(x, z, px, vx, vy, vz) {
    const [u, v] = toLocal(x, z);
    const ws = westShore(v), es = eastShore(v);
    let c;
    if (u > ws && u < es) {
      // the lake: dark water, the sky in it at grazing angles, a glint path toward the sun
      const fres = pow(1 - clamp01(vy), 5);
      const rx = -vx, ry = vy, rz = -vz;    // the view ray reflected off flat water
      // the sky in the water, with long wind streaks
      const streak = (noise3(x / 900, z / 140, 0.5, sd + 6) - 0.5) * 0.18 * lodFade(140, px);
      c = mixCol(F.waterDeep, skyFn(rx, ry, rz), clamp01(0.12 + 0.8 * fres + streak));
      const g = max(0, rx * s[0] + ry * s[1] + rz * s[2]);
      const ripple = noise3(x / 40 + opts.t * 0.3, z / 40, opts.t * 0.5, sd + 5);
      if (pow(g, 90) * (0.6 + ripple) > 0.35) c = [1.0, 0.92, 0.72];
      else c = mixCol(c, [1.0, 0.82, 0.5], pow(g, 12) * 0.5);
      // a pale shore line
      if (min(u - ws, es - u) < max(60, px * 0.8)) c = mixCol(c, [0.8, 0.72, 0.52], 0.6);
      return c;
    }
    if (u >= es) {
      // shield country: spruce, rock, and irregular lakes
      const n1 = fbm3(u / 2600, v / 2600, 0.3, sd + 20, 3);
      const n2 = noise3(u / 700, v / 700, 1.1, sd + 21);
      const lake = n1 + (n2 - 0.5) * 0.25 * lodFade(700, px);
      if (lake > 0.63) {
        const fres = pow(1 - clamp01(vy), 5);
        c = mixCol(F.waterDeep, skyFn(-vx, vy, -vz), clamp01(F.lakeSky + 0.75 * fres));
        const g = max(0, -vx * s[0] + vy * s[1] - vz * s[2]);
        c = mixCol(c, F.lakeGlint, pow(g, 20) * 0.7);
        // opt-in (colors.lakeSheen 0-1): a broad sun sheen on the lakes toward the sun, so they read as water from high up
        if (F.lakeSheen) c = mixCol(c, F.lakeGlint, pow(g, 3) * F.lakeSheen * (0.7 + 0.6 * noise3(u / 120, v / 120, opts.t * 0.2, sd + 7) * lodFade(120, px)));
        // a lit far shore on the sun side of each lake (a thin gold glint where the water meets the rock)
        if (lake < 0.652 && F.shoreGlint) c = mixCol(c, F.lakeGlint, F.landDither ? 0.85 : F.shoreGlint);
        return c;
      }
      c = F.spruce;
      const r = noise3(u / 300, v / 300, 2.2, sd + 22);
      if (F.landDither) {
        // opt-in: spruce, sunlit forest and ochre rock mixed by an ordered (Bayer 4x4) dither at the pixel's footprint, so the
        // land reads as textured country, never thresholded camouflage blobs
        const q = max(px, 1), th = (BAYER4[(floor(v / q) & 3) * 4 + (floor(u / q) & 3)] + 0.5) / 16;
        const kr = clamp01((r - 0.42) * 2.2) * lodFade(300, px), kf = clamp01((noise3(u / 140, v / 140, 3.4, sd + 23) - 0.35) * 2) * lodFade(140, px);
        c = kf > th ? (F.forestLit || mixCol(F.spruce, F.rock, 0.45)) : F.spruce;
        if (kr > th * 0.9 + 0.05) c = F.rock;
        return mixCol(c, F.lakeGlint, clamp01((lake - 0.6) * 18) * (F.shoreGlint || 0) * 0.4);
      }
      c = mixCol(c, F.rock, clamp01((r - 0.6) * 2.5) * lodFade(300, px));
      return mixCol(c, [0.24, 0.26, 0.16], clamp01((0.63 - lake) * 2) * 0.3);
    }
    // the survey grid: fields by quarter section, roads on the mile lines
    const m = F.mile, q = m * 0.5;
    const iu = floor(u / q), iv = floor(v / q);
    const h = hash3(iu, iv, 3, sd);
    c = F.fields[floor(h * F.fields.length)];
    // plough lines inside a field (only when big enough to see)
    const k = lodFade(q * 0.06, px);
    if (k > 0) {
      const dir = hash3(iu, iv, 4, sd) > 0.5 ? u : v;
      const st = abs(((dir / (q * 0.06)) % 1 + 1) % 1 - 0.5);
      if (st > 0.42) c = mixCol(c, mixCol(c, [0.3, 0.24, 0.14], 0.35), k);
    }
    // bluffs and marsh
    const b = noise3(u / 900, v / 900, 4.4, sd + 30) + (noise3(u / 250, v / 250, 5.5, sd + 31) - 0.5) * 0.3 * lodFade(250, px);
    if (b > 0.72) c = F.bluff;
    if (ws - u < 3500 && noise3(u / 1200, v / 1200, 6.6, sd + 32) > 0.5) c = mixCol(c, F.marsh, 0.7);
    // roads: gravel lines exactly on the grid
    const du = abs(((u / m) % 1 + 1) % 1 - 0.5) * m, dv = abs(((v / m) % 1 + 1) % 1 - 0.5) * m;
    const rw = max(9, px * 0.55), fade = lodFade(m * 0.25, px);
    if ((m * 0.5 - du < rw || m * 0.5 - dv < rw) && fade > 0) c = mixCol(c, F.road, 0.75 * fade);
    // the farther, the softer the patchwork
    return mixCol(c, [0.72, 0.64, 0.4], 1 - lodFade(q * 0.5, px));
  }

  const material = (h) => {
    const t = h.t, px = h.px;
    const camX = h.x + h.vx * t, camY = h.y + h.vy * t, camZ = h.z + h.vz * t;
    let c, dist = t;
    let inCloud = false;
    if (cl && camY > cl.y && cl.y > opts.y) {
      // cut the ray at the deck: f in (0, 1) along camera -> ground hit
      const f = (camY - cl.y) / (camY - h.y);
      const px2 = px * f;
      const cx = camX + (h.x - camX) * f, cz = camZ + (h.z - camZ) * f;
      const dn = cloudDensity(cx, cz, px2);
      const th = 1 - (cl.cover ?? 0.45) * 0.9 - 0.12;
      if (dn > th) {
        inCloud = true;
        dist = t * f;
        // light the lumpy top: the density gradient toward the sun's azimuth
        const e = (cl.scale || 5200) * 0.08;
        const ds = cloudDensity(cx + s[0] * e, cz + s[2] * e, px2) - dn;
        const lit = clamp01(0.55 - ds * 9);
        const core = clamp01((dn - th) * 6);
        c = mixCol(F.cloudShade, F.cloudLit, lit);
        c = mixCol(c, F.cloudGold, clamp01(lit - 0.55) * 1.4);
        c = mixCol(c, F.cloudCore, (1 - core) * 0.25);
        if (dn - th < 0.015) c = mixCol(c, F.cloudGold, 0.5);     // thin bright edges
      }
    }
    if (!inCloud) {
      c = landColor(h.x, h.z, px, h.vx, h.vy, h.vz);
      // sun lighting of the flat land (a low sun: the land is darker than the clouds) and the clouds' shadows
      c = [c[0] * (0.72 + 0.25 * s[1] * 3), c[1] * (0.7 + 0.22 * s[1] * 3), c[2] * (0.66 + 0.2 * s[1] * 3)];
      if (cl && cl.y > opts.y) {
        const k = (cl.y - h.y) / max(0.05, s[1]);
        const shx = h.x + s[0] * k, shz = h.z + s[2] * k;
        const dn = cloudDensity(shx, shz, px * 2);
        const th = 1 - (cl.cover ?? 0.45) * 0.9 - 0.12;
        const sh = smoothstep(th - 0.04, th + 0.04, dn);
        c = mixCol(c, [c[0] * 0.45, c[1] * 0.42, c[2] * 0.4], sh * 0.85);
      }
    }
    // aerial perspective: warm haze, brighter toward the sun
    const toward = max(0, -h.vx * s[0] - h.vy * s[1] - h.vz * s[2]);
    const hz = 1 - exp(-dist / opts.haze);
    const hc = mixCol(F.hazeColor, [1.0, 0.9, 0.7], pow(toward, 4) * 0.7);
    c = mixCol(c, hc, clamp01(hz * 1.05));
    h.r = c[0]; h.g = c[1]; h.b = c[2];
    h.unlit = 1; h.ao = 1; h.outlineMul = 0;
  };
  return groundPlane({ y: opts.y, maxDist: opts.maxDist, material });
}

/** The key light that matches a flyover at sun `sun`: warm low key, warm ambient (house grade). */
export function flyoverLight(sun = sunAt()) {
  return { dir: norm(sun), color: [1.55, 1.22, 0.8], ambSky: [0.55, 0.52, 0.5], ambGround: [0.5, 0.4, 0.28], rimDir: [-sun[0], 0.3, -sun[2]], rimColor: [1.0, 0.82, 0.55], shadowK: 8, bands: 3, dither: 0.55 };
}

export const meta = [
  { name: "sdfFlyover.flyoverGround", tags: ["3d", "sdf", "ground", "landscape", "aerial", "altitude", "prairie", "lake", "clouds", "evening"],
    params: { y: "m", sun: "unit vector (sunAt(az, el))", frame: "{x, z, yaw}", lakeU: "m (west shore)", lakeW: "m", cloud: "{y, cover 0-1, scale m, drift [m/s, m/s]} | null", haze: "m", t: "s (cloud drift, glint)", seed: "int" },
    note: "the land from an airliner at a low sun: survey-grid farmland with mile roads, a big lake with glint, shield forest with countless lakes, an analytic broken cloud deck with gold tops and shadows, warm aerial haze; pair with flyoverSky and flyoverLight" },
  { name: "sdfFlyover.flyoverSky", tags: ["3d", "sky", "evening", "haze"], params: { sun: "unit vector", haze: "0-1", sunSize: "rad", glow: "0-1" }, note: "warm horizon haze, blue-grey zenith, sun glow and disc; the far haze below the horizon" },
];
