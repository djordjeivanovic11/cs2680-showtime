# Voice-performance checks (Why Arcade's light narrator, Annika)

## compass

Active for Why Arcade's light narrator (voice Annika): 6-10 short lines in 60 s, a friend reacting and giving the because, never reading the plates; the voice rests while the number lands and the "Whaaaat?" plays; the film still works muted. Direct each line (stress word, where it rests), listen to every line alone and in the mix, retake only the faulty line, and generate only after the dry-run estimate and the owner's yes. Apply the method below at 60-second scale.

VOICE PERFORMANCE COMPASS. The written script and the spoken performance are different artifacts. A correct transcript can still sound synthetic. Give the narrator a point of view, hear the audio end to end, and mark the exact moments where phrasing, emphasis, pronunciation, rhythm or a chunk join breaks the telling. Fix the cause, retake only the affected passage, then listen again in context. A forced alignment or ASR score cannot certify naturalness. Record whether the audio was actually heard.

## stage: plan

- Read the channel voice and the full script. Name the film's stance, act energy curve, semantic stress, deliberate pauses and risky names or joins in `audio/performance.md`.
- Choose a continuous audition passage with an explanation, turn and landing; use the opening too if it needs a different register.
- Run `python3 skills/voice-performance/scripts/performance_scan.py <film>` (free). Fix its ERRORs and consider each WARN at its source: script, paragraphing / `merge_short_paragraphs_chars`, authored `{pause}`, pronunciation alias. It predicts risk; it does not hear.
- Narration not in English, or quoting old, dialect or verse text, or naming people from another language: write `research/accents.md` before any paid audio. Give each risky word (archaic forms, rare inflections, names, known TTS mis-stresses) its sourced dictionary accent, the beat and speaker, a proposed fix (reword, respelling, or stress-only inline IPA with no `ː`) and a confidence. Test the IPA method on three or four words with a native listener before applying the list. Unsourced words go to the owner's ear.
- Read `channels/<id>/audits/voice-performance.md` and `references/provider.md`: do not plan a delivery control the pipeline cannot send.
- Run the voiceover dry run. Track applicable owner approval and spending ceiling before generation.

## stage: audition

- Compare the same words at matched level. Judge comprehension, stress, phrasing and whether the voice can carry the film's length.
- Audition through a small `films/tests/<name>-audition/` film and the normal dry run; vary one thing at a time (each variant of a setting, seed, voice or model is new paid audio).
- Record the settings, provenance, real credits and recommendation. Preserve the channel's chosen voice unless the owner changes it.

## stage: voice-lock

- Hear the assembled narration at 1x without a transcript, then with the script and timing. Inspect beginning, middle, end, every name, every word on the stress list and every join.
- Record timestamped defects and route each to script, pronunciation, passage/context, generation, assembly or mix.
- Reassemble after retakes; regenerate timing, captions, mix and renders touched by changed words or duration. Re-run the scan after any chunking or `voice.json` change (a stale `timing.json` is reported when its chunk count differs from the plan).
- State PASS, REVISE or UNHEARD, with who or what listened. A text scan alone is UNHEARD.

## stage: final-mix

- Listen on modest speakers at low volume, especially the hardest sentences and music hits.
- Confirm no words vanish beneath sound and the final MP4 is synchronized to current timing. Record pending owner watch separately.
