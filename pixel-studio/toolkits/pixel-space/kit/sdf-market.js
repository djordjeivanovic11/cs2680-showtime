// Parametric 3D assets for the SDF renderer (kit/sdf.js): toy-scale townsfolk with faces, bread, a printing press with a face,
// a wheelbarrow, stacks of banknotes, and a 2D banknote flurry projected through the same camera.
//
// Units: a folk figure is about 2 units tall (feet at y = 0, head centre near y = 1.55); a loaf is about 1 unit long;
// the press is about 1.8 units wide. Every asset is a pure function of its arguments (no clocks, no randomness:
// integer hashes only) and returns an sdfObject for render3d(), except noteFlurry(), which draws into the framebuffer.
// Colours are linear-ish 0-1 RGB triples, passed in by the film (each film keeps its own palette).

import { sdfObject, sdSphere, sdCapsule, sdRoundCone, sdEllipsoid, sdBox, sdRoundBox, sdTorus, sdCylinder, smin, smax, setPart, faceLayer, clamp01, mix, smoothstep, noise3, hash3, makeCamera, render3d } from "./sdf.js";

const { sqrt, abs, min, max, sin, cos, atan2, floor, PI } = Math;

// ---------- small helpers ----------
const yawIn = (x, z, c, s) => [x * c - z * s, x * s + z * c]; // rotate a point into the object's frame (inverse of yaw)
function armElbow(sh, hd, out, down) {
  // a two-segment arm: the elbow sits off the shoulder-hand line, pushed outward (x) and down
  const mx = (sh[0] + hd[0]) / 2, my = (sh[1] + hd[1]) / 2, mz = (sh[2] + hd[2]) / 2;
  const L = sqrt((hd[0] - sh[0]) ** 2 + (hd[1] - sh[1]) ** 2 + (hd[2] - sh[2]) ** 2);
  const slack = max(0, 0.74 - L);
  return [mx + out * (0.06 + 0.5 * slack), my - down * (0.04 + 0.6 * slack), mz - 0.08 * slack];
}

// ---------- townsfolk ----------

/**
 * folk(pose): a chunky toy person with a face (big head, short body, mitten hands), for market and street scenes.
 * pose = {
 *   pos: [x, y, z], yaw (rad, 0 faces +z), scale, lean (rad forward), bob (y offset),
 *   head: { yaw, pitch, tilt }, face: { mood, blink, mouth 0-1, look: [x, y], brow },
 *   hands: { l: [x, y, z], r: [x, y, z] }  (body-local positions; default hanging at the sides),
 *   look: { skin, shirt, apron (null = none), hair, hat: "toque" | "cap" | "bun" | "none", hatColor, mustache (bool), pants, iris },
 * }
 * Part ids: 0 shirt, 1 skin, 2 hair, 3 hat, 4 mustache, 5 legs and shoes, 6 apron (via material).
 */
export function folk(pose = {}) {
  const P = { pos: [0, 0, 0], yaw: 0, scale: 1, lean: 0, bob: 0, head: {}, face: {}, hands: {}, look: {}, ...pose };
  const L = { skin: [1.0, 0.74, 0.58], shirt: [0.95, 0.42, 0.42], apron: null, hair: [0.28, 0.15, 0.08], hat: "none", hatColor: [0.98, 0.97, 0.92], mustache: false, pants: [0.2, 0.22, 0.32], iris: [0.25, 0.15, 0.08], ...P.look };
  const cy = cos(P.yaw), sy = sin(P.yaw);
  const hy = P.head.yaw || 0, hp = P.head.pitch || 0, ht = P.head.tilt || 0;
  const chy = cos(hy), shy = sin(hy), chp = cos(hp), shp = sin(hp), cht = cos(ht), sht = sin(ht);
  const HC = [0, 1.56 + P.bob, 0.02], HR = 0.4;
  const shL = [0.33, 1.12 + P.bob, 0], shR = [-0.33, 1.12 + P.bob, 0];
  const hL = P.hands.l || [0.42, 0.62 + P.bob, 0.08], hR = P.hands.r || [-0.42, 0.62 + P.bob, 0.08];
  const eL = armElbow(shL, hL, 1, 1), eR = armElbow(shR, hR, -1, 1);
  const lean = P.lean, cl = cos(lean), sl = sin(lean);
  // world -> body local (yaw, then lean about x around the hips)
  const toLocal = (x, y, z) => {
    let [bx, bz] = yawIn(x, z, cy, sy);
    const yy = y - 0.5, zz = bz;
    return [bx, 0.5 + yy * cl + zz * sl, -yy * sl + zz * cl];
  };
  // body local -> head local (yaw, pitch, tilt about the head centre)
  const toHead = (x, y, z) => {
    let dx = x - HC[0], dy = y - HC[1], dz = z - HC[2];
    let rx = dx * chy - dz * shy, rz = dx * shy + dz * chy; dx = rx; dz = rz;
    let ry = dy * chp - dz * shp; rz = dy * shp + dz * chp; dy = ry; dz = rz;
    rx = dx * cht - dy * sht; ry = dx * sht + dy * cht;
    return [rx, ry, dz];
  };
  const map = (X, Y, Z) => {
    const [x, y, z] = toLocal(X, Y, Z);
    let pid = 0;
    // body: a soft cone from hips to shoulders
    let d = sdRoundCone(x, y, z, 0, 0.62 + P.bob, 0, 0, 1.06 + P.bob, 0, 0.42, 0.3);
    // legs and shoes
    const dl = min(sdCapsule(x, y, z, 0.17, 0.12, 0.02, 0.17, 0.5 + P.bob, 0, 0.13), sdCapsule(x, y, z, -0.17, 0.12, 0.02, -0.17, 0.5 + P.bob, 0, 0.13));
    const ds = min(sdEllipsoid(x - 0.17, y - 0.08, z - 0.08, 0.15, 0.09, 0.2), sdEllipsoid(x + 0.17, y - 0.08, z - 0.08, 0.15, 0.09, 0.2));
    const dleg = min(dl, ds);
    if (dleg < d) pid = 5;
    d = smin(d, dleg, 0.06);
    // arms (sleeves) and mitten hands
    const da = min(
      min(sdRoundCone(x, y, z, shL[0], shL[1], shL[2], eL[0], eL[1], eL[2], 0.12, 0.1), sdRoundCone(x, y, z, eL[0], eL[1], eL[2], hL[0], hL[1], hL[2], 0.1, 0.085)),
      min(sdRoundCone(x, y, z, shR[0], shR[1], shR[2], eR[0], eR[1], eR[2], 0.12, 0.1), sdRoundCone(x, y, z, eR[0], eR[1], eR[2], hR[0], hR[1], hR[2], 0.1, 0.085)),
    );
    d = smin(d, da, 0.05);
    const dh = min(sdSphere(x - hL[0], y - hL[1], z - hL[2], 0.12), sdSphere(x - hR[0], y - hR[1], z - hR[2], 0.12));
    if (dh < d) pid = 1;
    d = smin(d, dh, 0.03);
    // the head (with a neck stub), nose, ears, hair or hat
    const [qx, qy, qz] = toHead(x, y, z);
    let dhd = sdEllipsoid(qx, qy, qz, HR, HR * 0.97, HR * 0.95);
    dhd = smin(dhd, sdSphere(qx, qy + 0.08, qz - HR * 0.93, 0.085), 0.04);                                            // nose
    dhd = smin(dhd, min(sdEllipsoid(qx - HR * 0.97, qy + 0.02, qz, 0.06, 0.1, 0.07), sdEllipsoid(qx + HR * 0.97, qy + 0.02, qz, 0.06, 0.1, 0.07)), 0.03); // ears
    let hpid = 1;
    if (L.mustache) {
      const dm = min(sdEllipsoid(qx - 0.1, qy + 0.17, qz - HR * 0.88, 0.12, 0.05, 0.06), sdEllipsoid(qx + 0.1, qy + 0.17, qz - HR * 0.88, 0.12, 0.05, 0.06));
      if (dm < dhd) hpid = 4;
      dhd = smin(dhd, dm, 0.02);
    }
    if (L.hat === "toque") {
      let dt = sdCylinder(qx, qy - HR * 0.85, qz + 0.02, HR * 0.86, 0.12);
      dt = smin(dt, sdEllipsoid(qx, qy - HR * 1.45, qz + 0.04, HR * 1.12, HR * 0.6, HR * 1.0), 0.12);
      dt = smin(dt, sdEllipsoid(qx - 0.2, qy - HR * 1.6, qz + 0.04, 0.24, 0.2, 0.22), 0.08);
      dt = smin(dt, sdEllipsoid(qx + 0.2, qy - HR * 1.62, qz + 0.0, 0.22, 0.2, 0.22), 0.08);
      if (dt < dhd) hpid = 3;
      dhd = min(dhd, dt);
    } else if (L.hat === "cap") {
      let dt = sdEllipsoid(qx, qy - HR * 0.55, qz + 0.02, HR * 1.04, HR * 0.6, HR * 1.02);
      dt = max(dt, -(qy - HR * 0.38));
      const db = sdEllipsoid(qx, qy - HR * 0.42, qz - HR * 0.75, HR * 0.6, 0.035, HR * 0.5);
      dt = min(dt, db);
      if (dt < dhd) hpid = 3;
      dhd = min(dhd, dt);
    } else if (L.hat === "bun") {
      const dt = sdSphere(qx, qy - HR * 0.85, qz + HR * 0.55, 0.19);
      if (dt < dhd) hpid = 2;
      dhd = smin(dhd, dt, 0.05);
    }
    if (dhd < d) pid = hpid;
    d = smin(d, dhd, 0.06);
    setPart(pid);
    return d;
  };
  const F = { mood: "neutral", blink: 0, mouth: 0, look: [0, 0], ...P.face };
  const material = (h) => {
    h.wrap = 0.3; h.rim = 1.1; h.spec = 0.08; h.shin = 14;
    const [x, y, z] = toLocal(h.lx, h.ly, h.lz);
    const c = (col, k = 1) => { h.r = col[0] * k; h.g = col[1] * k; h.b = col[2] * k; };
    const p = h.part;
    if (p === 5) { c(y < 0.17 ? [0.22, 0.13, 0.09] : L.pants); return; }
    if (p === 3) { c(L.hatColor, 0.96 + 0.06 * noise3(h.lx * 9, h.ly * 9, h.lz * 9, 3)); h.wrap = 0.45; return; }
    if (p === 4) { c(L.hair, 0.9); return; }
    if (p === 0) {
      if (L.apron && z > 0.05 && y < 1.02 + P.bob && y > 0.3 && abs(x) < 0.36 + 0.06 * (1.02 - y)) { c(L.apron); h.wrap = 0.4; return; }
      // a belt line and a soft weave
      const k = 0.95 + 0.08 * noise3(h.lx * 14, h.ly * 14, h.lz * 14, 4);
      c(L.shirt, abs(y - (0.66 + P.bob)) < 0.025 ? 0.7 : k);
      return;
    }
    // skin, hair and the face
    const [qx, qy, qz] = toHead(x, y, z);
    const onHead = qx * qx + qy * qy + qz * qz < (HR * 1.25) ** 2;
    if (!onHead) { c(L.skin); return; }
    if (p === 2) { c(L.hair, 0.85 + 0.25 * noise3(qx * 30, qy * 30, qz * 30, 2)); return; }
    // hair cap on top and at the back (none under a toque's band, still at the back)
    const hairLine = L.hat === "toque" ? 0.32 : 0.2 - 0.12 * smoothstep(-0.2, 0.3, -qz / HR);
    if ((qy > HR * 0.55 && L.hat !== "toque") || (qz < -HR * 0.15 && qy > -HR * 0.45) || (qy > hairLine && qz < HR * 0.35 && abs(qx) > HR * 0.75)) {
      c(L.hair, 0.85 + 0.25 * noise3(qx * 30, qy * 30, qz * 30, 2)); return;
    }
    c(L.skin);
    if (qz > 0.05) {
      faceLayer(h, qx / HR, qy / HR, { eyeX: 0.36, eyeY: 0.1, eyeW: 0.16, eyeH: 0.2, irisR: 0.82, iris: L.iris, slit: 0.62, nose: null, mouthY: -0.48, mouthW: 0.22, cheek: true, brow: true, ...F });
    }
  };
  return sdfObject({ map, bound: [0, 1.15, 0.05, 1.55], origin: P.pos, scale: P.scale, material, id: "folk" });
}

// ---------- bread ----------

/**
 * loaf({ pos, yaw, len, scale, cut, stickers, stickerColors, slashes }): a crusty loaf along its local x (length `len`, about 1),
 * flat bottom at y = 0. cut: 0 whole, 1 = the +x half removed (the crumb face shows). stickers: number of price stickers
 * stacked on its front-top, each one turned a little (they pile up like scales). Part ids: 0 crust, 1 crumb, 10+ stickers.
 */
export function loaf({ pos = [0, 0, 0], yaw = 0, len = 1, scale = 1, cut = 0, stickers = 0, stickerColors = [[0.98, 0.95, 0.86], [1, 0.55, 0.5]], slashes = 4, crust = [0.86, 0.52, 0.2], crumb = [1, 0.92, 0.72], pop = 0 } = {}) {
  const rx = len / 2, ry = 0.24, rz = 0.3;
  const cy = cos(yaw), sy = sin(yaw);
  const st = [];
  for (let i = 0; i < stickers; i++) {
    // place sticker i on the loaf's front-top surface, marching along x and up
    const ga = i * 2.39996, rr0 = sqrt((i + 0.5) / 36);
    const u = clamp01(0.5 + 0.48 * rr0 * cos(ga)) * 1.6 - 0.8, a = 0.15 + 1.1 * clamp01(0.5 + 0.5 * rr0 * sin(ga));
    const sx = u * rx * 0.9, sy0 = 0.12 + sin(a) * ry * 0.95, sz = cos(a) * rz * 0.95;
    const nx = sx / (rx * rx), ny = (sy0 - 0.12) / (ry * ry), nz = sz / (rz * rz), nl = sqrt(nx * nx + ny * ny + nz * nz);
    const lift = 0.012 + 0.0015 * i + 0.004 * (i % 3);
    const p = i === stickers - 1 ? pop : 0;
    st.push({ c: [sx + (nx / nl) * lift, sy0 + (ny / nl) * lift, sz + (nz / nl) * lift], n: [nx / nl, ny / nl, nz / nl], r: 0.1 * (1 + 0.6 * p), spin: hash3(i, 3, 1, 7) * 6.28 });
  }
  const map = (X, Y, Z) => {
    const [x, z] = yawIn(X, Z, cy, sy);
    const y = Y;
    let d = sdEllipsoid(x, y - 0.12, z, rx, ry, rz);
    d = smax(d, -(y - 0.0), 0.04);                 // flat bottom
    d += 0.008 * noise3(x * 12, y * 12, z * 12, 9);
    let pid = 0;
    if (cut > 0) { const dc = x - (rx * (1 - 2 * cut)); if (dc > d) pid = 1; d = max(d, dc); }
    for (let i = 0; i < st.length; i++) {
      const s = st[i];
      const px = x - s.c[0], py = y - s.c[1], pz = z - s.c[2];
      const along = px * s.n[0] + py * s.n[1] + pz * s.n[2];
      const ax = px - along * s.n[0], ay = py - along * s.n[1], az = pz - along * s.n[2];
      const ds = max(sqrt(ax * ax + ay * ay + az * az) - s.r, abs(along) - 0.008);
      if (ds < d) { d = ds; pid = 10 + i; }
    }
    setPart(pid);
    return d;
  };
  const material = (h) => {
    const [x, z] = yawIn(h.lx, h.lz, cy, sy);
    const y = h.ly;
    h.spec = 0.2; h.shin = 18; h.wrap = 0.3; h.rim = 1.1;
    if (h.part >= 10) {
      const s = st[h.part - 10];
      const col = stickerColors[(h.part - 10) % stickerColors.length];
      h.r = col[0]; h.g = col[1]; h.b = col[2]; h.spec = 0.05; h.wrap = 0.5;
      // a scribbled price: two dark strokes across the sticker (no legible digits: the meter carries the number)
      const px = x - s.c[0], py = y - s.c[1], pz = z - s.c[2];
      const t1 = [-s.n[2], 0, s.n[0]], tl = sqrt(t1[0] ** 2 + t1[2] ** 2) || 1;
      const u = (px * t1[0] + pz * t1[2]) / tl / s.r, v = py / s.r;
      const ru = u * cos(s.spin * 0.2) - v * sin(s.spin * 0.2), rv = u * sin(s.spin * 0.2) + v * cos(s.spin * 0.2);
      if ((abs(rv - 0.18) < 0.12 && abs(ru) < 0.5) || (abs(rv + 0.2) < 0.1 && abs(ru) < 0.35)) { h.r *= 0.25; h.g *= 0.2; h.b *= 0.22; }
      if (u * u + v * v > 0.8) { h.r *= 0.86; h.g *= 0.86; h.b *= 0.86; }
      return;
    }
    if (h.part === 1) {
      const n = noise3(h.lx * 40, h.ly * 40, h.lz * 40, 4);
      const k = n > 0.72 ? 0.8 : 1;
      h.r = crumb[0] * k; h.g = crumb[1] * k; h.b = crumb[2] * k; h.wrap = 0.5; return;
    }
    // crust: golden sides, deeper top, pale floury slashes across the top
    const top = smoothstep(0.1, 0.32, y);
    let r = mix(crust[0] * 1.05, crust[0] * 0.82, top), g = mix(crust[1] * 1.08, crust[1] * 0.74, top), b = mix(crust[2] * 1.1, crust[2] * 0.7, top);
    if (y > 0.24) {
      const w = (x + 0.45 * z) / rx * slashes * 0.5;
      const fr = w - floor(w);
      if (fr > 0.62 && fr < 0.86) { r = 1.0; g = 0.86; b = 0.58; }
    }
    const fl = noise3(h.lx * 30, h.ly * 30, h.lz * 30, 6);
    if (fl > 0.8) { r = mix(r, 1, 0.3); g = mix(g, 0.95, 0.3); b = mix(b, 0.85, 0.3); }
    h.r = r; h.g = g; h.b = b;
  };
  return sdfObject({ map, bound: [0, 0.14, 0, rx + 0.25], origin: pos, scale, material, id: "loaf" });
}

// ---------- the printing press (a hero with a face) ----------

/**
 * press({ pos, yaw, scale, phase, mood, look, anger, blink, squash, mouth, colors }): a squat printing press about 1.8 wide.
 * Two dial eyes on its front (pupils look around), steel brows (anger 0-1 tilts them down to the middle), a paper slot
 * mouth with a feed tray, two big rollers on top and a flywheel on its right side (phase = rotation, radians), four stubby
 * legs. squash bounces the body. Part ids: 0 body paint, 1 brass trim, 2 rollers, 3 dial faces, 4 brows, 5 slot, 6 wheel, 7 legs.
 */
export function press({ pos = [0, 0, 0], yaw = 0, scale = 1, phase = 0, look = [0, 0], anger = 0, blink = 0, squash = 0, mouth = 0.5, sleepy = 0, colors = {} } = {}) {
  const C = { body: [0.22, 0.62, 0.42], body2: [0.15, 0.48, 0.33], brass: [1.0, 0.76, 0.32], roller: [0.16, 0.14, 0.13], paper: [0.98, 0.96, 0.88], dial: [0.99, 0.97, 0.9], pupil: [0.08, 0.06, 0.06], brow: [0.25, 0.25, 0.27], slot: [0.05, 0.04, 0.04], ...colors };
  const cy = cos(yaw), sy = sin(yaw);
  const sq = squash, by = 0.38;                       // body bottom height
  const H = 1.1 * (1 - 0.18 * sq), Wd = 0.9 * (1 + 0.1 * sq), D = 0.5;
  const top = by + H;
  const eyeY = by + H * 0.68, eyeX = 0.38, eyeR = 0.22;
  const map = (X, Y, Z) => {
    const [x, z] = yawIn(X, Z, cy, sy);
    const y = Y;
    let pid = 0;
    let d = sdRoundBox(x, y - (by + H / 2), z, Wd, H / 2, D, 0.12);
    // brass band round the waist
    const dband = sdRoundBox(x, y - (by + H * 0.3), z, Wd + 0.03, 0.045, D + 0.03, 0.03);
    if (dband < d) { d = dband; pid = 1; }
    // legs
    const dleg = min(min(sdRoundCone(x, y, z, 0.7, 0, 0.35, 0.7, by + 0.1, 0.35, 0.11, 0.13), sdRoundCone(x, y, z, -0.7, 0, 0.35, -0.7, by + 0.1, 0.35, 0.11, 0.13)),
      min(sdRoundCone(x, y, z, 0.7, 0, -0.35, 0.7, by + 0.1, -0.35, 0.11, 0.13), sdRoundCone(x, y, z, -0.7, 0, -0.35, -0.7, by + 0.1, -0.35, 0.11, 0.13)));
    if (dleg < d) { d = dleg; pid = 7; }
    // rollers on top (axis x) with brass end caps
    const r1 = sdCylinder(y - (top + 0.12), x, z - 0.16, 0.2, Wd * 0.92), r2 = sdCylinder(y - (top + 0.1), x, z + 0.25, 0.17, Wd * 0.88);
    const dro = min(r1, r2);
    if (dro < d) { d = dro; pid = 2; }
    const dcap = min(sdCylinder(y - (top + 0.12), abs(x) - Wd * 0.95, z - 0.16, 0.12, 0.05), sdCylinder(y - (top + 0.1), abs(x) - Wd * 0.91, z + 0.25, 0.1, 0.05));
    if (dcap < d) { d = dcap; pid = 1; }
    // flywheel on the right (+x) side: rim, hub and spokes
    const wx = x - (Wd + 0.12), wy = y - (by + H * 0.48), wz = z;
    const ca = cos(phase), sa = sin(phase);
    const ry = wy * ca - wz * sa, rz = wy * sa + wz * ca;
    let dw = sdTorus(ry, wx, rz, 0.42, 0.055);
    dw = min(dw, sdCylinder(ry, wx, rz, 0.09, 0.07));
    const ang = atan2(rz, ry), k = PI / 3, a2 = ((ang % k) + k) % k - k / 2, rr = sqrt(ry * ry + rz * rz);
    dw = min(dw, max(abs(sin(a2) * rr) - 0.03, max(abs(wx) - 0.03, rr - 0.42)));
    const dax = sdCylinder(y - (by + H * 0.48), x - Wd, z, 0.06, 0.14);
    dw = min(dw, dax);
    if (dw < d) { d = dw; pid = 6; }
    // dial eyes on the front (axis z), sticking out
    const ez = z - D - 0.02;
    const de = min(sdCylinder(x - eyeX, ez, y - eyeY, eyeR, 0.07), sdCylinder(x + eyeX, ez, y - eyeY, eyeR, 0.07));
    const drim = min(sdTorus(x - eyeX, ez - 0.07, y - eyeY, eyeR, 0.035), sdTorus(x + eyeX, ez - 0.07, y - eyeY, eyeR, 0.035));
    if (drim < d) { d = drim; pid = 1; }
    if (de < d) { d = de; pid = 3; }
    // brows: steel bars over the eyes, tilted down to the middle with anger, drooped when sleepy
    for (const sgn of [1, -1]) {
      const bx = x - sgn * eyeX, byy = y - (eyeY + eyeR + 0.1 - 0.03 * anger + 0.05 * sleepy * 0);
      const t = sgn * (0.42 * anger - 0.25 * sleepy);
      const qx = bx * cos(t) + byy * sin(t), qy = -bx * sin(t) + byy * cos(t);
      const db = sdRoundBox(qx, qy, ez - 0.06, 0.24, 0.045, 0.06, 0.03);
      if (db < d) { d = db; pid = 4; }
    }
    // the mouth: a slot below the eyes, opening with `mouth`, and a feed tray under it
    const mh = 0.04 + 0.07 * mouth;
    const dslot = sdRoundBox(x, y - (by + H * 0.3), z - D, 0.5, mh, 0.12, 0.03);
    if (-dslot > d - 0.0 && dslot < 0.02) pid = 5;
    d = max(d, -dslot);
    const dtray = sdRoundBox(x, y - (by + H * 0.3 - 0.1) + 0.18 * (z - D - 0.22), z - D - 0.22, 0.46, 0.025, 0.2, 0.02);
    if (dtray < d) { d = dtray; pid = 1; }
    setPart(pid);
    return d;
  };
  const material = (h) => {
    const [x, z] = yawIn(h.lx, h.lz, cy, sy);
    const y = h.ly;
    const c = (col, k = 1) => { h.r = col[0] * k; h.g = col[1] * k; h.b = col[2] * k; };
    h.spec = 0.45; h.shin = 30; h.rim = 1.2; h.wrap = 0.15;
    switch (h.part) {
      case 0: {
        // painted body: a darker lower panel, rivets along the edges
        const lower = y < by + H * 0.28;
        c(lower ? C.body2 : C.body);
        const ex = abs(abs(x) - (Wd - 0.09)) < 0.035, ey = abs(y - (top - 0.09)) < 0.035;
        const rv = (ex && (((y * 5) % 1 + 1) % 1) < 0.28) || (ey && (((x * 5) % 1 + 1) % 1) < 0.22);
        if (rv) c(C.brass, 0.9);
        break;
      }
      case 1: c(C.brass); h.spec = 0.9; h.shin = 40; break;
      case 2: {
        // inked roller with a paper sheet wrapped on part of it, spinning with phase
        const zc = z > 0 ? z - 0.16 : z + 0.25, yc = y - (top + (z > 0 ? 0.12 : 0.1));
        const a = atan2(zc, yc) + phase * (z > 0 ? 2.2 : -2.6);
        const fa = ((a / (2 * PI)) % 1 + 1) % 1;
        c(fa < 0.45 ? C.paper : C.roller); if (fa >= 0.45 && fa < 0.5) c(C.body, 0.8);
        h.spec = 0.6; break;
      }
      case 3: {
        // dial face: an eye. Paper white, tick marks round the edge, a big pupil that looks; lids close with blink
        const sgn = x > 0 ? 1 : -1;
        const u = (x - sgn * eyeX) / eyeR, v = (y - eyeY) / eyeR;
        c(C.dial); h.spec = 0.15; h.wrap = 0.4;
        const rr = sqrt(u * u + v * v), an = atan2(v, u);
        if (rr > 0.78 && rr < 0.92 && abs(((an / (2 * PI)) * 12 % 1 + 1) % 1 - 0.5) > 0.38) c(C.pupil, 1.6);
        const pu = u - look[0] * 0.32, pv = v - look[1] * 0.32;
        if (pu * pu + pv * pv < 0.2) { c(C.pupil); if ((pu + 0.12) ** 2 + (pv - 0.14) ** 2 < 0.012) c([1, 1, 1]); }
        // lids: the top closes down with blink and sleepiness, and slants inward with anger
        const lid = 1 - 2 * clamp01(blink + 0.55 * sleepy) - 0.35 * anger * (sgn * u < 0 ? 1 : 0.3);
        if (v > lid) c(C.body, 0.9);
        break;
      }
      case 4: c(C.brow); h.spec = 0.7; break;
      case 5: c(C.slot); h.spec = 0; break;
      case 6: c(C.brass, 0.95); h.spec = 0.9; h.shin = 40; break;
      case 7: c(C.body2, 0.8); break;
      default: c(C.body);
    }
  };
  return sdfObject({ map, bound: [0.12, 0.85, 0.05, 1.75], origin: pos, scale, material, id: "press" });
}

// ---------- banknotes in bulk ----------

/** Material for a block of stacked banknotes: green faces with a pale border and a darker oval, paper-edged layers on the sides. */
export function noteBlockMaterial({ green = [0.36, 0.7, 0.42], dark = [0.16, 0.42, 0.24], paper = [0.95, 0.94, 0.82], band = [1, 0.62, 0.55], noteW = 0.5, noteD = 0.24, layer = 0.03 } = {}) {
  return (h) => {
    h.spec = 0.08; h.wrap = 0.35; h.rim = 1;
    const up = h.ny > 0.7;
    if (up) {
      // top face: a grid of notes
      const u = h.lx / noteW, v = h.lz / noteD;
      const fu = u - floor(u), fv = v - floor(v);
      const edge = fu < 0.06 || fu > 0.94 || fv < 0.1 || fv > 0.9;
      const cu = (fu - 0.5) / 0.22, cv = (fv - 0.5) / 0.3;
      h.r = green[0]; h.g = green[1]; h.b = green[2];
      if (edge) { h.r = paper[0]; h.g = paper[1]; h.b = paper[2]; }
      else if (cu * cu + cv * cv < 1) { h.r = dark[0]; h.g = dark[1]; h.b = dark[2]; }
      else if (abs(fu - 0.5) < 0.04) { h.r = band[0]; h.g = band[1]; h.b = band[2]; }
      return;
    }
    // sides: thin layers of paper and green
    const l = h.ly / layer, fl = l - floor(l);
    const n = hash3(floor(l), floor(h.lx / noteW), 2, 3);
    const k = fl < 0.35 ? 1.0 : 0.82;
    h.r = mix(paper[0], green[0], 0.45 + 0.2 * n) * k; h.g = mix(paper[1], green[1], 0.45 + 0.2 * n) * k; h.b = mix(paper[2], green[2], 0.45 + 0.2 * n) * k;
  };
}

/** noteBlock({ pos, w, h, d, yaw, ...colors }): a rounded block of banknotes (a bundle, a stack, a pile). */
export function noteBlock({ pos = [0, 0, 0], w = 0.5, h = 0.3, d = 0.25, yaw = 0, scale = 1, ...m } = {}) {
  const cy = cos(yaw), sy = sin(yaw);
  const map = (X, Y, Z) => { const [x, z] = yawIn(X, Z, cy, sy); setPart(0); return sdRoundBox(x, Y - h / 2, z, w / 2, h / 2, d / 2, 0.02); };
  return sdfObject({ map, bound: [0, h / 2, 0, sqrt(w * w + h * h + d * d) / 2 + 0.05], origin: pos, scale, material: noteBlockMaterial({ noteW: w, noteD: d, ...m }), id: "notes" });
}

/** notePile({ pos, r, h, seed }): a heap of notes (a rounded mound with lumps), for barrows, counters and floors. */
export function notePile({ pos = [0, 0, 0], r = 0.6, h = 0.5, scale = 1, seed = 1, ...m } = {}) {
  const lumps = [];
  for (let i = 0; i < 9; i++) {
    const a = hash3(i, 1, seed, 5) * 6.28, rr = r * 0.6 * sqrt(hash3(i, 2, seed, 5));
    lumps.push([cos(a) * rr, h * (0.45 + 0.4 * hash3(i, 3, seed, 5)) * (1 - rr / r * 0.5), sin(a) * rr, r * (0.3 + 0.12 * hash3(i, 4, seed, 5))]);
  }
  const map = (x, y, z) => {
    let d = sdEllipsoid(x, y, z, r, h, r * 0.9);
    for (const l of lumps) d = smin(d, sdSphere(x - l[0], y - l[1], z - l[2], l[3]), 0.12);
    d = max(d, -y);
    setPart(0);
    return d;
  };
  const mat = noteBlockMaterial({ noteW: 0.22, noteD: 0.11, ...m });
  const material = (h2) => {
    // a heap shows note faces everywhere, at jumbled angles
    const a = hash3(floor(h2.lx * 9), floor(h2.ly * 9), floor(h2.lz * 9), 4) * 3.0;
    const sx = h2.lx * cos(a) - h2.lz * sin(a), sz = h2.lx * sin(a) + h2.lz * cos(a);
    const ny = h2.ny; h2.ny = 1; const lx = h2.lx, lz = h2.lz; h2.lx = sx; h2.lz = sz;
    mat(h2);
    h2.ny = ny; h2.lx = lx; h2.lz = lz;
  };
  return sdfObject({ map, bound: [0, h * 0.6, 0, r * 1.4 + 0.1], origin: pos, scale, material, id: "note-pile" });
}

// ---------- a wheelbarrow ----------

/** wheelbarrow({ pos, yaw, scale, wheel (rad), tilt (rad, handles lifted), heap 0-1, color, seed }): wheel at local +z, handles to -z. */
export function wheelbarrow({ pos = [0, 0, 0], yaw = 0, scale = 1, wheel = 0, tilt = 0, heap = 1, color = [0.95, 0.45, 0.42], seed = 2, ...m } = {}) {
  const cy = cos(yaw), sy = sin(yaw), ct = cos(tilt), st = sin(tilt);
  const pileLumps = [];
  for (let i = 0; i < 7; i++) pileLumps.push([(hash3(i, 1, seed, 8) - 0.5) * 0.5, 0.62 + 0.18 * hash3(i, 2, seed, 8) * heap, (hash3(i, 3, seed, 8) - 0.5) * 0.6 - 0.05, 0.16 + 0.06 * hash3(i, 4, seed, 8)]);
  const toLocal = (X, Y, Z) => {
    const [x, z] = yawIn(X, Z, cy, sy);
    // tilt about the wheel axle (at z = 0.62, y = 0.22)
    const yy = Y - 0.22, zz = z - 0.62;
    return [x, 0.22 + yy * ct - zz * st, 0.62 + yy * st + zz * ct];
  };
  const map = (X, Y, Z) => {
    const [x, y, z] = toLocal(X, Y, Z);
    let pid = 0;
    // tray: a tapered hollow box
    const outer = sdRoundBox(x, y - 0.5, z + 0.02, 0.36 + 0.06 * (y - 0.35), 0.15, 0.45, 0.05);
    const inner = sdRoundBox(x, y - 0.58, z + 0.02, 0.31, 0.15, 0.4, 0.04);
    let d = max(outer, -inner);
    // wheel
    const dw = sdTorus(y - 0.22, x, z - 0.62, 0.16, 0.06), dhub = sdCylinder(y - 0.22, x, z - 0.62, 0.05, 0.1);
    if (min(dw, dhub) < d) pid = 2;
    d = min(d, min(dw, dhub));
    // handles and legs
    const dh = min(sdCapsule(x, y, z, 0.24, 0.42, 0.55, 0.3, 0.5, -0.9, 0.035), sdCapsule(x, y, z, -0.24, 0.42, 0.55, -0.3, 0.5, -0.9, 0.035));
    const dl = min(sdCapsule(x, y, z, 0.24, 0.38, -0.25, 0.26, 0.0, -0.32, 0.03), sdCapsule(x, y, z, -0.24, 0.38, -0.25, -0.26, 0.0, -0.32, 0.03));
    if (min(dh, dl) < d) pid = 3;
    d = min(d, min(dh, dl));
    if (heap > 0) {
      let dp = sdEllipsoid(x, y - 0.6, z + 0.02, 0.33, 0.12 + 0.12 * heap, 0.42);
      for (const l of pileLumps) dp = smin(dp, sdSphere(x - l[0], y - l[1], z - l[2], l[3] * (0.5 + 0.5 * heap)), 0.08);
      if (dp < d) pid = 4;
      d = min(d, dp);
    }
    setPart(pid);
    return d;
  };
  const notes = noteBlockMaterial({ noteW: 0.2, noteD: 0.1, ...m });
  const material = (h) => {
    h.spec = 0.4; h.shin = 26; h.wrap = 0.2;
    if (h.part === 0) { h.r = color[0]; h.g = color[1]; h.b = color[2]; return; }
    if (h.part === 2) { h.r = 0.16; h.g = 0.14; h.b = 0.14; h.spec = 0.2; return; }
    if (h.part === 3) { h.r = 0.62; h.g = 0.42; h.b = 0.26; h.spec = 0.1; return; }
    const a = hash3(floor(h.lx * 11), floor(h.ly * 11), floor(h.lz * 11), 6) * 3.0;
    const ny = h.ny, lx = h.lx, lz = h.lz;
    h.ny = 1; h.lx = lx * cos(a) - lz * sin(a); h.lz = lx * sin(a) + lz * cos(a);
    notes(h);
    h.ny = ny; h.lx = lx; h.lz = lz;
  };
  return sdfObject({ map, bound: [0, 0.45, -0.1, 1.15], origin: pos, scale, material, id: "wheelbarrow" });
}

// ---------- the 2D flurry of banknotes ----------

/**
 * noteFlurry(fb, camera, notes, opts): flat banknotes drawn as pixel sprites at projected 3D positions (over the 3D render,
 * far to near). camera = the render3d camera spec; notes = [{ p: [x, y, z], spin (rad, in the picture plane), flip (rad,
 * tumbling about the note's long axis: its width on screen is |cos(flip)|), size (world units, long side) }].
 * opts: { green, dark, paper, edge (outline colour) } as 0-255 RGB triples.
 */
export function noteFlurry(fb, camera, notes, { green = [96, 182, 112], dark = [40, 112, 64], paper = [246, 242, 214], edge = [28, 60, 40], light = [170, 230, 170] } = {}) {
  const W = fb.w, H = fb.h, D = fb.data;
  const C = makeCamera(camera, W, H);
  const items = [];
  for (const n of notes) {
    const dx = n.p[0] - C.px, dy = n.p[1] - C.py, dz = n.p[2] - C.pz;
    const zc = dx * C.fx + dy * C.fy + dz * C.fz;
    if (zc < 0.05) continue;
    const xc = dx * C.rx + dy * C.ry + dz * C.rz, yc = dx * C.ux + dy * C.uy + dz * C.uz;
    const k = H / 2 / (zc * C.tanH);
    items.push({ X: W / 2 + xc * k, Y: H / 2 - yc * k, s: n.size * k, z: zc, spin: n.spin || 0, flip: n.flip || 0 });
  }
  items.sort((a, b) => b.z - a.z);
  const put = (x, y, c) => { if (x < 0 || y < 0 || x >= W || y >= H) return; D[y * W + x] = (0xff000000 | (c[2] << 16) | (c[1] << 8) | c[0]) >>> 0; };
  for (const it of items) {
    const hw = it.s / 2, hh = (it.s * 0.46 / 2) * abs(cos(it.flip)) + 0.6;
    if (hw < 0.8) { put(floor(it.X), floor(it.Y), green); continue; }
    const cs = cos(it.spin), sn = sin(it.spin);
    const R = Math.ceil(hw + hh + 1);
    const shade = 0.75 + 0.25 * sin(it.flip) * (cos(it.flip) > 0 ? 1 : -1);
    const tint = (c, k) => [Math.min(255, Math.round(c[0] * k)), Math.min(255, Math.round(c[1] * k)), Math.min(255, Math.round(c[2] * k))];
    const g1 = tint(green, shade), g2 = tint(dark, shade), pp = tint(paper, shade);
    const backSide = cos(it.flip) < 0;
    for (let yy = -R; yy <= R; yy++) for (let xx = -R; xx <= R; xx++) {
      const u = xx * cs + yy * sn, v = -xx * sn + yy * cs;
      if (abs(u) > hw || abs(v) > hh) continue;
      const eu = hw - abs(u), ev = hh - abs(v);
      let c;
      if (eu < 1 || ev < 1) c = edge;
      else if (eu < 1 + hw * 0.1 || ev < 1 + hh * 0.18) c = pp;
      else {
        const cu = u / (hw * 0.32), cv = v / (hh * 0.55);
        c = cu * cu + cv * cv < 1 ? (backSide ? g1 : g2) : g1;
        if (!backSide && abs(u - hw * 0.55) < hw * 0.08 && abs(v) < hh * 0.4) c = pp;
        if (hh > 2.5 && v < -hh * 0.55 && (Math.round(u) & 1) === 0) c = tint(light, shade);
      }
      put(floor(it.X + xx), floor(it.Y + yy), c);
    }
  }
}

// ---------- the meta ----------
const demo = (objs, cam) => (g) => render3d(g.fb, { camera: cam, light: { dir: [-0.4, 0.8, 0.6], color: [1.2, 1.1, 0.95], ambSky: [0.6, 0.7, 0.75], ambGround: [0.4, 0.35, 0.3], rimDir: [0.3, 0.4, -0.8], rimColor: [0.9, 1, 0.9] }, sky: () => [0.9, 0.95, 0.88], objects: objs, outline: { mul: 0.35, tint: [0.1, 0.08, 0.06] } });
export const meta = [
  { name: "sdfMarket.folk", tags: ["3d", "sdf", "character", "face", "person"], params: { pos: "[x,y,z]", yaw: "rad", head: "{yaw,pitch,tilt}", face: "{mood,blink,mouth,look}", hands: "{l,r}", look: "{skin,shirt,apron,hair,hat,mustache}" },
    demo: { w: 90, h: 120, draw: (g, t) => demo([folk({ look: { hat: "toque", apron: [0.98, 0.96, 0.9], mustache: true }, face: { mood: "happy", mouth: 0.3 * (1 + sin(t * 6)) } })], { pos: [0, 1.4, 5.2], target: [0, 1.05, 0], fov: 32 })(g) } },
  { name: "sdfMarket.loaf", tags: ["3d", "sdf", "food", "bread", "prop"], params: { len: "units", cut: "0-1", stickers: "n" },
    demo: { w: 90, h: 60, draw: (g) => demo([loaf({ stickers: 3 })], { pos: [0.5, 0.9, 1.9], target: [0, 0.12, 0], fov: 34 })(g) } },
  { name: "sdfMarket.press", tags: ["3d", "sdf", "machine", "character", "face"], params: { phase: "rad", look: "[x,y]", anger: "0-1", blink: "0-1", squash: "0-1", mouth: "0-1", sleepy: "0-1" },
    demo: { w: 90, h: 90, draw: (g, t) => demo([press({ phase: t * 3, look: [sin(t * 2), 0] })], { pos: [2.4, 1.6, 4.2], target: [0.1, 0.9, 0], fov: 34 })(g) } },
  { name: "sdfMarket.wheelbarrow", tags: ["3d", "sdf", "vehicle", "prop", "money"], params: { wheel: "rad", tilt: "rad", heap: "0-1" },
    demo: { w: 90, h: 70, draw: (g) => demo([wheelbarrow({ yaw: 0.9 })], { pos: [2.2, 1.6, 2.4], target: [0, 0.4, 0], fov: 34 })(g) } },
  { name: "sdfMarket.noteBlock", tags: ["3d", "sdf", "money", "prop"], params: { w: "units", h: "units", d: "units" },
    demo: { w: 90, h: 60, draw: (g) => demo([noteBlock({ w: 0.6, h: 0.3, d: 0.3 }), notePile({ pos: [0.9, 0, -0.4], r: 0.4, h: 0.35 })], { pos: [1.6, 1.4, 2.2], target: [0.3, 0.2, 0], fov: 34 })(g) } },
];
