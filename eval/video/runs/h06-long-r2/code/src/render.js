// Frame renderer: pure function of t. 360x640 sphere-traced SDF scene,
// three-tone shading, outline, bloom, god rays, grade, 3x nearest upscale.
const { simAt, N, R, L, CARLEN } = require('./sim');
const { beat, beatAt, BEATS, FPS } = require('./beats');

const W = 360, H = 640;

// ---------- small math ----------
const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
const mix = (a, b, t) => a + (b - a) * t;
const sstep = (a, b, x) => { const u = clamp((x - a) / (b - a), 0, 1); return u * u * (3 - 2 * u); };
const easeIO = u => { u = clamp(u, 0, 1); return u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2; };
function hash(a, b = 0, c = 0) {
  let h = Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263) ^ Math.imul(c | 0, 2147483647);
  h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}
function smin(a, b, k) { const h = clamp(0.5 + 0.5 * (b - a) / k, 0, 1); return mix(b, a, h) - k * h * (1 - h); }
function sdRoundBox(px, py, pz, bx, by, bz, r) {
  const qx = Math.abs(px) - bx + r, qy = Math.abs(py) - by + r, qz = Math.abs(pz) - bz + r;
  const mx = Math.max(qx, 0), my = Math.max(qy, 0), mz = Math.max(qz, 0);
  return Math.sqrt(mx * mx + my * my + mz * mz) + Math.min(Math.max(qx, Math.max(qy, qz)), 0) - r;
}
function sdCapsuleY(px, py, pz, h, r) { const y = clamp(py, 0, h); return Math.hypot(px, py - y, pz) - r; }
function sdEllipsoid(px, py, pz, rx, ry, rz) {
  const k0 = Math.hypot(px / rx, py / ry, pz / rz), k1 = Math.hypot(px / (rx * rx), py / (ry * ry), pz / (rz * rz));
  return k0 * (k0 - 1) / k1;
}

const BAYER = (() => {
  const m = [[0, 32, 8, 40, 2, 34, 10, 42], [48, 16, 56, 24, 50, 18, 58, 26], [12, 44, 4, 36, 14, 46, 6, 38], [60, 28, 52, 20, 62, 30, 54, 22], [3, 35, 11, 43, 1, 33, 9, 41], [51, 19, 59, 27, 49, 17, 57, 25], [15, 47, 7, 39, 13, 45, 5, 37], [63, 31, 55, 23, 61, 29, 53, 21]];
  const a = new Float32Array(64); for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) a[y * 8 + x] = (m[y][x] + 0.5) / 64; return a;
})();

// ---------- palette (named roles), one dominant hue: amber dusk ----------
const P = {
  skyHi: [206, 112, 72], skyLo: [246, 196, 128], fog: [238, 182, 120], sun: [255, 246, 222],
  grass: [146, 132, 64], grassB: [122, 112, 52], grassC: [168, 150, 74],
  road: [80, 64, 60], roadB: [72, 58, 56], line: [236, 214, 176], curbA: [234, 214, 176], curbB: [176, 78, 46],
  hero: [44, 168, 160],
  cars: [[234, 216, 184], [218, 178, 126], [204, 124, 78], [228, 196, 128], [188, 160, 136], [226, 160, 104]],
  glass: [64, 52, 58], tire: [46, 34, 32], trunk: [96, 62, 42],
  leaf: [[214, 112, 46], [120, 132, 58], [232, 160, 64], [178, 72, 44]],
  ink: [38, 21, 15], warmDark: [30, 17, 12], paper: [255, 243, 223],
  head: [255, 236, 190], tail: [255, 52, 30],
};
function ramp(c) {
  return [
    [mix(c[0] * 0.5, 74, 0.38), mix(c[1] * 0.5, 38, 0.38), mix(c[2] * 0.5, 28, 0.38)],
    c,
    [mix(c[0], 255, 0.42), mix(c[1], 238, 0.42), mix(c[2], 204, 0.42)],
  ];
}
const RAMPS = {};
function rampOf(key, c) { return RAMPS[key] || (RAMPS[key] = ramp(c)); }

// ---------- scene ----------
const TREES = (() => {
  const t = []; let k = 0;
  // infield grove and outer belt, placed by seeded hash, keeping clear of the road
  for (let i = 0; i < 140 && t.length < 34; i++) {
    const inner = i % 3 === 0;
    const ang = hash(i, 11) * Math.PI * 2;
    const rad = inner ? 6 + hash(i, 12) * 22 : R + 9 + hash(i, 13) * 38;
    const x = Math.cos(ang) * rad, z = Math.sin(ang) * rad;
    if (t.some(o => Math.hypot(o.x - x, o.z - z) < 6.5)) continue;
    const s = 0.85 + hash(i, 14) * 0.6;
    t.push({ type: 1, x, z, s, leaf: Math.floor(hash(i, 15) * 4), cx: x, cy: 2.3 * s, cz: z, rad: 2.5 * s, id: 100 + k++ });
  }
  return t;
})();

function carObject(car, st, t, hlt) {
  const th = car.s / R;
  const cs = Math.cos(th), sn = Math.sin(th);
  const hero = car.i === 0;
  const pitch = clamp(-car.as * (hero ? 0.022 : 0.015), -0.05, hero ? 0.075 : 0.05);
  const brake = clamp((-car.as - 0.7) / 2.0, 0, 1); // coasting does not light the brakes
  const tail = Math.max(0.22, brake, car.v < 0.5 ? 0.75 : 0);
  // stopped cars hop a little when the hero slams on (reaction): bounce from accel jerk
  return {
    type: 0, i: car.i, hero, cx: R * cs, cy: 0.8, cz: R * sn, rad: 2.75,
    fx: -sn, fz: cs, ox: cs, oz: sn, cp: Math.cos(pitch), sp: Math.sin(pitch),
    col: hero ? P.hero : P.cars[Math.floor(hash(car.i, 3) * P.cars.length)],
    ckey: hero ? 'hero' : 'car' + Math.floor(hash(car.i, 3) * P.cars.length),
    tail, v: car.v, hl: hlt ? hlt(car.i) : 0, id: 1 + car.i,
  };
}

// part codes
const M_BODY = 1, M_TIRE = 2, M_HEAD = 3, M_TAIL = 4, M_TRUNK = 5, M_LEAF = 6;
let gPart = 0, gBy = 0;
function sdCar(o, x, y, z, wantPart) {
  const dx = x - o.cx, dz = z - o.cz;
  const lx = dx * o.fx + dz * o.fz, lz = dx * o.ox + dz * o.oz, ly = y;
  // wheels (unpitched)
  const wx = Math.abs(lx) - 1.36, wy = ly - 0.33, wz = Math.abs(lz) - 0.7;
  const q1 = Math.hypot(wx, wy) - 0.29, q2 = Math.abs(wz) - 0.12;
  const dW = Math.min(Math.max(q1, q2), 0) + Math.hypot(Math.max(q1, 0), Math.max(q2, 0)) - 0.04;
  // body frame (pitched about a point 0.6 m up)
  const py = ly - 0.6;
  const bx = lx * o.cp - py * o.sp, by = lx * o.sp + py * o.cp + 0.6;
  const dBody = sdRoundBox(bx, by - 0.68, lz, 2.18, 0.31, 0.86, 0.24);
  const cy = by - 1.2, up = Math.max(0, cy);
  const dCab = sdRoundBox(bx + 0.3, cy, lz, 1.22 - up * 1.1, 0.3, 0.74 - up * 0.3, 0.2);
  const dB = smin(dBody, dCab, 0.16);
  const hz = Math.abs(lz) - 0.56;
  const dHead = sdRoundBox(bx - 2.1, by - 0.8, hz + 0.02, 0.12, 0.07, 0.16, 0.05);
  const dTail = sdRoundBox(bx + 2.12, by - 0.84, hz + 0.04, 0.12, 0.07, 0.2, 0.05);
  const d = Math.min(dB, dW, dHead, dTail);
  if (wantPart) {
    gBy = by;
    gPart = d === dW ? M_TIRE : d === dHead ? M_HEAD : d === dTail ? M_TAIL : M_BODY;
  }
  return d;
}
function sdTree(o, x, y, z, wantPart) {
  const s = o.s, px = x - o.x, pz = z - o.z;
  const dT = sdCapsuleY(px, y, pz, 1.6 * s, 0.2 * s);
  // three stacked blobs, slightly offset by seed, for a hand-made canopy
  let dL = sdEllipsoid(px, y - 2.0 * s, pz, 1.5 * s, 1.15 * s, 1.5 * s);
  dL = smin(dL, sdEllipsoid(px + 0.3 * s, y - 2.9 * s, pz - 0.2 * s, 1.1 * s, 0.95 * s, 1.1 * s), 0.5 * s);
  dL = smin(dL, Math.hypot(px - 0.2 * s, y - 3.6 * s, pz + 0.1 * s) - 0.6 * s, 0.45 * s);
  const d = Math.min(dT, dL);
  if (wantPart) gPart = d === dT ? M_TRUNK : M_LEAF;
  return d;
}
const sdObj = (o, x, y, z, wp) => o.type === 0 ? sdCar(o, x, y, z, wp) : sdTree(o, x, y, z, wp);

// ray-sphere: returns [tEnter, tExit] or null
let RS0 = 0, RS1 = 0;
function raySphere(ox, oy, oz, dx, dy, dz, o) {
  const lx = ox - o.cx, ly = oy - o.cy, lz = oz - o.cz;
  const b = lx * dx + ly * dy + lz * dz, c = lx * lx + ly * ly + lz * lz - o.rad * o.rad;
  const h = b * b - c; if (h < 0) return false;
  const s = Math.sqrt(h); RS0 = -b - s; RS1 = -b + s; return true;
}
const CAND = new Array(128);

// ---------- camera shots (each a function of t and the sim state) ----------
function v3(x, y, z) { return [x, y, z]; }
function carFrame(car) {
  const th = car.s / R, cs = Math.cos(th), sn = Math.sin(th);
  return { p: [R * cs, 0, R * sn], f: [-sn, 0, cs], o: [cs, 0, sn], th };
}
const add = (a, ...rest) => { const r = a.slice(); for (let k = 0; k < rest.length; k += 2) { const v = rest[k], s = rest[k + 1]; r[0] += v[0] * s; r[1] += v[1] * s; r[2] += v[2] * s; } return r; };
const UP = [0, 1, 0];
function overview(az, el, D, fov, tgt = [0, 0, 0]) {
  return { pos: [tgt[0] + Math.sin(az) * Math.cos(el) * D, tgt[1] + Math.sin(el) * D, tgt[2] + Math.cos(az) * Math.cos(el) * D], tgt, fov };
}
function jamAngle(t) {
  // weighted circular mean of slow cars, averaged over a short window for steadiness
  let sx = 0, sz = 0;
  for (let k = 0; k < 6; k++) {
    const st = simAt(Math.max(0, t - k * 0.12));
    for (const c of st.cars) {
      const w = Math.pow(Math.max(0, 1 - c.v / 4), 2) + 1e-4 * (c.i === 0 ? 1 : 0);
      sx += Math.cos(c.s / R) * w; sz += Math.sin(c.s / R) * w;
    }
  }
  return Math.atan2(sz, sx);
}
function ringPoint(th, rr = R) { return [Math.cos(th) * rr, 0, Math.sin(th) * rr]; }

const SHOTS = {
  hook(t, st) { const h = carFrame(st.cars[0]); const u = (t - beat('hook').start) / beat('hook').dur;
    return { pos: add(h.p, h.f, -10 + u * 1.2, h.o, 3.4 - u * 0.6, UP, 3.3), tgt: add(h.p, h.f, 3.5, UP, 0.2), fov: 50 }; },
  ring(t) { const u = (t - beat('ring').start) / beat('ring').dur; return overview(0.5 + u * 0.15, 0.95, 136, 58); },
  count(t) { const u = (t - beat('count').start) / beat('count').dur; return overview(0.65 + u * 0.22, 0.98, 134, 58); },
  steady(t, st) { const h = carFrame(st.cars[0]); const u = (t - beat('steady').start) / beat('steady').dur;
    return { pos: add(h.p, h.f, -12 + u * 1.5, h.o, 2.5, UP, 6.5 - u * 0.8), tgt: add(h.p, h.f, 5, UP, 0), fov: 50 }; },
  tap(t, st) { const h = carFrame(st.cars[0]); const u = easeIO((t - beat('tap').start) / 2.2);
    return { pos: add(h.p, h.f, mix(-10, -7.8, u), h.o, mix(3.2, 2.0, u), UP, mix(3.0, 2.4, u)), tgt: add(h.p, h.f, mix(2.5, 1.0, u), UP, 0.5), fov: mix(52, 46, u) }; },
  chain(t, st) { const c = carFrame(st.cars[3]); const h = carFrame(st.cars[1]);
    return { pos: add(c.p, c.f, -7, c.o, 2.4, UP, 4.2), tgt: add(h.p, UP, 0.4), fov: 50 }; },
  grow(t, st) { const c = carFrame(st.cars[6]); const h = carFrame(st.cars[2]); const u = (t - beat('grow').start) / beat('grow').dur;
    return { pos: add(c.p, c.f, -10, c.o, 7 + u * 2, UP, 13 + u * 3), tgt: add(h.p, UP, 0), fov: 50 }; },
  stop(t) { const a = jamAngle(t); const p = ringPoint(a), f = [-Math.sin(a), 0, Math.cos(a)], o = [Math.cos(a), 0, Math.sin(a)];
    const u = (t - beat('stop').start) / beat('stop').dur;
    return { pos: add(p, f, -13 - u * 2, o, 4.5, UP, 7.5 + u * 1.5), tgt: add(p, f, 3, UP, 0), fov: 50 }; },
  wave(t) { const u = (t - beat('wave').start) / beat('wave').dur; return overview(0.9 + u * 0.3, 1.02, 142, 58); },
  caught(t, st) { const h = carFrame(st.cars[0]); const u = easeIO((t - beat('caught').start) / beat('caught').dur);
    return { pos: add(h.p, h.f, mix(-8, -6.5, u), h.o, mix(4.2, 3.4, u), UP, 2.6), tgt: add(h.p, h.f, 4.5, UP, 0.7), fov: 50 }; },
  cause(t, st) { const h = carFrame(st.cars[0]); const u = easeIO((t - beat('cause').start) / beat('cause').dur);
    const a = { pos: add(h.p, h.f, -6.5, h.o, 3.4, UP, 2.6), tgt: add(h.p, h.f, 4.5, UP, 0.7), fov: 50 };
    const b = overview(1.3 + u * 0.1, 1.0, 136, 58);
    return lerpCam(a, b, u); },
  fix(t, st) { const h = carFrame(st.cars[0]); const u = (t - beat('fix').start) / beat('fix').dur;
    return { pos: add(h.p, h.f, -10 + u * 1.5, h.o, 3, UP, 7.5), tgt: add(h.p, h.f, 7, UP, 0), fov: 50 }; },
  end(t, st) { const h = carFrame(st.cars[0]); const u = easeIO((t - beat('end').start) / beat('end').dur);
    const a = { pos: add(h.p, h.f, -8.5, h.o, 3, UP, 7.5), tgt: add(h.p, h.f, 7, UP, 0), fov: 50 };
    return lerpCam(a, overview(1.55 + u * 0.15, 0.9, 136, 58), u); },
  credit(t) { const u = (t - beat('credit').start) / beat('credit').dur; return overview(1.7 + u * 0.1, 0.9 + u * 0.05, 136, 58); },
};
// how each beat enters: seconds of eased blend from the previous shot (0 = cut)
const BLEND = { hook: 0, ring: 3.2, count: 0.8, steady: 1.2, tap: 0.9, chain: 0, grow: 1.4, stop: 0, wave: 1.6, caught: 0, cause: 0, fix: 1.6, end: 0, credit: 0.8 };

function lerpCam(a, b, u) {
  // arc upward between the two positions so the camera never skims through cars
  const dist = Math.hypot(a.pos[0] - b.pos[0], a.pos[1] - b.pos[1], a.pos[2] - b.pos[2]);
  const lift = Math.sin(Math.PI * u) * dist * 0.18;
  return { pos: [mix(a.pos[0], b.pos[0], u), mix(a.pos[1], b.pos[1], u) + lift, mix(a.pos[2], b.pos[2], u)],
    tgt: [mix(a.tgt[0], b.tgt[0], u), mix(a.tgt[1], b.tgt[1], u), mix(a.tgt[2], b.tgt[2], u)], fov: mix(a.fov, b.fov, u) };
}
function cameraAt(t, st) {
  const b = beatAt(t), i = BEATS.indexOf(b);
  let cam = SHOTS[b.name](t, st);
  const bl = BLEND[b.name];
  if (i > 0 && bl > 0 && t - b.start < bl) {
    const prev = SHOTS[BEATS[i - 1].name](t, st);
    cam = lerpCam(prev, cam, easeIO((t - b.start) / bl));
  }
  return cam;
}

// ---------- the frame ----------
const col = new Float32Array(W * H * 3), emi = new Float32Array(W * H * 3);
const dep = new Float32Array(W * H), ids = new Int32Array(W * H);
const tmp = new Float32Array(W * H * 3);

function renderFrame(t) {
  const st = simAt(t);
  // sun sinks through the film
  const sunEl = mix(0.42, 0.2, t / 60), sunAz = 2.35;
  const Lx = Math.cos(sunEl) * Math.sin(sunAz), Ly = Math.sin(sunEl), Lz = Math.cos(sunEl) * Math.cos(sunAz);

  // counting highlight during 'count'
  const cb = beat('count');
  const hl = i => {
    if (t < cb.start || t > cb.end + 0.6) return 0;
    const k = (i === 0 ? 0 : N - i); // count around the ring, hero first, ahead-wise
    const tc = cb.start + 0.3 + (k / N) * (cb.dur - 0.9);
    const dt = t - tc; if (dt < 0) return 0;
    return Math.max(0.35 * (1 - sstep(cb.end, cb.end + 0.6, t)), Math.exp(-dt * 4));
  };
  const objs = [];
  for (const c of st.cars) objs.push(carObject(c, st, t, hl));
  const cars = objs.slice();
  for (const tr of TREES) objs.push(tr);

  const cam = cameraAt(t, st);
  const [cx, cy, cz] = cam.pos;
  let fx = cam.tgt[0] - cx, fy = cam.tgt[1] - cy, fz = cam.tgt[2] - cz;
  const fl = Math.hypot(fx, fy, fz); fx /= fl; fy /= fl; fz /= fl;
  // right = f x up = (-fz, 0, fx); up' = right x f
  let rx = -fz, rz = fx; const rl = Math.hypot(rx, rz); rx /= rl; rz /= rl;
  const ux = -rz * fy, uy = rz * fx - rx * fz, uz = rx * fy;
  const tanH = Math.tan(cam.fov * Math.PI / 360);
  const camDist = fl;
  const fogStart = camDist * 0.75 + 8, fogRange = 170;
  const poolS = clamp(camDist / 30, 1, 2.6);

  // per-frame candidate prefilter for shadow rays: all objects (cheap list)
  const sunVis = [];
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const pi = y * W + x, ci = pi * 3;
      const bay = BAYER[(y & 7) * 8 + (x & 7)];
      const sx = ((2 * (x + 0.5) / W) - 1) * tanH * (W / H), sy = (1 - 2 * (y + 0.5) / H) * tanH;
      let dx = fx + sx * rx + sy * ux, dy = fy + sy * uy, dz = fz + sx * rz + sy * uz;
      const dl = Math.hypot(dx, dy, dz); dx /= dl; dy /= dl; dz /= dl;
      // ground
      const tg = dy < -1e-4 ? -cy / dy : Infinity;
      // candidates
      let nc = 0, tmin = Infinity, tmax = 0;
      for (let k = 0; k < objs.length; k++) {
        const o = objs[k];
        if (!raySphere(cx, cy, cz, dx, dy, dz, o) || RS1 < 0 || RS0 > tg) continue;
        CAND[nc++] = o;
        if (RS0 < tmin) tmin = RS0; if (RS1 > tmax) tmax = RS1;
      }
      const cand = CAND;
      let hitObj = null, th = Infinity;
      if (nc) {
        let tt = Math.max(0, tmin); const tend = Math.min(tmax, tg);
        for (let it = 0; it < 90 && tt < tend; it++) {
          const px = cx + dx * tt, py = cy + dy * tt, pz = cz + dz * tt;
          let d = Infinity, best = null;
          for (let k = 0; k < nc; k++) { const dd = sdObj(cand[k], px, py, pz, false); if (dd < d) { d = dd; best = cand[k]; } }
          if (d < 0.0015 * tt + 0.004) { hitObj = best; th = tt; break; }
          tt += d * 0.9;
        }
      }
      let r, g, b, er = 0, eg = 0, eb = 0, depth, id;
      if (hitObj) {
        const px = cx + dx * th, py = cy + dy * th, pz = cz + dz * th;
        const e = 0.004;
        const k1 = sdObj(hitObj, px + e, py - e, pz - e), k2 = sdObj(hitObj, px - e, py - e, pz + e), k3 = sdObj(hitObj, px - e, py + e, pz - e), k4 = sdObj(hitObj, px + e, py + e, pz + e);
        let nx = k1 - k2 - k3 + k4, ny = -k1 - k2 + k3 + k4, nz = -k1 + k2 - k3 + k4;
        const nl = Math.hypot(nx, ny, nz) || 1; nx /= nl; ny /= nl; nz /= nl;
        sdObj(hitObj, px, py, pz, true);
        const part = gPart;
        let base, key, shiny = 0;
        if (part === M_BODY) {
          if (gBy > 0.99 && ny < 0.78) { base = P.glass; key = 'glass'; shiny = 1; }
          else { base = hitObj.col; key = hitObj.ckey; shiny = 0.6; }
        } else if (part === M_TIRE) { base = P.tire; key = 'tire'; }
        else if (part === M_TRUNK) { base = P.trunk; key = 'trunk'; }
        else if (part === M_LEAF) { base = P.leaf[hitObj.leaf]; key = 'leaf' + hitObj.leaf; }
        else { base = null; }
        if (base) {
          const ndl = nx * Lx + ny * Ly + nz * Lz;
          const sh = ndl > 0 ? softShadow(px + nx * 0.03, py + ny * 0.03, pz + nz * 0.03, Lx, Ly, Lz, objs, hitObj) : 0;
          const amb = 0.5 + 0.5 * ny;
          let v = Math.max(0, ndl) * sh * 0.85 + amb * 0.28;
          if (part === M_LEAF) v += (hash(Math.floor(px * 3), Math.floor(py * 3), Math.floor(pz * 3)) - 0.5) * 0.16;
          v += (bay - 0.5) * 0.14;
          const rp = rampOf(key, base);
          const c = v < 0.3 ? rp[0] : v < 0.66 ? rp[1] : rp[2];
          r = c[0]; g = c[1]; b = c[2];
          // rim light: thin warm edge
          const ndv = -(nx * dx + ny * dy + nz * dz);
          const rim = Math.pow(1 - Math.max(0, ndv), 4);
          if (rim > 0.42 && ndl > -0.3) { r = mix(r, 255, 0.55); g = mix(g, 226, 0.55); b = mix(b, 180, 0.55); }
          // specular glint
          if (shiny) {
            let hx = Lx - dx, hy = Ly - dy, hz = Lz - dz; const hl2 = Math.hypot(hx, hy, hz); hx /= hl2; hy /= hl2; hz /= hl2;
            const sp = Math.pow(Math.max(0, nx * hx + ny * hy + nz * hz), 70) * sh;
            if (sp > 0.45) { r = P.paper[0]; g = P.paper[1]; b = P.paper[2]; er += 0.25; eg += 0.22; eb += 0.18; }
          }
          // brake light spill on the car body below/behind (warm red)
        } else if (part === M_HEAD) {
          r = P.head[0]; g = P.head[1]; b = P.head[2]; er = 0.55; eg = 0.48; eb = 0.36;
        } else { // tail
          const k = hitObj.tail;
          r = mix(120, 255, k); g = mix(40, 70, k); b = mix(30, 44, k);
          er = 1.4 * k; eg = 0.22 * k; eb = 0.1 * k;
        }
        depth = th; id = hitObj.id;
      } else if (tg < Infinity) {
        const px = cx + dx * tg, pz = cz + dz * tg;
        const res = shadeGround(px, pz, x, y, bay, Lx, Ly, Lz, objs, cars, t, poolS);
        r = res[0]; g = res[1]; b = res[2]; er = res[3]; eg = res[4]; eb = res[5];
        depth = tg; id = 0;
      } else {
        // sky: banded gradient with dither
        const sk = clamp(dy * 3.2 + (bay - 0.5) * 0.12, 0, 1);
        const q = Math.floor(sk * 5) / 5;
        r = mix(P.skyLo[0], P.skyHi[0], q); g = mix(P.skyLo[1], P.skyHi[1], q); b = mix(P.skyLo[2], P.skyHi[2], q);
        const sd = dx * Lx + dy * Ly + dz * Lz;
        if (sd > 0.9993) { r = P.sun[0]; g = P.sun[1]; b = P.sun[2]; er = 1.2; eg = 1.0; eb = 0.7; }
        else if (sd > 0.995 - bay * 0.002) { r = mix(r, 255, 0.6); g = mix(g, 230, 0.6); b = mix(b, 180, 0.6); er = 0.2; eg = 0.15; eb = 0.08; }
        depth = 1e5; id = -1;
      }
      // distance fog, stepped and dithered
      if (id >= 0) {
        let f = clamp((depth - fogStart) / fogRange, 0, 0.85);
        f = Math.floor(f * 6 + bay) / 6;
        if (f > 0) { r = mix(r, P.fog[0], f); g = mix(g, P.fog[1], f); b = mix(b, P.fog[2], f); er *= 1 - f * 0.5; eg *= 1 - f * 0.5; eb *= 1 - f * 0.5; }
      }
      col[ci] = r; col[ci + 1] = g; col[ci + 2] = b;
      emi[ci] = er; emi[ci + 1] = eg; emi[ci + 2] = eb;
      dep[pi] = depth; ids[pi] = id;
    }
  }

  // particles: drifting embers / fireflies over the field (depth tested)
  for (let k = 0; k < 70; k++) {
    const a0 = hash(k, 71) * Math.PI * 2, rr = 4 + hash(k, 72) * 70;
    const px = Math.cos(a0) * rr + Math.sin(t * 0.4 + k) * 1.5, pz = Math.sin(a0) * rr + Math.cos(t * 0.33 + k * 1.7) * 1.5;
    const py = 0.6 + hash(k, 73) * 3 + Math.sin(t * 0.9 + k * 2.1) * 0.4;
    const vx = px - cx, vy = py - cy, vz = pz - cz;
    const zc = vx * fx + vy * fy + vz * fz; if (zc < 1) continue;
    const xs = (vx * rx + vz * rz) / zc / (tanH * W / H), ys = (vx * ux + vy * uy + vz * uz) / zc / tanH;
    const X = Math.floor((xs + 1) * 0.5 * W), Y = Math.floor((1 - ys) * 0.5 * H);
    if (X < 0 || Y < 0 || X >= W || Y >= H) continue;
    const pi = Y * W + X; if (dep[pi] < zc * 0.999) continue;
    const tw = 0.5 + 0.5 * Math.sin(t * 3 + k * 5.3);
    if (tw < 0.25) continue;
    col[pi * 3] = 255; col[pi * 3 + 1] = mix(200, 240, tw); col[pi * 3 + 2] = mix(120, 180, tw);
    emi[pi * 3] += 0.7 * tw; emi[pi * 3 + 1] += 0.5 * tw; emi[pi * 3 + 2] += 0.2 * tw;
  }

  // outline: one dark pixel where object or depth changes (on the nearer side)
  tmp.set(col);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const pi = y * W + x, id = ids[pi]; if (id <= 0) continue;
    const d = dep[pi]; let edge = false;
    const nb = [x > 0 ? pi - 1 : -1, x < W - 1 ? pi + 1 : -1, y > 0 ? pi - W : -1, y < H - 1 ? pi + W : -1];
    for (const q of nb) { if (q < 0) continue; if (ids[q] !== id && dep[q] > d) { edge = true; break; } if (ids[q] === id && dep[q] - d > 0.06 * d) { edge = true; break; } }
    if (edge && emi[pi * 3] < 0.5) { tmp[pi * 3] = P.ink[0]; tmp[pi * 3 + 1] = P.ink[1]; tmp[pi * 3 + 2] = P.ink[2]; }
  }
  col.set(tmp);

  // god rays from the sun (screen-space radial blur of the bright sky)
  const sdot = fx * Lx + fy * Ly + fz * Lz;
  if (sdot > 0.2) {
    const xs = (Lx * rx + Lz * rz) / sdot / (tanH * W / H), ys = (Lx * ux + Ly * uy + Lz * uz) / sdot / tanH;
    const SX = (xs + 1) * 0.5 * W, SY = (1 - ys) * 0.5 * H;
    const str = 0.32 * sstep(0.2, 0.6, sdot);
    for (let y = 0; y < H; y += 1) for (let x = 0; x < W; x++) {
      let acc = 0; const ns = 20;
      for (let s = 0; s < ns; s++) {
        const u = s / ns * 0.85;
        const qx = Math.round(x + (SX - x) * u), qy = Math.round(y + (SY - y) * u);
        if (qx < 0 || qy < 0 || qx >= W || qy >= H) continue;
        if (ids[qy * W + qx] === -1) acc += 1;
      }
      acc /= ns; const fall = 1 / (1 + Math.hypot(x - SX, y - SY) / 220);
      const k = acc * fall * str, pi = (y * W + x) * 3;
      emi[pi] += k * 0.9; emi[pi + 1] += k * 0.6; emi[pi + 2] += k * 0.3;
    }
  }

  // bloom: blur emissive buffer and add
  blur(emi, tmp, 5); blur(tmp, emi, 9);
  // grade toward amber: levels from warm dark to paper white, gentle hue pull
  const out = new Uint8ClampedArray(W * H * 4);
  for (let i = 0; i < W * H; i++) {
    let r = col[i * 3] / 255, g = col[i * 3 + 1] / 255, b = col[i * 3 + 2] / 255;
    r += emi[i * 3] * 0.9; g += emi[i * 3 + 1] * 0.9; b += emi[i * 3 + 2] * 0.9;
    const lum = 0.3 * r + 0.59 * g + 0.11 * b;
    r = mix(r, lum * 1.12, 0.14); g = mix(g, lum * 0.95, 0.14); b = mix(b, lum * 0.72, 0.14);
    r = clamp(r, 0, 1); g = clamp(g, 0, 1); b = clamp(b, 0, 1);
    out[i * 4] = mix(P.warmDark[0], P.paper[0], r);
    out[i * 4 + 1] = mix(P.warmDark[1], P.paper[1], g);
    out[i * 4 + 2] = mix(P.warmDark[2], P.paper[2], b);
    out[i * 4 + 3] = 255;
  }
  return { rgba: out, st, cam };
}

function softShadow(ox, oy, oz, Lx, Ly, Lz, objs, self) {
  let res = 1;
  for (let k = 0; k < objs.length; k++) {
    const o = objs[k];
    if (!raySphere(ox, oy, oz, Lx, Ly, Lz, o) || RS1 < 0) continue;
    let tt = Math.max(0.02, RS0); const t1 = RS1;
    for (let it = 0; it < 40 && tt < t1; it++) {
      const d = sdObj(o, ox + Lx * tt, oy + Ly * tt, oz + Lz * tt, false);
      if (d < 0.002) return 0;
      res = Math.min(res, 6 * d / tt);
      tt += Math.max(d, 0.03);
    }
  }
  return clamp(res, 0, 1);
}

function shadeGround(px, pz, x, y, bay, Lx, Ly, Lz, objs, cars, t, poolS) {
  const rr = Math.hypot(px, pz), dr = rr - R, adr = Math.abs(dr);
  const ang = Math.atan2(pz, px);
  let base, key, tex = 0;
  if (adr < 2.0) {
    base = P.road; key = 'road';
    tex = (hash(Math.floor(px * 2.5), Math.floor(pz * 2.5), 5) - 0.5) * 0.1;
    if (adr > 1.72 && adr < 1.9) { base = P.line; key = 'line'; }
  } else if (adr < 2.6) {
    const seg = Math.floor(ang * R / 1.6) & 1; base = seg ? P.curbA : P.curbB; key = seg ? 'curbA' : 'curbB';
  } else {
    // tufts: small scattered cells, mostly one tone
    const h = hash(Math.floor(px * 3), Math.floor(pz * 3), 9);
    base = h < 0.1 ? P.grassB : h > 0.93 ? P.grassC : P.grass; key = h < 0.1 ? 'grassB' : h > 0.93 ? 'grassC' : 'grass';
    tex = (hash(Math.floor(px * 1.1), Math.floor(pz * 1.1), 3) - 0.5) * 0.08;
  }
  const sh = softShadow(px, 0.01, pz, Lx, Ly, Lz, objs, null);
  let v = Ly * sh * 0.95 + 0.42 + tex + (bay - 0.5) * 0.14;
  const rp = rampOf(key, base);
  const c = v < 0.5 ? rp[0] : v < 0.86 ? rp[1] : rp[2];
  let r = c[0], g = c[1], b = c[2], er = 0, eg = 0, eb = 0;
  // light pools from cars near the road: red behind braking cars, warm ahead of headlights
  if (adr < 9) {
    for (const o of cars) {
      const ddx = px - o.cx, ddz = pz - o.cz; if (ddx * ddx + ddz * ddz > 100) continue;
      const lx = ddx * o.fx + ddz * o.fz, lz = ddx * o.ox + ddz * o.oz;
      // tail pool
      const bx = lx + 2.2 + 0.4 * poolS, d = Math.hypot(bx * 0.75 / poolS, lz * 1.1 / Math.min(poolS, 1.8));
      const k = (poolS > 1.5 ? Math.max(0, o.tail - 0.22) * 1.25 : o.tail) * Math.max(0, 1 - d / 3.2);
      if (k > 0.02) { const q = Math.floor((k * k) * 5 + bay) / 5, qa = q * (poolS > 1.5 ? 0.85 : 0.55); r = mix(r, 255, qa); g = mix(g, 64, qa); b = mix(b, 36, qa); er += q * (poolS > 1.5 ? 0.6 : 0.35); eg += q * 0.04; }
      // headlight pool
      const hx = lx - 3.6, dh = Math.hypot(hx * 0.5, lz * 1.0);
      const kh = 0.45 * Math.max(0, 1 - dh / 2.0);
      if (kh > 0.02) { const q = Math.floor(kh * 4 + bay) / 4; r = mix(r, 255, q * 0.4); g = mix(g, 230, q * 0.4); b = mix(b, 170, q * 0.4); }
      // count highlight ring
      if (o.hl > 0.01) {
        const dc = Math.hypot(lx * 0.62, lz);
        if (dc > 1.5 && dc < 2.15) { const hq = Math.min(1, o.hl * 1.4); r = mix(r, 255, hq); g = mix(g, 248, hq); b = mix(b, 226, hq); er += o.hl * 0.7; eg += o.hl * 0.66; eb += o.hl * 0.5; }
      }
    }
  }
  return [r, g, b, er, eg, eb];
}

function blur(src, dst, rad) {
  // separable box blur (two passes) of a 3-channel buffer
  const tmpb = new Float32Array(W * H * 3);
  for (let y = 0; y < H; y++) for (let c = 0; c < 3; c++) {
    let acc = 0; const row = y * W;
    for (let x = -rad; x <= rad; x++) acc += src[(row + clamp(x, 0, W - 1)) * 3 + c];
    for (let x = 0; x < W; x++) {
      tmpb[(row + x) * 3 + c] = acc / (2 * rad + 1);
      acc += src[(row + clamp(x + rad + 1, 0, W - 1)) * 3 + c] - src[(row + clamp(x - rad, 0, W - 1)) * 3 + c];
    }
  }
  for (let x = 0; x < W; x++) for (let c = 0; c < 3; c++) {
    let acc = 0;
    for (let y = -rad; y <= rad; y++) acc += tmpb[(clamp(y, 0, H - 1) * W + x) * 3 + c];
    for (let y = 0; y < H; y++) {
      dst[(y * W + x) * 3 + c] = acc / (2 * rad + 1);
      acc += tmpb[(clamp(y + rad + 1, 0, H - 1) * W + x) * 3 + c] - tmpb[(clamp(y - rad, 0, H - 1) * W + x) * 3 + c];
    }
  }
}

module.exports = { renderFrame, W, H, cameraAt };
