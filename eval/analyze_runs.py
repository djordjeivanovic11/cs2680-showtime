#!/usr/bin/env python3
"""One level deeper: what each ablation run did, from its saved stream (runs/<run_id>/cli.json). Free; calls nothing.

    python3 -I eval/analyze_runs.py

Writes ablation/scores/run_process.csv (one row per finished run) and ablation/scores/run_process_by_arm.csv (mean,
median, min, max per arm). Per run: turns, tokens, cost, wall time, and tool calls by kind (web search and fetch,
file reads, writes and edits, Skill tool loads and their names, scanner calls through Bash and which scanners,
subagents), plus the words in the output (plates and spoken lines, from the transcript). It separates how much a
setup spends (tokens, time) from what it spends it on (research, method reading, checking, writing).
"""

import json
import os
import re
import statistics as st
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "lib"))
import common as C  # noqa: E402

SCANNERS = ["tells.py", "creative_check.py", "character_check.py", "policy_check.py", "hook_check.py",
            "attention_map.py", "short_map.py", "beatsheet.mjs", "overlap.py", "caption_check.py"]
COLS = ["run_id", "arm", "qid", "trial", "num_turns", "total_cost_usd", "wall_s", "output_tokens", "input_tokens_all",
        "tool_calls", "web_search", "web_fetch", "read", "glob_grep", "write_edit", "bash", "scanner_calls", "gate_calls", "planner_calls",
        "scanners_used", "skill_loads", "skills_loaded_by_tool", "agent_calls", "method_reads", "beats", "plate_words",
        "say_words", "sources_listed"]
NUM = [c for c in COLS if c not in ("run_id", "arm", "qid", "trial", "scanners_used", "skills_loaded_by_tool")]


def tool_uses(path):
    out = []
    for line in open(path, encoding="utf-8", errors="replace"):
        try:
            d = json.loads(line)
        except ValueError:
            continue
        if d.get("type") != "assistant":
            continue
        for c in d.get("message", {}).get("content", []) or []:
            if isinstance(c, dict) and c.get("type") == "tool_use":
                out.append((c.get("name", ""), c.get("input") or {}))
    return out


def main():
    runs = {r["run_id"]: r for r in C.read_csv(os.path.join(C.ABLATION, "runs.csv")) if r.get("output_found") == "yes"}
    rows = []
    for rid, r in sorted(runs.items()):
        rd = os.path.join(C.ABLATION, "runs", rid)
        cli = os.path.join(rd, "cli.json")
        if not os.path.exists(cli):
            continue
        uses = tool_uses(cli)
        names = [n for n, _ in uses]
        bash = [i.get("command", "") for n, i in uses if n == "Bash"]
        scan = [s for cmd in bash for s in SCANNERS if s in cmd]
        skills = [i.get("skill", "") for n, i in uses if n == "Skill"]
        reads = [i.get("file_path", "") or i.get("path", "") for n, i in uses if n == "Read"]
        method = [p for p in reads if re.search(r"/(skills|channels)/|CLAUDE\.md|format\.md", p)]
        t = C.load_json(os.path.join(rd, "transcript.json")) or {}
        beats = t.get("beats") or []
        words = lambda key: sum(len(str(b.get(key) or "").split()) for b in beats)  # noqa: E731
        rows.append({
            "run_id": rid, "arm": r["arm"], "qid": r["qid"], "trial": r["trial"], "num_turns": r["num_turns"],
            "total_cost_usd": r["total_cost_usd"], "wall_s": r["wall_s"], "output_tokens": r["output_tokens"],
            "input_tokens_all": sum(int(r.get(k) or 0) for k in ("input_tokens", "cache_creation_input_tokens",
                                                                  "cache_read_input_tokens")),
            "tool_calls": len(names), "web_search": names.count("WebSearch"), "web_fetch": names.count("WebFetch"),
            "read": names.count("Read"), "glob_grep": names.count("Glob") + names.count("Grep"),
            "write_edit": names.count("Write") + names.count("Edit"), "bash": len(bash), "scanner_calls": len(scan),
            "gate_calls": sum(1 for x in scan if x != "beatsheet.mjs"), "planner_calls": scan.count("beatsheet.mjs"),
            "scanners_used": ";".join(sorted(set(scan))), "skill_loads": len(skills),
            "skills_loaded_by_tool": ";".join(skills), "agent_calls": names.count("Agent") + names.count("Task"),
            "method_reads": len(method), "beats": len(beats), "plate_words": words("plate"), "say_words": words("say"),
            "sources_listed": len(set(re.findall(r"(?:https?://[^\s)\]>|\"']+|\b10\.\d{4,9}/[^\s)\]>|\"',;]+)",
                                                str(t.get("own_sources") or "")))),
        })
    C.write_csv(os.path.join(C.SCORES, "run_process.csv"), rows, COLS)
    agg = []
    for arm in [a for a in C.ARMS if any(x["arm"] == a for x in rows)]:
        A = [x for x in rows if x["arm"] == arm]
        for c in NUM:
            v = [float(x[c]) for x in A if str(x[c]) != ""]
            if v:
                agg.append({"arm": arm, "metric": c, "n": len(v), "mean": round(st.mean(v), 3),
                            "median": round(st.median(v), 3), "min": min(v), "max": max(v)})
        agg.append({"arm": arm, "metric": "share_runs_with_skill_load", "n": len(A),
                    "mean": round(sum(1 for x in A if x["skill_loads"]) / len(A), 3)})
        agg.append({"arm": arm, "metric": "share_runs_with_gate_check", "n": len(A),
                    "mean": round(sum(1 for x in A if x["gate_calls"]) / len(A), 3)})
    C.write_csv(os.path.join(C.SCORES, "run_process_by_arm.csv"), agg, ["arm", "metric", "n", "mean", "median", "min", "max"])
    print(f"{len(rows)} runs -> {C.rel(os.path.join(C.SCORES, 'run_process.csv'))}")
    for arm in dict.fromkeys(x["arm"] for x in agg):
        m = {a["metric"]: a for a in agg if a["arm"] == arm}
        print(f"  {arm:8s} n={m['tool_calls']['n']:>2}  turns {m['num_turns']['median']:>5}  ${m['total_cost_usd']['mean']:.2f}"
              f"  web {m['web_search']['mean'] + m['web_fetch']['mean']:.1f}  skill-load runs {m['share_runs_with_skill_load']['mean']:.0%}"
              f"  gate-check runs {m['share_runs_with_gate_check']['mean']:.0%}  method reads {m['method_reads']['mean']:.1f}"
              f"  beats {m['beats']['median']}  say words {m['say_words']['median']}")


if __name__ == "__main__":
    main()
