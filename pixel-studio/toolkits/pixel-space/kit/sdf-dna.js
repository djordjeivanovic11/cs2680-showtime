// A DNA double helix for the SDF renderer (kit/sdf.js): two sugar-phosphate backbones twisting round a vertical axis with base
// pair rungs between them (each rung in two coloured halves), about 10 rungs a turn; it can spin, and two stretches can be
// picked out: `mark` (a stretch that glows, e.g. a variant everyone shares) and `gene` (a longer stretch tinted warm whose
// glow can be turned up or down, e.g. a gene's activity).
//
// Helix space: the axis along +y from y = 0 to `length`; radius R (default 1). Rung index k counts from y = 0.
// dnaHelix({ pos, scale, length, R, pitch, r, spin, mark: [k0, k1] | null, markGlow 0-1, markColor, gene: [k0, k1] | null,
//            geneGlow 0-1, geneColor, seed, id }) -> sdfObject
// dnaRungY({ pitch, length }, k) -> y of rung k (helix space); dnaPoint(opts, k, side) -> world point of rung k's end (side +1/-1).
// Pure functions of their arguments: no clocks, no randomness except integer hashes.

import { sdfObject, sdCapsule, clamp01, mix } from "./sdf.js";

const { sqrt, abs, min, max, sin, cos, floor, PI } = Math;
const TAU = PI * 2;
const fract = (v) => v - floor(v);
const hk = (k, s) => fract(sin(k * 91.7 + s * 47.3) * 43758.5453);
const BASES = [[0.96, 0.42, 0.48], [0.98, 0.8, 0.26], [0.42, 0.74, 0.98], [0.56, 0.86, 0.44]];

const rungStep = (pitch) => pitch / 10;
export const dnaRungY = ({ pitch = 3.4 } = {}, k) => (k + 0.5) * rungStep(pitch);

export function dnaHelix({ pos = [0, 0, 0], scale = 1, length = 12, R = 1, pitch = 3.4, r = 0.17, spin = 0, mark = null, markGlow = 1, markColor = [0.55, 0.85, 1.0],
  gene = null, geneGlow = 1, geneTint = 1, geneColor = [1.0, 0.7, 0.25], seed = 3, id = "dna" } = {}) {
  const step = rungStep(pitch);
  const kMax = Math.floor(length / step) - 1;
  const lip = 1 / sqrt(1 + (TAU * R / pitch) ** 2);
  const map = (x, y, z) => {
    const yc = Math.max(0, Math.min(length, y));
    const th = (yc / pitch) * TAU + spin;
    const c = cos(-th), s = sin(-th);
    const u = x * c - z * s, w = x * s + z * c;
    // backbones (twisted space), capped at the ends
    const dy = max(0, abs(y - length / 2) - length / 2);
    const b1 = sqrt((u - R) ** 2 + w * w + dy * dy) - r;
    const b2 = sqrt((u + R) ** 2 + w * w + dy * dy) - r;
    let d = min(b1, b2) * lip;
    // rungs: the nearest one (and its neighbours)
    const k0 = floor(y / step - 0.5);
    for (let k = k0; k <= k0 + 1; k++) {
      if (k < 0 || k > kMax) continue;
      const yk = (k + 0.5) * step;
      const tk = (yk / pitch) * TAU + spin;
      const ck = cos(-tk), sk = sin(-tk);
      const uk = x * ck - z * sk, wk = x * sk + z * ck;
      const rd = sdCapsule(uk, y - yk, wk, -R, 0, 0, R, 0, 0, r * 0.62);
      if (rd < d) d = rd;
    }
    return d;
  };
  const material = (h) => {
    const y = h.ly;
    const k = Math.round(y / step - 0.5);
    const th = (Math.max(0, Math.min(length, y)) / pitch) * TAU + spin;
    const u = h.lx * cos(-th) - h.lz * sin(-th), w = h.lx * sin(-th) + h.lz * cos(-th);
    const onBack = abs(sqrt(u * u + w * w) - R) < r * 1.05 && abs(w) < r * 1.2;
    const inMark = mark && k >= mark[0] && k <= mark[1];
    const inGene = gene && k >= gene[0] && k <= gene[1];
    h.spec = 0.5; h.shin = 30; h.wrap = 0.2;
    if (onBack) { h.r = 0.92; h.g = 0.9; h.b = 0.84; }
    else {
      const pick = floor(hk(k, seed) * 4) % 4;
      const pair = u > 0 ? pick : [1, 0, 3, 2][pick];
      const c = BASES[pair];
      h.r = c[0]; h.g = c[1]; h.b = c[2];
    }
    if (inGene) {
      const g = clamp01(geneGlow), tn = clamp01(geneTint);
      h.r = mix(h.r, geneColor[0], 0.55 * tn); h.g = mix(h.g, geneColor[1], 0.55 * tn); h.b = mix(h.b, geneColor[2], 0.55 * tn);
      h.er = geneColor[0] * 0.55 * g; h.eg = geneColor[1] * 0.55 * g; h.eb = geneColor[2] * 0.55 * g;
      if (g < 0.5 && tn > 0.5) { const k2 = (0.5 - g) * 0.9; h.r *= 1 - k2; h.g *= 1 - k2; h.b *= 1 - k2; }
    }
    if (inMark) {
      const g = clamp01(markGlow);
      h.r = mix(h.r, markColor[0], 0.6 * g); h.g = mix(h.g, markColor[1], 0.6 * g); h.b = mix(h.b, markColor[2], 0.6 * g);
      h.er += markColor[0] * 0.9 * g; h.eg += markColor[1] * 0.9 * g; h.eb += markColor[2] * 0.9 * g;
    }
  };
  return sdfObject({ id, origin: pos, scale, bound: [0, length / 2, 0, sqrt((length / 2) ** 2 + R * R) + r + 0.1], material, map, castShadow: false });
}

/** World point at the end of rung k (side +1 or -1). */
export function dnaPoint({ pos = [0, 0, 0], scale = 1, R = 1, pitch = 3.4, spin = 0 } = {}, k, side = 1) {
  const yk = (k + 0.5) * rungStep(pitch);
  const th = (yk / pitch) * TAU + spin;
  const u = side * R;
  // twisted (u, 0) back to (x, z): rotate by +th
  const x = u * cos(th), z = u * sin(th);
  return [pos[0] + x * scale, pos[1] + yk * scale, pos[2] + z * scale];
}

export const meta = [
  { name: "dnaHelix", kind: "sdf", file: "sdf-dna.js", params: "pos, scale, length, R, pitch, r, spin, mark [k0,k1], markGlow, markColor, gene [k0,k1], geneGlow, geneTint, geneColor, seed", note: "a DNA double helix with coloured base-pair rungs; a glowing marked stretch and a warm gene stretch whose glow can dim" },
  { name: "dnaPoint", kind: "point", file: "sdf-dna.js", params: "opts, k, side", note: "world point of a rung's end, for labels" },
];
