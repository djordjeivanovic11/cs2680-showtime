#!/usr/bin/env python3
"""Originality check: how much of our narration repeats words already said in the studied transcripts.
usage: python3 -I skills/field-study/scripts/overlap.py <our script.md | short.js> <field dir> [--shingle 6] [--min-run 8] [--json out.json]
Short-form: our words are the plates of films/<channel>/<slug>/short.js, and a studied silent short is a folder holding plates.txt
(its on-screen words, one plate per line, typed from its frames) instead of transcript.json; a voiced short uses transcript.json.
Reads our narration the way the narration linter and voiceover do (lint_script.narration_section + strip_markup), and every
<video-id>/transcript.json under <field dir>. Normalises both (lowercase, apostrophes dropped, punctuation and music tags
removed, numbers kept) and reports, per studied video:
  - the share of OUR n-word shingles (default 6) that also occur in that transcript, and the longest common run of words;
  - every shared run of --min-run words or more (default 8), with where it sits in our script (beat) and the video's time;
  - shingles made only of stop words or of stock phrases ("one of the most", "at the end of the day") do not count:
    a shingle must hold at least 3 distinct content words outside the stop words and outside any stock phrase.
Verdict per video: ALARM (a run of 12+ words, or 5%+ shared shingles), LOOK (a run of --min-run+ words or 2%+), ok. Our wording
must come from our own ledger and voice (skills/human-voice); a shared run is rewritten from its fact, never lightly edited.
Facts are not owned: a shared number or name is fine, a shared sentence is not. Auto-caption transcripts compare the same
way (no punctuation needed). Exit code 1 when any ALARM. Stdlib only. Research tooling; never used in a render.
"""
import argparse, json, os, re, sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
sys.path.insert(0, os.path.join(HERE, "..", "..", "narration", "scripts"))
import fs_common as C
import lint_script as L

STOP = set("""a an the and or but so if then than that this these those it its it's i you we they he she them us me my your our their his her
of to in on at by for with from as is are was were be been being am do does did done have has had having not no yes can could will would
should shall may might must just very really also too there here what which who whom whose when where why how about into out up down over
under again more most some any each other such only own same s t don doesn didn won isn aren wasn weren""".split())
BOILERPLATE = [
    "one of the most", "at the end of the day", "in this video", "thanks for watching", "let's get started", "the rest of the",
    "a lot of", "as well as", "going to be", "is going to", "you can see", "if you want to", "we're going to", "we are going to",
    "the fact that", "in order to", "it turns out that", "turns out that", "the end of the", "at the same time", "for the first time",
    "on the other hand", "in the case of", "by the way", "you might be", "what happens if", "how does it work",
]
NOISE = re.compile(r"\[[^\]]{0,40}\]|>>+|[♪♫]")


def norm_words(text):
    text = NOISE.sub(" ", text).lower().replace("’", "'").replace("’", "'")
    text = re.sub(r"(\d),(\d)", r"\1\2", text)
    text = text.replace("'", "")
    return re.findall(r"[a-z0-9]+", text)


def our_text(path):
    raw = open(path, encoding="utf-8").read()
    if path.endswith(".js"):  # a short's beat sheet: the plates are the words, one "beat" per plate
        out = []
        for k, arr in enumerate(re.findall(r"plate\s*:\s*\[(.*?)\]", raw, re.S), 1):
            line = " ".join(a or b or c for a, b, c in re.findall(r"\"((?:[^\"\\]|\\.)*)\"|'((?:[^'\\]|\\.)*)'|`([^`]*)`", arr))
            out += [(w, f"b{k}") for w in norm_words(line)]
        return out
    sec = L.narration_section(raw)
    whole = sec is None
    sec = raw if whole else sec
    beats = L.beat_table(sec) if not whole else [(None, "", L.strip_markup(sec, True))]
    out = []  # (word, beat)
    for beat, _, spoken in beats:
        out += [(w, beat) for w in norm_words(spoken)]
    return out


BOILER_WORDS = [b.replace("'", "").split() for b in BOILERPLATE]


def stock_mask(words):
    """Indices of words that sit inside a stock phrase ("at the end of the day"): they never count as content."""
    m = set()
    for b in BOILER_WORDS:
        n = len(b)
        for i in range(len(words) - n + 1):
            if words[i:i + n] == b:
                m.update(range(i, i + n))
    return m


def ok_span(words, i, n, mask):
    """A span counts only with at least 3 distinct content words outside stop words and stock phrases."""
    return len({words[j] for j in range(i, i + n) if j not in mask and words[j] not in STOP}) >= 3


def shingles(words, k):
    return [tuple(words[i:i + k]) for i in range(len(words) - k + 1)]


def runs(ours, theirs, min_run, mask=frozenset()):
    """Maximal common runs of >= min_run words: [(i, j, length)] by longest-match extension from shared shingles."""
    k = min_run
    idx = {}
    for j in range(len(theirs) - k + 1):
        idx.setdefault(tuple(theirs[j:j + k]), []).append(j)
    found, covered = [], set()
    i = 0
    while i <= len(ours) - k:
        best = None
        for j in idx.get(tuple(ours[i:i + k]), []):
            n = k
            while i + n < len(ours) and j + n < len(theirs) and ours[i + n] == theirs[j + n]:
                n += 1
            if best is None or n > best[2]:
                best = (i, j, n)
        if best and ok_span(ours, best[0], best[2], mask):
            found.append(best)
            i += best[2]
        else:
            i += 1
    return found


def longest(ours, theirs):
    """Longest common run of words, any length (stop words included), plain DP over positions."""
    pos = {}
    for j, w in enumerate(theirs):
        pos.setdefault(w, []).append(j)
    best, bi, bj = 0, 0, 0
    prev = {}
    for i, w in enumerate(ours):
        cur = {}
        for j in pos.get(w, []):
            cur[j] = prev.get(j - 1, 0) + 1
            if cur[j] > best:
                best, bi, bj = cur[j], i - cur[j] + 1, j - cur[j] + 1
        prev = cur
    return best, bi, bj


def time_of(tr, wi):
    """Transcript time of the wi-th normalised word."""
    n = 0
    for s in tr["segments"]:
        c = len(norm_words(s["text"]))
        if n + c > wi:
            return s["start"]
        n += c
    return None


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("script")
    ap.add_argument("field")
    ap.add_argument("--shingle", type=int, default=6)
    ap.add_argument("--min-run", type=int, default=8)
    ap.add_argument("--json")
    a = ap.parse_args()
    ours = our_text(a.script)
    ow = [w for w, _ in ours]
    mask = stock_mask(ow)
    osh = [s for i, s in enumerate(shingles(ow, a.shingle)) if ok_span(ow, i, a.shingle, mask)]
    fd = os.path.abspath(a.field)
    if not os.path.isdir(fd):
        sys.exit(f"no such folder: {fd} (run fetch.py first)")
    has = lambda d: os.path.exists(os.path.join(d, "transcript.json")) or os.path.exists(os.path.join(d, "plates.txt"))
    vdirs = [fd] if has(fd) else sorted(os.path.join(fd, x) for x in os.listdir(fd) if has(os.path.join(fd, x)))
    report, alarm = [], False
    print(f"# Overlap: {a.script}\nour narration: {len(ow)} words, {len(osh)} countable {a.shingle}-word shingles; field: {len(vdirs)} transcripts\n")
    print("| video | shared shingles | share | longest run (words) | runs >= %d | verdict |\n|---|---|---|---|---|---|" % a.min_run)
    details = []
    for v in vdirs:
        tr, meta = C.load(os.path.join(v, "transcript.json")), C.load(os.path.join(v, "meta.json"), {})
        pl = os.path.join(v, "plates.txt")
        if not tr and os.path.exists(pl):  # a silent short: its on-screen words, one plate per line, typed from its frames
            tr = {"segments": [{"text": l.strip(), "start": i} for i, l in enumerate(open(pl, encoding="utf-8")) if l.strip()]}
        if not tr or not tr.get("segments"):
            continue
        tw = norm_words(" ".join(s["text"] for s in tr["segments"]))
        tset = set(shingles(tw, a.shingle))
        shared = sum(1 for s in osh if s in tset)
        share = shared / len(osh) if osh else 0
        lw, li, lj = longest(ow, tw)
        rs = runs(ow, tw, a.min_run, mask)
        top = max([r[2] for r in rs], default=0)
        verdict = "ALARM" if top >= 12 or share >= 0.05 else "LOOK" if rs or share >= 0.02 else "ok"
        alarm |= verdict == "ALARM"
        name = f'{meta.get("channel", "?")[:16]}: {meta.get("title", os.path.basename(v))[:36]}'.replace("|", "/")
        print(f"| {os.path.basename(v)} {name} | {shared} | {100 * share:.1f}% | {lw} | {len(rs)} | {verdict} |")
        d = {"id": os.path.basename(v), "title": meta.get("title"), "shared_shingles": shared, "share": round(share, 4),
             "longest_run_words": lw, "longest_run_text": " ".join(tw[lj:lj + lw]) if lw >= 4 else "",
             "runs": [{"words": n, "beat": ours[i][1], "their_time_s": time_of(tr, j), "text": " ".join(ow[i:i + n])} for i, j, n in rs],
             "verdict": verdict}
        details.append(d)
    for d in details:
        if d["runs"] or d["longest_run_words"] >= 6:
            print(f'\n## {d["id"]} ({d["title"]})')
            if d["longest_run_words"] >= 6:
                print(f'- longest run, {d["longest_run_words"]} words: "{d["longest_run_text"]}"')
            for r in d["runs"]:
                print(f'- {r["words"]} words in our beat {r["beat"]}, their {r["their_time_s"]} s: "{r["text"]}"')
    if a.json:
        C.save(a.json, {"script": a.script, "our_words": len(ow), "videos": details})
    sys.exit(1 if alarm else 0)


if __name__ == "__main__":
    main()
