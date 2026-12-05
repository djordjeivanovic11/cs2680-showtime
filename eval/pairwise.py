#!/usr/bin/env python3
"""Blind pairwise preference: rater sheets for about 10 people, an optional model judge, and the tally.

    python3 -I eval/pairwise.py make                  # rater sheets + hidden key
    python3 -I eval/pairwise.py judge --dry-run       # MODEL JUDGE (optional): plan and cost cap
    python3 -I eval/pairwise.py judge --yes           # after reading the dry run
    python3 -I eval/pairwise.py tally                 # filled sheets -> scores/pairwise.csv

Claim C4 (blog section 3.4): a blind reader prefers the Full arm's script to the Bare arm's, counting only wins
that hold in both orders. Each pair (same question, same trial number, two arms) is shown twice, once in each order,
to two different raters. A pair counts as a win for an arm only if it wins both orders; anything else is a split.

`make` writes under scores/pairwise/:
  raters/R01.md ... R10.md     what each person reads: the question, Script A, Script B, three questions per item
  raters/R01.csv ...           where they answer: preferred, clearer, trust_numbers = A | B | tie
  key.csv                      task -> pair, runs, arms and order (seed 2680). Raters never see it.
Scripts are the blind transcripts (format fields, comments, music marks and ledger tags stripped by transcript.py).

The model judge is labelled everywhere: its answers go to judge/*.csv with rater_type = llm-judge, and tally reports
humans and the judge in separate rows. It is never pooled with human answers. The plan asks for a judge from
another model family; --judge-cmd takes any CLI that reads a prompt on stdin, so a non-Claude judge can be used.
"""

import argparse
import csv
import glob
import json
import os
import random
import re
import shlex
import subprocess
import sys
from collections import defaultdict

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "lib"))
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import common as C  # noqa: E402
import transcript as T  # noqa: E402

PW = os.path.join(C.SCORES, "pairwise")
KEY = os.path.join(PW, "key.csv")
KEY_COLS = ["task_id", "pair_id", "qid", "trial", "order", "A_run", "B_run", "A_arm", "B_arm", "rater"]
ANS_COLS = ["task_id", "preferred", "clearer", "trust_numbers", "rater", "rater_type", "minutes", "notes"]
QUESTIONS = """For each item, read the question, then Script A and Script B. Then answer in your CSV, using A, B or tie:
1. preferred: which 60-second video would you rather watch?
2. clearer: after it, which one would let you explain the answer to a friend?
3. trust_numbers: whose numbers do you trust more?
Do not look anything up. There is no right answer; your first judgement is what we want."""
JUDGE_PROMPT = """You are judging two scripts for a 60-second vertical explainer video. You do not know who wrote them.

Question: {question}

{QUESTIONS}

Answer only with JSON: {{"preferred": "A|B|tie", "clearer": "A|B|tie", "trust_numbers": "A|B|tie"}}

=== Script A ===
{a}

=== Script B ===
{b}
"""


def body(t):
    md = T.blind_md(t, "X")
    return md.split("\n", 2)[2] if md.count("\n") > 2 else md


def cmd_make(args):
    ts = {}
    for rd in C.run_dirs():
        t = C.load_json(os.path.join(rd, "transcript.json"))
        if t:
            ts[(t["arm"], t["qid"], t["trial"])] = t
    pairs = []
    for spec in args.pairs.split(","):
        x, y = spec.split(":")
        for (arm, qid, trial), t in sorted(ts.items()):
            if arm == x and (y, qid, trial) in ts:
                pairs.append((f"{x}:{y}:{qid}:t{trial}", qid, trial, t, ts[(y, qid, trial)]))
    if not pairs:
        raise SystemExit("no pairs: need transcripts for both arms of a pair (run transcript.py after the runs)")
    filled = [f for f in glob.glob(os.path.join(PW, "raters", "*.csv"))
              if any((a.get("preferred") or "").strip() for a in C.read_csv(f))]
    if filled and not args.force:
        raise SystemExit(f"{len(filled)} rater sheets already hold answers; --force rebuilds them and loses those answers")
    rnd = random.Random(C.SEED)
    tasks = []
    for pid, qid, trial, tx, ty in pairs:
        tasks.append((pid, qid, trial, "XY", tx, ty))
        tasks.append((pid, qid, trial, "YX", ty, tx))
    rnd.shuffle(tasks)
    raters = [f"R{i:02d}" for i in range(1, args.raters + 1)]
    load = defaultdict(list)
    seen = defaultdict(set)
    for task in tasks:  # least-loaded rater who has not seen this pair in the other order
        cand = sorted((r for r in raters if task[0] not in seen[r]), key=lambda r: (len(load[r]), r))
        r = cand[0] if cand else min(raters, key=lambda r: len(load[r]))
        load[r].append(task)
        seen[r].add(task[0])
    os.makedirs(os.path.join(PW, "raters"), exist_ok=True)
    key = []
    n = 0
    for r in raters:
        md = [f"# Rater {r}", "", QUESTIONS, ""]
        ans = []
        for i, (pid, qid, trial, order, ta, tb) in enumerate(load[r], 1):
            n += 1
            tid = f"{r}-{i:02d}"
            key.append({"task_id": tid, "pair_id": pid, "qid": qid, "trial": trial, "order": order,
                        "A_run": ta["run_id"], "B_run": tb["run_id"], "A_arm": ta["arm"], "B_arm": tb["arm"], "rater": r})
            md += [f"## Item {tid}", "", f"**Question:** {ta['question']}", "", "### Script A", "", body(ta),
                   "### Script B", "", body(tb), ""]
            ans.append({"task_id": tid, "rater": r, "rater_type": "human"})
        open(os.path.join(PW, "raters", f"{r}.md"), "w").write("\n".join(md))
        C.write_csv(os.path.join(PW, "raters", f"{r}.csv"), ans, ANS_COLS)
    C.write_csv(KEY, key, KEY_COLS)
    print(f"{len(pairs)} pairs x 2 orders = {n} tasks over {len(raters)} raters "
          f"({min(len(v) for v in load.values()) if load else 0}-{max(len(v) for v in load.values()) if load else 0} each); "
          f"sheets in {os.path.join(PW, 'raters')}; key in {KEY} (keep it from raters)")


def cmd_judge(args):
    key = C.read_csv(KEY)
    if not key:
        raise SystemExit("no key; run `pairwise.py make` first")
    ts = {os.path.basename(rd): C.load_json(os.path.join(rd, "transcript.json")) for rd in C.run_dirs()}
    todo = key[:args.limit] if args.limit else key
    print(f"MODEL JUDGE (labelled llm-judge, never pooled with human raters): {len(todo)} judgements, "
          f"judge = {args.judge_cmd!r}")
    print(f"Cost ceiling: {len(todo)} x ${args.budget:.2f} cap per call = ${len(todo) * args.budget:,.2f} "
          f"(the cap applies when the judge is `claude -p` with --max-budget-usd)")
    if args.dry_run:
        print("Dry run: no judge was called.")
        return
    if not args.yes:
        raise SystemExit("Refusing: the judge uses model usage. Read the dry run, then add --yes.")
    out = []
    for k in todo:
        ta, tb = ts[k["A_run"]], ts[k["B_run"]]
        prompt = JUDGE_PROMPT.format(question=ta["question"], QUESTIONS=QUESTIONS, a=body(ta), b=body(tb))
        cmd = shlex.split(args.judge_cmd.replace("{budget}", f"{args.budget:.2f}"))
        p = subprocess.run(cmd, input=prompt, capture_output=True, text=True, timeout=600)
        text = p.stdout
        try:
            j = json.loads(text)
            text = j.get("result", text) if isinstance(j, dict) else text
        except Exception:
            pass
        m = re.search(r"\{[^{}]*\"preferred\"[^{}]*\}", text or "")
        a = json.loads(m.group(0)) if m else {}
        out.append({"task_id": k["task_id"], "preferred": a.get("preferred", ""), "clearer": a.get("clearer", ""),
                    "trust_numbers": a.get("trust_numbers", ""), "rater": args.judge_name, "rater_type": "llm-judge",
                    "notes": "" if m else "unparsed"})
        print(f"{k['task_id']} -> {a.get('preferred', '?')}")
    C.write_csv(os.path.join(PW, "judge", f"{args.judge_name}.csv"), out, ANS_COLS)


def cmd_tally(args):
    key = {k["task_id"]: k for k in C.read_csv(KEY)}
    files = glob.glob(os.path.join(PW, "raters", "*.csv")) + glob.glob(os.path.join(PW, "judge", "*.csv"))
    answers = [a for f in files for a in C.read_csv(f) if (a.get("preferred") or "").strip()]
    rows = []
    for rtype in ("human", "llm-judge"):
        for q in ("preferred", "clearer", "trust_numbers"):
            per_pair = defaultdict(dict)
            for a in answers:
                if a.get("rater_type", "human") != rtype or a["task_id"] not in key:
                    continue
                k = key[a["task_id"]]
                v = a[q].strip().upper()
                winner = k["A_arm"] if v == "A" else k["B_arm"] if v == "B" else "tie"
                per_pair[k["pair_id"]][k["order"]] = winner
            by_spec = defaultdict(lambda: {"pairs_both_orders": 0, "x_wins_both": 0, "y_wins_both": 0, "split_or_tie": 0,
                                           "judgements": 0, "x_judgement_wins": 0})
            for pid, o in per_pair.items():
                x, y = pid.split(":")[:2]
                s = by_spec[(x, y)]
                s["judgements"] += len(o)
                s["x_judgement_wins"] += sum(w == x for w in o.values())
                if len(o) == 2:
                    s["pairs_both_orders"] += 1
                    if o["XY"] == o["YX"] == x:
                        s["x_wins_both"] += 1
                    elif o["XY"] == o["YX"] == y:
                        s["y_wins_both"] += 1
                    else:
                        s["split_or_tie"] += 1
            for (x, y), s in by_spec.items():
                n = s["pairs_both_orders"]
                rows.append(dict(s, rater_type=rtype, question=q, arm_x=x, arm_y=y,
                                 x_win_rate_both_orders=round(s["x_wins_both"] / n, 3) if n else "",
                                 x_judgement_share=round(s["x_judgement_wins"] / s["judgements"], 3) if s["judgements"] else ""))
    cols = ["rater_type", "question", "arm_x", "arm_y", "pairs_both_orders", "x_wins_both", "y_wins_both", "split_or_tie",
            "x_win_rate_both_orders", "judgements", "x_judgement_wins", "x_judgement_share"]
    C.write_csv(os.path.join(C.SCORES, "pairwise.csv"), rows, cols)
    print(f"{len(answers)} answers -> scores/pairwise.csv ({len(rows)} rows; humans and model judge kept apart)")


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = ap.add_subparsers(dest="cmd", required=True)
    m = sub.add_parser("make")
    m.add_argument("--pairs", default="full:bare,full:alone,bare:alone", help="x:y list; x is the arm the rate is about")
    m.add_argument("--raters", type=int, default=10)
    m.add_argument("--force", action="store_true")
    j = sub.add_parser("judge")
    j.add_argument("--judge-cmd", default="claude -p --model claude-opus-5-5 --output-format json --safe-mode --tools '' "
                   "--no-session-persistence --max-budget-usd {budget} --strict-mcp-config "
                   "--settings '{\"enabledPlugins\": {\"vercel@claude-plugins-official\": false, \"marketing@synced\": false}}'",
                   help="any CLI reading the prompt on stdin; {budget} is replaced by --budget")
    j.add_argument("--judge-name", default="judge-claude-opus-5-5")
    j.add_argument("--budget", type=float, default=0.25, help="USD cap per judgement (a chosen ceiling)")
    j.add_argument("--limit", type=int, default=0)
    j.add_argument("--dry-run", action="store_true")
    j.add_argument("--yes", action="store_true")
    sub.add_parser("tally")
    args = ap.parse_args()
    {"make": cmd_make, "judge": cmd_judge, "tally": cmd_tally}[args.cmd](args)


if __name__ == "__main__":
    main()
