// A car for the SDF renderer (kit/sdf.js), inside and out: carInterior() is the driver's corner of a car's cabin (a bucket seat
// with stitched channels, headrest, the door-side B-pillar with its belt guide, the door with an armrest under an open window, the
// roof lining, the centre console with a lit gear plate) with a seat belt that runs from the pillar's guide to a latch plate
// wherever a hand holds it; carBody() is a generic small hatchback (no make or model) that can pitch (braking dive), roll its
// wheels and light its brake lamps.
//
// Units: metres. carInterior: x across the car (+x toward the middle, the door at x about -0.55), y up (floor 0), z forward.
// carBody: the car points along +z, wheels on y = 0, centred on x = 0. Place either with origin (and carBody's yaw, pitch).
//
// carInterior({ origin, (returns an array of sdfObjects, one per part group) seat: [r,g,b], seatDark, trim, roof, door, belt: { grip: [x,y,z] (the latch plate's centre, world-local),
//   payout (m, slides the weave), lap: true } | null, gearGlow 0-1 })
// carBody({ origin, yaw, pitch (rad, + = nose down), paint, wheelSpin (rad), brake 0-1, glass })
// Pure functions: no clocks, no randomness.

import { sdfObject, sdBox, sdRoundBox, sdCylinder, sdCapsule, sdEllipsoid, smin, smax, setPart, clamp01, mix, mixCol, lodFade } from "./sdf.js";

const { sqrt, abs, min, max, sin, cos, floor } = Math;
const fract = (v) => v - floor(v);
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const nrm = (a) => { const l = sqrt(dot(a, a)) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

/** A flat strap from a to b, width w along (roughly) wdir, thickness th: returns { d, s } (s = distance along the strap). */
function strap(p, a, b, wdir, w, th) {
  const ab = sub(b, a), L = sqrt(dot(ab, ab)) || 1e-6;
  const e1 = [ab[0] / L, ab[1] / L, ab[2] / L];
  let e2 = sub(wdir, [e1[0] * dot(wdir, e1), e1[1] * dot(wdir, e1), e1[2] * dot(wdir, e1)]);
  e2 = nrm(e2);
  const e3 = crs(e1, e2);
  const q = sub(p, a);
  const s = dot(q, e1);
  const d = sdBox(s - L / 2, dot(q, e2), dot(q, e3), L / 2, w / 2, th / 2);
  return { d, s };
}

const I = { SEAT: 1, SEATD: 2, HEAD: 3, PILLAR: 4, GUIDE: 5, DOOR: 6, ROOF: 7, CONSOLE: 8, GEAR: 9, BELT: 10, TONGUE: 11, ARM: 12, POST: 13 };

export const PILLAR = { x: -0.47, z: -0.36, guideY: 1.2 };
/** Where the belt leaves the pillar's guide (interior local). */
export const BELT_GUIDE = [PILLAR.x + 0.075, PILLAR.guideY - 0.02, PILLAR.z + 0.01];
export const LAP_ANCHOR = [-0.33, 0.3, -0.22];

export function carInterior(o = {}) {
  const C = { seat: [0.16, 0.26, 0.78], seatDark: [0.09, 0.14, 0.46], trim: [0.66, 0.66, 0.7], roof: [0.92, 0.88, 0.8], door: [0.3, 0.32, 0.42],
    console: [0.18, 0.18, 0.24], belt: [0.14, 0.16, 0.24], chrome: [0.88, 0.9, 0.96], ...o.colors };
  const belt = o.belt === null ? null : { grip: [0.15, 0.85, 0.2], payout: 0, lap: true, ...(o.belt || {}) };
  const gearGlow = o.gearGlow ?? 1;
  const tiltBack = 0.22, cb = cos(tiltBack), sb = sin(tiltBack);
  const W = 0.048, TH = 0.012;
  // one sdfObject per group with a tight bounding sphere (one big map made every ray pay for every part: 13 s a frame)
  const group = (fn) => (x, y, z) => { G.d = 1e9; G.pid = 0; fn(x, y, z); setPart(G.pid); return G.d; };
  const G = { d: 1e9, pid: 0 };
  const take = (dd, p) => { if (dd < G.d) { G.d = dd; G.pid = p; } };
  const seat = (x, y, z) => {
    take(sdRoundBox(x, y - 0.4, z - 0.12, 0.22, 0.06, 0.25, 0.05), I.SEAT);
    take(min(sdRoundBox(x - 0.24, y - 0.44, z - 0.1, 0.05, 0.08, 0.26, 0.04), sdRoundBox(x + 0.24, y - 0.44, z - 0.1, 0.05, 0.08, 0.26, 0.04)), I.SEATD);
    take(sdRoundBox(x, y - 0.22, z - 0.12, 0.27, 0.13, 0.27, 0.04), I.SEATD);
    const by = y - 0.45, bz = z + 0.16;
    const ry = cb * by - sb * bz, rz = sb * by + cb * bz;
    take(sdRoundBox(x, ry - 0.36, rz, 0.23, 0.36, 0.07, 0.06), I.SEAT);
    take(min(sdRoundBox(x - 0.25, ry - 0.33, rz - 0.02, 0.05, 0.32, 0.09, 0.04), sdRoundBox(x + 0.25, ry - 0.33, rz - 0.02, 0.05, 0.32, 0.09, 0.04)), I.SEATD);
    take(sdRoundBox(x, ry - 0.86, rz + 0.01, 0.14, 0.085, 0.06, 0.05), I.HEAD);
    take(min(sdCapsule(x, ry, rz, -0.07, 0.7, 0, -0.07, 0.8, 0, 0.009), sdCapsule(x, ry, rz, 0.07, 0.7, 0, 0.07, 0.8, 0, 0.009)), I.POST);
  };
  const pillar = (x, y, z) => {
    take(sdRoundBox(x - PILLAR.x, y - 0.8, z - PILLAR.z, 0.06, 0.75, 0.09, 0.03), I.PILLAR);
    take(sdRoundBox(x - (PILLAR.x + 0.065), y - PILLAR.guideY, z - PILLAR.z, 0.018, 0.045, 0.05, 0.012), I.GUIDE);
  };
  const door = (x, y, z) => {
    take(sdRoundBox(x + 0.57, y - 0.48, z - 0.35, 0.04, 0.4, 0.7, 0.03), I.DOOR);
    take(sdRoundBox(x + 0.5, y - 0.62, z - 0.3, 0.05, 0.03, 0.28, 0.02), I.ARM);
    take(sdRoundBox(x + 0.56, y - 0.88, z - 0.35, 0.05, 0.02, 0.7, 0.01), I.DOOR);
  };
  const apillar = (x, y, z) => take(sdCapsule(x, y, z, -0.55, 0.88, 1.05, -0.5, 1.5, 0.65, 0.05), I.PILLAR);
  const roof = (x, y, z) => take(sdRoundBox(x - 0.1, y - 1.56, z - 0.2, 0.75, 0.04, 1.4, 0.03), I.ROOF);
  const console_ = (x, y, z) => {
    take(sdRoundBox(x - 0.45, y - 0.24, z - 0.3, 0.1, 0.24, 0.5, 0.04), I.CONSOLE);
    take(sdRoundBox(x - 0.45, y - 0.49, z - 0.42, 0.06, 0.012, 0.09, 0.01), I.GEAR);
    take(sdCapsule(x, y, z, 0.45, 0.48, 0.45, 0.45, 0.6, 0.47, 0.012), I.GEAR);
    take(sdEllipsoid(x - 0.45, y - 0.62, z - 0.47, 0.03, 0.035, 0.03), I.CONSOLE);
  };
  const beltMap = (x, y, z) => {
    const fx = PILLAR.x + 0.065;
    take(sdBox(x - fx, y - 0.7, z - PILLAR.z, 0.006, 0.48, W / 2), I.BELT);
    const g = belt.grip;
    take(strap([x, y, z], BELT_GUIDE, g, [0, 0, 1], W, TH).d, I.BELT);
    if (belt.lap) take(strap([x, y, z], g, LAP_ANCHOR, [0, 0, 1], W, TH).d, I.BELT);
    take(sdRoundBox(x - g[0], y - g[1] + 0.03, z - g[2], 0.026, 0.04, 0.005, 0.004), I.TONGUE);
  };
  const material = (h) => {
    const x = h.lx, y = h.ly, z = h.lz;
    let c = [0.5, 0.5, 0.5];
    h.spec = 0.1; h.shin = 12;
    switch (h.part) {
      case I.SEAT: {
        c = C.seat; h.wrap = 0.2;
        // stitched channels running up the seat
        const k = lodFade(0.1, h.px);
        if (abs(fract((x + 0.05) / 0.1) - 0.5) > 0.46) c = mixCol(c, C.seatDark, 0.7 * k);
        // a soft woven fleck
        if (fract(y * 61.3 + x * 37.1) < 0.12 * k) c = mixCol(c, [0.3, 0.4, 0.95], 0.4);
        break;
      }
      case I.SEATD: c = C.seatDark; h.wrap = 0.2; break;
      case I.HEAD: c = C.seat; h.wrap = 0.2; break;
      case I.POST: c = C.chrome; h.spec = 1.2; h.shin = 60; break;
      case I.PILLAR: c = C.trim; h.spec = 0.2; break;
      case I.GUIDE: c = [0.22, 0.22, 0.28]; h.spec = 0.4; break;
      case I.DOOR: c = C.door; break;
      case I.ARM: c = C.seatDark; break;
      case I.ROOF: c = C.roof; h.wrap = 0.3; break;
      case I.CONSOLE: c = C.console; h.spec = 0.3; break;
      case I.GEAR: {
        c = C.console; h.spec = 0.5;
        // the lit "P" spot at the front of the gear plate (the letter itself is drawn as vector type by the film)
        if (h.ny > 0.7 && abs(z - 0.36) < 0.022 && abs(x - 0.45) < 0.022) { c = [1, 0.66, 0.2]; h.er = 0.9 * gearGlow; h.eg = 0.5 * gearGlow; h.eb = 0.1 * gearGlow; }
        break;
      }
      case I.BELT: {
        c = C.belt; h.spec = 0.06;
        const k = lodFade(0.012, h.px);
        const s = y + z * 0.3 + x * 0.6 + (belt ? belt.payout : 0);
        if (fract(s / 0.012) < 0.5) c = mixCol(c, [0.26, 0.29, 0.42], 0.5 * k);
        break;
      }
      case I.TONGUE: c = C.chrome; h.spec = 1.5; h.shin = 70; break;
      default: break;
    }
    h.r = c[0]; h.g = c[1]; h.b = c[2];
  };
  const org = o.origin || [0, 0, 0], sc = o.scale || 1, id = o.id || "carInterior";
  const obj = (name, fn, bound, extra = {}) => sdfObject({ id: `${id}-${name}`, map: group(fn), bound, origin: org, scale: sc, material, minPx: 0.45, ...extra });
  const list = [
    obj("seat", seat, [0, 0.72, 0.0, 0.72]),
    obj("pillar", pillar, [PILLAR.x, 0.8, PILLAR.z, 0.8]),
    obj("door", door, [-0.56, 0.5, 0.35, 0.95]),
    obj("apillar", apillar, [-0.52, 1.19, 0.85, 0.42]),
    obj("roof", roof, [-0.1, 1.56, 0.2, 1.62], { castShadow: false }),
    obj("console", console_, [0.45, 0.32, 0.32, 0.62]),
  ];
  if (belt) {
    const pts = [BELT_GUIDE, belt.grip, [PILLAR.x + 0.065, 0.22, PILLAR.z]].concat(belt.lap ? [LAP_ANCHOR] : []);
    const c = [0, 0, 0]; for (const q of pts) { c[0] += q[0] / pts.length; c[1] += q[1] / pts.length; c[2] += q[2] / pts.length; }
    let r = 0; for (const q of pts) r = max(r, sqrt(dot(sub(q, c), sub(q, c))));
    list.push(obj("belt", beltMap, [c[0], c[1], c[2], r + 0.08]));
  }
  return list;
}

const B = { BODY: 1, GLASS: 2, TYRE: 3, RIM: 4, LAMP: 5, TAIL: 6, DARK: 7 };
/** A generic small hatchback. */
export function carBody(o = {}) {
  const paint = o.paint || [0.16, 0.28, 0.85];
  const yaw = o.yaw || 0, pitch = o.pitch || 0, spin = o.wheelSpin || 0, brake = o.brake || 0;
  const cy = cos(-yaw), sy = sin(-yaw), cp = cos(-pitch), sp = sin(-pitch);
  const WZ = 1.22, WX = 0.74, WR = 0.33;
  const body = (x, y, z) => {
    // pitch about a point at the car's middle, 0.5 m up (wheels stay on the road)
    const by = y - 0.5, rz = cp * z - sp * by, ry = sp * z + cp * by + 0.5;
    let d = sdRoundBox(x, ry - 0.62, rz, 0.84, 0.3, 1.85, 0.26);
    // cabin: a short, tall glasshouse with a raked windscreen and a steep hatch at the back
    let dc = sdRoundBox(x, ry - 1.16, rz + 0.3, 0.76, 0.34, 1.0, 0.3);
    dc = smax(dc, (rz * 0.8 + (ry - 1.16) * 0.6) - 0.42, 0.1);
    dc = smax(dc, (-rz * 0.94 + (ry - 1.16) * 0.34) - 1.2, 0.08);
    d = smin(d, dc, 0.12);
    // wheel arches
    for (const sz of [WZ, -WZ]) d = smax(d, -(sqrt((rz - sz) ** 2 + (ry - WR) ** 2) - WR - 0.06), 0.03);
    return { d, ry, rz };
  };
  const map = (x0, y, z0) => {
    const x = cy * x0 - sy * z0, z = sy * x0 + cy * z0;
    const b = body(x, y, z);
    let d = b.d, pid = B.BODY;
    for (const sz of [WZ, -WZ]) for (const sx of [WX, -WX]) {
      const dw = sdCylinder(z - sz, x - sx, y - WR, WR, 0.1);
      if (dw < d) { d = dw; pid = B.TYRE; }
    }
    setPart(pid);
    return d;
  };
  const material = (h) => {
    const x0 = h.lx, z0 = h.lz, y = h.ly;
    const x = cy * x0 - sy * z0, z = sy * x0 + cy * z0;
    const by = y - 0.5, rz = cp * z - sp * by, ry = sp * z + cp * by + 0.5;
    let c = paint; h.spec = 0.9; h.shin = 40;
    if (h.part === B.TYRE) {
      const rr = sqrt((z - Math.sign(z) * WZ) ** 2 + (y - WR) ** 2);
      c = [0.1, 0.1, 0.12]; h.spec = 0.1;
      if (abs(abs(x) - WX) > 0.07 && rr < 0.19) {
        c = [0.78, 0.8, 0.86]; h.spec = 1;
        const a = Math.atan2(y - WR, z - Math.sign(z) * WZ) + spin;
        if (abs(sin(a * 2.5)) < 0.3 && rr > 0.06) c = [0.3, 0.3, 0.36];
      }
    } else {
      if (ry > 0.98 && ry < 1.42 && (abs(x) < 0.8)) { c = [0.16, 0.22, 0.32]; h.spec = 1.4; h.shin = 60; if (h.ny > 0.3) c = [0.5, 0.62, 0.78]; }
      if (ry > 1.42) c = mixCol(paint, [1, 1, 1], 0.08);
      if (rz > 1.8 && abs(abs(x) - 0.6) < 0.16 && ry > 0.62 && ry < 0.76) { c = [1, 0.95, 0.8]; h.er = 0.5; h.eg = 0.48; h.eb = 0.4; }
      if (rz < -1.8 && abs(abs(x) - 0.62) < 0.14 && ry > 0.66 && ry < 0.84) { c = [0.9, 0.12, 0.08]; h.er = 0.25 + 0.9 * brake; h.eg = 0.02 + 0.1 * brake; h.eb = 0.02; }
      if (ry < 0.42 && h.part === B.BODY) c = [0.12, 0.12, 0.15];
    }
    h.r = c[0]; h.g = c[1]; h.b = c[2];
  };
  return sdfObject({ id: o.id || "car", map, bound: [0, 0.8, 0, 2.6], origin: o.origin || [0, 0, 0], scale: o.scale || 1, material, minPx: 0.45 });
}

export const meta = [
  { name: "sdf-car.carInterior", tags: ["3d", "sdf", "car", "interior", "seat", "seatbelt", "vehicle"], params: { seat: "[r,g,b]", belt: "{ grip:[x,y,z], payout, lap } | null", gearGlow: "0-1" },
    note: "the driver's corner of a car cabin: bucket seat with channels and headrest, B-pillar and belt guide, door and armrest under an open window, roof lining, console with a lit gear plate; the belt runs from the guide to a latch plate at grip" },
  { name: "sdf-car.carBody", tags: ["3d", "sdf", "car", "vehicle", "hatchback"], params: { yaw: "rad", pitch: "rad (+ nose down)", paint: "[r,g,b]", wheelSpin: "rad", brake: "0-1" },
    note: "a generic small hatchback with glass, tyres and rims, head and tail lamps (brake glow) that pitches about its middle for a braking dive" },
];
