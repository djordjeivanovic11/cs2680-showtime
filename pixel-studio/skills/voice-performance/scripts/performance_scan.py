#!/usr/bin/env python3
"""Pre-generation performance-risk scan for a narrated film (free, deterministic, stdlib only).

    python3 skills/voice-performance/scripts/performance_scan.py <film> [--out FILE] [--json] [--stdout]

It reads <film>/script.md and <film>/audio/voice.json, reproduces the chunking that
skills/voiceover/scripts/voiceover.mjs does (parse-script.mjs: paragraphs, acts, {pause};
mergeShortParagraphs; chunkParagraph; the gapBefore rule), and flags places where the
SCRIPT SHAPE or CHUNKING makes a bad performance likely. When <film>/audio/timing.json
exists it also reports what was measured in the generated audio (gaps, pace per act).

HONESTY: this predicts risks. It never heard anything and cannot judge a performance.
Every item is a place to listen, or a cheap repair to consider before paying for audio.
Exit status is 1 only when an ERROR-level item exists (things that are certain to go
wrong: markup that would be spoken, a pronunciation alias that would corrupt common words).
Report: <film>/audio/performance-scan.md.
"""
from __future__ import annotations

import json
import re
import sys
from collections import Counter, OrderedDict
from pathlib import Path
from statistics import mean, pstdev

# ---- repo defaults mirrored from voiceover.mjs (DEFAULT_VOICE) -------------------------------
DEFAULT_PAUSE = {"lead": 0.4, "paragraph": 0.6, "act": 1.2, "tail": 1.0}
DEFAULT_WPM = 150
DEFAULT_MAX_CHUNK = 2400
IN_PARAGRAPH_GAP = 0.15  # gapBefore() for a second chunk inside one paragraph
CONTEXT_CHARS = 400  # previous_text / next_text window

# ---- thresholds (project judgment, not measured cutoffs; see references/research.md) ---------
SHORT_CHUNK_WORDS = 10
RUN_SAME_LEN = 4  # consecutive sentences whose lengths differ by <= SAME_LEN_SPREAD
SAME_LEN_SPREAD = 2
RUN_STACCATO = 3  # consecutive sentences of <= STACCATO_WORDS words
STACCATO_WORDS = 5
LONG_SENTENCE_WORDS = 32
SEAMS_PER_MIN_WARN = 6.0
UNIFORM_GAP_SHARE = 0.8

PAUSE_RE = re.compile(r"\{\s*pause\s+(\d+(?:\.\d+)?)\s*s\s*\}", re.I)
SENT_END = re.compile(r"[.!?…][\"”’)]*$")

STRONG_OPENERS = {"so", "because", "which", "but", "and", "yet", "then", "instead", "otherwise", "or", "therefore", "meaning", "still", "since", "though", "although", "unless"}
PHRASE_OPENERS = ("that's why", "that is why", "that means", "this means", "which means", "so that", "and so", "here's why", "which is why", "and that", "but that", "the reason", "that's because", "it's because")
WH_AUX = {"what", "why", "how", "who", "whom", "whose", "where", "when", "which", "is", "are", "was", "were", "do", "does", "did", "can", "could", "will", "would", "should", "shall", "may", "might", "have", "has", "had", "isn't", "aren't", "doesn't", "don't", "didn't", "won't", "can't", "wouldn't", "shouldn't", "or", "and", "but", "so"}
COMMON_WORDS = set("""a i the in on it is to of and or so but as at be by do if no we he me my up us all are can for not one out see was you new now two bit set get red an am any her him his how its let may off old our own say she too use who why yes yet it's i'm that this with from they what when will your""".split())
NOT_NAMES = set("""i i'm i'll i've i'd the a an monday tuesday wednesday thursday friday saturday sunday january february march april may june july august september october november december""".split())
# units and scale words after which normalize.mjs does NOT read a 4-digit number as a year
NORMALIZER_UNITS = {"mph", "kph", "km/h", "km", "m", "cm", "mm", "ft", "mi", "kg", "g", "lb", "lbs", "t", "°c", "°f", "kw", "mw", "gw", "kwh", "hz", "khz", "mhz", "ghz", "thousand", "million", "billion", "trillion"}
HETERONYMS = ("read", "lead", "live", "wind", "tear", "bass", "wound", "minute", "close", "row")
UNIT_SYMBOL = re.compile(r"[/&+=×÷°²³%$€£]")


# ---- parse (port of parse-script.mjs) -------------------------------------------------------
class ParseError(Exception):
    pass


def parse_script(md: str):
    m = re.search(r"^##\s+Narration\s*$", md, re.M)
    if not m:
        raise ParseError('script.md: no "## Narration" section')
    body = "\n".join(md[m.start():].split("\n")[1:])
    nxt = re.search(r"^##\s+", body, re.M)
    if nxt:
        body = body[: nxt.start()]
    body = re.sub(r"<!--[\s\S]*?-->", " ", body)
    paragraphs = []
    pending_act = None
    pending_beats: list[str] = []
    seen: set[str] = set()
    for block in re.split(r"\n[ \t]*\n", body):
        lines = []
        for line in (l.strip() for l in block.split("\n")):
            if not line:
                continue
            a = re.match(r'^\[act:(\d+)\s+"([^"]*)"\]$', line)
            if a:
                pending_act = {"n": int(a.group(1)), "title": a.group(2)}
                continue
            if re.match(r"^#+\s", line):
                raise ParseError(f'script.md: heading "{line}" inside ## Narration would be spoken')
            lines.append(line)
        if not lines:
            continue
        text = re.sub(r"\[c\d+(?:\s*,\s*c?\d+)*\]", " ", " ".join(lines))
        parts = PAUSE_RE.split(text)  # [segment, seconds, segment, ...]
        for s in range(0, len(parts), 2):
            segment = re.sub(r"\{[^{}]*\}", " ", parts[s])
            if re.search(r"[{}]", segment):
                raise ParseError(f'script.md: unbalanced {{ }} near "{segment.strip()[:60]}"')
            pause_after = float(parts[s + 1]) if s + 1 < len(parts) else None
            tokens = []
            for piece in segment.split():
                beats = re.findall(r"\[(b\d+[a-z]?)\]", piece)
                for b in beats:
                    if b in seen:
                        raise ParseError(f"script.md: beat {b} appears twice")
                    seen.add(b)
                pending_beats.extend(beats)
                word = re.sub(r"\[(b\d+[a-z]?)\]", "", piece)
                if re.search(r"\[[^\]]*\]", word):
                    raise ParseError(f'script.md: unknown marker in "{piece}"')
                if not word:
                    continue
                tokens.append({"text": word, "beats": pending_beats})
                pending_beats = []
            if not tokens:
                if pause_after is not None and paragraphs:
                    paragraphs[-1]["pauseAfter"] = pause_after
                continue
            p = {"act": pending_act, "tokens": tokens}
            if pause_after is not None:
                p["pauseAfter"] = pause_after
            paragraphs.append(p)
            pending_act = None
    if pending_beats:
        raise ParseError("script.md: beat(s) at the very end have no word to attach to")
    if not paragraphs:
        raise ParseError("script.md: the Narration section is empty")
    return paragraphs


def merge_short_paragraphs(paragraphs, max_chars=0):
    if not max_chars:
        return paragraphs

    def chars(p):
        return sum(len(t["text"]) + (1 if i else 0) for i, t in enumerate(p["tokens"]))

    merged: list[dict] = []
    for p in paragraphs:
        cp = {**p, "tokens": [dict(t) for t in p["tokens"]]}
        prev = merged[-1] if merged else None
        if prev and cp["act"] is None and prev.get("pauseAfter") is None and chars(prev) + 1 + chars(cp) <= max_chars:
            prev["tokens"].extend(cp["tokens"])
            if cp.get("pauseAfter") is not None:
                prev["pauseAfter"] = cp["pauseAfter"]
        else:
            merged.append(cp)
    return merged


def split_core(tok: str):
    m = re.match(r"^([“\"'‘(\[]*)(.*?)([.,;:!?”\"'’)\]…]*)$", tok)
    return m.group(1), m.group(2), m.group(3)


class Aliases:
    """Mirror of normalizeTokens' dictionary lookup (exact full, exact core, lower-case core)."""

    def __init__(self, d):
        self.d = d or {}
        self.lower = {k.lower(): v for k, v in self.d.items()}

    def lookup(self, tok):
        lead, core, trail = split_core(tok)
        full = lead + core + trail
        if full in self.d:
            return self.d[full]
        if core in self.d:
            return self.d[core]
        return self.lower.get(core.lower())


def chunk_paragraph(words_len, ends, max_chars):
    out, cur, ln = [], [], 0
    n = len(words_len)
    for i in range(n):
        cur.append(i)
        ln += words_len[i] + 1
        if ln > max_chars * 0.8 and ends[i] and i < n - 1:
            out.append(cur)
            cur, ln = [], 0
    if cur:
        out.append(cur)
    return out


def build_chunks(paragraphs, voice, max_chunk):
    pause = {**DEFAULT_PAUSE, **(voice.get("pause") or {})}
    merge = int(voice.get("merge_short_paragraphs_chars") or 0)
    al = Aliases(voice.get("pronunciations"))
    # tag the last token of every paragraph with its authored pause (before merging)
    for p in paragraphs:
        p["tokens"][-1] = {**p["tokens"][-1], "pause_after": p.get("pauseAfter")}
    merged = merge_short_paragraphs(paragraphs, merge)
    chunks = []
    pause_before = None
    for p in merged:
        toks = []
        for t in p["tokens"]:
            a = al.lookup(t["text"])
            lead, core, trail = split_core(t["text"])
            spoken = (lead + a + trail) if a is not None else t["text"]
            toks.append({**t, "spoken": spoken})
        lens = [len(t["spoken"]) for t in toks]
        ends = [bool(SENT_END.search(t["text"])) for t in toks]
        for k, idxs in enumerate(chunk_paragraph(lens, ends, max_chunk)):
            ct = [toks[i] for i in idxs]
            chunks.append({
                "act": p["act"] if k == 0 else None,
                "first_in_paragraph": k == 0,
                "pause_before": pause_before if k == 0 else None,
                "tokens": ct,
                "text": " ".join(t["spoken"] for t in ct),
            })
        pause_before = p.get("pauseAfter")
    for i, c in enumerate(chunks):
        c["id"] = f"c{i + 1:02d}"
        if i == 0:
            c["gap"] = pause["lead"]
        elif c["act"]:
            c["gap"] = max(pause["act"], c["pause_before"] or 0)
        elif c["first_in_paragraph"]:
            c["gap"] = c["pause_before"] if c["pause_before"] is not None else pause["paragraph"]
        else:
            c["gap"] = IN_PARAGRAPH_GAP
        c["authored_pause"] = c["pause_before"] is not None and c["first_in_paragraph"]
        c["words"] = len(c["tokens"])
    return chunks, pause


# ---- sentences ------------------------------------------------------------------------------
def sentences_of(chunks):
    """Token-level sentences across the film. Each: words, text, beat, chunk, ends, pause_after."""
    out = []
    last_beat = None
    for c in chunks:
        cur = []
        for t in c["tokens"]:
            if t["beats"]:
                last_beat = t["beats"][0]
            cur.append(t)
            if SENT_END.search(t["text"]):
                out.append(_sent(cur, c, last_beat_at_start=cur[0]["beats"][0] if cur[0]["beats"] else None, fallback=last_beat))
                cur = []
        if cur:
            out.append(_sent(cur, c, last_beat_at_start=None, fallback=last_beat))
    # beat labels: carry the most recent beat forward
    carry = None
    for s in out:
        if s["beat"]:
            carry = s["beat"]
        else:
            s["beat"] = carry
    return out


def _sent(toks, chunk, last_beat_at_start, fallback):
    first_beat = next((b for t in toks for b in t["beats"]), None)
    return {
        "words": len(toks),
        "text": " ".join(t["text"] for t in toks),
        "beat": first_beat,
        "chunk": chunk["id"],
        "ends": toks[-1]["text"][-1:],
        "pause_after": toks[-1].get("pause_after"),
        "last_in_chunk": toks[-1] is chunk["tokens"][-1],
    }


def wordlist(text):
    return [w for w in re.split(r"\s+", text.strip()) if w]


# ---- checks ---------------------------------------------------------------------------------
class Findings:
    def __init__(self):
        self.items = []

    def add(self, level, code, where, msg, fix=""):
        self.items.append({"level": level, "code": code, "where": where, "msg": msg, "fix": fix})

    def count(self, level):
        return sum(1 for i in self.items if i["level"] == level)


def check_markup(F, chunks, voice):
    for c in chunks:
        for t in c["tokens"]:
            raw = t["text"]
            if re.search(r"[*_<>#`~|\\^]", raw) and not re.fullmatch(r"[_]+", raw):
                F.add("ERROR", "MARKUP", f"{c['id']} {_beat(t)}", f'"{raw}" would be sent to the voice as written characters.', "Remove it from the spoken text or put it in a {visual note}. Direction belongs in audio/performance.md.")
            elif re.fullmatch(r"\(.*\)", raw) and re.search(r"(?i)\((laugh|pause|sigh|whisper|beat|softly|slowly|excited)", raw):
                F.add("WARN", "STAGE_DIRECTION", f"{c['id']} {_beat(t)}", f'"{raw}" looks like a stage direction; the voice will read it aloud.', "Move it to audio/performance.md.")
    al = voice.get("pronunciations") or {}
    for k, v in al.items():
        if k.lower() in COMMON_WORDS:
            F.add("ERROR", "ALIAS_COMMON_WORD", f"voice.json pronunciations[{k!r}]", "The lower-case fallback would rewrite every occurrence of this common word.", "Delete the key or make it a longer, unambiguous token.")
        if not isinstance(v, str) or not v.strip() or re.search(r"[<>*_#`\d]", v):
            F.add("ERROR", "ALIAS_BAD_VALUE", f"voice.json pronunciations[{k!r}]", f"Alias value {v!r} is empty or contains digits or markup that the voice will read literally.", "Write the alias as plain spoken letters or syllables.")
    punct = Counter()
    for c in chunks:
        punct.update(ch for ch in c["text"] if ch in "—–;:()…")
        punct["..."] += c["text"].count("...")
    if sum(punct.values()):
        F.add("INFO", "PUNCT", "script", "Punctuation whose pause the voice chooses (" + ", ".join(f"{k} x{v}" for k, v in punct.items() if v) + "). Narration style allows only full stops, commas and question marks; listen where these occur.", "Rewrite as a clause with which, because or so, or accept after listening.")


def _beat(t):
    return t["beats"][0] if t["beats"] else ""


def check_chunks(F, chunks, est_min):
    for i, c in enumerate(chunks):
        if c["words"] < SHORT_CHUNK_WORDS:
            hard = c["gap"] >= 0.3
            F.add("WARN", "SHORT_CHUNK", f"{c['id']} ({_first_beat(c)})", f"{c['words']}-word passage ({_snip(c['text'])}) generated alone and set off by {c['gap']:.2f} s of silence: likely heard as a fresh announcement.", "Join it to its neighbour (raise merge_short_paragraphs_chars or merge paragraphs in the script) unless it is an authored landing; if authored, keep it and listen.") if hard else None
    seams = len(chunks) - 1
    if est_min > 0 and seams / est_min > SEAMS_PER_MIN_WARN:
        F.add("WARN", "MANY_SEAMS", "film", f"{seams} chunk boundaries in about {est_min:.1f} min = {seams / est_min:.1f} per minute (threshold {SEAMS_PER_MIN_WARN:g}, a project heuristic). Each boundary is a fresh generation with a fixed silence.", "Raise merge_short_paragraphs_chars so related beats are one passage; audition a continuous 60-90 s.")
    gaps = [c["gap"] for c in chunks[1:] if not c["act"]]
    if len(gaps) >= 8:
        top, n = Counter(round(g, 2) for g in gaps).most_common(1)[0]
        if n / len(gaps) >= UNIFORM_GAP_SHARE:
            F.add("WARN", "UNIFORM_GAPS", "film", f"{n} of {len(gaps)} non-act gaps are {top:.2f} s: the silence between passages is metronomic, and the voice's own pauses cannot vary it.", "Vary paragraph gaps by meaning with authored {pause Ns} where a thought lands, and fewer, longer passages elsewhere.")


def _first_beat(c):
    return next((b for t in c["tokens"] for b in t["beats"]), "")


def _snip(s, n=60):
    s = s.replace("|", "/")
    return f'"{s[:n]}{"…" if len(s) > n else ""}"'


def opener_of(text):
    ws = [re.sub(r"[^\w'’]", "", w).lower().replace("’", "'") for w in text.split()[:3]]
    ws = [w for w in ws if w]
    if not ws:
        return None
    two = " ".join(ws[:2])
    for ph in PHRASE_OPENERS:
        if two.startswith(ph) or " ".join(ws[:3]).startswith(ph):
            return ph
    return ws[0] if ws[0] in STRONG_OPENERS else None


def check_boundaries(F, items, label=""):
    """items: [{id, text, gap, authored, act, first_in_paragraph}] in order."""
    for prev, c in zip(items, items[1:]):
        op = opener_of(c["text"])
        last = _last_sentence(prev["text"])
        if op:
            authored = c.get("authored")
            lvl = "INFO" if authored else "WARN"
            why = "an authored pause sits here, so the break may be intended" if authored else "the voice generates the cause and its result as separate takes"
            F.add(lvl, "CAUSE_SPLIT", f"{prev['id']}|{c['id']}{label}", f"Boundary before \"{op}...\" after {c['gap']:.2f} s of silence; {why}. Ends: {_snip(last, 70)}  Starts: {_snip(c['text'], 50)}", "Join the two passages so the because/so stays in one take, or reword so the result carries its own cause.")
        if last.rstrip().endswith("?") and not c.get("authored"):
            F.add("INFO", "QUESTION_SPLIT", f"{prev['id']}|{c['id']}{label}", f"A passage ends on a question and its answer starts a new generation after {c['gap']:.2f} s. Ends: {_snip(last, 70)}", "Intended guess-pause: author it as {pause 1.5s}. Otherwise keep question and answer in one passage.")


def _last_sentence(text):
    ss = re.findall(r"[^.!?…]+[.!?…]+[\"”’)]*", text)
    return (ss[-1] if ss else text).strip()


def check_sentences(F, sents):
    n = len(sents)
    # runs of same-length sentences
    i = 0
    while i < n:
        j = i
        lo = hi = sents[i]["words"]
        while j + 1 < n and sents[j + 1]["chunk"] == sents[i]["chunk"]:
            nlo, nhi = min(lo, sents[j + 1]["words"]), max(hi, sents[j + 1]["words"])
            if nhi - nlo > SAME_LEN_SPREAD:
                break
            lo, hi, j = nlo, nhi, j + 1
        if j - i + 1 >= RUN_SAME_LEN:
            F.add("WARN", "SAME_LENGTH_RUN", f"{sents[i]['chunk']} {sents[i]['beat'] or ''}", f"{j - i + 1} consecutive sentences of {lo}-{hi} words: a TTS voice gives equal-length sentences the same rise and fall. Starts: {_snip(sents[i]['text'], 50)}", "Merge two into one sentence that carries a reason (because/so), leave one short for the landing.")
            i = j + 1
        else:
            i += 1
    i = 0
    while i < n:
        if sents[i]["words"] <= STACCATO_WORDS:
            j = i
            while j + 1 < n and sents[j + 1]["words"] <= STACCATO_WORDS and sents[j + 1]["chunk"] == sents[i]["chunk"]:
                j += 1
            if j - i + 1 >= RUN_STACCATO:
                F.add("WARN", "STACCATO_RUN", f"{sents[i]['chunk']} {sents[i]['beat'] or ''}", f"{j - i + 1} sentences in a row of {STACCATO_WORDS} words or fewer, spoken as separate pitch resets. Starts: {_snip(sents[i]['text'], 50)}", "Chain them into clauses with so, because, which means; this is a script repair, not a setting.")
            i = j + 1
        else:
            i += 1
    for s in sents:
        if s["words"] > LONG_SENTENCE_WORDS:
            F.add("INFO", "LONG_SENTENCE", f"{s['chunk']} {s['beat'] or ''}", f"{s['words']}-word sentence; the voice chooses where to breathe. {_snip(s['text'], 60)}", "Listen for a breath that splits a cause from its result; split at a because/so only if it does.")


def check_questions(F, sents, est_min):
    qs = [(k, s) for k, s in enumerate(sents) if s["ends"] == "?"]
    listing = []
    for k, s in qs:
        first = re.sub(r"[^\w'’]", "", s["text"].split()[0]).lower().replace("’", "'") if s["text"].split() else ""
        statement_risk = s["words"] <= 4 or first not in WH_AUX
        nxt = sents[k + 1] if k + 1 < len(sents) else None
        answered = bool(nxt and nxt["chunk"] == s["chunk"] and s["pause_after"] is None and nxt["words"] <= 8)
        listing.append({"beat": s["beat"], "chunk": s["chunk"], "text": s["text"], "statement_risk": statement_risk, "pause": s["pause_after"], "answered_at_once": answered})
    if listing:
        risky = [q for q in listing if q["statement_risk"]]
        F.add("INFO", "QUESTIONS", "film", f"{len(listing)} questions ({len(listing) / est_min:.1f}/min); {len(risky)} have a form a voice may read as a statement (short, or not opening with a question word or auxiliary); {sum(1 for q in listing if q['pause'])} have an authored pause after them; {sum(1 for q in listing if q['answered_at_once'])} are answered inside the same passage within 8 words. List below: listen to each.", "")
    return listing


def check_pauses(F, chunks, est_min):
    ps = [c["pause_before"] for c in chunks if c["authored_pause"]]
    # pause after the last paragraph is the tail's business; not in chunks
    per_min = len(ps) / est_min if est_min else 0
    info = {"count": len(ps), "per_min": per_min, "total": sum(ps), "lengths": sorted(ps)}
    if est_min >= 2 and not ps:
        F.add("INFO", "NO_PAUSES", "film", "No authored {pause}: every silence is an automatic fixed gap.", "Author a pause where the viewer must guess or a result must land.")
    elif per_min > 4:
        F.add("INFO", "PAUSE_DENSITY", "film", f"{len(ps)} authored pauses = {per_min:.1f}/min; pauses lose meaning when frequent.", "")
    return info


def check_pronunciation(F, chunks, voice):
    al = Aliases(voice.get("pronunciations"))
    found: "OrderedDict[str, dict]" = OrderedDict()
    caps_seen = Counter()
    # first pass: capitalised-word counts mid-sentence
    at_start = True
    stream = []
    for c in chunks:
        for t in c["tokens"]:
            stream.append((c["id"], t))
    prev_end = True
    for cid, t in stream:
        lead, core, trail = split_core(t["text"])
        if core and core[0].isupper() and not prev_end:
            caps_seen[core] += 1
        prev_end = bool(SENT_END.search(t["text"]))
    lower_seen = {split_core(t["text"])[1] for _, t in stream if split_core(t["text"])[1][:1].islower()}
    prev_end = True
    prev_core = ""
    for idx, (cid, t) in enumerate(stream):
        lead, core, trail = split_core(t["text"])
        beat = _beat(t)
        aliased = al.lookup(t["text"]) is not None
        kind = None
        note = ""
        if not core:
            prev_end = bool(SENT_END.search(t["text"]))
            continue
        nxt = split_core(stream[idx + 1][1]["text"])[1].lower() if idx + 1 < len(stream) else ""
        if re.search(r"\d", core) and re.search(r"[A-Za-z]", core) and not re.match(r"^\d[\d,]*(\.\d+)?-[A-Za-z]", core) and not re.match(r"^(\$[\d,.]+|[\d,.]+%|\d+(st|nd|rd|th))$", core, re.I):
            kind, note = "alphanumeric", "digits mixed with letters (model names, sizes): the normalizer has no rule"
        elif re.fullmatch(r"\d{4}", core) and 1100 <= int(core) <= 2099 and nxt not in NORMALIZER_UNITS and prev_core not in ("in", "since", "by", "from", "until", "around", "circa", "of", "year", "before", "after", "during", "early", "late", "mid", "the"):
            kind, note = "ambiguous 4-digit number", f"read as a year ({_year_words(int(core))}) unless a unit follows; if it is a quantity, write it as said"
        elif UNIT_SYMBOL.search(core) and not re.fullmatch(r"\$[\d,.]+|[\d,.]+%", core):
            kind, note = "symbol or unit", "contains a symbol the normalizer does not expand"
        elif re.fullmatch(r"[A-Z]{2,}s?'?s?", core) or re.fullmatch(r"(?:[A-Z]\.){2,}", core):
            kind, note = "acronym", "letters or a word? the voice guesses"
        elif re.search(r"[a-z][A-Z]", core) or re.fullmatch(r"[A-Z][a-z]+[A-Z][A-Za-z]*", core):
            kind, note = "camel-case name", "product-style name; spoken form is unpredictable"
        elif core[0].isupper() and not prev_end and core.lower() not in lower_seen and core.lower().replace("’", "'") not in NOT_NAMES and core not in ("I",):
            kind, note = "proper noun", "name: verify the pronunciation from a published source"
        elif re.fullmatch(r"\d[\d,]*(\.\d+)?", core):
            kind, note = "plain number", "normalizer writes it out; check the spoken form"
        if kind:
            key = core
            e = found.setdefault(key, {"item": core, "kind": kind, "note": note, "count": 0, "first": f"{cid} {beat}".strip(), "aliased": aliased})
            e["count"] += 1
            e["aliased"] = e["aliased"] or aliased
        prev_end = bool(SENT_END.search(t["text"]))
        prev_core = core.lower()
    het = Counter()
    for _, t in stream:
        w = split_core(t["text"])[1].lower()
        if w in HETERONYMS:
            het[w] += 1
    for e in found.values():
        if e["aliased"]:
            continue
        lvl = "INFO" if e["kind"] in ("plain number", "proper noun", "ambiguous 4-digit number") else "WARN"
        if e["kind"] == "proper noun" and e["count"] < 1:
            continue
        F.add(lvl, "NO_ALIAS", e["first"], f'{e["kind"]} "{e["item"]}" x{e["count"]}: {e["note"]}; no voice.json alias.', "Verify the pronunciation from a primary source, add an alias (spoken respelling), and retake only the chunks containing it.")
    if het:
        F.add("INFO", "HETERONYMS", "film", "Words with two pronunciations depend on context: " + ", ".join(f"{w} x{n}" for w, n in het.most_common()) + ".", "Listen to each use of read/lead/live; if wrong, reword the sentence rather than respell.")
    return list(found.values())


def _year_words(n):
    return f"{n // 100} {n % 100:02d}" if n % 100 else f"{n // 100} hundred"


# ---- measured (timing.json) ---------------------------------------------------------------
def measured(timing, F):
    if not timing or timing.get("synthetic") or not timing.get("chunks"):
        return None
    words = timing["words"]
    chunks = timing["chunks"]
    by = {}
    for w in words:
        by.setdefault(w["chunk"], []).append(w)
    rows = []
    prev_end = 0.0
    for i, c in enumerate(chunks):
        ws = by.get(c["id"], [])
        dur = c["end"] - c["start"]
        text = " ".join(w.get("said") or w["w"] for w in ws)
        rows.append({"id": c["id"], "start": c["start"], "end": c["end"], "dur": dur, "words": len(ws), "wpm": len(ws) / dur * 60 if dur else 0, "gap": c["start"] - prev_end if i else c["start"], "text": text})
        prev_end = c["end"]
    speech = sum(r["dur"] for r in rows)
    total_words = sum(r["words"] for r in rows)
    acts = sorted(((a["t"], a["n"], a["title"]) for a in (timing.get("acts") or {}).values()))
    act_rows = []
    for k, (t0, n, title) in enumerate(acts):
        t1 = acts[k + 1][0] if k + 1 < len(acts) else timing["duration"]
        rs = [r for r in rows if r["start"] >= t0 - 1e-6 and r["start"] < t1 - 1e-6]
        sp = sum(r["dur"] for r in rs)
        w = sum(r["words"] for r in rs)
        act_rows.append({"n": n, "title": title, "t0": t0, "t1": t1, "words": w, "chunks": len(rs), "wpm_speech": w / sp * 60 if sp else 0, "wpm_clock": w / (t1 - t0) * 60 if t1 > t0 else 0})
    return {"rows": rows, "speech": speech, "words": total_words, "wpm": total_words / speech * 60 if speech else 0, "duration": timing["duration"], "acts": act_rows, "model": timing.get("model")}


def check_measured(F, m):
    if not m:
        return
    mean_wpm = m["wpm"]
    for r in m["rows"]:
        if r["words"] >= 15 and r["wpm"] and abs(r["wpm"] - mean_wpm) / mean_wpm > 0.2:
            F.add("INFO", "PACE_OUTLIER", r["id"], f"Measured {r['wpm']:.0f} wpm against the film's {mean_wpm:.0f} ({r['words']} words, {r['dur']:.1f} s): the take is noticeably {'faster' if r['wpm'] > mean_wpm else 'slower'} than its neighbours.", "Listen to it in context; a hurried reason or a drawn-out landing is a retake or rewording candidate.")
    gaps = [r["gap"] for r in m["rows"][1:]]
    if gaps:
        long = [r for r in m["rows"][1:] if r["gap"] > 3]
        if long:
            F.add("INFO", "LONG_GAP", ", ".join(r["id"] for r in long[:6]), f"{len(long)} gaps over 3 s (authored guess-pauses or act gaps); confirm each is intended and silent, not a breath.", "")
    wpms = [a["wpm_speech"] for a in m["acts"] if a["words"] > 60]
    if len(wpms) >= 3 and max(wpms) / min(wpms) > 1.2:
        F.add("INFO", "ACT_PACE_SPREAD", "acts", f"Speech pace differs {min(wpms):.0f} to {max(wpms):.0f} wpm across acts. If the script intends an energy curve, check the spread matches it; if not, the voice is drifting.", "")


# ---- report ---------------------------------------------------------------------------------
def render(film: Path, voice, chunks, pause, sents, F, questions, pause_info, pron, m, est_min, plan_match, parse_note):
    L = []
    words = sum(c["words"] for c in chunks)
    chars = sum(len(c["text"]) for c in chunks)
    L += [f"# Performance scan: {film.name}", "",
          "> **AUDIO NOT HEARD.** This is a free, deterministic prediction from the script, `audio/voice.json` and, when present, `audio/timing.json`. It finds places where the script shape or chunking makes a bad performance likely. It cannot judge a performance. Every item is a place to listen or a cheap repair to try before paying for audio. An empty report is not a PASS.", "",
          f"Model `{voice.get('model_id', '?')}` · merge_short_paragraphs_chars {voice.get('merge_short_paragraphs_chars', 0)} · pause {json.dumps(pause)} · {words} words · {len(chunks)} predicted chunks · {chars} spoken characters · about {est_min:.1f} min at {voice.get('wpm_estimate', DEFAULT_WPM)} wpm.",
          plan_match, ""]
    L += [f"**{F.count('ERROR')} ERROR · {F.count('WARN')} WARN · {F.count('INFO')} INFO**", ""]
    for lvl in ("ERROR", "WARN", "INFO"):
        its = [i for i in F.items if i["level"] == lvl and i["code"] != "QUESTIONS"]
        if not its:
            continue
        L += [f"## {lvl}", ""]
        codes = OrderedDict()
        for i in its:
            codes.setdefault(i["code"], []).append(i)
        for code, group in codes.items():
            L += [f"### {code} ({len(group)})", ""]
            for i in group[:40]:
                L.append(f"- `{i['where']}` {i['msg']}" + (f" Repair: {i['fix']}" if i["fix"] else ""))
            if len(group) > 40:
                L.append(f"- … {len(group) - 40} more of this kind.")
            L.append("")
    q = [i for i in F.items if i["code"] == "QUESTIONS"]
    if q:
        L += ["## Questions to listen for", "", q[0]["msg"], "", "| beat | chunk | statement risk | authored pause | text |", "|---|---|---|---|---|"]
        for x in questions:
            L.append(f"| {x['beat'] or ''} | {x['chunk']} | {'yes' if x['statement_risk'] else ''} | {x['pause'] or ''} | {x['text'][:90].replace('|', '/')} |")
        L.append("")
    L += ["## Authored pauses", "", f"{pause_info['count']} authored `{{pause}}` ({pause_info['per_min']:.1f}/min), {pause_info['total']:.1f} s in total" + (f"; lengths {', '.join(f'{p:g}' for p in pause_info['lengths'])} s." if pause_info["lengths"] else "."), ""]
    L += ["## Chunk plan (as voiceover.mjs would build it)", "", "| chunk | act | words | chars | gap before (s) | authored | opening |", "|---|---|---|---|---|---|---|"]
    for c in chunks:
        L.append(f"| {c['id']} | {c['act']['n'] if c['act'] else ''} | {c['words']} | {len(c['text'])} | {c['gap']:.2f} | {'yes' if c['authored_pause'] else ''} | {c['text'][:60].replace('|', '/')}… |")
    L.append("")
    if pron:
        L += ["## Pronunciation candidates", "", "| item | kind | count | first | alias in voice.json |", "|---|---|---|---|---|"]
        for e in sorted(pron, key=lambda e: (e["aliased"], e["kind"], e["item"])):
            L.append(f"| {e['item']} | {e['kind']} | {e['count']} | {e['first']} | {'yes' if e['aliased'] else '**no**'} |")
        L += ["", "An alias only fixes how the voice says a word if the respelling is right; verify it from a primary source and listen. The normalizer's own spoken forms are listed in `audio/voice-qa.md` after a run.", ""]
    if m:
        L += ["## Measured from the existing `audio/timing.json`", "",
              f"{m['words']} words, {m['duration']:.1f} s total, {m['speech']:.1f} s of speech, {m['wpm']:.0f} wpm over speech, {len(m['rows'])} chunks (mean {m['words'] / len(m['rows']):.0f} words).", "",
              "| act | start | words | chunks | wpm (speech) | wpm (clock) |", "|---|---|---|---|---|---|"]
        for a in m["acts"]:
            L.append(f"| {a['n']} {a['title'][:28]} | {a['t0']:.0f} s | {a['words']} | {a['chunks']} | {a['wpm_speech']:.0f} | {a['wpm_clock']:.0f} |")
        gaps = [r["gap"] for r in m["rows"][1:]]
        if gaps:
            L += ["", f"Gaps between chunks: median {sorted(gaps)[len(gaps) // 2]:.2f} s, min {min(gaps):.2f}, max {max(gaps):.2f}; standard deviation {pstdev(gaps):.2f}.", ""]
        L += [""]
    L += ["## Limits", "",
          "- Chunking is reproduced from the parser and merge rules; spoken length uses aliases only (not the numeral normalizer), which matters only near the 2,400-character split.",
          "- Thresholds are project heuristics (see references/research.md), not measured cutoffs.",
          "- Next step: listen, using references/listening-review.md; write the verdict in `audio/performance.md`. UNHEARD stays UNHEARD until someone with audio access has listened.", ""]
    if parse_note:
        L += [parse_note, ""]
    return "\n".join(L)


def scan(film: Path):
    script = film / "script.md"
    voice = {}
    vf = film / "audio" / "voice.json"
    if vf.exists():
        voice = json.loads(vf.read_text())
    F = Findings()
    try:
        paragraphs = parse_script(script.read_text())
    except ParseError as e:
        F.add("ERROR", "PARSE", "script.md", str(e), "voiceover.mjs refuses this script too.")
        return None, F, voice
    chunks, pause = build_chunks(paragraphs, voice, DEFAULT_MAX_CHUNK)
    words = sum(c["words"] for c in chunks)
    wpm = float(voice.get("wpm_estimate") or DEFAULT_WPM)
    est_min = max(words / wpm, 0.1)
    timing = None
    tf = film / "audio" / "timing.json"
    if tf.exists():
        timing = json.loads(tf.read_text())
    m = measured(timing, F)
    if m:
        est_min = m["duration"] / 60
    sents = sentences_of(chunks)
    check_markup(F, chunks, voice)
    check_chunks(F, chunks, est_min)
    items = [{"id": c["id"], "text": c["text"], "gap": c["gap"], "authored": c["authored_pause"], "act": c["act"]} for c in chunks]
    check_boundaries(F, items)
    plan_match = "No audio/timing.json: chunking is predicted only."
    if m:
        if len(m["rows"]) == len(chunks):
            plan_match = f"Existing audio/timing.json has {len(m['rows'])} chunks, the same count as predicted."
        else:
            plan_match = f"**Existing audio/timing.json has {len(m['rows'])} chunks but the current script and voice.json predict {len(chunks)}: the script or settings changed since generation (the audio is stale), or the film was merged differently.** Boundary checks below also run on the measured chunk boundaries."
            titems = [{"id": r["id"], "text": r["text"], "gap": r["gap"], "authored": r["gap"] > 1.0, "act": None} for r in m["rows"]]
            check_boundaries(F, titems, label=" (measured)")
    check_sentences(F, sents)
    questions = check_questions(F, sents, est_min)
    pause_info = check_pauses(F, chunks, est_min)
    pron = check_pronunciation(F, chunks, voice)
    check_measured(F, m)
    report = render(film, voice, chunks, pause, sents, F, questions, pause_info, pron, m, est_min, plan_match, "")
    return {"report": report, "chunks": len(chunks), "words": words}, F, voice


def main(argv):
    args = [a for a in argv if not a.startswith("--")]
    flags = {a for a in argv if a.startswith("--")}
    out = None
    if "--out" in argv:
        out = Path(argv[argv.index("--out") + 1])
        args = [a for a in args if a != str(out)]
    if not args:
        print(__doc__)
        return 2
    film = Path(args[0])
    if not (film / "script.md").exists():
        print(f"no script.md in {film}", file=sys.stderr)
        return 2
    res, F, voice = scan(film)
    if res is None:
        print("ERROR parse:", F.items[0]["msg"], file=sys.stderr)
        return 1
    if "--json" in flags:
        print(json.dumps({"counts": {l: F.count(l) for l in ("ERROR", "WARN", "INFO")}, "findings": F.items}, indent=1))
    if "--stdout" in flags:
        print(res["report"])
    else:
        target = out or (film / "audio" / "performance-scan.md")
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_text(res["report"])
        print(f"{film.name}: {res['chunks']} chunks, {res['words']} words; {F.count('ERROR')} ERROR, {F.count('WARN')} WARN, {F.count('INFO')} INFO -> {target}")
    return 1 if F.count("ERROR") else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
