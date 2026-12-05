// Audio helpers: decode chunks to 44.1 kHz mono 16-bit PCM, assemble the
// narration sample-accurately with inserted pauses, and measure it.

import fs from "node:fs";
import { spawn } from "node:child_process";

export const SR = 44100;

function run(cmd, args) {
  return new Promise((resolve, reject) => {
    const p = spawn(cmd, args, { stdio: ["ignore", "pipe", "pipe"] });
    const out = [];
    let err = "";
    p.stdout.on("data", (d) => out.push(d));
    p.stderr.on("data", (d) => (err += d));
    p.on("error", reject);
    p.on("close", (c) => (c === 0 ? resolve({ stdout: Buffer.concat(out), stderr: err }) : reject(new Error(`${cmd} ${c}: ${err.slice(-1500)}`))));
  });
}

/** Decode any audio file (or raw pcm_44100 when format starts with "pcm") to Int16 mono samples. */
export async function decodeToPcm(file, format) {
  if (format && format.startsWith("pcm_")) {
    const rate = Number(format.split("_")[1]);
    const buf = fs.readFileSync(file);
    if (rate === SR) return new Int16Array(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.length - (buf.length % 2)));
    const { stdout } = await run("ffmpeg", ["-v", "error", "-f", "s16le", "-ar", String(rate), "-ac", "1", "-i", file, "-f", "s16le", "-ar", String(SR), "-ac", "1", "-"]);
    return new Int16Array(stdout.buffer.slice(stdout.byteOffset, stdout.byteOffset + stdout.length));
  }
  const { stdout } = await run("ffmpeg", ["-v", "error", "-i", file, "-f", "s16le", "-ar", String(SR), "-ac", "1", "-"]);
  return new Int16Array(stdout.buffer.slice(stdout.byteOffset, stdout.byteOffset + stdout.length));
}

/** Write Int16 mono samples as a WAV file. */
export function writeWav(file, samples, sr = SR) {
  const data = Buffer.from(samples.buffer, samples.byteOffset, samples.byteLength);
  const h = Buffer.alloc(44);
  h.write("RIFF", 0);
  h.writeUInt32LE(36 + data.length, 4);
  h.write("WAVE", 8);
  h.write("fmt ", 12);
  h.writeUInt32LE(16, 16);
  h.writeUInt16LE(1, 20);
  h.writeUInt16LE(1, 22);
  h.writeUInt32LE(sr, 24);
  h.writeUInt32LE(sr * 2, 28);
  h.writeUInt16LE(2, 32);
  h.writeUInt16LE(16, 34);
  h.write("data", 36);
  h.writeUInt32LE(data.length, 40);
  fs.writeFileSync(file, Buffer.concat([h, data]));
}

/**
 * Concatenate parts [{ samples, padBefore (s) }] plus a tail; returns
 * { samples, offsets: [start seconds of each part] }.
 */
export function assemble(parts, tail = 0) {
  const pads = parts.map((p) => Math.round(p.padBefore * SR));
  const total = parts.reduce((n, p, i) => n + pads[i] + p.samples.length, 0) + Math.round(tail * SR);
  const out = new Int16Array(total);
  const offsets = [];
  let pos = 0;
  parts.forEach((p, i) => {
    pos += pads[i];
    offsets.push(pos / SR);
    out.set(p.samples, pos);
    pos += p.samples.length;
  });
  return { samples: out, offsets };
}

/**
 * Measurements: peak (dBFS), clipped samples, RMS-silences longer than
 * minSilence inside [from, to) windows, and integrated loudness via ffmpeg.
 */
export function analyze(samples, { minSilence = 1.2, threshDb = -45, windows = null } = {}) {
  let peak = 0;
  let clipped = 0;
  for (let i = 0; i < samples.length; i++) {
    const a = Math.abs(samples[i]);
    if (a > peak) peak = a;
    if (a >= 32700) clipped++;
  }
  const win = Math.round(SR * 0.05);
  const thresh = 32768 * 10 ** (threshDb / 20);
  const silences = [];
  let runStart = null;
  for (let w = 0; w * win < samples.length; w++) {
    let sum = 0;
    const end = Math.min(samples.length, (w + 1) * win);
    for (let i = w * win; i < end; i++) sum += samples[i] * samples[i];
    const rms = Math.sqrt(sum / Math.max(1, end - w * win));
    const t = (w * win) / SR;
    if (rms < thresh) {
      if (runStart == null) runStart = t;
    } else if (runStart != null) {
      if (t - runStart >= minSilence) silences.push([runStart, t]);
      runStart = null;
    }
  }
  const inside = windows ? silences.filter(([a, b]) => windows.some(([w0, w1]) => a >= w0 && b <= w1)) : silences;
  return { peakDb: peak ? 20 * Math.log10(peak / 32768) : -Infinity, clipped, silences: inside };
}

/** Integrated loudness (LUFS) and true peak (dBTP) via ffmpeg ebur128. */
export async function loudness(file) {
  const { stderr } = await run("ffmpeg", ["-hide_banner", "-nostats", "-i", file, "-af", "ebur128=peak=true", "-f", "null", "-"]);
  const I = /I:\s+(-?[\d.]+) LUFS/.exec(stderr.split("Summary:").pop());
  const TP = /Peak:\s+(-?[\d.]+) dBFS/.exec(stderr.split("True peak:").pop() || "");
  return { lufs: I ? Number(I[1]) : null, truePeak: TP ? Number(TP[1]) : null };
}
