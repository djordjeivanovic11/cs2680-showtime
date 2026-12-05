// Parametric 3D assets for the SDF renderer (kit/sdf.js): rigged creatures, hands, cells, crowd agents.
//
// Each asset is a function of its pose and returns an `sdfObject` (or arrays for a sphereSet) for
// render3d(). Rigs are forward kinematics in JS (joint positions computed once per frame), and the
// distance function only evaluates capsules and spheres between those joints, grouped under
// bounding spheres so a frame stays well under a second at 360x640.
//
// Pure functions of their arguments: no clocks, no randomness (integer hashes only).

import {
  render3d, sphereSet, sdfObject, sdSphere, sdRoundCone, sdCapsule, sdEllipsoid, sdDisc, smin, smax, setPart, faceLayer, dotFace,
  clamp, clamp01, mix, smoothstep, noise3, fbm3, hash3, lodFade, voronoi2, vor, weave2, weave, rotAxis, rot,
} from "./sdf.js";

const { sqrt, abs, min, max, sin, cos, atan2, PI } = Math;

// ---------- 3x3 rotation helpers (row-major arrays of 9) ----------

export const I3 = () => [1, 0, 0, 0, 1, 0, 0, 0, 1];
export const rotX = (a) => { const c = cos(a), s = sin(a); return [1, 0, 0, 0, c, -s, 0, s, c]; };
export const rotY = (a) => { const c = cos(a), s = sin(a); return [c, 0, s, 0, 1, 0, -s, 0, c]; };
export const rotZ = (a) => { const c = cos(a), s = sin(a); return [c, -s, 0, s, c, 0, 0, 0, 1]; };
export function mul3(a, b) {
  const o = new Array(9);
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) o[i * 3 + j] = a[i * 3] * b[j] + a[i * 3 + 1] * b[3 + j] + a[i * 3 + 2] * b[6 + j];
  return o;
}
export const tr3 = (a) => [a[0], a[3], a[6], a[1], a[4], a[7], a[2], a[5], a[8]];
/** Apply a 3x3 to (x, y, z), result in out [x, y, z] (written in place). */
export function ap3(m, x, y, z, out) {
  out[0] = m[0] * x + m[1] * y + m[2] * z;
  out[1] = m[3] * x + m[4] * y + m[5] * z;
  out[2] = m[6] * x + m[7] * y + m[8] * z;
  return out;
}

// ---------- the cat ----------
//
// Cat space: +x forward (head), +y up, +z the cat's left. About 1.45 long from nose to tail root,
// chibi proportions (big head, big eyes) so the face reads at 20 px.
// Pose:
//   pos [x, y, z]            world position of the cat's origin (the middle of the back)
//   yaw, pitch, roll         root rotation (radians): yaw about y, pitch about z (nose up), roll about x
//   rf, rr                   roll of the front half and the rear half about the spine (the righting reflex)
//   fp, rp                   pitch of the front half and the rear half (arch the back)
//   legs: { fl, fr, hl, hr } each { tuck, spread, reach } 0-1 (tuck folds the leg under, spread splays it
//                            sideways, reach swings it forward/back)
//   squash                   0-1 landing squash (body lowers, legs bend)
//   head: { yaw, pitch, tilt }, tail: { curl, swing, phase }
//   face: { mood, blink, mouth, look: [x, y] }   (see faceLayer)
//   coat: { base, stripe, cream, ear, nose, iris }
export function cat(pose = {}) {
  const P = {
    pos: [0, 0, 0], yaw: 0, pitch: 0, roll: 0, rf: 0, rr: 0, fp: 0, rp: 0, squash: 0,
    legs: {}, head: {}, tail: {}, face: {}, coat: {},
    ...pose,
  };
  const legs = { fl: {}, fr: {}, hl: {}, hr: {}, ...P.legs };
  const head = { yaw: 0, pitch: 0, tilt: 0, ...P.head };
  const tail = { curl: 0.4, swing: 0, phase: 0, ...P.tail };
  const face = { mood: "neutral", blink: 0, mouth: 0, look: [0, 0], ...P.face };
  const coat = {
    base: [0.97, 0.56, 0.2], stripe: [0.78, 0.31, 0.09], cream: [1.0, 0.91, 0.78], ear: [0.98, 0.55, 0.62],
    nose: [0.95, 0.45, 0.55], iris: [0.35, 0.82, 0.32], ...P.coat,
  };
  const sq = P.squash;
  const Rroot = mul3(rotY(P.yaw), mul3(rotZ(P.pitch), rotX(P.roll)));
  const Cc = [0.24, 0.03 - sq * 0.05, 0], Pc = [-0.34, 0.0 - sq * 0.04, 0];
  const Rf = mul3(rotZ(P.fp), rotX(P.rf));
  const Rr = mul3(rotZ(P.rp), rotX(P.rr));
  const tmp = [0, 0, 0];
  // group 0 = front half, 1 = rear half, 2 = root only
  const world = (q, g) => {
    let x = q[0], y = q[1], z = q[2];
    if (g === 0) { ap3(Rf, x - Cc[0], y - Cc[1], z - Cc[2], tmp); x = Cc[0] + tmp[0]; y = Cc[1] + tmp[1]; z = Cc[2] + tmp[2]; }
    else if (g === 1) { ap3(Rr, x - Pc[0], y - Pc[1], z - Pc[2], tmp); x = Pc[0] + tmp[0]; y = Pc[1] + tmp[1]; z = Pc[2] + tmp[2]; }
    ap3(Rroot, x, y, z, tmp);
    return [P.pos[0] + tmp[0], P.pos[1] + tmp[1], P.pos[2] + tmp[2]];
  };
  const lerp3 = (a, b, u) => [mix(a[0], b[0], u), mix(a[1], b[1], u), mix(a[2], b[2], u)];
  const RC = []; // round cones: ax ay az bx by bz ra rb part
  const SP = []; // spheres: x y z r part
  const groups = [];
  const addRC = (a, b, ra, rb, part) => RC.push(a[0], a[1], a[2], b[0], b[1], b[2], ra, rb, part);
  const addSP = (p, r, part) => SP.push(p[0], p[1], p[2], r, part);

  // --- head, neck, ears (front group) ---
  const headC0 = [0.7, 0.2 - sq * 0.03, 0];
  const Rh = mul3(rotY(head.yaw), mul3(rotZ(head.pitch), rotX(head.tilt)));
  const hv = (v) => { ap3(Rh, v[0], v[1], v[2], tmp); return [headC0[0] + tmp[0], headC0[1] + tmp[1], headC0[2] + tmp[2]]; };
  const HR = 0.235;
  const headW = world(headC0, 0);
  const g0 = { rc0: RC.length / 9, sp0: SP.length / 5 };
  addSP(world(headC0, 0), HR, 1);
  for (const s of [-1, 1]) {
    addSP(world(hv([0.06, -0.08, s * 0.15]), 0), 0.14, 1);                  // cheeks
    // ears: round cones from the skull to a tip
    addRC(world(hv([-0.04, 0.17, s * 0.13]), 0), world(hv([-0.1, 0.46, s * 0.2]), 0), 0.105, 0.016, 2);
    // whiskers
    for (let k = 0; k < 3; k++) {
      const yy = -0.1 + k * 0.045, sp = 0.22 + k * 0.02;
      addRC(world(hv([0.2, yy, s * 0.08]), 0), world(hv([0.2 + 0.03, yy + (k - 1) * 0.045, s * (0.1 + 0.15 + k * 0.015)]), 0), 0.0045, 0.0022, 8);
    }
  }
  addSP(world(hv([0.2, -0.07, 0]), 0), 0.1, 7); // muzzle
  const neckBase = world([0.38, 0.06, 0], 0);
  addRC(neckBase, world(headC0, 0), 0.17, 0.13, 0);
  // chest and shoulders
  const chestW = world(Cc, 0);
  addSP(chestW, 0.235, 0);
  const legPoses = {
    fl: { s: 1, tuckE: [0.4, -0.18, 0.17], tuckP: [0.55, -0.16, 0.12], extE: [0.3, -0.27, 0.12], extP: [0.35, -0.52, 0.12], sprE: [0.3, -0.16, 0.32], sprP: [0.36, -0.4, 0.46], reachP: [0.62, -0.38, 0.13] },
    fr: { s: -1, tuckE: [0.4, -0.18, -0.17], tuckP: [0.55, -0.16, -0.12], extE: [0.3, -0.27, -0.12], extP: [0.35, -0.52, -0.12], sprE: [0.3, -0.16, -0.32], sprP: [0.36, -0.4, -0.46], reachP: [0.62, -0.38, -0.13] },
  };
  const frontLeg = (key) => {
    const L = legs[key], d = legPoses[key];
    const tuck = (L.tuck || 0), spr = (L.spread || 0), reach = (L.reach || 0);
    let E = lerp3(d.extE, d.tuckE, tuck), Pw = lerp3(d.extP, d.tuckP, tuck);
    E = lerp3(E, d.sprE, spr); Pw = lerp3(Pw, d.sprP, spr);
    Pw = lerp3(Pw, d.reachP, reach);
    const sh = [0.3, -0.05, d.s * 0.14];
    const squashDrop = sq * 0.1;
    E[1] -= -squashDrop * 0.2; Pw[1] += sq * 0.1;
    addRC(world(sh, 0), world(E, 0), 0.1, 0.07, 3);
    addRC(world(E, 0), world(Pw, 0), 0.07, 0.058, 3);
    addSP(world([Pw[0] + 0.04, Pw[1] - 0.012, Pw[2]], 0), 0.075, 6); // paw
  };
  frontLeg("fl"); frontLeg("fr");
  const tailBase = world([-0.52, 0.1, 0], 1);
  const g0e = { rc1: RC.length / 9, sp1: SP.length / 5 };
  groups.push({ c: [(headW[0] + chestW[0]) / 2, (headW[1] + chestW[1]) / 2, (headW[2] + chestW[2]) / 2], R: 0.86, rc0: g0.rc0, rc1: g0e.rc1, sp0: g0.sp0, sp1: g0e.sp1, k: 0.05 });

  // --- rear half ---
  const g1 = { rc0: RC.length / 9, sp0: SP.length / 5 };
  const pelvisW = world(Pc, 1);
  addSP(pelvisW, 0.215, 0);
  const hindPoses = {
    hl: { s: 1, tuckK: [-0.18, -0.12, 0.18], tuckP: [-0.05, -0.2, 0.13], extK: [-0.26, -0.22, 0.2], extP: [-0.44, -0.5, 0.15], sprK: [-0.3, -0.12, 0.34], sprP: [-0.42, -0.4, 0.5], reachP: [-0.62, -0.42, 0.16] },
    hr: { s: -1, tuckK: [-0.18, -0.12, -0.18], tuckP: [-0.05, -0.2, -0.13], extK: [-0.26, -0.22, -0.2], extP: [-0.44, -0.5, -0.15], sprK: [-0.3, -0.12, -0.34], sprP: [-0.42, -0.4, -0.5], reachP: [-0.62, -0.42, -0.16] },
  };
  const hindLeg = (key) => {
    const L = legs[key], d = hindPoses[key];
    const tuck = L.tuck || 0, spr = L.spread || 0, reach = L.reach || 0;
    let K = lerp3(d.extK, d.tuckK, tuck), Pw = lerp3(d.extP, d.tuckP, tuck);
    K = lerp3(K, d.sprK, spr); Pw = lerp3(Pw, d.sprP, spr);
    Pw = lerp3(Pw, d.reachP, reach);
    Pw[1] += sq * 0.1;
    const hip = [-0.4, -0.02, d.s * 0.15];
    addRC(world(hip, 1), world(K, 1), 0.14, 0.075, 4);
    addRC(world(K, 1), world(Pw, 1), 0.07, 0.056, 4);
    addSP(world([Pw[0] + 0.045, Pw[1] - 0.012, Pw[2]], 1), 0.075, 6);
  };
  hindLeg("hl"); hindLeg("hr");
  // tail: a chain curling up, whipped by `swing` with a travelling lag
  const tpts = [];
  {
    let x = -0.5, y = 0.08, z = 0;
    let a = 0.1 + tail.curl * 0.4;
    tpts.push(world([x, y, z], 1));
    for (let i = 0; i < 7; i++) {
      a += tail.curl * 0.28;
      const w = tail.swing * sin(tail.phase - i * 0.75) * (0.04 + i * 0.03);
      x -= 0.095 * cos(a); y += 0.095 * sin(a); z += w;
      tpts.push(world([x, y, z], 1));
    }
  }
  for (let i = 0; i < 7; i++) addRC(tpts[i], tpts[i + 1], 0.062 - i * 0.003, 0.06 - i * 0.0035 - (i === 6 ? 0.01 : 0), 5);
  const g1e = { rc1: RC.length / 9, sp1: SP.length / 5 };
  const tipW = tpts[7];
  groups.push({ c: [(pelvisW[0] + tipW[0]) / 2, (pelvisW[1] + tipW[1]) / 2, (pelvisW[2] + tipW[2]) / 2], R: 0.7 + abs(pelvisW[0] - tipW[0]) * 0.25 + abs(pelvisW[1] - tipW[1]) * 0.25, rc0: g1.rc0, rc1: g1e.rc1, sp0: g1.sp0, sp1: g1e.sp1, k: 0.05 });
  // the spine links the halves; its own group so it blends with both
  const g2 = { rc0: RC.length / 9, sp0: SP.length / 5 };
  addRC(pelvisW, chestW, 0.2, 0.23, 0);
  addSP([(pelvisW[0] + chestW[0]) / 2, (pelvisW[1] + chestW[1]) / 2 - 0.03, (pelvisW[2] + chestW[2]) / 2], 0.2, 0); // belly
  groups.push({ c: [(pelvisW[0] + chestW[0]) / 2, (pelvisW[1] + chestW[1]) / 2, (pelvisW[2] + chestW[2]) / 2], R: 0.6, rc0: g2.rc0, rc1: RC.length / 9, sp0: g2.sp0, sp1: SP.length / 5, k: 0.1 });

  const rcA = Float64Array.from(RC), spA = Float64Array.from(SP);
  const NG = groups.length;
  const gcx = new Float64Array(NG), gcy = new Float64Array(NG), gcz = new Float64Array(NG), gR = new Float64Array(NG), gk = new Float64Array(NG);
  groups.forEach((g, i) => { gcx[i] = g.c[0]; gcy[i] = g.c[1]; gcz[i] = g.c[2]; gR[i] = g.R + 0.1; gk[i] = g.k; });
  const K = 0.07;
  // per-item bounding spheres (centre, radius): skip the exact distance when the item cannot matter
  const rcB = new Float64Array((RC.length / 9) * 4);
  for (let i = 0; i < RC.length / 9; i++) {
    const o = i * 9;
    rcB[i * 4] = (rcA[o] + rcA[o + 3]) / 2; rcB[i * 4 + 1] = (rcA[o + 1] + rcA[o + 4]) / 2; rcB[i * 4 + 2] = (rcA[o + 2] + rcA[o + 5]) / 2;
    rcB[i * 4 + 3] = sqrt((rcA[o] - rcA[o + 3]) ** 2 + (rcA[o + 1] - rcA[o + 4]) ** 2 + (rcA[o + 2] - rcA[o + 5]) ** 2) / 2 + max(rcA[o + 6], rcA[o + 7]);
  }
  const map = (x, y, z) => {
    let best = 1e9, raw = 1e9, pid = 0;
    for (let gi = 0; gi < NG; gi++) {
      const db = sqrt((x - gcx[gi]) ** 2 + (y - gcy[gi]) ** 2 + (z - gcz[gi]) ** 2) - gR[gi];
      if (db > best + 0.3) { continue; }
      const grp = groups[gi];
      const kk = gk[gi];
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
      best = best > 1e8 ? dg : smin(best, dg, K);
    }
    setPart(pid);
    return best;
  };
  // bounding sphere of everything
  const bc = [(headW[0] + tipW[0]) / 2, (headW[1] + tipW[1]) / 2, (headW[2] + tipW[2]) / 2];
  const dh = sqrt((headW[0] - bc[0]) ** 2 + (headW[1] - bc[1]) ** 2 + (headW[2] - bc[2]) ** 2);
  const bR = Math.max(dh + 0.55, 1.2);

  // rest-frame coordinates for textures: undo the root and the half's rotation
  const RrootT = tr3(Rroot), RfT = tr3(Rf), RrT = tr3(Rr);
  const RhTot = mul3(tr3(Rh), RfT);
  const restOf = (wx, wy, wz, part, out) => {
    ap3(RrootT, wx - P.pos[0], wy - P.pos[1], wz - P.pos[2], out);
    let x = out[0], y = out[1], z = out[2];
    const front = part === 1 || part === 2 || part === 3 || part === 7 || part === 8 || (part === 0 && x > -0.06);
    if (front) { ap3(RfT, x - Cc[0], y - Cc[1], z - Cc[2], out); out[0] += Cc[0]; out[1] += Cc[1]; out[2] += Cc[2]; }
    else { ap3(RrT, x - Pc[0], y - Pc[1], z - Pc[2], out); out[0] += Pc[0]; out[1] += Pc[1]; out[2] += Pc[2]; }
    return out;
  };
  const q = [0, 0, 0], hq = [0, 0, 0];
  const material = (h) => {
    const part = h.part;
    restOf(h.x, h.y, h.z, part, q);
    const lx = q[0], ly = q[1], lz = q[2];
    let r = coat.base[0], g = coat.base[1], b = coat.base[2];
    h.spec = 0.0; h.rim = 1.15;
    if (part === 1 || part === 7) {
      // head: face in head-local coordinates
      ap3(RrootT, h.x - headW[0], h.y - headW[1], h.z - headW[2], hq);
      const a0 = hq[0], a1 = hq[1], a2 = hq[2];
      ap3(RhTot, a0, a1, a2, hq);
      const hx = hq[0], hy = hq[1], hz = hq[2];
      // stripes on the forehead (M shape), cream muzzle and cheeks
      const forehead = smoothstep(0.1, 0.22, hy) * smoothstep(0.35, 0.1, abs(hz));
      const mk = sin(hz * 38) > 0.4 && hy > 0.12 && hx > -0.05 && abs(hz) < 0.12 ? 1 : 0;
      if (mk) { r = coat.stripe[0]; g = coat.stripe[1]; b = coat.stripe[2]; }
      void forehead;
      const mz = part === 7 || (hx > 0.14 && hy < -0.1 && abs(hz) < 0.2);
      if (mz) { r = coat.cream[0]; g = coat.cream[1]; b = coat.cream[2]; }
      if (hx > 0.12) {
        const u = -hz / HR, v = hy / HR;
        face.iris = coat.iris;
        h.r = r; h.g = g; h.b = b;
        faceLayer(h, u, v, { eyeX: 0.4, eyeY: 0.12, eyeW: 0.235, eyeH: 0.3, nose: coat.nose, noseY: -0.17, mouthY: -0.36, mouthW: 0.17, cheek: false, brow: false, slit: 0.34, ...face });
        r = h.r; g = h.g; b = h.b;
      }
      // fur flecks
      const fn = noise3(h.x * 80, h.y * 80, h.z * 80, 5);
      if (fn > 0.8) { r *= 1.1; g *= 1.08; b *= 1.06; } else if (fn < 0.18) { r *= 0.92; g *= 0.9; b *= 0.9; }
      h.r = r; h.g = g; h.b = b; h.wrap = 0.15;
      return;
    }
    if (part === 8) { h.r = 1; h.g = 0.97; h.b = 0.95; h.rim = 0.2; h.outlineMul = 0; return; }
    if (part === 2) {
      // ears: pink inside facing forward, dark rim
      ap3(Rroot, 0, 0, 0, tmp);
      const facing = (-h.nx * 0) ;
      r = coat.base[0]; g = coat.base[1]; b = coat.base[2];
      // normal in front-rest space, forward component
      ap3(RrootT, h.nx, h.ny, h.nz, hq);
      ap3(RfT, hq[0], hq[1], hq[2], q);
      if (q[0] > 0.35) { r = coat.ear[0]; g = coat.ear[1]; b = coat.ear[2]; }
      if (ly > 0.5 + 0.0) { r *= 0.6; g *= 0.55; b *= 0.5; }
      void facing;
    } else {
      // body, legs, tail: tabby stripes + cream chest/paws
      const warp = noise3(lx * 6, ly * 6, lz * 6, 2) * 1.8;
      let stripes = 0;
      if (part === 0) {
        const dorsal = smoothstep(-0.06, 0.12, ly - 0.0) ;
        const s = sin(lx * 15 + warp);
        stripes = (s > 0.45 ? 1 : 0) * dorsal * (abs(lx) < 0.7 ? 1 : 0);
        // cream belly and chest
        if (ly < -0.08 || (lx > 0.18 && ly < 0.02 && abs(lz) < 0.18)) stripes = -1;
      } else if (part === 3 || part === 4) {
        const s = sin(ly * 22 + warp * 0.6);
        stripes = (s > 0.55 && ly > -0.4 ? 1 : 0) * (lz * (part === 3 ? 1 : 1) > 0 || true ? 1 : 0);
      } else if (part === 5) {
        const s = sin((lx) * 28);
        stripes = s > 0.0 ? 1 : 0;
        if (lx < -0.97) stripes = 1;
      } else if (part === 6) stripes = -1; // paws: white socks
      if (part === 3 || part === 4) { if (ly < -0.36) stripes = -1; }
      if (stripes > 0) { r = coat.stripe[0]; g = coat.stripe[1]; b = coat.stripe[2]; }
      else if (stripes < 0) { r = coat.cream[0]; g = coat.cream[1]; b = coat.cream[2]; }
    }
    const fn = noise3(h.x * 70, h.y * 70, h.z * 70, 5);
    const fade = lodFade(1 / 70, h.px);
    if (fn > 0.78) { r = mix(r, r * 1.12, fade); g = mix(g, g * 1.08, fade); b = mix(b, b * 1.05, fade); }
    else if (fn < 0.2) { r = mix(r, r * 0.9, fade); g = mix(g, g * 0.86, fade); b = mix(b, b * 0.86, fade); }
    h.r = r; h.g = g; h.b = b; h.wrap = 0.12;
  };
  return sdfObject({ map, bound: [bc[0], bc[1], bc[2], bR], material, id: "cat" });
}

// ---------- crowd agents (sphere impostors with faces) ----------

/** Material for a crowd of jelly beans: palette index per agent, faces on the +z side of each, glossy. */
export function beanMaterial({ palette, yaw, hop, look, mood, seed = 1 }) {
  return (h) => {
    const i = h.part;
    const c = palette[Math.floor(hash3(i, 3, 9, seed) * palette.length)];
    h.r = c[0]; h.g = c[1]; h.b = c[2];
    h.spec = 0.55; h.shin = 22; h.wrap = 0.35; h.rim = 1;
    // local frame: yaw rotates the face direction about y
    const a = yaw ? yaw(i) : 0;
    const ca = cos(a), sa = sin(a);
    const lx = h.nx * ca - h.nz * sa, lz = h.nx * sa + h.nz * ca; // normal in the agent's frame (face looks along +z)
    if (lz > 0.1) {
      const u = lx, v = h.ny;
      const mm = mood ? mood(i) : "happy";
      const lk = look ? look(i) : [0, 0];
      dotFace(h, u, v - 0.02, { eye: 0.36, ey: 0.2, er: 0.15, mouth: 0.22, mouthY: -0.18, mood: mm, look: lk, blink: hash3(i, 8, 1, seed) > 0.97 ? 1 : 0 });
    }
    void hop;
  };
}

// ---------- a hand ----------

/**
 * A hand as a distance function: palm, four fingers and a thumb (round cones, smooth-unioned), palm facing +z,
 * fingers up (+y), units about 1 = a hand length. Returns { map, bound, pad } where `pad` is the world point at
 * the middle of the index fingertip's pad (surface, facing +z) when the index is straight.
 * opts: wiggle (rad, fingers sway about z), curl (0-1, the three other fingers curl towards +z), phase, index (0-1 curl of the index).
 * Part ids: 1 finger, 2 palm, 4 thumb.
 */
export function hand({ wiggle = 0, curl = 0.2, phase = 0, index = 0 } = {}) {
  const items = [];
  const add = (a, b, ra, rb, part) => items.push([a[0], a[1], a[2], b[0], b[1], b[2], ra, rb, part]);
  const fingers = [
    { x: -0.135, len: [0.2, 0.14, 0.11], r: 0.039, cu: index, ph: 0 },
    { x: -0.045, len: [0.22, 0.155, 0.12], r: 0.04, cu: curl, ph: 0.8 },
    { x: 0.045, len: [0.2, 0.14, 0.11], r: 0.039, cu: curl * 1.1, ph: 1.6 },
    { x: 0.135, len: [0.16, 0.11, 0.09], r: 0.035, cu: curl * 1.25, ph: 2.4 },
  ];
  let pad = [0, 0, 0];
  fingers.forEach((f, fi) => {
    let p = [f.x, 0.15, 0.0];
    let ang = 0; // curl angle accumulated about x (towards +z)
    const sway = wiggle * sin(phase + f.ph);
    for (let k = 0; k < 3; k++) {
      ang += f.cu * (0.45 + 0.35 * k);
      const dx = sin(sway), dy = cos(ang) * cos(sway), dz = sin(ang);
      const l = f.len[k];
      const q = [p[0] + dx * l, p[1] + dy * l, p[2] + dz * l];
      add(p, q, f.r * (1 - 0.1 * k), f.r * (1 - 0.1 * (k + 1)), 1);
      p = q;
    }
    if (fi === 0) pad = [p[0], p[1] - 0.004, p[2] + f.r * 0.7];
  });
  {
    // thumb on the +x side, angled out
    let p = [0.14, -0.1, 0.03];
    const dirs = [[0.75, 0.62, 0.12], [0.6, 0.78, 0.15]];
    const lens = [0.16, 0.12];
    const rr = [0.05, 0.043, 0.037];
    for (let k = 0; k < 2; k++) {
      const d = dirs[k], dl = sqrt(d[0] * d[0] + d[1] * d[1] + d[2] * d[2]);
      const q = [p[0] + (d[0] / dl) * lens[k], p[1] + (d[1] / dl) * lens[k], p[2] + (d[2] / dl) * lens[k]];
      add(p, q, rr[k], rr[k + 1], 4);
      p = q;
    }
  }
  add([0, -0.07, -0.005], [0, 0.13, -0.005], 0.165, 0.158, 2);   // palm
  add([-0.005, -0.2, -0.01], [0.0, -0.42, -0.01], 0.1, 0.095, 2); // wrist
  const A = Float64Array.from(items.flat());
  const n = items.length;
  const B = new Float64Array(n * 4);
  for (let i = 0; i < n; i++) {
    const o = i * 9;
    B[i * 4] = (A[o] + A[o + 3]) / 2; B[i * 4 + 1] = (A[o + 1] + A[o + 4]) / 2; B[i * 4 + 2] = (A[o + 2] + A[o + 5]) / 2;
    B[i * 4 + 3] = sqrt((A[o] - A[o + 3]) ** 2 + (A[o + 1] - A[o + 4]) ** 2 + (A[o + 2] - A[o + 5]) ** 2) / 2 + max(A[o + 6], A[o + 7]);
  }
  const map = (x, y, z) => {
    let dg = 1e9, raw = 1e9, pid = 0;
    for (let i = 0, o = 0, ob = 0; i < n; i++, o += 9, ob += 4) {
      const bd = sqrt((x - B[ob]) ** 2 + (y - B[ob + 1]) ** 2 + (z - B[ob + 2]) ** 2) - B[ob + 3];
      let d;
      if (bd > dg + 0.08 && dg < 1e8) d = bd;
      else {
        d = sdRoundCone(x, y, z, A[o], A[o + 1], A[o + 2], A[o + 3], A[o + 4], A[o + 5], A[o + 6], A[o + 7]);
        if (d < raw) { raw = d; pid = A[o + 8]; }
      }
      dg = dg > 1e8 ? d : smin(dg, d, 0.05);
    }
    setPart(pid);
    return dg;
  };
  return { map, bound: [0.03, 0.2, 0, 0.8], pad };
}

// ---------- a jelly hero (blob with arms, feet and a face) ----------

/**
 * A big friendly jelly: ellipsoid body that squashes and stretches, swinging arms, stepping feet, a face
 * on its +z side. Local space: origin at the body centre, radius about 1; place it with origin/scale.
 * pose = { squash (-0.4..0.5, + flattens), lean [x, z] shear, armPhase, armSwing, stride, lift, mood, mouth, look, blink, color }
 */
export function jellyHero(pose = {}, { origin = [0, 0, 0], scale = 1, yaw = 0 } = {}) {
  const P = { squash: 0, armPhase: 0, armSwing: 0.7, stride: 0, lift: 0, mood: "happy", mouth: 0, look: [0, 0], blink: 0, color: [1, 0.77, 0.16], belly: [1, 0.93, 0.6], ...pose };
  const sq = P.squash;
  const rx = 1.0 * (1 + 0.35 * sq), ry = 1.1 * (1 - 0.4 * sq), rz = 0.95 * (1 + 0.35 * sq);
  const cy = yaw ? cos(yaw) : 1, sy = yaw ? sin(yaw) : 0;
  const arm = (side, ph) => {
    const sw = sin(P.armPhase + ph) * P.armSwing;
    return [side * (1.28 + 0.15 * abs(sw)), -0.05 + 0.5 * (0.5 + 0.5 * sw) * 1.0, 0.1 + sw * 0.5];
  };
  const aL = arm(1, 0), aR = arm(-1, PI);
  const footL = [0.45, -ry * 0.95 + P.lift, 0.15 + P.stride], footR = [-0.45, -ry * 0.95 + P.lift, 0.15 - P.stride];
  const map = (X, Y, Z) => {
    const x = X * cy - Z * sy, z = X * sy + Z * cy, y = Y;
    let d = sdEllipsoid(x, y, z, rx, ry, rz);
    let da = sdRoundCone(x, y, z, 0.8 * (x > 0 ? 1 : -1), 0.0, 0.0, x > 0 ? aL[0] : aR[0], x > 0 ? aL[1] : aR[1], x > 0 ? aL[2] : aR[2], 0.24, 0.17);
    d = smin(d, da, 0.25);
    const h = x > 0 ? aL : aR;
    d = smin(d, sqrt((x - h[0]) ** 2 + (y - h[1]) ** 2 + (z - h[2]) ** 2) - 0.27, 0.12);
    const fL = sdEllipsoid(x - footL[0], y - footL[1], z - footL[2], 0.32, 0.22, 0.45);
    const fR = sdEllipsoid(x - footR[0], y - footR[1], z - footR[2], 0.32, 0.22, 0.45);
    d = smin(d, min(fL, fR), 0.18);
    setPart(1);
    return d;
  };
  const material = (h) => {
    // face and belly in body-local coordinates
    const x = h.lx * cy - h.lz * sy, z = h.lx * sy + h.lz * cy, y = h.ly;
    const nx = h.nx * cy - h.nz * sy, nz = h.nx * sy + h.nz * cy;
    h.r = P.color[0]; h.g = P.color[1]; h.b = P.color[2];
    h.spec = 0.7; h.shin = 20; h.wrap = 0.4; h.rim = 1.2;
    if (z > 0.1 && y > -0.75 && nz > 0.0 && abs(x) < 1.0) {
      if (y < 0.05 && y > -0.85 && (x * x) / 0.45 + ((y + 0.4) * (y + 0.4)) / 0.2 < 1) { h.r = P.belly[0]; h.g = P.belly[1]; h.b = P.belly[2]; }
      dotFace(h, x / 1.0, (y - 0.05) / 1.0, { eye: 0.34, ey: 0.28, er: 0.17, mouth: 0.25, mouthY: -0.12, mood: P.mood, look: P.look, blink: P.blink });
    }
    void nx;
  };
  return sdfObject({ map, bound: [0, 0.1, 0.2, 2.1], origin, scale, material, id: "jelly-hero" });
}

// ---------- the meta ----------

const demoScene = (obj, cam, extra = {}) => ({
  camera: cam, light: { dir: [0.5, 0.8, 0.5] }, sky: () => [0.45, 0.35, 0.7],
  ground: undefined, objects: obj ? [obj] : [], ...extra,
});
export const meta = [
  { name: "sdfAssets.cat", tags: ["3d", "sdf", "animal", "rig", "character"], params: { pos: "[x,y,z]", yaw: "rad", rf: "front roll", rr: "rear roll", legs: "{fl,fr,hl,hr:{tuck,spread,reach}}", face: "{mood,blink,mouth,look}", squash: "0-1" },
    demo: { w: 90, h: 120, draw: (g, t) => { render3d(g.fb, demoScene(cat({ pos: [0, 0.6, 0], face: { mood: "happy" }, tail: { phase: t * 6 } }), { pos: [3.4, 1.4, 3.2], target: [0.2, 0.25, 0], fov: 38 })); } } },
  { name: "sdfAssets.hand", tags: ["3d", "sdf", "body", "hand"], params: { wiggle: "rad", curl: "0-1", index: "0-1", phase: "rad" },
    demo: { w: 90, h: 120, draw: (g, t) => { const H = hand({ wiggle: 0.2, phase: t * 6 }); render3d(g.fb, demoScene(sdfObject({ map: H.map, bound: H.bound, material: (h) => { h.r = 1; h.g = 0.73; h.b = 0.58; } }), { pos: [0, 0.2, 1.8], target: [0, 0.15, 0], fov: 50 })); } } },
  { name: "sdfAssets.jellyHero", tags: ["3d", "sdf", "character", "face"], params: { squash: "-0.4..0.5", armPhase: "rad", stride: "0-1", mood: "happy|wow|scared", look: "[x,y]" },
    demo: { w: 90, h: 120, draw: (g, t) => { render3d(g.fb, demoScene(jellyHero({ armPhase: t * 8, mood: "wow" }, { origin: [0, 0, 0], scale: 1 }), { pos: [0, 0.6, 5], target: [0, 0, 0], fov: 38 })); } } },
  { name: "sdfAssets.beanMaterial", tags: ["3d", "crowd", "impostor", "face"], params: { palette: "[[r,g,b]...]", yaw: "i=>rad", mood: "i=>mood" },
    demo: { w: 90, h: 120, draw: (g) => { const x = new Float32Array(4), y = new Float32Array(4), z = new Float32Array(4), r = new Float32Array(4).fill(0.4); for (let i = 0; i < 4; i++) { x[i] = (i - 1.5) * 0.7; y[i] = 0.4; z[i] = 0; } render3d(g.fb, demoScene(null, { pos: [0, 1, 3.4], target: [0, 0.3, 0], fov: 40 }, { spheres: sphereSet({ n: 4, x, y, z, r, material: beanMaterial({ palette: [[1, 0.4, 0.5], [1, 0.8, 0.2], [0.3, 0.85, 0.9]] }) }) })); } } },
];
