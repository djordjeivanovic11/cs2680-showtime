// A hummingbird for the SDF renderer (kit/sdf.js), 2026-11-13 (Why Arcade "hummingbird-pee"), drawn after a male broad-tailed
// hummingbird (Selasphorus platycercus): a compact torso with a full chest, a round head (enlarged a little for a face), a
// straight black bill about 1.3 head-lengths long, big glossy dark eyes with catchlights and the small white spot behind each
// eye, an iridescent gorget (rose-magenta that flashes only when the throat faces the light and the viewer, as structural
// colour does), an iridescent green crown and back, a white breast and buff flanks, a broad rounded tail (green centre, dark
// outer feathers with rufous bases) and long narrow blade wings with a short arm.
//
// Hovering kinematics (Tobalske et al. 2007, J Exp Biol 210:2368, rufous hummingbird; ledger of the film): the body hangs at
// about 40-50 degrees above horizontal, the wings sweep forward and back in a near-horizontal stroke plane through about 110
// degrees, about 40 times a second, and turn over at the wrist on the backstroke (the underside faces up), the tip tracing a
// flattened figure-eight. `wing.phase` (0-1, one full beat) drives it; the film chooses how fast phase runs (real speed aliases
// at 60 fps, so a film draws a motion fan with `hbWingTip` over the stroke). Perched, the wings fold along the back over the tail
// (`wing.fold` 1) and the tiny feet come down (`feet` 1).
//
// Bird space: +x forward (the heading, horizontal), +y up, +z the bird's left; the body centre at the origin; about 1 unit =
// 4 cm (body about 0.8 long, bill tip about 1.4 ahead of the centre). Pure function of its pose: no clocks, no randomness.
//
// pose = {
//   pos [x,y,z], yaw (heading, rad), tilt (spine above horizontal, rad; hover ~0.75, perched ~0.3), scale (default 1)
//   head: { yaw, pitch (+ up), tilt }  rad, relative to the level heading (so the bill stays level while the body tilts)
//   eye: { open 0-1, low 0-1 (lower lid up: a happy squint), look [x,y] (-1..1, the catchlight shifts), wide 0-1 }
//   wing: { phase 0-1, amp (half stroke, rad, default 0.95), fold 0-1, plane (stroke plane tilt, rad) }
//   tail: { fan 0-1, pitch (droop below the spine, rad), bob (rad) }
//   puff 1-1.25 (fluffed for the night), feet 0-1 (tucked -> perched), light [x,y,z] (towards the key light, for the gorget flash),
//   bill { len (tip x, head frame, default 1.08), base, tip (radii, default 0.042, 0.011) }: optional, a longer finer bill
//   gorget 0-1.5 (flash gain), xray 0-1 (glassy, desaturated body for a "water view" diagram drawn over it by the film)
// }
// Exports hummingbird(pose) -> sdfObject; hbPoint(pose, name) -> world point ("bill", "billBase", "eye", "throat", "gut",
// "kidneyL", "kidneyR", "vent", "chest", "shoulderL", "shoulderR", "tail"); hbWingTip(pose, side, phase) -> world point.
import { sdfObject, sdSphere, sdRoundCone, sdCapsule, sdEllipsoid, smin, setPart, clamp01, mix, smoothstep, noise3, lodFade } from "./sdf.js";
import { rotX, rotY, rotZ, mul3, tr3, ap3 } from "./sdf-assets.js";

const { sqrt, abs, min, max, sin, cos, tanh, PI } = Math;
const TAU = PI * 2;
const norm = (v) => { const l = sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sc = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const app = (m, v) => [m[0] * v[0] + m[1] * v[1] + m[2] * v[2], m[3] * v[0] + m[4] * v[1] + m[5] * v[2], m[6] * v[0] + m[7] * v[1] + m[8] * v[2]];
const mixc = (a, b, u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];

export const HB_COAT = {
  green: [0.1, 0.62, 0.32], bronze: [0.42, 0.5, 0.12], gorget: [1.0, 0.16, 0.56], gorgetDark: [0.26, 0.04, 0.12],
  white: [0.97, 0.95, 0.9], buff: [0.86, 0.7, 0.5], wing: [0.3, 0.27, 0.31], tailDark: [0.12, 0.11, 0.12], rufous: [0.82, 0.4, 0.16],
  bill: [0.07, 0.06, 0.07], eye: [0.04, 0.03, 0.04], feet: [0.1, 0.08, 0.08],
};

const NECK = [0.33, 0.07, 0];            // head pivot, body space
const SHOULDER = [0.13, 0.15, 0.17];      // wing root, body space (z mirrored)
const WING_L = 0.95;

/** The pose with defaults filled and its frames. */
function rig(pose = {}) {
  const P = { pos: [0, 0, 0], yaw: 0, tilt: 0.7, scale: 1, puff: 1, feet: 0, gorget: 1, xray: 0, glass: null, light: [0.45, 0.8, 0.5], ...pose };
  P.head = { yaw: 0, pitch: 0, tilt: 0, ...(pose.head || {}) };
  P.bill = { len: 1.08, base: 0.042, tip: 0.011, ...(pose.bill || {}) };   // optional (2026-11-14): tip x in the head frame and the radii; default unchanged
  P.eye = { open: 1, low: 0, look: [0, 0], wide: 0, ...(pose.eye || {}) };
  P.wing = { phase: 0, amp: 0.95, fold: 0, plane: 0.12, ...(pose.wing || {}) };
  P.tail = { fan: 0.6, pitch: 0.35, bob: 0, ...(pose.tail || {}) };
  const Ry = rotY(P.yaw), Rt = rotZ(P.tilt);
  const Rb = mul3(Ry, Rt);                                   // body space -> local
  const N = app(Rb, NECK);                                   // head pivot, local
  const Rh = mul3(Ry, mul3(rotY(P.head.yaw), mul3(rotZ(P.head.pitch), rotX(P.head.tilt))));
  // wings: a direction frame per side, in local space
  const wings = [-1, 1].map((s) => wingFrame(P, s, P.wing.phase, Rb, Ry));
  return { P, Rb, RbT: tr3(Rb), N, Rh, RhT: tr3(Rh), Ry, wings };
}

/** Span direction d, leading-edge direction L and dorsal normal n of one wing (side s: +1 left, -1 right), local space. */
function wingFrame(P, s, phase, Rb, Ry) {
  const W = P.wing;
  const root = app(Rb, [SHOULDER[0], SHOULDER[1], SHOULDER[2] * s]);
  // hover stroke: sweep phi (forward +), a small double-frequency elevation (the figure-eight), stroke plane tilted by `plane`
  const ph = phase * TAU;
  const phi = W.amp * cos(ph), dphi = -sin(ph);
  const el = 0.1 + 0.11 * sin(2 * ph);
  let d = [sin(phi) * cos(el), sin(el), s * cos(phi) * cos(el)];
  let c0 = [cos(phi), 0, -s * sin(phi)];
  // the wing turns over on the backstroke: psi 0 on the forward stroke (dorsal side up), pi on the backstroke; attack ~0.45 rad
  const psi0 = (PI / 2) * (1 + tanh(3.2 * dphi));
  const psi = psi0 + 0.45 * cos(psi0);
  const n0 = sc(cross(d, c0), s);
  let L = add(sc(c0, cos(psi)), sc(n0, sin(psi)));
  // stroke plane tilt (front of the stroke a little lower) about the local z axis
  const Rp = rotZ(-W.plane);
  d = app(Rp, d); L = app(Rp, L);
  // fold: along the back over the tail, tips crossing a little, leading edge up
  if (W.fold > 0) {
    const f = smoothstep(0, 1, W.fold);
    const df = app(Rb, norm([-0.97, 0.06, s * 0.2]));
    const Lf = app(Rb, norm([0.1, 1, -s * 0.15]));
    const dy = app(Ry, d), Ly = app(Ry, L);
    d = norm(mixc(dy, df, f)); L = norm(mixc(Ly, Lf, f));
  } else { d = app(Ry, d); L = app(Ry, L); }
  L = norm(sub3(L, sc(d, dot(L, d))));
  const n = cross(d, L);
  return { s, root, d, L, n };
}
const sub3 = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];

/** World position of a named point on the bird. */
export function hbPoint(pose, name) {
  const R = rig(pose); const P = R.P;
  const body = (v) => app(R.Rb, v), head = (v) => add(R.N, app(R.Rh, v));
  const pts = {
    bill: head([P.bill.len, 0.05 - 0.005 * (P.bill.len - 1.08), 0]), billBase: head([0.34, 0.07, 0]), eye: head([0.2, 0.17, 0.17]), throat: head([0.14, -0.08, 0]),
    gut: body([0.0, -0.06, 0]), kidneyL: body([-0.08, 0.1, 0.08]), kidneyR: body([-0.08, 0.1, -0.08]), vent: body([-0.32, -0.16, 0]),
    chest: body([0.16, -0.06, 0]), shoulderL: R.wings[1].root, shoulderR: R.wings[0].root, tail: body([-0.8, -0.15, 0]),
  };
  const v = pts[name] || [0, 0, 0];
  return add(P.pos, sc(v, P.scale));
}

/** World position of a wing tip at another phase (for motion fans and the figure-eight trail). side: "l" | "r". */
export function hbWingTip(pose, side, phase, frac = 1) {
  const R = rig(pose); const P = R.P;
  const w = wingFrame(P, side === "l" ? 1 : -1, phase, R.Rb, R.Ry);
  return add(P.pos, sc(add(w.root, sc(w.d, WING_L * frac)), P.scale));
}

export function hummingbird(pose = {}) {
  const R = rig(pose);
  const { P, RbT, RhT, N, wings } = R;
  const C = { ...HB_COAT, ...(pose.coat || {}) };
  const pf = P.puff;
  const tmp = [0, 0, 0], tq = [0, 0, 0];
  const tailPitch = P.tail.pitch + P.tail.bob, tc = cos(tailPitch), ts = sin(tailPitch);
  const spread = 0.1 + 0.2 * P.tail.fan;
  const feet = P.feet;

  // the wing blade in its own frame: a = along the span, b = along the leading edge, c = along the dorsal normal
  const blade = (a, b, c) => {
    // a long narrow scimitar: chord widest near the wrist, a straight leading edge, a curved trailing edge, rounded tip
    const u = clamp01(a / WING_L);
    const half = 0.09 * (0.6 + 0.7 * sin(PI * min(1, u * 1.15 + 0.08))) * (1 - 0.65 * u * u) * sqrt(max(0, 1 - u ** 6)) + 0.004;
    const mid = -half * 0.55;                       // the blade sits behind the leading edge
    const db = abs(b - mid) - half;
    const da = max(-a, a - WING_L);
    const dd = max(db, da);
    const out = sqrt(max(db, 0) ** 2 + max(da, 0) ** 2) + min(max(db, da), 0);
    void dd;
    return max(out, abs(c) - 0.012 * (1 - 0.6 * u)) ;
  };

  const map = (px, py, pz) => {
    // body space
    ap3(RbT, px, py, pz, tmp);
    const bx = tmp[0], by = tmp[1], bz = tmp[2];
    let pid = 1;
    let d = sdEllipsoid(bx + 0.02, by, bz, 0.4 * pf, 0.27 * pf, 0.27 * pf);
    d = smin(d, sdEllipsoid(bx - 0.12, by + 0.05, bz, 0.27 * pf, 0.25 * pf, 0.26 * pf), 0.1);
    let best = d;
    // tail: five broad feathers fanned sideways, drooping by tail.pitch
    {
      const tx0 = bx + 0.34, ty0 = by + 0.02;
      const ux = tx0 * tc + ty0 * ts, uy = -tx0 * ts + ty0 * tc;  // tail frame: -x back along the tail
      if (ux < 0.1 && ux > -0.7) {
        let dt = 1e9;
        for (let i = -2; i <= 2; i++) {
          const a = i * spread, ca = cos(a), sa = sin(a);
          const fx = -ux * ca + bz * sa, fz = ux * sa + bz * ca;   // along the feather (+fx back), across
          const len = 0.4 - abs(i) * 0.025;
          const q = sdRoundCone(fx, uy * 2.2, fz, 0, 0, 0, len, 0, 0, 0.04, 0.075) / 2.2;
          if (q < dt) dt = q;
        }
        if (dt < best) { best = dt; pid = 6; }
        d = smin(d, dt, 0.04);
      }
    }
    // feet: tucked dark nubs, or short legs gripping a perch below
    {
      const fy = -0.22 - 0.12 * feet;
      for (let s = -1; s <= 1; s += 2) {
        const df = sdCapsule(bx, by, bz, 0.04, -0.17, s * 0.07, 0.04 + 0.02 * feet, fy, s * 0.075, 0.022);
        let dd = df;
        if (feet > 0.05) dd = min(dd, sdCapsule(bx, by, bz, 0.04, fy, s * 0.075, 0.12, fy - 0.02, s * 0.08, 0.012), sdCapsule(bx, by, bz, 0.04, fy, s * 0.075, -0.05, fy - 0.03, s * 0.075, 0.011));
        if (dd < best) { best = dd; pid = 7; }
        d = min(d, dd);
      }
    }
    // head (local frame around the neck pivot)
    const hx0 = px - N[0], hy0 = py - N[1], hz0 = pz - N[2];
    const HB = 1.6 + Math.max(0, P.bill.len - 1.08);
    if (hx0 * hx0 + hy0 * hy0 + hz0 * hz0 < HB * HB) {
      ap3(RhT, hx0, hy0, hz0, tq);
      const qx = tq[0], qy = tq[1], qz = tq[2];
      let dh = sdEllipsoid(qx - 0.1, qy - 0.12, qz, 0.27, 0.25, 0.24);
      dh = smin(dh, sdEllipsoid(qx - 0.0, qy - 0.0, qz, 0.2, 0.2, 0.2), 0.08);   // throat into the neck
      let hp = 2, hr = dh;
      for (let s = -1; s <= 1; s += 2) {
        const de = sdSphere(qx - 0.2, qy - 0.17, qz - s * 0.165, 0.085);
        if (de < hr) { hr = de; hp = 4; }
        dh = min(dh, de);
      }
      const db = sdRoundCone(qx, qy, qz, 0.32, 0.075, 0, P.bill.len, 0.045 - 0.005 * (P.bill.len - 1.08), 0, P.bill.base, P.bill.tip);
      if (db < hr) { hr = db; hp = 3; }
      dh = smin(dh, db, 0.025);
      if (hr < best) { best = hr; pid = hp; }
      d = smin(d, dh, 0.09);
    }
    // wings
    for (let k = 0; k < 2; k++) {
      const w = wings[k];
      const rx = px - w.root[0], ry = py - w.root[1], rz = pz - w.root[2];
      if (rx * rx + ry * ry + rz * rz > 1.15 * 1.15) continue;
      const a = rx * w.d[0] + ry * w.d[1] + rz * w.d[2];
      const b = rx * w.L[0] + ry * w.L[1] + rz * w.L[2];
      const c = rx * w.n[0] + ry * w.n[1] + rz * w.n[2];
      const dw = blade(a, b, c);
      if (dw < best) { best = dw; pid = 5; }
      d = smin(d, dw, 0.03);
    }
    setPart(pid);
    return d;
  };

  const Ld = norm(P.light);
  const material = (h) => {
    const part = h.part;
    h.spec = 0; h.rim = 1.1; h.wrap = 0.2;
    const fade = lodFade(1 / 40, h.px);
    const n = [h.nx, h.ny, h.nz], v = [h.vx, h.vy, h.vz];
    const hv = norm(add(Ld, v));
    const ndh = max(0, dot(n, hv)), ndv = max(0, dot(n, v));
    const lx = h.lx, ly = h.ly, lz = h.lz;
    let c;
    // iridescent colours: the gorget flashes rose-magenta toward light + viewer; the green shifts to bronze at grazing angles
    const gorg = () => {
      const g = clamp01((ndh ** 3) * 1.4 + (ndv ** 2) * 0.35) * P.gorget;
      const col = mixc(C.gorgetDark, C.gorget, clamp01(g));
      h.er = C.gorget[0] * 0.28 * g; h.eg = C.gorget[1] * 0.2 * g; h.eb = C.gorget[2] * 0.26 * g;
      h.spec = 0.5; h.shin = 30;
      return col;
    };
    const grn = () => { h.spec = 0.35; h.shin = 24; return mixc(C.green, [0.5, 0.74, 0.22], clamp01((1 - ndv) ** 2 * 0.55)); };
    if (part === 3) { c = C.bill; h.spec = 0.6; h.shin = 40; }
    else if (part === 4) {
      ap3(RhT, lx - N[0], ly - N[1], lz - N[2], tq);
      const side = tq[2] < 0 ? -1 : 1;
      const ex = tq[0] - 0.2, ey = tq[1] - 0.17, ez = tq[2] - side * 0.165;
      const el = sqrt(ex * ex + ey * ey + ez * ez) || 1;
      const nx = ex / el, ny = ey / el, nz = ez / el;
      c = C.eye; h.spec = 0.9; h.shin = 60; h.rim = 0.3; h.wrap = 0;
      // a warm dark-brown iris ring toward the front
      if (nx > 0.2) c = mixc(c, [0.18, 0.09, 0.05], 0.4 * smoothstep(0.2, 0.6, nx));
      // catchlights fixed in the head's frame (big upper, small lower), shifted by look
      const lk = P.eye.look;
      const cx = nx - (0.55 + lk[0] * 0.15), cy = ny - (0.55 + lk[1] * 0.15), cz = nz * side - 0.5;
      if (cx * cx + cy * cy + cz * cz < 0.06 + 0.04 * P.eye.wide) { c = [1, 0.99, 0.95]; h.er = 0.45; h.eg = 0.44; h.eb = 0.4; h.unlit = 0; }
      const c2x = nx - 0.75, c2y = ny + 0.25, c2z = nz * side - 0.45;
      if (c2x * c2x + c2y * c2y + c2z * c2z < 0.012) { c = [0.9, 0.9, 0.95]; h.er = 0.2; h.eg = 0.2; h.eb = 0.2; }
      // lids: green-feathered upper lid from above (open), lower lid from below (low: a happy squint)
      const top = 1.0 - 1.85 * (1 - P.eye.open) - 0.25 * P.eye.wide * 0;
      const bot = -1.0 + 1.3 * P.eye.low;
      if (ny > top || ny < bot) { c = ny > top ? mixc(C.green, C.bronze, 0.3) : [0.82, 0.8, 0.74]; h.er = h.eg = h.eb = 0; h.spec = 0.1; }
      // a closed eye shows its lid seam: a dark smiling arc across the eye
      if (P.eye.open < 0.15) { h.spec = 0.05; h.er = h.eg = h.eb = 0; if (abs(ny + 0.08 + 0.2 * nx * nx) < 0.13) c = [0.05, 0.1, 0.07]; }
    } else if (part === 2) {
      ap3(RhT, lx - N[0], ly - N[1], lz - N[2], tq);
      const qx = tq[0], qy = tq[1], qz = tq[2];
      // throat gorget: below the bill line, in front
      const throat = qy < 0.06 - 0.25 * max(0, -qx) && qx > -0.12;
      if (throat) c = gorg();
      else {
        c = grn();
        // the white spot behind the eye
        const sx = qx - 0.03, sy = qy - 0.17, sz = abs(qz) - 0.215;
        if (sx * sx + sy * sy + sz * sz < 0.0026) { c = C.white; h.spec = 0; h.er = h.eg = h.eb = 0; }
        // a pale chin edge between the gorget and the cheek
        if (qy < 0.1 && qy > 0.04 && qx > 0.1) c = mixc(c, [0.55, 0.6, 0.45], 0.4);
      }
    } else if (part === 5) {
      // wing: green-bronze coverts at the shoulder (the bird's own colour), dusky flight feathers out to the tip, faint sheen
      let wa = 0;
      for (const w of wings) { const rx = lx - w.root[0], ry = ly - w.root[1], rz = lz - w.root[2]; const a = rx * w.d[0] + ry * w.d[1] + rz * w.d[2]; if (rx * rx + ry * ry + rz * rz < 1.3) wa = a; }
      const cov = smoothstep(0.34, 0.16, wa);
      c = mixc(mixc(C.wing, [0.42, 0.36, 0.3], clamp01(ndh * 0.6)), mixc(C.green, C.bronze, 0.4), cov);
      h.spec = 0.45; h.shin = 20; h.rim = 1.4;
    } else if (part === 6) {
      ap3(RbT, lx, ly, lz, tmp);
      const along = clamp01(-(tmp[0] + 0.34) / 0.55), across = abs(tmp[2]);
      const outer = across > 0.06 + along * 0.1;
      c = outer ? mixc(C.rufous, C.tailDark, smoothstep(0.15, 0.45, along)) : mixc(C.green, C.bronze, 0.35);
      if (along > 0.85) c = mixc(c, C.tailDark, 0.5);
      h.spec = 0.2;
    } else if (part === 7) { c = C.feet; }
    else {
      ap3(RbT, lx, ly, lz, tmp);
      const bx = tmp[0], by = tmp[1], bz = tmp[2];
      const back = smoothstep(-0.02, 0.1, by + abs(bz) * 0.15);
      // the gorget's lower edge spills onto the upper chest under the throat
      if (bx > 0.24 && by < 0.02) c = gorg();
      else {
        let belly = mixc(C.white, C.buff, smoothstep(0.08, 0.22, abs(bz)) * 0.8 + smoothstep(0.0, -0.3, bx) * 0.3);
        if (bx > 0.12 && bx < 0.26) belly = C.white;     // the white breast band under the gorget
        c = mixc(belly, grn(), back);
        if (back < 0.5) { h.spec = 0; }
      }
    }
    // feather texture (fades out when far)
    const fn = noise3(lx * 70, ly * 70, lz * 70, 5);
    const f1 = mix(1, fn > 0.78 ? 1.07 : fn < 0.22 ? 0.93 : 1, fade);
    c = sc(c, f1);
    if (P.glass) {
      // a statue of the bird made of nectar (a drawn ratio: "its own weight"): one glassy colour, bright highlights, a soft glow
      const g = P.glass, k = 0.75 + 0.35 * ndv;
      c = [g[0] * k, g[1] * k, g[2] * k]; h.spec = 0.95; h.shin = 50; h.rim = 1.6; h.wrap = 0.4;
      h.er = g[0] * 0.18; h.eg = g[1] * 0.18; h.eb = g[2] * 0.18;
    }
    if (P.xray > 0 && (part === 1 || part === 7)) {
      // the water view: the body becomes a clear, pale shell (a section the film draws the organs into); head, wings, tail stay
      const x = P.xray, g = (c[0] + c[1] + c[2]) / 3;
      c = mixc(c, [0.86 + g * 0.1, 0.84 + g * 0.1, 0.9 + g * 0.08], 0.82 * x);
      h.er *= 1 - x; h.eg *= 1 - x; h.eb *= 1 - x; h.spec = mix(h.spec, 0.9, x); h.shin = 50; h.wrap = 0.5;
    }
    h.r = c[0]; h.g = c[1]; h.b = c[2];
  };

  return sdfObject({ map, bound: [0.15, 0.05, 0, 1.6 + Math.max(0, P.bill.len - 1.08)], origin: P.pos, scale: P.scale, material, castShadow: pose.castShadow !== false, id: pose.id || "hummingbird" });
}

export const meta = [
  { name: "sdfHummingbird.hummingbird", tags: ["3d", "sdf", "animal", "bird", "face", "rig", "iridescent"],
    params: { tilt: "rad", head: "{yaw,pitch,tilt}", eye: "{open,low,look,wide}", wing: "{phase,amp,fold,plane}", tail: "{fan,pitch,bob}", puff: "1-1.25", feet: "0-1", xray: "0-1" },
    note: "male broad-tailed hummingbird: round head with big glossy eyes and the white spot, straight bill, iridescent magenta gorget and green back that shift with the view, white breast, rufous-edged tail; hover stroke (sweep, figure-eight elevation, wing turns over on the backstroke) or folded perched; hbPoint/hbWingTip for overlays" },
];
