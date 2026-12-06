// An orb-weaving spider for the SDF renderer (looks: golden silk orb-weaver). Pure function of its pose. Written for this film
// (the shared kit is read-only from this project); general and parametric so it can move into the kit later.
// Local space: the web lies in the plane z = 0, the spider stands in front of it (z > 0, dorsal side toward +z), head toward
// +y before `spin` (radians, rotation about z in the web plane; spin = PI hangs her head down). Units: millimetres (a female
// golden silk orb-weaver: body about 30 mm, leg I about 46 mm); world size via `scale`.
//
//   spider({ pos, scale, spin, feet, walk, stride, thrust, raise, id })
//     feet:   optional array of 8 local points [x, y, z] (order L1..L4, R1..R4); default = a resting pose on the web plane
//     walk:   gait phase (cycles; feet step in an alternating tetrapod), stride: step length (mm) along the heading
//     thrust: 0-1, the left leg IV swings back to the spinnerets and presses the sticky line (the orb-building move)
//   spiderFeet(pose) -> the 8 foot points used; spinneretOf(pose) -> where the line leaves the body.
import { sdfObject, sdEllipsoid, sdSphere, sdCapsule, smin, setPart, clamp01, mix } from "../../../../toolkits/pixel-space/kit/sdf.js";
const { abs, sin, cos, sqrt, min, max, PI, floor } = Math;

const CARA = 0, ABD = 1, FEMUR = 2, TIBIA = 3, TARSUS = 4, TUFT = 5, EYE = 6, FANG = 7, SPIN = 8;
export const SPIDER_LOOKS = {
  golden: { cara: [0.9, 0.88, 0.8], caraSide: [0.3, 0.22, 0.14], abd: [0.86, 0.7, 0.2], abdBelly: [0.4, 0.28, 0.1], spot: [1.0, 0.97, 0.84],
    femur: [0.78, 0.38, 0.1], tibia: [0.66, 0.3, 0.08], tarsus: [0.4, 0.2, 0.07], tuft: [0.09, 0.06, 0.045], eye: [0.05, 0.03, 0.03] },
};
// leg k = 0..3 (I..IV): hip angle from +y, foot angle from +y, length, thickness
const LEGS = [
  { hip: 0.62, foot: 0.42, L: 46, k: 1.15, tufts: true },
  { hip: 1.2, foot: 1.02, L: 40, k: 1.1, tufts: true },
  { hip: 1.85, foot: 1.8, L: 22, k: 0.95, tufts: false },
  { hip: 2.45, foot: 2.72, L: 38, k: 1.1, tufts: true },
];
const HIP_C = [0, 4.2, 2.6];
const SPINNERET = [0, -19.5, 3.2];

function rot2(x, y, a) { const c = cos(a), s = sin(a); return [x * c - y * s, x * s + y * c]; }

/** The 8 foot points in local space (L1..L4, R1..R4) for a pose. */
export function spiderFeet(pose = {}) {
  const P = { spin: 0, walk: 0, stride: 8, thrust: 0, ...pose };
  if (P.feet) return P.feet;
  const out = [];
  for (let side = 0; side < 2; side++) {
    const s = side === 0 ? -1 : 1;
    for (let k = 0; k < 4; k++) {
      const G = LEGS[k];
      const reach = G.L * 0.74;
      let bx = s * reach * sin(G.foot), by = HIP_C[1] + reach * cos(G.foot), bz = 0;
      if (P.walk) {
        const ph = P.walk + ((k + side) % 2) * 0.5;
        const u = ph - floor(ph);
        const stance = u < 0.62;
        const v = stance ? u / 0.62 : (u - 0.62) / 0.38;
        by += (stance ? mix(0.5, -0.5, v) : mix(-0.5, 0.5, v)) * P.stride;
        if (!stance) bz += sin(v * PI) * 6;
      }
      if (P.thrust > 0 && side === 0 && k === 3) {
        const u = clamp01(P.thrust);
        bx = mix(bx, -4.5, u); by = mix(by, SPINNERET[1] - 5, u); bz = mix(bz, 3.2, u);
      }
      const [x, y] = rot2(bx, by, P.spin);
      out.push([x, y, bz]);
    }
  }
  return out;
}

export function spider(pose = {}) {
  const P = { pos: [0, 0, 0], scale: 1, spin: 0, raise: 0, look: SPIDER_LOOKS.golden, ...pose };
  const Lk = P.look;
  const feet = spiderFeet(P);
  const cs = cos(P.spin), sn = sin(P.spin);
  const lift = P.raise;
  const legs = [];
  for (let side = 0; side < 2; side++) {
    const s = side === 0 ? -1 : 1;
    for (let k = 0; k < 4; k++) {
      const G = LEGS[k];
      const [hx, hy] = rot2(s * 2.6 * sin(G.hip), HIP_C[1] + 2.9 * cos(G.hip), P.spin);
      const H = [hx, hy, HIP_C[2] + lift];
      const F = feet[side * 4 + k];
      const dx = F[0] - H[0], dy = F[1] - H[1], dz = F[2] - H[2];
      const d = sqrt(dx * dx + dy * dy + dz * dz) || 1;
      const L1 = G.L * 0.5;
      const half = min(d / 2, L1 * 0.999);
      const hgt = sqrt(max(0, L1 * L1 - half * half));
      // bend: out of the web (+z), perpendicular to the leg's line
      let nx = 0, ny = 0, nz = 1;
      const dn = dz / d;
      nx -= dn * dx / d; ny -= dn * dy / d; nz -= dn * dz / d;
      const nl = sqrt(nx * nx + ny * ny + nz * nz) || 1;
      nx /= nl; ny /= nl; nz /= nl;
      const K = [H[0] + dx * 0.5 + nx * hgt, H[1] + dy * 0.5 + ny * hgt, H[2] + dz * 0.5 + nz * hgt];
      const A = [K[0] + (F[0] - K[0]) * 0.78, K[1] + (F[1] - K[1]) * 0.78, K[2] + (F[2] - K[2]) * 0.78 + G.L * 0.035];
      const T1 = [H[0] + (K[0] - H[0]) * 0.8, H[1] + (K[1] - H[1]) * 0.8, H[2] + (K[2] - H[2]) * 0.8];
      const T2 = [K[0] + (A[0] - K[0]) * 0.5, K[1] + (A[1] - K[1]) * 0.5, K[2] + (A[2] - K[2]) * 0.5];
      legs.push({ H, K, A, F, rr: G.k, tufts: G.tufts, T1, T2, bR: hgt + 3.5 });
    }
  }
  const bodyMap = (x, y, z) => {
    const bx = x * cs + y * sn, by = -x * sn + y * cs, bz = z - lift;
    let d = sdEllipsoid(bx, by - 4.2, bz - 2.8, 3.5, 4.8, 2.3), pid = CARA;
    const e = sdSphere(abs(bx) - 0.8, by - 8.3, bz - 3.9, 0.62);
    if (e < d) { d = e; pid = EYE; }
    const f = sdEllipsoid(abs(bx) - 0.95, by - 9.0, bz - 1.9, 0.75, 1.15, 0.85);
    if (f < d) pid = FANG;
    d = smin(d, f, 0.3);
    d = smin(d, sdCapsule(bx, by, bz, 0, -0.5, 2.6, 0, 1.2, 2.6, 0.9), 0.6);
    const ay = by + 9.6;
    const a = sdEllipsoid(bx, ay, bz - 4.3 + ay * 0.03, 4.1, 10.8, 3.8);
    if (a < d) pid = ABD;
    d = smin(d, a, 0.9);
    const sp = sdCapsule(bx, by, bz, 0, -19.2, 3.2, 0, -20.6, 2.6, 0.75);
    if (sp < d) pid = SPIN;
    d = smin(d, sp, 0.4);
    setPart(pid);
    return d;
  };
  const legMap = (g) => (x, y, z) => {
    const r = g.rr;
    let d = sdCapsule(x, y, z, g.H[0], g.H[1], g.H[2], g.K[0], g.K[1], g.K[2], 0.95 * r), pid = FEMUR;
    const s2 = sdCapsule(x, y, z, g.K[0], g.K[1], g.K[2], g.A[0], g.A[1], g.A[2], 0.62 * r);
    if (s2 < d) { pid = TIBIA; d = s2; }
    const s3 = sdCapsule(x, y, z, g.A[0], g.A[1], g.A[2], g.F[0], g.F[1], g.F[2], 0.36 * r);
    if (s3 < d) pid = TARSUS;
    d = smin(d, s3, 0.2);
    if (g.tufts) {
      const t = min(sdSphere(x - g.T1[0], y - g.T1[1], z - g.T1[2], 1.45 * r), sdSphere(x - g.T2[0], y - g.T2[1], z - g.T2[2], 1.05 * r));
      if (t < d) pid = TUFT;
      d = smin(d, t, 0.6);
    }
    setPart(pid);
    return d;
  };
  const material = (h) => {
    h.spec = 0.25; h.shin = 18; h.rim = 1.6; h.wrap = 0.15;
    const p = h.part;
    const bx = h.lx * cs + h.ly * sn, by = -h.lx * sn + h.ly * cs;
    if (p === CARA) {
      const top = clamp01((h.lz - lift - 3.0) / 1.6);
      const fur = 0.9 + 0.1 * sin(bx * 9 + by * 7);
      h.r = mix(Lk.caraSide[0], Lk.cara[0], top) * fur; h.g = mix(Lk.caraSide[1], Lk.cara[1], top) * fur; h.b = mix(Lk.caraSide[2], Lk.cara[2], top) * fur;
      h.spec = 0.4; h.bandBias = 0.1; return;
    }
    if (p === ABD) {
      const top = clamp01((h.lz - lift - 3.2) / 3.2);
      let c = [mix(Lk.abdBelly[0], Lk.abd[0], top), mix(Lk.abdBelly[1], Lk.abd[1], top), mix(Lk.abdBelly[2], Lk.abd[2], top)];
      const row = abs(abs(bx) - 2.2);
      const sy = ((by + 40) % 3.6) - 1.8;
      if (top > 0.35 && Math.hypot(row, sy * 0.75) < 0.72 && by < -2) c = Lk.spot;
      if (top > 0.6 && Math.hypot(bx, sy) < 0.5 && by < -4) c = Lk.spot;
      h.r = c[0]; h.g = c[1]; h.b = c[2]; h.spec = 0.55; h.shin = 30; return;
    }
    if (p === EYE) { h.r = Lk.eye[0]; h.g = Lk.eye[1]; h.b = Lk.eye[2]; h.spec = 1.2; h.shin = 60; return; }
    if (p === FANG || p === SPIN) { h.r = 0.16; h.g = 0.09; h.b = 0.05; return; }
    if (p === TUFT) { h.r = Lk.tuft[0]; h.g = Lk.tuft[1]; h.b = Lk.tuft[2]; h.spec = 0.1; h.rim = 2.2; return; }
    const c = p === FEMUR ? Lk.femur : p === TIBIA ? Lk.tibia : Lk.tarsus;
    const fz = 0.82 + 0.18 * sin(h.lx * 13.1 + h.ly * 7.3 + h.lz * 11.7) * sin(h.lx * 5.3 - h.ly * 12.9);
    h.r = c[0] * fz; h.g = c[1] * fz; h.b = c[2] * fz; h.spec = 0.35;
  };
  const id = "spider" + (P.id || "");
  const [bcx, bcy] = rot2(0, -5.5, P.spin);
  const parts = [sdfObject({ map: bodyMap, bound: [bcx, bcy, 3.5 + lift, 16.5], origin: P.pos, scale: P.scale, material, id: id + "-body", outline: true })];
  legs.forEach((g, i) => {
    const pts = [g.H, g.K, g.A, g.F];
    let cx = 0, cy = 0, cz = 0;
    for (const p of pts) { cx += p[0] / 4; cy += p[1] / 4; cz += p[2] / 4; }
    let rb = 0;
    for (const p of pts) rb = max(rb, Math.hypot(p[0] - cx, p[1] - cy, p[2] - cz));
    parts.push(sdfObject({ map: legMap(g), bound: [cx, cy, cz, rb + 1.8 * g.rr], origin: P.pos, scale: P.scale, material, id: id + "-leg" + i, outline: true }));
  });
  return parts;
}

/** The spinneret tip in local space for a pose (where the sticky line leaves the body). */
export function spinneretOf(pose = {}) {
  const [x, y] = rot2(SPINNERET[0], SPINNERET[1] - 1.2, pose.spin || 0);
  return [x, y, SPINNERET[2] + (pose.raise || 0) - 0.6];
}
