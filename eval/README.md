# Evaluation kit

This folder holds the controlled experiment from the blog post: the frozen questions, the runner, the scorers and
the analysis. Nothing here renders video or calls ElevenLabs. Only the model steps (the ablation runs, the model
fact-checker and the model judge) use Claude, and each stops at a dry run unless given `--yes`.

The experiment ran on 3-4 December 2026: five setups x six held-out questions (H01-H06) x three trials = 90 runs
on `claude-opus-5-5`. Every run is isolation-checked and saved in full under `ablation/runs/`. Results are in
[`ablation/RESULTS.md`](ablation/RESULTS.md); the layout of that folder is in
[`ablation/README.md`](ablation/README.md). **Every grade is by a model of the same family as the systems under
test; no person has graded.**

Commands run from the repository root (`cs2680-showtime/`).

## What is measured, and by which script

| Claim | Metric | Produced by |
|---|---|---|
| C1: with skills, hooks and gates, the model makes fewer wrong-value errors than without | primary: wrong-value errors per script (wrong value, wrong unit, wrong thing counted); apart: unsourced numbers; paired bootstrap 95% CI over questions | `run_ablation.py` -> `transcript.py` -> `factcheck.py make` -> `factcheck_model.py` -> `factcheck.py tally` -> `compare.py --grader model` |
| C2: each layer earns its place | the same errors, plus scanner flags split by Goodhart group | the same, plus `score_scanners.py`, with the No hooks and No gates setups |
| C4: a blind reader prefers the Full setup's script | share of pairs won in both orders | `pairwise.py make`, then the model judge (`pairwise.py judge`), `pairwise.py tally` |
| Cost and time | USD (API-equivalent), tokens, wall minutes, turns per run | `ablation/runs.csv` (the CLI's own JSON) |
| What each run did | tool calls, skill loads, scanner calls, web use | `analyze_runs.py` |

Claim numbers keep the pre-registration's numbering; the blog's section 3.4 states the test. C3 (a comparison with
other commercial tools) needed hand-run baselines and was not run.

## The setups

| Setup | Runner name | What the agent has |
|---|---|---|
| Full | `full` | a fresh worktree of the studio: skills, hooks, scanners in the loop, the house rules (`CLAUDE.md`) and their stage table |
| No hooks | `nohooks` | Full with the `hooks` block removed from `.claude/settings.json`: skills on disk, nothing injected, no scanner feedback after an edit |
| No gates | `nogates` | Full with the scanner call removed from the three edit hooks and five scanner scripts deleted. The skills still name the scanners, a leak I report |
| Bare | `bare` | the worktree with the method removed (`.claude/`, skills, commands, plugins, `CLAUDE.md` and other method documents, `docs/`, `strategy/`, `ops/`, `site/`). It keeps the drawing toolkit, `channels/why-arcade/format.md`, the brand folder and one whole example film, `eel-volts`, with its scenes and research ledger. It is not a cold start |
| Alone | `alone` | the same model in an empty folder with `--safe-mode` (no `CLAUDE.md`, skills, plugins or hooks), asked for a 60 s script with on-screen words, narration and a named source for every number, as JSON (`prompts/alone.txt`) |

Every repo setup ran in a fresh git worktree at commit `f236f5b5` with the evaluation folder and
`strategy/research/` removed (`heldout-questions.md`, rule 5).

**Fixed for every run:** model `claude-opus-5-5`, effort `high`, the prompt file (its SHA-256 is in `runs.csv`),
`--no-session-persistence`, and a per-run cap (`--max-budget-usd`: $4.00 for repo setups, $1.00 for Alone;
chosen ceilings, not estimates). The CLI has no temperature flag, so the model samples at its default and the
three trials show the spread. Web search was on for every setup. Run order was shuffled once with seed 2680
(`ablation/plan.csv`).

**Safety rails.** Repo setups ran with `--permission-prompts none` and an allowlist: the file tools, skills,
subagents, web search, and Bash only for `python3 skills/...` and `beatsheet.mjs`. Everything else was denied,
and render, keyframe, `--generate`, `npm`, `uv run`, `curl`, `git commit` and `git push` were also on an
explicit deny list. Environment variables for every other service were dropped from the child process, and a
fresh worktree has no `.env`. After each run the runner copied `films/why-arcade/eval-hNN/` out of the worktree
and recorded any file changed outside it (`changed_outside_film.txt`).

**Isolation check (every run).** `check_isolation` reads the init event and writes counts of tools, skills,
plugins, MCP servers and slash commands, their names and an `isolation` verdict into `runs.csv`. Any plugin, MCP
server or plugin-namespaced skill in any setup is a leak; so is any Showtime skill name in Bare or Alone. A leak
stops the batch.

## What happened in the runs (3-4 December)

- **Pilot 1 stopped on a leak.** In Alone, `--safe-mode` still loaded the user's `vercel` plugin and five built-in
  CLI plugins. That one run was discarded and re-run. The fix in `run_ablation.py`: every setup now gets
  `--settings` with every user and claude.ai-synced plugin disabled and `--strict-mcp-config`; built-in CLI
  plugins are recorded in a `builtin_plugins` column and not counted as a leak, because they ship inside the CLI
  and load identically in every setup.
- **Pilot 2 was clean** (one run per setup; these count among the 90), then the 54 runs of Full, Bare and Alone
  and the 36 of No hooks and No gates: 90 of 90 isolation ok, 90 of 90 with output. API-equivalent cost $158.22
  for the runs, $18.25 for the 90 model fact-checks; the model judge's 108 calls were capped at $0.25 each and
  their cost was not logged.
- **Behavioural isolation holds too:** no Bare or Alone run loaded a skill or ran a quality scanner
  (`analyze_runs.py`). Full loaded a skill through the Skill tool in 9 of 18 runs (No hooks 8, No gates 2); the
  rest of its method reached it through the hooks' injected summaries and the scanners the hooks run.
- **Answer keys** were drafted after the runs began, by a fresh-context model session that could not read the
  evaluation folder or any worktree, from primary sources, and hashed (SHA-256, 2026-12-03 23:12 UTC) before any
  grading. The keys for H01-H06 are kept outside the repository; the hashes are in `heldout-questions.md`. A
  second, independent model session checked them against the sources (blog, "The controlled comparison").
- **Grading:** a fresh-context model fact-checker (`factcheck_model.py`) fills every claim sheet using the key and
  web search; its sheets are slot `model`. `compare.py --grader model` runs the pre-registered test on them. The
  blank sheets for human graders (`sheets/`, `sheets_g2/`) and the ten blank rater sheets were never filled. A bug
  found on the way: sheets made while a run was still writing came out empty and `make` kept them; `make` now
  rebuilds an empty sheet, and every sheet was checked against its final transcript.
- **Budget caps:** no run came near its cap (maximum $2.89 of $4.00 for a repo setup, $0.36 of $1.00 for Alone).

Known limits: `nogates` deletes the scanner scripts but the skills still mention them by name, so the agent is told
they exist even though it cannot run them. The Bare setup is not a cold start: it has one example film and
`format.md`. The Full setup's picture notes are longer, a giveaway in the blind copies.

## What can be re-run from this repository

Free, from the committed run logs and grades (see [`../REPO.md`](../REPO.md) for the full list):

```bash
python3 -I eval/transcript.py                # normalise and blind every run (idempotent) -> runs/*/transcript.json, ablation/scores/blind/
python3 -I eval/analyze_runs.py              # what each run did -> ablation/scores/run_process*.csv
python3 -I eval/summarize_ablation.py        # 90 runs + grades -> ablation/RESULTS.md
python3 -I eval/compare.py --grader model --pairs full:bare,full:alone,bare:alone,nohooks:full,nogates:full   # the pre-registered paired test -> ablation/scores/compare_model.csv
uv run --no-project --with matplotlib==3.11.2 python -I eval/figures/make_figures.py   # figures -> ../figures/
```

Needs the private studio repository and Claude usage (not included): `run_ablation.py` (the 90 runs; start with
`--dry-run`), `score_scanners.py` (runs the studio's scanners in a scoring worktree), and `factcheck_model.py` /
`pairwise.py judge` (model calls; the first also needs the withheld answer keys). Their outputs are committed
under `ablation/`.

## Scorers

**`transcript.py`** reads every run into one shape: question, then per beat the on-screen words, the spoken line
and the picture description. It writes blind copies to `ablation/scores/blind/<id>.md` with `CHOICES`,
`CHARACTER`, `OPENINGS`, comments, music-hit marks and ledger tags stripped. The key from blind id to run is
`ablation/scores/blind_key.csv`, and graders never get it.

**`score_scanners.py`** runs the free scanners and writes `scores/scanners.csv` and `scores/scanner_summary.csv`:
`norm`, the same scan for every setup (`tells.py` on the plates and spoken lines, plus a crude count of numbers
that also appear in the run's own ledger or source list); `hook`, the scanners the Full setup's edit hooks ran
while it wrote (repo setups only); `other`, scanners the Full setup never saw (`policy_check.py --no-write`,
`beatsheet.mjs --check`). A scanner that skips a file is recorded as `skipped-unreadable` with one ERROR, so an
unreadable output never scores clean.

**`factcheck.py`** makes one claim sheet per blind script (`scores/factcheck/sheets/<id>.tsv`): one row per
plate and per spoken line, with the numbers listed as a hint. A random third (seed 2680) also gets a blank copy
for a second grader (`sheets_g2/`). Graders mark each claim `supported`, `unsupported` or `wrong`, with an error
kind; the instructions are in `scores/factcheck/GRADING.md`. `tally` writes `scores/factcheck.csv` and
`scores/factcheck_agreement.csv`.

**`pairwise.py`** pairs scripts with the same question and trial from two setups (full:bare, full:alone,
bare:alone), shows each pair in both orders, and asks three questions: which they would rather watch, which is
clearer, whose numbers they trust more. A pair counts as a win only if the same setup wins both orders. The model
judge is labelled `llm-judge` in every output and never pooled with people.

**`compare.py`** is the pre-registered test (written 2026-12-03, before any run). Per question, each setup's mean
over its trials; the paired difference; a percentile bootstrap 95% CI over questions (10,000 resamples, seed
2680). C1 holds only if the CI of full minus bare lies below 0 and the drop is at least 50%. If both setups
average under 0.5 wrong-value errors a script, the verdict is "untestable on this set (floor)".

**`analyze_runs.py`** reads each run's event stream: tool calls by kind, skill loads, scanner calls, web use.

## Versions

Every local number came from one Apple M2 Max (12 cores), macOS 27.2.1, Python 3.13.9, Node v20.19.4, ffprobe
8.0, git commit `f236f5b5` (`../data/env.json`). The experiment used Claude Code CLI 2.1.325. Figures use matplotlib
3.11.2 through `uv` (`uv run --no-project --with matplotlib==3.11.2`). Every run records the CLI version and the
model ids it saw in `ablation/runs.csv`.

## Figures (`figures/make_figures.py`)

`figures/make_figures.py` (matplotlib) writes the experiment figures into `../figures/` as `.svg`, `.png` (200 dpi)
and a `.csv` with exactly what is plotted. Fills are grey with hatching so they read in grayscale; every axis
names its unit. If a figure's data is missing it draws a dashed "PENDING" placeholder and its CSV holds only the
header; none is pending now.

| File | Data |
|---|---|
| `p1m_errors_model_graded` | `ablation/scores/factcheck.csv`: numeric errors per script by setup, model-graded |
| `p2_scanner_flags_by_arm` | `ablation/scores/scanner_summary.csv`: scanner flags per script by setup and group |
| `p3_pairwise` | `ablation/scores/pairwise.csv`: pairs won in both orders, with the 65% target line |
| `p4_cost_per_run` | `ablation/runs.csv`: cost and wall time per run |
| `p6_process_by_arm` | `ablation/scores/run_process.csv`: tool calls per run by kind |

## Testing the kit without a run

`lib/fixture.py` builds fake runs from existing films into a scratch folder so every scorer can be tried without
calling a model. It refuses to write into `eval/ablation/`. Nothing made from a fixture is a result.

```bash
export CS2680_ABLATION=/tmp/cs2680-fixture
python3 -I eval/lib/fixture.py && python3 -I eval/transcript.py && python3 -I eval/score_scanners.py
python3 -I eval/factcheck.py make && python3 -I eval/pairwise.py make && python3 -I eval/pairwise.py judge --dry-run
uv run --no-project --with matplotlib==3.11.2 python -I eval/figures/make_figures.py --out /tmp/cs2680-figtest
unset CS2680_ABLATION
```

## Files

| Path | What |
|---|---|
| `run_ablation.py` | the runner (real runs need `--yes`) |
| `transcript.py`, `score_scanners.py`, `factcheck.py`, `pairwise.py` | scorers |
| `factcheck_model.py` | fresh-context model fact-checker over the blind claim sheets (needs the withheld answer keys; `--dry-run` first) |
| `analyze_runs.py` | per-run process metrics from each run's stream |
| `summarize_ablation.py` | writes `ablation/RESULTS.md`, pre-registered and exploratory results apart |
| `compare.py` | the pre-registered paired test (bootstrap CI, floor rule) |
| `figures/make_figures.py` | the experiment figures, output in `../figures/` |
| `prompts/` | the frozen prompts (repo setups; Alone and its JSON schema) |
| `lib/common.py`, `lib/dump_beats.mjs`, `lib/fixture.py` | shared helpers, the beat-sheet reader, the test fixture |
| `heldout-questions.md` | the 12 frozen questions (H01-H06 were run) and the answer-key hashes |
| `answer-key.md`, `inputs/` | keys and inputs for T1-T6, six existing films used as an early task set; not part of the 90 runs |
| `ablation/` | the runs, scores and results |
