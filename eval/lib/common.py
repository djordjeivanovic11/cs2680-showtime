"""Shared paths, the frozen held-out questions, and small helpers for the CS2680 evaluation kit.

Standard library only. Every script in eval/ imports this module; nothing here calls a network API,
renders a frame or spends credits.
"""

import csv
import hashlib
import json
import os
import re

HERE = os.path.dirname(os.path.abspath(__file__))
EVAL = os.path.dirname(HERE)                       # eval
COURSE = os.path.dirname(EVAL)                     # repo root
ROOT = COURSE                                      # repo root
DATA = os.path.join(COURSE, "data")
FIGURES = os.path.join(COURSE, "figures")
ABLATION = os.environ.get("CS2680_ABLATION") or os.path.join(EVAL, "ablation")  # runner output root; override for tests
RUNS = os.path.join(ABLATION, "runs")
SCORES = os.path.join(ABLATION, "scores")
HELDOUT_MD = os.path.join(EVAL, "heldout-questions.md")

# The commit the held-out set was frozen at (eval/heldout-questions.md, first paragraph).
FROZEN_COMMIT = "f236f5b581c3f5f589dc94ee78c088a4018a3e5f"
SEED = 2680  # one seed for every randomized order in the kit (run order, blind ids, pair order, rater assignment)

STANDARD = [f"H0{i}" for i in range(1, 10)]
BOUNDARY = ["H10", "H11", "H12"]

# Arms. Letters A/B/C are the task's names; the blog's names are in brackets.
ARMS = {
    "full":    {"letter": "A", "label": "Full harness (skills + hooks + gates)", "repo": True},
    "bare":    {"letter": "B", "label": "Same model, toolkit only (no skills, hooks, gates or CLAUDE.md)", "repo": True},
    "alone":   {"letter": "C", "label": "Model alone, no repo", "repo": False},
    "nohooks": {"letter": "A-h", "label": "Skills on disk, hooks off", "repo": True},
    "nogates": {"letter": "A-g", "label": "Skills and compasses, scanner calls removed from hooks", "repo": True},
}
DEFAULT_ARMS = ["full", "bare", "alone"]


def rel(p):
    return os.path.relpath(p, ROOT)


def load_questions():
    """Parse the 12 frozen questions from heldout-questions.md (the table under 'The 12 questions')."""
    qs = []
    rx = re.compile(r"^\|\s*(H\d\d)\s*\|\s*([^|]+?)\s*\|\s*([^|]+?)\s*\|\s*([^|]+?)\s*\|")
    for line in open(HELDOUT_MD, encoding="utf-8"):
        m = rx.match(line)
        if m and m.group(2).lower().startswith(("why", "how")):
            cat = m.group(4).replace("*", "").strip()
            qs.append({"id": m.group(1), "question": m.group(2).strip(), "pillar": m.group(3).strip(),
                       "category": "S" if cat == "S" else cat.split(":")[0].strip()})
    seen = {}
    for q in qs:
        seen.setdefault(q["id"], q)
    out = list(seen.values())
    if len(out) != 12:
        raise SystemExit(f"expected 12 held-out questions in {rel(HELDOUT_MD)}, parsed {len(out)}")
    return out


def pick_questions(spec):
    """spec: 'all', 'standard', 'boundary', 'H01-H06', or 'H01,H03'."""
    qs = load_questions()
    ids = [q["id"] for q in qs]
    if spec in (None, "", "all"):
        want = ids
    elif spec == "standard":
        want = STANDARD
    elif spec == "boundary":
        want = BOUNDARY
    elif re.fullmatch(r"H\d\d-H\d\d", spec):
        a, b = (int(x[1:]) for x in spec.split("-"))
        want = [f"H{i:02d}" for i in range(a, b + 1)]
    else:
        want = [s.strip().upper() for s in spec.split(",") if s.strip()]
    bad = [w for w in want if w not in ids]
    if bad:
        raise SystemExit(f"unknown question ids: {bad}")
    return [q for q in qs if q["id"] in want]


def blind_id(run_id, salt="blind"):
    return hashlib.sha256(f"{SEED}:{salt}:{run_id}".encode()).hexdigest()[:8]


def read_csv(path):
    if not os.path.exists(path):
        return []
    with open(path, newline="", encoding="utf-8") as f:
        return list(csv.DictReader(f))


def write_csv(path, rows, cols):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=cols, extrasaction="ignore")
        w.writeheader()
        for r in rows:
            w.writerow(r)


def run_dirs():
    if not os.path.isdir(RUNS):
        return []
    return sorted(os.path.join(RUNS, d) for d in os.listdir(RUNS) if os.path.isdir(os.path.join(RUNS, d)))


def load_json(path, default=None):
    try:
        return json.load(open(path, encoding="utf-8"))
    except Exception:
        return default


# Numbers as a reader sees them: 860, 1.77, 7,682, 8.07 x 10^67, 135-fold, 52!, 0.5%.
NUM_RX = re.compile(r"(?<![A-Za-z])(\d{1,3}(?:,\d{3})+|\d+(?:\.\d+)?)(?:\s*(?:x|×)\s*10\^?\s*-?\d+)?")
NUMBER_WORDS = {
    "zero": 0, "one": 1, "two": 2, "three": 3, "four": 4, "five": 5, "six": 6, "seven": 7, "eight": 8, "nine": 9,
    "ten": 10, "eleven": 11, "twelve": 12, "thirteen": 13, "fourteen": 14, "fifteen": 15, "sixteen": 16,
    "seventeen": 17, "eighteen": 18, "nineteen": 19, "twenty": 20, "thirty": 30, "forty": 40, "fifty": 50,
    "sixty": 60, "seventy": 70, "eighty": 80, "ninety": 90, "hundred": 100, "thousand": 1000, "million": 10**6,
    "billion": 10**9,
}


def numbers_in(text):
    """Digit numbers in a string, normalised (commas dropped). Number words are listed separately."""
    text = (text or "").replace("*", "")
    digits = [re.sub(r"[,\s]", "", m.group(0)) for m in NUM_RX.finditer(text)]
    words = [w for w in re.findall(r"[a-z]+", text.lower()) if w in NUMBER_WORDS]
    return digits, words
