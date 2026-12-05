// Coins for the SDF renderer (kit/sdf.js): a minted coin with raised relief on both faces, a reeded edge and a
// raised rim; a tumbling-coin pose that follows real torque-free motion (the face normal precesses on a cone about
// the angular-momentum axis: a clean flip, a wobbly flip, a flat "pizza" spin are one parameter apart); a stack of
// coins (a tower whose height is a count); and a ground material that carpets a plane with thousands of coins.
//
// Coin space: the coin's face normal is +y (the "heads" face), radius `radius`, half thickness `thick`.
// Heads relief is drawn in face coordinates u = x / R, v = -z / R (seen from +y with -z up the face);
// tails is mirrored so it reads the right way round when the coin is turned over about x.
//
// Built-in reliefs (pass a function (u, v) -> 0..1 for anything else):
//   face  { mood: "happy" | "wow" | "smug" | "dizzy" | "worry", blink 0-1, wink 0-1 (left eye), look [x, y] }  a cheerful
//         embossed face with eyes, brows and a mouth (the coin can be a hero with a face)
//   tail  a whale's tail over three waves (literal "tails")
//   star  a five-point star
// Pure functions of their arguments: no clocks, no randomness (integer hashes only).

import { sdfObject, setPart, clamp01, mix, mixCol, smoothstep, hash3, lodFade, noise3 } from "./sdf.js";
import { mul3, tr3, ap3 } from "./sdf-assets.js";

const { sqrt, abs, min, max, sin, cos, atan2, floor, PI } = Math;
const fract = (v) => v - floor(v);

/** Metal palettes: base albedo, the toned field between raised parts, the polished highlight, the deep patina. */
export const COIN_METALS = {
  gold: { base: [1.0, 0.76, 0.3], field: [0.9, 0.56, 0.2], hi: [1.0, 0.96, 0.72], deep: [0.3, 0.12, 0.04] },
  copper: { base: [1.0, 0.58, 0.3], field: [0.82, 0.38, 0.16], hi: [1.0, 0.86, 0.66], deep: [0.28, 0.09, 0.04] },
  bronze: { base: [0.78, 0.46, 0.22], field: [0.58, 0.3, 0.12], hi: [0.98, 0.78, 0.5], deep: [0.22, 0.09, 0.04] },
  silver: { base: [0.82, 0.84, 0.86], field: [0.56, 0.58, 0.62], hi: [1, 1, 0.98], deep: [0.2, 0.2, 0.24] },
};

// ---------- orientation ----------

/** Rotation matrix (row-major 3x3) about a unit axis by angle a. */
export function axisAngle(ax, ay, az, a) {
  const c = cos(a), s = sin(a), C = 1 - c;
  return [
    c + ax * ax * C, ax * ay * C - az * s, ax * az * C + ay * s,
    ay * ax * C + az * s, c + ay * ay * C, ay * az * C - ax * s,
    az * ax * C - ay * s, az * ay * C + ax * s, c + az * az * C,
  ];
}

/**
 * The pose of a tumbling coin that started heads up (normal = +y) and was launched with its angular momentum M at
 * angle `psi` from the starting normal (Diaconis, Holmes and Montgomery 2007: the one parameter of the coin toss).
 *   psi = PI/2: a clean flip (M horizontal), heads up half the time;  psi < PI/2: a wobbly flip (the normal precesses
 *   on a cone about a tilted M), heads up more than half the time;  psi = 0: the "pizza" spin, never turns over.
 * theta: rotation angle about M so far (radians); az: compass direction of M (radians about y); spin: extra rotation
 * of the coin about its own normal (cosmetic: turns the relief). Returns { R, RT, ny (normal's up component), heads }.
 */
export function coinPose({ psi = PI / 2, theta = 0, az = 0, spin = 0, start = 1 } = {}) {
  const Mx = sin(psi) * cos(az), My = cos(psi), Mz = sin(psi) * sin(az);
  let R = axisAngle(Mx, My, Mz, theta);
  if (spin) R = mul3(R, axisAngle(0, 1, 0, spin));
  if (start < 0) R = mul3(R, axisAngle(1, 0, 0, PI));
  const ny = R[4];
  return { R, RT: tr3(R), ny, heads: ny >= 0 };
}

/** Share of a full turn about M that the starting face spends up, for a given psi (0.5 = clean flip, 1 = pizza). */
export function faceUpShare(psi) {
  const c2 = cos(psi) ** 2, s2 = sin(psi) ** 2;
  if (s2 < 1e-9) return 1;
  const k = -c2 / s2; // heads up while cos(theta) > k
  if (k <= -1) return 1;
  return Math.acos(k) / PI;
}

// ---------- reliefs (u, v in -1..1, return height 0..1; paint() fills colour hints) ----------

const ell = (u, v, cx, cy, rx, ry) => ((u - cx) / rx) ** 2 + ((v - cy) / ry) ** 2;
const band = (d, w) => 1 - smoothstep(w * 0.55, w, abs(d));

/** Beaded ring near the edge of the field (shared by the built-in reliefs). */
function beads(u, v, n = 30, rr = 0.8, size = 0.035) {
  const a = atan2(v, u), r = sqrt(u * u + v * v);
  const k = Math.round((a / (2 * PI)) * n);
  const ca = (k / n) * 2 * PI;
  const dx = u - rr * cos(ca), dy = v - rr * sin(ca);
  void r;
  return 1 - smoothstep(size * 0.6, size, sqrt(dx * dx + dy * dy));
}

/** The face relief: returns { h, ink } where ink marks pupils and the mouth's inside (painted dark). */
export function faceRelief(u, v, f = {}) {
  const mood = f.mood || "happy";
  const blink = f.blink || 0, wink = f.wink || 0;
  const look = f.look || [0, 0];
  let h = beads(u, v), ink = 0;
  // eyes
  for (const s of [-1, 1]) {
    const cx = s * 0.26, cy = 0.14;
    const shut = s < 0 ? max(blink, wink) : blink;
    const big = mood === "wow" ? 1.25 : mood === "dizzy" ? 1.1 : 1;
    const rx = 0.12 * big, ry = 0.16 * big * (1 - 0.88 * shut);
    const e = ell(u, v, cx, cy, rx, ry);
    if (shut > 0.6) {
      // a closed eye: a happy arc
      const arc = cy - 0.03 + 2.2 * (u - cx) ** 2;
      if (abs(u - cx) < 0.13 && abs(v - arc) < 0.035) h = max(h, 1);
    } else if (e < 1) {
      h = max(h, 0.9 + 0.1 * (1 - e));
      if (mood === "dizzy") {
        const a = atan2(v - cy, u - cx), r = sqrt(e);
        if (abs(fract((a / (2 * PI)) * s + r * 1.6) - 0.5) < 0.16) ink = 1;
      } else {
        const px = cx + look[0] * 0.05, py = cy - 0.02 + look[1] * 0.05;
        if (ell(u, v, px, py, 0.058 * big, 0.075 * big) < 1) ink = 1;
      }
    }
    // brows
    const tilt = mood === "worry" ? -s * 0.08 : mood === "smug" ? s * 0.06 : mood === "wow" ? 0 : 0;
    const by = cy + 0.26 * big + (mood === "wow" ? 0.05 : 0) + tilt * (u - cx) / 0.12;
    if (abs(u - cx) < 0.13 && abs(v - by) < 0.03) h = max(h, 0.8);
  }
  // cheeks
  for (const s of [-1, 1]) { const c = ell(u, v, s * 0.42, -0.12, 0.1, 0.08); if (c < 1) h = max(h, 0.45 * (1 - c)); }
  // mouth
  if (mood === "wow") {
    const e = ell(u, v, 0, -0.3, 0.11, 0.14);
    if (e < 1) { h = max(h, e > 0.45 ? 1 : 0.2); if (e <= 0.45) ink = 1; }
  } else if (mood === "worry") {
    const arc = -0.38 + 1.1 * (0.2 ** 2 - u * u);
    if (abs(u) < 0.2 && abs(v - arc) < 0.04) h = max(h, 1);
  } else {
    const w = mood === "smug" ? 0.22 : 0.3;
    const sk = mood === "smug" ? 0.5 * u : 0;
    const arc = -0.2 - 1.3 * (w * w - u * u) + sk;
    if (abs(u) < w && abs(v - arc) < 0.045) h = max(h, 1);
    if (mood === "happy" && abs(u) < w * 0.8 && v < arc - 0.02 && v > -0.2 - 1.6 * (w * w - u * u)) { h = max(h, 0.3); ink = 0.6; }
  }
  return { h, ink };
}

/** The tails relief: a whale's tail (a crescent of flukes with a notch) rising out of three waves. */
export function tailRelief(u, v) {
  let h = beads(u, v);
  // the flukes: inside one circle, outside another set higher: a crescent whose tips point up
  const inA = u * u + (v - 0.02) ** 2 < 0.46 ** 2, inB = u * u + (v - 0.3) ** 2 < 0.44 ** 2;
  if (inA && !inB && v > -0.05 && !(abs(u) < 0.035 && v > 0.08)) h = max(h, 1);
  // the stalk, narrowing down into the water
  if (abs(u) < 0.085 - 0.06 * clamp01((0.0 - v) / 0.3) && v > -0.32 && v < 0.02) h = max(h, 1);
  // waves
  for (let k = 0; k < 3; k++) {
    const y0 = -0.36 - k * 0.12, w = 0.52 - k * 0.1;
    const wave = y0 + 0.035 * sin(u * 15 + k * 1.3);
    if (abs(u) < w && abs(v - wave) < 0.028) h = max(h, 0.8);
  }
  return { h, ink: 0 };
}

/** A five-point star relief. */
export function starRelief(u, v) {
  let h = beads(u, v);
  const a = atan2(v, u) - PI / 2, r = sqrt(u * u + v * v);
  const k = abs(fract((a / (2 * PI)) * 5 + 0.5) - 0.5) * 2;
  if (r < mix(0.22, 0.52, 1 - k)) h = max(h, 1);
  return { h, ink: 0 };
}

const RELIEFS = { face: faceRelief, tail: tailRelief, star: starRelief, plain: (u, v) => ({ h: beads(u, v), ink: 0 }) };
const reliefOf = (spec) => {
  if (!spec) return RELIEFS.plain;
  if (typeof spec === "function") return spec;
  const fn = RELIEFS[spec.kind || "plain"] || RELIEFS.plain;
  return (u, v) => fn(u, v, spec);
};

// ---------- the coin ----------

/**
 * A coin as an sdfObject.
 *   pos [x,y,z], R (3x3 from coinPose) or none (flat, heads up), radius, thick (half thickness), relief (height of the
 *   relief as a share of the radius, default 0.035), heads / tails: relief specs ({ kind: "face", mood, ... } or a function),
 *   metal: COIN_METALS key or { base, field, hi, deep }, glow 0-1 (adds emission to the polished parts), id.
 */
export function coin({ pos = [0, 0, 0], R = null, radius = 1, thick = 0.075, relief = 0.035, heads = { kind: "face" }, tails = { kind: "tail" }, metal = "gold", glow = 0, id = "coin", outline = true } = {}) {
  const M = typeof metal === "string" ? COIN_METALS[metal] : metal;
  const Rm = R || [1, 0, 0, 0, 1, 0, 0, 0, 1], RT = tr3(Rm);
  const hTop = reliefOf(heads), hBot = reliefOf(tails);
  const A = relief, T = thick, rc = Math.min(0.03, T * 0.4);
  const q = [0, 0, 0];
  const surf = (x, y, z) => {
    // coin-space point (radius 1) -> { d, part }
    const r = sqrt(x * x + z * z);
    const top = y >= 0;
    const u = x, v = top ? -z : z;
    let hh = 0;
    if (r < 0.86) hh = (top ? hTop(u, v) : hBot(u, v)).h * A;
    const rim = smoothstep(0.84, 0.88, r) * (1 - smoothstep(0.96, 1.0, r)) * A * 0.85;
    const th = T + max(hh, rim);
    const dx = r - 1 + rc, dy = abs(y) - th + rc;
    const d = min(max(dx, dy), 0) + sqrt(max(dx, 0) ** 2 + max(dy, 0) ** 2) - rc;
    return { d, part: dx > dy ? 3 : top ? 1 : 2 };
  };
  const map = (px, py, pz) => {
    ap3(RT, px / radius, py / radius, pz / radius, q);
    const s = surf(q[0], q[1], q[2]);
    setPart(s.part);
    return s.d * radius * 0.8;
  };
  const material = (h) => {
    ap3(RT, h.lx / radius, h.ly / radius, h.lz / radius, q);
    const x = q[0], y = q[1], z = q[2];
    const r = sqrt(x * x + z * z);
    let c = M.base, emit = 0;
    h.spec = 0.85; h.shin = 34; h.rim = 1.1; h.wrap = 0.05;
    if (h.part === 3) {
      // reeded edge: fine vertical grooves (faded out when they would shimmer)
      const a = atan2(z, x);
      const g = fract((a / (2 * PI)) * 90);
      const k = lodFade((2 * PI * radius) / 90, h.px);
      c = mixCol(c, g < 0.45 ? M.field : M.base, k * 0.8);
      h.spec = 0.6;
    } else {
      const top = y >= 0;
      const u = x, v = top ? -z : z;
      const rel = r < 0.86 ? (top ? hTop(u, v) : hBot(u, v)) : { h: 0, ink: 0 };
      const rim = r > 0.84 && r < 0.98;
      if (rim || rel.h > 0.5) { c = mixCol(M.base, M.hi, 0.35); emit = 0.25; }
      else if (rel.h > 0.1) c = M.base;
      else c = M.field;
      if (rel.ink > 0.5) { c = M.deep; h.spec = 0.1; emit = 0; }
      // a faint mottled tone so big faces are not one flat colour
      const n = noise3(x * 7, y * 7, z * 7, 3);
      c = [c[0] * (0.93 + 0.12 * n), c[1] * (0.93 + 0.12 * n), c[2] * (0.93 + 0.12 * n)];
    }
    h.r = c[0]; h.g = c[1]; h.b = c[2];
    if (glow > 0 && emit > 0) { h.er = M.hi[0] * glow * emit; h.eg = M.hi[1] * glow * emit; h.eb = M.hi[2] * glow * emit; }
  };
  return sdfObject({ id, map, bound: [0, 0, 0, radius * 1.06], origin: pos, material, outline });
}

// ---------- a stack of coins ----------

/**
 * A tower of `count` coins (a bar chart you can count). pos is the bottom centre; coins are `radius` wide and
 * 2*thick tall each; seeded jitter staggers them; the top coin shows `top` relief (heads spec). metal as for coin().
 * `rise` 0-1 grows the tower from nothing (the count fills in from the bottom).
 */
export function coinStack({ pos = [0, 0, 0], count = 20, radius = 1, thick = 0.075, seed = 1, jitter = 0.06, top = { kind: "face" }, metal = "gold", rise = 1, id = "stack" } = {}) {
  const M = typeof metal === "string" ? COIN_METALS[metal] : metal;
  const n = Math.max(0, count * rise);
  const H = n * 2 * thick;
  const relTop = reliefOf(top);
  const off = (k) => [(hash3(k, 1, 7, seed) - 0.5) * 2 * jitter * radius, (hash3(k, 2, 7, seed) - 0.5) * 2 * jitter * radius];
  const map = (x, y, z) => {
    if (n <= 0) return 1e3;
    const k = Math.max(0, Math.min(Math.ceil(n) - 1, floor(y / (2 * thick))));
    let best = 1e9;
    for (let j = k - 1; j <= k + 1; j++) {
      if (j < 0 || j > Math.ceil(n) - 1) continue;
      const [ox, oz] = off(j);
      const yc = (j + 0.5) * 2 * thick;
      const r = sqrt((x - ox) ** 2 + (z - oz) ** 2);
      const dx = r - radius + 0.02 * radius, dy = abs(y - yc) - thick + 0.012 * radius;
      let d = min(max(dx, dy), 0) + sqrt(max(dx, 0) ** 2 + max(dy, 0) ** 2) - 0.012 * radius;
      if (j === Math.ceil(n) - 1 && y > yc) {
        const u = (x - ox) / radius, v = -(z - oz) / radius;
        if (u * u + v * v < 0.74) d -= relTop(u, v).h * 0.035 * radius;
      }
      best = min(best, d);
    }
    setPart(1);
    return best * 0.85;
  };
  const material = (h) => {
    const y = h.ly;
    const k = Math.max(0, floor(y / (2 * thick)));
    const [ox, oz] = off(Math.min(k, Math.ceil(n) - 1));
    const u = (h.lx - ox) / radius, v = -(h.lz - oz) / radius;
    let c = M.base;
    h.spec = 0.8; h.shin = 30; h.rim = 1.1;
    if (h.ny > 0.7) {
      const rel = u * u + v * v < 0.74 ? relTop(u, v) : { h: 0, ink: 0 };
      c = rel.h > 0.5 || u * u + v * v > 0.7 ? mixCol(M.base, M.hi, 0.35) : M.field;
      if (rel.ink > 0.5) c = M.deep;
    } else {
      // edge: reeds and a dark seam between coins
      const f = fract(y / (2 * thick));
      if (f < 0.1 || f > 0.9) c = M.deep;
      else { const g = fract((atan2(h.lz - oz, h.lx - ox) / (2 * PI)) * 70); c = mixCol(c, g < 0.45 ? M.field : M.base, lodFade((2 * PI * radius) / 70, h.px) * 0.7); }
      c = mixCol(c, M.hi, 0.15 * hash3(k, 4, 2, seed));
    }
    h.r = c[0]; h.g = c[1]; h.b = c[2];
  };
  return sdfObject({ id, map, bound: [0, H / 2, 0, Math.hypot(H / 2, radius * (1 + jitter * 2)) + 0.01], origin: pos, material });
}

// ---------- a carpet of coins (ground material) ----------

/**
 * Material for groundPlane(): the plane covered in hex-packed coins, each gold (share `share`) or bronze, with a bevel
 * highlight, a tiny face on the near ones and a dark gap between. `fill` 0-1 sweeps the coins in from `origin` outward
 * (radius grows), beyond which the base material shows; pitch is the coin spacing in world units.
 */
export function coinCarpet({ pitch = 1, share = 0.5, seed = 1, fill = 1, reach = 200, origin = [0, 0], base = null, light = [-0.5, -0.6], metals = ["gold", "bronze"] } = {}) {
  const A = COIN_METALS[metals[0]], B = COIN_METALS[metals[1]];
  const ll = Math.hypot(light[0], light[1]);
  const lx = light[0] / ll, lz = light[1] / ll;
  return (h) => {
    const x = h.x / pitch, z = h.z / pitch;
    // hex grid: rows offset by half a cell
    const row = Math.round(z / 0.866);
    const off = (row & 1) * 0.5;
    const col = Math.round(x - off);
    let best = 9, bc = 0, br = 0, bx = 0, bz = 0;
    for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
      const r2 = row + dr, c2 = col + dc;
      const cx = c2 + ((r2 & 1) * 0.5) + (hash3(c2, r2, 1, seed) - 0.5) * 0.12, cz = r2 * 0.866 + (hash3(c2, r2, 2, seed) - 0.5) * 0.12;
      const d = (x - cx) ** 2 + (z - cz) ** 2;
      if (d < best) { best = d; bc = c2; br = r2; bx = x - cx; bz = z - cz; }
    }
    const dist = Math.hypot(h.x - origin[0], h.z - origin[1]);
    const inside = dist < fill * reach + (hash3(bc, br, 5, seed) - 0.5) * 3 * pitch;
    const rr = sqrt(best);
    if (!inside || rr > 0.47) {
      if (base) return base(h);
      h.r = 0.2; h.g = 0.1; h.b = 0.05; h.spec = 0; return;
    }
    const gold = hash3(bc, br, 3, seed) < share;
    const M = gold ? A : B;
    const bev = smoothstep(0.33, 0.46, rr);
    const lit = (bx * lx + bz * lz) / (rr + 1e-6);
    let c = mixCol(M.field, M.base, 0.6);
    if (bev > 0) c = mixCol(c, lit > 0 ? M.hi : M.deep, bev * Math.abs(lit) * 0.8);
    // a tiny face on near coins (faded by distance): two eyes and a smile
    const fade = lodFade(pitch * 0.15, h.px);
    if (fade > 0 && rr < 0.3) {
      const u = bx / 0.3, v = -bz / 0.3;
      const eye = ((Math.abs(u) - 0.35) ** 2 + (v - 0.2) ** 2) < 0.03;
      const smile = Math.abs(u) < 0.45 && Math.abs(v - (-0.25 - 1.0 * (0.2 - u * u))) < 0.07;
      if (gold ? eye || smile : Math.abs(u) < 0.08 && v > -0.4 && v < 0.3) c = mixCol(c, M.deep, fade * 0.85);
    }
    h.r = c[0]; h.g = c[1]; h.b = c[2]; h.spec = 0.7; h.shin = 26;
  };
}

export const meta = [
  { name: "sdfCoin.coin", tags: ["3d", "sdf", "prop", "coin", "money", "character", "face"], params: { R: "3x3 from coinPose", radius: "world", heads: "{kind:face,mood,blink,wink,look}|fn", tails: "{kind:tail|star|plain}|fn", metal: "gold|copper|bronze|silver" },
    note: "minted coin with raised relief on both faces (an embossed face that can blink, wink and change mood; a whale tail), raised rim, reeded edge" },
  { name: "sdfCoin.coinPose", tags: ["3d", "motion", "physics"], params: { psi: "rad: angle of the spin axis from the starting normal (PI/2 clean flip, 0 pizza spin)", theta: "rad turned", az: "rad" },
    note: "torque-free tumbling coin (DHM 2007): the normal precesses on a cone about the angular momentum; faceUpShare(psi) gives the time the start face is up" },
  { name: "sdfCoin.coinStack", tags: ["3d", "sdf", "prop", "coin", "chart", "count"], params: { count: "coins", rise: "0-1", top: "relief spec" }, note: "a tower of staggered coins: a bar chart you can count" },
  { name: "sdfCoin.coinCarpet", tags: ["3d", "ground", "material", "crowd", "coin"], params: { pitch: "world", share: "0-1 gold", fill: "0-1 sweep", metals: "[a, b]" }, note: "ground material: hex-packed coins of two metals to the horizon, faces on the near ones" },
];
