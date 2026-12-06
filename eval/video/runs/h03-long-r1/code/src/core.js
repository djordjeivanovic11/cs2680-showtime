'use strict';
// Software SDF renderer: 360x640 framebuffer, sphere tracing, pixel-art shading passes.
const W = 360, H = 640;

// ---------- palette (named roles) ----------
const PAL = {
  skyTop:   [0.34, 0.14, 0.09],
  skyMid:   [0.74, 0.33, 0.16],
  skyLow:   [1.00, 0.66, 0.36],
  sun:      [1.00, 0.95, 0.80],
  ground:   [0.80, 0.42, 0.21],
  groundLo: [0.60, 0.27, 0.13],
  hero:     [0.58, 0.19, 0.08],   // boomerang wood
  heroBand: [0.97, 0.86, 0.64],   // painted bands
  heroCut:  [0.93, 0.70, 0.45],   // inner wood
  cream:    [0.93, 0.84, 0.68],   // robot shell
  dark:     [0.33, 0.20, 0.14],   // robot joints
  visor:    [0.13, 0.07, 0.05],
  accent:   [0.96, 0.52, 0.16],
  ink:      [0.15, 0.06, 0.03],
  glow:     [1.00, 0.86, 0.52],
  glowHot:  [1.00, 0.58, 0.22],
  mesa:     [0.52, 0.22, 0.12],
  stake:    [0.95, 0.88, 0.70],
};

const BAYER = (() => {
  const m = [0,32,8,40,2,34,10,42,48,16,56,24,50,18,58,26,12,44,4,36,14,46,6,38,60,28,52,20,62,30,54,22,
    3,35,11,43,1,33,9,41,51,19,59,27,49,17,57,25,15,47,7,39,13,45,5,37,63,31,55,23,61,29,53,21];
  const a = new Float32Array(64); for (let i = 0; i < 64; i++) a[i] = (m[i] + 0.5) / 64; return a;
})();
const bayer = (x, y) => BAYER[(y & 7) * 8 + (x & 7)];

// ---------- math ----------
const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
const mix = (a, b, t) => a + (b - a) * t;
const sat = x => x < 0 ? 0 : x > 1 ? 1 : x;
function smoothstep(a, b, x) { const t = sat((x - a) / (b - a)); return t * t * (3 - 2 * t); }
function smin(a, b, k) { const h = sat(0.5 + 0.5 * (b - a) / k); return mix(b, a, h) - k * h * (1 - h); }
function hash1(n) { n = (n << 13) ^ n; n = (n * (n * n * 15731 + 789221) + 1376312589) & 0x7fffffff; return n / 0x7fffffff; }
function hash2(x, y) { return hash1((x | 0) * 1619 + (y | 0) * 31337 + 1013); }
function hash3(x, y, z) { return hash1((x | 0) * 1619 + (y | 0) * 31337 + (z | 0) * 6971 + 77); }
function vnoise(x, y) {
  const ix = Math.floor(x), iy = Math.floor(y); const fx = x - ix, fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
  const a = hash2(ix, iy), b = hash2(ix + 1, iy), c = hash2(ix, iy + 1), d = hash2(ix + 1, iy + 1);
  return mix(mix(a, b, ux), mix(c, d, ux), uy);
}

// ---------- SDF primitives (local space) ----------
function sdSphere(x, y, z, r) { return Math.sqrt(x * x + y * y + z * z) - r; }
function sdCapsule(px, py, pz, ax, ay, az, bx, by, bz, r) {
  const pax = px - ax, pay = py - ay, paz = pz - az, bax = bx - ax, bay = by - ay, baz = bz - az;
  const h = sat((pax * bax + pay * bay + paz * baz) / (bax * bax + bay * bay + baz * baz + 1e-12));
  const dx = pax - bax * h, dy = pay - bay * h, dz = paz - baz * h;
  return Math.sqrt(dx * dx + dy * dy + dz * dz) - r;
}
function sdRoundBox(x, y, z, bx, by, bz, r) {
  const qx = Math.abs(x) - bx, qy = Math.abs(y) - by, qz = Math.abs(z) - bz;
  const mx = qx > 0 ? qx : 0, my = qy > 0 ? qy : 0, mz = qz > 0 ? qz : 0;
  return Math.sqrt(mx * mx + my * my + mz * mz) + Math.min(Math.max(qx, Math.max(qy, qz)), 0) - r;
}
function sdEllipsoid(x, y, z, rx, ry, rz) {
  const k0 = Math.sqrt((x / rx) ** 2 + (y / ry) ** 2 + (z / rz) ** 2);
  const k1 = Math.sqrt((x / (rx * rx)) ** 2 + (y / (ry * ry)) ** 2 + (z / (rz * rz)) ** 2);
  return k1 > 1e-9 ? k0 * (k0 - 1) / k1 : -Math.min(rx, ry, rz);
}
function sdTorus(x, y, z, R, r) { const q = Math.sqrt(x * x + z * z) - R; return Math.sqrt(q * q + y * y) - r; }
function sdRoundCone(px, py, pz, ax, ay, az, bx, by, bz, r1, r2) {
  const bax = bx - ax, bay = by - ay, baz = bz - az;
  const l2 = bax * bax + bay * bay + baz * baz, rr = r1 - r2, a2 = l2 - rr * rr, il2 = 1 / l2;
  const pax = px - ax, pay = py - ay, paz = pz - az;
  const y = pax * bax + pay * bay + paz * baz, z = y - l2;
  const xx = pax * l2 - bax * y, xy = pay * l2 - bay * y, xz = paz * l2 - baz * y;
  const x2 = xx * xx + xy * xy + xz * xz, y2 = y * y * l2, z2 = z * z * l2;
  const k = Math.sign(rr) * rr * rr * x2;
  if (Math.sign(z) * a2 * z2 > k) return Math.sqrt(x2 + z2) * il2 - r2;
  if (Math.sign(y) * a2 * y2 < k) return Math.sqrt(x2 + y2) * il2 - r1;
  return (Math.sqrt(x2 * a2 * il2) + y * rr) * il2 - r1;
}

// ---------- boomerang model (local: arms in xz plane, curved face +y, CoM at origin) ----------
const BM = (() => {
  const L = 0.30, th = 52 * Math.PI / 180, e = 0.5 * L * Math.cos(th);
  const E = [0, -e];
  const T1 = [L * Math.sin(th), -e + L * Math.cos(th)], T2 = [-L * Math.sin(th), -e + L * Math.cos(th)];
  function arm(tip) {
    const ax = E[0], az = E[1], bx = tip[0], bz = tip[1];
    const dx = bx - ax, dz = bz - az, len = Math.hypot(dx, dz);
    const ux = dx / len, uz = dz / len;
    // leading edge = direction of spin velocity at arm midpoint: y x r = (rz, -rx)
    const mx = (ax + bx) / 2, mz = (az + bz) / 2;
    let px = -uz, pz = ux; // a perpendicular
    if (px * mz + pz * (-mx) < 0) { px = -px; pz = -pz; }
    return { ax, az, bx, bz, dx, dz, len, len2: len * len, ux, uz, px, pz, mx, mz };
  }
  return { L, th, E, T1, T2, A1: arm(T1), A2: arm(T2), w0: 0.030, w1: 0.022, T: 0.012, yoff: 0.005,
    span: 2 * L * Math.sin(th) };
})();

const ARMO = new Float64Array(3); // side outputs of last armSd call: h, u, w
function armSd(A, x, y, z) {
  const pax = x - A.ax, paz = z - A.az;
  const h = sat((pax * A.dx + paz * A.dz) / A.len2);
  const qx = pax - A.dx * h, qz = paz - A.dz * h;
  const d2 = Math.sqrt(qx * qx + qz * qz);
  const w = BM.w0 + (BM.w1 - BM.w0) * h;
  const side = (qx * A.px + qz * A.pz) >= 0 ? 1 : -1;
  const u = side * d2;
  let s = (w - u) / (2 * w); s = s < 0 ? 0 : s > 1 ? 1 : s;
  const thick = 0.002 + BM.T * Math.pow(s, 0.45) * Math.pow(1 - s, 1.3) / 0.369 * (1 - 0.25 * h);
  const yy = y + BM.yoff;
  const dOut = d2 - w;
  const dy = Math.max(-yy, yy - thick);
  ARMO[0] = h; ARMO[1] = u; ARMO[2] = w;
  if (dOut > 0 && dy > 0) return Math.sqrt(dOut * dOut + dy * dy);
  return Math.max(dOut, dy);
}
function boomSdLocal(x, y, z) {
  const d1 = armSd(BM.A1, x, y, z), d2 = armSd(BM.A2, x, y, z);
  return smin(d1, d2, 0.012) * 0.75;
}

// ---------- robot model (local: stands on y=0, faces -z) ----------
let ROBOT_PART = 0;
function robotSd(o, x, y, z, want) {
  const P = o.pose;
  const ax = Math.abs(x);
  let d = 1e9, part = 0, t;
  if (y < 0.42) {
  t = sdRoundBox(ax - 0.105, y - 0.04, z + 0.025, 0.055, 0.02, 0.085, 0.025); if (t < d) { d = t; part = 5; }
  // legs
  t = sdCapsule(ax, y, z, 0.105, 0.07, 0.0, 0.095, 0.30, 0.0, 0.04); if (t < d) { d = t; part = 2; }
  } else d = y - 0.36;
  // body
  const yb = y - P.bob;
  const tb = sdRoundBox(x, yb - 0.50, z, 0.13, 0.13, 0.085, 0.08);
  if (tb < d) { d = smin(d, tb, 0.02); part = 1; } else d = smin(d, tb, 0.02);
  t = sdSphere(x, yb - 0.53, z + 0.165, 0.034); if (t < d) { d = t; part = 6; }
  t = sdCapsule(x, yb, z, 0, 0.68, 0, 0, 0.78, 0, 0.05); if (t < d) { d = t; part = 2; }
  // head (rotated about pivot)
  const hm = P.hm, hx0 = x, hy0 = yb - 0.76, hz0 = z;
  const hx = hm[0] * hx0 + hm[1] * hy0 + hm[2] * hz0;
  const hy = hm[3] * hx0 + hm[4] * hy0 + hm[5] * hz0 + 0.76;
  const hz = hm[6] * hx0 + hm[7] * hy0 + hm[8] * hz0;
  const hb = Math.sqrt(hx * hx + (hy - 0.95) ** 2 + hz * hz) - 0.36;
  if (hb < d) {
    t = sdRoundBox(hx, hy - 0.93, hz, 0.15, 0.095, 0.11, 0.08); if (t < d) { d = t; part = 1; }
    t = sdRoundBox(hx, hy - 0.935, hz + 0.125, 0.13, 0.062, 0.05, 0.035); if (t < d) { d = t; part = 3; }
    const ehx = Math.abs(hx) - 0.065;
    // eye: pill <-> happy arc morph, extruded from visor
    const eh = 0.030 * (1 - P.blink) * (1 + 0.15 * P.wide) + 0.003;
    const er = 0.019 * (1 + 0.2 * P.wide);
    const ey = hy - 0.937;
    const qy = Math.abs(ey) - eh; const dp = Math.sqrt(ehx * ehx + Math.max(qy, 0) ** 2) - er;
    let de = dp;
    if (P.happy > 0) {
      const cy = ey + 0.022; let da;
      if (cy > 0) da = Math.abs(Math.sqrt(ehx * ehx + cy * cy) - 0.03) - 0.011;
      else da = Math.sqrt((Math.abs(ehx) - 0.03) ** 2 + cy * cy) - 0.011;
      de = mix(dp, da, P.happy);
    }
    t = Math.max(de, Math.abs(hz + 0.2) - 0.02); if (t < d) { d = t; part = 4; }
    t = sdRoundBox(ax2(hx) - 0.235, hy - 0.93, hz, 0.012, 0.04, 0.04, 0.02); if (t < d) { d = t; part = 5; }
    t = sdCapsule(hx, hy, hz, 0, 1.08, 0, 0.02, 1.2, 0.0, 0.011); if (t < d) { d = t; part = 2; }
    t = sdSphere(hx - 0.022, hy - 1.225, hz, 0.026); if (t < d) { d = t; part = 7; }
  }
  // arms
  for (let s = 0; s < 2; s++) {
    const S = s === 0 ? P.rS : P.lS, E = s === 0 ? P.rE : P.lE, Hd = s === 0 ? P.rH : P.lH;
    const ab = Math.sqrt((x - S[0]) ** 2 + (yb - S[1]) ** 2 + (z - S[2]) ** 2) - 0.44;
    if (ab > d) continue;
    t = sdCapsule(x, yb, z, S[0], S[1], S[2], E[0], E[1], E[2], 0.036); if (t < d) { d = t; part = 2; }
    t = sdCapsule(x, yb, z, E[0], E[1], E[2], Hd[0], Hd[1], Hd[2], 0.033); if (t < d) { d = t; part = 2; }
    t = sdSphere(x - Hd[0], yb - Hd[1], z - Hd[2], 0.05); if (t < d) { d = t; part = 1; }
    t = sdSphere(x - S[0], yb - S[1], z - S[2], 0.05); if (t < d) { d = t; part = 5; }
  }
  if (want) ROBOT_PART = part;
  return d;
}
function ax2(v) { return Math.abs(v); }

// ---------- object kinds ----------
const K_BOOM = 1, K_ROBOT = 2, K_ARROW = 3, K_ROD = 4, K_ARC = 5, K_MESA = 6, K_STAKE = 7, K_TUFTS = 8, K_SPH = 9;

function mkObj(kind, px, py, pz, m, s, br) {
  return { kind, px, py, pz, m: m || [1, 0, 0, 0, 1, 0, 0, 0, 1], s: s || 1, br: br || 1,
    col: [1, 1, 1], emis: 0, a: null, b: null, r: 0, pose: null, cut: null, piece: null, R: 0, a0: 0, a1: 0, data: null };
}

let HIT = -1;
let OBJS = [];

function objSd(o, x, y, z) {
  // world -> local
  const dx = x - o.px, dy = y - o.py, dz = z - o.pz, m = o.m, is = 1 / o.s;
  const lx = (m[0] * dx + m[1] * dy + m[2] * dz) * is;
  const ly = (m[3] * dx + m[4] * dy + m[5] * dz) * is;
  const lz = (m[6] * dx + m[7] * dy + m[8] * dz) * is;
  let d;
  switch (o.kind) {
    case K_BOOM: {
      d = boomSdLocal(lx, ly, lz);
      if (o.cut) { const c = o.cut; d = Math.max(d, (lx - c[0]) * c[3] + (lz - c[2]) * c[5]); }
      if (o.piece) {
        const c = o.cut, q = o.piece; // detached tip piece, offset along cut normal and dropped
        const qx = lx - q[0], qy = ly - q[1], qz = lz - q[2];
        let dp = boomSdLocal(qx, qy, qz);
        dp = Math.max(dp, -((qx - c[0]) * c[3] + (qz - c[2]) * c[5]));
        d = Math.min(d, dp);
      }
      break;
    }
    case K_ROBOT: d = robotSd(o, lx, ly, lz, false); break;
    case K_ARROW: {
      const a = o.a, b = o.b; // local == world for arrows
      const hx = o.data[0], hy = o.data[1], hz = o.data[2];
      d = Math.min(sdCapsule(x, y, z, a[0], a[1], a[2], hx, hy, hz, o.r),
        sdRoundCone(x, y, z, hx, hy, hz, b[0], b[1], b[2], o.r * 2.3, o.r * 0.25));
      return d;
    }
    case K_ROD: return sdCapsule(x, y, z, o.a[0], o.a[1], o.a[2], o.b[0], o.b[1], o.b[2], o.r);
    case K_SPH: return sdSphere(dx, dy, dz, o.r);
    case K_ARC: {
      // arc in local xz plane about local y, radius R, from a0 to a1, with cone head at a1
      let ang = Math.atan2(lz, lx);
      const mid = (o.a0 + o.a1) / 2, half = Math.abs(o.a1 - o.a0) / 2;
      let da = ang - mid; da = Math.atan2(Math.sin(da), Math.cos(da));
      da = clamp(da, -half, half); const ca = mid + da;
      const cx = Math.cos(ca) * o.R, cz = Math.sin(ca) * o.R;
      d = Math.sqrt((lx - cx) ** 2 + ly * ly + (lz - cz) ** 2) - o.r;
      const hd = o.data; // head in local coords [hx,hz, tx,tz]
      d = Math.min(d, sdRoundCone(lx, ly, lz, hd[0], 0, hd[1], hd[2], 0, hd[3], o.r * 2.4, o.r * 0.3));
      break;
    }
    case K_MESA: {
      d = 1e9; const md = o.data;
      for (let i = 0; i < md.length; i += 5) {
        const hgt = md[i + 3], yy = ly - hgt * 0.5, tap = 1.45 - 0.45 * sat(ly / hgt);
        const t = sdRoundBox((lx - md[i]) / tap, yy, (lz - md[i + 1]) / tap, md[i + 2], hgt * 0.5, md[i + 4], 1.5) * 0.7;
        d = Math.min(d, t);
      }
      break;
    }
    case K_STAKE: {
      d = Math.min(sdCapsule(lx, ly, lz, 0, 0, 0, 0, 1.6, 0, 0.05), sdRoundBox(lx + 0.35, ly - 1.4, lz, 0.32, 0.18, 0.01, 0.01));
      break;
    }
    case K_TUFTS: { // one tuft (a0=0) or rock (a0=1) at local origin, size o.r
      const sc = o.r;
      if (o.a0 === 1) d = sdEllipsoid(lx, ly, lz, 0.22 * sc, 0.13 * sc, 0.17 * sc);
      else {
        d = 1e9;
        for (let k = 0; k < 6; k++) {
          const a = k * 1.047 + o.R, lean = (0.10 + 0.06 * (k & 1)) * sc;
          d = Math.min(d, sdCapsule(lx, ly, lz, 0, -0.02, 0, Math.cos(a) * lean, (0.26 + 0.08 * (k % 3)) * sc, Math.sin(a) * lean, 0.02 * sc));
        }
      }
      break;
    }
  }
  return d * o.s;
}

const CAND = new Int32Array(256); let NC = 0;
const SCAND = new Int32Array(256); let NSC = 0;
function cullRay(ox, oy, oz, dx, dy, dz, tmax, out, shadowOnly) {
  let n = 0;
  for (let i = 0; i < OBJS.length; i++) {
    const o = OBJS[i]; if (shadowOnly && !o.cast) continue;
    const cx = ox - o.cx, cy = oy - o.cy, cz = oz - o.cz;
    const b = cx * dx + cy * dy + cz * dz, r = o.br + 0.01;
    const c = cx * cx + cy * cy + cz * cz - r * r;
    if (c < 0) { out[n++] = i; continue; }
    const disc = b * b - c; if (disc <= 0) continue;
    const sq = Math.sqrt(disc);
    if (-b + sq < 0 || -b - sq > tmax) continue;
    out[n++] = i;
  }
  return n;
}
function map(x, y, z) {
  let best = 1e9, hit = -1;
  for (let k = 0; k < NC; k++) {
    const i = CAND[k], o = OBJS[i];
    const dx = x - o.cx, dy = y - o.cy, dz = z - o.cz;
    const bd = Math.sqrt(dx * dx + dy * dy + dz * dz) - o.br;
    if (bd >= best) continue;
    let d;
    if (bd > o.bm) d = bd; else d = objSd(o, x, y, z);
    if (d < best) { best = d; hit = i; }
  }
  HIT = hit;
  return best;
}
function mapShadow(x, y, z) {
  let best = 1e9;
  for (let k = 0; k < NSC; k++) {
    const o = OBJS[SCAND[k]];
    const dx = x - o.cx, dy = y - o.cy, dz = z - o.cz;
    const bd = Math.sqrt(dx * dx + dy * dy + dz * dz) - o.br;
    if (bd >= best) continue;
    const d = bd > o.bm ? bd : objSd(o, x, y, z);
    if (d < best) best = d;
  }
  return best;
}

// ---------- rendering ----------
const FB = {
  col: new Float32Array(W * H * 3), depth: new Float32Array(W * H), id: new Int32Array(W * H),
  bright: new Float32Array(W * H * 3), skyMask: new Float32Array(W * H), out: new Uint8ClampedArray(W * H * 4),
};

function skyColor(sc, dx, dy, dz, px, py, out) {
  const s = sc.sky;
  const e = Math.max(dy, -0.05);
  let g = sat(Math.pow(sat(e * 1.6 + 0.02), 0.55));
  const sunD = dx * sc.sunDir[0] + dy * sc.sunDir[1] + dz * sc.sunDir[2];
  // quantised gradient bands with dithering
  const bands = 9;
  let gq = Math.floor(g * bands + (bayer(px, py) - 0.5) * 0.9 + 0.5) / bands;
  gq = sat(gq);
  let r, gg, b;
  if (gq < 0.35) { const k = gq / 0.35; r = mix(s.low[0], s.mid[0], k); gg = mix(s.low[1], s.mid[1], k); b = mix(s.low[2], s.mid[2], k); }
  else { const k = (gq - 0.35) / 0.65; r = mix(s.mid[0], s.top[0], k); gg = mix(s.mid[1], s.top[1], k); b = mix(s.mid[2], s.top[2], k); }
  // sun halo (banded)
  const halo = Math.pow(sat((sunD - 0.88) / 0.12), 2.5);
  const hq = Math.floor(halo * 5 + bayer(px + 3, py + 1) * 0.99) / 5;
  r = mix(r, s.halo[0], hq * 0.8); gg = mix(gg, s.halo[1], hq * 0.8); b = mix(b, s.halo[2], hq * 0.8);
  let bright = 0;
  if (sunD > 0.9993) { r = PAL.sun[0]; gg = PAL.sun[1]; b = PAL.sun[2]; bright = 1.6; }
  else if (sunD > 0.9975) { r = mix(r, PAL.sun[0], 0.85); gg = mix(gg, PAL.sun[1], 0.85); b = mix(b, PAL.sun[2], 0.85); bright = 0.7; }
  // stylised cloud streaks
  if (sc.clouds && dy > 0.02) {
    const u = dx / (dy + 0.25), v = dz / (dy + 0.25);
    const n = vnoise(u * 2.2 + sc.time * 0.02, v * 7.0) * 0.65 + vnoise(u * 5.0, v * 14.0) * 0.35;
    const c = smoothstep(0.62, 0.72, n) * smoothstep(0.02, 0.12, dy) * (1 - smoothstep(0.35, 0.6, dy));
    if (c + (bayer(px, py) - 0.5) * 0.3 > 0.4) { const lit = 0.55 + 0.45 * sat(sunD); r = mix(r, s.cloud[0] * lit + 0.2, 0.7); gg = mix(gg, s.cloud[1] * lit + 0.08, 0.7); b = mix(b, s.cloud[2] * lit, 0.7); }
  }
  out[0] = r; out[1] = gg; out[2] = b;
  return bright;
}

const tmp3 = [0, 0, 0];

function render(sc) {
  OBJS = sc.objects;
  for (const o of OBJS) {
    // bounding centre in world (o.bc local offset)
    const bc = o.bc || [0, 0, 0], m = o.m, s = o.s;
    o.cx = o.px + (m[0] * bc[0] + m[3] * bc[1] + m[6] * bc[2]) * s;
    o.cy = o.py + (m[1] * bc[0] + m[4] * bc[1] + m[7] * bc[2]) * s;
    o.cz = o.pz + (m[2] * bc[0] + m[5] * bc[1] + m[8] * bc[2]) * s;
    if (o.bm === undefined) o.bm = Math.max(0.05, o.br * 0.15);
    if (o.cast === undefined) o.cast = true;
  }
  const cam = sc.cam;
  const ro = cam.pos;
  let fx = cam.target[0] - ro[0], fy = cam.target[1] - ro[1], fz = cam.target[2] - ro[2];
  let fl = Math.hypot(fx, fy, fz); fx /= fl; fy /= fl; fz /= fl;
  const roll = cam.roll || 0;
  let upx = Math.sin(roll), upy = Math.cos(roll), upz = 0;
  // right = f x up
  let rx = fy * upz - fz * upy, ry = fz * upx - fx * upz, rz = fx * upy - fy * upx;
  let rl = Math.hypot(rx, ry, rz); rx /= rl; ry /= rl; rz /= rl;
  const ux = ry * fz - rz * fy, uy = rz * fx - rx * fz, uz = rx * fy - ry * fx;
  const th = Math.tan(cam.fov * Math.PI / 360), asp = W / H;
  sc._cam = { ro, f: [fx, fy, fz], r: [rx, ry, rz], u: [ux, uy, uz], th, asp };
  const sd = sc.sunDir;
  const col = FB.col, depth = FB.depth, id = FB.id, bright = FB.bright, skyMask = FB.skyMask;
  const fogD = sc.fog;
  const far = sc.far || 900;
  const gY = sc.groundY === undefined ? 0 : sc.groundY;
  const hasGround = sc.ground !== false;
  const sky3 = [0, 0, 0];

  for (let py = 0; py < H; py++) {
    for (let px = 0; px < W; px++) {
      const sx = ((px + 0.5) / W * 2 - 1) * th * asp, sy = (1 - (py + 0.5) / H * 2) * th;
      let dx = fx + sx * rx + sy * ux, dy = fy + sx * ry + sy * uy, dz = fz + sx * rz + sy * uz;
      const dl = Math.hypot(dx, dy, dz); dx /= dl; dy /= dl; dz /= dl;
      const idx = py * W + px;
      let tmax = far, tg = Infinity;
      if (hasGround && dy < 0) { tg = (gY - ro[1]) / dy; if (tg > 0) tmax = Math.min(tmax, tg); }
      // march
      let t = 0.02, hit = -1;
      NC = cullRay(ro[0], ro[1], ro[2], dx, dy, dz, tmax, CAND, false);
      if (NC > 0) {
        for (let i = 0; i < 140; i++) {
          const x = ro[0] + dx * t, y = ro[1] + dy * t, z = ro[2] + dz * t;
          const d = map(x, y, z);
          if (d < 0.0004 * t + 0.0001) { hit = HIT; break; }
          t += d * 0.9;
          if (t > tmax) break;
        }
      }
      const ci = idx * 3;
      bright[ci] = bright[ci + 1] = bright[ci + 2] = 0;
      skyMask[idx] = 0;
      if (hit >= 0) {
        const x = ro[0] + dx * t, y = ro[1] + dy * t, z = ro[2] + dz * t;
        shadeObject(sc, hit, x, y, z, dx, dy, dz, t, px, py, ci);
        depth[idx] = t; id[idx] = sc._partId;
      } else if (tg < far && tg > 0) {
        const x = ro[0] + dx * tg, z = ro[2] + dz * tg;
        shadeGround(sc, x, gY, z, dx, dy, dz, tg, px, py, ci);
        depth[idx] = tg; id[idx] = 0;
      } else {
        const b = skyColor(sc, dx, dy, dz, px, py, sky3);
        col[ci] = sky3[0]; col[ci + 1] = sky3[1]; col[ci + 2] = sky3[2];
        if (b > 0) { bright[ci] = sky3[0] * b; bright[ci + 1] = sky3[1] * b; bright[ci + 2] = sky3[2] * b; }
        depth[idx] = 1e9; id[idx] = -1;
        skyMask[idx] = 1;
      }
    }
  }
  drawPoints(sc);
  drawLines(sc);
  outlinePass(sc);
  if (sc.shafts) shaftPass(sc);
  bloomPass(sc);
  gradePass(sc);
  return FB.out;
}

function softShadow(sc, x, y, z, k) {
  const sd = sc.sunDir; let res = 1, t = 0.015;
  NSC = cullRay(x, y, z, sd[0], sd[1], sd[2], 40, SCAND, true);
  if (NSC === 0) return 1;
  for (let i = 0; i < 28; i++) {
    const h = mapShadow(x + sd[0] * t, y + sd[1] * t, z + sd[2] * t);
    if (h < 0.0005) return 0;
    res = Math.min(res, 20 * h / t);
    t += clamp(h, 0.012, 1.5);
    if (t > 40 || res < 0.02) break;
  }
  return sat(res);
}

function fogApply(sc, c, dist, dx, dy, dz, px, py, k) {
  const f = 1 - Math.exp(-dist * sc.fog * (k === undefined ? 1 : k));
  const fq = sat(Math.floor(f * 6 + bayer(px, py) * 0.999) / 6);
  if (fq <= 0) return;
  const fc = sc.fogCol;
  c[0] = mix(c[0], fc[0], fq); c[1] = mix(c[1], fc[1], fq); c[2] = mix(c[2], fc[2], fq);
}

// three hand-picked shades from one base colour (warm shadows, paper highlights)
function shade3(base, level, out) {
  if (level === 0) { out[0] = base[0] * 0.50 + 0.035; out[1] = base[1] * 0.36 + 0.012; out[2] = base[2] * 0.33 + 0.006; }
  else if (level === 1) { out[0] = base[0] * 0.80 + 0.01; out[1] = base[1] * 0.70; out[2] = base[2] * 0.64; }
  else { out[0] = Math.min(1, base[0] * 1.04 + 0.04); out[1] = Math.min(1, base[1] * 1.0 + 0.03); out[2] = Math.min(1, base[2] * 0.95 + 0.01); }
}

const base3 = [0, 0, 0], c3 = [0, 0, 0];
function shadeObject(sc, hi, x, y, z, dx, dy, dz, t, px, py, ci) {
  const o = OBJS[hi];
  // normal (tetrahedral)
  const e = 0.00025 * t + 0.00008;
  const a = map(x + e, y - e, z - e), b = map(x - e, y - e, z + e), c = map(x - e, y + e, z - e), d = map(x + e, y + e, z + e);
  let nx = a - b - c + d, ny = -a - b + c + d, nz = -a + b - c + d;
  const nl = Math.hypot(nx, ny, nz) || 1; nx /= nl; ny /= nl; nz /= nl;
  const col = FB.col, bright = FB.bright;
  let emis = 0, spec = 0.0, shin = 30, rimK = 1;
  sc._partId = (hi + 1) * 16;
  // material
  const dxo = x - o.px, dyo = y - o.py, dzo = z - o.pz, m = o.m, is = 1 / o.s;
  const lx = (m[0] * dxo + m[1] * dyo + m[2] * dzo) * is, ly = (m[3] * dxo + m[4] * dyo + m[5] * dzo) * is, lz = (m[6] * dxo + m[7] * dyo + m[8] * dzo) * is;
  switch (o.kind) {
    case K_BOOM: {
      let qx = lx, qy = ly, qz = lz, inPiece = false;
      // which part (main / piece / cut face)
      let onCut = false;
      if (o.cut) {
        const c = o.cut;
        const main = Math.max(boomSdLocal(lx, ly, lz), (lx - c[0]) * c[3] + (lz - c[2]) * c[5]);
        if (o.piece) {
          const q = o.piece; const pqx = lx - q[0], pqy = ly - q[1], pqz = lz - q[2];
          const dp = Math.max(boomSdLocal(pqx, pqy, pqz), -((pqx - c[0]) * c[3] + (pqz - c[2]) * c[5]));
          if (dp < main) { inPiece = true; qx = pqx; qy = pqy; qz = pqz; }
        }
        const plane = (qx - c[0]) * c[3] + (qz - c[2]) * c[5];
        const bs = boomSdLocal(qx, qy, qz);
        if (Math.abs(plane) < 0.0015 && bs < -0.0003) onCut = true;
      }
      const d1 = armSd(BM.A1, qx, qy, qz); const h1 = ARMO[0], u1 = ARMO[1];
      const d2 = armSd(BM.A2, qx, qy, qz); const h2 = ARMO[0];
      const h = d1 < d2 ? h1 : h2;
      const lny = (m[3] * nx + m[4] * ny + m[5] * nz);
      if (onCut) {
        const g = 0.5 + 0.5 * Math.sin(qy * 900 + u1 * 60);
        base3[0] = PAL.heroCut[0] * (0.9 + 0.1 * g); base3[1] = PAL.heroCut[1] * (0.9 + 0.1 * g); base3[2] = PAL.heroCut[2] * (0.9 + 0.1 * g);
        sc._partId += 3;
      } else {
        const band = (h > 0.60 && h < 0.68) || (h > 0.76 && h < 0.82) || (h < 0.10 && d1 < 0.0 + 1);
        const top = lny > 0.25;
        if (top && ((h > 0.60 && h < 0.68) || (h > 0.76 && h < 0.82))) { base3[0] = PAL.heroBand[0]; base3[1] = PAL.heroBand[1]; base3[2] = PAL.heroBand[2]; }
        else if (!top && lny < -0.5) { base3[0] = PAL.hero[0] * 1.25; base3[1] = PAL.hero[1] * 1.3; base3[2] = PAL.hero[2] * 1.3; }
        else { base3[0] = PAL.hero[0]; base3[1] = PAL.hero[1]; base3[2] = PAL.hero[2]; }
        if (inPiece) sc._partId += 1;
        void band;
      }
      spec = 0.9; shin = 40;
      if (o.glowAmt) { emis = o.glowAmt; }
      break;
    }
    case K_ROBOT: {
      robotSd(o, lx, ly, lz, true);
      const p = ROBOT_PART; sc._partId += p;
      const P = p === 1 ? PAL.cream : p === 2 ? PAL.dark : p === 3 ? PAL.visor : p === 5 ? PAL.accent : PAL.glow;
      base3[0] = P[0]; base3[1] = P[1]; base3[2] = P[2];
      if (p === 4 || p === 7) { emis = 1.0; }
      if (p === 6) { emis = 0.6 + 0.4 * o.pose.chest; base3[0] = PAL.glowHot[0]; base3[1] = PAL.glowHot[1]; base3[2] = PAL.glowHot[2]; }
      spec = p === 3 ? 1.4 : p === 1 ? 0.5 : 0.3; shin = p === 3 ? 60 : 24;
      break;
    }
    case K_ARROW: case K_ROD: case K_ARC: case K_SPH:
      base3[0] = o.col[0]; base3[1] = o.col[1]; base3[2] = o.col[2]; emis = o.emis; spec = 0.3; break;
    case K_MESA: base3[0] = PAL.mesa[0]; base3[1] = PAL.mesa[1]; base3[2] = PAL.mesa[2]; rimK = 0.4; break;
    case K_STAKE: {
      const flag = ly > 1.2 && lx < -0.02;
      const P = flag ? PAL.glowHot : PAL.stake; base3[0] = P[0]; base3[1] = P[1]; base3[2] = P[2];
      if (flag) emis = 0.5; break;
    }
    case K_TUFTS: {
      const P = o.a0 === 1 ? [0.55, 0.30, 0.18] : [0.66, 0.52, 0.22];
      base3[0] = P[0]; base3[1] = P[1]; base3[2] = P[2]; break;
    }
  }
  if (emis >= 1) {
    col[ci] = base3[0]; col[ci + 1] = base3[1]; col[ci + 2] = base3[2];
    const k = emis * 0.32; bright[ci] = base3[0] * k; bright[ci + 1] = base3[1] * k; bright[ci + 2] = base3[2] * k;
    fogApply(sc, tmpC(ci), t, dx, dy, dz, px, py); writeC(ci);
    return;
  }
  const sd = sc.sunDir;
  const ndl = nx * sd[0] + ny * sd[1] + nz * sd[2];
  let sh = 0;
  if (ndl > 0) sh = softShadow(sc, x + nx * 0.006, y + ny * 0.006, z + nz * 0.006, 10);
  const skyl = 0.5 + 0.5 * ny;
  // bounce from warm ground
  const bounce = sat(-ny) * 0.25;
  const lum = 0.78 * Math.max(ndl, 0) * sh + 0.28 * skyl + bounce * 0.4;
  const q = lum + (bayer(px, py) - 0.5) * 0.09;
  const level = q < 0.30 ? 0 : q < 0.58 ? 1 : 2;
  shade3(base3, level, c3);
  // rim light (thin, quantised)
  const fres = 1 - Math.max(0, -(nx * dx + ny * dy + nz * dz));
  const back = sat(0.3 + (-(dx * sd[0] + dy * sd[1] + dz * sd[2])) * -0.7);
  const rim = Math.pow(fres, 4) * (0.5 + back) * rimK;
  if (rim > 0.55) { c3[0] = mix(c3[0], sc.sunCol[0], 0.55); c3[1] = mix(c3[1], sc.sunCol[1], 0.55); c3[2] = mix(c3[2], sc.sunCol[2], 0.55); }
  // specular glint
  if (spec > 0 && sh > 0.5) {
    let hx = sd[0] - dx, hy = sd[1] - dy, hz = sd[2] - dz; const hl = Math.hypot(hx, hy, hz); hx /= hl; hy /= hl; hz /= hl;
    const s = Math.pow(Math.max(0, nx * hx + ny * hy + nz * hz), shin) * spec;
    if (s > 0.5) { c3[0] = mix(c3[0], 1.0, 0.75); c3[1] = mix(c3[1], 0.96, 0.75); c3[2] = mix(c3[2], 0.86, 0.75); bright[ci] = bright[ci + 1] = bright[ci + 2] = 0.35; }
  }
  if (emis > 0) {
    c3[0] = mix(c3[0], base3[0], emis); c3[1] = mix(c3[1], base3[1], emis); c3[2] = mix(c3[2], base3[2], emis);
    bright[ci] = c3[0] * emis * 0.8; bright[ci + 1] = c3[1] * emis * 0.8; bright[ci + 2] = c3[2] * emis * 0.8;
  }
  fogApply(sc, c3, t, dx, dy, dz, px, py, o.fogK);
  col[ci] = c3[0]; col[ci + 1] = c3[1]; col[ci + 2] = c3[2];
}
const _tc = [0, 0, 0];
function tmpC(ci) { _tc[0] = FB.col[ci] = base3[0]; _tc[1] = base3[1]; _tc[2] = base3[2]; return _tc; }
function writeC(ci) { FB.col[ci] = _tc[0]; FB.col[ci + 1] = _tc[1]; FB.col[ci + 2] = _tc[2]; }

function shadeGround(sc, x, y, z, dx, dy, dz, t, px, py, ci) {
  const col = FB.col;
  // sand: ripples + patches
  const rip = Math.sin((x * 0.8 + z * 0.35) * 3.2 + 1.2 * Math.sin(z * 0.35 + x * 0.15));
  const patch = vnoise(x * 0.15, z * 0.15);
  const fine = hash2(Math.floor(x * 9), Math.floor(z * 9));
  const sd = sc.sunDir;
  let sh = 1;
  if (t < 60) { sh = softShadow(sc, x, y + 0.001, z, 8); sh = (sh + (bayer(px + 2, py + 5) - 0.5) * 0.5 > 0.5) ? 1 : 0; }
  const ripK = t < 30 ? 1 : Math.max(0, 1 - (t - 30) / 40);
  let lum = 0.36 + 0.22 * sh * (0.6 + 0.4 * sd[1] * 2) + 0.045 * rip * ripK + 0.12 * (patch - 0.5) + (fine > 0.93 ? -0.08 : 0);
  if (sc.groundGlow) lum += sc.groundGlow(x, z);
  const q = lum + (bayer(px, py) - 0.5) * 0.10;
  const level = q < 0.36 ? 0 : q < 0.52 ? 1 : 2;
  const base = patch > 0.62 ? PAL.groundLo : PAL.ground;
  shade3(base, level, c3);
  if (sh < 0.5) { c3[0] *= 0.82; c3[1] *= 0.74; c3[2] *= 0.72; }
  fogApply(sc, c3, t, dx, dy, dz, px, py);
  col[ci] = c3[0]; col[ci + 1] = c3[1]; col[ci + 2] = c3[2];
}

function project(sc, x, y, z) {
  const C = sc._cam; const rx0 = x - C.ro[0], ry0 = y - C.ro[1], rz0 = z - C.ro[2];
  const zc = rx0 * C.f[0] + ry0 * C.f[1] + rz0 * C.f[2];
  if (zc < 0.05) return null;
  const sx = (rx0 * C.r[0] + ry0 * C.r[1] + rz0 * C.r[2]) / (zc * C.th * C.asp);
  const sy = (rx0 * C.u[0] + ry0 * C.u[1] + rz0 * C.u[2]) / (zc * C.th);
  return [(sx * 0.5 + 0.5) * W, (0.5 - sy * 0.5) * H, Math.hypot(rx0, ry0, rz0)];
}

function drawPoints(sc) {
  if (!sc.points) return;
  const col = FB.col, bright = FB.bright, depth = FB.depth;
  for (const p of sc.points) {
    const pr = project(sc, p[0], p[1], p[2]); if (!pr) continue;
    const size = p[7] || 1, a = p[6] === undefined ? 1 : p[6];
    const x0 = Math.floor(pr[0] - (size - 1) / 2), y0 = Math.floor(pr[1] - (size - 1) / 2);
    for (let yy = y0; yy < y0 + size; yy++) for (let xx = x0; xx < x0 + size; xx++) {
      if (xx < 0 || yy < 0 || xx >= W || yy >= H) continue;
      const i = yy * W + xx; if (depth[i] < pr[2] - 0.02) continue;
      if (a < 1 && bayer(xx, yy) > a) continue;
      const ci = i * 3; col[ci] = p[3]; col[ci + 1] = p[4]; col[ci + 2] = p[5];
      const g = p[8] === undefined ? 0.6 : p[8];
      bright[ci] = Math.max(bright[ci], p[3] * g); bright[ci + 1] = Math.max(bright[ci + 1], p[4] * g); bright[ci + 2] = Math.max(bright[ci + 2], p[5] * g);
    }
  }
}

// polylines: {pts:[[x,y,z]...], col:[r,g,b], a0, a1 (alpha at start/end), glow, w (1|2)}
function drawLines(sc) {
  if (!sc.lines) return;
  const col = FB.col, bright = FB.bright, depth = FB.depth;
  for (const L of sc.lines) {
    const P = L.pts.map(p => project(sc, p[0], p[1], p[2]));
    const n = P.length; const w = L.w || 1; const g = L.glow === undefined ? 0.5 : L.glow;
    for (let i = 0; i < n - 1; i++) {
      const A = P[i], B = P[i + 1]; if (!A || !B) continue;
      const steps = Math.max(1, Math.ceil(Math.max(Math.abs(B[0] - A[0]), Math.abs(B[1] - A[1]))));
      if (steps > 2000) continue;
      for (let k = 0; k <= steps; k++) {
        const f = k / steps;
        const x = A[0] + (B[0] - A[0]) * f, y = A[1] + (B[1] - A[1]) * f, d = A[2] + (B[2] - A[2]) * f;
        const a = mix(L.a0, L.a1, (i + f) / (n - 1));
        for (let oy = 0; oy < w; oy++) for (let ox = 0; ox < w; ox++) {
          const xx = Math.floor(x) + ox, yy = Math.floor(y) + oy;
          if (xx < 0 || yy < 0 || xx >= W || yy >= H) continue;
          const idx = yy * W + xx; if (depth[idx] < d - 0.01) continue;
          if (bayer(xx, yy) > a) continue;
          const ci = idx * 3; col[ci] = L.col[0]; col[ci + 1] = L.col[1]; col[ci + 2] = L.col[2];
          bright[ci] = Math.max(bright[ci], L.col[0] * g); bright[ci + 1] = Math.max(bright[ci + 1], L.col[1] * g); bright[ci + 2] = Math.max(bright[ci + 2], L.col[2] * g);
        }
      }
    }
  }
}

const tmpCol = new Float32Array(W * H * 3);
function outlinePass(sc) {
  const id = FB.id, depth = FB.depth, col = FB.col;
  tmpCol.set(col);
  const ink = PAL.ink;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x, me = id[i];
    if (me <= 0) continue;
    const dm = depth[i];
    let edge = false;
    for (let k = 0; k < 4; k++) {
      const j = k === 0 ? (x > 0 ? i - 1 : -1) : k === 1 ? (x < W - 1 ? i + 1 : -1) : k === 2 ? (y > 0 ? i - W : -1) : (y < H - 1 ? i + W : -1);
      if (j < 0) continue;
      const o = id[j];
      if (o === me) { if (depth[j] - dm > dm * 0.08 + 0.02) edge = true; continue; }
      if (depth[j] > dm + dm * 0.004 + 0.003) { edge = true; }
      else if ((o >> 4) === (me >> 4) && Math.abs(depth[j] - dm) < dm * 0.03 && o > me) edge = true; // internal part line
    }
    if (edge) {
      const f = sat(1 - Math.exp(-dm * sc.fog) * 1.0);
      const k = 0.85 * (1 - f * 0.9);
      const ci = i * 3;
      tmpCol[ci] = mix(col[ci], ink[0], k); tmpCol[ci + 1] = mix(col[ci + 1], ink[1], k); tmpCol[ci + 2] = mix(col[ci + 2], ink[2], k);
      if (FB.bright[ci] > 0 && (sc.objects[(me >> 4) - 1] || {}).emis >= 1) { tmpCol[ci] = col[ci]; tmpCol[ci + 1] = col[ci + 1]; tmpCol[ci + 2] = col[ci + 2]; }
    }
  }
  col.set(tmpCol);
}

function shaftPass(sc) {
  const pr = project(sc, sc.cam.pos[0] + sc.sunDir[0] * 100, sc.cam.pos[1] + sc.sunDir[1] * 100, sc.cam.pos[2] + sc.sunDir[2] * 100);
  if (!pr) return;
  const sxp = pr[0], syp = pr[1];
  const mask = FB.skyMask, col = FB.col, bright = FB.bright;
  const N = 28, decay = 0.955, str = sc.shafts;
  const sunCol = sc.sunCol;
  for (let y = 0; y < H; y += 1) for (let x = 0; x < W; x += 1) {
    let sx = x, sy = y; const ddx = (sxp - x) / N * 0.9, ddy = (syp - y) / N * 0.9;
    let acc = 0, w = 1, wsum = 0;
    for (let k = 0; k < N; k++) {
      sx += ddx; sy += ddy;
      const ix = sx | 0, iy = sy | 0;
      if (ix >= 0 && iy >= 0 && ix < W && iy < H) acc += mask[iy * W + ix] * w;
      else acc += w * 0.5;
      wsum += w; w *= decay;
    }
    let v = acc / wsum;
    const dist = Math.hypot(x - sxp, y - syp) / H;
    v = v * Math.exp(-dist * 2.2) * str;
    v = Math.floor(v * 6 + bayer(x, y) * 0.999) / 6;
    if (v <= 0) continue;
    const ci = (y * W + x) * 3;
    col[ci] = Math.min(1.2, col[ci] + sunCol[0] * v * 0.35); col[ci + 1] = Math.min(1.2, col[ci + 1] + sunCol[1] * v * 0.3); col[ci + 2] = Math.min(1.2, col[ci + 2] + sunCol[2] * v * 0.22);
  }
}

const BW = W >> 1, BH = H >> 1;
const bA = new Float32Array(BW * BH * 3), bB = new Float32Array(BW * BH * 3);
function blur(src, dst, w, h, r, horiz) {
  const n = 2 * r + 1;
  if (horiz) {
    for (let y = 0; y < h; y++) for (let c = 0; c < 3; c++) {
      let acc = 0; for (let k = -r; k <= r; k++) acc += src[(y * w + clamp(k, 0, w - 1)) * 3 + c];
      for (let x = 0; x < w; x++) {
        dst[(y * w + x) * 3 + c] = acc / n;
        acc += src[(y * w + Math.min(w - 1, x + r + 1)) * 3 + c] - src[(y * w + Math.max(0, x - r)) * 3 + c];
      }
    }
  } else {
    for (let x = 0; x < w; x++) for (let c = 0; c < 3; c++) {
      let acc = 0; for (let k = -r; k <= r; k++) acc += src[(clamp(k, 0, h - 1) * w + x) * 3 + c];
      for (let y = 0; y < h; y++) {
        dst[(y * w + x) * 3 + c] = acc / n;
        acc += src[(Math.min(h - 1, y + r + 1) * w + x) * 3 + c] - src[(Math.max(0, y - r) * w + x) * 3 + c];
      }
    }
  }
}
function bloomPass(sc) {
  const br = FB.bright, col = FB.col;
  for (let y = 0; y < BH; y++) for (let x = 0; x < BW; x++) for (let c = 0; c < 3; c++) {
    const i0 = ((y * 2) * W + x * 2) * 3 + c;
    bA[(y * BW + x) * 3 + c] = (br[i0] + br[i0 + 3] + br[i0 + W * 3] + br[i0 + W * 3 + 3]) * 0.25;
  }
  for (let pass = 0; pass < 2; pass++) { blur(bA, bB, BW, BH, 5, true); blur(bB, bA, BW, BH, 5, false); }
  const str = sc.bloom === undefined ? 1.0 : sc.bloom;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const bi = ((y >> 1) * BW + (x >> 1)) * 3, ci = (y * W + x) * 3;
    const d = bayer(x, y);
    for (let c = 0; c < 3; c++) {
      const v = bA[bi + c] * str * 1.2;
      col[ci + c] += Math.floor(v * 8 + d * 0.999) / 8;
    }
  }
}

function gradePass(sc) {
  const col = FB.col, out = FB.out;
  const sh = [0.17, 0.075, 0.04], hl = [1.0, 0.95, 0.85], hue = sc.grade || [1.0, 0.62, 0.32];
  const amt = 0.14;
  for (let i = 0, j = 0; i < W * H * 3; i += 3, j += 4) {
    let r = col[i], g = col[i + 1], b = col[i + 2];
    const l = 0.3 * r + 0.59 * g + 0.11 * b;
    // pull toward one hue
    r = mix(r, l * hue[0] * 1.35, amt); g = mix(g, l * hue[1] * 1.35, amt); b = mix(b, l * hue[2] * 1.35, amt);
    // warm dark shadows, paper highlights
    const ks = sat(1 - l * 3.0) * 0.5, kh = sat((l - 0.82) * 4) * 0.6;
    r = mix(r, sh[0], ks); g = mix(g, sh[1], ks); b = mix(b, sh[2], ks);
    r = mix(r, hl[0], kh); g = mix(g, hl[1], kh); b = mix(b, hl[2], kh);
    // soft shoulder for values over 1
    r = r > 0.9 ? 0.9 + (1 - Math.exp(-(r - 0.9) * 4)) * 0.1 : r;
    g = g > 0.9 ? 0.9 + (1 - Math.exp(-(g - 0.9) * 4)) * 0.1 : g;
    b = b > 0.9 ? 0.9 + (1 - Math.exp(-(b - 0.9) * 4)) * 0.1 : b;
    out[j] = r * 255; out[j + 1] = g * 255; out[j + 2] = b * 255; out[j + 3] = 255;
  }
}

module.exports = { W, H, PAL, BM, render, mkObj, K_BOOM, K_ROBOT, K_ARROW, K_ROD, K_ARC, K_MESA, K_STAKE, K_TUFTS, K_SPH,
  clamp, mix, sat, smoothstep, hash1, hash2, hash3, vnoise, project };
module.exports.boomSd = boomSdLocal;
module.exports.objSdPublic = objSd;
