# QA

A film is done only when every item below passes and the owner has watched it.
Run the checks after the final render, record each result with its evidence in
`out/qa-report.md`, fix failures, and re-run what the fix touched. Paths are
relative to the film directory, `films/<channel>/<slug>/`.

## Acceptance checklist

- [ ] It plays end to end, and the duration is within ±10 % of the target.
- [ ] **Sync report:** every event lands within ±2 frames of its cue. Verb events,
      highlights, labels and spot SFX are cued on their word; an object a noun
      names is cued to be in place and still 0.5-1 s *before* that noun
      (teaching skill, "Voice and picture: timing").
- [ ] No unintended static hold over 4 s; no black or blank frames; no
      overflowing or clipped text; no render errors.
- [ ] A contact sheet (one frame every 10 s) is reviewed, and the 5 weakest
      shots are redone.
- [ ] Loudness is −14 LUFS ±1 with true peak ≤ −1 dBTP, and the voice stays
      intelligible over the music throughout.
- [ ] Captions match the narration, and names are spelled correctly.
- [ ] **Fact check:** every factual sentence maps to a ledger entry, and
      reconstructions are framed as such.
- [ ] **Determinism:** 5 random frames re-rendered give identical hashes.
- [ ] **Originality:** the locations, heroes and hook differ from previous
      films, and no copyrighted characters or art appear.
- [ ] Every deliverable in §6 is present.
- [ ] **Screening** against the house quality bar (`showtime-standard.md`):
      the review panel passes the final cut, with no drift-only shots,
      recognizable people and places, and a thumbnail that names the topic
      at 320x180 (item 11).

## How each item is checked

### 1. Plays end to end; duration within ±10 %

| | |
|---|---|
| Artefacts | `out/film.mp4`; the target length in `brief.md` |
| Threshold | \|duration − target\| ≤ 10 % of target. The whole file decodes without errors. Audio and video stream durations agree within one frame. |
| How | Duration: `ffprobe -v error -show_entries format=duration -of csv=p=0 out/film.mp4`. Streams: `ffprobe -v error -show_entries stream=codec_type,duration -of csv=p=0 out/film.mp4`. Full decode: `ffmpeg -v error -i out/film.mp4 -f null -` (any output is a failure). Then watch it through once. |

### 2. Sync report: every event within ±2 frames of its cue

| | |
|---|---|
| Artefacts | `audio/timing.json`, the scene event lists, the rendered frames, the mix |
| Threshold | For every visual event, camera keyframe, SFX and music hit: \|fired frame − cue time × 30\| ≤ 2 frames (±67 ms at 30 fps) |
| How | Resolve every cue (beat or word, plus offset) against `timing.json`, and compare it with the frame where the event actually fires and with the SFX transient's position in the mix. Spot-check five beats in the preview with audio. `node toolkits/pixel-space/tools/lint.mjs` must report no raw-second cues, because a raw-second cue cannot follow the narration. |
| Tool | Sync report: planned. Lint: exists. |

### 3. No static holds, black or blank frames, text errors or render errors

| Check | Threshold | How |
|---|---|---|
| Static hold | No span over 4 s without visual change unless `shots.md` marks it as a deliberate hold | True freezes: `ffmpeg -i out/film.mp4 -vf freezedetect=n=-60dB:d=4 -an -f null -`. Pacing (a picture change every 2–4 s in the first 30 s and every 3–6 s after; a camera move alone doesn't count): gaps between consecutive events on the resolved timeline. Tool: planned. |
| Black frames | None | `ffmpeg -i out/film.mp4 -vf blackdetect=d=0.05:pix_th=0.10 -an -f null -`. View every hit: very dark night scenes can trip it. |
| Blank frames | None: no frame where a layer failed to draw (flat sky only, empty canvas) | Frames with very few distinct colours, plus the keyframes at every beat. Tool: planned. |
| Text | Every text block inside its panel and at least 8 logical px from the frame edge; no missing-glyph boxes; centred in its frame | Text-bounds report: planned. Meanwhile, inspect the keyframe of every beat with on-screen text in `shots.md`. |
| Render errors | Exit code 0, no errors or warnings, frame count = duration × 30 | The log of `node toolkits/pixel-space/render/render.mjs <film-dir>` |

### 4. Contact sheet reviewed; 5 weakest shots redone

| | |
|---|---|
| Artefacts | `out/contact-sheet.png`, the keyframe PNGs, `out/qa-report.md` |
| Threshold | One frame per beat, covering the whole film. Every frame reviewed against the checklist in `shot-grammar.md` → Contact-sheet review. Five shots redone, re-rendered and re-reviewed. |
| How | `node toolkits/pixel-space/tools/keyframes.mjs <film-dir>`. Confirm the sheet samples every beat (`--every 10` samples every 10 frames for a closer look). Read the PNGs. Run the squint, phone, sound-off and template tests. Pick the 5 weakest, fix them, re-render, regenerate the sheet, and log before and after in the report. |
| Tool | Exists. |

### 5. Loudness, true peak, intelligibility

| | |
|---|---|
| Artefacts | The audio track of the final `out/film.mp4`, not the pre-encode mix |
| Threshold | Integrated loudness −15 to −13 LUFS; true peak ≤ −1.0 dBTP; every narration word intelligible |
| How | `ffmpeg -hide_banner -i out/film.mp4 -map 0:a -af ebur128=peak=true -f null -` and read the summary (I and true peak). Listen end to end on laptop speakers, and the act climaxes and every music hit on a phone at low volume. Optional: run speech-to-text on the final mix; a word recognized in the dry narration but not in the mix is a mix failure. |
| Tool | ffmpeg: exists. Speech-to-text check: planned. |

### 6. Captions match narration; names spelled correctly

| | |
|---|---|
| Artefacts | `out/captions.srt`; the `## Narration` text of `script.md` with markers and comments stripped; the ledger and the pronunciation dictionary |
| Threshold | Word-for-word match after normalizing case and punctuation. Every proper noun is spelled as in its primary source. At most 2 lines per caption, about 42 characters per line. Captions cover the full narration with no gaps or overlaps. |
| How | Diff the caption text against the narration text. List every proper noun and check it against the ledger. Listen once to every name in the narration. |
| Tool | Caption diff: planned. |

### 7. Fact check

| | |
|---|---|
| Artefacts | `script.md`, `research/ledger.md`, `shots.md`, the keyframes |
| Threshold | 100 % of factual sentences tagged. 0 unresolved tags. 0 `low`-confidence claims stated as fact. Every `disputed` row narrated as a dispute. Every on-screen fact carries a claim id in `shots.md`. Every reconstruction span shows its stamp for its whole duration and is framed in the narration. Every quote is verbatim with a locator. Allegations are labelled with their legal status. |
| How | Parse the `[cN]` tags against the ledger. Then hand `script.md` and the ledger to a reviewer who did not write the script (a fresh subagent): it reads every sentence and flags untagged facts, overstatements and unframed reconstructions. Check the stamps on the keyframes. Rules: `research-and-claims.md`. |
| Tool | Tag parser: planned. Independent review: manual. |

### 8. Determinism

| | |
|---|---|
| Artefacts | The film's scenes and the engine |
| Threshold | All hashes identical for 5 random frames; zero lint violations |
| How | `node toolkits/pixel-space/tools/determinism.mjs <film-dir>` (5 random frames: Node vs Node vs Chromium). `node toolkits/pixel-space/tools/lint.mjs` (bans `Date.now`, `Math.random`, `performance.now` in the engine and scenes). |
| Tool | Both exist. |

### 9. Originality

| | |
|---|---|
| Artefacts | This film's `world.md` and hook; every other `films/*/world.md`; the contact sheet; `out/covers/` |
| Threshold | Hook image, main locations and heroes differ from every previous film. Story shape, palette and signature-transition objects should differ too; a repeat needs a reason in the report. No copyrighted characters, game sprites or artwork. `AFTER A PHOTO` shots are based on public-domain or licensed images. |
| How | Write a side-by-side table in the report: this film against each previous film on hook, heroes, locations, shape, palette and dive objects. Review the contact sheet and thumbnail for borrowed characters or art. |
| Tool | Planned (cross-film comparison sheet). Manual meanwhile. |

### 10. Every deliverable present

| File | Check |
|---|---|
| `out/film.mp4` | 1080×1920, 60 fps, H.264, AAC audio: `ffprobe -v error -show_entries stream=codec_name,width,height,bit_rate -of default=nw=1 out/film.mp4` |
| `out/captions.srt` | Present, parses, and covers the narration (item 6) |
| `publish.md` | caption, hashtags and title drafts per platform; the source of the number stated; no "AI" wording. |
| `out/covers/` | one cover per platform; the question and the ? with its square readable at 360 px wide and inside Instagram's 3:4 crop. |
| `out/contact-sheet.png` | Present (item 4) |
| `out/qa-report.md` | Present, with every item above |

### 11. Screening against the house quality bar

| | |
|---|---|
| Artefacts | `out/film.mp4`, frames every 2 s (`keyframes.mjs <film-dir> --every 2`), `shots.md` with its action column, `out/thumbnail-small.png`, the title |
| Threshold | The review panel ([review-panel.md](review-panel.md)) passes the final cut. Fresh-context reviewers only. Any MUST fix blocks delivery. |
| How | **The screening director:** for every shot, names what happens in it; every shot whose only motion is drift, parallax or texture (dust, flicker) fails. The people and places the narration names are recognizable as themselves (likenesses, real landmarks), with familiar colours applied consistently; every generic stand-in where a recognizable one belongs is a MUST. Pacing and picture sync as in the prompt. **Thumbnail topic test:** the YouTube viewer sees only `out/thumbnail-small.png` and the title for one second and says what the video is about; a wrong or vague answer fails. **The 10-year-old:** says what the film is about after 30 s and logs no `BORED` stretch over 20 s. Accuracy and, for political topics, neutrality check the numbers and people on screen. Record the panel's findings and fixes in the report. |
| Tool | Prompts: `review-panel.md`. Frames: `keyframes.mjs`. Review: manual (fresh subagents). |

## `out/qa-report.md` format

```
# QA report: <slug>
Rendered 2026-11-01 · Duration 18:42 (target 18:00, +3.9 %) · Render time 41 min · Credits spent 61,200

| # | Check | Result | Evidence |
|---|---|---|---|
| 1 | Duration ±10 %, decodes | PASS | ffprobe 1122.4 s vs 1080 s; clean decode |
| 2 | Sync ±2 frames | PASS | sync report: 412 events, worst 1 frame |
| … | | | |

## Redone shots
| Shot (beat) | Problem seen | Fix |

## Not verified
- What was not checked, and why
```

End with the report the orchestrator gives the owner: what was verified and
how, what was not, credits spent and render time. Nothing is marked
ready-to-upload until the owner has watched the film, in batch mode too.
