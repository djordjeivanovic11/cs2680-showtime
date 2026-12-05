// An old harbour steam ferry for the SDF renderer (kit/sdf.js): a long low hull with a sheer and a rubbing strake, a main
// deck house with a row of windows, an open upper deck with a railing (posts and a top rail), a paddle box on each side, a
// tall smokestack with a coloured band, and a little wheelhouse. People stand on the upper deck (place kit/sdf-crew.js
// riders with ferryDeckPoint). Parametric colours (hull, house, trim, band), length, and an optional awning.
//
// Ferry space: metres, +y up, the bow toward +x, the waterline at y = 0, the upper deck's floor at y = FERRY_DECK.
// Pure functions: no clocks, no randomness except integer hashes.

import { sdfObject, sdSphere, sdBox, sdRoundBox, sdCylinder, sdCapsule, setPart, clamp01, mixCol, noise3 } from "./sdf.js";
import { rotY, tr3, ap3 } from "./sdf-assets.js";

const { abs, min, max, sqrt, sin, cos, floor } = Math;

export const FERRY_DECK = 5.2;
export const FERRY_LOOKS = {
  classic: { hull: [0.96, 0.95, 0.9], strake: [0.18, 0.22, 0.3], house: [0.98, 0.93, 0.8], trim: [0.32, 0.5, 0.36], window: [0.2, 0.3, 0.36], deck: [0.62, 0.46, 0.3], rail: [0.96, 0.95, 0.9], stack: [0.14, 0.12, 0.12], band: [0.86, 0.3, 0.2], paddle: [0.86, 0.3, 0.2] },
};

/** A point on the ferry in ferry space: "deck" (upper deck centre), "railFront" (the rail on the +z side), "stackTop". */
export function ferryPoint(which = "deck", { length = 46 } = {}) {
  const hl = length / 2;
  switch (which) {
    case "railFront": return [0, FERRY_DECK, 6.3];
    case "railBack": return [0, FERRY_DECK, -6.3];
    case "stackTop": return [-hl * 0.15, FERRY_DECK + 9.5, 0];
    case "bow": return [hl, 2.5, 0];
    default: return [0, FERRY_DECK, 0];
  }
}

/** Place a point given in ferry space into the world (pos, yaw as passed to steamFerry). */
export function ferryToWorld(p, { pos = [0, 0, 0], yaw = 0 } = {}) {
  const c = cos(yaw), s = sin(yaw);
  return [pos[0] + c * p[0] + s * p[2], pos[1] + p[1], pos[2] - s * p[0] + c * p[2]];
}

/** The ferry. opts = { pos, yaw, scale, length (m), look, roll, pitch, id } */
export function steamFerry({ pos = [0, 0, 0], yaw = 0, scale = 1, length = 46, look = "classic", roll = 0, pitch = 0, id = "ferry", outline = true } = {}) {
  const L = { ...FERRY_LOOKS.classic, ...(typeof look === "string" ? FERRY_LOOKS[look] : look) };
  const hl = length / 2, hw = 7.2;
  const D = FERRY_DECK;
  const map = (x, y, z) => {
    // a small rock
    if (roll || pitch) { const yy = y - z * roll + x * pitch; y = yy; }
    let d = 1e9;
    // hull: a box that tapers to rounded ends, from just below the waterline to the main deck (y 2.2)
    const taper = clamp01((abs(x) - (hl - 7)) / 7);
    const w = hw * (1 - 0.55 * taper * taper);
    const dHull = sdRoundBox(x, y - 0.9, z, hl, 1.6, w, 0.8);
    if (dHull < d) { d = dHull; setPart(1); }
    // the main deck house, y 2.4..5.0
    const dHouse = sdBox(x, y - 3.7, z, hl - 5, 1.35, hw - 1.2);
    if (dHouse < d) { d = dHouse; setPart(2); }
    // the upper deck floor, y 5.0..5.2, overhanging a little
    const dDeck = sdBox(x, y - (D - 0.1), z, hl - 3.5, 0.12, hw - 0.4);
    if (dDeck < d) { d = dDeck; setPart(3); }
    // the railing round the upper deck: posts every 1.6 m and a top rail at 1.05 m
    if (y > D - 0.1 && y < D + 1.3) {
      const ex = abs(x) - (hl - 3.7), ez = abs(z) - (hw - 0.6);
      const onEdge = max(ex, ez);
      const fx = x / 1.6 - floor(x / 1.6) - 0.5, fz = z / 1.6 - floor(z / 1.6) - 0.5;
      const post = ez > ex ? sqrt((fx * 1.6) ** 2 + ez * ez) - 0.07 : sqrt((fz * 1.6) ** 2 + ex * ex) - 0.07;
      const dPost = max(post, abs(y - (D + 0.5)) - 0.55);
      const dTop = max(abs(onEdge) - 0.08, abs(y - (D + 1.05)) - 0.07);
      const dMid = max(abs(onEdge) - 0.04, abs(y - (D + 0.55)) - 0.04);
      const dR = max(min(min(dPost, dTop), dMid), max(ex, ez) - 0.1);
      if (dR < d) { d = dR; setPart(4); }
    }
    // paddle boxes on both sides (half drums)
    const pz = abs(z) - (hw + 0.6);
    const dPad = max(sqrt(x * x + (y - 2.2) ** 2) - 3.6, abs(pz) - 1.0, -(y - 0.6));
    if (dPad < d) { d = dPad; setPart(5); }
    // the smokestack and its band; a small wheelhouse forward
    const sx = x + hl * 0.15;
    const dStack = max(sqrt(sx * sx + z * z) - 0.95, max(y - (D + 9.3), -(y - D)));
    if (dStack < d) { d = dStack; setPart(y > D + 7.6 && y < D + 8.5 ? 7 : 6); }
    const dWh = sdBox(x - (hl - 9), y - (D + 1.4), z, 1.6, 1.4, 2.0);
    if (dWh < d) { d = dWh; setPart(2); }
    const dWhRoof = sdBox(x - (hl - 9), y - (D + 2.9), z, 1.9, 0.14, 2.3);
    if (dWhRoof < d) { d = dWhRoof; setPart(8); }
    return d;
  };
  const R = rotY(yaw), RT = tr3(R);
  const lp = [0, 0, 0];
  return sdfObject({
    id, outline, origin: pos, scale,
    bound: [0, 5, 0, hl + 4],
    map: (x, y, z) => { ap3(RT, x, y, z, lp); return map(lp[0], lp[1], lp[2]); },
    material: (h) => {
      ap3(RT, h.lx, h.ly, h.lz, lp);
      const [x, y, z] = lp;
      let c;
      switch (h.part) {
        case 1: c = y < 0.5 ? L.strake : abs(y - 1.6) < 0.18 ? L.strake : L.hull; break;
        case 2: {
          // windows on the deck house: a row of dark panes with light frames
          const fx = (x / 2.2) - floor(x / 2.2);
          const win = abs(y - 3.8) < 0.55 && fx > 0.2 && fx < 0.8 && abs(abs(z) - (hw - 1.2)) < 0.15;
          c = win ? L.window : abs(y - 2.55) < 0.15 || abs(y - 4.9) < 0.12 ? L.trim : L.house; break;
        }
        case 3: c = h.ny > 0.5 ? (((x / 0.45) % 1 + 1) % 1 < 0.1 ? mixCol(L.deck, [0, 0, 0], 0.25) : L.deck) : L.trim; break;
        case 4: c = L.rail; break;
        case 5: c = abs(sqrt(x * x + (y - 2.2) ** 2) - 3.1) < 0.25 ? L.trim : L.paddle; break;
        case 6: c = L.stack; break;
        case 7: c = L.band; break;
        case 8: c = L.trim; break;
        default: c = L.hull;
      }
      h.r = c[0]; h.g = c[1]; h.b = c[2]; h.spec = h.part === 6 ? 0.25 : 0.08;
    },
  });
}

export const meta = [
  { name: "sdfFerry.steamFerry", tags: ["3d", "sdf", "boat", "ferry", "steamer", "harbour", "vehicle", "paddle"],
    params: { pos: "[x,y,z] waterline", yaw: "rad", scale: "1 = metres", length: "m", look: "classic|{...}", roll: "small rad", pitch: "small rad" },
    note: "an old side-paddle harbour ferry with a deck house, an open upper deck with railing (FERRY_DECK), a smokestack and wheelhouse; ferryPoint/ferryToWorld place riders" },
];
