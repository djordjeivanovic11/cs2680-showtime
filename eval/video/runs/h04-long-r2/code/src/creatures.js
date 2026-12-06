// Golden silk orb-weaver (Nephila/Trichonephila clavipes, adult female) and a fly, built from SDF primitives.
import { add, sub, mul, dot, cross, norm, len, lerp3, inFrame, rotAxis, sat, easeSine, clamp } from './core.js';
import { MI, setPattern } from './palette.js';

// ---------- patterns ----------
setPattern('abdomen', (tag, h, lx, ly, lz) => {
  // lx along body (+front), ly side, lz dorsal. Pale spots in paired rows + pale front band.
  if (lz < -0.35) return MI.abdomenDark;
  if (lx > 0.78 && lz > 0.0) return MI.abdomenSpot;
  const rowY = Math.abs(ly) - 0.42;
  const cell = lx * 3.2 + 0.5; const fc = cell - Math.floor(cell) - 0.5;
  if (lx < 0.7 && lx > -0.85 && rowY * rowY + (fc * 0.42) * (fc * 0.42) < 0.012) return MI.abdomenSpot;
  const rowY2 = Math.abs(ly) - 0.78;
  if (lx < 0.6 && lx > -0.6 && rowY2 * rowY2 + (fc * 0.4) * (fc * 0.4) < 0.008) return MI.abdomenSpot;
  return MI.abdomen;
});
setPattern('leg', (tag, h) => {
  // tag: 1 femur, 2 tibia, 3 metatarsus/tarsus. Orange bands at the joints.
  if (tag === 1 && (h > 0.86 || h < 0.06)) return MI.legBand;
  if (tag === 2 && (h > 0.9 || h < 0.08)) return MI.legBand;
  if (tag === 3 && h < 0.07) return MI.legBand;
  return MI.leg;
});
setPattern('flyBody', (tag, h, lx) => {
  if (tag === 2) { const b = lx * 3 + 0.2; if (b - Math.floor(b) < 0.35 && lx < 0.6) return MI.flyStripe; }
  return MI.flyBody;
});

// ---------- spider anatomy (units: body length ~3.4) ----------
const LEGS = [ // per side; angle of hip around carapace (deg from forward), total length, rest foot dir angle, reach fraction, thickness
  { hip: 28, len: 5.4, foot: 28, reach: 0.8, th: 1.0, tuft: true },
  { hip: 58, len: 4.5, foot: 62, reach: 0.78, th: 0.95, tuft: true },
  { hip: 100, len: 2.7, foot: 105, reach: 0.74, th: 0.8, tuft: false },
  { hip: 138, len: 4.1, foot: 150, reach: 0.8, th: 0.92, tuft: true },
];
export const LEG_COUNT = 8; // 0..3 left I..IV, 4..7 right I..IV

export function hipLocal(i) {
  const L = LEGS[i % 4], side = i < 4 ? -1 : 1;
  const a = (L.hip * Math.PI) / 180;
  return [0.55 + 0.42 * Math.cos(a), side * 0.34 * Math.sin(a), 0.32];
}
export function restFootLocal(i) {
  const L = LEGS[i % 4], side = i < 4 ? -1 : 1;
  const h = hipLocal(i);
  const a = (L.foot * Math.PI) / 180;
  const r = L.len * L.reach;
  return [h[0] + r * Math.cos(a), h[1] + side * r * Math.sin(a), 0];
}

// frame: {P, F, U} -> S = cross(F,U)
export function frameOf(P, F, U) { F = norm(F); U = norm(sub(U, mul(F, dot(U, F)))); return { P, F, U, S: cross(F, U) }; }
export const toWorld = (fr, l) => inFrame(fr.P, fr.F, fr.S, fr.U, l[0], l[1], l[2]);

function ik(hip, foot, L1, L2, pole) {
  let d = sub(foot, hip); let dist = len(d);
  const dir = mul(d, 1 / (dist || 1));
  dist = clamp(dist, Math.abs(L1 - L2) + 0.05, (L1 + L2) * 0.985);
  const a = (L1 * L1 - L2 * L2 + dist * dist) / (2 * dist);
  const h = Math.sqrt(Math.max(0, L1 * L1 - a * a));
  const perp = norm(sub(pole, mul(dir, dot(pole, dir))));
  const knee = add(hip, add(mul(dir, a), mul(perp, h)));
  return { knee, foot: add(hip, mul(dir, dist)), perp };
}

// pose: { fr (frame), feet: [8 world points], bob, abdLift, palp }
export function buildSpider(o, pose) {
  const fr = pose.fr;
  const W = (l) => toWorld(fr, l);
  const bob = pose.bob || 0;
  const lift = (l) => [l[0], l[1], l[2] + bob];
  const { F, S, U } = fr;
  // body group
  o.group(0.0);
  o.ellipsoid(W(lift([0.5, 0, 0.4])), F, S, U, 0.72, 0.42, 0.22, 'carapace', 0);
  o.ellipsoid(W(lift([0.86, 0, 0.47])), F, S, U, 0.3, 0.22, 0.15, 'carapace', 0.12); // head region bump
  o.capsule(W(lift([0.05, 0, 0.38])), W(lift([-0.25, 0, 0.45])), 0.12, 'carapace', 0.1); // pedicel
  // eyes
  for (const sd of [-1, 1]) {
    o.sphere(W(lift([1.08, sd * 0.07, 0.6])), 0.055, 'eye', 0.01);
    o.sphere(W(lift([1.02, sd * 0.2, 0.55])), 0.045, 'eye', 0.01);
  }
  // chelicerae + fangs
  for (const sd of [-1, 1]) {
    o.cone(W(lift([1.02, sd * 0.13, 0.36])), W(lift([1.3, sd * 0.1, 0.16])), 0.11, 0.07, 'fang', 0.05);
  }
  // abdomen: long cylinder, slightly raised at rear
  const al = pose.abdLift || 0;
  const aF = norm(add(F, mul(U, -0.08 - al)));
  const aU = norm(sub(U, mul(aF, dot(U, aF))));
  const aS = cross(aF, aU);
  o.group(0.18);
  o.ellipsoid(W(lift([-1.5, 0, 0.62])), aF, aS, aU, 1.32, 0.5, 0.46, 'abdomen', 0);
  o.cone(W(lift([-2.7, 0, 0.6 + al * 1.2])), W(lift([-2.86, 0, 0.5 + al * 1.2])), 0.1, 0.05, 'abdomenDark', 0.06); // spinnerets
  // pedipalps
  o.group(0.06);
  for (const sd of [-1, 1]) {
    const pp = pose.palp || 0;
    const a = W(lift([1.0, sd * 0.24, 0.3]));
    const b = W(lift([1.5, sd * 0.42, 0.42 + pp * 0.3]));
    const c = W(lift([1.85, sd * 0.36, 0.12 + pp * 0.4]));
    o.cone(a, b, 0.06, 0.05, 'leg', 0.04, 1);
    o.cone(b, c, 0.05, 0.04, 'leg', 0.02, 3);
  }
  // legs (one group each so the march can skip far legs)
  for (let i = 0; i < 8; i++) {
    const Ld = LEGS[i % 4];
    const side = i < 4 ? -1 : 1;
    const hip = W(lift(hipLocal(i)));
    const foot = pose.feet[i];
    const L1 = Ld.len * 0.44, L2 = Ld.len * 0.56;
    const outward = norm(sub(foot, hip));
    const pole = norm(add(mul(U, 1.0), mul(outward, pose.poleOut && pose.poleOut[i] != null ? pose.poleOut[i] : -0.25)));
    const r = ik(hip, foot, L1, L2, pole);
    // tibia/metatarsus split with a slight arc
    const ankle = add(lerp3(r.knee, r.foot, 0.42), mul(r.perp, L2 * 0.06));
    const th = Ld.th;
    o.group(0.06);
    o.sphere(hip, 0.1 * th, 'leg', 0, 1);
    o.cone(hip, r.knee, 0.09 * th, 0.07 * th, 'leg', 0.04, 1);
    if (Ld.tuft && (i % 4 === 0 || i % 4 === 3)) o.cone(lerp3(hip, r.knee, 0.55), lerp3(hip, r.knee, 0.85), 0.11 * th, 0.095 * th, 'tuft', 0.03);
    o.group(0.03);
    o.cone(r.knee, ankle, 0.07 * th, 0.052 * th, 'leg', 0, 2);
    // dark brush of hair on the distal tibia (characteristic of N. clavipes)
    if (Ld.tuft) o.cone(lerp3(r.knee, ankle, 0.45), lerp3(r.knee, ankle, 0.93), 0.1 * th, 0.085 * th, 'tuft', 0.03);
    o.group(0.02);
    o.cone(ankle, r.foot, 0.05 * th, 0.024 * th, 'leg', 0, 3);
  }
  return o;
}

// ---------- gait ----------
// pathAt(s) -> {P, F, U} frame at travelled distance s. Returns world feet for 8 legs.
const GROUP_A = new Set([0, 5, 2, 7]);
export function gaitFeet(pathAt, s, opts = {}) {
  const stride = opts.stride || 1.3, swing = 0.32, liftH = opts.lift || 0.45;
  const feet = [];
  for (let i = 0; i < 8; i++) {
    const phi = GROUP_A.has(i) ? 0 : 0.5;
    const q = s / stride + phi;
    const c = Math.floor(q), u = q - c;
    const rest = restFootLocal(i);
    const ahead = (stride * (1 - swing)) / 2;
    const place = (cc) => {
      const sl = (cc - phi + swing) * stride;
      const fr = frameOf(...Object.values(pathAt(sl)));
      return toWorld(fr, [rest[0] + ahead, rest[1], 0]);
    };
    if (u >= swing) feet.push(place(c));
    else {
      const w = easeSine(u / swing);
      const a = place(c - 1), b = place(c);
      const fr = frameOf(...Object.values(pathAt(s)));
      feet.push(add(lerp3(a, b, w), mul(fr.U, liftH * Math.sin(Math.PI * w))));
    }
  }
  return feet;
}

// ---------- fly (Musca-like), length ~1.3 ----------
export function buildFly(o, P, F, U, opt = {}) {
  const fr = frameOf(P, F, U);
  const sc = opt.scale || 1;
  const W = (l) => toWorld(fr, [l[0] * sc, l[1] * sc, l[2] * sc]);
  const { S } = fr; const Fw = fr.F, Uw = fr.U;
  o.group(0.06);
  o.ellipsoid(W([0, 0, 0]), Fw, S, Uw, 0.32 * sc, 0.27 * sc, 0.27 * sc, 'flyBody', 0, 1);
  o.ellipsoid(W([-0.48, 0, -0.02]), Fw, S, Uw, 0.42 * sc, 0.3 * sc, 0.24 * sc, 'flyBody', 0.08, 2);
  o.ellipsoid(W([0.4, 0, 0.02]), Fw, S, Uw, 0.15 * sc, 0.25 * sc, 0.22 * sc, 'flyBody', 0.06, 1);
  o.group(0.0);
  for (const sd of [-1, 1]) o.ellipsoid(W([0.44, sd * 0.15, 0.06]), Fw, S, Uw, 0.13 * sc, 0.12 * sc, 0.16 * sc, 'flyEye', 0);
  // wings
  const wa = opt.wingAngle || 0; // flap
  const spread = opt.wingSpread ?? 0.5;
  for (const sd of [-1, 1]) {
    const root = W([0.02, sd * 0.14, 0.22]);
    let dir = norm(add(mul(Fw, -0.9), mul(S, sd * spread)));
    dir = rotAxis(dir, Fw, sd * wa);
    const wU = norm(cross(dir, Fw));
    const wS = cross(dir, wU);
    o.group(0);
    o.ellipsoid(add(root, mul(dir, 0.48 * sc)), dir, wS, wU, 0.5 * sc, 0.19 * sc, 0.018 * sc, 'wing', 0);
  }
  // legs
  const st = opt.struggle || 0, tt = opt.t || 0;
  for (let k = 0; k < 3; k++) for (const sd of [-1, 1]) {
    const base = W([0.18 - k * 0.18, sd * 0.12, -0.14]);
    const ph = tt * 14 + k * 2.1 + (sd > 0 ? 1.3 : 0);
    const wig = st * Math.sin(ph);
    const knee = W([0.25 - k * 0.3 + wig * 0.15, sd * (0.45 + 0.1 * wig), 0.05 + 0.1 * Math.abs(wig)]);
    const foot = W([0.3 - k * 0.42 + wig * 0.25, sd * (0.62 + 0.12 * wig), -0.42 + 0.15 * wig]);
    o.group(0.03);
    o.capsule(base, knee, 0.035 * sc, 'flyStripe', 0.02);
    o.cone(knee, foot, 0.03 * sc, 0.02 * sc, 'flyStripe', 0.01);
  }
  return o;
}

// twig: a few capsules with knots
export function buildTwig(o, pts, r0, r1) {
  o.group(0.15);
  for (let i = 0; i < pts.length - 1; i++) {
    const t0 = i / (pts.length - 1), t1 = (i + 1) / (pts.length - 1);
    o.cone(pts[i], pts[i + 1], r0 + (r1 - r0) * t0, r0 + (r1 - r0) * t1, 'twig', 0.12);
  }
  return o;
}
