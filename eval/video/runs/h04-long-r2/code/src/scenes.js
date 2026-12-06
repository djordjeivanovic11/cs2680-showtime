// Scenes: each beat builds a scene description for time t. Pure function of t.
import { B, prog, local, beatAt } from './beats.js';
import { add, sub, mul, norm, lerp3, mix, clamp, sat, easeInOut, easeOut, easeIn, easeSine, hash, smoothstep, cross, dot, len, rotAxis, inFrame } from './core.js';
import { Obj } from './obj.js';
import { buildSpider, gaitFeet, frameOf, toWorld, restFootLocal, buildFly, buildTwig } from './creatures.js';
import { makeWeb, webSegments, spiralPoint } from './web.js';
import { makeBg } from './bg.js';
import { ROLE } from './palette.js';
import { makeMacro, legFrame, hairPoint } from './macro.js';
import { spiralIndexAt, BUILD_N0, PUSH_PERIOD } from './timeline.js';

const WEB = makeWeb(7);
const LIGHT = { dir: [0.55, 0.62, -0.5], key: 0.85, sky: 0.32 };
const SUN = [0.62, 0.42, 0.66];
const UP_WEB = [0, 0, -1]; // spider dorsal side faces the camera side of the web

const vecW = (fr, l) => inFrame([0, 0, 0], fr.F, fr.S, fr.U, l[0], l[1], l[2]);

function dust(t, center, spread, n = 60, seed = 3, size = 0.03) {
  const pts = [];
  for (let k = 0; k < n; k++) {
    const x = center[0] + (hash(k, seed, 1) - 0.5) * spread + Math.sin(t * 0.3 + k) * spread * 0.02;
    const y = center[1] + (((hash(k, seed, 2) + t * 0.01 * (0.5 + hash(k, seed, 5))) % 1) - 0.5) * spread;
    const z = center[2] + (hash(k, seed, 3) - 0.5) * spread * 0.6;
    const tw = 0.5 + 0.5 * Math.sin(t * (1.5 + hash(k, seed, 4) * 2) + k);
    pts.push(x, y, z, size * (1 + hash(k, seed, 6)), 1.0, 0.92, 0.7, 0.3 + 0.5 * tw, 0);
  }
  return pts;
}

let TWIG = null;
function twigs() {
  if (TWIG) return TWIG;
  const o = new Obj('twig');
  buildTwig(o, [[-40, 30, 3], [-18, 28.5, 2], [4, 30, 2.5], [30, 27.5, 4], [48, 31, 5]], 1.3, 0.9);
  TWIG = o.compile();
  return TWIG;
}

function camLerp(a, b, u) {
  return { pos: lerp3(a.pos, b.pos, u), target: lerp3(a.target, b.target, u), fov: mix(a.fov, b.fov, u), roll: mix(a.roll || 0, b.roll || 0, u) };
}

function webScene(t, cam, objects, opts = {}) {
  const lines = webSegments(WEB, opts.web || {});
  const pts = dust(t, cam.target, opts.dustSpread || 30, 70);
  if (opts.points) pts.push(...opts.points);
  return {
    time: t, cam, light: LIGHT, unit: 1, objects,
    bg: makeBg({ sunDir: SUN, time: t, seed: 4 }),
    sunDir: SUN, fog: { color: ROLE.fog, density: 0.006, max: 0.5 },
    lines, silkR: 0.012, beadSpacing: 0.25,
    points: new Float32Array(pts),
    post: { bloom: 0.6, bloomThr: 0.8, shafts: opts.shafts ?? 0.5, grade: 0.25 },
  };
}

function radialPath(th, r0) {
  const d = [Math.cos(th), Math.sin(th), 0];
  return (s) => ({ P: mul(d, r0 + s), F: d, U: UP_WEB });
}

// ---------------- hook: spider walking out along a radial ----------------
const HOOK_TH = -1.95, HOOK_R0 = 3.0;
const hookS = (lt) => 2.0 + 0.9 * lt;
function sHook(t) {
  const lt = local(t, 'hook');
  const path = radialPath(HOOK_TH, HOOK_R0);
  const s = hookS(lt);
  const pa = path(s);
  const fr = frameOf(pa.P, pa.F, pa.U);
  const feet = gaitFeet(path, s, { stride: 1.3 });
  const sp = new Obj('spider');
  buildSpider(sp, { fr, feet, bob: 0.04 * Math.sin((s / 1.3) * Math.PI * 4) });
  const u = easeInOut(lt / B.hook.dur);
  const tgt = pa.P;
  const cam = camLerp(
    { pos: add(tgt, [9, -7, -19]), target: add(tgt, [0.5, 0.5, 0]), fov: 40 },
    { pos: add(tgt, [6, -5.5, -13]), target: add(tgt, [0.3, 0.2, 0]), fov: 40 }, u);
  return webScene(t, cam, [sp, twigs()]);
}

// ---------------- trap: a fly hits the spiral; spider reacts ----------------
const SP_TRAP = (() => { const pa = radialPath(HOOK_TH, HOOK_R0)(hookS(B.hook.dur)); return pa; })();
const IMPACT = [-0.6, -16.0, 0];
function trapBulge(lt) {
  const ti = 1.0;
  if (lt < ti) return 0;
  const tau = lt - ti;
  const burst = Math.max(0, Math.sin(tau * 3.1 + 0.5)) ** 2;
  return 1.1 * (0.6 + 0.4 * Math.exp(-3 * tau) * Math.cos(15 * tau)) + 0.06 * Math.sin(tau * 41) * burst;
}
function sTrap(t) {
  const lt = local(t, 'trap');
  const A = trapBulge(lt);
  const disp = (x, y) => { const r2 = (x - IMPACT[0]) ** 2 + (y - IMPACT[1]) ** 2; return [0, 0, A * Math.exp(-r2 / 9)]; };
  // fly
  const fly = new Obj('fly');
  let fP, fF, fU, wing, struggle = 0;
  if (lt < 1.0) {
    const u = lt / 1.0;
    const p0 = add(IMPACT, [-11, 4, -10]), p1 = add(IMPACT, [-5, 1, -5]), p2 = add(IMPACT, [0, 0, -0.45]);
    fP = add(add(mul(p0, (1 - u) ** 2), mul(p1, 2 * u * (1 - u))), mul(p2, u * u));
    const vel = norm(add(mul(sub(p1, p0), 2 * (1 - u)), mul(sub(p2, p1), 2 * u)));
    fF = vel; fU = [0, 1, 0];
    wing = 0.9 * Math.sin(lt * Math.PI * 2 * 14);
  } else {
    const tau = lt - 1.0;
    const burst = Math.max(0, Math.sin(tau * 3.1 + 0.5)) ** 2;
    fP = add(IMPACT, [0, 0, A - 0.6]);
    fF = norm([-0.55 + 0.05 * Math.sin(tau * 23) * burst, 0.55, 0.3]);
    fU = [0.1, 0.2, -1];
    wing = burst > 0.15 ? 0.7 * Math.sin(tau * Math.PI * 2 * 14) : 0.1;
    struggle = 0.3 + 0.7 * burst;
  }
  buildFly(fly, fP, fF, fU, { wingAngle: wing, struggle, t: lt, scale: 1.45 });
  // spider: turns toward the fly, raises front legs, takes a few steps
  const P0 = SP_TRAP.P;
  const toFly = norm(sub(IMPACT, P0));
  const a0 = Math.atan2(SP_TRAP.F[1], SP_TRAP.F[0]);
  let a1 = Math.atan2(toFly[1], toFly[0]);
  const turnU = easeInOut((lt - 1.7) / 1.0);
  const walkU = easeInOut((lt - 3.3) / 1.7);
  const ang = a0 + (a1 - a0) * turnU;
  const walkD = 2.2 * walkU;
  const pathAt = (s) => {
    // s: 0..turnS turning in place, then walking
    const turnS = Math.abs(a1 - a0) * 2.2;
    const tu = Math.min(1, s / turnS);
    const aa = a0 + (a1 - a0) * tu;
    const F = [Math.cos(aa), Math.sin(aa), 0];
    const wd = Math.max(0, s - turnS);
    return { P: add(P0, mul(toFly, wd)), F, U: UP_WEB };
  };
  const turnS = Math.abs(a1 - a0) * 2.2;
  const s = turnS * turnU + walkD;
  const pa = pathAt(s);
  const fr = frameOf(pa.P, pa.F, pa.U);
  const feet = gaitFeet(pathAt, s, { stride: 1.3 });
  const raise = easeOut((lt - 2.5) / 0.45) * (1 - 0.6 * easeInOut((lt - 3.4) / 0.6));
  if (raise > 0) {
    for (const i of [0, 4]) {
      const side = i < 4 ? -1 : 1;
      const up = toWorld(fr, [3.3, side * 1.2, 2.6 + 0.2 * Math.sin(lt * 9)]);
      feet[i] = lerp3(feet[i], up, raise);
    }
  }
  const sp = new Obj('spider');
  buildSpider(sp, { fr, feet, palp: raise * (0.5 + 0.5 * Math.sin(lt * 12)) });
  // camera: frames fly and spider; small shake at impact
  const mid = lerp3(P0, IMPACT, 0.5);
  const shake = lt > 1.0 ? 0.25 * Math.exp(-6 * (lt - 1.0)) * Math.sin((lt - 1.0) * 60) : 0;
  const u = easeInOut(lt / B.trap.dur);
  const cam = camLerp(
    { pos: add(mid, [6, -6.5, -27]), target: add(mid, [0, -2.2, 0]), fov: 40 },
    { pos: add(mid, [4.5, -5.5, -24]), target: add(mid, [0, -2.0, 0]), fov: 40 }, u);
  cam.target = add(cam.target, [shake, shake * 0.6, 0]);
  return webScene(t, cam, [sp, fly, twigs()], { web: { disp, sub: 1.0 } });
}

// ---------------- macro helpers ----------------
const LIGHT_M = { dir: [-0.6, 0.65, -0.45], key: 0.9, sky: 0.3 };
const SUN_M = [-0.35, 0.35, 0.85];
function macroScene(t, cam, cfg, opts = {}) {
  const m = makeMacro(cfg);
  const o = new Obj('macro').setCustom(m.fn, m.detail, cam.target, 40);
  return {
    time: t, cam, light: LIGHT_M, unit: 1, objects: [o],
    bg: makeBg({ sunDir: SUN_M, time: t, seed: 11, foliage: false, bokeh: 30, bokehSize: 0.06, lift: 0.3, levels: 8, bokehDir: norm(sub(cam.target, cam.pos)) }),
    sunDir: SUN_M, fog: { color: hex2(0.55, 0.35, 0.16), density: 0.03, max: 0.6 },
    points: new Float32Array(dust(t, cam.target, 8, 40, 9, 0.012)),
    post: { bloom: 0.65, bloomThr: 0.8, shafts: opts.shafts ?? 0.35, grade: 0.22 },
    maxSteps: 130, rim: 1, far: 32, shadowSteps: 24,
  };
}
const hex2 = (r, g, b) => [r, g, b];

// thread with drops: polyline through given points, with free droplets spaced along outer segments
function threadThrough(pts, dropR, spacing, seed, opts = {}) {
  const threads = [], drops = [];
  for (let i = 0; i < pts.length - 1; i++) threads.push({ a: pts[i], b: pts[i + 1], r: opts.r || 0.025 });
  // free droplets along each segment (skip near segment ends that carry hero drops)
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i], b = pts[i + 1];
    const L = len(sub(b, a));
    const n = Math.floor(L / spacing);
    for (let k = 1; k < n; k++) {
      const u = k / n;
      const jit = (hash(i * 97 + k, seed, 1) - 0.5) * 0.1;
      const p = lerp3(a, b, clamp(u + jit / L, 0, 1));
      drops.push({ c: p, r: dropR * (0.82 + 0.36 * hash(i * 97 + k, seed, 2)) });
    }
  }
  return { threads, drops };
}

// ---------------- beads: macro along a sticky spiral thread ----------------
const RADIAL_X = 4.5;
function beadThread(t, extraDrops = []) {
  const pts = [];
  for (let k = 0; k <= 16; k++) { const x = -12 + k * 1.5; pts.push([x, 0.012 * x * x - 0.1, 0]); }
  const { threads, drops } = threadThrough(pts, 0.15, 0.6, 3, { r: 0.014 });
  // a second, farther sticky thread for depth
  const back = threadThrough([[-12, -2.4, 3.5], [0, -2.0, 3.5], [12, -2.6, 3.5]], 0.15, 0.6, 5, { r: 0.014 });
  // the radial (dry, smooth) the spiral is cemented to
  threads.push({ a: [RADIAL_X, -30, 0.0], b: [RADIAL_X, 30, 0.0], r: 0.022 });
  drops.push({ c: [RADIAL_X, 0.012 * RADIAL_X * RADIAL_X - 0.1, 0], r: 0.07 }); // cement junction
  // remove free droplets right at the junction
  const dr = drops.filter((d) => Math.abs(d.c[0] - RADIAL_X) > 0.25 || d.r < 0.08);
  return { threads: threads.concat(back.threads), drops: dr.concat(back.drops, extraDrops) };
}
function sBeads(t) {
  const lt = local(t, 'beads');
  const u = lt / B.beads.dur;
  const x = mix(-2.6, 1.4, easeSine(u * 0.5 + 0.25) * 2 - 0.4);
  const cam = { pos: [x, 0.55 + 0.1 * Math.sin(lt * 0.7), -2.2], target: [x + 1.0, -0.05, 0.1], fov: 42 };
  return macroScene(t, cam, beadThread(t));
}

// ---------------- spokes: pan to a dry radial; the hairy clawed foot hooks it ----------------
const SPOKE_LEG = (() => {
  const L = 5;
  const lf = legFrame([0, 0, 0], [0.05, -1, 0.32], [0, 0, -1], L);
  const H = [RADIAL_X, 1.6, 0];
  lf.O = add(sub(H, mul(lf.ex, L + 0.72)), mul(lf.ey, 0.45));
  return lf;
})();
function sSpokes(t) {
  const lt = local(t, 'spokes');
  const pan = easeInOut(lt / 1.4);
  const back = easeInOut((lt - 0.9) / 2.2);
  const xs = 1.4;
  const camA = { pos: [mix(xs, RADIAL_X - 0.9, pan), 0.55, -2.2], target: [mix(xs + 1.0, RADIAL_X, pan), -0.05, 0.1], fov: 42 };
  const camB = { pos: [RADIAL_X + 3.2, 0.2, -9.5], target: [RADIAL_X + 0.2, 1.9, 0], fov: 42 };
  const cam = camLerp(camA, camB, back);
  const desc = easeOut((lt - 1.0) / 1.7);
  const grip = easeInOut((lt - 2.6) / 0.5);
  const leg = { ...SPOKE_LEG, O: add(SPOKE_LEG.O, add(mul([0.6, 7, -1.2], 1 - desc), mul(SPOKE_LEG.ey, -0.08 * grip))) };
  const bt = beadThread(t);
  return macroScene(t, cam, { leg, threads: bt.threads, drops: bt.drops });
}

// ---------------- leg macro (hairs / driptip / coat / washed) ----------------
// Side view of the tarsus (axis vertical on screen, distal down). The glue line runs along the hairy
// contact side (ey), resting on seta tips, so the gap between glue and skin is visible.
const LEG0 = legFrame([0, 3.6, 0], [0.1, -1, 0], [0, 0, -1], 5);
const HERO = [
  { xb: 0.85, th: 0.06, a: 0.42, l: 1.02 },
  { xb: 1.6, th: -0.1, a: 0.4, l: 0.98 },
  { xb: 2.35, th: 0.12, a: 0.44, l: 1.04 },
  { xb: 3.05, th: -0.04, a: 0.42, l: 0.95 },
];
const DROP_R = 0.15;
const legAt = (w, extra = {}) => ({ ...LEG0, O: sub(LEG0.O, mul(LEG0.ex, w)), ...extra });
const LW = (l) => add(LEG0.O, add(add(mul(LEG0.ex, l[0]), mul(LEG0.ey, l[1])), mul(LEG0.ez, l[2])));
// thread direction: mostly along the leg on screen, receding in depth
const DT = norm(add(mul(LEG0.ex, 0.62), mul(LEG0.ez, 0.78)));
const TIP_OUT = 0.82 + 0.62; // approx tip height above the leg axis (radius + seta rise)
const REST_C = LW([2.0, TIP_OUT + 0.28, 0]);   // resting line centre (slightly outside the tips)
const ANCH_A = sub(REST_C, mul(DT, 13)), ANCH_B = add(REST_C, mul(DT, 13));
const restPoint = (p) => add(ANCH_A, mul(DT, dot(sub(p, ANCH_A), DT)));
const FREE_OFF = (d) => mul(LEG0.ey, d); // shift the whole free line outward by d

function legCam(lt, a, b, u) {
  const mk = (c) => ({ pos: LW(c.pos), target: LW(c.target), fov: c.fov || 40 });
  return camLerp(mk(a), mk(b), u);
}
// hero drops + thread. pos[k]: drop centres; anchors offset by `off` (outward)
function legThread(pos, off = 0, smear = [], drag = null) {
  const A = add(ANCH_A, FREE_OFF(off)), Bq = add(ANCH_B, FREE_OFF(off));
  const sorted = pos.map((p, k) => ({ p, k, s: dot(sub(p, A), DT) })).sort((x, y) => x.s - y.s);
  const pts = [A, ...sorted.map((o) => o.p), Bq];
  const threads = [];
  for (let i = 0; i < pts.length - 1; i++) threads.push({ a: pts[i], b: pts[i + 1], r: 0.018 });
  const t1 = threadThrough([pts[0], pts[1]], DROP_R, 0.6, 21).drops;
  const t2 = threadThrough([pts[pts.length - 2], pts[pts.length - 1]], DROP_R, 0.6, 22).drops;
  const mids = [];
  for (let i = 1; i < pts.length - 2; i++) mids.push(...threadThrough([pts[i], pts[i + 1]], DROP_R * 0.9, 0.6, 30 + i).drops);
  const drops = t1.concat(t2, mids);
  pos.forEach((p, k) => drops.push({ c: p, r: DROP_R * (smear[k] ? 1.2 : 1), smear: !!smear[k] }));
  return { threads, drops };
}
const onHair = (leg, k, s, lift = 0.85) => hairPoint(leg, HERO[k], s, DROP_R * lift);

function sHairs(t) {
  const lt = local(t, 'hairs');
  const cu = easeInOut(lt / 3.2);
  const cam = legCam(lt,
    { pos: [2.6, 1.4, -14.5], target: [2.6, 0.55, 0] },
    { pos: [2.1, 2.0, -11.2], target: [2.1, 0.75, 0.2] }, cu);
  const appr = easeInOut((lt - 1.3) / 1.7);       // free line approaches the hair tips
  const press = easeInOut((lt - 3.0) / 1.5);      // leg presses: drops slide a little toward the bases
  const leg = legAt(0);
  const pos = HERO.map((h, k) => {
    const tip = onHair(leg, k, 1.0);
    const free = add(restPoint(tip), FREE_OFF(mix(3.0, 0, appr)));
    if (appr < 1) return lerp3(free, tip, appr > 0.97 ? (appr - 0.97) / 0.03 : 0);
    return onHair(leg, k, mix(1.0, 0.62 + 0.05 * (k % 2), press));
  });
  return macroScene(t, cam, { leg, ...legThread(pos, mix(3.0, 0, appr)) });
}

// withdrawal along the tarsus axis: drops slide to the setal tips and release one by one
const RELEASE_W = [1.25, 0.6, 0.95, 1.5];
const DT_W = (lt) => 1.9 * easeInOut((lt - 0.5) / 4.2);
function releaseTime(k) { for (let q = 0; q <= 600; q++) { const tt = 0.5 + (q / 600) * 4.2; if (DT_W(tt) >= RELEASE_W[k]) return tt; } return 99; }
const REL_T = RELEASE_W.map((_, k) => releaseTime(k));
function sDriptip(t) {
  const lt = local(t, 'driptip');
  const w = DT_W(lt);
  const leg = legAt(w);
  const pos = HERO.map((h, k) => {
    const s0 = 0.62 + 0.05 * (k % 2);
    if (w < RELEASE_W[k]) return onHair(leg, k, s0 + (1 - s0) * (w / RELEASE_W[k]));
    const tau = lt - REL_T[k];
    const rel = onHair(legAt(RELEASE_W[k]), k, 1.0);
    const r = restPoint(rel);
    return lerp3(r, rel, Math.exp(-5 * tau) * Math.cos(16 * tau));
  });
  const cu = easeInOut(lt / B.driptip.dur);
  const cam = legCam(lt,
    { pos: [2.1, 2.0, -11.2], target: [2.1, 0.75, 0.2] },
    { pos: [1.4, 2.4, -11.0], target: [1.4, 0.85, 0.2] }, cu);
  return macroScene(t, cam, { leg, ...legThread(pos) });
}

function sCoat(t) {
  const lt = local(t, 'coat');
  const sweep = (lt % 2.5) / 2.5;
  const sheen = mix(-4, 6.5, easeInOut(sweep));
  const leg = legAt(0, { sheen });
  const ang = mix(-0.35, 0.3, easeInOut(lt / B.coat.dur));
  const cam = legCam(lt,
    { pos: [2.0, 1.2 + Math.sin(ang) * 6, -11 * Math.cos(ang)], target: [2.0, 0.6, 0] },
    { pos: [2.0, 1.2 + Math.sin(ang) * 6, -11 * Math.cos(ang)], target: [2.0, 0.6, 0] }, 0);
  // a glue line taps the hair tips and lifts away clean, beads staying round
  const tap = Math.sin(Math.PI * sat((lt - 1.0) / 3.0));
  const off = mix(2.6, 0, tap);
  const pos = HERO.map((h, k) => add(restPoint(onHair(leg, k, 1.0)), FREE_OFF(off - 0.28 + 0.02)));
  return macroScene(t, cam, { leg, ...legThread(pos, off) }, { shafts: 0.45 });
}

function sWashed(t) {
  const lt = local(t, 'washed');
  const slide = easeInOut((lt - 0.2) / 1.1);
  // washed leg pulls away sideways; the glue is stuck at the hair bases and is dragged along
  const w = easeInOut((lt - 1.4) / 2.8);
  const base = legAt(0.3 * w, { washed: true });
  const leg = { ...base, O: add(base.O, mul(LEG0.ey, -2.3 * w)) };
  const pos = HERO.map((h, k) => onHair(leg, k, mix(0.62 + 0.05 * (k % 2), 0.1, slide), mix(0.85, 0.5, slide)));
  // stretched line: anchor -> tether points on the resting line -> stuck drops
  const A = ANCH_A, Bq = ANCH_B;
  const sorted = pos.map((p) => ({ p, s: dot(sub(p, A), DT) })).sort((x, y) => x.s - y.s);
  const pts = [A];
  sorted.forEach((o, i) => {
    const r = restPoint(o.p);
    pts.push(lerp3(r, o.p, 0.12 * w), o.p);
  });
  pts.push(lerp3(restPoint(sorted[sorted.length - 1].p), sorted[sorted.length - 1].p, 0.12 * w), Bq);
  const threads = [];
  for (let i = 0; i < pts.length - 1; i++) threads.push({ a: pts[i], b: pts[i + 1], r: 0.018 });
  const drops = threadThrough([pts[0], pts[1]], DROP_R, 0.6, 21).drops.concat(threadThrough([pts[pts.length - 2], pts[pts.length - 1]], DROP_R, 0.6, 22).drops);
  pos.forEach((p) => drops.push({ c: p, r: DROP_R * (slide > 0.55 ? 1.2 : 1), smear: slide > 0.55 }));
  const tremor = w > 0.9 ? 0.03 * Math.sin(lt * 40) : 0;
  const cu = easeInOut((lt - 1.0) / 3.4);
  const cam = legCam(lt,
    { pos: [2.1, 2.0, -11.2], target: [2.1, 0.75, 0.2] },
    { pos: [1.8, 2.4 + tremor, -13.5], target: [1.8, -0.2, 0.2] }, cu);
  return macroScene(t, cam, { leg, threads, drops });
}

// ---------------- build / count / pullback: laying the sticky spiral ----------------
const ATTACH_L = [-3.4, 2.1, 0]; // last attachment, spider-local (behind, right)
function spiralFrame(f) {
  const sp = WEB.spiral;
  const i = clamp(Math.floor(f), 0, sp.length - 2);
  const T = norm([sp[i + 1].x - sp[i].x, sp[i + 1].y - sp[i].y, 0]);
  return T;
}
// spider frame given the spiral position being laid
function builderFrame(f) {
  const A = spiralPoint(WEB, f);
  const F = spiralFrame(f);
  const fr0 = frameOf([0, 0, 0], F, UP_WEB);
  const off = vecW(fr0, ATTACH_L);
  return frameOf(sub(A, off), F, UP_WEB);
}
// leg IV thrust: phase 0..1 per attachment
function thrustFoot(fr, phase, lastA, spin) {
  const rest = toWorld(fr, restFootLocal(7));
  const hook = add(lerp3(spin, lastA, 0.5), vecW(fr, [0.1, 0.45, 0]));
  const pullEnd = add(lerp3(spin, lastA, 0.35), vecW(fr, [0.5, 0.75, 0]));
  if (phase < 0.42) { const u = easeInOut(phase / 0.42); return { foot: add(lerp3(rest, hook, u), vecW(fr, [0, 0, 0.5 * Math.sin(Math.PI * u)])), via: null }; }
  if (phase < 0.8) { const u = easeInOut((phase - 0.42) / 0.38); return { foot: lerp3(hook, pullEnd, u), via: lerp3(hook, pullEnd, u) }; }
  if (phase < 0.88) {
    const u = easeOut((phase - 0.8) / 0.08);
    // withdraw along the leg's own long axis (back toward the body)
    const axis = norm(sub(pullEnd, toWorld(fr, [-0.4, 0.5, 0.9])));
    return { foot: sub(pullEnd, mul(axis, 1.4 * u)), via: null };
  }
  const u = easeInOut((phase - 0.88) / 0.12);
  const axis = norm(sub(pullEnd, toWorld(fr, [-0.4, 0.5, 0.9])));
  return { foot: lerp3(sub(pullEnd, mul(axis, 1.4)), rest, u), via: null };
}

function builderScene(t, f, cam, opts = {}) {
  const segL = 3.4;
  const pathAt = (s) => { const fr = builderFrame(s / segL); return { P: fr.P, F: fr.F, U: fr.U }; };
  const fr = builderFrame(f);
  const feet = opts.still ? [0, 1, 2, 3, 4, 5, 6, 7].map((i) => toWorld(fr, restFootLocal(i))) : gaitFeet(pathAt, f * segL, { stride: 1.5 });
  const spin = toWorld(fr, [-2.86, 0, 0.5]);
  const lastIdx = Math.floor(f);
  const lastA = spiralPoint(WEB, lastIdx);
  let via = null;
  const phase = opts.phase ?? f - Math.floor(f);
  if (!opts.noThrust) {
    const th = thrustFoot(fr, phase, lastA, spin);
    feet[7] = th.foot; via = th.via;
  }
  const sp = new Obj('spider');
  buildSpider(sp, { fr, feet, bob: 0.03 * Math.sin(f * 6.28), poleOut: [null, null, null, null, null, null, null, 0.6] });
  const web = { upTo: lastIdx, tail: spin, tailVia: via };
  const pts = opts.points || [];
  return { sc: webScene(t, cam, [sp], { web, points: pts, shafts: opts.shafts }), fr, feet, spin, lastA };
}

function sBuild(t) {
  const lt = local(t, 'build');
  const f = spiralIndexAt(t);
  const fr = builderFrame(f);
  const tgt = toWorld(fr, [-1.6, 0.4, 0]);
  const u = easeInOut(lt / B.build.dur);
  const cam = camLerp(
    { pos: add(tgt, [5.5, -6, -12]), target: tgt, fov: 40 },
    { pos: add(tgt, [7, -7.5, -15]), target: tgt, fov: 40 }, u);
  return builderScene(t, f, cam).sc;
}

function sCount(t) {
  const lt = local(t, 'count');
  const f = spiralIndexAt(t);
  const frNow = builderFrame(f);
  const fr0 = builderFrame(spiralIndexAt(B.count.t0));
  const tgt0 = toWorld(fr0, [-1.6, 0.4, 0]);
  const tgtNow = toWorld(frNow, [-1.6, 0.4, 0]);
  const u = easeInOut(lt / 1.4);
  const follow = lerp3(tgt0, tgtNow, easeInOut(lt / 0.5));
  const cam = camLerp(
    { pos: add(follow, [7, -7.5, -15]), target: follow, fov: 40 },
    { pos: [4, -6, -66], target: [0, 0.5, 0], fov: 42 }, u);
  const fast = lt > 0.6 && lt < B.count.dur - 0.4;
  return builderScene(t, f, cam, { noThrust: fast }).sc;
}

function sPullback(t) {
  const lt = local(t, 'pullback');
  const f = 390 + 0.0;
  const cyc = 2.5;
  const phase = ((lt + 0.3) % cyc) / cyc;
  const fr = builderFrame(f);
  const camPos = toWorld(fr, [-5.0 + 0.3 * Math.sin(lt * 0.5), 3.4, 11.5]);
  const camTgt = toWorld(fr, [-2.9, 1.2, 0.3]);
  const cam = { pos: add(camPos, [0.2 * Math.sin(lt * 0.6), 0, 0]), target: camTgt, fov: 40 };
  // afterimage trail of the foot along the withdrawal
  const pts = [];
  const spin = toWorld(fr, [-2.86, 0, 0.5]);
  const lastA = spiralPoint(WEB, Math.floor(f));
  if (phase > 0.8 && phase < 0.97) {
    for (let k = 0; k < 7; k++) {
      const ph = Math.max(0.8, phase - k * 0.012);
      const p = thrustFoot(fr, ph, lastA, spin).foot;
      pts.push(p[0], p[1], p[2], 0.07, 1, 0.95, 0.75, 0.9 - k * 0.11, 0);
    }
  }
  return builderScene(t, f + 0.0001, cam, { still: true, phase, points: pts }).sc;
}

// ---------------- answer: finished orb, spider at the hub ----------------
function sAnswer(t) {
  const lt = local(t, 'answer');
  const P = [0, 0.4, 0];
  const fr = frameOf(P, [0, -1, 0], UP_WEB);
  const feet = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => toWorld(fr, restFootLocal(i)));
  const wave = Math.sin(Math.PI * sat((lt - 2.0) / 1.4));
  for (const i of [0, 4]) {
    const side = i < 4 ? -1 : 1;
    const up = toWorld(fr, [3.4, side * 1.3, 2.2 + 0.4 * Math.sin(lt * 10)]);
    feet[i] = lerp3(feet[i], up, wave);
  }
  const sp = new Obj('spider');
  buildSpider(sp, { fr, feet, palp: wave });
  const u = easeInOut(lt / 4.5);
  const cam = camLerp(
    { pos: [5, -5, -17], target: [0, 0.2, 0], fov: 40 },
    { pos: [3, -4, -68], target: [0, 1.0, 0], fov: 42 }, u);
  return webScene(t, cam, [sp, twigs()], { shafts: 0.7, dustSpread: 50 });
}

export function sceneAt(t) {
  const b = beatAt(t);
  switch (b.name) {
    case 'hook': return sHook(t);
    case 'trap': return sTrap(t);
    case 'beads': return sBeads(t);
    case 'spokes': return sSpokes(t);
    case 'build': return sBuild(t);
    case 'count': return sCount(t);
    case 'hairs': return sHairs(t);
    case 'driptip': return sDriptip(t);
    case 'pullback': return sPullback(t);
    case 'coat': return sCoat(t);
    case 'washed': return sWashed(t);
    case 'answer': return sAnswer(t);
  }
}
