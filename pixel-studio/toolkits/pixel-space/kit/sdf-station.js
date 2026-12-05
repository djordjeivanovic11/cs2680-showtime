// A space station for render3d (kit/sdf.js), after the shape of the International Space Station but simplified for the eye: a
// long lattice truss carrying four pairs of big gold solar wings at its ends (tilted to the Sun with `arrayTilt`), white radiator
// panels, a stack of white pressurized modules across the truss with a side pair, and under the central node a domed bay window
// (the cupola) whose windows glow with the cabin light. Plus the cupola seen from inside (`cupolaRoom`): a dome shell with six
// side windows and one round top window, white frames and handrails, so the scene's sky (kit sdf-earth earthSky) shows through
// the openings and sunlight falls through them onto whoever floats inside.
//
// Station space (metres): +x along the truss, +z along the module stack, +y up (away from the Earth); the cupola points down (-y).
// The station spans about 100 m. Options: origin, scale, R (3x3 rotation, station to world), arrayTilt (rad about x), cabin
// [r,g,b] (window glow), sunLit 0-1 (dims emission? no: scales the window glow when the station is in sunlight).
//
//   const objs = station({ origin: p, scale: 0.01, R: rotY(a), arrayTilt: 0.3 });
//   const room = cupolaRoom({ origin: [0, 0, 0], scale: 1 });   // camera inside, near [0, 0.4, 0]
//
// Pure functions: no clocks, no randomness.
import { sdfObject, sdBox, sdRoundBox, sdCylinder, sdCapsule, sdSphere, sdTorus, smin, smax, setPart, clamp01, mixCol, smoothstep } from "./sdf.js";
import { tr3, I3 } from "./sdf-assets.js";

const { abs, sqrt, min, max, sin, cos, atan2, floor, PI } = Math;

const P = { TRUSS: 1, WING: 2, MAST: 3, RAD: 4, MOD: 5, MODB: 6, NODE: 7, CUPOLA: 8, GLASS: 9, DOCK: 10, FRAME: 11, RAIL: 12, SHELL: 13, BOX: 14 };
export const STATION_COLORS = {
  truss: [0.72, 0.72, 0.7], wing: [0.96, 0.66, 0.2], wingDark: [0.55, 0.3, 0.1], mast: [0.85, 0.82, 0.75], rad: [0.95, 0.95, 0.93],
  mod: [0.93, 0.92, 0.88], modB: [0.86, 0.84, 0.78], node: [0.9, 0.9, 0.88], cupola: [0.82, 0.83, 0.85], glass: [0.06, 0.08, 0.12],
  cabin: [1.0, 0.82, 0.55], dock: [0.55, 0.55, 0.58],
};
const WING_X = [36, 45];          // wing centres along the truss (each side)
const WING_HW = 4.2;              // half width (x)
const WING_Z0 = 2.5, WING_Z1 = 33; // from the truss out
const TRUSS_Y = 4.6;

const app = (m, x, y, z) => [m[0] * x + m[1] * y + m[2] * z, m[3] * x + m[4] * y + m[5] * z, m[6] * x + m[7] * y + m[8] * z];

/** Local station parts as [distance, part] functions. */
function parts(o) {
  const tilt = o.arrayTilt || 0, ct = cos(tilt), st = sin(tilt);
  const truss = (x, y, z) => [sdBox(x, y - TRUSS_Y, z, 47, 1.25, 1.25), P.TRUSS];
  const wings = (x, y, z) => {
    // rotate about the truss line (x axis through y = TRUSS_Y)
    const yy = y - TRUSS_Y, ry = yy * ct + z * st, rz = -yy * st + z * ct;
    const ax = abs(x);
    let d = 1e9, part = P.WING;
    for (const cx of WING_X) {
      const lx = ax - cx;
      const az = abs(rz);
      const w = sdBox(lx, ry, az - (WING_Z0 + WING_Z1) / 2, WING_HW, 0.12, (WING_Z1 - WING_Z0) / 2);
      if (w < d) { d = w; part = P.WING; }
      const m = sdCapsule(lx, ry, az, 0, 0, WING_Z0 - 1, 0, 0, WING_Z1 + 0.6, 0.32);
      if (m < d) { d = m; part = P.MAST; }
    }
    // the rotary joints (a short drum where each pair meets the truss)
    for (const cx of WING_X) { const j = sdCylinder(yy, ax - cx, z, 1.5, 0.9); if (j < d) { d = j; part = P.TRUSS; } }
    return [d, part];
  };
  const radiators = (x, y, z) => {
    const ax = abs(x);
    const d = sdBox(ax - 17, y - TRUSS_Y + 7.5, z, 0.12, 6.2, 3.2);
    return [d, P.RAD];
  };
  const modules = (x, y, z) => {
    // the stack along z (sdCylinder's axis is y, so swap)
    let d = sdCylinder(x, z - 1, y, 2.15, 24), part = P.MOD;
    const segs = [[-31, -20, 1.95, P.MODB], [-20, -12, 2.05, P.MODB], [-8.5, -2.5, 2.35, P.NODE], [4, 9, 2.35, P.NODE], [22, 25.5, 1.25, P.DOCK]];
    for (const [a, b, r, p] of segs) { const s = sdCylinder(x, z - (a + b) / 2, y, r, (b - a) / 2); if (s < d) { d = s; part = p; } }
    // the side pair across the node at z = 6.5
    const side = sdCylinder(z - 6.5, x, y, 2.1, 13); if (side < d) { d = side; part = P.MOD; }
    // a stand-off up to the truss
    const st2 = sdBox(x, y - 2.8, z - 1, 0.9, 1.6, 0.9); if (st2 < d) { d = st2; part = P.TRUSS; }
    // a small pair of wings on the far module (blue-grey)
    const sw = sdBox(abs(x) - 8, y, z + 26, 5.5, 0.1, 1.6); if (sw < d) { d = sw; part = P.WING; }
    return [d, part];
  };
  const cupola = (x, y, z) => {
    // under the node at z = -5.5: a squat dome of six windows and a round one at the bottom
    const cy = -2.3, cz = -5.5;
    const lx = x, ly = y - cy, lz = z - cz;
    const r = sqrt(lx * lx + lz * lz);
    // a frustum: radius 1.6 at the node shrinking to 1.05 at the bottom (1.1 m down)
    const k = clamp01(-ly / 1.1);
    const rad = 1.6 - 0.55 * k;
    const dSide = r - rad, dCap = max(ly - 0.05, -ly - 1.1);
    const d = max(dSide * 0.9, dCap);
    let part = P.CUPOLA;
    // windows: the bottom disc and six side panes (by angle)
    if (ly < -1.0 && r < 0.8) part = P.GLASS;
    else if (ly < -0.15 && ly > -0.95) { const a = atan2(lz, lx); const s = ((a / (PI / 3)) % 1 + 1) % 1; if (abs(s - 0.5) < 0.36) part = P.GLASS; }
    return [d, part];
  };
  return { truss, wings, radiators, modules, cupola };
}

/**
 * The station as a list of sdfObjects (one per part group, tight bounds). o: origin [x,y,z], scale (world units per metre), R (3x3,
 * station to world), arrayTilt (rad), colors (overrides), cabin [r,g,b] window glow, glow 0-1, id.
 */
export function station(o = {}) {
  const C = { ...STATION_COLORS, ...(o.colors || {}) };
  const R = o.R || I3(), RT = tr3(R);
  const org = o.origin || [0, 0, 0], sc = o.scale || 1, id = o.id || "station";
  const glow = o.glow ?? 1;
  const tilt = o.arrayTilt || 0, ct = cos(tilt), st = sin(tilt);
  const P0 = parts(o);
  const material = (h) => {
    const q = app(RT, h.lx, h.ly, h.lz);
    const x = q[0], y = q[1], z = q[2];
    let c = C.mod;
    switch (h.part) {
      case P.TRUSS: {
        c = C.truss; h.spec = 0.4; h.shin = 20;
        // lattice: dark bays
        const bx = ((x / 2.5) % 1 + 1) % 1, by = (((y - TRUSS_Y) / 2.5 + 0.5) % 1 + 1) % 1;
        if (abs(bx - 0.5) < 0.3 && abs(z) < 1.2 && abs(y - TRUSS_Y) < 1.1) c = mixCol(c, [0.25, 0.24, 0.26], 0.65);
        void by;
        break;
      }
      case P.WING: {
        const yy = y - TRUSS_Y, rz = -yy * st + z * ct;
        const fx = ((x * 1.1) % 1 + 1) % 1, fz = ((rz * 0.9) % 1 + 1) % 1;
        c = C.wing;
        if (fx < 0.12 || fz < 0.1) c = C.wingDark;
        h.spec = 0.7; h.shin = 40; h.rim = 0.8;
        break;
      }
      case P.MAST: c = C.mast; h.spec = 0.5; break;
      case P.RAD: { c = C.rad; const f = ((z * 1.3) % 1 + 1) % 1; if (f < 0.12) c = mixCol(c, [0.6, 0.6, 0.62], 0.6); h.spec = 0.3; break; }
      case P.MOD: { c = C.mod; const f = ((z / 1.6) % 1 + 1) % 1; if (f < 0.07) c = mixCol(c, [0.6, 0.6, 0.6], 0.5); h.spec = 0.25; h.wrap = 0.1; break; }
      case P.MODB: { c = C.modB; const f = ((z / 1.2) % 1 + 1) % 1; if (f < 0.1) c = mixCol(c, [0.45, 0.45, 0.42], 0.5); h.spec = 0.2; break; }
      case P.NODE: c = C.node; h.spec = 0.3; break;
      case P.DOCK: c = C.dock; h.spec = 0.5; break;
      case P.CUPOLA: c = C.cupola; h.spec = 0.5; h.shin = 30; break;
      case P.GLASS: {
        c = C.glass; h.spec = 1.0; h.shin = 60;
        h.er = C.cabin[0] * 0.55 * glow; h.eg = C.cabin[1] * 0.55 * glow; h.eb = C.cabin[2] * 0.55 * glow;
        break;
      }
      default: break;
    }
    h.r = c[0]; h.g = c[1]; h.b = c[2];
  };
  const wrap = (fn) => (x, y, z) => { const q = app(RT, x, y, z); const r = fn(q[0], q[1], q[2]); setPart(r[1]); return r[0]; };
  const wc = (c) => app(R, c[0], c[1], c[2]);
  const obj = (name, fn, c, r) => sdfObject({ id: `${id}-${name}`, map: wrap(fn), bound: [...wc(c), r], origin: org, scale: sc, material, minPx: 0.4 });
  const list = [
    obj("truss", P0.truss, [0, TRUSS_Y, 0], 48),
    obj("wings", P0.wings, [0, TRUSS_Y, 0], 62),
    obj("radiators", P0.radiators, [0, TRUSS_Y - 7.5, 0], 19),
    obj("modules", P0.modules, [0, 0, -3], 30),
    obj("cupola", P0.cupola, [0, -2.8, -5.5], 2.2),
  ];
  return list;
}
/** Station-space points for labels and cameras: "cupola", "centre", "wingTip", "front". */
export function stationPoint(o = {}, which = "centre") {
  const R = o.R || I3(), org = o.origin || [0, 0, 0], sc = o.scale || 1;
  const p = which === "cupola" ? [0, -3.4, -5.5] : which === "wingTip" ? [49, TRUSS_Y, 33] : which === "front" ? [0, 0, 26] : [0, 0, 0];
  const w = app(R, p[0], p[1], p[2]);
  return [org[0] + w[0] * sc, org[1] + w[1] * sc, org[2] + w[2] * sc];
}

/**
 * The cupola from inside: a hollow dome (inner radius about 1.45 m) open at the top (into the node, +y) with a round window at the
 * bottom (-y) and six side windows, white frames with a rail round the rim. Its windows are holes, so the scene's sky shows through
 * and sunlight passes. o: origin, scale, R (room to world), colors { frame, shell, rail }, id. A body floats inside, head near y = -0.3.
 */
export function cupolaRoom(o = {}) {
  const C = { frame: [0.88, 0.88, 0.86], shell: [0.78, 0.79, 0.8], rail: [0.95, 0.85, 0.35], ...(o.colors || {}) };
  const R = o.R || I3(), RT = tr3(R);
  const org = o.origin || [0, 0, 0], sc = o.scale || 1, id = o.id || "cupola";
  // the dome: a frustum shell from radius 1.6 at y = 0 to 1.05 at y = -1.1, 0.08 thick, bottom disc
  const shellD = (x, y, z) => {
    const r = sqrt(x * x + z * z);
    const k = clamp01(-y / 1.1), rad = 1.6 - 0.55 * k;
    let d = abs(max((r - rad) * 0.9, max(y - 0.3, -y - 1.1))) - 0.05;
    let part = y > 0.22 ? P.BOX : P.SHELL;
    // the bottom window (a round hole)
    if (y < -0.9) { const hole = r - 0.72; if (-hole > d) { d = max(d, -hole); } else part = P.FRAME; }
    // the six side panes
    if (y < -0.12 && y > -0.98) {
      const a = atan2(z, x); const s = ((a / (PI / 3)) % 1 + 1) % 1;
      const across = abs(s - 0.5) * (PI / 3) * r;      // metres from the pane's centre line
      const hole = max(across - 0.5, abs(y + 0.55) - 0.36);
      d = max(d, -hole);
      if (hole > -0.06 && hole < 0.06) part = P.FRAME;
    }
    return [d, part];
  };
  const railD = (x, y, z) => {
    const d = sdTorus(x, y - 0.12, z, 1.45, 0.035);
    return [d, P.RAIL];
  };
  const material = (h) => {
    let c = C.shell;
    if (h.part === P.FRAME) { c = C.frame; h.spec = 0.4; }
    else if (h.part === P.BOX) { c = C.floor || [0.42, 0.43, 0.46]; const q = app(RT, h.lx, h.ly, h.lz); const f = (((q[0] + q[2]) * 2.2) % 1 + 1) % 1; if (f < 0.08) c = mixCol(c, [0.25, 0.25, 0.27], 0.6); h.spec = 0.2; }
    else if (h.part === P.RAIL) { c = C.rail; h.spec = 0.6; }
    else { h.spec = 0.15; const q = app(RT, h.lx, h.ly, h.lz); const f = ((atan2(q[2], q[0]) * 6 / PI) % 1 + 1) % 1; if (f < 0.04) c = mixCol(c, [0.55, 0.55, 0.56], 0.5); }
    h.r = c[0]; h.g = c[1]; h.b = c[2];
  };
  const wrap = (fn) => (x, y, z) => { const q = app(RT, x, y, z); const r = fn(q[0], q[1], q[2]); setPart(r[1]); return r[0]; };
  const wc = (c) => app(R, c[0], c[1], c[2]);
  return [
    sdfObject({ id: `${id}-shell`, map: wrap(shellD), bound: [...wc([0, -0.4, 0]), 1.9], origin: org, scale: sc, material, minPx: 0.4, ao: false }),
    sdfObject({ id: `${id}-rail`, map: wrap(railD), bound: [...wc([0, 0.12, 0]), 1.55], origin: org, scale: sc, material, minPx: 0.4 }),
  ];
}

export const meta = [
  { id: "sdf-station.station", tags: ["space", "station", "orbit", "machine", "sdf"], params: { scale: "units per metre", R: "3x3", arrayTilt: "rad", glow: "0-1" }, note: "a space station after the ISS: truss, gold solar wings, radiators, modules and a cupola with glowing windows" },
  { id: "sdf-station.cupolaRoom", tags: ["space", "station", "interior", "window", "sdf"], params: { scale: "units per metre", R: "3x3" }, note: "the domed bay window from inside: six side panes and a round bottom window as openings onto the scene's sky" },
  { id: "sdf-station.stationPoint", tags: ["space", "station"], params: { which: "cupola|centre|wingTip|front" }, note: "world points on the station for labels and cameras" },
];
