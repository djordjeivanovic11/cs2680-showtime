// Golden silk orb-weaver (Nephila/Trichonephila) and a fly, built from SDF primitives.
'use strict';
const E = require('./engine');
const { add, sub, mul, dot, cross, norm, len, lerp3, clamp, mix } = E;

// materials
E.defMat(1, ['#24160c', '#5c4430', '#b39a74'], { rim: '#ffe6b0', spec: 0.6, shin: 30 }); // carapace (silvery)
E.defMat(2, ['#5e3f12', '#b4842a', '#f2c95c'], { rim: '#fff0c0', spec: 0.9, shin: 24 }); // abdomen gold
E.defMat(3, ['#4a2210', '#985020', '#e0913c'], { rim: '#ffd890' }); // leg
E.defMat(4, ['#160d07', '#34200f', '#66452a'], { rim: '#d8a860' }); // dark band / tufts
E.defMat(5, ['#f0e2c0', '#fff4dc', '#fffaf0'], { rim: '#ffffff', rimAmt: 0 }); // abdomen spots
E.defMat(12, ['#0c0805', '#2a1a10', '#5a4030'], { rim: '#e8c080', spec: 1, shin: 60 }); // eyes/fangs
E.defMat(20, ['#2e2418', '#5e4c34', '#8e7650'], { rim: '#ffe0a0', spec: 0.5 }); // fly body
E.defMat(21, ['#5a1408', '#a02a10', '#e05828'], { rim: '#ffb080', spec: 1, shin: 50 }); // fly eye
E.defMat(22, ['#8a7a60', '#c8b898', '#f4ead0'], { rim: '#ffffff', spec: 1, shin: 20 }); // fly wing

// Leg data: [length, restAngleDeg (from forward, toward side), hasTuft]
const LEGS = [[9.2, 24, 1], [7.8, 52, 1], [4.6, 100, 0], [7.4, 152, 1]];
const SEG = [0.32, 0.38, 0.30];

const spiderState = { origin: [0, 0, 0], X: [1, 0, 0], Y: [0, 1, 0], Z: [0, 0, 1], abdC: [0, 0, 0], abdB: 0 };

function toW(o, X, Y, Z, l) {
  return [o[0] + X[0] * l[0] + Y[0] * l[1] + Z[0] * l[2], o[1] + X[1] * l[0] + Y[1] * l[1] + Z[1] * l[2], o[2] + X[2] * l[0] + Y[2] * l[1] + Z[2] * l[2]];
}

// two-bone IK: returns knee
function ik(hip, target, l1, l2, pole) {
  let d = sub(target, hip); let dl = len(d);
  const maxL = (l1 + l2) * 0.999;
  if (dl > maxL) { d = mul(d, maxL / dl); dl = maxL; }
  const dir = mul(d, 1 / dl);
  const a = (l1 * l1 - l2 * l2 + dl * dl) / (2 * dl);
  const h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
  let pp = sub(pole, mul(dir, dot(pole, dir))); pp = norm(pp);
  return { knee: add(add(hip, mul(dir, a)), mul(pp, h)), end: add(hip, d) };
}

/**
 * opts: origin (on web plane), fwd (unit, in plane), nrm (unit, dorsal side),
 *   phase (gait cycle count), stride, footFn(leg, side, defaultFoot) -> foot world pos,
 *   disp(p)->[dx,dy,dz] web displacement for feet, bob, abdLift
 */
function buildSpider(opts) {
  const o = opts.origin, Z = norm(opts.nrm), Y = norm(opts.fwd), X = norm(cross(Y, Z));
  const S = opts.scale || 1;
  const L = (x, y, z) => toW(o, X, Y, Z, [x * S, y * S, z * S]);
  const bob = (opts.bob || 0) * S;
  const basis = E.addBasis(X, Y, Z);
  spiderState.origin = o; spiderState.X = X; spiderState.Y = Y; spiderState.Z = Z; spiderState.S = S;
  const OBJ = 1;
  const kB = 0.18 * S;
  // body
  E.ellipsoid(1, OBJ, L(0, 0.8, 0.55 + bob), [0.62 * S, 0.85 * S, 0.34 * S], basis, kB);
  E.ellipsoid(1, OBJ, L(0, 1.4, 0.62 + bob), [0.4 * S, 0.38 * S, 0.3 * S], basis, kB);
  // eyes
  E.sphere(12, OBJ, L(0.12, 1.66, 0.86 + bob), 0.075 * S, 0.02 * S);
  E.sphere(12, OBJ, L(-0.12, 1.66, 0.86 + bob), 0.075 * S, 0.02 * S);
  E.sphere(12, OBJ, L(0.24, 1.58, 0.8 + bob), 0.05 * S, 0.02 * S);
  E.sphere(12, OBJ, L(-0.24, 1.58, 0.8 + bob), 0.05 * S, 0.02 * S);
  // chelicerae + fangs
  E.ellipsoid(12, OBJ, L(0.15, 1.78, 0.42 + bob), [0.13 * S, 0.2 * S, 0.17 * S], basis, 0.06 * S);
  E.ellipsoid(12, OBJ, L(-0.15, 1.78, 0.42 + bob), [0.13 * S, 0.2 * S, 0.17 * S], basis, 0.06 * S);
  // pedipalps
  for (const s of [-1, 1]) {
    const a = L(s * 0.26, 1.62, 0.36 + bob), b = L(s * 0.44, 2.05, 0.3 + bob), c = L(s * 0.4, 2.36, 0.12);
    E.rcone(3, OBJ, a, b, 0.07 * S, 0.06 * S, 0.04 * S, 90);
    E.rcone(4, OBJ, b, c, 0.06 * S, 0.055 * S, 0.03 * S, 91);
  }
  // pedicel + abdomen
  E.capsule(1, OBJ, L(0, 0.05, 0.5 + bob), L(0, -0.3, 0.6 + bob), 0.16 * S, 0.1 * S);
  const lift = opts.abdLift || 0;
  const abdC = L(0, -1.95, 0.72 + bob + lift * 0.3);
  E.ellipsoid(2, OBJ, abdC, [0.68 * S, 1.85 * S, 0.6 * S], basis, 0.22 * S, 1);
  spiderState.abdC = abdC; spiderState.abdB = basis;
  // spinnerets
  E.rcone(4, OBJ, L(0, -3.55, 0.6 + bob + lift * 0.4), L(0, -3.92, 0.5 + bob + lift * 0.45), 0.22 * S, 0.1 * S, 0.12 * S);

  // legs
  const phase = opts.phase || 0, stride = (opts.stride || 2.2) * S;
  const feet = [];
  for (let li = 0; li < 4; li++) {
    const [ll0, angDeg, tuft] = LEGS[li];
    const ll = ll0 * S;
    for (const s of [-1, 1]) {
      const hip = L(s * 0.48, 1.12 - li * 0.27, 0.42 + bob);
      const ang = (angDeg * Math.PI) / 180;
      const reach = (li === 2 ? 0.8 : 0.74) * ll;
      const hipFlat = L(s * 0.48, 1.12 - li * 0.27, 0);
      let foot = add(hipFlat, add(mul(X, s * Math.sin(ang) * reach), mul(Y, Math.cos(ang) * reach)));
      // gait: alternating tetrapod
      const group = (li + (s > 0 ? 1 : 0)) % 2;
      let p = phase + group * 0.5; p -= Math.floor(p);
      let off, liftH = 0;
      if (p < 0.5) off = stride * (0.25 - p);
      else { const q = (p - 0.5) / 0.5; off = stride * (-0.25 + 0.5 * (q * q * (3 - 2 * q))); liftH = Math.sin(q * Math.PI) * 0.9 * S; }
      if (opts.phase === undefined) { off = 0; liftH = 0; }
      foot = add(foot, mul(Y, off));
      foot = add(foot, mul(Z, liftH));
      if (opts.disp) foot = add(foot, opts.disp(foot));
      if (opts.footFn) { const f2 = opts.footFn(li, s, foot); if (f2) foot = f2; }
      feet.push(foot);
      const lf = ll * SEG[0], lt = ll * SEG[1], lm = ll * SEG[2];
      // ankle: from foot back toward hip, raised
      let toHip = sub(hip, foot); toHip = sub(toHip, mul(Z, dot(toHip, Z))); toHip = norm(toHip);
      const ankle = add(foot, add(mul(toHip, lm * 0.55), mul(Z, lm * 0.83)));
      const outward = norm(sub(foot, hip));
      const pole = add(mul(Z, 1.0), mul(outward, -0.15));
      const { knee, end } = ik(hip, ankle, lf, lt, pole);
      const r = (li === 2 ? 0.85 : 1) * 0.8 * S * Math.sqrt(ll0 / 8.5);
      const tg = 10 * (li + 1) + (s > 0 ? 5 : 0);
      E.rcone(3, OBJ, hip, knee, 0.15 * r, 0.12 * r, 0.06 * S, tg + 0);
      E.rcone(3, OBJ, knee, end, 0.12 * r, 0.085 * r, 0.04 * S, tg + 1);
      if (tuft) {
        const ta = lerp3(knee, end, 0.6), tb = lerp3(knee, end, 0.95);
        E.rcone(4, OBJ, ta, tb, 0.15 * r, 0.17 * r, 0.05 * S, 99);
      }
      E.rcone(3, OBJ, end, foot, 0.08 * r, 0.04 * r, 0.03 * S, tg + 2);
    }
  }
  spiderState.feet = feet;
  return spiderState;
}

// colour detail for spider prims; returns {mat}
function spiderMat(prim, x, y, z) {
  const o = prim * E.STRIDE;
  let mat = E.P[o + 1];
  const tag = E.P[o + 17];
  if (tag >= 10 && tag < 90) {
    // leg segment banding: dark at distal joint, and dark metatarsus tip
    const ax = E.P[o + 2], ay = E.P[o + 3], az = E.P[o + 4];
    const bx = E.P[o + 5] - ax, by = E.P[o + 6] - ay, bz = E.P[o + 7] - az;
    const h = ((x - ax) * bx + (y - ay) * by + (z - az) * bz) / (bx * bx + by * by + bz * bz);
    const seg = tag % 5;
    if (h > 0.84 || (seg === 2 && h > 0.55) || h < 0.06) mat = 4;
  } else if (tag === 1) {
    // abdomen spots: two dorsal rows of cream spots + lateral pale stripe
    const s = spiderState, B = s.abdB * 9;
    const px = x - s.abdC[0], py = y - s.abdC[1], pz = z - s.abdC[2];
    const S = s.S || 1;
    const lx = (px * s.X[0] + py * s.X[1] + pz * s.X[2]) / S;
    const ly = (px * s.Y[0] + py * s.Y[1] + pz * s.Y[2]) / S;
    const lz = (px * s.Z[0] + py * s.Z[1] + pz * s.Z[2]) / S;
    const row = Math.round(ly / 0.55);
    for (const sx of [-0.26, 0.26]) {
      const cy = row * 0.55 + sx * 0.1;
      const dd = Math.hypot(lx - sx * (1 - Math.abs(ly) / 2.2), ly - cy);
      if (dd < 0.11 && lz > 0.1 && Math.abs(ly) < 1.5) return 5;
    }
    if (Math.abs(Math.abs(lx) - 0.55) < 0.06 && lz > -0.1 && Math.abs(ly) < 1.6) return 5;
  }
  return mat;
}

// fly (housefly-like). opts: c center (on web), basis vecs X(right),Y(forward),Z(dorsal), wing (0..1 flap), t
function buildFly(opts) {
  const o = opts.c, X = opts.X, Y = opts.Y, Z = opts.Z, S = opts.scale || 1;
  const L = (x, y, z) => toW(o, X, Y, Z, [x * S, y * S, z * S]);
  const b = E.addBasis(X, Y, Z);
  const OBJ = 2;
  E.ellipsoid(20, OBJ, L(0, 0, 0.45), [0.42 * S, 0.5 * S, 0.38 * S], b, 0.12 * S); // thorax
  E.ellipsoid(20, OBJ, L(0, -0.75, 0.38), [0.38 * S, 0.55 * S, 0.3 * S], b, 0.12 * S); // abdomen
  E.ellipsoid(20, OBJ, L(0, 0.62, 0.48), [0.34 * S, 0.24 * S, 0.3 * S], b, 0.08 * S); // head
  E.ellipsoid(21, OBJ, L(0.22, 0.66, 0.52), [0.17 * S, 0.17 * S, 0.22 * S], b, 0.03 * S); // eyes
  E.ellipsoid(21, OBJ, L(-0.22, 0.66, 0.52), [0.17 * S, 0.17 * S, 0.22 * S], b, 0.03 * S);
  // wings: flattened ellipsoids hinged at thorax
  const wa = opts.wing || 0;
  for (const s of [-1, 1]) {
    const ang = 0.35 + wa * 0.9;
    const up = 0.15 + wa * 0.6;
    const dir = norm(add(add(mul(X, s * Math.sin(ang)), mul(Y, -Math.cos(ang))), mul(Z, up)));
    const c = add(L(s * 0.2, -0.05, 0.75), mul(dir, 0.65 * S));
    const wy = dir, wz = norm(sub(Z, mul(wy, dot(Z, wy)))), wx = cross(wy, wz);
    const wb = E.addBasis(wx, wy, wz);
    E.ellipsoid(22, OBJ, c, [0.28 * S, 0.7 * S, 0.025 * S], wb, 0.0);
  }
  // legs: 3 pairs, splayed down to web
  for (let i = 0; i < 3; i++) for (const s of [-1, 1]) {
    const hip = L(s * 0.25, 0.2 - i * 0.25, 0.25);
    const kick = opts.kick ? Math.sin(opts.t * 25 + i * 2 + s) * 0.15 * opts.kick : 0;
    const knee = L(s * 0.65, 0.35 - i * 0.35 + kick, 0.42);
    const foot = L(s * 0.85, 0.5 - i * 0.55 + kick, 0.0);
    E.capsule(4, OBJ, hip, knee, 0.05 * S, 0.02 * S);
    E.capsule(4, OBJ, knee, foot, 0.04 * S, 0.02 * S);
  }
}

module.exports = { buildSpider, spiderMat, buildFly, spiderState, LEGS };
