// Shared parts of the film (film code, not kit): easing and camera helpers, the car, the two worlds (the daylight test ring with
// its camera mast; the dusk highway), the light rigs and the shot wrapper. Units are metres, y up, ground at y = 0.
// Colour roles: the world is dusk teal-blue (the film's hue); red is only ever brake lamps (and their glow on the road); yellow
// is only ever the hero car. Pure functions of their arguments.
import { render3d, sdfObject, sdBox, sdRoundBox, sdCylinder, sdCapsule, sdSphere, smin, smax, setPart, clamp01, mixCol, orbit, noise3, fbm3, groundPlane, smoothstep, mix } from "../../../../toolkits/pixel-space/kit/sdf.js";
import { bloom, vignette } from "../../../../toolkits/pixel-space/kit/lit.js";
import { projectPoint } from "../../../../toolkits/pixel-space/kit/sdf-planet.js";
import { carAt, N, RING } from "./sim.js";

export const W = 360, H = 640;
const { abs, min, max, sin, cos, floor, sqrt, PI, atan2, hypot } = Math;
export const TAU = PI * 2;
export const fract = (v) => v - floor(v);
export const ease = {
  inOut: (u) => (u < 0.5 ? 4 * u * u * u : 1 - (-2 * u + 2) ** 3 / 2),
  out: (u) => 1 - (1 - u) ** 3,
  in: (u) => u * u * u,
  io2: (u) => u * u * (3 - 2 * u),
};
export const seg = (t, a, b) => clamp01((t - a) / (b - a));
export const lerp = (a, b, u) => a + (b - a) * u;
export const lerp3 = (a, b, u) => [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u)];
export const cam = (target, r, az, el, fov = 40, roll = 0) => ({ pos: orbit(target, r, az, el), target, fov, roll });
export const mixCam = (a, b, u) => ({ pos: lerp3(a.pos, b.pos, u), target: lerp3(a.target, b.target, u), fov: lerp(a.fov, b.fov, u), roll: lerp(a.roll || 0, b.roll || 0, u) });
export { clamp01, mixCol, smoothstep, mix };

export const YELLOW = [1.0, 0.78, 0.12];
export const LAMP_RED = [1.0, 0.1, 0.06];
const BAYER4 = [0, 32, 8, 40, 2, 34, 10, 42, 48, 16, 56, 24, 50, 18, 58, 26];
const bay = (X, Y) => BAYER4[((Y & 3) << 2) | (X & 3)] / 64 - 0.25;

/** Paints for the traffic (blue-greys, whites, a few deep teals); the hero overrides with YELLOW. */
export const PAINTS = [[0.82, 0.86, 0.9], [0.3, 0.42, 0.56], [0.16, 0.22, 0.3], [0.62, 0.7, 0.76], [0.18, 0.44, 0.5], [0.92, 0.93, 0.92], [0.42, 0.5, 0.6], [0.24, 0.3, 0.42], [0.55, 0.62, 0.66], [0.12, 0.34, 0.42]];

// ---------- the car ----------
/**
 * A small generic hatchback (no make), 4.2 m long, pointing along local +z, placed at pos with heading yaw (rad; 0 = +z).
 * brake 0-1 lights the tail lamps (wrapping onto the rear deck so they read from above); head 0-1 lights the headlamps;
 * flash 0-1 brightens the roof (the count in b4); dip: nose-down pitch while braking (rad).
 */
export function car({ pos, yaw = 0, paint = PAINTS[0], brake = 0, head = 0, flash = 0, dip = 0, id = "car", minPx = 0.4, driver = null }) {
  const cy = cos(yaw), sy = sin(yaw), cp = cos(dip), sp = sin(dip);
  const map = (x, y, z) => {
    const lx = x * cy - z * sy, lz0 = x * sy + z * cy;
    const by = y - 0.6, lz = cp * lz0 - sp * by, ly = sp * lz0 + cp * by + 0.6;
    // wheels first (they don't pitch: use unpitched coords)
    const wx = abs(lx) - 0.74, wz = abs(lz0) - 1.3;
    const dw = sdCylinder(y - 0.3, wx, wz, 0.3, 0.11);
    let d = sdRoundBox(lx, ly - 0.62, lz, 0.85, 0.27, 2.08, 0.22);
    let dc = sdRoundBox(lx, ly - 1.08, lz + 0.2, 0.74, 0.32, 1.12, 0.24);
    dc = smax(dc, (lz * 0.78 + (ly - 1.08) * 0.62) - 0.5, 0.08);       // raked windscreen
    dc = smax(dc, (-lz * 0.94 + (ly - 1.08) * 0.34) - 1.2, 0.06);      // steep hatch
    if (dc < d) { d = smin(d, dc, 0.06); setPart(dc < 0.02 ? 2 : 1); } else setPart(1);
    if (dw < d) { setPart(3); return dw; }
    return d;
  };
  const material = (h) => {
    const lx = (h.x - pos[0]) * cy - (h.z - pos[2]) * sy, lz = (h.x - pos[0]) * sy + (h.z - pos[2]) * cy, ly = h.y;
    let c = paint; h.spec = 0.5; h.shin = 30; h.rim = 0.5;
    if (h.part === 3) { c = abs(abs(lx) - 0.74) > 0.1 && hypot(ly - 0.3, abs(lz) - 1.3) < 0.15 ? [0.7, 0.72, 0.76] : [0.08, 0.08, 0.1]; h.spec = 0.1; }
    else if (ly > 0.86 && h.part === 2) {
      // glass, with a band of sky; the roof stays paint
      const roof = ly > 1.33 && abs(lx) < 0.6 && lz > -0.75 && lz < 1.0;
      if (!roof) { c = mixCol([0.1, 0.16, 0.24], [0.5, 0.66, 0.74], clamp01((ly - 0.95) * 1.6) * 0.6); h.spec = 1.4; h.shin = 60; }
      if (roof && flash > 0) { c = mixCol(c, [1, 1, 0.92], flash); h.er = 0.7 * flash; h.eg = 0.68 * flash; h.eb = 0.6 * flash; }
      if (driver && !roof && lz > 0 && lz < 0.75 && abs(lx - 0.33) < 0.22 && ly < 1.3) c = mixCol(c, driver, 0.75);   // the driver's head behind the glass
    } else {
      // tail lamps on the rear face and wrapping onto the deck edge; headlamps at the front
      if (lz < -1.86 && abs(lx) > 0.36 && abs(lx) < 0.8 && ly > 0.62 && ly < 0.9) {
        const on = brake;
        c = mixCol([0.42, 0.06, 0.07], [1, 0.22, 0.16], on); h.er = 1.6 * on; h.eg = 0.1 * on; h.eb = 0.06 * on; h.spec = 0.8;
      } else if (lz > 1.9 && abs(lx) > 0.4 && abs(lx) < 0.78 && ly > 0.6 && ly < 0.78) {
        c = mixCol([0.86, 0.88, 0.86], [1, 0.97, 0.86], head); h.er = 0.9 * head; h.eg = 0.85 * head; h.eb = 0.65 * head;
      } else if (ly < 0.42) c = mixCol(paint, [0.1, 0.1, 0.12], 0.55);        // bumpers and sills
    }
    h.r = c[0]; h.g = c[1]; h.b = c[2];
  };
  return sdfObject({ id, map, bound: [0, 0.75, 0, 2.45], origin: pos, material, minPx });
}

// ---------- the ring (the 2008 test, ledger L1-L5) ----------
export const RR = RING / TAU;                 // centre-line radius, 36.6 m
export const ROAD_W = 7.0;
/** Car i on the ring at sim time s: world position, yaw, and its state. Cars run anticlockwise seen from above. */
export function ringCar(i, s) {
  const c = carAt(i, s), th = (c.d / RING) * TAU;
  const pos = [RR * cos(th), 0, -RR * sin(th)];
  const dir = [-sin(th), -cos(th)];
  return { ...c, th, pos, yaw: atan2(dir[0], dir[1]) };
}
export const ringPoint = (d, r = RR, y = 0) => { const th = (d / RING) * TAU; return [r * cos(th), y, -r * sin(th)]; };

export function daySky(t = 0) {
  return (dx, dy, dz, X, Y) => {
    const e = dy, bt = bay(X, Y);
    let c = e > 0.18 ? mixCol([0.62, 0.82, 0.86], [0.3, 0.56, 0.7], smoothstep(0.18, 0.9, e + bt * 0.05)) : mixCol([0.72, 0.84, 0.86], [0.5, 0.74, 0.84], smoothstep(-0.02, 0.18, e + bt * 0.04));
    if (e > 0.03) {
      const u = dx / (e + 0.12) * 0.5, v = dz / (e + 0.12) * 0.5;
      const n = fbm3(u + t * 0.015, v * 1.6, 2.3, 11, 4);
      if (n > 0.6 + bt * 0.02) c = (n - 0.6) * 7 > 0.5 + bt ? [1, 0.98, 0.94] : [0.86, 0.9, 0.92];
    }
    const a = atan2(dx, -dz);
    if (e < 0.06) { const hh = 0.02 + 0.03 * fbm3(a * 2.4, 1, 2, 5, 3); if (e < hh) c = mixCol([0.5, 0.62, 0.56], [0.96, 0.92, 0.82], 0.3 + bt * 0.2); }
    return c;
  };
}
/** The ring's ground: grass, the asphalt annulus with white edge lines, and the red glow of lit brake lamps on the road behind each car. */
export function ringGround(s, { glow = 1 } = {}) {
  const lamps = [];
  if (glow > 0) for (let i = 0; i < N; i++) { const rc = ringCar(i, s); if (rc.brake > 0.02) { const th = rc.th - 2.9 / RR; lamps.push([RR * cos(th), -RR * sin(th), rc.brake]); } }
  return groundPlane({
    y: 0, maxDist: 900,
    material: (h) => {
      const x = h.x, z = h.z, r = hypot(x, z);
      const n = noise3(x * 0.3, 0, z * 0.3, 4), f = noise3(x * 7, 0, z * 7, 5);
      let c;
      if (abs(r - RR) < ROAD_W / 2) {
        c = mixCol([0.2, 0.22, 0.26], [0.26, 0.28, 0.32], n);
        if (f > 0.8) c = mixCol(c, [0.36, 0.38, 0.4], 0.4);
        if (abs(abs(r - RR) - ROAD_W / 2 + 0.3) < 0.12) c = [0.94, 0.94, 0.9];
        h.spec = 0.15;
      } else {
        const gn = fbm3(x * 0.12, 0, z * 0.12, 9, 3);
        c = mixCol([0.3, 0.48, 0.28], [0.44, 0.6, 0.32], gn);
        if (f > 0.82) c = [0.62, 0.72, 0.42];
        if (r < 1.6) c = mixCol([0.5, 0.48, 0.44], c, smoothstep(1.2, 1.6, r));    // the mast's footing
      }
      let gr = 0;
      for (let k = 0; k < lamps.length; k++) { const L = lamps[k]; const dd = (x - L[0]) ** 2 + (z - L[1]) ** 2; if (dd < 16) gr += L[2] * (1 - dd / 16) ** 2; }
      if (gr > 0) { gr = min(1, gr) * glow; c = mixCol(c, [0.9, 0.16, 0.1], gr * 0.55); h.er = 0.35 * gr; h.eg = 0.03 * gr; h.eb = 0.02 * gr; }
      h.r = c[0]; h.g = c[1]; h.b = c[2];
    },
  });
}
/** The mast at the ring's centre with the 360-degree camera on top (ledger L5), a small tripod and a cable box. */
export function mast() {
  const map = (x, y, z) => {
    let d = sdCapsule(x, y, z, 0, 0, 0, 0, 9.2, 0, 0.12), pid = 1;
    for (let k = 0; k < 3; k++) { const a = k * TAU / 3; const ex = 1.4 * cos(a), ez = 1.4 * sin(a); d = min(d, sdCapsule(x, y, z, 0, 2.4, 0, ex, 0, ez, 0.06)); }
    const db = sdRoundBox(x - 0.9, y - 0.35, z + 0.6, 0.35, 0.35, 0.28, 0.05); if (db < d) { d = db; pid = 3; }
    const dcam = sdSphere(x, y - 9.55, z, 0.42); if (dcam < d) { d = dcam; pid = 2; }
    setPart(pid); return d;
  };
  const material = (h) => {
    let c = [0.86, 0.86, 0.84]; h.spec = 0.5;
    if (h.part === 2) { const lens = abs(h.y - 9.55) < 0.14; c = lens ? [0.06, 0.08, 0.12] : [0.18, 0.2, 0.24]; h.spec = 1.4; h.shin = 60; }
    if (h.part === 3) c = [0.3, 0.42, 0.52];
    h.r = c[0]; h.g = c[1]; h.b = c[2];
  };
  return sdfObject({ id: "mast", map, bound: [0, 5, 0, 5.4], material, minPx: 0.3 });
}
/** A round tree (for the ring's far edge). */
export function tree({ pos = [0, 0, 0], h = 7, seed = 1, id = "tree" } = {}) {
  const r = h * 0.3;
  const map = (x, y, z) => {
    const dt = sdCapsule(x, y, z, 0, 0, 0, 0, h * 0.55, 0, h * 0.035);
    let dc = sdSphere(x, y - h * 0.72, z, r);
    dc = smin(dc, sdSphere(x - r * 0.75, y - h * 0.58, z + r * 0.2, r * 0.72), r * 0.3);
    if (dt < dc) { setPart(1); return dt; }
    setPart(2); return dc + (noise3(x * 1.7, y * 1.7, z * 1.7, seed) - 0.5) * r * 0.16;
  };
  const material = (hh) => {
    if (hh.part === 1) { hh.r = 0.36; hh.g = 0.28; hh.b = 0.24; return; }
    const n = noise3(hh.lx * 2.4, hh.ly * 2.4, hh.lz * 2.4, seed + 3);
    const c = n > 0.62 ? [0.46, 0.62, 0.36] : n < 0.36 ? [0.14, 0.28, 0.2] : [0.26, 0.44, 0.28];
    hh.r = c[0]; hh.g = c[1]; hh.b = c[2]; hh.wrap = 0.3; hh.rim = 0.5;
  };
  return sdfObject({ id, map, bound: [0, h * 0.6, 0, h * 0.75], origin: pos, material, minPx: 0.5 });
}
const TREES = Array.from({ length: 14 }, (_, k) => { const a = k * 0.449 + 0.3 * sin(k * 3.1), r = 58 + 14 * fract(sin(k * 12.9) * 43758); return { pos: [r * cos(a * 1.0 + k), 0, r * sin(a + k)], h: 6 + 3 * fract(sin(k * 7.7) * 9131), seed: k }; });
/** The cars on the ring at sim time s: { hero: index painted yellow, tapper: index whose roof is marked, flash(i) 0-1 } */
export function ringCars(s, { hero = -1, flash = null, highlight = -1 } = {}) {
  const out = [];
  for (let i = 0; i < N; i++) {
    const rc = ringCar(i, s);
    const paint = i === hero ? YELLOW : PAINTS[(i * 7) % PAINTS.length];
    out.push(car({ pos: rc.pos, yaw: rc.yaw, paint, brake: rc.brake, dip: 0.035 * clamp01(-rc.a / 3), flash: flash ? flash(i) : 0, id: `rc${i}`, driver: [0.26, 0.2, 0.18] }));
  }
  return out;
}
export function ringSet(s, { trees = true } = {}) {
  return [mast(), trees ? TREES.map((t, k) => tree({ ...t, id: `tree${k}` })) : []];
}

// ---------- the dusk highway ----------
// The road runs along +z (traffic drives toward +z). Three lanes, 3.6 m each, centred on x = 0; each lane is a strip of the ring
// model unrolled and repeated every 230 m, with its own time offset and phase, so jams come in bands that roll back toward -z.
export const LANES = [{ x: -3.6, ds: 9.3, dz: 71 }, { x: 0, ds: 0, dz: 0 }, { x: 3.6, ds: 21.7, dz: 147 }];
export const HW_S0 = 40.0;                    // sim time at the highway shot's τ = 0 (a developed stop-and-go pattern)
export const HERO_LANE = 1;
export let HERO_CAR = 0;                      // chosen below: the car braking into a jam at τ = 0..2
/** A highway car: lane l, car i, at shot time τ; k picks the 230 m tile. */
export function hwCar(l, i, τ, k = 0) {
  const L = LANES[l], c = carAt(i, HW_S0 + τ + L.ds);
  const z = c.d + L.dz + k * RING;
  return { ...c, pos: [L.x, 0, z], yaw: 0 };
}
(() => {
  // pick the hero: a middle-lane car doing about cruise speed at τ = -0.3 and stopped by τ = 2.4
  let best = 0, score = -1e9;
  for (let i = 0; i < N; i++) {
    const a = carAt(i, HW_S0 - 0.3), b = carAt(i, HW_S0 + 2.4), c2 = carAt(i, HW_S0 + 4.5);
    const sc = a.v - 8 * b.v - 2 * c2.v;
    if (sc > score) { score = sc; best = i; }
  }
  HERO_CAR = best;
})();
/** The hero's world z at shot time τ (unwrapped, tile 0). */
export const heroZ = (τ) => hwCar(HERO_LANE, HERO_CAR, τ).pos[2];

export function duskSky() {
  return (dx, dy, dz, X, Y) => {
    const e = dy, bt = bay(X, Y), a = atan2(dx, dz);
    let c = e > 0.12 ? mixCol([0.42, 0.56, 0.68], [0.12, 0.2, 0.36], smoothstep(0.12, 0.8, e + bt * 0.06)) : mixCol([1.0, 0.72, 0.5], [0.42, 0.56, 0.68], smoothstep(-0.02, 0.12, e + bt * 0.05));
    const sd = hypot((a - 0.35) * 0.9, e - 0.02);
    if (sd < 0.5) c = mixCol(c, [1, 0.86, 0.6], ((0.5 - sd) / 0.5) ** 2 * 0.6);
    if (e > 0.06) {
      const u = dx / (e + 0.1) * 0.4, v = dz / (e + 0.1) * 0.4, n = fbm3(u, v * 1.8, 1.7, 21, 4);
      if (n > 0.62 + bt * 0.02) c = mixCol(c, (n - 0.62) * 6 > 0.4 + bt ? [0.98, 0.66, 0.56] : [0.56, 0.5, 0.6], 0.7);
    }
    // a far skyline: low blocks with a few lit windows
    if (e < 0.05 && e > -0.02) {
      const bx = floor(a * 60), hb = 0.012 + 0.03 * fract(sin(bx * 12.9898) * 43758.5);
      if (e < hb) { c = [0.2, 0.24, 0.34]; if (fract(a * 600) < 0.3 && fract(e * 300) < 0.35 && fract(sin((floor(a * 600) + floor(e * 300) * 7) * 3.1) * 999) > 0.7) c = [1, 0.84, 0.5]; }
    }
    return c;
  };
}
/** The highway's ground: asphalt, lane dashes, edge lines, shoulders, verge; brake glow behind each braking car near the camera. */
export function hwGround(τ, { near = 0, span = 120, glow = 1 } = {}) {
  const lamps = [];
  if (glow > 0) for (let l = 0; l < 3; l++) for (let i = 0; i < N; i++) for (let k = -3; k <= 3; k++) {
    const c = hwCar(l, i, τ, k); if (c.brake < 0.02) continue;
    const z = c.pos[2] - 2.9; if (abs(z - near) > span) continue;
    lamps.push([c.pos[0], z, c.brake]);
  }
  return groundPlane({
    y: 0, maxDist: 1500,
    material: (h) => {
      const x = h.x, z = h.z, ax = abs(x);
      const n = noise3(x * 0.3, 0, z * 0.3, 6), f = noise3(x * 6, 0, z * 6, 7);
      let c;
      if (ax < 5.4) {
        c = mixCol([0.24, 0.27, 0.32], [0.3, 0.33, 0.38], n);
        if (f > 0.82) c = mixCol(c, [0.4, 0.42, 0.46], 0.4);
        if (abs(ax - 1.8) < 0.08 && fract(z / 12) < 0.4) c = [0.9, 0.9, 0.86];
        if (abs(ax - 5.2) < 0.09) c = [0.9, 0.88, 0.8];
        h.spec = 0.25; h.shin = 20;
      } else if (ax < 8) c = mixCol([0.34, 0.36, 0.38], [0.4, 0.42, 0.44], n);
      else { const gn = fbm3(x * 0.1, 0, z * 0.1, 3, 3); c = mixCol([0.2, 0.3, 0.26], [0.3, 0.4, 0.3], gn); }
      let gr = 0;
      for (let k = 0; k < lamps.length; k++) { const L = lamps[k]; const dz = z - L[1]; if (abs(dz) > 5) continue; const dd = (x - L[0]) ** 2 * 1.6 + dz * dz; if (dd < 14) gr += L[2] * (1 - dd / 14) ** 2; }
      if (gr > 0) { gr = min(1, gr) * glow; c = mixCol(c, [0.9, 0.16, 0.1], gr * 0.6); h.er = 0.4 * gr; h.eg = 0.04 * gr; h.eb = 0.03 * gr; }
      h.r = c[0]; h.g = c[1]; h.b = c[2];
    },
  });
}
/** The roadside: concrete barriers both sides and lamp posts every 40 m (one object each, repeated along z). */
export function hwSide() {
  const map = (x, y, z) => {
    const ax = abs(x), zz = z - 40 * Math.round(z / 40);
    let d = sdRoundBox(ax - 8.2, y - 0.45, 0, 0.3, 0.45, 1e4, 0.08), pid = 1;
    const dp = min(sdCapsule(ax, y, zz, 8.4, 0, 0, 8.4, 9, 0, 0.11), sdCapsule(ax, y, zz, 8.4, 9, 0, 6.8, 9.3, 0, 0.08));
    if (dp < d) { d = dp; pid = 2; }
    const dl = sdRoundBox(ax - 6.6, y - 9.2, zz, 0.4, 0.09, 0.2, 0.04); if (dl < d) { d = dl; pid = 3; }
    setPart(pid); return d;
  };
  const material = (h) => {
    let c = [0.66, 0.68, 0.7];
    if (h.part === 2) { c = [0.36, 0.4, 0.46]; h.spec = 0.5; }
    if (h.part === 3) { c = [1, 0.9, 0.66]; if (h.ny < -0.3) { h.er = 1.1; h.eg = 0.9; h.eb = 0.55; } }
    h.r = c[0]; h.g = c[1]; h.b = c[2];
  };
  return sdfObject({ id: "hwside", map, bound: [0, 4, 0, 1e5], material, minPx: 0.3 });
}
/** Highway cars within [z0, z1] (all lanes, all tiles). */
export function hwCars(τ, z0, z1, { hero = true } = {}) {
  const out = [];
  for (let l = 0; l < 3; l++) for (let i = 0; i < N; i++) for (let k = -4; k <= 4; k++) {
    const c = hwCar(l, i, τ, k);
    if (c.pos[2] < z0 || c.pos[2] > z1) continue;
    const isHero = hero && l === HERO_LANE && i === HERO_CAR && k === 0;
    out.push(car({ pos: c.pos, yaw: 0, paint: isHero ? YELLOW : PAINTS[(i * 3 + l * 5 + (k + 9) * 7) % PAINTS.length], brake: c.brake, head: 0.8, dip: 0.04 * clamp01(-c.a / 3), id: `hw${l}_${i}_${k}`, driver: [0.26, 0.2, 0.18] }));
  }
  return out;
}

// ---------- lights and the shot ----------
export const DAY = { dir: [0.45, 0.8, 0.4], color: [1.25, 1.16, 1.0], ambSky: [0.52, 0.64, 0.72], ambGround: [0.46, 0.42, 0.38], rimDir: [-0.6, 0.4, -0.6], rimColor: [1, 0.95, 0.88], shadowK: 6, bands: 3 };
export const DUSK = { dir: [-0.3, 0.32, 0.9], color: [1.05, 0.78, 0.6], ambSky: [0.34, 0.42, 0.6], ambGround: [0.3, 0.26, 0.3], rimDir: [0.4, 0.3, -0.8], rimColor: [1, 0.7, 0.5], shadowK: 5, bands: 3 };
export const OUTLINE = { mul: 0.38, tint: [0.04, 0.06, 0.1] };

export function shot(g, { camera, sky, ground, objects = [], light = DAY, fog = null, bloomK = 0.35, vig = 0.22, vigColor = "#0a1220", outline = OUTLINE }) {
  render3d(g.fb, { camera, light, sky, ground, objects: objects.flat(Infinity).filter(Boolean), fog, outline });
  bloom(g.fb, { threshold: 0.8, radius: 6, strength: bloomK });
  vignette(g.fb, { amount: vig, color: vigColor });
}
/** Darken the top and bottom toward ink, where the live number and the plates sit. */
export function frameInk(fb, { top = 0.32, bottom = 0.4, color = [10, 16, 28] } = {}) {
  const Wd = fb.w, Hd = fb.h, d = fb.data;
  for (let y = 0; y < Hd; y++) {
    const v = y / Hd;
    const k = max(top * (1 - smoothstep(0.08, 0.3, v)), bottom * smoothstep(0.6, 0.85, v));
    if (k <= 0.004) continue;
    for (let x = 0; x < Wd; x++) {
      const p = d[y * Wd + x];
      const r = p & 255, gg = (p >>> 8) & 255, b = (p >>> 16) & 255;
      d[y * Wd + x] = (0xff000000 | (Math.round(b + (color[2] - b) * k) << 16) | (Math.round(gg + (color[1] - gg) * k) << 8) | Math.round(r + (color[0] - r) * k)) >>> 0;
    }
  }
}
export function toOut(camera, p) { const P = projectPoint(camera, W, H, p); return P ? { x: P.x * 3, y: P.y * 3, s: P.scale * 3 } : null; }
