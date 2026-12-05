// Score and sound effects for a film: audio/sound.json -> music cues + library SFX.
//
//   node skills/score-and-sfx/scripts/sound.mjs films/<channel>/<slug>                        # DRY RUN: plan + estimate (free)
//   node skills/score-and-sfx/scripts/sound.mjs films/<channel>/<slug> --generate --yes [--max-credits N]
//   node skills/score-and-sfx/scripts/sound.mjs films/<channel>/<slug> --redo m01             # mark one item for regeneration
//
// Every cue is placed from the compiled film (cues resolved against audio/timing.json),
// so run the voiceover first. Music lives in films/<channel>/<slug>/audio/music/ (bespoke per film);
// SFX and ambience beds live in the shared library assets/sfx/<category>/<slug>.mp3 and are
// reused across films for free. Each generated file gets a JSON sidecar with its prompt,
// model, settings, date, plan, request/song id and the credits it actually used (measured
// from the account balance before and after). Never generates without --generate AND --yes.

import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath, pathToFileURL } from "node:url";
import { codeKey } from "./compose.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
export const LIB = path.join(ROOT, "assets", "sfx");

// Approximate list prices (elevenlabs.io/pricing, checked 2026-11-01): Eleven Music ~900
// credits/minute; Sound Effects 40 credits/second when a duration is set. This account is
// pay-as-you-go and billed below list: on 2026-11-01 music cost ~7.6 credits/s and effects
// ~4.8 credits/s (films/tests/sound-test). The estimate is a ceiling, not a forecast.
export const RATES = { musicPerSecond: 15, sfxPerSecond: 40, asOf: "2026-11-01" };

// Levels are in dB RELATIVE TO THE NARRATION: mix.mjs measures the voice and every source,
// so "-8" means "8 dB quieter than the voice", whatever loudness the file came out at.
// Music sits at level_db in voice-free gaps and level_db + duck.music_db under speech.
export const DEFAULTS = {
  music: { level_db: -8, fade_in: 1.5, fade_out: 2.5, xfade: 2.5, model: "music_v1" },
  bed: { level_db: -20 },
  sfx: { level_db: -6, offset: 0, align: "start" },
  library: { prompt_influence: 0.3, loop: false, model: "eleven_text_to_sound_v2" },
  duck: { music_db: -11, bed_db: -6, attack: 0.2, release: 0.6, merge_gap: 1.5 },
  master: { lufs: -14, true_peak: -1.5 },
};

// Guard rails (dB relative to the voice): above these, a layer competes with the narration.
export const LIMITS = { musicGap: -3, musicUnderVoice: -14, bed: -12, sfx: 0 };

/** Problems with the chosen levels (they cost nothing to fix: just re-run mix.mjs).
 *  `noVoice`: a beat-sheet short has no narration to protect, so only the "gain_db" check applies;
 *  its levels are relative to a virtual -16 LUFS lead (mix.mjs). */
export function levelProblems(sound, { noVoice = false } = {}) {
  const out = [];
  const old = [...sound.music, ...sound.beds, ...Object.values(sound.sfx)].filter((x) => "gain_db" in x);
  if (old.length) out.push('use "level_db" (dB relative to the voice); "gain_db" is no longer read');
  if (noVoice) return out;
  for (const m of sound.music) {
    if (m.level_db > LIMITS.musicGap) out.push(`music ${m.id}: level_db ${m.level_db} is too close to the voice (max ${LIMITS.musicGap})`);
    if (m.level_db + sound.duck.music_db > LIMITS.musicUnderVoice)
      out.push(`music ${m.id}: under speech it sits ${m.level_db + sound.duck.music_db} dB vs the voice (needs ${LIMITS.musicUnderVoice} or lower): lower level_db or deepen duck.music_db`);
  }
  for (const b of sound.beds) if (b.level_db > LIMITS.bed) out.push(`bed ${b.lib}: level_db ${b.level_db} is above ${LIMITS.bed}`);
  for (const [k, v] of Object.entries(sound.sfx)) if (v.level_db > LIMITS.sfx) out.push(`sfx ${k}: level_db ${v.level_db} is louder than the voice`);
  return out;
}

const sha = (o) => crypto.createHash("sha256").update(JSON.stringify(o)).digest("hex").slice(0, 16);

export function readSound(dir) {
  const f = path.join(dir, "audio", "sound.json");
  if (!fs.existsSync(f)) throw new Error(`no ${path.relative(ROOT, f)}: write the cue sheet first (see skills/score-and-sfx/SKILL.md)`);
  const s = JSON.parse(fs.readFileSync(f, "utf8"));
  return {
    palette: s.palette || "",
    compose: s.compose || null,
    music: (s.music || []).map((m) => ({ ...DEFAULTS.music, ...m })),
    beds: (s.beds || []).map((b) => ({ ...DEFAULTS.bed, ...b })),
    sfx: Object.fromEntries(Object.entries(s.sfx || {}).map(([k, v]) => [k, { ...DEFAULTS.sfx, ...v }])),
    library: Object.fromEntries(Object.entries(s.library || {}).map(([k, v]) => [k, { ...DEFAULTS.library, ...v }])),
    duck: { ...DEFAULTS.duck, ...(s.duck || {}) },
    master: { ...DEFAULTS.master, ...(s.master || {}) },
  };
}

export const musicPrompt = (sound, cue) =>
  [sound.palette, cue.prompt, "Instrumental only, no vocals, no lyrics."].filter(Boolean).join(". ").replace(/\.\./g, ".");

export function libFile(id, root = LIB) {
  return path.join(root, `${id}.mp3`);
}

/** Resolve the cue sheet against a compiled film. Pure: no API, no writes. */
export function resolvePlan(film, sound, { dir, libRoot = LIB } = {}) {
  const problems = [];
  const span = [0, film.duration];
  const at = (cue) => film.timing.resolve(cue, span);

  const music = sound.music.map((cue) => {
    const start = at(cue.from);
    const end = Math.min(at(cue.to), film.duration);
    if (!(end > start)) problems.push(`music ${cue.id}: empty span ${cue.from} -> ${cue.to}`);
    const genSeconds = Math.min(600, Math.max(3, Math.ceil(end - start + cue.fade_out + cue.xfade + 3)));
    if (cue.engine === "code") {
      // composed in code (compose.mjs): free, keyed on the spec and the beat sheet, never sent to ElevenLabs
      const spec = { ...(sound.compose || {}), ...(cue.compose || {}) };
      const key = codeKey(spec, JSON.parse(fs.readFileSync(path.join(dir, "audio", "timing.json"), "utf8")));
      const file = path.join(dir, "audio", "music", `${cue.id}.wav`);
      const side = file.replace(/\.wav$/, ".json");
      const meta = fs.existsSync(file) && fs.existsSync(side) ? JSON.parse(fs.readFileSync(side, "utf8")) : null;
      const state = meta ? (meta.key === key ? "cached" : "stale (re-run compose.mjs)") : "new (run compose.mjs)";
      return { ...cue, start, end, genSeconds, prompt: "(composed in code)", key, file, state, dips: [] };
    }
    const prompt = musicPrompt(sound, cue);
    const key = sha({ prompt, genSeconds, model: cue.model });
    const file = path.join(dir, "audio", "music", `${cue.id}.mp3`);
    const side = file.replace(/\.mp3$/, ".json");
    let state = "new";
    if (fs.existsSync(file) && fs.existsSync(side)) {
      const meta = JSON.parse(fs.readFileSync(side, "utf8"));
      // genSeconds carries a 3 s generation margin; a take is only too short when it can't cover
      // the span plus its fade/crossfade tail (a re-voice that moves a span by a second or two
      // must not force a regeneration).
      const needSeconds = end - start + cue.fade_out + cue.xfade;
      state = meta.key === key ? "cached" : meta.prompt !== prompt ? "stale (prompt changed)" : meta.genSeconds < needSeconds ? "stale (span grew)" : "cached";
    }
    // dips: [{ from, to, db = -60, ramp = 0.3 }] drop the cue's level between two cues (exact
    // silences for guess boxes when the music model ignores timing). Mix-only: not in the key.
    const dips = (cue.dips || []).map((d) => {
      const a = at(d.from), b = at(d.to);
      if (!(b > a)) problems.push(`music ${cue.id}: empty dip ${d.from} -> ${d.to}`);
      return { from: a, to: b, db: d.db ?? -60, ramp: d.ramp ?? 0.3 };
    });
    return { ...cue, start, end, genSeconds, prompt, key, file, state, dips };
  });

  const seqIds = new Set(film.sequences.map((s) => s.id));
  const beds = sound.beds.map((b) => {
    if (!seqIds.has(b.seq)) problems.push(`bed for unknown sequence ${b.seq}`);
    const seq = film.sequences.find((s) => s.id === b.seq);
    return { ...b, start: seq?.start ?? 0, end: seq?.end ?? 0 };
  });

  // Warnings never block generation or the mix: a mapping no scene uses yet is normal while
  // scenes are still being built.
  const warnings = [];
  const sfx = [];
  for (const e of film.events.filter((x) => x.sfx)) {
    const spec = sound.sfx[e.sfx];
    if (!spec) {
      problems.push(`event "${e.sfx}" at ${e.at} (${e.seq}) has no entry in sound.json sfx`);
      continue;
    }
    sfx.push({ name: e.sfx, cue: e.at, seq: e.seq, t: e.t + spec.offset, ...spec });
  }
  for (const [name, spec] of Object.entries(sound.sfx)) {
    if (!film.events.some((e) => e.sfx === name)) warnings.push(`sfx "${name}" is in sound.json but no scene event uses it (yet)`);
    if (!spec.lib) problems.push(`sfx "${name}" needs a lib id (category/slug)`);
  }

  const libIds = [...new Set([...beds.map((b) => b.lib), ...sfx.map((s) => s.lib)])].filter(Boolean);
  const library = libIds.map((id) => {
    const file = libFile(id, libRoot);
    const req = sound.library[id];
    const exists = fs.existsSync(file);
    if (!exists && !req) problems.push(`library item ${id} is not in assets/sfx and has no generation request in sound.json library`);
    if (req && !(req.duration >= 0.5 && req.duration <= 30)) problems.push(`library ${id}: duration must be 0.5-30 s`);
    const bedUse = beds.filter((b) => b.lib === id);
    if (req && bedUse.length && !req.loop) problems.push(`library ${id} is used as a bed: set "loop": true`);
    return { id, file, exists, ...(req || {}) };
  });
  // Every other generation request is planned too: alternate takes (a picker chooses one later) and
  // effects for events not in the scenes yet. They are generated and estimated, but not mixed.
  const extra = Object.entries(sound.library)
    .filter(([id]) => !libIds.includes(id))
    .map(([id, req]) => {
      const file = libFile(id, libRoot);
      if (!(req.duration >= 0.5 && req.duration <= 30)) problems.push(`library ${id}: duration must be 0.5-30 s`);
      return { id, file, exists: fs.existsSync(file), unused: true, ...req };
    });

  problems.push(...levelProblems(sound, { noVoice: film.timing.json?.source === "beatsheet" }));
  const newMusic = music.filter((m) => m.state !== "cached" && m.engine !== "code");
  const newLib = [...library, ...extra].filter((l) => !l.exists && l.duration);
  const musicSeconds = newMusic.reduce((n, m) => n + m.genSeconds, 0);
  const sfxSeconds = newLib.reduce((n, l) => n + l.duration, 0);
  const credits = Math.ceil(musicSeconds * RATES.musicPerSecond + sfxSeconds * RATES.sfxPerSecond);
  return { music, beds, sfx, library, extra, newMusic, newLib, musicSeconds, sfxSeconds, credits, problems, warnings };
}

function planMarkdown(slug, film, p, sub) {
  const f = (t) => `${t.toFixed(2)} s`;
  return [
    `# Sound plan: ${slug}`,
    "",
    `Film ${f(film.duration)} · ${p.music.length} music cue(s) · ${p.beds.length} bed(s) · ${p.sfx.length} spot effect(s) · library items ${p.library.length} (${p.library.filter((l) => l.exists).length} reused)`,
    "",
    "| music | span | generate | state | prompt |",
    "|---|---|---|---|---|",
    ...p.music.map((m) => `| ${m.id} | ${m.from} → ${m.to} (${f(m.start)}–${f(m.end)}) | ${m.genSeconds} s | ${m.state} | ${m.prompt.slice(0, 90).replace(/\|/g, "/")}… |`),
    "",
    "| bed | sequence | span | library | level |",
    "|---|---|---|---|---|",
    ...p.beds.map((b) => `| ${b.lib} | ${b.seq} | ${f(b.start)}–${f(b.end)} | ${p.library.find((l) => l.id === b.lib)?.exists ? "reused" : "new"} | voice ${b.level_db} dB |`),
    "",
    "| spot effect | cue | at | library | align | level |",
    "|---|---|---|---|---|---|",
    ...p.sfx.map((s) => `| ${s.name} | ${s.cue} (${s.seq}) | ${f(s.t)} | ${s.lib} | ${s.align} | voice ${s.level_db} dB |`),
    "",
    ...(p.extra.length
      ? [`Library requests no event or bed uses yet (alternate takes, unbuilt scenes): ${p.extra.length} (${p.extra.filter((l) => !l.exists).length} to generate). They are generated and estimated with the rest, never mixed.`, ""]
      : []),
    `To generate: ${p.newMusic.length} music cue(s), ${p.musicSeconds} s at ~${RATES.musicPerSecond} credits/s; ` +
      `${p.newLib.length} library effect(s), ${Math.round(p.sfxSeconds * 10) / 10} s at ${RATES.sfxPerSecond} credits/s. **Ceiling ~${p.credits} credits** (list rates ${RATES.asOf}; this pay-as-you-go account has been billed below list).`,
    sub ? `Account: ${sub.tier}, ${sub.used} of ${sub.limit} credits used, ${sub.remaining} remaining.` : "Account: balance not readable with this key.",
    ...(p.problems.length ? ["", "Problems:", ...p.problems.map((x) => `- ${x}`)] : []),
    ...(p.warnings.length ? ["", `Warnings (do not block): ${p.warnings.length}`, ...p.warnings.map((x) => `- ${x}`)] : []),
    "",
  ].join("\n");
}

function loadEnv() {
  const f = path.join(ROOT, ".env");
  if (!fs.existsSync(f)) return;
  for (const line of fs.readFileSync(f, "utf8").split("\n")) {
    const m = /^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/.exec(line);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
}

function args(argv) {
  const out = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith("--")) {
      const v = argv[i + 1];
      if (v != null && !v.startsWith("--")) {
        out[a.slice(2)] = v;
        i++;
      } else out[a.slice(2)] = true;
    } else out._.push(a);
  }
  return out;
}

async function measured(provider, fn) {
  const before = await provider.subscription();
  const r = await fn();
  const after = await provider.subscription();
  return { r, creditsUsed: before && after ? after.used - before.used : null, plan: after?.tier ?? before?.tier ?? null };
}

async function main() {
  const A = args(process.argv.slice(2));
  const dir = A._[0] && path.resolve(A._[0]);
  if (!dir) {
    console.error("usage: node skills/score-and-sfx/scripts/sound.mjs films/<channel>/<slug> [--generate --yes] [--max-credits N] [--redo id]");
    process.exit(2);
  }
  loadEnv();
  const { loadFilm } = await import(pathToFileURL(path.join(ROOT, "toolkits/pixel-space/render/load.mjs")).href);
  const loaded = await loadFilm(dir);
  if (loaded.film.timing.synthetic) console.warn("WARNING: audio/timing.json is synthetic; run the voiceover first so cues match the real narration.");
  const sound = readSound(dir);
  if (A.redo) {
    const side = [path.join(dir, "audio", "music", `${A.redo}.json`), libFile(A.redo).replace(/\.mp3$/, ".json")].find((f) => fs.existsSync(f));
    if (!side) throw new Error(`--redo ${A.redo}: nothing generated under that id`);
    fs.renameSync(side.replace(/\.json$/, ".mp3"), side.replace(/\.json$/, `.replaced-${Date.now()}.mp3`));
    console.log(`${A.redo}: previous take kept as .replaced-*.mp3; it will be regenerated`);
  }
  const p = resolvePlan(loaded.film, sound, { dir });
  const { elevenlabsAudio } = await import("./providers/elevenlabs.mjs");
  const provider = elevenlabsAudio({ apiKey: process.env.ELEVENLABS_API_KEY });
  const sub = await provider.subscription();
  const md = planMarkdown(loaded.slug, loaded.film, p, sub);
  fs.writeFileSync(path.join(dir, "audio", "sound-plan.md"), md);
  console.log(md);
  if (p.problems.length) process.exit(1);
  if (!p.newMusic.length && !p.newLib.length) return console.log("Everything is generated. Next: node skills/score-and-sfx/scripts/mix.mjs " + path.relative(ROOT, dir));
  if (!A.generate) return console.log("DRY RUN: nothing generated. Re-run with --generate --yes after the owner approves the estimate.");
  if (!A.yes) throw new Error("REFUSED: --generate needs --yes (the owner must approve the estimate above)");
  if (A["max-credits"] && p.credits > Number(A["max-credits"])) throw new Error(`REFUSED: estimate ${p.credits} > --max-credits ${A["max-credits"]}`);
  if (sub && p.credits > sub.remaining) throw new Error(`REFUSED: estimate ${p.credits} > ${sub.remaining} credits remaining`);

  for (const l of p.newLib) {
    process.stdout.write(`sfx ${l.id} (${l.duration} s)… `);
    const { r, creditsUsed, plan } = await measured(provider, () =>
      provider.sfx({ text: l.prompt, duration: l.duration, promptInfluence: l.prompt_influence, loop: l.loop, modelId: l.model }),
    );
    fs.mkdirSync(path.dirname(l.file), { recursive: true });
    fs.writeFileSync(l.file, r.audio);
    fs.writeFileSync(l.file.replace(/\.mp3$/, ".json"), JSON.stringify({
      id: l.id, description: l.description || l.prompt, tags: l.tags || [], duration: l.duration, loopable: !!l.loop,
      prompt: l.prompt, model: l.model, prompt_influence: l.prompt_influence, format: r.format,
      provider: "elevenlabs", endpoint: "POST /v1/sound-generation", requestId: r.requestId, headers: r.headers,
      creditsUsed, plan, generatedAt: new Date().toISOString(), films: [loaded.slug],
    }, null, 2) + "\n");
    console.log(`ok${creditsUsed != null ? ` (${creditsUsed} credits)` : ""}`);
  }
  for (const m of p.newMusic) {
    process.stdout.write(`music ${m.id} (${m.genSeconds} s)… `);
    const { r, creditsUsed, plan } = await measured(provider, () =>
      provider.music({ prompt: m.prompt, lengthMs: m.genSeconds * 1000, modelId: m.model }),
    );
    fs.mkdirSync(path.dirname(m.file), { recursive: true });
    fs.writeFileSync(m.file, r.audio);
    fs.writeFileSync(m.file.replace(/\.mp3$/, ".json"), JSON.stringify({
      id: m.id, key: m.key, prompt: m.prompt, genSeconds: m.genSeconds, model: m.model, instrumental: true, format: r.format,
      provider: "elevenlabs", endpoint: "POST /v1/music", songId: r.songId, requestId: r.requestId, headers: r.headers,
      creditsUsed, plan, generatedAt: new Date().toISOString(), film: loaded.slug,
    }, null, 2) + "\n");
    console.log(`ok${creditsUsed != null ? ` (${creditsUsed} credits)` : ""}`);
  }
  // record which films use each reused library item
  for (const l of p.library.filter((x) => x.exists)) {
    const side = l.file.replace(/\.mp3$/, ".json");
    if (!fs.existsSync(side)) continue;
    const meta = JSON.parse(fs.readFileSync(side, "utf8"));
    if (!(meta.films || []).includes(loaded.slug)) fs.writeFileSync(side, JSON.stringify({ ...meta, films: [...(meta.films || []), loaded.slug] }, null, 2) + "\n");
  }
  // The balance lags a few seconds behind each call, so measure the run as a whole once it settles.
  await new Promise((r) => setTimeout(r, 8000));
  const end = await provider.subscription();
  const runTotal = sub && end ? end.used - sub.used : null;
  const log = path.join(dir, "audio", "sound-spend.json");
  const prev = fs.existsSync(log) ? JSON.parse(fs.readFileSync(log, "utf8")) : [];
  prev.push({ at: new Date().toISOString(), estimate: p.credits, creditsUsed: runTotal, items: [...p.newLib.map((l) => l.id), ...p.newMusic.map((m) => m.id)] });
  fs.writeFileSync(log, JSON.stringify(prev, null, 2) + "\n");
  console.log(`\nGenerated. Credits used this run (balance before vs ~8 s after): ${runTotal ?? "unknown"} (estimate ceiling ${p.credits}). ` +
    `Logged in audio/sound-spend.json. Next: node skills/score-and-sfx/scripts/mix.mjs ${path.relative(ROOT, dir)}`);
}

if (import.meta.url === pathToFileURL((await import("node:fs")).realpathSync(process.argv[1])).href) {
  main().catch((e) => {
    console.error(e.stack || String(e));
    process.exit(1);
  });
}
