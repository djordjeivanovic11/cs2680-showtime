// Sphere-tracing pixel-art renderer. renderFrame(scene) -> Uint8ClampedArray RGBA (W x H).
import { W, H, bayer, clamp, sat, smin, sdCapsule, sdRoundCone, sdEllipsoidL, sdRoundBoxL, sdTorusL, norm, cross, sub, dot } from './core.js';
import { MATS, ROLE } from './palette.js';
import { STR } from './obj.js';

const N = W * H;
const COL = new Float32Array(N * 3);
const DEPTH = new Float32Array(N);
const ID = new Int16Array(N);
const SKY = new Float32Array(N); // sky brightness for shafts
const TMP = new Float32Array(N * 3);
const TMP2 = new Float32Array(N * 3);
const OUT = new Uint8ClampedArray(N * 4);
let SHADOW_STEPS = 40;
const BGC = new Float64Array(4);

let OBJS = [];
const RET = new Float64Array(2);
let LIST = new Int32Array(64), NL = 0; // active candidate list
const CAND = new Int32Array(64); let NCAND = 0;
const SC = new Int32Array(64); let NSC = 0;

// ---------- distance evaluation ----------
function evalGroup(g, x, y, z) {
  const d = g.data; let acc = 1e9;
  for (let i = 0, o = 0; i < g.n; i++, o += STR) {
    const dp = primDist(d, o, x, y, z);
    acc = i === 0 ? dp : smin(acc, dp, d[o + 1]);
  }
  return acc;
}
function primDist(d, o, x, y, z) {
  switch (d[o]) {
    case 0: { const dx = x - d[o + 3], dy = y - d[o + 4], dz = z - d[o + 5]; return Math.sqrt(dx * dx + dy * dy + dz * dz) - d[o + 6]; }
    case 1: return sdCapsule(x, y, z, d[o + 3], d[o + 4], d[o + 5], d[o + 6], d[o + 7], d[o + 8], d[o + 9]);
    case 2: return sdRoundCone(x, y, z, d[o + 3], d[o + 4], d[o + 5], d[o + 6], d[o + 7], d[o + 8], d[o + 9], d[o + 10]);
    default: {
      const px = x - d[o + 3], py = y - d[o + 4], pz = z - d[o + 5];
      const lx = px * d[o + 6] + py * d[o + 7] + pz * d[o + 8];
      const ly = px * d[o + 9] + py * d[o + 10] + pz * d[o + 11];
      const lz = px * d[o + 12] + py * d[o + 13] + pz * d[o + 14];
      if (d[o] === 3) return sdEllipsoidL(lx, ly, lz, d[o + 15], d[o + 16], d[o + 17]);
      if (d[o] === 4) return sdRoundBoxL(lx, ly, lz, d[o + 15], d[o + 16], d[o + 17], d[o + 18]);
      return sdTorusL(lx, ly, lz, d[o + 15], d[o + 16]);
    }
  }
}
function evalObj(ob, x, y, z) {
  if (ob.custom) return ob.custom.fn(x, y, z);
  const gs = ob.cg; let acc = 1e9;
  for (let i = 0; i < gs.length; i++) {
    const g = gs[i];
    const dx = x - g.cx, dy = y - g.cy, dz = z - g.cz;
    const db = Math.sqrt(dx * dx + dy * dy + dz * dz) - g.r;
    if (i > 0 && db >= acc + g.k) continue;
    const dg = db > g.r * 0.3 ? db : evalGroup(g, x, y, z);
    acc = i === 0 ? dg : smin(acc, dg, g.k);
  }
  return acc;
}
function map(x, y, z) {
  let best = 1e9;
  for (let i = 0; i < NL; i++) {
    const ob = OBJS[LIST[i]];
    const dx = x - ob.cx, dy = y - ob.cy, dz = z - ob.cz;
    const db = Math.sqrt(dx * dx + dy * dy + dz * dz) - ob.r;
    if (db >= best) continue;
    const d = db > ob.r * 0.3 ? db : evalObj(ob, x, y, z);
    if (d < best) best = d;
  }
  return best;
}
// detail: which object / prim is nearest at a surface point
const DET = new Float64Array(8); // obj, mat, tag, lx, ly, lz, h
function mapDetail(x, y, z) {
  let best = 1e9;
  for (let i = 0; i < NL; i++) {
    const oi = LIST[i], ob = OBJS[oi];
    if (ob.custom) {
      const d = ob.custom.fn(x, y, z);
      if (d < best) { best = d; DET[0] = oi; DET[1] = ob.custom.detail(x, y, z); DET[2] = 0; }
      continue;
    }
    for (const g of ob.cg) {
      const dx = x - g.cx, dy = y - g.cy, dz = z - g.cz;
      if (Math.sqrt(dx * dx + dy * dy + dz * dz) - g.r > best) continue;
      const dd = g.data;
      for (let k = 0, o = 0; k < g.n; k++, o += STR) {
        const dp = primDist(dd, o, x, y, z);
        if (dp < best) {
          best = dp; DET[0] = oi; DET[1] = dd[o + 2]; DET[2] = dd[o + 19];
          const ty = dd[o];
          if (ty === 1 || ty === 2) {
            const ax = dd[o + 3], ay = dd[o + 4], az = dd[o + 5];
            const bx = dd[o + 6] - ax, by = dd[o + 7] - ay, bz = dd[o + 8] - az;
            DET[6] = sat(((x - ax) * bx + (y - ay) * by + (z - az) * bz) / (bx * bx + by * by + bz * bz));
          } else if (ty >= 3) {
            const px = x - dd[o + 3], py = y - dd[o + 4], pz = z - dd[o + 5];
            DET[3] = (px * dd[o + 6] + py * dd[o + 7] + pz * dd[o + 8]) / (dd[o + 15] || 1);
            DET[4] = (px * dd[o + 9] + py * dd[o + 10] + pz * dd[o + 11]) / (dd[o + 16] || 1);
            DET[5] = (px * dd[o + 12] + py * dd[o + 13] + pz * dd[o + 14]) / (dd[o + 17] || 1);
          } else { DET[3] = x - dd[o + 3]; DET[4] = y - dd[o + 4]; DET[5] = z - dd[o + 5]; }
        }
      }
    }
  }
  return best;
}

function buildList(out, ox, oy, oz, dx, dy, dz, tmaxLimit) {
  // objects whose bound sphere the ray hits; returns [n, tmin, tmax]
  let n = 0, tmin = 1e9, tmax = 0;
  for (let i = 0; i < OBJS.length; i++) {
    const ob = OBJS[i];
    const cx = ox - ob.cx, cy = oy - ob.cy, cz = oz - ob.cz;
    const b = cx * dx + cy * dy + cz * dz;
    const c = cx * cx + cy * cy + cz * cz - ob.r * ob.r;
    const disc = b * b - c;
    if (disc < 0) continue;
    const s = Math.sqrt(disc);
    const t1 = -b + s; if (t1 < 0) continue;
    const t0 = -b - s; if (t0 > tmaxLimit) continue;
    out[n++] = i;
    if (t0 < tmin) tmin = t0;
    if (t1 > tmax) tmax = t1;
  }
  RET[0] = Math.max(0, tmin); RET[1] = tmax;
  return n;
}


function softShadow(px, py, pz, lx, ly, lz, unit, k) {
  NSC = buildList(SC, px, py, pz, lx, ly, lz, 1e9);
  if (NSC === 0) return 1;
  const saveL = LIST, saveN = NL; LIST = SC; NL = NSC;
  let res = 1, t = unit * 0.02;
  const tmax = RET[1];
  for (let i = 0; i < SHADOW_STEPS && t < tmax; i++) {
    const h = map(px + lx * t, py + ly * t, pz + lz * t);
    if (h < unit * 0.0005) { res = 0; break; }
    res = Math.min(res, (k * h) / t);
    if (res < 0.02) break;
    t += clamp(h, unit * 0.01, unit * 0.6);
  }
  LIST = saveL; NL = saveN;
  res = sat(res);
  return res * res * (3 - 2 * res);
}

// ---------- main ----------
export function renderFrame(scene) {
  OBJS = scene.objects.map((o) => (o.r === undefined ? o.compile() : o));
  const cam = scene.cam;
  const fwd = norm(sub(cam.target, cam.pos));
  let right = norm(cross(fwd, [0, 1, 0]));
  let up = cross(right, fwd);
  if (cam.roll) {
    const c = Math.cos(cam.roll), s = Math.sin(cam.roll);
    const r2 = [right[0] * c + up[0] * s, right[1] * c + up[1] * s, right[2] * c + up[2] * s];
    up = [up[0] * c - right[0] * s, up[1] * c - right[1] * s, up[2] * c - right[2] * s]; right = r2;
  }
  const tanH = Math.tan((cam.fov * Math.PI) / 360);
  const fpx = H / 2 / tanH;
  const [ox, oy, oz] = cam.pos;
  const L = norm(scene.light.dir);
  const [lx, ly, lz] = L;
  const unit = scene.unit || 1;
  const fogD = scene.fog ? scene.fog.density : 0;
  const fogC = scene.fog ? scene.fog.color : ROLE.fog;
  const keyI = scene.light.key ?? 0.8, skyI = scene.light.sky ?? 0.3;
  const pixAng = 1 / fpx;
  const maxSteps = scene.maxSteps || 140;
  const tFar = scene.far || 1e4;
  const outline = scene.outline ?? true;
  SHADOW_STEPS = scene.shadowSteps || 40;

  for (let j = 0; j < H; j++) {
    const vy = (H / 2 - (j + 0.5)) / fpx;
    for (let i = 0; i < W; i++) {
      const vx = (i + 0.5 - W / 2) / fpx;
      let dx = fwd[0] + right[0] * vx + up[0] * vy;
      let dy = fwd[1] + right[1] * vx + up[1] * vy;
      let dz = fwd[2] + right[2] * vx + up[2] * vy;
      const il = 1 / Math.sqrt(dx * dx + dy * dy + dz * dz); dx *= il; dy *= il; dz *= il;
      const p = j * W + i;
      NL = buildList(CAND, ox, oy, oz, dx, dy, dz, tFar); LIST = CAND;
      let hit = false, t = 0;
      if (NL > 0) {
        t = RET[0]; const tmax = Math.min(RET[1], tFar);
        for (let s = 0; s < maxSteps; s++) {
          const d = map(ox + dx * t, oy + dy * t, oz + dz * t);
          const eps = pixAng * t * 0.5;
          if (d < eps) { hit = true; break; }
          t += d * 0.92;
          if (t > tmax) break;
        }
      }
      if (!hit) {
        const c = BGC; scene.bg(dx, dy, dz, i, j, c);
        COL[p * 3] = c[0]; COL[p * 3 + 1] = c[1]; COL[p * 3 + 2] = c[2];
        DEPTH[p] = Infinity; ID[p] = -1; SKY[p] = c[3] || 0;
        continue;
      }
      const hx = ox + dx * t, hy = oy + dy * t, hz = oz + dz * t;
      // normal (tetrahedron)
      const e = Math.max(pixAng * t * 0.3, unit * 0.0004);
      const a1 = map(hx + e, hy - e, hz - e), a2 = map(hx - e, hy - e, hz + e);
      const a3 = map(hx - e, hy + e, hz - e), a4 = map(hx + e, hy + e, hz + e);
      let nx = a1 - a2 - a3 + a4, ny = -a1 - a2 + a3 + a4, nz = -a1 + a2 - a3 + a4;
      const nl = 1 / (Math.sqrt(nx * nx + ny * ny + nz * nz) || 1); nx *= nl; ny *= nl; nz *= nl;
      mapDetail(hx, hy, hz);
      let mi = DET[1];
      let mt = MATS[mi];
      if (mt.pattern) { mi = mt.pattern(DET[2], DET[6], DET[3], DET[4], DET[5], hx, hy, hz, scene.time); mt = MATS[mi]; }
      const objId = DET[0];
      // lighting
      const ndl = nx * lx + ny * ly + nz * lz;
      const wrap = mt.wrap;
      const diff = Math.max(0, (ndl + wrap) / (1 + wrap));
      const sh = diff > 0.001 ? softShadow(hx + nx * e * 3, hy + ny * e * 3, hz + nz * e * 3, lx, ly, lz, unit, 10) : 0;
      // ambient occlusion (3 taps)
      let occ = 0;
      for (let k = 1; k <= 3; k++) {
        const hh = unit * 0.06 * k;
        occ += (hh - map(hx + nx * hh, hy + ny * hh, hz + nz * hh)) / hh / k;
      }
      const ao = sat(1 - occ * 0.55);
      const skyl = 0.5 + 0.5 * ny;
      let lv = (keyI * diff * sh + skyI * skyl) * (0.55 + 0.45 * ao);
      const bth = bayer(i, j);
      let band = Math.floor(lv * 3 + (bth - 0.5) * 0.55);
      band = band < 0 ? 0 : band > 2 ? 2 : band;
      const base = mt.ramp[band];
      let r = base[0], g = base[1], b = base[2];
      // specular glint
      if (mt.spec) {
        let hxv = lx - dx, hyv = ly - dy, hzv = lz - dz; const hl = 1 / Math.sqrt(hxv * hxv + hyv * hyv + hzv * hzv);
        const ndh = Math.max(0, (nx * hxv + ny * hyv + nz * hzv) * hl);
        const sp = Math.pow(ndh, mt.shin) * sh;
        if (sp + (bth - 0.5) * 0.25 > mt.specT) { r = mt.spec[0]; g = mt.spec[1]; b = mt.spec[2]; }
      }
      // rim light (thin, warm, from the low sun behind)
      const ndv = -(nx * dx + ny * dy + nz * dz);
      const fres = 1 - Math.max(0, ndv);
      const back = 0.35 + 0.65 * Math.max(0, dx * lx + dy * ly + dz * lz + 0.3);
      if (Math.pow(fres, 4) * back * mt.rimAmt * (scene.rim ?? 1) > 0.42 + (bth - 0.5) * 0.12) {
        r = mt.rim[0]; g = mt.rim[1]; b = mt.rim[2];
      }
      if (mt.emit) { r += mt.emit * r; g += mt.emit * g; b += mt.emit * b; }
      // fog (quantized with dither)
      const zc = t * (dx * fwd[0] + dy * fwd[1] + dz * fwd[2]);
      if (fogD > 0) {
        let f = 1 - Math.exp(-zc * fogD);
        f = Math.floor(f * 4 + bth * 0.999) / 4;
        f = Math.min(f, scene.fog.max ?? 0.85);
        r += (fogC[0] - r) * f; g += (fogC[1] - g) * f; b += (fogC[2] - b) * f;
      }
      COL[p * 3] = r; COL[p * 3 + 1] = g; COL[p * 3 + 2] = b;
      DEPTH[p] = zc; ID[p] = objId; SKY[p] = 0;
    }
  }

  // ---------- outline pass ----------
  if (outline) {
    const ink = ROLE.ink;
    TMP.set(COL);
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      const p = j * W + i; if (ID[p] < 0) continue;
      const z = DEPTH[p], id = ID[p];
      let edge = false;
      for (let nn = 0; nn < 4; nn++) {
        const q = nn === 0 ? (i > 0 ? p - 1 : -1) : nn === 1 ? (i < W - 1 ? p + 1 : -1) : nn === 2 ? (j > 0 ? p - W : -1) : (j < H - 1 ? p + W : -1);
        if (q < 0) continue;
        const zq = DEPTH[q];
        if (ID[q] !== id ? zq > z : zq - z > z * 0.06 + unit * 0.05) { edge = true; break; }
      }
      if (edge) { TMP[p * 3] = ink[0]; TMP[p * 3 + 1] = ink[1]; TMP[p * 3 + 2] = ink[2]; }
    }
    COL.set(TMP);
  }

  const view = { ox, oy, oz, fwd, right, up, fpx, L };
  if (scene.lines) drawLines(scene, view);
  if (scene.points) drawPoints(scene, view);
  if (scene.post2d) scene.post2d(COL, DEPTH, view);
  postFX(scene, view);
  return OUT;
}

export function project(view, x, y, z) {
  const px = x - view.ox, py = y - view.oy, pz = z - view.oz;
  const zc = px * view.fwd[0] + py * view.fwd[1] + pz * view.fwd[2];
  const xc = px * view.right[0] + py * view.right[1] + pz * view.right[2];
  const yc = px * view.up[0] + py * view.up[1] + pz * view.up[2];
  return [W / 2 + (xc * view.fpx) / zc, H / 2 - (yc * view.fpx) / zc, zc];
}

// ---------- silk lines ----------
// scene.lines: Float32Array of segments [ax,ay,az,bx,by,bz,kind,alpha] ; kind 0 dry, 1 sticky, 2 anchor
function drawLines(scene, view) {
  const segs = scene.lines; const n = segs.length / 8;
  const near = 0.05;
  const silk = ROLE.silk, hot = ROLE.silkHot, glue = ROLE.glue;
  const L = view.L;
  const beadSp = scene.beadSpacing || 0.3;
  const fogD = scene.fog ? scene.fog.density : 0, fogC = scene.fog ? scene.fog.color : ROLE.fog;
  for (let s = 0; s < n; s++) {
    const o = s * 8;
    let ax = segs[o], ay = segs[o + 1], az = segs[o + 2], bx = segs[o + 3], by = segs[o + 4], bz = segs[o + 5];
    const kind = segs[o + 6], alpha0 = segs[o + 7];
    if (alpha0 <= 0) continue;
    // camera z
    const za = (ax - view.ox) * view.fwd[0] + (ay - view.oy) * view.fwd[1] + (az - view.oz) * view.fwd[2];
    const zb = (bx - view.ox) * view.fwd[0] + (by - view.oy) * view.fwd[1] + (bz - view.oz) * view.fwd[2];
    if (za < near && zb < near) continue;
    let u0 = 0, u1 = 1;
    if (za < near) u0 = (near - za) / (zb - za);
    if (zb < near) u1 = (near - za) / (zb - za);
    const sx0 = ax + (bx - ax) * u0, sy0 = ay + (by - ay) * u0, sz0 = az + (bz - az) * u0;
    const sx1 = ax + (bx - ax) * u1, sy1 = ay + (by - ay) * u1, sz1 = az + (bz - az) * u1;
    const P0 = project(view, sx0, sy0, sz0), P1 = project(view, sx1, sy1, sz1);
    if ((P0[0] < -2 && P1[0] < -2) || (P0[0] > W + 2 && P1[0] > W + 2) || (P0[1] < -2 && P1[1] < -2) || (P0[1] > H + 2 && P1[1] > H + 2)) continue;
    // glint
    let tx = bx - ax, ty = by - ay, tz = bz - az; const segLen = Math.sqrt(tx * tx + ty * ty + tz * tz) || 1e-6;
    tx /= segLen; ty /= segLen; tz /= segLen;
    const mx = (ax + bx) / 2 - view.ox, my = (ay + by) / 2 - view.oy, mz = (az + bz) / 2 - view.oz;
    const ml = Math.sqrt(mx * mx + my * my + mz * mz);
    let hx = L[0] - mx / ml, hy = L[1] - my / ml, hz = L[2] - mz / ml; const hl = Math.sqrt(hx * hx + hy * hy + hz * hz);
    const th = (tx * hx + ty * hy + tz * hz) / hl;
    const glint = Math.pow(Math.max(0, 1 - th * th), 30);
    const steps = Math.max(1, Math.ceil(Math.max(Math.abs(P1[0] - P0[0]), Math.abs(P1[1] - P0[1]))));
    const iz0 = 1 / P0[2], iz1 = 1 / P1[2];
    const worldLen = segLen * (u1 - u0);
    const zMid = (P0[2] + P1[2]) / 2;
    const pxPerUnit = view.fpx / Math.max(zMid, 0.01);
    const beadPx = beadSp * pxPerUnit;
    const thick = (scene.silkR || 0.01) * pxPerUnit;
    const fog = fogD > 0 ? Math.min(0.8, 1 - Math.exp(-zMid * fogD)) : 0;
    for (let k = 0; k <= steps; k++) {
      const u = k / steps;
      const x = Math.floor(P0[0] + (P1[0] - P0[0]) * u), y = Math.floor(P0[1] + (P1[1] - P0[1]) * u);
      if (x < 0 || y < 0 || x >= W || y >= H) continue;
      const z = 1 / (iz0 + (iz1 - iz0) * u);
      const p = y * W + x;
      if (z > DEPTH[p] - 0.002 * z) continue;
      const bt = bayer(x, y);
      let cr, cg, cb, a;
      if (kind === 1) {
        let bead;
        if (beadPx >= 2.5) { const w = (u0 + (u1 - u0) * u) * segLen / beadSp; bead = w - Math.floor(w) < 0.4; }
        else bead = ((x + y) % 3) === 0;
        if (bead) { cr = glue[0]; cg = glue[1]; cb = glue[2]; a = Math.min(1, alpha0 * (0.75 + glint)); }
        else { cr = silk[0]; cg = silk[1]; cb = silk[2]; a = alpha0 * (0.4 + glint * 0.6); }
      } else {
        const gl = glint;
        cr = silk[0] + (hot[0] - silk[0]) * gl; cg = silk[1] + (hot[1] - silk[1]) * gl; cb = silk[2] + (hot[2] - silk[2]) * gl;
        a = alpha0 * ((kind === 2 ? 0.75 : 0.5) + gl * 0.6);
      }
      if (fog > 0) { cr += (fogC[0] - cr) * fog; cg += (fogC[1] - cg) * fog; cb += (fogC[2] - cb) * fog; a *= 1 - fog * 0.5; }
      // quantized alpha with dither
      a = Math.min(1, Math.floor(a * 3 + bt) / 3);
      if (a <= 0) continue;
      COL[p * 3] += (cr - COL[p * 3]) * a; COL[p * 3 + 1] += (cg - COL[p * 3 + 1]) * a; COL[p * 3 + 2] += (cb - COL[p * 3 + 2]) * a;
      if (thick > 0.9) {
        // second pixel perpendicular to the dominant direction
        const vert = Math.abs(P1[1] - P0[1]) > Math.abs(P1[0] - P0[0]);
        const q = vert ? (x + 1 < W ? p + 1 : -1) : (y + 1 < H ? p + W : -1);
        if (q >= 0 && z <= DEPTH[q]) { COL[q * 3] += (cr - COL[q * 3]) * a; COL[q * 3 + 1] += (cg - COL[q * 3 + 1]) * a; COL[q * 3 + 2] += (cb - COL[q * 3 + 2]) * a; }
      }
    }
  }
}

// points: Float32Array [x,y,z, radiusWorld, r,g,b, alpha, shade(0/1)]
function drawPoints(scene, view) {
  const pts = scene.points; const n = pts.length / 9;
  for (let s = 0; s < n; s++) {
    const o = s * 9;
    const P = project(view, pts[o], pts[o + 1], pts[o + 2]);
    if (P[2] < 0.05) continue;
    const rpx = Math.max(0.5, (pts[o + 3] * view.fpx) / P[2]);
    const cx = P[0], cy = P[1];
    const R = Math.ceil(rpx);
    const a0 = pts[o + 7], shade = pts[o + 8];
    for (let yy = -R; yy <= R; yy++) for (let xx = -R; xx <= R; xx++) {
      const x = Math.floor(cx + xx), y = Math.floor(cy + yy);
      if (x < 0 || y < 0 || x >= W || y >= H) continue;
      const ddx = x + 0.5 - cx, ddy = y + 0.5 - cy;
      const rr = Math.sqrt(ddx * ddx + ddy * ddy);
      if (rr > rpx) continue;
      const p = y * W + x;
      if (P[2] > DEPTH[p]) continue;
      let r = pts[o + 4], g = pts[o + 5], b = pts[o + 6];
      if (shade && rpx >= 1.5) {
        // tiny lit sphere: highlight up-left, darker rim down-right
        const l = (-ddx - ddy) / rpx;
        if (l > 0.55 && rr < rpx * 0.55) { r = ROLE.paper[0]; g = ROLE.paper[1]; b = ROLE.paper[2]; }
        else if (l < -0.45) { r *= 0.62; g *= 0.55; b *= 0.45; }
      }
      const a = Math.min(1, Math.floor(a0 * 3 + bayer(x, y)) / 3);
      COL[p * 3] += (r - COL[p * 3]) * a; COL[p * 3 + 1] += (g - COL[p * 3 + 1]) * a; COL[p * 3 + 2] += (b - COL[p * 3 + 2]) * a;
      if (shade) DEPTH[p] = Math.min(DEPTH[p], P[2]);
    }
  }
}

// ---------- post: bloom, shafts, grade ----------
function boxBlur(src, dst, rad, horiz) {
  const inv = 1 / (2 * rad + 1);
  if (horiz) {
    for (let j = 0; j < H; j++) for (let c = 0; c < 3; c++) {
      let acc = 0;
      for (let k = -rad; k <= rad; k++) acc += src[(j * W + clamp(k, 0, W - 1)) * 3 + c];
      for (let i = 0; i < W; i++) {
        dst[(j * W + i) * 3 + c] = acc * inv;
        acc += src[(j * W + Math.min(W - 1, i + rad + 1)) * 3 + c] - src[(j * W + Math.max(0, i - rad)) * 3 + c];
      }
    }
  } else {
    for (let i = 0; i < W; i++) for (let c = 0; c < 3; c++) {
      let acc = 0;
      for (let k = -rad; k <= rad; k++) acc += src[(clamp(k, 0, H - 1) * W + i) * 3 + c];
      for (let j = 0; j < H; j++) {
        dst[(j * W + i) * 3 + c] = acc * inv;
        acc += src[(Math.min(H - 1, j + rad + 1) * W + i) * 3 + c] - src[(Math.max(0, j - rad) * W + i) * 3 + c];
      }
    }
  }
}

function postFX(scene, view) {
  const pf = scene.post || {};
  // bloom
  const thr = pf.bloomThr ?? 0.78, bs = pf.bloom ?? 0.55;
  for (let p = 0; p < N; p++) {
    const r = COL[p * 3], g = COL[p * 3 + 1], b = COL[p * 3 + 2];
    const l = 0.3 * r + 0.59 * g + 0.11 * b;
    const k = l > thr ? (l - thr) / (1 - thr) : 0;
    TMP[p * 3] = r * k; TMP[p * 3 + 1] = g * k; TMP[p * 3 + 2] = b * k;
  }
  boxBlur(TMP, TMP2, 5, true); boxBlur(TMP2, TMP, 5, false);
  boxBlur(TMP, TMP2, 5, true); boxBlur(TMP2, TMP, 5, false);
  // shafts toward sun
  let sunX = -1e9, sunY = 0, shafts = pf.shafts ?? 0;
  if (shafts > 0 && scene.sunDir) {
    const sd = norm(scene.sunDir);
    const P = project(view, view.ox + sd[0] * 1000, view.oy + sd[1] * 1000, view.oz + sd[2] * 1000);
    if (P[2] > 0) { sunX = P[0]; sunY = P[1]; } else shafts = 0;
  }
  const NS = 22;
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const p = j * W + i;
    const bt = bayer(i, j);
    let r = COL[p * 3], g = COL[p * 3 + 1], b = COL[p * 3 + 2];
    // quantized bloom add
    let br = TMP[p * 3], bg = TMP[p * 3 + 1], bb = TMP[p * 3 + 2];
    const bl = Math.max(br, bg, bb);
    if (bl > 0.001) {
      const q = Math.floor((bl * bs) * 5 + bt) / 5;
      const sc = q / bl;
      r += br * sc; g += bg * sc; b += bb * sc;
    }
    if (shafts > 0) {
      let acc = 0, wsum = 0;
      const ddx = (sunX - i) / NS * 0.85, ddy = (sunY - j) / NS * 0.85;
      let x = i + ddx * bt, y = j + ddy * bt, w = 1;
      for (let k = 0; k < NS; k++) {
        const xi = x | 0, yi = y | 0;
        if (xi >= 0 && yi >= 0 && xi < W && yi < H) acc += SKY[yi * W + xi] * w;
        wsum += w; w *= 0.94; x += ddx; y += ddy;
      }
      let s = (acc / wsum) * shafts;
      s = Math.floor(s * 6 + bt) / 6;
      if (s > 0) { r += 1.0 * s; g += 0.82 * s; b += 0.5 * s; }
    }
    // grade toward amber; shadows warm dark, highlights paper
    const l = 0.3 * r + 0.59 * g + 0.11 * b;
    const ga = pf.grade ?? 0.28;
    r += (l * 1.18 - r) * ga; g += (l * 0.96 - g) * ga; b += (l * 0.62 - b) * ga;
    const wd = ROLE.warmDark, pw = ROLE.paper;
    r = wd[0] + sat(r) * (pw[0] - wd[0]);
    g = wd[1] + sat(g) * (pw[1] - wd[1]);
    b = wd[2] + sat(b) * (pw[2] - wd[2]);
    OUT[p * 4] = r * 255; OUT[p * 4 + 1] = g * 255; OUT[p * 4 + 2] = b * 255; OUT[p * 4 + 3] = 255;
  }
}
