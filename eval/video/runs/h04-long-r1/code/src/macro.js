// Macro shots of the hind-leg tarsus: branched setae, glue droplets sliding to the tips,
// staggered release, non-stick coat, and a shaved (setae-scraped) leg that stays stuck.
// Scale from Briceño & Eberhard 2012: droplet dia 0.058 mm, seta base dia 0.0134 mm, tarsus dia ~0.38 mm.
// 1 unit = 1/26.9 mm -> tarsus radius 5.1, droplet radius 0.78. Setae are drawn sparser than life for legibility.
// Leg axis = +y (distal), camera sits on +x side looking down, world "up" = +z.
'use strict';
const E = require('./engine');
const { add, sub, mul, norm, len, dot, cross, lerp3, clamp, mix, ease, easeIO, easeOut, easeIn, hash1, hash2, sstep, vnoise2 } = E;
const { B, lt } = require('./beats');

E.defMat(30, ['#26140a', '#5a3214', '#9c5c26'], { rim: '#ffc878', spec: 0.5, shin: 16 }); // cuticle
E.defMat(31, ['#4a2a10', '#9a6024', '#e8a848'], { rim: '#ffe6a8', spec: 0.5, shin: 30 }); // seta
E.defMat(32, ['#2a180c', '#5e3c20', '#a07248'], { rim: '#e0b070', spec: 1, shin: 50 }); // claw
E.defMat(10, ['#a05a12', '#eaa630', '#ffe08a'], { rim: '#fff4c8', spec: 1, shin: 70, emit: 0.08 }); // glue
E.defMat(11, ['#a08050', '#e8cf98', '#fff2d0'], { rim: '#ffffff', spec: 0.6 }); // silk line

const R = 5.1;
const YTIP = 13; // leg coords of tarsus tip
const SY = 1.0, NT = 30, DT = (Math.PI * 2) / NT;
const TILT = 0.42, CT = Math.cos(TILT), ST = Math.sin(TILT);
const DROP_R = 0.78;
const Y0 = 1.0; // world y of the glue line

const legR = (ly) => R * (1 - 0.3 * sstep(YTIP - 9, YTIP, ly));

function setaParams(i, j) {
  const th = (j + 0.5 + (hash2(i * 1.3, j * 7.1) - 0.5) * 0.75) * DT;
  const yb = (i + 0.5 + (hash2(i * 3.7 + 1, j * 1.9) - 0.5) * 0.8) * SY;
  const L = 3.0 + 1.2 * hash2(i + 11.1, j + 3.3);
  return [th, yb, L];
}

const IMIN = -40, IMAX = 20;
const TB = new Float64Array((IMAX - IMIN) * NT * 13);
for (let i = IMIN; i < IMAX; i++) for (let j = 0; j < NT; j++) {
  const [tb, yb, L] = setaParams(i, j);
  const sx = Math.sin(tb), sz = Math.cos(tb);
  const o = ((i - IMIN) * NT + j) * 13;
  const rb = legR(yb) - 0.1;
  const bx = sx * rb, bz = sz * rb;
  const dx = sx * ST, dy = CT, dz = sz * ST;
  const s0 = 0.28 + 0.1 * hash2(i, j + 5);
  const ba = TILT + 0.6;
  TB[o] = bx; TB[o + 1] = yb; TB[o + 2] = bz; TB[o + 3] = dx; TB[o + 4] = dy; TB[o + 5] = dz; TB[o + 6] = L;
  TB[o + 7] = bx + dx * L * s0; TB[o + 8] = yb + dy * L * s0; TB[o + 9] = bz + dz * L * s0;
  TB[o + 10] = sx * Math.sin(ba); TB[o + 11] = sz * Math.sin(ba);
  TB[o + 12] = yb < YTIP - 1.5 ? 1 : 0;
}
const BRY = Math.cos(TILT + 0.6);

let LEGY = 0, SETAE = true, MAT = 30, SHEEN_T = 0;
let CLEAR_Y = 1e9, CLEAR_X = 0, CLEAR_R = 0; // setae-free patch (leg coords) for the coat close-up

function sdTaper(px, py, pz, bx, by, bz, dx, dy, dz, L, r1, r2) {
  const qx = px - bx, qy = py - by, qz = pz - bz;
  let h = (qx * dx + qy * dy + qz * dz) / L;
  h = h < 0 ? 0 : h > 1 ? 1 : h;
  const ex = qx - dx * L * h, ey = qy - dy * L * h, ez = qz - dz * L * h;
  return Math.sqrt(ex * ex + ey * ey + ez * ez) - (r1 + (r2 - r1) * h);
}

function legDist(x, ly, z) {
  if (ly > YTIP) return Math.sqrt(x * x + (ly - YTIP) * (ly - YTIP) + z * z) - legR(YTIP);
  return (Math.sqrt(x * x + z * z) - legR(ly)) * 0.96;
}

function setaeDist(x, y, z) {
  const ly = y - LEGY;
  const d = legDist(x, ly, z);
  if (!SETAE) { MAT = 30; return d; }
  const rho = Math.sqrt(x * x + z * z);
  if (rho > R + 2.0 || ly > YTIP + 3) { MAT = 30; return Math.min(d, Math.max(rho - R - 1.8, ly - YTIP - 2.5)); }
  const th = Math.atan2(x, z);
  const j0 = Math.floor(th / DT), i0 = Math.floor(ly / SY);
  let ds = d + 0.5;
  const ia = Math.max(IMIN, i0 - 4), ib = Math.min(IMAX - 1, i0 + 1);
  for (let i = ia; i <= ib; i++) {
    for (let jj = j0 - 1; jj <= j0 + 1; jj++) {
      const j = ((jj % NT) + NT) % NT;
      const o = ((i - IMIN) * NT + j) * 13;
      if (!TB[o + 12]) continue;
      if (CLEAR_R > 0 && (TB[o] - CLEAR_X) * (TB[o] - CLEAR_X) + (TB[o + 1] - CLEAR_Y) * (TB[o + 1] - CLEAR_Y) < CLEAR_R * CLEAR_R) continue;
      const L = TB[o + 6];
      const bx = TB[o], by = TB[o + 1], bz = TB[o + 2], dx = TB[o + 3], dy = TB[o + 4], dz = TB[o + 5];
      const mx = bx + dx * L * 0.5 - x, my = by + dy * L * 0.5 - ly, mz = bz + dz * L * 0.5 - z;
      const rr = L * 0.5 + 0.3 + ds;
      if (mx * mx + my * my + mz * mz > rr * rr) continue;
      const s1 = sdTaper(x, ly, z, bx, by, bz, dx, dy, dz, L, 0.2, 0.035);
      if (s1 < ds) ds = s1;
      const s2 = sdTaper(x, ly, z, TB[o + 7], TB[o + 8], TB[o + 9], TB[o + 10], BRY, TB[o + 11], 0.85, 0.1, 0.03);
      if (s2 < ds) ds = s2;
    }
  }
  MAT = ds < d ? 31 : 30;
  return E.smin(d, ds, 0.14);
}

// ---------- droplets (hosts are real grid setae under the line) ----------
const THETAS = [-0.66, -0.22, 0.22, 0.66];
const DROPS = THETAS.map((th0, k) => {
  const j = ((Math.floor(th0 / DT) % NT) + NT) % NT;
  let best = null, bd = 1e9;
  for (const jj of [j, (j + 1) % NT, (j + NT - 1) % NT]) for (let i = -6; i <= 3; i++) {
    const [tb, yb, L] = setaParams(i, jj);
    const f = (Y0 - yb) / CT / L;
    let dth = Math.abs(tb - th0); if (dth > Math.PI) dth = Math.abs(dth - Math.PI * 2);
    const score = Math.abs(f - 0.55) + dth * 0.8;
    if (f > 0.25 && f < 0.85 && score < bd) { bd = score; best = { i, j: jj, tb, yb, L }; }
  }
  return { ...best, k, th0, r: DROP_R * (0.9 + 0.2 * hash1(k + 4)) };
});
function setaPoint(dp, s, legY) {
  const sx = Math.sin(dp.tb), sz = Math.cos(dp.tb), rb = legR(dp.yb) - 0.1;
  return [sx * (rb + ST * s), dp.yb + legY + CT * s, sz * (rb + ST * s)];
}
const restOf = (dp, h) => [Math.sin(dp.tb) * (R + h), Y0, Math.cos(dp.tb) * (R + h)];

// ---------- timeline ----------
function legYAt(t) {
  const th = lt(t, 'hairs'), tt = lt(t, 'tips');
  if (t < B('tips').start) return 0.9 * sstep(3.0, 4.6, th); // gentle thrust: drops slide toward the bases
  if (t < B('coat').start) {
    const total = B('tips').dur + B('onebyone').dur;
    const u = clamp(tt / total, 0, 1);
    return 0.9 - 7.0 * (0.1 * u + 0.9 * easeIO(u)); // withdraw along the leg's axis
  }
  return 0;
}
// release: each drop clings to its seta tip until a staggered moment in 'onebyone'
// (setae are not in regular rows, so drops let go one at a time, not all together)
function tipCross(dp) {
  for (let q = B('tips').start; q <= B('coat').start; q += 1 / 240) if (Y0 - (dp.yb + legYAt(q) + dp.L * CT) > 0) return q;
  return B('coat').start;
}
const CROSS = DROPS.map(tipCross);
const ORDER = DROPS.map((d, k) => k).sort((a, b) => CROSS[a] - CROSS[b]);
const REL = new Array(DROPS.length);
ORDER.forEach((k, n) => { REL[k] = Math.max(CROSS[k] + 0.3, B('onebyone').start + 0.35 + n * 0.85); });

function dropState(dp, t) {
  const th = lt(t, 'hairs');
  const legY = legYAt(t);
  const rest = restOf(dp, 2.6);
  const sBranch = 0.36 * dp.L;
  const descent = 1 - sstep(1.2, 2.8, th);
  let s = (Y0 - dp.yb - legY) / CT;
  if (t < B('tips').start + 1) s = Math.max(s, sBranch);
  const tr = REL[dp.k];
  if (t >= tr) {
    const relT = t - tr;
    const k = Math.exp(-relT * 5) * Math.cos(relT * 20);
    const fromTip = setaPoint(dp, dp.L, legYAt(tr));
    return { p: lerp3(rest, fromTip, k), neck: null, stretch: 0 };
  }
  if (s > dp.L) {
    const tip = setaPoint(dp, dp.L, legY);
    const hang = clamp((Y0 - tip[1]) / 1.0, 0, 1.2);
    const out = [Math.sin(dp.tb) * 0.35, 0, Math.cos(dp.tb) * 0.35];
    const p = add(lerp3(restOf(dp, ST * dp.L + 0.3), tip, 0.5), out);
    return { p, neck: tip, stretch: hang };
  }
  let p = setaPoint(dp, s, legY);
  p = add(p, [Math.sin(dp.tb) * 0.3, 0, Math.cos(dp.tb) * 0.3]);
  if (descent > 0) p = lerp3(p, restOf(dp, 6.5), easeIn(descent));
  return { p, neck: null, stretch: 0 };
}

function shavedState(dp, t) {
  const ts = lt(t, 'shaved');
  const contact = sstep(0.3, 1.3, ts);
  const pull = easeIO((ts - 1.7) / 2.6) * 2.6;
  const jig = 0.1 * Math.sin(ts * 21) * sstep(3.6, 4.0, ts) * (1 - sstep(4.8, 5.4, ts));
  const legY = -pull + jig;
  const sx = Math.sin(dp.th0), sz = Math.cos(dp.th0);
  const patch = [sx * (R + 0.15), Y0 + legY, sz * (R + 0.15)];
  const free = restOf({ tb: dp.th0 }, 6.5);
  const onSurf = [sx * (R + 0.55), Y0, sz * (R + 0.55)];
  let p = lerp3(free, onSurf, easeOut(contact));
  // the line holds the drop near Y0 and lifts it; the wetted patch moves with the leg
  const held = [sx * (R + 1.5), Y0 - pull * 0.25 + jig * 0.5, sz * (R + 1.5)];
  p = lerp3(p, held, sstep(1.7, 3.6, ts));
  return { p, patch: contact > 0.98 ? patch : null, flat: contact, legY, sx, sz };
}

// ---------- scene ----------
const scene = {
  bounds: [{ c: [0, 0, 0], r: 80 }],
  skyUp: [0.2, 0, 1],
  aoScale: 0.3,
  shadowMax: 7,
  maxSteps: 120,
  eps: 0.0009,
  _m: -1,
  map(x, y, z) {
    const a = setaeDist(x, y, z);
    const m = MAT;
    const b = E.NP ? E.mapPrims(x, y, z) : 1e9;
    if (b < a) scene._m = E.LAST; else { scene._m = -1; MAT = m; }
    return E.smin(a, b, 0.16);
  },
  matAt(x, y, z) {
    this.map(x, y, z);
    if (this._m >= 0) return { mat: E.P[this._m * E.STRIDE + 1], obj: 3 };
    const mat = MAT;
    const info = { mat, obj: mat === 31 ? 2 : 1 };
    if (mat === 30) {
      const ly = y - LEGY;
      info.lumAdd = (vnoise2(Math.atan2(x, z) * 25, ly * 3) - 0.5) * 0.14;
      if (SHEEN_T > 0) {
        const band = Math.sin(ly * 1.6 + Math.atan2(x, z) * 7 - SHEEN_T * 4.0);
        if (band > 0.82) { info.lumAdd += 0.4 * SHEEN_T; info.emit = 0.1 * SHEEN_T; }
      }
    }
    if (mat === 31 && SHEEN_T > 0) {
      const ly = y - LEGY;
      if (Math.sin(ly * 1.6 - SHEEN_T * 4.0 + 1) > 0.85) info.emit = 0.08 * SHEEN_T;
    }
    return info;
  },
  background(dx, dy, dz, px, py) {
    const g = clamp(0.5 + dz * 0.9, 0, 1);
    let r = mix(0.16, 0.5, g), gg = mix(0.09, 0.29, g), b = mix(0.04, 0.12, g);
    const yaw = Math.atan2(dy, dx), pitch = Math.asin(clamp(dz, -1, 1));
    const cs = 0.2;
    const cx = Math.floor(yaw / cs), cy = Math.floor(pitch / cs);
    for (let oy = -1; oy <= 1; oy++) for (let ox = -1; ox <= 1; ox++) {
      const ix = cx + ox, iy = cy + oy;
      if (hash2(ix * 3.1, iy * 1.7) > 0.45) continue;
      const bx = (ix + 0.5 + (hash2(ix, iy) - 0.5) * 0.6) * cs, by = (iy + 0.5 + (hash2(iy, ix) - 0.5) * 0.6) * cs;
      const rr = cs * (0.12 + 0.18 * hash2(ix + 2, iy + 7));
      const d = Math.sqrt((yaw - bx) * (yaw - bx) + (pitch - by) * (pitch - by)) / rr;
      if (d < 1) { const k = (0.14 + 0.16 * hash2(ix, iy + 9)) * (d > 0.8 ? 1.35 : 1); r += k; gg += k * 0.72; b += k * 0.35; }
    }
    return [r, gg, b];
  },
};

const VIEW = norm([18, 0, 16]); // camera offset direction from target (elevated, on +x side)
function camAt(target, dist, fov) {
  E.setCamera(add(target, mul(VIEW, dist)), target, fov, 0, [0, 0, 1]);
}

function addClaws(legY) {
  const tipY = YTIP + legY;
  const rT = legR(YTIP);
  for (const cx of [-0.9, 0, 0.9]) {
    const med = cx === 0;
    const a = [cx, tipY + rT * 0.75, med ? -0.6 : 0.4];
    const b = [cx * 1.2, tipY + rT + (med ? 1.0 : 1.6), med ? -0.8 : 0.5];
    const c = [cx * 1.2, tipY + rT + (med ? 1.6 : 2.4), med ? -1.6 : -0.6];
    E.rcone(32, 4, a, b, 0.5, 0.32, 0.25);
    E.rcone(32, 4, b, c, 0.32, 0.08, 0.1);
  }
}

function renderMacro(t, name) {
  E.resetPrims();
  E.light.dir = norm([0.35, -0.55, 0.75]);
  E.light.rimDir = norm([-0.7, 0.25, 0.5]);
  E.light.key = [1.0, 0.86, 0.62];
  E.light.fog = [0.3, 0.17, 0.07];
  E.light.fogD = 0.008;
  E.light.shadowK = 10;
  E.light.aoOn = true;
  SETAE = name !== 'shaved';
  SHEEN_T = 0; CLEAR_R = 0;

  if (name === 'hairs' || name === 'tips' || name === 'onebyone') {
    LEGY = legYAt(t);
    addClaws(LEGY);
    const pts = [];
    for (const dp of DROPS) {
      const st = dropState(dp, t);
      pts.push(st.p);
      E.sphere(10, 3, st.p, dp.r * (1 - 0.1 * st.stretch), 0.0);
      if (st.neck) E.rcone(10, 3, st.p, st.neck, dp.r * 0.4, 0.07, 0.15);
    }
    const chain = [[-15, Y0, 1.5], ...pts, [15, Y0, 1.5]];
    for (let i = 0; i < chain.length - 1; i++) E.capsule(11, 3, chain[i], chain[i + 1], 0.07, 0.0);
    if (name === 'hairs') {
      const u = easeIO(lt(t, 'hairs') / 4.2);
      camAt(lerp3([0, 7.5, 2.5], [0, Y0 + 0.6, R + 0.6], u), mix(62, 24, u), 40);
    } else {
      const u = easeIO((t - B('tips').start) / (B('tips').dur + B('onebyone').dur));
      camAt(lerp3([0, Y0 + 0.6, R + 0.6], [0, Y0 - 0.3, R + 1.0], u), mix(24, 21, u), 40);
    }
  } else if (name === 'coat') {
    const tc = lt(t, 'coat');
    SHEEN_T = sstep(0.2, 1.0, tc);
    LEGY = -2.4 * easeIO((tc - 2.5) / 1.8);
    CLEAR_X = 0.25; CLEAR_Y = Y0 - 1.6; CLEAR_R = 2.3;
    const th0 = 0.05;
    const nrm = [Math.sin(th0), 0, Math.cos(th0)];
    const base = [nrm[0] * R, Y0, nrm[2] * R];
    const lift = easeOut((tc - 2.9) / 1.0);
    const r = 0.8;
    // beaded drop: touches only a small spot (high contact angle), lifts away clean
    const touch = add(base, mul(nrm, r * 0.94));
    const away = add(add(base, [0, 0.3, 0]), mul(nrm, r + 1.8));
    const c = lerp3(touch, away, lift);
    E.sphere(10, 3, c, r, 0);
    E.capsule(11, 3, [-15, Y0, 1.5], c, 0.07, 0);
    E.capsule(11, 3, c, [15, Y0, 1.5], 0.07, 0);
    const u = easeIO(tc / B('coat').dur);
    camAt(lerp3([0.3, Y0 - 0.6, R + 0.8], [0.3, Y0 - 0.9, R + 1.2], u), mix(15, 13, u), 38);
  } else if (name === 'shaved') {
    const ts = lt(t, 'shaved');
    const pts = [];
    let legY = 0;
    for (const dp of DROPS) {
      const st = shavedState(dp, t);
      legY = st.legY;
      pts.push(st.p);
      if (st.patch) {
        const n = [st.sx, 0, st.sz];
        const bas = E.addBasis([n[2], 0, -n[0]], [0, 1, 0], n);
        E.ellipsoid(10, 3, st.patch, [dp.r * 1.2, dp.r * 1.3, dp.r * 0.35], bas, 0.2);
        E.rcone(10, 3, st.patch, st.p, dp.r * 0.5, dp.r * 0.35, 0.2);
      }
      E.sphere(10, 3, st.p, dp.r * mix(1, 0.8, st.flat), 0.2);
    }
    LEGY = legY;
    const chain = [[-15, Y0, 1.5], ...pts, [15, Y0, 1.5]];
    for (let i = 0; i < chain.length - 1; i++) E.capsule(11, 3, chain[i], chain[i + 1], 0.07, 0.0);
    const u = easeIO(ts / B('shaved').dur);
    camAt(lerp3([0, Y0 + 0.6, R + 0.6], [0, Y0 - 0.4, R + 0.8], u), mix(23, 20, u), 40);
  }

  E.renderSDF(scene);
  E.outline([0.12, 0.07, 0.04], 0.06);
  E.bloom(0.8, 0.5);
}

module.exports = { renderMacro, DROPS, REL };
