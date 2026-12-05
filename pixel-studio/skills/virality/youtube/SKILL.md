---
name: virality-youtube
description: Package, publish and diagnose Why Arcade's 60-second vertical films as YouTube Shorts - the first frame as the cover, viewed vs swiped away, engaged views, rewatch loops, titles and descriptions for Shorts, the synthetic-media disclosure setting, Content ID and music, and what to change when a Short underperforms. Use for every YouTube upload and every YouTube analytics review.
---

# YouTube Shorts (Why Arcade)

**Goal:** the film is the Short. Shorts have their own recommender and their own seed-audience test [O 2023-08 Y065⚠, O
undated Y064]. Shared rules: `../SKILL.md`. Your numbers: `learnings.md` and `channels/why-arcade/learnings.md`.

## 1. How a Short is ranked

- A new Short goes to a seed audience, then grows or tapers [O 2023-08 Y065⚠]. Signals: viewed vs
  swiped away, average view duration and percentage viewed (can exceed 100% with loops [P Y072]),
  likes and surveys [O Y064], shares.
- Views count every start and replay since 2025-03-31 [O 2025-03 Y071]; CTR and retention
  use **engaged views**, so diagnose on those [O Y079]. Don't compare public views
  from before and after Aug 2026.
- Since 2026-10-01 recommendations "further prioritize original content and reduce the reach of
  content re-uploaded from other creators" [O 2026-10 Y069]. Ours is original; keep it bespoke and
  never reupload a film as the same file.
- Other surfaces: the Shorts feed, sound pages, Trends and Search [O Y064]. Search reads the title,
  description and on-screen text: say the topic noun.

## 2. Metrics (Studio, 24-72 h)

| Order | Metric | Grades | Reference |
|---|---|---|---|
| 1 | **Viewed vs swiped away** (Studio only, not in the API [O Y079]) | the first seconds | no official benchmark; 40-50% targets are folklore [O Y061✓] |
| 2 | average view duration, average % viewed | the middle and the loop | Metricool: average Shorts AVD about 16 s, brand-heavy [D 2026-07 Y026] |
| 3 | shares, likes per 1,000 engaged views | the line worth sending | Dash: engagement 3.6% for Shorts, brands [D 2025 Y027] |
| 4 | subscribers gained per Short | the promise of more | our median |
| 5 | traffic source: Shorts feed vs search | is the title working | our median |

## 3. Making and packaging

- **Specs:** vertical, up to 3 minutes [O 2024-10 Y056✓]; upload at most **1080p** [O Y075]: render
  1080x1920. 60 s sits in the "longer Shorts" range YouTube said it would improve [O 2024-10 Y070⚠].
  Length evidence conflicts (quso 11-20 s [D 2026-06 Y036, downgraded]; OverseerOS: within one
  channel the length effect almost vanishes [D 2026-10 Y037]): our length is set by the story.
- **Hook:** "Capture attention in the first few seconds"; "start with a question, a surprising fact
  or a visually captivating moment"; captions are essential because Shorts are often watched
  without sound [O 2025-04 Y073, Y074]. The first frame is also the feed image: frame 1 is the cover
  (hero, question words, number). Studio's mobile "Get feedback" analyses the hook and pacing [O Y075].
- **Title** (the Short's title shows in search and on the channel page): under 40 characters, the
  everyday noun first, a question or number, never bait: "why can't you catch a dollar?". No
  `#Shorts` needed. Same question line as the other platforms' caption line 1, for one searchable
  name across the channel.
- **Description:** line 1 repeats the question; line 2 gives the number's source; then 1-3 hashtags.
  No links begging, no "AI" wording.
- **Custom Shorts thumbnails** exist for some channels [O 2026-07 Y067]; they matter on the channel page
  and in search. Use the house cover (`../../thumbnail/SKILL.md`).
- **Playlist:** one "Why Arcade" Shorts playlist. Remixing (Cut, Green Screen) stays
  on: free discovery, the art is ours [O Y078].
- **Music:** a Short over 1 minute with **any** Content ID claim is blocked worldwide [O 2024-10
  Y056✓]. Our score and effects are ours, but check for a claim before going public: this matters
  more at 60 s+ than at 45 s. Trending
  sounds help discoverability but aren't essential [O 2025-05 Y068]: keep our own score.

## 4. Cross-posting

- No minimum cadence [O Y064]. Channel-level review is the risk at volume (YouTube's inauthentic-content
  policy): keep every film bespoke (`../SKILL.md`; platform-policy).
- Cross-post the same clean master; YouTube's package differs (title, description, thumbnail frame).
  Never the same file twice on the channel.

## 5. Disclosure and policy

- `status.containsSyntheticMedia` is required for *realistic* altered or synthetic content; not for
  clearly unrealistic or animated content [O Y007✓]. Our pixel films are non-realistic animation. AI
  music asks for disclosure only when it is the **main focus** (register Y-DIS). Decide it per film and note the reason in
  `channels/why-arcade/learnings.md`.
  Disclosure alone doesn't limit reach [O Y007].
- Eligibility turns on originality and mass production [O Y004✓]: the risk is looking templated,
  not being silent. Keep every film bespoke (platform-policy).
- War and history: conflict shown symbolically; educational context inside the film [O Y062, Y063].

## 6. Pre-publish checklist

- [ ] 1080x1920, at most 3 minutes, audio present; frame 1 is a readable cover.
- [ ] Title under 40 characters, noun first, no bait; description line 1 the question, line 2 the source.
- [ ] No Content ID claim on the audio (check before public); not public until the owner approves.
- [ ] `containsSyntheticMedia` and `selfDeclaredMadeForKids` decided per film.
- [ ] Different first 3 s, hue and pillar from the last two films; not a repost of any file on the channel.

## 7. Post-publish diagnostic (24-72 h)

| If weak | It usually means | Change next time |
|---|---|---|
| Viewed-vs-swiped low | frame 1 promises nothing or starts slow | the number or reaction in frame 1; motion and words at 0.5 s |
| AVD under the length, no loop | the middle sags or the seam shows | cut to 45-50 s; last frame equals first |
| Views but few subscribers | no reason to come back | the same signature (square, number, close); a recognisable hero or world |
| Search share low | the title lacks the noun | noun first; say it on screen |
| Reach drops across films | originality or near-alike posts | check notices; vary the first 3 s |

Record changes one at a time in `learnings.md`.
