# data/: harvested evidence (regenerable)

Every file here comes from scripts in `../scripts/`, run from the repo root. Nothing here was typed by hand.

| file | made by | one row per |
|---|---|---|
| films.csv | harvest.py | film folder in films/why-arcade/ (plan, ledger, master ffprobe, credits from provenance files; the folders are in the private studio repository, not included) |
| gates.csv | harvest.py | (film, gate): exit code, ERROR/WARN/BLOCK/INFO counts, rule codes, raw output path |
| raw/gates/<film>/*.txt | harvest.py | raw scanner output (and say_lines.txt, the spoken lines the human-voice scan reads) |
| raw/creative_channel.txt, raw/character_channel.txt | harvest.py | channel-wide scanner reports |
| platform.csv | harvest.py | Instagram post read (history.md scoreboard + local ops store social.sqlite, read-only) |
| platform_account.csv | harvest.py | account-level Instagram metric per day |
| render.csv | harvest.py | out/render-report.json written by render.mjs when the master was made |
| reviews.csv | harvest.py | film verdict in the overnight review (2026-11-14) and the batch audit (2026-11-13) |
| review_faults.csv | review_faults.py | numbered fix item in an overnight review report, with keyword categories |
| raw/probe/<film>.json, .time | frame_probe.mjs (by hand, 2 films x 60 frames) | frame-draw timing, no encode |
| summary.json | summarize.py | headline numbers cited in ../notes/evidence.md |
| env.json | harvest.py | machine, versions, git commit of the harvest |

Units: seconds (`_s`), milliseconds (`_ms`), percent (`_pct`), LUFS and dBTP for loudness, ElevenLabs credits.
An empty cell means not present or not measured. Columns ending `_observed` are figures the API returned; `_estimate`
columns are dry-run ceilings. Private fields (voice ids, request ids, post ids, tokens) are left out on purpose.

**Review verdicts:** in `reviews.csv` and `review_faults.csv`, "ready for the owner" is the label the review agent wrote
for a film it judged ready to ship. Review text kept as written in `films.csv` and `review_faults.csv` also says
"the owner"; that is me, the author. Paths such as `course/cs2680-final/` in `summary.json` and `raw/harvest.log` are the
folder the harvest ran in, kept as machine output.

**Instagram:** platform.csv and platform_account.csv come from one read on 2026-11-17 23:04 UTC. A later re-read
on 2026-12-03 failed on account permissions, so these are the only Instagram figures.
