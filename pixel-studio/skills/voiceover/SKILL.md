---
name: voiceover
description: "Generate Why Arcade's light narrator (Annika, ElevenLabs) from the `say` lines in a short's short.js: a free dry run and credit estimate, the owner's yes, then one cached file per line (audio/chunks/), measured line times into audio/timing.json, narration.wav for the mix. Never spends credits without the estimate and the owner's yes."
---

# Voiceover: Why Arcade's light narrator

**Status: active.** Why Arcade films carry a light narrator: voice **Annika**
(`channels/_persona/voices.json` default: ElevenLabs `j08RBkJwvXYv5AZ961JE`, `eleven_v4`, stability 0.5,
similarity 0.75, speed 1.0, seed 42, about 2.6 words a second; new films run faster per film through `voice.speed`/`tempo`, target in `channel.yaml` `narration.target_wps`), 6-10 short lines, 60-90 words per 60 s
film. The "Whaaaat?" logo stays a fixed brand asset (`channels/why-arcade/brand/sound/whaaa.mp3`) and is
never generated. No AI label anywhere: never mention the voice's origin to a viewer.

## Short-form usage (the voice step)

The lines are written by `narration` (the `say` field per beat in `short.js`), directed with
`voice-performance`. The toolkit's voice step is being added: lines per beat, one cached file per line in
`audio/chunks/` (content hash, so a re-cut regenerates only edited lines; paid audio, keep it), measured
line times into `audio/timing.json` (a beat lasts at least its line plus a breath), `audio/narration.wav`
for `score-and-sfx/scripts/short-mix.mjs`, which ducks the music under the voice.

1. Free dry run: print every line, word count, characters and the credit estimate (budget at the
   ceiling of 1.0 credit a character; real spend runs 0.2-0.85, check the account history).
2. Show the estimate. For a batch, one estimate for the whole batch, once.
3. Only on the owner's yes: generate. Credits are never spent on an unapproved estimate.
4. Listen end to end (`voice-performance`), retake only bad lines, then mix and screen muted and with sound.

Fast format (opt-in): `*stressed*` words in `say` (never spoken as marks),
`voice.speed` per film (paid, new takes), `voice.tempo` (free atempo), word timing in `audio/voice-timing.json` from each
take's cached ElevenLabs alignment, the pace (words a second) in the dry run, and free speed samples
(`scripts/speed-samples.mjs`).

## Rules that never lapse

A free dry run with the credit estimate first, the owner's explicit yes before `--generate --yes`, and
`ELEVENLABS_API_KEY` stays in `.env`. The code is in `scripts/` (`voiceover.mjs`, `parse-script.mjs`,
`normalize.mjs`, `captions.mjs`, providers) and its tests run in `npm test`.
