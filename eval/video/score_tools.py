#!/usr/bin/env python3
"""The online tools on the boomerang question, judged like the 18 picture-test films.

Fliki, Pictory and HeyGen were run by hand in a browser on free plans (eval/video/tools/NOTES.md). Their stills are in
eval/video/tools/<tool>/<tool>-<pct>.png (Pictory's are screenshots of the editor's preview, since the free plan would
not export). This script:

1. builds each tool's contact sheet the same way make_blind.py does (eight stills, 4 x 2, 360x640 tiles; a missing
   still is left blank), in ratings/sheets/tool-<name>.jpg;
2. scores each one alone with score_model.py's prompt (the sheet only: there is no MP4 to take larger frames from),
   writing ratings/tool_scores.csv;
3. ranks the six boomerang films of repeat 1 side by side (plugin, long prompt, short prompt, Fliki, Pictory, HeyGen),
   labelled A-F in a seeded shuffle, twice with the order rotated, as rendered and with every film's bottom fifth cut,
   writing ratings/tool_ranks.csv.

  uv run --no-project --with pillow python -I eval/video/score_tools.py
"""
import csv, json, os, random, re, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.dirname(os.path.dirname(HERE))
R = os.path.join(HERE, "ratings")
SHEETS = os.path.join(R, "sheets")
TOOLS = ["fliki", "pictory", "heygen"]
PCTS = ["05", "15", "30", "45", "55", "70", "80", "93"]
sys.path.insert(0, HERE)
from score_model import PROMPT as SCORE_PROMPT, ITEMS  # noqa: E402

RANK_PROMPT = """Six 60-second vertical explainer films answer the same question: "why does a boomerang come back?"
The brief for all six: pixel art that feels 3D (lit, shaded 3D shapes shown as crisp pixels), one exact sourced
number on screen, a few words on screen, good enough to post on Instagram or TikTok.

Each image is one film's contact sheet: eight stills, left to right, top to bottom, from 5% to 93% of the film
(a blank tile is a still that is missing). Read all six with the Read tool:
{films}

Rank the six films from best to worst as films you would post, judged on the pictures and on-screen words.
For each film, list its visible defects (text cut off, unreadable words, parts passing through each other, broken
anatomy, watermarks, bars or artefacts, a look that misses the brief), or "none".
Reply with only a JSON object:
{{"rank": ["best letter", ..., "worst letter"], "defects": {{"A": "...", ...}},
  "reason": "two sentences on why the best beat the worst"}}"""


def build_sheet(tool):
    out = os.path.join(SHEETS, f"tool-{tool}.jpg")
    sheet = Image.new("RGB", (4 * 360, 2 * 640), (40, 40, 40))
    for k, p in enumerate(PCTS):
        f = os.path.join(REPO, "eval", "video", "tools", tool, f"{tool}-{p}.png")
        if os.path.exists(f):
            sheet.paste(Image.open(f).convert("RGB").resize((360, 640), Image.LANCZOS), ((k % 4) * 360, (k // 4) * 640))
    sheet.save(out, quality=88)
    return out


def crop(path):
    out = path.replace(".jpg", "-crop.jpg")
    im = Image.open(path)
    res = Image.new("RGB", (4 * 360, 2 * 520))
    for k in range(8):
        x, y = (k % 4) * 360, (k // 4) * 640
        res.paste(im.crop((x, y, x + 360, y + 520)), (x, (k // 4) * 520))
    res.save(out, quality=88)
    return out


def claude(prompt, cwd):
    env = {k: v for k, v in os.environ.items() if not re.search(r"ELEVEN|API_KEY|TOKEN", k)}
    off = json.dumps({"enabledPlugins": {"vercel@claude-plugins-official": False, "marketing@synced": False}})
    p = subprocess.run(["claude", "-p", prompt, "--model", "claude-opus-5-5", "--effort", "high", "--safe-mode",
                        "--output-format", "json", "--no-session-persistence", "--tools", "Read",
                        "--allowedTools", "Read", "--add-dir", cwd, "--max-budget-usd", "1.50",
                        "--settings", off, "--strict-mcp-config", "--permission-mode", "dontAsk"],
                       capture_output=True, text=True, env=env, cwd=cwd, timeout=900)
    res = json.loads(p.stdout)
    return json.loads(re.search(r"\{.*\}", res.get("result", ""), re.S).group(0)), res.get("total_cost_usd", "")


def score(tool):
    sheet = os.path.join(SHEETS, f"tool-{tool}.jpg")
    prompt = SCORE_PROMPT.format(q="why does a boomerang come back?", sheet=sheet, frames="")
    j, cost = claude(prompt, SHEETS)
    return {"tool": tool, **{i: j.get(i, "") for i in ITEMS}, "notes": j.get("notes", ""), "cost_usd": cost}


def rank(job):
    order, cropped, films = job
    letters = dict(zip("ABCDEF", films))
    lst = "\n".join(f"- Film {L}: {crop(p) if cropped else p}" for L, (_, p) in letters.items())
    j, _ = claude(RANK_PROMPT.format(films=lst), SHEETS)
    return [{"order": order, "crop": "yes" if cropped else "no", "film": letters[L][0], "letter": L, "rank": pos,
             "defects": j["defects"].get(L, ""), "reason": j.get("reason", "")} for pos, L in enumerate(j["rank"], 1)]


def main():
    for t in TOOLS:
        build_sheet(t)
    key = list(csv.DictReader(open(os.path.join(R, "key.csv"))))
    films = [(t, os.path.join(SHEETS, f"tool-{t}.jpg")) for t in TOOLS]
    for arm in ("plugin", "long", "short"):
        b = next(k["blind_id"] for k in key if k["qid"] == "H03" and k["arm"] == arm and k["run_id"].endswith("1"))
        films.append((arm, os.path.join(SHEETS, f"{b}.jpg")))
    films.sort()
    random.Random("tools-H03-1").shuffle(films)
    jobs = [(o, c, films if o == "1" else films[3:] + films[:3]) for c in (False, True) for o in ("1", "2")]
    with ThreadPoolExecutor(max_workers=7) as ex:
        scores = list(ex.map(score, TOOLS))
        ranks = [r for rows in ex.map(rank, jobs) for r in rows]
    with open(os.path.join(R, "tool_scores.csv"), "w", newline="") as fh:
        w = csv.DictWriter(fh, fieldnames=list(scores[0])); w.writeheader(); w.writerows(scores)
    with open(os.path.join(R, "tool_ranks.csv"), "w", newline="") as fh:
        w = csv.DictWriter(fh, fieldnames=list(ranks[0])); w.writeheader(); w.writerows(ranks)
    for s in scores:
        print(s["tool"], [s[i] for i in ITEMS], s["notes"][:120])
    for c in ("no", "yes"):
        print("crop" if c == "yes" else "as rendered", {f: [r["rank"] for r in ranks if r["film"] == f and r["crop"] == c]
                                                      for f, _ in films})


if __name__ == "__main__":
    main()
