// An open sea for the SDF renderer (kit/sdf.js): a flat ground plane whose material shades a moving wave field (normals from
// a sum of travelling waves with deep-water speeds), so the water reads as rolling swell with banded light, white caps,
// wind streaks, sky reflection and sun or lightning glints, at almost no cost. The same field gives a floating object's
// height and tilt (seaHeight, seaTilt), so toys, buoys and boats ride the waves they are drawn on.
//
// Units: metres, y up, the still waterline at y = 0. Waves travel along `dir` (radians around y; 0 = toward -z, away from
// a camera looking along -z).
//
// sea = { t (s), amp (m, the biggest wave's height), len (m, its length), chop 0-1 (steeper, more white caps), dir (rad),
//         seed, storm 0-1 (foam and streaks), palette: { deep, mid, light, foam, sky, glint }, light: [x,y,z] (towards the
//         key light), flash 0-1 (a lightning flash lights everything), floaters: [[x, z, r], ...] (wet rings and foam
//         around floating things), shore: null | { z, slope } (beach: sand beyond the line z, see seaPlane) }
// Exports seaHeight(x, z, sea), seaTilt(x, z, sea, size), seaPlane(sea) -> groundPlane, SEA_PALETTES.
// Pure functions: no clocks, no randomness except integer hashes.

import { groundPlane, sdfObject, clamp01, mix, mixCol, smoothstep, noise3, fbm3, hash3 } from "./sdf.js";
import { BAYER8 } from "../runtime/bayer.js";

const { sin, cos, sqrt, abs, max, min, pow, PI, floor } = Math;

/** Named palettes for the water (0-1 rgb): slate storm, overcast grey, cold bright day, sunny calm. */
export const SEA_PALETTES = {
  storm: { deep: [0.05, 0.07, 0.1], mid: [0.13, 0.18, 0.22], light: [0.3, 0.38, 0.43], foam: [0.86, 0.9, 0.93], sky: [0.26, 0.31, 0.36], glint: [0.9, 0.95, 1.0] },
  overcast: { deep: [0.14, 0.2, 0.25], mid: [0.27, 0.35, 0.4], light: [0.5, 0.58, 0.62], foam: [0.92, 0.94, 0.95], sky: [0.66, 0.7, 0.72], glint: [1, 1, 1] },
  cold: { deep: [0.1, 0.22, 0.3], mid: [0.2, 0.38, 0.46], light: [0.45, 0.62, 0.68], foam: [0.95, 0.97, 0.98], sky: [0.75, 0.84, 0.9], glint: [1, 1, 1] },
  sunny: { deep: [0.08, 0.2, 0.32], mid: [0.16, 0.36, 0.5], light: [0.38, 0.6, 0.72], foam: [0.98, 0.97, 0.92], sky: [0.82, 0.86, 0.85], glint: [1.0, 0.95, 0.8] },
};

// the wave set: relative wavelength, amplitude, angle offset (rad), phase
const WAVES = [
  [1.0, 1.0, 0.0, 0.0], [0.61, 0.55, 0.42, 1.7], [0.37, 0.34, -0.55, 3.1], [0.23, 0.2, 0.9, 4.4], [0.14, 0.12, -1.1, 0.6], [0.083, 0.07, 0.25, 2.2],
];

function eachWave(sea, px, fn) {
  const L = sea.len ?? 30, A = (sea.amp ?? 1.5) * 0.5, dir = sea.dir ?? 0, t = sea.t ?? 0, s = (sea.seed ?? 1) * 1.37;
  for (let i = 0; i < WAVES.length; i++) {
    const w = WAVES[i];
    const lam = L * w[0];
    // fade waves shorter than ~6 px at this distance (no shimmer)
    const lod = px > 0 ? clamp01((lam / px - 6) / 10) : 1;
    if (lod <= 0) continue;
    const k = (2 * PI) / lam, om = sqrt(9.81 * k);
    const a = dir + w[2], dx = sin(a), dz = -cos(a);
    fn(k * dx, k * dz, A * w[1] * lod, om * t + w[3] + s * (i + 1), k);
  }
}

/** The water height (m) at (x, z). */
export function seaHeight(x, z, sea) {
  let y = 0;
  const chop = sea.chop ?? 0.4;
  eachWave(sea, 0, (kx, kz, a, ph) => {
    const th = kx * x + kz * z - ph;
    // sharpened crests: a touch of the second harmonic
    y += a * (sin(th) + chop * 0.35 * (1 - cos(2 * th)) * 0.5);
  });
  return y;
}

/** The tilt of a floater of size `size` (m) at (x, z): { pitch, roll, y } (pitch about x, roll about z). */
export function seaTilt(x, z, sea, size = 1) {
  const e = size * 0.5;
  const hN = seaHeight(x, z - e, sea), hS = seaHeight(x, z + e, sea), hE = seaHeight(x + e, z, sea), hW = seaHeight(x - e, z, sea);
  return { y: (hN + hS + hE + hW) * 0.25, pitch: Math.atan2(hS - hN, 2 * e), roll: Math.atan2(hW - hE, 2 * e) };
}

function slope(x, z, sea, px) {
  let gx = 0, gz = 0, hgt = 0, steep = 0;
  const chop = sea.chop ?? 0.4;
  eachWave(sea, px, (kx, kz, a, ph, k) => {
    const th = kx * x + kz * z - ph;
    const c = cos(th) + chop * 0.35 * sin(2 * th);
    gx += a * kx * c; gz += a * kz * c;
    hgt += a * sin(th);
    const pk = 0.5 + 0.5 * sin(th);
    steep += a * k * pk * pk * pk * pk;
  });
  return [gx, gz, hgt, steep];
}

const bayer = (X, Y) => BAYER8[(Y & 7) * 8 + (X & 7)] / 64;

/**
 * The sea as a ground plane (unlit: the material lights the waves itself, in bands with ordered dither).
 * With `shore`, points with z > shore.z (toward the camera side when shore.z is set) become a beach: wet sand with a
 * running wash line, then dry sand; `sand` colours come from sea.palette.sand / sea.palette.wet.
 */
export function seaPlane(sea = {}, { y = 0 } = {}) {
  return groundPlane({ y, material: seaMaterial(sea), maxDist: sea.maxDist ?? 2000, outline: false });
}

/**
 * The near sea as a real wave surface (an SDF heightfield), so floaters sit in the swell and crests stand against the
 * sky: a disc of `radius` m around `center` [x, z] whose waves fade at its rim to the level `base`, where a flat
 * seaPlane(sea, { y: base }) carries on to the horizon. Put base below the troughs (about -0.7 * amp) so the plane never
 * covers the near water.
 */
export function seaSurface(sea = {}, { center = [0, 0], radius = 40, k = 0.5, base = 0 } = {}) {
  const cx = center[0], cz = center[1];
  const amp = sea.amp ?? 1.5;
  const map = (x, y, z) => {
    const r = sqrt(x * x + z * z);
    const f = 1 - smoothstep(radius * 0.55, radius * 0.95, r);
    const hgt = f > 0 ? seaHeight(x + cx, z + cz, sea) * f + base * (1 - f) : base;
    return max((y - hgt) * k, r - radius, -(y + amp * 2));
  };
  return sdfObject({ map, bound: [0, 0, 0, sqrt(radius * radius + amp * amp * 4)], origin: [cx, 0, cz], scale: 1, material: seaMaterial(sea), castShadow: false, ao: false, outline: false, id: "sea-surface" });
}

/** The sea's unlit material (shared by seaPlane and seaSurface). */
export function seaMaterial(sea = {}) {
  const P = { ...SEA_PALETTES.storm, ...(typeof sea.palette === "string" ? SEA_PALETTES[sea.palette] : sea.palette || {}) };
  const Lr = sea.light || [0.3, 0.7, -0.6];
  const ll = sqrt(Lr[0] ** 2 + Lr[1] ** 2 + Lr[2] ** 2);
  const L = [Lr[0] / ll, Lr[1] / ll, Lr[2] / ll];
  const storm = sea.storm ?? 0.5, flash = sea.flash || 0, t = sea.t ?? 0;
  const fl = sea.floaters || [];
  const shore = sea.shore || null;
  const material = (h) => {
    const x = h.x, z = h.z, X = h.X, Y = h.Y;
    h.unlit = 1; h.outlineMul = 0;
    const bt = bayer(X, Y);
    // the beach
    if (shore) {
      const wash = shore.z + (shore.wash ?? 1.2) * (0.5 + 0.5 * sin(t * (shore.speed ?? 1.1) + x * 0.07)) + noise3(x * 0.3, 0, z * 0.1, 9) * 0.6;
      if (z > wash) {
        const dry = smoothstep(wash + 0.8, wash + 5, z);
        const sand = P.sand || [0.74, 0.7, 0.62], wet = P.wet || [0.42, 0.42, 0.4];
        let c = mixCol(wet, sand, dry);
        const n = noise3(x * 1.7, 0, z * 1.7, 4) * 0.08 + noise3(x * 9, 0, z * 9, 2) * 0.05;
        c = [c[0] + n, c[1] + n, c[2] + n];
        // the foam lip at the wash line and a glassy sheen on wet sand
        if (z - wash < 0.35 + bt * 0.3) c = mixCol(c, P.foam, 0.85);
        else if (dry < 0.3 && ((X + Y * 3) & 7) === 0 && bt > 0.5) c = mixCol(c, P.sky, 0.6);
        // pebbles and kelp
        const pfx = x * 14 - floor(x * 14) - 0.5, pfz = z * 14 - floor(z * 14) - 0.5;
        const p = pfx * pfx + pfz * pfz < 0.12 ? floor(hash3(floor(x * 14), floor(z * 14), 0, 17) * 256) : 255;
        if (p < 7) c = [c[0] * 0.6, c[1] * 0.58, c[2] * 0.56];
        else if (p < 9 && dry > 0.2) c = [c[0] * 1.12, c[1] * 1.1, c[2] * 1.06];
        if (dry > 0.3 && noise3(x * 1.6, 0, z * 1.6, 23) > 0.8 && bt > 0.5) c = [0.32, 0.34, 0.2];
        const k = 1 + flash * 0.6;
        h.r = c[0] * k; h.g = c[1] * k; h.b = c[2] * k;
        return;
      }
    }
    const [gx, gz, hgt, steep] = slope(x, z, sea, h.px);
    let nx = -gx, ny = 1, nz = -gz;
    const nl = sqrt(nx * nx + ny * ny + nz * nz); nx /= nl; ny /= nl; nz /= nl;
    const ndl = nx * L[0] + ny * L[1] + nz * L[2];
    const ndv = clamp01(nx * h.vx + ny * h.vy + nz * h.vz);
    // body colour: deep in troughs and away from the light, lighter on lit faces and crests
    const amp = (sea.amp ?? 1.5) * 0.5;
    let lum = 0.5 * clamp01(ndl * 1.4 + 0.25) + 0.35 * clamp01(hgt / (amp * 1.4) * 0.5 + 0.5);
    const fres = pow(1 - ndv, 3);
    lum = clamp01(lum + fres * 0.25);
    const q = clamp01(floor(lum * 4 + bt * 0.9) / 4);
    let c = q < 0.5 ? mixCol(P.deep, P.mid, q * 2) : mixCol(P.mid, P.light, (q - 0.5) * 2);
    // sky reflection at grazing angles
    if (fres > 0.6 + bt * 0.25) c = mixCol(c, P.sky, 0.35);
    // white caps on the steep crests, broken by noise; wind streaks of foam along the wave direction
    const dir = sea.dir ?? 0;
    const along = x * sin(dir) - z * cos(dir), across = x * cos(dir) + z * sin(dir);
    const nn = noise3(x * 0.35, t * 0.2, z * 0.35, 5);
    const crest = steep * 1.6 + nn * 0.22 - (0.98 - 0.22 * storm);
    // break long crests into patches (real white caps come and go along a crest)
    const brk = noise3(x * 0.75 + 3, t * 0.3, z * 0.75, 7) * 0.6 + noise3(x * 0.2, t * 0.1, z * 0.2, 8) * 0.4;
    const farK = clamp01((h.px - 0.06) / 0.2);
    if (crest > bt * 0.35 + farK * 0.5 && brk > 0.5 + farK * 0.3) c = mixCol(c, P.foam, clamp01(0.6 + crest * 2));
    // floaters: a dark wet ring and a little foam collar
    for (let i = 0; i < fl.length; i++) {
      const f = fl[i];
      const d = sqrt((x - f[0]) ** 2 + (z - f[1]) ** 2) / f[2];
      if (d < 1.0) c = mixCol(c, P.deep, 0.45 * (1 - d));
      else if (d < 1.18 && bt < 0.3 && (sea.collar ?? 0) > 0) c = mixCol(c, P.foam, 0.5);
    }
    // glints of the key light
    const hx = L[0] + h.vx, hy = L[1] + h.vy, hz = L[2] + h.vz;
    const hl = sqrt(hx * hx + hy * hy + hz * hz) || 1;
    const sp = pow(max(0, (nx * hx + ny * hy + nz * hz) / hl), 520);
    const gl = sea.glint ?? 1;
    if (gl > 0 && sp > 1 - 0.55 * gl + bt * 0.5 * gl) c = mixCol(c, P.glint, 0.9);
    const k = 1 + flash * 0.45;
    h.r = c[0] * k + flash * 0.05; h.g = c[1] * k + flash * 0.06; h.b = c[2] * k + flash * 0.08;
  };
  return material;
}

export const meta = [
  { name: "sdfSea.seaPlane", tags: ["3d", "sdf", "sea", "ocean", "water", "waves", "storm", "beach", "shore"],
    params: { t: "s", amp: "m", len: "m", chop: "0-1", dir: "rad", storm: "0-1", palette: "storm|overcast|cold|sunny or {deep,mid,light,foam,sky,glint,sand,wet}", flash: "0-1", glint: "0-1", floaters: "[[x,z,r]]", collar: "0|1", shore: "{z, wash, speed}" },
    note: "open sea as a shaded ground plane: rolling swell in bands, white caps, wind streaks, glints, lightning flash; optional beach with a running wash" },
  { name: "sdfSea.seaHeight", tags: ["sea", "float", "bob"], params: { x: "m", z: "m", sea: "{...}" }, note: "water height under a floater (and seaTilt for its pitch and roll)" },
];
