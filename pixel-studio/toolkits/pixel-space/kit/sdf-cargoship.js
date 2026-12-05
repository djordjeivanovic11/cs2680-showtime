// A container ship and a loose shipping container for the SDF renderer (kit/sdf.js).
//
// containerShip(pose): a long dark hull with a raked bow, a white bridge block at the stern with a band of lit windows,
// and bays of stacked 40 ft containers in seeded colours (stack heights vary per bay; `gap` empties one slot so a fallen
// container leaves a hole). Ship space (metres): +x toward the bow, +z to port, y up, the waterline at y = 0; length
// about 180 m, beam 32 m, deck at y = 12.
//   pose = { pos, yaw, pitch (+ bow up), roll (+ lists to port), scale, seed, hull [r,g,b], boot [r,g,b] (below the
//            boot-top line), lights 0-1 (windows and deck lamps glow), gap: { bay, row, tier } | null, id }
// shipContainer(pose): one 40 ft container (12.2 x 2.44 x 2.6 m) with corrugated sides, corner castings and end doors
// that swing open (doors 0-1); open doors show the dark inside. Container space: +x along its length (doors at -x), y up,
// the box centred on the origin.
//   pose = { pos, rot: [rx, ry, rz] (applied z, then x, then y), color [r,g,b], doors 0-1, id }
// SHIP gives the layout (bay pitch, row width, tier height, deck height) so a scene can place a container exactly where
// one sat on the ship. Pure functions: no clocks, no randomness except integer hashes.

import { sdfObject, sdBox, sdRoundBox, sdCapsule, setPart, clamp01, mix, hash3 } from "./sdf.js";
import { rotX, rotY, rotZ, mul3, tr3, ap3 } from "./sdf-assets.js";

const { abs, min, max, sqrt, floor, round } = Math;

export const SHIP = { len: 180, beam: 32, deck: 12, bayPitch: 13.0, bays: 10, bay0: -52, rowW: 2.5, rows: 12, tierH: 2.6, cL: 12.2, cW: 2.44, cH: 2.6, bridgeX: -70 };
const CONTAINER_COLORS = [[0.5, 0.16, 0.12], [0.18, 0.3, 0.5], [0.5, 0.48, 0.44], [0.22, 0.36, 0.26], [0.6, 0.4, 0.14], [0.32, 0.3, 0.34], [0.48, 0.12, 0.18], [0.4, 0.42, 0.44]];

const HULL = 1, BOOT = 2, BRIDGE = 3, BOX = 4, WIN = 5, DECK = 6;

/** Stack height (tiers) of a bay and row, seeded. */
export function stackHeight(bay, row, seed = 1) { return 3 + floor(hash3(bay, row >> 2, 0, seed) * 4); }

export function containerShip(pose = {}) {
  const seed = pose.seed ?? 1;
  const hullC = pose.hull || [0.16, 0.17, 0.2], bootC = pose.boot || [0.42, 0.12, 0.1];
  const lights = pose.lights ?? 1;
  const gap = pose.gap || null;
  const R = mul3(rotY(pose.yaw || 0), mul3(rotZ(pose.pitch || 0), rotX(pose.roll || 0)));
  const RT = tr3(R);
  const q = [0, 0, 0];
  const S = SHIP;
  const halfB = S.beam / 2;
  const rowsHalf = (S.rows * S.rowW) / 2;
  const hullD = (x, y, z) => {
    // raked bow: the beam narrows over the last 40 m; a rounded stern
    const bowT = clamp01((x - 50) / 40);
    const w = halfB * (1 - 0.92 * bowT * bowT) * (1 - 0.15 * clamp01((-y - 2) / 8) * bowT);
    const zz = abs(z) - w;
    const xx = x < 0 ? -x - S.len / 2 + 10 : x - S.len / 2;
    const yy = abs(y - 1) - 11;
    return max(max(zz, xx), yy) * 0.9;
  };
  const map = (wx, wy, wz) => {
    ap3(RT, wx, wy, wz, q);
    const x = q[0], y = q[1], z = q[2];
    let d = hullD(x, y, z), pid = y < 1.2 ? BOOT : HULL;
    // bridge block at the stern, and its wings
    const db = sdBox(x - S.bridgeX, y - (S.deck + 13), z, 7, 13, 13);
    const dw = sdBox(x - S.bridgeX - 4, y - (S.deck + 24), z, 3, 1.0, 17);
    const dbr = min(db, dw);
    if (dbr < d) { d = dbr; pid = BRIDGE; }
    // funnel
    const df = sdRoundBox(x - S.bridgeX + 12, y - (S.deck + 18), z, 3, 8, 3.5, 1);
    if (df < d) { d = df; pid = HULL; }
    // container stacks: bays along x, rows across z, tiers up
    const bx = x - S.bay0;
    const bay = round(bx / S.bayPitch);
    if (bay >= 0 && bay < S.bays && abs(z) < rowsHalf + 1 && y > S.deck - 0.5 && y < S.deck + 7 * S.tierH + 1) {
      const lx = bx - bay * S.bayPitch;
      let best = 1e9;
      for (let rr = -1; rr <= 1; rr++) {
        const rowF = floor((z + rowsHalf) / S.rowW) + rr;
        if (rowF < 0 || rowF >= S.rows) continue;
        const tiers = stackHeight(bay, rowF, seed);
        const cz = -rowsHalf + (rowF + 0.5) * S.rowW;
        // the stack as one tall box per row, minus the gap slot
        const top = S.deck + tiers * S.tierH;
        let dd = sdBox(lx, y - (S.deck + top) / 2, z - cz, S.cL / 2, (top - S.deck) / 2, S.cW / 2);
        if (gap && gap.bay === bay && gap.row === rowF) {
          const ty = S.deck + (gap.tier + 0.5) * S.tierH;
          dd = max(dd, -sdBox(lx, y - ty, z - cz, S.cL / 2 + 0.2, S.tierH / 2, S.cW / 2 + 0.05));
        }
        best = min(best, dd);
      }
      if (best < d) { d = best; pid = BOX; }
    }
    setPart(pid);
    return d;
  };
  const material = (h) => {
    ap3(RT, h.lx, h.ly, h.lz, q);
    const x = q[0], y = q[1], z = q[2];
    const p = h.part;
    h.spec = 0.15; h.shin = 20;
    if (p === BOOT) { h.r = bootC[0]; h.g = bootC[1]; h.b = bootC[2]; return; }
    if (p === HULL) {
      h.r = hullC[0]; h.g = hullC[1]; h.b = hullC[2];
      // a white name band? no: a thin deck-edge line and rust streaks
      if (abs(y - (S.deck - 0.6)) < 0.25) { h.r = 0.7; h.g = 0.7; h.b = 0.68; }
      return;
    }
    if (p === BRIDGE) {
      h.r = 0.86; h.g = 0.86; h.b = 0.82;
      // rows of windows; the top row is the wheelhouse band, lit
      const fy = (y - S.deck) / 3.2, fx = (z + 40) / 2.2;
      const wy = fy - floor(fy), wx = fx - floor(fx);
      if (y > S.deck + 3 && wy > 0.35 && wy < 0.72 && wx > 0.2 && wx < 0.8) {
        const lit = y > S.deck + 22 || hash3(floor(fx), floor(fy), 0, seed + 9) < 0.35;
        if (lit && lights > 0) { h.r = 1.0; h.g = 0.86; h.b = 0.55; h.er = 0.35 * lights; h.eg = 0.28 * lights; h.eb = 0.12 * lights; h.unlit = 1; }
        else { h.r = 0.2; h.g = 0.24; h.b = 0.3; h.spec = 0.6; }
      }
      return;
    }
    if (p === BOX) {
      const bx = x - S.bay0, bay = round(bx / S.bayPitch);
      const row = floor((z + (S.rows * S.rowW) / 2) / S.rowW), tier = floor((y - S.deck) / S.tierH);
      const c = CONTAINER_COLORS[floor(hash3(bay, row, tier, seed + 3) * CONTAINER_COLORS.length)];
      // corrugation and the seams between boxes
      const corr = ((floor((bx - bay * S.bayPitch) * 3) & 1) ? 1 : 0.86);
      const seam = abs(((y - S.deck) / S.tierH) - round((y - S.deck) / S.tierH)) < 0.04 || abs((z + (S.rows * S.rowW) / 2) / S.rowW - round((z + (S.rows * S.rowW) / 2) / S.rowW)) < 0.03;
      const k = seam ? 0.6 : corr;
      h.r = c[0] * k; h.g = c[1] * k; h.b = c[2] * k; h.spec = 0.05;
      return;
    }
    h.r = 0.5; h.g = 0.5; h.b = 0.5;
  };
  return sdfObject({ map, bound: [0, 10, 0, 100], origin: pose.pos || [0, 0, 0], scale: pose.scale ?? 1, material, id: pose.id || "ship" });
}

/** One loose 40 ft container (see the header). */
export function shipContainer(pose = {}) {
  const S = SHIP;
  const hx = S.cL / 2, hy = S.cH / 2, hz = S.cW / 2;
  const doors = clamp01(pose.doors || 0);
  const r = pose.rot || [0, 0, 0];
  const R = mul3(rotY(r[1]), mul3(rotX(r[0]), rotZ(r[2])));
  const RT = tr3(R);
  const q = [0, 0, 0];
  const c = pose.color || CONTAINER_COLORS[0];
  const ang = doors * 1.9;
  const ca = Math.cos(ang), sa = Math.sin(ang);
  const map = (wx, wy, wz) => {
    ap3(RT, wx, wy, wz, q);
    const x = q[0], y = q[1], z = q[2];
    let d = sdBox(x, y, z, hx, hy, hz);
    let pid = BOX;
    if (doors > 0) {
      // the open end: hollow it out
      d = max(d, -sdBox(x + hx, y, z, 0.6 + doors * 11, hy - 0.12, hz - 0.12));
      // the two door leaves, hinged at the outer edges of the -x end
      for (const s of [-1, 1]) {
        const px = x + hx, pz = z - s * hz;            // hinge-relative
        const lx = ca * px - sa * (-s * pz), lz = sa * px + ca * (-s * pz);
        const dd = sdBox(lx + 0.03, y, lz - hz / 2, 0.04, hy - 0.05, hz / 2);
        if (dd < d) { d = dd; pid = WIN; }
      }
    }
    setPart(pid);
    return d;
  };
  const material = (h) => {
    ap3(RT, h.lx, h.ly, h.lz, q);
    const x = q[0], y = q[1], z = q[2];
    const inside = doors > 0 && x < hx - 0.2 && abs(y) < hy - 0.1 && abs(z) < hz - 0.1 && h.part === BOX;
    if (inside) { h.r = 0.08; h.g = 0.07; h.b = 0.07; h.spec = 0; h.rim = 0; return; }
    const corr = (abs(z) > hz - 0.02 || abs(y) > hy - 0.02) ? ((floor(x * 3.2) & 1) ? 1 : 0.84) : 1;
    // corner castings and the rails
    const edge = (abs(abs(x) - hx) < 0.18 ? 1 : 0) + (abs(abs(y) - hy) < 0.12 ? 1 : 0) + (abs(abs(z) - hz) < 0.12 ? 1 : 0);
    const k = edge >= 2 ? 0.55 : corr;
    h.r = c[0] * k; h.g = c[1] * k; h.b = c[2] * k; h.spec = 0.2; h.shin = 18;
    if (h.part === WIN) { h.r = c[0] * 0.9; h.g = c[1] * 0.9; h.b = c[2] * 0.9; if (abs(y) < 0.4 && abs(abs(z) - 0.2) < 0.05) { h.r = 0.6; h.g = 0.6; h.b = 0.6; } }
  };
  return sdfObject({ map, bound: [0, 0, 0, hx + 2.5], origin: pose.pos || [0, 0, 0], scale: 1, material, id: pose.id || "container" });
}

export const meta = [
  { name: "sdfCargoship.containerShip", tags: ["3d", "sdf", "ship", "container ship", "cargo", "vessel", "sea", "stacks"],
    params: { pos: "[x,y,z] m", yaw: "rad", pitch: "rad", roll: "rad", seed: "int", hull: "rgb", boot: "rgb", lights: "0-1", gap: "{bay,row,tier}|null" },
    note: "about 180 m container ship: dark hull, raked bow, white bridge with lit windows, seeded container stacks; gap leaves an empty slot" },
  { name: "sdfCargoship.shipContainer", tags: ["3d", "sdf", "container", "cargo", "box"],
    params: { pos: "[x,y,z] m", rot: "[rx,ry,rz]", color: "rgb", doors: "0-1" },
    note: "a 40 ft shipping container with corrugated sides and end doors that swing open onto a dark inside" },
];
