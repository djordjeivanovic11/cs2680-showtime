// Planets, stars and suns for render3d (kit/sdf.js) scenes in space: a lit planet ball with a surface look (cratered rock, banded
// cloud deck, ice, ocean world), an optional expressive face that can sweat, shiver or glow, heat and frost on its day and night
// sides; a boiling sun ball with limb darkening; a deep-space star sky that keeps its stars at one pixel at any lens; screen
// projection helpers and 2D halos, rays and squiggles drawn on the finished framebuffer.
//
// Units are the scene's own (a planet's radius r is whatever the scene chooses). Every function is a pure function of its
// arguments (t in seconds, integer seeds); nothing reads a clock.
//
//   const sky = starSky({ pxAngle: fovRad / H });
//   const balls = [sunBall({ pos, r: 7, t }), planetBall({ pos, r: 1.5, look: "rock", sunDir, face: { mood: "smug" }, t })];
//   render3d(g.fb, { camera, light, sky, spheres: balls, outline: { mul: 0.35, tint: [0.1, 0.05, 0.04] } });
//   halo(g.fb, camera, pos, r, { color: [1, 0.8, 0.4], width: 6, sunDir });
import { sphereSet, faceLayer, makeCamera, fbm3, noise3, hash3, clamp01, mix, mixCol, smoothstep } from "./sdf.js";

const { sqrt, abs, floor, sin, cos, atan2, asin, PI, max, min, exp } = Math;
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const nrm = (a) => { const l = sqrt(dot(a, a)) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

/** Surface looks: base colours (0-1) and texture settings. A film may pass its own `colors` to recolour any look. */
export const LOOKS = {
  // Mercury, the Moon: warm grey dust, darker plains, bright young crater rims and rays
  rock: { base: [0.62, 0.57, 0.52], dark: [0.38, 0.34, 0.31], bright: [0.86, 0.82, 0.76], craters: 1, bands: 0 },
  // Venus: a sulfur-ochre cloud deck in soft latitude bands with darker chevrons
  cloud: { base: [0.93, 0.74, 0.38], dark: [0.72, 0.5, 0.22], bright: [1.0, 0.9, 0.62], craters: 0, bands: 1 },
  // an icy moon: pale blue-white with cracks
  ice: { base: [0.82, 0.88, 0.92], dark: [0.55, 0.66, 0.74], bright: [0.97, 0.99, 1.0], craters: 0.4, bands: 0 },
  // a red desert world
  desert: { base: [0.8, 0.45, 0.28], dark: [0.5, 0.25, 0.16], bright: [0.95, 0.7, 0.5], craters: 0.5, bands: 0 },
};

/** Crater field on the unit sphere point (x, y, z) at frequency f: returns { rim, bowl } 0-1 (one pass over 27 cells). */
const CR = { rim: 0, bowl: 0, ray: 0 };
function craters(x, y, z, f, seed) {
  const px = x * f, py = y * f, pz = z * f;
  const ix = floor(px), iy = floor(py), iz = floor(pz);
  let rim = 0, bowl = 0, ray = 0;
  for (let k = -1; k <= 1; k++) for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
    const cx = ix + i, cy = iy + j, cz = iz + k;
    const h = hash3(cx, cy, cz, seed);
    if (h > 0.55) continue;                                    // about half the cells hold a crater
    const ox = cx + hash3(cx, cy, cz, seed + 1), oy = cy + hash3(cx, cy, cz, seed + 2), oz = cz + hash3(cx, cy, cz, seed + 3);
    const rad = 0.18 + 0.42 * hash3(cx, cy, cz, seed + 4) ** 2;
    const d = sqrt((px - ox) ** 2 + (py - oy) ** 2 + (pz - oz) ** 2) / rad;
    if (d < 1) { bowl = max(bowl, 1 - d * d); }
    rim = max(rim, smoothstep(0.75, 0.95, d) * (1 - smoothstep(1.0, 1.25, d)));
    if (h < 0.05 && d < 4) ray = max(ray, (1 - d / 4) * (0.5 + 0.5 * sin(atan2(py - oy, px - ox) * 9 + h * 40)));
  }
  CR.rim = rim; CR.bowl = bowl; CR.ray = ray;
  return CR;
}

/**
 * A planet as a one-sphere set for render3d.
 *   pos, r: centre and radius (scene units); look: "rock" | "cloud" | "ice" | "desert" (LOOKS) or an object like a LOOKS entry
 *   spin (rad): turns the surface about `axis` (default world up); t (s) drifts cloud bands; seed: texture seed
 *   sunDir: unit vector from the planet towards its sun (for heat, frost and night glow); heat 0-1 warms and glows the day side;
 *   frost 0-1 whitens and blues the night side with sparkles; nightGlow [r,g,b] adds emission on the night side (a hot surface
 *   seen through clouds); flush 0-1 tints the whole ball ember red.
 *   face: null or { dir (unit, world: where the face looks), up, size (fraction of r, default 0.62), mood, blink, look, mouth,
 *          cheek, brow, sweat 0-1, shiver 0-1, frostBrow 0-1, iris } (moods as kit/sdf.js faceLayer: neutral, wide, worry, focus,
 *          smug, happy, scared)
 */
export function planetBall({ pos, r, look = "rock", colors = null, spin = 0, axis = [0, 1, 0], t = 0, seed = 7, sunDir = [-1, 0, 0], heat = 0, frost = 0, nightGlow = null, nightGlowVar = 0.4, flush = 0, face = null, outline = true } = {}) {
  const L = typeof look === "string" ? LOOKS[look] : look;
  const C = colors ? { ...L, ...colors } : L;
  const ax = nrm(axis);
  const sd = nrm(sunDir);
  // a frame on the axis for the spin
  const e1 = nrm(abs(ax[1]) < 0.9 ? cross(ax, [0, 1, 0]) : cross(ax, [1, 0, 0]));
  const e2 = cross(ax, e1);
  const cs = cos(spin), sn = sin(spin);
  let F = null;
  if (face) {
    const fd = nrm(face.dir || [0, 0, 1]);
    const fr = nrm(cross(face.up || [0, 1, 0], fd));         // screen right when the face looks at the camera
    const fu = cross(fd, fr);
    F = { ...face, fd, fr, fu, size: face.size ?? 0.62 };
  }
  const material = (h) => {
    const nx = h.nx, ny = h.ny, nz = h.nz;
    // local surface coordinates: rotate the normal by -spin about the axis
    const a0 = nx * ax[0] + ny * ax[1] + nz * ax[2];
    const b1 = nx * e1[0] + ny * e1[1] + nz * e1[2], b2 = nx * e2[0] + ny * e2[1] + nz * e2[2];
    const u1 = b1 * cs + b2 * sn, u2 = -b1 * sn + b2 * cs;   // (u1, a0, u2) is the point on the unit sphere in the spun frame
    let c;
    if (C.bands) {
      const lat = a0;
      const lon = atan2(u2, u1);
      const warp = fbm3(u1 * 2.2 + t * 0.03, lat * 3.1, u2 * 2.2, seed, 4);
      const band = 0.5 + 0.5 * sin(lat * 15 + warp * 6 + sin(lon * 2 + t * 0.15) * 0.8);
      const chev = smoothstep(0.55, 0.85, fbm3(lon * 1.4 - t * 0.05, abs(lat) * 5 + 0.3 * sin(lon * 3), 0.5, seed + 9, 3));
      c = mixCol(C.base, C.dark, 0.55 * band * band + 0.35 * chev);
      c = mixCol(c, C.bright, 0.45 * smoothstep(0.6, 0.9, fbm3(u1 * 6, lat * 9, u2 * 6, seed + 3, 3)));
      h.spec = 0.08; h.wrap = 0.35; h.rim = 1.4;
    } else {
      const n = fbm3(u1 * 2.5, a0 * 2.5, u2 * 2.5, seed, 4);
      c = mixCol(C.base, C.dark, smoothstep(0.42, 0.68, n));             // dark plains
      if (C.craters) {
        const k = craters(u1, a0, u2, 5, seed + 21);
        const k2 = craters(u1, a0, u2, 13, seed + 41);
        const lit = -(nx * sd[0] + ny * sd[1] + nz * sd[2]);
        c = mixCol(c, C.dark, 0.35 * C.craters * (k.bowl + 0.6 * k2.bowl));
        c = mixCol(c, C.bright, C.craters * (0.55 * k.rim + 0.4 * k2.rim + 0.5 * k.ray));
        void lit;
      }
      c = mixCol(c, C.bright, 0.18 * noise3(u1 * 30, a0 * 30, u2 * 30, seed + 5));
      h.spec = 0.05; h.wrap = 0.1; h.rim = 1.0;
    }
    const sunCos = nx * sd[0] + ny * sd[1] + nz * sd[2];          // 1 under the sun, -1 at midnight
    if (heat > 0) {
      const day = smoothstep(-0.1, 0.6, sunCos) * heat;
      c = mixCol(c, [1, 0.42, 0.18], 0.45 * day);
      h.er += 0.55 * day * day; h.eg += 0.16 * day * day; h.eb += 0.02 * day;
    }
    if (flush > 0) { c = mixCol(c, [0.95, 0.32, 0.16], 0.4 * flush); h.er += 0.22 * flush; h.eg += 0.05 * flush; }
    if (frost > 0) {
      const night = smoothstep(0.15, -0.35, sunCos) * frost;
      c = mixCol(c, [0.78, 0.9, 1.0], 0.65 * night);
      if (hash3(floor(u1 * 90), floor(a0 * 90), floor(u2 * 90), seed + 77) > 0.985 && night > 0.3) { c = [1, 1, 1]; h.eb += 0.4 * night; h.er += 0.3 * night; h.eg += 0.35 * night; }
      h.eb += 0.12 * night; h.eg += 0.06 * night;
    }
    if (nightGlow) {
      const night = smoothstep(0.1, -0.5, sunCos);
      const v = 1 - nightGlowVar + nightGlowVar * smoothstep(0.3, 0.7, fbm3(u1 * 4, a0 * 6 + t * 0.05, u2 * 4, seed + 31, 4));
      h.er += nightGlow[0] * night * v; h.eg += nightGlow[1] * night * v; h.eb += nightGlow[2] * night * v;
    }
    h.r = c[0]; h.g = c[1]; h.b = c[2];
    if (F) drawFace(h, nx, ny, nz, F, t, seed);
  };
  return sphereSet({ n: 1, x: [pos[0]], y: [pos[1]], z: [pos[2]], r: [r], material, outline, shadowOnGround: false });
}

/** The face layer on a ball: projects the normal onto the face frame and calls faceLayer; adds sweat drops and frost brows. */
function drawFace(h, nx, ny, nz, F, t, seed) {
  const front = nx * F.fd[0] + ny * F.fd[1] + nz * F.fd[2];
  if (front < 0.15) return;
  const s = F.size;
  let u = (nx * F.fr[0] + ny * F.fr[1] + nz * F.fr[2]) / s;
  let v = (nx * F.fu[0] + ny * F.fu[1] + nz * F.fu[2]) / s;
  if (F.shiver) u += F.shiver * 0.04 * sin(t * 61);
  // sweat: a few drops that slide down the brow and cheeks, each on its own seeded loop
  if (F.sweat > 0) {
    for (let k = 0; k < 5; k++) {
      const per = 1.3 + hash3(k, 3, 9, seed) * 0.9;
      const ph = (t / per + hash3(k, 5, 1, seed)) % 1;
      const dx = (hash3(k, 7, 2, seed) - 0.5) * 1.5 + (k % 2 ? 0.55 : -0.55) * (k > 2 ? 1 : 0);
      const dy = 0.55 - ph * 1.0;
      if (ph > F.sweat * 1.1) continue;
      const rx = 0.055, ry = 0.08;
      const ex = (u - dx) / rx, ey = (v - dy) / ry;
      if (ex * ex + ey * ey < 1 || (ey > 0 && ey < 1.9 && abs(ex) < 1 - ey / 1.9)) {
        h.r = 0.72; h.g = 0.92; h.b = 1.0; h.spec = 1.2; h.shin = 60; h.eb += 0.15; h.eg += 0.1;
        if (ex < -0.2 && ey > -0.1 && ey < 0.5) { h.r = 1; h.g = 1; h.b = 1; h.er += 0.3; h.eg += 0.3; h.eb += 0.3; }
        return;
      }
    }
  }
  const before = [h.r, h.g, h.b];
  const hit = faceLayer(h, u, v, { eyeX: 0.34, eyeY: 0.1, eyeW: 0.17, eyeH: 0.21, irisR: 0.75, slit: 0.55, iris: F.iris || [0.25, 0.16, 0.1], brow: F.brow ?? true, mouthY: -0.34, mouthW: 0.19, ...F });
  if (hit) { h.spec = 0.25; h.wrap = 0.4; return; }
  // a closed mouth (faceLayer draws one only for a nosed cat face): a smile, a frown, a flat line or a small "o"
  if ((F.mouth || 0) <= 0.05) {
    const mood = F.mood || "neutral", my = -0.34, mw = 0.17;
    const au = abs(u);
    if (mood === "wide") {
      const e = (u / 0.07) ** 2 + ((v - my) / 0.08) ** 2;
      if (e < 1) { h.r = 0.3; h.g = 0.06; h.b = 0.08; h.spec = 0; return; }
    } else if (au < mw) {
      const k = (au / mw) ** 2;
      const curve = mood === "happy" ? 0.09 : mood === "smug" ? 0.05 * (u > 0 ? 1.6 : 0.4) : mood === "worry" || mood === "scared" ? -0.07 : 0.0;
      const wv = my - curve * (1 - k) + curve * 0.4;
      if (abs(v - wv) < 0.028) { h.r = 0.2; h.g = 0.06; h.b = 0.07; h.spec = 0; return; }
    }
  }
  if (F.frostBrow > 0) {
    const by = 0.1 + 0.21 + 0.1;
    if (abs(abs(u) - 0.34) < 0.22 && v > by - 0.05 && v < by + 0.05 + 0.04 * noise3(u * 30, 0, 0, seed)) {
      const k = F.frostBrow; h.r = mix(before[0], 0.92, k); h.g = mix(before[1], 0.97, k); h.b = mix(before[2], 1, k); h.eb += 0.2 * k;
    }
  }
}

/** A sun as a one-sphere set: unlit, boiling granulation, limb darkening, a few dark spots; colours 0-1+ (feeds bloom). */
export function sunBall({ pos, r, t = 0, seed = 3, hot = [1.0, 0.93, 0.7], limb = [1.0, 0.5, 0.16], spots = 2 } = {}) {
  const material = (h) => {
    const mu = clamp01(h.nx * h.vx + h.ny * h.vy + h.nz * h.vz);
    const g = fbm3(h.nx * 9 + t * 0.12, h.ny * 9, h.nz * 9 - t * 0.09, seed, 3);
    const cell = smoothstep(0.35, 0.75, g);
    let c = mixCol(limb, hot, smoothstep(0.0, 0.75, mu));
    c = mixCol(c, [c[0] * 0.82, c[1] * 0.68, c[2] * 0.5], 0.5 * (1 - cell));
    for (let k = 0; k < spots; k++) {
      const sx = cos(k * 2.4 + seed + t * 0.02) * 0.5, sy = 0.25 - k * 0.3, sz = sin(k * 2.4 + seed + t * 0.02) * 0.5 + 0.6;
      const d = sqrt((h.nx - sx) ** 2 + (h.ny - sy) ** 2 + (h.nz - sz) ** 2);
      if (d < 0.07) c = mixCol(c, [0.45, 0.18, 0.06], smoothstep(0.07, 0.03, d));
    }
    h.r = c[0]; h.g = c[1]; h.b = c[2]; h.unlit = 1; h.outlineMul = 0;
    h.er = 0.25 * mu; h.eg = 0.18 * mu; h.eb = 0.06 * mu;
  };
  return sphereSet({ n: 1, x: [pos[0]], y: [pos[1]], z: [pos[2]], r: [r], material, outline: false, shadowOnGround: false });
}

/**
 * A deep-space sky: warm-ink black (never purple), one-pixel stars on a direction grid sized to the lens (pxAngle = radians a
 * pixel), a few brighter tinted ones, a faint warm dust band. Returns sky(dx, dy, dz) for render3d.
 */
export function starSky({ pxAngle = 0.002, seed = 5, density = 0.012, base = [0.045, 0.03, 0.03], dust = [0.1, 0.055, 0.04], dustAmount = 0.6, t = 0, twinkle = 1 } = {}) {
  const N = max(8, floor(1 / pxAngle));
  return (dx, dy, dz) => {
    const adx = abs(dx), ady = abs(dy), adz = abs(dz);
    let f, u, v;
    if (adx >= ady && adx >= adz) { f = dx > 0 ? 0 : 1; u = dy / adx; v = dz / adx; }
    else if (ady >= adz) { f = dy > 0 ? 2 : 3; u = dx / ady; v = dz / ady; }
    else { f = dz > 0 ? 4 : 5; u = dx / adz; v = dy / adz; }
    const cu = floor((u + 1) * N), cv = floor((v + 1) * N);
    let c = base;
    const band = exp(-((dy * 0.9 + dx * 0.4) ** 2) * 9) * (0.4 + 0.6 * fbm3(dx * 3, dy * 3, dz * 3, seed + 2, 4));
    c = mixCol(c, dust, dustAmount * band);
    const hs = hash3(cu, cv, f, seed);
    if (hs < density) {
      const b = hash3(cu, cv, f, seed + 1);
      const tw = twinkle ? 0.75 + 0.25 * sin(t * (2 + 3 * b) + hs * 900) : 1;
      const lum = (0.35 + 0.65 * b * b) * tw;
      const tintK = hash3(cu, cv, f, seed + 2);
      const tc = tintK < 0.2 ? [1, 0.78, 0.6] : tintK > 0.9 ? [0.8, 0.88, 1] : [1, 0.96, 0.9];
      c = mixCol(c, tc, lum);
    }
    return c;
  };
}

/** Project a world point with a render3d camera onto a W x H framebuffer: { x, y, depth, scale } (scale = px per world unit there) or null behind. */
export function projectPoint(camera, W, H, p) {
  const C = makeCamera(camera, W, H);
  const dx = p[0] - C.px, dy = p[1] - C.py, dz = p[2] - C.pz;
  const z = dx * C.fx + dy * C.fy + dz * C.fz;
  if (z <= 1e-6) return null;
  const x = dx * C.rx + dy * C.ry + dz * C.rz, y = dx * C.ux + dy * C.uy + dz * C.uz;
  const f = H / 2 / C.tanH;
  return { x: W / 2 + (x / z) * f, y: H / 2 - (y / z) * f, depth: z, scale: f / z };
}

const rd = (p) => [p & 255, (p >>> 8) & 255, (p >>> 16) & 255];
const wr = (fb, i, r, g, b) => { fb.data[i] = (0xff000000 | (min(255, max(0, b | 0)) << 16) | (min(255, max(0, g | 0)) << 8) | min(255, max(0, r | 0))) >>> 0; };
const B4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

/**
 * A banded atmospheric halo round a planet's limb, drawn additively on the finished frame (after render3d): brighter on the sun
 * side when sunDir is given. color 0-1, width in px, strength 0-1+, levels: the number of bands (pixel-art steps, dithered).
 */
export function halo(fb, camera, pos, r, { color = [1, 0.8, 0.45], width = 6, strength = 0.8, sunDir = null, levels = 5, inner = 0.35 } = {}) {
  const P = projectPoint(camera, fb.w, fb.h, pos);
  if (!P) return;
  const R = r * P.scale;
  const x0 = max(0, floor(P.x - R - width * 4)), x1 = min(fb.w, floor(P.x + R + width * 4) + 1);
  const y0 = max(0, floor(P.y - R - width * 4)), y1 = min(fb.h, floor(P.y + R + width * 4) + 1);
  let sx = 0, sy = 0;
  if (sunDir) { const C = makeCamera(camera, fb.w, fb.h); sx = dot(sunDir, [C.rx, C.ry, C.rz]); sy = -dot(sunDir, [C.ux, C.uy, C.uz]); const l = Math.hypot(sx, sy) || 1; sx /= l; sy /= l; }
  for (let Y = y0; Y < y1; Y++) for (let X = x0; X < x1; X++) {
    const dx = X + 0.5 - P.x, dy = Y + 0.5 - P.y;
    const d = sqrt(dx * dx + dy * dy);
    const e = d - R;
    let k = e >= 0 ? exp(-e / width) : inner * exp(e / (width * 0.6));
    if (sunDir) k *= 0.35 + 0.65 * clamp01(0.5 + 0.7 * (dx * sx + dy * sy) / (d || 1));
    k *= strength;
    if (k < 0.02) continue;
    const q = floor(k * levels + B4[(Y & 3) * 4 + (X & 3)] / 16) / levels;
    if (q <= 0) continue;
    const i = Y * fb.w + X, c = rd(fb.data[i]);
    wr(fb, i, c[0] + 255 * color[0] * q, c[1] + 255 * color[1] * q, c[2] + 255 * color[2] * q);
  }
}

/**
 * A wavy ray (light or heat) from (x0, y0) to (x1, y1) on the frame, drawn as a 1-2 px pixel line with a travelling sine
 * wiggle: amp px, waves along its length, phase (rad, advance with t), color 0-1 (added, so it glows), head 0-1: draw only the
 * first `head` of the path (a ray still travelling), tail 0-1: start there (a ray that has moved on).
 */
export function squiggle(fb, x0, y0, x1, y1, { amp = 3, waves = 3, phase = 0, color = [1, 0.3, 0.15], strength = 1, thick = 1, head = 1, tail = 0 } = {}) {
  const L = Math.hypot(x1 - x0, y1 - y0);
  if (L < 1 || head <= tail) return;
  const ux = (x1 - x0) / L, uy = (y1 - y0) / L, px = -uy, py = ux;
  const n = Math.ceil(L * 2);
  for (let s = floor(n * tail); s <= n * head; s++) {
    const a = s / n;
    const w = amp * sin(a * waves * 2 * PI - phase);
    const x = x0 + ux * L * a + px * w, y = y0 + uy * L * a + py * w;
    for (let o = 0; o < thick; o++) {
      const X = floor(x + px * o), Y = floor(y + py * o);
      if (X < 0 || Y < 0 || X >= fb.w || Y >= fb.h) continue;
      const i = Y * fb.w + X, c = rd(fb.data[i]);
      const k = strength * (o === 0 ? 1 : 0.55);
      wr(fb, i, c[0] + 255 * color[0] * k, c[1] + 255 * color[1] * k, c[2] + 255 * color[2] * k);
    }
  }
}

export const meta = [
  { id: "sdf-planet.planetBall", tags: ["space", "planet", "face", "sdf"], params: { look: "rock|cloud|ice|desert", heat: "0-1", frost: "0-1", face: "{ mood, sweat, shiver }" }, note: "a lit planet ball for render3d with surface looks, heat and frost on its day and night sides and an optional face" },
  { id: "sdf-planet.sunBall", tags: ["space", "sun", "star", "sdf"], params: { r: "units", t: "s" }, note: "a boiling sun ball, unlit, limb-darkened, feeds bloom" },
  { id: "sdf-planet.starSky", tags: ["space", "sky", "stars"], params: { pxAngle: "rad/px", density: "0-1" }, note: "deep-space sky with one-pixel stars at any lens and a warm dust band" },
  { id: "sdf-planet.halo", tags: ["space", "atmosphere", "fx"], params: { width: "px", strength: "0-1" }, note: "banded atmospheric halo round a projected planet" },
  { id: "sdf-planet.squiggle", tags: ["fx", "ray", "heat", "light"], params: { amp: "px", waves: "n", phase: "rad" }, note: "a wavy travelling ray drawn on the frame (light, heat, infrared)" },
];
