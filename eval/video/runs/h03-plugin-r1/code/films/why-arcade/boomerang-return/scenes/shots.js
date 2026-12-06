// The shots of "why does a boomerang come back?", one function per beat, each a pure function of film time t.
import { S, E, meterValue } from "./plan.js";
import {
  TAU, clamp, lerp, lerp3, seg, ease, add, sub, scl, norm, mad, cross, dot, apply, rotAxisM, mul3, boomFrame, COL,
  boomerang, wingSlice, arrow, arcArrow, trail, loopAt, recordAt, pathPts, throwerPose, thrower, throwerHand,
  drawWorld, look, THROW_LINES, pitchLines,
} from "./world.js";
import { sdfObject, sdTorus, sdCapsule, sdBox, clamp01 } from "../../../../toolkits/pixel-space/kit/sdf.js";

const { sin, cos, asin, acos, abs, hypot, max, min, PI } = Math;
const SPIN = TAU * 1.7;        // shown spin (real throws spin faster; slowed so the eye can follow)
const SPIN_SLOW = TAU * 0.4;   // the slow-motion lab
const R = 12;                  // the small loop's radius (24 m across)

// ---------- the small loop driven by the live meter ----------
/** θ on the small loop from the meter's "metres out" (out until turnAt, then back). */
function thetaFromMeter(t, turnAt) {
  const d = clamp(meterValue(t), 0, 2 * R);
  const half = 2 * asin(d / (2 * R));
  return t < turnAt ? half : TAU - half;
}
/** The thrower over a throw-and-catch: wind, release, follow-through, catch, then a small cheer. */
function throwerAt(t, throwAt, catchAt, { pos = [0, 0, -0.5], yaw = 0, scale = 1, headYaw = 0 } = {}) {
  let p;
  const blink = (t % 3.3) > 3.18 ? 1 : 0;
  if (t < throwAt - 0.6) p = throwerPose({ pos, yaw, phase: "ready", mood: "focus", headYaw, blink });
  else if (t < throwAt - 0.12) p = throwerPose({ pos, yaw, phase: "wind", u: ease.io(seg(t, throwAt - 0.6, throwAt - 0.12)), mood: "focus", headYaw });
  else if (t < throwAt + 0.3) p = throwerPose({ pos, yaw, phase: "release", u: ease.out(seg(t, throwAt - 0.12, throwAt + 0.3)), mood: "focus", headYaw });
  else if (catchAt == null || t < catchAt - 0.55) p = throwerPose({ pos, yaw, phase: "ready", mood: "neutral", headPitch: 0.35, headYaw, blink });
  else if (t < catchAt + 0.15) p = throwerPose({ pos, yaw, phase: "catch", u: ease.out(seg(t, catchAt - 0.55, catchAt)), mood: "wide", mouth: "o", headPitch: 0.25, headYaw });
  else p = throwerPose({ pos, yaw, phase: "cheer", u: ease.outBack(seg(t, catchAt + 0.15, catchAt + 0.5)), mood: "happy", mouth: "grin", headPitch: 0.2, headYaw });
  if (scale !== 1) p.scale = scale;
  return p;
}
/** Where the boomerang is on a loop throw: in the hand before the throw, on the loop, in the hand after the catch. */
function boomOnLoop(t, theta, pose, throwAt, catchAt, { size = 1, kind = "v", look: lk = "wood", topTint = 0, pathOpts } = {}) {
  const hand = throwerHand(pose, "handR");
  if (t < throwAt || theta <= 0.0001) {
    const M = boomFrame([1, 0.3, 0.1], [0, 1, 0.4], 0.4);
    return { obj: boomerang({ pos: add(hand, [0, 0.06, 0.05]), M, size: min(size, 1.6), kind, look: lk, id: "boom-" + kind }), p: hand };
  }
  if (catchAt != null && t >= catchAt) {
    const M = boomFrame([0.2, 1, 0.1], [0, 0, 1], 0.3);
    return { obj: boomerang({ pos: add(hand, [0, 0.07, 0.03]), M, size: min(size, 1.6), kind, look: lk, id: "boom-" + kind }), p: hand };
  }
  const L = loopAt(theta, pathOpts);
  let p = L.p;
  if (catchAt != null) p = lerp3(p, hand, ease.in(seg(t, catchAt - 0.35, catchAt)));
  if (t < throwAt + 0.2) p = lerp3(hand, p, ease.out(seg(t, throwAt, throwAt + 0.2)));
  const M = boomFrame(L.n, L.f, SPIN * t);
  return { obj: boomerang({ pos: p, M, size, kind, look: lk, topTint, id: "boom-" + kind }), p };
}

// ---------- b1 / b17 / close: the chase cam over the loop ----------
function chase(g, t, theta, { topTint = 0, spinT = t } = {}) {
  const L = loopAt(theta);
  const M = boomFrame(L.n, L.f, SPIN * spinT);
  const up = [0, 1, 0];
  const camPos = add(add(L.p, scl(L.n, 1.25)), add(scl(L.f, -0.85), [0, -0.22, 0]));
  const target = add(add(L.p, scl(L.f, 0.22)), [0, -0.16, 0]);
  const pose = throwerPose({ pos: [0, 0, -0.5], phase: "ready", mood: "neutral", headPitch: 0.3 });
  const tr = trail(pathPts(loopAt, max(0, theta - 1.6), theta - 0.06, 0.05), 0.022);
  drawWorld(g, { camera: look(camPos, target, 46, 0.12 * sin(theta)), objects: [boomerang({ pos: L.p, M, size: 1, topTint, id: "hero" }), thrower(pose)], spheres: [tr], t });
}
/** Frame one (and the close's picture): the chase at film time t. */
export const theta1 = (t) => (t <= 3.4 ? thetaFromMeter(t, 99) : thetaFromMeter(3.4, 99) + (t - 3.4) * 0.22);
export function frameOne(g, t) { chase(g, t, theta1(t)); }

export function shotB17(g, t) {
  const τ = t - S("b17");
  const theta = lerp(3.55, 5.75, τ / 4.0);
  chase(g, t, theta, { topTint: 0.5 + 0.5 * sin(τ * 5) });
}

// ---------- overhead of the small loop ----------
const overCam = (τ, D) => look([lerp(12.5, 11.5, τ / D), lerp(64, 66, τ / D), lerp(-25, -26, τ / D)], [12, 0, -4.5], 46, lerp(-0.03, 0.03, τ / D));
function overhead(g, t, { theta, throwAt, catchAt, extras = [], spheres = [], kind = "v", lk = "wood", camT = 0, camD = 3, tr0 = 0 }) {
  const pose = throwerAt(t, throwAt, catchAt, { scale: 2.2 });
  const b = boomOnLoop(t, theta, pose, throwAt, catchAt, { size: 9, kind, look: lk });
  const tr = theta > 0.05 && (catchAt == null || t < catchAt + 0.4) ? [trail(pathPts(loopAt, tr0, min(theta, TAU), 0.07), 0.2)] : [];
  drawWorld(g, { camera: overCam(camT, camD), objects: [b.obj, thrower(pose), ...extras], spheres: [...tr, ...spheres], t });
}

export function shotB2(g, t) {
  const τ = t - S("b2");
  const theta = thetaFromMeter(t, S("b2") - 1);
  // the loop so far, then home into the hand
  overhead(g, t, { theta, throwAt: -10, catchAt: S("b2") + 2.6, camT: τ, camD: 3 });
}

// ---------- b3: is it the bend? ----------
export function shotB3(g, t) {
  const τ = t - S("b3");
  const P = [0, 1.9, 4];
  const n = norm([0.0, 1, 0.55]);
  const M = mul3(boomFrame(n, [0, 0, 1], 0), rotAxisM([0, 1, 0], 0));
  const M2 = mul3(rotAxisM(n, 0.25 * τ), M);
  const glow = 0.5 + 0.5 * sin(τ * 7);
  const az = lerp(-0.5, 0.5, ease.io(τ / 2.5));
  const cam = [P[0] + sin(az) * 1.25, P[1] + 0.7, P[2] + cos(az) * 1.25];
  const ring = ringObj({ c: add(P, apply(M2, [0, 0.015, 0.079])), axis: n, R: 0.085 + 0.01 * sin(τ * 7), r: 0.006, col: COL.lift });
  drawWorld(g, { camera: look(cam, add(P, [0, -0.07, 0]), 40), objects: [boomerang({ pos: P, M: M2, size: 1, glow, id: "bend" })], t });
  void ring;
}
/** A thin ring (torus) of radius R about `axis` at c. */
function ringObj({ c, axis, R: rr, r = 0.006, col = [1, 1, 1], id = "ring" }) {
  const n = norm(axis);
  const e1 = norm(cross(abs(n[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0], n)), e2 = cross(n, e1);
  const map = (x, y, z) => {
    const X = x - c[0], Y = y - c[1], Z = z - c[2];
    return sdTorus(dot([X, Y, Z], e1), dot([X, Y, Z], n), dot([X, Y, Z], e2), rr, r);
  };
  const material = (h) => { h.r = col[0]; h.g = col[1]; h.b = col[2]; h.unlit = 0.7; h.outlineMul = 0.4; };
  return sdfObject({ map, bound: [c[0], c[1], c[2], rr + r + 0.02], material, id, castShadow: false, ao: false, outline: false });
}

// ---------- b4: the cross comes back too ----------
export function shotB4(g, t) {
  const τ = t - S("b4");
  const throwAt = S("b4") + 0.3, catchAt = S("b4") + 3.3;
  const theta = thetaFromMeter(t, S("b4") + 1.85);
  overhead(g, t, { theta, throwAt, catchAt, kind: "cross", lk: "teal", camT: τ, camD: 3.5 });
}

// ---------- b5: each arm is a wing ----------
export function shotB5(g, t) {
  const τ = t - S("b5");
  const gap = lerp(0.0, 0.55, ease.inOut(seg(τ, 0.2, 1.2)));
  const size = 0.32;
  const P = [0, 1.5, 6];
  const Ml = rotAxisM([0, 1, 0], 0.0);
  const slide = ease.inOut(seg(τ, 0.25, 1.15));
  const left = wingSlice({ pos: P, size, cx: -0.7, span: 1.4, face: 1, M: Ml, id: "sliceL" });
  const right = wingSlice({ pos: add(P, [0.03 * slide, 0.05 * slide, 1.6 * slide]), size, cx: 0.7, span: 1.4, face: -1, M: Ml, id: "sliceR" });
  // air: dots streaming past the cut face, bending over the curved top, straight under the flat bottom
  const pts = [];
  const xs = 0.035 * size + P[0];
  const show = seg(τ, 1.0, 1.4);
  if (show > 0) {
    for (let line = 0; line < 2; line++) {
      for (let k = 0; k < 16; k++) {
        const z = (((k / 16 + τ * 0.45) % 1) * 1.8 - 0.9);
        let y;
        if (line === 0) { const zc = z + 0.15, a = zc < 0 ? 0.35 : 0.65; const top = abs(zc) < a ? 0.2 * Math.sqrt(1 - (zc / a) ** 2) : 0; y = top + 0.07; }
        else y = -0.09;
        if (abs(z) > 0.9 * show + 0.001) continue;
        pts.push([xs, P[1] + y * size, P[2] + z * size]);
      }
    }
  }
  const sph = pts.length ? [trail(pts, 0.008, COL.trail)] : [];
  const u = ease.io(seg(τ, 0, 1.3));
  const az = lerp(0.95, 1.32, u);
  const r = lerp(1.05, 0.88, u);
  const cam = add(P, [r * sin(az), lerp(0.2, 0.07, u), r * cos(az)]);
  drawWorld(g, { camera: look(cam, add(P, [-0.03, 0.0, 0.0]), 38), objects: [left, right], spheres: sph, t, fog: 0.002 });
  void gap;
}

// ---------- b6: thrown upright, spinning ----------
export function shotB6(g, t) {
  const τ = t - S("b6");
  const throwAt = S("b6") + 1.0;
  const pose = throwerAt(t, throwAt, null, { headYaw: 0 });
  const theta = t < throwAt ? 0 : 0.34 * seg(t, throwAt, throwAt + 2.0);
  const b = boomOnLoop(t, theta, pose, throwAt, null, { size: 1.3 });
  const u = ease.io(seg(τ, 0.9, 2.1));
  const target = lerp3([0, 1.35, -0.3], add(b.p, [0, -0.2, -0.6]), u);
  const cam = lerp3([-5.2, 1.5, 0.2], [-5.4, 1.7, 1.2], u);
  const tr = theta > 0.03 ? [trail(pathPts(loopAt, 0.02, theta - 0.02, 0.025), 0.03)] : [];
  drawWorld(g, { camera: look(cam, target, 42), objects: [b.obj, thrower(pose)], spheres: tr, t });
}

// ---------- b7-b10: the slow-motion lab above the field ----------
const LAB_V = 2.6;
const LAB_Y = 3.2;
const labT = (t) => t - S("b7");
/** Heading ψ (rad, turning towards +x) in b10. */
const labPsi = (t) => 0.95 * ease.inOut(seg(t, S("b10") + 0.3, E("b10")));
/** Position of the lab boomerang (integrated so the turn bends the path). */
function labPos(t) {
  const t0 = S("b10");
  if (t <= t0) return [0, LAB_Y, LAB_V * labT(t)];
  let p = [0, LAB_Y, LAB_V * labT(t0)];
  const N = 40, dt = (t - t0) / N;
  for (let i = 0; i < N; i++) { const s = t0 + (i + 0.5) * dt, ps = labPsi(s); p = [p[0] + sin(ps) * LAB_V * dt, LAB_Y, p[2] + cos(ps) * LAB_V * dt]; }
  return p;
}
function labFrame(t, roll = 0) {
  const ps = labPsi(t);
  let n = [cos(ps), 0, -sin(ps)], f = [sin(ps), 0, cos(ps)];
  if (roll) n = apply(rotAxisM(f, -roll), n);
  return { n, f, M: boomFrame(n, f, SPIN_SLOW * labT(t)) };
}
const A = 0.235;   // arm reach: the spin circle's radius
function labScene(g, t, { cam, target, speed = 0, lift = 0, ghost = null, arc = 0, trailOn = false, fov = 40 }) {
  const P = labPos(t);
  const { n, f, M } = labFrame(t);
  const objs = [boomerang({ pos: P, M, size: 1, id: "lab" })];
  const up = [0, 1, 0];
  const topP = add(P, scl(up, A)), botP = add(P, scl(up, -A));
  objs.push(ringObj({ c: P, axis: n, R: A, r: 0.004, col: [1, 1, 1], id: "spinring" }));
  if (speed > 0) {
    objs.push(arrow({ a: add(topP, scl(n, 0.03)), b: add(add(topP, scl(n, 0.03)), scl(f, 0.8)), r: 0.018, col: COL.speed, grow: speed, id: "spdTop" }));
    objs.push(arrow({ a: add(botP, scl(n, 0.03)), b: add(add(botP, scl(n, 0.03)), scl(f, 0.24)), r: 0.018, col: COL.speed, grow: speed, id: "spdBot" }));
  }
  if (lift > 0) {
    objs.push(arrow({ a: topP, b: add(topP, scl(n, 0.62)), r: 0.02, col: COL.lift, grow: lift, id: "liftTop" }));
    objs.push(arrow({ a: botP, b: add(botP, scl(n, 0.16)), r: 0.02, col: COL.lift, grow: lift, id: "liftBot" }));
  }
  if (ghost) {
    const gM = boomFrame(apply(rotAxisM(f, -ghost.roll), n), f, SPIN_SLOW * labT(t));
    objs.push(boomerang({ pos: add(P, ghost.off), M: gM, size: 1, look: "ghost", id: "ghost" }));
  }
  if (arc > 0) objs.push(arcArrow({ c: add(P, [0, 0.42, 0]), ax: [0, 1, 0], R: 0.32, a0: -0.9, a1: lerp(-0.9, 1.1, arc), r: 0.014, col: COL.speed, id: "yaw" }));
  const sph = [];
  if (trailOn) {
    const pts = [];
    for (let s = S("b10") - 0.6; s < t - 0.05; s += 0.05) pts.push(labPos(s));
    if (pts.length) sph.push(trail(pts, 0.018));
  }
  // air streaks drifting past (the field slides by under the lab)
  drawWorld(g, { camera: look(cam(P), target(P), fov), objects: objs, spheres: sph, t, fog: 0.0007 });
}
export function shotB7(g, t) {
  const τ = t - S("b7");
  labScene(g, t, {
    cam: (P) => add(P, [-2.5, 0.3, lerp(-0.1, 0.3, τ / 3.5)]),
    target: (P) => add(P, [0, 0.02, 0.33]),
    speed: ease.out(seg(τ, 0.35, 1.0)),
  });
}
export function shotB8(g, t) {
  const τ = t - S("b8");
  const u = ease.inOut(seg(τ, 0, 0.9));
  // orbit from the side to straight ahead: the disc turns edge-on, lift arrows push sideways
  const az = lerp(-PI / 2, -0.12, u);
  const r = lerp(2.15, 2.5, u);
  labScene(g, t, {
    cam: (P) => add(P, [r * sin(az), lerp(0.32, 0.25, u), r * cos(az)]),
    target: (P) => add(P, [0.25 * u, 0, 0]),
    speed: 1 - seg(τ, 0.0, 0.5),
    lift: ease.out(seg(τ, 0.8, 1.4)),
  });
}
export function shotB9(g, t) {
  const τ = t - S("b9");
  const k = ease.in(seg(τ, 0.25, 1.9));
  const gone = seg(τ, 2.0, 2.4);
  labScene(g, t, {
    cam: (P) => add(P, [2.5 * sin(-0.12), 0.25, 2.5 * cos(-0.12)]),
    target: (P) => add(P, [0.25, -0.05, 0]),
    lift: 1,
    ghost: gone < 1 ? { roll: 1.35 * k, off: [0.35 * k, -0.9 * k * k, 0] } : null,
  });
}
export function shotB10(g, t) {
  const τ = t - S("b10");
  const u = ease.inOut(seg(τ, 0, 1.0));
  labScene(g, t, {
    cam: (P) => {
      const base = add(P, [2.5 * sin(-0.12), 0.25, 2.5 * cos(-0.12)]);
      const high = add(P, [-1.5, 1.8, 1.7]);
      return lerp3(base, high, u);
    },
    target: (P) => add(P, [0.1, -0.1, 0.2]),
    lift: 1 - 0.4 * u,
    arc: ease.out(seg(τ, 0.4, 1.3)),
    trailOn: true,
    fov: 44,
  });
}

// ---------- b11: so it steers in a circle ----------
export function shotB11(g, t) {
  const τ = t - S("b11");
  const throwAt = S("b11") + 0.4, catchAt = S("b11") + 3.4;
  const theta = thetaFromMeter(t, S("b11") + 2.1);
  const ex = [];
  const show = ease.out(seg(τ, 0.3, 1.1));
  for (let i = 0; i < 6; i++) {
    const th = 0.55 + i * (TAU - 1.1) / 5;
    const L = loopAt(th);
    const inw = norm([R - L.p[0], 0, -L.p[2]]);
    const a = add(L.p, [0, 0.3, 0]);
    ex.push(arrow({ a, b: add(a, scl(inw, 4.2)), r: 0.28, col: COL.lift, grow: show, id: "in" + i }));
  }
  overhead(g, t, { theta, throwAt, catchAt, extras: ex, camT: τ, camD: 4 });
}

// ---------- b12: throw it harder? ----------
export function shotB12(g, t) {
  const τ = t - S("b12");
  const throwAt = S("b12") + 1.5;
  const pose = throwerAt(t, throwAt, null, { headYaw: -0.2 });
  // the soft throw is a ghost; the hard one is the real boomerang, already further along
  const thH = t < throwAt ? 0 : 1.1 * ease.out(seg(t, throwAt, throwAt + 1.0));
  const thS = t < throwAt ? 0 : 0.55 * ease.out(seg(t, throwAt, throwAt + 1.0));
  const hard = boomOnLoop(t, thH, pose, throwAt, null, { size: 2.4 });
  const objs = [hard.obj, thrower(pose)];
  if (t >= throwAt) {
    const L = loopAt(thS);
    objs.push(boomerang({ pos: lerp3(throwerHand(pose), L.p, ease.out(seg(t, throwAt, throwAt + 0.2))), M: boomFrame(L.n, L.f, SPIN * 0.6 * t), size: 2.4, look: "ghost", id: "soft" }));
  }
  const wind = ease.io(seg(τ, 0, 1.4));
  const fly = ease.io(seg(τ, 1.5, 2.3));
  const cam = lerp3(lerp3([-2.6, 1.5, 3.4], [-2.2, 1.6, 2.6], wind), [-5.2, 2.1, 4.2], fly);
  const mid = lerp3(hard.p, loopAt(thS).p, 0.5);
  const target = lerp3([0, 1.35, 0], mid, fly);
  const sph = [];
  if (thH > 0.02) sph.push(trail(pathPts(loopAt, 0.02, thH - 0.02, 0.02), 0.035));
  if (thS > 0.02) sph.push(trail(pathPts(loopAt, 0.02, thS - 0.02, 0.02), 0.03, COL.trailSoft));
  drawWorld(g, { camera: look(cam, target, 46), objects: objs, spheres: sph, t });
}

// ---------- b13: same circle ----------
export function shotB13(g, t) {
  const τ = t - S("b13");
  const throwAt = S("b13") + 0.2, catchAt = S("b13") + 2.5;
  const thH = thetaFromMeter(t, S("b13") + 1.4);
  const thS = TAU * ease.io(seg(t, throwAt, throwAt + 3.7)) * 0.999;
  const pose = throwerAt(t, throwAt, catchAt, { scale: 2.2 });
  const hard = boomOnLoop(t, thH, pose, throwAt, catchAt, { size: 9 });
  const objs = [hard.obj, thrower(pose)];
  const sph = [];
  if (thS > 0.02 && thS < TAU * 0.995) {
    const L = loopAt(thS);
    objs.push(boomerang({ pos: L.p, M: boomFrame(L.n, L.f, SPIN * 0.6 * t), size: 9, look: "ghost", id: "soft" }));
    sph.push(trail(pathPts(loopAt, 0.0, thS, 0.07).map((p) => [p[0], p[1] - 0.25, p[2]]), 0.2, COL.trailSoft));
  }
  if (thH > 0.05 && t < catchAt + 1.6) sph.push(trail(pathPts(loopAt, 0, min(thH, TAU), 0.07), 0.14));
  drawWorld(g, { camera: overCam(τ, 4), objects: objs, spheres: sph, t });
}

// ---------- b14-b16: the record ----------
const RECORD_LINES = (() => {
  const L = [];
  for (const z of [50, 100, 150, 200]) L.push({ kind: "seg", a: [-70, z], b: [70, z], w: 2.2 });
  L.push({ kind: "seg", a: [-70, -4], b: [70, -4], w: 2.2 }, { kind: "seg", a: [-70, -4], b: [-70, 270], w: 2.2 }, { kind: "seg", a: [70, -4], b: [70, 270], w: 2.2 }, { kind: "circle", c: [0, 0], r: 2 });
  return L;
})();
function recordTheta(t) {
  const d = clamp(meterValue(t), 0, 238);
  const half = acos(clamp(1 - d / 119, -1, 1));
  return t < S("b14") + 3.05 ? half : TAU - half;
}
/** A flag on a pole (world size `s`), orange cloth waving. */
function flag(pos, s = 1, t = 0, pop = 1) {
  const sz = s * pop;
  const map = (x, y, z) => {
    const pole = sdCapsule(x, y, z, 0, 0, 0, 0, 1.6, 0, 0.025);
    const w = 0.04 * sin(z * 6 - t * 8);
    const cloth = sdBox(x - w, y - 1.38, z - 0.36, 0.012, 0.2, 0.34) * 0.8;
    return min(pole, cloth);
  };
  const material = (h) => { if (h.ly > 1.17 && h.lz > 0.03) { h.r = 1.0; h.g = 0.5; h.b = 0.12; } else { h.r = 0.95; h.g = 0.95; h.b = 0.92; } };
  return sdfObject({ map, bound: [0, 0.9, 0.3, 1.1], origin: pos, scale: max(sz, 0.001), material, id: "flag" });
}
export function shotB14(g, t) {
  const τ = t - S("b14");
  const throwAt = S("b14") + 0.4;
  const theta = t < throwAt ? 0 : recordTheta(t);
  const pose = throwerAt(t, throwAt, null, {});
  const u = ease.inOut(seg(τ, 0.5, 3.6));
  const cam = lerp3([-1.6, 1.9, -5.5], [-8, 190, -70], u);
  const target = lerp3([0, 3.5, 40], [0, 0, 128], u);
  const R0 = recordAt(theta);
  const dist = hypot(...sub(R0.p, cam));
  const size = clamp(dist * 0.05, 1.4, 30);
  const objs = [thrower(pose), flag([0, 0, 238], 9, t, ease.outBack(seg(τ, 2.8, 3.3)))];
  if (t < throwAt) objs.push(boomerang({ pos: add(throwerHand(pose), [0, 0.06, 0.05]), M: boomFrame([1, 0.3, 0.1], [0, 1, 0.4], 0.4), size: 1.4, id: "rec" }));
  else objs.push(boomerang({ pos: R0.p, M: boomFrame(R0.n, R0.f, SPIN * t), size, id: "rec" }));
  const sph = theta > 0.02 ? [trail(pathPts(recordAt, 0.0, theta, 0.012), 0, COL.trail, { pos: cam, k: 0.0035, lo: 0.02, hi: 1.2 })] : [];
  drawWorld(g, { camera: look(cam, target, 50), objects: objs, spheres: sph, lines: RECORD_LINES, t, fog: 0.0009, stripe: 12 });
}
export function shotB15(g, t) {
  const τ = t - S("b15");
  const catchAt = S("b15") + 2.3;
  const theta = recordTheta(t);
  const pose = throwerAt(t, -99, catchAt, { headYaw: 0 });
  const hand = throwerHand(pose);
  const R0 = recordAt(Math.min(theta, TAU));
  let p = R0.p;
  p = lerp3(p, add(hand, [0, 0.07, 0.03]), ease.in(seg(t, catchAt - 0.3, catchAt)));
  const cam = lerp3([0.7, 2.0, -5.0], [0.5, 1.8, -4.0], ease.io(seg(τ, 0, 3)));
  const target = lerp3(lerp3([0, 2.4, 4], R0.p, 0.12), [0.1, 1.6, 0.2], ease.inOut(seg(τ, 1.5, 2.2)));
  const dist = hypot(...sub(p, cam));
  const size = t >= catchAt ? 1 : clamp(dist * 0.05, 1, 9);
  const M = t >= catchAt ? boomFrame([0.2, 1, 0.1], [0, 0, 1], 0.3) : boomFrame(R0.n, R0.f, SPIN * t);
  const sph = t < catchAt ? [trail(pathPts(recordAt, Math.max(PI, theta - 1.4), Math.min(theta, TAU) - 0.01, 0.01), 0, COL.trail, { pos: cam, k: 0.0035, lo: 0.015, hi: 1.0 })] : [];
  drawWorld(g, { camera: look(cam, target, 46), objects: [thrower(pose), boomerang({ pos: t >= catchAt ? add(hand, [0, 0.07, 0.03]) : p, M, size, id: "rec" }), flag([0, 0, 238], 9, t)], spheres: sph, lines: RECORD_LINES, t, fog: 0.0012, stripe: 12 });
}
const PITCH_LINES = [...pitchLines(0), ...pitchLines(105), { kind: "circle", c: [0, 0], r: 2 }];
export function shotB16(g, t) {
  const τ = t - S("b16");
  const u = ease.inOut(seg(τ, 0, 3.5));
  const cam = lerp3([0, 440, 92], [0, 425, 100], u);
  const target = [0, 0, 134];
  const loop = pathPts(recordAt, 0, TAU, 0.02).map((p) => [p[0], 0.5, p[2]]);
  const head = recordAt(TAU * ((τ / 3.5) % 1));
  const sph = [trail(loop, 1.05)];
  const pose = throwerPose({ pos: [0, 0, -0.5], phase: "cheer", u: 1, mood: "happy", mouth: "grin" });
  pose.scale = 5;
  drawWorld(g, { camera: look(cam, target, 46), objects: [thrower(pose), flag([0, 0, 238], 22, t), boomerang({ pos: [head.p[0], 1, head.p[2]], M: boomFrame([0, 1, 0], head.f, SPIN * t), size: 40, id: "recTop" })], spheres: sph, lines: PITCH_LINES, t, fog: 0, stripe: 10.5 });
}
