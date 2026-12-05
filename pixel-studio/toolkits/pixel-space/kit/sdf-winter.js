// A snowy winter night for the SDF renderer (kit/sdf.js): snow-laden spruce trees (one tree or a whole forest by domain
// repetition), a small cabin with a snow-covered pitched roof and a chimney, a snow ground, and a cold starry night sky.
//
// Units: metres (y up). Pure functions of their arguments (t in seconds, seeded hashes): no clocks, no randomness.
//
//   spruce({ pos, h, seed, snow })                       -> sdfObject: one spruce, tiers of drooping boughs, snow on their tops
//   spruceForest({ x0, x1, z0, z1, spacing, h, seed, clear, snow, id }) -> sdfObject: a forest by domain repetition; `clear`
//        is a list of [x, z, radius] clearings (no trees there)
//   cabin({ pos, w, d, wall, pitch, yaw, snow, window }) -> sdfObject: log walls, a pitched roof under a thick rounded snow
//        layer, a chimney with a snow cap, a warm lit window; cabinRoofPoint(o, u, v) gives a point on the snow (u across the
//        ridge 0-1 down the near slope, v along it -1..1)
//   snowGround({ y, seed })                              -> groundPlane: soft snow with blue shade drifts and sparkles
//   winterSky({ pxAngle, seed, t, zenith, horizon, density }) -> sky(dx, dy, dz) for render3d: a frosty night, near-black
//        spruce ink overhead fading to a pale cold glow at the horizon, dense stars of mixed brightness, a faint band
import { sdfObject, groundPlane, sdCapsule, sdBox, sdRoundBox, sdCylinder, sdSphere, smin, setPart, noise3, fbm3, hash3, clamp01, mix, mixCol, smoothstep } from "./sdf.js";

const { sqrt, abs, min, max, floor, exp, sin, cos, PI, atan2 } = Math;

/** Distance to one spruce at the origin (base at y = 0, height h): tiers of boughs that droop at their tips. Sets no part. */
export function sdSpruce(x, y, z, h, seed = 1) {
  const rr = sqrt(x * x + z * z);
  // trunk
  let d = sdCapsule(x, y, z, 0, -0.2, 0, 0, h * 0.3, 0, h * 0.035);
  if (y < -0.3 || y > h + 0.3) return min(d, abs(y - h * 0.5) - h * 0.5);
  const tiers = 6;
  const yy = clamp01((y - h * 0.12) / (h * 0.88));            // 0 at the lowest bough, 1 at the tip
  const k = yy * tiers, fr = k - floor(k);
  const env = (1 - yy) * h * 0.24 + h * 0.012;                // the cone envelope
  const ang = atan2(z, x);
  const jag = 0.06 * h * (noise3(cos(ang) * 3, floor(k) * 1.7, sin(ang) * 3, seed) - 0.5);
  const r = env * (1 - 0.42 * fr) + jag;                       // each tier flares out toward its lower edge
  const droop = (1 - fr) * 0.0;
  const dc = (rr - r) * 0.72 + droop;
  const db = max(dc, max(h * 0.1 - y, y - h * 1.0));
  d = min(d, db);
  return d;
}

/** One spruce: pos (base), h (m), snow 0-1. */
export function spruce({ pos = [0, 0, 0], h = 8, seed = 1, snow = 1, id = "spruce" } = {}) {
  return sdfObject({
    id, origin: pos, bound: [0, h * 0.5, 0, h * 0.6],
    map: (x, y, z) => { const d = sdSpruce(x, y, z, h, seed); setPart(sqrt(x * x + z * z) < h * 0.04 && y < h * 0.15 ? 2 : 1); return d; },
    material: spruceMaterial(seed, snow, h),
  });
}

function spruceMaterial(seed, snow, h0) {
  return (h) => {
    if (h.part === 2) { h.r = 0.22; h.g = 0.14; h.b = 0.1; return; }
    const n = noise3(h.x * 2.2, h.y * 2.2, h.z * 2.2, seed + 3);
    let c = mixCol([0.06, 0.2, 0.15], [0.12, 0.3, 0.2], n);
    // snow lies on the upper faces of the boughs
    const sn = snow * smoothstep(0.62, 0.86, h.ny + 0.35 * (noise3(h.x * 4, h.y * 4, h.z * 4, seed + 7) - 0.5));
    if (sn > 0.02) { c = mixCol(c, [0.92, 0.96, 1.0], sn); h.spec = 0.3 * sn; h.shin = 20; }
    h.r = c[0]; h.g = c[1]; h.b = c[2]; h.wrap = 0.15; h.rim = 0.9;
    void h0;
  };
}

/**
 * A spruce forest: trees on a jittered grid (spacing m) across [x0, x1] x [z0, z1], heights h * (0.6-1.25), each cell's tree
 * within its own cell (so the field is a safe distance bound); clear: [[x, z, r], ...] clearings.
 */
export function spruceForest({ x0 = -40, x1 = 40, z0 = -40, z1 = 40, spacing = 4, h = 9, seed = 4, snow = 1, clear = [], id = "forest" } = {}) {
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  const R = Math.hypot(x1 - x0, z1 - z0) / 2 + h;
  const S = spacing;
  const treeIn = (ix, iz) => {
    const wx = (ix + 0.5) * S, wz = (iz + 0.5) * S;
    if (wx < x0 || wx > x1 || wz < z0 || wz > z1) return null;
    for (const c of clear) if ((wx - c[0]) ** 2 + (wz - c[1]) ** 2 < c[2] * c[2]) return null;
    if (hash3(ix, iz, 0, seed) <= 0.12) return null;
    const hh = h * (0.6 + 0.65 * hash3(ix, iz, 1, seed));
    const jx = (hash3(ix, iz, 2, seed) - 0.5) * S * 0.14, jz = (hash3(ix, iz, 3, seed) - 0.5) * S * 0.14;
    return { x: wx + jx, z: wz + jz, h: hh, s: ix * 31 + iz };
  };
  const map = (x, y, z) => {
    if (y > h * 1.4) { setPart(0); return y - h * 1.3; }
    const ix = floor(x / S), iz = floor(z / S);
    const lx = x - (ix + 0.5) * S, lz = z - (iz + 0.5) * S;
    // the own cell's tree, plus the neighbours' when near the cell's edge (a tree may lean over it): an exact field
    const near = min(S / 2 - abs(lx), S / 2 - abs(lz)) < S * 0.2;
    let d = S * 0.5;
    for (let a = near ? -1 : 0; a <= (near ? 1 : 0); a++) for (let b = near ? -1 : 0; b <= (near ? 1 : 0); b++) {
      const T = treeIn(ix + a, iz + b);
      if (!T) continue;
      const dt = sdSpruce(x - T.x, y, z - T.z, T.h, T.s);
      if (dt < d) d = dt;
    }
    setPart(d < S * 0.5 ? 1 : 0);
    return d;
  };
  return sdfObject({ id, map, bound: [cx, h * 0.6, cz, R], material: spruceMaterial(seed, snow, h), minPx: 0.4 });
}

/**
 * A small log cabin: pos (centre of the floor), w (along x, the ridge direction), d (across), wall height, roof pitch (rad),
 * yaw. The roof carries a thick rounded snow layer; a stone chimney rises near one end with a snow cap; one warm window.
 */
export function cabin({ pos = [0, 0, 0], w = 6, d = 5, wall = 2.4, pitch = 0.6, yaw = 0, snow = 0.32, window = 1, id = "cabin", seed = 2 } = {}) {
  const cy = cos(-yaw), sy = sin(-yaw);
  const rise = (d / 2) * Math.tan(pitch);
  const tp = Math.tan(pitch), cp = cos(pitch);
  const map = (X, Y, Z) => {
    const x = X * cy + Z * sy, y = Y, z = -X * sy + Z * cy;
    let pid = 1;
    // walls
    let dist = sdBox(x, y - wall / 2, z, w / 2, wall / 2, d / 2);
    // roof slab (two planes) with eaves
    const yr = y - wall;
    const roofTop = rise - abs(z) * tp;                         // height of the roof plane above the wall top
    const dRoof = max((yr - roofTop) * cp, max(-yr - 0.0, max(abs(x) - w / 2 - 0.5, abs(z) - d / 2 - 0.55)));
    if (dRoof < dist) { dist = dRoof; pid = 2; }
    // snow: a layer on the roof planes, rounded at the edges, lumpy
    const lump = 0.05 * noise3(x * 1.3, 0, z * 1.3, seed);
    const dSnow = max((yr - roofTop - snow - lump) * cp, max(roofTop - yr - 0.02, max(abs(x) - w / 2 - 0.45, abs(z) - d / 2 - 0.5))) - 0.06;
    if (dSnow < dist) { dist = dSnow; pid = 3; }
    // chimney
    const chx = w * 0.3, chz = -d * 0.18;
    const dCh = sdBox(x - chx, y - (wall + rise * 0.9), z - chz, 0.35, rise * 0.9 + 0.2, 0.35);
    if (dCh < dist) { dist = dCh; pid = 4; }
    const dCap = sdRoundBox(x - chx, y - (wall + rise * 1.8 + 0.3), z - chz, 0.42, 0.12, 0.42, 0.1);
    if (dCap < dist) { dist = dCap; pid = 3; }
    setPart(pid);
    return dist;
  };
  const material = (h) => {
    const x = h.lx * cy + h.lz * sy, z = -h.lx * sy + h.lz * cy, y = h.ly;
    let c = [0.5, 0.5, 0.5];
    if (h.part === 1) {
      // logs: horizontal bands, a warm window on the +z face
      const band = (y * 3.2) % 1;
      c = band < 0.12 ? [0.2, 0.11, 0.07] : mixCol([0.46, 0.28, 0.17], [0.36, 0.21, 0.13], noise3(x * 2, y * 8, z * 2, seed));
      if (window > 0 && z > d / 2 - 0.05 && abs(x + w * 0.15) < 0.6 && abs(y - wall * 0.55) < 0.45) {
        const bar = abs(x + w * 0.15) < 0.05 || abs(y - wall * 0.55) < 0.05;
        c = bar ? [0.25, 0.14, 0.08] : [1, 0.78, 0.4]; if (!bar) { h.er = 0.9 * window; h.eg = 0.55 * window; h.eb = 0.2 * window; }
      }
    } else if (h.part === 2) c = [0.28, 0.16, 0.12];
    else if (h.part === 3) {
      c = mixCol([0.86, 0.92, 0.98], [0.97, 0.99, 1], noise3(h.lx * 3, h.ly * 3, h.lz * 3, seed + 2));
      if (hash3(floor(h.lx * 40), floor(h.ly * 40), floor(h.lz * 40), seed + 4) > 0.993) { c = [1, 1, 1]; h.eb += 0.25; h.eg += 0.2; h.er += 0.15; }
      h.spec = 0.25; h.shin = 24; h.wrap = 0.3;
    } else if (h.part === 4) c = mixCol([0.42, 0.4, 0.4], [0.3, 0.28, 0.3], noise3(x * 6, y * 6, z * 6, seed + 6));
    h.r = c[0]; h.g = c[1]; h.b = c[2];
  };
  return sdfObject({ id, map, origin: pos, bound: [0, wall, 0, Math.hypot(w, d, wall * 2) * 0.62 + 1], material, minPx: 0.4 });
}

/** A point on the cabin's snow (local frame before pos/yaw): u 0 at the ridge, 1 at the near (+z) eave; v -1..1 along the ridge. */
export function cabinRoofPoint({ pos = [0, 0, 0], w = 6, d = 5, wall = 2.4, pitch = 0.6, yaw = 0, snow = 0.32 } = {}, u = 0.5, v = 0) {
  const rise = (d / 2) * Math.tan(pitch);
  const z = u * d / 2, x = v * w / 2;
  const y = wall + rise - z * Math.tan(pitch) + snow + 0.06;
  const c = cos(yaw), s = sin(yaw);
  return [pos[0] + x * c + z * s, pos[1] + y, pos[2] - x * s + z * c];
}

/** Soft snow: pale with cold blue shade in the drifts, a sparkle here and there. */
export function snowGround({ y = 0, seed = 6, maxDist = 600 } = {}) {
  return groundPlane({
    y, maxDist,
    material: (h) => {
      const n = fbm3(h.x * 0.15, 0, h.z * 0.15, seed, 3);
      let c = mixCol([0.84, 0.9, 0.96], [0.98, 0.99, 1], n);
      if (hash3(floor(h.x * 30), floor(h.z * 30), 0, seed + 1) > 0.996 && h.px < 0.05) { c = [1, 1, 1]; h.er = 0.25; h.eg = 0.3; h.eb = 0.35; }
      h.r = c[0]; h.g = c[1]; h.b = c[2]; h.spec = 0.15; h.rim = 0.4;
    },
  });
}

/**
 * A frosty night sky in direction space: zenith (top colour), horizon (a pale cold glow near the horizon), stars on a direction
 * grid sized to the lens (pxAngle = radians a pixel), a few bright ones that twinkle, a faint band. Warm-ink based, never purple.
 */
export function winterSky({ pxAngle = 0.002, seed = 7, t = 0, zenith = [0.03, 0.06, 0.06], mid = [0.08, 0.14, 0.13], horizon = [0.3, 0.4, 0.38], density = 0.022, band = 1, glowDir = null } = {}) {
  const N = max(8, floor(1 / pxAngle));
  return (dx, dy, dz) => {
    const el = dy;
    let c = el > 0.25 ? mixCol(mid, zenith, smoothstep(0.25, 0.85, el)) : mixCol(horizon, mid, smoothstep(-0.02, 0.25, el));
    const b = exp(-((dy * 0.5 - dx * 0.8 + 0.1) ** 2) * 5) * smoothstep(0.25, 0.75, fbm3(dx * 4, dy * 4, dz * 4, seed + 2, 4));
    c = mixCol(c, [0.48, 0.55, 0.5], band * b * 0.8);   // the winter Milky Way: a clumpy band of glow
    // a faint mottled glow (thin high cloud and the sky's own airglow) so the night is never one flat colour
    const mot = fbm3(dx * 2.2 + 3, dy * 2.2, dz * 2.2, seed + 5, 3);
    c = [c[0] * (0.75 + 0.5 * mot), c[1] * (0.75 + 0.5 * mot), c[2] * (0.75 + 0.5 * mot)];
    // stars
    const adx = abs(dx), ady = abs(dy), adz = abs(dz);
    let f, u, v;
    if (adx >= ady && adx >= adz) { f = dx > 0 ? 0 : 1; u = dy / adx; v = dz / adx; }
    else if (ady >= adz) { f = dy > 0 ? 2 : 3; u = dx / ady; v = dz / ady; }
    else { f = dz > 0 ? 4 : 5; u = dx / adz; v = dy / adz; }
    const cu = floor((u + 1) * N), cv = floor((v + 1) * N);
    const hs = hash3(cu, cv, f, seed);
    const dens = density * (0.6 + 1.2 * b) * smoothstep(0.0, 0.12, el);
    if (hs < dens) {
      const k = hash3(cu, cv, f, seed + 1);
      const tw = 0.75 + 0.25 * sin(t * (2 + 3 * k) + hs * 977);
      const lum = (0.3 + 0.7 * k * k) * tw;
      const tk = hash3(cu, cv, f, seed + 2);
      const tc = tk < 0.18 ? [1, 0.86, 0.66] : tk > 0.86 ? [0.82, 0.92, 1] : [1, 0.98, 0.94];
      c = mixCol(c, tc, lum);
    }
    return c;
  };
}

export const meta = [
  { id: "sdf-winter.spruce", tags: ["tree", "winter", "snow", "forest", "sdf"], params: { h: "m", snow: "0-1", seed: "int" }, note: "one snow-laden spruce, tiered boughs" },
  { id: "sdf-winter.spruceForest", tags: ["tree", "winter", "snow", "forest", "sdf"], params: { spacing: "m", h: "m", clear: "[[x,z,r]]" }, note: "a spruce forest by domain repetition with clearings" },
  { id: "sdf-winter.cabin", tags: ["building", "winter", "snow", "cabin", "sdf"], params: { w: "m", d: "m", pitch: "rad", snow: "m", window: "0-1" }, note: "a log cabin with a snow-covered pitched roof, chimney and a warm window" },
  { id: "sdf-winter.snowGround", tags: ["ground", "snow", "winter"], params: { y: "m" }, note: "soft snow ground with sparkles" },
  { id: "sdf-winter.winterSky", tags: ["sky", "night", "stars", "winter"], params: { pxAngle: "rad/px", density: "0-1" }, note: "a frosty starry night: spruce-ink zenith, a pale cold horizon glow" },
];
void sdCylinder; void sdSphere; void smin; void mix; void PI;
