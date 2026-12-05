// A shrew for the SDF renderer (kit/sdf.js): drawn after the Etruscan shrew (Suncus etruscus), the smallest mammal by mass, and fit
// for any small shrew. A slender body with no visible neck, a long pointed mobile snout with a pink tip and a fan of whiskers, tiny
// dark eyes half hidden in the fur, comparatively large rounded ears that stand out from the head, short legs with pale five-toed
// feet, and a tail about two thirds the body's length. Grey-brown back and sides, pale grey belly. No painted face: a real animal.
// References (2026-11-16): Wikipedia and Animal Diversity Web species accounts (body 3-5.2 cm, tail 2.4-3.2 cm, ears large and
// protruding, pale brown back, light grey belly, whiskers round the mouth).
//
// Shrew space: +x forward (the snout), +y up, +z the shrew's left; feet on y = 0; the body from the rump (x = -0.42) to the snout tip
// (x = 0.72) is about 1.1 units, the tail runs back to about x = -1.1.
// pose = { pos [x,y,z], yaw, scale (world units per shrew unit), head: { yaw, pitch }, sniff (phase, 0-1 a twitch cycle; the snout
//          and whiskers move), breath 0-1, tail: sway (rad), id }
// Exports shrew(pose) -> sdfObject, shrewPoint(pose, "nose" | "eye" | "back" | "tail") -> world point. Pure: no clocks, no randomness.
import { sdfObject, sdSphere, sdCapsule, sdEllipsoid, sdRoundCone, smin, setPart, clamp01, noise3 } from "./sdf.js";
import { rotY, tr3, ap3 } from "./sdf-assets.js";

const { sin, cos, abs, min, max, PI } = Math;
const TAU = PI * 2;
export const SHREW_COAT = { back: [0.46, 0.38, 0.3], side: [0.56, 0.48, 0.4], belly: [0.76, 0.74, 0.7], nose: [0.86, 0.55, 0.52], ear: [0.66, 0.5, 0.46],
  eye: [0.03, 0.025, 0.025], foot: [0.74, 0.6, 0.54], tail: [0.5, 0.42, 0.36], whisker: [0.9, 0.88, 0.84] };
const NECK = [0.24, 0.2, 0];
const BODY = 1, HEAD = 2, NOSE = 3, EAR = 4, EYE = 5, FOOT = 6, TAIL = 7, WHISK = 8;

function frame(pose) {
  const P = { pos: [0, 0, 0], yaw: 0, scale: 1, sniff: 0, breath: 0, tail: 0, ...pose };
  P.head = { yaw: 0, pitch: 0, ...(pose.head || {}) };
  return { P, RT: tr3(rotY(P.yaw)), R: rotY(P.yaw) };
}
/** shrew space -> head space (the head turns and nods about the neck). */
function toHead(P, x, y, z, out) {
  const cy = cos(P.head.yaw), sy = sin(P.head.yaw), cp = cos(P.head.pitch), sp = sin(P.head.pitch);
  const nx = x - NECK[0], ny = y - NECK[1], nz = z - NECK[2];
  const hx = nx * cy + nz * sy, hz = -nx * sy + nz * cy;
  out[0] = hx * cp + ny * sp; out[1] = -hx * sp + ny * cp; out[2] = hz;
}

export function shrew(pose = {}) {
  const { P, RT } = frame(pose);
  const C = { ...SHREW_COAT, ...(pose.coat || {}) };
  const q = [0, 0, 0], hq = [0, 0, 0];
  const tw = sin(P.sniff * TAU), tw2 = sin(P.sniff * TAU * 2 + 1);
  const br = 1 + 0.03 * sin(P.breath * TAU);
  // the snout's tip (head space): it twitches up and to the side as the shrew sniffs
  const tip = [0.47, -0.05 + 0.02 * tw2, 0.025 * tw];
  // whiskers (head space): from the snout's sides, fanning out and forward
  const WH = [];
  for (const s of [1, -1]) for (let k = 0; k < 4; k++) {
    const a0 = [0.36 + 0.02 * k, -0.04 - 0.01 * k, s * 0.03];
    const sp = 0.25 + 0.22 * k + 0.08 * tw2 * s;
    WH.push([a0, [a0[0] + 0.08 + 0.05 * cos(sp), a0[1] + 0.03 - 0.025 * k, s * (0.06 + 0.13 * sin(sp + 0.6))]]);
  }
  const map = (px, py, pz) => {
    ap3(RT, px, py, pz, q);
    const x = q[0], y = q[1], z = q[2];
    // the body: a slender loaf, higher at the rump, no neck
    let d = smin(sdEllipsoid(x - 0.02, y - 0.17, z, 0.34 * br, 0.15 * br, 0.16 * br), sdEllipsoid(x + 0.22, y - 0.16, z, 0.2, 0.16, 0.17), 0.08);
    let p = BODY;
    // legs and feet: short, mostly hidden under the fur
    for (const [hx, fx, s] of [[0.2, 0.24, 1], [0.2, 0.24, -1], [-0.22, -0.2, 1], [-0.22, -0.2, -1]]) {
      const dl = sdCapsule(x, y, z, hx, 0.08, s * 0.08, fx, 0.025, s * 0.095, 0.034);
      if (dl < d) { d = dl; p = BODY; }
      const df = sdEllipsoid(x - fx - 0.025, y - 0.01, z - s * 0.1, 0.036, 0.011, 0.022);
      if (df < d) { d = df; p = FOOT; }
    }
    // the tail, swaying a little
    if (x < -0.3) {
      const sw = P.tail;
      const t0 = [-0.36, 0.13, 0], t1 = [-0.7, 0.08, 0.06 * sin(sw)], t2 = [-1.08, 0.05, 0.16 * sin(sw + 0.4)];
      const dt = min(sdCapsule(x, y, z, t0[0], t0[1], t0[2], t1[0], t1[1], t1[2], 0.032), sdCapsule(x, y, z, t1[0], t1[1], t1[2], t2[0], t2[1], t2[2], 0.02));
      if (dt < d) { d = smin(d, dt, 0.03); p = dt < d + 0.01 ? TAIL : p; }
    }
    // the head
    toHead(P, x, y, z, hq);
    const X = hq[0], Y = hq[1], Z = hq[2], aZ = abs(Z);
    if (X > -0.2 && X < 0.8) {
      const dh = sdEllipsoid(X - 0.1, Y, Z, 0.17, 0.12, 0.125);
      if (dh < d) { d = smin(d, dh, 0.06); p = HEAD; } else d = smin(d, dh, 0.06);
      const ds = sdRoundCone(X, Y, Z, 0.2, -0.01, 0, tip[0], tip[1], tip[2], 0.07, 0.018);
      if (ds < d) { d = smin(d, ds, 0.04); p = X > tip[0] - 0.035 ? NOSE : HEAD; }
      // ears: rounded flaps standing out behind the eyes
      const de = sdEllipsoid(X - 0.02, Y - 0.1, aZ - 0.095, 0.025, 0.055, 0.05);
      if (de < d) { d = de; p = EAR; }
      // eyes: tiny beads in the fur
      const dy = sdSphere(X - 0.17, Y - 0.045, aZ - 0.085, 0.017);
      if (dy < d) { d = dy; p = EYE; }
      for (const w of WH) {
        const dw = sdCapsule(X, Y, Z, w[0][0], w[0][1], w[0][2], w[1][0], w[1][1], w[1][2], 0.003);
        if (dw < d) { d = dw; p = WHISK; }
      }
    }
    setPart(p);
    return d;
  };
  const material = (h) => {
    ap3(RT, h.lx, h.ly, h.lz, q);
    const x = q[0], y = q[1], z = q[2];
    h.spec = 0.08; h.shin = 12; h.rim = 1.5; h.wrap = 0.35;
    let c;
    if (h.part === BODY || h.part === HEAD) {
      // grey-brown above, paler sides, a pale grey belly; a fine fur grain along the body
      const up = clamp01((y - 0.1) / 0.16 + 0.15 * (abs(z) < 0.08 ? 1 : 0));
      c = up > 0.6 ? C.back : up > 0.3 ? C.side : C.belly;
      const n = noise3(x * 60, y * 22, z * 22, 7);
      const k = 0.9 + 0.2 * n;
      c = [c[0] * k, c[1] * k, c[2] * k];
    } else if (h.part === NOSE) { c = C.nose; h.spec = 0.6; h.shin = 30; }
    else if (h.part === EAR) { c = C.ear; h.wrap = 0.5; }
    else if (h.part === EYE) { c = C.eye; h.spec = 1.4; h.shin = 80; h.rim = 0.3; }
    else if (h.part === FOOT) { c = C.foot; }
    else if (h.part === TAIL) { const r = sin(x * 160) > 0.6 ? 0.9 : 1; c = [C.tail[0] * r, C.tail[1] * r, C.tail[2] * r]; }
    else { c = C.whisker; h.rim = 2; }
    h.r = c[0]; h.g = c[1]; h.b = c[2];
  };
  return sdfObject({ id: pose.id || "shrew", map, bound: [-0.2, 0.2, 0, 0.98], origin: P.pos, scale: P.scale, material, minPx: 0.25 });
}

/** World position of "nose" (the snout tip), "eye", "back" (the top of the back) or "tail" (its tip). */
export function shrewPoint(pose, name = "nose") {
  const { P, R } = frame(pose);
  const cy = cos(P.head.yaw), sy = sin(P.head.yaw), cp = cos(P.head.pitch), sp = sin(P.head.pitch);
  const fromHead = (v) => { const x1 = v[0] * cp - v[1] * sp, y1 = v[0] * sp + v[1] * cp; return [NECK[0] + x1 * cy - v[2] * sy, NECK[1] + y1, NECK[2] + x1 * sy + v[2] * cy]; };
  const pts = { nose: fromHead([0.47, -0.05, 0]), eye: fromHead([0.17, 0.045, 0.085]), back: [0, 0.32, 0], tail: [-1.08, 0.05, 0] };
  const v = pts[name] || [0, 0, 0], w = [0, 0, 0];
  ap3(R, v[0], v[1], v[2], w);
  return [P.pos[0] + w[0] * P.scale, P.pos[1] + w[1] * P.scale, P.pos[2] + w[2] * P.scale];
}

export const meta = [
  { name: "sdfShrew.shrew", tags: ["3d", "sdf", "animal", "mammal", "shrew", "rig"],
    params: { head: "{yaw,pitch}", sniff: "0-1 phase", breath: "0-1 phase", tail: "rad sway", scale: "world units per body length" },
    note: "a shrew after the Etruscan shrew: slender body, long pink-tipped mobile snout with a whisker fan, tiny bead eyes, large rounded ears, short legs with pale feet, tail two thirds the body; grey-brown back, pale grey belly; no painted face; shrewPoint for the nose, eye, back and tail" },
];
