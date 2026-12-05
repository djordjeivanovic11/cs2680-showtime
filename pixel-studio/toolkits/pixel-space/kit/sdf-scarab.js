// A dung beetle (scarab) for the SDF renderer (kit/sdf.js), 2026-11-14 (Why Arcade "strongest-animal"), drawn after photos of
// Onthophagus taurus on Wikimedia Commons: a compact, broad oval beetle, matte black; a big domed pronotum (the "shield" behind
// the head) as wide as the wing covers; a flat, rounded shovel of a head; small eyes at the sides of the head, set in under the
// pronotum's edge; short clubbed antennae; broad, toothed front legs for digging and shorter, spurred middle and hind legs.
// Horns are not part of this rig (they differ by species and sex); a film adds them in the beetle's own frame.
//
// Same pose and space as kit/sdf-beetle.js, so a film can swap one rig for the other: +x forward, +y up, +z the beetle's left; the
// body centre at the origin, about 2 units long; the feet rest at y = -0.55 (GROUND); `scale` = world units per beetle unit.
// pose = { pos, yaw, scale, rear, roll, head: {yaw, pitch}, eye: {open, wide, look}, ant: {wiggle, phase}, gait: {phase, amp},
//          crouch 0-1, coat: { shell, shellHi, body, bodyHi, eye, leg, legHi, ant } }
// Exports scarab(pose) -> sdfObject; scarabPoint(pose, name) -> world point ("head", "eye", "pronotum", "back", "tail", "feet").
import { sdfObject, sdSphere, sdCapsule, sdEllipsoid, setPart, clamp01, noise3 } from "./sdf.js";
import { rotY, rotX, mul3, tr3, ap3 } from "./sdf-assets.js";

const { sqrt, abs, min, max, sin, cos, PI } = Math;
const TAU = PI * 2;
export const GROUND = -0.55;
const PIVOT = [0.7, 0, 0];
/** Matte black with a faint warm sheen, as in the photos. */
export const SCARAB_COAT = {
  shell: [0.035, 0.032, 0.03], shellHi: [0.26, 0.23, 0.2], body: [0.03, 0.028, 0.026], bodyHi: [0.3, 0.27, 0.23],
  eye: [0.02, 0.018, 0.02], leg: [0.04, 0.035, 0.03], legHi: [0.2, 0.16, 0.12], ant: [0.32, 0.2, 0.1],
};
const mixc = (a, b, u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];
const sc = (a, k) => [a[0] * k, a[1] * k, a[2] * k];

// hips (pre-pitch body space) and the rest stance of each foot: [hip, foot x, foot z, side, tripod group]. Dung beetles stand wide
// and low; the front legs reach forward and out (diggers), the hind legs back.
const LEGS = [
  { hip: [0.5, -0.2, 0.22], fx: 0.95, fz: 0.78, s: 1, g: 0, front: 1 }, { hip: [0.5, -0.2, -0.22], fx: 0.95, fz: -0.78, s: -1, g: 1, front: 1 },
  { hip: [0.05, -0.22, 0.26], fx: 0.0, fz: 0.98, s: 1, g: 1 }, { hip: [0.05, -0.22, -0.26], fx: 0.0, fz: -0.98, s: -1, g: 0 },
  { hip: [-0.3, -0.2, 0.24], fx: -0.85, fz: 0.86, s: 1, g: 0 }, { hip: [-0.3, -0.2, -0.24], fx: -0.85, fz: -0.86, s: -1, g: 1 },
];
const L1 = 0.5, L2 = 0.62;

function frame(pose = {}) {
  const P = { pos: [0, 0, 0], yaw: 0, scale: 1, rear: 0, roll: 0, crouch: 0, ...pose };
  P.head = { yaw: 0, pitch: 0, ...(pose.head || {}) };
  P.eye = { open: 1, wide: 0, look: [0, 0], ...(pose.eye || {}) };
  P.ant = { wiggle: 0.3, phase: 0, ...(pose.ant || {}) };
  P.gait = { phase: 0, amp: 0, ...(pose.gait || {}) };
  const R = mul3(rotY(P.yaw), rotX(P.roll));
  return { P, R, RT: tr3(R) };
}
function pitchFwd(p, rear) { const c = cos(-rear), s = sin(-rear); const x = p[0] - PIVOT[0], y = p[1]; return [PIVOT[0] + x * c - y * s, x * s + y * c, p[2]]; }
function pitchInv(x, y, z, rear) { const c = cos(rear), s = sin(rear); const a = x - PIVOT[0]; return [PIVOT[0] + a * c - y * s, a * s + y * c, z]; }

/** Hip, knee and foot of each leg: a two-bone IK to a planted foot, the knee out and up. */
function legs(P) {
  const out = [], drop = -0.08 * P.crouch;
  for (const L of LEGS) {
    const hip = pitchFwd([L.hip[0], L.hip[1] + drop, L.hip[2]], P.rear);
    const w = (P.gait.phase + L.g * 0.5) % 1, a = P.gait.amp, stance = w < 0.5, k = stance ? w / 0.5 : (w - 0.5) / 0.5;
    const fxo = a * 0.24 * (stance ? 0.5 - k : -0.5 + k), lift = a * (stance ? 0 : 0.16 * sin(k * PI));
    const foot = [L.fx + fxo, GROUND + lift + 0.01, L.fz];
    const dx = foot[0] - hip[0], dy = foot[1] - hip[1], dz = foot[2] - hip[2], d = sqrt(dx * dx + dy * dy + dz * dz);
    const dd = min(d, L1 + L2 - 0.01), along = (L1 * L1 - L2 * L2 + dd * dd) / (2 * dd), hh = sqrt(max(0.0001, L1 * L1 - along * along));
    const u = [dx / d, dy / d, dz / d];
    let pole = [0, 0.7, L.s * 1.3];
    const pu = pole[0] * u[0] + pole[1] * u[1] + pole[2] * u[2];
    pole = [pole[0] - u[0] * pu, pole[1] - u[1] * pu, pole[2] - u[2] * pu];
    const pl = sqrt(pole[0] ** 2 + pole[1] ** 2 + pole[2] ** 2) || 1;
    const knee = [hip[0] + u[0] * along + pole[0] / pl * hh, hip[1] + u[1] * along + pole[1] / pl * hh, hip[2] + u[2] * along + pole[2] / pl * hh];
    out.push({ hip, knee, foot, front: !!L.front, s: L.s });
  }
  return out;
}

/** World position of a named point on the beetle. */
export function scarabPoint(pose, name) {
  const { P, R } = frame(pose);
  const tmp = [0, 0, 0], body = (v) => pitchFwd(v, P.rear);
  const pts = {
    tail: body([-0.95, 0.02, 0]), nozzle: body([-0.98, 0.02, 0]), head: body([0.95, 0.05, 0]), eye: body([0.86, 0.06, 0.34]),
    pronotum: body([0.4, 0.55, 0]), back: body([-0.3, 0.55, 0]), feet: [0.1, GROUND, 0], abdomen: body([-0.6, -0.05, 0]),
  };
  const v = pts[name] || [0, 0, 0];
  ap3(R, v[0], v[1], v[2], tmp);
  return [P.pos[0] + tmp[0] * P.scale, P.pos[1] + tmp[1] * P.scale, P.pos[2] + tmp[2] * P.scale];
}

export function scarab(pose = {}) {
  const { P, RT } = frame(pose);
  const C = { ...SCARAB_COAT, ...(pose.coat || {}) };
  const tmp = [0, 0, 0], LG = legs(P);
  const chy = cos(P.head.yaw), shy = sin(P.head.yaw), chp = cos(P.head.pitch), shp = sin(P.head.pitch);
  const crouchY = -0.08 * P.crouch;
  // antennae: three short segments from under the head's front corners, ending in a club
  const ants = [];
  for (const s of [-1, 1]) {
    let cur = [1.02, -0.02 + crouchY, s * 0.26], dir = [0.6, 0.15, s * 0.75];
    const pts = [cur];
    for (let i = 1; i <= 3; i++) {
      const w = P.ant.wiggle * 0.35 * sin(P.ant.phase * TAU + i * 0.9 + (s > 0 ? 0 : 1.6));
      dir = [dir[0], dir[1] + w * 0.4, dir[2] + w * 0.3];
      const dl = sqrt(dir[0] ** 2 + dir[1] ** 2 + dir[2] ** 2);
      dir = [dir[0] / dl, dir[1] / dl, dir[2] / dl];
      cur = [cur[0] + dir[0] * 0.09, cur[1] + dir[1] * 0.09, cur[2] + dir[2] * 0.09];
      pts.push(cur);
    }
    ants.push(pts);
  }
  const map = (px, py, pz) => {
    ap3(RT, px, py, pz, tmp);
    const wx = tmp[0], wy = tmp[1], wz = tmp[2];
    const q = pitchInv(wx, wy - crouchY, wz, P.rear), x = q[0], y = q[1], z = q[2];
    let best, pid;
    // wing covers: one broad oval dome, flat-ish on top, rounded at the back
    best = sdEllipsoid(x + 0.38, y - 0.12, z, 0.62, 0.4, 0.56); pid = 3;
    // pronotum: a big round shield as wide as the wing covers, highest at its front third
    const dp = sdEllipsoid(x - 0.36, y - 0.16, z, 0.42, 0.4, 0.57);
    if (dp < best) { best = dp; pid = 2; }
    // belly and the tip of the abdomen
    const db = sdEllipsoid(x + 0.2, y + 0.06, z, 0.85, 0.2, 0.46);
    if (db < best) { best = db; pid = 6; }
    // head: a flat rounded shovel (clypeus) about the neck, with small eyes at its sides
    {
      const nx = x - 0.72, ny = y + 0.02, nz = z;
      const hx = nx * chy + nz * shy, hz = -nx * shy + nz * chy;
      const hxx = hx * chp + ny * shp, hyy = -hx * shp + ny * chp;
      const dh = sdEllipsoid(hxx - 0.14, hyy + 0.02 + 0.06 * hxx, hz, 0.3, 0.12, 0.4);
      if (dh < best) { best = dh; pid = 1; }
      const eo = 0.35 + 0.65 * P.eye.open, ew = 1 + 0.25 * P.eye.wide;
      const dE = sdEllipsoid(hxx - 0.1, hyy - 0.06, abs(hz) - 0.33, 0.075 * ew, 0.07 * eo * ew + 0.008, 0.06 * ew);
      if (dE < best) { best = dE; pid = 4; }
    }
    // legs: front tibiae broad with three teeth on the outer edge; the others thinner with a spur
    for (let i = 0; i < 6; i++) {
      const g = LG[i];
      if (abs(wx - g.hip[0]) > 1.4 || abs(wz - g.hip[2]) > 1.3) continue;
      const d1 = sdCapsule(wx, wy, wz, g.hip[0], g.hip[1], g.hip[2], g.knee[0], g.knee[1], g.knee[2], g.front ? 0.075 : 0.065);
      let d2 = sdCapsule(wx, wy, wz, g.knee[0], g.knee[1], g.knee[2], g.foot[0], g.foot[1], g.foot[2], g.front ? 0.07 : 0.045);
      if (g.front) {
        for (const f of [0.45, 0.68, 0.9]) {
          const tx = g.knee[0] + (g.foot[0] - g.knee[0]) * f, ty = g.knee[1] + (g.foot[1] - g.knee[1]) * f, tz = g.knee[2] + (g.foot[2] - g.knee[2]) * f;
          d2 = min(d2, sdCapsule(wx, wy, wz, tx, ty, tz, tx + 0.04, ty + 0.03, tz + g.s * 0.1, 0.028));
        }
      } else {
        d2 = min(d2, sdCapsule(wx, wy, wz, g.foot[0], g.foot[1] + 0.05, g.foot[2], g.foot[0] - 0.1, g.foot[1] + 0.02, g.foot[2], 0.02));
      }
      const d3 = sdCapsule(wx, wy, wz, g.foot[0], g.foot[1], g.foot[2], g.foot[0] + 0.1, g.foot[1] - 0.01, g.foot[2] + g.s * 0.04, 0.03);
      const dl = min(d1, d2, d3);
      if (dl < best) { best = dl; pid = 5; }
    }
    // antennae with a club
    if (abs(wx - 1.1) < 0.6) for (const pts of ants) {
      for (let i = 0; i < 3; i++) {
        const da = sdCapsule(wx, wy, wz, pts[i][0], pts[i][1], pts[i][2], pts[i + 1][0], pts[i + 1][1], pts[i + 1][2], 0.022);
        if (da < best) { best = da; pid = 7; }
      }
      const e = pts[3], dc = sdEllipsoid(wx - e[0] - 0.03, wy - e[1], wz - e[2], 0.07, 0.045, 0.05);
      if (dc < best) { best = dc; pid = 7; }
    }
    setPart(pid);
    return best;
  };

  const material = (h) => {
    const part = h.part;
    ap3(RT, h.lx, h.ly, h.lz, tmp);
    const q = pitchInv(tmp[0], tmp[1] - crouchY, tmp[2], P.rear), x = q[0], y = q[1], z = q[2];
    const ndv = max(0, h.nx * h.vx + h.ny * h.vy + h.nz * h.vz);
    h.spec = 0.35; h.shin = 18; h.rim = 1.5; h.wrap = 0.1;
    let c;
    if (part === 3) {
      // matte wing covers with fine lengthwise grooves and a centre seam
      const stria = 0.5 + 0.5 * sin(abs(z) * 40);
      c = mixc(C.shell, C.shellHi, clamp01((1 - ndv) ** 2 * 0.55 + stria * 0.12));
      if (abs(z) < 0.016) c = sc(c, 0.4);
      h.spec = 0.45; h.shin = 22; h.rim = 1.7;
    } else if (part === 2 || part === 1) {
      // pronotum and head: finely pitted, a little glossier
      const pit = noise3(h.lx * 90, h.ly * 90, h.lz * 90, 7);
      c = mixc(C.body, C.bodyHi, clamp01((1 - ndv) ** 2 * 0.5 + (y > 0.3 ? 0.1 : 0)));
      c = sc(c, pit > 0.72 ? 0.7 : 1);
      h.spec = 0.6; h.shin = 30; h.rim = 1.7;
    } else if (part === 4) {
      c = C.eye; h.spec = 1; h.shin = 70; h.rim = 0.3; h.wrap = 0;
      const k = h.nx * 0.45 + h.ny * 0.75 + abs(h.nz) * 0.35;
      if (k > 0.86) { c = [1, 0.99, 0.95]; h.er = 0.45; h.eg = 0.45; h.eb = 0.4; }
    } else if (part === 5) {
      c = mixc(C.leg, C.legHi, clamp01((1 - ndv) ** 2 * 0.6)); h.spec = 0.4; h.shin = 20;
    } else if (part === 7) {
      c = C.ant; h.spec = 0.2;
    } else {
      c = mixc(C.body, C.bodyHi, 0.15);
    }
    const fn = noise3(h.lx * 40, h.ly * 40, h.lz * 40, 3);
    c = sc(c, fn > 0.8 ? 1.06 : fn < 0.2 ? 0.94 : 1);
    h.r = c[0]; h.g = c[1]; h.b = c[2];
  };

  return sdfObject({ map, bound: [0.1, 0, 0, 2.4], origin: P.pos, scale: P.scale, material, castShadow: pose.castShadow !== false, id: pose.id || "scarab" });
}

export const meta = [
  { name: "sdfScarab.scarab", tags: ["3d", "sdf", "animal", "insect", "beetle", "dung beetle", "scarab", "face", "rig", "legs-ik"],
    params: { rear: "rad", roll: "rad", head: "{yaw,pitch}", eye: "{open,wide,look}", ant: "{wiggle,phase}", gait: "{phase,amp}", crouch: "0-1", coat: "{shell,shellHi,body,bodyHi,eye,leg,legHi,ant}" },
    note: "dung beetle (after Onthophagus taurus photos): matte black, broad domed pronotum as wide as the elytra, flat shovel head, small side eyes, clubbed antennae, toothed digging front legs; same pose and space as sdf-beetle.js; horns are added by the film; scarabPoint for head, eye, pronotum, back, tail" },
];
