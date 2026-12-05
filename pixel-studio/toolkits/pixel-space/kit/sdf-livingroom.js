// A lived-in living room for the SDF renderer (kit/sdf.js), 2026-11-13 (Why Arcade "dog-head-tilt"), plus the props a pet
// film needs: the room shell (back wall with a doorway into a second room, a side wall with a sunny window, skirting, a
// framed picture), a wooden floor with a round patterned rug (one ground material), a sofa with cushions, dog toys (a
// knotted rope, a tennis ball, a squeaky bone, a ring) and a toy pile, a camcorder on a tripod with a rec light, a hanging
// wall calendar whose top page flips, a round floor mat, a potted plant, and a thought cloud.
// All in metres: floor at y = 0, the back wall at z = room.back, the camera usually inside the room looking toward -z.
// Colours come from a palette object (ROOM_PALETTES or your own) so a film can recolour the room.
// Pure functions of their arguments: no clocks, no randomness (integer hashes only). Not registered in kit/index.js
// (a new file kept apart from the shared index during parallel film work).
import { sdfObject, groundPlane, sdSphere, sdBox, sdRoundBox, sdRoundCone, sdCapsule, sdCylinder, sdTorus, smin, smax, setPart, clamp01, mix, smoothstep, noise3, hash3, render3d } from "./sdf.js";

const { abs, max, min, sin, cos, sqrt, floor, atan2, PI } = Math;

export const ROOM_PALETTES = {
  // terracotta plaster, honey oak floor, a rug in brick and cream, a teal sofa; the second room a sunny pale yellow
  terracotta: {
    wall: [0.86, 0.47, 0.33], wallDark: [0.7, 0.36, 0.25], trim: [0.98, 0.9, 0.78], floor: [0.7, 0.46, 0.28], floorDark: [0.52, 0.32, 0.19],
    rug: [0.74, 0.3, 0.2], rugPattern: [0.98, 0.88, 0.7], rugAccent: [0.96, 0.78, 0.22], back: [0.99, 0.88, 0.58], backDark: [0.9, 0.72, 0.42],
    sofa: [0.16, 0.52, 0.54], sofaDark: [0.1, 0.36, 0.38], picture: [0.96, 0.78, 0.3], frame: [0.36, 0.22, 0.14], window: [1.0, 0.97, 0.86],
  },
};

const lerpC = (a, b, u) => [mix(a[0], b[0], u), mix(a[1], b[1], u), mix(a[2], b[2], u)];
const setC = (h, c, k = 1) => { h.r = c[0] * k; h.g = c[1] * k; h.b = c[2] * k; };

/** The room's dimensions (metres). */
export function roomSpec(o = {}) {
  return { left: -2.6, right: 2.6, back: -2.0, height: 2.6, door: [0.7, 1.6, 2.05], back2: -4.6, windowZ: [-1.4, -0.1], windowY: [0.9, 2.1], rug: [0, 0.4, 1.15], ...o };
}

/** The floor of the room and the second room: honey planks, the round rug (pattern rings, a yellow accent band, a fringe).
 *  `marks(h, x, z)` may paint more onto the floor (paw-print charts and the like) and return true. */
export function roomFloor({ room = roomSpec(), pal = ROOM_PALETTES.terracotta, marks = null, rug = true } = {}) {
  const [rx, rz, rr] = room.rug;
  return groundPlane({
    y: 0, maxDist: 60,
    material: (h) => {
      const x = h.x, z = h.z;
      if (marks && marks(h, x, z)) return;
      const dr = Math.hypot(x - rx, (z - rz) * 1.25);
      if (rug && dr < rr + 0.06) {
        if (dr > rr) { // fringe
          const f = sin(atan2(z - rz, x - rx) * 90) > 0.2;
          setC(h, f ? pal.rugPattern : pal.floor, f ? 0.95 : 1); return;
        }
        const u = dr / rr;
        let c = pal.rug;
        if (abs(u - 0.82) < 0.035 || abs(u - 0.38) < 0.03) c = pal.rugPattern;
        else if (abs(u - 0.62) < 0.05) {
          const a = atan2(z - rz, x - rx);
          c = sin(a * 16) > 0.3 ? pal.rugAccent : pal.rug;
        } else if (u < 0.2) c = pal.rugPattern;
        const n = noise3(x * 40, 0, z * 40, 3);
        setC(h, c, 0.94 + n * 0.1);
        return;
      }
      // planks along x, 0.18 m wide, staggered ends
      const pw = 0.18, row = floor(z / pw), off = hash3(row, 3, 7) * 2.4;
      const along = (x + off) / 1.2, seam = abs(z / pw - row - 0.5) > 0.46 || abs(along - floor(along) - 0.5) > 0.49;
      const tone = 0.88 + hash3(row, floor(along), 11) * 0.2;
      const grain = noise3(x * 6, 0, z * 60, 5) * 0.12;
      let c = lerpC(pal.floor, pal.floorDark, seam ? 0.85 : 0);
      if (z < room.back) c = lerpC(c, pal.backDark, 0.25);
      setC(h, c, tone + grain);
      h.spec = 0.18; h.shin = 20;
    },
  });
}

/** The room shell: back wall with a doorway into a second room, the second room's walls, the side walls (the left one with
 *  a window full of daylight), skirting boards and a framed picture. One SDF object. */
export function roomShell({ room = roomSpec(), pal = ROOM_PALETTES.terracotta, rightWall = true, picture = true, id = "room" } = {}) {
  const R = room, [dx0, dx1, dh] = R.door, T = 0.12;
  const cx = (R.left + R.right) / 2;
  const map = (x, y, z) => {
    let pid = 0;
    // back wall slab with the doorway cut out
    let d = sdBox(x - cx, y - R.height / 2, z - (R.back - T / 2), (R.right - R.left) / 2 + T, R.height / 2, T / 2);
    const door = sdBox(x - (dx0 + dx1) / 2, y - dh / 2, z - (R.back - T / 2), (dx1 - dx0) / 2, dh / 2, T);
    d = max(d, -door);
    // left wall with the window cut out
    let lw = sdBox(x - (R.left - T / 2), y - R.height / 2, z - (R.back + 4), T / 2, R.height / 2, 6);
    const win = sdBox(x - (R.left - T / 2), y - (R.windowY[0] + R.windowY[1]) / 2, z - (R.windowZ[0] + R.windowZ[1]) / 2, T, (R.windowY[1] - R.windowY[0]) / 2, (R.windowZ[1] - R.windowZ[0]) / 2);
    lw = max(lw, -win);
    if (lw < d) { d = lw; }
    if (rightWall) { const rw = sdBox(x - (R.right + T / 2), y - R.height / 2, z - (R.back + 4), T / 2, R.height / 2, 6); if (rw < d) d = rw; }
    // the second room behind the doorway: back wall and two short side walls
    const b2 = sdBox(x - (dx0 + dx1) / 2, y - R.height / 2, z - (R.back2 - T / 2), 2.2, R.height / 2, T / 2);
    const s1 = sdBox(x - (dx0 - 1.6), y - R.height / 2, z - (R.back + R.back2) / 2, T / 2, R.height / 2, (R.back - R.back2) / 2);
    const s2 = sdBox(x - (dx1 + 1.6), y - R.height / 2, z - (R.back + R.back2) / 2, T / 2, R.height / 2, (R.back - R.back2) / 2);
    const room2 = min(b2, min(s1, s2));
    if (room2 < d) { d = room2; pid = 2; }
    // door frame trim (a thin raised moulding around the opening, on the room side)
    const frameO = sdBox(x - (dx0 + dx1) / 2, y - (dh + 0.06) / 2, z - (R.back + 0.01), (dx1 - dx0) / 2 + 0.07, (dh + 0.06) / 2, 0.02);
    const fr = max(frameO, -sdBox(x - (dx0 + dx1) / 2, y - dh / 2, z - R.back, (dx1 - dx0) / 2, dh / 2, 0.1));
    if (fr < d) { d = fr; pid = 3; }
    // window frame and sill
    const wfO = sdBox(x - (R.left + 0.01), y - (R.windowY[0] + R.windowY[1]) / 2, z - (R.windowZ[0] + R.windowZ[1]) / 2, 0.03, (R.windowY[1] - R.windowY[0]) / 2 + 0.06, (R.windowZ[1] - R.windowZ[0]) / 2 + 0.06);
    const wf = max(wfO, -sdBox(x - R.left, y - (R.windowY[0] + R.windowY[1]) / 2, z - (R.windowZ[0] + R.windowZ[1]) / 2, 0.1, (R.windowY[1] - R.windowY[0]) / 2, (R.windowZ[1] - R.windowZ[0]) / 2));
    const mull = min(sdBox(x - (R.left - 0.03), y - (R.windowY[0] + R.windowY[1]) / 2, z - (R.windowZ[0] + R.windowZ[1]) / 2, 0.02, (R.windowY[1] - R.windowY[0]) / 2, 0.02),
      sdBox(x - (R.left - 0.03), y - (R.windowY[0] + R.windowY[1]) / 2, z - (R.windowZ[0] + R.windowZ[1]) / 2, 0.02, 0.02, (R.windowZ[1] - R.windowZ[0]) / 2));
    const wff = min(wf, mull);
    if (wff < d) { d = wff; pid = 3; }
    // window glass (glowing daylight) set back in the wall
    const glass = sdBox(x - (R.left - T * 0.8), y - (R.windowY[0] + R.windowY[1]) / 2, z - (R.windowZ[0] + R.windowZ[1]) / 2, 0.01, (R.windowY[1] - R.windowY[0]) / 2, (R.windowZ[1] - R.windowZ[0]) / 2);
    if (glass < d) { d = glass; pid = 4; }
    // framed picture on the back wall, left of the door
    if (picture) {
      const pc = [dx0 - 1.25, 1.55, R.back + 0.02];
      const pf = sdRoundBox(x - pc[0], y - pc[1], z - pc[2], 0.42, 0.32, 0.025, 0.01);
      if (pf < d) { d = pf; pid = 5; }
    }
    setPart(pid);
    return d;
  };
  const material = (h) => {
    const p = h.part;
    if (p === 3) { setC(h, pal.trim); h.spec = 0.2; return; }
    if (p === 4) { setC(h, pal.window); h.unlit = 1; h.er = 0.35; h.eg = 0.33; h.eb = 0.28; h.outlineMul = 0; return; }
    if (p === 5) {
      const pc = [dx0 - 1.25, 1.55];
      const u = (h.x - pc[0]) / 0.42, v = (h.y - pc[1]) / 0.32;
      if (abs(u) > 0.86 || abs(v) > 0.8 || h.z < R.back + 0.025) { setC(h, pal.frame); h.spec = 0.3; return; }
      // a simple sunny picture: sky, a hill and a sun disc in the frame
      const hill = v < -0.1 + 0.25 * cos(u * 2.2);
      const sun = (u - 0.4) ** 2 + (v - 0.35) ** 2 < 0.05;
      setC(h, sun ? pal.picture : hill ? pal.sofa : pal.trim, hill ? 0.9 : 1);
      return;
    }
    // plaster: wall colour with soft mottling; a skirting band at the bottom; the second room is pale yellow
    const second = p === 2 || h.z < R.back - T * 1.1;
    let c = second ? pal.back : pal.wall;
    if (h.y < 0.12) c = pal.trim;
    else if (!second && h.y < 0.92 && h.y > 0.86) c = pal.trim;      // chair rail
    else if (!second && h.y < 0.86) c = pal.wallDark;
    const n = noise3(h.x * 3, h.y * 3, h.z * 3, 9) * 0.08 + noise3(h.x * 30, h.y * 30, h.z * 30, 4) * 0.04;
    setC(h, c, 0.94 + n);
    h.wrap = 0.1;
  };
  return sdfObject({ map, bound: [cx, R.height / 2, (R.back + R.back2) / 2 + 1.5, 9], material, id, castShadow: true, ao: true });
}

/** A three-seat sofa with seat and back cushions, rolled arms and little legs. pos = centre of the front edge on the floor. */
export function sofa({ pos = [0, 0, 0], yaw = 0, w = 2.0, pal = ROOM_PALETTES.terracotta, id = "sofa" } = {}) {
  const c = cos(yaw), s = sin(yaw);
  const map = (X, Y, Z) => {
    const lx = X - pos[0], lz = Z - pos[2];
    const x = lx * c - lz * s, z = lx * s + lz * c, y = Y - pos[1];
    let pid = 0;
    let d = sdRoundBox(x, y - 0.26, z + 0.42, w / 2, 0.14, 0.42, 0.05);                     // base
    const back = sdRoundBox(x, y - 0.6, z + 0.8, w / 2, 0.36, 0.12, 0.08);
    d = smin(d, back, 0.04);
    for (const sx of [-1, 1]) d = smin(d, sdRoundBox(x - sx * (w / 2 - 0.07), y - 0.42, z + 0.42, 0.1, 0.24, 0.44, 0.08), 0.03);  // arms
    for (let i = 0; i < 3; i++) {
      const cx = -w / 2 + 0.2 + (i + 0.5) * ((w - 0.4) / 3);
      const cu = sdRoundBox(x - cx, y - 0.45, z + 0.38, (w - 0.4) / 6 - 0.015, 0.06, 0.36, 0.05);
      if (cu < d) { d = cu; pid = 1; }
      const bk = sdRoundBox(x - cx, y - 0.72, z + 0.66, (w - 0.4) / 6 - 0.02, 0.2, 0.07, 0.06);
      if (bk < d) { d = bk; pid = 1; }
    }
    for (const sx of [-1, 1]) for (const sz of [0, -0.8]) { const lg = sdCylinder(x - sx * (w / 2 - 0.1), y - 0.06, z - sz - (-0.06), 0.035, 0.06); if (lg < d) { d = lg; pid = 2; } }
    setPart(pid);
    return d;
  };
  const material = (h) => {
    if (h.part === 2) { setC(h, pal.frame); return; }
    const n = noise3(h.x * 50, h.y * 50, h.z * 50, 6);
    setC(h, h.part === 1 ? pal.sofa : lerpC(pal.sofa, pal.sofaDark, 0.35), 0.95 + n * 0.08);
    h.wrap = 0.25; h.spec = 0.05;
  };
  return sdfObject({ map, bound: [pos[0], 0.55, pos[2] - 0.45, w / 2 + 0.6], material, id });
}

/** A knotted rope toy: a twisted two-colour rope from a to b sagging by `sag`, a knot at each end and frayed tassels. */
export function ropeToy({ a = [0, 0.05, 0], b = [0.4, 0.05, 0], sag = 0.0, r = 0.03, colors = [[0.18, 0.4, 0.78], [0.98, 0.94, 0.86]], knot = 1.7, id = "rope" } = {}) {
  const N = 6, pts = [];
  for (let i = 0; i <= N; i++) { const u = i / N; pts.push([mix(a[0], b[0], u), mix(a[1], b[1], u) - sag * 4 * u * (1 - u), mix(a[2], b[2], u)]); }
  const ax = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(ax[0], ax[1], ax[2]) || 1;
  const dir = [ax[0] / L, ax[1] / L, ax[2] / L];
  const tas = [];
  for (const [end, sg] of [[a, -1], [b, 1]]) for (let k = 0; k < 5; k++) {
    const ang = k * 1.256, sp = [cos(ang) * 0.5, sin(ang) * 0.5];
    const t0 = [end[0] + dir[0] * sg * r * 1.2, end[1] + dir[1] * sg * r * 1.2, end[2] + dir[2] * sg * r * 1.2];
    tas.push([t0, [t0[0] + dir[0] * sg * r * 2.4 + sp[0] * r, t0[1] + dir[1] * sg * r * 2.4 - r * 0.6, t0[2] + dir[2] * sg * r * 2.4 + sp[1] * r]]);
  }
  const cxp = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
  const map = (x, y, z) => {
    let d = 1e9;
    for (let i = 0; i < N; i++) d = smin(d, sdCapsule(x, y, z, ...pts[i], ...pts[i + 1], r), 0.01);
    d = smin(d, sdSphere(x - a[0], y - a[1], z - a[2], r * knot), 0.01);
    d = smin(d, sdSphere(x - b[0], y - b[1], z - b[2], r * knot), 0.01);
    for (const [p, q] of tas) d = min(d, sdCapsule(x, y, z, ...p, ...q, r * 0.32));
    return d;
  };
  const material = (h) => {
    // twisted stripes: the colour follows the angle about the rope plus the distance along it
    const px = h.x - a[0], py = h.y - a[1], pz = h.z - a[2];
    const along = px * dir[0] + py * dir[1] + pz * dir[2];
    const ang = atan2(h.y - cxp[1], (h.x - cxp[0]) * dir[2] - (h.z - cxp[2]) * dir[0]);
    const k = sin(along / r * 2.2 + ang * 2) > 0 ? 0 : 1;
    setC(h, colors[k]); h.wrap = 0.3;
  };
  const R = L / 2 + r * 5 + sag;
  return sdfObject({ map, bound: [cxp[0], cxp[1] - sag / 2, cxp[2], R], material, id });
}

/** A tennis ball (fuzzy yellow-green with the white seam). */
export function tennisBall({ pos = [0, 0.035, 0], r = 0.035, spin = 0, color = [0.86, 0.95, 0.22], id = "ball" } = {}) {
  return sdfObject({
    id, map: (x, y, z) => sdSphere(x - pos[0], y - pos[1], z - pos[2], r), bound: [pos[0], pos[1], pos[2], r * 1.1],
    material: (h) => {
      const x = (h.x - pos[0]) / r, y = (h.y - pos[1]) / r, z = (h.z - pos[2]) / r;
      const cs = cos(spin), sn = sin(spin), xx = x * cs - z * sn, zz = x * sn + z * cs;
      const seam = abs(y - 0.55 * sin(2 * atan2(zz, xx))) < 0.09;
      const n = noise3(h.x * 400, h.y * 400, h.z * 400, 2);
      if (seam) setC(h, [0.98, 0.98, 0.94]); else setC(h, color, 0.92 + n * 0.12);
      h.wrap = 0.35;
    },
  });
}

/** A squeaky bone toy (a rubbery bone shape). */
export function boneToy({ pos = [0, 0.03, 0], yaw = 0, len = 0.2, r = 0.022, color = [0.98, 0.62, 0.7], id = "bone" } = {}) {
  const c = cos(yaw), s = sin(yaw), hx = len / 2;
  const a = [pos[0] - c * hx, pos[1], pos[2] + s * hx], b = [pos[0] + c * hx, pos[1], pos[2] - s * hx];
  const px = -s * r * 1.1, pz = -c * r * 1.1;
  return sdfObject({
    id, bound: [pos[0], pos[1], pos[2], hx + r * 3],
    map: (x, y, z) => {
      let d = sdCapsule(x, y, z, ...a, ...b, r);
      for (const e of [a, b]) for (const sg of [-1, 1]) d = smin(d, sdSphere(x - e[0] - px * sg, y - e[1], z - e[2] - pz * sg, r * 1.35), 0.01);
      return d;
    },
    material: (h) => { setC(h, color); h.spec = 0.5; h.shin = 30; h.wrap = 0.2; },
  });
}

/** A ring toy (a chunky rubber ring lying flat or standing). */
export function ringToy({ pos = [0, 0.025, 0], R = 0.07, r = 0.024, color = [0.98, 0.78, 0.2], stand = 0, id = "ring" } = {}) {
  return sdfObject({
    id, bound: [pos[0], pos[1], pos[2], R + r + 0.01],
    map: (x, y, z) => { const lx = x - pos[0], ly = y - pos[1], lz = z - pos[2]; const c = cos(stand * PI / 2), s = sin(stand * PI / 2); return sdTorus(lx, ly * c - lz * s, ly * s + lz * c, R, r); },
    material: (h) => { setC(h, color); h.spec = 0.45; h.shin = 26; h.wrap = 0.2; },
  });
}

/** A heap of dog toys around pos (the rope is left out when `rope` is false: it can be carried off). Returns objects. */
export function toyPile({ pos = [0, 0, 0], seed = 3, rope = true, scale = 1 } = {}) {
  const o = [];
  const P = (dx, dy, dz) => [pos[0] + dx * scale, pos[1] + dy * scale, pos[2] + dz * scale];
  if (rope) o.push(ropeToy({ a: P(-0.18, 0.03, 0.08), b: P(0.16, 0.03, 0.12), r: 0.03 * scale, id: "pile-rope" }));
  o.push(tennisBall({ pos: P(0.22, 0.035, -0.04), r: 0.035 * scale, spin: seed }));
  o.push(tennisBall({ pos: P(-0.05, 0.035, -0.14), r: 0.035 * scale, spin: seed + 2 }));
  o.push(boneToy({ pos: P(0.02, 0.025, -0.02), yaw: 0.7 + seed, len: 0.2 * scale, r: 0.022 * scale }));
  o.push(ringToy({ pos: P(-0.24, 0.025, -0.08), R: 0.07 * scale, r: 0.024 * scale, color: [0.3, 0.75, 0.55] }));
  o.push(boneToy({ pos: P(0.12, 0.07, -0.12), yaw: -0.5, len: 0.16 * scale, r: 0.02 * scale, color: [0.55, 0.8, 0.98], id: "bone2" }));
  return o;
}

/** A camcorder on a tripod; `rec` 0-1 lights the rec lamp (amber by default). pos = the tripod's foot centre. */
export function tripodCamera({ pos = [0, 0, 0], yaw = 0, height = 1.1, rec = 1, lamp = [1.0, 0.7, 0.2], id = "camcorder" } = {}) {
  const c = cos(yaw), s = sin(yaw);
  const top = [pos[0], height, pos[2]];
  const legs = [0, 2.094, 4.189].map((a) => [pos[0] + cos(a + yaw) * 0.32, 0, pos[2] + sin(a + yaw) * 0.32]);
  const map = (X, Y, Z) => {
    let pid = 0, d = 1e9;
    for (const L of legs) d = min(d, sdCapsule(X, Y, Z, ...L, ...top, 0.014));
    const lx = X - top[0], lz = Z - top[2];
    const x = lx * c - lz * s, z = lx * s + lz * c, y = Y - top[1];
    const body = sdRoundBox(x - 0.02, y - 0.1, z, 0.13, 0.07, 0.06, 0.02);
    if (body < d) { d = body; pid = 1; }
    const lens = sdCylinder(y - 0.1, x - 0.17, z, 0.045, 0.05);
    if (lens < d) { d = lens; pid = 2; }
    const lampD = sdSphere(x + 0.06, y - 0.19, z - 0.03, 0.026);
    if (lampD < d) { d = lampD; pid = 3; }
    setPart(pid);
    return d;
  };
  const material = (h) => {
    if (h.part === 3) { const k = clamp01(rec); setC(h, lerpC([0.3, 0.2, 0.15], lamp, k)); h.unlit = k > 0.5 ? 1 : 0; h.er = lamp[0] * 0.6 * k; h.eg = lamp[1] * 0.6 * k; h.eb = lamp[2] * 0.6 * k; return; }
    if (h.part === 2) { setC(h, [0.12, 0.13, 0.16]); h.spec = 0.9; h.shin = 60; return; }
    if (h.part === 1) { setC(h, [0.34, 0.36, 0.42]); h.spec = 0.5; h.rim = 1.4; return; }
    setC(h, [0.25, 0.25, 0.28]); h.spec = 0.3;
  };
  return sdfObject({ map, bound: [pos[0], height / 2 + 0.1, pos[2], height / 2 + 0.45], material, id });
}

/** A hanging wall calendar on a wall facing +z: a backing board, a page with a month grid and a picture, and the top
 *  page flipping up over the binding (`flip` 0-1). pos = centre of the page on the wall. `marked` days are circled. */
export function wallCalendar({ pos = [0, 1.5, -2], w = 0.5, h = 0.66, flip = 0, page = 0, marked = [], id = "calendar" } = {}) {
  const pageC = [[0.96, 0.78, 0.25], [0.3, 0.7, 0.62], [0.95, 0.55, 0.35], [0.45, 0.6, 0.9]];
  const top = pos[1] + h / 2;
  const fa = flip * PI * 0.92;
  const pageAt = (x, y, z, ang) => {
    // a page hinged at the top edge, rotated about x by ang (toward +z, then up)
    const yy = y - top, zz = z - (pos[2] + 0.02);
    const c = cos(ang), s = sin(ang);
    const py = yy * c + zz * s, pz = -yy * s + zz * c;
    return [sdBox(x - pos[0], py + h / 2, pz, w / 2, h / 2, 0.004), x - pos[0], py + h / 2];
  };
  const map = (x, y, z) => {
    let pid = 0;
    let d = sdBox(x - pos[0], y - pos[1], z - (pos[2] + 0.008), w / 2 + 0.02, h / 2 + 0.02, 0.006);
    const under = sdBox(x - pos[0], y - pos[1], z - (pos[2] + 0.017), w / 2, h / 2, 0.003);
    if (under < d) { d = under; pid = 1; }
    if (flip > 0.001 && flip < 0.999) { const [pd] = pageAt(x, y, z, fa); if (pd < d) { d = pd; pid = 2; } }
    const bind = sdCapsule(x, y, z, pos[0] - w / 2, top, pos[2] + 0.025, pos[0] + w / 2, top, pos[2] + 0.025, 0.012);
    if (bind < d) { d = bind; pid = 3; }
    setPart(pid);
    return d;
  };
  const drawPage = (hh, u, v, pg) => {
    // u, v in -1..1 over the page; the top 45% a coloured picture, the bottom a 7 x 5 grid of days
    if (v > 0.1) { const c = pageC[((pg % 4) + 4) % 4]; const hill = v < 0.35 + 0.18 * sin(u * 3 + pg); setC(hh, hill ? c : [0.98, 0.95, 0.88], hill ? 1 : 1); return; }
    const gx = (u + 0.9) / 1.8 * 7, gy = (0.02 - v) / 0.95 * 5;
    if (gx < 0 || gx > 7 || gy < 0 || gy > 5) { setC(hh, [0.98, 0.96, 0.9]); return; }
    const cx = gx - floor(gx), cy = gy - floor(gy);
    const di = floor(gy) * 7 + floor(gx);
    if (marked.includes(di) && abs(Math.hypot(cx - 0.5, cy - 0.5) - 0.36) < 0.08) { setC(hh, [0.85, 0.3, 0.2]); return; }
    setC(hh, cx < 0.06 || cy < 0.06 ? [0.7, 0.66, 0.6] : [0.98, 0.96, 0.9]);
  };
  const material = (hh) => {
    if (hh.part === 0) { setC(hh, [0.5, 0.32, 0.2]); return; }
    if (hh.part === 3) { setC(hh, [0.3, 0.3, 0.32]); hh.spec = 0.6; return; }
    if (hh.part === 2) { const [, u, v] = pageAt(hh.x, hh.y, hh.z, fa); drawPage(hh, u / (w / 2), v / (h / 2), page); hh.wrap = 0.3; return; }
    drawPage(hh, (hh.x - pos[0]) / (w / 2), (hh.y - pos[1]) / (h / 2), flip >= 0.999 ? page + 1 : page);
    hh.wrap = 0.3;
  };
  return sdfObject({ map, bound: [pos[0], pos[1] + h * 0.3, pos[2] + h * 0.4, Math.hypot(w, h) * 0.9], material, id, castShadow: false });
}

/** A round floor mat (a plump cushion) for a dog to sit on. */
export function floorMat({ pos = [0, 0, 0], r = 0.3, color = [0.95, 0.85, 0.66], rim = [0.86, 0.6, 0.36], id = "mat" } = {}) {
  return sdfObject({
    id, bound: [pos[0], 0.04, pos[2], r + 0.08],
    map: (x, y, z) => { const lx = x - pos[0], lz = z - pos[2]; const rr = Math.hypot(lx, lz); return smin(sdCylinder(lx, y - 0.035, lz, r - 0.03, 0.01) - 0.03, sdTorus(lx, y - 0.045, lz, r - 0.045, 0.04), 0.02); },
    material: (h) => { const rr = Math.hypot(h.x - pos[0], h.z - pos[2]) / r; setC(h, rr > 0.72 ? rim : color); h.wrap = 0.3; },
  });
}

/** A potted plant: a clay pot and broad leaves on stems, swaying gently with t. */
export function pottedPlant({ pos = [0, 0, 0], t = 0, height = 0.9, seed = 5, pot = [0.78, 0.4, 0.26], leaf = [0.32, 0.6, 0.36], id = "plant" } = {}) {
  const leaves = [];
  for (let i = 0; i < 7; i++) {
    const a = i * 2.4 + seed, hgt = height * (0.55 + 0.45 * hash3(i, seed, 2)), sw = sin(t * 1.3 + i) * 0.03;
    const base = [pos[0], 0.32, pos[2]], tip = [pos[0] + cos(a) * 0.32 + sw, hgt, pos[2] + sin(a) * 0.32];
    leaves.push([base, tip]);
  }
  return sdfObject({
    id, bound: [pos[0], height / 2, pos[2], height * 0.75 + 0.3],
    map: (x, y, z) => {
      let pid = 0;
      let d = sdRoundCone(x, y, z, pos[0], 0.02, pos[2], pos[0], 0.3, pos[2], 0.14, 0.19);
      for (const [b, t2] of leaves) {
        const st = sdCapsule(x, y, z, ...b, ...t2, 0.008);
        const lf = sdRoundCone(x, y, z, b[0] + (t2[0] - b[0]) * 0.55, b[1] + (t2[1] - b[1]) * 0.55, b[2] + (t2[2] - b[2]) * 0.55, ...t2, 0.07, 0.015);
        const dd = min(st, lf);
        if (dd < d) { d = dd; pid = 1; }
      }
      setPart(pid);
      return d;
    },
    material: (h) => { if (h.part === 1) { setC(h, leaf, 0.9 + noise3(h.x * 30, h.y * 30, h.z * 30, 1) * 0.2); h.wrap = 0.4; } else { setC(h, pot); h.spec = 0.15; } },
  });
}

/** A thought cloud: three small bubbles rising from `from` to a puffy cloud at `at` (radius r), grown by `grow` 0-1.
 *  Put a small prop inside (a rope) as its own object. */
export function thoughtCloud({ from = [0, 1, 0], at = [0, 1.5, 0], r = 0.25, grow = 1, color = [1, 0.98, 0.94], id = "thought" } = {}) {
  const g = clamp01(grow);
  const puffs = [];
  for (let i = 0; i < 9; i++) { const a = i / 9 * PI * 2; puffs.push([at[0] + cos(a) * r * 0.75, at[1] + sin(a) * r * 0.55, at[2], r * (0.42 + 0.1 * hash3(i, 3, 3))]); }
  const bub = [0.25, 0.5, 0.72].map((u, i) => [mix(from[0], at[0], u), mix(from[1], at[1] - r * 0.6, u), mix(from[2], at[2], u), r * (0.08 + i * 0.05)]);
  return sdfObject({
    id, bound: [at[0], (from[1] + at[1]) / 2, at[2], Math.hypot(at[0] - from[0], at[1] - from[1]) / 2 + r * 1.4],
    map: (x, y, z) => {
      let d = 1e9;
      bub.forEach(([bx, by, bz, br], i) => { const k = clamp01(g * 4 - i); if (k > 0) d = min(d, sdSphere(x - bx, y - by, z - bz, br * k)); });
      const kc = clamp01(g * 4 - 3);
      if (kc > 0) {
        let c = sdSphere(x - at[0], (y - at[1]) * 1.3, (z - at[2]) * 2.2, r * 0.8 * kc) / 2.2;
        for (const [px, py, pz, pr] of puffs) c = smin(c, sdSphere(x - (at[0] + (px - at[0]) * kc), y - (at[1] + (py - at[1]) * kc), (z - pz) * 1.8, pr * kc) / 1.8, 0.05);
        d = min(d, c);
      }
      return d;
    },
    material: (h) => { setC(h, color); h.wrap = 0.5; h.rim = 0.6; },
  });
}

const demoRoom = (t) => ({ camera: { pos: [0.4, 1.0, 3.2], target: [0, 0.6, -1], fov: 50 }, light: { dir: [-0.7, 0.8, 0.4], color: [1.3, 1.15, 0.95], ambSky: [0.6, 0.52, 0.48], ambGround: [0.5, 0.34, 0.24] }, sky: () => [0.9, 0.6, 0.4],
  ground: roomFloor(), objects: [roomShell(), sofa({ pos: [-1.2, 0, -1.0] }), ...toyPile({ pos: [1.2, 0, -3.3] }), pottedPlant({ pos: [2.0, 0, -1.5], t })] });
export const meta = [
  { name: "sdfLivingroom.room", tags: ["3d", "sdf", "interior", "room", "home", "pets"], params: { room: "roomSpec()", pal: "ROOM_PALETTES key object" },
    demo: { w: 120, h: 90, draw: (g, t) => render3d(g.fb, demoRoom(t)) } },
];
