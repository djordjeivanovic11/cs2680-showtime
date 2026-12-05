#!/usr/bin/env python3
# needs the author's machine; outputs are committed in data/
"""Does each film's on-screen number appear in its research ledger?

    python3 -I scripts/number_ledger.py

For every film folder with a short.js and a finished MP4 (data/films.csv, mp4_count > 0), reads the plate shown
when the number lands (via dump_number.mjs, which imports short.js and renders nothing) and looks for that number
in research/ledger.md. Writes data/number_ledger.csv (one row per film) and prints the totals.

How the film's number is picked (a heuristic, not a person's reading):
  1. the numeric tokens on the plate of the meter's payoff beat (`meter.payoffAt`), starred tokens first;
  2. if there is no payoff beat: starred numeric plate tokens that equal a meter target value, the largest one;
  3. otherwise: no number found.
A match is the same digits in the ledger, allowing thousands separators (comma, space, thin space) or none, and
not inside a longer number. Numbers of one or two digits with no decimal point ("short") match almost any ledger, so the CSV marks them and
the totals are also given without them. A match only says the string is in the ledger file, not that the ledger row supports it
(a person checks that); a miss can be a rounding or unit change the ledger states in words.
"""
import csv
import json
import re
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
C = ROOT
FILMS = ROOT / "films" / "why-arcade"
NUM = re.compile(r"\d[\d,]*(?:\.\d+)?")
STAR = re.compile(r"\*([^*]+)\*")


def nums(text):
    out = []
    for t in NUM.findall(text):
        t = t.rstrip(",")
        digits = t.replace(",", "")
        if digits:
            out.append(digits)
    return out


def pick(d):
    plates = d.get("payoff_plates") or []
    if plates:
        starred = [n for p in plates for s in STAR.findall(p) for n in nums(s)]
        plain = [n for p in plates for n in nums(p)]
        if starred or plain:
            return (starred or plain)[0], "payoff plate"
    tos = {float(x) for x in d.get("meter_tos") or []}
    cand = [n for p in d.get("all_plates") or [] for s in STAR.findall(p) for n in nums(s) if float(n) in tos]
    if cand:
        return max(cand, key=float), "starred plate equal to a meter target"
    return None, "none"


def in_ledger(n, text):
    ip, _, dp = n.partition(".")
    groups = []
    while len(ip) > 3:
        groups.insert(0, ip[-3:])
        ip = ip[:-3]
    groups.insert(0, ip)
    body = r"[,\s  ]?".join(groups) + (r"\." + dp if dp else "")
    return re.search(r"(?<![\d.,])" + body + r"(?![\d]|[.,]\d)", text) is not None


def main():
    films = {r["slug"]: r for r in csv.DictReader(open(C / "data" / "films.csv", newline=""))}
    rows = []
    for slug, r in sorted(films.items()):
        if r["mp4_count"] in ("", "0"):
            continue
        out = subprocess.run(["node", str(C / "scripts" / "dump_number.mjs"), str(FILMS / slug)],
                             capture_output=True, text=True, cwd=ROOT).stdout.strip()
        d = json.loads(out.splitlines()[-1]) if out else {"ok": False}
        n, how = pick(d) if d.get("ok") else (None, "short.js did not import")
        led = FILMS / slug / "research" / "ledger.md"
        text = led.read_text(errors="replace") if led.exists() else ""
        status = "no number found" if n is None else ("in ledger" if in_ledger(n, text) else "not in ledger")
        short = int(n is not None and "." not in n and len(n) <= 2)
        rows.append([slug, n or "", how, "; ".join(d.get("payoff_plates") or []), int(led.exists()), short, status])
    with open(C / "data" / "number_ledger.csv", "w", newline="") as fh:
        w = csv.writer(fh)
        w.writerow(["slug", "number", "picked_by", "payoff_plate", "has_ledger", "short_number", "status"])
        w.writerows(rows)
    tot = {}
    for x in rows:
        tot[x[-1]] = tot.get(x[-1], 0) + 1
    print(f"films {len(rows)}:", json.dumps(tot))
    long_ = [x for x in rows if x[1] and not x[5]]
    print(f"numbers with 3+ digits or a decimal: {len(long_)}, in ledger {sum(1 for x in long_ if x[-1] == 'in ledger')}")
    for x in rows:
        if x[-1] != "in ledger":
            print(" ", x[-1], "|", x[0], "|", x[1], "|", x[3])


if __name__ == "__main__":
    main()
