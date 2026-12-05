#!/usr/bin/env python3
"""Find short-form candidates in a finished film: beat ranges that stand alone as 9:16 shorts.

    python3 skills/virality/scripts/cut_plan.py films/<channel>/<slug> [--min 20] [--max 75] [--top 12] [--out DIR]

Reads <film>/script.md (beats, visual notes, the outline's Loops line) and
<film>/audio/timing.json (beat starts, words, duration). Writes <film>/out/shorts/candidates.md and
candidates.json (or --out DIR). No network, deterministic.

The heuristic score only RANKS windows for a human or agent to judge. The real selection uses the
4 x 25 rubric in skills/virality/README.md ("Choosing the beats"), scored by reading each candidate.
The tool's job is to never miss a self-contained window and to flag bad cut points:
- a start that leans on context ("But", "So", "It", "He"...) needs a re-voiced bridge line;
- a window that plants a question and answers it inside is a complete short;
- a window that plants a question and stops is a teaser whose CTA is the long film.
"""
import argparse
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
sys.path.insert(0, str(ROOT / "skills" / "narration" / "scripts"))
import lint_script as L  # noqa: E402

LEANS = re.compile(r"^(but|so|and|or|then|still|also|it|its|it's|he|she|they|them|his|her|their|that|those|these|"
                   r"this place|there|here|after|later|by then|even|yet|instead|meanwhile|because)\b", re.I)
CONTRAST = re.compile(r"\b(but|actually|really|wrong|myth|never|only|real|truth|secret|instead|even)\b", re.I)
NUMBER = re.compile(r"(\$\s?\d|\b\d[\d,.]*\b|\b(hundred|thousand|million|billion)\b)", re.I)


def loops(script: str) -> list[dict]:
    """Parse the outline's '- Loops:' line: 'L2 "..." planted b55, closed b56-b59'."""
    m = re.search(r"^- Loops:(.*)$", script, flags=re.M)
    out = []
    if not m:
        return out
    for part in m.group(1).split(";"):
        p = re.search(r"planted (b\d+[a-z]?)", part)
        c = re.search(r"closed (?:once at )?(b\d+[a-z]?)(?:-(b\d+[a-z]?))?", part)
        if p and c:
            out.append({"text": part.strip()[:90], "planted": p.group(1), "closed": c.group(2) or c.group(1)})
    return out


def beats(film: Path):
    script = (film / "script.md").read_text(encoding="utf-8")
    t = json.loads((film / "audio" / "timing.json").read_text(encoding="utf-8"))
    rows = [r for r in L.beat_table(L.narration_section(script)) if r[0] and r[0] in t["beats"]]
    rows.sort(key=lambda r: t["beats"][r[0]])
    out = []
    for i, (b, note, spoken) in enumerate(rows):
        start = float(t["beats"][b])
        end = float(t["beats"][rows[i + 1][0]]) if i + 1 < len(rows) else float(t["duration"])
        out.append({"beat": b, "start": start, "end": end, "note": note, "text": spoken})
    acts = {a["beat"]: a["title"] for a in t.get("acts", {}).values()}
    return out, acts, loops(script), t


def first_sentence(text: str) -> str:
    s = L.split_sentences(text)
    return s[0] if s else text


def score(win: list[dict], idx: dict, lp: list[dict], acts: dict) -> tuple[float, list[str], str]:
    first = first_sentence(win[0]["text"])
    last_sents = L.split_sentences(win[-1]["text"]) or [win[-1]["text"]]
    last = last_sents[-1]
    s, why = 0.0, []
    if first.endswith("?"):
        s += 3; why.append("opens on a question")
    if CONTRAST.search(first):
        s += 2; why.append("contrast word in the first line")
    if NUMBER.search(first):
        s += 2; why.append("number in the first line")
    if re.search(r"\byou\b", first, re.I):
        s += 1; why.append("speaks to 'you'")
    if LEANS.match(first):
        s -= 4; why.append("START LEANS ON CONTEXT: re-voice a bridge line or start one beat earlier")
    if win[0]["beat"] in acts:
        s += 1; why.append(f"starts an act ({acts[win[0]['beat']]})")
    lo, hi = idx[win[0]["beat"]], idx[win[-1]["beat"]]
    kind = "standalone"
    for l in lp:
        if l["planted"] in idx and l["closed"] in idx:
            if lo <= idx[l["planted"]] and idx[l["closed"]] <= hi:
                s += 3; why.append(f"plants and closes a loop: {l['text'][:50]}")
            elif lo <= idx[l["planted"]] <= hi < idx[l["closed"]]:
                s += 1; kind = "teaser"; why.append(f"plants a loop the long film closes: {l['text'][:50]}")
    if last.endswith("?"):
        kind = "teaser"; why.append("ends on an open question: the CTA is the long film")
    labels = sum(n["note"].count("label:") + n["note"].count("labels:") for n in win)
    if labels >= 2:
        s += 1; why.append(f"{labels} on-screen labels to carry the sound-off viewer")
    return s, why, kind


def windows(bs: list[dict], lp, acts, lo: float, hi: float) -> list[dict]:
    idx = {b["beat"]: i for i, b in enumerate(bs)}
    out = []
    for i in range(len(bs)):
        for j in range(i, len(bs)):
            dur = bs[j]["end"] - bs[i]["start"]
            if dur > hi:
                break
            if dur < lo:
                continue
            win = bs[i:j + 1]
            sc, why, kind = score(win, idx, lp, acts)
            words = sum(len(L.words(b["text"])) for b in win)
            out.append({"beats": f"{win[0]['beat']}-{win[-1]['beat']}", "start": round(win[0]["start"], 2),
                        "end": round(win[-1]["end"], 2), "duration": round(dur, 1), "words": words,
                        "wpm": round(60 * words / dur) if dur else 0, "kind": kind, "score": sc, "why": why,
                        "hook": first_sentence(win[0]["text"]), "last": (L.split_sentences(win[-1]["text"]) or [""])[-1]})
    return out


def pick(cands: list[dict], top: int) -> list[dict]:
    """Best-scoring windows that don't overlap each other (a slate of distinct shorts)."""
    chosen = []
    for c in sorted(cands, key=lambda c: (-c["score"], c["duration"])):
        if all(c["end"] <= o["start"] or c["start"] >= o["end"] for o in chosen):
            chosen.append(c)
        if len(chosen) == top:
            break
    return sorted(chosen, key=lambda c: c["start"])


def render(film: Path, chosen: list[dict], lo: float, hi: float) -> str:
    L_ = [f"# Short-form candidates: {film.name}", "",
          f"Windows of {lo:.0f}-{hi:.0f} s on beat boundaries, ranked by a heuristic, non-overlapping. "
          "Score each with the 4 x 25 rubric in skills/virality/README.md before cutting; the heuristic only ranks.", ""]
    for n, c in enumerate(chosen, 1):
        L_ += [f"## {n}. {c['beats']} · {c['start']:.1f}-{c['end']:.1f} s ({c['duration']} s, {c['wpm']} wpm) · {c['kind']}",
               f"- Hook line: \"{c['hook']}\"", f"- Last line: \"{c['last']}\"",
               f"- Heuristic {c['score']:+.0f}: " + ("; ".join(c["why"]) or "no signals"),
               "- Rubric (fill in): hook __/25 · retention __/25 · value __/25 · shareability __/25 = __/100",
               "- Re-voice needed? __ · On-screen hook text (<= 7 words): __ · Cover frame: __", ""]
    return "\n".join(L_)


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("film")
    ap.add_argument("--min", type=float, default=20)
    ap.add_argument("--max", type=float, default=75)
    ap.add_argument("--top", type=int, default=12)
    ap.add_argument("--out")
    a = ap.parse_args(argv)
    film = Path(a.film).resolve()
    bs, acts, lp, _ = beats(film)
    chosen = pick(windows(bs, lp, acts, a.min, a.max), a.top)
    out = Path(a.out) if a.out else film / "out" / "shorts"
    out.mkdir(parents=True, exist_ok=True)
    (out / "candidates.json").write_text(json.dumps(chosen, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    (out / "candidates.md").write_text(render(film, chosen, a.min, a.max), encoding="utf-8")
    print(f"{len(chosen)} candidates -> {out / 'candidates.md'}")


if __name__ == "__main__":
    main()
