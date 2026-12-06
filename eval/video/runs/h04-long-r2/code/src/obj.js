// Object builder: groups of SDF primitives, smooth-unioned. Compiled into flat Float64Arrays.
import { MI } from './palette.js';

export const STR = 20; // [type, k, mat, params..., tag at 19]
const m = (name) => { const i = MI[name]; if (i === undefined) throw new Error('mat ' + name); return i; };

export class Obj {
  constructor(name = '') { this.name = name; this.groups = []; this.cur = null; this.custom = null; }
  group(k = 0) { this.cur = { prims: [], bounds: [], k }; this.groups.push(this.cur); return this; }
  _add(arr, bc, br) { if (!this.cur) this.group(0); this.cur.prims.push(arr); this.cur.bounds.push([bc, br]); return this; }
  sphere(c, r, mat, k = 0, tag = 0) {
    const a = new Array(STR).fill(0); a[0] = 0; a[1] = k; a[2] = m(mat); a[3] = c[0]; a[4] = c[1]; a[5] = c[2]; a[6] = r; a[19] = tag;
    return this._add(a, c, r + k);
  }
  capsule(p, q, r, mat, k = 0, tag = 0) {
    const a = new Array(STR).fill(0); a[0] = 1; a[1] = k; a[2] = m(mat);
    a[3] = p[0]; a[4] = p[1]; a[5] = p[2]; a[6] = q[0]; a[7] = q[1]; a[8] = q[2]; a[9] = r; a[19] = tag;
    const c = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2];
    return this._add(a, c, Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]) / 2 + r + k);
  }
  cone(p, q, r1, r2, mat, k = 0, tag = 0) {
    const L = Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]);
    if (L < Math.abs(r1 - r2) + 1e-4) return this.sphere(r1 > r2 ? p : q, Math.max(r1, r2), mat, k, tag);
    const a = new Array(STR).fill(0); a[0] = 2; a[1] = k; a[2] = m(mat);
    a[3] = p[0]; a[4] = p[1]; a[5] = p[2]; a[6] = q[0]; a[7] = q[1]; a[8] = q[2]; a[9] = r1; a[10] = r2; a[19] = tag;
    const c = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2];
    return this._add(a, c, L / 2 + Math.max(r1, r2) + k);
  }
  // axes ex, ey, ez: orthonormal world vectors of the local frame
  ellipsoid(c, ex, ey, ez, rx, ry, rz, mat, k = 0, tag = 0) {
    const a = new Array(STR).fill(0); a[0] = 3; a[1] = k; a[2] = m(mat);
    a[3] = c[0]; a[4] = c[1]; a[5] = c[2];
    a[6] = ex[0]; a[7] = ex[1]; a[8] = ex[2]; a[9] = ey[0]; a[10] = ey[1]; a[11] = ey[2]; a[12] = ez[0]; a[13] = ez[1]; a[14] = ez[2];
    a[15] = rx; a[16] = ry; a[17] = rz; a[19] = tag;
    return this._add(a, c, Math.max(rx, ry, rz) + k);
  }
  box(c, ex, ey, ez, bx, by, bz, r, mat, k = 0, tag = 0) {
    const a = new Array(STR).fill(0); a[0] = 4; a[1] = k; a[2] = m(mat);
    a[3] = c[0]; a[4] = c[1]; a[5] = c[2];
    a[6] = ex[0]; a[7] = ex[1]; a[8] = ex[2]; a[9] = ey[0]; a[10] = ey[1]; a[11] = ey[2]; a[12] = ez[0]; a[13] = ez[1]; a[14] = ez[2];
    a[15] = bx; a[16] = by; a[17] = bz; a[18] = r; a[19] = tag;
    return this._add(a, c, Math.hypot(bx, by, bz) + k);
  }
  torus(c, ex, ey, ez, R, r, mat, k = 0, tag = 0) {
    const a = new Array(STR).fill(0); a[0] = 5; a[1] = k; a[2] = m(mat);
    a[3] = c[0]; a[4] = c[1]; a[5] = c[2];
    a[6] = ex[0]; a[7] = ex[1]; a[8] = ex[2]; a[9] = ey[0]; a[10] = ey[1]; a[11] = ey[2]; a[12] = ez[0]; a[13] = ez[1]; a[14] = ez[2];
    a[15] = R; a[16] = r; a[19] = tag;
    return this._add(a, c, R + r + k);
  }
  // custom SDF: fn(x,y,z)->d ; detail(x,y,z)->matIndex ; bounding sphere
  setCustom(fn, detail, c, r) { this.custom = { fn, detail }; this.bc = c; this.br = r; return this; }

  compile() {
    if (this.custom) { this.cx = this.bc[0]; this.cy = this.bc[1]; this.cz = this.bc[2]; this.r = this.br; return this; }
    const gs = [];
    for (const g of this.groups) {
      if (!g.prims.length) continue;
      const n = g.prims.length;
      const data = new Float64Array(n * STR);
      g.prims.forEach((p, i) => data.set(p, i * STR));
      // bounding sphere: centroid of prim centers, radius covering all
      let cx = 0, cy = 0, cz = 0;
      for (const [c] of g.bounds) { cx += c[0]; cy += c[1]; cz += c[2]; }
      cx /= n; cy /= n; cz /= n;
      let r = 0;
      for (const [c, br] of g.bounds) r = Math.max(r, Math.hypot(c[0] - cx, c[1] - cy, c[2] - cz) + br);
      gs.push({ data, n, cx, cy, cz, r: r + g.k, k: g.k });
    }
    this.cg = gs;
    let cx = 0, cy = 0, cz = 0;
    for (const g of gs) { cx += g.cx; cy += g.cy; cz += g.cz; }
    cx /= gs.length; cy /= gs.length; cz /= gs.length;
    let r = 0;
    for (const g of gs) r = Math.max(r, Math.hypot(g.cx - cx, g.cy - cy, g.cz - cz) + g.r);
    this.cx = cx; this.cy = cy; this.cz = cz; this.r = r;
    return this;
  }
}
