// The film's other places (film-specific, not kit): the dock with its ship and its field of cars (b4, b5, b9), the factory hall with
// its floor that comes apart (b6-b8), the avenue in Washington (b10), and the petrol pump (b3). All invented sets; what each stands
// for is in research/ledger.md under "Drawn, not sourced". Units are metres, y up, the ground at y = 0.
import { sdfObject, sdBox, sdRoundBox, sdCapsule, sdSphere, sdCylinder, smin, setPart, clamp01, mixCol, noise3, fbm3, hash3, groundPlane, smoothstep, mix, fract, RED, CREAM, TEAL } from "./common.js";
import { seaMaterial } from "../../../../toolkits/pixel-space/kit/sdf-sea.js";
import { lodCarD, lodCarPaint, PAINT } from "./yugo.js";

const { abs, min, max, sin, cos, floor, sqrt, PI, hypot } = Math;

// ---------- the dock ----------
// The quay runs along x; the water is beyond z = DOCK.edge (toward -z); the ship lies along the quay with its ramp down at x = DOCK.ramp.
// The cars park in bays on the quay: columns along x, rows toward +z.
export const DOCK = { edge: -16, ramp: -6, bayX: 2.6, bayZ: 5.0, x0: -40, z0: -9 };
/** The quay and the sea in one ground plane. grey 0-1: the overcast quay of 1992. `far`: the far cars painted flat (0-1 how many bays are full). */
export function dockGround(t, { grey = 0, fill = 0 } = {}) {
  const sea = seaMaterial({ t, amp: 0.5, len: 14, chop: 0.3, dir: 0.6, storm: 0.1 + 0.2 * grey, palette: grey > 0.5 ? "overcast" : { deep: [0.08, 0.3, 0.36], mid: [0.16, 0.46, 0.5], light: [0.42, 0.7, 0.7], foam: [0.98, 0.97, 0.92], sky: [0.8, 0.88, 0.86], glint: [1, 0.96, 0.84] }, light: [0.5, 0.78, 0.55] });
  return groundPlane({
    y: 0, maxDist: 1500,
    material: (h) => {
      const x = h.x, z = h.z;
      if (z < DOCK.edge) { sea(h); return; }
      const n = noise3(x * 0.3, 0, z * 0.3, 6), f = noise3(x * 7, 0, z * 7, 7);
      let c = mixCol(mixCol([0.74, 0.66, 0.6], [0.82, 0.75, 0.68], n), [0.66, 0.65, 0.64], grey * 0.8);
      if (f > 0.82) c = mixCol(c, [0.92, 0.86, 0.8], 0.4); else if (f < 0.1) c = mixCol(c, [0.5, 0.42, 0.4], 0.4);
      if (z < DOCK.edge + 0.7) c = fract(x / 1.6) < 0.5 ? [0.98, 0.82, 0.3] : [0.2, 0.16, 0.16];               // the quay's striped edge
      else if (z > DOCK.z0 - 0.4) {
        // the bays: painted lines, and far off the cars themselves as flat marks (the near ones are real, see carField)
        const bx = fract((x - DOCK.x0) / DOCK.bayX), bz = fract((z - DOCK.z0) / DOCK.bayZ);
        if (bx < 0.04 || bx > 0.96 || bz < 0.02) c = mixCol(c, [0.98, 0.95, 0.86], 0.85);
        if (fill > 0 && h.t > 120) {
          const ix = floor((x - DOCK.x0) / DOCK.bayX), iz = floor((z - DOCK.z0) / DOCK.bayZ);
          if (hash3(ix, iz, 3, 9) < fill && abs(bx - 0.5) < 0.3 && abs(bz - 0.5) < 0.36) c = carPaint(ix, iz);
        }
      }
      h.r = c[0]; h.g = c[1]; h.b = c[2]; h.spec = 0.05; h.rim = 0.3;
    },
  });
}
/** Each parked car's paint: mostly the film's red, the odd cream or teal one. */
export function carPaint(ix, iz) {
  const r = hash3(ix, iz, 1, 4);
  return r < 0.78 ? mixCol(PAINT, [0.6, 0.06, 0.1], hash3(ix, iz, 2, 4) * 0.5) : r < 0.9 ? [0.94, 0.9, 0.8] : [0.24, 0.5, 0.54];
}
/**
 * The field of parked cars by domain repetition: bay (ix, iz) holds a car when filled(ix, iz) is true. Cars face +z. The field is a
 * safe distance bound (an empty bay answers with the distance to its walls).
 */
export function carField({ filled, near = [0, 0], radius = 110, id = "field" } = {}) {
  const SX = DOCK.bayX, SZ = DOCK.bayZ;
  const map = (x, y, z) => {
    if (y > 1.6) { setPart(0); return y - 1.45; }
    const ix = floor((x - DOCK.x0) / SX), iz = floor((z - DOCK.z0) / SZ);
    const lx = x - DOCK.x0 - (ix + 0.5) * SX, lz = z - DOCK.z0 - (iz + 0.5) * SZ;
    const wall = min(SX / 2 - abs(lx), SZ / 2 - abs(lz)) + 0.25;
    if (iz < 0 || !filled(ix, iz)) { setPart(0); return max(wall, 0.25); }
    const d = lodCarD(lx, y, lz);
    return min(d, wall);
  };
  const material = (h) => {
    const ix = floor((h.x - DOCK.x0) / SX), iz = floor((h.z - DOCK.z0) / SZ);
    lodCarPaint(h, h.x - DOCK.x0 - (ix + 0.5) * SX, h.y, h.z - DOCK.z0 - (iz + 0.5) * SZ, carPaint(ix, iz));
  };
  return sdfObject({ id, map, bound: [near[0], 0.7, near[1], radius], material, minPx: 0.45 });
}
/** A car-carrying ship alongside the quay: a long red hull, a cream upper works with a band of windows, a funnel, a ramp down to the quay. */
export function ship({ x = -10, ramp = 1, id = "ship" } = {}) {
  const zc = DOCK.edge - 9.5, L = 62, Bm = 8.5;
  const map = (px, y, z) => {
    const lx = px - x, lz = z - zc;
    const taper = max(0, abs(lx) - L * 0.62) * 0.55;
    let d = sdRoundBox(lx, y - 5, lz, L, 7, Bm - taper, 1.2), pid = 1;
    const dh = sdBox(lx + 6, y - 14.5, lz, L * 0.78, 2.6, Bm - 1.4); if (dh < d) { d = dh; pid = 2; }
    const db = sdBox(lx + L * 0.62, y - 19.5, lz, 6, 2.6, Bm - 2.2); if (db < d) { d = db; pid = 3; }
    const df = sdCylinder(lx + L * 0.5, y - 24, lz, 2.2, 3.2); if (df < d) { d = df; pid = 4; }
    // the ramp: a slab from the hull's side door down to the quay
    if (ramp > 0) {
      const rx = px - DOCK.ramp, ry = y, rz = z - (DOCK.edge + 1.5);
      const a = 0.36, c = cos(a), s = sin(a);
      const dr = sdBox(rx, (ry - 1.9) * c - rz * s * -1 - 0.0, rz * c + (ry - 1.9) * s * -1, 3.2, 0.14, 6.2);
      if (dr < d) { d = dr; pid = 5; }
    }
    setPart(pid); return d;
  };
  const material = (h) => {
    const lx = h.x - x, y = h.y;
    let c = [0.74, 0.14, 0.14]; h.spec = 0.3;
    if (h.part === 1) {
      if (y < 1.2) c = [0.26, 0.1, 0.12]; else if (y > 10.6) c = CREAM;
      if (abs(h.x - DOCK.ramp) < 3.4 && y < 7 && h.nz > 0.5) c = [0.14, 0.07, 0.08];                    // the open door
      else if (fract(lx / 5.2) < 0.03 && y > 1.2) c = mixCol(c, [0.3, 0.06, 0.08], 0.5);
    } else if (h.part === 2) { c = [0.97, 0.93, 0.84]; if (abs(y - 14.6) < 0.7 && fract(lx / 2.4) < 0.6 && abs(h.ny) < 0.5) { c = [0.16, 0.36, 0.4]; h.spec = 1.2; } }
    else if (h.part === 3) { c = [0.97, 0.93, 0.84]; if (abs(y - 20) < 0.9 && abs(h.ny) < 0.5) { c = [0.16, 0.36, 0.4]; h.spec = 1.2; } }
    else if (h.part === 4) c = y > 25.6 ? [0.14, 0.08, 0.09] : abs(y - 24) < 0.8 ? CREAM : RED;
    else if (h.part === 5) { c = [0.56, 0.5, 0.48]; if (fract(h.z / 0.7) < 0.2) c = [0.4, 0.34, 0.33]; if (abs(abs(h.x - DOCK.ramp) - 3.0) < 0.2) c = [0.98, 0.82, 0.3]; }
    h.r = c[0]; h.g = c[1]; h.b = c[2];
  };
  return sdfObject({ id, map, bound: [x, 9, zc + 4, L * 1.12], material, minPx: 0.45 });
}
/** A gantry crane on the quay (far set dressing). */
export function crane({ pos = [0, 0, 0], h = 26, id = "crane" } = {}) {
  const map = (x, y, z) => {
    const ax = abs(x) - 5;
    let d = min(sdBox(ax, y - h / 2, abs(z) - 4, 0.5, h / 2, 0.5), sdBox(x, y - h, z, 6, 0.8, 5));
    d = min(d, sdBox(x, y - h - 2.2, z - 9, 1.0, 0.9, 20));
    d = min(d, sdCapsule(x, y, z, 0, h + 9, 0, 0, h + 3, -11, 0.25));
    d = min(d, sdCapsule(x, y, z, 0, h + 9, 0, 0, h + 3, 28, 0.25));
    d = min(d, sdBox(x, y - h - 5, z, 0.5, 4.5, 0.5));
    return d;
  };
  return sdfObject({ id, map, bound: [0, h * 0.62, 9, h * 1.25], origin: pos, minPx: 0.45,
    material: (hh) => { const c = hh.ly > h - 1 ? RED : fract(hh.ly / 6) < 0.5 ? [0.92, 0.86, 0.74] : [0.84, 0.3, 0.26]; hh.r = c[0]; hh.g = c[1]; hh.b = c[2]; hh.spec = 0.3; } });
}
/** A striped boom barrier across the quay road at z = z0: arm 0 (up) to 1 (down). */
export function barrier({ pos = [0, 0, 0], arm = 1, len = 9, id = "barrier" } = {}) {
  const a = (1 - arm) * 1.35, c = cos(a), s = sin(a);
  const map = (x, y, z) => {
    let d = sdRoundBox(x, y - 0.6, z, 0.3, 0.6, 0.3, 0.05), pid = 1;
    const px = x, py = y - 1.15;
    const ax = px * c + py * s, ay = -px * s + py * c;
    const da = sdRoundBox(ax - len / 2 + 0.4, ay, z - 0.36, len / 2, 0.11, 0.07, 0.04); if (da < d) { d = da; pid = 2; }
    const dc = sdBox(ax + 0.7, ay, z - 0.36, 0.45, 0.28, 0.16); if (dc < d) { d = dc; pid = 3; }
    const ds = sdCapsule(x, y, z, len - 0.4, 0, 0.36, len - 0.4, 1.0, 0.36, 0.07); if (ds < d) { d = ds; pid = 1; }
    setPart(pid); return d;
  };
  const material = (h) => {
    let cc = [0.34, 0.3, 0.3];
    if (h.part === 2) { const ax = h.lx * c + (h.ly - 1.15) * s; cc = fract(ax / 1.3) < 0.5 ? [0.9, 0.12, 0.12] : [0.98, 0.96, 0.9]; h.spec = 0.4; }
    else if (h.part === 3) cc = [0.2, 0.16, 0.16];
    h.r = cc[0]; h.g = cc[1]; h.b = cc[2];
  };
  return sdfObject({ id, map, bound: [len / 2, 2.5, 0.3, len * 0.75], origin: pos, material, minPx: 0.4 });
}

// ---------- the petrol station (b3) ----------
// The car stands at the origin facing +z; the pump island is on its left (+x).
export const PUMP = { x: 1.95, z: -0.9 };
/** The canopy on two posts, the island, a kiosk behind. */
export function station() {
  const canopy = sdfObject({ id: "canopy", bound: [1.9, 3, -0.5, 9.5], minPx: 0.4,
    map: (x, y, z) => {
      let d = sdRoundBox(x - 1.9, y - 5.0, z + 0.5, 6.4, 0.34, 4.4, 0.06), pid = 1;
      const dp = min(sdBox(x - 1.95, y - 2.4, z - 2.4, 0.18, 2.4, 0.18), sdBox(x - 1.95, y - 2.4, z + 4.0, 0.18, 2.4, 0.18)); if (dp < d) { d = dp; pid = 2; }
      const di = sdRoundBox(x - 1.95, y - 0.08, z + 0.8, 0.7, 0.1, 3.9, 0.04); if (di < d) { d = di; pid = 3; }
      setPart(pid); return d;
    },
    material: (h) => {
      let c = [0.95, 0.91, 0.82];
      if (h.part === 1) { c = h.ny < -0.5 ? [0.99, 0.95, 0.84] : abs(h.ny) < 0.5 ? (abs(h.y - 5.0) < 0.09 ? CREAM : RED) : [0.8, 0.74, 0.68]; h.spec = 0.3; }
      else if (h.part === 3) c = h.ny > 0.5 ? [0.84, 0.8, 0.74] : [0.98, 0.84, 0.36];
      h.r = c[0]; h.g = c[1]; h.b = c[2];
    } });
  const kiosk = sdfObject({ id: "kiosk", origin: [-7.5, 0, -11], bound: [0, 2, 0, 6.5], minPx: 0.4,
    map: (x, y, z) => { let d = sdBox(x, y - 1.6, z, 4.2, 1.6, 2.2), pid = 1; const dr = sdRoundBox(x, y - 3.4, z + 0.2, 4.8, 0.22, 2.9, 0.05); if (dr < d) { d = dr; pid = 2; } setPart(pid); return d; },
    material: (h) => {
      let c = [0.97, 0.92, 0.82];
      if (h.part === 2) c = abs(h.ny) < 0.5 ? RED : [0.82, 0.76, 0.7];
      else if (h.nz > 0.5) { const u = fract((h.lx + 4.2) / 2.1); if (h.ly > 0.9 && h.ly < 2.7 && u > 0.1 && u < 0.9) { const r = fract((h.lx + h.ly) / 1.3); c = r < 0.16 ? [0.72, 0.9, 0.9] : [0.16, 0.36, 0.42]; h.spec = 1.2; } else if (h.ly < 0.5) c = RED; }
      h.r = c[0]; h.g = c[1]; h.b = c[2];
    } });
  return [canopy, kiosk];
}
/** A petrol pump with two drums of digits that roll at `rate`, and a hose to the point `to` (the car's filler). */
export function pump(t, { pos = [PUMP.x, 0.18, PUMP.z], to = null, rate = 1, id = "pump" } = {}) {
  const [ox, oy, oz] = pos;
  const A = [ox - 0.3, oy + 1.25, oz], B2 = to || [ox - 0.3, oy + 0.9, oz];
  const M = [(A[0] + B2[0]) / 2, min(A[1], B2[1]) - 0.5, (A[2] + B2[2]) / 2];
  const map = (x, y, z) => {
    const lx = x - ox, ly = y - oy, lz = z - oz;
    let d = sdRoundBox(lx, ly - 0.8, lz, 0.3, 0.8, 0.26, 0.05), pid = 1;
    const dh = sdRoundBox(lx, ly - 1.85, lz, 0.36, 0.2, 0.3, 0.06); if (dh < d) { d = dh; pid = 2; }
    if (to) {
      const dho = min(sdCapsule(x, y, z, A[0], A[1], A[2], M[0], M[1], M[2], 0.035), sdCapsule(x, y, z, M[0], M[1], M[2], B2[0], B2[1], B2[2], 0.035)); if (dho < d) { d = dho; pid = 3; }
      const dn = sdRoundBox(x - B2[0], y - B2[1] - 0.04, z - B2[2], 0.1, 0.09, 0.06, 0.02); if (dn < d) { d = dn; pid = 4; }
    }
    setPart(pid); return d;
  };
  const material = (h) => {
    const lx = h.x - ox, ly = h.y - oy, lz = h.z - oz;
    let c = [0.97, 0.93, 0.84]; h.spec = 0.5;
    if (h.part === 1) {
      if (ly < 0.5) c = RED;
      const u = abs(h.nx) > 0.5 ? lz : lx, face = abs(h.nx) > 0.5 || h.nz > 0.5;
      if (face && ly > 0.95 && ly < 1.45 && abs(u) < 0.21) {
        // two rows of drums: the money (fast) and the litres (slow); each drum is a rolling stack of light and dark digits
        const row = ly > 1.22 ? 1 : 0, col = floor((u + 0.21) / 0.105);
        const sp = rate * (row ? 9 : 4) / (1 + col * 1.6);
        const v = fract((ly - 0.95) / 0.115 + t * sp + col * 0.37);
        c = abs(fract((u + 0.21) / 0.105) - 0.5) > 0.42 || abs(ly - 1.2) < 0.025 ? [0.16, 0.1, 0.1] : v < 0.55 ? [0.99, 0.96, 0.86] : [0.24, 0.16, 0.15];
        h.spec = 0.1;
      }
    } else if (h.part === 2) c = RED;
    else if (h.part === 3) { c = [0.13, 0.11, 0.11]; h.spec = 0.2; }
    else if (h.part === 4) { c = [0.8, 0.78, 0.76]; h.spec = 1; }
    h.r = c[0]; h.g = c[1]; h.b = c[2];
  };
  return sdfObject({ id, map, bound: [(ox + B2[0]) / 2, 1.1, (oz + B2[2]) / 2, 2.6], material, minPx: 0.4 });
}

// ---------- the factory hall (b6-b8) ----------
// The finished car stands on a turntable at the origin; the line of body shells runs along x at z = HALL.lineZ; the back wall is at
// z = HALL.wallZ. In b8 the floor comes apart: three sectors (front, right, left of the turntable) slide outward by gaps[k] metres.
export const HALL = { wallZ: -14, lineZ: -7.5, R0: 2.9 };
export const SECT = [{ a: 0, half: 0.87 }, { a: 1.83, half: 0.96 }, { a: -1.83, half: 0.96 }];   // front (+z), right (+x), left (-x)
export const sectDir = (k) => [sin(SECT[k].a), cos(SECT[k].a)];
const wrapA = (a) => Math.atan2(sin(a), cos(a));
/** Which piece of floor is under (x, z)? -1: none (the seam), 0-2: a moving sector (q is the point in the sector's own frame), 3: the fixed part. */
export function slabAt(x, z, gaps, q) {
  const open = min(1, max(gaps[0], gaps[1], gaps[2]) * 2);
  const r = hypot(x, z), th = Math.atan2(x, z);
  const jag = open * 0.035 * (noise3(r * 0.9, 1, 4, 3) - 0.5);
  if (r < HALL.R0 || z < -4.6 || (abs(x) < 1.7 && z < 0)) { q[0] = x; q[1] = z; return 3; }
  void th;
  for (let k = 0; k < 3; k++) {
    const g = gaps[k], qx = x - g * sin(SECT[k].a), qz = z - g * cos(SECT[k].a);
    const rq = hypot(qx, qz);
    if (rq < HALL.R0 + open * 0.05) continue;
    if (abs(wrapA(Math.atan2(qx, qz) - SECT[k].a)) < SECT[k].half - open * 0.012 + jag) { q[0] = qx; q[1] = qz; return k; }
  }
  return -1;
}
/** Lamp positions over the hall (x, z); lampOn(i) in the scene says how bright each is. */
export const LAMPS = [[-9, -7.5], [-3, -7.5], [3, -7.5], [9, -7.5], [-6.5, 1.5], [6.5, 1.5], [0, -2], [0, 6]];
export function hallGround({ gaps = [0, 0, 0], lamps = () => 1, view = [0, -1], wallK = 1.2, move = 0 } = {}) {
  const q = [0, 0];
  const on = LAMPS.map((_, i) => lamps(i));
  return groundPlane({
    y: 0, maxDist: 400,
    material: (h) => {
      const x = h.x, z = h.z;
      const k = slabAt(x, z, gaps, q);
      if (k < 0) {
        // the seam: the slab's cut face where the eye can see it, then the dark under the floor
        // (a pit with a concrete bottom, so the gap reads as a cut in a floor, not a shape)
        let c = fract(x / 1.5) < 0.06 || fract(z / 1.5) < 0.06 ? [0.24, 0.17, 0.15] : [0.33, 0.24, 0.21];
        for (let s2 = 1; s2 <= 3; s2++) { const d = s2 * wallK / 3; if (slabAt(x + view[0] * d, z + view[1] * d, gaps, q) >= 0) { c = s2 === 1 ? [0.62, 0.55, 0.5] : s2 === 2 ? [0.5, 0.44, 0.4] : [0.2, 0.14, 0.13]; break; } }
        h.r = c[0]; h.g = c[1]; h.b = c[2]; h.unlit = 1; return;
      }
      const qx = q[0], qz = q[1];
      const n = noise3(qx * 0.35, k, qz * 0.35, 5), f = noise3(qx * 6, 2, qz * 6, 8);
      let c = mixCol([0.74, 0.66, 0.58], [0.84, 0.77, 0.68], n);
      if (f > 0.84) c = mixCol(c, [0.94, 0.88, 0.8], 0.35); else if (f < 0.1) c = mixCol(c, [0.5, 0.42, 0.38], 0.4);
      const tx = fract(qx / 3), tz = fract(qz / 3);
      if (tx < 0.02 || tz < 0.02) c = mixCol(c, [0.5, 0.42, 0.38], 0.5);                                      // the floor's joints
      const r = hypot(qx, qz);
      if (k === 3 && abs(r - HALL.R0 + 0.12) < 0.1) c = [0.98, 0.82, 0.3];                                     // the turntable's ring
      // hazard stripes along each moving plate's cut edges once the floor opens (they read as floor plates)
      const open = min(1, max(gaps[0], gaps[1], gaps[2]) * 2);
      if (k < 3 && open > 0.02) {
        const ang = abs(wrapA(Math.atan2(qx, qz) - SECT[k].a)), de = min(abs(r - HALL.R0), r * Math.sin(max(0, SECT[k].half - ang)));
        if (de < 0.3 * open) c = fract((qx + qz) / 0.7) < 0.5 ? [0.98, 0.78, 0.18] : [0.16, 0.12, 0.11];
      }
      if (abs(abs(qz - HALL.lineZ) - 2.1) < 0.09 && fract(qx / 1.2) < 0.6) c = [0.98, 0.82, 0.3];             // the lane beside the line
      if (abs(qz - 4.6) < 0.08 || (abs(abs(qx) - 11) < 0.08)) c = mixCol(c, [0.98, 0.95, 0.86], 0.8);
      if (abs(qz - HALL.lineZ) < 0.7) { c = fract((qx - move) / 0.5) < 0.5 ? [0.3, 0.27, 0.27] : [0.42, 0.38, 0.37]; if (abs(abs(qz - HALL.lineZ) - 0.62) < 0.08) c = [0.2, 0.17, 0.17]; }   // the line's rollers
      // pools of light under the lamps
      let pool = 0;
      for (let i = 0; i < LAMPS.length; i++) { const d = hypot(x - LAMPS[i][0], z - LAMPS[i][1]); pool += on[i] * max(0, 1 - d / 6.5) ** 2; }
      const m = 0.7 + 0.5 * min(1, pool);
      h.r = c[0] * m; h.g = c[1] * m; h.b = c[2] * (m * 0.96); h.spec = 0.25; h.shin = 20;
    },
  });
}
/** The hall's back wall: red brick under a cream band, tall windows, piers. glow 0-1: daylight in the glass. */
export function hallWall({ glow = 1 } = {}) {
  const map = (x, y, z) => {
    let d = sdBox(x, y - 8, z - HALL.wallZ + 1, 60, 8, 1), pid = 1;
    const k = Math.round(x / 9), dp = sdBox(x - k * 9, y - 8, z - HALL.wallZ - 0.2, 0.55, 8, 0.45); if (dp < d) { d = dp; pid = 2; }
    const db = sdBox(x, y - 12.6, z - HALL.wallZ - 1.2, 60, 0.4, 0.5); if (db < d) { d = db; pid = 3; }
    setPart(pid); return d;
  };
  const material = (h) => {
    const x = h.x, y = h.y;
    let c = [0.66, 0.24, 0.2];
    if (h.part === 1) {
      const row = floor(y / 0.42), bx = fract(x / 1.1 + (row % 2) * 0.5), by = fract(y / 0.42);
      c = mixCol([0.7, 0.26, 0.21], [0.56, 0.2, 0.18], hash3(floor(x / 1.1 + (row % 2) * 0.5), row, 1, 3));
      if (bx < 0.05 || by < 0.1) c = [0.86, 0.72, 0.62];
      if (y > 10.6) c = [0.93, 0.87, 0.76];
      const u = fract(x / 9 + 0.5), wy = y > 3.2 && y < 9.8, wx = u > 0.2 && u < 0.8;
      if (wy && wx) {
        const mu = fract((u - 0.2) / 0.2), mv = fract((y - 3.2) / 1.65);
        if (mu < 0.06 || mu > 0.94 || mv < 0.07) c = [0.3, 0.2, 0.19];
        else { const sh = fract((x + y * 0.7) / 5.5); c = mixCol([0.2, 0.26, 0.28], sh < 0.2 ? [0.9, 0.97, 0.92] : sh < 0.3 ? [0.56, 0.78, 0.78] : [0.3, 0.6, 0.64], glow); h.er = c[0] * 0.5 * glow; h.eg = c[1] * 0.5 * glow; h.eb = c[2] * 0.5 * glow; }
      }
    } else if (h.part === 2) c = [0.5, 0.18, 0.17];
    else c = [0.26, 0.2, 0.2];
    h.r = c[0]; h.g = c[1]; h.b = c[2]; h.spec = 0.05;
  };
  return sdfObject({ id: "hallWall", map, bound: [0, 8, HALL.wallZ, 62], material, minPx: 0.45, castShadow: false });
}
/** The hall's ceiling as a sky function: dark warm rafters. */
export function hallSky(k = 1) {
  return (dx, dy, dz) => {
    const e = dy;
    if (e < 0.02) return [0.3 * k + 0.08, 0.16 * k + 0.05, 0.14 * k + 0.05];
    const u = dx / (e + 0.05), beam = fract(u * 0.9) < 0.1 || fract(dz / (e + 0.05) * 0.35) < 0.06;
    const c = beam ? [0.2, 0.11, 0.1] : [0.34, 0.2, 0.17];
    return [c[0] * (0.4 + 0.6 * k), c[1] * (0.4 + 0.6 * k), c[2] * (0.4 + 0.6 * k)];
  };
}
/** A lamp hanging on a cord: a wide enamel shade and a bulb. on 0-1. */
export function hangLamp(i, on = 1, { y = 4.8 } = {}) {
  const [lx, lz] = LAMPS[i];
  const map = (x, yy, z) => {
    const px = x - lx, py = yy - y, pz = z - lz, r = hypot(px, pz);
    let d = sdCapsule(px, py, pz, 0, 0.3, 0, 0, 9, 0, 0.03), pid = 1;
    const ds = max(abs(r - 0.1 - (0.34 - py) * 1.5 * (py < 0.34 ? 1 : 0)) - 0.03, abs(py - 0.17) - 0.17) ; if (ds < d) { d = ds; pid = 2; }
    const db = sdSphere(px, py - 0.02, pz, 0.14); if (db < d) { d = db; pid = 3; }
    setPart(pid); return d * 0.8;
  };
  const material = (h) => {
    let c = [0.16, 0.12, 0.12];
    if (h.part === 2) { c = h.ny < -0.1 ? mixCol([0.5, 0.46, 0.42], [1, 0.95, 0.8], on) : [0.2, 0.42, 0.44]; if (h.ny < -0.1) { h.er = on * 0.9; h.eg = on * 0.78; h.eb = on * 0.5; } }
    else if (h.part === 3) { c = mixCol([0.5, 0.46, 0.44], [1, 0.97, 0.84], on); h.er = on * 1.6; h.eg = on * 1.4; h.eb = on * 0.9; }
    h.r = c[0]; h.g = c[1]; h.b = c[2];
  };
  return sdfObject({ id: `lamp${i}`, map, bound: [lx, y + 2, lz, 4.6], material, minPx: 0.4, castShadow: false });
}
/** The turntable under the finished car: a low cream disc with a red rim (it sits on the fixed part of the floor). */
export function turntable() {
  return sdfObject({ id: "turntable", bound: [0, 0.1, 0, 2.8], minPx: 0.4,
    map: (x, y, z) => sdCylinder(x, y - 0.09, z, 2.45, 0.09) - 0.02,
    material: (h) => { const r = hypot(h.x, h.z); const c = h.ny < 0.5 ? RED : r > 2.2 ? RED : fract(Math.atan2(h.x, h.z) / (PI / 6)) < 0.5 && r > 1.9 ? [0.9, 0.84, 0.72] : CREAM; h.r = c[0]; h.g = c[1]; h.b = c[2]; h.spec = 0.4; } });
}
/** Blue overalls: the looks of the hall's workers (invented; no one's likeness). */
export const WORKERS = [
  { skin: [0.95, 0.76, 0.6], hair: [0.3, 0.18, 0.1], shirt: [0.24, 0.42, 0.66], pants: [0.2, 0.36, 0.6], boots: [0.2, 0.14, 0.1], iris: [0.2, 0.34, 0.5], hairStyle: "crop", cheek: true, beard: true },
  { skin: [0.9, 0.68, 0.5], hair: [0.12, 0.08, 0.06], shirt: [0.24, 0.42, 0.66], pants: [0.2, 0.36, 0.6], boots: [0.2, 0.14, 0.1], iris: [0.3, 0.18, 0.08], hairStyle: "bun", cheek: true },
  { skin: [0.98, 0.8, 0.66], hair: [0.7, 0.5, 0.24], shirt: [0.24, 0.42, 0.66], pants: [0.2, 0.36, 0.6], boots: [0.2, 0.14, 0.1], iris: [0.2, 0.4, 0.5], hairStyle: "crop", cheek: false },
].map((l) => ({ hat: null, vest: null, band: null, beard: false, ...l }));

// ---------- gulls over the empty quay (b9) ----------
/** One gull: a small body and two wings that beat. */
export function gull(i, t, { pos = [0, 6, 0], yaw = 0, id = null } = {}) {
  const flap = sin(t * 7 + i * 2.1) * 0.55, cy = cos(yaw), sy = sin(yaw);
  const wy = sin(flap) * 0.55, wx = cos(flap) * 0.55;
  return sdfObject({ id: id || `gull${i}`, origin: pos, bound: [0, 0, 0, 0.9], minPx: 0.3, castShadow: false,
    map: (x, y, z) => {
      const lx = x * cy - z * sy, lz = x * sy + z * cy;
      let d = sdCapsule(lx, y, lz, 0, 0, -0.16, 0, 0.02, 0.18, 0.07);
      d = min(d, sdCapsule(abs(lx), y, lz, 0.05, 0.02, 0, wx, wy, -0.06, 0.035));
      return d;
    },
    material: (h) => { const c = abs(h.lx) > 0.42 ? [0.24, 0.22, 0.22] : [0.97, 0.96, 0.93]; h.r = c[0]; h.g = c[1]; h.b = c[2]; } });
}

// ---------- the avenue in Washington (b10) ----------
// The road runs along x (the car drives toward -x); the far pavement, an iron fence at z = AVE.fence, a lawn, a white house with columns.
export const AVE = { road: 3.4, fence: -6.6, house: [8, 0, -31] };
export function avenueGround() {
  return groundPlane({
    y: 0, maxDist: 600,
    material: (h) => {
      const x = h.x, z = h.z;
      const n = noise3(x * 0.4, 0, z * 0.4, 4), f = noise3(x * 7, 1, z * 7, 6);
      let c;
      if (abs(z) < AVE.road) {
        c = mixCol([0.44, 0.36, 0.36], [0.52, 0.44, 0.42], n);
        if (f > 0.84) c = mixCol(c, [0.7, 0.62, 0.58], 0.4);
        if (abs(z) < 0.09 && fract(x / 3.2) < 0.55) c = [0.98, 0.84, 0.36];
        if (abs(abs(z) - AVE.road + 0.5) < 0.07) c = [0.96, 0.93, 0.86];
      } else if (abs(z) < AVE.road + 0.3) c = [0.9, 0.86, 0.8];
      else if (z > 0 || z > AVE.fence + 0.5) {
        c = mixCol([0.9, 0.84, 0.74], [0.96, 0.9, 0.8], n);
        if (fract(x / 1.3) < 0.04 || fract(z / 1.3) < 0.04) c = mixCol(c, [0.7, 0.62, 0.56], 0.5);
      } else {
        // the lawn: mown stripes, a pale drive to the door, a round bed of red flowers
        c = mixCol([0.42, 0.6, 0.3], [0.5, 0.68, 0.34], fract(x / 5) < 0.5 ? 0 : 1);
        if (f > 0.8) c = mixCol(c, [0.66, 0.78, 0.4], 0.5);
        const dx = x - AVE.house[0], r = hypot(dx, z + 17);
        if (abs(r - 6) < 1.0 || (abs(dx) < 1.0 && z > -11)) c = [0.95, 0.9, 0.8];
        if (r < 2.6) c = fract(sin(floor(x * 2.5) * 12.9 + floor(z * 2.5) * 78.2) * 43758.5) < 0.5 ? RED : [0.3, 0.52, 0.26];
      }
      h.r = c[0]; h.g = c[1]; h.b = c[2]; h.spec = 0.05; h.rim = 0.3;
    },
  });
}
/** The white house with columns, drawn from the pavement: a block, two low wings, a portico with a pediment. */
export function whiteHouse() {
  const map = (x, y, z) => {
    let d = sdBox(x, y - 4, z, 11, 4, 4), pid = 1;
    const dw = sdBox(abs(x) - 15.5, y - 2.6, z + 0.5, 4.6, 2.6, 3); if (dw < d) { d = dw; pid = 1; }
    const dr = sdBox(x, y - 8.2, z, 11.3, 0.25, 4.3); if (dr < d) { d = dr; pid = 2; }
    const ds = sdBox(x, y - 7.3, z - 5.6, 4.4, 0.3, 2.0); if (ds < d) { d = ds; pid = 2; }
    const dt = max(abs(z - 5.6) - 1.9, (0.4 * abs(x) + (y - 7.6) - 1.7) * 0.92, 7.6 - y); if (dt < d) { d = dt; pid = 3; }
    const cx = x - clamp(Math.round((x + 0.75) / 1.5) * 1.5 - 0.75, -3.75, 3.75), dc = max(hypot(cx, z - 7.1) - 0.3, abs(y - 3.5) - 3.5); if (dc < d) { d = dc; pid = 4; }
    const dst = sdBox(x, y - 0.15, z - 6.2, 4.6, 0.15, 1.8); if (dst < d) { d = dst; pid = 2; }
    const dp = sdCapsule(x, y, z, 0, 8, 0, 0, 12.5, 0, 0.07); if (dp < d) { d = dp; pid = 5; }
    setPart(pid); return d;
  };
  const material = (h) => {
    let c = [0.98, 0.96, 0.9]; h.spec = 0.1;
    if (h.part === 1 && h.nz > 0.5) {
      const u = fract((h.lx + 11) / 2.2), row = h.ly > 1.3 && h.ly < 3.1 ? 1 : h.ly > 4.7 && h.ly < 6.7 ? 2 : 0;
      if (row && u > 0.3 && u < 0.7) { c = fract((h.lx + h.ly) / 1.7) < 0.2 ? [0.74, 0.9, 0.9] : [0.2, 0.4, 0.46]; h.spec = 1; }
      else if (row && u > 0.24 && u < 0.76) c = [0.86, 0.82, 0.76];
      if (abs(h.lx) < 0.8 && h.ly < 2.9) c = [0.3, 0.2, 0.16];
    } else if (h.part === 2) c = [0.9, 0.87, 0.8];
    else if (h.part === 3 && h.nz > 0.5) c = [0.95, 0.92, 0.85];
    else if (h.part === 5) c = [0.5, 0.46, 0.44];
    h.r = c[0]; h.g = c[1]; h.b = c[2];
  };
  return sdfObject({ id: "house", origin: AVE.house, map, bound: [0, 5, 2, 23], material, minPx: 0.45 });
}
const clamp = (v, a, b) => max(a, min(b, v));
/** The iron fence along the pavement: bars, two rails, stone posts. */
export function ironFence() {
  const map = (x, y, z) => {
    const lz = z - AVE.fence, px = x - Math.round(x / 0.5) * 0.5;
    let d = max(hypot(px, lz) - 0.04, y - 1.85), pid = 1;
    d = min(d, max(abs(y - 1.55) - 0.05, abs(lz) - 0.05), max(abs(y - 0.3) - 0.05, abs(lz) - 0.05));
    const qx = x - Math.round(x / 7) * 7, ds = sdBox(qx, y - 1.05, lz, 0.32, 1.05, 0.32); if (ds < d) { d = ds; pid = 2; }
    const dcap = sdBox(qx, y - 2.16, lz, 0.4, 0.07, 0.4); if (dcap < d) { d = dcap; pid = 2; }   // a flat stone cap (a ball read as something held by the people behind)
    setPart(pid); return d * 0.9;
  };
  return sdfObject({ id: "fence", map, bound: [0, 1, AVE.fence, 70], minPx: 0.35,
    material: (h) => { const c = h.part === 2 ? [0.93, 0.89, 0.82] : [0.16, 0.13, 0.13]; h.r = c[0]; h.g = c[1]; h.b = c[2]; h.spec = h.part === 2 ? 0.05 : 0.5; } });
}
void sdSphere; void smin; void clamp01; void fbm3; void smoothstep; void mix; void TEAL; void sqrt; void PI; void hypot;
