---
name: thumbnail
description: Design, test and choose a Why Arcade film's cover for the Reels, TikTok and YouTube Shorts grids, and the question line it pairs with - the house cover style from channels/why-arcade/identity.md (film picture full bleed, lowercase question bottom-left, the ? with its vermilion square), what a stranger must read at grid size (about 360 px wide) and inside Instagram's 3:4 crop, which frame to use, the Shorts first frame, per-platform UI safe zones, and the grid test beside real neighbours. Use at ideation (the packaging gate's cover line), whenever a cover*.js or thumbnail*.js is drawn or changed, when titles are chosen, when packaging is reviewed, and when a grid's performance comes back.
---

# Covers (Reels, TikTok, YouTube Shorts)

In short-form the film plays in the feed with no thumbnail click: the first second is the "cover"
there. A cover matters in three places: the **profile grid** (Instagram 3:4, TikTok, the YouTube
channel's Shorts shelf) where a visitor decides to binge or leave; **search and Explore tiles**; and
**YouTube Shorts' first frame**, which is also its feed image. So there are three jobs and one
look: make the film's first frame a good cover, and draw a separate grid cover in the same style.
Mission: `../virality/SKILL.md`. The brand and cover spec: `channels/why-arcade/identity.md`.

## The house cover (fixed; identity.md "Covers")

The film's picture full bleed; the lowercase question bottom-left in Jost 600; the brand **?** with its
vermilion square (at least 14 px wide on a 360 px tile) closing the line; a soft ink fade under the
words, never a box; the hero with a face visible. Vermilion is only ever the square. No plates, no
neon grids, no synthwave sky (the competitor's look), no pixel font. One style across all films so
the grid reads as one channel; what changes is the world, hero, hue and the question.

## The order of work

1. **Ideation (the packaging gate):** the question line (lowercase, under 40 characters, the everyday
   noun first, 8 words or fewer) and the picture in one line ("a hand about to catch a falling dollar,
   fingers a hair too late"). If you can't picture a cover you'd stop on, change the topic.
2. **Frame choice:** the cover is the film's most readable moment, usually frame 1 or the instant
   before the turn: one subject at 40% or more of the height, a feeling on the hero's face, the
   live number visible if it is the hook. The question must make a stranger name the topic from the
   picture alone at 360 px, not the answer: show the thing, hide the outcome.
3. **Draw** `cover.js` (and the Shorts frame check) with the toolkit's cover tool when it exists;
   until then render the chosen frame at 1080x1920 and composite the type with the same fonts as the
   brand export (`channels/why-arcade/brand/`). Do not use AI-generated art (rule 1).
4. **Test at grid size** (below), read the PNGs, fix the concept before the colours.

## What must read at grid size

- A 360 px-wide tile (about the Instagram grid at 3:4 and TikTok profile tiles): the **topic noun**
  and the subject in one second. Words: the question only, 7 words or fewer, caps never, Jost 600
  at 24+ logical px equivalent; nothing in the bottom-right badge corner or under platform chrome.
- **Instagram 3:4 crop:** keep the question and subject inside the central 3:4 of the 9:16 frame;
  check the crop PNG, not the full frame [O 2025-01 I029].
- **UI safe zones** (check each platform's overlay): TikTok bottom caption area and right buttons;
  Reels bottom caption and right buttons; Shorts bottom title and right buttons, top search/camera.
  Frame 1 must survive all three because the film's first frame is shown as-is in the Shorts feed.
- Value contrast survives greyscale; one dominant hue per film (house grade); flat fills with 1-2 px
  outlines on the hero; no dither on anything that must read; eyes at least 6x6 px with whites and a
  reaction to something visible; no fake shock.
- Honesty: everything shown happens in the film by about 3 s; no promise the film doesn't pay.

## The grid test

Lay the last 11 covers plus the new one in a 3-wide grid at 360 px per tile (and 120 px per tile for
the squint): does the new one stop the eye, differ from its neighbours in hue and composition, and
read as the same channel? Three fresh-context reviewers see only the grid and answer: what is this
about, what will you find out, would you tap it. The 12-a-day plan makes the grid the channel's
storefront: if two neighbouring covers look alike, one film is too alike (sameness gate, platform-policy).
Also lay it beside real competitors' tiles only when we have captured them locally; never copy a
competitor's layout.

## Titles and captions that pair with covers

The question line is the title everywhere: the YouTube Short title, the caption's line 1 on
Instagram and TikTok, and the cover text. Under 40 characters, the everyday noun first, a question
or one number, lowercase, no bait. Packaging detail: `references/titles-and-metadata.md`; the YouTube
Shorts rules are in `../virality/youtube/SKILL.md`.

## Measure

Judge a cover by profile-visit-to-follow and grid taps where the platform shows them, and by what
beats what over 12+ covers; one cover is an observation. Log in `learnings.md`.

## Files

`checklists.md` (the checklist the hook injects), `learnings.md`, `references/` (devices,
titles-and-metadata), `scripts/feed.mjs` (a feed test: your cover beside real neighbours).
