// A rigged bony fish (teleost) for the SDF renderer (kit/sdf.js), 2026-11-16 (Why Arcade "gills"). One parametric body covers
// the common shapes: a torpedo bass, a deep oval disc (opah, garibaldi), a slim reef fish. Built from how real teleosts are put
// together: a laterally compressed body whose depth peaks about a third of the way back, a tapering caudal peduncle and a forked
// or rounded tail; a dorsal fin (an optional spiny front part), an anal fin opposite the rear dorsal, pectoral fins just behind
// the gill cover, pelvic fins below them; a gill cover (operculum) whose rear edge is a curved line behind the eye; the eye high
// on the side of the head, the mouth at the snout tip. Swimming is a sideways travelling wave that grows toward the tail (fish
// beat the tail side to side, never up and down); `flap` instead rows the pectoral fins up and down like wings (the opah).
// Faces: a real-placed round eye with a pupil and an iris ring, and a mouth line; `look` and `mood` are kept subtle so a fish
// still reads as the species.
// Pure function of its pose: no clocks, no randomness (integer hashes only).
//
// Fish space: +x forward (the snout tip at x = 0.5), +y up, +z the fish's left; the body is 1 unit long without the tail fin
// (the tail adds about 0.18). World size: `scale` = body length in world units (metres for real sizes).
//
// pose = {
//   pos [x,y,z], yaw (rad about y; 0 = facing +x), pitch (+ nose up), roll, scale,
//   skin: key of FISH_SKINS or an object like them,
//   t (s, drives the swim wave and fin ripple), swim 0-1 (tail beat amplitude), beat (Hz, default 1.6),
//   flap 0-1 (pectoral rowing, the opah), gill 0-1 (gill covers flared open), mouth 0-1 (open), glow 0-1 (a warm glow round the
//   gills: a diagram cue for "heat kept here", never gore), look [x,y] (pupil offset, -1..1)
// }
// Exports fish(pose) -> sdfObject, fishPoint(pose, [x,y,z]) -> world point of a fish-space point, FISH_SKINS, meta.

import { sdfObject, sdEllipsoid, smin, setPart, clamp01, mixCol, smoothstep, noise3, hash3 } from "./sdf.js";
import { rotX, rotY, rotZ, mul3 } from "./sdf-assets.js";

const { abs, min, max, sin, cos, sqrt, PI, exp } = Math;

// shape: depth (half-height at the deepest point, in body lengths), width (half-width), peak (x of the deepest point), snout
// (how blunt: 0 pointed - 1 round), dorsal fins, tail kind; colours 0-1
export const FISH_SKINS = {
  // kelp bass (calico bass, Paralabrax clathratus): olive-brown back, a pale checker of blotches on the flanks, pale belly, a
  // spiny first dorsal, a squared tail; adults olive green, pale yellow spots on the upper head
  kelpBass: { depth: 0.15, width: 0.075, peak: 0.08, snout: 0.35, spiny: true, dorsalH: 0.13, analH: 0.08, tail: "square",
    back: [0.33, 0.36, 0.2], flank: [0.55, 0.55, 0.36], belly: [0.88, 0.86, 0.74], fin: [0.4, 0.4, 0.26], blotch: [0.86, 0.84, 0.66],
    pattern: "checker", iris: [0.7, 0.55, 0.2], mouthCol: [0.3, 0.25, 0.18] },
  // opah (Lampris guttatus): a deep oval disc, silver-blue grey above shading to rose below, covered in white spots; every fin
  // and the jaws crimson; a tall sickle-shaped front dorsal lobe, long horizontal sickle pectorals, a forked crimson tail; a big
  // eye with a gold ring
  opah: { depth: 0.36, width: 0.08, peak: 0.02, snout: 0.75, spiny: false, dorsalH: 0.34, analH: 0.12, tail: "fork", sickle: true,
    back: [0.42, 0.5, 0.62], flank: [0.72, 0.62, 0.66], belly: [0.93, 0.62, 0.6], fin: [0.86, 0.12, 0.1], blotch: [0.96, 0.96, 0.94],
    pattern: "spots", iris: [0.95, 0.75, 0.25], mouthCol: [0.8, 0.12, 0.1], pecLong: true },
  // garibaldi (Hypsypops rubicundus): a deep, bright orange damselfish of kelp forests, rounded fins
  garibaldi: { depth: 0.27, width: 0.08, peak: 0.04, snout: 0.6, spiny: false, dorsalH: 0.12, analH: 0.1, tail: "round",
    back: [1.0, 0.45, 0.06], flank: [1.0, 0.5, 0.08], belly: [1.0, 0.58, 0.16], fin: [1.0, 0.44, 0.06], blotch: [1.0, 0.6, 0.2],
    pattern: "none", iris: [0.3, 0.2, 0.1], mouthCol: [0.6, 0.25, 0.05] },
};

const BODY = 1, FIN = 2, EYE = 3, TAILF = 4, PEC = 5;

/** Half-height and half-width of the body at x (fish space), before the tail fin. */
function profile(x, S) {
  // u: 0 at the tail end (x = -0.5) to 1 at the snout (x = 0.5)
  const u = clamp01((x + 0.5) / 1.0);
  const p = clamp01((S.peak + 0.5));
  // rise from the peduncle to the peak, then round off to the snout
  let k;
  if (u < p) { const a = u / p; k = 0.16 + 0.84 * sin(a * PI / 2) ** (1.6 - S.snout * 0.4); }
  else { const a = (u - p) / (1 - p); k = sqrt(max(0, 1 - a ** (2 + S.snout * 2.5))) * (0.75 + 0.25 * (1 - a)); }
  const hh = S.depth * k + 0.012;
  const ww = S.width * min(1, k * 1.15) + 0.006;
  return [hh, ww];
}

/** The side-to-side swim offset (z) at fish x, time t. */
function wave(x, P) {
  const tailW = clamp01((0.35 - x) / 0.95) ** 2;      // grows toward the tail
  return P.swim * 0.11 * tailW * sin(2 * PI * (P.beat * P.t) - (0.5 - x) * 4.2);
}

function fishMap(P, S) {
  const flapA = P.flap * 0.75 * sin(2 * PI * 0.9 * P.t);
  return (x, y, z) => {
    const zw = z - wave(x, P);
    // ---- body: a scaled ellipse cross-section along x (Lipschitz-safe by the smaller radius)
    const xc = max(-0.5, min(0.5, x));
    const [hh, ww] = profile(xc, S);
    const yc = (xc - 0.1) * 0.0;
    const q = sqrt(((y - yc) / hh) ** 2 + (zw / ww) ** 2);
    let d = (q - 1) * min(hh, ww);
    d = max(d, abs(x) - 0.5);
    if (abs(x) > 0.5) d = sqrt(max(0, (q - 1) * min(hh, ww)) ** 2 + (abs(x) - 0.5) ** 2);
    let part = BODY;
    // ---- tail fin: a thin plate behind the peduncle
    {
      const tx = -0.5 - x;                         // 0 at the peduncle, + backward
      const span = S.tail === "fork" ? 0.22 : S.tail === "round" ? 0.12 : 0.15;
      const len = S.tail === "round" ? 0.14 : 0.19;
      const yy = abs(y);
      let reach = 0.03 + (span) * clamp01(tx / len) ** 0.8;
      let dt = max(-tx, tx - len, yy - reach);
      if (S.tail === "fork") dt = max(dt, -(tx - len * 0.55 - 0.6 * (span - yy) * 0.35) * 0.7 + (yy < span * 0.55 ? 0 : -1));
      if (S.tail === "fork") { const notch = len * 0.5 + 0.02 - tx + yy * 0.9; dt = max(dt, min(notch, yy - 0.06)); }
      if (S.tail === "round") dt = max(dt, sqrt(tx * tx * 0.6 + yy * yy) - len);
      dt = max(dt, abs(zw) - 0.006);
      if (dt < d) { d = dt; part = TAILF; }
    }
    // ---- dorsal fin(s): from x0 to x1 above the body
    {
      const x0 = S.sickle ? -0.3 : -0.32, x1 = S.sickle ? 0.2 : 0.18;
      if (x > x0 - 0.05 && x < x1 + 0.05) {
        const [hb] = profile(max(-0.5, min(0.5, x)), S);
        const a = clamp01((x - x0) / (x1 - x0));     // 0 rear, 1 front
        let top;
        if (S.sickle) top = S.dorsalH * (a > 0.75 ? (1 - (a - 0.75) / 0.25) ** 0.5 : 0.18 + 0.82 * smoothstep(0.55, 0.75, a));
        else if (S.spiny) top = S.dorsalH * (a > 0.45 ? 0.55 + 0.45 * sin((a - 0.45) / 0.55 * PI) ** 0.6 : 0.65 * sin(a / 0.45 * PI) ** 0.5 + 0.15);
        else top = S.dorsalH * sin(a * PI) ** 0.6;
        // spines: a ripple on the spiny part's edge
        if (S.spiny && a > 0.45) top *= 0.88 + 0.12 * abs(sin(a * 60));
        const df = max(x0 - x, x - x1, (hb * 0.8) - y, y - (hb + top), abs(zw) - 0.007);
        if (df < d) { d = df; part = FIN; }
      }
    }
    // ---- anal fin: below the rear body
    {
      const x0 = -0.36, x1 = -0.08;
      if (x > x0 - 0.05 && x < x1 + 0.05) {
        const [hb] = profile(max(-0.5, min(0.5, x)), S);
        const a = clamp01((x - x0) / (x1 - x0));
        const bot = S.analH * sin(a * PI) ** 0.6;
        const df = max(x0 - x, x - x1, -y - (hb + bot), y + hb * 0.8, abs(zw) - 0.007);
        if (df < d) { d = df; part = FIN; }
      }
    }
    // ---- pectoral fins: plates just behind the gill cover, angled back; the opah's are long and held out flat, rowing
    for (const side of [1, -1]) {
      const px = 0.22, py = S.pecLong ? -0.02 : -0.03, pz = side * (S.width * 0.9);
      const lx = x - px, ly = y - py, lz = (z - pz) * side;
      // fin plane: sweeps back (-x) and out (+z side), tipped by the flap
      const ang = (S.pecLong ? 0.15 : 0.55) + flapA * side * 0;
      const c = cos(ang), s = sin(ang);
      // rotate (lx, lz) so the fin's long axis points back-out
      const fx = -(lx * c - lz * s * 0), fo = lz;
      const tilt = (S.pecLong ? 0.0 : 0.35) + flapA;
      const ly2 = ly - fo * sin(tilt), fo2 = fo * cos(tilt) + ly * sin(tilt);
      const L = S.pecLong ? 0.32 : 0.14, Wf = S.pecLong ? 0.045 : 0.05;
      const along = fx;                               // 0 at the root, + backward
      const half = Wf * sin(clamp01(along / L) * PI) ** 0.5 + 0.005;
      const dp = max(-along, along - L, abs(ly2 - along * (S.pecLong ? 0.05 : -0.25)) - half, abs(fo2 - along * (S.pecLong ? 0.55 : 0.2)) - 0.006);
      if (dp < d) { d = dp; part = PEC; }
    }
    // ---- the eye: a slight bulge so it catches a rim of light
    {
      const ex = 0.36 - S.snout * 0.04, ey = profile(0.36, S)[0] * 0.35;
      const de = sdEllipsoid(x - ex, y - ey, abs(zw) - profile(ex, S)[1] * 0.78, 0.034 + S.depth * 0.06, 0.034 + S.depth * 0.06, 0.022);
      if (de < d) { d = smin(d, de, 0.01); part = EYE; }
    }
    setPart(part);
    return d;
  };
}

function rotOf(P) { return mul3(rotY(P.yaw || 0), mul3(rotZ(P.pitch || 0), rotX(P.roll || 0))); }
const app = (m, v) => [m[0] * v[0] + m[1] * v[1] + m[2] * v[2], m[3] * v[0] + m[4] * v[1] + m[5] * v[2], m[6] * v[0] + m[7] * v[1] + m[8] * v[2]];
const tr = (m) => [m[0], m[3], m[6], m[1], m[4], m[7], m[2], m[5], m[8]];

/** World point of a fish-space point. */
export function fishPoint(pose = {}, p = [0, 0, 0]) {
  const R = rotOf(pose), s = pose.scale ?? 1, o = pose.pos || [0, 0, 0];
  const w = app(R, p);
  return [o[0] + w[0] * s, o[1] + w[1] * s, o[2] + w[2] * s];
}

export function fish(pose = {}) {
  const P = { t: 0, swim: 0.5, beat: 1.6, flap: 0, gill: 0, mouth: 0, glow: 0, look: [0, 0], ...pose };
  const S = typeof P.skin === "object" ? P.skin : FISH_SKINS[P.skin || "kelpBass"];
  const R = rotOf(P), RT = tr(R), s = P.scale ?? 1, o = P.pos || [0, 0, 0];
  const m0 = fishMap(P, S);
  // world-aligned local frame for the renderer: rotate inside the map
  const map = (x, y, z) => m0(RT[0] * x + RT[1] * y + RT[2] * z, RT[3] * x + RT[4] * y + RT[5] * z, RT[6] * x + RT[7] * y + RT[8] * z);
  const ex = 0.36 - S.snout * 0.04;
  const material = (h) => {
    const x = RT[0] * h.lx + RT[1] * h.ly + RT[2] * h.lz, y = RT[3] * h.lx + RT[4] * h.ly + RT[5] * h.lz, z0 = RT[6] * h.lx + RT[7] * h.ly + RT[8] * h.lz;
    const z = z0 - wave(x, P);
    const [hh] = profile(max(-0.5, min(0.5, x)), S);
    const v = clamp01((y / hh + 1) / 2);              // 0 belly, 1 back
    let c = v > 0.55 ? mixCol(S.flank, S.back, smoothstep(0.55, 0.9, v)) : mixCol(S.belly, S.flank, smoothstep(0.15, 0.55, v));
    h.spec = 0.35; h.shin = 30; h.wrap = 0.15;
    // pattern
    if (S.pattern === "spots") {
      const sx = x * 26, sy = y * 26;
      const ix = Math.floor(sx), iy = Math.floor(sy);
      const jx = hash3(ix, iy, z > 0 ? 1 : 2, 5) * 0.6 + 0.2, jy = hash3(ix, iy, 3, 5) * 0.6 + 0.2;
      const dd = (sx - ix - jx) ** 2 + (sy - iy - jy) ** 2;
      if (dd < 0.06 && hash3(ix, iy, 9, 5) > 0.25 && v > 0.12) c = mixCol(c, S.blotch, 0.85);
      h.spec = 0.6; h.shin = 40;                      // silvery
    } else if (S.pattern === "checker") {
      const n = noise3(x * 14, y * 14, 0.5, 11);
      const chk = (Math.floor(x * 11 + noise3(x * 5, y * 5, 2, 3) * 1.4) + Math.floor(y * 9)) & 1;
      if (chk && v > 0.25 && v < 0.85 && n > 0.35) c = mixCol(c, S.blotch, 0.55);
      // pale yellow spots on the upper head
      if (x > 0.25 && v > 0.55 && noise3(x * 40, y * 40, 1, 7) > 0.68) c = mixCol(c, [0.92, 0.86, 0.45], 0.7);
    }
    // gill cover: the curved rear edge behind the eye (a dark line), flared open shows red gill filaments
    const gx = ex - 0.13 - 0.05 * (y / (hh + 1e-6)) ** 2;
    const nearCover = abs(x - gx);
    if (nearCover < 0.012 && abs(y) < hh * 0.85) {
      if (P.gill > 0.05 && x < gx) c = mixCol([0.72, 0.08, 0.1], [0.95, 0.3, 0.3], noise3(y * 90, x * 90, 0, 3));
      else c = mixCol(c, [c[0] * 0.45, c[1] * 0.42, c[2] * 0.4], 0.8);
    }
    // the gill glow (diagram cue)
    if (P.glow > 0) {
      const gk = P.glow * exp(-((x - gx) ** 2) / 0.004 - (y * y) / (hh * hh * 0.5));
      h.er += 0.9 * gk; h.eg += 0.45 * gk; h.eb += 0.12 * gk;
    }
    // mouth: a line from the snout tip back and down
    const mx = 0.5 - x, my = y - (-hh * 0.15);
    if (mx < 0.07 && abs(my + mx * 0.15) < 0.006 + P.mouth * 0.02 && abs(y) < hh) c = S.mouthCol;
    if (mx < 0.02) c = mixCol(c, S.mouthCol, 0.5);
    // fins
    if (h.part === FIN || h.part === TAILF || h.part === PEC) {
      c = S.fin; h.spec = 0.2; h.wrap = 0.4;
      // rays
      const ray = abs(sin((h.part === TAILF ? y : x) * 120));
      c = mixCol(c, [c[0] * 0.7, c[1] * 0.7, c[2] * 0.7], ray > 0.85 ? 0.6 : 0);
    }
    // eye: iris ring, pupil
    if (h.part === EYE) {
      const ey = profile(0.36, S)[0] * 0.35, er = 0.034 + S.depth * 0.06;
      const ux = (x - ex) / er - P.look[0] * 0.25, uy = (y - ey) / er - P.look[1] * 0.25;
      const rr = sqrt(ux * ux + uy * uy);
      c = rr < 0.55 ? [0.04, 0.03, 0.03] : rr < 0.95 ? S.iris : mixCol(S.flank, [0.95, 0.95, 0.9], 0.3);
      if (ux > -0.45 && ux < -0.15 && uy > 0.15 && uy < 0.45) c = [1, 1, 1];
      h.spec = 1.2; h.shin = 60;
    }
    h.r = c[0]; h.g = c[1]; h.b = c[2];
  };
  // bound: a sphere round the whole fish (tail and fins included)
  return sdfObject({ map, bound: [0, 0, 0, 0.78 + S.depth], origin: o, scale: s, material, id: P.id || "fish", minPx: 0.4 });
}

export const meta = [
  { name: "fish", kind: "sdf", params: "pos, yaw, pitch, roll, scale (body length), skin (kelpBass | opah | garibaldi | {...}), t, swim, beat, flap, gill, mouth, glow, look",
    desc: "A rigged bony fish: parametric laterally compressed body (torpedo bass to deep opah disc), dorsal (spiny or sickle), anal, pectoral (short or long rowing) and pelvic-free plate fins, square / forked / round tail, gill cover line that flares red, real-placed eye with iris ring, mouth line; sideways swim wave." },
];
