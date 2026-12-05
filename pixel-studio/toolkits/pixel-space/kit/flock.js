// A baked flock for the pixel renderer (new kit file, 2026-11-13, Why Arcade "starlings"): load a seeded simulation baked to disk
// (Int16 positions, `hz` samples a second, metres), sample it at any film time, draw thousands of birds as oriented, flapping
// 3D silhouettes projected through a kit/sdf.js camera, find a bird's k nearest neighbours, and place hero birds for the SDF
// renderer. Pure and deterministic: a frame is a function of t. No clocks, no randomness (a hash for per-bird phase only).
//
//   const F = loadFlock(dirOrFileUrl)            // reads flock.bin + flock.json (see the film's tools/bake-flock.mjs)
//   F.at(t)                                      // -> { P, V } Float32Array(3N) positions (m) and velocities (m/s) at film time t (cached)
//   F.centroid(t), F.falconAt(t), F.nearest(t, i, k) -> [{ j, d }], F.frame(t, i) -> { pos, fwd, up, right, roll, speed }
//   drawFlock(fb, camera, F, t, opts)            // the cloud as silhouettes
//   ringBird(fb, camera, pos, opts)              // a soft ring of light round a bird
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { makeCamera } from "./sdf.js";

const { sqrt, sin, cos, atan2, floor, abs, min, max, PI } = Math;
const CACHE = new Map();
const hash01 = (i, s = 0) => { let h = Math.imul(i + 1, 374761393) ^ Math.imul(s + 7, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

export function loadFlock(dir) {
  const d = typeof dir === "string" && dir.startsWith("file:") ? fileURLToPath(dir) : dir;
  if (CACHE.has(d)) return CACHE.get(d);
  const meta = JSON.parse(fs.readFileSync(path.join(d, "flock.json"), "utf8"));
  const raw = fs.readFileSync(path.join(d, "flock.bin"));
  const q = new Int16Array(raw.buffer, raw.byteOffset, raw.byteLength / 2);
  const N = meta.N, HZ = meta.HZ, T0 = meta.T0 || 0, SC = 1 / meta.SCALE;
  const P = new Float32Array(3 * N), V = new Float32Array(3 * N), P2 = new Float32Array(3 * N);
  let lastKey = null;
  const sample = (t, out) => {
    const s = max(0, min(meta.STEPS - 1.001, (t - T0) * HZ)), s0 = floor(s), u = s - s0;
    const a = s0 * N * 3, b = (s0 + 1) * N * 3;
    for (let k = 0; k < 3 * N; k++) out[k] = (q[a + k] + (q[b + k] - q[a + k]) * u) * SC;
  };
  const F = {
    meta, N, hero: meta.hero,
    at(t) {
      const key = Math.round(t * 1e4);
      if (key !== lastKey) {
        sample(t, P); sample(t + 0.1, P2);
        for (let k = 0; k < 3 * N; k++) V[k] = (P2[k] - P[k]) * 10;
        lastKey = key;
      }
      return { P, V };
    },
    centroid(t) {
      const { P: p } = F.at(t); let x = 0, y = 0, z = 0;
      for (let i = 0; i < N; i++) { x += p[3 * i]; y += p[3 * i + 1]; z += p[3 * i + 2]; }
      return [x / N, y / N, z / N];
    },
    falconAt(t) {
      const f = meta.falcon; if (!f.length || t < f[0].t || t > f[f.length - 1].t) return null;
      let i = 0; while (i < f.length - 2 && f[i + 1].t < t) i++;
      const a = f[i], b = f[i + 1], u = (t - a.t) / (b.t - a.t || 1);
      const pos = [a.x + (b.x - a.x) * u, a.y + (b.y - a.y) * u, a.z + (b.z - a.z) * u];
      const vel = [(b.x - a.x) / (b.t - a.t || 1), (b.y - a.y) / (b.t - a.t || 1), (b.z - a.z) / (b.t - a.t || 1)];
      return { pos, vel };
    },
    nearest(t, i, k = 7) {
      const { P: p } = F.at(t); const xi = p[3 * i], yi = p[3 * i + 1], zi = p[3 * i + 2];
      const best = [];
      for (let j = 0; j < N; j++) {
        if (j === i) continue;
        const dx = p[3 * j] - xi, dy = p[3 * j + 1] - yi, dz = p[3 * j + 2] - zi, d2 = dx * dx + dy * dy + dz * dz;
        if (best.length < k || d2 < best[best.length - 1].d2) {
          let m = best.length < k ? best.push({ j, d2 }) - 1 : k - 1; best[m] = { j, d2 };
          while (m > 0 && best[m - 1].d2 > best[m].d2) { const tmp = best[m]; best[m] = best[m - 1]; best[m - 1] = tmp; m--; }
        }
      }
      return best.map((b) => ({ j: b.j, d: sqrt(b.d2) }));
    },
    /** How many birds lie within r metres of bird i. */
    countWithin(t, i, r) {
      const { P: p } = F.at(t); const xi = p[3 * i], yi = p[3 * i + 1], zi = p[3 * i + 2]; let n = 0; const r2 = r * r;
      for (let j = 0; j < N; j++) { if (j === i) continue; const dx = p[3 * j] - xi, dy = p[3 * j + 1] - yi, dz = p[3 * j + 2] - zi; if (dx * dx + dy * dy + dz * dz < r2) n++; }
      return n;
    },
    /** A bird's body frame at time t: heading, banked up, right, roll from the turn rate (so wings bank into turns). */
    frame(t, i) {
      const { P: p, V: v } = F.at(t);
      const vx = v[3 * i], vy = v[3 * i + 1], vz = v[3 * i + 2];
      const sp = sqrt(vx * vx + vy * vy + vz * vz) || 1;
      const fwd = [vx / sp, vy / sp, vz / sp];
      // turn rate from the velocity 0.3 s later
      const b = Math.round(t * 1e4);
      const keep = lastKey; void keep; void b;
      const p1 = new Float32Array(3), p2 = new Float32Array(3);
      const s = (tt, o) => { const ss = max(0, min(meta.STEPS - 1.001, (tt - T0) * HZ)), s0 = floor(ss), u = ss - s0; for (let k = 0; k < 3; k++) { const A = q[(s0 * N + i) * 3 + k], B = q[((s0 + 1) * N + i) * 3 + k]; o[k] = (A + (B - A) * u) * SC; } };
      const pa = new Float32Array(3), pb = new Float32Array(3), pc = new Float32Array(3);
      s(t - 0.15, pa); s(t, pb); s(t + 0.15, pc);
      const v1 = [(pb[0] - pa[0]) / 0.15, (pb[1] - pa[1]) / 0.15, (pb[2] - pa[2]) / 0.15], v2 = [(pc[0] - pb[0]) / 0.15, (pc[1] - pb[1]) / 0.15, (pc[2] - pb[2]) / 0.15];
      const acc = [(v2[0] - v1[0]) / 0.15, (v2[1] - v1[1]) / 0.15, (v2[2] - v1[2]) / 0.15];
      // bank: the lateral part of the acceleration (about the horizontal right vector)
      let rx = fwd[2], rz = -fwd[0]; const rl = sqrt(rx * rx + rz * rz) || 1; rx /= rl; rz /= rl;      // right = fwd x up0 (y up)
      const lat = acc[0] * rx + acc[2] * rz;
      const roll = max(-1.0, min(1.0, atan2(lat, 9.8)));
      // R0 is the bird's left (horizontal); U0 = fwd x left is up. Banking into a turn to the left tips up towards the left.
      const R0 = [rx, 0, rz], U0 = [fwd[1] * R0[2] - fwd[2] * R0[1], fwd[2] * R0[0] - fwd[0] * R0[2], fwd[0] * R0[1] - fwd[1] * R0[0]];
      const c = cos(roll), sn = sin(roll);
      const right = [R0[0] * c - U0[0] * sn, R0[1] * c - U0[1] * sn, R0[2] * c - U0[2] * sn];   // (named right in the film's camera maths: it is the bird's LEFT side)
      const up = [U0[0] * c + R0[0] * sn, U0[1] * c + R0[1] * sn, U0[2] * c + R0[2] * sn];
      void p1; void p2;
      return { pos: [p[3 * i], p[3 * i + 1], p[3 * i + 2]], fwd, up, right, roll, speed: sp };
    },
  };
  CACHE.set(d, F);
  return F;
}

const px = (fb, x, y, r, g, b, a) => {
  if (x < 0 || y < 0 || x >= fb.w || y >= fb.h) return;
  const i = y * fb.w + x, p = fb.data[i];
  const R = p & 255, G = (p >>> 8) & 255, B = (p >>> 16) & 255;
  fb.data[i] = (0xff000000 | ((B + (b - B) * a) << 16) | ((G + (g - G) * a) << 8) | (R + (r - R) * a)) >>> 0;
};
const line = (fb, x0, y0, x1, y1, r, g, b, a) => {
  x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
  const dx = abs(x1 - x0), dy = -abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
  let err = dx + dy, n = 0;
  for (;;) {
    px(fb, x0, y0, r, g, b, a);
    if ((x0 === x1 && y0 === y1) || ++n > 64) break;
    const e2 = 2 * err;
    if (e2 >= dy) { err += dy; x0 += sx; }
    if (e2 <= dx) { err += dx; y0 += sy; }
  }
};

/**
 * Draw the whole cloud. opts: { span: wing span in m (0.42), flapHz (6.5), ink [r,g,b] 0-255, haze: { color, from, to } (distance in m),
 * dim: 0-1 (fade the whole flock, e.g. behind a focus), only: Set of indices to skip (skipIdx) , rim: [r,g,b] warm sheen colour,
 * rimDir: world unit vector towards the dusk glow, highlight: Map(index -> [r,g,b]) }
 */
export function drawFlock(fb, camera, F, t, opts = {}) {
  const { span = 0.42, flapHz = 6.5, ink = [26, 20, 36], haze = null, dim = 1, skip = null, rim = [214, 150, 120], rimDir = [0, 0.2, -1], flapAmp = 0.95, glide = 0.0, hi = null, depthMin = 0.4, depthMax = 1e9, size = 1, dots = false, only = null, nearFade = 0, maxPx = 0 } = opts;
  const C = makeCamera(camera, fb.w, fb.h);
  const f = fb.h / 2 / C.tanH;
  const N = F.N;
  const { P, V } = F.at(t);
  const half0 = span / 2 * size;
  // gather visible birds with depth
  const idx = []; const zs = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    if (only && !only.has(i)) continue;
    const dx = P[3 * i] - C.px, dy = P[3 * i + 1] - C.py, dz = P[3 * i + 2] - C.pz;
    const z = dx * C.fx + dy * C.fy + dz * C.fz;
    if (z < depthMin || z > depthMax) continue;
    zs[i] = z;
    const sxp = fb.w / 2 + ((dx * C.rx + dy * C.ry + dz * C.rz) / z) * f, syp = fb.h / 2 - ((dx * C.ux + dy * C.uy + dz * C.uz) / z) * f;
    if (sxp < -12 || sxp > fb.w + 12 || syp < -12 || syp > fb.h + 12) continue;
    idx.push(i);
  }
  idx.sort((a, b) => zs[b] - zs[a]);
  const proj = (x, y, z) => {
    const dx = x - C.px, dy = y - C.py, dz = z - C.pz;
    const zz = dx * C.fx + dy * C.fy + dz * C.fz;
    return [fb.w / 2 + ((dx * C.rx + dy * C.ry + dz * C.rz) / zz) * f, fb.h / 2 - ((dx * C.ux + dy * C.uy + dz * C.uz) / zz) * f];
  };
  const rl = sqrt(rimDir[0] ** 2 + rimDir[1] ** 2 + rimDir[2] ** 2) || 1;
  for (const i of idx) {
    if (skip && skip.has(i)) continue;
    const z = zs[i];
    let spx = span * size * f / z; let hs = 1;
    if (maxPx && spx > maxPx) { hs = maxPx / spx; spx = maxPx; }                                   // wing span in pixels
    const x = P[3 * i], y = P[3 * i + 1], zw = P[3 * i + 2];
    const vx = V[3 * i], vy = V[3 * i + 1], vz = V[3 * i + 2];
    const sp = sqrt(vx * vx + vy * vy + vz * vz) || 1;
    // fade with distance towards the haze colour
    let col = ink, hk = 0;
    if (haze) hk = max(0, min(1, (z - haze.from) / (haze.to - haze.from))) * (haze.k ?? 0.5);
    const h = hi && hi.get(i);
    const c0 = h || ink;
    const cr = c0[0] + ((haze ? haze.color[0] : 0) - c0[0]) * hk, cg = c0[1] + ((haze ? haze.color[1] : 0) - c0[1]) * hk, cb = c0[2] + ((haze ? haze.color[2] : 0) - c0[2]) * hk;
    void col;
    const a = (h ? 1 : 0.92) * dim * (nearFade ? Math.max(0, Math.min(1, (z - nearFade * 0.3) / (nearFade * 0.7))) : 1);
    const sxp = fb.w / 2 + (((x - C.px) * C.rx + (y - C.py) * C.ry + (zw - C.pz) * C.rz) / z) * f, syp = fb.h / 2 - (((x - C.px) * C.ux + (y - C.py) * C.uy + (zw - C.pz) * C.uz) / z) * f;
    if (dots) { const dk = Math.max(0, Math.min(1, 1 - (z - 20) / 120)); const dc = [cr * (0.55 + 0.45 * dk), cg * (0.55 + 0.45 * dk), cb * (0.55 + 0.45 * dk)]; const X = Math.round(sxp), Y = Math.round(syp); px(fb, X, Y, dc[0], dc[1], dc[2], a); if (z < 160) { px(fb, X + 1, Y, dc[0], dc[1], dc[2], a * 0.9); px(fb, X, Y + 1, dc[0], dc[1], dc[2], a * 0.9); px(fb, X + 1, Y + 1, dc[0], dc[1], dc[2], a * 0.7); px(fb, X - 1, Y, dc[0], dc[1], dc[2], a * 0.3); px(fb, X, Y - 1, dc[0], dc[1], dc[2], a * 0.3); } continue; }
    if (spx < 2.0) { px(fb, Math.round(sxp), Math.round(syp), cr, cg, cb, min(1, a * (0.55 + spx * 0.25))); continue; }
    // the bird's frame
    const fw = [vx / sp, vy / sp, vz / sp];
    let rx = fw[2], rz = -fw[0]; const rn = sqrt(rx * rx + rz * rz) || 1; rx /= rn; rz /= rn;
    // approximate bank from heading change is skipped for the crowd: a fixed small bank from the local turn (cheap: use the vertical velocity)
    const U = [rz * fw[1] * 0 - 0, 0, 0];
    void U;
    const ux = -fw[0] * fw[1], uy = fw[0] * fw[0] + fw[2] * fw[2], uz = -fw[2] * fw[1], ul = sqrt(ux * ux + uy * uy + uz * uz) || 1;
    const up = [ux / ul, uy / ul, uz / ul];
    const ph = (t * flapHz + hash01(i, 3) * 3.0) * PI * 2;
    const flapMode = hash01(i, 9) < glide ? 0 : 1;
    const ang = 0.15 + flapMode * flapAmp * sin(ph);            // wing angle above the body plane
    const ca = cos(ang), sa = sin(ang);
    const half = half0 * hs;
    const wx = rx * half * ca, wz = rz * half * ca;
    const tipUp = half * sa;
    const L = proj(x - wx + up[0] * tipUp, y + up[1] * tipUp, zw - wz + up[2] * tipUp);
    const R = proj(x + wx + up[0] * tipUp, y + up[1] * tipUp, zw + wz + up[2] * tipUp);
    const Hd = proj(x + fw[0] * half * 0.55, y + fw[1] * half * 0.55, zw + fw[2] * half * 0.55);
    const Tl = proj(x - fw[0] * half * 0.5, y - fw[1] * half * 0.5, zw - fw[2] * half * 0.5);
    const cx = sxp, cy = syp;
    // warm sheen on the dusk-glow side (near birds only)
    let rr = cr, gg = cg, bb = cb;
    if (spx > 4.5 && !h) {
      const d = (fw[0] * rimDir[0] + fw[1] * rimDir[1] + fw[2] * rimDir[2]) / rl;
      const sheen = max(0, d) * 0.28 + max(0, up[0] * rimDir[0] / rl + up[1] * rimDir[1] / rl + up[2] * rimDir[2] / rl) * 0.2;
      rr += (rim[0] - rr) * sheen; gg += (rim[1] - gg) * sheen; bb += (rim[2] - bb) * sheen;
    }
    if (spx > 48) {
      // big birds: filled triangular wings (shoulder, tip, trailing root) and a plump body
      const tri = (A, Bp, Cp) => {
        const minx = Math.floor(Math.min(A[0], Bp[0], Cp[0])), maxx = Math.ceil(Math.max(A[0], Bp[0], Cp[0])), miny = Math.floor(Math.min(A[1], Bp[1], Cp[1])), maxy = Math.ceil(Math.max(A[1], Bp[1], Cp[1]));
        const den = (Bp[1] - Cp[1]) * (A[0] - Cp[0]) + (Cp[0] - Bp[0]) * (A[1] - Cp[1]);
        if (abs(den) < 1e-6) return;
        for (let y = miny; y <= maxy; y++) for (let x = minx; x <= maxx; x++) {
          const w1 = ((Bp[1] - Cp[1]) * (x - Cp[0]) + (Cp[0] - Bp[0]) * (y - Cp[1])) / den, w2 = ((Cp[1] - A[1]) * (x - Cp[0]) + (A[0] - Cp[0]) * (y - Cp[1])) / den, w3 = 1 - w1 - w2;
          if (w1 >= -0.02 && w2 >= -0.02 && w3 >= -0.02) px(fb, x, y, rr, gg, bb, a);
        }
      };
      const lead = proj(x + fw[0] * half * 0.35, y + fw[1] * half * 0.35, zw + fw[2] * half * 0.35), trail = proj(x - fw[0] * half * 0.55, y - fw[1] * half * 0.55, zw - fw[2] * half * 0.55);
      const Lt = proj(x - wx + up[0] * tipUp - fw[0] * half * 0.35, y + up[1] * tipUp - fw[1] * half * 0.35, zw - wz + up[2] * tipUp - fw[2] * half * 0.35);
      const Rt = proj(x + wx + up[0] * tipUp - fw[0] * half * 0.35, y + up[1] * tipUp - fw[1] * half * 0.35, zw + wz + up[2] * tipUp - fw[2] * half * 0.35);
      tri(lead, Lt, trail); tri(lead, Rt, trail);
      tri(lead, [cx - spx * 0.05, cy], [cx + spx * 0.05, cy]);
      for (let k = 0; k < 3; k++) line(fb, Hd[0], Hd[1], Tl[0], Tl[1], rr, gg, bb, a);
      const hr = Math.max(1, Math.round(spx * 0.07));
      for (let yy = -hr; yy <= hr; yy++) for (let xx = -hr; xx <= hr; xx++) if (xx * xx + yy * yy <= hr * hr + 1) { px(fb, Math.round(Hd[0]) + xx, Math.round(Hd[1]) + yy, rr, gg, bb, a); px(fb, Math.round(cx) + xx, Math.round(cy) + yy, rr, gg, bb, a); }
      continue;
    }
    line(fb, L[0], L[1], cx, cy, rr, gg, bb, a);
    line(fb, R[0], R[1], cx, cy, rr, gg, bb, a);
    if (spx > 12) { line(fb, L[0], L[1] + 1, cx, cy + 1, rr, gg, bb, a * 0.9); line(fb, R[0], R[1] + 1, cx, cy + 1, rr, gg, bb, a * 0.9); line(fb, L[0] + 1, L[1], cx + 1, cy, rr, gg, bb, a * 0.6); line(fb, R[0] - 1, R[1], cx - 1, cy, rr, gg, bb, a * 0.6); }
    line(fb, Tl[0], Tl[1], Hd[0], Hd[1], rr * 0.9, gg * 0.9, bb * 0.9, a);
    if (spx > 5) { px(fb, Math.round(Hd[0]), Math.round(Hd[1]), rr, gg, bb, a); px(fb, Math.round(cx), Math.round(cy + 1), rr, gg, bb, a * 0.8); }
  }
}

/** A soft ring of light (and a small pointer) round a world point: radius r in metres at least minPx pixels. */
export function ringBird(fb, camera, pos, { r = 0.7, minPx = 7, color = [255, 226, 140], alpha = 1, t = 0, dash = 0 } = {}) {
  const C = makeCamera(camera, fb.w, fb.h);
  const dx = pos[0] - C.px, dy = pos[1] - C.py, dz = pos[2] - C.pz;
  const z = dx * C.fx + dy * C.fy + dz * C.fz; if (z <= 0.2) return null;
  const f = fb.h / 2 / C.tanH;
  const sx = fb.w / 2 + ((dx * C.rx + dy * C.ry + dz * C.rz) / z) * f, sy = fb.h / 2 - ((dx * C.ux + dy * C.uy + dz * C.uz) / z) * f;
  const R = max(minPx, r * f / z);
  const n = Math.round(R * 7);
  for (let k = 0; k < n; k++) {
    if (dash && (k % dash) > dash * 0.55) continue;
    const a = (k / n) * PI * 2 + t * 0.6;
    const x = Math.round(sx + cos(a) * R), y = Math.round(sy + sin(a) * R);
    px(fb, x, y, color[0], color[1], color[2], 0.95 * alpha);
    if (R > 8) { px(fb, x + 1, y, color[0], color[1], color[2], 0.8 * alpha); px(fb, x, y + 1, color[0], color[1], color[2], 0.8 * alpha); px(fb, x + 1, y + 1, color[0], color[1], color[2], 0.6 * alpha); }
    px(fb, x - 1, y, color[0], color[1], color[2], 0.2 * alpha); px(fb, x, y - 1, color[0], color[1], color[2], 0.2 * alpha);
  }
  return { x: sx, y: sy, R, z };
}

export function project(camera, W, H, p) {
  const C = makeCamera(camera, W, H);
  const dx = p[0] - C.px, dy = p[1] - C.py, dz = p[2] - C.pz;
  const z = dx * C.fx + dy * C.fy + dz * C.fz; if (z <= 0.05) return null;
  const f = H / 2 / C.tanH;
  return { x: W / 2 + ((dx * C.rx + dy * C.ry + dz * C.rz) / z) * f, y: H / 2 - ((dx * C.ux + dy * C.uy + dz * C.uz) / z) * f, z, scale: f / z };
}

export const meta = [
  { id: "flock.loadFlock", note: "load a baked flock (Int16 positions, hz samples/s): at(t), nearest, countWithin, frame, falconAt, centroid" },
  { id: "flock.drawFlock", note: "thousands of oriented, flapping, depth-sorted bird silhouettes projected through an sdf.js camera, haze and warm rim light" },
  { id: "flock.ringBird", note: "a ring of light round one bird (the follow-this-bird marker)" },
];
