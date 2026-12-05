#!/usr/bin/env python3
"""Instagram caption check (pre-publish). A rule check, not a judge of quality.

Usage:
    python3 -I skills/virality/instagram/scripts/caption_check.py films/why-arcade/<slug> [--json]
    python3 -I skills/virality/instagram/scripts/caption_check.py <publish.md | captions.md | caption.txt>

Reads the `## Instagram Reels` section of <film>/publish.md (else captions.md; a plain text file is read whole;
the `Cover:` line and headings are skipped). Checks, each FAIL or WARN:

  FAIL  the topic noun is missing from the first 125 characters (what the feed shows before "more")
  WARN  the first 125 characters cut a sentence mid-way (line 1 does not read complete) or line 1 is no
        question or claim (starts with "source", a hashtag, or is empty)
  FAIL  more than 5 hashtags;  WARN  the first hashtag is not the topic noun
  FAIL  a link (http, www, .com)
  FAIL  bait or begging: comment, follow for, link in bio, tag a friend, wait for it, part 2, ...
  FAIL  "AI" in viewer-facing copy (WARN when AI is the film's own topic; made-with-AI wording always FAILS)

Topic words come from the film's short.js `question` (else `title`, else publish.md's heading).
Exit 1 on any FAIL, else 0 (WARN prints but passes).
"""
import argparse
import json
import os
import re
import sys

STOP = set("""a an the and or but of to in on at for with from by as is are was were be it its this that you your do does
did can what why how if so not no just about into out up down over than then isn't don't doesn't can't isnt dont
doesnt cant ever one two have has had get got make made""".split())
GENERIC = {"happens", "happen", "actually", "feel", "feels", "work", "works", "catch", "stop", "stops", "take", "takes",
           "need", "needs", "look", "looks", "mean", "means", "much", "many", "long", "fast", "heavy", "loud"}
BAIT = [r"\bcomment\b", r"follow (me )?for", r"\blink in (my )?bio\b", r"\btag (a|your|someone|2|two)\b", r"\bwait for it\b",
        r"\bpart (2|two)\b", r"\bfollow (me|us|for)\b", r"\bsave this\b", r"\bshare (this|with)\b", r"\bsend this to\b",
        r"\bdouble tap\b", r"\bsmash (that|the)\b", r"\bsubscribe\b", r"\bturn on notifications\b", r"\bgiveaway\b",
        r"\blike (and|&) (follow|share)\b", r"\byou won'?t believe\b"]
HASHTAG = re.compile(r"#\w+")


def stem(w):
    return w[:5] if len(w) > 5 else w


def words(s):
    return re.findall(r"[a-z0-9']+", s.lower())


def topic_words(path_dir, text_hint=""):
    q = ""
    sj = os.path.join(path_dir, "short.js") if path_dir else ""
    if sj and os.path.isfile(sj):
        src = open(sj, encoding="utf-8").read()
        m = re.search(r'\bquestion:\s*"([^"]*)"', src) or re.search(r'\btitle:\s*"([^"]*)"', src)
        q = m.group(1) if m else ""
    q = q or text_hint
    ws = [w for w in words(q) if w not in STOP and (len(w) > 2 or w == "ai")]
    return [w for w in ws if w not in GENERIC] or ws


def _section(raw):
    """The Instagram caption section: prefer a heading naming caption or Reels, never a cover-only one."""
    secs = re.findall(r"^##\s*(Instagram[^\n]*)\n(.*?)(?=^##\s|\Z)", raw, re.S | re.M)
    secs = [x for x in secs if "cover" not in x[0].lower() or "caption" in x[0].lower()] or secs
    for h, b in secs:
        if re.search(r"caption|reel", h, re.I):
            return b
    return secs[0][1] if secs else None


def read_caption(path):
    """Returns (caption text, film dir or None, heading hint). A film dir is searched in order: publish.md, then
    publish.generated.md (written by short.mjs from short.js `publish`), then captions.md; each needs an
    `## Instagram` section. A file path is read by section when it has one, else whole (plain text)."""
    hint, body = "", None
    if os.path.isdir(path):
        film_dir = path
        for name in ("publish.md", "publish.generated.md", "captions.md"):
            f = os.path.join(path, name)
            if os.path.isfile(f):
                raw = open(f, encoding="utf-8").read()
                h = re.search(r"^#\s.*?:\s*(.+)$", raw, re.M)
                hint = hint or (h.group(1) if h else "")
                body = _section(raw)
                if body and re.sub(r"(?im)^(cover[^\n]*|never post[^\n]*)$", "", body).strip():
                    break
                body = None
    else:
        film_dir = os.path.dirname(os.path.abspath(path))
        raw = open(path, encoding="utf-8").read()
        h = re.search(r"^#\s.*?:\s*(.+)$", raw, re.M)
        hint = h.group(1) if h else ""
        body = _section(raw) or raw
    if body is None:
        return "", film_dir, hint
    keep = [l.rstrip() for l in body.splitlines()
            if l.strip() and not l.lower().startswith(("cover:", "cover frame:", "never post", "send line:"))
            and not re.match(r"^#{1,6}\s", l)]
    keep = [re.sub(r"^hashtags:\s*", "", l, flags=re.I) for l in keep]
    return "\n".join(keep).strip(), film_dir, hint


def analyse(path):
    cap, film_dir, hint = read_caption(path)
    tw = topic_words(film_dir, hint)
    if not tw:  # no short.js or heading: the caption's own first line stands in
        tw = topic_words(None, re.split(r"[.?!\n]", cap)[0] if cap else "")
    res = []
    if not cap:
        return {"film": os.path.basename((film_dir or path).rstrip("/")), "status": "WARN", "topic": tw,
                "checks": [{"level": "WARN", "check": "caption", "note": "no `## Instagram` caption found in publish.md, publish.generated.md or captions.md (nothing to check yet)"}]}
    # the caption's text lines (not hashtag-only lines) and its hashtags
    tags = HASHTAG.findall(cap)
    text_lines = [l for l in cap.splitlines() if l.strip() and not re.fullmatch(r"(\s*#\w+)+\s*", l)]
    body = "\n".join(text_lines)
    head = body[:125]

    # topic noun in the first 125 characters
    hs = {stem(w) for w in words(head)}
    hit = [t for t in tw if stem(t) in hs]
    if hit:
        res.append(("PASS", "topic noun", f"in the first 125 characters ({', '.join(hit)})"))
    else:
        res.append(("FAIL", "topic noun", f"none of {', '.join(tw) or '(no topic words found)'} in the first 125 characters: {head!r}"))

    # reads complete: line 1 ends inside 125 chars, or the cut falls on a sentence end
    first = text_lines[0] if text_lines else ""
    if len(first) <= 125 or re.search(r"[.?!:;]\s", first[:125]) or re.search(r"[.?!]$", head):
        res.append(("PASS", "reads complete", "line 1 or its first sentence fits before \"more\""))
    else:
        res.append(("WARN", "reads complete", f"line 1 runs past 125 characters with no sentence end: ...{head[-40:]!r}"))
    if not first or first.lower().startswith(("source", "#")):
        res.append(("WARN", "line 1", "line 1 should be the question or the claim, not a source or hashtag"))
    elif len(words(first)) < 4:
        res.append(("WARN", "line 1", "line 1 is too short to be a question or a claim"))
    else:
        res.append(("PASS", "line 1", "question or claim"))

    # hashtags
    if len(tags) > 5:
        res.append(("FAIL", "hashtags", f"{len(tags)} hashtags (at most 5)"))
    else:
        res.append(("PASS", "hashtags", f"{len(tags)} (at most 5)"))
    if tags and tw and not any(stem(t) in stem(tags[0][1:].lower()) or stem(tags[0][1:].lower()) in stem(t)
                               for t in tw) and not any(t in tags[0].lower() for t in tw):
        res.append(("WARN", "first hashtag", f"{tags[0]} is not the topic noun ({', '.join(tw)})"))
    elif tags:
        res.append(("PASS", "first hashtag", f"{tags[0]} names the topic"))
    else:
        res.append(("WARN", "first hashtag", "no hashtags (search reads the first one)"))

    # links, bait, AI
    if re.search(r"https?://|www\.|\b[\w-]+\.(com|net|org|io|co)\b", cap, re.I):
        res.append(("FAIL", "links", "a link in the caption (not clickable)"))
    bait = [p for p in BAIT if re.search(p, cap, re.I)]
    if bait:
        res.append(("FAIL", "bait or CTA", "matches: " + ", ".join(re.sub(r"\\b|\\", "", b) for b in bait)))
    if re.search(r"\b(made|created|generated|drawn|written|powered) (with|by) (an? )?(ai|a\.i\.|artificial intelligence)\b|\bai[- ](made|generated)\b", cap, re.I):
        res.append(("FAIL", "AI", "AI attribution in viewer-facing copy"))
    elif re.search(r"\bAI\b|\bartificial intelligence\b", cap, re.I):
        if any(t in ("ai", "chatbot", "chatgpt", "gemini", "claude") for t in tw):
            res.append(("WARN", "AI", "AI appears as the film's topic, not as credit: check the wording"))
        else:
            res.append(("FAIL", "AI", "\"AI\" in viewer-facing copy"))
    status = "FAIL" if any(l == "FAIL" for l, _, _ in res) else ("WARN" if any(l == "WARN" for l, _, _ in res) else "PASS")
    return {"film": os.path.basename((film_dir or path).rstrip("/")), "status": status, "topic": tw,
            "first_125": head, "checks": [{"level": l, "check": c, "note": n} for l, c, n in res]}


def report(r):
    out = [f"{r['status']}  {r['film']}  (topic: {', '.join(r['topic'])})"]
    for c in r["checks"]:
        if c["level"] != "PASS":
            out.append(f"    {c['level']:4} {c['check']}: {c['note']}")
    return "\n".join(out)


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("path")
    ap.add_argument("--json", action="store_true")
    a = ap.parse_args()
    r = analyse(a.path)
    print(json.dumps(r, indent=2) if a.json else report(r))
    sys.exit(1 if r["status"] == "FAIL" else 0)


if __name__ == "__main__":
    main()
