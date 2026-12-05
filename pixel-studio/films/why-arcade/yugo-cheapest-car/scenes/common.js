// Shared helpers and the worlds' common parts (film-specific, not kit): the camera and easing helpers, the daylight sky by view
// direction (soft teal over a cream horizon, drifting clouds, a far line of hills and trees), the light rigs, the shot wrapper
// (render3d, then bloom and vignette), the people (kit crew rigs in 1980s clothes) and small props used in more than one place.
// Palette: the car's cherry red is the film's hue, repeated in the showroom's fascia, the pennants, the ship's hull and the factory's
// brick; cream and gold light; the teal of sky, glass and sea as the complement. Units are metres, y up, the ground at y = 0.
import { render3d, sdfObject, sdBox, sdRoundBox, sdCapsule, sdSphere, sdCylinder, smin, setPart, clamp01, mixCol, orbit, noise3, fbm3, hash3, groundPlane, smoothstep, mix } from "../../../../toolkits/pixel-space/kit/sdf.js";
import { bloom, vignette } from "../../../../toolkits/pixel-space/kit/lit.js";
import { projectPoint } from "../../../../toolkits/pixel-space/kit/sdf-planet.js";
import { crew } from "../../../../toolkits/pixel-space/kit/sdf-crew.js";

export const W = 360, H = 640;
const { abs, min, max, sin, cos, floor, sqrt, PI, atan2, hypot } = Math;
export const TAU = PI * 2;
export const fract = (v) => v - floor(v);
export const ease = {
  inOut: (u) => (u < 0.5 ? 4 * u * u * u : 1 - (-2 * u + 2) ** 3 / 2),
  out: (u) => 1 - (1 - u) ** 3,
  in: (u) => u * u * u,
  io2: (u) => u * u * (3 - 2 * u),
  outBack: (u) => { const c1 = 1.9, c3 = c1 + 1; return 1 + c3 * (u - 1) ** 3 + c1 * (u - 1) ** 2; },
};
export const seg = (t, a, b) => clamp01((t - a) / (b - a));
export const lerp = (a, b, u) => a + (b - a) * u;
export const lerp3 = (a, b, u) => [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u)];
/** A camera orbiting `target`: radius, azimuth (0 = from +z), elevation, fov. */
export const cam = (target, r, az, el, fov = 40, roll = 0) => ({ pos: orbit(target, r, az, el), target, fov, roll });
export const mixCam = (a, b, u) => ({ pos: lerp3(a.pos, b.pos, u), target: lerp3(a.target, b.target, u), fov: lerp(a.fov, b.fov, u), roll: lerp(a.roll || 0, b.roll || 0, u) });
/** A decaying bounce: 1 at u = 0 falling to 0, with `n` rebounds. */
export const bounce = (u, n = 3) => (u <= 0 || u >= 1 ? 0 : abs(cos(u * PI * n)) * (1 - u) ** 2);
export { clamp01, mixCol, smoothstep, mix, noise3, fbm3, hash3, sdfObject, sdBox, sdRoundBox, sdCapsule, sdSphere, sdCylinder, smin, setPart, groundPlane };

const BAYER4 = [0, 32, 8, 40, 2, 34, 10, 42, 48, 16, 56, 24, 50, 18, 58, 26];
export const RED = [0.84, 0.11, 0.13], CREAM = [0.98, 0.93, 0.8], TEAL = [0.2, 0.56, 0.6], INKY = [0.14, 0.07, 0.08];

/**
 * The daylight sky by view direction. grey 0-1 takes the colour out of it (the quay in 1992); hills: the far line of land and trees
 * (off over open water); sunAz: where the soft sun glow sits.
 */
export function daySky(t = 0, { grey = 0, hills = 1, sunAz = 0.9, cloud = 1, seed = 3 } = {}) {
  const top = mixCol([0.3, 0.62, 0.7], [0.56, 0.6, 0.62], grey), mid = mixCol([0.62, 0.84, 0.84], [0.74, 0.75, 0.74], grey), hor = mixCol([1.0, 0.93, 0.78], [0.88, 0.84, 0.78], grey);
  const cl = mixCol([1.0, 0.98, 0.93], [0.9, 0.89, 0.87], grey), clS = mixCol([0.96, 0.78, 0.7], [0.66, 0.66, 0.67], grey);
  return (dx, dy, dz, X, Y) => {
    const e = dy, a = atan2(dx, -dz);
    const bt = BAYER4[((Y & 3) << 2) | (X & 3)] / 64 - 0.25;
    let c = e > 0.22 ? mixCol(mid, top, smoothstep(0.22, 0.95, e + bt * 0.05)) : mixCol(hor, mid, smoothstep(-0.02, 0.22, e + bt * 0.04));
    const sd = hypot((a - sunAz) * 0.8, e - 0.5);
    if (sd < 0.7) c = mixCol(c, [1, 0.97, 0.86], ((0.7 - sd) / 0.7) ** 2 * 0.5 * (1 - grey * 0.7));
    // clouds: flat-bottomed heaps on a plane overhead, three tones
    if (cloud > 0 && e > 0.035) {
      const u = dx / (e + 0.12) * 0.55, v = dz / (e + 0.12) * 0.55;
      const n = fbm3(u + t * 0.02 + seed, v * 1.6, seed * 0.7, 11, 4) - 0.1 * smoothstep(0.5, 0.05, e);
      const th = mix(0.6, 0.47, grey) / cloud;
      if (n > th + bt * 0.02) {
        const k = (n - th) * 7;
        c = k > 0.55 + bt ? cl : k > 0.2 + bt ? mixCol(cl, clS, 0.45) : clS;
      }
    }
    // the far line: soft hills, then a nearer row of round trees
    if (hills > 0 && e < 0.2) {
      const hh = 0.035 + 0.05 * fbm3(a * 2.2 + seed, 1, 2, 5, 3);
      if (e < hh * hills) c = mixCol(mixCol([0.62, 0.66, 0.5], [0.6, 0.6, 0.58], grey), hor, 0.35 + bt * 0.2);
      const tr = 0.012 + 0.03 * max(0, sin(a * 46 + 3 * sin(a * 7.1))) * (0.6 + 0.4 * noise3(a * 9, 2, 3, 7));
      if (e < tr * hills) c = mixCol([0.34, 0.44, 0.3], [0.4, 0.42, 0.4], grey);
    }
    return c;
  };
}

export const SUN = { dir: [0.5, 0.78, 0.55], color: [1.28, 1.14, 0.94], ambSky: [0.5, 0.62, 0.7], ambGround: [0.52, 0.4, 0.36], rimDir: [-0.6, 0.4, -0.6], rimColor: [1.0, 0.92, 0.82], shadowK: 6, bands: 3 };
export const OVERCAST = { dir: [0.3, 0.9, 0.4], color: [0.98, 0.96, 0.96], ambSky: [0.6, 0.62, 0.66], ambGround: [0.44, 0.4, 0.4], rimDir: [-0.5, 0.4, -0.6], rimColor: [0.86, 0.88, 0.9], shadowK: 4, bands: 3, shadowStrength: 0.7 };
export const OUTLINE = { mul: 0.36, tint: [0.07, 0.03, 0.04] };

/** One shot: render3d with the film's defaults, then bloom and vignette. */
export function shot(g, { camera, sky, ground, objects = [], spheres = [], light = SUN, fog = null, bloomK = 0.3, vig = 0.2, vigColor = "#1c0a0c", outline = OUTLINE, dof = null }) {
  render3d(g.fb, { camera, light, sky, ground, objects: objects.flat(Infinity).filter(Boolean), spheres, fog, outline, dof });
  bloom(g.fb, { threshold: 0.84, radius: 6, strength: bloomK });
  vignette(g.fb, { amount: vig, color: vigColor });
}

/** Darken the top and bottom of the frame toward warm ink, where the live number and the brand's band sit. */
export function frameInk(fb, { top = 0.3, bottom = 0.34, color = [26, 10, 12] } = {}) {
  const Wd = fb.w, Hd = fb.h, d = fb.data;
  for (let y = 0; y < Hd; y++) {
    const v = y / Hd;
    const k = max(top * (1 - smoothstep(0.08, 0.3, v)), bottom * smoothstep(0.7, 0.9, v));
    if (k <= 0.004) continue;
    for (let x = 0; x < Wd; x++) {
      const p = d[y * Wd + x];
      const r = p & 255, gg = (p >>> 8) & 255, b = (p >>> 16) & 255;
      d[y * Wd + x] = (0xff000000 | (Math.round(b + (color[2] - b) * k) << 16) | (Math.round(gg + (color[1] - gg) * k) << 8) | Math.round(r + (color[0] - r) * k)) >>> 0;
    }
  }
}

export function project(camera, p) { return projectPoint(camera, W, H, p); }
/** A world point in the 1080x1920 vector layer. */
export function toOut(camera, p) { const P = projectPoint(camera, W, H, p); return P ? { x: P.x * 3, y: P.y * 3, s: P.scale * 3 } : null; }

// ---------- people ----------
/** Six looks of the 1980s for the queue, the lot and the street (kit crew rig, no hard hats or vests). */
export const LOOKS = [
  { skin: [0.95, 0.74, 0.58], hair: [0.32, 0.17, 0.08], shirt: [0.2, 0.52, 0.56], pants: [0.24, 0.26, 0.4], boots: [0.95, 0.93, 0.88], iris: [0.2, 0.34, 0.5], hairStyle: "crop", cheek: true },
  { skin: [0.6, 0.4, 0.27], hair: [0.08, 0.06, 0.05], shirt: [0.96, 0.78, 0.25], pants: [0.3, 0.2, 0.16], boots: [0.22, 0.15, 0.1], iris: [0.25, 0.14, 0.07], hairStyle: "curly", cheek: false },
  { skin: [0.98, 0.8, 0.66], hair: [0.86, 0.66, 0.3], shirt: [0.96, 0.92, 0.82], pants: [0.72, 0.16, 0.18], boots: [0.3, 0.2, 0.14], iris: [0.22, 0.5, 0.3], hairStyle: "bun", cheek: true },
  { skin: [0.84, 0.6, 0.42], hair: [0.12, 0.08, 0.06], shirt: [0.74, 0.3, 0.26], pants: [0.84, 0.76, 0.6], boots: [0.24, 0.16, 0.1], iris: [0.3, 0.18, 0.08], hairStyle: "crop", beard: true, cheek: false },
  { skin: [0.97, 0.78, 0.62], hair: [0.56, 0.24, 0.1], shirt: [0.36, 0.44, 0.7], pants: [0.2, 0.2, 0.24], boots: [0.9, 0.88, 0.84], iris: [0.2, 0.4, 0.5], hairStyle: "curly", cheek: true },
  { skin: [0.5, 0.33, 0.22], hair: [0.06, 0.05, 0.05], shirt: [0.98, 0.9, 0.7], pants: [0.24, 0.36, 0.4], boots: [0.18, 0.12, 0.1], iris: [0.2, 0.12, 0.06], hairStyle: "bun", cheek: false },
].map((l) => ({ hat: null, vest: null, band: null, beard: false, ...l }));

/**
 * A person standing at pos, facing yaw. act: "wait" (shifts weight, looks round), "hop" (bounces with both arms up), "wave" (one arm),
 * "walk". i picks the look and offsets the phase; t is the scene's clock.
 */
export function person(i, t, { pos, yaw = 0, act = "wait", lookAt = null, scale = 1, mood = null, id = null, look: lk = null } = {}) {
  const ph = i * 1.7, look = lk || LOOKS[i % LOOKS.length];
  let bob = 0, arms, legs = { stride: 0, spread: 0.06 }, face = { mood: mood || "happy", mouth: "smile", blink: fract(t * 0.31 + i * 0.37) < 0.04 ? 1 : 0, look: [0, 0] }, head = { yaw: 0.25 * sin(t * 0.9 + ph), pitch: 0.05, tilt: 0.06 * sin(t * 0.7 + ph) };
  if (act === "hop") {
    const u = fract(t * 1.6 + i * 0.29);
    bob = 0.3 * 4 * u * (1 - u);
    arms = { l: { raise: 2.7 + 0.2 * sin(t * 9 + ph), swing: 0.35, bend: 0.2, hand: "open" }, r: { raise: 2.7 + 0.2 * cos(t * 9 + ph), swing: 0.35, bend: 0.2, hand: "open" } };
    face = { ...face, mood: "wide", mouth: "grin", open: 0.7 };
    legs = { stride: 0, spread: 0.1 + 0.1 * u };
  } else if (act === "wave") {
    arms = { l: { raise: 0.1, swing: 0.1, bend: 0.1, hand: "fist" }, r: { raise: 2.6 + 0.25 * sin(t * 7 + ph), swing: 0.5 + 0.25 * sin(t * 7 + ph), bend: 0.3, hand: "open" } };
    face = { ...face, mouth: "grin", open: 0.5 };
  } else if (act === "walk") {
    const s = sin(t * 6 + ph);
    legs = { stride: 0.8 * s, spread: 0.05 }; bob = 0.03 * abs(cos(t * 6 + ph));
    arms = { l: { raise: 0.5 * s, swing: 0.08, bend: 0.3, hand: "fist" }, r: { raise: -0.5 * s, swing: 0.08, bend: 0.3, hand: "fist" } };
  } else {
    bob = 0.015 * sin(t * 2 + ph);
    arms = { l: { raise: 0.12 + 0.05 * sin(t + ph), swing: 0.12, bend: 0.15, hand: "fist" }, r: { raise: 0.12, swing: 0.12, bend: 0.15, hand: "fist" } };
  }
  if (lookAt) {
    const a = atan2(lookAt[0] - pos[0], lookAt[2] - pos[2]) - yaw;
    head.yaw = max(-1.1, min(1.1, atan2(sin(a), cos(a)))) + 0.08 * sin(t * 0.9 + ph);
  }
  const o = crew({ pos, yaw, scale, bob, look, head, face, arms, legs });
  o.id = id || `person${i}`;
  return o;
}

// ---------- props ----------
/** A round tree: trunk and a three-ball crown. */
export function tree({ pos = [0, 0, 0], h = 6, seed = 1, crown = [0.36, 0.5, 0.26], id = "tree" } = {}) {
  const r = h * 0.3;
  const map = (x, y, z) => {
    const dt = sdCapsule(x, y, z, 0, 0, 0, 0, h * 0.55, 0, h * 0.035);
    let dc = sdSphere(x, y - h * 0.72, z, r);
    dc = smin(dc, sdSphere(x - r * 0.75, y - h * 0.58, z + r * 0.2, r * 0.72), r * 0.3);
    dc = smin(dc, sdSphere(x + r * 0.7, y - h * 0.62, z - r * 0.25, r * 0.76), r * 0.3);
    if (dt < dc) { setPart(1); return dt; }
    setPart(2); return dc + (noise3(x * 1.7, y * 1.7, z * 1.7, seed) - 0.5) * r * 0.16;
  };
  const material = (hh) => {
    if (hh.part === 1) { hh.r = 0.4; hh.g = 0.26; hh.b = 0.2; return; }
    const n = noise3(hh.lx * 2.4, hh.ly * 2.4, hh.lz * 2.4, seed + 3);
    const c = n > 0.62 ? mixCol(crown, [0.8, 0.84, 0.5], 0.45) : n < 0.36 ? mixCol(crown, [0.12, 0.2, 0.16], 0.4) : crown;
    hh.r = c[0]; hh.g = c[1]; hh.b = c[2]; hh.wrap = 0.3; hh.rim = 0.5;
  };
  return sdfObject({ id, map, bound: [0, h * 0.6, 0, h * 0.75], origin: pos, material, minPx: 0.4 });
}

/** A lamp post with a boxy head. */
export function lampPost({ pos = [0, 0, 0], h = 6, arm = 1.2, dir = 1, glow = 0, id = "lamp" } = {}) {
  const map = (x, y, z) => {
    const d = min(sdCapsule(x, y, z, 0, 0, 0, 0, h, 0, 0.07), sdCapsule(x, y, z, 0, h, 0, arm * dir, h + 0.1, 0, 0.05));
    const dh = sdRoundBox(x - arm * dir, y - h, z, 0.34, 0.07, 0.16, 0.03);
    if (dh < d) { setPart(2); return dh; }
    setPart(1); return d;
  };
  const material = (hh) => {
    hh.r = 0.3; hh.g = 0.26; hh.b = 0.27; hh.spec = 0.4;
    if (hh.part === 2 && hh.ny < -0.5) { hh.r = 1; hh.g = 0.95; hh.b = 0.8; hh.er = 0.9 * glow; hh.eg = 0.8 * glow; hh.eb = 0.5 * glow; }
  };
  return sdfObject({ id, map, bound: [arm * dir * 0.5, h * 0.52, 0, h * 0.56 + arm], origin: pos, material, minPx: 0.4 });
}

/**
 * A string of pennants from a to b (world points), sagging by `sag`, fluttering with t. colors: the pennants' colours in turn.
 */
export function pennants({ a, b, sag = 0.5, t = 0, n = 14, colors = [RED, CREAM, TEAL], size = 0.42, id = "pennants", seed = 0 } = {}) {
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2];
  const Lh = hypot(dx, dz) || 1, ux = dx / Lh, uz = dz / Lh;
  const pitch = Lh / n;
  const map = (x, y, z) => {
    const px = x - a[0], pz = z - a[2];
    const s = px * ux + pz * uz, w = -px * uz + pz * ux;
    const u = clamp01(s / Lh);
    const lineY = a[1] + dy * u - sag * 4 * u * (1 - u);
    const dl = hypot(y - lineY, w, max(0, -s, s - Lh)) - 0.012;
    const k = floor(s / pitch), ls = s - (k + 0.5) * pitch;
    if (k < 0 || k >= n) { setPart(0); return min(dl, hypot(y - lineY, w, max(0, -s, s - Lh)) + 0.05); }
    const depth = lineY - y;                                // how far below the string
    const flut = sin(t * 7 + k * 1.9 + seed) * 0.1 * clamp01(depth / size) + sin(t * 3.1 + k) * 0.03;
    const half = (pitch * 0.42) * (1 - clamp01(depth / size));
    const d2 = max(abs(ls) - half, -depth, depth - size);
    const dp = max(d2 * 0.8, abs(w - flut) - 0.012);
    if (dp < dl) { setPart(1 + (k % colors.length)); return dp * 0.7; }
    setPart(0); return dl;
  };
  const material = (h) => {
    if (h.part === 0) { h.r = 0.3; h.g = 0.24; h.b = 0.24; return; }
    const c = colors[h.part - 1]; h.r = c[0]; h.g = c[1]; h.b = c[2]; h.wrap = 0.5; h.rim = 0.3; h.bandBias = 0.15;
  };
  const cx = (a[0] + b[0]) / 2, cy = (a[1] + b[1]) / 2 - sag * 0.5, cz = (a[2] + b[2]) / 2;
  return sdfObject({ id, map, bound: [cx, cy, cz, hypot(dx, dy, dz) / 2 + size + sag], material, minPx: 0.4, castShadow: false, ao: false });
}

// ---------- the dealer's lot (b1, b2, b3, the loop) ----------
/** The showroom: a long low building with a glass front, a red fascia and a cream roof edge; its front face is at z = Z0. */
export const LOT = { Z0: -13.5, kerb: -11.4 };
export function showroom(t = 0) {
  const cz = LOT.Z0 - 3.5;
  const map = (x, y, z) => {
    let d = sdBox(x, y - 2.3, z - cz, 12, 2.3, 3.5), pid = 1;
    const df = sdBox(x, y - 4.15, z - cz - 0.35, 12.5, 0.55, 3.9); if (df < d) { d = df; pid = 2; }
    const dp = min(sdBox(abs(x) - 12.2, y - 1.8, z - LOT.Z0 - 0.3, 0.22, 1.8, 0.22), sdBox(x, y - 1.8, z - LOT.Z0 - 0.3, 0.14, 1.8, 0.14)); if (dp < d) { d = dp; pid = 3; }
    setPart(pid); return d;
  };
  const material = (h) => {
    const x = h.x, y = h.y;
    let c = [0.92, 0.86, 0.74];
    if (h.part === 2) {
      c = y > 4.45 ? CREAM : y < 3.78 ? [0.6, 0.08, 0.1] : RED; h.spec = 0.3;
      if (h.ny > 0.5) c = [0.86, 0.82, 0.74];
    } else if (h.part === 3) c = [0.95, 0.92, 0.84];
    else if (h.nz > 0.5) {
      // the glass front: panes between mullions, a sky reflection that slides, cars in the dark behind it
      const px = fract(x / 2.4 + 0.5);
      if (px < 0.035 || px > 0.965 || y < 0.3 || y > 3.45) c = [0.96, 0.93, 0.86];
      else {
        const r = fract((x + y * 0.9) / 5.2 + t * 0.012);
        c = r < 0.16 ? [0.78, 0.92, 0.92] : r < 0.22 ? [0.5, 0.74, 0.76] : [0.14, 0.32, 0.36];
        const cx = fract(x / 4.8) - 0.5;
        if (y < 1.5 && abs(cx) < 0.36 && y < 1.5 - 5 * cx * cx) c = mixCol(c, [0.6, 0.1, 0.12], 0.8);
        if (y > 2.9 && fract(x / 0.8) < 0.5) c = mixCol(c, [1, 0.9, 0.6], 0.35);
        h.spec = 1.2; h.shin = 50;
      }
    }
    h.r = c[0]; h.g = c[1]; h.b = c[2];
  };
  return sdfObject({ id: "showroom", map, bound: [0, 2.4, cz, 13.6], material, minPx: 0.4 });
}
/** The lot's ground: warm asphalt with painted bays, a kerb, a pavement along the showroom, grass beyond. */
export function lotGround({ seed = 4 } = {}) {
  return groundPlane({
    y: 0, maxDist: 400,
    material: (h) => {
      const x = h.x, z = h.z;
      const n = noise3(x * 0.35, 0, z * 0.35, seed), f = noise3(x * 9, 0, z * 9, seed + 1);
      let c = mixCol([0.47, 0.36, 0.36], [0.56, 0.44, 0.42], n);
      if (f > 0.8) c = mixCol(c, [0.7, 0.58, 0.54], 0.5); else if (f < 0.12) c = mixCol(c, [0.3, 0.22, 0.23], 0.5);
      h.spec = 0.06;
      if (abs(x) > 26 || z < LOT.Z0 - 7.5 || z > 30) {
        const gn = fbm3(x * 0.2, 0, z * 0.2, seed + 5, 3);
        c = mixCol([0.44, 0.56, 0.3], [0.6, 0.68, 0.36], gn);
        if (noise3(x * 6, 0, z * 6, seed + 6) > 0.8) c = [0.7, 0.76, 0.42];
      } else if (z < LOT.kerb) {
        c = z > LOT.kerb - 0.3 ? [0.98, 0.95, 0.88] : mixCol([0.86, 0.8, 0.7], [0.92, 0.87, 0.78], noise3(x * 0.8, 0, z * 0.8, seed + 2));
        if (fract(x / 1.6) < 0.03 || fract(z / 1.6) < 0.03) c = mixCol(c, [0.6, 0.5, 0.46], 0.5);
      } else if (z < LOT.kerb + 5.6 && z > LOT.kerb + 0.2 && abs(fract(x / 2.9) - 0.5) > 0.47) c = [0.98, 0.94, 0.84];      // bays
      else if (abs(z - 9) < 0.09 && fract(x / 4) < 0.55) c = [0.98, 0.9, 0.6];
      h.r = c[0]; h.g = c[1]; h.b = c[2]; h.rim = 0.3;
    },
  });
}
/** Everything fixed on the lot: showroom, the sign on its pole, lamp posts, pennant strings, trees, the queue's rope. */
export function lotSet(t, { rope = true } = {}) {
  const signMap = (x, y, z) => { const d = sdCapsule(x, y, z, 0, 0, 0, 0, 6.2, 0, 0.12); const ds = sdRoundBox(x, y - 7.1, z, 1.7, 1.0, 0.16, 0.14); if (ds < d) { setPart(2); return ds; } setPart(1); return d; };
  const sign = sdfObject({ id: "sign", origin: [-9.5, 0, LOT.kerb + 0.6], bound: [0, 4.2, 0, 4.6], map: signMap, minPx: 0.4,
    material: (h) => { let c = [0.86, 0.84, 0.8]; if (h.part === 2) { const ex = abs(h.lx) > 1.52 || abs(h.ly - 7.1) > 0.82; c = ex ? CREAM : RED; h.spec = 0.4; } h.r = c[0]; h.g = c[1]; h.b = c[2]; } });
  const objs = [
    showroom(t), sign,
    lampPost({ pos: [10.5, 0, LOT.kerb + 0.5], h: 6.4, dir: -1, id: "lampR" }), lampPost({ pos: [-3.2, 0, LOT.kerb + 0.5], h: 6.4, dir: 1, id: "lampM" }),
    pennants({ a: [-9.5, 6.0, LOT.kerb + 0.6], b: [-3.2, 6.4, LOT.kerb + 0.5], sag: 0.7, t, n: 9, id: "pen0" }),
    pennants({ a: [-3.2, 6.4, LOT.kerb + 0.5], b: [10.5, 6.4, LOT.kerb + 0.5], sag: 1.1, t, n: 18, id: "pen1", seed: 2 }),
    pennants({ a: [-3.2, 6.4, LOT.kerb + 0.5], b: [4.5, 5.4, 6.5], sag: 0.9, t, n: 16, id: "pen2", seed: 4 }),
    tree({ pos: [-17, 0, LOT.Z0 - 4], h: 8.5, seed: 2, id: "treeL" }), tree({ pos: [17.5, 0, LOT.Z0 - 2], h: 7.5, seed: 5, id: "treeR" }), tree({ pos: [21, 0, -4], h: 6.5, seed: 8, id: "treeR2" }),
  ];
  if (rope) {
    const rmap = (x, y, z) => {
      const k = Math.round(x / 2.2), lx = x - k * 2.2;
      const dpost = k >= 0 && k <= 4 ? min(sdCapsule(lx, y, z, 0, 0, 0, 0, 0.95, 0, 0.05), sdSphere(lx, y - 1.0, z, 0.09)) : 9;
      const u = fract(x / 2.2);
      const dr = x > 0 && x < 8.8 ? hypot(y - (0.92 - 0.28 * 4 * u * (1 - u)), z) - 0.03 : 9;
      if (dr < dpost) { setPart(2); return dr; }
      setPart(1); return min(dpost, 1.2);
    };
    objs.push(sdfObject({ id: "rope", origin: [1.6, 0, LOT.kerb + 1.5], bound: [4.4, 0.5, 0, 4.8], map: rmap, minPx: 0.4,
      material: (h) => { const c = h.part === 2 ? RED : [0.92, 0.78, 0.36]; h.r = c[0]; h.g = c[1]; h.b = c[2]; h.spec = 0.8; } }));
  }
  return objs;
}
/** The queue of buyers behind the rope, looking at `lookAt`. act(i) gives each one's action. */
export function queue(t, { lookAt = null, act = () => "wait", n = 6, x0 = 2.4, i0 = 0 } = {}) {
  const out = [];
  for (let i = i0; i < n; i++) out.push(person(i, t, { pos: [x0 + i * 1.45 + 0.2 * sin(i * 5), 0, LOT.kerb + 0.75 + 0.25 * sin(i * 3.1)], yaw: 0.15 * sin(i * 2.3), act: act(i), lookAt }));
  return out;
}
