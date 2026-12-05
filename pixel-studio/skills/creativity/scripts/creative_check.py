#!/usr/bin/env python3
"""Was anything chosen? Scan a short's beat sheet for the habits of uncreative, templated work.

    python3 -I skills/creativity/scripts/creative_check.py films/why-arcade/<slug>/short.js
    python3 -I skills/creativity/scripts/creative_check.py films/why-arcade/<slug>/short.js --hook   # short report for the hook
    python3 -I skills/creativity/scripts/creative_check.py --channel films/why-arcade                # channel-wide sameness

Rules:
  NO-CHOICES        no `export const CHOICES = {...}` naming default, collision, ours, constraint, risk, cut, signature   WARN
                    (one WARN listing the missing fields; an empty `cut` is its own WARN: nothing was taken out)
  SAME-SKELETON     the beat-flag string (r reveal, t turn, A answer, F follow, N number, - none) is within edit
                    distance 2 (3 for 12+ beats) of one of the last 10 films: the format became the film                                     WARN
  SAME-OPENER       the first plate opens with the same word as 5+ of the last 10 films                                    WARN
  NEAR-OPENINGS     the alternative OPENINGS all share one picture: ten rewordings of the first idea, not ten ideas        WARN
  STOCK-COMPARISON  a comparison every explainer uses (football fields, blue whales, Olympic pools, ...)                   WARN
Spoken-line repeats across films (the same follow line in 13 films) are character_check.py's SAME-LINE;
on-screen word sameness is policy_check.py's. This scan never judges whether an idea is good: the fresh
reviewer (references/review.md) does. Passing is the floor.
Exit 1 never (all WARN); the hook shows it while the writer can still change the film.
Tooling, not film code (determinism rule doesn't apply).
"""

import argparse
import os
import re
import sys
from collections import Counter

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)  # -I drops the script dir
import shortjs  # noqa: E402

CHOICE_FIELDS = ("default", "collision", "ours", "constraint", "risk", "cut", "signature")
STOCK = re.compile(
    r"\b(football (?:field|pitch)e?s?|soccer fields?|blue whales?|olympic(?:-sized)? (?:swimming )?pools?|"
    r"empire state building|eiffel towers?|statue of liberty|double[- ]decker bus(?:es)?|school bus(?:es)?|"
    r"times (?:around|round) the (?:earth|world|equator)|to the moon and back|grains? of sand|"
    r"(?:the )?size of (?:texas|wales|a football field)|elephants? (?:in weight|heavy)|stacked end to end)\b",
    re.I,
)
STOP = set("""a an the and or but so of to in on at by for with from into onto over under up down out off as is are was were be
been it its it's this that these those there here then than one two three his her their our your my we you they he she
i me us them who what why how when where which while just very more most less frame first last same each every all no not
s t into back away again close cut shot camera from through like""".split())


def flag_string(beats):
    out = []
    for b in beats:
        f = b["flags"]
        c = "N" if b.get("number") else "A" if "answer" in f else "F" if "follow" in f else "t" if "turn" in f else "r" if "reveal" in f else "-"
        out.append(c)
    return "".join(out).rstrip("-")


def shaped(s):
    """A skeleton worth comparing: at least 5 flagged beats (older beat sheets have no flags)."""
    return sum(ch != "-" for ch in s) >= 5


def edit_distance(a, b):
    prev = list(range(len(b) + 1))
    for i, ca in enumerate(a, 1):
        cur = [i]
        for j, cb in enumerate(b, 1):
            cur.append(min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (ca != cb)))
        prev = cur
    return prev[-1]


def recent_others(path, n=10):
    film = os.path.dirname(os.path.abspath(path))
    channel = os.path.dirname(film)
    others = [p for p in shortjs.films(channel) if os.path.dirname(os.path.abspath(p)) != film]
    others.sort(key=lambda p: os.path.getmtime(p), reverse=True)
    return others[:n]


def openings_scenes(path):
    block = shortjs.export(path, "OPENINGS")
    if not block:
        return []
    scenes = []
    for obj in shortjs._objects(block):
        m = re.search(r"\bscene\s*:\s*(?:" + shortjs.STR + ")", obj, re.S)
        if m:
            scenes.append(next(g for g in m.groups() if g is not None))
    return scenes


def content_words(text):
    return {w for w in re.findall(r"[a-z]+", text.lower()) if w not in STOP and len(w) > 2}


def near_openings(scenes):
    """A heuristic: True when one picture word is in 60%+ of the alternatives' scenes (one picture said ten ways),
    or the mean pairwise overlap is high. Whether two openings take the same *angle* is the reviewer's call.
    Returns (flag, shared words, mean overlap)."""
    if len(scenes) < 4:
        return False, set(), 0.0
    sets = [content_words(s) for s in scenes]
    common = set.intersection(*sets) if sets else set()
    pairs, total = 0, 0.0
    for i in range(len(sets)):
        for j in range(i + 1, len(sets)):
            u = sets[i] | sets[j]
            if u:
                total += len(sets[i] & sets[j]) / len(u)
                pairs += 1
    mean = total / pairs if pairs else 0.0
    # the noun every alternative mentions is the picture they all reuse
    counts = Counter(w for s in sets for w in s)
    everywhere = {w for w, c in counts.items() if c >= 0.6 * len(sets)}
    return bool(common) or mean > 0.3 or bool(everywhere), common or everywhere, mean


def check(path):
    beats = shortjs.beats(path)
    issues = []
    if not beats:
        return issues, None
    choices = shortjs.export_fields(path, "CHOICES")
    missing = [f for f in CHOICE_FIELDS if not choices.get(f, "").strip()]
    if missing and len(missing) == len(CHOICE_FIELDS):
        issues.append(("WARN", "NO-CHOICES", "no `export const CHOICES = { default, collision, ours, constraint, risk, cut, signature }`: "
                       "name the field's default film, the collision, the choice that is ours, this film's one constraint, its risk, "
                       "what was cut and the signature a viewer would retell (skills/creativity)"))
    elif missing:
        issues.append(("WARN", "NO-CHOICES", f"CHOICES is missing {', '.join(missing)}"))
    if choices and not choices.get("cut", "").strip():
        issues.append(("WARN", "NO-CUT", "nothing was cut: run the subtraction pass and name at least one beat and one line taken out"))

    skel = flag_string(beats)
    others = recent_others(path)
    close = []
    for p in others:
        try:
            s = flag_string(shortjs.beats(p))
        except OSError:
            continue
        if shaped(s) and shaped(skel) and edit_distance(skel, s) <= (3 if min(len(s), len(skel)) >= 12 else 2):
            close.append((os.path.basename(os.path.dirname(p)), s))
    if close:
        names = ", ".join(f"{n} ({s})" for n, s in close[:3])
        issues.append(("WARN", "SAME-SKELETON", f"beat skeleton {skel} is within a few edits of {names}: the format is making this film; "
                       "change its shape (where the answer lands, what the turn is, what is cut)"))

    first_plate = next((b["plate"] for b in beats if b["plate"]), "")
    w0 = first_plate.split()[0].lower() if first_plate else ""
    if w0:
        firsts = []
        for p in others:
            try:
                fp = next((b["plate"] for b in shortjs.beats(p) if b["plate"]), "")
            except OSError:
                fp = ""
            if fp:
                firsts.append(fp.split()[0].lower())
        same = sum(1 for f in firsts if f == w0)
        if same >= 5:
            issues.append(("WARN", "SAME-OPENER", f"the first plate opens with \"{w0}\" like {same} of the last {len(firsts)} films: vary the hook type"))

    scenes = openings_scenes(path)
    flag, shared, mean = near_openings(scenes)
    if flag:
        what = f"all share \"{', '.join(sorted(shared)[:4])}\"" if shared else f"mean overlap {mean:.0%}"
        issues.append(("WARN", "NEAR-OPENINGS", f"the {len(scenes)} alternative OPENINGS {what}: one picture reworded, not {len(scenes)} ideas; "
                       "generate past the first five, each from a different lens and a different first picture"))

    for b in beats:
        for text in (b["say"], b["plate"]):
            m = STOCK.search(text)
            if m:
                issues.append(("WARN", "STOCK-COMPARISON", f"{b['id']}: \"{m.group(0)}\" is the comparison every explainer reaches for; "
                               "find the scale the viewer owns in this film's world, or keep it only if it is truly the clearest"))
    return issues, {"skeleton": skel, "choices": len(CHOICE_FIELDS) - len(missing), "openings": len(scenes)}


def report(path, issues, m, hook=False):
    rel = os.path.relpath(path)
    if m is None:
        return f"creative_check: {rel}: no beats yet"
    head = f"CREATIVITY SCAN {rel} (skills/creativity): skeleton {m['skeleton']}; CHOICES {m['choices']}/{len(CHOICE_FIELDS)}; openings {m['openings']}"
    if not issues:
        return head + "\nNo template habits found. The scan is the floor: the fresh reviewer decides whether anything here is ours."
    shown = issues[:7] if hook else issues
    body = "\n".join(f"- {lvl} {rule}: {msg}" for lvl, rule, msg in shown)
    tail = "\nFix by choosing (a farther angle, a cut, a specific), never by decorating the template." if hook else ""
    return f"{head}\n{body}{tail}"


def channel_stats(channel):
    rows = []
    for p in shortjs.films(channel):
        b = shortjs.beats(p)
        if b:
            fp = next((x["plate"] for x in b if x["plate"]), "")
            rows.append((os.path.basename(os.path.dirname(p)), flag_string(b), fp.split()[0].lower() if fp else "",
                         len(shortjs.export_fields(p, "CHOICES")) > 0, near_openings(openings_scenes(p))[0]))
    n = len(rows)
    skels = Counter(r[1] for r in rows if shaped(r[1]))
    clusters = 0
    for i in range(n):
        if shaped(rows[i][1]) and any(j != i and shaped(rows[j][1]) and edit_distance(rows[i][1], rows[j][1]) <= (3 if min(len(rows[i][1]), len(rows[j][1])) >= 12 else 2) for j in range(n)):
            clusters += 1
    out = [f"{channel}: {n} films with beats ({sum(shaped(r[1]) for r in rows)} with flagged skeletons)",
           f"  films whose skeleton is within 2-3 edits of another film's: {clusters} of {n}",
           f"  first plate's first word: " + ", ".join(f"{w or '(none)'} {c}" for w, c in Counter(r[2] for r in rows).most_common(4)),
           f"  films with CHOICES: {sum(r[3] for r in rows)} of {n}",
           f"  films whose OPENINGS reword one picture: {sum(r[4] for r in rows)}"]
    top = skels.most_common(3)
    if top:
        out.append("  most common skeletons: " + "; ".join(f"{s} x{c}" for s, c in top))
    return "\n".join(out)


def main():
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("path", nargs="?", help="a film's short.js")
    ap.add_argument("--hook", action="store_true")
    ap.add_argument("--channel", help="channel folder (films/why-arcade): channel-wide sameness")
    a = ap.parse_args()
    if a.channel:
        print(channel_stats(a.channel))
        return 0
    if not a.path or not a.path.endswith("short.js"):
        ap.error("give a short.js")
    issues, m = check(a.path)
    print(report(a.path, issues, m, a.hook))
    return 0


if __name__ == "__main__":
    sys.exit(main())
