// The tip of leg IV under the microscope: a tarsus covered on all sides with distally pointing, branched hairs (setae), two
// tarsal claws, and glue beads. Units: 0.1 mm (tarsus about 0.38 mm across = 3.8 units; glue beads 0.058 mm = 0.58 units, about
// 0.115 mm apart: S1). The tarsus axis is +x (distal = +x, the tip with the claws).
// Speed: the hairs are chains of sphere impostors (analytic, a depth buffer), the tarsus and claws one small SDF.
import { sdfObject, sdCapsule, smin, setPart, clamp01, mix, sphereSet, hash3 } from "../../../../toolkits/pixel-space/kit/sdf.js";
const { sin, cos, sqrt, floor, abs, min, max, PI, hypot } = Math;
const TAU = PI * 2;

const SKIN = 0, CLAW = 2;
export const FOOT_LOOK = { skin: [0.5, 0.25, 0.08], hair: [0.7, 0.42, 0.14], hairTip: [1.0, 0.86, 0.55], claw: [0.16, 0.08, 0.04], bare: [0.66, 0.36, 0.15] };

/**
 * foot({ pos, R, x0, x1, hairs, hairR, hairLen, lean, cellsA, cellX, sheen, sheenX, wet, camPos (cull far-side hairs), id })
 * -> { objects: [sdf], spheres: [sphereSet] }
 */
export function foot(o = {}) {
  const P = { pos: [0, 0, 0], R: 1.9, x0: -16, x1: 6, hairs: true, hairR: 0.085, hairLen: 2.3, lean: 0.95, cellsA: 26, cellX: 0.62, sheen: 0, sheenX: 0, wet: 0, claws: true, seed: 3, camPos: null, stepK: 0.75, ...o };
  const R = P.R, L = P.hairLen, cl = cos(P.lean), sl = sin(P.lean);
  const ox = P.pos[0], oy = P.pos[1], oz = P.pos[2];
  const rad = (x) => R * (x < P.x1 - 4 ? 1 : 1 - 0.45 * clamp01((x - (P.x1 - 4)) / 4));
  const Lk = FOOT_LOOK;
  const map = (x, y, z) => {
    const r = hypot(y, z);
    let d = sdCapsule(x, y, z, P.x0, 0, 0, P.x1 - 0.5, 0, 0, R), pid = SKIN;
    if (x > P.x1 - 4) d = max(d, r - rad(x));
    if (P.claws) {
      for (let s = -1; s <= 1; s += 2) {
        const cz = s * 0.55;
        const c = min(sdCapsule(x, y, z, P.x1 - 0.6, -0.2, cz, P.x1 + 1.2, -0.5, cz * 1.3, 0.32), sdCapsule(x, y, z, P.x1 + 1.2, -0.5, cz * 1.3, P.x1 + 1.9, -1.4, cz * 1.4, 0.2));
        if (c < d) pid = CLAW;
        d = smin(d, c, 0.2);
      }
    }
    setPart(pid);
    return d;
  };
  const material = (h) => {
    h.spec = 0.3; h.shin = 24; h.rim = 1.6; h.wrap = 0.2;
    if (h.part === CLAW) { h.r = Lk.claw[0]; h.g = Lk.claw[1]; h.b = Lk.claw[2]; h.spec = 0.8; h.shin = 50; return; }
    const c = P.hairs ? Lk.skin : Lk.bare;
    const ring = 0.85 + 0.15 * sin(h.lx * 2.1);
    h.r = c[0] * ring; h.g = c[1] * ring; h.b = c[2] * ring; h.spec = P.hairs ? 0.25 : 0.5; h.shin = P.hairs ? 20 : 30;
    if (P.wet > 0 && !P.hairs) { h.spec = 1.2; }
  };
  const objects = [sdfObject({ map, bound: [(P.x0 + P.x1) / 2, 0, 0, (P.x1 - P.x0) / 2 + R + 3], origin: P.pos, scale: 1, material, id: "foot" + (o.id || ""), outline: true })];
  if (!P.hairs) return { objects, spheres: [] };
  // hairs: sphere chains
  const X = [], Y = [], Z = [], Rr = [], U = [], XL = [];
  const dA = TAU / P.cellsA, dX = P.cellX;
  const nx0 = floor((P.x0 + 0.8) / dX), nx1 = floor((P.x1 - 0.6) / dX);
  const addChain = (ax, ay, az, bx, by, bz, r0, r1, u0, u1) => {
    const len = hypot(bx - ax, by - ay, bz - az);
    const n = max(2, Math.ceil(len / (min(r0, r1) * P.stepK)));
    for (let k = 0; k <= n; k++) {
      const u = k / n;
      X.push(ox + ax + (bx - ax) * u); Y.push(oy + ay + (by - ay) * u); Z.push(oz + az + (bz - az) * u);
      Rr.push(r0 + (r1 - r0) * u); U.push(u0 + (u1 - u0) * u); XL.push(ax + (bx - ax) * u);
    }
  };
  for (let ix = nx0; ix <= nx1; ix++) {
    for (let ia = 0; ia < P.cellsA; ia++) {
      const ja = hash3(ia, ix, 1, P.seed) - 0.5, jx = hash3(ia, ix, 2, P.seed) - 0.5;
      const a = (ia + 0.5 + ja * 0.6) * dA, x = (ix + 0.5 + jx * 0.6) * dX;
      const ca = cos(a), sa = sin(a);
      if (P.camPos) {
        // cull hairs on the far side of the tarsus
        const vx = P.camPos[0] - (ox + x), vy = P.camPos[1] - (oy + ca * R), vz = P.camPos[2] - (oz + sa * R);
        const vl = hypot(vx, vy, vz);
        if ((vy * ca + vz * sa) / vl < -0.35) continue;
      }
      const len = L * (0.75 + 0.45 * hash3(ia, ix, 3, P.seed));
      const rr = rad(x) - 0.05;
      const bx = x, by = ca * rr, bz = sa * rr;
      // a slight curve: the hair bends further toward the tip
      const mx = bx + len * 0.5 * sl * 0.8, my = by + ca * len * 0.5 * cl * 1.1, mz = bz + sa * len * 0.5 * cl * 1.1;
      const tx = bx + len * sl, ty = by + ca * len * cl, tz = bz + sa * len * cl;
      const hr = P.hairR;
      addChain(bx, by, bz, mx, my, mz, hr, hr * 0.85, 0, 0.5);
      addChain(mx, my, mz, tx, ty, tz, hr * 0.85, hr * 0.6, 0.5, 1);
      // branches on the outer side, in the basal half (S1: 137 of 143 branches in the basal half)
      const br = len * 0.28;
      const p1x = bx + (mx - bx) * 0.65, p1y = by + (my - by) * 0.65, p1z = bz + (mz - bz) * 0.65;
      addChain(p1x, p1y, p1z, p1x + br * 0.7, p1y + ca * br * 0.8, p1z + sa * br * 0.8, hr * 0.7, hr * 0.5, 0.35, 0.55);
      if (hash3(ia, ix, 5, P.seed) > 0.45) {
        addChain(mx, my, mz, mx + br * 0.6, my + ca * br * 0.8, mz + sa * br * 0.8, hr * 0.65, hr * 0.5, 0.5, 0.65);
      }
    }
  }
  const n = X.length;
  const sX = Float32Array.from(X), sY = Float32Array.from(Y), sZ = Float32Array.from(Z), sR = Float32Array.from(Rr);
  const hairMat = (h) => {
    const u = U[h.part];
    h.r = mix(Lk.hair[0], Lk.hairTip[0], u); h.g = mix(Lk.hair[1], Lk.hairTip[1], u); h.b = mix(Lk.hair[2], Lk.hairTip[2], u);
    h.spec = 0.4; h.shin = 30; h.rim = 1.8; h.wrap = 0.3;
    if (P.sheen > 0) {
      const s = clamp01(1 - abs(XL[h.part] - P.sheenX) / 2.4) * P.sheen;
      const irid = 0.5 + 0.5 * sin(XL[h.part] * 3 + u * 6);
      h.er = s * (0.4 + 0.25 * irid); h.eg = s * (0.32 + 0.12 * irid); h.eb = s * (0.12 + 0.35 * (1 - irid));
      h.spec = 0.4 + 1.4 * s; h.shin = 60;
    }
    if (P.wet > 0) { const k = 1 - 0.35 * P.wet; h.r *= k; h.g *= k; h.b *= k * 1.05; h.spec *= 1 - 0.6 * P.wet; }
  };
  return { objects, spheres: [sphereSet({ n, x: sX, y: sY, z: sZ, r: sR, material: hairMat, outline: true, shadowOnGround: false })] };
}

/** Glue beads as sphere impostors: [[x, y, z, r], ...]; amber, glossy, a hot specular spot. */
export function beads(list, { color = [1.0, 0.78, 0.32], glow = 0.12 } = {}) {
  const n = list.length;
  const X = new Float32Array(n), Y = new Float32Array(n), Z = new Float32Array(n), Rr = new Float32Array(n);
  for (let i = 0; i < n; i++) { X[i] = list[i][0]; Y[i] = list[i][1]; Z[i] = list[i][2]; Rr[i] = list[i][3]; }
  return sphereSet({ n, x: X, y: Y, z: Z, r: Rr, outline: true, shadowOnGround: false, material: (h) => {
    h.r = color[0]; h.g = color[1]; h.b = color[2]; h.spec = 1.6; h.shin = 70; h.wrap = 0.6; h.rim = 2.2;
    h.er = glow; h.eg = glow * 0.7; h.eb = glow * 0.25;
  } });
}
