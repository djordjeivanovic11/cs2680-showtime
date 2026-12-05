#!/usr/bin/env python3
"""Instagram outlier study: rank posts by their multiple over the account's own median, tag the caption opener's hook type.
usage: python3 -I skills/field-study/scripts/outliers.py <tsv> [<tsv> ...] [--measure views|likes|engagement] [--min-age-days 3]
       [--top 15] [--out swipe.md] [--json] [--own] [--today YYYY-MM-DD]
Input TSV header: account followers media_id posted_at type views likes comments caption permalink source
(optional extra columns: shares reach saves). Counts may be empty. Measure views falls back to likes when an account has
too few posts with views (the measure used is printed per account). engagement = likes + comments (+ saves + shares).
Per account: median over posts older than --min-age-days; multiple = measure / median; accounts with fewer than 5 aged posts
get no multiples. Young posts are listed unranked. Hook types are regex-based and may abstain ("other").
Method idea borrowed from the MIT-licensed instagram-agent-skill (github.com/Jakeschincariol); code is our own. Stdlib only; research tooling.
"""
import argparse, csv, datetime, json, re, statistics, sys

MIN_AGED = 5
HOOKS = ["what-if", "reversal", "test", "question", "number"]
RE = {
    "what-if": re.compile(r"^\W*what if (you|we|i)\b", re.I),
    "reversal": re.compile(r"^\W*(you'?ve been told|you were told|they told you|everyone (says|thinks|knows)|actually|"
                           r"stop (saying|believing)|the (myth|lie) (that|of)|you'?ve (been )?(lied|wrong)|not what you think|"
                           r"(it'?s|this is|that'?s) not (actually|really|what)|nope[,.!]|wrong[,.!])", re.I),
    "test": re.compile(r"^\W*(try (this|it|to)|can you\b|could you\b|count |pick |guess |look at|watch (this|the|how)|"
                       r"tap |hold |stare|don'?t (blink|look)|follow (the|this)|only \d+%|see if you|test yourself|"
                       r"close your|read this)", re.I),
    "question": re.compile(r"^\W*(why|how|what|who|when|where|which|is|are|do|does|did|can|could|would|should|will)\b[^.!]*\?", re.I),
    "number": re.compile(r"^\W*(about |only |over |under |nearly |just |every |the |a |an )?[$£€]?\d[\d,.]*\s?(%|x|k|m|b|st|nd|rd|th)?\b", re.I),
}


def hook_type(caption):
    """First sentence/line of the caption; first matching type or 'other'."""
    opener = re.split(r"[\n]", (caption or "").strip(), maxsplit=1)[0].strip()[:140]
    if not opener:
        return "other"
    for h in HOOKS:
        if RE[h].search(opener):
            return h
    return "other"


def num(x):
    try:
        s = str(x).strip().replace(",", "")
        return float(s) if s != "" else None
    except ValueError:
        return None


def parse_day(s):
    try:
        return datetime.datetime.fromisoformat(str(s).strip().replace("Z", "+00:00")).date()
    except ValueError:
        try:
            return datetime.datetime.strptime(str(s).strip()[:10], "%Y-%m-%d").date()
        except ValueError:
            return None


def read_rows(paths):
    rows = []
    for p in paths:
        with open(p, newline="", encoding="utf-8") as f:
            for r in csv.DictReader(f, delimiter="\t"):
                if r.get("account") or r.get("media_id"):
                    rows.append(r)
    return rows


def value(r, measure):
    """(value, measure_used) for a row."""
    v, l, c = num(r.get("views")), num(r.get("likes")), num(r.get("comments"))
    if measure == "views":
        return (v, "views") if v is not None else (l, "likes")
    if measure == "likes":
        return l, "likes"
    parts = [x for x in (l, c, num(r.get("saves")), num(r.get("shares"))) if x is not None]
    return (sum(parts) if parts else None), "engagement"


def analyse(rows, measure="views", min_age=3, today=None):
    today = today or datetime.date.today()
    by = {}
    for r in rows:
        by.setdefault(r.get("account", "?").lstrip("@"), []).append(r)
    accounts, posts = [], []
    for acct, rs in sorted(by.items()):
        # one measure per account: views only if most aged posts have it, else likes
        m = measure
        if measure == "views" and sum(1 for r in rs if num(r.get("views")) is not None) < max(MIN_AGED, len(rs) // 2):
            m = "likes"
        items = []
        for r in rs:
            v, used = value(r, m)
            d = parse_day(r.get("posted_at"))
            age = (today - d).days if d else None
            items.append(dict(account=acct, media_id=r.get("media_id", ""), type=r.get("type", ""), caption=r.get("caption", ""),
                              permalink=r.get("permalink", ""), value=v, measure=used, age=age,
                              young=(age is not None and age < min_age), hook=hook_type(r.get("caption", "")),
                              followers=num(r.get("followers")),
                              sends_per_reach=(num(r.get("shares")) / num(r.get("reach"))
                                               if num(r.get("shares")) is not None and num(r.get("reach")) else None),
                              multiple=None))
        aged = [i for i in items if not i["young"] and i["value"] is not None]
        med = statistics.median([i["value"] for i in aged]) if aged else None
        ok = len(aged) >= MIN_AGED and med
        if ok:
            for i in aged:
                i["multiple"] = i["value"] / med
        accounts.append(dict(account=acct, posts=len(items), aged=len(aged), young=sum(1 for i in items if i["young"]),
                             median=med, measure=m, ranked=bool(ok),
                             followers=max([i["followers"] for i in items if i["followers"]] or [None], key=lambda x: x or 0)))
        posts.extend(items)
    return accounts, posts


def hook_summary(posts):
    out = {}
    for p in posts:
        if p["multiple"] is not None:
            out.setdefault(p["hook"], []).append(p["multiple"])
    return {h: dict(n=len(v), median_multiple=statistics.median(v)) for h, v in out.items()}


def fmt(x):
    return "-" if x is None else (f"{x:,.0f}" if abs(x) >= 100 else f"{x:.1f}")


def render(accounts, posts, top, own=False):
    L = ["# Instagram outlier swipe file" + (" (our own account)" if own else ""), "",
         "Method: per account, the median of the measure over posts older than the minimum age; multiple = post / that median; "
         f"accounts with fewer than {MIN_AGED} aged posts are not ranked. Hook type is a regex guess on the caption opener "
         "(question, number, test, reversal, what-if; else other). Describe counts, do not paste raw tables into git.", "",
         "## Accounts", "", "| account | posts | aged | young | median | measure | ranked |", "|---|---|---|---|---|---|---|"]
    for a in accounts:
        L.append(f"| @{a['account']} | {a['posts']} | {a['aged']} | {a['young']} | {fmt(a['median'])} | {a['measure']} | "
                 f"{'yes' if a['ranked'] else 'no: under %d aged posts' % MIN_AGED} |")
    ranked = sorted([p for p in posts if p["multiple"] is not None], key=lambda p: -p["multiple"])[:top]
    L += ["", "## Top outliers" if not own else "## Our Reels by multiple over our median", "",
          "| account | multiple | hook | type | caption opener | permalink |" + (" sends/reach |" if own else ""),
          "|---|---|---|---|---|---|" + ("---|" if own else "")]
    for p in ranked:
        cap = re.sub(r"\s+", " ", p["caption"] or "")[:60].replace("|", "/")
        row = f"| @{p['account']} | {p['multiple']:.1f}x | {p['hook']} | {p['type']} | {cap} | {p['permalink']} |"
        if own:
            row += f" {'-' if p['sends_per_reach'] is None else '%.3f' % p['sends_per_reach']} |"
        L.append(row)
    if not ranked:
        L.append("| (no ranked posts) | | | | | |" + (" |" if own else ""))
    L += ["", "## Hook types (median multiple, n)", ""]
    hs = hook_summary(posts)
    if hs:
        L += ["| hook | n | median multiple |", "|---|---|---|"]
        for h, d in sorted(hs.items(), key=lambda kv: -kv[1]["median_multiple"]):
            L.append(f"| {h} | {d['n']} | {d['median_multiple']:.1f}x |")
    else:
        L.append("No ranked posts.")
    young = [p for p in posts if p["young"]]
    if young:
        L += ["", f"## Too young to rank ({len(young)})", ""]
        for p in young[:top]:
            L.append(f"- @{p['account']} {p['hook']}: {re.sub(chr(10), ' ', (p['caption'] or '')[:60])} ({p['permalink']})")
    L += ["", "## What we take, what we never copy", "",
          "- Take patterns: which hook types and framings beat an account's own median, described in our words.",
          "- Never copy a caption, first picture, number framing, structure or topic; a shared first 3 seconds is a fail.",
          "- Another channel's topics, wording and look are off limits, however well they rank.",
          "- A post is never a source for the ledger. Counts are public-page snapshots; delete raw files after 30 days.", ""]
    return "\n".join(L)


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("tsv", nargs="+")
    ap.add_argument("--measure", choices=["views", "likes", "engagement"], default="views")
    ap.add_argument("--min-age-days", type=int, default=3)
    ap.add_argument("--top", type=int, default=15)
    ap.add_argument("--out")
    ap.add_argument("--json", action="store_true")
    ap.add_argument("--own", action="store_true")
    ap.add_argument("--today", help="override today's date (tests)")
    a = ap.parse_args(argv)
    today = parse_day(a.today) if a.today else None
    accounts, posts = analyse(read_rows(a.tsv), a.measure, a.min_age_days, today)
    if a.json:
        text = json.dumps(dict(accounts=accounts, posts=[p for p in posts], hooks=hook_summary(posts)), indent=1)
    else:
        text = render(accounts, posts, a.top, a.own)
    if a.out:
        with open(a.out, "w", encoding="utf-8") as f:
            f.write(text)
        print(f"wrote {a.out}")
    else:
        print(text)
    return 0


if __name__ == "__main__":
    sys.exit(main())
