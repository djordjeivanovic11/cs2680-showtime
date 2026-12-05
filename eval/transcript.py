#!/usr/bin/env python3
"""Normalise every run's output into one transcript shape, and write the blind copies graders see.

    python3 -I eval/transcript.py            # all runs under eval/ablation/runs/

For each run: runs/<run_id>/transcript.json = {run_id, arm, qid, trial, question, title, beats: [{plate: [...],
say, picture}], own_sources: text of the run's ledger or source list, read_from}. Repo arms are read from beats.json
(written by the runner inside the worktree), else by importing the copied short.js, else by a regex read; arm alone
from output/answer.json.

Blind copies: scores/blind/<blind_id>.md holds only the question, then per beat the on-screen words, the spoken line
and the picture description. Stripped: CHOICES, CHARACTER, OPENINGS, comments, file names, `*` music-hit marks,
ledger row tags such as (L18) or "L2, L3". The key from blind_id to run is scores/blind_key.csv: graders never get it.
"""

import json
import os
import re
import subprocess
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "lib"))
import common as C  # noqa: E402

BLIND = os.path.join(C.SCORES, "blind")
KEY = os.path.join(C.SCORES, "blind_key.csv")
LREF = re.compile(r"\(\s*(?:L\d+[a-z]?(?:\s*[,/;-]\s*|\s+))*L\d+[a-z]?[^)]*\)|\bL\d+[a-z]?\b|\brow \d+\b")


def regex_beats(src):
    beats = []
    for m in re.finditer(r"\{\s*id:\s*\"(b\w+)\"(.*?)\}\s*,?\s*\n", src, re.S):
        body = m.group(2)
        pl = re.search(r"plate:\s*\[(.*?)\]", body, re.S)
        plates = re.findall(r"\"((?:[^\"\\]|\\.)*)\"", pl.group(1)) if pl else []
        say = re.search(r"say:\s*\"((?:[^\"\\]|\\.)*)\"", body)
        scene = re.search(r"scene:\s*\"((?:[^\"\\]|\\.)*)\"", body)
        beats.append({"id": m.group(1), "plate": plates, "say": say.group(1) if say else "",
                      "picture": scene.group(1) if scene else ""})
    return beats


def read_repo_run(rd):
    film = os.path.join(rd, "output", "film")
    j = C.load_json(os.path.join(rd, "beats.json"))
    if j and j.get("ok"):
        return j.get("title"), j["beats"], "beats.json"
    sj = os.path.join(film, "short.js")
    if not os.path.exists(sj):
        return None, [], "missing short.js"
    try:
        out = subprocess.run(["node", os.path.join(C.EVAL, "lib", "dump_beats.mjs"), film], capture_output=True,
                             text=True, timeout=60).stdout
        j = json.loads(out.strip().splitlines()[0])
        if j.get("ok"):
            return j.get("title"), j["beats"], "import of copied short.js"
    except Exception:
        pass
    return None, regex_beats(open(sj, encoding="utf-8").read()), "regex read of short.js"


def read_alone_run(rd):
    a = C.load_json(os.path.join(rd, "output", "answer.json"))
    if not isinstance(a, dict) or not isinstance(a.get("beats"), list):
        return None, [], "missing or unparsed answer.json", ""
    beats = []
    for i, b in enumerate(a["beats"], 1):
        pl = b.get("plate", [])
        beats.append({"id": f"b{i}", "plate": pl if isinstance(pl, list) else [str(pl)], "say": str(b.get("say", "")),
                      "picture": str(b.get("picture", ""))})
    src = "\n".join(f"- {s.get('claim', '')}: {s.get('source', '')}" for s in a.get("sources", []) if isinstance(s, dict))
    return a.get("title"), beats, "answer.json", src


def run_meta(rd):
    rid = os.path.basename(rd)
    m = re.fullmatch(r"([a-z]+)-(H\d\d)-t(\d+)", rid)
    if not m:
        return None
    return {"run_id": rid, "arm": m.group(1), "qid": m.group(2), "trial": int(m.group(3))}


def clean(s):
    s = (s or "").replace("*", "")
    s = LREF.sub("", s)
    return re.sub(r"\s{2,}", " ", s).strip()


def build(rd, qmap):
    meta = run_meta(rd)
    if not meta:
        return None
    q = qmap.get(meta["qid"], {})
    if meta["arm"] == "alone":
        title, beats, how, own = read_alone_run(rd)
    else:
        title, beats, how = read_repo_run(rd)
        lp = os.path.join(rd, "output", "film", "research", "ledger.md")
        own = open(lp, encoding="utf-8").read() if os.path.exists(lp) else ""
    t = dict(meta, question=q.get("question", ""), category=q.get("category", ""), title=title,
             beats=beats, own_sources=own, read_from=how)
    json.dump(t, open(os.path.join(rd, "transcript.json"), "w"), indent=1)
    return t


def blind_md(t, bid):
    lines = [f"# Script {bid}", "", f"**Question:** {t['question']}", ""]
    if not t["beats"]:
        lines.append("_(no script was produced)_")
    for i, b in enumerate(t["beats"], 1):
        lines.append(f"**Beat {i}**")
        pl = " / ".join(clean(p) for p in b.get("plate", []) if clean(p))
        lines.append(f"- on screen: {pl or '(none)'}")
        lines.append(f"- spoken: {clean(b.get('say')) or '(none)'}")
        if clean(b.get("picture")):
            lines.append(f"- picture: {clean(b.get('picture'))}")
        lines.append("")
    return "\n".join(lines) + "\n"


def main():
    qmap = {q["id"]: q for q in C.load_questions()}
    os.makedirs(BLIND, exist_ok=True)
    key = []
    for rd in C.run_dirs():
        t = build(rd, qmap)
        if not t:
            continue
        bid = C.blind_id(t["run_id"])
        open(os.path.join(BLIND, f"{bid}.md"), "w").write(blind_md(t, bid))
        key.append({"blind_id": bid, "run_id": t["run_id"], "arm": t["arm"], "qid": t["qid"], "trial": t["trial"],
                    "beats": len(t["beats"]), "read_from": t["read_from"]})
        print(f"{t['run_id']:18s} -> {bid}  {len(t['beats']):2d} beats  ({t['read_from']})")
    C.write_csv(KEY, sorted(key, key=lambda r: r["blind_id"]),
                ["blind_id", "run_id", "arm", "qid", "trial", "beats", "read_from"])
    print(f"{len(key)} transcripts; blind copies in {C.rel(BLIND)}; key in {C.rel(KEY)} (keep it from graders)")


if __name__ == "__main__":
    main()
