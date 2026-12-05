#!/usr/bin/env python3
# needs the author's machine; outputs are committed in data/
"""Estimate Claude usage per Why Arcade film from the local Claude Code session logs.

Reads every *.jsonl under ~/.claude/projects/<this repo folder, slashes as dashes> (main sessions and subagent
transcripts), keeps one usage record per assistant message id (the logs repeat a message once per content block),
and prices tokens at Anthropic API list prices. This is an API-equivalent cost: the studio ran on a Claude
subscription, so it is not money that was actually billed.

Attribution: each transcript file (a session or one subagent) is charged to a film when that film's folder
(films/why-arcade/<slug>) is at least 60% of the film-folder mentions in the file's tool calls, with at least 3
mentions. Everything else (building the toolkit and skills, batches touching many films, other channels) is
"shared". Two numbers come out:
  direct   - per film, only the transcripts clearly about that one film (a floor)
  all-in   - every token in the Why Arcade production window divided by films made (includes building the tool)

Not in the logs, so not counted: work on the Azure render machine, any Codex runs, and
sessions deleted before 2026-11-01. The result is a lower bound.

See also scripts/claude_usage_window.py: an independent estimate by a second method (per-day window), which
lands at $19.46-23.29 per film; the two agree.

Usage: python3 -I scripts/claude_usage.py [--logs DIR] [--start 2026-11-12] [--end 2026-11-30]
"""
import argparse, csv, json, os, re, statistics, sys
from collections import defaultdict
from pathlib import Path

HERE = Path(__file__).resolve().parent
OUT = HERE.parent / "data"

# $ per million tokens: (input, output, cache_read). Source: Anthropic model table (claude-api skill, cached
# 2026-11-03). Cache reads for models where the table gives no figure are taken as 0.1x input (assumption).
PRICES = {
    "claude-fable-5-2": (8.0, 40.0, 0.20),
    "claude-fable-5-1": (10.0, 50.0, 1.00),
    "claude-fable-5": (10.0, 50.0, 1.00),
    "claude-opus-5-5": (4.0, 20.0, 0.20),
    "claude-opus-5": (5.0, 25.0, 0.50),
    "claude-opus-4-8": (5.0, 25.0, 0.50),
    "claude-opus-4-7": (5.0, 25.0, 0.50),
    "claude-opus-4-6": (5.0, 25.0, 0.50),
    "claude-sonnet-5-5": (2.0, 10.0, 0.10),
    "claude-sonnet-5": (2.0, 10.0, 0.20),
    "claude-sonnet-4-6": (3.0, 15.0, 0.30),
    "claude-haiku-5-5": (0.10, 0.50, 0.01),
    "claude-haiku-4-5": (1.0, 5.0, 0.10),
}
CACHE_WRITE_5M = 1.25  # x input price (assumption: Anthropic's standard cache-write multipliers)
CACHE_WRITE_1H = 2.0
WEB_SEARCH_PER_REQ = 10.0 / 1000  # $10 per 1,000 searches (assumption: standard web search price)

SLUG_RE = re.compile(r"films/why-arcade/([a-z0-9][a-z0-9-]+)")
NOT_FILMS = {"queue", "scout", "_review", "_publish", "batch-status"}


def model_key(m):
    if not m:
        return None
    for k in sorted(PRICES, key=len, reverse=True):
        if m.startswith(k):
            return k
    return None


def cost(model, u):
    p = PRICES.get(model_key(model))
    if not p:
        return None
    pin, pout, pread = p
    cc = u.get("cache_creation") or {}
    w1h = cc.get("ephemeral_1h_input_tokens")
    w5m = cc.get("ephemeral_5m_input_tokens")
    wtot = u.get("cache_creation_input_tokens") or 0
    if w1h is None and w5m is None:
        w5m, w1h = wtot, 0
    c = (u.get("input_tokens") or 0) * pin
    c += (w5m or 0) * pin * CACHE_WRITE_5M + (w1h or 0) * pin * CACHE_WRITE_1H
    c += (u.get("cache_read_input_tokens") or 0) * pread
    c += (u.get("output_tokens") or 0) * pout
    c /= 1e6
    st = u.get("server_tool_use") or {}
    c += (st.get("web_search_requests") or 0) * WEB_SEARCH_PER_REQ
    return c


def scan(path):
    msgs = {}
    mentions = defaultdict(int)
    with open(path, errors="replace") as fh:
        for line in fh:
            if '"assistant"' not in line:
                continue
            try:
                d = json.loads(line)
            except Exception:
                continue
            if d.get("type") != "assistant":
                continue
            m = d.get("message") or {}
            if m.get("model") == "<synthetic>":
                continue
            mid = m.get("id") or d.get("uuid")
            if m.get("usage"):
                msgs[mid] = (d.get("timestamp", "")[:10], m.get("model"), m["usage"])
            for block in m.get("content") or []:
                if isinstance(block, dict) and block.get("type") == "tool_use":
                    for s in SLUG_RE.findall(json.dumps(block.get("input"))):
                        if s not in NOT_FILMS:
                            mentions[s] += 1
    return msgs, mentions


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--logs", default=os.path.expanduser("~/.claude/projects/" + str(HERE.parents[0]).replace("/", "-")))
    ap.add_argument("--start", default="2026-11-12")
    ap.add_argument("--end", default="2026-11-30")
    a = ap.parse_args()

    films = {p.name for p in (HERE.parents[0] / "films" / "why-arcade").iterdir() if p.is_dir() and not p.name.startswith("_")}
    files = sorted(Path(a.logs).rglob("*.jsonl"))
    per_film = defaultdict(lambda: defaultdict(float))
    per_day = defaultdict(lambda: defaultdict(float))
    unpriced = defaultdict(int)
    window = defaultdict(float)
    seen = set()
    for i, f in enumerate(files):
        msgs, mentions = scan(f)
        total_m = sum(mentions.values())
        owner = "shared"
        if total_m >= 3:
            top, n = max(mentions.items(), key=lambda kv: kv[1])
            if n / total_m >= 0.6 and top in films:
                owner = top
        for mid, (day, model, u) in msgs.items():
            if mid in seen:
                continue
            seen.add(mid)
            c = cost(model, u)
            if c is None:
                unpriced[model] += 1
                continue
            toks = {
                "input": u.get("input_tokens") or 0,
                "cache_write": u.get("cache_creation_input_tokens") or 0,
                "cache_read": u.get("cache_read_input_tokens") or 0,
                "output": u.get("output_tokens") or 0,
            }
            pd = per_day[day]
            pd["usd"] += c
            pd["messages"] += 1
            for k, v in toks.items():
                pd[k] += v
            in_window = a.start <= day <= a.end
            if in_window:
                window["usd"] += c
                window["messages"] += 1
                for k, v in toks.items():
                    window[k] += v
            if owner != "shared" and in_window:
                pf = per_film[owner]
                pf["usd"] += c
                pf["messages"] += 1
                for k, v in toks.items():
                    pf[k] += v
        if owner != "shared":
            per_film[owner]["files"] += 1
        if (i + 1) % 200 == 0:
            print(f"  {i + 1}/{len(files)} transcripts", file=sys.stderr)

    OUT.mkdir(parents=True, exist_ok=True)
    cols = ["usd", "messages", "files", "input", "cache_write", "cache_read", "output"]
    with open(OUT / "claude_usage_by_film.csv", "w", newline="") as fh:
        w = csv.writer(fh)
        w.writerow(["slug"] + cols)
        for s, v in sorted(per_film.items(), key=lambda kv: -kv[1]["usd"]):
            if v["usd"] > 0:
                w.writerow([s] + [round(v[c], 4) if c == "usd" else int(v[c]) for c in cols])
    with open(OUT / "claude_usage_by_day.csv", "w", newline="") as fh:
        w = csv.writer(fh)
        dcols = ["usd", "messages", "input", "cache_write", "cache_read", "output"]
        w.writerow(["day"] + dcols)
        for d in sorted(per_day):
            w.writerow([d] + [round(per_day[d][c], 4) if c == "usd" else int(per_day[d][c]) for c in dcols])

    direct = sorted(v["usd"] for v in per_film.values() if v["usd"] > 0)
    n_films = len(films)
    q = statistics.quantiles(direct, n=4) if len(direct) >= 4 else [None] * 3
    summary = {
        "what": "API-equivalent Claude cost from local Claude Code logs (subscription use; not billed dollars). Lower bound: Azure machine, Codex and pre-Nov-1 sessions are not in the logs.",
        "logs": "~/.claude/projects/<this repo's folder>",
        "transcripts_read": len(files),
        "assistant_messages_priced": len(seen) - sum(unpriced.values()),
        "unpriced_models": dict(unpriced),
        "window": [a.start, a.end],
        "window_usd": round(window["usd"], 2),
        "window_tokens": {k: int(window[k]) for k in ["input", "cache_write", "cache_read", "output"]},
        "films_in_repo": n_films,
        "all_in_usd_per_film": round(window["usd"] / n_films, 2),
        "films_with_direct_attribution": len(direct),
        "direct_usd_per_film_median": round(statistics.median(direct), 2) if direct else None,
        "direct_usd_per_film_q1_q3": [round(x, 2) for x in q[::2]] if q[0] is not None else None,
        "direct_usd_per_film_min_max": [round(direct[0], 2), round(direct[-1], 2)] if direct else None,
        "direct_share_of_window": round(sum(direct) / window["usd"], 3) if window["usd"] else None,
        "pricing": "Anthropic list prices per model (claude-api skill table, cached 2026-11-03); cache writes 1.25x (5 min) / 2x (1 h) input; cache reads per table or 0.1x input; web search $10 per 1,000",
        "attribution_rule": "a transcript goes to a film when that film is >=60% of film-folder mentions in its tool calls (min 3)",
    }
    (OUT / "claude_usage_summary.json").write_text(json.dumps(summary, indent=2) + "\n")
    print(json.dumps(summary, indent=2))


if __name__ == "__main__":
    main()
