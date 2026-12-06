// Tiny SDF pixel-art renderer. Frame = pure function of time.
'use strict';
const W = 360, H = 640;

// ---------- math helpers ----------
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
const mix = (a, b, t) => a + (b - a) * t;
const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const ease = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const easeIO = (t) => { t = clamp(t, 0, 1); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
const easeOut = (t) => { t = clamp(t, 0, 1); return 1 - Math.pow(1 - t, 3); };
const easeIn = (t) => { t = clamp(t, 0, 1); return t * t * t; };
function hash1(n) { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453123; return s - Math.floor(s); }
function hash2(a, b) { const s = Math.sin(a * 127.1 + b * 311.7 + 74.7) * 43758.5453123; return s - Math.floor(s); }
function hash3(a, b, c) { const s = Math.sin(a * 127.1 + b * 311.7 + c * 191.3 + 13.1) * 43758.5453123; return s - Math.floor(s); }
function vnoise1(x) { const i = Math.floor(x), f = x - i; const u = f * f * (3 - 2 * f); return mix(hash1(i), hash1(i + 1), u); }
function vnoise2(x, y) {
  const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
  return mix(mix(hash2(ix, iy), hash2(ix + 1, iy), ux), mix(hash2(ix, iy + 1), hash2(ix + 1, iy + 1), ux), uy);
}
const v3 = (x, y, z) => [x, y, z];
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const len = (a) => Math.sqrt(a[0] * a[0] + a[1] * a[1] + a[2] * a[2]);
const norm = (a) => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const lerp3 = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];

const BAYER = (() => {
  const m = [
    [0, 32, 8, 40, 2, 34, 10, 42], [48, 16, 56, 24, 50, 18, 58, 26], [12, 44, 4, 36, 14, 46, 6, 38],
    [60, 28, 52, 20, 62, 30, 54, 22], [3, 35, 11, 43, 1, 33, 9, 41], [51, 19, 59, 27, 49, 17, 57, 25],
    [15, 47, 7, 39, 13, 45, 5, 37], [63, 31, 55, 23, 61, 29, 53, 21]];
  const a = new Float32Array(64);
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) a[y * 8 + x] = (m[y][x] + 0.5) / 64;
  return a;
})();
const bayer = (x, y) => BAYER[((y & 7) << 3) | (x & 7)];

const hex = (h) => [parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255];

// ---------- primitive list ----------
const STRIDE = 20;
const MAXP = 400;
const P = new Float64Array(MAXP * STRIDE);
let NP = 0;
const BASES = new Float64Array(32 * 9);
let NB = 0;
const T_SPH = 1, T_CAP = 2, T_RCONE = 3, T_ELL = 4, T_RBOX = 5, T_TOR = 6;

function resetPrims() { NP = 0; NB = 0; }
function addBasis(X, Y, Z) { const o = NB * 9; BASES.set([...X, ...Y, ...Z], o); return NB++; }
function pushPrim(type, mat, obj, a, b, r1, r2, basis, k, bc, br, tag) {
  const o = NP * STRIDE;
  P[o] = type; P[o + 1] = mat; P[o + 2] = a[0]; P[o + 3] = a[1]; P[o + 4] = a[2];
  P[o + 5] = b ? b[0] : 0; P[o + 6] = b ? b[1] : 0; P[o + 7] = b ? b[2] : 0;
  P[o + 8] = r1; P[o + 9] = r2; P[o + 10] = basis; P[o + 11] = bc[0]; P[o + 12] = bc[1]; P[o + 13] = bc[2];
  P[o + 14] = br; P[o + 15] = k; P[o + 16] = obj; P[o + 17] = tag || 0;
  return NP++;
}
const sphere = (mat, obj, c, r, k, tag) => pushPrim(T_SPH, mat, obj, c, null, r, 0, 0, k, c, r, tag);
const capsule = (mat, obj, a, b, r, k, tag) => pushPrim(T_CAP, mat, obj, a, b, r, 0, 0, k, lerp3(a, b, 0.5), len(sub(b, a)) / 2 + r, tag);
const rcone = (mat, obj, a, b, r1, r2, k, tag) => pushPrim(T_RCONE, mat, obj, a, b, r1, r2, 0, k, lerp3(a, b, 0.5), len(sub(b, a)) / 2 + Math.max(r1, r2), tag);
const ellipsoid = (mat, obj, c, radii, basis, k, tag) => pushPrim(T_ELL, mat, obj, c, radii, 0, 0, basis, k, c, Math.max(...radii), tag);
const rbox = (mat, obj, c, half, r, basis, k, tag) => pushPrim(T_RBOX, mat, obj, c, half, r, 0, basis, k, c, len(half) + r, tag);
const torus = (mat, obj, c, R, r, basis, k, tag) => pushPrim(T_TOR, mat, obj, c, null, R, r, basis, k, c, R + r, tag);

function smin(a, b, k) {
  if (k <= 0) return a < b ? a : b;
  const h = clamp(0.5 + 0.5 * (b - a) / k, 0, 1);
  return mix(b, a, h) - k * h * (1 - h);
}

let LAST = -1; // nearest prim index of last map() call
function evalPrim(o, x, y, z) {
  const t = P[o];
  if (t === T_SPH) {
    return Math.sqrt((x - P[o + 2]) * (x - P[o + 2]) + (y - P[o + 3]) * (y - P[o + 3]) + (z - P[o + 4]) * (z - P[o + 4])) - P[o + 8];
  } else if (t === T_CAP || t === T_RCONE) {
    const ax = P[o + 2], ay = P[o + 3], az = P[o + 4];
    const bax = P[o + 5] - ax, bay = P[o + 6] - ay, baz = P[o + 7] - az;
    const pax = x - ax, pay = y - ay, paz = z - az;
    if (t === T_CAP) {
      const h = clamp((pax * bax + pay * bay + paz * baz) / (bax * bax + bay * bay + baz * baz), 0, 1);
      return Math.sqrt((pax - bax * h) * (pax - bax * h) + (pay - bay * h) * (pay - bay * h) + (paz - baz * h) * (paz - baz * h)) - P[o + 8];
    }
    // round cone (iq)
    const r1 = P[o + 8], r2 = P[o + 9];
    const l2 = bax * bax + bay * bay + baz * baz;
    const rr = r1 - r2, a2 = l2 - rr * rr, il2 = 1 / l2;
    const yy = pax * bax + pay * bay + paz * baz;
    const zz = yy - l2;
    const qx = pax * l2 - bax * yy, qy = pay * l2 - bay * yy, qz = paz * l2 - baz * yy;
    const x2 = qx * qx + qy * qy + qz * qz;
    const y2 = yy * yy * l2, z2 = zz * zz * l2;
    const k = Math.sign(rr) * rr * rr * x2;
    if (Math.sign(zz) * a2 * z2 > k) return Math.sqrt(x2 + z2) * il2 - r2;
    if (Math.sign(yy) * a2 * y2 < k) return Math.sqrt(x2 + y2) * il2 - r1;
    return (Math.sqrt(x2 * a2 * il2) + yy * rr) * il2 - r1;
  } else {
    const bo = P[o + 10] * 9;
    const px = x - P[o + 2], py = y - P[o + 3], pz = z - P[o + 4];
    const lx = px * BASES[bo] + py * BASES[bo + 1] + pz * BASES[bo + 2];
    const ly = px * BASES[bo + 3] + py * BASES[bo + 4] + pz * BASES[bo + 5];
    const lz = px * BASES[bo + 6] + py * BASES[bo + 7] + pz * BASES[bo + 8];
    if (t === T_ELL) {
      const rx = P[o + 5], ry = P[o + 6], rz = P[o + 7];
      const k0 = Math.hypot(lx / rx, ly / ry, lz / rz);
      const k1 = Math.hypot(lx / (rx * rx), ly / (ry * ry), lz / (rz * rz));
      return k1 > 1e-9 ? k0 * (k0 - 1) / k1 : -Math.min(rx, ry, rz);
    } else if (t === T_RBOX) {
      const r = P[o + 8];
      const qx = Math.abs(lx) - P[o + 5] + r, qy = Math.abs(ly) - P[o + 6] + r, qz = Math.abs(lz) - P[o + 7] + r;
      return Math.hypot(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qy, qz), 0) - r;
    } else {
      const qx = Math.sqrt(lx * lx + ly * ly) - P[o + 8];
      return Math.sqrt(qx * qx + lz * lz) - P[o + 9];
    }
  }
}

const ACT_ALL = new Int32Array(MAXP), ACT_TILE = new Int32Array(MAXP);
let ACT = ACT_ALL, NACT = 0, NALL = 0, NTILE = 0;
function useAll() { ACT = ACT_ALL; NACT = NALL; }
function useTile() { ACT = ACT_TILE; NACT = NTILE; }
function mapPrims(x, y, z) {
  let d = 1e9, bd = 1e9, best = -1;
  for (let ii = 0; ii < NACT; ii++) {
    const i = ACT[ii];
    const o = i * STRIDE;
    const lb = Math.sqrt((x - P[o + 11]) * (x - P[o + 11]) + (y - P[o + 12]) * (y - P[o + 12]) + (z - P[o + 13]) * (z - P[o + 13])) - P[o + 14];
    if (lb - P[o + 15] * 0.3 > d) continue;
    const di = evalPrim(o, x, y, z);
    if (di < bd) { bd = di; best = i; }
    d = smin(d, di, P[o + 15]);
  }
  LAST = best;
  return d;
}

// ---------- camera ----------
const cam = { pos: [0, 0, 10], fwd: [0, 0, -1], right: [1, 0, 0], up: [0, 1, 0], th: 0.5, focal: 1 };
function setCamera(pos, target, fovDeg, roll = 0, upHint = [0, 1, 0]) {
  cam.pos = pos;
  cam.fwd = norm(sub(target, pos));
  let r = norm(cross(cam.fwd, upHint));
  let u = cross(r, cam.fwd);
  if (roll) { const c = Math.cos(roll), s = Math.sin(roll); const r2 = add(mul(r, c), mul(u, s)); u = add(mul(u, c), mul(r, -s)); r = r2; }
  cam.right = r; cam.up = u;
  cam.th = Math.tan((fovDeg * Math.PI) / 360); // vertical half
  cam.focal = H / 2 / cam.th; // px per unit at z=1
}
let PX = 0, PY = 0, PZ = 0;
function project(p) {
  const dx = p[0] - cam.pos[0], dy = p[1] - cam.pos[1], dz = p[2] - cam.pos[2];
  PZ = dx * cam.fwd[0] + dy * cam.fwd[1] + dz * cam.fwd[2];
  const sx = dx * cam.right[0] + dy * cam.right[1] + dz * cam.right[2];
  const sy = dx * cam.up[0] + dy * cam.up[1] + dz * cam.up[2];
  PX = W / 2 + (sx / PZ) * cam.focal;
  PY = H / 2 - (sy / PZ) * cam.focal;
  return PZ > 0.01;
}

// ---------- buffers ----------
const COL = new Float32Array(W * H * 3);
const ZB = new Float32Array(W * H);
const OBJ = new Int16Array(W * H);
const NRM = new Float32Array(W * H * 3);

function plot(i, r, g, b, a) {
  const j = i * 3;
  if (a >= 1) { COL[j] = r; COL[j + 1] = g; COL[j + 2] = b; }
  else { COL[j] += (r - COL[j]) * a; COL[j + 1] += (g - COL[j + 1]) * a; COL[j + 2] += (b - COL[j + 2]) * a; }
}

// ---------- lighting config (set per scene) ----------
const light = {
  dir: norm([-0.5, 0.7, -0.5]), // towards light
  key: [1.0, 0.86, 0.6], sky: [0.55, 0.42, 0.28], fog: [0.9, 0.6, 0.3], fogD: 0.0,
  rimDir: null, shadowK: 10, aoOn: true,
};

// material: ramp of 3 shades (dark, mid, light), rim colour, spec flag, emissive
const MATS = [];
function defMat(id, shades, opts = {}) {
  MATS[id] = { s: shades.map(hex), rim: hex(opts.rim || '#fff0c8'), spec: opts.spec || 0, shin: opts.shin || 40, emit: opts.emit || 0, rimAmt: opts.rimAmt ?? 1 };
}

function softShadow(map, ox, oy, oz, lx, ly, lz, tmin, tmax, k) {
  let res = 1, t = tmin;
  for (let i = 0; i < 28 && t < tmax; i++) {
    const h = map(ox + lx * t, oy + ly * t, oz + lz * t);
    if (h < 0.0008) return 0;
    res = Math.min(res, (k * h) / t);
    t += clamp(h, 0.03, 0.8);
  }
  return clamp(res, 0, 1);
}
function calcAO(map, px, py, pz, nx, ny, nz, s) {
  let occ = 0, sca = 1;
  for (let i = 1; i <= 3; i++) {
    const h = s * i;
    const d = map(px + nx * h, py + ny * h, pz + nz * h);
    occ += (h - d) * sca; sca *= 0.6;
  }
  return clamp(1 - (1.6 * occ) / s, 0, 1);
}

// Scene interface:
//  scene.map(x,y,z) -> distance (sets LAST via mapPrims or scene.lastMat)
//  scene.matAt(x,y,z, nx,ny,nz) -> {mat, shades override?}  returns material id; may set scene.tint
//  scene.bounds: [{c:[..], r}]
//  scene.background(dx,dy,dz,px,py) -> [r,g,b]
//  scene.aoScale
const tmpC = [0, 0, 0];
function renderSDF(scene) {
  const map = scene.map;
  const L = light.dir;
  const bounds = scene.bounds;
  const maxSteps = scene.maxSteps || 110;
  const eps = scene.eps || 0.0012;
  const fwd = cam.fwd, rt = cam.right, up = cam.up, cp = cam.pos;
  const th = cam.th, asp = W / H;
  const usePrims = map === mapPrims;
  NALL = NP; for (let i = 0; i < NP; i++) ACT_ALL[i] = i; ACT = ACT_ALL; NACT = NP;
  const TS = 8;
  for (let ty = 0; ty < H; ty += TS) for (let tx = 0; tx < W; tx += TS) {
   if (usePrims) {
    // cone through tile
    const cu = ((tx + TS / 2) / W * 2 - 1) * th * asp, cv = (1 - (ty + TS / 2) / H * 2) * th;
    let ax = fwd[0] + rt[0] * cu + up[0] * cv, ay = fwd[1] + rt[1] * cu + up[1] * cv, az = fwd[2] + rt[2] * cu + up[2] * cv;
    const al = 1 / Math.sqrt(ax * ax + ay * ay + az * az); ax *= al; ay *= al; az *= al;
    const ku = (TS / W * 2) * th * asp * 0.75, kv = (TS / H * 2) * th * 0.75;
    const coneTan = Math.sqrt(ku * ku + kv * kv) * al * 1.05;
    NTILE = 0;
    for (let k = 0; k < NP; k++) {
      const o = k * STRIDE;
      const cx = P[o + 11] - cp[0], cy = P[o + 12] - cp[1], cz = P[o + 13] - cp[2];
      const along = cx * ax + cy * ay + cz * az;
      const r = P[o + 14] + P[o + 15] + 0.05;
      const dd = Math.sqrt(cx * cx + cy * cy + cz * cz);
      if (dd < r) { ACT_TILE[NTILE++] = k; continue; }
      if (along < -r) continue;
      const perp = Math.sqrt(Math.max(0, dd * dd - along * along));
      if (perp - Math.max(along, 0) * coneTan > r * Math.sqrt(1 + coneTan * coneTan)) continue;
      ACT_TILE[NTILE++] = k;
    }
    useTile();
   }
   for (let py = ty; py < ty + TS; py++) {
    for (let px = tx; px < tx + TS; px++) {
      const i = py * W + px;
      const u = ((px + 0.5) / W * 2 - 1) * th * asp;
      const v = (1 - (py + 0.5) / H * 2) * th;
      let dx = fwd[0] + rt[0] * u + up[0] * v, dy = fwd[1] + rt[1] * u + up[1] * v, dz = fwd[2] + rt[2] * u + up[2] * v;
      const il = 1 / Math.sqrt(dx * dx + dy * dy + dz * dz); dx *= il; dy *= il; dz *= il;
      // bounds
      let t0 = 1e9, t1 = -1;
      for (let b = 0; b < bounds.length; b++) {
        const c = bounds[b].c, r = bounds[b].r;
        const ox = cp[0] - c[0], oy = cp[1] - c[1], oz = cp[2] - c[2];
        const bb = ox * dx + oy * dy + oz * dz;
        const cc = ox * ox + oy * oy + oz * oz - r * r;
        const disc = bb * bb - cc;
        if (disc > 0) {
          const s = Math.sqrt(disc);
          const a0 = -bb - s, a1 = -bb + s;
          if (a1 > 0) { if (a0 < t0) t0 = a0; if (a1 > t1) t1 = a1; }
        }
      }
      let hit = false, t = Math.max(t0, 0.01);
      if (t1 > 0) {
        for (let s = 0; s < maxSteps; s++) {
          const d = map(cp[0] + dx * t, cp[1] + dy * t, cp[2] + dz * t);
          if (d < eps * t) { hit = true; break; }
          t += d * 0.9;
          if (t > t1) break;
        }
      }
      if (!hit) {
        const bg = scene.background(dx, dy, dz, px, py);
        COL[i * 3] = bg[0]; COL[i * 3 + 1] = bg[1]; COL[i * 3 + 2] = bg[2];
        ZB[i] = 1e9; OBJ[i] = 0;
        continue;
      }
      const hx = cp[0] + dx * t, hy = cp[1] + dy * t, hz = cp[2] + dz * t;
      // normal (tetrahedron)
      const e = 0.0015 * Math.max(1, t * 0.15);
      const a = map(hx + e, hy - e, hz - e), b2 = map(hx - e, hy - e, hz + e), c2 = map(hx - e, hy + e, hz - e), d2 = map(hx + e, hy + e, hz + e);
      let nx = a - b2 - c2 + d2, ny = -a - b2 + c2 + d2, nz = -a + b2 - c2 + d2;
      const nl = 1 / (Math.sqrt(nx * nx + ny * ny + nz * nz) || 1); nx *= nl; ny *= nl; nz *= nl;
      map(hx, hy, hz);
      const info = scene.matAt(hx, hy, hz, nx, ny, nz, t);
      const m = MATS[info.mat];
      ZB[i] = t * (dx * fwd[0] + dy * fwd[1] + dz * fwd[2]);
      OBJ[i] = info.obj || 1;
      NRM[i * 3] = nx; NRM[i * 3 + 1] = ny; NRM[i * 3 + 2] = nz;
      // light
      const ndl = nx * L[0] + ny * L[1] + nz * L[2];
      let sh = 0;
      if (usePrims) useAll();
      if (ndl > 0) sh = scene.noShadow ? 1 : softShadow(map, hx + nx * 0.004 * t, hy + ny * 0.004 * t, hz + nz * 0.004 * t, L[0], L[1], L[2], 0.02, scene.shadowMax || 12, light.shadowK);
      const ao = light.aoOn ? calcAO(map, hx, hy, hz, nx, ny, nz, scene.aoScale || 0.15) : 1;
      const skyT = 0.55 + 0.45 * (nx * scene.skyUp[0] + ny * scene.skyUp[1] + nz * scene.skyUp[2]);
      let lum = Math.max(ndl, 0) * sh * 0.95 + skyT * 0.32 * ao - (1 - ao) * 0.15;
      lum += info.lumAdd || 0;
      const vq = lum + (bayer(px, py) - 0.5) * 0.18;
      const band = vq < 0.3 ? 0 : vq < 0.62 ? 1 : 2;
      const sh3 = info.shades || m.s;
      let r = sh3[band][0], g = sh3[band][1], bl = sh3[band][2];
      // key light tint on lit band
      if (band === 2) { r *= light.key[0] * 1.05; g *= light.key[1] * 1.05; bl *= light.key[2] * 1.05; }
      // rim
      const vdn = -(dx * nx + dy * ny + dz * nz);
      const fres = 1 - Math.max(0, vdn);
      const rd = light.rimDir || L;
      const rimF = fres * fres * fres * Math.max(0, nx * rd[0] + ny * rd[1] + nz * rd[2] + 0.3);
      if (rimF * m.rimAmt > 0.28 - (bayer(px, py) - 0.5) * 0.08) { r = m.rim[0]; g = m.rim[1]; bl = m.rim[2]; }
      // spec
      if (m.spec && sh > 0.3) {
        let hx2 = L[0] - dx, hy2 = L[1] - dy, hz2 = L[2] - dz; const hl = 1 / Math.sqrt(hx2 * hx2 + hy2 * hy2 + hz2 * hz2);
        const nh = (nx * hx2 + ny * hy2 + nz * hz2) * hl;
        if (Math.pow(Math.max(nh, 0), m.shin) * m.spec > 0.5) { r = 1.0; g = 0.96; bl = 0.86; }
      }
      if (m.emit || info.emit) { const em = info.emit ?? m.emit; r += em * 0.9; g += em * 0.65; bl += em * 0.25; }
      // fog
      if (usePrims) useTile();
      if (light.fogD > 0) {
        const f = 1 - Math.exp(-t * light.fogD);
        r = mix(r, light.fog[0], f); g = mix(g, light.fog[1], f); bl = mix(bl, light.fog[2], f);
      }
      COL[i * 3] = r; COL[i * 3 + 1] = g; COL[i * 3 + 2] = bl;
    }
   }
  }
  if (usePrims) useAll();
}

function fillBackground(scene) {
  const fwd = cam.fwd, rt = cam.right, up = cam.up, th = cam.th, asp = W / H;
  for (let py = 0; py < H; py++) for (let px = 0; px < W; px++) {
    const i = py * W + px;
    const u = ((px + 0.5) / W * 2 - 1) * th * asp, v = (1 - (py + 0.5) / H * 2) * th;
    let dx = fwd[0] + rt[0] * u + up[0] * v, dy = fwd[1] + rt[1] * u + up[1] * v, dz = fwd[2] + rt[2] * u + up[2] * v;
    const il = 1 / Math.sqrt(dx * dx + dy * dy + dz * dz);
    const bg = scene.background(dx * il, dy * il, dz * il, px, py);
    COL[i * 3] = bg[0]; COL[i * 3 + 1] = bg[1]; COL[i * 3 + 2] = bg[2]; ZB[i] = 1e9; OBJ[i] = 0;
  }
}

// outline: on the nearer object where depth/object changes
function outline(ink, thr = 0.08) {
  const out = new Uint8Array(W * H);
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
    const i = y * W + x; const o = OBJ[i]; if (!o) continue;
    const z = ZB[i];
    const tz = z * thr + 0.02;
    for (let q = 0; q < 4; q++) {
      const j = q === 0 ? i - 1 : q === 1 ? i + 1 : q === 2 ? i - W : i + W;
      if (OBJ[j] === 0 || ZB[j] - z > tz || (OBJ[j] !== o && ZB[j] > z)) { out[i] = 1; break; }
    }
  }
  for (let i = 0; i < W * H; i++) if (out[i]) { COL[i * 3] = ink[0]; COL[i * 3 + 1] = ink[1]; COL[i * 3 + 2] = ink[2]; }
}

// ---------- thread (line) drawing ----------
// shade(t, s, px,py) -> [r,g,b,a] ; s in [-1,1] across width
function drawSeg(a, b, radius, colr, opts = {}) {
  if (!project(a)) return; const ax = PX, ay = PY, az = PZ;
  if (!project(b)) return; const bx = PX, by = PY, bz = PZ;
  const minA = opts.minAlpha ?? 0.35;
  const steps = Math.max(1, Math.ceil(Math.max(Math.abs(bx - ax), Math.abs(by - ay))));
  if (steps > 4000) return;
  const horiz = Math.abs(bx - ax) > Math.abs(by - ay);
  for (let s = 0; s <= steps; s++) {
    const f = s / steps;
    const x = ax + (bx - ax) * f, y = ay + (by - ay) * f, z = az + (bz - az) * f;
    const wpx = (radius * cam.focal) / z;
    let r = colr[0], g = colr[1], bl = colr[2];
    if (opts.colorAt) { const c = opts.colorAt(f, x, y); r = c[0]; g = c[1]; bl = c[2]; }
    if (wpx < 0.75) {
      const ix = Math.round(x - 0.5), iy = Math.round(y - 0.5);
      if (ix < 0 || iy < 0 || ix >= W || iy >= H) continue;
      const i = iy * W + ix;
      if (z > ZB[i]) continue;
      const cov = Math.max(minA, wpx * 1.6) * (opts.alpha ?? 1);
      if (cov < bayer(ix, iy)) continue;
      plot(i, r, g, bl, 1);
      if (opts.writeZ) ZB[i] = z;
    } else {
      const ww = Math.ceil(wpx);
      for (let k = -ww; k <= ww; k++) {
        const sfrac = k / wpx; if (Math.abs(sfrac) > 1) continue;
        const ix = Math.round((horiz ? x : x + k) - 0.5), iy = Math.round((horiz ? y + k : y) - 0.5);
        if (ix < 0 || iy < 0 || ix >= W || iy >= H) continue;
        const i = iy * W + ix;
        if (z > ZB[i]) continue;
        // cylinder across-shading: 3 bands
        const sh = Math.sqrt(1 - sfrac * sfrac) * 0.6 + (-sfrac) * 0.4 + (bayer(ix, iy) - 0.5) * 0.2;
        const m = sh < 0.25 ? 0.6 : sh < 0.6 ? 0.85 : 1.08;
        if (opts.alpha !== undefined && opts.alpha < bayer(ix, iy)) continue;
        plot(i, r * m, g * m, bl * m, 1);
        if (opts.writeZ) { ZB[i] = z; OBJ[i] = opts.obj || 0; }
      }
    }
  }
}

// lit sphere impostor (for droplets in wide shots)
function drawBall(c, radius, shades, opts = {}) {
  if (!project(c)) return;
  const cx = PX, cy = PY, cz = PZ;
  const rp = (radius * cam.focal) / cz;
  const L = light.dir;
  if (rp < 0.7) {
    const ix = Math.round(cx - 0.5), iy = Math.round(cy - 0.5);
    if (ix < 0 || iy < 0 || ix >= W || iy >= H) return;
    const i = iy * W + ix; if (cz > ZB[i]) return;
    if (rp * 2.2 * (opts.alpha ?? 1) < bayer(ix + 3, iy + 5)) return;
    const s = opts.tiny || shades[2];
    plot(i, s[0], s[1], s[2], 1);
    return;
  }
  const x0 = Math.floor(cx - rp), x1 = Math.ceil(cx + rp), y0 = Math.floor(cy - rp), y1 = Math.ceil(cy + rp);
  for (let iy = Math.max(0, y0); iy <= Math.min(H - 1, y1); iy++) for (let ix = Math.max(0, x0); ix <= Math.min(W - 1, x1); ix++) {
    const ux = (ix + 0.5 - cx) / rp, uy = -(iy + 0.5 - cy) / rp;
    const q = ux * ux + uy * uy; if (q > 1) continue;
    const uz = Math.sqrt(1 - q);
    const i = iy * W + ix;
    const z = cz - uz * radius;
    if (z > ZB[i]) continue;
    // camera-space normal -> world
    const nx = cam.right[0] * ux + cam.up[0] * uy - cam.fwd[0] * uz;
    const ny = cam.right[1] * ux + cam.up[1] * uy - cam.fwd[1] * uz;
    const nz = cam.right[2] * ux + cam.up[2] * uy - cam.fwd[2] * uz;
    const ndl = nx * L[0] + ny * L[1] + nz * L[2];
    // glue is translucent: light wraps (back-lit glow on the far side)
    let lum = Math.max(0, ndl) * 0.7 + 0.25 + (opts.wrap || 0) * Math.max(0, -ndl) * 0.6;
    lum += (bayer(ix, iy) - 0.5) * 0.18;
    const band = lum < 0.33 ? 0 : lum < 0.66 ? 1 : 2;
    let col = shades[band];
    // spec glint
    const hx = L[0] - cam.fwd[0], hy = L[1] - cam.fwd[1], hz = L[2] - cam.fwd[2]; const hl = Math.sqrt(hx * hx + hy * hy + hz * hz);
    const nh = (nx * hx + ny * hy + nz * hz) / hl;
    if (nh > 0.94 - (rp < 3 ? 0.05 : 0)) col = [1, 0.97, 0.88];
    if (q > 0.82 && rp > 2.5) col = opts.edge || shades[0];
    plot(i, col[0], col[1], col[2], 1);
    ZB[i] = z; OBJ[i] = opts.obj || 0;
  }
}

// ---------- post ----------
function bloom(threshold = 0.78, strength = 0.6, tint = [1, 0.8, 0.5]) {
  const w = W >> 1, h = H >> 1;
  let a = new Float32Array(w * h * 3), b = new Float32Array(w * h * 3);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let r = 0, g = 0, bb = 0;
    for (let k = 0; k < 4; k++) {
      const i = ((y * 2 + (k >> 1)) * W + x * 2 + (k & 1)) * 3;
      const l = COL[i] * 0.3 + COL[i + 1] * 0.55 + COL[i + 2] * 0.15;
      const f = Math.max(0, l - threshold) / Math.max(l, 1e-3);
      r += COL[i] * f; g += COL[i + 1] * f; bb += COL[i + 2] * f;
    }
    const j = (y * w + x) * 3; a[j] = r / 4; a[j + 1] = g / 4; a[j + 2] = bb / 4;
  }
  const R = 5;
  for (let pass = 0; pass < 2; pass++) {
    for (let y = 0; y < h; y++) { // horizontal
      for (let c = 0; c < 3; c++) {
        let acc = 0;
        for (let x = -R; x <= R; x++) acc += a[(y * w + clamp(x, 0, w - 1)) * 3 + c];
        for (let x = 0; x < w; x++) {
          b[(y * w + x) * 3 + c] = acc / (2 * R + 1);
          acc += a[(y * w + Math.min(x + R + 1, w - 1)) * 3 + c] - a[(y * w + Math.max(x - R, 0)) * 3 + c];
        }
      }
    }
    for (let x = 0; x < w; x++) { // vertical
      for (let c = 0; c < 3; c++) {
        let acc = 0;
        for (let y = -R; y <= R; y++) acc += b[(clamp(y, 0, h - 1) * w + x) * 3 + c];
        for (let y = 0; y < h; y++) {
          a[(y * w + x) * 3 + c] = acc / (2 * R + 1);
          acc += b[(Math.min(y + R + 1, h - 1) * w + x) * 3 + c] - b[(Math.max(y - R, 0) * w + x) * 3 + c];
        }
      }
    }
  }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const j = ((y >> 1) * w + (x >> 1)) * 3, i = (y * W + x) * 3;
    COL[i] += a[j] * strength * tint[0] * 2; COL[i + 1] += a[j + 1] * strength * tint[1] * 2; COL[i + 2] += a[j + 2] * strength * tint[2] * 2;
  }
}

// grade toward one hue, warm dark shadows, paper highlights; ordered-dither posterize
const WARM_DARK = hex('#22140c'), PAPER = hex('#fff3dc');
function gradeTo(out, hue = [1.0, 0.72, 0.38], amt = 0.22) {
  const lv = 20;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = (y * W + x) * 3;
    let r = COL[i], g = COL[i + 1], b = COL[i + 2];
    const l = r * 0.3 + g * 0.55 + b * 0.15;
    // pull toward hue at same luminance
    r = mix(r, l * hue[0] * 1.25, amt); g = mix(g, l * hue[1] * 1.25, amt); b = mix(b, l * hue[2] * 1.25, amt);
    // soft clip
    r = r / (1 + Math.max(0, r - 1) * 0.8); g = g / (1 + Math.max(0, g - 1) * 0.8); b = b / (1 + Math.max(0, b - 1) * 0.8);
    r = clamp(r, 0, 1); g = clamp(g, 0, 1); b = clamp(b, 0, 1);
    // map black->warm dark, white->paper
    r = WARM_DARK[0] + r * (PAPER[0] - WARM_DARK[0]);
    g = WARM_DARK[1] + g * (PAPER[1] - WARM_DARK[1]);
    b = WARM_DARK[2] + b * (PAPER[2] - WARM_DARK[2]);
    const d = (bayer(x, y) - 0.5) / lv;
    const o = (y * W + x) * 4;
    out[o] = clamp(Math.round((r + d) * lv) / lv, 0, 1) * 255;
    out[o + 1] = clamp(Math.round((g + d) * lv) / lv, 0, 1) * 255;
    out[o + 2] = clamp(Math.round((b + d) * lv) / lv, 0, 1) * 255;
    out[o + 3] = 255;
  }
}

module.exports = {
  W, H, clamp, mix, sstep, ease, easeIO, easeOut, easeIn, hash1, hash2, hash3, vnoise1, vnoise2,
  v3, add, sub, mul, dot, cross, len, norm, lerp3, bayer, hex,
  resetPrims, addBasis, useAll, sphere, capsule, rcone, ellipsoid, rbox, torus, mapPrims, evalPrim, smin, P, STRIDE,
  get LAST() { return LAST; }, get NP() { return NP; },
  cam, setCamera, project, get PX() { return PX; }, get PY() { return PY; }, get PZ() { return PZ; },
  COL, ZB, OBJ, NRM, plot, light, defMat, MATS, renderSDF, fillBackground, outline, drawSeg, drawBall, bloom, gradeTo,
};
