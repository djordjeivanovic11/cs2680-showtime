// An orb web in the plane z = 0 (units: mm) and the dawn world around it: geometry, crisp 1 px silk drawn over a render3d frame
// (depth-tested against the 3D scene), glue-bead glints, the backlit-silk sparkle, a bokeh dawn forest sky.
// Pure functions; seeded hashes only.
import { hash3, fbm3, noise3, clamp01, mixCol, makeCamera, lastDepth } from "../../../../toolkits/pixel-space/kit/sdf.js";
import { BAYER8 } from "../../../../toolkits/pixel-space/runtime/bayer.js";
const { sin, cos, atan2, sqrt, abs, floor, round, min, max, PI, hypot, pow } = Math;
const TAU = PI * 2;
const bayer = (X, Y) => BAYER8[((Y & 7) << 3) | (X & 7)] / 64;

/**
 * The web: radii (dry spokes), the frame, the hub, and the sticky spiral laid from the outside in. Each spiral point is one
 * attachment to a spoke (one back-leg push in the film). spiral[i] = { x, y, a, r, k (spoke index) }.
 */
export function makeWeb({ R = 300, nRad = 42, hubR = 16, freeR = 34, spacing = 6.6, seed = 3 } = {}) {
  const radii = [];
  for (let k = 0; k < nRad; k++) {
    const a = (k / nRad) * TAU + (hash3(k, seed, 1, 0) - 0.5) * 0.06;
    const r1 = R * (0.9 + 0.16 * hash3(k, seed, 2, 0)) * (1 + 0.12 * sin(a * 2 + seed));
    radii.push({ a, r1 });
  }
  const outer = R * 0.84;
  const spiral = [];
  let r = outer, k = 0, lap = 0;
  const dr = spacing / nRad;
  while (r > freeR) {
    const rd = radii[k % nRad];
    const rr = min(r * (1 + 0.08 * sin(rd.a * 2 + seed)), rd.r1 - 8);
    spiral.push({ x: cos(rd.a) * rr, y: sin(rd.a) * rr, a: rd.a, r: rr, k: k % nRad, lap });
    k++; r -= dr;
    if (k % nRad === 0) lap++;
  }
  // hub: a tight dry spiral at the centre
  const hub = [];
  for (let i = 0; i <= nRad * 4; i++) {
    const rd = radii[i % nRad];
    const rr = hubR * (1 - i / (nRad * 4.6));
    hub.push({ x: cos(rd.a) * rr, y: sin(rd.a) * rr });
  }
  const frame = radii.map((rd) => ({ x: cos(rd.a) * rd.r1, y: sin(rd.a) * rd.r1 }));
  return { R, nRad, radii, spiral, hub, frame, freeR, outer, spacing };
}

/** Where along the spiral (index, fractional) the builder is at fraction u of the build. */
export const spiralAt = (web, u) => clamp01(u) * (web.spiral.length - 1);

// ---------- drawing silk ----------

function proj(C, W, H, x, y, z) {
  const dx = x - C.px, dy = y - C.py, dz = z - C.pz;
  const zc = dx * C.fx + dy * C.fy + dz * C.fz;
  if (zc <= 1e-3) return null;
  const xc = dx * C.rx + dy * C.ry + dz * C.rz, yc = dx * C.ux + dy * C.uy + dz * C.uz;
  const f = H / 2 / C.tanH;
  return [W / 2 + (xc / zc) * f, H / 2 - (yc / zc) * f, sqrt(dx * dx + dy * dy + dz * dz), f / zc];
}

function addPx(fb, X, Y, c, a) {
  if (X < 0 || Y < 0 || X >= fb.w || Y >= fb.h) return;
  const i = Y * fb.w + X, p = fb.data[i];
  const r = min(255, (p & 255) + c[0] * 255 * a), g = min(255, ((p >>> 8) & 255) + c[1] * 255 * a), b = min(255, ((p >>> 16) & 255) + c[2] * 255 * a);
  fb.data[i] = (0xff000000 | (b << 16) | (g << 8) | r) >>> 0;
}

/**
 * A 3D segment as a crisp line, depth-tested against the last render3d. `beads`: bright glue-bead pixels every n px.
 * Returns nothing; writes fb.
 */
export function line3(fb, C, T, a, b, { color = [1, 0.85, 0.55], alpha = 0.6, width = 1, beads = 0, beadColor = [1, 0.95, 0.75], beadAlpha = 0.9, beadPhase = 0 } = {}) {
  const W = fb.w, H = fb.h;
  const P = proj(C, W, H, a[0], a[1], a[2]), Q = proj(C, W, H, b[0], b[1], b[2]);
  if (!P || !Q) return;
  const dx = Q[0] - P[0], dy = Q[1] - P[1];
  const n = max(1, Math.ceil(max(abs(dx), abs(dy))));
  if (n > 4000) return;
  if ((P[0] < -50 && Q[0] < -50) || (P[0] > W + 50 && Q[0] > W + 50) || (P[1] < -50 && Q[1] < -50) || (P[1] > H + 50 && Q[1] > H + 50)) return;
  let lastX = -9, lastY = -9;
  for (let s = 0; s <= n; s++) {
    const u = s / n;
    const X = floor(P[0] + dx * u), Y = floor(P[1] + dy * u);
    if (X === lastX && Y === lastY) continue;
    lastX = X; lastY = Y;
    if (X < 0 || Y < 0 || X >= W || Y >= H) continue;
    const dist = P[2] + (Q[2] - P[2]) * u;
    if (T && T[Y * W + X] < dist * 0.995) continue;
    const bead = beads > 0 && ((s + beadPhase) % beads) < 1;
    if (bead) addPx(fb, X, Y, beadColor, beadAlpha); else addPx(fb, X, Y, color, alpha);
    if (width > 1) { addPx(fb, X + 1, Y, color, alpha * 0.6); if (width > 2) addPx(fb, X, Y + 1, color, alpha * 0.6); }
  }
}

/**
 * Draw the web over the frame just rendered by render3d with `camera`.
 * opts: built (spiral points laid, may be fractional), sun: [x, y] in the web plane toward the glow (sparkle),
 *   spokeGlow 0-1 (lights the dry spokes), lit: index set of spiral points lit (the number beat) via litUpTo,
 *   z (plane offset), origin [x, y, z], beadsPx (bead pixel spacing on the spiral), extra lines [[a, b, opts]].
 */
export function drawWeb(fb, camera, web, o = {}) {
  const W = fb.w, H = fb.h;
  const C = makeCamera(camera, W, H);
  const T = o.depthTest === false ? null : lastDepth(W, H);
  const org = o.origin || [0, 0, 0];
  const P = (x, y, z = 0) => [org[0] + x, org[1] + y, org[2] + z];
  const sun = o.sun || [60, 240];
  const silk = o.silk || [1.0, 0.82, 0.5];
  const base = o.alpha ?? 0.42;
  const spokeGlow = o.spokeGlow || 0;
  const spark = (x0, y0, x1, y1) => {
    // backlit silk glints where the thread runs across the line to the glow
    const mx = (x0 + x1) / 2 - sun[0], my = (y0 + y1) / 2 - sun[1];
    const tx = x1 - x0, ty = y1 - y0;
    const l1 = hypot(mx, my) || 1, l2 = hypot(tx, ty) || 1;
    const cr = abs((mx * ty - my * tx) / (l1 * l2));
    return 0.35 + 0.95 * pow(cr, 10);
  };
  // frame and anchors
  for (let k = 0; k < web.nRad; k++) {
    const a = web.frame[k], b = web.frame[(k + 1) % web.nRad];
    line3(fb, C, T, P(a.x, a.y), P(b.x, b.y), { color: silk, alpha: base * 0.8 });
  }
  for (const an of o.anchors || []) line3(fb, C, T, P(an[0][0], an[0][1]), P(an[1][0], an[1][1]), { color: silk, alpha: base * 0.7 });
  // spokes (dry)
  const spokeCol = mixCol(silk, [0.85, 0.95, 1.0], spokeGlow);
  for (const rd of web.radii) {
    const x0 = cos(rd.a) * 4, y0 = sin(rd.a) * 4, x1 = cos(rd.a) * rd.r1, y1 = sin(rd.a) * rd.r1;
    const al = base * spark(x0, y0, x1, y1) * 0.8 + spokeGlow * 0.6;
    line3(fb, C, T, P(x0, y0), P(x1, y1), { color: spokeCol, alpha: al, width: spokeGlow > 0.5 ? 2 : 1 });
  }
  // hub
  for (let i = 1; i < web.hub.length; i++) line3(fb, C, T, P(web.hub[i - 1].x, web.hub[i - 1].y), P(web.hub[i].x, web.hub[i].y), { color: silk, alpha: base * 0.7 });
  // sticky spiral, laid up to `built`
  const built = o.built ?? web.spiral.length;
  const nb = min(web.spiral.length - 1, floor(built));
  const lit = o.litUpTo ?? -1;
  const beadsPx = o.beadsPx ?? 3;
  for (let i = 1; i <= nb; i++) {
    const a = web.spiral[i - 1], b = web.spiral[i];
    const sp = spark(a.x, a.y, b.x, b.y);
    const isLit = i <= lit;
    const col = isLit ? [1.0, 0.9, 0.55] : silk;
    line3(fb, C, T, P(a.x, a.y), P(b.x, b.y), { color: col, alpha: base * sp * (isLit ? 1.8 : 1), beads: beadsPx, beadColor: [1, 0.93, 0.7], beadAlpha: min(1, 0.5 * sp + (isLit ? 0.5 : 0.1)), beadPhase: i });
  }
  // the last partial segment while building
  if (built < web.spiral.length - 1 && o.tail) {
    const a = web.spiral[nb], tl = o.tail;
    line3(fb, C, T, P(a.x, a.y), tl, { color: silk, alpha: base * 1.3, beads: beadsPx, beadAlpha: 0.7 });
  }
  for (const [a, b, oo] of o.extra || []) line3(fb, C, T, a, b, { color: silk, alpha: base, ...oo });
  // attachment flashes at lit points (the number beat): a bright pixel cross at each point recently lit
  if (o.flashFrom != null) {
    for (let i = max(0, floor(o.flashFrom)); i <= min(nb, lit); i++) {
      const s = web.spiral[i];
      const q = proj(C, W, H, org[0] + s.x, org[1] + s.y, org[2]);
      if (!q) continue;
      const X = floor(q[0]), Y = floor(q[1]);
      const age = (lit - i) / max(1, lit - o.flashFrom);
      const k = 1 - age;
      addPx(fb, X, Y, [1, 0.95, 0.75], 0.9 * k);
      addPx(fb, X + 1, Y, [1, 0.85, 0.5], 0.4 * k); addPx(fb, X - 1, Y, [1, 0.85, 0.5], 0.4 * k);
      addPx(fb, X, Y + 1, [1, 0.85, 0.5], 0.4 * k); addPx(fb, X, Y - 1, [1, 0.85, 0.5], 0.4 * k);
    }
  }
}

// ---------- the dawn forest behind the web ----------

/** A backlit dawn forest out of focus: amber glow at the sun, soft bokeh discs, dark leaf masses at the edges. */
export function dawnSky(t, { sunAz = 0.18, sunEl = 0.22, seed = 4, warm = 1, drift = 0.004 } = {}) {
  return (dx, dy, dz, X, Y) => {
    const az = atan2(dx, -dz), el = dy;
    const bt = bayer(X, Y);
    const sd = hypot(az - sunAz, (el - sunEl) * 1.1);
    // base: deep olive-brown low, amber high, hot gold at the sun
    let c = mixCol([0.06, 0.04, 0.02], [0.3, 0.16, 0.05], clamp01(0.5 + el * 1.4));
    const glow = clamp01(1 - sd / 0.9);
    c = mixCol(c, [0.9, 0.5, 0.16], glow * glow * 0.85);
    c = mixCol(c, [1.0, 0.86, 0.55], pow(clamp01(1 - sd / 0.22), 2) * 0.9);
    // leaf masses (out of focus): dark green-brown blobs where fbm is high, away from the sun
    const n = fbm3(az * 2.4 + 3, el * 2.6, t * drift, seed, 3);
    const leaf = clamp01((n - 0.52 + glow * 0.25) * 5);
    const lq = floor(leaf * 3 + bt * 0.99) / 3;
    c = mixCol(c, [0.07, 0.07, 0.03], lq * 0.85);
    // bokeh: discs in a jittered grid on the sphere of directions, two layers
    for (let layer = 0; layer < 2; layer++) {
      const cell = layer ? 0.085 : 0.13;
      const gx = (az + t * drift * (layer ? 2 : 1)) / cell, gy = el / cell;
      const ix = floor(gx), iy = floor(gy);
      for (let oy = -1; oy <= 1; oy++) for (let ox = -1; ox <= 1; ox++) {
        const cx = ix + ox, cy = iy + oy;
        const h = hash3(cx, cy, layer, seed);
        if (h < 0.7) continue;
        const px = cx + 0.5 + (hash3(cx, cy, 7, seed) - 0.5) * 0.8, py = cy + 0.5 + (hash3(cx, cy, 8, seed) - 0.5) * 0.8;
        const rr = (0.16 + 0.2 * hash3(cx, cy, 9, seed)) * (layer ? 0.7 : 1);
        const d = hypot(gx - px, gy - py) / rr;
        if (d < 1) {
          const near = clamp01(1 - hypot(px * cell - sunAz, py * cell - sunEl) / 0.8);
          const hot = hash3(cx, cy, 11, seed);
          const bc = hot > 0.7 ? [1.0, 0.82, 0.45] : hot > 0.35 ? [0.85, 0.55, 0.2] : [0.5, 0.55, 0.22];
          const rim = d > 0.82 ? 1.25 : 1;
          const a = (0.07 + 0.22 * near) * rim * (layer ? 0.7 : 1);
          if (a * 2 > bt * 0.4) c = mixCol(c, bc, min(0.8, a));
        }
      }
    }
    // gentle banding with dither (pixel-art steps)
    const q = 1 / 22;
    return [floor(c[0] / q + bt) * q, floor(c[1] / q + bt) * q, floor(c[2] / q + bt) * q].map((v) => v * warm);
  };
}

export const DAWN_LIGHT = { dir: [-0.35, 0.55, 0.75], color: [1.12, 0.95, 0.72], ambSky: [0.42, 0.32, 0.22], ambGround: [0.2, 0.14, 0.08], rimDir: [0.45, 0.45, -0.8], rimColor: [1.35, 0.92, 0.45], bands: 3, shadowK: 6 };
export const OUTLINE = { mul: 0.34, tint: [0.12, 0.06, 0.02] };
