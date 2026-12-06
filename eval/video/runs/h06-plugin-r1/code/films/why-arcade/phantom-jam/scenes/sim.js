// The traffic of the phantom-jam film: an optimal-velocity car-following model (Bando et al. 1995, the model family the
// 2008 Nagoya ring test was built to check), integrated once at load with a fixed step. Deterministic: no clocks, no
// randomness; the only disturbance is one scripted light brake. A reconstruction for the picture, not the paper's data.
//
// ring(): 22 cars on a 230 m circle (the paper's numbers), all at ~29 km/h with even gaps; at TAP one driver brakes lightly
// for 0.7 s, and the model grows that into a stop-and-go wave that runs backward.
// highway(): the same model on a longer loop (unrolled into a straight road by the scene), already in stop-and-go.

const { tanh, max, min, floor } = Math;

export const RING_N = 22;
export const RING_L = 230;
export const RING_R = RING_L / (2 * Math.PI);
export const TAP = 3.0;          // sim seconds: the yellow car's light brake
export const TAPPER = 0;         // index of the yellow car (car i follows car i + 1)
const VMAX = 11.4, W = 1.5, A = 1.0;       // free speed 41 km/h; 29 km/h at the ring's even 10.45 m spacing
const V = (h) => (VMAX / 2) * (1 + tanh((h - HMID) / W));
const HMID = 10.45 - 0.45 * W;
let HC = RING_L / RING_N;

function run({ n, L, T, dt = 1 / 120, store = 1 / 60, taps }) {
  HC = L / n;
  const x = new Float64Array(n), v = new Float64Array(n);
  const v0 = V(HC);
  for (let i = 0; i < n; i++) { x[i] = i * HC; v[i] = v0; }
  const frames = floor(T / store) + 1;
  const X = new Float32Array(frames * n), Vs = new Float32Array(frames * n), Ac = new Float32Array(frames * n);
  const acc = new Float64Array(n);
  const per = Math.round(store / dt);
  let f = 0;
  for (let k = 0; f < frames; k++) {
    const t = k * dt;
    for (let i = 0; i < n; i++) {
      let h = x[(i + 1) % n] - x[i]; if (h < 0) h += L;
      let a = A * (V(h) - v[i]);
      for (const tp of taps) if (tp.car === i && t >= tp.at && t < tp.at + tp.dur) a = -tp.decel;
      // never closer than 4.3 m centre to centre (the cars are 3.8 m long)
      const vmax = max(0, (h - 4.3) / 0.6);
      acc[i] = a;
      if (v[i] + a * dt > vmax) acc[i] = (vmax - v[i]) / dt;
    }
    if (k % per === 0) {
      for (let i = 0; i < n; i++) { X[f * n + i] = x[i]; Vs[f * n + i] = v[i]; Ac[f * n + i] = acc[i]; }
      f++;
    }
    for (let i = 0; i < n; i++) { v[i] = max(0, v[i] + acc[i] * dt); x[i] = (x[i] + v[i] * dt) % L; }
  }
  return { n, L, store, frames, X, Vs, Ac };
}

/** The state of sim `S` at sim time t (linear between stored frames): [{ s (m along the loop), v (m/s), a (m/s²) }]. */
export function stateAt(S, t) {
  const u = min(S.frames - 1.001, max(0, t / S.store));
  const f = floor(u), w = u - f, n = S.n;
  const out = new Array(n);
  for (let i = 0; i < n; i++) {
    const a = S.X[f * n + i], b = S.X[(f + 1) * n + i];
    let d = b - a; if (d < -S.L / 2) d += S.L;
    out[i] = { s: (a + d * w) % S.L, v: S.Vs[f * n + i] * (1 - w) + S.Vs[(f + 1) * n + i] * w, a: S.Ac[f * n + i] * (1 - w) + S.Ac[(f + 1) * n + i] * w };
  }
  return out;
}

export const RING = run({ n: RING_N, L: RING_L, T: 150, taps: [{ car: TAPPER, at: TAP, dur: 0.7, decel: 2.2 }] });
export const HIGHWAY = run({ n: 90, L: 90 * 10.45, T: 150, taps: [{ car: 7, at: 2, dur: 0.8, decel: 2.5 }, { car: 52, at: 5, dur: 0.7, decel: 2.2 }] });

/** km/h of car i at sim time t on the ring. */
export const kmh = (t, i = TAPPER) => stateAt(RING, t)[i].v * 3.6;
