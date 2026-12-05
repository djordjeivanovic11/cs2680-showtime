# Profile: why-arcade (60-second vertical shorts)

The profile of the Why Arcade channel: one exact, sourced "why" per film, about 60 seconds, vertical, drawn
in code. It is the model for a `short` project. The full channel files it summarises are
`channels/why-arcade/identity.md`, `format.md`, `pillars.md`, `continuity.md`, `knowledge.md` and
`learnings.md` in this plugin; where they differ from this page, they win.

## Audience
A stranger scrolling Instagram Reels, TikTok or YouTube Shorts, thumb ready, sound often off, half
attention. Knows the everyday object by name ("a falling dollar", "owls") but not the surprise. Gives a film
about one second, then decides again every second. Nobody has seen an earlier film; nothing may require it.
Wants something to send to a friend.

## Medium
`short`: vertical 1080 x 1920 at 60 fps, about 60 s (the share-first cut aims at 40-50 s), one "why" and one
exact sourced number. Music, sound effects, on-screen words and a light narrator over lit pixel art; the film
must also work with the sound off. Beats sit on the music's bars (about 120 BPM) and the narrator's lines sit
inside their beats. Plates: at most 6 words, two lines of 3 or fewer, held about 0.5 s a word (minimum
1.8 s), a plate before its picture event, 9-12 in all. A change every 1.5-3 s, none held past 3.5 s; a
re-hook at least every 7 s; two turns (about 20 s and 45 s); the best moment before 70%; the number lands at
about 55-65% and the answer is plain by 70%. One cover (the 3:4 crop must read) and one caption per platform.

## Look
- Canvas 360 x 640 logical pixels, integer-upscaled x3. Lit pixel art (key, rim, specular, glow, bloom,
  Bayer dither) from `toolkits/pixel-space/kit/lit.js`, with SDF 3D (`toolkits/pixel-space/kit/sdf.js`) where depth helps; a hero with
  a face that reacts, close-ups that fill the frame, low dramatic camera angles, one rich dominant hue.
- House grade: warm ink shadows (never purple), paper highlights, capped saturation, a soft ink fade under
  the words. Brand colours: ink #121110, paper #F3F0E8, vermilion #FF4A1C, and vermilion is only ever the
  square.
- Words and the live number are crisp vector type at output resolution, never upscaled pixels: Jost (wordmark,
  cover titles), Instrument Sans 500 (on-screen words), Geist Mono 500 (the live number and its label); all
  lowercase, margin 72 px, no boxes behind text, emphasis by weight and never by colour.
- Banned looks (another channel's): synthwave dusk skies, neon perspective floor grids, lit-window pixel
  skylines, VCR words, a caption box at top centre.

## Voice
Fast, bright, playful and exact: a friend who just found something out and shows you, never smug, never
jargon, never padded. On-screen words are claims, questions, labels or the number, lowercase, never a caption
of the picture. A light narrator (Annika, one cached ElevenLabs voice) speaks the whole minute in speech
rhythm, about 120-155 words at roughly 3.5 words a second: she reacts and gives the because, never reads a
plate, rests while the number lands and over the square's hop. Titles are a short lowercase "why" question
naming the everyday thing, under 40 characters, never bait. Never a mention of AI in anything a viewer sees.

## Fixed hallmarks
- The brand: a question mark whose dot is a vermilion square, no face. It sits small top left from frame one
  and in the lockup beside "why arcade".
- The square: beside the live number from frame one like a cursor; pops in at 0.3-0.6 s with a click and a
  one-beat camera recoil; hops with a thunk and a goofy human "Whaaaat?" exactly when the number lands.
- Frame one is the promise: the hero already moving, the first line on screen, the live number running.
- The live number: Geist Mono with a small tracked label; counts with the story and lands on the payoff.
- The close: the picture shrinks into a vermilion-rimmed square window on ink, collapses into the dot of the
  "?", "Whaaaat?" plays, and the film loops to frame one (last frame equals the first).
- Covers: the film's picture full bleed, the lowercase question bottom-left, ending in the brand "?".

## Must vary
Every film is bespoke: world, hero, hue, first picture, hook type (number, question, test, reversal), meter
type (climb, countdown, zoom factor, a clock the viewer runs, "since you hit play") and camera move (dive,
zoom out, follow). No two films' first 3 seconds match; never the hook or structure of the last three films.
Rotate six pillars (body, around you, machines, space, history's odd moments, animals): none twice in a row,
each at least once in six films, a viewer-participation film in every four. Never a template, and never a
competitor's name, wording, topics, characters or look.

## Honesty
One exact number per film with a primary source in `films/why-arcade/<slug>/research/ledger.md`; every
on-screen claim maps to a ledger entry; the number carries a three-word source cue on screen; reconstructions
are labelled; no invented quotes. Health, money, law and politics are explained with sources and never
advised. A video is never a source.

## Files
- Channel: `channels/why-arcade/` (identity.md, format.md, pillars.md, continuity.md = rotation log and
  recurring props, knowledge.md = taught concepts with one name and one picture, learnings.md,
  audits/).
- A film: `films/why-arcade/<slug>/` with brief, `research/ledger.md`, `short.js` (the beat sheet: beats,
  plates, spoken lines), `film.js`, `scenes/`, `audio/` (timing.json is generated), `out/`, `publish.md`.
- Engine: `toolkits/pixel-space/` (the kit, the runtime and the render tools).

## Gates
Before a film is called done: render frames and read the PNGs, with and without sound; the beat-sheet pacing
check (change interval, plate length, question by 3 s, answer by 70%); a fresh reviewer watches the first 3 s
muted and says what it promises; `tells.py` on the plates, spoken lines and captions with no ERROR; a fresh
ear review; the ledger check; the editorial retelling by a reviewer who has not seen the brief; the
platform-policy sameness and originality review against the last films; the owner's approval before anything
goes public.
