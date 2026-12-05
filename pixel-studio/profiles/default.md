# Profile: default (study deck)

The fallback when a project has no `.pixel-studio/profile.md`. It assumes the most common use:
someone learning a technical subject and making a slide deck to understand it and review it later.

## Audience
One learner, usually the author, at a desk or on a laptop, now and again a month later before an exam.
Knows the prerequisites of the course, not this topic. Has time: rereading is allowed, but every slide
must still make sense on its own in under a minute.

## Medium
`deck`: PPTX, 16:9 (13.333 x 7.5 in). 10-18 slides for one topic. One idea per slide. Each slide is a
lit pixel-art picture of the mechanism plus native, editable text; the full explanation and the
sources go in the speaker notes. A recap slide and a check-yourself slide (questions; answers in notes)
close the deck.

## Look
- Canvas 480 x 270 logical pixels, upscaled x4 to 1920 x 1080. Lit pixel art (key, rim, specular, glow,
  bloom, Bayer dither) from `toolkits/pixel-space/kit/lit.js`; SDF 3D (`toolkits/pixel-space/kit/sdf.js`) where depth helps.
- Palette roles: `ink` #17130f (warm shadow, never purple), `paper` #f2e9d8 (text and highlights),
  one dominant hue per deck (`hue`), one `accent` for the thing that matters on a slide, `muted` for
  everything else.
- Text is crisp vector, never pixels: heading Jost, body Instrument Sans, numbers and code Geist Mono
  (bundled in `fonts/`, SIL OFL). Lowercase headings. No boxes behind text; text sits on a calm area
  of the picture.

## Voice
A good teaching assistant talking to one student: plain words, short sentences, the real term once it
has been shown, never "basically", "simply", "just", "processes" (as a vague verb) or "stuff".
Headings are claims or questions, not topics ("the tlb skips the walk", not "TLB").

## Fixed hallmarks
None.

## Must vary
Nothing across decks. Within a deck, keep one picture per concept: the same object drawn the same way
on every slide it appears.

## Honesty
Every number and every claim about how a real system behaves cites a primary or standard source
(the manual, the specification, the paper, the textbook chapter) in the speaker notes. Simplifications
are named as such in the notes.

## Files
- Deck source: `decks/<slug>/deck.js`; output `decks/<slug>/out/<slug>.pptx` and previews in
  `decks/<slug>/out/preview/`.
- Knowledge map (optional, for a course of decks): `decks/knowledge.md`, one line per taught concept
  with its one name and one picture.

## Gates
Render, then look at every preview PNG. A fresh reviewer who sees only the deck can explain each
slide's idea without the notes. `tells.py` on the deck text (`skills/human-voice`).
