// Orb web geometry in the plane z = 0, hub at origin. Sticky spiral laid from outside in.
import { hash } from './core.js';

export function makeWeb(seed = 7) {
  const N = 30;
  const radials = [];
  for (let k = 0; k < N; k++) {
    const th = (2 * Math.PI * k) / N + (hash(k, seed) - 0.5) * 0.07;
    const R = 22 + hash(k, seed, 3) * 3.5 + (Math.sin(th) > 0 ? 1.5 : -1.5); // hub sits a little high (orbs are top-light)
    radials.push({ th, R });
  }
  const rOut = 21.5, rIn = 4.2, spacing = 0.78;
  const spiral = [];
  for (let n = 0; ; n++) {
    const k = n % N, turn = Math.floor(n / N);
    const phi = radials[k].th + 2 * Math.PI * turn;
    let r = rOut - (spacing * phi) / (2 * Math.PI);
    if (r < rIn) break;
    r = Math.min(r, radials[k].R * 0.93 - 0.3);
    spiral.push({ x: r * Math.cos(radials[k].th), y: r * Math.sin(radials[k].th), r, k });
  }
  return { N, radials, spiral, seed };
}

// opts: { upTo: spiral index (float), disp(x,y)->[dx,dy,dz], tail: [x,y,z] (live line end, e.g. spinnerets), sub: max segment length }
export function webSegments(web, opts = {}) {
  const out = [];
  const disp = opts.disp;
  const maxL = opts.sub || 1.0;
  const P = (x, y, z = 0) => { if (!disp) return [x, y, z]; const d = disp(x, y); return [x + d[0], y + d[1], z + d[2]]; };
  const seg = (a, b, kind, alpha = 1) => {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    const n = disp ? Math.max(1, Math.ceil(L / maxL)) : 1;
    let prev = P(a[0], a[1], a[2]);
    for (let i = 1; i <= n; i++) {
      const u = i / n;
      const q = P(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u);
      out.push(prev[0], prev[1], prev[2], q[0], q[1], q[2], kind, alpha);
      prev = q;
    }
  };
  const { radials, spiral, N } = web;
  // radials
  for (const rd of radials) {
    seg([0.5 * Math.cos(rd.th), 0.5 * Math.sin(rd.th), 0], [rd.R * Math.cos(rd.th), rd.R * Math.sin(rd.th), 0], 0, 0.9);
  }
  // frame polygon + anchors
  for (let k = 0; k < N; k++) {
    const a = radials[k], b = radials[(k + 1) % N];
    seg([a.R * Math.cos(a.th), a.R * Math.sin(a.th), 0], [b.R * Math.cos(b.th), b.R * Math.sin(b.th), 0], 2, 1);
  }
  for (const k of [3, 11, 18, 26]) {
    const a = radials[k];
    seg([a.R * Math.cos(a.th), a.R * Math.sin(a.th), 0], [a.R * 2.4 * Math.cos(a.th + 0.1), a.R * 2.4 * Math.sin(a.th + 0.1), 0], 2, 1);
  }
  // hub: dry irregular rings
  for (let ring = 0; ring < 4; ring++) {
    const r0 = 0.9 + ring * 0.55;
    for (let k = 0; k < N; k++) {
      const a = radials[k], b = radials[(k + 1) % N];
      const ra = r0 + (hash(k, ring, 9) - 0.5) * 0.3, rb = r0 + (hash((k + 1) % N, ring, 9) - 0.5) * 0.3;
      seg([ra * Math.cos(a.th), ra * Math.sin(a.th), 0], [rb * Math.cos(b.th), rb * Math.sin(b.th), 0], 0, 0.8);
    }
  }
  // sticky spiral
  const upTo = opts.upTo ?? spiral.length - 1;
  const last = Math.min(Math.floor(upTo), spiral.length - 1);
  for (let n = 0; n < last; n++) {
    const a = spiral[n], b = spiral[n + 1];
    seg([a.x, a.y, 0], [b.x, b.y, 0], 1, 1);
  }
  if (opts.tail && last >= 0) {
    const a = spiral[last];
    if (opts.tailVia) { seg([a.x, a.y, 0], opts.tailVia, 1, 1); seg(opts.tailVia, opts.tail, 1, 1); }
    else seg([a.x, a.y, 0], opts.tail, 1, 1);
  }
  if (opts.extra) for (const e of opts.extra) seg(e[0], e[1], e[2] ?? 0, e[3] ?? 1);
  return new Float32Array(out);
}

// point on spiral at fractional index
export function spiralPoint(web, f) {
  const sp = web.spiral;
  const i = Math.max(0, Math.min(sp.length - 2, Math.floor(f)));
  const u = Math.max(0, Math.min(1, f - i));
  return [sp[i].x + (sp[i + 1].x - sp[i].x) * u, sp[i].y + (sp[i + 1].y - sp[i].y) * u, 0];
}
