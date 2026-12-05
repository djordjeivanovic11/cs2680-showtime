#!/usr/bin/env node
// Compose a film's music in code: a deterministic synth score cut to the film's beat sheet.
//
//   node skills/score-and-sfx/scripts/compose.mjs <film> [--cue m01]
//
// For every music cue in audio/sound.json with "engine": "code", reads its "compose" spec (or the
// sound file's top-level "compose") and audio/timing.json (bpm, beats), and writes
// audio/music/<id>.wav plus a sidecar .json whose key sound.mjs checks (state "cached").
//
// The score: drums, sub bass, a detuned pad, a plucked arpeggio and a lead melody built from the
// chord tones, with energy sections that rise into the payoff, a soft accent on every beat-sheet beat
// (each new plate), risers before a lift, sidechain pumping, ping-pong delay and a small reverb.
// Pure function of (spec, timing): seeded rng only, no clocks. Costs nothing, licence is ours.
//
// Per-film variety (Why Arcade shorts): `style` picks an instrument set, and any style field can be overridden in the spec:
//   STYLES: arcade (the original: square lead, pulse arp, full drums) | marimba (marimba arp and lead, soft hats, warm pad) |
//           pluck (plucked strings, tick percussion, no snare) | glass (bell lead, sine arp, light kick) | dark (saw bass, low pulse arp, heavy kick)
//   fields: arpWave "pulse"|"marimba"|"pluck"|"sine", leadWave "pulse"|"bell"|"marimba"|"pluck", bassWave, padWave, drums "full"|"soft"|"tick"|"none",
//           arpOct, swing (0-0.3), tempo comes from timing.json's bpm (the film's own).
// compose spec (all optional):
//   { "seed": 1, "key": "D", "mode": "major", "progression": ["I","V","vi","IV"],
//     "sections": [{ "from": "b1", "energy": 1 }, { "from": "b8", "energy": 3 }, ...],
//     "accents": true, "swing": 0, "lead": "square" | "bell", "level": -1 }
// energy 0 pad only · 1 + bass, soft arp · 2 + kick, hats, full arp · 3 + snare, lead · 4 + lead octave, crash, brighter

import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { rng as makeRng } from "../../../toolkits/pixel-space/runtime/rng.js";

const SR = 48000;
const NOTE = { C: 0, "C#": 1, Db: 1, D: 2, "D#": 3, Eb: 3, E: 4, F: 5, "F#": 6, Gb: 6, G: 7, "G#": 8, Ab: 8, A: 9, "A#": 10, Bb: 10, B: 11 };
const MODES = { major: [0, 2, 4, 5, 7, 9, 11], minor: [0, 2, 3, 5, 7, 8, 10], dorian: [0, 2, 3, 5, 7, 9, 10], lydian: [0, 2, 4, 6, 7, 9, 11] };
const ROMAN = { i: 0, ii: 1, iii: 2, iv: 3, v: 4, vi: 5, vii: 6 };
const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);

export const sha = (o) => crypto.createHash("sha256").update(JSON.stringify(o)).digest("hex").slice(0, 16);

// ---------- oscillators (polyBLEP where it matters) ----------
function blep(t, dt) {
  if (t < dt) { t /= dt; return t + t - t * t - 1; }
  if (t > 1 - dt) { t = (t - 1) / dt; return t * t + t + t + 1; }
  return 0;
}
const osc = {
  sine: (p) => Math.sin(2 * Math.PI * p),
  tri: (p) => 1 - 4 * Math.abs(p - 0.5),
  saw: (p, dt) => 2 * p - 1 - blep(p, dt),
  pulse: (p, dt, duty = 0.5) => {
    let v = p < duty ? 1 : -1;
    v += blep(p, dt);
    v -= blep((p + 1 - duty) % 1, dt);
    return v;
  },
};

function env(t, len, a, d, s, r) {
  if (t < 0) return 0;
  if (t < a) return t / a;
  if (t < a + d) return 1 - (1 - s) * ((t - a) / d);
  if (t < len) return s;
  const u = (t - len) / r;
  return u >= 1 ? 0 : s * (1 - u);
}

// ---------- the score ----------
export const STYLES = {
  arcade: {},
  marimba: { arpWave: "marimba", leadWave: "marimba", bassWave: "tri", padWave: "tri", drums: "soft", arpGain: 0.11, leadGain: 0.12, padGain: 0.05 },
  pluck: { arpWave: "pluck", leadWave: "pluck", bassWave: "tri", padWave: "tri", drums: "tick", arpGain: 0.12, leadGain: 0.12, padGain: 0.04 },
  glass: { arpWave: "sine", leadWave: "bell", bassWave: "sine", padWave: "saw", drums: "soft", arpGain: 0.08, leadGain: 0.1, padGain: 0.03 },
  // bounce (2026-11-12, owl film): an energetic modern groove: thin pulse arp swung on the 16ths, a plucked lead, a filtered saw bass,
  // full drums (kick, snare on 2 and 4, 16th hats) and sidechain pumping. Reads fast and playful; for the sections with the answer.
  bounce: { arpWave: "pulse", arpDuty: 0.18, leadWave: "pluck", bassWave: "saw", padWave: "saw", drums: "full", arpGain: 0.055, leadGain: 0.15, padGain: 0.03, swing: 0.16, kickGain: 1.1 },
  dark: { arpWave: "pulse", arpDuty: 0.12, leadWave: "pulse", bassWave: "saw", padWave: "saw", drums: "full", arpGain: 0.05, leadGain: 0.06, padGain: 0.04, kickGain: 1.2 },
};

export function compose(spec0, timing) {
  const spec = { ...(STYLES[spec0.style] || {}), ...spec0 };
  const bpm = timing.bpm || 120;
  const beat = 60 / bpm;
  const bar = beat * 4;
  const dur = timing.duration + 1.5;
  const N = Math.ceil(dur * SR);
  const rnd = makeRng(spec.seed ?? 1);
  const root = 48 + (NOTE[spec.key ?? "D"] ?? 2);
  const scale = MODES[spec.mode ?? "major"];
  const prog = (spec.progression ?? ["I", "V", "vi", "IV"]).map((r) => ROMAN[r.toLowerCase()] ?? 0);
  const beatsAt = timing.beats || {};
  const at = (id) => (typeof id === "number" ? id : beatsAt[id] ?? 0);
  const sections = (spec.sections ?? [{ from: 0, energy: 2 }]).map((s) => ({ t: at(s.from), e: s.energy })).sort((a, b) => a.t - b.t);
  const energyAt = (t) => { let e = sections[0].e; for (const s of sections) if (t + 1e-6 >= s.t) e = s.e; return e; };
  const deg = (d, oct = 0) => root + 12 * (oct + Math.floor(d / 7)) + scale[((d % 7) + 7) % 7];
  const chordAt = (t) => prog[Math.floor(t / bar) % prog.length];
  const triad = (c) => [c, c + 2, c + 4];

  // buses (stereo)
  const B = (n) => ({ L: new Float32Array(n), R: new Float32Array(n) });
  const drums = B(N), bass = B(N), pad = B(N), arp = B(N), lead = B(N), fx = B(N);
  const kickTimes = [];

  // add a voice: fn(tLocal) -> sample, from t0 for len seconds (+release), with gain and pan
  function voice(bus, t0, len, fn, gain, pan = 0) {
    const i0 = Math.max(0, Math.floor(t0 * SR));
    const i1 = Math.min(N, Math.ceil((t0 + len) * SR));
    const gl = gain * Math.cos((pan + 1) * Math.PI / 4), gr = gain * Math.sin((pan + 1) * Math.PI / 4);
    for (let i = i0; i < i1; i++) {
      const v = fn(i / SR - t0);
      bus.L[i] += v * gl; bus.R[i] += v * gr;
    }
  }
  function tone(bus, t0, midi, len, { wave = "pulse", duty = 0.5, a = 0.005, d = 0.1, s = 0.6, r = 0.15, gain = 0.2, pan = 0, vib = 0, cutoff = 0, detune = 0 } = {}) {
    const f = hz(midi) * Math.pow(2, detune / 1200);
    const dt = f / SR;
    let p = rnd(), lp = 0;
    const k = cutoff ? 1 - Math.exp(-2 * Math.PI * cutoff / SR) : 1;
    voice(bus, t0, len + r, (t) => {
      const fm = vib ? 1 + vib * Math.sin(2 * Math.PI * 5.5 * t) * Math.min(1, t / 0.25) : 1;
      p += dt * fm; p -= Math.floor(p);
      let v = wave === "pulse" ? osc.pulse(p, dt, duty) : osc[wave](p, dt);
      if (cutoff) { lp += k * (v - lp); v = lp; }
      return v * env(t, len, a, d, s, r);
    }, gain, pan);
  }
  let noiseState = (spec.seed ?? 1) * 7919 + 1;
  const noise = () => { noiseState = (noiseState * 1103515245 + 12345) >>> 0; return noiseState / 2147483648 - 1; };

  const kick = (t0, g = 0.9) => { kickTimes.push(t0); let p = 0; voice(drums, t0, 0.35, (t) => { const f = 45 + 120 * Math.exp(-t * 30); p += f / SR; return Math.sin(2 * Math.PI * p) * Math.exp(-t * 9) * (t < 0.002 ? t / 0.002 : 1); }, g); };
  const snare = (t0, g = 0.35) => { let hp = 0, prev = 0; voice(drums, t0, 0.25, (t) => { const n = noise(); hp = 0.85 * (hp + n - prev); prev = n; return (hp * Math.exp(-t * 18) + 0.5 * Math.sin(2 * Math.PI * 190 * t) * Math.exp(-t * 30)); }, g, 0.05); };
  const hat = (t0, g = 0.12, open = false) => { let hp = 0, prev = 0; voice(drums, t0, open ? 0.25 : 0.06, (t) => { const n = noise(); hp = 0.6 * (hp + n - prev); prev = n; return hp * Math.exp(-t * (open ? 14 : 70)); }, g, 0.25); };
  const crash = (t0, g = 0.18) => { let hp = 0, prev = 0; voice(fx, t0, 1.8, (t) => { const n = noise(); hp = 0.7 * (hp + n - prev); prev = n; return hp * Math.exp(-t * 2.2); }, g, -0.2); };
  const riser = (t0, len, g = 0.12) => { let lp = 0; voice(fx, t0, len, (t) => { const u = t / len; const k = 0.02 + 0.5 * u * u; lp += k * (noise() - lp); return lp * u * u; }, g, 0); };
  const bell = (t0, midi, g = 0.1, pan = 0) => voice(fx, t0, 1.2, (t) => { const f = hz(midi); return Math.sin(2 * Math.PI * f * t + 1.6 * Math.exp(-t * 6) * Math.sin(2 * Math.PI * f * 3.5 * t)) * Math.exp(-t * 4.5); }, g, pan);

  const marimba = (bus, t0, midi, len, g, pan = 0) => { const f = hz(midi); voice(bus, t0, 0.9, (t) => (Math.sin(2 * Math.PI * f * t) * Math.exp(-t * 7.5) + 0.35 * Math.sin(2 * Math.PI * f * 4 * t) * Math.exp(-t * 28) + 0.1 * Math.sin(2 * Math.PI * f * 9.2 * t) * Math.exp(-t * 60)) * (t < 0.002 ? t / 0.002 : 1), g, pan); };
  const pluckV = (bus, t0, midi, len, g, pan = 0) => { const f = hz(midi); voice(bus, t0, 0.8, (t) => { const ph = f * t; return (osc.tri(ph % 1) * 0.6 + Math.sin(2 * Math.PI * ph * 2) * 0.25) * Math.exp(-t * 6.5) * Math.min(1, t / 0.0015); }, g, pan); };
  const arpVoice = (bus, t, midi, len, e, pan, bright) => {
    const w = spec.arpWave || "pulse";
    if (w === "marimba") return marimba(bus, t, midi, len, spec.arpGain ?? 0.1, pan);
    if (w === "pluck") return pluckV(bus, t, midi, len, spec.arpGain ?? 0.1, pan);
    if (w === "sine") return tone(bus, t, midi, len, { wave: "sine", a: 0.003, d: 0.12, s: 0.1, r: 0.12, gain: spec.arpGain ?? 0.08, pan });
    return tone(bus, t, midi, len, { wave: "pulse", duty: spec.arpDuty ?? 0.25, a: 0.002, d: 0.08, s: 0.15, r: 0.06, gain: spec.arpGain ?? (e >= 2 ? 0.07 : 0.05), pan, cutoff: bright });
  };

  // melody: one 2-bar motif, varied per phrase (A A' B A'')
  const motifRhythm = [];
  for (let s = 0; s < 16; s++) if (s === 0 || (rnd() < (s % 2 ? 0.28 : 0.55))) motifRhythm.push(s);
  const motifSteps = motifRhythm.map(() => Math.floor(rnd() * 3) - 1);

  const bars = Math.ceil(dur / bar);
  for (let b = 0; b < bars; b++) {
    const t0 = b * bar;
    const e = energyAt(t0 + 0.01);
    const c = chordAt(t0);
    const tri = triad(c);
    const nextE = energyAt(t0 + bar + 0.01);
    const bright = e >= 4 ? 4200 : e >= 3 ? 3000 : 2000;
    // pad: three detuned saws per chord tone, sustained for the bar
    for (const d of tri) for (const det of [-9, 9]) tone(pad, t0, deg(d, 1), bar, { wave: spec.padWave || "saw", a: 0.25, d: 0.4, s: 0.7, r: 0.6, gain: spec.padGain ?? 0.035, cutoff: bright * 0.5, detune: det, pan: det > 0 ? 0.4 : -0.4 });
    if (e >= 1) {
      // bass: root on 1 and the and-of-2, octave on 3
      for (const [q, oc, l] of [[0, 0, 0.45], [1.5, 0, 0.2], [2, 1, 0.3], [3, 0, 0.4]]) tone(bass, t0 + q * beat, deg(c, -1) + 12 * oc, l * beat * 2, { wave: spec.bassWave || "tri", a: 0.004, d: 0.1, s: 0.8, r: 0.06, gain: 0.2, cutoff: (spec.bassWave === "saw") ? 600 : 0 });
      // arp: chord tones in 16ths (8ths at energy 1)
      const step = e >= 2 ? beat / 4 : beat / 2;
      const order = [0, 1, 2, 1, 0, 2, 1, 2];
      for (let k = 0, t = t0; t < t0 + bar - 1e-6; k++, t += step) {
        const d = tri[order[k % order.length]] + (k % 8 >= 4 ? 7 : 0);
        arpVoice(arp, t + ((k % 2) ? (spec.swing || 0) * step : 0), deg(d, 2 + (spec.arpOct || 0)), step * 0.6, e, (k % 2 ? 0.35 : -0.35), bright);
      }
    }
    const dm = spec.drums || "full";
    if (e >= 2 && dm !== "none") {
      for (let q = 0; q < 4; q++) {
        if (dm === "tick") { hat(t0 + q * beat, 0.07); if (q === 0 || q === 2) kick(t0 + q * beat, 0.5); continue; }
        if (q === 0 || q === 2 || (e >= 4 && q === 3 && b % 2)) kick(t0 + q * beat, (dm === "soft" ? 0.55 : 0.9) * (spec.kickGain || 1));
        hat(t0 + q * beat + beat / 2, dm === "soft" ? 0.06 : 0.1, e >= 4 && q === 3);
        if (e >= 3 && dm === "full") hat(t0 + q * beat + beat / 4, 0.05), hat(t0 + q * beat + 3 * beat / 4, 0.05);
      }
    }
    if (e >= 3 && dm === "full") { snare(t0 + beat); snare(t0 + 3 * beat); }
    if (e >= 3 && dm === "soft") { snare(t0 + beat, 0.12); snare(t0 + 3 * beat, 0.12); }
    if (e >= 3) {
      // lead: the motif, phrase variations by bar pair
      const phrase = Math.floor(b / 2) % 4; // A A' B A''
      const half = b % 2;
      let d = tri[phrase === 2 ? 1 : 0] + 7;
      motifRhythm.forEach((s, k) => {
        if ((s >= 8) !== !!half) return;
        let step = motifSteps[k] * (phrase === 2 ? -1 : 1);
        if (phrase === 1 && k === motifRhythm.length - 1) step = 0;
        d += step;
        // snap to a chord tone on strong steps
        if (s % 4 === 0) { const ct = tri.map((x) => x + 7); d = ct.reduce((a, x) => Math.abs(x - d) < Math.abs(a - d) ? x : a, ct[0]); }
        const nextS = motifRhythm[k + 1] ?? 16;
        const len = Math.max(1, Math.min(nextS, half ? 16 : 8) - s) * (beat / 4);
        const tt = t0 + ((s % 8) * beat) / 4 + (s >= 8 ? 0 : 0);
        const lw = spec.leadWave || (spec.lead === "bell" ? "bell" : "pulse");
        if (lw === "marimba") { marimba(lead, tt, deg(d, 2 + 1), len, spec.leadGain ?? 0.12, 0.05); return; }
        if (lw === "pluck") { pluckV(lead, tt, deg(d, 3), len, spec.leadGain ?? 0.12, 0.05); return; }
        const opts = lw === "bell"
          ? null
          : { wave: "pulse", duty: 0.5, a: 0.01, d: 0.12, s: 0.55, r: 0.12, gain: 0.075, vib: 0.006, cutoff: bright * 1.2, pan: 0.05 };
        if (opts) { tone(lead, tt, deg(d, 2), len * 0.9, opts); if (e >= 4) tone(lead, tt, deg(d, 3), len * 0.9, { ...opts, gain: 0.035, duty: 0.25 }); }
        else bell(tt, deg(d, 3), 0.09, 0.1);
      });
    }
    // lift into a higher section: riser + snare roll in the last bar
    if (nextE > e && e >= 1) {
      riser(t0 + bar / 2, bar / 2, 0.1);
      if (nextE >= 3) for (let k = 0; k < 8; k++) snare(t0 + bar / 2 + (k * bar) / 16, 0.12 + 0.03 * k);
    }
    if (e >= 4 && energyAt(t0 - 0.01) < 4) crash(t0);
  }
  // the very end resolves on the tonic so the loop seam lands on I
  const endT = timing.duration;
  for (const d of [0, 2, 4]) tone(pad, Math.max(0, endT - bar / 2), deg(d, 1), bar / 2, { wave: "saw", a: 0.05, s: 0.6, r: 0.8, gain: 0.03, cutoff: 1400 });
  // accents: a soft bell on every beat-sheet beat (each new plate), on a chord tone
  if (spec.accents !== false) {
    Object.entries(beatsAt).forEach(([id, t], k) => {
      if (t <= 0.05) return;
      const tri = triad(chordAt(t));
      bell(t, deg(tri[k % 3], 3), 0.06, k % 2 ? 0.3 : -0.3);
    });
  }

  // sidechain: pad and bass dip under each kick
  const side = new Float32Array(N).fill(1);
  for (const kt of kickTimes) {
    const i0 = Math.floor(kt * SR), len = Math.floor(beat * 0.9 * SR);
    for (let i = 0; i < len && i0 + i < N; i++) side[i0 + i] = Math.min(side[i0 + i], 0.45 + 0.55 * Math.min(1, i / len) ** 0.6);
  }
  // ping-pong delay (dotted eighth) on arp + lead, then a small Schroeder reverb on a send
  const dly = Math.round(beat * 0.75 * SR);
  const dl = B(N);
  for (let i = 0; i < N; i++) {
    const inL = arp.L[i] + lead.L[i], inR = arp.R[i] + lead.R[i];
    const fbL = i >= dly ? dl.R[i - dly] * 0.38 : 0, fbR = i >= dly ? dl.L[i - dly] * 0.38 : 0;
    dl.L[i] = inR * 0.5 + fbL; dl.R[i] = inL * 0.5 + fbR;
  }
  const mixL = new Float32Array(N), mixR = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    mixL[i] = drums.L[i] + (bass.L[i] + pad.L[i]) * side[i] + arp.L[i] + lead.L[i] + fx.L[i] + dl.L[i] * 0.5;
    mixR[i] = drums.R[i] + (bass.R[i] + pad.R[i]) * side[i] + arp.R[i] + lead.R[i] + fx.R[i] + dl.R[i] * 0.5;
  }
  const reverb = (x, combs, aps) => {
    const out = new Float32Array(N);
    for (const [len, g] of combs) { const buf = new Float32Array(len); let j = 0, lp = 0; for (let i = 0; i < N; i++) { const y = buf[j]; lp = y * 0.7 + lp * 0.3; buf[j] = x[i] + lp * g; out[i] += y; j = (j + 1) % len; } }
    for (const len of aps) { const buf = new Float32Array(len); let j = 0; for (let i = 0; i < N; i++) { const y = buf[j]; const v = out[i] + y * 0.5; buf[j] = v; out[i] = y - v * 0.5; j = (j + 1) % len; } }
    return out;
  };
  const sendL = new Float32Array(N), sendR = new Float32Array(N);
  for (let i = 0; i < N; i++) { sendL[i] = (pad.L[i] + lead.L[i] + fx.L[i] + arp.L[i] * 0.5) * 0.25; sendR[i] = (pad.R[i] + lead.R[i] + fx.R[i] + arp.R[i] * 0.5) * 0.25; }
  const rvL = reverb(sendL, [[1557, 0.82], [1617, 0.81], [1491, 0.83], [1422, 0.8]], [225, 556]);
  const rvR = reverb(sendR, [[1580, 0.82], [1640, 0.81], [1514, 0.83], [1445, 0.8]], [248, 579]);
  let peak = 1e-9;
  for (let i = 0; i < N; i++) {
    mixL[i] = Math.tanh((mixL[i] + rvL[i] * 0.35) * 1.1);
    mixR[i] = Math.tanh((mixR[i] + rvR[i] * 0.35) * 1.1);
    peak = Math.max(peak, Math.abs(mixL[i]), Math.abs(mixR[i]));
  }
  const g = Math.pow(10, (spec.level ?? -1) / 20) / peak;
  for (let i = 0; i < N; i++) { mixL[i] *= g; mixR[i] *= g; }
  return { L: mixL, R: mixR, sr: SR };
}

export function writeWav(file, { L, R, sr }) {
  const n = L.length;
  const buf = Buffer.alloc(44 + n * 4);
  buf.write("RIFF", 0); buf.writeUInt32LE(36 + n * 4, 4); buf.write("WAVE", 8);
  buf.write("fmt ", 12); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(2, 22);
  buf.writeUInt32LE(sr, 24); buf.writeUInt32LE(sr * 4, 28); buf.writeUInt16LE(4, 32); buf.writeUInt16LE(16, 34);
  buf.write("data", 36); buf.writeUInt32LE(n * 4, 40);
  for (let i = 0; i < n; i++) {
    buf.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(L[i] * 32767))), 44 + i * 4);
    buf.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(R[i] * 32767))), 46 + i * 4);
  }
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, buf);
}

// ---------- fast format: hits on stressed words, drops before a twist ----------
// The score above is untouched by these; short-mix.mjs renders the hits as their own stem (never ducked under the voice, kept short
// and capped below the voice) and applies the drops as gain automation on the music bed (composed or an ElevenLabs file alike).

export const HIT_KINDS = ["stab", "impact", "bass"];
/** Default level of each hit kind, dB relative to the music bed's peak (before ducking). */
export const HIT_LEVEL = { stab: -2, impact: 0, bass: -1 };
const norm = (w) => String(w).toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "");

/** The film's harmony as compose() plays it: chord degree at t, scale degree -> midi. */
export function harmony(spec0, timing) {
  const spec = { ...(STYLES[spec0.style] || {}), ...spec0 };
  const beat = 60 / (timing.bpm || 120), bar = beat * 4;
  const root = 48 + (NOTE[spec.key ?? "D"] ?? 2);
  const scale = MODES[spec.mode ?? "major"];
  const prog = (spec.progression ?? ["I", "V", "vi", "IV"]).map((r) => ROMAN[r.toLowerCase()] ?? 0);
  const deg = (d, oct = 0) => root + 12 * (oct + Math.floor(d / 7)) + scale[((d % 7) + 7) % 7];
  const chordAt = (t) => prog[Math.floor(t / bar) % prog.length];
  return { beat, bar, deg, chordAt, triadAt: (t) => { const c = chordAt(t); return [c, c + 2, c + 4]; } };
}

/** Snap t to the nearest 16th note of the grid only when it is within `tol` seconds (so a hit never lands off the voice). */
export function snapToGrid(t, bpm, tol = 0.05) {
  const step = 60 / bpm / 4;
  const g = Math.round(t / step) * step;
  return Math.abs(g - t) <= tol + 1e-9 ? { t: Math.round(g * 1e6) / 1e6, snapped: true } : { t, snapped: false };
}

/**
 * Resolve sound.music.hits into times.
 *   hits: true | { emph: true, kind, level } | [{ at: "b3", word: "skyscraper", nth?, kind?, level?, file? } | { at: "b5+0.4", kind }]
 *   lines: [{ id, start, end, words: [{ w, start, end, emph }] }] on the film's clock (the narrator's lines, word-timed)
 *   resolve(cue) -> seconds; bpm for the 16th snap.
 * Returns { hits: [{ t, onset, snapped, kind, level, word, line, file }], problems }.
 */
export function resolveHits(hits, { lines = [], resolve, bpm = 120, tol = 0.05 }) {
  const out = [], problems = [];
  if (!hits) return { hits: out, problems };
  const push = (onset, o, word, line) => {
    const kind = o.kind || "stab";
    if (!o.file && !HIT_KINDS.includes(kind)) { problems.push(`hit kind "${kind}" is not one of ${HIT_KINDS.join(", ")} (or give file: "category/name" from assets/sfx)`); return; }
    const s = snapToGrid(onset, bpm, tol);
    out.push({ t: s.t, onset: Math.round(onset * 1000) / 1000, snapped: s.snapped, kind, level: o.level ?? HIT_LEVEL[kind] ?? -2, word: word ?? null, line: line ?? null, file: o.file ?? null });
  };
  if (hits === true || (typeof hits === "object" && !Array.isArray(hits))) {
    const o = hits === true ? {} : hits;
    for (const l of lines) for (const w of l.words || []) if (w.emph) push(w.start, o, w.w, l.id);
    if (!out.length) problems.push("sound.music.hits is on, but no spoken word is marked *like this* in a say line");
    return { hits: out, problems };
  }
  for (const h of hits) {
    if (h.word == null) { push(resolve(h.at), h, null, null); continue; }
    const t0 = resolve(h.at);
    const beatId = /^b\d+$/.test(String(h.at).trim()) ? String(h.at).trim() : null;
    // the beat's own line, else the line sounding at (or next after) the cue
    const line = lines.find((l) => l.id === beatId) || lines.find((l) => t0 >= l.start - 0.05 && t0 < l.end) || lines.find((l) => l.start >= t0);
    const matches = (line?.words || []).filter((w) => norm(w.w) === norm(h.word));
    const w = matches[(h.nth ?? 1) - 1];
    if (!w) { problems.push(`hit at ${h.at}: no spoken word "${h.word}"${line ? ` in ${line.id}'s line` : " (no line there)"}`); continue; }
    push(w.start, h, w.w, line.id);
  }
  out.sort((a, b) => a.t - b.t);
  return { hits: out, problems };
}

/** One code-made hit, peak-normalised to 1: stab (a short chord on the film's harmony), impact (a boom), bass (a sub drop). */
export function hitOneShot(kind, { triad = [62, 66, 69], root = 38, seed = 1 } = {}) {
  const rnd = makeRng(seed);
  let ns = (seed * 7919 + 1) >>> 0;
  const noise = () => { ns = (ns * 1103515245 + 12345) >>> 0; return ns / 2147483648 - 1; };
  const len = kind === "impact" ? 0.8 : kind === "bass" ? 0.55 : 0.3;
  const n = Math.round(len * SR), L = new Float32Array(n), R = new Float32Array(n);
  if (kind === "stab") {
    const ph = triad.flatMap((m) => [[hz(m) * Math.pow(2, -7 / 1200), rnd()], [hz(m) * Math.pow(2, 7 / 1200), rnd()]]);
    let lpL = 0, lpR = 0;
    for (let i = 0; i < n; i++) {
      const t = i / SR;
      let l = 0, r = 0;
      ph.forEach((o, k) => { o[1] += o[0] / SR; o[1] -= Math.floor(o[1]); const v = osc.saw(o[1], o[0] / SR); if (k % 2) r += v; else l += v; });
      const fc = 800 + 5200 * Math.exp(-t * 18), a = 1 - Math.exp(-2 * Math.PI * fc / SR);
      lpL += a * (l - lpL); lpR += a * (r - lpR);
      const e = Math.min(1, t / 0.002) * Math.exp(-t * 11) * (t > len - 0.03 ? (len - t) / 0.03 : 1);
      const click = t < 0.006 ? noise() * (1 - t / 0.006) * 0.4 : 0;
      L[i] = lpL * e + click; R[i] = lpR * e + click;
    }
  } else if (kind === "impact") {
    let p = 0, lp = 0;
    for (let i = 0; i < n; i++) {
      const t = i / SR;
      p += (40 + 90 * Math.exp(-t * 14)) / SR;
      lp += 0.08 * (noise() - lp);
      const v = Math.sin(2 * Math.PI * p) * Math.exp(-t * 5.5) + lp * 2.2 * Math.exp(-t * 22) + (t < 0.004 ? noise() * 0.5 : 0);
      const e = Math.min(1, t / 0.001) * (t > len - 0.05 ? (len - t) / 0.05 : 1);
      L[i] = R[i] = Math.tanh(v * 1.4) * e;
    }
  } else if (kind === "bass") {
    let p = 0;
    const f = hz(root < 36 ? root + 12 : root);
    for (let i = 0; i < n; i++) {
      const t = i / SR;
      p += f * Math.pow(2, Math.exp(-t * 40)) / SR; // drops an octave into the note in about 50 ms
      const v = Math.sin(2 * Math.PI * p) + 0.3 * Math.sin(4 * Math.PI * p);
      const e = Math.min(1, t / 0.002) * Math.exp(-t * 4.5) * (t > len - 0.05 ? (len - t) / 0.05 : 1);
      L[i] = R[i] = Math.tanh(v * 1.6) * e;
    }
  } else throw new Error(`unknown hit kind "${kind}"`);
  let pk = 1e-9;
  for (let i = 0; i < n; i++) pk = Math.max(pk, Math.abs(L[i]), Math.abs(R[i]));
  for (let i = 0; i < n; i++) { L[i] /= pk; R[i] /= pk; }
  return { L, R, sr: SR };
}

/** The one-shot for a resolved hit, on the film's harmony at its time. */
export function hitFor(h, spec, timing, k = 0) {
  const H = harmony(spec, timing);
  const tri = H.triadAt(h.t);
  return hitOneShot(h.kind, { triad: tri.map((d) => H.deg(d, 1)), root: H.deg(tri[0], -1), seed: (spec.seed ?? 1) * 101 + k });
}

/**
 * Drops: sound.music.drops = [{ at: "b7", beats: 2, tail: "cut" | "filter", snap: "beat" | "bar", slam: true }].
 * From `at` the bed cuts (15 ms fade) to silence, or with tail "filter" sinks under a closing low-pass to -24 dB, for `beats`
 * music beats; it comes back at full level on the grid (the beat after those beats; snap "bar" waits for the next bar line).
 * Returns the windows [{ t0, t1, slam }]; the caller lays an impact at t1 when slam is not false.
 */
export function dropWindows(drops = [], { resolve, bpm }) {
  const beat = 60 / bpm, bar = beat * 4;
  return drops.map((d) => {
    const t0 = resolve(d.at);
    let t1 = t0 + (d.beats ?? 2) * beat;
    t1 = d.snap === "bar" ? Math.ceil(t1 / bar - 1e-6) * bar : Math.ceil(t1 / beat - 1e-6) * beat;
    return { t0: Math.round(t0 * 1e6) / 1e6, t1: Math.round(t1 * 1e6) / 1e6, tail: d.tail || "cut", slam: d.slam !== false, kind: d.kind || "impact", level: d.level };
  });
}
export function applyDrops(music, windows, sr = SR) {
  const fade = Math.round(0.015 * sr), back = Math.round(0.004 * sr);
  for (const w of windows) {
    const i0 = Math.max(0, Math.round(w.t0 * sr)), i1 = Math.min(music.L.length, Math.round(w.t1 * sr));
    if (i1 <= i0) continue;
    if (w.tail === "filter") {
      let lpL = music.L[i0], lpR = music.R[i0];
      for (let i = i0; i < i1; i++) {
        const u = (i - i0) / (i1 - i0);
        const fc = 4000 * Math.pow(150 / 4000, u), a = 1 - Math.exp(-2 * Math.PI * fc / sr);
        lpL += a * (music.L[i] - lpL); lpR += a * (music.R[i] - lpR);
        const g = Math.pow(10, (-24 * u) / 20) * (i1 - i < back ? (i1 - i) / back : 1);
        music.L[i] = lpL * g; music.R[i] = lpR * g;
      }
    } else {
      for (let i = i0; i < i1; i++) {
        const g = i - i0 < fade ? 1 - (i - i0) / fade : 0;
        music.L[i] *= g; music.R[i] *= g;
      }
    }
    // back on the grid: a 4 ms ramp so the return is a slam, not a click
    for (let i = i1; i < Math.min(music.L.length, i1 + back); i++) { const g = (i - i1) / back; music.L[i] *= g; music.R[i] *= g; }
  }
  return music;
}

/** The cache key sound.mjs expects for a code cue. */
export const codeKey = (spec, timing) => sha({ engine: "code", spec, bpm: timing.bpm, duration: timing.duration, beats: timing.beats });

if (import.meta.url === `file://${(await import("node:fs")).realpathSync(process.argv[1])}`) {
  const film = path.resolve(process.argv[2] || "");
  const only = process.argv.includes("--cue") ? process.argv[process.argv.indexOf("--cue") + 1] : null;
  const sound = JSON.parse(fs.readFileSync(path.join(film, "audio", "sound.json"), "utf8"));
  const timing = JSON.parse(fs.readFileSync(path.join(film, "audio", "timing.json"), "utf8"));
  const cues = (sound.music || []).filter((m) => m.engine === "code" && (!only || m.id === only));
  if (!cues.length) { console.error("no music cue with \"engine\": \"code\" in audio/sound.json"); process.exit(1); }
  for (const cue of cues) {
    const spec = { ...(sound.compose || {}), ...(cue.compose || {}) };
    const out = compose(spec, timing);
    const file = path.join(film, "audio", "music", `${cue.id}.wav`);
    writeWav(file, out);
    fs.writeFileSync(file.replace(/\.wav$/, ".json"), JSON.stringify({ engine: "code", key: codeKey(spec, timing), spec, seconds: out.L.length / SR }, null, 2));
    console.log(`composed ${cue.id}: ${(out.L.length / SR).toFixed(1)} s -> ${path.relative(process.cwd(), file)}`);
  }
}
