// A common starling (Sturnus vulgaris) for the SDF renderer (kit/sdf.js), 2026-11-13 (Why Arcade "starlings"), in winter plumage:
// a compact, short-tailed body with a full chest, a round head (enlarged a little so a face reads), a long straight pointed bill
// (horn-brown in winter, a pale base), a big dark eye with a catchlight and lids (blink, brow, a happy squint), short pointed
// triangular wings, a short square tail, tucked legs. Black plumage with a green-purple sheen that shifts with the view and the
// light (structural colour), and the winter "stars": buff spots on the breast, back and wing coverts.
//
// Bird space: +x forward, +y up, +z the bird's left; the body centre at the origin; about 1 unit = 20 cm (body 1.0 long, bill tip
// about 0.62 ahead of the head pivot, wing span 1.9: a starling's 38 cm). Pure function of its pose: no clocks, no randomness.
//
// pose = {
//   pos [x,y,z] (world metres), fwd [x,y,z] heading, up [x,y,z] body up (banked), scale (metres per unit, default 0.2), id
//   head: { yaw, pitch (+ up), tilt }  relative to the body
//   eye: { open 0-1, low 0-1 (happy squint), look [x,y] (-1..1), wide 0-1, brow -1..1 (+ = worried slant up in the middle) }
//   beak: 0-1 open
//   wing: { phase 0-1 (one full beat), amp (rad, default 0.9), glide 0-1 (wings held out, 1 = fully), fold 0-1 }
//   tail: { fan 0-1 }, light [x,y,z] towards the key light (world), sheen 0-1.5
// }
// Exports starling(pose) -> sdfObject; starPoint(pose, name) -> world point ("head", "beak", "eye", "chest", "tail").
import { sdfObject, sdSphere, sdRoundCone, sdCapsule, sdEllipsoid, smin, setPart, clamp01, mix, smoothstep, noise3, lodFade } from "./sdf.js";
import { rotX, rotY, rotZ, mul3, tr3, ap3 } from "./sdf-assets.js";

const { sqrt, abs, min, max, sin, cos, PI } = Math;
const TAU = PI * 2;
const norm = (v) => { const l = sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const mixc = (a, b, u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];
const sc = (a, k) => [a[0] * k, a[1] * k, a[2] * k];

export const STAR_COAT = {
  ink: [0.03, 0.028, 0.042], green: [0.05, 0.26, 0.2], purple: [0.26, 0.12, 0.4], buff: [0.96, 0.92, 0.8], wing: [0.1, 0.085, 0.09], edge: [0.62, 0.45, 0.24],
  beak: [0.78, 0.62, 0.2], beakBase: [0.82, 0.68, 0.3], eye: [0.06, 0.04, 0.035], lid: [0.06, 0.055, 0.07], feet: [0.5, 0.3, 0.26],
};
const NECK = [0.4, 0.12, 0];
const SHOULDER = [0.12, 0.14, 0.17];
const WING_L = 1.1;

function rig(pose = {}) {
  const P = { pos: [0, 0, 0], fwd: [1, 0, 0], up: [0, 1, 0], scale: 0.2, sheen: 1, light: [0.4, 0.7, -0.5], ...pose };
  P.head = { yaw: 0, pitch: 0, tilt: 0, ...(pose.head || {}) };
  P.eye = { open: 1, low: 0, look: [0, 0], wide: 0, brow: 0, ...(pose.eye || {}) };
  P.wing = { phase: 0, amp: 0.9, glide: 0, fold: 0, ...(pose.wing || {}) };
  P.tail = { fan: 0.3, ...(pose.tail || {}) };
  P.beak = pose.beak || 0;
  const f = norm(P.fwd); let u = norm(P.up); u = norm([u[0] - f[0] * dot(u, f), u[1] - f[1] * dot(u, f), u[2] - f[2] * dot(u, f)]);
  const left = cross(u, f);                       // +z of the bird
  // world offset -> body space: rows f, u, left
  const toBody = [f[0], f[1], f[2], u[0], u[1], u[2], left[0], left[1], left[2]];
  const toWorld = tr3(toBody);
  const Rh = mul3(rotY(P.head.yaw), mul3(rotZ(P.head.pitch), rotX(P.head.tilt))), RhT = tr3(Rh);
  return { P, toBody, toWorld, Rh, RhT, f, u, left };
}
const wingAt = (P, s, ph) => {
  // wing direction in body space: the flap angle a above the body plane (down stroke sweeps forward)
  const W = P.wing;
  const fl = W.fold;
  const a = (W.glide * 0.18 + (1 - W.glide) * W.amp * sin(ph * TAU)) * (1 - fl) + fl * -0.1;
  const sw = (0.28 - 0.25 * cos(ph * TAU + 0.6) * (1 - W.glide)) * (1 - fl) + fl * 1.2;     // back-sweep (rad)
  const d = [-sin(sw), sin(a) * cos(sw), s * cos(a) * cos(sw)];
  // leading edge direction: forward, tilted with the wing so that the wing's normal faces up on the downstroke
  const c0 = [cos(sw), 0, s * sin(sw) * 0];
  let L = norm([c0[0], c0[1] - sin(a) * 0.0, c0[2]]);
  // make L orthogonal to d
  const k = dot(L, d); L = norm([L[0] - d[0] * k, L[1] - d[1] * k, L[2] - d[2] * k]);
  const n = cross(d, L);
  return { d, L, n };
};

export function starPoint(pose, name) {
  const R = rig(pose); const P = R.P;
  const at = (v) => { const w = [R.toWorld[0] * v[0] + R.toWorld[1] * v[1] + R.toWorld[2] * v[2], R.toWorld[3] * v[0] + R.toWorld[4] * v[1] + R.toWorld[5] * v[2], R.toWorld[6] * v[0] + R.toWorld[7] * v[1] + R.toWorld[8] * v[2]]; return [P.pos[0] + w[0] * P.scale, P.pos[1] + w[1] * P.scale, P.pos[2] + w[2] * P.scale]; };
  const head = (v) => { const h = [R.Rh[0] * v[0] + R.Rh[1] * v[1] + R.Rh[2] * v[2], R.Rh[3] * v[0] + R.Rh[4] * v[1] + R.Rh[5] * v[2], R.Rh[6] * v[0] + R.Rh[7] * v[1] + R.Rh[8] * v[2]]; return at([NECK[0] + h[0], NECK[1] + h[1], NECK[2] + h[2]]); };
  const pts = { head: head([0.12, 0.05, 0]), beak: head([0.66, -0.01, 0]), eye: head([0.22, 0.09, 0.15]), chest: at([0.2, -0.05, 0]), tail: at([-0.7, 0, 0]), body: at([0, 0, 0]), top: at([0, 0.5, 0]) };
  return pts[name] || pts.body;
}

export function starling(pose = {}) {
  const R = rig(pose);
  const { P, toBody, toWorld, RhT } = R;
  const C = { ...STAR_COAT, ...(pose.coat || {}) };
  const tmp = [0, 0, 0], tq = [0, 0, 0];
  const wings = [-1, 1].map((s) => ({ s, root: [SHOULDER[0], SHOULDER[1], SHOULDER[2] * s], ...wingAt(P, s, P.wing.phase) }));
  const blade = (a, b, c) => {
    // a short pointed triangular wing: widest at the shoulder, a straight leading edge, tapering to a point
    const u = clamp01(a / WING_L);
    const half = 0.27 * (1 - u ** 1.9) ** 0.75 * (0.55 + 0.45 * (1 - u)) + 0.006;
    const mid = -half * 0.75 - 0.3 * u * u;
    const db = abs(b - mid) - half;
    const da = max(-a, a - WING_L);
    const out = sqrt(max(db, 0) ** 2 + max(da, 0) ** 2) + min(max(db, da), 0);
    return max(out, abs(c) - 0.02 * (1 - 0.5 * u));
  };
  const head = P.head;
  const EYE = { x: 0.17, y: 0.085, z: 0.115, r: 0.082 };    // a small dark bead sunk into the head (a starling's eye is small)
  const BK0 = 0.26, BK1 = 0.84;

  const map = (wx, wy, wz) => {
    // body space
    tmp[0] = toBody[0] * wx + toBody[1] * wy + toBody[2] * wz; tmp[1] = toBody[3] * wx + toBody[4] * wy + toBody[5] * wz; tmp[2] = toBody[6] * wx + toBody[7] * wy + toBody[8] * wz;
    const bx = tmp[0], by = tmp[1], bz = tmp[2];
    let pid = 1;
    let d = sdEllipsoid(bx + 0.04, by - 0.01, bz, 0.4, 0.235, 0.215);
    d = smin(d, sdEllipsoid(bx - 0.16, by - 0.04, bz, 0.25, 0.21, 0.19), 0.1);
    let best = d;
    // tail: a short, slightly notched flat fan
    {
      const tx = -(bx + 0.4), ty = by + 0.03 + 0.04 * (tx > 0 ? tx * 0.2 : 0);
      if (tx > -0.1 && tx < 0.5) {
        const half = (0.1 + 0.07 * P.tail.fan + 0.12 * tx) * (1 - 0.1 * smoothstep(0.3, 0.5, tx));
        const dtl = max(max(abs(bz) - half, abs(ty) - 0.02), max(-tx, tx - 0.42)) * 0.85;
        const dt = dtl > 0 ? sqrt(max(abs(bz) - half, 0) ** 2 + max(abs(ty) - 0.02, 0) ** 2 + max(max(-tx, tx - 0.42), 0) ** 2) : dtl;
        if (dt < best) { best = dt; pid = 6; }
        d = smin(d, dt, 0.05);
      }
    }
    // legs, tucked: two short dark capsules under the belly
    for (let s = -1; s <= 1; s += 2) {
      const df = sdCapsule(bx, by, bz, 0.02, -0.17, s * 0.07, -0.42, -0.2, s * 0.075, 0.017);   // legs tucked back along the belly, as in flight
      if (df < best) { best = df; pid = 7; }
      d = min(d, df);
    }
    // head
    const hx0 = bx - NECK[0], hy0 = by - NECK[1], hz0 = bz - NECK[2];
    if (hx0 * hx0 + hy0 * hy0 + hz0 * hz0 < 1.1 * 1.1) {
      ap3(RhT, hx0, hy0, hz0, tq);
      const qx = tq[0], qy = tq[1], qz = tq[2];
      let dh = sdEllipsoid(qx - 0.1, qy - 0.035, qz, 0.27, 0.17, 0.165);   // a flatter crown running forward into the bill
      dh = smin(dh, sdEllipsoid(qx + 0.0, qy - 0.03, qz, 0.16, 0.14, 0.14), 0.05);
      let hp = 2, hr = dh;
      for (let s = -1; s <= 1; s += 2) {
        const de = sdSphere(qx - EYE.x, qy - EYE.y, qz - s * EYE.z, EYE.r);
        if (de < hr) { hr = de; hp = 4; }
        dh = min(dh, de);
      }
      // bill: upper and lower mandible, the lower dropping with `beak`
      const gape = 0.075 * P.beak;
      const bu = sdRoundCone(qx, qy, qz, BK0, 0.02, 0, BK1, 0.005, 0, 0.042, 0.008);
      const bl = sdRoundCone(qx, qy, qz, BK0, -0.025 - gape * 0.4, 0, BK1 - 0.04, -0.02 - gape, 0, 0.03, 0.007);
      const db = min(bu, bl);
      if (db < hr) { hr = db; hp = 3; }
      dh = smin(dh, db, 0.02);
      if (hr < best) { best = hr; pid = hp; }
      d = smin(d, dh, 0.06);
    }
    // wings
    for (let k = 0; k < 2; k++) {
      const w = wings[k];
      const rx = bx - w.root[0], ry = by - w.root[1], rz = bz - w.root[2];
      if (rx * rx + ry * ry + rz * rz > 1.2 * 1.2) continue;
      const a = rx * w.d[0] + ry * w.d[1] + rz * w.d[2];
      const b = rx * w.L[0] + ry * w.L[1] + rz * w.L[2];
      const c = rx * w.n[0] + ry * w.n[1] + rz * w.n[2];
      const dw = blade(a, b, c);
      if (dw < best) { best = dw; pid = 5; }
      d = smin(d, dw, 0.04);
    }
    setPart(pid);
    return d;
  };

  const Ld = norm(P.light);
  const material = (h) => {
    const part = h.part;
    h.spec = 0; h.rim = 0.7; h.wrap = 0.15;
    const fade = lodFade(1 / 40, h.px);
    const n = [h.nx, h.ny, h.nz], v = [h.vx, h.vy, h.vz];
    const hv = norm([Ld[0] + v[0], Ld[1] + v[1], Ld[2] + v[2]]);
    const ndh = max(0, dot(n, hv)), ndv = max(0, dot(n, v));
    // object-local is world-aligned (origin + local * scale): rotate into body space so textures stay on the bird as it turns
    const bl = ap3(toBody, h.lx, h.ly, h.lz, [0, 0, 0]);
    const lx = bl[0], ly = bl[1], lz = bl[2];
    let c;
    // iridescent black: green toward the light, purple at glancing angles, noise-broken
    const irid = () => {
      const g = clamp01(ndh ** 4 * 0.55) * P.sheen, p = clamp01((1 - ndv) ** 2 * 0.7) * P.sheen;
      const nn = noise3(lx * 9, ly * 9, lz * 9, 3) * 0.5 + 0.5;
      let col = mixc(C.ink, C.green, g * (0.4 + 0.4 * nn));
      col = mixc(col, C.purple, p * (0.35 + 0.5 * (1 - nn)));
      h.spec = 0.45; h.shin = 26; h.er = col[0] * 0.12; h.eg = col[1] * 0.14; h.eb = col[2] * 0.14;
      return col;
    };
    const star = (x, y, z, f, thr) => {
      // buff spots in a loose grid with jitter: the winter "stars"
      const X = x * f, Y = y * f, Z = z * f;
      const ix = Math.floor(X), iy = Math.floor(Y), iz = Math.floor(Z);
      const hash = (a, b, cc) => { let hh = Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263) ^ Math.imul(cc | 0, 1274126177); hh = Math.imul(hh ^ (hh >>> 13), 1274126177); return ((hh ^ (hh >>> 16)) >>> 0) / 4294967296; };
      let best = 9;
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let cc = -1; cc <= 1; cc++) {
        const cx = ix + a + hash(ix + a, iy + b, iz + cc), cy = iy + b + hash(ix + a + 5, iy + b + 3, iz + cc + 9), cz = iz + cc + hash(ix + a + 11, iy + b + 7, iz + cc + 2);
        const dd = (X - cx) ** 2 + (Y - cy) ** 2 + (Z - cz) ** 2; if (dd < best) best = dd;
      }
      return best < thr;
    };
    if (part === 3) {
      // bill: horn-brown, a paler base
      const u = clamp01((lx - 0.0) * 1);
      c = mixc(C.beakBase, C.beak, 0.5); h.spec = 0.55; h.shin = 36; h.rim = 0.6;
      ap3(RhT, lx - NECK[0], ly - NECK[1], lz - NECK[2], tq);
      c = mixc(C.beakBase, C.beak, smoothstep(0.32, 0.5, tq[0])); void u;
      if (tq[1] < -0.015 - 0.02 * P.beak && tq[0] > 0.34) c = sc(c, 0.85);
    } else if (part === 4) {
      ap3(RhT, lx - NECK[0], ly - NECK[1], lz - NECK[2], tq);
      const side = tq[2] < 0 ? -1 : 1;
      const ex = tq[0] - EYE.x, ey = tq[1] - EYE.y, ez = tq[2] - side * EYE.z;
      const el = sqrt(ex * ex + ey * ey + ez * ez) || 1;
      const nx = ex / el, ny = ey / el, nz = ez / el * side;
      c = C.eye; h.spec = 0.9; h.shin = 60; h.rim = 0.25; h.wrap = 0;
      if (nz < 0.35) { c = [0.55, 0.5, 0.42]; h.spec = 0.1; }   // a pale eye-ring around the bead, so the eye reads on a black head
      // a dark brown iris ring: the eye is the face, so a slightly warm ring around a black pupil, toward the front
      const lk = P.eye.look;
      const px = nx - (0.1 + lk[0] * 0.22), py = ny - lk[1] * 0.22;
      const rr = sqrt(px * px + py * py);
      if (nz > 0.2) {
        if (rr < 0.62) c = mixc(c, [0.2, 0.1, 0.05], 0.7 * smoothstep(0.32, 0.52, rr));
        if (rr < 0.3 + 0.04 * P.eye.wide) c = [0.015, 0.012, 0.015];
      }
      // catchlights: a big one up and forward, a small one down and back (in the head's frame, shifted by look)
      const cxl = nx - (0.3 + lk[0] * 0.1), cyl = ny - (0.4 + lk[1] * 0.1), czl = nz - 0.84;
      if (cxl * cxl + cyl * cyl + czl * czl < 0.1 + 0.04 * P.eye.wide) { c = [1, 0.99, 0.95]; h.er = 0.5; h.eg = 0.48; h.eb = 0.44; }
      const c2x = nx - 0.15, c2y = ny + 0.45, c2z = nz - 0.82;
      if (c2x * c2x + c2y * c2y + c2z * c2z < 0.011) { c = [0.9, 0.9, 0.95]; h.er = 0.22; h.eg = 0.22; h.eb = 0.22; }
      // lids: upper lid from above with a slant (brow), lower lid from below (a happy squint)
      const slant = P.eye.brow * 0.55 * nx;
      const top = 1.0 - 1.9 * (1 - P.eye.open) + slant, bot = -1.0 + 1.35 * P.eye.low;
      if (ny > top || ny < bot) { c = ny > top ? C.lid : mixc(C.lid, C.ink, 0.5); h.er = h.eg = h.eb = 0; h.spec = 0.15; }
      if (P.eye.open < 0.15) { h.spec = 0.05; h.er = h.eg = h.eb = 0; if (abs(ny + 0.05 + 0.18 * nx * nx) < 0.12) c = [0.02, 0.02, 0.03]; }
    } else if (part === 2) {
      ap3(RhT, lx - NECK[0], ly - NECK[1], lz - NECK[2], tq);
      c = irid(); h.er += 0.05; h.eg += 0.05; h.eb += 0.06;
      // pale feather edges and the odd star on the crown and cheeks
      if (star(tq[0], tq[1], tq[2], 15, 0.02)) { c = mixc(c, C.buff, 0.8 * fade); h.spec = 0.05; }
    } else if (part === 5) {
      // wing: dark flight feathers, buff edged coverts at the shoulder; sheen as the back
      let wa = 0, wb = 0;
      for (const w of wings) { const rx = lx - w.root[0], ry = ly - w.root[1], rz = lz - w.root[2]; if (rx * rx + ry * ry + rz * rz < 1.4) { wa = rx * w.d[0] + ry * w.d[1] + rz * w.d[2]; wb = rx * w.L[0] + ry * w.L[1] + rz * w.L[2]; } }
      c = mixc(C.wing, irid(), 0.5);
      if (wa < 0.7 && star(lx, ly, lz, 9, 0.04)) c = mixc(c, C.edge, 0.85 * fade);
      // primaries: pale-edged feather rows running along the chord toward the tip
      if (wa > 0.45) { const row = Math.abs(Math.sin(wb * 38 + wa * 4)); if (row > 0.82) c = mixc(c, C.edge, 0.55 * fade); }
      if (wa > 0.8) c = sc(c, 0.9);
      h.spec = 0.3; h.shin = 22; h.rim = 0.5; h.er = h.eg = h.eb = 0; void wb;
    } else if (part === 6) {
      c = mixc(C.ink, C.wing, 0.6); h.spec = 0.2;
    } else if (part === 7) { c = C.feet; }
    else {
      // body: iridescent black above, stars on the breast (denser) and back
      c = irid();
      const under = smoothstep(0.02, -0.12, ly);
      if (star(lx, ly, lz, 17, 0.05 + 0.07 * under)) { c = mixc(c, C.buff, (0.7 + 0.2 * under) * fade); h.spec = 0.05; h.er = h.eg = h.eb = 0; }
    }
    const fn = noise3(lx * 60, ly * 60, lz * 60, 5);
    c = sc(c, mix(1, fn > 0.78 ? 1.18 : fn < 0.22 ? 0.85 : 1, fade * 0.6));
    h.r = c[0]; h.g = c[1]; h.b = c[2];
  };

  return sdfObject({ map: (x, y, z) => map(x, y, z), bound: [0, 0, 0, 1.6], origin: P.pos, scale: P.scale, material, castShadow: pose.castShadow !== false, id: pose.id || "starling" });
}

export const meta = [
  { name: "sdfStarling.starling", tags: ["3d", "sdf", "animal", "bird", "face", "rig", "iridescent"],
    params: { fwd: "[x,y,z]", up: "[x,y,z]", head: "{yaw,pitch,tilt}", eye: "{open,low,look,wide,brow}", beak: "0-1", wing: "{phase,amp,glide,fold}", tail: "{fan}", sheen: "0-1.5" },
    note: "common starling in winter plumage: round head with a big catchlit eye, long pointed horn-brown bill, short pointed wings that flap (phase) or glide, short tail, black iridescent plumage with buff winter stars; oriented by heading and banked up vector so it can sit anywhere in a flock" },
];
