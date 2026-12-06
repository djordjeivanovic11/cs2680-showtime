// The world of "why does a boomerang come back?": a dry ochre sports ground at golden hour, ghost gums on the horizon,
// a kid in a cream shirt, a teal sport boomerang (plain painted plywood; arms with a wing section: flat below, rounded
// above), a plain stick, lit 3D arrows for the diagram beats and chalk traces on the grass. Units: metres; ground y = 0.
// Pure functions of their arguments (seeded hashes only).
import { render3d, sdfObject, groundPlane, sphereSet, sdCapsule, sdRoundCone, sdTorus, smin, setPart, clamp01, smoothstep, mixCol, noise3, fbm3, hash3 } from "../../../../toolkits/pixel-space/kit/sdf.js";
import { chibi, chibiHand } from "../../../../toolkits/pixel-space/kit/sdf-chibi.js";
import { bloom } from "../../../../toolkits/pixel-space/kit/lit.js";
import { BAYER8 } from "../../../../toolkits/pixel-space/runtime/bayer.js";

const { sqrt, abs, min, max, sin, cos, atan2, asin, PI, floor, hypot } = Math;
export const TAU = PI * 2;
export const bayer = (X, Y) => BAYER8[((Y & 7) << 3) | (X & 7)] / 64;
export const seg = (t, a, b) => clamp01((t - a) / (b - a));
export const lerp = (a, b, u) => a + (b - a) * u;
export const ease = {
  inOut: (u) => (u < 0.5 ? 4 * u * u * u : 1 - (-2 * u + 2) ** 3 / 2),
  out: (u) => 1 - (1 - u) ** 3,
  in: (u) => u * u * u,
  io2: (u) => u * u * (3 - 2 * u),
  outBack: (u) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * (u - 1) ** 3 + c1 * (u - 1) ** 2; },
};
export const v3 = { add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mul: (a, k) => [a[0] * k, a[1] * k, a[2] * k],
  dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  norm: (a) => { const l = hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, lerp: (a, b, u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u] };

// ---------------------------------------------------------------- palette (roles)
export const PAL = {
  grass: [0.9, 0.7, 0.38], grassDry: [0.98, 0.82, 0.5], grassDark: [0.66, 0.5, 0.26], dirt: [0.72, 0.4, 0.24],
  paint: [0.1, 0.55, 0.58], paintDark: [0.06, 0.38, 0.42], stripe: [0.97, 0.92, 0.8], wood: [0.84, 0.64, 0.4], woodDark: [0.62, 0.43, 0.25],
  chalk: [1.0, 0.97, 0.9], trail: [0.12, 0.66, 0.68], lift: [1.0, 0.78, 0.24], speed: [0.98, 0.95, 0.88], ghost: [0.72, 0.74, 0.78], stick: [0.5, 0.33, 0.2],
};
export const KID_LOOK = { skin: [0.86, 0.62, 0.46], hair: [0.2, 0.12, 0.07], jacket: [0.95, 0.91, 0.82], jacketDark: [0.8, 0.74, 0.64], scarf: [0.1, 0.52, 0.55],
  trousers: [0.13, 0.34, 0.38], boots: [0.95, 0.92, 0.86], cheek: [0.95, 0.5, 0.42], iris: [0.25, 0.16, 0.08], hairStyle: "bob" };

// ---------------------------------------------------------------- light and sky
export const SUN = { dir: [0.55, 0.55, 0.72], color: [1.3, 1.1, 0.82], ambSky: [0.6, 0.6, 0.64], ambGround: [0.55, 0.45, 0.32], rimDir: [-0.5, 0.35, -0.8], rimColor: [1.0, 0.86, 0.6], bands: 3, shadowK: 7 };
export const OUTLINE = { mul: 0.4, tint: [0.12, 0.06, 0.03] };

/** Golden-hour sky with a line of ghost gums on the horizon. az0 turns the treeline. */
export function sky({ az0 = 0, sunAz = 2.4, sunEl = 0.16, trees = true } = {}) {
  return (dx, dy, dz, X, Y) => {
    const e = dy, a = atan2(dx, -dz) + az0;
    const bt = bayer(X, Y);
    let c = mixCol([1.0, 0.84, 0.58], [0.64, 0.7, 0.76], clamp01(e * 2.1) ** 0.8);
    // warm glow around the sun
    const sd = hypot(((a - sunAz + PI) % TAU + TAU) % TAU - PI, e - sunEl);
    if (sd < 0.03) c = [1.0, 0.97, 0.86];
    else if (sd < 0.6) c = mixCol(c, [1.0, 0.86, 0.56], (1 - sd / 0.6) ** 2 * 0.7);
    // long thin clouds lit from below
    const n = fbm3(a * 1.6, e * 14, 1.5, 7, 3);
    if (e > 0.08 && e < 0.42 && n > 0.6 + bt * 0.05) c = mixCol(c, [1.0, 0.9, 0.74], 0.55);
    if (trees) {
      // the gum line: a ragged dark olive canopy, with pale trunks of ghost gums here and there
      const can = 0.028 + 0.03 * fbm3(a * 7, 0, 0, 3, 3) + 0.022 * max(0, sin(a * 3.1 + 1.3)) ** 2;
      if (e < can && e > -0.05) {
        const shade = noise3(a * 60, e * 60, 0, 5);
        c = shade > 0.55 + bt * 0.1 ? [0.46, 0.44, 0.3] : [0.36, 0.34, 0.24];
        // haze: the far treeline is bluish-warm, not black
        c = mixCol(c, [0.86, 0.74, 0.56], 0.4);
      }
      const tr = abs(((a * 9 + 0.3) % 1 + 1) % 1 - 0.5);
      if (tr < 0.012 && e < can * 0.8 && e > -0.05 && hash3(floor(a * 9 + 0.3), 0, 0, 11) > 0.45) c = [0.92, 0.86, 0.74];
    }
    return c;
  };
}

// ---------------------------------------------------------------- ground
/**
 * Dry grass ground. opts: trace(x, z, px) -> 0-1 chalk coverage (paths), pitches (four soccer pitches along -z), haze.
 */
export function ground({ trace = null, pitches = false, mown = 0 } = {}) {
  return groundPlane({ y: 0, maxDist: 900, material: (h) => {
    const x = h.x, z = h.z, px = h.px;
    const bt = bayer(h.X, h.Y);
    // patches of drier and greener grass, a few bare dirt spots
    const n1 = fbm3(x * 0.09, z * 0.09, 0, 21, 3);
    const n2 = noise3(x * 2.4, z * 2.4, 0, 23);
    let c = mixCol(PAL.grass, PAL.grassDry, smoothstep(0.35, 0.7, n1) * 0.7);
    // mid-scale grass grain: short dithered streaks
    const gr = noise3(x * 3.1, z * 0.9, 0, 27);
    if (px < 0.4 && gr > 0.62 + bt * 0.12) c = mixCol(c, PAL.grassDark, 0.22); else if (px < 0.4 && gr < 0.3 - bt * 0.1) c = mixCol(c, PAL.grassDry, 0.35);
    if (n2 > 0.74 && px < 0.12) c = mixCol(c, PAL.grassDark, 0.3);
    const dirt = fbm3(x * 0.05 + 9, z * 0.05, 0, 29, 2);
    if (dirt > 0.7) c = mixCol(c, PAL.dirt, clamp01((dirt - 0.7) * 5) * 0.35);
    // tufts: fine dark/light flecks near the camera
    if (px < 0.06) { const f = hash3(floor(x * 18), floor(z * 18), 0, 31); if (f > 0.9) c = mixCol(c, PAL.grassDark, 0.45); else if (f < 0.08) c = mixCol(c, [1, 0.86, 0.56], 0.4); }
    if (pitches || mown) {
      // mown stripes 10 m wide across the length of the ground
      const st = floor(z / 10) & 1;
      if (st) c = mixCol(c, [1.0, 0.84, 0.5], 0.34 + 0.05 * mown); else if (pitches) c = mixCol(c, PAL.grassDark, 0.12);
    }
    if (pitches) {
      const lw = max(0.07, px * 0.75);
      const L = pitchLines(x, z, lw);
      if (L > 0) c = mixCol(c, PAL.chalk, L);
    }
    if (trace) {
      for (const tr of [].concat(trace)) {
        const fn = typeof tr === "function" ? tr : tr.fn, col = typeof tr === "function" ? PAL.chalk : tr.color || PAL.chalk;
        const k = fn(x, z, px);
        if (k > 0) c = mixCol(c, col, min(1, k) * 0.92);
      }
    }
    h.r = c[0]; h.g = c[1]; h.b = c[2];
    h.spec = 0; h.rim = 0.2;
  } });
}

/** Four soccer pitches (105 x 68 m) end to end along -z from z = 0. Returns 0-1 line coverage. */
export const PITCH = { L: 105, W: 68, n: 4 };
function pitchLines(x, z, lw) {
  const hw = PITCH.W / 2;
  if (z > lw || z < -PITCH.L * PITCH.n - lw || abs(x) > hw + lw) return 0;
  const zz = -z;
  // touchlines
  if (abs(abs(x) - hw) < lw) return 1;
  const k = floor(zz / PITCH.L), lz = zz - k * PITCH.L;            // local along this pitch, 0-105
  const kk = min(PITCH.n - 1, max(0, k));
  const lzz = zz - kk * PITCH.L;
  // goal lines and halfway line
  if (abs(lzz) < lw || abs(lzz - PITCH.L) < lw || abs(lzz - PITCH.L / 2) < lw) return 1;
  // centre circle (9.15 m)
  const dc = hypot(x, lzz - PITCH.L / 2);
  if (abs(dc - 9.15) < lw) return 1;
  // penalty areas (16.5 deep, 40.3 wide)
  for (const g of [0, PITCH.L]) {
    const d = abs(lzz - g);
    if (d < 16.5 + lw && abs(abs(x) - 20.15) < lw) return 1;
    if (abs(d - 16.5) < lw && abs(x) < 20.15) return 1;
    if (d < 5.5 + lw && abs(abs(x) - 9.16) < lw) return 1;
    if (abs(d - 5.5) < lw && abs(x) < 9.16) return 1;
  }
  void lz;
  return 0;
}

// ---------------------------------------------------------------- the boomerang
// Local frame: the boomerang lies in the local xz plane, the rounded (painted) face up (+y). The elbow is at the origin,
// the arms open towards +x. It spins about its centre of mass C (outside the wood, between the arms).
const ARM_L = 0.2, ARM_A = 0.92, CHORD = 0.027, THICK = 0.013;
const TIP1 = [ARM_L * cos(ARM_A), ARM_L * sin(ARM_A)], TIP2 = [ARM_L * cos(ARM_A), -ARM_L * sin(ARM_A)];
const CM = [ARM_L * cos(ARM_A) * 0.42, 0];
const U1 = [cos(ARM_A), sin(ARM_A)], U2 = [cos(ARM_A), -sin(ARM_A)];
/** distance in the plane from (x, z) to the segment elbow-tip, and the position s 0-1 along it */
function segD(x, z, T) {
  const s = clamp01((x * T[0] + z * T[1]) / (ARM_L * ARM_L));
  return [hypot(x - T[0] * s, z - T[1] * s), s];
}
/** Wing section thickness (0-1) from the leading edge (x = 0) to the trailing edge (x = 1): a NACA-like profile. */
const prof = (x) => { x = clamp01(x); return max(0, 10 * (0.2969 * sqrt(x) - 0.126 * x - 0.3516 * x * x + 0.2843 * x * x * x - 0.1036 * x * x * x * x)); };
/** One arm along unit U (planar), its leading edge on the side the spin moves it towards. */
function armD(x, y, z, U) {
  const a = x * U[0] + z * U[1];                 // along the arm from the elbow
  const lead = [U[1], -U[0]];                    // spin (+y) moves this side forward
  const c = x * lead[0] + z * lead[1];           // across: +w leading edge, -w trailing edge
  const s = clamp01(a / ARM_L);
  const w = CHORD * (1.05 - 0.22 * s);
  // planar: a stadium (rounded ends) around the segment, width w
  const da = a < 0 ? -a : a > ARM_L ? a - ARM_L : 0;
  const d2 = hypot(da, max(abs(c) - w, 0) + 0) - 0 + (da > 0 ? 0 : 0);
  const dPlanar = da > 0 ? hypot(da, max(abs(c), 0)) - w : abs(c) - w;
  void d2;
  // vertical: flat bottom, the wing section on top (thinner towards the tips)
  const h = THICK * (1.0 - 0.3 * s) * (0.25 + 0.75 * prof((w - c) / (2 * w)));
  const dy = max(-y, y - h);
  const ox = max(dPlanar, 0), oy = max(dy, 0);
  return (hypot(ox, oy) + min(max(dPlanar, dy), 0)) * 0.7;
}
/** The bare boomerang SDF in its own frame (centred on its centre of mass). cut = { s } removes arm 1 beyond s. */
export function boomerangMap(x, y, z, cut = null) {
  x += CM[0]; z += CM[1];
  let a1 = armD(x, y, z, U1), a2 = armD(x, y, z, U2);
  if (cut) {
    // plane across arm 1 at s = cut.s: keep the elbow side
    const px = TIP1[0] * cut.s, pz = TIP1[1] * cut.s;
    a1 = max(a1, (x - px) * U1[0] + (z - pz) * U1[1]);
  }
  const d = smin(a1, a2, 0.01);
  setPart(y < 0.0012 ? 2 : 1);
  return d;
}
export const BOOM_R = 0.19;

/** Orientation from a heading T (unit), a disc normal N (unit, the painted face); returns R row-major (world = R * local). */
export function frameFrom(T, N) {
  // re-orthogonalise T against N
  const t = v3.norm(v3.sub(T, v3.mul(N, v3.dot(T, N))));
  const Z = v3.cross(t, N);
  return [t[0], N[0], Z[0], t[1], N[1], Z[1], t[2], N[2], Z[2]];
}

/**
 * A boomerang as an sdfObject. pos (world), R (local -> world), spin (rad about its normal), scale (1 = real size),
 * ghost: draw it flat grey (the diagram's "what you'd expect"), cut: { s } (the wing section, b5).
 */
export function boomerang({ pos, R, spin = 0, scale = 1, ghost = false, cut = null, id = "boom" }) {
  const RT = [R[0], R[3], R[6], R[1], R[4], R[7], R[2], R[5], R[8]];
  const cs = cos(-spin), sn = sin(-spin);
  const toLocal = (x, y, z) => {
    const lx = RT[0] * x + RT[1] * y + RT[2] * z, ly = RT[3] * x + RT[4] * y + RT[5] * z, lz = RT[6] * x + RT[7] * y + RT[8] * z;
    // undo the spin (rotation about local +y by `spin`)
    return [lx * cs + lz * sn, ly, -lx * sn + lz * cs];
  };
  const map = (x, y, z) => { const p = toLocal(x, y, z); return boomerangMap(p[0], p[1], p[2], cut); };
  const material = (h) => {
    const p = toLocal(h.lx, h.ly, h.lz);
    const x = p[0] + CM[0], y = p[1], z = p[2] + CM[1];
    boomerangMap(p[0], p[1], p[2], cut);
    if (ghost) { h.r = PAL.ghost[0]; h.g = PAL.ghost[1]; h.b = PAL.ghost[2]; h.spec = 0; h.bandBias = 0.15; return; }
    const [d1, s1] = segD(x, z, TIP1), [d2, s2] = segD(x, z, TIP2);
    const d = min(d1, d2);
    // the cut face (wing section): plywood laminate stripes
    if (cut) {
      const px = TIP1[0] * cut.s, pz = TIP1[1] * cut.s, nx = TIP1[0] / ARM_L, nz = TIP1[1] / ARM_L;
      const pl = (x - px) * nx + (z - pz) * nz;
      if (abs(pl) < 0.0012 && d1 < d2 + 0.004) {
        const layer = floor((y / THICK) * 5 + 0.2) & 1;
        const c = layer ? PAL.wood : PAL.woodDark;
        h.r = c[0]; h.g = c[1]; h.b = c[2]; h.spec = 0.05; return;
      }
    }
    const top = y > THICK * 0.18;
    let c;
    {   // both faces painted (a sport boomerang); the edges show the plywood
      c = PAL.paint;
      // a cream stripe down the middle of each arm, a darker band at the tips
      if (d < CHORD * 0.22) c = PAL.stripe;
      const s = d1 < d2 ? s1 : s2;
      if (s > 0.86) c = PAL.paintDark;
      // the edge of the paint shows the wood
      if (d > CHORD * 0.92) c = PAL.wood;
    }
    h.r = c[0]; h.g = c[1]; h.b = c[2];
    h.spec = top ? 0.35 : 0.05; h.shin = 30;
  };
  return sdfObject({ id, map, bound: [0, 0, 0, BOOM_R], origin: pos, scale, material, outline: true, ao: false, minPx: 0.25 });
}

// ---------------------------------------------------------------- the flight
// The thrower stands at the origin facing -z. The throw leaves 40 degrees right of straight ahead and the boomerang turns
// left (counterclockwise from above) round a circle of radius R that passes through the hand.
export const FLIGHT = { R: 9, aim: 0.7 };
const D0 = [sin(FLIGHT.aim), 0, -cos(FLIGHT.aim)];   // throw direction
const N0 = [-cos(FLIGHT.aim), 0, -sin(FLIGHT.aim)];  // left of it (towards the centre)
export const CENTRE = v3.mul(N0, FLIGHT.R);

/** Position, heading and disc normal at circle angle th (0 = leaving the hand, 2 PI = back), hand height y0. */
export function flight(th, { R = FLIGHT.R, y0 = 1.35, top = 2.6, lay0 = 0.26, lay1 = 1.0 } = {}) {
  const c = cos(th), s = sin(th);
  const p = [CENTRE[0] * (R / FLIGHT.R) - N0[0] * R * c + D0[0] * R * s, 0, CENTRE[2] * (R / FLIGHT.R) - N0[2] * R * c + D0[2] * R * s];
  const u = th / TAU;
  p[1] = y0 + top * sin(PI * clamp01(u)) ** 0.9 - 0.15 * u;
  const T = v3.norm([N0[0] * s + D0[0] * c, 0, N0[2] * s + D0[2] * c]);
  const L = [T[2], 0, -T[0]];
  const lay = lerp(lay0, lay1, ease.io2(clamp01(u)));
  const N = v3.norm(v3.add(v3.mul(L, cos(lay)), [0, sin(lay), 0]));
  return { p, T, N, L };
}
/** Distance from the hand (the meter) <-> circle angle. Outbound half: th = 2 asin(d / 2R); return half: 2 PI - that. */
export const thOfDist = (d, back, R = FLIGHT.R) => { const a = 2 * asin(clamp01(d / (2 * R))); return back ? TAU - a : a; };
export const distOfTh = (th, R = FLIGHT.R) => 2 * R * abs(sin(th / 2));

/** Chalk trace of the circle on the grass from angle a0 to a1 (dashed), as a ground trace function. */
export function circleTrace(a0, a1, { R = FLIGHT.R, dash = true, width = 0.12 } = {}) {
  const C = [CENTRE[0] * (R / FLIGHT.R), CENTRE[2] * (R / FLIGHT.R)];
  return (x, z, px) => {
    const dx = x - C[0], dz = z - C[1];
    const r = hypot(dx, dz);
    const w = max(width, px * 0.9);
    if (abs(r - R) > w) return 0;
    // angle of this point on the flight's parameter: p = C - N0 R cos th + D0 R sin th
    const ux = dx / r, uz = dz / r;
    const cth = -(ux * N0[0] + uz * N0[2]), sth = ux * D0[0] + uz * D0[2];
    let th = atan2(sth, cth); if (th < 0) th += TAU;
    if (th < a0 || th > a1) return 0;
    if (dash && (floor(th * R / 0.9) & 1)) return 0;
    return 1;
  };
}

// ---------------------------------------------------------------- the kid
export const KID_SCALE = 1.25;
/** The kid at pos facing yaw (0 faces +z; PI faces -z) with arm poses. */
export function kid(pose) { return chibi({ look: KID_LOOK, scale: pose.kscale || KID_SCALE, ...pose }); }
/** World position of the kid's hand. */
export function kidHand(pose, side = "r") {
  const p = chibiHand({ ...pose, pos: [0, 0, 0] }, side);
  const o = pose.pos || [0, 0, 0], k = pose.kscale || KID_SCALE;
  return [o[0] + p[0] * k, o[1] + p[1] * k, o[2] + p[2] * k];
}
/** Throwing arm over a throw: u from -1 (wind-up starts) through 0 (release) to 1 (follow-through done). */
export function throwArm(u) {
  if (u < -0.4) { const k = ease.io2(seg(u, -1, -0.4)); return { raise: lerp(0.25, 3.5, k), swing: lerp(0.15, 0.05, k), bend: lerp(0.3, 1.5, k), fist: 0.8 }; }
  if (u < 0) { const k = ease.in(seg(u, -0.4, 0)); return { raise: lerp(3.5, 1.7, k), swing: 0.05, bend: lerp(1.5, 0.15, k), fist: 0.8 }; }
  const k = ease.out(seg(u, 0, 1)); return { raise: lerp(1.7, 0.55, k), swing: lerp(0.05, -0.35, k), bend: lerp(0.15, 0.3, k), fist: 0.3 };
}
/** Catching arms: k 0 (ready, hands up and apart) -> 1 (clapped together). */
export function catchArms(k) {
  return { l: { raise: lerp(1.5, 1.35, k), swing: lerp(0.45, -0.32, k), bend: lerp(0.6, 0.35, k), fist: 0.1 }, r: { raise: lerp(1.5, 1.35, k), swing: lerp(0.45, -0.32, k), bend: lerp(0.6, 0.35, k), fist: 0.1 } };
}

// ---------------------------------------------------------------- the stick
export function stick({ pos, R, id = "stick" }) {
  const RT = [R[0], R[3], R[6], R[1], R[4], R[7], R[2], R[5], R[8]];
  const map = (x, y, z) => {
    const lx = RT[0] * x + RT[1] * y + RT[2] * z, ly = RT[3] * x + RT[4] * y + RT[5] * z, lz = RT[6] * x + RT[7] * y + RT[8] * z;
    const a = sdCapsule(lx, ly, lz, -0.2, 0, 0, 0.05, 0.012, 0, 0.018);
    const b = sdCapsule(lx, ly, lz, 0.05, 0.012, 0, 0.21, -0.01, 0.004, 0.015);
    const twig = sdCapsule(lx, ly, lz, 0.02, 0.01, 0, 0.08, 0.06, 0.01, 0.007);
    return min(smin(a, b, 0.01), twig);
  };
  const material = (h) => { const n = noise3(h.lx * 60, h.ly * 60, h.lz * 60, 4); const c = mixCol(PAL.stick, [0.68, 0.5, 0.32], n > 0.6 ? 0.6 : 0); h.r = c[0]; h.g = c[1]; h.b = c[2]; };
  return sdfObject({ id, map, bound: [0, 0, 0, 0.24], origin: pos, scale: 1, material, ao: false, minPx: 0.25 });
}
export const rotAxisMat = (ax, a) => {
  const [x, y, z] = v3.norm(ax), c = cos(a), s = sin(a), t = 1 - c;
  return [t * x * x + c, t * x * y - s * z, t * x * z + s * y, t * x * y + s * z, t * y * y + c, t * y * z - s * x, t * x * z - s * y, t * y * z + s * x, t * z * z + c];
};
export const mulM = (a, b) => { const o = new Array(9); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) o[i * 3 + j] = a[i * 3] * b[j] + a[i * 3 + 1] * b[3 + j] + a[i * 3 + 2] * b[6 + j]; return o; };

// ---------------------------------------------------------------- arrows (lit, 3D)
/** An arrow from a to b (world), shaft radius r, head 3.2 r wide; grow 0-1 draws it out from a. */
export function arrow({ a, b, r = 0.012, color = PAL.speed, grow = 1, id = "arrow" }) {
  const d = v3.sub(b, a), L = hypot(d[0], d[1], d[2]) * clamp01(grow);
  if (L < 1e-4) return null;
  const u = v3.norm(d);
  const head = min(L * 0.5, r * 6);
  const e = v3.add(a, v3.mul(u, L - head)), tip = v3.add(a, v3.mul(u, L));
  const mid = v3.lerp(a, tip, 0.5);
  const map = (x, y, z) => {
    const px = x + mid[0], py = y + mid[1], pz = z + mid[2];
    const s = sdCapsule(px, py, pz, a[0], a[1], a[2], e[0], e[1], e[2], r);
    const h = sdRoundCone(px, py, pz, e[0], e[1], e[2], tip[0], tip[1], tip[2], r * 3.0, r * 0.3);
    return min(s, h);
  };
  const material = (h) => { h.r = color[0]; h.g = color[1]; h.b = color[2]; h.spec = 0.2; h.bandBias = 0.25; h.er = color[0] * 0.15; h.eg = color[1] * 0.15; h.eb = color[2] * 0.15; };
  return sdfObject({ id, map, bound: [0, 0, 0, L / 2 + r * 4], origin: mid, scale: 1, material, castShadow: false, ao: false, minPx: 0.2 });
}

/** The swept circle of the spin: a thin chalk ring in the disc's plane (R: local -> world, local y = the disc normal). */
export function spinRing({ pos, R, radius = 0.175, r = 0.0028, color = PAL.speed, grow = 1, id = "ring" }) {
  if (grow <= 0) return null;
  const RT = [R[0], R[3], R[6], R[1], R[4], R[7], R[2], R[5], R[8]];
  const map = (x, y, z) => {
    const lx = RT[0] * x + RT[1] * y + RT[2] * z, ly = RT[3] * x + RT[4] * y + RT[5] * z, lz = RT[6] * x + RT[7] * y + RT[8] * z;
    let d = sdTorus(lx, ly, lz, radius, r);
    // dashed, drawn on round the circle as it grows
    const a = (atan2(lz, lx) + TAU) % TAU;
    if (a > TAU * grow) d = max(d, 0.004);
    if ((floor(a / TAU * 48) & 1) === 1) d = max(d, 0.004);
    return d;
  };
  const material = (h) => { h.r = color[0]; h.g = color[1]; h.b = color[2]; h.unlit = 0.6; };
  return sdfObject({ id, map, bound: [0, 0, 0, radius + r * 2], origin: pos, scale: 1, material, castShadow: false, ao: false, outline: false, minPx: 0.2 });
}

/** Dots along a path of points (sphere crowd), e.g. the way a thing is about to go. */
export function dotPath(pts, { r = 0.012, color = PAL.lift } = {}) {
  const n = pts.length; const X = new Float32Array(n), Y = new Float32Array(n), Z = new Float32Array(n), Rr = new Float32Array(n);
  pts.forEach((p, i) => { X[i] = p[0]; Y[i] = p[1]; Z[i] = p[2]; Rr[i] = p[3] ?? r; });
  return sphereSet({ n, x: X, y: Y, z: Z, r: Rr, outline: false, shadowOnGround: false, material: (h) => { h.r = color[0]; h.g = color[1]; h.b = color[2]; h.unlit = 0.7; } });
}

// ---------------------------------------------------------------- air streaks
/** Streaks of air rushing past (sphere crowd) along direction dir around centre c, speed sp, spread. */
export function airStreaks(t, c, dir, { n = 90, spread = [1.2, 1.2], span = 3, sp = 4, r = 0.006, seed = 5, alpha = 1 } = {}) {
  const X = new Float32Array(n * 4), Y = new Float32Array(n * 4), Z = new Float32Array(n * 4), Rr = new Float32Array(n * 4);
  const u = v3.norm(dir);
  // two axes across the stream
  const a1 = v3.norm(v3.cross(u, abs(u[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])), a2 = v3.cross(u, a1);
  let k = 0;
  for (let i = 0; i < n; i++) {
    const o1 = (hash3(i, seed, 1, 0) - 0.5) * 2 * spread[0], o2 = (hash3(i, seed, 2, 0) - 0.5) * 2 * spread[1];
    const ph = hash3(i, seed, 3, 0) * span;
    const along = ((ph + t * sp) % span) - span / 2;
    for (let j = 0; j < 4; j++) {
      const q = along - j * 0.035;
      X[k] = c[0] + u[0] * q + a1[0] * o1 + a2[0] * o2; Y[k] = c[1] + u[1] * q + a1[1] * o1 + a2[1] * o2; Z[k] = c[2] + u[2] * q + a1[2] * o1 + a2[2] * o2;
      Rr[k] = r * (1 - j * 0.18) * alpha; k++;
    }
  }
  return sphereSet({ n: k, x: X, y: Y, z: Z, r: Rr, outline: false, shadowOnGround: false, material: (h) => { h.r = 1; h.g = 0.97; h.b = 0.9; h.unlit = 1; } });
}

// ---------------------------------------------------------------- draw
export function draw(g, { camera, objects = [], spheres = [], groundOpts = {}, skyOpts = {}, light = SUN, bloomK = 0.25, fog = null, noGround = false }) {
  render3d(g.fb, { camera, light, sky: sky(skyOpts), ground: noGround ? null : ground(groundOpts), objects: objects.filter(Boolean), spheres, outline: OUTLINE, fog, levels: 48 });
  if (bloomK > 0) bloom(g.fb, { threshold: 0.86, strength: bloomK, radius: 3 });
}
