// YAWNING DOG (2026-11-13, Why Arcade "contagious-yawn"): kit/sdf-dog.js with a real jaw. The lower jaw is a separate bone that
// hinges below and behind the skull (face.mouth 0-1 = 0 to about 55 degrees), the mouth interior is dark red between the jaws, the
// tongue lies on the floor of the mouth and its tip lifts and curls out (face.tongue), canines show when the mouth opens, and
// face.mood "yawn" squeezes the eyes shut as a real yawn does (reference: Wikimedia Commons "Beagle yawning", "A dog yawning",
// "Black yawning dog", "Yawning German Shepherd"). face.yawn 0-1 also scrunches the brows. Everything else is as sdf-dog.js.
// Original header follows.
// A rigged 3D dog with a real face for the SDF renderer (kit/sdf.js), 2026-11-13 (Why Arcade "dog-head-tilt").
// Built for a scruffy terrier hero but parametric: coat, ear style (folded button ears, long drop ears, prick ears), muzzle
// length (1 a terrier, 0.3 a flat pug face), a scruffy beard and brows, big glossy eyes with catchlights, a black nose,
// a mouth that opens to pant with the tongue out, a short upright tail that wags, a collar, and two postures that blend
// (stand with a trot gait, sit). The head tilts about a pivot under the skull (the head-cock), each ear can perk on its
// own, the brows lift (one at a time for "puzzled"). A cheap level of detail (`lod: 1`) keeps a crowd of 40 fast.
// Pure function of its pose: no clocks, no randomness (integer hashes only).
//
// Dog space (dog units, DU): +x forward (the nose), +y up, +z the dog's left; the paws stand on y = 0. Sitting, the top of
// the head is near y = 1.25; standing, the body is about 1.2 long nose to rump. `scale` maps DU to world units (a terrier
// at about 0.35 m to the top of the head when sitting: scale 0.28). `pos` is the point on the ground under the chest.
// pose = {
//   pos [x,y,z], yaw (rad about y), scale, sit 0-1, trot 0-1, phase (gait phase, rad; drive it by distance travelled),
//   head: { yaw, pitch (+ up), tilt (+ rolls the head toward the dog's left ear) }, ears: { l, r } perk 0-1 each,
//   brows: { l, r } lift -1..1, face: { mood: "neutral"|"happy"|"focus"|"deadpan"|"wide"|"sleepy", blink 0-1, look [x,y], mouth 0-1, tongue 0-1 },
//   tail: { wag 0-1, phase (rad), up 0-1 }, coat (DOG_COATS key or object), earStyle "fold"|"drop"|"prick", muzzle 0.3-1.2,
//   collar: [r,g,b] | null, glow 0-1 (tennis-ball yellow light, for the dogs a film picks out), lod 0|1, bob (DU)
// }
// Exports dog(pose) -> sdfObject, dogPoint(pose, which) -> world point ("mouth", "head", "nose", "chest", "top"),
// DOG_COATS. Not registered in kit/index.js (a new file, kept apart from the shared index during parallel film work).
import { sdfObject, sdSphere, sdRoundCone, smin, smax, setPart, clamp01, mix, smoothstep, noise3, render3d } from "./sdf.js";
import { rotY, rotZ, rotX, mul3, tr3, ap3 } from "./sdf-assets.js";

const { sqrt, abs, max, min, sin, cos } = Math;

export const DOG_COATS = {
  // the hero: a wheaten terrier with a grizzled saddle, cream beard and socks, darker ears
  terrier: { base: [0.86, 0.62, 0.38], saddle: [0.4, 0.33, 0.28], cream: [0.97, 0.9, 0.76], ear: [0.6, 0.4, 0.25], brow: [0.72, 0.6, 0.48], nose: [0.08, 0.06, 0.06], iris: [0.32, 0.17, 0.07] },
  jack: { base: [0.96, 0.94, 0.9], saddle: [0.66, 0.38, 0.18], cream: [0.98, 0.97, 0.94], ear: [0.66, 0.38, 0.18], brow: [0.96, 0.94, 0.9], nose: [0.1, 0.07, 0.07], iris: [0.28, 0.15, 0.06], patchHead: true },
  blacktan: { base: [0.22, 0.18, 0.17], saddle: [0.14, 0.12, 0.12], cream: [0.78, 0.5, 0.26], ear: [0.18, 0.15, 0.14], brow: [0.82, 0.54, 0.28], nose: [0.07, 0.05, 0.05], iris: [0.3, 0.16, 0.07] },
  cream: { base: [0.98, 0.88, 0.68], saddle: [0.92, 0.78, 0.56], cream: [1.0, 0.95, 0.84], ear: [0.9, 0.72, 0.5], brow: [1.0, 0.95, 0.84], nose: [0.12, 0.08, 0.07], iris: [0.3, 0.17, 0.07] },
  choc: { base: [0.48, 0.28, 0.17], saddle: [0.36, 0.2, 0.12], cream: [0.72, 0.5, 0.36], ear: [0.36, 0.2, 0.12], brow: [0.6, 0.38, 0.25], nose: [0.2, 0.11, 0.08], iris: [0.42, 0.26, 0.1] },
  grey: { base: [0.66, 0.66, 0.68], saddle: [0.42, 0.42, 0.46], cream: [0.9, 0.9, 0.9], ear: [0.38, 0.38, 0.42], brow: [0.9, 0.9, 0.9], nose: [0.08, 0.07, 0.08], iris: [0.3, 0.18, 0.08] },
  ginger: { base: [0.92, 0.5, 0.2], saddle: [0.76, 0.36, 0.14], cream: [0.99, 0.9, 0.76], ear: [0.78, 0.38, 0.14], brow: [0.98, 0.84, 0.66], nose: [0.12, 0.07, 0.06], iris: [0.3, 0.16, 0.06] },
  pug: { base: [0.9, 0.78, 0.58], saddle: [0.84, 0.7, 0.5], cream: [0.95, 0.86, 0.68], ear: [0.18, 0.14, 0.13], brow: [0.86, 0.74, 0.55], nose: [0.1, 0.08, 0.08], iris: [0.25, 0.13, 0.06], mask: [0.2, 0.16, 0.15] },
};

const BODY = 0, SKULL = 1, EAR = 2, MUZ = 3, NOSE = 4, CREAM = 5, BROW = 6, TONGUE = 7, LEG = 8, PAW = 9, TAIL = 10, COLLAR = 11, MOUTH = 12, TEETH = 13;
const HR = 0.24;                       // skull radius (DU)
const lerp3 = (a, b, u) => [mix(a[0], b[0], u), mix(a[1], b[1], u), mix(a[2], b[2], u)];
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const nrm = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

/** The skeleton in dog space before the root yaw: joints, head pivot and head rotation. */
function skeleton(P) {
  const s = clamp01(P.sit || 0), tr = clamp01(P.trot || 0), ph = P.phase || 0;
  const bob = (P.bob || 0) + abs(sin(ph)) * 0.025 * tr;
  const C = add(lerp3([0.24, 0.5, 0], [0.14, 0.56, 0], s), [0, bob, 0]);
  const Pv = add(lerp3([-0.26, 0.48, 0], [-0.16, 0.25, 0], s), [0, bob, 0]);
  const Hc = add(lerp3([0.48, 0.86, 0], [0.32, 1.0, 0], s), [0, bob, 0]);
  const pivot = add(Hc, [-0.06, -0.13, 0]);
  const head = { yaw: 0, pitch: 0, tilt: 0, ...P.head };
  const Rh = mul3(rotY(head.yaw), mul3(rotZ(head.pitch), rotX(head.tilt)));
  return { s, tr, ph, C, Pv, Hc, pivot, Rh };
}

function coatOf(c) { return typeof c === "string" ? DOG_COATS[c] || DOG_COATS.terrier : { ...DOG_COATS.terrier, ...(c || {}) }; }

/** A head-local point (origin at the skull centre, before the tilt) to dog space. */
function headPt(S, v, out = [0, 0, 0]) {
  const q = [S.Hc[0] + v[0] - S.pivot[0], S.Hc[1] + v[1] - S.pivot[1], S.Hc[2] + v[2] - S.pivot[2]];
  ap3(S.Rh, q[0], q[1], q[2], out);
  out[0] += S.pivot[0]; out[1] += S.pivot[1]; out[2] += S.pivot[2];
  return out;
}

/** World point of a part of the dog: "mouth" (where a carried toy sits), "head", "nose", "chest", "top" (above the head). */
export function dogPoint(pose = {}, which = "head") {
  const S = skeleton(pose);
  const ml = 0.16 * (pose.muzzle ?? 1);
  const v = which === "mouth" ? [0.14 + ml * 0.8, -0.16, 0] : which === "nose" ? [0.205 + ml, -0.05, 0] : which === "top" ? [0, 0.34, 0] : which === "chest" ? null : [0, 0, 0];
  const p = v ? headPt(S, v) : S.C.slice();
  const R = rotY(pose.yaw || 0), o = [0, 0, 0];
  ap3(R, p[0], p[1], p[2], o);
  const sc = pose.scale ?? 1, pos = pose.pos || [0, 0, 0];
  return [pos[0] + o[0] * sc, pos[1] + o[1] * sc, pos[2] + o[2] * sc];
}

export function dog(pose = {}) {
  const P = { pos: [0, 0, 0], yaw: 0, scale: 1, lod: 0, glow: 0, earStyle: "fold", muzzle: 1, collar: [0.18, 0.55, 0.62], ...pose };
  const coat = coatOf(P.coat);
  const face = { mood: "neutral", blink: 0, look: [0, 0], mouth: 0, tongue: 0, ...pose.face };
  const ears = { l: 0, r: 0, ...pose.ears };
  const brows = { l: 0, r: 0, ...pose.brows };
  const tail = { wag: 0, phase: 0, up: 1, ...pose.tail };
  const S = skeleton(P);
  const lod = P.lod | 0;
  const Ry = rotY(P.yaw), RyT = tr3(Ry);
  const tmp = [0, 0, 0];
  const W = (p) => { ap3(Ry, p[0], p[1], p[2], tmp); return [tmp[0], tmp[1], tmp[2]]; };      // dog space -> object local
  const HW = (v) => W(headPt(S, v));
  const RC = [], SP = [], EARS = [];
  const rc = (a, b, ra, rb, part, fuzz = 0) => RC.push({ a, b, ra, rb, part, fuzz });
  const sp = (c, r, part, fuzz = 0) => SP.push({ c, r, part, fuzz });
  const ml = 0.16 * P.muzzle;

  // --- head ---
  sp(HW([0, 0, 0]), HR, SKULL);
  { const m0 = clamp01((pose.face || {}).mouth || 0); sp(HW([0.03 - 0.03 * m0, -0.07 + 0.085 * m0, 0.11]), 0.15 - 0.035 * m0, SKULL); sp(HW([0.03 - 0.03 * m0, -0.07 + 0.085 * m0, -0.11]), 0.15 - 0.035 * m0, SKULL); }   // cheeks
  sp(HW([-0.04, 0.2, 0.04]), 0.075, SKULL, 0.016); sp(HW([-0.06, 0.2, -0.05]), 0.07, SKULL, 0.016);   // the scruffy top-knot
  for (const [side, key] of [[1, "l"], [-1, "r"]]) {
    const lift = brows[key] || 0;
    if (lod === 0) rc(HW([0.215, 0.12 + lift * 0.04, side * 0.06]), HW([0.19, 0.145 + lift * 0.07, side * 0.15]), 0.028, 0.022, BROW, 0.008);
    // ears
    const perk = clamp01(ears[key] || 0);
    let a, b, ra, rb, nf, np;
    if (P.earStyle === "prick") { a = [-0.04, 0.16, side * 0.13]; b = [-0.02 + perk * 0.04, 0.42, side * 0.2]; ra = 0.1; rb = 0.025; nf = [1, 0.1, side * 0.3]; np = nf; }
    else if (P.earStyle === "drop") { a = [-0.03, 0.14, side * 0.2]; b = lerp3([0.04, -0.215, side * 0.24], [0.02, 0.1, side * 0.36], perk * 0.6); ra = 0.06; rb = 0.042; nf = [0.15, 0.05, side * 1]; np = [0.3, 0.6, side * 0.8]; }
    else { a = [-0.03, 0.19, side * 0.17]; b = lerp3([0.15, -0.01, side * 0.31], [0.02, 0.46, side * 0.26], perk); ra = 0.11; rb = 0.022; nf = [0.35, 0.3, side * 0.9]; np = [1, 0.12, side * 0.3]; }
    const n = nrm(lerp3(nrm(nf), nrm(np), perk));
    const nW = (() => { const q = [0, 0, 0]; ap3(S.Rh, n[0], n[1], n[2], q); ap3(Ry, q[0], q[1], q[2], q); return q; })();
    EARS.push({ a: HW(a), b: HW(b), ra, rb, n: nW });
  }
  // muzzle (upper jaw, fixed to the skull), nose, the lower jaw on its hinge, the mouth interior, tongue and teeth
  rc(HW([0.12, -0.06, 0]), HW([0.12 + ml, -0.07, 0]), 0.105, 0.088, MUZ);
  sp(HW([0.2 + ml, -0.035, 0]), 0.045, NOSE);
  const mo = clamp01(face.mouth), ja = mo * 1.0;
  const JP = [-0.06, -0.1];                                 // jaw hinge (head-local x, y)
  const jr = (px, py) => [JP[0] + px * cos(ja) + py * sin(ja), JP[1] - px * sin(ja) + py * cos(ja)];   // jaw-local (along the jaw, up) -> head-local
  const JL = 0.3 + ml * 0.8;                              // jaw length from the hinge
  const j0 = jr(0.06, -0.04), j1 = jr(JL, -0.03);
  rc(HW([j0[0], j0[1], 0]), HW([j1[0], j1[1], 0]), 0.1, 0.06, CREAM, lod ? 0 : 0.016);
  const gap = clamp01((mo - 0.04) / 0.2);
  if (mo > 0.04) {
    // the inside of the mouth: a tapering wedge between the upper lip line and the jaw, kept inside the gap so it never pokes out
    const wedge = (s0, s1) => {
      const k = (sj) => { const c = jr(sj, 0.0), upY = -0.165, mid = [c[0] - 0.01, (c[1] + upY) / 2 - 0.005]; return { mid, r: Math.max(0.012, Math.min(0.075, (upY - c[1]) / 2 - 0.03) * (0.5 + 0.5 * gap)) }; };
      const A = k(s0), Bk = k(s1);
      rc(HW([A.mid[0], A.mid[1], 0]), HW([Bk.mid[0], Bk.mid[1], 0]), A.r, Bk.r, MOUTH);
    };
    wedge(0.04, JL * 0.82);
    // teeth: both canines on each jaw, a row of small premolars and incisors above and below (lips pulled back by the gape)
    for (const side of [1, -1]) {
      const zc = side * 0.058;
      const uc = [0.12 + ml * 0.9, -0.172, zc], lc = jr(JL * 0.9, 0.05);
      rc(HW(uc), HW([uc[0] - 0.003, uc[1] - 0.04 * gap, zc]), 0.022, 0.006, TEETH);
      rc(HW([lc[0], lc[1], zc * 0.95]), HW([lc[0] + 0.004, lc[1] + 0.05 * gap, zc * 0.95]), 0.02, 0.006, TEETH);
      if (!lod) for (let k = 1; k <= 3; k++) {
        const ux = 0.12 + ml * (0.9 - 0.2 * k), lj = jr(JL * (0.9 - 0.15 * k), 0.052);
        sp(HW([ux, -0.172 - 0.012 * gap, zc * (1 - 0.05 * k)]), 0.013, TEETH);
        sp(HW([lj[0], lj[1] + 0.008 * gap, zc * (1 - 0.05 * k) * 0.95]), 0.013, TEETH);
      }
    }
    if (!lod) for (let k = -2; k <= 2; k++) {                                   // incisors across the front
      if (k === 0) continue;
      const fx = 0.12 + ml * 0.97, lj = jr(JL * 0.95, 0.052);
      sp(HW([fx, -0.168 - 0.01 * gap, k * 0.021]), 0.012, TEETH);
      sp(HW([lj[0], lj[1] + 0.006 * gap, k * 0.021]), 0.012, TEETH);
    }
  }
  const tg = clamp01(face.tongue);
  if (mo > 0.04 && lod === 0) {                             // tongue on the jaw floor, past the lower front teeth; the tip curls up
    const t0 = jr(0.08, 0.035), t1 = jr(JL * 0.7, 0.045), t2 = jr(JL * (0.97 + 0.12 * tg), 0.05 + 0.01 * tg);
    const t3 = [t2[0] + 0.015 * tg, t2[1] + 0.06 * tg];
    rc(HW([t0[0], t0[1], 0]), HW([t1[0], t1[1], 0]), 0.05, 0.042, TONGUE);
    rc(HW([t1[0], t1[1], 0]), HW([t2[0], t2[1], 0]), 0.042, 0.034, TONGUE);
    if (tg > 0.3) rc(HW([t2[0], t2[1], 0]), HW([t3[0], t3[1], 0]), 0.034, 0.026, TONGUE);
  }

  // --- body ---
  const C = W(S.C), Pv = W(S.Pv);
  sp(C, 0.22, BODY); sp(Pv, 0.2, BODY);
  rc(C, Pv, 0.2, 0.19, BODY);
  const neckTop = W(headPt(S, [-0.05, -0.1, 0]));
  rc(add(C, W([0.04, 0.08, 0])), neckTop, 0.15, 0.13, BODY);
  sp(W(add(S.C, [0.12, -0.04, 0])), 0.15, CREAM, lod ? 0 : 0.016);                   // chest fluff
  // collar ring around the neck (a torus approximated by a ring of small spheres)
  const collar = P.collar;
  if (collar) {
    const n0 = add(S.C, [0.07, 0.14, 0]), n1 = headPt(S, [-0.05, -0.1, 0]);
    const cc = lerp3(n0, n1, 0.42), ax = nrm([n1[0] - n0[0], n1[1] - n0[1], n1[2] - n0[2]]);
    const u = nrm([ax[1], -ax[0], 0]), v = [ax[1] * u[2] - ax[2] * u[1], ax[2] * u[0] - ax[0] * u[2], ax[0] * u[1] - ax[1] * u[0]];
    const N = lod ? 6 : 12;
    for (let i = 0; i < N; i++) { const a = (i / N) * 6.2832; sp(W([cc[0] + (u[0] * cos(a) + v[0] * sin(a)) * 0.14, cc[1] + (u[1] * cos(a) + v[1] * sin(a)) * 0.14, cc[2] + (u[2] * cos(a) + v[2] * sin(a)) * 0.14]), 0.035, COLLAR); }
  }
  // legs
  const s = S.s, tr = S.tr, ph = S.ph;
  for (const [side, off] of [[1, 0], [-1, Math.PI]]) {
    // front legs (diagonal pairs move together: front-left with hind-right)
    const fph = ph + off;
    const fx = sin(fph) * 0.11 * tr, fl = max(0, cos(fph)) * 0.07 * tr;
    const sh = add(S.C, [0.04, -0.08, side * 0.11]);
    const paw = lerp3([0.28 + fx, 0.05 + fl, side * 0.11], [0.24, 0.05, side * 0.1], s);
    const elbow = lerp3(sh, paw, 0.5); elbow[0] -= 0.02;
    rc(W(sh), W(elbow), 0.08, 0.068, LEG);
    rc(W(elbow), W(paw), 0.068, 0.058, LEG);
    sp(W(add(paw, [0.04, -0.005, 0])), 0.064, PAW);
    // hind legs
    const hph = ph + off + Math.PI;
    const hx = sin(hph) * 0.11 * tr, hl = max(0, cos(hph)) * 0.07 * tr;
    const hip = add(S.Pv, [0.0, -0.04, side * 0.12]);
    if (s < 0.5 || lod === 0) {
      const knee = lerp3([-0.2, 0.28, side * 0.13], [-0.04, 0.2, side * 0.16], s);
      const hpaw = lerp3([-0.3 + hx, 0.05 + hl, side * 0.12], [0.08, 0.05, side * 0.15], s);
      rc(W(hip), W(knee), 0.12, 0.075, LEG);
      rc(W(knee), W(hpaw), 0.07, 0.056, LEG);
      sp(W(add(hpaw, [0.04, -0.005, 0])), 0.064, PAW);
    }
    if (s > 0.2) sp(W(lerp3(hip, [-0.08, 0.2, side * 0.14], 0.6)), 0.16 * s, BODY);      // haunches when sitting
  }
  // tail: short and upright, wagging side to side; when sitting it sweeps the floor behind
  {
    const base = add(S.Pv, [-0.17, 0.1 - s * 0.06, 0]);
    const wagZ = sin(tail.phase) * 0.16 * tail.wag;
    const up = clamp01(tail.up) * (1 - s * 0.7);
    const mid = add(base, [-0.1 - (1 - up) * 0.08, 0.1 + up * 0.08 - s * 0.1, wagZ * 0.5]);
    const tip = add(base, [-0.16 - (1 - up) * 0.18, 0.18 + up * 0.18 - s * 0.24, wagZ]);
    rc(W(base), W(mid), 0.065, 0.05, TAIL);
    rc(W(mid), W(tip), 0.05, 0.03, TAIL, lod ? 0 : 0.02);
  }

  // --- pack for the map ---
  const prims = [];
  for (const r of RC) {
    const c = lerp3(r.a, r.b, 0.5), R = Math.hypot(r.a[0] - r.b[0], r.a[1] - r.b[1], r.a[2] - r.b[2]) / 2 + max(r.ra, r.rb) + r.fuzz;
    prims.push({ k: 0, ...r, c, R });
  }
  for (const q of SP) prims.push({ k: 1, ...q, R: q.r + q.fuzz });
  for (const e of EARS) { const c = lerp3(e.a, e.b, 0.5); prims.push({ k: 2, ...e, part: EAR, c, R: Math.hypot(e.a[0] - e.b[0], e.a[1] - e.b[1], e.a[2] - e.b[2]) / 2 + e.ra + 0.02, fuzz: 0 }); }
  // bounding sphere
  let bc = [0, 0, 0];
  for (const p of prims) bc = add(bc, p.c);
  bc = bc.map((v) => v / prims.length);
  let bR = 0;
  for (const p of prims) bR = max(bR, Math.hypot(p.c[0] - bc[0], p.c[1] - bc[1], p.c[2] - bc[2]) + p.R);
  bR += 0.05;
  const NP = prims.length;
  const K = lod ? 0.06 : 0.055;
  const map = (x, y, z) => {
    let best = 1e9, raw = 1e9, pid = 0;
    for (let i = 0; i < NP; i++) {
      const p = prims[i];
      const db = sqrt((x - p.c[0]) ** 2 + (y - p.c[1]) ** 2 + (z - p.c[2]) ** 2) - p.R;
      if (db > best + 0.12) continue;
      let d;
      if (p.k === 0) d = sdRoundCone(x, y, z, p.a[0], p.a[1], p.a[2], p.b[0], p.b[1], p.b[2], p.ra, p.rb);
      else if (p.k === 1) d = sdSphere(x - p.c[0], y - p.c[1], z - p.c[2], p.r);
      else {
        const cone = sdRoundCone(x, y, z, p.a[0], p.a[1], p.a[2], p.b[0], p.b[1], p.b[2], p.ra, p.rb);
        const pl = abs((x - p.a[0]) * p.n[0] + (y - p.a[1]) * p.n[1] + (z - p.a[2]) * p.n[2]) - 0.024;
        d = smax(cone, pl, 0.012);
      }
      if (p.fuzz > 0 && d < 0.05) d -= (noise3(x * 60, y * 44, z * 60, 7) - 0.45) * p.fuzz;   // scruff: tufts on the brows, beard, chest
      if (d < raw) { raw = d; pid = p.part; }
      const kk = p.part === EAR || p.part === NOSE || p.part === COLLAR || p.part === TONGUE || p.part === MOUTH || p.part === TEETH ? 0.012 : K;
      best = best > 1e8 ? d : smin(best, d, kk);
    }
    setPart(pid);
    return best;
  };

  // head-local frame for the face: object local -> dog space -> undo the head tilt about the pivot
  const RhT = tr3(S.Rh);
  const q = [0, 0, 0], hq = [0, 0, 0];
  const toHead = (lx, ly, lz) => {
    ap3(RyT, lx, ly, lz, q);
    ap3(RhT, q[0] - S.pivot[0], q[1] - S.pivot[1], q[2] - S.pivot[2], hq);
    hq[0] += S.pivot[0] - S.Hc[0]; hq[1] += S.pivot[1] - S.Hc[1]; hq[2] += S.pivot[2] - S.Hc[2];
    return hq;
  };
  const glow = clamp01(P.glow);
  const material = (h) => {
    const part = h.part;
    let c = coat.base;
    h.spec = 0; h.rim = 1.1; h.wrap = 0.18;
    if (part === NOSE) { h.r = coat.nose[0]; h.g = coat.nose[1]; h.b = coat.nose[2]; h.spec = 0.9; h.shin = 40; h.rim = 0.6; finish(h); return; }
    if (part === TONGUE) { h.r = 1.0; h.g = 0.5; h.b = 0.56; h.spec = 0.6; h.shin = 30; finish(h); return; }
    if (part === TEETH) { h.r = 1.0; h.g = 0.99; h.b = 0.93; h.spec = 0.5; h.shin = 40; h.rim = 0.3; h.er = 0.18; h.eg = 0.17; h.eb = 0.14; finish(h); return; }
    if (part === MOUTH) { h.r = 0.32; h.g = 0.08; h.b = 0.1; h.rim = 0; finish(h); return; }
    if (part === COLLAR) { h.r = collar[0]; h.g = collar[1]; h.b = collar[2]; h.spec = 0.35; h.wrap = 0.3; finish(h); return; }
    if (part === EAR) c = coat.ear;
    else if (part === CREAM || part === PAW) c = coat.cream;
    else if (part === BROW) c = coat.brow;
    else if (part === MUZ) c = coat.mask || coat.cream;
    else if (part === BODY || part === LEG || part === TAIL) {
      ap3(RyT, h.lx, h.ly, h.lz, q);
      // the grizzled saddle over the back, the tail's top, the legs lighter toward the paws
      const top = smoothstep(0.52, 0.66, q[1] - (S.s * (q[0] - S.Pv[0]) * 0.35));
      if (part === BODY && q[0] < S.C[0] + 0.05) c = mixC(coat.base, coat.saddle, top);
      else if (part === TAIL) c = coat.saddle;
      else if (part === LEG) c = mixC(coat.base, coat.cream, smoothstep(0.3, 0.1, q[1]));
    }
    let r = c[0], g = c[1], b = c[2];
    if (part === SKULL || part === MUZ || part === CREAM || part === BROW) {
      const hp = toHead(h.lx, h.ly, h.lz);
      if (part === SKULL) {
        if (coat.patchHead && hp[2] < -0.02 && hp[1] > -0.05) { r = coat.saddle[0]; g = coat.saddle[1]; b = coat.saddle[2]; }
        if (hp[1] > 0.12 && hp[0] < 0.1) { const k = smoothstep(0.12, 0.22, hp[1]); r = mix(r, coat.saddle[0], k * 0.7); g = mix(g, coat.saddle[1], k * 0.7); b = mix(b, coat.saddle[2], k * 0.7); }
      }
      h.r = r; h.g = g; h.b = b;
      if (hp[0] > 0.04 && part === SKULL && dogFace(h, -hp[2] / HR, hp[1] / HR, face, coat, lod)) { finish(h); return; }
      if (part === CREAM && hp[0] > 0.0 && hp[1] < -0.1) {
        // the mouth line where the beard meets the muzzle
        const my = -0.145 - face.mouth * 0.03;
        if (abs(hp[1] - my) < 0.012 && abs(hp[2]) < 0.09 && face.mouth < 0.1) { h.r = 0.22; h.g = 0.12; h.b = 0.1; finish(h); return; }
      }
      r = h.r; g = h.g; b = h.b;
    }
    // wiry fur: streaky value noise, faded out when the dog is small on screen
    if (lod === 0) {
      const n = noise3(h.lx * 60, h.ly * 22, h.lz * 60, 5);
      if (n > 0.74) { r *= 1.1; g *= 1.08; b *= 1.06; } else if (n < 0.24) { r *= 0.86; g *= 0.84; b *= 0.84; }
    }
    h.r = r; h.g = g; h.b = b;
    finish(h);
  };
  function finish(h) {
    if (glow > 0) { h.r = mix(h.r, 0.95, 0.4 * glow); h.g = mix(h.g, 1.0, 0.4 * glow); h.b = mix(h.b, 0.25, 0.4 * glow); h.er = 0.4 * glow; h.eg = 0.38 * glow; h.eb = 0.03 * glow; h.rim = max(h.rim, 1.8 * glow); }
  }
  return sdfObject({ map, bound: [bc[0], bc[1], bc[2], bR], origin: P.pos, scale: P.scale, material, id: P.id || "dog" });
}
const mixC = (a, b, u) => [mix(a[0], b[0], u), mix(a[1], b[1], u), mix(a[2], b[2], u)];

/** The dog's eyes on the skull (u to the viewer's right when it faces you, v up, in skull radii). Returns true if drawn. */
function dogFace(h, u, v, f, coat, lod) {
  const au = abs(u), side = u < 0 ? -1 : 1;
  const ex = 0.34, ey = 0.12, er = lod ? 0.22 : 0.2;
  const lk = f.look || [0, 0];
  const dx = u - side * ex, dy = v - ey;
  const d = sqrt(dx * dx + dy * dy);
  if (d > er * 1.18) return false;
  const mood = f.mood || "neutral";
  let top = ey + er * 1.2, bot = ey - er * 1.2;
  if (mood === "yawn") {                                 // eyes squeezed shut: a downward arc (closed lid), no eye
    const line = ey + er * 0.5 * (dx / er) ** 2 - er * 0.4 - (f.yawn || 0) * 0.02;
    if (abs(v - line) < 0.034 && abs(dx) < er * 1.12) { h.r = 0.12; h.g = 0.07; h.b = 0.05; return true; }
    if (abs(v - (line + 0.1 + 0.02 * (f.yawn || 0))) < 0.016 && abs(dx) < er * 0.8) { h.r = 0.62 * h.r; h.g = 0.55 * h.g; h.b = 0.5 * h.b; return true; }
    return false;
  }
  if (mood === "deadpan") top = ey + er * 0.1;
  else if (mood === "sleepy") top = ey - er * 0.1;
  else if (mood === "focus") top = ey + er * 0.55;
  else if (mood === "happy") { const arc = ey - 0.02 + er * 0.75 * (1 - (dx / er) ** 2); if (abs(v - arc + 0.06) < 0.05 && abs(dx) < er) { h.r = 0.12; h.g = 0.07; h.b = 0.05; return true; } return false; }
  const blink = f.blink || 0;
  if (blink > 0) { top = mix(top, ey - er * 0.05, blink); bot = mix(bot, ey - er * 0.1, blink); }
  if (v > top) { if (v < top + 0.035 && d < er * 1.1) { h.r = 0.14; h.g = 0.08; h.b = 0.06; return true; } return false; }   // the lid
  if (v < bot) return false;
  if (d > er) { h.r = 0.12; h.g = 0.07; h.b = 0.05; return true; }   // dark rim
  // white of the eye shows only when wide
  const ix = dx - lk[0] * er * 0.22, iy = dy - lk[1] * er * 0.2;
  const ir = mood === "wide" ? er * 0.72 : er * 0.9;
  const rr = sqrt(ix * ix + iy * iy) / ir;
  if (rr > 1) { h.r = 0.96; h.g = 0.93; h.b = 0.86; h.spec = 0.2; return true; }
  const shade = 0.7 + 0.5 * clamp01(0.5 - iy / (ir * 2));
  let r = coat.iris[0] * shade * 1.15, g = coat.iris[1] * shade * 1.15, b = coat.iris[2] * shade * 1.15;
  if (rr < 0.62) { r = 0.04; g = 0.03; b = 0.03; }                    // big pupil
  // two catchlights: a big one upper toward the light, a small one lower
  const h1x = ix + ir * 0.32 * side, h1y = iy - ir * 0.34;
  if (h1x * h1x + h1y * h1y < (ir * 0.27) ** 2) { r = 1; g = 1; b = 0.97; }
  const h2x = ix - ir * 0.28 * side, h2y = iy + ir * 0.38;
  if (h2x * h2x + h2y * h2y < (ir * 0.11) ** 2) { r = 0.95; g = 0.95; b = 0.9; }
  if (v > top - 0.05) { r *= 0.6; g *= 0.55; b *= 0.55; }
  h.r = r; h.g = g; h.b = b; h.spec = 0.6; h.shin = 50; h.rim = 0.4;
  return true;
}

const demoScene = (obj, cam) => ({ camera: cam, light: { dir: [0.5, 0.8, 0.5] }, sky: () => [0.95, 0.72, 0.55], objects: [obj] });
export const meta = [
  {
    name: "sdfDogYawn.dog", tags: ["3d", "sdf", "animal", "dog", "rig", "character", "face"],
    params: { sit: "0-1", trot: "0-1", phase: "gait rad", head: "{yaw,pitch,tilt}", ears: "{l,r} perk", brows: "{l,r} lift", face: "{mood,blink,look,mouth,tongue}", tail: "{wag,phase,up}", coat: "DOG_COATS key", earStyle: "fold|drop|prick", muzzle: "0.3-1.2", glow: "0-1", lod: "0|1" },
    demo: { w: 90, h: 120, draw: (g, t) => { render3d(g.fb, demoScene(dog({ sit: 1, head: { pitch: 0.3 }, face: { mood: "yawn", mouth: 0.5 + 0.5 * sin(t * 2), tongue: 0.6 }, tail: { wag: 1, phase: t * 12 } }), { pos: [2.6, 1.0, 1.0], target: [0.1, 0.6, 0], fov: 34 })); } },
  },
];
