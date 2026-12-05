// A pygmy chameleon for the SDF renderer (kit/sdf.js), 2026-11-13 (Why Arcade "chameleon-tongue"): a leaf-shaped Rhampholeon-style
// pygmy chameleon perched on a twig: a tall flat body with a crest of dorsal spines, a pointed snout, two independent turreted eyes
// (each aims its own way: the lids are a ring of scales with a small aperture, an amber iris and a pupil), clamping feet, a curled
// tail, a lower jaw that opens, and a tongue that leaves the mouth along any direction (shaft plus a club-shaped sticky tip).
// A CUTAWAY mode (pose.cut) slices the animal down its midline and carves out the head's insides: the hyoid bone (paper white), the
// tongue lying on it, an orange band of springy tissue from the jaw to the tongue's base and a red muscle from the base to the
// throat, so a film can show a spring being loaded (pose.load 1: muscle fat and contracted, band thin and glowing) and let go (0).
// The anatomy in cutaway is schematic.
//
// Chameleon space: +x forward, +y up, +z the animal's left; 1 unit = 1 cm, snout-vent length about 4.7 (a 47 mm Rhampholeon spinosus),
// the twig's axis is the x axis with its top at y = 0.4 (twig radius 0.4, centre y = 0), the body's belly at y about 0.8.
// pose = { pos, yaw, scale, mouth 0-1, tongue { ext (cm out of the mouth), dir [x,y,z] }, eyeL / eyeR { look [yaw, pitch] (yaw 0 = forward,
//   + toward the animal's left), open 0-1 }, head { pitch, yaw }, lean (rad, body tips forward for the strike), breath 0-1, tail 0-1 (curl),
//   cut 0/1, load 0-1 (cutaway spring), base (tongue base along the bone in the cutaway, overrides load), coat {...} }
// Exports chameleon(pose) -> sdfObject; chameleonPoint(pose, name) -> world point ("mouth", "eyeL", "eyeR", "tongueTip", "head", "bone").
import { sdfObject, sdEllipsoid, sdCapsule, sdRoundCone, sdSphere, smin, setPart, clamp01, noise3, smoothstep } from "./sdf.js";
import { rotY, tr3, ap3 } from "./sdf-assets.js";

const { sqrt, abs, min, max, sin, cos, PI } = Math;
export const CHAMELEON_COAT = {
  skin: [0.4, 0.58, 0.2], skinDark: [0.14, 0.26, 0.07], skinLight: [0.74, 0.86, 0.4], belly: [0.9, 0.9, 0.62], crest: [0.95, 0.78, 0.3],
  lid: [0.34, 0.5, 0.15], iris: [0.95, 0.62, 0.12], pupil: [0.03, 0.02, 0.02], mouth: [0.72, 0.16, 0.2], tongue: [0.92, 0.3, 0.38], club: [1.0, 0.55, 0.6],
  bone: [0.96, 0.93, 0.84], band: [1.0, 0.5, 0.1], muscle: [0.78, 0.12, 0.14], flesh: [0.72, 0.5, 0.38],
};
// lateral: false = no pale flank stripe (a pygmy chameleon has none; it read as a plank through the body)
export const PYGMY_COAT = { lateral: false, skin: [0.5, 0.5, 0.26], skinDark: [0.22, 0.2, 0.09], skinLight: [0.78, 0.76, 0.46], belly: [0.82, 0.78, 0.55], crest: [0.78, 0.6, 0.24], lid: [0.4, 0.42, 0.2], patch: [0.78, 0.42, 0.16] };
const NECK = [1.8, 2.1, 0];
const MOUTH = [3.8, 1.98, 0];       // where the tongue leaves the head
const BONE_Y = 2.02;                 // the hyoid's height in the cutaway
const F_ANCHOR = [3.25, 2.45, 0];    // the band's front anchor (the jaw)
const R_ANCHOR = [0.45, 2.0, 0];     // the muscle's rear anchor (the throat)
const mixc = (a, b, u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];
const EYE_C = [2.5, 2.58, 0.55];    // eye turret centre for the left eye (z mirrored for the right), in head space
const EYE_R = 0.6;

function frame(pose = {}) {
  const P = { species: "classic", pos: [0, 0, 0], yaw: 0, scale: 1, mouth: 0, lean: 0, breath: 0, tail: 0.6, cut: 0, load: 0, ...pose };
  P.tongue = { ext: 0, dir: [1, 0.02, 0], ...(pose.tongue || {}) };
  P.eyeL = { look: [0.1, 0.05], open: 1, ...(pose.eyeL || {}) };
  P.eyeR = { look: [-0.1, 0.05], open: 1, ...(pose.eyeR || {}) };
  P.head = { pitch: 0, yaw: 0, ...(pose.head || {}) };
  P.coat = { ...CHAMELEON_COAT, ...(P.species === "pygmy" ? PYGMY_COAT : {}), ...(pose.coat || {}) };
  P.xb = P.base != null ? P.base : 2.9 - 1.6 * clamp01(P.load);    // the tongue base along the bone
  const R = rotY(P.yaw);
  return { P, R, RT: tr3(R) };
}
const tdirN = (P) => { const d = P.tongue.dir, l = sqrt(d[0] ** 2 + d[1] ** 2 + d[2] ** 2) || 1; return [d[0] / l, d[1] / l, d[2] / l]; };

/** World point of a named feature. */
export function chameleonPoint(pose, name) {
  const { P, R } = frame(pose);
  const c = cos(P.head.pitch), s = sin(P.head.pitch);
  const hd = (v) => { const x = v[0] - NECK[0], y = v[1] - NECK[1]; return [NECK[0] + x * c - y * s, NECK[1] + x * s + y * c, v[2]]; };
  const d = tdirN(P);
  const m = hd(MOUTH);
  const pts = { mouth: m, eyeL: hd(EYE_C), eyeR: hd([EYE_C[0], EYE_C[1], -EYE_C[2]]), head: hd([2.5, 2.3, 0]), bone: [1.9, BONE_Y, 0], body: [-0.2, 1.85, 0],
    tongueTip: [m[0] + d[0] * P.tongue.ext, m[1] + d[1] * P.tongue.ext, m[2] + d[2] * P.tongue.ext] };
  const v = pts[name] || [0, 0, 0];
  const t = [0, 0, 0];
  ap3(R, v[0], v[1], v[2], t);
  return [P.pos[0] + t[0] * P.scale, P.pos[1] + t[1] * P.scale, P.pos[2] + t[2] * P.scale];
}

export function chameleon(pose = {}) {
  const { P, RT } = frame(pose);
  const C = P.coat;
  const tmp = [0, 0, 0];
  const hc = cos(P.head.pitch), hs = sin(P.head.pitch), yc = cos(P.head.yaw), ys = sin(P.head.yaw);
  const lc = cos(P.lean), ls = sin(P.lean);
  const breath = 1 + 0.03 * P.breath;
  const jaw = 0.08 + 0.55 * P.mouth;                  // jaw angle (rad)
  const jc = cos(jaw), js = sin(jaw);
  const td = tdirN(P);
  const cut = P.cut > 0.5;
  const ext = P.tongue.ext;
  const xb = P.xb;
  const pyg = P.species === "pygmy";
  // tail. Classic: it runs back and down off the rump, lands on the twig and coils round it like a corkscrew (prehensile).
  // Pygmy (Rhampholeon): a tapering tail about as long as the body, trailing back and curling gently down beside the twig.
  const tailPts = [], tailR = [];
  if (pyg) {
    let ang = Math.PI + 0.08, px = -2.4, py = 1.65, pz = 0, len = 0.62;
    tailPts.push([px, py, pz]);
    for (let i = 0; i < 9; i++) { px += cos(ang) * len; py += sin(ang) * len; pz = min(0.75, pz + 0.09); tailPts.push([px, max(py, 0.9), pz]); ang += 0.1 + 0.1 * P.tail; len *= 0.97; tailR.push(0.5 * (1 - i / 10.5) + 0.05); }
    tailR.push(0.05);
  } else {
    const R = 0.62;
    tailPts.push([-2.5, 1.9, 0], [-3.05, 1.35, 0.05], [-3.4, 0.85, 0.12]);
    for (let k = 0; k < 10; k++) { const ph = 0.2 + k * (1.0 + 0.3 * P.tail); tailPts.push([-3.55 - 0.3 * k, R * cos(ph), R * sin(ph)]); }
    for (let i = 0; i < tailPts.length - 1; i++) tailR.push(0.38 * (1 - i / (tailPts.length + 2)) + 0.07);
    tailR.push(0.07);
  }
  const NT = tailPts.length - 1;
  // legs: shoulder, elbow (bowed out), hand on the twig top; the foot is a pair of tongs: two toe bundles wrapping the twig from its near
  // and its far side (centre y = 0, radius 0.4), a palm on top (outer bundle: three toes, inner: two)
  const legs = [];
  for (const fx of pyg ? [0.9, -1.5] : [1.0, -1.35]) for (const s of [-1, 1]) legs.push({ fx, s });
  const fA = (e) => { const lp = e.look[1] + P.head.pitch, ly = e.look[0]; return [cos(lp) * cos(ly), sin(lp), cos(lp) * sin(ly)]; };
  const FL = fA(P.eyeL), FR = fA(P.eyeR);
  const map = (px, py, pz) => {
    ap3(RT, px, py, pz, tmp);
    let x = tmp[0], y = tmp[1], z = tmp[2];
    const ux = x, uy = y, uz = z;                    // before the lean: the tongue and the insides do not lean
    // the body leans forward about the feet (x = 0.3, y = 0.5)
    if (P.lean) { const a = x - 0.3, b = y - 0.5; x = 0.3 + a * lc + b * ls; y = 0.5 - a * ls + b * lc; }
    let best = 1e9, pid = 1;
    let d;
    if (pyg) {
      // a long, low, smooth arc of a body (a leaf-litter pygmy), laterally flattened
      d = smin(sdEllipsoid(x + 0.1, y - 1.85, z, 2.4 * breath, 1.3 * breath, 0.7 * breath), sdEllipsoid(x - 1.2, y - 1.7, z, 1.2 * breath, 0.95 * breath, 0.6 * breath), 0.4);
      d = smin(d, sdRoundCone(x, y, z, 1.3, 1.75, 0, 2.0, 2.0, 0, 0.55, 0.45), 0.3);
    } else {
      // a high arched back (rear hump, shoulders), flattened side to side, the belly drawn up between the legs
      d = smin(sdEllipsoid(x + 1.0, y - 2.3, z, 1.85 * breath, 1.8 * breath, 0.66 * breath), sdEllipsoid(x - 0.6, y - 1.75, z, 1.7 * breath, 1.2 * breath, 0.6 * breath), 0.5);
      d = smin(d, sdRoundCone(x, y, z, 1.2, 1.9, 0, 2.0, 2.1, 0, 0.7, 0.6), 0.3);
    }
    best = d;
    // spine ridge (pygmy: small spines, classic: a row of spikes), throat crest under the chin
    let dsp = 1e9;
    if (y > 2.0 && abs(z) < 0.5) {
      for (let i = 0; i < 12; i++) {
        const fxp = -2.4 + i * 0.36;
        let top;
        if (pyg) top = 1.85 + 1.3 * sqrt(max(0, 1 - ((fxp + 0.1) / 2.4) ** 2)) - 0.05;
        else top = max(2.3 + 1.8 * sqrt(max(0, 1 - ((fxp + 1.0) / 1.85) ** 2)), 1.75 + 1.2 * sqrt(max(0, 1 - ((fxp - 0.6) / 1.7) ** 2))) - 0.06;
        const hh = pyg ? 0.16 : 0.2;
        dsp = min(dsp, sdRoundCone(x, y, z, fxp, top - 0.15, 0, fxp - 0.06, top + hh, 0, pyg ? 0.07 : 0.12, 0.02));
      }
    }
    if (y < 1.9 && x > 1.6 && abs(z) < 0.4) for (let i = 0; i < 5; i++) { const fxp = 3.0 - i * 0.28; dsp = min(dsp, sdRoundCone(x, y, z, fxp, 1.55 - 0.05 * i, 0, fxp - 0.04, 1.28 - 0.05 * i, 0, 0.07, 0.015)); }
    if (dsp < best) { best = dsp; pid = 9; }
    d = smin(d, dsp, 0.06);
    // legs and tong feet
    for (const f of legs) {
      const s = f.s, fx = f.fx;
      const front = fx > 0;
      const rA = pyg ? 0.26 : 0.34, rB = pyg ? 0.19 : 0.26, rC = pyg ? 0.15 : 0.2;
      const S = [fx + 0.2, pyg ? 1.45 : 1.65, s * 0.55], E = [fx - 0.3 + (front ? 0.0 : -0.2), pyg ? 0.95 : 1.0, s * (pyg ? 0.95 : 1.12)], Wr = [fx + 0.15, 0.62, s * 0.3];
      const up = sdRoundCone(x, y, z, S[0], S[1], S[2], E[0], E[1], E[2], rA, rB);
      const fo = sdRoundCone(x, y, z, E[0], E[1], E[2], Wr[0], Wr[1], Wr[2], rB, rC);
      const palm = sdEllipsoid(x - (Wr[0] + 0.06), y - 0.52, z - s * 0.2, 0.36, 0.15, 0.26);
      let toes = 1e9;
      if (y < 1.5) {
        // near side bundle (3 toes) and far side bundle (2 toes) wrap the twig in opposite directions: top -> side -> underneath
        const tr = pyg ? 0.1 : 0.13;
        for (let k = 0; k < 3; k++) {
          const X = Wr[0] - 0.12 + k * 0.17;
          toes = min(toes, sdCapsule(x, y, z, X, 0.54, s * 0.12, X, 0.38, s * 0.42, tr), sdCapsule(x, y, z, X, 0.38, s * 0.42, X, 0.0, s * 0.55, tr), sdCapsule(x, y, z, X, 0.0, s * 0.55, X, -0.32, s * 0.38, tr * 0.9));
        }
        for (let k = 0; k < 2; k++) {
          const X = Wr[0] - 0.03 + k * 0.17;
          toes = min(toes, sdCapsule(x, y, z, X, 0.54, -s * 0.05, X, 0.38, -s * 0.38, tr), sdCapsule(x, y, z, X, 0.38, -s * 0.38, X, 0.0, -s * 0.52, tr), sdCapsule(x, y, z, X, 0.0, -s * 0.52, X, -0.32, -s * 0.34, tr * 0.9));
        }
      }
      const dl = min(up, fo, palm, toes);
      if (dl < best) { best = dl; pid = 5; }
      d = smin(d, min(up, fo, palm), 0.14);
      d = min(d, toes);
    }
    // the tail
    if (x < -1.9) for (let i = 0; i < NT; i++) {
      const a = tailPts[i], b = tailPts[i + 1];
      const dt = sdRoundCone(x, y, z, a[0], a[1], a[2], b[0], b[1], b[2], tailR[i], tailR[i + 1]);
      if (dt < best) { best = dt; pid = 1; }
      d = smin(d, dt, 0.1);
    }
    // the head in its own frame about the neck
    let dhead = 1e9, hpid = 2;
    let qx, qy, qz;
    {
      const nx = x - NECK[0], ny = y - NECK[1], nz = z;
      const ax = nx * yc + nz * ys, az = -nx * ys + nz * yc;
      qx = ax * hc + ny * hs + NECK[0]; qy = -ax * hs + ny * hc + NECK[1]; qz = az;
      // a long wedge of a head: skull, a tapering pointed snout, canthal ridges over the eyes, a casque rising at the back of the skull
      let dh = sdEllipsoid(qx - 2.35, qy - 2.18, qz, 0.95, 0.66, 0.5);
      dh = smin(dh, sdRoundCone(qx, qy, qz, 2.6, 2.12, 0, 3.95, 1.98, 0, 0.46, 0.1), 0.25);
      for (const s of [-1, 1]) {
        dh = smin(dh, sdCapsule(qx, qy, qz, 3.7, 2.12, s * 0.14, 2.5, 2.6, s * 0.42, 0.11), 0.1);
        dh = smin(dh, sdCapsule(qx, qy, qz, 2.5, 2.6, s * 0.42, 1.9, 2.8, s * 0.34, 0.12), 0.1);
      }
      if (pyg) {
        // a small soft crest, and the rosette nose: a knobbly pad on the snout tip
        dh = smin(dh, sdRoundCone(qx, qy, qz * 2.0, 2.2, 2.7, 0, 1.55, 3.05, 0, 0.3, 0.1), 0.15);
        const nose = sdEllipsoid(qx - 4.1, qy - 2.05, qz, 0.42, 0.3, 0.32);
        const knobs = nose + 0.07 * sin(qx * 28) * sin(qy * 28) * sin(qz * 28);
        dh = smin(dh, knobs, 0.06);
      } else {
        dh = smin(dh, sdRoundCone(qx, qy, qz * 1.5, 2.3, 2.65, 0, 1.15, 3.45, 0, 0.42, 0.16), 0.18);          // a tall casque
        dh = smin(dh, sdRoundCone(qx, qy, qz, 3.75, 2.05, 0, 4.15, 2.2, 0, 0.14, 0.05), 0.08);            // the nose bump
      }
      dhead = dh;
      // lower jaw, hinged at (1.95, 2.0)
      const jx = qx - 1.95, jy = qy - 2.0;
      const kx = jx * jc + jy * js, ky = -jx * js + jy * jc;
      const dj = smin(sdEllipsoid(kx - 1.0, ky + 0.02, qz, 1.15, 0.25, 0.4), sdRoundCone(kx, ky, qz, 1.4, -0.02, 0, 1.9, -0.03, 0, 0.2, 0.07), 0.12);
      const dcav = sdEllipsoid(qx - 2.8, qy - 2.02, qz, 1.05, 0.04 + 0.4 * P.mouth, 0.38 * (0.5 + 0.5 * P.mouth));
      if (dj < dhead) { dhead = dj; hpid = 2; }
      if (P.mouth > 0.04 && dcav < dhead + 0.05 && qx > 1.7) {
        dhead = max(dhead, -dcav + 0.02);
        const dcv = dcav;
        if (dcv < dhead) { dhead = dcv; hpid = 7; }
      }
      // eyes: a scaly cone grown out of the side of the skull, pointing where the eye looks; the pupil is the cone's tip
      for (const s of [-1, 1]) {
        const ec = [EYE_C[0], EYE_C[1], s * EYE_C[2]], f = s > 0 ? FL : FR;
        const rb = pyg ? 0.5 : 0.58;
        const cone = sdRoundCone(qx, qy, qz, ec[0] - 0.1, ec[1] - 0.12, s * 0.3, ec[0] + f[0] * 0.72, ec[1] + f[1] * 0.72, ec[2] + f[2] * 0.72, rb, 0.22);
        const ball = sdSphere(qx - ec[0], qy - ec[1], qz - ec[2], rb * 0.9);
        dh = smin(cone, ball, 0.2);
        dhead = smin(dhead, dh, 0.12);
        if (dh < dhead + 0.01) { hpid = s > 0 ? 3 : 4; }
      }
    }
    if (dhead < best) { best = dhead; pid = hpid; }
    d = smin(d, dhead, 0.1);
    let outD = best < d ? best : d;
    outD = min(best, d);
    let skinD = outD;
    // the cutaway: slice at the midline and carve cavities for the insides
    if (cut) {
      const half = uz - 0.0;                          // keep z < 0
      const cav = min(
        sdCapsule(ux, uy, uz, 0.3, BONE_Y, 0, 3.7, BONE_Y, 0, 0.2),
        sdCapsule(ux, uy, uz, R_ANCHOR[0], 2.0, 0, 3.0, 2.0, 0, 0.5),
        sdCapsule(ux, uy, uz, F_ANCHOR[0] - 0.1, F_ANCHOR[1], 0, 3.6, 2.05, 0, 0.55),
        sdEllipsoid(ux - 3.1, uy - 2.03, uz, 1.0, 0.5, 0.5));
      skinD = max(max(outD, half), -cav);
      pid = skinD >= outD - 1e-6 && half > outD ? 13 : pid;
      best = skinD;
      if (abs(skinD - half) < 0.005) pid = 13;
      // the insides, each a capsule slightly smaller than its cavity so a thin dark seam stays around it
      const bone = min(sdCapsule(ux, uy, uz, 0.4, BONE_Y, 0, 3.6, BONE_Y, 0, 0.17), sdSphere(ux - 3.65, uy - BONE_Y, uz, 0.17), sdEllipsoid(ux - 0.45, uy - BONE_Y + 0.12, uz, 0.3, 0.5, 0.13));
      if (bone < best) { best = bone; pid = 10; }
      // the muscle: from the rear anchor to the tongue base, fat when short (loaded)
      const mlen = max(0.2, xb - R_ANCHOR[0]);
      const mr = 0.18 + 0.32 * clamp01(1.9 / (mlen + 0.2) - 0.55);
      const mus = sdCapsule(ux, uy, uz, R_ANCHOR[0], 1.98, 0, xb, 1.98, 0, min(0.26, mr));
      if (mus < best) { best = mus; pid = 12; }
      // the springy band: from the jaw anchor back to the tongue base; thin when long (stretched), fat when short
      const blen = max(0.2, F_ANCHOR[0] - xb);
      const br = 0.1 + 0.28 * clamp01(1.9 / (blen + 0.2) - 0.55) * 0.0 + 0.3 * clamp01(1.0 - (blen - 0.4) / 1.8);
      const bnd = sdCapsule(ux, uy, uz, xb, 2.1, 0, F_ANCHOR[0], F_ANCHOR[1] - 0.05, 0, 0.3 - 0.17 * clamp01((blen - 0.4) / 1.6));
      void br;
      if (bnd < best) { best = bnd; pid = 11; }
    }
    // the tongue: a shaft and a club tip
    const tipX = ext > 0.05 ? MOUTH[0] + td[0] * ext : xb + 1.35;
    const tipY = ext > 0.05 ? MOUTH[1] + td[1] * ext : 2.02;
    const tipZ = ext > 0.05 ? MOUTH[2] + td[2] * ext : 0;
    if (ext > 0.05 || cut || P.mouth > 0.3) {
      const bx = ext > 0.05 ? MOUTH[0] - 0.9 : xb, by = 2.02, bz = 0;
      const dt = sdCapsule(ux, uy, uz, bx, by, bz, tipX, tipY, tipZ, ext > 0.05 ? 0.12 : 0.3);
      const dcl = sdEllipsoid(ux - tipX, uy - tipY, uz - tipZ, 0.32, 0.3, 0.3);
      if (dt < best && (cut ? uz < 0.02 : true)) { best = dt; pid = 6; }
      if (dcl < best && (cut ? uz < 0.02 : true)) { best = dcl; pid = 8; }
    }
    setPart(pid);
    return cut ? min(best, skinD) : best;
  };

  const material = (h) => {
    const part = h.part;
    ap3(RT, h.lx, h.ly, h.lz, tmp);
    let x = tmp[0], y = tmp[1], z = tmp[2];
    if (P.lean) { const a = x - 0.3, b = y - 0.5; x = 0.3 + a * lc + b * ls; y = 0.5 - a * ls + b * lc; }
    const nl = [0, 0, 0];
    ap3(RT, h.nx, h.ny, h.nz, nl);
    h.spec = 0.2; h.rim = 1.1; h.wrap = 0.3; h.shin = 24;
    let c;
    const w1 = noise3(x * 5, y * 5, z * 5, 21), w2 = noise3(x * 14, y * 14, z * 14, 23);
    // scale pattern: small bumps give tiny highlights
    if (part === 3 || part === 4) {
      const side = part === 3 ? 1 : -1;
      const E = side > 0 ? P.eyeL : P.eyeR;
      const hp = P.head.pitch;
      const ly = E.look[0], lp = E.look[1] + hp;
      const f = [cos(lp) * cos(ly), sin(lp), cos(lp) * sin(ly)];
      const dotf = nl[0] * f[0] + nl[1] * f[1] + nl[2] * f[2];
      c = mixc(C.lid, C.skinLight, 0.2 + 0.3 * w2);
      const ang = Math.acos(Math.max(-1, Math.min(1, dotf)));
      const rr = ang / 0.9;
      // scaly lid: small plates (dark seams between them), the whole ball covered but for a pinhole pupil at the cone's tip
      const sc = noise3(x * 26, y * 26, z * 26, 61);
      c = mixc(c, C.skinDark, 0.35 * smoothstep(0.55, 0.8, sc));
      h.spec = 0.12;
      if (rr < 0.26 && E.open > 0.1) {
        c = rr < 0.11 ? C.pupil : mixc(C.skinDark, C.iris, 0.7 * smoothstep(0.26, 0.13, rr));
        h.spec = 0.6; h.shin = 50; h.rim = 0.4; h.wrap = 0;
      } else if (rr < 0.36) c = mixc(C.skinDark, C.lid, 0.5);
      if (E.open < 0.1 && rr < 0.6) c = mixc(C.lid, C.skinDark, 0.3);
      // a catchlight toward the key
      const cl = [nl[0] - 0.4, nl[1] - 0.78, nl[2] - 0.4 * side];
      if (E.open > 0.1 && rr < 0.5 && cl[0] * cl[0] + cl[1] * cl[1] + cl[2] * cl[2] < 0.1) { c = [1, 0.97, 0.88]; h.er = h.eg = h.eb = 0.45; }
    } else if (part === 7) { c = mixc(C.mouth, [0.3, 0.05, 0.08], 0.35); h.spec = 0.35; h.wrap = 0.5; }
    else if (part === 6) { c = cut ? [0.98, 0.62, 0.7] : C.tongue; h.spec = 0.8; h.shin = 40; h.wrap = 0.5; }
    else if (part === 8) { c = mixc(C.club, [1, 0.8, 0.82], 0.3); h.spec = 1; h.shin = 55; h.wrap = 0.5; h.er = 0.1; h.eg = 0.03; h.eb = 0.04; }
    else if (part === 10) { c = C.bone; h.spec = 0.6; h.shin = 40; h.wrap = 0.35; h.er = 0.18; h.eg = 0.17; h.eb = 0.14; }
    else if (part === 11) {
      const k = clamp01(P.load);
      c = mixc(C.band, [1, 0.92, 0.5], k * 0.8); h.spec = 0.7; h.shin = 36; h.wrap = 0.4;
      h.er = 0.35 + 0.6 * k; h.eg = 0.14 + 0.45 * k; h.eb = 0.02 + 0.2 * k;
    } else if (part === 12) { c = mixc(C.muscle, [0.95, 0.35, 0.3], 0.25 * (noise3(x * 16, y * 6, z * 16, 31))); h.spec = 0.4; h.wrap = 0.5; h.er = 0.06; }
    else if (part === 13) { c = mixc(C.flesh, [0.9, 0.62, 0.5], 0.35 * w1); h.spec = 0.05; h.wrap = 0.4; }
    else if (part === 9) { c = mixc(C.skin, C.skinLight, 0.55); h.spec = 0.3; }
    else if (part === 5) { c = mixc(C.skin, C.skinDark, 0.3 + 0.4 * w1); }
    else {
      // green skin: dark diagonal bands across the flank, a pale stripe, a pale belly, granular scale speckle; orange-red patches on the head
      c = mixc(C.skin, C.skinDark, smoothstep(0.55, 0.75, w1) * 0.3);
      const bandPh = sin((x * 1.5 + y * 1.1) * 2.1);
      if (x < 1.5 && bandPh > 0.4) c = mixc(c, C.skinDark, 0.7 * smoothstep(0.55, 0.9, bandPh));
      const gran = noise3(x * 30, y * 30, z * 30, 41);
      c = mixc(c, C.skinLight, 0.14 * smoothstep(0.62, 0.9, gran));
      if (w2 > 0.72) c = mixc(c, C.skinLight, 0.35);
      const belly = smoothstep(1.35, 0.9, y) * (nl[1] < 0.2 && x > -2.4 ? 1 : 0);
      c = mixc(c, C.belly, clamp01(belly));
      const vein = C.lateral !== false && abs(y - (2.0 - 0.1 * x)) < 0.07 && x > -1.9 && x < 1.3 && abs(nl[2]) > 0.5;
      if (vein) c = mixc(c, [0.92, 0.94, 0.7], 0.7);
      if (x > 1.8) { const patch = smoothstep(0.64, 0.8, noise3(x * 6, y * 6, z * 6, 51)); c = mixc(c, (C.patch || [0.9, 0.38, 0.12]), 0.8 * patch); }
      // the mouth line: a cream lip stripe above a dark seam, running from the snout up under the eye
      if (part === 2 && x > 1.9) {
        const lipY = 1.99 + 0.22 * smoothstep(3.0, 1.8, x);
        if (P.mouth < 0.06 && abs(y - lipY) < 0.035) c = mixc(c, C.skinDark, 0.9);
        else if (y < lipY && y > lipY - 0.14) c = mixc(c, [0.95, 0.92, 0.72], 0.85);
      }
      h.spec = 0.25;
    }
    h.r = c[0]; h.g = c[1]; h.b = c[2];
  };

  const tip = [MOUTH[0] + td[0] * ext, MOUTH[1] + td[1] * ext, MOUTH[2] + td[2] * ext];
  const bc = ext > 0.05 ? [(tip[0] - 5.0) / 2 + 0.5, 1.9 + (tip[1] - 1.9) / 2, tip[2] / 2] : [-0.4, 1.6, 0];
  const br = ext > 0.05 ? 7.2 + ext / 2 + 0.5 : 7.2;
  return sdfObject({ map, bound: [bc[0], bc[1], bc[2], br], origin: P.pos, scale: P.scale, material, castShadow: pose.castShadow !== false, id: pose.id || "chameleon" });
}

export const meta = [
  { name: "sdfChameleon.chameleon", tags: ["3d", "sdf", "animal", "reptile", "chameleon", "face", "rig", "cutaway"],
    params: { mouth: "0-1", tongue: "{ext cm, dir}", eyeL: "{look [yaw,pitch], open}", eyeR: "same", head: "{pitch,yaw}", lean: "rad", tail: "0-1 curl", cut: "0/1 midline cutaway", load: "0-1 spring loaded" },
    note: "pygmy chameleon (47 mm, units cm) on a twig: turreted eyes that aim independently, opening jaw, a tongue with a club tip leaving the mouth along any direction; cut:1 shows hyoid bone, tongue, springy band and muscle (schematic)", },
];
