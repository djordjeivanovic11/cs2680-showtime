#!/usr/bin/env python3
"""Experiment figures: SVG + PNG + the CSV of exactly what is plotted, for every figure.

    uv run --no-project --with matplotlib==3.11.2 python -I eval/figures/make_figures.py
    ... make_figures.py --only p3_pairwise                   # one figure
    ... make_figures.py --out /tmp/x                         # somewhere else (tests)

Reads the evaluation outputs (eval/ablation/runs.csv, eval/ablation/scores/*.csv). Writes figures/<name>.{svg,png,csv}.
If a figure's measurements are missing it is drawn as a labelled "pending" placeholder and its CSV holds only the
header, so a placeholder can never be mistaken for a result.

Print rules: grey fills and hatching only (legible in grayscale), every axis labelled with its unit, base font 20 pt
and titles 26 pt at the saved size (12 x 7.5 in), so a figure printed at that size or larger reads from 2 m.
"""

import argparse
import csv
import json
import os
import statistics as st
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "lib"))
import common as C  # noqa: E402

import matplotlib  # noqa: E402

matplotlib.use("Agg")
import matplotlib.pyplot as plt  # noqa: E402

INK, DARK, MID, LIGHT, PAPER = "#111111", "#444444", "#888888", "#cccccc", "#ffffff"
HATCH = ["", "///", "...", "xx", "\\\\", "oo"]
FILLS = [DARK, PAPER, LIGHT, MID, PAPER, LIGHT]
plt.rcParams.update({
    "font.size": 20, "axes.titlesize": 26, "axes.labelsize": 22, "xtick.labelsize": 19, "ytick.labelsize": 19,
    "legend.fontsize": 18, "axes.edgecolor": INK, "axes.linewidth": 1.4, "hatch.linewidth": 1.2,
    "axes.spines.top": False, "axes.spines.right": False, "svg.fonttype": "none", "font.family": "DejaVu Sans",
    "figure.dpi": 100,
})
SIZE = (12, 7.5)
SRC_FONT = 13


def out_paths(out, name):
    os.makedirs(out, exist_ok=True)
    return [os.path.join(out, f"{name}.{e}") for e in ("svg", "png", "csv")]


def save(fig, out, name, rows, cols, source):
    svg, png, cs = out_paths(out, name)
    fig.text(0.01, 0.005, f"Source: {source}", fontsize=SRC_FONT, color=DARK, ha="left", va="bottom")
    fig.savefig(svg, bbox_inches="tight")
    fig.savefig(png, dpi=200, bbox_inches="tight")
    plt.close(fig)
    C.write_csv(cs, rows, cols)
    print(f"  {name}: {len(rows)} rows -> {os.path.relpath(png, C.ROOT)}")


def placeholder(out, name, title, cols, todo):
    import textwrap
    fig, ax = plt.subplots(figsize=SIZE)
    ax.set_xlim(0, 1)
    ax.set_ylim(0, 1)
    ax.axis("off")
    ax.add_patch(plt.Rectangle((0.0, 0.0), 1.0, 1.0, fill=False, ls="--", lw=2, ec=MID))
    ax.text(0.5, 0.82, "\n".join(textwrap.wrap(title, 42)), ha="center", va="center", fontsize=26)
    ax.text(0.5, 0.52, "PENDING: no measurements", ha="center", va="center", fontsize=30, color=DARK, weight="bold")
    ax.text(0.5, 0.22, "\n".join(textwrap.wrap(f"(made by: {todo})", 70)), ha="center", va="center", fontsize=16,
            color=DARK)
    svg, png, cs = out_paths(out, name)
    fig.savefig(svg, bbox_inches="tight")
    fig.savefig(png, dpi=200, bbox_inches="tight")
    plt.close(fig)
    C.write_csv(cs, [], cols)
    print(f"  {name}: PENDING placeholder -> {os.path.relpath(png, C.ROOT)}")


def label_bars(ax, bars, vals, fmt="{:,.0f}", inside_min=None):
    for b, v in zip(bars, vals):
        ax.annotate(fmt.format(v), (b.get_x() + b.get_width() / 2, b.get_height()), xytext=(0, 6),
                    textcoords="offset points", ha="center", va="bottom", fontsize=20, weight="bold")


# ------------------------------------------------------------------ figures from existing data

# ------------------------------------------------------------------ figures from the 90 runs

def p2_scanner_flags(out):
    name = "p2_scanner_flags_by_arm"
    S = C.read_csv(os.path.join(C.SCORES, "scanner_summary.csv"))
    cols = ["arm", "group", "scripts", "mean_flags", "min_flags", "max_flags"]
    if not S:
        return placeholder(out, name, "Scanner flags per script, by arm and Goodhart group", cols,
                           "run_ablation.py, transcript.py, score_scanners.py")
    rows = []
    for arm in [a for a in C.ARMS if any(r["arm"] == a for r in S)]:
        for g in ("norm", "hook", "other"):
            vals = [sum(int(r.get(f"{g}_{k}") or 0) for k in ("error", "warn", "block")) for r in S
                    if r["arm"] == arm and r.get(f"{g}_error", "") != ""]
            if vals:
                rows.append({"arm": arm, "group": g, "scripts": len(vals), "mean_flags": round(st.mean(vals), 2),
                             "min_flags": min(vals), "max_flags": max(vals)})
    groups = ["norm", "hook", "other"]
    glab = {"norm": "same scan for every arm", "hook": "scanners the Full arm saw (hooks)", "other": "scanners it never saw"}
    arms = list(dict.fromkeys(r["arm"] for r in rows))
    fig, ax = plt.subplots(figsize=SIZE)
    w = 0.8 / len(groups)
    for k, g in enumerate(groups):
        xs, ys, lo, hi = [], [], [], []
        for i, a in enumerate(arms):
            r = next((r for r in rows if r["arm"] == a and r["group"] == g), None)
            if r:
                xs.append(i - 0.4 + w * (k + 0.5)); ys.append(r["mean_flags"])
                lo.append(r["mean_flags"] - r["min_flags"]); hi.append(r["max_flags"] - r["mean_flags"])
        ax.bar(xs, ys, w, color=FILLS[k], hatch=HATCH[k], edgecolor=INK, yerr=[lo, hi], capsize=5, label=glab[g])
    ax.set_xticks(range(len(arms)), arms)
    ax.set_ylabel("flags per script (ERROR + WARN + BLOCK)")
    ax.set_title("Scanner flags by arm (bar: mean; whisker: range)", loc="left")
    ax.legend(frameon=False, fontsize=15)
    fig.tight_layout()
    save(fig, out, name, rows, cols, "eval/ablation/scores/scanner_summary.csv; never the headline (Goodhart split)")


def p3_pairwise(out):
    name, cols = "p3_pairwise", ["rater_type", "question", "arm_x", "arm_y", "pairs_both_orders", "x_wins_both",
                                 "y_wins_both", "split_or_tie", "x_win_rate_both_orders"]
    P = [r for r in C.read_csv(os.path.join(C.SCORES, "pairwise.csv")) if r["pairs_both_orders"] not in ("", "0")]
    if not P:
        return placeholder(out, name, "Blind pairwise preference (wins that hold in both orders)", cols,
                           "pairwise.py make, ~10 raters fill their sheets, pairwise.py tally")
    rows = [r for r in P if r["question"] == "preferred"]
    fig, ax = plt.subplots(figsize=SIZE)
    labels = [f"{r['arm_x']} vs {r['arm_y']}\n({'model judge' if r['rater_type'] == 'llm-judge' else 'people'}, "
              f"n = {r['pairs_both_orders']})" for r in rows]
    y = range(len(rows))
    xw = [int(r["x_wins_both"]) / int(r["pairs_both_orders"]) * 100 for r in rows]
    sp = [int(r["split_or_tie"]) / int(r["pairs_both_orders"]) * 100 for r in rows]
    yw = [int(r["y_wins_both"]) / int(r["pairs_both_orders"]) * 100 for r in rows]
    ax.barh(y, xw, color=DARK, edgecolor=INK, label="first arm wins both orders")
    ax.barh(y, sp, left=xw, color=PAPER, hatch="//", edgecolor=INK, label="split or tie")
    ax.barh(y, yw, left=[a + b for a, b in zip(xw, sp)], color=LIGHT, edgecolor=INK, label="second arm wins both orders")
    ax.axvline(65, color=INK, ls="--", lw=2)
    ax.text(65.8, -0.72, "65% target (C4)", fontsize=15, va="center")
    ax.set_ylim(-0.95, len(rows) - 0.5)
    ax.set_yticks(list(y), labels, fontsize=15)
    ax.set_xlim(0, 100)
    ax.set_xlabel("share of pairs (%)")
    ax.set_title("Which script would you rather watch?", loc="left")
    ax.legend(loc="lower center", bbox_to_anchor=(0.5, -0.32), ncol=3, frameon=False, fontsize=14)
    fig.tight_layout()
    save(fig, out, name, rows, cols, "eval/ablation/scores/pairwise.csv (people and model judge reported apart)")


def p1m_errors_model(out):
    """The same count as p1, from the fresh-context model fact-checker (factcheck_model.py). Labelled MODEL-GRADED;
    never pooled with people. Stacked: numeric claims marked wrong, and numeric claims with no primary source."""
    name = "p1m_errors_model_graded"
    cols = ["arm", "qid", "trial", "numeric_claims", "numeric_wrong", "numeric_unsupported", "numeric_errors", "claims", "wrong"]
    F = [r for r in C.read_csv(os.path.join(C.SCORES, "factcheck.csv"))
         if r.get("grader_slot") == "model" and r.get("complete") == "yes" and r.get("qid") in C.STANDARD]
    if not F:
        return placeholder(out, name, "Numeric errors per script, model-graded", cols, "factcheck_model.py --yes, factcheck.py tally")
    rows = [{c: r.get(c, "") for c in cols} for r in F]
    arms = [a for a in ("alone", "bare", "nogates", "nohooks", "full") if any(r["arm"] == a for r in rows)]
    fig, ax = plt.subplots(figsize=SIZE)
    for i, a in enumerate(arms):
        A = [r for r in rows if r["arm"] == a]
        w = st.mean(int(r["numeric_wrong"]) for r in A)
        u = st.mean(int(r["numeric_unsupported"]) for r in A)
        ax.barh(i, w, color=INK, edgecolor=INK, height=0.6, label="wrong" if i == 0 else None)
        ax.barh(i, u, left=w, color=LIGHT, edgecolor=INK, hatch="//", height=0.6, label="no primary source" if i == 0 else None)
        tot = [int(r["numeric_errors"]) for r in A]
        jit = [i - 0.2 + 0.4 * (j % 5) / 4 for j in range(len(tot))]
        ax.scatter(tot, jit, s=36, facecolor=PAPER, edgecolor=INK, zorder=3)
        nc = sum(int(r["numeric_claims"]) for r in A)
        rate = (sum(tot) / nc) if nc else 0
        ax.text(max(tot + [w + u]) + 0.2, i, f"{w + u:.2f} a script · {rate:.0%} of {nc} numeric claims · n = {len(A)}",
                va="center", fontsize=15)
    ax.set_yticks(range(len(arms)), arms)
    ax.set_xlabel("numeric claims per script marked wrong or unsourced (bar: mean; circles: each script)")
    ax.set_title("MODEL-GRADED numeric errors per script, H01-H06 (not people; same model family)", loc="left", fontsize=18)
    ax.legend(frameon=False, loc="upper center", bbox_to_anchor=(0.5, -0.16), ncol=2, fontsize=14)
    fig.tight_layout()
    save(fig, out, name, rows, cols, "eval/ablation/scores/factcheck.csv, grader_slot model (factcheck_model.py, claude-opus-5-5, blind sheets + answer keys + web)")


P6_STYLE = [(DARK, ""), (PAPER, "///"), (LIGHT, "..."), (MID, "xx"), (PAPER, "\\\\"), (LIGHT, "oo"),
            (INK, ""), (PAPER, "++"), (MID, "--")]  # nine kinds, each a distinct fill and hatch (grayscale-safe)


def p6_process(out):
    """One level deeper: where each arm's run goes (tool calls by kind, per run)."""
    name = "p6_process_by_arm"
    kinds = [("web_search", "web search"), ("web_fetch", "web fetch"), ("read", "read file"), ("glob_grep", "search files"),
             ("write_edit", "write or edit"), ("gate_calls", "quality check"), ("planner_calls", "beat planner"),
             ("skill_loads", "load skill"), ("agent_calls", "subagent")]
    P = C.read_csv(os.path.join(C.SCORES, "run_process.csv"))
    cols = ["arm", "kind", "mean_calls_per_run", "runs"]
    if not P:
        return placeholder(out, name, "Tool calls per run by kind", cols, "analyze_runs.py")
    arms = [a for a in ("alone", "bare", "nogates", "nohooks", "full") if any(r["arm"] == a for r in P)]
    rows = []
    fig, ax = plt.subplots(figsize=SIZE)
    left = [0.0] * len(arms)
    for k, (key, lab) in enumerate(kinds):
        vals = [st.mean(float(r[key] or 0) for r in P if r["arm"] == a) for a in arms]
        rows += [{"arm": a, "kind": lab, "mean_calls_per_run": round(v, 2), "runs": sum(1 for r in P if r["arm"] == a)}
                 for a, v in zip(arms, vals)]
        fill, hatch = P6_STYLE[k]
        ax.barh(range(len(arms)), vals, left=left, color=fill, hatch=hatch, edgecolor=INK, label=lab)
        left = [x + v for x, v in zip(left, vals)]
    for i, a in enumerate(arms):
        A = [r for r in P if r["arm"] == a]
        ax.text(left[i] + 0.5, i, f"{left[i]:.0f} calls · median {st.median(float(r['num_turns']) for r in A):.0f} turns",
                va="center", fontsize=15)
    ax.set_yticks(range(len(arms)), arms)
    ax.set_xlabel("tool calls per run (mean over runs)")
    ax.set_title("Where a run's work goes, by setup", loc="left")
    ax.legend(ncol=5, loc="lower center", bbox_to_anchor=(0.5, -0.42), frameon=False, fontsize=13)
    fig.tight_layout()
    save(fig, out, name, rows, cols, "eval/ablation/scores/run_process.csv (analyze_runs.py over runs/*/cli.json)")


def p4_cost_per_run(out):
    name, cols = "p4_cost_per_run", ["run_id", "arm", "qid", "trial", "total_cost_usd", "wall_min", "output_tokens"]
    R = [r for r in C.read_csv(os.path.join(C.ABLATION, "runs.csv")) if (r.get("total_cost_usd") or "") != ""]
    if not R:
        return placeholder(out, name, "Cost and time per beat sheet, by arm", cols,
                           "run_ablation.py (runs.csv: total_cost_usd, wall_s from the CLI JSON)")
    rows = [{"run_id": r["run_id"], "arm": r["arm"], "qid": r["qid"], "trial": r["trial"],
             "total_cost_usd": float(r["total_cost_usd"]), "wall_min": round(float(r["wall_s"]) / 60, 2),
             "output_tokens": r["output_tokens"]} for r in R]
    arms = [a for a in C.ARMS if any(r["arm"] == a for r in rows)]
    fig, (a1, a2) = plt.subplots(1, 2, figsize=(16, 7.5))
    for ax, key, lab in ((a1, "total_cost_usd", "cost per run (USD, as reported by the CLI)"),
                         (a2, "wall_min", "wall-clock time per run (minutes)")):
        data = [[r[key] for r in rows if r["arm"] == a] for a in arms]
        ax.boxplot(data, tick_labels=arms, widths=0.5, medianprops={"color": INK, "lw": 2.5},
                   boxprops={"color": INK}, whiskerprops={"color": INK}, capprops={"color": INK})
        for i, d in enumerate(data, 1):
            ax.scatter([i] * len(d), d, s=40, facecolor=PAPER, edgecolor=INK, zorder=3)
        ax.set_ylabel(lab, fontsize=18)
    a1.set_title("A. Cost", loc="left")
    a2.set_title("B. Time", loc="left")
    fig.tight_layout()
    save(fig, out, name, rows, cols, "eval/ablation/runs.csv (claude -p JSON: total_cost_usd; wall time measured by the runner)")


FIGS = {f.__name__: f for f in (p1m_errors_model, p2_scanner_flags, p3_pairwise, p4_cost_per_run, p6_process)}


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--out", default=C.FIGURES)
    ap.add_argument("--only", default="", help="comma list of figure function names")
    args = ap.parse_args()
    want = [w for w in args.only.split(",") if w] or list(FIGS)
    print(f"matplotlib {matplotlib.__version__}, python {sys.version.split()[0]}; writing to {args.out}")
    for w in want:
        FIGS[w](args.out)


if __name__ == "__main__":
    main()
