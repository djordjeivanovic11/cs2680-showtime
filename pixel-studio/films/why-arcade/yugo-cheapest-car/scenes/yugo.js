// The film's hero: a small red three-door hatchback of the mid-1980s, drawn to the Yugo GV's general shape (two doors and a hatch, an
// upright glasshouse, square lamps, black plastic bumpers, steel wheels) as a toy-proportioned cartoon, not a scale model, with no badge
// (research/ledger.md L13, "Drawn, not sourced"). Film-specific, in the style of kit/sdf-car.js: one sdfObject per part group, so the
// car can come apart (b7) with each group on its own offset: the shell, the bumpers and dashboard (the plastic), the seats, the wheels
// and the engine. The car has no face; its life is in how it moves (it bounces on its springs, squashes on a landing, leans in a
// turn, sinks when it is laughed at) and in its driver, a kit crew rig with a face behind the open windows.
//
// Car space (metres): +z forward, +x the car's left (the driver's side), y up, the wheels on y = 0, centred on the origin.
// pose = { pos [x,y,z], yaw (0 = facing +z), pitch (+ nose down), roll, bounce (m up), squash (1 = none; < 1 = flatter and wider),
//          spin (wheel angle, rad), steer (front wheels, rad), lamps 0-1, brake 0-1, paint [r,g,b], card (price card in the windscreen),
//          parts: { shell, plastic, seats, wheels, engine: [dx,dy,dz] offsets in car space, or false to leave a group out }, id }
// Pure functions: no clocks, no randomness.
import { sdfObject, sdBox, sdRoundBox, sdCylinder, sdCapsule, sdTorus, smin, smax, setPart, mixCol, clamp01 } from "../../../../toolkits/pixel-space/kit/sdf.js";
import { rotX, rotY, rotZ, mul3, tr3 } from "../../../../toolkits/pixel-space/kit/sdf-assets.js";
import { crew } from "../../../../toolkits/pixel-space/kit/sdf-crew.js";

const { abs, min, max, sqrt, sin, cos, atan2, floor } = Math;
const fract = (v) => v - floor(v);

export const PAINT = [0.86, 0.1, 0.13];          // the film's red: a cherry that leans away from the brand's orange vermilion
export const CAR = { len: 3.44, wid: 1.56, hgt: 1.42, WZ: 1.06, WX: 0.68, WR: 0.28 };   // 13-inch wheels (about 0.55 m across), the body low over them as on the GV
const { WZ, WX, WR } = CAR;
const P = { PAINT: 1, TYRE: 2, HUB: 3, BUMP: 4, DASH: 5, WHEEL: 6, SEAT: 7, ENGINE: 8, CARD: 9, FLOOR: 10, PLATE: 11 };

/** The rigid frame of a car pose: local -> world (relative to pose.pos) is M * local + [0, bounce, 0]. */
function frame(pose) {
  const M = mul3(rotY(pose.yaw || 0), mul3(rotX(pose.pitch || 0), rotZ(pose.roll || 0)));
  return { M, I: tr3(M), by: pose.bounce || 0, sq: pose.squash ?? 1 };
}
const ap = (m, x, y, z) => [m[0] * x + m[1] * y + m[2] * z, m[3] * x + m[4] * y + m[5] * z, m[6] * x + m[7] * y + m[8] * z];
/** A point of car space in the world. */
export function carPoint(pose, p) {
  const F = frame(pose), o = pose.pos || [0, 0, 0];
  const w = ap(F.M, p[0], p[1] * F.sq, p[2]);
  return [o[0] + w[0], o[1] + w[1] + F.by, o[2] + w[2]];
}

// ---- the parts, in car space ----
/** The bonnet's plane: level with the windscreen's foot at z = 0.82, falling 0.13 m per metre to the nose (no effect behind it). */
const bonnet = (y, z) => ((y - 0.88) + 0.13 * (z - 0.82)) / 1.0084;
/** The glasshouse's planes, from the GV's side view: the windscreen raked 50 degrees from upright (from its foot at z = 0.82), the hatch
 *  26 degrees, and the roof falling 4 cm a metre toward the hatch, so the car reads as a small hatchback, not a wagon. */
const screenP = (y, z) => (y - 0.88) * 0.766 + (z - 0.82) * 0.643;
const hatchP = (y, z) => (y - 0.88) * 0.438 - (z + 1.7) * 0.899;
const roofP = (y, z) => ((y - 1.42) - 0.04 * (z - 0.2)) / 1.0008;
function shellD(x, y, z) {
  let d = sdRoundBox(x, y - 0.585, z, 0.78, 0.295, 1.7, 0.07);
  d = max(d, bonnet(y, z));                                        // the bonnet slopes down to a low nose (the GV's wedge)
  let dc = sdRoundBox(x, y - 1.13, z + 0.42, 0.72, 0.29, 1.22, 0.07);
  dc = max(dc, screenP(y, z));                                    // the windscreen's rake
  dc = max(dc, hatchP(y, z));                                     // the hatch
  dc = max(dc, roofP(y, z));                                      // the roof falls a little toward the hatch
  d = smin(d, dc, 0.03);
  d = max(d, -sdBox(x, y - 0.95, z + 0.49, 0.66, 0.4, 0.91));     // the cabin is hollow
  d = max(d, -sdBox(x, y - 1.13, z - 0.65, 0.6, 0.2, 0.35));      // windscreen
  d = max(d, -sdBox(x, y - 1.13, z + 0.08, 2, 0.2, 0.34));        // door windows (wound down), behind the A-pillar; the rear glass is painted
  for (const sz of [WZ, -WZ]) d = max(d, -max(sqrt((z - sz) ** 2 + (y - WR) ** 2) - WR - 0.07, 0.48 - abs(x)));   // wheel arches
  return d;
}
function plasticD(x, y, z) {
  let d = sdRoundBox(x, y - 0.43, z - 1.72, 0.81, 0.09, 0.12, 0.05), pid = P.BUMP;
  const dr = sdRoundBox(x, y - 0.43, z + 1.72, 0.81, 0.09, 0.12, 0.05); if (dr < d) d = dr;
  const dd = sdRoundBox(x, y - 0.84, z - 0.52, 0.64, 0.085, 0.1, 0.03); if (dd < d) { d = dd; pid = P.DASH; }
  // the steering wheel, on the left
  const sy = y - 0.9, sz = z - 0.36;
  const ca = 0.42, c = cos(ca), s = sin(ca);
  const dw = min(sdTorus(x - 0.34, sy * s + sz * c, sy * c - sz * s, 0.12, 0.02), sdCapsule(x, y, z, 0.34, 0.9, 0.36, 0.34, 0.82, 0.5, 0.02));
  if (dw < d) { d = dw; pid = P.WHEEL; }
  setPart(pid);
  return d;
}
function seatsD(x, y, z) {
  const ax = abs(x) - 0.34;
  let d = sdRoundBox(ax, y - 0.6, z + 0.02, 0.24, 0.07, 0.25, 0.05);
  const by = y - 0.6, bz = z + 0.3, c = cos(0.2), s = sin(0.2);
  const ry = c * by - s * bz, rz = s * by + c * bz;
  d = min(d, sdRoundBox(ax, ry - 0.3, rz, 0.23, 0.3, 0.06, 0.05));
  d = min(d, sdRoundBox(ax, ry - 0.66, rz, 0.13, 0.07, 0.05, 0.04));
  // the rear bench
  d = min(d, sdRoundBox(x, y - 0.6, z + 1.0, 0.6, 0.07, 0.22, 0.05));
  d = min(d, sdRoundBox(x, y - 0.88, z + 1.24, 0.6, 0.24, 0.06, 0.05));
  setPart(P.SEAT);
  return d;
}
function engineD(x, y, z) {
  let d = sdRoundBox(x, y - 0.6, z - 1.2, 0.34, 0.17, 0.22, 0.04);
  d = min(d, sdRoundBox(x - 0.04, y - 0.82, z - 1.2, 0.26, 0.06, 0.14, 0.03));
  d = min(d, sdCylinder(x + 0.42, y - 0.62, z - 1.2, 0.13, 0.05));
  d = min(d, sdCapsule(x, y, z, -0.3, 0.6, 1.02, -0.3, 0.52, 0.5, 0.035));
  setPart(P.ENGINE);
  return d;
}

/**
 * The car as a list of sdfObjects (shell, plastic, seats, four wheels, engine). pose.parts gives each group an offset in car space
 * (the car taken apart) or false to leave it out; the engine is left out unless it has an offset.
 */
export function yugo(pose = {}) {
  const F = frame(pose), o = pose.pos || [0, 0, 0], id = pose.id || "yugo";
  const paint = pose.paint || PAINT, lamps = pose.lamps ?? 0.5, brake = pose.brake || 0, spin = pose.spin || 0, steer = pose.steer || 0;
  const parts = { shell: [0, 0, 0], plastic: [0, 0, 0], seats: [0, 0, 0], wheels: [0, 0, 0], engine: false, ...(pose.parts || {}) };
  const sq = F.sq, isq = 1 / sqrt(sq), dk = min(sq, isq);
  // world (relative to pos) -> car space, squash undone
  const L = { x: 0, y: 0, z: 0 };
  const toLocal = (x, y, z) => { const v = ap(F.I, x, y - F.by, z); L.x = v[0] / isq; L.y = v[1] / sq; L.z = v[2] / isq; };
  const out = [];
  const obj = (name, dist, off, bound, material, extra = {}) => {
    const c = ap(F.M, (bound[0] + off[0]) * isq, (bound[1] + off[1]) * sq, (bound[2] + off[2]) * isq);
    out.push(sdfObject({
      id: `${id}-${name}`, origin: o, bound: [c[0], c[1] + F.by, c[2], bound[3] * max(isq, sq) * 1.02], minPx: 0.4,
      map: (x, y, z) => { toLocal(x, y, z); return dist(L.x - off[0], L.y - off[1], L.z - off[2]) * dk; },
      material: (h) => { toLocal(h.lx, h.ly, h.lz); const n = ap(F.I, h.nx, h.ny, h.nz); material(h, L.x - off[0], L.y - off[1], L.z - off[2], n); },
      ...extra,
    }));
  };
  const set = (h, c) => { h.r = c[0]; h.g = c[1]; h.b = c[2]; };
  if (parts.shell) obj("shell", (x, y, z) => { setPart(P.PAINT); return shellD(x, y, z); }, parts.shell, [0, 0.8, 0, 2.0], (h, x, y, z, n) => {
    let c = paint; h.spec = 0.9; h.shin = 36; h.rim = 0.8;
    const ax = abs(x);
    const inside = ax < 0.655 && y > 0.5 && y < 1.36 && z > -1.42 && z < 0.44;
    const glass = y > 0.95 && y < 1.31 && ((ax > 0.69 && z > -1.3 && z < -0.42) || (z < -1.45 && ax < 0.56));
    if (inside) { c = y < 0.6 ? [0.14, 0.09, 0.09] : [0.24, 0.1, 0.1]; h.spec = 0; h.ao = 0.4; }
    else if (glass) { const r = fract((z + y * 0.8 + ax) / 0.9); c = r < 0.14 ? [0.74, 0.9, 0.9] : r < 0.2 ? [0.42, 0.62, 0.64] : [0.13, 0.26, 0.3]; h.spec = 1.3; h.shin = 50; }
    else if (y > 1.3 && n[1] > 0.85) c = mixCol(paint, [1, 0.9, 0.86], 0.14);                     // the roof catches the sky
    else if (y < 0.36) { c = [0.13, 0.1, 0.1]; h.spec = 0.1; }                                     // sills
    else if (z > 1.66) {
      // the nose: square lamps, a slatted grille between them, amber corners
      if (y > 0.535 && y < 0.71) {
        if (ax > 0.4 && ax < 0.66) { c = [1, 0.96, 0.82]; h.er = 0.25 + 0.6 * lamps; h.eg = 0.23 + 0.55 * lamps; h.eb = 0.16 + 0.36 * lamps; h.spec = 1.2; if (abs(ax - 0.53) > 0.105 || abs(y - 0.622) > 0.07) { c = [0.75, 0.74, 0.7]; h.er = h.eg = h.eb = 0; } }
        else if (ax >= 0.66) { c = [1, 0.62, 0.12]; h.er = 0.25; h.eg = 0.12; }
        else { c = fract((y - 0.535) / 0.04) < 0.45 ? [0.1, 0.08, 0.08] : [0.26, 0.2, 0.2]; h.spec = 0.2; }
      }
    } else if (z < -1.62 && y > 0.6 && y < 0.82 && ax > 0.4) {
      // tail lamps: red, an amber strip, a white one
      c = ax > 0.62 ? [1, 0.6, 0.12] : ax < 0.46 ? [0.95, 0.93, 0.88] : [0.88, 0.1, 0.08];
      h.er = (ax > 0.62 || ax < 0.46 ? 0.1 : 0.2 + 0.8 * brake); h.eg = 0.03; h.spec = 1;
    } else if (ax > 0.74) {
      // the flanks: a black rub strip, door seams, a handle
      if (y > 0.56 && y < 0.615) { c = [0.1, 0.08, 0.08]; h.spec = 0.2; }
      else if (y > 0.4 && y < 0.92 && (abs(z - 0.56) < 0.012 || abs(z + 0.4) < 0.012)) c = mixCol(paint, [0.12, 0.02, 0.03], 0.75);
      else if (abs(y - 0.8) < 0.022 && z > -0.34 && z < -0.18) { c = [0.1, 0.08, 0.08]; h.spec = 0.4; }
    }
    // window rubbers: a dark line round each opening
    if (!inside && y > 0.9 && y < 1.36) {
      const edge = (v, a, b) => min(abs(v - a), abs(v - b));
      const side = ax > 0.7 && (edge(y, 0.93, 1.33) < 0.016 || edge(z, -0.42, 0.26) < 0.016 || edge(z, -1.3, -0.42) < 0.016);
      if (side) { c = [0.1, 0.07, 0.07]; h.spec = 0.2; }
    }
    set(h, c);
  });
  if (parts.plastic) obj("plastic", plasticD, parts.plastic, [0, 0.66, 0, 1.95], (h, x, y, z) => {
    let c = [0.14, 0.12, 0.13]; h.spec = 0.35; h.shin = 18; h.rim = 0.9;
    if (h.part === P.BUMP) {
      if (abs(x) < 0.2 && abs(y - 0.43) < 0.05 && abs(z) > 1.8) { c = [0.96, 0.93, 0.82]; h.spec = 0.1; }       // number plates
      else if (y > 0.49) c = [0.22, 0.19, 0.2];
      else if (z > 1.75 && abs(abs(x) - 0.55) < 0.1 && abs(y - 0.43) < 0.03) { c = [1, 0.6, 0.12]; h.er = 0.2; h.eg = 0.1; }   // the US bumper's amber lamps
    } else if (h.part === P.DASH) c = [0.2, 0.15, 0.14];
    set(h, c);
  });
  if (parts.plastic && pose.card) obj("card", (x, y, z) => { setPart(P.CARD); return sdBox(x + 0.34, y - 1.05, z - 0.6, 0.13, 0.095, 0.012); }, parts.plastic, [-0.34, 1.05, 0.6, 0.2], (h, x, y) => {
    let c = [1, 0.98, 0.9]; h.er = 0.12; h.eg = 0.12; h.eb = 0.1;
    if (abs(y - 1.04) < 0.025 && abs(x + 0.34) < 0.09) c = [0.14, 0.1, 0.1];
    set(h, c);
  }, { castShadow: false });
  if (parts.seats) obj("seats", seatsD, parts.seats, [0, 0.8, -0.5, 1.05], (h, x, y, z) => {
    let c = [0.74, 0.56, 0.36]; h.wrap = 0.25; h.spec = 0.05;
    if (abs(fract((x + 0.02) / 0.09) - 0.5) > 0.42) c = [0.52, 0.36, 0.22];              // stitched channels
    if (y < 0.56) c = [0.42, 0.3, 0.18];
    set(h, c);
  });
  if (parts.wheels) {
    for (const [i, sz] of [[0, WZ], [1, -WZ]]) for (const [j, sx] of [[0, WX], [1, -WX]]) {
      const st = sz > 0 ? steer : 0, cs = cos(st), sn = sin(st);
      const w = (x, y, z) => { const dx = x - sx, dz = z - sz; const rx = dx * cs - dz * sn, rz = dx * sn + dz * cs; return [rx, y - WR, rz]; };
      obj(`wheel${i}${j}`, (x, y, z) => { const q = w(x, y, z); setPart(P.TYRE); return sdCylinder(q[2], q[0], q[1], WR, 0.1) - 0.012; }, parts.wheels, [sx, WR, sz, 0.36], (h, x, y, z) => {
        const q = w(x, y, z), rr = sqrt(q[1] * q[1] + q[2] * q[2]);
        let c = [0.11, 0.1, 0.11]; h.spec = 0.1; h.rim = 0.6;
        if (abs(q[0]) > 0.08 && rr < 0.2) {
          c = [0.84, 0.82, 0.78]; h.spec = 0.9;
          const a = atan2(q[1], q[2]) + spin;
          if (rr > 0.07 && rr < 0.16 && abs(sin(a * 2)) < 0.34) c = [0.24, 0.21, 0.22];
          if (rr < 0.05) c = [0.5, 0.47, 0.46];
        } else if (abs(q[0]) > 0.08 && rr < 0.22) c = [0.3, 0.28, 0.28];
        set(h, c);
      });
    }
  }
  if (parts.engine) obj("engine", engineD, parts.engine, [0, 0.65, 1.0, 0.75], (h, x, y) => {
    let c = [0.6, 0.6, 0.62]; h.spec = 0.8; h.shin = 30;
    if (y > 0.77) c = [0.22, 0.2, 0.22]; else if (x < -0.37) c = [0.82, 0.66, 0.3];
    set(h, c);
  });
  return out;
}

/** The driver's look: a 1985 buyer in a mustard jumper (no hard hat, no vest). */
export const DRIVER = { skin: [0.95, 0.74, 0.58], hair: [0.3, 0.16, 0.08], hat: null, vest: null, band: null, shirt: [0.95, 0.72, 0.2], pants: [0.2, 0.22, 0.34], boots: [0.2, 0.14, 0.1], iris: [0.2, 0.34, 0.5], hairStyle: "crop", beard: false, cheek: true };
/** A driver for the car pose (a kit crew rig, sitting on the left seat). face: { mood, mouth, blink, look }, head: { yaw, pitch, tilt }. */
export function driver(pose, { face = {}, head = {}, look = DRIVER, arms = null, id = "driver" } = {}) {
  const p = carPoint(pose, [0.34, 0.28, -0.14]);
  const o = crew({
    pos: p, yaw: pose.yaw || 0, scale: 0.74, sit: 1, look,
    head: { yaw: 0, pitch: 0, tilt: 0, ...head },
    face: { mood: "happy", mouth: "grin", open: 0.4, blink: 0, look: [0, 0], ...face },
    arms: arms || { l: { raise: 1.15, swing: 0.1, bend: 0.5, hand: "fist" }, r: { raise: 1.15, swing: 0.1, bend: 0.5, hand: "fist" } },
  });
  o.id = id;
  return o;
}

/**
 * A simplified car for crowds (b4, b5): body, cabin and wheels in one distance, in car space, about 3.4 m long. Used by the dock's
 * field of cars through domain repetition (scenes/common.js carField).
 */
export function lodCarD(x, y, z) {
  let d = sdRoundBox(x, y - 0.585, z, 0.78, 0.295, 1.7, 0.08);
  d = max(d, bonnet(y, z));
  let dc = sdRoundBox(x, y - 1.13, z + 0.42, 0.72, 0.29, 1.22, 0.08);
  dc = max(dc, screenP(y, z)); dc = max(dc, hatchP(y, z)); dc = max(dc, roofP(y, z));
  d = min(d, dc);
  const az = abs(z) - WZ;
  const dw = max(sqrt(az * az + (y - WR) ** 2) - WR, abs(abs(x) - WX) - 0.11);
  if (dw < d) { setPart(2); return dw; }
  setPart(1);
  return d;
}
/** Paints lodCarD's surface in car space: windows as dark glass, lamps, bumpers. */
export function lodCarPaint(h, x, y, z, paint) {
  let c = paint; h.spec = 0.8; h.shin = 30;
  const ax = abs(x);
  if (h.part === 2) { c = [0.11, 0.1, 0.11]; h.spec = 0.1; if (sqrt((abs(z) - WZ) ** 2 + (y - WR) ** 2) < 0.18 && ax > 0.74) c = [0.8, 0.78, 0.74]; }
  else if (y > 0.93 && y < 1.3 && (ax > 0.7 || z > 0.2 || z < -1.5)) {
    c = [0.2, 0.3, 0.34]; h.spec = 1.3; h.shin = 50;
    if (ax > 0.7 && abs(z + 0.36) < 0.05) c = paint;
  } else if (y < 0.52 && abs(z) > 1.6) { c = [0.14, 0.12, 0.13]; h.spec = 0.3; }
  else if (z > 1.66 && y > 0.535 && y < 0.71) c = ax > 0.4 ? [1, 0.96, 0.82] : [0.16, 0.12, 0.12];
  else if (z < -1.62 && y > 0.6 && y < 0.82 && ax > 0.4) c = [0.8, 0.1, 0.08];
  else if (y < 0.36) c = [0.13, 0.1, 0.1];
  else if (y > 1.33) c = mixCol(paint, [1, 0.9, 0.86], 0.14);
  h.r = c[0]; h.g = c[1]; h.b = c[2];
}
void smax; void clamp01;
