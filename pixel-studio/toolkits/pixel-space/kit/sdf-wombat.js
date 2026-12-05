// A rigged 3D wombat with a real face for the SDF renderer (kit/sdf.js), 2026-11-13 (Why Arcade "wombat-cubes").
// A bare-nosed (common) wombat: a low barrel body with no visible neck, a broad flat-topped head, small rounded ears, a wide
// bare nose pad, short thick legs with big digging feet, a stub of a tail. Chubby, round-faced proportions so the face reads
// at 30 px; beady but expressive eyes (geometry, so they read from the side too), lids for blink, smug, sleepy and offended,
// brows, a small mouth that smiles, frowns, opens or chews.
// Optional x-ray mode (`xray` 0-1): a pale glowing shell for scanner shots (the scene composites what is inside).
// Pure function of its pose: no clocks, no randomness (integer hashes only).
//
// Wombat space: +x forward (nose), +y up, +z the wombat's left. About 1.0 long from nose to rump, 0.6 tall at the back,
// feet on y = 0 (units: metres for a 1 m adult).
// pose = {
//   pos [x,y,z], yaw, pitch, roll         root transform (radians)
//   walk (cycles), stride 0-1             gait phase and amplitude (feet lift and swing; the body bobs and waddles)
//   squash 0-1                            sit down / squish
//   head: { yaw, pitch, tilt }            relative to the body (radians)
//   nudge 0-1                             the head pushes forward and down (nosing something along)
//   sniff 0-1                             the nose twitches (use a value that changes with time)
//   face: { mood, blink 0-1, look:[x,y], mouth 0-1 }
//         moods: neutral | happy | smug | wide | offended | sleepy | worry
//   coat: { base, back, belly, nose, ear, eye }
//   xray 0-1, xrayColor [r,g,b]
// }
import { sdfObject, sdSphere, sdEllipsoid, sdCapsule, smin, setPart, clamp01, mix, smoothstep, noise3, lodFade, render3d } from "./sdf.js";
import { rotY, rotZ, rotX, mul3, tr3, ap3 } from "./sdf-assets.js";

const { sqrt, abs, max, min, sin, cos, PI } = Math;

export const WOMBAT_COATS = {
  // warm grey-brown bush wombat (the hero)
  sandy: { base: [0.55, 0.46, 0.38], back: [0.43, 0.36, 0.3], belly: [0.72, 0.63, 0.53], nose: [0.17, 0.14, 0.15], ear: [0.62, 0.42, 0.38], eye: [0.07, 0.05, 0.05] },
  // a darker, greyer neighbour
  grey: { base: [0.5, 0.46, 0.42], back: [0.38, 0.35, 0.32], belly: [0.66, 0.62, 0.56], nose: [0.15, 0.13, 0.14], ear: [0.56, 0.42, 0.4], eye: [0.06, 0.05, 0.05] },
};

// parts
const BODY = 0, HEAD = 1, EAR = 2, NOSE = 3, EYE = 4, LEG = 5, FOOT = 6, MUZZLE = 7, BROW = 8;

export function wombat(pose = {}) {
  const P = { pos: [0, 0, 0], yaw: 0, pitch: 0, roll: 0, walk: 0, stride: 0, squash: 0, nudge: 0, sniff: 0, xray: 0, xrayColor: [0.62, 1.0, 0.82], ...pose };
  const head = { yaw: 0, pitch: 0, tilt: 0, ...pose.head };
  const face = { mood: "neutral", blink: 0, look: [0, 0], mouth: 0, ...pose.face };
  const coat = { ...WOMBAT_COATS.sandy, ...(typeof pose.coat === "string" ? WOMBAT_COATS[pose.coat] : pose.coat) };
  const TAU = PI * 2;
  const ph = P.walk * TAU, st = P.stride;
  const bob = abs(sin(ph)) * 0.018 * st - P.squash * 0.06;
  const waddle = sin(ph) * 0.06 * st;
  const Rroot = mul3(rotY(P.yaw), mul3(rotZ(P.pitch), rotX(P.roll + waddle)));
  const RrT = tr3(Rroot);
  // head: pivot at the front of the shoulders; nudge pushes it forward and down
  const N = [0.34 + P.nudge * 0.06, 0.29 + bob - P.nudge * 0.07, 0];
  const Rh = mul3(rotY(head.yaw), mul3(rotZ(head.pitch - P.nudge * 0.25), rotX(head.tilt)));
  const RhT = tr3(Rh);
  // legs: [hipX, z, phase offset, radius]
  const LEGS = [[0.22, 1, 0, 0.085], [0.22, -1, 0.5, 0.085], [-0.26, 1, 0.5, 0.095], [-0.26, -1, 0, 0.095]];
  const legSeg = LEGS.map(([hx, s, po, r]) => {
    const a = ph + po * TAU;
    const swing = sin(a) * 0.075 * st;
    const lift = max(0, cos(a)) * 0.05 * st;
    const sq = P.squash;
    const hip = [hx, 0.15 + bob, s * 0.18];
    const foot = [hx + swing + 0.02, 0.045 + lift, s * (0.19 + sq * 0.05)];
    return { hip, foot, r };
  });
  const eyeR = 0.034;
  const blink = clamp01(face.blink);
  const mood = face.mood;
  // eye vertical size by mood (lids)
  let lid = 1;
  if (mood === "smug" || mood === "sleepy") lid = 0.5;
  else if (mood === "offended") lid = 0.6;
  else if (mood === "happy") lid = 0.22;
  else if (mood === "wide") lid = 1.18;
  lid = mix(lid, 0.08, blink);
  const eyeScale = mood === "wide" ? 1.15 : 1;
  const q = [0, 0, 0], hq = [0, 0, 0];

  // head-space distance (hq relative to the pivot N, rotated by RhT)
  const headD = (x, y, z) => {
    // skull: broad and flat-topped
    let d = sdEllipsoid(x - 0.08, y - 0.0, z, 0.2, 0.15, 0.22);
    let pid = HEAD;
    const ch = min(sdSphere(x - 0.12, y + 0.045, z - 0.115, 0.12), sdSphere(x - 0.12, y + 0.045, z + 0.115, 0.12));
    d = smin(d, ch, 0.08);
    const mz = sdEllipsoid(x - 0.235, y + 0.04, z, 0.09, 0.08, 0.12);
    if (mz < d) pid = MUZZLE;
    d = smin(d, mz, 0.06);
    // the bare nose pad: wide, flat-fronted, a little bumpy
    const tw = P.sniff ? sin(P.sniff * TAU) * 0.006 : 0;
    const nd = sdEllipsoid(x - 0.31 - tw, y + 0.018, z, 0.038, 0.054, 0.084);
    d = smin(d, nd, 0.015);
    if (nd < 0.004) pid = NOSE;
    // ears: small and rounded, on the top corners of the head
    for (const s of [-1, 1]) {
      const ex = x + 0.01, ey = y - 0.14, ez = z - s * 0.15;
      // tilt the ear outwards a little
      const c = cos(0.35 * s), sn = sin(0.35 * s);
      const ey2 = ey * c + ez * sn, ez2 = -ey * sn + ez * c;
      const e = sdEllipsoid(ex, ey2, ez2, 0.028, 0.065, 0.052);
      if (e < d) { d = smin(d, e, 0.02); pid = EAR; } else d = smin(d, e, 0.02);
    }
    // eyes (geometry): set into the face, wide apart
    for (const s of [-1, 1]) {
      const e = sdEllipsoid(x - 0.232, y - 0.048, z - s * 0.112, eyeR * 0.8 * eyeScale, eyeR * lid * eyeScale, eyeR * eyeScale);
      if (e < d) { d = e; pid = EYE; }
    }
    // brows: short ridges above the eyes, angled by mood
    if (mood === "offended" || mood === "worry" || mood === "smug") {
      const tilt = mood === "offended" ? -0.03 : mood === "worry" ? 0.03 : 0.0;
      for (const s of [-1, 1]) {
        const b = sdCapsule(x - 0.232, y - 0.098, z - s * 0.112, 0.012, (mood === "smug" ? 0.008 : tilt * 0.7) * -1, -s * 0.03, 0.0, tilt * 0.7, s * 0.03, 0.008);
        if (b < d) { d = b; pid = BROW; }
      }
    }
    return [d, pid];
  };

  const map = (x, y, z) => {
    ap3(RrT, x, y, z, q);
    const qx = q[0], qy = q[1], qz = q[2];
    // body: barrel torso, round rump, shoulders
    let d = sdEllipsoid(qx + 0.02, qy - 0.28 - bob, qz, 0.45, 0.24 - P.squash * 0.03, 0.29 + P.squash * 0.03);
    d = smin(d, sdSphere(qx + 0.27, qy - 0.27 - bob, qz, 0.25 + P.squash * 0.02), 0.12);
    d = smin(d, sdEllipsoid(qx - 0.2, qy - 0.27 - bob, qz, 0.22, 0.23, 0.27), 0.1);
    let pid = BODY;
    // legs and feet
    let dl = 1e9, pl = LEG;
    for (const L of legSeg) {
      const c = sdCapsule(qx, qy, qz, L.hip[0], L.hip[1], L.hip[2], L.foot[0], L.foot[1] + 0.03, L.foot[2], L.r);
      const f = sdEllipsoid(qx - L.foot[0] - 0.03, qy - L.foot[1], qz - L.foot[2], 0.085, 0.045, 0.07);
      const lf = smin(c, f, 0.03);
      if (lf < dl) { dl = lf; pl = f < c ? FOOT : LEG; }
    }
    if (dl < d) pid = pl;
    d = smin(d, dl, 0.05);
    // head
    const hx = qx - N[0], hy = qy - N[1], hz = qz - N[2];
    // quick bound for the head
    if (hx * hx + hy * hy + hz * hz < 0.45 * 0.45 || d > 0.2) {
      ap3(RhT, hx, hy, hz, hq);
      const [dh, ph2] = headD(hq[0], hq[1], hq[2]);
      if (dh < d) pid = ph2;
      d = smin(d, dh, pid === EYE || pid === BROW ? 0.005 : 0.07);
    }
    setPart(pid);
    return d;
  };

  const material = (h) => {
    const part = h.part;
    ap3(RrT, h.lx, h.ly, h.lz, q);
    let r = coat.base[0], g = coat.base[1], b = coat.base[2];
    h.spec = 0; h.rim = 1.2; h.wrap = 0.18;
    if (part === EYE) {
      r = coat.eye[0]; g = coat.eye[1]; b = coat.eye[2];
      h.spec = 1; h.shin = 70; h.wrap = 0; h.rim = 0.4;
      // a fixed catchlight on the upper front of each eye (head space)
      ap3(RhT, q[0] - N[0], q[1] - N[1], q[2] - N[2], hq);
      const s = hq[2] > 0 ? 1 : -1;
      const dx = hq[0] - 0.232, dy = hq[1] - 0.048 - (face.look?.[1] || 0) * 0.01, dz = (hq[2] - s * 0.112) * s - (face.look?.[0] || 0) * 0.01 * s;
      if (lid > 0.35 && dx > 0.012 && dy > 0.006 && dy < 0.024 && dz > -0.016 && dz < 0.004) { r = 1; g = 1; b = 0.96; h.unlit = 1; }
      h.r = r; h.g = g; h.b = b;
    } else if (part === NOSE) {
      r = coat.nose[0]; g = coat.nose[1]; b = coat.nose[2];
      const n = noise3(h.x * 140, h.y * 140, h.z * 140, 9);
      if (n > 0.62) { r *= 1.5; g *= 1.45; b *= 1.45; }
      h.spec = 0.6; h.shin = 24; h.wrap = 0.1;
      h.r = r; h.g = g; h.b = b;
    } else if (part === BROW) {
      h.r = coat.back[0] * 0.7; h.g = coat.back[1] * 0.7; h.b = coat.back[2] * 0.7;
    } else {
      // fur: darker back, lighter belly, cheeks and muzzle; ears darker rims with a warmer inside
      const up = q[1];
      if (part === BODY || part === LEG || part === FOOT) {
        const back = smoothstep(0.38, 0.55, up), belly = 1 - smoothstep(0.12, 0.26, up);
        r = mix(r, coat.back[0], back); g = mix(g, coat.back[1], back); b = mix(b, coat.back[2], back);
        r = mix(r, coat.belly[0], belly * 0.7); g = mix(g, coat.belly[1], belly * 0.7); b = mix(b, coat.belly[2], belly * 0.7);
        if (part === FOOT) { r *= 0.72; g *= 0.68; b *= 0.68; }
      } else if (part === MUZZLE || part === HEAD) {
        ap3(RhT, q[0] - N[0], q[1] - N[1], q[2] - N[2], hq);
        const hx = hq[0], hy = hq[1], hz = hq[2];
        const cheek = smoothstep(0.08, 0.18, hx) * (1 - smoothstep(0.0, 0.08, hy));
        r = mix(r, coat.belly[0], cheek * 0.6); g = mix(g, coat.belly[1], cheek * 0.6); b = mix(b, coat.belly[2], cheek * 0.6);
        const crown = smoothstep(0.08, 0.16, hy) * (1 - smoothstep(0.1, 0.2, hx));
        r = mix(r, coat.back[0], crown); g = mix(g, coat.back[1], crown); b = mix(b, coat.back[2], crown);
        // the mouth, drawn on the muzzle below the nose
        if (hx > 0.22) {
          const u = hz / 0.09, v = (hy + 0.095) / 0.08;
          const au = abs(u);
          const mo = face.mouth || 0;
          let ink = false;
          if (mo > 0.05) {
            if ((u / (0.45 + 0.25 * mo)) ** 2 + ((v + 0.05) / (0.12 + 0.3 * mo)) ** 2 < 1) { r = 0.3; g = 0.1; b = 0.1; ink = true; }
          } else {
            const curve = mood === "happy" || mood === "smug" ? 0.35 : mood === "offended" || mood === "worry" ? -0.3 : 0.1;
            const vv = -curve * (1 - (au / 0.6) ** 2) + curve * 0.4;
            if (au < 0.6 && abs(v - vv) < 0.11) ink = true;
            if (au < 0.06 && v > 0 && v < 0.55) ink = true;   // the groove up to the nose
            if (ink) { r = 0.25; g = 0.15; b = 0.13; }
          }
          if (ink) h.outlineMul = 0;
        }
      } else if (part === EAR) {
        ap3(RhT, q[0] - N[0], q[1] - N[1], q[2] - N[2], hq);
        if (hq[0] > 0.01) { r = coat.ear[0]; g = coat.ear[1]; b = coat.ear[2]; } else { r = coat.back[0]; g = coat.back[1]; b = coat.back[2]; }
      }
      // fur grain
      const fn = noise3(h.x * 90, h.y * 90, h.z * 90, 5);
      const fade = lodFade(1 / 90, h.px);
      if (fn > 0.74) { r = mix(r, r * 1.06, fade); g = mix(g, g * 1.05, fade); b = mix(b, b * 1.05, fade); }
      else if (fn < 0.24) { r = mix(r, r * 0.93, fade); g = mix(g, g * 0.92, fade); b = mix(b, b * 0.92, fade); }
      h.r = r; h.g = g; h.b = b;
    }
    if (P.xray > 0) {
      // x-ray: a pale glowing shell, brightest at the silhouette (the scene shows what is inside through it)
      const ndv = clamp01(h.nx * h.vx + h.ny * h.vy + h.nz * h.vz);
      const edge = (1 - ndv) ** 1.6;
      const c = P.xrayColor;
      const k = P.xray;
      h.r = mix(h.r, c[0] * (0.25 + 0.75 * edge), k); h.g = mix(h.g, c[1] * (0.25 + 0.75 * edge), k); h.b = mix(h.b, c[2] * (0.25 + 0.75 * edge), k);
      h.unlit = k > 0.5 ? 1 : 0; h.er = c[0] * edge * 0.4 * k; h.eg = c[1] * edge * 0.4 * k; h.eb = c[2] * edge * 0.4 * k;
    }
  };
  const bc = [0.08, 0.32, 0];
  return sdfObject({ map, bound: [bc[0], bc[1], bc[2], 0.72], origin: P.pos, scale: 1, material, id: "wombat" + (pose.id || "") });
}

/** A wombat scat: a dark brown block with soft bevelled edges, a little longer than wide (Yang et al. 2021: 2.3 x 2.5 x 4 cm). */
export function cubeMap(x, y, z, { w = 0.025, h = 0.023, l = 0.04, bevel = 0.006 } = {}) {
  const qx = abs(x) - l / 2 + bevel, qy = abs(y) - h / 2 + bevel, qz = abs(z) - w / 2 + bevel;
  return sqrt(max(qx, 0) ** 2 + max(qy, 0) ** 2 + max(qz, 0) ** 2) + min(max(qx, max(qy, qz)), 0) - bevel;
}

/** Material for a scat: matt dark brown, fibrous grain, a warmer edge. */
export function cubeMaterial(h, { tone = 0, wet = 0 } = {}) {
  const n = noise3(h.x * 420, h.y * 420, h.z * 420, 11);
  const fib = sin(h.x * 900 + n * 6) > 0.7 ? 0.9 : 1;
  const base = [0.36 + tone * 0.05, 0.24 + tone * 0.03, 0.15];
  h.r = base[0] * fib * (0.92 + n * 0.16); h.g = base[1] * fib * (0.92 + n * 0.16); h.b = base[2] * fib * (0.92 + n * 0.16);
  h.spec = 0.08 + wet * 0.6; h.shin = 18 + wet * 30; h.wrap = 0.08;
}

const demoScene = (obj, cam) => ({ camera: cam, light: { dir: [0.5, 0.8, 0.5] }, sky: () => [0.75, 0.84, 0.76], objects: [obj] });
export const meta = [
  {
    name: "sdfWombat.wombat", tags: ["3d", "sdf", "animal", "rig", "character", "face", "marsupial"],
    params: { walk: "gait cycles", stride: "0-1", nudge: "0-1", head: "{yaw,pitch,tilt}", face: "{mood,blink,look,mouth}", coat: "sandy|grey|{...}", xray: "0-1" },
    demo: { w: 90, h: 120, draw: (g, t) => { render3d(g.fb, demoScene(wombat({ walk: t, stride: 1, face: { mood: "happy" } }), { pos: [1.6, 0.8, 1.6], target: [0.1, 0.3, 0], fov: 34 })); } },
  },
];
