#!/usr/bin/env python3
"""Write compare.html: every question and repeat, the three setups' films side by side (the small copies in
blog/media/), with the model rater's scores, its side-by-side ranks and its notes for each film.

  python3 -I eval/video/make_compare.py      # then open eval/video/compare.html
"""
import csv, html, os

HERE = os.path.dirname(os.path.abspath(__file__))
R = os.path.join(HERE, "ratings")
Q = {"H03": ("boomerang", "Why does a boomerang come back?"),
     "H04": ("spider", "Why don't spiders stick to their own webs?"),
     "H06": ("traffic", "Why do traffic jams appear from nowhere?")}
ARMS = [("plugin", "Plugin"), ("long", "Long prompt"), ("short", "Short prompt")]


def main():
    key = list(csv.DictReader(open(os.path.join(R, "key.csv"))))
    runs = {r["run_id"]: r for r in csv.DictReader(open(os.path.join(HERE, "runs.csv")))}
    ms = {m["blind_id"]: m for m in csv.DictReader(open(os.path.join(R, "model_scores.csv")))}
    rk = {}
    for f, tag in [("model_ranks.csv", "as rendered"), ("model_ranks_crop.csv", "strip cut")]:
        for r in csv.DictReader(open(os.path.join(R, f))):
            rk.setdefault(r["blind_id"], {}).setdefault(tag, []).append(r["rank"])
    out = ["""<!doctype html><meta charset=utf-8><title>The picture test, side by side</title><style>
body{font:15px/1.45 -apple-system,"Segoe UI",sans-serif;background:#f7f6f2;color:#2e2c27;margin:0 auto;max-width:1140px;padding:24px}
h2{margin:40px 0 8px}video{width:100%;display:block;background:#000}.g{display:grid;grid-template-columns:repeat(3,1fr);gap:16px;margin-top:8px}
.m{color:#6b6a63;font-size:13px}b{color:#2e2c27}</style>
<h1>The picture test: 18 films, side by side</h1>
<p class=m>Claude Code (Opus 5.5, effort high) made a 60-second pixel-art film for each question, twice, in three setups:
with the plugin, with a long prompt that writes out the plugin's method, and with the task alone. Each video plays one
question and repeat, left to right: plugin, long prompt, short prompt (small silent copies; the task asked for
pictures only). Under it: the model rater's 1-5 scores from stills, its side-by-side ranks (1 = best, two orders
each, as rendered and with every film's bottom 360 px cut) and its notes. Runs: 5-6 December 2026, 22:32 to 02:42.
Method: <a href="README.md">README.md</a>, numbers: <a href="RESULTS.md">RESULTS.md</a>.</p>"""]
    for q, (slug, question) in Q.items():
        for rep in "12":
            src = f"../../blog/media/picture_test_{slug}{'' if rep == '1' else '_r2'}"
            out.append(f"<h2>{question} <span class=m>repeat {rep}</span></h2>"
                       f'<video src="{src}.mp4" poster="{src}.jpg" controls muted loop playsinline></video><div class=g>')
            for arm, name in ARMS:
                k = next(k for k in key if k["qid"] == q and k["arm"] == arm and k["run_id"].endswith(rep))
                m, r, run = ms.get(k["blind_id"], {}), rk.get(k["blind_id"], {}), runs.get(k["run_id"], {})
                cost = f"${float(run['cost_usd']):.2f}" if run.get("cost_usd") else "not logged"
                out.append(f"""<div><b>{name}</b> <span class=m>{k['run_id']} · {run.get('wall_min')} min · {cost}</span>
<p class=m>3D look {m.get('looks_3d_pixel_art')} · shapes {m.get('shapes_anatomy')} · explains {m.get('explains_question')} · would post {m.get('would_post')}<br>
side-by-side rank: as rendered {', '.join(r.get('as rendered', []))}; strip cut {', '.join(r.get('strip cut', []))}<br>
{html.escape(m.get('notes', ''))}</p></div>""")
            out.append("</div>")
    open(os.path.join(HERE, "compare.html"), "w").write("\n".join(out) + "\n")
    print(os.path.join(HERE, "compare.html"))


if __name__ == "__main__":
    main()
