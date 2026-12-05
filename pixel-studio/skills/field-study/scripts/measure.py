#!/usr/bin/env python3
# /// script
# requires-python = ">=3.10"
# dependencies = ["pillow"]
# ///
"""Measure the studied videos with the same instrument as our own scripts, and print one comparable table.
usage: uv run -q --with pillow python -I skills/field-study/scripts/measure.py <field dir> [--ours script.md]... [--json out.json] [--md out.md]
       (pillow is only needed when a video has frames/; without it the visual column is skipped; plain python3 -I works then)
<field dir> holds <video-id>/{meta,transcript,comments}.json from fetch.py (a single <video-id> dir also works).
--ours measures our own narration (the narration linter's parser; real timing from audio/timing.json next to the script
when present, else 150 wpm) as extra rows, so the field and our script sit in one table.

Same instrument: skills/human-voice/scripts/tells.py scan() runs on each transcript (rhythm, questions, tell rules,
repeats), exactly as on our script. What is valid depends on the captions:
  MANUAL captions (punctuated, capitalised): everything below.
  AUTO captions (no punctuation, lowercase, no sentence boundaries): only wpm, per-minute pace, pronoun/connective/number
  rates, chapters, heatmap, visuals. Sentence length, questions, "first ?" and the tells rules are shown as '-' (invalid).
Columns: wpm (words / video duration; sd = spread of the per-minute wpm), first ? (seconds and words before the first spoken
question), mean sentence and share of 16+ word sentences, q/min, you/we/I per 100 words, connectives per 100 words
(because, so, but, since, if... a proxy for linked reasoning), numbers per minute, chapters, tell flags per 10 min
(ERROR+WARN from tells.py; the field's baseline for the same scan), vis = share of ~5-10 s storyboard steps whose
picture changed (a floor, not a cut rate; coarse sampling).
Heatmap ("most replayed", 100 bins) peaks are mapped to what was said in and just before the bin. Output: markdown on stdout,
full numbers in JSON. Research tooling; never used in a render.
"""
import argparse, json, math, os, re, statistics, sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
sys.path.insert(0, os.path.join(HERE, "..", "..", "human-voice", "scripts"))
import fs_common as C
import tells as T          # tells.py (and through it lint_script.py): the instrument our own scripts are measured with
L = T.L

NUMBER_WORDS = set("zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen "
                   "eighteen nineteen twenty thirty forty fifty sixty seventy eighty ninety hundred thousand million billion trillion".split())
CONNECT = re.compile(r"\b(because|so|but|since|therefore|though|although|unless|instead|whereas|which means|that's why|if|then)\b", re.I)
YOU = re.compile(r"\b(you|your|you're|you'll|you've|you'd|yours|yourself)\b", re.I)
WE = re.compile(r"\b(we|our|us|we're|we'll|we've|let's|ours)\b", re.I)
I_ = re.compile(r"\b(i|i'm|i'll|i've|i'd|me|my|mine|myself)\b", re.I)
NOISE = re.compile(r"\[[^\]]{0,40}\]|\([^)]{0,30}(?:music|applause|laughter)[^)]*\)|>>+|[♪♫]", re.I)


def toks(text):
    return re.findall(r"[A-Za-z0-9][A-Za-z0-9'’\-]*", text)


def wcount(rx, text):
    return len(rx.findall(text.replace("’", "'")))


def pct(a, b):
    return round(100 * a / b, 2) if b else None


# ------------------------------------------------------------------ a transcript -> text + timed words

def transcript_text(tr):
    """(text, [(token, t_seconds)]) with music tags and speaker marks removed; tokens timed by their caption's start."""
    parts, timed = [], []
    for s in tr["segments"]:
        t = NOISE.sub(" ", s["text"]).strip()
        if not t:
            continue
        parts.append(t)
        ws = t.split()
        for k, w in enumerate(ws):
            timed.append((w, s["start"] + s["dur"] * k / max(1, len(ws))))
    return " ".join(parts), timed


def punctuated(text):
    ws = text.split()
    return bool(ws) and sum(1 for w in ws if w[-1] in ".?!") / len(ws) >= 0.02


# ------------------------------------------------------------------ the measures

def core(text, timed, duration, valid_sentences, wpm_for_tells, pre_issues=None):
    words = toks(text)
    n = len(words)
    minutes = duration / 60 if duration else n / 150
    m = {"words": n, "minutes": round(minutes, 2), "wpm": round(n / minutes) if minutes else None}
    # pace per whole minute
    bins = {}
    for w, t in timed:
        bins[int(t // 60)] = bins.get(int(t // 60), 0) + 1
    full = [bins.get(i, 0) for i in range(int(duration // 60))] if duration else []
    m["wpm_by_minute"] = full
    m["wpm_sd"] = round(statistics.pstdev(full), 1) if len(full) > 1 else None
    m["you_per_100w"], m["we_per_100w"], m["i_per_100w"] = (pct(wcount(x, text), n) for x in (YOU, WE, I_))
    m["connectives_per_100w"] = pct(len(CONNECT.findall(text)), n)
    nums = sum(1 for w in words if re.search(r"\d", w) or w.lower() in NUMBER_WORDS)
    m["numbers_per_min"] = round(nums / minutes, 1) if minutes else None
    m["sentence_measures_valid"] = valid_sentences
    if valid_sentences:
        metrics, issues = T.scan(text, wpm=wpm_for_tells or 150)
        m["tells_metrics"] = {k: v for k, v in metrics.items() if k != "moves (uses/allowance)"}
        m["tells_moves"] = metrics.get("moves (uses/allowance)")
        m["tells_flags"] = sum(1 for i in issues if i["level"] in ("ERROR", "WARN"))
        m["tells_flags_per_10min"] = round(10 * m["tells_flags"] / minutes, 1) if minutes else None
        m["tells_issues"] = [{k: i[k] for k in ("level", "rule", "text")} for i in issues if i["level"] in ("ERROR", "WARN")][:40]
        m["mean_sentence"] = metrics.get("mean sentence length")
        m["sentences_16plus"] = metrics.get("sentences of 16 words or more")
        m["questions_per_min"] = metrics.get("questions per minute")
        # first spoken question: tokens in order, a token that ends with '?'
        flat = text.split()
        idx = next((i for i, w in enumerate(flat) if w.rstrip("\"”’'").endswith("?")), None)
        m["first_question_word_index"] = idx
        if idx is not None and timed:
            j = min(len(timed) - 1, int(idx * len(timed) / max(1, len(flat))))
            m["first_question_s"] = round(timed[j][1], 1)
        else:
            m["first_question_s"] = None
    return m


def heat_peaks(meta, tr, k=4):
    hm = meta.get("heatmap") or []
    if not hm:
        return {}
    vals = [h["value"] for h in hm]
    peaks = []
    for i in sorted(range(len(hm)), key=lambda i: -vals[i]):
        if i == 0 and len(hm) > 3:
            continue  # bin 0 is the "everyone starts here" spike
        if all(abs(i - j) >= 4 for j, _ in peaks):
            peaks.append((i, vals[i]))
        if len(peaks) == k:
            break
    out = []
    for i, v in sorted(peaks):
        a, b = hm[i]["start_time"], hm[i]["end_time"]
        said = " ".join(NOISE.sub(" ", s["text"]).strip() for s in tr.get("segments", []) if s["start"] + s["dur"] >= a - 8 and s["start"] <= b)
        out.append({"bin": i, "from_s": round(a), "to_s": round(b), "value": round(v, 2), "said_just_before_and_during": re.sub(r"\s+", " ", said)[:160]})
    last = vals[-10:]
    return {"first_bin": round(vals[0], 2), "mean_last_10_bins": round(sum(last) / len(last), 2), "peaks": out}


def visual(vdir):
    fj = C.load(os.path.join(vdir, "frames", "frames.json"))
    if not fj:
        return {}
    try:
        from PIL import Image, ImageChops, ImageStat
    except ImportError:
        return {"note": "pillow missing: run with uv run --with pillow"}
    ims = [Image.open(os.path.join(vdir, "frames", f["file"])).convert("L").resize((80, 45)) for f in fj["frames"]]
    mads = []
    for a, b in zip(ims, ims[1:]):
        mads.append(ImageStat.Stat(ImageChops.difference(a, b)).mean[0])
    if not mads:
        return {}
    thr = 12.0  # mean abs grey difference on 80x45 (0-255); frames of one held shot stay under it
    share = sum(1 for x in mads if x > thr) / len(mads)
    return {"frames": len(ims), "interval_s": fj["interval_s"], "mean_mad": round(statistics.mean(mads), 1),
            "changed_share": round(share, 2), "note": f"sampled every {fj['interval_s']} s: a floor on changes, saturates near 1.0 for busy films"}


def measure_video(vdir):
    meta, tr = C.load(os.path.join(vdir, "meta.json")), C.load(os.path.join(vdir, "transcript.json"))
    if not meta or not tr or not tr.get("segments"):
        return None
    text, timed = transcript_text(tr)
    dur = meta.get("duration") or (tr["segments"][-1]["start"] + tr["segments"][-1]["dur"])
    valid = tr.get("source") == "manual" and punctuated(text)
    m = core(text, timed, dur, valid, round(len(toks(text)) / (dur / 60)))
    ch = meta.get("chapters") or []
    m.update({
        "id": meta["id"], "title": meta["title"], "channel": meta["channel"], "views": meta["views"],
        "upload_date": meta.get("upload_date"), "captions": tr.get("source"), "caption_language": tr.get("language"),
        "chapters": len(ch), "chapter_mean_s": round(statistics.mean(c["end_time"] - c["start_time"] for c in ch)) if ch else None,
        "chapter_titles": [c["title"] for c in ch], "heatmap": heat_peaks(meta, tr), "visual": visual(vdir),
    })
    return m


def measure_ours(path):
    raw = open(path, encoding="utf-8").read()
    spoken, _, _ = T.spoken_with_pauses(raw)
    text = re.sub(r"\s+", " ", spoken.replace(T.PAUSE_MARK, " ")).strip()
    tj = C.load(os.path.join(os.path.dirname(path), "audio", "timing.json"))
    if tj and tj.get("words"):
        dur = tj["duration"]
        timed = [(w["w"], w["start"]) for w in tj["words"]]
        basis = f"real timing, {round(dur)} s"
    else:
        n = len(toks(text))
        dur = n / 150 * 60
        timed = [(w, i / 150 * 60 / 1) for i, w in enumerate(text.split())]
        timed = [(w, i * dur / max(1, len(text.split()))) for i, (w, _) in enumerate(timed)]
        basis = "estimated at 150 wpm"
    m = core(text, timed, dur, True, round(len(toks(text)) / (dur / 60)))
    ch = os.path.basename(os.path.dirname(os.path.dirname(os.path.abspath(path)))) + "/" + os.path.basename(os.path.dirname(os.path.abspath(path)))
    m.update({"id": "OURS", "title": ch, "channel": "(ours)", "captions": "script", "timing": basis, "chapters": len((tj or {}).get("acts", {}))})
    return m


# ------------------------------------------------------------------ report

def cell(v, fmt="{}"):
    return "-" if v is None else fmt.format(v)


def table(rows):
    head = ["id", "channel / title", "caps", "min", "wpm (sd)", "first ? s", "mean sent", "16+ %", "q/min", "you", "we", "I", "conn", "num/min", "chap", "tell flags/10min", "vis"]
    out = ["| " + " | ".join(head) + " |", "|" + "---|" * len(head)]
    for m in rows:
        v = m.get("visual") or {}
        out.append("| " + " | ".join([
            m["id"], f'{m["channel"][:18]}: {m["title"][:34]}'.replace("|", "/"), {"manual": "M", "generated": "A", "script": "S"}.get(m["captions"], "?"),
            cell(m["minutes"], "{:.1f}"), f'{cell(m["wpm"])} ({cell(m["wpm_sd"])})',
            cell(m.get("first_question_s")), cell(m.get("mean_sentence")), cell(m.get("sentences_16plus")), cell(m.get("questions_per_min")),
            cell(m["you_per_100w"]), cell(m["we_per_100w"]), cell(m["i_per_100w"]), cell(m["connectives_per_100w"]), cell(m["numbers_per_min"]),
            cell(m.get("chapters")), cell(m.get("tells_flags_per_10min")), cell(v.get("changed_share"))]) + " |")
    return "\n".join(out)


def report(rows):
    out = ["# Field measures", "",
           "M = manual captions (all columns valid), A = auto captions (sentence columns shown '-': no punctuation), S = our script. "
           "you/we/I per 100 words, conn = connectives per 100 words, vis = share of sampled storyboard steps that changed.", "",
           table(rows), ""]
    field = [m for m in rows if m["id"] != "OURS"]
    for m in rows:
        if m["id"] == "OURS":
            continue
        h = m.get("heatmap") or {}
        if h.get("peaks"):
            out.append(f'## {m["id"]}: replay peaks ({m["channel"]}: {m["title"][:60]})')
            out.append(f'start-spike {h["first_bin"]}, last-10-bins mean {h["mean_last_10_bins"]} (1.0 = the most replayed moment)')
            for p in h["peaks"]:
                out.append(f'- {p["from_s"]}-{p["to_s"]} s (value {p["value"]}): "{p["said_just_before_and_during"]}"')
            if m.get("chapter_titles"):
                out.append("- chapters: " + " | ".join(m["chapter_titles"]))
            out.append("")
    return "\n".join(out)


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("dir", nargs="?", default=C.DEFAULT_CACHE)
    ap.add_argument("--ours", action="append", default=[], help="our script.md (repeatable)")
    ap.add_argument("--json")
    ap.add_argument("--md")
    a = ap.parse_args()
    d = os.path.abspath(a.dir)
    if not os.path.isdir(d):
        sys.exit(f"no such folder: {d} (run fetch.py first)")
    vdirs = [d] if os.path.exists(os.path.join(d, "transcript.json")) else sorted(
        os.path.join(d, x) for x in os.listdir(d) if os.path.exists(os.path.join(d, x, "transcript.json")))
    rows = [m for m in (measure_video(v) for v in vdirs) if m]
    skipped = len(vdirs) - len(rows)
    rows += [measure_ours(p) for p in a.ours]
    md = report(rows) + (f"\n({skipped} video(s) skipped: no transcript)\n" if skipped else "")
    print(md)
    if a.md:
        open(a.md, "w", encoding="utf-8").write(md)
    if a.json:
        C.save(a.json, {"videos": rows})


if __name__ == "__main__":
    main()
