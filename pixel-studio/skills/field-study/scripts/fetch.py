#!/usr/bin/env python3
# /// script
# requires-python = ">=3.10"
# dependencies = ["youtube-transcript-api>=1.2", "pillow"]
# ///
"""Download what one needs to study how others explained a topic: metadata, transcript, top comments, storyboard frames.
usage: uv run -q --with youtube-transcript-api --with pillow python -I skills/field-study/scripts/fetch.py \
           <video-id|url>... [--out DIR] [--lang en] [--comments 100] [--replies 2] [--frames] [--refresh] [--sleep 2.5]
Writes DIR/<id>/ (default DIR = <repo>/.cache/field-study, already git-ignored; for a film use
films/<channel>/<slug>/research/field/raw/ and ignore it, see references/research/tooling.md):
  meta.json        title, channel, views, likes, comment_count, duration, upload_date, chapters, heatmap (most replayed,
                   100 bins of value 0-1), description, tags, subtitle languages, storyboard formats + fragment urls
  transcript.json  {language, is_generated, source: manual|generated, available[], segments[{start,dur,text}]}
                   Prefers a MANUAL track in --lang (en, en-GB, en-US...), then a generated one, then the video's own language.
  comments.json    top comments by YouTube's "top" sort: [{id,author,text,likes,replies_fetched,replies_capped,is_pinned,
                   by_uploader,time_text,replies:[...]}]; reply counts are a lower bound (only --replies per thread are fetched)
  frames/          with --frames: the sb0 storyboard sheets sliced into 320x180 JPEGs, frames.json = [{i, t, file}] (t = sampled
                   second). One frame per ~duration/110 s (about 10 s for an 18-minute video): a coarse view, not shot cuts.
Cached: an existing file is never re-downloaded unless --refresh. Polite: a random pause between videos, backoff on
429 / RequestBlocked, stops at IpBlocked. Needs uv: yt-dlp runs through `uvx` (not installed globally).
Untrusted data: run with python3 -I, keep DIR away from code. Research tooling, never during a render.
"""
import argparse, io, os, sys, time, datetime

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import fs_common as C


def now():
    return datetime.datetime.now(datetime.timezone.utc).isoformat(timespec="seconds")


# ---------------------------------------------------------------- yt-dlp: meta, comments, storyboards

def dump(vid, comments, replies, tries=3):
    args = ["--dump-single-json", "--skip-download"]
    if comments:
        # max_comments = total (parents + replies, or replies get no room), parents, replies (all threads), per thread, depth
        args += ["--write-comments", "--extractor-args",
                 f"youtube:max_comments={comments + comments * replies},{comments},{comments * replies},{replies},2;comment_sort=top"]
    last = None
    for k in range(tries):
        try:
            objs = C.yt_dlp_json(args + ["https://www.youtube.com/watch?v=" + vid], timeout=900)
            if objs:
                return objs[0]
        except Exception as e:
            last = e
            msg = str(e).lower()
            if "private" in msg or "unavailable" in msg or "removed" in msg or "members-only" in msg:
                break
            time.sleep(10 * 3 ** k)
    raise RuntimeError(str(last))


def meta_of(d):
    sbs = []
    for f in d.get("formats", []):
        if str(f.get("format_id", "")).startswith("sb"):
            fr = f.get("fragments") or []
            n_slots = (f.get("rows") or 1) * (f.get("columns") or 1)
            sbs.append({"format_id": f["format_id"], "width": f.get("width"), "height": f.get("height"),
                        "rows": f.get("rows"), "columns": f.get("columns"), "fragments": [
                            {"url": x["url"], "duration": x["duration"]} for x in fr],
                        "interval_s": round(fr[0]["duration"] / n_slots, 3) if fr else None})
    return {
        "id": d["id"], "url": "https://www.youtube.com/watch?v=" + d["id"], "title": d.get("title"),
        "channel": d.get("channel"), "channel_id": d.get("channel_id"), "channel_followers": d.get("channel_follower_count"),
        "views": d.get("view_count"), "likes": d.get("like_count"), "comment_count": d.get("comment_count"),
        "duration": d.get("duration"), "upload_date": d.get("upload_date"), "language": d.get("language"),
        "categories": d.get("categories"), "tags": d.get("tags") or [], "description": d.get("description"),
        "chapters": d.get("chapters") or [], "heatmap": d.get("heatmap") or [],
        "subtitle_langs": sorted((d.get("subtitles") or {}).keys()),
        "auto_caption_langs_count": len(d.get("automatic_captions") or {}),
        "storyboards": sbs, "fetched_at": now(), "yt_dlp_version": d.get("_version", {}).get("version"),
    }


def comments_of(d, replies):
    flat = d.get("comments") or []
    roots = [c for c in flat if c.get("parent") == "root"]
    kids = {}
    for c in flat:
        if c.get("parent") not in (None, "root"):
            kids.setdefault(c["parent"], []).append(c)

    def slim(c):
        return {"id": c.get("id"), "author": c.get("author"), "text": c.get("text"), "likes": c.get("like_count") or 0,
                "is_pinned": bool(c.get("is_pinned")), "by_uploader": bool(c.get("author_is_uploader")),
                "time_text": c.get("_time_text")}
    out = []
    for c in roots:
        r = kids.get(c["id"], [])
        s = slim(c)
        s.update({"replies_fetched": len(r), "replies_capped": bool(replies) and len(r) >= replies,
                  "replies": [slim(x) for x in r]})
        out.append(s)
    out.sort(key=lambda x: -x["likes"] if not x["is_pinned"] else -10 ** 12)
    return out


# ---------------------------------------------------------------- transcript

def pick_track(tlist, lang):
    """Manual in lang*, generated in lang*, then the original-language generated track, then any manual, then any."""
    tl = list(tlist)
    pref = lang.split(",")
    same = lambda t: any(t.language_code == p or t.language_code.startswith(p + "-") for p in pref)
    for want in (lambda t: not t.is_generated and same(t), lambda t: t.is_generated and same(t),
                 lambda t: t.is_generated, lambda t: not t.is_generated):
        for t in tl:
            if want(t):
                return t
    return None


def fetch_transcript(vid, lang):
    from youtube_transcript_api import YouTubeTranscriptApi, RequestBlocked, IpBlocked
    api = YouTubeTranscriptApi()
    for k in range(3):
        try:
            tl = list(api.list(vid))
            t = pick_track(tl, lang)
            if t is None:
                raise RuntimeError("no transcript track")
            f = t.fetch()
            return {"video_id": vid, "language": f.language_code, "is_generated": bool(f.is_generated),
                    "source": "generated" if f.is_generated else "manual",
                    "available": [{"language": x.language_code, "generated": bool(x.is_generated)} for x in tl],
                    "library": "youtube-transcript-api " + __import__("importlib.metadata").metadata.version("youtube-transcript-api"),
                    "fetched_at": now(),
                    "segments": [{"start": round(s.start, 3), "dur": round(s.duration, 3), "text": C.clean_caption(s.text)} for s in f]}
        except IpBlocked:
            raise
        except RequestBlocked:
            if k == 2:
                raise
            time.sleep(30 * 3 ** k)
    raise RuntimeError("unreachable")


# ---------------------------------------------------------------- storyboard frames

def fetch_frames(vdir, meta):
    from PIL import Image
    sbs = {s["format_id"]: s for s in meta.get("storyboards", [])}
    sb = sbs.get("sb0") or (max(sbs.values(), key=lambda s: s["width"] or 0) if sbs else None)
    if not sb or not sb["fragments"]:
        return 0
    fdir = os.path.join(vdir, "frames")
    os.makedirs(fdir, exist_ok=True)
    cols, rows, w, h, step = sb["columns"], sb["rows"], sb["width"], sb["height"], sb["interval_s"]
    frames, t0 = [], 0.0
    for i, fr in enumerate(sb["fragments"]):
        raw = C.http_get(fr["url"], binary=True)
        sheet = Image.open(io.BytesIO(raw)).convert("RGB")
        n = max(1, round(fr["duration"] / step))
        for k in range(min(n, cols * rows)):
            x, y = (k % cols) * w, (k // cols) * h
            if y + h > sheet.height or x + w > sheet.width:
                break
            t = t0 + k * step
            fn = f"f{len(frames):04d}.jpg"
            sheet.crop((x, y, x + w, y + h)).save(os.path.join(fdir, fn), quality=88)
            frames.append({"i": len(frames), "t": round(t, 1), "file": fn})
        t0 += fr["duration"]
        time.sleep(0.3)
    C.save(os.path.join(fdir, "frames.json"), {"format": sb["format_id"], "width": w, "height": h, "interval_s": step, "frames": frames})
    return len(frames)


# ---------------------------------------------------------------- main

def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("videos", nargs="+")
    ap.add_argument("--out", default=C.DEFAULT_CACHE)
    ap.add_argument("--lang", default="en", help="preferred transcript language(s), comma separated (default en)")
    ap.add_argument("--comments", type=int, default=100, help="top-level comments to fetch (0 = none; default 100)")
    ap.add_argument("--replies", type=int, default=2, help="replies fetched per top comment (default 2; each costs a request)")
    ap.add_argument("--frames", action="store_true", help="also fetch storyboard sheets and slice them into frames")
    ap.add_argument("--refresh", action="store_true", help="re-download even if cached")
    ap.add_argument("--sleep", type=float, default=2.5, help="mean pause between videos, seconds")
    a = ap.parse_args()

    ids = []
    for v in a.videos:
        i = C.video_id(v)
        if not i:
            print(f"# not a video id or url: {v}", file=sys.stderr)
        elif i not in ids:
            ids.append(i)
    failures = 0
    for n, vid in enumerate(ids):
        vdir = os.path.join(a.out, vid)
        P = lambda f: os.path.join(vdir, f)
        have = lambda f: os.path.exists(P(f)) and not a.refresh
        did = []
        try:
            need_c = a.comments > 0 and not have("comments.json")
            need_m = not have("meta.json") or (a.frames and not os.path.isdir(P("frames")))
            if need_m or need_c:
                d = dump(vid, a.comments if need_c else 0, a.replies)
                C.save(P("meta.json"), meta_of(d))
                did.append("meta")
                if need_c:
                    C.save(P("comments.json"), {"video_id": vid, "sort": "top", "fetched_at": now(),
                                                "total_on_video": d.get("comment_count"), "comments": comments_of(d, a.replies)})
                    did.append("comments")
            if not have("transcript.json"):
                try:
                    C.save(P("transcript.json"), fetch_transcript(vid, a.lang))
                    did.append("transcript")
                except Exception as e:
                    name = type(e).__name__
                    if name == "IpBlocked":
                        print(f"{vid}: IP BLOCKED by YouTube (transcripts). Stop, wait hours, or use another network; "
                              "fallback: yt-dlp --write-auto-subs/--write-subs --sub-format json3", file=sys.stderr)
                        return 2
                    C.save(P("transcript.json"), {"video_id": vid, "error": f"{name}: {str(e)[:200]}", "segments": [], "fetched_at": now()})
                    did.append(f"transcript FAILED ({name})")
            if a.frames and not have("frames/frames.json"):
                m = C.load(P("meta.json"))
                did.append(f"frames x{fetch_frames(vdir, m)}")
        except Exception as e:
            failures += 1
            print(f"{vid}: FAILED {type(e).__name__}: {str(e)[:300]}", file=sys.stderr)
            continue
        print(f"{vid}: {', '.join(did) or 'cached'}  -> {vdir}")
        if did and n < len(ids) - 1:
            time.sleep(max(0.5, a.sleep * (0.6 + 0.8 * (hash(vid) % 100) / 100)))
    return 1 if failures else 0


if __name__ == "__main__":
    sys.exit(main())
