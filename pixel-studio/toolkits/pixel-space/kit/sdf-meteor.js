// Meteors for the SDF renderer (kit/sdf.js): a meteoroid grain with a face that heats and boils, the glowing gas it sheds, the
// air molecules that hit it, and two screen-space helpers drawn after render3d (a meteor streak across a sky and a banded glow).
//
// Units are the scene's. A grain is built round its centre `pos` with radius `r`; `dir` is its direction of travel (the side
// facing the oncoming air is the side that heats first). Everything is a pure function of its arguments (t in seconds, seeded
// hashes): no clocks, no randomness.
//
//   meteorGrain({ pos, r, dir, heat 0-1, boil 0-1, seed, t, face })   -> sdfObject (a lumpy sand-coloured rock; heat ramps its
//        lit face from dull red to orange, yellow and white-hot; boil makes the hot surface bubble and flicker)
//   gasPlume({ pos, r, dir, amount 0-1, length, t, seed, n })        -> sphereSet of glowing gas puffs streaming off the grain's
//        back (unlit, yellow-white near the grain, cooling to orange along the trail)
//   airMolecules({ center, dir, speed, box, n, t, seed, hit })        -> sphereSet of two-atom air molecules streaming at the grain
//        (they travel along -dir in the grain's frame; `hit` lists molecule ids to light up)
//   meteorStreak(fb, { x0, y0, x1, y1, width, color, core, head, tail, t, seed })  screen-space streak (tail to head), additive,
//        banded and dithered like kit halos
//   glowDot(fb, x, y, { r, color, strength, levels })                 screen-space banded additive glow
import { sdfObject, sphereSet, setPart, noise3, fbm3, hash3, clamp01, mix, mixCol, smoothstep, faceLayer, sdSphere } from "./sdf.js";

const { sqrt, abs, min, max, floor, exp, sin, cos, PI } = Math;
const nrm = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const B4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

/** Heat ramp: 0 rock, 0.25 dull red, 0.5 orange, 0.75 yellow, 1 white-hot (emission colour, 0-1+). */
export function heatColor(k) {
  const S = [[0, [0, 0, 0]], [0.25, [0.55, 0.06, 0.02]], [0.5, [1.0, 0.36, 0.06]], [0.75, [1.0, 0.8, 0.32]], [1, [1.0, 0.97, 0.86]]];
  k = clamp01(k);
  for (let i = 1; i < S.length; i++) if (k <= S[i][0]) { const u = (k - S[i - 1][0]) / (S[i][0] - S[i - 1][0]); return mixCol(S[i - 1][1], S[i][1], u); }
  return S[S.length - 1][1];
}

/**
 * A meteoroid grain: a lumpy, gritty rock (sand coloured: quartz tan with dark flecks) with an optional face.
 *   pos, r: centre and radius; dir: travel direction (the front heats); heat 0-1; boil 0-1 (bubbling hot skin); spin (rad, turns
 *   the rock texture about dir); face: { dir (where it looks; default -dir? no: the camera side you pass), up, mood, blink, look,
 *   mouth, size } or null; colors: { rock, dark }.
 */
export function meteorGrain({ pos = [0, 0, 0], r = 1, dir = [1, 0, 0], heat = 0, boil = 0, seed = 3, t = 0, spin = 0, face = null, colors = null, id = "grain", outline = true } = {}) {
  const D = nrm(dir);
  const rock = colors?.rock || [0.86, 0.7, 0.48], dark = colors?.dark || [0.42, 0.3, 0.2];
  let F = null;
  if (face) {
    const fd = nrm(face.dir || [0, 0, 1]);
    const fr = nrm(cross(face.up || [0, 1, 0], fd));
    const fu = cross(fd, fr);
    F = { ...face, fd, fr, fu, size: face.size ?? 0.6 };
  }
  const cs = cos(spin), sn = sin(spin);
  const map = (x, y, z) => {
    // spin the texture frame about the travel axis (cheap: rotate about y for the lumps only)
    const qx = x * cs - z * sn, qz = x * sn + z * cs;
    const l = sqrt(x * x + y * y + z * z) || 1e-6;
    let d = l - 1;
    d -= 0.1 * (fbm3(qx * 1.3 + 2, y * 1.3, qz * 1.3, seed, 3) - 0.5) * 2;    // lumps
    d -= 0.035 * noise3(qx * 6, y * 6, qz * 6, seed + 5);                   // grit
    if (boil > 0) {
      const front = clamp01(((x * D[0] + y * D[1] + z * D[2]) / l + 0.35) / 1.35);
      d -= boil * front * 0.09 * smoothstep(0.45, 0.9, noise3(x * 5, y * 5 + t * 6, z * 5 - t * 4, seed + 9));
    }
    setPart(1);
    return d * 0.8;
  };
  const material = (h) => {
    const lx = h.lx, ly = h.ly, lz = h.lz;
    const qx = lx * cs - lz * sn, qz = lx * sn + lz * cs;
    // the face area stays clean (no flecks) so the eyes read
    const Lp = Math.hypot(lx, ly, lz) || 1;
    const onFace = F ? smoothstep(0.35, 0.6, (lx * F.fd[0] + ly * F.fd[1] + lz * F.fd[2]) / Lp) : 0;
    let c = mixCol(rock, dark, smoothstep(0.45, 0.75, fbm3(qx * 2.2, ly * 2.2, qz * 2.2, seed + 3, 3)) * (1 - 0.8 * onFace));
    if (onFace < 0.5 && hash3(floor(qx * 9), floor(ly * 9), floor(qz * 9), seed + 7) > 0.9) c = mixCol(c, [0.2, 0.15, 0.12], 0.7);   // dark flecks
    if (onFace < 0.5 && hash3(floor(qx * 11), floor(ly * 11), floor(qz * 11), seed + 8) > 0.94) c = mixCol(c, [1, 0.96, 0.9], 0.6);   // glints
    h.spec = 0.35; h.shin = 30; h.wrap = 0.15; h.rim = 1.2;
    // heat: the side facing the air glows first; at full heat the whole grain glows
    const fr = h.nx * D[0] + h.ny * D[1] + h.nz * D[2];
    const k = clamp01(heat * (1.15 + 0.6 * fr) - 0.15 * (1 - heat));
    if (k > 0) {
      let kk = k;
      if (boil > 0) kk = clamp01(k + boil * 0.25 * (noise3(lx * 6, ly * 6 + t * 7, lz * 6, seed + 11) - 0.4) * (1 - 0.7 * onFace));
      kk *= 1 - 0.35 * onFace;
      const e = heatColor(kk);
      c = mixCol(c, e, smoothstep(0.1, 0.7, kk) * 0.85);
      h.er += e[0] * kk * 0.6; h.eg += e[1] * kk * 0.6; h.eb += e[2] * kk * 0.6;
    }
    h.r = c[0]; h.g = c[1]; h.b = c[2];
    if (F) grainFace(h, F, k);
  };
  return sdfObject({ id, map, bound: [0, 0, 0, 1.3], origin: pos, scale: r, material, outline, minPx: 0.3 });
}

function grainFace(h, F, heat) {
  // map by the position on the (lumpy) ball, not its normal, so the grit does not tear the features
  const L = Math.hypot(h.lx, h.ly, h.lz) || 1;
  const nx = h.lx / L, ny = h.ly / L, nz = h.lz / L;
  const front = nx * F.fd[0] + ny * F.fd[1] + nz * F.fd[2];
  if (front < 0.2) return;
  const s = F.size;
  const u = (nx * F.fr[0] + ny * F.fr[1] + nz * F.fr[2]) / s;
  const v = (nx * F.fu[0] + ny * F.fu[1] + nz * F.fu[2]) / s;
  const er = h.er, eg = h.eg, eb = h.eb;
  const hit = faceLayer(h, u, v, { eyeX: 0.34, eyeY: 0.12, eyeW: 0.19, eyeH: 0.24, irisR: 0.72, slit: 0.6, iris: F.iris || [0.22, 0.14, 0.08], brow: true, mouthY: -0.34, mouthW: 0.2, ...F });
  if (hit) {
    // the face stays readable on a glowing grain: dim the emission under the eyes and mouth
    h.er = er * 0.25; h.eg = eg * 0.25; h.eb = eb * 0.25; h.spec = 0.3; h.wrap = 0.4;
    return;
  }
  if ((F.mouth || 0) <= 0.05) {
    const mood = F.mood || "neutral", my = -0.34, mw = 0.17;
    if (abs(u) < mw) {
      const k = (u / mw) ** 2;
      const curve = mood === "happy" ? 0.09 : mood === "worry" || mood === "scared" ? -0.07 : 0;
      if (abs(v - (my - curve * (1 - k) + curve * 0.4)) < 0.03) { h.r = 0.2; h.g = 0.06; h.b = 0.07; h.er *= 0.2; h.eg *= 0.2; h.eb *= 0.2; }
    }
  }
  void heat;
}

/**
 * Glowing gas streaming off a grain's back: n puffs on seeded loops flowing back along -dir from the surface to `length` (in
 * units of r), growing and cooling as they go (yellow-white to orange to dim red). amount 0-1 scales how many show and their glow.
 * spread: how wide the plume opens (in r per r of length). Unlit spheres (they feed bloom).
 */
export function gasPlume({ pos = [0, 0, 0], r = 1, dir = [1, 0, 0], amount = 1, length = 8, spread = 0.18, t = 0, seed = 5, n = 90, speed = 3.2, hot = null } = {}) {
  const D = nrm(dir);
  const e1 = nrm(abs(D[1]) < 0.9 ? cross(D, [0, 1, 0]) : cross(D, [1, 0, 0])), e2 = cross(D, e1);
  const X = [], Y = [], Z = [], R = [], C = [];
  for (let k = 0; k < n; k++) {
    if (hash3(k, 1, 0, seed) > amount) continue;   // fewer puffs at low amounts
    const per = 0.6 + 0.6 * hash3(k, 2, 0, seed);
    const ph = (t * speed / length / per + hash3(k, 3, 0, seed)) % 1;           // 0 at the grain, 1 at the tail end
    const a = hash3(k, 4, 0, seed) * 2 * PI, rad = sqrt(hash3(k, 5, 0, seed));
    const along = (0.6 + ph * length) * r;
    const wide = (0.55 + spread * ph * length) * r * rad;
    const w = 0.15 * r * sin(t * 9 + k);
    X.push(pos[0] - D[0] * along + (e1[0] * cos(a) + e2[0] * sin(a)) * wide + e1[0] * w);
    Y.push(pos[1] - D[1] * along + (e1[1] * cos(a) + e2[1] * sin(a)) * wide + e1[1] * w);
    Z.push(pos[2] - D[2] * along + (e1[2] * cos(a) + e2[2] * sin(a)) * wide + e1[2] * w);
    R.push(r * (0.08 + 0.24 * ph) * (0.6 + 0.6 * hash3(k, 6, 0, seed)));
    C.push(ph);
  }
  const material = (h) => {
    const ph = C[h.part] ?? 0.5;
    const c = hot ? mixCol(hot, [0.5, 0.12, 0.04], ph) : heatColor(1 - ph * 0.85);
    const glow = Math.min(1.4, (0.35 + 0.65 * amount) * (1 - ph * 0.65) * 1.5);
    h.unlit = 1; h.r = c[0] * glow; h.g = c[1] * glow; h.b = c[2] * glow;
    h.er = c[0] * glow * 0.5; h.eg = c[1] * glow * 0.5; h.eb = c[2] * glow * 0.5; h.outlineMul = 0;
  };
  return sphereSet({ n: X.length, x: X, y: Y, z: Z, r: R, material, outline: false, shadowOnGround: false });
}

/**
 * Air molecules (two-atom pairs: nitrogen and oxygen) in a box round `center`, streaming along -dir at `speed` units a second
 * (the grain's frame: the air rushes at it). box: [half-size along dir, half-size across]. Each molecule wraps round the box.
 * hit: { [id]: glow 0-1 } lights a molecule. Returns { set: sphereSet, mols: [{ id, p }] } so a film can find the ones near the grain.
 */
export function airMolecules({ center = [0, 0, 0], dir = [1, 0, 0], speed = 4, box = [6, 3], n = 24, t = 0, seed = 9, r = 0.12, hit = null, colors = null } = {}) {
  const D = nrm(dir);
  const e1 = nrm(abs(D[1]) < 0.9 ? cross(D, [0, 1, 0]) : cross(D, [1, 0, 0])), e2 = cross(D, e1);
  const X = [], Y = [], Z = [], R = [], IDS = [], mols = [];
  const cN = colors?.n || [0.55, 0.7, 0.95], cO = colors?.o || [0.95, 0.55, 0.5];
  for (let k = 0; k < n; k++) {
    const L = box[0] * 2;
    const s = ((hash3(k, 1, 1, seed) * L - t * speed * (0.9 + 0.2 * hash3(k, 7, 1, seed))) % L + L) % L - box[0];
    const a = (hash3(k, 2, 1, seed) * 2 - 1) * box[1], b = (hash3(k, 3, 1, seed) * 2 - 1) * box[1];
    const p = [center[0] + D[0] * s + e1[0] * a + e2[0] * b, center[1] + D[1] * s + e1[1] * a + e2[1] * b, center[2] + D[2] * s + e1[2] * a + e2[2] * b];
    const tumble = t * (1.5 + hash3(k, 4, 1, seed) * 2) + k;
    const ax = [cos(tumble) * e1[0] + sin(tumble) * D[0], cos(tumble) * e1[1] + sin(tumble) * D[1], cos(tumble) * e1[2] + sin(tumble) * D[2]];
    for (const sgn of [-1, 1]) { X.push(p[0] + ax[0] * r * 0.8 * sgn); Y.push(p[1] + ax[1] * r * 0.8 * sgn); Z.push(p[2] + ax[2] * r * 0.8 * sgn); R.push(r); IDS.push(k); }
    mols.push({ id: k, p, s });
  }
  const material = (h) => {
    const id = IDS[h.part];
    const oxy = hash3(id, 5, 1, seed) < 0.22;
    let c = oxy ? cO : cN;
    h.spec = 0.6; h.shin = 40; h.rim = 1.3;
    const g = hit ? hit[id] || 0 : 0;
    if (g > 0) { c = mixCol(c, [1, 0.95, 0.7], g); h.er += g * 0.9; h.eg += g * 0.8; h.eb += g * 0.4; }
    h.r = c[0]; h.g = c[1]; h.b = c[2];
  };
  return { set: sphereSet({ n: X.length, x: X, y: Y, z: Z, r: R, material, outline: true, shadowOnGround: false }), mols };
}

const rd = (p) => [p & 255, (p >>> 8) & 255, (p >>> 16) & 255];
const wr = (fb, i, r, g, b) => { fb.data[i] = (0xff000000 | (min(255, max(0, b | 0)) << 16) | (min(255, max(0, g | 0)) << 8) | min(255, max(0, r | 0))) >>> 0; };
function add(fb, X, Y, col, q) {
  if (X < 0 || Y < 0 || X >= fb.w || Y >= fb.h || q <= 0) return;
  const i = Y * fb.w + X, c = rd(fb.data[i]);
  wr(fb, i, c[0] + 255 * col[0] * q, c[1] + 255 * col[1] * q, c[2] + 255 * col[2] * q);
}

/**
 * A banded, dithered additive glow at (x, y) on the frame: r px (the falloff scale), color 0-1, strength, levels (bands).
 */
export function glowDot(fb, x, y, { r = 6, color = [1, 0.9, 0.6], strength = 1, levels = 6, reach = 3.2 } = {}) {
  const R = r * reach;
  const x0 = max(0, floor(x - R)), x1 = min(fb.w - 1, floor(x + R)), y0 = max(0, floor(y - R)), y1 = min(fb.h - 1, floor(y + R));
  for (let Y = y0; Y <= y1; Y++) for (let X = x0; X <= x1; X++) {
    const d = Math.hypot(X + 0.5 - x, Y + 0.5 - y);
    const k = strength * exp(-((d / r) ** 2) * 1.2);
    if (k < 0.02) continue;
    const q = floor(k * levels + B4[(Y & 3) * 4 + (X & 3)] / 16) / levels;
    add(fb, X, Y, color, q);
  }
}

/**
 * A meteor streak on the frame, from its tail (x0, y0) to its head (x1, y1): a thin white-hot core inside a coloured glow that
 * widens and brightens toward the head, with a bright head and a few sparks breaking off behind it. head 0-1 draws the streak
 * only up to that fraction (a streak still being drawn), tail 0-1 fades its start (a streak burning out). width: glow width at the
 * head (px). color: the glow colour; core: the core colour. strength scales everything (fade in and out).
 */
export function meteorStreak(fb, { x0, y0, x1, y1, width = 4, color = [1, 0.82, 0.4], core = [1, 0.98, 0.9], head = 1, tail = 0, strength = 1, t = 0, seed = 1, sparks = 6, levels = 6 } = {}) {
  const L = Math.hypot(x1 - x0, y1 - y0);
  if (L < 1 || strength <= 0.01 || head <= tail) return;
  const ux = (x1 - x0) / L, uy = (y1 - y0) / L;
  const hx = x0 + ux * L * head, hy = y0 + uy * L * head;
  const pad = width * 3;
  const bx0 = max(0, floor(min(x0, hx) - pad)), bx1 = min(fb.w - 1, floor(max(x0, hx) + pad));
  const by0 = max(0, floor(min(y0, hy) - pad)), by1 = min(fb.h - 1, floor(max(y0, hy) + pad));
  const Lh = L * head;
  for (let Y = by0; Y <= by1; Y++) for (let X = bx0; X <= bx1; X++) {
    const px = X + 0.5 - x0, py = Y + 0.5 - y0;
    const s = px * ux + py * uy;                       // along the streak from the tail
    if (s < 0 || s > Lh + width * 2) continue;
    const dperp = abs(-px * uy + py * ux);
    const a = clamp01(s / max(1, Lh));                // 0 at the tail, 1 at the head
    const fadeTail = smoothstep(tail, tail + 0.25, s / L);
    const wv = width * (0.25 + 0.75 * a);
    const beyond = s > Lh ? exp(-(((s - Lh) / (width * 0.7)) ** 2)) : 1;
    let k = exp(-((dperp / wv) ** 2)) * (0.25 + 0.75 * a * a) * fadeTail * beyond * strength;
    const kc = exp(-((dperp / max(0.6, wv * 0.22)) ** 2)) * (0.4 + 0.6 * a) * fadeTail * beyond * strength;
    if (k < 0.02 && kc < 0.05) continue;
    const dth = B4[(Y & 3) * 4 + (X & 3)] / 16;
    const q = floor(k * levels + dth) / levels, qc = floor(kc * levels + dth) / levels;
    if (qc > 0.3) add(fb, X, Y, core, qc);
    else add(fb, X, Y, color, q);
  }
  glowDot(fb, hx, hy, { r: width * 1.3, color: core, strength: 0.9 * strength, levels });
  // sparks: bits breaking off behind the head, drifting back and fading
  for (let k = 0; k < sparks; k++) {
    const ph = (t * (2.2 + hash3(k, 1, 2, seed)) + hash3(k, 2, 2, seed)) % 1;
    const back = (0.04 + 0.22 * ph) * Lh;
    const off = (hash3(k, 3, 2, seed) - 0.5) * width * 1.6 * (0.4 + ph);
    const X = floor(hx - ux * back - uy * off), Y = floor(hy - uy * back + ux * off);
    add(fb, X, Y, core, (1 - ph) * strength);
  }
}

export const meta = [
  { id: "sdf-meteor.meteorGrain", tags: ["space", "meteor", "rock", "face", "heat", "sdf"], params: { r: "units", dir: "[x,y,z] travel", heat: "0-1", boil: "0-1", face: "{ dir, up, mood, blink, look, mouth }", t: "s" }, note: "a sand-grain meteoroid with a face; heat ramps the side facing the air from dull red to white-hot, boil bubbles its hot skin" },
  { id: "sdf-meteor.gasPlume", tags: ["space", "meteor", "gas", "glow", "sdf"], params: { amount: "0-1", length: "r units", t: "s" }, note: "glowing gas puffs streaming off a grain's back, cooling along the trail" },
  { id: "sdf-meteor.airMolecules", tags: ["air", "molecule", "particles", "sdf"], params: { speed: "units/s", box: "[along, across]", hit: "{ id: 0-1 }", t: "s" }, note: "two-atom air molecules streaming at a grain, wrapping round a box; lightable" },
  { id: "sdf-meteor.meteorStreak", tags: ["sky", "meteor", "streak", "2d", "glow"], params: { head: "0-1", tail: "0-1", width: "px", strength: "0-1" }, note: "a screen-space meteor streak with a white-hot core, widening glow and sparks" },
  { id: "sdf-meteor.glowDot", tags: ["glow", "2d"], params: { r: "px", strength: "0-1+" }, note: "a banded, dithered additive glow" },
];
void sdSphere;
