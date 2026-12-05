#!/usr/bin/env python3
"""Tells: find the habits that make narration sound machine-written.

Usage:
    python3 skills/human-voice/scripts/tells.py films/<channel>/<slug>/script.md [--wpm 150] [--json]
    python3 skills/human-voice/scripts/tells.py films/<channel>/<slug>/script.md --channel   # + repeats across the channel's other scripts
    python3 skills/human-voice/scripts/tells.py films/<channel>/<slug>/shorts.md               # the quoted spoken scripts in a Shorts plan
    python3 skills/human-voice/scripts/tells.py films/<channel>/<slug>/short.js            # a short's on-screen plates (also captions.md): lexical, habits, repeats; no rhythm rules
    python3 skills/human-voice/scripts/tells.py some.md --hook                                 # short report for the edit hook

What it measures (skills/human-voice/SKILL.md has the why, references/tells.md the full list):
  - RHYTHM: mean sentence length, the share of very short and of long sentences, runs of
    fragments, "So" openers, same-word openers. Audits of past channel scripts found the AI sound
    lives here, not in the vocabulary (channels/<id>/audits/human-voice.md).
  - QUESTIONS: questions per minute and how many the narrator answers in the very next
    sentence with no pause for the viewer.
  - RULES (tell_rules.py): rhetorical habits counted against an allowance per minute, so one use is fine and a
    habit is flagged: "not X, Y" in all its disguises, naming stamps ("that's called X"),
    commands to the viewer, announcements, reveal openers, hedge tails, captions of the picture,
    meta lines about the explanation, parallel two-beat zingers, act-end zingers.
  - ALWAYS: phrases a viewer hears as AI at once (zero allowance), such as the cliffhanger and
    announcer clichés of faceless channels.
  - LEXICAL: the narration linter's lists (lint_script.py: banned words and phrases, and the
    teaching skill's TEACHING_PHRASES for IOUs, vagueness and vague verbs) plus newer words.
    When lint_script.py calls this scan it passes lexical=False, so they are reported once.
  - REPEATS: the same sentence twice in a film, and (with --channel) a line reused from
    another film on the channel. A knowledge-map refresher may repeat on purpose: say so.

Each finding has a level. ERROR: rewrite before the script moves on. WARN: fix, or justify it in
narration/review.md. INFO: look. Exit code 1 when any ERROR is found (not in --hook mode).

The script format is the narration skill's (lint_script.py reads the same markup). A file with
no "## Narration" section is read whole; a Shorts plan (shorts*.md) is read from the quoted text
after each "spoken script" label.
"""
import argparse
import glob
import json
import math
import os
import re
import sys
from collections import Counter

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)  # python3 -I leaves the script's own folder off sys.path (needed for tell_rules)
sys.path.insert(0, os.path.join(HERE, "..", "..", "narration", "scripts"))
import lint_script as L  # noqa: E402  (the parser the voiceover and the linter share)

PAUSE = re.compile(r"\{\s*pause\s+[\d.]+\s*s\s*\}", re.I)
PAUSE_MARK = "\u00b6"  # stands where a {pause} was, so a question followed by a pause is not "self-answered"

from tell_rules import COMPILED, EXTRA_WORDS  # noqa: E402  (the catalogue, dated, refreshed quarterly)

# ---------------------------------------------------------------------------------------------


def spoken_with_pauses(raw):
    """Spoken text exactly as lint_script reads it, with a PAUSE_MARK where each {pause} was."""
    section = L.narration_section(raw)
    whole = section is None
    section = raw if whole else section
    section = PAUSE.sub(f" {PAUSE_MARK} ", section)
    return L.strip_markup(section, whole), section, whole


def shorts_text(raw):
    """The quoted spoken scripts in a Shorts plan, one per paragraph."""
    out = []
    for line in raw.splitlines():
        if re.search(r"spoken script|narration|voice ?over|\bVO\b", line, re.I):
            out += re.findall(r"[\"“]([^\"”]{40,})[\"”]", line)
    return "\n\n".join(out)


def plates_text(raw, path=""):
    """On-screen words of a short: the plates of a beat sheet (short.js) or the lines of captions.md.
    Each beat's plate lines join into one line ending in a full stop (or its own ? or !)."""
    if path.endswith(".js"):
        out = []
        for arr in re.findall(r"plate\s*:\s*\[(.*?)\]", raw, re.S):
            parts = re.findall(r"\"((?:[^\"\\]|\\.)*)\"|'((?:[^'\\]|\\.)*)'|`([^`]*)`", arr)
            line = " ".join(a or b or c for a, b, c in parts).replace("*", "").strip()
            if line:
                out.append(line if line[-1] in ".?!" else line + ".")
        return "\n".join(out)
    keep = [l.strip("-*> \t") for l in raw.splitlines() if l.strip() and not l.lstrip().startswith(("#", "|", "```"))]
    return "\n".join(l if l[-1] in ".?!" else l + "." for l in keep)


def sentences_of(text):
    """[(sentence, preceded_by_pause)]"""
    out = []
    for s in L.split_sentences(text):
        paused = s.startswith(PAUSE_MARK)
        # a pause mark inside a sentence's span belongs to the next one
        parts = [p.strip() for p in s.split(PAUSE_MARK)]
        parts = [p for p in parts if p]
        for k, p in enumerate(parts):
            out.append((p, paused or k > 0))
    return out


def sentences_by_act(section):
    """Spoken sentences grouped by act, for act-end checks."""
    chunks = re.split(r'^\s*\[act:\d+\s+"[^"]*"\]\s*$', section, flags=re.M)
    acts = []
    for c in chunks:
        sents = [s for s, _ in sentences_of(L.strip_markup(PAUSE.sub(f" {PAUSE_MARK} ", c)))]
        if sents:
            acts.append(sents)
    return acts


def rule_hits(patterns, text):
    """[(start, hit)] for a rule's patterns, overlapping hits merged, in text order."""
    hits = []
    for p in patterns:
        for m in p.finditer(text):
            sent = sentence_around(text, m.start(), m.end()).replace(PAUSE_MARK, "").strip()
            if not any(abs(m.start() - s) < 3 or h == sent for s, h in hits):
                hits.append((m.start(), sent))
    return sorted(hits)


def sentence_around(text, a, b):
    """The sentence(s) a match sits in, so the writer rewrites a sentence, not a fragment."""
    lo = max(text.rfind(". ", 0, a + 1), text.rfind("? ", 0, a + 1), text.rfind("! ", 0, a + 1))
    lo = 0 if lo < 0 else lo + 2
    if b > lo and text[max(lo, b - 1)] in ".?!":
        b -= 1
    ends = [i for i in (text.find(". ", b), text.find("? ", b), text.find("! ", b)) if i >= 0]
    hi = min(ends) + 1 if ends else len(text)
    return text[lo:hi].strip()


def allowance(rate, minimum, minutes):
    return max(minimum, math.ceil(rate * minutes))


def scan(raw, wpm=150, kind="script", channel_texts=None, lexical=True):
    """Returns (metrics, issues). kind: "script" (narration markup) or "shorts" (quoted scripts)."""
    if kind == "plates":
        spoken = raw  # already plates_text(): one line per plate
        section, whole = spoken, True
    elif kind == "shorts":
        spoken = shorts_text(raw)
        section, whole = spoken, True
    else:
        spoken, section, whole = spoken_with_pauses(raw)
    sents = sentences_of(spoken)
    texts = [s for s, _ in sents]
    flat = " ".join(texts)
    wc = [len(L.words(s)) for s in texts]
    n_words = sum(wc)
    minutes = n_words / wpm if wpm else 0
    if kind == "plates":
        minutes = 1.0  # a short is about a minute, whatever its word count
    issues = []

    def add(level, rule, text, detail=""):
        issues.append({"level": level, "rule": rule, "text": text[:160], "detail": detail})

    if n_words < (10 if kind == "plates" else 40):
        return {"words": n_words}, issues

    # --- lexical
    lower = flat.lower()
    counts = Counter(w.lower().strip("'’") for w in L.words(flat))
    if lexical:
        for bw in sorted(L.BANNED_WORDS):
            if counts.get(bw):
                add("ERROR", "AI word", bw, f"x{counts[bw]}")
        for pattern, label in L.BANNED_PHRASES:
            for m in re.finditer(pattern, lower):
                add("WARN" if label.startswith("possible") or "attribution" in label else "ERROR", label, m.group(0))
        for pattern, level, label in getattr(L, "TEACHING_PHRASES", []):  # IOUs, vagueness, vague verbs
            for m in re.finditer(pattern, lower):
                add(level, label, m.group(0))
    for w in sorted(EXTRA_WORDS):
        if counts.get(w):
            add("ERROR", "AI word (newer models)", w, f"x{counts[w]}")

    # --- rules from tell_rules.py: every hit, or a density allowance per film
    move_counts = {}
    for rid, fam, label, patterns, mode in COMPILED:
        hits = rule_hits(patterns, flat)
        if mode[0] == "each":
            for _, h in hits:
                add(mode[1], label, h, rid)
            continue
        cap = allowance(mode[1], mode[2], minutes)
        move_counts[rid] = (len(hits), cap)
        if len(hits) > cap:
            level = "ERROR" if len(hits) > 2 * cap else "WARN"
            add(level, f"{label}: {len(hits)} uses, allowance {cap} for {minutes:.1f} min", " | ".join(h for _, h in hits[:6]), rid)

    # --- clusters: 3+ different tell families inside one beat (what a listener notices)
    if kind == "script" and not whole:
        for beat, _, text in L.beat_table(section):
            if not beat or len(L.words(text)) < 6:
                continue
            fams = sorted({fam for _, fam, _, pats, _ in COMPILED if rule_hits(pats, text)})
            if len(fams) >= 3:
                add("ERROR", "cluster: 3+ tell families in one beat (rewrite the beat from its fact, not word by word)", text, f"{beat}: {', '.join(fams)}")

    # --- rhythm (not for plates: on-screen words are short claims, not speech)
    if kind == "plates":
        seen = Counter(re.sub(r"\W+", " ", s.lower()).strip() for s in texts if len(L.words(s)) >= 3)
        for s_, k in seen.items():
            if k > 1:
                add("WARN", "the same plate twice (fine only for a loop's opening line)", s_, f"x{k}")
        if channel_texts:
            mine = {re.sub(r"\W+", " ", s.lower()).strip(): s for s in texts if len(L.words(s)) >= 3}
            for other, otext in channel_texts.items():
                for s in otext.splitlines():
                    if re.sub(r"\W+", " ", s.lower()).strip() in mine:
                        add("INFO", f"plate also in {other} (never a template: rewrite)", s)
        texts = [l for l in raw.splitlines() if l.strip()]
        wc_p = [len(L.words(t)) for t in texts]
        metrics = {"words": n_words, "plates": len(texts), "words per plate": round(n_words / max(1, len(texts)), 1),
                   "longest plate": max(wc_p) if wc_p else 0}
        if wc_p and max(wc_p) > 14:
            add("WARN", "a plate of more than 14 words (a caption, not a plate; cut to a claim)", max(texts, key=lambda t: len(L.words(t))))
        return metrics, issues
    n = len(texts)
    mean = n_words / n if n else 0
    sd = (sum((x - mean) ** 2 for x in wc) / n) ** 0.5 if n else 0
    short = sum(1 for x in wc if x <= 3)
    long_ = sum(1 for x in wc if x >= 16)
    so_open = sum(1 for s in texts if re.match(r"(?:And )?So\b", s))
    metrics = {
        "words": n_words, "minutes (est.)": round(minutes, 1), "sentences": n,
        "mean sentence length": round(mean, 1), "sd/mean": round(sd / mean, 2) if mean else 0,
        "sentences of 3 words or fewer": f"{100 * short / n:.0f}%",
        "sentences of 16 words or more": f"{100 * long_ / n:.0f}%",
        "sentences opening with So": f"{100 * so_open / n:.0f}%",
    }
    if mean < 9.5:
        add("ERROR", "mean sentence length below 9.5 words (a metronome of short lines; join with because, so, which)", f"{mean:.1f}")
    elif mean < 11:
        add("WARN", "mean sentence length below 11 words", f"{mean:.1f}")
    if short / n > 0.10:
        add("ERROR", "more than 10% of sentences are 3 words or fewer", f"{short} of {n}")
    elif short / n > 0.05:
        add("WARN", "more than 5% of sentences are 3 words or fewer", f"{short} of {n}")
    if long_ / n < 0.12:
        add("WARN", "under 12% of sentences reach 16 words (speech links ideas with because, so, which)", f"{long_} of {n}")
    if so_open / n > 0.05:
        add("WARN", "more than 5% of sentences open with \"So\"", f"{so_open} of {n}")
    run = []
    for s, x in zip(texts + [""], wc + [99]):
        if x <= 5:
            run.append(s)
            continue
        if len(run) >= 3:
            add("ERROR" if len(run) >= 4 else "WARN", f"run of {len(run)} sentences of 5 words or fewer (staccato stack)", " ".join(run))
        run = []
    for i in range(len(texts) - 2):
        first = [t.split()[0].lower() for t in texts[i:i + 3] if t.split()]
        if len(first) == 3 and len(set(first)) == 1 and first[0] not in {"the", "a", "it", "and"}:
            add("WARN", "three sentences in a row open with the same word (anaphora)", " ".join(texts[i:i + 3]), first[0])
    for i in range(len(texts) - 1):
        a, b = texts[i], texts[i + 1]
        wa, wb = L.words(a), L.words(b)
        if 2 <= len(wa) <= 7 and 2 <= len(wb) <= 7 and abs(len(wa) - len(wb)) <= 1 and not a.endswith("?") and not b.endswith("?"):
            if wa[0].lower() == wb[0].lower() or (len(wa) > 1 and len(wb) > 1 and wa[1].lower() == wb[1].lower()):
                add("WARN", "parallel two-beat zinger (\"Room decides X. Speed decides Y.\")", f"{a} {b}")

    # --- questions
    qs = [i for i, s in enumerate(texts) if s.rstrip().endswith("?")]
    answered = [i for i in qs if i + 1 < n and not sents[i + 1][1] and not texts[i + 1].endswith("?")]
    quick = [i for i in answered if wc[i + 1] <= 4]
    qpm = len(qs) / minutes if minutes else 0
    metrics["questions per minute"] = round(qpm, 2)
    metrics["questions answered in the next sentence, no pause"] = f"{len(answered)} of {len(qs)}"
    if qpm > 1.5:
        add("ERROR", "more than 1.5 spoken questions a minute", f"{len(qs)} in {minutes:.1f} min")
    elif qpm > 1.0:
        add("WARN", "more than 1 spoken question a minute", f"{len(qs)} in {minutes:.1f} min")
    # Good human explainers answer their own questions too (Faraday: 13 of 14). The tell is the
    # rate: a question-and-answer loop every 40 s or so.
    apm = len(answered) / minutes if minutes else 0
    metrics["self-answered questions per minute"] = round(apm, 2)
    if apm > 0.6:
        add("ERROR" if apm > 1.0 else "WARN",
            "self-answered questions over 0.6 a minute (give a pause and a guess, let the picture answer, or say it as a statement)",
            " | ".join(f"{texts[i]} {texts[i + 1]}" for i in answered[:4]), f"{len(answered)} in {minutes:.1f} min")
    if len(quick) > allowance(0.15, 1, minutes):
        add("WARN", "question answered in 4 words or fewer (\"Will it fit? No.\")",
            " | ".join(f"{texts[i]} {texts[i + 1]}" for i in quick[:5]), f"x{len(quick)}")

    # --- act ends
    if kind == "script" and not whole:
        acts = sentences_by_act(section)
        zing = [a[-1] for a in acts if len(a) >= 3 and len(L.words(a[-1])) <= 6 and len(L.words(a[-2])) <= 8]
        if len(acts) >= 3 and len(zing) / len(acts) > 0.34:
            add("WARN", "acts that end on a short zinger (land the point in a full sentence with its because)",
                " | ".join(zing[:6]), f"{len(zing)} of {len(acts)} acts")

    # --- repeats inside the film
    seen = Counter(re.sub(r"\W+", " ", s.lower()).strip() for s in texts if len(L.words(s)) >= 5)
    for s, k in seen.items():
        if k > 1:
            add("WARN", "the same sentence twice in the film", s, f"x{k}")

    # --- repeats across the channel (exact sentences of 5+ words)
    if channel_texts:
        mine = {re.sub(r"\W+", " ", s.lower()).strip(): s for s in texts if len(L.words(s)) >= 5}
        for other, otext in channel_texts.items():
            for s in L.split_sentences(otext):
                key = re.sub(r"\W+", " ", s.lower()).strip()
                if key in mine:
                    add("INFO", f"line also in {other} (fine only as a knowledge-map refresher)", mine[key])

    metrics["moves (uses/allowance)"] = {k: f"{c}/{a}" for k, (c, a) in move_counts.items()}
    return metrics, issues


def channel_texts_for(path):
    """Spoken text of the other films on the same channel: films/<channel>/*/script.md."""
    film = os.path.dirname(os.path.abspath(path))
    out = {}
    for other in sorted(glob.glob(os.path.join(os.path.dirname(film), "*", "script.md"))):
        if os.path.dirname(other) == film:
            continue
        try:
            raw = open(other, encoding="utf-8").read()
        except OSError:
            continue
        sp, _, _ = spoken_with_pauses(raw)
        out[os.path.basename(os.path.dirname(other))] = sp.replace(PAUSE_MARK, " ")
    return out


def kind_for(path):
    if re.search(r"(^|/)short\.js$|(^|/)captions[^/]*\.md$", path):
        return "plates"
    return "shorts" if re.search(r"(^|/)shorts[^/]*\.md$|/shorts/[^/]+\.md$", path) else "script"


def hook_report(path, metrics, issues):
    errors = [i for i in issues if i["level"] == "ERROR"]
    warns = [i for i in issues if i["level"] == "WARN"]
    if not errors and not warns:
        return ""
    lines = [f"Human-voice tell scan of {path}: {len(errors)} ERROR, {len(warns)} WARN "
             f"(mean sentence {metrics.get('mean sentence length')} words, {metrics.get('questions per minute')} questions/min). "
             "Rewrite in a human voice (skills/human-voice/SKILL.md); do not swap in a synonym for a flagged phrase."]
    for i in (errors + warns)[:10]:
        d = f" [{i['detail']}]" if i["detail"] else ""
        lines.append(f"- {i['level']} {i['rule']}{d}: {i['text']}")
    if len(errors) + len(warns) > 10:
        lines.append(f"- ... {len(errors) + len(warns) - 10} more: python3 skills/human-voice/scripts/tells.py {path}")
    return "\n".join(lines)


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("path")
    ap.add_argument("--wpm", type=float, default=150)
    ap.add_argument("--json", action="store_true")
    ap.add_argument("--channel", action="store_true", help="also report lines reused from the channel's other films")
    ap.add_argument("--hook", action="store_true", help="short report for the edit hook (always exit 0)")
    a = ap.parse_args()
    with open(a.path, encoding="utf-8") as f:
        raw = f.read()
    kind = kind_for(a.path)
    if kind == "plates":
        raw = plates_text(raw, a.path)
    metrics, issues = scan(raw, a.wpm, kind, channel_texts_for(a.path) if a.channel and kind == "script" else None)
    if a.hook:
        print(hook_report(a.path, metrics, issues))
        return
    if a.json:
        print(json.dumps({"metrics": metrics, "issues": issues}, indent=2, ensure_ascii=False))
    else:
        print(f"# Tell scan: {a.path}\n")
        for k, v in metrics.items():
            print(f"- {k}: {v}")
        for level in ("ERROR", "WARN", "INFO"):
            group = [i for i in issues if i["level"] == level]
            if group:
                print(f"\n## {level} ({len(group)})")
                for i in group:
                    d = f" [{i['detail']}]" if i["detail"] else ""
                    print(f"- {i['rule']}{d}: {i['text']}")
    sys.exit(1 if any(i["level"] == "ERROR" for i in issues) else 0)


if __name__ == "__main__":
    main()
