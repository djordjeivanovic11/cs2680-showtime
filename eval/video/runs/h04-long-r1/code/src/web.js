// Orb web geometry (in plane z=0, hub at origin) + drawing as lit threads and glue beads.
'use strict';
const E = require('./engine');
const { hash1, add, sub, mul, norm, dot, len, clamp, mix, hex } = E;

const NR = 30;
const R_HUB = 2.6, R0 = 6.0, R1 = 33, SPACING = 1.05;
const radialAng = [];
for (let k = 0; k < NR; k++) radialAng.push((k / NR) * Math.PI * 2 + (hash1(k * 3.1) - 0.5) * 0.08);
// frame: irregular polygon distance per radial
const frameR = radialAng.map((a, k) => 37 + 4 * Math.sin(a * 2 + 1) + (hash1(k + 9) - 0.5) * 3);

const dirOf = (k) => [Math.cos(radialAng[k % NR]), Math.sin(radialAng[k % NR]), 0];

// spiral: walk radial to radial, radius shrinking (laid from outside in); store segments
const spiral = []; // {a:[x,y], b:[x,y], ka, kb, ra, rb, order}
{
  let r = R1, k = 0, order = 0;
  const dr = SPACING / NR;
  while (r > R0) {
    const r2 = r - dr;
    const da = dirOf(k), db = dirOf(k + 1);
    spiral.push({ a: [da[0] * r, da[1] * r, 0], b: [db[0] * r2, db[1] * r2, 0], ka: k % NR, kb: (k + 1) % NR, r, order: order++ });
    r = r2; k++;
  }
}
// hub rings (non-sticky)
const hub = [];
for (let ring = 0; ring < 5; ring++) {
  const r = 0.7 + ring * 0.45;
  for (let k = 0; k < NR; k++) {
    const da = dirOf(k), db = dirOf(k + 1);
    hub.push({ a: [da[0] * r, da[1] * r, 0], b: [db[0] * r, db[1] * r, 0] });
  }
}

const SILK = hex('#f0d08a'), GLUE = [hex('#a8641c'), hex('#f0b440'), hex('#ffe8a0')];

// thread colour: Kajiya-Kay glint + forward scatter when back-lit
function threadColor(a, b, base, sun) {
  const T = norm(sub(b, a));
  const mid = mul(add(a, b), 0.5);
  const V = norm(sub(E.cam.pos, mid));
  const Hh = norm(add(sun, V));
  const th = dot(T, Hh);
  const spec = Math.pow(Math.sqrt(Math.max(0, 1 - th * th)), 80);
  const tl = dot(T, sun);
  const diff = Math.sqrt(Math.max(0, 1 - tl * tl));
  const fwd = Math.pow(Math.max(0, -dot(V, sun)), 3);
  const k = 0.42 + 0.3 * diff + 0.55 * fwd;
  return [base[0] * k + spec * 0.9, base[1] * k + spec * 0.85, base[2] * k + spec * 0.6];
}

/**
 * draw the web.
 * opts: disp(p)->[dx,dy,dz], sun (dir toward light), builtOrder (spiral segments with order < n are drawn; Infinity = all),
 *   highlightRadials (0..1), highlightGlue (0..1), beadRadius, threadR, radialsOnly ranges
 */
function drawWeb(opts) {
  const disp = opts.disp || null;
  const sun = opts.sun;
  const P = (p) => (disp ? add(p, disp(p)) : p);
  const tr = opts.threadR || 0.03;
  const hiR = opts.highlightRadials || 0, hiG = opts.highlightGlue || 0;
  const sub_ = opts.subdiv || 1;
  // frame threads
  for (let k = 0; k < NR; k++) {
    const a = mul(dirOf(k), frameR[k]), b = mul(dirOf(k + 1), frameR[(k + 1) % NR]);
    const c = threadColor(a, b, SILK, sun);
    E.drawSeg(P(a), P(b), tr * 1.6, c, { minAlpha: 0.5 });
  }
  // radials
  const nsub = 16 * sub_;
  for (let k = 0; k < NR; k++) {
    const d = dirOf(k);
    const a0 = mul(d, 0.3), b0 = mul(d, frameR[k]);
    let col = threadColor(a0, b0, SILK, sun);
    if (hiR) {
      col = [mix(col[0], 1.15, hiR * 0.7), mix(col[1], 1.0, hiR * 0.7), mix(col[2], 0.8, hiR * 0.7)];
    }
    let prev = P(a0);
    for (let s = 1; s <= nsub; s++) {
      const p = P(E.lerp3(a0, b0, s / nsub));
      let c = col;
      if (opts.pulse) { const pu = opts.pulse(k, s / nsub); if (pu > 0) c = [c[0] + pu, c[1] + pu * 0.85, c[2] + pu * 0.5]; }
      if (opts.glowFn) { const gw = opts.glowFn(E.lerp3(a0, b0, s / nsub)); if (gw > 0) c = [c[0] + gw, c[1] + gw * 0.85, c[2] + gw * 0.5]; }
      E.drawSeg(prev, p, tr * (1 + hiR * 0.6), c, { minAlpha: 0.5 + hiR * 0.3 });
      prev = p;
    }
  }
  // hub rings
  for (const h of hub) E.drawSeg(P(h.a), P(h.b), tr * 0.8, threadColor(h.a, h.b, SILK, sun), { minAlpha: 0.4 });
  // capture spiral with glue beads
  const built = opts.builtOrder ?? Infinity;
  const beadR = opts.beadRadius || 0.07;
  const beadSp = opts.beadSpacing || 0.42;
  const gl = hiG ? GLUE.map((c) => [c[0] * (1 + hiG * 0.5), c[1] * (1 + hiG * 0.4), c[2] * (1 + hiG * 0.2)]) : GLUE;
  for (const sg of spiral) {
    if (sg.order >= built) continue;
    const a = P(sg.a), b = P(sg.b);
    let c = threadColor(sg.a, sg.b, [SILK[0] * 1.05, SILK[1] * 0.95, SILK[2] * 0.75], sun);
    if (opts.glowFn) { const gw = opts.glowFn(E.lerp3(sg.a, sg.b, 0.5)); if (gw > 0) c = [c[0] + gw, c[1] + gw * 0.85, c[2] + gw * 0.5]; }
    // projected size to choose detail
    if (!E.project(a)) continue; const ax = E.PX, ay = E.PY, az = E.PZ;
    if (!E.project(b)) continue; const bx = E.PX, by = E.PY;
    if ((ax < -40 && bx < -40) || (ax > E.W + 40 && bx > E.W + 40) || (ay < -40 && by < -40) || (ay > E.H + 40 && by > E.H + 40)) continue;
    const plen = Math.sqrt((bx - ax) * (bx - ax) + (by - ay) * (by - ay));
    const wl = len(sub(sg.b, sg.a));
    const n = Math.max(1, Math.floor(wl / beadSp));
    const subn = disp ? 3 : 1;
    let prev = a;
    for (let s = 1; s <= subn; s++) {
      const p = P(E.lerp3(sg.a, sg.b, s / subn));
      E.drawSeg(prev, p, tr * 0.8, c, { minAlpha: 0.45 });
      prev = p;
    }
    if (plen / n > 2.2) {
      for (let i = 0; i < n; i++) {
        const f = (i + 0.5 + (hash1(sg.order * 7.3 + i) - 0.5) * 0.3) / n;
        const p = P(E.lerp3(sg.a, sg.b, f));
        E.drawBall(p, beadR * (0.8 + 0.4 * hash1(i + sg.order)), gl, { wrap: 1 });
      }
    } else {
      // sparkle: beads too small to resolve -> glittering dots
      const m = Math.ceil(plen / 2);
      for (let i = 0; i < m; i++) {
        const f = (i + hash1(sg.order * 3.7 + i)) / m;
        const p = P(E.lerp3(sg.a, sg.b, f));
        if (!E.project(p)) continue;
        const ix = Math.floor(E.PX), iy = Math.floor(E.PY);
        if (ix < 0 || iy < 0 || ix >= E.W || iy >= E.H) continue;
        const idx = iy * E.W + ix; if (E.PZ > E.ZB[idx]) continue;
        const tw = hash1(sg.order * 1.3 + i * 5.1 + Math.floor((opts.t || 0) * 6 + hash1(i) * 6));
        if (tw > 0.75 + 0.2 * (1 - hiG)) E.plot(idx, gl[2][0] * 1.1, gl[2][1] * 1.1, gl[2][2], 1);
        else if (tw > 0.45) E.plot(idx, gl[1][0], gl[1][1], gl[1][2], 1);
      }
    }
  }
}

// nearest point on a radial to p (for placing feet on spokes)
function snapToRadial(p) {
  const ang = Math.atan2(p[1], p[0]);
  let best = 0, bd = 1e9;
  for (let k = 0; k < NR; k++) {
    let d = Math.abs(((ang - radialAng[k] + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
    if (d < bd) { bd = d; best = k; }
  }
  const d = dirOf(best);
  const r = Math.max(0.5, p[0] * d[0] + p[1] * d[1]);
  return [d[0] * r, d[1] * r, p[2]];
}

module.exports = { drawWeb, snapToRadial, spiral, radialAng, dirOf, NR, R0, R1, SPACING, frameR, GLUE, SILK };
