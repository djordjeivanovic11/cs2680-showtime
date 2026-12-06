// Deterministic optimal-velocity traffic model on a 230 m ring with 22 cars.
// Runs identically in every worker; the film reads it through simAt(t).
const { beat, FPS, FRAMES, DURATION } = require('./beats');

const N = 22, L = 230, CARLEN = 4.4;
const R = L / (2 * Math.PI);
const DT = 1 / 240;

function makeV(hc, w, vmax) {
  const th = Math.tanh(hc / w);
  return g => vmax * (Math.tanh((g - hc) / w) + th) / (1 + th);
}

// Sim-time events (seconds of sim time)
const SIM = {
  tap: 4.0,        // hero taps the brake
  tapDur: 1.1,
  tapDecel: 4.0,
  fix: null,       // filled below: when drivers start keeping gaps
  total: 150,
};

function runSim(fixAt) {
  const gu = L / N - CARLEN;               // uniform gap ~6.05 m
  const G0 = 1.6;                           // drivers stop ~1.6 m behind the car ahead
  const Vf = fitV(gu - G0, 8.35, 2.2, 12.0);
  const Vh = g => Vf(Math.max(0, g - G0));    // human: unstable at this density    // human: unstable at this density
  const steps = Math.ceil(SIM.total / DT);
  const s = new Float64Array(N), v = new Float64Array(N);
  const v0 = Vh(gu);
  for (let i = 0; i < N; i++) { s[i] = -i * L / N; v[i] = v0; }
  const rec = Math.round(1 / DT / 60); // record at 60 Hz sim time
  const nrec = Math.floor(steps / rec) + 1;
  const S = new Float64Array(nrec * N), Vv = new Float64Array(nrec * N), A = new Float64Array(nrec * N);
  const stuckCount = new Int32Array(nrec);
  const everStuck = new Uint8Array(N);
  const acc = new Float64Array(N);
  let k = 0;
  for (let n = 0; n <= steps; n++) {
    const tsim = n * DT;
    const fixW = fixAt == null ? 0 : smooth(fixAt, fixAt + 3, tsim);
    for (let i = 0; i < N; i++) {
      const lead = (i + N - 1) % N;
      let gap = s[lead] - s[i] - CARLEN;
      gap = ((gap % L) + L) % L; if (gap > L - CARLEN - 1) gap -= L;
      // fix: drivers react sooner and match the car ahead (full velocity difference)
      const a = 0.7 + 1.8 * fixW, lam = 3.5 * fixW;
      let ai = a * (Vh(gap) - v[i]) + lam * (v[lead] - v[i]);
      // the hero leads by example: holds a calm, steady speed and lets the gap breathe
      const heroW = fixAt == null ? 0 : smooth(fixAt - 1.5, fixAt + 0.5, tsim);
      if (i === 0 && heroW > 0) {
        const calm = 0.5 * (Math.min(6.5, Vh(gap) * 1.3) - v[i]);
        ai = ai * (1 - heroW) + clamp(calm, -1.2, 0.8) * heroW;
      }
      if (i === 0 && tsim >= SIM.tap && tsim < SIM.tap + SIM.tapDur) ai = -SIM.tapDecel;
      // hard safety brake
      if (gap < 1.0 && v[i] > 0) ai = Math.min(ai, -8 * (1.0 - gap) - 2);
      acc[i] = ai;
    }
    if (n % rec === 0 && k < nrec) {
      for (let i = 0; i < N; i++) {
        S[k * N + i] = s[i]; Vv[k * N + i] = v[i]; A[k * N + i] = acc[i];
        if (v[i] < 0.6 && tsim > SIM.tap) everStuck[i] = 1;
      }
      let c = 0; for (let i = 0; i < N; i++) c += everStuck[i];
      stuckCount[k] = c; k++;
    }
    for (let i = 0; i < N; i++) {
      v[i] = Math.max(0, v[i] + acc[i] * DT);
      s[i] += v[i] * DT;
    }
  }
  return { S, V: Vv, A, stuckCount, nrec, v0 };
}

// V(g) with V(gu)=vu and saturation vmax; solve for hc by bisection
function fitV(gu, vu, w, vmax) {
  let lo = -20, hi = 40;
  for (let k = 0; k < 80; k++) { const hc = (lo + hi) / 2; if (makeV(hc, w, vmax)(gu) > vu) lo = hc; else hi = hc; }
  return makeV((lo + hi) / 2, w, vmax);
}

function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
function smooth(a, b, x) { const u = Math.min(1, Math.max(0, (x - a) / (b - a))); return u * u * (3 - 2 * u); }

// Film-time -> sim-time warp through keypoints (monotone cubic).
// Keypoints are tied to beats so the story lines up with the physics.
function buildWarp(keys) {
  const n = keys.length, xs = keys.map(k => k[0]), ys = keys.map(k => k[1]);
  const d = [], m = new Array(n);
  for (let i = 0; i < n - 1; i++) d.push((ys[i + 1] - ys[i]) / (xs[i + 1] - xs[i]));
  m[0] = d[0]; m[n - 1] = d[n - 2];
  for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2;
  for (let i = 0; i < n - 1; i++) {
    if (d[i] === 0) { m[i] = m[i + 1] = 0; continue; }
    const a = m[i] / d[i], b = m[i + 1] / d[i], h = a * a + b * b;
    if (h > 9) { const t = 3 / Math.sqrt(h); m[i] = t * a * d[i]; m[i + 1] = t * b * d[i]; }
  }
  return x => {
    if (x <= xs[0]) return ys[0] + m[0] * (x - xs[0]);
    if (x >= xs[n - 1]) return ys[n - 1] + m[n - 1] * (x - xs[n - 1]);
    let i = 0; while (x > xs[i + 1]) i++;
    const h = xs[i + 1] - xs[i], u = (x - xs[i]) / h;
    const h00 = 2 * u * u * u - 3 * u * u + 1, h10 = u * u * u - 2 * u * u + u, h01 = -2 * u * u * u + 3 * u * u, h11 = u * u * u - u * u;
    return h00 * ys[i] + h10 * h * m[i] + h01 * ys[i + 1] + h11 * h * m[i + 1];
  };
}

// Film keypoints: [film t, sim t]
const tapFilm = beat('tap').start + 0.9;
const KEYS = [
  [0, 0],
  [tapFilm, SIM.tap],
  [beat('stop').start + 1.0, 'firstStop'],
  [beat('caught').start + 1.2, 'heroStop'],
  [beat('fix').start, 'fixSim'],
  [DURATION, 'endSim'],
];

let cache = null;
function build() {
  if (cache) return cache;
  // pass 1: find event times without fix
  const p = runSim(null);
  const tAt = k => k / 60;
  let firstStop = null, heroStop = null;
  for (let k = 0; k < p.nrec; k++) {
    const t = tAt(k); if (t <= SIM.tap) continue;
    for (let i = 0; i < N; i++) if (p.V[k * N + i] < 0.6 && firstStop == null) firstStop = t;
    if (heroStop == null && firstStop != null && p.V[k * N] < 0.6) heroStop = t;
  }
  const keys = KEYS.map(k => [k[0], k[1]]);
  keys[2][1] = firstStop; keys[3][1] = heroStop;
  // after the hero stops, keep a modest pace; fix starts at the fix beat
  const r1 = 1.6;
  keys[4][1] = heroStop + (keys[4][0] - keys[3][0]) * r1;
  keys[5][1] = keys[4][1] + (keys[5][0] - keys[4][0]) * 1.5;
  const fixSim = keys[4][1] + 0.6;
  const sim = runSim(fixSim);
  const warp = buildWarp(keys);
  cache = { ...sim, warp, keys, firstStop, heroStop, fixSim };
  return cache;
}

// state at film time t: arrays of {s, v, a} per car (interpolated)
function simAt(t) {
  const c = build();
  const ts = Math.max(0, c.warp(t));
  const f = ts * 60, k0 = Math.min(c.nrec - 2, Math.floor(f)), u = f - k0;
  const cars = [];
  for (let i = 0; i < N; i++) {
    const a0 = k0 * N + i, a1 = (k0 + 1) * N + i;
    cars.push({
      i,
      s: c.S[a0] + (c.S[a1] - c.S[a0]) * u,
      v: c.V[a0] + (c.V[a1] - c.V[a0]) * u,
      a: c.A[a0] + (c.A[a1] - c.A[a0]) * u,
    });
  }
  // smoothed accel (for pitch): average over +-0.25 s sim
  const sm = (i) => {
    let acc = 0, n = 0;
    for (let d = -15; d <= 15; d += 3) {
      const kk = Math.min(c.nrec - 1, Math.max(0, k0 + d)); acc += c.A[kk * N + i]; n++;
    }
    return acc / n;
  };
  for (const car of cars) car.as = sm(car.i);
  return { cars, tsim: ts, stuck: c.stuckCount[Math.min(c.nrec - 1, Math.round(f))] };
}

module.exports = { simAt, build, N, L, R, CARLEN, SIM };

if (require.main === module) {
  const c = build();
  console.log('v0', c.v0.toFixed(2), 'firstStop', c.firstStop, 'heroStop', c.heroStop, 'fixSim', c.fixSim);
  console.log('keys', c.keys.map(k => k.map(x => x.toFixed(2)).join(':')).join('  '));
  for (let t = 0; t <= DURATION; t += 1) {
    const st = simAt(t);
    const vs = st.cars.map(c => c.v);
    const line = vs.map(v => v < 0.6 ? '#' : v < 4 ? '+' : v < 7 ? '-' : '.').join('');
    console.log(t.toFixed(0).padStart(3), st.tsim.toFixed(1).padStart(6), line, 'stuck', st.stuck, 'hero v', vs[0].toFixed(1), 'min', Math.min(...vs).toFixed(1), 'max', Math.max(...vs).toFixed(1));
  }
}
