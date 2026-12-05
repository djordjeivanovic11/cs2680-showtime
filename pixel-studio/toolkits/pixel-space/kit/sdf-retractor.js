// A seat-belt retractor (an emergency-locking reel) as a cutaway for the SDF renderer (kit/sdf.js): the steel frame, the spool with
// the belt wound on it (its roll grows and shrinks with how much belt is in), the flat spiral spring that pulls the belt back in,
// the lock side (a fixed ring with inward teeth around a disc that turns with the spool, with a small pivoted weight riding on the
// disc whose catch swings out into the ring's teeth when it lags behind a sudden spin), and the car's own sensor below (a steel
// ball in a saucer under a cone cap on a lever whose catch lifts into the disc's teeth when the ball rolls). An optional plastic
// cover with a growing cut-away hole lets a camera push in. The weight and the ball can wear faces (kit faceLayer).
//
// Drawn after the generic layout in US Patent 5,622,327 (flyweight webbing sensor, ball vehicle sensor); simplified, parts
// enlarged, not any maker's design.
//
// Local units: 1 = 1 cm. The spool's axis is +z (the lock side faces +z, the spring is at the back, z about -6.4); +y up; the belt
// leaves the roll's right side (+x) and runs up +y. Place it with origin and scale (world = origin + local * scale).
//
// retractor({
//   origin, scale, spin (rad; the spool's turn, belt out = negative), wound 0-1 (roll size), lag (rad; the weight's swing on its
//   pivot, 0.9 = the catch in the teeth), roll 0-1 (the ball up the saucer), lift (override the lever's lift, 0-1),
//   tail (cm of belt drawn above the roll), cover 0-1 (1 = closed plastic cover), hole (cut-away hole radius, cm),
//   parts: { frame, spring, sensor, cover } (booleans, default true except cover),
//   weightFace, ballFace: faceLayer options or null, faceSpin: true (the weight's face turns with the disc),
//   colors: { ...RETRACTOR_COLORS }, t (s, for small wobbles) })
// Exports retractor() (an array of sdfObjects, one per part group), retractorPoint(o, which) -> local point ("catchTip", "weight", "ball", "leverTip", "slot", "roll"), meta.
// Pure functions: no clocks, no randomness.

import { sdfObject, sdBox, sdRoundBox, sdCylinder, sdSphere, sdEllipsoid, sdCapsule, smin, smax, setPart, faceLayer, clamp01, mix, mixCol, smoothstep, lodFade } from "./sdf.js";

const { sqrt, abs, min, max, sin, cos, atan2, floor, PI } = Math;
const TAU = PI * 2;
const fract = (v) => v - floor(v);

export const RETRACTOR_COLORS = {
  frame: [0.5, 0.55, 0.66], ring: [0.78, 0.82, 0.9], disc: [0.95, 0.72, 0.3], weight: [1.0, 0.56, 0.16], catch: [0.86, 0.32, 0.12],
  axle: [0.85, 0.88, 0.95], webbing: [0.42, 0.47, 0.68], flange: [0.9, 0.9, 0.86], spring: [0.78, 0.6, 0.36], ball: [0.86, 0.9, 0.98],
  cup: [0.32, 0.36, 0.5], lever: [0.42, 0.44, 0.54], cover: [0.2, 0.3, 0.78],
};
const P = { FRAME: 1, RING: 2, DISC: 3, WEIGHT: 4, CATCH: 5, AXLE: 6, WEB: 7, FLANGE: 8, SPRING: 9, BALL: 10, CUP: 11, LEVER: 12, COVER: 13 };

// lock side geometry (cm)
const DISC_R = 2.08, DISC_TOOTH = 0.12, DISC_N = 36, DISC_Z0 = 0.08, DISC_Z1 = 0.42;
const RING_TIP = 2.35, RING_TOOTH = 0.28, RING_OUT = 3.05, RING_N = 28, RING_Z0 = 0.0, RING_Z1 = 0.95;
const PIV = [0, 1.6];                 // the weight's pivot on the disc (disc frame)
const W_BODY = [-0.38, 0.0], W_RX = 0.86, W_RY = 0.6, W_RZ = 0.4, W_Z = DISC_Z1 + 0.36;
const CATCH_TIP = [1.0, -0.05];       // the catch's tip, relative to the pivot (weight frame)
// spool
const AXLE_R = 0.5, ROLL_Z0 = -5.6, ROLL_Z1 = -0.62, CORE_R = 1.2, FULL_R = 2.05;
// ball sensor
const CUP = [0, -3.95, 0.5], CUP_R = 1.05, DENT_C = [0, -2.75], DENT_R = 1.35, BALL_R = 0.5;
const LEV_PIV = [-1.15, -2.66], LEV_LEN = 2.15;

const rot2 = (x, y, a) => { const c = cos(a), s = sin(a); return [c * x - s * y, s * x + c * y]; };

function state(o) {
  const spin = o.spin || 0, lag = o.lag || 0;
  const roll = clamp01(o.roll || 0);
  const phi = roll * 0.95;
  const ball = [CUP[0] + DENT_C[0] + sin(phi) * (DENT_R - BALL_R), DENT_C[1] - cos(phi) * (DENT_R - BALL_R), CUP[2]];
  const lift = o.lift != null ? clamp01(o.lift) : smoothstep(0.08, 0.75, roll);
  const levA = lift * 0.26;           // the lever's angle about its pivot (rad, + = tip up)
  const Rw = CORE_R + (FULL_R - CORE_R) * clamp01(o.wound ?? 0.7);
  return { spin, lag, roll, ball, lift, levA, Rw };
}

/** Local points on the rig: "catchTip", "weight" (the face centre), "ball", "leverTip", "slot" (where the belt leaves the cover), "roll". */
export function retractorPoint(o = {}, which = "weight") {
  const S = state(o);
  if (which === "ball") return S.ball.slice();
  if (which === "leverTip") { const [x, y] = rot2(LEV_LEN, 0.3, S.levA); return [LEV_PIV[0] + x, LEV_PIV[1] + y, CUP[2]]; }
  if (which === "slot") return [S.Rw, 5.2, -3.1];
  if (which === "roll") return [0, 0, -3.1];
  const rel = which === "catchTip" ? CATCH_TIP : W_BODY;
  const [wx, wy] = rot2(rel[0], rel[1], S.lag);
  const [dx, dy] = rot2(PIV[0] + wx, PIV[1] + wy, S.spin);
  return [dx, dy, which === "catchTip" ? (DISC_Z1 + 0.15) : W_Z + W_RZ];
}

export function retractor(o = {}) {
  const S = state(o);
  const C = { ...RETRACTOR_COLORS, ...(o.colors || {}) };
  const parts = { frame: true, spring: true, sensor: true, cover: false, ...(o.parts || {}) };
  const tail = o.tail ?? 9;
  const cover = parts.cover ? (o.cover ?? 1) : 0;
  const hole = o.hole ?? 0;
  const cs = cos(-S.spin), sn = sin(-S.spin);          // world -> disc frame
  const cl = cos(-S.lag), sl = sin(-S.lag);            // disc -> weight frame
  const levC = cos(-S.levA), levS = sin(-S.levA);
  const Rw = S.Rw;

  const lockSide = (x, y, z) => {
    let d = 1e9, pid = 0;
    const r = sqrt(x * x + y * y);
    // the fixed ring with inward ratchet teeth (open at the bottom for the sensor's lever)
    {
      const th = atan2(y, x);
      const saw = fract(th * RING_N / TAU);
      const rin = RING_TIP + RING_TOOTH * saw;
      let dr = max(rin - r, r - RING_OUT) * 0.62;
      const dz = max(RING_Z0 - z, z - RING_Z1);
      let dd = max(dr, dz);
      dd = smax(dd, -sdBox(x, y + 3.2, z - 0.4, 1.25, 1.4, 1.2), 0.05);
      if (dd < d) { d = dd; pid = P.RING; }
    }
    // the disc that turns with the spool, with outward teeth
    {
      const th = atan2(y, x) - S.spin;
      const saw = fract(th * DISC_N / TAU);
      const rout = DISC_R + DISC_TOOTH * (1 - saw);
      const dd = max((r - rout) * 0.7, max(DISC_Z0 - z, z - DISC_Z1));
      if (dd < d) { d = dd; pid = P.DISC; }
      // hub
      const dh = sdCylinder(x, z - 0.55, y, 0.42, 0.18);
      if (dh < d) { d = dh; pid = P.AXLE; }
    }
    // the weight on its pivot (disc frame -> weight frame)
    {
      const dx = cs * x - sn * y, dy = sn * x + cs * y;
      const px = dx - PIV[0], py = dy - PIV[1];
      const wx = cl * px - sl * py, wy = sl * px + cl * py;
      const db = sdEllipsoid(wx - W_BODY[0], wy - W_BODY[1], z - W_Z, W_RX, W_RY, W_RZ);
      // the catch: a flat hook plate from the body to the tip, low on the disc
      const dc = sdCapsule(wx, wy, z, -0.1, 0.05, DISC_Z1 + 0.15, CATCH_TIP[0] - 0.08, CATCH_TIP[1], DISC_Z1 + 0.15, 0.13);
      const dpv = sdCylinder(wx, z - (DISC_Z1 + 0.3), wy, 0.16, 0.3);
      let dw = smin(db, dpv, 0.08);
      if (dw < d) { d = dw; pid = P.WEIGHT; }
      if (dc < d) { d = dc; pid = P.CATCH; }
    }
    return [d, pid];
  };

  const spool = (x, y, z) => {
    let d = 1e9, pid = 0;
    const r = sqrt(x * x + y * y);
    const da = max(r - AXLE_R, max(-6.5 - z, z - 0.2));
    if (da < d) { d = da; pid = P.AXLE; }
    const dr = max(r - Rw, max(ROLL_Z0 - z, z - ROLL_Z1));
    if (dr < d) { d = dr; pid = P.WEB; }
    // flanges at both ends of the roll
    for (const zc of [ROLL_Z1 + 0.12, ROLL_Z0 - 0.12]) {
      const df = max(r - 2.3, abs(z - zc) - 0.1);
      if (df < d) { d = df; pid = P.FLANGE; }
    }
    // the belt leaving the roll on its right side and running up
    if (tail > 0) {
      const dt = sdBox(x - Rw + 0.06, y - tail / 2, z - (ROLL_Z0 + ROLL_Z1) / 2, 0.07, tail / 2, (ROLL_Z1 - ROLL_Z0) / 2 - 0.06);
      if (dt < d) { d = dt; pid = P.WEB; }
    }
    return [d, pid];
  };

  const frame = (x, y, z) => {
    // a U bracket: two side plates with axle holes and a base plate on the left
    const plate = (zc) => smax(sdRoundBox(x - 0.2, y + 0.6, z - zc, 3.3, 3.9, 0.11, 0.08), -(sqrt(x * x + y * y) - 0.62), 0.04);
    let d = min(plate(-0.22), plate(-6.15));
    d = min(d, sdRoundBox(x + 3.05, y + 0.6, z + 3.18, 0.11, 3.9, 3.05, 0.06));
    return [d, P.FRAME];
  };

  const spring = (x, y, z) => {
    const r = sqrt(x * x + y * y);
    const dz = abs(z + 6.5) - 0.16;
    if (r > 2.6) return [max(r - 2.6, dz), P.SPRING];
    const pitch = 0.28;
    const th = atan2(y, x) - S.spin * 0.35;
    const ph = (r - 0.55) / pitch - th / TAU;
    const dl = (0.5 - abs(fract(ph) - 0.5)) * pitch - 0.045;   // distance to the strip's centre line minus half width
    const band = max(0.55 - r, r - 2.5);
    return [max(max(-dl, band), dz) * 0.8 + 0 * dl, P.SPRING];
  };

  const sensor = (x, y, z) => {
    let d = 1e9, pid = 0;
    // the saucer: a block with a round dent
    const db = sdRoundBox(x - CUP[0], y - (CUP[1] - 0.15), z - CUP[2], CUP_R, 0.42, 0.62, 0.08);
    const dent = sqrt((x - DENT_C[0]) ** 2 + (y - DENT_C[1]) ** 2 + (z - CUP[2]) ** 2) - DENT_R;
    const dcup = smax(db, -dent, 0.04);
    if (dcup < d) { d = dcup; pid = P.CUP; }
    // the ball
    const dball = sqrt((x - S.ball[0]) ** 2 + (y - S.ball[1]) ** 2 + (z - S.ball[2]) ** 2) - BALL_R;
    if (dball < d) { d = dball; pid = P.BALL; }
    // the lever with its cone cap and its catch (lever frame: from the pivot, rotated by levA)
    const lx = x - LEV_PIV[0], ly = y - LEV_PIV[1];
    const ux = levC * lx - levS * ly, uy = levS * lx + levC * ly;
    let dl = sdRoundBox(ux - LEV_LEN / 2, uy, z - CUP[2], LEV_LEN / 2, 0.09, 0.32, 0.05);
    // the cone cap under the lever, pointing down onto the ball (apex at about the ball's top)
    {
      const cx = ux - 1.15, cy = uy + 0.02;
      const q = sqrt(cx * cx + (z - CUP[2]) ** 2);
      const h = clamp01(-cy / 0.42);
      const dcone = max(q - 0.5 * (1 - h) - 0.02, max(cy - 0.0, -cy - 0.42)) * 0.8;
      dl = smin(dl, dcone, 0.05);
    }
    // the catch at the lever's end, pointing up
    dl = min(dl, sdCapsule(ux, uy, z, LEV_LEN - 0.08, 0.0, CUP[2], LEV_LEN + 0.02, 0.3, CUP[2], 0.11));
    // the pivot post
    dl = min(dl, sdCylinder(lx, z - CUP[2], ly, 0.14, 0.4));
    if (dl < d) { d = dl; pid = P.LEVER; }
    return [d, pid];
  };

  const coverD = (x, y, z) => {
    // a plastic shell round the whole reel, the belt slot on top, a cut-away hole on the +z face
    const b = sdRoundBox(x - 0.1, y + 0.6, z + 2.9, 3.85, 4.75, 4.05, 0.6);
    let d = abs(b) - 0.16;
    d = smax(d, -sdBox(x - Rw, y - 4.2, z + 3.1, 0.25, 1.2, 2.6), 0.03);
    if (hole > 0) d = smax(d, -(sqrt(x * x + (y + 0.4) ** 2) - hole), 0.12);
    return [d, P.COVER];
  };

  const wf = o.weightFace, bf = o.ballFace;
  const material = (h) => {
    const x = h.lx, y = h.ly, z = h.lz;
    let c = C.frame;
    h.spec = 0.35; h.shin = 26; h.rim = 1;
    switch (h.part) {
      case P.RING: c = C.ring; h.spec = 0.9; h.shin = 40; break;
      case P.DISC: {
        c = C.disc; h.spec = 0.7; h.shin = 34;
        // a few spokes so the turn reads
        const th = atan2(y, x) - S.spin;
        if (h.nz > 0.6 && sqrt(x * x + y * y) < 1.7 && abs(sin(th * 3)) < 0.18) c = mixCol(c, [0.6, 0.38, 0.14], 0.6);
        break;
      }
      case P.WEIGHT: case P.CATCH: {
        c = h.part === P.CATCH ? C.catch : C.weight;
        h.spec = 0.45; h.shin = 22; h.wrap = 0.25;
        if (h.part === P.WEIGHT && wf && h.nz > 0.25) {
          const dx = cs * x - sn * y, dy = sn * x + cs * y;
          const px = dx - PIV[0], py = dy - PIV[1];
          let wx = cl * px - sl * py, wy = sl * px + cl * py;
          // the face may stay upright as the disc turns (faceSpin false) or turn with it
          let u = (wx - W_BODY[0]) / 0.54, v = (wy - W_BODY[1]) / 0.54;
          if (o.faceSpin === false) { const a = S.spin + S.lag; const uu = cos(a) * u - sin(a) * v; v = sin(a) * u + cos(a) * v; u = uu; }
          h.r = c[0]; h.g = c[1]; h.b = c[2];
          if (faceLayer(h, u, v, { eyeX: 0.36, eyeY: 0.14, eyeW: 0.2, eyeH: 0.26, irisR: 0.75, slit: 0.55, iris: [0.2, 0.12, 0.08], brow: true, mouthY: -0.38, mouthW: 0.2, ...wf })) { h.spec = 0.2; return; }
          if (mouthClosed(h, u, v, wf)) return;
        }
        break;
      }
      case P.AXLE: c = C.axle; h.spec = 1.0; h.shin = 50; break;
      case P.WEB: {
        c = C.webbing; h.spec = 0.08; h.shin = 8;
        // woven ribs: across the belt on the strip, round the roll on the roll
        const along = abs(h.nx) > 0.7 ? y : atan2(y, x) * Rw;
        const k = lodFade(0.18, h.px);
        if (fract(along / 0.18) < 0.5) c = mixCol(c, [c[0] * 0.7, c[1] * 0.7, c[2] * 0.75], 0.6 * k);
        if (abs(z - (ROLL_Z0 + ROLL_Z1) / 2) > (ROLL_Z1 - ROLL_Z0) / 2 - 0.3) c = mixCol(c, [0.32, 0.36, 0.52], 0.6);
        break;
      }
      case P.FLANGE: c = C.flange; h.spec = 0.25; break;
      case P.SPRING: c = C.spring; h.spec = 0.8; h.shin = 30; break;
      case P.BALL: {
        // chrome: a sky-and-ground reflection by normal, a hard highlight
        const up = h.ny;
        c = up > 0.15 ? mixCol(C.ball, [1, 1, 1], 0.3) : up > -0.25 ? [0.42, 0.46, 0.58] : [0.62, 0.58, 0.55];
        h.spec = 1.6; h.shin = 70;
        if (bf && h.nz > 0.2) {
          const u = (h.lx - S.ball[0]) / (BALL_R * 0.66), v = (h.ly - S.ball[1]) / (BALL_R * 0.66);
          h.r = c[0]; h.g = c[1]; h.b = c[2];
          if (faceLayer(h, u, v, { eyeX: 0.36, eyeY: 0.14, eyeW: 0.19, eyeH: 0.24, irisR: 0.75, slit: 0.55, iris: [0.18, 0.28, 0.6], brow: true, mouthY: -0.4, mouthW: 0.2, ...bf })) { h.spec = 0.2; return; }
          if (mouthClosed(h, u, v, bf)) return;
        }
        break;
      }
      case P.CUP: c = C.cup; h.spec = 0.2; break;
      case P.LEVER: c = C.lever; h.spec = 0.6; h.shin = 30; break;
      case P.COVER: {
        c = C.cover; h.spec = 0.35; h.shin = 18;
        // the cut edge of the hole shows the shell's pale inside
        if (hole > 0 && sqrt(x * x + (y + 0.4) ** 2) < hole + 0.25) c = mixCol(c, [0.85, 0.88, 0.95], 0.55);
        break;
      }
      default: break;
    }
    h.r = c[0]; h.g = c[1]; h.b = c[2];
  };
  // one sdfObject per part group, each with a tight bounding sphere (a single map made every ray pay for every part)
  const org = o.origin || [0, 0, 0], sc = o.scale || 1, id = o.id || "retractor";
  const wrap = (fn) => (x, y, z) => { const r = fn(x, y, z); setPart(r[1]); return r[0]; };
  const obj = (name, fn, bound, extra = {}) => sdfObject({ id: `${id}-${name}`, map: wrap(fn), bound, origin: org, scale: sc, material, minPx: 0.4, ...extra });
  const list = [
    obj("lock", lockSide, [0, 0, 0.55, 3.35]),
    obj("spool", spool, [0, tail > 0 ? tail / 2 - 1 : 0, -3.1, max(4.2, tail / 2 + 3.6)]),
  ];
  if (parts.frame) list.push(obj("frame", frame, [-0.2, -0.6, -3.2, 6.6]));
  if (parts.spring) list.push(obj("spring", spring, [0, 0, -6.5, 2.75]));
  if (parts.sensor) list.push(obj("sensor", sensor, [-0.1, -3.35, 0.5, 2.45]));
  if (cover > 0) list.push(obj("cover", coverD, [0.1, -0.6, -2.9, 7.6], { castShadow: false }));
  return list;
}

/** A closed mouth when faceLayer drew none: smile, frown, flat, or an "o" for wide or scared. */
function mouthClosed(h, u, v, F) {
  if ((F.mouth || 0) > 0.05) return false;
  const mood = F.mood || "neutral", my = -0.38, mw = 0.2, au = abs(u);
  if (mood === "wide" || mood === "scared") {
    if ((u / 0.09) ** 2 + ((v - my) / 0.11) ** 2 < 1) { h.r = 0.3; h.g = 0.06; h.b = 0.08; h.spec = 0; return true; }
    return false;
  }
  if (au < mw) {
    const k = (au / mw) ** 2;
    const curve = mood === "happy" ? 0.1 : mood === "smug" ? 0.05 * (u > 0 ? 1.6 : 0.4) : mood === "worry" ? -0.08 : 0.0;
    if (abs(v - (my - curve * (1 - k) + curve * 0.4)) < 0.035) { h.r = 0.2; h.g = 0.06; h.b = 0.07; h.spec = 0; return true; }
  }
  return false;
}

export const meta = [
  { name: "sdf-retractor.retractor", tags: ["3d", "sdf", "machine", "car", "seatbelt", "mechanism", "cutaway", "face"],
    params: { spin: "rad (belt out = negative)", wound: "0-1", lag: "rad (0.9 = catch in the teeth)", roll: "0-1 (ball up the saucer)", tail: "cm of belt", cover: "0-1", hole: "cm", weightFace: "faceLayer opts|null", ballFace: "faceLayer opts|null" },
    note: "seat-belt emergency-locking retractor cutaway after US 5,622,327: spool and roll, spiral spring, inward-toothed ring and toothed disc, pivoted flyweight with catch, ball-in-saucer sensor with cone cap and lever; optional cover with a cut-away hole; retractorPoint() for labels" },
];
