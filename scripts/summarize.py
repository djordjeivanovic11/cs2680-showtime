#!/usr/bin/env python3
"""Compute the headline numbers in notes/evidence.md from data/*.csv (run harvest.py first).

    python3 -I scripts/summarize.py      # prints the numbers, writes data/summary.json

Pure arithmetic on the harvested CSVs; no film, network or API is touched.
"""
import csv
import json
import os
import statistics as st
from collections import Counter, defaultdict

ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
DATA = os.path.join(ROOT, "data")
GATE_DATE = "2026-11-19"  # creativity and character gates introduced


def load(name):
    p = os.path.join(DATA, name)
    return list(csv.DictReader(open(p))) if os.path.exists(p) else []


def nums(rows, k):
    return [float(r[k]) for r in rows if r.get(k) not in ("", None)]


def desc(v):
    return {"n": len(v), "median": round(st.median(v), 3), "min": min(v), "max": max(v)} if v else {"n": 0}


def film_date(r):
    ds = [d for d in (r.get("ledger_date"), r.get("short_js_first_commit")) if d]
    return min(ds) if ds else None


def main():
    S = {}
    F, G, P, R, V = load("films.csv"), load("gates.csv"), load("platform.csv"), load("render.csv"), load("reviews.csv")
    withshort = [r for r in F if r["has_short_js"] == "1"]
    S["catalogue"] = {
        "film_folders": len(F), "with_short_js": len(withshort), "with_ledger": sum(r["has_ledger"] == "1" for r in F),
        "ledger_rows_total": sum(nums(F, "ledger_entries")), "ledger_rows": desc(nums(F, "ledger_entries")),
        "films_ledger_rows_zero_by_parser": sum(r["ledger_entries"] in ("0",) for r in F),
        "with_status_md": sum(r["has_status"] == "1" for r in F),
        "with_mp4": sum(int(r["mp4_count"] or 0) > 0 for r in F),
        "mp4_formats": dict(Counter(f'{r["mp4_width"]}x{r["mp4_height"]}@{r["mp4_fps"]}' for r in F if r["mp4_file"])),
        "mp4_duration_s": desc(nums(F, "mp4_duration_s")), "mp4_total_gb": round(sum(nums(F, "mp4_size_mb")) / 1000, 1),
        "planned_duration_s": desc(nums(F, "planned_duration_s")), "beats": desc(nums(F, "beats")),
        "say_words": desc(nums(F, "say_words")), "spoken_words_per_s": desc(nums(F, "spoken_words_per_s")),
        "has_choices": sum(r["has_choices"] == "1" for r in F), "has_character": sum(r["has_character"] == "1" for r in F),
    }
    diffs = [(r["slug"], abs(float(r["mp4_duration_s"]) - float(r["planned_duration_s"]))) for r in F
             if r["mp4_duration_s"] and r["planned_duration_s"]]
    S["master_vs_plan"] = {"n": len(diffs), "within_0.1s": sum(d <= 0.1 for _, d in diffs),
                           "median_abs_diff_s": round(st.median(d for _, d in diffs), 3) if diffs else None,
                           "over_1s": [s for s, d in diffs if d > 1]}
    vc = [(float(r["voice_credits_reported_observed"]), float(r["voice_chars_generated"])) for r in F
          if r["voice_credits_reported_observed"] and r["voice_chars_generated"]]
    S["credits"] = {
        "voice_films_with_api_report": len(vc), "voice_credits_reported_total": sum(a for a, _ in vc),
        "voice_credits_per_film": desc([a for a, _ in vc]), "voice_chars_generated_total": sum(b for _, b in vc),
        "voice_credits_per_char": round(sum(a for a, _ in vc) / sum(b for _, b in vc), 3) if vc else None,
        "music_eleven_takes": sum(nums(F, "music_eleven_takes")),
        "music_films_with_eleven_take": sum(float(r["music_eleven_takes"] or 0) > 0 for r in F),
        "music_ceiling_estimate_total": sum(nums(F, "music_ceiling_estimate")),
        "music_credits_seen_total": sum(nums(F, "music_credits_seen_observed")),
    }
    # gates
    by = defaultdict(list)
    for g in G:
        by[g["gate"]].append(g)
    dates = {r["slug"]: film_date(r) for r in F}
    gs = {}
    for gate, rows in sorted(by.items()):
        ran = [r for r in rows if r["status"] == "ran"]
        clean = lambda r: int(r["n_error"] or 0) + int(r["n_warn"] or 0) + int(r["n_block"] or 0) == 0
        entry = {"films": len(rows), "ran": len(ran), "skipped": dict(Counter(r["status"] for r in rows if r["status"] != "ran")),
                 "clean": sum(clean(r) for r in ran), "any_error": sum(int(r["n_error"] or 0) > 0 for r in ran),
                 "any_warn": sum(int(r["n_warn"] or 0) > 0 for r in ran), "any_block": sum(int(r["n_block"] or 0) > 0 for r in ran),
                 "exit_nonzero": sum(r["exit"] not in ("0", "") for r in rows),
                 "top_rules": Counter(x for r in ran for x in r["rules"].split(";") if x).most_common(6)}
        for label, pick in (("before_" + GATE_DATE, lambda d: d and d < GATE_DATE), ("from_" + GATE_DATE, lambda d: d and d >= GATE_DATE)):
            sub = [r for r in ran if pick(dates.get(r["slug"]))]
            entry[label] = {"ran": len(sub), "clean": sum(clean(r) for r in sub)}
        gs[gate] = entry
    S["gates"] = gs
    pol = Counter(r["detail"] for r in by.get("policy_check", []))
    S["policy_verdicts"] = dict(pol)
    # all text gates clean at once
    text_gates = ("tells", "tells_spoken", "creative_check", "character_check", "policy_check", "beatsheet_check")
    per = defaultdict(dict)
    for g in G:
        per[g["slug"]][g["gate"]] = g
    allc = [s for s, d in per.items() if all(d.get(t, {}).get("status") == "ran" and int(d[t]["n_error"] or 0) + int(d[t]["n_warn"] or 0) + int(d[t]["n_block"] or 0) == 0 for t in text_gates)]
    S["all_text_gates_clean"] = {"n": len(allc), "films": allc, "of": len(per)}
    # platform (API rows only, one per post)
    api = [r for r in P if r["source"].startswith("ops store")]
    hist = [r for r in P if r["source"].startswith("channels/")]
    use = api or hist
    S["instagram"] = {
        "posts": len(use), "source": use[0]["source"] if use else None, "read": sorted({r["read"] for r in use}),
        "reach": desc(nums(use, "reach")), "reach_total": sum(nums(use, "reach")),
        "skip_rate_pct": desc(nums(use, "skip_rate_pct")), "avg_watch_s": desc(nums(use, "avg_watch_s")),
        "shares_total": sum(nums(use, "shares")), "saves_total": sum(nums(use, "saves")),
        "share_rate_pct": desc(nums(use, "share_rate_pct")),
        "history_md_watch_pct_of_length": desc(nums(hist, "avg_watch_pct_of_length")),
    }
    acct = load("platform_account.csv")
    S["instagram_account_day"] = {r["metric"]: r["value"] for r in acct}
    # render
    full = [r for r in R if r["fully_rendered"] == "1"]
    cached = [r for r in R if r["workers"] == "0" and r["encode_s"]]
    S["render"] = {"reports": len(R), "full_cold_renders": len(full),
                   "per_frame_ms_per_worker_full": desc(nums(full, "per_frame_ms_per_worker")),
                   "render_wall_s_full": desc(nums(full, "render_wall_s")), "encode_s_full": desc(nums(full, "encode_s")),
                   "encode_share_of_total_full": desc([float(r["encode_s"]) / float(r["total_s"]) for r in full if r["total_s"]]),
                   "cached_reports_encode_only": len(cached), "encode_s_cached": desc(nums(cached, "encode_s")),
                   "lufs": desc(nums(R, "lufs")), "true_peak_dbtp": desc(nums(R, "true_peak_dbtp")),
                   "loudness_ok": sum(r["loudness_ok"] == "True" for r in R)}
    probes = []
    pd = os.path.join(DATA, "raw", "probe")
    for f in sorted(os.listdir(pd)) if os.path.isdir(pd) else []:
        if f.endswith(".json") and os.path.getsize(os.path.join(pd, f)):
            j = json.load(open(os.path.join(pd, f)))
            t = open(os.path.join(pd, f[:-5] + ".time")).read() if os.path.exists(os.path.join(pd, f[:-5] + ".time")) else ""
            j["time_line"] = t.strip().splitlines()[-1] if t.strip() else ""
            probes.append(j)
    S["frame_probe"] = probes
    # reviews
    ov = [r for r in V if "overnight" in r["source"]]
    ba = [r for r in V if "batch-review" in r["source"]]
    S["reviews"] = {"overnight_films": len(ov), "overnight_verdicts": dict(Counter(r["verdict_class"] for r in ov)),
                    "overnight_listened_by_person": sum(r["listened_by_person"] == "yes" for r in ov),
                    "overnight_ready_for_owner_zero_open": sum(r["verdict_class"] == "ready for the owner" and r["must_fix_open"] == "0" for r in ov),
                    "batch_audit_verdicts": dict(Counter(r["verdict_class"] for r in ba))}
    rf = load("review_faults.csv")
    S["review_faults"] = {"items": len(rf), "reports": len({r["film"] for r in rf}),
                          "categories": dict(Counter(c for r in rf for c in r["categories"].split(";")).most_common())}
    json.dump(S, open(os.path.join(DATA, "summary.json"), "w"), indent=1, default=str)
    print(json.dumps(S, indent=1, default=str))


if __name__ == "__main__":
    main()
