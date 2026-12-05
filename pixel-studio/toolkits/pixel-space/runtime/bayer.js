// 8x8 ordered-dither (Bayer) thresholds, 0-63. Dissolves, fades, crossfades
// and atmosphere all use this one matrix, so dither patterns stay coherent.

function bayer(n) {
  if (n === 1) return [[0]];
  const m = bayer(n / 2);
  const out = [];
  for (let y = 0; y < n; y++) {
    out.push([]);
    for (let x = 0; x < n; x++) {
      const q = [0, 2, 3, 1][((y >= n / 2) << 1) | (x >= n / 2)];
      out[y].push(4 * m[y % (n / 2)][x % (n / 2)] + q);
    }
  }
  return out;
}

/** Flat 64-entry table indexed by ((y & 7) << 3) | (x & 7). */
export const BAYER8 = Uint8Array.from(bayer(8).flat());

/** Threshold level (0-64) for a 0-1 opacity. */
export function level(u) {
  return Math.round(Math.max(0, Math.min(1, u)) * 64);
}
