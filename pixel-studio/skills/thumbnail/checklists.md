# Thumbnail checklists

The text the virality hook (`skills/virality/scripts/virality-hook.mjs`) injects the first time
an agent writes a `films/<channel>/<slug>/cover*.js` or `thumbnail*.js` in a session. The reasoning and evidence
are in [SKILL.md](SKILL.md). Keep each line short; every line costs context.

## stage: thumbnail

THUMBNAIL CHECK (cover for the Reels, TikTok and Shorts grids; full method: load the `thumbnail` skill, skills/thumbnail/SKILL.md). A stranger sees the cover on a profile grid, in search or as the Shorts first frame; the film plays with no click in the feed.
- House cover (channels/why-arcade/identity.md): the film's picture full bleed, the lowercase question bottom-left in Jost, the ? with its vermilion square at least 14 px wide on a 360 px tile, a soft ink fade under the words, never a box. Vermilion only ever the square. No synthwave sky, neon grid or pixel font.
- Concept first: a stranger names the topic from the picture alone at 360 px, but not the answer. One subject at 40% or more of the height, a feeling on the hero's face, 3 elements at most (the words count as one).
- Words: the question only, 7 words or fewer, never caps; add nothing that repeats. Keep it inside Instagram's central 3:4 crop and clear of each platform's UI zones; frame 1 doubles as the Shorts feed image.
- Value contrast that survives greyscale, one dominant hue per film, flat fills, 1-2 px outlines on the hero, no dither on anything that must read, eyes at least 6x6 px with whites and a reaction to something visible.
- Everything shown is in the film by about 3 s; non-graphic; no AI-generated art.
- Grid test: the new cover beside the last 11 at 360 px and 120 px per tile, read the PNGs: does it stop the eye, differ from its neighbours in hue and composition, and still read as one channel? Fix the concept, not the colours. Two near-alike neighbours mean the film is too alike.
- Log what a cover taught in skills/thumbnail/learnings.md after 12+ covers, never from one.
