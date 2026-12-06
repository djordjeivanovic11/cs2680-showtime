# The picture test: Claude Code with the plugin, and without it

Written 5 December 2026, before any run.

## The question

Does the pixel-studio plugin make Claude Code produce better films, judged on the pictures? The product is a
Claude Code plugin, so the comparison that matters is the same model on the same task, with and without the
plugin. The earlier experiment (`eval/ablation/`) tested only the written script; this one tests the film.

## Arms

All three use the same model (`claude-opus-5-5`, effort high), the same tools (files, shell, web search), the
same budget cap ($30) and time cap (150 min), and the same task prompt, [`prompts/task.txt`](prompts/task.txt):
a ~60 s vertical film, 1080x1920 at 60 fps, "pixel art that feels 3D", drawn entirely in code, one sourced number,
picture only (no voice, no music, no paid service), saved as `./film.mp4`.

| Arm | Folder | Prompt |
|---|---|---|
| `plugin` | a project made by `pixel-studio/scripts/init.mjs --examples`, with the plugin loaded (`--plugin-dir`) | the task |
| `short` | an empty folder | the task |
| `long` | an empty folder | the task plus [`prompts/method.txt`](prompts/method.txt): the plugin's method written out as a prompt (renderer, distance-function 3D, light passes, dither, upscale, beat sheet, quality rules), with no code |

`long` is the strongest no-plugin baseline I could write: everything the plugin knows, as instructions, minus
its code, kit, skills, hooks and examples. Before the runs I checked what each session loads: the same 22
built-in skills in all arms, plus the 24 `pixel-studio:` skills in `plugin` only.

## Questions and runs

Three of the held-out questions (`eval/heldout-questions.md`), none ever made into a film: H03 boomerang (an
object and physics), H04 spiders and webs (an animal), H06 traffic jams (a crowd system). One run per question
and arm first (9 runs); a second repeat (9 more) if usage allows. Run order shuffled with seed 2680.
API keys are stripped from every run's environment, so nothing paid can run.

## Measures

1. **Did it finish?** A playable `film.mp4` at 1080x1920, 60 fps, 45-75 s (`ffprobe`, in `runs.csv`).
2. **Picture quality, rated blind by me (the owner).** Each film gets a random id; I watch it muted and score
   1-5 on: looks like lit 3D pixel art; shapes and anatomy read correctly; motion and camera; explains the
   question; would I post it. Then I rank the films of each question. Sheets: `ratings/`.
3. **A second, model rater** sees the same blind films as contact sheets of stills and scores the same items
   except motion.
4. **Cost and time** per run (API-equivalent, from the session's result event; wall minutes).

## Predictions

- `plugin` finishes a film at spec in every run; the no-plugin arms fail or miss the spec in some.
- `plugin` scores higher than both other arms on "would post" and on the 3D pixel-art look, and is ranked
  first for most questions.
- `long` beats `short`: the written method closes part of the gap, but not all of it.

## Files

`run_video.py` (the runner), `prompts/`, `runs.csv` (one row per run), `runs/<run>/` (prompt, the saved session
stream, the film and stills, copied from `~/cs2680-video/` after the runs), `ratings/` (blind ids and sheets).

## What happened in the runs (added 6 December, after the runs)

- All 18 runs (3 questions x 3 setups x 2 repeats) made a film at spec. `h04-long-r2` hit the 150-minute cap after
  saving its film, so its cost was not logged; its session's render kept running after the cap and was stopped by hand.
- The plugin runs loaded 24 `pixel-studio:` skills and each invoked `pixel-studio:pixel-film`; the other runs loaded
  none. The short-prompt runs each wrote one Python program; the long-prompt runs wrote a ledger and a beat sheet.
- The model rater (`score_model.py`) gave nearly every film a 3 or 4 on every item, so the setups barely differ on it.
- **Added after seeing those scores, exploratory:** `rank_model.py`, a side-by-side ranking of each question's three
  films from their contact sheets, two orders each; and a second version with every film's bottom 360 px removed,
  because every plugin judgement named the dark strip the plugin's brand layer draws there (`shortbrand.js`,
  `fade`), under the platforms' caption area.
- Results: `RESULTS.md`. Every film side by side: `compare.html` (open it from a clone; it plays the small copies in
  `blog/media/`).

## Timeline (from `runs.csv`)

- 5 December, before the runs: this plan, the prompts and the predictions.
- 5 December 22:32 to 6 December 02:42: the 18 runs, overnight, up to six at a time, in the shuffled order of
  `run_log.txt` and `run_log_r2.txt`. Each row of `runs.csv` has its start time, minutes, cost and turns.
- 6 December, after the runs: `make_blind.py` gave each film a random id and a contact sheet; `score_model.py` and
  `rank_model.py` rated them; `analyze_video.py` wrote `RESULTS.md`.

## How the films were scored

1. **Spec check** (`run_video.py`): `ffprobe` on each `film.mp4` for size, frame rate and length.
2. **Model rater, one film at a time** (`score_model.py`): a fresh `claude -p` session (Opus 5.5, read-only, no
   plugins, no setup name) reads the film's contact sheet (eight stills, 5% to 93% of the film) and three larger
   frames, and scores 1-5: looks like lit 3D pixel art, shapes and anatomy, explains the question, would post.
   The prompt is in the script. Output: `ratings/model_scores.csv`.
3. **Model judge, side by side** (`rank_model.py`, exploratory, added after step 2): the three films of one question
   and repeat, labelled A, B, C in a shuffled order, ranked best to worst with each film's visible defects; every group
   judged twice, the second time rotated. Then again with every film's bottom 360 px cut (`--crop`).
   Output: `ratings/model_ranks.csv`, `ratings/model_ranks_crop.csv`.
4. **My own view**: I watched all 18 films side by side (`compare.html`) with the setups known, so it is not blind.
   The empty blind sheet is `ratings/sheet.csv`.

## Files

- `prompts/task.txt` (the task, all setups), `prompts/method.txt` (the long prompt's 691 words of method).
- `runs/<run>/prompt.txt`: the exact prompt each run got. `runs/<run>/cli.jsonl.gz`: its whole session (images and
  long tool outputs trimmed by `collect_runs.py`). `runs/<run>/code/`: the files the session wrote (programs, ledger,
  beat sheet; for plugin runs the film folder), without installed packages, renders or frames.
- `ratings/key.csv`: which random id is which run and setup (kept private until the ratings were done).
- `ratings/sheets/`: the contact sheets the model saw. The full-size films (3.3 GB) are not in the repo.
