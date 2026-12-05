#!/usr/bin/env python3
"""Short-form attention map: where a ~60 s vertical film risks losing the viewer.

Usage:
    python3 skills/attention/scripts/short_map.py films/<channel>/<slug> [--json] [--strict]
    python3 skills/attention/scripts/attention_map.py films/<channel>/<slug>    # delegates here when the film has a beat sheet

Reads <film>/audio/timing.json written by `toolkits/pixel-space/tools/beatsheet.mjs` (source "beatsheet":
beats = {id: start s}, words = [{w, start, chunk}] = the plates, duration). Annika narrates the
whole film: when present, <film>/audio/voice-timing.json (lines[] id/start/end/text/words, pace) gives the
measured spoken lines, and <film>/short.js (read through hook_check.load: node, regex fallback) gives the
spoken text, flags and the default export (question, follow, meter.payoffAt). Without voice-timing.json the
spoken lines are placed at beat start + sayAt and the voice checks that need measured times are skipped.

Flags (advisory; a fresh reviewer watching with the sound off, then on, decides):
    LATE-Q    no question mark in a plate by 3 s (the question must be open early)
    SLOW      a beat longer than 3.5 s (something must change every 1.5-3 s)
    DENSE     a beat above 3.5 plate words per second (cannot be read)
    FAST      a beat shorter than 1.0 s
    LENGTH    duration outside 38-52 s (the share-first cut is 40-50 s)
    END-OPEN  a question in the last beat (the close must pay the question)
    REHOOK    a stretch longer than 7.0 s with no re-hook event. Events: a beat with a new non-empty plate; a
              spoken line with "?"; a spoken line opening with a turn word (but, except, until, yet, so, and
              that's why, and then, turns out, which means, only, now); the number beat (`src`) landing; a beat
              flagged `turn: true` or `reveal: true`. Each gap is reported with its start, end and beats.
    ANSWER-LATE   FAIL: the answer line, or the number plate, starts after 80% of the duration.
    ANSWER-MISSING  no answer line can be found. ANSWER-MUTED  no plate in the answer beat or the number beat
              (the number with its label counts as carrying the answer for a muted viewer).
              The answer beat is the one marked `answer: true`; otherwise it is inferred (and said so) as the first
              spoken line at or after the number beat holding "because", "so", "that's why" or the question's
              key noun. The number beat is `number: true`, else the beat of meter.payoffAt, else the first `src`.
    SLOW-VOICE / FAST-VOICE   the narrator's measured pace (words a second, voice-timing.json) is below
              target_wps lo - 0.2 or above hi + 0.3, from `narration: {target_wps: [lo, hi]}` in
              channels/<channel>/channel.yaml (no key, no check). Informational for films voiced before the
              default changed: it says what a re-voice would change, not that the film is broken.
    FOLLOW-*  the follow A/B test: default export `follow: {arm: "none"|"line"|"door", line?, door?: "<slug>"}`.
              The follow line sits on the beat marked `follow: true` (else the last beat) right after the payoff;
              FOLLOW-LATE after 80% of the film. For "line"/"door" that beat must speak it (FOLLOW-CLOSE), at most 8 words and,
              measured, 1.8 s (FOLLOW-LONG), with no bait wording (FOLLOW-BAIT); "door" also needs a slug under
              films/<channel>/ with a rendered master, out/film.mp4 or publish/<slug>.mp4 (FOLLOW-DOOR).
              Absent `follow` prints "follow: not set" and flags nothing.
Prints a beat table with the change interval, then the flags and notes. Exit 0 unless --strict and a flag fired.
"""
import argparse
import json
import os
import re
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import hook_check  # noqa: E402  (load() reads short.js through node, regex fallback)

FAIL_KINDS = {"ANSWER-LATE", "FOLLOW-CLOSE", "FOLLOW-LONG", "FOLLOW-BAIT", "FOLLOW-DOOR"}
REHOOK_GAP = 7.0
TURN_WORDS = ["and then", "and that's why", "turns out", "which means", "but", "except", "until", "yet", "so", "only", "now"]
BAIT = [r"follow for more", r"smash", r"don'?t forget to", r"link in (my )?bio", r"\bcomment\b", r"\btag\b"]


def analyse(film, rehook_gap=REHOOK_GAP):
    t = json.load(open(os.path.join(film, "audio", "timing.json"), encoding="utf-8"))
    if t.get("source") != "beatsheet":
        raise SystemExit("not a beat-sheet timing.json (source != beatsheet): use attention_map.py for narrated films")
    dur = t["duration"]
    ids = sorted(t["beats"], key=lambda k: t["beats"][k])
    starts = [t["beats"][i] for i in ids]
    ends = starts[1:] + [dur]
    by = {i: [w for w in t.get("words", []) if w.get("chunk") == i] for i in ids}
    rows, flags = [], []
    first_q = None
    for i, s, e in zip(ids, starts, ends):
        d = e - s
        ws = by[i]
        wps = len(ws) / d if d else 0
        text = " ".join(w["w"] for w in ws)
        rows.append({"id": i, "start": round(s, 2), "dur": round(d, 2), "words": len(ws), "wps": round(wps, 2), "text": text})
        if "?" in text and first_q is None:
            first_q = s
        if d > 3.5:
            flags.append(("SLOW", s, f"{i} holds {d:.1f} s with no change"))
        if wps > 3.5:
            flags.append(("DENSE", s, f"{i}: {len(ws)} words in {d:.1f} s ({wps:.1f}/s)"))
        if d < 1.0:
            flags.append(("FAST", s, f"{i} lasts {d:.2f} s"))
    if first_q is None or first_q > 3.0:
        flags.append(("LATE-Q", first_q or 0, "no question in a plate by 3 s" if first_q is None else f"first question at {first_q:.1f} s"))
    if not 38 <= dur <= 52:
        flags.append(("LENGTH", 0, f"{dur:.1f} s (aim 40-50)"))
    if rows and "?" in rows[-1]["text"]:
        flags.append(("END-OPEN", rows[-1]["start"], "the last beat asks a question"))
    notes = []
    try:
        narration_checks(film, t, ids, starts, dur, rows, flags, notes, rehook_gap)
    except (FileNotFoundError, SystemExit):   # no short.js: older timing-only fixtures and films
        notes.append("short.js not found: REHOOK, ANSWER, PACE and FOLLOW skipped")
    return {"duration": dur, "beats": rows, "flags": flags, "notes": notes,
            "levels": {k: ("FAIL" if k in FAIL_KINDS else "WARN") for k in {f[0] for f in flags}}}


def _norm(s):
    return (s or "").replace("\u2019", "'").replace("*", "").strip()


def _read_json(path):
    try:
        return json.load(open(path, encoding="utf-8"))
    except (OSError, ValueError):
        return None


def spoken_lines(sj, vt, starts_by_id):
    """[{id, text, start, end|None}]: measured (voice-timing.json) when present, else beat start + sayAt."""
    if vt and vt.get("lines"):
        return [{"id": l.get("id"), "text": _norm(l.get("text")), "start": l["start"], "end": l.get("end"),
                 "words": l.get("words") if isinstance(l.get("words"), list) else None}
                for l in vt["lines"] if l.get("text") and "start" in l]
    out = []
    for b in sj["beats"]:
        if b.get("say") and b["id"] in starts_by_id:
            out.append({"id": b["id"], "text": _norm(b["say"]), "start": starts_by_id[b["id"]] + (b.get("sayAt") or 0.3), "end": None})
    return out


def _stem(w):
    w = w.lower()
    w = w[:-3] + "y" if w.endswith("ies") and len(w) > 4 else (w[:-1] if w.endswith("s") and len(w) > 3 else w)
    return hook_check.stem(w)


def opens_with_turn(text):
    low = re.sub(r"^[^a-z0-9]+", "", text.lower())
    return next((w for w in TURN_WORDS if re.match(re.escape(w) + r"\b", low)), None)


def sentences(l):
    """[(start s, text)] per sentence of a line: a line is one spoken thought, but a turn word or a question that opens
    its second sentence is a re-hook at that word's own time (per-word times when voice-timing.json has them)."""
    ws = l.get("words") or []
    if not ws:
        return [(l["start"], l["text"])]
    out, cur, st = [], [], None
    for w in ws:
        if st is None:
            st = w["start"]
        cur.append(w["w"])
        if re.search(r"[.?!]['\")]*$", w["w"]):
            out.append((st, _norm(" ".join(cur))))
            cur, st = [], None
    if cur:
        out.append((st, _norm(" ".join(cur))))
    return out


def number_beat(sj, starts_by_id):
    bs = sj["beats"]
    for b in bs:
        if b.get("number"):
            return b["id"]
    pa = sj.get("payoffAt")
    if isinstance(pa, (int, float)) and not isinstance(pa, bool):
        inside = [i for i, st in starts_by_id.items() if st <= pa]   # a payoff given in seconds: the beat it falls in
        if inside:
            return max(inside, key=lambda i: starts_by_id[i])
    m = re.match(r"(b\d+)", pa) if isinstance(pa, str) else None
    if m and m.group(1) in starts_by_id:
        return m.group(1)
    return next((b["id"] for b in bs if b.get("src")), None)


def rehook_events(sj, rows, lines, number_id, starts_by_id):
    ev = [(0.0, "frame one")]
    prev = ""
    for r in rows:
        txt = r["text"].strip().lower()
        if txt and txt != prev:
            ev.append((r["start"], f"plate {r['id']}"))
        if txt:
            prev = txt
    for l in lines:
        for st, sent in sentences(l):
            if "?" in sent:
                ev.append((st, f"line {l['id']} asks"))
            w = opens_with_turn(sent)
            if w:
                ev.append((st, f"line {l['id']} turns ({w})"))
    for b in sj["beats"]:
        if b["id"] not in starts_by_id:
            continue
        marked = b.get("turn") or b.get("reveal") or re.match(r"\s*turn (one|two|1|2)\b", b.get("scene") or "", re.I)  # `turn: true`, or the scene text opens "turn one:"
        if b["id"] == number_id or b.get("src") or marked:
            ev.append((starts_by_id[b["id"]], f"beat {b['id']} " + ("number" if b.get("src") or b["id"] == number_id else "turn")))
    return sorted(ev)


def channel_target(film_dir):
    root = os.path.abspath(film_dir)
    chan = os.path.basename(os.path.dirname(root))
    d = os.path.dirname(os.path.dirname(os.path.dirname(root)))
    try:
        txt = open(os.path.join(d, "channels", chan, "channel.yaml"), encoding="utf-8").read()
    except OSError:
        return None
    m = re.search(r"target_wps:\s*\[\s*([\d.]+)\s*,\s*([\d.]+)\s*\]", txt)
    return (float(m.group(1)), float(m.group(2))) if m else None


def narration_checks(film, t, ids, starts, dur, rows, flags, notes, gap=REHOOK_GAP):
    sj = hook_check.load(film)
    sb = {b["id"]: b for b in sj["beats"]}
    starts_by_id = dict(zip(ids, starts))
    vt = _read_json(os.path.join(film, "audio", "voice-timing.json"))
    lines = spoken_lines(sj, vt, starts_by_id)
    measured = bool(vt and vt.get("lines"))
    num_id = number_beat(sj, starts_by_id)

    # 1. REHOOK
    ev = rehook_events(sj, rows, lines, num_id, starts_by_id)
    times = sorted({round(e[0], 3) for e in ev} | {round(dur, 3)})
    n = 0
    for a, b in zip(times, times[1:]):
        if b - a > gap:
            n += 1
            inside = [r["id"] for r in rows if a <= r["start"] < b] or [r["id"] for r in rows if r["start"] <= a][-1:]
            flags.append(("REHOOK", a, f"{b - a:.1f} s without a re-hook, {a:.1f}-{b:.1f} s (beats {', '.join(inside)})"))
    notes.append(f"rehook: {len(ev)} events, {n} gap(s) over {gap:g} s")

    # 2. ANSWER
    marked = next((b for b in sj["beats"] if b.get("answer")), None)
    num_start = starts_by_id.get(num_id) if num_id else None
    ans_id, ans_start, how = None, None, ""
    if marked and marked["id"] in starts_by_id:
        ans_id = marked["id"]
        ln = next((l for l in lines if l["id"] == ans_id), None)
        ans_start = ln["start"] if ln else starts_by_id[ans_id]
        how = "marked answer: true"
    else:
        topic = [_stem(w) for w in hook_check.topic_words(sj)]
        floor = num_start if num_start is not None else 0.0
        # the last two lines are the share line and the close: they restate the answer ("so does whoever you send this to"),
        # they do not pay it, so they only count when marked `answer: true`
        body = lines[:-2] if len(lines) > 3 else lines
        later = [l for l in body if l["start"] >= floor]
        causal = lambda l: bool({"because", "so", "since"} & set(hook_check.words(l["text"].lower()))) or re.search(r"that's why|which means", l["text"].lower())
        noun = lambda l: any(_stem(w) in topic for w in hook_check.words(l["text"].lower()))
        # a causal line pays the question; the question's noun alone is the weaker fallback
        hit = next((l for l in later if causal(l)), None) or next((l for l in later if noun(l)), None)
        if hit:
            ans_id, ans_start = hit["id"], hit["start"]
            how = "inferred: first line at/after the number beat (not the last two) with a because/so/that's why" + ("" if causal(hit) else " (none: matched the question's noun)")
        elif num_id and any(r["id"] == num_id and r["text"].strip() for r in rows):
            ans_id, ans_start, how = num_id, num_start, "inferred: no later line pays it, the number plate does (the number is the answer)"
        elif not lines and num_id:
            ans_id, ans_start, how = num_id, num_start, "inferred: no narration, the number beat"
    limit = 0.8 * dur
    if ans_id is None:
        flags.append(("ANSWER-MISSING", 0, "no answer beat marked or inferable (mark one with `answer: true` in short.js)"))
        notes.append("answer: not found")
    else:
        notes.append(f"answer: {ans_id} at {ans_start:.1f} s ({how}); number beat {num_id or 'none'}"
                     + (f" at {num_start:.1f} s" if num_start is not None else "") + f"; limit {limit:.1f} s")
        if ans_start > limit:
            flags.append(("ANSWER-LATE", ans_start, f"the answer ({ans_id}, {how.split(':')[0]}) starts at {ans_start:.1f} s, after 80% ({limit:.1f} s)"))
        plate_of = {r["id"]: r["text"] for r in rows}
        if not (plate_of.get(ans_id, "").strip() or (num_id and plate_of.get(num_id, "").strip())):
            flags.append(("ANSWER-MUTED", ans_start, f"no plate in {ans_id}" + (f" or the number beat {num_id}" if num_id else "") + ": a muted viewer gets no answer"))
    if num_start is not None and num_start > limit and ans_id != num_id:
        flags.append(("ANSWER-LATE", num_start, f"the number plate ({num_id}) starts at {num_start:.1f} s, after 80% ({limit:.1f} s)"))
    if num_id is None:
        notes.append("number beat: none (no `src` beat, `number: true` or meter.payoffAt)")

    # 3. PACE
    tgt = channel_target(film)
    pace = (vt or {}).get("pace")
    if pace is None and measured:
        wc = sum(len(hook_check.words(l["text"])) for l in lines)
        sp = sum((l["end"] - l["start"]) for l in lines if l.get("end"))
        pace = wc / sp if sp else None
    if not measured:
        notes.append("pace: no voice-timing.json (not voiced yet)")
    elif tgt is None:
        notes.append(f"pace: {pace:.2f} words a second (no narration.target_wps in channel.yaml: not checked)")
    else:
        lo, hi = tgt
        notes.append(f"pace: {pace:.2f} words a second, target {lo}-{hi} (informational for films voiced before the new default)")
        if pace is not None and pace < lo - 0.2:
            flags.append(("SLOW-VOICE", 0, f"{pace:.2f} words/s, below {lo - 0.2:.1f} (target {lo}-{hi}; a re-voice at the new default would fix it)"))
        if pace is not None and pace > hi + 0.3:
            flags.append(("FAST-VOICE", 0, f"{pace:.2f} words/s, above {hi + 0.3:.1f} (target {lo}-{hi})"))

    # 4. FOLLOW
    fol = sj.get("follow")
    if not fol:
        notes.append("follow: not set")
        return
    arm = fol.get("arm", "none")
    if arm not in ("line", "door"):
        notes.append(f"follow: arm {arm}")
        return
    # the follow line sits on the beat marked `follow: true`, right after the payoff (about 70% as amended
    # 2026-11-17: about 35% are still watching there, about 5% at the end); older sheets: the last beat
    last = next((b for b in sj["beats"] if b.get("follow")), None) or (sj["beats"][-1] if sj["beats"] else None)
    lt = last["id"] if last else None
    st = starts_by_id.get(lt, 0)
    say = _norm((last or {}).get("say"))
    if st > 0.8 * dur:
        flags.append(("FOLLOW-LATE", st, f"the follow line's beat {lt} starts at {st:.1f} s, after 80% ({0.8 * dur:.1f} s): put it right after the payoff and mark it follow: true"))
    if not say:
        flags.append(("FOLLOW-CLOSE", st, f"arm {arm}: the follow beat {lt} has no spoken follow line"))
    else:
        nw = len(hook_check.words(say))
        if nw > 8:
            flags.append(("FOLLOW-LONG", st, f"the follow line is {nw} words (at most 8)"))
        ln = next((l for l in lines if l["id"] == lt), None)
        if ln and ln.get("end") and ln["end"] - ln["start"] > 1.8:
            flags.append(("FOLLOW-LONG", st, f"the follow line takes {ln['end'] - ln['start']:.1f} s measured (at most 1.8 s)"))
        bait = [p for p in BAIT if re.search(p, say.lower())]
        if bait:
            flags.append(("FOLLOW-BAIT", st, "bait wording in the follow line: " + ", ".join(re.sub(r"\\b|\\", "", b) for b in bait)))
    if arm == "door":
        slug = fol.get("door") or ""
        base = os.path.dirname(os.path.abspath(film))
        ddir = os.path.join(base, slug)
        ok = bool(slug) and os.path.isdir(ddir) and "/" not in slug and (
            os.path.isfile(os.path.join(ddir, "out", "film.mp4")) or os.path.isfile(os.path.join(ddir, "publish", slug + ".mp4")))
        if not ok:
            flags.append(("FOLLOW-DOOR", st, f"door slug {slug!r} has no film folder with a rendered master (out/film.mp4 or publish/{slug}.mp4) under {os.path.basename(base)}/"))
    notes.append(f"follow: arm {arm}" + (f", door {fol.get('door')}" if arm == "door" else ""))


def report(r):
    out = [f"# Short attention map: {r['duration']:.1f} s, {len(r['beats'])} beats\n",
           "| beat | start | len s | words | w/s | plate |", "|---|---|---|---|---|---|"]
    for b in r["beats"]:
        out.append(f"| {b['id']} | {b['start']} | {b['dur']} | {b['words']} | {b['wps']} | {b['text'][:60]} |")
    out.append("")
    out += [f"- {r['levels'].get(k, 'WARN')} {k} at {s:.1f} s: {m}" if k in FAIL_KINDS else f"- {k} at {s:.1f} s: {m}" for k, s, m in r["flags"]] or ["No flags."]
    if r.get("notes"):
        out += ["", "Notes:"] + [f"- {n}" for n in r["notes"]]
    return "\n".join(out)


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("film")
    ap.add_argument("--json", action="store_true")
    ap.add_argument("--strict", action="store_true")
    ap.add_argument("--rehook-gap", type=float, default=REHOOK_GAP, help="seconds without a re-hook that raise REHOOK (default 7.0)")
    a = ap.parse_args()
    r = analyse(a.film, a.rehook_gap)
    print(json.dumps(r, indent=2) if a.json else report(r))
    sys.exit(1 if a.strict and r["flags"] else 0)


if __name__ == "__main__":
    main()
