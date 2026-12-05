// Packed colours: one Uint32 per pixel, RGBA byte order in memory
// (little-endian platforms, i.e. every machine we render on). 0 = transparent.

const LITTLE_ENDIAN = new Uint8Array(new Uint32Array([0x01020304]).buffer)[0] === 0x04;
if (!LITTLE_ENDIAN) throw new Error("pixel-films: big-endian platforms are not supported");

export const TRANSPARENT = 0;

/** Pack r, g, b (0-255) and alpha into a framebuffer colour. */
export function rgba(r, g, b, a = 255) {
  return ((a << 24) | (b << 16) | (g << 8) | r) >>> 0;
}

const cache = new Map();

/** Parse "#rrggbb" or "#rgb" into a packed opaque colour. */
export function hex(css) {
  let c = cache.get(css);
  if (c !== undefined) return c;
  let s = css.slice(1);
  if (s.length === 3) s = s[0] + s[0] + s[1] + s[1] + s[2] + s[2];
  if (!/^[0-9a-fA-F]{6}$/.test(s)) throw new Error(`bad colour "${css}"`);
  c = rgba(parseInt(s.slice(0, 2), 16), parseInt(s.slice(2, 4), 16), parseInt(s.slice(4, 6), 16));
  cache.set(css, c);
  return c;
}

/** [r, g, b, a] of a packed colour. */
export function unpack(c) {
  return [c & 255, (c >>> 8) & 255, (c >>> 16) & 255, c >>> 24];
}

/** "#rrggbb" of a packed colour. */
export function toHex(c) {
  const [r, g, b] = unpack(c);
  return "#" + [r, g, b].map((v) => v.toString(16).padStart(2, "0")).join("");
}

/** Linear mix of two packed colours (integer maths; used to build ramps, never per frame). */
export function mix(a, b, u) {
  const A = unpack(a);
  const B = unpack(b);
  return rgba(...[0, 1, 2].map((i) => Math.round(A[i] + (B[i] - A[i]) * u)));
}
