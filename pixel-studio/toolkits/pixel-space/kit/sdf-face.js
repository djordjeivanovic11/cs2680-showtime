// A friendly kid for the SDF renderer (kit/sdf.js), built for faces seen from mid distance: a stylised head with real 3D eyes
// in sockets (kit/sdf-eye.js eyeMaterial: the iris follows the melanin level), upper and lower lids that blink as shells round
// the eyeball, brows, a nose, a smile or an open grin, freckles and cheeks drawn on the skin, a bob of hair (which fans out on
// the ground when lying down), a neck, a T-shirt, arms and legs (small at the distances they are seen; no close-up hands).
//
// Head space: unit = about the head's half-height; +z out of the face, +y to the crown, +x the kid's left. Eyes at (+-0.3,
// 0.03, 0.5), radius 0.2 (big, stylised). The body hangs below the head along -y.
// pose = {
//   pos [x,y,z] world position of the head centre, scale (world units per head unit, default 1),
//   lying: true = lying on its back on the ground (the face looks up along world +y, the crown points to world -z, the body
//          runs toward +z), false = standing upright (the face looks along world +z after `yaw`),
//   yaw (rad, upright only), head: { turn, nod, tilt } small head rotations (rad), body: true/false (draw the body),
//   face: { blink 0-1, look [x,y] -1..1, mood "smile"|"grin"|"wow", melanin 0-1 (0 blue .35 green .65 hazel 1 brown), pupil },
//   look: { skin, cheek, hair, hairLight, shirt, shirtDark, shorts, shoes, brow, freckles 0-1 }
// }
// Exports: kidFace(pose) -> sdfObject; kidEye(pose, side) -> { c: world centre, r: world radius } of an eye (side "l"|"r",
// the kid's own left or right); kidPoint(pose, [hx,hy,hz]) -> world point of a head-space point. KID_LOOKS.
// Pure functions: no clocks, no randomness except integer hashes.

import { sdfObject, sdSphere, sdCapsule, sdEllipsoid, smin, smax, setPart, clamp01, mix, smoothstep, noise3 } from "./sdf.js";
import { eyeMaterial } from "./sdf-eye.js";

const { sqrt, abs, min, max, sin, cos, atan2, floor, PI } = Math;
const fract = (v) => v - floor(v);
const h2 = (a, b, s = 0) => fract(sin(a * 127.1 + b * 311.7 + s * 74.7) * 43758.5453);

export const KID_LOOKS = {
  meadow: { skin: [0.95, 0.7, 0.56], cheek: [0.98, 0.5, 0.46], hair: [0.66, 0.3, 0.12], hairLight: [0.9, 0.5, 0.22], shirt: [0.99, 0.76, 0.2], shirtDark: [0.86, 0.56, 0.1],
    shorts: [0.3, 0.36, 0.5], shoes: [0.97, 0.96, 0.93], brow: [0.5, 0.22, 0.1], freckles: 1 },
};

// parts
const SKIN = 1, HAIR = 2, SHIRT = 3, SHORTS = 4, SHOES = 5, EYE_L = 6, EYE_R = 7, LID = 8, HAIRFAN = 9;
export const EYE_C = [0.31, -0.01, 0.5], EYE_R0 = 0.235;

function rotYXZ(p, turn, nod, tilt) {
  // inverse head rotation about the head centre: undo tilt (z), then nod (x), then turn (y)
  let [x, y, z] = p;
  if (tilt) { const c = cos(-tilt), s = sin(-tilt); [x, y] = [x * c - y * s, x * s + y * c]; }
  if (nod) { const c = cos(-nod), s = sin(-nod); [y, z] = [y * c - z * s, y * s + z * c]; }
  if (turn) { const c = cos(-turn), s = sin(-turn); [x, z] = [x * c + z * s, -x * s + z * c]; }
  return [x, y, z];
}
function rotFwd(p, turn, nod, tilt) {
  let [x, y, z] = p;
  if (turn) { const c = cos(turn), s = sin(turn); [x, z] = [x * c + z * s, -x * s + z * c]; }
  if (nod) { const c = cos(nod), s = sin(nod); [y, z] = [y * c - z * s, y * s + z * c]; }
  if (tilt) { const c = cos(tilt), s = sin(tilt); [x, y] = [x * c - y * s, x * s + y * c]; }
  return [x, y, z];
}
/** world offset (object-local, already divided by scale) -> body space (head centre at origin) */
function toBody(x, y, z, P) {
  if (P.lying) return [x, -z, y];
  const c = cos(-(P.yaw || 0)), s = sin(-(P.yaw || 0));
  return [x * c + z * s, y, -x * s + z * c];
}
function fromBody(b, P) {
  if (P.lying) return [b[0], b[2], -b[1]];
  const c = cos(P.yaw || 0), s = sin(P.yaw || 0);
  return [b[0] * c + b[2] * s, b[1], -b[0] * s + b[2] * c];
}
const lidAngles = (f) => {
  const blink = clamp01(f.blink || 0);
  const mood = f.mood || "smile";
  const up0 = mood === "wow" ? 0.78 : mood === "grin" ? 1.0 : 0.88;   // upper lid edge, rad from the head's up axis
  const lo0 = mood === "grin" ? 1.12 : 0.98;                        // lower lid edge, rad from the down axis
  return { up: mix(up0, 1.86, blink), lo: mix(lo0, 1.36, blink) };
};

/** The head (in head space): skull, jaw, cheeks, chin, nose, ears; eye sockets carved. */
function headDist(x, y, z) {
  // a big round skull, a small soft lower face, round cheeks, a little chin, a button nose, small ears
  let d = sdEllipsoid(x, y - 0.14, z + 0.04, 0.84, 0.88, 0.84);
  d = smin(d, sdEllipsoid(x, y + 0.3, z - 0.1, 0.56, 0.44, 0.56), 0.3);
  const ax = abs(x);
  d = smin(d, sdSphere(ax - 0.33, y + 0.2, z - 0.42, 0.2), 0.16);
  d = smin(d, sdSphere(x, y + 0.6, z - 0.32, 0.15), 0.18);
  d = smin(d, sdEllipsoid(x, y + 0.2, z - 0.79, 0.06, 0.05, 0.05), 0.07);
  // sockets
  d = smax(d, -(sdSphere(ax - EYE_C[0], y - EYE_C[1], z - EYE_C[2], EYE_R0 + 0.022)), 0.04);
  return d;
}
function hairDist(x, y, z, lying) {
  // a bob: the skull inflated, kept above a hairline that is high at the forehead (with a fringe) and low at the back and sides
  const shell = sdEllipsoid(x, y - 0.16, z + 0.07, 0.9, 0.98, 0.93);
  const front = smoothstep(0.05, 0.6, z);
  const fringe = 0.4 + 0.035 * sin(x * 16) - 0.06 * (1 - abs(x) / 0.9);
  const hl = mix(-0.6, fringe, front);
  let d = max(shell, hl - y);
  if (lying) {
    // fanned out on the ground behind the head
    const fan = sdEllipsoid(x, y - 0.3, z + 0.62, 1.12, 1.05, 0.26);
    d = smin(d, max(fan, -y - 0.35), 0.1);
  }
  return d;
}
function bodyDist(x, y, z, P) {
  // neck, T-shirt torso, sleeves, arms, shorts, legs, shoes (body space); returns [dist, part]
  let d = sdCapsule(x, y, z, 0, -0.55, -0.12, 0, -1.15, -0.18, 0.27), p = SKIN;
  const tor = smin(sdCapsule(x, y, z, -0.78, -1.3, -0.25, 0.78, -1.3, -0.25, 0.3), sdEllipsoid(x, y + 1.78, z + 0.28, 0.86, 0.72, 0.4), 0.3);
  if (tor < d + 0.04) p = SHIRT;
  d = smin(d, tor, 0.1);
  const ax = abs(x);
  const slv = sdCapsule(ax, y, z, 0.86, -1.36, -0.28, 1.04, -1.95, -0.32, 0.22);
  if (slv < d) p = SHIRT;
  d = smin(d, slv, 0.06);
  const arm = sdCapsule(ax, y, z, 1.04, -1.9, -0.32, 1.1, -2.55, -0.32, 0.14);
  const fore = sdCapsule(ax, y, z, 1.1, -2.55, -0.32, 1.04, -3.2, -0.3, 0.12);
  const hand = sdEllipsoid(ax - 1.03, y + 3.4, z + 0.3, 0.12, 0.19, 0.09);
  const a = min(min(arm, fore), hand);
  if (a < d) p = SKIN;
  d = smin(d, a, 0.04);
  const hip = sdEllipsoid(x, y + 2.55, z + 0.3, 0.82, 0.55, 0.4);
  if (hip < d) p = SHORTS;
  d = smin(d, hip, 0.12);
  const thigh = sdCapsule(ax, y, z, 0.42, -2.6, -0.3, 0.46, -3.35, -0.3, 0.27);
  if (thigh < d) p = SHORTS;
  d = smin(d, thigh, 0.05);
  const shin = sdCapsule(ax, y, z, 0.46, -3.35, -0.3, 0.5, -4.7, -0.32, 0.19);
  if (shin < d) p = SKIN;
  d = smin(d, shin, 0.04);
  const shoe = sdEllipsoid(ax - 0.52, y + 4.86, z + 0.18, 0.2, 0.18, 0.3);
  if (shoe < d) p = SHOES;
  d = min(d, shoe);
  return [d, p];
}

/** The kid as one sdfObject. */
export function kidFace(pose = {}) {
  const P = { pos: [0, 0, 0], scale: 1, lying: false, yaw: 0, body: true, ...pose };
  const H = { turn: 0, nod: 0, tilt: 0, ...(P.head || {}) };
  const F = { blink: 0, look: [0, 0], mood: "smile", melanin: 0, pupil: 0.32, ...(P.face || {}) };
  const L = { ...KID_LOOKS.meadow, ...(P.look || {}) };
  const lid = lidAngles(F);
  const cu = cos(lid.up), cl = cos(lid.lo);
  const gz = (() => { const g = [F.look[0] * 0.38, F.look[1] * 0.32, 1]; const l = Math.hypot(g[0], g[1], g[2]); return [g[0] / l, g[1] / l, g[2] / l]; })();
  const map = (wx, wy, wz) => {
    const b = toBody(wx, wy, wz, P);
    // the body (not rotated with the head)
    let dist = 1e9, part = SKIN;
    if (P.body) {
      const bb = sqrt(b[0] * b[0] + (b[1] + 2.6) ** 2 + (b[2] + 0.25) ** 2) - 2.75;
      if (bb > 0.4) dist = bb; else { const r = bodyDist(b[0], b[1], b[2], P); dist = r[0]; part = r[1]; }
    }
    // the head group (rotated about the head centre)
    const q = rotYXZ(b, H.turn, H.nod, H.tilt);
    const hb = sqrt(q[0] * q[0] + (q[1] - 0.05) ** 2 + (q[2] + (P.lying ? 0.2 : 0)) ** 2) - (P.lying ? 1.5 : 1.1);
    if (hb > 0.3) { if (hb < dist) { dist = hb; part = SKIN; } setPart(part); return dist; }
    const [x, y, z] = q;
    let d = headDist(x, y, z);
    let p = SKIN;
    const hr = hairDist(x, y, z, P.lying);
    if (hr < d) p = (P.lying && z < -0.3 && y < 0.6) ? HAIRFAN : HAIR;
    d = smin(d, hr, 0.03);
    // eyes and lids
    for (const sx of [1, -1]) {
      const ex = x - sx * EYE_C[0], ey = y - EYE_C[1], ez = z - EYE_C[2];
      const r = sqrt(ex * ex + ey * ey + ez * ez);
      const eye = r - EYE_R0;
      if (eye < d) { d = eye; p = sx > 0 ? EYE_L : EYE_R; }
      if (r < EYE_R0 + 0.12) {
        const sh = abs(r - (EYE_R0 + 0.018)) - 0.02;
        const front = -(ez + 0.06);
        const up = max(max(sh, cu * r - ey), front);
        const lo = max(max(sh, cl * r + ey), front);
        const ld = min(up, lo);
        if (ld < d + 0.01) p = LID;
        d = smin(d, ld, 0.02);
      }
    }
    if (d < dist) { dist = d; part = p; }
    setPart(part);
    return dist;
  };
  const material = (h) => {
    const b = toBody(h.lx, h.ly, h.lz, P);
    const q = rotYXZ(b, H.turn, H.nod, H.tilt);
    const [x, y, z] = q;
    const part = h.part;
    if (part === EYE_L || part === EYE_R) {
      const sx = part === EYE_L ? 1 : -1;
      const e = [(x - sx * EYE_C[0]) / EYE_R0, (y - EYE_C[1]) / EYE_R0, (z - EYE_C[2]) / EYE_R0];
      eyeMaterial(h, e, { gaze: gz, melanin: F.melanin, pupil: F.pupil, seed: sx > 0 ? 3 : 5 });
      // lid shadow on the eyeball's top
      const shade = smoothstep(cu + 0.25, cu - 0.05, e[1]) * 0.0 + smoothstep(cos(lid.up + 0.25), cu, e[1]) * 0.55;
      h.r *= 1 - shade; h.g *= 1 - shade; h.b *= 1 - shade;
      h.ao = 1;
      return;
    }
    if (part === HAIR || part === HAIRFAN) {
      // strands flowing from the crown: stripes along the direction away from the crown
      const a = atan2(x, z + 0.2), el = y;
      const s = noise3(a * 9, el * 1.2, 0, 7) * 0.6 + noise3(a * 23, el * 2.5, 1, 9) * 0.4;
      const k = smoothstep(0.35, 0.75, s);
      h.r = mix(L.hair[0], L.hairLight[0], k * 0.7); h.g = mix(L.hair[1], L.hairLight[1], k * 0.7); h.b = mix(L.hair[2], L.hairLight[2], k * 0.7);
      h.spec = 0.35; h.shin = 26; h.rim = 0.55;
      if (part === HAIRFAN) { const fs = noise3(atan2(x, y - 0.3) * 12, sqrt(x * x + (y - 0.3) ** 2) * 2, 3, 4); const kk = smoothstep(0.3, 0.8, fs); h.r = mix(L.hair[0] * 0.85, L.hairLight[0], kk * 0.6); h.g = mix(L.hair[1] * 0.85, L.hairLight[1], kk * 0.6); h.b = mix(L.hair[2] * 0.85, L.hairLight[2], kk * 0.6); }
      return;
    }
    if (part === SHIRT) {
      h.r = L.shirt[0]; h.g = L.shirt[1]; h.b = L.shirt[2]; h.wrap = 0.2;
      // a darker collar band and a soft fold
      if (y > -1.15 && y < -1.02) { h.r = L.shirtDark[0]; h.g = L.shirtDark[1]; h.b = L.shirtDark[2]; }
      return;
    }
    if (part === SHORTS) { h.r = L.shorts[0]; h.g = L.shorts[1]; h.b = L.shorts[2]; return; }
    if (part === SHOES) { h.r = L.shoes[0]; h.g = L.shoes[1]; h.b = L.shoes[2]; h.spec = 0.3; return; }
    // skin (and lids)
    h.r = L.skin[0]; h.g = L.skin[1]; h.b = L.skin[2]; h.wrap = 0.35; h.spec = 0.18; h.shin = 16;
    if (part === LID) {
      // the lash line: a dark edge where each lid meets the eye
      for (const sx of [1, -1]) {
        const ex = x - sx * EYE_C[0], ey = y - EYE_C[1], ez = z - EYE_C[2];
        const r = sqrt(ex * ex + ey * ey + ez * ez) || 1;
        if (abs(ex) > 0.3) continue;
        const eu = abs(cu * r - ey) / r, el = abs(cl * r + ey) / r;
        if (eu < 0.07 || el < 0.05) { const k = eu < 0.07 ? 1 - eu / 0.07 : 0.6 * (1 - el / 0.05); h.r = mix(h.r, 0.24, k); h.g = mix(h.g, 0.12, k); h.b = mix(h.b, 0.08, k); }
      }
      return;
    }
    if (z < 0.25 || y < -1.0) return;
    const ax = abs(x);
    // the nose: no ink outline or occlusion ring (it reads as a ball otherwise)
    if (ax < 0.16 && y > -0.32 && y < -0.08 && z > 0.66) { h.outlineMul = 0; h.ao = 0.92; }
    // cheeks
    const ck = 1 - smoothstep(0.0, 0.16, sqrt((ax - 0.42) ** 2 + ((y + 0.26) * 1.4) ** 2));
    h.r = mix(h.r, L.cheek[0], ck * 0.45); h.g = mix(h.g, L.cheek[1], ck * 0.45); h.b = mix(h.b, L.cheek[2], ck * 0.45);
    // freckles across the nose and cheeks
    if (L.freckles > 0 && y < 0.02 && y > -0.34 && ax < 0.55 && ax > 0.08) {
      const gx = floor(x / 0.06), gy = floor(y / 0.06);
      const hh = h2(gx, gy, 11);
      if (hh > 0.8) { const fx = (fract(x / 0.06) - 0.5), fy = (fract(y / 0.06) - 0.5); if (fx * fx + fy * fy < 0.05) { h.r = mix(h.r, 0.76, 0.6); h.g = mix(h.g, 0.46, 0.6); h.b = mix(h.b, 0.3, 0.6); } }
    }
    // brows: thin soft arches
    const bu = (ax - 0.3) / 0.15;
    if (abs(bu) < 1) {
      const by = EYE_C[1] + 0.31 + (F.mood === "wow" ? 0.06 : 0) - 0.05 * bu * bu - 0.012 * bu;
      const th = 0.024 * sqrt(1 - bu * bu) + 0.006;
      if (abs(y - by) < th) { h.r = L.brow[0]; h.g = L.brow[1]; h.b = L.brow[2]; return; }
    }
    // mouth
    const mood = F.mood;
    if (mood === "grin" || mood === "wow") {
      const w = mood === "wow" ? 0.075 : 0.2;
      const u = x / w;
      if (abs(u) < 1) {
        const top = mood === "wow" ? -0.43 + 0.055 * sqrt(1 - u * u) : -0.405 + 0.06 * u * u;
        const bot = mood === "wow" ? -0.43 - 0.06 * sqrt(1 - u * u) : -0.405 - 0.15 * (1 - u * u);
        if (y < top && y > bot) {
          h.r = 0.36; h.g = 0.08; h.b = 0.1; h.spec = 0;
          if (mood === "grin" && y > top - 0.045) { h.r = 0.98; h.g = 0.97; h.b = 0.93; }
          else if (y < bot + 0.05) { h.r = 0.92; h.g = 0.42; h.b = 0.46; }
          return;
        }
        if ((abs(y - top) < 0.018 || abs(y - bot) < 0.02) && y < top + 0.02 && y > bot - 0.02) { h.r = mix(h.r, 0.82, 0.5); h.g = mix(h.g, 0.4, 0.5); h.b = mix(h.b, 0.38, 0.5); }
      }
    } else {
      const u = x / 0.17;
      if (abs(u) < 1) {
        const my = -0.43 + 0.06 * u * u * u * u + 0.03 * u * u;
        if (abs(y - my) < 0.016) { h.r = 0.5; h.g = 0.16; h.b = 0.14; return; }
        if (y < my && y > my - 0.05 && abs(u) < 0.7) { h.r = mix(h.r, 0.92, 0.25); h.g = mix(h.g, 0.5, 0.25); h.b = mix(h.b, 0.48, 0.25); }
      }
    }
  };
  const S = P.scale;
  const bound = P.body ? [0, -0.2, 0, 6.2] : [0, 0, 0, 1.6];
  // the bound is in object space (world offset / scale); lying moves the body toward +z
  const bnd = P.body ? (P.lying ? [0, 0, 2.3, 3.9] : [0, -2.3, 0, 3.9]) : bound;
  return sdfObject({ id: pose.id || "kid", origin: P.pos, scale: S, bound: bnd, material, map, castShadow: true });
}

/** World centre and radius of the kid's eye (side "l" = the kid's left, at +x in head space). */
export function kidEye(pose = {}, side = "l") {
  const P = { pos: [0, 0, 0], scale: 1, lying: false, ...pose };
  const H = { turn: 0, nod: 0, tilt: 0, ...(P.head || {}) };
  const e = rotFwd([side === "l" ? EYE_C[0] : -EYE_C[0], EYE_C[1], EYE_C[2]], H.turn, H.nod, H.tilt);
  const w = fromBody(e, P);
  return { c: [P.pos[0] + w[0] * P.scale, P.pos[1] + w[1] * P.scale, P.pos[2] + w[2] * P.scale], r: EYE_R0 * P.scale };
}
/** World point of a head-space point. */
export function kidPoint(pose = {}, hp = [0, 0, 0]) {
  const P = { pos: [0, 0, 0], scale: 1, lying: false, ...pose };
  const H = { turn: 0, nod: 0, tilt: 0, ...(P.head || {}) };
  const w = fromBody(rotFwd(hp, H.turn, H.nod, H.tilt), P);
  return [P.pos[0] + w[0] * P.scale, P.pos[1] + w[1] * P.scale, P.pos[2] + w[2] * P.scale];
}

export const meta = [
  { name: "kidFace", kind: "sdf", file: "sdf-face.js", params: "pos, scale, lying, yaw, head {turn,nod,tilt}, body, face {blink, look, mood smile|grin|wow, melanin, pupil}, look", note: "a friendly kid with real 3D eyes (iris colour from melanin), blinking lids, freckles, a bob; lying on the grass or upright; mid-distance faces, no close-up hands" },
  { name: "kidEye", kind: "point", file: "sdf-face.js", params: "pose, side l|r", note: "world centre and radius of an eye, for camera dives" },
  { name: "kidPoint", kind: "point", file: "sdf-face.js", params: "pose, [hx,hy,hz]", note: "world point of a head-space point" },
];
