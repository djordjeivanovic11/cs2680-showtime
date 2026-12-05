#!/usr/bin/env python3
"""Every ablation number the write-up quotes, in one generated file: ablation/RESULTS.md. Free; calls no model.

    python3 -I eval/summarize_ablation.py

Reads runs.csv, scores/run_process*.csv (analyze_runs.py), scores/scanner_summary.csv (score_scanners.py),
scores/factcheck.csv (factcheck.py tally), scores/compare*.csv (compare.py) and scores/pairwise.csv
(pairwise.py tally). Pre-registered results (compare.py's two metrics) are reported apart from exploratory ones
(per-claim error rates, per-question tables), and model grades apart from people's. Nothing is pooled across them.
"""

import datetime as dt
import os
import random
import statistics as st
import sys
from collections import defaultdict

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "lib"))
import common as C  # noqa: E402

ARMS = ["full", "nohooks", "nogates", "bare", "alone"]
OUT = os.path.join(C.ABLATION, "RESULTS.md")


def f(x, d=2):
    return "" if x is None or x == "" else f"{x:.{d}f}"


def q(v, p):
    v = sorted(v)
    if not v:
        return None
    k = (len(v) - 1) * p
    lo, hi = int(k), min(int(k) + 1, len(v) - 1)
    return v[lo] + (v[hi] - v[lo]) * (k - lo)


def boot(diffs, draws=10000, seed=C.SEED):
    rnd = random.Random(seed)
    n = len(diffs)
    m = sorted(st.mean(rnd.choice(diffs) for _ in range(n)) for _ in range(draws))
    return m[int(0.025 * draws)], m[int(0.975 * draws) - 1]


def table(head, rows):
    out = ["| " + " | ".join(head) + " |", "|" + "---|" * len(head)]
    out += ["| " + " | ".join(str(c) for c in r) + " |" for r in rows]
    return "\n".join(out)


def main():
    L = []
    runs = [r for r in C.read_csv(os.path.join(C.ABLATION, "runs.csv"))]
    arms = [a for a in ARMS if any(r["arm"] == a for r in runs)]
    L.append(f"# Ablation results (generated {dt.datetime.now(dt.timezone.utc):%Y-%m-%d %H:%M} UTC by summarize_ablation.py)\n")
    L.append("Do not edit by hand. Model `claude-opus-5-5`, effort high, frozen commit "
             f"`{runs[0]['commit'] if runs and runs[0].get('commit') else 'f236f5b5'}`, CLI "
             f"`{runs[-1].get('cli_version', '') if runs else ''}`, questions H01-H06 (standard), 3 trials, run order "
             "randomized (seed 2680). Costs are the CLI's API-equivalent `total_cost_usd`, charged to a subscription "
             "plan, not dollars paid. Hardware: my Apple M2 Max laptop (runs are API-bound).\n")

    # 1. runs
    L.append("## 1. Runs\n")
    rows = []
    for a in arms:
        A = [r for r in runs if r["arm"] == a]
        cost = [float(r["total_cost_usd"] or 0) for r in A]
        wall = [float(r["wall_s"] or 0) / 60 for r in A]
        turns = [float(r["num_turns"] or 0) for r in A]
        outt = [float(r["output_tokens"] or 0) for r in A]
        rows.append([a, len(A), sum(r["isolation"] == "ok" for r in A), sum(r["output_found"] == "yes" for r in A),
                     f(st.mean(cost)), f(st.median(cost)), f(sum(cost)), f(st.median(wall), 1),
                     f"{f(q(wall, .25), 1)}-{f(q(wall, .75), 1)}", f(st.median(turns), 0), f(st.median(outt), 0)])
    L.append(table(["arm", "runs", "isolation ok", "output", "cost mean $", "cost median $", "cost total $",
                    "wall median min", "wall IQR min", "turns median", "output tokens median"], rows))
    L.append(f"\nAll runs: {len(runs)}; total API-equivalent cost ${sum(float(r['total_cost_usd'] or 0) for r in runs):.2f}.\n")

    # 2. process
    P = C.read_csv(os.path.join(C.SCORES, "run_process.csv"))
    if P:
        L.append("## 2. What a run does (one level deeper; analyze_runs.py)\n")
        keys = [("web_search", "web search"), ("web_fetch", "web fetch"), ("read", "reads"), ("method_reads", "method-file reads"),
                ("write_edit", "writes+edits"), ("gate_calls", "quality-check calls"), ("planner_calls", "planner calls"),
                ("skill_loads", "Skill loads"), ("agent_calls", "subagents"), ("beats", "beats"), ("plate_words", "plate words"),
                ("say_words", "spoken words"), ("sources_listed", "distinct URLs/DOIs in own sources")]
        rows = []
        for a in arms:
            A = [r for r in P if r["arm"] == a]
            if not A:
                continue
            rows.append([a, len(A)] + [f(st.mean(float(r[k] or 0) for r in A), 1) for k, _ in keys]
                        + [f"{sum(1 for r in A if int(r['skill_loads'] or 0)) }/{len(A)}",
                           f"{sum(1 for r in A if int(r['gate_calls'] or 0))}/{len(A)}"])
        L.append(table(["arm", "n"] + [lab for _, lab in keys] + ["runs with a Skill load", "runs with a quality check"], rows))
        sk = defaultdict(int)
        for r in P:
            for s in filter(None, (r.get("skills_loaded_by_tool") or "").split(";")):
                sk[(r["arm"], s)] += 1
        if sk:
            L.append("\nSkills loaded through the Skill tool (arm: skill x runs): "
                     + "; ".join(f"{a}: {s} x{n}" for (a, s), n in sorted(sk.items())) + "\n")

    # 3. free scanners
    S = C.read_csv(os.path.join(C.SCORES, "scanner_summary.csv"))
    if S:
        L.append("## 3. Free scanners (score_scanners.py; `norm` = the same scan for every arm)\n")
        rows = []
        for a in arms:
            A = [r for r in S if r["arm"] == a]
            if not A:
                continue
            dn = sum(int(r["digit_numbers"] or 0) for r in A)
            ins = sum(int(r["numbers_in_own_sources"] or 0) for r in A)
            rows.append([a, len(A), f(st.mean(float(r["norm_error"] or 0) for r in A), 1),
                         f(st.mean(float(r["norm_warn"] or 0) for r in A), 1), dn, f"{ins / dn:.0%}" if dn else "",
                         f(st.mean(float(r["hook_error"] or 0) + float(r["hook_block"] or 0) for r in A), 1) if a not in ("alone",) else "n/a",
                         f(st.mean(float(r["other_error"] or 0) + float(r["other_block"] or 0) for r in A), 1) if a not in ("alone",) else "n/a"])
        L.append(table(["arm", "scripts", "tells errors (mean)", "tells warnings (mean)", "digit numbers (all)",
                        "share found in own sources", "hook-scanner errors+blocks (mean)", "policy+planner errors+blocks (mean)"], rows))
        L.append("\nThe hook scanners are the Full arm's own gates, so they favour Full by construction (Goodhart); "
                 "`norm` is the only scan applied alike to all arms.\n")

    # 4. fact check
    F = C.read_csv(os.path.join(C.SCORES, "factcheck.csv"))
    for slot, label in (("g1", "people (first grader)"), ("model", "MODEL fact-checker (factcheck_model.py; same model family; not people)")):
        Fs = [r for r in F if r.get("grader_slot") == slot and r.get("complete") == "yes" and r.get("qid") in C.STANDARD]
        if not Fs:
            L.append(f"## 4{'a' if slot == 'g1' else 'b'}. Fact check by {label}\n\nNo complete sheets yet.\n")
            continue
        L.append(f"## 4{'a' if slot == 'g1' else 'b'}. Fact check by {label}\n")
        rows = []
        for a in arms:
            A = [r for r in Fs if r["arm"] == a]
            if not A:
                continue
            g = lambda k: [int(r.get(k) or 0) for r in A]  # noqa: E731
            nc, ne = sum(g("numeric_claims")), sum(g("numeric_errors"))
            wv = sum(sum(int(r.get(k) or 0) for k in ("kind_wrong-value", "kind_wrong-unit", "kind_wrong-thing-counted")) for r in A)
            rows.append([a, len(A), f(st.mean(g("claims")), 1), f(st.mean(g("numeric_claims")), 1), f(st.mean(g("numeric_errors"))),
                         f(wv / len(A)), f(st.mean(g("kind_unsourced"))), f(st.mean(g("kind_overstated"))),
                         f(st.mean(g("numeric_wrong"))), f"{ne / nc:.0%}" if nc else "", f"{sum(g('wrong')) / max(1, sum(g('claims'))):.0%}"])
        L.append(table(["arm", "scripts", "claims", "numeric claims", "numeric errors", "wrong-value kinds", "unsourced",
                        "overstated", "numeric wrong", "numeric error rate (per numeric claim)", "wrong rate (all claims)"], rows))
        perq = defaultdict(dict)
        for a in arms:
            for qq in sorted({r["qid"] for r in Fs}):
                v = [int(r["numeric_errors"] or 0) for r in Fs if r["arm"] == a and r["qid"] == qq]
                if v:
                    perq[qq][a] = f"{st.mean(v):.1f} ({len(v)})"
        L.append("\nNumeric errors per script by question, mean (scripts):\n")
        L.append(table(["question"] + arms, [[qq] + [perq[qq].get(a, "") for a in arms] for qq in sorted(perq)]))
        # exploratory paired test on the per-claim rate
        L.append("\nExploratory (not pre-registered): paired difference per question in the numeric error *rate* "
                 "(errors / numeric claims, pooled within question and arm), percentile bootstrap 95% CI over questions:\n")
        ex = []
        for x, y in (("full", "bare"), ("full", "alone"), ("bare", "alone"), ("nohooks", "full"), ("nogates", "full")):
            rate = {}
            for a in (x, y):
                for qq in perq:
                    A = [r for r in Fs if r["arm"] == a and r["qid"] == qq]
                    nc = sum(int(r["numeric_claims"] or 0) for r in A)
                    if A and nc:
                        rate[(a, qq)] = sum(int(r["numeric_errors"] or 0) for r in A) / nc
            common = [qq for qq in perq if (x, qq) in rate and (y, qq) in rate]
            if len(common) >= 2:
                d = [rate[(x, qq)] - rate[(y, qq)] for qq in common]
                lo, hi = boot(d)
                ex.append([f"{x} - {y}", len(common), f"{st.mean(d):+.1%}", f"[{lo:+.1%}, {hi:+.1%}]",
                           "CI excludes 0" if hi < 0 or lo > 0 else "CI spans 0"])
        L.append(table(["pair", "questions", "mean diff in rate", "95% CI", "reading"], ex) if ex else "Too few paired questions.")
        L.append("")

    for name, label in (("compare.csv", "people"), ("compare_model.csv", "MODEL fact-checker")):
        Cc = C.read_csv(os.path.join(C.SCORES, name))
        if Cc:
            L.append(f"## 5. Pre-registered test (compare.py, grades by {label}; per question, paired, bootstrap 95% CI)\n")
            L.append(table(["pair", "metric", "questions", "mean a", "mean b", "diff", "CI lo", "CI hi", "relative drop", "verdict"],
                           [[r["pair"], r["metric"], r["questions"], r.get("mean_a", ""), r.get("mean_b", ""), r.get("mean_diff", ""),
                             r.get("ci95_lo", ""), r.get("ci95_hi", ""), r.get("relative_drop", ""), r.get("verdict", "")] for r in Cc]))
            L.append("")

    PW = C.read_csv(os.path.join(C.SCORES, "pairwise.csv"))
    if PW:
        L.append("## 6. Blind pairwise preference (pairwise.py; a pair counts only if the same arm wins in both orders)\n")
        L.append(table(["rater", "question", "x", "y", "pairs (both orders)", "x wins both", "y wins both", "split/tie",
                        "x share of single judgements"],
                       [[r["rater_type"], r["question"], r["arm_x"], r["arm_y"], r["pairs_both_orders"], r["x_wins_both"],
                         r["y_wins_both"], r["split_or_tie"], r["x_judgement_share"]] for r in PW]))
        L.append("")
    open(OUT, "w").write("\n".join(L) + "\n")
    print(f"-> {C.rel(OUT)}")


if __name__ == "__main__":
    main()
