#!/usr/bin/env python3
"""Is anybody there? Scan a short's spoken lines (`say` in short.js) for a narrator with no character.

    python3 -I skills/character/scripts/character_check.py films/why-arcade/<slug>/short.js
    python3 -I skills/character/scripts/character_check.py films/why-arcade/<slug>/short.js --hook   # short report for the hook
    python3 -I skills/character/scripts/character_check.py --channel films/why-arcade              # channel-wide numbers

What it measures:
  NO-TAKE          no `export const CHARACTER = {...}` with a `take` (what the narrator thinks about this)      WARN
  NO-I             no first-person line (I'd bet, I'd have guessed) / more than 4 (self-focus)                   WARN
  NO-STANCE        no line holds an opinion or a feeling about the fact                                        WARN
  NO-REACTION      no line reacts (an interjection, a short exclaimed line, a self-correction)                 WARN
  ALL-DECLARATIVE  over 85% of lines are third-person statements with no you, I, question or stance             WARN
  EVEN-SHAPE       line lengths barely vary (coefficient of variation under 0.25): a reader, not a talker        WARN
  NO-PERSON        no named person or role (who measured, dug, counted)                                         NOTE
  SAME-LINE        a spoken line (4+ words) also spoken in another film: a template, unless the beat is a       ERROR
                   deliberate `callback: true`
  SAME-OPENER      the film's first or last line opens with the same 3 words as another film's first or last    WARN
  BIT-REPEAT       CHARACTER.bit is the same recurring bit as the last film's                                   ERROR

A scan finds an empty narrator; it can't find a good one. Passing is the floor. The fresh reviewer
(references/review.md) decides whether she is somebody. Fix a flag by going back to the fact and her take,
never by sprinkling the words this scanner counts: a stance word without a stance is a worse tell.
Exit 1 when there is an ERROR. Tooling, not film code (determinism rule doesn't apply).
"""

import argparse
import os
import re
import statistics
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "..", "creativity", "scripts"))  # -I drops the script dir
import shortjs  # noqa: E402

FIRST = re.compile(r"\b(i|i'm|i'd|i've|i'll|me|my|mine|myself)\b", re.I)
SECOND = re.compile(r"\b(you|you're|you'd|you've|you'll|your|yours|we|we're|we'd|let's|us)\b", re.I)
# opinion and feeling: the narrator judges, enjoys, doubts or minds something. Hype words are not stance
# (tells.py flags them); this list is for counting, never for writing from.
STANCE = re.compile(
    r"\b(odd|oddly|weird|weirdly|strange|strangely|funny|ridiculous|absurd|silly|daft|wonderful|lovely|beautiful|"
    r"gorgeous|gross|ew|creepy|eerie|scary|terrifying|sad|sadly|cruel|unfair|rude|cheeky|clever|smart|dumb|stupid|"
    r"brilliant|elegant|ugly|mess|messy|lucky|luckily|unlucky|unfortunately|honestly|frankly|admit|bet|reckon|guess|"
    r"suspect|doubt|love|loved|hate|favourite|favorite|best|worst|great|terrible|awful|bad|good|nice|mad|wild|"
    r"bonkers|nuts|charming|adorable|cute|impressive|annoying|annoyingly|embarrassing|wasteful|waste|pointless|"
    r"genius|madness|plan|deal|bargain|joke|fair|enough|surely|apparently|somehow|of course|naturally|"
    r"not great|not bad|not ideal|no idea|nobody knows|sorry|shame|pity|whoops|oops|bless)\b",
    re.I,
)
REACT_START = re.compile(r"^(huh|hm+|wait|oh|ooh|ah|aha|ha|haha|okay|ok|well|look|right|yep|yes|nope|no|so|wow|ew|ugh|hang on|hold on|see|there)\b[,.!?:]", re.I)
SELF_CORRECT = re.compile(r"\b(actually|no,|well,|or rather|scratch that|i was wrong|i'd have (said|guessed|thought))\b", re.I)
ROLE = re.compile(
    r"\b(scientists?|engineers?|researchers?|historians?|surveyors?|biologists?|astronomers?|doctors?|vets?|"
    r"geologists?|physicists?|chemists?|keepers?|farmers?|sailors?|pilots?|soldiers?|workers?|divers?|"
    r"somebody|someone|the mint|nasa|esa|an? (?:\w+ )?(?:student|team|crew|lab))\b",
    re.I,
)
NAME_MID = re.compile(r"(?<![.!?]\s)(?<!^)\b[A-Z][a-z]{2,}\b")


def spoken(beats):
    return [b for b in beats if b["say"]]


def lines_of(path):
    return [b["say"] for b in spoken(shortjs.beats(path))]


def measure(lines):
    n = len(lines)
    first = [l for l in lines if FIRST.search(l)]
    stance = [l for l in lines if STANCE.search(l)]
    react = [l for l in lines if REACT_START.search(l) or SELF_CORRECT.search(l) or (l.endswith("!") and len(l.split()) <= 5)]
    plain = [l for l in lines if not (FIRST.search(l) or SECOND.search(l) or "?" in l or STANCE.search(l) or l in react)]
    words = [len(l.split()) for l in lines]
    cv = (statistics.pstdev(words) / statistics.mean(words)) if n > 1 and statistics.mean(words) else 0.0
    person = [l for l in lines if ROLE.search(l) or NAME_MID.search(l)]
    return {"n": n, "first": first, "stance": stance, "react": react, "plain": plain, "cv": cv, "person": person}


def last_other_bit(path):
    """CHARACTER.bit of the most recently changed other film in the same channel."""
    film = os.path.dirname(os.path.abspath(path))
    channel = os.path.dirname(film)
    others = [p for p in shortjs.films(channel) if os.path.dirname(os.path.abspath(p)) != film]
    others.sort(key=lambda p: os.path.getmtime(p), reverse=True)
    for p in others:
        bit = shortjs.export_fields(p, "CHARACTER").get("bit", "")
        if bit:
            return os.path.basename(os.path.dirname(p)), bit
    return None, ""


def channel_repeats(path, beats):
    """SAME-LINE and SAME-OPENER against every other film in the channel."""
    film = os.path.dirname(os.path.abspath(path))
    channel = os.path.dirname(film)
    seen, ends = {}, {}
    for p in shortjs.films(channel):
        if os.path.dirname(os.path.abspath(p)) == film:
            continue
        slug = os.path.basename(os.path.dirname(p))
        try:
            ls = lines_of(p)
        except OSError:
            continue
        for l in ls:
            key = shortjs.norm_line(l)
            if len(key.split()) >= 4:
                seen.setdefault(key, set()).add(slug)
        for l in (ls[:1] + ls[-1:]):
            k3 = " ".join(shortjs.norm_line(l).split()[:3])
            if len(k3.split()) == 3:
                ends.setdefault(k3, set()).add(slug)
    same, opener = [], []
    sp = spoken(beats)
    for b in sp:
        key = shortjs.norm_line(b["say"])
        if not b["callback"] and key in seen:
            same.append((b["id"], b["say"], sorted(seen[key])))
    for b in (sp[:1] + sp[-1:]):
        k3 = " ".join(shortjs.norm_line(b["say"]).split()[:3])
        if k3 in ends and not b["callback"]:
            opener.append((b["id"], b["say"], sorted(ends[k3])))
    return same, opener


def check(path):
    beats = shortjs.beats(path)
    lines = [b["say"] for b in spoken(beats)]
    issues = []  # (level, rule, message)
    if not lines:
        return issues, None
    m = measure(lines)
    ch = shortjs.export_fields(path, "CHARACTER")
    if not ch.get("take"):
        issues.append(("WARN", "NO-TAKE", "no `export const CHARACTER = { take, delight, joke, after, bit }` with a `take`: write what the narrator thinks about this fact, in one sentence, before the lines"))
    if not m["first"]:
        issues.append(("WARN", "NO-I", "no first-person line: one or two a film where she bets, guesses or admits (present or conditional, never a biography)"))
    elif len(m["first"]) > 4:
        issues.append(("WARN", "NO-I", f"{len(m['first'])} first-person lines: more than 4 turns the film towards her and away from the fact"))
    if not m["stance"]:
        issues.append(("WARN", "NO-STANCE", "no line holds an opinion or a feeling about the fact: what does she think of it?"))
    if not m["react"]:
        issues.append(("WARN", "NO-REACTION", "no line reacts: plan one reaction (before the number, or straight after the hop) that isn't a sentence of fact"))
    share = len(m["plain"]) / m["n"]
    if share > 0.85:
        issues.append(("WARN", "ALL-DECLARATIVE", f"{share:.0%} of lines are third-person statements with no you, I, question or stance: a newsreader"))
    if m["n"] >= 5 and m["cv"] < 0.25:
        issues.append(("WARN", "EVEN-SHAPE", f"line lengths barely vary (CV {m['cv']:.2f}): people talk unevenly; let one line be three words and another run on"))
    if not m["person"]:
        issues.append(("NOTE", "NO-PERSON", "no named person or role: who measured, dug or counted this? (only if the ledger names them)"))
    same, opener = channel_repeats(path, beats)
    for bid, text, where in same:
        more = f" and {len(where) - 3} more" if len(where) > 3 else ""
        issues.append(("ERROR", "SAME-LINE", f"{bid}: \"{text}\" is also spoken in {', '.join(where[:3])}{more}; write it fresh from this film (or mark the beat `callback: true` if it is a deliberate callback)"))
    for bid, text, where in opener:
        issues.append(("WARN", "SAME-OPENER", f"{bid}: \"{text[:50]}\" opens like the first or last line of {', '.join(where[:3])}"))
    bit = ch.get("bit", "").strip().lower()
    if bit and bit not in ("none", "-"):
        prev_slug, prev_bit = last_other_bit(path)
        if prev_bit and prev_bit.strip().lower() == bit:
            issues.append(("ERROR", "BIT-REPEAT", f"CHARACTER.bit '{bit}' was also the last film's ({prev_slug}): never the same bit twice running"))
    return issues, m


def report(path, issues, m, hook=False):
    rel = os.path.relpath(path)
    if m is None:
        return f"character_check: {rel}: no spoken lines yet"
    head = (f"CHARACTER SCAN {rel} (skills/character): {m['n']} lines; first person {len(m['first'])}, stance {len(m['stance'])}, "
            f"reaction {len(m['react'])}, plain statements {len(m['plain'])}/{m['n']}, length CV {m['cv']:.2f}")
    if not issues:
        return head + "\nNo empty-narrator tells. The scan is the floor: the fresh reviewer decides whether she is somebody."
    order = {"ERROR": 0, "WARN": 1, "NOTE": 2}
    issues = sorted(issues, key=lambda i: order[i[0]])
    shown = issues[:8] if hook else issues
    body = "\n".join(f"- {lvl} {rule}: {msg}" for lvl, rule, msg in shown)
    tail = "\nFix from the fact and her take (skills/character), never by adding the words the scan counts." if hook else ""
    return f"{head}\n{body}{tail}"


def channel_stats(channel):
    rows, all_lines = [], []
    for p in shortjs.films(channel):
        ls = lines_of(p)
        if not ls:
            continue
        all_lines += ls
        rows.append((os.path.basename(os.path.dirname(p)), measure(ls)))
    m = measure(all_lines)
    n = max(m["n"], 1)
    out = [f"{channel}: {len(rows)} films, {m['n']} spoken lines (BEATS only)",
           f"  first person {len(m['first'])} ({len(m['first'])/n:.1%}), stance {len(m['stance'])} ({len(m['stance'])/n:.1%}), "
           f"reaction {len(m['react'])} ({len(m['react'])/n:.1%}), plain statements {len(m['plain'])/n:.0%}"]
    counts = {}
    for l in all_lines:
        k = shortjs.norm_line(l)
        if len(k.split()) >= 4:
            counts[k] = counts.get(k, 0) + 1
    rep = sorted(((c, k) for k, c in counts.items() if c > 1), reverse=True)[:5]
    for c, k in rep:
        out.append(f"  repeated line x{c}: {k}")
    empty = [s for s, r in rows if not r["first"] and not r["stance"] and not r["react"]]
    out.append(f"  films with no first person, no stance and no reaction: {len(empty)} of {len(rows)}")
    return "\n".join(out)


def main():
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("path", nargs="?", help="a film's short.js")
    ap.add_argument("--hook", action="store_true", help="short report for the PostToolUse hook")
    ap.add_argument("--channel", help="channel folder (films/why-arcade): channel-wide numbers")
    a = ap.parse_args()
    if a.channel:
        print(channel_stats(a.channel))
        return 0
    if not a.path or not a.path.endswith("short.js"):
        ap.error("give a short.js")
    issues, m = check(a.path)
    print(report(a.path, issues, m, a.hook))
    return 1 if any(i[0] == "ERROR" for i in issues) else 0


if __name__ == "__main__":
    sys.exit(main())
