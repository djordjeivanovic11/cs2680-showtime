---
name: virality
description: How a Why Arcade film wins the swipe, earns the share and reaches strangers on Instagram Reels, TikTok and YouTube Shorts - the hook in the first second, completion and rewatch (the loop), shares and saves, covers, captions and hashtags per platform, cross-posting one bespoke 60-second film natively to three platforms, and reading short-form analytics. Use at ideation (every topic and hook), when writing a beat sheet's first second and its sendable line, for every cover, caption and hashtag set, and when reading performance. The attention skill owns what happens once the viewer stays; this skill owns getting the stranger to stop, finish and send. Platform detail is in virality-instagram, virality-tiktok and virality-youtube.
---

# Virality (short-form first)

**The mission.** Why Arcade is the example channel the films were made for: short-form for Instagram, TikTok and
YouTube Shorts. Each film is about 60 seconds, vertical (1080x1920, 60 fps), lit and 3D pixel art drawn in code,
answering one "why" about the world with one exact, sourced number, told with music, sound effects, on-screen
words and a light narrator. Every film is bespoke, never a template, never a copy of another channel. The
format: `channels/why-arcade/format.md`.

A stranger sees one film for a second inside a feed of thousands. Platforms rank on predicted
satisfaction: did they stay past the first seconds, finish, watch again, send it, save it, follow.
Likes and clicks matter less. So virality here is decided **at ideation** (the topic and the hook),
shaped in the beat sheet (first second, turn, loop, sendable line) and kept honest by the film.
The [attention skill](../attention/SKILL.md) takes over once they stay. Use both at every stage.

| File | Use it for |
|---|---|
| [README.md](README.md) | shared rules for the three platforms: claim tags, what every platform ranks on |
| [instagram/SKILL.md](instagram/SKILL.md) (`virality-instagram`) | Reels, sends, skip rate, 3:4 grid cover, captions, trial reels |
| [tiktok/SKILL.md](tiktok/SKILL.md) (`virality-tiktok`) | For You, search words, captions, labels |
| [youtube/SKILL.md](youtube/SKILL.md) (`virality-youtube`) | Shorts: viewed vs swiped away, titles, first frame |
| [../thumbnail/SKILL.md](../thumbnail/SKILL.md) (`thumbnail`) | covers for the three grids and the Shorts frame |
| [checklists.md](checklists.md) | the compass and stage checklists the hooks inject |

Your own numbers outrank everything here. Read `channels/why-arcade/learnings.md` and
`<platform>/learnings.md` before a decision. Every number below is a hypothesis for
the first ten films.

## The laws

1. **The hook is frame one.** The hero already moving, the first words on screen (6 or fewer), the
   live number running, a sound on frame 1, no logo and no black. Instagram counts a skip within
   about 3 s as a prediction input; TikTok's retention curve drops hardest in the first 3 s.
   Something must change at 0.5 s and a question must be open by 3 s. Sound-off must work (most
   viewers on TikTok and YouTube Shorts scroll with it off or low; Instagram viewers are mostly
   sound-on, so the score matters there).
2. **Package first.** Before research: the question as a lowercase line under 40 characters that
   names the everyday thing ("why can't you catch a dollar?"), the first-second picture, the
   number, and the cover in one line (`thumbnail` skill). If you can't write a question a stranger
   would stop on, change the topic.
3. **One sentence worth sending.** Sends (DMs) per reach is the strongest reach signal Instagram's
   head names, and shares reach non-followers on every platform. Plan the line a viewer says to a
   friend, and the viewer test ("hold your breath with me") that makes them send it. Participation
   films are the genre's biggest hits.
4. **Pay the promise, then loop.** The answer lands by about 80% of the film; the last frame equals
   the first, so the replay is the hook and the rewatch counts as watch time (Instagram counts
   repeat views since Aug 2024; judge on reach and average watch ratio, not raw views). Never
   signal the ending; the close is the collapse into the square (identity.md).
5. **Search words travel.** The topic noun is on screen in the first seconds, in the caption's first
   line and in the first hashtag: TikTok and Instagram search read on-screen text, caption and
   audio. Lead with the news only when the topic is in it, sourced and neutral.
6. **Sixty seconds, earned.** About 60 s with two turns. Instagram's data favours 45-90 s;
   TikTok's Creator Rewards need over 1 minute; YouTube Shorts allow 3 minutes. Never pad:
   if the story is done at 52 s, it is 52 s. Retention is the risk to watch; test shorter and
   longer from our own numbers.
7. **Bespoke, never templated.** Same brand frame, a different world, hero, hue, hook type, meter
   type and camera move in every film; no two films' first 3 s alike. This is the growth rule and
   the safety rule (platform-policy: mass-produced content is limited). Never a copy of another
   channel's name, wording, topics, characters or skies.
8. **Cross-post natively.** One 1080x1920 master with no foreign watermark, three packages: each
   platform gets its own caption, its own cover or cover frame, its own hashtags, checked against
   its own UI safe area. Never an export from another app, never the same file twice on one
   platform, never a link in the caption (none work on Instagram or TikTok).
9. **No bait, no false credit.** No "follow for part 2" demands, no engagement bait, no clickbait
   that the film doesn't pay, no viewer-facing AI credit (CLAUDE.md). Label settings are decided
   per platform (platform-policy).
10. **Measure, then believe.** Judge a post at 24-72 h (skip rate, average watch ratio, sends or
    shares per reach, follows per reach), a film at 7 days, a change only after 3 films. Write what
    held into `channels/why-arcade/learnings.md`.

## Reading short-form numbers

Per post and per platform, in this order: **skip or 0-3 s retention** (the hook), **average watch
ratio** (average watch time over the length; above 100% means loops are working), **sends or shares
per reach**, **follows per reach**, **saves**. Compare each only with our own median for the same
length, never across platforms. Rewatches inflate views on Instagram and YouTube, so reach matters
more than views. Ask the same four questions of every weak post: was the first second a promise,
did the middle hold, was there a line to send, did the loop work? The platform skills give the
diagnostic table.

## By stage

| Stage | What this skill adds | Where |
|---|---|---|
| Ideation (brief) | the packaging gate: the question line, first-second picture, number, cover line, the viewer test, the hook type rotation | `checklists.md` "stage: idea" |
| Beat sheet and cut | first second, turn, loop, sendable line, sound-off read | "stage: script" |
| Cover, caption, hashtags, publish manifests | per-platform package, safe areas, search words, labels | "stage: packaging", `thumbnail` skill |
| A batch of films | rotation, re-cuts | "stage: shorts" |
| After publishing | diagnostics and learnings | platform skills |

## The hooks

`hooks/hooks.json` runs `scripts/virality-hook.mjs`:
- **SessionStart and SubagentStart:** the virality compass (`checklists.md` "compass").
- **PostToolUse on Write|Edit:** once per session per stage, the stage checklist for an ideation,
  beat sheet or script, packaging or publish file (queues, briefs, `beats.md`, `script.md`,
  `publish/`, `captions`) and, for a `cover*.js` or `thumbnail*.js`, the thumbnail skill's checklist.
  Test films (`films/tests/`) stay quiet. Edit `checklists.md` to change the text; no code change.
