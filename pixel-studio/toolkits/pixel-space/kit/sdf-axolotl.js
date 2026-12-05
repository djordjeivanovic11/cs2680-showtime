// An axolotl for the SDF renderer (kit/sdf.js), 2026-11-14 (Why Arcade "axolotl-leg"): a pale pink salamander with a wide flat
// head, a long smile, two small dark eyes set wide, three feathery gill stalks a side (each a stalk with a fringe of filaments),
// a crest along the back that becomes a tall thin tail fin, and four splayed legs with elbows and toes (four toes in front,
// five behind). Any leg can be a stump that buds and grows back, and one leg can be opened as a flat anatomical section with
// bone, muscle and nerve lying in it. Parts can glow through the skin (tail, spine, heart, brain).
//
// Axolotl space: +x forward, +y up, +z the animal's right; about 4.8 units from snout to tail tip, the belly just above y = 0.
// pose = { pos, yaw, scale, breath 0-1, swim (rad, body wave phase), swimK 0-1, tail -1..1 (sway),
//   head { yaw, pitch, tilt }, eye { blink 0-1, look [x, y], wide 0-1 }, smile 0-1,
//   gill { flare 0-1, wave (rad, phase), flick 0-1 },
//   legs { fr, fl, hr, hl }: each 0-1 regrowth (0-0.15 fresh stump, to 0.45 the bud swells, to 0.85 it lengthens, to 1 toes),
//   wound 0-1 (the stump's end raw, 0 = sealed), lift { fr: 0-1, ... } (a leg raised off the ground), wag (rad, a stump's wiggle),
//   tuck 0-1 (legs folded back along the body, for swimming),
//   cut { leg: "fr", open 0-1, bone 0-1, muscle 0-1, nerve 0-1 } (the section; the grown lengths run along the leg),
//   glow { tail, spine, heart, brain } (each 0-1), coat }
// Exports axolotl(pose) -> sdfObject; axoPoint(pose, name) -> world point ("eyeR", "eyeL", "snout", "head", "brain", "heart",
// "tailTip", "tailMid", "back", "gillR", "gillL"); axoLeg(pose, leg) -> world { hip, cut, elbow, foot, tip, n, a } of a leg.
// Pure function of its pose: no clocks, no randomness (integer hashes only).
import { sdfObject, sdEllipsoid, sdCapsule, sdRoundCone, sdSphere, smin, setPart, clamp01, noise3, smoothstep, hash3, render3d } from "./sdf.js";
import { rotY, tr3, ap3 } from "./sdf-assets.js";

const { sqrt, abs, min, max, sin, cos, floor, round, PI } = Math;
export const AXO_COAT = {
  skin: [0.99, 0.67, 0.73], skinDark: [0.9, 0.5, 0.6], belly: [1.0, 0.84, 0.85], blush: [1.0, 0.5, 0.58],
  stalk: [0.9, 0.3, 0.44], fringe: [0.96, 0.3, 0.46], fringeTip: [1.0, 0.62, 0.68], fin: [1.0, 0.8, 0.83],
  eye: [0.05, 0.03, 0.06], mouth: [0.5, 0.16, 0.26], fresh: [1.0, 0.9, 0.9], raw: [0.86, 0.2, 0.26],
  flesh: [0.66, 0.24, 0.33], bone: [0.98, 0.96, 0.88], muscle: [0.95, 0.36, 0.38], nerve: [1.0, 0.86, 0.26], glow: [1.0, 0.82, 0.36],
};
const NECK = [0.55, 0.42, 0];
const mixc = (a, b, u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const len = (a) => sqrt(dot(a, a));
const norm = (a) => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const lerp3 = (a, b, u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];

const LEGS = { fr: { front: 1, s: 1 }, fl: { front: 1, s: -1 }, hr: { front: 0, s: 1 }, hl: { front: 0, s: -1 } };
const LEG_IDS = ["fr", "fl", "hr", "hl"];

function frame(pose = {}) {
  const P = { pos: [0, 0, 0], yaw: 0, scale: 1, breath: 0.5, swim: 0, swimK: 0, tail: 0, smile: 0.7, wound: 0, wag: 0, tuck: 0, ...pose };
  P.head = { yaw: 0, pitch: 0, tilt: 0, ...(pose.head || {}) };
  P.eye = { blink: 0, look: [0, 0], wide: 0, ...(pose.eye || {}) };
  P.gill = { flare: 0.5, wave: 0, flick: 0, ...(pose.gill || {}) };
  P.legs = { fr: 1, fl: 1, hr: 1, hl: 1, ...(pose.legs || {}) };
  P.lift = { fr: 0, fl: 0, hr: 0, hl: 0, ...(pose.lift || {}) };
  P.cut = pose.cut ? { leg: "fr", open: 1, bone: 0, muscle: 0, nerve: 0, ...pose.cut } : null;
  P.glow = { tail: 0, spine: 0, heart: 0, brain: 0, ...(pose.glow || {}) };
  const R = rotY(P.yaw);
  return { P, R, RT: tr3(R) };
}

/** One leg's skeleton in axolotl space for its regrowth g (0-1) and lift. */
function legRig(id, P) {
  const { front, s } = LEGS[id];
  const g = clamp01(P.legs[id]), lift = clamp01(P.lift[id]);
  const hx = front ? -0.2 : -1.32;
  const H = [hx, 0.36, s * 0.34];
  let E = front ? [hx + 0.04, 0.26, s * 0.7] : [hx - 0.12, 0.26, s * 0.72];
  let F = front ? [hx + 0.3, 0.04, s * 0.9] : [hx + 0.14, 0.04, s * 0.92];
  if (lift > 0) { E = add(E, mul([0.1, 0.16, 0.04 * s], lift)); F = add(F, mul([0.3, 0.52, 0.1 * s], lift)); }
  if (P.tuck > 0) { E = lerp3(E, [hx - 0.3, 0.3, s * 0.5], P.tuck); F = lerp3(F, [hx - 0.66, 0.24, s * 0.56], P.tuck); }
  const wag = g < 0.5 ? P.wag * (1 - g * 2) : 0;
  if (wag) { E = add(E, [sin(wag) * 0.14, cos(wag * 0.7) * 0.05 + 0.05, 0]); }
  const C = lerp3(H, E, 0.62);
  const l1 = len(sub(E, C)), l2 = len(sub(F, E)), L = l1 + l2;
  const bud = smoothstep(0.12, 0.45, g) * (1 - smoothstep(0.8, 1, g));
  const e = smoothstep(0.45, 0.86, g);
  const toes = smoothstep(0.85, 1, g);
  const along = (u) => { const d = clamp01(u) * L; return d <= l1 ? lerp3(C, E, d / l1) : lerp3(E, F, (d - l1) / l2); };
  const tip = along(e);
  const n0 = norm(cross(sub(E, H), sub(F, E)));
  const n = n0[1] < 0 ? mul(n0, -1) : n0;
  const a1 = norm(sub(E, H)), a2 = norm(sub(F, E));
  return { id, front, s, g, lift, H, E, F, C, l1, l2, L, bud, e, toes, tip, along, n, a1, a2, b1: norm(cross(n, a1)), b2: norm(cross(n, a2)),
    thin: 0.8 + 0.2 * smoothstep(0.7, 1, g), center: lerp3(H, F, 0.55), nToes: front ? 4 : 5 };
}

function headTo(P, q) {
  const { yaw, pitch, tilt } = P.head;
  const rc = cos(tilt), rs = sin(tilt), hc = cos(pitch), hs = sin(pitch), yc = cos(yaw), ys = sin(yaw);
  const qy = q[1] * rc - q[2] * rs, az = q[1] * rs + q[2] * rc;
  const ax = q[0] * hc - qy * hs, ny = q[0] * hs + qy * hc;
  return [NECK[0] + ax * yc - az * ys, NECK[1] + ny, NECK[2] + ax * ys + az * yc];
}
function toWorld(P, R, v) {
  const o = [0, 0, 0];
  ap3(R, v[0], v[1], v[2], o);
  return [P.pos[0] + o[0] * P.scale, P.pos[1] + o[1] * P.scale, P.pos[2] + o[2] * P.scale];
}
const tailBend = (P, x) => { const u = max(0, -1.05 - x); return P.tail * 0.34 * u * u * 0.5 + P.swimK * 0.16 * sin(x * 1.7 + P.swim) * (0.3 + 0.5 * clamp01((0.6 - x) / 3)); };

export function axoPoint(pose, name) {
  const { P, R } = frame(pose);
  const body = (v) => [v[0], v[1], v[2] + tailBend(P, v[0])];
  const pts = {
    eyeR: () => headTo(P, [0.86, 0.3, 0.44]), eyeL: () => headTo(P, [0.86, 0.3, -0.44]), snout: () => headTo(P, [1.32, 0.0, 0]),
    head: () => headTo(P, [0.55, 0.1, 0]), brain: () => headTo(P, [0.5, 0.3, 0]), gillR: () => headTo(P, [-0.25, 0.45, 0.95]), gillL: () => headTo(P, [-0.25, 0.45, -0.95]),
    heart: () => body([0.2, 0.3, 0]), back: () => body([-0.5, 0.8, 0]), tailMid: () => body([-2.15, 0.45, 0]), tailTip: () => body([-3.15, 0.42, 0]),
  };
  return toWorld(P, R, (pts[name] || pts.head)());
}
export function axoLeg(pose, id = "fr") {
  const { P, R } = frame(pose);
  const L = legRig(id, P);
  const w = (v) => toWorld(P, R, v);
  const d = (v) => { const o = [0, 0, 0]; ap3(R, v[0], v[1], v[2], o); return o; };
  return { hip: w(L.H), cut: w(L.C), elbow: w(L.E), foot: w(L.F), tip: w(L.tip), along: (u) => w(L.along(u)), n: d(L.n), a: d(L.a1), b: d(L.b1), a2: d(L.a2), b2: d(L.b2), e: L.e, bud: L.bud, g: L.g };
}

export function axolotl(pose = {}) {
  const { P, RT } = frame(pose);
  const C = { ...AXO_COAT, ...(pose.coat || {}) };
  const tmp = [0, 0, 0];
  const { yaw: hyaw, pitch: hpitch, tilt: htilt } = P.head;
  const hc = cos(hpitch), hs = sin(hpitch), yc = cos(hyaw), ys = sin(hyaw), rc = cos(htilt), rs = sin(htilt);
  const br = 1 + 0.045 * (P.breath - 0.5);
  const bendOn = P.tail !== 0 || P.swimK !== 0;
  const legs = LEG_IDS.map((id) => legRig(id, P));
  const cutLeg = P.cut ? legs.find((l) => l.id === P.cut.leg) : null;
  const cutOff = P.cut ? (1 - clamp01(P.cut.open)) * 0.16 : 1;
  // toes: directions fanned on the ground round the leg's outward line
  for (const L of legs) {
    const base = Math.atan2(L.F[2] - L.E[2], L.F[0] - L.E[0]);
    L.toeDirs = [];
    for (let i = 0; i < L.nToes; i++) {
      const u = L.nToes === 1 ? 0 : i / (L.nToes - 1) - 0.5;
      const a = base + u * 1.5 * (0.7 + 0.3 * L.toes) * (L.s > 0 ? 1 : -1) * -1 + 0.25 * L.s * -1;
      const ln = (0.2 - 0.07 * abs(u) * 2) * L.toes;
      L.toeDirs.push([cos(a) * ln, -0.02 - 0.3 * L.lift * ln, sin(a) * ln]);
    }
  }
  // gill stalks in the head's frame: base, axis, fringe direction, normal, length
  const stalks = [];
  for (let s = -1; s <= 1; s += 2) {
    const defs = [
      { b: [0.1, 0.2, 0.4], d: [-0.42, 0.8, 0.42], l: 0.66 },
      { b: [0.02, 0.07, 0.43], d: [-0.6, 0.36, 0.72], l: 0.72 },
      { b: [0.05, -0.05, 0.42], d: [-0.6, 0.12, 0.76], l: 0.6 },
    ];
    defs.forEach((g, i) => {
      const fl = P.gill.flare, w = sin(P.gill.wave + i * 1.3 + (s > 0 ? 0 : 0.9)) * 0.1, fk = P.gill.flick;
      const d0 = [g.d[0] - 0.55 * fk - 0.1 * (1 - fl), g.d[1] + w + 0.1 * (fl - 0.5), (g.d[2] + 0.3 * (fl - 0.5) - 0.25 * fk) * s];
      const a = norm(d0);
      const f0 = [-1, -0.25, 0];
      const f = norm(sub(f0, mul(a, dot(f0, a))));
      const n = cross(a, f);
      const L = g.l * (0.92 + 0.08 * fl);
      stalks.push({ s, b: [g.b[0], g.b[1], g.b[2] * s], a, f, n, L, tip: add([g.b[0], g.b[1], g.b[2] * s], mul(a, L)), N: floor((L - 0.1) / 0.062) });
    });
  }
  const blink = clamp01(P.eye.blink), eyeR = 0.125 * (1 + 0.12 * P.eye.wide);
  let qx = 0, qy = 0, qz = 0;
  const toHead = (x, y, z) => {
    const nx = x - NECK[0], ny = y - NECK[1], nz = z - NECK[2];
    const ax = nx * yc + nz * ys, az = -nx * ys + nz * yc;
    const px = ax * hc + ny * hs, py = -ax * hs + ny * hc;
    qx = px; qy = py * rc + az * rs; qz = -py * rs + az * rc;
  };

  const map = (px, py, pz) => {
    ap3(RT, px, py, pz, tmp);
    const x = tmp[0], y = tmp[1];
    let z = tmp[2];
    if (bendOn) z -= tailBend(P, x);
    let best, pid = 1;
    // trunk, with the head and tail blended in
    let d = sdEllipsoid(x + 0.35, y - 0.42, z, 1.4, 0.36 * br, 0.42 * br);
    // tail: a tapering core flattened sideways
    const dt = sdRoundCone(x, y, z * 1.7, -1.3, 0.42, 0, -3.1, 0.4, 0, 0.3, 0.035) / 1.7;
    d = smin(d, dt, 0.22);
    // head in its own frame
    toHead(x, y, z);
    let dh = sdEllipsoid(qx - 0.55, qy - 0.02, qz, 0.72, 0.4, 0.67);
    dh = smin(dh, sdEllipsoid(qx - 0.9, qy + 0.01, qz, 0.42, 0.29, 0.5), 0.16);
    const dBody = d;
    d = smin(d, dh, 0.16);
    best = d; pid = dh < dBody ? 2 : 1;
    // crest along the back and the tail fin: thin membranes
    if (x < 0.6) {
      const dc = sdEllipsoid(x + 0.55, y - 0.72, z, 1.1, 0.15, 0.03);
      const df = sdEllipsoid(x + 2.1, y - 0.44, z, 1.22, 0.5, 0.032);
      const dfin = min(dc, df);
      if (dfin < best) { best = dfin; pid = 5; }
    }
    // eyes
    if (qx > 0.5 && qy > 0) {
      for (let s = -1; s <= 1; s += 2) {
        const de = sdEllipsoid(qx - 0.86, qy - 0.285, qz - s * 0.44, eyeR, eyeR * (1 - 0.88 * blink), eyeR);
        if (de < best) { best = de; pid = 6; }
      }
    }
    // gills
    for (let s = -1; s <= 1; s += 2) {
      const bx = qx + 0.2, by = qy - 0.32, bz = qz - s * 0.78;
      const dB = sqrt(bx * bx + by * by + bz * bz) - 0.95;
      if (dB > best) continue;
      for (const g of stalks) {
        if (g.s !== s) continue;
        const ds = sdRoundCone(qx, qy, qz, g.b[0], g.b[1], g.b[2], g.tip[0], g.tip[1], g.tip[2], 0.07, 0.03);
        if (ds < best) { best = ds; pid = 3; }
        // the fringe: one filament per cell along the stalk, longer behind, swept toward the tip
        const rx = qx - g.b[0], ry = qy - g.b[1], rz = qz - g.b[2];
        const u = rx * g.a[0] + ry * g.a[1] + rz * g.a[2];
        const v = rx * g.f[0] + ry * g.f[1] + rz * g.f[2];
        const w = rx * g.n[0] + ry * g.n[1] + rz * g.n[2];
        const us = u - 0.45 * abs(v);
        const k = max(0, min(g.N - 1, round((us - 0.1) / 0.062)));
        const kk = (k + 0.5) / g.N;
        const env = 0.55 + 0.45 * sin(PI * min(1, kk * 1.15));
        const lp = 0.24 * env, ln = 0.17 * env;
        const uc = us - (0.1 + k * 0.062);
        const ov = v > lp ? v - lp : v < -ln ? -ln - v : 0;
        const dfr = (sqrt(uc * uc + w * w + ov * ov) - 0.019) * 0.8;
        if (dfr < best) { best = dfr; pid = 4; }
      }
    }
    // legs
    for (const L of legs) {
      const cx = x - L.center[0], cy = y - L.center[1], cz = z - L.center[2];
      const dB = sqrt(cx * cx + cy * cy + cz * cz) - 0.72;
      if (dB > best) continue;
      const k = L.thin;
      let dl = sdRoundCone(x, y, z, L.H[0], L.H[1], L.H[2], L.C[0], L.C[1], L.C[2], 0.108, 0.094);
      let lp = 7;
      if (L.bud > 0.01 && L.e < 0.02) {
        const r = 0.115 * L.bud;
        const db = sdEllipsoid(x - L.C[0] - L.a1[0] * 0.03, y - L.C[1] - L.a1[1] * 0.03, z - L.C[2] - L.a1[2] * 0.03, r, r, r);
        if (db < dl) lp = 9;
        dl = smin(dl, db, 0.03);
      }
      if (L.e >= 0.02) {
        const d1 = L.e * L.L;
        const T = L.tip;
        let dn;
        if (d1 <= L.l1) dn = sdRoundCone(x, y, z, L.C[0], L.C[1], L.C[2], T[0], T[1], T[2], 0.094 * k, 0.088 * k);
        else dn = min(sdRoundCone(x, y, z, L.C[0], L.C[1], L.C[2], L.E[0], L.E[1], L.E[2], 0.094 * k, 0.088 * k),
          sdRoundCone(x, y, z, L.E[0], L.E[1], L.E[2], T[0], T[1], T[2], 0.088 * k, 0.074 * k));
        // the growing tip stays a rounded bud; it flattens into the foot as the toes come
        const rb = 0.1 * (1 - 0.25 * L.toes) * (0.75 + 0.25 * L.bud + 0.25 * L.toes);
        const dp = sdEllipsoid(x - T[0], y - T[1], z - T[2], rb * (1 + 0.25 * L.toes), rb * (1 - 0.5 * L.toes), rb * (1 + 0.1 * L.toes));
        dn = smin(dn, dp, 0.04);
        if (dn < dl) lp = L.g < 1 ? 8 : 7;
        dl = smin(dl, dn, 0.03);
        if (L.toes > 0.02) {
          for (const td of L.toeDirs) {
            const dtoe = sdRoundCone(x, y, z, T[0], T[1], T[2], T[0] + td[0], max(0.028, T[1] + td[1]), T[2] + td[2], 0.036, 0.024);
            if (dtoe < dl) { dl = dtoe; lp = L.g < 1 ? 8 : 10; }
          }
        }
      }
      // the section: the leg cut flat through its own plane, the parts lying on the cut face
      if (L === cutLeg && cutOff < 0.15) {
        const pd = (x - L.H[0]) * L.n[0] + (y - L.H[1]) * L.n[1] + (z - L.H[2]) * L.n[2] - cutOff;
        const hipD = (x - L.H[0]) * L.a1[0] + (y - L.H[1]) * L.a1[1] + (z - L.H[2]) * L.a1[2];
        if (hipD > 0.02 && pd > dl) { lp = dl < -0.02 ? 11 : 15; dl = pd; }
        const inner = (off, nOff, r, grow, part) => {
          // an existing stretch in the stump, and a new one that has grown `grow` of the way along the leg
          const o1 = [L.b1[0] * off + L.n[0] * nOff, L.b1[1] * off + L.n[1] * nOff, L.b1[2] * off + L.n[2] * nOff];
          const o2 = [L.b2[0] * off + L.n[0] * nOff, L.b2[1] * off + L.n[1] * nOff, L.b2[2] * off + L.n[2] * nOff];
          const A = lerp3(L.H, L.C, 0.25);
          let di = sdCapsule(x, y, z, A[0] + o1[0], A[1] + o1[1], A[2] + o1[2], L.C[0] + o1[0], L.C[1] + o1[1], L.C[2] + o1[2], r);
          const gd = min(clamp01(grow), max(0, L.e - 0.06)) * L.L;
          if (gd > 0.005) {
            const g1 = min(gd, L.l1) / L.l1;
            const M = lerp3(L.C, L.E, g1);
            di = min(di, sdCapsule(x, y, z, L.C[0] + o1[0], L.C[1] + o1[1], L.C[2] + o1[2], M[0] + o1[0], M[1] + o1[1], M[2] + o1[2], r));
            if (gd > L.l1) {
              const N = lerp3(L.E, L.F, (gd - L.l1) / L.l2);
              di = min(di, sdCapsule(x, y, z, L.E[0] + o2[0], L.E[1] + o2[1], L.E[2] + o2[2], N[0] + o2[0], N[1] + o2[1], N[2] + o2[2], r));
              if (part === 12) di = min(di, sdSphere(x - L.E[0], y - L.E[1], z - L.E[2], r * 1.45));
            }
          }
          di += cutOff * 2;
          if (di < dl) { dl = di; lp = part; }
        };
        inner(0, 0.002, 0.019, P.cut.bone, 12);
        inner(0.047, 0.0, 0.02, P.cut.muscle, 13);
        inner(-0.047, 0.0, 0.02, P.cut.muscle, 13);
        inner(0.023, 0.018, 0.008, P.cut.nerve, 14);
      }
      if (dl < best) { best = dl; pid = lp; }
    }
    setPart(pid);
    return bendOn ? best * 0.9 : best;
  };

  const material = (h) => {
    const part = h.part;
    ap3(RT, h.lx, h.ly, h.lz, tmp);
    const x = tmp[0], y = tmp[1];
    let z = tmp[2];
    if (bendOn) z -= tailBend(P, x);
    h.spec = 0.3; h.shin = 36; h.rim = 1.15; h.wrap = 0.45;
    let c;
    const n1 = noise3(x * 3.1, y * 3.1, z * 3.1, 7);
    if (part === 6) {
      // a glossy dark bead with one catchlight up and toward the nose; a closed lid is skin
      if (blink > 0.7) { c = C.skinDark; }
      else {
        c = C.eye; h.spec = 1.2; h.shin = 70; h.wrap = 0; h.rim = 0.5;
        toHead(x, y, z);
        const sd = qz > 0 ? 1 : -1;
        const ex = qx - 0.86 - 0.04 - P.eye.look[0] * 0.03, ey = qy - 0.285 - 0.055 - P.eye.look[1] * 0.03, ez = qz - sd * (0.44 + 0.02);
        if (ex * ex + ey * ey * 1.2 + ez * ez < 0.003) { c = [1, 1, 1]; h.er = 0.5; h.eg = 0.5; h.eb = 0.5; }
      }
    } else if (part === 3) {
      toHead(x, y, z);
      const out = clamp01((abs(qz) - 0.4) / 0.6);
      c = mixc(C.skinDark, C.stalk, smoothstep(0, 0.35, out));
      h.spec = 0.25;
    } else if (part === 4) {
      toHead(x, y, z);
      const tipK = clamp01(noise3(qx * 9, qy * 9, qz * 9, 3) * 0.5 + 0.25);
      c = mixc(C.fringe, C.fringeTip, tipK);
      h.er = c[0] * 0.2; h.eg = c[1] * 0.1; h.eb = c[2] * 0.12; h.spec = 0.15; h.wrap = 0.8;
    } else if (part === 5) {
      // the fin lets light through: paler, a little lit from inside, with fine rays
      const ray = 0.5 + 0.5 * sin((x * 1.2 + y * 3.5) * 9);
      c = mixc(C.fin, C.skin, 0.25 + 0.2 * ray);
      h.er = 0.1; h.eg = 0.06; h.eb = 0.07; h.wrap = 0.9; h.spec = 0.2;
    } else if (part === 11) {
      c = mixc(C.flesh, [0.8, 0.36, 0.42], n1 * 0.5); h.spec = 0.08; h.wrap = 0.6; h.rim = 0.3;
    } else if (part === 15) {
      c = C.belly; h.spec = 0.1; h.rim = 0.4;
    } else if (part === 12) {
      c = C.bone; h.spec = 0.35; h.er = 0.12; h.eg = 0.12; h.eb = 0.1; h.rim = 0.6;
    } else if (part === 13) {
      const st = 0.5 + 0.5 * sin((x * cutLeg.a1[0] + y * cutLeg.a1[1] + z * cutLeg.a1[2]) * 90);
      c = mixc(C.muscle, [0.8, 0.22, 0.28], st * 0.35); h.spec = 0.3; h.er = 0.1; h.eg = 0.02; h.eb = 0.03; h.rim = 0.6;
    } else if (part === 14) {
      c = C.nerve; h.er = 0.45; h.eg = 0.36; h.eb = 0.08; h.spec = 0.2; h.rim = 0.4;
    } else if (part === 8 || part === 9) {
      // new tissue is paler, and the freshest of it (near the tip) palest
      c = mixc(C.fresh, C.skin, 0.35 + 0.3 * n1);
      h.er = 0.05; h.eg = 0.03; h.eb = 0.03;
    } else {
      c = mixc(C.skin, C.skinDark, n1 * 0.22);
      // belly paler, the top a touch deeper
      c = mixc(c, C.belly, smoothstep(0.34, 0.12, y) * 0.8);
      if (part === 1) {
        // the grooves between the ribs down the flank
        if (x > -1.45 && x < 0.3 && abs(y - 0.42) < 0.24 && abs(z) > 0.2) {
          const gx = x / 0.17, gf = abs(gx - round(gx));
          if (gf < 0.1) c = mixc(c, C.skinDark, 0.5);
        }
      }
      if (part === 1 || part === 2) {
        // freckles on the back and the top of the head
        if (h.ny > 0.35) {
          const fx = floor(x * 16), fz = floor(z * 16);
          if (hash3(fx, fz, 3, 17) > 0.9) { const ux = x * 16 - fx - 0.5, uz = z * 16 - fz - 0.5; if (ux * ux + uz * uz < 0.09) c = mixc(c, C.skinDark, 0.75); }
        }
      }
      if (part === 2) {
        toHead(x, y, z);
        // the smile: a long line round the snout, its corners lifted
        const az = abs(qz);
        if (qx > 0.5 && az < 0.64) {
          const my = -0.07 + 0.2 * P.smile * (az / 0.62) ** 2.2;
          const th = 0.017 + 0.006 * (1 - az / 0.64);
          if (abs(qy - my) < th) { c = C.mouth; h.spec = 0; }
          const cx = az - 0.63, cy = qy - (-0.07 + 0.2 * P.smile);
          if (cx * cx + cy * cy < 0.0012) { c = C.mouth; h.spec = 0; }
        }
        // nostrils and a blush under each eye
        const nxx = qx - 1.24, nyy = qy - 0.12, nzz = az - 0.13;
        if (nxx * nxx * 0.3 + nyy * nyy + nzz * nzz < 0.0007) c = C.mouth;
        const bx = qx - 0.98, by = qy - 0.1, bz = az - 0.5;
        const bl = bx * bx + by * by * 1.6 + bz * bz;
        if (bl < 0.02 && c !== C.mouth) c = mixc(c, C.blush, 0.55 * (1 - bl / 0.02));
      }
      if (part === 7 && P.wound > 0.01) {
        // the stump's end, raw until it seals
        const L = legs.find((l) => l.g < 1 && l.g < 0.2);
        if (L) {
          const dd = (x - L.C[0]) * L.a1[0] + (y - L.C[1]) * L.a1[1] + (z - L.C[2]) * L.a1[2];
          const k = smoothstep(0.05 - 0.07 * P.wound, 0.08, dd + 0.02) * P.wound;
          if (k > 0) { c = mixc(c, C.raw, k); h.spec = 0.5; }
        }
      }
      if (part === 10) c = mixc(c, C.belly, 0.4);
    }
    h.r = c[0]; h.g = c[1]; h.b = c[2];
    // parts lit through the skin
    const G = P.glow;
    let gk = 0;
    if (G.tail > 0 && x < -1.4) gk = max(gk, G.tail * smoothstep(-1.4, -1.75, x));
    if (G.spine > 0 && x > -2.75 && x < 0.55 && abs(z) < 0.085 && h.ny > 0.15) gk = max(gk, G.spine * (1 - abs(z) / 0.085));
    if (G.heart > 0) { const dx = x - 0.2, dy = y - 0.3, dz = z; gk = max(gk, G.heart * smoothstep(0.72, 0.2, sqrt(dx * dx + dy * dy + dz * dz))); }
    if (G.brain > 0 && (part === 2 || part === 6)) { toHead(x, y, z); const dx = qx - 0.5, dy = qy - 0.2, dz = qz; gk = max(gk, G.brain * smoothstep(0.6, 0.15, sqrt(dx * dx + dy * dy * 0.5 + dz * dz))); }
    if (part === 5) gk *= 0.22;
    if (gk > 0.01 && part !== 6) {
      h.r = h.r + (C.glow[0] - h.r) * gk * 0.6; h.g = h.g + (C.glow[1] - h.g) * gk * 0.6; h.b = h.b + (C.glow[2] - h.b) * gk * 0.6;
      h.er += C.glow[0] * 0.7 * gk; h.eg += C.glow[1] * 0.7 * gk; h.eb += C.glow[2] * 0.7 * gk;
    }
  };
  return sdfObject({ map, bound: [-0.62, 0.5, 0, 3.0], origin: P.pos, scale: P.scale, material, id: pose.id || "axolotl", outline: true });
}

export const meta = [
  {
    id: "sdf-axolotl", name: "Axolotl", group: "creatures", size: [10, 4, 6],
    desc: "A pale pink axolotl: wide smiling head, feathery gills, crest and tail fin, four splayed legs with toes; any leg can be a stump that buds and regrows, one leg opens as a section (bone, muscle, nerve), parts glow through the skin.",
    tags: ["animal", "salamander", "amphibian", "gills", "regeneration", "underwater"],
    demo: { w: 120, h: 100, draw: (g) => { render3d(g.fb, { camera: { pos: [4.6, 2.6, 6.4], target: [0.3, 0.5, 0], fov: 36 }, light: { dir: [0.5, 0.8, 0.5] }, sky: () => [0.16, 0.36, 0.4], objects: [axolotl({})] }); } },
  },
];
