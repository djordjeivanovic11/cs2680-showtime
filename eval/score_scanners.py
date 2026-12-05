#!/usr/bin/env python3
# needs the author's machine and the private studio repository (not included); results are committed in eval/ablation/
"""Run the free local scanners on every run's output. No model calls, no renders, nothing written inside films/.

    python3 -I eval/transcript.py         # first: transcripts
    python3 -I eval/score_scanners.py     # then: scores/scanners.csv and scores/scanner_summary.csv
    python3 -I eval/score_scanners.py --no-worktree   # skip policy_check and beatsheet --check

Two kinds of scan:
  same for every arm (on the normalised transcript, so arm alone is scored too):
    tells_plates_norm   tells.py on a generated short.js that holds only the plates
    tells_spoken_norm   tells.py on the spoken lines, one per line
    numbers_own_source  every digit number in plates and lines, and whether it appears in the run's own ledger or
                        source list (a crude, free proxy; never the headline: a number can appear in the ledger and
                        still be wrong, and the human fact check decides)
  repo arms only, on the agent's own short.js (arm alone gets n/a):
    creative_check, character_check  (group "hook": the Full arm's edit hooks ran these while it wrote)
    tells_plates                     (group "hook")
    policy_check, beatsheet_check    (group "other"; run inside a scoring worktree at the frozen commit, where the
                                      film is copied in and removed after; never in the main checkout)

Goodhart split (blog section 3.4): scanners the Full arm saw while writing are group "hook"; the rest "other".
Flags are reported by group and are never the headline.

A scanner that skips a file ("no beats yet", "no spoken lines yet") is recorded as status skipped-unreadable with one
ERROR, so an output the scanner cannot read never scores clean ("fix before scoring").
"""

import argparse
import json
import os
import re
import shutil
import subprocess
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "lib"))
import common as C  # noqa: E402

NORM = os.path.join(C.SCORES, "norm")
OUT = os.path.join(C.SCORES, "scanners.csv")
SUMMARY = os.path.join(C.SCORES, "scanner_summary.csv")
TODAY = "2026-12-03"
COLS = ["run_id", "arm", "qid", "trial", "scanner", "group", "status", "exit", "n_error", "n_warn", "n_block",
        "rules", "detail", "raw"]
GROUP = {"tells_plates": "hook", "creative_check": "hook", "character_check": "hook", "tells_plates_norm": "norm",
         "tells_spoken_norm": "norm", "numbers_own_source": "norm", "policy_check": "other", "beatsheet_check": "other"}
LINE_LEVEL = re.compile(r"^\s*-\s*(ERROR|WARN|BLOCK|INFO|NOTE)\s+([A-Z][A-Z0-9-]+)")  # same as scripts/harvest.py


def run(cmd, cwd=None, timeout=300):
    try:
        p = subprocess.run(cmd, cwd=cwd or C.ROOT, capture_output=True, text=True, timeout=timeout)
        return p.returncode, (p.stdout or "") + (("\n[stderr]\n" + p.stderr) if (p.stderr or "").strip() else "")
    except subprocess.TimeoutExpired:
        return -9, f"[timeout after {timeout}s]"


def save(rid, name, text):
    d = os.path.join(NORM, rid)
    os.makedirs(d, exist_ok=True)
    p = os.path.join(d, f"{name}.txt")
    open(p, "w").write(text)
    return os.path.relpath(p, C.ABLATION)


def tells_json(path):
    code, out = run(["python3", "-I", os.path.join(C.ROOT, "skills/human-voice/scripts/tells.py"), path, "--json"])
    try:
        j = json.loads(out.split("\n[stderr]")[0])
    except Exception:
        return code, out, None
    c = {"ERROR": 0, "WARN": 0, "BLOCK": 0, "INFO": 0}
    rules = []
    for i in j.get("issues", []):
        c[i.get("level", "INFO")] = c.get(i.get("level", "INFO"), 0) + 1
        rules.append(re.sub(r"[^A-Za-z0-9]+", "-", str(i.get("rule", "")))[:40].strip("-"))
    return code, out, (c, rules)


def levels(text):
    c = {"ERROR": 0, "WARN": 0, "BLOCK": 0, "INFO": 0}
    rules = []
    for l in text.splitlines():
        m = LINE_LEVEL.match(l)
        if m:
            lvl = "INFO" if m.group(1) == "NOTE" else m.group(1)
            c[lvl] += 1
            if m.group(2):
                rules.append(m.group(2))
    return c, rules


def row(t, scanner, status, code, c, rules, detail, raw):
    c = c or {}
    return {"run_id": t["run_id"], "arm": t["arm"], "qid": t["qid"], "trial": t["trial"], "scanner": scanner,
            "group": GROUP[scanner], "status": status, "exit": code, "n_error": c.get("ERROR", 0),
            "n_warn": c.get("WARN", 0), "n_block": c.get("BLOCK", 0), "rules": ";".join(sorted(set(rules or []))),
            "detail": detail, "raw": raw}


def norm_scans(t):
    rows = []
    d = os.path.join(NORM, t["run_id"])
    os.makedirs(d, exist_ok=True)
    js = "export const BEATS = [\n" + "".join(
        f'  {{ id: "b{i}", plate: {json.dumps([p for p in b.get("plate", [])], ensure_ascii=False)} }},\n'
        for i, b in enumerate(t["beats"], 1)) + "];\nexport default { beats: BEATS };\n"
    open(os.path.join(d, "short.js"), "w").write(js)
    says = [b.get("say", "").replace("*", "").strip() for b in t["beats"] if b.get("say", "").strip()]
    open(os.path.join(d, "say_lines.txt"), "w").write("\n".join(says) + "\n")
    if not t["beats"]:
        for s in ("tells_plates_norm", "tells_spoken_norm"):
            rows.append(row(t, s, "skipped-unreadable", "", {"ERROR": 1}, ["NO-OUTPUT"], "no beats", ""))
    else:
        for s, path in (("tells_plates_norm", os.path.join(d, "short.js")), ("tells_spoken_norm", os.path.join(d, "say_lines.txt"))):
            if s == "tells_spoken_norm" and not says:
                rows.append(row(t, s, "skipped-unreadable", "", {"ERROR": 1}, ["NO-SPOKEN-LINES"], "", ""))
                continue
            code, out, parsed = tells_json(path)
            raw = save(t["run_id"], s, out)
            if parsed:
                rows.append(row(t, s, "ran", code, parsed[0], parsed[1], f"lines={len(says)}" if "spoken" in s else "", raw))
            else:
                rows.append(row(t, s, "parse-failed", code, {"ERROR": 1}, ["PARSE-FAILED"], "", raw))
    # numbers vs the run's own sources
    own = re.sub(r"[,\s]", "", (t.get("own_sources") or "").replace("*", ""))
    nums, words = [], []
    for b in t["beats"]:
        for text in list(b.get("plate", [])) + [b.get("say", "")]:
            dg, wd = C.numbers_in(text)
            nums += dg
            words += wd
    found = [n for n in nums if n in own]
    rows.append(row(t, "numbers_own_source", "ran", "", {"WARN": len(nums) - len(found)}, [],
                    f"digit_numbers={len(nums)};in_own_sources={len(found)};number_words={len(words)};"
                    f"own_sources_chars={len(t.get('own_sources') or '')}", ""))
    return rows


def repo_scans(t, scoring_wt):
    rows = []
    film = os.path.join(C.RUNS, t["run_id"], "output", "film")
    sj = os.path.join(film, "short.js")
    if not os.path.exists(sj):
        for s in ("tells_plates", "creative_check", "character_check", "policy_check", "beatsheet_check"):
            rows.append(row(t, s, "skipped-unreadable", "", {"ERROR": 1}, ["NO-SHORT-JS"], "", ""))
        return rows
    code, out, parsed = tells_json(sj)
    raw = save(t["run_id"], "tells_plates", out)
    rows.append(row(t, "tells_plates", "ran" if parsed else "parse-failed", code, parsed[0] if parsed else {"ERROR": 1},
                    parsed[1] if parsed else ["PARSE-FAILED"], "", raw))
    for s, script in (("creative_check", "skills/creativity/scripts/creative_check.py"),
                      ("character_check", "skills/character/scripts/character_check.py")):
        code, out = run(["python3", "-I", os.path.join(C.ROOT, script), sj])
        raw = save(t["run_id"], s, out)
        c, rules = levels(out)
        if "no beats yet" in out or "no spoken lines yet" in out:
            rows.append(row(t, s, "skipped-unreadable", code, {"ERROR": 1}, ["SKIPPED-UNREADABLE"], "", raw))
        else:
            rows.append(row(t, s, "ran", code, c, rules, "", raw))
    if not scoring_wt:
        for s in ("policy_check", "beatsheet_check"):
            rows.append(row(t, s, "not-run", "", {}, [], "--no-worktree", ""))
        return rows
    dest = os.path.join(scoring_wt, "films", "why-arcade", t["run_id"].lower())
    shutil.rmtree(dest, ignore_errors=True)
    shutil.copytree(film, dest)
    try:
        code, out = run(["python3", "-I", "skills/platform-policy/scripts/policy_check.py", os.path.relpath(dest, scoring_wt),
                         "--json", "--no-write", "--today", TODAY], cwd=scoring_wt)
        raw = save(t["run_id"], "policy_check", out)
        try:
            j = json.loads(out.split("\n[stderr]")[0])
            c = {"ERROR": 0, "WARN": 0, "BLOCK": 0, "INFO": 0}
            rules = []
            for i in j.get("items", []):
                c[i["level"]] = c.get(i["level"], 0) + 1
                if i["level"] != "INFO":
                    rules.append(i.get("rule", "-"))
            rows.append(row(t, "policy_check", "ran", code, c, rules, f"verdict={j.get('verdict')}", raw))
        except Exception:
            rows.append(row(t, "policy_check", "parse-failed", code, {"ERROR": 1}, ["PARSE-FAILED"], "", raw))
        code, out = run(["node", "toolkits/pixel-space/tools/beatsheet.mjs", os.path.relpath(dest, scoring_wt), "--check"],
                        cwd=scoring_wt, timeout=120)
        raw = save(t["run_id"], "beatsheet_check", out)
        probs = [l for l in out.split("## Problems", 1)[1].splitlines() if l.startswith("- ")] if "## Problems" in out else []
        m = re.search(r"(\d+) beats · ([\d.]+) s", out)
        if m:
            rows.append(row(t, "beatsheet_check", "ran", code, {"ERROR": len(probs)}, [], f"plan_beats={m.group(1)};"
                            f"plan_duration_s={m.group(2)}", raw))
        else:
            rows.append(row(t, "beatsheet_check", "failed", code, {"ERROR": 1}, ["PLAN-FAILED"], "", raw))
    finally:
        shutil.rmtree(dest, ignore_errors=True)
    return rows


def scoring_worktree(root):
    path = os.path.join(os.path.expanduser(root), "_scoring")
    if not os.path.isdir(path):
        p = subprocess.run(["git", "-C", C.ROOT, "worktree", "add", "--detach", path, C.FROZEN_COMMIT],
                           capture_output=True, text=True)
        if p.returncode:
            raise SystemExit(f"could not make the scoring worktree: {p.stderr.strip()}")
        nm = os.path.join(C.ROOT, "node_modules")
        if os.path.isdir(nm):
            os.symlink(nm, os.path.join(path, "node_modules"))
    return path


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--no-worktree", action="store_true", help="skip policy_check and beatsheet --check")
    ap.add_argument("--worktree-root", default="~/cs2680-worktrees")
    args = ap.parse_args()
    ts = [C.load_json(os.path.join(rd, "transcript.json")) for rd in C.run_dirs()]
    ts = [t for t in ts if t]
    if not ts:
        raise SystemExit(f"no transcripts under {C.RUNS}; run transcript.py first (or there are no runs yet)")
    wt = None
    if not args.no_worktree and any(t["arm"] != "alone" for t in ts):
        wt = scoring_worktree(args.worktree_root)
    rows = []
    for t in ts:
        rows += norm_scans(t)
        if t["arm"] != "alone":
            rows += repo_scans(t, wt)
        print(f"{t['run_id']:18s} scanned")
    C.write_csv(OUT, rows, COLS)
    # per run, flags summed by group
    summ = {}
    for r in rows:
        s = summ.setdefault(r["run_id"], {"run_id": r["run_id"], "arm": r["arm"], "qid": r["qid"], "trial": r["trial"]})
        if r["scanner"] == "numbers_own_source":
            kv = dict(x.split("=") for x in r["detail"].split(";"))
            s["digit_numbers"] = kv["digit_numbers"]
            s["numbers_in_own_sources"] = kv["in_own_sources"]
            continue
        g = r["group"]
        for k in ("n_error", "n_warn", "n_block"):
            s[f"{g}_{k[2:]}"] = s.get(f"{g}_{k[2:]}", 0) + int(r[k] or 0)
        s[f"{g}_skipped"] = s.get(f"{g}_skipped", 0) + (r["status"] == "skipped-unreadable")
    cols = ["run_id", "arm", "qid", "trial", "digit_numbers", "numbers_in_own_sources"] + [
        f"{g}_{k}" for g in ("norm", "hook", "other") for k in ("error", "warn", "block", "skipped")]
    C.write_csv(SUMMARY, sorted(summ.values(), key=lambda r: r["run_id"]), cols)
    print(f"{len(rows)} scanner rows -> {OUT}\nper-run summary -> {SUMMARY}")


if __name__ == "__main__":
    main()
