// A robed colossus for the SDF renderer (kit/sdf.js): a standing figure in a long draped robe with vertical folds and a
// diagonal sash, one arm raised high holding a torch with a flame, the other arm holding a tablet against the side, a
// head with sculpted features (brow, nose, lips, eye sockets) and hair gathered behind, and a crown of rays. Built for the
// Statue of Liberty (drawn as our own pixel art from the public monument), but parametric: the number of rays, the arm
// raise, the tablet, the flame's metal and the skin's metal all vary, so the same rig makes other monuments.
// Plus monumentPedestal(): a stepped granite pedestal on a truncated-pyramid foundation inside a star-shaped fort wall,
// and copperSkin(): a weathering material for any copper surface, from a new shiny penny-brown through dull dark brown
// to a verdigris green crust that arrives first as streaks running down from the folds (age 0-1), with sheet seams and
// rivet rows in close-up.
//
// Statue space: metres, +y up, the figure faces +z, +x is the figure's left; y = 0 is the top of the pedestal (the
// soles). Proportions follow the real statue: heel to top of head about 34 m, the torch's tip about 46 m.
// Pedestal space: metres, y = 0 the ground, the statue stands on y = PEDESTAL_TOP (47 m), so the torch is at about 93 m.
// Pure functions: no clocks, no randomness except integer hashes.

import { sdfObject, sdSphere, sdEllipsoid, sdCapsule, sdRoundCone, sdBox, sdRoundBox, sdCylinder, smin, smax, setPart, clamp01, mix, mixCol, smoothstep, noise3, fbm3, hash3 } from "./sdf.js";
import { rotX, rotY, rotZ, mul3, tr3, ap3 } from "./sdf-assets.js";
import { BAYER8 } from "../runtime/bayer.js";

const { abs, min, max, sqrt, sin, cos, atan2, floor, PI } = Math;
const bayer = (X, Y) => BAYER8[((Y & 7) << 3) | (X & 7)] / 64;

export const PEDESTAL_TOP = 47;
export const STATUE_HEIGHT = 46;

// ---------- the copper skin ----------

export const COPPER = {
  fresh: [0.98, 0.58, 0.34],     // new sheet, penny bright
  freshHi: [1.0, 0.86, 0.62],
  dark: [0.56, 0.35, 0.23],      // dull, darkened (the oxide film)
  green: [0.42, 0.8, 0.66],      // verdigris crust
  greenLo: [0.24, 0.52, 0.47],   // the crust in the recesses
  greenHi: [0.66, 0.92, 0.8],
};

/**
 * The colour of weathering copper at a surface point. age 0 = new and shiny, about 0.3 = dull and dark, 0.4-1 = the green
 * crust arrives as vertical streaks (fbm stretched along y) and on up-facing surfaces first, until it covers everything.
 * Fills h.r/g/b, spec, shin. p = [x, y, z] in the object's space (metres), n = normal, X/Y = pixel (dither), px = pixel size.
 */
export function copperSkin(h, p, n, age, { seed = 7, seams = true, recess = 0 } = {}) {
  const a = clamp01(age);
  const shine = 1 - smoothstep(0.02, 0.28, a);
  const dark = smoothstep(0.04, 0.34, a);
  // the green front: streaks run down from the folds; up-facing skin goes first
  const streak = noise3(p[0] * 1.6 + p[2] * 0.9, p[1] * 0.11, p[2] * 1.6 - p[0] * 0.7, seed);
  const blot = fbm3(p[0] * 0.35, p[1] * 0.35, p[2] * 0.35, seed + 3, 2);
  const field = 0.5 * streak + 0.28 * (n[1] * 0.5 + 0.5) + 0.22 * blot - recess * 0.15;
  const u = clamp01((a - 0.36) / 0.6);
  const edge = 1 - u * 1.35;                       // the threshold slides down; field above it is green
  const bt = bayer(h.X, h.Y);
  let g = clamp01((field - edge) * 9 + 0.5);
  g = g > bt ? 1 : 0;
  if (u >= 0.999) g = 1;
  const cu = mixCol(COPPER.fresh, COPPER.dark, dark);
  let c = cu;
  if (shine > 0.3 && n[1] > 0.4 && fbm3(p[0] * 0.8, p[1] * 0.8, p[2] * 0.8, seed + 9, 2) > 0.7) c = mixCol(c, COPPER.freshHi, 0.3 * shine);
  if (g) {
    const v = noise3(p[0] * 0.9, p[1] * 0.5, p[2] * 0.9, seed + 5);
    c = v < 0.3 + bt * 0.1 ? mixCol(COPPER.green, COPPER.greenLo, 0.55) : v > 0.84 ? mixCol(COPPER.green, COPPER.greenHi, 0.6) : COPPER.green;
    if (recess > 0.5) c = mixCol(c, COPPER.greenLo, 0.6);
  } else if (u > 0 && field > edge - 0.12) {
    // a darker band just ahead of the green front (the wet streak)
    c = mixCol(c, [0.3, 0.3, 0.2], 0.35);
  }
  // sheet seams and rivet rows, only where a pixel is small enough to show them
  if (seams && h.px < 0.09) {
    const sx = p[0] + p[2] * 0.7, sy = p[1];
    const fx = sx / 1.4 - floor(sx / 1.4), fy = sy / 1.1 - floor(sy / 1.1);
    const lw = max(0.02, h.px * 0.6) / 1.1;
    if (fy < lw || fx < lw * 0.8) c = [c[0] * 0.72, c[1] * 0.72, c[2] * 0.72];
    else if (fy > 0.08 && fy < 0.08 + lw * 1.4 && (fx * 12) % 1 < 0.22) c = [min(1, c[0] * 1.15), min(1, c[1] * 1.15), min(1, c[2] * 1.15)];
  }
  h.r = c[0]; h.g = c[1]; h.b = c[2];
  h.spec = g ? 0.08 : (0.15 + 0.85 * shine) * (1 - 0.7 * dark * (1 - shine));
  h.shin = g ? 10 : 30 + 40 * shine;
  return g;
}

// ---------- the statue ----------

const P_ROBE = 1, P_SKIN = 2, P_CROWN = 3, P_TORCH = 4, P_FLAME = 5, P_TABLET = 6, P_HAIR = 7, P_PLINTH = 8;

/**
 * The robed statue. opts = {
 *   pos [x,y,z] (the soles), yaw, scale (1 = real size in metres),
 *   age 0-1 (copperSkin), flame: "gold" | "copper", rays (7), raise 0-1 (1 = torch arm straight up),
 *   seed, id, glint 0-1 (a sweeping specular glint band, for a new statue in the sun), glintPos (-1..1 across the body)
 * }
 */
export function robedStatue({ pos = [0, 0, 0], yaw = 0, scale = 1, age = 0, flame = "copper", rays = 7, raise = 1, seed = 7, id = "statue", glint = 0, glintPos = 0, outline = true } = {}) {
  // the raised arm
  const sh = [-2.9, 23.4, 0.1];
  const el = [-3.9 - 0.6 * (1 - raise), 29.6 - 2.5 * (1 - raise), 0.5];
  const hd = [-4.25 - 2 * (1 - raise), 35.8 - 5 * (1 - raise), 0.85];
  const tq = [hd[0] - 0.05, hd[1] + 4.2, hd[2] + 0.05];
  // the tablet frame: centre, half sizes, rotation (its long side tilted out at the top)
  const tabC = [3.55, 18.6, 2.15];
  const tabR = mul3(rotY(0.3), rotZ(-0.32));
  const tabRT = tr3(tabR);
  const tq3 = [0, 0, 0];
  const rayDirs = [];
  for (let i = 0; i < rays; i++) {
    const f = rays === 1 ? 0 : i / (rays - 1) - 0.5;          // -0.5 .. 0.5 across the fan
    const phi = f * 2.55;                                     // fan angle from vertical, in the x-y plane
    const back = 0.32;                                        // tilted back
    const dx = sin(phi), dy = cos(phi);
    rayDirs.push([dx, dy * cos(back), -dy * sin(back) * 0.6 + 0.12]);
  }
  const crownC = [0, 29.85, 0.35];
  const map = (x, y, z) => {
    let d = 1e9;
    // plinth block she stands on
    const dp = sdBox(x, y + 1.0, z, 5.2, 1.0, 5.2);
    if (dp < d) { d = dp; setPart(P_PLINTH); }
    // the robe: an elliptical column with folds, narrow at the waist, the hem flaring
    const bRobe = sdBox(x, y - 13.15, z, 6.5, 13.4, 6.5);
    if (bRobe > 0.6) d = min(d, bRobe);
    else {
      const yy = y;
      let r = yy < 3 ? 4.9 + (3 - yy) * 0.12 : yy < 17 ? 4.9 - (yy - 3) * 0.1 : yy < 21.5 ? 3.5 + (yy - 17) * 0.11 : 4.0 - ((yy - 21.5) / 4.6) ** 2 * 2.7;
      const ang = atan2(x, z);
      const fold = (0.2 + 0.25 * clamp01((16 - yy) / 16)) * sin(ang * 13 + yy * 0.12 + 0.6 * sin(yy * 0.31)) + 0.12 * sin(ang * 5 - yy * 0.2);
      r += fold;
      const ex = x, ez = z / 0.78;
      const dr = (sqrt(ex * ex + ez * ez) - r) * 0.5;
      const cap = yy - 26.1;                                   // the robe ends at the neck
      let dRobe = max(dr, cap);
      dRobe = max(dRobe, -yy);
      // the sash: a thick diagonal fold from the left shoulder down across the body to the right hip
      const dS = sdCapsule(x, y, z, 2.6, 24.0, 2.0, -3.6, 11.5, 3.2, 0.95);
      dRobe = smin(dRobe, dS, 1.2);
      // the right foot stepping forward under the hem
      const dF = sdEllipsoid(x + 1.4, y - 0.5, z - 4.9, 1.0, 0.55, 1.5);
      dRobe = smin(dRobe, dF, 0.4);
      if (dRobe < d) { d = dRobe; setPart(P_ROBE); }
    }
    // neck and head
    const bHead = sdBox(x, y - 28.25, z, 6, 6.25, 6);
    if (bHead > 0.6) d = min(d, bHead);
    else {
      let dH = sdCapsule(x, y, z, 0, 24.2, 0.1, 0, 27.0, 0.45, 1.15);
      const dHead = sdEllipsoid(x, y - 28.3, z - 0.6, 1.72, 2.3, 2.05);
      dH = smin(dH, dHead, 0.6);
      // the face: brow ridge, nose, lips, chin; eye sockets carved
      const dNose = sdCapsule(x, y, z, 0, 28.75, 2.45, 0, 27.75, 2.95, 0.33);
      dH = smin(dH, dNose, 0.3);
      const dLip = sdEllipsoid(x, y - 27.15, z - 2.45, 0.62, 0.22, 0.35);
      dH = smin(dH, dLip, 0.15);
      const dBrow = sdCapsule(x, y, z, -1.0, 29.1, 2.1, 1.0, 29.1, 2.1, 0.32);
      dH = smin(dH, dBrow, 0.4);
      dH *= 0.85;
      if (dH < d) { d = dH; setPart(P_SKIN); }
      // hair gathered behind, with a knot
      let dHair = sdEllipsoid(x, y - 28.9, z + 0.35, 1.95, 2.1, 1.85);
      dHair = smin(dHair, sdSphere(x, y - 27.0, z + 1.75, 1.0), 0.7);                 // the knot at the nape
      dHair = smin(dHair, sdCapsule(x, y, z, -1.6, 28.2, 0.4, -1.3, 26.6, -0.2, 0.42), 0.4); // locks over the ears
      dHair = smin(dHair, sdCapsule(x, y, z, 1.6, 28.2, 0.4, 1.3, 26.6, -0.2, 0.42), 0.4);
      dHair = max(dHair, -(z - 1.05));                         // keep the face clear
      if (dHair < d) { d = dHair; setPart(P_HAIR); }
      // the crown band and its rays
      const cx = x - crownC[0], cy = y - crownC[1], cz = z - crownC[2];
      const ring = sqrt(cx * cx + (cz * 1.08) * (cz * 1.08)) - 1.95;
      let dC = sqrt(max(abs(ring) - 0.26, 0) ** 2 + max(abs(cy + cz * 0.12) - 0.42, 0) ** 2) - 0.06;
      if (dC < d) { d = dC; setPart(P_CROWN); }
    }
    const bRays = sdBox(x, y - 32.5, z, 7.5, 4.5, 7.5);
    if (bRays > 0.6) d = min(d, bRays);
    else {
      for (let i = 0; i < rayDirs.length; i++) {
        const r = rayDirs[i];
        const b0 = [crownC[0] + r[0] * 1.9, crownC[1] + 0.3 + r[1] * 1.6, crownC[2] + r[2] * 1.6];
        const dR = sdRoundCone(x, y, z, b0[0], b0[1], b0[2], b0[0] + r[0] * 3.0, b0[1] + r[1] * 3.0, b0[2] + r[2] * 3.0, 0.36, 0.05);
        if (dR < d) { d = dR; setPart(P_CROWN); }
      }
    }
    // the raised arm: the sleeve hangs from the shoulder to past the elbow, then the bare forearm and the fist
    const bArm = sdBox(x + 4.5, y - 33.5, z - 0.5, 5.5, 13.5, 5.5);
    if (bArm > 0.6) d = min(d, bArm);
    else {
      const dSl = sdRoundCone(x, y, z, sh[0], sh[1], sh[2], el[0], el[1], el[2], 1.45, 1.05);
      const dSl2 = sdRoundCone(x, y, z, el[0] + 0.2, el[1] - 2.5, el[2] - 0.3, el[0], el[1] + 0.6, el[2], 1.2, 0.95); // the drape below the elbow
      const dSleeve = smin(dSl, dSl2, 0.8);
      if (dSleeve < d) { d = dSleeve; setPart(P_ROBE); }
      const dArm = smin(sdRoundCone(x, y, z, el[0], el[1], el[2], hd[0], hd[1], hd[2], 0.85, 0.7), sdSphere(x - hd[0], y - hd[1], z - hd[2], 0.95), 0.4);
      if (dArm < d) { d = dArm; setPart(P_SKIN); }
      // the torch: handle, a ringed cup with a balcony, the flame
      {
        const dHandle = sdCapsule(x, y, z, hd[0], hd[1] + 0.4, hd[2], tq[0], tq[1] - 1.4, tq[2], 0.5);
        const dCup = sdRoundCone(x, y, z, tq[0], tq[1] - 1.6, tq[2], tq[0], tq[1] + 0.2, tq[2], 0.75, 1.55);
        const dRim = sdCylinder(x - tq[0], y - tq[1] - 0.15, z - tq[2], 2.15, 0.18);
        const dT = min(smin(dHandle, dCup, 0.4), dRim);
        if (dT < d) { d = dT; setPart(P_TORCH); }
        const fy = y - (tq[1] + 1.55);
        const taper = clamp01((fy + 1.2) / 3.4);
        const dFl = sdEllipsoid(x - tq[0], fy, z - tq[2], 1.05 * (1 - taper * 0.55), 1.95, 1.05 * (1 - taper * 0.55));
        if (dFl < d) { d = dFl; setPart(P_FLAME); }
      }
    }
    // the left arm and the tablet
    const bTab = sdBox(x - 4.2, y - 19, z - 1.2, 3.8, 7, 4.5);
    if (bTab > 0.6) d = min(d, bTab);
    else {
      const dLA = smin(sdRoundCone(x, y, z, 2.9, 23.3, 0.3, 3.7, 18.2, 0.9, 1.25, 0.95), sdRoundCone(x, y, z, 3.7, 18.2, 0.9, 2.7, 16.4, 2.5, 0.8, 0.7), 0.6);
      const dm = smin(d, dLA, 0.9);
      if (dm < d) { d = dm; setPart(P_ROBE); }
      ap3(tabRT, x - tabC[0], y - tabC[1], z - tabC[2], tq3);
      const dTab = sdRoundBox(tq3[0], tq3[1], tq3[2], 0.32, 3.6, 2.05, 0.12);
      if (dTab < d) { d = dTab; setPart(P_TABLET); }
    }
    return d;
  };
  const R = rotY(yaw), RT = tr3(R);
  const lp = [0, 0, 0];
  const wrapped = yaw ? (x, y, z) => { ap3(RT, x, y, z, lp); return map(lp[0], lp[1], lp[2]); } : map;
  const n3 = [0, 0, 0];
  return sdfObject({
    id, outline,
    map: (x, y, z) => wrapped(x, y, z) * 0.6,              // damped: the folds and the face blends are not exact distances (no holes)
    bound: [0, 23, 0, 27.5],
    origin: pos, scale,
    material: (h) => {
      const part = h.part;
      // local (unrotated) point and normal
      let p = [h.lx, h.ly, h.lz];
      n3[0] = h.nx; n3[1] = h.ny; n3[2] = h.nz;
      if (yaw) { ap3(RT, h.lx, h.ly, h.lz, lp); p = [lp[0], lp[1], lp[2]]; const nn = [0, 0, 0]; ap3(RT, h.nx, h.ny, h.nz, nn); n3[0] = nn[0]; n3[1] = nn[1]; n3[2] = nn[2]; }
      if (part === P_PLINTH) { h.r = 0.74; h.g = 0.7; h.b = 0.64; h.spec = 0.05; return; }
      if (part === P_FLAME) {
        if (flame === "gold") {
          const v = noise3(p[0] * 1.5, p[1] * 1.2, p[2] * 1.5, seed + 11);
          h.r = 1.0; h.g = 0.8 + 0.12 * v; h.b = 0.3 + 0.2 * v; h.spec = 1.2; h.shin = 60; h.er = 0.35; h.eg = 0.26; h.eb = 0.06;
          return;
        }
      }
      // the recesses of the folds take the crust first and stay darker
      const recess = part === P_ROBE ? clamp01(0.5 - 0.5 * sin(atan2(p[0], p[2]) * 13 + p[1] * 0.12 + 0.6 * sin(p[1] * 0.31))) : 0;
      copperSkin(h, p, n3, age, { seed, recess: recess > 0.75 ? 1 : 0 });
      // the eyes read as darker sockets; the lips a shade darker
      if (part === P_SKIN && p[1] > 27 && p[1] < 29.4 && p[2] > 1.6) {
        const ex = abs(p[0]) - 0.68, ey = p[1] - 28.5;
        const e = (ex / 0.46) ** 2 + (ey / 0.24) ** 2;
        if (e < 1) { const lid = ey > 0.08; const k = lid ? 0.5 : 0.82; h.r *= k; h.g *= k; h.b *= k * 1.02; h.spec = 0; }
        else if (e < 1.7 && ey > 0) { h.r *= 0.7; h.g *= 0.7; h.b *= 0.72; }
      }
      if (part === P_TABLET && abs(n3[0] * 0.95 - n3[2] * 0.3) < 0.9) {
        // the tablet's face: a raised inscription band (no legible letters at this size)
        const f = sin(p[1] * 6.5) > 0.6 && abs(p[1] - 18.6) < 2.4;
        if (f) { h.r *= 0.86; h.g *= 0.86; h.b *= 0.86; }
      }
      if (glint > 0 && age < 0.3) {
        // a bright band of sun sweeping across the new copper
        const gp = (p[0] * 0.11 + p[1] * 0.035) - glintPos * 2.2;
        const k = clamp01(1 - abs(gp) / 0.045) * glint * 0.55 * (1 - age / 0.3);
        if (k > 0) { h.r = min(1.2, h.r + k * 0.6); h.g = min(1.2, h.g + k * 0.5); h.b = min(1.2, h.b + k * 0.35); h.er = k * 0.2; h.eg = k * 0.14; h.eb = k * 0.08; }
      }
    },
  });
}

/** Points on the statue (statue space, before pos/scale): "torch", "flame", "face", "crown", "tablet", "shoulder", "hem". */
export function statuePoint(which = "face", { raise = 1 } = {}) {
  const hd = [-4.25 - 2 * (1 - raise), 35.8 - 5 * (1 - raise), 0.85];
  switch (which) {
    case "torch": return [hd[0] - 0.05, hd[1] + 4.2, hd[2] + 0.05];
    case "flame": return [hd[0] - 0.05, hd[1] + 6.0, hd[2] + 0.05];
    case "hand": return hd;
    case "crown": return [0, 31.5, 0.3];
    case "tablet": return [3.55, 18.6, 2.6];
    case "shoulder": return [-2.6, 23.6, 1.6];
    case "hem": return [0, 1.5, 4.8];
    default: return [0, 28.4, 2.6];
  }
}

// ---------- the pedestal ----------

/**
 * The monument's base: a star-shaped fort wall (points, radius R) on the ground, a truncated-pyramid foundation, a stepped
 * granite pedestal with a band of pilasters, a cornice and a parapet. y = 0 the ground; the top at PEDESTAL_TOP.
 */
export function monumentPedestal({ pos = [0, 0, 0], scale = 1, points = 11, R = 52, id = "pedestal", seed = 3 } = {}) {
  const map = (x, y, z) => {
    let d = 1e9;
    // the fort: a star polygon extruded 0..7 m
    if (y < 8.5) {
      const ang = atan2(z, x), r = sqrt(x * x + z * z);
      const seg = (2 * PI) / points;
      const a = ((ang % seg) + seg) % seg - seg / 2;
      const star = R * (0.72 + 0.28 * (1 - abs(a) / (seg / 2)));
      const dw = (r - star) * 0.85;
      const wall = max(dw, -dw - 6);                           // a ring wall 6 m thick
      const dF = max(wall, max(y - 7, -y - 1));
      if (dF < d) { d = dF; setPart(1); }
      // the ground inside the fort
      const dG = max(dw, max(y - 1.2, -y - 1));
      if (dG < d) { d = dG; setPart(4); }
    }
    // the foundation: a truncated pyramid 7..20 m
    if (y < 21) {
      const k = clamp01((y - 7) / 13), hw = 15 - k * 3;
      const dFo = max(sdBox(x, y - 13.5, z, hw, 6.5, hw), -1e9) * 0.95;
      if (dFo < d) { d = dFo; setPart(2); }
    }
    // the pedestal 20..47 m
    if (y > 19) {
      let dP = sdBox(x, y - 25, z, 10.2, 5, 10.2);
      dP = min(dP, sdBox(x, y - 35.5, z, 9.0, 5.6, 9.0));
      dP = min(dP, sdBox(x, y - 41.8, z, 9.8, 0.8, 9.8));          // the cornice
      dP = min(dP, sdBox(x, y - 44.2, z, 8.9, 1.7, 8.9));          // the parapet
      dP = min(dP, sdBox(x, y - 46.4, z, 8.4, 0.6, 8.4));
      if (dP < d) { d = dP; setPart(3); }
    }
    return d;
  };
  return sdfObject({
    id, map, bound: [0, 14, 0, R + 6], origin: pos, scale,
    material: (h) => {
      const p = [h.lx, h.ly, h.lz];
      if (h.part === 4) { // lawn
        const v = noise3(p[0] * 0.3, 0, p[2] * 0.3, seed);
        h.r = 0.36 + 0.08 * v; h.g = 0.56 + 0.1 * v; h.b = 0.3; h.spec = 0; return;
      }
      const v = noise3(p[0] * 0.5, p[1] * 0.5, p[2] * 0.5, seed + 1);
      let c = h.part === 1 ? [0.7, 0.62, 0.52] : h.part === 2 ? [0.74, 0.72, 0.68] : [0.82, 0.76, 0.68];
      c = mixCol(c, [c[0] * 0.86, c[1] * 0.86, c[2] * 0.88], v);
      // pilasters on the pedestal's middle band, coursed blocks on the foundation and the fort
      if (h.part === 3 && p[1] > 30 && p[1] < 41) {
        const side = abs(h.nx) > abs(h.nz) ? p[2] : p[0];
        const f = ((side + 9) / 3.6) % 1;
        if (f < 0.16) c = [c[0] * 0.78, c[1] * 0.76, c[2] * 0.74];
        if (abs(side) < 2.4 && p[1] > 32 && p[1] < 39) c = [c[0] * 0.62, c[1] * 0.6, c[2] * 0.6]; // a deep recess
      } else if (h.part !== 3 || p[1] < 30) {
        if (((p[1] / 1.3) % 1) < 0.09) c = [c[0] * 0.84, c[1] * 0.82, c[2] * 0.8];
      }
      h.r = c[0]; h.g = c[1]; h.b = c[2]; h.spec = 0.06;
    },
  });
}

export const meta = [
  { name: "sdfStatue.robedStatue", tags: ["3d", "sdf", "statue", "monument", "landmark", "copper", "patina", "torch", "crown", "liberty"],
    params: { pos: "[x,y,z] soles", yaw: "rad", scale: "1 = metres", age: "0 new copper .. 0.3 dark .. 1 green", flame: "gold|copper", rays: "int", raise: "0-1", glint: "0-1", glintPos: "-1..1" },
    note: "a 46 m robed colossus with a raised torch, a tablet and a crown of rays; copper skin that weathers from penny brown to a verdigris crust in streaks" },
  { name: "sdfStatue.monumentPedestal", tags: ["3d", "sdf", "pedestal", "monument", "fort", "granite", "landmark"],
    params: { pos: "[x,y,z] ground", points: "int", R: "m" }, note: "star fort, foundation and stepped granite pedestal; top at 47 m (PEDESTAL_TOP)" },
  { name: "sdfStatue.copperSkin", tags: ["material", "copper", "patina", "verdigris", "weathering"],
    params: { age: "0-1", seed: "int", seams: "bool", recess: "0-1" }, note: "any copper surface: shiny, dark, then green streaks to a full crust; sheet seams and rivets when close" },
];
