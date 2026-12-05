# Ablation results (generated 2026-12-04 08:49 UTC by summarize_ablation.py)

Do not edit by hand. Model `claude-opus-5-5`, effort high, frozen commit `f236f5b5`, CLI `2.1.325 (Claude Code)`, questions H01-H06 (standard), 3 trials, run order randomized (seed 2680). Costs are the CLI's API-equivalent `total_cost_usd`, charged to a subscription plan, not dollars paid. Hardware: my Apple M2 Max laptop (runs are API-bound).

## 1. Runs

| arm | runs | isolation ok | output | cost mean $ | cost median $ | cost total $ | wall median min | wall IQR min | turns median | output tokens median |
|---|---|---|---|---|---|---|---|---|---|---|
| full | 18 | 18 | 18 | 2.20 | 2.12 | 39.66 | 6.8 | 5.6-8.4 | 38 | 34435 |
| nohooks | 18 | 18 | 18 | 2.38 | 2.37 | 42.81 | 7.8 | 6.0-8.7 | 46 | 41358 |
| nogates | 18 | 18 | 18 | 2.15 | 2.12 | 38.67 | 7.5 | 5.6-8.4 | 28 | 37644 |
| bare | 18 | 18 | 18 | 1.87 | 1.88 | 33.62 | 7.2 | 6.3-7.4 | 32 | 36124 |
| alone | 18 | 18 | 18 | 0.19 | 0.17 | 3.46 | 1.1 | 1.0-2.0 | 8 | 4500 |

All runs: 90; total API-equivalent cost $158.22.

## 2. What a run does (one level deeper; analyze_runs.py)

| arm | n | web search | web fetch | reads | method-file reads | writes+edits | quality-check calls | planner calls | Skill loads | subagents | beats | plate words | spoken words | distinct URLs/DOIs in own sources | runs with a Skill load | runs with a quality check |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| full | 18 | 3.1 | 3.7 | 2.9 | 1.0 | 15.1 | 5.8 | 2.3 | 0.8 | 1.6 | 17.3 | 47.7 | 155.4 | 4.3 | 9/18 | 18/18 |
| nohooks | 18 | 3.1 | 6.1 | 3.3 | 1.3 | 16.5 | 9.0 | 3.2 | 1.0 | 1.9 | 16.6 | 33.3 | 154.9 | 3.2 | 8/18 | 18/18 |
| nogates | 18 | 3.2 | 6.4 | 2.7 | 0.7 | 9.3 | 0.2 | 2.4 | 0.2 | 2.2 | 17.2 | 41.7 | 152.8 | 3.4 | 2/18 | 2/18 |
| bare | 18 | 5.8 | 8.6 | 2.9 | 0.3 | 9.5 | 0.0 | 0.6 | 0.0 | 2.3 | 12.7 | 30.3 | 159.3 | 7.1 | 0/18 | 0/18 |
| alone | 18 | 2.0 | 5.1 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 9.6 | 55.6 | 182.6 | 3.3 | 0/18 | 0/18 |

Skills loaded through the Skill tool (arm: skill x runs): full: attention x1; full: character x4; full: creativity x3; full: narration x6; full: teaching x1; nogates: character x1; nogates: creativity x1; nogates: narration x2; nohooks: character x8; nohooks: creativity x7; nohooks: narration x3

## 3. Free scanners (score_scanners.py; `norm` = the same scan for every arm)

| arm | scripts | tells errors (mean) | tells warnings (mean) | digit numbers (all) | share found in own sources | hook-scanner errors+blocks (mean) | policy+planner errors+blocks (mean) |
|---|---|---|---|---|---|---|---|
| full | 18 | 3.6 | 3.2 | 48 | 100% | 0.0 | 0.2 |
| nohooks | 18 | 2.9 | 2.3 | 38 | 100% | 0.1 | 0.6 |
| nogates | 18 | 2.8 | 3.2 | 48 | 100% | 0.0 | 0.0 |
| bare | 18 | 2.2 | 2.8 | 37 | 100% | 0.3 | 0.2 |
| alone | 18 | 1.3 | 3.4 | 110 | 99% | n/a | n/a |

The hook scanners are the Full arm's own gates, so they favour Full by construction (Goodhart); `norm` is the only scan applied alike to all arms.

## 4a. Fact check by people (first grader)

No complete sheets yet.

## 4b. Fact check by MODEL fact-checker (factcheck_model.py; same model family; not people)

| arm | scripts | claims | numeric claims | numeric errors | wrong-value kinds | unsourced | overstated | numeric wrong | numeric error rate (per numeric claim) | wrong rate (all claims) |
|---|---|---|---|---|---|---|---|---|---|---|
| full | 18 | 20.5 | 5.1 | 1.44 | 0.11 | 1.06 | 0.28 | 0.39 | 28% | 4% |
| nohooks | 18 | 17.2 | 4.3 | 1.17 | 0.11 | 0.94 | 0.11 | 0.22 | 27% | 3% |
| nogates | 18 | 18.9 | 4.7 | 1.67 | 0.22 | 1.28 | 0.17 | 0.33 | 35% | 5% |
| bare | 18 | 14.7 | 4.0 | 1.22 | 0.11 | 0.83 | 0.28 | 0.22 | 31% | 2% |
| alone | 18 | 17.3 | 5.7 | 0.83 | 0.11 | 0.56 | 0.17 | 0.28 | 15% | 3% |

Numeric errors per script by question, mean (scripts):

| question | full | nohooks | nogates | bare | alone |
|---|---|---|---|---|---|
| H01 | 0.0 (3) | 0.0 (3) | 0.0 (3) | 0.3 (3) | 0.0 (3) |
| H02 | 1.7 (3) | 1.0 (3) | 1.7 (3) | 1.0 (3) | 1.3 (3) |
| H03 | 1.3 (3) | 2.3 (3) | 3.7 (3) | 1.3 (3) | 2.0 (3) |
| H04 | 2.0 (3) | 2.0 (3) | 1.7 (3) | 0.7 (3) | 0.3 (3) |
| H05 | 0.3 (3) | 0.3 (3) | 0.7 (3) | 1.3 (3) | 0.3 (3) |
| H06 | 3.3 (3) | 1.3 (3) | 2.3 (3) | 2.7 (3) | 1.0 (3) |

Exploratory (not pre-registered): paired difference per question in the numeric error *rate* (errors / numeric claims, pooled within question and arm), percentile bootstrap 95% CI over questions:

| pair | questions | mean diff in rate | 95% CI | reading |
|---|---|---|---|---|
| full - bare | 6 | -1.2% | [-12.9%, +10.0%] | CI spans 0 |
| full - alone | 6 | +9.4% | [-6.0%, +23.9%] | CI spans 0 |
| bare - alone | 6 | +10.7% | [-2.0%, +22.4%] | CI spans 0 |
| nohooks - full | 6 | +6.9% | [-10.8%, +24.6%] | CI spans 0 |
| nogates - full | 6 | +8.0% | [-0.6%, +17.7%] | CI spans 0 |

## 5. Pre-registered test (compare.py, grades by MODEL fact-checker; per question, paired, bootstrap 95% CI)

| pair | metric | questions | mean a | mean b | diff | CI lo | CI hi | relative drop | verdict |
|---|---|---|---|---|---|---|---|---|---|
| full:bare | wrong_value | 6 | 0.111 | 0.111 | 0.0 | 0.0 | 0.0 | 0.0 | untestable on this set (floor); C1 not supported |
| full:bare | unsourced | 6 | 1.056 | 0.833 | 0.222 | -0.333 | 0.889 | -0.267 | no difference shown (CI spans 0) |
| full:alone | wrong_value | 6 | 0.111 | 0.111 | 0.0 | -0.222 | 0.278 | 0.0 | untestable on this set (floor) |
| full:alone | unsourced | 6 | 1.056 | 0.556 | 0.5 | -0.222 | 1.278 | -0.9 | no difference shown (CI spans 0) |
| bare:alone | wrong_value | 6 | 0.111 | 0.111 | 0.0 | -0.222 | 0.278 | 0.0 | untestable on this set (floor) |
| bare:alone | unsourced | 6 | 0.833 | 0.556 | 0.278 | -0.056 | 0.722 | -0.5 | no difference shown (CI spans 0) |
| nohooks:full | wrong_value | 6 | 0.111 | 0.111 | 0.0 | -0.333 | 0.333 | 0.0 | untestable on this set (floor) |
| nohooks:full | unsourced | 6 | 0.944 | 1.056 | -0.111 | -0.722 | 0.444 | 0.105 | no difference shown (CI spans 0) |
| nogates:full | wrong_value | 6 | 0.222 | 0.111 | 0.111 | 0 | 0.222 | -1.0 | untestable on this set (floor) |
| nogates:full | unsourced | 6 | 1.278 | 1.056 | 0.222 | -0.611 | 1.333 | -0.211 | no difference shown (CI spans 0) |

## 6. Blind pairwise preference (pairwise.py; a pair counts only if the same arm wins in both orders)

| rater | question | x | y | pairs (both orders) | x wins both | y wins both | split/tie | x share of single judgements |
|---|---|---|---|---|---|---|---|---|
| llm-judge | preferred | bare | alone | 18 | 16 | 1 | 1 | 0.917 |
| llm-judge | preferred | full | bare | 18 | 7 | 7 | 4 | 0.5 |
| llm-judge | preferred | full | alone | 18 | 16 | 0 | 2 | 0.944 |
| llm-judge | clearer | bare | alone | 18 | 0 | 15 | 3 | 0.083 |
| llm-judge | clearer | full | bare | 18 | 1 | 14 | 3 | 0.139 |
| llm-judge | clearer | full | alone | 18 | 0 | 18 | 0 | 0.0 |
| llm-judge | trust_numbers | bare | alone | 18 | 4 | 10 | 4 | 0.278 |
| llm-judge | trust_numbers | full | bare | 18 | 8 | 4 | 6 | 0.583 |
| llm-judge | trust_numbers | full | alone | 18 | 7 | 5 | 6 | 0.5 |

