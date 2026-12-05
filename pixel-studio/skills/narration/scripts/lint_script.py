#!/usr/bin/env python3
"""Narration linter: mechanical checks for a spoken documentary script.

Usage:
    python3 skills/narration/scripts/lint_script.py films/<channel>/<slug>/script.md [--minutes 18] [--wpm 150] [--json]
    python3 skills/narration/scripts/lint_script.py films/<channel>/<slug>/script.md --spoken   # spoken text only (Reviewer A input)
    python3 skills/narration/scripts/lint_script.py films/<channel>/<slug>/script.md --beats    # beat table (shots.md seed)
    python3 skills/narration/scripts/lint_script.py films/<channel>/<slug>/script.md --numbers  # every spoken number, timed

The opening checks (showtime-standard.md) estimate time from --wpm plus every
{pause Ns}: the brief's topic_words (a "topic_words: a, b" line in brief.md next
to the script) must be in the first 15 spoken words, the first question must
come by 0:30, and spoken numbers stay sparse (at most 2 in the first 30 s, 1 per
15 s window, 3 per sentence pair with years). Every spoken number counts,
"two parties" too; only a lone "one" (usually a pronoun) is skipped.

Script format (skills/pixel-film/references/story-craft.md), the same one
skills/voiceover/scripts/parse-script.mjs reads:
    ## Narration             only this section is spoken (ERROR if absent)
    [act:1 "Title"]          act markers, stripped
    [b12]                    beat markers, stripped
    [c7] / [c7,c9]           claim tags, stripped
    {...}                    visual notes for the shot list, stripped
    {pause 1.5s}             a planned silence, stripped
    <!-- ... -->             comments, stripped
    "# ..." headings inside ## Narration are an ERROR (the voice would read them).
    Everything else is spoken narration.

Exit code 1 when any ERROR is found. The linter catches the patterns a machine
can see. It does not replace the teach-back and accuracy reviews in SKILL.md.
"""
import argparse
import json
import os
import re
import sys
from collections import Counter

BANNED_WORDS = {
    # measured LLM overuse (Kobak et al. 2024; Juzek & Ward 2025; Reinhart et al. 2024)
    "delve", "delves", "delving", "underscore", "underscores", "underscoring",
    "showcase", "showcases", "showcasing", "intricate", "intricacies", "tapestry",
    "testament", "pivotal", "crucial", "landscape", "foster", "fosters", "realm",
    "multifaceted", "palpable", "camaraderie", "meticulous", "meticulously",
    "nuanced", "seamless", "seamlessly", "robust", "leverage", "leveraging",
    "harness", "harnessing", "paradigm", "unprecedented", "groundbreaking",
    "transformative", "revolutionize", "revolutionized", "breathtaking",
    "remarkable", "unparalleled", "enigmatic", "embark", "embarked", "beacon",
    "plethora", "myriad", "bustling", "vibrant", "navigate", "navigating",
    "moreover", "furthermore", "additionally", "notably", "interestingly",
    "utilize", "utilization", "commence", "endeavor",
}

BANNED_PHRASES = [
    (r"\b(it|this|that)(?:['’]s not|\s+is not|\s+was not|\s+isn['’]t|\s+wasn['’]t)\s+(?:just\s+|merely\s+|only\s+)?[^.?!]{1,60}?[.,;]\s*(?:it|this|that)(?:['’]s|\s+is|\s+was)\b", "\"It's not X, it's Y\" contrast"),
    (r"\bnot (just|merely|only) [^.?!]{1,60},? but( also)?\b", "\"not just X, but Y\""),
    (r"\bin a world where\b", "\"In a world where\" opener"),
    (r"\bsince the dawn of\b", "\"since the dawn of\" opener"),
    (r"\bimagine a world\b", "\"Imagine a world\" filler"),
    (r"\bit['’]?s (important|worth) (to note|noting|mentioning)\b", "editorial filler"),
    (r"\blet['’]?s (dive|delve) in\b", "false-enthusiasm cliché"),
    (r"\bbuckle up\b", "false-enthusiasm cliché"),
    (r"\bhere['’]?s the kicker\b", "cliché"),
    (r"\bstands? as a testament\b", "inflated significance"),
    (r"\bpivotal moment\b", "inflated significance"),
    (r"\b(changed|reshaped|altered) (history|the world) forever\b", "inflated significance"),
    (r"\bseismic shift\b", "inflated significance"),
    (r"\bonly time will tell\b", "platitude ending"),
    (r"\bthe future is bright\b", "platitude ending"),
    (r"\b(in conclusion|in summary|to sum up|all in all)\b", "compulsive summary"),
    (r"\b(delicate|intricate) dance\b", "personified abstraction"),
    (r"\bsymphony of\b", "personified abstraction"),
    (r"\bmarvel of (modern )?engineering\b", "cliché"),
    (r"\b(experts|scientists|historians|many|some) (say|believe|argue|agree)\b", "vague attribution (name who, or cut)"),
    (r"\band then\b", "\"and then\" chaining (use BUT or THEREFORE)"),
    (r"\bfrom [a-z ]{3,30} to [a-z ]{3,30},", "possible false range (\"from X to Y\")"),
]

# teaching tells (skills/teaching/SKILL.md laws 3, 12 and 19; evidence in
# skills/teaching/references/research/expert-teaching.md section 3)
TEACHING_PHRASES = [
    # IOUs: a label handed over without its meaning (law 3). "Remember" is fine
    # for something already explained, so only the deferring forms are errors.
    (r"\bhold (on to|onto) (that|this|it)\b", "ERROR", "IOU (pay now: explain it here or ask a question the next scene answers)"),
    (r"\bhold that (thought|guess|clue|idea)\b", "ERROR", "IOU (pay now)"),
    (r"\bkeep (that|this) (clue|in mind)\b", "ERROR", "IOU (pay now)"),
    (r"\b(it|this|that|they|he|she) comes? back later\b", "ERROR", "IOU (pay now)"),
    (r"\bmatters? later\b", "ERROR", "IOU (pay now)"),
    (r"\bmore on (that|this) later\b", "ERROR", "IOU (pay now)"),
    (r"\bwe['’]ll (get to|come back to) (that|this|it)\b", "ERROR", "IOU (pay now)"),
    # vagueness terms (Hiller's dictionary; Smith & Land 1981): the listener
    # hears a speaker who doesn't command the point. Replace with the number,
    # the condition or the named thing.
    # "kind of"/"sort of" after a determiner is a noun ("a kind of chip"), not a hedge
    (r"(?<!\ba )(?<!\ban )(?<!\bthe )(?<!what )(?<!this )(?<!that )(?<!\bone )(?<!\bany )(?<!which )(?<!every )(?<!\bsame )(?<!\bsome )\b(sort|kind) of\b", "WARN", "vagueness term (say the number or the exact claim)"),
    (r"\b(pretty much|basically|more or less)\b", "WARN", "vagueness term (say the number or the exact claim)"),
    (r"\b(stuff|and so on|and so forth|et cetera|or something)\b", "WARN", "vagueness term (name the thing)"),
    (r"\b(obviously|clearly|of course|naturally|as you know|as we all know)\b", "WARN", "bluffing term (say the step instead)"),
    (r"\bnot (necessarily|quite|always)\b", "WARN", "negated intensifier with no condition (say when)"),
    # vague verbs where an operation belongs (teaching skill tendency 7)
    (r"\b(processes|processed|processing|handles|handled|deals with|manages|pulls from)\b", "WARN", "vague verb (name the operation: multiply, add, compare, copy, store, send, pick)"),
]

CALENDAR = {
    "January", "February", "March", "April", "May", "June", "July", "August",
    "September", "October", "November", "December", "Monday", "Tuesday",
    "Wednesday", "Thursday", "Friday", "Saturday", "Sunday",
}

PARTICIPIAL_TAIL = re.compile(
    r",\s*(highlighting|underscoring|reflecting|showcasing|emphasizing|demonstrating|"
    r"signaling|signalling|illustrating|cementing|solidifying|marking|paving|"
    r"ushering|contributing|reinforcing)\b",
    re.I,
)

PUNCT_RULES = [
    ("—", "em dash"),
    (" – ", "en dash used as a dash"),
    (";", "semicolon"),
    ("(", "parenthesis"),
]


def narration_section(text):
    m = re.search(r"^##\s+Narration\s*$", text, flags=re.M)
    if not m:
        return None
    text = text[m.end():]
    nxt = re.search(r"^##\s+", text, flags=re.M)
    return text[:nxt.start()] if nxt else text


def strip_markup(text, whole_file=False):
    # mirrors skills/voiceover/scripts/parse-script.mjs, so the lint sees what gets spoken
    text = re.sub(r"<!--.*?-->", " ", text, flags=re.S)
    lines = []
    for line in text.splitlines():
        if re.fullmatch(r'\s*\[act:\d+\s+"[^"]*"\]\s*', line) or (whole_file and line.lstrip().startswith("#")):
            lines.append("")
            continue
        lines.append(line)
    text = "\n".join(lines)
    text = re.sub(r"\{[^{}]*\}", " ", text)  # visual notes and {pause Ns}, even across lines
    text = re.sub(r"\[b\d+[a-z]?\]", " ", text)
    text = re.sub(r"\[c\d+(?:\s*,\s*c?\d+)*\]", " ", text)
    return text


def beat_table(section):
    """[(beat, visual note, spoken text)] in file order; text before the first beat gets beat None."""
    section = re.sub(r"<!--.*?-->", " ", section, flags=re.S)
    section = re.sub(r'^\s*\[act:\d+\s+"[^"]*"\]\s*$', " ", section, flags=re.M)
    parts = re.split(r"\[(b\d+[a-z]?)\]", section)
    rows = [(None, parts[0])] + [(parts[i], parts[i + 1]) for i in range(1, len(parts), 2)]
    out = []
    for beat, seg in rows:
        notes = [n.strip() for n in re.findall(r"\{([^{}]*)\}", seg) if not re.fullmatch(r"\s*pause\s+[\d.]+\s*s\s*", n, flags=re.I)]
        spoken = re.sub(r"\s+", " ", strip_markup(seg)).strip()
        if beat is None and not spoken and not notes:
            continue
        out.append((beat, " / ".join(notes), spoken))
    return out


def beat_key(b):
    m = re.fullmatch(r"b(\d+)([a-z]?)", b)
    return (int(m.group(1)), m.group(2))


def split_sentences(text):
    flat = re.sub(r"\s+", " ", text).strip()
    if not flat:
        return []
    # (?<!\s[A-Z]\.) keeps middle initials ("Arthur P. Jell") inside the sentence
    parts = re.split(r"(?<=[.?!])(?<!\s[A-Z]\.)[\"”’']?\s+(?=[\"“‘']?[A-Z0-9])", flat)
    return [p.strip() for p in parts if p.strip()]


def words(s):
    return re.findall(r"[A-Za-z0-9][A-Za-z0-9'’\-]*", s)


def syllables(word):
    w = word.lower().strip("'’")
    w = re.sub(r"[^a-z]", "", w)
    if not w:
        return 1
    if len(w) <= 3:
        return 1
    w = re.sub(r"(?:[^laeiouy]es|ed|[^laeiouy]e)$", "", w)
    w = re.sub(r"^y", "", w)
    groups = re.findall(r"[aeiouy]{1,2}", w)
    return max(1, len(groups))


# spoken numbers (showtime-standard.md §3: numbers are pictures)
NUMBER_WORDS = {w: i for i, w in enumerate(
    "zero one two three four five six seven eight nine ten eleven twelve thirteen "
    "fourteen fifteen sixteen seventeen eighteen nineteen".split())}
NUMBER_WORDS.update({w: 10 * i for i, w in enumerate("twenty thirty forty fifty sixty seventy eighty ninety".split(), start=2)})
SCALE_WORDS = {"hundred", "thousand", "million", "billion", "trillion", "dozen"}
BIG_SCALES = {"thousand", "million", "billion", "trillion"}
FRACTION_WORDS = {  # "half" is left out: "the two halves" is not a statistic
    "third", "thirds", "quarter", "quarters", "fourth", "fourths", "fifth", "fifths", "sixth", "sixths",
    "seventh", "sevenths", "eighth", "eighths", "ninth", "ninths", "tenth", "tenths",
}
NUM_TOKEN = re.compile(r"\d[\d,.]*\d(?:st|nd|rd|th|s)?|\d(?:st|nd|rd|th|s)?|[A-Za-z]+")
PAUSE = re.compile(r"\{\s*pause\s+(\d+(?:\.\d+)?)\s*s\s*\}", re.I)


def find_numbers(s):
    """Spoken numbers in one sentence: [(char offset, text, kind)], kind "number" or "year".

    Digits, number words ("a hundred and twenty-five" is one number), fractions ("two in
    three", "a third of", "two thirds") and percentages. A four-digit year (1994, 1960s,
    "nineteen ninety-four") is a "year". Small counts count too ("two parties", "four-year");
    only a lone "one" is skipped, since it is usually a pronoun ("this one", "one of them").
    """
    toks = [(m.group(0), m.group(0).lower(), m.start(), m.end()) for m in NUM_TOKEN.finditer(s)]

    def low(k):
        return toks[k][1] if k < len(toks) else ""

    def joined(k):  # toks[k] continues the previous token (only spaces or hyphens between)
        return 0 < k < len(toks) and re.fullmatch(r"[ \-]*", s[toks[k - 1][3]:toks[k][2]]) is not None

    def single(k):  # a one-token number usable as a denominator: "three", "4"
        if low(k) in NUMBER_WORDS:
            return NUMBER_WORDS[low(k)]
        if k < len(toks) and re.fullmatch(r"\d{1,3}", toks[k][0]):
            return int(toks[k][0])
        return None

    out = []
    i = 0
    while i < len(toks):
        tok, lw, start, _ = toks[i]
        parts, kind, j = [], None, i
        if tok[0].isdigit():
            j = i + 1
            if low(j) in SCALE_WORDS and joined(j):
                j += 1
            clean = tok.replace(",", "")
            if j == i + 1 and re.fullmatch(r"(?:1[0-9]{3}|20[0-9]{2})s?", tok):
                kind = "year"
            else:
                kind = "number"
            value = float(clean) if re.fullmatch(r"\d+(?:\.\d+)?", clean) else None
        elif lw == "a" and low(i + 1) in FRACTION_WORDS and low(i + 2) == "of" and joined(i + 1):
            out.append((start, s[start:toks[i + 1][3]], "number"))  # "a third of"
            i += 2
            continue
        elif lw in NUMBER_WORDS or (lw == "a" and low(i + 1) in SCALE_WORDS and joined(i + 1)):
            j = i + 1 if lw == "a" else i
            while j < len(toks) and (j == i or joined(j) or (  # "three thousand, nine hundred"
                    parts and parts[-1] in BIG_SCALES and low(j) in NUMBER_WORDS
                    and re.fullmatch(r",\s*", s[toks[j - 1][3]:toks[j][2]]))):
                if low(j) in NUMBER_WORDS or low(j) in SCALE_WORDS:
                    parts.append(low(j))
                elif low(j) == "and" and parts and parts[-1] in SCALE_WORDS and low(j + 1) in NUMBER_WORDS and joined(j + 1):
                    pass
                else:
                    break
                j += 1
            value = NUMBER_WORDS.get(parts[0]) if len(parts) == 1 else None
            teens_or_twenty = {w for w, v in NUMBER_WORDS.items() if 10 <= v <= 20}
            if len(parts) >= 2 and parts[0] in teens_or_twenty and NUMBER_WORDS.get(parts[1], 0) >= 10:
                kind = "year"  # "nineteen ninety-four", "twenty twenty-six"
            else:
                kind = "number"
        else:
            i += 1
            continue
        end = toks[j - 1][3]
        # fractions and percentages make any number a statistic
        if kind != "year" and low(j) in FRACTION_WORDS and joined(j):
            kind, end, j = "number", toks[j][3], j + 1
        else:
            t = j + 1 if low(j) in ("time", "times") else j  # "two times in three"
            if kind != "year" and low(t) == "in" and single(t + 1) is not None and (value is None or value <= single(t + 1)):
                kind, end, j = "number", toks[t + 1][3], t + 2  # "two in three"
            elif kind != "year" and low(t) == "out" and low(t + 1) == "of" and single(t + 2) is not None:
                kind, end, j = "number", toks[t + 2][3], t + 3  # "eleven times out of eleven"
        if kind != "year" and (re.match(r"\s*%", s[end:]) or low(j) == "percent" or (low(j) == "per" and low(j + 1) == "cent")):
            kind = "number"
            pct = re.match(r"\s*%", s[end:])
            end = end + pct.end() if pct else toks[j + (0 if low(j) == "percent" else 1)][3]
            j += 0 if pct else (1 if low(j) == "percent" else 2)
        if parts != ["one"] or end != toks[i][3]:
            out.append((start, s[start:end], kind))
        i = max(j, i + 1)
    return out


def pause_marks(section, whole_file=False):
    """[(words spoken before it, seconds)] for every {pause Ns}."""
    parts = PAUSE.split(re.sub(r"<!--.*?-->", " ", section, flags=re.S))
    marks, n = [], 0
    for k in range(0, len(parts), 2):
        n += len(words(strip_markup(parts[k], whole_file)))
        if k + 1 < len(parts):
            marks.append((n, float(parts[k + 1])))
    return marks


def spoken_numbers(sentences, at):
    """Every spoken number with its estimated time: [{t, text, kind, sentence}]."""
    nums, first = [], 0
    for si, s in enumerate(sentences):
        for pos, text, kind in find_numbers(s):
            nums.append({"t": round(at(first + len(words(s[:pos]))), 1), "text": text, "kind": kind, "sentence": si})
        first += len(words(s))
    return nums


def clock(seconds):
    return f"{int(seconds // 60)}:{int(seconds % 60):02d}"


def read_topic_words(script_path):
    """The brief's 'topic_words: a, b' line (brief.md next to the script), or None."""
    brief = os.path.join(os.path.dirname(os.path.abspath(script_path)), "brief.md")
    try:
        with open(brief, encoding="utf-8") as f:
            text = f.read()
    except OSError:
        return None
    m = re.search(r"^[\s>*\-]*[*_`]*topic_words[*_`]*\s*:[*_`]*\s*(.*)$", text, flags=re.I | re.M)
    if not m:
        return None
    found = [w.strip(" *_`'\"") for w in m.group(1).split(",")]
    return [w for w in found if w] or None


def lint(raw, minutes=None, wpm=150, topic_words=None):
    """topic_words: the brief's topic_words list (read_topic_words), or None when it has none."""
    section = narration_section(raw)
    whole_file = section is None
    if whole_file:
        section = raw
    spoken = strip_markup(section, whole_file)
    sentences = split_sentences(spoken)
    all_words = words(spoken)
    n_words = len(all_words)
    issues = []

    def add(level, rule, text, detail=""):
        issues.append({"level": level, "rule": rule, "text": text[:160], "detail": detail})

    # structure: what the voiceover parser and the shot list need
    if whole_file:
        add("ERROR", "no \"## Narration\" section (the voiceover skill needs one)", "whole file linted as narration")
    else:
        for line in re.sub(r"<!--.*?-->", " ", section, flags=re.S).splitlines():
            if re.match(r"\s*#+\s", line):
                add("ERROR", "heading inside ## Narration (it would be spoken; use [act:N \"Title\"])", line.strip())
    if re.search(r"[{}]", re.sub(r"\{[^{}]*\}", " ", re.sub(r"<!--.*?-->", " ", section, flags=re.S))):
        add("ERROR", "unbalanced { } (the voice would read the note)", "")
    table = beat_table(section)
    beat_ids = [b for b, _, _ in table if b]
    for b, n in Counter(beat_ids).items():
        if n > 1:
            add("ERROR", "beat appears twice", b, f"x{n}")
    for prev, cur in zip(beat_ids, beat_ids[1:]):
        if beat_key(cur) <= beat_key(prev):
            add("WARN", "beat ids out of order (insert with a letter suffix, never renumber)", f"{prev} -> {cur}")
    missing_notes = [b for b, note, _ in table if b and not note]
    if missing_notes:
        add("WARN", "beats without a {visual note}", ", ".join(missing_notes))
    for b, _, text in table:
        wc = len(words(text))
        if b is None and wc:
            add("WARN", "words before the first beat (they have no visual cue)", text)
        elif b and wc > 20:
            add("WARN", "beat longer than 20 words (~8 s; add a beat)", b, f"{wc} words")
        elif b and wc == 0:
            add("WARN", "beat with no spoken words after it", b)
    if beat_ids and not raw.count("[act:"):
        add("WARN", "no [act:N \"Title\"] markers (chapters come from them)", "")

    # sentence-level checks
    lengths = []
    for s in sentences:
        wc = len(words(s))
        lengths.append(wc)
        if wc > 25:
            add("ERROR", "sentence > 25 words", s, f"{wc} words")
        elif wc > 20:
            add("WARN", "sentence > 20 words", s, f"{wc} words")
        nums = re.findall(r"\b\d[\d,.]*\b", s)
        if len(nums) > 1:
            add("WARN", "more than one number in a sentence", s, ", ".join(nums))
        for n in nums:
            n_clean = n.rstrip(".,")
            if re.fullmatch(r"1[0-9]{3}|20[0-9]{2}", n_clean):
                continue  # a year
            digits = n_clean.replace(",", "").split(".")[0]
            if len(digits) >= 4 and len(digits.rstrip("0")) >= 3:
                add("WARN", "unrounded big number (round it for the ear)", s, n_clean)
        for m in re.finditer(r"\b(?:in|by|since|until|the year)\s+(\d{3})(?=[,.]|\s*$)|\b(\d{3})\s*(?:AD|BC|BCE|CE)\b", s, flags=re.I):
            add("WARN", "three-digit year (the voice reads 452 as \"four hundred fifty-two\"; write it as spoken)", s, m.group(1) or m.group(2))
        if re.search(r"(?<!\d):(?!\d)", s):
            add("ERROR", "colon (split into two sentences)", s)
        if PARTICIPIAL_TAIL.search(s):
            add("ERROR", "participial significance tail (\", highlighting…\")", s)
        if re.search(r"\b\w+, \w+,? and \w+\b", s):
            add("INFO", "possible reflexive triplet (keep only if all three matter)", s)

    for ch, name in PUNCT_RULES:
        count = spoken.count(ch)
        if count:
            add("ERROR", f"{name} x{count} (split the sentence)", name)

    lower = spoken.lower()
    counts = Counter(w.lower().strip("'’") for w in all_words)
    for bw in sorted(BANNED_WORDS):
        if counts.get(bw):
            add("ERROR", "banned word", bw, f"x{counts[bw]}")
    for pattern, label in BANNED_PHRASES:
        for m in re.finditer(pattern, lower):
            level = "WARN" if label.startswith("possible") or "attribution" in label else "ERROR"
            add(level, label, m.group(0))
    for pattern, level, label in TEACHING_PHRASES:
        for m in re.finditer(pattern, lower):
            add(level, label, m.group(0))

    # acronyms and first mentions, for the context audit
    acronyms = []
    seen = set()
    for m in re.finditer(r"\b[A-Z]{2,}s?\b", spoken):
        a = m.group(0)
        if a in {"I", "OK", "TV"}:
            continue
        if a not in seen:
            seen.add(a)
            acronyms.append(a)
    if len(acronyms) > 3:
        add("WARN", "more than 3 acronyms in the film", ", ".join(acronyms))

    first_mentions = []
    seen_names = set()
    for s in sentences:
        toks = words(s)
        i = 0
        while i < len(toks):
            t = toks[i]
            if i == 0 or not t[0].isupper() or t.isupper():
                i += 1
                continue
            j = i
            parts = []
            while j < len(toks) and (toks[j][0].isupper() or toks[j] in {"von", "van", "de", "da", "al"}) and (not toks[j].isupper() or len(toks[j]) == 1):
                parts.append(re.sub(r"['’]s$", "", toks[j]))
                j += 1
            name = " ".join(parts)
            if name and name not in seen_names and name not in {"I", "I'm", "I've"} | CALENDAR:
                seen_names.add(name)
                first_mentions.append({"name": name, "sentence": s[:140]})
            i = j

    syl = sum(syllables(w) for w in all_words) or 1
    n_sent = max(1, len(sentences))
    fk = 0.39 * (n_words / n_sent) + 11.8 * (syl / max(1, n_words)) - 15.59 if n_words else 0
    avg_len = (sum(lengths) / len(lengths)) if lengths else 0
    if avg_len > 15:
        add("WARN", "average sentence length > 15 words", f"{avg_len:.1f}")
    if fk > 9:
        add("WARN", "Flesch-Kincaid grade > 9 (smoke alarm, not a target)", f"{fk:.1f}")

    you_rate = (counts.get("you", 0) + counts.get("your", 0) + counts.get("we", 0)) / max(1, n_words) * 1000
    questions = sum(1 for s in sentences if s.endswith("?"))
    if you_rate < 5:
        add("WARN", "few you/your/we (talk to one person)", f"{you_rate:.1f} per 1,000 words")
    if questions == 0 and n_words > 300:
        add("WARN", "no direct questions to the viewer", "")

    # the first 30 seconds (showtime-standard.md §2): topic, question, few numbers
    spw = 60.0 / wpm if wpm else 0
    pauses = pause_marks(section, whole_file)

    def at(i):  # estimated start of word i, in seconds
        return i * spw + sum(sec for wi, sec in pauses if wi <= i)

    total_s = at(n_words)
    opening = [re.sub(r"['’]s$", "", w.lower()) for w in all_words[:15]]
    if topic_words is None:
        add("INFO", "no topic_words line in the brief (topic-in-first-15-words check skipped)", "add 'topic_words: a, b' to brief.md")
    else:
        def named(phrase):
            p = [w.lower() for w in words(phrase)]
            return bool(p) and any(opening[k:k + len(p)] == p for k in range(len(opening)))
        if not any(named(t) for t in topic_words):
            add("ERROR", "topic not named in the first 15 spoken words (brief.md topic_words)", " ".join(all_words[:15]), ", ".join(topic_words))

    first_q, first = None, 0
    for s in sentences:
        n = len(words(s))
        if first_q is None and s.rstrip("\"”’'").endswith("?"):
            first_q = (s, at(first + n - 1) + spw if n else at(first))
        first += n
    if first_q and first_q[1] > 30:
        add("WARN", "first question after 0:30 (ask it by 0:30)", first_q[0], clock(first_q[1]))
    elif not first_q and total_s > 30:
        add("WARN", "no question in the first 30 s (ask it by 0:30)", "")

    nums = spoken_numbers(sentences, at)
    stats_nums = [x for x in nums if x["kind"] == "number"]
    years = [x for x in nums if x["kind"] == "year"]
    opening_nums = [x for x in stats_nums if x["t"] < 30]
    if len(opening_nums) > 2:
        add("WARN", "more than 2 spoken numbers in the first 30 s (make them pictures)",
            ", ".join(f"{x['text']} ({clock(x['t'])})" for x in opening_nums), f"{len(opening_nums)} numbers")
    windows = {}
    for x in stats_nums:
        windows.setdefault(int(x["t"] // 15), []).append(x["text"])
    for w, texts in sorted(windows.items()):
        if len(texts) > 1:
            add("WARN", "more than 1 spoken number in a 15 s window", f"{clock(w * 15)}-{clock(w * 15 + 15)}: " + ", ".join(texts), f"{len(texts)} numbers")
    per_sentence = [[x["text"] for x in nums if x["sentence"] == si] for si in range(len(sentences))]
    last = -2
    for si in range(max(1, len(sentences) - 1)):
        pair = per_sentence[si:si + 2]
        found = [t for p in pair for t in p]
        if len(found) > 3 and si >= last + 2:
            add("WARN", "more than 3 numbers in two sentences (years included)", " ".join(sentences[si:si + 2]), ", ".join(found))
            last = si

    est_minutes = n_words / wpm if wpm else 0
    if minutes:
        lo, hi = minutes * 0.95, minutes * 1.05
        if not (lo <= est_minutes <= hi):
            add("WARN", "length off target", f"{est_minutes:.1f} min at {wpm} wpm vs target {minutes}")

    errors_per_k = sum(1 for i in issues if i["level"] == "ERROR") / max(1, n_words) * 1000
    stats = {
        "words": n_words,
        "sentences": len(sentences),
        "avg_sentence_words": round(avg_len, 1),
        "max_sentence_words": max(lengths) if lengths else 0,
        "fk_grade": round(fk, 1),
        "est_minutes": round(est_minutes, 1),
        "wpm": wpm,
        "you_we_per_1000": round(you_rate, 1),
        "questions": questions,
        "first_question_at": clock(first_q[1]) if first_q else None,
        "topic_words": ", ".join(topic_words) if topic_words else None,
        "spoken_numbers": len(stats_nums),
        "spoken_years": len(years),
        "numbers_first_30s": len(opening_nums),
        "numbers_per_minute": round(len(stats_nums) / (total_s / 60), 1) if total_s else 0,
        "years_per_minute": round(len(years) / (total_s / 60), 1) if total_s else 0,
        "est_minutes_with_pauses": round(total_s / 60, 1),
        "acronyms": acronyms,
        "beats": len(beat_ids),
        "claim_tagged_sentences": len(re.findall(r"[.?!][\"”’']?\s*\[c\d+", section)),
        "errors_per_1000_words": round(errors_per_k, 1),
    }
    # the human-voice skill's tell scan: rhythm, questions, rhetorical habits by density, clusters
    # (skills/human-voice). Its lexical lists are this file's, so they aren't reported twice.
    try:
        sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "human-voice", "scripts"))
        import tells  # noqa: E402  (imported here: tells imports this module for its parser)
        voice_stats, voice_issues = tells.scan(raw, wpm, lexical=False)
        for i in voice_issues:
            issues.append({**i, "rule": f"voice: {i['rule']}"})
        stats["voice"] = {k: v for k, v in voice_stats.items() if k not in ("words", "sentences")}
    except ImportError:
        pass
    return stats, issues, first_mentions, table


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("path")
    ap.add_argument("--minutes", type=float, default=None)
    ap.add_argument("--wpm", type=float, default=150)
    ap.add_argument("--json", action="store_true")
    ap.add_argument("--spoken", action="store_true", help="print only the spoken text, one paragraph per line")
    ap.add_argument("--beats", action="store_true", help="print a beat | visual note | words table")
    ap.add_argument("--numbers", action="store_true", help="print every spoken number with its estimated time")
    a = ap.parse_args()
    with open(a.path, encoding="utf-8") as f:
        raw = f.read()
    stats, issues, first, table = lint(raw, a.minutes, a.wpm, read_topic_words(a.path))
    if a.numbers:
        section = narration_section(raw)
        whole = section is None
        section = raw if whole else section
        pauses = pause_marks(section, whole)
        spw = 60.0 / a.wpm if a.wpm else 0
        print("| time | kind | spoken | sentence |")
        print("|---|---|---|---|")
        sentences = split_sentences(strip_markup(section, whole))
        for x in spoken_numbers(sentences, lambda i: i * spw + sum(sec for wi, sec in pauses if wi <= i)):
            print(f"| {clock(x['t'])} | {x['kind']} | {x['text']} | {sentences[x['sentence']][:100].replace('|', '/')} |")
        return
    if a.spoken:
        section = narration_section(raw)
        text = strip_markup(raw if section is None else section, section is None)
        text = re.sub(r"\{\s*pause[^}]*\}", "\n\n", text)
        paras = [re.sub(r"\s+", " ", p).strip() for p in re.split(r"\n\s*\n", text)]
        print("\n\n".join(p for p in paras if p))
        return
    if a.beats:
        print("| beat | visual note | words |")
        print("|---|---|---|")
        for b, note, text in table:
            print(f"| {b or '-'} | {note.replace('|', '/') or '**missing**'} | {text.replace('|', '/')} |")
        return
    if a.json:
        print(json.dumps({"stats": stats, "issues": issues, "first_mentions": first}, indent=2, ensure_ascii=False))
    else:
        print(f"# Narration lint: {a.path}\n")
        for k, v in stats.items():
            print(f"- {k}: {v}")
        for level in ("ERROR", "WARN", "INFO"):
            group = [i for i in issues if i["level"] == level]
            if group:
                print(f"\n## {level} ({len(group)})")
                for i in group:
                    d = f" [{i['detail']}]" if i["detail"] else ""
                    print(f"- {i['rule']}{d}: {i['text']}")
        print("\n## First mentions (context audit: is each one introduced by role/meaning first?)")
        for m in first:
            print(f"- {m['name']}: {m['sentence']}")
    sys.exit(1 if any(i["level"] == "ERROR" for i in issues) else 0)


if __name__ == "__main__":
    main()
