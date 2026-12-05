// A human brain in lateral view for the SDF renderer (kit/sdf.js), 2026-11-13 (Why Arcade "contagious-yawn"): a pink cerebrum with wormy
// folds (ridged noise cut into the surface), a frontal bulge, a temporal lobe, a lateral groove, a cerebellum and a brain stem, with
// up to three regions that can glow (a soft emissive spot painted on the surface at a head-space point). Front is +x, the viewer sits at +z
// (the left side of the brain shows). Schematic, not a medical model: region positions are approximate and the film labels them as areas.
// brain({ pos, scale, yaw, glows: [{ at: [x,y,z], r, k 0-1, color }], id }) -> sdfObject
import { sdfObject, sdEllipsoid, sdCapsule, smin, noise3, setPart, mixCol, smoothstep, clamp01 } from "./sdf.js";
import { rotY, ap3, tr3 } from "./sdf-assets.js";
const { abs, sqrt, min, max, sin, cos } = Math;

export const BRAIN_SPOTS = { frontal: [1.05, 0.2, 0.78], temporal: [-0.55, 0.12, 0.98], hint: [0.0, 0.8, 0.8] };
export function brain({ pos = [0, 0, 0], scale = 1, yaw = 0, glows = [], id = "brain" } = {}) {
  const RT = tr3(rotY(yaw)), tmp = [0, 0, 0];
  const map = (px, py, pz) => {
    ap3(RT, px, py, pz, tmp);
    const x = tmp[0], y = tmp[1], z = tmp[2];
    let d = sdEllipsoid(x, y, z, 1.7, 1.08, 1.15);
    d = smin(d, sdEllipsoid(x - 0.75, y + 0.02, z, 1.0, 0.95, 1.0), 0.35);                 // frontal bulge
    d = smin(d, sdEllipsoid(x - 0.1, y + 0.62, z, 1.05, 0.42, 1.0), 0.28);                   // temporal lobe underneath
    const ridge = 1 - abs(2 * noise3(x * 3.6, y * 3.6, z * 3.6, 7) - 1);
    const ridge2 = 1 - abs(2 * noise3(x * 8.0, y * 8.0, z * 8.0, 9) - 1);
    d += 0.06 - 0.075 * ridge - 0.03 * ridge2;
    let pid = 1, best = d;
    const cb = sdEllipsoid(x + 1.05, y + 0.78, z, 0.72, 0.42, 0.8) + 0.02 - 0.03 * (1 - abs(2 * noise3(x * 12, y * 30, z * 12, 4) - 1));
    if (cb < best) { best = cb; pid = 2; }
    const st = sdCapsule(x, y, z, -0.15, -0.45, 0, -0.3, -1.15, 0, 0.23);
    if (st < best) { best = st; pid = 3; }
    setPart(pid);
    return min(best, d + 0.0 * best);
  };
  const material = (h) => {
    ap3(RT, h.lx, h.ly, h.lz, tmp);
    const x = tmp[0], y = tmp[1], z = tmp[2];
    const ridge = 1 - abs(2 * noise3(x * 3.6, y * 3.6, z * 3.6, 7) - 1);
    h.spec = 0.35; h.shin = 24; h.wrap = 0.4;
    let c;
    if (h.part === 3) c = [0.86, 0.66, 0.64];
    else if (h.part === 2) c = mixCol([0.84, 0.5, 0.56], [0.66, 0.34, 0.42], 0.5 + 0.4 * sin(y * 40));
    else {
      c = mixCol([0.72, 0.38, 0.48], [0.99, 0.72, 0.74], smoothstep(0.1, 0.8, ridge));
      // the lateral groove between the frontal/parietal and the temporal lobe
      if (z > 0.3 && abs(y + 0.05 + 0.22 * (x + 0.1) * 0.6 - 0.12 * Math.sin(x * 3)) < 0.03 && x > -0.95 && x < 0.95) c = mixCol(c, [0.5, 0.2, 0.3], 0.7);
    }
    for (const g of glows) {
      const dd = sqrt((x - g.at[0]) ** 2 + (y - g.at[1]) ** 2 + (z - g.at[2]) ** 2);
      const k = (g.k ?? 1) * smoothstep(g.r, g.r * 0.35, dd);
      if (k > 0) { const col = g.color || [1.0, 0.86, 0.3]; c = mixCol(c, col, k * 0.85); h.er = (h.er || 0) + col[0] * k * 0.3; h.eg = (h.eg || 0) + col[1] * k * 0.3; h.eb = (h.eb || 0) + col[2] * k * 0.2; }
    }
    h.r = c[0]; h.g = c[1]; h.b = c[2];
  };
  return sdfObject({ map, bound: [0, -0.2, 0, 2.6], origin: pos, scale, material, id });
}
export const meta = [{ name: "sdfBrain.brain", tags: ["3d", "sdf", "body", "brain", "anatomy"], params: { yaw: "rad", glows: "[{at,r,k,color}]" }, note: "schematic lateral human brain with folds, temporal lobe, cerebellum, stem and glowing regions" }];
