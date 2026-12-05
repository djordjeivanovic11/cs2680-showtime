// An early glass airliner cockpit for the SDF renderer (kit/sdf.js), about a 1982-85 Boeing 757/767 flight deck, with the power
// out or on: six CRT displays (per pilot an attitude display above a map display, two engine/alert displays stacked in the
// centre), a column of battery standby dials beside them (artificial horizon, airspeed, altimeter with a needle that can
// unwind), a magnetic standby compass high on the glare shield against the windscreen, the mode-control strip on the glare
// shield's face, a centre pedestal with two thrust levers and two flight-management keypads, two control columns with
// Boeing-style yokes, two seats seen from behind (optional dark pilot silhouettes, no faces, no hands), an overhead panel with
// switch rows and a block of three fuel quantity windows (blank or lit), and the windscreen frame with six panes over a
// shallow V. Off, a CRT is glossy dark grey-green glass that catches the sky and the sun; nothing is written on any screen.
//
// Cockpit space (metres): origin on the floor midway between the seats, +y up, +z forward (the windscreen), +x toward the
// captain (left seat: kit/sdf.js cameras show +x on the left when looking along +z). Seats at x = +0.55 (captain) and -0.55; the main panel's face is about z = 1.12, y 0.72-1.24;
// the windscreen's lower edge about y = 1.35. A camera behind the seats: { pos: [0, 1.55, -1.9], target: [0, 1.05, 1.2], fov: 44 }.
//   glassCockpit({ pos, scale, yaw, t, seed, power, screens, alt, asi, bank, fuel, pilots, levers, glow, id })
// power 0-1 lights the CRTs (blank green-grey glow, still no symbols); screens: "blank" (default) | "glow"; alt (feet) drives
// the standby altimeter's needle (one turn per 1,000 ft) and drum shade; asi (knots) the airspeed needle; bank (rad) the
// standby horizon; fuel: "blank" (default) | "lit" for the overhead fuel windows; t (s) swings the compass card and trembles
// the needles a little. The light (scene.light) should come from ahead through the windscreen for the raking evening look.
// Pure function of its arguments: no clocks, no randomness (integer hashes only).

import { sdfObject, sdBox, sdRoundBox, sdCapsule, sdCylinder, sdEllipsoid, sdSphere, smin, setPart, clamp01, mixCol, hash3 } from "./sdf.js";

const { abs, min, max, sqrt, sin, cos, atan2, PI } = Math;

/** Layout constants (metres, cockpit space). */
export const COCKPIT = {
  seatX: 0.55, panelZ: 1.12, panelY0: 0.72, panelY1: 1.24, panelTilt: 0.26, shieldY: 1.3, shieldZ1: 1.5, screenY: 1.35,
  crt: 0.165, crtY: [1.08, 0.88], eicasY: [1.08, 0.88], standbyX: 0.22, overheadY: 1.78,
};
const C = COCKPIT;
/** The overhead fuel quantity block: three gauge cases (centres x, station z, half width, half depth, bezel lip; metres). */
export const FUEL_BLOCK = { xs: [0.19, 0, -0.19], z: 0.6, hw: 0.082, hd: 0.068, lip: 0.016 };
const FUEL = FUEL_BLOCK;
const PT = { PANEL: 1, CRT: 2, SHIELD: 3, DIAL: 4, PED: 5, LEVER: 6, YOKE: 7, SEAT: 8, SHELL: 9, OVER: 10, FUEL: 11, PILOT: 12, CDU: 13, COMPASS: 14, BEZEL: 15 };

// panel plane: a point (x, y) on the panel face maps to z = panelZ + (y - panelY0) * tilt (the panel leans back)
const panelZAt = (y) => C.panelZ + (y - C.panelY0) * C.panelTilt;
const CRTS = [
  [C.seatX + 0.02, C.crtY[0]], [C.seatX + 0.02, C.crtY[1]],        // captain (+x): attitude over map
  [-C.seatX - 0.02, C.crtY[0]], [-C.seatX - 0.02, C.crtY[1]],      // first officer
  [0, C.eicasY[0]], [0, C.eicasY[1]],                                // engine and alert displays, centre
];
const DIALS = [
  { kind: "horizon", x: C.standbyX, y: 1.1, r: 0.042 },
  { kind: "asi", x: C.standbyX + 0.005, y: 0.98, r: 0.036 },
  { kind: "alt", x: C.standbyX + 0.005, y: 0.875, r: 0.036 },
];

export function glassCockpit(o = {}) {
  const opts = { t: 0, seed: 3, power: 0, screens: "blank", alt: 35000, asi: 220, bank: 0, fuel: "blank", pilots: false, levers: 0, glow: 0, ...o };
  const t = opts.t;
  const yaw = opts.yaw || 0, cy = cos(yaw), sy = sin(yaw);
  const tremble = 0.006 * sin(t * 23.0) * sin(t * 7.3 + 1);
  const altA = ((opts.alt / 1000) % 1) * 2 * PI + tremble;
  const asiA = clamp01((opts.asi - 60) / 360) * 1.8 * PI + tremble;
  const card = 0.6 * sin(t * 0.9) + 0.35 * sin(t * 2.3 + 1.7);      // the compass card swings: unreadable
  const levers = clamp01(opts.levers);

  // a box on the tilted panel face (centre x, y on the panel; half sizes; depth out of the face)
  const onPanel = (X, Y, Z, cx, cyy, hx, hy, depth, inset = 0) => {
    const zf = panelZAt(cyy);
    // rotate into panel frame: v along the panel's up direction, n out of the face (toward the crew, -z)
    const ct = 1 / sqrt(1 + C.panelTilt * C.panelTilt), st = C.panelTilt * ct;
    const dy = Y - cyy, dz = Z - zf;
    const v = dy * ct + dz * st, n = -(dz * ct - dy * st);   // n > 0 in front of the face
    return sdBox(X - cx, v, n - depth * 0.5 + inset, hx, hy, depth * 0.5);
  };

  const map = (x, y, z) => {
    const X = x * cy - z * sy, Z = x * sy + z * cy, Y = y;
    let d = 1e9, pid = PT.PANEL;
    // main panel: a slab leaning back, with a knee cut-out under it
    const ct = 1 / sqrt(1 + C.panelTilt * C.panelTilt), st = C.panelTilt * ct;
    const pz = Z - panelZAt(Y);
    let dp = max(-pz * ct, pz * ct - 0.35, abs(X) - 1.12, C.panelY0 - 0.12 - Y, Y - C.shieldY);
    d = dp;
    // CRT recesses (glass sits 0.012 m behind the bezel face) and bezels
    for (const [cx, cyy] of CRTS) {
      const rec = onPanel(X, Y, Z, cx, cyy, C.crt * 0.5, C.crt * 0.5, 0.05, 0.03);
      d = max(d, -rec);
      const bz = onPanel(X, Y, Z, cx, cyy, C.crt * 0.5 + 0.02, C.crt * 0.5 + 0.02, 0.012);
      const bez = max(bz, -onPanel(X, Y, Z, cx, cyy, C.crt * 0.5, C.crt * 0.5, 0.12, 0.06));
      if (bez < d) { d = bez; pid = PT.BEZEL; }
    }
    // standby dials: round bosses
    for (const k of DIALS) {
      const db = max(onPanel(X, Y, Z, k.x, k.y, k.r + 0.012, k.r + 0.012, 0.018), sqrt((X - k.x) ** 2 + (Y - k.y) ** 2 * 1.0) - k.r - 0.012);
      if (db < d) { d = db; pid = PT.DIAL; }
    }
    // glare shield: a black hood over the panel, its face carrying the mode-control strip
    const ds = sdRoundBox(X, Y - C.shieldY - 0.03, Z - (panelZAt(C.shieldY) + C.shieldZ1) * 0.5 + 0.06, 1.12, 0.06, (C.shieldZ1 - panelZAt(C.shieldY)) * 0.5 + 0.08, 0.03);
    if (ds < d) { d = ds; pid = PT.SHIELD; }
    // the standby compass: a little box on top of the glare shield against the windscreen
    const dc = sdRoundBox(X - 0.0, Y - C.shieldY - 0.135, Z - C.shieldZ1 + 0.12, 0.05, 0.045, 0.045, 0.012);
    if (dc < d) { d = dc; pid = PT.COMPASS; }
    // centre pedestal with two thrust levers and two keypads on its forward slope
    const dped = max(sdBox(X, Y - 0.36, Z - 0.62, 0.2, 0.36, 0.45), (Y - 0.72) + (Z - 0.2) * -0.18);
    if (dped < d) { d = dped; pid = PT.PED; }
    for (const lx of [-0.05, 0.05]) {
      const a = -0.5 + levers * 0.9, px = lx, py = 0.62, pzz = 0.62;
      const hx = py + cos(a) * 0.22, hz = pzz + sin(a) * 0.22;
      const dl = min(sdCapsule(X, Y, Z, px, py, pzz, px, hx, hz, 0.01), sdCapsule(X, Y, Z, px - 0.03, hx, hz, px + 0.03, hx, hz, 0.022));
      if (dl < d) { d = dl; pid = PT.LEVER; }
    }
    for (const kx of [-0.13, 0.13]) {
      const dk = sdBox(X - kx, Y - 0.62, Z - 0.92, 0.065, 0.02, 0.1);
      if (dk < d) { d = dk; pid = PT.CDU; }
    }
    // control columns and yokes (a bar with two grips, no hands)
    for (const s of [-1, 1]) {
      const yx = s * C.seatX;
      let dy = sdCapsule(X, Y, Z, yx, 0.05, 0.86, yx, 0.78, 0.74, 0.03);
      dy = min(dy, sdCapsule(X, Y, Z, yx - 0.15, 0.8, 0.72, yx + 0.15, 0.8, 0.72, 0.018));
      for (const gx of [-0.15, 0.15]) dy = min(dy, sdCapsule(X, Y, Z, yx + gx, 0.8, 0.72, yx + gx * 1.15, 0.9, 0.71, 0.02));
      dy = min(dy, sdBox(X - yx, Y - 0.82, Z - 0.73, 0.04, 0.035, 0.02));
      if (dy < d) { d = dy; pid = PT.YOKE; }
      // seat: pan, back, headrest, armrests
      let dse = sdRoundBox(X - yx, Y - 0.48, Z + 0.02, 0.24, 0.06, 0.24, 0.03);
      dse = min(dse, sdRoundBox(X - yx, Y - 0.95 - (Z + 0.3) * 0, Z + 0.3 + (Y - 0.95) * 0.12, 0.24, 0.42, 0.06, 0.04));
      dse = min(dse, sdRoundBox(X - yx, Y - 1.43, Z + 0.36, 0.14, 0.08, 0.05, 0.03));
      for (const ax of [-0.27, 0.27]) dse = min(dse, sdRoundBox(X - yx - ax, Y - 0.7, Z + 0.02, 0.03, 0.025, 0.2, 0.012));
      dse = min(dse, sdCapsule(X, Y, Z, yx, 0, -0.02, yx, 0.42, -0.02, 0.05));
      if (dse < d) { d = dse; pid = PT.SEAT; }
      // pilot silhouettes: head and shoulders above the seat back, seen from behind only
      if (opts.pilots) {
        let dpl = sdEllipsoid(X - yx, Y - 1.58, Z + 0.22, 0.095, 0.115, 0.105);
        dpl = smin(dpl, sdRoundBox(X - yx, Y - 1.3, Z + 0.18, 0.22, 0.14, 0.11, 0.08), 0.05);
        if (dpl < d) { d = dpl; pid = PT.PILOT; }
      }
    }
    // the shell: side walls, floor, the windscreen frame with six panes, a sloped roof with the overhead panel
    const shellIn = sdEllipsoid(X, Y - 1.0, Z + 0.2, 1.32, 1.05, 2.15);
    let dsh = max(-shellIn, shellIn - 0.06, -Y - 0.02, Z - 2.1, -Z - 1.6);
    // window openings
    const win = windows(X, Y, Z);
    dsh = max(dsh, -win);
    if (dsh < d) { d = dsh; pid = PT.SHELL; }
    const dfl = sdBox(X, Y + 0.02, Z - 0.2, 1.2, 0.02, 1.8);
    if (dfl < d) { d = dfl; pid = PT.SHELL; }
    // overhead panel: a slab under the roof, sloping down toward the windscreen
    const ov = sdBox(X, (Y - C.overheadY) + (Z - 0.5) * 0.28, Z - 0.45, 0.62, 0.035, 0.55);
    if (ov < d) { d = ov; pid = PT.OVER; }
    // the fuel quantity block: three gauge cases standing proud of the overhead's underside, each a deep bezel round a recessed
    // glass face (solid relief, so the raking light catches the bezel lips; 2026-11-19, gimli-glider)
    const Ys = Y + (Z - 0.5) * 0.28 - C.overheadY + 0.035;          // 0 on the overhead's underside, negative below it
    if (Ys > -0.08 && abs(Z - FUEL.z) < 0.12 && abs(X) < 0.34) {
      for (const cx of FUEL.xs) {
        let dfc = sdRoundBox(X - cx, Ys + 0.022, Z - FUEL.z, FUEL.hw, 0.024, FUEL.hd, 0.012);
        dfc = max(dfc, -sdBox(X - cx, Ys + 0.034, Z - FUEL.z, FUEL.hw - FUEL.lip, 0.016, FUEL.hd - FUEL.lip));
        if (dfc < d) { d = dfc; pid = PT.FUEL; }
      }
    }
    setPart(pid);
    return d;
  };

  /** Distance to the nearest window opening (negative inside one): six panes over a shallow V. */
  function windows(X, Y, Z) {
    const ax = abs(X);
    let w = 1e9;
    // front pair: on the forward slope, separated by the centre post, the lower edge dipping toward the centre
    if (Z > 1.35) {
      const low = 1.36 - 0.05 * (1 - clamp01(ax / 0.6));
      w = min(w, max(low - Y, Y - 1.78, 0.035 - ax, ax - 0.6, 1.35 - Z));
    }
    // sliding side windows and small rear side windows (on the side walls)
    if (ax > 0.75) {
      w = min(w, max(1.38 - Y, Y - 1.74, 0.62 - Z, Z - 1.22, 0.75 - ax));
      w = min(w, max(1.42 - Y, Y - 1.68, 0.05 - Z, Z - 0.5, 0.75 - ax));
    }
    return w;
  }

  const ref = [0.98, 0.78, 0.46];   // the evening sky, caught in the glass
  const material = (h) => {
    const X = h.lx * cy + h.lz * sy, Z = -h.lx * sy + h.lz * cy, Y = h.ly;
    const p = h.part;
    let c = [0.27, 0.27, 0.28];
    h.spec = 0.2; h.shin = 20; h.rim = 0.8;
    if (p === PT.PANEL) {
      c = [0.34, 0.33, 0.33];
      // engraved panel lines and a few small switch caps
      const gx = X * 9, gy = Y * 14;
      if (abs(gx - Math.round(gx)) < 0.03 && Y < 1.2 && abs(X) > 0.72) c = [0.27, 0.27, 0.27];
      const hh = hash3(Math.floor(X * 30), Math.floor(Y * 30), 7, opts.seed);
      if (hh > 0.93 && abs(X) > 0.75) c = [0.55, 0.54, 0.5];
    } else if (p === PT.BEZEL) { c = [0.18, 0.18, 0.19]; h.spec = 0.3; }
    else if (p === PT.CRT || p === PT.PANEL) { c = [0.06, 0.08, 0.07]; }
    else if (p === PT.SHIELD) {
      c = [0.07, 0.065, 0.06]; h.spec = 0.15;
      // the mode-control strip on the shield's face
      if (Y < C.shieldY + 0.02 && Y > C.shieldY - 0.03 && abs(X) < 0.75) c = [0.3, 0.3, 0.31];
    } else if (p === PT.COMPASS) {
      c = [0.12, 0.11, 0.1];
      const v = (X - 0.0) * 40 + card;
      if (Z < C.shieldZ1 - 0.16 && abs(Y - C.shieldY - 0.14) < 0.025) c = (Math.floor(v) & 1) ? [0.85, 0.82, 0.72] : [0.2, 0.18, 0.15];
    } else if (p === PT.DIAL) {
      c = [0.05, 0.05, 0.05]; h.spec = 0.9; h.shin = 60;
      for (const k of DIALS) {
        const dx = X - k.x, dy = Y - k.y, rr = sqrt(dx * dx + dy * dy);
        if (rr > k.r + 0.03) continue;
        if (rr > k.r) { c = [0.2, 0.2, 0.21]; continue; }
        const a = atan2(dx, dy);
        if (k.kind === "horizon") {
          const yy = dy * cos(opts.bank) + dx * sin(opts.bank);
          c = yy > 0 ? [0.25, 0.42, 0.62] : [0.42, 0.28, 0.15];
          if (abs(yy) < 0.002) c = [0.9, 0.88, 0.8];
          if (abs(dy + 0.004) < 0.003 && abs(dx) > 0.008 && abs(dx) < 0.028) c = [0.95, 0.75, 0.2];
        } else {
          // tick ring and one needle
          const ticks = abs(((a / (2 * PI)) * 10 % 1 + 1) % 1 - 0.5) > 0.42 && rr > k.r * 0.78;
          if (ticks) c = [0.85, 0.84, 0.78];
          const na = k.kind === "alt" ? altA : asiA;
          const da = abs(((a - na) / (2 * PI) % 1 + 1.5) % 1 - 0.5) * 2 * PI;
          if (da * rr < 0.0035 && rr < k.r * 0.85) c = [0.95, 0.93, 0.85];
          if (rr < 0.006) c = [0.3, 0.3, 0.3];
        }
      }
    } else if (p === PT.PED) {
      c = [0.3, 0.3, 0.3];
      if (abs(((Z * 14) % 1) - 0.5) > 0.46 && Y > 0.6) c = [0.17, 0.17, 0.18];
    } else if (p === PT.LEVER) { c = [0.62, 0.62, 0.6]; h.spec = 0.8; }
    else if (p === PT.CDU) {
      c = [0.16, 0.16, 0.17];
      // a blank little screen at the forward end and a grid of keys
      const kx = (X + 0.2) * 70, kz = Z * 70;
      if (Z > 0.95) c = [0.05, 0.07, 0.06];
      else if (abs(kx - Math.round(kx)) < 0.3 && abs(kz - Math.round(kz)) < 0.3) c = [0.5, 0.5, 0.48];
    } else if (p === PT.YOKE) { c = [0.13, 0.12, 0.12]; h.spec = 0.5; if (abs(Y - 0.82) < 0.04 && abs(Z - 0.73) < 0.03) c = [0.55, 0.52, 0.45]; }
    else if (p === PT.SEAT) { c = [0.2, 0.17, 0.15]; h.spec = 0.25; }
    else if (p === PT.PILOT) { c = [0.08, 0.07, 0.07]; h.spec = 0.05; h.rim = 1.5; }
    else if (p === PT.SHELL) { c = [0.46, 0.44, 0.4]; if (Y < 0.02) c = [0.18, 0.17, 0.16]; }
    else if (p === PT.OVER) {
      // the overhead panel: warm grey, lit by the low sun raking in through the windscreen (stronger toward the front), with rows
      // of switch caps and small backlit legends (unreadable, no text) that stay lit: the live neighbours of the dead fuel block
      const rake = clamp01((Z - 0.0) / 1.0) * (opts.overheadLight ?? 0);
      c = mixCol([0.36, 0.34, 0.32], [0.62, 0.55, 0.46], rake);
      h.bandBias = 0.3 * rake;
      const sx = X * 22, sz = Z * 12;
      if (abs(sx - Math.round(sx)) < 0.1 && abs(sz - Math.round(sz)) < 0.08 && abs(X) > 0.32) c = [0.7, 0.66, 0.58];
      const lx = X * 9, lz = Z * 7;
      if (abs(X) > 0.34 && abs(lx - Math.round(lx)) < 0.22 && abs(lz - Math.round(lz) - 0.25) < 0.07 && hash3(Math.round(lx), Math.round(lz), 5, opts.seed) > 0.4) {
        c = [1.0, 0.72, 0.3]; h.er = 0.5; h.eg = 0.28; h.eb = 0.06; h.outlineMul = 0;   // lit legends
      }
      // the fuel block's backing plate (warm ink), and two small lit round indicators beside it: the live neighbours that make
      // the three dead faces read as dead
      if (abs(Z - FUEL.z) < FUEL.hd + 0.035 && abs(X) < 0.3) c = [0.15, 0.12, 0.1];
      // the block's own legend placard (opt-in fuelPlacard): a pale strip aft of the gauges for a film's vector legend
      if (opts.fuelPlacard && abs(Z - (FUEL.z - FUEL.hd - 0.062)) < 0.022 && abs(X) < 0.13) { c = [0.86, 0.82, 0.72]; h.spec = 0.1; h.outlineMul = 0; }
      for (const nx of [0.34, -0.34]) {
        const dx = X - nx, dz = Z - FUEL.z, rr = sqrt(dx * dx + dz * dz);
        if (rr < 0.05) { c = [0.12, 0.1, 0.09]; h.outlineMul = 0; }
        if (rr < 0.038 && opts.neighbours === "dim") { c = [0.2, 0.17, 0.14]; if (abs(((atan2(dx, dz) / (2 * PI)) * 10 % 1 + 1) % 1 - 0.5) > 0.4 && rr > 0.028) c = [0.3, 0.26, 0.21]; continue; }
        if (rr < 0.038) {
          c = [1.0, 0.78, 0.4]; h.er = 0.55; h.eg = 0.34; h.eb = 0.1; h.outlineMul = 0;
          const a = atan2(dx, dz), ticks = abs(((a / (2 * PI)) * 10 % 1 + 1) % 1 - 0.5) > 0.4 && rr > 0.028;
          if (ticks) c = [0.35, 0.22, 0.1];
          const na = nx > 0 ? 0.9 : -0.7, da = abs(((a - na) / (2 * PI) % 1 + 1.5) % 1 - 0.5) * 2 * PI;
          if (da * rr < 0.003 && rr < 0.032) c = [0.2, 0.12, 0.06];
        }
      }
    } else if (p === PT.FUEL) {
      // a gauge case: dark warm metal with a bright bezel lip; inside it, the blank face: dead glass that holds a soft reflection
      // of the gold windscreen and one specular glint (never a black void, never digits)
      c = [0.24, 0.2, 0.17]; h.spec = 1.0; h.shin = 45; h.rim = 1.6;
      const Ys = Y + (Z - 0.5) * 0.28 - C.overheadY + 0.035;
      for (const cx of FUEL.xs) {
        const u = (X - cx) / (FUEL.hw - FUEL.lip), v = (Z - FUEL.z) / (FUEL.hd - FUEL.lip);
        if (abs(u) < 1 && abs(v) < 1 && Ys > -0.03) {
          if (opts.fuel === "lit") { c = [0.95, 0.6, 0.2]; h.er = 0.4; h.eg = 0.2; h.eb = 0.05; break; }
          const refl = clamp01(0.5 + 0.5 * v) ** 1.5;                  // the windscreen's gold mirrored toward the front edge
          c = mixCol([0.07, 0.085, 0.08], mixCol(ref, [0.5, 0.42, 0.34], 0.35), 0.1 + 0.32 * refl);
          // one small glint where the glass catches the sun, in its forward outboard corner (opt out: fuelGlint false, so the
          // faces read fully dark); fuelFlick [a, a, a] briefly lights each face a dull amber (a gauge flicking, then dead)
          if (opts.fuelGlint !== false && Math.hypot(u - 0.62, v - 0.62) < 0.16) c = mixCol(c, [1.0, 0.92, 0.75], 0.8);
          if (opts.fuelGlint === false) c = mixCol(c, [0.03, 0.035, 0.035], 0.6);
          const fk = opts.fuelFlick ? opts.fuelFlick[FUEL.xs.indexOf(cx)] || 0 : 0;
          if (fk > 0) c = mixCol(c, [0.9, 0.55, 0.18], fk);
          // fuelGhost: the switched-off digit segments behind the dead glass ('8.8.8' cells, unlit, a little lighter than the
          // glass), so 'blank' reads as a display that is off, not an empty box (2026-11-20, gimli-glider review)
          if (opts.fuelGhost && fk <= 0.05) { const gs = ghostSeg(u, v); if (gs) c = mixCol(c, [0.3, 0.27, 0.22], 0.75 * gs); }
          if (abs(u) > 0.93 || abs(v) > 0.93) c = [0.04, 0.035, 0.03];                         // the gasket at the glass edge
          h.unlit = 1; h.outlineMul = 0;
        }
      }
    }
    // the CRT glass: the recess floor is part of the panel; detect it by position
    for (const [cx, cyy] of CRTS) {
      if (abs(X - cx) < C.crt * 0.5 && abs(Y - cyy) < C.crt * 0.5 && (p === PT.PANEL)) {
        const u = (X - cx) / C.crt + 0.5, v = (Y - cyy) / C.crt + 0.5;
        c = [0.07, 0.095, 0.085];
        // the curved glass catches one soft diagonal sheen of the evening sky (never a line that could read as text)
        // (a soft glow in the upper outboard corner, never a straight band: a band across a dark rectangle reads as a window)
        const sh = Math.hypot(u - 0.2, v - 0.82);
        c = mixCol(c, ref, 0.2 * Math.max(0, 1 - sh / 0.55));
        if (u < 0.05 || v > 0.95) c = mixCol(c, ref, 0.12);
        h.spec = 0; h.rim = 0; h.unlit = 1;   // flat dark glass: the sheen is drawn, the light never dithers across it
        if (opts.power > 0) {
          const g = opts.power * (opts.screens === "glow" ? 0.18 : 0.08);
          h.eg = g; h.eb = g * 0.6; h.er = g * 0.3;
        }
        h.outlineMul = 0;
      }
    }
    h.r = c[0]; h.g = c[1]; h.b = c[2];
  };

  return sdfObject({ id: opts.id || "cockpit", map, material, origin: opts.pos || [0, 0, 0], scale: opts.scale ?? 1, bound: [0, 1.0, 0.2, 2.6], minPx: opts.minPx ?? 0.35 });
}

/** Light for the cockpit at low evening sun ahead: warm key through the windscreen, cool-free warm ambient (house grade). */
/** One seven-segment ghost at face coordinates (u, v in -1..1, v toward the front): three digit cells across the face; 1 on a
 *  segment, 0 off. The digits stand upright with their tops toward the front (+v), read from behind the seats. */
function ghostSeg(u, v) {
  const cell = (u + 0.78) / 0.52; if (cell < 0 || cell >= 3) return 0;
  const a = (cell % 1) - 0.5, b = v / 0.62;           // a: -0.5..0.5 across a cell, b: -1..1 up the digit
  if (abs(b) > 1.05 || abs(a) > 0.36) return 0;
  const th = 0.11, hx = abs(a) < 0.26, vy = (abs(b) > 0.08 && abs(b) < 0.92);
  const hseg = hx && (abs(b - 1) < th * 1.6 || abs(b) < th * 1.6 || abs(b + 1) < th * 1.6);
  const vseg = vy && abs(abs(a) - 0.3) < th * 0.6;
  return hseg || vseg ? 1 : 0;
}

export const COCKPIT_LIGHT = { dir: [-0.55, 0.2, 0.8], color: [1.6, 1.18, 0.72], ambSky: [0.62, 0.52, 0.42], ambGround: [0.42, 0.33, 0.26], rimDir: [0.2, 0.5, 1], rimColor: [1.0, 0.75, 0.45], shadowK: 8, bands: 3, dither: 0.6 };

export const meta = [
  { name: "sdfCockpit.glassCockpit", tags: ["3d", "sdf", "interior", "cockpit", "aircraft", "airliner", "1980s", "instruments"],
    params: { power: "0-1 (CRTs off at 0)", screens: "blank|glow", alt: "ft (standby altimeter needle)", asi: "kt", bank: "rad (standby horizon)", fuel: "blank|lit (overhead fuel windows)", fuelGlint: "bool (false: fully dark faces)", fuelFlick: "[0-1 x3] a brief dull glow per face", neighbours: "lit|dim (the two round indicators beside the block)", overheadLight: "0-1 the low sun raking across the overhead panel", pilots: "bool (dark silhouettes from behind)", levers: "0 idle-1 full", t: "s (compass swing, needle tremble)", yaw: "rad" },
    note: "early-1980s two-crew glass flight deck (757/767 era): six CRTs, standby dials, compass on the glare shield, pedestal with thrust levers and keypads, yokes, seats, overhead with a three-window fuel block, windscreen frame with six panes; COCKPIT_LIGHT for a low sun ahead" },
];
