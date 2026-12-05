# Sound design

Sound carries half the emotion. The narration leads; the score, ambience and
spot effects support it and never compete with it. This file covers the score,
ambience, spot SFX, the shared library, provenance, the cost guard and the mix.
For anything about the ElevenLabs APIs beyond what is written here, verify
against the current API docs.

## Layers

| Layer | Source | Job | Lives in |
|---|---|---|---|
| Narration | `voiceover` skill | The lead. Sets all timing. | `films/<channel>/<slug>/audio/` + `timing.json` |
| Score | ElevenLabs Music API | Emotion and structure: acts, turns, hits | `films/<channel>/<slug>/audio/music/` |
| Ambience beds | ElevenLabs Sound Effects API, via the library | Place: wind, city, sea, machinery, crowd | `assets/sfx/` (shared) |
| Spot SFX | ElevenLabs Sound Effects API, via the library | Events: impacts, doors, stamps, engines | `assets/sfx/` (shared) |
| Silence | — | Emphasis before a reveal | — |

Generate music and SFX only after the voice is locked, because every cue is
placed from `timing.json`.

## Score

- **Bespoke per film.** Never reuse a previous film's cues.
- **Instrumental only.** Say so in every prompt and use the API's instrumental
  option if one exists (verify against the current API docs).
- One generation lasts 3 s to 5 min, so **score per act or per sequence group**
  from the cue sheet. A 60-second film typically needs one music cue plus a few stingers.
- Use composition plans and sections where the API supports them (verify
  against the current API docs).
- **Cohesion across generations:** fix a film-wide sound palette in `world.md`
  (instrumentation, tempo range, era, mood words) and repeat it verbatim in
  every cue prompt. Vary intensity and mood between cues, not the band.
- **Crossfade** between cues over 1–4 s (equal-power), in a narration gap or
  under a transition.
- **Land musical hits on key beats.** Either generate a short stinger (3–8 s)
  and place its transient on the beat's time, or shift a cue so that an accent
  inside it lands on the beat. Never time-stretch the narration to fit music.
- Drop the music out a beat or two before the biggest reveals; silence makes
  the hit land.
- Keep the arrangement sparse under dense narration; let melody come forward
  in voice-free gaps.
- Generate each cue 5–10 s longer than its span for crossfades and trimming.
  If a re-voice moves a span past the generated length, regenerate (the cost
  guard applies).
- Never use the score to editorialize about real people (no sinister cue under
  someone who was acquitted).

## Cue sheet

The machine-readable cue sheet is `films/<channel>/<slug>/audio/sound.json`; the
`score-and-sfx` skill (`skills/score-and-sfx/SKILL.md`) documents its format, resolves it
against the compiled film, generates, and mixes. The table below is the planning view;
`sound.mjs` writes it to `audio/sound-plan.md`.

Plan it before generating anything. Spans are
beat ids; durations come from `timing.json`. Intensity uses a 0–5 scale: 0 is
silence, 1 barely there, 3 present, 5 full.

```
| cue  | from | to   | sequences | mood              | tempo  | instrumentation                     | intensity   | hits            | in / out        |
|------|------|------|-----------|-------------------|--------|-------------------------------------|-------------|-----------------|-----------------|
| m01  | b1   | b9   | s01–s02   | uneasy, sparse    | 70 BPM | low strings, felt piano, wind tones | 2 → 4 → 0   | b8 silence      | fade 2 s / xf 3 s |
| m02  | b9   | b44  | s03–s08   | curious, building | 92 BPM | same palette + light pulse          | 2 → 3 → 4   | b31             | xf 3 s / xf 2 s |
| st01 | b38  | —    | s07       | impact            | —      | low drum, brass swell               | single hit  | b38             | — / ring out    |
```

Add a `prompt` line under each cue with the exact text sent, so it can be
re-run and stored as provenance.

## Ambience beds

- One bed per location, built from 2–3 layers: a base tone, a texture, and
  occasional details. A harbour might be water lapping, gulls and a distant
  engine; a lab might be ventilation hum, a fridge compressor and an
  occasional glass clink.
- Beds must loop cleanly. Generate them long, or loop with a crossfade at the
  seam, and listen across the seam.
- Beds follow the picture: on a cut, a short fade (50–200 ms) to avoid
  clicks; under a dissolve, a crossfade; on a **dive**, muffle the outer bed and
  bring up the inner one; on a **surface**, reverse it.
- Beds sit below the music while the narrator speaks and come up in voice-free gaps.

## Spot SFX

- **Every spot effect is bound to a visual event** through the event's cue (a
  beat or word, optionally with an offset), never to raw seconds. List them in
  the SFX column of `shots.md`.
- The **style is decided per film in `world.md`**. The default is grounded and
  realistic, with subtle retro blips for UI and information moments. Use one
  blip family per film, short and quiet.
- Restraint: not every label needs a sound. As a rule, no more than one spot
  effect per beat outside action scenes.
- The transient lands on the visual event's frame, within ±2 frames.

| Visual event | Grounded | Retro blip |
|---|---|---|
| A ship leaves port | Horn, hull creak | — |
| A stamp lands on a document | Paper thump | — |
| A counter or number climbs | — | Soft tick, rate-limited |
| A route draws on a map | Pen scratch | Faint rising chirp |
| A label or chip appears | — | Single quiet blip |
| An explosion or collapse | Layered boom and debris, with shake | — |
| An act card | Low hit or paper slide | — |
| A dive or surface | Air whoosh plus the bed change | — |

## SFX library: `assets/sfx/`

- Layout: `assets/sfx/<category>/<slug>.<ext>` with a `<slug>.json` sidecar.
- Categories: `ambience`, `nature`, `weather`, `machines`, `vehicles`,
  `impacts`, `foley`, `crowd`, `ui`, `transitions`.
- Sidecar fields: `tags`, `description`, `duration`, `loopable`, plus the
  provenance fields below, and `films` (where it has been used).
- **Search the library by tags before generating.** Reuse effects across films
  to save credits. Add every new effect with tags.
- Narration and score are film-specific and stay in `films/<channel>/<slug>/audio/`.

## Provenance

For **every generated asset** (narration chunk, music cue, SFX), store the
full prompt or text, model, date and plan (subscription tier at generation
time). Also store any request or generation id the API returns and the
settings used. Keep it in a JSON sidecar next to the file, and never discard
it while the asset is in use. This is the evidence for a copyright-claim dispute.

## Cost guard

- Before any generation, show: each cue and effect with its duration, which
  effects come from the library (free) and which are new, the total generated
  seconds, and the estimated credits (check current pricing). Then ask.
- Do a dry run first. Never generate a whole film's audio without an approved estimate.
- The guard still applies in batch mode.
- Record the credits actually spent in the film's report.

## Mix

| Item | Target |
|---|---|
| Narration | The lead. Every word intelligible, throughout. |
| Music under voice | Ducked; start around 10–12 dB below its level in voice-free gaps, then tune by ear |
| Duck timing | Down about 200 ms before a phrase's first word; release 500–800 ms after its last word; stay down through gaps under ~1.5 s |
| Ambience | Below the ducked music under voice; up in gaps |
| Spot SFX | Short peaks are fine; never mask a word |
| Integrated loudness | **−14 LUFS** (±1) |
| True peak | **≤ −1 dBTP** |

- **Ducking:** sidechain compression keyed by the narration, or gain
  automation built from the word timestamps in `timing.json`. Automation is
  repeatable and editable, so prefer it.
- Leave room for the voice: a gentle dip in the music's speech presence range
  (around 1–4 kHz) under narration.
- Paragraph pauses are inserted at the mix stage and must match `timing.json`.
- Measure loudness and true peak on the **final encoded** `film.mp4`, not the
  pre-encode mix: AAC encoding can raise the true peak. Normalize with a
  little true-peak headroom, then re-measure.
- Listen once on laptop speakers and once on a phone at low volume. If any
  word is lost, fix the mix rather than the narration.

| Symptom | Fix |
|---|---|
| Voice buried at a climax | Duck deeper; thin the arrangement under the voice |
| Music pumps in and out | Longer release; merge short gaps |
| Hits land early or late | Re-align the transient to the beat time; check the sync report |
| Audible loop seam in a bed | Longer bed or a crossfaded loop |
| Retro blips grate | Fewer and quieter, with small seeded pitch variation |
| The score feels like the last film | Change the sound palette in `world.md` |
