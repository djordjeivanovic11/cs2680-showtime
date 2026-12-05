# Project profile

Every pixel-studio skill is general. What is specific to one project (who it is for, what it makes,
its look, its voice, its fixed marks, where its files live) lives in one file, the **project profile**.

## Where the skills look

1. `<project root>/.pixel-studio/profile.md` if it exists.
2. Otherwise the profile the user names (one of `profiles/*.md` in this plugin).
3. Otherwise `profiles/default.md` in this plugin, and say so once.

To adopt the plugin in a new repository: copy the closest profile from this folder to
`.pixel-studio/profile.md` and edit it. Skills never edit the profile without the user's say-so.

## Sections (all optional; a missing section falls back to `default.md`)

| Section | What it fixes |
|---|---|
| `## Audience` | Who reads or watches, what they already know, where (a feed, a lecture hall, alone at a desk). |
| `## Medium` | What is made: `deck` (PPTX, 16:9), `short` (vertical film), `film` (long form), `doc`. Size, length, pace. |
| `## Look` | Logical canvas and scale, palette roles (ink, paper, one dominant hue, accent), the grade, fonts (heading, body, mono). |
| `## Voice` | Who is speaking or writing, register, words to avoid, how terms are introduced. |
| `## Fixed hallmarks` | What appears in every piece (a mark, a close, a type system). Empty for most projects. |
| `## Must vary` | What may never repeat between pieces (world, hero, hue, opening). |
| `## Honesty` | Source rules: where the ledger lives, what counts as a primary source, how reconstructions are labelled. |
| `## Files` | Paths the skills read and write: knowledge map, continuity log, learnings, output folder. |
| `## Gates` | Which checks run before a piece is called done (fresh reviewer, scanners, render-and-look). |

Keep it short: a profile is a page, not a manual. Rules that hold for every project belong in the
skills, not here.
