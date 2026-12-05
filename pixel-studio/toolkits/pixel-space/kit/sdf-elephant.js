// A rigged 3D African elephant with a real face for the SDF renderer (kit/sdf.js), 2026-11-13 (Why Arcade "elephant-cancer").
// Big domed head, two huge ears that flap, a trunk that hangs, swings and curls up, two ivory tusks, four pillar legs with toenails and a
// lateral walk, a tail with a tuft. Chibi-leaning proportions (head and eyes a little big) so the face reads at 40 px. The eyes are
// geometry (so they read from the side) with lids, brows and a catchlight; the mouth is drawn under the trunk root.
// Pure function of its pose: no clocks, no randomness (integer hashes only).
//
// Elephant space: +x forward (trunk), +y up, +z the elephant's left. About 4.6 long from rump to trunk root, 3.1 at the shoulder,
// feet on y = 0 (units: roughly metres).
// pose = {
//   pos [x,y,z], yaw, pitch, roll         root transform (radians)
//   walk (cycles), stride 0-1             gait phase and amplitude (feet lift and swing; the body sways)
//   head: { yaw, pitch, tilt }            relative to the body (radians; + pitch looks up)
//   trunk: { curl 0-1, swing, wave, sniff }   curl 0 hangs down, 1 is raised up with the tip curled; swing sideways (rad); wave 0-1 small ripple
//   ears: { flap 0-1 }                    0 ears laid back, 1 spread wide (flap by moving this with time)
//   face: { mood, blink 0-1, look [x,y], mouth 0-1 }  moods: neutral | happy | wide | worry | sleepy | smug
//   tail: { swing }, skin: { base, dark, ear, tusk, eye }
// }
import { sdfObject, sdSphere, sdEllipsoid, sdCapsule, sdRoundCone, smin, setPart, clamp01, mix, smoothstep, noise3, lodFade, render3d } from "./sdf.js";
import { rotY, rotZ, rotX, mul3, tr3, ap3 } from "./sdf-assets.js";

const { sqrt, abs, max, min, sin, cos, PI } = Math;
const TAU = PI * 2;

export const ELEPHANT_SKINS = {
  // warm grey-brown African elephant (the hero), a little dusty
  dusk: { base: [0.45, 0.38, 0.36], dark: [0.3, 0.24, 0.24], belly: [0.56, 0.46, 0.43], ear: [0.78, 0.5, 0.5], tusk: [0.95, 0.9, 0.78], eye: [0.14, 0.07, 0.04], nail: [0.82, 0.76, 0.66] },
  // a lighter mud-dusted neighbour
  dust: { base: [0.66, 0.54, 0.43], dark: [0.46, 0.36, 0.28], belly: [0.74, 0.62, 0.5], ear: [0.82, 0.55, 0.5], tusk: [0.95, 0.9, 0.78], eye: [0.14, 0.07, 0.04], nail: [0.84, 0.78, 0.66] },
};

const BODY = 0, HEAD = 1, EAR = 2, TRUNK = 3, EYE = 4, LEG = 5, NAIL = 6, TUSK = 7, TAIL = 8, BROW = 9, MOUTH = 10;
const HEAD_PIV = [1.95, 2.55, 0];

/** Trunk centre line in head space (x forward, y up) for a curl 0-1: 9 points from the root to the tip. */
export function trunkPoints(curl, sniff = 0, wave = 0, t = 0) {
  const pts = [];
  let x = 1.15, y = -0.2, a = mix(-1.3, 0.5, curl);       // direction angle (rad from +x; negative = down)
  const N = 9, L = 0.235;
  for (let i = 0; i < N; i++) {
    pts.push([x, y]);
    // a gentle S while hanging, a hooked tip when raised
    const bend = mix(0.1 - 0.02 * i, 0.07 + 0.075 * i, curl) + wave * 0.08 * sin(i * 0.9 - t * 6) + sniff * 0.06 * sin(i * 0.7 + t * 9);
    a += bend * (i < 2 ? 0.4 : 1);
    x += cos(a) * L; y += sin(a) * L;
  }
  pts.push([x, y]);
  return pts;
}


/** Ear sheet coordinates: U back from the front hinge along the sheet, V down along the sheet (tilted out at the bottom), N across it. (X, Y, Z) in head space, Z > 0 on the ear's side. */
export function earCoords(X, Y, Z, flare) {
  const ex = 0.1 - X, ev = 1.0 - Y, enz = Z - 0.64;
  const ct = cos(0.5), st = sin(0.5);
  const V = ev * ct + enz * st, A = -ev * st + enz * ct;
  const cf = cos(flare), sf = sin(flare);
  return { U: ex * cf + A * sf, V, N: -ex * sf + A * cf };
}
/** The ear's outline in sheet coordinates (U back, V down): a broad rounded upper part and a long pointed lobe hanging at the lower front (the shape of Africa). Approximate distance (inside < 0). */
export function earShape2d(U, V) {
  const ell = (sqrt(((U - 0.9) / 1.0) ** 2 + ((V - 0.62) / 0.72) ** 2) - 1) * 0.68;
  // lobe: a tapering capsule from (0.32, 0.7) to (0.12, 1.8)
  const ax = 0.32, ay = 0.7, bx = 0.12, by = 1.8, pax = U - ax, pay = V - ay, bax = bx - ax, bay = by - ay;
  const t = Math.max(0, Math.min(1, (pax * bax + pay * bay) / (bax * bax + bay * bay)));
  const lobe = Math.hypot(pax - bax * t, pay - bay * t) - (0.3 - 0.25 * t);
  return Math.max(Math.min(ell, lobe), -U);
}
/** A width measure for shading (0 at the front hinge, about 1 at the outer rim). */
export function earW(V) { return V < 0.62 ? 1.9 * Math.sqrt(Math.max(0.05, 1 - ((V - 0.62) / 0.72) ** 2)) : 1.9 * Math.sqrt(Math.max(0.05, 1 - ((V - 0.62) / 0.72) ** 2)) + 0.1; }
export function elephant(pose = {}) {
  const P = { pos: [0, 0, 0], yaw: 0, pitch: 0, roll: 0, walk: 0, stride: 0, ...pose };
  const head = { yaw: 0, pitch: 0, tilt: 0, ...pose.head };
  const tr = { curl: 0, swing: 0, wave: 0, sniff: 0, t: 0, ...pose.trunk };
  const ears = { flap: 0.35, ...pose.ears };
  const face = { mood: "neutral", blink: 0, look: [0, 0], mouth: 0, ...pose.face };
  const tail = { swing: 0, ...pose.tail };
  const sk = { ...ELEPHANT_SKINS.dusk, ...(typeof pose.skin === "string" ? ELEPHANT_SKINS[pose.skin] : pose.skin) };
  const ph = P.walk * TAU, st = P.stride;
  const bob = abs(sin(ph * 2)) * 0.035 * st;
  const sway = sin(ph) * 0.035 * st;
  const Rroot = mul3(rotY(P.yaw), mul3(rotZ(P.pitch), rotX(P.roll + sway)));
  const RrT = tr3(Rroot);
  const Rh = mul3(rotY(head.yaw), mul3(rotZ(head.pitch), rotX(head.tilt)));
  const RhT = tr3(Rh);
  const Rt = rotY(tr.swing), RtT = tr3(Rt);
  // legs: [hipX, side, phase offset] (lateral sequence: left hind, left fore, right hind, right fore)
  const LEGS = [[1.15, 1, 0.5, 0.4], [1.15, -1, 0.0, 0.4], [-1.4, 1, 0.0, 0.42], [-1.4, -1, 0.5, 0.42]];
  const legSeg = LEGS.map(([hx, s, po, r]) => {
    const a = ph + po * TAU;
    const swing = sin(a) * 0.42 * st, lift = max(0, cos(a)) * 0.2 * st;
    return { hip: [hx, 1.75 + bob, s * 0.6], foot: [hx + swing, 0.2 + lift, s * 0.62], r };
  });
  const eyeR = 0.23;
  const blink = clamp01(face.blink);
  const mood = face.mood;
  let lid = 1;
  if (mood === "sleepy") lid = 0.45; else if (mood === "happy") lid = 0.4; else if (mood === "wide") lid = 1.2; else if (mood === "worry") lid = 0.85; else if (mood === "smug") lid = 0.62;
  lid = mix(lid, 0.06, blink);
  const flare = mix(0.18, 1.0, clamp01(ears.flap));         // ear angle out from the head (rad)
  const trunkPts = trunkPoints(tr.curl, tr.sniff, tr.wave, tr.t);
  const TR = (i) => 0.47 - 0.3 * (i / (trunkPts.length - 1)) ** 0.8;   // trunk radius from root to tip
  const q = [0, 0, 0], hq = [0, 0, 0], tq = [0, 0, 0];

  // tusk centre line in head space (one side, z>0): out of the upper lip, down and forward, curving up
  const tuskPts = [[0.85, -0.5, 0.42], [1.08, -0.82, 0.5], [1.38, -1.0, 0.55], [1.72, -0.98, 0.52], [1.98, -0.8, 0.46]];

  const headD = (x, y, z) => {
    let d = sdEllipsoid(x - 0.35, y - 0.05, z, 0.95, 1.0, 0.78);                       // skull
    d = smin(d, sdEllipsoid(x - 0.2, y - 0.62, z, 0.78, 0.7, 0.7), 0.25);            // the forehead dome
    let pid = HEAD;
    d = smin(d, sdEllipsoid(x - 0.85, y + 0.15, z, 0.45, 0.6, 0.5), 0.22);              // brow and trunk root
    // eyes: small, sunk into the side of the head behind and above the trunk root, under a heavy lid and wrinkled skin
    for (const s of [-1, 1]) {
      const ez = z - s * 0.7;
      const e = sdEllipsoid(x - 0.74, y - 0.02, ez, 0.06, 0.07 * lid, 0.07);
      // the lid and the brow ridge: skin around the eye, thick above it
      const lidSkin = sdEllipsoid(x - 0.74, y - 0.07 - 0.03 * (1 - lid), ez + 0.07, 0.19, 0.13, 0.15);
      d = smin(d, lidSkin, 0.05);
      if (e < d) { d = e; pid = EYE; }
    }
    // the mouth drawn on a lower lip
    const lip = sdEllipsoid(x - 0.95, y + 0.7, z, 0.28, 0.2, 0.34);
    if (lip < d) { pid = MOUTH; }
    d = smin(d, lip, 0.12);
    return [d, pid];
  };

  const map = (x, y, z) => {
    ap3(RrT, x, y, z, q);
    const qx = q[0], qy = q[1], qz = q[2];
    let d = sdEllipsoid(qx - 0.1, qy - 2.2 - bob, qz, 2.15, 1.25, 0.98);              // barrel
    d = smin(d, sdSphere(qx + 1.45, qy - 2.2 - bob, qz, 1.0), 0.5);                  // rump
    d = smin(d, sdEllipsoid(qx - 1.05, qy - 2.28 - bob, qz, 1.1, 1.18, 0.95), 0.4);   // shoulders
    let pid = BODY;
    // legs
    let dl = 1e9, pl = LEG;
    for (const L of legSeg) {
      const c = sdRoundCone(qx, qy, qz, L.hip[0], L.hip[1], L.hip[2], L.foot[0], L.foot[1] + 0.12, L.foot[2], L.r, L.r * 0.82);
      const f = sdEllipsoid(qx - L.foot[0] - 0.02, qy - L.foot[1] - 0.05, qz - L.foot[2], L.r * 1.1, 0.16, L.r * 1.05);
      const lf = smin(c, f, 0.06);
      // toenails: three small pale ovals at the front of the foot
      const nails = min(sdEllipsoid(qx - L.foot[0] - L.r * 0.95, qy - L.foot[1] - 0.04, qz - L.foot[2], 0.07, 0.07, 0.12), sdEllipsoid(qx - L.foot[0] - L.r * 0.85, qy - L.foot[1] - 0.04, qz - L.foot[2] - 0.2, 0.07, 0.07, 0.1), sdEllipsoid(qx - L.foot[0] - L.r * 0.85, qy - L.foot[1] - 0.04, qz - L.foot[2] + 0.2, 0.07, 0.07, 0.1));
      if (lf < dl) { dl = lf; pl = LEG; }
      if (nails < dl) { dl = nails; pl = NAIL; }
    }
    if (dl < d) pid = pl;
    d = smin(d, dl, pl === NAIL ? 0.002 : 0.16);
    // tail
    {
      const sw = tail.swing + sin(ph) * 0.15 * st;
      const t1 = [-2.45, 2.5 + bob, sw * 0.05], t2 = [-2.6, 1.8, sw * 0.5], t3 = [-2.62, 1.0, sw * 0.9];
      const tl = min(sdCapsule(qx, qy, qz, t1[0], t1[1], t1[2], t2[0], t2[1], t2[2], 0.1), sdCapsule(qx, qy, qz, t2[0], t2[1], t2[2], t3[0], t3[1], t3[2], 0.07));
      const tuft = sdEllipsoid(qx - t3[0], qy - t3[1] + 0.15, qz - t3[2], 0.15, 0.3, 0.15);
      const tt = smin(tl, tuft, 0.05);
      if (tt < d) { pid = TAIL; d = smin(d, tt, 0.04); }
    }
    // head and everything on it
    const hx = qx - HEAD_PIV[0], hy = qy - HEAD_PIV[1] - bob, hz = qz - HEAD_PIV[2];
    if (hx * hx + hy * hy + hz * hz < 3.6 * 3.6 || d > 1) {
      ap3(RhT, hx, hy, hz, hq);
      const X = hq[0], Y = hq[1], Z = hq[2];
      const [dh, ph2] = headD(X, Y, Z);
      let dd = dh, pp = ph2;
      // ears (head space): an Africa-shaped leaf, broad where it joins the head and tapering to a long pointed lobe at the lower front, hung along
      // the side of the head just behind the eye (top of the head down to jaw level), lying over the neck and shoulder; it swings out by `flare`
      for (const s of [-1, 1]) {
        const E = earCoords(X, Y, Z * s, flare);
        const rag = 0.03 * noise3(E.U * 5, E.V * 5, s * 2.3, 11);
        const d2 = earShape2d(E.U, E.V + rag);
        const e = max(d2, abs(E.N + 0.025 * sin(E.U * 5 + E.V * 3)) - 0.05);
        if (e < dd) { dd = smin(dd, e, 0.03); pp = EAR; } else dd = smin(dd, e, 0.03);
      }
      // trunk (head space x,y; z = 0; swung about y at its root)
      {
        ap3(RtT, X - 1.15, Y, Z, tq);
        const tx = tq[0] + 1.15, ty = tq[1], tz = tq[2];
        let dt = 1e9;
        for (let i = 0; i < trunkPts.length - 1; i++) {
          const a = trunkPts[i], b = trunkPts[i + 1];
          const di = sdRoundCone(tx, ty, tz, a[0], a[1], 0, b[0], b[1], 0, TR(i), TR(i + 1));
          if (di < dt) dt = di;
        }
        // the tip: a slightly flattened bulb with a pad
        const tip = trunkPts[trunkPts.length - 1];
        dt = min(dt, sdSphere(tx - tip[0], ty - tip[1], tz, TR(trunkPts.length - 1) * 1.05));
        if (dt < dd) pp = TRUNK;
        dd = smin(dd, dt, 0.18);
      }
      // tusks
      for (const s of [-1, 1]) {
        let dtu = 1e9;
        for (let i = 0; i < tuskPts.length - 1; i++) {
          const a = tuskPts[i], b = tuskPts[i + 1];
          const r0 = 0.11 - i * 0.022, r1 = 0.11 - (i + 1) * 0.022;
          dtu = min(dtu, sdRoundCone(X, Y, (Z) * s, a[0], a[1], a[2], b[0], b[1], b[2], r0, max(0.025, r1)));
        }
        if (dtu < dd) { dd = dtu; pp = TUSK; }
      }
      if (dd < d) pid = pp;
      d = smin(d, dd, pp === EYE || pp === BROW || pp === TUSK ? 0.004 : 0.2);
      if (pp === EAR && dd < d + 0.05) pid = EAR;
    }
    setPart(pid);
    return d;
  };

  const material = (h) => {
    const part = h.part;
    ap3(RrT, h.lx, h.ly, h.lz, q);
    let r = sk.base[0], g = sk.base[1], b = sk.base[2];
    h.spec = 0.05; h.rim = 1.2; h.wrap = 0.2;
    ap3(RhT, q[0] - HEAD_PIV[0], q[1] - HEAD_PIV[1], q[2] - HEAD_PIV[2], hq);
    if (part === EYE) {
      r = sk.eye[0]; g = sk.eye[1]; b = sk.eye[2];
      h.spec = 0; h.shin = 10; h.wrap = 0.2; h.rim = 0.3;
      const s = hq[2] > 0 ? 1 : -1;
      const dx = hq[0] - 0.74, dy = hq[1] - 0.02 - (face.look?.[1] || 0) * 0.03, dz = (hq[2] - s * 0.7) * s - (face.look?.[0] || 0) * 0.03 * s;
      // an amber iris ring and a white catchlight
      const rr = sqrt(dy * dy + dz * dz);
      if (dx > 0.0 && rr < 0.06 && lid > 0.3) { r = 0.3; g = 0.17; b = 0.08; }
      
      h.r = r; h.g = g; h.b = b;
    } else if (part === BROW) {
      h.r = sk.dark[0] * 0.8; h.g = sk.dark[1] * 0.8; h.b = sk.dark[2] * 0.8;
    } else if (part === TUSK) {
      const n = noise3(h.x * 9, h.y * 9, h.z * 9, 4);
      h.r = sk.tusk[0] * (0.92 + n * 0.1); h.g = sk.tusk[1] * (0.92 + n * 0.1); h.b = sk.tusk[2] * (0.92 + n * 0.1);
      h.spec = 0.6; h.shin = 30; h.wrap = 0.15;
    } else if (part === NAIL) {
      h.r = sk.nail[0]; h.g = sk.nail[1]; h.b = sk.nail[2]; h.spec = 0.3; h.shin = 20;
    } else {
      const up = q[1];
      let kd = 0;
      if (part === BODY || part === LEG) {
        const belly = 1 - smoothstep(1.1, 2.0, up);
        r = mix(r, sk.belly[0], belly * 0.55); g = mix(g, sk.belly[1], belly * 0.55); b = mix(b, sk.belly[2], belly * 0.55);
        // skin folds: horizontal creases on legs, a few wrinkles on the body
        const w = noise3(h.lx * 3.5, h.ly * 11, h.lz * 3.5, 6);
        const crease = part === LEG ? abs(sin(h.ly * 17 + w * 5)) < 0.09 : abs(sin(h.ly * 6 + h.lx * 1.5 + w * 6)) < 0.07;
        if (crease) kd = 0.5;
      } else if (part === TRUNK) {
        const ring = abs(sin(hq[0] * 22 + hq[1] * 22 + noise3(h.lx * 4, h.ly * 4, h.lz * 4, 3) * 4)) < 0.12;
        if (ring) kd = 0.55;
        const under = clamp01(-(hq[1] + 0.3)) * 0;       // reserved
        void under;
      } else if (part === EAR) {
        const sg = hq[2] > 0 ? 1 : -1;
        const E = earCoords(hq[0], hq[1], hq[2] * sg, flare);
        // the outward face (towards the viewer on the ear's own side) is body-grey skin with veins; the inner face (towards the head) is pinkish
        const nq = [0, 0, 0], nh = [0, 0, 0];
        ap3(RrT, h.nx, h.ny, h.nz, nq); ap3(RhT, nq[0], nq[1], nq[2], nh);
        const outer = nh[2] * sg > -0.05 ? 1 : 0;
        const n1 = noise3(h.lx * 5, h.ly * 5, h.lz * 5, 2);
        const vein = abs(sin(n1 * 9 + E.V * 6)) < 0.09, fold = abs(sin(E.U * 9 + n1 * 3)) < 0.06;
        if (outer) {
          r = sk.base[0] * 0.98; g = sk.base[1] * 0.98; b = sk.base[2] * 0.98;
          if (vein || fold) { r *= 0.78; g *= 0.78; b *= 0.8; }
          const rim = smoothstep(0.75, 1.0, E.U / Math.max(0.2, earW(E.V)));
          r = mix(r, sk.dark[0], rim * 0.5); g = mix(g, sk.dark[1], rim * 0.5); b = mix(b, sk.dark[2], rim * 0.5);
        } else {
          r = sk.ear[0]; g = sk.ear[1]; b = sk.ear[2];
          if (vein) { r *= 0.86; g *= 0.8; b *= 0.8; }
          const rim = smoothstep(0.8, 1.0, E.U / Math.max(0.2, earW(E.V)));
          r = mix(r, sk.dark[0], rim * 0.6); g = mix(g, sk.dark[1], rim * 0.6); b = mix(b, sk.dark[2], rim * 0.6);
        }
        h.spec = 0.05;
      } else if (part === HEAD || part === MOUTH) {
        const X = hq[0], Y = hq[1], Z = hq[2];
        const eyeR2 = Math.hypot(X - 0.74, Y - 0.02, Math.abs(Z) - 0.7);
        const wr = (abs(sin(Y * 14 + noise3(h.lx * 3, h.ly * 3, h.lz * 3, 5) * 4)) < 0.07 && Y > -0.1 && Y < 0.7 && X < 0.9) || (eyeR2 > 0.12 && eyeR2 < 0.4 && abs(sin(eyeR2 * 38)) < 0.2);
        if (wr) kd = 0.4;
        // the mouth line on the lower lip
        if (part === MOUTH && X > 0.85) {
          const u = Z / 0.34, v = (Y + 0.7) / 0.2;
          const mo = face.mouth || 0;
          const curve = mood === "happy" || mood === "smug" ? 0.5 : mood === "worry" ? -0.35 : 0.15;
          let ink = false;
          if (mo > 0.05) { if ((u / (0.5 + 0.3 * mo)) ** 2 + ((v + 0.05) / (0.1 + 0.4 * mo)) ** 2 < 1) { r = 0.32; g = 0.1; b = 0.1; ink = true; } }
          else { const vv = -curve * (1 - u * u) * 0.8 - 0.1; if (abs(u) < 0.92 && abs(v - vv) < 0.1) { r = 0.22; g = 0.12; b = 0.11; ink = true; } }
          if (ink) h.outlineMul = 0;
        }
      } else if (part === TAIL) { r = sk.dark[0]; g = sk.dark[1]; b = sk.dark[2]; }
      if (kd > 0) { r = mix(r, sk.dark[0], kd); g = mix(g, sk.dark[1], kd); b = mix(b, sk.dark[2], kd); }
      // skin grain
      const fn = noise3(h.x * 40, h.y * 40, h.z * 40, 5);
      const fade = lodFade(1 / 40, h.px);
      if (fn > 0.7) { r = mix(r, r * 1.07, fade); g = mix(g, g * 1.06, fade); b = mix(b, b * 1.06, fade); }
      else if (fn < 0.26) { r = mix(r, r * 0.92, fade); g = mix(g, g * 0.91, fade); b = mix(b, b * 0.91, fade); }
      h.r = r; h.g = g; h.b = b;
    }
  };
  return sdfObject({ map, bound: [0.4, 1.9, 0, 4.4], origin: P.pos, scale: 1, material, id: "elephant" + (pose.id || "") });
}

/** A point on the elephant in world space for a head-space point (labels, looks): the head pivot placed by the pose. */
export function elephantHeadPoint(pose = {}, p = [0, 0, 0]) {
  const P = { pos: [0, 0, 0], yaw: 0, pitch: 0, roll: 0, ...pose };
  const head = { yaw: 0, pitch: 0, tilt: 0, ...pose.head };
  const Rroot = mul3(rotY(P.yaw), mul3(rotZ(P.pitch), rotX(P.roll)));
  const Rh = mul3(rotY(head.yaw), mul3(rotZ(head.pitch), rotX(head.tilt)));
  const a = [0, 0, 0]; ap3(Rh, p[0], p[1], p[2], a);
  const b = [0, 0, 0]; ap3(Rroot, a[0] + HEAD_PIV[0], a[1] + HEAD_PIV[1], a[2] + HEAD_PIV[2], b);
  return [b[0] + P.pos[0], b[1] + P.pos[1], b[2] + P.pos[2]];
}

const demoScene = (obj, cam) => ({ camera: cam, light: { dir: [0.5, 0.8, 0.5] }, sky: () => [0.85, 0.7, 0.66], objects: [obj] });
export const meta = [
  {
    name: "sdfElephant.elephant", tags: ["3d", "sdf", "animal", "rig", "character", "face", "mammal"],
    params: { walk: "gait cycles", stride: "0-1", trunk: "{curl,swing,wave,sniff}", ears: "{flap}", head: "{yaw,pitch,tilt}", face: "{mood,blink,look,mouth}", skin: "dusk|dust|{...}" },
    demo: { w: 120, h: 100, draw: (g, t) => { render3d(g.fb, demoScene(elephant({ walk: t, stride: 1, ears: { flap: 0.5 + 0.5 * sin(t * 6) }, face: { mood: "happy" } }), { pos: [8, 4, 9], target: [0, 1.8, 0], fov: 36 })); } },
  },
];
