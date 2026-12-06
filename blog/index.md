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
and you have a video.

This post is mostly about that idea: how a few text files become an animated, narrated film. It follows one frame,
frame 1,860 of the shrimp film, from the question to the finished MP4. Then it says what the whole thing costs,
where it fails, and whether the AI setup I built around it was worth it.

The project is called Showtime. It's a Claude Code plugin: you give it a "why" question, such as "why can owls
turn their heads 270 degrees?", and it gives back a one-minute vertical animated film with a narrator, music and
one exact number that has a written source. Over about four weeks I built it and made 107 finished films with it,
all 1080x1920 at 60 frames a second, with a median length of 69.6 seconds.[^cat] If you want to see what the code
produces before reading how, four of them are on YouTube: [why do cats land on their feet?](https://www.youtube.com/watch?v=Nrpfcp1nNeM),
[why is this shrimp hotter than lava?](https://www.youtube.com/watch?v=BQVAE3Nx33A),
[why did america's cheapest car vanish?](https://www.youtube.com/watch?v=_9D2WFgEEjw) and
[why do gta's cops never let go?](https://www.youtube.com/watch?v=jS1HIhGK70k). The shrimp film is the one this
post takes apart; [this link](https://www.youtube.com/watch?v=BQVAE3Nx33A&t=31s) starts it about 31 seconds in,
near frame 1,860. The rest are at [whyarcade.com](https://whyarcade.com).

![Twelve film covers: owl, octopus, chameleon, zebra, giraffe, rubber ducks, Saturn, Neptune, move 37, Yugo,
roller coaster, Pisa, each labelled with its length in seconds.](figures/fig03_covers.png)

*Figure 1. Twelve of the 107 films, each with its own world and hero (46.5 to 75.0 s). Data:
`figures/fig03_covers.csv`.*

## The problem: a good explainer minute is expensive, and the cheap ones can't be trusted

A minute of animation like this costs about $3,000 from a freelancer, and a studio's median quote is $9,680 with
six to nine weeks of work.[^hire] At that price nobody makes one a day.

The cheap routes each lose something. An AI video model (Veo 3.1, Kling, Runway) costs $7.20 to $24 a minute for
one take,[^cost] but a clip lasts 8 to 10 seconds, so the hero and the world drift from one clip to the next, and
words on screen come out as pixels, often misspelled. A stock-clip generator (Fliki, Pictory, InVideo AI) costs
cents, because it cuts existing footage to a script, and for the same reason it can't draw how a thing works.
Code-to-video frameworks (Remotion, Motion Canvas, HeyGen's HyperFrames) give the same frames every time, but you
write and draw every scene yourself. HyperFrames is the closest thing to Showtime: it ships skills that teach a
coding agent to write HTML scenes. Research systems such as Code2Video and TheoremExplainAgent have agents write
Manim lectures about theorems.

None of these routes writes down where a number came from, and none goes from a question to a narrated film on its
own. Table 1 sets them side by side. Every cell except Showtime's row comes from the vendors' documents or papers,
collected in `notes/related-work.md`; I ran none of the other tools.[^rw]

| | Sources for the claims | Redraw a frame exactly | Change one beat alone | Narration and music | Cost of one 60 s film |
|---|---|---|---|---|---|
| **Showtime** | a ledger per film | yes, same machine (below) | yes | yes | $0.45 + plan |
| HyperFrames + coding agent | whatever the agent looks up | yes (vendor's claim) | yes (code) | via HeyGen's paid models | free renderer + agent usage |
| Remotion, Motion Canvas | none; you write the content | yes | yes (code) | you add it | free for individuals; your time |
| Code2Video, TheoremExplainAgent | the theorem or lecture | yes in principle (Manim) | yes (code) | lecture narration | API usage; horizontal lectures |
| Veo 3.1, Kling | none; words drawn as pixels | no | regenerate the clip | generated per clip | $7.20-24 per take |
| Fliki, InVideo AI | LLM script, no ledger | not stated | by text command | AI voice | $0.16 (up to $1.87) to $9.23 |

*Table 1. What each route offers, from documents, not runs (Showtime's row excepted).*

Code-to-video renderers already exist, so the renderer is not what's new. What I couldn't find in one place is the
whole path: an agent that researches the question, writes down a source for every number, writes the script and
the drawing code, and hands it to a renderer that turns it into a finished film with a voice and music.

## How code becomes a video

A question goes in. Claude Code researches it and writes three kinds of plain text file into the film's folder:

1. a research ledger that lists every number with its source;
2. a beat sheet, `short.js`, that lists the film's moments with their on-screen words and the narrator's lines;
3. the scenes, JavaScript functions that can draw the picture for any time t.

From there on, code does the work. An ElevenLabs voice speaks the lines, and a planner measures each recording and
fits the beats around it. The renderer then asks the scenes for every frame of the film, 60 per second, draws them
in parallel, and ffmpeg (the standard command-line video tool) stitches the frames and the sound into an MP4.
Figure 2 draws that path. The steps below walk it with frame 1,860 of the shrimp film.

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

The rule is that every claim on screen maps to a row like this one. The 107 films have at least 1,041 ledger rows
between them.[^ledgerrows]

### Step 2: the beat sheet, `short.js`

Next, Claude writes the script, and the script is itself a JavaScript file. It's a list of beats. A beat is one
moment of the film, a few bars of music long, with a few words on screen (the plate) and one line for the
narrator. The median film has 12 beats.[^cat] This is the shrimp film's fifth:

```js
{ id: "b5", beats: 12, plate: ["bubble"],
  say: "The bubble swells, then the sea crushes it. That bang is the bubble, not the claw." }
```

`beats: 12` counts beats of the music, so the word does two jobs here: a beat of the script is a moment, and this
one lasts 12 beats of the song. The film's music runs at 98 beats a minute, so b5 lasts about 7.3 seconds, from
28.8 s to 36.1 s.[^timing] The same file sets the meter, the live number in the corner. In this film it starts at
1,170 under the label "lava, °c" and climbs to 4,700.[^ledger]

There are no seconds in the beat. Scenes refer to beats by name ("the start of b5"), and a planner turns the beat
sheet into times later, once it knows how long each spoken line really takes. If a line gets re-recorded and runs
longer, the beats move and the scenes move with them.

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

`B("b5")` looks up the time at which beat b5 starts, which is how a scene stays tied to its beat instead of to a
fixed second. The camera aims at a point between the shrimp's eyes and the bubble. When b5 begins it sits 9.8
units back from that point, and over the next 3 seconds it eases in to 9.0. At t = 31.0, about 2.2 seconds into
the beat, it has made most of that move. On screen this is a slow push toward the bubble, and in the code it is
one distance that depends on t. Figure 3 puts the three files next to the frame they produce.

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

Because of the rule, any frame can be drawn on its own, in any order, on any processor core, and come out the same.
Ask for second 31 twice and you get the same 360x640 picture, byte for byte (I tested that; see "Is the same frame
really the same?" below).[^det] The rule pays off in two ways. A single frame can be redrawn to check it, without
rendering the film around it. And the render can be cached: the renderer splits the film into segments, runs of
frames drawn by the same scene, and gives each a cache key that hashes the engine, the kit, the film's files and its
timing. Edit one scene and only that scene's segments are drawn again.[^arch6]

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
is, and it can safely move forward exactly that far without passing through anything. When the distance gets close
to zero, the ray has hit the shrimp. This method is called sphere tracing. How the distance changes around the hit
point tells the renderer which way the surface faces (its normal), and the lighting needs that next. Figure 4 shows
the shrimp as one of these functions, before and after lighting.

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
larger", are part of that layer too: the film shows the snap in slow motion and the bubble bigger than life, and it
says so on screen.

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
them in order, encodes the H.264 video and adds the sound track.

Motion comes from the same rule. Nowhere does the code say "move the camera a little each frame". Each frame works
out where the camera, the shrimp and the bubble are at its own t, and since t grows by a sixtieth of a second
between one frame and the next, the positions change smoothly. Figure 7 shows eight frames of the shrimp film; the
same scene functions drew all of them. The camera, the light and the drifting particles change on every frame. Flat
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
planner lays the lines on the beats. Each line starts a fraction of a second after its beat begins, and if it would
still be playing when the next line is due, the planner lengthens the beat by whole beats of music, so the cuts
stay on the music. The result is `audio/timing.json`, the single clock that the scenes, the on-screen words and the
mixer all read.

For b5, the recorded line is 6.44 seconds long. It starts 0.2 s into the beat, at 29.0 s, and ends at 35.4 s,
before b6 begins at 36.1 s, so b5 didn't need to grow. At t = 31.0 the narrator is about two seconds into "The
bubble swells, then the sea crushes it."[^timing]

The music is an ElevenLabs take in 45 of the 107 films; the rest, the shrimp among them, use music composed in code
or library cues. A mixer places the narration, the music and the sound effects on that same clock and turns the
music down whenever the narrator speaks (ducking).[^credits] The renderer refuses to encode a film without the mix,
so nothing ships silent. In the end, 103 of the 107 masters land within 0.1 seconds of their planned length.[^plan]

### Try it yourself

The repository ships five finished films as source (their code, ledgers and sound mixes), so you can watch the code
turn into video on your own machine with no API key:

```bash
git clone https://github.com/djordjeivanovic11/cs2680-showtime.git
cd cs2680-showtime/pixel-studio && npm ci
mkdir ../demo-project && cd ../demo-project && git init
node ../pixel-studio/scripts/init.mjs --examples

node toolkits/pixel-space/preview/serve.mjs films/why-arcade/owl-head-270            # scrub it live in a browser
node toolkits/pixel-space/tools/short-frames.mjs films/why-arcade/rubber-ducks --at 0,12.5,30.2 --out stills
node toolkits/pixel-space/render/render.mjs films/why-arcade/rubber-ducks --no-remote  # the full MP4
```

The full rubber-ducks render (2,790 frames) took 9 minutes on my laptop from a fresh clone. Open any file in
`films/why-arcade/rubber-ducks/scenes/`, change a number, and render a still again to see what it does.

### Five ideas that make this work, in any language

Strip away the shrimp and the pipeline rests on five ideas. None of them needs my code; you could build them in
Python, Rust or a shader.

- **Make the picture a function of time.** If frame f depends only on t = f / 60, frames can be drawn in any
  order, in parallel, cached, and redrawn one at a time to check. Animation then comes free: write where things
  are at time t, and motion follows.
- **Time by named moments, not seconds.** Scenes say "the start of b5", and a planner turns names into seconds
  late. Changing one moment's length moves everything after it, and nothing breaks.
- **Let the recorded voice set the clock.** Measure each spoken line and stretch the beats around it, in whole
  beats of music, so speech, cuts and music stay together.
- **Draw small, scale by a whole number, put the type on top.** A 360x640 canvas is cheap to draw and reads as
  pixel art after a 3x nearest-neighbour scale; words drawn afterwards at full size stay sharp.
- **Shapes as distance functions.** A whole creature can be a few dozen lines of maths, with no modelling tool,
  which is exactly the kind of thing a coding agent can write and revise.

## Where the AI sits, and the setup around it

Claude Code writes steps 1 to 3: the ledger, the beat sheet and the scenes. Everything after that is code. On its
own, a model writing film after film drifts into habits (at one point eleven films ended on the same spoken line)[^auto],
so it works inside a setup I designed:

- **Skills**, method files for each part of the job (research, the script's words, the first three seconds, how
  the narrator talks, building the world, sound). Claude keeps each skill's one-line description in context and
  loads the full file when a stage needs it. The studio has 31; the public plugin ships 21.[^skills]
- **Hooks**, shell commands Claude Code runs at named events. When Claude saves a film's `short.js`, a hook runs
  the word and character checks and shows Claude their warnings, and it fixes them before going on.[^arch4]
- **Checks**, free local scripts: the beat plan, the pure-function rule above, words that sound machine-written,
  platform rules, creativity and the narrator's character.[^gates]
- **A reviewer**: after a film is rendered, a second Claude session, started without the chat history, looks at
  its frames and writes a numbered fix list.
- **Me**: I see the cost estimate before any money is spent, watch every film, and approve every post.

For each film the pipeline leaves a 1080x1920, 60 fps MP4 with narration and music, a cover for each platform and
draft captions, all made from the same folder of text files.

## How I evaluated it

I have two kinds of evidence.

**The 107 films I already made.** Making a film leaves records: the renderer writes a report with its timings,
ElevenLabs reports the credits it charged, and Claude Code logs every session. I collected those, re-ran the free
checks on 3 December,[^gates] tested whether frames come out the same twice, and read Instagram's numbers for the
five films I posted.[^ig] This shows what the system does and costs. It can't show that the setup beats anything,
because I tuned the setup on these same films.

**One controlled experiment.** To test the setup itself, I gave six new "why" questions, ones no film had touched,
to five versions of it, from the full setup down to plain Claude Code in an empty folder, three times each: 90 fresh
sessions on 3 and 4 December. This is the only part of the post with a control and inputs the system never saw. Its
big weakness is that a model graded it, not people.[^abl]

The metrics are dollars per film, time per film, whether a frame comes out the same twice, whether the numbers are
right, and, for the posted films, how long people watched. Per-film numbers are medians with quartiles (half the
films fall between them). Every number comes from a file or command listed under Sources, and each figure's data
sits next to it as a CSV.

## Results

### What does a film cost?

The median film needed $0.28 of inputs that cost money per film: the narrator's voice from ElevenLabs and the
computer time to render it, priced at cloud rates. A film that also used an ElevenLabs music take came to about
$0.45. On top of that I pay $100 a month for my Claude plan, a flat fee whatever the number of films.[^cost][^plan100]

| Part | Per film | How I know |
|---|---|---|
| Narration (ElevenLabs) | $0.07 | logged: median 379 credits over 107 films |
| Music (ElevenLabs) | $0 to $0.19 | estimated: $0 for the 62 films with music made in code or library cues; up to the pre-generation estimate for the 45 with a take, because the API reported only some music credits |
| Render compute | $0.20 ($0.15 to $0.53) | estimated from the 3 films rendered from scratch (2.43 to 8.47 core-hours) at cloud rates; good to about a factor of two |
| Claude Code | $0 extra | my $100/month plan[^plan100] |

Across the 107 films the middle half cost between $0.26 and $0.46, and the most expensive $1.25.[^paid] A single take
of a minute from an AI video model costs at least $7.20, and one freelance minute ($3,000) would pay these inputs for
thousands of films (Figure 8).[^cost]

![Cost of one 60-second video by route, on a log scale.](figures/fig05_cost_per_video.png)

*Figure 8. Log scale; bar = central value, line = low to high. Showtime's bar is logged voice credits plus estimated
music and render; every other route is an estimate from published prices. Data: `figures/fig05_cost_per_video.csv`.*

The flat plan hides how much work the model did. Priced at Anthropic's API rates, the Claude Code sessions in the
film window (12 to 30 November) come to $2,295, and the median film had $5.35 charged directly to it (102 films with
sessions; Figure 9). I didn't pay this, but it means that at API prices the model would cost far more per film than
the voice, music and render together.[^claude]

![Claude Code usage per film, sorted, on a log scale.](figures/fig08_claude_cost_per_film.png)

*Figure 9. API-equivalent usage charged directly to each of 102 films, sorted, log scale; dashed line = all-in
average. Not money paid. Data: `figures/fig08_claude_cost_per_film.csv`.*

### How long does a film take?

The median film took 42 minutes of agent activity, spread over 3.1 hours from first logged event to last. I typed
177 prompts across all main sessions in the film window, fewer than two per finished film, because batch sessions
worked on many films at once. My watching and judging isn't logged.[^sess]

Rendering is the slow part. Three films were rendered fully from scratch with three worker threads: the whole run
took 67.5 to 194.5 minutes, and in two of them drawing frames was 93% and 97% of that time (Figure 10). The other
masters reused cached frames or were drawn on remote machines; their median whole run was 24.5 minutes.[^render]

![Render time: (a) three films rendered from scratch, split into drawing, encoding and other; (b) encode and whole
run for 101 masters made from cached frames.](figures/fig11_render_time.png)

*Figure 10. (a) The three films rendered from scratch; rain-smell's "other" time (loading, planning, waiting for a
slot) is lumped together by the renderer's timers. (b) The 101 masters made from cached frames. Data:
`figures/fig11_render_time_cold.csv`, `fig11_render_time_warm.csv`.*

### Is the same frame really the same?

Yes, on one machine. On five films I picked 20 frames each, drew every frame in Node's main thread, then again in a
fresh worker thread in reverse order, so no frame could borrow anything from the one drawn before it, and hashed the
360x640 picture. All 100 pairs matched byte for byte (Node v20.19.4).[^det] The test doesn't cover the frame with
the text drawn on, the encoded MP4, or a second machine.

The browser preview I use to scrub through films matched the renderer on 20 of 20 frames for four films, but
differed on 11 of 20 for one (octopus-hearts). Masters aren't made in the preview, so published films aren't
affected, but the scrubber can show a frame the render won't produce.

### Are the numbers right?

I can't say how often a film states something wrong; both of my checks are weak. On 14 November a fresh Claude
session reviewed 85 finished films and wrote 277 fix items. Four were real number faults that had reached finished
films: a meter read "flips 2,400", which isn't in the coin-flip ledger; a bombardier-beetle number rested on a news
article instead of a primary source; a cited page for the Pisa tower was off by one; and one film had a wrong height
label.[^faults] A text search found each film's answer number in its own ledger for all 102 films where the answer is
a number,[^nl] but 40 of those are one- or two-digit numbers that would appear in almost any ledger, and a match only
says the string is in the file, not that the source supports the claim.

The reviewer was also too generous: of the 26 films it marked ready for me to watch before posting, only 11 had no
open items on its own fix list. It reads frames, so none of its verdicts covered sound.[^rev]

### Did the setup beat plain Claude Code?

No, not on new questions. The five versions were:

| Setup | What the session had |
|---|---|
| Full | the repo as built: skills, hooks and checks |
| No hooks | skills and checks on disk, but nothing loads them unless the agent decides to |
| No checks | skills and hooks, with the check scripts deleted (`nogates` in the data) |
| Bare | the drawing toolkit and one example film; no skills, hooks or checks |
| Alone | the same model in an empty folder with web search, and a prompt that spells out the rules, including a primary source for every number |

Each ran the same model (`claude-opus-5-5`, effort high) in its own fresh checkout, three times on each of six
questions (why fingers wrinkle in water, why we hiccup, why a boomerang comes back, why spiders don't stick to their
webs, why onions make you cry, why traffic jams appear from nowhere). Each wrote the ledger and the script and
stopped, so this tests the writing, not the pictures or the sound. A fresh Claude session then fact-checked every
claim against an answer key, with web search to open the sources, on sheets that hid which setup wrote them. I wrote
down the test and its pass rules before the first run.[^abl]

| Per script (mean over 18) | Full | No hooks | No checks | Bare | Alone |
|---|---|---|---|---|---|
| Cost (API-equivalent) | $2.20 | $2.38 | $2.15 | $1.87 | $0.19 |
| Wall-clock minutes (median) | 6.8 | 7.8 | 7.5 | 7.2 | 1.1 |
| Beats | 17.3 | 16.6 | 17.2 | 12.7 | 9.6 |
| Numbers wrong in value, unit or thing counted | 0.11 | 0.11 | 0.22 | 0.11 | 0.11 |
| Numbers no source supports | 1.06 | 0.94 | 1.28 | 0.83 | 0.56 |
| Share of numeric claims with any error | 28% | 27% | 35% | 31% | 15% |

*Table 2. 90 runs on six new questions. Fact-checking by a model, not people. Data: `eval/ablation/RESULTS.md`.*

![Model-graded numeric errors per script for the five setups.](figures/p1m_errors_model_graded.png)

*Figure 11. Numbers per script the model fact-checker marked wrong (black) or found no source for (hatched); circles
are single scripts. Data: `blog/figures/p1m_errors_model_graded.csv`.*

What that says, against what I predicted before the runs:

- **The full setup makes fewer wrong numbers than Bare.** Untestable. Across all 90 scripts only twelve numbers
  were outright wrong, so there were too few to tell setups apart.
- **Each layer earns its place.** Not supported. Removing the hooks didn't raise errors; removing the checks gave
  the most errors, but within the noise.
- **The full setup beats plain Claude.** The estimate goes the other way. Alone had the lowest share of numeric
  claims with an error (15% against Full's 28%), though that gap is also within the noise, and it cost a tenth as much.
- **A reader prefers Full's script over Bare's.** A model judge, shown each pair in both orders, split them 7 to 7.

The judge's other answers pull in opposite directions. Asked which script it would rather watch, it picked Full over
Alone in 16 of 18 pairs (Figure 12). Asked which was clearer, it picked Alone's in 18 of 18. So the setup buys a
longer script the judge would rather watch (17 beats against 10) and pays for it in clarity.

![The judge's preference between pairs of setups.](figures/p3_pairwise.png)

*Figure 12. "Which script would you rather watch?": share of 18 pairs per comparison, a model judge shown each pair
in both orders. Data: `blog/figures/p3_pairwise.csv`.*

The wrong numbers looked alike across setups. Several took a "20 km/h backwards" traffic-jam speed from one
experiment (Tadaki, 2013) and credited it to another (Sugiyama, 2008). Many of the repo setups' errors were a joke
or closing line stating a hypothesis as fact, such as "every hic, you're a tadpole". The narrator's skills ask for
wit, which invites lines like that.[^abl]

### Did people watch?

Some did, briefly. Five films went out as Instagram Reels and had 10,156 views between them. Between 25.5% and 33.9%
of viewers swiped away in the first three seconds, and the median film was watched for 36% of its length. All 7
shares went to the two films built as a story with stakes, the Yugo and the GTA 6 hotel leak.[^ig][^hist] These
numbers are weak: four of the five went up within 17 minutes of each other, on an account Meta had restricted the
day before, with 8 followers, and I have one read of them.[^follow]

### Where Showtime did worse

- **Cost.** Stock-clip tools are as cheap or cheaper: Fliki $0.16 a video, Pictory $0.48.[^cost]
- **Speed.** A render from scratch takes 67.5 to 194.5 minutes, where stock tools return a video in minutes.[^render]
- **Range.** It draws one look, lit pixel art with simple 3D.
- **Audience.** Viewers watched a median 36% of each film, and five Reels drew 7 shares.[^ig]
- **Against plain Claude** on six new questions, the full setup had more numeric errors per script (1.44 against
  0.83, within the noise), cost ten times as much and lost every clarity comparison.[^abl]
- **Its own checks.** On today's rules none of the 112 scripts passes every check, mostly because two checks arrived
  after nearly every film was made.[^gates]

## Limitations

- **I graded my own system.** The checks are rules I wrote, the reviewers are the same model family that wrote the
  films, and the 107 films are the ones I tuned the setup on. They describe what it did, not how it would do on new
  questions.
- **A model graded the experiment.** No person has graded anything yet; the blank sheets for two human fact-checkers
  and ten blind readers are in `eval/`. A grader from the same family as the writers may share their blind spots.
  The answer keys were drafted by a model after the runs started (my plan said before), hashed before any grading,
  and not yet checked by me.
- **The experiment was too small.** Six questions give wide intervals, and wrong numbers were too rare to compare.
  Read its answer as "no difference found", not "the setups are equal". It covers scripts only, one model, and an
  Alone prompt that spelled out the rules, which makes Alone a stronger baseline than a bare prompt would be.
- **Two baselines are missing.** The course asks for the strongest existing system run on my tasks and the by-hand
  workflow timed. I ran neither: other tools are compared by published prices, and I never timed a film by hand.
- **Number accuracy is barely measured.** A string match and one night's review can't say how often a film states a
  wrong fact, and nobody listened to the sound in that review.
- **Costs and times are lower bounds.** Music spend is a range, the drawing-versus-encoding split rests on three films,
  and the logs miss sessions outside the repo folder, including the cloud render machines.[^claude]
- **Same frame, one machine.** Masters were partly drawn on remote machines and two Node versions, and merged through
  the cache, which assumes frames match across machines. That is untested.[^det][^render]

## Which goal I reached, and what changed

Showtime is not the project I first proposed. My proposal was a computer-use tool. I dropped it early for this,
because this was far more fun. So I never wrote goal tiers for Showtime, and the table below is how I would have
set them at the start, written now, looking back at what I expected then.

What I expected was a flat 2D tool: an agent that writes the code for 8-bit pixel-art videos, sprites on a flat
background, like the left panel of Figure 13. That alone already seemed cool to me, an agent making little 8-bit
explainers from a question. What I didn't expect was to get the look of 3D, with light, shadow and depth, and to
learn how a renderer really works on the way: shapes as distance functions, rays, light rounded into pixel-art
shades.

![Left: the shrimp moment drawn as flat 8-bit pixel art, with sprites, a small palette and hard outlines. Right: the
same moment from the real film, lit 3D pixel art.](figures/fig19_flat_vs_lit.png)

*Figure 13. The same moment twice. Left: a flat 8-bit version, drawn for this post by `scripts/eightbit_shrimp.mjs`
on a 108x192 canvas and scaled up 10x, to show the look I set out to make. Right: frame 1,860 of the real film.*

| Tier | What I would have proposed | Reached? |
|---|---|---|
| 75% | An agent that turns a "why" question into a short flat 2D 8-bit video: pixel sprites, on-screen words, one sourced number, music, all drawn by code | Yes. Flat sprites are still in the kit, on their own 8-12 fps clock (Step 5) |
| 100% | The same with the look of 3D: lit, shaded, shadowed shapes with depth, shapes and anatomy that read correctly, and the same frame every time | Yes, except human bodies (below) |
| 125% | Run a real channel with it: films at volume, posted on real platforms, a website, real viewers | Yes: 107 films, Reels on Instagram, films on YouTube, scheduled posts, [whyarcade.com](https://whyarcade.com) |

**75%.** Every film starts from a question and ends as a video drawn by code, with its number in a ledger. The flat
sprite layer I first imagined is still there and still used, for walking characters and other 2D props.

**100%.** Getting to 3D was the part I didn't plan for. The shapes come from distance functions, which a model can
write and revise as plain code (Step 4). The current Claude models turned out to be very good at shapes and
anatomy when they have a picture to work from: given a reference photo, an owl, an octopus or a shrimp comes out
right. They are weak at anything that needs fine, dexterous detail on a human: the position of an arm, hands, feet,
a face. Hands bent the wrong way and a thumb passed through a coin, so human features became a known weak spot with
its own rules (reference photos, a frame-by-frame check of every hand), and animals the strong one.[^anat]

**125%.** I used the tool to run Why Arcade, an explainer channel. That work lives in a separate private
repository, the studio, because it is full of secrets: the API keys, account logins and platform tokens and the
tools that post and schedule for the live accounts. This public repository is cut from it. The studio holds the
evidence: 107 finished films, posts on Instagram and YouTube, scheduled posts, and the website whyarcade.com that
shows the films. Claude made the films and prepared the posts; I approved each one before it went up. What I
optimised for was views on Instagram, and the five Reels had 10,156 views between them, about 2,000 each, from an
account that had 8 followers (see "Did people watch?").[^ig][^follow]

**The experiment had its own plan.** Before the controlled comparison I wrote down a plan for it: 54 blind-graded
runs of three setups, then more setups and a second grader. I ran the 54 runs plus two more setups (90 in all),
graded by a model instead of people, with answer keys written after the runs began rather than before.[^abl]

**What changed.** My first draft of this post treated the project as a test of whether the setup makes the number
on screen come out right. The experiment found no difference there, so the post is about what the tool is, how it
turns code into video, and what that costs.

## Links, demo and how to reproduce

- **Code, data and evaluation:** [github.com/djordjeivanovic11/cs2680-showtime](https://github.com/djordjeivanovic11/cs2680-showtime).
  A fresh clone passed `npm ci`, 365 tests and the determinism check on 5 December. `REPO.md` gives the command
  behind each number, the machine and software versions.
- **The films:** [whyarcade.com](https://whyarcade.com), [@whyarcade](https://www.instagram.com/whyarcade/) on
  Instagram, and the four on YouTube linked at the top.
- **Render one yourself:** the commands under "Try it yourself" above.

From the repo root, the analysis re-runs with:

```bash
python3 -I scripts/summarize.py             # data/*.csv -> data/summary.json
python3 -I eval/summarize_ablation.py       # 90 run logs + grades -> eval/ablation/RESULTS.md
python3 -I eval/compare.py --grader model   # the pre-registered paired test
uv run --no-project --with matplotlib==3.11.2 python -I eval/figures/make_figures.py
```

The catalogue measurements and the image figures were harvested from my private studio repository, which stays
private because it holds the channel's keys and account access; the scripts and their outputs are here, but
re-running the harvest needs the studio's films.

## How I used AI

**What I handed to AI.** Claude Code wrote most of the code and the first drafts of the text: the renderer, the
drawing kit, every film's ledger, script and scene code, the skill files, the checks and hooks, the figure scripts,
and first drafts of this post and the poster. A second Claude session reviewed each film. ElevenLabs made the
narrator's voice and some of the music. A separate coding agent set up the cloud render machines.[^d053] In the
experiment, Claude sessions did the runs, drafted the answer keys, fact-checked every script and judged the pairs.

**What I did myself.** I designed the setup: which skills exist, when the hooks fire, which checks a film must pass.
I set the quality bar. Most rules came from me watching a film and saying what was wrong with it, and Claude wrote
each rule into the skills.[^d066] I wrote down the experiment and its pass rules before the first run, watched the
films, deleted the weak ones and approved every post.

**Where it helped.** About 85 of the 107 films were finished in three days on a render pool.[^hist] I couldn't have
written that much scene code, research and checking by hand in a semester.

**Where it misled me, and how I caught it.**

- *Films it called done that I wouldn't post.* My first film, on why ice floats, was a dull topic in programmer-art
  pixels; a later blind-spot film turned into a test card. I deleted both, and threw out an illustrated look for
  lit pixel art.[^hist][^d039] I caught these by watching the renders.
- *Bodies.* Hands bent the wrong way, a thumb passed through a coin, an elephant's ear passed behind its leg. I found
  these by stepping through frames, and the fix became a rule: reference photos for every creature and a
  frame-by-frame check of every shot with a hand in it.[^anat]
- *Wrong numbers.* Four wrong or badly sourced numbers reached finished films. The reviewer sessions caught them, not
  me; I checked each fix against its source.[^faults]
- *Generous reviews.* Only 11 of 26 "ready" verdicts held up. I didn't see this until I counted for this post.[^rev]
- *Overclaiming.* Its first draft of this post was built around a research question I never tested, phrased like a
  lab result. I had it redone around what I measured.
- *Describing my own system wrongly.* A brief it wrote said the renderer was HTML-based. It's a JavaScript
  framebuffer in Node; the browser is only the preview. A later pass over the code caught it.[^arch1]
- *Experiment bugs.* "Safe mode" still loaded one of my own plugins in the first pilot run; the start-up check caught
  it, I threw the run out and switched plugins off for every session. Some blind claim sheets came out empty because
  they were built while a run was still writing; I rebuilt and checked every one.[^abl]

I caught most of these by looking at an output myself: a render, a frame, a count.

**What it cost.** Claude Code ran on my $100/month plan, with nothing extra per film.[^plan100] At API prices the
logs show about $5,400 of usage across all logged days, $2,295 of it in the film window.[^claude] ElevenLabs used
50,320 credits for narration and 18,140 to 57,240 for music, about $9 and $3 to $10 at list price.[^credits][^cost]
The experiment used $158 of Claude usage at API prices for its 90 runs and $18 for the fact-checking, on the same
plan.[^abl]

## What it adds up to

A one-minute animated explainer can be a folder of text files: a ledger of sources, a beat sheet, and scene functions
that draw any moment on request. Make each frame depend only on its time, let the voice set the clock, draw small and
put the type on top, and a renderer can turn those files into a narrated film. With a coding agent writing the files,
I made 107 of them in about four weeks, for a median $0.28 of paid inputs each on top of a fixed plan, and the same
code drew the same frame in all 100 sampled pairs.

What I didn't show is that my setup around the agent writes better scripts than a plain agent with a good prompt: on
six new questions it didn't, as far as a model could tell. Where the setup earns its keep is everything after the
script, the frames, the sound and the render, which plain Claude in a folder does not do. The next thing to find out
is whether people grade the scripts the way the model did.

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
[^auto]: `data/raw/gates/autoresearch/character_check.txt` (SAME-LINE: one sign-off shared across 11 films); `summary.json:gates.character_check.any_error` = 11.
[^claude]: Every logged session in this repo from 1 November to 3 December comes to about $5,400 at API prices; 1 to 11 November ($3,038) was mostly building the toolkit. Spread over all 114 folders, toolkit and website work included, the film window comes to $20.13 a film (the dashed line in Figure 9). `data/claude_usage_summary.json` (window 2026-11-12 to 2026-11-30, $2,295.10; 114 folders, $20.13 all-in; 102 films with direct attribution, median $5.35, Q1-Q3 $0.54-$21.82, max $148.07; direct share 0.583; the rule: a session is charged to a film when that film makes up at least 60% of the film-folder mentions in its tool calls; the note that cloud-machine and other-agent sessions are missing); `data/claude_usage_by_day.csv` (all logged days $5,400.74: 1-11 Nov $3,037.75, window $2,295.10, 3 Dec $67.89; peak $829 on 13 Nov; chart `blog/figures/fig07_claude_cost_by_day.png`; totals printed by `scripts/blog_figures.py`), `data/claude_usage_by_film.csv`; made by `scripts/claude_usage.py`. Folder count: 112 with `short.js`, plus `nostril-blocked` (ledger, no script) and `scout`. Cross-check: `data/claude_cost_estimate.json` ($2,082.51 over 12-18 Nov / 107 = $19.46).
[^sess]: `data/claude_sessions_by_film.csv`, made by `scripts/claude_sessions.py` (same attribution rule as `claude_usage.py`; agent minutes = gaps of 5 min or less between events; human prompts = user text that is not a tool result, not meta and not a message the tool inserted). Agent minutes median 41.8 (Q1-Q3 3.4-83.9); span median 3.06 h (0.97-15.35 h); 177 prompts in all main sessions 2026-11-12 to 11-30; 3 films with a prompt in a session charged to them.
[^render]: `data/render.csv` (from each film's `out/render-report.json`; `runtime`: 95 reports Node v20.19.4, 8 Node v24.6.0, 4 blank); `blog/figures/fig11_render_time_cold.csv` (card-shuffle 181.4 min drawing of 194.5, 93.3%; owl-head-270 65.5 of 67.5, 97.1%; rain-smell 51.0 of 143.2 min, 35.6%, 90.3 min other; per-frame 2,062.84 to 6,856.39 ms per worker; x264 encode 1.9 to 2.8 min); `fig11_render_time_warm.csv` (101 masters, medians 4.0 and 24.5 min); `fig11_render_time_other.csv` (face-mites, starlings and venus-hotter: partial re-renders of 965 of 3,544 and 563 of 4,313 frames); `summary.json:render` (`render_wall_s_full` 3,058.7 to 10,885.8 s is the renderer's drawing timer, the same 51.0 to 181.4 minutes; the poster's "51 minutes to 3 hours" is this range). The "other" time: timers in `toolkits/pixel-space/render/render.mjs`.
[^faults]: `data/review_faults.csv` (277 items, 49 films; categories by keyword), made by `scripts/review_faults.py`; per-category counts in `blog/figures/fig12_content_checks.csv`. The four number faults: rows for coin-flip, bombardier-beetle, pisa-tower and scared-time tagged `claim_vs_source`; greenland-shark is the general claim; horizon-distance, mirror-eyes and zebra-stripes are layout (my reading).
[^nl]: `data/number_ledger.csv`, made by `scripts/number_ledger.py` with `scripts/dump_number.mjs` (imports `short.js`, renders nothing): 102 in ledger (62 with 3+ digits or a decimal, 40 with 1-2 digits), 0 not in ledger, 5 with no number found (falling-dollar, gta-billion, liberty-green, print-money, scared-time).
[^det]: `data/raw/determinism/*.md` (5 films x 20 frames, SHA-256 of the 360x640 RGBA frame: Node main vs worker identical on all; Chromium matched 20/20 on ocean-depth, owl-head-270, penny-cost, pistol-shrimp, differed on 11 of 20 for octopus-hearts); the 5 older reports (5 frames each, Node main vs worker; films grand-theft-auto, gta-billion, gta-cop-bug, gta-hotel-leak, yugo-cheapest-car, in the private studio repository, not included) bring the total to 10 films and 125 frames, as on the poster (`poster/SOURCES.md`).
[^ig]: `data/platform.csv` and `blog/figures/fig14_instagram.csv` (Instagram Graph API read 2026-11-17 23:04 UTC: views, reach, skip rate, average watch per view, shares, length); `summary.json:instagram` (`reach_total` 8,867, `shares_total` 7, `share_rate_pct` median 0.0, `avg_watch_s` 21.2 to 34.7 s, `history_md_watch_pct_of_length` median 36.0, range 32 to 48).
[^follow]: `data/platform_account.csv` (`followers_count` 8 on 2026-11-17, from the studio's `channels/why-arcade/history.md`, private studio repository, not included).
[^hist]: `channels/why-arcade/history.md` (private studio repository, not included; Scoreboard notes and posting times for each Reel; "Decisions and what they did", D-056/057; day log 2026-11-17 for the blind-spot deletion; about 85 films in three days on a render pool, D-052/D-053); views, reach, skip rate and average watch per Reel in `data/platform.csv`.
[^abl]: `eval/ablation/RESULTS.md` (generated by `eval/summarize_ablation.py`; model `claude-opus-5-5`, effort high, frozen commit `f236f5b5`, Claude Code CLI 2.1.325, run order seed 2680; tables 1-6 there give every number in Table 2 and the predictions). Runs: `eval/ablation/runs.csv` and `eval/ablation/runs/<run>/` (prompt, argv, saved stream, start-up record, output); 90 of 90 isolation ok; one pilot run that leaked a plugin into the Alone setup was discarded and re-run; the fix and the history in `eval/README.md`, "What happened in the runs". Prompts: `eval/prompts/repo_arm.txt` and `eval/prompts/alone.txt`. The test (claims C1-C4, primary metric, floor rule, bootstrap): the docstring of `eval/compare.py`; questions in `eval/heldout-questions.md`. Grades: `eval/ablation/scores/factcheck/sheets_model/` (model fact-checker, `eval/factcheck_model.py`, 90 of 90 parsed, $18.25 logged in `model_runs.csv`), tallied in `eval/ablation/scores/factcheck.csv`, tested in `eval/ablation/scores/compare_model.csv` (`compare.py --grader model`); the exploratory error-share intervals in RESULTS.md §4b. Twelve wrong-value numbers: the `wrong-value` rows of the model sheets (no `wrong-unit` or `wrong-thing-counted` on a numeric claim). Answer keys: kept outside the repository, SHA-256 hashes taken 2026-12-03 23:12 UTC before any grading. Pairwise: `eval/ablation/scores/pairwise/judge/judge-claude-opus-5-5.csv` (108 judgements, 18 pairs per comparison in both orders, cap $0.25 each), tallied in `eval/ablation/scores/pairwise.csv`. Process: `eval/ablation/scores/run_process.csv` (`eval/analyze_runs.py`). Tells: `eval/ablation/scores/scanner_summary.csv` (`eval/score_scanners.py`, the `norm` scan). Run cost: sum of `total_cost_usd` in `runs.csv`, $158.22 (API-equivalent, on the subscription plan). Figures 11-12: `figures/p1m_errors_model_graded` and `p3_pairwise`, plus the tool-call breakdown `p6_process_by_arm` (not shown in the post) (`.png` and `.csv`), made by `eval/figures/make_figures.py`.
[^d053]: my decision log entry D-053 (private studio repository, not included; render pool of three 64-core VMs; setup by another coding agent).
[^d066]: my decision log entry D-066 (private studio repository, not included); `skills/character/` (the shared-line rule) is in the plugin, `pixel-studio/`.
[^d039]: my decision log entry D-039 (private studio repository, not included; the illustrated Azorian look rejected, lit pixel art adopted).
[^anat]: `pixel-studio/skills/world-builder/references/anatomy-and-motion.md` (the coin-flip thumb, hand rules, the chameleon and the elephant's ear, reference photos and frame-by-frame review).
[^rev]: `summary.json:reviews` (85 overnight films, 26 "ready for the owner" (the review agent's label for ready to ship), 11 of them with zero open items, 0 listened by a person); the review reports are in the private studio repository, not included.
