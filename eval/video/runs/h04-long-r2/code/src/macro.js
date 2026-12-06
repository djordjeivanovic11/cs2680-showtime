// Macro world: a spider tarsus (foot) covered in branched, distally-angled setae; silk threads with glue droplets.
// Built as one custom SDF so glue droplets can wet the hairs (smooth union).
import { hash, smin, sdCapsule, sdRoundCone, sat, clamp, mix, norm, cross, sub, dot, add, mul } from './core.js';
import { MI } from './palette.js';

const SX = 0.28;            // axial spacing of hair cells
const NA = 22;              // angular cells
const SA = (2 * Math.PI) / NA;
const R0 = 0.052, R1 = 0.016; // hair radius base/tip

// leg: { O, ex, ey, ez, L, washed, sheen (x position or null) }
// hero: [{xb, th, a, l}] explicit setae (leg-local), excluded from the repetition
// threads: [{a:[x,y,z], b:[x,y,z], r}] capsules (world)
// drops: [{c:[x,y,z], r, smear}] spheres (world)
export function makeMacro(cfg) {
  const leg = cfg.leg || null;
  const hero = cfg.hero || [];
  const threads = cfg.threads || [];
  const drops = cfg.drops || [];
  const T = new Float64Array(threads.length * 7);
  threads.forEach((t, i) => { T.set([t.a[0], t.a[1], t.a[2], t.b[0], t.b[1], t.b[2], t.r], i * 7); });
  const D = new Float64Array(drops.length * 4);
  drops.forEach((d, i) => { D.set([d.c[0], d.c[1], d.c[2], d.r], i * 4); });
  const nT = threads.length, nD = drops.length;
  const kWet = cfg.kWet ?? 0.06;

  let O, ex, ey, ez, L, hairMax;
  if (leg) { O = leg.O; ex = leg.ex; ey = leg.ey; ez = leg.ez; L = leg.L || 5; hairMax = 0.75; }
  const heroCells = hero.map((h) => [h.xb, h.th]);

  const radiusAt = (x) => (x < 0 ? mix(1.15, 1.05, (x + 7) / 7) : mix(1.0, 0.6, Math.min(1, x / L)));

  // ---- precomputed seta table (one hair per cell, jittered so they are not in regular rows) ----
  const K = 12; // fields per cell
  let TAB = null, CI0 = 0, NCI = 0;
  const HTAB = new Float64Array(Math.max(1, hero.length) * K);
  function fillCell(arr, o, xb, thb, a, l) {
    const ca = Math.cos(a), sa = Math.sin(a);
    arr[o] = xb; arr[o + 1] = Math.cos(thb); arr[o + 2] = Math.sin(thb);
    arr[o + 3] = ca; arr[o + 4] = sa; arr[o + 5] = l; arr[o + 6] = radiusAt(xb) - 0.04;
    const a2 = a + 0.55; arr[o + 7] = 0.3 * l * ca; arr[o + 8] = 0.3 * l * sa; arr[o + 9] = Math.cos(a2); arr[o + 10] = Math.sin(a2);
    arr[o + 11] = 1;
  }
  if (leg) {
    CI0 = Math.floor(-9 / SX) - 2; const ci1 = Math.floor(L / SX) + 2; NCI = ci1 - CI0 + 1;
    TAB = new Float64Array(NCI * NA * K);
    for (let ci = CI0; ci <= ci1; ci++) for (let j = 0; j < NA; j++) {
      const o = ((ci - CI0) * NA + j) * K;
      const xb = (ci + 0.5 + (hash(ci, j, 1) - 0.5) * 0.7) * SX;
      const thb = (j + 0.5 + (hash(ci, j, 2) - 0.5) * 0.6) * SA;
      fillCell(TAB, o, xb, thb, 0.4 + (hash(ci, j, 3) - 0.5) * 0.28, 0.82 + hash(ci, j, 4) * 0.36);
      let ok = xb <= L - 0.3 && xb >= -9;
      for (const h of hero) if (Math.abs(h.xb - xb) < 0.3 && Math.abs(angWrap(h.th - thb)) < 0.22) ok = false;
      TAB[o + 11] = ok ? 1 : 0;
    }
    hero.forEach((h, k) => fillCell(HTAB, k * K, h.xb, h.th, h.a, h.l));
  }

  // distance from leg-local point to the seta in table cell o; sets HIT_H
  let HIT_H = 0;
  function hairDistT(arr, o, x, y, z, best) {
    const vin = y * arr[o + 1] + z * arr[o + 2];
    if (vin < 0) return 1e9;
    const w = -y * arr[o + 2] + z * arr[o + 1];
    const aw = Math.abs(w) - R0;
    if (aw > best) return 1e9;
    const u = x - arr[o], v = vin - arr[o + 6];
    const ca = arr[o + 3], sa = arr[o + 4], l = arr[o + 5];
    const lc = l * ca;
    const out = u < 0 ? -u : u > lc ? u - lc : 0;
    if (out - R0 > best) return 1e9;
    let h = (u * ca + v * sa) / l; h = h < 0 ? 0 : h > 1 ? 1 : h;
    const du = u - h * lc, dv = v - h * l * sa;
    let d = Math.sqrt(du * du + dv * dv + w * w) - (R0 + (R1 - R0) * h);
    HIT_H = h;
    // spur near the base on the exterior side, projecting distally
    const bu = arr[o + 7];
    if (u > bu - 0.08 && u < bu + 0.32) {
      const bv = arr[o + 8], c2 = arr[o + 9], s2 = arr[o + 10];
      let h2 = ((u - bu) * c2 + (v - bv) * s2) / 0.24; h2 = h2 < 0 ? 0 : h2 > 1 ? 1 : h2;
      const eu = u - bu - h2 * 0.24 * c2, ev = v - bv - h2 * 0.24 * s2;
      const d2 = Math.sqrt(eu * eu + ev * ev + w * w) - (0.022 - 0.014 * h2);
      if (d2 < d) { d = d2; HIT_H = 0.3; }
    }
    return d;
  }

  // leg-local SDF; returns distance and sets LM (0 body,1 hair,2 claw)
  let LM = 0;
  function legDist(px, py, pz, best) {
    const qx = px - O[0], qy = py - O[1], qz = pz - O[2];
    const x = qx * ex[0] + qy * ex[1] + qz * ex[2];
    const y = qx * ey[0] + qy * ey[1] + qz * ey[2];
    const z = qx * ez[0] + qy * ez[1] + qz * ez[2];
    const rr = Math.sqrt(y * y + z * z);
    // quick reject: far from the whole foot
    const far = Math.max(rr - 2.0, -9.5 - x, x - L - 1.2);
    if (far > best) return far;
    // body
    let d = sdRoundCone(x, y, z, 0, 0, 0, L, 0, 0, 1.0, 0.6);
    d = smin(d, sdRoundCone(x, y, z, -9, 0, 0, -0.12, 0, 0, 1.18, 1.06), 0.12);
    LM = 0;
    // claws (3), curving ventrally (-y)
    if (x > L - 1) {
      for (let c = -1; c <= 1; c++) {
        const zc = c * 0.26, s = c === 0 ? 0.8 : 1;
        const p0x = L - 0.05, p0y = -0.05 * s, p1x = L + 0.5 * s, p1y = -0.08 * s, p2x = L + 0.78 * s, p2y = -0.42 * s, p3x = L + 0.62 * s, p3y = -0.74 * s;
        let dc = sdRoundCone(x, y, z, p0x, p0y, zc, p1x, p1y, zc * 1.1, 0.13 * s, 0.1 * s);
        dc = Math.min(dc, sdRoundCone(x, y, z, p1x, p1y, zc * 1.1, p2x, p2y, zc * 1.15, 0.1 * s, 0.07 * s));
        dc = Math.min(dc, sdRoundCone(x, y, z, p2x, p2y, zc * 1.15, p3x, p3y, zc * 1.15, 0.07 * s, 0.025 * s));
        if (dc < d) LM = 2;
        d = smin(d, dc, 0.04);
      }
    }
    // hairs: only inside the hairy shell
    if (x > -9.2 && x < L + 0.9) {
      const Rx = radiusAt(Math.min(x, L));
      const shell = rr - (Rx + hairMax);
      if (shell > d) return d;
      if (shell > best) return Math.min(d, shell);
      const th = Math.atan2(z, y);
      const cj = Math.floor(th / SA);
      const ci0 = Math.max(CI0, Math.floor((x - 1.2) / SX - 0.5)), ci1 = Math.min(CI0 + NCI - 1, Math.floor(x / SX + 0.5));
      let dh = Math.min(best, d) + 0.05, hh = 0;
      for (let ci = ci0; ci <= ci1; ci++) {
        const rowo = (ci - CI0) * NA;
        for (let dj = -1; dj <= 1; dj++) {
          const jw = (((cj + dj) % NA) + NA) % NA;
          const o = (rowo + jw) * K;
          if (TAB[o + 11] === 0) continue;
          const dd = hairDistT(TAB, o, x, y, z, dh);
          if (dd < dh) { dh = dd; hh = HIT_H; }
        }
      }
      for (let k = 0; k < hero.length; k++) {
        const dd = hairDistT(HTAB, k * K, x, y, z, dh);
        if (dd < dh) { dh = dd; hh = HIT_H; }
      }
      if (dh < d) { LH = hh; LM = 1; }
      d = smin(d, dh, 0.03);
    }
    return d;
  }
  let LH = 0;

  let KM = 0; // which component won: 0 leg, 1 thread, 2 drop
  let KD = -1;
  function fn(px, py, pz) {
    let best = 1e9;
    // drops + threads
    let dt = 1e9;
    for (let i = 0; i < nT; i++) {
      const o = i * 7;
      const d = sdCapsule(px, py, pz, T[o], T[o + 1], T[o + 2], T[o + 3], T[o + 4], T[o + 5], T[o + 6]);
      if (d < dt) dt = d;
    }
    let dd = 1e9, kd = -1;
    for (let i = 0; i < nD; i++) {
      const o = i * 4;
      const ax = px - D[o], ay = py - D[o + 1], az = pz - D[o + 2];
      const d = Math.sqrt(ax * ax + ay * ay + az * az) - D[o + 3];
      if (d < dd) { dd = d; kd = i; }
    }
    const dg = smin(dt, dd, 0.09);
    best = dg; KM = dd < dt ? 2 : 1; KD = kd;
    if (leg) {
      const dl = legDist(px, py, pz, best + kWet);
      // glue droplets wet the hairs they touch (meniscus via smooth union)
      const wet = smin(dd, dl, kWet);
      if (dl < dd && dl < dt) KM = 0;
      best = Math.min(dg, wet);
    }
    return best;
  }

  function detail(px, py, pz) {
    fn(px, py, pz);
    const washed = leg && leg.washed;
    if (KM === 2) {
      const dr = drops[KD];
      if (dr && dr.smear) return MI.glueSmear;
      // translucent look: lit from inside on the side away from the light
      const o = KD * 4;
      const ny = (py - D[o + 1]) / D[o + 3];
      const nx = (px - D[o]) / D[o + 3];
      if (ny < -0.35 && nx > -0.2) return MI.glueGlow;
      return MI.glue;
    }
    if (KM === 1) return MI.thread;
    legDist(px, py, pz, 1e9);
    if (LM === 2) return MI.claw;
    if (LM === 1) {
      if (leg.sheen != null) {
        const qx = px - O[0], qy = py - O[1], qz = pz - O[2];
        const x = qx * ex[0] + qy * ex[1] + qz * ex[2];
        if (Math.abs(x - leg.sheen) < 0.6) return MI.sheen;
      }
      if (washed) return MI.hairWashed;
      return LH > 0.72 ? MI.hairTip : MI.hair;
    }
    if (leg.sheen != null) {
      const qx = px - O[0], qy = py - O[1], qz = pz - O[2];
      const x = qx * ex[0] + qy * ex[1] + qz * ex[2];
      if (Math.abs(x - leg.sheen) < 0.45) return MI.sheen;
    }
    return washed ? MI.skinWashed : MI.skin;
  }
  return { fn, detail };
}

function angWrap(a) { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; }
function angDiff(a, b) { return angWrap(a - b); }

// leg frame from position, distal axis and a vector the hairy contact side should face
export function legFrame(O, axis, face, L = 5) {
  const ex = norm(axis);
  const ey = norm(sub(face, mul(ex, dot(face, ex))));
  const ez = cross(ex, ey);
  return { O, ex, ey, ez, L };
}
// world point on a seta given in leg-local params at fraction h, lifted by off (along hair normal, outward)
export function hairPoint(leg, hr, h, off = 0) {
  const radiusAt = (x) => (x < 0 ? mix(1.15, 1.05, (x + 7) / 7) : mix(1.0, 0.6, Math.min(1, x / leg.L)));
  const Rb = radiusAt(hr.xb) - 0.04;
  const ca = Math.cos(hr.a), sa = Math.sin(hr.a);
  const u = hr.xb + h * hr.l * ca + off * -sa;
  const v = Rb + h * hr.l * sa + off * ca;
  const y = v * Math.cos(hr.th), z = v * Math.sin(hr.th);
  return [
    leg.O[0] + leg.ex[0] * u + leg.ey[0] * y + leg.ez[0] * z,
    leg.O[1] + leg.ex[1] * u + leg.ey[1] * y + leg.ez[1] * z,
    leg.O[2] + leg.ex[2] * u + leg.ey[2] * y + leg.ez[2] * z,
  ];
}
