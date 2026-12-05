// Gas giants, ring systems, toy planets and cut-open balls for render3d (kit/sdf.js) scenes that are NOT in space: a banded
// planet with a face and its ring system as one SDF object (so the ball shadows the rings and the rings shadow the ball), a toy
// Earth with real continents (sdf-earth.js isLand) and a face, and a "cake slice" cutaway that shows a ball's layers by radius.
// Made for bath-size planets in a bathroom (films/why-arcade/saturn-float), usable anywhere a planet is a character.
//
// Units are the scene's own. Pure functions of their arguments (t in seconds, integer seeds); nothing reads a clock.
//
//   const sat = gasGiant({ pos, r: 0.45, axis: tiltAxis(0.45, 0.2), t, face: { dir: toCam, mood: "happy" } });
//   const earth = toyEarth({ pos, r: 0.16, t, face: { dir: toCam, mood: "worry" } });
//   render3d(g.fb, { camera, light, sky, objects: [sat, earth, ...] });
//
// Every material may be wrapped (e.g. kit/sdf-bathroom.js underwater()) because each returns a plain sdfObject.
import { sdfObject, setPart, partId, faceLayer, fbm3, noise3, hash3, clamp01, mix, mixCol, smoothstep } from "./sdf.js";
import { isLand } from "./sdf-earth.js";

const { sqrt, abs, max, min, atan2, asin, sin, cos, floor, PI } = Math;
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const nrm = (a) => { const l = sqrt(dot(a, a)) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

/** A unit axis tilted from straight up by `tilt` rad, leaning toward azimuth `az` (rad, 0 = +z). */
export const tiltAxis = (tilt, az = 0) => nrm([sin(tilt) * sin(az), cos(tilt), sin(tilt) * cos(az)]);

/** Saturn's palette: cream, butterscotch, caramel belts, a pale gold and a hazy polar tan; rings in cream and dust. */
export const SATURN = {
  bands: [[0.0, [0.98, 0.9, 0.7]], [0.1, [0.97, 0.86, 0.62]], [0.2, [0.93, 0.7, 0.36]], [0.27, [0.98, 0.88, 0.66]], [0.36, [0.86, 0.58, 0.28]],
    [0.45, [0.95, 0.78, 0.48]], [0.55, [0.8, 0.52, 0.26]], [0.66, [0.9, 0.72, 0.46]], [0.78, [0.76, 0.56, 0.36]], [1.0, [0.62, 0.5, 0.38]]],
  ring: { c: [0.62, 0.52, 0.4], b: [0.99, 0.93, 0.78], a: [0.9, 0.8, 0.62], dust: [0.75, 0.62, 0.45] },
};

function bandColor(stops, u) {
  if (u <= stops[0][0]) return stops[0][1];
  for (let i = 1; i < stops.length; i++) if (u <= stops[i][0]) { const k = (u - stops[i - 1][0]) / (stops[i][0] - stops[i - 1][0]); return mixCol(stops[i - 1][1], stops[i][1], smoothstep(0.25, 0.75, k)); }
  return stops[stops.length - 1][1];
}

/** Frame for a face that looks along `dir` with `up` as up. */
function faceFrame(face) {
  if (!face) return null;
  const fd = nrm(face.dir || [0, 0, 1]);
  const fr = nrm(cross(face.up || [0, 1, 0], fd));
  const fu = cross(fd, fr);
  return { ...face, fd, fr, fu, size: face.size ?? 0.62 };
}

/** Paint a face (sdf.js faceLayer + a closed mouth for moods) where the unit normal n faces F.fd. Returns true when painted. */
export function paintFace(h, n, F) {
  const front = n[0] * F.fd[0] + n[1] * F.fd[1] + n[2] * F.fd[2];
  if (front < 0.2) return false;
  const s = F.size;
  const u = (n[0] * F.fr[0] + n[1] * F.fr[1] + n[2] * F.fr[2]) / s;
  const v = (n[0] * F.fu[0] + n[1] * F.fu[1] + n[2] * F.fu[2]) / s;
  const hit = faceLayer(h, u, v, { eyeX: 0.34, eyeY: 0.1, eyeW: 0.17, eyeH: 0.22, irisR: 0.78, slit: 0.55, iris: F.iris || [0.22, 0.13, 0.07], brow: F.brow ?? true, mouthY: -0.34, mouthW: 0.2, cheek: F.cheek ?? true, ...F });
  if (hit) { h.spec = 0.3; h.wrap = 0.4; return true; }
  if ((F.mouth || 0) <= 0.05) {
    const mood = F.mood || "neutral", my = -0.34, mw = 0.18;
    const au = abs(u);
    if (mood === "wide" || mood === "scared") {
      const e = (u / 0.075) ** 2 + ((v - my) / 0.085) ** 2;
      if (e < 1) { h.r = 0.32; h.g = 0.06; h.b = 0.08; h.spec = 0; return true; }
    } else if (au < mw) {
      const k = (au / mw) ** 2;
      const curve = mood === "happy" ? 0.1 : mood === "smug" ? 0.05 * (u > 0 ? 1.6 : 0.4) : mood === "worry" ? -0.07 : 0.0;
      const wv = my - curve * (1 - k) + curve * 0.4;
      if (abs(v - wv) < 0.03) { h.r = 0.22; h.g = 0.07; h.b = 0.06; h.spec = 0; return true; }
    }
  }
  return false;
}

/**
 * A banded gas giant with a ring system, as one SDF object.
 *   pos, r: centre and radius; axis: the spin axis (unit; the rings lie in the plane normal to it); spin (rad) turns the bands;
 *   t (s) drifts the bands; seed; palette (SATURN); rings: { r1, r2, thick, gaps: [[radius, half width], ...] } in units of r,
 *   or false; squash [sx, sy] (0.1 = 10 % taller/wider: a hop's squash and stretch, along the world y axis); oblate (0.1 flattens
 *   the poles like the real planet); face: { dir, up, mood, look, blink, mouth, size, cheek } (moods as sdf.js faceLayer).
 *   cut: { n, n2 (unit normals of planes through the centre), layers: [[fromR(0-1), [r,g,b], emission 0-1], ...] } removes the
 *   wedge where both n and n2 point (a cake slice; n2 = n or omitted removes the half n points to).
 * Parts: 1 ball, 2 rings, 3 cut face. h.part / partId tell them apart for wrappers.
 */
export function gasGiant({ pos, r, axis = [0, 1, 0], spin = 0, t = 0, seed = 22, palette = SATURN, rings = {}, squash = 0, oblate = 0.08, face = null, cut = null, id = "gasgiant", castShadow = true } = {}) {
  const ax = nrm(axis);
  const e1 = nrm(abs(ax[1]) < 0.9 ? cross(ax, [0, 1, 0]) : cross(ax, [1, 0, 0]));
  const e2 = cross(ax, e1);
  const R = rings === false ? null : { r1: 1.24, r2: 2.25, thick: 0.012, gaps: [[1.95, 0.035], [2.16, 0.008]], ...rings };
  const F = faceFrame(face);
  const sq = 1 + squash, sqy = 1 / sq;                 // volume-keeping squash: wider and shorter (squash > 0) or taller (< 0)
  const ob = 1 - oblate;
  const cn = cut ? nrm(cut.n) : null, cn2 = cut ? nrm(cut.n2 || cut.n) : null;
  const ballD = (x, y, z) => {
    // ellipsoid: squash in world y, oblate along the axis
    const xs = x / sq, ys = y / sqy, zs = z / sq;
    const a = xs * ax[0] + ys * ax[1] + zs * ax[2];
    const px = xs - ax[0] * a * (1 - 1 / ob), py = ys - ax[1] * a * (1 - 1 / ob), pz = zs - ax[2] * a * (1 - 1 / ob);
    const l = sqrt(px * px + py * py + pz * pz);
    return (l - r) * min(sq, sqy, ob);
  };
  const ringD = (x, y, z) => {
    if (!R) return 1e9;
    const a = x * ax[0] + y * ax[1] + z * ax[2];
    const qx = x - ax[0] * a, qy = y - ax[1] * a, qz = z - ax[2] * a;
    const rho = sqrt(qx * qx + qy * qy + qz * qz) / r;
    let dx = max(R.r1 - rho, rho - R.r2);
    for (const [gr, gw] of R.gaps) dx = max(dx, gw - abs(rho - gr));
    dx *= r;
    const dy = abs(a) - R.thick * r;
    const ox = max(dx, 0), oy = max(dy, 0);
    return sqrt(ox * ox + oy * oy) + min(max(dx, dy), 0);
  };
  const map = (x, y, z) => {
    let d = ballD(x, y, z), part = 1;
    if (cn) {
      const c = min(x * cn[0] + y * cn[1] + z * cn[2], x * cn2[0] + y * cn2[1] + z * cn2[2]);   // removes the wedge c1 > 0 and c2 > 0
      if (c > d) { d = c; part = 3; }
    }
    const rd = ringD(x, y, z);
    if (rd < d) { d = rd; part = 2; }
    setPart(part);
    return d;
  };
  const bound = [0, 0, 0, r * (R ? R.r2 + 0.05 : 1.3) * (1 + abs(squash))];
  const material = (h) => {
    const x = h.lx, y = h.ly, z = h.lz;
    const part = h.part;
    if (part === 2) {
      const a = x * ax[0] + y * ax[1] + z * ax[2];
      const qx = x - ax[0] * a, qy = y - ax[1] * a, qz = z - ax[2] * a;
      const rho = sqrt(qx * qx + qy * qy + qz * qz) / r;
      const P = palette.ring;
      let c = rho < 1.52 ? mixCol(P.c, P.b, smoothstep(1.42, 1.56, rho)) : rho < 1.95 ? P.b : P.a;
      const ringlet = noise3(rho * 60, 0.5, seed, seed + 3);
      c = mixCol(c, P.dust, 0.35 * smoothstep(0.5, 0.85, ringlet));
      c = mixCol(c, [1, 0.98, 0.9], 0.25 * smoothstep(0.62, 0.9, noise3(rho * 140, 1.5, seed, seed + 8)));
      h.r = c[0]; h.g = c[1]; h.b = c[2]; h.spec = 0.15; h.wrap = 0.6; h.rim = 0.6;
      return;
    }
    const l = sqrt(x * x + y * y + z * z) || 1;
    if (part === 3 && cut) {
      // the cut face: layers by radius (0 centre .. 1 cloud tops)
      const u = l / r;
      let c = cut.layers[0][1], em = cut.layers[0][2] || 0;
      for (const L of cut.layers) if (u >= L[0]) { c = L[1]; em = L[2] || 0; }
      // soft dither between layers
      const swirl = fbm3(x / r * 5, y / r * 5, z / r * 5, seed + 40, 3);
      c = mixCol(c, [1, 0.95, 0.85], 0.12 * smoothstep(0.55, 0.8, swirl));
      h.r = c[0]; h.g = c[1]; h.b = c[2]; h.er = c[0] * em; h.eg = c[1] * em; h.eb = c[2] * em; h.wrap = 0.5; h.spec = 0.05; h.rim = 0.2;
      return;
    }
    const n = [x / l, y / l, z / l];
    const lat = n[0] * ax[0] + n[1] * ax[1] + n[2] * ax[2];
    const b1 = dot(n, e1), b2 = dot(n, e2);
    const cs = cos(spin), sn = sin(spin);
    const u1 = b1 * cs + b2 * sn, u2 = -b1 * sn + b2 * cs;
    const lon = atan2(u2, u1);
    const warp = 0.025 * (fbm3(u1 * 3 + t * 0.02, lat * 8, u2 * 3, seed, 3) - 0.5) + 0.006 * sin(lon * 6 + lat * 40 + t * 0.3);
    const aL = abs(lat) + warp;
    let c = bandColor(palette.bands, clamp01(aL));
    // fine streaks and a few pale storm ovals
    c = mixCol(c, [1, 0.95, 0.82], 0.18 * smoothstep(0.6, 0.85, noise3(lon * 2, aL * 70, 0.5, seed + 2)));
    const so = noise3(u1 * 7, lat * 11, u2 * 7, seed + 9);
    c = mixCol(c, [1, 0.96, 0.86], 0.5 * smoothstep(0.82, 0.9, so) * smoothstep(0.15, 0.3, abs(lat)));
    h.r = c[0]; h.g = c[1]; h.b = c[2]; h.spec = 0.18; h.shin = 18; h.wrap = 0.35; h.rim = 1.3;
    if (F) paintFace(h, n, F);
  };
  return sdfObject({ map, bound, origin: pos, material, id, castShadow, minPx: 0.3 });
}

/**
 * A toy Earth with continents (sdf-earth.js isLand), polar caps, a few clouds and a face, as an SDF ball.
 *   pos, r, spin (rad about world y), t (s), squash (as gasGiant), face, seed;
 *   cut: { n, layers } as gasGiant (crust, rock mantle, metal core); the cut face is part 3.
 */
export function toyEarth({ pos, r, spin = 0, t = 0, squash = 0, face = null, cut = null, seed = 5, id = "toyearth", clouds = 1 } = {}) {
  const F = faceFrame(face);
  const sq = 1 + squash, sqy = 1 / sq;
  const cn = cut ? nrm(cut.n) : null, cn2 = cut ? nrm(cut.n2 || cut.n) : null;
  const ball = (x, y, z) => (sqrt((x / sq) ** 2 + (y / sqy) ** 2 + (z / sq) ** 2) - r) * min(sq, sqy);
  const map = (x, y, z) => {
    let d = ball(x, y, z), part = 1;
    if (cn) {
      const c = min(x * cn[0] + y * cn[1] + z * cn[2], x * cn2[0] + y * cn2[1] + z * cn2[2]);
      if (c > d) { d = c; part = 3; }
    }
    setPart(part);
    return d;
  };
  const material = (h) => {
    const x = h.lx, y = h.ly, z = h.lz;
    const l = sqrt(x * x + y * y + z * z) || 1;
    if (h.part === 3 && cut) {
      const u = l / r;
      let c = cut.layers[0][1], em = cut.layers[0][2] || 0;
      for (const L of cut.layers) if (u >= L[0]) { c = L[1]; em = L[2] || 0; }
      c = mixCol(c, [1, 0.9, 0.7], 0.12 * smoothstep(0.55, 0.8, fbm3(x / r * 6, y / r * 6, z / r * 6, seed + 40, 3)));
      h.r = c[0]; h.g = c[1]; h.b = c[2]; h.er = c[0] * em; h.eg = c[1] * em; h.eb = c[2] * em; h.wrap = 0.5; h.rim = 0.2;
      return;
    }
    const n = [x / l, y / l, z / l];
    const lat = asin(clamp01((n[1] + 1) / 2) * 2 - 1) * 180 / PI;
    const lon = (atan2(n[0], n[2]) - spin) * 180 / PI;
    const lonW = ((lon + 540) % 360) - 180;
    let c;
    if (abs(lat) > 72) c = [0.95, 0.97, 1.0];
    else if (isLand(lonW, lat)) {
      const dry = smoothstep(0.45, 0.7, noise3(lonW * 0.05, lat * 0.05, 0.3, seed));
      c = abs(lat) < 32 && dry > 0.4 ? [0.82, 0.68, 0.42] : mixCol([0.3, 0.62, 0.3], [0.45, 0.7, 0.32], dry);
    } else c = mixCol([0.16, 0.44, 0.86], [0.22, 0.58, 0.95], 0.5 + 0.5 * sin(lat * 0.1));
    if (clouds > 0) {
      const cl = fbm3(n[0] * 4 + t * 0.03, n[1] * 6, n[2] * 4, seed + 7, 4);
      c = mixCol(c, [1, 1, 1], clouds * 0.85 * smoothstep(0.58, 0.68, cl));
    }
    h.r = c[0]; h.g = c[1]; h.b = c[2]; h.spec = 0.35; h.shin = 30; h.wrap = 0.3; h.rim = 1.2;
    if (F) paintFace(h, n, F);
  };
  return sdfObject({ map, bound: [0, 0, 0, r * 1.3], origin: pos, material, id, minPx: 0.3 });
}

/** Layers for a cut-open Saturn: thin gas at the top, thicker gas, liquid hydrogen, metallic hydrogen, a rock-and-metal core. */
export const SATURN_LAYERS = [[0, [0.55, 0.42, 0.36], 0.35], [0.2, [0.86, 0.6, 0.3], 0.25], [0.45, [0.95, 0.76, 0.42], 0.12], [0.75, [0.98, 0.88, 0.66], 0.05], [0.93, [1.0, 0.95, 0.82], 0.0]];
/** Layers for a cut-open Earth: a glowing iron and nickel core, a rock mantle, the crust. */
export const EARTH_LAYERS = [[0, [1.0, 0.85, 0.45], 0.7], [0.35, [0.98, 0.6, 0.25], 0.45], [0.55, [0.78, 0.36, 0.2], 0.15], [0.93, [0.55, 0.42, 0.32], 0]];

export const meta = [
  { name: "sdfGasgiant.gasGiant", tags: ["3d", "sdf", "planet", "saturn", "rings", "face", "space", "character"], params: { pos: "[x,y,z]", r: "radius", axis: "spin axis", rings: "{r1,r2,thick,gaps}|false", squash: "hop squash", face: "{dir,mood,look}", cut: "{n, layers}" } },
  { name: "sdfGasgiant.toyEarth", tags: ["3d", "sdf", "planet", "earth", "face", "character"], params: { pos: "[x,y,z]", r: "radius", spin: "rad", face: "{dir,mood}", cut: "{n, layers}" } },
];
