# Evidence: youtube

Every claim the research found, grouped by topic, with its tag (legend in skills/virality/README.md). Generated from the
2026-11-03 research sweep and adversarial check; SKILL.md uses the strongest of these. A ✓ claim is shown in its
corrected wording. Numbers are as stated in the source; read the caveat before using one.

## distribution

- Since about March 2026 YouTube has been showing some mobile viewers a survey asking whether a video 'feels like AI slop' (five-point scale from 'not at all' to 'extremely'; some users see yes/no). It is an unannounced test reported via creator screenshots; YouTube has not said how answers affect recommendations or monetization. [P 2026-06 Y005✓]
  - numbers: 5-point scale; test began 2026-03; caveat: Weighting and consequences undisclosed. Implication: visible craft and clearly human-authored narration reduce slop perception.
- Todd Beaupré (YouTube growth & discovery) says CTR from the subscriber feed is typically about 10% or less, so even for the best videos about 90% of subscribers don't choose to watch, and that is normal. [O 2026-09 Y021]
  - numbers: ~10% or less subscriber-feed CTR; caveat: Interview statement, no data shown.
- YouTube recommendations are 'pulled' per viewer (each viewer gets a different ranking) rather than pushed to subscribers; early performance is learned across audiences, not only subscribers. [O 2026-09 Y021]
- YouTube says no single metric indicates value and it does not assume all watch time is valuable; signal weights vary per viewer and over time. [O 2026-09 Y021]
  - caveat: Satisfaction surveys described in secondary reports.
- Beaupré said a video would not be recommended to the same viewer more than about eight times (a tested limit). [O 2026-09 Y021]
  - numbers: ~8 impressions cap; caveat: Results of the test not published.
- Discovery mostly evaluates individual videos, not channel averages; there is no 'penalty box' after breaks or weak videos, and old videos can regain traction when interest returns. [O 2024-03 Y022]
- YouTube's 2016 ranking model optimised expected watch time per impression rather than click probability, because ranking by CTR 'often promotes deceptive videos that the user does not complete (clickbait)'. [D 2016-09 Y023⚠]
  - sample: production system, 2016; caveat: Describes the 2016 system; today's objectives include satisfaction (see Zhao 2019, Beaupré 2026). The core implication (clicks without watch time don't rank) still matches official guidance.
- The 2016 system added an 'example age' feature because recommending freshly uploaded content was 'extremely important' and popularity is time-dependent. [D 2016-09 Y023⚠]
  - caveat: Consistent with Metricool's observation that most views come in the first 3 days.
- YouTube's 2019 'watch next' ranker jointly predicts engagement behaviours (clicks, watch time) and satisfaction behaviours (likes, dismissals) with Multi-gate Mixture-of-Experts, and uses a shallow tower to remove position bias; live metrics included dismissal rate and user survey responses. [D 2019-09 Y024⚠]
  - sample: production system, 2019; caveat: Architecture is superseded but the engagement+satisfaction framing matches 2024-2026 executive statements.
- TV overtook mobile as the primary device for YouTube watch time in the US (from Dec 2024), with viewers watching over 1 billion hours of YouTube on TVs per day. [O 2025-02 Y041]
  - numbers: >1B hours/day on TV; caveat: Company-reported. Implication: 4K, readable on a TV, 10-25 min sessions suit the living room.
- YouTube says it has been #1 in US streaming watch time for nearly three years (Nielsen), Shorts average 200 billion daily views, and a 2025 Kantar survey found 93% of US viewers aged 18-27 say YouTube helps them learn new skills. [O 2026-01 Y006]
  - numbers: 200B daily Shorts views; 93% (18-27)

## metrics

- From 31 Mar 2025 a Shorts view counts every start or replay with no minimum watch time; the old metric became 'engaged views' (Analytics Advanced Mode), and YPP eligibility and Shorts revenue still use engaged views. [O 2025-03 Y017]
  - numbers: effective 2025-03-31; caveat: Reported announcement; compare pre/post periods using engaged views.
- From 24 Aug 2026 YouTube counts public views from the first frame on all formats (including Home-feed hover autoplay); the old definition is now the 'engaged view' (click to watch or watching past the initial seconds). CTR, AVD and retention stay anchored to engaged views; YouTube says there is no change to recommendations or YPP qualification. [O 2026-08 Y018✓]
  - numbers: effective 2026-08-24; caveat: Public long-form view counts after Aug 2026 are not comparable with earlier ones; use engaged views for diagnosis.
- 'Half of all channels and videos on YouTube have an impressions CTR that can range between 2% and 10%'; a video with many impressions (e.g. on Home) naturally has a lower CTR, and impressions mostly from the channel page can show a higher rate. [O undated Y019✓]
  - numbers: 2%-10% (middle half); sample: all YouTube; caveat: New/small videos vary more.
- YouTube flags high CTR combined with low average view duration and fewer impressions than expected as a clickbait warning sign, and advises judging CTR only after substantial impressions and long-term across videos with traffic source in mind. [O undated Y019]
- Studio's 'Intro' key moment is the percentage of viewers still watching after the first 30 seconds; YouTube says a high value can mean the first 30 s matched the title/thumbnail expectation or kept the audience interested. Retention can be compared to all YouTube videos of similar length and to your 10 latest similar-length videos. Key moments are highlighted for videos at least 60 s long with at least 100 views. [O undated Y020✓]
  - numbers: 30 s; needs >=60 s video and >=100 views; caveat: YouTube gives no numeric target.
- YouTube Studio's Shorts 'Viewed (vs. swiped away)' metric (added Feb 2023, alongside 'Shown in feed') reports the percentage of times viewers viewed a Short in the Shorts feed versus swiped away. YouTube publishes no benchmark; specific targets (40%, 50%, 70-80%) are creator folklore, and the 70-80% figure is not in the cited glossary. [O 2025 Y061✓]
  - numbers: creator-reported 70-80% viewed; caveat: No official ranking weight disclosed.
- From 31 Mar 2025 a Shorts view counts each time a Short starts to play or replay, with no minimum watch time; the old method lives on as engagedViews (Analytics API from Apr 2025; bulk reports column engaged_views from Jun 2025). Shorts revenue sharing and YPP thresholds use engaged views. From 24 Aug 2026 all formats count views from the first frame. [O 2025-03 Y071]
  - caveat: Loops inflate public Shorts view counts; judge Shorts on engaged views, AVD and chose-to-view.

## benchmarks

- Metricool's 2026 study found long-form views up ~76% but long-form AVD down ~37% (3.98 to 2.51 min) and Shorts views up 127% with Shorts AVD down ~67% to ~16 s, year over year. [D 2026-07 Y026]
  - numbers: long-form AVD 3.98 -> 2.51 min; Shorts AVD ~16 s; views +76% / +127%; sample: 799,718 videos, 71,177 accounts (2025 vs 2026); caveat: Partly an artefact of view-definition changes (Mar 2025 Shorts, Aug 2026 all formats) and brand-heavy sample.
- Across Metricool's sample, the Shorts feed supplied over 61% of organic views, subscribers 11%, YouTube search 9%, related videos 5.77%, playlists 5.05% and direct channel visits about 3%. [D 2026-07 Y026]
  - numbers: 61% / 11% / 9% / 5.77% / 5.05% / ~3%; sample: 799,718 videos, 71,177 accounts; caveat: Mix of Shorts and long-form; long-form-only channels will look very different (browse/suggested dominate).
- Dash Social's H1-2025 brand sample: Shorts averaged 36K views/post at 3.6% engagement vs on-demand (long-form) 200.5K views/post at 2.9%; long-form views per post rose 121% and Shorts fell 20% versus six months earlier. [D 2025 Y027]
  - numbers: 36K vs 200.5K views/post; 3.6% vs 2.9% ER (likes+comments+shares / views); sample: 630 brand channels >=1K subs, 2025-01-01 to 2025-06-30; caveat: Brands, not educational creators. CreatorDB reports the opposite under first-frame counting.
- Dash Social reports average percentage viewed of 86% overall (65% on-demand, 99% Shorts) and 58% for publishing-industry channels. [D 2025 Y027]
  - numbers: 86% overall; 65% on-demand; 58% publishing; sample: 630 brand channels (customer data only); caveat: Short brand videos inflate percentage viewed; not comparable to 10-25 min explainers.
- In 1of10's sample of 300,000+ high-outlier 2025 videos (52,000 channels; published 6 Feb 2026), median views among videos under 30 minutes rose with length and peaked at 18-24 minutes; educational videos peaked around 20-22 minutes. [D 2025 Y028✓]
  - numbers: peak 18-24 min; education ~20-22 min; sample: 300,000+ videos, 52,000 channels, 62.6B views (2025); caveat: Selected on outliers (views / channel median); measures relative performance, not causation.
- Entertainment-framed videos earned about 44% more median views than educational ones, and Politics/History is a high-upside, high-variance 'blockbuster' niche. [D 2025 Y028]
  - numbers: +44% median views for entertainment; sample: 300,000+ videos
- vidIQ (28 Jul 2026; channels created Jan-Jun 2025 with 10+ same-format public uploads in their first 90 days; 137,355 long-form and 367,243 Shorts channels): median 30-day views of long-form uploads rose from ~180 (first) to ~272 (tenth), while Shorts stayed flat (~1,362 to ~1,344); the typical best of the first ten had ~1,948 views (long-form) and ~8,832 (Shorts). [D 2026-07 Y029✓]
  - numbers: long-form 180 -> 272; Shorts 1,362 -> 1,344; best-of-10 long-form 1,948 / Shorts 8,832; sample: 448,413 channels created Jan-Jun 2025 (Shorts cohort 367,243; long-form 137,355); caveat: Survivorship: only channels with 10+ uploads in 90 days.
- Within their first ten uploads, 57.8% of new long-form channels had a video reach 1,000 views and 30.8% reached 10,000 in 30 days (Shorts: 86.5% and 48.0%). [D 2026-07 Y029]
  - numbers: 1K: 57.8% long / 86.5% Shorts; 10K: 30.8% / 48.0%; sample: 448,413 channels
- A Retention Rabbit report is cited for an average YouTube audience retention of 23.7% and 42.1% for how-to educational content. [P 2025-10 Y034]
  - numbers: 23.7% average; 42.1% how-to; sample: 10,000+ videos (as cited); caveat: Primary report not opened; definitions (APV vs retention) unclear.
- Tubular data reported that 77.4% of views on US YouTube videos in 2025 went to videos under one minute, with the share for 20+ minute videos dipping. [P 2026 Y035]
  - numbers: 77.4%; caveat: Views not watch time; Shorts view counting was loosened in Mar 2025. Not opened.
- In quso.ai's sample of 108,138 matured Shorts (live >= 14 days; published 29 Jun 2026), 11-20 s Shorts had the highest median views (901) and medians fell past 30 s (31-45 s 347; 46-60 s 188; 90 s+ 51). The 21-30 s (542) and 61-90 s (186) values are read from chart labels. [D 2026-06 Y036]
  - numbers: 0-10 s 514; 11-20 s 901; 21-30 s 542; 31-45 s 347; 46-60 s 188; 61-90 s 186; 90 s+ 51; sample: 108,138 Shorts live >=14 days, 1,900+ creators; caveat: Medians across creators; conflicts with Inflow's 50-60 s finding (see contradictions).; downgraded by the adversarial check
- OverseerOS found 16-30 s Shorts had the highest median views (36,970) but within-channel comparisons did not show 16-30 s consistently beating longer Shorts. [D 2026 Y037]
  - numbers: 16-30 s median 36,970; sample: 16,537 videos, 1,137 channels; caveat: Figures from search summary; page not opened.
- An Inflow Network analysis is cited as finding 50-60 s Shorts averaged about 22x the views of clips under 10 s. [P undated Y038⚠]
  - numbers: ~22x average views; sample: 5,400 Shorts; caveat: Averages (outlier-sensitive), pre-3-minute-Shorts; not opened.
- A Databox survey reported a median YouTube average view duration of about 1:31. [A undated Y040]
  - numbers: ~1 min 31 s; sample: 84 companies; caveat: Small brand sample, not opened.
- Metricool (799,718 videos, 71,177 accounts, 2025 vs 2026): Shorts views rose more than 127% while Shorts average view duration fell about 67% to roughly 16 seconds per Short. [D 2026-07 Y026]
  - numbers: views +127%; AVD ~16 s (-67%); sample: 799,718 videos / 71,177 accounts; caveat: Averages, brand-heavy sample; partly reflects the Mar 2025 view-count change (replays and starts now count), which inflates views and deflates per-view duration.
- YouTube CEO Neal Mohan said Shorts average over 200 billion daily views (Cannes Lions, June 2025), repeated in YouTube's 2026 outlook. [O 2025-06 Y082]
  - numbers: 200B daily views; caveat: Uses the post-Mar-2025 view definition (every start or replay counts), so it is not comparable with earlier figures (70B in 2024).

## hooks

- MrBeast's production memo calls the first minute the most important (one video 'lost 21 million viewers in the first minute') and says to match the title/thumbnail promise immediately and front-load the most interesting material. [A 2024-09 Y042]
  - numbers: 21M viewers lost in minute 1 (single video); sample: 1 channel; caveat: Internal doc for a challenge-format channel; memo says it is 'not a rulebook'.
- Paddy Galloway (podcast transcript, 2025): 'the first thing is confirm the click'; 'the first seven seconds is establishing the video', with a new hook by about 30 s; he would allocate '20 or 30%' of effort to the first minute of a 10-minute video. [A 2025 Y043✓]
  - numbers: ~7 s; 20-30% of effort on minute 1; caveat: Single strategist, but consistent with YouTube's Intro metric guidance and Ed Lawrence; transcript speakers unlabeled.
- Film Booth's Ed Lawrence keeps intros to at most three short lines, confirms what the packaging promised, then raises curiosity beyond the title/thumbnail (e.g. a cognitive-dissonance hook: list the expected answers, then say they are wrong), cuts every unneeded word and speaks at a 10-year-old's level. [P 2026-04 Y044]
  - numbers: <=3 short lines; viewers decide in ~8 s; caveat: Matches the misconception-then-twist hook pattern (common joke, then the twist).
- Jenny Hoyos writes the hook and the last line of a Short first; the hook should be under ~3 s, clear on mute and foreshadow the payoff; she uses 'but/therefore' problem-solution beats and trims endings for loops. [A 2024 Y045⚠]
  - numbers: hook <3 s; Shorts ~34 s; sample: 1 creator; caveat: Details come from secondary summaries of interviews; benchmark retention numbers conflict across summaries.
- Physics videos that state and then refute a common misconception (refutation or dialogue) produced larger learning gains than plain exposition, with effect sizes of 0.79 and 0.83. [D 2008 Y047⚠]
  - numbers: d = 0.79 (refutation), 0.83 (dialogue); sample: students in Newtonian mechanics study; caveat: Learning outcome, not retention; Derek Muller later founded Veritasium. Supports 'myth -> twist' hooks.

## pacing-structure

- If a video's top retention moments fall late, YouTube suggests moving compelling content earlier because audience size shrinks over a video; spikes can mean rewatched highlights or a confusing section. [O undated Y020]
- Beaupré says viewers on TV want longer videos and don't want to pick a new video every 5-10 minutes; YouTube is not 'pushing' long videos, viewers on TV are choosing them. [O 2026-09 Y021]
- The memo structures videos as: minute 1 confirm the premise; minutes 1-3 switch from hype to action; re-engagement spectacle around minute 3; minutes 3-6 simple, fast scene changes; another re-engagement around minute 6; never signal the end; abrupt endings to protect retention. [A 2024-09 Y042]
  - numbers: re-engagements ~3 and ~6 min; sample: 1 channel; caveat: Treat timings as a pattern to test, not a law.
- In 6.9 million MOOC viewing sessions, median engagement time was at most about 6 minutes regardless of video length, so the authors recommend segmenting lessons into chunks under 6 minutes. [D 2014-03 Y046⚠]
  - numbers: median engagement <=6 min; sample: 6.9M sessions, 4 edX courses; caveat: Students in courses, not YouTube browsers. For a 10-25 min film: treat ~6-minute acts as natural re-hook points (chapters, new question), not a length cap.

## packaging

- Test & Compare tests up to 3 titles, thumbnails, or title+thumbnail pairs; the variant with the highest watch-time share wins (not CTR); tests should complete within two weeks; results are Winner, Performed Same or Inconclusive (first uploaded variant stays). Desktop Studio only, with advanced features. Ineligible: Shorts, scheduled Lives and Premieres (until converted), made-for-kids, mature-audience, private videos. [O undated Y025✓]
  - numbers: up to 3 variants; <=2 weeks; caveat: Desktop Studio only; Shorts, scheduled lives, premieres (until converted), made-for-kids, mature and private videos are ineligible. Inconclusive keeps the first variant.
- Thumbnail A/B testing had been used over 15 million times since its 2023 launch, and title testing rolled out from 16 Sep 2025. [O 2025-09 Y008]
  - numbers: >15M tests; caveat: Third-party sources give inconsistent rollout dates; this is the official one.
- Long-form videos with hashtags got ~17% fewer views (but +36% engagement per view) and Shorts with hashtags ~10% fewer views; Metricool suggests 1-2 relevant hashtags for long-form and 1-5 for Shorts. [D 2026-07 Y026]
  - numbers: -17% views long-form; -10% Shorts; sample: 799,718 videos; caveat: Correlational.
- In 1of10's 2025 outlier sample (published 6 Feb 2026), 5-word titles had the highest median engagement, titles of 30 characters or fewer got about 60% more views (baseline not stated), and 10+ word and ~70-character titles performed worst. [D 2025 Y028✓]
  - numbers: <=30 chars: ~+60% views; 5 words best; sample: 300,000+ videos; caveat: Correlational, outlier sample.
- Titles with numbers (35% of titles) got about 11% fewer views; negative titles (11% of titles) got about 22% more views than positive ones; neutral, purely informational titles consistently underperformed. [D 2025 Y028]
  - numbers: numbers -11%; negative +22%; sample: 300,000+ videos; caveat: Emotion labelled by LLM; conflicts with the common listicle-number advice.
- In 1of10's 2025 outlier sample (published 6 Feb 2026), 84% of thumbnails had text and those got ~19% fewer views; the best had no text or under 10 characters covering under 7% of the image; cyan-dominant thumbnails got ~36% more views than average; median views peaked at brightness 100-110 and dark thumbnails underperformed. [D 2025 Y028✓]
  - numbers: text -19%; <10 chars, <7% area; cyan +36%; brightness peak 100-110; sample: 300,000+ videos; caveat: Correlational.
- Faces vs no faces in thumbnails performed similarly overall; faces helped meaningfully only for channels above 200K subscribers and in lifestyle, finance and beauty. [D 2025 Y028]
  - numbers: 200K+ subscriber threshold; sample: 300,000+ videos; caveat: Supports faceless pixel-art thumbnails; contradicts claims the algorithm favours faces.
- Galloway treats packaging as the first rule ('if they don't click, they don't watch'): write about 30 titles per video, pull the concept to its most exaggerated version then pull back, and build a curiosity gap. [P 2025 Y043]
  - numbers: 30 titles per video; caveat: Earlier interviews also report 3 thumbnails per video and packaging before filming.
- Veritasium's 'Clickbait is Unreasonably Effective' showed a stalled asteroid video recovering after a new thumbnail and simpler title, and distinguishes honest 'legit bait' from misleading 'clicktrap' packaging. [A 2021-08 Y048⚠]
  - sample: 1 channel; caveat: Exact view numbers not published in sources found.
- Custom chapters need a first timestamp of 00:00, at least three timestamps in ascending order, and each chapter at least 10 seconds long; automatic chapters are on by default but not guaranteed. [O undated Y054]
  - numbers: >=3 chapters; >=10 s each; caveat: Channels with active strikes or mature content don't get automatic chapters. YouTube makes no discovery claim for chapters.
- End screens need a video of at least 25 seconds, appear in the last 5-20 seconds, allow up to four elements on 16:9, are unavailable on made-for-kids videos, and are measured by 'End screen element click rate'. [O undated Y055]
  - numbers: last 5-20 s; <=4 elements; >=25 s video; caveat: Conflicts in spirit with 'abrupt endings' advice: plan a 15-20 s outro beat that still carries narration/visual payoff.
- Since 24 Jul 2026 YouTube Partner Program creators can upload custom thumbnails for Shorts (desktop Studio), with three suggested frames on desktop; YouTube will 'expand this to more creators over time'. Since 3 Nov 2026 the Data API's thumbnails.set also supports Shorts thumbnails (shortsAspectRatio). [O 2026-07 Y067]
  - numbers: YPP only at launch; caveat: Shorts are excluded from Test & Compare. In 2023 Sherman said 'Most thumbnails are never seen because people are in the feed', so Shorts thumbnails matter mainly off-feed (search, channel page, Home).
- Metricool 2026: Shorts with hashtags got about 10% fewer views but nearly 9% higher engagement than Shorts without. [D 2026-07 Y026]
  - numbers: views -10%; engagement +9%; sample: 799,718 videos / 71,177 accounts; caveat: Correlational. Sherman (2023): hashtags not required.

## audio

- YouTube's disclosure page lists 'Creates music that's the main focus of the video' and, separately, 'AI generated music' among realistic/altered content examples, and says a player label may appear 'For AI-generated music'. Background score is not explicitly exempted, so AI-generated music anywhere in a film should be treated as a disclosure trigger to evaluate per film (owner decision), not assumed exempt. [O undated Y007✓]
  - caveat: Reading of the help page via fetch summary; confirm wording before relying on it.
- The same study found videos where speakers talk fairly fast and with high enthusiasm were more engaging, and Khan-style continuous drawing kept tutorial viewers 1.5-2x longer than slides. [D 2014-03 Y046⚠]
  - numbers: 1.5-2x engagement for Khan-style tutorials; sample: 6.9M sessions; caveat: Supports energetic narration and continuous motion; speech must still stay dubbable (see autodub-exclusions).

## cadence-timing

- Long-form videos posted 2-4 times a week had the best per-post results (10,552 average views/post); 4-7 a week added ~6% monthly views, above 7 a week lowered monthly views, and under once a week was weakest. [D 2026-07 Y026]
  - numbers: 10,552 avg views/post at 2-4/week; sample: 799,718 videos; caveat: Correlational; brand accounts.
- Most YouTube views peak in the first three days and about 83% of interactions arrive within ten days, with a long tail for months or years. [D 2026-07 Y026]
  - numbers: 3 days; 83% in 10 days; sample: 799,718 videos
- Most brands post long-form between 10:00 and 16:00 and Shorts between 14:00 and 18:00, while engagement peaks in the evening. [D 2026-07 Y026]
  - sample: 799,718 videos; caveat: No best-day data published.
- Channels uploading 12+ times a month had a median monthly view growth of 2.18% vs 0.53% for under once a month (4.1x) and subscriber growth of 0.91% vs 0.00%. [D 2026-07 Y030]
  - numbers: 2.18% vs 0.53% views; 0.91% vs 0.00% subs; sample: 10,210,278 channels >=1K subs, Apr 2025-Mar 2026; caveat: Correlational; formats combined; secondary '8x views / 3x subs' figures are not in vidIQ's page.
- Among sub-1,000-subscriber channels, 30.77% of those that added 52+ videos in a year reached 1,000 subscribers vs 8.65% for 12-51, 1.86% for 1-11 and 0.20% for none. [D 2026-09 Y031]
  - numbers: 30.77% / 8.65% / 1.86% / 0.20%; sample: 32,926,088 channels (snapshot 2026-09-10); caveat: Observational; no format split.
- Buffer's 2026 analysis found long-form performed best on Sunday mornings (top slots Sun 10:00, Sun 09:00, Fri 12:00; window ~08:00-11:00) and Shorts on Friday evenings (Fri 16:00-19:00; window ~18:00-23:00), in local time. [D 2026-07 Y039]
  - numbers: long-form Sun 10:00; Shorts Fri 16:00; sample: 1.8M videos; caveat: Metric is an undefined 'engagement factor' of median engagement; period not stated; earlier Buffer (2025) said weekday 15:00-17:00.

## series

- Galloway advises one total experiment video per quarter, predicting each video's expected outcome before upload, aiming most uploads at ~80% of the core audience, and thinking of a channel as a TV show with a regular 'engine' format. [A 2025 Y043]
  - numbers: 1 experiment/quarter; 80% rule

## crosspost-originality

- YPP 'reused content' bars channels that repurpose content already on YouTube without meaningful added value, even with permission, including content that exclusively features readings of material you did not create. [O undated Y004]
  - caveat: Narration must be original writing, not a read-aloud of a source text; Shorts cut from your own film are not 'reused' in this sense.

## shorts-to-longform

- Metricool (published 29 Jul 2026; 799,718 videos from 71,177 accounts, 2025 vs 2026): channels posting about 5 Shorts a month averaged 8,789 views per long-form video vs 4,364 for channels with no Shorts and a 5,985 global average; at 35+ Shorts a month long-form fell back to roughly the no-Shorts level. Metricool says this is correlation, not causation. [D 2026-07 Y026✓]
  - numbers: 8,789 vs 4,364 vs 5,985 views per long-form video; sample: 799,718 videos, 71,177 accounts; caveat: Metricool says correlation, not causation.
- In Science & Tech, long-only and mixed (10-70% Shorts) channels had similar median subscribers (90,600 vs 88,500 at 100K-1M monthly views; 284,000 vs 244,500 at 1M-10M), channels that switched strategy mid-year had the lowest, and AIR reports long-form performance declining above a ~55% Shorts share. [D 2026-05 Y032]
  - numbers: 90,600 vs 88,500; 284,000 vs 244,500; decline >55% Shorts; sample: 18,000 English channels, Mar 2025-Mar 2026; caveat: Medians of subscriber counts, not growth; the 55% threshold is stated without numbers.
- A 2024 arXiv preprint (v2 8 Apr 2024) studying 250 creators 'with significant audiences' reports a significant decrease in long-form view counts and engagement on those channels after they introduced Shorts; the abstract does not describe controls for platform-wide trends, so it does not show causation. [D 2024-04 Y033]
  - sample: 250 creators; caveat: Preprint; abstract does not describe controls for platform-wide trends.; downgraded by the adversarial check
- Since 15 Oct 2024 square or vertical uploads up to three minutes are classified as Shorts (earlier uploads stay long-form); a Short over one minute with an active Content ID claim of any kind is blocked globally (not playable, recommendable or monetizable) until the claim is resolved, without a channel penalty. [O 2024-10 Y056✓]
  - numbers: <=3 min; >1 min + claim = blocked; caveat: Use only fully owned/licensed music in Shorts longer than 60 s; 16:9 keeps a video long-form.
- Creators can attach a related video from their own channel to a Short in YouTube Studio (desktop: Content > Short > 'Select a Related Video from your channel' > Save). It needs advanced feature access, the target must be public or unlisted, and viewers see a clickable link below the channel handle in the Shorts player. Shorts made with Studio's Clips/Shorts tool get the source video attached automatically. The public Data API does not expose it (per vendors). [O 2023-09 Y057✓⚠]
  - numbers: 1 link per Short; caveat: Reported that the Data API does not support setting it, so it may need a manual Studio step; no official help page found.
- Reported click-through from a Short's related-video link to the long-form video ranges from under 1% to about 4.5-5%, with no shared definition or sample. [A 2025 Y058]
  - numbers: <1% to ~4.5-5%; caveat: Unverified vendor numbers; measure in Studio traffic sources ('Shorts related video' surfaces as a source).
- In 2022 YouTube separated Shorts watch history from long-form so Shorts viewing would not make the system think a viewer only wants short videos; later that year recommendations began to consider recent long-form videos from channels a viewer watches in Shorts. [O 2022-07 Y059⚠]
  - caveat: Statement relayed by vidIQ; current coupling of the two systems is undocumented.
- YouTube said in 2022 that channels posting both Shorts and long-form saw better overall watch time and subscriber growth than long-form-only channels, without publishing figures. [O 2022-06 Y060⚠]
  - caveat: No data released; later independent studies disagree.
- YouTube (May 2025): 'we haven't seen evidence of Shorts negatively impacting long-form performance', saying it uses separate recommendation systems for Shorts and long-form; it also says Shorts revenue per view may be lower than long-form but Shorts can drive traffic to long-form. [O 2025-05 Y068]
  - caveat: Company position with no data published; contrast arXiv 2402.18208 (250 large creators, long-form decline after Shorts).
- A Short's related video is set in YouTube Studio (Content > Short > 'Select a Related Video from your channel' > Save); it needs advanced feature access, the target must be public or unlisted, and viewers see 'a clickable link below your channel handle' in the Shorts player. Shorts made with Studio's Video Clips & Shorts tool get the source video attached automatically (not for private, unlisted or Made for Kids Shorts). [O undated Y057]
  - caveat: No public Data API field documented (OpusClip/Vizard say unsupported), so it is a manual Studio step unless the Short is cut with Studio's own tool.
- Reported click-through from a Short's related-video link is low: vendor blogs cite under 1% (and 1-3% for pinned-comment links); Spotter (Apr 2024) said one unnamed entertainment channel got a 20% lift in long-form views by linking Shorts, and that Shorts posted within three days of a long-form upload drove more long-form views than other Shorts. [A 2024-04 Y076⚠]
  - numbers: <1% CTR; +20% (one channel); <=3 days; sample: 1 channel (Spotter); caveat: No methodology, unnamed channels, vendor sources. YouTube publishes no related-link CTR data; Studio does not expose it in the Analytics API.
- AIR Media-Tech (18,000 English channels, Mar 2025-Mar 2026, median subscribers): in Education, channels mixing 10-70% Shorts had higher medians than long-only (113,000 vs 82,200 at 100K-1M monthly views; 395,000 vs 354,000 at 1M-10M); in Science & Tech long-only was at parity or ahead (90,600 vs 88,500; 284,000 vs 244,500). AIR advises self-contained Shorts rather than teasers for Science & Tech. [D 2026-05 Y032]
  - numbers: Education mix +37%; Sci&Tech long-only +16% (mid-size); sample: 18,000 channels; caveat: Correlational; subscribers only (no watch time/revenue); vendor sells audits.

## multilingual

- Creators who uploaded multi-language audio tracks got, on average, over 25% of their watch time from views in the video's non-primary language (data as of July 2025); YouTube announced on 10 Sep 2025 that the feature would expand to millions of creators 'over the coming weeks'. [O 2025-09 Y009✓]
  - numbers: >25% of watch time (average, data as of July 2025); sample: pilot creators who uploaded MLA tracks (count not given); caveat: Pilot cohort skewed to large channels; selection bias likely.
- YouTube reports Jamie Oliver's channel roughly tripled views using multi-language audio tracks. [A 2025-09 Y009]
  - numbers: 3x views; sample: 1 channel; caveat: Single case reported by the platform.
- YouTube began piloting multi-language thumbnails (localized thumbnail text by viewer language) with select creators in 2025. [O 2025-09 Y009]
  - caveat: Not generally available as of the source.
- Multi-language audio tracks automatically default to each viewer's preferred language, Analytics breaks down views and watch time by audio language, and translated titles/descriptions make the video findable in other-language search; YouTube pitches MLA as an alternative to separate per-language channels. [O undated Y010]
  - caveat: Requires Advanced features access.
- YouTube's own guidance favours one channel with multiple audio tracks over per-language channels, keeping all languages' watch time on a single video. [O undated Y010]
  - caveat: Contradicted by some agencies and by Kurzgesagt's separate-channel model (see contradictions).
- Automatic dubbing is on by default for eligible creators; English videos can be dubbed into about 20 languages, other source languages into fewer; dubs are labelled 'auto-dubbed' in the description. [O undated Y011]
  - numbers: ~20 target languages from English (27 per later press); caveat: Language count changes over time.
- Videos are ineligible for auto-dubbing if longer than 120 minutes, with little or no speech, with an undetectable/unsupported language, with speech too fast for a usable dub, or with copyrighted content. [O undated Y011]
  - numbers: max 120 min; caveat: Fast narration pace can block dubbing; a calm 140-160 wpm narration is safer.
- Auto-dubs can mispronounce proper nouns, idioms and jargon and cannot be edited directly; creators can set 'Publish manually' to preview and approve each dub in Studio on desktop. [O undated Y011]
  - caveat: For name-heavy history films, review or unpublish poor dubs.
- Auto-dub lip sync is experimental, limited to select channels, languages and videos. [O undated Y011]
  - caveat: Irrelevant for pixel-art narration without on-screen speakers.
- In December 2025 YouTube averaged more than 6 million daily viewers who watched at least 10 minutes of auto-dubbed content. [O 2026-01 Y006]
  - numbers: >6M daily viewers watching >=10 min
- In the 2023 pilot YouTube said creators testing multi-language dubs saw over 15% of watch time from non-primary-language views. [O 2023-02 Y012⚠]
  - numbers: >15%; sample: pilot creators; caveat: Superseded by the 25% 2025 figure.
- MrBeast moved from separate language channels to dub tracks on his main channel in 2023, saying combining versions 'supercharges' a video; his Spanish channel had earned up to 100M views per video and Portuguese 5-10M. [A 2023-02 Y013⚠]
  - numbers: up to 100M views/video (es); 5-10M (pt); 11-15 languages dubbed; sample: 1 channel; caveat: Language count differs: YouTube 11 vs Papercup 15.
- Kurzgesagt runs separate per-language channels (e.g. German 'Dinge Erklärt', Spanish 'En Pocas Palabras', plus French, Portuguese, Japanese, Korean, Arabic, Hindi), partly funded by partners such as Funk and a Gates Foundation grant. [A 2026-06 Y014]
  - numbers: German/Spanish ~2M subs each, ~10% of the English channel (undated forum estimate); sample: 1 channel family; caveat: Separate channels were set up before MLA existed and with outside funding; subscriber figures are stale.
- Dhruv Rathee launched five dubbed regional-language channels (Tamil, Telugu, Bengali, Marathi, Kannada) on 18 Apr 2024, which gathered over 130,000 subscribers within a day. [A 2024-04 Y015]
  - numbers: 5 channels; >1.3 lakh subscribers in a day; sample: 1 creator; caveat: Whether dubs use AI voice cloning is unverified. Leverages a huge existing Hindi audience.
- A dubbing agency case study argues separate language channels per market perform best and suggests mixing approaches by goal. [A undated Y016]
  - sample: 1 case; caveat: Vendor content.

## ai-disclosure-policy

- YouTube's monetization policy page does not mention text-to-speech or synthetic voices; it bars content that 'exclusively features readings of other materials you did not originally create' and 'AI-generated content made with generic or unoriginal templates', and allows 'using AI to edit your video scripts'. YouTube (Rene Ritchie, July 2025) called the inauthentic-content update a minor clarification and said AI use alone does not disqualify monetization. [O undated Y004✓]
  - caveat: Ritchie statement only via secondary summaries (vidIQ video). No official line on non-cloned synthetic narration voices.
- Neal Mohan's 2026 letter names 'AI slop' as a concern and says YouTube will reduce low-quality AI content by extending its existing anti-spam and anti-clickbait systems, while keeping AI as 'a tool for expression, not a replacement'. [O 2026-01 Y006]
  - caveat: No mechanism or thresholds disclosed.
- YouTube requires disclosure only for realistic altered or synthetic content: making a real person appear to say/do something, altering footage of real events/places, or generating a realistic scene that never happened. [O undated Y007]
- Disclosure is not required for clearly unrealistic/animated content (YouTube's example: an animated missile in a fully animated video), for generative AI used for outlines, scripts, thumbnails, titles or infographics, for minor aesthetic edits, or for cloning one's own voice for voice-overs or dubs. Code-drawn pixel art falls in the unrealistic bucket. A synthetic narrator that is not the creator's own voice is not addressed directly; the page says non-music AI-generated audio may get a label in the expanded description. [O undated Y007✓]
  - caveat: A synthetic narrator that does not imitate a real person is not addressed directly; the setting stays an owner decision per CLAUDE.md.
- YouTube states that disclosing AI content alone will not limit a video's audience or affect its eligibility to earn money. [O undated Y007]
  - caveat: Platform statement; no independent test found.
- When disclosed, labels for non-photorealistic/animated content and non-music AI audio appear in the expanded description, while photorealistic content and AI music may get a label on the player itself. [O undated Y007]
- Cloning one's own voice for voiceovers or dubs is listed as a minor change that needs no disclosure; realistic AI audio putting words in a real person's mouth must be disclosed. [O undated Y007]
  - caveat: the project's narrator imitates no real person, so the impersonation rule is not triggered.
- YouTube may auto-apply AI labels to content made with its own AI tools or carrying C2PA metadata, and may manually label or penalise (removal, YPP suspension) creators who repeatedly fail to disclose. [O undated Y007]
  - caveat: Check exported files for C2PA metadata from any generation tool before upload.
- Hank Green reportedly paused several YouTube projects in 2026 after viewers called out over-reliance on AI in research, showing that factual errors from AI-assisted research carry reputational risk for explainer channels. [A 2026-08 Y053]
  - sample: 1 creator; caveat: Only the headline was accessible (article bodies returned 403); details unverified.

## monetization

- From 1 Feb 2027, new YPP applicants for ads/Premium revenue sharing need 1,000 subscribers plus either 8,000 qualified public watch hours in the last 365 days or 20M qualified Shorts views in the last 90 days (up from 4,000 h / 10M). Meeting the thresholds makes a channel eligible to apply; review still applies. [O 2026-08 Y001✓]
  - numbers: 8,000 watch hours/365 d (was 4,000) or 20M Shorts views/90 d (was 10M); 1,000 subscribers unchanged; caveat: Help page (12843009) repeats the numbers; meeting thresholds only makes a channel eligible to apply, review still applies.
- Channels already in YPP before 1 Feb 2027 keep their membership; the doubled entry bar applies only to new applicants, so a channel that qualifies earlier should apply before that date. [O 2026-08 Y002]
  - caveat: Transition rule for applications pending on 1 Feb 2027 not published (per vidIQ).
- From 1 Feb 2027 a YPP channel earns from the Shorts Creator Pool (ads and subscription revenue on Shorts) only while it has 10M qualified Shorts views over the trailing 90 days; below that it stays in YPP, keeps long-form earnings, and Shorts revenue sharing resumes automatically when it crosses 10M again. [O undated Y002✓]
  - numbers: 10M qualified Shorts views / trailing 90 days; caveat: For a long-form-first explainer channel, Shorts are realistically a funnel, not a revenue line, unless they reach 10M/90 d.
- The 500-subscriber tier (fan funding, Creator Partnerships, Shopping) is unchanged in 2027: 500 subscribers and either 3,000 qualified watch hours in the past year or 3M qualified Shorts views in 90 days. [O undated Y001]
  - numbers: 500 subs; 3,000 h/365 d or 3M Shorts views/90 d; caveat: vidIQ adds a three-public-uploads-in-90-days condition; not stated on the help page summary I read.
- From 1 Feb 2027 an existing YPP channel counts as active if it meets any one of: 1,000 qualified watch hours in 365 days, 1M qualified Shorts views in 90 days, or 2 long-form videos or 5 Shorts uploaded every 90 days. A channel that falls below gets 90 days to restore via the watch-hours or Shorts-views route (uploads are not listed as a restore option). [O undated Y001✓]
  - numbers: 1,000 h/365 d OR 1M Shorts views/90 d OR 2 long-form or 5 Shorts per 90 d; 90-day restore window; caveat: The upload route is the cheapest floor for a slow-cadence film channel: at least one film every 45 days.
- Existing partners must review and accept the updated YPP terms/modules in YouTube Studio; vidIQ reports the deadline as 31 Jan 2027. [P 2026-08 Y003]
  - numbers: deadline 2027-01-31 (vidIQ); caveat: Official blog says terms can be reviewed and signed in Studio; exact deadline from vidIQ only.
- On 15 Jul 2025 YouTube renamed the YPP 'repetitious content' policy to 'inauthentic content' with the same definition: mass-produced or repetitive content often perceived as spam is not monetizable. [O undated Y004]
  - numbers: effective 2025-07-15; caveat: Creator liaison Rene Ritchie called it a minor update and said reaction/clip channels were not targeted; press framed it as an AI-slop crackdown.
- YPP lists as not monetizable: image slideshows, templated storylines or scrolling text with minimal narrative/commentary/educational value; similar videos with minimal variation; characters in the same situation with the same outcome; and AI-generated content made with generic or unoriginal templates. [O undated Y004]
  - caveat: No exhaustive list; enforcement is reviewer judgement at channel level.
- YouTube's monetization policy allows the same intro and outro across videos if the bulk of each video is different, and allows series where each video has a distinct storyline, focus or concept; it disallows characters put in the same situation over and over with the same outcome, and 'AI-generated content made with generic or unoriginal templates'. [O undated Y004✓]
- In January 2026 YouTube terminated or wiped 16 AI-slop channels under the inauthentic-content policy, and faceless voiceover channels report collateral demonetization reviews. [P 2026-06 Y005]
  - numbers: 16 channels, ~35M subscribers, 4.7B lifetime views, ~$10M/yr estimated revenue; caveat: News report citing Digital Trends, Kapwing, Hollywood Reporter; split of terminated vs wiped differs across outlets (11+5 vs 11+6). 'Last 30 uploads' channel-level review claim is unsourced.
- Meeting YPP thresholds only makes a channel eligible to apply; YouTube still reviews each channel against its policies before admission. [P 2026-08 Y003]
- Metricool measured long-form ad impressions down 51%, monetized playbacks down 59% and estimated ad revenue down 55% year over year in its sample. [D 2026-07 Y026]
  - numbers: -51% / -59% / -55%; sample: 799,718 videos (subset monetized); caveat: Brand-heavy sample; not representative of educational creators' RPM.
- Advertiser-friendly guidelines allow full ads for non-exploitative discussion of loss of life and for obscured dead bodies or those shown in historical events like wars in an educational video, but give no ads for graphic images or accounts of shootings, explosions, executions or bombings in war content. [O undated Y063]
  - caveat: Keep war-related depictions non-graphic in pixel art and in thumbnails.
- Moderate profanity in a title or thumbnail gets limited ads and strong profanity there gets none; profanity at the start or throughout a video may be unsuitable; graphic depictions of controversial issues in thumbnails get limited ads. [O undated Y063]
- Shorts revenue sharing: ad revenue from ads between Shorts in the Shorts Feed is pooled monthly per country; the Creator Pool is allocated by each monetizing creator's share of engaged Shorts views in that country, and creators keep 45% of their allocation 'regardless if music was used or not'. [O undated Y077]
  - numbers: 45% of allocation; caveat: From 1 Feb 2027 a channel also needs 10M qualified Shorts views per 90 days to earn from the pool (Help 12843009).
- For a Short without music, all associated revenue goes into the Creator Pool; with one music-partner track, YouTube splits it so half goes to the pool; with two tracks, one third. A creator's own allocation is not reduced by their music use (the cost is spread across the pool). YouTube's example: $100,000 of ads, 20% of Shorts with one track -> $90,000 pool; 1M of 100M engaged views -> $900 allocation -> $405 after the 45% share. [O undated Y077]
  - numbers: no music 100%; 1 track 50%; 2 tracks 33% to pool; caveat: Only music 'made available or claimed by YouTube's music industry partners' or Dream Track counts; original/library score does not shrink the pool.
- Engaged views on non-original Shorts (e.g. unedited clips, 'compilations with no original content added'), artificial views (bots) and Shorts that conflict with advertiser-friendly guidelines are not counted for Creator Pool allocation. [O undated Y077]
  - caveat: Separate from the Oct 2026 recommendation change (sh-original-2026), which cuts reach rather than revenue.

## community-guidelines

- Violent or graphic material can stay up (or be age-restricted) under the educational/documentary/scientific/artistic exception only if the context appears in the video's images or audio; context in the title or description alone is insufficient. [O undated Y062]
  - caveat: Narration that frames the event counts as in-video context.
- Graphic documentation of warzones, unrest or disasters may be allowed or age-restricted with adequate EDSA context, while dramatized violence that is clearly fictional, such as animation, is generally not removed. [O undated Y062]
  - caveat: Age restriction blocks under-18 and signed-out viewers and cuts reach.

## tooling

- Likeness detection (detect and request removal of unauthorized videos using your facial likeness) expanded in open beta to all YPP creators in Sept 2025. [O 2025-09 Y008]
  - caveat: Irrelevant for a faceless channel; noted for completeness.
- YouTube Studio added Ask Studio (an AI chat for analytics and community questions) and an Inspiration tab returning nine ideas per prompt with reasons based on audience behaviour. [O 2025-09 Y008]
  - numbers: 9 ideas per prompt
- Collaborations let up to five collaborators be added to one video, shown to all participants' audiences; revenue goes to the posting channel. [O 2025-09 Y008]
  - numbers: up to 5
- More than 1 million channels used YouTube's AI creation tools daily on average in December 2025. [O 2026-01 Y006]
  - numbers: >1M channels/day

## other

- Kurzgesagt reports about 1,200 hours of work per video and publishes a source sheet for every video, with a dedicated research and fact-checking team. [A undated Y049⚠]
  - numbers: ~1,200 h per video; 6-person research team; sample: 1 studio; caveat: Team figures likely from 2021-2023.
- Fern grew to roughly 4-4.5M subscribers with 100+ faceless 'armchair documentaries' in minimalist 3D animation with dry humor, spawning a market of 'Fern-style' imitators. [A undated Y050]
  - numbers: ~4-4.5M subscribers; 100+ videos; sample: 1 channel; caveat: Shows a faceless, single-look animated documentary channel can scale; revenue claims unsourced.
- Nota Bene (French history, Benjamin Brillaud, since 2014) mixes accessible pieces with dense ~30-minute videos built on the creator's personal source library. [A undated Y051⚠]
  - numbers: ~2.8M subscribers, ~537M views, ~1,120 videos (Social Blade); sample: 1 channel; caveat: No data on Shorts strategy found.
- German explainer channel Simplicissimus left public-broadcaster network Funk in 2022 for flexibility, grew to a ~32-person team producing animated video essays and a podcast spin-off. [A 2022 Y052⚠]
  - numbers: ~32-person team; sample: 1 channel; caveat: Team size from a mirror site; 2025 majority sale to Electrify Video Partners unverified.

## Where sources disagree

- Do Shorts help long-form? YES side: Metricool 2026 (channels with ~5 Shorts/month average 8,789 views per long-form video vs 4,364 with no Shorts; https://metricool.com/youtube-trends/) and YouTube's 2022 multiformat claim (TechCrunch 2022-06-15). NO/MIXED side: Rajendran et al. 2024 (250 creators, long-form views and engagement fell after Shorts; https://arxiv.org/abs/2402.18208v2), AIR 2026 (long-only medians equal or higher than mixed in Science & Tech, Gaming, Entertainment; decline above ~55% Shorts share; air.io), and Beaupre 2022 (Shorts history separated, no automatic boost; vidIQ). Metricool also finds 35+ Shorts/month erases the benefit. All are correlational.
- Best Shorts length: quso.ai (108,138 Shorts) finds 11-20 s highest median (901) and steady decline past 30 s; OverseerOS (16,537) finds 16-30 s best but not consistent within channel; Inflow (5,400 Shorts, cited secondhand) finds 50-60 s earn ~22x the views of <10 s. Medians vs averages and pre/post 3-minute Shorts explain part of the gap.
- Best long-form length: 1of10 (300K+ outlier videos) peaks at 18-24 min (education 20-22); Guo et al. 2014 finds MOOC engagement medians cap at ~6 min regardless of length; Beaupre 2026 says TV viewers want longer videos; Metricool finds long-form AVD fell to 2.51 min. Resolution used by practitioners: long total length with ~6-minute acts and re-hooks.
- Best posting time: Buffer 2025 (1M videos, secondhand) says weekdays 15:00-17:00 with Wednesday 16:00 best; Buffer 2026 (1.8M videos) says long-form Sunday 08:00-11:00 and Shorts Friday 16:00-23:00; Metricool says most brands post 10:00-16:00 but engagement peaks in the evening. Beaupre's 'pull' model and Metricool's 3-day peak suggest time of day matters little relative to packaging.
- Shorts vs long-form engagement rate: Dash Social H1 2025 (630 brands) Shorts 3.6% vs long-form 2.9%; CreatorDB (cited) says Shorts median engagement is 29% below long-form under first-frame view counting; Sendspark claims ~7.9% for Shorts. Denominators (views vs reach) and the 2025/2026 view-definition changes make these incomparable.
- Retention benchmarks: Retention Rabbit (secondhand) 23.7% average and 42.1% how-to; Dash Social 65% percentage viewed for brand on-demand videos and 58% for publishing; vendor blogs give 40-55% for ~10-min videos with no method. YouTube itself gives no target and says compare to similar-length videos.
- Upload frequency: vidIQ (10.2M channels) shows growth rising monotonically to 12+ uploads/month; Metricool shows long-form per-post views best at 2-4/week and monthly views falling above 7/week. Both correlational; vidIQ combines Shorts and long-form.
- Faces in thumbnails / on camera: 1of10 finds faces don't matter overall and only help 200K+ channels; TNW (2026) reports creators believing the algorithm favours on-camera hosts and hiring presenters after faceless demonetizations (anecdotal).
- Size of the July 2025 policy change: Rene Ritchie called it a minor clarification not targeting reaction/clip channels; press (Gulf News, The Star, Coinlive) framed it as an AI-content demonetization; Jan 2026 terminations show enforcement did rise.
- One channel with multi-language audio vs per-language channels: YouTube help and MrBeast (2023) favour one channel with MLA tracks; Kurzgesagt keeps separate funded language channels and a dubbing agency (BeMultilingual) says separate channels per market perform best.
- Thumbnail text: 84% of high performers use text yet those average ~19% fewer views (1of10), contradicting common practice of bold thumbnail words.
- Title A/B test rollout dates differ across third-party sources (mid-2025, Dec 2025, early 2026); YouTube's official date is 16 Sep 2025.
- Shorts length: OverseerOS (2026-10, 16-30 s pooled peak but tiny within-channel gaps, 121-180 s second) vs quso.ai (2026-06, 11-20 s peak, steep decline past 30 s) vs Inflow (50-60 s best). No consensus; test per channel.
- Shorts vs long-form: YouTube says no evidence of harm (May 2025) and 'can't hurt' (help page); arXiv 2402.18208 found long-form declines on 250 large channels; AIR finds niche-dependent results (education helped, science & tech not); Metricool finds a ~5 Shorts/month sweet spot.
- Cadence: YouTube/Sherman say volume is not a ranking factor; AIR claims 10+/day doubles views; Metricool shows long-form views falling back at 35+ Shorts/month.

## Known gaps (not researched or not found)

- Web search budget (200 per turn, shared) ran out before Instagram/TikTok-adjacent academic items (ByteDance Monolith 2022, Meta ranking system cards, TikTok audit studies, virality prediction) could be researched; they are also outside this YouTube scope.
- No official YouTube statement on non-cloned synthetic (TTS) narration voices for YPP beyond the general inauthentic/reused rules; Rene Ritchie's 'AI tools can be monetized' is only available secondhand.
- No official YouTube help page found for the Shorts 'related video' link (eligibility, API support) and no reliable data on its click-through rate.
- YouTube publishes no benchmarks for viewed-vs-swiped, retention, or APV; all such numbers are vendor or creator-reported.
- Primary reports not opened: Retention Rabbit 2025, Socialinsider YouTube 2025, Tubular 2025 length shares, Inflow Shorts length, OverseerOS, Buffer 2025, TubeBuddy, OpusClip, Hootsuite, Sprout, Later, Rival IQ (Rival IQ does not appear to benchmark YouTube creators).
- No education-niche-specific YouTube CTR or AVD benchmark with disclosed sample size was found (1of10's education length peak is the closest).
- Non-English case studies largely missing: QuantumFracture (es), Manual do Mundo and Ciencia Todo Dia (pt-BR), MrWissen2go (de), Primal Space, LEMMiNO, Simple History, Johnny Harris format/funnel data were not found with usable primary sources.
- Whether multi-language audio tracks or auto-dubs change recommendation reach in other languages (beyond translated metadata in search) is undocumented.
- Auto-dubbing eligibility for a given channel is per-account; whether the lab channel has it, and how it handles a non-cloned synthetic narrator, is unknown.
- Whether YouTube demotes Shorts carrying other platforms' watermarks: no official statement found (only a 2022 change watermarking Shorts downloaded from Studio).
- Exact wording of YouTube's AI-music disclosure line and the 2026 AI-slop survey's effect on distribution are unverified.
- Paddy Galloway, Jenny Hoyos and Colin and Samir material comes from third-party transcripts/summaries with unlabeled speakers; MrBeast memo authenticity is reported, not confirmed.
- Hank Green AI-research pause (2026) article bodies were inaccessible (403); only headlines seen.
- No 2024-2026 statement from Todd Beaupre specifically on Shorts recommendation was found; the most detailed official account of Shorts testing is still Todd Sherman (Aug 2023).
- No official statement on whether 1-3 minute Shorts are now recommended on par with sub-60 s Shorts after the Oct 2024 promise to improve recommendations.
- No official data on Shorts->long-form conversion (related-link CTR, share of Shorts viewers who watch long-form).
- The Oct 2026 'Prioritizing original content on Shorts' Help Community post could not be read directly; whether Shorts cut from a creator's own long-form count as original is unaddressed.
- Whether vertical uploads above 1080p are rejected, downscaled or classed as long-form is not stated.
