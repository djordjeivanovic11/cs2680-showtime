# Draft timing (offline, before any voice)

An explicit, opt-in estimate of beat and word times from `script.md`, so a film
can be blocked out (keyframes, animatic, lint, motion, determinism, a silent
preview MP4) before narration exists. It is **not** narration timing: no voice,
no audio sync, no captions or chapters can be judged from it.

- Production timing stays `<film>/audio/timing.json`, written only by the
  voiceover skill. Nothing here reads, writes or fakes it, and no speech
  service is called.
- Without `--timing` every tool behaves exactly as before (needs
  `audio/timing.json`; render still needs `audio/mix.wav` or `--allow-silent`).
- Estimates are labelled `source: "draft-estimate"`, `synthetic: true`,
  `draft: true`, with `estimate.{warning, method, wpm, pause, scriptSha256}`.
  Every tool prints a `TIMING: DRAFT ESTIMATED TIMING ...` banner and writes to
  `<film>/out/draft/` (git-ignored), never over the production outputs.
- Draft renders are silent (`--audio` is refused), carry a `PREVIEW: ...`
  comment tag in the MP4, record `preview`, `silent` and `timing` provenance
  in `out/draft/render-report.json`, and refuse `out/film.mp4` as a target.
- Cache keys hash the selected timing by content, so draft and production
  frames never share a cache entry. Render workers receive the parent's
  selected timing, so every worker renders the very same JSON.
- `audio/timing.json` holding a draft estimate is rejected as production timing.

## Method

`script.md` `## Narration` is parsed with the voiceover's parser
(`[b12]` beats, `[act:N "Title"]`, `{pause Ns}`, short-paragraph merging) and
number normaliser. Silences follow the voiceover assembly (lead 0.4 s,
paragraph 0.6 s, act 1.2 s, tail 1.0 s, or `audio/voice.json` `pause`). Each
paragraph lasts `words / wpm * 60` s (`voice.json` `wpm_estimate`, default
150, or `--wpm`); words split it by spoken syllables, with a short extra
weight after commas and sentence ends. Deterministic: same script, same timing.
Beat and word cues (`b12`, `w:word`, `w:word#2`, `b12+0.4s`) resolve through
the normal runtime `createTiming`.

## Commands

```bash
F=films/<channel>/<slug>
node toolkits/pixel-space/render/draft-timing.mjs $F              # -> $F/out/draft/timing.json + act summary
node toolkits/pixel-space/render/draft-timing.mjs $F --wpm 140    # other rate (or --print for JSON to stdout)
node toolkits/pixel-space/tools/lint.mjs $F --timing draft
node toolkits/pixel-space/tools/motion.mjs $F --timing draft
node toolkits/pixel-space/tools/keyframes.mjs $F --timing draft   # -> $F/out/draft/keyframes/, keyframes-sheet.png
node toolkits/pixel-space/tools/animatic.mjs $F --timing draft    # -> $F/out/draft/animatic/ (silent)
node toolkits/pixel-space/tools/colorcheck.mjs $F --timing draft  # -> $F/out/draft/colorcheck/
node toolkits/pixel-space/tools/thumbnail.mjs $F --timing draft   # -> $F/out/draft/thumbnail[-small].png
node toolkits/pixel-space/tools/determinism.mjs $F --timing draft # Node + worker + Chromium; -> $F/out/draft/determinism.md
node toolkits/pixel-space/render/render.mjs $F --timing draft     # -> $F/out/draft/film.draft.mp4, silent, x264-fast
node toolkits/pixel-space/render/render.mjs $F --timing draft --preview-scale 4   # 1920x1080 for quicker review
node toolkits/pixel-space/preview/serve.mjs $F                    # then add &timing=<film>/out/draft/timing.json to the URL (silent)
```

`--timing draft` estimates in memory from the current `script.md` (the default
rate). To pin a rate or a snapshot, save it with `draft-timing.mjs [--wpm N]`
and pass `--timing $F/out/draft/timing.json` instead; any timing JSON path
works and is treated as a non-production preview.

## Rendering setup (Linux)

- Node 20+ (verified on 24), `npm ci` for `@napi-rs/canvas` and Playwright.
- `ffmpeg` with libx264 on PATH (verified on Ubuntu 22.04's 4.4.2).
- Draft renders default to `--encoder x264-fast`; do not use `--encoder vt`
  (Apple VideoToolbox, macOS only). Production keeps `x264`.
- Determinism's browser leg needs the Chromium matching the installed
  Playwright: `npx playwright install chromium` (or `--no-browser`).

## Tests

```bash
node --test toolkits/pixel-space/render/draft-timing.test.mjs
```
