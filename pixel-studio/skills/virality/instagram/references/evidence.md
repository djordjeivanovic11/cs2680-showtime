# Evidence: instagram

Every claim the research found, grouped by topic, with its tag (legend in skills/virality/README.md). Generated from the
2026-11-03 research sweep and adversarial check; SKILL.md uses the strongest of these. A ✓ claim is shown in its
corrected wording. Numbers are as stated in the source; read the caveat before using one.

## distribution

- Mosseri (Jan 2025): 'The top three signals that matter most for ranking are watch time, likes and sends'; creators should 'pay close attention to average watch time, likes per reach, and sends per reach.' No weights given. [O 2025-01 I001]
  - numbers: top 3 signals: watch time, likes, sends; caveat: Exec statement relayed by trade press; no weights given. Comments not named among top signals.; downgraded by the adversarial check
- Likes are slightly more important for content shown to followers (connected), sends slightly more important for recommended content shown to non-followers (unconnected); so a teaser meant to reach new viewers should be built to be DM-forwarded. [O 2025-01 I001]
  - numbers: 'slightly more important' (no multiplier); caveat: Widely repeated '3-5x sends vs likes' multipliers have no Instagram source.
- Mosseri (May 2024): 'More important than watch time or like and comment counts is send rates', and 'sends per reach correlate more, in my experience, with overall reach than anything else'; rates matter more than raw counts. [O 2024-05 I002✓]
  - numbers: metrics: sends/reach, likes/reach, comments/reach; caveat: Exec statement via German trade press; 'in my experience' = observed correlation, not a disclosed weight. Ordering differs from Jan 2025 statement (watch time listed first).
- Mosseri (Feb 2025): creators need not worry whether viewers finish a video; what matters is how many seconds they actually watch, so 10 s watched on a 3-minute Reel counts like 10 s on a 15-second Reel. [O 2025-02 I003]
  - caveat: Contrasts with the system-card prediction that compares watch time against reels of the same length (see ig-card-95pct).
- Instagram's published Reels ranking signals, roughly in order of importance: viewer's recent activity (likes, saves, reshares, comments), viewer's history with the poster, information about the reel (audio, visuals, popularity), information about the poster. [O 2023-05 I004⚠]
  - numbers: 4 signal groups, ordered; caveat: 2023 document; Instagram has since moved to 'Your Algorithm' topic controls and new originality rules.
- Instagram makes Reels less visible when they are low-resolution or watermarked, muted, have borders, are majority text, or were already posted on Instagram; export clean full-frame 9:16 video with audio and no burned-in third-party logo. [O 2023-05 I004⚠]
  - caveat: Still consistent with 2024-2026 originality guidance, but the list itself is from 2023.
- The Reels Chaining card (updated 11 Nov 2025) lists nine predictions: use the audio, watch less than 3 s, click 'Interested', comment, watch more than 95% of viewers of same-length reels, tap a tall reel in Explore to go full screen, reshare, share off Instagram, follow the author. Meta notes these are the most important models, not all, and weights are undisclosed. [O 2025-11 I005✓]
  - numbers: top ~10 prediction models disclosed; caveat: Meta says it shows only the most important models and that models and signals change over time; no weights.
- Meta's Reels Chaining system card (updated 11 Nov 2025) lists the prediction 'How likely you are to watch more of a reel than 95% of users who watched reels of the same length', so watch time is judged against same-length reels. [O 2025-11 I005✓]
  - numbers: 95th percentile, same-length comparison; caveat: Our interpretation of how it combines with Mosseri's 'absolute seconds' statement is an inference.
- Instagram predicts the likelihood of following a Reel's author, using how many followers the author gained through that reel; follow conversion per Reel is itself an input. [O 2025-11 I005]
- Instagram Explore ranks in four stages (retrieval, two-tower first stage, multi-task second stage, final rerank) and scores items as Expected Value = W_click*P(click) + W_like*P(like) - W_see_less*P(see less) + ...; reranking applies diversity rules such as not showing items from the same author in sequence. [O 2023-08 I006⚠]
  - numbers: 4 stages; weights undisclosed; caveat: Engineering post, 2023; describes architecture, not current weights. Implication: negative feedback ('see less') subtracts, and one author rarely gets consecutive slots.
- Meta added a survey-based 'user true interest' model to Facebook Reels ranking (randomized in-feed 'how well does this match your interests' prompts); in A/B tests high survey ratings rose 5.4%, low ratings fell 6.84% and engagement rose 5.2%. [O 2026-01 I007]
  - numbers: +5.4% high ratings; -6.84% low; +5.2% engagement; sample: >10 million users in A/B tests; caveat: Facebook Reels, not Instagram; secondary write-up of the engineering post. Suggests Meta increasingly rewards perceived topic fit, not raw engagement.
- 'Your Algorithm' lets viewers see an AI summary of the topics shaping their recommendations and add/remove topics; launched on Reels (US) Dec 10 2025, Explore Apr 15 2026, and all of Instagram (Feed, Reels, Explore) globally in English Jun 10 2026, as 'one unified system'. [O 2026-06 I008]
  - caveat: How topics are inferred is not disclosed. Implication (inference): a clearly classifiable topic per Reel helps it match viewers who opted into that topic.
- At 3 billion monthly users, Mosseri said Instagram is being organized around what people use most, Reels and DMs, with growth driven by DMs, Reels and recommendations. [O 2025-09 I009]
  - numbers: 3 billion monthly users; caveat: Exec quote relayed by an analyst blog.
- Trial Reels: turn on the 'Trial' toggle before sharing; the Reel is shown to non-followers first, does not appear in followers' Feed/Reels tab or on the profile grid unless later shared to everyone, though some followers may see it via DMs or audio/location/filter pages. [O 2024-12 I011]
  - caveat: Updated 2025-06-26. Treat a trial as unlisted, not private.
- Trial reels are shown to non-followers first; creators can choose to have Instagram automatically share a trial reel with followers if it performs well 'within the first 72 hours', based on the views it receives. The threshold is not published, and the setting can be changed at any time. [O 2024-12 I012✓]
  - numbers: 72-hour evaluation window; threshold undisclosed; caveat: One vendor reports the auto-share choice persists as default for future trials.
- Trial Reels are available to creators with at least 1,000 followers and an account set to Public (Mosseri, July 2025). [O 2025-07 I013✓]
  - numbers: >=1,000 followers, public account; caveat: A vendor guide (superprofile.bio) claims 200 followers for professional accounts; unconfirmed. A new channel account starts below the threshold.
- Instagram reported that of 400,000+ active Reel creators studied before and after their first Trial Reel, 40% started posting Reels more often, and 80% of those increased their reach among non-followers. [O 2025-06 I014]
  - numbers: 40% posted more; 80% of those gained non-follower reach; sample: 400,000+ creators; caveat: Observational and self-selected (creators who post more); primary Instagram post not located. Mosseri reportedly said trials 'almost always' get less reach than normal Reels.
- Creators report gaining followers by re-posting their best past Reels as Trial Reels to reach non-followers; one creator credited trials with growth to 450,000 followers in two months. [A 2025-01 I016]
  - numbers: 450,000 followers in ~2 months (one creator); caveat: Self-reported; re-posting identical content may interact with originality/duplicate rules (originals are self-owned, so likely fine).
- In a small vendor test, the same two Reels posted as trials vs regular: one trial got more than double the views of its regular version, the other slightly fewer; treat trial lifts as noisy and repeat a test 2-3 times before believing it. [A 2026 I017]
  - numbers: >2x on one, slightly fewer on other; sample: 2 reels; caveat: n=2.
- Trial Reels are reportedly evaluated independently and do not affect the ranking of the account's standard Reels, so failed trials should not drag down regular posts. [P undated I019]
  - caveat: Attributed to Meta docs by a vendor; primary not located.
- Instagram Help Center: Reels can be up to 20 minutes, but 'Reels over 3 minutes won't be recommended to new audiences.' Keep teaser Reels at or under 180 s. [O undated I032✓]
  - numbers: 3-minute recommendation ceiling; caveat: Read from search snippet; the live page did not render to our fetcher. Socialinsider also states >3 min Reels are not placed in the Reels tab. Some sources treat it as a soft, not hard, cutoff.
- Mosseri advised adding music to photo carousels because carousels/photos with music become eligible for the Reels tab, giving more chances to reach non-followers. [O 2024-10 I038]
  - caveat: Exec advice via secondary press; date may be late 2024.
- Carousels get a 'second chance': Instagram may re-show a carousel at its next slide to a viewer who scrolled past the first, so slide 2 should work as an alternative hook. [P undated I039]
  - caveat: Widely repeated in practitioner guides; primary Mosseri wording not located.
- Since Aug 2025 users can repost Reels, posts and carousels to their followers' feeds (credited to the original) and a Friends tab in Reels shows what friends liked or commented on; friend interactions are now a distribution path in themselves. [O 2025-08 I040]
  - caveat: Product announcement relayed by vendor blog.
- Sesame Street's Instagram tripled Reels output in 2023 with native 9:16 originals: Reels were 25% of posts but drove 57% of reach, 94% of views on its top 5 Reels came from new users, and new followers rose 609% YoY (482K). [A 2024 I080⚠]
  - numbers: 25% of posts -> 57% of reach; 94% new users; +482K followers; sample: one account, 2023; caveat: Self-reported award entry; strong brand.

## metrics

- Trial Reel results (views, likes, comments, shares) appear about 24 hours after posting, with a comparison against the creator's previous trials; judge trials at 24-72 h, not after minutes. [O 2024-12 I012]
  - numbers: ~24 h to first metrics
- Since Aug 2024 'Views' is Instagram's primary metric across Reels, photos, carousels, Stories and Live (repeat views count); impressions were removed from Insights and from the API in Apr 2025. [O 2024-08 I041]
  - caveat: API switch date (2025-04-21) from SocialPilot, not verified.
- Since late Aug 2025 Reels Insights show a per-reel Retention chart and a Skip Rate (share of viewers who skipped before the first 3 seconds), replacing View Rate. The API exposes reels_skip_rate ('percentage of views from people who skipped during the first 3 seconds'), marked in development. [O 2025-08 I042✓]
  - numbers: skip window = first 3 s; caveat: No official 'good' skip-rate benchmark; blog claims of 30-40% are unverified.

## benchmarks

- Socialinsider: average Instagram engagement rate by followers was 0.48% in 2025 (0.50% in 2024); by format Carousels 0.55%, Reels 0.52%, images 0.37%. [D 2026-02 I066]
  - numbers: overall 0.48%; carousel 0.55%; Reels 0.52%; images 0.37%; sample: 67,541,436 posts, 579,000+ brand accounts (1K-1M followers); caveat: Denominator = followers, (likes+comments) only. Page claims '24% YoY drop' that its own table doesn't support; Q2/Q3 2026 callouts: Reels 0.48%, carousels 0.50%.
- Socialinsider median-style views per post by account size: Reels 580 (1-5K followers), 1,000 (5-10K), 2,460 (10-50K), 6,095 (50-100K), 16,035 (100K-1M); carousels got more views than Reels in every tier (e.g. 993 vs 580; 35,370 vs 16,035). [D 2026-02 I066]
  - numbers: Reels 580 / 1,000 / 2,460 / 6,095 / 16,035 views per post by tier; sample: 67.5M posts; caveat: Brand accounts; Instagram counts carousel views per exposure incl. repeat swipes; conflicts with Buffer's Reels-reach advantage.
- Socialinsider saves per post (Reels / carousels / images): 7/8/3 at 10-50K followers, 22/35/10 at 50-100K, 96/98/43 at 100K-1M; Reels draw the most comments (e.g. 12 vs 10 vs 4 at 10-50K). [D 2026-02 I066]
  - numbers: see numbers in claim; sample: 67.5M posts
- Socialinsider cross-platform (Jan 2025-Jun 2026): Reels engagement rate 0.45% in 2026 (TikTok 2.60%, Shorts 0.30%); comments per video Reels 20, TikTok 50, Shorts 10; average Reels views 625 (<5K followers) to 18,300 (100K-1M), below Shorts in every tier. [D 2026-08 I068]
  - numbers: Reels ER 0.45%; 20 comments/video; views 625-18,300 by tier; sample: 36,728,389 Reels; 35,578,161 TikToks; 7,516,673 Shorts; caveat: TikTok ER includes shares, Reels/Shorts don't; tier counts don't reconcile with totals.
- Socialinsider Stories (Jan-May 2025): exit rate is 23.8% on the first Story, 20.5% second, 18.5% third, settling near 12.5% by the 15th; reach rate peaks for sequences of about 6-13 Stories; Stories reach per follower falls from 3.3% (1-5K) to 0.25% (100K-1M). [D 2025-06 I069]
  - numbers: exit 23.8% -> ~12.5%; sweet spot 6-13 Stories; sample: ~161,180 Stories from ~46,500 brand accounts; caveat: Sample counts inconsistent on page; Stories rarely reach non-followers, so they serve existing followers (e.g. to push the new film link).
- Buffer: Reels get 1.36x the reach of carousels and 2.25x that of single images, while carousels get 1.12x the engagement of Reels and 2.14x that of images. [D 2024-10 I070]
  - numbers: Reels reach 1.36x carousels, 2.25x images; carousel engagement 1.12x Reels; sample: 4M+ posts, Jan 2022-Oct 2024; caveat: Buffer users only; text says averages, charts say medians.
- Metricool (Jan-Feb 2026 vs 2025): average Reel watch time was 8.5 s, more than double the prior year; Reels got 4x+ the interactions of single images; carousels 9x the saves of single images; Instagram Reels got ~30% fewer views and 14% fewer interactions than TikTok videos; most views arrive within 3 days of posting. [D 2026-06 I073]
  - numbers: 8.5 s avg watch time; Reels -30% views vs TikTok; sample: 24,364,803 posts from 375,118 accounts; caveat: Two-month windows only; brand-heavy sample.
- Metricool's 2026 Social Media Study found Instagram Reels reach fell 35% and post reach 31% year over year. [D 2026-01 I074]
  - numbers: Reels reach -35%; posts -31% YoY; sample: 39,762,999 posts from 1,059,949 accounts, 10 platforms; caveat: Conflicts with Metricool's own Jun 2026 study showing views and watch time up; different periods and samples.
- Rival IQ 2025: all-industry median Instagram engagement rate is 0.36% per post (by followers); Higher Education is the top industry at 2.1% (5.8x), with carousels the highest-engaging format for higher-ed, then Reels. [D 2025 I075]
  - numbers: median 0.36%; Higher Ed 2.1%; sample: ~150 companies per industry; caveat: Figures read from Rival IQ blog/secondary summaries; PDF too large to open. Higher-ed institutions are not explainer creators.
- Dash Social H1-2025 Instagram benchmark: Reels engagement rate 2.7% and ~289.5K views per post vs carousels 2.9% and ~363.3K. [D 2025-08 I076]
  - numbers: Reels 2.7%, 289.5K views; carousels 2.9%, 363.3K; sample: 2,967 global companies, Jan 1-Jun 30 2025; caveat: Numbers taken from a search excerpt (PDF could not be parsed); ER denominator likely reach, hence far above follower-based rates; large brands.
- Fanpage Karma: Instagram carousels had 13% higher reach than Reels, ~1.5x the engagement rate and ~50% more likes per reach, with virtually identical share rates. [D 2025 I077]
  - numbers: +13% reach; 1.5x engagement; +50% likes/reach; sample: ~700,000 posts (Instagram + TikTok), Jan 1-May 31 2025; caveat: Metric definitions not given; Instagram-only n not stated; contradicts Buffer.
- Emplifi: only 11% of brands' Instagram posts were Reels though 87% of brands used Reels at least once a quarter; Reels earned 75 median interactions per post vs 74 for carousels (Q2). [D undated I079⚠]
  - numbers: 11% share; 87% adoption; 75 vs 74 median interactions; caveat: Year of the quarter not confirmed (likely 2023-2024).

## hooks

- Inputs to Instagram's 'watch less than three seconds' prediction include how often the reel was watched at least 3 s, dismissed, viewed with sound on, and skipped within two seconds of opening: the first 2-3 seconds directly feed a ranking model. [O 2025-11 I005]
  - numbers: <3 s and <2 s windows
- Practitioner consensus for Reels: put the claim or payoff in the first 1-3 s with no greeting or context, add on-screen text for sound-off viewers, and A/B test by changing only the first 2-3 s while keeping the body identical, then compare skip rate. [P 2026 I081]
  - caveat: Instagram's own pages variously say hook in 3 s (Creators) and 5 s (Business).
- Jenny Hoyos: a hook should be under ~3 s, visual, understandable on mute, and foreshadow the payoff ('the most underrated thing in hooks is foreshadowing'); right after it, say what's coming, what the conflict is and what viewers get by the end; adjust pacing per platform rather than reposting identically. [A 2024 I082]
  - numbers: <3 s hook; caveat: Single (very successful) creator; Shorts-focused, applied to Reels by inference.

## pacing-structure

- In Jan 2025 Instagram raised the Reel length limit from 90 seconds to 3 minutes, saying 90 seconds 'isn't always enough time to tell a story'. [O 2025-01 I030]
  - numbers: 90 s -> 180 s
- In Nov 2025 the Reels camera began allowing recordings up to 20 minutes; rollout varies by account and the upload cap for externally edited files is reported inconsistently (15 vs 20 minutes). [O 2025-11 I031]
  - numbers: 20 min recording; caveat: Buffer says uploads up to 15 min; others say 20.
- Socialinsider (published 14 Jul 2026; 9.77M organic Reels from 1K-1M-follower accounts, Jan-Jun 2026): 45-60 s Reels had the highest median views (10,374) and engagement (0.35%); 0-30 s 4,700 views (0.28%); 30-45 s 8,564; 60-90 s 9,790 (0.30%); 90-120 s 8,000; 120-180 s 9,000 (0.33%); over 180 s 4,428 (0.15%). [D 2026-07 I067✓]
  - numbers: 45-60 s: 10,374 median views, 0.35% ER; >180 s: 4,428, 0.15%; sample: 9,771,822 Reels from 295,475 profiles, Jan-Jun 2026; caveat: Brand accounts; correlational (content type confounds length); ER by followers. Supports 45-90 s teasers and a hard stop under 180 s.
- Guo, Kim & Rubin (L@S 2014): across 6.9M MOOC video sessions, shorter videos were much more engaging (recommend segments under 6 minutes), Khan-style hand-drawn tablet videos and faster, enthusiastic speech held attention better, and high production value mattered less. [D 2014-03 I083⚠]
  - numbers: <6 min recommendation; sample: 6.9 million watching sessions, 4 edX courses; caveat: Students in courses, not feed scrollers; says nothing about recommender systems. Supports drawn explanatory visuals and brisk narration.
- A multimodal analysis of popular science creators' Reels found they combine deictic gestures, subtitles and dense visual-spoken pairing to make specialized content followable and highlight key points. [D 2026 I084]
  - sample: qualitative sample of science Reels; caveat: Qualitative; no performance data. For faceless pixel art, on-screen pointers/arrows play the gesture role (inference).
- Practitioner guides claim 7-15 s Reels get the highest retention (60-80%) and that retention rarely stays above 30% beyond 45 s; no underlying dataset is disclosed. [P 2025 I087]
  - numbers: 7-15 s: 60-80% retention claim; caveat: Unsourced; conflicts with Socialinsider's 45-60 s view peak. Completion % and total watched seconds trade off.

## packaging

- Meta's Reels creative essentials: build 9:16 full-screen, include audio (voiceover, music, SFX), keep key text and the opening hook inside the Reels safe zone, put the CTA at the end inside the safe zone; ad campaigns following them saw 2x delivery to Reels. [O 2024-11 I010]
  - numbers: 2x delivery to Reels placement; caveat: Ads context; delivery result is for paid placements.
- Since Dec 2025 Instagram is gradually limiting captions on posts and Reels to five hashtags, saying 'using fewer (up to 5) more targeted hashtags, rather than many generic ones, can improve both your content's performance'. The old limit was 30. [O 2025-12 I028✓]
  - numbers: max 5 hashtags (was 30); caveat: Rolled out gradually.
- Mosseri: hashtags do not increase reach; they help label what a post is about and connect posts (search/categorization). [O 2025-12 I028]
  - caveat: Statements from Feb and May 2025 quoted in the article.
- Since Jan 2025 the profile grid shows posts in a 3:4 vertical crop (Reels stay 9:16, static posts 4:5), so Reel covers must keep the title and subject inside the central 3:4 area. [O 2025-01 I029]
  - numbers: grid 3:4; Reels 9:16; feed 4:5; caveat: Announced by Mosseri; relayed by press.
- Carousels hold up to 20 photos/videos (since Aug 2024) and can carry music for the whole swipe. [O 2024-08 I037]
  - numbers: max 20 slides
- Fanpage Karma: posts with on-image/on-video text overlays got 38% more reach per follower and 40% more engagement, but posts without text had ~60% more interactions per view. [D 2026 I078]
  - numbers: +38% reach/follower; +40% engagement; -60% interactions/view; sample: 1,000 Instagram posts; caveat: Small sample, method not described, Reels and images pooled.
- A study of 400 coded TikTok videos found the creator's follower count was the strongest predictor of virality, with shot scale, on-screen text, perspective and video lifespan also mattering. [D 2021-11 I086⚠]
  - sample: 400 labelled TikTok videos; caveat: Small, TikTok, pre-2022 recommender; follower effect means a new account should expect low baselines.

## audio

- Instagram predicts whether a viewer will visit a Reel's audio page (a proxy for making their own Reel with it) and uses audio as a content signal. [O 2023-05 I004⚠]
  - caveat: Matters mostly for trend/remix audio; an original narration track will rarely be reused.
- Meta (Nov 2024 developer blog on Reels ads): 'Over 75% of Reels views on Instagram are sound on'; 50% of time on Instagram is spent on Reels (Q1 2024 earnings); 3.5B Reels are shared daily across Facebook and Instagram (Q4 2023 earnings). [O 2024-11 I010✓]
  - numbers: >75% sound-on; 50% of IG time on Reels; 3.5B Reels shares/day (FB+IG); caveat: Ads-focused post; share figure is cross-app. Other Meta-attributed figures (80-90% sound-on) circulate without primary source.

## cadence-timing

- Practitioners commonly cap Trial Reels at about 5 per day to avoid restrictions; a ~20/day ceiling is widely reported but not confirmed by Instagram. [A undated I018]
  - numbers: ~5/day practice; ~20/day reported cap; caveat: No official limit published.
- Brands averaged 8 Reels, 5 carousels and 7 images per month in 2025 (Reels +33% YoY, images -30%), and annual follower growth roughly halved (e.g. 10-50K accounts 33.8% -> 17.2%). [D 2026-02 I066]
  - numbers: Reels 8/mo; carousels 5/mo; images 7/mo; growth 33.8% -> 17.2% (10-50K); sample: 67.5M posts
- Buffer (13 Aug 2025; ~2.1M feed posts from 102K accounts; fixed-effects model): versus not posting, weekly follower growth rate rises +0.12% at 1-2 posts/week, +0.26% at 3-5, +0.44% at 6-9 and +0.66% at 10+; reach per post rises ~12%/18%/24% at 3-5/6-9/10+ vs 1-2 posts/week; Buffer calls 3-5/week the sustainable sweet spot. [D 2025-08 I071✓]
  - numbers: +0.12/+0.26/+0.44/+0.66% growth; +12/18/24% reach per post; sample: 2.1M posts from ~102,000 accounts; caveat: Observational; all feed formats pooled; returns keep rising with volume, '3-5' is a sustainability judgment.
- Buffer: best Instagram slots are Thursday 9 a.m., Wednesday 12 p.m. and Wednesday 6 p.m. local time; Wednesday is the best day, Friday and Saturday the worst, 1-5 a.m. lowest; evenings 6-11 p.m. are suggested for Reels. [D 2026-09 I072]
  - numbers: Thu 9am; Wed 12pm; Wed 6pm; sample: 9.6M Instagram posts (of 52M across 10 platforms), Jan 2024-Dec 2025; caveat: Metric is median engagement per follower, all formats pooled; SocialPilot's 7M-post study instead favors 7-9 a.m. Timing effects are small compared with content.
- Mosseri: there is no single right posting frequency (creators succeed posting monthly or several Reels a day); in a June 2026 Q&A he said that with enough quality content high volume is fine and the real limit is keeping the pace. [O 2025 I088]
  - caveat: June 2026 Q&A relayed by Kontentino; exact wording unverified.
- Most Reel views arrive within the first three days after posting, so a teaser's performance can be judged and a follow-up decided by day 3. [D 2026-06 I073]
  - numbers: ~3 days; sample: 24.4M posts; caveat: Recommendations can resurface older Reels later.

## series

- Since Aug 2025 creators can link Reels into a series (at caption time or via the overflow menu on posted Reels); viewers get a bottom-left button to jump to the next part. [O 2025-08 I035]
  - caveat: Instagram said it may boost watch time and turn casual viewers into followers (stated intent, no data).
- Instagram has been testing 'Early Access Reels' (lock a new Reel to existing followers for 24 h) and 'IG Series' (episodic grouping of short Reels). [P 2026 I036]
  - numbers: 24 h follower-only window; caveat: Tests reported by roundup blogs; not verified against Instagram.

## crosspost-originality

- Since Apr 30 2024, when identical copies of a Reel exist Instagram recommends only the original (if relatively new, matched by audio and visual signals), labels copies with a link to the original creator, and makes aggregator accounts ineligible for recommendations. [O 2024-04 I020]
  - caveat: Mosseri said originality is predicted by classifiers, not known with certainty.
- Substantially altered versions of existing content, such as new voiceovers, memes, parody compilations and reaction remixes, are not replaced by the original in recommendations. [O 2024-04 I020]
- Instagram's originality test: content is original if you made it or materially enhanced it (narration, storyline, graphics, overlaid text that does more than describe); borders, watermarks, speed changes, a new caption or just crediting the creator do not count, nor do screenshots. [O undated I021]
  - caveat: Page footer (c) 2026; no effective date. Drawn-in-code pixel animation with original narration is clearly original; risk is only re-posting identical cuts across own accounts.
- An account that mostly posts unoriginal content may 'not be seen in recommendations to new audiences'; eligibility returns when 'a significant percentage' of recently posted reels, photos and carousels are original over a rolling 30-day period; followers are unaffected; decisions can be appealed. [O undated I021✓]
  - numbers: rolling 30-day window; 'significant percentage' undefined
- On Apr 30 2026 Instagram extended the aggregator crackdown to photos and carousels: accounts that mainly repost others' photos/carousels lose recommendation eligibility (Feed suggestions, Discover); added commentary, voiceover, unique text or creative edits count as transformation, watermarks and speed changes do not. [O 2026-04 I022]
  - caveat: Reported by TechCrunch from Instagram's announcement; no numeric threshold given.
- Mosseri (Oct 2024): watermarking a Reel with your own logo does not affect reach; Instagram tries not to recommend Reels with logos from other apps. [O 2024-10 I023✓]
- Editing a Reel in another app is not penalized as long as no other app's watermark is visible; the same video posted natively (clean export) to TikTok, Shorts and Reels is acceptable if every copy is clean. [O 2024-04 I024]
  - caveat: Instagram has never published a rule on a creator cross-posting their own clean video across platforms; the 'only the original is recommended' rule concerns copies on Instagram.
- Since 2021 Instagram has kept Reels with a visible TikTok logo out of Explore and Reels recommendations; they still reach followers. [O 2021-02 I025⚠]
  - caveat: Old, but consistent with the 2024 own-logo clarification.
- Mosseri's 2026 outlook lists 'continue to improve ranking for originality' as a priority and treats realistic generative-AI content as the main threat to authentic creators. [O 2026-01 I026]
  - caveat: Exec essay via trade press.

## shorts-to-longform

- Instagram is testing 'Features', horizontal long-form videos up to 90 minutes for select creators (Brazil, then US), each linkable from up to 8 Reels and surfaced on the Instagram TV app; Meta has paid some creators $50,000-$500,000 to post them. [O 2026-10 I033]
  - numbers: up to 90 min; up to 8 linked Reels; $50k-$500k deals (Business Insider); caveat: Limited test; monetization model not set. Could later host full films natively, which would conflict with sending viewers to YouTube.
- Mosseri long argued that 10-20 minute videos reduce friend content and sending, which is why Instagram resisted long-form; Instagram now says short and long video should work together. [O 2026-10 I034]
- Instagram bios can hold up to 5 links (since Apr 2023, all account types), but only the first shows directly; the rest sit behind a tap, so the YouTube link goes first. [O 2023-04 I044⚠]
  - numbers: max 5 bio links; caveat: Old but no later change found.
- Mosseri has repeatedly said writing 'link in bio' in a caption does not affect reach (restated July 2025). [O 2025-07 I045]
  - caveat: No official statement found on whether naming YouTube in a Reel affects reach.
- Reels and feed captions have no clickable external links for ordinary creators: links in the Edits app overlay may only point to an Instagram account or public Reel; product/affiliate tags in Reels are limited tests; clickable caption links were tested only for Meta Verified subscribers (~10/month). [O undated I046]
  - numbers: ~10 caption links/month (Meta Verified test); caveat: Composite of several 2025-2026 reports; link rules are in flux. Stories link stickers (available to all accounts) and the bio remain the routes to a long-form film.
- Meta tested limiting Facebook professional-mode accounts and Pages to two link posts unless they pay for Meta Verified (Facebook only, Dec 2025); Meta is steering link-sharing toward paid tiers. [O 2025-12 I047]
  - numbers: 2 link posts; caveat: Facebook, not Instagram; limited pilot; publishers excluded.
- Cleo Abram's approach: find 'bricks' inside a long-form video that deserve their own short-form treatment (not trims), and use shorts to test ideas and introduce viewers to the long videos. [A 2024 I048]
  - caveat: Summary page paraphrase; single creator; no conversion data.

## multilingual

- Meta AI translations (Aug 19 2025): creators toggle 'Translate your voice with Meta AI' before publishing; Meta dubs the voice keeping its tone, with optional lip sync; viewers see 'Translated with Meta AI' and can switch to the original; available to all public Instagram accounts (Facebook: 1,000+ followers). [O 2025-08 I055]
  - caveat: At launch not available in the EU, UK, Texas, Illinois and some other regions.
- Meta AI Reels translation launched with English and Spanish (Aug 2025), was announced broadly on 9 Oct 2025 with English, Spanish, Hindi and Portuguese, then added Bengali, Tamil, Telugu, Marathi and Kannada, and on 14 Jul 2026 French, German, Italian, Japanese and Korean on Instagram: 14 languages (Mosseri). A separate Meta release cites 18. Free for all public Instagram accounts where Meta AI is available, and for Facebook creators with 1,000+ followers. [O 2026-07 I056✓]
  - numbers: 14 languages (Jul 2026); caveat: An 18-language figure also appears in Meta material; availability is region-dependent.
- Meta's newsroom (updated Jan 15-16 2026): Reels translation, dubbing and lip sync rolled out to everyone in Bengali, Tamil, Telugu, Kannada and Marathi, plus Devanagari and Bengali-Assamese fonts in the Reels text tool. [O 2026-01 I057]
  - numbers: 5 new languages
- As of Jul 2026 Reels AI translation was excluded in South Korea, Australia, Turkey, South Africa, Nigeria and the US states of Texas and Illinois; creators pick up to two languages per translation; Facebook allows up to two speakers and up to 20 self-uploaded dubbed tracks per Reel. [P 2026-07 I058]
  - numbers: 2 languages per translation; 20 own dubbed tracks (Facebook); caveat: EU/UK status after launch not confirmed; check in-app.
- Meta reports up to a 20% increase in viewership for translated content. [O 2025-08 I055]
  - numbers: up to +20% viewership; caveat: 'Up to' figure, no method, no per-language breakdown.
- Meta's translation works best on clear speech without background noise or multiple speakers; for a pixel-art Reel lip sync is irrelevant, but a clean voice stem under music matters. [P 2025-08 I055]
  - caveat: Untested on synthetic TTS narration; the dub clones the narrator's voice, which then is AI audio twice over.
- Instagram has no YouTube-style multi-language audio track per Reel for creators: either let Meta AI dub one Reel per viewer or upload each language as a separate Reel (or account); Facebook alone allows uploading own dubbed tracks. [P 2026 I059]
  - caveat: Vendor guide; Maginative said creators may upload own translated audio in the Meta tool; not confirmed for Instagram.
- Edits (Jul 2026) can auto-translate captions into a second language and show bilingual captions, in about 15 languages. [O 2026-07 I060]
  - numbers: ~15 languages; caveat: Machine translation: proofread.

## ai-disclosure-policy

- Mosseri (Dec 31 2025): authenticity is becoming scarce, feeds are 'starting to fill up with synthetic everything', and it will be 'more practical to fingerprint real media than fake media'; he expects AI detection to get worse. [O 2025-12 I027]
  - caveat: No ranking change announced; direction of travel only.
- Meta requires people to use its AI disclosure tool for organic content 'with a photorealistic video or realistic-sounding audio that was digitally created or altered', and 'may apply penalties if they fail to do so'; the label shows as 'AI info'. A realistic synthetic narrator (e.g. ElevenLabs) is realistic-sounding audio, so it falls under the rule. Meta's help page names 'a reel with a realistic AI voiceover' as needing a label and 'a cartoon-style landscape video' as not (re-verified 2026-11-10; skills/platform-policy register I-DIS). [O undated I049✓]
  - caveat: Read via search snippet (page did not render to fetcher); snippet may use the older 'Made with AI' name. Still images exempt. Pixel-art visuals are not photorealistic, so only the audio triggers the rule.
- Meta renamed 'Made with AI' to 'AI info' (Jul 1 2024); since Sep 2024 content only edited with AI shows the label in the post menu rather than on the post; Meta's policy page states no distribution effect for the label (demotion applies to fact-checked False/Altered content). [O 2024-04 I050]
  - caveat: Updated May, Jul, Sep 2024 and a 2025-10-23 date in header.
- German trade press reports Instagram's position that using the AI label has no influence on reach or distribution; no Instagram source states a reach penalty for a correct label. [P 2026-05 I051]
  - caveat: Secondary; absence-of-evidence. Contrast ig-ai-unlabelled-profile-reach.
- Instagram added an opt-in 'AI creator' profile label (May 2026) for accounts that regularly use AI creation tools; it builds on post-level 'AI info' labels, which take precedence when both apply. [O 2026-05 I052]
  - caveat: Reported; criteria for 'regularly' not defined.
- Reports (Aug 31 2026) say Instagram renamed the profile tag 'AI-generated profile' and will limit the reach of accounts featuring AI-generated people that do not carry it, with no reach impact for accounts that label proactively. [P 2026-08 I053]
  - caveat: Not verified against a Meta primary source; targets AI-generated people/influencers, not narrated explainers.
- Mosseri: Instagram should not filter out AI content but should tell people whether content is AI; he is 'very worried' about AI copies of creators' work. [O undated I054]
  - caveat: Podcast quote via secondary.

## monetization

- Instagram pays little for Reels views: Reels Play bonuses were phased out in 2023 and Mosseri said in 2024 that creator payouts were 'burning money' and led to lower-quality content; income comes from subscriptions, gifts, brand deals and driving traffic elsewhere. [P 2024-06 I065]
  - caveat: No current official Meta page on 2026 Reels payouts retrieved; third-party thresholds (5k-10k followers, 55% share) conflict and are unverified.

## community-guidelines

- Meta (Jan 7 2025) ended US third-party fact-checking in favor of Community Notes and said it would take a personalized approach that recommends more political content to people who want it. [O 2025-01 I063]
  - caveat: Whether the default political-content limit was lifted for non-US users is unclear.
- Content depicting violence (e.g. people fighting) is allowed but not recommended under Instagram's Recommendation Guidelines; war explainers should depict conflict symbolically rather than graphically to stay recommendable. [O 2023-05 I004⚠]
- Instagram may remove intense graphic violence; Meta's Oversight Board cases show awareness/documentary content can stay up behind a warning screen, and warning-screened content is a separate matter from recommendation eligibility. [O undated I064⚠]
  - caveat: Oversight decisions date from 2022-2025; check the current Violent and Graphic Content standard.
- A study of NASA's Reels and IGTV (136,000+ comments) found high interaction but mostly dissemination rather than dialogue, with comments ranging from curiosity to confrontation and science denial; plan comment moderation for factual explainers. [D 2025 I085]
  - numbers: 136,000+ comments; sample: 136,000+ comments; caveat: Single institutional account.

## tooling

- Trial Reels can be scheduled in the Instagram app (Mosseri, April 2026) and some third-party schedulers now set the trial flag, but whether the Content Publishing API exposes a trial parameter is disputed. [P 2026-04 I015]
  - caveat: SocialKit (Jun 2026) says the API has no trial parameter; Posteverywhere (Jul 2026) and Superprofile (Oct 2026) say they can schedule trials. Verify against the API before automating.
- Reels skip rate is exposed in the Instagram Insights API but returns empty for low-reach Reels below an undisclosed view minimum. [O 2025-12 I043]
  - caveat: Date approximate.
- Instagram's free Edits app (global since late Apr 2025) exports watermark-free video up to 4K, with clips up to 10 minutes, so exports carry no penalized third-party watermark. [P 2025-04 I061]
  - numbers: up to 4K; up to 10 min; caveat: Launch-date reports conflict (Mar 13 pre-order vs late April). Not needed if exporting clean MP4s from our own pipeline.
- Practitioner consensus: upload Reels as 1080x1920 9:16 H.264 MP4 at 30 fps, roughly 8-10 Mbps or higher, with 'Upload at highest quality' turned on; 4K uploads are re-encoded and give no visible gain. [P 2026 I062]
  - numbers: 1080x1920, 30 fps, >=8-10 Mbps; caveat: Not an Instagram spec. For pixel art, a 270x480 vertical logical canvas scales exactly 4x to 1080x1920 (inference for this pipeline).

## Refuted or superseded (do not use)

- In Mar 2024 Instagram and Threads started limiting 'political content' (governments, elections, social topics) from non-followed accounts by default in Explore, Reels, in-feed recommendations and suggested users. In Jan 2025 Meta reversed this: political content is being phased back into recommendations 'with a more personalized approach', with a less / standard (default) / more setting. History topics are no longer suppressed by default; content from followed accounts was never affected. [O 2024-03 I063]

## Where sources disagree

- Which signal leads: Mosseri (May 2024, OnlineMarketing.de) said send rate matters more than watch time and correlates with reach more than anything else; Mosseri (Jan 2025, Social Media Today) listed watch time, likes and sends as the top three, watch time first, with sends only 'slightly' more important for non-follower reach.
- Watch time as absolute vs relative: Mosseri (Feb 2025) says absolute seconds watched matter, not completion; Meta's Reels system card (Nov 2025) predicts whether a viewer watches more than 95% of viewers of same-length reels, a length-normalized measure.
- Reels vs carousels reach: Buffer (4M posts, 2022-2024) finds Reels get 1.36x carousel reach; Fanpage Karma (~700K posts, Jan-May 2025) finds carousels get 13% more reach; Socialinsider (67.5M posts) reports carousels with more views per post than Reels in every follower tier.
- Reels reach trend: Metricool's Jan 2026 study reports Reels reach down 35% YoY; Metricool's Jun 2026 Instagram study reports views up 26.6%, watch time up 118% and (per secondary coverage) Reels reach up 12%.
- Best Reel length: Socialinsider (9.8M Reels, 2026) finds 45-60 s peaks on views and engagement; OpusClip and other practitioner guides claim 7-15 s maximizes retention (no dataset); Hootsuite reportedly cited 21-34 s (unverified).
- Best time to post: Buffer (9.6M posts) says Thu 9 a.m. / Wed noon / Wed 6 p.m. with evenings for Reels; SocialPilot (7M posts) says 7-9 a.m.
- Posting frequency: Buffer's numbers show follower growth rising through 10+ posts/week yet it recommends 3-5; Rival IQ finds Higher Ed has the top Instagram engagement despite below-median posting frequency.
- Engagement-rate scale: Socialinsider ~0.45-0.55% and Rival IQ 0.36% (by followers) vs Dash Social 2.7-2.9% (likely by reach) and Buffer 3.3-6.9% (by reach); benchmarks are not comparable without the denominator.
- Trial Reels eligibility: Mosseri/Social Media Today say 1,000+ followers and public; Superprofile says 200 followers for professional accounts. API scheduling of trials: Posteverywhere/Superprofile say yes; SocialKit says the Content Publishing API has no trial parameter.
- Hook window: Instagram Creators pages say hook in the first 3 seconds; Instagram's business Reels page reportedly says 5; the system card uses both <3 s watch and <2 s skip signals.
- Reel length cap: Instagram camera records 20 minutes; Buffer says uploads up to 15 minutes; others say 20. Recommendation ceiling at 3 minutes is described as hard by some sources and soft by others.
- AI label and reach: Meta's labeling page and German trade press say labels don't change distribution; Aug 2026 reports say Instagram will limit reach of AI-generated-people accounts that don't carry the profile label.
- Edits launch date: Storyboard18 (Jan 2025) said launch Mar 13 2025; Later reports global availability on Apr 29 2025 coverage.
- Socialinsider internal: its Instagram page says engagement fell ~24% YoY while its table shows 0.50% -> 0.48% (~4%); its 'Q3 2026' label appears on a Feb 2026 article.

## Known gaps (not researched or not found)

- No benchmark found for sends per reach or likes per reach (the metrics Mosseri says to watch), nor any education/history-niche Reels benchmark measured by reach.
- No data found on Instagram Reels -> YouTube long-form conversion (click-through from bio/Story links, or YouTube 'external: Instagram' traffic).
- No verified Instagram case studies for Kurzgesagt, Simple History, Johnny Harris, Veritasium, Dhruv Rathee or non-English explainer/history accounts (QuantumFracture, Manual do Mundo, Simplicissimus, Nota Bene); searches returned nothing specific.
- Instagram does not publish thresholds for Trial Reel auto-share, the originality 'significant percentage', the 3-minute recommendation ceiling enforcement, or the skip-rate API minimum.
- The Help Center pages (AI disclosure 761121959519495, Reels length 225190788256708, recommendation guidelines 313829416281232) did not render to the fetcher; their wording comes from search snippets. Whether a synthetic narrator over non-photorealistic pixel art must carry 'AI info' rests on the Help Center example 'a reel narrated with a realistic AI-generated voiceover' (yes, by its plain reading).
- Whether Meta AI translations work on synthetic TTS narration, and whether they are available in the EU and the owner's region, is unconfirmed.
- Current (2026) Instagram creator monetization terms for Reels (ad revenue share, subscriptions, gifts thresholds) not found on an official page.
- Dash Social and Rival IQ PDFs could not be parsed; their figures come from excerpts and summaries.
- No controlled study of hook formats on Reels (only vendor tests); no Instagram-specific academic recommender paper newer than the 2023 Explore post and the system card.
- The web-search budget (200 per turn) ran out before checking Early Access Reels, IG Series, the 3-billion-user quote date and an education-account watch-time benchmark; these remain secondary-only.
