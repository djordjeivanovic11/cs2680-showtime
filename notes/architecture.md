# Architecture map: Showtime / Why Arcade (CS2680 final, product track)

Written 2026-12-03 from the private studio repository (branch `creativity-character-gimli-glider`, clean tree at
start), not from this repository: paths such as `ops/`, `docs/`, `.claude/`, `CLAUDE.md` and `films/why-arcade/` are in that
repository. The plugin in `pixel-studio/` is the shareable part of it. Every number has its source (a path or the
command that produced it). Anything not measured is said to be not measured. No video was rendered and no paid
API was called to write it.

Hardware/software for every measurement below: Apple M2 Max, 12 cores (`sysctl -n machdep.cpu.brand_string`,
`sysctl -n hw.ncpu`), Node v20.19.4, Python 3.13.9, ffmpeg 8.0, uv 0.10.2 (`node --version`,
`python3 --version`, `ffmpeg -version`, `uv --version`).

---

## 1. One-paragraph picture

A "why" question goes in; a ~60 s, 1080x1920, 60 fps narrated MP4 comes out, plus covers, captions and
per-platform publish drafts. Claude Code agents do the authored work (pick the topic, research and
grade sources, write the beat sheet and the narrator's lines, write the scene code, review). Deterministic
Node/Python code does everything that can be computed (timing from the beat sheet, music composed in
code, mixing, rendering, encoding, verification, covers, text scanners). Context is managed by skills
(method files loaded on demand) plus hooks that inject short "compasses" at session start, subagent
start and after edits to film files. Paid audio (ElevenLabs voice, optional music) is the only
external call, and it is gated by a free dry-run estimate plus my yes.

Note: the render path is **not HTML**. Frames
are drawn by a pure-JS framebuffer in Node worker threads; the crisp text/brand overlay is drawn with
`@napi-rs/canvas` (Skia, in Node); ffmpeg encodes. A headless Chromium (Playwright) is used only for
the browser preview and as the third leg of the determinism check (`toolkits/pixel-space/tools/determinism.mjs`,
`toolkits/pixel-space/SHORTS.md` "Determinism and preview").

---

## 2. The pipeline, stage by stage

Stage table source: `docs/SHORTS_SPEC.md` (Stages 1-10), `toolkits/pixel-space/SHORTS.md` (steps 0-8),
`toolkits/pixel-space/tools/short.mjs` header. "Who" = **A** (an LLM agent, Claude Code, guided by skills)
or **D** (deterministic code, same input gives same output) or **O** (me, a human).

| # | Stage | Who | Input -> output (film folder `films/why-arcade/<slug>/`) | Code / skill |
|---|---|---|---|---|
| 1 | Idea | A | slate / queue -> `brief.md` (one why, one number, hero, hue, hook type, meter, camera, autonomy check) | skills `trend-scout`, `creativity`, `character`, `virality`, `continuity`; `skills/trend-scout/scripts/scout.py` (D collector of public signals) |
| 2 | Field study + research | A | web sources -> `research/ledger.md` (claim, source, grade A/B/R, film use), `research/field.md` | skills `field-study`, `teaching`; `skills/field-study/scripts/{search,fetch,comments,outliers}.py` (D helpers) |
| 3 | Beat sheet + words | A writes, D plans | `short.js` (beats on the music grid: `plate`, `say`, `scene` text, `meter`, `sound`, `publish`, `OPENINGS`, `CHOICES`, `CHARACTER`) -> `audio/timing.json`, `beats.md` | `toolkits/pixel-space/tools/beatsheet.mjs` -> `runtime/beatsheet.js`, `runtime/shortplan.js` |
| 3b | Narrator voice | D (free measure) / O (yes) / paid API | `say` lines -> scratch macOS voice or cached ElevenLabs take per line -> `audio/voice-durations.js` (fed back into the beat sheet), `audio/chunks/`, `audio/narration.wav` | `skills/voiceover/scripts/short-voice.mjs` (dry run default; `--generate --yes` only after my approval) |
| 4 | World + scenes | A writes code | `film.js`, `scenes/*.js` (draw calls into the kit, bound to beat ids/word cues, never raw seconds) | `toolkits/pixel-space/kit/` (lit pixel, SDF 3D), `kit/short.js` (`shortFilm()`), skill `world-builder` |
| 5 | Sound | D (+ optional paid music) | `short.js` `sound` -> music composed in code (`compose.mjs`), library SFX at cue times, fixed brand sounds, voice with music ducked -> `audio/mix.wav` at -14 LUFS | `skills/score-and-sfx/scripts/short-mix.mjs`, `compose.mjs`; optional paid `short-music.mjs` |
| 6 | Render | D | film module + `timing.json` + `mix.wav` -> `out/film.mp4`, `out/render-report.json` | `toolkits/pixel-space/render/render.mjs` (+ `worker.mjs`, `composite.mjs`, `hashing.mjs`; optional `remote.mjs` cloud VM fill, `docs/AZURE_RENDER.md`) |
| 6b | Verify | D | `film.mp4` -> `out/verify.md` | `short.mjs` verify step, `tools/short-blank.mjs`, `tools/verify-mp4.mjs` |
| 7 | Covers, captions, publish drafts | D drafts, A edits | -> `out/covers/{instagram,tiktok,youtube}.png`, `out/captions.srt`, `publish.md` | `tools/short-covers.mjs`, `short.mjs` captions/publish steps; skills `virality-*`, `thumbnail` |
| 8 | Review | A (fresh-context reviewers) + D scanners | -> `review/*.md` | `/why-review` (`commands/why-review.md`), scanners in section 5 |
| 9 | Publish | O approves, D posts | manifests, approval, receipts in `publish/` | `ops/` (Python: `auth`, `publisher`, `social`, `quota`, `youtube.py`), `docs/SHORTS_PUBLISHING.md`; `ops publish approve` is for the author only (interactive TTY, `CLAUDE.md` Guardrails) |
| 10 | Learn | A + D | platform analytics -> `channels/why-arcade/{learnings,continuity,knowledge,history}.md` | `ops/analytics/`, skills `channel-showrunner`, `strategize`, `performance-report` |

One command runs the deterministic middle: `node toolkits/pixel-space/tools/short.mjs <film>` = voice
(measure only) -> beatsheet -> sound -> render -> verify -> covers -> captions -> publish drafts -> contact
sheet; each step cached by input hashes in `out/.short-stamps.json`; "never posts anything and never calls
a paid API" (`tools/short.mjs` header).

### Orchestration layer (agents)

- Slash commands (`commands/*.md`, 6 files): `/why-film` (one film end to end, stops at my approval),
  `/why-batch <N>` (the day's batch, capped by the posting ramp), `/why-slate`, `/why-review`
  (fresh-context review panel), `/why-publish` (manifests only), `/why-digest`.
- Subagent definitions: `.claude/agents/{showrunner,trend-scout,general-purpose}.md` (3 files, `ls .claude/agents`).
- The repo root is itself a Claude Code plugin (`.claude-plugin/plugin.json`, name `why-arcade-studio`
  v0.1.0); `plugins/pixel-studio/` is a separate portable copy, published in this repository as `pixel-studio/` (section 8).

### Worked example: `films/why-arcade/autoresearch` ("what is autoresearch?")

- `brief.md`: spine "looks like an AI doing research by itself, but it's a loop (edit one file, train
  five minutes, keep it only if one score improves)"; number Karpathy's 2.02 h -> 1.80 h time-to-GPT-2
  (~11%), ledger row L5.
- `research/ledger.md`: 13 rows (L1-L13), graded A/B/R; cut claims are listed with reasons (e.g. L11
  Redwood chip "not autoresearch", L10 "sizes conflict").
- `short.js`: 13 beats, 116 BPM, 12 spoken lines, 10 alternative `OPENINGS`, a two-segment live meter
  ("tries" 34 -> 100, then "hours to train gpt-2" 2.02 -> 1.80), grade, sound plan (ElevenLabs music plan +
  code-composed fallback), per-platform publish copy.
- `STATUS.md` (2026-11-18): built through the free stages and **stopped before any paid step**; 52.2 s on
  the estimated clock; voice estimate ceiling 812 credits (812 characters), music ceiling 784 credits;
  `out/film.mp4` does not exist (`ffprobe` -> "No such file or directory", run 2026-12-03).
- Free gates re-run today on this film (commands in section 5): lint clean; beatsheet "No plate
  problems"; hook_check PASS on the chosen opening (and FAIL on several alternatives, as a filter
  should); tells.py 94 words / 20 plates / 4.7 words per plate; policy_check PASS (0 block, 0 warn,
  6 info; compared with 111 shorts, closest `ship-catch` at 18%); caption_check PASS;
  creative_check 2 WARN (no `CHOICES`, the 10 openings all share "robot"); **character_check exit 1**
  (ERROR SAME-LINE: "A new why every day." is also spoken in 10 other films; 0 first-person, 0 stance,
  0 reaction lines). The film predates the creativity/character gates (D-066, 2026-11-19, per
  `CLAUDE.md` memory index), which is itself a useful "gate catches what the author missed" data point.

---

## 3. Agents vs deterministic code

| Agent (LLM, non-deterministic, judged by gates + fresh reviewers) | Deterministic code (testable, cached, reproducible) |
|---|---|
| Topic choice, angle, "collision", hero, first picture (`brief.md`) | Demand-signal collection (`scout.py`, `collect.py`) |
| Source reading and grading (`ledger.md`) | Beat timing on the music grid (`beatsheet.js`) |
| Plates, spoken lines, OPENINGS, CHOICES, CHARACTER (`short.js`) | Voice measurement, retiming (`short-voice.mjs` without `--generate`) |
| Scene code (`scenes/*.js`, calls into the kit) | Music composition in code (`compose.mjs`), mixing/mastering (`short-mix.mjs`) |
| New kit assets (`world-builder`) | Rendering, overlay compositing, encoding (`render.mjs`, `composite.mjs`) |
| Captions/titles edits, review verdicts, learnings | Verify, covers, captions, publish drafts, all scanners (section 5) |
| Me (human): voice/budget/spend, final upload | Paid API wrappers behind dry-run defaults (`providers/elevenlabs.mjs`) |

Design rule tying them together: an agent's output is a text file (`brief.md`, `ledger.md`, `short.js`,
`scenes/*.js`); everything downstream of those files is deterministic, so an agent edit re-runs only the
cached steps whose input hashes changed (`short.mjs` stamps; per-sequence chunk cache in `render.mjs`).

---

## 4. Context management: skills + hooks

**Skills.** 34 `SKILL.md` files (`find skills -name SKILL.md | wc -l`): 31 top-level skill folders plus 3
nested platform skills (`skills/virality/{instagram,tiktok,youtube}`). Each has frontmatter `name` and a
long `description` that tells Claude when to load it; the body (method, references, scripts) only enters
context when loaded with the Skill tool. `CLAUDE.md` maps each production stage to the skills to load
(table "Working on films: the skills, every time"). Skill markdown totals 24,544 lines and skill code
16,009 lines (section 7), so loading them all is not an option: the stage table is the router.

Skill names (frontmatter): attention, audiovisual-director, brand-review, campaign-plan, carousel,
channel-showrunner, character, community, competitive-brief, continuity, creativity, draft-content,
editorial-director, email-sequence, field-study, human-voice, narration, performance-report, pixel-film,
platform-policy, profile, score-and-sfx, seo-audit, strategize, teaching, thumbnail, trend-scout,
virality, voice-performance, voiceover, world-builder, virality-instagram, virality-tiktok, virality-youtube.

**Hooks** (`.claude/settings.json`; events and counts from a Python read of that file):

| Event | Hook commands | What they inject |
|---|---|---|
| SessionStart (startup, resume, clear, compact) | 12 | `goal-hook.mjs session` (GOAL.md + STRATEGY.md + each channel's `history.md` "Where we are"), then 11 skill compasses: attention, virality, teaching, continuity, human-voice, creativity, character, field-study, platform-policy, trend-scout, strategize |
| SubagentStart | 10 | goal + 9 compasses (attention, virality, teaching, continuity, human-voice, creativity, character, field-study, platform-policy), so every spawned reviewer starts with the house rules without the parent pasting them |
| PostToolUse, matcher `Write\|Edit` | 13 | per-stage checklists when a film artefact is written (12 skill hooks incl. `director-hook.mjs`, plus `.claude/hooks/marketing-hook.mjs`); some (creativity, character, human-voice) also run their scanner in `--hook` mode on the edited `short.js` |

Hook scripts: 2 in `.claude/hooks/` (`goal-hook.mjs`, `marketing-hook.mjs`, each with a `.test.mjs`) and 12
`skills/*/scripts/*-hook.mjs` (`ls skills/*/scripts/*-hook.mjs | wc -l`). Mechanics (from
`skills/attention/scripts/attention-hook.mjs`): read the hook JSON on stdin, map the edited path to a stage
by regex (`STAGES`: brief.md -> idea, short.js -> script, scenes/*.js -> scenes, audio/sound.json -> sound,
publish/* -> packaging), pull that stage's section from the skill's `checklists.md`, print
`hookSpecificOutput.additionalContext`. Edit hooks fire once per session per stage (a marker file in the OS
temp dir) to avoid flooding; `films/tests/` is exempt; any error prints nothing and never blocks a tool
call. The compass text lives in markdown, so editing the rules needs no code change.

Compass = a 5-10 line summary of a skill. The hooks only guarantee the summary is present; the full skill
still has to be loaded (each compass ends with "load the `<x>` skill with the Skill tool").

The context cost of the injected text was not measured by feeding each hook's output to a tokenizer.
Observation from one session: the SubagentStart goal hook's output was
16.9 KB and the harness spilled it to a file instead of inline (harness message "Output too large
(16.9KB)"), which is direct evidence that the injected context is large enough to matter.

---

## 5. The gates (scanner scripts and what each checks)

Free, local, deterministic unless noted. "Exit" = how it blocks.

| Gate | Script | Checks | Blocks on |
|---|---|---|---|
| Determinism + cue lint | `toolkits/pixel-space/tools/lint.mjs` | ERROR on `Date.now`, `new Date()`, `Math.random`, `performance.now` in runtime/kit/film code; raw seconds where a cue belongs; unresolved cues; exceptions while rendering (every 10th frame + transitions); glyphs missing from a font atlas | exit 1 on ERROR |
| Determinism (pixels) | `tools/determinism.mjs` | SHA-256 of the logical RGBA frame for N seeded-random frames: A Node main thread in order, B fresh worker in reverse order, C headless Chromium preview | exit 1 on any mismatch (needs Playwright's browser; `STATUS.md` notes it could not run on this machine for autoresearch) |
| Beat sheet | `tools/beatsheet.mjs --check` | plate limits (7 words a line, 3 lines), ids, timing plan | exit 1 on plate problems |
| Hook filter | `skills/attention/scripts/hook_check.py` | BEATS[0] and each `OPENINGS` entry: specificity (digit/proper noun/topic noun), topic on screen by 3 s, a question by 3 s, motion/change near 0.5 s; "a filter, not an oracle" | FAIL per opening |
| Attention map | `skills/attention/scripts/short_map.py` | LATE-Q, REHOOK, SLOW holds, LENGTH vs aim, answer/follow placement, voice over number/hop | advisory (`--strict` to fail) |
| Machine-text tells | `skills/human-voice/scripts/tells.py` | lexical tells (catalogue in `tell_rules.py`), rhythm (sentence length, fragment runs, same openers), repeats across the channel | ERROR/WARN |
| Creativity | `skills/creativity/scripts/creative_check.py` | `CHOICES` present (7 fields), SAME-SKELETON (beat-flag string within edit distance 2-3 of the last 10 films), SAME-OPENER, NEAR-OPENINGS, stock comparisons | WARN |
| Character | `skills/character/scripts/character_check.py` | `CHARACTER.take`, first-person count, stance, reaction, all-declarative share, line-length CV, SAME-LINE vs other films | exit 1 on ERROR |
| Caption | `skills/virality/instagram/scripts/caption_check.py` | topic noun in first 125 chars, at most 5 hashtags, no links, no bait/begging, no "AI"/made-with-AI wording | FAIL |
| Platform policy | `skills/platform-policy/scripts/policy_check.py` | manifests, sameness of words/captions/covers vs every other short, cadence vs the new-account ramp, labels, provenance, sensitive topics; reads no network | exit 1 on BLOCK |
| Field overlap | `skills/field-study/scripts/overlap.py` | 6-word shingle overlap and longest shared run between our plates/lines and studied videos' words | report |
| Voice risk | `skills/voice-performance/scripts/performance_scan.py` | pre-generation pronunciation/cadence risks | report |
| Colour | `tools/colorcheck.mjs` | per-shot saturation, brightness, colourfulness M, hue spread, dark/dull flags | exit 1 if a shot is flagged |
| Render verify | `short.mjs` verify step + `tools/short-blank.mjs` | size, 60 fps, audio present, loudness (-14 LUFS, TP < -1 dBTP), empty-picture sampling every 0.25 s, loop seam (last vs first frame), safe zones, question by 3 s, voice lines not over number/hop/close | "No problems." or a list |
| Encode fidelity | `tools/verify-mp4.mjs` | decoded MP4 frames vs logical frames: block uniformity and colour error | report |
| Human gates | `/why-review` panel, my approval | fresh-context reviewers per skill; I approve voice spend and every upload | manual |

Measured on the existing catalogue: the free gates were re-run over all 112 films with `short.js`;
pass/warn/fail per gate is in `data/gates.csv` and summarised in `evidence.md`.

---

## 6. Determinism contract and the render path

**Contract** (`CLAUDE.md` rule 5; `runtime/film.js` "returns a pure renderer: renderFrame(fb, f) depends on f
and nothing else"):
- A frame is a pure function of its index. No wall clocks or unseeded randomness in runtime, kit or film
  code; randomness only via `runtime/rng.js` (mulberry32, seeded). Time comes from `runtime/clock.js`
  (`timeOf(f, fps) = f / fps`; sprites step at 8-12 fps via `step()`, camera/light at full rate).
- Simulations are baked to `data/` first; no network at render time.
- Timing is never typed in seconds: scenes cue on beat ids and words (`"b3"`, `"b3+0.4s"`, `"w:ignition"`)
  resolved against `audio/timing.json`, which is generated from `short.js`.
- Enforced by `lint.mjs` (static) and `determinism.mjs` (three-way hash comparison). The overlay is also
  pure (fixed fonts, no clocks), but browser parity of the overlay would be approximate (font
  rasterisation), so the browser leg checks the logical picture only (`SHORTS.md`).

**How a frame is produced and encoded** (`render/render.mjs` header, `render/worker.mjs`, `render/composite.mjs`,
`toolkits/pixel-space/SHORTS.md` step 3):
1. `load.mjs` imports `film.js` -> `shortFilm(short, { brand, art, sequences })` (`kit/short.js`) ->
   `compileFilm(def, timing.json)` returns `renderFrame(fb, f)`.
2. The timeline is split into segments (runs of frames drawn by the same sequences). Each segment's cache
   key hashes engine + kit + the film's shared files + the scene modules that draw it + timing + frame range
   (`render/hashing.mjs`), so editing one scene re-renders only its segments.
3. Worker threads (`node:worker_threads`) render missing chunks. Per frame: scenes draw into a pure-JS
   framebuffer at the logical size (360x640 for shorts, `SHORTS.md`); the house grade runs on the logical
   picture; then `composite.mjs` puts the RGBA bytes on an `@napi-rs/canvas`, upscales x3 nearest-neighbour
   and draws the brand overlay (plates in Instrument Sans, live number in Geist Mono, the "?" mark and the
   square) at 1080x1920.
4. Raw RGBA is piped to ffmpeg and stored losslessly (FFV1, `.mkv`) in `out/.cache/` (about 3 GB a film,
   `SHORTS.md` `--clean`).
5. A final ffmpeg pass concatenates the chunks, converts to BT.709 4:2:0, encodes H.264 (default `x264`
   preset medium, tune animation, CRF 6, `-bf 2`; 1080p-class outputs signalled at High@4.2), muxes
   `audio/mix.wav` (required unless `--allow-silent`), and measures loudness on the encoded file. For
   overlay films no further upscale happens here (`render.mjs` line ~351: chunks are already 1080x1920).
6. `out/render-report.json` records frames, workers, render/encode fps, loudness.

**Render speed: what is documented and measured**
- Benchmark fixture (not a short; `films/night-street-spike` at 480x270, `toolkits/pixel-space/BENCHMARK.md`,
  same M2 Max): pure-JS framebuffer 1.12 ms/frame (890 frames/s) single thread; `@napi-rs/canvas` 2D 17.88
  ms/frame; Chromium canvas 8.43 ms/frame; 11 worker threads 1,109 frames/s; 4K x264 encode 74.5 fps
  (run-to-run variance noted: an earlier run measured 25 fps encode, 763 frames/s render).
- Real shorts (SDF 3D + lit pixel + overlay are far heavier than the fixture). Aggregated from the 107
  `films/why-arcade/*/out/render-report.json` files (Python read, 2026-12-03):
  - 106 reports with frame counts: 2,790 to 4,500 frames, median 4,177.5 (about 70 s at 60 fps).
  - Only 5 reports carry a local `renderFps` (the rest were cache hits or remote fills: 103 of 107 have
    `rendered < frames`): renderFps 0.4 to 3.3, median 1.4 frames/s; perFrameMs 681 to 6,856, median 2,063.
    The 4 full local renders have median renderFps 1.1.
  - Final encode: encodeFps 2.2 to 58.7, median 18.95 (106 reports); end-to-end `totalS` 91.6 s to
    14,458.6 s, median 1,481.1 s (about 25 min).
  - Loudness on all reports: -14.02 to -13.8 LUFS.
  - Example, `films/why-arcade/owl-head-270/out/render-report.json`: 4,320 frames, 3 workers, renderFps 1.1,
    2,596.77 ms/frame, render 3,927.9 s, x264 encode 119.1 s (36.3 fps), total 4,047.1 s; `ffprobe` on its
    `film.mp4`: h264 1080x1920, 60/1 fps, 4,320 frames, 72.03 s, 506,679,833 bytes; `verify.md` "No problems."
  - So the renderer is about 3 orders of magnitude slower per frame on real films than on the benchmark
    fixture; a per-frame breakdown (scene draw vs SDF vs grade vs overlay vs pipe) was not measured.

---

## 7. Size facts of the private studio repository (measured 2026-12-03)

Code LOC = `.js .mjs .py .sh` lines via `find <dir> -type f ... -not -path '*/node_modules/*' -not -path
'*/out/*' -not -path '*/.cache/*' | xargs cat | wc -l` (raw lines incl. comments/blank; no cloc installed).

| Area | Code files | Code LOC | Markdown LOC |
|---|---|---|---|
| `toolkits/pixel-space/runtime` | 21 | 2,020 | 0 |
| `toolkits/pixel-space/kit` | 114 | 53,363 | 0 |
| `toolkits/pixel-space/render` | 14 | 2,418 | 0 |
| `toolkits/pixel-space/tools` | 31 | 5,901 | 0 |
| `toolkits/pixel-space/preview` | 2 | 268 | 0 |
| `skills/` | 93 | 16,009 | 24,544 |
| `.claude/hooks` | 4 | 255 | 0 |
| `ops/` | 55 | 7,282 | 609 |
| `site/` | 13 | 1,244 | 91 |
| `channels/` | 3 | 140 | 1,396 |
| `films/why-arcade` (film code incl. generated `voice-durations.js`) | 1,912 | 123,849 | 56,441 |
| `films/tests` (git-ignored, local only) | 318 | 22,735 | 8,367 |
| `plugins/pixel-studio` in the private studio repository (a copy of toolkit + skills + 5 films; published here as `pixel-studio/`) | 358 | 85,619 | 28,204 |
| `commands/` | 0 | 0 | 103 |
| `strategy/`, `docs/` | 0 | 0 | 3,381 / 3,338 |

Counts:
- Skills: 34 `SKILL.md` (31 top-level + 3 nested), section 4.
- Hooks: 3 events, 35 hook command entries (12 + 10 + 13) in `.claude/settings.json`; 14 hook scripts
  (2 in `.claude/hooks/` + 12 `skills/*/scripts/*-hook.mjs`).
- Kit: 110 `.js` modules directly in `kit/` (`ls toolkits/pixel-space/kit/*.js | wc -l`); **288 catalogue
  (meta) entries, 288 unique names** (`node -e 'import("./toolkits/pixel-space/kit/index.js")'` ->
  `catalog.length`).
- Tools: 25 non-test `.mjs/.js` files in `toolkits/pixel-space/tools/` (6 test files beside them).
- Films: 116 folders in `films/why-arcade/`, 112 with `short.js`, 107 with `out/film.mp4` (`ls ... | wc -l`).
- Slash commands: 6 (`commands/`); subagent definitions: 3 (`.claude/agents/`).
- Tests: `npm test`, exit 0, 17 s wall (run 2026-12-03, log in the session scratchpad):
  - `node --test` (28 files listed in `package.json`): 221 tests, 221 pass, 0 fail.
  - Python `unittest` (14 skill suites): 2 + 27 + 43 + 9 + 3 + 10 + 7 + 6 + 19 + 11 + 13 + 15 + 21 + 10 = 196 tests, all OK.
  - `uv run pytest -q` (ops): 120 passed.
  - Total **537 tests, 0 failures**. No test renders video (two tests render PNG stills via
    `kitsheet.mjs`/`thumbnail.mjs`; checked by grepping the test files for `ffmpeg`/`spawn`/`render.mjs`).
    The working tree was unchanged after the run (`git status --short`).
- Git: 1,039 commits on HEAD (`git rev-list --count HEAD`; 1,042 across all refs), author dates
  2026-10-16 to 2026-12-03, but only 15 distinct author dates and 656 commits dated 2026-11-14
  (`git log --format=%ad --date=short | sort | uniq -c`), so the author-date series reflects history
  rewriting/import, not daily activity; do not plot it as a timeline. 697 commits since 2026-11-12
  (`git log --since=2026-11-12 --oneline | wc -l`), the date of the short-form pivot.
- Git-tracked files: 7,975 (`git ls-files | wc -l`); 1,800 under `plugins/pixel-studio`, 1,132 under
  `assets/sfx` and another 1,132 under `plugins/pixel-studio/assets/sfx`.

---

## 8. What this repository leaves out

The private studio repository is much larger and partly private. This repository holds the shareable part:
the plugin (`pixel-studio/`: toolkit, skills, hooks, agents, commands, brand files and five example films) and
the project folders. Left out: the paid sound-effect library (ElevenLabs audio), the publisher, platform account
and analytics code (`ops/`), cloud render details, business strategy files, the other 102 films and all rendered
MP4s, and every secret (`.env`, tokens), which are git-ignored in the studio. The render path's remote option
ships disabled (`render/remote.json` holds `{"enabled": false}`).

## 9. Not measured

- The context size injected per session and per subagent (section 4).
- A per-stage render cost breakdown on one film (section 6).
- The wall time of the free `short.mjs --skip render,sound` path on one film.
