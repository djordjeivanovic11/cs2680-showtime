// A rigged 3D cat with a real face for the SDF renderer (kit/sdf.js), 2026-11-12 (Why Arcade "cat-feet").
// It grew from sdfAssets.cat (the site's first look) and keeps its rig (two halves that roll about the spine, so the
// righting reflex can be posed), but the head is a cat's, not a chibi doll's:
//   - a broad skull with full cheek fluff and a short muzzle with two whisker pads and a chin,
//   - flat triangular ears (a thin blade, pink inside, a dark rim and a tuft) that perk forward or flatten sideways,
//   - almond eyes with a dark liner, an iris that shades from gold rim to green, a pupil from slit to full moon,
//     two catchlights, a lid that drops for focus, smug or annoyed, closed arcs when happy,
//   - a pink nose pad, the "w" mouth that curls up or down, an open mouth with tongue and fangs,
//   - the tabby "M" on the forehead, cheek stripes, cream muzzle, chest bib and socks,
//   - optional props for a vet visit: `cone` (a cone collar) and `cast` (a bright cast on one leg).
// Pure function of its pose: no clocks, no randomness (integer hashes only).
//
// Cat space: +x forward (head), +y up, +z the cat's left. About 1.45 long from nose to tail root.
// pose = {
//   pos [x,y,z], yaw, pitch, roll            root transform (radians; roll about the spine)
//   rf, rr                                   roll of the front half / rear half about the spine (the righting reflex)
//   fp, rp                                   pitch of the front / rear half (bend in the middle: + folds the belly in)
//   legs: { fl, fr, hl, hr: { tuck, spread, reach } }  0-1 each
//   squash 0-1                               landing squash
//   head: { yaw, pitch, tilt }               relative to the chest
//   tail: { curl, swing, phase }
//   ears: { perk 0-1, flat 0-1 }             forward and up / flattened sideways ("airplane ears")
//   face: { mood, blink, mouth, look:[x,y], pupil 0-1 }
//         moods: neutral | wide | focus | smug | happy | annoyed | scared
//   coat: { base, stripe, cream, ear, nose, iris, rimIris, crownSoft (opt-in: soft crown stripes) }
//   cone: 0-1 (cone collar, 0 = none), cast: "fl"|"fr"|"hl"|"hr"|null, castColor: [r,g,b]
// }
import { sdfObject, sdSphere, sdRoundCone, smin, smax, setPart, clamp01, mix, smoothstep, noise3, lodFade, render3d } from "./sdf.js";
import { rotY, rotZ, rotX, mul3, tr3, ap3 } from "./sdf-assets.js";

const { sqrt, abs, max, min, sin, cos, PI } = Math;

export const TABBY_COAT = {
  base: [0.98, 0.58, 0.22], stripe: [0.8, 0.32, 0.1], cream: [1.0, 0.92, 0.8], ear: [1.0, 0.6, 0.64],
  nose: [0.96, 0.48, 0.56], iris: [0.52, 0.86, 0.3], rimIris: [0.98, 0.78, 0.22],
};

/** The cat's face on the head's front, in units of the head radius (u to the viewer's right when it faces you, v up). */
export function catFace(h, u, v, f) {
  const au = abs(u);
  const mood = f.mood || "neutral";
  const blink = f.blink || 0;
  const coat = f.coat;
  // --- markings under the features: cream muzzle and chin, tabby M on the brow, cheek stripes ---
  const muzzle = ((au / 0.34) ** 2 + ((v + 0.28) / 0.24) ** 2 < 1) || ((au / 0.2) ** 2 + ((v + 0.5) / 0.16) ** 2 < 1);
  if (muzzle) { h.r = coat.cream[0]; h.g = coat.cream[1]; h.b = coat.cream[2]; }
  else if (v > 0.44 && au < 0.34) {
    // the "M": three short vertical stripes with the outer ones leaning out
    const s1 = abs(u) < 0.035 && v < 0.78;
    const s2 = abs(au - 0.17 - (v - 0.44) * 0.25) < 0.035 && v < 0.74;
    if (s1 || s2) { h.r = coat.stripe[0]; h.g = coat.stripe[1]; h.b = coat.stripe[2]; }
  } else if (au > 0.66 && v < 0.08 && v > -0.4) {
    const st = sin(v * 26 - au * 7);
    if (st > 0.55) { h.r = coat.stripe[0]; h.g = coat.stripe[1]; h.b = coat.stripe[2]; }
  }
  // --- eyes: almond shapes, outer corner raised ---
  const ex = 0.42, ey = 0.12, ew = 0.24, eh = 0.25;
  const dx = au - ex;
  if (abs(dx) < ew * 1.25 && v > ey - eh * 1.4 && v < ey + eh * 1.5) {
    const k = clamp01(1 - (dx / ew) ** 2);
    const tilt = 0.1 * (dx / ew);                 // outer corners up
    let open = 0.98, lower = 0.85;
    if (mood === "wide" || mood === "scared") { open = 1.18; lower = 1.0; }
    else if (mood === "focus") open = 0.62;
    else if (mood === "smug") { open = 0.36; lower = 0.75; }
    else if (mood === "annoyed") open = 0.42;
    const flatTop = mood === "focus" || mood === "annoyed" || mood === "smug";
    let top = ey + tilt + eh * open * (flatTop ? min(1, k * 1.6) : sqrt(k));
    let bot = ey + tilt * 0.6 - eh * lower * sqrt(k);
    if (blink > 0) { const mid = ey + tilt * 0.8 - eh * 0.25; top = mix(top, mid, blink); bot = mix(bot, mid - 0.01, blink); }
    const liner = 0.035;
    if (mood === "happy") {
      // closed, upturned arcs
      const arc = ey + tilt - 0.06 + eh * 0.55 * k;
      if (abs(v - arc) < 0.04 && abs(dx) < ew * 0.95) { h.r = 0.16; h.g = 0.07; h.b = 0.05; return true; }
    } else if (k > 0 && v < top + liner && v > bot - liner) {
      if (v > top - 0.002 || v < bot + 0.002 || top - bot < 0.03) { h.r = 0.13; h.g = 0.06; h.b = 0.04; h.spec = 0; return true; }  // the dark liner
      const lk = f.look || [0, 0];
      const side = u < 0 ? -1 : 1;
      const cx = side * ex + lk[0] * ew * 0.35, cy = ey + tilt * 0.8 + lk[1] * eh * 0.25;
      const ir = eh * 0.98;
      const ix = u - cx, iy = v - cy;
      const rr = sqrt(ix * ix + iy * iy) / ir;
      if (rr < 1) {
        // iris: gold rim melting into green, darker ring at the edge
        const ic = mixC(coat.iris, coat.rimIris, smoothstep(0.35, 0.95, rr));
        const shade = 0.78 + 0.32 * clamp01(0.5 - iy / (ir * 2));
        let r = ic[0] * shade, g = ic[1] * shade, b = ic[2] * shade;
        if (rr > 0.9) { r *= 0.55; g *= 0.55; b *= 0.5; }
        const pw = ir * (0.14 + 0.72 * (f.pupil ?? 0.35)), ph = ir * 0.92;
        if ((ix / pw) ** 2 + (iy / ph) ** 2 < 1) { r = 0.05; g = 0.03; b = 0.06; }
        const h1x = ix + ir * 0.32 * side * -1, h1y = iy - ir * 0.36;
        if (h1x * h1x + h1y * h1y < (ir * 0.24) ** 2) { r = 1; g = 1; b = 0.97; }
        const h2x = ix - ir * 0.3 * side * -1, h2y = iy + ir * 0.42;
        if (h2x * h2x + h2y * h2y < (ir * 0.1) ** 2) { r = 0.95; g = 1; b = 0.9; }
        if (v > top - 0.06) { r *= 0.55; g *= 0.5; b *= 0.5; }   // the lid's shadow
        h.r = r; h.g = g; h.b = b; h.spec = 0.5; h.shin = 40;
      } else { h.r = 0.95; h.g = 0.93; h.b = 0.84; h.spec = 0.3; }
      return true;
    }
  }
  // --- nose pad: a rounded inverted triangle ---
  const ny = -0.16;
  const tw = 0.11 * clamp01((v - (ny - 0.075)) / 0.14);
  if (v < ny + 0.06 && v > ny - 0.075 && au < tw) {
    const edge = tw - au < 0.02 || v > ny + 0.04;
    h.r = coat.nose[0] * (edge ? 0.75 : 1); h.g = coat.nose[1] * (edge ? 0.7 : 1); h.b = coat.nose[2] * (edge ? 0.75 : 1); h.spec = 0.6; h.shin = 30;
    if (au < 0.03 && v > ny + 0.01) { h.r = mix(h.r, 1, 0.5); h.g = mix(h.g, 1, 0.5); h.b = mix(h.b, 1, 0.5); }
    return true;
  }
  const ink = [0.25, 0.09, 0.08];
  const base = ny - 0.12;
  const mo = f.mouth || 0;
  if (mo > 0.05) {
    // open mouth: dark, tongue below, two small fangs
    const mw = 0.12 * (0.7 + 0.6 * mo), mh = 0.04 + 0.16 * mo, my = base - mh * 0.75;
    const e = (u / mw) ** 2 + ((v - my) / mh) ** 2;
    if (e < 1) {
      h.r = 0.35; h.g = 0.06; h.b = 0.1; h.spec = 0;
      if (v < my - mh * 0.25) { h.r = 1; h.g = 0.5; h.b = 0.58; }
      if (v > my + mh * 0.45 && abs(au - mw * 0.55) < 0.025 && v > my + mh * 0.6 - (0.03 - abs(au - mw * 0.55))) { h.r = 1; h.g = 1; h.b = 0.95; }
      return true;
    }
  }
  // philtrum and the "w"
  if (au < 0.013 && v < ny - 0.07 && v > base - 0.02) { h.r = ink[0]; h.g = ink[1]; h.b = ink[2]; return true; }
  if (mo <= 0.05 && au < 0.17 && au > 0.008) {
    const sm = mood === "smug" || mood === "happy" ? 1 : mood === "annoyed" || mood === "scared" ? -1 : 0.3;
    const wv = base - 0.055 * sin(PI * au / 0.17) + sm * 0.05 * (au / 0.17) ** 2;
    if (abs(v - wv) < 0.02) { h.r = ink[0]; h.g = ink[1]; h.b = ink[2]; return true; }
  }
  // whisker dots on the pads
  if (v < ny - 0.05 && v > ny - 0.2 && au > 0.12 && au < 0.3) {
    const qx = (au - 0.12) / 0.06, qy = (v - (ny - 0.2)) / 0.05;
    const fx = qx - Math.floor(qx) - 0.5, fy = qy - Math.floor(qy) - 0.5;
    if (fx * fx + fy * fy < 0.05) { h.r *= 0.7; h.g *= 0.62; h.b *= 0.6; return true; }
  }
  return muzzle;
}
const mixC = (a, b, u) => [mix(a[0], b[0], u), mix(a[1], b[1], u), mix(a[2], b[2], u)];

export function tabby(pose = {}) {
  const P = {
    pos: [0, 0, 0], yaw: 0, pitch: 0, roll: 0, rf: 0, rr: 0, fp: 0, rp: 0, squash: 0, cone: 0, cast: null, castColor: [0.3, 0.72, 0.95],
    ...pose,
  };
  const legs = { fl: {}, fr: {}, hl: {}, hr: {}, ...pose.legs };
  const head = { yaw: 0, pitch: 0, tilt: 0, ...pose.head };
  const tail = { curl: 0.4, swing: 0, phase: 0, ...pose.tail };
  const ears = { perk: 0.3, flat: 0, ...pose.ears };
  const face = { mood: "neutral", blink: 0, mouth: 0, look: [0, 0], pupil: 0.35, ...pose.face };
  const coat = { ...TABBY_COAT, ...pose.coat };
  // build (all default 1, the house cat): body = torso length, leg = leg thickness, paw = paw size, cheek = cheek width
  // (a big cat: body 1.4, leg 1.4, paw 1.3, cheek 1.3); tail.droop lowers the tail's root so it hangs and curls up at the end
  const BU = { body: 1, leg: 1, paw: 1, cheek: 1, tail: 1, ...pose.build };
  const RX = -(BU.body - 1) * 0.58;
  face.coat = coat;
  const sq = P.squash;
  const Rroot = mul3(rotY(P.yaw), mul3(rotZ(P.pitch), rotX(P.roll)));
  const Cc = [0.24, 0.03 - sq * 0.05, 0], Pc = [-0.34, 0.0 - sq * 0.04, 0];
  const Rf = mul3(rotZ(P.fp), rotX(P.rf));
  const Rr = mul3(rotZ(-P.rp), rotX(P.rr));
  const tmp = [0, 0, 0];
  const world = (q, g) => {
    let x = q[0], y = q[1], z = q[2];
    if (g === 0) { ap3(Rf, x - Cc[0], y - Cc[1], z - Cc[2], tmp); x = Cc[0] + tmp[0]; y = Cc[1] + tmp[1]; z = Cc[2] + tmp[2]; }
    else if (g === 1) { ap3(Rr, x - Pc[0], y - Pc[1], z - Pc[2], tmp); x = Pc[0] + tmp[0] + RX; y = Pc[1] + tmp[1]; z = Pc[2] + tmp[2]; }
    ap3(Rroot, x, y, z, tmp);
    return [P.pos[0] + tmp[0], P.pos[1] + tmp[1], P.pos[2] + tmp[2]];
  };
  const lerp3 = (a, b, u) => [mix(a[0], b[0], u), mix(a[1], b[1], u), mix(a[2], b[2], u)];
  const RC = [], SP = [], EAR = [], groups = [];
  const addRC = (a, b, ra, rb, part) => RC.push(a[0], a[1], a[2], b[0], b[1], b[2], ra, rb, part);
  const addSP = (p, r, part) => SP.push(p[0], p[1], p[2], r, part);

  // --- head (front group) ---
  const headC0 = [0.7, 0.2 - sq * 0.03, 0];
  const Rh = mul3(rotY(head.yaw), mul3(rotZ(head.pitch), rotX(head.tilt)));
  const hv = (v) => { ap3(Rh, v[0], v[1], v[2], tmp); return [headC0[0] + tmp[0], headC0[1] + tmp[1], headC0[2] + tmp[2]]; };
  const HR = 0.235;
  const headW = world(headC0, 0);
  const g0 = { rc0: 0, sp0: 0, e0: 0 };
  addSP(headW, HR, 1);
  for (const s of [-1, 1]) {
    addSP(world(hv([0.02, -0.07, s * 0.15 * BU.cheek]), 0), 0.15 * BU.cheek, 1);                // cheek fluff
    addSP(world(hv([-0.04, -0.12, s * 0.19 * BU.cheek]), 0), 0.1 * BU.cheek, 1);                // ruff below the ears
    // ears: flat blades; perk swings the tip forward, flat lays them out sideways
    const tip = [-0.06 + ears.perk * 0.08 - ears.flat * 0.04, 0.47 - ears.flat * 0.17, s * (0.2 + ears.flat * 0.2)];
    // ears.size (default 1) shortens the blade toward its base: < 1 gives a big cat's small rounded ears (a tiger, a lion)
    const es = ears.size ?? 1, ew = ears.wide ?? 1, base = [-0.01, 0.15 - (ew - 1) * 0.06, s * 0.125 * ew];   // ears.wide > 1 sets them further apart and lower
    if (es !== 1) for (let k = 0; k < 3; k++) tip[k] = base[k] + (tip[k] - base[k]) * es;
    const a = world(hv(base), 0), b = world(hv(tip), 0);
    const f0 = world(hv([0, 0, 0]), 0), f1 = world(hv([1, 0, s * (0.25 + ears.flat * 0.6)]), 0);
    const nx = f1[0] - f0[0], ny = f1[1] - f0[1], nz = f1[2] - f0[2], nl = sqrt(nx * nx + ny * ny + nz * nz);
    EAR.push(a[0], a[1], a[2], b[0], b[1], b[2], 0.12, 0.018 + (ears.round || 0) * 0.05, nx / nl, ny / nl, nz / nl, 0.035, 2);   // ears.round 0-1: a rounder tip
    for (let k = 0; k < 3; k++) {
      const yy = -0.1 + k * 0.04;
      addRC(world(hv([0.19, yy, s * 0.09]), 0), world(hv([0.24, yy + (k - 1) * 0.05, s * (0.34 + k * 0.02)]), 0), 0.0045, 0.002, 8);
    }
  }
  addSP(world(hv([0.19, -0.075, 0]), 0), 0.105, 7);                         // muzzle
  addSP(world(hv([0.15, -0.16, 0]), 0), 0.07, 7);                           // chin
  addRC(world([0.38, 0.06, 0], 0), headW, 0.17, 0.14, 0);                   // neck
  const chestW = world(Cc, 0);
  addSP(chestW, 0.24, 0);
  addSP(world([0.4, -0.06, 0], 0), 0.16, 9);                                // chest bib fluff
  const legPoses = {
    fl: { s: 1, tuckE: [0.4, -0.18, 0.17], tuckP: [0.55, -0.16, 0.12], extE: [0.3, -0.27, 0.12], extP: [0.35, -0.52, 0.12], sprE: [0.3, -0.16, 0.32], sprP: [0.36, -0.4, 0.46], reachP: [0.62, -0.38, 0.13] },
    fr: { s: -1, tuckE: [0.4, -0.18, -0.17], tuckP: [0.55, -0.16, -0.12], extE: [0.3, -0.27, -0.12], extP: [0.35, -0.52, -0.12], sprE: [0.3, -0.16, -0.32], sprP: [0.36, -0.4, -0.46], reachP: [0.62, -0.38, -0.13] },
  };
  const castOn = (key) => P.cast === key;
  const frontLeg = (key) => {
    const L = legs[key], d = legPoses[key];
    let E = lerp3(d.extE, d.tuckE, L.tuck || 0), Pw = lerp3(d.extP, d.tuckP, L.tuck || 0);
    E = lerp3(E, d.sprE, L.spread || 0); Pw = lerp3(Pw, d.sprP, L.spread || 0);
    Pw = lerp3(Pw, d.reachP, L.reach || 0);
    Pw[1] += sq * 0.1;
    const sh = [0.3, -0.05, d.s * 0.14];
    const c = castOn(key) ? 10 : 3;
    addRC(world(sh, 0), world(E, 0), 0.1 * BU.leg, (castOn(key) ? 0.09 : 0.07) * BU.leg, 3);
    addRC(world(E, 0), world(Pw, 0), (castOn(key) ? 0.085 : 0.07) * BU.leg, (castOn(key) ? 0.08 : 0.058) * BU.leg, c);
    addSP(world([Pw[0] + 0.04, Pw[1] - 0.012, Pw[2]], 0), 0.075 * BU.paw, castOn(key) ? 10 : 6);
  };
  frontLeg("fl"); frontLeg("fr");
  // the cone collar: a thin open frustum around the neck, opening toward the face
  const CONE = [];
  if (P.cone > 0) {
    const a = world(hv([-0.12, -0.02, 0]), 0), b = world(hv([0.2 + 0.06 * P.cone, -0.02, 0]), 0);
    CONE.push(a, b, 0.2, 0.44 * P.cone + 0.12);
  }
  groups.push({ c: [(headW[0] + chestW[0]) / 2, (headW[1] + chestW[1]) / 2, (headW[2] + chestW[2]) / 2], R: 0.92, rc0: g0.rc0, rc1: RC.length / 9, sp0: g0.sp0, sp1: SP.length / 5, e0: 0, e1: EAR.length / 13, k: 0.05 });

  // --- rear half ---
  const g1 = { rc0: RC.length / 9, sp0: SP.length / 5 };
  const pelvisW = world(Pc, 1);
  addSP(pelvisW, 0.22, 0);
  const hindPoses = {
    hl: { s: 1, tuckK: [-0.18, -0.12, 0.18], tuckP: [-0.05, -0.2, 0.13], extK: [-0.26, -0.22, 0.2], extP: [-0.44, -0.5, 0.15], sprK: [-0.3, -0.12, 0.34], sprP: [-0.42, -0.4, 0.5], reachP: [-0.62, -0.42, 0.16] },
    hr: { s: -1, tuckK: [-0.18, -0.12, -0.18], tuckP: [-0.05, -0.2, -0.13], extK: [-0.26, -0.22, -0.2], extP: [-0.44, -0.5, -0.15], sprK: [-0.3, -0.12, -0.34], sprP: [-0.42, -0.4, -0.5], reachP: [-0.62, -0.42, -0.16] },
  };
  const hindLeg = (key) => {
    const L = legs[key], d = hindPoses[key];
    let K = lerp3(d.extK, d.tuckK, L.tuck || 0), Pw = lerp3(d.extP, d.tuckP, L.tuck || 0);
    K = lerp3(K, d.sprK, L.spread || 0); Pw = lerp3(Pw, d.sprP, L.spread || 0);
    Pw = lerp3(Pw, d.reachP, L.reach || 0);
    Pw[1] += sq * 0.1;
    const hip = [-0.4, -0.02, d.s * 0.15];
    addRC(world(hip, 1), world(K, 1), 0.145 * BU.leg, 0.075 * BU.leg, 4);
    addRC(world(K, 1), world(Pw, 1), (castOn(key) ? 0.085 : 0.07) * BU.leg, (castOn(key) ? 0.08 : 0.056) * BU.leg, castOn(key) ? 10 : 4);
    addSP(world([Pw[0] + 0.045, Pw[1] - 0.012, Pw[2]], 1), 0.075 * BU.paw, castOn(key) ? 10 : 6);
  };
  hindLeg("hl"); hindLeg("hr");
  const tpts = [];
  {
    let x = -0.5, y = 0.08, z = 0;
    let a = 0.1 + tail.curl * 0.4 - (tail.droop || 0);
    tpts.push(world([x, y, z], 1));
    for (let i = 0; i < 8; i++) {
      a += tail.curl * 0.26;
      const w = tail.swing * sin(tail.phase - i * 0.75) * (0.04 + i * 0.03);
      x -= 0.095 * BU.tail * cos(a); y += 0.095 * BU.tail * sin(a); z += w;
      tpts.push(world([x, y, z], 1));
    }
  }
  for (let i = 0; i < 8; i++) addRC(tpts[i], tpts[i + 1], 0.066 - i * 0.002, 0.064 - i * 0.0025 - (i === 7 ? 0.012 : 0), 5);
  const tipW = tpts[8];
  groups.push({ c: [(pelvisW[0] + tipW[0]) / 2, (pelvisW[1] + tipW[1]) / 2, (pelvisW[2] + tipW[2]) / 2], R: 0.72 + abs(pelvisW[0] - tipW[0]) * 0.25 + abs(pelvisW[1] - tipW[1]) * 0.25, rc0: g1.rc0, rc1: RC.length / 9, sp0: g1.sp0, sp1: SP.length / 5, e0: 0, e1: 0, k: 0.05 });
  const g2 = { rc0: RC.length / 9, sp0: SP.length / 5 };
  addRC(pelvisW, chestW, 0.2, 0.23, 0);
  const midW = world([-0.05, -0.03, 0], 1);
  addSP([(pelvisW[0] + chestW[0] + midW[0]) / 3, (pelvisW[1] + chestW[1] + midW[1]) / 3 - 0.02, (pelvisW[2] + chestW[2] + midW[2]) / 3], 0.2, 0);
  groups.push({ c: [(pelvisW[0] + chestW[0]) / 2, (pelvisW[1] + chestW[1]) / 2, (pelvisW[2] + chestW[2]) / 2], R: 0.62 + (BU.body - 1) * 0.3, rc0: g2.rc0, rc1: RC.length / 9, sp0: g2.sp0, sp1: SP.length / 5, e0: 0, e1: 0, k: 0.1 });

  const rcA = Float64Array.from(RC), spA = Float64Array.from(SP), eA = Float64Array.from(EAR);
  const NG = groups.length;
  const rcB = new Float64Array((RC.length / 9) * 4);
  for (let i = 0; i < RC.length / 9; i++) {
    const o = i * 9;
    rcB[i * 4] = (rcA[o] + rcA[o + 3]) / 2; rcB[i * 4 + 1] = (rcA[o + 1] + rcA[o + 4]) / 2; rcB[i * 4 + 2] = (rcA[o + 2] + rcA[o + 5]) / 2;
    rcB[i * 4 + 3] = sqrt((rcA[o] - rcA[o + 3]) ** 2 + (rcA[o + 1] - rcA[o + 4]) ** 2 + (rcA[o + 2] - rcA[o + 5]) ** 2) / 2 + max(rcA[o + 6], rcA[o + 7]);
  }
  const K = 0.07;
  const coneD = (x, y, z) => {
    if (!CONE.length) return 1e9;
    const [a, b, ra, rb] = CONE;
    const ax = b[0] - a[0], ay = b[1] - a[1], az = b[2] - a[2], L = sqrt(ax * ax + ay * ay + az * az);
    const ux = ax / L, uy = ay / L, uz = az / L;
    const px = x - a[0], py = y - a[1], pz = z - a[2];
    const t = px * ux + py * uy + pz * uz;
    const qx = px - ux * t, qy = py - uy * t, qz = pz - uz * t;
    const r = sqrt(qx * qx + qy * qy + qz * qz);
    const tc = clamp01(t / L);
    const shell = abs(r - mix(ra, rb, tc)) - 0.014;
    return max(shell, max(-t, t - L));
  };
  const map = (x, y, z) => {
    let best = 1e9, raw = 1e9, pid = 0;
    for (let gi = 0; gi < NG; gi++) {
      const grp = groups[gi];
      const db = sqrt((x - grp.c[0]) ** 2 + (y - grp.c[1]) ** 2 + (z - grp.c[2]) ** 2) - grp.R - 0.1;
      if (db > best + 0.3) continue;
      const kk = grp.k;
      let dg = 1e9;
      for (let i = grp.rc0, o = grp.rc0 * 9, ob = grp.rc0 * 4; i < grp.rc1; i++, o += 9, ob += 4) {
        const bd = sqrt((x - rcB[ob]) ** 2 + (y - rcB[ob + 1]) ** 2 + (z - rcB[ob + 2]) ** 2) - rcB[ob + 3];
        let d;
        if (bd > dg + kk && dg < 1e8) d = bd;
        else {
          d = sdRoundCone(x, y, z, rcA[o], rcA[o + 1], rcA[o + 2], rcA[o + 3], rcA[o + 4], rcA[o + 5], rcA[o + 6], rcA[o + 7]);
          if (d < raw) { raw = d; pid = rcA[o + 8]; }
        }
        dg = dg > 1e8 ? d : smin(dg, d, kk);
      }
      for (let i = grp.sp0, o = grp.sp0 * 5; i < grp.sp1; i++, o += 5) {
        const d = sqrt((x - spA[o]) ** 2 + (y - spA[o + 1]) ** 2 + (z - spA[o + 2]) ** 2) - spA[o + 3];
        if (d < raw) { raw = d; pid = spA[o + 4]; }
        dg = dg > 1e8 ? d : smin(dg, d, kk);
      }
      for (let i = grp.e0, o = grp.e0 * 13; i < grp.e1; i++, o += 13) {
        const cone = sdRoundCone(x, y, z, eA[o], eA[o + 1], eA[o + 2], eA[o + 3], eA[o + 4], eA[o + 5], eA[o + 6], eA[o + 7]);
        const pl = abs((x - eA[o]) * eA[o + 8] + (y - eA[o + 1]) * eA[o + 9] + (z - eA[o + 2]) * eA[o + 10]) - eA[o + 11];
        const d = smax(cone, pl, 0.015);
        if (d < raw) { raw = d; pid = 2; }
        dg = dg > 1e8 ? d : smin(dg, d, 0.03);
      }
      best = best > 1e8 ? dg : smin(best, dg, K);
    }
    const dc = coneD(x, y, z);
    if (dc < best) { best = dc; pid = 11; raw = dc; }
    setPart(pid);
    return best;
  };
  const bc = [(headW[0] + tipW[0]) / 2, (headW[1] + tipW[1]) / 2, (headW[2] + tipW[2]) / 2];
  const dh = sqrt((headW[0] - bc[0]) ** 2 + (headW[1] - bc[1]) ** 2 + (headW[2] - bc[2]) ** 2);
  const bR = max(dh + 0.62 + (P.cone > 0 ? 0.3 : 0), 1.25);

  const RrootT = tr3(Rroot), RfT = tr3(Rf), RrT = tr3(Rr);
  const RhTot = mul3(tr3(Rh), RfT);
  const restOf = (wx, wy, wz, part, out) => {
    ap3(RrootT, wx - P.pos[0], wy - P.pos[1], wz - P.pos[2], out);
    const x = out[0], y = out[1], z = out[2];
    const front = part === 1 || part === 2 || part === 3 || part === 7 || part === 8 || part === 9 || ((part === 0 || part === 10) && x > -0.06);
    if (front) { ap3(RfT, x - Cc[0], y - Cc[1], z - Cc[2], out); out[0] += Cc[0]; out[1] += Cc[1]; out[2] += Cc[2]; }
    else { ap3(RrT, x - RX - Pc[0], y - Pc[1], z - Pc[2], out); out[0] += Pc[0]; out[1] += Pc[1]; out[2] += Pc[2]; }
    return out;
  };
  const q = [0, 0, 0], hq = [0, 0, 0];
  const material = (h) => {
    const part = h.part;
    let r = coat.base[0], g = coat.base[1], b = coat.base[2];
    h.spec = 0; h.rim = 1.15; h.wrap = 0.14;
    if (part === 11) { h.r = 0.9; h.g = 0.95; h.b = 1.0; h.spec = 0.7; h.shin = 30; h.rim = 1.4; h.wrap = 0.4; return; }
    if (part === 10) { h.r = P.castColor[0]; h.g = P.castColor[1]; h.b = P.castColor[2]; h.spec = 0.25; h.wrap = 0.3; const n = noise3(h.x * 60, h.y * 60, h.z * 60, 3); if (n > 0.7) { h.r *= 1.08; h.g *= 1.08; h.b *= 1.08; } return; }
    if (part === 8) { h.r = 1; h.g = 0.98; h.b = 0.95; h.rim = 0.3; h.outlineMul = 0; return; }
    restOf(h.x, h.y, h.z, part, q);
    const lx = q[0], ly = q[1], lz = q[2];
    if (part === 1 || part === 7) {
      ap3(RrootT, h.x - headW[0], h.y - headW[1], h.z - headW[2], hq);
      ap3(RhTot, hq[0], hq[1], hq[2], hq);
      const hx = hq[0], hy = hq[1], hz = hq[2];
      h.r = r; h.g = g; h.b = b;
      // stripes over the crown and down the back of the head
      if (hx < 0.1 && hy > 0.0) {
        const s = sin(hz * 30 + hy * 6);
        if (coat.crownSoft) {
          // opt-in: soft-edged stripes that fade in from the brow and toward the sides (no hard flat slabs in a close-up)
          const k = smoothstep(0.3, 0.85, s) * smoothstep(0.22, 0.12, abs(hz)) * smoothstep(0.0, 0.1, hy) * 0.8;
          if (k > 0) { h.r = mix(h.r, coat.stripe[0], k); h.g = mix(h.g, coat.stripe[1], k); h.b = mix(h.b, coat.stripe[2], k); }
        } else if (s > 0.55 && abs(hz) < 0.22) { h.r = coat.stripe[0]; h.g = coat.stripe[1]; h.b = coat.stripe[2]; }
      }
      if (hx > 0.06) catFace(h, -hz / HR, hy / HR, face);
      // coat.markings "tiger": white brow spots, white cheeks with dark bars, dark forehead stripes (on bare coat only)
      if (coat.markings === "tiger" && ((h.r === coat.base[0] && h.g === coat.base[1]) || (h.r === coat.stripe[0] && h.g === coat.stripe[1]))) {
        let c = coat.base;
        const az = abs(hz);
        if (hy > 0.1 && hx > -0.06 && az < 0.15 && sin(hz * 48) > 0.45) c = coat.stripe;
        if (hx > 0.08 && abs(hy - 0.1) < 0.035 && abs(az - 0.085) < 0.04) c = coat.cream;
        if (hy < -0.01 && hx > -0.02) c = az > 0.11 && sin(hy * 46 - az * 12) > 0.55 ? coat.stripe : coat.cream;
        else if (hy < 0.06 && az > 0.17 && hx > -0.08 && sin(hy * 40 + az * 20) > 0.6) c = coat.stripe;
        h.r = c[0]; h.g = c[1]; h.b = c[2];
      }
      if (part === 7 && !(h.r < 0.4)) { /* muzzle keeps what the face drew */ }
      const fn = noise3(h.x * 80, h.y * 80, h.z * 80, 5);
      if (fn > 0.8) { h.r *= 1.06; h.g *= 1.05; h.b *= 1.04; } else if (fn < 0.18) { h.r *= 0.94; h.g *= 0.92; h.b *= 0.92; }
      return;
    }
    if (part === 2) {
      // ears: pink inside (facing forward), a dark rim at the tip and the back of the ear in coat colour
      ap3(RrootT, h.nx, h.ny, h.nz, hq);
      ap3(RfT, hq[0], hq[1], hq[2], q);
      ap3(tr3(Rh), q[0], q[1], q[2], hq);
      ap3(RrootT, h.x - headW[0], h.y - headW[1], h.z - headW[2], q);
      ap3(RhTot, q[0], q[1], q[2], q);
      const tipness = smoothstep(0.34, 0.46, q[1]);
      if (hq[0] > 0.25 && coat.markings === "tiger") {
        // a tiger's ear from the front: white fur inside, orange round the edge
        const inner = abs(abs(q[2]) - 0.17 * (ears.wide ?? 1)) < 0.05;
        const c = inner ? coat.cream : coat.base; r = c[0]; g = c[1]; b = c[2];
      } else if (hq[0] > 0.25) {
        const inner = abs(abs(q[2]) - 0.17) < 0.06 + 0.1 * (0.42 - q[1]);
        if (inner && q[1] < 0.4) { r = coat.ear[0]; g = coat.ear[1]; b = coat.ear[2]; }
        else { r = coat.cream[0]; g = coat.cream[1]; b = coat.cream[2]; }
      } else if (coat.markings === "tiger") {
        // a tiger's ear: black on the back with a white spot in the middle
        const spot = abs(abs(q[2]) - 0.15 * (ears.wide ?? 1)) < 0.035 && abs(q[1] - 0.2) < 0.04;
        const c = spot ? coat.cream : coat.stripe; r = c[0]; g = c[1]; b = c[2];
      } else if (hq[0] > -0.1) { r = coat.stripe[0]; g = coat.stripe[1]; b = coat.stripe[2]; }
      r = mix(r, 0.35, tipness); g = mix(g, 0.14, tipness); b = mix(b, 0.08, tipness);
      h.r = r; h.g = g; h.b = b; h.wrap = 0.35;
      return;
    }
    // body, legs, tail: tabby stripes, cream chest, belly and socks
    const warp = noise3(lx * 6, ly * 6, lz * 6, 2) * 1.8;
    let stripes = 0;
    if (part === 0) {
      const dorsal = smoothstep(-0.08, 0.1, ly);
      const s = sin(lx * 16 + warp);
      stripes = (s > 0.42 ? 1 : 0) * dorsal * (abs(lx) < 0.72 ? 1 : 0);
      if (ly > 0.17 && abs(lz) < 0.05 && lx < 0.3 && lx > -0.6) stripes = 1;   // the dark line down the spine
      if (ly < -0.09 || (lx > 0.2 && ly < 0.03 && abs(lz) < 0.19)) stripes = -1;
    } else if (part === 9) stripes = -1;
    else if (part === 3 || part === 4) {
      const s = sin(ly * 22 + warp * 0.6);
      stripes = s > 0.55 && ly > -0.36 ? 1 : 0;
      if (ly < -0.36) stripes = -1;
    } else if (part === 5) {
      stripes = sin(lx * 28) > 0 ? 1 : 0;
      if (lx < -1.05) stripes = 1;
    } else if (part === 6) stripes = -1;
    if (stripes > 0) { r = coat.stripe[0]; g = coat.stripe[1]; b = coat.stripe[2]; }
    else if (stripes < 0) { r = coat.cream[0]; g = coat.cream[1]; b = coat.cream[2]; }
    const fn = noise3(h.x * 70, h.y * 70, h.z * 70, 5);
    const fade = lodFade(1 / 70, h.px);
    if (fn > 0.78) { r = mix(r, r * 1.1, fade); g = mix(g, g * 1.07, fade); b = mix(b, b * 1.05, fade); }
    else if (fn < 0.2) { r = mix(r, r * 0.9, fade); g = mix(g, g * 0.87, fade); b = mix(b, b * 0.87, fade); }
    h.r = r; h.g = g; h.b = b; h.wrap = 0.12;
  };
  return sdfObject({ map, bound: [bc[0], bc[1], bc[2], bR], material, id: "tabby" });
}

const demoScene = (obj, cam) => ({ camera: cam, light: { dir: [0.5, 0.8, 0.5] }, sky: () => [0.55, 0.78, 0.98], objects: [obj] });
export const meta = [
  {
    name: "sdfCat.tabby", tags: ["3d", "sdf", "animal", "rig", "character", "face"],
    params: { rf: "front roll", rr: "rear roll", fp: "front pitch (bend)", ears: "{perk,flat}", face: "{mood,blink,mouth,look,pupil}", cone: "0-1", cast: "leg key" },
    demo: { w: 90, h: 120, draw: (g, t) => { render3d(g.fb, demoScene(tabby({ pos: [0, 0.6, 0], face: { mood: "smug" }, tail: { phase: t * 6, swing: 0.6 } }), { pos: [3.0, 1.2, 1.6], target: [0.3, 0.6, 0], fov: 34 })); } },
  },
];
