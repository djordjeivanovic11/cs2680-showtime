# Virality checklists

The text the virality hooks inject (`scripts/virality-hook.mjs`). The `compass` section goes into
every session and subagent. Each `stage:` section goes in the first time an agent writes that
stage's file in a session. The reasoning and evidence are in [SKILL.md](SKILL.md),
[README.md](README.md) and the platform skills. Keep each section short; every line has to earn
its place in an agent's context.

## compass

VIRALITY COMPASS (full method in skills/virality/SKILL.md, platform detail in skills/virality/{instagram,tiktok,youtube}/SKILL.md). The example channel, Why Arcade, makes about 60-second vertical lit pixel films (1080x1920, 60 fps) for Instagram, TikTok and YouTube Shorts, one "why" and one exact sourced number each, music, effects, on-screen words and a light narrator (the muted film must still work). A stranger gives a film one second in a feed, then finishes it, watches it again and sends it, or doesn't. Whenever you ideate, pick a topic, write a beat sheet or package anything, check:
1. The hook is frame one: hero moving, 6 words or fewer on screen, the live number running, a sound on frame 1; something changes at 0.5 s and a question is open by 3 s. It must work with the sound off.
2. Package first: a lowercase question under 40 characters naming the everyday thing, and a cover readable at grid size. Can't write one you'd stop on? Change the topic.
3. One sentence a viewer sends to a friend, and where possible a 5-second viewer test. Sends and shares reach strangers.
4. The answer lands by about 80%; the last frame equals the first, so the replay is free and counts.
5. The topic noun is on screen early, in the caption's first line and the first hashtag (search reads them).
6. Bespoke: a different world, hero, hue, hook type, meter type and camera move from the last films; never a template, never another channel's name, wording, topics or look.
7. Cross-post natively: one clean master, three packages (caption, cover, hashtags, safe area); never the same file twice on a platform, never another app's export, no links in captions.
8. No bait, no engagement begging, no viewer-facing AI attribution.
Your own numbers outrank all of this: read channels/why-arcade/learnings.md and skills/virality/<platform>/learnings.md.
Before ideating, choosing a topic, writing a beat sheet or packaging, load the `virality` skill with the Skill tool, together with `attention` (and `virality-instagram`/`-tiktok`/`-youtube` for platform specifics; `thumbnail` for any cover).

## stage: idea

- **Packaging gate before research:** write the question line (lowercase, under 40 characters, the everyday noun first), the first-second picture, the one number with its primary source, and the cover in one line (skills/thumbnail). If none would stop you mid-scroll, change the angle.
- Name the one sentence a viewer sends to a friend, and the 5-second thing the viewer can do or notice (format.md section 7). Topics need four of five: familiar thing, surprising exact number, 5-second participation, camera can travel through it, a line worth sending.
- Hook type, meter type and camera move must differ from the last two films; pillar differs from the last film (rotation, channel-showrunner).
- Check what people search (autocomplete, related searches) and that the topic is not one of another channel's. The `field-study` topic scan covers the rest.
- News or evergreen? If news, sourced and neutral, with an evergreen fallback.
- The promise must be fully paid inside the film; if the honest answer is "it's complicated", the question line says the question, not a false answer.

## stage: script

- Frame one confirms the question line as a picture: hero moving, words on screen, number running, sound on frame 1; a change at 0.5 s; a question open by 3 s.
- The sendable line is one clean sentence on screen with its picture, and the exact number lands by about 80%.
- The turn (the thing you assumed is wrong) lands by about the midpoint, with a second turn before the number; no beat is only text.
- The last frame equals the first; the close is the collapse into the square; nothing signals the ending.
- Read it with the sound off: the film must still make sense and still be sendable.

## stage: packaging

- Caption line 1 is the question or claim with the topic noun; one short line after it; the source of the number in the first lines on YouTube; Instagram at most 5 hashtags, TikTok 3-5, YouTube 1-3 plus the topic noun in the title; no links, no "AI" wording, no engagement begging.
- Cover (load the `thumbnail` skill): the film's picture full bleed, the lowercase question, the ? and square at least 14 px wide on a 360 px tile, readable at grid size and inside Instagram's 3:4 crop, clear of each platform's UI zones. Frame 1 is also the YouTube Shorts frame.
- One master, three packages: different caption, cover frame and hashtags per platform;  never an export from another app; never the same file twice on one platform.
- Labels decided per platform with a reason (platform-policy); `policy_check.py --short` has no BLOCK before the batch goes to the owner.

## stage: shorts

- A film is the Short. Plan a batch as a set: N films whose first 3 s, pillar, hue, hook type and meter type all differ.
- Each film is posted once per platform. Reuse of a beat as a teaser or recut is a new composition, never the same file, and never a clip from another channel.
- Log the hook type, meter type and platform numbers per film so you can compare.
