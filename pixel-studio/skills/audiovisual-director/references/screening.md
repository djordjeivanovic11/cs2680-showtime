# Timed screening and repair record

Use this at the voiced animatic and final screening gates. The reviewer is fresh to the film and did not write the section under review. Give it only the current title, thumbnail and encoded artifact for the first pass; do not reveal the outline, visual notes, source, old reports or intended answer until it has written its first-view response.

## First-view prompt

> Play the film at normal speed from start to finish with sound. Stop only to record the clock time when you become confused, want to leave, cannot hear a line, or see an image that appears to contradict the voice. Do not rewind yet. Afterwards, write in plain words: what question did the film answer, what was its answer and why, what image made that answer click, and which moments were memorable? Name the section where your understanding broke. State whether you actually heard playback or only inspected visual samples.

For an animatic, placeholder cards are expected; judge the planned sequence and timed explanation, and identify which conclusion cannot be tested until the scene moves. For a silent draft, use only the visual questions and report `VISUAL DRAFT REVIEWED`.

## Screening sheet

`python3 skills/audiovisual-director/scripts/screening_sheet.py <film> --gate <gate>` writes
`<film>/review/<gate>/screening-sheet.md`: a row per beat (start, end, spoken text, visual note) and the reasons an
interval must be rewatched (opening 60 s, act joins, attention flags, holds over 8 s, last minute). `--timing <file>`
accepts an estimated draft timing and labels the sheet ESTIMATED; `--clips` cuts short clips from `out/film.mp4`
into `out/screening/` when ffmpeg exists. The sheet only prepares the screening; it does not say whether anything works.

## Diagnostic pass

After preserving the first response, give the reviewer the spoken script, `shots.md`, `audio/timing.json`, `channels/<id>/knowledge.md`, and the attention map. Review the first 60 seconds, every mechanism and section join, every flagged interval, and the last minute. For each:

1. Write the viewer's current question and the one point this interval must deliver.
2. Locate the spoken clause and its cue time, the object the viewer should watch, the actual visual event and sound event in the encode. Inspect moving footage around the cue; use frames before, at and after the word to diagnose timing.
3. Check whether the visible operation makes the literal mechanism understandable, including what the metaphor stands for and where it stops being literal. Ask the teacher's teach-back question from `skills/teaching/references/explanation-review.md`.
4. Check for competition: another mover, bright label, face, text, sound or cut at the key word. Check that the result remains long enough to see and that the narration names any key on-screen claim.
5. Give a specific repair and its owner: script, voice take, shot/scene, cue, mix, package, or research. If the script changes, all voice-derived timing, captions, mix and render are stale.

Keep an interval card for each mechanism: word onset (from `timing.json`), frame at which the object is in place, frame at which its label or number is readable, frame at which the result completes, and the sound event. Typical faults are collected in [examples.md](examples.md).

The renderer's cue system can resolve planned frames, but it cannot prove the viewer sees the intended event. Confirm a sample in the encoded frames. Use the `pixel-film` QA tolerances for technical sync; apply judgment to instructional order and legibility.

## Report shape

```markdown
# Audiovisual screening: <film> — <gate>

Artifact: path, SHA-256, duration, stream summary, source revision
Coverage: full encoded playback with audio / selected clips / frames plus transcript / silent draft
Status: AUDIOVISUAL PASS / FAIL / VISUAL DRAFT REVIEWED / UNTESTED

## First-view response
Question heard; answer heard; image that made it click; points of confusion or exit.

## Findings
| Priority | Time and beat | Evidence in the encoded artifact | Why the viewer loses meaning | Exact repair and owner | Recheck |
|---|---|---|---|---|---|

## Repairs and re-screen
Changed artifact and hash; interval viewed with preceding/following context; full-film re-screen after final fixes.

## Independent verdict
Reviewer, inputs, what it actually perceived, teach-back, outstanding MUSTs.

## Limits
Audio not heard, estimated timing, absent device playback, or other checks that remain untested.
```

If a reviewer cannot perceive audio and video together, use `UNTESTED` for the combined verdict. It may still report confirmed visual, script and timing defects. The highest useful next step is to prepare short review clips at each suspected interval and an owner screening sheet with timestamps; do not convert a proxy into a pass.
