// The shots of "why does a boomerang come back?". Each shot is (g, t) with t = film seconds; beats come from plan.js.
import { S, meterValue } from "./plan.js";
import {
  TAU, seg, lerp, ease, v3, PAL, draw, boomerang, frameFrom, flight, thOfDist, circleTrace, CENTRE, FLIGHT,
  kid, kidHand, throwArm, catchArms, stick, rotAxisMat, mulM, arrow, airStreaks, PITCH, spinRing, dotPath,
} from "./world.js";

const { sin, cos, atan2, PI, floor, min, max, abs, hypot } = Math;
const step12 = (x) => floor(x * 12) / 12;           // sprites (the kid) step at 12 fps
const KID_FACE_IN = -0.7;                           // the kid's yaw facing the incoming boomerang
const yawTo = (from, to) => atan2(to[0] - from[0], to[2] - from[2]);
const wrapPI = (a) => { a = ((a + PI) % TAU + TAU) % TAU - PI; return a; };
const lerpAng = (a, b, u) => a + wrapPI(b - a) * u;
const cam = (pos, target, fov = 50, roll = 0) => ({ pos, target, fov, roll });
const SPIN = TAU * 3.2;                             // on-screen spin in flight (slowed from the real several turns a second)

/** The boomerang in flight at circle angle th (blends into the catch point near the end). */
function flyer(th, t, { scale = 1.4, catchAt = null, spinRate = SPIN, id = "boom", fo = {} } = {}) {
  const F = flight(th, fo);
  let p = F.p;
  if (catchAt) { const u = ease.io2(seg(th, TAU - 0.7, TAU)); p = v3.lerp(p, catchAt, u); }
  return { obj: boomerang({ pos: p, R: frameFrom(F.T, F.N), spin: t * spinRate, scale, id }), p, F };
}
/** The boomerang held between two clapped hands (after a catch). */
function held(pose, t, scale = 1.4) {
  const a = kidHand(pose, "l"), b = kidHand(pose, "r");
  const p = v3.lerp(a, b, 0.5); p[1] += 0.02;
  const f = [sin(pose.yaw), 0, cos(pose.yaw)];
  const T = [f[2], 0, -f[0]];
  return boomerang({ pos: v3.add(p, v3.mul(f, 0.08)), R: frameFrom(T, v3.norm([f[0] * 0.3, 1, f[2] * 0.3])), spin: 0.6, scale });
}

// ------------------------------------------------------------------ frame one / the close (b1, b14)
/** The chase camera: riding behind the boomerang on the way out; on the way back it slides round to look past the
 *  boomerang at the waiting kid (frame one). Frozen for the last few metres so the boomerang flies on into the hands. */
const KID_HEAD = [0, 1.5, 0];
export function chaseCam(th) {
  const F = flight(Math.min(th, TAU - 0.62));
  // A: behind it along its heading
  const pa = v3.add(v3.add(v3.sub(F.p, v3.mul(F.T, 1.3)), v3.mul(F.L, -0.9)), [0, 0.3, 0]);
  const ta = v3.add(F.p, v3.mul(F.T, 0.3));
  // B: behind it on the line from the kid, a little right and up
  const toKid = v3.norm([KID_HEAD[0] - F.p[0], 0, KID_HEAD[2] - F.p[2]]);
  const right = [-toKid[2], 0, toKid[0]];
  const pb = v3.add(v3.add(v3.sub(F.p, v3.mul(toKid, 1.6)), v3.mul(right, 0.16)), [0, 0.1, 0]);
  const tb = v3.add(v3.lerp(F.p, KID_HEAD, 0.62), [0, -0.3, 0]);
  const w = ease.io2(seg(th, 3.5, 4.6));
  return cam(v3.lerp(pa, pb, w), v3.lerp(ta, tb, w), 50);
}

/** The kid waiting for and catching the returning boomerang; d = metres away (meter); tk = time since the catch began. */
function returnShot(g, t, d, { catchT = null, extraCam = null } = {}) {
  const tq = step12(t);
  const caught = d <= 0.001;
  const k = catchT == null ? 0 : ease.out(seg(catchT, 0, 0.3));
  const bob = sin(tq * 5) * 0.015;
  let pose = { pos: [0, bob * 0, 0], yaw: KID_FACE_IN, arms: catchArms(k), head: { pitch: 0.12 }, face: { mood: caught ? "happy" : "focus", mouth: caught ? 0.5 : 0, look: [0, 0.3] }, id: "kid" };
  const th = thOfDist(d, true);
  const objects = [kid(pose)];
  if (caught) objects.push(held(pose, t));
  else {
    const hm = v3.lerp(kidHand(pose, "l"), kidHand(pose, "r"), 0.5);
    const fl = flyer(th, t, { catchAt: hm });
    objects.push(fl.obj);
    // the kid's eyes follow it
    pose.head.yaw = max(-0.9, min(0.9, wrapPI(yawTo([0, 0, 0], fl.p) - KID_FACE_IN)));
    objects[0] = kid(pose);
  }
  draw(g, { camera: extraCam || chaseCam(th), objects, groundOpts: {}, skyOpts: { az0: 0 } });
}

export function frameOne(g, t) {
  const τ = t - S("b1");
  const d = meterValue(t);
  returnShot(g, t, d, { catchT: d <= 0.6 ? τ - 3.05 : null });
}
export function closeShot(g) { returnShot(g, 0, 12.6); }

// ------------------------------------------------------------------ b2: the stick
export function stickShot(g, t) {
  const τ = t - S("b2"), tq = step12(τ);
  const rel = 1.15;
  const d = meterValue(t);
  const wait = τ > 2.35;
  const arm = throwArm((tq - rel) / (tq < rel ? 0.9 : 0.6));
  let pose = { pos: [0, 0, 0], yaw: PI, arms: { r: arm }, face: { mood: "focus" }, id: "kid" };
  if (wait) {
    // hands out, waiting... then the shoulders drop
    const droop = ease.io2(seg(tq, 3.0, 3.35));
    pose = { pos: [0, 0, 0], yaw: PI, lean: droop * 0.12, arms: { l: { raise: lerp(1.35, 0.35, droop), swing: 0.4, bend: 0.5, fist: 0 }, r: { raise: lerp(1.35, 0.35, droop), swing: 0.4, bend: 0.5, fist: 0 } },
      head: { pitch: lerp(0.05, -0.25, droop), tilt: 0.12 * droop }, face: { mood: tq > 2.7 ? "worry" : "wide", mouth: tq > 2.7 ? 0.15 : 0, blink: tq > 2.6 && tq < 2.68 ? 1 : 0 }, id: "kid" };
  }
  const objects = [kid(pose)];
  // the stick: in the hand before the release, then a tumbling arc down the field, then lying in the grass
  let sp, R;
  if (τ < rel) { sp = kidHand(pose, "r"); R = rotAxisMat([1, 0, 0], 0.4); }
  else {
    const u = min(1, d / 26);
    sp = [0.25 * u, u >= 1 ? 0.03 : 1.6 + 6.5 * u * (1 - u) - 1.57 * u, -d];
    R = u >= 1 ? mulM(rotAxisMat([0, 1, 0], 0.5), rotAxisMat([0, 0, 1], 1.5)) : rotAxisMat([1, 0.2, 0], (τ - rel) * 16);
  }
  objects.push(stick({ pos: sp, R }));
  let camera;
  if (!wait) {
    // behind the kid, looking down the field as it goes
    const look = τ < rel ? [-0.6, 0.9, -8] : [-0.4, 0.9, lerp(-8, -16, ease.out(seg(τ, rel, 2.3)))];
    camera = cam([1.7, 2.2, 6.2], look, 44);
  } else {
    // in front of the kid: waiting
    camera = cam([0.4, 1.05, -3.4], [0, 1.02, 0], 50);
  }
  draw(g, { camera, objects });
}

// ------------------------------------------------------------------ b3, b9, b10: overhead circles
const FLAT = { lay0: 0.95, lay1: 1.3 };   // overhead shots: the disc drawn laid back so it reads from above
const OVER = (h = 40) => cam([CENTRE[0] * 0.92, h, CENTRE[2] * 0.92 + h * 0.12], [CENTRE[0] * 0.92, 0, CENTRE[2] * 0.92 - 1.5], 50, 0);

/** Kid pose for overhead shots: throwing at `rel`, tracking, catching when back. */
function overheadKid(τ, rel, boomP, phase, { catchT = null, gentle = false } = {}) {
  const tq = step12(τ);
  if (phase === "pre" || phase === "throw") {
    return { pos: [0, 0, 0], kscale: 2.0, yaw: PI, arms: { r: throwArm((tq - rel) / (tq < rel ? (gentle ? 0.9 : 0.7) : 0.6)) }, face: { mood: "focus" }, id: "kid" };
  }
  const yaw = boomP ? yawTo([0, 0, 0], boomP) : KID_FACE_IN;
  const k = catchT == null ? 0 : ease.out(seg(catchT, 0, 0.3));
  return { pos: [0, 0, 0], kscale: 2.0, yaw, arms: catchArms(k), face: { mood: catchT != null ? "happy" : "focus", mouth: catchT != null ? 0.5 : 0 }, id: "kid" };
}

/** One throw round the circle: d = meter, back = on the return half. Returns {objects, th, p}. */
function circleThrow(t, τ, rel, d, back, { scale = 5.5, spinRate = SPIN, gentle = false, catchAt = null } = {}) {
  const thrown = τ >= rel;
  const done = thrown && back && d <= 0.001;
  const th = thrown ? thOfDist(d, back) : 0;
  let phase = !thrown ? "pre" : τ < rel + 0.35 ? "throw" : "fly";
  const fl = thrown && !done ? flyer(th, t, { scale, spinRate, fo: FLAT }) : null;
  return { th: done ? TAU : th, fl, phase, done };
}

export function circleShot(g, t) {
  const τ = t - S("b3");
  const rel = 0.9, d = meterValue(t), back = τ >= 2.5;
  const c = circleThrow(t, τ, rel, d, back);
  const catchT = c.done ? τ - 4.0 : back && d < 1.5 ? 0 : null;
  const pose = overheadKid(τ, rel, c.fl ? c.fl.p : null, c.phase, { catchT });
  const objects = [kid(pose)];
  if (c.fl) objects.push(c.fl.obj);
  else if (!c.done) objects.push(boomerang({ pos: kidHand(pose, "r"), R: frameFrom([0, 0, -1], [-0.97, 0.26, 0]), spin: 0, scale: 2.0 }));
  else objects.push(held(pose, t, 2.0));
  // the crane: from behind the kid up to overhead
  const u = ease.inOut(seg(τ, 0, 1.3));
  const low = cam([1.6, 2.4, 4.2], [-1.5, 1.0, -4], 50);
  const hi = OVER();
  const camera = cam(v3.lerp(low.pos, hi.pos, u), v3.lerp(low.target, hi.target, u), 50);
  draw(g, { camera, objects, groundOpts: { trace: c.th > 0 ? circleTrace(0, c.th) : null } });
}

export function neverStopsShot(g, t) {
  const τ = t - S("b9");
  const d = meterValue(t), back = τ >= 1.8;
  const th = d <= 0.001 && back ? TAU : thOfDist(d, back);
  const done = th >= TAU;
  const catchT = done ? τ - 3.55 : null;
  const fl = !done ? flyer(th, t, { scale: 5.5, fo: FLAT }) : null;
  const pose = overheadKid(τ, -1, fl ? fl.p : null, "fly", { catchT: catchT ?? (back && d < 1.5 ? 0 : null) });
  const objects = [kid(pose)];
  if (fl) {
    objects.push(fl.obj);
    // the push: always into the circle
    const c = [CENTRE[0], fl.p[1], CENTRE[2]];
    const dir = v3.norm(v3.sub(c, fl.p));
    objects.push(arrow({ a: v3.add(fl.p, v3.mul(dir, 0.9)), b: v3.add(fl.p, v3.mul(dir, 5.0)), r: 0.2, color: PAL.lift, grow: ease.out(seg(τ, 0.1, 0.5)), id: "push" }));
  } else objects.push(held(pose, t, 2.0));
  draw(g, { camera: OVER(), objects, groundOpts: { trace: circleTrace(0, th) } });
}

export function sameCircleShot(g, t) {
  const τ = t - S("b10");
  const d = meterValue(t);
  // throw 1: gentle (release 0.6, back 2.4); throw 2: hard (release 2.6, back 3.7)
  const second = τ >= 2.5;
  const rel = second ? 2.6 : 0.6;
  const back = second ? τ >= 3.15 : τ >= 1.5;
  const thrown = τ >= rel;
  const done = thrown && back && d <= 0.001;
  const th = !thrown ? 0 : done ? TAU : thOfDist(d, back);
  const fl = thrown && !done ? flyer(th, t, { scale: 5.5, spinRate: second ? SPIN * 1.8 : SPIN * 0.8, fo: FLAT }) : null;
  const phase = !thrown ? "pre" : τ < rel + 0.35 ? "throw" : "fly";
  const catchT = done ? τ - (second ? 3.7 : 2.4) : null;
  const pose = overheadKid(τ, rel, fl ? fl.p : null, phase, { catchT, gentle: !second });
  const objects = [kid(pose)];
  if (fl) objects.push(fl.obj);
  else if (!thrown) objects.push(boomerang({ pos: kidHand(pose, "r"), R: frameFrom([0, 0, -1], [-0.97, 0.26, 0]), spin: 0, scale: 2.0 }));
  else objects.push(held(pose, t, 2.0));
  const traces = [];
  traces.push(circleTrace(0, second ? TAU : th));
  if (second && thrown) traces.push({ fn: circleTrace(0, th, { dash: false, width: 0.2 }), color: PAL.lift });
  draw(g, { camera: OVER(), objects, groundOpts: { trace: traces } });
}

// ------------------------------------------------------------------ b4: thrown nearly upright (slow motion)
export function uprightShot(g, t) {
  const τ = t - S("b4");
  const rel = 1.4;
  const tq = step12(τ * 0.5) * 2;                  // slow motion: the kid steps at 6 fps
  const u = tq < rel ? lerp(-0.55, 0, ease.in(seg(tq, 0, rel))) : lerp(0, 0.35, seg(tq, rel, 4));
  const pose = { pos: [0, 0, 0], yaw: PI, arms: { r: throwArm(u), l: { raise: 0.9, swing: 0.3, bend: 0.6 } }, head: { pitch: 0.1 }, face: { mood: "focus", mouth: τ > rel ? 0.25 : 0 }, id: "kid" };
  const objects = [kid(pose)];
  let bp;
  const d = meterValue(t);
  if (τ < rel) {
    bp = kidHand(pose, "r");
    const F = flight(0.001);
    objects.push(boomerang({ pos: v3.add(bp, [0.02, 0.08, 0]), R: frameFrom(F.T, F.N), spin: 0.3 + τ * 0.6, scale: 1.4 }));
  } else {
    const th = thOfDist(max(d, 0.0005), false);
    const F = flight(th);
    // leaves from the hand: blend the first metre from the release point
    const h0 = kidHand({ ...pose, arms: { r: throwArm(0) } }, "r");
    bp = v3.lerp(h0, F.p, ease.out(seg(d, 0, 0.8)));
    objects.push(boomerang({ pos: bp, R: frameFrom(F.T, F.N), spin: 1.1 + (τ - rel) * TAU * 0.9, scale: 1.4 }));
    // a thin vertical guide beside it: nearly upright
    const k = ease.out(seg(τ, rel + 0.5, rel + 1.0));
    if (k > 0) objects.push(arrow({ a: v3.add(bp, [0, -0.32, 0.06]), b: v3.add(bp, [0, 0.36, 0.06]), r: 0.004, color: PAL.speed, grow: k, id: "plumb" }));
  }
  // camera on the kid's right, side-on: the boomerang leaves standing on edge, showing its whole shape
  const tgt = v3.lerp([0.3, 1.45, -0.5], v3.add(bp, [0, 0.0, 0]), 0.75);
  const camera = cam([3.9 + 0.5 * ease.io2(seg(τ, 1.2, 4)), 1.5, tgt[2] + 0.35], tgt, 44);
  draw(g, { camera, objects });
}

// ------------------------------------------------------------------ b5-b8: the boomerang held in the air (diagram)
const P0 = [0, 3.2, 0];
const T0 = [0, 0, -1], L0 = [-1, 0, 0];
const LAY = 0.26;
const N0d = v3.norm(v3.add(v3.mul(L0, cos(LAY)), [0, sin(LAY), 0]));
const upIn = (N) => v3.norm(v3.sub([0, 1, 0], v3.mul(N, N[1])));
const RADIUS = 0.17;
/** camera on a sphere round P0: az PI = left side (the painted face), PI/2 = behind (flight is -z); el up. */
const orbitCam = (az, el, dist, fov = 30, aim = [0, 0, 0]) => cam(v3.add(P0, [cos(el) * cos(az) * dist, sin(el) * dist, cos(el) * sin(az) * dist]), v3.add(P0, aim), fov);
const AIR = { n: 70, spread: [0.6, 0.5], span: 3.0, sp: 3.2, r: 0.0026, seed: 3 };

export function wingShot(g, t) {
  const τ = t - S("b5");
  // lying flat, arm 1 cut through; the camera dollies from the whole boomerang to the cut face
  const R = [1, 0, 0, 0, 1, 0, 0, 0, 1];
  const ARM = [cos(0.92), 0, sin(0.92)];
  const cutS = 0.55;
  // the cut point in world (the boomerang's frame is centred on its centre of mass)
  const cmx = 0.2 * cos(0.92) * 0.42;
  const cp = [P0[0] + ARM[0] * 0.2 * cutS - cmx, P0[1] + 0.004, P0[2] + ARM[2] * 0.2 * cutS];
  const k = ease.inOut(seg(τ, 0.2, 2.2));
  const across = [-ARM[2], 0, ARM[0]];
  const far = v3.add(P0, [0.25, 0.32, 0.5]);
  const sway = 0.012 * sin(τ * 0.8);
  const mid = v3.add(cp, v3.add(v3.add(v3.mul(ARM, 0.15), v3.mul(across, 0.06)), [0, 0.02, 0]));
  const near = v3.add(cp, v3.add(v3.add(v3.mul(ARM, 0.3), v3.mul(across, sway)), [0, 0.003, 0]));
  const k2 = ease.inOut(seg(τ, 1.6, 2.9));
  const pos = k2 > 0 ? v3.lerp(mid, near, k2) : v3.lerp(far, mid, k);
  const target = v3.add(v3.lerp(P0, cp, k), [0, 0.006 * k2, 0]);
  const objects = [boomerang({ pos: P0, R, spin: 0, scale: 1, cut: { s: cutS } })];
  const air = airStreaks(τ, v3.add(cp, [0, 0.006, 0]), across, { n: 80, spread: [0.05, 0.03], span: 0.5, sp: 0.5, r: 0.00045, seed: 9 });
  draw(g, { camera: cam(pos, target, lerp(lerp(50, 34, k), 21, k2)), objects, spheres: k2 > 0.3 ? [air] : [], bloomK: 0.2 });
}

function airFrame(spin) { return frameFrom(T0, N0d); }

export function speedShot(g, t) {
  const τ = t - S("b6");
  const N = N0d, U = upIn(N);
  const spin = τ * TAU * 0.35;
  const objects = [boomerang({ pos: P0, R: airFrame(spin), spin, scale: 1 }), spinRing({ pos: P0, R: airFrame(0), grow: ease.out(seg(τ, 0.9, 1.5)) })];
  const top = v3.add(P0, v3.mul(U, RADIUS)), bot = v3.sub(P0, v3.mul(U, RADIUS));
  const off = v3.mul(N, 0.03);
  // forward: the throw; then the spin adds at the top and takes away at the bottom
  const kc = ease.out(seg(τ, 0.3, 0.8)), ks = ease.out(seg(τ, 1.3, 2.1));
  objects.push(arrow({ a: v3.add(P0, off), b: v3.add(v3.add(P0, off), v3.mul(T0, 0.24)), r: 0.007, color: PAL.speed, grow: kc * (1 - ks), id: "v" }));
  objects.push(arrow({ a: v3.add(top, off), b: v3.add(v3.add(top, off), v3.mul(T0, 0.46)), r: 0.009, color: PAL.speed, grow: ks, id: "vtop" }));
  objects.push(arrow({ a: v3.add(bot, off), b: v3.add(v3.add(bot, off), v3.mul(T0, 0.09)), r: 0.007, color: PAL.speed, grow: ks, id: "vbot" }));
  const air = airStreaks(τ, P0, [0, 0, 1], AIR);
  draw(g, { camera: orbitCam(PI + 0.12, 0.08, lerp(2.4, 2.15, seg(τ, 0, 4.5)), 30, [0, 0.0, -0.22]), objects, spheres: [air], bloomK: 0.2 });
}

export function liftShot(g, t) {
  const τ = t - S("b7");
  const N = N0d, U = upIn(N);
  const spin = (τ + 4.5) * TAU * 0.35;
  const objects = [boomerang({ pos: P0, R: airFrame(spin), spin, scale: 1 }), spinRing({ pos: P0, R: airFrame(0) })];
  // the camera swings from the side round behind it
  const sw = ease.inOut(seg(τ, 0, 1.3));
  const top = v3.add(P0, v3.mul(U, RADIUS)), bot = v3.sub(P0, v3.mul(U, RADIUS));
  const kl = ease.out(seg(τ, 1.3, 2.0));
  objects.push(arrow({ a: top, b: v3.add(top, v3.mul(N, 0.42)), r: 0.012, color: PAL.lift, grow: kl, id: "ltop" }));
  objects.push(arrow({ a: bot, b: v3.add(bot, v3.mul(N, 0.11)), r: 0.009, color: PAL.lift, grow: kl, id: "lbot" }));
  const air = airStreaks(τ + 4.5, P0, [0, 0, 1], AIR);
  draw(g, { camera: orbitCam(lerp(PI + 0.12, 0.7 * PI, sw), lerp(0.08, 0.2, sw), 2.15, 30, [lerp(0, -0.17, sw), 0, lerp(-0.13, 0, sw)]), objects, spheres: [air], bloomK: 0.2 });
}

export function turnShot(g, t) {
  const τ = t - S("b8");
  // the expectation: a grey ghost slides out to the left and tips over flat
  const gk = ease.inOut(seg(τ, 0.15, 1.6));
  const gone = ease.in(seg(τ, 2.0, 2.4));
  // the real thing: from 2.1 s it swings its nose left (counterclockwise from above)
  const yaw = ease.inOut(seg(τ, 2.1, 4.3)) * 0.95;
  const Ry = rotAxisMat([0, 1, 0], yaw);
  const ap = (M, v) => [M[0] * v[0] + M[1] * v[1] + M[2] * v[2], M[3] * v[0] + M[4] * v[1] + M[5] * v[2], M[6] * v[0] + M[7] * v[1] + M[8] * v[2]];
  const T = ap(Ry, T0), L = ap(Ry, L0);
  const N = v3.norm(v3.add(v3.mul(L, cos(LAY)), [0, sin(LAY), 0])), U = upIn(N);
  const spin = (τ + 8.5) * TAU * 0.35;
  const Rb = frameFrom(T, N);
  const objects = [boomerang({ pos: P0, R: Rb, spin, scale: 1 }), spinRing({ pos: P0, R: Rb })];
  const top = v3.add(P0, v3.mul(U, RADIUS)), bot = v3.sub(P0, v3.mul(U, RADIUS));
  objects.push(arrow({ a: top, b: v3.add(top, v3.mul(N, 0.42)), r: 0.012, color: PAL.lift, id: "ltop" }));
  objects.push(arrow({ a: bot, b: v3.add(bot, v3.mul(N, 0.11)), r: 0.009, color: PAL.lift, id: "lbot" }));
  if (gone < 1 && τ > 0.1) {
    // ghost: rolled about the heading so its top falls to the left (the disc lies down)
    const lay = lerp(LAY, 1.45, gk);
    const Ng = v3.norm(v3.add(v3.mul(L0, cos(lay)), [0, sin(lay), 0]));
    const gp = v3.add(P0, v3.add(v3.mul(L0, 0.42 * ease.out(seg(τ, 0.1, 0.6))), [0, -0.05 * gk, 0]));
    objects.push(boomerang({ pos: gp, R: frameFrom(T0, Ng), spin: 0.4, scale: 1 - gone, ghost: true, id: "ghost" }));
  }
  // the way it goes: dots ahead, a path curving left, drawn on as the turn takes hold
  const pk = ease.out(seg(τ, 2.2, 3.6));
  const spheres = [airStreaks(τ + 8.5, P0, v3.mul(T, -1), AIR)];
  if (pk > 0) {
    const path = [];
    let q = [P0[0], P0[1], P0[2]];
    for (let i = 1; i <= 18; i++) {
      const a = yaw + i * 0.09;
      q = [q[0] - sin(a) * 0.1, q[1], q[2] - cos(a) * 0.1];
      if (i / 18 <= pk) path.push([q[0], q[1], q[2], 0.014]);
    }
    if (path.length) spheres.push(dotPath(path));
  }
  // camera behind, left and rising, following the turn
  const rise = ease.inOut(seg(τ, 1.8, 3.0));
  draw(g, { camera: orbitCam(0.7 * PI - yaw * 0.6, lerp(0.2, 0.62, rise), lerp(2.15, 2.5, rise), 30, [-0.17 * (1 - gone) - 0.15 * pk, 0, -0.25 * pk]), objects, spheres, bloomK: 0.2 });
}

// ------------------------------------------------------------------ b11-b12: the record, four pitches
export function recordShot(g, t) {
  const τ = t - S("b11");
  const rel = 0.7;
  const tq = step12(τ);
  const d = meterValue(t);
  const thrown = τ >= rel;
  let pose;
  if (τ < rel + 0.6) pose = { pos: [0, 0, 0], yaw: PI, arms: { r: throwArm((tq - rel) / (tq < rel ? 0.6 : 0.6)) }, face: { mood: "focus" }, id: "kid" };
  else {
    // shading the eyes, looking down the field
    const k = ease.out(seg(tq, rel + 0.6, rel + 1.0));
    pose = { pos: [0, 0, 0], yaw: PI, arms: { r: { raise: lerp(0.55, 2.55, k), swing: lerp(-0.3, -0.75, k), bend: lerp(0.3, 1.75, k), fist: 0 }, l: { raise: 0.2, swing: 0.2, bend: 0.3 } }, head: { pitch: 0.12 }, face: { mood: τ > 3.3 ? "wide" : "focus", mouth: τ > 3.4 ? 0.6 : 0 }, id: "kid" };
  }
  const objects = [kid(pose)];
  // the camera: behind the kid, then up and over the field (continues into b12)
  const k1 = ease.inOut(seg(τ, 0.9, 4.2)) * 0.9 + 0.1 * ease.inOut(seg(τ, 4.2, 5.5)), k2 = ease.inOut(seg(τ, 5.5, 10.0));
  const zc = -214;
  const A = cam([1.1, 3.6, 4.6], [-0.15, 0.6, -1.2], 50);
  const Bc = cam([0, 150, 130], [0, 0, -150], 50);
  const C = cam([0, 640, -250 + 40], [0, 0, -250], 50);
  const camera = τ < 5.5 ? cam(v3.lerp(A.pos, Bc.pos, k1), v3.lerp(A.target, Bc.target, k1), 50) : cam(v3.lerp(Bc.pos, C.pos, k2), v3.lerp(Bc.target, C.target, k2), 50);
  let bp;
  if (!thrown) { bp = kidHand(pose, "r"); objects.push(boomerang({ pos: bp, R: frameFrom([0, 0, -1], [-0.97, 0.26, 0]), spin: 0, scale: 1.4 })); }
  else {
    const u = d / 427.2;
    bp = [2.5 * sin(u * PI), 1.6 + 22 * sin(min(1, u) * PI * 0.5) - 3 * u, -d];
    const dist = hypot(bp[0] - camera.pos[0], bp[1] - camera.pos[1], bp[2] - camera.pos[2]);
    const sc = max(1.4, dist * 0.045);
    const T = v3.norm([0.05, 0.02, -1]), N = v3.norm([-0.9, 0.3, 0]);
    objects.push(boomerang({ pos: bp, R: frameFrom(T, N), spin: τ * SPIN, scale: sc }));
  }
  const reach = thrown ? d : 0;
  const trail = (x, z, px) => {
    const w = max(0.05, px * 2.4);
    if (z > 0 || z < -reach) return 0;
    const u = -z / 427.2;
    const xc = 2.5 * sin(u * PI);
    return abs(x - xc) < w ? 1 : 0;
  };
  const endMark = (x, z, px) => {
    if (d < 427.1) return 0;
    const r = hypot(x - 0, z + 427.2), w = max(0.3, px * 1.6);
    return abs(r - max(4, px * 7)) < w ? 1 : 0;
  };
  draw(g, { camera, objects, groundOpts: { pitches: true, trace: [{ fn: trail, color: PAL.trail }, { fn: endMark, color: PAL.trail }] }, skyOpts: {} });
}

// ------------------------------------------------------------------ b13: the last throw, into frame one
export function lastThrowShot(g, t) {
  const τ = t - S("b13");
  const tq = step12(τ);
  const rel = 0.6;
  const d = meterValue(t);
  const back = τ >= 2.1;
  const thrown = τ >= rel;
  const th = thrown ? thOfDist(d, back) : 0;
  const fl = thrown ? flyer(th, t) : null;
  // the kid: throw, then turn left with it to face where it comes back in, hands ready
  let pose;
  if (τ < rel + 0.5) pose = { pos: [0, 0, 0], yaw: PI, arms: { r: throwArm((tq - rel) / (tq < rel ? 0.6 : 0.5)) }, face: { mood: "focus" }, id: "kid" };
  else {
    const k = ease.inOut(seg(tq, rel + 0.5, 3.4));
    const yaw = PI + wrapPI(KID_FACE_IN - PI + TAU) * 0 + (TAU + KID_FACE_IN - PI) * k;   // turn left, PI -> 2PI - 0.7
    const ready = catchArms(0);
    const tr = throwArm(1);
    const arms = { r: { raise: lerp(tr.raise, ready.r.raise, k), swing: lerp(tr.swing, ready.r.swing, k), bend: lerp(tr.bend, ready.r.bend, k), fist: lerp(0.3, 0.1, k) }, l: { raise: lerp(0.15, ready.l.raise, k), swing: lerp(0.18, ready.l.swing, k), bend: lerp(0.2, ready.l.bend, k), fist: 0.1 } };
    pose = { pos: [0, 0, 0], yaw, arms, head: { pitch: 0.12 * k }, face: { mood: "focus", look: [0, 0.3 * k] }, id: "kid" };
    if (fl) pose.head.yaw = max(-0.9, min(0.9, wrapPI(yawTo([0, 0, 0], fl.p) - yaw)));
  }
  const objects = [kid(pose)];
  if (fl) objects.push(fl.obj);
  else objects.push(boomerang({ pos: kidHand(pose, "r"), R: frameFrom([0, 0, -1], [-0.97, 0.26, 0]), spin: 0, scale: 1.4 }));
  draw(g, { camera: chaseCam(th), objects });
}
