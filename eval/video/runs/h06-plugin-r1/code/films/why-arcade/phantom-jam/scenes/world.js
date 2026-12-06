// The world of the phantom-jam film: a 230 m ring of asphalt on flat open ground at violet dusk (the 2008 test was "a
// circular road ... on flat ground", a 360-degree camera on a pole at the centre), 22 small cars (kit/sdf-car.js carBody)
// with live brake lamps, and a dusk highway for the second turn. The cars come from scenes/sim.js.
// Units: metres; the ring is centred on the origin, cars drive counter-clockwise (angle = s / R).
import { render3d, sdfObject, groundPlane, sphereSet, sdCapsule, sdSphere, sdCylinder, sdBox, sdRoundBox, setPart, clamp01, smoothstep, mixCol, noise3, fbm3, hash3 } from "../../../../toolkits/pixel-space/kit/sdf.js";
import { carBody } from "../../../../toolkits/pixel-space/kit/sdf-car.js";
import { bloom } from "../../../../toolkits/pixel-space/kit/lit.js";
import { BAYER8 } from "../../../../toolkits/pixel-space/runtime/bayer.js";
import { RING, HIGHWAY, RING_R, RING_L, RING_N, TAPPER, stateAt } from "./sim.js";

const { sin, cos, atan2, sqrt, abs, min, max, floor, PI } = Math;
const TAU = PI * 2;
const bayer = (X, Y) => BAYER8[((Y & 7) << 3) | (X & 7)] / 64;
export const lerp = (a, b, u) => a + (b - a) * u;
export const lerp3 = (a, b, u) => [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u)];
export const seg = (t, a, b) => clamp01((t - a) / (b - a));
export const ease = (u) => (u < 0.5 ? 4 * u * u * u : 1 - (-2 * u + 2) ** 3 / 2);
export const io2 = (u) => u * u * (3 - 2 * u);

// ---------- palette (one dominant hue: dusk violet; kept: brake red, headlamp cream, the yellow car) ----------
export const YELLOW = [0.98, 0.76, 0.12];
const PAINTS = [[0.86, 0.86, 0.9], [0.36, 0.4, 0.62], [0.2, 0.42, 0.5], [0.62, 0.64, 0.7], [0.46, 0.3, 0.52], [0.9, 0.9, 0.92], [0.26, 0.28, 0.4], [0.56, 0.5, 0.66], [0.3, 0.5, 0.62], [0.74, 0.72, 0.8], [0.4, 0.26, 0.4]];
export const paintOf = (i) => (i === TAPPER ? YELLOW : PAINTS[(i * 7 + 3) % PAINTS.length]);

// ---------- sky ----------
/** Violet dusk: peach band low in the west (az0), violet overhead, a few early stars, a far tree line on the horizon. */
export function duskSky({ az0 = 2.2, seed = 4 } = {}) {
  return (dx, dy, dz, X, Y) => {
    const e = dy, a = atan2(dx, -dz);
    const bt = bayer(X, Y);
    const west = 0.5 + 0.5 * cos(a - az0);
    let c = lerp3([0.98, 0.66, 0.52], [0.62, 0.46, 0.7], clamp01(e * 5));
    c = lerp3(c, [0.24, 0.2, 0.42], clamp01((e - 0.12) * 2.4));
    c = lerp3(c, [0.12, 0.1, 0.26], clamp01((e - 0.45) * 1.6));
    c = lerp3(c, [1.0, 0.82, 0.56], west * west * clamp01(1 - e * 7) * 0.7);
    // banded steps of the gradient (pixel-art sky)
    const q = 9, k = (c[0] + c[1] + c[2]) / 3;
    const st = floor(k * q + bt * 0.9) / q - k;
    c = [c[0] + st * 0.35, c[1] + st * 0.35, c[2] + st * 0.35];
    // thin long clouds, lit from the west below
    const hl = sqrt(dx * dx + dz * dz) || 1, hx = dx / hl, hz = dz / hl;   // seamless horizontal direction (an angle would wrap)
    const n = fbm3(hx * 1.6 + 5, e * 14, hz * 1.6, seed, 3);
    if (e > 0.05 && e < 0.32 && n > 0.62 + bt * 0.05) c = lerp3(c, west > 0.5 ? [1.0, 0.7, 0.62] : [0.5, 0.4, 0.62], 0.6);
    if (e > 0.35 && hash3(X, Y, 0, 91) > 0.997) c = [0.95, 0.92, 1.0];
    // tree line and a few far poles on the horizon
    const tl = 0.012 + 0.016 * fbm3(hx * 9, hz * 9, 0, seed + 3, 3) + 0.008 * abs(sin(a * 60 + noise3(hx * 7, hz * 7, 0, 2) * 3));
    if (e < tl) c = e < tl - 0.004 ? [0.16, 0.12, 0.24] : [0.24, 0.17, 0.3];
    return c;
  };
}

export const DUSK_LIGHT = { dir: [-0.6, 0.62, -0.45], color: [1.25, 0.98, 0.82], ambSky: [0.5, 0.44, 0.7], ambGround: [0.3, 0.24, 0.32], rimDir: [0.6, 0.35, 0.7], rimColor: [0.7, 0.6, 1.0], bands: 3, shadowK: 7 };
export const OUTLINE = { mul: 0.36, tint: [0.1, 0.05, 0.16] };
const FOG = { color: [0.62, 0.48, 0.66], density: 0.0016, steps: 6 };

// ---------- the ring's ground: grass, asphalt, paint, and (optionally) the jam drawn on the road ----------
const HALF = 3.4;          // half the road's width
/** Slowness along a loop (bins of 0.5 m): 1 where a car is stopped, 0 where cars move at speed. */
function slowField(cars, L) {
  const nb = Math.ceil(L / 0.5), f = new Float32Array(nb);
  for (const c of cars) {
    const k = clamp01(1 - c.v / 6.5);
    if (k <= 0) continue;
    const b0 = floor(c.s / 0.5);
    for (let d = -12; d <= 12; d++) { const b = (b0 + d + nb) % nb; const w = k * (1 - abs(d) / 13); if (w > f[b]) f[b] = w; }
  }
  return f;
}

function ringGround({ cars, wave = 0, lit = 0 }) {
  const field = wave > 0 ? slowField(cars, RING_L) : null;
  return groundPlane({
    y: 0, maxDist: 900,
    material: (h) => {
      const r = sqrt(h.x * h.x + h.z * h.z), dr = r - RING_R;
      const bt = bayer(h.X, h.Y);
      // grass: dusk olive-violet with mown stripes and noise
      const n = fbm3(h.x * 0.12, h.z * 0.12, 0, 7, 3);
      let c = lerp3([0.24, 0.42, 0.22], [0.38, 0.56, 0.3], n);
      // wide mown bands, like a sports field, and the low sun brightening the far (west) side
      if (((floor((h.x + h.z * 0.3) / 7) & 1) === 0)) c = [c[0] * 0.62, c[1] * 0.68, c[2] * 0.66];
      const sunSide = clamp01(0.5 + (-h.x * 0.6 - h.z * 0.45) / 90);
      c = [c[0] * (0.75 + 0.5 * sunSide), c[1] * (0.75 + 0.5 * sunSide), c[2] * (0.8 + 0.35 * sunSide)];
      if (noise3(h.x * 0.6, h.z * 0.6, 0, 11) > 0.74) c = [c[0] * 1.18, c[1] * 1.15, c[2] * 0.95];   // clover patches
      h.spec = 0;
      if (abs(dr) < HALF) {
        const an = noise3(h.x * 2.1, h.z * 2.1, 0, 3);
        c = an > 0.72 ? [0.3, 0.29, 0.34] : [0.26, 0.25, 0.3];
        if (abs(abs(dr) - (HALF - 0.35)) < 0.14) c = [0.95, 0.93, 0.86];
        h.spec = 0.25; h.shin = 12;
        if (field) {
          let ang = atan2(h.z, h.x); if (ang < 0) ang += TAU;
          const s = ang * RING_R;
          const k = field[floor(s / 0.5) % field.length] * wave;
          if (k > 0.05) {
            const lvl = floor(k * 3 + bt * 0.9) / 3;
            c = lerp3(c, [0.98, 0.16, 0.12], lvl * 0.85);
            h.er = 0.35 * lvl; h.eg = 0.03 * lvl; h.eb = 0.02 * lvl;
          }
        }
      } else if (abs(dr) < HALF + 0.9) c = [0.46, 0.42, 0.36];        // gravel shoulder
      h.r = c[0]; h.g = c[1]; h.b = c[2];
    },
  });
}

/** The 360-degree camera on its pole at the centre (the paper's measuring rig), tripod legs, a red tally lamp. */
function centreCamera({ tally = 0 } = {}) {
  const map = (x, y, z) => {
    let d = sdCapsule(x, y, z, 0, 0.3, 0, 0, 3.6, 0, 0.06); let p = 1;
    for (let k = 0; k < 3; k++) { const a = k * TAU / 3; const dl = sdCapsule(x, y, z, 0, 0.9, 0, cos(a) * 0.9, 0, sin(a) * 0.9, 0.045); if (dl < d) { d = dl; p = 1; } }
    const dh = sdSphere(x, y - 3.82, z, 0.26); if (dh < d) { d = dh; p = 2; }
    setPart(p); return d;
  };
  const material = (h) => {
    if (h.part === 2) {
      // a black ball with lens windows all round
      const a = atan2(h.lz, h.lx);
      const lens = abs(sin(a * 3)) > 0.82 && abs(h.ly - 3.82) < 0.1;
      const c = lens ? [0.5, 0.62, 0.9] : [0.12, 0.12, 0.16];
      h.r = c[0]; h.g = c[1]; h.b = c[2]; h.spec = 1.2; h.shin = 50;
      if (lens) { h.er = 0.15; h.eg = 0.2; h.eb = 0.35; }
      if (h.ly > 4.03) { h.r = 0.95; h.g = 0.2; h.b = 0.15; h.er = 0.6 * tally; }
    } else { h.r = 0.62; h.g = 0.62; h.b = 0.68; h.spec = 0.8; }
  };
  return sdfObject({ id: "cam360", map, bound: [0, 2.1, 0, 2.4], material });
}

/** Cones along the inner edge (sphere impostors: cheap), traffic orange. */
function cones() {
  const n = 40, x = new Float32Array(n), y = new Float32Array(n), z = new Float32Array(n), r = new Float32Array(n);
  for (let i = 0; i < n; i++) { const a = i * TAU / n; const R = RING_R - HALF - 1.3; x[i] = cos(a) * R; z[i] = sin(a) * R; y[i] = 0.18; r[i] = 0.2; }
  return sphereSet({ n, x, y, z, r, material: (h) => { h.r = 0.98; h.g = 0.5; h.b = 0.18; h.spec = 0.4; }, shadowStrength: 0.4 });
}
const CONES = cones();

/** A ring car's transform at arc s. */
export function ringPose(s, lane = 0) {
  const th = s / RING_R, R = RING_R + lane;
  return { x: cos(th) * R, z: sin(th) * R, yaw: th, th };
}
/** Brake lamp level from a car's state: decel lights it, a stopped car holds the pedal. */
export const brakeOf = (c) => max(clamp01(-c.a / 1.6), c.v < 0.6 ? 1 : 0);

/** The car objects for a ring state. `flash[i]` 0-1 brightens a car (the count); `only` limits which cars draw. */
function ringCars(cars, { flash = null, dimOthers = null } = {}) {
  return cars.map((c, i) => {
    const p = ringPose(c.s);
    let paint = paintOf(i);
    if (flash && flash[i] > 0) paint = lerp3(paint, [1, 1, 1], flash[i] * 0.7);
    if (dimOthers && !dimOthers.includes(i)) paint = lerp3(paint, [0.32, 0.3, 0.4], 0.55);
    return carBody({ id: `car${i}`, origin: [p.x, 0, p.z], yaw: p.yaw, scale: 0.9, paint, brake: brakeOf(c), pitch: clamp01(-c.a / 4) * 0.035 - clamp01(c.a / 3) * 0.015, wheelSpin: -c.s / 0.3 });
  });
}

/** Glowing brake lamps (unlit sphere impostors at each lit lamp, so a braking car reads at any size): poses [{ x, z, yaw, brake }]. */
export function brakeHalos(poses, scale = 0.9) {
  const lit = poses.filter((p) => p.brake > 0.08);
  if (!lit.length) return null;
  const n = lit.length * 2, x = new Float32Array(n), y = new Float32Array(n), z = new Float32Array(n), r = new Float32Array(n), k = new Float32Array(n);
  lit.forEach((p, j) => {
    const fx = -sin(p.yaw), fz = cos(p.yaw), rx = cos(p.yaw), rz = sin(p.yaw);
    for (let sd = 0; sd < 2; sd++) {
      const i = j * 2 + sd, side = sd ? 0.62 : -0.62;
      x[i] = p.x + (-1.84 * fx + side * rx) * scale; z[i] = p.z + (-1.84 * fz + side * rz) * scale; y[i] = 0.75 * scale;
      r[i] = (0.08 + 0.06 * p.brake) * scale; k[i] = p.brake;
    }
  });
  return sphereSet({ n, x, y, z, r, outline: false, shadowOnGround: false, material: (h) => {
    const b = k[h.part]; h.unlit = 1; h.r = 1.0; h.g = 0.18 + 0.5 * (1 - b) * 0.3; h.b = 0.12; h.er = 0.9 * b; h.eg = 0.1 * b; h.eb = 0.05 * b;
  } });
}

/** Draw the ring world at ring-sim time `st` with camera `camera`. */
export function drawRing(g, st, camera, { wave = 0, flash = null, tally = 0, dimOthers = null, bloomK = 0.5, fog = 1 } = {}) {
  const cars = stateAt(RING, st);
  const objects = [centreCamera({ tally }), ...ringCars(cars, { flash, dimOthers })];
  const halos = brakeHalos(cars.map((c) => ({ ...ringPose(c.s), brake: brakeOf(c) })));
  const spheres = halos ? [CONES, halos] : [CONES];
  render3d(g.fb, { camera, light: DUSK_LIGHT, sky: duskSky(), ground: ringGround({ cars, wave }), objects, spheres, outline: OUTLINE, fog: { ...FOG, density: FOG.density * fog }, levels: 48 });
  if (bloomK > 0) bloom(g.fb, { threshold: 0.8, strength: bloomK, radius: 3 });
  return cars;
}

// ---------- cameras on the ring ----------
/** Behind and above car i at sim time st (in the car's own frame: tangent T, outward normal N), looking just past it. */
export function chaseCam(st, i = TAPPER, { back = 12, up = 5, ahead = 4, lookY = 0, side = 1.2, fov = 52 } = {}) {
  const c = stateAt(RING, st)[i];
  const th = c.s / RING_R;
  const P = [cos(th) * RING_R, 0, sin(th) * RING_R], T = [-sin(th), 0, cos(th)], N = [cos(th), 0, sin(th)];
  return { pos: [P[0] - T[0] * back + N[0] * side, up, P[2] - T[2] * back + N[2] * side], target: [P[0] + T[0] * ahead, lookY, P[2] + T[2] * ahead], fov };
}
/** The whole ring from high up, tilted (el rad above horizon), turning slowly (az). */
export function overCam(az, { el = 0.85, dist = 150, fov = 46, lead = 16 } = {}) {
  const target = [sin(az) * lead, 0, cos(az) * lead];
  return { pos: [target[0] + sin(az) * cos(el) * dist, target[1] + sin(el) * dist, target[2] + cos(az) * cos(el) * dist], target, fov };
}
/** Blend two cameras (positions and targets linearly, fov too). */
export function blendCam(a, b, u) { return { pos: lerp3(a.pos, b.pos, u), target: lerp3(a.target, b.target, u), fov: lerp(a.fov, b.fov, u) }; }

// ---------- the highway (second turn) ----------
const LANES = 3, LANE_W = 3.6;
const HW_L = HIGHWAY.L;
function hwField(cars) { return slowField(cars, HW_L); }

/** A long straight dusk highway along -z: three lanes our way (the stop-and-go sim, unrolled), three the other way flowing. */
export function drawHighway(g, st, camera, { wave = 0, z0 = 0, bloomK = 0.5 } = {}) {
  const cars = stateAt(HIGHWAY, st);
  const objects = [];
  const fields = [];
  const poses = [];
  for (let l = 0; l < LANES; l++) {
    const off = l * 311.7, tOff = l * 7.3;
    const cl = l === 0 ? cars : stateAt(HIGHWAY, st + tOff);
    fields.push({ f: hwField(cl), off });
    for (let i = 0; i < cl.length; i++) {
      const c = cl[i];
      const s = (c.s + off) % HW_L;                 // along the road, +z is backwards; the road runs to z = -HW_L
      const z = z0 - s + 260;                       // place so the camera's view covers a stretch
      if (z > camera.pos[2] + 6 || z < camera.pos[2] - 260) continue;
      const x = -(l + 0.5) * LANE_W;
      objects.push(carBody({ id: `hw${l}-${i}`, origin: [x, 0, z], yaw: PI, scale: 0.9, paint: PAINTS[(i * 5 + l * 3) % PAINTS.length], brake: brakeOf(c), wheelSpin: c.s / 0.3 }));
      poses.push({ x, z, yaw: PI, brake: brakeOf(c) });
    }
  }
  // the other carriageway: free flow toward the camera, headlamps on
  for (let l = 0; l < LANES; l++) for (let k = 0; k < 9; k++) {
    const sp = 22 + l * 2;
    const z = ((k * 31 + l * 13 + st * sp) % 280) + camera.pos[2] - 268;
    objects.push(carBody({ id: `op${l}-${k}`, origin: [(l + 0.5) * LANE_W + 2.2, 0, z], yaw: 0, scale: 0.9, paint: PAINTS[(k * 3 + l) % PAINTS.length], wheelSpin: -z / 0.3 }));
  }
  const ground = groundPlane({
    y: 0, maxDist: 900,
    material: (h) => {
      const x = h.x, bt = bayer(h.X, h.Y);
      let c = lerp3([0.2, 0.34, 0.2], [0.28, 0.44, 0.24], fbm3(h.x * 0.1, h.z * 0.1, 0, 5, 3));
      h.spec = 0;
      const ourSide = x < 0 && x > -LANES * LANE_W - 0.4;
      const theirSide = x > 2.2 - 0.4 && x < 2.2 + LANES * LANE_W + 0.4;
      if (ourSide || theirSide) {
        c = noise3(h.x * 2, h.z * 2, 0, 3) > 0.7 ? [0.4, 0.38, 0.42] : [0.33, 0.31, 0.36];
        h.spec = 0.25; h.shin = 12;
        const lx = ourSide ? -x : x - 2.2;
        const lane = lx / LANE_W;
        // dashed lane lines, solid edges
        if (abs(lane - Math.round(lane)) * LANE_W < 0.1) {
          const edge = Math.round(lane) === 0 || Math.round(lane) === LANES;
          if (edge || (((floor(h.z / 4.5) % 2) + 2) % 2 === 0)) c = [0.86, 0.84, 0.8];
        }
        if (ourSide && wave > 0) {
          const l = min(LANES - 1, floor(lane));
          const F = fields[l];
          let s = (z0 + 260 - h.z - F.off) % HW_L; if (s < 0) s += HW_L;
          const k = F.f[floor(s / 0.5) % F.f.length] * wave;
          if (k > 0.05) { const lvl = floor(k * 3 + bt * 0.9) / 3; c = lerp3(c, [0.98, 0.16, 0.12], lvl * 0.85); h.er = 0.35 * lvl; h.eg = 0.03 * lvl; h.eb = 0.02 * lvl; }
        }
      } else if (x >= 0 && x <= 2.2 - 0.4) c = [0.4, 0.38, 0.36];   // median
      h.r = c[0]; h.g = c[1]; h.b = c[2];
    },
  });
  const halos = brakeHalos(poses);
  render3d(g.fb, { camera, light: DUSK_LIGHT, sky: duskSky({ az0: PI }), ground, objects, spheres: halos ? [halos] : [], outline: OUTLINE, fog: { ...FOG, density: 0.003 }, levels: 48 });
  if (bloomK > 0) bloom(g.fb, { threshold: 0.8, strength: bloomK, radius: 3 });
}
