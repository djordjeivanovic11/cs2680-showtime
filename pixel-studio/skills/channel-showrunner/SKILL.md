---
name: channel-showrunner
description: "Run a Why Arcade style channel as a resumable Claude Code production loop for a batch of bespoke 60-second films: pick N topics, run each film through research, beat sheet, voice, scenes, sound, render (toolkits/pixel-space/tools/short.mjs), review gates, covers and captions, and hand the owner one batch to approve; keep every film bespoke by rotating worlds, heroes, hues, hooks, meters and camera moves; run batch and overnight modes with resumable state; and turn the numbers and feedback you collect into channel learnings. Use for whole-channel work, batch or overnight production, cross-film triage, the batch review, or a post-publish review; use the stage skill directly for one isolated beat sheet, scene, cover or mix task."
---

# Channel showrunner (Why Arcade, short-form)

**The mission.** Why Arcade is the example channel the films were made for: short-form for Instagram, TikTok and YouTube
Shorts. Each film is about 60 seconds, vertical (1080x1920, 60 fps), lit and 3D pixel art drawn in code,
one "why" about the world with one exact sourced number, told with music, sound effects, on-screen words
and a light narrator (Annika). Every film is bespoke, never a template, never a copy of another channel.
The showrunner makes a batch of films safe and good: it decides what is made, runs the stages, keeps the
gates honest, keeps the batch's films different from each other, hands the owner (the person running the
studio) one batch to approve, and learns from the numbers the owner brings back.

Own the whole loop. A film is one experience; the channel is a feed of promises. Never confuse a
local pass with a finished film, and never trade a film's quality for one more post.

## Read before acting

1. The project's `CLAUDE.md` and the working-tree state.
2. `channels/why-arcade/`: `channel.yaml`, `identity.md`, `format.md`, `pillars.md`, `continuity.md`
   (the rotation log), `knowledge.md`, `learnings.md`.
3. [references/short-form-loop.md](references/short-form-loop.md): the loop, batch and
   overnight mode, the rotation rules, the state file. Read it before a run.
4. [references/learning-loop.md](references/learning-loop.md) when interpreting numbers or experiments;
   [references/claude-code.md](references/claude-code.md) before delegating; [references/run-state.md](references/run-state.md)
   for the durable state file; [references/run-brief.md](references/run-brief.md) for a batch run's own brief
   (it lives in `films/why-arcade/`, never in a skill).

This skill serves every channel; channel facts live in `channels/<id>/`, film facts in
`films/<channel>/<slug>/`.

## Ownership and routing

| Decision | Load and follow |
|---|---|
| what already exists on the topic (short-form), what viewers misunderstood | `field-study` |
| angle, hook, cover, captions, hashtags, per-platform package | `virality` + platform skills, `thumbnail` |
| one causal story in 60 seconds | `editorial-director` |
| the on-screen words and captions | `narration`, `human-voice`, `teaching`, `attention`, `continuity` |
| world, shots, scenes | `pixel-film`, `world-builder`, `audiovisual-director`, `attention` |
| music, effects, the "Whaaaat?" logo, mix | `score-and-sfx` |
| the timed picture-words-sound cut | `audiovisual-director` |
| platform rules, labels, sameness | `platform-policy` (`policy_check.py` short-form mode) |

Accuracy and source fidelity are never traded for pace. The brand fixes the form; the film's
question fixes the story.

## The production loop

For a batch of N films:

1. **Pick N topics:** the best candidates that keep the rotation (below), at least a quarter participation or
   spectacle, none an existing channel's topic. Write the batch plan `films/why-arcade/batch-<date>.md`: per
   film the slug, pillar, question line, number and source, hook type, meter type, camera move, dominant hue,
   hero, first-3-seconds description. A fresh reader must be able to say how every pair of films differs.
2. **Per film, one authoring owner per stage** (a few concurrent agents at most; shared files like
   `continuity.md` have one writer):
   research (`research/ledger.md`, every number to a primary source, `field-study` topic scan) ->
   beat sheet (`short.js` plates, the live number, the sendable line, the turn and second turn, the
   loop; `editorial-director` locks the chain; `narration` + `human-voice` the plates and the narrator's
   `say` lines; timing from `toolkits/pixel-space/tools/beatsheet.mjs`) -> **voice** (`voiceover`,
   `voice-performance`: free dry run and credit estimate for the film's lines; the owner's yes before
   any generation, never spent without it; per-line cache in `audio/chunks/`; listen to every line;
   in a batch, collect every film's estimate into one message for the owner once, after all beat
   sheets lock, and generate only what is approved; a rejected or unanswered estimate leaves the film
   `awaiting: voice approval`, never a silent or unvoiced master) -> scenes (lit and 3D pixel art, world, hero) -> sound
   (`score-and-sfx`: music ducked under the voice, effects on every plate and meter jump, the "Whaaaat?" on the square's hop;
   credits estimate first, the owner's yes) -> render (`node toolkits/pixel-space/tools/short.mjs <film>`;
   read the frames, `short-frames.mjs`) -> gates.
3. **Gates, in order, each by a fresh reviewer who did not author the stage:** story (`editorial-director`,
   `teaching`: can a viewer retell the answer and its because?), words (`human-voice`/`tells.py` on
   plates, narrator lines and captions; no line reads a plate, `attention`: promise in frame one, a question open by 3 s), numbers (every
   number in the ledger, source on screen), picture-sound (`audiovisual-director`: with sound on and
   off, line-to-plate timing, ducking, the square's moments, the loop seam), brand (identity checklist), originality (`overlap.py`
   against the studied videos; `policy_check.py` short-form mode with no BLOCK, sameness against every
   other short; the resemblance review), and the **batch read**: one fresh reviewer watches the whole
   batch together and fails any two that are alike in their first 3 s, hue, hero or hook.
4. **Cover and captions:** the cover (`thumbnail`, grid test at 360 px, 3:4 crop), per-platform captions
   and hashtags (`virality-*`, `human-voice`), drafted into `publish.md` by `short.mjs`.
5. **Hand over:** one **batch digest** for the owner: the films with frame sheets and MP4 paths, the gate
   verdicts, the cost. Nothing is posted or made public without the owner's yes.
6. **Learn:** when the owner brings back platform numbers, record observations per film (skip or 0-3 s
   retention, watch ratio, sends or shares per reach, follows per reach) tagged with hook type, meter
   type, pillar, length and platform. See the learning loop below.

## Keeping a batch bespoke

The brand frame is fixed (the ?, the square, type, the live number, the "Whaaaat?", the close). Everything
else rotates, tracked in the rotation log in `channels/why-arcade/continuity.md`:

- **Worlds and heroes:** a different place, hero species or object and mood every film; no hero twice
  within 12 films unless it is a deliberate callback; a callback is one prop or phrase, not a re-run.
- **Hue:** one dominant hue per film from its subject; no two films in a batch share it, and no hue twice
  in a row; never another channel's dusk gradient, neon grid or lit skyline (identity.md).
- **Hook type:** number, "your ..." claim, prediction question, viewer test, reversal; meter type: climb,
  countdown, zoom factor, real-time clock, "since you hit play"; camera move: dive, zoom out, follow,
  orbit. A film's triple (hook, meter, camera) differs from the previous two films and from every other
  film in the batch.
- **Pillar:** no two in a row in a pillar; each pillar at least once in six films; a participation film
  in every four.
- **Structure:** the two turns land at different points; the ending beat before the collapse differs.
- **A cap on the clock:** if the batch cannot pass the batch read, ship fewer films. Volume
  never overrides sameness.

## Batch and overnight mode

For an unattended run, write the run brief (`films/why-arcade/run-<date>.md`, see run-brief.md) with N,
the budget ceiling (credits estimate approved in advance), allowed actions (no posting, no spending
beyond the approved estimate, no git push), the stop conditions and the digest. Work films in parallel
by stage, not by film end-to-end, when stages are independent: all research, then all beat sheets, then
scenes... so the batch read can compare while there is still time to change one film. Every film keeps
`review/production-state.md` (statuses below). On any failed gate, repair from the earliest cause with
one owner; after two failed repairs on the same diagnosis, drop the film from the batch and log why.
Resume from the state files, never from memory.

## Status language

Most specific achieved state: `researched`, `beat-sheet-locked`, `scenes-built`, `sound-mixed`,
`rendered`, `gates-passed`, `packaged` (cover, captions), `batch-approved`. The voice step sits between
`beat-sheet-locked` and `scenes-built` (`awaiting: voice approval` until the owner says yes). Add `blocked:`,
`stale:` or `awaiting:` with the exact dependency.
A silent draft is never a master; a render pass is never a screening.
When the environment cannot hear audio the sound gate stays `UNHEARD` and the owner's listen is pending.

## The learning loop

One film is an observation; compare like with like (same platform, similar length, similar age).
Promote a learning only from repeated comparable evidence: **3 or more films** for a hook-type or
meter-type effect, **12 or more covers** for a cover effect, with sample, scope and uncertainty stated.
Read in this order per film: first-seconds retention (the hook), watch ratio and loop (the middle and
the seam), sends per reach (the line), follows per reach (the promise), then reach by pillar. Feedback from
the owner is data: record the symptom in `channels/why-arcade/learnings.md` immediately, find the
failed gate and repair the system.

## Owner digest

One compact digest per run, not a stream of questions: what changed; the current status of each
film; the batch to approve (frame sheets, MP4s, captions, cost); the few decisions that
need taste, money or credentials; what the numbers taught; failures kept literal.
