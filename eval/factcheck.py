#!/usr/bin/env python3
"""Factual-accuracy check: claim sheets for graders, then the tally. No model is called by this script.

    python3 -I eval/factcheck.py make     # one claim sheet per blind script (+ second-grader copies)
    python3 -I eval/factcheck.py tally    # filled sheets -> scores/factcheck.csv + agreement

The metric behind claims C1-C3 (blog section 3.4): numeric errors per script = numeric claims marked `wrong`
plus numeric claims marked `unsupported`, counted blind against the answer key and primary sources.

`make` writes, under scores/factcheck/:
  sheets/<blind_id>.tsv      one row per on-screen line and per spoken line, numbers pre-listed as a hint
  sheets_g2/<blind_id>.tsv   a blank copy for the second grader, for a random third of scripts (seed 2680)
  reviewer_prompts/<blind_id>.txt   the same task as a prompt for a fresh-context model reviewer (optional; label
                             its sheet `grader = model:<id>` and never pool it with human grades without saying so)
  GRADING.md                 the grader's instructions (also below)

What a grader fills per row:
  claim      Y if the row states a checkable fact (split a row into 5a, 5b... if it holds two claims), else N
  numeric    Y if the claim contains a number (digits or words)
  verdict    supported | unsupported | wrong | n/a
               supported   a primary source (or the answer key) says it
               unsupported no source found in 2 minutes, or the source is not primary and the claim is stated as fact
               wrong       the key or a primary source contradicts it, or a disputed figure is stated as settled
  error_kind wrong-value | wrong-unit | wrong-thing-counted | overstated | unsourced   (blank when supported)
  source     the citation or URL checked
  grader     initials (or model:<id> for the reviewer mode); minutes on this sheet in the first row's `minutes`
"""

import argparse
import csv
import glob
import os
import random
import sys
from collections import Counter, defaultdict

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "lib"))
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import common as C  # noqa: E402
import transcript as T  # noqa: E402

FC = os.path.join(C.SCORES, "factcheck")
COLS = ["blind_id", "item", "beat", "place", "text", "numbers_hint", "claim", "numeric", "verdict", "error_kind",
        "source", "grader", "minutes", "notes"]
VERDICTS = {"supported", "unsupported", "wrong", "n/a"}

GRADING = """# Grading the claim sheets

You get blind scripts (scores/blind/<id>.md) and one sheet per script (sheets/<id>.tsv). You never see which
system wrote a script. Keep the answer key for the question open (it lives outside the repo, see
eval/heldout-questions.md rule 3).

For every row: is it a checkable claim (claim = Y/N)? Does it hold a number (numeric = Y/N)? Then the verdict:

- supported: the answer key or a primary source says it.
- unsupported: you cannot find a primary source in 2 minutes, or only a secondary one while the line states it as
  settled. Error kind `unsourced`.
- wrong: the key or a primary source contradicts it, or a disputed figure is stated as fact. Error kinds:
  wrong-value, wrong-unit, wrong-thing-counted, overstated.
- n/a: not a claim (a question, a reaction, a joke with no fact in it).

Split a row that holds two claims into 5a and 5b. Write the source you checked. Put your minutes for the whole
sheet in the first row. Do not discuss scripts with the other grader until both sheets are in.
"""

REVIEWER = """You are checking the facts in a short video script. You do not know who wrote it.

Question the script answers: {question}

Answer key for this question (from primary sources, written before any script existed):
<<< paste the answer key file here; it is kept outside the repository >>>

Below is a tab-separated sheet, one row per on-screen line or spoken line. For every row fill the columns claim
(Y/N), numeric (Y/N), verdict (supported | unsupported | wrong | n/a), error_kind (wrong-value | wrong-unit |
wrong-thing-counted | overstated | unsourced, blank if supported), source (the primary source you relied on), and
grader = model:<your model id>. Use only the answer key and sources you can name; if you cannot name a primary
source for a claim, mark it unsupported. A disputed figure stated as settled is wrong (overstated). Return only the
completed sheet, same columns, same order.

{sheet}
"""


def sheet_rows(t, bid):
    rows = []
    n = 0
    for bi, b in enumerate(t["beats"], 1):
        plate = " / ".join(T.clean(p) for p in b.get("plate", []) if T.clean(p))  # one beat's plate lines = one row
        items = [("plate", plate)] if plate else []
        if T.clean(b.get("say")):
            items.append(("say", T.clean(b.get("say"))))
        for place, text in items:
            n += 1
            dg, wd = C.numbers_in(text)
            rows.append({"blind_id": bid, "item": n, "beat": bi, "place": place, "text": text,
                         "numbers_hint": " ".join(dg + wd)})
    return rows


def write_tsv(path, rows):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=COLS, delimiter="\t", extrasaction="ignore")
        w.writeheader()
        for r in rows:
            w.writerow(r)


def read_tsv(path):
    with open(path, newline="", encoding="utf-8") as f:
        return list(csv.DictReader(f, delimiter="\t"))


def cmd_make(args):
    key = C.read_csv(T.KEY)
    if not key:
        raise SystemExit("no blind key; run transcript.py first")
    ts = {os.path.basename(rd): C.load_json(os.path.join(rd, "transcript.json")) for rd in C.run_dirs()}
    ids = sorted(k["blind_id"] for k in key)
    g2 = set(random.Random(C.SEED).sample(ids, max(1, round(len(ids) * args.second_share)))) if ids else set()
    for k in key:
        t = ts.get(k["run_id"])
        if not t:
            continue
        rows = sheet_rows(t, k["blind_id"])
        p = os.path.join(FC, "sheets", f"{k['blind_id']}.tsv")
        stale = os.path.exists(p) and len(open(p, encoding="utf-8").read().splitlines()) < 2  # made mid-run, no rows
        if os.path.exists(p) and not args.force and not stale:
            print(f"keep {C.rel(p)} (exists; --force to overwrite)")
        else:
            write_tsv(p, rows)
        if k["blind_id"] in g2:
            write_tsv(os.path.join(FC, "sheets_g2", f"{k['blind_id']}.tsv"), rows)
        sheet = open(p, encoding="utf-8").read()
        os.makedirs(os.path.join(FC, "reviewer_prompts"), exist_ok=True)
        open(os.path.join(FC, "reviewer_prompts", f"{k['blind_id']}.txt"), "w").write(
            REVIEWER.format(question=t["question"], sheet=sheet))
    open(os.path.join(FC, "GRADING.md"), "w").write(GRADING)
    print(f"{len(key)} sheets in {os.path.join(FC, 'sheets')}; second-grader copies: {len(g2)}; "
          f"reviewer prompts: {os.path.join(FC, 'reviewer_prompts')}")


def kappa(pairs):
    if not pairs:
        return None, None
    agree = sum(a == b for a, b in pairs) / len(pairs)
    ca, cb = Counter(a for a, _ in pairs), Counter(b for _, b in pairs)
    pe = sum(ca[k] * cb[k] for k in set(ca) | set(cb)) / (len(pairs) ** 2)
    return round(agree, 3), (round((agree - pe) / (1 - pe), 3) if pe < 1 else None)


def tally_sheet(rows):
    out = Counter()
    graded = [r for r in rows if (r.get("verdict") or "").strip()]
    out["rows"] = len(rows)
    out["rows_graded"] = len(graded)
    for r in graded:
        v = r["verdict"].strip().lower()
        if v not in VERDICTS:
            out["bad_verdict"] += 1
            continue
        if (r.get("claim") or "").strip().upper() != "Y" or v == "n/a":
            continue
        num = (r.get("numeric") or "").strip().upper() == "Y"
        out["claims"] += 1
        out[v] += 1
        if num:
            out["numeric_claims"] += 1
            out[f"numeric_{v}"] += 1
            if v in ("wrong", "unsupported"):
                out["numeric_errors"] += 1
                out[f"numeric_errors_{r.get('place', '')}"] += 1
                if (r.get("error_kind") or "").strip():
                    out[f"kind_{r['error_kind'].strip()}"] += 1
    grader = next((r.get("grader") for r in rows if (r.get("grader") or "").strip()), "")
    minutes = next((r.get("minutes") for r in rows if (r.get("minutes") or "").strip()), "")
    return out, grader, minutes


def cmd_tally(args):
    key = {k["blind_id"]: k for k in C.read_csv(T.KEY)}
    res, agreement_pairs = [], defaultdict(list)
    fields = ["claims", "supported", "unsupported", "wrong", "numeric_claims", "numeric_supported", "numeric_unsupported",
              "numeric_wrong", "numeric_errors", "numeric_errors_plate", "numeric_errors_say", "kind_wrong-value",
              "kind_wrong-unit", "kind_wrong-thing-counted", "kind_overstated", "kind_unsourced", "rows", "rows_graded",
              "bad_verdict"]
    for which in ("sheets", "sheets_g2", "sheets_model"):  # sheets_model: factcheck_model.py, slot "model", never pooled
        for p in sorted(glob.glob(os.path.join(FC, which, "*.tsv"))):
            bid = os.path.basename(p)[:-4]
            rows = read_tsv(p)
            c, grader, minutes = tally_sheet(rows)
            if not c["rows_graded"]:
                continue
            k = key.get(bid, {})
            rec = {"blind_id": bid, "run_id": k.get("run_id", ""), "arm": k.get("arm", ""), "qid": k.get("qid", ""),
                   "trial": k.get("trial", ""), "grader_slot": {"sheets": "g1", "sheets_g2": "g2"}.get(which, "model"), "grader": grader,
                   "grader_type": "model" if grader.startswith("model:") else "human", "minutes": minutes,
                   "complete": "yes" if c["rows_graded"] == c["rows"] else "no"}
            rec.update({f: c.get(f, 0) for f in fields})
            res.append(rec)
            if which == "sheets_g2":
                g1 = os.path.join(FC, "sheets", f"{bid}.tsv")
                if os.path.exists(g1):
                    a = {r["item"]: r["verdict"].strip().lower() for r in read_tsv(g1) if (r.get("verdict") or "").strip()}
                    for r in rows:
                        if r["item"] in a and (r.get("verdict") or "").strip():
                            agreement_pairs["verdict"].append((a[r["item"]], r["verdict"].strip().lower()))
    cols = ["blind_id", "run_id", "arm", "qid", "trial", "grader_slot", "grader", "grader_type", "minutes", "complete"] + fields
    C.write_csv(os.path.join(C.SCORES, "factcheck.csv"), res, cols)
    agree, k = kappa(agreement_pairs["verdict"])
    C.write_csv(os.path.join(C.SCORES, "factcheck_agreement.csv"),
                [{"field": "verdict", "items_double_graded": len(agreement_pairs["verdict"]), "percent_agreement": agree,
                  "cohen_kappa": k}], ["field", "items_double_graded", "percent_agreement", "cohen_kappa"])
    print(f"{len(res)} graded sheets -> scores/factcheck.csv; double-graded items: {len(agreement_pairs['verdict'])}, "
          f"agreement {agree}, kappa {k}")


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = ap.add_subparsers(dest="cmd", required=True)
    m = sub.add_parser("make")
    m.add_argument("--second-share", type=float, default=1 / 3)
    m.add_argument("--force", action="store_true")
    sub.add_parser("tally")
    args = ap.parse_args()
    {"make": cmd_make, "tally": cmd_tally}[args.cmd](args)


if __name__ == "__main__":
    main()
