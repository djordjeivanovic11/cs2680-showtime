---
name: audiovisual-director
description: Direct and review the timed relationship among picture, on-screen words, music, sound effects and the light narrator's lines (Annika) in a 60-second Why Arcade short - when each plate arrives against its picture event, the square's moments (pop at 0.3-0.6 s, hop with the "Whaaaat?" on the number, the collapse), music hits and drops at the turns, a sound effect on every change, when each spoken line lands against its plate and picture, the redundancy rule (a line never reads a plate), music ducking under the voice, the loop point - judged on the rendered artifact with the sound on and off. Use at the shot-list preflight, the animatic and the final screening, or when a short feels confusing or flat despite a clean beat sheet. Requires evidence from the rendered artifact; a silent draft receives only a visual verdict.
---

# Audiovisual director (shorts, with a light narrator)

The unit of judgment is the second a viewer actually sees and hears. A plate and a picture can each be
clear while their combination is not: the word can arrive after the thing it names, cover the thing it
names, say what the picture already shows, or fight a sound that hits on the wrong frame. This skill
owns those interactions and the cut that makes the whole 60 seconds work. It does not replace
`editorial-director` (the chain), `narration`/`human-voice` (the words), `teaching` (the idea per beat),
`attention` (the clock and the viewer's question), `continuity` (canonical pictures and the brand),
`score-and-sfx` (making and mixing the sound) or `pixel-film` (technical QA). The evidence is in
[references/research.md](references/research.md).

## Route by artifact

| Artifact | Decides | Status ceiling |
|---|---|---|
| `short.js` + `shots.md` | the plan: plate, picture event and sound event name the same thing | `PLAN REVIEWED` |
| silent draft or frames, `audio/timing.json` | actual picture, legibility, focal competition, holds, loop | `VISUAL DRAFT REVIEWED`; sound and words timing untested |
| animatic or draft with the current music and SFX | whether the 60 s works with words, picture and sound together | `ANIMATIC PASS` after a screening |
| encoded final MP4 with the current mix | whole-film work, with sound on and off | `AUDIOVISUAL PASS` after a screening and independent recheck |

First verify the artifact matches the current beat sheet, timing, scenes and mix (record path, hash,
duration, streams). If `short.js` changed after the music or mix, the old timing and audio are stale.

## What to judge in each beat

- **Referent:** can a newcomer point to what the plate names, at the moment it is read? The plate
  arrives 0.3-0.5 s before its picture event, over where the eye already is, never over the hero's face or the live number.
- **Words against picture:** plates add the name, the because, the number; any plate that describes
  the picture is cut. At most 6 words, readable in its hold (about 0.5 s a word, minimum 1.8 s).
- **The square's moments:** present beside the live number from frame one; the pop at 0.3-0.6 s with a
  click and a one-beat camera recoil (the visual "wha?" for sound-off viewers); the hop with a thunk and
  "Whaaaat?" exactly when the number lands; the close collapses the picture into the square, which
  becomes the dot of the "?"; the film loops to frame one.
- **Music hits and drops:** the beat grid (about 120 BPM) lines up with plate changes; a hit or a drop
  marks turn 1, turn 2 and the number; at most 3 deliberate deviances; the music resolves on the loop
  bar. Silence is a deviance, used once.
- **SFX on every change:** a transient on each plate, camera event, reaction and meter jump, varied
  (a repeated whoosh stops working); the first 3 s carry about 5 events. The sound sits where the
  picture event is, not a beat late.
- **Voice against picture and plates:** each line starts just after its plate and on the thing the
  picture shows, never before the picture can be understood, never over the number's landing, the
  square's hop or the "Whaaaat?", never over a dense run of fast changes. **Redundancy rule:** a line
  that reads or paraphrases its plate is a `SHOULD` (cut one of them); a line that is the only carrier
  of the number or the claim fails the muted test (`MUST`).
- **Ducking:** the music drops under each line by a few dB without pumping, returns on the bar, and
  the voice stays clear on a phone speaker; the brand sounds and effects on key changes stay audible.
- **Sound-off pass:** with the sound off, frame one still states the promise, a question is open by
  3 s, the turns read, the number lands, the square pops. Sound and voice add feel and the because; they are never the only carrier of a claim or the number.
- **Load:** one place to look at each plate; no movement, label or sound competing with the key claim;
  never fast cuts, dense words and loud peaks together.
- **Loop:** last frame equals the first (within noise); the sound resolves into the first beat; the
  replay's opening plate now means more.
- **Rhythm:** a change every 1.5-3 s, none over 3.5 s, no black frame, the peak before 70%.

Classify a failure `MUST` when it obscures a factual claim or the number, breaks the cover's promise,
hides the question, misdirects the eye at a turn, clips or mutes the key sound, or fails the sound-off
test; `SHOULD` for concrete friction with a fix; `NICE` for polish. Give time, beat, evidence, cause
and the exact repair (change the plate, the picture, the cue, the cut or the mix; say what it invalidates).

## Screening method

1. Prepare the sheet: `python3 skills/audiovisual-director/scripts/screening_sheet.py <film> --gate <gate> [--clips]`
   (for a beat-sheet film it lists each beat with its plate and marks the opening 3 s, holds over 3.5 s
   and the last 5 s). It judges nothing.
2. A fresh reviewer sees the cover, then the encoded film once at 1x with the sound off, then once
   with it on, and writes the question they thought it answered, where they lost the thread, and what
   they would send a friend. Preserve this before showing the brief.
3. Rewatch the first 3 s, both turns, the number, the close and every flag, with
   `node toolkits/pixel-space/tools/keyframes.mjs <film> --every 1`, `python3 skills/attention/scripts/short_map.py <film>`
   and short clips. A contact sheet cannot prove synchrony or audibility.
4. Repair the cause, re-render the interval, rewatch with its neighbours; at the final gate screen
   the whole new encode again. An independent verdict is required (fold into the review panel's director).

## Evidence honesty

If the environment cannot play or hear video, do the frame and timing analysis, record `AUDIO NOT HEARD`,
and leave audiovisual and master status `UNTESTED`. Never write that an agent "watched" or "listened"
unless it perceived the encoded playback. Write the report to `<film>/review/<gate>/audiovisual.md`.
The owner watches before anything is released.
