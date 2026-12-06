'use strict';
const S = require('./sdf');
const { MAT } = require('./palette');
const { clamp, smin, sdSphere, sdEllipsoid, sdCapsule, sdRoundCone, sdRoundBox, sdTorus, norm, cross, dot, sub, add, mul, rotAxis, frameFromY } = S;

// ---------------- boomerang ----------------
// Classic two-arm boomerang. Arms have an airfoil cross-section: rounded leading edge, tapered trailing edge.
const BL = 0.30, BETA = 55 * Math.PI / 180, CH = 0.085, R1 = 0.019, R2 = 0.003, VB = -0.007;
const EZ = (BL / 2) * Math.cos(BETA);
const ARMS = [1, -1].map((sg) => {
  const dir = [sg * Math.sin(BETA), -Math.cos(BETA)]; // (x,z)
  const mid = [dir[0] * BL / 2, EZ + dir[1] * BL / 2];
  // physical spin vector is -n (clockwise seen from the curved top surface):
  // top of the disc then advances in the direction of flight, lift points to the circle centre.
  const vel = [-mid[1], mid[0]]; // (-y) x r
  let perp = [-dir[1], dir[0]];
  if (perp[0] * vel[0] + perp[1] * vel[1] < 0) perp = [-perp[0], -perp[1]];
  return { dir, lead: perp };
});

function boomLocal(x, y, z) {
  let d = 1e9;
  for (let k = 0; k < 2; k++) {
    const A = ARMS[k];
    const rx = x, rz = z - EZ;
    const s = rx * A.dir[0] + rz * A.dir[1];
    const sc = clamp(s, 0, BL);
    const ex = rx - A.dir[0] * sc, ez = rz - A.dir[1] * sc;
    const w = CH / 2 * (1 - 0.32 * (sc / BL));
    const dPlan = Math.sqrt(ex * ex + ez * ez) - w;
    const u = -(rx * A.lead[0] + rz * A.lead[1]);
    // flat-bottomed airfoil (like a Clark-Y): round nose, curved top, thin trailing edge
    // chord follows the tapering plan width
    const kc = w / (CH / 2), uu = u / kc;
    const nose = sdEllipsoid(uu + CH * 0.2, y - VB * 0.2, 0, CH * 0.3, R1, 1);
    const tail = sdRoundCone(uu, y, 0, -CH * 0.15, 0, 0, CH / 2 - R2, VB + R2, 0, R1 * 0.85, R2);
    const dAir = Math.max(smin(nose, tail, 0.008) * kc, VB - y);
    const dk = Math.max(dPlan, dAir);
    d = k === 0 ? dk : smin(d, dk, 0.025);
  }
  return d;
}
function boomMatLocal(x, y, z) {
  // stripe bands near each tip
  for (let k = 0; k < 2; k++) {
    const A = ARMS[k];
    const s = x * A.dir[0] + (z - EZ) * A.dir[1];
    const across = Math.abs(x * A.lead[0] + (z - EZ) * A.lead[1]);
    if (across < CH * 0.7 && ((s > BL * 0.66 && s < BL * 0.72) || (s > BL * 0.77 && s < BL * 0.83))) return MAT.stripe;
  }
  return MAT.wood;
}

// opts: pos, n (disc normal), hint (in-plane direction), spin (radians), scale, slice {n:[local], off}
function boomerang(opts) {
  const sc = opts.scale || 1;
  const n = norm(opts.n || [0, 1, 0]);
  const F = frameFromY(n, opts.hint || [1, 0, 0]);
  const sp = opts.spin || 0;
  const ex = rotAxis(F.x, n, -sp), ez = rotAxis(F.z, n, -sp);
  const p = opts.pos;
  const sl = opts.slice;
  const toL = (x, y, z) => {
    const dx = (x - p[0]) / sc, dy = (y - p[1]) / sc, dz = (z - p[2]) / sc;
    return [dx * ex[0] + dy * ex[1] + dz * ex[2], dx * n[0] + dy * n[1] + dz * n[2], dx * ez[0] + dy * ez[1] + dz * ez[2]];
  };
  return {
    c: p, r: 0.31 * sc,
    sdf(x, y, z) {
      const dx = (x - p[0]) / sc, dy = (y - p[1]) / sc, dz = (z - p[2]) / sc;
      const lx = dx * ex[0] + dy * ex[1] + dz * ex[2], ly = dx * n[0] + dy * n[1] + dz * n[2], lz = dx * ez[0] + dy * ez[1] + dz * ez[2];
      let d = boomLocal(lx, ly, lz);
      if (sl) d = Math.max(d, lx * sl.n[0] + ly * sl.n[1] + lz * sl.n[2] - sl.off);
      return d * sc;
    },
    mat(x, y, z) {
      const l = toL(x, y, z);
      if (sl && Math.abs(l[0] * sl.n[0] + l[1] * sl.n[1] + l[2] * sl.n[2] - sl.off) < 0.004) return MAT.cut;
      return boomMatLocal(l[0], l[1], l[2]);
    },
    // world position of a local point
    toWorld(lx, ly, lz) { return [p[0] + (ex[0] * lx + n[0] * ly + ez[0] * lz) * sc, p[1] + (ex[1] * lx + n[1] * ly + ez[1] * lz) * sc, p[2] + (ex[2] * lx + n[2] * ly + ez[2] * lz) * sc]; },
  };
}
boomerang.TIP = Math.hypot(BL * Math.sin(BETA), EZ - BL * Math.cos(BETA)); // radius of swept tip circle
boomerang.ARMS = ARMS; boomerang.BL = BL; boomerang.EZ = EZ; boomerang.CH = CH; boomerang.R1 = R1;

// ---------------- pip, the thrower ----------------
// pose: { yaw, hop, squash, armR:[x,y,z] dir, armL, look:[world point], blink, earDroop, earUp }
const ARM_LEN = 0.26;
function pip(pos, pose = {}) {
  const yaw = pose.yaw || 0, cy = Math.cos(yaw), sy = Math.sin(yaw);
  const hop = pose.hop || 0;
  const sq = pose.squash || 1;
  const sxz = 1 / Math.sqrt(sq);
  const P0 = [pos[0], pos[1] + hop, pos[2]];
  // world->local (local z = facing direction)
  const toL = (x, y, z) => { const dx = x - P0[0], dy = y - P0[1], dz = z - P0[2]; return [cy * dx - sy * dz, dy, sy * dx + cy * dz]; };
  const toW = (lx, ly, lz) => [P0[0] + cy * lx + sy * lz, P0[1] + ly, P0[2] - sy * lx + cy * lz];
  const by = 0.4 * sq;
  const brx = 0.3 * sxz, bry = 0.34 * sq, brz = 0.27 * sxz;
  // eyes
  const eyeY = by + 0.1 * sq, eyeX = 0.105 * sxz, eyeZ = 0.205 * sxz;
  const blink = clamp(pose.blink || 0, 0, 1);
  const eyeR = 0.062, eyeRy = Math.max(0.006, 0.062 * (1 - blink));
  let look = [0, 0, 1];
  if (pose.look) { const l = toL(pose.look[0], pose.look[1], pose.look[2]); look = norm(sub(l, [0, eyeY, eyeZ])); if (look[2] < 0.35) { look[2] = 0.35; look = norm(look); } }
  const pup = [look[0] * 0.04, look[1] * 0.04, look[2] * 0.04];
  // ears
  const droop = pose.earDroop || 0, eUp = pose.earUp || 0;
  const ear = (sg) => {
    const a = [sg * 0.12 * sxz, by + 0.24 * sq, -0.03];
    const tipDir = norm([sg * (0.28 + droop * 0.9 - eUp * 0.15), 1 - droop * 0.9 + eUp * 0.2, -0.18 - droop * 0.2]);
    return { a, b: add(a, mul(tipDir, 0.3)) };
  };
  const eR = ear(1), eL = ear(-1);
  // arms
  const sh = (sg) => [sg * 0.25 * sxz, by + 0.02, 0.06];
  const shR = sh(1), shL = sh(-1);
  const aR = norm(pose.armR || [0.55, -0.8, 0.15]), aL = norm(pose.armL || [-0.55, -0.8, 0.15]);
  const hR = add(shR, mul(aR, ARM_LEN)), hL = add(shL, mul(aL, ARM_LEN));

  function parts(lx, ly, lz) {
    // returns [d, mat]
    const ax = Math.abs(lx);
    let d = sdEllipsoid(lx, ly - by, lz, brx, bry, brz), m = MAT.fur;
    // feet
    const df = sdEllipsoid(ax - 0.12, ly - 0.035, lz - 0.08, 0.085, 0.05, 0.12);
    // arms
    const dar = Math.min(sdCapsule(lx, ly, lz, shR[0], shR[1], shR[2], hR[0], hR[1], hR[2], 0.045), sdSphere(lx - hR[0], ly - hR[1], lz - hR[2], 0.056));
    const dal = Math.min(sdCapsule(lx, ly, lz, shL[0], shL[1], shL[2], hL[0], hL[1], hL[2], 0.045), sdSphere(lx - hL[0], ly - hL[1], lz - hL[2], 0.056));
    const dears = Math.min(
      sdRoundCone(lx, ly, lz, eR.a[0], eR.a[1], eR.a[2], eR.b[0], eR.b[1], eR.b[2], 0.075, 0.045),
      sdRoundCone(lx, ly, lz, eL.a[0], eL.a[1], eL.a[2], eL.b[0], eL.b[1], eL.b[2], 0.075, 0.045));
    const dtail = sdSphere(lx, ly - 0.2 * sq, lz + 0.26 * sxz, 0.07);
    let body = smin(d, df, 0.04);
    body = smin(body, dar, 0.03);
    body = smin(body, dal, 0.03);
    body = smin(body, dears, 0.05);
    body = smin(body, dtail, 0.03);
    // eyes (separate, sit in the face)
    const de = sdEllipsoid(ax - eyeX, ly - eyeY, lz - eyeZ, eyeR, eyeRy, eyeR);
    const dp = sdEllipsoid((lx - Math.sign(lx || 1) * eyeX) - pup[0], ly - eyeY - pup[1] * (1 - blink), lz - eyeZ - pup[2], 0.035, Math.max(0.004, 0.04 * (1 - blink)), 0.035);
    const dn = sdEllipsoid(lx, ly - (by + 0.03 * sq), lz - (brz - 0.005), 0.032, 0.024, 0.026);
    let dd = Math.min(body, de, dp, dn);
    if (dd === dp) m = MAT.pupil;
    else if (dd === de) m = MAT.eye;
    else if (dd === dn) m = MAT.nose;
    else {
      // fur regions
      if (dears < d - 0.01 && dears < dar && dears < dal) {
        // inner ear: front-facing part of ear
        const ea = lx > 0 ? eR : eL;
        const t = clamp(((lx - ea.a[0]) * (ea.b[0] - ea.a[0]) + (ly - ea.a[1]) * (ea.b[1] - ea.a[1]) + (lz - ea.a[2]) * (ea.b[2] - ea.a[2])) / 0.09, 0, 1);
        const cz = ea.a[2] + (ea.b[2] - ea.a[2]) * t;
        if (lz > cz + 0.025 && t > 0.15 && t < 0.92) m = MAT.pink;
      } else if (df < d && df < dar && df < dal) m = ly < 0.03 ? MAT.pad : MAT.fur;
      else if (lz > 0.1 && ly < by - 0.02 && ax < 0.19) m = MAT.belly;
      else if (lz > 0.15 && Math.hypot(ax - 0.18, ly - (by + 0.0)) < 0.045) m = MAT.pink;
    }
    return [dd, m];
  }
  const c = toW(0, 0.5, 0);
  return {
    c, r: 0.82,
    sdf(x, y, z) { const l = toL(x, y, z); return parts(l[0], l[1], l[2])[0]; },
    mat(x, y, z) { const l = toL(x, y, z); return parts(l[0], l[1], l[2])[1]; },
    handR: toW(hR[0], hR[1], hR[2]), handL: toW(hL[0], hL[1], hL[2]),
    toW,
  };
}

// ---------------- scenery ----------------
function tree(base, size, seed) {
  const s = size;
  const lean = (S.hash1(seed) - 0.5) * 0.5;
  const top = [base[0] + lean * s, base[1] + 3.2 * s, base[2]];
  const blobs = [];
  for (let i = 0; i < 6; i++) {
    const a = i * 2.4 + seed, rr = (0.9 + S.hash1(seed * 7 + i) * 0.7) * s;
    blobs.push([top[0] + Math.cos(a) * 1.0 * s, top[1] + (S.hash1(i + seed * 3) * 1.1 + 0.3) * s, top[2] + Math.sin(a) * 1.0 * s, rr]);
  }
  const br1 = [top[0] + 0.9 * s, top[1] + 0.6 * s, top[2] + 0.2 * s], br2 = [top[0] - 0.8 * s, top[1] + 0.8 * s, top[2] - 0.3 * s];
  const parts = (x, y, z) => {
    let dt = sdRoundCone(x, y, z, base[0], base[1] - 0.2, base[2], top[0], top[1], top[2], 0.32 * s, 0.16 * s);
    dt = Math.min(dt, sdCapsule(x, y, z, top[0], top[1], top[2], br1[0], br1[1], br1[2], 0.1 * s), sdCapsule(x, y, z, top[0], top[1], top[2], br2[0], br2[1], br2[2], 0.1 * s));
    let dl = 1e9;
    for (const b of blobs) dl = smin(dl, sdEllipsoid(x - b[0], y - b[1], z - b[2], b[3], b[3] * 0.62, b[3]), 0.5 * s);
    dl += 0.06 * s * Math.sin(x * 5 / s) * Math.sin(y * 6 / s) * Math.sin(z * 5 / s);
    return [dt, dl];
  };
  return {
    c: [top[0], top[1] + 0.3 * s, top[2]], r: 4.2 * s,
    sdf(x, y, z) { const p = parts(x, y, z); return Math.min(p[0], p[1]) * 0.9; },
    mat(x, y, z) { const p = parts(x, y, z); return p[1] < p[0] ? MAT.leaf : MAT.bark; },
  };
}
function rock(c, r, seed) {
  return {
    c, r: r * 1.3,
    sdf(x, y, z) {
      const dx = x - c[0], dy = y - c[1], dz = z - c[2];
      return sdEllipsoid(dx, dy, dz, r, r * 0.6, r * 0.85) + 0.04 * r * Math.sin(dx * 9 / r + seed) * Math.sin(dz * 7 / r) * Math.sin(dy * 8 / r);
    },
    mat() { return MAT.rock; },
  };
}
function post(c, h, w) {
  return { c: [c[0], c[1] + h / 2, c[2]], r: h * 0.6 + w, sdf(x, y, z) { return sdRoundBox(x - c[0], y - c[1] - h / 2, z - c[2], w, h / 2, w, w * 0.4); }, mat() { return MAT.post; } };
}
function ball(c, r) {
  return { c, r: r * 1.05, sdf(x, y, z) { return sdSphere(x - c[0], y - c[1], z - c[2], r); }, mat() { return MAT.ball; } };
}

// straight arrow from a along dir with total length L, shaft radius rad
function arrow(a, dir, L, rad, mat) {
  dir = norm(dir);
  const headL = Math.min(L * 0.45, rad * 5.5);
  const b = add(a, mul(dir, L - headL)), tip = add(a, mul(dir, L));
  const c = add(a, mul(dir, L / 2));
  return {
    c, r: L / 2 + rad * 3, shadow: false,
    sdf(x, y, z) {
      const d1 = sdCapsule(x, y, z, a[0], a[1], a[2], b[0], b[1], b[2], rad);
      const d2 = sdRoundCone(x, y, z, b[0], b[1], b[2], tip[0], tip[1], tip[2], rad * 2.4, rad * 0.3);
      return Math.min(d1, d2);
    },
    mat() { return mat; },
  };
}
// curved arrow: arc of radius R around axis through centre, from angle a0 to a1 (in the frame ex/ey around axis)
function arcArrow(center, axis, ex, R, a0, a1, rad, mat) {
  axis = norm(axis); ex = norm(sub(ex, mul(axis, dot(ex, axis))));
  const ey = cross(axis, ex);
  const ang = a1 - a0;
  const headA = Math.min(Math.abs(ang) * 0.35, (rad * 6) / R) * Math.sign(ang);
  const aEnd = a1 - headA;
  const P = (a) => add(center, add(mul(ex, Math.cos(a) * R), mul(ey, Math.sin(a) * R)));
  const hb = P(aEnd), tip = P(a1);
  return {
    c: center, r: R + rad * 3, shadow: false,
    sdf(x, y, z) {
      const dx = x - center[0], dy = y - center[1], dz = z - center[2];
      const lx = dx * ex[0] + dy * ex[1] + dz * ex[2], ly = dx * ey[0] + dy * ey[1] + dz * ey[2], lz = dx * axis[0] + dy * axis[1] + dz * axis[2];
      let a = Math.atan2(ly, lx);
      // clamp angle into arc range [min,max]
      const lo = Math.min(a0, aEnd), hi = Math.max(a0, aEnd);
      // unwrap a near the arc
      const mid = (lo + hi) / 2;
      while (a < mid - Math.PI) a += 2 * Math.PI;
      while (a > mid + Math.PI) a -= 2 * Math.PI;
      const ac = clamp(a, lo, hi);
      const px = Math.cos(ac) * R, py = Math.sin(ac) * R;
      const d1 = Math.sqrt((lx - px) ** 2 + (ly - py) ** 2 + lz * lz) - rad;
      const d2 = sdRoundCone(x, y, z, hb[0], hb[1], hb[2], tip[0], tip[1], tip[2], rad * 2.4, rad * 0.3);
      return Math.min(d1, d2);
    },
    mat() { return mat; },
  };
}
function rod(a, b, rad, mat) {
  const c = mul(add(a, b), 0.5);
  return { c, r: S.len(sub(b, a)) / 2 + rad * 2, shadow: false, sdf(x, y, z) { return Math.min(sdCapsule(x, y, z, a[0], a[1], a[2], b[0], b[1], b[2], rad), sdSphere(x - b[0], y - b[1], z - b[2], rad * 1.8)); }, mat() { return mat; } };
}

module.exports = { boomerang, pip, tree, rock, post, ball, arrow, arcArrow, rod };
