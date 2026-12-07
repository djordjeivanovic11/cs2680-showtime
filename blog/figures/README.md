# Blog figures

All chart figures come from one script; `fig15` to `fig18` are illustrations composed by hand with ImageMagick from the poster's process images (no PNG/SVG/CSV pipeline, no data). Run it from the repo root, after the two free data scripts:

```bash
python3 -I scripts/number_ledger.py      # -> data/number_ledger.csv
python3 -I scripts/claude_sessions.py    # -> data/claude_sessions_by_film.csv (needs the author's machine: reads local Claude Code logs; the output is committed)
uv run --no-project --with matplotlib --with pillow --with "qrcode[pil]" \
    python -I scripts/blog_figures.py
```

It reads files already in the repo (the film covers and frames come from the private studio, so only its chart figures re-run from this repository) and writes only here. It renders no video, spends no credits and needs no
network once uv has the packages. Each figure has a PNG (150 dpi), an SVG and the CSV it plots, and the script
prints the summary numbers the blog quotes. File numbers are the script's own; the images carry no figure number, and the post numbers them in reading order. The style is
warm paper `#f3efe6`, ink `#1f1a16` and one vermilion accent `#e8421f`, with Instrument Sans and Geist Mono from
`pixel-studio/channels/why-arcade/brand/fonts/`. Categories also differ by hatching or markers, so the figures still read in
grayscale.

| Figure | What it shows | CSV written here | Read from |
|---|---|---|---|
| `fig01_pipeline` | The pipeline: what Claude Code writes (question, ledger, script, scenes) and what code does (timing, frames, upscale with vector text, ffmpeg) | `fig01_pipeline.csv` | `notes/architecture.md` (labels), `ls -d skills/*/` |
| `fig02_one_frame` | How one frame is made: pistol-shrimp, t = 31 s (frame 1,860), seven passes | `fig02_one_frame.csv` | `poster/process/layers/*.png`, `poster/process/captions.json` (composed with PIL, not re-rendered) |
| `fig03_covers` | 12 of the 107 films by their existing covers, with each master's length | `fig03_covers.csv` | `films/why-arcade/<slug>/out/covers/tiktok.png` (private studio repository, not included), `data/films.csv` |
| `fig04_frames` | 20 mid-film frames picked for topic spread (games, maths, history, space, machines, animals, body), each labelled with film and second | `fig04_frames.csv` (slug, topic, time, source file) | `films/why-arcade/<slug>/out/frames/t<seconds>.png` (private studio repository, not included), written by the keyframe tool during production (some may predate the final master) |
| `fig05_cost_per_video` | Cost of one 60 s video by route, log scale; Showtime as "$0.45 + plan" | `fig05_cost_per_video.csv` | `data/cost_per_video.csv`, `notes/cost-estimates.md` |
| `fig06_paid_inputs` | Showtime's paid inputs for each of the 107 films: narration (logged), music (dry-run ceiling), render CPU (estimated, with the range over 3 cold films) | `fig06_paid_inputs.csv` | `data/films.csv`, `data/render.csv` |
| `fig07_claude_cost_by_day` | Claude Code usage per day at API-price equivalent, all logged days (1 Nov to 3 Dec), film window marked | `fig07_claude_cost_by_day.csv` | `data/claude_usage_by_day.csv`, `data/claude_usage_summary.json` |
| `fig08_claude_cost_per_film` | Usage charged directly to each of 102 films, sorted, log scale | `fig08_claude_cost_per_film.csv` | `data/claude_usage_by_film.csv`, `data/claude_usage_summary.json` |
| `fig09_usage_vs_date` | Direct usage per film against the day its `short.js` was first committed, with 19 Nov (D-066) marked; Spearman rho | `fig09_usage_vs_date.csv` | `data/claude_usage_by_film.csv`, `data/films.csv` |
| `fig10_session_time` | Agent minutes and wall-clock span per film from the session logs | `fig10_session_time.csv` | `data/claude_sessions_by_film.csv` |
| `fig11_render_time` | (a) the 3 films rendered from scratch: drawing, encode, other; (b) encode and whole run for the 101 masters made from cached frames | `fig11_render_time_cold.csv`, `fig11_render_time_warm.csv`, `fig11_render_time_other.csv` (the 3 reports in neither panel) | `data/render.csv` |
| `fig12_content_checks` | (a) reviewer fix items by keyword category (277 items, 49 films); (b) does each film's on-screen number appear in its ledger | `fig12_content_checks.csv` | `data/review_faults.csv`, `data/number_ledger.csv` |
| `fig13_gates` | The free checks re-run on 3 Dec over 112 folders with a script | `fig13_gates.csv` | `data/gates.csv` (raw output in `data/raw/gates/`) |
| `fig14_instagram` | The 5 posted Reels: views, skip rate, average watch per view | `fig14_instagram.csv` | `data/platform.csv` |
| `qr-whyarcade.png` | QR code for `https://whyarcade.com` (error correction M); used in the blog's Links section, and meant for the poster | none | none |
| `fig15_code_to_frame` | From text files to one frame: the pistol-shrimp ledger row L1, beat b5 from `short.js` and the `reefShot` call from `scenes/s05-bubble.js`, beside the frame they draw at t = 31.0 s (frame 1,860). Illustration composed with ImageMagick, not data | none | `poster/process/code/excerpt-short.txt`, `poster/process/code/frame.png`; ledger row as quoted in the blog |
| `fig16_distance_to_3d` | Where the 3D comes from: the sphere distance function from `kit/sdf.js`, the shrimp's distance field (bands every 0.2 units) and the same shrimp lit. Illustration composed with ImageMagick, not data | none | `poster/process/sdf/shrimp-distance-field.png`, `poster/process/sdf/shrimp-lit.png`, `pixel-studio/toolkits/pixel-space/kit/sdf.js` (`sdSphere`) |
| `fig17_pixels_to_output` | One frame up close: the 360x640 canvas, a 40x40-pixel inset, light bands without and with Bayer dither (64x64 crop of the light stage), and the 1080x1920 output with vector type. Illustration composed with ImageMagick, not data | none | `poster/process/pixels/` (`logical-360x640-x5.png`, `inset-40x40-grid.png`, `dither-off.png`, `dither-on.png`, `composite-1080x1920.png`), `poster/process/captions.json` |
| `fig18_frames_over_time` | Eight finished frames of the pistol-shrimp film from t = 0.3 s to 62.0 s, each labelled with time, frame number and beat; frame 1,860 outlined. Illustration composed with ImageMagick, not data | none | `poster/process/time/01-b1-t0.3.png` ... `08-b9-t62.0.png`, `poster/process/time/frames.json` |
| `fig00_shrimp_frame` | The post's opening frame: pistol-shrimp, t = 31.0 s (frame 1,860), the finished 1080x1920 output. A copy, not data | none | `poster/process/layers/11-composite-1080x1920.png` |
| `fig21_compare_<question>` | Picture test, first run of each question (boomerang, spider, traffic): one row per setup (plugin, long prompt, short prompt), four stills at 5, 30, 55 and 80% of the film. Made by `scripts/picture_test_figures.py` | none (the data are the stills) | `eval/video/ratings/sheets/<id>.jpg`, `eval/video/ratings/key.csv` |
| `fig22_defects` | The faults the side-by-side judge named most, one still each boxed in red, and a plugin still before and after the bottom 360 rows are cut (the crop check). Made by `scripts/picture_test_figures.py` | none | the same sheets and key; the judge's notes in `eval/video/ratings/model_ranks.csv` |
| `fig23_tools_boomerang` | The plugin's boomerang film (first run) above Fliki, Pictory and HeyGen on the same question, at 5, 30, 55 and 80%. Made by `scripts/picture_test_figures.py` | none | the plugin's sheet and the key; `eval/video/tools/<tool>/<tool>-<pct>.png` |
| `fig19_flat_vs_lit` | The shrimp moment as flat 8-bit pixel art (drawn for the post, 108x192 scaled 10x) beside frame 1,860 of the real film; the full-size flat frame is `fig19_flat_8bit_1080x1920.png`. Illustration, not data; made by `node scripts/eightbit_shrimp.mjs` (needs `cd pixel-studio && npm ci` first) | none | `poster/process/layers/11-composite-1080x1920.png`, the pixel fonts in `pixel-studio/` |
| `fig24_gift_poster` | A birthday poster drawn by the same renderer (a gift, not a film; Figure 2 in the post). Rendered in the private studio by `node gift/poster/poster.mjs --mid --public` (the public copy: names, address and jersey number changed; "Harvard", the national flags and the surname on the bib left off), then scaled to 1200x1800. Illustration, not data | none | the studio's poster code and reference photos (private studio repository, not included) |

## Key numbers and caveats

- **F5/F6, cost.** Other routes are estimates from published prices, not runs; per-minute plan prices assume the
  allowance is fully used. Showtime's $0.45 = median voice (logged) + median music dry-run ceiling for the 45
  films with an ElevenLabs take + owl-head-270's render CPU priced at cloud VM rates. Film by film (F6) the median
  is $0.28 (quartiles $0.26-$0.46, max $1.25), because 62 films used no ElevenLabs music. Render ranges $0.15-$0.53
  over the 3 cold films (2.43-8.47 core-hours); a Mac core is assumed to equal a vCPU, good to about a factor of
  two. Claude Code is my fixed $100/month plan, not included.
- **F7-F10 are not money paid.** Token counts priced at Anthropic API list prices, a lower bound (sessions
  outside this repo folder are missing). All logged days $5,400.74: 1-11 Nov $3,037.75, 12-30 Nov $2,295.10,
  3 Dec $67.89. Per film (direct) median $5.35 (Q1-Q3 $0.54-$21.82; gimli-glider $148.07); all-in $20.13 over 114
  folders. Usage against script commit date: Spearman -0.50 (n = 102), with the batch-session confound noted on
  the figure. Agent minutes per film median 42 (3-84), wall-clock span 3.1 h (1.0-15.4 h).
- **F11.** Cold renders: drawing 51-181 min, whole run 67.5-194.5 min, 3 workers; the reports don't record the
  machine. 101 cached masters: median encode 4.0 min, whole run 24.5 min. Not in either panel: face-mites (remux
  note, no timers), starlings and venus-hotter (partial re-renders).
- **F12.** Fault categories are keyword matches, not a person's reading; 174 of 277 items match none. Number check:
  102 of 107 numbers found in their ledger (62 of 3+ digits or with a decimal, 40 of 1-2 digits), 5 with no
  number picked, 0 missing. A match says the string is in the file, not that the source supports it.
- **F13.** Creativity and character were added on 19 Nov (D-066), after most films were made, so their flags
  mostly mark films made before the rule.
- **F14.** 10,156 views in total; skip rate 25.5-33.9%; average watch per view 21-35 s (32-48% of length). One
  read on 17 Nov, 6-29 hours after posting; a later re-read on 3 Dec failed on account permissions.

**Copied from the evaluation (used by an earlier draft of the post and kept for the script test's record; the post's Table 5 gives the same numbers).** `p1m_errors_model_graded`, `p3_pairwise` and
`p6_process_by_arm` (PNG and CSV) are made by `eval/figures/make_figures.py` into `figures/`
(greyscale, matplotlib 3.11.2) and copied here unchanged, so the post's folder stands alone. Re-copy after
re-running that script:

```bash
uv run --no-project --with matplotlib==3.11.2 python -I eval/figures/make_figures.py
for f in p1m_errors_model_graded p3_pairwise p6_process_by_arm; do
  cp figures/$f.{png,csv} blog/figures/; done
```

`fig20_picture_test.png` is a summary chart of the picture test scores, drawn by `eval/video/analyze_video.py` (data in `eval/video/ratings/model_scores.csv`); kept for the record, not used in the post.
