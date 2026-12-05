// A neck for the cutaway shots: a stack of vertebrae along y (bottom to top), each a centrum with two wide wings that
// each carry one big round hole (the foramen the artery runs through) and a spinous nub at the back, joined by a pale
// cord. Every vertebra is turned about the axis by yaws[i]; an optional skull sits on top; an optional artery (a thin
// crimson tube) threads the right-hand holes, with slack, and optional blood pools (sacs) swell beside it.
import { sdfObject, sdEllipsoid, sdSphere, sdCapsule, sdRoundCone, sdRoundBox, sdCylinder, smin, smax, setPart, noise3 } from "../../../../toolkits/pixel-space/kit/sdf.js";

const IVORY = [0.9, 0.84, 0.68], SAND = [0.88, 0.72, 0.5], CORD = [0.34, 0.68, 0.86], BLOOD = [0.9, 0.07, 0.15];
const { cos, sin, sqrt, min, max, abs } = Math;

/**
 * n vertebrae of pitch dy, radius R (wings reach about 1.4 R), hole radius holeK*R. yaws: array of n radians.
 * flash(i) -> 0..1 emission and lift. artery: { r, slack 0-1 } or null. sacs: [{ i, fill }] (index of the vertebra, 0-1).
 * skull: { kind: "owl"|"human", yaw } or null.
 */
export function spine({ n, dy, R, yaws, holeK = 0.3, x0 = 0, y0 = 0, flash = () => 0, artery = null, sacs = [], skull = null, tint = 0, id = "spine", glow = 0, tubeThrough = true, pulse = null }) {
  const h = dy * 0.3, hole = holeK * R;
  const cs = yaws.map(cos), sn = yaws.map(sin);
  const hx = 0.95 * R;
  // hole centres (world xz of the right-hand hole at every vertebra) and the artery path through them
  const cx = yaws.map((_, i) => cs[i] * hx), cz = yaws.map((_, i) => -sn[i] * hx);
  const ay = (i) => y0 + (i + 0.5) * dy;
  let pathX = cx.slice(), pathZ = cz.slice();
  if (artery) {
    // smooth the path (moving average over 5) and blend between "through the hole centres" and the smooth line by slack
    const avg = (a, i) => { let s = 0, c = 0; for (let k = -2; k <= 2; k++) { const j = i + k; if (j >= 0 && j < n) { s += a[j]; c++; } } return s / c; };
    pathX = cx.map((v, i) => v + (avg(cx, i) - v) * artery.slack);
    pathZ = cz.map((v, i) => v + (avg(cz, i) - v) * artery.slack);
  }
  const topY = y0 + n * dy;
  const sacPos = sacs.map((s) => ({ i: s.i, fill: s.fill, side: s.side ?? ((s.i & 1) ? 1 : -1) }));
  const map = (x, y, z) => {
    const px = x - x0;
    let d = 1e9, pid = 0;
    const i0 = max(0, min(n - 1, Math.floor((y - y0) / dy)));
    for (let i = max(0, i0 - 1); i <= min(n - 1, i0 + 1); i++) {
      const f = flash(i);
      const yc = ay(i) + f * 0.04;
      const lx = cs[i] * px + sn[i] * z, lz = -sn[i] * px + cs[i] * z, ly = y - yc;
      let dv = sdCylinder(lx, ly, lz, R * 0.5, h) - 0.02;
      const dw = sdRoundBox(lx, ly, lz - R * 0.0, R * 1.42, h, R * 0.44, min(h * 0.9, 0.06));
      const dn = sdRoundCone(lx, ly, lz, 0, 0, -R * 0.5, 0, h * 0.1, -R * 1.0, h * 0.75, h * 0.4);
      dv = smin(dv, min(dw, dn), 0.05);
      // the two foramina: big round holes through the wings
      for (let s = -1; s <= 1; s += 2) dv = smax(dv, -(sqrt((lx - s * hx) ** 2 + lz * lz) - hole), 0.02);
      if (dv < d) { d = dv; pid = 10 + i; }
    }
    // the cord through the middle
    {
      const dc = sdCapsule(px, y, z, 0, y0 - dy * 0.3, 0, 0, topY, 0, R * 0.24);
      if (dc < d) { d = dc; pid = 3; }
    }
    if (artery) {
      let da = 1e9;
      for (let i = max(0, i0 - 2); i <= min(n - 2, i0 + 1); i++) da = min(da, sdCapsule(px, y, z, pathX[i], ay(i), pathZ[i], pathX[i + 1], ay(i + 1), pathZ[i + 1], artery.r));
      if (i0 >= n - 2) da = min(da, sdCapsule(px, y, z, pathX[n - 1], ay(n - 1), pathZ[n - 1], pathX[n - 1], topY + 0.3, pathZ[n - 1], artery.r));
      if (i0 <= 1) da = min(da, sdCapsule(px, y, z, pathX[0], ay(0), pathZ[0], pathX[0], y0 - 0.3, pathZ[0], artery.r));
      for (const s of sacPos) {
        if (s.fill <= 0.01) continue;
        const sx = pathX[s.i] + s.side * 0.05 * R, sz = pathZ[s.i];
        da = smin(da, sdSphere(px - sx - s.side * 0.12 * R * s.fill, y - ay(s.i), z - sz - 0.0, artery.r * 1.5 + 0.2 * R * s.fill), artery.r * 2);
      }
      if (da < d) { d = da; pid = 2; }
    }
    if (skull) {
      const yw = yaws[n - 1];
      const sx = cos(yw) * px + sin(yw) * z, sz = -sin(yw) * px + cos(yw) * z;
      const owl = skull.kind === "owl";
      const rk = R * 1.15;
      const ys = y - topY - rk * 0.55;
      let ds = sdEllipsoid(sx, ys, sz, rk * (owl ? 0.9 : 0.85), rk * 0.65, rk * (owl ? 0.9 : 1.0));
      let sp = 0;
      if (owl) {
        const db = sdRoundCone(sx, ys, sz, 0, -0.04, rk * 0.8, 0, -rk * 0.3, rk * 1.3, rk * 0.18, rk * 0.03);
        if (db < ds) sp = 1;
        ds = smin(ds, db, 0.05);
        for (let s = -1; s <= 1; s += 2) ds = smax(ds, -sdSphere(sx - s * rk * 0.42, ys + 0.0, sz - rk * 0.62, rk * 0.28), 0.04);
      } else {
        ds = smin(ds, sdEllipsoid(sx, ys - rk * 0.4, sz - rk * 0.45, rk * 0.5, rk * 0.3, rk * 0.55), rk * 0.1);
        for (let s = -1; s <= 1; s += 2) ds = smax(ds, -sdSphere(sx - s * rk * 0.34, ys - rk * 0.0, sz - rk * 0.82, rk * 0.23), 0.04);
      }
      if (ds < d) { d = ds; pid = sp ? 1 : 4; }
    }
    setPart(pid);
    return d;
  };
  const material = (h) => {
    h.spec = 0.15; h.wrap = 0.3; h.rim = 1.0;
    const nz = noise3(h.x * 22, h.y * 22, h.z * 22, 4);
    if (h.part >= 10) {
      const i = h.part - 10;
      const c = (i & 1) ? SAND : IVORY;
      const k = 0.94 + 0.08 * nz;
      h.r = c[0] * k; h.g = c[1] * k; h.b = c[2] * k;
      const f = flash(i);
      if (f > 0) { h.r += f * 0.5; h.g += f * 0.4; h.b += f * 0.05; h.er = f * 0.7; h.eg = f * 0.5; h.eb = f * 0.08; }
      if (glow > 0) { h.er = (h.er || 0) + glow * 0.12; h.eg = (h.eg || 0) + glow * 0.1; h.eb = (h.eb || 0) + glow * 0.05; }
    } else if (h.part === 3) { h.r = CORD[0]; h.g = CORD[1]; h.b = CORD[2]; }
    else if (h.part === 2) { h.r = BLOOD[0]; h.g = BLOOD[1]; h.b = BLOOD[2]; h.spec = 0.8; h.shin = 30; h.er = 0.35; h.eg = 0.0; h.eb = 0.03; h.wrap = 0.4; if (pulse) { const pu = pulse(h.y); h.r += pu * 0.1; h.g += pu * 0.55; h.b += pu * 0.35; h.er += pu * 1.0; h.eg += pu * 0.5; h.eb += pu * 0.25; } }
    else if (h.part === 1) { h.r = 0.45; h.g = 0.4; h.b = 0.35; }
    else { h.r = IVORY[0] * (0.94 + 0.06 * nz); h.g = IVORY[1] * (0.94 + 0.06 * nz); h.b = IVORY[2] * (0.94 + 0.06 * nz); }
  };
  void tint; void tubeThrough;
  const obj = sdfObject({ map, bound: [x0, (y0 + topY) / 2 + R, 0, (topY - y0) / 2 + R * 4], material, id });
  /** [x, z] of the artery centre line at height y (world). */
  obj.pathAt = (yy) => {
    const f = Math.max(0, Math.min(n - 1, (yy - y0) / dy - 0.5));
    const i = Math.min(n - 2, Math.floor(f)), u = f - i;
    return n < 2 ? [x0 + pathX[0], pathZ[0]] : [x0 + pathX[i] + (pathX[i + 1] - pathX[i]) * u, pathZ[i] + (pathZ[i + 1] - pathZ[i]) * u];
  };
  return obj;
}
