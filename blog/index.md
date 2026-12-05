---
layout: post
title: "Showtime: ask a question, get a one-minute animated explainer"
subtitle: "A code-to-video tool where Claude Code writes the code that draws every frame."
course: "CS2680 Modern AI Systems: Agents and System Optimizations"
track: product
authors: "Djordje Ivanovic"
date: 2026-12-08
---

<img src="../poster/process/layers/11-composite-1080x1920.png" alt="A finished frame from the pistol-shrimp film: a lit pixel-art shrimp beside a glowing bubble, with the live number 1,170 in the top corner and the label 'bubble'." width="300">

*One finished frame, 31 seconds into the pistol-shrimp film ("why is this shrimp hotter than lava?"). The live
number reads 1,170 °C, how hot lava is when it leaves Kilauea (USGS). Seconds later it climbs to the film's
answer: the collapsing bubble reaches at least 4,700 °C (Lohse, Schmitz and Versluis, Nature, 2001).[^ledger]
The shrimp, the bubble, the light and the type were all drawn by code; there is no footage or generated image in
it.*

A hand-animated minute of explainer costs about $3,000 from a freelancer (price guides say $1,000 to $8,000) and
a median $9,680 from a studio, which takes six to nine weeks.[^hire] An AI video model makes one for $7.20 to $24 at
one take per clip. That is a floor, since a usable minute takes retries. The model also checks no facts, and
every shot looks a little different.[^cost]

Showtime takes a question, such as "why can owls turn their heads 270 degrees?", and gives back a one-minute
vertical animated explainer with a narrator, music and one exact number that has a written source. Claude Code
writes the code that draws every frame. Over about four weeks I built it and made 107 finished films with it, all
1080x1920 at 60 frames a second, with a median length of 69.6 seconds.[^cat] Five went out as Reels on Instagram
under @whyarcade. The films are at [whyarcade.com](https://whyarcade.com).

![Twelve film covers: owl, octopus, chameleon, zebra, giraffe, rubber ducks, Saturn, Neptune, move 37, Yugo,
roller coaster, Pisa, each labelled with its length in seconds.](figures/fig03_covers.png)

*Figure 1. Twelve of the 107 films, each its own world and hero (46.5 to 75.0 s). Data:
`figures/fig03_covers.csv`.*

A film is a folder of text files that Claude Code writes: a research ledger with the sources, a script, and scene
code. My renderer turns those files into frames, and a frame is a pure function of its time. Ask for second 31
twice and you get the same 360x640 picture, byte for byte (tested on one machine; limits below). So I can redraw
any single frame to check it, and change one beat without touching the others.

Getting Claude Code to draw a frame took less of my time than getting it to make films that differ. In my own
use (not a measured comparison), the films it wrote on its own drifted toward one shape, and a check I added late
found the same sign-off line spoken in 11 of them.[^auto] So most of my work went into the setup around the
model: method files, checks that run after every write, and a second Claude session that reviews each film.

A film costs $0.45 in paid inputs when it uses an ElevenLabs music take (the median film costs $0.28), plus my
fixed $100/month Claude plan, with nothing extra per film. This post covers what the setup does, what it costs,
and where it still fails.

## What exists, and what is missing

**Hire an animator.** Price guides give $1,000 to $8,000 for a freelance minute (I use $3,000 as typical). A
survey of studio quotes has a median of $9,680, with six to nine weeks per minute.[^hire] You get a good film made
for you, but not one a day at that price.

**AI video models** (Veo 3.1, Kling, Runway) cost $7.20 to $24 a minute at one take per clip.[^cost] A clip lasts
8 to 10 seconds, so a minute is about eight takes, and the hero and the world drift between them. Words on screen
are drawn as pixels and often come out misspelled.

**Stock-clip generators** (Fliki, Pictory, InVideo AI) are cheap: about $0.16 a minute for Fliki and $0.48 for
Pictory.[^cost] They cut stock footage and slides to a script, so they can't draw how a thing works.

**Code-video frameworks** (Remotion, Motion Canvas, HeyGen's HyperFrames) render video from code, frame by frame,
so the same code gives the same frames. You still write and draw every scene. HyperFrames is the closest thing to
Showtime: it ships skills that teach a coding agent to write HTML scenes, which a headless browser renders to an
MP4.[^rw3] Two research systems build on the same idea. Code2Video has a planner, a coder and a critic write Manim
code, and reports a 40% improvement over direct code generation on its knowledge-transfer metric.
TheoremExplainAgent writes Manim lectures over five minutes long.[^rw4] Both make horizontal lectures about
theorems or course material.

None of these routes writes down where the number came from. Table 1 sets them side by side. Showtime's row comes
from this post's measurements; every other cell comes from the vendors' documents or papers, collected in
`notes/related-work.md`.[^rw] I ran none of the other tools.

| | Sources for the claims | Redraw a frame exactly | Change one beat alone | Narration and music | Cost of one 60 s film |
|---|---|---|---|---|---|
| **Showtime** | a ledger per film; 102 of 107 on-screen numbers found in it (below) | yes, same machine (below) | yes (beat ids, segment cache) | yes | $0.45 + plan |
| HyperFrames + coding agent | whatever the agent looks up; no ledger step | yes (vendor's claim) | yes (code) | via HeyGen's paid models | free renderer + agent usage (not measured) |
| Remotion, Motion Canvas | none; you write the content | yes, by construction | yes (code) | you add it | free for individuals; your time |
| Code2Video, TheoremExplainAgent | the theorem or lecture; no outside source | yes in principle (Manim) | yes (code) | lecture narration, no music timing | API usage; horizontal lectures |
| Veo 3.1, Kling | no source step; words drawn as pixels | no | regenerate the clip | generated per clip | $7.20-24 per take |
| Fliki, InVideo AI | LLM script, no ledger | not stated | scene edit by text command (untested) | AI voice | $0.16 (up to $1.87) to $9.23 |

*Table 1. What each route offers for this task, from documents, not runs (Showtime's row excepted).*

The renderer isn't the new part. What I couldn't find in one place is the layer on top of it: skills that tell
the agent how to research, write and draw, a ledger that ties the number to a primary source, and checks that run
after every write. HyperFrames with a coding agent might get most of the way there. I haven't tested that, so I
don't claim Showtime beats it.

## How it works

![The Showtime pipeline in two bands: Claude Code writes the question, ledger, script and scene files; code then
plans the timing, draws 360x640 frames in worker threads, scales them up with vector text and encodes the
MP4.](figures/fig01_pipeline.png)

*Figure 2. The top band is what Claude Code writes; the bottom band is code only. Data:
`figures/fig01_pipeline.csv`.*

### One film, step by step

Follow the pistol-shrimp film through it. Claude Code writes steps 1 to 4 as text files in the film's folder, `films/why-arcade/<slug>/` in the studio repository (not included).

1. **Question.** "Why is this shrimp hotter than lava?"
2. **Research.** Claude reads the sources and writes `research/ledger.md`, one row per claim, with the source
   and the text it relies on. The shrimp's number is row L1:

   > **L1** · the bubble reaches at least 5,000 K at the point of collapse (shown as "at least 4,700 °C") ·
   > Lohse, Schmitz and Versluis, "Snapping shrimp make flashing bubbles", *Nature* 413, 477-478 (2001)

   The 107 films have at least 1,041 ledger rows between them.[^ledgerrows]
3. **Script.** `short.js` lists the beats. A beat is one unit of the script, a few bars of music long, with its
   on-screen words (the plate) and one spoken line. The median film has 12.[^cat] This is the shrimp's fifth:

   ```js
   { id: "b5", beats: 12, plate: ["bubble"],
     say: "The bubble swells, then the sea crushes it. That bang is the bubble, not the claw." }
   ```

   The script also sets the meter, the live number in the corner that runs up to the answer. Here it starts at
   1,170 under the label "lava, °c" and climbs to 4,700.[^ledger]
4. **Scenes in code.** JavaScript that calls the drawing kit. Trimmed from `scenes/s05-bubble.js`:

   ```js
   reefShot(g, t, { camera: swellCam(t), objects: [shrimp(slowPose(t)), ...fx.objects],
                    spheres: fx.spheres, rays: 0.2 });
   ```

   `t` is the time in seconds. The same `t` always draws the same picture.
5. **Sound.** ElevenLabs reads the spoken lines, in one voice (Annika) for every film. Music is an ElevenLabs take
   in 45 of the 107 films; the rest, the shrimp among them, use music composed in code or library cues. A mixer
   ducks the music under the voice.[^credits]
6. **Render.** My renderer draws the frames and ffmpeg encodes the final MP4, which I call the master.
7. **Checks.** Six check scripts scan the files (`tells.py` runs twice, on the on-screen words and on the spoken
   lines). A second Claude session reviews the film, and I watch before anything is posted.

Timing comes from the script. A planner turns `short.js` into `audio/timing.json`, and 103 of the 107 masters
land within 0.1 seconds of the planned length (median gap 0.033 s). The four outliers are older masters rendered
before their scripts were re-planned.[^plan]

### The agent side: skills, hooks, checks, reviewers

Nothing in a single prompt stops eleven films from ending on the same spoken line. The setup tries to, with rules
the agent loads before it writes and checks that run after. It has four parts, plus me.

- **Skills.** 31 skill folders I designed, each a method file for one part of the job: research, the script's
  words, attention in the first three seconds, how the narrator talks, world-building, sound, platform
  rules.[^skills] Claude Code keeps each skill's name and one-line description in context and loads the full file
  when a stage needs it. A typical rule, from the attention skill: a question is open by 3 seconds.
- **Hooks.** Claude Code runs a shell command at named events (a session starts, a subagent starts, a file is
  written) and puts its output into the model's context. When Claude saves a film's `short.js`, a hook runs the
  word and character checks and shows their warnings, and Claude fixes them before going on. There are 35 hook
  entries.[^arch4]
- **Checks.** Free local scripts: the script plan, the determinism rules, words that sound machine-written,
  platform policy, and two newer ones for creativity and the narrator's character.[^gates]
- **Fresh reviewers.** A second Claude session, started without the chat history, looks at the frames and writes
  a numbered fix list. That step found the four wrong numbers described below.
- **Me.** I see the cost estimate for every batch before money is spent, and I approve every post.

### The code side: how one frame gets drawn

![How one frame is made, in seven stages: depth, surface normals, flat colour, light in three shades, shine fog
and outline, rays bloom and grade, then the 3x upscale with vector text.](figures/fig02_one_frame.png)

*Figure 3. Pistol-shrimp at t = 31 s (frame 1,860), the renderer's own layer images; the last panel is the
1080x1920 output. Data: `figures/fig02_one_frame.csv`.*

Figure 3 takes the frame from the top of this post apart. The renderer is plain JavaScript. Scene code paints into
a framebuffer, a 360x640 grid of colours in memory, inside Node worker threads.

Panel 1 is depth: how far each pixel is from the camera. `kit/sdf.js` gets it from signed distance fields,
functions that say, for any point, how far it is from a shape's surface. That is where the shrimp's 3D body comes
from. Panel 2 is the angle of the surface at each pixel (the normals), and panel 3 is flat colour with no light.
`kit/lit.js` then lights it with a key light and ambient light, rounded to three shades with a regular dot
pattern where two shades meet (ordered dither). That is panel 4. Rim light, shine, glow, fog and outline come in
panel 5; rays, bloom and the colour grade in panel 6.

The last panel is the frame scaled up three times to 1080x1920 with `@napi-rs/canvas`. The words and the live
number are drawn on top at full size, so they stay sharp. ffmpeg encodes the result.[^arch1] A headless browser
is used only for the preview scrubber.

For a frame to be a pure function of its time, film code may not read the clock or call `Math.random`.
Randomness is seeded, and scenes are tied to beat names, not raw seconds. A lint script checks this.[^gates] The
same rule lets the render be cached by segment. Each segment's cache key hashes the engine, the kit, the film's
files and its timing, so editing one scene re-renders only that scene's segments.[^arch6]

### What comes out

![Twenty mid-film frames: three GTA films, a card shuffle, rain smell, printing money, Tunguska, Napoleon, the
planets, Venus, Earth's speed, a plane, a seatbelt, a ship, a chatbot, a beetle, a woodpecker, a sneeze, people
measured in the morning, and a fire on a frozen lake.](figures/fig04_frames.png)

*Figure 4. Frames from 20 films, 17 to 47 s in: a court report from the GTA VI leak, a deck of cards stacked past
the Moon, Napoleon against a ruler, a seatbelt's locking wheel. The keyframe tool wrote them during production, so
a few may predate the final master. Data: `figures/fig04_frames.csv` (film, file, time).*

## How I evaluated it

I measured Showtime on its own output: the 107 finished films and the 112 scripts behind them. For each I pulled
what was logged when it was made (render reports, ElevenLabs credit reports, Claude Code session logs), re-ran the
free checks on 3 December,[^gates] and added one read of Instagram's numbers for the five posted Reels.[^ig] That
part is a systems description plus a measurement study. Competitors are compared by published prices read on 3
December, not paid runs.

On 3 and 4 December I also ran one controlled comparison: 90 fresh Claude Code sessions writing scripts for six
questions none of the films had touched, under five setups. It is the only part of this post with held-out
inputs and a control, and its grading has a large caveat (a model, not people). It is described under "Does
the setup beat a plain agent?" below.[^abl]

The numbers come from four nested sets, and each result below names its set. 112 film folders have a script; 107
of those have a finished MP4; 102 have Claude Code sessions charged to them; 85 went through the overnight review
of 14 November.

- **Workload:** the 107 films and 112 scripts already made. The setup was tuned on these films, so they describe
  the system and are not a held-out test.
- **Baselines:** hand animation, AI video models, stock-clip generators and code frameworks, by their published
  prices and documented limits (Table 1, Figure 5). Every one is an estimate; Showtime's row mixes logged credits
  with estimated compute. None of them was run on my questions, and the by-hand workflow was not timed (see
  Limitations); the one baseline run on the held-out questions is plain Claude Code ("Alone").
- **Metrics:** dollars per film (voice, music, render, and Claude usage as context), time per film (agent minutes,
  wall clock, render minutes split into drawing and encoding), whether the content is right (reviewer fix items,
  a number-to-ledger string check), check results, determinism (frame hashes), and Instagram skip rate, watch time
  and shares.
- **Protocol:** every number comes from a file or a command listed in Sources, and the figure script writes each
  figure's data as a CSV next to it. Per-film numbers are medians with quartiles over all films that have the
  data, not one run.
- **Controlled comparison:** 6 held-out questions x 5 setups x 3 trials = 90 runs, same model
  (`claude-opus-5-5`, effort high), same frozen prompt and frozen repo commit, run order shuffled with a fixed
  seed, each run isolated and checked for leaks. The test, its primary metric and its pass rule were written
  down before the first run.[^abl]

## Results

Cost first, then the results that matter more: is the content right, and did anyone watch. Last, the one
controlled comparison: does the setup beat a plain agent on new questions?

### What a film costs

**$0.45 per film in paid inputs for a film with an ElevenLabs music take (median $0.28), plus my fixed $100/month
Claude plan, with nothing extra per film.**[^cost]

![Cost of one 60-second video by route, on a log scale.](figures/fig05_cost_per_video.png)

*Figure 5. Log scale; bar = central value, line = low to high. Showtime's bar is logged voice credits plus
estimated music (dry-run ceiling) and render compute; every other route is an estimate from published prices. Data:
`figures/fig05_cost_per_video.csv`, from `data/cost_per_video.csv`.*

| Part | Typical per film | Where it comes from |
|---|---|---|
| Narration (ElevenLabs) | $0.07 | logged: median 379 credits over 107 films, at the list price per credit |
| Music (ElevenLabs) | $0 to $0.19 | estimated: 0 for films with code-composed music; up to the median 1,042-credit dry-run ceiling for the 45 that used a take, because the API reported only some music credits |
| Render compute | $0.20 ($0.15 to $0.53) | estimated: CPU time of the 3 films rendered from scratch (2.43 to 8.47 core-hours; owl-head-270 is 3.12) priced at cloud VM rates, good to about a factor of two because a laptop core isn't a cloud vCPU |
| Claude Code | $0 extra | the $100/month Max plan I already pay, a fixed cost[^plan100] |

That is less than one AI-video take for one minute ($7.20, itself a floor). A single typical freelance minute
($3,000) would pay these inputs for thousands of films.[^cost]

Over the 107 films, 62 used no ElevenLabs music, so the median film came to $0.28 (quartiles $0.26 to $0.46). The
most expensive came to $1.25.[^paid]

![Showtime's paid inputs for each of the 107 films, sorted, stacked into narration, music and render.](figures/fig06_paid_inputs.png)

*Figure 6. Sorted; each bar stacks narration (logged), music (dry-run ceiling, 0 without an ElevenLabs take) and
render CPU. The Claude plan is not included. Data: `figures/fig06_paid_inputs.csv`.*

#### Context: how hard the plan was used (not money paid)

This was not billed; it shows how hard the fixed plan was used, priced as if the same tokens went through
Anthropic's API. Over the film window, 12 to 30 November, that comes to $2,295.10, a lower bound because work
outside this repo folder isn't logged. The median film had $5.35 of it charged directly to it, over the 102 films
with sessions.[^claude]

![Claude Code usage per film, sorted, on a log scale.](figures/fig08_claude_cost_per_film.png)

*Figure 7. API-equivalent usage charged directly to each of 102 films. Sorted, log scale; dashed line = all-in
average (see note).[^claude] Not money paid. Data: `figures/fig08_claude_cost_per_film.csv`.*

The gimli-glider film, the one made with every check in place, used the most: $148. My guess is the rewriting,
since every failed check sends the script back for another round, but one film can't show a trend.[^usage]

### Is the content right?

Fresh reviewers caught four wrong or badly sourced numbers in finished films. A meter read "flips 2,400", which
isn't in the coin-flip ledger. A bombardier-beetle number rested on a news article instead of a primary source. A
cited page for the Pisa tower was off by one. Another film had a wrong height label.[^faults]

Each film promises one exact number with a written source, so this measurement matters most, and my evidence for
it is one night of reviews and a string search.

The overnight review of 14 November covered 85 films and wrote numbered fix lists for 49 of them: 277 items in
all. A keyword script sorts them. 46 items in 31 films are about the meter or the live number, 38 in 30 films
about a plate or label, 12 about an empty or unreadable shot. 174 match no category at all.

Eight items, in 8 films, matched "claim vs source", and I read those by hand. Four were the number faults above,
one was a wrong general claim about sharks, and three were layout.[^faults]

![Reviewer fix items by category over 49 reviewed films, and how many films' on-screen numbers appear in their
ledgers.](figures/fig12_content_checks.png)

*Figure 8. (a) Fix items from the overnight review, by keyword category. (b) The on-screen number at the meter's
payoff, searched as a string in the film's ledger. Data: `figures/fig12_content_checks.csv`,
`data/review_faults.csv`, `data/number_ledger.csv`.*

The second check is a string search. `scripts/number_ledger.py` takes the number on the plate where each film's
meter lands and looks for it in that film's ledger. For 102 of the 107 films, it is there. For the other 5 the
script couldn't pick a number, because their payoff plate is words, like "about two pennies". No film's number was
missing from its ledger.

The check is weak in two ways. 40 of the 102 are one- or two-digit numbers that would match almost any ledger (all
62 longer numbers match too). And a match only says the string is in the file, not that the source supports it.
It also skips meter labels, which is where the coin-flip fault was.[^nl]

The reviewers were too generous. Of the 85 films, the reviewer marked 26 "ready for me to watch" (its label was
"ready for the owner", its label for ready to ship), but only 11 of those 26 had no open items on the reviewer's own fix list. So 42% of the
"ready" verdicts held up. None of the verdicts covered sound, because the reviewer can't hear.[^rev]

### What people watched

All 7 shares went to the two films built as a story with stakes: 6 for the Yugo, 1 for the GTA 6 hotel leak. The
owl film, about a fact most people already know, got none.[^ig][^hist]

The five Reels had 10,156 views between them, from 8,867 accounts reached; the Yugo had the most, 2,293. Between
25.5% and 33.9% of viewers swiped away in the first three seconds. People watched a median 36% of each film
(32% to 48%, or 21 to 35 seconds a view), about a third.[^ig] The film about the name "grand theft auto" had the
fewest views and the highest skip rate, and the one about GTA's cops had the shortest watch.[^hist]

Read these numbers with two things in mind. Four of the five went up within 17 minutes of each other on 16
November, on an account Meta had restricted the day before, and the account had 8 followers on 17
November.[^hist][^follow] There is also only one read: a later re-read on 3 December failed on account permissions.

![Instagram: views, skip rate and average watch for the five posted Reels.](figures/fig14_instagram.png)

*Figure 9. One read on 17 Nov, 6 to 29 hours after posting. Data: `figures/fig14_instagram.csv`.*

### What the checks find

Not one of the 112 scripts passes every check at once, mostly because two checks arrived on 19 November, after
almost every film was made.[^gates] Re-running today's rules on older films counts them as failing rules they
never saw.

| Check | Clean (of 112) | What fails |
|---|---|---|
| Script plan (`beatsheet.mjs --check`) | 112 | nothing |
| On-screen words (`tells.py`) | 112 | nothing |
| Determinism lint | 108 | raw-second cues in 3 films, a `Date.now` in one render helper |
| Spoken lines (`tells.py`) | 58 | 51 with warnings (mostly short, even sentences), 3 with errors |
| Platform policy | 12 | 100 flagged for review (90 on the music-rights question), 0 blocks |
| Creativity | 1 | 101 have no declared choices; 10 skipped |
| Character | 1 | 101 flagged (90 warnings, 11 errors), mostly no stated take or reaction; 10 skipped |

*Table 2. The free checks re-run on 3 Dec over the 112 folders with a script (5 have no finished MP4). The same
counts as a chart: `figures/fig13_gates.png`.*

The one film written with the new checks in place, gimli-glider, passes both. It fails the older spoken-line check
with two errors.[^gimli]

### How long a film takes

The session logs give a lower bound on the agent's time. Over the 102 films with sessions charged to them, the
median film had 42 minutes of agent activity (quartiles 3 to 84) spread over 3.1 hours from first to last event
(quartiles 1.0 to 15.4 hours, nights included).[^sess] Parallel subagents add up in the agent minutes, so that is
agent time, not clock time.

I typed very little: 177 prompts across all main sessions from 12 to 30 November, fewer than two per finished
film. Most films were made by batch sessions that worked on many at once.[^sess] My watching and judging isn't
logged at all.

![Agent minutes and wall-clock span per film, on a log scale.](figures/fig10_session_time.png)

*Figure 10. Log scale. Agent minutes count gaps of 5 minutes or less between events; wall clock runs from the
first to the last event. Data: `figures/fig10_session_time.csv`.*

Three films were rendered fully from scratch, with three worker threads. Drawing the frames took 51 minutes to
about 3 hours; with encoding and setup, the whole run took 67.5 to 194.5 minutes. Drawing was 93% and 97% of
two of those runs.[^render]

The other 101 masters were encoded from frames already in the cache, or drawn on remote machines. Their median
encode took 4.0 minutes and the median whole run 24.5.[^render] Those reports carry no drawing time, so the split
between drawing and encoding rests on three films.

![Render time: (a) three films rendered from scratch, split into drawing, encoding and other; (b) encode and whole
run for 101 masters made from cached frames.](figures/fig11_render_time.png)

*Figure 11. (a) The three films rendered from scratch. rain-smell is the odd one: drawing was 36% of its 143
minutes, and the renderer's timers lump the other 90 (loading, planning, waiting for a slot) together. (b) The 101
masters made from cached frames. Not shown: face-mites (a remux note, no timers), starlings and venus-hotter
(partial re-renders). Data: `figures/fig11_render_time_cold.csv`, `fig11_render_time_warm.csv`,
`fig11_render_time_other.csv`.*

### Does the frame rule hold?

On five films I drew 20 sampled frames each in the Node main thread and again in a fresh worker thread, in reverse
order, and hashed the 360x640 picture before upscaling and text. All 100 pairs had identical hashes.[^det] That is
the controlled result: one machine, one Node version (v20.19.4), five films. Five older reports add 25 more matching
frames, 125 matching pairs in all.[^det] The test doesn't
cover the 1080x1920 composite with text, the encoded MP4, or a second machine.

The browser preview matched the renderer on 20 of 20 frames for four films. On octopus-hearts it differed on 11
of 20. Masters aren't made in the preview, so the published films aren't affected, but the scrubber can show a
frame the render won't produce. I haven't found which kit call diverges.

### Does the setup beat a plain agent?

**No, not on the held-out questions. With the setup in place, scripts got no more of their numbers right than
without it. A plain Claude session in an empty folder had the fewest numeric errors (a gap within the noise) and
wrote the scripts a model judge called clearer, for a tenth of the cost. The repo setups' scripts were the ones
the judge would rather watch. All grading here is by a model, not by people.**[^abl]

The films above were made with the setup and tuned on along the way, so they can't say what the setup adds. For
that I ran a controlled comparison on 3 and 4 December. Six questions that no film had touched (why fingers
wrinkle in water, why we hiccup, why a boomerang comes back, why spiders don't stick to their webs, why onions
make you cry, why traffic jams appear from nowhere) went to five setups, three times each: 90 runs. Every run was a
fresh Claude Code session (`claude-opus-5-5`, effort high). The four repo setups got one prompt: write the
research ledger, a brief and the beat sheet (plates and spoken lines) for a film answering the question, and stop
there. Alone got a self-contained prompt with the format's rules written out, including that every number must
come from a primary source, and returned the script and its sources as JSON. Nothing was rendered.

| Setup | What the session had |
|---|---|
| Full | the repo as built: skills, hooks that inject them and run the checks after every edit, the checks |
| No hooks | Full without the hooks: the skills on disk, nothing injected, no check after an edit |
| No gates | Full with the check scripts deleted and their calls cut from the hooks (the skills still name them) |
| Bare | the drawing toolkit and one example film; every skill, hook and check removed |
| Alone | the same model in an empty folder, with web search, asked for the script as JSON |

Each run had its own git worktree at one frozen commit, and the order was shuffled once with a fixed seed. Each
run's start-up record was checked for anything that shouldn't be there. The first pilot run failed that check:
`--safe-mode` still loaded one of my own CLI plugins. I threw it out, turned the plugins off for every session, and
all 90 runs then passed. No Bare or Alone run loaded a skill or ran a check.[^abl]

**How it was graded.** Each script was split into its claims on a blind sheet that hides the setup. A
fresh-context Claude session (the same model) then marked every claim against an answer key, with web search to
open the primary sources. The keys did not exist before the runs
started, although my plan said they should. A separate session drafted them from primary sources without seeing
any output, and they were hashed before any grading. I have yet to check them. The test was written down before
the first run: the primary metric is numbers wrong in value, unit or thing counted, per script; a paired
difference per question; a bootstrap 95% interval over the six questions; and a floor rule. If both setups average
under 0.5 such errors a script, the comparison is "untestable on this set" and no one wins.[^abl]

| Per script (mean over 18) | Full | No hooks | No gates | Bare | Alone |
|---|---|---|---|---|---|
| Cost (API-equivalent) | $2.20 | $2.38 | $2.15 | $1.87 | $0.19 |
| Wall-clock minutes (median) | 6.8 | 7.8 | 7.5 | 7.2 | 1.1 |
| Beats | 17.3 | 16.6 | 17.2 | 12.7 | 9.6 |
| Numeric claims | 5.1 | 4.3 | 4.7 | 4.0 | 5.7 |
| Numbers wrong in value, unit or thing counted (primary) | 0.11 | 0.11 | 0.22 | 0.11 | 0.11 |
| Numbers no source supports | 1.06 | 0.94 | 1.28 | 0.83 | 0.56 |
| All numeric errors (wrong, overstated or unsupported) | 1.44 | 1.17 | 1.67 | 1.22 | 0.83 |
| Share of numeric claims with an error | 28% | 27% | 35% | 31% | 15% |
| Machine-writing tells (`tells.py` errors) | 3.6 | 2.9 | 2.8 | 2.2 | 1.3 |

*Table 3. 90 runs on six held-out questions, three per question and setup. Fact-checking by a model, not people.
Data: `eval/ablation/RESULTS.md`, from `eval/ablation/scores/`.*

![Model-graded numeric errors per script for the five setups.](figures/p1m_errors_model_graded.png)

*Figure 12. Numbers per script that the model fact-checker marked wrong (black) or found no primary source for
(hatched); circles are single scripts. Model-graded, not people. Data: `blog/figures/p1m_errors_model_graded.csv`.*

What the pre-registered test says, claim by claim:

- **C1, Full makes fewer wrong numbers than Bare: untestable (floor).** Twelve numbers in all 90 scripts were wrong in
  value, unit or thing counted: two per 18 scripts in every setup except No gates, which had four. With so few,
  nothing can separate the setups. The secondary metric, unsupported numbers, has its interval crossing zero for every pair
  (Full minus Bare +0.22 a script, 95% CI -0.33 to +0.89).
- **C2, each layer earns its place: not supported.** No hooks made fewer numeric errors than Full (1.17 against
  1.44). No gates made the most (1.67), but with an interval that touches zero.
- **C3, Full beats the strongest alternative (here, only plain Claude): not supported, and the point estimate
  goes the other way.** Alone had the fewest numeric errors per script (0.83) and the lowest error share (15%).
  An exploratory test, not pre-registered, puts the error-share gap at Full +9.4 points, 95% CI -6.0 to +23.9.
  The other tools in my plan (a Gemini session, video generators) were not run.
- **C4, a blind reader prefers Full's script over Bare's at least 65% of the time: not supported.** A model judge
  saw each pair in both orders, and a win counts only when the same script wins both times. It split Full and Bare
  7 to 7, with 4 pairs undecided. The ten human readers haven't been run.

![The judge's preference between pairs of setups.](figures/p3_pairwise.png)

*Figure 13. "Which script would you rather watch?": share of 18 pairs per comparison, a model judge (the same
model) shown each pair in both orders. Data: `blog/figures/p3_pairwise.csv`.*

The judge preferred the repo setups to Alone almost every time: Full won 16 of 18 pairs (2 split) and Bare won 16
(1 lost, 1 split). On clarity it went the other way: Alone's script was clearer than Full's in 18 of 18 pairs and
than Bare's in 15 of 18, and Bare's was clearer than Full's in 14. On "whose numbers do you trust", Full beat Bare
8 to 4 and Alone 7 to 5, with 6 split each time. So, by this one judge, the setup buys a script it would rather
watch, longer (17 beats against 10), at the cost of clarity.[^abl]

One level deeper, the setups did different work. A Full run used 38 tool calls and ran its own checks in every
run, but loaded a skill through the Skill tool in only 9 of 18. Bare searched the web twice as often (14 searches
and fetches against 7) and listed the most sources. The wrong rows look alike across setups. Full, Bare and No gates
all took a "20 km/h backwards" jam speed from one traffic experiment (Tadaki, 2013) and gave it to another
(Sugiyama, 2008). Many of the repo setups' wrong rows are a joke or closing line stating a proposed
hypothesis as fact, such as "every hic, you're a tadpole". That is my reading of the grader's notes, not a counted
category. The narrator's skills ask for wit and a take on every fact, which invites that kind of line.[^abl]

![Tool calls per run by kind, for each setup.](figures/p6_process_by_arm.png)

*Figure 14. Mean tool calls per run, by kind. Data: `blog/figures/p6_process_by_arm.csv`, from the runs' saved
streams.*

### Where Showtime did worse

| Where | What I found |
|---|---|
| Price | Fliki is cheaper: $0.16 a video at a plan's full allowance, $1.87 if its 180 minutes are yearly. Pictory ($0.48) costs about the same as Showtime's $0.45. Showtime beats AI video and hiring by far.[^cost] |
| Audience | A median 36% of each film watched, and 7 shares in all.[^ig] |
| Speed | 67.5 to 194.5 minutes for a whole render from scratch; stock tools return a video in minutes.[^render] |
| Checks | 0 of 112 scripts pass every check, and the one film made under all of them used the most Claude usage.[^gates] |
| Reviewers | 11 of 26 "ready" verdicts held up.[^rev] |
| Preview | 1 film in 5 differs between preview and renderer.[^det] |
| Range | Only lit pixel art and simple 3D. |
| Against a plain agent | On six new questions, plain Claude in an empty folder had fewer numeric errors per script (0.83 against Full's 1.44; the gap is within the noise) at a tenth of the cost ($0.19 against $2.20 a run), and a model judge found its script clearer than Full's in 18 of 18 pairs. Model-graded.[^abl] |
| Its own rules | Full's scripts carried the most machine-writing tells of any setup (3.6 errors from `tells.py` against 1.3 for plain Claude), although that scanner is one of Full's own checks.[^abl] |
| Each layer | Removing the hooks did not raise errors (1.17 numeric errors a script against Full's 1.44).[^abl] |

## Limitations and threats to validity

**I graded my own system.** The checks are my rules, the reviewers are the same model family that wrote the
films, and I decided which films counted as finished. The 107 films are the ones the skills were developed on, so
they are a development set, not a test set. And the checks were re-run with rules added after most films were
made, so Table 2 mostly measures films made before the rule.[^gates] Nothing ran head to head with another product (the only control is plain Claude, below),
and a price list can miss a tool's real cost per usable video in either direction (retries, unused allowance,
sales). The AI-video "one take" figure is a floor no one reaches.[^cost]

**The two baselines the course asks for.** The product track asks for the strongest existing system run on my
own tasks, and the by-hand workflow timed before the tool changed it. I did neither in full. The other tools (AI
video models, explainer generators, a freelance animator or studio) are compared by their published prices and
documented limits, not run on my six held-out questions; the only system run on those questions is plain Claude
Code in an empty folder ("Alone"), a frontier model given the same input. And I never timed making a film by hand:
the 125% tier planned one hand-made film, and I did not make it. So every comparison with hand work rests on
published rates, and this post does not measure whether Showtime is faster than doing the job by hand.

**The controlled comparison.** Every grade in it comes from a model, the same family as the systems it grades,
and so does the preference judge. People have graded nothing yet: the blank sheets for two human fact-checkers
(a third of the scripts double-graded) and ten blind readers are ready in `eval/`, but empty. The answer keys were
model-drafted after the runs began, against my own plan, and I have not checked them. A second, independent
model session checked them against the sources: it found no wrong numbers, but five "common wrong answer" entries
that could mark a correct statement wrong. By the grader's notes, only one graded script is touched (two rows in a No hooks script
giving 23,000 years for a mammoth-tusk boomerang now dated to about 40,000). Dropping those rows would push wrong
values further under the floor and change no conclusion. Six questions give a wide
interval, and the primary metric hit its floor, so the test could not have found a difference in wrong numbers.
The prompts differ: Alone's spells out the format's rules, including primary sources, while the repo setups'
prompt leaves those to the repo. That is fair to the product as people would use it, but it means "Alone" is plain
Claude with a good prompt, not with none. One model at one effort level, beat sheets only (no frames, no sound).
The No gates setup leaks: its skills still name the deleted checks.[^abl]

**What I barely measured.** Content correctness rests on a string match and a keyword script over one night's
reviews; neither says how often a film states a wrong fact.[^nl][^faults] Nobody listened to the sound in that
review, person or model.[^rev] Music spend is a range, because the ElevenLabs API reported
credits for only some takes.[^credits] The drawing-versus-encoding split rests on three films. The Claude costs
are API equivalents that miss sessions outside this repo folder, including the cloud render machines and the
separate coding agent that set them up; the time figures have the same gap.[^claude]

**How far it generalizes.** The determinism test is main thread against worker on one machine and one Node
version. Masters were partly drawn on remote 64-core machines and merged through the segment cache, and 8 render
reports name Node v24.6.0 against 95 on v20.19.4. So frame identity across machines and versions, which the cache
depends on, is untested.[^det][^render][^d053] The render reports don't name the machine; my analysis ran on an
Apple M2 Max.[^env] The skills are written for one channel, and I haven't tried the setup on a second.
The audience sample is five Reels I picked, read once, 6 to 29 hours after posting, and the restriction and the
17-minute burst described above are mixed into every number.[^hist]

## Which goal I reached, and what changed

I reached the 75% tier, with one large gap: its 54 blind-graded runs were graded by a model, not by people. The
system description, the demo and the measurements on existing films are done, and the comparison ran with its
interval. Of the 100% tier I did the two middle setups and a cheap number check.

Showtime is the project I proposed on 28 October; I did not switch. What I built is the pipeline above and 107
films.

Before the runs I wrote goal tiers. Their runs compare setups on the same questions: full
(Showtime as built), bare (the toolkit and one example film, with the method files removed) and alone (the same
model in an empty folder).

| Tier | What it asked for | Done? |
|---|---|---|
| 75% | Demo and numbers on existing films, plus 54 blind-graded runs of three setups, with a confidence interval | Yes, but graded blind by a model; people's grades pending |
| 100% | Twelve questions (108 runs), more setups and baselines, a second grader, a number-to-ledger script | Partly: the No hooks and No gates setups (36 more runs) and a cheap number-to-ledger check; not twelve questions, the other tools or a second grader |
| 125% | Also Veo 3.1, a muted recall test, and how local an edit stays | No |

*The 125% tier also named a Gemini baseline, a hand-made film and hashed answer keys; none was run, except that the held-out answer keys were hashed (`eval/heldout-questions.md`).*

On 3 December I first re-scoped to a systems description plus a measurement study without the paid runs, and
did what the existing data allowed for free:

- a cost breakdown for all 107 films, and the Claude usage split by day and by film (Figures 5-7, with the
  by-day and by-date charts in `figures/fig07_claude_cost_by_day.png` and `figures/fig09_usage_vs_date.png`);
- time per film from the session logs (Figure 10);
- the reviewers' fix items counted by category, and a number-to-ledger string check, the cheap version of the
  script in the 100% tier (Figure 8);
- all seven checks re-run over 112 scripts (Table 2);
- the determinism probe on five films, with the browser preview (above);
- the one Instagram read (Figure 9).

Then I changed my mind and ran the comparison on 3 and 4 December on my Claude plan: a pilot, the 54 main runs
and 36 for the middle setups, all 90 graded by the model fact-checker and judged pairwise (Table 3, Figures
12-14).[^abl] The keys were not written before the runs as the plan said; that and the model grading are the two
deviations from the plan.

The write-up changed too. Its first framing treated the project as a test of whether the setup makes the number
on screen come out right. I dropped it while the runs looked unaffordable. Now that they ran, their answer (no
measurable difference in wrong numbers; plain Claude no worse) is a reason to keep the post about the tool and
what it costs rather than about that claim.

## Links, demo and how to reproduce

- **Repository:** [github.com/djordjeivanovic11/cs2680-showtime](https://github.com/djordjeivanovic11/cs2680-showtime)
- **Films:** [whyarcade.com](https://whyarcade.com), which links to the Instagram profile,
  [@whyarcade](https://www.instagram.com/whyarcade/).
- **Walk-through video:** [DEMO VIDEO URL]
- **Reproduce:** the repository's README installs the plugin and runs the five example films (a fresh clone
  passed `npm ci`, 365 tests and the determinism check on 5 December). `REPO.md` gives the
  command behind each number, the machine and software versions, and the workloads. From the repo root:

```bash
python3 -I scripts/summarize.py             # data/*.csv -> data/summary.json
python3 -I eval/summarize_ablation.py       # 90 run logs + grades -> eval/ablation/RESULTS.md
python3 -I eval/compare.py --grader model   # the pre-registered paired test
uv run --no-project --with matplotlib==3.11.2 python -I eval/figures/make_figures.py
```

Every figure ships next to the CSV it plots. The catalogue measurements and the blog's image figures were
harvested from the full studio (`scripts/harvest.py`, `scripts/blog_figures.py`); the scripts and their outputs
are in the repository, but re-running them needs the studio's films, which are not public.

## How I used AI

**What I delegated.** Claude Code wrote most of the code and the first drafts of the text: the renderer, the
drawing kit, every film's research ledger, script and scene code, the skill files, the checks and hooks, the
figure scripts, and first drafts of this post and the poster. A second Claude session reviewed each film.
ElevenLabs made the narrator's voice and some of the music. A separate coding agent set up the cloud render
machines.[^d053] In the controlled comparison, Claude sessions did the runs, drafted the answer keys, fact-checked
every script and judged the pairs; the test and its pass rule were written down before the first run.[^abl]

**What I did myself.** I designed the setup: which skills exist and what each one is for, when the hooks fire,
and which checks a film has to pass. I set the quality bar and made the rules, mostly as feedback after watching a
film (for example, a spoken line shared with another film counts as an error), and Claude wrote them into the
skills.[^d066] I watched films, deleted the weak ones and approved every post.

**Where it helped.** About 85 of the 107 films were finished in three days on a render pool.[^hist] I couldn't
have written that much scene code, research and checking by hand in a semester.

**Where it misled me, and how I caught it.**

- **Dull films it called done.** My very first film, on why ice floats, was a dull topic drawn in programmer-art
  pixels, and I deleted it. Later, a rebuilt blind-spot film turned into a test card with instructions, and I
  deleted that too.[^hist] I also threw out an illustrated look for an earlier film because it looked horrible,
  and switched to lit pixel art.[^d039] I caught all of these by watching the renders.
- **Wrong bodies.** Hands bent the wrong way, a thumb passed straight through a coin in the coin-flip film, a
  chameleon didn't read as a chameleon, and an elephant's ear passed behind its front leg. I found these by
  stepping through frames, and the fix became a release rule: reference photos for every creature and a
  frame-by-frame check of every hand shot.[^anat]
- **Wrong numbers in finished films.** The four number faults above got past the writing session. The reviewer
  sessions caught them, not me. I checked each fix against its source.[^faults]
- **Generous reviewers.** The reviewer's "ready" verdicts were too generous (11 of 26 held up, none covered
  sound). I only saw it when I counted the fix lists against the verdicts for this post.[^rev]
- **Checks that can't see an audience.** Three GTA VI films and the Yugo passed every check in place at the time,
  and I posted them within 17 minutes on 16 November to catch the game's launch. The two built on fan trivia, the
  name and the cop bug, did worst.[^hist] The checks look only at the film, not at whether strangers will care.
  The Instagram numbers showed me that.
- **A framing that claimed too much.** Claude's first draft of this post and the poster was built around a
  research question I never tested, phrased like a lab result. Reading it back, I saw it claimed more than my data
  could carry, so I had Claude redo both around what the tool is and what I measured.
- **A leak that would have spoiled the comparison.** "Safe mode" sounded like a clean session, but the first
  pilot run still loaded one of my own CLI plugins. The runner's start-up check caught it, the run was thrown out,
  and every later session got the plugins switched off. A second bug made some blind claim sheets empty, because
  they were built while a run was still writing; I rebuilt them and checked every sheet against its final
  script.[^abl]
- **A wrong description of my own system.** A brief Claude wrote for these notes described the renderer as
  HTML-based. A later pass over the render code caught it, and I checked: it is a JavaScript framebuffer in Node,
  and the browser is only the preview. The notes now carry a correction.[^arch1]

**What it cost.** Claude Code ran on the $100/month Max plan I already had, with nothing extra per film.[^plan100]
As context only, not money paid: the logs show about $5,400 of usage at API prices across all logged days, $2,295
of it in the film window of 12 to 30 November.[^claude] ElevenLabs used 50,320 credits for narration across 107
films and between 18,140 and 57,240 for music (the API didn't report every music take).[^credits] At the Creator
plan's list price per credit, that is about $9 for voice and $3 to $10 for music.[^cost] The controlled comparison
used $158 of Claude usage at API prices for its 90 runs and $18 for the model fact-checking, on the same plan; the
pairwise judge was capped at $27 and its cost was not logged.[^abl]

## What it adds up to

With the skills, hooks, checks and reviewers in place, Claude Code made 107 sourced, narrated one-minute films in
about four weeks. The median film cost $0.28 in paid inputs ($0.45 with an ElevenLabs music take) on top of my
fixed $100/month plan, and on one machine the same code drew the same frame in all 100 sampled pairs. Every
on-screen number the check could read was in its film's ledger, and a second Claude session caught four wrong
numbers the first one let through.

What it hasn't shown is that the setup beats a plain coding agent, or that strangers send the films to friends:
the five Reels drew 7 shares. I tested the first question on six new questions, 90 runs, graded blind by a model.
The setup did not make fewer wrong numbers, plain Claude was cheaper and judged clearer, and the setup's scripts
were the ones the judge would rather watch. What the setup adds beyond the script is the rest of the pipeline: the frames, the
sound and the render that turn a script into one of the 107 films, which plain Claude in a folder does not do.
Whether people grade the scripts the way the model did is the next thing to find out.

<img src="figures/qr-whyarcade.png" alt="QR code that opens https://whyarcade.com" width="160">

*Scan to open [whyarcade.com](https://whyarcade.com).*

## Sources

Paths are relative to the repository root, except that `skills/` and `channels/` are inside `pixel-studio/`, and
`films/` means the studio repository (not included) except for the five example films in `pixel-studio/films/`. A
file at the repository root is named in full. `summary.json:x` means key `x` in `data/summary.json`, made by
`scripts/summarize.py`.

[^cat]: `summary.json:catalogue` (`with_mp4` 107, `mp4_formats` 107 at 1080x1920@60, `mp4_duration_s` median 69.633 s, min 46.533, max 75.033; `beats` median 12); per-film rows in `data/films.csv`.
[^hire]: `data/cost_per_video.csv` rows "Freelance animator" and "Animation studio"; sources, dates and the note that $3,000 is the lowest figure both guides include, not a measured median, in `notes/cost-estimates.md` §(c).
[^cost]: `data/cost_per_video.csv` and `notes/cost-estimates.md` (prices read 2026-12-03; formulas from `scripts/cost_figure.py`; the core-hour caveat at the end of §(d)). Showtime's $0.45 = 379 x $0.000182 (voice) + 1,042 x $0.000182 (music ceiling) + 3.12 core-hours x $4.00/64 (render); low $0.20, high $5.55 (the high end assumes the priciest voice and music plan and a cloud machine that bills a whole hour for one film). Fliki: $0.12 to $0.16, $1.87 if 180 minutes is a yearly allowance. Credit totals priced at the Creator list rate ($22 / 121,000 credits = $0.000182): 50,320 credits = $9.16; 18,140 to 57,240 credits = $3.30 to $10.42 (my arithmetic). "Thousands of films": $3,000 / $0.45 = 6,667 (my arithmetic). Spreading one month of the plan over the 107 films would add $100 / 107 = $0.93 a film ($1.38 with the $0.45); that is not how the poster or this post counts cost, since the plan is paid whether or not a film is made (my arithmetic).
[^plan100]: My subscription, Claude Max at $100/month (my statement; no billing details are in the repo).
[^paid]: `blog/figures/fig06_paid_inputs.csv`, written by `scripts/blog_figures.py` from `data/films.csv` (`voice_credits_reported_observed`; for the 45 films with `music_eleven_takes` > 0, the larger of `music_ceiling_estimate` and `music_credits_seen_observed`) and `data/render.csv` (CPU time = `per_frame_ms_per_worker` x `frames`: card-shuffle 8.47, owl-head-270 3.12, rain-smell 2.43 core-hours). Median $0.280, quartiles $0.261-$0.457, min $0.247, max $1.253 with owl-head-270's render term ($0.195); the script prints these.
[^rw]: `notes/related-work.md` §1-4 and the summary table §8; prices from `data/cost_per_video.csv`. Remotion licence and HyperFrames facts in §3; HeyGen Studio Pro adds voice and music models (secondary source, §3). Fliki and InVideo's "redraw a frame exactly" is "not stated": no vendor page says either way (`poster/SOURCES.md`).
[^rw3]: `notes/related-work.md` §3 and its table (HyperFrames: HTML/CSS/JS to MP4 via headless Chrome and FFmpeg, Apache 2.0, ships agent skills; Remotion and Motion Canvas licences).
[^rw4]: `notes/related-work.md` §4 (Code2Video, arXiv 2510.01174; TheoremExplainAgent, arXiv 2502.19400); citations in `notes/references.md`.
[^ledger]: `films/why-arcade/pistol-shrimp/research/ledger.md` (private studio repository, not included) rows L1 (at least 5,000 K, shown as at least 4,700 °C; Lohse, Schmitz and Versluis, Nature 413, 477-478, 2001) and L6 (Kilauea lava about 1,170 °C, USGS); the meter (start 1,170, label "lava, °c", climbing to 4,700) in `films/why-arcade/pistol-shrimp/short.js`; beat b5 in the same file; the scene call in `films/why-arcade/pistol-shrimp/scenes/s05-bubble.js` (trimmed: the camera switch and one option removed); `poster/SOURCES.md`.
[^ledgerrows]: sum of `ledger_entries` over the 107 rows of `data/films.csv` with an MP4; a floor, since some ledgers parse as 0 rows (`poster/SOURCES.md`, "One film, start to end").
[^credits]: `summary.json:credits` (`voice_credits_reported_total` 50,320; `voice_credits_per_film` median 379; `music_films_with_eleven_take` 45; `music_credits_seen_total` 18,140; `music_ceiling_estimate_total` 57,240), from each film's `audio/provenance.json` via `data/films.csv`.
[^plan]: `summary.json:master_vs_plan` (103 of 107 within 0.1 s, median 0.033 s, four over 1 s).
[^skills]: `ls -d skills/*/ | wc -l` = 31 in the studio repository (run 2026-12-03; the plugin in `pixel-studio/` ships part of that set). "Designed", not "wrote": my decision log (private studio repository, not included) credits Claude with drafting many skill files, as `poster/SOURCES.md` notes.
[^arch4]: `notes/architecture.md` §4 (hook entries read from `.claude/settings.json`).
[^arch1]: `notes/architecture.md` §1, which states that the render path is not HTML (the same note is in `notes/related-work.md`).
[^arch6]: `notes/architecture.md` §6 (render path and segment cache key).
[^gates]: `summary.json:gates` and `all_text_gates_clean` (0 of 112); per-check counts in `blog/figures/fig13_gates.csv` (chart `fig13_gates.png`); raw output in `data/raw/gates/<film>/`. The two new checks date from my decision log entry D-066 (2026-11-19; private studio repository, not included).
[^gimli]: `data/raw/gates/gimli-glider/tells_spoken.txt` (two ERROR entries).
[^auto]: `data/raw/gates/autoresearch/character_check.txt` (SAME-LINE: one sign-off shared across 11 films); `summary.json:gates.character_check.any_error` = 11.
[^claude]: Every logged session in this repo from 1 November to 3 December comes to about $5,400 at API prices; 1 to 11 November ($3,038) was mostly building the toolkit. Spread over all 114 folders, toolkit and website work included, the film window comes to $20.13 a film (the dashed line in Figure 7). `data/claude_usage_summary.json` (window 2026-11-12 to 2026-11-30, $2,295.10; 114 folders, $20.13 all-in; 102 films with direct attribution, median $5.35, Q1-Q3 $0.54-$21.82, max $148.07; direct share 0.583; the rule: a session is charged to a film when that film makes up at least 60% of the film-folder mentions in its tool calls; the note that cloud-machine and other-agent sessions are missing); `data/claude_usage_by_day.csv` (all logged days $5,400.74: 1-11 Nov $3,037.75, window $2,295.10, 3 Dec $67.89; peak $829 on 13 Nov; chart `blog/figures/fig07_claude_cost_by_day.png`; totals printed by `scripts/blog_figures.py`), `data/claude_usage_by_film.csv`; made by `scripts/claude_usage.py`. Folder count: 112 with `short.js`, plus `nostril-blocked` (ledger, no script) and `scout`. Cross-check: `data/claude_cost_estimate.json` ($2,082.51 over 12-18 Nov / 107 = $19.46).
[^usage]: Across all 102 films, usage per film fell with the date each script was first committed (Spearman rho = -0.50), an ordering, not when the work happened. Films made inside one big batch session get less charged to them, which may be why 14 November sits so low. `blog/figures/fig09_usage_vs_date.csv` and `fig09_usage_vs_date.png` (`data/claude_usage_by_film.csv` joined to `data/films.csv:short_js_first_commit`, an ordering, not when the work happened); Spearman rho -0.504 over 102 films, printed by `scripts/blog_figures.py`. gimli-glider's script was first committed on 2026-12-03, after its November sessions.
[^sess]: `data/claude_sessions_by_film.csv`, made by `scripts/claude_sessions.py` (same attribution rule as `claude_usage.py`; agent minutes = gaps of 5 min or less between events; human prompts = user text that is not a tool result, not meta and not a message the tool inserted). Agent minutes median 41.8 (Q1-Q3 3.4-83.9); span median 3.06 h (0.97-15.35 h); 177 prompts in all main sessions 2026-11-12 to 11-30; 3 films with a prompt in a session charged to them.
[^render]: `data/render.csv` (from each film's `out/render-report.json`; `runtime`: 95 reports Node v20.19.4, 8 Node v24.6.0, 4 blank); `blog/figures/fig11_render_time_cold.csv` (card-shuffle 181.4 min drawing of 194.5, 93.3%; owl-head-270 65.5 of 67.5, 97.1%; rain-smell 51.0 of 143.2 min, 35.6%, 90.3 min other; per-frame 2,062.84 to 6,856.39 ms per worker; x264 encode 1.9 to 2.8 min); `fig11_render_time_warm.csv` (101 masters, medians 4.0 and 24.5 min); `fig11_render_time_other.csv` (face-mites, starlings and venus-hotter: partial re-renders of 965 of 3,544 and 563 of 4,313 frames); `summary.json:render` (`render_wall_s_full` 3,058.7 to 10,885.8 s is the renderer's drawing timer, the same 51.0 to 181.4 minutes; the poster's "51 minutes to 3 hours" is this range). The "other" time: timers in `toolkits/pixel-space/render/render.mjs`.
[^faults]: `data/review_faults.csv` (277 items, 49 films; categories by keyword), made by `scripts/review_faults.py`; per-category counts in `blog/figures/fig12_content_checks.csv`. The four number faults: rows for coin-flip, bombardier-beetle, pisa-tower and scared-time tagged `claim_vs_source`; greenland-shark is the general claim; horizon-distance, mirror-eyes and zebra-stripes are layout (my reading).
[^nl]: `data/number_ledger.csv`, made by `scripts/number_ledger.py` with `scripts/dump_number.mjs` (imports `short.js`, renders nothing): 102 in ledger (62 with 3+ digits or a decimal, 40 with 1-2 digits), 0 not in ledger, 5 with no number found (falling-dollar, gta-billion, liberty-green, print-money, scared-time).
[^det]: `data/raw/determinism/*.md` (5 films x 20 frames, SHA-256 of the 360x640 RGBA frame: Node main vs worker identical on all; Chromium matched 20/20 on ocean-depth, owl-head-270, penny-cost, pistol-shrimp, differed on 11 of 20 for octopus-hearts); the 5 older reports (5 frames each, Node main vs worker; films grand-theft-auto, gta-billion, gta-cop-bug, gta-hotel-leak, yugo-cheapest-car, in the private studio repository, not included) bring the total to 10 films and 125 frames, as on the poster (`poster/SOURCES.md`).
[^ig]: `data/platform.csv` and `blog/figures/fig14_instagram.csv` (Instagram Graph API read 2026-11-17 23:04 UTC: views, reach, skip rate, average watch per view, shares, length); `summary.json:instagram` (`reach_total` 8,867, `shares_total` 7, `share_rate_pct` median 0.0, `avg_watch_s` 21.2 to 34.7 s, `history_md_watch_pct_of_length` median 36.0, range 32 to 48).
[^follow]: `data/platform_account.csv` (`followers_count` 8 on 2026-11-17, from the studio's `channels/why-arcade/history.md`, private studio repository, not included).
[^hist]: `channels/why-arcade/history.md` (private studio repository, not included; Scoreboard notes and posting times for each Reel; "Decisions and what they did", D-056/057; day log 2026-11-17 for the blind-spot deletion; about 85 films in three days on a render pool, D-052/D-053); views, reach, skip rate and average watch per Reel in `data/platform.csv`.
[^env]: `data/env.json` (Apple M2 Max, 12 cores, Node v20.19.4), where the analysis scripts ran.
[^abl]: `eval/ablation/RESULTS.md` (generated by `eval/summarize_ablation.py`; model `claude-opus-5-5`, effort high, frozen commit `f236f5b5`, Claude Code CLI 2.1.325, run order seed 2680; tables 1-6 there give every number in Table 3 and the claims). Runs: `eval/ablation/runs.csv` and `eval/ablation/runs/<run>/` (prompt, argv, saved stream, start-up record, output); 90 of 90 isolation ok; one pilot run that leaked a plugin into the Alone setup was discarded and re-run; the fix and the history in `eval/README.md`, "What happened in the runs". Prompts: `eval/prompts/repo_arm.txt` and `eval/prompts/alone.txt`. The test (claims C1-C4, primary metric, floor rule, bootstrap): the docstring of `eval/compare.py`; questions in `eval/heldout-questions.md`. Grades: `eval/ablation/scores/factcheck/sheets_model/` (model fact-checker, `eval/factcheck_model.py`, 90 of 90 parsed, $18.25 logged in `model_runs.csv`), tallied in `eval/ablation/scores/factcheck.csv`, tested in `eval/ablation/scores/compare_model.csv` (`compare.py --grader model`); the exploratory error-share intervals in RESULTS.md §4b. Twelve wrong-value numbers: the `wrong-value` rows of the model sheets (no `wrong-unit` or `wrong-thing-counted` on a numeric claim). Answer keys: kept outside the repository, SHA-256 hashes taken 2026-12-03 23:12 UTC before any grading. Pairwise: `eval/ablation/scores/pairwise/judge/judge-claude-opus-5-5.csv` (108 judgements, 18 pairs per comparison in both orders, cap $0.25 each), tallied in `eval/ablation/scores/pairwise.csv`. Process: `eval/ablation/scores/run_process.csv` (`eval/analyze_runs.py`). Tells: `eval/ablation/scores/scanner_summary.csv` (`eval/score_scanners.py`, the `norm` scan). Run cost: sum of `total_cost_usd` in `runs.csv`, $158.22 (API-equivalent, on the subscription plan). Figures 12-14: `figures/p1m_errors_model_graded`, `p3_pairwise`, `p6_process_by_arm` (`.png` and `.csv`), made by `eval/figures/make_figures.py`.
[^d053]: my decision log entry D-053 (private studio repository, not included; render pool of three 64-core VMs; setup by another coding agent).
[^d066]: my decision log entry D-066 (private studio repository, not included); `skills/character/` (the shared-line rule) is in the plugin, `pixel-studio/`.
[^d039]: my decision log entry D-039 (private studio repository, not included; the illustrated Azorian look rejected, lit pixel art adopted).
[^anat]: `pixel-studio/skills/world-builder/references/anatomy-and-motion.md` (the coin-flip thumb, hand rules, the chameleon and the elephant's ear, reference photos and frame-by-frame review).
[^rev]: `summary.json:reviews` (85 overnight films, 26 "ready for the owner" (the review agent's label for ready to ship), 11 of them with zero open items, 0 listened by a person); the review reports are in the private studio repository, not included.
