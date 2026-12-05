// Under the sea for the SDF renderer (kit/sdf.js), 2026-11-13 (Why Arcade "whale-heart"): the open-water "sky" seen from
// inside the sea (bright toward the surface, deep toward the bottom, Snell's window and the sun's blur overhead), the surface
// seen from below as a rippled ceiling (bright inside the window, a dim mirror of the deep outside it), dappled caustic light
// for materials near the surface, slanted light shafts as a 2D pass on the logical canvas, and drifting marine snow and
// rising bubbles as sphere sets. One palette goes from sunlit shallows to deep water by a `depth` in metres, so a dive is one
// parameter. General: any sea film (whales, divers, wrecks, fish).
//
// Units: metres, y up, the sea surface at y = 0 (the scene is below it). Pure functions: no clocks, no randomness except
// integer hashes; time comes in as t (s).
//
// SEA_DEEP_PALETTES[name] = { surface, shallow, mid, deep, abyss, sun, shaft, snow }  (0-1 rgb)
// underwaterSky(t, { depth, pal, sun: [x,y,z] (toward the sun), shafts 0-1, seed }) -> sky(dx, dy, dz) for render3d
// waterColor(depth, pal) -> the colour of open water at that depth looking sideways (use as the fog colour)
// surfaceCeiling({ t, pal, y, depth }) -> groundPlane: the surface from below
// caustic(x, z, t, scale) -> 0..1 dappled light on anything near the surface
// godRays(fb, { t, angle, strength, beams, color, seed, fall }) -> additive slanted shafts on a finished logical frame
// marineSnow({ t, center, size, n, seed, drift, color }) -> sphereSet of drifting specks
// bubbles({ t, origin, n, rise, spread, r, seed, life }) -> sphereSet of rising bubbles
import { groundPlane, sphereSet, clamp01, mix, mixCol, smoothstep, noise3, hash3, render3d } from "./sdf.js";

const { sin, cos, sqrt, abs, max, min, exp, pow, atan2, PI, floor } = Math;

export const SEA_DEEP_PALETTES = {
  // sunlit turquoise shallows down to indigo: the light gets bluer and darker with depth, never purple-black
  tropical: { surface: [0.86, 0.99, 0.96], shallow: [0.24, 0.78, 0.8], mid: [0.12, 0.47, 0.72], deep: [0.1, 0.24, 0.52], abyss: [0.07, 0.12, 0.3], sun: [1.0, 0.98, 0.86], shaft: [0.78, 1.0, 0.95], snow: [0.82, 0.95, 0.96] },
  // a greener temperate sea (kelp coasts, cold upwelling water)
  temperate: { surface: [0.82, 0.96, 0.88], shallow: [0.22, 0.6, 0.58], mid: [0.12, 0.38, 0.5], deep: [0.07, 0.2, 0.32], abyss: [0.04, 0.1, 0.17], sun: [1.0, 0.97, 0.85], shaft: [0.75, 0.95, 0.85], snow: [0.8, 0.9, 0.86] },
};

/** Open-water colour at a depth (m), looking sideways. */
export function waterColor(depth = 0, pal = SEA_DEEP_PALETTES.tropical) {
  const d = max(0, depth);
  if (d < 25) return mixCol(pal.shallow, pal.mid, smoothstep(0, 25, d) * 0.55);
  if (d < 80) return mixCol(mixCol(pal.shallow, pal.mid, 0.55), pal.mid, smoothstep(25, 80, d));
  if (d < 180) return mixCol(pal.mid, pal.deep, smoothstep(80, 180, d));
  return mixCol(pal.deep, pal.abyss, smoothstep(180, 400, d));
}

/** The sea around the camera as a sky function: bright up toward the surface, deep below, the sun's blur and shafts. */
export function underwaterSky(t = 0, { depth = 10, pal = SEA_DEEP_PALETTES.tropical, sun = [0.25, 1, 0.15], shafts = 0.6, seed = 3 } = {}) {
  const sl = sqrt(sun[0] ** 2 + sun[1] ** 2 + sun[2] ** 2), S = [sun[0] / sl, sun[1] / sl, sun[2] / sl];
  const horizon = waterColor(depth, pal), below = waterColor(depth + 120, pal);
  const lightK = exp(-max(0, depth) / 70);           // how much daylight is left
  const upCol = mixCol(horizon, pal.surface, 0.9 * lightK + 0.1);
  const azSun = atan2(S[2], S[0]);
  return (dx, dy, dz) => {
    let c;
    if (dy >= 0) {
      const u = smoothstep(0.0, 0.95, dy);
      c = mixCol(horizon, upCol, u * u);
      // Snell's window: the whole sky squeezed into a cone of about 97 degrees overhead, with a soft rim
      const win = smoothstep(0.6, 0.72, dy) * lightK;
      c = mixCol(c, mixCol(upCol, pal.surface, 0.6), win * 0.55);
      // the sun's blur
      const cs = dx * S[0] + dy * S[1] + dz * S[2];
      const sk = pow(clamp01(cs), 40) * 1.2 + pow(clamp01(cs), 6) * 0.25;
      c = [c[0] + pal.sun[0] * sk * lightK, c[1] + pal.sun[1] * sk * lightK, c[2] + pal.sun[2] * sk * lightK];
    } else {
      const u = smoothstep(0.0, -0.9, dy);
      c = mixCol(horizon, below, u);
    }
    // shafts: slanted bands of light around the sun's azimuth, brighter looking up, gone at depth
    if (shafts > 0 && lightK > 0.02 && dy > -0.5) {
      const az = atan2(dz, dx) - azSun;
      const n = noise3(az * 9 + t * 0.05, dy * 1.5, 0.5, seed) * 0.7 + noise3(az * 23 - t * 0.08, dy * 2, 1.5, seed + 1) * 0.3;
      const k = smoothstep(0.55, 0.8, n) * shafts * lightK * (0.4 + 0.6 * smoothstep(-0.5, 0.6, dy));
      c = mixCol(c, pal.shaft, k * 0.35);
    }
    return c;
  };
}

/** Dappled caustic light (0..1) at a point near the surface: the bright net of light the waves focus. */
export function caustic(x, z, t = 0, scale = 1) {
  const s = 1.6 / scale;
  const a = sin(x * s * 1.0 + t * 0.9) + sin(z * s * 1.3 - t * 0.7) + sin((x + z) * s * 0.8 + t * 1.1);
  const b = sin(x * s * 1.7 - z * s * 0.6 - t * 1.3) + sin(z * s * 2.1 + x * s * 0.4 + t * 0.6);
  const v = abs(a / 3 + b / 4);
  return pow(clamp01(1 - v * 1.4), 3);
}

/** The surface seen from below: a bright rippled ceiling inside Snell's window, a dim mirror of the deep outside it. */
export function surfaceCeiling({ t = 0, pal = SEA_DEEP_PALETTES.tropical, y = 0, depth = 10, scale = 1 } = {}) {
  const deepMirror = waterColor(depth + 60, pal);
  const lightK = exp(-max(0, depth) / 70);
  const material = (h) => {
    // view angle: cos of the angle from straight up (the view vector points back down to the camera)
    const cu = clamp01(-h.vy);
    const inWin = smoothstep(0.6, 0.72, cu);
    const rip = noise3(h.x * 0.9 / scale + t * 0.2, h.z * 0.9 / scale, t * 0.35, 7) * 0.6 + noise3(h.x * 2.4 / scale - t * 0.3, h.z * 2.4 / scale, t * 0.5, 9) * 0.4;
    const glints = smoothstep(0.66, 0.78, rip);
    const cs = caustic(h.x, h.z, t, scale * 1.6);
    let c = mixCol(deepMirror, pal.surface, (0.35 + 0.65 * inWin) * lightK);
    c = mixCol(c, pal.shallow, (1 - inWin) * 0.35);
    const k = (glints * 0.5 + cs * 0.35) * (0.4 + 0.6 * inWin) * lightK;
    h.r = c[0] + k * pal.sun[0] * 0.5; h.g = c[1] + k * pal.sun[1] * 0.5; h.b = c[2] + k * pal.sun[2] * 0.5;
    h.unlit = 1; h.outlineMul = 0;
  };
  return groundPlane({ y, material, maxDist: 400, outline: false });
}

/** Slanted shafts of light on a finished logical frame (additive, fading downward). angle: lean in radians (+ leans right
 *  going down); beams: count; fall: 0-1 how fast they fade down the frame. */
export function godRays(fb, { t = 0, angle = 0.25, strength = 0.35, beams = 6, color = [0.78, 1.0, 0.95], seed = 5, fall = 0.75, top = 0 } = {}) {
  if (strength <= 0.001) return;
  const W = fb.w, H = fb.h, d = fb.data, ta = Math.tan(angle);
  const B = [];
  for (let i = 0; i < beams; i++) {
    const c0 = (hash3(i, seed, 1) ) * (W + H * abs(ta)) - (ta > 0 ? H * ta : 0);
    const w = 6 + (hash3(i, seed, 2) ) * 22;
    const sway = 6 + (hash3(i, seed, 3) ) * 10, sp = 0.15 + (hash3(i, seed, 4) ) * 0.25;
    const k = 0.45 + (hash3(i, seed, 5) ) * 0.55;
    B.push({ c: c0 + sin(t * sp + i * 1.7) * sway, w, k: k * (0.75 + 0.25 * sin(t * (sp * 1.6) + i)) });
  }
  const cr = color[0] * 255, cg = color[1] * 255, cb = color[2] * 255;
  for (let Y = 0; Y < H; Y++) {
    const v = (Y - top) / H;
    if (v < 0) continue;
    const vf = (1 - fall * v) * smoothstep(0, 0.06, v);
    if (vf <= 0.01) continue;
    for (let X = 0; X < W; X++) {
      const s = X - Y * ta;
      let k = 0;
      for (let i = 0; i < B.length; i++) { const u = (s - B[i].c) / B[i].w; if (u > -2.5 && u < 2.5) k += B[i].k * exp(-u * u); }
      if (k <= 0.01) continue;
      k = min(1, k) * strength * vf;
      const i = Y * W + X, p = d[i];
      const r = p & 255, g = (p >>> 8) & 255, b = (p >>> 16) & 255;
      d[i] = (0xff000000 | (min(255, Math.round(b + (cb - b * 0.5) * k * 0.6)) << 16) | (min(255, Math.round(g + (cg - g * 0.5) * k * 0.6)) << 8) | min(255, Math.round(r + (cr - r * 0.5) * k * 0.6))) >>> 0;
    }
  }
}

const rnd = (i, s, k) => hash3(i, s, k);

/** Drifting specks of marine snow in a box (size [x,y,z], metres) around `center`; they wrap so the field never empties. */
export function marineSnow({ t = 0, center = [0, -10, 0], size = [20, 14, 20], n = 140, seed = 11, drift = [0.05, -0.08, 0.03], r = 0.025, color = [0.82, 0.95, 0.96] } = {}) {
  const X = new Float64Array(n), Y = new Float64Array(n), Z = new Float64Array(n), R = new Float64Array(n);
  const wrap = (v, s) => v - s * floor(v / s + 0.5);
  for (let i = 0; i < n; i++) {
    X[i] = center[0] + wrap(rnd(i, seed, 1) * size[0] + drift[0] * t + sin(t * 0.3 + i) * 0.1, size[0]);
    Y[i] = center[1] + wrap(rnd(i, seed, 2) * size[1] + drift[1] * t, size[1]);
    Z[i] = center[2] + wrap(rnd(i, seed, 3) * size[2] + drift[2] * t + cos(t * 0.25 + i) * 0.1, size[2]);
    R[i] = r * (0.6 + rnd(i, seed, 4) * 0.9);
  }
  const material = (h) => { h.r = color[0]; h.g = color[1]; h.b = color[2]; h.unlit = 1; h.outlineMul = 0; };
  return sphereSet({ n, x: X, y: Y, z: Z, r: R, material, outline: false, shadowOnGround: false });
}

/** Bubbles rising from `origin` (a burst at t = 0 that keeps rising; each lives `life` s and spreads as it rises). */
export function bubbles({ t = 0, origin = [0, -5, 0], n = 40, rise = 1.2, spread = 0.8, r = 0.05, seed = 21, life = 6, surface = 0, color = [0.9, 1.0, 1.0] } = {}) {
  const X = [], Y = [], Z = [], R = [];
  for (let i = 0; i < n; i++) {
    const t0 = rnd(i, seed, 1) * life * 0.4;
    const age = t - t0;
    if (age < 0 || age > life) continue;
    const rr = r * (0.5 + rnd(i, seed, 2) * 1.2);
    const up = rise * (0.7 + rnd(i, seed, 3) * 0.6) * age * (1 + rr * 3);
    const y = origin[1] + up;
    if (y > surface - rr) continue;
    const a = rnd(i, seed, 4) * PI * 2, sp = spread * (0.2 + rnd(i, seed, 5)) * min(1, age * 0.6);
    X.push(origin[0] + cos(a) * sp + sin(age * 5 + i) * rr * 2); Y.push(y); Z.push(origin[2] + sin(a) * sp + cos(age * 4.3 + i) * rr * 2); R.push(rr);
  }
  const material = (h) => {
    const ndv = clamp01(h.nx * h.vx + h.ny * h.vy + h.nz * h.vz);
    const rim = (1 - ndv) ** 2;
    h.r = mix(color[0] * 0.55, color[0], rim); h.g = mix(color[1] * 0.75, color[1], rim); h.b = mix(color[2] * 0.8, color[2], rim);
    if (ndv > 0.82 && h.nx < 0 && h.ny > 0) { h.r = 1; h.g = 1; h.b = 1; }
    h.unlit = 1; h.outlineMul = 0.6;
  };
  return sphereSet({ n: X.length, x: Float64Array.from(X), y: Float64Array.from(Y), z: Float64Array.from(Z), r: Float64Array.from(R), material, outline: true, shadowOnGround: false });
}

export const meta = [
  {
    name: "sdfUnderwater.scene", tags: ["3d", "sdf", "sea", "ocean", "underwater", "light", "sky"],
    params: { depth: "m", pal: "tropical|temperate", shafts: "0-1", t: "s" },
    demo: { w: 90, h: 160, draw: (g, t) => {
      const pal = SEA_DEEP_PALETTES.tropical;
      render3d(g.fb, { camera: { pos: [0, -6, 6], target: [0, -3, 0], fov: 60 }, light: { dir: [0.2, 1, 0.1] }, sky: underwaterSky(t, { depth: 6 }), ground: surfaceCeiling({ t, depth: 6 }), objects: [], spheres: [marineSnow({ t, center: [0, -5, 0] }), bubbles({ t: t % 6, origin: [0, -8, 0] })], fog: { color: waterColor(6, pal), density: 0.03 } });
      godRays(g.fb, { t, strength: 0.3 });
    } },
  },
];
