# scripts/

Scripts that harvest, summarize and draw. Run from the repository root. Scripts marked "needs the author's
machine" read the private studio repository (not included) or local Claude Code logs; their outputs are
committed in `data/`, so nothing else depends on re-running them.

| Script | What it does | Re-runnable from this repo? |
|---|---|---|
| `harvest.py` | reads every film folder, render report, review file and the Instagram store; writes `data/*.csv` and `data/raw/` | no: needs the author's machine |
| `summarize.py` | `data/*.csv` to `data/summary.json`, the headline numbers (byte-identical when re-run) | yes |
| `number_ledger.py`, `dump_number.mjs` | does each film's on-screen number appear in its research ledger; writes `data/number_ledger.csv` | no: needs the author's machine |
| `dump_short.mjs` | prints one film's beat-sheet facts as JSON for `harvest.py` | no: needs the author's machine |
| `review_faults.py` | tallies the numbered fix items in the overnight review reports; writes `data/review_faults.csv` | no: needs the author's machine |
| `frame_probe.mjs` | times the drawing of 60 frames of one film in memory (no video); output is `data/raw/probe/` | no: needs the author's machine |
| `claude_usage.py`, `claude_usage_window.py` | price the local Claude Code session logs at API rates, per film and per day; write `data/claude_usage_*.csv`, `data/claude_usage_summary.json`, `data/claude_cost_estimate.json` | no: needs the author's local Claude logs |
| `claude_sessions.py` | agent minutes and prompts per film from the same logs; writes `data/claude_sessions_by_film.csv` | no: needs the author's local Claude logs |
| `cost_figure.py` | cost of one 60 s video by route; writes `data/cost_per_video.csv` (formulas in `notes/cost-estimates.md`) | yes, with `uv` |
| `insta_figure.py` | the poster's Instagram table from `data/platform.csv`; writes `poster/fig-instagram.*` | yes, with `uv` |
| `blog_figures.py` | the blog's figures in `blog/figures/` | the chart figures yes; the film covers and frame grids need the private studio's rendered films |
| `picture_test_figures.py` | the picture-test figures in `blog/figures/` (`fig21_compare_*`, `fig22_defects`, `fig23_tools_boomerang`) from the committed contact sheets, key and tool stills | yes, with `uv` (`uv run --no-project --with pillow python -I scripts/picture_test_figures.py`) |
| `course_blog.py` | turns `blog/index.md` into the course blog's format (front matter, WebP figures, linked video stills, `$` safe from KaTeX) in a given post folder | yes |
| `eightbit_shrimp.mjs` | draws the shrimp moment as flat 8-bit pixel art and puts it beside the real frame: `blog/figures/fig19_*` | yes (after `npm ci` in `pixel-studio/`) |
