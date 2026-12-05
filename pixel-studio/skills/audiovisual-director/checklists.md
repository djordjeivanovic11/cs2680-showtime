# Audiovisual director checklists

Method in [SKILL.md](SKILL.md) (60-second shorts, light narrator).

## compass

Judge the rendered second, not the separate plan. Picture, plates, music, sound effects and the narrator's few lines carry the film (the plates and picture alone must still tell it muted). First view the current encode without the author's notes, sound off and then on, and preserve what a new viewer understood. Then inspect the first 3 s, both turns, the number, the close and every flagged interval: each plate arrives 0.3-0.5 s before its picture event and adds what the picture cannot; each spoken line lands just after its plate, never reads it, and never covers the number, the hop or the "Whaaaat?"; the music ducks under the voice and returns on the bar; the square pops at 0.3-0.6 s, hops with "Whaaaat?" when the number lands, and collapses into the "?" at the close; a sound effect lands on every change; music hits and drops mark the turns; the loop is seamless. Repair the cause, re-render, re-screen with context. Record exactly what was seen and heard. A silent draft or frames-only review cannot pass an audiovisual gate.

## stage: shots

- For each beat write the plate, the picture event it names, the sound event, the narrator's line if any (it must not repeat the plate), and what the plate adds that no pixel can.
- Plan the first 3 s second by second (about 5 events, the question open, the square's pop at 0.3-0.6 s) and the close.
- Flag plates that describe the picture, plates arriving after their event, held frames over 3.5 s, and movement that competes with the named thing.
- Mark the music's hits and drops: turn 1, turn 2, the number; list at most 3 deviances. Mark where the voice rests.

## stage: animatic

- Verify the animatic uses the current `short.js` timing and the current music; label estimated timing explicitly.
- Preserve the first uninterrupted 1x response, sound off then sound on.
- At every flagged interval, inspect moving clips and sound in context. Record time, beat, cause and repair.
- Make the screening sheet (`scripts/screening_sheet.py`) from current timing; re-run `short_map.py` first.

## stage: final

- Verify the final encode's streams and the current beat sheet, music and mix provenance (the mix is stale if older than its cue sheet or the last scene edit).
- Screen the whole 60 s at 1x, sound off and on (check line timing against plates, the redundancy rule, ducking and voice clarity with the sound on), with the opening, turns, number, square moments, close and loop checked again after local fixes.
- Use a fresh reviewer for the final verdict; a `MUST` blocks the gate. Document what the agent could actually perceive.
