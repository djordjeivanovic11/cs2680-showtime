// The micro world (b7-b9, b11, b12): the last segment of the back leg (the tarsus) seen at the scale of its hairs, drawn to the
// paper's proportions (Briceño & Eberhard 2012): tarsus ~0.38 mm across = radius 1 here; setae ~0.013 mm at the base, slanted
// towards the leg's tip, most with a short branch near the base; glue droplets ~0.058 mm across (radius 0.15) about one droplet
// apart along the sticky line. The leg is vertical, its tip down; the beaded line runs across the frame in front of it.
//
// mode "normal": the leg thrusts into the line, the line snags on hairs, the leg withdraws upward along its length, each drop slides
//                down its hair to the thin tip and lets go, one at a time; the line springs back.
// mode "bald":   the hairs scraped off (stubble sockets only): the drops land on the leg itself, smear flat, and the line drags into
//                a deep V and holds.
// mode "washed": a wash streams down the hairy leg; then the glue creeps down the hairs to their bases, coats them, and the line
//                drags deep before it tears free.
import { render3d, sdfObject, sdSphere, sdCapsule, sdRoundCone, sdEllipsoid, smin, setPart, clamp01, hash3, noise3, sphereSet, mixCol, fbm3 } from "../../../../toolkits/pixel-space/kit/sdf.js";
import { bloom } from "../../../../toolkits/pixel-space/kit/lit.js";
import { seg, lerp, lerp3, ease, norm3, add3, mul3s, sub3, dot3, bayer, TAU } from "./world.js";

const { sin, cos, sqrt, abs, min, max, floor, round, atan2, exp, PI } = Math;
// hair grid on the tarsus surface (leg-local: axis = y, tip towards -y)
const DY = 0.34, NA = 18, DA = TAU / NA;
const LH = 0.7, BETA = 0.95;             // hair length, lean from the surface normal towards the tip (rad)
const HR0 = 0.05, HR1 = 0.012;            // hair radius at base and tip
const DROP_R = 0.15, DROP_GAP = 0.6;
const LINE_Z0 = 1.42;                     // the line's rest depth in front of the leg axis before the thrust

const HAIRS = new Map();
/** The hair in row i, column j (cached): base point, unit direction, length (leg-local), its spur and bound centre. */
export function hairAt(i, j) {
  j = ((j % NA) + NA) % NA;
  const key = i * 64 + j;
  let h = HAIRS.get(key);
  if (!h) {
    h = hairCalc(i, j);
    h.sp = spurOf(h);
    h.m = add3(h.base, mul3s(h.dir, h.L * 0.5));
    h.tip = add3(h.base, mul3s(h.dir, h.L));
    HAIRS.set(key, h);
  }
  return h;
}
function hairCalc(i, j) {
  const stag = (i & 1) ? 0.5 : 0;
  const ja = (j + stag + 0.36 * (hash3(i, j, 1, 7) - 0.5)) * DA;
  const yb = (i + 0.4 * (hash3(i, j, 2, 7) - 0.5)) * DY;
  const nx = cos(ja), nz = sin(ja);
  const b = BETA + 0.12 * (hash3(i, j, 3, 7) - 0.5);
  const dir = [nx * cos(b), -sin(b), nz * cos(b)];
  const L = LH * (0.85 + 0.3 * hash3(i, j, 4, 7));
  return { base: [nx, yb, nz], dir, L, n: [nx, 0, nz] };
}
/** The spur (branch) of a hair: from 28% along, angled further towards the tip and outward. */
function spurOf(h) {
  const p = add3(h.base, mul3s(h.dir, h.L * 0.28));
  const d = norm3(add3(mul3s(h.dir, 0.75), add3(mul3s(h.n, 0.45), [0, -0.35, 0])));
  return { a: p, b: add3(p, mul3s(d, 0.17)) };
}
/** The hair nearest a leg-local point (search a few rows and columns); returns { h, i, j, s } with s the param along it. */
function nearestHair(p) {
  let best = null, bd = 1e9;
  const i0 = floor(p[1] / DY);
  for (let i = i0 - 1; i <= i0 + 4; i++) {
    const stag = (i & 1) ? 0.5 : 0;
    const j0 = round(atan2(p[2], p[0]) / DA - stag);
    for (let j = j0 - 2; j <= j0 + 2; j++) {
      const h = hairAt(i, j);
      const v = sub3(p, h.base);
      const s = clamp01(dot3(v, h.dir) / h.L);
      const q = add3(h.base, mul3s(h.dir, s * h.L));
      const d = Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
      if (d < bd) { bd = d; best = { h, i, j, s, d }; }
    }
  }
  return best;
}

/** Normal mode: the param along its hair of a drop that started at s0, at micro time τ (see microState). */
function microS(τ, s0, L) {
  const press = ease.out(seg(τ, 1.25, 2.4));
  const legY = ease.inOut(seg(τ, 3.6, 9.4)) * 0.62 + ease.in(seg(τ, 10.0, 11.5)) * 2.4;
  return s0 - 0.5 * press + legY / (L * sin(BETA) * 0.95);
}
/** The leg's motion and the glue's state at micro time τ for a mode. Returns everything the SDF and materials need. */
export function microState(τ, mode) {
  const st = { legY: 0, legZ: 0, drops: [], wet: 0, coat: 0 };
  // thrust: the leg moves forward (+z) into the line; then rests; then withdraws upward (+y) along its length
  const thrust = ease.out(seg(τ, 0.7, 1.5));
  st.legZ = lerp(-0.55, 0.0, thrust);
  const up = mode === "normal" ? ease.inOut(seg(τ, 4.0, 10.45)) * 0.7 + ease.in(seg(τ, 10.6, 11.5)) * 2.4
    : mode === "bald" ? ease.inOut(seg(τ, 1.9, 3.6)) * 1.5
      : ease.inOut(seg(τ, 2.2, 4.1)) * 1.9;
  st.legY = up;
  const lineY = -0.15;
  const n = 9;
  for (let k = 0; k < n; k++) {
    const x = (k - (n - 1) / 2) * DROP_GAP + 0.08;
    st.drops.push({ rest: [x, lineY, LINE_Z0 - 0.15 * thrust * 0], pos: null, attached: false, neck: 0, flat: 0, k });
  }
  if (mode === "normal" || mode === "washed") {
    // drops in front of the leg meet hairs after the thrust: find the hair each one rests on (leg-local, at the contact moment)
    const contactT = 1.25;
    if (τ >= contactT) {
      // release times: one by one (normal); late, all over a short span (washed)
      const rel = mode === "normal" ? { 4: 8.3, 3: 9.25, 5: 9.85, 2: 10.45 } : { 3: 4.0, 4: 4.12, 5: 4.2, 2: 4.3, 6: 4.36 };
      for (const d of st.drops) {
        if (!(d.k in rel)) continue;
        const xr = d.rest[0];
        if (abs(xr) > 1.25) continue;
        // the leg-local rest point at contact: the drop sits where the line crosses the front hairs
        const zc = sqrt(max(0, 1.36 * 1.36 - xr * xr)) + 0.02;
        const pl = [xr, lineY, zc];
        const nh = nearestHair(pl);
        if (!nh) continue;
        // s: the param along the hair. Pressing slides it towards the base a little; withdrawing slides it back out to the tip.
        let s0 = clamp01(nh.s), s;
        let released;
        if (mode === "normal") {
          // pressing slides the drop towards the hair's base a little; then, as the leg pulls out along its length, the drop
          // slides back out along the hair (by the distance the leg has moved, along the hair) until it reaches the tip
          const press = ease.out(seg(τ, contactT, 2.4));
          const sp = s0 - 0.45 * press;
          s = sp + (1 - sp) * ease.io(seg(τ, 4.0, rel[d.k]));
          released = τ >= rel[d.k];
        } else {
          const creep = ease.io(seg(τ, contactT, 2.2));
          s = lerp(s0, 0.08, creep);
          if (τ > 3.5) s = lerp(0.08, 0.5, seg(τ, 3.5, rel[d.k]));
          released = τ >= rel[d.k];
        }
        s = clamp01(s);
        const h = nh.h;
        const onHair = add3(h.base, mul3s(h.dir, s * h.L));
        // the drop sits beside the hair, on the side facing the line (outward)
        const side = norm3(add3(h.n, [0, 0.25, 0]));
        const local = add3(onHair, mul3s(side, DROP_R * 0.85 + HR1));
        if (!released) {
          d.attached = true;
          d.local = local;
          d.neck = mode === "normal" ? clamp01((s - 0.8) / 0.2) : 0.6;
          d.hairTip = add3(h.base, mul3s(h.dir, h.L));
          d.onHair = onHair;
          d.pos = [local[0], local[1] + st.legY, local[2] + st.legZ];
        } else {
          // spring back to the line with a wobble
          let tr = rel[d.k];
          const a = τ - tr;
          const from = [local[0], local[1] + st.legY, local[2] + st.legZ];
          const k = 1 - exp(-a * 14) * cos(a * 30);
          d.pos = lerp3(from, d.rest, clamp01(k));
          d.wob = exp(-a * 8) * 0.25;
          d.justFree = a < 0.25 ? 1 - a / 0.25 : 0;
        }
      }
    }
    if (mode === "washed") { st.wet = seg(τ, 0.0, 0.6) * (1 - seg(τ, 1.6, 2.4) * 0.4); st.coat = ease.io(seg(τ, 1.3, 2.6)); }
  } else if (mode === "bald") {
    // drops land on the bare leg, smear flat and stay stuck as the leg rises
    const contactT = 1.2;
    if (τ >= contactT) {
      for (const d of st.drops) {
        const xr = d.rest[0];
        if (abs(xr) > 0.95) continue;
        const zc = sqrt(max(0, 1 - xr * xr));
        const nrm = norm3([xr, 0, zc]);
        const flat = ease.out(seg(τ, contactT, 1.8));
        const local = add3([xr, lineY, zc], mul3s(nrm, DROP_R * (1 - 0.55 * flat)));
        d.attached = true; d.flat = flat; d.nrm = nrm; d.local = local;
        d.pos = [local[0], local[1] + st.legY, local[2] + st.legZ];
      }
    }
  }
  for (const d of st.drops) if (!d.pos) d.pos = d.rest.slice();
  // the line's droop for free drops between attached ones: free drops follow their neighbours part of the way
  const P = st.drops.map((d) => d.pos.slice());
  for (let k = 0; k < n; k++) {
    if (st.drops[k].attached) continue;
    let pull = [0, 0, 0], w = 0;
    for (let j = 0; j < n; j++) if (st.drops[j].attached) { const f = exp(-abs(j - k) * 0.9); pull = add3(pull, mul3s(sub3(st.drops[j].pos, st.drops[j].rest), f)); w += f; }
    if (w > 0) P[k] = add3(P[k], mul3s(pull, 0.55 / max(1, w * 0.8)));
  }
  st.dropPos = P;
  return st;
}

const GLUE = [1.0, 0.8, 0.38];
/** The micro SDF object for a state: the tarsus with hairs (or bald), the glue line and its drops. */
export function microLeg(st, mode) {
  const bald = mode === "bald";
  const ly = st.legY, lz = st.legZ;
  const drops = st.drops, P = st.dropPos;
  const nD = drops.length;
  // line segments: from the far left end, through every drop, to the far right end
  const pts = [[-4.6, -0.15, LINE_Z0], ...P, [4.6, -0.15, LINE_Z0]];
  const segR = [];
  for (let k = 0; k < pts.length - 1; k++) { const a = pts[k], b = pts[k + 1]; segR.push(0.5 * sqrt((a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2) + 0.03); }
  for (const d of drops) if (d.hairTip) d.tipW = [d.hairTip[0], d.hairTip[1] + ly, d.hairTip[2] + lz];
  // the glue group's box: [cx, cy, cz, hx, hy, hz]
  let y0 = 1e9, y1 = -1e9, z0 = 1e9, z1 = -1e9;
  for (const p of pts) { y0 = min(y0, p[1]); y1 = max(y1, p[1]); z0 = min(z0, p[2]); z1 = max(z1, p[2]); }
  for (const d of drops) if (d.tipW) { y0 = min(y0, d.tipW[1]); y1 = max(y1, d.tipW[1]); z0 = min(z0, d.tipW[2]); z1 = max(z1, d.tipW[2]); }
  const pad = DROP_R * 1.9;
  const gb = [0, (y0 + y1) / 2, (z0 + z1) / 2, 4.7, (y1 - y0) / 2 + pad, (z1 - z0) / 2 + pad];
  const map = (x, y, z) => {
    let best = 1e9, pid = 0;
    // ---- the leg (leg-local) ----
    const yl = y - ly, zl = z - lz;
    const rho = sqrt(x * x + zl * zl);
    // the tarsus: a cylinder, rounding to the claw below y = -3.2
    const dl = yl < -3.2 ? sdRoundCone(x, yl, zl, 0, -3.2, 0, 0, -4.4, 0.25, 1.0, 0.18) : rho - 1;
    best = dl; pid = 1;
    if (!bald) {
      if (rho > 1.48) best = min(best, rho - 1.42);
      else {
        const phi = atan2(zl, x);
        const i0 = floor(yl / DY);
        for (let i = i0; i <= i0 + 2; i++) {
          if (i * DY < -3.4) continue;
          const stag = (i & 1) ? 0.5 : 0;
          const j0 = round(phi / DA - stag);
          for (let j = j0 - 1; j <= j0 + 1; j++) {
            const h = hairAt(i, j);
            const mx = x - h.m[0], my = yl - h.m[1], mz = zl - h.m[2];
            const lim = best + h.L * 0.5 + 0.06;
            if (mx * mx + my * my + mz * mz > lim * lim) continue;
            const dh = sdRoundCone(x, yl, zl, h.base[0], h.base[1], h.base[2], h.tip[0], h.tip[1], h.tip[2], HR0, HR1);
            if (dh < best) { best = smin(best, dh, 0.03); pid = 2; }
            const sp = h.sp;
            const ds = sdRoundCone(x, yl, zl, sp.a[0], sp.a[1], sp.a[2], sp.b[0], sp.b[1], sp.b[2], 0.026, 0.009);
            if (ds < best) { best = smin(best, ds, 0.02); pid = 2; }
          }
        }
      }
    } else {
      // stubble: the empty sockets left where the hairs were scraped off
      const phi = atan2(zl, x);
      const i = round(yl / DY), stag = (i & 1) ? 0.5 : 0, j = round(phi / DA - stag);
      const h = hairAt(i, j);
      const ds = sdSphere(x - h.base[0], yl - h.base[1], zl - h.base[2], 0.07) ;
      if (ds < best) { best = smin(best, ds, 0.04); pid = 3; }
    }
    // ---- the glue line and drops (world), inside one bounding box ----
    const gx = abs(x) - gb[3], gy = abs(y - gb[1]) - gb[4], gz = abs(z - gb[2]) - gb[5];
    const gd = sqrt(max(gx, 0) ** 2 + max(gy, 0) ** 2 + max(gz, 0) ** 2);
    if (gd < best) {
      for (let k = 0; k < pts.length - 1; k++) {
        const a = pts[k], b = pts[k + 1];
        // cheap reject: distance to the segment's bounding sphere
        const cx = x - (a[0] + b[0]) * 0.5, cy = y - (a[1] + b[1]) * 0.5, cz = z - (a[2] + b[2]) * 0.5;
        const rr = segR[k] + best;
        if (cx * cx + cy * cy + cz * cz > rr * rr) continue;
        const dc = sdCapsule(x, y, z, a[0], a[1], a[2], b[0], b[1], b[2], 0.022);
        if (dc < best) { best = dc; pid = 5; }
      }
      for (let k = 0; k < nD; k++) {
        const p = P[k], d = drops[k];
        const ex = x - p[0], ey = y - p[1], ez = z - p[2];
        const reach = d.attached && d.neck > 0 ? 1.0 : DROP_R * 1.8;
        const lim = best + reach;
        if (ex * ex + ey * ey + ez * ez > lim * lim) continue;
        let dd;
        if (d.flat > 0) {
          // smeared flat on the bare leg: an ellipsoid squashed along the leg's normal
          const nn = d.nrm;
          const an = ex * nn[0] + ez * nn[2];
          const tx = ex - an * nn[0], tz = ez - an * nn[2];
          const R = DROP_R * (1 + 0.7 * d.flat);
          dd = sdEllipsoid(sqrt(tx * tx + tz * tz), ey, an, R, R * (1 + 0.3 * d.flat), DROP_R * (1 - 0.55 * d.flat));
        } else {
          const w = d.wob || 0;
          dd = w > 0.01 ? sdEllipsoid(ex, ey, ez, DROP_R * (1 + w), DROP_R * (1 - w * 0.6), DROP_R * (1 + w * 0.3)) : sqrt(ex * ex + ey * ey + ez * ez) - DROP_R;
        }
        if (d.attached && d.neck > 0 && d.hairTip) {
          // a neck of glue from the drop to the hair's tip, thinning as it is about to let go
          const tp = d.tipW;
          const dn = sdRoundCone(x, y, z, p[0], p[1], p[2], tp[0], tp[1], tp[2], DROP_R * 0.5, 0.012 + 0.02 * (1 - d.neck));
          dd = smin(dd, dn, 0.04);
        }
        if (dd < best) { best = smin(best, dd, 0.03); pid = d.justFree > 0 ? 7 : 6; }
      }
    }
    setPart(pid);
    return best;
  };
  const coat = st.coat || 0, wet = st.wet || 0;
  const material = (h) => {
    const part = h.part;
    const fn = noise3(h.lx * 6, h.ly * 6, h.lz * 6, 2);
    h.spec = 0.3; h.shin = 24; h.rim = 1.6; h.wrap = 0.1;
    let c;
    if (part === 1 || part === 3) {
      // cuticle: dark umber with faint scale ridges; the sockets darker
      const ridge = 0.5 + 0.5 * sin((h.ly - ly) * 26 + fn * 4);
      c = mixCol([0.11, 0.06, 0.03], [0.2, 0.11, 0.05], ridge * 0.6 + fn * 0.3);
      if (part === 3) c = [0.1, 0.05, 0.03];
      h.spec = 0.35 + wet * 0.8; h.shin = 30 + wet * 40;
    } else if (part === 2) {
      // setae: near-black with a warm sheen; washed hairs turn glossy and glue-coated near the base
      c = mixCol([0.42, 0.25, 0.1], [0.62, 0.4, 0.15], clamp01(fn));
      if (coat > 0) {
        const r = sqrt(h.lx * h.lx + (h.lz - lz) * (h.lz - lz));
        const nearBase = clamp01((1.3 - r) / 0.3);
        c = mixCol(c, GLUE, coat * nearBase * 0.85);
      }
      h.spec = 0.5 + wet * 0.8; h.shin = 40 + wet * 30; h.rim = 2.0;
    } else if (part === 5) {
      c = [0.95, 0.85, 0.6]; h.spec = 0.8; h.er = 0.12; h.eg = 0.1; h.eb = 0.05;
    } else if (part === 6) {
      c = GLUE.slice(); h.spec = 1.4; h.shin = 70; h.rim = 2.4; h.wrap = 0.6;
      h.er = 0.26; h.eg = 0.17; h.eb = 0.05; h.outlineMul = 0.5;
    } else if (part === 7) {
      c = [1.0, 0.92, 0.6]; h.spec = 1.5; h.shin = 70; h.rim = 2.6; h.wrap = 0.6; h.er = 0.7; h.eg = 0.55; h.eb = 0.25; h.outlineMul = 0.5;
    } else c = [0.5, 0.5, 0.5];
    h.r = c[0]; h.g = c[1]; h.b = c[2];
  };
  return sdfObject({ map, bound: [0, 0, 0.6, 7.5], material, castShadow: false, id: "micro-" + mode });
}

/** The out-of-focus world behind the leg: dark warm field with soft discs; `lab` = a microscope's lit disc on dark. */
export function microSky({ lab = false, t = 0 } = {}) {
  return (dx, dy, dz, X, Y) => {
    const bt = bayer(X, Y);
    const r = Math.hypot(dx, dy - 0.05);
    if (lab) {
      // the microscope's light: a warm glow behind the leg, falling to dark above and below
      const k = clamp01((0.75 - abs(dy - 0.05)) / 0.75) * clamp01(0.6 + 0.4 * noise3(dx * 2, dy * 2, dz * 2, 4));
      const q = floor(k * 6 + bt) / 6;
      return mixCol([0.06, 0.04, 0.025], [0.62, 0.42, 0.2], q * q);
    }
    const n = fbm3(dx * 3 + 4, dy * 3, t * 0.02, 5, 3);
    let c = mixCol([0.16, 0.08, 0.03], [0.62, 0.36, 0.1], clamp01(1 - r * 1.2 + (n - 0.5) * 0.6));
    // soft bokeh discs
    const cs = 0.16, ca = floor(dx / cs), ce = floor(dy / cs);
    for (let ia = ca - 1; ia <= ca + 1; ia++) for (let ie = ce - 1; ie <= ce + 1; ie++) {
      const hh = hash3(ia, ie, 8, 3);
      if (hh < 0.72) continue;
      const cx = (ia + 0.5) * cs + 0.05 * (hash3(ia, ie, 9, 3) - 0.5), cy = (ie + 0.5) * cs;
      const d = Math.hypot(dx - cx, dy - cy) / (cs * 0.4);
      if (d < 1) c = mixCol(c, [1.0, 0.78, 0.42], (d > 0.85 ? 0.45 : 0.3) * (0.5 + 0.5 * hh));
    }
    return c;
  };
}
const MLIGHT = { dir: [0.45, 0.6, 0.65], color: [1.0, 0.82, 0.58], ambSky: [0.4, 0.28, 0.16], ambGround: [0.14, 0.08, 0.05], rimDir: [-0.35, 0.3, -0.9], rimColor: [1.6, 1.05, 0.45], bands: 3, shadowK: 6 };

/** Wash streams: clear droplets running down past the leg (washed mode, τ < 1.8). */
function washStream(τ, ly) {
  const n = 160, X = new Float32Array(n), Y = new Float32Array(n), Z = new Float32Array(n), R = new Float32Array(n);
  const a = seg(τ, 0, 0.3) * (1 - seg(τ, 1.3, 1.8));
  for (let i = 0; i < n; i++) {
    const ang = hash3(i, 1, 2, 4) * TAU, sp = 3 + 3 * hash3(i, 2, 2, 4);
    const rr = 1.15 + 0.5 * hash3(i, 3, 2, 4);
    X[i] = cos(ang) * rr; Z[i] = sin(ang) * rr;
    Y[i] = 3.5 - ((hash3(i, 4, 2, 4) * 9 + τ * sp) % 9) + ly;
    R[i] = (0.05 + 0.08 * hash3(i, 5, 2, 4)) * a;
  }
  const material = (h) => { h.r = 0.78; h.g = 0.84; h.b = 0.88; h.spec = 1.5; h.shin = 80; h.rim = 2.5; h.er = 0.08; h.eg = 0.09; h.eb = 0.1; h.outlineMul = 0; };
  return sphereSet({ n, x: X, y: Y, z: Z, r: R, material, outline: false, shadowOnGround: false });
}

/** Draw the micro shot at micro time τ. cam: { dist, az, el, target, fov } overrides. */
export function microShot(g, τ, mode, { camDist = 7.2, az = 0.32, el = 0.12, target = [0, -0.2, 0.7], fov = 38, lab = false, roll = 0, focus = null } = {}) {
  const st = microState(τ, mode);
  // focus: [k, weight, offset]: blend the target towards drop k's position (plus an offset)
  if (focus) { const d = st.dropPos[focus[0]]; target = lerp3(target, add3(d, focus[2] || [0, 0, 0]), focus[1]); }
  const camera = { pos: [target[0] + camDist * sin(az) * cos(el), target[1] + camDist * sin(el), target[2] + camDist * cos(az) * cos(el)], target, fov, roll };
  const spheres = mode === "washed" && τ < 1.9 ? [washStream(τ, st.legY)] : [];
  render3d(g.fb, { camera, light: MLIGHT, sky: microSky({ lab, t: τ }), objects: [microLeg(st, mode)], spheres, outline: { mul: 0.4, tint: [0.1, 0.05, 0.02] }, levels: 48 });
  bloom(g.fb, { threshold: 0.8, strength: 0.4, radius: 3 });
  return st;
}

// ---------- the beats ----------
import { S, E } from "./plan.js";
/** b7-b9: one continuous macro: the dive in, the thrust, the withdrawal, the drops letting go one by one. */
export function microNormal(g, t) {
  const τ = t - S("b7");
  const dive = ease.out(seg(τ, 0, 1.4));
  const close = ease.inOut(seg(τ, 2.4, 4.4)), back = ease.inOut(seg(τ, 8.7, 9.3)), out = ease.inOut(seg(τ, 10.8, 11.5));
  const dist = lerp(lerp(lerp(17, 7.4, dive), 3.0, close), 4.3, back) + 3 * out;
  const az = lerp(lerp(0.6, 0.45, dive), -1.3, close) + 0.15 * back;
  const el = lerp(lerp(0.35, 0.15, dive), 0.35, close);
  const target = [0.05, -0.2, 0.7];
  const focus = back > 0 ? [3, close * (1 - out), [0.3 * back, -0.15, -0.25]] : [4, close, [0, -0.15, -0.25]];
  microShot(g, τ, "normal", { camDist: dist, az, el, target, roll: 0.05 * (1 - dive), focus });
}
/** b11: the hairs scraped off: stuck. */
export function microBald(g, t) {
  const τ = t - S("b11");
  microShot(g, τ, "bald", { camDist: 4.6 - 0.5 * ease.inOut(seg(τ, 0, 4)), az: -1.15, el: 0.3, target: [0, 0.1 + 0.6 * ease.inOut(seg(τ, 1.8, 3.8)), 0.9], lab: true });
}
/** b12: the coating washed off: stuck harder. */
export function microWashed(g, t) {
  const τ = t - S("b12");
  microShot(g, τ, "washed", { camDist: 4.8 - 0.5 * ease.inOut(seg(τ, 0, 4.5)), az: -1.2, el: 0.3, target: [0, 0.1 + 0.7 * ease.inOut(seg(τ, 2.0, 4.0)), 0.9], lab: true });
}
