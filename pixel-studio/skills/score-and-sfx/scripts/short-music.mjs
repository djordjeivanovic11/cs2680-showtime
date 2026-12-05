#!/usr/bin/env node
// ElevenLabs music for a short (Why Arcade): one instrumental track the length of the film, cached by its request, then used by
// short-mix.mjs through sound.music.file. Paid; the dry run (default) prints the estimate and spends nothing.
//
//   node skills/score-and-sfx/scripts/short-music.mjs films/<channel>/<slug>                 # dry run: request, length, credit estimate
//   node skills/score-and-sfx/scripts/short-music.mjs films/<channel>/<slug> --generate --yes # generate (only after the owner's yes)
//
// Reads short.js  sound.music.eleven = {
//   prompt: "...",               // a text prompt (BPM, key, instruments, energy arc with seconds), or
//   plan: { positive_global_styles, negative_global_styles, sections: [{ section_name, positive_local_styles,
//           negative_local_styles, duration_ms, lines: [] }] },   // an ElevenLabs composition_plan (sections line up with the turns)
//   lengthMs,                    // prompt mode only; default = the film's duration from the beat sheet
//   take: 1,                     // bump to ask for a different take of the same request (part of the cache key)
// }
// Writes audio/music/eleven-<key>.mp3 and audio/music/eleven-<key>.json (request, song id, credits seen). Point
// sound.music.file at it ("audio/music/eleven-<key>.mp3"); the key is printed. Music is instrumental (force_instrumental).
// Endpoint (POST /v1/music, music_v1, 3 s to 5 min; prompt or composition_plan) as used by providers/elevenlabs.mjs.
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { pathToFileURL, fileURLToPath } from "node:url";
import { planOf } from "../../../toolkits/pixel-space/runtime/shortplan.js";
import { RATES } from "./sound.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const argv = process.argv.slice(2);
const dir = argv.find((a) => !a.startsWith("--")) && path.resolve(argv.find((a) => !a.startsWith("--")));
if (!dir || !fs.existsSync(path.join(dir, "short.js"))) { console.error("usage: short-music.mjs <film-dir> [--generate --yes]"); process.exit(2); }
const f = path.join(dir, "short.js");
const short = (await import(pathToFileURL(f).href + `?v=${fs.statSync(f).mtimeMs}`)).default;
const el = short.sound?.music?.eleven;
if (!el || !(el.prompt || el.plan)) { console.error("short.js has no sound.music.eleven { prompt | plan }"); process.exit(2); }
const plan = planOf(short);
const lengthMs = el.plan ? el.plan.sections.reduce((s, x) => s + x.duration_ms, 0) : Math.round(el.lengthMs ?? plan.duration * 1000);
const body = el.plan
  ? { composition_plan: el.plan, model_id: "music_v1" } // instrumental: give every section `lines: []`
  : { prompt: el.prompt, music_length_ms: lengthMs, model_id: "music_v1", force_instrumental: true };
const key = crypto.createHash("sha256").update(JSON.stringify({ body, take: el.take ?? 1 })).digest("hex").slice(0, 12);
const outDir = path.join(dir, "audio", "music"), mp3 = path.join(outDir, `eleven-${key}.mp3`);
const est = Math.ceil((lengthMs / 1000) * RATES.musicPerSecond);
console.log(`short-music: ${el.plan ? `composition plan, ${el.plan.sections.length} sections` : "prompt"}, ${(lengthMs / 1000).toFixed(1)} s (film ${plan.duration.toFixed(1)} s)`);
console.log(`estimate: ceiling ${est} credits at ${RATES.musicPerSecond}/s list (observed about 7.6/s); key ${key}`);
if (fs.existsSync(mp3)) { console.log(`cached: ${path.relative(process.cwd(), mp3)} (no spend). sound.music.file = "audio/music/eleven-${key}.mp3"`); process.exit(0); }
if (!argv.includes("--generate")) { console.log("dry run: nothing generated"); process.exit(0); }
if (!argv.includes("--yes")) { console.error("REFUSED: --generate needs --yes (the owner must approve the estimate)"); process.exit(3); }

const envFile = path.join(ROOT, ".env");
if (fs.existsSync(envFile)) for (const line of fs.readFileSync(envFile, "utf8").split("\n")) {
  const m = /^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/.exec(line);
  if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
}
const apiKey = process.env.ELEVENLABS_API_KEY;
if (!apiKey) { console.error("ELEVENLABS_API_KEY missing (.env)"); process.exit(2); }
const H = { "xi-api-key": apiKey, "Content-Type": "application/json" };
const sub = async () => { try { const r = await fetch("https://api.elevenlabs.io/v1/user/subscription", { headers: H }); if (!r.ok) return null; const s = await r.json(); return s.character_limit - s.character_count; } catch { return null; } };
const before = await sub();
let res;
for (const [i, wait] of [0, 5, 15, 40, 90].entries()) {
  if (wait) await new Promise((r) => setTimeout(r, wait * 1000));
  res = await fetch("https://api.elevenlabs.io/v1/music?output_format=mp3_44100_192", { method: "POST", headers: H, body: JSON.stringify(body) });
  if (res.ok || !(res.status === 429 || res.status >= 500) || i === 4) break;
  process.stdout.write(`(${res.status}, retrying) `);
}
if (!res.ok) { console.error(`ElevenLabs music ${res.status}: ${(await res.text()).slice(0, 600)}`); process.exit(1); }
fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(mp3, Buffer.from(await res.arrayBuffer()));
const after = await sub();
const meta = { key, body, take: el.take ?? 1, songId: res.headers.get("song-id"), requestId: res.headers.get("request-id"),
  creditsSeen: before != null && after != null ? before - after : null, estimateCeiling: est, generatedAt: new Date().toISOString() };
fs.writeFileSync(path.join(outDir, `eleven-${key}.json`), JSON.stringify(meta, null, 2));
console.log(`wrote ${path.relative(process.cwd(), mp3)}; credits seen ${meta.creditsSeen ?? "?"} (account delta; other jobs may overlap)`);
console.log(`set sound.music.file = "audio/music/eleven-${key}.mp3" (and offset/fadeOut/composed as needed), then re-run short.mjs`);
