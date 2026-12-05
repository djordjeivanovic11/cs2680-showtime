#!/usr/bin/env python3
# needs the author's machine; outputs are committed in data/
"""Time and prompts per Why Arcade film, from the local Claude Code session logs.

    python3 -I scripts/claude_sessions.py [--logs DIR] [--start 2026-11-12] [--end 2026-11-30]

Uses the same attribution rule as claude_usage.py: a transcript file (a main session or one subagent) belongs to a
film when that film's folder is at least 60% of the film-folder mentions in its tool calls (min 3). For each film:

  span_h         hours from the first to the last logged event across its transcripts (wall clock; includes nights
                 and pauses, so it is an upper bound on elapsed time and says nothing about effort)
  agent_min      minutes of logged activity: the gaps between consecutive events inside each transcript, counting
                 a gap only when it is 5 minutes or shorter, summed over the film's transcripts (subagents running in
                 parallel add up, so this is agent time, not clock time)
  human_prompts  prompts typed by a person in the film's main-session transcripts (user messages with text that are
                 not tool results, not marked meta, and do not start with "<", which marks harness messages)

Also prints human prompts in the whole window (all main sessions, attributed or not). Like claude_usage.py, this
is a lower bound: work on the cloud render machines and in other tools is not in these logs. Writes
data/claude_sessions_by_film.csv.
"""
import argparse
import csv
import datetime as dt
import json
import os
import re
import statistics
from collections import defaultdict
from pathlib import Path

HERE = Path(__file__).resolve().parent
OUT = HERE.parent / "data"
SLUG_RE = re.compile(r"films/why-arcade/([a-z0-9][a-z0-9-]+)")
NOT_FILMS = {"queue", "scout", "_review", "_publish", "batch-status"}
IDLE_S = 300


def ts(s):
    try:
        return dt.datetime.fromisoformat(s.replace("Z", "+00:00"))
    except Exception:
        return None


def is_prompt(d):
    if d.get("type") != "user" or d.get("isMeta") or d.get("toolUseResult") is not None:
        return False
    c = (d.get("message") or {}).get("content")
    if isinstance(c, str):
        text = c
    elif isinstance(c, list):
        if any(isinstance(b, dict) and b.get("type") == "tool_result" for b in c):
            return False
        text = " ".join(b.get("text", "") for b in c if isinstance(b, dict) and b.get("type") == "text")
    else:
        return False
    text = text.strip()
    return bool(text) and not text.startswith("<")


def scan(path, main):
    times, mentions, prompts = [], defaultdict(int), []
    with open(path, errors="replace") as fh:
        for line in fh:
            try:
                d = json.loads(line)
            except Exception:
                continue
            t = ts(d.get("timestamp") or "")
            if t is None:
                continue
            times.append(t)
            if main and is_prompt(d):
                prompts.append(t)
            if d.get("type") == "assistant":
                for b in (d.get("message") or {}).get("content") or []:
                    if isinstance(b, dict) and b.get("type") == "tool_use":
                        for s in SLUG_RE.findall(json.dumps(b.get("input"))):
                            if s not in NOT_FILMS:
                                mentions[s] += 1
    return sorted(times), mentions, prompts


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--logs", default=os.path.expanduser("~/.claude/projects/" + str(HERE.parents[0]).replace("/", "-")))
    ap.add_argument("--start", default="2026-11-12")
    ap.add_argument("--end", default="2026-11-30")
    a = ap.parse_args()
    root = Path(a.logs)
    films = {p.name for p in (HERE.parents[0] / "films" / "why-arcade").iterdir() if p.is_dir() and not p.name.startswith("_")}
    inwin = lambda t: a.start <= t.date().isoformat() <= a.end
    per = defaultdict(lambda: {"first": None, "last": None, "agent_s": 0.0, "prompts": 0, "files": 0})
    all_prompts = 0
    for f in sorted(root.rglob("*.jsonl")):
        main_file = f.parent == root
        times, mentions, prompts = scan(f, main_file)
        times = [t for t in times if inwin(t)]
        prompts = [t for t in prompts if inwin(t)]
        all_prompts += len(prompts)
        tot = sum(mentions.values())
        if tot < 3 or not times:
            continue
        top, n = max(mentions.items(), key=lambda kv: kv[1])
        if n / tot < 0.6 or top not in films:
            continue
        p = per[top]
        p["files"] += 1
        p["first"] = min(filter(None, [p["first"], times[0]]))
        p["last"] = max(filter(None, [p["last"], times[-1]]))
        p["agent_s"] += sum(g for g in ((b - a_).total_seconds() for a_, b in zip(times, times[1:])) if g <= IDLE_S)
        p["prompts"] += len(prompts)
    rows = []
    for s, p in sorted(per.items()):
        rows.append([s, p["files"], round((p["last"] - p["first"]).total_seconds() / 3600, 2), round(p["agent_s"] / 60, 1), p["prompts"]])
    OUT.mkdir(parents=True, exist_ok=True)
    with open(OUT / "claude_sessions_by_film.csv", "w", newline="") as fh:
        w = csv.writer(fh)
        w.writerow(["slug", "transcripts", "span_h", "agent_min", "human_prompts"])
        w.writerows(rows)

    def desc(i):
        v = [r[i] for r in rows]
        q = statistics.quantiles(v, n=4)
        return {"median": round(statistics.median(v), 2), "q1": round(q[0], 2), "q3": round(q[2], 2), "min": min(v), "max": max(v)}
    print(json.dumps({"window": [a.start, a.end], "films": len(rows), "span_h": desc(2), "agent_min": desc(3),
                      "human_prompts": desc(4), "films_with_any_prompt": sum(1 for r in rows if r[4] > 0),
                      "human_prompts_window_all_main_sessions": all_prompts}, indent=2))


if __name__ == "__main__":
    main()
