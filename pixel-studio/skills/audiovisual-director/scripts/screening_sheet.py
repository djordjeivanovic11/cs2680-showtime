#!/usr/bin/env python3
"""Prepare a screening sheet for a film folder. It judges nothing.

Reads <film>/audio/timing.json and <film>/script.md (plus
<film>/narration/attention.md if present) and writes
<film>/review/<gate>/screening-sheet.md: one row per beat with start and end
time, spoken text, the visual note, and the reasons the interval must be
rewatched (opening 60 s, act joins, attention flags, holds over 8 s, last
minute). With --clips and ffmpeg installed, cuts short clips from
<film>/out/film.mp4 into <film>/out/screening/.

Short-form mode (no script.md; audio/timing.json written by toolkits/pixel-space/tools/beatsheet.mjs, source "beatsheet"):
the "Spoken" column holds the beat's on-screen plate words, and the thresholds become opening 3 s, hold 3.5 s, last 5 s.

Usage: screening_sheet.py <film-dir> [--gate animatic] [--timing FILE] [--clips] [--pad 2]

--timing defaults to <film>/audio/timing.json. A timing file marked synthetic
(an estimate made before any voice exists) is labelled ESTIMATED in the sheet.
"""
import argparse
import json
import os
import re
import shutil
import subprocess
import sys

HOLD_LIMIT = 8.0
OPENING = 60.0
LAST = 60.0

TOKEN = re.compile(r'\[b(\d+[a-z]*)\]|\[act:(\d+)\s+"([^"]*)"\]')
VISUAL = re.compile(r'\{([^{}]*)\}')
PAUSE = re.compile(r'^pause\s+([0-9.]+)s?$')
CLAIM = re.compile(r'\[c[0-9][^\]]*\]')


def fmt(t):
    if t is None:
        return "?"
    m, s = divmod(t, 60)
    return "%d:%04.1f" % (int(m), s)


def parse_script(text):
    """Return a list of events: ('act', n, title) and ('beat', id, visual, spoken, pause)."""
    i = text.find("## Narration")
    body = text[i + len("## Narration"):] if i >= 0 else text
    events = []
    matches = list(TOKEN.finditer(body))
    for k, m in enumerate(matches):
        end = matches[k + 1].start() if k + 1 < len(matches) else len(body)
        if m.group(2) is not None:
            events.append(("act", int(m.group(2)), m.group(3)))
            continue
        chunk = body[m.end():end]
        visuals, pause = [], 0.0
        for v in VISUAL.findall(chunk):
            pm = PAUSE.match(v.strip())
            if pm:
                pause += float(pm.group(1))
            else:
                visuals.append(v.strip())
        spoken = VISUAL.sub(" ", chunk)
        spoken = CLAIM.sub("", spoken)
        spoken = re.sub(r"\s+", " ", spoken).strip()
        events.append(("beat", m.group(1), " / ".join(visuals), spoken, pause))
    return events


def parse_attention(path):
    """Return a list of (kind, text, beat_ids, (t0, t1) or None)."""
    flags = []
    if not os.path.exists(path):
        return flags
    for line in open(path, encoding="utf-8"):
        m = re.match(r"\s*-\s+\*\*([A-Z-]+)\*\*\s+(\d+):(\d+):\s*(.*)", line)
        if not m:
            continue
        kind, mm, ss, rest = m.group(1), int(m.group(2)), int(m.group(3)), m.group(4)
        t0 = mm * 60 + ss
        ids = re.findall(r"\bb(\d+[a-z]*)\b", rest)
        rng = re.search(r"(\d+):(\d+)-(\d+):(\d+)", rest)
        if rng:
            a = int(rng.group(1)) * 60 + int(rng.group(2))
            b = int(rng.group(3)) * 60 + int(rng.group(4))
            window = (a, b)
        else:
            window = (t0, t0 + 15)
        flags.append((kind, rest, ids, window))
    return flags


def build_rows(events, timing, flags):
    beats = timing["beats"]
    duration = float(timing["duration"])
    rows, act = [], None
    for ev in events:
        if ev[0] == "act":
            act = ev
            continue
        _, bid, visual, spoken, pause = ev
        t = beats.get("b" + bid)
        rows.append({"id": "b" + bid, "start": t, "end": None, "spoken": spoken,
                     "visual": visual, "pause": pause, "reasons": [],
                     "act": act})
    # act joins: first beat after each act marker, and the beat before it
    prev_act = None
    for i, r in enumerate(rows):
        if r["act"] is not prev_act:
            if prev_act is not None or i > 0:
                r["reasons"].append("act join (act %s opens)" % r["act"][1])
                if i > 0:
                    rows[i - 1]["reasons"].append("act join (closes before act %s)" % r["act"][1])
            prev_act = r["act"]
    # end times: next beat with a known start, else film duration
    for i, r in enumerate(rows):
        nxt = None
        for q in rows[i + 1:]:
            if q["start"] is not None:
                nxt = q["start"]
                break
        r["end"] = nxt if nxt is not None else duration
    for r in rows:
        s, e = r["start"], r["end"]
        if s is None:
            r["reasons"].append("no timing entry (check the id in timing.json)")
            continue
        if s < OPENING:
            r["reasons"].append("opening" if OPENING < 60 else "opening 60 s")
        if e > duration - LAST:
            r["reasons"].append("last beats" if LAST < 60 else "last minute")
        if e - s > HOLD_LIMIT:
            r["reasons"].append("hold %.1f s" % (e - s))
        for kind, text, ids, (a, b) in flags:
            hit = (r["id"][1:] in ids) if ids else (s < b and e > a)
            if hit:
                r["reasons"].append("attention %s" % kind)
    return rows, duration


def esc(s):
    return s.replace("|", "\\|").replace("\n", " ")


def write_sheet(film, gate, rows, duration, flags, estimated=False):
    out_dir = os.path.join(film, "review", gate)
    os.makedirs(out_dir, exist_ok=True)
    path = os.path.join(out_dir, "screening-sheet.md")
    marked = [r for r in rows if r["reasons"]]
    lines = [
        "# Screening sheet: %s, gate %s" % (os.path.basename(os.path.abspath(film)), gate),
        "",
        "Prepared from the timing file (duration %s), script.md%s." % (
            fmt(duration), " and narration/attention.md" if flags else ""),
        "This sheet prepares a screening. It judges nothing: it does not say whether",
        "voice and picture work together. A reviewer must watch and listen, then write",
        "the audiovisual report. Rows marked REWATCH are the intervals the method requires.",
        "",
        ("TIMING IS ESTIMATED: no voice exists for this timing file; times are not those of a voiced artifact." if estimated else "Timing source: recorded narration."),
        "",
        "%d beats, %d marked for rewatch." % (len(rows), len(marked)),
        "",
        "| Beat | Start | End | Spoken | Visual note | Rewatch because |",
        "|---|---|---|---|---|---|",
    ]
    for r in rows:
        why = "REWATCH: " + "; ".join(dict.fromkeys(r["reasons"])) if r["reasons"] else ""
        spoken = r["spoken"] + (" {pause %gs}" % r["pause"] if r["pause"] else "")
        lines.append("| %s | %s | %s | %s | %s | %s |" % (
            r["id"], fmt(r["start"]), fmt(r["end"]), esc(spoken), esc(r["visual"]), esc(why)))
    with open(path, "w", encoding="utf-8") as f:
        f.write("\n".join(lines) + "\n")
    return path


def intervals(rows, pad, duration):
    spans = sorted((max(0.0, r["start"] - pad), min(duration, r["end"] + pad))
                   for r in rows if r["reasons"] and r["start"] is not None)
    merged = []
    for a, b in spans:
        if merged and a <= merged[-1][1]:
            merged[-1][1] = max(merged[-1][1], b)
        else:
            merged.append([a, b])
    return merged


def cut_clips(film, rows, duration, pad, max_len=45.0):
    ff = shutil.which("ffmpeg")
    src = os.path.join(film, "out", "film.mp4")
    if not ff:
        print("ffmpeg not found: clips skipped")
        return []
    if not os.path.exists(src):
        print("out/film.mp4 not found: clips skipped")
        return []
    dest = os.path.join(film, "out", "screening")
    os.makedirs(dest, exist_ok=True)
    made = []
    n = 0
    for a, b in intervals(rows, pad, duration):
        while a < b:
            c = min(b, a + max_len)
            n += 1
            name = os.path.join(dest, "clip-%03d-%s.mp4" % (n, fmt(a).replace(":", "m").replace(".", "s")))
            cmd = [ff, "-v", "error", "-y", "-ss", "%.2f" % a, "-t", "%.2f" % (c - a),
                   "-i", src, "-c:v", "libx264", "-crf", "20", "-vf", "scale=1280:-2",
                   "-c:a", "aac", name]
            if subprocess.run(cmd).returncode == 0:
                made.append(name)
            a = c
    return made


def short_events(timing):
    """Events for a no-narration short (timing.json from the beat sheet): each beat's plate words stand in for the spoken text."""
    by = {}
    for w in timing.get("words", []):
        by.setdefault(w.get("chunk"), []).append(w["w"])
    ids = sorted(timing["beats"], key=lambda k: timing["beats"][k])
    return [("beat", i[1:], "", " ".join(by.get(i, [])), 0.0) for i in ids]


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("film")
    ap.add_argument("--gate", default="animatic")
    ap.add_argument("--timing", default=None)
    ap.add_argument("--clips", action="store_true")
    ap.add_argument("--pad", type=float, default=2.0)
    a = ap.parse_args(argv)
    tpath = a.timing or os.path.join(a.film, "audio", "timing.json")
    spath = os.path.join(a.film, "script.md")
    if not os.path.exists(tpath):
        print("missing " + tpath, file=sys.stderr)
        return 2
    timing = json.load(open(tpath, encoding="utf-8"))
    if timing.get("source") == "beatsheet":
        # Short-form: no narration. The plates are the words; a short is judged on its first 3 s,
        # a 3.5 s hold, and its last 5 s, with the sound on and off.
        global HOLD_LIMIT, OPENING, LAST
        HOLD_LIMIT, OPENING, LAST = 3.5, 3.0, 5.0
        events = short_events(timing)
    elif not os.path.exists(spath):
        print("missing " + spath, file=sys.stderr)
        return 2
    else:
        events = parse_script(open(spath, encoding="utf-8").read())
    flags = parse_attention(os.path.join(a.film, "narration", "attention.md"))
    rows, duration = build_rows(events, timing, flags)
    path = write_sheet(a.film, a.gate, rows, duration, flags,
                       estimated=bool(timing.get("synthetic")))
    print("wrote " + path)
    if a.clips:
        for c in cut_clips(a.film, rows, duration, a.pad):
            print("clip " + c)
    return 0


if __name__ == "__main__":
    sys.exit(main())
