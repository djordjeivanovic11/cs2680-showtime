'use strict';
// Every frame is a pure function of t. Scenes look up their beat by name.
const C = require('./core');
const L = require('./lib');
const { B, beatAt } = require('./beats');
const { PAL, BM } = C;
const { add, sub, mul, dot, cross, len, norm, lerp3, mix, sat, clamp, ease, easeIO, easeOut, easeIn, ramp,
  mApply, rotY, boomBasis, boomObj, TIP1, ELBOW, robotPose, robotObj, robotToWorld, arrowObj, rodObj, arcObj, M3 } = L;
const UP = [0, 1, 0];
const TAU = Math.PI * 2;
const TIPR = Math.hypot(TIP1[0], TIP1[2]);
const GLOW = PAL.glow, HOT = PAL.glowHot;

const camLerp = (A, Bc, k) => ({ pos: lerp3(A.pos, Bc.pos, k), target: lerp3(A.target, Bc.target, k), fov: mix(A.fov, Bc.fov, k), roll: mix(A.roll || 0, Bc.roll || 0, k) });
const headingOf = th => [-Math.sin(th), 0, -Math.cos(th)];        // circle heading (starts -z, turns left)
const leftOf = h => norm(cross(UP, h));

// =====================================================================================
// Robot throw + catch sequence (robot at origin). s = seconds since sequence start.
// =====================================================================================
const TS = { rel: 0.992, FT: 3.7, R: 5.0, H: 2.4, thEnd: 1.5 * Math.PI, Yc: Math.PI / 2, kd: 0.09 };
TS.sc = TS.rel + TS.FT;
function armThrow(s) {
  if (s < 0.75) { const k = easeIO(s / 0.75); return { aR: mix(1.0, 3.75, k), bR: mix(0.5, 1.15, k), gR: 0.22 }; }
  if (s < 1.05) { const k = easeIn((s - 0.75) / 0.3); return { aR: mix(3.75, 1.0, k), bR: mix(1.15, 0.1, k), gR: 0.22 }; }
  const r1 = { aR: 0.35, bR: 0.3, gR: 0.15 };
  if (s < 2.2) { const k = easeIO((s - 1.05) / 1.15); return { aR: mix(1.0, r1.aR, k), bR: mix(0.1, r1.bR, k), gR: mix(0.22, r1.gR, k) }; }
  const k = easeIO((s - (TS.sc - 1.4)) / 1.1);
  return { aR: mix(r1.aR, 1.35, k), bR: mix(r1.bR, 0.2, k), gR: mix(r1.gR, 0.05, k) };
}
function throwYaw(s) { return TS.Yc * easeIO((s - 1.9) / (TS.sc - 0.45 - 1.9)); }
function throwBob(s) {
  let b = 0;
  if (s < 1.2) b -= 0.02 * Math.sin(Math.PI * sat(s / 1.2));          // crouch into throw
  const sh = s - TS.sc - 0.15;                                          // happy hops after catch
  if (sh > 0 && sh < 1.0) b += 0.06 * Math.abs(Math.sin(sh * Math.PI * 2.5)) * (1 - sh);
  return b;
}
function throwArmPose(s, extra = {}) {
  const a = armThrow(s);
  return robotPose(Object.assign({ aR: a.aR, bR: a.bR, gR: a.gR, aL: 0.25 + 0.1 * Math.sin(s * 2), bL: 0.3, gL: 0.2, bob: throwBob(s) }, extra));
}
function heldBoom(pose, yaw, rp) {
  const R = rotY(yaw);
  const Hh = robotToWorld(rp, yaw, pose, pose.rH);
  const F = mApply(R, pose.rF);
  const a = mApply(R, [0, 0, -1]), n = mApply(R, [-1, 0, 0]), c = cross(a, n);
  const phi = Math.atan2(-TIP1[2], -TIP1[0]) - Math.atan2(dot(F, c), dot(F, a));
  const m = boomBasis(a, n, phi);
  const pos = sub(add(Hh, mApply(R, [0.075, 0, 0])), mApply(m, TIP1));
  return { pos, m, phi };
}
const RP0 = [0, 0, 0];
const THROW = (() => {
  const p0 = throwArmPose(TS.rel);
  const h0 = heldBoom(p0, 0, RP0);
  const yawC = throwYaw(TS.sc), poseC = throwArmPose(TS.sc);
  const Hc = robotToWorld(RP0, yawC, poseC, poseC.rH);
  const fC = mApply(rotY(yawC), [0, 0, -1]);
  const hEnd = headingOf(TS.thEnd), cEnd = cross(hEnd, UP);
  const phiFinal = Math.atan2(dot(fC, hEnd), dot(fC, cEnd));
  const FT = TS.FT, kd = TS.kd;
  const denom = 0.7 * FT + 0.4 * kd;
  const k = Math.round((TAU * 4.2 * denom - phiFinal + h0.phi) / TAU);
  const w0 = (phiFinal + TAU * k - h0.phi) / denom;
  const phiC = h0.phi + 0.7 * w0 * FT;
  const mC = boomBasis(hEnd, UP, phiC);
  const Pc = add(sub(Hc, mApply(mC, ELBOW)), [0, 0.056, 0]);
  return { P0: h0.pos, phiR: h0.phi, w0, phiC, phiFinal, Pc, hEnd };
})();
function circlePt(P0, R, th) { return [P0[0] + R * (Math.cos(th) - 1), P0[1], P0[2] - R * Math.sin(th)]; }
function throwFlight(s) {
  const T = THROW, FT = TS.FT;
  if (s <= TS.rel) { const p = throwArmPose(s); const h = heldBoom(p, throwYaw(s), RP0); return { pos: h.pos, m: h.m, state: 'held', u: 0 }; }
  if (s < TS.sc) {
    const tau = s - TS.rel, u = tau / FT;
    const g = 1 - Math.pow(1 - u, 1.7);
    const th = TS.thEnd * g;
    const cp = circlePt(T.P0, TS.R, th), ce = circlePt(T.P0, TS.R, TS.thEnd);
    const sm = u * u * (3 - 2 * u);
    let pos = add(cp, mul(sub(T.Pc, ce), sm));
    pos[1] += TS.H * Math.sin(Math.PI * u) * (1 - 0.25 * u);
    const h = headingOf(th);
    const lam = (Math.PI / 2) * Math.pow(u, 1.3);
    const n = add(mul(leftOf(h), Math.cos(lam)), mul(UP, Math.sin(lam)));
    const phi = T.phiR + T.w0 * (tau - 0.3 * tau * tau / FT);
    return { pos, m: boomBasis(h, n, phi), state: 'fly', u, th };
  }
  const t2 = s - TS.sc;
  const phi = T.phiC + 0.4 * T.w0 * TS.kd * (1 - Math.exp(-t2 / TS.kd));
  const m = boomBasis(T.hEnd, UP, phi);
  const pose = throwArmPose(s), yaw = throwYaw(s);
  const Hh = robotToWorld(RP0, yaw, pose, pose.rH);
  return { pos: add(sub(Hh, mApply(m, ELBOW)), [0, 0.056, 0]), m, state: 'caught', u: 1 };
}
function lookAngles(from, yawBody, target) {
  const d = sub(target, from);
  const ang = Math.atan2(-d[0], -d[2]);       // yaw that faces d
  let yaw = ang - yawBody; yaw = Math.atan2(Math.sin(yaw), Math.cos(yaw));
  const pitch = Math.atan2(d[1], Math.hypot(d[0], d[2]));
  return { yaw: clamp(yaw, -1.3, 1.3), pitch: clamp(pitch, -0.5, 0.75) };
}
function throwRobot(s, boomPos) {
  const yaw = throwYaw(s);
  const headW = robotToWorld(RP0, yaw, { bob: throwBob(s) }, [0, 0.93, 0]);
  const la = lookAngles(headW, yaw, boomPos);
  const sh = s - TS.sc;
  const happy = sat((sh + 0.05) / 0.2) * (1 - sat((sh - 3.5) / 0.3));
  const wide = sat((s - 1.4) / 0.3) * (1 - sat((s - 2.6) / 0.4)) * 0.8;
  const blinkT = (s * 1.0) % 2.7; const blink = happy > 0.5 ? 0 : (blinkT < 0.12 ? Math.sin(blinkT / 0.12 * Math.PI) : 0);
  const pose = throwArmPose(s, { yaw: la.yaw * 0.85, pitch: la.pitch * 0.8, happy, wide, blink, chest: 0.5 + 0.5 * Math.sin(s * 4) });
  return { obj: robotObj(RP0, yaw, pose), yaw, pose };
}
function counterThrow(s) { // max distance of throw boomerang from hand-off point so far
  if (s <= TS.rel) return 0;
  let mx = 0; const end = Math.min(s, TS.sc);
  for (let q = TS.rel; q <= end; q += 0.05) { const f = throwFlight(q); mx = Math.max(mx, Math.hypot(f.pos[0] - THROW.P0[0], f.pos[2] - THROW.P0[2])); }
  return mx;
}

// =====================================================================================
// Hook: free flight in the sky, away from camera and back past it
// =====================================================================================
const HK = { P0: [0.35, 1.45, 3.3], D: 7.5 };
function hookPos(t) {
  const sp = 0.985 * t / B('hook').dur;
  const al = mix(-0.25, 1.45, sp);
  const rho = HK.D * Math.sin(Math.PI * sp);
  return [HK.P0[0] - rho * Math.sin(al), HK.P0[1] + 1.7 * Math.sin(Math.PI * Math.min(sp, 1)), HK.P0[2] - rho * Math.cos(al)];
}
function hookFlight(t) {
  const pos = hookPos(t);
  const h = norm(sub(hookPos(t + 0.01), pos)); h[1] = 0;
  const hh = norm(h);
  const lam = 1.05 + 0.2 * Math.sin(t);
  const n = add(mul(leftOf(hh), Math.cos(lam)), mul(UP, Math.sin(lam)));
  return { pos, m: boomBasis(hh, n, 1.3 + TAU * 3.4 * t) };
}

// =====================================================================================
// Studio flight (beats spin..gyro): straight then turning, with slow motion
// =====================================================================================
const SV = 6.0, SW = Math.SQRT2 * SV / TIPR, S0 = [0, 3.0, 0];
function studioRate(t) {
  const tf = B('topfast'), gy = B('gyro');
  if (t < tf.t0) return 1;
  if (t < gy.t0) return mix(1, 0.16, easeIO((t - tf.t0) / 0.8));
  return mix(0.16, 0.42, easeIO((t - gy.t0) / 1.0));
}
function studioYawRate(t) { const gy = B('gyro'); return 1.7 * easeIO((t - gy.t0 - 0.7) / 1.0); }
function studio(t, wantHist) {
  const t0 = B('spin').t0; const dt = 1 / 240;
  let tau = 0, psi = 0, x = S0[0], z = S0[2];
  const hist = [];
  let lastH = -1;
  const steps = Math.max(0, Math.floor((t - t0) / dt));
  for (let i = 0; i < steps; i++) {
    const tt = t0 + i * dt, r = studioRate(tt);
    const dtau = r * dt;
    psi += studioYawRate(tt) * dtau;
    x += -Math.sin(psi) * SV * dtau; z += -Math.cos(psi) * SV * dtau;
    tau += dtau;
    if (wantHist && Math.floor(tau / 0.02) !== lastH) { lastH = Math.floor(tau / 0.02); hist.push([x, S0[1], z, tau]); }
  }
  const rem = (t - t0) - steps * dt;
  if (rem > 0) { const r = studioRate(t); tau += r * rem; x += -Math.sin(psi) * SV * r * rem; z += -Math.cos(psi) * SV * r * rem; }
  const h = headingOf(psi);
  const n = leftOf(h);
  const phi = SW * tau + 0.4;
  return { pos: [x, S0[1], z], h, n, phi, m: boomBasis(h, n, phi), tau, psi, hist };
}

// =====================================================================================
// Record flight (beats record + catch): long loop, 238 m at the far point
// =====================================================================================
const RC = (() => {
  const Ttot = B('record').dur + 3.0;
  const th0 = -0.75, thSpan = 1.8 * Math.PI, Wx = 0.21, Dz = 1.0;
  const E = th => [Wx * Math.sin(th), -Dz * (1 - Math.cos(th))];
  const g = u => 1 - Math.pow(1 - u, 1.8);
  const e0 = E(th0), eEnd = E(th0 + thSpan);
  const F = u => { const e = E(th0 + thSpan * g(u)), s = u * u * (3 - 2 * u); return [e[0] - e0[0] - (eEnd[0] - e0[0]) * s, e[1] - e0[1] - (eEnd[1] - e0[1]) * s]; };
  // initial heading (local) -> rotate so it points to world -z
  const d0 = norm([Wx * Math.cos(th0), 0, -Dz * Math.sin(th0)]);
  const rot = Math.atan2(-d0[0], -d0[2]) * -1; // angle to rotate local frame so d0 -> -z
  let mx = 0, umx = 0;
  for (let i = 0; i <= 4000; i++) { const u = i / 4000, f = F(u); const d = Math.hypot(f[0], f[1]); if (d > mx) { mx = d; umx = u; } }
  return { Ttot, th0, thSpan, Wx, Dz, E, g, F, rot, scale: 238 / mx, umx, maxF: mx };
})();
function recRot(v) { const c = Math.cos(RC.rot), s = Math.sin(RC.rot); return [v[0] * c + v[2] * s, v[1], -v[0] * s + v[2] * c]; }
const REC_RP = [0, 0, 0];
const REC = (() => {
  // where the record flight ends: robot (facing the incoming boomerang) holds out its hand
  const thE = RC.th0 + RC.thSpan;
  const hE = norm(recRot([RC.Wx * Math.cos(thE), 0, -RC.Dz * Math.sin(thE)]));
  const yawC = Math.atan2(-hE[0], -hE[2]) + Math.PI;  // face against the arrival heading
  return { hE, yawC };
})();
function recStartPos() { return [REC_RP[0] + 0.3, 1.25, REC_RP[2] - 0.5]; }
function recordCatchPose(sc) { // sc = seconds relative to catch moment
  const k = easeIO((sc + 1.6) / 1.2);
  const hop = sc > 0.15 && sc < 1.15 ? 0.06 * Math.abs(Math.sin((sc - 0.15) * Math.PI * 2.5)) * (1.15 - sc) : 0;
  return { aR: mix(0.35, 1.35, k), bR: mix(0.3, 0.2, k), gR: mix(0.15, 0.05, k), aL: 0.25, bL: 0.3, gL: 0.2, bob: hop };
}
const REC_CATCH_T = () => B('record').t0 + RC.Ttot;
function recordFlight(t) {
  const tr = t - B('record').t0, T = RC.Ttot;
  const P0 = recStartPos();
  const poseC = robotPose(recordCatchPose(0));
  const Hc = robotToWorld(REC_RP, REC.yawC, poseC, poseC.rH);
  const fC = mApply(rotY(REC.yawC), [0, 0, -1]);
  const hE = REC.hE, cE = cross(hE, UP);
  const phiFinal = Math.atan2(dot(fC, hE), dot(fC, cE));
  const kd = 0.09, denom = 0.7 * T + 0.4 * kd;
  const w0 = TAU * 4.0;
  const phi0 = phiFinal - w0 * denom;
  const phiC = phi0 + 0.7 * w0 * T;
  const mC = boomBasis(hE, UP, phiC);
  const Pc = add(sub(Hc, mApply(mC, ELBOW)), [0, 0.056, 0]);
  if (tr < T) {
    const u = sat(tr / T);
    const f = RC.F(u);
    const lp = recRot([f[0] * RC.scale, 0, f[1] * RC.scale]);
    const sm = u * u * (3 - 2 * u);
    const pos = [P0[0] + lp[0] + (Pc[0] - P0[0]) * sm, P0[1] + (Pc[1] - P0[1]) * sm + 14 * Math.pow(Math.sin(Math.PI * u), 0.8) * (1 - 0.3 * u), P0[2] + lp[2] + (Pc[2] - P0[2]) * sm];
    const th = RC.th0 + RC.thSpan * RC.g(u);
    const h = norm(recRot([RC.Wx * Math.cos(th), 0, -RC.Dz * Math.sin(th)]));
    const lam = 0.15 + (Math.PI / 2 - 0.15) * Math.pow(u, 1.6);
    const n = add(mul(leftOf(h), Math.cos(lam)), mul(UP, Math.sin(lam)));
    const phi = phi0 + w0 * (tr - 0.3 * tr * tr / T);
    const dist = Math.hypot(f[0], f[1]) * RC.scale;
    return { pos, m: boomBasis(h, n, phi), h, n, u, dist, state: 'fly' };
  }
  const t2 = tr - T;
  const phi = phiC + 0.4 * w0 * kd * (1 - Math.exp(-t2 / kd));
  const m = boomBasis(hE, UP, phi);
  const pose = robotPose(recordCatchPose(t2));
  const Hh = robotToWorld(REC_RP, REC.yawC, pose, pose.rH);
  return { pos: add(sub(Hh, mApply(m, ELBOW)), [0, 0.056, 0]), m, u: 1, dist: 0, state: 'caught' };
}
function recordCounter(t) {
  const tr = t - B('record').t0; if (tr <= 0) return 0;
  const u = sat(tr / RC.Ttot);
  if (u >= RC.umx) return 238;
  const f = RC.F(u); return Math.hypot(f[0], f[1]) * RC.scale;
}

// =====================================================================================
// counter: the farthest any boomerang has flown so far in the film (lands on 238)
// =====================================================================================
function counterValue(t) {
  let v = 0;
  const hk = B('hook');
  { const end = Math.min(t, hk.t1); for (let q = 0; q <= end; q += 0.05) { const p = hookFlight(q).pos; v = Math.max(v, Math.hypot(p[0] - HK.P0[0], p[2] - HK.P0[2])); } }
  const th = B('throw'); if (t > th.t0) v = Math.max(v, counterThrow(t - th.t0 + THROW_OFFSET));
  const sp = B('spin'); if (t > sp.t0) { const st = studio(Math.min(t, B('circle').t0)); v = Math.max(v, SV * st.tau); }
  v = Math.max(v, recordCounter(t));
  return Math.min(238, Math.floor(v + 1e-6));
}
const THROW_OFFSET = 0.25; // throw beat starts slightly into the wind-up

// =====================================================================================
// shared bits
// =====================================================================================
function trailPoints(pts, col, n0, size = 1, glow = 0.7) {
  const out = []; const N = pts.length;
  for (let i = 0; i < N; i++) { const p = pts[i]; const a = n0 ? Math.pow((i + 1) / N, n0) : 1; out.push([p[0], p[1], p[2], col[0], col[1], col[2], a, size, glow]); }
  return out;
}
function airStreaks(sc, center, h, tau, count, spread, speed, seed = 5) {
  // short streaks of moving air drifting backwards past a flying object
  const side = leftOf(h);
  for (let i = 0; i < count; i++) {
    const r1 = C.hash1(i * 13 + seed), r2 = C.hash1(i * 7 + seed * 3), r3 = C.hash1(i * 31 + seed * 11);
    const span = 6;
    const along = span / 2 - ((r1 * span + tau * speed * (0.8 + 0.4 * r3)) % span);
    const off = add(mul(UP, (r2 - 0.5) * spread * 1.4), mul(side, (r3 - 0.5) * spread * 2 + 0.25));
    const base = add(center, add(mul(h, along), off));
    const L = 0.35;
    if (!sc.lines) sc.lines = [];
    sc.lines.push({ pts: [base, add(base, mul(h, -L))], col: [1.0, 0.94, 0.8], a0: 0.6, a1: 0.0, glow: 0.12 });
  }
}
function captionAlpha(t, b) {
  const lt = t - b.t0;
  const a = b.name === 'hook' ? 1 : sat(lt / 0.25);
  return a * (1 - sat((lt - (b.dur - 0.18)) / 0.18));
}
function base(t, opts) {
  const sc = L.envBase(t, opts);
  sc.objects.push(...L.mesas());
  return sc;
}

// =====================================================================================
// SCENES
// =====================================================================================
const SCENES = {};

SCENES.hook = (t, lt, u) => {
  const sc = base(t, { sunAz: -0.45, sunEl: 0.2, shafts: 0.85, fog: 0.007 });
  const f = hookFlight(lt);
  sc.objects.push(boomObj(f.pos, f.m));
  sc.objects.push(...L.tufts([-2, 0, -3], 12, 22, 11, [0.9, 0, 5.4, 4.5]));
  const camA = { pos: [0.9, 1.15, 5.4], target: [-1.6, 2.2, -2.5], fov: 56 };
  const k = 0.5 + 0.2 * Math.sin(Math.PI * u);
  const tgt = lerp3(camA.target, f.pos, k);
  sc.cam = { pos: add(camA.pos, [-0.2 * u, 0.1 * u, 0.2 * u]), target: tgt, fov: camA.fov - 6 * Math.sin(Math.PI * u), roll: 0.03 * Math.sin(lt * 0.8) };
  // short motion trail behind the boomerang
  const tr = [];
  for (let i = 0; i <= 30; i++) { const q = lt - i * 0.012; if (q < 0) break; tr.push(hookFlight(q).pos); }
  if (tr.length > 1) sc.lines = [{ pts: tr.reverse(), col: [1, 0.92, 0.75], a0: 0, a1: 0.7, glow: 0.3 }];
  sc.points.push(...L.dust(t, [-1, 1.6, 2], 4, 70, 2));
  return sc;
};

SCENES.throw = (t, lt, u) => {
  const s = lt + THROW_OFFSET;
  const sc = base(t, { sunAz: -1.2, sunEl: 0.28, fog: 0.006 });
  const f = throwFlight(s);
  const rb = throwRobot(s, f.pos);
  sc.objects.push(rb.obj, boomObj(f.pos, f.m));
  sc.objects.push(...L.tufts([-3, 0, -2], 12, 34, 4, [0, 0, 0, 1.2]));
  // camera: over-the-shoulder, drifting left to follow the loop, then settling on the catch
  const A = { pos: [1.4, 1.35, 2.2], target: [-1.3, 1.25, -3.1], fov: 56 };
  const Bc = { pos: [0.6, 1.6, 3.2], target: [-3.0, 2.0, -1.8], fov: 60 };
  const Cc = { pos: [-1.6, 1.15, -1.5], target: [-0.1, 0.8, 0.0], fov: 50 };
  let cam = camLerp(A, Bc, easeIO((s - 1.0) / 1.6));
  cam = camLerp(cam, Cc, easeIO((s - 3.4) / 1.4));
  if (f.state === 'fly') { const k = Math.sin(Math.PI * Math.min(1, f.u * 1.15)); cam.target = lerp3(cam.target, f.pos, 0.92 * k); cam.fov -= 22 * k; }
  sc.cam = cam;
  if (f.state === 'fly') {
    const tr = []; for (let i = 0; i <= 40; i++) { const q = s - i * 0.02; if (q < TS.rel) break; tr.push(throwFlight(q).pos); }
    if (tr.length > 1) sc.lines = [{ pts: tr.reverse(), col: [1, 0.92, 0.75], a0: 0, a1: 0.8, glow: 0.3 }];
  }
  sc.points.push(...L.dust(t, [-1, 1.2, -1], 3.5, 60, 4));
  return sc;
};

// ---- studio: hovering boomerang, cut reveals aerofoil ----
const HV = [0, 3.0, 0];
const ARM_DIR_W = [0, 0, 1];
const PHI_CUT = Math.atan2(-BM.A1.uz, -BM.A1.ux);
const CUT_H = 0.55;
const CUT_L = [BM.A1.ax + BM.A1.dx * CUT_H, 0, BM.A1.az + BM.A1.dz * CUT_H];
function hoverBoom(lt, tilt) {
  // spinning slowly, easing to a stop with arm 1 pointing to +z; tilted toward the camera
  const stopT = 1.5;
  const k = easeOut(lt / stopT);
  const phi = PHI_CUT - 1.6 * (1 - k);
  const bob = 0.01 * Math.sin(lt * 2.2);
  const n = norm(add(UP, mul(norm([-0.8, 0, 0.6]), 0.75 * tilt)));
  const m0 = boomBasis([0, 0, -1], UP, phi);
  // rotate the flat pose so its normal becomes n (rotation about axis UP x n)
  const ax = cross(UP, n), s = len(ax), c = dot(UP, n);
  let m = m0;
  if (s > 1e-6) {
    const k3 = mul(ax, 1 / s);
    const rot = v => add(add(mul(v, c), mul(cross(k3, v), s)), mul(k3, dot(k3, v) * (1 - c)));
    m = M3(rot([m0[0], m0[1], m0[2]]), rot([m0[3], m0[4], m0[5]]), rot([m0[6], m0[7], m0[8]]));
  }
  return { pos: [HV[0], HV[1] + bob, HV[2]], m };
}
function wingCam(lt) {
  const az = mix(-1.0, -0.35, easeIO(lt / 4.0)), el = mix(0.3, 0.15, easeIO(lt / 4)), R = mix(1.3, 0.8, easeIO(lt / 3.6));
  const tgt = [HV[0] + 0.05, HV[1] - 0.01, HV[2] + 0.05];
  return { pos: [tgt[0] + R * Math.sin(az) * Math.cos(el), tgt[1] + R * Math.sin(el), tgt[2] + R * Math.cos(az) * Math.cos(el)], target: tgt, fov: 40 };
}
SCENES.wing = (t, lt, u) => {
  const sc = base(t, { sunAz: 0.9, sunEl: 0.55, fog: 0.006 });
  const hb = hoverBoom(lt, 1);
  const cutT = 1.9;
  const opts = {};
  if (lt > cutT) {
    const k = easeIn((lt - cutT) / 1.6);
    opts.cut = [CUT_L[0], 0, CUT_L[2], BM.A1.ux, 0, BM.A1.uz];
    opts.piece = [BM.A1.ux * (0.02 + 0.5 * k), -1.8 * k * k, BM.A1.uz * (0.02 + 0.5 * k)];
  }
  sc.objects.push(boomObj(hb.pos, hb.m, opts));
  // a glowing scan line sweeps across the arm right before the cut
  if (lt > 1.3 && lt < cutT + 0.15) {
    const mW = add(hb.pos, mApply(hb.m, CUT_L));
    const perp = mApply(hb.m, [BM.A1.px, 0, BM.A1.pz]);
    const k = sat((lt - 1.3) / 0.6);
    const a = add(mW, add(mul(perp, -0.06), [0, 0.03 - 0.06 * k, 0]));
    const b = add(mW, add(mul(perp, 0.06), [0, 0.03 - 0.06 * k, 0]));
    sc.objects.push(rodObj(a, b, 0.0022, HOT));
  }
  sc.cam = wingCam(lt);
  sc.points.push(...L.dust(t, HV, 1.2, 40, 6));
  return sc;
};

SCENES.lift = (t, lt, u) => {
  const sc = base(t, { sunAz: 0.9, sunEl: 0.55, fog: 0.006 });
  sc.bloom = 0.8;
  const hb = hoverBoom(4 + lt, 1 - easeIO(lt / 1.3));
  const opts = { cut: [CUT_L[0], 0, CUT_L[2], BM.A1.ux, 0, BM.A1.uz] };
  sc.objects.push(boomObj(hb.pos, hb.m, opts));
  const mW = add(hb.pos, mApply(hb.m, CUT_L));
  const armW = mApply(hb.m, [BM.A1.ux, 0, BM.A1.uz]);
  const perp = mApply(hb.m, [BM.A1.px, 0, BM.A1.pz]);
  // camera swings round to look straight at the cut face
  const A = wingCam(4.0);
  const Bc = { pos: add(mW, add(mul(armW, 0.26), [0, 0.006, 0])), target: add(mW, [0, 0.036, 0]), fov: 34 };
  sc.cam = camLerp(A, Bc, easeIO(lt / 1.3));
  // airflow over the aerofoil (local u along chord, v up)
  const w = BM.w0 + (BM.w1 - BM.w0) * CUT_H, Tk = BM.T * (1 - 0.25 * CUT_H);
  const thickAt = uu => { const s = (w - uu) / (2 * w); if (s < 0 || s > 1) return 0; return 0.002 + Tk * Math.pow(s, 0.45) * Math.pow(1 - s, 1.3) / 0.369; };
  const v1 = 0.07, v2 = 0.14, tFast = 2.4;
  // integral of speed: v1 until tFast, eased ramp to v2 over 0.6 s
  const ramp06 = x => { const k = sat(x / 0.6); return 0.6 * (k * k * k - k * k * k * k / 2) * 2; };
  const dist = lt < tFast ? v1 * lt : v1 * tFast + v1 * (lt - tFast) + (v2 - v1) * (Math.min(lt - tFast, 0.6) * 0 + ramp06(lt - tFast) + Math.max(0, lt - tFast - 0.6));
  const speed = lt < tFast ? v1 : mix(v1, v2, easeIO((lt - tFast) / 0.6));
  const flowA = sat((lt - 0.7) / 0.5);
  const span = 0.11, nLines = 11;
  const yoff = -BM.yoff;
  sc.lines = [];
  for (let li = 0; li < nLines; li++) {
    const v0 = -0.026 + li * 0.0068;
    const top = v0 > 0.0;
    const spd = top ? 1.3 : 0.85;
    for (let pi = 0; pi < 4; pi++) {
      const ph = (pi + 0.6 * C.hash1(li * 17 + pi * 5)) * span / 4;
      const head = span / 2 - ((ph + dist * spd * 8) % span);
      const sl = 0.006 + 0.11 * speed * spd;
      const pts = [];
      for (let k = 0; k <= 16; k++) {
        const uu = head + k * sl / 16;            // streak tail trails back toward the leading edge
        let vv;
        if (top) vv = v0 + thickAt(uu) * Math.exp(-v0 / 0.02);
        else vv = v0 - 0.15 * thickAt(uu) * Math.exp(v0 / 0.01);
        pts.push(add(mW, add(add(mul(perp, uu), [0, vv + yoff, 0]), mul(armW, 0.004))));
      }
      sc.lines.push({ pts, col: [1.0, 0.95, 0.8], a0: 0.95 * flowA, a1: 0.0, glow: 0.35 });
    }
  }
  // lift arrow: length grows with speed squared (2x speed -> 4x lift)
  const Lk = (speed / v1) * (speed / v1);
  const la = sat((lt - 1.3) / 0.4);
  if (la > 0) {
    const a = add(mW, [0, Tk + 0.007, 0]);
    const b = add(a, [0, (0.012 * Lk + 0.004) * la, 0]);
    sc.objects.push(arrowObj(a, b, 0.0024, HOT));
  }
  return sc;
};

// ---- studio flight ----
function studioCamSide(st, D = 1.2) { return { pos: add(st.pos, add(mul(st.n, D), [0, 0.2, 0])), target: add(st.pos, [0, 0.13, 0]), fov: 42 }; }
function studioCamFront(st, D = 1.25) { const dir = add(mul(st.h, Math.cos(0.62)), mul(st.n, Math.sin(0.62))); return { pos: add(st.pos, add(mul(dir, D), [0, 0.18, 0])), target: add(st.pos, add(mul(st.n, 0.1), [0, 0.1, 0])), fov: 42 }; }
function studioCommon(t, sc, st, streak = true) {
  sc.objects.push(boomObj(st.pos, st.m));
  if (streak) airStreaks(sc, st.pos, st.h, st.tau, 40, 0.9, SV * 1.0, 9);
}
SCENES.spin = (t, lt, u) => {
  const sc = base(t, { sunAz: -2.2, sunEl: 0.5, fog: 0.005 });
  const st = studio(t);
  studioCommon(t, sc, st);
  const cam = studioCamSide(st, mix(1.45, 1.2, easeIO(u)));
  cam.pos = add(cam.pos, mul(st.h, -0.15 * (1 - u)));
  sc.cam = cam;
  return sc;
};
function tipTrails(st, col, dur, n) {
  const out = [];
  for (const tip of [TIP1, [-TIP1[0], 0, TIP1[2]]]) {
    const pts = [];
    for (let i = n; i >= 0; i--) {
      const dtau = -dur * i / n;
      const pos = add(st.pos, mul(st.h, SV * dtau));
      const m = boomBasis(st.h, st.n, st.phi + SW * dtau);
      pts.push(add(pos, mApply(m, tip)));
    }
    out.push({ pts, col, a0: 0, a1: 1.0, glow: 0.45, w: 2 });
  }
  return out;
}
SCENES.topfast = (t, lt, u) => {
  const sc = base(t, { sunAz: -2.2, sunEl: 0.5, fog: 0.005 });
  const st = studio(t);
  studioCommon(t, sc, st);
  sc.cam = studioCamSide(st, 1.2);
  // trails of the two tips
  const ta = sat((lt - 0.6) / 0.6);
  if (ta > 0) { if (!sc.lines) sc.lines = []; sc.lines.push(...tipTrails(st, [1, 0.88, 0.6], 0.3 * ta, 240)); }
  // speed arrows (in front of the boomerang plane, toward camera): top V+aw, middle V, bottom V-aw
  const s = 0.11, front = mul(st.n, 0.06);
  const show = k => sat((lt - k) / 0.35);
  const mk = (off, L, k, col, r) => { if (show(k) <= 0) return; const a = add(add(st.pos, front), mul(UP, off)); sc.objects.push(arrowObj(a, add(a, mul(st.h, L * show(k))), r, col)); };
  mk(0, s * 1.0, 1.2, [1.0, 0.8, 0.55], 0.007);
  mk(TIPR, s * 2.41, 1.8, HOT, 0.009);
  mk(-TIPR, -s * 0.41, 2.6, [1.0, 0.8, 0.55], 0.007);
  return sc;
};
SCENES.lopsided = (t, lt, u) => {
  const sc = base(t, { sunAz: -2.2, sunEl: 0.5, fog: 0.005 });
  const st = studio(t);
  studioCommon(t, sc, st);
  sc.cam = camLerp(studioCamSide(st, 1.2), studioCamFront(st, 1.25), easeIO(lt / 1.6));
  // lift arrows toward the curved face: big at top, small at bottom
  const g = sat((lt - 1.4) / 0.5);
  const side = mul(st.n, 1);
  if (g > 0) {
    const a1 = add(add(st.pos, mul(UP, TIPR * 0.85)), mul(side, 0.03));
    sc.objects.push(arrowObj(a1, add(a1, mul(side, 0.22 * g)), 0.012, HOT));
    const a2 = add(add(st.pos, mul(UP, -TIPR * 0.85)), mul(side, 0.03));
    sc.objects.push(arrowObj(a2, add(a2, mul(side, 0.05 * g + 0.001)), 0.008, [1.0, 0.8, 0.55]));
  }
  return sc;
};
function liftArrows(sc, st, g) {
  const side = st.n;
  const a1 = add(add(st.pos, mul(UP, TIPR * 0.85)), mul(side, 0.03));
  sc.objects.push(arrowObj(a1, add(a1, mul(side, 0.22 * g)), 0.012, HOT));
  const a2 = add(add(st.pos, mul(UP, -TIPR * 0.85)), mul(side, 0.03));
  sc.objects.push(arrowObj(a2, add(a2, mul(side, 0.05 * g + 0.001)), 0.008, [1.0, 0.8, 0.55]));
}
function rollArc(sc, st, k) {
  // arc around the flight axis: top rolls toward the curved side
  const ly = mul(st.h, -1), lx = UP, lz = cross(lx, ly);
  const m = M3(lx, ly, lz);
  // local angle 0 = up; positive = toward lz; we want toward st.n
  const sgn = Math.sign(dot(lz, st.n)) || 1;
  const a1 = sgn * mix(0.35, 1.25, k);
  sc.objects.push(arcObj(add(st.pos, mul(st.h, 0.02)), m, 0.36, 0.011, sgn * -0.45, a1, HOT));
}
SCENES.tip = (t, lt, u) => {
  const sc = base(t, { sunAz: -2.2, sunEl: 0.5, fog: 0.005 });
  const st = studio(t);
  studioCommon(t, sc, st);
  const cam = studioCamFront(st, mix(1.25, 1.4, easeIO(u)));
  sc.cam = cam;
  liftArrows(sc, st, 1);
  const k = easeOut((lt - 0.3) / 0.8);
  if (lt > 0.3) rollArc(sc, st, k);
  return sc;
};
SCENES.gyro = (t, lt, u) => {
  const sc = base(t, { sunAz: -2.2, sunEl: 0.5, fog: 0.005 });
  const st = studio(t, true);
  studioCommon(t, sc, st, false);
  // camera rises above and behind
  const A = studioCamFront(st, 1.4);
  const back = mul(st.h, -1);
  const Bc = { pos: add(st.pos, add(add(mul(back, 0.9), mul(st.n, -0.5)), [0, 2.0, 0])), target: add(st.pos, add(mul(st.h, 0.3), mul(st.n, 0.35))), fov: 50 };
  sc.cam = camLerp(A, Bc, easeIO(lt / 1.6));
  const fadeArc = 1 - sat((lt - 0.2) / 0.6);
  if (fadeArc > 0.05) rollArc(sc, st, 1);
  liftArrows(sc, st, 1 - sat((lt - 1.2) / 0.5) * 0.0);
  // spin axis rod through the (empty) centre of mass
  const ra = sat((lt - 0.5) / 0.5);
  if (ra > 0) sc.objects.push(rodObj(sub(st.pos, mul(st.n, 0.32 * ra)), add(st.pos, mul(st.n, 0.32 * ra)), 0.006, GLOW));
  // turn arrow: horizontal arc around the boomerang, sweeping from straight ahead toward the curved side
  const ya = sat((lt - 1.0) / 0.6);
  if (ya > 0) {
    const ly = UP, lx = st.h, lz = cross(lx, ly);
    const sgn = Math.sign(dot(lz, st.n)) || 1;
    sc.objects.push(arcObj(st.pos, M3(lx, ly, lz), 0.5, 0.012, sgn * -0.2, sgn * mix(0.2, 1.3, easeOut(ya)), HOT));
  }
  // path trail showing the turn
  const hist = st.hist.filter(p => p[3] > st.tau - 2.5);
  const tr = hist.map(p => [p[0], p[1], p[2]]);
  if (tr.length > 1) sc.lines = [{ pts: tr.concat([st.pos]), col: [1, 0.85, 0.55], a0: 0, a1: 1, glow: 0.5, w: 2 }];
  return sc;
};

SCENES.circle = (t, lt, u) => {
  const s = lt + 0.55;
  const sc = base(t, { sunAz: -1.6, sunEl: 0.42, fog: 0.004 });
  const f = throwFlight(s);
  const rb = throwRobot(s, f.pos);
  sc.objects.push(rb.obj, boomObj(f.pos, f.m));
  sc.objects.push(...L.tufts([-4, 0, -1], 13, 30, 8, [-4.5, 0, -0.5, 6.2]));
  const cen = [THROW.P0[0] - TS.R * 0.85, 0, THROW.P0[2] - 0.6];
  const cc = add(cen, [1.6, 0, 0.6]);
  const A = { pos: add(cc, [3.5, 13, 12]), target: cc, fov: 50 };
  const Bc = { pos: add(cc, [4.5, 15, 10]), target: add(cc, [0.2, 0, 0]), fov: 50 };
  sc.cam = camLerp(A, Bc, easeIO(u));
  if (f.state !== 'held') {
    const tr = [], gr = [];
    const end = Math.min(s, TS.sc);
    for (let q = TS.rel; q <= end; q += 0.012) { const p = throwFlight(q).pos; tr.push(p); gr.push([p[0], 0.02, p[2]]); }
    sc.lines = [{ pts: gr, col: HOT, a0: 0.5, a1: 1, glow: 0.6, w: 2 }, { pts: tr, col: [1, 0.92, 0.7], a0: 0.2, a1: 0.9, glow: 0.3 }];
  }
  if (f.state === 'fly' && f.u > 0.05 && f.u < 0.9) {
    // lift arrow along the face normal: it points into the circle
    const n = mApply(f.m, [0, 1, 0]);
    const g = sat((f.u - 0.05) / 0.08) * (1 - sat((f.u - 0.82) / 0.08));
    const a = add(f.pos, mul(n, 0.08));
    sc.objects.push(arrowObj(a, add(a, mul(n, 1.6 * g)), 0.07, HOT));
  }
  return sc;
};

// ---- record ----
const REC_CEN = (() => { // centre of the record loop's bounding box (ground level)
  const P0 = recStartPos(); const fF = RC.F(RC.umx);
  const away = norm(recRot([fF[0], 0, fF[1]])), side = cross(away, UP);
  let a0 = 1e9, a1 = -1e9, s0 = 1e9, s1 = -1e9;
  for (let i = 0; i <= 400; i++) { const f = RC.F(i / 400); const lp = recRot([f[0] * RC.scale, 0, f[1] * RC.scale]);
    const a = dot(lp, away), b = dot(lp, side); a0 = Math.min(a0, a); a1 = Math.max(a1, a); s0 = Math.min(s0, b); s1 = Math.max(s1, b); }
  return add([P0[0], 0, P0[2]], add(mul(away, (a0 + a1) / 2), mul(side, (s0 + s1) / 2)));
})();
function recordStakes() {
  // distance stakes beside the real outbound path, at 50/100/150/200 m and the 238 m turn
  const out = []; const P0 = recStartPos();
  for (const d of [50, 100, 150, 200, 238]) {
    let lo = 0, hi = RC.umx;
    for (let i = 0; i < 40; i++) { const mid = (lo + hi) / 2; const f = RC.F(mid); if (Math.hypot(f[0], f[1]) * RC.scale < d) lo = mid; else hi = mid; }
    const f = RC.F(lo); const lp = recRot([f[0] * RC.scale, 0, f[1] * RC.scale]);
    const f2 = RC.F(lo + 0.002); const lp2 = recRot([f2[0] * RC.scale, 0, f2[1] * RC.scale]);
    const dir = norm(sub(lp2, lp)); const side = cross(dir, UP);
    const p = add([P0[0] + lp[0], 0, P0[2] + lp[2]], mul(side, 2.5));
    const o = L.stakeObj(p, Math.atan2(dir[0], dir[2]));
    if (d === 238) { o.s = 3; o.br = 3; }
    out.push(o);
  }
  return out;
}
const REC_TUFTS = (() => {
  // tufts scattered along the flight corridor for a sense of speed
  const out = [];
  for (let i = 0; i < 70; i++) {
    const u = (i + 0.5) / 70 * 0.4;
    const f = RC.F(u); const lp = recRot([f[0] * RC.scale, 0, f[1] * RC.scale]);
    const P0 = recStartPos();
    const off = [(C.hash1(i * 3) - 0.5) * 14, 0, (C.hash1(i * 5 + 1) - 0.5) * 14];
    out.push([P0[0] + lp[0] + off[0], 0, P0[2] + lp[2] + off[2]]);
  }
  return out;
})();
function recTuftObjs() {
  return REC_TUFTS.map((p, i) => { const o = C.mkObj(C.K_TUFTS, p[0], 0, p[2], null, 1, 0.45); const sc = 0.8 + 0.9 * C.hash1(i * 9); o.r = sc; o.br = 0.45 * sc; o.a0 = C.hash1(i * 7) < 0.3 ? 1 : 0; o.R = i; o.bc = [0, 0.12 * sc, 0]; o.bm = 0.03; return o; });
}
function recordRobot(t, boomPos) {
  const tr = t - B('record').t0;
  const sc = t - REC_CATCH_T();
  // early: follow-through of the throw toward -z, then turn to face the incoming boomerang
  const yaw = mix(0, REC.yawC, easeIO((tr - 4.0) / 3.5));
  const p = recordCatchPose(sc);
  if (tr < 0.6) { const k = easeIO(tr / 0.6); p.aR = mix(1.0, 0.35, k); p.bR = mix(0.1, 0.3, k); }
  const headW = robotToWorld(REC_RP, yaw, { bob: p.bob }, [0, 0.93, 0]);
  const la = lookAngles(headW, yaw, boomPos);
  p.yaw = la.yaw * 0.9; p.pitch = la.pitch * 0.85;
  p.happy = sat((sc + 0.05) / 0.2);
  p.wide = sat((sc + 1.2) / 0.3) * (1 - sat((sc + 0.1) / 0.15));
  const bt = (t * 0.9) % 3.1; p.blink = p.happy > 0.5 ? 0 : (bt < 0.12 ? Math.sin(bt / 0.12 * Math.PI) : 0);
  p.chest = 0.5 + 0.5 * Math.sin(t * 4);
  const pose = robotPose(p);
  return robotObj(REC_RP, yaw, pose);
}
SCENES.record = (t, lt, u) => {
  const sc = base(t, { sunAz: -1.0, sunEl: 0.3, fog: 0.0042, shafts: 0.0 });
  sc.objects = sc.objects.filter(o => o.kind !== C.K_MESA || Math.hypot(o.px - REC_CEN[0], o.pz - REC_CEN[2]) > 420);
  const f = recordFlight(t);
  sc.objects.push(recordRobot(t, f.pos), boomObj(f.pos, f.m));
  sc.objects.push(...recordStakes(), ...recTuftObjs());
  // chase cam (on the curved-face side) -> rise at the far turn -> aerial watching it come home
  const nh = norm([f.n[0], 0, f.n[2]]);
  const chase = { pos: add(add(add(f.pos, mul(f.h, -1.7)), mul(nh, 1.1)), [0, 0.45, 0]), target: add(f.pos, mul(f.h, 0.6)), fov: 50 };
  chase.pos[1] = Math.max(chase.pos[1], 0.8);
  const P0 = recStartPos();
  const far = add(P0, recRot([RC.F(RC.umx)[0] * RC.scale, 0, RC.F(RC.umx)[1] * RC.scale]));
  const awayDir = norm(sub(far, P0));
  const aerial = { pos: add(REC_CEN, add(mul(awayDir, -150), [0, 380, 0])), target: add(REC_CEN, mul(awayDir, 30)), fov: 56 };
  const k1 = easeIO((lt - 2.7) / 1.9);
  sc.cam = camLerp(chase, aerial, k1);
  sc.fog = mix(0.0042, 0.0013, k1);
  // trail of the whole flight so far
  const tr = []; const tr0 = B('record').t0;
  for (let q = tr0; q <= t; q += 0.02) tr.push(recordFlight(q).pos);
  tr.push(f.pos);
  if (tr.length > 1) sc.lines = [{ pts: tr, col: [1, 0.9, 0.65], a0: 0.35, a1: 1, glow: 0.6, w: k1 > 0.4 ? 2 : 1 }];
  if (k1 > 0.05) {
    const g = sat((k1 - 0.05) / 0.3);
    sc.objects.push(L.sphObj(f.pos, 1.4 * g, [1, 0.95, 0.8]));
    sc.objects.push(L.sphObj([REC_RP[0], 4.0, REC_RP[2]], 1.6 * g, HOT));
  }
  if (recordCounter(t) >= 238) {
    // a glowing line across the path at the 238 m turn
    const side = norm(cross(awayDir, UP));
    const g = sat((t - B('record').t0 - RC.umx * RC.Ttot) / 0.4);
    sc.objects.push(rodObj(add(add(far, mul(side, -12 * g)), [0, -0.95, 0]), add(add(far, mul(side, 12 * g)), [0, -0.95, 0]), 0.3, [1, 0.85, 0.5]));
  }
  return sc;
};
SCENES.catch = (t, lt, u) => {
  const sc = base(t, { sunAz: -1.0, sunEl: 0.3, fog: 0.0042 });
  const f = recordFlight(t);
  const rb = recordRobot(t, f.pos);
  sc.objects.push(rb, boomObj(f.pos, f.m));
  sc.objects.push(...L.tufts([0, 0, 0], 10, 30, 21, [0, 0, 0, 1.2]));
  // low camera beside the robot, looking out along the arrival path
  const yawC = REC.yawC;
  const fw = mApply(rotY(yawC), [0, 0, -1]), rt = mApply(rotY(yawC), [1, 0, 0]);
  const A = { pos: add(add(mul(fw, -1.6), mul(rt, 1.2)), [0, 1.0, 0]), target: add(mul(fw, 4), [0, 2.4, 0]), fov: 58 };
  const Bc = { pos: add(add(mul(fw, 1.9), mul(rt, 1.1)), [0, 1.15, 0]), target: add(mul(fw, 0.1), [0, 0.72, 0]), fov: 46 };
  const cam = camLerp(A, Bc, easeIO((lt - 1.2) / 2.0));
  if (f.state === 'fly') cam.target = lerp3(cam.target, f.pos, 0.75 * (1 - easeIO((lt - 1.6) / 1.8)));
  sc.cam = cam;
  if (f.state === 'fly') {
    const tr = []; for (let i = 1; i <= 30; i++) { const q = t - i * 0.02; tr.push(recordFlight(q).pos); }
    sc.points.push(...trailPoints(tr.reverse(), [1, 0.9, 0.7], 2, 1, 0.3));
  }
  sc.points.push(...L.dust(t, [0, 1.2, 0], 3.5, 60, 8));
  return sc;
};

function buildFrame(t) {
  const b = beatAt(t);
  const lt = t - b.t0, u = lt / b.dur;
  const sc = SCENES[b.name](t, lt, u, b);
  sc.overlay = { words: b.words, alpha: captionAlpha(t, b), counter: counterValue(t), beat: b.name, lt, u };
  return sc;
}

module.exports = { buildFrame, SCENES, throwFlight, recordFlight, RC, TS, THROW, counterValue };
