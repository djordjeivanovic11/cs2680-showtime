# Field-study checklists

The text the field-study hook injects (`scripts/field-study-hook.mjs`). The `compass` section goes
into every session and subagent. Each `stage:` section goes in the first time an agent writes that
stage's file in a session. The reasoning and evidence are in [SKILL.md](SKILL.md) and
[references/research/](references/research/README.md). Keep each section short; every line has to
earn its place in an agent's context.

## compass

FIELD-STUDY COMPASS (Why Arcade; full method in skills/field-study/SKILL.md). Before a short is written, study the short-form videos already made on its topic, to make ours different and better, never a copy:
1. Draft our own ten-line version first (question, surprise, first picture, hook plate, two turns, number), then study 5-8 videos chosen on purpose (a top outlier, a typical one, a flop, a master, one from a nearby field), each judged against its own channel's median.
2. Public search results, pages and comments only; no login, no file downloads. Read what is on screen (first plate, first 3 s, plates, number, turn, meter, loop, sound), write reverse outlines and decisions in our own words, close the tabs.
3. Comments are the best public signal: questions, confusions, corrections, "now do Y". Popular is not correct; a video is never a source for the ledger.
4. Find what the field assumes (same hero, first picture, number framing, hook, structure) and challenge one; keep the search words and the question, change the angle, hero, first picture and turns.
5. Before the beat sheet locks, `overlap.py` passes on the plates and a fresh reviewer finds no beat-by-beat resemblance; a shared first 3 seconds is a fail.
Before choosing an angle, writing a brief or beat sheet, or studying a channel's craft, load the `field-study` skill with the Skill tool.

## stage: idea

- Has the topic scan run? `research/field.md` must hold the dated blank-page draft (written before any video was opened), the sample with outlier ratios, reverse outlines in our words, the comment harvest, what the field assumes, and the decision note (keep / change / avoid / gap).
- The angle challenges one assumption the field shares or fills a gap the comments show. Say which in `brief.md`.
- The title keeps the words people search; the hero, first picture, hook plate and turns differ from every studied video.
- Viewer confusions from comments go to the teaching plan as misconceptions to name and break.
- Every fact first met in a video is traced to a primary source before it enters `research/ledger.md`.
- Channel craft: if `channels/why-arcade/field.md` exists (the masters study), read it before drafting.

- Instagram outliers: if an outlier file (`research/ig-outliers-*.md`) exists, name the hook type and the outlier pattern the angle borrows or avoids.

## stage: script

- Run `python3 -I skills/field-study/scripts/overlap.py <film>/short.js <film>/research/field/raw` (exit 1 = ALARM blocks the lock) and rewrite every flagged plate from its fact.
- A fresh reviewer gets the plates and the reverse outlines and answers: does any beat follow a studied video's order of the same examples, or reuse its signature picture, hook or opening? Rework any yes.
- Each misconception the study found is named and broken in the film, or left out with a reason in `narration/editorial.md`.

## stage: masters

- Measure the masters' shorts (length, plates, words per plate, change interval, meter, loop, sound events) beside our latest locked films in one table; say where the instruments differ.
- Every number is a hypothesis with an owner skill and a check on the next films; nothing goes into `learnings.md` from one study.
- How each channel makes its films is in our words, with at most one short quote and no commenter names. Raw text and comments stay in `.cache/field-study/` and are deleted after 30 days.

## stage: review

- The review panel checks the field-study decisions were kept: our different first 3 seconds is visible, the misconceptions are answered, nothing reads as a studied video's template.
- After publishing, compare retention and comments with the study's predictions and record what it got right or wrong as an observation in `channels/why-arcade/learnings.md`.
