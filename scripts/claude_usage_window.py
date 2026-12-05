# needs the author's machine; outputs are committed in data/
"""Estimate Claude Code cost per film from the local Claude Code session logs (read-only).

Usage (from the repo root):
    python3 -I scripts/claude_usage_window.py [--logs ~/.claude/projects/<this repo's folder>]

Reads every *.jsonl under the logs folder (main sessions and subagents), keeps the `usage` block of each
assistant message once (deduplicated by message id and request id), sums tokens per day and model, and prices
them at Anthropic's published API rates. Writes:
    data/claude_usage_window_by_day.csv  day, model, input, cache_write, cache_read, output, messages
    data/claude_cost_estimate.json   the window, the totals, the price table, cost and cost per film

Nothing but token counts leaves the logs: no prompts, no text, no ids.

The window is 2026-11-12 (the Why Arcade pivot) to 2026-11-18 (the last first commit of a finished film, see
data/films.csv short_js_first_commit). All Claude Code use in the window is charged to the 107 finished films,
including toolkit, skill and website work done in the same days, so the per-film figure is an upper bound for
those sessions. Sessions started outside this repo folder are not in these logs (a lower-bound gap).
"""
import argparse, collections, csv, json, os, sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)  # repo root
WINDOW = ("2026-11-12", "2026-11-18")
FILMS = 107  # data/summary.json catalogue.with_mp4

# $ per million tokens: input, output, cache read. Source: Anthropic API price list (platform.claude.com pricing),
# as cached in the Claude API reference on 2026-11-03. Cache writes: 1.25x input for the 5-minute cache,
# 2x input for the 1-hour cache; the logs don't say which, so both are computed.
PRICES = {
    "claude-opus-5-5": (4.00, 20.00, 0.20),
    "claude-sonnet-5-5": (2.00, 10.00, 0.10),
    "claude-fable-5-2": (8.00, 40.00, 0.20),
    "claude-haiku-5-5": (0.10, 0.50, 0.01),
}

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--logs", default=os.path.expanduser("~/.claude/projects/" + os.path.abspath(ROOT).replace("/", "-")))
    a = ap.parse_args()
    seen, agg = set(), collections.defaultdict(collections.Counter)
    for dp, _, fn in os.walk(a.logs):
        for f in fn:
            if not f.endswith(".jsonl"):
                continue
            with open(os.path.join(dp, f), "rb") as fh:
                for line in fh:
                    if b'"usage"' not in line:
                        continue
                    try:
                        o = json.loads(line)
                    except ValueError:
                        continue
                    m = o.get("message") or {}
                    u = m.get("usage")
                    if not isinstance(u, dict):
                        continue
                    key = (m.get("id"), o.get("requestId"))
                    if key in seen:
                        continue
                    seen.add(key)
                    c = agg[(o.get("timestamp", "")[:10], m.get("model", "?"))]
                    c["input"] += u.get("input_tokens") or 0
                    c["cache_write"] += u.get("cache_creation_input_tokens") or 0
                    c["cache_read"] += u.get("cache_read_input_tokens") or 0
                    c["output"] += u.get("output_tokens") or 0
                    c["messages"] += 1
    rows = sorted(agg.items())
    with open(os.path.join(ROOT, "data", "claude_usage_window_by_day.csv"), "w", newline="") as fh:
        w = csv.writer(fh)
        w.writerow(["day", "model", "input", "cache_write", "cache_read", "output", "messages"])
        for (day, model), c in rows:
            w.writerow([day, model, c["input"], c["cache_write"], c["cache_read"], c["output"], c["messages"]])
    tot, cost5, cost1h, unpriced = collections.Counter(), 0.0, 0.0, set()
    for (day, model), c in rows:
        if not (WINDOW[0] <= day <= WINDOW[1]):
            continue
        if model not in PRICES:
            if c["output"] or c["input"]:
                unpriced.add(model)
            continue
        pin, pout, pread = PRICES[model]
        base = (c["input"] * pin + c["output"] * pout + c["cache_read"] * pread) / 1e6
        cost5 += base + c["cache_write"] * pin * 1.25 / 1e6
        cost1h += base + c["cache_write"] * pin * 2.0 / 1e6
        tot.update(c)
    days = sorted({d for d, _ in agg if WINDOW[0] <= d <= WINDOW[1]})
    out = {
        "window": WINDOW, "days_with_logs_in_window": days, "films": FILMS, "tokens_in_window": dict(tot),
        "prices_usd_per_mtok": {k: {"input": v[0], "output": v[1], "cache_read": v[2]} for k, v in PRICES.items()},
        "price_source": "Anthropic API price list, as cached in the Claude API reference 2026-11-03; cache write 1.25x (5 min) or 2x (1 h) input",
        "cost_usd": {"cache_5min": round(cost5, 2), "cache_1h": round(cost1h, 2)},
        "cost_per_film_usd": {"cache_5min": round(cost5 / FILMS, 2), "cache_1h": round(cost1h / FILMS, 2)},
        "unpriced_models": sorted(unpriced),
        "caveat": "All Claude Code use in the window charged to the 107 finished films (upper bound for these logs); sessions outside this repo folder not included; API-price equivalent, not what a subscription bills.",
    }
    with open(os.path.join(ROOT, "data", "claude_cost_estimate.json"), "w") as fh:
        json.dump(out, fh, indent=1)
    json.dump(out["cost_per_film_usd"], sys.stdout); print()

if __name__ == "__main__":
    main()
