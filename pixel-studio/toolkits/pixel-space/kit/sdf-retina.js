// The inside of an eye for the SDF renderer (kit/sdf.js), 2026-11-13 (Why Arcade "blind-spot"). Local space: the eyeball's centre at the
// origin, radius 1, the pupil toward +z, the retina (the back wall) toward -z. The camera sits inside the hollow and looks at the wall:
//   - the wall is carpeted with a mosaic of light-sensing cells (voronoi cells, each a rounded bump in a soft tint), thickest and
//     smallest at the fovea (a small golden dimple at the back axis);
//   - the optic disc sits `discDeg` of visual angle from the fovea (seen from the nodal point, 0.417 up the axis; 15.5 deg is at a
//     polar angle of 21.8 deg about the eye centre), toward +x: a smooth pale round patch with NO cells, a raised rim and a shallow cup,
//     the retinal vessels spreading from it;
//   - thread-like nerve fibres run across the wall to the disc; `pulse` (0-1) lights travelling pulses on them;
//   - behind the disc a tunnel (the optic nerve) leaves through the wall: a bundle of fibres along its axis with pulses running out.
// opts: { cutY (a number: the half above y = cutY is removed and the wall gets a cream shell, for a top-down section), lens, iris (the front cap with a pupil), t (s, drives the pulses), cells 0-1 (how much of the mosaic shows), pulse 0-1, nerve 0-1 (nerve glow), discGlow 0-1, discDeg }
// Pure function of its options (integer hashes only).
import { sdfObject, setPart, clamp01, mix, smoothstep, noise3, voronoi2, vor, sdEllipsoid } from "./sdf.js";

const { sqrt, abs, sin, cos, atan2, tan, max, min, PI, floor } = Math;
const NODAL = 0.417;
export const DISC_RADIUS = 0.1;   // real: the disc is about 1.8 mm across and 4.6 mm from the fovea (2.5 disc widths)

/** Polar angle (radians, about the eye centre) of a disc `deg` degrees of visual angle from the fovea, seen from the nodal point. */
export function discPolar(deg) {
  const a = deg * PI / 180;
  // sin(th) / (NODAL + cos(th)) = tan(a): solve by a few Newton steps
  let th = 0.38;
  for (let i = 0; i < 12; i++) { const f = sin(th) - tan(a) * (NODAL + cos(th)); const df = cos(th) + tan(a) * sin(th); th -= f / df; }
  return th;
}
/** World points: the fovea, the disc centre, the nodal point (all on the unit wall / axis). */
export function retinaPoints(discDeg = 15.5) {
  const th = discPolar(discDeg);
  return { fovea: [0, 0, -1], disc: [sin(th), 0, -cos(th)], nodal: [0, 0, NODAL], axis: [sin(th), 0, -cos(th)] };
}

const CELL_TINTS = [[1.0, 0.8, 0.66], [1.0, 0.66, 0.66], [1.0, 0.88, 0.58], [1.0, 0.74, 0.62], [0.96, 0.7, 0.74]];

export function retinaBowl({ t = 0, cells = 1, pulse = 0, nerve = 0, discGlow = 0, discDeg = 15.5, cutY = null, lens = false, iris = false, id = "retina" } = {}) {
  const th = discPolar(discDeg), dx = sin(th), dz = -cos(th);       // unit direction to the disc
  const ud = tan(th);                                                // the disc centre in gnomonic coordinates
  const rn = 0.052;                                                  // the nerve tunnel's radius
  const map = (x, y, z) => {
    const rho = sqrt(x * x + y * y + z * z);
    let d = 1 - rho;                                                 // free space inside the wall
    const s = x * dx + z * dz;                                       // distance along the nerve axis
    if (s > 0.55) {
      const e = sqrt(max(0, rho * rho - s * s));                     // distance to the axis
      const tun = min(rn - e, s - 0.9, 3.2 - s);
      // smooth union (a rounded rim where the tunnel opens)
      const k = 0.05, h = max(k - abs(d - tun), 0) / k;
      d = max(d, tun) + h * h * k * 0.25;
    }
    if (iris) { const e2 = sqrt(x * x + y * y); d = max(d, min(0.27 - e2, z - 0.6)); }
    if (lens) d = min(d, sdEllipsoid(x, y, z - 0.38, 0.3, 0.3, 0.15));
    if (cutY != null) { d = max(d, rho - 1.1); d = max(d, y - cutY); }
    setPart(1);
    return d * 0.7;
  };
  const vessels = [
    { a: PI - 0.3, len: 0.72, c: -1.7 }, { a: PI + 0.3, len: 0.72, c: 1.7 },
    { a: PI - 0.85, len: 0.38, c: -1.0 }, { a: PI + 0.85, len: 0.38, c: 1.0 }, { a: PI - 0.1, len: 0.3, c: -0.6 }, { a: PI + 0.1, len: 0.3, c: 0.6 },
  ];
  const VP = vessels.map((v) => { const pts = []; for (let i = 0; i <= 10; i++) { const s = i / 10; const ang = v.a + v.c * s * 0.8; pts.push([ud + Math.cos(ang) * v.len * s, Math.sin(ang) * v.len * s]); } return pts; });
  const segDist = (px, py, pts) => {
    let best = 9;
    for (let i = 0; i < pts.length - 1; i++) {
      const ax = pts[i][0], ay = pts[i][1], bx = pts[i + 1][0], by = pts[i + 1][1];
      const vx = bx - ax, vy = by - ay, wx = px - ax, wy = py - ay;
      const u = clamp01((wx * vx + wy * vy) / (vx * vx + vy * vy));
      const ex = wx - vx * u, ey = wy - vy * u, dd = ex * ex + ey * ey;
      if (dd < best) best = dd;
    }
    return sqrt(best);
  };
  const material = (h) => {
    const x = h.x, y = h.y, z = h.z;
    const rho = sqrt(x * x + y * y + z * z) || 1;
    const nx = x / rho, ny = y / rho, nz = z / rho;
    const s = x * dx + z * dz;
    // inside the optic nerve: a bundle of fibres along the axis with pulses running outward
    const eAx = sqrt(max(0, rho * rho - s * s));
    if (lens && abs(x * x / 0.09 + y * y / 0.09 + (z - 0.38) * (z - 0.38) / 0.0225) < 1.15 && rho < 0.9) { h.r = 0.95; h.g = 0.97; h.b = 1.0; h.spec = 0.8; h.shin = 50; h.er = 0.12; h.eg = 0.15; h.eb = 0.18; h.wrap = 0.5; return; }
    if (cutY != null && rho > 1.012 && !(s > 0.97 && eAx < rn * 1.2)) {
      const n = noise3(x * 25, y * 25, z * 25, 3);
      h.r = 0.97 - 0.05 * n; h.g = 0.93 - 0.05 * n; h.b = 0.84 - 0.05 * n; h.wrap = 0.4; h.rim = 0.4; return;
    }
    if (iris && z > 0.6 && rho > 0.85 && rho < 1.05) {
      const ang = atan2(y, x), e2 = sqrt(x * x + y * y), st = 0.8 + 0.2 * sin(ang * 36 + noise3(ang, e2 * 5, 1, 2) * 4);
      const ring = smoothstep(0.27, 0.3, e2) * (1 - smoothstep(0.34, 0.6, e2));
      h.r = (0.45 + 0.2 * ring) * st; h.g = (0.62 + 0.15 * ring) * st; h.b = (0.3 + 0.05 * ring) * st; h.spec = 0.2; h.shin = 20; h.wrap = 0.4; return;
    }
    if (s > 0.97 && rho > 1.012) {
      const px = x - s * dx, py = y, pz = z - s * dz;
      const ang = atan2(py, px * dz - pz * dx);
      const fib = abs(sin(ang * 22 + noise3(s * 2, ang, 1, 3) * 1.4));
      const f = fib > 0.82 ? 1 : 0;
      const ph = floor(ang * 22 / PI);
      const q = ((s * 2.2 - t * 1.6 - (ph * 0.37 % 1)) % 1 + 1) % 1;
      const pls = pulse > 0 || nerve > 0 ? smoothstep(0.82, 1, q) * max(pulse, nerve) : 0;
      h.r = mix(0.86, 0.96, f); h.g = mix(0.66, 0.84, f); h.b = mix(0.62, 0.74, f);
      h.er = pls * 0.9 * f + 0.08; h.eg = pls * 0.75 * f + 0.05; h.eb = pls * 0.35 * f + 0.03;
      h.spec = 0.35; h.shin = 24; h.wrap = 0.5; h.rim = 0.3;
      return;
    }
    if (nz > -0.05) { h.r = 0.95; h.g = 0.72; h.b = 0.66; h.wrap = 0.5; return; }
    const u = nx / -nz, v = ny / -nz;
    const ddx = u - ud, dd = sqrt(ddx * ddx + v * v);
    const df = sqrt(u * u + v * v);
    // the wall: a warm rose base
    let r = 0.9, g = 0.44, b = 0.4;
    const cellMask = smoothstep(DISC_RADIUS * 1.04, DISC_RADIUS * 1.35, dd) * cells;
    let bump = 0;
    if (cellMask > 0) {
      // cells: smaller and denser near the fovea
      const S = 0.034 - 0.014 * smoothstep(0.5, 0.0, df);
      const f1 = voronoi2(u / S, v / S, 7, 0.85);
      const id = vor.id;
      const tint = CELL_TINTS[floor(id * 5) % 5];
      const rad = 0.5 + 0.1 * id;
      const k = clamp01(1 - (f1 / rad) ** 2);          // 1 at the middle of a cell, 0 at its edge
      bump = k * cellMask;
      const sh = 0.7 + 0.4 * k;
      r = mix(r, tint[0] * sh, cellMask); g = mix(g, tint[1] * sh, cellMask); b = mix(b, tint[2] * sh, cellMask);
      // the grooves between cells read darker
      if (k < 0.06) { r = mix(r, 0.62, 0.45 * cellMask); g = mix(g, 0.26, 0.45 * cellMask); b = mix(b, 0.28, 0.45 * cellMask); }
      h.spec = 0.25 * k; h.shin = 30;
    }
    // the macula and the fovea
    const mac = smoothstep(0.2, 0.06, df);
    r = mix(r, 1.0, mac * 0.14); g = mix(g, 0.7, mac * 0.2); b = mix(b, 0.3, mac * 0.25);
    if (df < 0.06) { const fk = smoothstep(0.06, 0.0, df); r = mix(r, 0.72, fk); g = mix(g, 0.24, fk); b = mix(b, 0.16, fk); }
    // the disc: a smooth pale patch with a raised rim, no cells
    if (dd < DISC_RADIUS * 1.12) {
      const inside = smoothstep(DISC_RADIUS * 1.12, DISC_RADIUS * 0.9, dd);
      const rim = smoothstep(DISC_RADIUS * 0.72, DISC_RADIUS * 0.98, dd) * inside;
      const cup = 1 - rim;
      r = mix(r, mix(1.0, 0.98, rim), inside); g = mix(g, mix(0.93, 0.72, rim), inside); b = mix(b, mix(0.68, 0.5, rim), inside);
      h.er += discGlow * 0.5 * cup * inside; h.eg += discGlow * 0.4 * cup * inside; h.eb += discGlow * 0.16 * cup * inside;
      h.bandBias = 0.2 * inside;
    }
    // the vessels leave the disc
    if (dd < 0.6) {
      let vd = 9;
      for (const p of VP) vd = min(vd, segDist(u, v, p));
      const vw = 0.0058 * (1.0 - 0.8 * clamp01((dd - 0.1) / 0.6)) + 0.0014;
      if (vd < vw && dd > DISC_RADIUS * 0.55) { r = 0.78; g = 0.12; b = 0.2; h.spec = 0.4; h.shin = 20; bump = 0; }
    }
    // nerve fibres: threads that run across the wall to the disc, with pulses travelling in
    if (pulse > 0 && dd > DISC_RADIUS * 1.12) {
      const ps = atan2(v, ddx) + 0.12 * (noise3(u * 3, v * 3, 2, 6) - 0.5);
      const N = 40, f = ps * N / (2 * PI), fi = floor(f), fr = f - fi;
      const line = abs(fr - 0.5) < 0.035 ? 1 : 0;
      if (line) {
        const ph = (fi * 0.6180339) % 1;
        const q = (((dd * 3.2 + t * 0.9 + ph) % 1) + 1) % 1;
        const pl = smoothstep(0.78, 1, q) * pulse;
        const tint = pulse * 0.16;
        r = mix(r, 1, tint); g = mix(g, 0.95, tint); b = mix(b, 0.8, tint);
        h.er += pl * 1.0; h.eg += pl * 0.92; h.eb += pl * 0.55;
      }
    }
    h.r = r; h.g = g; h.b = b;
    h.wrap = 0.45; h.rim = 0.35;
    if (h.spec === 0 || h.spec == null) h.spec = 0.1;
  };
  return sdfObject({ id, origin: [0, 0, 0], bound: [dx * 1.6, 0, dz * 1.6, 3.4], map, material, castShadow: false, ao: false, outline: false, minPx: 0.5 });
}

/** The light for the inside: warm white from the pupil, rose fill from the walls. */
export const RETINA_LIGHT = { dir: [0.0, 0.25, 1], color: [1.1, 1.0, 0.9], ambSky: [0.55, 0.4, 0.42], ambGround: [0.5, 0.34, 0.34], rimDir: [0, 0, -1], rimColor: [0.3, 0.2, 0.2], shadowK: 6, bands: 4, shadows: false };

export const meta = [
  {
    name: "sdfRetina.retinaBowl", tags: ["3d", "sdf", "eye", "retina", "inside", "biology"], params: { cells: "0-1", pulse: "0-1", discDeg: "deg", t: "s" },
    demo: { w: 90, h: 120, draw: () => {} },
  },
];
