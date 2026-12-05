// Seeded randomness. The only randomness a film may use: same seed, same
// pixels, on every machine and in every worker.

/** Deterministic generator (mulberry32), returns () => [0, 1). */
export function rng(seed) {
  let s = seed >>> 0;
  return function () {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Stateless hash of integers to [0, 1): hash(seed, x, y, frame...). */
export function hash(...ints) {
  let h = 0x9e3779b9;
  for (const v of ints) {
    h = Math.imul(h ^ (v | 0), 0x85ebca6b);
    h ^= h >>> 13;
    h = Math.imul(h, 0xc2b2ae35);
    h ^= h >>> 16;
  }
  return (h >>> 0) / 4294967296;
}

/** Smooth 1-D value noise in [-1, 1] (cosine-interpolated lattice). */
export function noise1(seed, x) {
  const i = Math.floor(x);
  const f = x - i;
  const a = hash(seed, i) * 2 - 1;
  const b = hash(seed, i + 1) * 2 - 1;
  const u = (1 - Math.cos(f * Math.PI)) / 2;
  return a + (b - a) * u;
}
