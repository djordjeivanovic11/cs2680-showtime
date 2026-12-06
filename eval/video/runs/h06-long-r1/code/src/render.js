// Software sphere-tracing renderer: frame(t) -> 360x640 RGBA (Uint8ClampedArray).
const { sceneAt, PAL, R, HERO, T_HSTOP_IN, hash } = require('./scene');

const W = 360, H = 640, ASPECT = W / H;
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;

const BAYER = (() => {
  const m = [[0, 32, 8, 40, 2, 34, 10, 42], [48, 16, 56, 24, 50, 18, 58, 26], [12, 44, 4, 36, 14, 46, 6, 38],
    [60, 28, 52, 20, 62, 30, 54, 22], [3, 35, 11, 43, 1, 33, 9, 41], [51, 19, 59, 27, 49, 17, 57, 25],
    [15, 47, 7, 39, 13, 45, 5, 37], [63, 31, 55, 23, 61, 29, 53, 21]];
  const a = new Float32Array(64);
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) a[y * 8 + x] = (m[y][x] + 0.5) / 64;
  return a;
})();

// sun: low golden-hour key light
const SUN = (() => { const x = 0.85, y = 0.52, z = -0.45; const l = Math.hypot(x, y, z); return [x / l, y / l, z / l]; })();
const SUNCOL = [1.0, 0.86, 0.62];

// ---------------- SDF primitives ----------------
function sdRBox(px, py, pz, bx, by, bz, r) {
  const qx = Math.abs(px) - bx + r, qy = Math.abs(py) - by + r, qz = Math.abs(pz) - bz + r;
  const mx = qx > 0 ? qx : 0, my = qy > 0 ? qy : 0, mz = qz > 0 ? qz : 0;
  const inner = Math.min(Math.max(qx, qy, qz), 0);
  return Math.sqrt(mx * mx + my * my + mz * mz) + inner - r;
}
function sdSphere(px, py, pz, r) { return Math.sqrt(px * px + py * py + pz * pz) - r; }
function sdCapsuleY(px, py, pz, h, r) { const y = clamp(py, 0, h); return Math.sqrt(px * px + (py - y) ** 2 + pz * pz) - r; }
function sdCapsule(px, py, pz, ax, ay, az, bx, by, bz, r) {
  const pax = px - ax, pay = py - ay, paz = pz - az, bax = bx - ax, bay = by - ay, baz = bz - az;
  const h = clamp((pax * bax + pay * bay + paz * baz) / (bax * bax + bay * bay + baz * baz), 0, 1);
  const dx = pax - bax * h, dy = pay - bay * h, dz = paz - baz * h;
  return Math.sqrt(dx * dx + dy * dy + dz * dz) - r;
}
// capped cylinder along local z axis, rounded edges
function sdWheel(px, py, pz, r, hw, rr) {
  const dx = Math.sqrt(px * px + py * py) - r + rr, dy = Math.abs(pz) - hw + rr;
  const ox = dx > 0 ? dx : 0, oy = dy > 0 ? dy : 0;
  return Math.min(Math.max(dx, dy), 0) + Math.sqrt(ox * ox + oy * oy) - rr;
}
function sdEllipsoid(px, py, pz, rx, ry, rz) {
  const k0 = Math.sqrt((px / rx) ** 2 + (py / ry) ** 2 + (pz / rz) ** 2);
  const k1 = Math.sqrt((px / (rx * rx)) ** 2 + (py / (ry * ry)) ** 2 + (pz / (rz * rz)) ** 2);
  return k1 < 1e-6 ? -Math.min(rx, ry, rz) : (k0 * (k0 - 1)) / k1;
}
function sdRoundCone(px, py, pz, r1, r2, h) { // along +y from 0 to h
  const qx = Math.sqrt(px * px + pz * pz), qy = py;
  const b = (r1 - r2) / h, a = Math.sqrt(1 - b * b);
  const k = -qx * b + qy * a; // dot(q, vec2(-b,a))
  if (k < 0) return Math.sqrt(qx * qx + qy * qy) - r1;
  if (k > a * h) return Math.sqrt(qx * qx + (qy - h) ** 2) - r2;
  return qx * a + qy * b - r1;
}
function smin(a, b, k) { const h = clamp(0.5 + 0.5 * (b - a) / k, 0, 1); return mix(b, a, h) - k * h * (1 - h); }

// ---------------- objects ----------------
// type 0 car, 1 tree, 2 lamp
let MAT = 0; // material output of last detailed eval
let LXo = 0, LYo = 0, LZo = 0; // local coords of last car eval (for material detail)

function carSDF(c, x, y, z, wantMat) {
  const dx = x - c.x, dy = y - c.y, dz = z - c.z;
  let lx = dx * c.fx + dz * c.fz, lz = -dx * c.fz + dz * c.fx, ly = dy;
  // wheels: unpitched, unsquashed
  const wy = ly - 0.36;
  let dW = 1e9;
  {
    const ax = Math.abs(lx) - 1.1, az = Math.abs(lz) - 0.78;
    dW = sdWheel(ax, wy, az, 0.36, 0.17, 0.07);
  }
  // body: pitch about (0,0.45) and squash
  const cp = c.cp, sp = c.sp;
  const yy = ly - 0.45;
  let bx = cp * lx - sp * yy, by = sp * lx + cp * yy + 0.45;
  const sq = c.sq, isq = 1 / Math.sqrt(sq);
  by = by / sq; bx = bx / isq; const bz = lz / isq;
  const dscale = Math.min(sq, isq);
  const dBody = sdRBox(bx, by - 0.66, bz, 1.75, 0.34, 0.86, 0.26);
  const dCab = sdRBox(bx + 0.25, by - 1.2, bz, 0.95, 0.3, 0.74, 0.28);
  let d = smin(dBody, dCab, 0.12) * dscale;
  const azz = Math.abs(bz);
  // lights
  let dHead, dEye = 1e9, dPup = 1e9, dLid = 1e9;
  if (c.face) {
    const f = c.face;
    const ex = bx - 1.68, ey = by - 0.8, ez = azz - 0.46;
    dEye = sdSphere(ex, ey, ez, 0.25) * dscale;
    // pupil sits on the front of the eye
    const pr = 0.115 * f.pupil;
    dPup = sdSphere(ex - 0.17, ey - f.lookY - 0.01, ez + 0.03, pr) * dscale;
    const lidY = mix(-0.27, 0.26, f.open);
    let lid = Math.max(sdSphere(ex, ey, ez, 0.268), lidY - ey);
    if (f.happy > 0) { const lowY = mix(-0.29, -0.06, f.happy); lid = Math.min(lid, Math.max(sdSphere(ex, ey, ez, 0.268), ey - lowY)); }
    dLid = lid * dscale;
    dHead = 1e9;
  } else {
    dHead = sdSphere(bx - 1.72, by - 0.72, azz - 0.55, 0.12) * dscale;
  }
  const dTail = sdRBox(bx + 1.76, by - 0.8, azz - 0.58, 0.05, 0.07, 0.15, 0.03) * dscale;
  let dd = Math.min(d, dW, dHead, dEye, dPup, dLid, dTail);
  if (wantMat) {
    LXo = bx; LYo = by; LZo = bz;
    if (dd === dW) { MAT = 4; LXo = lx; LYo = wy; LZo = lz; }
    else if (dd === dPup) MAT = 9;
    else if (dd === dLid) MAT = 2;
    else if (dd === dEye) MAT = 8;
    else if (dd === dHead) MAT = 6;
    else if (dd === dTail) MAT = 7;
    else {
      // glass band on cabin sides/front/back
      if (dCab < dBody + 0.02 && by > 1.0 && by < 1.4) MAT = 3; else MAT = 2;
    }
  }
  return dd;
}

function treeSDF(o, x, y, z, wantMat) {
  const s = o.s, px = (x - o.x) / s, py = y / s, pz = (z - o.z) / s;
  const dT = sdRoundCone(px, py, pz, 0.28, 0.16, 2.6);
  let dc = sdSphere(px, py - 3.2, pz, 1.5);
  dc = smin(dc, sdSphere(px - 0.75, py - 2.7, pz - 0.3, 1.0), 0.5);
  dc = smin(dc, sdSphere(px + 0.6, py - 2.8, pz + 0.45, 1.05), 0.5);
  dc = smin(dc, sdSphere(px - 0.1, py - 4.1, pz + 0.1, 0.95), 0.5);
  dc += 0.09 * Math.sin(px * 4.1 + o.k) * Math.sin(py * 3.7) * Math.sin(pz * 4.3 + o.k * 0.7);
  const d = Math.min(dT, dc) * s;
  if (wantMat) MAT = dc < dT ? 11 : 10;
  return d;
}

function lampSDF(o, x, y, z, wantMat) {
  const px = x - o.x, py = y, pz = z - o.z;
  const dP = sdCapsuleY(px, py, pz, 4.3, 0.09);
  const dA = sdCapsule(px, py, pz, 0, 4.3, 0, o.ox * 1.5, 4.55, o.oz * 1.5, 0.07);
  const dB = sdEllipsoid(px - o.ox * 1.6, py - 4.4, pz - o.oz * 1.6, 0.26, 0.15, 0.26);
  const dBase = sdRoundCone(px, py, pz, 0.2, 0.1, 0.5);
  const dp = Math.min(dP, dA, dBase);
  const d = Math.min(dp, dB);
  if (wantMat) MAT = dB < dp ? 13 : 12;
  return d;
}

function objSDF(o, x, y, z, wantMat) {
  if (o.type === 0) return carSDF(o, x, y, z, wantMat);
  if (o.type === 1) return treeSDF(o, x, y, z, wantMat);
  return lampSDF(o, x, y, z, wantMat);
}

// ---------------- buffers ----------------
const NPIX = W * H;
const colR = new Float32Array(NPIX), colG = new Float32Array(NPIX), colB = new Float32Array(NPIX);
const emR = new Float32Array(NPIX), emG = new Float32Array(NPIX), emB = new Float32Array(NPIX);
const depth = new Float32Array(NPIX);
const idBuf = new Int32Array(NPIX);
const out = new Uint8ClampedArray(NPIX * 4);
const cand = new Int32Array(256);
const candT0 = new Float32Array(256), candT1 = new Float32Array(256);

let OBJS = [];
let JAM = { c: 0, d: 0, show: 0 };
let NOBJ = 0;

function buildObjects(sc) {
  const objs = [];
  for (const c of sc.cars) {
    objs.push(Object.assign({ type: 0, bx: c.x, by: c.y + 0.85, bz: c.z, br: 2.25, cp: Math.cos(c.pitch), sp: Math.sin(c.pitch) }, c));
  }
  for (const tr of sc.trees) objs.push({ type: 1, x: tr.x, z: tr.z, s: tr.s, k: tr.k, bx: tr.x, by: 2.7 * tr.s, bz: tr.z, br: 2.9 * tr.s });
  for (const l of sc.lamps) objs.push({ type: 2, x: l.x, z: l.z, ox: l.ox, oz: l.oz, bx: l.x + l.ox * 0.8, by: 2.4, bz: l.z + l.oz * 0.8, br: 2.75 });
  return objs;
}

// gather objects whose bounding sphere the ray crosses within (0,tmax)
function gather(ox, oy, oz, dx, dy, dz, tmax) {
  let n = 0;
  for (let k = 0; k < NOBJ; k++) {
    const o = OBJS[k];
    const lx = o.bx - ox, ly = o.by - oy, lz = o.bz - oz;
    const tc = lx * dx + ly * dy + lz * dz;
    const d2 = lx * lx + ly * ly + lz * lz - tc * tc;
    const r2 = o.br * o.br;
    if (d2 > r2) continue;
    const hh = Math.sqrt(r2 - d2);
    const t0 = tc - hh, t1 = tc + hh;
    if (t1 < 0 || t0 > tmax) continue;
    cand[n] = k; candT0[n] = t0; candT1[n] = t1; n++;
    if (n >= 255) break;
  }
  return n;
}

function mapCand(n, x, y, z) {
  let d = 1e9;
  for (let j = 0; j < n; j++) { const v = objSDF(OBJS[cand[j]], x, y, z, false); if (v < d) d = v; }
  return d;
}

function softShadow(px, py, pz, n0) {
  const dx = SUN[0], dy = SUN[1], dz = SUN[2];
  const n = gather(px, py, pz, dx, dy, dz, 60);
  if (n === 0) return 1;
  let t1 = 0, t = 1e9;
  for (let j = 0; j < n; j++) { if (candT1[j] > t1) t1 = candT1[j]; if (candT0[j] < t) t = candT0[j]; }
  t = Math.max(t, 0.04);
  let res = 1;
  for (let i = 0; i < 48 && t < t1; i++) {
    const h = mapCand(n, px + dx * t, py + dy * t, pz + dz * t);
    if (h < 0.002) return 0;
    res = Math.min(res, 18 * h / t);
    t += clamp(h, 0.03, 1.2);
  }
  return clamp(res, 0, 1);
}

// AO from objects near a point (+ ground for objects)
function aoAt(px, py, pz, nx, ny, nz) {
  let n = 0;
  for (let k = 0; k < NOBJ; k++) {
    const o = OBJS[k];
    const ddx = o.bx - px, ddy = o.by - py, ddz = o.bz - pz;
    const rr = o.br + 1.3;
    if (ddx * ddx + ddy * ddy + ddz * ddz < rr * rr) { cand[n++] = k; if (n > 30) break; }
  }
  let occ = 0, w = 1;
  for (let i = 1; i <= 3; i++) {
    const h = 0.18 * i * i;
    const sx = px + nx * h, sy = py + ny * h, sz = pz + nz * h;
    let d = sy; // ground plane
    if (n) d = Math.min(d, mapCand(n, sx, sy, sz));
    occ += (h - Math.max(d, 0)) * w; w *= 0.6;
  }
  return clamp(1 - occ * 0.9, 0, 1);
}

// ---------------- materials ----------------
function ramp(base, band, out3) {
  // three hand-picked shades from one base colour: warm dark, base, paper-lifted
  if (band === 0) {
    out3[0] = mix(base[0] * 0.5, PAL.shadow[0], 0.38); out3[1] = mix(base[1] * 0.46, PAL.shadow[1], 0.38); out3[2] = mix(base[2] * 0.42, PAL.shadow[2], 0.38);
  } else if (band === 1) {
    out3[0] = base[0] * 0.86; out3[1] = base[1] * 0.82; out3[2] = base[2] * 0.78;
  } else {
    out3[0] = mix(base[0], PAL.paper[0], 0.3); out3[1] = mix(base[1], PAL.paper[1], 0.26); out3[2] = mix(base[2], PAL.paper[2], 0.2);
  }
}

const tmpC = [0, 0, 0];
const baseC = [0, 0, 0];

function groundMaterial(x, z, out, bay) {
  // returns sub-id; fills baseC
  const r = Math.sqrt(x * x + z * z);
  const dr = r - R;
  const adr = Math.abs(dr);
  const th = Math.atan2(z, x);
  const cx = Math.floor(x * 2.2), cz = Math.floor(z * 2.2);
  const hcell = hash(cx * 17.13 + cz * 91.7);
  if (adr < 3.0) {
    if (adr > 2.5 && adr < 2.72) { out[0] = PAL.roadLine[0]; out[1] = PAL.roadLine[1]; out[2] = PAL.roadLine[2]; return 2; }
    const n = (hcell - 0.5) * 8;
    const track = Math.abs(adr - 0.78) < 0.28 ? -7 : 0;
    out[0] = PAL.road[0] + n + track; out[1] = PAL.road[1] + n + track; out[2] = PAL.road[2] + n + track;
    return 1;
  }
  if (adr < 3.5) { // curb stripes
    const seg = Math.floor((th * R) / 1.6);
    const c = (seg & 1) ? PAL.curbA : PAL.curbB;
    out[0] = c[0]; out[1] = c[1]; out[2] = c[2];
    return 3;
  }
  // grass with tufts
  const hc2 = hash(Math.floor(x * 0.9) * 3.7 + Math.floor(z * 0.9) * 13.1);
  const nn = Math.sin(x * 0.21 + Math.sin(z * 0.17) * 1.3) * Math.sin(z * 0.23 + Math.sin(x * 0.13) * 1.1) + 0.25 * Math.sin(x * 0.9 + z * 0.7);
  const g = nn + (bay - 0.5) * 0.35 > 0.32 ? PAL.grassDark : PAL.grass;
  const k = (hcell - 0.5) * 6;
  out[0] = g[0] + k; out[1] = g[1] + k; out[2] = g[2] + k * 0.6;
  return 4;
}

function sky(dx, dy, dz, px, py, out) {
  const e = Math.max(dy, -0.02);
  // quantised gradient with ordered dither
  const b = BAYER[(py & 7) * 8 + (px & 7)];
  let g = clamp(e * 2.2, 0, 1);
  g = Math.floor(g * 7 + b) / 7;
  out[0] = mix(PAL.skyHor[0], PAL.skyTop[0], g); out[1] = mix(PAL.skyHor[1], PAL.skyTop[1], g); out[2] = mix(PAL.skyHor[2], PAL.skyTop[2], g);
  // distant hills, two layers
  const az = Math.atan2(dz, dx);
  const h1 = 0.035 + 0.02 * Math.sin(az * 3 + 1) + 0.012 * Math.sin(az * 7.3 + 2) + 0.006 * Math.sin(az * 17.1);
  const h2 = 0.018 + 0.012 * Math.sin(az * 5 + 4) + 0.008 * Math.sin(az * 11.3 + 1);
  if (dy < h1) { out[0] = mix(out[0], 214, 0.7); out[1] = mix(out[1], 150, 0.7); out[2] = mix(out[2], 102, 0.7); }
  if (dy < h2) { out[0] = mix(out[0], 186, 0.75); out[1] = mix(out[1], 120, 0.75); out[2] = mix(out[2], 82, 0.75); }
  // sun disc + halo
  const sd = dx * SUN[0] + dy * SUN[1] + dz * SUN[2];
  let em = 0;
  if (sd > 0.9985) em = 1.0; else em = Math.pow(Math.max(sd, 0), 220) * 0.6;
  if (sd > 0.9985) { out[0] = 255; out[1] = 246; out[2] = 222; }
  return em;
}

// ---------------- main frame ----------------
function renderFrame(t) {
  const sc = sceneAt(t);
  OBJS = buildObjects(sc); NOBJ = OBJS.length; JAM = sc.jam;
  const cam = sc.cam;
  let fx = cam.tx - cam.px, fy = cam.ty - cam.py, fz = cam.tz - cam.pz;
  { const l = Math.hypot(fx, fy, fz); fx /= l; fy /= l; fz /= l; }
  let rx = fy * 0 - fz * 1, ry = fz * 0 - fx * 0, rz = fx * 1 - fy * 0; // cross(f, up)
  { const l = Math.hypot(rx, ry, rz); rx /= l; ry /= l; rz /= l; }
  const ux = ry * fz - rz * fy, uy = rz * fx - rx * fz, uz = rx * fy - ry * fx; // cross(r, f)
  const th = Math.tan((cam.fov * Math.PI) / 360);
  const ox = cam.px, oy = cam.py, oz = cam.pz;
  // per-car brake glow info
  const brakers = sc.cars.filter((c) => c.brake > 0.02);

  for (let py = 0; py < H; py++) {
    for (let px = 0; px < W; px++) {
      const idx = py * W + px;
      const u = ((px + 0.5) / W * 2 - 1) * th * ASPECT, v = (1 - (py + 0.5) / H * 2) * th;
      let dx = fx + rx * u + ux * v, dy = fy + ry * u + uy * v, dz = fz + rz * u + uz * v;
      { const l = Math.sqrt(dx * dx + dy * dy + dz * dz); dx /= l; dy /= l; dz /= l; }
      const tG = dy < -1e-4 ? -oy / dy : 1e9;
      const tLim = Math.min(tG, 400);
      const n = gather(ox, oy, oz, dx, dy, dz, tLim);
      let hit = -1, tHit = 1e9;
      if (n > 0) {
        let t0 = 1e9, t1 = 0;
        for (let j = 0; j < n; j++) { if (candT0[j] < t0) t0 = candT0[j]; if (candT1[j] > t1) t1 = candT1[j]; }
        let tt = Math.max(t0, 0.05); t1 = Math.min(t1, tLim);
        for (let i = 0; i < 110 && tt < t1; i++) {
          const x = ox + dx * tt, y = oy + dy * tt, z = oz + dz * tt;
          let d = 1e9, best = -1;
          for (let j = 0; j < n; j++) {
            if (tt > candT1[j] + 0.1) continue;
            const vv = objSDF(OBJS[cand[j]], x, y, z, false);
            if (vv < d) { d = vv; best = cand[j]; }
          }
          if (d < 0.0015 * tt + 0.002) { hit = best; tHit = tt; break; }
          tt += d * 0.85;
        }
      }
      let r, g, b, er = 0, eg = 0, eb = 0, id, dep;
      const bay = BAYER[(py & 7) * 8 + (px & 7)];
      if (hit >= 0) {
        const o = OBJS[hit];
        const x = ox + dx * tHit, y = oy + dy * tHit, z = oz + dz * tHit;
        // normal
        const e = 0.004 + tHit * 0.0004;
        const a1 = objSDF(o, x + e, y - e, z - e, false), a2 = objSDF(o, x - e, y - e, z + e, false);
        const a3 = objSDF(o, x - e, y + e, z - e, false), a4 = objSDF(o, x + e, y + e, z + e, false);
        let nx = a1 - a2 - a3 + a4, ny = -a1 - a2 + a3 + a4, nz = -a1 + a2 - a3 + a4;
        { const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l; }
        objSDF(o, x, y, z, true);
        const mat = MAT;
        let base, spec = 0, emis = 0, rimK = 1;
        switch (mat) {
          case 2: base = o.col; spec = 1; break;
          case 3: base = PAL.glass; spec = 1.4; if (Math.abs(LXo + LYo * 1.3 - 1.0) < 0.12) base = [150, 132, 128]; break;
          case 4: { // tyre with rotating hub
            const rr = Math.sqrt(LXo * LXo + LYo * LYo);
            const hubFace = Math.abs(LZo) > 0.85;
            if (hubFace && rr < 0.2) {
              const ang = Math.atan2(LYo, (Math.abs(LXo) - 1.1)) + o.roll * (LXo > 0 ? 1 : 1);
              base = (Math.cos(ang * 3) > 0.3) ? PAL.hub : [150, 136, 118];
            } else base = PAL.tire;
            rimK = 0.3; break;
          }
          case 6: base = PAL.head; emis = 0.35; break;
          case 7: base = o.brake > 0.05 ? PAL.brake : [120, 38, 28]; emis = o.brake * 3.0; break;
          case 8: base = [255, 248, 232]; break;
          case 9: base = PAL.ink; spec = 2; break;
          case 10: base = PAL.trunk; break;
          case 11: base = (o.k % 3 === 0) ? PAL.leaf2 : PAL.leaf; break;
          case 12: base = PAL.pole; break;
          case 13: base = [255, 230, 170]; emis = 1.0; break;
          default: base = o.col || PAL.ink;
        }
        const ndl = nx * SUN[0] + ny * SUN[1] + nz * SUN[2];
        let shad = ndl > 0 ? softShadow(x + nx * 0.02, y + ny * 0.02, z + nz * 0.02) : 0;
        const ao = aoAt(x, y, z, nx, ny, nz);
        const L = 0.8 * Math.max(ndl, 0) * shad + 0.34 * (0.55 + 0.45 * ny) * ao - (1 - ao) * 0.15;
        const lv = L + (bay - 0.5) * 0.16;
        let band = lv < 0.3 ? 0 : lv < 0.6 ? 1 : 2;
        if (mat === 8) band = Math.max(band, 1) + (lv > 0.4 ? 1 : 0) > 2 ? 2 : Math.max(band, 1) + (lv > 0.4 ? 1 : 0);
        ramp(base, band, tmpC);
        r = tmpC[0]; g = tmpC[1]; b = tmpC[2];
        // specular glint
        if (spec > 0 && shad > 0.5) {
          let hx = SUN[0] - dx, hy = SUN[1] - dy, hz = SUN[2] - dz; const hl = Math.hypot(hx, hy, hz); hx /= hl; hy /= hl; hz /= hl;
          const sp = Math.pow(Math.max(nx * hx + ny * hy + nz * hz, 0), 70) * spec;
          if (sp > 0.45) { r = PAL.paper[0]; g = PAL.paper[1]; b = PAL.paper[2]; }
        }
        // rim light (thin, warm) on silhouettes
        const fres = 1 - Math.max(-(nx * dx + ny * dy + nz * dz), 0);
        if (fres > 0.8 && ny > -0.3 && rimK > 0.5 && (nx * SUN[0] + nz * SUN[2]) > -0.2) {
          r = mix(r, 255, 0.45); g = mix(g, 226, 0.45); b = mix(b, 170, 0.45);
        }
        if (emis > 0) {
          const ec = mat === 7 ? PAL.brake : base;
          r = mix(r, ec[0], Math.min(emis, 1)); g = mix(g, ec[1], Math.min(emis, 1)); b = mix(b, ec[2], Math.min(emis, 1));
          er = ec[0] / 255 * emis; eg = ec[1] / 255 * emis; eb = ec[2] / 255 * emis;
        }
        id = 2 + hit; dep = tHit;
      } else if (tG < 1e8) {
        const x = ox + dx * tG, z = oz + dz * tG;
        const sub = groundMaterial(x, z, baseC, bay);
        let ny = 1, nx = 0, nz = 0;
        if (sub === 3) { // fake raised curb bevel
          const rr = Math.sqrt(x * x + z * z); const k = clamp((Math.abs(rr - R) - 3.25) / 0.25, -1, 1);
          const s = Math.sign(rr - R); nx = (x / rr) * k * s * 0.5; nz = (z / rr) * k * s * 0.5; ny = 1;
          const l = Math.hypot(nx, ny, nz); nx /= l; ny /= l; nz /= l;
        }
        const shad = softShadow(x, 0.01, z);
        const ao = aoAt(x, 0, z, 0, 1, 0);
        const ndl = nx * SUN[0] + ny * SUN[1] + nz * SUN[2];
        const L = 0.95 * ndl * shad + 0.38 * ao + 0.05 - (1 - ao) * 0.25;
        const lv = L + (bay - 0.5) * 0.14;
        const band = lv < 0.42 ? 0 : lv < 0.62 ? 1 : 2;
        ramp(baseC, band, tmpC);
        r = tmpC[0]; g = tmpC[1]; b = tmpC[2];
        // the jam itself, shown as a warm red stain on the road that travels with it
        if (sub === 1 && JAM.show > 0.01) {
          const sp = Math.atan2(z, x) * R;
          let rr = (sp - JAM.c - 2) % 230; if (rr < -115) rr += 230; if (rr > 115) rr -= 230;
          const k = JAM.show * JAM.d * Math.exp(-(rr * rr) / 220);
          const kq = Math.floor(k * 3 + bay) / 3;
          if (kq > 0) { r = mix(r, 222, kq * 0.75); g = mix(g, 60, kq * 0.75); b = mix(b, 36, kq * 0.75); }
        }
        // brake-light glow pooled on the road behind braking cars
        for (let k = 0; k < brakers.length; k++) {
          const c = brakers[k];
          const ddx = x - c.x, ddz = z - c.z;
          const lx = ddx * c.fx + ddz * c.fz, lz = -ddx * c.fz + ddz * c.fx;
          const bx2 = lx + 2.6;
          const gl = c.brake * Math.exp(-(bx2 * bx2) / 3.0 - (lz * lz) / 2.0);
          if (gl > 0.02) {
            const gq = Math.floor(gl * 4 + bay) / 4;
            r = mix(r, 255, gq * 0.55); g = mix(g, 70, gq * 0.45); b = mix(b, 40, gq * 0.45);
          }
        }
        id = sub === 3 ? 1 : 0; dep = tG;
        if (sub === 3) id = 1;
      } else {
        er = sky(dx, dy, dz, px, py, tmpC);
        eg = er * 0.85; eb = er * 0.6;
        r = tmpC[0]; g = tmpC[1]; b = tmpC[2];
        id = -1; dep = 1e9;
      }
      // distance fog (stepped with dither so it stays pixel-art)
      if (dep < 1e8) {
        let f = clamp((dep - 70) / 330, 0, 1);
        f = Math.floor(f * 6 + bay) / 6 * 0.85;
        r = mix(r, PAL.fog[0], f); g = mix(g, PAL.fog[1], f); b = mix(b, PAL.fog[2], f);
      }
      colR[idx] = r; colG[idx] = g; colB[idx] = b;
      emR[idx] = er; emG[idx] = eg; emB[idx] = eb;
      depth[idx] = dep; idBuf[idx] = id;
    }
  }
  post(sc, cam, { fx, fy, fz, rx, ry, rz, ux, uy, uz, th });
  return out;
}

// ---------------- post: outline, particles, bloom, grade ----------------
const smallW = 90, smallH = 160;
const bl1 = new Float32Array(smallW * smallH * 3), bl2 = new Float32Array(smallW * smallH * 3);

function project(cam, B, x, y, z) {
  const vx = x - cam.px, vy = y - cam.py, vz = z - cam.pz;
  const zc = vx * B.fx + vy * B.fy + vz * B.fz;
  if (zc < 0.1) return null;
  const xc = vx * B.rx + vy * B.ry + vz * B.rz, yc = vx * B.ux + vy * B.uy + vz * B.uz;
  const sx = (xc / zc / (B.th * ASPECT) + 1) * 0.5 * W, sy = (1 - yc / zc / B.th) * 0.5 * H;
  return { sx, sy, z: zc };
}

const EXCL = ['.###.', '.###.', '.###.', '.###.', '..#..', '..#..', '.....', '.###.', '.###.'];

function post(sc, cam, B) {
  const t = sc.t;
  // 1) one-pixel ink outline where object/depth changes (drawn on the nearer pixel)
  const outl = new Uint8Array(NPIX);
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
    const i = y * W + x, id = idBuf[i];
    if (id < 1) continue;
    const d = depth[i];
    const nb = [i - 1, i + 1, i - W, i + W];
    for (let k = 0; k < 4; k++) {
      const j = nb[k];
      if ((idBuf[j] !== id && depth[j] > d * 1.02) || (idBuf[j] === id && id >= 2 && depth[j] > d * 1.12 + 0.15)) { outl[i] = 1; break; }
    }
  }
  for (let i = 0; i < NPIX; i++) if (outl[i]) {
    const fog = clamp((depth[i] - 70) / 330, 0, 1) * 0.8;
    const k = 0.78 * (1 - fog);
    colR[i] = mix(colR[i], PAL.ink[0], k); colG[i] = mix(colG[i], PAL.ink[1], k); colB[i] = mix(colB[i], PAL.ink[2], k);
  }

  // 2) particles: hero stop puffs + exclamation (depth tested), dust motes
  const hero = sc.cars.find((c) => c.hero);
  if (hero) {
    const u = t - T_HSTOP_IN;
    if (u > -0.1 && u < 1.6) {
      for (let k = 0; k < 6; k++) {
        const side = k % 2 ? 1 : -1, back = k < 2 ? -1.2 : k < 4 ? 1.1 : -1.8;
        const age = u - k * 0.04; if (age < 0) continue;
        const lx = back - age * 0.6 * Math.sign(back), lz = side * (0.9 + age * 0.9);
        const wx = hero.x + hero.fx * lx - hero.fz * lz, wz = hero.z + hero.fz * lx + hero.fx * lz;
        const p = project(cam, B, wx, 0.2 + age * 0.7, wz);
        if (!p) continue;
        const rad = Math.min(9, (0.12 + age * 0.3) / p.z * (H / (2 * B.th)));
        const alpha = 1 - age / 1.5;
        drawDisc(p.sx, p.sy, rad, p.z, alpha, PAL.paper);
      }
    }
    if (u > 0.0 && u < 1.5) {
      const p = project(cam, B, hero.x, 2.25 + 0.15 * Math.sin(u * 9) * Math.exp(-u * 3), hero.z);
      if (p) {
        const sz = clamp(Math.round(1.2 / p.z * (H / (2 * B.th)) / 9), 3, 4);
        const pop = u < 0.12 ? u / 0.12 : 1;
        if (pop > 0.5 && u < 1.4) drawGlyph(EXCL, Math.round(p.sx), Math.round(p.sy), sz);
      }
    }
  }
  // dust motes drifting in the low sun
  for (let k = 0; k < 70; k++) {
    const sp = 0.01 + hash(k * 3.3) * 0.02;
    let mx = (hash(k * 1.7) + t * sp + 0.03 * Math.sin(t * 0.8 + k)) % 1;
    let my = (hash(k * 9.1) - t * sp * 0.5 + 1000) % 1;
    const xi = Math.floor(mx * W), yi = Math.floor(my * H);
    const tw = 0.5 + 0.5 * Math.sin(t * (2 + hash(k) * 3) + k);
    if (tw < 0.35) continue;
    const i = yi * W + xi;
    colR[i] = mix(colR[i], 255, 0.55 * tw); colG[i] = mix(colG[i], 240, 0.55 * tw); colB[i] = mix(colB[i], 205, 0.55 * tw);
  }

  // 3) bloom: downsample emissive 4x, blur, add
  bl1.fill(0);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x; const e = emR[i] + emG[i] + emB[i]; if (e <= 0) continue;
    const j = ((y >> 2) * smallW + (x >> 2)) * 3;
    bl1[j] += emR[i] / 16; bl1[j + 1] += emG[i] / 16; bl1[j + 2] += emB[i] / 16;
  }
  const KW = [0.05, 0.09, 0.12, 0.15, 0.18, 0.15, 0.12, 0.09, 0.05];
  for (let pass = 0; pass < 2; pass++) {
    bl2.fill(0);
    for (let y = 0; y < smallH; y++) for (let x = 0; x < smallW; x++) {
      let a = 0, bb = 0, c = 0;
      for (let k = -4; k <= 4; k++) { const xx = clamp(x + k, 0, smallW - 1); const j = (y * smallW + xx) * 3; const w = KW[k + 4]; a += bl1[j] * w; bb += bl1[j + 1] * w; c += bl1[j + 2] * w; }
      const j = (y * smallW + x) * 3; bl2[j] = a; bl2[j + 1] = bb; bl2[j + 2] = c;
    }
    bl1.fill(0);
    for (let y = 0; y < smallH; y++) for (let x = 0; x < smallW; x++) {
      let a = 0, bb = 0, c = 0;
      for (let k = -4; k <= 4; k++) { const yy = clamp(y + k, 0, smallH - 1); const j = (yy * smallW + x) * 3; const w = KW[k + 4]; a += bl2[j] * w; bb += bl2[j + 1] * w; c += bl2[j + 2] * w; }
      const j = (y * smallW + x) * 3; bl1[j] = a * 1.0; bl1[j + 1] = bb; bl1[j + 2] = c;
    }
  }

  // 4) grade + write out
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x;
    // bilinear bloom sample
    const sx = (x + 0.5) / 4 - 0.5, sy = (y + 0.5) / 4 - 0.5;
    const x0 = clamp(Math.floor(sx), 0, smallW - 1), y0 = clamp(Math.floor(sy), 0, smallH - 1);
    const x1 = Math.min(x0 + 1, smallW - 1), y1 = Math.min(y0 + 1, smallH - 1);
    const ax = clamp(sx - x0, 0, 1), ay = clamp(sy - y0, 0, 1);
    const j00 = (y0 * smallW + x0) * 3, j10 = (y0 * smallW + x1) * 3, j01 = (y1 * smallW + x0) * 3, j11 = (y1 * smallW + x1) * 3;
    const BL = 2600;
    const br = mix(mix(bl1[j00], bl1[j10], ax), mix(bl1[j01], bl1[j11], ax), ay) * BL;
    const bg = mix(mix(bl1[j00 + 1], bl1[j10 + 1], ax), mix(bl1[j01 + 1], bl1[j11 + 1], ax), ay) * BL;
    const bb = mix(mix(bl1[j00 + 2], bl1[j10 + 2], ax), mix(bl1[j01 + 2], bl1[j11 + 2], ax), ay) * BL;
    let r = colR[i] + br, g = colG[i] + bg, b = colB[i] + bb;
    // grade toward amber: warm the mids, keep shadows warm-dark, highlights paper
    const lum = (r * 0.3 + g * 0.59 + b * 0.11) / 255;
    r = mix(r, lum * 255 * 1.12, 0.12); g = mix(g, lum * 255 * 0.95, 0.12); b = mix(b, lum * 255 * 0.72, 0.12);
    r = r * 1.03 + 4; g = g * 1.0 + 1; b = b * 0.94;
    // soft vignette
    const vx = (x / W - 0.5), vy = (y / H - 0.5);
    const vg = 1 - 0.28 * (vx * vx + vy * vy) * 2.2;
    r *= vg; g *= vg; b *= vg;
    // keep blacks warm
    if (b > g) b = g; if (g > r) g = r * 0.99 + g * 0.01;
    out[i * 4] = r; out[i * 4 + 1] = g; out[i * 4 + 2] = b; out[i * 4 + 3] = 255;
  }
}

function drawDisc(cx, cy, rad, z, alpha, col) {
  const r0 = Math.ceil(rad);
  for (let y = -r0; y <= r0; y++) for (let x = -r0; x <= r0; x++) {
    const xx = Math.round(cx) + x, yy = Math.round(cy) + y;
    if (xx < 0 || yy < 0 || xx >= W || yy >= H) continue;
    if (x * x + y * y > rad * rad) continue;
    const i = yy * W + xx;
    if (depth[i] < z - 0.5) continue;
    if (BAYER[(yy & 7) * 8 + (xx & 7)] > alpha) continue;
    const edge = x * x + y * y > (rad - 1.2) * (rad - 1.2) && y > 0;
    const c = edge ? [228, 196, 160] : col;
    colR[i] = c[0]; colG[i] = c[1]; colB[i] = c[2];
  }
}

function drawGlyph(g, cx, cy, s) {
  const gw = g[0].length, gh = g.length;
  const x0 = cx - Math.floor((gw * s) / 2), y0 = cy - gh * s;
  // ink outline first
  for (let pass = 0; pass < 2; pass++)
    for (let gy = 0; gy < gh; gy++) for (let gx = 0; gx < gw; gx++) {
      if (g[gy][gx] !== '#') continue;
      for (let yy = 0; yy < s; yy++) for (let xx = 0; xx < s; xx++) {
        const X = x0 + gx * s + xx, Y = y0 + gy * s + yy;
        const pts = pass === 0 ? [[X - 1, Y], [X + 1, Y], [X, Y - 1], [X, Y + 1]] : [[X, Y]];
        for (const [a, b] of pts) {
          if (a < 0 || b < 0 || a >= W || b >= H) continue;
          const i = b * W + a; const c = pass === 0 ? PAL.ink : [255, 236, 190];
          colR[i] = c[0]; colG[i] = c[1]; colB[i] = c[2];
          if (pass === 1) { emR[i] = 0; }
        }
      }
    }
}

module.exports = { renderFrame, W, H };
