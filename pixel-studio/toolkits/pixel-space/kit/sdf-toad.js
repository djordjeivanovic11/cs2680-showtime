// A common toad for the SDF renderer (kit/sdf.js), 2026-11-13 (Why Arcade "bombardier-beetle"): a squat warty olive-brown toad
// with a wide head, big bulging golden eyes with horizontal pupils and lids, a wide mouth that opens (the slot is cut out of the
// head, its walls red), a throat that breathes, a tongue that reaches out toward a target, stubby front legs braced on the ground
// and folded hind legs (which can stretch for a hop). Non-graphic: nothing is ever drawn inside the mouth but its red walls.
//
// Toad space: +x forward, +y up, +z left, the body about 2.4 units long, feet on y = 0.
// pose = { pos, yaw, scale, mouth 0-1, tongue { ext 0-1 (length in units: ext * 1.6), dir [x,y,z] (toad space) },
//   eye { open 0-1, squint 0-1, look [x,y] }, head { pitch, yaw }, lean (rad, whole body tips back), breath 0-1, legs 0-1 (hind stretch), crouch 0-1 }
// Exports toad(pose) -> sdfObject; toadPoint(pose, name) -> world point ("mouth", "eyeL", "eyeR", "tongueTip", "head").
import { sdfObject, sdEllipsoid, sdCapsule, sdSphere, smin, setPart, clamp01, noise3, smoothstep } from "./sdf.js";
import { rotY, rotZ, mul3, tr3, ap3 } from "./sdf-assets.js";

const { sqrt, abs, min, max, sin, cos } = Math;
const NECK = [0.6, 0.62, 0];
export const TOAD_COAT = { skin: [0.42, 0.36, 0.17], skinDark: [0.24, 0.2, 0.09], belly: [0.82, 0.74, 0.52], mouth: [0.78, 0.18, 0.2], iris: [0.95, 0.68, 0.14], pupil: [0.03, 0.02, 0.02], tongue: [0.95, 0.4, 0.5] };
const mixc = (a, b, u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];
const sc = (a, k) => [a[0] * k, a[1] * k, a[2] * k];

function frame(pose = {}) {
  const P = { pos: [0, 0, 0], yaw: 0, scale: 1, mouth: 0, lean: 0, breath: 0, legs: 0, crouch: 0, ...pose };
  P.tongue = { ext: 0, dir: [1, 0.05, 0], ...(pose.tongue || {}) };
  P.eye = { open: 1, squint: 0, look: [0, 0], ...(pose.eye || {}) };
  P.head = { pitch: 0, yaw: 0, ...(pose.head || {}) };
  const R = rotY(P.yaw);
  return { P, R, RT: tr3(R) };
}
const mouthPoint = (P) => [1.5, 0.52 + 0.06 * P.mouth, 0];

export function toadPoint(pose, name) {
  const { P, R } = frame(pose);
  const tmp = [0, 0, 0];
  const c = cos(P.head.pitch), s = sin(P.head.pitch);
  const hd = (v) => { const x = v[0] - NECK[0], y = v[1] - NECK[1]; return [NECK[0] + x * c - y * s, NECK[1] + x * s + y * c, v[2]]; };
  const d = P.tongue.dir, dl = sqrt(d[0] ** 2 + d[1] ** 2 + d[2] ** 2) || 1;
  const m = hd(mouthPoint(P));
  const pts = { mouth: m, eyeL: hd([1.15, 1.02, 0.4]), eyeR: hd([1.15, 1.02, -0.4]), head: hd([1.0, 0.7, 0]),
    tongueTip: [m[0] + d[0] / dl * P.tongue.ext * 1.6, m[1] + d[1] / dl * P.tongue.ext * 1.6, m[2] + d[2] / dl * P.tongue.ext * 1.6] };
  const v = pts[name] || [0, 0, 0];
  ap3(R, v[0], v[1] - 0 + (P.crouch ? -0.12 * P.crouch : 0), v[2], tmp);
  return [P.pos[0] + tmp[0] * P.scale, P.pos[1] + tmp[1] * P.scale, P.pos[2] + tmp[2] * P.scale];
}

export function toad(pose = {}) {
  const { P, RT } = frame(pose);
  const C = { ...TOAD_COAT, ...(pose.coat || {}) };
  const tmp = [0, 0, 0];
  const hc = cos(P.head.pitch), hs = sin(P.head.pitch), yc = cos(P.head.yaw), ys = sin(P.head.yaw);
  const lc = cos(P.lean), ls = sin(P.lean);
  const crY = -0.12 * P.crouch;
  const breath = 1 + 0.05 * P.breath;
  const slot = 0.015 + 0.2 * P.mouth;
  const tdir = (() => { const d = P.tongue.dir, l = sqrt(d[0] ** 2 + d[1] ** 2 + d[2] ** 2) || 1; return [d[0] / l, d[1] / l, d[2] / l]; })();
  const M0 = mouthPoint(P);
  const legExt = P.legs;
  const map = (px, py, pz) => {
    ap3(RT, px, py, pz, tmp);
    let x = tmp[0], y = tmp[1] - crY, z = tmp[2];
    // whole body leans back about the hips (x=-0.2)
    if (P.lean) { const a = x + 0.2; const nx = a * lc + y * ls, ny = -a * ls + y * lc; x = nx - 0.2; y = ny; }
    let best = 1e9, pid = 1;
    // body
    let d = sdEllipsoid(x + 0.35, y - 0.55, z, 1.05 * breath, 0.62 * breath, 0.82 * breath);
    pid = 1; best = d;
    // hind legs: folded thighs, or stretched
    for (let s = -1; s <= 1; s += 2) {
      const th = sdEllipsoid(x + 0.85 + 0.5 * legExt, y - 0.5 + 0.1 * legExt, z - s * 0.86, 0.5, 0.42, 0.28);
      const hx = -0.15 - 0.9 * legExt, hy = 0.08 + 0.45 * legExt;
      const sh = sdCapsule(x, y, z, -0.55 - 0.3 * legExt, 0.5, s * 0.92, hx, hy, s * 1.0, 0.17);
      const ft = sdEllipsoid(x - (hx + 0.15 + 0.2 * legExt), y - 0.06 - hy * 0.2, z - s * 1.02, 0.4, 0.07, 0.17);
      const dl = min(th, sh, ft);
      if (dl < best) { best = dl; pid = 5; }
      d = smin(d, min(th, sh), 0.12);
    }
    // front legs: stubby, braced forward
    for (let s = -1; s <= 1; s += 2) {
      const fl = sdCapsule(x, y, z, 0.55, 0.55, s * 0.62, 0.78, 0.07, s * 0.66, 0.15);
      const hand = sdEllipsoid(x - 0.9, y - 0.05, z - s * 0.68, 0.24, 0.08, 0.2);
      const dl = min(fl, hand);
      if (dl < best) { best = dl; pid = 5; }
      d = smin(d, fl, 0.1);
    }
    // head in its own frame about the neck
    {
      const nx = x - NECK[0], ny = y - NECK[1], nz = z;
      const ax = nx * yc + nz * ys, az = -nx * ys + nz * yc;
      const qx = ax * hc + ny * hs, qy = -ax * hs + ny * hc;
      let dh = sdEllipsoid(qx - 0.4, qy - 0.04, az, 0.66, 0.46, 0.72);
      // the mouth slot, cut from the front: a wedge opening toward +x
      const sy = qy + 0.1;
      const cut = max(abs(sy) - slot, -(qx - 0.18)) ;
      const cutBlend = max(cut, abs(az) - 0.62 + 0.18 * max(0, qx - 0.2));
      const dMouth = cutBlend;
      const dh2 = max(dh, -dMouth);
      // throat sac
      const ds = sdEllipsoid(qx - 0.45, qy + 0.38, az, 0.4 * breath, 0.2 * breath, 0.34 * breath);
      let hr = smin(dh2, ds, 0.1); let hp7 = false;
      // eyes: bulging domes on top, with lids
      for (let s = -1; s <= 1; s += 2) {
        const de = sdSphere(qx - 0.56, qy - 0.46, az - s * 0.4, 0.23);
        if (de < hr) { hr = de; }
        const dgl = sdEllipsoid(qx - 0.18, qy - 0.4, az - s * 0.5, 0.3, 0.2, 0.22);
        hr = smin(hr, dgl, 0.08);
      }
      const dCav = sdEllipsoid(qx - 0.3, qy + 0.1, az, 0.32, slot + 0.03, 0.55);
      if (P.mouth > 0.02 && dCav < hr) { hr = dCav; hp7 = true; }
      if (hr < best) { best = hr; pid = hp7 ? 7 : 2; }
      d = smin(d, hr, 0.1);
      // pick part for eye and mouth interior in material by position; mark eyes
      for (let s = -1; s <= 1; s += 2) {
        const de = sdSphere(qx - 0.56, qy - 0.46, az - s * 0.4, 0.23);
        if (de < best + 0.001) { best = de; pid = 4; }
      }
    }
    // tongue
    if (P.tongue.ext > 0.01) {
      const tip = [M0[0] + tdir[0] * P.tongue.ext * 1.6, M0[1] + tdir[1] * P.tongue.ext * 1.6, M0[2] + tdir[2] * P.tongue.ext * 1.6];
      const dt = sdCapsule(x, y, z, M0[0] - 0.25, M0[1] - 0.02, M0[2], tip[0], tip[1], tip[2], 0.07);
      const dtip = sdSphere(x - tip[0], y - tip[1], z - tip[2], 0.12);
      const dtt = min(dt, dtip);
      if (dtt < best) { best = dtt; pid = 6; }
    }
    setPart(pid);
    return best;
  };

  const material = (h) => {
    const part = h.part;
    ap3(RT, h.lx, h.ly, h.lz, tmp);
    const x = tmp[0], y = tmp[1] - crY, z = tmp[2];
    const n = [h.nx, h.ny, h.nz];
    h.spec = 0.18; h.rim = 1.1; h.wrap = 0.25;
    let c;
    const w1 = noise3(x * 9, y * 9, z * 9, 11), w2 = noise3(x * 18, y * 18, z * 18, 13);
    if (part === 4) {
      // iris with a horizontal pupil, in the world frame of the head; a catchlight toward the key light
      const nxy = [h.nx, h.ny, h.nz];
      const sd = z > 0 ? 1 : -1;
      const f = [0.62, 0.3, 0.55 * sd]; const fl = Math.hypot(...f); f[0] /= fl; f[1] /= fl; f[2] /= fl;
      const dotf = nxy[0] * f[0] + nxy[1] * f[1] + nxy[2] * f[2];
      // right = f x up(0,1,0); up' = right x f
      let r = [f[1] * 0 - f[2] * 1, f[2] * 0 - f[0] * 0, f[0] * 1 - f[1] * 0]; const rl = Math.hypot(...r) || 1; r = [r[0] / rl, r[1] / rl, r[2] / rl];
      const up = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]];
      const pu = (nxy[0] * r[0] + nxy[1] * r[1] + nxy[2] * r[2]) - P.eye.look[0] * 0.08, pv = (nxy[0] * up[0] + nxy[1] * up[1] + nxy[2] * up[2]) - P.eye.look[1] * 0.08;
      c = mixc(C.skin, C.iris, 0.0); h.spec = 1; h.shin = 60; h.rim = 0.4; h.wrap = 0;
      if (dotf > 0.3) c = C.iris; else c = mixc(C.skinDark, C.iris, 0.35);
      if (dotf > 0.72 && (pu / 0.3) ** 2 + (pv / 0.22) ** 2 < 1) c = C.pupil;
      // a catchlight toward the key light
      const cl = [(nxy[0] - 0.35), (nxy[1] - 0.8), (nxy[2] * sd - 0.3)];
      if (cl[0] * cl[0] + cl[1] * cl[1] + cl[2] * cl[2] < 0.09) { c = [1, 0.98, 0.9]; h.er = h.eg = h.eb = 0.4; }
      const front = dotf;
      void front;
      // the lid: skin pulled over from the top (open 0-1) and from below (squint)
      const top = 0.95 - 1.6 * (1 - P.eye.open) - 0.8 * P.eye.squint, bot = -0.9 + 0.9 * P.eye.squint;
      if (nxy[1] > top || nxy[1] < bot) { c = mixc(C.skin, C.skinDark, 0.3); h.er = h.eg = h.eb = 0; h.spec = 0.05; }
    } else if (part === 7) {
      c = sc(C.mouth, 0.75); h.spec = 0.3; h.wrap = 0.5;
    } else if (part === 6) {
      c = C.tongue; h.spec = 0.8; h.shin = 40; h.wrap = 0.5;
    } else if (part === 5) {
      c = mixc(C.skin, C.skinDark, 0.3 + 0.4 * w1);
    } else {
      // skin: warty olive with darker blotches, a pale belly and throat; the mouth walls are red
      const belly = smoothstep(0.35, 0.05, y) * (n[1] < 0.2 ? 1 : 0);
      c = mixc(C.skin, C.skinDark, smoothstep(0.55, 0.75, w1) * 0.8);
      if (w2 > 0.78) c = mixc(c, [0.62, 0.5, 0.26], 0.6);
      c = mixc(c, C.belly, clamp01(belly + (n[1] < -0.3 ? 0.9 : 0)));
      if (part === 2) {
        // inside the mouth slot: a red wall (normal faces up/down near the slot) in the front of the head
        const slotY = 0.5 + 0.0;
        void slotY;
        if (x > 1.0 && abs(y - 0.55) < 0.07 + 0.2 * P.mouth && abs(z) < 0.5 && P.mouth > 0.02) c = C.mouth;
      }
    }
    c = sc(c, 1);
    h.r = c[0]; h.g = c[1]; h.b = c[2];
  };

  return sdfObject({ map, bound: [0.1, 0.6, 0, 3.2], origin: P.pos, scale: P.scale, material, castShadow: pose.castShadow !== false, id: pose.id || "toad" });
}

export const meta = [
  { name: "sdfToad.toad", tags: ["3d", "sdf", "animal", "amphibian", "toad", "face", "rig"],
    params: { mouth: "0-1", tongue: "{ext,dir}", eye: "{open,squint,look}", head: "{pitch,yaw}", lean: "rad", breath: "0-1", legs: "0-1", crouch: "0-1" },
    note: "common toad: warty olive skin, bulging golden eyes with horizontal pupils and lids, a mouth slot that opens with red walls, a tongue that reaches a target direction, braced front legs and folded or stretched hind legs; toadPoint for the mouth, eyes and tongue tip" },
];
