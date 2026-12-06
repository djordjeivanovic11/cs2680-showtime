'use strict';
// Every frame is a pure function of t. Scenes look up their beat by name.
const S = require('./sdf');
const { clamp, mix, ease, easeOut, easeIn, smooth, norm, add, sub, mul, dot, cross, lerp3, rotAxis, hash1, hash2, hash3 } = S;
const { pal, mats, MAT } = require('./palette');
const Mo = require('./models');
const { byName, beatAt, prog } = require('./beats');

const SUN = norm([0.55, 0.5, 0.75]);
const SUN_YAW = Math.atan2(SUN[0], SUN[2]);
const rotY = (p, a) => [p[0] * Math.cos(a) + p[2] * Math.sin(a), p[1], -p[0] * Math.sin(a) + p[2] * Math.cos(a)];
const BSCALE = 1.3; // hero boomerang scale in world shots

// ---------------- shared world ----------------
const TREES = [[-14, 0, 30, 1.2, 1], [17, 0, 40, 1.4, 2], [-30, 0, 58, 1.6, 3], [34, 0, 22, 1.3, 4], [6, 0, 72, 1.5, 5],
  [-24, 0, -14, 1.3, 6], [26, 0, -26, 1.5, 7], [-40, 0, 20, 1.4, 8], [45, 0, 60, 1.7, 9], [-10, 0, 110, 1.8, 10],
  [30, 0, 140, 1.6, 11], [-35, 0, 170, 1.7, 12], [20, 0, 230, 1.8, 13], [-28, 0, 260, 1.6, 14], [50, 0, 190, 1.5, 15]];
const ROCKS = [[3.2, 0.1, 5.5, 0.35, 1], [-6.5, 0.1, 9.5, 0.5, 2], [6, 0.1, 13, 0.45, 3], [-2, 0.08, -3.5, 0.3, 4], [-9, 0.1, 2, 0.4, 5]];
const SCENERY = [...TREES.map((a) => Mo.tree([a[0], a[1], a[2]], a[3], a[4])), ...ROCKS.map((a) => Mo.rock([a[0], a[1], a[2]], a[3], a[4]))];

// drifting dust motes near a point
function dust(center, t, n, spread, out) {
  for (let i = 0; i < n; i++) {
    const hx = hash3(i, 1, 7), hy = hash3(i, 2, 7), hz = hash3(i, 3, 7);
    const sp = 0.15 + hash3(i, 4, 7) * 0.3;
    const x = ((hx * spread + t * sp * 0.6) % spread) - spread / 2;
    const y = ((hy * spread * 0.6 + Math.sin(t * 0.7 + i) * 0.15) % (spread * 0.6));
    const z = ((hz * spread + t * sp * 0.2) % spread) - spread / 2;
    out.push({ x: center[0] + x, y: center[1] + y - spread * 0.2, z: center[2] + z, size: 1, col: pal.groundT, glow: 0.15 });
  }
}

// physical spin angle of the hero: integral of a spin rate that depends on the beat
function spinRate(t) {
  const b = beatAt(t).name;
  const rps = 3.0;
  if (b === 'speed') return mix(rps, 0.3, smooth(0, 0.25, prog('speed', t)));
  if (b === 'lift' || b === 'twist') return 0.3;
  if (b === 'gyro') return mix(0.3, 1.2, smooth(0, 0.3, prog('gyro', t)));
  if (b === 'catch') return mix(rps, 0, smooth(0.15, 0.5, prog('catch', t)));
  if (b === 'wing') return 0;
  return rps;
}
const SPIN_CACHE = new Map();
function spinAngle(t) {
  // deterministic numeric integral from 0 (cached by coarse buckets)
  const dt = 1 / 240;
  const n = Math.floor(t / dt);
  let a = 0;
  // start from nearest cached bucket
  const bucket = Math.floor(n / 480) * 480;
  let start = 0;
  for (let k = bucket; k > 0; k -= 480) if (SPIN_CACHE.has(k)) { start = k; a = SPIN_CACHE.get(k); break; }
  for (let i = start; i < n; i++) {
    if (i % 480 === 0 && !SPIN_CACHE.has(i)) SPIN_CACHE.set(i, a);
    a += spinRate(i * dt) * 2 * Math.PI * dt;
  }
  a += spinRate(n * dt) * 2 * Math.PI * (t - n * dt);
  return a;
}

// ---------------- circular flight ----------------
const YAW0 = 50 * Math.PI / 180;
const H0DIR = [Math.sin(YAW0), 0, Math.cos(YAW0)];
const LEFT0 = [-H0DIR[2], 0, H0DIR[0]];
// theta in [0, 2pi]; R radius; start = release point
function circleFlight(theta, R, start, end) {
  const s = theta / (2 * Math.PI);
  const c = Math.cos(theta), sn = Math.sin(theta);
  let p = add(start, add(mul(LEFT0, R * (1 - c)), mul(H0DIR, R * sn)));
  p[1] = mix(start[1], end[1], s) + 1.5 * Math.sin(theta / 2);
  const bl = smooth(0.8, 1, s);
  p = lerp3(p, [end[0], p[1], end[2]], bl);
  const toC = add(mul(LEFT0, c), mul(H0DIR, -sn));
  const tan = add(mul(LEFT0, sn), mul(H0DIR, c));
  const tilt = mix(12, 78, smooth(0.05, 0.95, s)) * Math.PI / 180;
  const n = norm(add(mul(toC, Math.cos(tilt)), [0, Math.sin(tilt), 0]));
  return { pos: p, n, tan };
}
// pip yaw: watches the boomerang (inscribed-angle bearing)
const pipYawFor = (theta) => YAW0 - theta / 2;

// pip throw pose by phase: wind (0..1) then swing (0..1)
const ARM_DOWN_R = [0.55, -0.8, 0.15], ARM_DOWN_L = [-0.55, -0.8, 0.15];
const ARM_WIND = [0.55, 0.55, -0.65], ARM_FWD = [0.25, 0.35, 0.92], ARM_CATCH_R = [-0.3, -0.6, 0.74], ARM_CATCH_L = [0.3, -0.6, 0.74];
function throwArm(wind, swing, settle) {
  let a = lerp3(ARM_DOWN_R, ARM_WIND, ease(wind));
  a = lerp3(a, ARM_FWD, easeOut(swing));
  a = lerp3(a, ARM_DOWN_R, ease(settle));
  return a;
}
function catchArms(k) { return { armR: lerp3(ARM_DOWN_R, ARM_CATCH_R, ease(k)), armL: lerp3(ARM_DOWN_L, ARM_CATCH_L, ease(k)) }; }

// boomerang held in pip's right hand (vertical)
// where the boomerang rests flat on pip's two hands (clear of the body)
function restOn(pp) {
  const m = mul(add(pp.handR, pp.handL), 0.5);
  const yaw = Math.atan2(pp.toW(0, 0, 1)[0] - pp.toW(0, 0, 0)[0], pp.toW(0, 0, 1)[2] - pp.toW(0, 0, 0)[2]);
  const fwd = [Math.sin(yaw), 0, Math.cos(yaw)];
  const base = pp.toW(0, 0, 0);
  const along = dot(sub(m, base), fwd);
  const push = Math.max(0, 0.29 - along);
  return add(add(m, mul(fwd, push)), [0, 0.078, 0]);
}
function heldBoomerang(pipObj, yaw, spin) {
  const h = pipObj.handR;
  const fwd = [Math.sin(yaw), 0, Math.cos(yaw)], left = [-Math.cos(yaw), 0, Math.sin(yaw)];
  const pos = add(h, add([0, 0.2, 0], mul(fwd, 0.05)));
  return Mo.boomerang({ pos, n: norm(add(left, [0, 0.2, 0])), hint: [0, 1, 0], spin: spin || 0, scale: BSCALE });
}

function trailDots(fn, a0, a1, step, col, glowv, out, size) {
  for (let a = a0; a <= a1; a += step) { const p = fn(a); out.push({ x: p[0], y: p[1], z: p[2], size: size || 2, col, glow: glowv }); }
}

const TRAIL = S.hex('#fff8dc');
const INKL = S.hex('#5a3420');
function throwCam(t, u) {
  const start = add(Mo.pip([0, 0, 0], { yaw: YAW0, armR: ARM_FWD }).handR, [0, 0.2, 0]);
  const C = add(start, mul(LEFT0, THROW.R));
  const tg = [C[0] + 0.1, 0.3, C[2] - 0.5];
  return { pos: add(tg, [0.3 * Math.sin(t * 0.3), 10.2, -5.4]), target: tg, fov: 62 };
}
const base = (t) => ({ t, pal, mats, sun: SUN, objects: [...SCENERY], particles: [], fog: 0.012, shafts: 0, bloom: 1.6 });

// ---------------- scenes ----------------
const scenes = {};

const hookPath = (th) => rotY([2.4 * Math.sin(th), 2.1 + 0.5 * Math.cos(th), 3.7 - 2.0 * Math.cos(th)], SUN_YAW + 0.3);
scenes.hook = (t, u) => {
  const sc = base(t);
  const th = mix(-0.75, 0.95, u);
  const pos = hookPath(th);
  const tan = norm(sub(hookPath(th + 0.01), pos));
  const n = norm(add(cross([0, 1, 0], tan), [0, 0.6, 0]));
  sc.objects.push(Mo.boomerang({ pos, n: mul(n, -1), hint: tan, spin: spinAngle(t), scale: BSCALE }));
  const look = lerp3(hookPath(th - 0.3), rotY([0, 2.6, 5], SUN_YAW + 0.3), 0.35);
  sc.cam = { pos: rotY([0, 0.6, -0.8], SUN_YAW + 0.3), target: look, fov: 60 };
  sc.shafts = 0.6;
  dust([0, 1.5, 3], t, 40, 6, sc.particles);
  for (let k = 1; k < 16; k++) {
    const p = hookPath(th - k * 0.04);
    sc.particles.push({ x: p[0], y: p[1], z: p[2], size: 2, col: TRAIL, glow: 0.6 * (1 - k / 16) });
  }
  return sc;
};

// throw: wind 0-0.1, swing 0.1-0.16 (release), flight 0.16-0.86, catch hold, hop 0.86-1
const THROW = { R: 3.0 };
function throwScene(t, u, opts = {}) {
  const sc = base(t);
  const rel = 0.16, land = 0.84;
  const wind = smooth(0.0, 0.1, u), swing = smooth(0.1, rel, u);
  const fl = clamp((u - rel) / (land - rel), 0, 1);
  const theta = 2 * Math.PI * (fl * 0.82 + 0.18 * (1 - (1 - fl) * (1 - fl))) ;
  const thLag = theta;
  const yaw = pipYawFor(thLag);
  const catchK = smooth(0.62, 0.8, fl);
  const hopU = clamp((u - 0.88) / 0.12, 0, 1);
  const hop = Math.sin(Math.PI * hopU) * 0.28;
  const squash = hopU > 0 ? 1 + 0.12 * Math.sin(Math.PI * hopU) : (u > land - 0.02 && u < 0.88 ? 0.9 : 1);
  let pose = { yaw, hop, squash, armR: throwArm(wind, swing, smooth(rel + 0.05, rel + 0.2, u)), armL: ARM_DOWN_L, earUp: catchK * 0.6 };
  if (catchK > 0) { const ca = catchArms(catchK); pose.armR = lerp3(pose.armR, ca.armR, catchK); pose.armL = ca.armL; }
  // first build pip to know hands
  let pipO = Mo.pip([0, 0, 0], pose);
  const start = add(Mo.pip([0, 0, 0], { yaw: YAW0, armR: ARM_FWD }).handR, [0, 0.2, 0]);
  const catchPip = Mo.pip([0, 0, 0], Object.assign({}, pose, { yaw: pipYawFor(2 * Math.PI), hop: 0, squash: 1, ...catchArms(1) }));
  const end = restOn(catchPip);
  let boom;
  if (u < rel) {
    pose.look = add(pipO.handR, mul(H0DIR, 2));
    pipO = Mo.pip([0, 0, 0], pose);
    boom = heldBoomerang(pipO, yaw, 0);
  } else {
    const F = circleFlight(theta, THROW.R, start, end);
    const settle = smooth(0.9, 1, fl);
    const n = norm(lerp3(F.n, [0, 1, 0], settle));
    let pos = F.pos;
    if (u > land) pos = add(end, [0, hop, 0]);
    pose.look = pos;
    pipO = Mo.pip([0, 0, 0], pose);
    boom = Mo.boomerang({ pos, n, hint: lerp3(F.tan, [Math.cos(yaw), 0, -Math.sin(yaw)], settle), spin: spinAngle(Math.min(t, byName.throw.start + land * byName.throw.dur)) - spinAngle(byName.throw.start + land * byName.throw.dur), scale: BSCALE });
    if (opts.trail !== false) trailDots((a) => circleFlight(a, THROW.R, start, end).pos, 0, Math.min(theta, 2 * Math.PI * 0.97) - 0.2, 0.09, TRAIL, 0.9, sc.particles, 3);
  }
  sc.objects.push(pipO, boom);
  sc.pipYaw = yaw;
  sc._start = start; sc._end = end;
  sc.cam = throwCam(t, u);
  dust([0, 1, 2], t, 40, 10, sc.particles);
  return sc;
}
scenes.throw = (t, u) => throwScene(t, u);

scenes.ball = (t, u) => {
  const sc = base(t);
  const rel = 0.2;
  const wind = smooth(0.0, 0.13, u), swing = smooth(0.13, rel, u);
  const yaw = YAW0;
  const ballPos = (tt) => {
    // ballistic, with bounces along H0DIR
    let x = 0, y = 0;
    const v = 7.5, vy0 = 3.2, g = 9.8;
    let tl = tt, vy = vy0, y0 = 0.95, dist = 0, damp = 1;
    for (let k = 0; k < 5; k++) {
      const tHit = (vy + Math.sqrt(vy * vy + 2 * g * y0)) / g;
      if (tl < tHit) { y = y0 + vy * tl - 0.5 * g * tl * tl; dist += v * damp * tl; break; }
      dist += v * damp * tHit; tl -= tHit; y0 = 0.08; vy = Math.sqrt(vy * vy + 2 * g * 0) * 0.5 + (k === 0 ? 0.6 : 0); damp *= 0.75; y = y0;
    }
    return add([0, 0, 0], add(mul(H0DIR, dist + 0.3), [0.08, y, 0]));
  };
  const flightT = Math.max(0, (u - rel) * byName.ball.dur);
  const droop = smooth(0.7, 0.95, u);
  let pose = { yaw, armR: throwArm(wind, swing, smooth(rel + 0.05, rel + 0.25, u)), armL: ARM_DOWN_L, earDroop: droop * 0.7 };
  let pipO = Mo.pip([0, 0, 0], pose);
  let bp;
  if (u < rel) bp = add(pipO.handR, [0, 0.12, 0.02]);
  else bp = ballPos(flightT);
  bp[1] = Math.max(bp[1], 0.12);
  pose.look = bp;
  pose.blink = smooth(0.0, 0.02, u - 0.86) * (1 - smooth(0.0, 0.02, u - 0.9));
  pipO = Mo.pip([0, 0, 0], pose);
  sc.objects.push(pipO, Mo.ball(bp, 0.12));
  // ghost of the boomerang circle (dim) for contrast, ball trail bright
  const start = add(Mo.pip([0, 0, 0], { yaw: YAW0, armR: ARM_FWD }).handR, [0, 0.2, 0]);
  const g0 = throwScene(byName.throw.end - 0.01, 0.999, { trail: false });
  const ghostA = clamp(1 - u * 1.6, 0, 1);
  if (ghostA > 0) trailDots((a) => circleFlight(a, THROW.R, start, g0._end).pos, 0, 2 * Math.PI * 0.97 * ghostA, 0.2, pal.groundT, 0.15, sc.particles, 2);
  if (u > rel) for (let k = 0; k * 0.06 < flightT; k++) { const p = ballPos(k * 0.06); sc.particles.push({ x: p[0], y: Math.max(p[1], 0.08), z: p[2], size: 2, col: pal.paper, glow: 0.5 }); }
  const follow = smooth(0.3, 1, u);
  const c0 = throwCam(t, u);
  sc.cam = { pos: lerp3(c0.pos, [2.6, 5.2, -3.6], ease(follow)), target: lerp3(c0.target, mul(H0DIR, 5.5), ease(follow)), fov: 60 };
  dust([0, 1, 2], t, 60, 10, sc.particles);
  return sc;
};

// close-up of an arm's airfoil
scenes.wing = (t, u) => {
  const sc = base(t);
  sc.objects = []; // in the sky, no scenery nearby
  sc.ground = true;
  const P = [0, 3.0, 0];
  const yawA = mix(-0.6, 0.35, ease(smooth(0, 0.35, u)));
  const A = Mo.boomerang.ARMS[0];
  const BL = Mo.boomerang.BL, EZ = Mo.boomerang.EZ;
  const sliceK = smooth(0.3, 0.42, u);
  const cutS = mix(1.2, 0.55, sliceK) * BL;
  const sl = { n: [A.dir[0], 0, A.dir[1]], off: EZ * A.dir[1] + cutS };
  const hint = [Math.cos(yawA), 0, Math.sin(yawA)];
  const bob = 0.01 * Math.sin(t * 2);
  const boom = Mo.boomerang({ pos: [P[0], P[1] + bob, P[2]], n: [0, 1, 0], hint, spin: 0, scale: 1, slice: sliceK > 0 ? sl : null });
  sc.objects.push(boom);
  // key positions in world
  const face = boom.toWorld(A.dir[0] * cutS, 0, EZ + A.dir[1] * cutS);
  const dirW = norm(sub(boom.toWorld(A.dir[0], 0, EZ + A.dir[1]), boom.toWorld(0, 0, EZ)));
  const leadW = norm(sub(boom.toWorld(A.lead[0], 0, A.lead[1]), boom.toWorld(0, 0, 0)));
  // camera: start above-front seeing whole boomerang, push to look at cut face end-on (slightly from the side)
  const push = ease(smooth(0.3, 0.6, u));
  const wide = { pos: add(P, [0.2, 0.75, -1.15]), target: add(P, [0, -0.02, 0]) };
  const sideW = cross([0, 1, 0], dirW);
  const close = { pos: add(face, add(mul(dirW, 0.3), [0, 0.012, 0])), target: add(face, [0, 0.012, 0]) };
  sc.cam = { pos: lerp3(wide.pos, close.pos, push), target: lerp3(wide.target, close.target, push), fov: mix(50, 38, push) };
  // air flowing past the airfoil (leading -> trailing): faint streamlines + moving bright dashes
  const air = smooth(0.5, 0.62, u);
  if (air > 0) {
    const flowV = (v0, uu) => {
      const top = v0 >= 0 ? 1 : -0.35;
      const bump = 0.02 * Math.exp(-(((uu + 0.008) / 0.075) ** 2)) * top * Math.exp(-Math.abs(v0) / 0.04);
      const down = uu > 0.03 ? -(uu - 0.03) * 0.12 : 0;
      return v0 + bump + down + (v0 >= 0 ? 0.0 : -0.002);
    };
    const umax = mix(-0.16, 0.17, easeOut(smooth(0.5, 0.64, u)));
    const LEV = [0.003, 0.011, 0.02, -0.004, -0.012];
    for (let i = 0; i < LEV.length; i++) {
      const v0 = LEV[i];
      const along = 0.012;
      const at = (uu, v) => add(face, add(mul(leadW, -uu), add([0, v, 0], mul(dirW, along))));
      for (let uu = -0.16; uu < umax; uu += 0.0035) { const q = at(uu, flowV(v0, uu)); sc.particles.push({ x: q[0], y: q[1], z: q[2], size: 1, col: INKL, glow: 0 }); }
      for (let j = 0; j < 3; j++) {
        const head = mix(-0.16, 0.17, (t * 0.45 + j / 3 + hash1(i) * 0.5) % 1);
        for (let k = 0; k < 7; k++) {
          const uu = head - k * 0.0035; if (uu > umax || uu < -0.16) continue;
          const q = at(uu, flowV(v0, uu));
          sc.particles.push({ x: q[0], y: q[1], z: q[2], size: 2, col: TRAIL, glow: 0.35 * air * (1 - k / 7), ink: true });
        }
      }
    }
  }
  const liftK = easeOut(smooth(0.66, 0.85, u));
  if (liftK > 0.01) sc.objects.push(Mo.arrow(add(face, add([0, 0.03, 0], mul(dirW, 0.02))), [0, 1, 0], 0.045 * liftK + 0.006, 0.003, MAT.glowSoft));
  sc.fog = 0.012;
  dust(P, t, 30, 1.2, sc.particles);
  return sc;
};

// tracking shot: upright spinning boomerang flying +x, face-on to camera at -z
function trackPos(t) {
  // boomerang flies along +x at 2.4 m height; world position integrates speed (slower in slow-mo beats)
  const t0 = byName.spin.start;
  const x = (t - t0) * 6;
  return [x - 6, 2.2, 6];
}
scenes.spin = (t, u) => {
  const sc = base(t);
  const relU = 0.28;
  // pip throws from the left, side view (pip faces +x)
  const yaw = Math.PI / 2;
  const pipPos = [-6.9, 0, 6.45];
  const wind = smooth(0, 0.16, u), swing = smooth(0.16, relU, u);
  let pose = { yaw, armR: throwArm(wind, swing, smooth(relU + 0.05, relU + 0.3, u)), armL: ARM_DOWN_L };
  let pipO = Mo.pip(pipPos, pose);
  const B = trackPos(t);
  let boom;
  const n = norm([0, 0.12, 1]); // top surface faces +z (left of flight), tilted slightly up
  if (u < relU) {
    pose.look = add(pipO.handR, [1, 0.3, 0]);
    pipO = Mo.pip(pipPos, pose);
    const h = pipO.handR;
    boom = Mo.boomerang({ pos: add(h, [0.05, 0.2, 0]), n, hint: [0, 1, 0], spin: 0, scale: BSCALE });
  } else {
    const k = smooth(relU, relU + 0.12, u);
    const relPos = add(Mo.pip(pipPos, { yaw, armR: ARM_FWD }).handR, [0.05, 0.2, 0]);
    const ttr = (t - (byName.spin.start + relU * byName.spin.dur));
    const p = add(relPos, [ttr * 6, ttr * 1.2, 0]);
    p[1] = Math.min(p[1], 2.2);
    pose.look = p;
    pipO = Mo.pip(pipPos, pose);
    boom = Mo.boomerang({ pos: p, n, hint: [0, 1, 0], spin: spinAngle(t), scale: BSCALE });
    sc._boomPos = p;
    // swept-circle ring of dots
    const ringA = smooth(relU + 0.2, relU + 0.45, u);
    if (ringA > 0) ringDots(p, n, Mo.boomerang.TIP * BSCALE * 1.06, t, ringA, sc.particles);
  }
  sc.objects.push(pipO, boom);
  const bp = sc._boomPos || boom.c;
  const follow = smooth(relU - 0.05, relU + 0.3, u);
  const camWide = { pos: [-5.6, 1.4, 2.2], target: [-6.0, 1.0, 6.4] };
  const camTrack = { pos: add(bp, [0.15, 0.1, -2.0]), target: add(bp, [0.15, 0, 0]) };
  sc.cam = { pos: lerp3(camWide.pos, camTrack.pos, ease(follow)), target: lerp3(camWide.target, camTrack.target, ease(follow)), fov: mix(55, 45, follow) };
  speedLines(bp, t, sc.particles, 1);
  return sc;
};
function ringDots(p, n, R, t, a, out) {
  const F = S.frameFromY(n, [0, 1, 0]);
  const N = 36;
  for (let i = 0; i < N * a; i++) {
    const ang = (i / N) * 2 * Math.PI - t * 1.2;
    const q = add(p, add(mul(F.x, Math.cos(ang) * R), mul(F.z, Math.sin(ang) * R)));
    out.push({ x: q[0], y: q[1], z: q[2], size: 2, col: TRAIL, glow: 0.4 });
  }
}
// air rushing past: short streaks moving -x relative to the boomerang
function speedLines(bp, t, out, amt, topBias) {
  for (let i = 0; i < 40; i++) {
    const yOff = (hash1(i * 3) - 0.5) * 1.6;
    const zOff = (hash1(i * 5) - 0.5) * 1.2 + 0.2;
    let sp = 1;
    if (topBias) sp = 1 + topBias * clamp(yOff / 0.5, -1, 1) * 0.7;
    const ph = (t * 1.5 * sp + hash1(i * 7)) % 1;
    const x = bp[0] + 1.6 - ph * 3.2;
    const L = Math.max(1, Math.round(5 * sp));
    for (let s = 0; s < L; s++) out.push({ x: x + s * 0.035, y: bp[1] + yOff, z: bp[2] + zOff, size: 1, col: s === 0 ? pal.paper : pal.groundT, glow: 0.25 * amt * (1 - s / L) });
  }
}

scenes.speed = (t, u) => {
  const sc = base(t);
  const n = norm([0, 0.12, 1]);
  const p = slowPos(t);
  const boom = Mo.boomerang({ pos: p, n, hint: [0, 1, 0], spin: spinAngle(t), scale: BSCALE });
  sc.objects.push(boom);
  const R = Mo.boomerang.TIP * BSCALE;
  ringDots(p, n, R * 1.06, t, 1, sc.particles);
  const F = S.frameFromY(n, [0, 1, 0]);
  const upD = norm(sub([0, 1, 0], mul(n, dot([0, 1, 0], n))));
  const topK = easeOut(smooth(0.06, 0.2, u)), botK = easeOut(smooth(0.54, 0.68, u));
  const fw = [1, 0, 0];
  const topP = add(p, add(mul(upD, R * 1.25), mul(n, -0.05)));
  const botP = add(p, add(mul(upD, -R * 1.25), mul(n, -0.05)));
  if (topK > 0.01) sc.objects.push(Mo.arrow(add(topP, mul(fw, -0.45 * topK)), fw, 0.9 * topK + 0.01, 0.022, MAT.glow));
  if (botK > 0.01) sc.objects.push(Mo.arrow(add(botP, mul(fw, -0.12 * botK)), fw, 0.24 * botK + 0.01, 0.022, MAT.glowDim));
  // highlight the arm currently at top/bottom with streaks
  speedLines(p, t, sc.particles, 0.8, 1);
  sc.cam = { pos: add(p, [0.15, 0.1 + 0.05 * Math.sin(t), -2.0 - 0.25 * ease(u)]), target: add(p, [0.15, 0, 0]), fov: 45 };
  sc._p = p;
  return sc;
};
function trackAt(t) {
  // position of the boomerang at the end of the spin beat (continuity)
  const sp = byName.spin;
  const relU = 0.28;
  const pipPos = [-6.9, 0, 6.45];
  const relPos = add(Mo.pip(pipPos, { yaw: Math.PI / 2, armR: ARM_FWD }).handR, [0.05, 0.2, 0]);
  const tt = Math.min(t, sp.end) - (sp.start + relU * sp.dur);
  const p = add(relPos, [tt * 6, tt * 1.2, 0]);
  p[1] = Math.min(p[1], 2.2);
  return p;
}
function slowPos(t) {
  // after the speed beat: continue drifting at 1.2 m/s
  const t0 = byName.speed.start;
  const p0 = trackAt(t0);
  // integral of the speed profile in speed beat
  const sb = byName.speed;
  const ts = Math.min(t, sb.end);
  // approximate the integral numerically (deterministic)
  let x = 0; const dt = 1 / 120;
  for (let tt = t0; tt < ts; tt += dt) x += mix(6, 1.2, smooth(0, 0.2, (tt - t0) / sb.dur)) * dt;
  if (t > sb.end) x += (t - sb.end) * 1.2;
  return add(p0, [x, 0, 0]);
}

// 3/4 camera used by lift / twist / gyro. k: 0 = face-on (speed beat), 1 = 3/4 behind-left
function expCam(p, k, rise) {
  const a = mix(0, -0.95, k);
  const d = mix(2.25, 2.3, k);
  let off = [Math.sin(a) * d + 0.15 * (1 - k), mix(0.1, 0.55, k), -Math.cos(a) * d];
  if (rise) off = lerp3(off, [-1.25, 2.2, -1.0], rise);
  return { pos: add(p, off), target: add(p, [0.15 * (1 - k) + 0.1 * k, -0.05 * k, 0.15 * k]), fov: 45 };
}
const N_UP = norm([0, 0.12, 1]);
function liftArrows(sc, p, n, k1, k2) {
  const R = Mo.boomerang.TIP * BSCALE;
  const upD = norm(sub([0, 1, 0], mul(n, dot([0, 1, 0], n))));
  if (k1 > 0.01) sc.objects.push(Mo.arrow(add(add(p, mul(upD, R * 0.9)), mul(n, 0.04)), n, 0.7 * k1 + 0.01, 0.022, MAT.glow));
  if (k2 > 0.01) sc.objects.push(Mo.arrow(add(add(p, mul(upD, -R * 0.9)), mul(n, 0.04)), n, 0.2 * k2 + 0.01, 0.022, MAT.glowDim));
}
scenes.lift = (t, u) => {
  const sc = base(t);
  const n = N_UP;
  const p = slowPos(t);
  sc.objects.push(Mo.boomerang({ pos: p, n, hint: [0, 1, 0], spin: spinAngle(t), scale: BSCALE }));
  const R = Mo.boomerang.TIP * BSCALE;
  const upD = norm(sub([0, 1, 0], mul(n, dot([0, 1, 0], n))));
  const orb = ease(smooth(0, 0.35, u));
  sc.cam = expCam(p, orb);
  liftArrows(sc, p, n, easeOut(smooth(0.36, 0.52, u)), easeOut(smooth(0.5, 0.66, u)));
  // speed arrows from the previous beat fade out
  const fade = 1 - smooth(0, 0.3, u);
  if (fade > 0.05) {
    sc.objects.push(Mo.arrow(add(add(p, add(mul(upD, R * 1.25), mul(n, -0.05))), [-0.45, 0, 0]), [1, 0, 0], 0.9 * fade, 0.022, MAT.glow));
    sc.objects.push(Mo.arrow(add(add(p, add(mul(upD, -R * 1.25), mul(n, -0.05))), [-0.12, 0, 0]), [1, 0, 0], 0.24 * fade, 0.022, MAT.glowDim));
  }
  ringDots(p, n, R * 1.06, t, 1 - smooth(0, 0.3, u), sc.particles);
  speedLines(p, t, sc.particles, 0.5);
  return sc;
};

// the twist: uneven lift tries to tip the disc over (rotation about the flight axis)
function twistArc(sc, p, k, mat) {
  const R = Mo.boomerang.TIP * BSCALE;
  // drawn around the bottom tip (away from the big lift arrow): the bottom swings toward -z as the top tips toward +z
  const a0 = -Math.PI / 2 - 0.1, a1 = a0 - 1.2 * k;
  // axis -x: angle measured from +z (ex) toward +y
  sc.objects.push(Mo.arcArrow(p, [-1, 0, 0], [0, 0, 1], R * 1.5, a0, a1, 0.02, mat || MAT.rod));
}
scenes.twist = (t, u) => {
  const sc = base(t);
  const p = slowPos(t);
  // a small visible tip toward the lift side, as if it starts to roll
  const wob = 0.12 * Math.sin(Math.PI * smooth(0.25, 0.85, u));
  const n = rotAxis(N_UP, [1, 0, 0], -wob);
  sc.objects.push(Mo.boomerang({ pos: p, n, hint: [0, 1, 0], spin: spinAngle(t), scale: BSCALE }));
  liftArrows(sc, p, n, 1, 1);
  const k = easeOut(smooth(0.1, 0.45, u));
  if (k > 0.01) twistArc(sc, p, k);
  sc.cam = expCam(p, 1);
  speedLines(p, t, sc.particles, 0.5);
  return sc;
};

// precession: instead of tipping, the spin axis swings sideways (about vertical) -> heading turns left
scenes.gyro = (t, u) => {
  const sc = base(t);
  const p = slowPos(t);
  const prec = ease(smooth(0.3, 0.95, u)) * 0.85;
  const n = rotAxis(N_UP, [0, 1, 0], -prec); // +z swings toward -x
  sc.objects.push(Mo.boomerang({ pos: p, n, hint: [0, 1, 0], spin: spinAngle(t), scale: BSCALE }));
  const rodK = easeOut(smooth(0.0, 0.18, u));
  const rodL = 0.62;
  sc.objects.push(Mo.rod(sub(p, mul(n, 0.04)), add(p, mul(n, 0.06 + rodL * rodK)), 0.016, MAT.rod));
  // trail of the rod tip, an arc in the horizontal plane
  for (let k = 0; k <= 30; k++) {
    const pr = prec * k / 30;
    const q = add(p, mul(rotAxis(N_UP, [0, 1, 0], -pr), 0.06 + rodL + 0.03));
    sc.particles.push({ x: q[0], y: q[1], z: q[2], size: 2, col: TRAIL, glow: 0.5 });
  }
  // the twist arrow fades while the axis turns
  const tw = 1 - smooth(0.25, 0.5, u);
  if (tw > 0.03) twistArc(sc, p, tw);
  const rise = ease(smooth(0.05, 0.4, u));
  sc.cam = expCam(p, 1, rise);
  speedLines(p, t, sc.particles, 0.4);
  return sc;
};

// top-down: the circle being drawn
const STEER_R = 3.0;
function steerFlight(t) {
  const st = byName.steer.start, en = byName.home.end;
  const f = clamp((t - st) / (en - st - 1.3), 0, 1);
  const theta = 2 * Math.PI * mix(0.12, 1, f * (2 - f) * 0.5 + f * 0.5);
  return theta;
}
function homeGeom() {
  const start = add(Mo.pip([0, 0, 0], { yaw: YAW0, armR: ARM_FWD }).handR, [0, 0.2, 0]);
  const catchPip = Mo.pip([0, 0, 0], { yaw: pipYawFor(2 * Math.PI), ...catchArms(1) });
  const end = restOn(catchPip);
  return { start, end };
}
function steerCam(t, u) {
  const { start } = homeGeom();
  const C = add(start, mul(LEFT0, STEER_R));
  return { pos: [C[0] + 0.6, 12.5, C[2] - 4.8 + u * 0.5], target: [C[0], 0.5, C[2] + 0.3], fov: 58 };
}
function steerCommon(t, sc) {
  const th = steerFlight(t);
  const { start, end } = homeGeom();
  const F = circleFlight(th, STEER_R, start, end);
  const s = th / (2 * Math.PI);
  const settle = smooth(0.8, 0.97, s);
  const yaw = pipYawFor(th);
  const n = norm(lerp3(F.n, [0, 1, 0], settle));
  const catchK = smooth(0.8, 0.95, s);
  const pose = { yaw, look: F.pos, armR: ARM_DOWN_R, armL: ARM_DOWN_L, earUp: catchK * 0.6 };
  if (catchK > 0) Object.assign(pose, catchArms(catchK));
  const pipO = Mo.pip([0, 0, 0], pose);
  const pos = s > 0.995 ? end : F.pos;
  const tLand = byName.home.end - 1.3;
  sc.objects.push(pipO, Mo.boomerang({ pos, n, hint: lerp3(F.tan, [Math.cos(yaw), 0, -Math.sin(yaw)], settle), spin: spinAngle(Math.min(t, tLand)) - spinAngle(tLand), scale: BSCALE }));
  trailDots((a) => circleFlight(a, STEER_R, start, end).pos, 0.12 * 2 * Math.PI, th - 0.2, 0.09, TRAIL, 0.9, sc.particles, 3);
  return { th, F, start, end, s };
}
scenes.steer = (t, u) => {
  const sc = base(t);
  const g = steerCommon(t, sc);
  // heading arrow just ahead of the boomerang
  const tan = g.F.tan;
  const aP = add(g.F.pos, mul(tan, 0.45));
  sc.objects.push(Mo.arrow(aP, tan, 1.1, 0.05, MAT.glow));
  sc.cam = steerCam(t, u);
  dust([-1.5, 1, 2.5], t, 50, 10, sc.particles);
  return sc;
};
scenes.home = (t, u) => {
  const sc = base(t);
  const g = steerCommon(t, sc);
  const C = add(g.start, mul(LEFT0, STEER_R));
  const k = ease(smooth(0.0, 0.85, u));
  const yawE = pipYawFor(2 * Math.PI); // pip faces back toward -H0DIR
  const fwd = [Math.sin(yawE), 0, Math.cos(yawE)];
  // end: camera low, behind the boomerang's approach, seeing pip's face
  const side = [fwd[2], 0, -fwd[0]];
  const camEnd = add(mul(fwd, 2.3), add(mul(side, 0.8), [0, 1.2, 0]));
  const tgtEnd = [0, 0.42, 0];
  const c0 = steerCam(t, 1);
  sc.cam = { pos: lerp3(c0.pos, camEnd, k), target: lerp3(c0.target, tgtEnd, k), fov: mix(c0.fov, 48, k) };
  dust([0, 1, 0], t, 50, 8, sc.particles);
  return sc;
};

// aerial reveal of the 238 m record throw
const REC_D = 238, REC_W = 70;
const recPath = (s) => [REC_W * 0.5 * Math.sin(2 * Math.PI * s), 1.5 + 14 * Math.sin(Math.PI * s), REC_D * Math.sin(Math.PI * s)];
scenes.record = (t, u) => {
  const sc = base(t);
  sc.objects = [...TREES.map((a) => Mo.tree([Math.sign(a[0]) * (62 + Math.abs(a[0]) * 1.6), 0, a[2] * 1.1 + 10], a[3] * 2.4, a[4]))];
  // distance posts along the line, each with a small glowing cap
  for (const z of [50, 100, 150, 200, REC_D]) {
    const h = z === REC_D ? 9 : 6;
    sc.objects.push(Mo.post([0, 0, z], h, 0.6));
    sc.objects.push(Object.assign(Mo.ball([0, h + 0.9, z], 0.9), { mat: () => MAT.glow, shadow: false }));
  }
  // tiny pip at the start
  sc.objects.push(Mo.pip([0, 0, 0], { yaw: 0, look: [0, 5, 50], earUp: 1, armR: [0.3, 0.9, 0.2] }));
  const fl = ease(smooth(0.08, 0.8, u));
  // dotted path
  for (let s = 0; s <= fl; s += 0.0025) { const q = recPath(s); sc.particles.push({ x: q[0], y: q[1], z: q[2], size: 3, col: TRAIL, glow: 0.7 }); }
  const bq = recPath(fl);
  sc.particles.push({ x: bq[0], y: bq[1], z: bq[2], size: 4, col: hexWhite, glow: 1.2 });
  // dashed line on the ground 0..238
  sc.groundDecal = (x, z) => {
    if (Math.abs(x) < 0.45 && z > 0 && z < REC_D && (Math.floor(z / 4) % 2 === 0)) return [pal.paper[0], pal.paper[1], pal.paper[2], 0.2];
    return null;
  };
  const rise = ease(smooth(0, 0.6, u));
  sc.cam = { pos: lerp3([6, 3.5, -10], [60, 185, -95], rise), target: lerp3([0, 3, 30], [0, 0, 128], rise), fov: mix(58, 50, rise) };
  sc.fog = mix(0.012, 0.0028, rise);
  sc.shafts = 0.35;
  return sc;
};
const hexWhite = S.hex('#fffbe8');

scenes.catch = (t, u) => {
  const sc = base(t);
  const land = 0.5;
  const startP = [1.9, 0.26, 0.7];
  const hopU = clamp((u - 0.58) / 0.22, 0, 1);
  const hop = Math.sin(Math.PI * hopU) * 0.3;
  const squash = hopU > 0 ? (hopU < 0.15 ? 1 - hopU * 0.8 : 1 + 0.1 * Math.sin(Math.PI * hopU)) : (u > land && u < 0.58 ? 1 - 0.1 * smooth(land, 0.56, u) : 1);
  const catchK = smooth(0.05, 0.35, u);
  const pose = { yaw: 0, hop, squash, ...catchArms(catchK), earUp: smooth(0.4, 0.6, u) * 0.9 };
  pose.blink = u > 0.86 && u < 0.92 ? 1 : 0;
  const pipC = Mo.pip([0, 0, 0], Object.assign({}, pose, catchArms(1)));
  const rest = restOn(pipC);
  const k = easeOut(clamp(u / land, 0, 1));
  let pos = lerp3(startP, rest, k);
  pos[1] += Math.sin(Math.PI * k) * 0.06;
  const n = norm(lerp3([0.5, 1, 0.2], [0, 1, 0], k));
  pose.look = pos;
  const pipO = Mo.pip([0, 0, 0], pose);
  if (u >= land) pos = restOn(pipO);
  sc.objects.push(pipO, Mo.boomerang({ pos, n, hint: [1, 0, 0], spin: spinAngle(Math.min(t, byName.catch.start + land * byName.catch.dur)) - spinAngle(byName.catch.start + land * byName.catch.dur), scale: BSCALE }));
  sc.cam = { pos: [0.45 - 0.15 * ease(u), 1.05, 2.2 - 0.25 * ease(u)], target: [0, 0.42, 0], fov: 50 };
  dust([0, 1, 1], t, 40, 4, sc.particles);
  // sparkle on catch
  const sp = smooth(land, land + 0.05, u) * (1 - smooth(land + 0.1, land + 0.3, u));
  if (sp > 0) for (let i = 0; i < 12; i++) { const a = i / 12 * 2 * Math.PI; const r = 0.25 + (u - land) * 1.6; sc.particles.push({ x: pos[0] + Math.cos(a) * r, y: pos[1] + Math.sin(a) * r * 0.6, z: pos[2] + 0.05, size: 2, col: pal.paper, glow: 0.8 * sp }); }
  return sc;
};

function sceneAt(t) {
  const b = beatAt(t);
  const u = (t - b.start) / b.dur;
  return scenes[b.name](t, u);
}

module.exports = { sceneAt, spinAngle };
