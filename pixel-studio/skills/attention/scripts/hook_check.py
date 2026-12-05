#!/usr/bin/env python3
"""Hook check: a FILTER for weak openings, not an oracle and never a ranker.

Usage:
    python3 -I skills/attention/scripts/hook_check.py films/why-arcade/<slug> [--json]
    python3 -I skills/attention/scripts/hook_check.py films/why-arcade/<slug>/short.js

Why a filter: in the one public test we know of (a hook scorer on real Instagram posts) scores caught bad
hooks (AUC 0.83) but could not choose between good ones (AUC 0.56); only specificity separated winners
from losers. So this script rejects openings that break known rules. A PASS means "not obviously weak",
never "this one will win". Choosing between survivors is a fresh reviewer watching the first 3 s muted,
and after 1,000 followers a live trial reel (skills/attention/SKILL.md, "three openings").

Reads <film>/short.js (needs node: it imports the file) and checks BEATS[0] (the chosen opening) and every
entry of an optional `export const OPENINGS = [ {id, beats, plate, say, sayAt, scene}, x3 ]` (alternatives
to BEATS[0]; an extra named export changes nothing in the runtime). Each check is FAIL (rejects the
opening) or WARN (advisory):

  specificity  FAIL  no digit/number, proper noun or topic noun on screen or in the line (vague words only)
  topic        FAIL  no word of the film's topic noun on a plate by 3 s
  plate words  FAIL  a plate of 10+ words; WARN 8-9 (target 6; 7 passes: the house question form, e.g.
                     'why can't you catch / a falling dollar?', runs to 7 in finished films)
  question     FAIL  no "?" in a plate or the spoken line by 3 s (a test or what-if form counts)
  motion       WARN  scene text gives frame one no moving hero, or no change marker around 0.5 s
  banned       FAIL  a banned opener ("did you know", "welcome", "today we", "let's", "ever wondered"...)

Exit 1 when the chosen opening (BEATS[0]) FAILS, else 0. Output is PASS/FAIL per opening with reasons.
"""
import argparse
import json
import os
import re
import subprocess
import sys

STOP = set("""a an the and or but of to in on at for with from by as is are was were be been it its this that these
those you your my our their his her do does did can cant can't could would will what why how when where which who whom
if so than then there here not no yes just very really about into out up down over under again more most some any
all each every one two have has had get got make made go goes going isnt isn't dont don't doesnt doesn't didnt
didn't wasnt wouldnt shouldnt cant couldnt""".split())
VAGUE = {"thing", "things", "stuff", "something", "amazing", "crazy", "incredible", "fact", "facts", "secret",
         "secrets", "insane", "mind", "blowing", "unbelievable", "shocking", "wild", "weird", "interesting",
         "awesome", "truth", "reason", "reasons", "way", "ways", "everything", "nothing"}
BANNED = [
    r"\bhi\b", r"\bhey\b", r"\bhello\b", r"\bwelcome\b", r"\bdid you know\b", r"\bin this video\b",
    r"\btoday we\b", r"\blet'?s\b", r"\bever wondered\b", r"\bhave you ever\b", r"\bwhat if i told you\b",
    r"\byou won'?t believe\b", r"\bfun fact\b", r"\bbuckle up\b", r"\bget ready\b", r"\bhere'?s (the|a) ",
    r"^so\b", r"\| so\b", r"\bokay,? so\b", r"\bgather round\b", r"\bprepare to\b", r"\bthis is (the )?story\b",
]
NUMWORDS = set("""zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen
seventeen eighteen nineteen twenty thirty forty fifty sixty seventy eighty ninety hundred thousand million billion
trillion half double triple dozen""".split())
MOTION = set("""moves moving moved walks walking walk runs running run falls falling fall drops dropping drop jets jet
swims swimming swim flies flying fly jumps jumping jump spins spinning spin pulses pulsing beats beating beat
glows glowing turns turning turn lifts lifting lift swings swinging rises rising rise sinks sinking sink rolls
rolling roll drifts shakes shaking shake wobbles wobbling wobble twitches twitching flicks blinks blinking
climbs climbing crawls crawling crawl streams streaming bounces bouncing pours pouring flows flowing grows
growing shrinks shrinking collapses collapsing curls curling bends bending speeds racing races chases
chasing slides sliding stretches stretching shoots shooting launches launching erupts exploding explodes
tumbles tumbling spins hangs dangles dangling heaves heaving flaps flapping buzzes hops hopping squirts
dives diving lands landing pushes pulling pulls pushing sweeps sweeping orbits orbiting counts counting
ticks ticking runs already""".split())
CHANGE = re.compile(r"\b(cut|cuts|then|pop|pops|at the square|pulls? (back|straight)|swings?|snaps?|jumps?|"
                    r"flips?|drops?|lifts?|rise|rises|turns?|brows|opens?|lands?|punch|whip|zoom|push in)\b", re.I)


def words(s):
    return re.findall(r"[A-Za-z0-9']+", s.lower())


def plate_text(plate):
    return " ".join(re.sub(r"[*_]", "", l) for l in (plate or []))


def plate_words(plate):
    return len(words(plate_text(plate)))


def stem(w):
    return w[:5] if len(w) > 5 else w


def content(ws):
    return [w for w in ws if w not in STOP and len(w) > 2]


# ---------------------------------------------------------------- reading short.js

NODE_JS = r"""
import { pathToFileURL } from 'node:url';
const m = await import(pathToFileURL(process.argv[1]).href);
const d = m.default || {};
const pick = (b) => ({ id: b.id, beats: b.beats, dur: b.dur, plate: b.plate || [], say: b.say || '', sayAt: b.sayAt, scene: b.scene || '', plateAt: b.plateAt, src: b.src || '', turn: !!b.turn, reveal: !!b.reveal, answer: !!b.answer, number: !!b.number, follow: !!b.follow });
const beats = (m.BEATS || d.beats || []).map(pick);
const openings = Array.isArray(m.OPENINGS) ? m.OPENINGS.map(pick) : [];
console.log('@@JSON@@' + JSON.stringify({ title: d.title || '', question: d.question || '', bpm: d.bpm || m.BPM || 120, beats, openings, follow: d.follow || null, payoffAt: (d.meter && d.meter.payoffAt) || '' }));
"""


def regex_fallback(src):
    """Very small fallback when node cannot import the file: reads `{ id: "bN", ... plate: [...] ...` lines."""
    beats = []
    for m in re.finditer(r'\{\s*id:\s*"(b\d+)"(.*?)(?=\n\s*\{\s*id:|\n\];)', src, re.S):
        body = m.group(2)
        pl = re.search(r'plate:\s*\[(.*?)\]', body, re.S)
        plate = re.findall(r'"((?:[^"\\]|\\.)*)"', pl.group(1)) if pl else []
        say = re.search(r'say:\s*"((?:[^"\\]|\\.)*)"', body)
        scene = re.search(r'scene:\s*"((?:[^"\\]|\\.)*)"', body)
        nb = re.search(r'\bbeats:\s*(\d+)', body)
        srcm = re.search(r'\bsrc:\s*"((?:[^"\\]|\\.)*)"', body)
        beats.append({"id": m.group(1), "beats": int(nb.group(1)) if nb else None, "dur": None, "plate": plate,
                      "say": say.group(1) if say else "", "sayAt": None, "scene": scene.group(1) if scene else "",
                      "plateAt": None, "src": srcm.group(1) if srcm else "",
                      "turn": bool(re.search(r'\bturn:\s*true', body)), "reveal": bool(re.search(r'\breveal:\s*true', body)),
                      "answer": bool(re.search(r'\banswer:\s*true', body)), "number": bool(re.search(r'\bnumber:\s*true', body)), "follow": bool(re.search(r'\bfollow:\s*true', body))})
    t = re.search(r'title:\s*"([^"]*)"', src)
    q = re.search(r'question:\s*"([^"]*)"', src)
    bpm = re.search(r'\bbpm:\s*(\d+)', src) or re.search(r'BPM\s*=\s*(\d+)', src)
    return {"title": t.group(1) if t else "", "question": q.group(1) if q else "", "bpm": int(bpm.group(1)) if bpm else 120,
            "beats": beats, "openings": [], "follow": None, "payoffAt": ""}


def load(path):
    if os.path.isdir(path):
        path = os.path.join(path, "short.js")
    if not os.path.isfile(path):
        raise SystemExit(f"no short.js at {path}")
    path = os.path.abspath(path)
    try:
        r = subprocess.run(["node", "--input-type=module", "-e", NODE_JS, path], capture_output=True, text=True, timeout=120)
        out = r.stdout
        if "@@JSON@@" in out:
            data = json.loads(out.split("@@JSON@@")[-1])
            data["source"] = "node"
        else:
            raise RuntimeError(r.stderr[-200:])
    except Exception:
        data = regex_fallback(open(path, encoding="utf-8").read())
        data["source"] = "regex"
    data["dir"] = os.path.dirname(path)
    return data


def topic_words(film):
    """Topic words from the question, else the title, else publish.md's heading."""
    q = film.get("question") or film.get("title") or ""
    if not q:
        p = os.path.join(film["dir"], "publish.md")
        if os.path.isfile(p):
            m = re.search(r"^#.*?:\s*(.+)$", open(p, encoding="utf-8").read(), re.M)
            q = m.group(1) if m else ""
    if not q and film["beats"]:
        q = plate_text(film["beats"][0]["plate"])
    generic = {"why", "what", "how", "if", "happens", "happen", "actually", "ever", "feel", "feels", "work", "works",
               "catch", "stop", "stops", "take", "takes", "need", "needs", "look", "looks", "think", "mean", "means"}
    ws = [w for w in content(words(q)) if w not in generic]
    return ws or content(words(q))


# ---------------------------------------------------------------- timing

def seq_starts(film, seq, chosen):
    """Start second of each beat in seq. Chosen opening uses audio/timing.json when it exists; else beats*60/bpm."""
    if chosen:
        tj = os.path.join(film["dir"], "audio", "timing.json")
        if os.path.isfile(tj):
            try:
                b = json.load(open(tj, encoding="utf-8")).get("beats", {})
                if all(x["id"] in b for x in seq[:6]):
                    return [b[x["id"]] for x in seq]
            except Exception:
                pass
    beat_sec = 60.0 / (film.get("bpm") or 120)
    t, out = 0.0, []
    for b in seq:
        out.append(t)
        t += (b["beats"] * beat_sec) if b.get("beats") else (b.get("dur") or 2.5)
    return out


# ---------------------------------------------------------------- checks

def check_opening(film, opening, rest, chosen):
    seq = [opening] + rest
    starts = seq_starts(film, seq, chosen)
    early = [b for b, s in zip(seq, starts) if s < 3.0]   # beats starting before 3 s
    plates3 = " ".join(plate_text(b["plate"]) for b in early)
    says3 = " ".join(b["say"] for b in early)
    first = opening
    first_text = (plate_text(first["plate"]) + " " + first["say"]).strip()
    res = []  # (level, check, message)

    # (a) specificity
    toks = words(first_text)
    has_num = bool(re.search(r"\d", first_text)) or any(t in NUMWORDS for t in toks)
    proper = bool(re.search(r"(?<![.!?]\s)(?<!^)\b[A-Z][a-z]{2,}", first["say"]))
    tw = topic_words(film)
    topic_hit = any(stem(t) in stem_set(words(first_text)) for t in tw)
    vague = [t for t in toks if t in VAGUE]
    if has_num or proper or (topic_hit and len(content(toks)) >= 2):
        res.append(("PASS", "specificity", "number/proper noun/topic noun on screen or in the line"
                    + (f" (vague: {', '.join(vague)})" if vague else "")))
    else:
        res.append(("FAIL", "specificity", "no digit, number, proper noun or topic noun in the first plate or line"
                    + (f"; vague: {', '.join(vague)}" if vague else "")))

    # (b) topic noun on a plate by 3 s
    pset = stem_set(words(plates3))
    if any(stem(t) in pset for t in tw):
        res.append(("PASS", "topic", f"topic noun on screen by 3 s ({', '.join(t for t in tw if stem(t) in pset)})"))
    else:
        res.append(("FAIL", "topic", f"topic words ({', '.join(tw) or 'none found'}) not on any plate by 3 s"))

    # (c) plate words
    worst = max((plate_words(b["plate"]) for b in early), default=0)
    if worst <= 7:
        res.append(("PASS", "plate words", f"at most {worst} words a plate"))
    elif worst <= 9:
        res.append(("WARN", "plate words", f"a plate has {worst} words (target 6; the house question form runs to 7)"))
    else:
        res.append(("FAIL", "plate words", f"a plate has {worst} words (target 6; 10 or more cannot be read in a glance)"))

    # (d) question open by 3 s
    qtext = plates3 + " " + says3
    scene3 = " ".join(b["scene"] for b in early).lower()
    if "?" in qtext or re.match(r"\s*(what if|why|how|which|can|could|would|do|does)\b", first_text.lower()):
        res.append(("PASS", "question", "a question is open by 3 s"))
    elif re.search(r"\b(try|test|guess|hold|count|pick)\b", qtext.lower()):
        res.append(("PASS", "question", "a test/guess form is open by 3 s"))
    else:
        res.append(("FAIL", "question", "no \"?\" and no test/guess form in plates or line by 3 s"))

    # (e) motion on frame one and a change near 0.5 s
    scene = first["scene"]
    f1 = re.split(r";|\bcut\b|:\s", scene, maxsplit=3)
    f1txt = scene[:260].lower()
    if scene.lower().startswith("frame one:"):
        f1txt = scene[10:260].lower()
    moving = [w for w in words(f1txt) if w in MOTION]
    change = bool(CHANGE.search(scene)) or scene.count(";") >= 1 or len(f1) > 1
    if moving and change:
        res.append(("PASS", "motion", f"hero moves ({', '.join(sorted(set(moving))[:3])}) and a change follows"))
    elif not scene:
        res.append(("WARN", "motion", "no scene text to judge frame-one motion"))
    else:
        why = []
        if not moving:
            why.append("no moving-hero verb in the frame-one text")
        if not change:
            why.append("no change marker (cut, pop, turn...) around 0.5 s")
        res.append(("WARN", "motion", "; ".join(why)))

    # (f) banned openers
    low = (plate_text(first["plate"]) + " | " + first["say"]).lower()
    hits = [p for p in BANNED if re.search(p, low)]
    if hits:
        res.append(("FAIL", "banned opener", "matches: " + ", ".join(re.sub(r"\\b|\\", "", h) for h in hits)))
    else:
        res.append(("PASS", "banned opener", "none"))

    status = "FAIL" if any(l == "FAIL" for l, _, _ in res) else ("WARN" if any(l == "WARN" for l, _, _ in res) else "PASS")
    return {"id": first["id"], "status": status, "chosen": chosen,
            "opening": " / ".join(first["plate"]) or first["say"][:60],
            "checks": [{"level": l, "check": c, "note": m} for l, c, m in res]}


def stem_set(ws):
    return {stem(w) for w in ws}


def analyse(path):
    film = load(path)
    if not film["beats"]:
        raise SystemExit("no beats found in short.js")
    rest = film["beats"][1:]
    results = [check_opening(film, film["beats"][0], rest, True)]
    for i, o in enumerate(film["openings"]):
        r = check_opening(film, o, rest, False)
        r["id"] = o.get("id") or f"opening-{i + 1}"
        results.append(r)
    return {"film": os.path.basename(film["dir"]), "source": film["source"], "topic": topic_words(film),
            "openings": results, "chosen_status": results[0]["status"],
            "note": "a filter for weak openings, not an oracle: PASS means not obviously weak, never 'will win'"}


def report(r):
    out = [f"# Hook check: {r['film']} (a filter, not an oracle; PASS = not obviously weak)",
           f"topic words: {', '.join(r['topic'])}  (read via {r['source']})", ""]
    if len(r["openings"]) == 1:
        out.append("(no OPENINGS export: only the chosen opening is checked)\n")
    for o in r["openings"]:
        tag = " [chosen BEATS[0]]" if o["chosen"] else ""
        out.append(f"{o['status']}  {o['id']}{tag}: {o['opening']}")
        for c in o["checks"]:
            if c["level"] != "PASS":
                out.append(f"    {c['level']:4} {c['check']}: {c['note']}")
    return "\n".join(out)


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("film")
    ap.add_argument("--json", action="store_true")
    a = ap.parse_args()
    r = analyse(a.film)
    print(json.dumps(r, indent=2) if a.json else report(r))
    sys.exit(1 if r["chosen_status"] == "FAIL" else 0)


if __name__ == "__main__":
    main()
