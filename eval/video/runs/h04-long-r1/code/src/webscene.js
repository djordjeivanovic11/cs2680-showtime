// Shots that take place on the web: hook, trap, cross, spokes, kick, again, answer.
'use strict';
const E = require('./engine');
const { add, sub, mul, norm, len, dot, cross, lerp3, clamp, mix, ease, easeIO, easeOut, easeIn, hash1, sstep } = E;
const { buildSpider, spiderMat, buildFly, spiderState } = require('./creatures');
const WEB = require('./web');
const { makeSky, shaftsOverlay } = require('./sky');
const { B, lt } = require('./beats');

E.defMat(23, ['#a88a5c', '#e8d4a8', '#fff6e0'], { rim: '#ffffff', spec: 0.3 }); // silk wrap

const SUN = norm([-0.38, 0.5, -0.78]); // sun behind web, upper-left (visible in frame)
const KEY = norm([-0.55, 0.62, 0.55]); // key on the subject
const FLY_P = [6.4, 7.6, 0];
const FLY_Y = norm([0.5, 0.86, 0]);

// ---------- web displacement ----------
function makeDisp(t) {
  const tHit = B('trap').start + 0.9;
  const tEnd = B('answer').start;
  return (p) => {
    const r = Math.sqrt(p[0] * p[0] + p[1] * p[1]);
    let z = 0.12 * Math.sin(t * 1.1 + p[0] * 0.07 + p[1] * 0.05) * (r / 35);
    if (t > tHit && t < tEnd) {
      const dt = t - tHit;
      const rr = Math.sqrt((p[0] - FLY_P[0]) * (p[0] - FLY_P[0]) + (p[1] - FLY_P[1]) * (p[1] - FLY_P[1]));
      z -= 1.4 * Math.exp(-dt * 2.0) * Math.exp(-(rr * rr) / 60) * Math.cos(dt * 13 - rr * 0.5);
      z -= 0.35 * Math.exp(-(rr * rr) / 30) * (1 - Math.exp(-dt * 3));
      z += 0.05 * Math.sin(t * 47) * Math.exp(-(rr * rr) / 6) * (t < B('spokes').end ? 1 : 0);
    }
    return [0, 0, z];
  };
}

// ---------- spider path for finished-web shots ----------
const HUB_O = [0, 0.8, 0];
const toFly = norm(sub(FLY_P, HUB_O));
const NEAR_FLY = sub(FLY_P, mul(toFly, 3.6));
const MID_FLY = sub(FLY_P, mul(toFly, 5.6));

function angleLerpDir(a, b, u) {
  const aa = Math.atan2(a[1], a[0]); let bb = Math.atan2(b[1], b[0]);
  let d = bb - aa; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI;
  const c = aa + d * u; return [Math.cos(c), Math.sin(c), 0];
}

function spiderOnWeb(t) {
  // returns {origin, fwd, phase, footFn, bob}
  const tc = lt(t, 'cross'), ts = lt(t, 'spokes'), ta = lt(t, 'answer');
  const down = [0, -1, 0];
  if (t < B('cross').start) {
    // idle at hub, head down. front-leg taps during hook; legs I lift in alarm at fly impact
    const th = t;
    const alarm = sstep(B('trap').start + 1.2, B('trap').start + 1.6, t);
    const footFn = (li, s, foot) => {
      let f = foot;
      const sway = 0.08 * Math.sin(th * 2.1 + li * 1.7 + s);
      f = add(f, [sway, 0.05 * Math.sin(th * 1.7 + li), 0]);
      if (li === 0 && s === -1) { const tap = Math.max(0, Math.sin((th - 1.6) * 6)) * sstep(1.4, 1.7, th) * (1 - sstep(3.2, 3.5, th)); f = add(f, [0, 0, tap * 1.2]); }
      if (li <= 1) {
        // alarm: legs I (and a bit II) lifted, pointing toward the fly
        const k = alarm * (li === 0 ? 1 : 0.4) * (1 - sstep(B('cross').start - 0.05, B('cross').start + 0.3, t));
        const liftTo = add(lerp3(f, add(HUB_O, mul(toFly, 4)), 0.2 * k), [0, 0, (li === 0 ? 1.8 : 0.7) * k]);
        f = lerp3(f, liftTo, k > 0 ? 1 : 0);
      }
      return f;
    };
    return { origin: HUB_O, fwd: down, footFn, bob: 0.04 * Math.sin(t * 2.3) + 0.15 * alarm };
  }
  if (t < B('spokes').start) {
    // turn (0-0.7s), run to MID_FLY (0.7-3.4s), slow (3.4-4.5)
    const turnU = easeIO(tc / 0.7);
    const fwd = angleLerpDir(down, toFly, turnU);
    const runU = easeIO((tc - 0.6) / 3.2);
    const origin = lerp3(HUB_O, MID_FLY, runU);
    const dist = len(sub(origin, HUB_O)) + turnU * 1.6;
    return { origin, fwd, phase: dist / 2.4, footFn: (li, s, f) => WEB.snapToRadial(f), bob: 0.06 * Math.sin(dist * 5.2) };
  }
  if (t < B('kick').start) {
    const u = easeIO(ts / 4.6);
    const origin = lerp3(MID_FLY, NEAR_FLY, u);
    const dist = len(sub(MID_FLY, HUB_O)) + 1.6 + len(sub(origin, MID_FLY));
    return { origin, fwd: toFly, phase: dist / 2.4, footFn: (li, s, f) => WEB.snapToRadial(f), bob: 0.04 * Math.sin(dist * 5.2) };
  }
  // answer: back at hub, head down; waves a hind leg at the end
  const footFn = (li, s, foot) => {
    let f = add(foot, [0.06 * Math.sin(t * 2 + li * 1.7 + s), 0, 0]);
    if (li === 3 && s === 1) {
      const w = sstep(4.4, 4.9, ta) * (1 - sstep(6.4, 6.9, ta));
      f = add(f, [1.8 * w * Math.sin((ta - 2.6) * 6), 1.6 * w, 1.6 * w]);
    }
    return f;
  };
  return { origin: HUB_O, fwd: down, footFn, bob: 0.04 * Math.sin(t * 2.3) };
}

// ---------- cameras ----------
function cameraFor(t, sp) {
  const name = require('./beats').beatAt(t).name;
  if (name === 'hook') {
    const u = easeIO(t / B('hook').dur);
    return { pos: lerp3([4, -3.5, 19], [2.2, -1.5, 13.5], u), target: lerp3([0, -1.5, 0], [0, -1.0, 0], u), fov: 44 };
  }
  if (name === 'trap') {
    const u = easeOut(lt(t, 'trap') / 1.2);
    const target = lerp3([0.5, -0.5, 0], [3.4, 3.6, 0], u);
    return { pos: add(target, lerp3([2.2, -1.0, 13.5], [3.5, -4, 21], u)), target, fov: 46 };
  }
  if (name === 'cross') {
    const target = add(lerp3(sp.origin, FLY_P, 0.2), [0, 0, 0.5]);
    const back = mul(toFly, -1);
    return { pos: add(target, [back[0] * 8 + 3.5, back[1] * 8 - 1, 17]), target, fov: 44 };
  }
  if (name === 'spokes') {
    const u = easeIO(lt(t, 'spokes') / B('spokes').dur);
    // close on her right-side feet: they land only on the dry radials
    const X = norm(cross(sp.fwd, [0, 0, 1]));
    const target = add(sp.origin, add(mul(X, mix(3.0, 3.4, u)), mul(sp.fwd, mix(0.4, 1.2, u))));
    const pos = add(target, add(mul(sp.fwd, -2.2), [0, 0, mix(7.0, 6.0, u)]));
    return { pos, target, fov: 44, up: sp.fwd };
  }
  // answer
  const u = easeIO((lt(t, 'answer') - 0.2) / 6.8);
  const target = lerp3([0, -1.2, 0], [0, 5.5, 0], u);
  return { pos: add(target, lerp3([1.5, -1.0, 11], [4, -6, 34], u)), target, fov: 46 };
}

// ---------- building shots (kick / again) ----------
const N0 = 330; // spiral segment index where construction footage starts
function kickTimes() {
  const out = [];
  for (let i = 0; i < 4; i++) out.push(B('kick').start + 0.75 + i * 1.15);
  let tt = B('again').start + 0.15;
  let per = 0.62;
  while (tt < B('again').end - 0.15) { out.push(tt); tt += per; per = Math.max(0.34, per * 0.9); }
  return out;
}
const KICKS = kickTimes();
// kick i: contact happens at KICKS[i] + 0.45*period
function kickState(t) {
  let i = -1;
  for (let k = 0; k < KICKS.length; k++) if (t >= KICKS[k]) i = k;
  if (i < 0) return { i: -1, u: 0, per: 1 };
  const per = (i + 1 < KICKS.length ? KICKS[i + 1] : KICKS[i] + 0.4) - KICKS[i];
  return { i, u: clamp((t - KICKS[i]) / per, 0, 1), per };
}
function kicksDone(t) { // number of contacts made by time t
  let n = 0;
  for (let k = 0; k < KICKS.length; k++) {
    const per = (k + 1 < KICKS.length ? KICKS[k + 1] : KICKS[k] + 0.4) - KICKS[k];
    if (t >= KICKS[k] + per * 0.6) n++;
  }
  return n;
}

function buildPose(t) {
  const ks = kickState(t);
  // spider advances one radial per kick: in first 45% of each cycle it walks
  const walkU = ks.i < 0 ? 0 : easeIO(ks.u / 0.45);
  const n = N0 + Math.max(0, ks.i) + walkU; // continuous segment index
  const n0 = Math.floor(n), f = n - n0;
  const sa = WEB.spiral[n0], sb = WEB.spiral[n0 + 1];
  const pa = sa.b, pb = sb.b; // attachment points on radials
  const pt = lerp3(pa, pb, f);
  const r = Math.sqrt(pt[0] * pt[0] + pt[1] * pt[1]);
  const radial = [pt[0] / r, pt[1] / r, 0];
  const tang = [-radial[1], radial[0], 0];
  const origin = add(mul(radial, r - 2.2), mul(tang, 1.4));
  // attachment where line is fixed: last attached segment end
  const attachIdx = N0 + Math.max(0, ks.i);
  const attach = WEB.spiral[attachIdx - 1].b;
  return { origin, fwd: tang, radial, tang, ks, n, attach, builtOrder: attachIdx, phase: n * 0.55 };
}

// ---------- scene shared bits ----------
const sceneObj = {
  map: E.mapPrims,
  bounds: [],
  skyUp: [0, 1, 0.2],
  aoScale: 0.18,
  shadowMax: 10,
  maxSteps: 90,
  matAt(x, y, z) {
    const pi = E.LAST;
    const o = pi * E.STRIDE;
    const obj = E.P[o + 16];
    const mat = obj === 1 ? spiderMat(pi, x, y, z) : E.P[o + 1];
    return { mat, obj };
  },
  background: null,
};

function addBound(c, r) { sceneObj.bounds.push({ c, r }); }

function renderWebShot(t, name) {
  E.resetPrims();
  sceneObj.bounds = [];
  const disp = makeDisp(t);
  E.light.dir = KEY; E.light.rimDir = SUN; E.light.fogD = 0.004; E.light.fog = [0.95, 0.66, 0.34];
  E.light.key = [1.0, 0.88, 0.66]; E.light.shadowK = 8; E.light.aoOn = true;
  let cam, webOpts = { sun: SUN, disp, t, threadR: 0.028, beadRadius: 0.075, beadSpacing: 0.45 };
  const tHit0 = B('trap').start + 0.9;
  if (t > tHit0 && t < tHit0 + 2.5) {
    const dt = t - tHit0;
    webOpts.glowFn = (p) => {
      const rr = Math.sqrt((p[0] - FLY_P[0]) * (p[0] - FLY_P[0]) + (p[1] - FLY_P[1]) * (p[1] - FLY_P[1]));
      const front = dt * 14;
      return Math.max(0, 1 - Math.abs(rr - front) / 2.2) * Math.exp(-dt * 1.2) * 1.4;
    };
  }
  let counterLine = null;

  if (name === 'kick' || name === 'again') {
    const bp = buildPose(t);
    const S = 1;
    // kicking leg: right leg IV
    const ks = bp.ks;
    const spinW = (sp) => add(sp.origin, add(mul(sp.Y, -3.9), mul(sp.Z, 0.5)));
    let contactPt = null, kickAmt = 0;
    const lineAt = (sp, u) => lerp3(spinW(sp), bp.attach, u);
    const footFn = (li, s, foot) => {
      if (li === 3 && s === 1 && ks.i >= 0) {
        // thrust: 0.45->0.6 reach to line, 0.6->0.8 press, 0.8->1 withdraw along tarsus
        const u = ks.u;
        const reach = sstep(0.4, 0.58, u) * (1 - sstep(0.8, 0.98, u));
        kickAmt = reach;
        const sp = spiderState;
        const target = add(lineAt(sp, 0.16), mul(sp.X, 0.7 + 0.5 * sstep(0.56, 0.78, u)));
        contactPt = target;
        return lerp3(foot, target, reach);
      }
      return WEB.snapToRadial(foot);
    };
    buildSpider({ origin: bp.origin, fwd: bp.fwd, nrm: [0, 0, 1], phase: bp.phase, stride: 1.6, footFn, disp, bob: 0.03 * Math.sin(bp.n * 7) });
    addBound(add(bp.origin, [0, 0, 0.5]), 10.5);
    const sp = spiderState;
    // camera: behind-right of the abdomen; 'again' ends pushing into the kicking foot
    const L = (x, y, z) => add(sp.origin, add(add(mul(sp.X, x), mul(sp.Y, y)), mul(sp.Z, z)));
    if (name === 'kick') {
      const u = easeIO(lt(t, 'kick') / B('kick').dur);
      cam = { pos: L(mix(1.3, 1.1, u), mix(-6.0, -5.4, u), mix(9.5, 8.0, u)), target: L(mix(1.2, 1.0, u), -4.7, 0), fov: 46, up: sp.Y };
    } else {
      const u = easeIO(lt(t, 'again') / B('again').dur);
      const push = easeIn((lt(t, 'again') - 2.6) / 1.4);
      const foot = sp.feet[7];
      const base = { pos: L(1.1, mix(-5.4, -6.0, u), mix(8.0, 12.5, u)), target: L(1.0, mix(-4.7, -4.0, u), 0) };
      const tgt = lerp3(base.target, foot, push);
      const pos = lerp3(base.pos, add(foot, add(mul(sp.Y, -0.3), [0, 0, 1.4])), push * 0.96);
      cam = { pos, target: tgt, fov: 46, up: sp.Y };
    }
    webOpts.builtOrder = bp.builtOrder;
    // the sticky line being laid: spinnerets -> (foot if in contact) -> attachment
    counterLine = { a: spinW(sp), b: bp.attach, via: kickAmt > 0.85 ? contactPt : null };
  } else {
    const sp = spiderOnWeb(t);
    const disp0 = disp(sp.origin);
    const origin = add(sp.origin, [0, 0, disp0[2]]);
    buildSpider({ origin, fwd: sp.fwd, nrm: [0, 0, 1], phase: sp.phase, stride: 2.2, footFn: sp.footFn, disp, bob: sp.bob });
    addBound(add(origin, [0, 0, 0.5]), 10.5);
    // fly
    const tHit = B('trap').start + 0.9;
    if (t > B('trap').start && t < B('answer').start) {
      let c, X, Y, Z, wing, kick = 0;
      if (t < tHit) {
        const u = (t - B('trap').start) / 0.9;
        const from = add(FLY_P, [5, 6.5, 9]);
        c = lerp3(from, add(FLY_P, [0, 0, 0.3]), u);
        Y = norm(sub(add(FLY_P, [0, 0, 0.3]), from)); Z = norm(sub([0, 0, 1], mul(Y, dot([0, 0, 1], Y)))); X = cross(Y, Z);
        wing = 0.5 + 0.5 * Math.sin(t * 160);
      } else {
        const dt = t - tHit;
        const jig = 0.06 * Math.sin(t * 31) * Math.exp(-dt * 0.3);
        c = add(add(FLY_P, disp(FLY_P)), [jig, 0, 0.25]);
        Y = norm(add(FLY_Y, [jig * 2, 0, 0])); Z = [0, 0, 1]; X = cross(Y, Z);
        const buzz = dt < 2.5 ? 1 : 0.4 + 0.6 * (Math.sin(t * 2.3) > 0.3 ? 1 : 0);
        wing = buzz ? 0.5 + 0.5 * Math.sin(t * 120) * buzz : 0.2;
        kick = 1;
      }
      buildFly({ c, X, Y, Z, wing, kick, t, scale: 1.0 });
      addBound(c, 2.4);
    }
    if (t >= B('answer').start) {
      // wrapped prey hanging near the hub
      const c = [1.8, 3.6, 0.4];
      const b = E.addBasis([1, 0, 0], [0, 1, 0], [0, 0, 1]);
      E.ellipsoid(23, 3, c, [0.55, 0.9, 0.5], b, 0);
      addBound(c, 1.2);
    }
    cam = cameraFor(t, sp);
    if (name === 'spokes') {
      const u = lt(t, 'spokes');
      webOpts.highlightRadials = sstep(0.6, 1.4, u) * (1 - sstep(4.6, 5.4, u) * 0.6);
      webOpts.highlightGlue = sstep(2.2, 3.0, u) * 0.8 * (0.75 + 0.25 * Math.sin(u * 8));
      webOpts.beadRadius = 0.06; webOpts.beadSpacing = 0.36;
      // pulses running along spokes from each foot
      const feet = spiderState.feet;
      webOpts.pulse = (k, f) => {
        const d = WEB.dirOf(k);
        let v = 0;
        for (const ft of feet) {
          const fr = ft[0] * d[0] + ft[1] * d[1];
          const off = Math.abs(ft[0] * d[1] - ft[1] * d[0]);
          if (off > 0.25) continue;
          const pos = f * WEB.frameR[k];
          const wave = (u * 9) % 6;
          const dd = Math.abs(Math.abs(pos - fr) - wave);
          v += Math.max(0, 1 - dd / 0.8) * 0.5 * sstep(0.6, 1.4, u) * Math.exp(-wave * 0.25);
        }
        return v;
      };
    }
  }

  E.setCamera(cam.pos, cam.target, cam.fov, 0, cam.up || [0, 1, 0]);
  sceneObj.background = makeSky(SUN, t);
  E.renderSDF(sceneObj);
  E.outline([0.13, 0.08, 0.05]);
  E.drawWeb(webOpts);
  if (counterLine) {
    const { a, b, via } = counterLine;
    const segs = via ? [[a, via], [via, b]] : [[a, b]];
    for (const [p, q] of segs) {
      const c = [1.1, 0.85, 0.5];
      E.drawSeg(p, q, 0.03, c, { minAlpha: 0.6 });
      const n = Math.floor(len(sub(q, p)) / 0.4);
      for (let i = 0; i < n; i++) E.drawBall(lerp3(p, q, (i + 0.5) / n), 0.075, WEB.GLUE, { wrap: 1 });
    }
  }
  shaftsOverlay(SUN, t, 0.14);
  E.bloom(0.82, 0.55);
}

// make drawWeb available via E for convenience
E.drawWeb = WEB.drawWeb;

const CONTACTS = KICKS.map((k, i) => k + ((i + 1 < KICKS.length ? KICKS[i + 1] : k + 0.4) - k) * 0.6);
module.exports = { renderWebShot, kicksDone, KICKS, CONTACTS };
