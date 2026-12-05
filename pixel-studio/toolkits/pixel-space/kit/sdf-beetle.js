// A bombardier beetle for the SDF renderer (kit/sdf.js), 2026-11-13 (Why Arcade "bombardier-beetle"), drawn after a Brachinus
// bombardier beetle: a small oval beetle about 1 cm long, an orange head, pronotum (the "neck shield"), legs and abdomen, and
// blue-black ridged wing covers (elytra) with a glossy blue sheen. Head enlarged a little for a face (big dark eyes with
// catchlights, small mandibles, beaded antennae). Six legs on a tripod gait solved by a two-bone IK to planted feet; the rear
// can lift (`rear`) and the abdomen tip (the pygidium) extends as a short orange nozzle (`fire`), where the spray leaves.
//
// Beetle space: +x forward, +y up, +z the beetle's left; the body centre at the origin, about 2 units long; the feet rest at
// y = -0.55 (GROUND). `scale` sets how many world units one beetle unit is.
//
// pose = {
//   pos [x,y,z], yaw, scale, rear (rad, lifts the tail end about the shoulders), roll (rad, about the body axis)
//   head: { yaw, pitch }, eye: { open 0-1, wide 0-1, look [x,y] }, ant: { wiggle 0-1, phase }
//   gait: { phase (0-1 per stride), amp 0-1 (0 = standing) }, fire 0-1 (nozzle out), crouch 0-1 (body lowered)
//   glow 0-1 (a hot orange glow on the nozzle)
// }
// Exports beetle(pose) -> sdfObject; beetlePoint(pose, name) -> world point ("nozzle", "head", "eye", "pronotum", "tail", "feet").
import { sdfObject, sdSphere, sdCapsule, sdEllipsoid, smin, setPart, clamp01, mix, smoothstep, noise3 } from "./sdf.js";
import { rotY, rotZ, rotX, mul3, tr3, ap3 } from "./sdf-assets.js";

const { sqrt, abs, min, max, sin, cos, PI } = Math;
const TAU = PI * 2;
export const GROUND = -0.55;
const PIVOT = [0.8, 0, 0];
export const BEETLE_COAT = {
  shell: [0.05, 0.1, 0.36], shellHi: [0.2, 0.42, 0.95], orange: [0.97, 0.48, 0.1], orangeDark: [0.62, 0.22, 0.05],
  eye: [0.03, 0.025, 0.04], mandible: [0.3, 0.12, 0.05], leg: [0.9, 0.4, 0.08], ant: [0.85, 0.45, 0.12],
};
const mixc = (a, b, u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];
const sc = (a, k) => [a[0] * k, a[1] * k, a[2] * k];

// hips (pre-pitch body space), rest stance of the feet, one entry per leg: [hip, foot x, foot z, side, tripod group]
const LEGS = [
  { hip: [0.55, -0.12, 0.2], fx: 0.82, fz: 0.62, s: 1, g: 0 }, { hip: [0.55, -0.12, -0.2], fx: 0.82, fz: -0.62, s: -1, g: 1 },
  { hip: [0.18, -0.15, 0.24], fx: 0.12, fz: 0.82, s: 1, g: 1 }, { hip: [0.18, -0.15, -0.24], fx: 0.12, fz: -0.82, s: -1, g: 0 },
  { hip: [-0.2, -0.14, 0.24], fx: -0.62, fz: 0.78, s: 1, g: 0 }, { hip: [-0.2, -0.14, -0.24], fx: -0.62, fz: -0.78, s: -1, g: 1 },
];
const L1 = 0.62, L2 = 0.7;

function frame(pose = {}) {
  const P = { pos: [0, 0, 0], yaw: 0, scale: 1, rear: 0, roll: 0, fire: 0, crouch: 0, glow: 0, ...pose };
  P.head = { yaw: 0, pitch: 0, ...(pose.head || {}) };
  P.eye = { open: 1, wide: 0, look: [0, 0], ...(pose.eye || {}) };
  P.ant = { wiggle: 0.3, phase: 0, ...(pose.ant || {}) };
  P.gait = { phase: 0, amp: 0, ...(pose.gait || {}) };
  const R = mul3(rotY(P.yaw), rotX(P.roll));
  return { P, R, RT: tr3(R) };
}
/** Pitch about the shoulders: rest -> pitched (the tail rises for positive rear). */
function pitchFwd(p, rear) { const c = cos(-rear), s = sin(-rear); const x = p[0] - PIVOT[0], y = p[1]; return [PIVOT[0] + x * c - y * s, x * s + y * c, p[2]]; }
function pitchInv(x, y, z, rear) { const c = cos(rear), s = sin(rear); const a = x - PIVOT[0]; return [PIVOT[0] + a * c - y * s, a * s + y * c, z]; }

/** Foot and knee of each leg (pre-pitch body space, with the crouch lowering the hips). */
function legs(P) {
  const out = [];
  const drop = -0.1 * P.crouch;
  for (const L of LEGS) {
    const hip0 = [L.hip[0], L.hip[1] + drop, L.hip[2]];
    const hip = pitchFwd(hip0, P.rear);
    const ph = P.gait.phase + L.g * 0.5;
    const a = P.gait.amp;
    const w = ph - Math.floor(ph);
    // stance (0-0.5): the foot slides back; swing (0.5-1): lifted forward
    const stance = w < 0.5;
    const k = stance ? w / 0.5 : (w - 0.5) / 0.5;
    const fxo = a * 0.28 * (stance ? 0.5 - k : -0.5 + k) * 2 * 0.5 * 2;
    const lift = a * (stance ? 0 : 0.2 * sin(k * PI));
    const foot = [L.fx + fxo, GROUND + lift + 0.01, L.fz];
    // two-bone IK: knee out and up
    const dx = foot[0] - hip[0], dy = foot[1] - hip[1], dz = foot[2] - hip[2];
    let d = sqrt(dx * dx + dy * dy + dz * dz);
    const dd = min(d, L1 + L2 - 0.01);
    const along = (L1 * L1 - L2 * L2 + dd * dd) / (2 * dd);
    const hh = sqrt(max(0.0001, L1 * L1 - along * along));
    const u = [dx / d, dy / d, dz / d];
    // pole: outward (z side) and up
    let pole = [0, 0.8, L.s * 1.2];
    const pu = pole[0] * u[0] + pole[1] * u[1] + pole[2] * u[2];
    pole = [pole[0] - u[0] * pu, pole[1] - u[1] * pu, pole[2] - u[2] * pu];
    const pl = sqrt(pole[0] ** 2 + pole[1] ** 2 + pole[2] ** 2) || 1;
    const knee = [hip[0] + u[0] * along + pole[0] / pl * hh, hip[1] + u[1] * along + pole[1] / pl * hh, hip[2] + u[2] * along + pole[2] / pl * hh];
    out.push({ hip, knee, foot });
  }
  return out;
}

/** World position of a named point on the beetle. */
export function beetlePoint(pose, name) {
  const { P, R } = frame(pose);
  const tmp = [0, 0, 0];
  const body = (v) => { const q = pitchFwd(v, P.rear); return q; };
  const pts = {
    nozzle: body([-1.2 - 0.22 * P.fire, 0.02, 0]), tail: body([-1.1, 0.05, 0]), head: body([0.9, 0.1, 0]), eye: body([1.0, 0.2, 0.2]),
    pronotum: body([0.46, 0.34, 0]), back: body([-0.2, 0.52, 0]), feet: [0.2, GROUND, 0], abdomen: body([-0.7, 0.05, 0]),
  };
  const v = pts[name] || [0, 0, 0];
  ap3(R, v[0], v[1], v[2], tmp);
  return [P.pos[0] + tmp[0] * P.scale, P.pos[1] + tmp[1] * P.scale, P.pos[2] + tmp[2] * P.scale];
}

export function beetle(pose = {}) {
  const { P, RT } = frame(pose);
  const C = { ...BEETLE_COAT, ...(pose.coat || {}) };
  const tmp = [0, 0, 0];
  const LG = legs(P);
  const hy = P.head.yaw, hp = P.head.pitch;
  const chy = cos(hy), shy = sin(hy), chp = cos(hp), shp = sin(hp);
  const crouchY = -0.08 * P.crouch;
  const fire = P.fire;
  // antennae: a chain from the front of the head, waving
  const ants = [];
  for (const s of [-1, 1]) {
    const pts = [[1.1, 0.26 + crouchY, s * 0.1]];
    let dir = [0.7, 0.55, s * 0.5], cur = pts[0].slice();
    for (let i = 1; i <= 5; i++) {
      const w = P.ant.wiggle * 0.55 * sin(P.ant.phase * TAU + i * 0.9 + (s > 0 ? 0 : 1.6));
      dir = [dir[0], dir[1] - 0.14 + w * 0.5, dir[2] + w];
      const dl = sqrt(dir[0] ** 2 + dir[1] ** 2 + dir[2] ** 2);
      dir = [dir[0] / dl, dir[1] / dl, dir[2] / dl];
      cur = [cur[0] + dir[0] * 0.17, cur[1] + dir[1] * 0.17, cur[2] + dir[2] * 0.17];
      pts.push(cur);
    }
    ants.push(pts);
  }
  const map = (px, py, pz) => {
    // body frame (yaw removed)
    ap3(RT, px, py, pz, tmp);
    const wx = tmp[0], wy = tmp[1], wz = tmp[2];
    // legs live outside the pitch (they are solved in the pitched frame)
    let best = 1e9, pid = 1;
    // rest-frame point for the body shapes
    const q = pitchInv(wx, wy - crouchY, wz, P.rear);
    const x = q[0], y = q[1], z = q[2];
    const az = abs(z);
    // elytra: two shells with a seam, long and domed, ridged by the material
    // opt-in `oval: true` (2026-11-14, bombardier-beetle): one closed oval shell over both elytra (a fine seam and faint ribs in the
    // material) instead of two domed pods; the default is unchanged
    let de = P.oval ? sdEllipsoid(x + 0.3, y - 0.17, z, 0.8, 0.37, 0.47) : sdEllipsoid(x + 0.3, y - 0.2, az - 0.19, 0.78, 0.36, 0.3);
    de = max(de, -(sdEllipsoid(x + 0.3, y - 0.2, az + 0.02, 0.9, 0.2, 0.005)) * 0 - 1);
    best = de; pid = 3;
    // pronotum
    const dp = sdEllipsoid(x - 0.48, y - 0.14, z, 0.36, 0.3, 0.4);
    if (dp < best) { best = dp; pid = 2; }
    // abdomen tip below/behind the shells (orange), with the nozzle
    let dab = sdEllipsoid(x + 0.85, y + 0.02, z, 0.36, 0.2, 0.24);
    if (fire > 0.01) {
      const dn = sdCapsule(x, y, z, -1.05, 0.02, 0, -1.05 - 0.24 * fire, 0.02, 0, 0.1 - 0.03 * fire);
      dab = smin(dab, dn, 0.05);
    }
    if (dab < best) { best = dab; pid = 6; }
    // belly
    const db = sdEllipsoid(x + 0.1, y + 0.0, z, 0.8, 0.22, 0.34);
    if (db < best) { best = db; pid = 6; }
    // head (own frame about the neck)
    {
      const nx = x - 0.78, ny = y - 0.06, nz = z;
      const hx = nx * chy + nz * shy, hz = -nx * shy + nz * chy;
      const hxx = hx * chp + ny * shp, hyy = -hx * shp + ny * chp;
      const dh = sdEllipsoid(hxx - 0.12, hyy, hz, 0.34, 0.3, 0.36);
      if (dh < best) { best = dh; pid = 1; }
      const ez = abs(hz);
      const eo = 0.3 + 0.7 * P.eye.open;
      const dE = sdEllipsoid(hxx - 0.24, hyy - 0.1, ez - 0.2, 0.15, 0.17 * eo + 0.01, 0.15);
      if (dE < best) { best = dE; pid = 4; }
      // mandibles: two small curved nubs
      const dm = sdCapsule(hxx, hyy, ez, 0.42, -0.1, 0.1, 0.55, -0.12, 0.03, 0.04);
      if (dm < best) { best = dm; pid = 8; }
    }
    // legs
    for (let i = 0; i < 6; i++) {
      const g = LG[i];
      if (abs(wx - g.hip[0]) > 1.4 || abs(wz - g.hip[2]) > 1.2) continue;
      const d1 = sdCapsule(wx, wy, wz, g.hip[0], g.hip[1], g.hip[2], g.knee[0], g.knee[1], g.knee[2], 0.07);
      const d2 = sdCapsule(wx, wy, wz, g.knee[0], g.knee[1], g.knee[2], g.foot[0], g.foot[1], g.foot[2], 0.05);
      const d3 = sdCapsule(wx, wy, wz, g.foot[0], g.foot[1], g.foot[2], g.foot[0] + 0.1, g.foot[1] - 0.01, g.foot[2] + LEGS[i].s * 0.03, 0.045);
      const dl = min(d1, d2, d3);
      if (dl < best) { best = dl; pid = 5; }
    }
    // antennae
    for (let a = 0; a < 2; a++) {
      const pts = ants[a];
      if (abs(wx - 1.5) > 1.2) break;
      for (let i = 0; i < 5; i++) {
        const da = sdCapsule(wx, wy - crouchY * 0 , wz, pts[i][0], pts[i][1], pts[i][2], pts[i + 1][0], pts[i + 1][1], pts[i + 1][2], 0.028 + i * 0.004);
        if (da < best) { best = da; pid = 7; }
      }
    }
    setPart(pid);
    return best;
  };

  const material = (h) => {
    const part = h.part;
    ap3(RT, h.lx, h.ly, h.lz, tmp);
    const q = pitchInv(tmp[0], tmp[1] - crouchY, tmp[2], P.rear);
    const x = q[0], y = q[1], z = q[2];
    const n = [h.nx, h.ny, h.nz], v = [h.vx, h.vy, h.vz];
    h.spec = 0.2; h.rim = 1.2; h.wrap = 0.1;
    let c;
    const ndv = max(0, n[0] * v[0] + n[1] * v[1] + n[2] * v[2]);
    if (part === 3) {
      // glossy blue-black shell: longitudinal striae, a seam, a blue sheen toward the view edge, a bright specular
      const stria = 0.5 + 0.5 * sin(abs(z) * 46);
      const seam = abs(z) < (P.oval ? 0.014 : 0.03) ? 0.45 : 1;
      c = P.oval ? mixc(C.shell, C.shellHi, clamp01((1 - ndv) ** 3 * 0.45 + stria * 0.06)) : mixc(C.shell, C.shellHi, clamp01((1 - ndv) ** 2 * 0.7 + stria * 0.18));
      c = sc(c, seam);
      h.spec = 1.0; h.shin = 38; h.rim = 1.8;
    } else if (part === 2) {
      c = mixc(C.orangeDark, C.orange, clamp01(0.55 + y * 1.1)); h.spec = 0.45; h.shin = 24;
    } else if (part === 1) {
      c = mixc(C.orangeDark, C.orange, clamp01(0.6 + y)); h.spec = 0.45; h.shin = 24;
    } else if (part === 4) {
      c = C.eye; h.spec = 1; h.shin = 70; h.rim = 0.3; h.wrap = 0;
      // a catchlight toward the light, in the head's frame
      const lk = P.eye.look;
      const k = n[0] * (0.5 + lk[0] * 0.1) + n[1] * (0.7 + lk[1] * 0.1) + n[2] * 0.45 * (h.lz > 0 ? 1 : -1) * 0 + n[2] * 0.3;
      if (k > 0.93) { c = [1, 0.99, 0.95]; h.er = 0.5; h.eg = 0.5; h.eb = 0.45; }
    } else if (part === 5) {
      c = C.leg; h.spec = 0.4; h.shin = 20;
    } else if (part === 6) {
      c = mixc(C.orangeDark, C.orange, clamp01(0.5 + y * 1.5));
      if (x < -1.0 && P.glow > 0) { const g = P.glow; c = mixc(c, [1, 0.85, 0.5], g); h.er = 1.4 * g; h.eg = 0.9 * g; h.eb = 0.35 * g; }
      h.spec = 0.4;
    } else if (part === 7) {
      c = C.ant; h.spec = 0.2;
    } else { c = C.mandible; }
    const fn = noise3(h.lx * 40, h.ly * 40, h.lz * 40, 3);
    c = sc(c, fn > 0.8 ? 1.06 : fn < 0.2 ? 0.94 : 1);
    h.r = c[0]; h.g = c[1]; h.b = c[2];
  };

  return sdfObject({ map, bound: [0.1, 0, 0, 2.5], origin: P.pos, scale: P.scale, material, castShadow: pose.castShadow !== false, id: pose.id || "beetle" });
}

export const meta = [
  { name: "sdfBeetle.beetle", tags: ["3d", "sdf", "animal", "insect", "beetle", "face", "rig", "legs-ik"],
    params: { rear: "rad", head: "{yaw,pitch}", eye: "{open,wide,look}", ant: "{wiggle,phase}", gait: "{phase,amp}", fire: "0-1", crouch: "0-1", glow: "0-1", oval: "bool (one closed oval shell)" },
    note: "bombardier beetle: orange head/pronotum/legs, blue-black ridged elytra with a blue sheen, big dark eyes with catchlights, beaded antennae, six IK legs on a tripod gait, a liftable tail with an extendable nozzle; beetlePoint for the nozzle, head and eye" },
];
