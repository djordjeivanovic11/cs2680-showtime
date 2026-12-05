// A perched owl for the SDF renderer (kit/sdf.js), redrawn 2026-11-12 after real owl anatomy (great horned owl):
// a pear-shaped body whose shoulders melt into a broad round head (no neck, no collar), a heart-shaped facial disc
// with a dark rim, two huge forward eyes set in dark eye-rings and angled a little outward (so a profile still shows
// amber), a heavy brow, a small hooked beak, short curved ear tufts, folded wings with pale-tipped primaries that
// cross over a barred tail, feathered "trousers" and talons gripping the branch, and a barred chest.
// The head is rigged on a yaw/pitch/tilt pivot with NO visible neck, so it can turn up to 270 degrees and still
// read as one fluffy owl from the front, the side and the back. Feathers get directional texture:
// overlapping scallop rows on the breast, V bars, streaks that run down the back, along the wings and tail,
// radial streaks on the facial disc.
//
// Owl space: +x forward (the face), +y up, +z the owl's left. The body is about 1.0 tall (feet at y = -0.5, tuft
// tips near y = 1.15). Pure function of its pose: no clocks, no randomness.
//
// pose = {
//   pos [x,y,z]       world position of the body centre,   yaw, lean   body yaw / forward lean (radians)
//   head: { yaw, pitch, tilt }   radians, relative to the body (yaw 0 = facing forward; 4.71 = 270 degrees)
//   eyes: { open 0-1, look [x,y] (-1..1), pupil 0.2-0.9, tilt (brow slant, -1..1) }
//   puff 0.9-1.2      fluff of the body (surprise), wing 0-1 (a shuffle of the wings)
//   coat: { base, dark, cream, disc, rim, iris }  colours (0-1 arrays)
// }
import {
  sdfObject, sdSphere, sdRoundCone, sdCapsule, sdEllipsoid, smin, setPart, clamp01, mix, smoothstep, noise3, fbm3, hash3, lodFade,
} from "./sdf.js";
import { rotY, rotZ, rotX, mul3, tr3, ap3 } from "./sdf-assets.js";

const { sqrt, abs, min, max, sin, cos, atan2, acos, floor, PI } = Math;
const fract = (v) => v - floor(v);

export const OWL_COAT = {
  base: [0.74, 0.46, 0.2], dark: [0.3, 0.16, 0.08], cream: [0.98, 0.84, 0.56], disc: [1.0, 0.9, 0.7], rim: [0.38, 0.2, 0.1],
  iris: [1.0, 0.74, 0.06], beak: [0.62, 0.58, 0.5], talon: [0.2, 0.17, 0.16],
};

export function owl(pose = {}) {
  const P = { pos: [0, 0, 0], yaw: 0, lean: 0, puff: 1, wing: 0, ...pose };
  const head = { yaw: 0, pitch: 0, tilt: 0, ...pose.head };
  const eyes = { open: 1, look: [0, 0], pupil: 0.5, tilt: 0, ...pose.eyes };
  const coat = { ...OWL_COAT, ...pose.coat };
  const pf = P.puff;

  const Rb = mul3(rotY(P.yaw), rotZ(-P.lean)), RbT = tr3(Rb);
  const Rh = mul3(rotY(head.yaw), mul3(rotZ(head.pitch), rotX(head.tilt))), RhT = tr3(Rh);
  const pv = [0.0, 0.3, 0.0];             // head pivot, body space
  const tmp = [0, 0, 0], tq = [0, 0, 0];
  const wingOpen = 0.04 + 0.1 * P.wing;
  const wc = cos(0.22), ws = sin(0.22);   // wing tilt in the x-y plane (tip trails backward)

  const EYE = { x: 0.225, y: 0.25, z: 0.158, r: 0.135 };
  const HC = [0.0, 0.2, 0.0];

  const map = (px, py, pz) => {
    ap3(RbT, px, py, pz, tmp);
    const bx = tmp[0], by = tmp[1], bz = tmp[2];
    let pid = 0;
    // torso: a pear. wide belly, narrower shoulders that run up into the head
    let d = sdEllipsoid(bx - 0.04, by + 0.15, bz, 0.35 * pf, 0.35, 0.34 * pf);
    d = smin(d, sdEllipsoid(bx + 0.0, by - 0.04, bz, 0.29 * pf, 0.27, 0.3 * pf), 0.16);
    // folded wings: flat teardrops hugging the flanks, crossing behind with long primaries
    let raw = d;
    for (let s = -1; s <= 1; s += 2) {
      const lx = (bx + 0.1) * wc - (by + 0.0) * ws, ly = (bx + 0.1) * ws + (by + 0.0) * wc;
      const zz = bz - s * (0.255 * pf + wingOpen);
      const dw = sdEllipsoid(lx, ly + 0.0, zz, 0.16, 0.4, 0.075);
      const tx = bx + 0.16, ty = by + 0.34;
      const dp = sdRoundCone(bx, by, bz, -0.1, -0.1, s * 0.24, -0.32, -0.6, s * 0.07, 0.085, 0.012);
      const dwing = smin(dw, dp, 0.06);
      if (dwing < raw) { raw = dwing; pid = 4; }
      d = smin(d, dwing, 0.045);
      void tx; void ty;
      // feathered trousers and feet gripping the branch
      const dl = sdRoundCone(bx, by, bz, 0.08, -0.3, s * 0.15, 0.12, -0.5, s * 0.14, 0.15, 0.075);
      d = smin(d, dl, 0.05);
      for (let k = -1; k <= 1; k++) {
        const dz = s * 0.14 + k * 0.065;
        const dt = sdRoundCone(bx, by, bz, 0.1, -0.5, s * 0.14, 0.27, -0.545, dz * 1.0 + k * 0.03, 0.045, 0.026);
        const dtl = sdRoundCone(bx, by, bz, 0.27, -0.545, dz + k * 0.03, 0.33, -0.585, dz + k * 0.035, 0.026, 0.008);
        if (dt < raw) { raw = dt; pid = 7; }
        if (dtl < raw) { raw = dtl; pid = 6; }
        d = smin(d, Math.min(dt, dtl), 0.015);
      }
    }
    // tail: a broad, flat barred fan trailing down and back (a flattened ellipsoid, not a pole)
    {
      const cx = bx + 0.27, cy = by + 0.44;
      const u = cx * 0.45 + cy * 0.89 * -1 * -1 * 0 + (-cy) * 0.89 * -1 * 0, v = 0; void u; void v;
      const ta = 0.55, c2 = cos(ta), s2 = sin(ta);
      const ux = cx * s2 + cy * c2, vy = -cx * c2 + cy * s2;
      const dt = sdEllipsoid(ux, vy, bz, 0.3, 0.05, 0.16 + 0.04 * Math.max(0, Math.min(1, -ux)));
      if (dt < d + 0.02) { raw = dt; pid = 5; }
      d = smin(d, dt, 0.05);
    }
    // head group (only near the head)
    const hx0 = bx - pv[0], hy0 = by - pv[1], hz0 = bz - pv[2];
    const hb = sqrt(hx0 * hx0 + (hy0 - 0.3) * (hy0 - 0.3) + hz0 * hz0) - 0.85;
    if (hb < d + 0.3) {
      ap3(RhT, hx0, hy0, hz0, tq);
      const qx = tq[0], qy = tq[1], qz = tq[2];
      // a broad, slightly flattened round head
      let dh = sdEllipsoid(qx - HC[0], qy - HC[1], qz - HC[2], 0.34, 0.3, 0.44);
      let hr = dh, hp = 1;
      // fluffy cheeks sweep back and down so the head flows into the body
      for (let s = -1; s <= 1; s += 2) {
        dh = smin(dh, sdEllipsoid(qx + 0.02, qy - 0.02, qz - s * 0.26, 0.26, 0.2, 0.17), 0.12);
        // heavy brow above the eye
        dh = smin(dh, sdEllipsoid(qx - 0.19, qy - 0.375, qz - s * 0.16, 0.17, 0.055, 0.15), 0.07);
        const de = sdEllipsoid(qx - EYE.x, qy - EYE.y, qz - s * EYE.z, EYE.r * 0.9, EYE.r, EYE.r);
        if (de < hr) { hr = de; hp = 8; }
        dh = smin(dh, de, 0.03);
        // ear tuft: a curved feather blade growing from the crown, base blended into the head
        const t1 = sdRoundCone(qx, qy, qz, 0.0, 0.4, s * 0.17, -0.03, 0.55, s * 0.23, 0.105, 0.08);
        const t2 = sdRoundCone(qx, qy, qz, -0.03, 0.55, s * 0.23, -0.1, 0.67, s * 0.27, 0.08, 0.02);
        const dt = smin(t1, t2, 0.04);
        if (dt < hr) { hr = dt; hp = 3; }
        dh = smin(dh, dt, 0.09);
      }
      // hooked beak: a short ridge between the eyes ending in a downward hook
      const db = Math.min(sdRoundCone(qx, qy, qz, 0.3, 0.2, 0, 0.4, 0.15, 0, 0.06, 0.03), sdRoundCone(qx, qy, qz, 0.4, 0.15, 0, 0.42, 0.075, 0, 0.03, 0.008));
      if (db < hr) { hr = db; hp = 2; }
      dh = smin(dh, db, 0.012);
      if (hr < raw) { raw = hr; pid = hp; }
      d = smin(d, dh, 0.15);
    }
    setPart(pid);
    void raw;
    return d;
  };

  // ---- materials ----
  const hq = [0, 0, 0], bq = [0, 0, 0];
  const mixc = (a, b, u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];

  const material = (h) => {
    ap3(RbT, h.lx, h.ly, h.lz, bq);
    const bx = bq[0], by = bq[1], bz = bq[2];
    const part = h.part;
    h.spec = 0; h.rim = 1.2; h.wrap = 0.2;
    const fade = lodFade(1 / 30, h.px);
    if (part === 1 || part === 2 || part === 3 || part === 8) {
      ap3(RhT, bx - pv[0], by - pv[1], bz - pv[2], hq);
      const qx = hq[0], qy = hq[1], qz = hq[2];
      if (part === 2) { const k = clamp01((qx - 0.3) / 0.1); h.r = mix(0.78, 0.42, k * k); h.g = mix(0.72, 0.38, k * k); h.b = mix(0.6, 0.32, k * k); h.spec = 0.25; return; }
      if (part === 8) {
        const side = qz < 0 ? -1 : 1;
        const ex = qx - EYE.x, ey = qy - EYE.y, ez = qz - side * EYE.z;
        const el = sqrt(ex * ex + ey * ey + ez * ez) + 1e-9;
        const nx = ex / el, ny = ey / el, nz = ez / el;
        // the eye faces forward and a little outward; callers keep `look` tiny (an owl's eyes are almost fixed)
        const lx = eyes.look[0] * 0.25 + 0.42 * side, ly = eyes.look[1] * 0.25;
        const ll = sqrt(1 + lx * lx + ly * ly);
        const ldx = 1 / ll, ldy = ly / ll, ldz = lx / ll * 1.0;
        const ang = acos(max(-1, min(1, nx * ldx + ny * ldy + nz * ldz * 1)));
        const pr = 0.32 + 0.42 * eyes.pupil, ir = 1.0;
        // dark feathered eye-ring, then the amber iris, black pupil
        let r = coat.rim[0] * 0.8, g = coat.rim[1] * 0.8, b = coat.rim[2] * 0.8;
        if (ang < ir) {
          const a2 = atan2(ny * ldz - nz * ldy, nz - 0 * nx);
          const streak = 0.9 + 0.1 * sin(a2 * 16 + noise3(nx * 6, ny * 6, nz * 6, 3) * 4);
          const k = ang / ir;
          let ir0 = mixc([1.0, 0.95, 0.45], coat.iris, smoothstep(0.0, 0.6, k));
          ir0 = mixc(ir0, [0.8, 0.35, 0.02], smoothstep(0.78, 1.0, k));
          r = ir0[0] * streak; g = ir0[1] * streak; b = ir0[2] * streak;
          h.er = ir0[0] * 0.25; h.eg = ir0[1] * 0.2; h.eb = ir0[2] * 0.02;
        }
        if (ang < pr) { r = 0.03; g = 0.02; b = 0.03; h.er = h.eg = h.eb = 0; }
        // catchlight (fixed in the head's frame, a window's reflection)
        const cx = nx - 0.45, cy = ny - 0.6, cz = nz - 0.32 * side;
        if (cx * cx + cy * cy + cz * cz < 0.03) { r = 1; g = 0.99; b = 0.92; h.er = 0.5; h.eg = 0.48; h.eb = 0.42; }
        // eyelids: dark feathered caps from above, slanted by `tilt` (brow) for an intense look
        const thr = 0.78 - 1.5 * (1 - eyes.open) + eyes.tilt * side * nz * 0.5 + eyes.tilt * 0.28;
        if (ny > thr) { const k = noise3(qx * 50, qy * 50, qz * 50, 4); r = coat.dark[0] * (0.9 + 0.3 * k); g = coat.dark[1] * (0.9 + 0.3 * k); b = coat.dark[2] * (0.9 + 0.3 * k); h.er = h.eg = h.eb = 0; }
        h.r = r; h.g = g; h.b = b; h.spec = 0.4; h.shin = 40; h.wrap = 0.05; h.rim = 0.4;
        return;
      }
      // head fur and the facial disc
      let c = coat.base;
      const fy = qy - 0.2, fz = qz;
      const side = fz < 0 ? -1 : 1;
      if (part === 3) {
        // tuft: dark rich blade edged with cream toward the base inside
        const along = clamp01((qy - 0.4) / 0.34);
        c = mixc(coat.base, coat.dark, 0.35 + 0.65 * along);
        if (qx < -0.04) c = mixc(c, coat.dark, 0.5);
        h.r = c[0]; h.g = c[1]; h.b = c[2]; return;
      }
      // heart-shaped disc: two lobes meeting in a notch above the beak, a point below
      const lobe = sqrt(((abs(fz) - 0.15) / 0.27) ** 2 + ((fy - 0.04) / 0.27) ** 2);
      const notch = sqrt((fz / 0.12) ** 2 + ((fy - 0.18) / 0.1) ** 2);
      const below = sqrt((fz / 0.17) ** 2 + ((fy + 0.1) / 0.17) ** 2);
      const inDisc = qx > 0.0 && (lobe < 1 || below < 1) && notch > 1;
      const edge = qx > 0.0 && ((lobe > 0.9 && lobe < 1.05) || (below > 0.88 && below < 1.05)) && notch > 0.9;
      if (inDisc) {
        const a = atan2(fy, fz);
        const streak = 0.93 + 0.07 * sin(a * 40 + noise3(fz * 14, fy * 14, 0, 1) * 5);
        c = coat.disc; c = [c[0] * streak, c[1] * streak, c[2] * streak];
        // dark brown feathers ringing each eye
        const eyeD = sqrt((abs(fz) - EYE.z) ** 2 + ((qy - EYE.y) * 0.9) ** 2);
        if (eyeD < 0.24) c = mixc(c, coat.rim, smoothstep(0.24, 0.16, eyeD) * 0.9);
        // bristles between the eyes and the cere
        if (abs(fz) < 0.05 && qy > 0.12 && qy < 0.3) c = mixc(c, coat.cream, 0.6);
      }
      if (edge) c = coat.dark;
      if (!inDisc && !edge) {
        // crown, cheeks and the back of the head: mottled streaks, dark nape with pale flecks
        const st = noise3(qx * 8, qy * 30, qz * 30, 7);
        c = mixc(coat.base, coat.dark, smoothstep(0.5, 0.78, st) * 0.9);
        if (qy > 0.3 && sin(qz * 24 + noise3(qx * 9, 0, qz * 9, 3) * 3) > 0.45) c = mixc(c, coat.dark, 0.65);
        if (qx < -0.12) { const fl = noise3(qx * 30, qy * 30, qz * 30, 11); c = mixc(c, coat.cream, smoothstep(0.78, 0.9, fl) * 0.7); }
        // pale chin bib under the beak
        c = mixc(c, coat.cream, 0.75 * smoothstep(0.12, 0.0, qy) * smoothstep(0.0, 0.1, qx));
        // pale side whiskers under each eye, from the front around the cheek
        c = mixc(c, coat.cream, 0.55 * smoothstep(0.14, 0.04, qy) * smoothstep(-0.02, 0.1, qy) * smoothstep(0.16, 0.26, abs(fz)) * smoothstep(-0.1, 0.05, qx));
      }
      void side;
      const fn = noise3(qx * 70, qy * 70, qz * 70, 9);
      const f1 = mix(1, fn > 0.78 ? 1.1 : fn < 0.2 ? 0.9 : 1, fade);
      h.r = c[0] * f1; h.g = c[1] * f1; h.b = c[2] * f1;
      return;
    }
    // ---- body, wings, tail, feet ----
    let c = coat.base;
    if (part === 6) { h.r = coat.talon[0]; h.g = coat.talon[1]; h.b = coat.talon[2]; h.spec = 0.3; return; }
    if (part === 7) { c = mixc(coat.cream, coat.base, 0.35); h.r = c[0]; h.g = c[1]; h.b = c[2]; return; }
    if (part === 5) {
      // tail: bold pale and dark bars across its length
      const along = -(bx + 0.27) * 0.5 - (by + 0.44) * 0.85 + 0.0;
      const bar = fract(along * 5.0) < 0.42;
      c = bar ? coat.dark : mixc(coat.base, coat.cream, 0.3);
      if (along > 0.26) c = mixc(c, coat.cream, 0.55);
      const lines = 0.93 + 0.07 * sin(bz * 90);
      h.r = c[0] * lines; h.g = c[1] * lines; h.b = c[2] * lines; return;
    }
    if (part === 4) {
      // wing: dark mottled coverts, pale spotted scapulars at the shoulder, barred pale-tipped primaries
      const sn = noise3(bx * 20, by * 10, bz * 20, 5);
      c = mixc(coat.base, coat.dark, 0.35 + 0.5 * smoothstep(0.4, 0.8, sn));
      if (by > 0.05) { if (noise3(bx * 26, by * 26, bz * 26, 6) > 0.75) c = mixc(c, coat.cream, 0.85); }
      else {
        const bar = fract(by * 8.5 + bx * 2.0) < 0.38;
        c = mixc(c, coat.dark, bar ? 0.55 : 0);
        c = mixc(c, coat.cream, 0.55 * smoothstep(-0.28, -0.52, by));
        c = c.map((v, i) => v * (0.88 + 0.12 * sin((bz + (bx + by) * 0.3) * 80 + i * 0)));
      }
      h.r = c[0]; h.g = c[1]; h.b = c[2]; h.wrap = 0.25; return;
    }
    // body: breast and belly are cream with horizontal bars and V-shapes; the back is dark and mottled
    const front = smoothstep(-0.12, 0.08, bx + abs(bz) * 0.1);
    const bars = fract((by - abs(bz) * 0.5) * 12.5) < 0.24 && noise3(bx * 9, by * 9, bz * 9, 2) > 0.28;
    let bc = mixc(coat.cream, coat.base, 0.35 * smoothstep(0.1, 0.5, by) + 0.1);
    bc = mixc(bc, coat.dark, (bars ? 0.62 : 0) * smoothstep(0.1, -0.05, by));
    // a plain pale throat bib under the head, like a real great horned owl
    bc = mixc(bc, coat.cream, 0.7 * smoothstep(0.12, 0.22, by));
    const sn = noise3(bx * 30, by * 8, bz * 30, 3);
    let kc = mixc(coat.base, coat.dark, smoothstep(0.42, 0.78, sn) * 0.9);
    if (noise3(bx * 24, by * 24, bz * 24, 8) > 0.8) kc = mixc(kc, coat.cream, 0.75);
    c = mixc(kc, bc, front);
    const fn = noise3(h.x * 60, h.y * 60, h.z * 60, 5);
    const k = fn > 0.8 ? 1.08 : fn < 0.18 ? 0.92 : 1;
    const f1 = mix(1, k, fade);
    h.r = c[0] * f1; h.g = c[1] * f1; h.b = c[2] * f1; h.wrap = 0.22;
  };

  return sdfObject({ map, bound: [0, 0.35, 0, 1.3], origin: P.pos, material, id: "owl" });
}

export const meta = [{ id: "owl", note: "perched great horned owl: pear body flowing into a round head (no neck), disc, huge eyes, tufts, folded wings; rigged head turn up to 270 degrees" }];
