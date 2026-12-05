# Showtime: project index

CS2680 Modern AI Systems, Harvard, Fall 2026, product track. Install and quick start are in the
[README](README.md); this file indexes the folders. The product itself is in [`pixel-studio/`](pixel-studio/).

| What | Where |
|---|---|
| Blog post (the write-up) | [`blog/index.md`](blog/index.md); its figures, each with the CSV it plots, in [`blog/figures/`](blog/figures/) ([list](blog/figures/README.md)) |
| Poster, 36 x 24 in | [`poster/poster.pdf`](poster/poster.pdf); source [`poster/build.mjs`](poster/build.mjs); every number sourced in [`poster/SOURCES.md`](poster/SOURCES.md) ([folder guide](poster/README.md)) |
| Reproduce: commands, machine, software, workloads, what cannot be re-run | [`REPO.md`](REPO.md) |
| The controlled comparison (90 runs) | [`eval/`](eval/) ([guide](eval/README.md)); runs and grades in [`eval/ablation/`](eval/ablation/) ([guide](eval/ablation/README.md)); results in [`eval/ablation/RESULTS.md`](eval/ablation/RESULTS.md) |
| Experiment figures | [`figures/`](figures/) ([guide](figures/README.md)) |
| Raw measurements from the 107-film catalogue | [`data/`](data/) ([column guide](data/README.md)) |
| Scripts that harvest, summarize and draw | [`scripts/`](scripts/) ([guide](scripts/README.md)) |
| Notes: architecture, costs, related work, references, evidence | [`notes/`](notes/) ([guide](notes/README.md)) |
| Live demo for the poster session | [`demo/`](demo/) ([guide](demo/README.md)); script in [`demo/script.md`](demo/script.md) |

## What depends on files outside this repository

- `scripts/harvest.py`, `number_ledger.py`, `review_faults.py`, `claude_sessions.py` and `claude_usage*.py` read
  the private studio repository or my local Claude Code logs. Their outputs are committed in `data/`.
- `scripts/blog_figures.py` cuts its film covers and frame grids from the studio's rendered films; its outputs are
  committed.
- `eval/run_ablation.py` needs the studio at the frozen commit `f236f5b5`; the answer keys that
  `eval/factcheck_model.py` needs are withheld (their SHA-256 commitments are in `eval/heldout-questions.md`).

Everything else (the summary, the experiment's grading tally, paired test, process analysis and figures) re-runs
from the committed files; see [`REPO.md`](REPO.md) section 1.
