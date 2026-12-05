# figures/: the experiment figures

Five figures from the 90-run experiment (`eval/ablation/`). Each has three files with the same name: `.png`
(200 dpi), `.svg` and `.csv`. The CSV holds exactly what the figure plots. All are grey with hatching so they
read in grayscale, and every grade behind them is by a model of the same family as the systems under test.

| Figure | What it shows | CSV beside it holds |
|---|---|---|
| `p1m_errors_model_graded` | numeric errors per script (wrong plus unsourced numeric claims) for each of the five setups, one circle per script | one row per script: claims, wrong, unsupported |
| `p2_scanner_flags_by_arm` | free-scanner flags per script by setup, split into the scanners the Full setup's hooks ran and the rest | mean, min and max flags per setup and group |
| `p3_pairwise` | share of script pairs a model judge preferred, counting only pairs won in both orders | pair counts and win rates per comparison and question |
| `p4_cost_per_run` | cost (API-equivalent USD) and wall minutes per run, by setup | one row per run |
| `p6_process_by_arm` | where each setup's work goes: mean tool calls per run by kind (search, read, write, scanner and so on) | mean calls per run by setup and kind |

All five are made by one script, [`eval/figures/make_figures.py`](../eval/figures/make_figures.py), from the files
in `eval/ablation/` (run it from the repository root):

```bash
uv run --no-project --with matplotlib==3.11.2 python -I eval/figures/make_figures.py
```

[`blog/figures/`](../blog/figures/) holds the blog's own figures (`fig01` to `fig14`) and unchanged copies of
`p1m_errors_model_graded`, `p3_pairwise` and `p6_process_by_arm` (PNG and CSV), which appear in the post as
Figures 12-14. Re-copy them after re-running the script.
