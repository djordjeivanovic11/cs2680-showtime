// Deterministic traffic on a ring. Computed once at load (no randomness), so
// every worker gets identical trajectories and any frame is a pure function of t.
const { beat, TOTAL } = require('./beats');

const L = 230;                 // ring length, metres (Sugiyama et al. 2008)
const R = L / (2 * Math.PI);   // 36.6 m
const N = 22;                  // cars (Sugiyama et al. 2008)
const D0 = L / N;              // even spacing
const V0 = 5.0;                // cruise speed (animation is slowed; not labelled)
const W = 5.0;                 // backward speed of the jam pattern
const HZ = 240, DT = 1 / HZ;
const T_END = TOTAL + 1;
const STEPS = Math.ceil(T_END * HZ) + 2;

const T_TAP = beat('tap').start + 1.7;
const T_FULL = beat('stop').start + 1.8;
const T_FIX = beat('fix').start;

const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const wrapS = (x) => { x %= L; if (x < -L / 2) x += L; if (x > L / 2) x -= L; return x; };
const wrap0 = (x) => { x %= L; if (x < 0) x += L; return x; };

function run(heroIdx) {
  const S = new Float64Array(STEPS * N), V = new Float64Array(STEPS * N);
  const s = new Float64Array(N), v = new Float64Array(N);
  for (let i = 0; i < N; i++) { s[i] = 20 - i * D0; v[i] = V0; }
  let c0 = null, jamDepthFix = 1;
  const jamC = new Float64Array(STEPS), jamD = new Float64Array(STEPS);
  for (let k = 0; k < STEPS; k++) {
    const t = k * DT;
    for (let i = 0; i < N; i++) { S[k * N + i] = s[i]; V[k * N + i] = v[i]; }
    // jam field
    if (c0 === null && t >= T_TAP) c0 = s[0] + 1.0;
    let D = 0, c = 0, P = 0;
    if (c0 !== null) {
      c = c0 - W * (t - T_TAP);
      const u = clamp((t - T_TAP) / (T_FULL - T_TAP), 0, 1);
      D = t < T_TAP + 0.5 ? 0.35 * sstep(T_TAP, T_TAP + 0.4, t) : 0.35 + 0.65 * Math.pow(u, 1.3);
      P = 6 * sstep(0.6, 1.0, u);
      if (heroIdx >= 0 && t > T_FIX) {
        const ahead = wrap0(c - s[heroIdx]);
        const f = sstep(6, 34, ahead);
        jamDepthFix = Math.min(jamDepthFix, f);
        D *= jamDepthFix;
      }
    }
    jamC[k] = c; jamD[k] = D;
    const fieldV = (x) => {
      if (D <= 0) return V0;
      const r = wrapS(x - c);
      let g;
      if (Math.abs(r) <= P / 2) g = 1;
      else if (r < 0) g = 1 - sstep(0, 1, (-P / 2 - r) / 9);
      else g = 1 - sstep(0, 1, (r - P / 2) / 16);
      return V0 * (1 - D * g);
    };
    const nv = new Float64Array(N);
    for (let i = 0; i < N; i++) {
      const lead = (i + N - 1) % N;
      const gap = wrap0(s[lead] - s[i]);
      const vsafe = V0 * clamp((gap - 4.7) / (9.0 - 4.7), 0, 1);
      let vt = Math.min(fieldV(s[i]), vsafe);
      vt *= 1 + 0.18 * clamp((gap - D0) / D0, -1, 1) * (D > 0.05 ? 0 : 1);
      if (i === heroIdx && t > T_FIX + 0.6) {
        const gentle = V0 * (1 - 0.45 * sstep(T_FIX + 0.6, T_FIX + 3.6, t) * (1 - sstep(T_FIX + 5.2, T_FIX + 7.5, t)));
        vt = Math.min(vt, gentle);
      }
      let a = (vt - v[i]) / 0.35;
      a = clamp(a, -7, 2.2);
      let vn = Math.max(0, v[i] + a * DT);
      if (gap < 4.3) vn = Math.min(vn, v[lead]);
      nv[i] = vn;
    }
    for (let i = 0; i < N; i++) { v[i] = nv[i]; s[i] += v[i] * DT; }
  }
  return { S, V, jamC, jamD };
}

// pass 1: find which car ends up stopping at T_FULL -> that is the hero
const p1 = run(-1);
let hero = 1, best = 1e9;
{
  const k0 = Math.round((T_FULL - 0.6) * HZ), k1 = Math.round((T_FULL + 1.6) * HZ);
  for (let i = 1; i < N; i++) {
    let mn = 1e9, km = 0;
    for (let k = k0; k < k1; k++) { const vv = p1.V[k * N + i]; if (vv < mn) { mn = vv; km = k; } }
    const score = mn + Math.abs(km / HZ - (T_FULL + 0.6)) * 0.3;
    if (score < best) { best = score; hero = i; }
  }
}
const sim = run(hero);

// acceleration via central difference over +-0.08 s
const ACC = new Float64Array(STEPS * N);
{
  const h = Math.round(0.08 * HZ);
  for (let k = 0; k < STEPS; k++) for (let i = 0; i < N; i++) {
    const a = Math.max(0, k - h), b = Math.min(STEPS - 1, k + h);
    ACC[k * N + i] = (sim.V[b * N + i] - sim.V[a * N + i]) / ((b - a) * DT);
  }
}

function sample(arr, t, i) {
  const x = clamp(t * HZ, 0, STEPS - 1.001);
  const k = Math.floor(x), f = x - k;
  return arr[k * N + i] * (1 - f) + arr[(k + 1) * N + i] * f;
}
function carState(t, i) {
  return { s: sample(sim.S, t, i), v: sample(sim.V, t, i), a: sample(ACC, t, i) };
}
function jamCenter(t) {
  const k = Math.round(clamp(t * HZ, 0, STEPS - 1));
  return { c: sim.jamC[k], d: sim.jamD[k] };
}
function minGap() {
  let mg = 1e9, at = 0;
  for (let k = 0; k < STEPS; k++) for (let i = 0; i < N; i++) {
    const lead = (i + N - 1) % N;
    const g = wrap0(sim.S[k * N + lead] - sim.S[k * N + i]);
    if (g < mg) { mg = g; at = k / HZ; }
  }
  return { mg, at };
}

module.exports = { L, R, N, V0, D0, HERO: hero, T_TAP, T_FULL, carState, jamCenter, minGap, wrap0, wrapS };
