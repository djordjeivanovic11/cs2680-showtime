---
name: virality-instagram
description: Package, post and diagnose Why Arcade's 60-second vertical films on Instagram Reels - the first-second hook and skip rate, watch time, sends and likes as ranking signals, completion and loops, the 3:4 grid cover, captions and at most 5 hashtags, trial reels to test hooks on non-followers, originality rules, the AI-info label for code-drawn pixel art with code-composed music, and what to change when a Reel underperforms. Use when preparing or reviewing any Reel or reading Instagram analytics.
---

# Instagram Reels (Why Arcade)

**Goal:** Reels that strangers watch past the first seconds, finish, rewatch and send to a friend.
The film is the Reel: a bespoke 60-second 1080x1920 film, no narration, music,
effects and on-screen words. Mission and rules shared by all platforms: `../SKILL.md`. Your numbers
outrank everything below: `learnings.md` here and `channels/why-arcade/learnings.md`. The tagged
claims are in `references/evidence.md` and `sources.md`.

## Do / don't

- **Do:** open on the promise (hero moving, 6 or fewer words, the live number running) and change
  something at 0.5 s; build the film to be **sent** (one surprising, true, repeatable fact, and a
  viewer test where the topic allows); end so the loop restarts cleanly; put the topic noun on
  screen and in the caption's first line; at most 5 specific hashtags; a cover inside the 3:4 crop;
  upload the clean master with our own mark only.
- **Don't:** post anything carrying another app's watermark, a border, or a mostly-text frame; post
  the same Reel twice as a regular post; use more than 5 hashtags; put links in captions (not
  clickable); write "AI" in viewer-facing copy; beg for follows.

## 1. How Instagram ranks a Reel

- Mosseri (Jan 2025): "The top three signals that matter most for ranking are **watch time, likes
  and sends**"; likes weigh a little more with followers, sends a little more for reaching
  non-followers [O 2025-01 I001✓]. Sends per reach "correlate more, in my experience, with overall
  reach than anything else" [O 2024-05 I002✓]. Rates matter, not counts.
- Meta's Reels system card predicts: use of the audio, **watching under 3 s**,
  "interested", comment, **watching over 95% compared with reels of the same length**, reshare,
  share off Instagram, follow [O 2025-11 I005✓]. So watch time is compared with same-length Reels,
  and skips in the first 2-3 s are an input. Mosseri also says absolute seconds watched matter more
  than finishing [O 2025-02 I003]. Practice: as short as the story allows, payoff frontloaded, loop
  clean.
- Repeat views count since Aug 2024 [O 2024-08 I041], so a loop inflates views: judge on reach,
  average watch ratio and the retention chart.
- Originality: when copies exist only the original is recommended; accounts that mostly post
  unoriginal content lose recommendations to new audiences over a rolling 30 days; watermarks,
  borders or speed changes don't make a copy original [O 2024-04 I020] [O undated I021✓]. Our own
  logo is fine [O 2024-10 I023✓]. Our films are drawn and composed by us, so they pass; keep it so:
  native exports only.
- "Your Algorithm" (English, 2026-06) matches Reels to chosen topics [O 2026-06 I008]: a Reel whose
  topic is on screen, in the caption and in the cover is easier to place.
- Over 75% of Reels views are sound-on [O 2024-11 I010✓]: the score and effects carry weight here
  more than on TikTok or Shorts. Design the first sound for frame 1.

## 2. Trial reels: the hook-testing tool

A trial reel is shown to non-followers first, stays off the grid and followers' feeds, and can be
auto-shared to followers if it does well within 72 h [O 2024-12 I011, I012✓]. It needs a public account and, per 2026 guides, **200+ followers on a professional account** (1,000 on a personal one; the July 2025 rule was 1,000 [O 2025-07 I013✓]; Help Center not re-read) and recommendation eligibility (a restricted account loses it); results appear after about 24 h; the API takes
`trial_params` [O O033✓]. Test one
variable (the first 2-3 s) with an identical body, repeat 2-3 times because lifts are noisy [A 2026
I017]. Below the threshold there are no trials: post publicly and compare against our median. Check eligibility in the app (a "Trial" toggle on the share screen).

## 3. Metrics (judge at 24-72 h; most views arrive within 3 days [D 2026-06 I073])

Instagram's insights show views, reach, likes, comments, saved, shares,
`ig_reels_avg_watch_time`, `reels_skip_rate` (empty below a reach minimum) [O O036✓]. Insights lag
up to 48 h. No CTR on Reels: skip rate is the analogue. The in-app Retention chart gives
completion; the API has none.

| Order | Metric | What it grades | Reference |
|---|---|---|---|
| 1 | skip rate | the hook | no official benchmark; blog 30-40% unverified [O 2025-08 I042✓] |
| 2 | average watch time / length | the middle and the loop (above 100% = replays) | Metricool: average Reel watch time 8.5 s, brand-heavy [D 2026-06 I073] |
| 3 | sends per reach | the line worth sending | no credible benchmark; our median |
| 4 | follows per reach, profile visits | the promise of more | our median |
| 5 | saves, likes per reach | keep-this, follower approval | Socialinsider per-post saves [D 2026-02 I066] |

Compare only against our own median for the same length. Sizes: Socialinsider finds 45-60 s Reels
have the highest median views (10,374), 60-90 s close behind, over 180 s far lower [D 2026-07
I067✓, correlational]. Our 60 s sits at the top of that band; test 45-50 s cuts when a story
allows. Reels over 3 minutes aren't recommended to non-followers [O undated I032✓].

## 4. Packaging

- **Cover:** the grid crops to **3:4** (Jan 2025) [O 2025-01 I029]: keep the cover's question and
  subject inside the central 3:4 of the 9:16 frame. Use `cover_url` (our rendered cover) or
  `thumb_offset` [O O034]. The cover is the house style from `channels/why-arcade/identity.md`
  (film picture full bleed, lowercase question bottom-left in Jost, the ? with its vermilion square),
  designed with the `thumbnail` skill; one style across the grid so the grid reads as one channel.
  Covers show on the grid and in Explore tiles, not in the feed.
- **Caption:** line 1 is the hook as a question or claim with the topic noun ("why you can't catch a
  dollar"); one short line of context; the number's source in plain words; then hashtags. No link
  (not clickable [O I046]), no "AI", no begging. Saying "link in bio" does no harm [O 2025-07 I045]
  but we have nothing to link until the YouTube channel matters.
- **Hashtags:** at most **5**, specific (the topic, the pillar, one broad); they label content more
  than they add reach [O 2025-12 I028✓].
- **On-screen words** sit inside the safe zone: clear of the top-left profile chrome and the bottom
  caption and button zone; the format's own plate rules apply (`channels/why-arcade/format.md`).
- **Audio:** our own score and sound effects are original audio. Rename the audio (`audio_name`,
  once) to the film's question [O O034]. Trending audio is for remixes; don't swap the score.
- **Carousels:** an occasional "the film in 8 frames" save-magnet only (up to 20 slides [O 2024-08
  I037]); not part of the daily batch.

## 5. Cross-posting

- **Cross-posting:** the same clean 1080x1920 master TikTok and Shorts get, never the TikTok
  export; Instagram keeps other apps' marks out of recommendations [O 2024-04 I024]. Different
  caption, cover and hashtags per platform. Never repost publicly the same Reel.
- **Series:** link Reels of one world with the series feature [O 2025-08 I035] when two films share a
  world or hero.
- **Multilingual:** Meta AI translations dub speech; our films have no speech, so a second language
  is on-screen words only: a per-language account question for later, not now.

## 6. Labels

- Meta requires "AI info" for organic content with a **photorealistic** video or
  **realistic-sounding audio** digitally created or altered [O 2024-02 I049✓]. Our films are
  non-realistic code-drawn pixel art; the music is composed in code or by a music model and has no
  speech. Whether synthetic *music* needs the label is not stated; the risk of not labelling is
  penalties, the label has no stated distribution effect [O 2024-04 I050]. Decide it per film and note the reason in
  `channels/why-arcade/learnings.md` (see platform-policy "Labels"). Never put "AI" in anything viewers read.
- Conflict is shown symbolically, never graphic [O 2023 I004⚠].

## 7. Pre-publish checklist (every Reel)

- [ ] 1080x1920, at most 25 Mbps H.264, audio present, no foreign mark or border.
- [ ] Frame 1 is the promise (hero moving, words, number, sound); something changes at 0.5 s.
- [ ] Cover inside the 3:4 crop, readable at grid size; the question line is the caption's line 1.
- [ ] At most 5 hashtags; no link; no "AI" wording; the number's source stated.
- [ ] `python3 -I skills/virality/instagram/scripts/caption_check.py films/why-arcade/<slug>` has no FAIL (topic noun in the first 125 characters, first hashtag the topic, no CTA/bait); WARNs read and justified.
- [ ] The AI-info label decided, with its reason.
- [ ] Post as a trial reel if the account is eligible (the "Trial" toggle shows; 200+ followers per 2026 guides) and this is a hook test, else public once the owner approves.
- [ ] Hook type and meter type logged.
- [ ] Different first 3 s, hue and pillar from the last two Reels in the batch.

## 8. Post-publish diagnostic (24-72 h)

| If weak | It usually means | Change next time |
|---|---|---|
| Skip rate high (above our median, or above 50%) | the first 2 s promise nothing or start slow | open on the number or the reaction; motion and words in frame 1; trial-test two hooks on one body |
| Watch ratio low | the middle sags or the payoff comes too early | cut to 45-50 s; a visible change every 1.5-3 s; hold the number to about 80% |
| Watch fine, sends per reach low | nothing to send | one quotable line; a viewer test; a more surprising beat |
| Watch ratio under 100% on a loop film | the loop seam is visible or the ending signals the end | match last frame to first, resolve the sound on the bar |
| Reach low across several films | topic or originality problem, or too many near-alike posts | check for a notice, vary the first 3 s |

Change one thing at a time; record it in `learnings.md`.
