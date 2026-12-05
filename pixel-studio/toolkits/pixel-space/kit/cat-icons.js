// Small sitting-cat icons for crowds and counts (2026-11-12, Why Arcade "cat-feet"): a pixel cat seen from the front, drawn
// straight into a framebuffer at any size from about 7 px up: round head, two ears, a pear body, a curled tail, eyes that
// can be open, happy arcs or closed, an optional plaster (a small white cross) and a ghost mode (a dotted outline only).
// Lit from the top left with a one-step shade and a warm ink outline. Coats are seeded so a crowd of 132 is varied:
// orange tabby, black, white, grey, tuxedo, calico, cream, brown tabby.
// Pure function of its arguments: no clocks, no randomness (integer hashes only).

const COATS = [
  { base: [246, 148, 56], dark: [204, 82, 26], belly: [255, 234, 204], name: "orange" },
  { base: [46, 40, 44], dark: [22, 18, 22], belly: [70, 62, 66], name: "black" },
  { base: [244, 240, 232], dark: [206, 198, 190], belly: [255, 255, 250], name: "white" },
  { base: [150, 156, 168], dark: [104, 110, 124], belly: [206, 210, 218], name: "grey" },
  { base: [40, 36, 40], dark: [20, 18, 20], belly: [246, 244, 238], name: "tuxedo" },
  { base: [244, 236, 224], dark: [222, 120, 50], belly: [255, 252, 244], spots: [40, 34, 34], name: "calico" },
  { base: [244, 210, 160], dark: [214, 168, 110], belly: [255, 242, 220], name: "cream" },
  { base: [150, 108, 70], dark: [96, 64, 40], belly: [226, 200, 170], name: "brown" },
];
export const CAT_COATS = COATS;

const ih = (a, b, c) => { let h = (a * 374761393 + b * 668265263 + c * 2147483647) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const pack = (r, g, b) => (0xff000000 | (Math.max(0, Math.min(255, b | 0)) << 16) | (Math.max(0, Math.min(255, g | 0)) << 8) | Math.max(0, Math.min(255, r | 0))) >>> 0;

/** The coat for crowd member i (seeded): the hero coat (orange) shows up about one in six. */
export function coatOf(i, seed = 1) { return COATS[Math.floor(ih(i, seed, 7) * COATS.length)]; }

/**
 * Draw one sitting cat with its feet at (cx, by), `s` px tall. o = { coat, eyes: "open"|"happy"|"closed"|"wide", look: -1..1,
 * plaster: bool, ghost: 0-1 (1 = only a dotted outline), alpha 0-1 (fade toward the background), tilt -1..1 (head tilt),
 * ink [r,g,b], seed }.
 */
export function catIcon(fb, cx, by, s, o = {}) {
  const coat = o.coat || COATS[0];
  const ink = o.ink || [40, 22, 18];
  const ghost = o.ghost || 0, alpha = o.alpha ?? 1;
  const W = fb.w, H = fb.h, d = fb.data;
  const hr = s * 0.24;                 // head radius
  const hx = cx + (o.tilt || 0) * s * 0.04, hy = by - s + hr + s * 0.08;
  const bw = s * 0.3, bh = s * 0.46;   // body half width, height
  const bcy = by - bh;
  const tailDir = ih(o.seed || 0, 3, 3) > 0.5 ? 1 : -1;
  const x0 = Math.floor(cx - s * 0.62), x1 = Math.ceil(cx + s * 0.62), y0 = Math.floor(by - s - 2), y1 = Math.ceil(by + 1);
  const inside = (x, y) => {
    // head
    const dx = (x - hx) / hr, dy = (y - hy) / (hr * 0.92);
    if (dx * dx + dy * dy < 1) return 1;
    // ears: triangles on top of the head
    for (const sd of [-1, 1]) {
      const ex = hx + sd * hr * 0.58, eyb = hy - hr * 0.55, eyt = hy - hr * 1.45;
      if (y < eyb && y > eyt) { const k = (y - eyt) / (eyb - eyt); if (Math.abs(x - (ex + sd * hr * 0.12 * (1 - k))) < hr * 0.42 * k) return 2; }
    }
    // body: a pear from the neck to the feet
    const v = (y - (by - bh * 2)) / (bh * 2);
    if (v > 0 && v <= 1) { const half = bw * (0.55 + 0.45 * Math.sin(Math.min(1, v * 1.1) * Math.PI * 0.62)); if (Math.abs(x - cx) < half) return 3; }
    // tail: a curl from the hip round the front feet
    const tx = cx + tailDir * bw * 0.95, ty = by - bh * 0.35;
    const tr = Math.hypot(x - tx, y - ty);
    if (Math.abs(tr - bw * 0.55) < s * 0.055 && (y - ty) < bw * 0.3 && (x - tx) * tailDir > -bw * 0.4) return 4;
    return 0;
  };
  const bgMix = (i, c, a) => { if (a >= 0.999) { d[i] = pack(c[0], c[1], c[2]); return; } const p = d[i]; d[i] = pack((p & 255) + (c[0] - (p & 255)) * a, ((p >>> 8) & 255) + (c[1] - ((p >>> 8) & 255)) * a, ((p >>> 16) & 255) + (c[2] - ((p >>> 16) & 255)) * a); };
  for (let y = Math.max(0, y0); y < Math.min(H, y1); y++) {
    for (let x = Math.max(0, x0); x < Math.min(W, x1); x++) {
      const px = x + 0.5, py = y + 0.5;
      const p = inside(px, py);
      const i = y * W + x;
      const edge = p ? (!inside(px - 1, py) || !inside(px + 1, py) || !inside(px, py - 1) || !inside(px, py + 1)) : false;
      if (!p) continue;
      if (ghost >= 1) { if (edge && ((x + y) & 1) === 0) bgMix(i, o.ghostInk || [250, 250, 255], 0.8 * alpha); continue; }
      let c;
      if (edge) c = ink;
      else {
        // lit from the top left: the right and lower part one step darker
        const lit = (px - cx) / s * 1.4 + (py - (by - s * 0.5)) / s * 0.9 < 0.18;
        c = lit ? coat.base : coat.dark;
        if (p === 3 && Math.abs(px - cx) < bw * 0.4 && py > by - bh * 1.5) c = coat.belly;
        if (p === 2 && Math.abs(px - (hx + Math.sign(px - hx) * hr * 0.6)) < hr * 0.15 && py > hy - hr * 1.2) c = [255, 160, 170];
        if (coat.spots && p !== 2 && ih(Math.floor(px / (s * 0.18)), Math.floor(py / (s * 0.18)), 9) > 0.62) c = ih(Math.floor(px / (s * 0.18)), Math.floor(py / (s * 0.18)), 4) > 0.5 ? coat.spots : coat.dark;
        if (coat.name === "orange" || coat.name === "brown") { if (p === 3 && Math.sin((py - by) / s * 22) > 0.6 && Math.abs(px - cx) > bw * 0.4) c = coat.dark; }
        // face
        if (p === 1) {
          const fx = (px - hx) / hr, fy = (py - hy) / hr;
          const eyes = o.eyes || "open";
          for (const sd of [-1, 1]) {
            const ex = sd * 0.42 + (o.look || 0) * 0.1, ey = -0.05;
            if (eyes === "happy") { if (Math.abs(fy - (ey + 0.12 - 1.2 * (fx - ex) ** 2)) < 0.11 && Math.abs(fx - ex) < 0.26) c = ink; }
            else if (eyes === "closed") { if (Math.abs(fy - ey) < 0.08 && Math.abs(fx - ex) < 0.24) c = ink; }
            else {
              const er = eyes === "wide" ? 0.22 : 0.17;
              if ((fx - ex) ** 2 + ((fy - ey) / 1.2) ** 2 < er * er) c = s > 18 ? [120, 200, 80] : [30, 22, 20];
              if (s > 18 && Math.abs(fx - ex) < er * 0.35 && Math.abs(fy - ey) < er * 1.1) c = [20, 14, 16];
            }
          }
          if (Math.abs(fx) < 0.12 && fy > 0.18 && fy < 0.3) c = [240, 120, 140];
        }
      }
      bgMix(i, c, alpha * (1 - ghost));
    }
  }
  // a plaster: a small white cross on the body
  if (o.plaster && s >= 10 && ghost < 1) {
    const px = Math.round(cx + bw * 0.3), py = Math.round(by - bh * 0.9), r = Math.max(1, Math.round(s * 0.08));
    for (let yy = -r; yy <= r; yy++) for (let xx = -r * 2; xx <= r * 2; xx++) {
      const X = px + xx, Y = py + yy;
      if (X < 0 || Y < 0 || X >= W || Y >= H) continue;
      bgMix(Y * W + X, Math.abs(xx) === r * 2 || Math.abs(yy) === r ? [200, 190, 180] : [255, 252, 244], alpha);
    }
  }
}

export const meta = [
  { name: "catIcons.catIcon", tags: ["2d", "sprite", "animal", "crowd", "count"], params: { s: "px tall", coat: "CAT_COATS[i]", eyes: "open|happy|closed|wide", plaster: "bool", ghost: "0-1", ghostInk: "[r,g,b] dotted outline colour", alpha: "0-1" },
    demo: { w: 120, h: 60, draw: (g) => { g.fb.clear(0xffe0c090); for (let i = 0; i < 8; i++) catIcon(g.fb, 10 + i * 14, 50, 24, { coat: COATS[i], eyes: i % 3 === 0 ? "happy" : "open", plaster: i === 2, seed: i }); } } },
];
