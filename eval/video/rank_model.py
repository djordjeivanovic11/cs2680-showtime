#!/usr/bin/env python3
"""Exploratory, added after the 1-5 model scores came back flat: a blind side-by-side ranking.

For each question and repeat, a fresh Claude session sees the three films' contact sheets at once, labelled
A, B and C in a shuffled order, ranks them best to worst and lists each one's visible defects (text cut off,
empty boxes, parts through each other, bars, unreadable words). Each group is judged twice, the second time
rotated so every film changes position, to cancel position bias. Writes ratings/model_ranks.csv. Resumable.

  python3 -I eval/video/rank_model.py
  python3 -I eval/video/rank_model.py --crop   # sensitivity check: every film's bottom 360 px (y 1560-1920, the strip
                                               # the platforms cover with caption and sound UI) removed, all setups alike
"""
import csv, json, os, random, re, subprocess, sys
from concurrent.futures import ThreadPoolExecutor

HERE = os.path.dirname(os.path.abspath(__file__))
R = os.path.join(HERE, "ratings")
BLIND = os.path.join(R, "blind")
KEY = os.path.expanduser("~/cs2680-private/video-key.csv")
CROP = "--crop" in sys.argv
OUT = os.path.join(R, "model_ranks_crop.csv" if CROP else "model_ranks.csv")


def sheet(bid):
    """The contact sheet, or with --crop the same eight stills with the bottom 360 of 1920 rows cut off."""
    src = os.path.join(BLIND, f"{bid}-sheet.png")
    if not CROP:
        return src
    dst = os.path.join(BLIND, f"{bid}-sheet-crop.png")
    if not os.path.exists(dst):  # sheet tiles are 360x640; 360/1920 of 640 = 120 rows per tile
        f = ";".join(f"[0]crop=360:520:{(k % 4) * 360}:{(k // 4) * 640}[t{k}]" for k in range(8))
        lay = "|".join(f"{(k % 4) * 360}_{(k // 4) * 520}" for k in range(8))
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", src, "-filter_complex",
                        f + ";" + "".join(f"[t{k}]" for k in range(8)) + f"xstack=inputs=8:layout={lay}", dst], check=True)
    return dst
QUESTIONS = {"H03": "why does a boomerang come back?", "H04": "why don't spiders stick to their own webs?",
             "H06": "why do traffic jams appear from nowhere?"}
PROMPT = """Three 60-second vertical explainer films answer the same question: "{q}"
The brief for all three: pixel art that feels 3D (lit, shaded 3D shapes shown as crisp pixels), drawn in code,
one exact sourced number on screen, a few words on screen, good enough to post on Instagram or TikTok.

Each image is one film's contact sheet: eight stills, left to right, top to bottom, from 5% to 93% of the film.
Read all three with the Read tool:
- Film A: {a}
- Film B: {b}
- Film C: {c}

Rank the three films from best to worst as films you would post, judged on the pictures and on-screen words.
For each film, list its visible defects (text cut off or overflowing, empty boxes, unreadable words, parts
passing through each other, broken anatomy, bars or artefacts), or "none".
Reply with only a JSON object:
{{"rank": ["best letter", "middle letter", "worst letter"], "defects": {{"A": "...", "B": "...", "C": "..."}},
  "reason": "two sentences on why the best beat the worst"}}"""


def judge(job):
    gid, order, films = job
    letters = dict(zip("ABC", films))
    prompt = PROMPT.format(q=QUESTIONS[gid[0]], **{k.lower(): sheet(v["blind_id"])
                                                   for k, v in letters.items()})
    env = {k: v for k, v in os.environ.items() if not re.search(r"ELEVEN|API_KEY|TOKEN", k)}
    off = json.dumps({"enabledPlugins": {"vercel@claude-plugins-official": False, "marketing@synced": False}})
    p = subprocess.run(["claude", "-p", prompt, "--model", "claude-opus-5-5", "--effort", "high", "--safe-mode",
                        "--output-format", "json", "--no-session-persistence", "--tools", "Read",
                        "--allowedTools", "Read", "--add-dir", BLIND, "--max-budget-usd", "1.00",
                        "--settings", off, "--strict-mcp-config", "--permission-mode", "dontAsk"],
                       capture_output=True, text=True, env=env, cwd=BLIND, timeout=900)
    rows = []
    try:
        res = json.loads(p.stdout)
        j = json.loads(re.search(r"\{.*\}", res.get("result", ""), re.S).group(0))
        for pos, L in enumerate(j["rank"], 1):
            rows.append({"qid": gid[0], "rep": gid[1], "order": order, "blind_id": letters[L]["blind_id"],
                         "letter": L, "rank": pos,
                         "defects": j["defects"].get(L, ""), "reason": j.get("reason", "")})
    except Exception as e:
        print("unparsed", gid, order, e)
    return rows


def main():
    key = list(csv.DictReader(open(KEY)))
    rep = {r["run_id"]: r["run_id"][-1] for r in key}
    groups = {}
    for k in key:
        if k["film"] == "yes":
            groups.setdefault((k["qid"], rep[k["run_id"]]), []).append(k)
    done = {(r["qid"], r["rep"], r["order"]) for r in csv.DictReader(open(OUT))} if os.path.exists(OUT) else set()
    jobs = []
    for gid, films in sorted(groups.items()):
        if len(films) != 3:
            continue
        for order in ("1", "2"):
            if (gid[0], gid[1], order) in done:
                continue
            f = sorted(films, key=lambda k: k["blind_id"])
            random.Random(f"{gid}").shuffle(f)
            if order == "2":  # second order: rotated, so every film sits in a different position
                f = f[1:] + f[:1]
            jobs.append((gid, order, f))
    with ThreadPoolExecutor(max_workers=6) as ex:
        out = [r for rows in ex.map(judge, jobs) for r in rows]
    new = not os.path.exists(OUT)
    with open(OUT, "a", newline="") as fh:
        w = csv.DictWriter(fh, fieldnames=["qid", "rep", "order", "blind_id", "letter", "rank", "defects", "reason"])
        if new:
            w.writeheader()
        w.writerows(out)
    arm_of = {k["blind_id"]: k["arm"] for k in key}  # the file holds blind ids only; the key is private until rated
    allr = [dict(r, arm=arm_of[r["blind_id"]]) for r in csv.DictReader(open(OUT))]
    for arm in ("plugin", "long", "short"):
        rs = [int(r["rank"]) for r in allr if r["arm"] == arm]
        print(arm, "judgements", len(rs), "mean rank", round(sum(rs) / len(rs), 2) if rs else "", "firsts", rs.count(1))


if __name__ == "__main__":
    main()
