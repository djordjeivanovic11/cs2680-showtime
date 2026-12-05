---
name: pixel-deck
description: Make a 16:9 PowerPoint deck (PPTX) whose slides are lit pixel art drawn in code, with native editable text on top and the full explanation plus sources in the speaker notes. For study decks (learning a course topic such as operating systems, networking, databases, architecture, distributed systems), lecture or talk slides, and explainers. Use when asked for a presentation, slides, a deck or a PPTX that should look like pixel art or "drawn in code", or when turning lecture notes, a chapter or a paper into slides.
---

# pixel-deck

One idea per slide. Each slide is a picture of the mechanism working (lit pixel art on a 480 x 270
canvas, upscaled x4 to 1920 x 1080), a heading that states the claim, two to four short lines, crisp
vector labels on the picture, and speaker notes that hold the full explanation and the sources. The
PPTX text is native, so the deck stays editable in PowerPoint, Keynote or Google Slides.

## Before you start

1. **Read the project profile** (lookup order in `../../profiles/SCHEMA.md`): `.pixel-studio/profile.md`
   in the project, else the profile the user names, else `../../profiles/default.md` (a study deck).
2. **Load the craft skills** of this plugin: `teaching` (always: one idea per slide, show then name,
   the literal mechanism beside any metaphor), `human-voice` (every word on a slide and in the notes),
   `editorial-director` (the order of slides as one chain of cause), `world-builder` (when a slide needs
   an object the kit and `scripts/art.js` lack). `attention` applies when the deck is presented live.
3. **Setup once per machine**: `node <this skill>/scripts/setup.mjs` installs `pptxgenjs` and
   `@napi-rs/canvas` (previews) into the plugin folder. `--install-fonts` also copies the bundled OFL
   fonts (Jost, Instrument Sans, Geist Mono) to the user's font folder; ask before using it. Without
   the fonts PowerPoint shows a fallback face; or set `fonts` in the deck to fonts the user has.

## The method

1. **Material.** Collect the source: the user's lecture notes, slides, textbook chapter, paper or
   manual. Every number and every claim about how a real system behaves needs a primary or standard
   source (the manual, the spec, the paper, the textbook). Compute worked examples in code, never by
   hand, and put the computation's result in the notes.
2. **The spine.** Write one sentence for the whole deck ("X works by Y, which costs Z, so W"). Then
   the slide list: for each slide, the claim heading, what the picture shows working, and the one new
   idea. Order them so each slide answers the question the last one raised. Open with the puzzle
   (what doesn't add up), close with a recap slide (the spine in five lines) and a check-yourself
   slide (questions, answers in the notes).
3. **Pictures.** Each picture shows the mechanism, not decoration: the thing, the path data takes,
   the one part that matters lit (accent colour, glow) and everything else muted. One object gets one
   picture across the deck (a process is always the same orb with a face, a page is always the same
   slab). Leave the layout's text areas calm.
4. **Words.** Headings are claims or questions in lowercase ("the tlb remembers recent translations",
   not "TLB"). Body lines are short and literal, with the real term once the picture has shown the
   thing. Labels name what the eye is looking at. The notes say everything a reader needs alone a
   month later, plus `sources`.
5. **Build and look.** `node <this skill>/scripts/deck.mjs <deck dir>`. Read `out/preview/contact.png`,
   then every `out/preview/slide-NN.png` at full size. Fix overlaps, labels off their object, text on
   busy art, overflow warnings. Rebuild one slide with `--only 5`.
6. **Check the real file.** On macOS, `qlmanage -t -s 1600 -o <scratch> <deck>.pptx` renders slide 1
   of the actual PPTX; open it in PowerPoint or Keynote when available. Run
   `python3 -I ../human-voice/scripts/tells.py <deck dir>/deck.js` and fix real hits.
7. **Fresh review.** Ask a reviewer who has not seen your outline to read only the previews and
   explain each slide's idea back in one sentence, then to find any claim the notes don't source.
   Fix what they couldn't explain.

## Files

| File | What |
|---|---|
| `scripts/deck.mjs` | The builder: deck.js → `out/<slug>.pptx`, `out/art/` (pictures), `out/preview/` (picture + text) |
| `scripts/art.js` | Diagram pieces in the lit look: `backdrop`, `tile`, `row`, `column`, `bits`, `arrow`, `chip`, `disk`, `actor` (orb with a face), `spot`, `floor`, `thick`; colour helpers `mix`, `shade`, `lift` |
| `scripts/setup.mjs` | Installs packages; `--install-fonts` |
| `references/deck-format.md` | The deck.js format: layouts, text areas, labels, look, fonts |
| `../../examples/os-virtual-memory/deck.js` | A complete 14-slide study deck (virtual memory on x86-64): copy it to start |
| `../../toolkits/pixel-space/kit/` | The full pixel kit (`lit.js` light and volumes, `sdf.js` 3D, props, people, vehicles, ...) for richer pictures |

## Rules

- **Deterministic.** `art(g, ctx)` is a pure function: no `Date`, no `Math.random`; use `ctx.rng()`
  or `ctx.hash(...)`.
- **Text is vector, pictures are pixels.** Never draw words into the art; use `labels`.
- **No boxes behind text.** Text sits on a calm, darker part of the picture (the backdrop already
  dims the layout's text areas).
- **Honest.** Invented values in an example are said to be invented, on the slide and in the notes.
  Simplifications are named in the notes.
- **Improve the pieces, not one slide.** When a picture needs a new kind of object, add a general,
  parametric piece to `scripts/art.js` (or the kit, via `world-builder`) and use it.
