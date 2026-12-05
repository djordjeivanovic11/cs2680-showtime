// The storm world (b1, the close): night, slate seas with white caps, a container ship rolling with its stacks, one
// container gone over the side, doors burst, and a crowd of bath toys pouring out into the waves.
import { containerShip, shipContainer, SHIP } from "../../../../toolkits/pixel-space/kit/sdf-cargoship.js";
import { hash3, clamp01, sphereSet } from "../../../../toolkits/pixel-space/kit/sdf.js";
import { drawWorld, camClear, stormSky, greySky, STORM_LIGHT, DAY_LIGHT, SUN_LIGHT, sunnySky, SEA_PALETTES, floatingToy, toyCrowd, TOY_KINDS, seaHeight, seaTilt, look, lerp, lerp3, ease, seg, lightning, rain, TAU } from "./common.js";

export const STORM_BLUE = { deep: [0.02, 0.05, 0.16], mid: [0.05, 0.13, 0.34], light: [0.22, 0.38, 0.66], foam: [0.92, 0.95, 1], sky: [0.2, 0.3, 0.52], glint: [0.85, 0.92, 1.0] };
export const STORM_SEA = (t, flash = 0) => ({ t, amp: 2.2, len: 40, chop: 0.75, dir: 0.5, storm: 0.9, seed: 3, palette: STORM_BLUE, light: [-0.4, 0.75, -0.5], flash, glint: 0.6 });
export const FLASHES = [0.55, 3.0, 6.35];
export const SHIP_POS = [-20, 0, -150];
const CONT_COLOR = [0.72, 0.24, 0.15];

/** The ship's roll and pitch at time t (slow, heavy). */
export const shipMotion = (t) => ({ roll: 0.07 * Math.sin(t * 0.9 + 0.4), pitch: 0.025 * Math.sin(t * 0.7 + 1.2) });

/** The floating container after the fall: half sunk, lolling, doors open toward +z (the camera side). */
export function floatingContainer(t, sea, { pos = [0, 0, -22], doors = 1, sink = 0.55 } = {}) {
  const tl = seaTilt(pos[0], pos[2], sea, 8);
  return shipContainer({ pos: [pos[0], tl.y - sink * 1.3, pos[2]], rot: [tl.pitch * 0.4 + 0.1, Math.PI / 2 + 0.75, tl.roll * 0.4 - 0.32], color: CONT_COLOR, doors });
}

/**
 * The spill: toys streaming out of the open door and spreading toward the camera. Toy i leaves the door at its own time,
 * then drifts outward along a fan. Returns { near: [toy sdf objects], crowd: sphereSet } for the toys around (cx, cz).
 */
export function spill(t, sea, { door = [3.5, -18], since = 0, n = 220, nearMax = 14, cam = [0, 1.5, 0], camDir = [0, -1], nearR = 12, scale = 0.5, spread = 1 } = {}) {
  const near = [], cand = [], X = [], Y = [], Z = [], R = [], K = [];
  for (let i = 0; i < n; i++) {
    const t0 = since + i * 0.012;
    const age = t - t0;
    if (age < 0) continue;
    const ang = (hash3(i, 5, 1, 0) - 0.5) * 2.4 * spread;
    const sp = 1.2 + 2.6 * hash3(i, 5, 2, 0);
    const dist = sp * (1 - Math.exp(-age * 0.9)) * 4 + age * 0.4;
    const x = door[0] + Math.sin(ang) * dist + (hash3(i, 5, 3, 0) - 0.5) * 2;
    const z = door[1] + Math.cos(ang) * dist * 0.9 + (hash3(i, 5, 4, 0) - 0.5) * 2;
    const k = Math.floor(hash3(i, 5, 6, 0) * 4);
    const pop = Math.min(1, age * 3);
    // in front of the camera and close: a real toy; otherwise a sphere impostor
    const fwd = (x - cam[0]) * camDir[0] + (z - cam[2]) * camDir[1];
    const d2 = (x - cam[0]) ** 2 + (z - cam[2]) ** 2;
    if (fwd > 1.5 && d2 < nearR * nearR) cand.push({ d2, kind: TOY_KINDS[k], x, z, yaw: (hash3(i, 5, 7, 0) - 0.5) * 1.6 + Math.sin(t * 0.8 + i) * 0.3, i, pop, k });
    else if (fwd > 0) {
      const y = seaHeight(x, z, sea) + scale * 0.2;
      X.push(x); Y.push(y - (1 - pop) * scale); Z.push(z); R.push(scale * 0.42 * pop); K.push(k);
    }
  }
  cand.sort((a, b) => a.d2 - b.d2);
  for (const c of cand) {
    if (near.length < nearMax) near.push(c);
    else { const y = seaHeight(c.x, c.z, sea) + scale * 0.2; X.push(c.x); Y.push(y - (1 - c.pop) * scale); Z.push(c.z); R.push(scale * 0.42 * c.pop); K.push(c.k); }
  }
  const objs = near.map((o) => floatingToy(sea, { kind: o.kind, x: o.x, z: o.z, yaw: o.yaw, scale, face: { mood: o.i % 2 ? "wide" : "happy", blink: (t * 0.7 + o.i * 0.37) % 2.3 > 2.15 ? 1 : 0, look: [0, 0.2] }, id: "spill-" + o.i }));
  const crowd = toyCrowd({ n: X.length, x: Float32Array.from(X), y: Float32Array.from(Y), z: Float32Array.from(Z), r: Float32Array.from(R), kinds: Uint8Array.from(K) });
  return { objs, crowd };
}

/**
 * The spill at the waterline: a duck in front of us looking back wide-eyed, more toys bobbing around it, the container
 * lolling behind with its doors burst open and toys pouring out, the ship rolling away in the rain with its bridge lit.
 * τ = shot time (drives camera, sea, rain); age = how long the toys have been pouring (0 = the doors just burst).
 */
export function spillShot(g, τ, { age = 6, push = 0.4, hero = true, flashes = [0.55], camX = 0, heroLook = [0.4, 0.1] } = {}) {
  const flash = lightning(τ, flashes);
  const sea = STORM_SEA(τ + 40, flash);
  const cz = 0 - τ * push;
  const camY = camClear(sea, camX, cz, [0.06, -1], { ahead: 3, lift: 0.75 });
  // aim at the hero duck so it sits just above the middle of the frame, clear of the question plate
  const hY = seaHeight(0.3, cz - 2.7, sea);
  const camera = look([camX, camY, cz], [0.32, hY - 0.05 - (camY - hY) * 0.15, cz - 2.7 - 0.4], 58, 0.05 * Math.sin(τ * 0.9));
  const sm = shipMotion(τ + 40);
  const ship = containerShip({ hull: [0.3, 0.33, 0.38], pos: [-55, 0, -230], yaw: 0.3, roll: sm.roll, pitch: sm.pitch, lights: 1, gap: { bay: 6, row: 11, tier: 3 } });
  const cont = floatingContainer(τ + 40, sea, { pos: [-3.0, 0, -19 + cz * 0.2], sink: 0.35, doors: clamp01(age * 2.5) });
  const objs0 = [ship, cont];
  const fl = [];
  if (hero) {
    const hx = 0.3, hz = cz - 2.7;
    const rise = clamp01((age - 0.6) * 1.4);
    objs0.push(floatingToy(sea, { kind: "duck", x: hx, z: hz, yaw: -0.25 + 0.1 * Math.sin(τ * 1.3), scale: 0.4, sink: (1 - ease.outBack(rise)) * 1.2, face: { mood: "wide", blink: (τ % 2.6) > 2.45 ? 1 : 0, look: heroLook }, id: "hero-duck" }));
    fl.push([hx, hz, 0.28]);
  }
  const { objs, crowd } = spill(age, sea, { cam: camera.pos, camDir: [0, -1], door: [-2.4, -14.5 + cz * 0.2], scale: 0.3, nearMax: 10, nearR: 10 });
  drawWorld(g, { camera, sea: { ...sea, floaters: fl }, sky: stormSky(τ, { flash }), light: STORM_LIGHT, objects: [...objs0, ...objs], spheres: [crowd], fog: { color: [0.18, 0.22, 0.27], density: 0.006 } });
  rain(g.fb, τ, { n: 150, alpha: 0.28 + flash * 0.3 });
}

/** Frame one (and the close). */
export function frameOne(g, τ) { spillShot(g, τ, { age: τ + 6 }); }

// the container's slot on the ship (bay 6, outer port row 11, tier 3) in ship space
const SLOT = [SHIP.bay0 + 6 * SHIP.bayPitch, SHIP.deck + 3.5 * SHIP.tierH, -(SHIP.rows * SHIP.rowW) / 2 + 11.5 * SHIP.rowW];
const SHIP_B = [0, 0, -80];

/** Wide: the container ship broadside in the storm, rolling, lightning; τ local. */
export function stormWide(g, τ, { t0 = 2.4 } = {}) {
  const t = t0 + τ;
  const flash = lightning(t, FLASHES);
  const sea = STORM_SEA(t + 40, flash);
  const roll = 0.09 * Math.sin(t * 0.9 + 0.4);
  const ship = containerShip({ hull: [0.3, 0.33, 0.38], pos: SHIP_B, yaw: 0, roll, pitch: 0.02 * Math.sin(t * 0.7), lights: 1 });
  const slot = shipPoint(SLOT, roll);
  const cont = shipContainer({ pos: slot, rot: [roll, 0, 0], color: CONT_COLOR });
  const u = ease.io2(clamp01(τ / 1.6));
  const camera = look([lerp(95, 80, u), lerp(14, 18, u), lerp(70, 55, u)], [lerp(10, 18, u), 12, -78], 46, -0.04);
  drawWorld(g, { camera, sea, sky: stormSky(t, { flash }), light: STORM_LIGHT, objects: [ship, cont], fog: { color: [0.18, 0.22, 0.27], density: 0.0035 }, near: 60 });
  rain(g.fb, t, { n: 170, alpha: 0.3 + flash * 0.3, len: 12 });
}

function shipPoint(p, roll) {
  const c = Math.cos(roll), s = Math.sin(roll);
  return [SHIP_B[0] + p[0], SHIP_B[1] + c * p[1] - s * p[2], SHIP_B[2] + s * p[1] + c * p[2]];
}

/** Close: the outer container's lashings give, it tips off the stack and falls into the sea; splash at τ ≈ 1.45. */
export function containerFall(g, τ, { t0 = 4.0 } = {}) {
  const t = t0 + τ;
  const flash = lightning(t, [4.15, 5.3, 5.6, 6.2]);
  const sea = STORM_SEA(t + 40, flash);
  const roll = 0.13 + 0.03 * Math.sin(t * 2);   // heeled toward us, toward port
  const ship = containerShip({ hull: [0.3, 0.33, 0.38], pos: SHIP_B, yaw: 0, roll, pitch: 0.01, lights: 1, gap: { bay: 6, row: 11, tier: 3 } });
  const slot = shipPoint(SLOT, roll);
  // slide out, tip over the edge, fall (cinematic gravity), hit the water
  const slide = ease.in(clamp01(τ / 0.45));
  const ft = Math.max(0, τ - 0.4);
  const tip = Math.min(1.35, roll + slide * 0.25 + ft * 1.5);
  const y = Math.max(-0.6, slot[1] - 0.5 * 18 * ft * ft);
  const z = slot[2] + slide * 1.2 + ft * 3.2;
  const cont = shipContainer({ pos: [slot[0], y, z], rot: [tip, 0, 0.05 * ft], color: CONT_COLOR });
  const objs = [ship, cont];
  // the splash: a ring of white spray balls thrown up and falling back
  const sp = τ - 1.45;
  const spheres = [];
  if (sp > 0) {
    const n = 90, X = new Float32Array(n), Y = new Float32Array(n), Z = new Float32Array(n), R = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const a = hash3(i, 9, 1, 0) * TAU, v = 4 + 8 * hash3(i, 9, 2, 0), up = 6 + 9 * hash3(i, 9, 3, 0);
      X[i] = slot[0] + Math.cos(a) * v * sp * 0.6 + (hash3(i, 9, 4, 0) - 0.5) * 10;
      Z[i] = z + Math.sin(a) * v * sp * 0.6;
      Y[i] = Math.max(-1, up * sp - 0.5 * 14 * sp * sp);
      R[i] = (0.5 + 0.7 * hash3(i, 9, 5, 0)) * clamp01(1.4 - sp);
    }
    spheres.push(sphereSet({ n, x: X, y: Y, z: Z, r: R, material: (h) => { h.r = 0.85; h.g = 0.9; h.b = 0.93; h.spec = 0; }, outline: false, shadowOnGround: false }));
  }
  const k = clamp01(τ / 2.0);
  // the burst: bright toys thrown up out of the splash, glowing against the deep blue
  if (sp > 0) {
    const n = 70, X = new Float32Array(n), Y = new Float32Array(n), Z = new Float32Array(n), R = new Float32Array(n);
    const cols = [[1, 0.82, 0.1], [1, 0.82, 0.1], [1, 0.82, 0.1], [0.9, 0.16, 0.12], [0.15, 0.4, 0.95], [0.2, 0.75, 0.3]];
    for (let i = 0; i < n; i++) {
      const a = hash3(i, 19, 1, 0) * TAU, v = 3 + 7 * hash3(i, 19, 2, 0), up = 7 + 8 * hash3(i, 19, 3, 0);
      X[i] = slot[0] + Math.cos(a) * v * sp * 0.7; Z[i] = z + Math.sin(a) * v * sp * 0.7;
      Y[i] = Math.max(0.2, up * sp - 0.5 * 14 * sp * sp + 0.3);
      R[i] = 0.7 + 0.5 * hash3(i, 19, 5, 0);
    }
    spheres.push(sphereSet({ n, x: X, y: Y, z: Z, r: R, material: (h) => { const c = cols[Math.floor(hash3(h.part, 19, 4, 0) * cols.length)]; h.r = c[0]; h.g = c[1]; h.b = c[2]; h.spec = 0.5; h.er = c[0] * 0.35; h.eg = c[1] * 0.35; h.eb = c[2] * 0.2; }, outline: false, shadowOnGround: false }));
  }
  const camera = look([slot[0] + lerp(20, 12, k), lerp(5, 4, k), slot[2] + lerp(40, 30, k)], [slot[0] + 3, lerp(slot[1] - 1, 3, ease.io2(clamp01(τ / 1.5))), slot[2] + 3], 54, 0.04 * Math.sin(t * 3));
  drawWorld(g, { camera, sea, sky: stormSky(t, { flash }), light: { ...STORM_LIGHT, color: [1.1, 1.15, 1.4] }, objects: objs, spheres, fog: { color: [0.08, 0.14, 0.3], density: 0.003 }, near: 50 });
  rain(g.fb, t, { n: 170, alpha: 0.3 + flash * 0.3, len: 12 });
}

// ---------- b2: the four toys, close ----------
export const CALM_STORM = (t) => ({ t, amp: 1.1, len: 26, chop: 0.6, dir: 0.5, storm: 0.6, seed: 4, palette: "storm", light: [-0.4, 0.75, -0.5], glint: 0.4 });

/** The four toys: the duck close, then a beaver, a turtle and a frog pop up beside it (times in shot time). */
export function fourToys(g, τ, { pops = [2.06, 2.98, 3.72], pull = 1 } = {}) {
  const sea = { ...DRIFT_SEA(τ + 80, 1), amp: 1.1, palette: BLUE_SEA, storm: 0.15, glint: 1 };
  const u = ease.io2(clamp01((τ - 1.7) / 2.4)) * pull;
  const yA = camClear(sea, 0.05, -0.2, [0, -1], { ahead: 0.6, lift: 0.22, follow: 0.9 });
  // the wide end of the shot: a steady height that follows the swell only gently, so the four toys stay mid-frame
  // follow the toys' own height so the group stays mid-frame while the swell moves around them
  const mY = (seaHeight(0.05, -1.05, sea) + seaHeight(0.42, -1.5, sea) + seaHeight(0.15, -2.05, sea) + seaHeight(0.6, -2.6, sea)) / 4;
  const yB = mY + 0.95;
  const hA = seaHeight(0.05, -1.05, sea);
  const camera = look([lerp(0.05, 0.3, u), lerp(yA, yB, u), lerp(-0.2, 0.6, u)], [lerp(0.05, 0.32, u), lerp(hA + 0.1, mY - 0.1, u), lerp(-1.05, -1.8, u)], lerp(38, 46, u));
  const toys = [];
  const blink = (k) => ((τ + k * 0.7) % 3.1 > 2.95 ? 1 : 0);
  toys.push(floatingToy(sea, { kind: "duck", x: 0.05, z: -1.05, yaw: lerp(0.25, -0.15, u) + 0.12 * Math.sin(τ * 1.4), scale: 0.32, face: { mood: τ < 1.2 ? "wide" : "happy", blink: blink(0), look: [τ < 0.9 ? 0 : 0.6 * Math.sin(τ * 2), 0.1] }, id: "duck2" }));
  const others = [["beaver", 0.42, -1.5, 0.1], ["turtle", 0.15, -2.05, -0.2], ["frog", 0.6, -2.6, -0.35]];
  others.forEach(([kind, x, z, yaw], k) => {
    const p = clamp01((τ - pops[k]) / 0.45);
    if (p <= 0) return;
    toys.push(floatingToy(sea, { kind, x, z, yaw: yaw + 0.1 * Math.sin(τ * 1.2 + k), scale: 0.3, sink: (1 - ease.outBack(p)) * 1.4, face: { mood: k === 2 && τ > pops[2] + 0.8 ? "smug" : "happy", blink: blink(k + 1), look: [-0.3, 0.1] }, id: "pop-" + kind }));
  });
  drawWorld(g, { camera, sea, sky: BLUE_SKY(τ), light: BLUE_LIGHT, objects: toys, near: 14 });
}

// ---------- b3: the drift ----------
export const DRIFT_SEA = (t, clear) => ({ t, amp: lerp(1.8, 1.0, clear), len: 34, chop: 0.55, dir: 0.9, storm: lerp(0.7, 0.2, clear), seed: 5, palette: clear > 0.5 ? "overcast" : "storm", light: [0.4, 0.8, -0.4], glint: 0.6 });

// the open sea after the storm: one rich deep-ocean blue, warm sun, the yellow ducks glowing against it
export const BLUE_SEA = { deep: [0.03, 0.14, 0.36], mid: [0.06, 0.3, 0.66], light: [0.3, 0.62, 0.95], foam: [1, 0.98, 0.9], sky: [0.5, 0.72, 0.95], glint: [1.0, 0.93, 0.7] };
const BLUE_SKY = (t) => (dx, dy, dz) => {
  const e = dy, a = Math.atan2(dx, -dz);
  let c = lerp3([0.86, 0.9, 0.95], [0.16, 0.42, 0.86], clamp01(e * 3.2));
  const sd = Math.hypot(a - 0.5, e - 0.2);
  if (sd < 0.3) c = lerp3(c, [1.0, 0.93, 0.74], (1 - sd / 0.3) * 0.6);
  return c;
};
const BLUE_LIGHT = { ...SUN_LIGHT, color: [1.3, 1.16, 0.95], ambSky: [0.5, 0.62, 0.82] };

/** The flock of toys spread over n positions drifting east (+x) with the wind; returns arrays. */
export function flock(t, { n = 420, cx = 0, cz = 0, spread = 1, scale = 0.3, drift = 0.6 } = {}) {
  const X = [], Y = [], Z = [], R = [], K = [];
  for (let i = 0; i < n; i++) {
    const a = hash3(i, 21, 1, 0) * TAU, rr = Math.sqrt(hash3(i, 21, 2, 0)) * (6 + 30 * spread);
    X.push(cx + Math.cos(a) * rr * 1.4 + t * drift * (0.8 + 0.4 * hash3(i, 21, 3, 0)));
    Z.push(cz + Math.sin(a) * rr * 0.8);
    Y.push(0); R.push(scale * 0.42); K.push(Math.floor(hash3(i, 21, 4, 0) * 4));
  }
  return { X, Y, Z, R, K };
}

/** Crane up over the flock spreading out on a clearing sea (τ in 0..1.9): three toys ride the swell in the foreground. */
export function driftHigh(g, τ, { n = 520 } = {}) {
  const t = 12.67 + τ;
  const clear = clamp01(τ / 3);
  const sea = { ...DRIFT_SEA(t + 60, 1), amp: 1.5, palette: BLUE_SEA, storm: 0.15, glint: 1 };   // the open sea after the storm, in sun
  const f = flock(τ, { n, spread: 0.3 + τ * 0.25, drift: 1.4, cx: 4, cz: -16 });
  for (let i = 0; i < f.X.length; i++) f.Y[i] = seaHeight(f.X[i], f.Z[i], sea) + 0.05;
  const crowd = toyCrowd({ n: f.X.length, x: Float32Array.from(f.X), y: Float32Array.from(f.Y), z: Float32Array.from(f.Z), r: Float32Array.from(f.R).map((r) => r * 3.4), kinds: Uint8Array.from(f.K) });
  const dx = τ * 0.8;
  const u0 = ease.io2(clamp01(τ / 1.9));
  // the duck rides at the middle of the shot (it sits where the camera looks); a frog and a turtle off to the sides
  // recognisable toys near the camera (duck, beaver, turtle, frog), the domes beyond are the far crowd
  const kinds4 = ["duck", "duck", "beaver", "turtle", "duck", "frog"];
  const closeToys = [];
  for (let k = 0; k < 26; k++) {
    const kx = -4.5 + 11 * hash3(k, 33, 1, 0) + τ * 0.8, kz = -2.6 - 11 * hash3(k, 33, 2, 0);
    closeToys.push(floatingToy(sea, { kind: kinds4[k % 6], x: kx, z: kz, yaw: hash3(k, 33, 3, 0) * TAU, scale: 0.5 + 0.2 * hash3(k, 33, 4, 0), face: { mood: "happy", blink: 0, look: [0, 0.3] }, id: "ct-" + k }));
  }
  const near = [["duck", lerp(0.6, 2.4, u0) - 0.1, lerp(-3.0, -6.6, u0), 0.6, 0.85], ["frog", -1.3 + dx, -3.6, -0.3, 0.6], ["turtle", 2.6 + dx, -4.2, 0.9, 0.6]].map(([kind, x, z, yaw, sc]) =>
    floatingToy(sea, { kind, x, z, yaw, scale: sc, face: { mood: "happy", blink: (τ % 2.2) > 2.05 ? 1 : 0, look: [0, 0.4] }, id: "high-" + kind }));
  const u = ease.io2(clamp01(τ / 1.9));
  const camera = look([lerp(-0.5, 1.5, u), lerp(2.2, 4.4, u), lerp(2.0, 3.6, u)], [lerp(0.6, 2.4, u), lerp(-0.6, -0.1, u), lerp(-4, -9, u)], 50);
  drawWorld(g, { camera, sea, sky: BLUE_SKY(t), light: BLUE_LIGHT, objects: [...near, ...closeToys], spheres: [crowd], near: 40 });
}

/** Low, riding with one duck across the swell while days and nights pass overhead (the months). */
export function driftRide(g, τ, { days = 2.2, t0 = 14.6 } = {}) {
  const t = t0 + τ;
  const sea = DRIFT_SEA(t + 60, 1);
  const dx = τ * 1.6;
  const night = 0.5 - 0.5 * Math.cos(τ * TAU / (3.4 / days));
  const sky = greySky(t, { clear: 0.5, night: night * 0.85 });
  const hy = seaHeight(dx, -0.4, sea);
  const camera = look([dx + 1.2, 0.7 + hy * 0.6, 1.2], [dx - 0.6, hy * 0.5 - 0.05, -1.6], 46, 0.03 * Math.sin(τ * 1.5));
  const duck = floatingToy(sea, { kind: "duck", x: dx, z: -0.4, yaw: Math.PI / 2 - 0.5 + 0.1 * Math.sin(τ), scale: 0.32, face: { mood: night > 0.6 ? "worry" : "happy", blink: (τ % 2.2) > 2.05 ? 1 : 0, look: [0.4, 0.3] }, id: "rider" });
  const f = flock(τ, { n: 160, cx: dx - 8, cz: -10, spread: 0.5, drift: 0.2 });
  for (let i = 0; i < f.X.length; i++) f.Y[i] = seaHeight(f.X[i], f.Z[i], sea) + 0.05;
  const crowd = toyCrowd({ n: f.X.length, x: Float32Array.from(f.X), y: Float32Array.from(f.Y), z: Float32Array.from(f.Z), r: Float32Array.from(f.R), kinds: Uint8Array.from(f.K) });
  const dim = 1 - night * 0.55;
  drawWorld(g, { camera, sea: { ...sea, palette: BLUE_SEA, glint: 1 }, sky: BLUE_SKY(t), light: { ...BLUE_LIGHT, color: [1.05 * dim, 1.03 * dim, 1.0 * dim + night * 0.1], ambSky: [0.62 * dim, 0.66 * dim, 0.72 * dim + 0.06 * night] }, objects: [duck], spheres: [crowd], near: 20 });
}

/** (test) the ship alone, side-on, and a container. */
export function shipTest(g, τ) {
  const sea = STORM_SEA(τ + 40, 0);
  const camera = look([60, 25, 160], [0, 12, 0], 50);
  const ship = containerShip({ hull: [0.3, 0.33, 0.38], pos: [0, 0, 0], yaw: 0, roll: 0.05, lights: 1, gap: { bay: 6, row: 11, tier: 3 } });
  const cont = shipContainer({ pos: [40, 4, 60], rot: [0, 0.6, 0], color: [0.5, 0.16, 0.12], doors: τ });
  drawWorld(g, { camera, sea, sky: stormSky(τ, {}), light: STORM_LIGHT, objects: [ship, cont], near: 0 });
}
