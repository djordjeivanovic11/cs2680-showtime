---
name: voice-performance
description: "Direct and review how Annika, Why Arcade's light narrator, speaks the short's 6-10 lines - emphasis and pacing in 60 seconds, where the voice rests (the number, the square's hop, the 'Whaaaat?'), listening to takes, diagnosing artificial cadence and number or name pronunciation, retakes of single lines, music ducking by ear."
---

# Voice performance: Annika, the light narrator

**Status: active.** The voice is cast (Annika, owner's pick from a four-voice
audition, `channels/_persona/voices.json`); the words come from `narration` and `human-voice`, the
generation from `voiceover`, the mix from `score-and-sfx`. This skill directs and listens.

## Short-form usage

- **Direction per line** (6-10 lines, a few seconds each): a friend who just found something out,
  amused, never announcing. Mark the stress word in each line (the one the picture shows) and where the
  voice rests: silent while the number lands, the square hops and "Whaaaat?" plays; no line over the
  loop point.
- **Numbers and names** are written as said in the line; check each against the take, not the text.
- **Listening review** before the mix, then again in the mix: one line at a time at 1x with no
  transcript, then in context muted-then-with-sound. Check that lines land just after their plates, do
  not read them, are audible over the music on a phone speaker (ducking comes back on the bar), and
  that the cadence is not the even model rhythm. Retake only the faulty line, same settings and seed,
  never re-run the whole film.
- **Credits:** the voice is generated only after the dry-run estimate and the owner's yes; a retake is
  a new estimate.

## Reference files

[references/research.md](references/research.md), [references/provider.md](references/provider.md),
[references/listening-review.md](references/listening-review.md) and [references/examples.md](references/examples.md).
`scripts/performance_scan.py` scans lines for flat delivery (free). Spending credits needs the estimate and the
owner's yes.
