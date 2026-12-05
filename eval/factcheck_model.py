#!/usr/bin/env python3
# needs the author's machine and the private studio repository (not included); results are committed in eval/ablation/ (answer keys are withheld)
"""Model fact-checker: fills each blind claim sheet with a fresh-context model reviewer, labelled, never pooled.

    python3 -I eval/factcheck_model.py --dry-run          # which sheets, which keys, cost ceiling
    python3 -I eval/factcheck_model.py --yes              # run (uses Claude usage)
    python3 -I eval/factcheck.py tally                    # picks up sheets_model/ as slot "model"
    python3 -I eval/compare.py --grader model             # the same test on model grades, labelled

Input: scores/factcheck/reviewer_prompts/<blind_id>.txt (from `factcheck.py make`) and one answer key per question,
<keys-dir>/<qid>*.md (default ~/cs2680-private/answer-keys, outside every worktree). A sheet whose key is missing is
skipped and listed: the reviewer is never run without the key.

Each review is one `claude -p` in an empty folder with --safe-mode, user plugins off, no MCP servers, web search and
fetch only (so it can check primary sources), no session persistence and a per-review budget cap. The reviewer sees
the question, the key and the blind sheet; never the arm, the run, the run's own ledger or the other scripts.
Output: scores/factcheck/sheets_model/<blind_id>.tsv (grader = model:<id>) and scores/factcheck/model_runs.csv.
Limits to report: the reviewer is the same model family as the systems under test, and one reviewer per sheet.
"""

import argparse
import csv
import io
import json
import os
import subprocess
import sys
import time

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "lib"))
sys.path.insert(0, HERE)
import common as C  # noqa: E402
import run_ablation as R  # noqa: E402
import transcript as T  # noqa: E402

FC = os.path.join(C.SCORES, "factcheck")
OUT = os.path.join(FC, "sheets_model")
LOG = os.path.join(FC, "model_runs.csv")
PLACEHOLDER = "<<< paste the answer key file here; it is kept outside the repository >>>"
LOG_COLS = ["blind_id", "qid", "model", "start_utc", "wall_s", "exit_code", "total_cost_usd", "rows_expected",
            "rows_returned", "status"]
SHEET_COLS = ["blind_id", "item", "beat", "place", "text", "numbers_hint", "claim", "numeric", "verdict", "error_kind",
              "source", "grader", "minutes", "notes"]
TAIL = ("\n\nReturn the completed sheet as tab-separated text inside one ```tsv code block: the header line, then "
        "every row in the same order, every column present (empty cells stay empty, tabs kept). Do not change the "
        "blind_id, item, beat, place, text or numbers_hint cells. Put the primary source (title or URL) in `source` "
        "and a short reason in `notes` for every unsupported or wrong verdict.")


def find_key(keys_dir, qid):
    if not os.path.isdir(keys_dir):
        return None
    for n in sorted(os.listdir(keys_dir)):
        if n.upper().startswith(qid) and n.endswith((".md", ".txt")):
            return os.path.join(keys_dir, n)
    return None


def parse_sheet(text, bid):
    body = text
    if "```" in text:
        parts = text.split("```")
        blocks = [parts[i] for i in range(1, len(parts), 2)]
        body = max(blocks, key=lambda b: b.count("\t")) if blocks else text
        if body.startswith(("tsv", "text")):
            body = body.split("\n", 1)[1] if "\n" in body else ""
    lines = [ln for ln in body.splitlines() if ln.strip()]
    start = next((i for i, ln in enumerate(lines) if ln.startswith("blind_id\t")), None)
    if start is None:
        return []
    rows = list(csv.DictReader(io.StringIO("\n".join(lines[start:])), delimiter="\t"))
    return [r for r in rows if (r.get("blind_id") or "").strip() == bid]


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--keys-dir", default="~/cs2680-private/answer-keys")
    ap.add_argument("--model", default=R.DEFAULT_MODEL)
    ap.add_argument("--effort", default="high")
    ap.add_argument("--budget", type=float, default=1.50, help="USD cap per review")
    ap.add_argument("--timeout-min", type=int, default=20)
    ap.add_argument("--only", default="", help="comma list of blind ids")
    ap.add_argument("--rerun", action="store_true")
    ap.add_argument("--dry-run", action="store_true")
    ap.add_argument("--yes", action="store_true")
    args = ap.parse_args()
    keys_dir = os.path.expanduser(args.keys_dir)

    blind = {k["blind_id"]: k for k in C.read_csv(T.KEY)}
    finished = {r["run_id"] for r in C.read_csv(R.RUNS_CSV) if r.get("output_found") == "yes"}
    todo, missing = [], []
    for bid, k in sorted(blind.items()):
        if args.only and bid not in args.only.split(","):
            continue
        if k.get("run_id") not in finished:  # a run still in progress (or without output) is not graded
            continue
        sp = os.path.join(FC, "sheets", f"{bid}.tsv")
        if not os.path.exists(sp) or len(open(sp, encoding="utf-8").read().splitlines()) < 2:
            continue
        pp = os.path.join(FC, "reviewer_prompts", f"{bid}.txt")
        if not os.path.exists(pp):
            continue
        if os.path.exists(os.path.join(OUT, f"{bid}.tsv")) and not args.rerun:
            continue
        key = find_key(keys_dir, k["qid"])
        (todo if key else missing).append((bid, k["qid"], pp, key))
    print(f"{len(todo)} sheets to review; {len(missing)} skipped for a missing key in {keys_dir}"
          + (f" ({', '.join(sorted({m[1] for m in missing}))})" if missing else ""))
    print(f"model {args.model} · effort {args.effort} · cap ${args.budget:.2f} a review · ceiling ${len(todo) * args.budget:.2f}")
    if args.dry_run or not todo:
        return
    if not args.yes:
        raise SystemExit("real reviews use Claude usage: add --yes after reading the dry run")

    os.makedirs(OUT, exist_ok=True)
    work = os.path.join(os.path.expanduser(R.DEFAULT_WORKTREE_ROOT if hasattr(R, "DEFAULT_WORKTREE_ROOT")
                                           else "~/cs2680-worktrees"), "_factcheck")
    os.makedirs(work, exist_ok=True)
    new_log = not os.path.exists(LOG)
    for i, (bid, qid, pp, key) in enumerate(todo, 1):
        sheet = open(pp, encoding="utf-8").read()
        prompt = sheet.replace(PLACEHOLDER, open(key, encoding="utf-8").read().strip()) + TAIL
        expected = [r for r in csv.DictReader(open(os.path.join(FC, "sheets", f"{bid}.tsv"), encoding="utf-8"),
                                              delimiter="\t")]
        cmd = ["claude", "-p", prompt, "--model", args.model, "--effort", args.effort, "--output-format", "json",
               "--no-session-persistence", "--max-budget-usd", f"{args.budget:.2f}", "--permission-prompts", "none",
               "--settings", R.user_plugins_off(), "--strict-mcp-config", "--safe-mode",
               "--tools", ",".join(R.WEB_TOOLS), "--permission-mode", "dontAsk", "--allowedTools", *R.WEB_TOOLS]
        t0, start = time.time(), time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())
        rec = {"blind_id": bid, "qid": qid, "model": args.model, "start_utc": start, "rows_expected": len(expected)}
        try:
            p = subprocess.run(cmd, cwd=work, env=R.child_env(), capture_output=True, text=True,
                               timeout=args.timeout_min * 60)
            rec["exit_code"] = p.returncode
            res = json.loads(p.stdout) if p.stdout.strip().startswith("{") else {}
            rec["total_cost_usd"] = res.get("total_cost_usd", "")
            rows = parse_sheet(res.get("result", "") or "", bid)
        except subprocess.TimeoutExpired:
            rec["exit_code"], rows = "timeout", []
        rec["wall_s"] = round(time.time() - t0, 1)
        rec["rows_returned"] = len(rows)
        by_item = {(r.get("item") or "").strip(): r for r in rows}
        if expected and all(e["item"] in by_item for e in expected):
            out = []
            for e in expected:
                r = by_item[e["item"]]
                o = {c: e.get(c, "") for c in SHEET_COLS[:6]}
                o.update({c: (r.get(c) or "").strip() for c in SHEET_COLS[6:]})
                o["grader"] = f"model:{args.model}"
                out.append(o)
            out[0]["minutes"] = round(rec["wall_s"] / 60, 1)
            with open(os.path.join(OUT, f"{bid}.tsv"), "w", newline="", encoding="utf-8") as f:
                w = csv.DictWriter(f, SHEET_COLS, delimiter="\t", extrasaction="ignore")
                w.writeheader()
                w.writerows(out)
            rec["status"] = "ok"
        else:
            rec["status"] = "unparsed"
            open(os.path.join(OUT, f"{bid}.raw.txt"), "w").write(p.stdout if rec["exit_code"] != "timeout" else "")
        with open(LOG, "a", newline="") as f:
            w = csv.DictWriter(f, LOG_COLS, extrasaction="ignore")
            if new_log:
                w.writeheader()
                new_log = False
            w.writerow(rec)
        print(f"[{i}/{len(todo)}] {bid} {qid} · {rec['status']} · {rec['wall_s']} s · ${rec.get('total_cost_usd', '')}")


if __name__ == "__main__":
    main()
