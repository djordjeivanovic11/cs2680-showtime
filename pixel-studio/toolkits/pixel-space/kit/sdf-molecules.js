// Molecule characters for the SDF renderer (kit/sdf.js): amino acids as round little heroes with faces, each wearing its own
// side chain as a hat (tryptophan's two fused rings, phenylalanine's ring, tyrosine's ring with an OH bead, leucine's Y,
// valine's V, isoleucine's crooked branch, methionine's chain with a sulphur bead), a crowd of them in one object, a cell
// membrane wall with carrier proteins (doors that open and close), and red blood cells. 2026-11-13 (Why Arcade "turkey-sleepy");
// general for any biochemistry, nutrition, drug or cell scene.
//
// Units: a buddy's body radius is 1 (scale it); its face looks along local +z; the hat sits on top (y up). The wall lies in the
// local x-y plane facing +z, its surface at z = 0, thickness about 0.6. Pure functions of their arguments: no clocks, no
// randomness (integer hashes only). Side chains are cartoons of the real shapes (ring counts and branch shapes are right; bond
// angles are not).

import { sdfObject, sdSphere, sdCapsule, sdEllipsoid, sdCylinder, sdRoundBox, sdDisc, smin, smax, setPart, clamp01, mix, smoothstep, noise3, hash3, dotFace, render3d, sphereSet } from "./sdf.js";

const { sqrt, abs, min, max, sin, cos, atan2, floor, PI } = Math;

/** Body colours per amino acid (0-1 RGB); "trp" is the warm amber hero. */
export const AMINO_LOOKS = {
  trp: { body: [1.0, 0.68, 0.24], hat: [0.86, 0.46, 0.12], name: "tryptophan" },
  phe: { body: [0.56, 0.72, 0.94], hat: [0.36, 0.5, 0.8], name: "phenylalanine" },
  tyr: { body: [0.96, 0.62, 0.74], hat: [0.8, 0.38, 0.52], name: "tyrosine" },
  leu: { body: [0.5, 0.8, 0.62], hat: [0.3, 0.6, 0.44], name: "leucine" },
  ile: { body: [0.72, 0.86, 0.46], hat: [0.5, 0.66, 0.28], name: "isoleucine" },
  val: { body: [0.78, 0.66, 0.94], hat: [0.56, 0.44, 0.78], name: "valine" },
  met: { body: [0.98, 0.86, 0.5], hat: [0.84, 0.66, 0.24], name: "methionine" },
};

// a regular n-gon prism (a flat ring) standing upright in the x-y plane, centre c, circumradius R, half thickness t, as an SDF
function sdRing(x, y, z, cx, cy, n, R, t, rot = 0) {
  const px = x - cx, py = y - cy;
  const a = atan2(py, px) - rot, seg = (2 * PI) / n;
  const k = floor(a / seg + 0.5) * seg;
  const r = sqrt(px * px + py * py) * cos(a - k);
  const outer = r - R * cos(PI / n), inner = R * cos(PI / n) * 0.55 - r;
  return max(max(outer, inner), abs(z) - t) - 0.03;
}

/** The side-chain hat of one amino acid in buddy-local units (body centre at 0, radius 1): distance. */
function hatDist(kind, x, y, z) {
  switch (kind) {
    case "trp": { // indole: a hexagon fused to a pentagon, standing on a short stalk
      const s = sdCapsule(x, y, z, 0, 0.85, 0, 0, 1.25, 0, 0.12);
      const hx = sdRing(x, y, z, -0.28, 1.62, 6, 0.42, 0.1, PI / 6);
      const pt = sdRing(x, y, z, 0.38, 1.55, 5, 0.34, 0.1, PI / 2);
      return min(s, min(hx, pt));
    }
    case "phe": return min(sdCapsule(x, y, z, 0, 0.85, 0, 0, 1.2, 0, 0.12), sdRing(x, y, z, 0, 1.6, 6, 0.42, 0.1, PI / 6));
    case "tyr": return min(min(sdCapsule(x, y, z, 0, 0.85, 0, 0, 1.2, 0, 0.12), sdRing(x, y, z, 0, 1.6, 6, 0.42, 0.1, PI / 6)), sdSphere(x, y - 2.18, z, 0.17));
    case "leu": return min(sdCapsule(x, y, z, 0, 0.85, 0, 0, 1.45, 0, 0.12), min(sdCapsule(x, y, z, 0, 1.45, 0, -0.38, 1.85, 0, 0.11), sdCapsule(x, y, z, 0, 1.45, 0, 0.38, 1.85, 0, 0.11)), sdSphere(x + 0.42, y - 1.9, z, 0.17), sdSphere(x - 0.42, y - 1.9, z, 0.17));
    case "val": return min(sdCapsule(x, y, z, 0, 0.85, 0, -0.32, 1.45, 0, 0.11), sdCapsule(x, y, z, 0, 0.85, 0, 0.32, 1.45, 0, 0.11), sdSphere(x + 0.35, y - 1.5, z, 0.18), sdSphere(x - 0.35, y - 1.5, z, 0.18));
    case "ile": return min(sdCapsule(x, y, z, 0, 0.85, 0, 0.1, 1.35, 0, 0.12), sdCapsule(x, y, z, 0.1, 1.35, 0, -0.35, 1.6, 0, 0.11), sdCapsule(x, y, z, 0.1, 1.35, 0, 0.3, 1.85, 0, 0.11), sdSphere(x + 0.4, y - 1.62, z, 0.16), sdSphere(x - 0.33, y - 1.92, z, 0.16));
    case "met": return min(sdCapsule(x, y, z, 0, 0.85, 0, 0.25, 1.25, 0, 0.11), sdCapsule(x, y, z, 0.25, 1.25, 0, -0.1, 1.6, 0, 0.11), sdCapsule(x, y, z, -0.1, 1.6, 0, 0.22, 1.95, 0, 0.11), sdSphere(x + 0.15, y - 1.62, z, 0.2));
    default: return 1e9;
  }
}

/**
 * aminoCrowd(members, { id }): one sdfObject holding many amino-acid buddies.
 * members: [{ kind ("trp" | "phe" | "tyr" | "leu" | "ile" | "val" | "met"), pos: [x,y,z], r (body radius), yaw (rad, 0 faces +z),
 *   squash (-0.4..0.4, + = flatter), tilt (rad, sideways lean), face: { mood ("happy"|"worry"|"wow"|"smug"|"scared"), blink 0-1,
 *   look: [x,y] }, glow 0-1 (a warm rim, for the hero), body/hat colour overrides }]
 * Part ids: 1 + 2*i body of member i, 2 + 2*i its hat.
 */
export function aminoCrowd(members, { id = "aminos" } = {}) {
  const M = members.filter(Boolean).map((m) => {
    const look = AMINO_LOOKS[m.kind] || AMINO_LOOKS.leu;
    const r = m.r ?? 0.2, yaw = m.yaw || 0, tilt = m.tilt || 0, sq = m.squash || 0;
    return { ...m, r, cy: cos(yaw), sy: sin(yaw), ct: cos(tilt), st: sin(tilt), sq, body: m.body || look.body, hat: m.hat || look.hat };
  });
  if (!M.length) return null;
  let cx = 0, cy = 0, cz = 0;
  for (const m of M) { cx += m.pos[0]; cy += m.pos[1]; cz += m.pos[2]; }
  cx /= M.length; cy /= M.length; cz /= M.length;
  let R = 0;
  for (const m of M) R = max(R, sqrt((m.pos[0] - cx) ** 2 + (m.pos[1] - cy) ** 2 + (m.pos[2] - cz) ** 2) + m.r * 2.4);
  // world offset -> member local (unit body), and back for the face
  const toLocal = (m, x, y, z) => {
    let px = (x - (m.pos[0] - cx)) / m.r, py = (y - (m.pos[1] - cy)) / m.r, pz = (z - (m.pos[2] - cz)) / m.r;
    let lx = px * m.cy - pz * m.sy, lz = px * m.sy + pz * m.cy;
    const tx = lx * m.ct + py * m.st, ty = -lx * m.st + py * m.ct;
    return [tx, ty * (1 + m.sq) , lz * (1 - m.sq * 0.5)];
  };
  const map = (x, y, z) => {
    let d = 1e9, pid = 1;
    for (let i = 0; i < M.length; i++) {
      const m = M[i];
      const dx = x - (m.pos[0] - cx), dy = y - (m.pos[1] - cy) - m.r * 0.6, dz = z - (m.pos[2] - cz);
      const rr = m.r * 1.9;
      if (dx * dx + dy * dy + dz * dz > (rr + max(d, 0)) ** 2) continue;
      const [lx, ly, lz] = toLocal(m, x, y, z);
      const db = (sqrt(lx * lx + ly * ly + lz * lz) - 1) * m.r / (1 + abs(m.sq));
      const dh = hatDist(m.kind, lx, ly, lz) * m.r / (1 + abs(m.sq));
      if (db < d) { d = db; pid = 1 + 2 * i; }
      if (dh < d) { d = dh; pid = 2 + 2 * i; }
    }
    setPart(pid);
    return d;
  };
  const material = (h) => {
    const i = (h.part - 1) >> 1, m = M[i];
    if (!m) return;
    h.wrap = 0.4; h.rim = 1.3; h.spec = 0.35; h.shin = 26;
    if ((h.part - 1) & 1) { h.r = m.hat[0]; h.g = m.hat[1]; h.b = m.hat[2]; h.spec = 0.5; return; }
    h.r = m.body[0]; h.g = m.body[1]; h.b = m.body[2];
    if (m.glow) { h.er = 0.35 * m.glow * m.body[0]; h.eg = 0.3 * m.glow * m.body[1]; h.eb = 0.2 * m.glow * m.body[2]; }
    const [lx, ly, lz] = toLocal(m, h.lx, h.ly, h.lz);
    if (lz > 0.25) {
      const f = m.face || {};
      const mood = f.mood || "happy";
      const hit = dotFace(h, lx, ly + 0.05, { eye: 0.32, ey: 0.16, er: 0.17, mouth: 0.24, mood: mood === "wow" ? "wow" : mood, look: f.look || [0, 0], blink: f.blink || 0, mouthY: -0.24, color: [0.16, 0.06, 0.08] });
      if (!hit && abs(abs(lx) - 0.5) < 0.12 && abs(ly + 0.18) < 0.07 && mood !== "scared") { h.r = mix(h.r, 1, 0.35); h.g = mix(h.g, 0.5, 0.35); h.b = mix(h.b, 0.55, 0.35); }
      if (hit) { h.spec = 0; h.er = 0; h.eg = 0; h.eb = 0; }
    }
  };
  return sdfObject({ map, bound: [0, 0, 0, R], origin: [cx, cy, cz], material, id });
}

/**
 * membraneWall({ pos, w, h, carriers: [{ x, y, r, open 0-1 }], lipid (head spacing), color, carrier, farGlow, seed }): a slab of membrane facing +z (surface at z = 0,
 * back at z = -0.6) made of round lipid heads, with barrel-shaped carrier proteins set into it. Each carrier has a channel with
 * a two-leaf gate that opens (open = 1) to show the glowing far side. Part ids: 1 lipid heads, 2 carrier, 3 gate, 4 far glow.
 */
export function membraneWall({ pos = [0, 0, 0], scale = 1, w = 6, h = 6, carriers = [], lipid = 0.16, color = [0.95, 0.78, 0.66], carrier = [0.86, 0.32, 0.36], farGlow = [1, 0.78, 0.4], seed = 7 } = {}) {
  const C = carriers.map((c) => ({ r: 0.42, ...c }));
  const map = (x, y, z) => {
    // the slab with bumpy lipid heads on the front
    let d = max(max(abs(x) - w / 2, abs(y) - h / 2), max(z, -0.6 - z));
    const gx = x / lipid, gy = y / lipid;
    const ix = floor(gx), iy = floor(gy);
    const fx = gx - ix - 0.5 + 0.18 * (hash3(ix, iy, seed, 1) - 0.5), fy = gy - iy - 0.5 + 0.18 * (hash3(ix, iy, seed, 2) - 0.5);
    const bump = sqrt(fx * fx + fy * fy) * lipid - lipid * 0.47;
    d = smin(d, max(bump, abs(z - 0.0) - lipid * 0.44), lipid * 0.19);
    let pid = 1;
    for (let i = 0; i < C.length; i++) {
      const c = C[i];
      const px = x - c.x, py = y - c.y;
      const rho = sqrt(px * px + py * py);
      if (rho > c.r * 2) continue;
      // the barrel: a fat rounded cylinder along z, lobed into four subunits
      const a = atan2(py, px);
      const lobe = c.r * (1 + 0.1 * cos(4 * a));
      let dc = max(rho - lobe, abs(z + 0.25) - 0.55) - 0.04;
      // the channel through it
      const ch = c.r * 0.45;
      dc = smax(dc, ch - rho, 0.03);
      if (dc < d + 0.02) pid = 2;
      d = smax(d, ch * 1.05 - rho, 0.02);
      d = smin(d, dc, 0.04);
      // the gate: two leaves in the channel mouth, swinging open
      const open = clamp01(c.open ?? 0);
      const gate = open < 0.98 ? max(max(abs(px) - ch, ch * open - abs(px)), max(rho - ch, abs(z - 0.02) - 0.04)) : 1e9;
      if (gate < d) { d = gate; pid = 3; }
    }
    // a glowing back plane seen through open channels
    const back = -(z + 0.62);
    if (back > -0.01 && abs(x) < w / 2 && abs(y) < h / 2) { if (back < d) { d = max(back, -0.05); pid = 4; } }
    setPart(pid);
    return d;
  };
  const material = (hh) => {
    hh.wrap = 0.45; hh.rim = 0.8;
    if (hh.part === 4 || hh.lz < -0.58) { hh.r = farGlow[0]; hh.g = farGlow[1]; hh.b = farGlow[2]; hh.unlit = 1; hh.outlineMul = 0; return; }
    if (hh.part === 2) {
      const k = 0.92 + 0.1 * noise3(hh.lx * 20, hh.ly * 20, hh.lz * 20, seed); hh.r = carrier[0] * k; hh.g = carrier[1] * k; hh.b = carrier[2] * k; hh.spec = 0.4; hh.shin = 30;
      // inside the channel the far side's light spills along the walls (brighter deeper in, and while the gate is open)
      for (const c of C) {
        const rho = sqrt((hh.lx - c.x) ** 2 + (hh.ly - c.y) ** 2);
        if (rho < c.r * 0.62) { const g = clamp01(-hh.lz / 0.6) * (0.35 + 0.65 * clamp01(c.open ?? 0)); hh.r = mix(hh.r, farGlow[0], g); hh.g = mix(hh.g, farGlow[1], g); hh.b = mix(hh.b, farGlow[2], g); hh.er = farGlow[0] * g * 0.5; hh.eg = farGlow[1] * g * 0.5; hh.eb = farGlow[2] * g * 0.5; }
      }
      return;
    }
    if (hh.part === 3) { hh.r = carrier[0] * 0.7; hh.g = carrier[1] * 0.6; hh.b = carrier[2] * 0.6; hh.spec = 0.3; return; }
    const k = 0.9 + 0.12 * noise3(hh.lx * 9, hh.ly * 9, 0, seed);
    hh.r = color[0] * k; hh.g = color[1] * k; hh.b = color[2] * k; hh.spec = 0.45; hh.shin = 40;
  };
  return sdfObject({ map, bound: [0, 0, -0.3, sqrt((w / 2) ** 2 + (h / 2) ** 2) + 0.8], origin: pos, scale, material, id: "membrane", castShadow: false });
}

/**
 * bloodCells(cells, { color }): red blood cells (biconcave discs) as one sdfObject. cells: [{ pos, r, tiltX, tiltZ }].
 */
export function bloodCells(cells, { color = [0.86, 0.16, 0.2], id = "rbc" } = {}) {
  const P = cells.map((c) => ({ ...c, r: c.r ?? 0.3, cx: cos(c.tiltX || 0), sx: sin(c.tiltX || 0), cz: cos(c.tiltZ || 0), sz: sin(c.tiltZ || 0) }));
  if (!P.length) return null;
  let ox = 0, oy = 0, oz = 0;
  for (const c of P) { ox += c.pos[0]; oy += c.pos[1]; oz += c.pos[2]; }
  ox /= P.length; oy /= P.length; oz /= P.length;
  let R = 0;
  for (const c of P) R = max(R, sqrt((c.pos[0] - ox) ** 2 + (c.pos[1] - oy) ** 2 + (c.pos[2] - oz) ** 2) + c.r * 1.2);
  const map = (x, y, z) => {
    let d = 1e9;
    for (const c of P) {
      let px = x - (c.pos[0] - ox), py = y - (c.pos[1] - oy), pz = z - (c.pos[2] - oz);
      if (px * px + py * py + pz * pz > (c.r * 1.3 + max(d, 0)) ** 2) continue;
      let ty = py * c.cx - pz * c.sx; pz = py * c.sx + pz * c.cx; py = ty;
      const tx = px * c.cz - py * c.sz; py = px * c.sz + py * c.cz; px = tx;
      d = min(d, sdDisc(px, py, pz, c.r, c.r * 0.32, 0.6));
    }
    setPart(1);
    return d;
  };
  const material = (h) => { h.r = color[0]; h.g = color[1]; h.b = color[2]; h.spec = 0.6; h.shin = 30; h.wrap = 0.5; h.rim = 1.2; };
  return sdfObject({ map, bound: [0, 0, 0, R], origin: [ox, oy, oz], material, id, castShadow: false });
}

function demo(objects, camera, sky = [0.3, 0.06, 0.08]) {
  return (g) => render3d(g.fb, { camera, light: { dir: [0.4, 0.6, 0.8], color: [1.2, 1.0, 0.8], ambSky: [0.45, 0.32, 0.34], ambGround: [0.3, 0.14, 0.14], rimDir: [-0.6, 0.4, -0.7], rimColor: [1, 0.8, 0.55] }, sky: () => sky, objects: objects.filter(Boolean), outline: { mul: 0.38, tint: [0.18, 0.04, 0.05] } });
}

export const meta = [
  { name: "sdfMolecules.aminoCrowd", tags: ["3d", "sdf", "molecule", "amino acid", "character", "face", "crowd", "biology"], params: { members: "[{kind,pos,r,yaw,squash,tilt,face,glow}]" },
    demo: { w: 150, h: 70, draw: (g, t) => demo([aminoCrowd(["trp", "phe", "tyr", "leu", "ile", "val", "met"].map((k, i) => ({ kind: k, pos: [(i - 3) * 0.48, 0, 0], r: 0.18, glow: k === "trp" ? 1 : 0, face: { mood: i % 2 ? "happy" : "worry", blink: (t * 3 + i) % 4 < 0.2 ? 1 : 0 } })))], { pos: [0, 0.25, 3.6], target: [0, 0.18, 0], fov: 44 })(g) } },
  { name: "sdfMolecules.membraneWall", tags: ["3d", "sdf", "cell", "membrane", "channel", "barrier", "biology"], params: { w: "u", h: "u", carriers: "[{x,y,open,r}]" },
    demo: { w: 100, h: 100, draw: (g, t) => demo([membraneWall({ w: 3, h: 3, carriers: [{ x: -0.6, y: 0.2, open: 0.5 + 0.5 * sin(t * 2) }, { x: 0.7, y: -0.4, open: 0 }] })], { pos: [0.8, 0.6, 3.2], target: [0, 0, 0], fov: 44 })(g) } },
  { name: "sdfMolecules.bloodCells", tags: ["3d", "sdf", "blood", "cell", "biology"], params: { cells: "[{pos,r,tiltX,tiltZ}]" },
    demo: { w: 90, h: 70, draw: (g, t) => demo([bloodCells([{ pos: [-0.4, 0, 0], tiltX: 1.2 + t }, { pos: [0.35, 0.1, -0.3], tiltX: 0.4, tiltZ: 0.6 }, { pos: [0.1, -0.35, 0.3], tiltX: 1.5 }])], { pos: [0, 0.3, 2.4], target: [0, 0, 0], fov: 40 })(g) } },
];
