// Scene description for time t: camera, cars, static props, hero reaction.
const { BEATS, beat, beatAt, prog } = require('./beats');
const sim = require('./sim');
const { R, N, HERO, carState, jamCenter } = sim;

const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const ease = (x) => { x = clamp(x, 0, 1); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
const lerp = (a, b, t) => a + (b - a) * t;

function hash(n) { let x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }

// --- palette (named roles) ---
const PAL = {
  hero: [226, 70, 44],
  ink: [42, 23, 15],
  shadow: [59, 34, 22],
  paper: [255, 241, 216],
  skyTop: [236, 160, 98],
  skyHor: [255, 214, 158],
  fog: [246, 204, 150],
  road: [112, 88, 74],
  roadLine: [243, 227, 195],
  grass: [184, 158, 82],
  grassDark: [150, 124, 60],
  leaf: [208, 136, 48],
  leaf2: [178, 104, 40],
  trunk: [96, 60, 38],
  glass: [70, 62, 70],
  tire: [46, 36, 32],
  hub: [205, 190, 165],
  pole: [80, 66, 58],
  curbA: [236, 222, 196],
  curbB: [190, 92, 56],
  brake: [255, 40, 24],
  head: [255, 238, 200],
};
const CAR_COLORS = [
  [239, 220, 182], [217, 163, 57], [201, 154, 107], [181, 101, 58], [95, 143, 132],
  [232, 196, 120], [160, 118, 84], [240, 232, 214],
];

// ring helpers
function ringPose(s, lateral = 0) {
  const th = s / R, cs = Math.cos(th), sn = Math.sin(th);
  const r = R + lateral;
  return { x: r * cs, z: r * sn, fx: -sn, fz: cs, ox: cs, oz: sn }; // o = outward
}

// appearance times for the drop-in during lineup (hero is there from frame one)
const LINE = beat('lineup'), COUNT = beat('count');
const order = [];
for (let k = 0; k < N; k++) order.push((HERO + k) % N); // hero, then forward around the ring...
// drop order: going around the ring away from the hero (ahead first)
const appearT = new Float64Array(N);
{
  const t0 = LINE.start + 0.7, t1 = COUNT.start + 0.6;
  for (let k = 0; k < N; k++) {
    const i = (HERO - k + N) % N; // k=0 hero, k=1 car ahead, ...
    appearT[i] = k === 0 ? -10 : t0 + (t1 - t0) * ((k - 1) / (N - 2));
  }
}
function visibleCount(t) {
  let n = 0;
  for (let i = 0; i < N; i++) if (t >= appearT[i] + 0.35) n++;
  return n;
}

// hero hard-stop moment (min speed in the stop beat)
let T_HSTOP = beat('stop').start + 1.4;
{
  let mn = 1e9;
  for (let t = beat('stop').start - 1; t < beat('stop').end; t += 1 / 120) {
    const v = carState(t, HERO).v; if (v < mn) { mn = v; T_HSTOP = t; }
  }
}
// time the hero's speed first drops below 0.6 m/s
let T_HSTOP_IN = T_HSTOP;
for (let t = beat('stop').start - 1; t < T_HSTOP; t += 1 / 240) { if (carState(t, HERO).v < 0.6) { T_HSTOP_IN = t; break; } }

function brakeOf(i, t, st) {
  const fix = beat('fix');
  let b = Math.max(sstep(0.7, 2.6, -st.a), 1 - sstep(0.4, 1.6, st.v));
  if (i === HERO && t > fix.start + 0.3 && t < fix.end) b *= 0.0; // coasting
  if (i === 0) { // the tapper's single blink
    const u = t - sim.T_TAP;
    if (u > -0.15 && u < 0.9) b = Math.max(b, 0.85 * sstep(-0.15, 0.05, u) * (1 - sstep(0.6, 0.9, u)));
  }
  return b;
}

function heroFace(t) {
  // openness of eyelids 0 closed .. 1 wide; pupil scale; look offsets
  let open = 0.78, pupil = 1.0, lookY = 0, happy = 0;
  const stop = beat('stop');
  const ts = T_HSTOP_IN;
  // surprised wide eyes at the hard stop, then grumpy half-lid
  const wide = sstep(ts - 0.5, ts - 0.2, t) * (1 - sstep(ts + 1.4, ts + 1.9, t));
  const grump = sstep(ts + 1.4, ts + 1.9, t) * (1 - sstep(stop.end + 2, stop.end + 3, t));
  open = lerp(open, 1.0, wide);
  pupil = lerp(1.0, 0.62, wide);
  open = lerp(open, 0.42, grump);
  // focused calm during fix
  const fix = beat('fix');
  const calm = sstep(fix.start, fix.start + 0.8, t);
  open = lerp(open, 0.6, calm * (1 - sstep(fix.end - 0.5, fix.end, t)));
  const end = beat('flow');
  happy = sstep(end.start + 1, end.start + 2, t);
  // blinks (deterministic times)
  const blinks = [2.1, 6.5, 13.3, 17.6, 31.0, 47.0, 52.4, 56.6, 58.2];
  for (const bt of blinks) { const d = Math.abs(t - bt); if (d < 0.09) open *= d / 0.09; }
  // look up a little at the jam ahead in tap/chain
  lookY = 0;
  return { open, pupil, lookY, happy };
}

// hero hop at the hard stop: squash then little bounce
function heroHop(t) {
  const u = t - T_HSTOP_IN;
  if (u < -0.05 || u > 1.2) return { y: 0, sq: 1 };
  const y = u > 0.1 && u < 0.55 ? 0.22 * Math.sin(((u - 0.1) / 0.45) * Math.PI) : 0;
  let sq = 1;
  if (u < 0.1) sq = 1 - 0.18 * sstep(-0.05, 0.1, u);
  else if (u < 0.55) sq = 1 + 0.08 * Math.sin(((u - 0.1) / 0.45) * Math.PI);
  else sq = 1 - 0.1 * Math.exp(-(u - 0.55) * 8) * Math.cos((u - 0.55) * 30);
  return { y, sq };
}

function carList(t) {
  const cars = [];
  for (let i = 0; i < N; i++) {
    const at = appearT[i];
    if (t < at) continue;
    const st = carState(t, i);
    const p = ringPose(st.s);
    // drop-in: fall from 7 m, land with squash
    let y = 0, sq = 1;
    const u = (t - at) / 0.35;
    if (u < 1) y = 7 * (1 - u * u);
    else { const w = (t - at - 0.35); sq = 1 - 0.22 * Math.exp(-w * 9) * Math.cos(w * 26); }
    let pitch = clamp(-st.a * 0.022, -0.09, 0.07); // nose dips when braking
    let face = null;
    if (i === HERO) {
      const hop = heroHop(t); y += hop.y; sq *= hop.sq; face = heroFace(t);
    }
    const col = i === HERO ? PAL.hero : CAR_COLORS[Math.floor(hash(i * 7.3 + 1) * CAR_COLORS.length)];
    cars.push({
      i, x: p.x, y, z: p.z, fx: p.fx, fz: p.fz, pitch, sq, roll: st.s / 0.36,
      brake: brakeOf(i, t, st), col, face, hero: i === HERO,
      v: st.v, a: st.a, s: st.s,
    });
  }
  return cars;
}

// static props
const TREES = [];
{
  let k = 0;
  // inner island
  for (let n = 0; n < 10; n++) {
    const ang = hash(n * 3.1 + 2) * Math.PI * 2, rr = 5 + hash(n * 5.7 + 9) * 21;
    TREES.push({ x: Math.cos(ang) * rr, z: Math.sin(ang) * rr, s: 0.85 + hash(n * 1.9) * 0.6, k: k++ });
  }
  // outer belt
  for (let n = 0; n < 34; n++) {
    const ang = (n / 34) * Math.PI * 2 + hash(n * 2.3) * 0.12, rr = 52 + hash(n * 8.1 + 4) * 26;
    TREES.push({ x: Math.cos(ang) * rr, z: Math.sin(ang) * rr, s: 0.9 + hash(n * 4.4) * 0.7, k: k++ });
  }
}
const LAMPS = [];
const LAMP_OFF = (() => { // keep lamps out of the hero's stop and end close-ups
  const avoid = [carState(T_HSTOP, HERO).s / R, carState(beat('end').start + 2, HERO).s / R, carState(1, HERO).s / R];
  let best = 0, bestScore = -1;
  for (let k = 0; k < 60; k++) {
    const off = (k / 60) * (Math.PI / 3);
    let score = 1e9;
    for (let n = 0; n < 6; n++) for (const a of avoid) {
      let d = Math.abs(((off + (n / 6) * Math.PI * 2 - a) % (2 * Math.PI) + 3 * Math.PI) % (2 * Math.PI) - Math.PI);
      score = Math.min(score, d);
    }
    if (score > bestScore) { bestScore = score; best = off; }
  }
  return best;
})();
for (let n = 0; n < 6; n++) {
  const ang = (n / 6) * Math.PI * 2 + LAMP_OFF;
  LAMPS.push({ x: Math.cos(ang) * (R - 5.9), z: Math.sin(ang) * (R - 5.9), ox: Math.cos(ang), oz: Math.sin(ang) });
}

// ---------- cameras ----------
function heroPose(t) { const st = carState(t, HERO); return ringPose(st.s); }
function chaseCam(p, back, side, up, ahead, fov, lookUp = 0.8) {
  return {
    px: p.x - p.fx * back + p.ox * side, py: up, pz: p.z - p.fz * back + p.oz * side,
    tx: p.x + p.fx * ahead, ty: lookUp, tz: p.z + p.fz * ahead, fov,
  };
}
function orbitCam(az, elev, dist, fov, tx = 0, tz = 0) {
  return {
    px: tx + Math.cos(az) * Math.cos(elev) * dist, py: Math.sin(elev) * dist,
    pz: tz + Math.sin(az) * Math.cos(elev) * dist, tx, ty: 0, tz, fov,
  };
}
function heroAz(t) { return carState(t, HERO).s / R; }

const CAMS = {
  hook: (t) => {
    const u = prog('hook', t);
    // slow arc from the outer side round to behind the hero
    return chaseCam(heroPose(t), lerp(5.5, 7.5, ease(u)), lerp(5.2, 1.4, ease(u)), lerp(2.0, 2.6, u), 2.2, 50, 0.9);
  },
  lineup: (t) => {
    const u = ease(prog('lineup', t) * 1.05);
    const az = heroAz(beat('lineup').start) + 0.25 + 0.15 * u;
    const ov = orbitCam(az, lerp(0.45, 0.95, u), lerp(60, 150, u), 55);
    return ov;
  },
  count: (t) => {
    const u = prog('count', t);
    return orbitCam(heroAz(beat('lineup').start) + 0.4 + 0.18 * u, 0.95, 150, 55);
  },
  cruise: (t) => {
    const p = heroPose(t);
    const u = prog('cruise', t);
    // high behind the hero, looking down the line: the even spacing reads in depth
    return chaseCam(p, lerp(13, 11, u), 5, lerp(10, 8.5, u), 16, 50, 0);
  },
  tap: (t) => {
    const st = carState(t, 0); const p = ringPose(st.s);
    const u = ease(prog('tap', t));
    return chaseCam(p, lerp(9, 6, u), lerp(6, 4.2, u), lerp(4.6, 3.2, u), 1.5, 48, 0.7);
  },
  chain: (t) => {
    // ride just outside the road, behind the wave, looking forward along the line of cars
    const jc = jamCenter(t);
    const p = ringPose(jc.c - 24, 6.5);
    const q = ringPose(jc.c - 3);
    return { px: p.x, py: 3.4, pz: p.z, tx: q.x, ty: 0.3, tz: q.z, fov: 50 };
  },
  stop: (t) => {
    const p = heroPose(t);
    const u = prog('stop', t);
    const dd = lerp(7.6, 6.4, ease(u));
    return {
      px: p.x + p.fx * dd + p.ox * 6.2, py: 2.3, pz: p.z + p.fz * dd + p.oz * 6.2,
      tx: p.x - p.fx * 0.2, ty: 0.85, tz: p.z - p.fz * 0.2, fov: 40,
    };
  },
  wave: (t) => {
    const u = prog('wave', t);
    const jc = jamCenter(t);
    return orbitCam(jc.c / R + 0.9 - 0.1 * u, 1.25, 150, 55);
  },
  name: (t) => {
    const u = prog('name', t);
    const jc = jamCenter(beat('name').start);
    return orbitCam(jc.c / R + 0.8 - 0.25 * u, lerp(1.25, 1.05, ease(u)), lerp(150, 140, u), 55);
  },
  why: (t) => {
    const jc = jamCenter(t);
    const p = ringPose(jc.c - 13);
    const q = ringPose(jc.c - 7);
    return {
      px: p.x + p.ox * 7.5 - p.fx * 6, py: 1.8, pz: p.z + p.oz * 7.5 - p.fz * 6,
      tx: q.x, ty: 0.9, tz: q.z, fov: 46,
    };
  },
  fix: (t) => {
    const p = heroPose(t);
    return chaseCam(p, 10, 3.0, 6.2, 12, 54, 0.3);
  },
  flow: (t) => {
    const u = prog('flow', t);
    return orbitCam(heroAz(t) + 0.5, lerp(0.75, 1.0, ease(u)), lerp(90, 150, ease(u)), 55);
  },
  end: (t) => {
    const p = heroPose(t);
    const u = prog('end', t);
    return {
      px: p.x + p.fx * lerp(6.0, 8.5, ease(u)) + p.ox * lerp(3.2, 4.5, u), py: lerp(1.7, 2.6, u),
      pz: p.z + p.fz * lerp(6.0, 8.5, ease(u)) + p.oz * lerp(3.2, 4.5, u),
      tx: p.x - p.fx * 0.4, ty: 0.85, tz: p.z - p.fz * 0.4, fov: 44,
    };
  },
};
const TRANS = { hook: 0, lineup: 3.8, count: 1.2, cruise: 1.6, tap: 1.4, chain: 1.6, stop: 1.2, wave: 2.0, name: 0, why: 1.4, fix: 1.6, flow: 2.4, end: 1.6 };

function camAt(t) {
  const b = beatAt(t);
  const cur = CAMS[b.name](t);
  const idx = BEATS.indexOf(b);
  const td = TRANS[b.name];
  if (idx > 0 && td > 0 && t - b.start < td) {
    const prev = CAMS[BEATS[idx - 1].name](t);
    const k = ease((t - b.start) / td);
    const o = {};
    for (const key of Object.keys(cur)) o[key] = lerp(prev[key], cur[key], k);
    return o;
  }
  return cur;
}

function sceneAt(t) {
  const cam = camAt(t);
  // gentle handheld drift so the camera is never frozen
  cam.px += Math.sin(t * 0.7) * 0.06; cam.py += Math.sin(t * 0.9 + 1) * 0.04;
  const cars = carList(t);
  const jc = jamCenter(t);
  const show = sstep(beat('wave').start + 0.6, beat('wave').start + 1.6, t) * (1 - sstep(beat('name').end - 0.8, beat('name').end, t));
  return { t, cam, cars, trees: TREES, lamps: LAMPS, jam: { c: jc.c, d: jc.d, show } };
}

module.exports = { sceneAt, PAL, R, HERO, visibleCount, T_HSTOP_IN, ringPose, hash, clamp, sstep, ease, lerp };
