// The web shots (film time t in seconds; the spiral's progress is the meter: crossing k = kick k).
import { meterValue, S, E } from "./plan.js";
import { drawWebWorld, webSegments, beadSpheres, crossing, spiralAt, spiralDir, goldSky, seg, lerp, lerp3, ease, add3, sub3, mul3s, norm3, cross3, dot3, TAU, WEB, frameR, spokeAng } from "./world.js";
import { spider, spiderPoint, builderPose, SPIN } from "./spider.js";
import { fly } from "../../../../toolkits/pixel-space/kit/sdf-fly.js";
import { hash3 } from "../../../../toolkits/pixel-space/kit/sdf.js";

const { floor, sin, cos, max, min, abs } = Math;
const frac = (x) => x - floor(x);

/** The builder at progress P: pose, kick phase, and the silk tail from the last crossing to the spinnerets (via the kicking foot). */
export function builder(P, { scale = 0.16, extra = {}, kickOn = true } = {}) {
  const k = floor(P), u = frac(P);
  // the body walks to the next crossing after the kick's withdrawal (0.78-1)
  const walk = ease.io(seg(u, 0.78, 1));
  const pAt = k + walk;
  const kick = kickOn ? u : null;
  const pose = builderPose(pAt, { crossingAt: spiralAt, dirAt: (p) => spiralDir(p), scale, kick, extra: { kickSide: -1, ...extra } });
  // the reach target: the sticky line just behind the spinnerets, towards the hub side of the heading (spider space)
  pose.kickReach = [-1.02, -0.07, -0.26];
  const spin = spiderPoint(pose, "spin");
  const foot = spiderPoint(pose, "foot4");
  const last = crossing(k);
  const tail = [];
  if (kickOn && u > 0.38 && u < 0.78) tail.push({ a: last, b: foot, kind: "spiral", k: 99990 }, { a: foot, b: spin, kind: "spiral", k: 99991 });
  else tail.push({ a: last, b: spin, kind: "spiral", k: 99992 });
  return { pose, spin, foot, last, k, u, tail, contact: kickOn && u > 0.38 && u < 0.78 ? 1 : 0 };
}

const camLook = (pos, target, fov = 40, roll = 0) => ({ pos, target, fov, roll });

// ---------- b1: frame one, close on the kick ----------
/** Frame one (and the close): low and close on the builder, its back leg kicking the beaded line. */
export function frameOne(g, t) {
  const P = meterValue(t);
  const bd = builder(P);
  const body = spiderPoint(bd.pose, "body");
  const fwd = bd.pose.fwd;
  const side = cross3([0, 0, 1], fwd);           // towards the hub side (left of heading in the web plane)
  // camera: in front of the web, beside the head and a little below, looking back along the body to the kicking leg
  const drift = t * 0.01;
  const camPos = add3(add3(add3(body, mul3s(fwd, 0.44 - drift)), [0, 0, 0.36]), mul3s(side, -0.3));
  const target = add3(add3(body, mul3s(fwd, -0.02)), mul3s(side, 0.0));
  const camera = camLook(camPos, target, 44, -0.05);
  const segs = webSegments(P, { tail: bd.tail });
  const beads = beadSpheres(segs, body, 0.3, { flash: bd.contact, hot: [bd.foot, 0.03] });
  drawWebWorld(g, { camera, objects: [spider(bd.pose)], spheres: [beads], segs, silk: { skipBeadsNear: [body, 0.3], hot: [bd.foot, 0.03], beadFlash: bd.contact, glow: 1.1 } });
}

// ---------- the fly (b2, b14) ----------
const FLY_K = 61.4;                                   // where it hits: on the outer loop, left of the hub
export const FLY_AT = spiralAt(FLY_K);
const FLY_SCALE = 0.07;
/** The fly stuck on the line: body jerks, wings buzz in bursts; t = seconds since it hit. */
function stuckFly(tt, { id = "fly" } = {}) {
  const burst = (sin(tt * 2.3) > 0.1 ? 1 : 0.15) * (0.6 + 0.4 * sin(tt * 5.1));
  const jerk = 0.18 * sin(tt * 17) * burst;
  return fly({ pos: add3(FLY_AT, [0, 0, 0.012]), scale: FLY_SCALE, yaw: -1.2 + jerk * 0.4, pitch: 0.25 + jerk * 0.3, roll: 1.2 + jerk, flap: tt * 9 * burst, legs: 1, id });
}
/** The web with the fly's pull: spiral segments near the fly bow backward (z) by `amp`. */
function bowed(segs, amp) {
  if (amp === 0) return segs;
  const out = [];
  const pull = (p) => { const d = Math.hypot(p[0] - FLY_AT[0], p[1] - FLY_AT[1]); return [p[0], p[1], p[2] - amp * Math.exp(-(d * d) / 0.006)]; };
  for (const s of segs) {
    const da = Math.hypot(s.a[0] - FLY_AT[0], s.a[1] - FLY_AT[1]), db = Math.hypot(s.b[0] - FLY_AT[0], s.b[1] - FLY_AT[1]);
    if (min(da, db) > 0.25) { out.push(s); continue; }
    const n = 6;
    for (let i = 0; i < n; i++) out.push({ ...s, a: pull(lerp3(s.a, s.b, i / n)), b: pull(lerp3(s.a, s.b, (i + 1) / n)) });
  }
  return out;
}

/** b2: a fly blunders into the outer loops and sticks. */
export function flyHit(g, t) {
  const τ = t - S("b2");
  const P = meterValue(t);
  const hitT = 0.85;
  const objects = [];
  let bowAmp = 0;
  if (τ < hitT) {
    const u = τ / hitT;
    const p = add3(FLY_AT, [0.28 * (1 - u) ** 1.3, 0.2 * (1 - u) + 0.03 * sin(u * 9), 0.1 * (1 - u) + 0.012]);
    objects.push(fly({ pos: p, scale: FLY_SCALE, yaw: -2.4 + u * 1.1, pitch: 0.1, roll: 0.2 * sin(u * 12), flap: τ * 14, legs: u, id: "flyin" }));
  } else {
    const tt = τ - hitT;
    objects.push(stuckFly(tt));
    bowAmp = 0.03 * Math.exp(-tt * 2.2) * cos(tt * 14) + 0.008;
  }
  const push = ease.io(seg(τ, 0, 3));
  const camPos = add3(FLY_AT, [0.1 - 0.03 * push, -0.06, 0.3 - 0.07 * push]);
  const camera = camLook(camPos, add3(FLY_AT, [0.0, 0.01, 0]), 40, 0.04);
  const bd = builder(P);
  objects.push(spider({ ...bd.pose, castShadow: false }));
  const segs = bowed(webSegments(P, { tail: bd.tail }), bowAmp);
  const beads = beadSpheres(segs, FLY_AT, 0.18, { r: 0.0024 });
  drawWebWorld(g, { camera, objects, spheres: [beads], segs, silk: { skipBeadsNear: [FLY_AT, 0.18], glow: 1.1, hot: [FLY_AT, 0.05], beadFlash: τ > hitT ? Math.exp(-(τ - hitT) * 3) : 0 } });
}

/** b3: pull back to the whole web: bare spokes, only the outer loops beaded (the spiral is sticky), beads pulsing. */
export function wideWeb(g, t) {
  const τ = t - S("b3"), D = E("b3") - S("b3");
  const P = meterValue(t);
  const u = ease.inOut(seg(τ, 0, D * 0.75));
  const bd = builder(P);
  const body = spiderPoint(bd.pose, "body");
  const camPos = lerp3(add3(body, [0.05, -0.12, 0.6]), [0.05, -0.1, 3.1], u);
  const target = lerp3(body, [0, -0.02, 0], u);
  const camera = camLook(camPos, target, 42, 0.03 * (1 - u));
  const pulse = 0.5 + 0.5 * sin(τ * 5);
  const segs = bowed(webSegments(P, { tail: bd.tail }), 0.008).map((s) => (s.kind === "spiral" ? { ...s, glow: 1.25 + 0.5 * pulse * seg(τ, 0.8, 1.5) } : s.kind === "spoke" ? { ...s, glow: 0.8 } : s));
  drawWebWorld(g, { camera, objects: [spider({ ...bd.pose, castShadow: false }), stuckFly(t - S("b2") - 0.85)], segs, silk: { glow: 1.05 + 0.25 * u } });
}

/** b4: the front legs on the bare spokes; the camera keeps the kicking leg out of frame. */
export function spokeWalk(g, t) {
  const τ = t - S("b4");
  const P = meterValue(t);
  const bd = builder(P, { extra: { gait: { phase: τ * 1.6, amp: 0.7 } } });
  const head = spiderPoint(bd.pose, "head");
  const fwd = bd.pose.fwd, side = cross3([0, 0, 1], fwd);
  const camPos = add3(add3(add3(head, mul3s(fwd, 0.3 + 0.03 * τ)), [0, 0, 0.12]), mul3s(side, 0.05));
  const camera = camLook(camPos, add3(head, mul3s(fwd, 0.08)), 46, 0);
  // spokes near the front feet glow cooler and brighter: dry silk underfoot
  const segs = webSegments(P, { tail: bd.tail }).map((s) => {
    if (s.kind !== "spoke") return s;
    const th = Math.atan2(s.b[1], s.b[0]);
    const hth = Math.atan2(head[1], head[0]);
    const dth = Math.abs(((th - hth + 3 * Math.PI) % (2 * Math.PI)) - Math.PI);
    return dth < 0.35 ? { ...s, glow: 2.2, color: [1.0, 0.95, 0.82] } : s;
  });
  const beads = beadSpheres(segs, head, 0.3, {});
  drawWebWorld(g, { camera, objects: [spider({ ...bd.pose, castShadow: false })], spheres: [beads], segs, silk: { skipBeadsNear: [head, 0.3], glow: 1.1 } });
}

export let KSIDE = 0.15;
export const setKside = (v) => { KSIDE = v; };
/** b5: close on the back leg: reach, snag the beaded line, press it, pull out lengthwise. */
export function kickClose(g, t) {
  const τ = t - S("b5");
  const P = meterValue(t);
  const bd = builder(P);
  const fwd = bd.pose.fwd, side = cross3([0, 0, 1], fwd);
  const mid = lerp3(bd.spin, spiderPoint({ ...bd.pose, kick: 0.55 }, "foot4"), 0.5);
  const camPos = add3(add3(add3(mid, mul3s(fwd, -0.01 - 0.008 * τ)), [0, 0, 0.3]), mul3s(side, KSIDE));
  const camera = camLook(camPos, mid, 46, 0.1);
  const segs = webSegments(P, { tail: bd.tail });
  const beads = beadSpheres(segs, mid, 0.25, { flash: bd.contact, hot: [bd.foot, 0.025], r: 0.0024 });
  drawWebWorld(g, { camera, objects: [spider(bd.pose)], spheres: [beads], segs, silk: { skipBeadsNear: [mid, 0.25], hot: [bd.foot, 0.025], beadFlash: bd.contact, glow: 1.15 } });
}

/** b6: time-lapse: the spider runs the spiral round and round, loops filling in (it strobes at 12 fps). */
export function timeLapse(g, t) {
  const τ = t - S("b6"), D = E("b6") - S("b6");
  const ts = S("b6") + Math.floor(τ * 12) / 12;
  const P = meterValue(ts);
  const bd = builder(P, { kickOn: true });
  const u = ease.inOut(seg(τ, 0, D));
  const az = lerp(-0.28, 0.2, u);
  const camPos = [2.55 * sin(az), -0.15 + 0.2 * u, 2.55 * cos(az)];
  const camera = camLook(camPos, [0, -0.04, 0], 44, 0.04 * sin(u * 3));
  const segs = webSegments(P, { tail: bd.tail }).map((s) => (s.kind === "spiral" && s.k > P - 50 ? { ...s, glow: 1.9 } : s));
  drawWebWorld(g, { camera, objects: [spider({ ...bd.pose, castShadow: false }), stuckFly(t - S("b2") - 0.85)], segs, silk: { glow: 1.1, hot: [bd.last, 0.12], beadFlash: 0.8 } });
}

/** b10: the number: the last loops close, the finished web glows; the spider settles at the hub. */
export function numberWeb(g, t) {
  const τ = t - S("b10"), D = E("b10") - S("b10");
  const P = meterValue(t);
  const done = P >= 1499.5;
  const objects = [stuckFly(t - S("b2") - 0.85)];
  let segs;
  if (!done) {
    const bd = builder(P);
    objects.push(spider({ ...bd.pose, castShadow: false }));
    segs = webSegments(P, { tail: bd.tail });
  } else {
    const w = ease.io(seg(τ, 0.7, 1.8));
    const endP = spiralAt(1500);
    const hubPose = { pos: lerp3(add3(endP, [0, 0, 0.024]), [0, 0.05, 0.024], w), fwd: norm3(lerp3(spiralDir(1499.9), [0, -1, 0], w)), up: [0, 0, 1], scale: 0.16, gait: { phase: τ * 2, amp: w > 0 && w < 1 ? 0.8 : 0 } };
    objects.push(spider({ ...hubPose, castShadow: false }));
    segs = webSegments(1500);
  }
  // the light sweep: beads flash in a wave from the rim to the hub when the count lands
  const wave = seg(τ, 0.6, 1.8);
  const r0 = 1.0 - wave * 0.8;
  segs = segs.map((s) => {
    if (s.kind !== "spiral") return s;
    const r = Math.hypot(s.a[0], s.a[1]);
    return { ...s, glow: 1.2 + (wave > 0 && wave < 1 ? 1.6 * Math.exp(-((r - r0) ** 2) / 0.004) : 0) };
  });
  const u = ease.inOut(seg(τ, 0, D));
  const camPos = [0.25 - 0.3 * u, -0.3 + 0.2 * u, lerp(2.2, 3.3, ease.out(seg(τ, 0, 2.2)))];
  const camera = camLook(camPos, [0, 0, 0], 42, -0.03 + 0.05 * u);
  drawWebWorld(g, { camera, objects, segs, silk: { glow: 1.15 + 0.3 * seg(τ, 0.6, 1.2) }, bloomK: 0.55 });
}

/** b13: at the hub in the last gold light, rim-lit, the finished web around. */
export function hubClose(g, t) {
  const τ = t - S("b13"), D = E("b13") - S("b13");
  const pose = { pos: [0, 0.05, 0.024], fwd: [0, -1, 0], up: [0, 0, 1], scale: 0.16, eye: { blink: τ > 2.2 && τ < 2.35 ? 1 : 0 } };
  const body = spiderPoint(pose, "body");
  const u = ease.inOut(seg(τ, 0, D));
  const az = lerp(0.55, 0.15, u);
  const camPos = add3(body, [0.42 * sin(az), -0.28 + 0.06 * u, 0.42 * cos(az)]);
  const camera = camLook(camPos, add3(body, [0, -0.02, 0]), 42, -0.08);
  const segs = webSegments(1500);
  const beads = beadSpheres(segs, body, 0.32, {});
  drawWebWorld(g, { camera, objects: [spider(pose)], spheres: [beads], segs, silk: { skipBeadsNear: [body, 0.32], glow: 1.2 } });
}

/** b14: the stuck fly struggles in the foreground; the spider walks up the spoke towards it. */
export function flyApproach(g, t) {
  const τ = t - S("b14"), D = E("b14") - S("b14");
  const dir = norm3([FLY_AT[0], FLY_AT[1], 0]);
  const stop = sub3(FLY_AT, mul3s(dir, 0.19));
  const w = ease.io(seg(τ, 0.1, D - 0.9));
  const pos = add3(lerp3(sub3(FLY_AT, mul3s(dir, 0.62)), stop, w), [0, 0, 0.024]);
  const pose = { pos, fwd: dir, up: [0, 0, 1], scale: 0.16, gait: { phase: τ * 2.2, amp: w < 1 ? 0.9 : 0 }, eye: { wide: seg(τ, D - 1.2, D - 0.8) } };
  // the camera rolled so the spoke runs up the frame: the fly low and near, the spider coming down towards it
  const target = sub3(FLY_AT, mul3s(dir, 0.03));
  const camPos = add3(target, [0.05, -0.04, 0.56 - 0.05 * ease.io(seg(τ, 0, D))]);
  const camera = camLook(camPos, target, 44, -Math.PI / 2 + 0.12);
  const segs = bowed(webSegments(1500), 0.008 + 0.006 * sin(τ * 15));
  const beads = beadSpheres(segs, FLY_AT, 0.16, { r: 0.0024 });
  drawWebWorld(g, { camera, objects: [stuckFly(t - S("b2") - 0.85), spider({ ...pose, castShadow: false })], spheres: [beads], segs, silk: { skipBeadsNear: [FLY_AT, 0.16], glow: 1.15 } });
}
