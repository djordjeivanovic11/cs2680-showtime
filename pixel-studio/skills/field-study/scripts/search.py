#!/usr/bin/env python3
# /// script
# requires-python = ">=3.10"
# dependencies = []
# ///
"""Find the videos that already explain a topic: id, title, channel, views, duration, age, channel outlier ratio.
usage: python3 -I skills/field-study/scripts/search.py "how do neural networks learn" [--n 20] [--long-only]
           [--min-minutes 4] [--engine html|ytdlp] [--no-outlier] [--json] [--out list.tsv] [--cache DIR]
Pure standard library; yt-dlp (only for --engine ytdlp or to top up past ~20 results) runs through `uvx`.
Engine html (default): the youtube.com results page, videos only (sp=EgIQAQ==), ~20 results, with age and
  channel handle, the same ytInitialData route as skills/thumbnail/scripts/feed.mjs. Engine ytdlp: `ytsearchN:`,
  any N, but no age. The html engine falls back to ytdlp when the page has no results (the page layout changes).
--long-only drops Shorts and anything under --min-minutes (default 4).
Outlier ratio = views / median views of the channel's latest ~30 uploads older than 2 weeks, computed by skills/thumbnail/scripts/study/channel.py (run as a
subprocess). Channel medians are cached in <cache>/channels.json for 14 days. Views of recent videos (<14 d old)
are not comparable; their ratio is blank. Channel pages show rounded views (7.9M), so the median is approximate.
Read it with the age: an old video has had years to collect views, so its ratio against TODAY's median is inflated
(StatQuest's 6-year-old hit shows ~148x); `views_per_year` is there to sanity-check. Channel pages list only ~30
uploads, so a channel posting daily has few uploads older than 2 weeks (`channel_n`; under 3 = no ratio).
Output: TSV (default) or JSON on stdout; progress notes on stderr. Network on purpose; never in a render.
"""
import argparse, json, os, re, statistics, subprocess, sys, time, urllib.parse

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import fs_common as C

CHANNEL_PY = os.path.join(C.ROOT, "skills", "thumbnail", "scripts", "study", "channel.py")
TTL = 14 * 86400


def text(t):
    if not t:
        return ""
    return t.get("simpleText") or "".join(r.get("text", "") for r in t.get("runs", []))


def parse_views(s):
    s = (s or "").replace(",", "").lower()
    m = re.search(r"([\d.]+)\s*(k|m|b|thousand|million|billion)?", s)
    if not m:
        return None
    mult = {None: 1, "k": 1e3, "thousand": 1e3, "m": 1e6, "million": 1e6, "b": 1e9, "billion": 1e9}[m.group(2)]
    return int(float(m.group(1)) * mult)


def parse_clock(s):
    parts = [int(x) for x in re.findall(r"\d+", s or "")]
    sec = 0
    for p in parts:
        sec = sec * 60 + p
    return sec


def search_html(query):
    url = "https://www.youtube.com/results?search_query=" + urllib.parse.quote(query) + "&sp=EgIQAQ%253D%253D"
    html = C.http_get(url)
    m = re.search(r"var ytInitialData = (\{.*?\});</script>", html, re.S)
    if not m:
        return []
    data = json.loads(m.group(1))
    out, seen = [], set()
    for v in C.walk(data, "videoRenderer"):
        vid, dur = v.get("videoId"), text(v.get("lengthText"))
        if not vid or vid in seen or not dur:  # no length = live or upcoming
            continue
        seen.add(vid)
        run = (v.get("ownerText") or v.get("longBylineText") or {}).get("runs", [{}])[0]
        be = run.get("navigationEndpoint", {}).get("browseEndpoint", {})
        out.append({"id": vid, "title": text(v.get("title")), "channel": run.get("text", ""),
                    "channel_ref": (be.get("canonicalBaseUrl") or "").lstrip("/") or (("channel/" + be["browseId"]) if be.get("browseId") else ""),
                    "views": parse_views(text(v.get("viewCountText"))), "duration_s": parse_clock(dur),
                    "age": text(v.get("publishedTimeText")), "age_days": C.age_days(text(v.get("publishedTimeText")))})
    return out


def search_ytdlp(query, n):
    out = []
    for d in C.yt_dlp_json(["--flat-playlist", "--dump-json", f"ytsearch{n}:{query}"]):
        if not d.get("id") or d.get("live_status") in ("is_live", "is_upcoming"):
            continue
        cid = d.get("channel_id")
        out.append({"id": d["id"], "title": d.get("title", ""), "channel": d.get("channel") or d.get("uploader") or "",
                    "channel_ref": ("channel/" + cid) if cid else "", "views": d.get("view_count"),
                    "duration_s": int(d.get("duration") or 0), "age": "", "age_days": None})
    return out


def channel_median(ref, cache_file, refresh=False):
    """(median views of the latest ~30 uploads older than 2 weeks, n) via channel.py, cached 14 days."""
    cache = C.load(cache_file, {})
    hit = cache.get(ref)
    if hit and not refresh and time.time() - hit["fetched"] < TTL:
        return hit["median"], hit["n"]
    p = subprocess.run([sys.executable, "-I", CHANNEL_PY, ref, "--top", "45"], capture_output=True, text=True, timeout=120)
    rows = []
    for line in p.stdout.splitlines():
        f = line.split("\t")
        if len(f) >= 4:
            d = C.age_days(f[2])
            if d is not None and d > 14 and int(f[1] or 0) > 0:
                rows.append(int(f[1]))
    rows = rows[:30]
    if len(rows) < 3:
        print(f"# {ref}: only {len(rows)} usable uploads; no outlier ratio", file=sys.stderr)
        return None, len(rows)
    med = statistics.median(rows)
    cache[ref] = {"median": med, "n": len(rows), "fetched": time.time()}
    C.save(cache_file, cache)
    return med, len(rows)


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("query")
    ap.add_argument("--n", type=int, default=20)
    ap.add_argument("--long-only", action="store_true")
    ap.add_argument("--min-minutes", type=float, default=4)
    ap.add_argument("--engine", choices=("html", "ytdlp"), default="html")
    ap.add_argument("--no-outlier", action="store_true")
    ap.add_argument("--refresh", action="store_true", help="ignore cached channel medians")
    ap.add_argument("--json", action="store_true")
    ap.add_argument("--out", help="also write the result here (.json or .tsv by --json)")
    ap.add_argument("--cache", default=C.DEFAULT_CACHE)
    a = ap.parse_args()

    res = []
    if a.engine == "html":
        try:
            res = search_html(a.query)
        except Exception as e:
            print(f"# html search failed ({e}); using yt-dlp", file=sys.stderr)
        if not res:
            print("# html engine returned nothing; using yt-dlp", file=sys.stderr)
    want = a.n * 2 if a.long_only else a.n
    if len(res) < want:  # topping up past one results page, or html failed
        have = {r["id"] for r in res}
        res += [r for r in search_ytdlp(a.query, want + len(res)) if r["id"] not in have]
    if a.long_only:
        res = [r for r in res if r["duration_s"] >= a.min_minutes * 60]
    res = res[:a.n]

    if not a.no_outlier:
        cf = os.path.join(a.cache, "channels.json")
        for r in res:
            r["channel_median"] = r["outlier"] = r["channel_n"] = None
            ref = r.pop("channel_ref", "")
            if not ref or r["views"] is None:
                continue
            if r["age_days"] is not None and r["age_days"] <= 14:
                continue
            try:
                before = C.load(cf, {}).get(ref)
                med, n = channel_median(ref, cf, a.refresh)
                if not before:
                    C.pause(1, 2)
            except Exception as e:
                print(f"# {ref}: {e}", file=sys.stderr)
                continue
            if med:
                r["channel_median"], r["channel_n"], r["outlier"] = int(med), n, round(r["views"] / med, 2)
    else:
        for r in res:
            r.pop("channel_ref", None)

    cols = ["rank", "id", "outlier", "views", "duration", "age", "channel", "title"]
    rows = []
    for i, r in enumerate(res, 1):
        r["rank"] = i
        r["views_per_year"] = int(r["views"] / (r["age_days"] / 365.25)) if r.get("views") and r.get("age_days") and r["age_days"] > 30 else None
        r["duration"] = C.fmt_dur(r["duration_s"])
        r["url"] = "https://www.youtube.com/watch?v=" + r["id"]
        rows.append(r)
    if a.json:
        out = json.dumps({"query": a.query, "engine": a.engine, "results": rows}, indent=1, ensure_ascii=False)
    else:
        out = "\n".join(["\t".join(cols)] + ["\t".join("" if r.get(c) is None else str(r[c]) for c in cols) for r in rows])
    print(out)
    if a.out:
        with open(a.out, "w", encoding="utf-8") as f:
            f.write(out + "\n")


if __name__ == "__main__":
    main()
