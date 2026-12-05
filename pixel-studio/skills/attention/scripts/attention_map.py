#!/usr/bin/env python3
"""Attention map: where a narrated film is likely to lose its viewer, window by window.

Usage:
    python3 skills/attention/scripts/attention_map.py films/<channel>/<slug> [--window 15] [--wpm 150] [--json] [--write]

Reads <film>/script.md. When <film>/audio/timing.json exists it uses the real
beat times from the voice; otherwise it estimates them at --wpm plus every
{pause Ns}. --write saves the report to <film>/narration/attention.md.

What it measures (skills/attention/SKILL.md says why each matters):
    beats      picture-change cues ([bN] markers) in the window: the orienting
               responses the film can trigger. Too few = a held frame.
    wps        spoken words per second: the load on the ear.
    new        names, terms and acronyms said for the first time in the film.
    nums       spoken numbers (the narration linter's counter).
    ?          questions asked: open curiosity gaps.

Flags (advisory; a reviewer decides):
    HOLD    no new beat for > 8 s (> 4 s in the first 30 s)
    DENSE   > 3.0 words/s, or >= 3 new names, or >= 2 numbers in one window
    DRY     > 90 s since the last question or re-hook phrase
    LATE-Q  no question in the first 30 s
    END-OPEN a new question in the last 5% (the ending should close loops)

Exit code 0 unless --strict and a flag fired. It is a map of risk, not a
verdict: the attention reviewer (references/attention-review.md) reads it next
to the animatic, and our own retention curves decide what the thresholds should
be (learnings.md).
"""
import argparse
import json
import os
import re
import sys

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "..", "narration", "scripts"))
from lint_script import (  # noqa: E402
    CALENDAR, beat_key, find_numbers, narration_section, split_sentences, strip_markup, words,
)

HOLD_S, HOLD_HOOK_S = 8.0, 4.0
DENSE_WPS, DENSE_NEW, DENSE_NUMS = 3.0, 3, 2
DRY_S = 90.0
REHOOK = re.compile(
    r"\b(turns out|here['’]s (the|what|why|how)|the answer|so why|so how|what happened|"
    r"the (real|strange|weird|surprising) (part|thing|reason)|but here|and yet|the catch|"
    r"wait|until one day|nobody expected|the problem was|that['’]s when|which raises)\b",
    re.I,
)
NOT_NAMES = {"I", "I'm", "I've", "I'd", "OK", "TV"} | CALENDAR


def parse_beats(section):
    """[(beat_id, spoken_text, pause_seconds_after)] in file order."""
    section = re.sub(r"<!--.*?-->", " ", section, flags=re.S)
    section = re.sub(r'^\s*\[act:\d+\s+"[^"]*"\]\s*$', " ", section, flags=re.M)
    parts = re.split(r"\[(b\d+[a-z]?)\]", section)
    out = []
    for i in range(1, len(parts), 2):
        seg = parts[i + 1]
        pauses = sum(float(p) for p in re.findall(r"\{\s*pause\s+([\d.]+)\s*s\s*\}", seg, flags=re.I))
        text = re.sub(r"\s+", " ", strip_markup(seg)).strip()
        out.append((parts[i], text, pauses))
    return out


def timeline(beats, timing, wpm):
    """[(beat_id, start_s, end_s, text)], with real starts when timing.json has them."""
    wps = wpm / 60.0
    est, t = [], 0.0
    for b, text, pause in beats:
        dur = len(words(text)) / wps + pause
        est.append((b, t, t + dur, text))
        t += dur
    if not timing:
        return est, t
    real = timing.get("beats", {})
    total = float(timing.get("duration") or t)
    rows, known = [], [(b, real[b]) for b, _, _, _ in est if b in real]
    for idx, (b, s, e, text) in enumerate(est):
        if b in real:
            start = float(real[b])
        else:  # a beat the voice didn't time: place it proportionally between neighbours
            prev = max((v for k, v in known if beat_key(k) < beat_key(b)), default=0.0)
            start = prev + 0.01
        rows.append([b, start, None, text])
    rows.sort(key=lambda r: r[1])
    for i, r in enumerate(rows):
        r[2] = rows[i + 1][1] if i + 1 < len(rows) else total
    return [tuple(r) for r in rows], total


def first_mentions(rows):
    """{(row_index): [new names]} for capitalized non-initial words and acronyms said for the first time."""
    seen, out = set(), {}
    for i, (_, _, _, text) in enumerate(rows):
        for sent in split_sentences(text):
            toks = []  # "" marks a comma/colon break, so "Slovenia, Croatia" stays two names
            for clause in re.split(r"[,;:]", sent):
                toks += [w.strip("'’") for w in words(clause)] + [""]
            names, run = [], []
            for j, w in enumerate(toks):
                is_acr = len(w) >= 2 and w.isupper() and w.isalpha()
                is_name = w[:1].isupper() and j > 0 and not is_acr
                if (is_acr or is_name) and w not in NOT_NAMES and not re.fullmatch(r"\d.*", w):
                    run.append(w)  # "Adriatic Sea", "Zastava Koral" are one name
                    continue
                if run:
                    names.append(" ".join(run))
                    run = []
            for name in names:
                key = name.lower()
                if key in seen:
                    continue
                seen.add(key)
                out.setdefault(i, []).append(name)
    return out


def analyse(film, window=15.0, wpm=150.0):
    script = os.path.join(film, "script.md")
    raw = open(script, encoding="utf-8").read()
    section = narration_section(raw)
    if section is None:
        raise SystemExit(f"{script}: no '## Narration' section")
    timing_path = os.path.join(film, "audio", "timing.json")
    timing = json.load(open(timing_path)) if os.path.exists(timing_path) else None
    rows, total = timeline(parse_beats(section), timing, wpm)
    news = first_mentions(rows)

    # per-beat events, placed at the beat's start (good to a few seconds, which is the window's grain)
    events = []
    for i, (b, s, e, text) in enumerate(rows):
        sents = split_sentences(text)
        q = sum(1 for x in sents if x.rstrip("\"”’' ").endswith("?"))
        rh = 1 if REHOOK.search(text) else 0
        nums = sum(len(find_numbers(x)) for x in sents)
        events.append(dict(beat=b, start=s, end=e, words=len(words(text)), q=q, rehook=rh,
                           nums=nums, new=news.get(i, [])))

    flags = []
    # HOLD: long gaps between picture-change cues
    for ev in events:
        gap = ev["end"] - ev["start"]
        limit = HOLD_HOOK_S if ev["start"] < 30 else HOLD_S
        if gap > limit:
            flags.append(("HOLD", ev["start"], f"{ev['beat']} runs {gap:.1f} s with no new beat (limit {limit:.0f} s): shots.md must cut or start an action inside it, or split the beat"))
    # DRY: curiosity droughts
    last = 0.0
    for ev in events + [dict(start=total, q=1, rehook=0, beat="end")]:
        if ev["q"] or ev["rehook"]:
            if ev["start"] - last > DRY_S:
                flags.append(("DRY", last, f"{ev['start'] - last:.0f} s from {clock(last)} to {clock(ev['start'])} with no question or re-hook phrase"))
            last = ev["start"]
    if not any(ev["q"] and ev["start"] < 30 for ev in events):
        flags.append(("LATE-Q", 0.0, "no question in the first 30 s: ask the film's question by 0:30"))
    for ev in events:
        if ev["q"] and ev["start"] > total * 0.95 and ev["beat"] != "end":
            flags.append(("END-OPEN", ev["start"], f"{ev['beat']} asks a new question in the last 5%: close loops at the end"))

    wins = []
    n = int(total // window) + (1 if total % window else 0)
    for k in range(n):
        a, z = k * window, min((k + 1) * window, total)
        inwin = [ev for ev in events if a <= ev["start"] < z]
        spoken = 0.0
        for ev in events:  # words spread evenly across each beat's span
            span = max(ev["end"] - ev["start"], 1e-6)
            overlap = max(0.0, min(z, ev["end"]) - max(a, ev["start"]))
            spoken += ev["words"] * overlap / span
        w = dict(start=a, end=z, beats=len(inwin), wps=spoken / max(z - a, 1e-6),
                 new=[x for ev in inwin for x in ev["new"]], nums=sum(ev["nums"] for ev in inwin),
                 q=sum(ev["q"] for ev in inwin))
        why = []
        if w["wps"] > DENSE_WPS:
            why.append(f"{w['wps']:.1f} words/s")
        if len(w["new"]) >= DENSE_NEW:
            why.append(f"{len(w['new'])} new names")
        if w["nums"] >= DENSE_NUMS:
            why.append(f"{w['nums']} numbers")
        if why:
            flags.append(("DENSE", a, f"{clock(a)}-{clock(z)}: " + ", ".join(why)))
        wins.append(w)
    flags.sort(key=lambda f: f[1])
    return dict(film=film, timed=bool(timing), duration=total, window=window, windows=wins, flags=flags,
                beats=len(events), questions=sum(ev["q"] for ev in events))


def clock(s):
    return f"{int(s // 60)}:{int(s % 60):02d}"


def report(r):
    src = "audio/timing.json" if r["timed"] else "estimated at --wpm"
    out = [f"# Attention map: {r['film']}", "",
           f"Duration {clock(r['duration'])} ({src}) · {r['beats']} beats "
           f"(one every {r['duration'] / max(r['beats'], 1):.1f} s) · {r['questions']} questions · "
           f"{len(r['flags'])} flags", "",
           "Advisory. Read it next to the animatic; see skills/attention/SKILL.md for what each column means.", "",
           "## Flags", ""]
    out += [f"- **{k}** {clock(t)}: {msg}" for k, t, msg in r["flags"]] or ["- none"]
    out += ["", f"## Windows ({r['window']:.0f} s)", "",
            "| time | beats | words/s | new names | numbers | ? | risk |", "|---|---|---|---|---|---|---|"]
    flagged = {}
    for k, t, _ in r["flags"]:
        flagged.setdefault(int(t // r["window"]), set()).add(k)
    for i, w in enumerate(r["windows"]):
        risk = " ".join(sorted(flagged.get(i, set())))
        out.append(f"| {clock(w['start'])} | {w['beats']} | {w['wps']:.1f} | {', '.join(w['new'])} | "
                   f"{w['nums']} | {w['q']} | {risk} |")
    return "\n".join(out) + "\n"


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("film")
    ap.add_argument("--window", type=float, default=15.0)
    ap.add_argument("--wpm", type=float, default=150.0)
    ap.add_argument("--json", action="store_true")
    ap.add_argument("--write", action="store_true", help="save to <film>/narration/attention.md")
    ap.add_argument("--strict", action="store_true", help="exit 1 when any flag fires")
    a = ap.parse_args()
    tj = os.path.join(a.film, "audio", "timing.json")
    if os.path.exists(tj) and '"beatsheet"' in open(tj, encoding="utf-8").read(400):
        import short_map  # a ~60 s silent-text short: its own map
        r = short_map.analyse(a.film)
        print(json.dumps(r, indent=2) if a.json else short_map.report(r))
        sys.exit(1 if a.strict and r["flags"] else 0)
    r = analyse(a.film.rstrip("/"), a.window, a.wpm)
    text = json.dumps(r, indent=2) if a.json else report(r)
    if a.write:
        os.makedirs(os.path.join(a.film, "narration"), exist_ok=True)
        with open(os.path.join(a.film, "narration", "attention.md"), "w", encoding="utf-8") as f:
            f.write(report(r))
    print(text)
    sys.exit(1 if a.strict and r["flags"] else 0)


if __name__ == "__main__":
    main()
