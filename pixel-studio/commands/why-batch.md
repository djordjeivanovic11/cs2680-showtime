---
description: Run the day's batch of N Why Arcade shorts through the channel-showrunner loop and stop at owner batch approval
argument-hint: "<N>"
---

Run today's batch of `$ARGUMENTS` films (a number; if empty, ask).

Delegate to the `showrunner` agent if available (this plugin's `showrunner`), otherwise act as it. Load `channel-showrunner` and follow `skills/channel-showrunner/references/short-form-loop.md`; the method lives there, not here.

1. Pick N topics (from the owner's list, or propose them and run the topic test, `channels/why-arcade/format.md` section 7). Say when you lower N; ship fewer films rather than alike ones.
2. Rotate with `channels/why-arcade/continuity.md`: pillars (no two in a row), and no two films in the batch or the last three films sharing first 3 seconds, hue, hero, hook type, meter or camera move.
3. Write the plan `films/why-arcade/batch-<YYYY-MM-DD>.md` (one row per film: slug, pillar, question line, number, hook, meter, camera, hue, hero, first-3-s, status).
4. The voice step, once per batch: after the beat sheets lock, run each film's voiceover dry run (free), put **one** combined credit estimate (films, lines, words, credits) to the owner and wait for the yes; generate only what is approved, and mark a film `awaiting: voice approval` if it is not.
5. Run each film through the `/why-film` stages (a few agents at once; one authoring owner per stage per film). Each film gets its own fresh-context `/why-review`.
6. The batch read: one fresh reviewer given only the day's frame sheets, the 360 px cover grid and the captions answers per pair whether a viewer could swap the two films; a failing pair is fixed upstream (angle, hero, first picture), never by recolouring.
7. Produce one batch review page for the owner (frame sheets, MP4 paths, gate verdicts, voice and sound credits spent) and ask for batch approval. Record state in each film's `review/production-state.md`; a resumed run continues from the earliest unpassed gate.

Never post, spend or call platform APIs without the owner's approval; never print or store secrets.
