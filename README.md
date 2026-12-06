# Showtime: ask a question, get a one-minute animated explainer

[![test](https://github.com/djordjeivanovic11/cs2680-showtime/actions/workflows/test.yml/badge.svg)](https://github.com/djordjeivanovic11/cs2680-showtime/actions/workflows/test.yml)

Showtime is a Claude Code plugin that turns a "why" question into a finished 60-second vertical film
(1080 x 1920, 60 fps) with sourced facts, narration, music and sound. Claude Code writes text files: a
source ledger, a beat sheet, and JavaScript scenes. A deterministic renderer then draws every frame from
that code: the same time `t` always gives the same picture, and the on-screen number is typed text with a
ledger row behind it. No generated images or stock footage.

It made 107 finished films during development; five were posted as Instagram Reels.

**See what it makes: [whyarcade.com](https://whyarcade.com)** (the films' site, which links to
[@whyarcade](https://www.instagram.com/whyarcade/) on Instagram). Four films on YouTube: [why do cats land on their feet?](https://www.youtube.com/watch?v=Nrpfcp1nNeM), [why is this shrimp hotter than lava?](https://www.youtube.com/watch?v=BQVAE3Nx33A), [why did america's cheapest car vanish?](https://www.youtube.com/watch?v=_9D2WFgEEjw) and [why do gta's cops never let go?](https://www.youtube.com/watch?v=jS1HIhGK70k).
The Yugo film is one of the five examples in this repository, so you can also render it yourself (below).

This repository is the final project for CS2680 Modern AI Systems (Harvard, Fall 2026, product track).

- **Write-up:** [`blog/index.md`](blog/index.md)
- **Poster:** [`poster/poster.pdf`](poster/poster.pdf) (36 x 24 in;
  every number sourced in [`poster/SOURCES.md`](poster/SOURCES.md))
- **Picture test (plugin vs no plugin, 18 films):** [`eval/video/RESULTS.md`](eval/video/RESULTS.md)
- **Script test (90 runs):** [`eval/ablation/RESULTS.md`](eval/ablation/RESULTS.md)

## Terms

- **Showtime, pixel-studio:** Showtime is the project; `pixel-studio` is the name of its Claude Code plugin.
- **Why Arcade:** the channel the films were made for ([whyarcade.com](https://whyarcade.com), @whyarcade on Instagram).
- **Beat sheet:** a film's `short.js`: its beats, the on-screen words and the narrator's spoken lines.
- **Ledger:** a film's `research/ledger.md`: every number and claim with its primary source.
- **Skill, hook, gate:** a skill is a method file Claude loads; a hook is a script that injects guidance or runs a
  check automatically; a gate is a free local check script.
- **The five setups of the experiment:** Full (the studio's skills, hooks and checks), No hooks, No gates, Bare
  (the drawing toolkit and one example film, every skill, hook and check removed) and Alone (the same model in an
  empty folder with web search).
- **The studio:** my private working repository that the films were made in; this repository is cut from it and
  says "(private studio repository, not included)" where something lives only there.
- **H01-H06:** the six held-out "why" questions the experiment used.

## Main results

**Picture test.** Claude Code made a 60-second pixel-art film for three new questions, twice each, in three setups:
with the plugin, without it but with a long prompt spelling out its method, and with the task alone. All 18 films
came out at spec. A model rating stills one film at a time scored the setups about the same (would post: 2.67, 2.83,
2.67 of 5). Side by side it ranked the plugin's films last as rendered (mean rank 2.83), naming the dark strip the
plugin draws under the platforms' caption area, and first once that strip was cut from every film (1.58). Watching them side by side (setups known), the plugin's films have the best light and colour, the long
prompt comes close, the short prompt is much weaker. On the boomerang question, Fliki, Pictory and HeyGen (free plans, same detailed
prompt) made none of the film asked for: Fliki and HeyGen gave 720p, 36-40 s watermarked videos of flat sprites or no
pixels at all, and Pictory wouldn't export; the model judge scored the plugin's film at or above each of them on every item
([`eval/video/tools/`](eval/video/tools/NOTES.md)). Details: [`eval/video/RESULTS.md`](eval/video/RESULTS.md) and [`eval/video/README.md`](eval/video/README.md).

**Script test.** On six held-out questions, 90 runs (5 setups x 6 questions x 3 trials, `claude-opus-5-5`), Showtime's
skills, hooks and checks did **not** produce fewer wrong numbers than plain Claude Code. Numeric errors per
script were 1.44 for the full setup and 0.83 for plain Claude, and no pair's 95% interval excludes zero. The
pre-registered accuracy test was untestable: only 12 wrong values appeared across all 90 scripts. A model judge
would rather watch the full setup's script than plain Claude's (16 of 18 pairs, both orders) but found plain
Claude's clearer (18 of 18). Plain Claude cost $0.19 a run, the full setup $2.20. **Every grade is by a model
of the same family; no person has graded yet.** Details, and where Showtime did worse, are in the [blog post](blog/index.md) and in
[`eval/ablation/RESULTS.md`](eval/ablation/RESULTS.md).

## What is here

| Folder | What |
|---|---|
| [`pixel-studio/`](pixel-studio/) | The product, as a Claude Code plugin: the rendering toolkit (`toolkits/pixel-space/`: runtime, lit pixel-art and SDF 3D kit, renderer, preview, tools), 21 skills (method files) with their scanners and hooks, agents, commands, the channel's brand files, and five finished example films with their source, research and final audio mix |
| [`blog/`](blog/) | The write-up ([`blog/index.md`](blog/index.md)) and its figures, each with the CSV it plots |
| [`poster/`](poster/) | The 36 x 24 in poster as printed ([`poster/poster.pdf`](poster/poster.pdf)), its build script and the pictures it is built from |
| [`eval/`](eval/) | The picture test ([`eval/video/`](eval/video/): plan, runner, 18 run logs, blind sheets, ratings) and the script test: frozen questions, the runner, all 90 run logs ([guide](eval/ablation/README.md)), grading and analysis ([guide](eval/README.md)) |
| [`data/`](data/) | Raw measurements from the 107-film catalogue ([column guide](data/README.md)) |
| [`scripts/`](scripts/), [`figures/`](figures/) | The scripts that harvest, summarize and draw ([guide](scripts/README.md)); the experiment figures ([guide](figures/README.md)) |
| [`notes/`](notes/), [`demo/`](demo/) | Architecture, costs, related work and references ([guide](notes/README.md)); the poster-session demo ([guide](demo/README.md)) |
| [`PROJECT.md`](PROJECT.md), [`REPO.md`](REPO.md) | Index of the project files; how to reproduce each number, with the machine and versions, and what cannot be re-run |

## Install (about 5 minutes, no API keys)

You need Node.js 20 or newer, Python 3, and ffmpeg with libx264 (`brew install ffmpeg` on macOS). The versions
I used are in [`REPO.md` §2](REPO.md).

```bash
git clone https://github.com/djordjeivanovic11/cs2680-showtime.git
cd cs2680-showtime/pixel-studio
npm ci
npm test            # 365 tests (203 Node, 162 Python), about 7 s, no video drawn

# a project folder with the five example films
mkdir ../demo-project && cd ../demo-project && git init
node ../pixel-studio/scripts/init.mjs --examples
```

`init` links the toolkit and skills into the project, copies the channel files and the house rules
(`CLAUDE.md`), copies the five films into `films/why-arcade/` and decodes each film's audio mix. Run every
command below from `demo-project/`.

## Watch an example film on your own machine

The published films are on [whyarcade.com](https://whyarcade.com). To see the five examples from this repository
on your own machine, render them. They are `rubber-ducks` (46.5 s), `tunguska-1908` (47.7 s), `owl-head-270` (72 s),
`yugo-cheapest-car` (75 s) and `panda-gibbon` (50.4 s). Each folder holds the film's code, its research ledger
and its finished sound mix, so all three ways below are free and need no key or network.

**1. Instant: play it in the browser.** The preview draws the film live with its sound. It shows the
pixel art only; the on-screen words, the number and the brand mark are added by the final render.

```bash
node toolkits/pixel-space/preview/serve.mjs films/why-arcade/owl-head-270
# open the printed http://localhost:4173/... link; space plays, arrow keys step frames, shift+arrow jumps beats
```

**2. A few finished frames,** exactly as the final film shows them, words and number included (seconds):

```bash
node toolkits/pixel-space/tools/short-frames.mjs films/why-arcade/rubber-ducks --at 0,12.5,30.2 --out stills
open stills/sheet.png          # macOS; any image viewer elsewhere
```

**3. The full film as an MP4** (1080x1920, 60 fps, with sound). This draws every frame, so it takes a while:
rubber-ducks (2,790 frames) took 9 minutes on an Apple M2 Max with 10 workers, drawn from a fresh copy of
this repository on 5 December; it matched the published master to the eye, with small differences only where the
H.264 encoder treats dense detail differently. Budget longer on a smaller machine and for the 72-75 s films.

```bash
node toolkits/pixel-space/render/render.mjs films/why-arcade/rubber-ducks --no-remote
open films/why-arcade/rubber-ducks/out/film.mp4
```

Add `--jobs N` to set the number of worker processes (default: one per core, minus one) and
`--encoder vt` on a Mac for a faster hardware encode. Frames are cached in `out/.cache/` (about 3 GB per film),
so a second render is quick; delete that folder when you are done. A finished film is checked with
`node toolkits/pixel-space/tools/verify-mp4.mjs films/why-arcade/rubber-ducks`.

## What it can make

- **By default: lit 3D pixel art.** Vertical 60-second films where heroes and sets are 3D models shaded as pixel
  art (light, shadow, fog, bloom), with crisp words and a live number on top. That is the house style of every
  example and of the 107 films.
- **On request: flat 8-bit and 16-bit style.** The kit also holds 288 flat pixel-art assets (sprites, rooms,
  cities, vehicles, people, charts) and pixel transitions (dither dissolve, iris, whip, dive). Ask Claude for a
  flat retro look and it can build the film from those instead; the skills assume the lit 3D style unless you say so.
- **Slides.** `pixel-deck` builds 16:9 PowerPoint decks whose slides are pixel-art pictures of an idea, with
  editable text and the full explanation and sources in the speaker notes (study decks, lectures, talks).
  `show.mjs` turns any finished film into a PPTX or PDF, one slide per beat, and with `--clips` embeds each beat's
  video and sound in its slide.

The ready-made objects (a picture of every 2D asset, a list of the 3D models, the transitions): [`pixel-studio/KIT.md`](pixel-studio/KIT.md).

## Make your own film

Step by step, with every command: [`pixel-studio/FIRST-FILM.md`](pixel-studio/FIRST-FILM.md). In short, a new film needs more than the examples:

- **Claude Code**, with the `pixel-studio` plugin installed, started in your project folder. Install it straight
  from GitHub with `/plugin marketplace add djordjeivanovic11/cs2680-showtime`, then
  `/plugin install pixel-studio@showtime` (or, from a local clone, `/plugin marketplace add ./cs2680-showtime`). Then
  `/why-film <a "why" question>` runs one film through research, beat sheet, scenes, sound and render, loading
  the right skills at each stage, and stops for your review. The house rules it follows are in the project's
  `CLAUDE.md`.
- **An ElevenLabs API key** in `.env` (`ELEVENLABS_API_KEY=...`) for the narrator, the music and any sound
  effects. Every step prints a dry-run cost estimate and waits for your yes before it spends anything.
  - The narrator is "Annika", a voice from the ElevenLabs Voice Library (`voice_id` `j08RBkJwvXYv5AZ961JE`,
    model `eleven_v4`, fallback `eleven_multilingual_v2`), set in `channels/_persona/voices.json`. If your
    account rejects the id, add the voice to *My Voices* in ElevenLabs, or put any voice you prefer in that file.
  - Music uses the ElevenLabs music endpoint; check that your plan includes it.
  - The studio's paid sound-effect library is not in this repository, so a new film's effects are generated,
    which costs extra credits.
  - For scale: voice, music and render came to about $0.45 a film in the studio (voice logged, the rest
    estimated). Claude Code use, priced at API rates, was a median of $5.35 per film for the sessions tied to
    one film, or about $20 a film counting every session (`data/claude_usage_summary.json`).
- **A model.** The films were made mostly with Claude Opus 5.5 (about 70% of the sessions' messages; the two
  bundled agents are set to Sonnet 5.5), and the 90-run experiment used Opus 5.5 at high effort. Fable 5.2 was
  barely used and not tested on films, so I can't say whether it makes better ones. Use Opus 5.5 to match what
  was measured.
- **Your own review.** The examples were reviewed and revised by a person, frame by frame; expect to do the
  same. A new topic may also need new drawing assets (the `world-builder` skill adds them to the kit).
- **Your own brand.** By default every film carries the Why Arcade mark (the "?" with a square dot) and its
  type; run `init --channel <your-id>` and rewrite `channels/<your-id>/` (identity, format, brand) to make films
  under your own name.

## Reproduce the numbers

All commands run from the repository root. [`REPO.md`](REPO.md) gives
the command behind each number, the machine and software versions, and the five workloads.

```bash
python3 -I scripts/summarize.py              # data/*.csv -> data/summary.json (byte-identical to the committed one)
python3 -I eval/summarize_ablation.py        # 90 run logs + grades -> eval/ablation/RESULTS.md
python3 -I eval/analyze_runs.py              # what each run did (tool calls, skill loads, checks)
python3 -I eval/compare.py --grader model --pairs full:bare,full:alone,bare:alone,nohooks:full,nogates:full   # the pre-registered paired test with bootstrap CIs
uv run --no-project --with matplotlib==3.11.2 python -I eval/figures/make_figures.py   # figures -> figures/
```

Every figure ships with the CSV it plots, next to it. What cannot be re-run from this repository alone, and why:

- **The 107-film measurements** (`data/*.csv`) were harvested from the full studio catalogue and the private
  account store by `scripts/harvest.py`. The script and its outputs are here; re-running it needs the studio.
- **The blog's image figures** (film covers, frame grids) are cut from the studio's rendered films by
  `scripts/blog_figures.py`; the chart figures in the same script read only `data/`.
- **Re-running the 90 experiment runs** needs the studio tree at the frozen commit and Claude usage (about
  $158 API-equivalent). Every run's prompt, command, full event stream and output is saved in
  `eval/ablation/runs/`, so the grading and analysis above re-run from the logs.
- **The answer keys** for the held-out questions were kept outside the repository, away from the systems under
  test and the graders' inputs; `eval/heldout-questions.md` holds their SHA-256 commitments table.

## Left out on purpose

The paid sound-effect library, platform publishing and account code, cloud render credentials, business
strategy files and the studio's other films. None is needed to install the plugin, run the examples or
reproduce the analysis. `toolkits/pixel-space/render/remote.json` ships disabled.

## Contributing

Bug reports, new drawing assets, renderer fixes and clearer skills are welcome. Start with
[`CONTRIBUTING.md`](CONTRIBUTING.md) (setup, where things live, the rules a change must keep). The CI runs the plugin's
tests and re-runs the analysis on every pull request. Please report security problems privately
([`SECURITY.md`](SECURITY.md)), and follow the [code of conduct](CODE_OF_CONDUCT.md). Changes are listed in
[`CHANGELOG.md`](CHANGELOG.md); to cite the project, use [`CITATION.cff`](CITATION.cff).

## Licence

Code, skills and documents: Apache License 2.0 ([`LICENSE`](LICENSE)). Fonts (Jost, Instrument Sans, Geist Mono):
SIL Open Font License 1.1, licence files in `pixel-studio/fonts/`. Sources cited in the films' research ledgers
and the blog belong to their authors.
