// Shared helpers and the sea world of the rubber-ducks film (film-specific, not kit): skies (night storm, clearing grey day,
// cold bright Alaska, sunny calm), the lights for each, the sea pass (kit/sdf-sea.js under kit/sdf.js), rain, spray and the
// toys riding the waves (kit/sdf-bathtoys.js). Units: metres; the still waterline at y = 0.
import { render3d, sdfObject, sdSphere, sdBox, sdCapsule, sdRoundBox, sdEllipsoid, setPart, clamp01, smoothstep, mixCol, noise3, fbm3, hash3, orbit } from "../../../../toolkits/pixel-space/kit/sdf.js";
import { seaPlane, seaSurface, seaHeight, seaTilt, SEA_PALETTES } from "../../../../toolkits/pixel-space/kit/sdf-sea.js";
import { bathToy, toyCrowd, TOY_KINDS } from "../../../../toolkits/pixel-space/kit/sdf-bathtoys.js";
import { bloom } from "../../../../toolkits/pixel-space/kit/lit.js";
import { BAYER8 } from "../../../../toolkits/pixel-space/runtime/bayer.js";
export { PLAN, B, loc, meterValue } from "./plan.js";
export { seaHeight, seaTilt, bathToy, toyCrowd, TOY_KINDS, SEA_PALETTES };

export const ease = {
  inOut: (u) => (u < 0.5 ? 4 * u * u * u : 1 - (-2 * u + 2) ** 3 / 2),
  out: (u) => 1 - (1 - u) ** 3,
  in: (u) => u * u * u,
  io2: (u) => u * u * (3 - 2 * u),
  outBack: (u) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * (u - 1) ** 3 + c1 * (u - 1) ** 2; },
};
export const seg = (t, a, b) => clamp01((t - a) / (b - a));
export const lerp = (a, b, u) => a + (b - a) * u;
export const lerp3 = (a, b, u) => [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u)];
export const TAU = Math.PI * 2;
export const look = (pos, target, fov = 40, roll = 0) => ({ pos, target, fov, roll });
export const cam = (target, r, az, el, fov = 40, roll = 0) => ({ pos: orbit(target, r, az, el), target, fov, roll });
const bayer = (X, Y) => BAYER8[((Y & 7) << 3) | (X & 7)] / 64;

/** A pop-in scale: 0 before `at`, overshoots, settles to 1 over `dur`. */
export const pop = (t, at, dur = 0.35) => (t < at ? 0 : t > at + dur ? 1 : ease.outBack((t - at) / dur));
/** Lightning: brightness 0-1 at time t for flashes at the listed times (a double flicker each). */
export function lightning(t, times) {
  let f = 0;
  for (const s of times) {
    const d = t - s;
    if (d >= 0 && d < 0.45) f = Math.max(f, d < 0.06 ? 1 : d < 0.12 ? 0.25 : d < 0.18 ? 0.8 : Math.exp(-(d - 0.18) * 9) * 0.6);
  }
  return f;
}

// ---------- skies ----------

/** Night storm: slate cloud banks, a paler band at the horizon, rain haze; flash lights the clouds. */
export function stormSky(t, { flash = 0, seed = 2 } = {}) {
  return (dx, dy, dz, X, Y) => {
    const e = dy, a = Math.atan2(dx, -dz);
    const bt = bayer(X, Y);
    const hor = clamp01(1 - e * 3.2);
    let c = mixCol([0.07, 0.09, 0.12], [0.24, 0.29, 0.33], hor * hor);
    const n = fbm3(a * 2.2 + t * 0.03, e * 6, 0.5, seed, 3);
    const band = clamp01((n - 0.42) * 3);
    const q = Math.floor(band * 3 + bt * 0.9) / 3;
    c = mixCol(c, [0.2, 0.24, 0.29], q * 0.8 * clamp01(e * 4 + 0.2));
    // rain curtains: darker vertical streaks
    const rc = noise3(a * 5 + e * 3, t * 0.2, 0, seed + 5);
    if (rc > 0.72 && e < 0.2 && e > 0.0) c = mixCol(c, [0.15, 0.18, 0.22], 0.3 * clamp01((0.2 - e) * 8));
    if (flash > 0) {
      const k = flash * (0.6 + 0.6 * band);
      c = [c[0] + k * 0.55, c[1] + k * 0.6, c[2] + k * 0.72];
      // the bolt itself, far off to the left, on the first flicker
      const bx = a + 0.55 + 0.04 * Math.sin(e * 40 + seed) + 0.02 * Math.sin(e * 97);
      if (flash > 0.7 && e > 0.02 && e < 0.4 && Math.abs(bx) < 0.006) c = [1, 1, 1];
    }
    return [c[0] * 0.78, c[1] * 1.0, c[2] * 1.5];   // deep storm blue
  };
}

/** Clearing grey day: overcast with soft bright gaps; `sun` 0-1 adds a pale sun glow toward `sunAz`. */
export function greySky(t, { clear = 0, sunAz = 0.6, sunEl = 0.25, night = 0 } = {}) {
  return (dx, dy, dz, X, Y) => {
    const e = dy, a = Math.atan2(dx, -dz);
    const bt = bayer(X, Y);
    let c = mixCol([0.72, 0.76, 0.78], [0.5, 0.58, 0.64], clamp01(e * 2.2));
    const n = fbm3(a * 2.5 - t * 0.05, e * 7, 1.5, 4, 3);
    const gapv = clamp01((n - (0.62 - clear * 0.3)) * 4);
    if (gapv > bt) c = mixCol(c, [0.62, 0.74, 0.86], 0.6);
    else if (n < 0.35) c = mixCol(c, [0.58, 0.62, 0.66], 0.5);
    const sd = Math.hypot(a - sunAz, e - sunEl);
    if (sd < 0.25) c = mixCol(c, [1.0, 0.97, 0.88], clamp01(1 - sd / 0.25) * 0.6 * (1 - night));
    if (night > 0) {
      c = mixCol(c, [0.06, 0.08, 0.12], night * clamp01(0.6 + e));
      const md = Math.hypot(a - sunAz + 1.4, e - 0.3);
      if (md < 0.035 && night > 0.4) c = [0.95, 0.95, 0.88];
      if (night > 0.5 && hash3(X, Y, 0, 77) > 0.996 && e > 0.1) c = [0.9, 0.9, 0.95];
    }
    return c;
  };
}

/** Cold bright Alaska: pale blue sky, a range of snowy peaks and dark spruce slopes on the horizon at azimuth `az0`. */
export function alaskaSky(t, { az0 = 0, seed = 6 } = {}) {
  return (dx, dy, dz, X, Y) => {
    const e = dy, a = Math.atan2(dx, -dz) - az0;
    const bt = bayer(X, Y);
    let c = mixCol([0.84, 0.9, 0.94], [0.3, 0.52, 0.82], clamp01(e * 2.4));
    // thin bright clouds
    const n = fbm3(a * 3 + t * 0.02, e * 12, 2.5, seed, 3);
    if (n > 0.6 + bt * 0.06 && e > 0.08 && e < 0.2) c = mixCol(c, [0.97, 0.98, 1.0], 0.75);
    // mountains: a ridge line from noise, snow above a line, rock streaks; spruce slopes below
    const ridge = 0.045 + 0.1 * fbm3(a * 2.6, 0, 0, seed + 1, 4) + 0.07 * Math.max(0, Math.sin(a * 2.2 + 1)) ** 3 + 0.025 * Math.abs(Math.sin(a * 11 + fbm3(a * 4, 0, 0, seed, 2) * 3));
    if (e < ridge) {
      const snowLine = ridge * 0.5 + 0.012 * Math.sin(a * 37) + 0.01 * noise3(a * 25, 0, 0, seed);
      const snow = e > snowLine;
      // rock ribs: thin dark gullies running down from the ridge
      const gully = Math.abs(Math.sin(a * 46 + noise3(a * 8, e * 10, 0, seed + 2) * 5)) < 0.06 && e < ridge - 0.01 && e > snowLine * 0.8;
      c = snow ? (gully ? [0.66, 0.72, 0.8] : [0.95, 0.97, 0.99]) : (gully ? [0.3, 0.35, 0.42] : [0.4, 0.46, 0.53]);
      // the lit and shaded faces of the peaks
      const face = Math.sin(a * 23 + e * 40 + noise3(a * 9, e * 9, 0, seed + 3) * 2) > 0.35;
      if (snow && face) c = [c[0] * 0.86, c[1] * 0.9, c[2] * 0.97];
      // spruce forest at the foot: a ragged dark green band with pointed tops
      const tree = 0.035 + 0.02 * Math.abs(Math.sin(a * 140 + noise3(a * 20, 0, 0, 3) * 4)) + 0.012 * noise3(a * 10, 0, 0, 8);
      if (e < tree) c = e < tree - 0.006 ? [0.1, 0.2, 0.16] : [0.16, 0.28, 0.22];
    }
    return c;
  };
}

/** Sunny calm: a warm pale sky, a soft low sun at `sunAz`. */
export function sunnySky(t, { sunAz = 0.2, sunEl = 0.18 } = {}) {
  return (dx, dy, dz, X, Y) => {
    const e = dy, a = Math.atan2(dx, -dz);
    let c = mixCol([0.88, 0.86, 0.78], [0.36, 0.56, 0.82], clamp01(e * 2.6));
    const sd = Math.hypot(a - sunAz, e - sunEl);
    if (sd < 0.05) c = [1.0, 0.98, 0.9];
    else if (sd < 0.35) c = mixCol(c, [1.0, 0.94, 0.78], (1 - sd / 0.35) * 0.55);
    const n = fbm3(a * 2 + t * 0.01, e * 9, 3.5, 12, 3);
    if (n > 0.66 && e > 0.06) c = mixCol(c, [1.0, 0.98, 0.94], 0.6);
    return c;
  };
}

// ---------- lights ----------
export const STORM_LIGHT = { dir: [-0.4, 0.75, 0.5], color: [1.02, 1.08, 1.18], ambSky: [0.46, 0.52, 0.62], ambGround: [0.24, 0.28, 0.32], rimDir: [0.5, 0.4, -0.8], rimColor: [0.8, 0.9, 1.0], bands: 3, shadowK: 6 };
export const DAY_LIGHT = { dir: [0.4, 0.8, -0.4], color: [1.08, 1.05, 1.0], ambSky: [0.62, 0.66, 0.7], ambGround: [0.42, 0.44, 0.44], rimDir: [-0.5, 0.4, -0.8], rimColor: [1, 1, 1], bands: 3, shadowK: 7 };
export const COLD_LIGHT = { dir: [0.5, 0.65, 0.4], color: [1.18, 1.14, 1.06], ambSky: [0.6, 0.68, 0.78], ambGround: [0.5, 0.48, 0.44], rimDir: [-0.4, 0.5, -0.8], rimColor: [0.95, 0.98, 1.0], bands: 3, shadowK: 7 };
export const SUN_LIGHT = { dir: [0.3, 0.5, -0.8], color: [1.25, 1.12, 0.92], ambSky: [0.6, 0.64, 0.7], ambGround: [0.46, 0.44, 0.4], rimDir: [0.2, 0.4, -0.9], rimColor: [1.0, 0.92, 0.72], bands: 3, shadowK: 7 };
export const OUTLINE = { mul: 0.38, tint: [0.06, 0.07, 0.1] };

/** Draw a world: the sea plane plus objects and sphere crowds, then bloom. */
export function drawWorld(g, { camera, sea, sky, light, objects = [], spheres = [], fog = null, bloomK = 0.35, outline = OUTLINE, near = 45 }) {
  const base = near > 0 ? -(sea.amp ?? 1.5) * 0.75 : 0;
  const objs = near > 0 ? [seaSurface(sea, { center: [camera.pos[0] + (camera.target[0] - camera.pos[0]) * 0.3, camera.pos[2] + (camera.target[2] - camera.pos[2]) * 0.3], radius: near, base }), ...objects] : objects;
  render3d(g.fb, { camera, light, sky, ground: seaPlane(sea, { y: base }), objects: objs, spheres, outline, fog, levels: 48 });
  if (bloomK > 0) bloom(g.fb, { threshold: 0.82, strength: bloomK, radius: 3 });
}

/** A camera height that clears the swell: above the highest water within `ahead` m along the view (smoothed). */
export function camClear(sea, x, z, dir = [0, -1], { ahead = 5, lift = 0.7, follow = 0.6 } = {}) {
  let top = -9;
  for (let k = 0; k <= 4; k++) top = Math.max(top, seaHeight(x + dir[0] * ahead * k / 4, z + dir[1] * ahead * k / 4, sea));
  return Math.max(top + lift * 0.6, seaHeight(x, z, sea) * follow + lift);
}

/** A toy riding the sea at (x, z): its waterline follows the wave height and it tilts with the slope. */
export function floatingToy(sea, { kind, x, z, yaw = 0, scale = 0.12, face = {}, fade = 0, crack = 0, id, sink = 0, bob = 1 }) {
  const tl = seaTilt(x, z, sea, scale * 1.2);
  const y0 = seaHeight(x, z, sea);
  return bathToy({ kind, pos: [x, y0 * bob + (0.04 - sink) * scale, z], yaw, pitch: tl.pitch * 0.8 * bob, roll: tl.roll * 0.8 * bob, scale, face, fade, crack, id: id || `toy-${kind}-${x.toFixed(1)}` });
}

/** Rain over the frame: slanted bright streaks on a 2D pass (seeded per streak, falling with t). */
export function rain(fb, t, { n = 140, len = 9, slant = 0.35, alpha = 0.35, color = [0.75, 0.82, 0.9], seed = 3 } = {}) {
  const W = fb.w, H = fb.h, d = fb.data;
  const cr = Math.round(color[0] * 255), cg = Math.round(color[1] * 255), cb = Math.round(color[2] * 255);
  for (let i = 0; i < n; i++) {
    const sp = 900 + 500 * hash3(i, seed, 1, 0);
    const x0 = hash3(i, seed, 2, 0) * (W + 200) - 100;
    const y0 = ((hash3(i, seed, 3, 0) * (H + 80) + t * sp) % (H + 80)) - 40;
    const L = len * (0.6 + 0.8 * hash3(i, seed, 4, 0));
    for (let k = 0; k < L; k++) {
      const x = Math.round(x0 - (y0 + k) * slant + t * sp * slant * 0), y = Math.round(y0 + k);
      const xx = Math.round(x0 + (y0 + k - y0) * -slant + 0);
      if (xx < 0 || xx >= W || y < 0 || y >= H) continue;
      const idx = y * W + xx;
      const p = d[idx];
      const r = p & 255, gg = (p >>> 8) & 255, b = (p >>> 16) & 255;
      d[idx] = (255 << 24) | (Math.round(b + (cb - b) * alpha) << 16) | (Math.round(gg + (cg - gg) * alpha) << 8) | Math.round(r + (cr - r) * alpha);
    }
  }
}
