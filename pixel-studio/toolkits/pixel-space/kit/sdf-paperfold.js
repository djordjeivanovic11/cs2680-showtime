// A sheet of paper being folded in half again and again, for the SDF renderer (kit/sdf.js): the stack after k folds (2^k layers,
// a rounded block whose edges show the layer lines), the fold in progress (the flap turning over a hinge on the top of the stack,
// the paper curving round the hinge in nested half circles, one per layer: the outside layers on the bigger circles), an optional
// face on the top (the sheet as a hero), and colour hooks for a cutaway (light up the outer layer, glow the curved paper).
// The same rig draws a desk-top sheet at true scale and an exaggerated cross-section (set `exag` and look along the hinge).
//
// Units: mm (a letter sheet is 216 x 279), +y up, the sheet lies on y = 0 (a desk), centred on `origin` before the first fold.
// Folds alternate (order "alt": fold 1 brings the +x half over onto the -x half, fold 2 brings the +z half over onto the -z
// half, ...) or always run across x (order "one", a long strip folded the same way every time).
//
// opts = {
//   size: [Lx, Lz] (mm, default [216, 279]), tau: one layer's thickness (mm, default 0.1), exag: thickness multiplier (default 1),
//   folds: completed folds k (0-), fold: progress of fold k+1 (0-1; the flap's turn = fold * PI), order: "alt" | "one",
//   origin: [x, y, z], color: [r,g,b] (the paper), line: [r,g,b] (the layer lines), lines: 0-1 (strength, default 0.55),
//   face: faceLayer options | null (on the top of the stack, centred on the part that stays put), faceScale (default 0.42),
//   outer: 0-1 (light up the outside layer), curve: 0-1 (glow on the paper in the curved hinge), layerTint(i, n) -> [r,g,b] | null,
//   flapSide: [sx, sz] which half folds over on each axis (+1 the +x / +z half, -1 the other), faceFlip (face drawn for a camera
//   looking along +z instead of -z), round: 0-1 (rounding of the block's edges as a share of its height, default 0.45), id
// }
// Exports paperFold(opts) -> sdfObject, paperGeom(opts) -> the stack's box and hinge (for cameras, hands and labels), and
// paperPoint(opts, which) -> world points ("top", "flapEdge", "hinge", "edge"). Pure functions: no clocks, no randomness.

import { sdfObject, sdRoundBox, sdBox, setPart, clamp01, mix, mixCol, smoothstep, faceLayer, lodFade, hash3 } from "./sdf.js";

const { sqrt, abs, min, max, sin, cos, floor, atan2, PI } = Math;

const DEF = { flapSide: [1, 1], size: [216, 279], tau: 0.1, exag: 1, folds: 0, fold: 0, order: "alt", origin: [0, 0, 0], color: [1.0, 0.36, 0.62], line: [0.74, 0.16, 0.4], lines: 0.55, face: null, faceScale: 0.42, outer: 0, curve: 0, layerTint: null, round: 0.45, id: "paper" };

/** Which axis fold i (1-based) runs across: 0 = x (the hinge runs along z), 1 = z (the hinge runs along x). */
const axisOf = (i, order) => (order === "one" ? 0 : (i - 1) % 2);

/** The stack after k folds and the fold in progress: { x0, x1, z0, z1, h (height), n (layers), axis (of fold k+1), a (half the
 *  folding length), hinge (world point at the middle of the hinge), cx, cz } in world units. */
export function paperGeom(opts = {}) {
  const o = { ...DEF, ...opts };
  const ox = o.origin[0], oy = o.origin[1], oz = o.origin[2];
  let x0 = ox - o.size[0] / 2, x1 = ox + o.size[0] / 2, z0 = oz - o.size[1] / 2, z1 = oz + o.size[1] / 2;
  const k = max(0, floor(o.folds));
  const fs = o.flapSide || [1, 1];
  for (let i = 1; i <= k; i++) {
    if (axisOf(i, o.order) === 0) { if (fs[0] > 0) x1 = (x0 + x1) / 2; else x0 = (x0 + x1) / 2; }
    else { if (fs[1] > 0) z1 = (z0 + z1) / 2; else z0 = (z0 + z1) / 2; }
  }
  const n = 2 ** k, t = o.tau * o.exag, h = n * t;
  const axis = axisOf(k + 1, o.order);
  const hx = axis === 0 ? (x0 + x1) / 2 : (x0 + x1) / 2, hz = axis === 0 ? (z0 + z1) / 2 : (z0 + z1) / 2;
  const a = axis === 0 ? (x1 - x0) / 2 : (z1 - z0) / 2;
  const sgn = axis === 0 ? (fs[0] > 0 ? 1 : -1) : (fs[1] > 0 ? 1 : -1);
  return { x0, x1, z0, z1, h, n, t, k, axis, a, sgn, y0: oy, hinge: [hx, oy + h, hz], cx: (x0 + x1) / 2, cz: (z0 + z1) / 2 };
}

/** World points on the paper: "top" (centre of the top), "flapEdge" (middle of the flap's free edge, moving with the fold),
 *  "hinge" (middle of the hinge), "edge" (middle of the edge the flap lands on), "stay" (centre of the part that stays put). */
export function paperPoint(opts = {}, which = "top") {
  const o = { ...DEF, ...opts };
  const G = paperGeom(o);
  const phi = clamp01(o.fold) * PI;
  const toW = (u, y, w) => (G.axis === 0 ? [G.hinge[0] + G.sgn * u, y, G.hinge[2] + w] : [G.hinge[0] + w, y, G.hinge[2] + G.sgn * u]);
  const yt = G.y0 + G.h;
  if (which === "hinge") return G.hinge.slice();
  if (which === "edge") return toW(-G.a, yt, 0);
  if (which === "stay") return toW(-G.a / 2, yt, 0);
  if (which === "flapEdge") { const u = G.a * cos(phi), y = G.a * sin(phi); return toW(u, yt + y, 0); }
  // top: the top of the whole stack (after the fold lands it is twice as high over the part that stays)
  return o.fold >= 1 ? toW(-G.a / 2, yt + G.h, 0) : [G.cx, yt, G.cz];
}

/** The folding sheet as an sdfObject. */
export function paperFold(opts = {}) {
  const o = { ...DEF, ...opts };
  const G = paperGeom(o);
  const phi = clamp01(o.fold) * PI, cp = cos(phi), sp = sin(phi);
  const folding = o.fold > 0.0005;
  const H = G.h, T = G.t, A = G.a, n = G.n;
  // the extent of the stack across the hinge (w), half of it
  const wHalf = G.axis === 0 ? (G.z1 - G.z0) / 2 : (G.x1 - G.x0) / 2;
  const hx = G.hinge[0], hy = G.hinge[1], hz = G.hinge[2];
  const rr = min(H * o.round, A * 0.25, wHalf * 0.25);
  // local fold frame: u across the hinge (+ = the flap side), w along it, y up (relative to the hinge, which sits on the top)
  const sg = G.sgn;
  const frame = (x, z) => (G.axis === 0 ? [sg * (x - hx), z - hz] : [sg * (z - hz), x - hx]);
  // part ids: 1 the part that stays, 2 the flap, 3 the curve at the hinge
  const map = (x, y, z) => {
    const [u, w] = frame(x, z);
    const yy = y - hy;
    let d, pid;
    if (!folding) {
      d = sdRoundBox(u, yy + H / 2, w, A * 2 / 2, H / 2, wHalf, rr);
      // the box of the whole stack is centred on the hinge across u (the hinge is the stack's middle)
      pid = 1;
    } else {
      d = sdRoundBox(u + A / 2, yy + H / 2, w, A / 2, H / 2, wHalf, rr);
      pid = 1;
      // the flap: rotate the point back by -phi about the hinge, then test the box u in [0, A], y in [-H, 0]
      const fu = u * cp + yy * sp, fy = -u * sp + yy * cp;
      const df = sdRoundBox(fu - A / 2, fy + H / 2, w, A / 2, H / 2, wHalf, rr);
      if (df < d) { d = df; pid = 2; }
      // the curve: a sector of a cylinder round the hinge, radius H, from straight down to the flap's inner edge
      const rho = sqrt(u * u + yy * yy);
      const nbx = -sin(-PI / 2 + phi), nby = cos(-PI / 2 + phi);
      const dc = max(max(rho - H, -u * (phi < PI * 0.999 ? 1 : 1)), max(u * nbx + yy * nby, abs(w) - wHalf));
      const dcs = phi > 0.02 ? max(dc, -rho) : 1e9;
      if (dcs < d) { d = dcs; pid = 3; }
    }
    setPart(pid);
    return d;
  };
  const pc = o.color, lc = o.line;
  const material = (h) => {
    const [u, w] = frame(h.lx, h.lz);
    const yy = h.ly - hy;
    // depth into the stack from its top (inner layer = 0), in layers
    let depth;
    if (h.part === 3) depth = sqrt(u * u + yy * yy);
    else if (h.part === 2) depth = -(-u * sp + yy * cp);
    else depth = -yy;
    const li = clamp01(depth / max(H, 1e-9)) * n;
    const idx = min(n - 1, max(0, floor(li)));
    let c = pc;
    if (o.layerTint) { const tc = o.layerTint(idx, n); if (tc) c = tc; }
    // layer lines on the edges (faces whose normal is mostly sideways), faded when a layer is under about 1.5 px
    // how far the surface normal is from the layers' own normal (edges show lines, broad faces don't)
    const nu = (G.axis === 0 ? h.nx : h.nz) * sg;
    let ln;
    if (h.part === 3) { const r = max(1e-9, sqrt(u * u + yy * yy)); ln = abs(nu * u / r + h.ny * yy / r); }
    else if (h.part === 2) ln = abs(-nu * sp + h.ny * cp);
    else ln = abs(h.ny);
    const side = 1 - ln;
    const fr = li - floor(li);
    const lf = lodFade(T, h.px) * o.lines * smoothstep(0.45, 0.8, side);
    if (lf > 0 && (fr < 0.2 || fr > 0.94)) c = mixCol(c, lc, lf);
    if (o.outer > 0 && idx >= n - 1) { c = mixCol(c, [1, 0.95, 0.6], o.outer * 0.7); h.er = 0.35 * o.outer; h.eg = 0.3 * o.outer; h.eb = 0.12 * o.outer; }
    if (o.curve > 0 && h.part === 3) { const k = o.curve * (0.4 + 0.6 * idx / max(1, n - 1)); c = mixCol(c, [1, 0.86, 0.5], 0.55 * k); h.er += 0.8 * k; h.eg += 0.5 * k; h.eb += 0.22 * k; }
    // a little paper grain
    const gr = 0.03 * (hash3(floor(h.lx * 2.5), floor(h.lz * 2.5), 3, 11) - 0.5) * lodFade(0.4, h.px) * (1 - lodFade(0.4, h.px * 0.25));
    h.r = clamp01(c[0] + gr); h.g = clamp01(c[1] + gr); h.b = clamp01(c[2] + gr);
    h.spec = 0.12; h.shin = 14; h.wrap = 0.25;
    // the face on the top of the part that stays put (or the landed flap), centred on it
    if (o.face && h.ny > 0.75 && (h.part === 1 || (h.part === 2 && o.fold > 0.93) || !folding)) {
      const fsx = smoothstep(0, 0.25, o.fold);
      const cu = folding ? -A / 2 * fsx : 0;
      const R = max(1e-6, mix(min(A, wHalf), min(A / 2, wHalf), folding ? fsx : 0) * 2 * o.faceScale);
      // the face's centre in world x, z; screen-up on the top face is -z (a camera in front at +z looking down the desk)
      const fcx = G.axis === 0 ? hx + sg * cu : hx, fcz = G.axis === 0 ? hz : hz + sg * cu;
      const fu = (h.lx - fcx) / R * (o.faceFlip ? -1 : 1);
      const fv = -(h.lz - fcz) / R * (o.faceFlip ? -1 : 1);
      if (abs(fu) < 1.2 && abs(fv) < 1.2) {
        if (faceLayer(h, fu, fv, { eyeX: 0.36, eyeY: 0.12, eyeW: 0.17, eyeH: 0.22, irisR: 0.72, slit: 0.6, iris: [0.25, 0.1, 0.16], brow: true, mouthY: -0.36, mouthW: 0.2, ...o.face })) { h.spec = 0.15; return; }
        const mood = o.face.mood || "neutral";
        // a closed mouth line when faceLayer drew none: a smile, a flat line or a frown
        if (!(o.face.mouth > 0.05)) {
          const my = (o.face.mouthY ?? -0.36), mw = 0.17;
          if (abs(fu) < mw) {
            const k = (fu / mw) ** 2;
            const curve = mood === "happy" || mood === "smug" ? -0.08 * (1 - k) : mood === "worry" || mood === "focus" || mood === "scared" ? 0.07 * (1 - k) : 0;
            if (abs(fv - (my + curve)) < 0.03) { h.r = 0.32; h.g = 0.06; h.b = 0.14; return; }
          }
        }
        if (o.face.cheek !== false && ((abs(fu) - 0.52) / 0.12) ** 2 + ((fv + 0.14) / 0.07) ** 2 < 1) { h.r = mix(h.r, 1, 0.35); h.g = mix(h.g, 0.6, 0.35); h.b = mix(h.b, 0.7, 0.35); }
      }
    }
  };
  const ext = max(A * 2, wHalf * 2, H * 3) ;
  const bound = [G.cx, G.y0 + max(H * 2, A) * 0.5, G.cz, sqrt((G.x1 - G.x0) ** 2 + (G.z1 - G.z0) ** 2) / 2 + A + H * 2 + 1];
  void ext; void sdBox;
  return sdfObject({ id: o.id, map, bound, material, minPx: 0.3 });
}

export const meta = [
  { name: "sdfPaperfold.paperFold", tags: ["3d", "sdf", "paper", "fold", "origami", "layers", "cutaway", "face", "doubling"],
    params: { folds: "completed folds", fold: "0-1 progress of the next", size: "[Lx, Lz] mm", tau: "mm a layer", exag: "thickness x", order: "alt|one", face: "faceLayer opts|null", outer: "0-1", curve: "0-1", layerTint: "(i, n) => rgb" },
    note: "a sheet folded in half k times (2^k layers) with the next fold in progress: flap over a hinge, nested half circles at the crease (outer layers on bigger circles), layer lines on the edges, optional face; paperGeom/paperPoint for cameras, hands and labels" },
];
