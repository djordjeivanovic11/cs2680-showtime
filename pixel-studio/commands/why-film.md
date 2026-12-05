---
description: Make one Why Arcade short end to end (research, beat sheet, scenes, short.mjs, gates, covers, captions) and stop at owner approval
argument-hint: "<slug or topic>"
---

Make one Why Arcade film: `$ARGUMENTS` (a slug under `films/why-arcade/`, or a plain topic).

You are running the `channel-showrunner` short-form loop for a single film. Do not restate method here; the skills hold it.

1. Load, with the Skill tool, before each stage: `channel-showrunner` (and read `skills/channel-showrunner/references/short-form-loop.md`), then per stage the skills in the project's `CLAUDE.md` table "Working on films: the skills, every time": ideation `field-study`, `editorial-director`, `virality`, `thumbnail`, `continuity`, `attention`, `teaching`, `human-voice`, `platform-policy`; beat sheet and narrator lines `narration` + `human-voice`; voice `voiceover` + `voice-performance`; scenes `pixel-film`, `world-builder`; sound `score-and-sfx`; packaging `thumbnail`, `virality` + `virality-instagram` / `-tiktok` / `-youtube`.
2. Read `channels/why-arcade/` first: `identity.md`, `format.md`, `pillars.md`, `continuity.md` (rotation log), `knowledge.md`, `learnings.md`, `audits/`. If `$ARGUMENTS` is a plain topic, run the topic test (format.md section 7). Keep the film bespoke: a different world, hero, hue, hook type, meter and camera move from the last three films; never an existing channel topic.
3. Stages, in `films/why-arcade/<slug>/`: `brief.md`; field study (`field-study`, overlap check); `research/ledger.md` (every number and claim sourced); `short.js` (the beat sheet: plates plus the narrator's `say` lines, about 120-155 words, never reading a plate); **the voice step** (Annika): run the voiceover dry run, print the line count, words and credit estimate, and wait for the owner's yes before generating (`audio/chunks/`, per-line cache); scenes and `data/`; then
   `node toolkits/pixel-space/tools/short.mjs films/why-arcade/<slug>` (beatsheet, sound, render, verify, covers, captions; cached; never posts or spends).
4. Read the rendered output yourself: `out/contact-sheet.png`, `out/covers/`, `out/verify.md`; `node toolkits/pixel-space/tools/short-frames.mjs films/why-arcade/<slug> --at 0,3.2`. Show, then verify .
5. Gates: `python3 skills/human-voice/scripts/tells.py films/why-arcade/<slug>/short.js` and on `captions.md` (and the narrator's lines, one per line in a text file); the film also watched muted; `python3 skills/attention/scripts/short_map.py films/why-arcade/<slug>`; `python3 -I skills/platform-policy/scripts/policy_check.py films/why-arcade/<slug>`; fresh-context reviewers via `/why-review films/why-arcade/<slug>` (an author never approves its own repair).
6. Write `review/production-state.md` (format in `skills/channel-showrunner/references/run-state.md`), and update `channels/why-arcade/continuity.md` only when the film locks.

Stop at owner approval. Report the slug, MP4 path, frame sheet, covers, gate verdicts and any decision only the owner can make. Never post, publish, spend credits or touch secrets. Estimate any credit spend first (the voice lines included) and wait for a yes; without it, report the film as `awaiting: voice approval`. Nothing viewer-facing mentions AI.
