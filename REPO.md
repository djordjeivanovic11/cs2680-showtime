# Reproducing the numbers

What can be re-run from this repository, the command behind each headline number, the machine and software I
used, the workloads, and what cannot be re-run and why. Commands run from the repository root unless a step says
otherwise. Times are given only where I measured them on the machine in section 2.

## 1. What can be re-run from this repository

### 1.1 The numbers from the 107 films (free, seconds)

```bash
python3 -I scripts/summarize.py          # data/*.csv -> data/summary.json, prints the headline numbers
```

The output is byte-identical to the committed `data/summary.json` (`git diff --quiet data/summary.json` passes).
The headline numbers the blog and poster quote come from it:

| Number | Where in `data/summary.json` |
|---|---|
| 107 finished films, all 1080x1920 at 60 fps, median 69.6 s (46.5 to 75.0 s) | `catalogue` |
| 103 of 107 masters within 0.1 s of the planned length | `master_vs_plan` |
| loudness -14.02 to -13.80 LUFS on all 107 | `render.lufs` |
| 0 of 112 beat sheets pass all text and policy checks at once | `gates`, `all_text_gates_clean` |
| five Reels: reach, skip rate, watch time, shares | `instagram` |
| 277 reviewer fix items; 85 films reviewed, 26 "ready for the owner" (the review agent's label for ready to ship) | `review_faults`, `reviews` |
| voice credits per film (median 379) | `credits` |

Every `data/*.csv` column is described in [`data/README.md`](data/README.md).

### 1.2 The 90-run experiment: grading and analysis from the saved runs (free)

```bash
python3 -I eval/transcript.py            # normalise and blind every run (idempotent)
python3 -I eval/analyze_runs.py          # what each run did: tool calls, skill loads, scanner calls
python3 -I eval/summarize_ablation.py    # -> eval/ablation/RESULTS.md (every number the blog quotes from the experiment)
python3 -I eval/compare.py --grader model --pairs full:bare,full:alone,bare:alone,nohooks:full,nogates:full
                                         # the pre-registered paired test -> eval/ablation/scores/compare_model.csv
uv run --no-project --with matplotlib==3.11.2 python -I eval/figures/make_figures.py   # -> figures/
```

I re-ran all of these on 5 December 2026. `summarize_ablation.py` rewrote `RESULTS.md` identical except its
timestamp line; `analyze_runs.py` and `transcript.py` reproduced the committed files; `compare.py` with the five
pairs above reproduced `compare_model.csv` (without `--pairs` it writes only the first two pairs); the figure
script reproduced the committed PNG and CSV files (the SVGs differ only by a date and generated ids).

| Headline number | Command and file |
|---|---|
| 12 wrong values in 90 scripts; 0.11 wrong values per script for Full and for Alone | `summarize_ablation.py`, `RESULTS.md` |
| numeric errors per script: 1.44 (Full), 0.83 (Alone); no interval excludes zero | `compare.py`, `eval/ablation/scores/compare_model.csv` |
| 16 of 18 pairs preferred in both orders; 18 of 18 clearer | `RESULTS.md`, `eval/ablation/scores/pairwise.csv` |
| $0.19 a run for plain Claude, $2.20 for Full; $158.22 over 90 runs | `eval/ablation/runs.csv`, through `summarize_ablation.py` |

All grades are by a model of the same family as the systems under test.

### 1.3 The plugin and the five example films (needs Node, ffmpeg, Python; no keys, no network)

```bash
cd pixel-studio
npm ci
npm test                                  # 365 tests (203 Node, 162 Python), no video drawn
mkdir ../demo-project && cd ../demo-project && git init
node ../pixel-studio/scripts/init.mjs --examples
node toolkits/pixel-space/tools/beatsheet.mjs films/why-arcade/rubber-ducks --check
node toolkits/pixel-space/tools/short-frames.mjs films/why-arcade/rubber-ducks --at 0,12.5,30.2 --out stills
node toolkits/pixel-space/render/render.mjs films/why-arcade/rubber-ducks --no-remote --jobs 10
node toolkits/pixel-space/tools/determinism.mjs films/why-arcade/owl-head-270 --n 20 --no-browser
```

Results of a run from a fresh copy of the public repository on 5 December 2026 (no `.git`, no ignored files) on
the machine in section 2:

- `npm ci` exited 0. `npm test` ran 365 tests (203 Node, 162 Python) with 0 failures.
- `render.mjs` drew rubber-ducks (2,790 frames, 46.53 s) on 10 workers in 488.9 s (1,104 ms a frame per worker)
  and encoded in 49.7 s, 538.6 s in all; -14 LUFS, true peak -1.9 dBTP; 1080x1920, 60 fps. I compared seven
  frames with the published master: PSNR 37.0 to 61.1 dB; 0 to 0.5% of pixels differ by more than 8 levels in
  five of them, and 4.9% and 8.3% in the two with the densest detail (thousands of toys, particles), where the
  two H.264 encodes differ. Side by side the frames look the same.
- `determinism.mjs --no-browser` on owl-head-270: identical pixels in the Node main thread and a worker thread
  on 20 of 20 frames, 44.6 s.
- The render cache needs about 3 GB per film in `out/.cache/`; `--clean` drops it.

Making a new film, with the command for each stage, is in [`pixel-studio/FIRST-FILM.md`](pixel-studio/FIRST-FILM.md);
it also needs an ElevenLabs key and Claude Code (see the README).

## 2. Machine and software

All local numbers were measured on this machine; versions read on 2026-12-03.

| Item | Value | Command |
|---|---|---|
| Machine | Apple M2 Max (Mac14,5), 12 cores, 32 GiB | `sysctl -n machdep.cpu.brand_string hw.model hw.ncpu hw.memsize` |
| OS | macOS 27.2.1 (26B131) | `sw_vers` |
| Node.js / npm | v20.19.4 / 11.6.0 (`package.json` requires `>=20`) | `node -v`, `npm -v` |
| Python | 3.13.9 (standard library only, except the figure scripts) | `python3 -V` |
| ffmpeg / ffprobe | 8.0 with `libx264`, `ffv1`, `aac` (Homebrew) | `ffmpeg -version` |
| Playwright | 1.55.1 (pinned in `pixel-studio/package.json`); the studio's determinism reports name Chromium 140.0.7339.186 | `npx playwright install chromium` |
| `@napi-rs/canvas` | 1.1.0 | `pixel-studio/package.json` |
| matplotlib | 3.11.2, through `uv run --no-project --with matplotlib==3.11.2` | |
| uv | 0.10.2 | `uv --version` |
| Claude Code CLI (the 90 runs) | 2.1.325, model `claude-opus-5-5`, effort high | `eval/ablation/runs.csv` |
| Claude Code CLI (the picture test, 18 runs and the model judge) | model `claude-opus-5-5`, effort high, $30 and 150-minute caps per run, $1 to $1.50 per judgement | `eval/video/run_video.py`, `runs/<run>/` start-up records |
| Git commit of the evidence | `f236f5b5` (`f236f5b581c3f5f589dc94ee78c088a4018a3e5f`) in the private studio repository | `data/env.json` |

Caveats that travel with these numbers:

- Only 3 of the 107 render reports are full renders from cold; 103 were cache hits or remote fills, and the
  reports do not record the host. Render-speed numbers are therefore "the studio's renders", not "this laptop",
  unless a row says otherwise. The 60-frame probe (`data/raw/probe/`) ran on this machine.
- The studio's working tree had one uncommitted change during the measurements, to the brand module; it touches
  font and sound paths only, not drawing.

## 3. Workloads

Every number in the poster, blog and repository comes from one of five workloads. They are never mixed in one
figure.

| ID | Workload | Size | Used for |
|---|---|---|---|
| W1 | Development set: the 107 finished films of the channel | 113 film folders, 112 beat sheets, 107 masters, median 69.6 s, 48.7 GB of masters (`summary.json:catalogue`) | the observational numbers: timing against plan, loudness, check results, render cost, reviews. The skills and checks were tuned on these films, so they are never used as a comparison |
| W2 | Reproduction set: the five example films in `pixel-studio/films/why-arcade/` | rubber-ducks (2,790 frames), tunguska-1908 (2,861), panda-gibbon (3,021), owl-head-270 (4,320), yugo-cheapest-car (4,500) (`data/render.csv`) | a stranger's install check: stills, one render, determinism, free checks (section 1.3) |
| W3 | Held-out questions H01-H06: six "why" questions frozen on 2026-12-03 before any run | 90 runs (5 setups x 6 questions x 3 trials) | the controlled comparison (section 1.2); questions in `eval/heldout-questions.md` |
| W4 | The picture test: held-out questions H03 (boomerang), H04 (spiders), H06 (traffic), run 5-6 December 2026 | 18 runs (3 setups x 3 questions x 2 trials), plan written before the first run | the plugin against Claude Code with a long prompt and with the task alone; `eval/video/` |
| W5 | The online tools on H03 (boomerang): Fliki, Pictory, HeyGen, free plans, run by hand on 6 December 2026 | 3 films (HeyGen's at 40 s after its free limit stopped a 60 s run) | baseline 1, the strongest existing tools; `eval/video/tools/NOTES.md` |

`eval/heldout-questions.md` lists twelve questions; H07-H12 were never run. T1-T6 in `eval/answer-key.md` are an
earlier task set built from existing films; it was not used for any result.

Units across `data/`: seconds (`_s`), milliseconds (`_ms`), percent (`_pct`), LUFS and dBTP for loudness,
ElevenLabs credits; `_observed` columns are what the API returned, `_estimate` columns are dry-run ceilings.

## 4. What cannot be re-run, and why

- **The 107-film measurements** (`data/*.csv`, `data/raw/`) were harvested from the full private studio
  repository (every film folder, render report and review file) and from the local store of Instagram reads by
  `scripts/harvest.py`, `number_ledger.py`, `review_faults.py` and `frame_probe.mjs`. The scripts and their
  outputs are here, so the harvest can be audited, but re-running it needs the studio. The Claude usage and
  session numbers (`scripts/claude_usage*.py`, `claude_sessions.py`) read my local Claude Code logs.
- **The blog's film covers and frame grids** are cut from the studio's rendered films by
  `scripts/blog_figures.py`; its chart figures read only `data/`. The poster's gallery stills and layer pictures
  likewise come from the studio's films (`poster/gallery/extract_gallery.sh`, `poster/process/make_process.mjs`).
- **The 90 runs themselves.** Re-running them needs the studio at the frozen commit `f236f5b5`, the `claude`
  CLI, and about $158 of Claude usage (API-equivalent; `eval/run_ablation.py --dry-run` prints the plan and
  ceiling first). Every run's prompt, command, full event stream and output is saved in
  `eval/ablation/runs/`, so grading and analysis re-run from the logs. Re-running the model fact-check
  (`eval/factcheck_model.py`) and the model judge (`eval/pairwise.py judge`) costs more usage, and the first
  needs the answer keys.
- **The answer keys** for H01-H06 are withheld. They were kept outside the repository so no system under test or
  grader could read them, and so the questions can be reused. SHA-256 commitments for each key file are in
  `eval/heldout-questions.md`.
- **Rendering the other 102 films** needs the studio's film folders, which are not published.
- **The Instagram figures** come from one read on 2026-11-17; a later re-read on 2026-12-03 failed on account
  permissions, so they cannot be refreshed from here.

- **The picture test (W4).** `python3 -I eval/video/analyze_video.py` re-makes `eval/video/RESULTS.md` from the
  committed run table, key and model scores; `eval/video/make_compare.py` re-makes `compare.html`; and
  `uv run --no-project --with pillow python -I scripts/picture_test_figures.py` re-draws Figures 7-10 and 13 of the
  blog from the committed contact sheets. Re-running the 18 sessions needs the `claude` CLI and about $112 of usage
  (API-equivalent); `eval/video/run_video.py` holds the exact settings, and every session's stream and the code it
  wrote are in `eval/video/runs/`. The full-size films (3.3 GB) are not committed; the contact sheets and the small
  side-by-side videos in `blog/media/` are.
- **The online tools (W5)** were run by hand in a browser on free plans; their exports are kept out of the
  repository because they are built from the vendors' stock and voices. Their stills and the prompt are in
  `eval/video/tools/`, and `eval/video/score_tools.py` re-runs the model judge on them.

## 5. A limit of the reproduction check

The Chromium leg of the determinism check was not run on the public copy. `determinism.mjs` compares frames
drawn on the Node main thread, in a worker thread and, unless `--no-browser` is given, in headless Chromium; I ran
only the first two (section 1.3). The earlier Chromium results, from the studio, are in `data/raw/determinism/`:
4 of 5 films matched on 20 of 20 frames and octopus-hearts differed on 11 of 20. Frame identity across machines
and Node versions was not tested.
