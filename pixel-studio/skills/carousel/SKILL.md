---
name: carousel
description: "Make an Instagram \"guess the number\" carousel (1080x1350, 4:5) from a finished Why Arcade film: a cover, three guess slides, the answer with its source, a quiet closer. A save and send magnet with participation, drawn in code from the film's own pictures. Use when a film did well or has a participation topic, when the owner says /carousel, and when planning an Instagram week beyond Reels. Writes carousel.json (the authored words) and renders out/carousel/*.png with toolkits/pixel-space/tools/carousel.mjs. Never posts; posting is the owner's."
argument-hint: "<film path, e.g. films/why-arcade/octopus-hearts> [--init]"
---

# Carousel (Instagram, guess the number)

Idea borrowed from the MIT-licensed `/ig-carousel` of github.com/Jakeschincariol/instagram-agent-skill (cover, slide copy, 1080x1350 files); the format, the type and the sourcing rules here are ours. Carousels are saved and sent more than they are watched, so they feed the ranking signals Reels also use (saves, sends); they are an occasional extra, never part of the daily batch (`virality-instagram` section 4).

## When to make one

- A film that already did well (our own numbers: sends and saves per reach above our median), or a topic that is a guess by nature (a count, a size, a time the viewer can estimate).
- Never for a film whose number nobody can guess, never to pad a day. One carousel per film, once; vary the layout and the guess shape across carousels so the account does not look mass-produced.

## The format

| Slide | Content |
|---|---|
| 1 cover | the film's best picture, the lowercase question bottom-left in Jost ending in the brand "?" with its vermilion square (the house cover, `thumbnail`), readable at grid size and inside the 3:4 grid crop |
| 2-4 options | one picture each from the film's beats, one guess per slide: letter, number (Geist Mono), unit, a short prompt ("your reaction time"). One of the three is exactly the sourced number; make the wrong ones plausible, never silly. The right one is not always last |
| 5 answer | the number big in Geist Mono with the vermilion square beside it, the unit, one plain because-line, the source line |
| 6 closer (optional) | the mark, the wordmark, one quiet line ("the whole minute is on our page"). No "link in bio", no "follow for more", no begging |

Pictures are the film's own graded frames (no audio needed). Never show the answer's picture before slide 5: pick option frames from before the number beat.

## How

1. `node toolkits/pixel-space/tools/carousel.mjs films/<channel>/<slug> --init` writes a draft `carousel.json` from `short.js` (question, number plate, source) and the `guess` options in `site/assets/js/films.js` when the film has them. The draft has placeholders and refuses to render until you rewrite them.
2. Author the words: the three options (check the number in `research/ledger.md`), the because-line (the film's share line, plain mechanism, no metaphor), the source line, the `at` seconds of the frames, optional `focus: [x, y]` (the hero's place in the 360x640 canvas) per slide. Words come from you, never from the tool.
3. `node toolkits/pixel-space/tools/carousel.mjs films/<channel>/<slug>` renders `out/carousel/01..NN.png`, `contact.png` and `grid-preview.png` (slide 1 in the 3:4 crop). Out folders are git-ignored; `carousel.json` is committed.
4. Read every PNG. Check: the cover at 360 px wide and in `grid-preview.png`; type readable over its picture (raise the fade, change `at` or `focus`, never add a box); no split-screen seam or half-cut hero; margins 72 px; the hero is not hidden behind the number.
5. `python3 skills/human-voice/scripts/tells.py` on the caption and the slide words (put them one per line in a file); a fresh ear review for anything that sounds written.

## Slide rules

- One idea per slide, at most 12 words of prose a slide (the tool warns), plain words, lowercase.
- Guess before reveal: at least two options before the answer; the answer is slide 5, not the cover.
- The number is exact, has its unit on screen and its source on the answer slide; it maps to the ledger. No invented option is presented as a fact about the world; options are guesses.
- Teaching: show it, then say what it does; the because-line names the mechanism with the literal truth (`teaching`). Attention: one place to look per slide, the number is the biggest thing.
- Type: Jost for the cover question and wordmark, Instrument Sans for words, Geist Mono for numbers and source; crisp vector, no boxes behind text; vermilion only ever the square.

## Caption and posting

Caption per `virality-instagram`: line 1 is the question with the topic noun, one specific sentence, the source in plain words, at most 5 hashtags, no link, no "AI", no begging. Ask the viewer to guess in the caption's own voice ("which one is it?"), never "comment below". Posting is the owner's: nothing goes public without approval (autonomy level in `channel.yaml`); a carousel is a separate post, not a repost of the Reel.

## Sameness

Rotate the picture choice, the guess shape (one number three ways, or three different things) and the answer slide's focus from one carousel to the next. If two carousels in a row could swap their slides, change one. Log what saves and sends tell us in `skills/virality/instagram/learnings.md` after several, never from one.

## Files

`checklists.md` (injected checklist), `toolkits/pixel-space/tools/carousel.mjs` and `carousel.test.mjs`, `films/<channel>/<slug>/carousel.json`.
