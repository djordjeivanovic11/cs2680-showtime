// A twin-engine wide-body airliner for the SDF renderer (kit/sdf.js) whose wings bend: a round fuselage with a tapered nose
// and cockpit windows, a row of cabin windows, swept tapered wings with dihedral, raked tips and panel lines, two engines on
// pylons that ride the wing as it bends, a swept fin and tailplane. `bend` lifts each wingtip by that many metres along the
// shape of a beam fixed at the body under a spread load (most rise at the tip); `thick` scales the wing's depth (a stiff,
// heavy wing); `skin: "carbon"` shows a dark carbon-fibre weave on the wing instead of paint. Generic: no airline's livery,
// a single accent colour on the fin and nacelles.
//
// Plane space (metres, about a 787-8: span 60 m, length 57 m): +x the right wing, +y up, +z forward (the nose). The
// fuselage axis is y = 0; the wing root's leading edge sits at z = +3. Place it with origin/scale/yaw/pitch/roll.
//   airliner({ pos, scale, yaw, pitch, roll, bend, bendL, bendR, thick, engines, skin, accent, gear, id, parts })
// Helpers: wingPoint(opts, side, u, f, top) gives the plane-space point on a wing's upper (top=true) or lower surface at
// span fraction u (0 root, 1 tip) and chord fraction f (0 leading edge, 1 trailing edge), with the bend applied (pads,
// arrows, rods and cameras attach there); bendShape(u) is the normalised beam curve. Pure functions: no clocks, no randomness.

import { sdfObject, sdCapsule, sdEllipsoid, sdRoundCone, sdCylinder, sdBox, smin, setPart, clamp01, noise3, mixCol } from "./sdf.js";

const { abs, min, max, sqrt, sin, cos, tan, PI } = Math;

export const AIRLINER = {
  R: 2.9,            // fuselage radius
  zNose: 28, zTail: -28.5, zBodyF: 19, zBodyA: -15,
  rootX: 2.4, tipX: 30, rootZ: 3, sweep: 0.56, rootChord: 10.5, tipChord: 2.2, rootTh: 1.25, tipTh: 0.24, dihedral: 0.1,
  engineU: 0.33, engineR: 1.55, engineL: 6.4,
};

const PAINT = 1, BELLY = 2, WING = 3, NACELLE = 4, FIN = 5, WINDOW = 6, COCKPIT = 7, INTAKE = 8, GEAR = 9;

/** Normalised deflection of a beam fixed at u = 0 under a uniform load (0 at the root, 1 at the tip). */
export const bendShape = (u) => { const q = clamp01(u); return (q * q * (6 - 4 * q + q * q)) / 3; };

const A = AIRLINER;
const span = A.tipX - A.rootX;
/** Wing geometry at span fraction u: leading-edge z, chord, thickness, base height (dihedral). */
function wingAt(u, thick) {
  const x = A.rootX + span * u;
  const le = A.rootZ - (x - A.rootX) * A.sweep;
  const c = A.rootChord + (A.tipChord - A.rootChord) * u;
  const th = (A.rootTh + (A.tipTh - A.rootTh) * u) * thick;
  const y0 = -1.2 + (x - A.rootX) * A.dihedral;
  return { x, le, c, th, y0 };
}

/** Plane-space point on a wing surface. side = 1 right, -1 left. */
export function wingPoint(opts = {}, side = 1, u = 1, f = 0.4, top = true) {
  if (is767(opts)) return wingPoint767(opts, side, u, f, top);
  const bend = side > 0 ? (opts.bendR ?? opts.bend ?? 0) : (opts.bendL ?? opts.bend ?? 0);
  const thick = opts.thick ?? 1;
  const w = wingAt(u, thick);
  const ys = w.th * airfoilHalf(f);
  return [side * w.x, w.y0 + bend * bendShape(u) + (top ? ys * 1.0 : -ys * 0.55), w.le - f * w.c];
}
/** Half-thickness profile of the airfoil (0..1 at chord fraction f), a NACA-like curve. */
function airfoilHalf(f) { const q = clamp01(f); return 3.4 * (0.2969 * sqrt(q) - 0.126 * q - 0.3516 * q * q + 0.2843 * q * q * q - 0.1015 * q ** 4); }

export function airliner(o = {}) {
  if (is767(o)) return airliner767(o);
  const opts = { bend: 0, thick: 1, engines: true, skin: "paint", accent: [0.16, 0.36, 0.86], gear: false, ...o };
  const bendR = opts.bendR ?? opts.bend, bendL = opts.bendL ?? opts.bend;
  const thick = opts.thick;
  const skinCarbon = opts.skin === "carbon";
  const parts = opts.parts || { body: true, wings: true, tail: true };
  // engine centres (plane space) per side, riding the bent wing
  const eng = [];
  if (opts.engines) for (const s of [1, -1]) {
    const u = A.engineU, w = wingAt(u, thick), b = (s > 0 ? bendR : bendL) * bendShape(u);
    eng.push({ s, x: s * w.x, y: w.y0 + b - 2.1, z: w.le + 2.6, wy: w.y0 + b, wle: w.le });
  }
  // the rotation of the whole plane (yaw about y, pitch about x, roll about z), applied as the inverse to the query point
  const yaw = opts.yaw || 0, pitch = opts.pitch || 0, roll = opts.roll || 0;
  const cy = cos(yaw), sy = sin(yaw), cp = cos(pitch), sp = sin(pitch), cr = cos(roll), sr = sin(roll);
  const toLocal = (x, y, z, out) => {
    // undo yaw
    let X = x * cy - z * sy, Z = x * sy + z * cy, Y = y;
    // undo pitch (+pitch = nose up)
    const Y2 = Y * cp - Z * sp, Z2 = Y * sp + Z * cp; Y = Y2; Z = Z2;
    // undo roll (+roll = right wing down)
    const X3 = X * cr - Y * sr, Y3 = X * sr + Y * cr; X = X3; Y = Y3;
    out[0] = X; out[1] = Y; out[2] = Z;
  };
  const q = [0, 0, 0];

  function wingDist(x, y, z) {
    const s = x >= 0 ? 1 : -1, ax = abs(x);
    if (ax < A.rootX - 1.5) return 1e9;
    const u = clamp01((ax - A.rootX) / span);
    const w = wingAt(u, thick);
    const bend = (s > 0 ? bendR : bendL) * bendShape(u);
    const yy = y - w.y0 - bend;
    // chord-wise coordinate and the airfoil's half-thickness there
    const f = (w.le - z) / w.c;
    const fc = clamp01(f);
    const hy = w.th * airfoilHalf(fc);
    const yc = hy * 0.22;    // a little camber: the upper surface is fuller
    // distance in the section: inside the chord, vertical distance to the surface; outside, the round distance to the ends
    let ds;
    if (f >= 0 && f <= 1) ds = abs(yy - yc) - hy * 0.95;
    else { const dz = (f < 0 ? -f : f - 1) * w.c; ds = sqrt(dz * dz + (yy - yc) * (yy - yc)) - (f < 0 ? hy * 0.3 + 0.05 : 0.05); }
    // span limits: the tip, raked back a little
    const tipX = A.tipX - max(0, -f) * 0 - max(0, f - 0.2) * 0.9;
    const dx = ax - tipX;
    let d = max(ds, dx);
    // slope of the bend and sweep stretch the field: keep the march safe
    return d * 0.82;
  }

  const map = (x, y, z) => {
    toLocal(x, y, z, q);
    const X = q[0], Y = q[1], Z = q[2];
    let d = 1e9, pid = PAINT;
    if (parts.body) {
      // fuselage: a capsule with a rounded nose and a tail cone sweeping up
      let db = sdCapsule(X, Y, Z, 0, 0, A.zBodyA, 0, 0, A.zBodyF, A.R);
      db = smin(db, sdEllipsoid(X, Y + 0.25, Z - A.zBodyF, A.R, A.R * 0.95, (A.zNose - A.zBodyF)), 0.6);
      db = smin(db, sdRoundCone(X, Y, Z, 0, 0, A.zBodyA, 0, 1.3, A.zTail, A.R, 0.55), 0.4);
      d = db;
      // wing-body fairing (belly)
      const df = sdEllipsoid(X, Y + 1.9, Z - 0.5, 2.6, 1.3, 8.5);
      if (df < d) pid = BELLY;
      d = smin(d, df, 0.6);
    }
    if (parts.wings) {
      const dw = wingDist(X, Y, Z);
      if (dw < d) pid = WING;
      d = smin(d, dw, 0.35);
      // engines on pylons
      for (const e of eng) {
        const dn = sdRoundCone(X, Y, Z, e.x, e.y, e.z + A.engineL * 0.5, e.x, e.y + 0.1, e.z - A.engineL * 0.5, A.engineR, A.engineR * 0.72);
        const dp = sdBox(X - e.x, Y - (e.y + e.wy) * 0.5 - 0.2, Z - e.z + 0.6, 0.18, abs(e.wy - e.y) * 0.5, 2.8);
        if (dn < d) pid = NACELLE;
        if (dp < d && dp < dn) pid = WING;
        d = min(d, min(dn, dp));
      }
    }
    if (parts.tail) {
      // the fin: a swept slab on top of the tail cone
      const tz = A.zTail + 6.5;
      const hf = clamp01((Y - 1.5) / 9.5);
      const fle = tz - hf * 6.2, fc = 7.6 - 4.4 * hf;
      const ff = (fle - Z) / fc;
      const fth = 0.55 * (1 - 0.5 * hf);
      let dfin = max(abs(X) - fth * airfoilHalf(clamp01(ff)) * 1.6 - 0.02, max(Y - 11, 1.5 - Y));
      dfin = max(dfin, max(-ff, ff - 1) * fc);
      if (dfin < d) pid = FIN;
      d = smin(d, dfin * 0.8, 0.3);
      // tailplane: swept, small dihedral
      const ax = abs(X);
      if (ax < 11) {
        const u = clamp01((ax - 1) / 9.5);
        const le = A.zTail + 7.5 - u * 5.0, c = 5.8 - 3.6 * u, yy = Y - 1.4 - u * 0.9;
        const f = (le - Z) / c, th = 0.5 - 0.3 * u;
        let dt = max(abs(yy) - th * airfoilHalf(clamp01(f)), max(-f, f - 1) * c);
        dt = max(dt, ax - 10.5);
        if (dt < d) pid = WING;
        d = smin(d, dt * 0.85, 0.25);
      }
    }
    if (opts.gear) {
      for (const gx of [-2.6, 2.6]) {
        const dg = sdCylinder(X - gx, Y + 4.6, Z + 1.0, 0.65, 0.35);
        if (dg < d) pid = GEAR;
        d = min(d, sdCapsule(X, Y, Z, gx, -2.5, -1, gx, -4.4, -1, 0.22), dg);
      }
    }
    setPart(pid);
    return d;
  };

  const accent = opts.accent;
  const material = (h) => {
    toLocal(h.lx, h.ly, h.lz, q);
    const X = q[0], Y = q[1], Z = q[2];
    const p = h.part;
    let c = [0.97, 0.95, 0.9];
    h.spec = 0.45; h.shin = 34; h.rim = 1.2;
    if (p === PAINT || p === BELLY) {
      c = Y < -1.4 ? [0.82, 0.83, 0.84] : [0.97, 0.95, 0.9];
      // a thin accent cheatline and the cabin windows
      if (Z > A.zBodyA - 4 && Z < A.zBodyF + 1 && abs(Y - 0.75) < 0.2 && abs(X) > 1.5) {
        const k = ((Z * 1.0) % 1 + 1) % 1;
        if (k < 0.45 && !(Z > 0.5 && Z < 3.5) && !(Z > 14 && Z < 15.3)) c = [0.16, 0.2, 0.3];
      }
      // doors: thin outlines
      for (const dz of [17.5, 2.0, -12.5]) if (abs(Y - 0.3) < 1.2 && abs(abs(Z - dz) - 0.55) < 0.06 && abs(X) > 1.5) c = [0.7, 0.7, 0.72];
      // the cockpit windows
      if (Z > 22.6 && Z < 24.4 && Y > 0.55 && Y < 1.15 && abs(X) > 0.4) { c = [0.12, 0.16, 0.24]; h.spec = 1.2; h.shin = 60; }
      // a soft accent belly stripe toward the tail
      if (Z < -16 && Y > 0.9 && Y < 1.5) c = accent;
    } else if (p === WING) {
      c = opts.wingTone || [0.93, 0.93, 0.92];
      if (skinCarbon) {
        // carbon-fibre twill: two crossing tows, dark with a soft sheen
        const a = (X + Z) * 3.2, b = (X - Z) * 3.2;
        const ia = Math.floor(a), ib = Math.floor(b);
        const over = ((ia + ib) & 3) < 2;
        const fa = a - ia, fb = b - ib;
        const k = over ? 0.11 + 0.06 * sin(fa * PI) : 0.07 + 0.05 * sin(fb * PI);
        c = [k, k * 1.02, k * 1.08]; h.spec = 1.1; h.shin = 22;
      } else {
        // panel lines along and across the span
        const ax = abs(X);
        if (abs(((ax * 0.42) % 1) - 0.5) > 0.48) c = [0.8, 0.81, 0.83];
        if (abs(((Z * 0.55) % 1 + 1) % 1 - 0.5) > 0.485) c = [0.82, 0.83, 0.84];
        if (ax > A.tipX - 1.2) c = accent;
        // the wing's own details on the upper surface: a grey leading-edge strip, spoiler panels ahead of the flaps
        if (ax > A.rootX + 0.5 && ax < A.tipX - 1.2) {
          const u = (ax - A.rootX) / span, w = wingAt(u, thick), f = (w.le - Z) / w.c;
          if (f < 0.07) c = [0.7, 0.72, 0.75];
          if (Y > -1.2 + (ax - A.rootX) * A.dihedral && f > 0.68 && f < 0.8 && u < 0.7 && abs(((u * 9) % 1) - 0.5) < 0.46) c = [0.78, 0.79, 0.81];
        }
      }
    } else if (p === NACELLE) {
      c = [0.95, 0.94, 0.9];
      for (const e of eng) if (abs(X - e.x) < 2.2) {
        if (Z > e.z + A.engineL * 0.5 - 0.35) { c = [0.08, 0.08, 0.1]; h.spec = 0; }
        else if (Z > e.z - 0.6 && Z < e.z + 0.9) c = accent;
        else if (Z < e.z - A.engineL * 0.5 + 0.9) c = [0.66, 0.66, 0.68];
      }
    } else if (p === FIN) {
      c = accent;
      // the generic tail mark: a paper-white chevron
      const v = (Y - 3.5) * 0.6 - (A.zTail + 6.5 - Z) * 0.25;
      if (Y > 3 && abs(v - 1.2) < 0.35) c = [0.98, 0.96, 0.9];
    } else if (p === GEAR) { c = [0.15, 0.15, 0.17]; h.spec = 0.1; }
    h.r = c[0]; h.g = c[1]; h.b = c[2];
  };

  const sc = opts.scale ?? 1;
  return sdfObject({ id: opts.id || "airliner", map, material, origin: opts.pos || [0, 0, 0], scale: sc, bound: [0, Math.max(bendR, bendL, 0) * 0.4, 0, 36 + Math.max(bendR, bendL, 0) * 0.3], minPx: opts.minPx ?? 0.35 });
}

// ---------------------------------------------------------------------------------------------------------------------------
// The Boeing 767-200 (`type: "767-200"`): proportions from Boeing's airport-planning document D6-58328 (span 47.57 m, length
// 48.51 m, fuselage 5.03 m wide x 5.41 m tall), a forward-set low wing with a 35-degree leading edge, the inboard trailing-edge
// kink and square streamwise tips (no rake, no winglet), two JT9D-sized nacelles slung forward close under the wing (a hollow
// inlet with a windmilling fan, mid-span shroud ring and spinner; a fan cowl, a narrower core cowl and a plug), the blunt
// drooped 757/767 nose with six windscreen panes over a shallow V, a curved dorsal fillet and a conventional tail. Gear: a
// two-wheel nose gear that can hang unlocked or fold back into its well (`noseCollapse` 0-1), two four-wheel main bogies with
// the unloaded forward tilt (`bogieTilt`), and a ram air turbine that drops from the belly on the right, aft of the wing root
// (`rat` 0-1; its position is a reconstruction). Generic livery: white upper body, light grey belly, one accent colour (a thin
// band on each fan cowl and a pinstripe under the windows); the fin is plain. Plane space as the default airliner: metres,
// +x right wing, +y up, +z nose, fuselage axis y = 0; nose tip z = +24, fin tip z = -24.5; with the gear down the wheels'
// bottoms sit at y = -4.6 (B767.groundY), so pos[1] = ground + 4.6 stands it on a runway. Handedness: kit/sdf.js cameras show +x on
// the LEFT when looking along +z, so the 767's physical LEFT wing (red nav light, the captain's side) is +x and its RIGHT wing
// (green light, the RAT) is -x; points767 names sides physically (fanL is +x).
// Time: `t` (s) turns the windmilling fans (`fanRate` rev/s, or set `fan` in radians directly) and the RAT; `cabin` 0-1 lights
// the cabin windows warm (an evening flight). `xray: { u0, u1, f0, f1, fill, side }` cuts a window into the wing's upper skin
// over the tank (span fraction u, chord fraction f) showing ribs, spars and stringers, with `fill` 0-1 of the panel (from the
// rear spar forward) in fuel amber.
export const B767 = {
  rx: 2.52, ry: 2.70, zNose: 24.0, zBodyF: 17.8, zBodyA: -10.9, zCone: -23.2, zTail: -24.5, droop: 0.75,
  rootX: 2.52, tipX: 23.79, rootZ: 8.4, sweep: 0.70, rootChord: 10.7, kinkX: 7.5, kinkChord: 7.9, tipChord: 2.29,
  y0: -1.6, dihedral: 0.105, tcRoot: 0.175, tcTip: 0.13,
  engX: 7.92, engY: -2.22, engZ: 8.35, engR: 1.43, inletR: 1.17, fanDepth: 0.72, fanBlades: 22, engLen: 7.1,
  finTop: 11.3, finRootY: 2.2, finLeRoot: -15.6, finLeTop: -22.0, finRootChord: 7.9, finTipChord: 2.5, dorsalZ: -11.3,
  tpSpan: 9.31, tpLeRoot: -16.3, tpLeTip: -21.8, tpRootChord: 5.6, tpTipChord: 2.0, tpY: 0.75,
  noseGearZ: 19.45, noseWheelR: 0.47, mainX: 4.65, mainZ: -0.25, mainWheelR: 0.585, axle: 1.45, groundY: -4.6,
  doors: [18.5, -12.1], exit: 4.2, windowY: 0.62, windowPitch: 0.508, reg: [0, 0.2, -15.0],
};
const V = B767;
const is767 = (o) => o && (o.type === "767-200" || o.type === "767");
const tcAt = (u) => V.tcRoot + (V.tcTip - V.tcRoot) * u;
const span767 = V.tipX - V.rootX;
const teRoot = V.rootZ - V.rootChord, teKink = V.rootZ - (V.kinkX - V.rootX) * V.sweep - V.kinkChord;
const teTip = V.rootZ - (V.tipX - V.rootX) * V.sweep - V.tipChord;
/** 767 wing geometry at span fraction u: x, leading-edge z, chord, thickness scale, chord-plane height. */
function wing767At(u, thick = 1) {
  const x = V.rootX + span767 * u;
  const le = V.rootZ - (x - V.rootX) * V.sweep;
  const te = x < V.kinkX ? teRoot + (teKink - teRoot) * ((x - V.rootX) / (V.kinkX - V.rootX)) : teKink + (teTip - teKink) * ((x - V.kinkX) / (V.tipX - V.kinkX));
  const c = le - te;
  return { x, le, c, th: c * tcAt(u) * thick, y0: V.y0 + (x - V.rootX) * V.dihedral };
}
/** Plane-space point on a 767 wing surface (side 1 right, -1 left; u span fraction; f chord fraction), bend applied. */
export function wingPoint767(opts = {}, side = 1, u = 1, f = 0.4, top = true) {
  const bend = side > 0 ? (opts.bendR ?? opts.bend ?? 0) : (opts.bendL ?? opts.bend ?? 0);
  const w = wing767At(clamp01(u), opts.thick ?? 1);
  const ys = w.th * airfoilHalf(f);
  return [side * w.x, w.y0 + bend * bendShape(u) + ys * 0.22 + (top ? ys * 0.95 : -ys * 0.95), w.le - f * w.c];
}
/** The pose transform shared by every airliner: plane-space point p -> world, with opts.pos/scale/yaw/pitch/roll. */
export function planeToWorld(opts = {}, p = [0, 0, 0]) {
  const yaw = opts.yaw || 0, pitch = opts.pitch || 0, roll = opts.roll || 0, s = opts.scale ?? 1, o = opts.pos || [0, 0, 0];
  let X = p[0], Y = p[1], Z = p[2];
  // redo roll, pitch, yaw (the inverse of toLocal)
  const cr = cos(roll), sr = sin(roll);
  const X1 = X * cr + Y * sr, Y1 = -X * sr + Y * cr; X = X1; Y = Y1;
  const cp = cos(pitch), sp = sin(pitch);
  const Y2 = Y * cp + Z * sp, Z2 = -Y * sp + Z * cp; Y = Y2; Z = Z2;
  const cy = cos(yaw), sy = sin(yaw);
  const X3 = X * cy + Z * sy, Z3 = -X * sy + Z * cy; X = X3; Z = Z3;
  return [o[0] + X * s, o[1] + Y * s, o[2] + Z * s];
}
/** Named plane-space points on the 767 (with the gear and fan state of opts): fan centres, inlet lips, nose contact, gear, the
 *  registration's place on the aft fuselage, the cockpit windows, the RAT hub. Use planeToWorld(opts, p) to place labels. */
export function points767(opts = {}) {
  const ns = noseGear767(opts.noseCollapse ?? 0);
  return {
    fanL: [V.engX, V.engY, V.engZ - V.fanDepth], fanR: [-V.engX, V.engY, V.engZ - V.fanDepth],
    inletL: [V.engX, V.engY, V.engZ], inletR: [-V.engX, V.engY, V.engZ], nozzleL: [V.engX, V.engY + 0.15, V.engZ - V.engLen],
    noseWheel: ns.wheel, noseContact: [0, -2.45, 21.0], mainL: [V.mainX, V.groundY + V.mainWheelR, V.mainZ], mainR: [-V.mainX, V.groundY + V.mainWheelR, V.mainZ],
    cockpit: [0, 0.95, 21.7], reg: V.reg.slice(), rat: [-1.45, -3.6, -3.4], wingRootL: [V.rootX, V.y0, V.rootZ - 4], finTip: [0, V.finTop, V.finLeTop - 1],
  };
}
/** Nose-gear geometry for a collapse fraction c (0 locked down, 1 folded back into the well). */
function noseGear767(c) {
  const pv = [0, -2.05, 19.95];                      // the pivot under the floor
  const L = Math.hypot(-4.6 + V.noseWheelR - pv[1], V.noseGearZ - pv[2]);
  const a0 = Math.atan2(V.noseGearZ - pv[2], -(-4.6 + V.noseWheelR - pv[1]));   // angle from straight down, + = forward
  const a = a0 - clamp01(c) * 1.42;                  // swings back (aft) and up
  return { pivot: pv, wheel: [0, pv[1] - L * cos(a), pv[2] + L * sin(a)], a };
}
/** Pitch (rad) and origin height that stand the 767 on a runway at height `ground` with the nose gear collapsed by c (0-1):
 *  mains on their tyres, the nose (c = 1) resting on its belly (about -6 degrees: tail high). */
export function groundPose767({ ground = 0, noseCollapse = 0 } = {}) {
  const m = [0, V.groundY, V.mainZ], n = [0, -2.45 - 0.05, 21.0];
  // nose-down angle where the belly meets the ground, held to 5.5 degrees (the research's at-rest pitch) so the nacelle lips stay
  // just clear of the runway (about 0.15 m; no source has them scraping)
  const rest = Math.min(Math.atan2(-(n[1] - m[1]), n[2] - m[2]), 0.096);
  const pitch = rest * smoothstep01(clamp01(noseCollapse));
  return { pitch, y: ground - (m[1] * cos(pitch) + m[2] * sin(pitch)) };
}
const smoothstep01 = (u) => u * u * (3 - 2 * u);
const hash01 = (a, b) => { const v = sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
/** The 767's body section at station Z (plane space): centre height yc, half height h, half width rx. The barrel is the egg
 *  (rx x ry); aft of zBodyA the tail cone lofts to the APU exhaust (radius 0.32, about 1.05 m above the axis): the belly line
 *  rises early, the crown drops late, both with zero slope where the cone meets the barrel. */
function sec767(Z) {
  const u = clamp01((V.zBodyA - Z) / (V.zBodyA - V.zCone));
  if (u <= 0) return { yc: 0, h: V.ry, rx: V.rx };
  const top = V.ry - (V.ry - 1.37) * u * u * (0.6 + 0.4 * u), bot = -V.ry + (V.ry + 0.73) * u * u * (2.2 - 1.2 * u);
  const h = (top - bot) / 2;
  return { yc: (top + bot) / 2, h, rx: max(0.32, V.rx * h / V.ry) };
}

const P7 = { BODY: 1, BELLY: 2, WING: 3, NAC: 4, FIN: 5, INLET: 6, FAN: 7, CORE: 8, GEAR: 9, TYRE: 10, RAT: 11, TP: 12 };

function airliner767(o = {}) {
  const opts = { bend: 0, thick: 1, engines: true, accent: [0.55, 0.13, 0.15], gear: false, noseCollapse: 0, bogieTilt: 0.2, rat: 0, cabin: 0, t: 0, fanRate: 0.55, stripe: true, ...o };
  const bendR = opts.bendR ?? opts.bend, bendL = opts.bendL ?? opts.bend;
  const thick = opts.thick;
  const parts = opts.parts || { body: true, wings: true, tail: true };
  const fanA = opts.fan ?? opts.t * opts.fanRate * 2 * PI;
  const ratA = opts.ratSpin ?? opts.t * 9 * 2 * PI;
  const gearOn = !!opts.gear;
  const ng = noseGear767(opts.noseCollapse);
  const tilt = opts.bogieTilt;
  const rat = clamp01(opts.rat);
  const yaw = opts.yaw || 0, pitch = opts.pitch || 0, roll = opts.roll || 0;
  const cy = cos(yaw), sy = sin(yaw), cp = cos(pitch), sp = sin(pitch), cr = cos(roll), sr = sin(roll);
  const toLocal = (x, y, z, out) => {
    let X = x * cy - z * sy, Z = x * sy + z * cy, Y = y;
    const Y2 = Y * cp - Z * sp, Z2 = Y * sp + Z * cp; Y = Y2; Z = Z2;
    const X3 = X * cr - Y * sr, Y3 = X * sr + Y * cr; X = X3; Y = Y3;
    out[0] = X; out[1] = Y; out[2] = Z;
  };
  const q = [0, 0, 0];
  const eng = [];
  if (opts.engines) for (const s of [1, -1]) {
    const b = (s > 0 ? bendR : bendL) * bendShape((V.engX - V.rootX) / span767);
    eng.push({ s, x: s * V.engX, y: V.engY + b, z: V.engZ, wy: wing767At((V.engX - V.rootX) / span767, thick).y0 + b });
  }
  const ky = V.rx / V.ry;   // the egg: squash y to a circle of radius rx

  // nacelle profile: radius at distance a aft of the inlet face
  const nacR = (a) => {
    if (a < 0.35) return V.engR - 0.13 * (1 - a / 0.35) ** 2;
    if (a < 2.4) return V.engR + 0.025 * sin(((a - 0.35) / 2.05) * PI);
    if (a < 4.3) { const u = (a - 2.4) / 1.9; return V.engR - 0.28 * u * u; }
    if (a < 4.5) return 1.15 - (a - 4.3) / 0.2 * 0.2;           // the step down to the core cowl
    if (a < 6.3) return 0.95 - (a - 4.5) / 1.8 * 0.22;
    return max(0.05, 0.5 - (a - 6.3) / 0.8 * 0.45);               // the plug
  };
  function nacelle(X, Y, Z, e) {
    const dx = X - e.x, dy = Y - e.y, a = e.z - Z;          // a: metres aft of the inlet face
    const rr = sqrt(dx * dx + dy * dy);
    const ac = a < -0.2 ? -0.2 : a > V.engLen ? V.engLen : a;
    let d = (rr - nacR(ac)) * 0.85;
    d = max(d, -a - 0.0, a - V.engLen);
    // the hollow inlet: a bore down to the fan face
    if (a < V.fanDepth + 0.3) {
      const cyl = max(rr - V.inletR, a - V.fanDepth, -a - 1);
      d = max(d, -cyl);
      // the spinner: a smooth dome (half an ellipsoid) whose tip sits just behind the lip; no cusp, so its normals never break
      // into a dark notch at the tip
      const sl = V.fanDepth - 0.28;
      if (a > 0.18) d = min(d, sdEllipsoid(dx, dy, a - V.fanDepth, 0.42, 0.42, sl));
    }
    return d;
  }
  function wingDist(X, Y, Z) {
    const s = X >= 0 ? 1 : -1, ax = abs(X);
    if (ax < 0.9) return 1e9;
    const u = clamp01((ax - V.rootX) / span767);
    const w = wing767At(u, thick);
    const bend = (s > 0 ? bendR : bendL) * bendShape(u);
    const yy = Y - w.y0 - bend;
    const f = (w.le - Z) / w.c, fc = clamp01(f);
    const hy = w.th * airfoilHalf(fc), yc = hy * 0.22;
    let ds;
    if (f >= 0 && f <= 1) ds = abs(yy - yc) - hy * 0.95;
    else { const dz = (f < 0 ? -f : f - 1) * w.c; ds = sqrt(dz * dz + (yy - yc) * (yy - yc)) - (f < 0 ? hy * 0.3 + 0.04 : 0.04); }
    return max(ds, ax - V.tipX) * 0.8;
  }

  const map = (x, y, z) => {
    toLocal(x, y, z, q);
    const X = q[0], Y = q[1], Z = q[2];
    let d = 1e9, pid = P7.BODY;
    if (parts.body) {
      // nose droop: the nose section's centre line drops toward the tip
      const sN = clamp01((Z - V.zBodyF) / (V.zNose - V.zBodyF));
      const Yd = (Y + V.droop * sN * sN) * ky;
      // one lofted body from the nose section back to the APU exhaust: the cabin barrel, then the tail cone whose underside
      // sweeps up early and whose crown drops late (smooth C1 tapers, so no crease or end-cap terminator where the cone starts)
      const sc = sec767(Z);
      let db = Z > V.zBodyF ? sqrt(X * X + (Y * ky) ** 2 + (Z - V.zBodyF) ** 2) - V.rx : (sqrt(X * X + ((Y - sc.yc) * sc.rx / sc.h) ** 2) - sc.rx) * 0.86;
      if (Z < V.zCone) db = sqrt(max(db, 0) ** 2 + (V.zCone - Z) ** 2) + min(db, 0);
      db = smin(db, sdEllipsoid(X, Yd, Z - V.zBodyF, V.rx, V.rx * (1 - 0.08 * sN), (V.zNose - V.zBodyF)), 0.5);
      d = db * 0.94;
      // the long wing-to-body fairing over the gear wells
      const df = sdEllipsoid(X, Y + 1.95, Z - 1.6, 2.55, 1.15, 9.2) * 0.9;
      if (df < d) pid = P7.BELLY;
      d = smin(d, df, 0.7);
    }
    if (parts.wings) {
      const dw = wingDist(X, Y, Z);
      if (dw < d) pid = P7.WING;
      d = smin(d, dw, 0.4);
      for (const e of eng) {
        const dn = nacelle(X, Y, Z, e);
        // the short, deep pylon from the nacelle crown up into the wing
        const pz0 = e.z - 1.1, pz1 = e.z - 6.0;
        const dp = sdBox(X - e.x, Y - (e.y + V.engR * 0.6 + e.wy) * 0.5, Z - (pz0 + pz1) * 0.5, 0.2, abs(e.wy - e.y - V.engR * 0.6) * 0.5 + 0.1, (pz0 - pz1) * 0.5);
        if (dn < d) {
          const a = e.z - Z, rr = Math.hypot(X - e.x, Y - e.y);
          pid = a < V.fanDepth + 0.02 && rr < V.inletR + 0.01 ? (a > V.fanDepth - 0.06 && rr > 0.42 ? P7.FAN : P7.INLET) : a > 4.35 ? P7.CORE : P7.NAC;
          if (a < 0.4 && rr > V.inletR) pid = P7.INLET;
        }
        if (dp < d && dp < dn) pid = P7.WING;
        d = min(d, smin(dn, dp, 0.25));
      }
    }
    if (parts.tail) {
      // the fin: swept slab over a curved dorsal fillet
      const hf = clamp01((Y - V.finRootY) / (V.finTop - V.finRootY));
      const fle = V.finLeRoot + (V.finLeTop - V.finLeRoot) * hf;
      const fc = V.finRootChord + (V.finTipChord - V.finRootChord) * hf;
      const ff = (fle - Z) / fc;
      const fth = 0.62 * (1 - 0.45 * hf);
      let dfin = max(abs(X) - fth * airfoilHalf(clamp01(ff)) * 1.6 - 0.02, max(Y - V.finTop, 0.6 - Y));
      dfin = max(dfin, max(-ff, ff - 1) * fc);
      // dorsal fillet: a low curved ramp from z = dorsalZ up into the fin's leading edge
      const fz = (V.dorsalZ - Z) / (V.dorsalZ - V.finLeRoot + 1.9);
      if (fz > 0 && Z > V.finLeRoot - 3.0 && Y > 1.5) {
        const k = min(fz, 1), top = 2.62 + 1.9 * k * k;
        const dd = max(abs(X) - 0.4 * (1 - 0.35 * k), Y - top, V.finLeRoot - 3.0 - Z);
        dfin = smin(dfin, max(dd, 1.8 - Y), 0.3);
      }
      if (dfin < d) pid = P7.FIN;
      d = smin(d, dfin * 0.8, 0.3);
      // tailplane on the tail cone
      const ax = abs(X);
      if (ax < V.tpSpan + 0.5) {
        const u = clamp01((ax - 1.0) / (V.tpSpan - 1.0));
        const le = V.tpLeRoot + (V.tpLeTip - V.tpLeRoot) * u, c = V.tpRootChord + (V.tpTipChord - V.tpRootChord) * u;
        const yy = Y - V.tpY - u * 0.55, f = (le - Z) / c, th = c * 0.11;
        let dt = max(abs(yy) - th * airfoilHalf(clamp01(f)), max(-f, f - 1) * c);
        dt = max(dt, ax - V.tpSpan);
        if (dt < d) pid = P7.TP;
        d = smin(d, dt * 0.85, 0.25);
      }
    }
    if (gearOn) {
      // nose gear: strut from the pivot to the axle, two wheels, swinging back by noseCollapse
      const w = ng.wheel, pv = ng.pivot;
      let dg = sdCapsule(X, Y, Z, 0, pv[1], pv[2], 0, w[1], w[2], 0.13);
      let dt = 1e9;
      for (const wx of [-0.27, 0.27]) dt = min(dt, sdWheel(Y - w[1], X - wx, Z - w[2], V.noseWheelR - 0.03, 0.17));
      // the main bogies: a leg from the wing root down to a tilted beam with four wheels
      for (const s of [-1, 1]) {
        const bx = s * V.mainX, by = V.groundY + V.mainWheelR, bz = V.mainZ;
        dg = min(dg, sdCapsule(X, Y, Z, bx, -1.2, bz + 0.3, bx, by + 0.05, bz, 0.2));
        dg = min(dg, sdCapsule(X, Y, Z, bx, -1.6, bz + 1.6, bx, by + 0.9, bz + 0.15, 0.08));   // side brace
        const ca = cos(tilt), sa = sin(tilt), h = V.axle / 2;
        const fy = by - sa * h, fz = bz + ca * h, ry = by + sa * h, rz = bz - ca * h;          // + tilt = front wheels lower
        dg = min(dg, sdCapsule(X, Y, Z, bx, fy, fz, bx, ry, rz, 0.12));
        for (const [wy, wz] of [[fy, fz], [ry, rz]]) for (const wx of [-0.42, 0.42]) dt = min(dt, sdWheel(Y - wy, X - bx - wx, Z - wz, V.mainWheelR - 0.03, 0.19));
      }
      if (dg < d) pid = P7.GEAR;
      if (dt < d && dt < dg) pid = P7.TYRE;
      d = min(d, dg, dt);
    }
    if (rat > 0) {
      // the ram air turbine: a strut swinging down from the right belly, aft of the wing root, a two-blade propeller
      const top = [-1.45, -2.25, -3.0], L = 1.35 * rat;
      const hub = [-1.45, top[1] - L, top[2] - 0.4 * rat];
      let dr = sdCapsule(X, Y, Z, top[0], top[1], top[2], hub[0], hub[1], hub[2], 0.07);
      dr = min(dr, sdCapsule(X, Y, Z, hub[0], hub[1], hub[2] - 0.2, hub[0], hub[1], hub[2] + 0.25, 0.1));
      const pd = max(sdCylinder(X - hub[0], Z - hub[2] - 0.2, Y - hub[1], 0.5 * rat, 0.015), -1);
      dr = min(dr, pd);
      if (dr < d) pid = P7.RAT;
      d = min(d, dr);
    }
    setPart(pid);
    return d;
  };

  const accent = opts.accent;
  const x = opts.xray;
  const material = (h) => {
    toLocal(h.lx, h.ly, h.lz, q);
    const X = q[0], Y = q[1], Z = q[2], ax = abs(X);
    const p = h.part;
    const white = opts.white || [0.93, 0.91, 0.87];
    let c = white;
    h.spec = 0.45; h.shin = 34; h.rim = 1.2;
    if (p === P7.BODY || p === P7.BELLY || p === P7.FIN) {
      const sc = sec767(Z), yr = (Y - sc.yc) * (V.ry / sc.h);    // height on the barrel's scale (follows the tail cone's loft)
      // the belly grey meets the white along a soft dithered line (no hard tone break anywhere along the body)
      const bl = yr + 1.15 + (hash01(X * 7.1, Z * 5.3) - 0.5) * 0.12;
      c = bl < 0 && p !== P7.FIN ? [0.8, 0.81, 0.83] : white;
      // the nose's tight curvature made the broad hotspot a headlamp-sized disc: a smaller, tighter highlight there
      if (Z > V.zBodyF - 0.5) { h.spec = 0.32; h.shin = 110; }
      if (p === P7.BELLY) c = [0.8, 0.81, 0.83];
      if (p === P7.FIN) { if (abs((Z - (V.finLeRoot + (V.finLeTop - V.finLeRoot) * clamp01((Y - V.finRootY) / (V.finTop - V.finRootY))) + (V.finRootChord + (V.finTipChord - V.finRootChord) * clamp01((Y - V.finRootY) / (V.finTop - V.finRootY))) * 0.68)) < 0.05 && Y > 3) c = [0.8, 0.8, 0.8]; }
      // cabin windows: one row, about 0.51 m apart, gaps at the doors and the overwing exit
      const side = ax > 1.2 * (sc.h / V.ry) && Z < 16.9 && Z > -11.5;
      if (side && abs(Y - V.windowY) < 0.19) {
        const k = ((Z / V.windowPitch) % 1 + 1) % 1;
        const atDoor = abs(Z - V.exit) < 0.45;
        if (!atDoor && abs(k - 0.5) < 0.22) {
          const lit = opts.cabin;
          c = lit > 0 ? mixCol([0.14, 0.15, 0.2], [1.0, 0.82, 0.5], lit) : [0.14, 0.16, 0.22];
          if (lit > 0) { h.er = 0.35 * lit; h.eg = 0.24 * lit; h.eb = 0.1 * lit; }
          h.spec = 0.9; h.shin = 60;
        }
      }
      // pinstripe under the windows
      // the pinstripe runs on past the aft door and fades out along the tail cone, riding the loft
      if (opts.stripe && p !== P7.FIN && ax > 0.6 && Z < 16.9 && Z > -17.5 && abs(yr - (V.windowY - 0.36)) < (opts.stripeW ?? 0.055) * (Z < -12 ? 1 - (-12 - Z) / 6 : 1) && (Z > -12 || hash01(X * 3.3, Z * 9.1) < 1 - (-12 - Z) / 5.5)) c = accent;
      // doors and the overwing exit: thin outlines
      if (ax > 1.2) {
        for (const dz of V.doors) if (Y > -0.95 && Y < 1.0 && abs(abs(Z - dz) - 0.54) < 0.05) c = [0.68, 0.68, 0.7];
        for (const dz of V.doors) if (abs(Z - dz) < 0.59 && (abs(Y - 1.0) < 0.05 || abs(Y + 0.95) < 0.05)) c = [0.68, 0.68, 0.7];
        if (abs(Z - V.exit) < 0.32 && Y > -0.35 && Y < 0.98 && (abs(abs(Z - V.exit) - 0.28) < 0.045 || abs(Y - 0.95) < 0.045 || abs(Y + 0.32) < 0.045)) c = [0.68, 0.68, 0.7];
      }
      // the windscreen: six flat framed panes in one thin band (each side: the big front pane, the sliding side window, the
      // small rear window), as on the 757/767: the sill line runs level along the side and dips into a shallow V at the
      // centre post, the top edge arches gently; dark glass with one sky glint (never a reflective mask, never a face)
      if (Z > 20.3 && Z < 23.6 && Y > 0.2) {
        const g = pane767(X, Y, Z);
        if (g.frame) { c = [0.36, 0.35, 0.34]; h.spec = 0.3; h.shin = 30; }
        else if (g.pane) {
          const nx = h.nx, ny = h.ny, nz = h.nz, d = h.vx * nx + h.vy * ny + h.vz * nz;
          const ry = 2 * d * ny - h.vy;
          const sky = ry > 0 ? mixCol([0.62, 0.5, 0.34], [0.22, 0.26, 0.33], clamp01(ry * 2.2)) : [0.06, 0.05, 0.045];
          c = mixCol([0.035, 0.04, 0.05], sky, 0.28 + 0.2 * clamp01(1 - d));
          if (g.streak) c = mixCol(c, [1, 0.9, 0.7], 0.6);
          h.unlit = 1; h.outlineMul = 0;
        }
      }
      // the radome and the nose facing the low sun: a touch greyer, so a sun-facing nose stays painted metal, never a lamp
      if (Z > V.zBodyF + 1) { const k = clamp01((Z - V.zBodyF - 1) / 4) * 0.3; c = [c[0] * (1 - k), c[1] * (1 - k), c[2] * (1 - k)]; h.spec *= 1 - k * 3; }
      // the APU exhaust
      if (p !== P7.FIN && Z < V.zCone + 0.45 && abs(Y - 1.05) < 0.5) c = [0.3, 0.29, 0.3];
    } else if (p === P7.WING || p === P7.TP) {
      c = opts.wingTone || [0.9, 0.9, 0.9];
      if (abs(((ax * 0.42) % 1) - 0.5) > 0.48) c = [0.78, 0.79, 0.81];
      if (abs(((Z * 0.55) % 1 + 1) % 1 - 0.5) > 0.485) c = [0.8, 0.81, 0.83];
      if (p === P7.WING && ax > V.rootX + 0.3) {
        const u = clamp01((ax - V.rootX) / span767), w = wing767At(u, thick), f = (w.le - Z) / w.c;
        const up = Y > w.y0 + (X > 0 ? bendR : bendL) * bendShape(u);
        if (f < 0.06) c = [0.72, 0.73, 0.76];                       // the slat line / leading edge
        if (up && f > 0.66 && f < 0.78 && u > 0.05 && u < 0.72 && abs(((u * 9) % 1) - 0.5) < 0.46) c = [0.76, 0.77, 0.79];   // spoiler panels
        if (f > 0.8 && abs(f - 0.8) < 0.012) c = [0.66, 0.67, 0.7];  // flap hinge line
        if (ax > V.tipX - 0.35 && f < 0.3) { c = X > 0 ? [0.9, 0.12, 0.1] : [0.15, 0.85, 0.3]; h.er = c[0] * 0.3; h.eg = c[1] * 0.3; h.eb = c[2] * 0.3; }  // nav lights
        // the x-ray: a cut window over the tank
        if (x && up && (x.side == null || x.side === (X < 0 ? -1 : 1)) && u > x.u0 && u < x.u1 && f > x.f0 && f < x.f1) {
          const pu = (u - x.u0) / (x.u1 - x.u0), pf = (f - x.f0) / (x.f1 - x.f0);
          const edge = min(pu, 1 - pu, pf, 1 - pf) * min(x.u1 - x.u0, 1) * 18;
          // the skin stays closed: the tank shows through it as a see-through technical drawing (never an open trough or a torn
          // hole, 2026-11-20 review): the skin's paint washed warm and light, the ribs and stringers ghosted as thin warm-ink lines,
          // the dry floor (the front-spar side, pf -> 1 when x.floor is 1, else the rear spar) a gold glint; fuel fills from that
          // floor in amber; a closed warm-ink outline round the window
          const fl = x.floor === 1 ? pf : 1 - pf;               // 0 at the floor .. 1 at the far wall
          const base = x.tone || [0.74, 0.58, 0.4];
          c = mixCol(base, [base[0] * 0.86, base[1] * 0.82, base[2] * 0.78], clamp01(fl));
          const rk = ((ax / 1.24) % 1);
          if (abs(rk - 0.5) > 0.47) c = mixCol(c, [0.36, 0.22, 0.11], 0.6);                    // ribs
          else if (abs(((pf * 6) % 1) - 0.5) > 0.48) c = mixCol(c, [0.36, 0.22, 0.11], 0.3);   // stringers
          if (fl < 0.07) c = abs(((ax * 3.1) % 1) - 0.5) < 0.2 ? [1.0, 0.88, 0.55] : [0.95, 0.7, 0.36];   // the dry floor's glint
          if (fl < (x.fill ?? 0)) { c = [0.98, 0.62, 0.18]; if (abs(rk - 0.5) > 0.45) c = [0.8, 0.45, 0.12]; }
          if (edge < 0.1) c = [0.3, 0.18, 0.09];                 // the closed outline
          h.spec = 0; h.rim = 0; h.outlineMul = 0; h.unlit = 1;
        }
      }
    } else if (p === P7.NAC) {
      c = [0.94, 0.93, 0.9];
      for (const e of eng) if (abs(X - e.x) < 2.2) { const a = e.z - Z; if (a > 1.0 && a < 1.25) c = accent; if (a > 3.9 && a < 4.35) c = [0.82, 0.82, 0.83]; }
    } else if (p === P7.INLET) {
      c = [0.78, 0.79, 0.81]; h.spec = 1.1; h.shin = 50;
      for (const e of eng) if (abs(X - e.x) < 2.2) {
        const a = e.z - Z, rr = Math.hypot(X - e.x, Y - e.y);
        if (a > 0.3) { c = [0.24, 0.24, 0.27]; h.spec = 0.4; }
        else if (opts.lipGlow) {
          // the polished lip catching the low sun: a hot gold rim (emissive, feeds bloom), brightest on the sun side
          const g = opts.lipGlow * (0.55 + 0.45 * clamp01((Y - e.y) / V.engR + 0.4));
          c = [1.0, 0.64, 0.28]; h.er = 0.42 * g; h.eg = 0.2 * g; h.eb = 0.03 * g; h.spec = 1.2;
        }
        if (a > 0.25 && rr < 0.44) { spinner767(h, X - e.x, Y - e.y, rr, fanA * (e.s > 0 ? 1 : -1)); c = [h.r, h.g, h.b]; }
      }
    } else if (p === P7.FAN) {
      // the fan face: many narrow blades turning slowly, the mid-span shroud ring, the spinner
      c = [0.05, 0.05, 0.06]; h.spec = 0; h.rim = 0.3;
      for (const e of eng) if (abs(X - e.x) < 2.2) {
        const dx = X - e.x, dy = Y - e.y, rr = sqrt(dx * dx + dy * dy);
        if (rr < 0.44) { spinner767(h, dx, dy, rr, fanA * (e.s > 0 ? 1 : -1)); c = [h.r, h.g, h.b]; continue; }
        const th = Math.atan2(dy, dx) - fanA * (e.s > 0 ? 1 : -1);
        const k = ((th / (2 * PI)) * V.fanBlades % 1 + 1) % 1;
        if (rr > 0.42) {
          // twisted blade: lit near its leading edge, dark at the gap
          if (k < 0.62) { const v = 0.22 + 0.42 * (1 - k / 0.62) * (0.6 + 0.4 * rr / V.inletR); c = [v, v * 0.98, v * 0.95]; h.spec = 0.8; h.shin = 30; }
          if (abs(rr - V.inletR * 0.6) < 0.035) c = [0.62, 0.6, 0.56];
        }
      }
    } else if (p === P7.CORE) {
      c = [0.62, 0.62, 0.64];
      for (const e of eng) if (abs(X - e.x) < 2.2) {
        const a = e.z - Z; if (a > 6.15) c = [0.42, 0.4, 0.38]; else if (a > 5.9) c = [0.12, 0.11, 0.12];
        // a running engine's hot nozzle and plug (exhaustGlow 0-1, emissive, feeds bloom): fades out as the engine dies
        const eg = opts.exhaustGlow || 0;
        if (eg > 0 && a > 5.9) { c = mixCol(c, [1.0, 0.5, 0.16], eg); h.er = 0.9 * eg; h.eg = 0.38 * eg; h.eb = 0.06 * eg; }
      }
    } else if (p === P7.GEAR) { c = [0.72, 0.73, 0.75]; h.spec = 0.9; h.shin = 40; }
    else if (p === P7.TYRE) { c = [0.08, 0.08, 0.09]; h.spec = 0.15; }
    else if (p === P7.RAT) {
      c = [0.6, 0.6, 0.62];
      const dz = Z + 3.0 + 0.4 * rat + 0.2;   // on the disc: blurred blades as two soft darker sectors
      if (abs(dz) < 0.06) { const th = Math.atan2(Y - (-2.25 - 1.35 * rat), X + 1.45) - ratA; const k = abs(sin(th)); c = mixCol([0.86, 0.86, 0.86], [0.3, 0.3, 0.32], k > 0.85 ? 1 : k * 0.4); }
    }
    h.r = c[0]; h.g = c[1]; h.b = c[2];
  };

  return sdfObject({ id: opts.id || "airliner767", map, material, origin: opts.pos || [0, 0, 0], scale: opts.scale ?? 1, bound: [0, 2, -1, 28 + max(bendR, bendL, 0) * 0.3], minPx: opts.minPx ?? 0.35 });
}
/** The spinner of a windmilling fan: a clean grey cone with one soft highlight (the blades show the turn). */
function spinner767(h, dx, dy, rr, a) {
  const k = rr / 0.44, th = Math.atan2(dy, dx) - a;
  let v = 0.5 + 0.28 * (1 - k) + 0.2 * clamp01(0.5 + 0.5 * Math.sin(Math.atan2(dy, dx) - 2.2)) * (1 - k);
  // three fairing seams that turn with the fan (so a slow windmill reads frame to frame), fading out at the tip
  const sk = ((th / (2 * PI)) * 3 % 1 + 1) % 1;
  if (k > 0.3 && (sk < 0.035 || sk > 0.965)) v *= 0.55;
  // shaded by hand and unlit: deep in the bore the lip's hard shadow broke the cone into dark blocks (a notch at the hub)
  v *= 0.72;
  h.r = v; h.g = v * 0.97; h.b = v * 0.92; h.spec = 0; h.rim = 0; h.outlineMul = 0; h.unlit = 1;
}
/** The 767 flight-deck glazing at a plane-space point on the nose: { pane: 1-3 (front, sliding side, small rear) | 0, frame,
 *  streak }. One band between a sill line and a top line (plane-space heights, sloping down with the drooped nose), split by
 *  stations: the rear window, the sliding side window, the corner post, the front pane to the centre post. The front pair's sill
 *  dips in a shallow V at the centre and its top edge arches a little; band height about 0.5 m, front panes about 1.1 m wide. */
function pane767(X, Y, Z) {
  const ax = abs(X), k = clamp01((Z - 20.9) / 2.2);
  let ys = 1.0 - 0.34 * k * k, yt = ys + 0.46 - 0.05 * k;
  const F0 = 22.12, S0 = 21.22, S1 = 22.04, R0 = 20.5, R1 = 21.12, fz = 0.045, fy = 0.045;
  if (Z > F0) {                                   // the front pair: V sill, arched top, the centre post
    ys -= 0.07 * clamp01(1 - ax / 1.15); yt += 0.04 * clamp01(1 - (ax / 1.2) ** 2);
    if (Y < ys - fy || Y > yt + fy) return { pane: 0, frame: 0 };
    if (ax < 0.05) return { pane: 0, frame: 1 };
    if (Y < ys || Y > yt || Z < F0 + fz) return { pane: 0, frame: 1 };
    // one sky glint: a soft diagonal streak across the captain's (+x) pane
    const st = X > 0 && abs((Y - ys) - (X - 0.25) * 0.9) < 0.07;
    return { pane: 1, frame: 0, streak: st };
  }
  if (Z > S0 - fz && Z < S1 + fz) {               // the sliding side window (its top edge steps down toward the rear)
    const yt2 = yt - 0.08 * clamp01((S1 - Z) / (S1 - S0));
    if (Y < ys - fy || Y > yt2 + fy) return { pane: 0, frame: 0 };
    if (Y < ys || Y > yt2 || Z < S0 || Z > S1) return { pane: 0, frame: 1 };
    return { pane: 2, frame: 0 };
  }
  if (Z > R0 - fz && Z < R1 + fz) {               // the small rear window: shorter, its top raked down aft
    const yt3 = yt - 0.14 - 0.22 * clamp01((R1 - Z) / (R1 - R0));
    if (Y < ys - fy || Y > yt3 + fy) return { pane: 0, frame: 0 };
    if (Y < ys || Y > yt3 || Z < R0 || Z > R1) return { pane: 0, frame: 1 };
    return { pane: 3, frame: 0 };
  }
  if (Z >= S1 + fz && Z <= F0 + fz && Y > ys - fy && Y < yt + fy) return { pane: 0, frame: 1 };   // the corner post
  return { pane: 0, frame: 0 };
}
/** A wheel (axle along the first argument's axis): pass (y, x, z) offsets so the axle runs along x. */
function sdWheel(ay, ax, az, r, hw) {
  const q = sqrt(ay * ay + az * az) - r, w = abs(ax) - hw;
  return min(max(q, w), 0) + sqrt(max(q, 0) ** 2 + max(w, 0) ** 2) - 0.03;
}

export const meta = [
  { name: "sdfAirliner.airliner", tags: ["3d", "sdf", "vehicle", "aircraft", "plane", "airliner", "wing", "bend"],
    params: { bend: "m of tip rise (bendL/bendR per side)", thick: "wing depth factor (1 = slim)", engines: "bool", skin: "paint|carbon", accent: "[r,g,b]", gear: "bool", yaw: "rad", pitch: "rad", roll: "rad", parts: "{body,wings,tail}" },
    note: "generic twin-engine wide-body (about 787 size, metres); wings bend as a beam fixed at the body (bendShape), engines ride the bend; wingPoint() gives surface points for rigs, arrows and cameras; type: '767-200' switches to the Boeing 767-200 below" },
  { name: "sdfAirliner.airliner767", tags: ["3d", "sdf", "vehicle", "aircraft", "airliner", "767", "1980s", "gear", "fan", "ram air turbine"],
    params: { type: "'767-200' (via airliner)", t: "s (windmilling fans, RAT)", fanRate: "rev/s (default 0.55)", fan: "rad (overrides t)", gear: "bool", noseCollapse: "0 locked - 1 folded into the well", bogieTilt: "rad (+ front wheels lower; 0 on the ground)", rat: "0-1 deploy", cabin: "0-1 lit windows", accent: "[r,g,b] (default deep brick)", stripe: "bool", xray: "{u0,u1,f0,f1,fill,side,floor,tone}", exhaustGlow: "0-1 (hot nozzle, a running engine)", lipGlow: "0-1 (inlet lip catching the sun)", bend: "m (small: 0.5-1 in flight)", yaw: "rad", pitch: "rad", roll: "rad" },
    note: "Boeing 767-200 to D6-58328 proportions: egg fuselage, forward low wing with the trailing-edge kink and square tips, JT9D nacelles with hollow inlets and a turning fan (shroud ring, spinner), drooped six-pane nose, dorsal fillet, two-wheel nose gear that folds, four-wheel bogies, RAT; helpers B767, points767, planeToWorld, groundPose767, wingPoint767. +x is the physical LEFT wing on screen (kit/sdf.js handedness)" },
];
