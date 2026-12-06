// Sound for "why does a boomerang come back?": effects only, synthesised here (no music, no narrator, no paid service;
// the owner's brief). Deterministic: seeded noise, no clocks. Writes audio/sfx-pre.wav, then masters it to audio/mix.wav
// at -14 LUFS, true peak under -1 dBTP (the shared two-pass helper).
//   node films/why-arcade/boomerang-return/audio/make-sfx.mjs
// Layers: the boomerang's whup-whup (amplitude-modulated band noise at the spin rate, louder as it nears the camera), a
// whoosh at every throw, a clap at every catch, the stick's tumble and thud and a lone cricket while the kid waits (the
// gag), soft ticks on plate changes, the square's click at 0.3 s, a rising tone while the record counts up and a thunk
// and chime as it lands, a low swell at the two turns, and a light breeze bed under all of it.
import path from "node:path";
import { fileURLToPath } from "node:url";
import { writeWavF32, master, measure, SR } from "../../../../skills/score-and-sfx/scripts/mix.mjs";
import { planOf } from "../../../../toolkits/pixel-space/runtime/shortplan.js";
import short from "../short.js";

const here = path.dirname(fileURLToPath(import.meta.url));
const plan = planOf(short);
const D = plan.duration;
const N = Math.ceil(D * SR);
const L = new Float32Array(N), R = new Float32Array(N);
const S = (id) => plan.beats.find((b) => b.id === id).start;

// seeded noise
let seed = 1234567;
const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296 * 2 - 1; };
const noiseBuf = new Float32Array(SR * 4); for (let i = 0; i < noiseBuf.length; i++) noiseBuf[i] = rnd();
const nz = (i) => noiseBuf[i % noiseBuf.length];

/** one-pole low/high pass helpers over a generated mono array */
function lowpass(x, fc) { const a = Math.exp(-2 * Math.PI * fc / SR); let y = 0; for (let i = 0; i < x.length; i++) { y = (1 - a) * x[i] + a * y; x[i] = y; } return x; }
function highpass(x, fc) { const a = Math.exp(-2 * Math.PI * fc / SR); let y = 0, px = 0; for (let i = 0; i < x.length; i++) { y = a * (y + x[i] - px); px = x[i]; x[i] = y; } return x; }
function band(x, lo, hi) { return lowpass(highpass(x, lo), hi); }
function put(x, t0, gain = 1, pan = 0) {
  const i0 = Math.round(t0 * SR), gl = gain * Math.cos((pan + 1) * Math.PI / 4) * Math.SQRT2, gr = gain * Math.sin((pan + 1) * Math.PI / 4) * Math.SQRT2;
  for (let i = 0; i < x.length; i++) { const j = i0 + i; if (j < 0 || j >= N) continue; L[j] += x[i] * gl; R[j] += x[i] * gr; }
}
const env = (n, a, d) => { const e = new Float32Array(n); const na = Math.max(1, Math.round(a * SR)); for (let i = 0; i < n; i++) e[i] = i < na ? i / na : Math.exp(-(i - na) / (d * SR)); return e; };

// ---- elements
function whoosh(dur = 0.45, lo = 300, hi = 2500, off = 0) {
  const n = Math.round(dur * SR); const x = new Float32Array(n);
  for (let i = 0; i < n; i++) { const u = i / n; x[i] = nz(i + off) * Math.sin(Math.PI * u) ** 2; }
  return band(x, lo, hi);
}
function clap(off = 0) {
  const n = Math.round(0.18 * SR); const x = new Float32Array(n); const e = env(n, 0.002, 0.03);
  for (let i = 0; i < n; i++) x[i] = nz(i + 7000 + off) * e[i];
  band(x, 700, 5000);
  // a woody knock under it: the boomerang meeting the hands
  for (let i = 0; i < n; i++) x[i] += Math.sin(2 * Math.PI * 190 * i / SR) * Math.exp(-i / (0.04 * SR)) * 0.6;
  return x;
}
function thud(f = 90, dur = 0.25) { const n = Math.round(dur * SR); const x = new Float32Array(n); for (let i = 0; i < n; i++) { const fr = f * (1 + 1.5 * Math.exp(-i / (0.02 * SR))); x[i] = Math.sin(2 * Math.PI * fr * i / SR) * Math.exp(-i / (0.07 * SR)); } return x; }
function tick(f = 2400) { const n = Math.round(0.05 * SR); const x = new Float32Array(n); for (let i = 0; i < n; i++) x[i] = Math.sin(2 * Math.PI * f * i / SR) * Math.exp(-i / (0.008 * SR)); return x; }
function chime(f = 880, dur = 1.2) { const n = Math.round(dur * SR); const x = new Float32Array(n); for (let i = 0; i < n; i++) { const t = i / SR; x[i] = (Math.sin(2 * Math.PI * f * t) + 0.5 * Math.sin(2 * Math.PI * f * 2.01 * t) + 0.25 * Math.sin(2 * Math.PI * f * 3.02 * t)) * Math.exp(-t / 0.35) * Math.min(1, t / 0.004); } return x; }
function cricket(dur = 1.0) {
  const n = Math.round(dur * SR); const x = new Float32Array(n);
  for (let i = 0; i < n; i++) { const t = i / SR; const chirp = (t % 0.42) < 0.12 ? 1 : 0; const pulse = 0.5 + 0.5 * Math.sin(2 * Math.PI * 45 * t); x[i] = chirp * pulse * Math.sin(2 * Math.PI * 4300 * t) * 0.6; }
  return x;
}
function swell(dur = 1.6, f = 55) { const n = Math.round(dur * SR); const x = new Float32Array(n); for (let i = 0; i < n; i++) { const u = i / n; x[i] = (Math.sin(2 * Math.PI * f * i / SR) + 0.4 * Math.sin(2 * Math.PI * f * 1.5 * i / SR)) * Math.sin(Math.PI * u) ** 1.5; } return x; }
function riser(dur, f0, f1) { const n = Math.round(dur * SR); const x = new Float32Array(n); let ph = 0; for (let i = 0; i < n; i++) { const u = i / n; const f = f0 * (f1 / f0) ** (1 - (1 - u) ** 3); ph += 2 * Math.PI * f / SR; x[i] = (Math.sin(ph) * 0.6 + nz(i + 31000) * 0.15) * u ** 0.7; } return x; }
/** the whirr: band noise gated at the spin rate; loud(t) 0-1 gives the level over the span */
function whirr(t0, t1, { rate = 7, loud = () => 1, lo = 350, hi = 1800, pan = () => 0, gain = 0.5 } = {}) {
  const n = Math.round((t1 - t0) * SR); const x = new Float32Array(n);
  for (let i = 0; i < n; i++) x[i] = nz(i * 3 + 12345);
  band(x, lo, hi);
  const out = new Float32Array(n); let ph = 0;
  for (let i = 0; i < n; i++) {
    const t = t0 + i / SR; ph += 2 * Math.PI * (typeof rate === "function" ? rate(t) : rate) / SR;
    const am = 0.25 + 0.75 * Math.max(0, Math.sin(ph)) ** 3;
    out[i] = x[i] * am * loud(t);
  }
  const i0 = Math.round(t0 * SR);
  for (let i = 0; i < n; i++) { const j = i0 + i; if (j >= N) break; const p = pan(t0 + i / SR); L[j] += out[i] * gain * (1 - p) ; R[j] += out[i] * gain * (1 + p); }
}
const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const seg = (t, a, b) => clamp01((t - a) / (b - a));

// ---- the bed: a light breeze, always there (so the film is never silent and the loop seam is smooth)
{ const x = new Float32Array(N); for (let i = 0; i < N; i++) x[i] = nz(i * 7 + 99); band(x, 120, 700); for (let i = 0; i < N; i++) { const t = i / SR; const g = 0.05 * (0.8 + 0.2 * Math.sin(t * 0.7)); L[i] += x[i] * g; R[i] += x[(i + 2400) % N] * g; } }

// ---- b1: the boomerang coming back to the kid (loud as it passes the camera, then into the hands); catch at 3.4 s
whirr(0, 3.45, { rate: 7, loud: (t) => 0.55 + 0.45 * Math.sin(Math.PI * seg(t, 0, 3.4)), pan: (t) => -0.3 + 0.4 * seg(t, 0, 3.4) });
put(clap(), 3.4, 0.9);
// the square's click at 0.3 s
put(tick(3200), 0.3, 0.35);

// ---- b2: the stick: whoosh, tumble, thud far off, then a lone cricket while the kid waits
const b2 = S("b2");
put(whoosh(0.5, 400, 3000, 500), b2 + 1.0, 0.7);
whirr(b2 + 1.15, b2 + 2.55, { rate: 12, loud: (t) => 1 - seg(t, b2 + 1.15, b2 + 2.55), lo: 200, hi: 1200, gain: 0.35 });
put(thud(70, 0.3), b2 + 2.55, 0.25);
put(cricket(1.0), b2 + 2.5, 0.12, 0.4);

// ---- b3: throw, round the circle, catch
const b3 = S("b3");
put(whoosh(0.4, 350, 2800, 900), b3 + 0.8, 0.7);
whirr(b3 + 0.9, b3 + 4.05, { rate: 7, loud: (t) => 0.35 + 0.35 * Math.cos(Math.PI * 2 * seg(t, b3 + 0.9, b3 + 4.05)) + 0.2, pan: (t) => -0.6 * Math.sin(Math.PI * 2 * seg(t, b3 + 0.9, b3 + 4.05)) });
put(clap(300), b3 + 4.0, 0.8);

// ---- b4: turn 1, slow motion: a low swell and a slowed, deep whirr
const b4 = S("b4");
put(swell(2.2, 55), b4, 0.45);
put(whoosh(0.9, 120, 800, 1700), b4 + 1.0, 0.6);
whirr(b4 + 1.4, b4 + 4.0, { rate: 2.2, loud: (t) => 0.9 - 0.3 * seg(t, b4 + 1.4, b4 + 4.0), lo: 120, hi: 700, gain: 0.55 });

// ---- b5-b8: the boomerang held in the air: rushing air, slow whup
const b5 = S("b5"), b9 = S("b9");
{ const t0 = b5, t1 = b9; const n = Math.round((t1 - t0) * SR); const x = new Float32Array(n); for (let i = 0; i < n; i++) x[i] = nz(i * 5 + 4321); band(x, 300, 2200);
  for (let i = 0; i < n; i++) { const t = t0 + i / SR; const g = 0.09 * Math.min(1, (t - t0) / 0.3) * Math.min(1, (t1 - t) / 0.3); x[i] *= g; } put(x, t0, 1); }
whirr(S("b6"), b9, { rate: 2.1, loud: () => 0.5, lo: 250, hi: 1100, gain: 0.3 });
// the arrows growing: soft rising ticks
put(tick(1800), S("b6") + 0.3, 0.25); put(tick(2200), S("b6") + 1.3, 0.3);
put(tick(2000), S("b7") + 1.3, 0.3);
// b8, the turn: the ghost tips (a falling tone), then the real one turns (a swell)
put(riser(1.3, 600, 300), S("b8") + 0.2, 0.18);
put(swell(2.4, 62), S("b8") + 2.0, 0.45);

// ---- b9: round the circle and home
whirr(b9, b9 + 3.6, { rate: 7, loud: (t) => 0.5 + 0.2 * Math.sin(Math.PI * seg(t, b9, b9 + 3.6)), pan: (t) => -0.5 * Math.sin(Math.PI * 2 * seg(t, b9, b9 + 3.6)) });
put(clap(600), b9 + 3.55, 0.8);

// ---- b10: a gentle throw, then a hard one round the same circle (faster whirr, higher)
const b10 = S("b10");
put(whoosh(0.35, 300, 2200, 1100), b10 + 0.5, 0.5);
whirr(b10 + 0.6, b10 + 2.4, { rate: 5, loud: () => 0.5, gain: 0.45 });
put(clap(900), b10 + 2.4, 0.7);
put(whoosh(0.3, 500, 4000, 1300), b10 + 2.5, 0.85);
whirr(b10 + 2.6, b10 + 3.7, { rate: 12, loud: () => 0.65, lo: 500, hi: 2600, gain: 0.5 });
put(clap(1200), b10 + 3.7, 0.85);

// ---- b11: the record: a big throw, a riser while the meter counts, a thunk and a chime when it lands (the square's hop)
const b11 = S("b11");
put(whoosh(0.6, 250, 3500, 1500), b11 + 0.55, 0.9);
whirr(b11 + 0.7, b11 + 2.6, { rate: 8, loud: (t) => 1 - seg(t, b11 + 0.7, b11 + 2.6), gain: 0.45 });
put(riser(2.6, 220, 660), b11 + 0.7, 0.16);
const pay = plan.events.payoff;
put(thud(60, 0.45), pay, 0.75);
put(chime(660, 1.6), pay + 0.1, 0.22);
put(chime(990, 1.4), pay + 0.12, 0.12);
// b12: wind high over the field
{ const t0 = S("b12"), t1 = S("b13"); const n = Math.round((t1 - t0) * SR); const x = new Float32Array(n); for (let i = 0; i < n; i++) x[i] = nz(i * 11 + 777); band(x, 200, 900);
  for (let i = 0; i < n; i++) { const t = t0 + i / SR; x[i] *= 0.12 * Math.min(1, (t - t0) / 0.4) * Math.min(1, (t1 - t) / 0.4); } put(x, t0, 1); }

// ---- b13: the last throw, out and round, swelling back into frame one (the loop)
const b13 = S("b13");
put(whoosh(0.4, 350, 2800, 2100), b13 + 0.5, 0.7);
whirr(b13 + 0.6, D, { rate: 7, loud: (t) => 0.35 + 0.2 * seg(t, b13 + 0.6, S("b14")) + 0.0, pan: (t) => -0.3 * seg(t, b13 + 0.6, D), gain: 0.5 });

// ---- plate ticks on beat changes (b2..b13)
for (const b of plan.beats.slice(1, -1)) if (b.plate && b.plate.length) put(tick(2600), b.start + 0.05, 0.12);

// ---- master
const pre = path.join(here, "sfx-pre.wav"), out = path.join(here, "mix.wav");
let pk = 0; for (let i = 0; i < N; i++) pk = Math.max(pk, Math.abs(L[i]), Math.abs(R[i]));
const g = 0.5 / pk; for (let i = 0; i < N; i++) { L[i] *= g; R[i] *= g; }
writeWavF32(pre, { L, R }, SR);
await master(pre, out, { lufs: -14, true_peak: -1.5 });
console.log("mix:", out, await measure(out));
