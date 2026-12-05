# Listening review for narration

Use this for a voice audition and again for the full assembled narration. An independent reviewer who did not write the script is best. Audio access is required; do not substitute a transcript. The first pass gets the audio alone. Only afterward give the reviewer the script, brief, and `audio/voice-qa.md`.

## First pass: audio alone

Listen at 1x, from first word to last. Write the film's point and the question each act answered from what you heard. Mark timestamps where you lost the thought, doubted the narrator, felt hurried, heard a repeated cadence, or noticed a splice. Quote only a short fragment needed to locate the moment. Was the voice directed toward one listener, and did it seem to know why this fact matters? Record the three strongest and weakest performance moments.

For an audition, hear the continuous passage twice. On the second listen, compare candidate A and B using identical text and matched loudness. Choose on the fit to the *film's* teaching and emotional arc, not generic pleasantness. Avoid announcing which candidate came from which model before judging.

## Second pass: audio with the script

At each marked timestamp, diagnose one of these:

1. **Words:** wrong, skipped or swallowed word; number or proper noun; unclear consonants.
2. **Phrasing:** breath or pause splits a cause from its result, or punctuation makes a false boundary.
3. **Stress:** the emphasized word changes the claim or directs attention away from the picture.
4. **Delivery:** flat, overacted, same rise and fall on repeated sentences, question read as a statement, landing read as a teaser.
5. **Continuity:** change of voice, pace, room sound or energy between adjacent chunks; gap or click at the join.
6. **Technical:** clip, silence, loudness shift or audio corruption.

Inspect every `audio/timing.json` chunk boundary, every term on the pronunciation list, and the first and last minute. Note the source evidence for a name's pronunciation. Compare `audio/voice-qa.md` with what you heard; a machine check can suggest a location but cannot overrule the ear.

## Repair note format

| Time / chunk | What a viewer hears | Cause | Smallest fix | New take heard in context? |
|---|---|---|---|---|
| 02:14 / c08 | The explanation sounds like a new introduction | Paragraph/chunk break | Join the semantic passage and retake c08 | pending |

For each changed take, save its provenance and actual credit cost. Compare the repaired passage with the preceding and following one at matched level; then replay the full act. A new local PASS for the passage is not a full-film PASS if the overall voice changed.

## Verdict

- **PASS:** the full current narration was heard, defects were repaired or documented as minor, and the script, chunk cache, timing and captions correspond to the heard audio.
- **REVISE:** a listener found a meaning, trust, pronunciation, continuity or technical failure with a timestamp and proposed repair.
- **UNHEARD:** no audio-capable reviewer heard the current narration end to end. Report objective checks as partial evidence only.

The film's final mix needs a separate low-volume listen because sound can mask otherwise clear narration. The owner watch is a later, separate decision.
