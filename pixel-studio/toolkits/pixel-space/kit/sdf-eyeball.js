// A cut-open vertebrate eyeball for the SDF renderer (kit/sdf.js), 2026-11-13 (Why Arcade "reindeer-eyes"): a section through the
// eye along its axis, so the layers can be shown working. Local space: radius 1, the front (the pupil) toward +x, the cut plane z = 0
// (the half with z > 0 is removed, so a camera on +z sees the cut face and the inside of the back half). Layers by radius, from the
// outside in: sclera (the white wall), tapetum (the mirror layer, glowing in `shine`), retina (rose). Front: a pale lens behind an
// iris disc with a round pupil, a ring-shaped drain at the iris root, and the cornea left as an open window (a transparent glass).
// pose = { pos, scale, yaw (radians about +y), cut 0-1 (1 = open section), slab (> 0: keep only a slice |z| < slab, a flat diagram), pupil 0-1 (pupil radius / iris radius), fold 0-1 (the
//   iris bunches forward over the drain), drain 0 (blocked, red) .. 1 (open, teal), bulge 0-1 (the whole eye swells a few percent),
//   shine [r,g,b] (the tapetum's glow colour), glow 0-1 }
// Pure function of the pose.
import { sdfObject, sdEllipsoid, sdTorus, smin, setPart, clamp01, mix, mixCol, smoothstep, noise3, render3d } from "./sdf.js";

const { sqrt, abs, max, min, sin, cos, PI, atan2 } = Math;
const SCL = 0, TAP = 1, RET = 2, IRIS = 3, LENS = 4, DRAIN = 5, VIT = 6, CORN = 7;
const R_SCL = [0.94, 1.0], R_TAP = [0.84, 0.94], R_RET = [0.79, 0.84];

export function eyeball(pose = {}) {
  const P = { pos: [0, 0, 0], scale: 1, yaw: 0, cut: 1, slab: 0, pupil: 0.3, fold: 0, drain: 1, bulge: 0, shine: [1, 0.72, 0.18], glow: 1, ...pose };
  const cy = cos(P.yaw), sy = sin(P.yaw);
  const sc = 1 + P.bulge * 0.06;
  const irisX = (rr) => 0.62 + P.fold * 0.12 * smoothstep(0.4, 0.8, rr);
  const map = (x0, y, z0) => {
    // local = rotate by -yaw about y, then scale by 1/sc
    const x = (x0 * cy - z0 * sy) / sc, z = (x0 * sy + z0 * cy) / sc;
    const yy = y / sc;
    const rho = sqrt(x * x + yy * yy + z * z);
    const rr = sqrt(yy * yy + z * z);                 // radius about the axis
    let pid = SCL;
    // the back wall: sclera, tapetum, retina as concentric shells, the front window open beyond x = 0.72
    const win = x - 0.72;
    const shell = (r0, r1) => max(abs(rho - (r0 + r1) / 2) - (r1 - r0) / 2, win);
    let d = shell(R_SCL[0], R_SCL[1]);
    // the mirror and the retina cover the back two-thirds only
    const back = x - 0.12;
    const tap = max(shell(R_TAP[0], R_TAP[1]), back);
    if (tap < d) { d = tap; pid = TAP; }
    const ret = max(shell(R_RET[0], R_RET[1]), back);
    if (ret < d) { d = ret; pid = RET; }
    // the clear gel inside (vitreous), only drawn in a slice diagram so the eye reads as a whole disc
    if (P.slab > 0) {
      const vit = max(rho - R_RET[0], x - 0.55);
      if (vit < d) { d = vit; pid = VIT; }
    }
    // the cornea: a thin clear dome over the front, and the clear fluid behind it (drawn in a slice diagram)
    {
      const dc = sqrt((x - 0.2) ** 2 + rr * rr);
      const corn = max(abs(dc - 0.89) - 0.026, 0.6 - x);
      if (corn < d) { d = corn; pid = CORN; }
      if (P.slab > 0) { const aq = max(dc - 0.865, 0.55 - x); if (aq < d) { d = aq; pid = VIT; } }
    }
    // the lens
    const lens = sdEllipsoid(x - 0.4, yy, z, 0.17, 0.31, 0.31);
    if (lens < d) { d = lens; pid = LENS; }
    // the iris: a thin disc with a round pupil; it bunches forward at its edge when `fold` is on
    const ix = irisX(rr);
    const iris = max(max(abs(x - ix) - 0.035, rr - 0.8), P.pupil * 0.78 - rr);
    if (iris < d) { d = iris; pid = IRIS; }
    // the drain: a ring at the iris root
    const dr = sdTorus(yy, x - 0.7, z, 0.77, 0.032);
    // sdTorus is about the y axis: we want a ring about x, so swap axes: ring in the (y, z) plane at x = 0.7
    const ring = sqrt((rr - 0.76) ** 2 + (x - 0.68) ** 2) - 0.048;
    void dr;
    if (ring < d) { d = ring; pid = DRAIN; }
    // the cut: remove the z > 0 half
    if (P.slab > 0) d = max(d, abs(z) - P.slab);
    else if (P.cut > 0.01) d = max(d, (z - 0.0) * 1 * P.cut + (1 - P.cut) * -1);
    setPart(pid);
    return d * sc;
  };
  const material = (h) => {
    const c = Math.cos(P.yaw), s = Math.sin(P.yaw);
    const x = (h.lx * c - h.lz * s) / sc, z = (h.lx * s + h.lz * c) / sc, y = h.ly / sc;
    const rho = sqrt(x * x + y * y + z * z), rr = sqrt(y * y + z * z);
    h.spec = 0; h.rim = 1.1; h.wrap = 0.2;
    const part = h.part;
    if (part === SCL) {
      const n = noise3(x * 30, y * 30, z * 30, 3);
      h.r = 0.92 - 0.06 * n; h.g = 0.88 - 0.06 * n; h.b = 0.82 - 0.06 * n; h.wrap = 0.3;
      if (rho < 0.96) { h.r *= 0.85; h.g *= 0.8; h.b *= 0.78; }          // the inside of the wall is a little darker
    } else if (part === TAP) {
      const k = P.glow;
      const bands = 0.84 + 0.16 * sin(rho * 300);
      const col = P.shine;
      h.r = col[0] * bands; h.g = col[1] * bands; h.b = col[2] * bands;
      h.er = col[0] * 0.9 * k; h.eg = col[1] * 0.9 * k; h.eb = col[2] * 0.9 * k;
      h.spec = 0.8; h.shin = 40;
    } else if (part === RET) {
      h.r = 0.96; h.g = 0.52; h.b = 0.42;
      const veins = sin(atan2(z, y) * 9 + rho * 6) > 0.96 ? 0.75 : 1;
      h.r *= veins; h.g *= veins; h.b *= veins;
      h.er = P.shine[0] * 0.1 * P.glow; h.eg = P.shine[1] * 0.1 * P.glow; h.eb = P.shine[2] * 0.1 * P.glow;
    } else if (part === IRIS) {
      const a = atan2(z, y), st = 0.8 + 0.2 * sin(a * 36);
      h.r = 0.85 * st; h.g = 0.5 * st; h.b = 0.2 * st; h.spec = 0.2; h.shin = 20;
    } else if (part === VIT) {
      h.r = 0.5; h.g = 0.8; h.b = 0.92; h.unlit = 0; h.er = 0.06; h.eg = 0.1; h.eb = 0.12; h.wrap = 0.6;
    } else if (part === CORN) {
      h.r = 0.78; h.g = 0.94; h.b = 1.0; h.spec = 0.8; h.shin = 50; h.er = 0.12; h.eg = 0.18; h.eb = 0.2; h.rim = 1.6;
    } else if (part === LENS) {
      h.r = 0.95; h.g = 0.97; h.b = 1.0; h.spec = 0.9; h.shin = 60; h.rim = 1.8; h.er = 0.2; h.eg = 0.22; h.eb = 0.25;
    } else if (part === DRAIN) {
      const d = P.drain;
      const open = [0.2, 0.85, 0.75], shut = [0.95, 0.25, 0.18];
      const c2 = mixCol(shut, open, d);
      h.r = c2[0]; h.g = c2[1]; h.b = c2[2]; h.er = c2[0] * 0.5; h.eg = c2[1] * 0.5; h.eb = c2[2] * 0.5; h.spec = 0.4;
    }
  };
  return sdfObject({ map, bound: [0, 0, 0, 1.25 * sc], origin: P.pos, scale: P.scale, material, id: "eyeball" + (pose.id || "") });
}

/** World point of a local eyeball point [x, y, z] (units of the eyeball's radius) for a pose. */
export function eyeballPoint(pose, p) {
  const sc = (pose.scale ?? 1) * (1 + (pose.bulge || 0) * 0.06), yaw = pose.yaw || 0, c = cos(yaw), s = sin(yaw), o = pose.pos || [0, 0, 0];
  return [o[0] + sc * (p[0] * c + p[2] * s), o[1] + sc * p[1], o[2] + sc * (-p[0] * s + p[2] * c)];
}

const demoScene = (obj, cam) => ({ camera: cam, light: { dir: [0.3, 0.6, 0.8] }, sky: () => [0.1, 0.12, 0.2], objects: [obj] });
export const meta = [
  {
    name: "sdfEyeball.eyeball", tags: ["3d", "sdf", "eye", "anatomy", "cross-section", "tapetum"],
    params: { pupil: "0-1", fold: "0-1", drain: "0-1", bulge: "0-1", shine: "[r,g,b]", yaw: "rad", cut: "0-1" },
    demo: { w: 120, h: 120, draw: (g, t) => { render3d(g.fb, demoScene(eyeball({ pupil: 0.3 + 0.2 * sin(t * 3), yaw: -PI / 2 }), { pos: [0, 0.2, 3.2], target: [0, 0, 0], fov: 36 })); } },
  },
];
void smin; void clamp01; void mix; void min;
