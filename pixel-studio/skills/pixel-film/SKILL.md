---
name: pixel-film
description: Make a finished 60-second vertical film (1080x1920, 60 fps, MP4) from a "why" question - lit and 3D pixel art drawn in code, one exact sourced number, a light ElevenLabs narrator, music and sound effects. Covers the whole pipeline - research and claim ledger, beat sheet (short.js), scenes in code, voice and music (a free dry run and credit estimate before any spend), render with toolkits/pixel-space/tools/short.mjs, checks, covers and caption drafts, review. Use when asked to make a pixel film or short about a topic, or to run a batch of them.
---

# Pixel film

Turn one "why" question into a 60-second vertical film: a researched, honest answer with one exact number,
told in one committed pixel-art world, where something is always happening, information is drawn into the
world, and sound carries half the emotion. The film is made of code: every frame is a pure function of its
index, drawn in lit and 3D pixel art on a 360x640 logical canvas and upscaled 3x to 1080x1920.

**The house quality bar** ([references/showtime-standard.md](references/showtime-standard.md)) applies to every
film: a stranger understands it on one pass with the sound off, and is entertained every second. The topic is
named in the first plate, the question is open by 3 seconds, the number is a picture before it is a figure,
and the answer lands by about 80% of the film. The review panel
([references/review-panel.md](references/review-panel.md)) checks it at the beat sheet and the final screening,
and a fun or visual failure blocks a gate just as a factual one does.

The channel files (`channels/why-arcade/format.md`, `identity.md`) fix the format and the brand; the project's
`CLAUDE.md` holds the commands and conventions. Read these references before the stage that needs them:

| Stage | Read |
|---|---|
| All stages | [references/showtime-standard.md](references/showtime-standard.md), the `attention` skill (`skills/attention/SKILL.md`: how attention is won and lost, with a checklist per stage), and [references/review-panel.md](references/review-panel.md) at each gate |
| Story, beat sheet | the `narration` skill (the plates, the narrator's `say` lines, the captions), `human-voice` (sound like a person, never a model; `tells.py`), `teaching` (how viewers learn; the channel's knowledge map `channels/<id>/knowledge.md`), `editorial-director` (one causal chain), plus [references/story-craft.md](references/story-craft.md) |
| Research | [references/research-and-claims.md](references/research-and-claims.md) |
| World, shots | [references/shot-grammar.md](references/shot-grammar.md), [references/pixel-art-bible.md](references/pixel-art-bible.md); for shots, the `teaching` skill too |
| Building scenes and kit assets | [references/pixel-art-bible.md](references/pixel-art-bible.md), the `world-builder` skill |
| Sound | [references/sound-design.md](references/sound-design.md), the `score-and-sfx` skill |
| QA | [references/qa.md](references/qa.md) |
| Every review gate | the teacher lens, [skills/teaching/references/explanation-review.md](../teaching/references/explanation-review.md), and the ear, [skills/human-voice/references/ear-review.md](../human-voice/references/ear-review.md), folded into the panel as review-panel.md says |

## What exists

The deterministic runtime, the world kit (lit pixel and SDF 3D assets), the renderer to MP4 with a per-sequence
cache, browser preview, keyframes and contact sheets, lint, determinism and MP4 checks, the `voiceover` skill
(the narrator's lines, one cached file per line, measured times into `audio/timing.json`), the `narration`
skill, and the `score-and-sfx` skill (music, library effects, mix to -14 LUFS; the render refuses to ship without
a mix). Covers and caption drafts come from the `thumbnail` and `virality` skills. When a step below needs a
missing piece, stop and say so.

## Pipeline

Work in `films/<channel>/<slug>/` (kebab-case slug). Each step names its artefact. "The owner" is the person
running the studio: you.

1. **Intake** -> `brief.md`: topic, the question line (lowercase, under 40 characters, the everyday noun first),
   the one number, the first picture, the angle, hook type, meter type, camera move and hue (rotated against
   `channels/<id>/continuity.md`). If the angle is open, propose 3 and pick the strongest. **Autonomy check:**
   list everything that would need a person outside the project (an unfamiliar language's pronunciation,
   licensed media, interviews, permissions) and raise it before research; prefer an angle with none.
   **Field study** -> `research/field.md` (the `field-study` skill's topic scan): write your own ten-line
   version first, then study 5-8 existing videos on the topic, and end on the decision note: the angle that
   challenges what the field assumes, the misconceptions to fix, what to avoid.
2. **Research** -> `research/ledger.md`: claim | source | primary/secondary | confidence | beat | visual idea.
   Primary sources first; note disputes. A studied video is never a source.
3. **Beat sheet** -> `short.js`: the beats on the music's bars, each with its plates (at most 6 words), its
   scene description and its spoken line (`say`); the live number, the two turns, the sendable line, the
   loop. Declare `CHOICES` (`creativity`) and `CHARACTER` (`character`). Use `editorial-director` to lock the
   chain and `narration` + `human-voice` for the words; run `tells.py`, `creative_check.py`,
   `character_check.py` and `hook_check.py` (commands in the project's `CLAUDE.md`). Panel gate: a fresh
   reviewer reads the beat sheet. When it locks, append what the film teaches to `channels/<id>/knowledge.md`.
   `node toolkits/pixel-space/tools/beatsheet.mjs <film> --check` plans the timing for free.
4. **Voice** (free first): `node skills/voiceover/scripts/short-voice.mjs <film>` prints the lines, characters and
   a credit estimate and spends nothing; the owner's yes, then `--generate --yes` writes one cached file per
   line to `audio/chunks/`. Lines are timed with a scratch voice until then. Voice lock requires an actual
   listen; signal checks alone leave it `UNHEARD`.
5. **Scenes** -> `scenes/` and `film.js`: missing kit assets first (`world-builder`), then one sequence per
   beat or shot. Render keyframes and mid-transition frames, read them, fix them (see below).
6. **Sound** (`score-and-sfx`; every film has sound): `audio/sound.json` cue sheet, a free dry run with a credit
   estimate, the owner's yes, then music per film and effects, mixed to `audio/mix.wav` at -14 LUFS.
7. **Build and render:** `node toolkits/pixel-space/tools/short.mjs <film>` runs the timing plan, the sound mix,
   the render (1080x1920, 60 fps), checks, covers, caption drafts and a contact sheet. It is cached per step,
   never posts and never spends.
8. **QA and screening:** the qa.md checklist, then the final screening by the review panel with sound on and
   off. State `AUDIO NOT HEARD` when the environment cannot perceive it. Fix failures and re-render (only
   changed sequences re-render).
9. **Report:** what was verified and how, what was not, credits spent, render time. Nothing is public until the
   owner has watched the film and approved.

## Scene authoring (engine API)

```js
// films/<channel>/<slug>/scenes/sequences.js
import { sequence, layer } from "../../../../toolkits/pixel-space/runtime/index.js";
import { B } from "./plan.js";                       // the film's beat times, from short.js

export const s02 = sequence({
  id: "s02-spill",
  span: ["b2"],                                      // the beat(s) this sequence covers
  layers: [layer("world", (g, t) => { /* kit calls draw onto g at film time t */ })],
});
```

`film.js` wires the sequences into the film (`shortFilm(short, { brand, sequences })`); see
`films/why-arcade/rubber-ducks/` for a complete example. Scenes bind to beat ids, never raw seconds.

## Batch mode

For several films: use `channel-showrunner`; one film after another, each with its own world. Show one credit
estimate for the whole batch before generating any audio. Nothing is marked ready until the owner has watched it.
