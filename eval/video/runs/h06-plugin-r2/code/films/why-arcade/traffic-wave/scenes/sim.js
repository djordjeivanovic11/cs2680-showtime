// The traffic model behind every moving car (film code, deterministic: computed once at import with a fixed step, no randomness).
// An optimal-velocity model (Bando, Hasebe, Nakayama, Shibata, Sugiyama 1995, the family the 2008 experiment tested) on a ring:
// 22 cars, 230 m round (ledger L1, L2). Each driver accelerates toward the speed that suits the gap ahead: dv/dt = A (V(gap) - v).
// Tuned: steady flow about 29 km/h, free cars about 40 km/h, the jam drifts backward about 22 km/h (ledger L3, L7, L8).
// Sim time s: for s <= 0 every car cruises evenly; at s = TAP one driver (car 0) brakes gently for two seconds (29 to 15 km/h);
// the first full stop comes about 7 s later, and one jam forms.
export const N = 22, RING = 230, CAR_LEN = 4.2;
const VM = 11.2, HC = 5.7, WD = 1.2, A = 1.9;
export const TAP = 1.0, TAP_LEN = 2.0, TAP_DECEL = 2.0;
const V = (h) => Math.max(0, (VM / 2) * (Math.tanh((h - HC) / WD) + Math.tanh(HC / WD)));
export const V_CRUISE = V(RING / N - CAR_LEN);           // m/s, about 8.0 (29 km/h)

const HZ = 60, SUB = 4, T_END = 120;
const NS = T_END * HZ + 1;
const X = new Float64Array(NS * N), VV = new Float32Array(NS * N), AC = new Float32Array(NS * N);
(() => {
  const x = new Float64Array(N), v = new Float64Array(N), acc = new Float64Array(N);
  for (let i = 0; i < N; i++) { x[i] = (i * RING) / N; v[i] = V_CRUISE; }
  let unwrapped = Float64Array.from(x);
  const dt = 1 / (HZ * SUB);
  for (let k = 0; k < NS; k++) {
    for (let i = 0; i < N; i++) { X[k * N + i] = unwrapped[i]; VV[k * N + i] = v[i]; }
    const accSum = new Float64Array(N);
    for (let s = 0; s < SUB; s++) {
      const t = k / HZ + s * dt;
      for (let i = 0; i < N; i++) {
        const j = (i + 1) % N;
        let gap = unwrapped[j] - unwrapped[i]; if (j === 0) gap += RING; gap -= CAR_LEN;
        let a = A * (V(gap) - v[i]);
        if (i === 0 && t > TAP && t < TAP + TAP_LEN) a = Math.min(a, -TAP_DECEL);
        if (gap < 0.8) a = Math.min(a, -8);
        acc[i] = a;
      }
      for (let i = 0; i < N; i++) { const nv = Math.max(0, v[i] + acc[i] * dt); accSum[i] += (nv - v[i]) / dt; v[i] = nv; unwrapped[i] += v[i] * dt; }
    }
    for (let i = 0; i < N; i++) AC[k * N + i] = accSum[i] / SUB;
  }
})();

/** Car i at sim time s: { d (metres travelled along the ring, unwrapped; position on ring = d mod RING), v (m/s), a (m/s^2), brake 0-1 }. */
export function carAt(i, s) {
  if (s <= 0) return { d: (i * RING) / N + V_CRUISE * s, v: V_CRUISE, a: 0, brake: 0 };
  const f = Math.min(s * HZ, NS - 1.001), k = Math.floor(f), u = f - k;
  const o0 = k * N + i, o1 = o0 + N;
  const d = X[o0] + (X[o1] - X[o0]) * u, v = VV[o0] + (VV[o1] - VV[o0]) * u, a = AC[o0] + (AC[o1] - AC[o0]) * u;
  // brake lamps: on while slowing harder than an easy lift-off, and held while stopped
  const brake = Math.max(smooth(-0.35, -1.0, a), v < 0.6 ? 1 : 0);
  return { d, v, a, brake };
}
function smooth(a, b, x) { const u = Math.min(1, Math.max(0, (x - a) / (b - a))); return u * u * (3 - 2 * u); }
/** All cars at sim time s. */
export const carsAt = (s) => Array.from({ length: N }, (_, i) => carAt(i, s));
/** The middle of the biggest run of slow cars (metres round the ring, 0-230), or null if nobody is slow. */
export function jamCentre(s) {
  const cs = carsAt(s), slow = cs.map((c) => c.v < 2.5);
  if (!slow.some(Boolean)) return null;
  let best = null, bestN = 0;
  for (let i = 0; i < N; i++) {
    if (!slow[i] || slow[(i + 1) % N]) continue;          // i is the front of a run (its leader is moving)
    let n = 0, j = i; while (slow[j] && n < N) { n++; j = (j + N - 1) % N; }
    if (n > bestN) { bestN = n; best = [i, (j + 1) % N]; }
  }
  if (!best) return ((cs[0].d % RING) + RING) % RING;
  const front = cs[best[0]].d; let back = cs[best[1]].d; while (back > front) back -= RING;
  const m = (front + back) / 2; return ((m % RING) + RING) % RING;
}
