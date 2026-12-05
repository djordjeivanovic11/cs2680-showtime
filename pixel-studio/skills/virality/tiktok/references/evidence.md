# Evidence: tiktok

Every claim the research found, grouped by topic, with its tag (legend in skills/virality/README.md). Generated from the
2026-11-03 research sweep and adversarial check; SKILL.md uses the strongest of these. A ✓ claim is shown in its
corrected wording. Numbers are as stated in the source; read the caveat before using one.

## distribution

- TikTok's transparency page describes five steps (select candidates, predict, rank, similarity check, recommendation rules) and predicts the likelihood of like, share, comment, 'Not Interested', follow or profile visit, finish, skip, favorite, watch time and tapping the soundtrack; it combines the predictions into one score with undisclosed weights. [O undated T001✓]
  - caveat: Page carries a 2025 copyright footer but no publication date; weights are explicitly not disclosed.
- TikTok's own list of video-side ranking inputs is post time, posting region, the author's language setting, the soundtrack, video length and hashtags; viewer-side inputs include region, device language and follow relationships. [O undated T001]
  - caveat: Lists inputs only, not their weights. Language and region inputs matter for multilingual routing.
- A similarity check replaces top-ranked videos that are too similar to each other (TikTok's example: the same sound), and the For You feed generally will not show two videos in a row with the same sound or by the same creator. [O undated T001]
  - caveat: The 'two in a row' wording is from the 2020 newsroom post; the 2025 transparency page restates the similarity check.
- TikTok's recommendation rules deliberately ensure a viewer's feed contains content from creators in the viewer's region, and promote a variety of content and topics for exploration. [O undated T001]
  - caveat: No quota or share is given.
- TikTok said whether a viewer finishes a longer video from beginning to end is a strong indicator that receives greater weight, while viewer and creator being in the same country is a weak indicator; device and account settings get lower weight. [O 2020-06 T002⚠]
  - caveat: 2020 statement; the 2025 transparency page still lists 'finish' and 'watch time' as predicted outcomes but no longer states relative weights.
- TikTok states that neither a creator's follower count nor whether the account had previous high-performing videos is a direct ranking factor, though larger accounts still get more views because followers watch them. [O 2020-06 T002⚠]
  - caveat: 2020 statement, not repeated in the 2025 page. Ling et al. (400 videos) found follower count was the strongest predictor of virality, which is consistent with an indirect effect.
- Videos that have just been uploaded or are under review, duplicated content, previously seen content and spam (videos seeking to artificially increase traffic) may be ineligible for the For You feed. [O 2020-06 T002⚠]
  - caveat: 2020 wording; consistent with 2026 Community Guidelines FYF standards.
- Content created by accounts under 16 is not eligible for For You recommendation, and content 'not suitable for a broad audience' is made ineligible for recommendation. [O undated T001]
- TikTok's FYF standards say the system avoids repeatedly recommending some content categories (e.g. extreme fitness or dieting, sadness) and may interrupt repetitive recommendations during moments of crisis or unrest. [O 2026-08 T005]
  - caveat: Relevant for war/disaster history topics during live crises; the full FYF-ineligible list sits in the individual guideline sections.
- An academic study of donated TikTok histories (347 donors, 220 analysed with 1,000+ recommendations; 4.9M unique videos viewed 9.2M times) estimates TikTok exploited known user interests in roughly 30-50% of recommended videos in a user's first 1,000, after subtracting a ~20% noise floor; the rest is exploration. [D 2024-03 T006✓]
  - numbers: 30%-50% exploitation after a ~20% noise floor; 347 donors, 220 analysed; 4.9M unique videos viewed 9.2M times; sample: 347 users (220 analysed); caveat: US-centric data donations, incomplete exports; measures the viewer side, not creator outcomes.
- Following and liking were the primary drivers of personalisation (top vs bottom quartile: 30% vs 2% of feed from followed accounts; 14% vs 3% liked), watch percentage had a medium effect (93% vs 84%), and early skip rate had little effect. [D 2024-03 T006]
  - numbers: follow share 0.3 vs 0.02 (p=1e-14); liked 14% vs 3% (p=1e-5); watch % 93% vs 84% (p=0.03); early skip 0.11 vs 0.09 (p=0.14); sample: 220 users; caveat: Correlational quartile comparison of viewers; 'watched' was counted only at 100% completion.
- Personalisation stabilised after about the 100th recommendation; users watched about 55% of videos to the end and daily time rose from about 29 minutes on day one to 50 minutes by day 120. [D 2024-04 T007]
  - numbers: ~100 recommendations; 55% of videos finished; 29 -> 50 min/day; sample: 347 users
- A sock-puppet audit found every tested factor (language, location, follows, likes, watch time) changes what TikTok recommends, with following the strongest, then liking, then video view rate. [D 2022-01 T008⚠]
  - sample: custom bot sock puppets (count not in abstract); caveat: 2022 system; bot accounts, not real users.
- ByteDance's Monolith paper describes recommendation models trained online in real time on fresh user feedback (it argues reliability can be traded for real-time learning); for a creator this means early viewer reactions feed the model quickly, but the paper says nothing about TikTok's ranking objectives or weights. [D 2022-09 T009⚠]
  - caveat: Engineering paper deployed in BytePlus Recommend; not confirmed as TikTok's production stack today.
- In 400 labelled TikToks, follower count was the strongest virality predictor, and close-up or medium shot scale, on-screen text, point of view and video lifespan also mattered; trending hashtags were associated with virality. [D 2021-11 T010⚠]
  - sample: 400 videos; caveat: Small 2021 sample; correlational.
- Metricool's 2026 study says the For You Page drives 7 out of every 10 TikTok views, so recommendation, not followers or search, is the main distribution path. [D 2026-05 T011]
  - numbers: 7 in 10 views from FYP; sample: 2,314,756 posts from 92,000+ accounts; caveat: Summary page only; full methodology behind an email gate; period not stated.
- Brand follower growth on TikTok slowed to 3.4% per month in H1 2025, the slowest Dash Social has recorded, which it reads as users moving away from following accounts. [D undated T012]
  - numbers: 3.4%/month; sample: 970 companies, Jan 1-Jun 30 2025; caveat: Brand accounts only; growth rate computed from customer data only.

## metrics

- TikTok said its community spends 50% of its time on TikTok watching videos longer than one minute, which it used to justify paying only for videos over one minute. [O 2024-03 T013]
  - numbers: 50% of time on videos > 1 minute; caveat: Platform-reported, no method; 2024.
- Creator-reported dashboards show qualified views can be a third or less of total views (examples: 175,000 of 500,000; 659,200 of 1.8M), so total views overstate monetisable reach. [A undated T014]
  - numbers: 175K/500K; 659.2K/1.8M; sample: 2 creator examples; caveat: Primary page not opened (JS-rendered or not fetched); taken from search-result summaries of it. 
- Dash Social's Issue 2 2025 TikTok benchmark (n=970 global brand handles with 1K+ followers, 1 Jan-30 Jun 2025, organic plus boosted/promoted, ads excluded): 'On average, only 10% of users watch a full TikTok. Viewers typically consume about 30% of a video.' [D undated T012✓]
  - numbers: 10% full views; ~30% of video watched; sample: 970 companies, Jan 1-Jun 30 2025, handles >= 1K followers; caveat: Brand content, not creators; average across lengths.
- Median watch time was 11.3 s for 1-10 minute TikToks vs 6.9 s for 30-60 s and 3.1 s for 5-10 s videos, so longer videos earn more absolute watch time even at lower completion. [D 2025-03 T021]
  - numbers: 11.3 s vs 6.9 s vs 3.1 s; sample: 1.1M TikToks
- OpusClip's growth team reports that across 500 of its videos those averaging 70% watch time got 4.3x the impressions of those at 40%, and 21-34 s videos averaged 62% completion vs 48% for videos over 60 s. [A 2025-11 T023]
  - numbers: 4.3x impressions; 62% vs 48% completion; sample: 500 videos (no methodology); caveat: Vendor blog; no method, period or significance test.

## benchmarks

- With the same formula ((likes+comments+shares)/reach), TikTok's H1 2025 engagement rate (5.0%) led Instagram (3.6%) and YouTube (3.4%, by views), while Instagram drove 42% more reach than TikTok. [D undated T012]
  - numbers: TikTok 5.0%; IG 3.6%; YT 3.4%; IG +42% reach; sample: 970 companies on TikTok, Jan-Jun 2025
- Dash Social's H1 2025 all-industry TikTok averages were 6 posts a week, 209.7K views, 145.2K reach, 380 shares and 8.5K engagements per post, a 4.0% engagement rate by views and 3.4% monthly follower growth. [D undated T012]
  - numbers: 6 posts/wk; 209.7K views; 380 shares; 4.0% ER by views; 3.4% growth; sample: 970 companies; caveat: Averages skewed by large brands (avg 498.4K followers).
- In H1 2025 Media & Entertainment brands posted 20 TikToks a week at a 4.5% engagement rate with 832 shares per post, and Publishing brands posted 11 a week at a 5.2% engagement rate (the highest industry) with 606 shares per post. [D undated T012]
  - numbers: M&E: 20/wk, 4.5%, 832 shares; Publishing: 11/wk, 5.2%, 606 shares; sample: 970 companies across 12 industries; caveat: Closest available proxies for an informational/edu niche; no education category.
- For Jul-Dec 2025, TikTok's average engagement rate fell to 3.4% by views (from 3.9%) and 4.4% by reach while views grew 3%; brands averaged 8 posts a week, a record. [D undated T017]
  - numbers: 3.4% ER by views; 4.4% by reach; 8 posts/wk; sample: 1,360 brands, Jul 1-Dec 31 2025
- Small brand accounts (0-40K followers) averaged 4 posts a week, 62.1K views per post, 2.9% engagement by views and 10.2% monthly follower growth in H2 2025. [D undated T017]
  - numbers: 4/wk; 62.1K views; 2.9% ER; 10.2% growth/month; sample: 1,360 brands; caveat: Growth from customer data only.
- Socialinsider measured TikTok's average engagement rate by views at 4.20% in 2025, up from 3.85% in 2024, and highest for small accounts (4.40% at 1K-5K followers vs 3.75-3.95% above 50K). [D 2026-04 T018]
  - numbers: 2025: 4.20% overall; 1K-5K 4.40%; 5K-10K 4.00%; 10K-50K 3.90%; 50K-100K 3.75%; 100K-1M 3.95%; sample: 40,694,424 organic videos from 257,010 brand accounts; caveat: Formula (likes+comments+shares+saves)/views; brand accounts 1K-1M followers; page dates internally inconsistent.
- Socialinsider reports TikTok's engagement rate by views dipped to 3.85% in H1 (Q2) 2026 and recovered to 3.90% in Q3 2026. [D 2026-04 T018]
  - numbers: Q2 2026 3.85%; Q3 2026 3.90%; sample: same panel; caveat: Quarterly updates on the same page; the 3.85% also equals the 2024 annual value, which looks inconsistent.
- Average views per video fell for small brand accounts in 2025 (1K-5K followers: 860 to 350; 5K-10K: 1,575 to 945) while they rose for 50K+ accounts. [D 2026-04 T018]
  - numbers: 1K-5K 860->350; 5K-10K 1,575->945; 100K-1M 25,198->34,900; sample: 257,010 brand accounts
- Annual follower growth for brand accounts dropped in 2025 in every tier (e.g. 10K-50K from 86% to 60%; 100K-1M from 33% to 30%). [D 2026-04 T018]
  - numbers: 1K-5K 269%->150%; 10K-50K 86%->60%; sample: 257,010 brand accounts
- Rival IQ's 2025 report found TikTok engagement per follower fell 34% year over year but still far exceeded Instagram, Facebook and X, with Higher Education the top industry on TikTok. [D 2025-02 T019]
  - numbers: -34% YoY; sample: 150 random companies x 14 industries; >4M posts; caveat: Engagement divided by followers (not views); medians; exact TikTok median not readable on the page. A higher-ed figure of 7.36% per video appears in secondary summaries but was not verified.
- Buffer (17 Mar 2025; 1.1M TikToks, ~86% under a minute; period not stated): videos over 60 s had 43.2% higher median reach than 30-60 s and 70.3% higher than 10-30 s (medians 432.5 vs 302 for 30-60 s; 194 for 5-10 s). Buffer's '95.7% vs 5-10 s' does not match its own medians (432.5/194 = +123%). [D 2025-03 T021✓]
  - numbers: >60s vs 30-60s +43.2%; vs 10-30s +70.3%; vs 5-10s +95.7%; sample: 1.1M TikToks; caveat: Period not stated; correlational (longer videos may come from more committed creators).
- Only 12.3% of the 1.1M TikToks Buffer analysed were 60 s-10 min long (33.7% were 10-30 s, 27.3% 30-60 s), so over-one-minute videos face less competition from the same creators. [D 2025-03 T021]
  - numbers: 12.3% >60s; 33.7% 10-30s; 27.3% 30-60s; sample: 1.1M TikToks; caveat: Bucket definitions inconsistent in the article.
- Fanpage Karma's 32,000-video sample found 0-10 s videos had the highest reach per follower, 30-90 s videos the highest interaction rate (about double very short or very long ones), and reach dropping significantly beyond 90 seconds. [D undated T022]
  - numbers: 30-90 s ~2x interaction rate; sample: 32,000 videos, one month; caveat: Undated (assets from ~Feb 2026); reach per follower, not absolute reach; conflicts with Buffer.
- 44% of TikTok accounts under 100K followers in Metricool's sample grew between 2025 and 2026. [D 2026-05 T011]
  - numbers: 44%; sample: 92,000+ accounts

## hooks

- OpusClip claims question-based hooks lift retention 23% over generic openings, payoffs inside the first 15 seconds lift retention 20%, and pattern interrupts every ~4 seconds average 58% retention vs 41% for static talking heads. [A 2025-11 T023]
  - numbers: +23%; +20%; 58% vs 41%; sample: unstated; caveat: Unsourced vendor figures.
- TikTok's ads team found over 63% of the highest-CTR videos highlight their key message or product within the first 3 seconds. [O 2020-10 T027⚠]
  - numbers: >63% of top-CTR videos; sample: not disclosed; caveat: 2020 auction-ads data; correlational, CTR not watch time.
- TikTok's ad data: vertically shot (9:16) TikToks have a 25% higher average 6-second watch-through rate, 40% of the highest-VTR ads use text overlays, one in three address the viewer directly, and tracks above 120 BPM often lift view-through. [O 2020-10 T027⚠]
  - numbers: +25% 6-s VTR; 40%; 1 in 3; >120 BPM; sample: not disclosed; caveat: 2020 ad creative data; organic edu content may differ.
- Kallaway's short-form hook formula: (1) context lean-in that names the topic so viewers self-select, (2) a scroll-stop interjection with a contrast word ('but', 'however'), (3) a contrarian snapback, plus 3-5 bold on-screen words, motion, and a first hit of value within about 4 seconds. [A undated T028]
  - numbers: 3-5 on-screen words; value within ~4 s; 1-2 hook sentences; caveat: Single creator (claims billions of views); transcript summary on a third-party site, video date not shown.
- Jenny Hoyos opens with a roughly three-second hook that shows the premise, then chains conflict and resolution with 'but' and 'so', pacing fast hook, medium middle, fast peak, medium resolution, fast ending. [A 2023-11 T029⚠]
  - numbers: ~3 s hook; caveat: YouTube Shorts creator; 2023 article; widely echoed by short-form practitioners.
- BBC Earth had a 13.0% TikTok engagement rate (vs a 4.0% industry average), cutting archival wildlife footage into tight clips with a first-second hook and educational captions or expert commentary. [A undated T012]
  - numbers: 13.0% vs 4.0%; sample: 1 brand; caveat: Single case reported by Dash Social.

## pacing-structure

- In 6.9M edX video sessions, median engagement time was at most about 6 minutes regardless of video length, and the authors recommend segmenting instructional videos into chunks under 6 minutes. [D 2014-03 T031⚠]
  - numbers: <= 6 min median engagement; sample: 6.9M sessions, 862 videos, 127,839 students; caveat: 2014 MOOC learners, not feed viewers; supports chaptering long films and self-contained short cuts.
- The same study found Khan-style tablet drawings with continuous visual motion, informal talking heads, and instructors who speak fairly fast with enthusiasm were more engaging than PowerPoint slides or slowed-down delivery. [D 2014-03 T031⚠]
  - sample: 6.9M sessions; caveat: Supports continuously animated, drawn visuals over static slides; narration pace not reduced.
- Kallaway advises short staccato sentences in the hook for clarity and value density, lengthening sentences later in the video. [A undated T028]

## packaging

- Fanpage Karma found TikTok photo carousels got about 3% more reach, 81% higher engagement rate and 82% more likes than videos, but about a third fewer shares (Jan-May 2025). [D 2025-06 T024]
  - numbers: +3% reach; +81% ER; +82% likes; ~-33% shares; sample: ~700,000 TikTok + Instagram posts, Jan 1-May 31 2025; caveat: Per-platform sample split not given; engagement definition unstated.
- Metricool's 2026 study found TikTok videos get 5x more views and 6x more interactions than image posts, while image/carousel posting volume rose 140% (videos +72%). [D 2026-05 T011]
  - numbers: 5x views; 6x interactions; +140% image posts; +72% videos; sample: 2,314,756 posts, 92,000+ accounts; caveat: Summary only; absolute counts, not rates. Conflicts with Fanpage Karma's rate-based result.
- TikTok photo carousels take 2-35 images (TikTok recommends at least three), and Socialinsider relays a TikTok claim that long captions get three times more views on average. [P 2025-11 T025]
  - numbers: 2-35 images; >= 3 recommended; long captions 3x views; caveat: The 3x caption claim is attributed to TikTok without a primary link.
- TikTok told Adweek (c. 2025, TikTok World event) that 'one in four users starts searching within 30 seconds of opening the app'. [P undated T026✓]
  - numbers: ~23-25% search within 30 s; caveat: Primary page not opened (JS-rendered or not fetched); taken from search-result summaries of it. Exact wording and date not verified on TikTok's newsroom.
- Practitioners say TikTok search reads four text sources per video (caption, on-screen text, the auto-transcript of speech, hashtags) and advise putting the target phrase on screen and saying it aloud in the first 0-3 seconds. [P undated T030]
  - numbers: 4 text sources; keyword within 0-3 s; caveat: Primary page not opened (JS-rendered or not fetched); taken from search-result summaries of it. TikTok has not published which fields its search ranks on; the official transparency page lists hashtags and soundtrack as video attributes.
- Some TikTok users were shown a five-hashtag-per-post limit from about August 2025; TikTok did not officially explain or confirm it. [P 2025-08 T034✓]
  - numbers: 5 hashtags; caveat: Prompt text from later reports; other 2026 sources still claim up to 30 hashtags.

## audio

- Under the Creator Rewards terms, videos with unauthorised music may be muted, removed or disqualified from rewards, so monetised films should use owned or licensed audio. [O 2026-07 T015]
- In a TikTok-commissioned Kantar survey, 88% of TikTok users said sound is essential to the TikTok experience and 73% said they would stop and look at TikTok ads with audio. [O 2021-06 T035⚠]
  - numbers: 88%; 73%; sample: not disclosed; caveat: 2021 platform-sponsored self-report survey.
- Marketing blogs claim trending sounds lift initial reach about 47% (other vendor estimates are 15-25%), but no named dataset supports these figures; consensus is that trending audio gives a short-term lift and original audio builds recognition and reuse. [A undated T036]
  - numbers: +47% (unverified); +15-25% (vendor estimate); caveat: Primary page not opened (JS-rendered or not fetched); taken from search-result summaries of it. No rigorous study found. Note the official similarity check that splits same-sound videos.
- Business accounts are limited to TikTok's Commercial Music Library because label licences cover personal, non-commercial use; personal accounts can use the wider library. [P undated T037]
  - caveat: Primary page not opened (JS-rendered or not fetched); taken from search-result summaries of it. Creator Rewards requires a personal account; brand-deal content may need commercial-cleared sound.

## cadence-timing

- Dash Social reports that brands posting fewer than six times a week see 93% higher engagement, and argues intentional posting beats volume. [D undated T017]
  - numbers: < 6 posts/week -> +93% engagement; sample: Dash Social Trends report (sample not stated in this PDF); caveat: Engagement rate, not views; correlational and confounded by account type. Conflicts with Buffer's views-per-post result.
- Brand accounts posted more TikToks in 2025 than 2024, from 8 videos a month (1K-5K followers) to 23 a month (100K-1M), an average rise of 40%. [D 2026-04 T018]
  - numbers: 1K-5K: 8/mo; 5K-10K: 12; 10K-50K: 16; 50K-100K: 18; 100K-1M: 23; sample: 257,010 brand accounts
- Within the same account, posting 2-5 TikToks a week gave up to 17% more views per post than posting once a week (6-10: +29%; 11+: +34%), with the biggest marginal gain from 1 to 2-5 posts. [D 2025-10 T020]
  - numbers: +17% / +29% / +34% views per post; sample: 11.4M posts from 150,000+ accounts (fixed-effects regression); caveat: Period not stated; Buffer user base skews to small businesses.
- Median views per post stay flat (~460-510) at every posting frequency while 90th-percentile views rise from 3,722 to 14,401, so posting more mainly buys more chances at a breakout, not a better typical post. [D 2025-10 T020]
  - numbers: median 489/506/487/459; p90 3,722/6,983/10,092/14,401; sample: 11.4M posts
- Buffer's 2025 analysis of over 1M TikTok videos found the strongest weekday windows on Monday 1-5 p.m. (peak 2 p.m.), Tuesday 8 a.m.-12 p.m. (peak 10 a.m.) and Thursday 10 a.m., 2 p.m. and 4 p.m. local time, with Wednesday strongest overall. [P 2025-07 T038]
  - sample: 1M+ videos; caveat: Primary page not opened (JS-rendered or not fetched); taken from search-result summaries of it. Buffer's 2026 7.1M-post study reportedly picks Sunday 9 a.m. instead; Sprout reprints disagree. Use the account's own follower-activity data.

## crosspost-originality

- TikTok Community Guidelines (released 25 Aug 2026, effective 24 Sep 2026): 'Content is also ineligible for the FYF if it includes unoriginal or reused material without anything new.' [O 2026-08 T004✓]
  - caveat: The guidelines do not define the threshold for 'anything new'; reposting your own original film material is not addressed directly.
- TikTok's Creator Academy lists as unoriginal: content copied completely from others, content largely repurposed without creative edits, and content combined from several sources with little added value; low quality includes split screens, meaningless reactions, low-quality images or slide videos. [P undated T048]
  - caveat: Primary page not opened (JS-rendered or not fetched); taken from search-result summaries of it. Quoted in search summaries of the Creator Academy page; affects Creator Rewards eligibility.
- Practitioners disagree on fully AI-made videos in Creator Rewards: some say AI visuals or voice are fine and only copying or mass production fails, others say a video generated end to end by AI does not qualify; TikTok's terms do not mention AI. [P undated T048]
  - caveat: Primary page not opened (JS-rendered or not fetched); taken from search-result summaries of it. Unresolved; a bespoke, researched, original-drawn film is on the safe side either way.
- Practitioners say exports carrying another app's watermark or logo (e.g. Instagram, CapCut templates) are the main cross-posting penalty risk, while reposting your own clean original file is treated differently from reposting others' work. [P undated T049]
  - caveat: Primary page not opened (JS-rendered or not fetched); taken from search-result summaries of it. 

## shorts-to-longform

- Dash Social finds each platform has a role: TikTok leads engagement, Instagram gets 25% more reach per post than TikTok, and YouTube leads sustained attention with an average view rate of 90%. [D undated T017]
  - numbers: IG +25% reach vs TikTok; YouTube 90% avg view rate; sample: 1,360 brands; caveat: YouTube view-rate definition not given.
- Smart Split (announced 28 Oct 2025, TikTok Studio Web, global) 'automatically clips, reframes, captions, and transcribes longer content into multiple short videos'; source uploads must be over one minute; creators choose segments, clip length and caption style. [O 2025-10 T016✓]
  - numbers: source > 1 minute; caveat: Clips still pass moderation; TikTok is endorsing long-to-short repurposing of the creator's own material.
- A clickable website link in the TikTok bio is reported to need 1,000+ followers or a Business account, which conflicts with Creator Rewards' personal-account requirement until 1,000 followers. [P undated T052]
  - numbers: 1,000 followers; caveat: Primary page not opened (JS-rendered or not fetched); taken from search-result summaries of it. Regional variation reported; links in captions are not clickable.
- Third-party guides say TikTok accepts uploads up to 60 minutes (via TikTok Studio web; in-app recording up to 10 minutes). The 60-minute option began as a limited 2024 test and availability may still vary by account and region; the Content Posting API is reported to cap at 10 minutes. Check the TikTok Studio upload screen before planning a full-film native upload. [P 2025-10 T053]
  - numbers: 60 min upload; 10 min in-app; caveat: Primary page not opened (JS-rendered or not fetched); taken from search-result summaries of it. 60-minute upload began as a 2024 test; whether every account has it not confirmed.; downgraded by the adversarial check

## multilingual

- TikTok auto-translates captions, video descriptions and text stickers for viewers (first languages: English, German, Indonesian, Italian, Korean, Mandarin, Portuguese, Spanish, Turkish), and viewers can turn closed captions on themselves; spoken audio is not translated. [O 2022-07 T039⚠]
  - numbers: 9 launch languages; caveat: 2022 launch; current language list not found.
- As of 2026 TikTok offers no built-in AI dubbing of spoken audio for organic creator videos, so a translated narration needs its own upload. [P undated T040]
  - caveat: Primary page not opened (JS-rendered or not fetched); taken from search-result summaries of it. Vendor/blog sources; absence not confirmed by TikTok.
- TikTok's Symphony suite (for brands, via TikTok for Business) includes AI translate-and-dub with lip sync, launched with 10+ languages and dialects, and its output is labelled as AI-generated. [O 2024-06 T041]
  - numbers: 10+ languages at launch; caveat: Primary page not opened (JS-rendered or not fetched); taken from search-result summaries of it. Aimed at ads/brand content; third-party guides cite 15-30+ languages now.
- Because TikTok uses the author's language setting, posting region, device language and viewer region as ranking inputs and guarantees some same-region creators in each feed, per-language content is likely routed best from an account whose settings and audience match that language. [O undated T001]
  - caveat: Inference from listed inputs; TikTok gives no guidance on one account vs per-language accounts.
- TikTok remains banned in India (since June 2020); in August 2025 the government said no order to lift the ban had been issued, so Hindi content cannot reach Indian viewers on TikTok. [O 2025-08 T042]
  - caveat: Primary page not opened (JS-rendered or not fetched); taken from search-result summaries of it. Government statement via public broadcaster; nothing newer found.

## ai-disclosure-policy

- TikTok's Community Guidelines (released 25 Aug 2026, effective 24 Sep 2026) 'require creators to label AI-generated or significantly edited content that shows realistic-looking scenes or people'; 'Unlabeled content may be removed, restricted, or labeled by our team, depending on the harm it could cause.' [O 2026-08 T004✓]
  - caveat: The rule text targets realistic visuals; it does not say whether stylised animation with a synthetic narration voice needs a label.
- A label does not exempt content: TikTok does not allow AI content that is misleading about matters of public importance or harmful to individuals, and lists misleading AIGC among misinformation. [O 2026-08 T004]
- TikTok says it has labelled over 1.3 billion videos as AI-generated, using creator labels, its own detection models and C2PA Content Credentials, and labels now say which of these produced them. [O 2025-11 T044]
  - numbers: 1.3 billion videos
- TikTok is testing an invisible watermark that only it can read on content made with its AI tools and on uploads that carry C2PA Content Credentials, because metadata labels can be stripped on re-upload. [O 2025-11 T044]
  - caveat: Testing as of Nov 2025.
- Viewers can set how much AI-generated content they see in For You via Settings > Content Preferences > Manage Topics, so AI-labelled videos may reach fewer people among those who turn it down. [O 2025-11 T045]
  - caveat: TikTok says this tailors rather than removes content; impact on reach not quantified.
- Since May 2024 TikTok auto-labels AI-generated images and videos made on other platforms when they carry C2PA Content Credentials metadata, with audio-only content to follow. [O 2024-05 T046]
  - caveat: Primary page not opened (JS-rendered or not fetched); taken from search-result summaries of it. Exporting from tools that write C2PA metadata (some AI image/voice tools) can trigger an automatic, non-removable label.
- TikTok's 'About AI-generated content' help page is widely quoted as saying 'Turning on the AI-generated content setting won't affect the distribution of your video as long as it doesn't violate our Community Guidelines.' TikTok may also auto-label content it detects as AI-generated, and such auto labels cannot be removed. [P undated T047]
  - caveat: Primary page not opened (JS-rendered or not fetched); taken from search-result summaries of it. Quoted via third-party pages; the help page is JS-rendered and could not be read directly. Not a promise of equal performance (viewer slider exists).; downgraded by the adversarial check

## monetization

- Creator Rewards pay per qualified view (RPM) weighted by four factors: originality, play duration (watch time and finish rate), audience engagement (likes, comments, shares) and search value (alignment with popular search terms). [O 2024-03 T013]
  - caveat: Reported from TikTok's March 2024 announcement; the official Creator Academy page could not be opened. Exact weighting unpublished.
- Third-party guides say Creator Rewards pays on 'qualified' views: unique For You feed views over 5 seconds on 1-minute+ videos, excluding fraudulent, paid, promoted and disliked views. The claim that search views qualify after 30 seconds is unsupported (one vendor calculator only); Influencer Marketing Hub says search and profile views are excluded outright. TikTok's official terms say only 'total legitimate video views'. [P undated T014✓]
  - numbers: > 5 s (For You); >= 30 s (search, reported); caveat: Primary page not opened (JS-rendered or not fetched); taken from search-result summaries of it. TikTok's official US terms (2026-07-20) do not define 'qualified views'; they say rewards use 'total legitimate video views' and other signals.
- The US Creator Rewards terms (last updated 20 Jul 2026) require 18+ (or age of majority), at least 10,000 authentic followers, at least 100,000 authentic video views in the 30 days before applying, a personal account (Business/Organization accounts, government, politicians and parties excluded), and eligible videos of at least 1 minute posted publicly. Rewards use 'total legitimate video views' and other signals at TikTok's discretion. [O 2026-07 T015✓]
  - numbers: 18+; 10,000 followers; 100,000 views/30 days; >= 1 minute; caveat: Terms are silent on AI-generated content, duets, stitches and Photo Mode; those exclusions come from secondary sources.
- Creator Rewards are calculated the month after they are earned and paid on the 15th once the balance reaches US$50; TikTok may impose monthly or annual caps and unpaid sub-threshold balances may expire. [O 2026-07 T015]
  - numbers: $50 minimum; paid on the 15th
- Creator Rewards is reported by third parties to be open in about seven or eight countries (US, UK, Germany, Japan, South Korea, France, Brazil, and probably Mexico); lists conflict and no official TikTok country list was found. Check eligibility in TikTok Studio for the account's registered country. [A undated T015]
  - numbers: 8 countries; Mexico from 2025-10-01; caveat: Primary page not opened (JS-rendered or not fetched); taken from search-result summaries of it. One outlier source lists ~20 countries; the views-only-from-eligible-countries rule rests on a single source.; could not be verified
- TikTok publishes no Creator Rewards rate; creator-reported RPMs cluster around US$0.40-1.00 per 1,000 qualified views. [A undated T014]
  - numbers: $0.40-$1.00 per 1,000 qualified views (reported); some cite $0.20-0.40 or up to $1.20; caveat: Primary page not opened (JS-rendered or not fetched); taken from search-result summaries of it. Self-reported creator dashboards; varies by country, niche and retention.
- The Creator Rewards Program left beta in March 2024, replacing the Creator Fund, and TikTok said payouts would be up to 20 times higher in overall value. [O 2024-03 T013]
  - numbers: up to 20x; caveat: Platform claim without data.
- TikTok subscription creators get 70% of revenue after fees plus a 20% monthly bonus (up to 90%) if they have 10K followers, 100K views in the last month and post 3+ subscription-only videos that month. [O 2025-10 T016]
  - numbers: 70% + 20%; 10K followers; 100K views; 3+ subscriber-only videos/month
- Practitioners report an 'Additional Reward' layer that pays more for well-crafted (1080p+, clean audio, good editing), engaging and specialised niche videos. [P undated T014]
  - caveat: Primary page not opened (JS-rendered or not fetched); taken from search-result summaries of it. Criteria wording not verified against TikTok.
- One guide says Photo Mode (slideshow) posts are excluded from Creator Rewards outright; TikTok's terms only require video of at least 1 minute. [A undated T048]
  - caveat: Primary page not opened (JS-rendered or not fetched); taken from search-result summaries of it. Single source.

## community-guidelines

- Under the Community Guidelines effective 24 September 2026, TikTok applies three actions: remove ('Not Allowed'), restrict to adults ('Age-Restricted'), or keep it off the For You feed ('FYF Ineligible'); TikTok also says not all content is guaranteed to be recommended. [O 2026-08 T003]
  - numbers: effective 2026-09-24; released 2026-08-25
- Content that tries to manipulate people into giving gifts or inflating likes or follows is not eligible for the For You feed, and detected inauthentic metrics (fake likes, followers) are removed. [O 2026-08 T004]
  - caveat: A normal 'watch the full film' pointer is not named; avoid explicit like/follow-for-reward bait.
- TikTok strictly prohibits automation tools, scripts or other tricks designed to bypass its systems, and the trade of services that artificially boost engagement or trick the recommendation system. [O 2026-08 T004]
  - caveat: Does not address scheduled posting through official APIs; refers to bypassing systems.
- TikTok's STEM feed only features content that passes independent review for appropriateness (Common Sense Networks) and reliability (Poynter); it features 7,000+ creators worldwide and 1 in 3 young people in available regions visit it weekly. [O 2025-01 T043]
  - numbers: 7,000+ creators; 1 in 3 weekly; STEM content +35%; caveat: Australian launch post (Jan 2025); feed also launched in US, UK, Ireland, Brazil, Singapore, Sub-Saharan Africa, Pakistan.
- TikTok removes extremely gory or disturbing violence, but graphic footage in the public interest such as wars and major disasters may stay up as age-restricted or For You-ineligible content, sometimes behind a warning screen. [O 2026-08 T050]
  - caveat: No explicit carve-out for historical, documentary or educational violence; keep war topics non-graphic to stay recommendable.
- TikTok removes misinformation that could cause significant harm and makes misinformation that may cause moderate harm ineligible for the For You feed. [O 2026-08 T004]
- TikTok runs a US Footnotes programme where vetted contributors add context to videos that becomes visible once rated helpful across differing viewpoints, alongside unverified-content labels and fact-checking with 20+ IFCN organisations covering 60+ languages in 130 markets. [O 2025-04 T051]
  - numbers: 20+ IFCN orgs; 60+ languages; 130 markets; caveat: TikTok did not say whether footnotes affect distribution.

## tooling

- Creator Search Insights (select regions) shows what people search on TikTok, including a 'content gap' filter for topics searched often but covered by few videos, and TikTok says search value factors into Creator Rewards. [O 2024-03 T032]
  - caveat: Available in select regions only; 2024.
- AI Outline generates titles, hashtags, hooks and a six-part outline from a prompt or a highly searched Creator Search Insights topic; it launched 28 Oct 2025 for creators 18+ in the US, Canada and select markets. [O 2025-10 T016]
  - numbers: 6 parts
- TikTok is piloting 'Content Check Lite' in TikTok Studio on desktop, which checks an uploaded video's For You eligibility before posting; a similar TikTok Shop check cut low-quality uploads 27%. [O 2025-07 T033]
  - numbers: 27% fewer low-quality uploads (Shop); sample: small pilot group; caveat: Pilot as of July 2025; current availability not confirmed.

## other

- Since the US joint venture, US Creator Rewards terms are issued by TikTok USDS Joint Venture LLC, which sets eligibility and reward calculation 'in its sole discretion', while TT Commerce & Global Services handles payments. [O 2026-07 T015]
- The TikTok USDS Joint Venture was announced on 23 January 2026 with ByteDance keeping 19.9% and Oracle, Silver Lake and MGX holding 15% each; Oracle is to retrain, test and update the recommendation algorithm on US user data. [O 2026-02 T054]
  - numbers: ByteDance 19.9%; Oracle/Silver Lake/MGX 15% each; caveat: No published retraining timeline.
- After January 2026 outages, US daily active users were back to about 95% of the disruption-week level and daily time spent was about 80 minutes per user (Sensor Tower), with no mass exodus. [D 2026-02 T054]
  - numbers: ~95% DAU; ~80 min/day; sample: Sensor Tower panel
- The new US terms add collection of precise location from enabled devices and of interactions with in-app AI tools, and explicit ad-network integration. [O 2026-02 T054]
- Claims that US creators lost 20-40% reach in Feb-Mar 2026 or that the US feed switched to an Oracle-retrained model in April 2026 are unsourced rumours. [A undated T055]
  - numbers: 20-40% (unverified); caveat: Primary page not opened (JS-rendered or not fetched); taken from search-result summaries of it. 

## Where sources disagree

- Video length: Buffer (1.1M TikToks, 2025-03) finds >60 s videos get 43% more median reach and 64% more watch time than 30-60 s; Fanpage Karma (32,000 videos, ~2026) finds reach per follower highest at 0-10 s and dropping beyond 90 s, with interaction rate highest at 30-90 s; OpusClip (500 videos, no method) finds 21-34 s complete better (62% vs 48%); Dash Social (970 brands, H1 2025) reports only 10% finish and urges shorter content. Absolute reach vs per-follower reach vs completion explains part of it.
- Posting frequency: Buffer (11.4M posts, fixed effects, 2025-10) finds more posts per week raises views per post (+17% to +34%) mostly via a fatter breakout tail; Dash Social (H1 2026) says brands posting fewer than six times a week see 93% higher engagement rate. Different outcome metrics (views vs engagement rate) and designs (within-account vs cross-sectional).
- Carousels vs video: Fanpage Karma (~700K posts, Jan-May 2025) reports TikTok carousels +81% engagement rate, +3% reach, -33% shares; Metricool 2026 (2.3M posts) reports video gets 5x views and 6x interactions vs images; Socialinsider's older data gave carousels only ~12% higher engagement by views (4.00% vs 3.55%). Rate vs absolute counts.
- Engagement rate levels: Socialinsider 4.20% by views for 2025 (incl. saves) vs Dash Social 3.4-4.0% by views (excl. saves) vs Rival IQ's per-follower medians falling 34% YoY; denominators differ (views, reach, followers).
- Qualified views: secondary sources describe >5 s For You views and >=30 s search views; TikTok's US terms (2026-07-20) do not define qualified views and speak of 'total legitimate video views'.
- AI content and Creator Rewards: some guides say fully AI-generated videos are ineligible; others say AI tools are fine if the work is original; TikTok's terms do not mention AI.
- Follower influence: TikTok (2020) says follower count is not a direct ranking factor, while Ling et al. (400 videos) find follower count the strongest virality predictor and Boeker & Urman find the viewer's follow action the strongest personalisation factor (viewer follows vs creator follower count are different variables).
- Hashtag cap: Social Media Today (2025-08) and others report a 5-hashtag limit prompt (not confirmed by TikTok); some 2026 guides still state up to 30 hashtags.
- Best time to post: Buffer 2025 (1M+ videos) favours weekdays with Wednesday strongest; Buffer 2026 (7.1M posts, reported) favours Sunday 9 a.m.; Sprout Social reprints list conflicting windows.
- Creator Rewards countries: most 2026 sources list 8 countries (US, UK, DE, JP, KR, FR, MX, BR); one lists about 20.
- Trending audio lift: vendor blogs cite +47% initial reach, others +15-25%; no primary dataset behind either.

## Known gaps (not researched or not found)

- TikTok's Creator Academy and help-centre pages (Creator Rewards requirements, qualified-view definition, originality policy, AI-label help page) are JS-rendered and could not be read directly; those claims rely on secondary quotes and are marked as such.
- No official TikTok statement on whether a synthetic (TTS) narration voice over stylised pixel-art visuals must carry the AI-generated label; the rule text covers realistic-looking scenes or people, and C2PA audio auto-labelling was announced as coming later.
- No rigorous study of trending sounds vs original audio on TikTok reach.
- No native TikTok multi-language audio tracks or AI dubbing for organic creator videos found, and no data on one account vs per-language accounts.
- No verified TikTok-specific case studies of named educational/history channels (Kurzgesagt, Simple History, Zack D. Films, Johnny Harris, non-English channels such as QuantumFracture, Manual do Mundo, Nota Bene); the shared web-search budget ran out before these could be researched.
- No data on TikTok-to-YouTube funnel conversion (clicks from bio link, mentions of YouTube in videos), and whether mentioning another platform affects distribution.
- No education-niche TikTok benchmark verified (Rival IQ's higher-ed figure of 7.36% per video was not readable on the primary page).
- No TikTok-specific tactics gathered from Paddy Galloway, Colin and Samir, Film Booth or Creator Science; hook tactics come from Kallaway, Jenny Hoyos (YouTube Shorts) and TikTok's 2020 ads data.
- No verified evidence on how the 2026 US algorithm retraining changed reach.
- Current maximum upload length and 60-minute availability not confirmed on an official TikTok page.
- Web search budget (shared across agents) was exhausted mid-run; remaining claims came from direct fetches of known URLs.
