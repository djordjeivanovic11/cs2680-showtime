#!/usr/bin/env python3
"""List a YouTube channel's uploads: id, views, age, title (for studying what a channel's thumbnails do).
usage: python3 -I skills/thumbnail/scripts/study/channel.py @handle [--popular] [--download DIR] [--top N] > list.tsv
Outlier method: median views of the latest ~30 uploads older than
2 weeks; rank by views/median; compare the top 6 with the bottom 6 of the same channel.
Research tooling: network on purpose; never used during a render. Scrapes youtube.com page data, which can change.
--popular sorts by most popular (uses the page's 'Popular' chip continuation)
--download saves hqdefault (480x360) and mqdefault (320x180) jpgs for the top N to DIR/<handle>/
"""
import json, re, sys, urllib.request, os
UA = {"User-Agent": "Mozilla/5.0 (Macintosh) thumbnail-research", "Accept-Language": "en-US,en"}
def get(url, data=None):
    req = urllib.request.Request(url, data=data, headers={**UA, **({"Content-Type": "application/json"} if data else {})})
    return urllib.request.urlopen(req, timeout=30).read().decode("utf-8", "replace")
def initial(html):
    m = re.search(r"var ytInitialData = (\{.*?\});</script>", html, re.S)
    return json.loads(m.group(1))
def walk(o, key):
    if isinstance(o, dict):
        for k, v in o.items():
            if k == key: yield v
            yield from walk(v, key)
    elif isinstance(o, list):
        for v in o: yield from walk(v, key)
def parse_views(s):
    s = (s or "").replace(",", "").lower()
    s = s.replace(" thousand", "k").replace(" million", "m").replace(" billion", "b")
    m = re.search(r"([\d.]+)\s*([kmb]?)", s)
    if not m: return 0
    return int(float(m.group(1)) * {"": 1, "k": 1e3, "m": 1e6, "b": 1e9}[m.group(2)])
def videos(data):
    out = []
    for r in walk(data, "lockupViewModel"):
        vid = r.get("contentId")
        meta = r.get("metadata", {}).get("lockupMetadataViewModel", {})
        title = meta.get("title", {}).get("content", "")
        parts = [p for row in walk(meta, "metadataRows") for x in row for p in x.get("metadataParts", [])]
        rows = [p.get("text", {}).get("content", "") for p in parts]
        views = next((p.get("accessibilityLabel", "") or p.get("text", {}).get("content", "") for p in parts if "view" in (p.get("accessibilityLabel", "") + p.get("text", {}).get("content", ""))), ""); age = next((t for t in rows if "ago" in t), "")
        out.append((vid, title, views, age))
    for r in walk(data, "videoRenderer"):
        out.append((r.get("videoId"), "".join(x.get("text", "") for x in r.get("title", {}).get("runs", [])),
                    r.get("viewCountText", {}).get("simpleText", ""), r.get("publishedTimeText", {}).get("simpleText", "")))
    seen, uniq = set(), []
    for v in out:
        if v[0] and v[0] not in seen: seen.add(v[0]); uniq.append(v)
    return uniq
def main():
    a = sys.argv[1:]; handle = a[0]; popular = "--popular" in a
    top = int(a[a.index("--top") + 1]) if "--top" in a else 30
    html = get(f"https://www.youtube.com/{handle}/videos")
    data = initial(html)
    if popular:
        key = re.search(r'"INNERTUBE_API_KEY":"([^"]+)"', html).group(1)
        ver = re.search(r'"INNERTUBE_CLIENT_VERSION":"([^"]+)"', html).group(1)
        tok = None
        for chip in walk(data, "chipViewModel"):
            if "opular" in json.dumps(chip):
                tok = next(walk(chip, "token"), None); break
        if not tok:
            for chip in walk(data, "chipCloudChipRenderer"):
                if "opular" in json.dumps(chip): tok = next(walk(chip, "token"), None); break
        if tok:
            body = json.dumps({"context": {"client": {"clientName": "WEB", "clientVersion": ver, "hl": "en"}}, "continuation": tok}).encode()
            data = json.loads(get(f"https://www.youtube.com/youtubei/v1/browse?key={key}", body))
        else:
            print("# popular chip not found; showing latest", file=sys.stderr)
    vs = videos(data)[:top]
    for vid, title, views, age in vs:
        print(f"{vid}\t{parse_views(views)}\t{age}\t{title}")
    if "--download" in a:
        d = os.path.join(a[a.index("--download") + 1], handle.strip("@"))
        os.makedirs(d, exist_ok=True)
        for vid, *_ in vs:
            for q in ("hqdefault", "mqdefault"):
                try:
                    urllib.request.urlretrieve(f"https://i.ytimg.com/vi/{vid}/{q}.jpg", os.path.join(d, f"{vid}-{q}.jpg"))
                except Exception as e: print("#", vid, q, e, file=sys.stderr)
main()
