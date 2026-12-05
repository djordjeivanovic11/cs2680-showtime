# Evidence harvested from the repo (no new videos, no credits spent)

Harvested 2026-12-03 17:33 UTC at git `f236f5b5` (branch `creativity-character-gimli-glider`) on an Apple M2 Max (12 cores),
macOS 27.2.1, Python 3.13.9, Node v20.19.4, ffprobe 8.0 (`data/env.json`).

Regenerate everything (about 15-20 min on a loaded machine; no render, no network, nothing written inside `films/`;
`harvest.py` and `frame_probe.mjs` need the private studio repository, not included, and their outputs are committed
in `data/`; `summarize.py` re-runs from `data/` alone):

```bash
python3 -I scripts/harvest.py        # data/*.csv, data/raw/gates/<film>/*.txt, data/env.json
python3 -I scripts/review_faults.py  # data/review_faults.csv
python3 -I scripts/summarize.py      # data/summary.json (every number below, by key)
node scripts/frame_probe.mjs films/why-arcade/<slug> --frames 60   # data/raw/probe/ (run by hand, 2 films)
```

The notation `summary.json:catalogue.with_mp4` means "the key `catalogue.with_mp4` in `data/summary.json`", which
summarize.py computes from the CSV named alongside it.

## The ten strongest numbers

| # | Number | What it says | Source |
|---|---|---|---|
| 1 | **107 finished masters**, all 1080x1920 at 60 fps, median 69.6 s (46.5-75.0 s), 48.7 GB in all, out of 113 film folders | the pipeline really produced a catalogue, not one demo | `films.csv` (ffprobe on each `out/*.mp4`); `summary.json:catalogue` |
| 2 | **103 of 107 masters within 0.1 s of the planned length** (median gap 0.033 s); the 4 outliers (cilantro-soap, coin-flip, elephant-cancer, frozen-frog) are masters older than a later re-plan of the beat sheet | the beat-sheet planner drives the timing, as designed | `films.csv` mp4_duration_s vs planned_duration_s (audio/timing.json); `summary.json:master_vs_plan` |
| 3 | **107 of 107 masters within the loudness spec**: -14.02 to -13.80 LUFS (median -13.9), true peak -2.6 to -1.5 dBTP (target -14 LUFS, under -1 dBTP) | the automated mix meets the platform spec every time | `render.csv` (each `out/render-report.json`); `summary.json:render.lufs` |
| 4 | **1,162 sourced ledger rows** across 113 research ledgers (median 11 a film, max 58). This is a lower bound: 18 ledgers use a table format the parser doesn't count | the "one exact sourced number" rule has a paper trail | `films.csv` ledger_entries; `summary.json:catalogue.ledger_rows_total` |
| 5 | **50,320 ElevenLabs voice credits reported by the API** for 114,361 generated characters (0.44 credits a character) over 107 films; median **379 credits a film** (283-2,216) | the real marginal cost of narration, measured | `films.csv` voice_credits_reported_observed (sum of `creditsReported` in each `audio/provenance.json`); `summary.json:credits` |
| 6 | **Frame drawing costs about 2.1-2.6 s a frame** on one core of a 360x640 lit/3D canvas. Encoding is about 1-3% of a cold render. A cold render of a 70-74 s film took 51-181 min of frame drawing on 3 workers | rendering, not encoding, is the bottleneck | `render.csv` (3 full cold renders: per_frame_ms_per_worker 2,063 / 2,597 / 6,856; encode share 0.013-0.029); `summary.json:render` |
| 7 | **The probe reproduces the logged cost**: rain-smell 2,115 ms a frame (60 frames, 97% CPU) against 2,063 ms in its render report (+2.5%); owl-head-270 2.89 s of CPU a frame (179.48 s user / 62 frames) against 2,597 ms logged (+11%) | the render-time numbers repeat on a second run | `data/raw/probe/*.json` and `*.time`; `render.csv` |
| 8 | **0 of 112 beat sheets pass all six text and policy gates at once.** policy_check: 0 BLOCK but 100 REVIEW (X-RIGHTS 90, Y-MON-1 sameness 49), 12 PASS. human-voice on the spoken lines: 58 clean, 51 warnings only, 3 with an ERROR (54 have any WARN; the sets overlap; `blog/figures/fig13_gates.csv`) | the gates find real work left on every film; no film is gate-clean | `gates.csv`; `summary.json:gates`, `all_text_gates_clean` |
| 9 | **The D-066 gates expose what older films lacked.** creative_check: 101 of 101 pre-D-066 films WARN (NO-CHOICES in all 101). character_check: 0 of 101 clean (NO-TAKE 101, NO-REACTION 99, NO-I 96); 11 ERROR on one stock follow line reused in 11 films. The one post-D-066 film (gimli-glider) passes both, but **fails** the older human-voice rhythm rule (ERROR: mean sentence below 9.5 words) | new gates catch a different failure class, and they pull against an old gate | `gates.csv` (creative_check, character_check, tells_spoken); `summary.json:gates.*.before_2026-11-19` |
| 10 | **Instagram, 5 Reels, read at 6-29 h**: reach 1,599-1,979 each (8,867 in all), 3-second skip 25.5-33.9% (median 30.9%), average watch 21.2-34.7 s, **7 shares and 25 saves in all**; share rate median 0.00% (max 0.30%, yugo) against the channel's own target of 0.5% | the product makes watchable films that people don't send: the open problem | `platform.csv` (ops store `social.sqlite`, Instagram Graph API pull 2026-11-17 23:04 UTC; same rows in `channels/why-arcade/history.md`); `summary.json:instagram` |

## Everything else, by area

### Catalogue and plan (`data/films.csv`)
- 113 folders in `films/why-arcade/` (after skipping `_review`, `_publish`, `scout` and plain files); 112 have `short.js`
  (`nostril-blocked` is research only); every `short.js` imports cleanly in Node (short_js_import_ok = 112).
- 109 have `STATUS.md`; 113 have `research/ledger.md`.
- Beat sheets: median 12 beats (9-20); spoken words median 147 a film (114-183); planned length median 69.3 s
  (44.5-75.0 s, n = 110 with timing); spoken pace median 2.14 words/s (1.70-3.12). `summary.json:catalogue`.
- Only 1 film declares `CHOICES` and `CHARACTER` (gimli-glider); 104 export `BEATS` (8 keep it unexported).

### Gates (`data/gates.csv`, raw output in `data/raw/gates/<film>/`)
One row per film and gate, 112 films x 7 gates = 784 rows. Commands, from the repo root:
`tells.py <short.js> --json` (plates), `tells.py <say_lines.txt> --json` (spoken lines, written by harvest.py from
`short.js`), `creative_check.py <short.js>`, `character_check.py <short.js>`,
`policy_check.py <film> --json --no-write --today 2026-12-03`, `beatsheet.mjs <film> --check`, and `lint_static`.

| gate | ran | clean | any ERROR | any WARN | any BLOCK | notes |
|---|---|---|---|---|---|---|
| tells (plates) | 112 | 112 | 0 | 0 | 0 | plates are short (owl: 17 words on screen); the rhythm rules don't apply to plates |
| tells_spoken | 112 | 58 | 3 | 54 | 0 | top: under 12% of sentences reach 16 words (24), mean sentence under 11 words (22), "So" openers (19) |
| creative_check | 102 | 1 | 0 | 101 | 0 | 10 skipped: their `BEATS` isn't exported, so the scanner reads "no beats yet" (cat-feet, coin-flip, low-moon, owl-head-270, panda-gibbon, print-money, say-the-color, ten-percent-brain, turkey-sleepy, wombat-cubes) |
| character_check | 102 | 1 | 11 | 101 | 0 | same 10 skipped; ERRORs all SAME-LINE "A new why every day." |
| policy_check | 112 | 12 | 0 | 100 | 0 | verdicts 100 REVIEW, 12 PASS, 0 BLOCK |
| beatsheet --check | 112 | 112 | 0 | 0 | 0 | every plan valid (plate lengths, ids, voice inside the film) |
| lint_static | 112 | 108 | 4 | 0 | 0 | raw-seconds cues in hummingbird-pee (3), say-the-color (1), wombat-cubes (1); `Date.now` in turkey-sleepy's `render-lowdisk.mjs`, a render helper rather than frame code, which lint.mjs flags too |

Check that the tools agree with the films' own records: owl-head-270's spoken-line scan gives 0 ERROR / 2 WARN, and its
STATUS.md (2026-11-14) also records "spoken lines 0 ERROR, 2 WARN".

The full lint (`lint.mjs <film>`) was not run over the catalogue. It draws every 10th frame plus every
transition frame in memory. At the logged 2-7 s a frame, that is about 15-50 min a film single-threaded (hours for the
catalogue), so only its static half ran (the same regex rules, copied from lint.mjs). `harvest.py --lint full` runs it.

The date split by D-066 (2026-11-19) is nearly one-sided: 101 films before and 1 after (film date = the earlier of the
ledger's date and the first git commit of `short.js`). Git commit dates alone aren't reliable here: gimli-glider's
`short.js` was first committed 2026-12-03, but its ledger is dated 2026-11-19. A fair "before vs after the new gates"
comparison needs more post-D-066 films.

### Platform (`data/platform.csv`, `data/platform_account.csv`)
- Five Instagram Reels, all spec v1 (60-75 s, full narration), one API pull at 2026-11-17 23:04 UTC. Post ages at the
  read were 6.1 h for owl and 29.1-29.4 h for the other four (`age_hours`).
- Per post (reach / skip / avg watch / shares / saves): owl-head-270 1,768 / 25.5% / 34.7 s / 0 / 2;
  yugo-cheapest-car 1,979 / 27.9% / 27.0 s / 6 / 11; gta-hotel-leak 1,730 / 30.9% / 28.4 s / 1 / 8;
  gta-cop-bug 1,791 / 31.3% / 21.2 s / 0 / 2; grand-theft-auto 1,599 / 33.9% / 23.4 s / 0 / 2.
- Average watch as a share of length (history.md): 32-48%, median 36%, against the channel's target of 60%.
- Account, 2026-11-16: reach 8,812, views 10,690, accounts engaged 294, interactions 315, profile link taps 0.
- history.md also records 3 follows from about 8,700 viewers and 8 followers at the read (my screenshots plus API).
- No TikTok or YouTube metrics exist; the Instagram figures are one read on 2026-11-17, and a later re-read on
  2026-12-03 failed on account permissions.

### Rendering (`data/render.csv`, `data/raw/probe/`)
- 107 render reports. Only 3 are full cold renders (all frames drawn on 3 workers): card-shuffle 10,886 s,
  owl-head-270 3,928 s, rain-smell 3,059 s of frame drawing, plus 114-166 s of x264 encoding each.
- 2 are partial re-renders (starlings 965 of 3,544 frames; venus-hotter 563 of 4,313).
- 101 drew no frames (all frames came from the cache) and only encoded: median 238 s (59-1,987 s) of encoding.
- STATUS.md notes state 17 min to 3.9 h for a whole render, with some runs on a shared VM and others queued behind
  other films. These are text claims in 17 STATUS files; they aren't tabulated.
- Older bench (`toolkits/pixel-space/tools/out/bench.md`, a 480x270 test fixture, not a Why Arcade film): pure-JS
  framebuffer 1.12 ms a frame, 1,109 frames/s on 11 workers. Today's lit/3D films cost about 2,000x more per frame
  (2,063-6,856 ms). This is the "measure one level deeper" story for performance.
- bench.mjs wasn't run: it renders a whole film and encodes 4K. Instead, `frame_probe.mjs` drew 60 frames, spread over
  the film, into an in-memory framebuffer, for 2 films (120 frames in all, nothing encoded or written).

### Reviews (`data/reviews.csv`, `data/review_faults.csv`)
- Overnight review, 2026-11-14 (`films/why-arcade/_review/overnight-2026-11-14/STATUS.md`, private studio repository, not included), 85 films:
  26 "ready for the owner" (the review agent's label for ready to ship; only 11 with 0 must-fix open), 26 "ready on picture, no narrator", 20 "fix first",
  12 not reviewed, 1 no verdict. **0 of 85 had been listened to by a person**; the reviewer couldn't play sound.
- 277 numbered fix items in 49 of the 73 reports. Keyword map of the item headers (rough; 174 items match no keyword):
  meter or live number 46, plate or label 38, empty, dark or unreadable shot 12, claim vs source 8, voice overruns its
  beat 6, stale master 5.
- Batch audit, 2026-11-13 (`channels/why-arcade/audits/batch-review-2026-11-13.md`, private studio repository, not included), 16 films: 8 SHIP, 7 FIX,
  1 REWORK. Faults across the batch: 8 of 16 end on an imperative or "next time" closer; 7 use the second-line
  "But" pivot; ten films run 12-14 lines and 65-77 s against the 60 s spec.
- Strategy red team, 2026-11-13 (`channels/why-arcade/audits/strategy-redteam-2026-11-13.md`, private studio repository, not included): of 8 questions, 6 verdicts
  were "Fix", 1 "Sound" and 1 "Wrong (gaps)", plus a sub-verdict "Wrong as proof" on the competitor evidence. Three
  launch blockers were found: the music licence (X-RIGHTS), the labels decision and the TikTok route. This matches
  X-RIGHTS being the top policy WARN today (90 films).
- Infra fault found by the reviewer: `npm ci` failed in a fresh clone of the studio (playwright 1.55.1 in package.json,
  1.48.2 in the lockfile). The plugin in `pixel-studio/` pins 1.55.1 in both, and `npm ci` there succeeded in a
  fresh copy on 2026-12-05.

## Caveats and threats to validity
1. **Instagram n = 5**, one read, ages 6-29 h, one spec (v1), and four of the five were posted within 17 minutes of
   each other (16 Nov 17:42-17:59 UTC, GTA week, above the ramp). Any rate is a single observation; owl is under a day old. These are not results.
2. **Estimates vs actuals.** `voice_credits_reported_observed` is the API's own per-request figure. history.md's account
   balance delta (about 84,700 to about 76,200 over the v2 batch) is polluted by films sharing one key; STATUS files say
   so themselves. Music: 60 ElevenLabs takes across 45 films; the dry-run ceiling sums to 57,240 credits, but the API
   returned a figure for only some takes (18,140 seen). Real music spend is between those numbers, so treat it as unknown (the account history would settle it; I did
   not pull it).
   STATUS-text credit mentions are kept as raw lists (`status_ceiling_mentions_estimate`,
   `status_spend_mentions_observed`) and aren't summed.
3. **Ledger counts are a lower bound.** 18 ledgers use a table without numbered rows.
4. **Gate pass rates use today's scanners on old films.** The films weren't written against creativity and character
   rules, so their WARNs measure what the new gates add, not film quality. 10 films are silently skipped by two scanners
   (unexported `BEATS`), which is a tool bug worth reporting.
5. **Gates can disagree.** gimli-glider is clean on creativity and character but has 2 ERRORs on human-voice spoken rhythm.
6. **Render timing:** only 3 cold renders are logged, possibly on different machines (the report doesn't record the host).
   The owl probe ran under contention from other jobs (33% CPU), so its wall-clock mean (8,746 ms) is unreliable; use its
   CPU time per frame. rain-smell ran uncontended (97% CPU).
7. **Review verdicts are by AI reviewers** in fresh sessions, not people, and are a snapshot of 2026-11-14. Many films
   changed afterwards.
8. **Not done:** no human-time baseline (by-hand workflow), and no run of a commercial tool or a frontier model on the
   same tasks. The only comparison is the 90-run experiment in `eval/`, against plain Claude.
