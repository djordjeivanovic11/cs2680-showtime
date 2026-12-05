// A wall of round faces for the SDF renderer (kit/sdf.js), 2026-11-13 (Why Arcade "contagious-yawn"): a cols x rows grid of people
// (round heads with hair, shoulders in pastel shirts, a face painted on the front) where each cell has its own state, read every
// frame from `state(i, col, row)` -> { open 0-1 (a yawn: squeezed eyes, tall open mouth with a pink tongue), smile 0-1 }, plus a
// flat "screen" panel that shows one big face with the same state (a clip being watched). Cheap: the map only evaluates the
// nearest cell. Pure: integer hashes only, no clocks. Faces look along +z.
// facewall({ pos, cols, rows, pitch: [px, py], r, state, id }) -> sdfObject; screen({ pos, w, h, state, id }) -> sdfObject;
// paintFace(h, u, v, st, base) paints a face at head-disc coordinates (u right, v up, in head radii) and returns true if it painted.
import { sdfObject, sdSphere, sdEllipsoid, sdRoundBox, setPart, hash3, mixCol, smoothstep, clamp01 } from "./sdf.js";

const { abs, sqrt, floor, round, max, min } = Math;
const SKIN = [[0.99, 0.82, 0.68], [0.93, 0.7, 0.54], [0.82, 0.56, 0.4], [0.66, 0.44, 0.3], [0.5, 0.32, 0.22], [0.97, 0.76, 0.62]];
const HAIR = [[0.16, 0.1, 0.08], [0.32, 0.18, 0.1], [0.62, 0.36, 0.14], [0.86, 0.68, 0.3], [0.1, 0.08, 0.1], [0.5, 0.5, 0.52], [0.56, 0.2, 0.12]];
const SHIRT = [[0.98, 0.96, 0.92], [0.98, 0.74, 0.62], [0.62, 0.84, 0.82], [0.99, 0.86, 0.5], [0.86, 0.9, 0.99], [0.96, 0.62, 0.7], [0.72, 0.9, 0.6]];

/** Paint a face on the head disc. (u, v) in head radii; st = { open, smile }. Returns true when it painted something. */
export function paintFace(h, u, v, st, base) {
  const open = clamp01(st.open || 0), smile = clamp01(st.smile || 0);
  const ink = [0.17, 0.09, 0.1];
  // eyes
  for (const s of [-1, 1]) {
    const dx = u - s * 0.4, dy = v - 0.16;
    if (open > 0.15) {                                              // squeezed shut: a downward arc and a crease above
      const line = 0.5 * (dx / 0.2) ** 2 * 0.1 - 0.04;
      if (abs(dx) < 0.22 && abs(dy - line) < 0.045) { h.r = ink[0]; h.g = ink[1]; h.b = ink[2]; return true; }
    } else {
      if ((dx / 0.1) ** 2 + (dy / 0.15) ** 2 < 1) { h.r = ink[0]; h.g = ink[1]; h.b = ink[2]; return true; }
      if ((dx - 0.025) ** 2 + (dy - 0.06) ** 2 < 0.0016) { h.r = 1; h.g = 1; h.b = 1; return true; }
    }
    if (((u - s * 0.58) / 0.14) ** 2 + ((v + 0.1) / 0.1) ** 2 < 1) { const c = mixCol(base, [0.98, 0.5, 0.5], 0.4); h.r = c[0]; h.g = c[1]; h.b = c[2]; return true; }   // cheeks
  }
  // mouth
  if (open > 0.06) {
    const hh = 0.08 + 0.3 * open, w = 0.16 + 0.1 * open, cy = -0.34 - 0.04 * open;
    const e = (u / w) ** 2 + ((v - cy) / hh) ** 2;
    if (e < 1) {
      if (v < cy - hh * 0.25 && e > 0.0 && ((v - (cy - hh * 0.55)) / (hh * 0.5)) ** 2 + (u / (w * 0.7)) ** 2 < 1) { h.r = 0.96; h.g = 0.48; h.b = 0.54; return true; }
      h.r = 0.34; h.g = 0.07; h.b = 0.12; return true;
    }
    if (e < 1.5) { h.r = ink[0]; h.g = ink[1]; h.b = ink[2]; return true; }
  } else if (smile > 0.3) {
    const arc = -0.28 - 0.2 * (1 - (u / 0.34) ** 2);
    if (abs(u) < 0.36 && abs(v - (arc + 0.2)) < 0.04) { h.r = ink[0]; h.g = ink[1]; h.b = ink[2]; return true; }
  } else {
    if (abs(u) < 0.14 && abs(v + 0.36) < 0.03) { h.r = ink[0]; h.g = ink[1]; h.b = ink[2]; return true; }
  }
  return false;
}

/** The people wall. Cell (c, r): r = 0 is the top row. pos = world position of the grid centre. */
export function facewall({ pos = [0, 0, 0], cols = 10, rows = 10, pitch = [1, 1.15], r = 0.42, state = () => ({}), seed = 3, id = "faces" } = {}) {
  const [px, py] = pitch;
  const gx = (cols - 1) / 2, gy = (rows - 1) / 2;
  const map = (x, y, z) => {
    const c = max(0, min(cols - 1, round(x / px + gx))), rr = max(0, min(rows - 1, round(gy - y / py)));
    const cx = (c - gx) * px, cy = (gy - rr) * py;
    const head = sdSphere(x - cx, y - cy, z, r);
    const sh = sdEllipsoid(x - cx, y - cy + r * 1.45, z - 0.02, r * 1.15, r * 0.62, r * 0.55);
    setPart(head < sh ? 1 : 2);
    return min(head, sh);
  };
  const material = (h) => {
    const x = h.lx, y = h.ly;
    const c = max(0, min(cols - 1, round(x / px + gx))), rr = max(0, min(rows - 1, round(gy - y / py)));
    const i = rr * cols + c;
    const cx = (c - gx) * px, cy = (gy - rr) * py;
    const k = hash3(i, 1, seed, 1), sk = SKIN[floor(hash3(i, 2, seed, 2) * SKIN.length)], hr = HAIR[floor(hash3(i, 3, seed, 3) * HAIR.length)], sh = SHIRT[floor(hash3(i, 4, seed, 4) * SHIRT.length)];
    h.spec = 0.1; h.wrap = 0.35;
    if (h.part === 2) { h.r = sh[0]; h.g = sh[1]; h.b = sh[2]; return; }
    const u = (x - cx) / r, v = (y - cy) / r;
    // hair: a cap over the top and the back
    const hairLine = 0.52 + 0.18 * (hash3(i, 5, seed, 5) - 0.5) * 2 + (k > 0.7 ? -0.5 : 0) ;
    if (v > hairLine || (h.lz < 0 && v > -0.2) || (k > 0.84 && v > 0.1 && abs(u) > 0.78)) { h.r = hr[0]; h.g = hr[1]; h.b = hr[2]; h.spec = 0.25; return; }
    h.r = sk[0]; h.g = sk[1]; h.b = sk[2];
    if (h.nz > 0.2 || h.lz > 0.1) paintFace(h, u, v, state(i, c, rr) || {}, sk);
  };
  return sdfObject({ map, bound: [0, 0, 0, sqrt((cols * px) ** 2 + (rows * py) ** 2) / 2 + 2], origin: pos, material, id });
}

/** A flat clip screen with one big face on it (state = { open, smile }). Faces +z; w x h in world units. */
export function screen({ pos = [0, 0, 0], w = 4.2, h = 2.8, state = {}, glow = 0.35, id = "screen" } = {}) {
  const map = (x, y, z) => { setPart(1); return sdRoundBox(x, y, z, w / 2, h / 2, 0.12, 0.1); };
  const material = (hh) => {
    const inside = abs(hh.lx) < w / 2 - 0.22 && abs(hh.ly) < h / 2 - 0.22 && hh.lz > 0.05;
    hh.spec = 0.2;
    if (!inside) { hh.r = 0.98; hh.g = 0.94; hh.b = 0.86; return; }
    const R = h * 0.36, u = hh.lx / R, v = hh.ly / R;
    hh.r = 0.86; hh.g = 0.9; hh.b = 1.0; hh.er = glow * 0.5; hh.eg = glow * 0.5; hh.eb = glow * 0.55;
    if (u * u + v * v < 1) {
      const sk = [0.99, 0.82, 0.66]; hh.r = sk[0]; hh.g = sk[1]; hh.b = sk[2];
      paintFace(hh, u, v, state, sk);
    }
  };
  return sdfObject({ map, bound: [0, 0, 0, max(w, h)], origin: pos, material, id });
}
export const meta = [
  { name: "sdfFacewall.facewall", tags: ["3d", "sdf", "people", "crowd", "face", "grid"], params: { cols: "n", rows: "n", pitch: "[x,y]", state: "(i,c,r)->{open,smile}" },
    note: "a grid of round-headed people with a painted face per cell (calm, smiling, or mid-yawn); screen() a flat clip panel with one big face" },
];
