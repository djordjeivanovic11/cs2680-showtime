# Continuity checklists

The text the continuity hook injects (`scripts/continuity-hook.mjs`). Method in [SKILL.md](SKILL.md) (a channel of
60-second shorts).

## compass

CONTINUITY COMPASS (Why Arcade; full method in skills/continuity/SKILL.md). The channel is a series of 60-second shorts read in a feed, mostly by strangers; keep the thread, change the world:
1. Read channels/why-arcade/continuity.md first (rotation log, recurring props, open doors), then identity.md and knowledge.md.
2. Fixed in every film: the "?" with its vermilion square and the square's behaviour (beside the live number from frame one, pop at 0.3-0.6 s, hop with "Whaaaat?" when the number lands, collapse close, loop); Instrument Sans plates and Geist Mono number; the house grade; the title voice. Never replace or reassign them.
3. Varies every film: world, hero, hue, first picture, hook type, structure, meter, camera move, pillar. Never the same first 3 s, nor the hook or structure of the last three films; no template, no copy of another channel.
4. Rotate the six pillars (no two in a row, each in six films, one viewer-participation film in four). Callbacks are gifts, not prerequisites: a recurring object or a taught concept in the same name and picture; at most one new recurring object; the film stands alone.
5. The close may open a door to a related "why", never "part 2"; same object, same picture, same name across the channel.
Before ideating, planning, writing, designing or packaging a film, load the `continuity` skill with the Skill tool.

## stage: idea

- Place the film in the rotation in one line: pillar, hero, hue, hook type, structure, meter, camera move, each different from the last three films in `channels/why-arcade/continuity.md`.
- Name the hero, the first picture and the world. Run the swap test (swap this film's nouns into the last one: does anything else change?) and the first-3-seconds test against the last three.
- Name the callback it carries (a recurring object, a taught concept) and the one new recurring object it plants, if any, and the door it leaves.
- Newcomer test on the one-line pitch: it stands alone. Returning-viewer test: what is the one gift only a returner gets?
- Package: a title in the channel's title voice and a cover in the family, distinct from the last three at 320x180.

## stage: script

(The beat sheet `short.js`.)
- The first plate, the number plate and the last plate are not the shape of the last three films' (compare with `tells.py --channel`).
- A concept an earlier film taught uses the same name and picture, in one line; nothing is re-taught or renamed.
- The film never needs an earlier one to make sense.

## stage: world

- The palette is one dominant hue chosen from the subject, with the house grade; not the neighbours' hue, and none of the banned looks (synthwave sky, neon floor grid, lit-window skyline).
- The hero has a face and moods; the square lives in the world where the story allows; the live number and the square are placed as in identity.md.
- Props and heroes that recur are drawn as they were before.

## stage: shots

- Frame one carries the hallmarks (hero moving, first plate, the "?" top left, the live number with the square). The collapse close and loop are planned.
- The camera move and structure differ from the last three films.

## stage: packaging

- Title voice (lowercase "why" question, under 40 characters), the cover in the family (picture full bleed, question bottom-left, the "?" with its square), captions in the channel's voice.
- Distinct from the last three covers and titles at feed size; no AI mention.

## stage: review

- Check the film against the series: hallmarks present and unchanged, nothing interchangeable with the last three, callbacks consistent, door left, newcomer test passed.
- After lock: add the rotation-log row to `continuity.md`, the taught terms to `knowledge.md`.
