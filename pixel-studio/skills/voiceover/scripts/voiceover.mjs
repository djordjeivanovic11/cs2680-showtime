// Narration for a film: script.md -> ElevenLabs -> audio/narration.wav,
// audio/timing.json (words, beats, acts), out/captions.srt, audio/voice-qa.md.
//
//   node skills/voiceover/scripts/voiceover.mjs films/<channel>/<slug>                  # DRY RUN: plan + credit estimate (free)
//   node skills/voiceover/scripts/voiceover.mjs films/<channel>/<slug> --generate --yes # generate uncached chunks, then assemble
//   node skills/voiceover/scripts/voiceover.mjs films/<channel>/<slug> --redo c03 --generate --yes   # retake one chunk
//   node skills/voiceover/scripts/voiceover.mjs films/<channel>/<slug> --assemble       # rebuild outputs from the cache only
//   options: --model <id> --voice <id> --max-credits <n>
//
// Never generates without --generate AND --yes. Show the dry-run estimate to
// the owner and get approval before passing --yes.
//
// Chunks: one per paragraph by default. A film may opt into merging short
// adjacent paragraphs into semantic passages; explicit pauses and act breaks
// stay hard boundaries. Passages split at sentences above --max-chunk chars
// (default 2400), and use previous_text / next_text for continuity and a
// fixed seed. Each chunk is cached under a hash of its text, context, voice,
// model, settings and seed, so unchanged chunks are never regenerated.
// Pauses between paragraphs and acts are inserted at assembly, sample-
// accurately, and included in the timing.

import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";
import { mergeShortParagraphs, parseScript } from "./parse-script.mjs";
import { normalizeTokens } from "./normalize.mjs";
import { elevenlabs } from "./providers/elevenlabs.mjs";
import { decodeToPcm, writeWav, assemble, analyze, loudness, SR } from "./audio.mjs";
import { buildCues, toSrt } from "./captions.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");

const DEFAULT_VOICE = {
  provider: "elevenlabs",
  voice_id: "JBFqnCBsd6RMkjVDRZzb",
  voice_name: "George - Warm, Captivating Storyteller (ElevenLabs stock voice; placeholder until the owner picks)",
  model_id: "eleven_v4",
  fallback_model_id: "eleven_multilingual_v2",
  voice_settings: { stability: 0.5, similarity_boost: 0.75, speed: 1.0 },
  seed: 42,
  wpm_estimate: 150,
  pause: { lead: 0.4, paragraph: 0.6, act: 1.2, tail: 1.0 },
  pronunciations: {},
  merge_short_paragraphs_chars: 0,
};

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

function loadEnv() {
  const f = path.join(ROOT, ".env");
  if (!fs.existsSync(f)) return;
  for (const line of fs.readFileSync(f, "utf8").split("\n")) {
    const m = /^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/.exec(line);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
}

const sha = (o) => crypto.createHash("sha256").update(JSON.stringify(o)).digest("hex");

/** Split a paragraph's tokens into chunks no longer than maxChars of spoken text. */
function chunkParagraph(tokens, spoken, maxChars) {
  const out = [];
  let cur = [];
  let len = 0;
  tokens.forEach((t, i) => {
    cur.push(i);
    len += spoken[i].length + 1;
    const sentenceEnd = /[.!?…]["”’)]*$/.test(t.text);
    if (len > maxChars * 0.8 && sentenceEnd && i < tokens.length - 1) {
      out.push(cur);
      cur = [];
      len = 0;
    }
  });
  if (cur.length) out.push(cur);
  return out;
}

/** Map each character of `sent` to an index in alignment.characters (or -1). */
function charMap(sent, chars) {
  const map = new Int32Array(sent.length).fill(-1);
  let j = 0;
  for (let i = 0; i < sent.length && j < chars.length; i++) {
    if (sent[i] === chars[j]) {
      map[i] = j++;
      continue;
    }
    if (/\s/.test(sent[i])) continue;
    let k = j;
    while (k < chars.length && k < j + 6 && chars[k] !== sent[i]) k++;
    if (k < chars.length && chars[k] === sent[i]) {
      map[i] = k;
      j = k + 1;
    }
  }
  return map;
}

async function main() {
  const A = args(process.argv.slice(2));
  const dir = A._[0] && path.resolve(A._[0]);
  if (!dir || !fs.existsSync(path.join(dir, "script.md"))) {
    console.error("usage: node skills/voiceover/scripts/voiceover.mjs films/<channel>/<slug> [--generate --yes] [--redo c03] [--assemble]");
    process.exit(2);
  }
  loadEnv();
  const audioDir = path.join(dir, "audio");
  const chunkDir = path.join(audioDir, "chunks");
  fs.mkdirSync(chunkDir, { recursive: true });
  const voiceFile = path.join(audioDir, "voice.json");
  if (!fs.existsSync(voiceFile)) fs.writeFileSync(voiceFile, JSON.stringify(DEFAULT_VOICE, null, 2) + "\n");
  const voice = { ...DEFAULT_VOICE, ...JSON.parse(fs.readFileSync(voiceFile, "utf8")) };
  if (A.model) voice.model_id = A.model;
  if (A.voice) voice.voice_id = A.voice;
  const pause = { ...DEFAULT_VOICE.pause, ...voice.pause };

  // 1. Script -> paragraphs -> chunks of tokens with spoken forms.
  const scriptParagraphs = parseScript(fs.readFileSync(path.join(dir, "script.md"), "utf8"));
  const paragraphs = mergeShortParagraphs(scriptParagraphs, Number(voice.merge_short_paragraphs_chars || 0));
  const maxChunk = Number(A["max-chunk"] || 2400);
  const chunks = [];
  let pauseBefore = null;
  // voice.json "context_without_aliases": true sends neighbours' context text without the
  // pronunciation aliases, so adding an alias re-generates only the chunks containing that word
  // (otherwise each neighbour's cache key changes too). Opt-in: it keeps older films' caches valid.
  const plain = voice.context_without_aliases ? (toks) => normalizeTokens(toks, {}) : null;
  for (const p of paragraphs) {
    const spoken = normalizeTokens(p.tokens, voice.pronunciations || {});
    const unaliased = plain ? plain(p.tokens) : spoken;
    chunkParagraph(p.tokens, spoken, maxChunk).forEach((idxs, k) => {
      const toks = idxs.map((i) => ({ ...p.tokens[i], spoken: spoken[i] }));
      let text = "";
      for (const t of toks) {
        t.span = [text.length ? text.length + 1 : 0, 0];
        text += (text.length ? " " : "") + t.spoken;
        t.span[1] = text.length;
      }
      const contextText = idxs.map((i) => unaliased[i]).join(" ");
      chunks.push({ act: k === 0 ? p.act : null, firstInParagraph: k === 0, pauseBefore: k === 0 ? pauseBefore : null, tokens: toks, text, contextText, voiceName: p.voice || null });
    });
    pauseBefore = p.pauseAfter ?? null;
  }
  // Silence before chunk i: lead, act, a script {pause Ns}, paragraph, or a short in-paragraph gap.
  const gapBefore = (c, i) =>
    i === 0 ? pause.lead : c.act ? Math.max(pause.act, c.pauseBefore ?? 0) : c.firstInParagraph ? c.pauseBefore ?? pause.paragraph : 0.15;
  // A paragraph tagged `<!-- voice: name -->` uses voice.json "voices"[name] over the defaults
  // (another speaker in the same film); context text is only shared between chunks of one voice.
  const voiceFor = (name) => {
    if (!name) return voice;
    const v = (voice.voices || {})[name];
    if (!v) throw new Error(`script.md uses voice "${name}" but audio/voice.json has no voices.${name}`);
    return { ...voice, ...v, voice_settings: { ...voice.voice_settings, ...(v.voice_settings || {}) } };
  };
  chunks.forEach((c, i) => {
    c.id = `c${String(i + 1).padStart(2, "0")}`;
    c.voice = voiceFor(c.voiceName);
    const same = (j) => j >= 0 && j < chunks.length && chunks[j].voiceName === c.voiceName;
    c.previousText = same(i - 1) ? chunks[i - 1].contextText.slice(-400) : null;
    c.nextText = same(i + 1) ? chunks[i + 1].contextText.slice(0, 400) : null;
    const v = c.voice;
    c.key = sha({ text: c.text, prev: c.previousText, next: c.nextText, voice: v.voice_id, model: v.model_id, settings: v.voice_settings, seed: v.seed, ...(v.language_code ? { lang: v.language_code } : {}) }).slice(0, 16);
    c.meta = path.join(chunkDir, `${c.key}.json`);
    c.cached = fs.existsSync(c.meta);
  });
  if (A.redo) {
    const c = chunks.find((x) => x.id === A.redo);
    if (!c) throw new Error(`--redo ${A.redo}: no such chunk (have ${chunks.map((x) => x.id).join(", ")})`);
    c.cached = false;
    c.redo = true;
  }

  const words = chunks.reduce((n, c) => n + c.tokens.length, 0);
  const pauseTotal = pause.tail + chunks.reduce((s, c, i) => s + gapBefore(c, i), 0);
  const estDuration = (words / voice.wpm_estimate) * 60 + pauseTotal;

  // 2. Plan and cost (free API reads).
  const provider = elevenlabs({ apiKey: process.env.ELEVENLABS_API_KEY });
  let models = [];
  let sub = null;
  let voiceInfo = null;
  if (!A.assemble) {
    [models, sub, voiceInfo] = await Promise.all([provider.models(), provider.subscription(), provider.voice(voice.voice_id)]);
  }
  const model = models.find((m) => m.id === voice.model_id);
  if (!A.assemble && !model) throw new Error(`model ${voice.model_id} is not available (have: ${models.map((m) => m.id).join(", ")})`);
  const todo = chunks.filter((c) => !c.cached);
  const newChars = todo.reduce((n, c) => n + c.text.length, 0);
  const credits = model ? Math.ceil(newChars * model.costPerChar) : 0;
  for (const c of chunks) if (model && c.text.length > model.maxChars) throw new Error(`${c.id} is ${c.text.length} chars, over ${model.id}'s ${model.maxChars} limit`);

  const planLines = [
    `# Voice plan: ${path.basename(dir)}`,
    "",
    `Voice: ${voiceInfo ? voiceInfo.name : voice.voice_name} (\`${voice.voice_id}\`) · model \`${voice.model_id}\`${model ? ` (${model.costPerChar} credit/char, max ${model.maxChars} chars/request)` : ""} · seed ${voice.seed}`,
    `Script: ${scriptParagraphs.length} paragraphs${paragraphs.length !== scriptParagraphs.length ? ` merged into ${paragraphs.length} voice passages` : ""}, ${chunks.length} chunks, ${words} words, ${chunks.reduce((n, c) => n + c.text.length, 0)} spoken characters; estimated ${estDuration.toFixed(1)} s at ${voice.wpm_estimate} wpm plus pauses.`,
    "",
    "| chunk | chars | words | status | opening |",
    "|---|---|---|---|---|",
    ...chunks.map((c) => `| ${c.id}${c.act ? ` (act ${c.act.n})` : ""}${c.voiceName ? ` [${c.voiceName}]` : ""} | ${c.text.length} | ${c.tokens.length} | ${c.cached ? "cached" : c.redo ? "**retake**" : "**new**"} | ${c.text.slice(0, 60).replace(/\|/g, "/")}… |`),
    "",
    `To generate: ${todo.length} chunk(s), ${newChars} characters, **~${credits} credits** (${model ? model.costPerChar : "?"} × chars; context text is not billed, verify against the account).`,
    sub ? `Account: ${sub.tier}, ${sub.used} of ${sub.limit} credits used this period, ${sub.remaining} remaining.` : "Account: subscription endpoint not readable with this key.",
    "",
  ];
  fs.writeFileSync(path.join(audioDir, "voice-plan.md"), planLines.join("\n"));
  console.log(planLines.join("\n"));

  // 3. Generate (only with --generate --yes).
  if (todo.length && !A.assemble) {
    if (!A.generate) {
      console.log("DRY RUN: nothing generated. Re-run with --generate --yes after the estimate is approved.");
      process.exit(0);
    }
    if (!A.yes) {
      console.error("REFUSED: --generate needs --yes (the owner must approve the estimate above).");
      process.exit(3);
    }
    if (A["max-credits"] && credits > Number(A["max-credits"])) {
      console.error(`REFUSED: estimate ${credits} > --max-credits ${A["max-credits"]}.`);
      process.exit(3);
    }
    if (sub && credits > sub.remaining) {
      console.error(`REFUSED: estimate ${credits} > ${sub.remaining} credits remaining.`);
      process.exit(3);
    }
    const settingsFor = (v) => {
      const st = { ...v.voice_settings };
      if (!model.canUseStyle) delete st.style;
      if (!model.canUseSpeakerBoost) delete st.use_speaker_boost;
      return st;
    };
    const provFile = path.join(audioDir, "provenance.json");
    const provenance = fs.existsSync(provFile) ? JSON.parse(fs.readFileSync(provFile, "utf8")) : [];
    for (const c of todo) {
      process.stdout.write(`generating ${c.id} (${c.text.length} chars)… `);
      const settings = settingsFor(c.voice);
      const r = await provider.synthesize({
        text: c.text,
        voiceId: c.voice.voice_id,
        modelId: c.voice.model_id,
        settings,
        seed: c.voice.seed,
        languageCode: c.voice.language_code,
        previousText: c.previousText,
        nextText: c.nextText,
      });
      const ext = r.format.startsWith("pcm") ? "pcm" : r.format.startsWith("mp3") ? "mp3" : r.format.split("_")[0];
      const audioFile = path.join(chunkDir, `${c.key}.${ext}`);
      fs.writeFileSync(audioFile, r.audio);
      const meta = {
        id: c.id,
        key: c.key,
        text: c.text,
        audio: path.basename(audioFile),
        format: r.format,
        refusedFormats: r.refusedFormats,
        alignment: r.alignment,
        normalizedAlignment: r.normalizedAlignment,
        requestId: r.requestId,
        characterCost: Number.isFinite(r.characterCost) ? r.characterCost : null,
      };
      fs.writeFileSync(c.meta, JSON.stringify(meta));
      provenance.push({
        chunk: c.id,
        key: c.key,
        provider: "elevenlabs",
        endpoint: "POST /v1/text-to-speech/{voice_id}/with-timestamps",
        model: c.voice.model_id,
        voice: { id: c.voice.voice_id, name: c.voiceName ? c.voice.voice_name || c.voiceName : voiceInfo?.name || voice.voice_name },
        settings,
        seed: voice.seed,
        format: r.format,
        requestId: r.requestId,
        characters: c.text.length,
        creditsReported: meta.characterCost,
        plan: sub?.tier || null,
        generatedAt: new Date().toISOString(),
      });
      fs.writeFileSync(provFile, JSON.stringify(provenance, null, 2) + "\n");
      c.cached = true;
      console.log(`ok (${r.format}${r.refusedFormats.length ? `; plan refused ${r.refusedFormats.join(", ")}` : ""}${meta.characterCost != null ? `; ${meta.characterCost} credits` : ""})`);
    }
  }
  if (chunks.some((c) => !c.cached)) {
    console.log("Some chunks are not generated yet; nothing to assemble.");
    process.exit(0);
  }

  // 4. Assemble narration.wav sample-accurately with pauses.
  const parts = [];
  for (const [i, c] of chunks.entries()) {
    c.m = JSON.parse(fs.readFileSync(c.meta, "utf8"));
    const samples = await decodeToPcm(path.join(chunkDir, c.m.audio), c.m.format);
    parts.push({ samples, padBefore: gapBefore(c, i) });
    c.duration = samples.length / SR;
  }
  const { samples, offsets } = assemble(parts, pause.tail);
  const narrationFile = path.join(audioDir, "narration.wav");
  writeWav(narrationFile, samples);
  const duration = samples.length / SR;

  // 5. Timing: character alignment -> word times -> beats and acts.
  const wordsOut = [];
  const beats = {};
  const acts = {};
  const alignIssues = [];
  chunks.forEach((c, ci) => {
    const al = c.m.alignment;
    const off = offsets[ci];
    const chars = al.characters;
    const st = al.character_start_times_seconds;
    const en = al.character_end_times_seconds;
    if (chars.join("") !== c.text) alignIssues.push(`${c.id}: aligned text differs from sent text (${chars.length} vs ${c.text.length} chars); mapped by resync`);
    for (let k = 1; k < st.length; k++) if (st[k] + 1e-6 < st[k - 1]) alignIssues.push(`${c.id}: start times go backwards at char ${k}`);
    if (en.length && en[en.length - 1] > c.duration + 0.15) alignIssues.push(`${c.id}: alignment ends at ${en[en.length - 1].toFixed(2)} s, audio is ${c.duration.toFixed(2)} s`);
    const map = charMap(c.text, chars);
    c.tokens.forEach((t) => {
      let s = null;
      let e = null;
      for (let i = t.span[0]; i < t.span[1]; i++) {
        if (map[i] < 0 || !/[\p{L}\p{N}]/u.test(c.text[i])) continue;
        if (s == null) s = st[map[i]];
        e = en[map[i]];
      }
      if (s == null) {
        alignIssues.push(`${c.id}: no alignment for "${t.text}"`);
        const prev = wordsOut[wordsOut.length - 1];
        s = e = prev ? prev.end - off : 0;
      }
      const w = { w: t.text, start: +(off + s).toFixed(3), end: +(off + Math.max(s, e)).toFixed(3), chunk: c.id };
      if (t.spoken !== t.text) w.said = t.spoken;
      wordsOut.push(w);
      for (const b of t.beats) beats[b] = w.start;
    });
    if (c.act) {
      const first = wordsOut.find((w) => w.chunk === c.id);
      const beat = c.tokens[0].beats[0] || null;
      acts[`act${c.act.n}`] = { n: c.act.n, title: c.act.title, beat, t: c.act.n === 0 || ci === 0 ? 0 : first.start };
    }
  });
  if (!("b1" in beats) && wordsOut.length) alignIssues.push("script has no [b1]");
  const timing = {
    source: "elevenlabs",
    synthetic: false,
    model: voice.model_id,
    voice: { id: voice.voice_id, name: voiceInfo?.name || voice.voice_name },
    duration: +duration.toFixed(3),
    beats,
    acts,
    chunks: chunks.map((c, i) => ({ id: c.id, start: +offsets[i].toFixed(3), end: +(offsets[i] + c.duration).toFixed(3) })),
    words: wordsOut,
  };
  fs.writeFileSync(path.join(audioDir, "timing.json"), JSON.stringify(timing, null, 1) + "\n");

  // 6. Captions.
  const outDir = path.join(dir, "out");
  fs.mkdirSync(outDir, { recursive: true });
  const cues = buildCues(wordsOut);
  fs.writeFileSync(path.join(outDir, "captions.srt"), toSrt(cues));

  // 7. QA.
  const speech = chunks.reduce((s, c) => s + c.duration, 0);
  const wpm = (words / speech) * 60;
  const inner = chunks.map((c, i) => [offsets[i] + 0.3, offsets[i] + c.duration - 0.3]);
  const an = analyze(samples, { windows: inner });
  const loud = await loudness(narrationFile);
  const beatOrder = Object.entries(beats).sort((a, b) => a[1] - b[1]);
  const beatGaps = beatOrder.slice(1).map(([id, t], i) => [id, t - beatOrder[i][1]]);
  const longGaps = beatGaps.filter(([, g]) => g > 8);
  const ratio = duration / estDuration;
  const checks = [
    ["Duration vs estimate", `${duration.toFixed(2)} s vs ${estDuration.toFixed(2)} s estimated (${(ratio * 100).toFixed(0)}%)`, ratio > 0.8 && ratio < 1.25],
    ["Pace", `${wpm.toFixed(0)} wpm over ${speech.toFixed(1)} s of speech (target 135-165)`, wpm >= 125 && wpm <= 175],
    ["Long silences inside chunks (>1.2 s)", an.silences.length ? an.silences.map(([a, b]) => `${a.toFixed(2)}-${b.toFixed(2)} s`).join(", ") : "none", an.silences.length === 0],
    ["Clipping", `peak ${an.peakDb.toFixed(1)} dBFS, ${an.clipped} samples at full scale`, an.clipped === 0],
    ["Alignment sanity", alignIssues.length ? alignIssues.join("; ") : "monotonic, inside each chunk, every word timed", alignIssues.length === 0],
    ["Beats", `${beatOrder.length} beats; gaps ${beatGaps.length ? `${Math.min(...beatGaps.map((g) => g[1])).toFixed(1)}-${Math.max(...beatGaps.map((g) => g[1])).toFixed(1)} s` : "-"}${longGaps.length ? `; over 8 s: ${longGaps.map(([id, g]) => `${id} ${g.toFixed(1)} s`).join(", ")}` : ""}`, longGaps.length === 0],
    ["Loudness (narration only, before the mix)", `${loud.lufs} LUFS integrated, true peak ${loud.truePeak} dBTP`, true],
    ["Pronunciation (speech-to-text)", "not run: this API key has no Speech-to-Text access; listen to names manually", true],
  ];
  const qa = [
    `# Voice QA: ${path.basename(dir)}`,
    "",
    `Voice ${timing.voice.name} · model ${voice.model_id} · ${chunks.length} chunks · ${words} words · ${duration.toFixed(2)} s · ${cues.length} caption cues`,
    "",
    "| check | result | |",
    "|---|---|---|",
    ...checks.map(([k, v, ok]) => `| ${k} | ${v} | ${ok ? "ok" : "**check**"} |`),
    "",
    "Spoken forms that differ from the script (verify these by ear):",
    "",
    ...wordsOut.filter((w) => w.said).map((w) => `- ${w.w} → "${w.said}"`),
    "",
  ].join("\n");
  fs.writeFileSync(path.join(audioDir, "voice-qa.md"), qa);
  console.log("\n" + qa);
  console.log(`wrote ${path.relative(ROOT, narrationFile)}, ${path.relative(ROOT, path.join(audioDir, "timing.json"))}, ${path.relative(ROOT, path.join(outDir, "captions.srt"))}`);
}

main().catch((e) => {
  console.error(e.stack || String(e));
  process.exit(1);
});
