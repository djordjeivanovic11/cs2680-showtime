// Backgrounds as functions of ray direction: banded dawn sky, far foliage, bokeh. Returns [r,g,b,skyBright].
import { bayer, fbm, hash, norm, sat, smoothstep } from './core.js';
import { ROLE } from './palette.js';

const S = ROLE.sky;
function rampInto(v, out) { // 0..1 -> 5-stop sky ramp
  v = sat(v) * (S.length - 1); const i = Math.min(S.length - 2, Math.floor(v)); const f = v - i;
  const a = S[i], b = S[i + 1];
  out[0] = a[0] + (b[0] - a[0]) * f; out[1] = a[1] + (b[1] - a[1]) * f; out[2] = a[2] + (b[2] - a[2]) * f;
}

export function makeBg(opt = {}) {
  const sun = norm(opt.sunDir || [-0.5, 0.45, 0.75]);
  const seed = opt.seed || 1;
  const foliage = opt.foliage ?? true;
  const time = opt.time || 0;
  const bokeh = [];
  const nb = opt.bokeh ?? 26;
  for (let k = 0; k < nb; k++) {
    const bd = opt.bokehDir ? norm(opt.bokehDir) : sun;
    const az = (hash(k, seed, 1) - 0.5) * 2.4 + Math.atan2(bd[0], bd[2]);
    const el = (hash(k, seed, 2) - 0.45) * 1.1 + 0.02 * Math.sin(time * 0.5 + k);
    const d = norm([Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)]);
    bokeh.push({ d, r: 0.012 + hash(k, seed, 3) * (opt.bokehSize || 0.03), b: 0.08 + hash(k, seed, 4) * 0.16 });
  }
  const levels = opt.levels || 7;
  const lift = opt.lift ?? 0;
  return function bg(dx, dy, dz, i, j, out) {
    const g = dx * sun[0] + dy * sun[1] + dz * sun[2];
    // base gradient: brighter toward the sun and upward
    const gg = Math.max(0, g);
    let v = 0.17 + dy * 0.12 + Math.pow(gg, 16) * 0.5 + Math.pow(gg, 3) * 0.32 + lift;
    // far foliage silhouettes (two depth layers)
    let leaf = 0;
    if (foliage) {
      const az = Math.atan2(dx, dz), el = Math.asin(Math.max(-1, Math.min(1, dy)));
      const n1 = fbm(az * 2.2 + 3, el * 2.6 + time * 0.01, seed, 4);
      const n2 = fbm(az * 4.0 - 7, el * 4.2, seed + 9, 3);
      const edge1 = 0.52 + el * 0.55, edge2 = 0.6 + el * 0.25;
      if (n1 > edge1) leaf = 0.55; else if (n2 > edge2) leaf = 0.3;
      v -= leaf * (0.3 - Math.max(0, g) * 0.15);
    }
    // bokeh discs of sun through leaves
    let bk = 0;
    for (let k = 0; k < bokeh.length; k++) {
      const bo = bokeh[k];
      const c = dx * bo.d[0] + dy * bo.d[1] + dz * bo.d[2];
      if (c < 0.9) continue;
      const ang = Math.sqrt(Math.max(0, 2 - 2 * c));
      if (ang < bo.r) bk = Math.max(bk, bo.b * (ang > bo.r * 0.75 ? 0.75 : 1));
    }
    v += bk;
    const bt = bayer(i, j);
    let q = Math.floor(v * levels + bt * 0.999) / levels;
    rampInto(q, out);
    const core = g > 0.9985 ? 1 : 0;
    if (core) { out[0] = ROLE.paper[0]; out[1] = ROLE.paper[1]; out[2] = ROLE.paper[2]; }
    out[3] = leaf > 0 && !core ? 0 : sat((Math.pow(Math.max(0, g), 10) * 0.9 + bk * 0.6 + core));
  };
}
