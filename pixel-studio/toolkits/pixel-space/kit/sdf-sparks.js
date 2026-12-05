// Friction sparks and smoke for a metal-on-concrete scrape (a nose sliding on a runway, a car's exhaust dragging, a hull on
// rock), for scenes rendered with kit/sdf.js. Sparks are drawn on the finished frame (after render3d) as short additive
// streaks, projected with the scene's camera; smoke is a sphereSet the renderer lights like any object. No flames, no fire.
//
//   render3d(fb, { ..., spheres: [scrapeSmoke({ origin, t, on: [t0, t1] })] });
//   scrapeSparks(fb, camera, { origin, dir, t, on: [t0, t1], ground: 0 });
// origin: a world point [x, y, z] or a function (time) -> point (the contact point moves with the slide). dir: the direction
// the sparks are thrown (unit-ish, usually backward along the slide, a little up). Particles are born at `rate` per second
// while t is inside `on`, each with a hashed speed, spread and life, fall under `gravity`, skip along the ground, cool from
// white-gold to orange to a dull red, and are drawn as 1-2 px streaks whose length is their motion over `shutter` seconds.
// Pure function of its arguments: no clocks, no randomness (integer hashes only).

import { sphereSet, hash3, clamp01, mixCol, lastDepth } from "./sdf.js";
import { projectPoint } from "./sdf-planet.js";

const { floor, ceil, max, min, abs, sqrt } = Math;
const at = (o, te) => (typeof o === "function" ? o(te) : o);
const rd = (p) => [p & 255, (p >>> 8) & 255, (p >>> 16) & 255];
const wr = (fb, i, r, g, b) => { fb.data[i] = (0xff000000 | (min(255, max(0, b | 0)) << 16) | (min(255, max(0, g | 0)) << 8) | min(255, max(0, r | 0))) >>> 0; };

/** Particle state for spark k born at te, seen at time t; null when dead. */
function spark(k, te, t, o) {
  const a = t - te;
  const life = o.life * (0.45 + 0.9 * hash3(k, 1, 7, o.seed));
  if (a < 0 || a > life) return null;
  const p0 = at(o.origin, te), d = o.dir;
  const sp = o.speed * (0.45 + 0.9 * hash3(k, 2, 7, o.seed));
  const sx = (hash3(k, 3, 7, o.seed) - 0.5) * 2 * o.spread, sy = hash3(k, 4, 7, o.seed) * o.spread * o.lift, sz = (hash3(k, 5, 7, o.seed) - 0.5) * 2 * o.spread;
  const cv = o.carry ? at(o.carry, te) : null;
  const vx = (d[0] + sx) * sp + (cv ? cv[0] : 0), vy = (d[1] + sy) * sp + (cv ? cv[1] : 0), vz = (d[2] + sz) * sp + (cv ? cv[2] : 0);
  const pos = (q) => {
    let y = p0[1] + vy * q - 0.5 * o.gravity * q * q;
    // skip along the ground: fold below-ground travel back up with a loss
    if (o.ground != null && y < o.ground) y = o.ground + (o.ground - y) * 0.25;
    return [p0[0] + vx * q, y, p0[2] + vz * q];
  };
  return { a, life, p: pos(a), q: pos(max(0, a - o.shutter)) };
}

/** Additive spark streaks on a finished frame. Options: origin, dir, t, on [t0, t1], rate (/s), life (s), speed (m/s),
 *  spread (0-1), gravity (m/s^2), ground (y or null), shutter (s), seed, strength 0-1+, hot / warm / cool colours 0-1. */
export function scrapeSparks(fb, camera, opts = {}) {
  const o = { dir: [0, 0.25, -1], t: 0, on: [0, 1e9], rate: 140, life: 0.55, speed: 13, spread: 0.45, lift: 0.9, gravity: 9.8, ground: null, shutter: 1 / 40, seed: 5, strength: 1,
    carry: null, occlude: false, hot: [1.0, 0.95, 0.75], warm: [1.0, 0.62, 0.22], cool: [0.75, 0.25, 0.08], ...opts };
  const T = o.occlude ? lastDepth(fb.w, fb.h) : null, cp = camera.pos;
  const hidden = (p, x, y) => { if (!T) return false; const z = T[y * fb.w + x]; return Math.hypot(p[0] - cp[0], p[1] - cp[1], p[2] - cp[2]) > z + 0.35; };
  const t = o.t, k0 = max(ceil((max(o.on[0], t - o.life * 1.4)) * o.rate), 0), k1 = floor(min(o.on[1], t) * o.rate);
  for (let k = k0; k <= k1; k++) {
    const te = k / o.rate;
    const s = spark(k, te, t, o);
    if (!s) continue;
    const A = projectPoint(camera, fb.w, fb.h, s.p), B = projectPoint(camera, fb.w, fb.h, s.q);
    if (!A || !B) continue;
    const u = s.a / s.life;
    const c = u < 0.3 ? mixCol(o.hot, o.warm, u / 0.3) : mixCol(o.warm, o.cool, (u - 0.3) / 0.7);
    const k2 = o.strength * (1 - u * 0.6);
    const L = Math.hypot(A.x - B.x, A.y - B.y), n = max(1, ceil(L));
    for (let j = 0; j <= n; j++) {
      const x = floor(B.x + (A.x - B.x) * (j / n)), y = floor(B.y + (A.y - B.y) * (j / n));
      if (x < 0 || y < 0 || x >= fb.w || y >= fb.h) continue;
      if (T) { const f = j / n, pp = [s.q[0] + (s.p[0] - s.q[0]) * f, s.q[1] + (s.p[1] - s.q[1]) * f, s.q[2] + (s.p[2] - s.q[2]) * f]; if (hidden(pp, x, y)) continue; }
      const i = y * fb.w + x, cc = rd(fb.data[i]);
      const head = j === n ? 1 : 0.55 + 0.45 * (j / n);
      wr(fb, i, cc[0] + 255 * c[0] * k2 * head, cc[1] + 255 * c[1] * k2 * head, cc[2] + 255 * c[2] * k2 * head);
    }
  }
}

/** Grey friction smoke as a sphereSet: puffs born at `rate` per second while t is inside `on` at origin (point or function),
 *  growing to `size` m, rising at `rise` m/s, drifting with `wind` [m/s x, z]; each shrinks away at the end of its life so the
 *  cloud thins without transparency. Options: t, seed, rate, life, size, rise, wind, on, ground, color, max. */
export function scrapeSmoke(opts = {}) {
  const o = { t: 0, seed: 9, rate: 14, life: 2.6, size: 1.6, rise: 0.8, wind: [0.6, 0.3], on: [0, 1e9], ground: null, color: [0.62, 0.58, 0.54], max: 80, ...opts };
  const X = [], Y = [], Z = [], R = [], C = [];
  const t = o.t, k0 = max(ceil(max(o.on[0], t - o.life) * o.rate), 0), k1 = floor(min(o.on[1], t) * o.rate);
  for (let k = k1; k >= k0 && X.length < o.max; k--) {
    const te = k / o.rate, a = t - te;
    const life = o.life * (0.7 + 0.6 * hash3(k, 1, 3, o.seed));
    if (a < 0 || a > life) continue;
    const u = a / life;
    const p = at(o.origin, te);
    const r = o.size * (0.35 + 0.65 * sqrt(u)) * (u > 0.75 ? 1 - (u - 0.75) / 0.25 : 1) * (0.7 + 0.6 * hash3(k, 2, 3, o.seed));
    if (r < 0.05) continue;
    const jx = (hash3(k, 3, 3, o.seed) - 0.5) * o.size, jz = (hash3(k, 4, 3, o.seed) - 0.5) * o.size;
    let y = p[1] + o.rise * a + r * 0.6;
    if (o.ground != null) y = max(y, o.ground + r * 0.7);
    X.push(p[0] + o.wind[0] * a + jx); Y.push(y); Z.push(p[2] + o.wind[1] * a + jz); R.push(r); C.push(u);
  }
  return sphereSet({ n: X.length, x: X, y: Y, z: Z, r: R, outline: false, shadowOnGround: true, shadowStrength: 0.25, material: (h) => {
    const u = C[h.part] ?? 0;
    const c = mixCol([o.color[0] * 0.8, o.color[1] * 0.78, o.color[2] * 0.76], o.color, u);
    h.r = c[0]; h.g = c[1]; h.b = c[2]; h.wrap = 0.6; h.rim = 0.6; h.spec = 0;
  } });
}

/** Translucent friction smoke drawn on the finished frame (after render3d, like the sparks): soft grey puffs born at `rate`
 *  per second at origin (point or function of time) while t is inside `on`, growing to `size` m, rising at `rise` m/s and
 *  drifting with `wind` [m/s x, z] (aft and up of the contact), each thinning out over its life; drawn as an ordered-dither
 *  (Bayer 4x4) mix toward `color`, never an opaque blob. Options: t, seed, rate, life, size, rise, wind, on, ground, color,
 *  opacity (0-1, the densest a puff gets), max. */
export function smokeVeil(fb, camera, opts = {}) {
  const o = { t: 0, seed: 9, rate: 16, life: 2.2, size: 1.6, rise: 0.9, wind: [0.6, 0.3], on: [0, 1e9], ground: null, color: [0.66, 0.64, 0.62], opacity: 0.55, max: 90, carry: null, carryDecay: 0.8, occlude: false, ...opts };
  const T = o.occlude ? lastDepth(fb.w, fb.h) : null, cp = camera.pos;
  const t = o.t, k0 = max(ceil(max(o.on[0], t - o.life * 1.3) * o.rate), 0), k1 = floor(min(o.on[1], t) * o.rate);
  const B4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  const acc = new Float32Array(fb.w * fb.h);
  let n = 0;
  for (let k = k1; k >= k0 && n < o.max; k--) {
    const te = k / o.rate, a = t - te;
    const life = o.life * (0.7 + 0.6 * hash3(k, 1, 3, o.seed));
    if (a < 0 || a > life) continue;
    const u = a / life, p = at(o.origin, te);
    const r = o.size * (0.3 + 0.7 * sqrt(u)) * (0.75 + 0.5 * hash3(k, 2, 3, o.seed));
    const jx = (hash3(k, 3, 3, o.seed) - 0.5) * o.size, jz = (hash3(k, 4, 3, o.seed) - 0.5) * o.size;
    let y = p[1] + o.rise * a + r * 0.4;
    if (o.ground != null) y = max(y, o.ground + r * 0.5);
    // carry: the puff keeps some of the moving source's velocity (decaying), so smoke from a sliding nose stays near the nose
    const cv = o.carry ? at(o.carry, te) : null, ca = cv ? (1 - Math.exp(-a * o.carryDecay)) / o.carryDecay : 0;
    const P3 = [p[0] + o.wind[0] * a + jx + (cv ? cv[0] * ca : 0), y, p[2] + o.wind[1] * a + jz + (cv ? cv[2] * ca : 0)];
    const C = projectPoint(camera, fb.w, fb.h, P3);
    if (!C) continue;
    const dist = T ? Math.hypot(P3[0] - cp[0], P3[1] - cp[1], P3[2] - cp[2]) : 0;
    const R = r * C.scale; if (R < 0.6) continue;
    const dens = o.opacity * (1 - u) * (u < 0.08 ? u / 0.08 : 1);
    for (let yy = max(0, floor(C.y - R)); yy <= min(fb.h - 1, ceil(C.y + R)); yy++) for (let xx = max(0, floor(C.x - R)); xx <= min(fb.w - 1, ceil(C.x + R)); xx++) {
      const d2 = ((xx + 0.5 - C.x) ** 2 + (yy + 0.5 - C.y) ** 2) / (R * R);
      if (d2 >= 1) continue;
      const i = yy * fb.w + xx;
      if (T && dist - r > T[i] + 0.3) continue;
      acc[i] = acc[i] + dens * (1 - d2) ** 1.6 * (1 - acc[i]);
    }
    n++;
  }
  for (let y = 0; y < fb.h; y++) for (let x = 0; x < fb.w; x++) {
    const i = y * fb.w + x, a = acc[i];
    if (a < 0.02) continue;
    // quantise the opacity to quarter steps with the Bayer threshold (the house's dithered translucency)
    const q = min(1, floor(a * 4 + B4[((y & 3) << 2) | (x & 3)] / 16) / 4);
    if (q <= 0) continue;
    const cc = rd(fb.data[i]);
    wr(fb, i, cc[0] + (o.color[0] * 255 - cc[0]) * q, cc[1] + (o.color[1] * 255 - cc[1]) * q, cc[2] + (o.color[2] * 255 - cc[2]) * q);
  }
}

export const meta = [
  { name: "sdfSparks.smokeVeil", tags: ["fx", "smoke", "scrape", "translucent", "post"], params: { origin: "point | fn", t: "s", on: "[t0, t1]", rate: "/s", life: "s", size: "m", rise: "m/s", wind: "[m/s, m/s]", opacity: "0-1", carry: "[vx,vy,vz] | (te) => v (source velocity the puff keeps, decaying)", occlude: "bool (hide behind the last render3d's surfaces)" },
    note: "translucent grey friction smoke drawn after render3d (ordered-dither mix, soft puffs that rise and drift aft, thinning out); use instead of scrapeSmoke when the smoke must not read as solid" },
  { name: "sdfSparks.scrapeSparks", tags: ["fx", "sparks", "scrape", "friction", "3d", "post"], params: { origin: "[x,y,z] | (t) => point", dir: "[x,y,z]", t: "s", on: "[t0, t1]", rate: "/s", life: "s", speed: "m/s", spread: "0-1", lift: "vertical spread factor (0.9)", carry: "[vx,vy,vz] | (te) => v (velocity of the moving source)", occlude: "bool (depth-test against the last render3d)", ground: "y | null", strength: "0-1+" },
    note: "additive friction-spark streaks drawn after render3d, projected with the scene camera, cooling white-gold -> orange -> red, skipping on the ground; no flames" },
  { name: "sdfSparks.scrapeSmoke", tags: ["fx", "smoke", "scrape", "3d", "sdf"], params: { origin: "point | fn", t: "s", on: "[t0, t1]", rate: "/s", life: "s", size: "m", rise: "m/s", wind: "[m/s, m/s]" },
    note: "grey friction smoke as a lit sphereSet that grows, rises, drifts and shrinks away (no transparency)" },
];
