// 3D-to-pixel renderer: signed-distance-field raymarching (plus analytic sphere impostors and a
// ground plane) drawn as lit pixel art on the logical canvas.
//
// Why it exists: lit.js gives shaded orbs and blocks, but the
// genre leader's best shots are real perspective scenes (a tablecloth weave, a cube, a lattice, a
// cat that twists in the air) seen by a moving camera. This module renders such scenes at the
// logical resolution (360x640 for Shorts) and outputs pixel art:
//   - geometry: smooth-union SDFs (organic shapes), primitives, domain repetition, sphere impostors
//     for crowds of thousands, an analytic ground plane;
//   - a perspective camera with path moves (orbit, dolly, dive, roll);
//   - cel light: key + ambient (hemisphere) + rim + specular, soft shadows and ambient occlusion
//     marched in the SDF, all quantised into 2-4 bands whose seams are Bayer-dithered;
//   - crisp 1 px outlines from depth and normal edges, in a darkened tint of the surface;
//   - depth haze (banded), dithered depth of field, optional lit.js bloom afterwards;
//   - procedural textures (noise, voronoi, stripes, weave) and an expressive 2D face layer that can be
//     mapped onto any surface.
//
// Pure function of its arguments: no clocks, no randomness except integer hashes. Frame time at
// 360x640 is a few hundred ms.
//
// Units are whatever the scene chooses. Each SDF object has an `origin` and `scale`, so a journey
// across 10^4 in size is one scene: shading constants are measured in screen pixels (AO taps,
// shadow bias, edge thresholds), never in world units.
//
// Minimal use:
//   const scene = { camera: {pos, target, fov}, light: {...}, sky, ground, objects: [sdfObject({...})] };
//   render3d(g.fb, scene);          // writes every pixel of g.fb (full frame)
//   lit.bloom(g.fb, {...});         // optional

import { BAYER8 } from "../runtime/bayer.js";

const { sqrt, abs, min, max, floor, exp, pow, sin, cos, tan, atan2, asin, PI } = Math;

// ---------- scalar maths ----------

export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
export const mix = (a, b, u) => a + (b - a) * u;
export const smoothstep = (a, b, v) => { const u = clamp01((v - a) / (b - a)); return u * u * (3 - 2 * u); };
/** Polynomial smooth minimum: a blend of two distances with blend width k. */
export const smin = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k * 0.25; };
export const smax = (a, b, k) => -smin(-a, -b, k);

/** [r, g, b] 0-1 from "#rrggbb" or an array already in 0-1 (arrays pass through). */
export function col(c) {
  if (Array.isArray(c)) return c;
  const s = c.slice(1);
  return [parseInt(s.slice(0, 2), 16) / 255, parseInt(s.slice(2, 4), 16) / 255, parseInt(s.slice(4, 6), 16) / 255];
}
export function mixCol(a, b, u) { return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u]; }
/** u -> colour along stops [[u, colour], ...] (colours "#hex" or 0-1 arrays). */
export function ramp3(stops) {
  const s = stops.map(([u, c]) => [u, col(c)]);
  return (u) => {
    if (u <= s[0][0]) return s[0][1];
    for (let i = 1; i < s.length; i++) {
      if (u <= s[i][0]) {
        const k = (u - s[i - 1][0]) / (s[i][0] - s[i - 1][0]);
        return mixCol(s[i - 1][1], s[i][1], k);
      }
    }
    return s[s.length - 1][1];
  };
}

// ---------- noise (integer-hash value noise, deterministic) ----------

function ih(x, y, z, s) {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1103515245) ^ Math.imul(s, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}
/** Hash of three integers and a seed to [0, 1). */
export const hash3 = ih;

/** Smooth 3D value noise in [0, 1). */
export function noise3(x, y, z, s = 0) {
  const ix = floor(x), iy = floor(y), iz = floor(z);
  let fx = x - ix, fy = y - iy, fz = z - iz;
  fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy); fz = fz * fz * (3 - 2 * fz);
  const a = ih(ix, iy, iz, s), b = ih(ix + 1, iy, iz, s), c = ih(ix, iy + 1, iz, s), d = ih(ix + 1, iy + 1, iz, s);
  const e = ih(ix, iy, iz + 1, s), f = ih(ix + 1, iy, iz + 1, s), g = ih(ix, iy + 1, iz + 1, s), h = ih(ix + 1, iy + 1, iz + 1, s);
  const x1 = a + (b - a) * fx, x2 = c + (d - c) * fx, x3 = e + (f - e) * fx, x4 = g + (h - g) * fx;
  const y1 = x1 + (x2 - x1) * fy, y2 = x3 + (x4 - x3) * fy;
  return y1 + (y2 - y1) * fz;
}
/** Fractal noise, `oct` octaves, [0, 1). */
export function fbm3(x, y, z, s = 0, oct = 3) {
  let a = 0.5, sum = 0, tot = 0;
  for (let i = 0; i < oct; i++) { sum += a * noise3(x, y, z, s + i * 17); tot += a; x *= 2.03; y *= 2.03; z *= 2.03; a *= 0.5; }
  return sum / tot;
}
/** 2D cellular noise: returns F1 (distance to the nearest feature point, cell units) and the cell id hash via vor.id. */
export const vor = { id: 0, f2: 0, cx: 0, cy: 0 };
export function voronoi2(x, y, s = 0, jitter = 0.9) {
  const ix = floor(x), iy = floor(y);
  let f1 = 9, f2 = 9, id = 0, bx = 0, by = 0;
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
    const cx = ix + i, cy = iy + j;
    const px = cx + 0.5 + (ih(cx, cy, 11, s) - 0.5) * jitter;
    const py = cy + 0.5 + (ih(cx, cy, 23, s) - 0.5) * jitter;
    const d = (px - x) * (px - x) + (py - y) * (py - y);
    if (d < f1) { f2 = f1; f1 = d; id = ih(cx, cy, 5, s); bx = px; by = py; } else if (d < f2) f2 = d;
  }
  vor.id = id; vor.f2 = sqrt(f2); vor.cx = bx; vor.cy = by;
  return sqrt(f1);
}

// ---------- SDF primitives (scalar arguments, no allocation) ----------

export const sdSphere = (x, y, z, r) => sqrt(x * x + y * y + z * z) - r;
/** Capsule from a to b, radius r. */
export function sdCapsule(px, py, pz, ax, ay, az, bx, by, bz, r) {
  const pax = px - ax, pay = py - ay, paz = pz - az, bax = bx - ax, bay = by - ay, baz = bz - az;
  const h = clamp01((pax * bax + pay * bay + paz * baz) / (bax * bax + bay * bay + baz * baz + 1e-12));
  const dx = pax - bax * h, dy = pay - bay * h, dz = paz - baz * h;
  return sqrt(dx * dx + dy * dy + dz * dz) - r;
}
/** Round cone from a (radius ra) to b (radius rb): tapers, for limbs, ears, tails, fingers. */
export function sdRoundCone(px, py, pz, ax, ay, az, bx, by, bz, ra, rb) {
  const bax = bx - ax, bay = by - ay, baz = bz - az;
  const l2 = bax * bax + bay * bay + baz * baz;
  const rr = ra - rb;
  const a2 = l2 - rr * rr;
  const il2 = 1 / l2;
  const pax = px - ax, pay = py - ay, paz = pz - az;
  const y = pax * bax + pay * bay + paz * baz;
  const z = y - l2;
  const qx = pax * l2 - bax * y, qy = pay * l2 - bay * y, qz = paz * l2 - baz * y;
  const x2 = qx * qx + qy * qy + qz * qz;
  const y2 = y * y * l2;
  const z2 = z * z * l2;
  const k = (rr > 0 ? 1 : rr < 0 ? -1 : 0) * rr * rr * x2;
  if ((z > 0 ? 1 : -1) * a2 * z2 > k) return sqrt(x2 + z2) * il2 - rb;
  if ((y > 0 ? 1 : -1) * a2 * y2 < k) return sqrt(x2 + y2) * il2 - ra;
  return (sqrt(x2 * a2 * il2) + y * rr) * il2 - ra;
}
/** Ellipsoid with radii (rx, ry, rz) in its own axes (rotate the point first for a tilted one). */
export function sdEllipsoid(x, y, z, rx, ry, rz) {
  const k0 = sqrt((x / rx) ** 2 + (y / ry) ** 2 + (z / rz) ** 2);
  const k1 = sqrt((x / (rx * rx)) ** 2 + (y / (ry * ry)) ** 2 + (z / (rz * rz)) ** 2);
  return k1 < 1e-9 ? -min(rx, ry, rz) : (k0 * (k0 - 1)) / k1;
}
export function sdBox(x, y, z, hx, hy, hz) {
  const qx = abs(x) - hx, qy = abs(y) - hy, qz = abs(z) - hz;
  return sqrt(max(qx, 0) ** 2 + max(qy, 0) ** 2 + max(qz, 0) ** 2) + min(max(qx, max(qy, qz)), 0);
}
export const sdRoundBox = (x, y, z, hx, hy, hz, r) => sdBox(x, y, z, hx - r, hy - r, hz - r) - r;
/** Torus in the xz plane: major radius R, tube radius r. */
export function sdTorus(x, y, z, R, r) { const q = sqrt(x * x + z * z) - R; return sqrt(q * q + y * y) - r; }
/** Vertical cylinder (y axis), radius r, half height h. */
export function sdCylinder(x, y, z, r, h) { const dx = sqrt(x * x + z * z) - r, dy = abs(y) - h; return min(max(dx, dy), 0) + sqrt(max(dx, 0) ** 2 + max(dy, 0) ** 2); }
/** Biconcave disc (red blood cell) in the xz plane: radius R, half thickness t, dimple 0-1 (how deep the dent is). */
export function sdDisc(x, y, z, R, t, dimple = 0.55) {
  const e = sdEllipsoid(x, y, z, R, t, R);
  const Rd = R * 0.7, tc = t * (1 - dimple);
  return smax(e, -sdSphere(x, abs(y) - (tc + Rd), z, Rd), t * 0.5);
}

/** Rotate (x, y, z) about the unit axis (ax, ay, az) by angle a (Rodrigues), result in rot.x/y/z. */
export const rot = { x: 0, y: 0, z: 0 };
export function rotAxis(x, y, z, ax, ay, az, a) {
  const c = cos(a), s = sin(a), d = (ax * x + ay * y + az * z) * (1 - c);
  rot.x = x * c + (ay * z - az * y) * s + ax * d;
  rot.y = y * c + (az * x - ax * z) * s + ay * d;
  rot.z = z * c + (ax * y - ay * x) * s + az * d;
}

// ---------- the camera ----------

/**
 * A perspective camera. `fov` is the vertical field of view in degrees; `roll` rotates about the
 * view axis (radians). Helpers: orbit(), lerpCam().
 */
export function makeCamera({ pos, target, roll = 0, fov = 40, near = 1e-6 }, W, H) {
  let fx = target[0] - pos[0], fy = target[1] - pos[1], fz = target[2] - pos[2];
  const fl = sqrt(fx * fx + fy * fy + fz * fz) || 1;
  fx /= fl; fy /= fl; fz /= fl;
  // right = f x up(0,1,0)
  let rx = -fz, ry = 0, rz = fx;
  let rl = sqrt(rx * rx + rz * rz);
  if (rl < 1e-6) { rx = 1; rz = 0; rl = 1; }
  rx /= rl; rz /= rl;
  let ux = ry * fz - rz * fy, uy = rz * fx - rx * fz, uz = rx * fy - ry * fx;
  if (roll) {
    const c = cos(roll), s = sin(roll);
    const nrx = rx * c + ux * s, nry = ry * c + uy * s, nrz = rz * c + uz * s;
    const nux = ux * c - rx * s, nuy = uy * c - ry * s, nuz = uz * c - rz * s;
    rx = nrx; ry = nry; rz = nrz; ux = nux; uy = nuy; uz = nuz;
  }
  const tanH = tan((fov * PI) / 360);
  return { px: pos[0], py: pos[1], pz: pos[2], fx, fy, fz, rx, ry, rz, ux, uy, uz, tanH, pixAng: (2 * tanH) / H, near, W, H, fov };
}
/** Camera position orbiting `center` at `radius`: azimuth (rad, 0 = +z), elevation (rad above the horizon). */
export function orbit(center, radius, az, el) {
  const ce = cos(el);
  return [center[0] + radius * sin(az) * ce, center[1] + radius * sin(el), center[2] + radius * cos(az) * ce];
}

// ---------- object constructors ----------

/**
 * An SDF object.
 *   map(x, y, z) -> distance (local units; may set `partId` via setPart for textures)
 *   bound: [cx, cy, cz, r] bounding sphere in local units (everything of the object is inside)
 *   origin, scale: local -> world is  world = origin + local * scale
 *   material(h): fills the hit record h (see HIT) for the pixel
 */
export function sdfObject({ map, bound, origin = [0, 0, 0], scale = 1, material, castShadow = true, ao = true, outline = true, id = "sdf", minPx = 0.35 }) {
  return { kind: "sdf", map, bound, o: origin, s: scale, material, castShadow, ao, outline, id, minPx };
}
/** A flat ground plane at height y. */
export function groundPlane({ y = 0, material, maxDist = 400, outline = false }) { return { kind: "ground", y, material, maxDist, outline }; }
/**
 * A set of sphere impostors (crowds, particles, clouds): arrays x, y, z, r of length n. The sphere
 * index arrives as h.part, so material(h) can colour and face each one. Rendered analytically with a
 * depth buffer, so thousands cost almost nothing.
 */
export function sphereSet({ n, x, y, z, r, material, outline = true, shadowOnGround = true, shadowStrength = 0.55 }) {
  return { kind: "spheres", n, x, y, z, r, material, outline, shadowOnGround, shadowStrength };
}

/** The per-pixel hit record handed to material(h). Set the fields you care about; the rest keep defaults. */
function newHit() {
  return {
    // inputs (read only)
    x: 0, y: 0, z: 0,          // world position
    lx: 0, ly: 0, lz: 0,       // object-local position
    nx: 0, ny: 1, nz: 0,       // world normal
    vx: 0, vy: 0, vz: 1,       // unit vector towards the camera
    t: 0, px: 0,               // world distance, world size of one pixel here
    part: 0, X: 0, Y: 0,
    // outputs (material sets these)
    r: 0.7, g: 0.7, b: 0.7,    // albedo 0-1
    spec: 0, shin: 28,         // specular strength and sharpness
    rim: 1,                    // rim light multiplier
    wrap: 0,                   // light wrap (jelly, skin): lets light bleed into shade
    er: 0, eg: 0, eb: 0,       // emission added after lighting (0-1+; feeds bloom)
    unlit: 0,                  // 1 = draw albedo as is (clouds, glows, UI)
    ao: -1,                    // >= 0 overrides computed ambient occlusion
    outlineMul: -1,            // < 0 = scene default; 0 = no outline here
    bandBias: 0,               // shifts the light band up/down (fur lit more, shell darker)
  };
}

// ---------- faces ----------

/**
 * Expressive face drawn into surface coordinates (u right, v up, in units of the head's radius).
 * f = { eyeX, eyeY, eyeW, eyeH, look: [lx, ly], mood, blink 0-1, mouth 0-1 (open), mouthY, mouthW,
 *       iris: [r,g,b], irisR, slit (pupil width 0-1; small = cat slit), nose: [r,g,b] | null, noseY, brow, cheek }
 * Moods: "neutral", "wide", "worry", "focus", "smug", "happy", "scared".
 * Writes the colour into h and returns true where the face (eyes, nose, mouth, brows, cheeks) covers (u, v).
 */
export function faceLayer(h, u, v, f) {
  const au = abs(u);
  const side = u < 0 ? -1 : 1;
  const ex = f.eyeX ?? 0.4, ey = f.eyeY ?? 0.08, ew = f.eyeW ?? 0.2, eh = f.eyeH ?? 0.26;
  const mood = f.mood || "neutral";
  const blink = f.blink || 0;
  let hit = false;
  if (f.cheek) {
    const cx = (au - ex * 1.3) / 0.16, cy = (v - (ey - 0.27)) / 0.09;
    if (cx * cx + cy * cy < 1) { h.r = mix(h.r, 1, 0.5); h.g = mix(h.g, 0.45, 0.5); h.b = mix(h.b, 0.5, 0.5); hit = true; }
  }
  const dx = au - ex;
  const inner = clamp01((au - (ex - ew)) / (2 * ew)); // 0 at the inner corner .. 1 at the outer
  let top = ey + eh, bot = ey - eh;
  if (mood === "worry") top = ey + eh * (0.55 + 0.45 * (1 - inner));          // inner corners lifted, outer droop
  else if (mood === "focus") top = ey + eh * (0.5 + 0.4 * inner) - 0.03;       // inner corners pressed down
  else if (mood === "smug") { top = ey + eh * 0.1; bot = ey - eh * 0.7; }
  else if (mood === "happy") bot = ey - eh * 0.2;
  else if (mood === "wide" || mood === "scared") { top = ey + eh * 1.15; bot = ey - eh * 1.1; }
  if (blink > 0) { top = mix(top, ey - 0.02, blink); bot = mix(bot, ey - 0.03, blink); }
  const e2 = (dx / ew) ** 2 + ((v - ey) / eh) ** 2;
  if (e2 < 1.0 && v < top && v > bot) {
    if (mood === "happy") {
      const arc = ey + eh * 0.25 - 1.0 * (dx * dx) / ew;
      if (v < arc + 0.05 && v > arc - 0.05) { h.r = 0.1; h.g = 0.05; h.b = 0.12; return true; }
      return hit;
    }
    h.r = 1; h.g = 0.99; h.b = 0.95; h.spec = 0;
    const lk = f.look || [0, 0];
    const ir = (f.irisR ?? 0.8) * ew;
    const ixx = u - side * ex - lk[0] * ew * 0.3, iyy = v - ey - lk[1] * eh * 0.3;
    const iry = ir * (eh / ew) * 1.0;
    if ((ixx / ir) ** 2 + (iyy / iry) ** 2 < 1) {
      const ic = f.iris || [0.35, 0.78, 0.3];
      const shade = 0.7 + 0.45 * clamp01(0.5 - iyy / (iry * 2));
      h.r = ic[0] * shade; h.g = ic[1] * shade; h.b = ic[2] * shade;
      const sl = f.slit ?? 0.35;
      if ((ixx / (ir * sl)) ** 2 + (iyy / iry) ** 2 < 1) { h.r = 0.05; h.g = 0.03; h.b = 0.08; }
      const hx = ixx + ir * 0.35, hy = iyy - iry * 0.4;
      if (hx * hx + hy * hy < (ir * 0.28) ** 2) { h.r = 1; h.g = 1; h.b = 1; }
    }
    if (v > top - 0.05) { h.r *= 0.3; h.g *= 0.25; h.b *= 0.35; }   // lid shadow line
    return true;
  }
  if (f.brow) {
    const tilt = mood === "worry" ? 0.12 * (1 - inner) : mood === "focus" ? -0.1 * (1 - inner) : 0;
    const by = ey + eh + 0.1 + tilt;
    if (au > ex - ew * 1.1 && au < ex + ew * 1.1 && abs(v - by) < 0.03) { h.r = 0.32; h.g = 0.13; h.b = 0.06; return true; }
  }
  const ny = f.noseY ?? -0.2;
  if (f.nose) {
    if ((au / 0.08) ** 2 + ((v - ny) / 0.05) ** 2 < 1 && v < ny + 0.04 - au * 0.45) { h.r = f.nose[0]; h.g = f.nose[1]; h.b = f.nose[2]; return true; }
  }
  const my = f.mouthY ?? -0.4, mw = f.mouthW ?? 0.2, mo = f.mouth || 0;
  if (mo > 0.05) {
    const e = (u / (mw * (0.6 + 0.6 * mo))) ** 2 + ((v - my) / (0.03 + 0.2 * mo)) ** 2;
    if (e < 1) {
      h.r = 0.32; h.g = 0.05; h.b = 0.1; h.spec = 0;
      if (v < my - 0.05 * mo && e > 0.3) { h.r = 1; h.g = 0.45; h.b = 0.55; }
      return true;
    }
  } else if (f.nose) {
    // closed cat mouth: a "w" under the nose, curling up when smug or happy, down when worried
    const sm = mood === "smug" || mood === "happy" ? 1 : mood === "worry" || mood === "scared" ? -1 : 0.3;
    const base = ny - 0.06;
    if (au < 0.2 && au > 0.012) {
      const k = (au - 0.1);
      const wv = base - 0.09 + sm * 6 * k * k * 0.5 - sm * 0.03;
      if (abs(v - wv) < 0.022) { h.r = 0.22; h.g = 0.08; h.b = 0.12; return true; }
    }
    if (au < 0.014 && v < ny - 0.03 && v > base - 0.08) { h.r = 0.22; h.g = 0.08; h.b = 0.12; return true; }
  }
  return hit;
}

/** Simple dot face for blobs and cells (two eyes, small mouth): u, v in units of the radius; look [lx, ly]. */
export function dotFace(h, u, v, { eye = 0.34, ey = 0.12, er = 0.15, mouth = 0.2, mood = "happy", look = [0, 0], blink = 0, mouthY = -0.2, color = [0.1, 0.05, 0.14], white = true } = {}) {
  const au = abs(u);
  const dx = au - eye, dy = v - ey;
  const ry = er * (blink ? 0.2 : 1.25);
  if ((dx / er) ** 2 + (dy / ry) ** 2 < 1) {
    if (white && !blink) {
      h.r = 1; h.g = 1; h.b = 1;
      const px = (u - (u < 0 ? -eye : eye)) - look[0] * er * 0.45, py = dy - look[1] * er * 0.45;
      if ((px / (er * 0.62)) ** 2 + (py / (er * 0.8)) ** 2 < 1) { h.r = color[0]; h.g = color[1]; h.b = color[2]; }
    } else { h.r = color[0]; h.g = color[1]; h.b = color[2]; }
    return true;
  }
  if (mood === "scared" || mood === "wow") {
    if ((u / (mouth * 0.55)) ** 2 + ((v - mouthY) / (mouth * 0.8)) ** 2 < 1) { h.r = 0.25; h.g = 0.04; h.b = 0.08; return true; }
  } else if (mood === "happy" || mood === "smug") {
    const w = mood === "smug" ? 0.8 : 1;
    if (au < mouth && abs(v - (mouthY - 0.35 * w * (1 - (au / mouth) ** 2) + 0.1)) < 0.05) { h.r = color[0]; h.g = color[1]; h.b = color[2]; return true; }
  } else if (mood === "worry") {
    if (au < mouth && abs(v - (mouthY - 0.1 + 0.3 * (1 - (au / mouth) ** 2) * -1 + 0.3 * (au / mouth) ** 2 * 0)) < 0.045) { h.r = color[0]; h.g = color[1]; h.b = color[2]; return true; }
  }
  return false;
}

// ---------- texture helpers ----------

/** Fade factor for a texture of spatial period `pitch`: 1 when it spans more than ~4 px, 0 under ~1.5 px (no shimmer). */
export function lodFade(pitch, px) { return smoothstep(1.4, 4.5, pitch / px); }
/** A basket weave pattern (over/under strands) in (u, v) with strand width 1: returns 0-1 brightness and sets weave.h (strand height). */
export const weave = { h: 0, id: 0 };
export function weave2(u, v) {
  const iu = floor(u), iv = floor(v);
  const fu = u - iu, fv = v - iv;
  const horiz = ((iu + iv) & 1) === 0;
  // a strand runs along u when horiz, along v otherwise
  const along = horiz ? fu : fv, across = horiz ? fv : fu;
  const prof = sin(clamp01(across) * PI);              // round strand cross section
  const end = sin(clamp01(along) * PI) ** 0.35;         // dips where it passes under
  weave.h = prof * end;
  weave.id = horiz ? 1 : 0;
  return weave.h;
}

// ---------- the renderer ----------

const bufCache = new Map();
function getBuf(W, H) {
  const k = W * 100000 + H;
  let b = bufCache.get(k);
  if (!b) {
    const n = W * H;
    b = {
      W, H,
      T: new Float32Array(n), NX: new Float32Array(n), NY: new Float32Array(n), NZ: new Float32Array(n),
      OBJ: new Int16Array(n), PART: new Int32Array(n), SHD: new Float32Array(n),
      DX: new Float32Array(n), DY: new Float32Array(n), DZ: new Float32Array(n),
      COL: new Float32Array(n * 3), FIN: new Float32Array(n * 3), OLM: new Uint8Array(n),
      cw: Math.ceil(W / 4), ch: Math.ceil(H / 4),
    };
    b.CT0 = new Float32Array(b.cw * b.ch);
    b.CT1 = new Float32Array(b.cw * b.ch);
    bufCache.set(k, b);
  }
  return b;
}

const INF = 1e30;
const BIT = (x, y) => BAYER8[((y & 7) << 3) | (x & 7)] / 64 + 1 / 128; // (0,1)

/** Stepped value: v in [0,1] -> one of `L` levels, seams dithered with width `dw` (0 = hard cel edge, 1 = full Bayer). */
function stepDither(v, L, X, Y, dw) {
  const k = clamp01(v) * (L - 1);
  const f = floor(k);
  const fr = k - f;
  const th = 0.5 + (BIT(X, Y) - 0.5) * dw;
  return (f + (fr > th ? 1 : 0)) / (L - 1);
}

function computeRays(B, C) {
  const { W, H, DX, DY, DZ } = B;
  const hh = H / 2;
  for (let Y = 0; Y < H; Y++) {
    const sy = ((hh - (Y + 0.5)) / hh) * C.tanH;
    for (let X = 0; X < W; X++) {
      const sx = ((X + 0.5 - W / 2) / hh) * C.tanH;
      let dx = C.fx + C.rx * sx + C.ux * sy, dy = C.fy + C.ry * sx + C.uy * sy, dz = C.fz + C.rz * sx + C.uz * sy;
      const il = 1 / sqrt(dx * dx + dy * dy + dz * dz);
      const i = Y * W + X;
      DX[i] = dx * il; DY[i] = dy * il; DZ[i] = dz * il;
    }
  }
}

/** Screen bounding box [x0, y0, x1, y1) of a world sphere (conservative). */
function projectSphere(B, C, cx, cy, cz, R) {
  const { W, H } = B;
  const vx = cx - C.px, vy = cy - C.py, vz = cz - C.pz;
  const d2 = vx * vx + vy * vy + vz * vz;
  const zc = vx * C.fx + vy * C.fy + vz * C.fz;
  if (zc + R < C.near) return null;
  if (d2 <= R * R * 1.05 || zc < R * 1.3) return [0, 0, W, H];
  const xc = vx * C.rx + vy * C.ry + vz * C.rz, yc = vx * C.ux + vy * C.uy + vz * C.uz;
  const f = H / 2 / C.tanH;
  const sx = W / 2 + (xc / zc) * f, sy = H / 2 - (yc / zc) * f;
  const d = sqrt(d2);
  const rad = (R / sqrt(max(d2 - R * R, 1e-12))) * f * (d / zc) ** 2 * 1.08 + 3;
  const x0 = max(0, floor(sx - rad)), y0 = max(0, floor(sy - rad)), x1 = min(W, ceil(sx + rad)), y1 = min(H, ceil(sy + rad));
  if (x1 <= x0 || y1 <= y0) return null;
  return [x0, y0, x1, y1];
}
const ceil = Math.ceil;

function marchObject(B, C, obj, idx) {
  const { W, H, T, NX, NY, NZ, OBJ, PART, DX, DY, DZ, CT0, CT1, cw } = B;
  const s = obj.s, is = 1 / s;
  const map = obj.map;
  const bc = obj.bound;
  const wcx = obj.o[0] + bc[0] * s, wcy = obj.o[1] + bc[1] * s, wcz = obj.o[2] + bc[2] * s;
  const box = projectSphere(B, C, wcx, wcy, wcz, bc[3] * s);
  if (!box) return;
  const lcx = (C.px - obj.o[0]) * is, lcy = (C.py - obj.o[1]) * is, lcz = (C.pz - obj.o[2]) * is;
  const br = bc[3];
  const pa = C.pixAng;
  const minPx = obj.minPx;
  const bx0 = box[0] >> 2, by0 = box[1] >> 2, bx1 = (box[2] + 3) >> 2, by1 = (box[3] + 3) >> 2;
  // coarse cone pass
  for (let by = by0; by < by1; by++) {
    for (let bx = bx0; bx < bx1; bx++) {
      const X = min(W - 1, bx * 4 + 2), Y = min(H - 1, by * 4 + 2);
      const i = Y * W + X;
      const dx = DX[i], dy = DY[i], dz = DZ[i];
      const ocx = lcx - bc[0], ocy = lcy - bc[1], ocz = lcz - bc[2];
      const b = ocx * dx + ocy * dy + ocz * dz;
      const tc = max(-b, 1e-9);
      const pad = pa * 3.6 * tc;
      const rr = br + pad;
      const cc = ocx * ocx + ocy * ocy + ocz * ocz - rr * rr;
      const disc = b * b - cc;
      const ci = by * cw + bx;
      if (disc <= 0 || (b > 0 && cc > 0)) { CT0[ci] = -1; continue; }
      const sq = sqrt(disc);
      let t = max(-b - sq, C.near * is);
      const tout = -b + sq;
      CT1[ci] = tout;
      let ts = t;
      let ok = false;
      for (let k = 0; k < 90; k++) {
        const d = map(lcx + dx * t, lcy + dy * t, lcz + dz * t);
        const cone = t * pa * 3.6;
        if (d < cone) { ts = max(ts, t - cone); ok = true; break; }
        t += d;
        if (t > tout) break;
        if (k === 89) { ok = true; ts = t - cone; }
      }
      CT0[ci] = ok ? ts : -1;
    }
  }
  const NEAR = C.near * is;
  for (let Y = box[1]; Y < box[3]; Y++) {
    for (let X = box[0]; X < box[2]; X++) {
      const ci = (Y >> 2) * cw + (X >> 2);
      const ts = CT0[ci];
      if (ts < 0) continue;
      const i = Y * W + X;
      const dx = DX[i], dy = DY[i], dz = DZ[i];
      let t = max(ts, NEAR);
      const tmax = min(CT1[ci] + pa * 4 * ts, T[i] * is);
      let hit = false;
      for (let k = 0; k < 56; k++) {
        if (t > tmax) break;
        const d = map(lcx + dx * t, lcy + dy * t, lcz + dz * t);
        if (d < t * pa * minPx) { hit = true; break; }
        t += d * 0.96;
      }
      if (!hit) continue;
      const tw = t * s;
      if (tw >= T[i]) continue;
      const px = lcx + dx * t, py = lcy + dy * t, pz = lcz + dz * t;
      const e = max(t * pa * 0.7, 1e-9);
      // tetrahedron gradient
      const a1 = map(px + e, py - e, pz - e), a2 = map(px - e, py - e, pz + e), a3 = map(px - e, py + e, pz - e), a4 = map(px + e, py + e, pz + e); // part id from the last sample
      let nx = a1 - a2 - a3 + a4, ny = -a1 - a2 + a3 + a4, nz = -a1 + a2 - a3 + a4;
      const nl = sqrt(nx * nx + ny * ny + nz * nz) || 1;
      nx /= nl; ny /= nl; nz /= nl;
      T[i] = tw; NX[i] = nx; NY[i] = ny; NZ[i] = nz; OBJ[i] = idx; PART[i] = partId;
    }
  }
}

/** Set by map() functions so materials can tell which part of an object was hit. */
export let partId = 0;
export function setPart(p) { partId = p; }

function drawGround(B, C, g, idx) {
  const { W, H, T, NX, NY, NZ, OBJ, DX, DY, DZ } = B;
  const dy0 = C.py - g.y;
  for (let Y = 0; Y < H; Y++) {
    for (let X = 0; X < W; X++) {
      const i = Y * W + X;
      const dy = DY[i];
      if (dy * dy0 >= 0) continue;
      const t = -dy0 / dy;
      if (t < C.near || t > g.maxDist || t >= T[i]) continue;
      T[i] = t; NX[i] = 0; NY[i] = dy0 > 0 ? 1 : -1; NZ[i] = 0; OBJ[i] = idx;
    }
  }
}

function drawSpheres(B, C, S, idx) {
  const { W, H, T, NX, NY, NZ, OBJ, PART, DX, DY, DZ } = B;
  for (let n = 0; n < S.n; n++) {
    const r = S.r[n], cx = S.x[n], cy = S.y[n], cz = S.z[n];
    const box = projectSphere(B, C, cx, cy, cz, r);
    if (!box) continue;
    const ocx = C.px - cx, ocy = C.py - cy, ocz = C.pz - cz;
    const c0 = ocx * ocx + ocy * ocy + ocz * ocz - r * r;
    const ir = 1 / r;
    for (let Y = box[1]; Y < box[3]; Y++) {
      for (let X = box[0]; X < box[2]; X++) {
        const i = Y * W + X;
        const b = ocx * DX[i] + ocy * DY[i] + ocz * DZ[i];
        const disc = b * b - c0;
        if (disc <= 0) continue;
        const t = -b - sqrt(disc);
        if (t < C.near || t >= T[i]) continue;
        T[i] = t;
        NX[i] = (ocx + DX[i] * t) * ir; NY[i] = (ocy + DY[i] * t) * ir; NZ[i] = (ocz + DZ[i] * t) * ir;
        OBJ[i] = idx; PART[i] = n;
      }
    }
  }
}

/** Splat soft blob shadows of a sphere set onto the ground, into B.SHD (multiplicative, 1 = lit). */
function splatShadows(B, C, S, ground, L) {
  const { W, H, T, OBJ, DX, DY, DZ, SHD } = B;
  const gy = ground.y;
  const lyy = max(L[1], 0.2);
  for (let n = 0; n < S.n; n++) {
    const r = S.r[n], cx = S.x[n], cy = S.y[n], cz = S.z[n];
    const h = cy - gy;
    if (h > r * 40) continue;
    // centre of the shadow on the ground, along the light direction
    const k = h / lyy;
    const sx0 = cx - L[0] * k, sz0 = cz - L[2] * k;
    const lh = sqrt(L[0] * L[0] + L[2] * L[2]);
    const stretch = 1 + lh / lyy * 0.6;
    const rad = r * (1 + h * 0.08 / r * 0.2) * 1.15;
    const box = projectSphere(B, C, sx0, gy, sz0, rad * stretch + 0.01);
    if (!box) continue;
    const str = S.shadowStrength * clamp01(1 - h / (r * 14));
    if (str <= 0.02) continue;
    // axes: along (lx, lz) stretched
    const ax = lh > 1e-4 ? L[0] / lh : 1, az = lh > 1e-4 ? L[2] / lh : 0;
    for (let Y = box[1]; Y < box[3]; Y++) {
      for (let X = box[0]; X < box[2]; X++) {
        const i = Y * W + X;
        if (OBJ[i] !== B.groundIdx) continue;
        const t = T[i];
        const gx = C.px + DX[i] * t - sx0, gz = C.pz + DZ[i] * t - sz0;
        const u = (gx * ax + gz * az) / (rad * stretch), v = (-gx * az + gz * ax) / rad;
        const q = u * u + v * v;
        if (q < 1) SHD[i] *= 1 - str * (q < 0.55 ? 1 : 0.6);
      }
    }
  }
}

function shadowRay(casters, wx, wy, wz, L, tmin, px, kS, selfIdx) {
  let res = 1;
  for (let c = 0; c < casters.length; c++) {
    const o = casters[c];
    const s = o.s, is = 1 / s;
    const bc = o.bound;
    const ox = (wx - o.o[0]) * is, oy = (wy - o.o[1]) * is, oz = (wz - o.o[2]) * is;
    const ocx = ox - bc[0], ocy = oy - bc[1], ocz = oz - bc[2];
    const b = ocx * L[0] + ocy * L[1] + ocz * L[2];
    const rr = bc[3] * 1.02;
    const cc = ocx * ocx + ocy * ocy + ocz * ocz - rr * rr;
    if (cc > 0 && b > 0) continue;
    const disc = b * b - cc;
    if (disc <= 0) continue;
    const sq = sqrt(disc);
    const tminL = tmin * is;
    let t = max(-b - sq, tminL);
    const t1 = -b + sq;
    if (t1 <= t) continue;
    const map = o.map;
    const pxl = px * is;
    for (let k = 0; k < 13; k++) {
      const d = map(ox + L[0] * t, oy + L[1] * t, oz + L[2] * t);
      if (d < pxl * 0.3) { res = 0; break; }
      const v = (kS * d) / t;
      if (v < res) res = v;
      t += max(d, pxl * 3.2);
      if (t > t1) break;
    }
    if (res <= 0) return 0;
  }
  return res < 0 ? 0 : res;
}

function aoAt(casters, wx, wy, wz, nx, ny, nz, px, onlyObj) {
  let occ = 0;
  let wsum = 0;
  const list = onlyObj ? [onlyObj] : casters;
  for (let c = 0; c < list.length; c++) {
    const o = list[c];
    const s = o.s, is = 1 / s;
    const bc = o.bound;
    const ox = (wx - o.o[0]) * is, oy = (wy - o.o[1]) * is, oz = (wz - o.o[2]) * is;
    const dd = sqrt((ox - bc[0]) ** 2 + (oy - bc[1]) ** 2 + (oz - bc[2]) ** 2) - bc[3];
    if (dd > px * is * 24) continue;
    const pl = px * is;
    for (let k = 1; k <= 2; k++) {
      const hh = pl * (k === 1 ? 4 : 14);
      const d = o.map(ox + nx * hh, oy + ny * hh, oz + nz * hh);
      occ += clamp01((hh - d) / hh) * (k === 1 ? 0.6 : 0.4);
    }
  }
  return 1 - clamp01(occ * 1.1);
}

/**
 * Render a scene into fb (every pixel is written).
 * scene = {
 *   camera: {pos, target, roll, fov},
 *   light: { dir (towards the light), color, ambSky, ambGround, rimDir, rimColor, bands: 3, dither: 0.6,
 *            spec: [r,g,b], shadowK: 7, shadowStrength: 1 },
 *   sky: (dx, dy, dz, X, Y) => [r, g, b]  0-1,
 *   fog: { color, density, steps: 6 } | null,
 *   ground, objects: [sdfObject...], spheres: sphereSet | [sphereSet...],
 *   outline: { mul: 0.3, tint: [r,g,b], edge: 1.0 } | false,
 *   dof: { focus (world distance), range, max (px) } | null,
 *   levels: 32,   // output channel steps with Bayer dither
 * }
 */
/** The per-pixel hit distance (metres along each unit view ray, Infinity for sky) of the last render3d at this frame size: for
 *  effects drawn on the finished frame (sparks, smoke) that must hide behind the scene's surfaces. Read it before the next render. */
export function lastDepth(W, H) { const b = bufCache.get(W * 100000 + H); return b ? b.T : null; }
export function render3d(fb, scene) {
  const W = fb.w, H = fb.h;
  const B = getBuf(W, H);
  const C = makeCamera(scene.camera, W, H);
  computeRays(B, C);
  B.T.fill(INF); B.OBJ.fill(-1); B.SHD.fill(1);
  const L = scene.light;
  const ld = (() => { const d = L.dir; const l = sqrt(d[0] * d[0] + d[1] * d[1] + d[2] * d[2]); return [d[0] / l, d[1] / l, d[2] / l]; })();
  // gather draw list
  const items = [];
  let groundObj = null;
  const sdfs = [];
  const sphereSets = [].concat(scene.spheres || []);
  if (scene.ground) { items.push(scene.ground); groundObj = scene.ground; }
  for (const o of scene.objects || []) { items.push(o); sdfs.push(o); }
  for (const s of sphereSets) items.push(s);
  B.groundIdx = -9;
  items.forEach((it, idx) => { if (it === groundObj) B.groundIdx = idx; });
  // geometry passes: ground, spheres, then SDFs (near-first would help; z-test makes order a speed matter only)
  items.forEach((it, idx) => { if (it.kind === "ground") drawGround(B, C, it, idx); });
  items.forEach((it, idx) => { if (it.kind === "spheres") drawSpheres(B, C, it, idx); });
  items.forEach((it, idx) => { if (it.kind === "sdf") marchObject(B, C, it, idx); });
  if (groundObj) items.forEach((it) => { if (it.kind === "spheres" && it.shadowOnGround) splatShadows(B, C, it, groundObj, ld); });

  const casters = sdfs.filter((o) => o.castShadow);
  shadePass(B, C, scene, items, casters, ld);
  outlinePass(B, C, scene, items);
  if (scene.dof) dofPass(B, scene.dof);
  writeOut(B, fb, scene.levels || 64);
}

function shadePass(B, C, scene, items, casters, ld) {
  const { W, H, T, NX, NY, NZ, OBJ, PART, DX, DY, DZ, COL, OLM, SHD } = B;
  const L = scene.light;
  const keyCol = L.color || [1.05, 0.96, 0.85];
  const ambSky = L.ambSky || [0.42, 0.45, 0.7], ambGnd = L.ambGround || [0.3, 0.22, 0.28];
  const bands = L.bands || 3, dw = L.dither ?? 0.3;
  const specCol = L.spec || [1, 0.97, 0.9];
  const rimD = (() => { const d = L.rimDir || [-0.5, 0.35, -0.8]; const l = sqrt(d[0] * d[0] + d[1] * d[1] + d[2] * d[2]); return [d[0] / l, d[1] / l, d[2] / l]; })();
  const rimCol = L.rimColor || [0.7, 0.85, 1.0];
  const shK = L.shadowK ?? 7;
  const shS = L.shadowStrength ?? 1;
  const fog = scene.fog;
  const fogCol = fog ? col(fog.color) : null;
  const h = newHit();
  const sky = scene.sky || (() => [0.1, 0.1, 0.2]);
  const olDefault = scene.outline === false ? 0 : 1;
  const Lx = ld[0], Ly = ld[1], Lz = ld[2];
  const pa = C.pixAng;
  for (let Y = 0; Y < H; Y++) {
    for (let X = 0; X < W; X++) {
      const i = Y * W + X;
      const oi = OBJ[i];
      const o3 = i * 3;
      if (oi < 0) {
        const c = sky(DX[i], DY[i], DZ[i], X, Y);
        COL[o3] = c[0]; COL[o3 + 1] = c[1]; COL[o3 + 2] = c[2];
        OLM[i] = 0;
        continue;
      }
      const it = items[oi];
      const t = T[i];
      const dx = DX[i], dy = DY[i], dz = DZ[i];
      const wx = C.px + dx * t, wy = C.py + dy * t, wz = C.pz + dz * t;
      const nx = NX[i], ny = NY[i], nz = NZ[i];
      // reset hit record
      h.x = wx; h.y = wy; h.z = wz; h.nx = nx; h.ny = ny; h.nz = nz;
      h.vx = -dx; h.vy = -dy; h.vz = -dz; h.t = t; h.px = t * pa; h.part = PART[i]; h.X = X; h.Y = Y;
      h.r = 0.7; h.g = 0.7; h.b = 0.7; h.spec = 0; h.shin = 28; h.rim = 1; h.wrap = 0; h.er = 0; h.eg = 0; h.eb = 0;
      h.unlit = 0; h.ao = -1; h.outlineMul = -1; h.bandBias = 0;
      if (it.kind === "sdf") { h.lx = (wx - it.o[0]) / it.s; h.ly = (wy - it.o[1]) / it.s; h.lz = (wz - it.o[2]) / it.s; setPart(h.part); }
      else { h.lx = wx; h.ly = wy; h.lz = wz; }
      it.material(h);
      let r = h.r, g = h.g, b = h.b;
      if (!h.unlit) {
        // shadow and occlusion
        let sh = 1, ao = h.ao;
        const ndl = nx * Lx + ny * Ly + nz * Lz;
        if (L.shadows !== false && casters.length) {
          if (ndl > 0.02) sh = shadowRay(casters, wx + nx * h.px * 2, wy + ny * h.px * 2, wz + nz * h.px * 2, ld, h.px * 2, h.px, shK, it); else sh = ndl > -0.15 ? 0.5 : 0;
        }
        if (it.kind === "ground" || it.kind === "spheres") sh *= SHD[i] < 1 && it.kind === "ground" ? SHD[i] : 1;
        if (ao < 0) ao = it.kind === "sdf" && it.ao ? aoAt(casters, wx, wy, wz, nx, ny, nz, h.px, it) : it.kind === "ground" && casters.length ? aoAt(casters, wx, wy, wz, nx, ny, nz, h.px, null) : 1;
        const wrap = h.wrap;
        let key = clamp01((ndl + wrap) / (1 + wrap));
        key *= 1 - (1 - sh) * shS;
        key = key * (0.55 + 0.45 * ao) + h.bandBias;
        const band = stepDither(key, bands, X, Y, dw);
        const up = ny * 0.5 + 0.5;
        const aoA = 0.45 + 0.55 * ao;
        const ar = mix(ambGnd[0], ambSky[0], up) * aoA, ag = mix(ambGnd[1], ambSky[1], up) * aoA, ab = mix(ambGnd[2], ambSky[2], up) * aoA;
        r = r * (ar * (1 - band) + keyCol[0] * band);
        g = g * (ag * (1 - band) + keyCol[1] * band);
        b = b * (ab * (1 - band) + keyCol[2] * band);
        // specular: half vector with the view
        if (h.spec > 0) {
          const hx = Lx + h.vx, hy = Ly + h.vy, hz = Lz + h.vz;
          const hl = sqrt(hx * hx + hy * hy + hz * hz) || 1;
          const sp = pow(max(0, (nx * hx + ny * hy + nz * hz) / hl), h.shin) * sh * h.spec;
          if (sp > 0.5 + (BIT(X, Y) - 0.5) * 0.25) { r = mix(r, specCol[0], 0.85); g = mix(g, specCol[1], 0.85); b = mix(b, specCol[2], 0.85); }
        }
        // rim light: a thin lit edge from behind
        const ndv = max(0, nx * h.vx + ny * h.vy + nz * h.vz);
        const rimF = pow(1 - ndv, 2.6) * clamp01(0.35 + 0.9 * (nx * rimD[0] + ny * rimD[1] + nz * rimD[2])) * h.rim;
        if (rimF > 0.38 + (BIT(X, Y) - 0.5) * 0.3) { r = mix(r, rimCol[0], 0.7) + 0.08; g = mix(g, rimCol[1], 0.7) + 0.08; b = mix(b, rimCol[2], 0.7) + 0.08; }
      }
      r += h.er; g += h.eg; b += h.eb;
      if (fog) {
        const f = 1 - exp(-t * fog.density);
        const fs = fog.steps || 6;
        const fq = stepDither(f, fs, X, Y, 0.9);
        r = mix(r, fogCol[0], fq); g = mix(g, fogCol[1], fq); b = mix(b, fogCol[2], fq);
      }
      COL[o3] = r; COL[o3 + 1] = g; COL[o3 + 2] = b;
      OLM[i] = olDefault ? (h.outlineMul === 0 ? 0 : it.outline === false ? 0 : 1) : 0;
    }
  }
}

function outlinePass(B, C, scene, items) {
  const { W, H, T, NX, NY, NZ, OBJ, COL, FIN, OLM } = B;
  const ol = scene.outline === false ? null : scene.outline || {};
  const mul = ol ? ol.mul ?? 0.3 : 1;
  const tint = ol ? ol.tint || [0.05, 0.02, 0.1] : [0, 0, 0];
  const edgeK = ol ? ol.edge ?? 1 : 1;
  const crease = ol ? ol.crease ?? 0.55 : 0;
  const pa = C.pixAng;
  for (let Y = 0; Y < H; Y++) {
    for (let X = 0; X < W; X++) {
      const i = Y * W + X;
      const o3 = i * 3;
      let r = COL[o3], g = COL[o3 + 1], b = COL[o3 + 2];
      if (ol && OLM[i]) {
        const t = T[i];
        const ndv = NX[i] * -((X - W / 2) * 0) + 0; // placeholder (slope handled below)
        let edge = false;
        // slope-aware depth threshold: depth changes at most t*pa*tan(theta) per pixel on a flat surface
        const nzv = max(0.12, abs(NX[i] * 0 + 0) + 1e-9);
        for (let k = 0; k < 4 && !edge; k++) {
          const xx = X + (k === 0 ? 1 : k === 1 ? -1 : 0), yy = Y + (k === 2 ? 1 : k === 3 ? -1 : 0);
          if (xx < 0 || yy < 0 || xx >= W || yy >= H) continue;
          const j = yy * W + xx;
          const tj = T[j];
          if (tj >= INF) { edge = true; break; }
          // plane-predicted depth difference along the neighbour direction
          const ndx = NX[i], ndy = NY[i], ndz = NZ[i];
          const dirx = B.DX[j] - B.DX[i], diry = B.DY[j] - B.DY[i], dirz = B.DZ[j] - B.DZ[i];
          // intersect the neighbour ray with this pixel's tangent plane to predict its depth
          const px0 = C.px + B.DX[i] * t, py0 = C.py + B.DY[i] * t, pz0 = C.pz + B.DZ[i] * t;
          const den = ndx * B.DX[j] + ndy * B.DY[j] + ndz * B.DZ[j];
          let pred = den !== 0 ? ((px0 - C.px) * ndx + (py0 - C.py) * ndy + (pz0 - C.pz) * ndz) / den : t;
          if (pred < 0 || pred > t * 6) pred = t * 6;
          const diff = tj - pred;
          // this pixel is the nearer side of a jump: neighbour is much farther than the surface plane predicts
          if (diff > t * pa * 5 * edgeK + t * 0.004) edge = true;
        }
        if (!edge && crease > 0) {
          for (let k = 0; k < 2 && !edge; k++) {
            const xx = X + (k === 0 ? 1 : 0), yy = Y + (k === 1 ? 1 : 0);
            if (xx >= W || yy >= H) continue;
            const j = yy * W + xx;
            if (OBJ[j] !== OBJ[i] || T[j] >= INF) continue;
            if (abs(T[j] - t) > t * 0.05) continue;
            const dd = NX[i] * NX[j] + NY[i] * NY[j] + NZ[i] * NZ[j];
            if (dd < crease) edge = true;
          }
        }
        if (edge) { r = r * mul + tint[0]; g = g * mul + tint[1]; b = b * mul + tint[2]; }
      }
      FIN[o3] = r; FIN[o3 + 1] = g; FIN[o3 + 2] = b;
    }
  }
}

function dofPass(B, d) {
  const { W, H, T, FIN } = B;
  const out = new Float32Array(FIN.length);
  out.set(FIN);
  const OFF = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]];
  for (let Y = 0; Y < H; Y++) {
    for (let X = 0; X < W; X++) {
      const i = Y * W + X;
      const t = T[i] >= INF ? d.sky ?? 1e6 : T[i];
      const coc = min(d.max ?? 4, abs(t - d.focus) / d.range);
      if (coc < 0.9) continue;
      const k = ((X * 7 + Y * 13) ^ (X >> 1)) & 7;
      const rr = coc * (0.35 + 0.65 * BIT(X, Y));
      let xx = X + Math.round(OFF[k][0] * rr), yy = Y + Math.round(OFF[k][1] * rr);
      xx = xx < 0 ? 0 : xx >= W ? W - 1 : xx; yy = yy < 0 ? 0 : yy >= H ? H - 1 : yy;
      const j = yy * W + xx;
      const tj = T[j] >= INF ? d.sky ?? 1e6 : T[j];
      if (tj < t - d.range * 3) continue; // never pull a much nearer sharp thing over blur
      out[i * 3] = FIN[j * 3]; out[i * 3 + 1] = FIN[j * 3 + 1]; out[i * 3 + 2] = FIN[j * 3 + 2];
    }
  }
  FIN.set(out);
}

function writeOut(B, fb, levels) {
  // channels are already stepped by the cel ramps, haze and sky; this rounds to `levels` steps (no extra dither, so flat colour stays flat)
  const { W, H, FIN } = B;
  const s = 255 / levels;
  const data = fb.data;
  for (let Y = 0; Y < H; Y++) {
    for (let X = 0; X < W; X++) {
      const i = Y * W + X;
      const th = BIT(X, Y);
      let r = FIN[i * 3] * 255, g = FIN[i * 3 + 1] * 255, b = FIN[i * 3 + 2] * 255;
      let nr = Math.round(r / s), ng = Math.round(g / s), nb = Math.round(b / s);
      nr = nr < 0 ? 0 : nr > levels ? levels : nr; ng = ng < 0 ? 0 : ng > levels ? levels : ng; nb = nb < 0 ? 0 : nb > levels ? levels : nb;
      data[i] = ((255 << 24) | (Math.round(nb * s) << 16) | (Math.round(ng * s) << 8) | Math.round(nr * s)) >>> 0;
    }
  }
}

/** Banded vertical sky gradient from a ramp3, for use as scene.sky: sky = skyGradient(ramp3([...]), { steps: 12 }). */
export function skyGradient(rampFn, { steps = 12, horizon = 0, span = 1.1 } = {}) {
  return (dx, dy, dz, X, Y) => {
    const u = clamp01((dy - horizon) / span);
    const v = stepDither(u, steps, X, Y, 0.85);
    return rampFn(v);
  };
}

export const meta = [
  { name: "sdf.render3d", tags: ["3d", "raymarch", "sdf", "camera", "light"], params: { camera: "{pos,target,fov,roll}", light: "{dir,color,ambSky,ambGround,rimDir}", objects: "sdfObject[]", spheres: "sphereSet", ground: "groundPlane" },
    demo: { w: 90, h: 120, draw: (g, t) => {
      const ball = sdfObject({ map: (x, y, z) => smin(sdSphere(x, y - 0.1, z, 0.55), sdSphere(x - 0.5 * cos(t * 2), y + 0.15, z - 0.5 * sin(t * 2), 0.3), 0.3), bound: [0, 0, 0, 1.3], material: (h) => { h.r = 0.95; h.g = 0.5; h.b = 0.2; h.spec = 0.8; } });
      render3d(g.fb, { camera: { pos: [0.4, 0.9, 3], target: [0, 0, 0], fov: 40 }, light: { dir: [0.5, 0.8, 0.6] }, sky: skyGradient(ramp3([[0, "#2a1450"], [1, "#ff9a6a"]])), ground: groundPlane({ y: -0.6, material: (h) => { h.r = 0.4; h.g = 0.6; h.b = 0.45; } }), objects: [ball] });
    } } },
];
