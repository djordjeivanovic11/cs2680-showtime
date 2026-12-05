#!/usr/bin/env python3
# needs the author's machine; outputs are committed in data/
"""Tally the numbered fix items in the overnight reviewer reports (films/why-arcade/_review/overnight-2026-11-14/<film>.md).

    python3 -I scripts/review_faults.py

Writes data/review_faults.csv (one row per fix item: film, item number, its bold header, the
keyword categories it matched) and prints the category totals. Categories are keyword matches on the item's bold
header only, so one item can match several categories or none; treat the totals as a rough map of where reviewers
found faults, not a classification a person checked.
"""
import csv
import glob
import os
import re

ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
REV = os.path.join(ROOT, "films", "why-arcade", "_review", "overnight-2026-11-14")
OUT = os.path.join(ROOT, "data", "review_faults.csv")
SKIP = {"STATUS.md", "verify-mp4-clean-blocks.md"}  # not film reports

CATS = {
    "meter_or_live_number": r"\bmeter\b|live number|counter",
    "plate_or_label": r"\blabel|\bplate\b",
    "empty_dark_or_unreadable_shot": r"empty|nothing readable|dark|unreadable|no place",
    "claim_vs_source": r"source|ledger|overreach|misleading|wrong",
    "physical_or_anatomy": r"anatom|clip|hand|physic|depth",
    "voice_timing_overrun": r"ends? (after|past|into)|spill|0\.\d+ s (into|past)|on the (estimate|scratch timing)|has 0\.\d+ s",
    "stale_master": r"master|render and push|stale",
}


def main():
    rows, reports = [], 0
    for f in sorted(glob.glob(os.path.join(REV, "*.md"))):
        name = os.path.basename(f)
        if name in SKIP:
            continue
        reports += 1
        txt = open(f, encoding="utf-8").read()
        verdict = re.search(r"^## Verdict:\s*(.+)$", txt, re.M)
        secs = re.split(r"\n## ", txt)
        fixes = next((s for s in secs if s.lower().startswith(("fixes", "must", "fix"))), "")
        for num, head in re.findall(r"^(\d+)\.\s+\*\*(.+?)\*\*", fixes, re.M):
            cats = [k for k, rx in CATS.items() if re.search(rx, head, re.I)]
            rows.append({"film": name[:-3], "verdict": verdict.group(1).strip() if verdict else "", "item": int(num),
                         "header": head[:200], "categories": ";".join(cats) or "other"})
    with open(OUT, "w", newline="") as fh:
        w = csv.DictWriter(fh, fieldnames=["film", "verdict", "item", "header", "categories"])
        w.writeheader()
        w.writerows(rows)
    tot = {}
    for r in rows:
        for c in r["categories"].split(";"):
            tot[c] = tot.get(c, 0) + 1
    print(f"reports {reports}, fix items {len(rows)} -> {os.path.relpath(OUT, ROOT)}")
    for k, v in sorted(tot.items(), key=lambda x: -x[1]):
        print(f"{v:4d} {k}")


if __name__ == "__main__":
    main()
