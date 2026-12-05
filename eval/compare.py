#!/usr/bin/env python3
"""The pre-registered test for claims C1-C3: a paired comparison per question, with a bootstrap 95% CI.

    python3 -I eval/compare.py                       # full vs bare and full vs alone
    python3 -I eval/compare.py --pairs full:bare --questions H01-H06

Reads ablation/scores/factcheck.csv (written by `factcheck.py tally`). Writes ablation/scores/compare.csv and
prints one line per pair and metric. Standard library only; no network, no model call.

Pre-registered on 2026-12-03, before any run (blog section 3.4):

- Primary metric: wrong-value errors per script, i.e. numeric claims graded `wrong` with error kind
  `wrong-value`, `wrong-unit` or `wrong-thing-counted`. Unsourced numbers (`unsupported`, kind `unsourced`) are a
  secondary metric, reported apart, because the Full arm is told to write a ledger and so is favoured on it.
- Unit of analysis: the question. For each question and arm, the mean over that arm's trials (first grader only,
  human graders only). The paired difference per question is mean(A) - mean(B); negative favours A.
- Interval: percentile bootstrap over questions (resample the questions with replacement), 10,000 draws, seed
  2680. With 6 questions the interval is wide; that is the honest size of the evidence.
- Decision for C1: supported only if the 95% CI of (full - bare) lies wholly below 0 and the relative drop
  (1 - mean(full) / mean(bare)) is at least 50%.
- Floor rule: if both arms average under 0.5 wrong-value errors per script, the comparison is reported as
  "untestable on this set (floor)" and no win is claimed.
- Agreement between graders is Cohen's kappa on double-graded claims (factcheck.py tally writes it).
"""

import argparse
import os
import random
import statistics as st
import sys
from collections import defaultdict

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "lib"))
import common as C  # noqa: E402

WRONG_KINDS = ("kind_wrong-value", "kind_wrong-unit", "kind_wrong-thing-counted")
METRICS = {
    "wrong_value": lambda r: sum(_i(r.get(k)) for k in WRONG_KINDS),
    "unsourced": lambda r: _i(r.get("kind_unsourced")),
}
FLOOR = 0.5
DRAWS = 10000


def _i(x):
    try:
        return int(float(x))
    except (TypeError, ValueError):
        return 0


def per_question(rows, arm, metric, qids):
    vals = defaultdict(list)
    for r in rows:
        if r.get("arm") == arm and r.get("qid") in qids:
            vals[r["qid"]].append(METRICS[metric](r))
    return {q: st.mean(v) for q, v in vals.items() if v}


def bootstrap_ci(diffs, draws=DRAWS, seed=C.SEED):
    rnd = random.Random(seed)
    n = len(diffs)
    means = sorted(st.mean(rnd.choice(diffs) for _ in range(n)) for _ in range(draws))
    return means[int(0.025 * draws)], means[int(0.975 * draws) - 1]


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--pairs", default="full:bare,full:alone", help="comma list of a:b arm pairs")
    ap.add_argument("--questions", default="standard", help="standard | all | H01-H06 | H01,H03 (boundary never pooled)")
    ap.add_argument("--grader", choices=["human", "model"], default="human",
                    help="human: complete first-grader sheets by people (the pre-registered test); model: the "
                         "factcheck_model.py sheets, written to compare_model.csv and labelled, never pooled")
    args = ap.parse_args()

    src = os.path.join(C.SCORES, "factcheck.csv")
    slot = "g1" if args.grader == "human" else "model"
    rows = [r for r in C.read_csv(src) if r.get("grader_slot") == slot and r.get("grader_type") == args.grader
            and r.get("complete") == "yes"]
    if not rows:
        raise SystemExit(f"no complete {args.grader} rows (slot {slot}) in {C.rel(src)}; run factcheck.py tally first")
    qids = {q["id"] for q in C.pick_questions(args.questions)} - set(C.BOUNDARY if args.questions != "boundary" else [])

    out = []
    for pair in [p.strip() for p in args.pairs.split(",") if p.strip()]:
        a, b = pair.split(":")
        for metric in METRICS:
            qa, qb = per_question(rows, a, metric, qids), per_question(rows, b, metric, qids)
            common = sorted(set(qa) & set(qb))
            rec = {"pair": pair, "metric": metric, "questions": len(common)}
            if len(common) < 2:
                rec["verdict"] = "too few paired questions"
                out.append(rec)
                print(f"{pair:12s} {metric:12s} too few paired questions ({len(common)})")
                continue
            diffs = [qa[q] - qb[q] for q in common]
            ma, mb = st.mean(qa[q] for q in common), st.mean(qb[q] for q in common)
            lo, hi = bootstrap_ci(diffs)
            drop = (1 - ma / mb) if mb else None
            if ma < FLOOR and mb < FLOOR:
                verdict = "untestable on this set (floor)"
            elif hi < 0:
                verdict = "A lower (CI below 0)"
            elif lo > 0:
                verdict = "A higher (CI above 0)"
            else:
                verdict = "no difference shown (CI spans 0)"
            if metric == "wrong_value" and pair == "full:bare":
                c1 = hi < 0 and drop is not None and drop >= 0.5 and verdict != "untestable on this set (floor)"
                verdict += "; C1 " + ("supported" if c1 else "not supported")
            rec.update({"mean_a": round(ma, 3), "mean_b": round(mb, 3), "mean_diff": round(st.mean(diffs), 3),
                        "ci95_lo": round(lo, 3), "ci95_hi": round(hi, 3),
                        "relative_drop": "" if drop is None else round(drop, 3), "verdict": verdict})
            out.append(rec)
            print(f"{pair:12s} {metric:12s} n={len(common)} {a} {ma:.2f} vs {b} {mb:.2f} per script; "
                  f"diff {st.mean(diffs):+.2f} [95% CI {lo:+.2f}, {hi:+.2f}]; {verdict}")
    cols = ["pair", "metric", "questions", "mean_a", "mean_b", "mean_diff", "ci95_lo", "ci95_hi", "relative_drop", "verdict"]
    name = "compare.csv" if args.grader == "human" else "compare_model.csv"
    C.write_csv(os.path.join(C.SCORES, name), out, cols)
    print(f"-> {C.rel(os.path.join(C.SCORES, name))}" + ("  (MODEL-GRADED: label it as such)" if args.grader == "model" else ""))


if __name__ == "__main__":
    main()
