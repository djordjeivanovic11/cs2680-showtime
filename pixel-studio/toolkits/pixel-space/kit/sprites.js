// Sprite grids: characters and props assembled from parts on a char grid,
// then drawn with g.sprite(rows, x, y). A part painted with outline: true
// first inks its 4-neighbour border, so overlapping parts share one clean
// 1-px ink line. (Ported from Pixel Quest; the techniques that built its
// hero, without the hero.)

/** New w x h grid of "." (transparent). */
export function grid(w, h) {
  return Array.from({ length: h }, () => Array(w).fill("."));
}

/** Paint cells where inside(x, y) with colorAt(x, y); optional ink outline. */
export function paintMask(G, inside, colorAt, { outline = true, ink = "K" } = {}) {
  const h = G.length;
  const w = G[0].length;
  if (outline) {
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        if (inside(x, y)) continue;
        if (inside(x - 1, y) || inside(x + 1, y) || inside(x, y - 1) || inside(x, y + 1)) G[y][x] = ink;
      }
    }
  }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (inside(x, y)) G[y][x] = colorAt(x, y);
}

/** Ellipse part with top-left light and bottom-right shade. tones: { fill, shade, light }. */
export function paintEllipse(G, cx, cy, rx, ry, tones, opts) {
  const inside = (x, y) => ((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2 <= 1;
  paintMask(
    G,
    inside,
    (x, y) => {
      if (tones.shade && (!inside(x + 1, y + 1) || !inside(x, y + 2))) return tones.shade;
      if (tones.light && !inside(x - 1, y - 1)) return tones.light;
      return tones.fill;
    },
    opts,
  );
  return inside;
}

/** Polygon part (pixel centres inside [[x, y], ...]). */
export function paintPoly(G, points, tones, opts) {
  const inside = (x, y) => {
    const px = x + 0.5;
    const py = y + 0.5;
    let hit = false;
    for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
      const [xi, yi] = points[i];
      const [xj, yj] = points[j];
      if (yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) hit = !hit;
    }
    return hit;
  };
  paintMask(
    G,
    inside,
    (x, y) => {
      if (tones.shade && !inside(x, y + 1)) return tones.shade;
      if (tones.light && !inside(x, y - 1)) return tones.light;
      return tones.fill;
    },
    opts,
  );
  return inside;
}

/**
 * Limb or wing: a rotated ellipse from (sx, sy) toward angleDeg (0 = right,
 * -90 = up). `fingers` carves feather notches at the tip (birds); off for arms.
 */
export function paintLimb(G, sx, sy, angleDeg, len, halfW, tones, { fingers = false, ...opts } = {}) {
  const ang = (angleDeg * Math.PI) / 180;
  const dx = Math.cos(ang);
  const dy = Math.sin(ang);
  const a = len / 2;
  const cx = sx + dx * a;
  const cy = sy + dy * a;
  const inside = (x, y) => {
    const px = x + 0.5 - cx;
    const py = y + 0.5 - cy;
    const u = px * dx + py * dy;
    const v = -px * dy + py * dx;
    if ((u / a) ** 2 + (v / halfW) ** 2 > 1) return false;
    return !(fingers && u > a * 0.45 && Math.floor(v + halfW + 0.5) % 3 === 2);
  };
  paintMask(
    G,
    inside,
    (x, y) => {
      if (tones.shade && !inside(x, y + 1)) return tones.shade;
      if (tones.light && !inside(x, y - 1)) return tones.light;
      return tones.fill;
    },
    opts,
  );
  return inside;
}

/** Paint rows of keys at (ox, oy); "." skips. */
export function paintRows(G, rows, ox, oy, { outline = true, ink = "K" } = {}) {
  const inside = (x, y) => {
    const r = rows[y - oy];
    if (!r) return false;
    const ch = r[x - ox];
    return ch !== undefined && ch !== ".";
  };
  paintMask(G, inside, (x, y) => rows[y - oy][x - ox], { outline, ink });
}

/** Grid to row strings for g.sprite(). */
export function rows(G) {
  return G.map((r) => r.join(""));
}

/** Memoize a sprite builder by its argument key (sprites are pure). */
export function memo(build) {
  const cache = new Map();
  return (key, ...args) => {
    let v = cache.get(key);
    if (!v) {
      v = build(...args);
      cache.set(key, v);
    }
    return v;
  };
}

// meta: catalogue for the kit gallery (toolkits/pixel-space/tools/kitsheet.mjs); `demo` is
// one small cell showing the asset with its default params at time t.
export const meta = [
  { name: "sprites.grid / paintMask / paintEllipse / paintPoly / paintLimb / paintRows", tags: ["technique"], params: {},
    // A blob, a wedge and a limb painted on one grid share a single ink outline.
    demo: { w: 40, h: 30, draw: (g) => {
      const G = grid(36, 26);
      paintEllipse(G, 12, 14, 9, 8, { fill: "C", shade: "i", light: "h" });
      paintPoly(G, [[19, 22], [33, 22], [26, 6]], { fill: "O", shade: "o", light: "l" });
      paintLimb(G, 12, 14, -40, 14, 2, { fill: "Y", shade: "y" });
      g.sprite(rows(G), 2, 2);
    } } },
];
