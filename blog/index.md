---
layout: post
title: "Showtime: ask a question, get a one-minute animated explainer"
subtitle: "JavaScript in, video out: Claude Code writes the code that draws every frame."
course: "CS2680 Modern AI Systems: Agents and System Optimizations"
track: product
authors: "Djordje Ivanovic"
date: 2026-12-08
---

<img src="../poster/process/layers/11-composite-1080x1920.png" alt="A finished frame from the pistol-shrimp film: a lit pixel-art shrimp beside a glowing bubble, with the live number 1,170 in the top corner and the label 'bubble'." width="300">

*One frame from the pistol-shrimp film ("why is this shrimp hotter than lava?"), 31 seconds in. The number in the
corner reads 1,170 °C, how hot lava is when it leaves Kilauea (USGS). Seconds later it climbs to the film's
answer: the collapsing bubble reaches at least 4,700 °C (Lohse, Schmitz and Versluis, Nature, 2001).[^ledger]
The shrimp, the bubble, the light and the type were all drawn by code. There is no footage or generated image in
it.*

Every pixel in that frame came out of JavaScript. Claude Code wrote the code, and my renderer ran it. The renderer
asked "what does the picture look like at 31.0 seconds?", and the film's scene code answered by drawing it. Ask
that question 60 times for every second of the film, stitch the answers together, add the narration and the music,
and you have a video. This post follows that one frame, frame 1,860 of the shrimp film, from the question to the
finished MP4. After that it measures what the whole thing costs and where it fails.

The project is called Showtime. It's a Claude Code plugin: you give it a "why" question, such as "why can owls
turn their heads 270 degrees?", and it gives back a one-minute vertical animated film with a narrator, music and
one exact number that has a written source. Over about four weeks I built it and made 107 finished films with it,
all 1080x1920 at 60 frames a second, with a median length of 69.6 seconds.[^cat] Five went out as Reels on
Instagram under @whyarcade. The films are at [whyarcade.com](https://whyarcade.com), and four of them are on
YouTube if you want to see what the code produces before reading how: [why do cats land on their feet?](https://www.youtube.com/watch?v=Nrpfcp1nNeM), [why is this shrimp hotter than lava?](https://www.youtube.com/watch?v=BQVAE3Nx33A), [why did america's cheapest car vanish?](https://www.youtube.com/watch?v=_9D2WFgEEjw) and [why do gta's cops never let go?](https://www.youtube.com/watch?v=jS1HIhGK70k). The shrimp film is the one this
post takes apart; [this link](https://www.youtube.com/watch?v=BQVAE3Nx33A&t=31s) starts it about 31 seconds in, near frame 1,860.

![Twelve film covers: owl, octopus, chameleon, zebra, giraffe, rubber ducks, Saturn, Neptune, move 37, Yugo,
roller coaster, Pisa, each labelled with its length in seconds.](figures/fig03_covers.png)

*Figure 1. Twelve of the 107 films, each with its own world and hero (46.5 to 75.0 s). Data:
`figures/fig03_covers.csv`.*

I built it because a minute like this costs about $3,000 to animate by hand,[^hire] and an AI video model, though
far cheaper, checks no facts and draws every clip a little differently.[^cost] A Showtime film costs $0.45 in paid inputs when it uses a music take from ElevenLabs, a paid service
for generated voices and music; the median film costs $0.28. On top of that comes my fixed $100/month Claude
plan, with nothing extra per film.

Getting Claude Code to draw a frame took less of my time than getting it to make films that differ from each
other. In my own use (not a measured comparison), the films it wrote on its own drifted toward one shape, and a
check I added late found the same sign-off line spoken in 11 of them.[^auto] So most of my work went into the
setup around the model: method files that tell it how to do each stage, checks that run after every file it
writes, and a second Claude session that reviews each film.

I also tested whether that setup makes a script's numbers more accurate than a plain Claude session given the same
question. On six new questions it didn't, as far as a model grader could tell. I come back to that after showing how the pipeline works.

## What exists, and what is missing

There are four ways to get a one-minute explainer today.

You can hire an animator. Price guides give $1,000 to $8,000 for a freelance minute (I use $3,000 as typical),
and a survey of studio quotes has a median of $9,680, with six to nine weeks per minute.[^hire] You get a good
film made for you, but at that price and pace you don't get one a day.

You can use an AI video model such as Veo 3.1, Kling or Runway, at $7.20 to $24 a minute for one take per
clip.[^cost] That is a floor, since a usable minute takes retries. A clip lasts 8 to 10 seconds, so a minute is about eight takes, and the hero and the world drift
from one take to the next. Words on screen are drawn as pixels, so they often come out misspelled.

You can use a stock-clip generator such as Fliki, Pictory or InVideo AI. They are cheap (about $0.16 a minute for
Fliki and $0.48 for Pictory[^cost]) because they cut existing stock footage and slides to a script. For the same
reason, they can't draw how a thing works.

Or you can write the video as code. Remotion, Motion Canvas and HeyGen's HyperFrames render video from code, frame
by frame, so the same code gives the same frames. You still write and draw every scene yourself. HyperFrames is
the closest thing to Showtime: it ships skills that teach a coding agent to write HTML scenes, which a headless
browser renders to an MP4.[^rw3] Two research systems build on the same idea with Manim, a Python library for
animating math. Code2Video has a planner, a coder and a critic write Manim code, and reports a 40% improvement
over direct code generation on its knowledge-transfer metric. TheoremExplainAgent writes Manim lectures over five
minutes long.[^rw4] Both make horizontal lectures about theorems or course material.

None of these routes writes down where a number came from. Table 1 sets them side by side. Showtime's row comes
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

Code-to-video renderers already exist, so mine is not what's new here. What I couldn't find in one place is the
layer on top: skills that tell the agent how to research, write and draw, a ledger that ties the number to a
primary source, and checks that run after every write. HyperFrames with a coding agent might get most of the way
there. I haven't tested that, so I don't claim Showtime beats it.

## How it works

A question goes in. Claude
Code researches it and writes three kinds of plain text file into the film's folder: a research ledger that lists
every number with its source, a beat sheet called `short.js` that lists the film's moments with their on-screen
words and the narrator's lines, and the scenes, JavaScript functions that can draw the picture for any time t.
From there on, code does the work. An ElevenLabs voice speaks the lines, and a planner
measures each recording and fits the beats around it. The renderer then asks the scenes for every frame of the
film, 60 per second, draws them in parallel, and ffmpeg (the standard command-line video tool) stitches the frames and the sound into an MP4. Figure 2 draws that path. The steps below walk it with one frame, frame 1,860 of the shrimp film.

One command, `tools/short.mjs`, runs everything after the writing: the voice timing, the
render, the covers and the captions. It never posts anything and never calls a paid service; generating the real voice and music is a
separate command, run only after I've seen its cost estimate.

![The Showtime pipeline in two bands: Claude Code writes the question, ledger, script and scene files; code then
plans the timing, draws 360x640 frames in worker threads, scales them up with vector text and encodes the
MP4.](figures/fig01_pipeline.png)

*Figure 2. The whole pipeline. The top band is what Claude Code writes; the bottom band is code only, and the
same files always give the same frames. Data: `figures/fig01_pipeline.csv`.*

### Step 1: the question and the ledger

The pistol-shrimp film starts from one line: "why is this shrimp hotter than lava?" Claude reads the sources and
writes `research/ledger.md`, one row per claim, with the source and the passage it relies on. The film's number
is row L1:

> L1 · the bubble reaches at least 5,000 K at the point of collapse (shown as "at least 4,700 °C") ·
> Lohse, Schmitz and Versluis, "Snapping shrimp make flashing bubbles", *Nature* 413, 477-478 (2001)

The rule is that every claim on screen maps to a row like this one. The 107 films have at least
1,041 ledger rows between them.[^ledgerrows]

### Step 2: the beat sheet, `short.js`

Next, Claude writes the script, and the script is itself a JavaScript file. It's a list of beats. A beat is one
moment of the film, a few bars of music long, with a few words on screen (the plate) and one line for the
narrator. The median film has 12 beats.[^cat] This is the shrimp film's fifth:

```js
{ id: "b5", beats: 12, plate: ["bubble"],
  say: "The bubble swells, then the sea crushes it. That bang is the bubble, not the claw." }
```

`beats: 12` counts beats of the music, so the word does two jobs here: a beat of the script is a moment, and this
one lasts 12 beats of the song. The film's music runs at 98 beats a minute, so b5 lasts
about 7.3 seconds, from 28.8 s to 36.1 s.[^timing] The same file sets the meter, the live number in the corner. In
this film it starts at 1,170 under the label "lava, °c" and climbs to 4,700.[^ledger]

There are no seconds in the beat. Scenes refer to beats by name ("the start of b5"), and a planner turns the beat
sheet into times later, once it knows how long each spoken line really takes. If a line gets re-recorded and
runs longer, the beats move and the scenes move with them.

### Step 3: scenes are functions of time

The scenes are where the pictures come from. Each one is a JavaScript function that takes a drawing surface `g`
and a time `t` in seconds and paints the picture for that moment. This is the call that draws beat b5, trimmed
from `scenes/s05-bubble.js`:

```js
reefShot(g, t, { camera: swellCam(t), objects: [shrimp(slowPose(t)), ...fx.objects],
                 spheres: fx.spheres, rays: 0.2 });
```

`reefShot` is the film's helper for an underwater shot: sand, rocks, coral, light rays from the surface.
Everything handed to it is computed from `t`. `swellCam(t)` says where the camera is, `slowPose(t)` says how the
shrimp's body and claw are posed, and `fx` holds the effects for that moment, the bubble among them. Here is the
camera function, with three framing options left out:[^ledger]

```js
export const swellCam = (t) => {
  const τ = t - B("b5"), fx = slowFx(t);   // τ: seconds since beat b5 began
  const u = seg(τ, 0, CUT5A);              // 0 at the start of b5, 1 after CUT5A = 3.0 s
  return lineCam(EYES(), fx.at, { r: lerp(9.8, 9.0, ease.out(u)), ... });
};
```

`B("b5")` looks up the time at which beat b5 starts, which is how a scene stays tied to its beat instead of
to a fixed second. The camera aims at a point between the shrimp's eyes and the bubble. When b5 begins it sits 9.8
units back from that point, and over the next 3 seconds it eases in to 9.0. At t = 31.0, about 2.2 seconds into the beat, it has made most of that
move. On screen this is a slow push toward the bubble, and in the code it is one distance that depends on t.
Figure 3 puts the three files next to the frame they produce.

![Three code excerpts on the left, the ledger row, the b5 beat from short.js and the reefShot call from the scene
file, beside the finished frame at t = 31.0 s on the right.](figures/fig15_code_to_frame.png)

*Figure 3. The three text files behind one frame. Read top to bottom on the left, then look right: the plate
"bubble", the number 1,170 and the camera position all come from those lines. Composed from
`poster/process/code/excerpt-short.txt` and `poster/process/code/frame.png`.*

### The rule that holds it together: a frame is a pure function of its time

The renderer counts in frames. For frame f it computes t = f / 60 and asks the scenes to draw that moment, so frame
1,860 is t = 31.0 s. The rule I hold the code to is that the picture depends on t and on nothing else. Film code may
not read the clock (`Date.now`) or call `Math.random`. Anything that should look random, such as the specks drifting
in the water, comes from a seeded hash, which returns the same "random" value every time it gets the same input. A
lint script reads the film code and flags any call that breaks this.[^gates]

Because of the rule, any frame can be drawn on its own, in any order, on any processor core, and come out the same. Ask for
second 31 twice and you get the same 360x640 picture, byte for byte. I tested that on one machine; the limits are
under "Is the same frame really the same?" below.[^det] The rule pays off in two ways. A single frame can be redrawn to
check it, without rendering the film around it. And the render can be cached: the renderer splits the film into
segments, runs of frames drawn by the same scene, and gives each a cache key that hashes the engine, the kit, the
film's files and its timing. Edit one scene and only that scene's segments are drawn again.[^arch6]

### Step 4: drawing one frame

So what happens inside `reefShot` when it's asked for t = 31.0? The picture is drawn on a small canvas, 360 pixels
wide and 640 tall, kept in memory as a plain array of colours (a framebuffer). The renderer is plain JavaScript
running in Node, with no browser and no graphics card involved; a headless browser is used only for the preview
scrubber.[^arch1] The frame is built in layers, starting with shape.

The shrimp, the rocks and the coral are 3D, but there are no 3D models in the usual sense, no meshes of triangles.
Each shape is a function that takes a point in space and returns how far that point is from the shape's surface:
positive outside, zero on the surface, negative inside. This is called a signed distance function. A sphere takes
one line in `kit/sdf.js`:

```js
const sdSphere = (x, y, z, r) => sqrt(x*x + y*y + z*z) - r;
```

The shrimp is many such pieces (capsules, rounded cones, ellipsoids and spheres) blended into one body with a
smooth minimum, so the joints flow into each other. To draw it, the renderer sends a ray from the camera through
each of the 360x640 pixels and walks along it. At each step it asks the function how far away the nearest surface
is, and it can safely move forward exactly that far without passing through anything. When the distance gets
close to zero, the ray has hit the shrimp. This method is called sphere tracing. How the distance changes around
the hit point tells the renderer which way the surface faces (its normal), and the lighting needs that next.
Figure 4 shows the shrimp as one of these functions, before and after lighting.

![Left: the shrimp's distance field drawn as teal contour bands around an orange silhouette. Right: the same shrimp
lit, side-on, on a dark background. Above both, the one-line sphere distance function.](figures/fig16_distance_to_3d.png)

*Figure 4. The shrimp as a distance function. In the left panel each band outside the body is 0.2 units further
from its surface; the right panel is the same function lit. Composed from
`poster/process/sdf/shrimp-distance-field.png` and `poster/process/sdf/shrimp-lit.png`; the code is from
`pixel-studio/toolkits/pixel-space/kit/sdf.js`.*

Then comes light, in passes, shown in Figure 5. From the ray hits the renderer knows how far away every pixel is
(panel 1) and which way its surface faces (panel 2). It paints each object's own colour with no light (panel 3),
then lights it with a key light, soft light from the sky and soft shadows (panel 4). The light is rounded to three
shades, the way a pixel artist shades by hand, instead of a smooth photographic gradient. Panel 5 adds shine, a
thin rim of light on the edges, the glow inside the bubble, water fog that thickens with distance and a dark
outline. Panel 6 adds the rays of light from the surface, bloom around bright spots and the film's colour grade,
which pulls everything toward one main hue (teal here) and keeps the shadows a warm dark. These passes live in
`kit/sdf.js` and `kit/lit.js`.

![How one frame is made, in seven stages: depth, surface normals, flat colour, light in three shades, shine fog
and outline, rays bloom and grade, then the 3x upscale with vector text.](figures/fig02_one_frame.png)

*Figure 5. The frame from the top of this post, built pass by pass from left to right. Panels 1 to 6 are the
360x640 canvas; panel 7 is the 1080x1920 output. These are the renderer's own layer images. Data:
`figures/fig02_one_frame.csv`.*

Rounding light to three shades leaves a hard line wherever two shades meet. The kit breaks that line up with
ordered dithering: a fixed 8x8 grid of thresholds decides, pixel by pixel, which of the two shades to use, so the
seam turns into a fine checkered blend (Figure 6, panel 3).

The last step turns the small picture into the video frame. The 360x640 picture is scaled up exactly three times
to 1080x1920, each pixel becoming a 3x3 block (nearest-neighbour scaling, so pixels stay crisp squares). Then
`kit/shortbrand.js` draws the words, the live number and the brand mark (a question mark whose dot is a vermilion
square) on top at full resolution as vector type, using `@napi-rs/canvas`. That's why "bubble" and "1,170" look
sharp while the shrimp looks like pixel art. The small words under the number, "slowed down, bubble and flash drawn
larger", are part of that layer too: the film shows the snap in slow motion and the bubble bigger than life, and
it says so on screen.

![Four panels: the 360x640 canvas with a red box on the shrimp's eye; that 40x40-pixel box enlarged so every pixel
is a square; light bands without and with dither; the final 1080x1920 frame with sharp text.](figures/fig17_pixels_to_output.png)

*Figure 6. The same frame up close. Count the squares in panel 2 to see how coarse the canvas is, then compare the
two crops in panel 3, and see in panel 4 how the type stays sharp after the 3x scale. Composed from
`poster/process/pixels/` (`logical-360x640-x5.png`, `inset-40x40-grid.png`, `dither-off.png`, `dither-on.png`,
`composite-1080x1920.png`).*

### Step 5: from one frame to every frame

A frame is one picture. A film needs 60 of them for every second, so 3,600 for a minute. The renderer,
`render/render.mjs`, goes through every frame number from the first to the last. Since any frame can be drawn on
its own, it doesn't have to draw them in order. It hands out chunks of 150 frames to worker threads (by default one
per CPU core, minus one). Each worker draws its frames, adds the text layer, and pipes the raw pixels into its own
ffmpeg process, which stores the chunk losslessly in a cache. When every chunk exists, a final ffmpeg pass joins
them in order, encodes the H.264 video and adds the sound track. I call the result the master.

Motion comes from the same rule. Nowhere does the code say "move the camera a little each frame". Each frame works
out where the camera, the shrimp and the bubble are at its own t, and since t grows by a sixtieth of a second
between one frame and the next, the positions change smoothly. Figure 7 shows eight frames of the shrimp film; the same
scene functions drew all of them. The camera, the light and the drifting particles change on every frame. Flat
sprites, such as a walking character in some films, use a stepped clock instead (`step(t, rate)` in
`runtime/clock.js`), so their pose changes 8 to 12 times a second, the way hand-drawn pixel animation moves.

![Eight finished frames of the pistol-shrimp film in two rows, each labelled with its time, frame number and beat,
from t = 0.3 s to t = 62.0 s; the frame at t = 31.0 s is outlined.](figures/fig18_frames_over_time.png)

*Figure 7. One film over time. Follow the number in the top corner as it climbs from 1,170 to 4,700 and its label
changes from "lava" to "inside the bubble"; the outlined frame is the one taken apart above. Composed from
`poster/process/time/` (eight frames and `frames.json`).*

### Step 6: sound, where the voice sets the clock

Everything so far is silent, and the sound comes from the same `short.js`. Each beat's `say` line is spoken by an
ElevenLabs voice, the same voice (Annika) in every film, and saved as one audio file per line. A script measures
how long each recording really is and writes the lengths into a small file that `short.js` imports. Then the
planner lays the lines on the beats. Each line starts a fraction of a second after its beat begins, and if it
would still be playing when the next line is due, the planner lengthens the beat by whole beats of music, so the
cuts stay on the music. The result is `audio/timing.json`, the single clock that the scenes, the on-screen words
and the mixer all read.

For b5, the recorded line is 6.44 seconds long. It starts 0.2 s into the beat, at 29.0 s, and ends at 35.4 s,
before b6 begins at 36.1 s, so b5 didn't need to grow. At t = 31.0 the narrator is about two seconds into "The
bubble swells, then the sea crushes it."[^timing]

The music is an ElevenLabs take in 45 of the 107 films; the rest, the shrimp among them, use music composed in
code or library cues. A mixer places the narration, the music and the sound effects on that same clock and turns
the music down whenever the narrator speaks (ducking).[^credits] The renderer refuses to encode a
film without the mix, so nothing ships silent. In the end, 103 of the 107 masters land within 0.1 seconds of their
planned length (median gap 0.033 s). The four outliers are older masters rendered before their scripts were
re-planned.[^plan]

### Where Claude Code, the skills and the checks sit

The model writes in steps 1 to 3: the ledger, the beat sheet and the scenes. After that everything is code,
apart from one reviewer session described below. Nothing in a single prompt stops eleven films from ending on the
same spoken line, so the model works inside a setup I designed: rules it loads before it writes, and checks that
run after.

The rules are skills. There are 31 skill folders that I designed, each a method file for one part of the job, such as research,
the script's words, attention in the first three seconds, how the narrator talks, building the world, sound and
platform rules.[^skills] Claude Code keeps each skill's name and one-line description in context and loads the
full file when a stage needs it. A typical rule, from the attention skill: a question is open by 3 seconds.

Hooks connect the rules to the work. Claude Code can run a shell command at named events (a session starts, a
subagent starts, a file is written) and put the command's output into the model's context. When Claude saves a
film's `short.js`, a hook runs the word and character checks and shows their warnings, and Claude fixes them
before it goes on. There are 35 hook entries.[^arch4]

The checks themselves are six free local scripts. They test the beat plan, the frame rule above, words that sound
machine-written (`tells.py`, run on the on-screen words and again on the spoken lines), platform policy, and, since
19 November, creativity and the narrator's character.[^gates] After a film is rendered, a second Claude session,
started without the chat history, looks at its frames and writes a numbered fix list. That review caught the four
wrong numbers described under Results. Then there's me: I see the cost estimate before any money is spent, I watch
the films, and I approve every post.

### What comes out

For each film the pipeline leaves a 1080x1920, 60 fps MP4 with narration and music, a cover for each platform,
captions and draft text for the post, all made from the same folder of text files. Figure 1 shows twelve of the
107.

## How I evaluated it

I have two kinds of evidence, and they answer different questions.

The first is everything I had already made: 107 finished films and the 112 scripts behind them (five scripts
never became a finished video). Making a film leaves records behind. The renderer writes a report with its
timings, ElevenLabs reports the credits it charged, and Claude Code logs every session. I collected those
records, re-ran all the free checks on 3 December,[^gates] and read Instagram's numbers once for the five films I
posted.[^ig] This shows what the system does and what it costs. It can't show that the setup beats anything,
because I built and tuned the setup on these same films: they are a development set, not a test.

Not every record exists for every film, so each result below says which group it counts. 112 film folders have a
script. 107 of those have a finished video. 102 have Claude Code sessions charged to them in the logs. 85 went
through one overnight review by a second Claude session on 14 November.

The second source of evidence is one controlled experiment, run on 3 and 4 December. I gave six new questions, ones
no film had touched (held-out questions, in testing terms), to five versions of the setup, from the full one down to plain Claude Code in an empty
folder, three times each: 90 fresh sessions. It is the only part of this post with inputs the system never saw
and a control to compare against. Its big weakness is that a model graded it, not people. The last results
section walks through it.[^abl]

My baselines are thin. For the other routes to a film (hiring an animator, AI video models, stock-clip
generators, code frameworks) I have only their published prices and documented limits, read on 3 December, and
I ran none of them on my
questions (Table 1, and Figure 8 below). The one baseline I ran on the new questions is plain
Claude Code. I also never timed making a film by hand, which Limitations comes back to.

The metrics are dollars per film, time per film, whether the content is right, what the checks find, whether the
same frame comes out the same twice, and, for the five posted films, how many viewers swiped away and how long
they watched. Per-film numbers are medians with quartiles (half the films fall between the two quartiles), over
every film that has the data. Every number comes from a file or a command listed in Sources, and the script that
draws each figure saves the figure's data next to it as a CSV.

## Results

Each part below answers one question people ask me about the project. The last one, whether all this setup
beats plain Claude Code, is the experiment.

### What does a film cost?

The median film needed $0.28 of inputs that cost money per film: the narrator's voice from ElevenLabs and the
computer time to render it, priced at cloud rates. A film that also used an ElevenLabs music take came to about
$0.45. On top of that I pay $100 a month for my Claude plan, a flat fee that stays the same however many films I
make.[^cost][^plan100]

| Part | Per film | How I know |
|---|---|---|
| Narration (ElevenLabs) | $0.07 | logged: median 379 credits over 107 films, at the list price per credit |
| Music (ElevenLabs) | $0 to $0.19 | estimated: $0 for the 62 films with music composed in code or library cues; for the 45 with an ElevenLabs take, up to the median 1,042 credits that the cost estimate before generating allowed, because the API reported only some music credits |
| Render compute | $0.20 ($0.15 to $0.53) | estimated: the CPU time of the 3 films rendered from scratch (2.43 to 8.47 core-hours), priced at cloud rates; good to about a factor of two, since a laptop core isn't a cloud CPU |
| Claude Code | $0 extra | the $100/month Max plan I already pay[^plan100] |

Across the 107 films the middle half cost between $0.26 and $0.46, and the most expensive came to $1.25
(Figure 9).[^paid]
For scale, a single take of a minute from an AI video model costs at least $7.20 (Table 1). One typical freelance minute ($3,000) would pay these inputs for thousands of films.[^cost]

![Cost of one 60-second video by route, on a log scale.](figures/fig05_cost_per_video.png)

*Figure 8. Log scale; bar = central value, line = low to high. Showtime's bar is logged voice credits plus
estimated music and render compute; every other route is an estimate from published prices. Data:
`figures/fig05_cost_per_video.csv`, from `data/cost_per_video.csv`.*

![Showtime's paid inputs for each of the 107 films, sorted, stacked into narration, music and render.](figures/fig06_paid_inputs.png)

*Figure 9. Each film's inputs, sorted. Each bar stacks narration (logged), music (estimated, 0 without an
ElevenLabs take) and render compute. The Claude plan is not included. Data: `figures/fig06_paid_inputs.csv`.*

The flat plan hides how much work the model did. Claude Code logs the tokens each session used, so I can price
them as if I had paid Anthropic's API rates. Over the film window, 12 to 30 November, that comes to $2,295.10. I
didn't pay this; it measures how hard I used the plan, and it is a lower bound because work outside this repo
folder isn't logged. The median film had $5.35 of it charged directly to it, over the 102 films with sessions (Figure 10).[^claude] So on API prices the model would cost far more per film than the voice, music and render put
together.

![Claude Code usage per film, sorted, on a log scale.](figures/fig08_claude_cost_per_film.png)

*Figure 10. API-equivalent usage charged directly to each of 102 films, sorted, log scale; dashed line = all-in
average.[^claude] Not money paid. Data: `figures/fig08_claude_cost_per_film.csv`.*

The most expensive film by this measure was gimli-glider, at $148, the one film made with every check in place.
My guess is the rewriting: every failed check sends the script back for another round. One film can't show a
trend, though.[^usage]

### Is the content right?

I can't say how often a film states something wrong. I have two checks, and both are weak. A second Claude
session reviewing finished films found four wrong or badly sourced numbers, and a text search found every
readable on-screen answer in its film's ledger. This is the result I care about most, since each film promises
one exact number with a written source.

The first check is the overnight review. On 14 November a fresh Claude session, started without any chat
history, went through 85 finished films and wrote a numbered list of fixes for 49 of them, 277 items in all. A
keyword script sorted the items. The most common topics were the meter (the live number in the corner), with 46
items, and plates or labels, with 38; 174 items matched no keyword at all. Eight items, in 8 films, matched
"claim vs source", and I read those by hand. Four were real number faults. A meter read "flips 2,400", which isn't
in the coin-flip ledger. A bombardier-beetle number rested on a news article instead of a primary source. A cited
page for the Pisa tower was off by one. Another film had a wrong height label. Of the other four, one was a wrong
general claim about sharks and three were about layout.[^faults]

The second check is a text search. `scripts/number_ledger.py` takes the number on the plate where the meter
lands, which is the film's answer, and looks for it in that film's ledger. It is there for 102 of the 107 films.
For the other 5 the script couldn't pick out a number because the answer is in words, like "about two pennies".
So no film's answer was missing from its ledger.

That sounds better than it is. 40 of the 102 answers are one- or two-digit numbers, which would turn up in almost
any ledger (all 62 longer numbers match too). A match only says the string is in the file, not that the source
supports the claim. And the search skips the meter's labels, which is exactly where the coin-flip fault
was.[^nl]

![Reviewer fix items by category over 49 reviewed films, and how many films' on-screen numbers appear in their
ledgers.](figures/fig12_content_checks.png)

*Figure 11. (a) Fix items from the overnight review, by keyword category. (b) The on-screen number at the meter's
payoff, searched as a string in the film's ledger. Data: `figures/fig12_content_checks.csv`,
`data/review_faults.csv`, `data/number_ledger.csv`.*

The reviewer was also too generous with its verdicts. Of the 85 films it marked 26 "ready for the owner", its
label for a film ready for me to watch before posting. Only 11 of those 26 had no open items on the reviewer's own
fix list, so 42% of the "ready" verdicts held up. None of the verdicts covered sound, because the reviewer reads
frames and can't hear.[^rev]

### Did people watch?

Some did, briefly, and almost nobody shared. Viewers watched about a third of each film. All 7 shares went to the
two films built as a story with stakes: 6 for the Yugo and 1 for the GTA 6 hotel leak. The owl film, about a fact
most people already know, got none.[^ig][^hist]

The five Reels had 10,156 views between them, from 8,867 accounts; the Yugo had the most, 2,293. Between 25.5% and
33.9% of viewers swiped away in the first three seconds, the number Instagram calls skip rate. The median film was
watched for 36% of its length (32% to 48% across the five, or 21 to 35 seconds a view).[^ig] The film about the
name "grand theft auto" had the fewest views and the highest skip rate, and the one about GTA's cops had the
shortest watch.[^hist]

![Instagram: views, skip rate and average watch for the five posted Reels.](figures/fig14_instagram.png)

*Figure 12. One read on 17 Nov, 6 to 29 hours after posting. Data: `figures/fig14_instagram.csv`.*

Two things make these numbers weak. Four of the five went up within 17 minutes of each other on 16 November, on
an account Meta had restricted the day before, and the account had 8 followers on 17 November.[^hist][^follow]
I also have only one read: a second one on 3 December failed on account permissions. So these say little about
how the films would do on a healthy account.

### What do the checks catch?

On today's rules, none of the 112 scripts passes every check. The main reason is timing: two of the checks, for
creativity and for the narrator's character, arrived on 19 November, after almost every film was made. Re-running
today's rules on older films counts them as failing rules they never saw.[^gates]

| Check | What it looks at | Clean (of 112) | What fails |
|---|---|---|---|
| Script plan (`beatsheet.mjs --check`) | whether the beats can be timed to the music | 112 | nothing |
| On-screen words (`tells.py`) | habits that make words sound machine-written | 112 | nothing |
| Determinism lint | code that could make a frame depend on more than its time | 108 | scenes timed in raw seconds in 3 films, a `Date.now` in one render helper |
| Spoken lines (`tells.py`) | the same habits, in the narrator's lines | 58 | 51 with warnings (mostly short, even sentences), 3 with errors |
| Platform policy | the platforms' rules | 12 | 100 flagged for review (90 on the music-rights question), 0 blocks |
| Creativity | whether the script declares its choices | 1 | 101 have no declared choices; 10 skipped |
| Character | whether the narrator has a take and a reaction | 1 | 101 flagged (90 warnings, 11 errors), mostly no stated take or reaction; 10 skipped |

*Table 2. The free checks re-run on 3 Dec over the 112 folders with a script (5 have no finished MP4). The same
counts as a chart: `figures/fig13_gates.png`.*

The one film written with the new checks in place, gimli-glider, passes both of them. It fails the older
spoken-line check with two errors.[^gimli]

### How long does a film take?

The median film took 42 minutes of agent activity, spread over 3.1 hours from the first logged event to the last.
My own part was small in typing: 177 prompts across all
main sessions from 12 to 30 November, fewer than two per finished film, because batch sessions worked on many
films at once. My watching and judging isn't logged at all.[^sess]

Agent minutes come from the session logs. I add up the gaps between logged events that are 5 minutes or shorter,
so a long pause doesn't count. Subagents running side by side each add their own minutes, so this is agent time,
not clock time, and it is a lower bound. Over the 102 films with sessions, the middle half took 3 to 84 agent
minutes and spanned 1.0 to 15.4 hours, nights included.[^sess]

![Agent minutes and wall-clock span per film, on a log scale.](figures/fig10_session_time.png)

*Figure 13. Log scale. Agent minutes count gaps of 5 minutes or less between events; wall clock runs from the
first to the last event. Data: `figures/fig10_session_time.csv`.*

Three films were rendered fully from scratch (Figure 14a), with three worker threads drawing frames in parallel. Drawing took
51 minutes to about 3 hours; with encoding (ffmpeg compressing the frames into the MP4) and setup, the whole run
took 67.5 to 194.5 minutes. In two of the three runs, drawing was 93% and 97% of the time, so the drawing is what
makes a render slow. The other 101 masters were encoded from frames already in the cache, or drawn on remote
machines. Their median encode took 4.0 minutes and the median whole run 24.5. Those reports carry no drawing
time, so the split between drawing and encoding rests on the three films.[^render]

![Render time: (a) three films rendered from scratch, split into drawing, encoding and other; (b) encode and whole
run for 101 masters made from cached frames.](figures/fig11_render_time.png)

*Figure 14. (a) The three films rendered from scratch. rain-smell is the odd one: drawing was 36% of its 143
minutes, and the renderer's timers lump the other 90 (loading, planning, waiting for a slot) together. (b) The 101
masters made from cached frames. Not shown: face-mites (no timers), starlings and venus-hotter (partial
re-renders). Data: `figures/fig11_render_time_cold.csv`, `fig11_render_time_warm.csv`,
`fig11_render_time_other.csv`.*

### Is the same frame really the same?

Yes, on one machine. I drew 100 frames twice, in two different ways, and every pair matched to the byte. Redrawing
a single frame to check it and reusing cached segments, both from "How it works", depend on this.

On five films I picked 20 frames each. I drew each frame in Node's main thread, then again in a fresh worker
thread in reverse order, so no frame could borrow anything from the frame drawn before it. Then I hashed the
360x640 picture before the upscale and the text. A hash is a short fingerprint of the bytes, and changing one
pixel changes it. All 100 pairs had identical hashes, on one machine with one Node version (v20.19.4). Five older
reports add 25 more matching frames, 125 matching pairs in all.[^det]

The test doesn't cover the 1080x1920 frame with the text drawn on, the encoded MP4, or a second machine.

The browser preview, the scrubber I use to step through a film, matched the renderer on 20 of 20 frames for four
films. On octopus-hearts it differed on 11 of 20. Masters aren't made in the preview, so the published films
aren't affected, but the scrubber can show a frame the render won't produce. I haven't found which drawing call
diverges.

### Does all this setup beat plain Claude Code?

No, not on new questions. With the skills, hooks and checks in place, the scripts got no more of their numbers
right than without them. Plain Claude Code in an empty folder had the fewest numeric errors (by a gap within the
noise) and wrote the scripts a model judge called clearer, for a tenth of the cost. The judge would rather watch
the scripts from the setups with my repo. All the grading here was done by a model, not by people.[^abl]

The films above can't say what the setup adds, since I tuned it on them. For that I needed questions the system
had never seen and versions of it with parts removed.

The six questions were why fingers wrinkle in water, why we hiccup, why a boomerang comes back, why spiders
don't stick to their webs, why onions make you cry, and why traffic jams appear from nowhere. No film had touched
any of them.

The five setups each take away more of what I built:

| Setup | What the session had | What it lacked |
|---|---|---|
| Full | the repo as built: the skills, the hooks that load them and run the checks after every edit, and the checks | nothing |
| No hooks | the skills and checks on disk | the hooks: nothing loads the skills or runs a check unless the agent decides to |
| No gates (the code calls the checks gates) | the skills and hooks | the check scripts, deleted, with their calls cut from the hooks (the skills still name them) |
| Bare | the drawing toolkit and one example film | every skill, hook and check |
| Alone | the same model in an empty folder, with web search, and a prompt that spells out the format's rules, including a primary source for every number | the whole repo |

Every run was a fresh Claude Code session with the same model (`claude-opus-5-5`, effort high). The four repo
setups got one prompt: write the research ledger, a brief and the beat sheet (plates and spoken lines) for a
film answering the question, and stop. Alone got its self-contained prompt and returned the script and its
sources as JSON. Nothing was rendered, so this tests the writing only, not the pictures or the sound. Each
question went to each setup three times: 6 questions x 5 setups x 3 tries = 90 runs.

To keep the runs from seeing each other, each had its own git worktree (a separate checkout) at one frozen commit,
and I shuffled the run order once with a fixed seed. I also checked each run's start-up record for anything that
shouldn't be there. The first pilot run failed that check: Claude Code's `--safe-mode` still loaded one of my own
CLI plugins. I threw the run out and turned the plugins off for every session, and all 90 runs then passed. No
Bare or Alone run loaded a skill or ran a check.[^abl]

Here is how the scripts were graded. Each script was split into its claims on a blind sheet that hides which setup wrote it. A fresh
Claude session, the same model, then marked every claim against an answer key, with web search to open the
primary sources. My plan said the keys would exist before the runs started, and they didn't. A separate session
drafted them from primary sources without seeing any script, and they were hashed before any grading, so they
couldn't be changed to fit the results. I have yet to check them myself. No person has graded anything yet.

I wrote the test down before the first run: four claims, C1 to C4, each tested below, a main measure and a pass
rule. The main measure is numbers per script that are wrong in value, unit
or thing counted. Two setups are compared question by question, and a bootstrap over the six questions gives a
95% interval for the difference (I resample the six questions many times and see how far the average moves).
There is also a floor rule. If both setups average under 0.5 wrong numbers a script, the comparison is
"untestable on this set": there are too few wrong numbers to tell the setups apart, and no one wins.[^abl]

| Per script (mean over 18) | Full | No hooks | No gates | Bare | Alone |
|---|---|---|---|---|---|
| Cost (API-equivalent) | $2.20 | $2.38 | $2.15 | $1.87 | $0.19 |
| Wall-clock minutes (median) | 6.8 | 7.8 | 7.5 | 7.2 | 1.1 |
| Beats | 17.3 | 16.6 | 17.2 | 12.7 | 9.6 |
| Numeric claims | 5.1 | 4.3 | 4.7 | 4.0 | 5.7 |
| Numbers wrong in value, unit or thing counted (main measure) | 0.11 | 0.11 | 0.22 | 0.11 | 0.11 |
| Numbers no source supports | 1.06 | 0.94 | 1.28 | 0.83 | 0.56 |
| All numeric errors (wrong, overstated or unsupported) | 1.44 | 1.17 | 1.67 | 1.22 | 0.83 |
| Share of numeric claims with an error | 28% | 27% | 35% | 31% | 15% |
| Machine-writing tells (`tells.py` errors) | 3.6 | 2.9 | 2.8 | 2.2 | 1.3 |

*Table 3. 90 runs on six new questions, three per question and setup. Fact-checking by a model, not people. Data:
`eval/ablation/RESULTS.md`, from `eval/ablation/scores/`.*

![Model-graded numeric errors per script for the five setups.](figures/p1m_errors_model_graded.png)

*Figure 15. Numbers per script that the model fact-checker marked wrong (black) or found no primary source for
(hatched); circles are single scripts. Model-graded, not people. Data: `blog/figures/p1m_errors_model_graded.csv`.*

The main measure hit the floor. In all 90 scripts, only twelve numbers were wrong in value, unit or thing
counted: two per 18 scripts in every setup except No gates, which had four. With so few, nothing can separate
the setups, so my first claim (C1), that Full makes fewer wrong numbers than Bare, is untestable. Numbers that no
source supports are more common, but their interval crosses zero for every pair. Full minus Bare, for example, is
+0.22 a script, 95% CI -0.33 to +0.89, where a positive number means Full had more.

My second claim (C2) was that each layer earns its place. It isn't supported. Taking the hooks away didn't raise
errors: No hooks made 1.17 numeric errors a script against Full's 1.44. Deleting the checks gave the most errors
(1.67), but with an interval that touches zero.

My third claim (C3) was that Full beats the strongest alternative, which here is only plain Claude. The estimate
goes the other way. Alone had the fewest numeric errors per script (0.83) and the lowest error share (15%). An
exploratory test, which I didn't write down in advance, puts Full's error share 9.4 points higher, 95% CI -6.0 to
+23.9, so the gap is within the noise. The other tools in my plan, a Gemini session and video generators, were
not run.

My fourth claim (C4) was that a blind reader prefers Full's script over Bare's at least 65% of the time. A model
judge saw each pair in both orders, and a win counted only when the same script won both times. It split Full and
Bare 7 to 7, with 4 pairs undecided. The ten human readers haven't been run.

![The judge's preference between pairs of setups.](figures/p3_pairwise.png)

*Figure 16. "Which script would you rather watch?": share of 18 pairs per comparison, a model judge (the same
model) shown each pair in both orders. Data: `blog/figures/p3_pairwise.csv`.*

The judge answered two more questions, and they pull in opposite directions. Asked which script it would rather
watch, it preferred the repo setups to Alone almost every time: Full won 16 of 18 pairs (2 split) and Bare won 16
(1 lost, 1 split). Asked which was clearer, it went the other way: Alone's script was clearer than Full's in 18 of
18 pairs and than Bare's in 15 of 18, and Bare's was clearer than Full's in 14. On "whose numbers do you trust",
Full beat Bare 8 to 4 and Alone 7 to 5, with 6 split each time. So, by this one judge, the setup buys a longer
script it would rather watch (17 beats against 10) and pays for it in clarity.[^abl]

The run logs show the setups worked differently. A Full run made 38 tool calls on average and ran its own checks
in every run, but loaded a skill through the Skill tool in only 9 of 18. Bare searched the web twice as often (14
searches and fetches against 7) and listed the most sources. The wrong numbers, though, look alike across setups.
Full, Bare and No gates all took a "20 km/h backwards" jam speed from one traffic experiment (Tadaki, 2013) and
credited it to another (Sugiyama, 2008). Many of the repo setups' wrong rows are a joke or closing line that
states a proposed hypothesis as fact, such as "every hic, you're a tadpole". That is my reading of the grader's
notes, not a counted category. The narrator's skills ask for wit and a take on every fact, which invites lines like these.[^abl]

![Tool calls per run by kind, for each setup.](figures/p6_process_by_arm.png)

*Figure 17. Mean tool calls per run, by kind. Data: `blog/figures/p6_process_by_arm.csv`, from the runs' saved
streams.*

Keep the limits in view: scripts only, one model, six questions, a grader from the same model family as the
writers, and an Alone prompt that spelled out the rules. Limitations goes through each.

### Where Showtime did worse

Showtime isn't the cheapest tool. Fliki costs $0.16 a video at a plan's full allowance ($1.87 if its 180 minutes
are yearly), and Pictory ($0.48) costs about the same as a Showtime film with a music take ($0.45); only AI video
and hiring cost far more.[^cost] It is slow: a render from scratch takes 67.5 to 194.5 minutes, where stock tools
return a video in minutes.[^render] It draws one look, lit pixel art with simple 3D. Viewers watched a median 36%
of each film, and the five Reels drew 7 shares in all.[^ig] None of the 112 scripts passes every check.[^gates] Only 11 of 26 "ready" verdicts from the
reviewer held up,[^rev] and the preview differs from the renderer on 1 film in 5.[^det]

Against plain Claude Code on six new questions, Full had more numeric errors per script (1.44 against 0.83, a gap
within the noise), cost more than ten times as much ($2.20 against $0.19 a run), and lost all 18 clarity
comparisons. Its scripts carried the most machine-writing tells of any setup (3.6 errors from `tells.py` against
1.3 for plain Claude), although that scanner is one of Full's own checks.[^abl]

## Limitations and threats to validity

Here is what could make the results above wrong, grouped by the result each problem touches, with how much I
think it matters.

### I graded my own system

The checks are rules I wrote. The reviewers are the same model family that wrote the films, and I decided which
films counted as finished. The 107 films are also the films I tuned the skills on, so they are a development set:
they describe what the system did, and they can't tell you how it would do on questions it hasn't seen. That is
why I ran the held-out comparison at all. The checks in Table 2 were re-run with rules added after most films were
made, so that table mostly measures films against rules that didn't exist when they were written, and it makes
them look worse than they were under their own rules.[^gates]

### Two baselines I did not run

The product track asks for two baselines: the strongest existing system run on my own tasks, and the by-hand
workflow timed before the tool changed it. I did neither in full.

The other tools (AI video models, explainer generators, a freelance animator or a studio) are compared by their
published prices and documented limits. None of them was run on my six held-out questions. The only system run on
those questions is plain Claude Code in an empty folder ("Alone"). A price list can also miss what a usable video
really costs, in either direction: retries push it up, while unused allowance or a sale pushes it down. The
AI-video "one take" figure is a floor nobody reaches.[^cost]

I also never timed making a film by hand. The 125% tier planned one hand-made film, and I didn't make it. So every
comparison with hand work rests on published rates, and this post doesn't measure whether Showtime is faster than
doing the job by hand.

### The comparison was graded by a model

Every grade in the controlled comparison comes from a model of the same family as the systems it grades, and so
does the preference judge. People haven't graded anything yet. The blank sheets for two human fact-checkers (with
a third of the scripts graded by both) and for ten blind readers are ready in `eval/`, but they're empty. A grader
from the same family as the writers may share their blind spots and miss errors a person would catch.

The answer keys have their own problem. A model drafted them after the runs had started, against my own plan, and
I haven't checked them myself. A second, independent model session checked them against the sources. It found no
wrong numbers, but it did find five "common wrong answer" entries that could mark a correct statement wrong. By the
grader's notes, those entries touch only one graded script: two rows in a No hooks script that give 23,000 years
for a mammoth-tusk boomerang now dated to about 40,000. Dropping those rows would push the wrong-number counts
further under the floor and change no conclusion.

The test was also too small for its main question. Six questions give a wide interval, and the primary metric
(numbers wrong in value, unit or thing counted) hit its floor, so the test could not have found a difference in
wrong numbers even if there is one. Read its answer as "no difference found". It can't show that the setups are
equal.

A few design choices limit what the comparison covers. The prompts differ: Alone's spells out the format's rules,
including primary sources, while the repo setups' prompt leaves those to the repo. That is fair to the product as
people would use it, but it means Alone is plain Claude with a good prompt, which is a stronger baseline than plain
Claude with none. The runs used one model at one effort level and stopped at the beat sheet, with no frames and no
sound, so they say nothing about the rest of the pipeline. And the No gates setup leaks: its skills still name the
checks I deleted.[^abl]

### Things I barely measured

The claim that matters most for a film that promises one exact number is that the number is right, and my
evidence for it is thin: a string match and a keyword script over one night's reviews. Neither says how often a
film states a wrong fact.[^nl][^faults] Nobody listened to the sound in that review, person or model.[^rev]

The cost and time numbers have smaller gaps. Music spend is a range, because the ElevenLabs API reported credits
for only some takes.[^credits] The split between drawing and encoding time rests on three films. The Claude costs
are API-equivalent prices that miss sessions outside this repo folder, including the cloud render machines and the
separate coding agent that set them up, and the time figures have the same gap.[^claude] All of these push my
cost and time figures down, so read them as lower bounds.

### What may not carry over

The determinism test compared the main thread with a worker thread on one machine and one Node version. The
masters were made differently: partly drawn on remote 64-core machines and merged through the segment cache, and
the render reports name two Node versions (8 on v24.6.0, 95 on v20.19.4). The cache depends on a frame coming out
the same on every machine and version, and that is untested.[^det][^render][^d053] The render reports don't name
the machine; my analysis ran on an Apple M2 Max.[^env] If frames do differ across machines, a master merged from
segments drawn in different places could mix two slightly different renderings, and nothing I measured rules that
out.

The skills are written for one channel, and I haven't tried the setup on a second. The audience numbers come from
five Reels I picked, read once, 6 to 29 hours after posting, and the account restriction and the 17-minute posting
burst are mixed into every one of them.[^hist]

## Which goal I reached, and what changed

Showtime is the project I proposed on 28 October; I didn't switch. What I built is the pipeline described above
and 107 films.

Before the runs I wrote down goal tiers at 75%, 100% and 125%. I reached the 75% tier, with one
large gap: its 54 blind-graded runs were graded by a model, not by people. The system description, the demo and
the measurements on existing films are done, and the comparison ran with its confidence interval. The runs in each
tier compare setups on the same questions: Full
(Showtime as built), Bare (the toolkit and one example film, with the method files removed) and Alone (the same
model in an empty folder).

| Tier | What it asked for | Done? |
|---|---|---|
| 75% | Demo and numbers on existing films, plus 54 blind-graded runs of three setups, with a confidence interval | Yes, but graded blind by a model; people's grades pending |
| 100% | Twelve questions (108 runs), more setups and baselines, a second grader, a number-to-ledger script | Partly: the No hooks and No gates setups (36 more runs) and a cheap number-to-ledger check; not twelve questions, the other tools or a second grader |
| 125% | Also Veo 3.1, a muted recall test, and how local an edit stays | No |

*The 125% tier also named a Gemini baseline, a hand-made film and hashed answer keys; none was run, except that the held-out answer keys were hashed (`eval/heldout-questions.md`).*

The plan changed twice. On 3 December, when the paid runs looked unaffordable, I re-scoped to a systems
description plus a measurement study, and did what the existing data allowed for free:

- a cost breakdown for all 107 films, and the Claude usage split by day and by film (Figures 8-10, with the
  by-day and by-date charts in `figures/fig07_claude_cost_by_day.png` and `figures/fig09_usage_vs_date.png`);
- time per film from the session logs (Figure 13);
- the reviewers' fix items counted by category, and a number-to-ledger string check, the cheap version of the
  script in the 100% tier (Figure 11);
- all seven checks re-run over 112 scripts (Table 2);
- the determinism probe on five films, with the browser preview;
- the one Instagram read (Figure 12).

Then I changed my mind and ran the comparison anyway, on 3 and 4 December, on my Claude plan: a pilot, the 54 main
runs and 36 for the middle setups. All 90 were graded by the model fact-checker and judged in pairs (Table 3,
Figures 15-17).[^abl] Two things departed from the plan: the answer keys were written after the runs started
instead of before, and the grading was done by a model instead of people.

The write-up changed too. My first framing treated the project as a test of whether the setup makes the number on
screen come out right. I dropped that framing while the runs looked unaffordable. Now that they've run, their
answer (no measurable difference in wrong numbers, and plain Claude no worse) is a reason to keep the post about
the tool and what it costs, since the data doesn't support a claim that the setup makes numbers more accurate.

## Links, demo and how to reproduce

The code, the data and the evaluation are in the repository:
[github.com/djordjeivanovic11/cs2680-showtime](https://github.com/djordjeivanovic11/cs2680-showtime).

The public demo is the films themselves. They're on [whyarcade.com](https://whyarcade.com), and five of them went
out as Reels on the Instagram page [@whyarcade](https://www.instagram.com/whyarcade/). You can also watch the
code turn into a video on your own machine: the repository's README installs the plugin and renders five example
films from their source files. Four finished films to watch: [why do cats land on their feet?](https://www.youtube.com/watch?v=Nrpfcp1nNeM), [why is this shrimp hotter than lava?](https://www.youtube.com/watch?v=BQVAE3Nx33A), [why did america's cheapest car vanish?](https://www.youtube.com/watch?v=_9D2WFgEEjw) and [why do gta's cops never let go?](https://www.youtube.com/watch?v=jS1HIhGK70k). A fresh clone passed `npm ci`, 365 tests and the determinism check on 5 December.

`REPO.md` gives the command behind each number, the machine and software versions, and the workloads. From the
repo root:

```bash
python3 -I scripts/summarize.py             # data/*.csv -> data/summary.json
python3 -I eval/summarize_ablation.py       # 90 run logs + grades -> eval/ablation/RESULTS.md
python3 -I eval/compare.py --grader model   # the pre-registered paired test
uv run --no-project --with matplotlib==3.11.2 python -I eval/figures/make_figures.py
```

Every figure ships next to the CSV it plots. The catalogue measurements and the blog's image figures were
harvested from the full studio (`scripts/harvest.py`, `scripts/blog_figures.py`). The scripts and their outputs
are in the repository, but re-running them needs the studio's films, which are not public.

## How I used AI

### What I handed to AI

Claude Code wrote most of the code and the first drafts of the text. That covers the renderer, the drawing kit,
every film's research ledger, script and scene code, the skill files, the checks and hooks, the figure scripts,
and first drafts of this post and the poster. A second Claude session reviewed each film. ElevenLabs made the
narrator's voice and some of the music. A separate coding agent set up the cloud render machines.[^d053] In the
controlled comparison, Claude sessions did the runs, drafted the answer keys, fact-checked every script and judged
the pairs. I wrote down the test and its pass rule before the first run.[^abl]

### What I did myself

I designed the setup around the model: which skills exist and what each one is for, when the hooks fire, and
which checks a film has to pass. I set the quality bar. Most of the rules came from me watching a film and saying
what was wrong with it (for example, a spoken line shared with another film counts as an error), and Claude wrote
each rule into the skills.[^d066] I watched the films, deleted the weak ones and approved every post.

### Where it helped

About 85 of the 107 films were finished in three days on a render pool.[^hist] I couldn't have written that much
scene code, research and checking by hand in a semester.

### Where it misled me, and how I caught it

The most common failure was a film Claude treated as done that I wouldn't post. My very first film, on why ice
floats, was a dull topic drawn in programmer-art pixels, and I deleted it. Later a rebuilt blind-spot film turned
into a test card with instructions on it, and I deleted that too.[^hist] I also threw out an illustrated look for
an earlier film because it looked horrible, and switched to lit pixel art.[^d039] I caught all of these the same
way: by watching the renders.

Bodies were the next problem. Hands bent the wrong way, a thumb passed straight through a coin in the coin-flip
film, a chameleon didn't read as a chameleon, and an elephant's ear passed behind its front leg. I found these by
stepping through the frames one at a time. The fix became a release rule: reference photos for every creature,
and a frame-by-frame check of every shot with a hand in it.[^anat]

Four wrong or badly sourced numbers made it into finished films (the ones listed under "Is the content right?").
The writing session let them through. The reviewer sessions caught them, not me, and I checked each fix against
its source.[^faults]

The reviewers had their own failure: their "ready" verdicts were too generous. Only 11 of 26 held up, and none
covered sound. I didn't see this until I counted the fix lists against the verdicts for this post.[^rev]

The checks also can't see an audience. Three GTA VI films and the Yugo passed every check in place at the time,
and I posted them within 17 minutes on 16 November to catch the game's launch. The two built on fan trivia, the
name and the cop bug, did worst.[^hist] Every check looks at the film itself, and none of them can tell whether strangers will care; only the Instagram
numbers showed me that.

Claude also overreached in writing about the project. Its first draft of this post and the poster was built around
a research question I never tested, phrased like a lab result. Reading it back, I saw it claimed more than my data
could carry, so I had Claude redo both around what the tool is and what I measured.

Two bugs nearly spoiled the comparison. "Safe mode" sounded like a clean session, but the first pilot run still
loaded one of my own CLI plugins. The runner's start-up check caught it, I threw the run out, and every later
session ran with the plugins switched off. The second bug left some blind claim sheets empty, because they were
built while a run was still writing. I rebuilt them and checked every sheet against its final script.[^abl]

Last, Claude described my own system wrongly. A brief it wrote for these notes said the renderer was HTML-based.
A later pass over the render code caught it, and I checked: the renderer is a JavaScript framebuffer running in
Node, and the browser is only the preview. The notes now carry a correction.[^arch1]

Looking back over these, I caught most of them by looking at an output myself: a render, a frame, a count. The
rest were caught by a check or a second session, and I verified the fix.

### What it cost

Claude Code ran on the $100/month Max plan I already had, with nothing extra per film.[^plan100] For context only,
since this is not money I paid: the logs show about $5,400 of usage at API prices across all logged days, $2,295
of it in the film window of 12 to 30 November.[^claude] ElevenLabs used 50,320 credits for narration across 107
films and between 18,140 and 57,240 for music (the API didn't report every music take).[^credits] At the Creator
plan's list price per credit, that is about $9 for voice and $3 to $10 for music.[^cost] The controlled comparison
used $158 of Claude usage at API prices for its 90 runs and $18 for the model fact-checking, on the same plan. The
pairwise judge was capped at $27, and its cost was not logged.[^abl]

## What it adds up to

With the skills, hooks, checks and reviewers in place, Claude Code made 107 sourced, narrated one-minute films in
about four weeks. The median film cost $0.28 in paid inputs ($0.45 with an ElevenLabs music take) on top of my
fixed $100/month plan. On one machine, the same code drew the same frame in all 100 sampled pairs. Every on-screen
number the check could read appeared, as a string, in its film's ledger, and a second Claude session caught four
wrong numbers the first one let through.

The project hasn't shown that the setup beats a plain coding agent, or that strangers send the films to friends:
the five Reels drew 7 shares. I tested the first question with 90 runs on six new questions, graded blind by a
model. The setup did not make fewer wrong numbers. Plain Claude was cheaper and judged clearer, while the setup's
scripts were the ones the judge would rather watch. What the setup adds beyond the script is the rest of the
pipeline: the frames, the sound and the render that turn a script into one of the 107 films, which plain Claude in
a folder does not do. The next thing to find out is whether people grade the scripts the way the model did.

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
[^ledger]: `films/why-arcade/pistol-shrimp/research/ledger.md` (private studio repository, not included) rows L1 (at least 5,000 K, shown as at least 4,700 °C; Lohse, Schmitz and Versluis, Nature 413, 477-478, 2001) and L6 (Kilauea lava about 1,170 °C, USGS); the meter (start 1,170, label "lava, °c", climbing to 4,700) in `films/why-arcade/pistol-shrimp/short.js`; beat b5 in the same file; the scene call in `films/why-arcade/pistol-shrimp/scenes/s05-bubble.js` (trimmed: the camera switch and one option removed); `swellCam` in the same scene file (trimmed: the `off`, `el` and `mix` options removed; `CUT5A` = 3.0); `poster/SOURCES.md`.
[^timing]: `poster/process/time/frames.json` (bpm 98; b5 starts at 28.776 s, b6 at 36.122 s; frame 1,860 = t 31.0 s) and, in the private studio repository (not included), `films/why-arcade/pistol-shrimp/audio/timing.json` (voice b5 runs from 28.976 to 35.416 s) and `audio/voice-durations.js` (b5 measured at 6.44 s).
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
[^claude]: Every logged session in this repo from 1 November to 3 December comes to about $5,400 at API prices; 1 to 11 November ($3,038) was mostly building the toolkit. Spread over all 114 folders, toolkit and website work included, the film window comes to $20.13 a film (the dashed line in Figure 10). `data/claude_usage_summary.json` (window 2026-11-12 to 2026-11-30, $2,295.10; 114 folders, $20.13 all-in; 102 films with direct attribution, median $5.35, Q1-Q3 $0.54-$21.82, max $148.07; direct share 0.583; the rule: a session is charged to a film when that film makes up at least 60% of the film-folder mentions in its tool calls; the note that cloud-machine and other-agent sessions are missing); `data/claude_usage_by_day.csv` (all logged days $5,400.74: 1-11 Nov $3,037.75, window $2,295.10, 3 Dec $67.89; peak $829 on 13 Nov; chart `blog/figures/fig07_claude_cost_by_day.png`; totals printed by `scripts/blog_figures.py`), `data/claude_usage_by_film.csv`; made by `scripts/claude_usage.py`. Folder count: 112 with `short.js`, plus `nostril-blocked` (ledger, no script) and `scout`. Cross-check: `data/claude_cost_estimate.json` ($2,082.51 over 12-18 Nov / 107 = $19.46).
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
[^abl]: `eval/ablation/RESULTS.md` (generated by `eval/summarize_ablation.py`; model `claude-opus-5-5`, effort high, frozen commit `f236f5b5`, Claude Code CLI 2.1.325, run order seed 2680; tables 1-6 there give every number in Table 3 and the claims). Runs: `eval/ablation/runs.csv` and `eval/ablation/runs/<run>/` (prompt, argv, saved stream, start-up record, output); 90 of 90 isolation ok; one pilot run that leaked a plugin into the Alone setup was discarded and re-run; the fix and the history in `eval/README.md`, "What happened in the runs". Prompts: `eval/prompts/repo_arm.txt` and `eval/prompts/alone.txt`. The test (claims C1-C4, primary metric, floor rule, bootstrap): the docstring of `eval/compare.py`; questions in `eval/heldout-questions.md`. Grades: `eval/ablation/scores/factcheck/sheets_model/` (model fact-checker, `eval/factcheck_model.py`, 90 of 90 parsed, $18.25 logged in `model_runs.csv`), tallied in `eval/ablation/scores/factcheck.csv`, tested in `eval/ablation/scores/compare_model.csv` (`compare.py --grader model`); the exploratory error-share intervals in RESULTS.md §4b. Twelve wrong-value numbers: the `wrong-value` rows of the model sheets (no `wrong-unit` or `wrong-thing-counted` on a numeric claim). Answer keys: kept outside the repository, SHA-256 hashes taken 2026-12-03 23:12 UTC before any grading. Pairwise: `eval/ablation/scores/pairwise/judge/judge-claude-opus-5-5.csv` (108 judgements, 18 pairs per comparison in both orders, cap $0.25 each), tallied in `eval/ablation/scores/pairwise.csv`. Process: `eval/ablation/scores/run_process.csv` (`eval/analyze_runs.py`). Tells: `eval/ablation/scores/scanner_summary.csv` (`eval/score_scanners.py`, the `norm` scan). Run cost: sum of `total_cost_usd` in `runs.csv`, $158.22 (API-equivalent, on the subscription plan). Figures 15-17: `figures/p1m_errors_model_graded`, `p3_pairwise`, `p6_process_by_arm` (`.png` and `.csv`), made by `eval/figures/make_figures.py`.
[^d053]: my decision log entry D-053 (private studio repository, not included; render pool of three 64-core VMs; setup by another coding agent).
[^d066]: my decision log entry D-066 (private studio repository, not included); `skills/character/` (the shared-line rule) is in the plugin, `pixel-studio/`.
[^d039]: my decision log entry D-039 (private studio repository, not included; the illustrated Azorian look rejected, lit pixel art adopted).
[^anat]: `pixel-studio/skills/world-builder/references/anatomy-and-motion.md` (the coin-flip thumb, hand rules, the chameleon and the elephant's ear, reference photos and frame-by-frame review).
[^rev]: `summary.json:reviews` (85 overnight films, 26 "ready for the owner" (the review agent's label for ready to ship), 11 of them with zero open items, 0 listened by a person); the review reports are in the private studio repository, not included.
