// A human tongue and a taste bud for the SDF renderer (kit/sdf.js), drawn from references (Wikimedia Commons: "Human tongue taste papillae.svg",
// "Taste bud.svg", "Child tongue.jpg", NIH "Tongue Dorsum"): a rounded-rectangle slab with a centre groove, a paler back, fungiform dots crowded at the
// tip and the edges, a V of circumvallate papillae at the back; and a flask-shaped taste bud in the lining of the tongue, cut open, with ring-packed
// taste cells that open at a taste pore.
//
// Tongue space (tongue()): +x the viewer's right (from the front), +y up (the dorsal surface), +z toward the tip; origin at the middle; length 4.4
// (z -2.2 to 2.2), half width 1.05, thickness 0.56. Pure functions, seeded, `t`-free (animate through the parameters).
//
// tongue({ pos, scale, yaw, pitch, roll, tip, zones, spots, id })
//   tip: bend of the tip upward (0..1) for the "tongue out" pose; zones: { mode: "none" | "map" | "mix" | "heat", k (0..1 strength), reveal (0..1
//   sweep from tip to back), seed }; spots: [{ x, z, r, color, k }] glowing marks on the surface (test points, a salt grain's touch)
// tasteBud({ pos, scale, yaw, cells, pore, id })
//   cells: array of { grow 0..1, fade 0..1 (0 young, 1 spent: greyed, shrunk), glow 0..1 (lit up), lift 0..1 (slid out of the pore) }, default 20
//   cells in 5 tastes (TASTE_KEYS order repeated); pore: 0..1 opening of the taste pore.
import { sdfObject, sdBox, sdSphere, sdCapsule, sdRoundCone, sdEllipsoid, setPart, smoothstep, mixCol, noise3, hash3, smin } from "./sdf.js";

const { sqrt, abs, min, max, exp, floor, cos, sin, PI } = Math;
export const TASTE_KEYS = ["sweet", "salty", "sour", "bitter", "umami"];
// one colour per taste, used by every scene of the film: yellow, sky blue, lime green, violet, orange
export const TASTE_COLORS = { sweet: [1.0, 0.86, 0.22], salty: [0.28, 0.62, 1.0], sour: [0.5, 0.9, 0.2], bitter: [0.72, 0.28, 0.9], umami: [1.0, 0.5, 0.18] };
export const TONGUE = { L: 4.4, hw: 1.05, th: 0.28 };
const PINK = [0.94, 0.52, 0.55], PINK_PALE = [0.97, 0.72, 0.7], PINK_DOT = [0.96, 0.4, 0.47], PINK_DEEP = [0.78, 0.3, 0.38];

/** Textbook zone of a surface point (x, z in tongue units): returns [index into TASTE_KEYS or -1, edge softness weight]. */
export function mapZone(x, z) {
  const ax = abs(x);
  if (z > 1.25) return 0;                         // tip: sweet
  if (z > -0.2 && ax > 0.5) return 1;             // front sides: salty
  if (z > -2.3 && ax > 0.5 && z <= -0.2) return 2; // back sides: sour
  if (z <= -0.2 && ax <= 0.5) return 3;           // back middle: bitter
  return -1;
}
/** Fungiform dot field: jittered grid cells, denser near the tip and the edges. Returns { d (distance to the nearest dot centre in grid units), id, cx, cz }. */
function dotCell(x, z, pitch, seed) {
  const gx = x / pitch, gz = z / pitch, ix = floor(gx), iz = floor(gz);
  let best = 9, bid = 0, bx = 0, bz = 0;
  for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
    const cx = ix + a + 0.5 + (hash3(ix + a, iz + b, seed, 1) - 0.5) * 0.7, cz = iz + b + 0.5 + (hash3(ix + a, iz + b, seed, 2) - 0.5) * 0.7;
    const d = sqrt((gx - cx) ** 2 + (gz - cz) ** 2);
    if (d < best) { best = d; bid = hash3(ix + a, iz + b, seed, 3); bx = cx * pitch; bz = cz * pitch; }
  }
  return { d: best * pitch, id: bid, cx: bx, cz: bz };
}

/** The tongue's distance field in tongue space. */
export function tongueDist(x, y, z, tip = 0, bump = null) {
  const { L, hw, th } = TONGUE;
  // tip curls up a little when "out" (pose): rotate the front part about x
  let yy = y, zz = z;
  if (tip > 0) { const k = smoothstep(0.4, 2.2, z) * tip * 0.42; yy = y + k * (z - 0.4) * 0.35 * 2.0 * 0.5; }
  const hwz = hw * (1 - 0.16 * smoothstep(0.6, 2.2, zz));
  const qx = abs(x) - hwz + 0.78, qz = abs(zz) - L / 2 + 0.78;
  const d2 = sqrt(max(qx, 0) ** 2 + max(qz, 0) ** 2) + min(max(qx, qz), 0) - 0.78;
  // crown: the middle rises a little; the centre groove runs from the back toward the tip
  const crown = 0.07 * (1 - min(1, (x / hw) ** 2));
  const groove = 0.055 * exp(-((x / 0.075) ** 2)) * smoothstep(-1.9, -0.7, zz) * (1 - smoothstep(1.3, 1.95, zz));
  const w0 = d2, w1 = abs(yy - crown + groove) - th;
  let dd = min(max(w0, w1), 0) + sqrt(max(w0, 0) ** 2 + max(w1, 0) ** 2) - 0.13;
  if (bump && dd < 0.2 && y > 0.1) {
    const dc = dotCell(x, z, bump.pitch, bump.seed);
    const r = bump.r; if (dc.d < r) dd -= bump.h * sqrt(1 - (dc.d / r) ** 2) * (dc.id < bump.keep ? 1 : 0);
  }
  return dd;
}

export function tongue({ pos = [0, 0, 0], scale = 1, yaw = 0, pitch = 0, roll = 0, tip = 0, zones = { mode: "none" }, spots = [], bumps = false, id = "tongue" } = {}) {
  const Z = { mode: "none", k: 1, reveal: 1, seed: 5, ...zones };
  const cy = cos(-yaw), sy = sin(-yaw), cp = cos(-pitch), sp = sin(-pitch), cr = cos(-roll), sr = sin(-roll);
  const inv = (x, y, z) => {
    let a = x * cy + z * sy, b = y, c = -x * sy + z * cy; // yaw (about y)
    const b2 = b * cp - c * sp, c2 = b * sp + c * cp;          // pitch (about x)
    const a3 = a * cr - b2 * sr, b3 = a * sr + b2 * cr;        // roll (about z)
    return [a3, b3, c2];
  };
  const rotated = yaw !== 0 || pitch !== 0 || roll !== 0;
  const BUMP = bumps ? { pitch: 0.26, seed: Z.seed, r: 0.075, h: 0.05, keep: 1.01 } : null;
  const map = (x, y, z) => { if (rotated) [x, y, z] = inv(x, y, z); setPart(1); return tongueDist(x, y, z, tip, BUMP); };
  const material = (h) => {
    let x = h.lx, y = h.ly, z = h.lz;
    if (rotated) [x, y, z] = inv(x, y, z);
    const top = smoothstep(0.0, 0.18, y);                 // on the upper surface
    const edge = smoothstep(0.55, 1.0, abs(x) / TONGUE.hw);
    const back = smoothstep(0.6, -1.4, z);
    // body colour: pink; paler and slightly coated in the middle back; deeper at the underside and the edge
    let c = mixCol(PINK, PINK_PALE, 0.55 * (1 - edge) * smoothstep(-2.0, 0.2, z) * top + 0.2 * noise3(x * 5, z * 5, 0, 2));
    c = mixCol(c, PINK_DEEP, (1 - top) * 0.6 + edge * 0.15 + 0.35 * smoothstep(-1.9, -2.3, z));
    // fine filiform texture
    const f = noise3(x * 26, z * 26, 1, 8);
    c = mixCol(c, PINK_PALE, 0.18 * smoothstep(0.55, 0.8, f) * top);
    // fungiform dots (pink domes): pitch grows toward the back so they crowd at the tip and the edge
    if (top > 0.3) {
      const dc = dotCell(x, z, 0.3, 11);
      const want = 0.2 + 0.9 * smoothstep(-0.3, 1.6, z) + 0.7 * edge;
      if (dc.id < want && dc.d < 0.058) { c = mixCol(c, PINK_DOT, 0.85 * smoothstep(0.058, 0.03, dc.d)); h.spec = 0.45; }
    }
    // circumvallate V at the back: 8 large dots on two arms, a darker ring around each
    for (let i = 0; i < 8; i++) {
      const arm = i < 4 ? -1 : 1, k = (i % 4) / 3;
      const px = arm * (0.12 + 0.62 * k), pz = -1.55 - 0.45 * k + 0.0 * arm;
      const dd = sqrt((x - px) ** 2 + (z - pz) ** 2);
      if (top > 0.3 && dd < 0.13) c = mixCol(c, dd > 0.095 ? PINK_DEEP : PINK_DOT, 0.9);
    }
    // overlays
    if (top > 0.3 && Z.mode !== "none") {
      if (Z.mode === "map") {
        // the textbook zones with soft borders: tip sweet, front sides salty, back sides sour, back middle bitter (the middle is left unpainted)
        const ax = abs(x), side = smoothstep(0.38, 0.6, ax), front = smoothstep(-0.38, -0.05, z), tipw = smoothstep(1.1, 1.4, z);
        const w = [tipw, (1 - tipw) * side * front, (1 - tipw) * side * (1 - front), (1 - tipw) * (1 - side) * (1 - front) * smoothstep(-0.2, -0.5, z) * 1.0];
        // reveal sweeps from the tip (z large) toward the back
        const vis = smoothstep(2.3 - Z.reveal * 4.7 - 0.2, 2.3 - Z.reveal * 4.7 + 0.2, z);
        for (let i = 0; i < 4; i++) {
          const a = w[i] * vis * Z.k * 0.8; if (a <= 0.003) continue;
          const tc = TASTE_COLORS[TASTE_KEYS[i]];
          c = mixCol(c, tc, a); h.er = (h.er || 0) + tc[0] * 0.16 * a; h.eg = (h.eg || 0) + tc[1] * 0.16 * a; h.eb = (h.eb || 0) + tc[2] * 0.16 * a;
        }
      } else if (Z.mode === "mix") {
        // confetti: every dot cell carries one of the five tastes; the whole tongue is covered
        const dc = dotCell(x, z, 0.26, Z.seed);
        const ti = floor(hash3(floor(dc.cx * 40), floor(dc.cz * 40), Z.seed, 9) * 5) % 5;
        const rad = 0.075 * Z.k;
        if (dc.d < rad) {
          const tc = TASTE_COLORS[TASTE_KEYS[ti]]; const a = smoothstep(rad, rad * 0.55, dc.d);
          c = mixCol(c, tc, 0.95 * a); h.er = tc[0] * 0.3 * a; h.eg = tc[1] * 0.3 * a; h.eb = tc[2] * 0.3 * a;
        }
      } else if (Z.mode === "heat") {
        // small differences: a soft warm glow along the edges and the tip, weaker in the middle
        const g = (0.4 * edge + 0.35 * smoothstep(0.6, 2.0, z)) * Z.k;
        c = mixCol(c, [1.0, 0.86, 0.5], 0.55 * g); h.er = 0.16 * g; h.eg = 0.12 * g; h.eb = 0.04 * g;
      }
    }
    for (const s of spots) {
      const dd = sqrt((x - s.x) ** 2 + (z - s.z) ** 2);
      if (top > 0.2 && dd < s.r) { const a = (s.k ?? 1) * smoothstep(s.r, s.r * 0.6, dd); c = mixCol(c, s.color, a); h.er = (h.er || 0) + s.color[0] * 0.5 * a; h.eg = (h.eg || 0) + s.color[1] * 0.5 * a; h.eb = (h.eb || 0) + s.color[2] * 0.5 * a; }
    }
    h.r = c[0]; h.g = c[1]; h.b = c[2];
    if (!h.spec) h.spec = 0.32; h.wrap = 0.4; h.shin = 22;
  };
  return sdfObject({ map, bound: [0, 0, 0, 3.0], origin: pos, scale, material, id });
}


/** World position of a tongue-space point for the same pos/scale/yaw/pitch/roll as tongue() (forward: roll, then pitch, then yaw). */
export function tonguePoint({ pos = [0, 0, 0], scale = 1, yaw = 0, pitch = 0, roll = 0 } = {}, p = [0, 0, 0]) {
  let [x, y, z] = p;
  let a = x * cos(roll) - y * sin(roll), b = x * sin(roll) + y * cos(roll); x = a; y = b;
  b = y * cos(pitch) - z * sin(pitch); const c = y * sin(pitch) + z * cos(pitch); y = b; z = c;
  a = x * cos(yaw) + z * sin(yaw); const c2 = -x * sin(yaw) + z * cos(yaw); x = a; z = c2;
  return [pos[0] + x * scale, pos[1] + y * scale, pos[2] + z * scale];
}

// ---------------------------------------------------------------- the taste bud
const DEFAULT_CELLS = (() => {
  const a = [];
  for (let i = 0; i < 20; i++) a.push({ grow: 1, fade: 0, glow: 0, lift: 0 });
  return a;
})();
/** Placement of cell i (0..19): a front row of 7, a back row of 7 (offset half a step) and a third row of 6 behind; a 21st cell (index 20) grows in
 *  the place of cell 6, the one the film ages. Returns { x, z, r, taste }. */
export function budCell(i) {
  if (i >= 20) i = 6;
  const row = i < 7 ? 0 : i < 14 ? 1 : 2;
  const j = row === 0 ? i : row === 1 ? i - 7 : i - 14;
  const x = row === 0 ? (j - 3) * 0.26 : row === 1 ? (j - 3) * 0.26 + 0.13 : (j - 2.5) * 0.26;
  const z = row === 0 ? 0.13 : row === 1 ? 0.0 : -0.42;
  return { x, z, r: 0.115, taste: i % 5 };
}
export function tasteBud({ pos = [0, 0, 0], scale = 1, yaw = 0, cells = DEFAULT_CELLS, pore = 0.4, id = "taste-bud" } = {}) {
  const cy = cos(-yaw), sy = sin(-yaw);
  const BUD_Y0 = -1.55, BUD_Y1 = 0.12;                 // bud floor and top (taste pore at the top, y 0 = the surface of the tongue lining)
  const map = (x0, y, z0) => {
    const x = x0 * cy + z0 * sy, z = -x0 * sy + z0 * cy;
    // lining: a thick slab with the bud's flask carved out, cut open at the front (z > 0.05 removed) so the cells show
    const slab = sdBox(x, y + 1.7, z, 3.2, 1.7, 1.5);
    const flask = smin(sdEllipsoid(x, y + 1.0, z, 1.18, 1.0, 0.98), sdCapsule(x, y, z, 0, -0.25, 0, 0, 0.5, 0, 0.14 + 0.09 * pore), 0.35);
    const dd = max(max(slab, -flask), z);              // the front half (z > 0) is cut away
    setPart(1);
    let best = dd, part = 1;
    // the bulb: a thin tan shell round the cells (open at the front so the cells show), and nerve fibres leaving the base
    const shell = max(sdEllipsoid(x, y + 1.0, z, 1.05, 0.98, 0.9), z + 0.04);
    if (shell < best) { best = shell; part = 3; }
    for (const fx of [-0.3, -0.1, 0.12, 0.32]) {
      const nf = sdCapsule(x, y, z, fx * 0.6, -1.95, -0.1 + fx * 0.2, fx * 1.4, -3.4, -0.15, 0.035);
      if (nf < best) { best = nf; part = 4; }
    }
    for (let i = 0; i < cells.length; i++) {
      const c = cells[i], p = budCell(i);
      const g = c.grow ?? 1; if (g <= 0.01) continue;
      const shrink = (1 - 0.28 * (c.fade || 0)) * (1 - 0.92 * (c.lift || 0));
      const top = BUD_Y0 + (BUD_Y1 - BUD_Y0 - 0.15) * g + 0.3 * (c.lift || 0);
      const base = BUD_Y0 + 0.2 + 0.35 * (c.lift || 0);
      const bx = p.x * 0.97, bz = p.z * 0.97;
      // a cell: a spindle leaning toward the pore at the top
      const lean = 0.5 + 0.5 * (1 - (c.lift || 0));
      const tx = bx * (1 - 0.82 * lean), tz = bz * (1 - 0.82 * lean);
      const d = Math.min(sdEllipsoid(x - bx, y - (base + 0.15 + (top - base) * 0.3), z - bz, p.r * shrink * 0.9, 0.4 * shrink * g, p.r * shrink * 0.9), sdCapsule(x, y, z, bx, base + 0.15 + (top - base) * 0.3, bz, tx, top, tz, 0.05 * shrink));
      if (d < best) { best = d; part = 10 + i; }
    }
    setPart(part);
    return best;
  };
  const material = (h) => {
    if (h.part === 3) { h.r = 0.9; h.g = 0.6; h.b = 0.42; h.spec = 0.25; h.wrap = 0.5; return; }
    if (h.part === 4) { h.r = 0.99; h.g = 0.93; h.b = 0.55; h.spec = 0.3; h.wrap = 0.4; return; }
    if (h.part >= 10) {
      const i = h.part - 10, c = cells[i], p = budCell(i);
      const tc = TASTE_COLORS[TASTE_KEYS[p.taste]];
      const fade = c.fade || 0, glow = c.glow || 0;
      let col = mixCol(tc, [0.62, 0.6, 0.6], fade * 0.85);
      const nuc = smoothstep(0.35, 0.0, abs(h.ly - (BUD_Y0 + 0.65 + 0.55 * (c.lift || 0))) - 0.18);
      col = mixCol(col, [col[0] * 0.78, col[1] * 0.78, col[2] * 0.78], 0.5 * nuc);
      h.r = col[0]; h.g = col[1]; h.b = col[2]; h.spec = 0.35; h.wrap = 0.5; h.shin = 24;
      h.er = tc[0] * 0.45 * glow * (1 - fade); h.eg = tc[1] * 0.45 * glow * (1 - fade); h.eb = tc[2] * 0.45 * glow * (1 - fade);
      return;
    }
    // lining: tongue pink, the cut face a lighter flesh tone, the carved wall darker
    const n = noise3(h.lx * 4, h.ly * 4, h.lz * 4, 3);
    const onCut = smoothstep(-0.06, 0.0, h.lz) * 0 + (abs(h.lz) < 0.04 ? 1 : 0);
    let c = mixCol([0.9, 0.5, 0.56], [0.97, 0.7, 0.7], onCut * 0.8 + 0.2 * n);
    if (h.ly > -0.12) c = mixCol(c, [0.97, 0.5, 0.54], 0.5);
    h.r = c[0]; h.g = c[1]; h.b = c[2]; h.spec = 0.18; h.wrap = 0.5;
  };
  return sdfObject({ map, bound: [0, -1, 0, 3.8], origin: pos, scale, material, id });
}

export const meta = [
  { name: "tongue", kind: "sdf", file: "sdf-tongue.js", params: "pos, scale, yaw, pitch, roll, tip, zones { mode none|map|mix|heat, k, reveal }, spots", note: "a human tongue: groove, fungiform dots, circumvallate V; overlays for the textbook taste map, a five-colour mix and a sensitivity glow" },
  { name: "tasteBud", kind: "sdf", file: "sdf-tongue.js", params: "pos, scale, yaw, cells [{ grow, fade, glow, lift }], pore", note: "a cut-open flask-shaped taste bud in the tongue lining with 20 five-colour taste cells that grow, glow, fade and slide out" },
  { name: "TASTE_COLORS", kind: "palette", file: "sdf-tongue.js", params: "-", note: "sweet yellow, salty sky blue, sour lime, bitter violet, umami orange" },
];
