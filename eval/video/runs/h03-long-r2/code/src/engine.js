'use strict';
// Sphere-tracing pixel renderer. 360x640 framebuffer. A frame is a pure function of the scene.
const S = require('./sdf');
const { clamp, mix, hash2, vnoise2, fbm2, vnoise1 } = S;

const W = 360, H = 640;

// 8x8 Bayer matrix, normalised to [0,1)
const BAYER = (() => {
  const m = [0, 32, 8, 40, 2, 34, 10, 42, 48, 16, 56, 24, 50, 18, 58, 26, 12, 44, 4, 36, 14, 46, 6, 38, 60, 28, 52, 20, 62, 30, 54, 22,
    3, 35, 11, 43, 1, 33, 9, 41, 51, 19, 59, 27, 49, 17, 57, 25, 15, 47, 7, 39, 13, 45, 5, 37, 63, 31, 55, 23, 61, 29, 53, 21];
  return Float32Array.from(m, (v) => (v + 0.5) / 64);
})();
const bayer = (x, y) => BAYER[(y & 7) * 8 + (x & 7)];

// ---------- buffers ----------
const col = new Float32Array(W * H * 3);
const depth = new Float32Array(W * H);
const ids = new Int16Array(W * H);
const glow = new Float32Array(W * H);
const inkCol = new Float32Array(W * H * 3);
const out = new Uint8ClampedArray(W * H * 4);

// ---------- sky ----------
function skyColor(sc, dx, dy, dz, px, py, res) {
  const P = sc.pal;
  const e = dy; // ~ sin(elevation)
  // banded gradient with dithering between bands
  const stops = P.skyStops; // [[e, rgb], ...] ascending e
  let g = clamp(e, stops[0][0], stops[stops.length - 1][0]);
  let i = 0; while (i < stops.length - 2 && g > stops[i + 1][0]) i++;
  let f = (g - stops[i][0]) / (stops[i + 1][0] - stops[i][0]);
  // posterise to 4 steps per segment with ordered dither
  const steps = 4;
  f = Math.floor(f * steps + bayer(px, py)) / steps;
  f = clamp(f, 0, 1);
  const a = stops[i][1], b = stops[i + 1][1];
  let r = mix(a[0], b[0], f), gg = mix(a[1], b[1], f), bb = mix(a[2], b[2], f);
  let gl = 0;
  // sun
  const sd = sc.sun;
  const cosA = dx * sd[0] + dy * sd[1] + dz * sd[2];
  const halo = clamp((cosA - 0.985) / 0.015, 0, 1);
  if (halo > 0) {
    const hq = Math.floor(halo * 3 + bayer(px, py) * 0.999) / 3;
    r = mix(r, P.sunHalo[0], hq * 0.6); gg = mix(gg, P.sunHalo[1], hq * 0.6); bb = mix(bb, P.sunHalo[2], hq * 0.6);
  }
  if (cosA > 0.99955) { r = P.sun[0]; gg = P.sun[1]; bb = P.sun[2]; gl = 1.0; }
  else gl = halo * halo * 0.35;
  // clouds on a high plane
  if (dy > 0.015) {
    const k = 260 / dy;
    const cx = dx * k * 0.004 + sc.t * 0.012, cz = dz * k * 0.004;
    const n = fbm2(cx, cz * 2.2, 4);
    const fade = clamp((dy - 0.015) / 0.08, 0, 1);
    const thr = 0.6 - 0.04 * bayer(px, py);
    if (n * fade > thr) {
      const n2 = fbm2(cx + 0.03, cz * 2.2 - 0.05, 3);
      const lit = n2 < n - 0.012;
      const c = lit ? P.cloudLit : P.cloudShade;
      r = c[0]; gg = c[1]; bb = c[2];
      if (lit && halo > 0) gl = Math.max(gl, 0.25);
    }
  }
  if (cosA > 0.99955) { r = P.sun[0]; gg = P.sun[1]; bb = P.sun[2]; gl = 1.0; }
  // distant hills (two silhouette layers) just above the horizon
  if (dy > -0.002 && sc.hills !== false) {
    const az = Math.atan2(dx, dz);
    const h1 = 0.028 + 0.03 * vnoise1(az * 5 + 3) + 0.01 * vnoise1(az * 19);
    const h2 = 0.012 + 0.016 * vnoise1(az * 9 + 11) + 0.006 * vnoise1(az * 41 + 2);
    if (dy < h2) { r = P.hillNear[0]; gg = P.hillNear[1]; bb = P.hillNear[2]; gl = 0; }
    else if (dy < h1) { r = P.hillFar[0]; gg = P.hillFar[1]; bb = P.hillFar[2]; gl = 0; }
  }
  res[0] = r; res[1] = gg; res[2] = bb; res[3] = gl;
}

// ---------- ground ----------
function groundColor(sc, x, z, t, px, py, shadow, res) {
  const P = sc.pal;
  // soft multi-scale patches (blotchy, never square tiles); finer octaves fade with distance
  const big = fbm2(x * 0.09, z * 0.09, 3);
  const midAmp = clamp(1.3 - t / 30, 0, 1);
  const mid = midAmp > 0 ? vnoise2(x * 0.9 + 3.1, z * 0.9 - 1.7) : 0.5;
  const fineAmp = clamp(1.2 - t / 10, 0, 1);
  const fine = fineAmp > 0 ? vnoise2(x * 3.1 - 7.3, z * 3.1 + 2.2) : 0.5;
  let v = 0.5 + (big - 0.5) * 1.5 + (mid - 0.5) * 0.7 * midAmp + (fine - 0.5) * 0.45 * fineAmp;
  // lighting: ground is lit by sun except in shadow
  const lit = 0.25 + 0.75 * shadow;
  v = v * 0.45 + lit * 0.62 + (bayer(px, py) - 0.5) * 0.2;
  let c;
  if (v < 0.42) c = P.groundD; else if (v < 0.72) c = P.groundM; else c = P.groundL;
  // tufts: tiny lighter blades
  if (fineAmp > 0.1 && shadow > 0.5 && hash2(Math.floor(x * 16), Math.floor(z * 16)) > 0.993) c = P.groundT;
  res[0] = c[0]; res[1] = c[1]; res[2] = c[2];
}

// ---------- camera ----------
function makeCam(cam) {
  const p = cam.pos, tg = cam.target;
  const f = S.norm(S.sub(tg, p));
  let r = S.norm(S.cross([0, 1, 0], f));
  if (cam.roll) r = S.rotAxis(r, f, cam.roll);
  const u = S.cross(f, r);
  const th = Math.tan((cam.fov * Math.PI / 180) / 2);
  return { p, f, r, u, th, asp: W / H };
}
function project(C, x, y, z) {
  const rx = x - C.p[0], ry = y - C.p[1], rz = z - C.p[2];
  const zc = rx * C.f[0] + ry * C.f[1] + rz * C.f[2];
  if (zc < 0.05) return null;
  const xc = (rx * C.r[0] + ry * C.r[1] + rz * C.r[2]) / (zc * C.th * C.asp);
  const yc = (rx * C.u[0] + ry * C.u[1] + rz * C.u[2]) / (zc * C.th);
  return [(xc + 1) * 0.5 * W, (1 - yc) * 0.5 * H, zc];
}

// ---------- render ----------
function render(sc) {
  const C = makeCam(sc.cam);
  const objs = sc.objects;
  const nO = objs.length;
  const P = sc.pal;
  const mats = sc.mats;
  const sun = sc.sun;
  const fogD = sc.fog == null ? 0.012 : sc.fog;
  const pixK = 2 * C.th / H; // pixel footprint per unit distance
  const t0s = new Float64Array(nO), t1s = new Float64Array(nO);
  const act = new Int32Array(nO);
  const tmp = [0, 0, 0, 0];
  const gtmp = [0, 0, 0];
  let hitObj = -1;

  function mapAll(x, y, z, list, n) {
    let d = 1e9;
    for (let k = 0; k < n; k++) { const o = objs[list[k]]; const dd = o.sdf(x, y, z); if (dd < d) d = dd; }
    return d;
  }
  // shadow: objects whose bounding spheres intersect the ray toward the sun
  const shList = new Int32Array(nO);
  function softShadow(x, y, z, selfObj) {
    let n = 0;
    for (let k = 0; k < nO; k++) {
      const o = objs[k];
      if (o.shadow === false) continue;
      const ox = x - o.c[0], oy = y - o.c[1], oz = z - o.c[2];
      const b = ox * sun[0] + oy * sun[1] + oz * sun[2];
      const cc = ox * ox + oy * oy + oz * oz - o.r * o.r;
      if (cc > 0 && b > 0) continue;
      if (b * b - cc < 0) continue;
      shList[n++] = k;
    }
    if (n === 0) return 1;
    let res = 1, t = 0.01;
    for (let i = 0; i < 48; i++) {
      const h = mapAll(x + sun[0] * t, y + sun[1] * t, z + sun[2] * t, shList, n);
      res = Math.min(res, 10 * h / t);
      if (res < 0.02) return 0;
      t += clamp(h, 0.005, 0.6);
      if (t > 30) break;
    }
    return clamp(res, 0, 1);
  }

  for (let py = 0; py < H; py++) {
    for (let px = 0; px < W; px++) {
      const idx = py * W + px;
      const u = ((px + 0.5) / W * 2 - 1) * C.th * C.asp;
      const v = (1 - (py + 0.5) / H * 2) * C.th;
      let dx = C.f[0] + C.r[0] * u + C.u[0] * v;
      let dy = C.f[1] + C.r[1] * u + C.u[1] * v;
      let dz = C.f[2] + C.r[2] * u + C.u[2] * v;
      const il = 1 / Math.sqrt(dx * dx + dy * dy + dz * dz); dx *= il; dy *= il; dz *= il;
      const ox = C.p[0], oy = C.p[1], oz = C.p[2];

      // ground hit
      let tg = 1e9;
      if (sc.ground !== false && dy < -1e-5) tg = -oy / dy;

      // bounding spheres
      let na = 0, tStart = 1e9, tEnd = 0;
      for (let k = 0; k < nO; k++) {
        const o = objs[k];
        const qx = ox - o.c[0], qy = oy - o.c[1], qz = oz - o.c[2];
        const b = qx * dx + qy * dy + qz * dz;
        const cc = qx * qx + qy * qy + qz * qz - o.r * o.r;
        const disc = b * b - cc;
        if (disc < 0) continue;
        const s = Math.sqrt(disc);
        const a0 = -b - s, a1 = -b + s;
        if (a1 < 0 || a0 > tg) continue;
        t0s[k] = Math.max(a0, 0); t1s[k] = a1;
        act[na++] = k;
        if (t0s[k] < tStart) tStart = t0s[k];
        if (a1 > tEnd) tEnd = a1;
      }
      hitObj = -1;
      let th = 1e9;
      if (na > 0) {
        let t = tStart;
        const tMax = Math.min(tEnd, tg);
        for (let i = 0; i < 200 && t < tMax; i++) {
          const x = ox + dx * t, y = oy + dy * t, z = oz + dz * t;
          let d = 1e9, best = -1, nextEntry = 1e9;
          for (let a = 0; a < na; a++) {
            const k = act[a];
            if (t < t0s[k] - 1e-3) { if (t0s[k] < nextEntry) nextEntry = t0s[k]; continue; }
            if (t > t1s[k]) continue;
            const dd = objs[k].sdf(x, y, z);
            if (dd < d) { d = dd; best = k; }
          }
          if (best < 0) { if (nextEntry < 1e9) { t = nextEntry; continue; } break; }
          const eps = Math.max(0.0004, t * pixK * 0.35);
          if (d < eps) { hitObj = best; th = t; break; }
          // don't overshoot into the next sphere's entry
          let step = d * 0.85;
          if (nextEntry < 1e9 && t + step > nextEntry && d > 1e-3) step = Math.max(nextEntry - t, eps);
          t += step;
        }
      }

      let r, g, b, gl = 0, dist, id;
      if (hitObj >= 0) {
        const o = objs[hitObj];
        dist = th; id = hitObj + 2;
        const x = ox + dx * th, y = oy + dy * th, z = oz + dz * th;
        // normal (tetrahedron)
        const e = Math.max(0.0006, th * pixK * 0.5);
        const f1 = o.sdf(x + e, y - e, z - e), f2 = o.sdf(x - e, y - e, z + e), f3 = o.sdf(x - e, y + e, z - e), f4 = o.sdf(x + e, y + e, z + e);
        let nx = f1 - f2 - f3 + f4, ny = -f1 - f2 + f3 + f4, nz = -f1 + f2 - f3 + f4;
        const nl = 1 / (Math.sqrt(nx * nx + ny * ny + nz * nz) || 1); nx *= nl; ny *= nl; nz *= nl;
        const mi = o.mat(x, y, z);
        const M = mats[mi];
        if (M.emit) {
          // emissive: two bands so it still reads as 3D
          const facing = -(nx * dx + ny * dy + nz * dz);
          const c = facing > 0.55 - (bayer(px, py) - 0.5) * 0.2 ? M.emit : M.m;
          r = c[0]; g = c[1]; b = c[2]; gl = M.glow == null ? 0.8 : M.glow;
        } else {
          const ndl = Math.max(0, nx * sun[0] + ny * sun[1] + nz * sun[2]);
          const sh = ndl > 0.01 ? softShadow(x + nx * e * 3, y + ny * e * 3, z + nz * e * 3, hitObj) : 0;
          // ambient occlusion, 2 taps
          const a1 = o.sdf(x + nx * 0.03, y + ny * 0.03, z + nz * 0.03);
          const a2 = o.sdf(x + nx * 0.09, y + ny * 0.09, z + nz * 0.09);
          const ao = clamp(1 - 2.2 * ((0.03 - a1) + (0.09 - a2) * 0.5), 0.3, 1);
          const skyT = (0.5 + 0.5 * ny) * ao;
          let lv = ndl * sh * 0.8 + skyT * 0.32 + (y < 0.06 ? -0.1 : 0);
          lv += (bayer(px, py) - 0.5) * 0.14;
          let c = lv < 0.3 ? M.d : lv < 0.6 ? M.m : M.l;
          r = c[0]; g = c[1]; b = c[2];
          // rim light
          const fres = 1 - Math.max(0, -(nx * dx + ny * dy + nz * dz));
          const back = -(dx * sun[0] + dy * sun[1] + dz * sun[2]); // >0 when looking toward sun
          if (fres > 0.78 - 0.1 * Math.max(0, -back) && (nx * sun[0] + ny * sun[1] + nz * sun[2]) > -0.25) {
            r = mix(M.l[0], P.paper[0], 0.45); g = mix(M.l[1], P.paper[1], 0.45); b = mix(M.l[2], P.paper[2], 0.45);
            gl = 0.12;
          }
          // specular glint
          if (M.spec > 0 && sh > 0.5) {
            let hx = sun[0] - dx, hy = sun[1] - dy, hz = sun[2] - dz;
            const hl = 1 / Math.sqrt(hx * hx + hy * hy + hz * hz); hx *= hl; hy *= hl; hz *= hl;
            const sp = Math.pow(Math.max(0, nx * hx + ny * hy + nz * hz), M.specPow || 60);
            if (sp > 0.55) { r = P.paper[0]; g = P.paper[1]; b = P.paper[2]; gl = 0.5 * M.spec; }
          }
        }
        const ink = M.ink || P.ink;
        inkCol[idx * 3] = ink[0]; inkCol[idx * 3 + 1] = ink[1]; inkCol[idx * 3 + 2] = ink[2];
        if (M.noInk) id = -id; // negative id: never outlined
      } else if (tg < 1e8) {
        dist = tg; id = 1;
        const x = ox + dx * tg, z = oz + dz * tg;
        const sh = softShadow(x, 0.002, z, -1);
        groundColor(sc, x, z, tg, px, py, sh, gtmp);
        r = gtmp[0]; g = gtmp[1]; b = gtmp[2];
        if (sc.groundDecal) { const dc = sc.groundDecal(x, z, tg, px, py); if (dc) { r = dc[0]; g = dc[1]; b = dc[2]; gl = dc[3] || 0; } }
      } else {
        dist = 1e5; id = 0;
        skyColor(sc, dx, dy, dz, px, py, tmp);
        r = tmp[0]; g = tmp[1]; b = tmp[2]; gl = tmp[3];
      }
      // fog toward horizon colour, posterised + dithered
      if (id !== 0) {
        let f = 1 - Math.exp(-dist * fogD);
        f = Math.floor(f * 6 + bayer(px, py)) / 6;
        const fc = P.fog;
        r = mix(r, fc[0], f); g = mix(g, fc[1], f); b = mix(b, fc[2], f);
        gl *= 1 - f;
      }
      col[idx * 3] = r; col[idx * 3 + 1] = g; col[idx * 3 + 2] = b;
      depth[idx] = dist; ids[idx] = id; glow[idx] = gl;
    }
  }

  // ---------- outline pass ----------
  const o2 = new Uint8Array(W * H);
  for (let py = 0; py < H; py++) {
    for (let px = 0; px < W; px++) {
      const i = py * W + px;
      const id = ids[i];
      if (id < 2) continue;
      const d = depth[i];
      let edge = false;
      const nb = [[1, 0], [-1, 0], [0, 1], [0, -1]];
      for (let k = 0; k < 4; k++) {
        const qx = px + nb[k][0], qy = py + nb[k][1];
        if (qx < 0 || qy < 0 || qx >= W || qy >= H) continue;
        const j = qy * W + qx;
        const jd = ids[j];
        if (jd !== id) { if (depth[j] > d * 1.0005 || Math.abs(jd) < 2) { edge = true; break; } }
        else if (depth[j] > d * 1.06 + 0.02) { edge = true; break; }
      }
      if (edge) o2[i] = 1;
    }
  }
  for (let i = 0; i < W * H; i++) if (o2[i]) { col[i * 3] = inkCol[i * 3]; col[i * 3 + 1] = inkCol[i * 3 + 1]; col[i * 3 + 2] = inkCol[i * 3 + 2]; glow[i] = 0; }

  // ---------- particles (screen-projected squares, depth tested) ----------
  if (sc.particles) {
    const inkMask = new Uint8Array(W * H);
    for (const p of sc.particles) {
      const q = project(C, p.x, p.y, p.z);
      if (!q) continue;
      const s = p.size || 1;
      const x0 = Math.floor(q[0] - s / 2), y0 = Math.floor(q[1] - s / 2);
      if (p.ink) for (let yy = y0 - 1; yy < y0 + s + 1; yy++) for (let xx = x0 - 1; xx < x0 + s + 1; xx++) {
        if (xx < 0 || yy < 0 || xx >= W || yy >= H) continue;
        const i = yy * W + xx;
        if (depth[i] < q[2] - 0.02 || inkMask[i]) continue;
        col[i * 3] = P.ink[0]; col[i * 3 + 1] = P.ink[1]; col[i * 3 + 2] = P.ink[2]; glow[i] = 0;
      }
      for (let yy = y0; yy < y0 + s; yy++) for (let xx = x0; xx < x0 + s; xx++) {
        if (xx < 0 || yy < 0 || xx >= W || yy >= H) continue;
        const i = yy * W + xx;
        if (depth[i] < q[2] - 0.02) continue;
        col[i * 3] = p.col[0]; col[i * 3 + 1] = p.col[1]; col[i * 3 + 2] = p.col[2];
        glow[i] = Math.max(glow[i], p.glow || 0);
        if (p.ink) inkMask[i] = 1;
      }
    }
  }

  // ---------- light shafts (screen-space radial from the sun) ----------
  const shaftAmt = sc.shafts || 0;
  const shaft = new Float32Array((W / 2) * (H / 2));
  if (shaftAmt > 0) {
    const sp = project(C, C.p[0] + sun[0] * 1e4, C.p[1] + sun[1] * 1e4, C.p[2] + sun[2] * 1e4);
    if (sp && sp[0] > -W * 0.6 && sp[0] < W * 1.6 && sp[1] > -H * 0.4 && sp[1] < H * 1.4) {
      const hw = W / 2, hh = H / 2, N = 28;
      for (let y = 0; y < hh; y++) for (let x = 0; x < hw; x++) {
        const fx = x * 2 + 1, fy = y * 2 + 1;
        let acc = 0, wsum = 0, wgt = 1;
        for (let k = 0; k < N; k++) {
          const tt = (k + hash2(x, y) * 0.9) / N;
          const sx = Math.round(fx + (sp[0] - fx) * tt), sy = Math.round(fy + (sp[1] - fy) * tt);
          if (sx >= 0 && sy >= 0 && sx < W && sy < H) { const j = sy * W + sx; if (ids[j] === 0) acc += wgt * (0.3 + glow[j] * 2.5); }
          wsum += wgt; wgt *= 0.96;
        }
        const dd = Math.hypot(fx - sp[0], fy - sp[1]) / H;
        shaft[y * hw + x] = (acc / wsum) * Math.exp(-dd * 1.6);
      }
    }
  }

  // ---------- bloom: quarter-res bright pass, blurred ----------
  const bw = W / 4, bh = H / 4;
  let bl = new Float32Array(bw * bh * 3);
  for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++) {
    let r = 0, g = 0, b = 0;
    for (let yy = 0; yy < 4; yy++) for (let xx = 0; xx < 4; xx++) {
      const i = (y * 4 + yy) * W + x * 4 + xx;
      const gg = glow[i];
      if (gg > 0) { r += col[i * 3] * gg; g += col[i * 3 + 1] * gg; b += col[i * 3 + 2] * gg; }
    }
    bl[(y * bw + x) * 3] = r / 16; bl[(y * bw + x) * 3 + 1] = g / 16; bl[(y * bw + x) * 3 + 2] = b / 16;
  }
  const blurPass = (src, horiz, rad) => {
    const dst = new Float32Array(src.length);
    for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++) {
      let r = 0, g = 0, b = 0, n = 0;
      for (let k = -rad; k <= rad; k++) {
        const xx = horiz ? x + k : x, yy = horiz ? y : y + k;
        if (xx < 0 || yy < 0 || xx >= bw || yy >= bh) continue;
        const j = (yy * bw + xx) * 3; r += src[j]; g += src[j + 1]; b += src[j + 2]; n++;
      }
      const i = (y * bw + x) * 3; dst[i] = r / n; dst[i + 1] = g / n; dst[i + 2] = b / n;
    }
    return dst;
  };
  for (let k = 0; k < 2; k++) { bl = blurPass(bl, true, 3); bl = blurPass(bl, false, 3); }
  const bloomAmt = sc.bloom == null ? 1.6 : sc.bloom;

  // ---------- composite + colour grade ----------
  const G = P.grade;
  for (let py = 0; py < H; py++) for (let px = 0; px < W; px++) {
    const i = py * W + px;
    let r = col[i * 3], g = col[i * 3 + 1], b = col[i * 3 + 2];
    // bilinear bloom sample
    const bx = clamp((px + 0.5) / 4 - 0.5, 0, bw - 1.001), by = clamp((py + 0.5) / 4 - 0.5, 0, bh - 1.001);
    const ix = Math.floor(bx), iy = Math.floor(by), fx = bx - ix, fy = by - iy;
    const j00 = (iy * bw + ix) * 3, j10 = j00 + 3, j01 = j00 + bw * 3, j11 = j01 + 3;
    for (let c = 0; c < 3; c++) {
      const bv = mix(mix(bl[j00 + c], bl[j10 + c], fx), mix(bl[j01 + c], bl[j11 + c], fx), fy);
      const v = c === 0 ? r : c === 1 ? g : b;
      const nv = v + bv * bloomAmt;
      if (c === 0) r = nv; else if (c === 1) g = nv; else b = nv;
    }
    if (shaftAmt > 0) {
      const s = shaft[(py >> 1) * (W / 2) + (px >> 1)] * shaftAmt;
      r += s * P.shaft[0]; g += s * P.shaft[1]; b += s * P.shaft[2];
    }
    // grade: pull toward the film's amber, map black->warm dark, white->paper
    const lum = 0.3 * r + 0.59 * g + 0.11 * b;
    r = mix(r, lum * G.tint[0], G.amt); g = mix(g, lum * G.tint[1], G.amt); b = mix(b, lum * G.tint[2], G.amt);
    r = G.lo[0] + r * (G.hi[0] - G.lo[0]); g = G.lo[1] + g * (G.hi[1] - G.lo[1]); b = G.lo[2] + b * (G.hi[2] - G.lo[2]);
    // soft shoulder so highlights stay paper-white, not clipped
    r = r > 0.85 ? 0.85 + (1 - Math.exp(-(r - 0.85) * 4)) * 0.15 : r;
    g = g > 0.85 ? 0.85 + (1 - Math.exp(-(g - 0.85) * 4)) * 0.15 : g;
    b = b > 0.85 ? 0.85 + (1 - Math.exp(-(b - 0.85) * 4)) * 0.15 : b;
    out[i * 4] = r * 255; out[i * 4 + 1] = g * 255; out[i * 4 + 2] = b * 255; out[i * 4 + 3] = 255;
  }
  return out;
}

module.exports = { render, project, makeCam, W, H, bayer };
