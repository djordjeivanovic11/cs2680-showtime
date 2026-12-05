# Poster: where each number comes from

This lists every number printed on `poster.pdf` and the file it comes from. `build.mjs` reads these files when it
builds the page, so the poster can't drift from the data. Paths are relative to the repository root unless they
start with `films/`, `skills/` or `channels/` (those are in the private studio repository, not included; the
numbers they hold are copied into `data/`). Built at git `f236f5b5`. No video was rendered or encoded for the
poster, and no credits were spent.

Rebuild: `node poster/build.mjs` from the repo root. It writes `poster.html`, `poster.png`
and `poster.pdf`. The PDF is one page with MediaBox 2592 x 1728 pt = 36 x 24 in, checked from
the PDF bytes. The depth zoom comes from `make_insets.py` (run it after changing `inset.json`), the gallery and
Instagram stills from `gallery/extract_gallery.sh` (needs the private studio's rendered films; its outputs are committed).

## Header, problem line, pipeline

| On the poster | Value | Source |
|---|---|---|
| "one-minute animated explainer" | median master 69.6 s (46.5 to 75.0 s, 107 films) | `data/summary.json: catalogue.mp4_duration_s` |
| "whyarcade.com · @whyarcade", QR code | the QR encodes exactly `https://whyarcade.com` (the channel site, which sends people to the Instagram page) | `qr-whyarcade.png`, made 2026-12-03 with `uv run --no-project --with qrcode --with pillow python -I` (qrcode version 2, error correction M, 12 px modules, 2-module border); decoded back with zxing-cpp, from the PNG and from the finished `poster.png`: both give `https://whyarcade.com`. Rerun: `uv run --no-project --with zxing-cpp --with pillow python -I -c "import zxingcpp; from PIL import Image; [print(f, [r.text for r in zxingcpp.read_barcodes(Image.open(f))]) for f in ['qr-whyarcade.png', 'poster.png']]"` from this folder. The QR is 216 px (2.25 in) with the label "scan for the films" under it. The old `qr-instagram.png` is kept but no longer used |
| problem: "a hand-animated minute costs $3,000–9,680" | freelancer central to studio median, the same span as the table row | `data/cost_per_video.csv` (yumyumvideos, pixune, manypixels; read 2026-12-03) |
| problem: "takes 6–9 weeks" | "6-9 weeks for a minute" | `data/cost_per_video.csv`, Freelance animator, `cannot_do_for_this_task` |
| problem: "AI video ($7.20–24)" (one minute) | Runway Gen-4.5 $7.20 to Veo 3.1 $24.00, one take of 60 s | `data/cost_per_video.csv` central values |
| problem: "checks no facts, and every shot looks different" | "nothing checks the number or cites a source; each clip is a separate take so the hero and world drift" | `data/cost_per_video.csv`, AI text-to-video rows |
| 7 steps: question, research, script, scenes in code, sound, render, checks | the pipeline; "script" is the beat sheet (`short.js`) | `notes/architecture.md` §1-§2 |
| research example "(Lohse, Nature 2001)" | the pistol-shrimp film's number: Lohse, Schmitz and Versluis, Nature 413, 477-478 (2001) | `films/why-arcade/pistol-shrimp/research/ledger.md` row L1 (private studio repository, not included; the row is quoted in the blog) |
| sound: "ElevenLabs voice, music, effects" (read as a list, not as all three from ElevenLabs) | the voice is ElevenLabs in every film; music is an ElevenLabs take in only 45 of 107 films (the rest are composed in code or library cues), so the poster doesn't credit the music to ElevenLabs | `data/films.csv: music_eleven_takes` (45 of the 107 rows with an MP4 are > 0) |
| "60 frames a second, 1080 × 1920" | 107 of 107 masters are 1080x1920@60 | `summary.json: catalogue.mp4_formats` |
| "6 scripts, a second Claude, then I watch" | beatsheet --check, character_check, creative_check, lint, policy_check, tells (tells runs on plates and on spoken lines) | `summary.json: gates` (7 entries; `tells_spoken` is the same script) |
| "31 skills (method files) I designed for it" | 31 | `ls -d skills/*/ \| wc -l` (rerun 2026-12-03). "designed", not "wrote": my decision log (private studio repository, not included) credits Claude with drafting many skill files |
| "my renderer draws the frames, ElevenLabs the voice, ffmpeg joins them" | pure-JS framebuffer in worker threads, @napi-rs/canvas upscale and vector text, ffmpeg encode | `notes/architecture.md` |

## How one frame is made

| On the poster | Value | Source |
|---|---|---|
| film, time ("final frame 31 s in") | pistol-shrimp, t = 31 s (frame 1,860) | `../process/captions.json: frame` |
| code box | b5 beat and the `reefShot` call | `../process/code/excerpt-short.txt` (print version of the verbatim `excerpt.txt`); the `say` string is cut with "…", the rest only re-broken across lines |
| pictures 1 to 5 | layers 01, 02, 03, 04 and 10 | `../process/layers/*.png`. Old steps 5 and 6 (layers 07 and 10) looked almost the same at poster scale, so they are one step now: picture 5 is layer 10, the graded frame, which holds everything after the key light (specular, rim, emission, fog, outline, god rays, bloom, vignette, grade: `captions.json` files 05 to 10). Its label "+ shine, fog, rays, bloom" names the parts you can see in the zoom |
| "sunlight in 3 shades" | key light and sky/ground ambient, quantised to 3 cel bands, with soft shadows and AO | `captions.json: files["layers/04-key-light.png"]` |
| pictures cropped to the top 70% | the bottom of every frame is a band kept clear for the app buttons; the poster crops it out of the five pictures and the final frame (the crop also hides the final frame's "bubble" plate, which a 72% crop cut in half) | display crop only (CSS `overflow: hidden`); the source PNGs are unchanged |
| box on each picture and the zoom under it | the 54 x 40 logical pixels at (180, 215), where the claw meets the bubble (it was the eye at (73, 211), where the depth zoom came out as a flat grey square). Each zoom draws that region of the x5 layer PNG at 1:1, so one logical pixel = a 5 x 5 block, no resampling; each zoom is 270 px wide and centred under its 274 px picture | `inset.json` (read by `build.mjs` and `make_insets.py`) |
| depth zoom, contrast raised | the depth layer's grey values in that region span only 139 to 207 of 255, so the zoom maps that range linearly onto 0-255 for display. This is the one zoom that is not the layer PNG as rendered; the depth picture above it is unchanged | `make_insets.py` writes `inset-depth-stretched.png` (`uv run --no-project --with pillow python -I poster/make_insets.py`). Noted here and in the script, not in `../process/captions.json`, because `make_process.mjs` rewrites that file |
| final-frame zoom ("box, zoomed 2×") | output pixels x 776-911, y 236-336 of the 1080 x 1920 composite (the "70" of the live number 1,170), drawn 2x nearest neighbour: the vector digits keep clean edges while the picture behind them shows its 3 x 3 pixel blocks (6 x 6 in the zoom) | `../process/layers/11-composite-1080x1920.png`; region in `build.mjs` (`TXT`) |
| "360 × 640 real pixels, blown up 3×. The text is drawn on top at full size, so it stays sharp" | 360x640 x3 = 1080x1920; the type is drawn at output resolution after the upscale | `captions.json: files["layers/11-composite-1080x1920.png"]` |
| pictures are the real renderer | rebuilt frame equals `render/composite.mjs picture(f)`, 0 differing bytes | `captions.json: verify` (build.mjs stops if this is not 0) |

## 15 more films (gallery)

One still from each of 15 finished films, read from their existing masters with
`ffmpeg -ss <t> -i films/why-arcade/<slug>/out/film.mp4 -frames:v 1` (no render, no encode). Script:
`gallery/extract_gallery.sh`; list with slug, file, time, question and source MP4: `gallery/gallery.json`.
Each moment was picked by eye from contact sheets so the hero and the live number are both in the picture and the
frame is not a transition. The PNGs are full 1080 x 1920.

| Tile | Time | Caption = the film's `question` in `short.js` |
|---|---|---|
| popcorn-pop | 30 s | why does popcorn pop? |
| voyager-distance | 45 s | how far away is voyager 1 now? |
| zebra-stripes | 48 s | why do zebras have stripes? |
| octopus-hearts | 46 s | why does an octopus have 3 hearts? |
| napoleon-height | 18 s | was napoleon actually short? |
| move-37 | 46 s | why did move 37 shock the world? |
| diamonds-neptune | 21 s | does it rain diamonds on neptune? |
| lego-tower | 54 s | how tall can a lego tower get? |
| emu-war | 51 s | did australia lose a war to emus? |
| tunguska-1908 | 24 s | what blew up over siberia in 1908? |
| print-money | 38 s | why can't we just print more money? |
| starlings | 46 s | why don't starlings crash? |
| chameleon-tongue | 33 s | how fast is a chameleon's tongue? |
| roller-coaster-loops | 27 s | why aren't roller coaster loops round? |
| fall-through-earth | 13 s | how long to fall through the earth? |

The numbers inside the tiles (256°, 263 g, 2,150 ...) are the films' own live meters at that moment, each sourced
in that film's `research/ledger.md`; the poster makes no claim about them. "12" is the count of rows in
`gallery.json` (build.mjs reads it). "each one its own world and hero" describes the 15 tiles as seen (the poster does not claim "and color": zebra and emu share a tan savanna palette, and several tiles lean blue). The poster shows
the top 5:6 of each frame (CSS crop).

## So far (facts, bottom left)

| On the poster | Value | Source |
|---|---|---|
| "107 films made; 5 posted (I approve each post)" | 107 folders with a finished MP4; 5 Reels posted | `summary.json: catalogue.with_mp4`; `../fig-instagram.csv` (5 rows); I approve each post myself |
| "1,041 facts saved with their source" | sum of `ledger_entries` over the 107 rows of `data/films.csv` with an MP4. A floor: some ledgers parse as 0 rows. (The earlier 1,162 was the total over all 113 ledgers, including 6 folders with no finished film.) | `data/films.csv` (build.mjs sums it and checks the row count is 107) |
| "125 of 125 frames identical when drawn twice" | 10 films, Node main thread vs a fresh worker thread, 125 frame hashes, 0 differ. The browser preview (Chromium) is not the renderer and does differ (octopus-hearts, 11 of 20 frames); that is a stated limit in the blog | `data/raw/determinism/` (10 films, 125 frames; `build.mjs` holds the three counts) |
| "277 fixes a second Claude asked for (4 wrong numbers)" | 277 numbered fix items in 49 of the 73 overnight review reports (agent reviewers, 2026-11-14). Of the 8 items tagged `claim_vs_source`, 4 are wrong or badly sourced numbers (coin-flip, bombardier-beetle, pisa-tower, scared-time), read by hand. "wrong numbers" is short for "wrong or badly sourced" | `summary.json: review_faults.items`; `data/review_faults.csv`; the 4 read by hand (`build.mjs` holds the count); `notes/evidence.md` "Reviews" |
| "103 of 107 films hit the script's planned length (±0.1 s)" | master length vs the length the beat sheet planned (`audio/timing.json`); median gap 0.033 s; the 4 outliers are older masters | `summary.json: master_vs_plan`; `notes/evidence.md` row 2 |

## On Instagram (newest data on record)

The figures come from one read on 2026-11-17 23:04 UTC, between 6 and 29 hours after each Reel was posted. A
later re-read on 2026-12-03 failed on account permissions, so the panel says plainly that the numbers are from 17 Nov.

| On the poster | Value | Source |
|---|---|---|
| 10,156 views | sum of the 5 Reels' views (2,293 + 2,000 + 1,995 + 1,979 + 1,889) | `../fig-instagram.csv` |
| 5 Reels | 5 rows | `../fig-instagram.csv` |
| 8 followers | 8 on 2026-11-17 | `data/platform_account.csv` (`followers_count`, from `channels/why-arcade/history.md`) |
| the five Reels, most viewed first, with views over each | 2,293 / 2,000 / 1,995 / 1,979 / 1,889. The bars were dropped: the spread is too small to show as bar heights | `../fig-instagram.csv: views` |
| a still from each Reel | read from each film's existing master with `ffmpeg -ss <t> -frames:v 1` (no render, no encode): yugo-cheapest-car 30 s, gta-hotel-leak 6 s, gta-cop-bug 22 s, owl-head-270 33 s, grand-theft-auto 38 s. The masters are the films as made; whether each is byte-identical to the posted file isn't checked | `../gallery/ig/*.png`, `../gallery/extract_gallery.sh` |
| names: Yugo, GTA 6 leak, GTA cops, owl head, car theft | short names for yugo-cheapest-car ("why did america's cheapest car vanish?"), gta-hotel-leak, gta-cop-bug, owl-head-270, grand-theft-auto ("why is stealing a car called “grand theft auto”?") | `../fig-instagram.csv: film, title` |
| "As of 17 Nov, a day after the first posts" | posted 16-17 Nov, read 17 Nov. The 3 Dec read failed (above); that is no longer printed on the poster | `posted`, `read` columns |

## What you get for the money

Costs are for one 60 s video, from each tool's price list read 2026-12-03, not runs. The formulas, URLs and dates
per row are in `data/cost_per_video.csv` and `notes/cost-estimates.md`.

| Row | Cost on the poster | Capability cells and their source |
|---|---|---|
| hire an animator | $3,000–9,680 (freelancer central to studio median) | cites sources "you do it" (the client supplies the script); same frame "no" (a person redraws); own look "yes" |
| Fliki · Pictory · InVideo | $0.16–9.23 (Fliki 0.16, Pictory 0.48, InVideo 9.23 central) | "no sources" in each row's `cannot_do_for_this_task`; same frame "not stated" (no vendor page says either way); look "stock clips" ("stock footage cut to a script", "stock clips and slides") |
| Veo · Kling · Runway | $7.20–24 (Runway 7.20, Kling 10.08, Veo 24.00) | "nothing checks the number or cites a source; each clip is a separate take so the hero and world drift" (`cost_per_video.csv`) |
| Remotion · Motion Canvas | "free tool" | Remotion: free for individuals and companies up to 3 people; Motion Canvas is an open-source library. Both render code frame by frame, so the same code gives the same frame; you write and draw every scene. `notes/related-work.md` (Remotion license page, motioncanvas.io) |
| Showtime | "$0.45 + plan" | $0.45: typical voice + music + render compute (`cost_per_video.csv`, Showtime row `central_usd`: voice median 379 credits measured; music at the dry-run ceiling, 1,042 credits, since real music spend is unknown; render core-hours priced at Azure VM rates although the films render on a Mac). "plan": Claude Code runs on my own Claude Code subscription, a flat $100 a month that is paid whether or not a film is made, so a film adds nothing to it (my statement; no billing details are in the repository). Cites sources "yes" (research ledger per film); same frame "yes" (125 of 125); look "pixel art" (the only style it draws) |
| note: "Claude Code is my fixed $100/month plan, nothing extra per film" | as in the row above | as above |

**Claude Code at API prices (a cross-check only, not printed on the poster).** `data/claude_usage_summary.json`: the token counts in the local Claude
Code session logs for this repo, 2026-11-12 to 2026-11-30, priced at Anthropic's published API rates (the price table
cached in the Claude API reference on 2026-11-03: Opus 5.5 $4 in / $20 out / $0.20 cache read per million tokens;
cache writes at 1.25x input). That comes to $2,295.10 over the window ÷ 114 film folders = $20.13 per film. This is
an API-price equivalent: Claude Code here runs on a subscription, so it is not the dollars billed. It charges all
Claude Code use in the window to the films, including toolkit, skill and website work, and it leaves out sessions
outside this repo folder. The same file attributes transcripts to single films where it can: median $5.35 per film
(Q1-Q3 $0.54 to $21.82).
Cross-check: `scripts/claude_usage_window.py` (written for this revision) recomputes the same logs over
2026-11-12 to 2026-11-18, the days the 107 finished films were first committed, and gets $2,082.51 ÷ 107 = $19.46
per film ($23.29 if every cache write was a 1-hour write). Output: `data/claude_cost_estimate.json`,
`data/claude_usage_window_by_day.csv`.

Script: `scripts/claude_usage.py` writes `data/claude_usage_summary.json`, `claude_usage_by_film.csv` and
`claude_usage_by_day.csv` (rerun on 2026-12-03: $2,295.10 over 12-30 Nov, $20.13 per film all-in).

## Limits (box under the facts)

| On the poster | Value | Source |
|---|---|---|
| "Only pixel art and simple 3D" | the kit's scope | `toolkits/TOOLKITS.md` |
| "drawing a film's frames: 51 minutes to 3 hours" | 3,058.7 s to 10,885.8 s of frame drawing (the render timer), the 3 films rendered fully from scratch, 3 worker threads; whole runs were 67.5 to 194.5 min (blog). The render reports don't record the machine, so the poster no longer names one | `summary.json: render.render_wall_s_full`, `data/env.json`, `notes/cost-estimates.md` |
| "people watched a median 36% of each Reel" | median 36% (32 to 48%) of each film's length, n = 5 Reels | `summary.json: instagram.history_md_watch_pct_of_length` |
| "no more accurate than plain Claude (AI-graded)" (my own time per film is not logged anywhere, so the poster does not claim one) | The controlled comparison, 3-4 Dec: 6 held-out questions x 5 setups x 3 runs = 90 scripts, `claude-opus-5-5`. A model fact-checker (same family; "AI-graded") marked every claim against answer keys. Wrong values: 0.11 a script for both Full and plain Claude (Alone), so the pre-registered test is "untestable (floor)"; all numeric errors 1.44 (Full) vs 0.83 (Alone), 95% CI of the per-claim gap spans 0. Hence "no more accurate", not "less accurate" | `eval/ablation/RESULTS.md` §4b-§5, `eval/ablation/scores/compare_model.csv`; blog "Does the setup beat a plain agent?" |

## Checks run on this poster

- `python3 -I skills/human-voice/scripts/tells.py` on the poster's visible text (code box removed): no flags. The
  first pass had one ERROR, an em dash in a table cell, which I replaced with "no". Every move came in at 0 of its
  allowance. The sentence-length statistics it prints mean nothing here, since labels have no full stops.
- Type sizes on the page, in px at 96 px per inch: 32 (the picture numbers), 36 (code), 40 to 42 (all body text and
  captions, 30 to 31.5 pt), headings 84, title 210.
- `poster.png` looked at after the last build, and a grayscale print check. In gray, the Showtime row stays distinct through
  its tint, bold type and heavy rule, and the best Reel through its hatching.
- `build.mjs` prints any element past the page edge, overlapping blocks and overflowing columns. The last build
  printed one item, "rowB col 0 overflows by 12". That is the line box of the last fact line, and nothing visible
  is clipped or touches the limits strip, as the PNG shows.
- Private data: none on the poster or here. The QR decodes to https://whyarcade.com.
