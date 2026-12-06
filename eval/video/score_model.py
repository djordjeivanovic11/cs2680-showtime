#!/usr/bin/env python3
"""The model rater for the picture test: a fresh Claude session scores each blinded film from its stills.

It sees only ratings/blind/<id>-sheet.png (eight stills) and three full-size frames, never the setup's name.
Writes ratings/model_scores.csv. Run after make_blind.py.

  python3 -I eval/video/score_model.py
"""
import csv, json, os, re, subprocess, sys
from concurrent.futures import ThreadPoolExecutor

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "ratings")
BLIND = os.path.join(OUT, "blind")
QUESTIONS = {"H03": "why does a boomerang come back?", "H04": "why don't spiders stick to their own webs?",
             "H06": "why do traffic jams appear from nowhere?"}
ITEMS = ["looks_3d_pixel_art", "shapes_anatomy", "explains_question", "would_post"]
PROMPT = """You are rating a 60-second vertical explainer film from its frames. It answers: "{q}"
The brief asked for pixel art that feels 3D (lit, shaded 3D shapes shown as crisp pixels), drawn in code.

Read these images (use the Read tool on each path):
- {sheet}  (eight stills, left to right, top to bottom, at 5% to 93% of the film)
{frames}

Score 1-5 (1 = poor, 3 = acceptable, 5 = excellent, what a good human animator would be proud of):
- looks_3d_pixel_art: does it look like lit, shaded 3D shown as crisp pixel art?
- shapes_anatomy: do the objects, creatures and people read correctly, with sensible proportions and no parts
  passing through each other?
- explains_question: from the pictures and on-screen words, would a viewer understand the answer?
- would_post: would a channel making these films post this one as it is?
Be strict and use the whole scale. Reply with only a JSON object:
{{"looks_3d_pixel_art": n, "shapes_anatomy": n, "explains_question": n, "would_post": n, "notes": "one or two sentences"}}"""


def frames_for(bid):
    mp4 = os.path.join(BLIND, f"{bid}.mp4")
    out = []
    dur = float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", mp4],
                               capture_output=True, text=True).stdout.strip() or 60)
    for k, f in enumerate([0.2, 0.5, 0.8]):
        png = os.path.join(BLIND, f"{bid}-frame{k}.png")
        if not os.path.exists(png):
            subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", f"{dur * f:.2f}", "-i", mp4, "-frames:v", "1",
                            "-vf", "scale=540:-2", png], check=True)
        out.append(png)
    return out


def score(row):
    bid, q = row["blind_id"], row["question"]
    frames = frames_for(bid)
    prompt = PROMPT.format(q=QUESTIONS[q], sheet=os.path.join(BLIND, f"{bid}-sheet.png"),
                           frames="\n".join(f"- {p}" for p in frames))
    env = {k: v for k, v in os.environ.items() if not re.search(r"ELEVEN|API_KEY|TOKEN", k)}
    off = json.dumps({"enabledPlugins": {"vercel@claude-plugins-official": False, "marketing@synced": False}})
    p = subprocess.run(["claude", "-p", prompt, "--model", "claude-opus-5-5", "--effort", "high", "--safe-mode",
                        "--output-format", "json", "--no-session-persistence", "--tools", "Read",
                        "--allowedTools", "Read", "--add-dir", BLIND, "--max-budget-usd", "1.00",
                        "--settings", off, "--strict-mcp-config", "--permission-mode", "dontAsk"],
                       capture_output=True, text=True, env=env, cwd=BLIND, timeout=900)
    try:
        res = json.loads(p.stdout)
        text = res.get("result", "")
        j = json.loads(re.search(r"\{.*\}", text, re.S).group(0))
        return {"blind_id": bid, "question": q, **{i: j.get(i, "") for i in ITEMS}, "notes": j.get("notes", ""),
                "cost_usd": res.get("total_cost_usd", "")}
    except Exception as e:
        return {"blind_id": bid, "question": q, **{i: "" for i in ITEMS}, "notes": f"unparsed: {e}", "cost_usd": ""}


def main():
    rows = [r for r in csv.DictReader(open(os.path.join(OUT, "sheet.csv"))) if r["film_made"] == "yes"]
    path = os.path.join(OUT, "model_scores.csv")
    old = {m["blind_id"]: m for m in csv.DictReader(open(path))} if os.path.exists(path) else {}
    keep = [old[r["blind_id"]] for r in rows if old.get(r["blind_id"], {}).get("would_post")]
    todo = [r for r in rows if not old.get(r["blind_id"], {}).get("would_post")]  # resumable: score only new films
    with ThreadPoolExecutor(max_workers=6) as ex:
        out = keep + list(ex.map(score, todo))
    with open(os.path.join(OUT, "model_scores.csv"), "w", newline="") as fh:
        w = csv.DictWriter(fh, fieldnames=list(out[0]))
        w.writeheader(); w.writerows(out)
    for r in out:
        print(r["blind_id"], r["question"], [r[i] for i in ITEMS], r["notes"][:90])


if __name__ == "__main__":
    sys.exit(main())
