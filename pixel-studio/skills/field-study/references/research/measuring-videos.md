# Measuring other people's videos: what can be measured, and what it tells us

> Research for skills/field-study (2026-11-08 sweep). IDs MVnn.

Scope: what a field study of a topic's top YouTube videos (transcripts, top comments, chapters, "most replayed", storyboard frames, metadata) can measure, what published studies found when they measured the same things, and where the inference breaks. Target: a 6-10 minute narrated explainer. Packaging (thumbnail, title) has its own method: the outlier-ratio method. Shot-length science is in the attention research and is cross-referenced, not repeated.

Tag key: `[type year MVnn mark]`. Type: **D** data-backed study, **O** official platform text, **P** practitioner, **A** analyst inference (mine, not a finding). Mark: `✓` = I opened the source and checked the claim in its text; `✓a` = opened the abstract or catalogue page only; `~` = seen only in search summaries or secondary reports (re-check before using in viewer-facing work). IDs of other briefs are written as `att V01` (attention platforms.md), `att N27` (visual-cognition.md), `att C25` (curiosity-story-audience.md), `teach E09` (teaching explaining.md), `teach M48` (video-multimedia.md), `hv` (human-voice human-craft.md, by section).

How I worked: PDFs that the fetch tool could not read were converted locally with macOS PDFKit; the text was read directly (Welbourne & Grant, Muñoz Morcillo et al. preprint, Siersdorfer et al., Motnikar). PMC and some publisher pages returned a captcha, so those stay `~`.

---

## 1) Top principles, ranked

1. **Compare each video with its own channel, never with the field.** Channel identity is the strongest single correlate of views: r = 0.746 between channel and views per day across 441 videos, far above any content feature. Views and dislikes lost their link to explaining quality once subscriber count was controlled. Use views / channel median (the outlier ratio) and age-adjust. `[D 2020 MV03✓]` `[D 2022 MV08✓]` `[A MV51]`
2. **Popularity is a weak proxy for how well something explains.** Views, likes and dislikes did not track explaining quality in the first physics-video study; in a later 60-video sample likes (r = .37) and views (r = .27) did, but views fell to n.s. with subscribers controlled. Never copy a video because it is big. `[D 2016 MV07✓]` `[D 2022 MV08✓]`
3. **Content-related comments are the one public signal that tracked explaining quality in both studies** (partial r = .40 in 36 + 15 videos; r = .46, partial .55 controlling for age, in 60). Read comments that are about the content, not the count of comments. `[D 2016 MV07✓]` `[D 2022 MV08✓]`
4. **A video that feels clear can teach wrong ideas.** A misconception-based force video was rated more understandable and left viewers with more misconceptions and the same belief of understanding. So "viewers said it was clear" is not evidence that it taught. `[D 2022 MV10✓]` `[D 2008 MV11✓a]`
5. **A consistent, visible presenter or voice predicted channel-level popularity** (d = 1.35 for user-generated, 0.54 for professional channels, 390 videos / 39 channels); user-generated channels beat professional ones. This is a channel feature, not a script feature. `[D 2016 MV01✓]`
6. **Pace has a small positive link to views; length has none.** Words per minute correlated weakly with views (r = .21 user-generated, .25 professional), and length did not (r = -0.03; and n.s. in 441 Brazilian videos). Neither is causal. `[D 2016 MV01✓]` `[D 2020 MV03✓]`
7. **Format matters more than editing counts.** In regression, animation got about 2.7 times the views per day of a vlog; the count of editing features was negligible. Our pixel films are animation, so the right comparison set is animated explainers. `[D 2020 MV03✓]`
8. **Language features predict ratings modestly, and the direction depends on the outcome.** In 1,866 TED talks, more analytic language went with fewer views; "I", positive emotion and social words with more. A model on transcripts plus prosody reached AUC 0.83 on 14 rating labels, not on raw views. `[D 2021 MV15✓a]` `[D 2019 MV16✓a]`
9. **Auto-captions give you words and timing, not sentences.** Anything measured per sentence (mean sentence length, questions, "So" openers) needs punctuation that auto-captions do not have. Words per minute, pauses, pronoun and word-class rates, repeats and n-grams transfer without it. `[A]` `[D 2017 MV35~]` `[D 2022 MV37✓]`
10. **The public "Most replayed" graph is a shape, not a number.** Spikes mean re-watched or shared; dips mean skipped or left. A spike can mean "great" or "I did not understand". It appears only on videos with enough views, and the threshold is not published. `[O MV30✓]` `[P MV31~]`
11. **Interaction peaks cluster at visual transitions and at content that vanishes** (61% of peaks at transitions; 23% were returns to content that disappears soon). Code what was on screen at each peak. `[D 2014 MV14✓ via att V02]`
12. **Comments are a skewed sample and "Top comments" is a ranking the platform does not explain.** Selection by commenter, by like votes, and by YouTube's value model. Use them to find questions and misconceptions, never to count them as a share of viewers. `[O MV32~]` `[D 2010 MV23✓]` `[D 2020 MV20✓a]`
13. **Comment sentiment depends on format and presenter, not only on the explanation.** Animations were more neutral than talks; female speakers drew more polarised comments. Do not read a sentiment score as a quality score. `[D 2018 MV19~]` `[D 2019 MV18✓]` `[D 2019 MV22✓a]`
14. **Metaphor and structure can be coded reliably only with a written procedure and two coders.** Use MIPVU's word-by-word decision for metaphor and report agreement; for structure, code a small fixed set of moves (hook, question, answer, ending) rather than free impressions. `[D 2010 MV44~]` `[D 2016 MV02✓]`
15. **Small samples, one coder and cross-topic transfer all failed to replicate in this literature.** Shoufan's cognitive-feature model did not reproduce in a 2022 replication on other subjects (9% of variance explained). Treat any feature found in 5-10 videos as a hypothesis. `[D 2022 MV06~]`

---

## 2) Detailed findings

### Area 1: Studies of science and educational video on YouTube

**Welbourne & Grant 2016 (popularity of science videos).** Content analysis of 390 videos from 39 channels. Coded: video length, pace (words per minute, "calculated from the video and YouTube's automatic transcript feature", the authors say the auto-transcript gets the word count right even when words are wrong), presenter continuity, presenter gender, delivery style (vlog, presentation and so on), professional vs user-generated, plus views, comments, shares. Results: user-generated channels had far more subscribers (d = 1.55); a regular communicator raised views (UGC d = 1.35, PGC d = 0.54); pace correlated weakly with views (UGC r = .21, PGC r = .25); user-generated videos were faster (mean 169 wpm, SD 32) than professional ones (153, SD 27; d = 0.55); length had no link to views (r = -0.03). Delivery style could not be tested because many channels used only one. `[D 2016 MV01✓]`
*Weak points:* correlational; channel-level traits are confounded with everything else about a channel; views are not retention.
*For us:* record wpm from the caption word count over the spoken span (a safe, scriptable number), the presenter continuity of the channel, and channel size. Expect the field to sit around 150-170 wpm (this sample's means) and read our own pace against it, not as a target. Do not conclude "faster is better" from r = .2.

**Muñoz Morcillo, Czurda & Robertson-von Trotha 2016 (typologies).** Content analysis of popular science web videos with a standardised codebook: narrative strategy, number of takes and shots, camera, sound and jingle, intro and outro, inserts, genre, and views per day. The published JCOM version reports 190 videos from 95 channels; the 2015 arXiv preprint (which I read in full) says 200 from 100. From the preprint: over 70% of videos had more than three takes; over 60% narrated in the first person and about 26% in the third; about a third had more than four plot points; 43% had a jingle in the intro, 28% showed the title there; 41% used no text or picture insertions; 18% had no outro and over 30% used the outro to recommend other videos. They coded "dramatic means": eye-catcher, in medias res, suspenseful action, open or conclusive ending, final taste. It describes the genre and craft, and does not test effects on views beyond a descriptive popularity chart. `[D 2016 MV02✓ preprint; JCOM ✓a]`
*Weak points:* percentages come from the preprint and may differ in the published version; popular and recent videos were mixed; no effect test.
*For us:* this is a ready codebook for the structure of the hook, narrative person, and ending. Reuse the categories (eye-catcher, in medias res, open vs conclusive ending, first or third person) so our counts are comparable to a published base rate. Read them as "what the genre does", not "what works".

**Velho, Mendes & Azevedo 2020 (nine factors).** 441 videos from 33 Brazilian channels, about 10 per channel, random. Dependent variable: ln(views per day). Factors: theme, format (eight types), count of editing features (0-9), length, likes, comments, age, channel productivity, channel. Theme R² = 0.017; format n.s. alone (tau = -0.032); editing features tau = 0.097 ("negligible"); length r = 0.005; channel r = 0.746. Final regression kept likes, productivity, age and format; animation about 2.7 times a vlog; interviews and hangouts fewer. One coder; the paper's text disagrees with its own tables in places (the likes correlation is 0.430 in Results and 0.604 in Discussion); the authors flag that views may drive likes, not the reverse. `[D 2020 MV03✓]`
*For us:* three lessons. (1) The unit of comparison is channel-relative. (2) Likes are partly an effect of views, so do not read likes as a cause. (3) Pick comparison videos of the same format (animated, narrated). Always log video age and compute views per day only for videos older than a few weeks; the authors note very recent videos distort it.

**Shoufan 2019, two studies on liking.** In the first, 51 students rated 54 videos and gave 1,602 reasons for Like and 732 for Dislike, analysed by group concept mapping. Six clusters, in order of importance: explanation, technical presentation, content, voice and language, efficiency, interestingness. The public like ratio matched the students' ratio closely (R² = 91.3%). `[D 2019 MV04✓a]` In the second (105 videos, features from Mayer's theory), only four of ten features were significant (pre-training, modality, spatial contiguity, embodiment) and the model explained about 63-68% of variance; understanding was the main reason for liking. `[D 2019 MV05~]` A 2022 replication on other subjects could not reproduce it (about 9% explained by cognitive features, 5% by instructional design). `[D 2022 MV06~]`
*For us:* viewers say they like a video when it explains well, so "the explanation was clear" in comments is a real signal of what the audience values. The feature-to-like model is not trustworthy beyond its subject. Do not build a feature checklist from one regression.

**Kulgemeyer's explainer-video studies.** Kulgemeyer & Peters (2016) scored 36 Kepler and 15 Newton's-third-law YouTube videos on 31 explaining categories; only content-related comments correlated (partial r = .40), not views, likes or dislikes (`teach E09✓`, [D 2016 MV07✓]). Bitzenbauer et al. (2022; 60 videos on quantum entanglement and tunnelling, mean 4.97 min) got: relevant comments r = .46, interactions .39, likes .37, dislikes .32, views .27; time online n.s.; with subscribers controlled, views (r = .23) and dislikes (.26) lost significance while comments (.47) and likes (.43) held. They conclude that surface metrics are not reliable quality indicators and note a small, correlational, two-topic sample [D 2022 MV08✓]. Kulgemeyer's 2020 framework (seven factors, 14 features) was validated by comparing a built high- and low-quality video in two groups of about 90 students; I did not see the effect sizes, and `teach E10` records declarative but not conceptual gains [D 2020 MV09~]. The 31-category scheme is worth reusing: summary, addressing misconceptions, commenting a technical term in everyday words, uncommented new technical terms (negative), connecting an example to the explained topic.
*For us:* the codebook is the nearest thing to a validated "did it explain" checklist. A reader can apply a short version (summary present? misconception named? each new term glossed? example linked to the point?) to the top five videos of a topic in about an hour each. Use ordinal scores, not totals, and say they are one coder's.

**Muller's misconception work** (see `teach M48`, `teach E12`, `hv §2.2`). Videos that voiced the common wrong idea before correcting it beat plain expository ones in an experiment of 364 students (see `teach M48` for the exact ratings; I did not re-open it). `[D 2008 MV11✓a]`
*For us:* when a top video names a misconception, code it. A video that is rated "confusing" in comments may be the one that taught more.

**Bucher & Niemann 2012** studied how recipients read slide presentations using eye movements, think-aloud and knowledge tests; their finding is that the reception of multimodal material is built from the recipient's own activity, not just the stimulus. It is about reception, not popularity. `[D 2012 MV12~]`
*For us:* a reminder that a storyboard frame shows what was drawn, not where viewers looked.

### Area 2: Language features in spoken explanation

**What speech is.** Halliday's lexical density and grammatical intricacy, and Biber's involved-vs-informational dimension, are summarised in `hv §1.1` and `hv §1.3`. Practical consequence for measurement: speech has lower lexical density and more clause-linking ("because", "so", "which means"); conversation has the lowest lexical variability because function words repeat (Biber et al. 1999, reported secondhand in my search, `~`). So type-token ratio and density need a speech baseline, not a written one. `[E hv]` 
*For us:* compute lexical density (content words / all words) on the transcript with a fixed stop-word list, and compare only against other transcripts, never against written benchmarks.

**Speech rate.** Welbourne & Grant: science videos 153-169 wpm (`MV01✓`). Edx data: engagement rose with speaking rate within length buckets (`att V01`). Tauroza & Allison (1990) is the standard reference for British English rates; I could not read its numbers `[D 1990 MV47~]`. Rate from captions includes silence, so it is lower than articulation rate. 
*For us:* record both wpm over the whole video and "active wpm" (words divided by time with gaps over 0.7 s removed) if word timestamps exist. Our own pace is a separate, still-open decision in the attention skill, so compare only with the same definition of wpm.

**Readability on speech.** Flesch-type formulas were built for print; validity on transcripts is contested, and I found no head-to-head validation on speech `[A]`. A high-profile paper that applied readability to 381,609 political speeches carries a journal Expression of Concern, which I could only confirm exists, not read `[D MV49~]`.
*For us:* do not report Flesch grade for transcripts as a finding. Use mean words per sentence only where punctuation is real (manual or restored), and prefer simple counts (word length, share of long words).

**Pronouns, emotion, analytic style.** MacKrill et al. (2021) ran LIWC on 1,866 TED transcripts: more analytic language, fewer views; more "I", positive emotion and social words, more views and more emotional ratings; academic speakers rated more informative `[D 2021 MV15✓a]`. Motnikar (2019) added LIWC scores of subtitles to comments from 665 TEDx and TED-Ed videos: animations had more analytic language, longer words and sentences, while talks had more clout, authenticity and emotional tone; positive comment sentiment went with first-person singular pronouns, negative sentiment with negative-emotion content `[D 2019 MV18✓]`. Berger & Milkman: high-arousal emotion drives sharing `att C25`. Boyd et al. 2020: story arcs in 40,000 stories, with no evidence that arc conformity predicts popularity `att C22`.
*For us:* count "you", "I", "we", and affect words per 1,000 words (scriptable from captions). Read a talking-head TED sample and an animated sample separately: format moves these numbers more than quality does.

**Predicting ratings from transcripts.** Tanveer et al. (2019): 2,200+ TED transcripts, about 5.5 million viewer ratings, 14 rating labels; transcripts plus prosody reached an average AUC of 0.83 `[D 2019 MV16✓a]`. Predictive power was stronger for categorical ratings than for raw views (secondary reading `~`).
*For us:* language carries some signal about how viewers describe a talk, so tone and register are worth recording. But these models cannot tell us what a given line should be. Use them as a reason to measure, not a target to optimise.

**Metaphor identification.** MIP (Pragglejaz Group 2007) and MIPVU (Steen et al. 2010) give a written, word-by-word procedure (contextual meaning vs basic meaning, with a dictionary) and report reliability tests `[D 2007/2010 MV44, MV45~]`. I did not retrieve their agreement figures.
*For us:* a field study does not need full MIPVU. List the one to three images each video carries the explanation on (the "it is like..." sentences), then ask the teaching test: does a literal sentence follow within two beats, and where does the video say the metaphor breaks. Judgment, one coder, label it so.

**Segmenting an explanation.** TextTiling splits expository text at drops in lexical overlap, matching human judgments of subtopic boundaries `[D 1997 MV42~]`; RST describes nucleus-satellite structure `[D 1988 MV43~]`. Both assume written paragraphs.
*For us:* with timed captions, a cheap proxy is TextTiling on 30-second windows (scriptable, rough). Check its boundaries against the video's own chapters (when present) and your reading. Where they disagree, the reader decides.

### Area 3: Comments as evidence

**Misconceptions, questions and engagement.** Dubovi & Tabak (2020) coded 1,530 comments under leading science channels for argumentative and knowledge-construction moves, and found higher-level construction than prior studies of formal settings `[D 2020 MV20✓a]`. Their 2021 follow-up found that emotion, whatever its valence, went with more commenting and more argumentative deliberation; at least 16% of comments had argumentative language (blog summary) `[D 2021 MV21~]`.
*For us:* comments are where misconceptions appear in the viewers' own words. Sort them into: question ("wait, why..."), objection or correction, confusion at a timestamp, thanks, joke. Quote nothing in a viewer-facing line; use them to decide what to explain.

**What the numbers do.** Comment volume tracks views and channel; it is not quality (`MV07`, `MV08`). Content-related comments were what correlated. Siersdorfer et al. (2010): 6 million comments on 67,000 videos; mean about 475 comments per video among those sampled (they took the first 500); comment ratings are skewed to positive; sentiment words and ratings are linked `[D 2010 MV23✓]`.
*For us:* count comments that reference content (a timestamp, a term, a claim) separately from total comments, and divide by views to avoid size effects.

**Sentiment tools and their traps.** VADER and LIWC are fast and transparent `[D 2014 MV41~]`. Veletsianos et al. (2018; 655 TEDx and TED-Ed videos): most comments neutral; animations neutralised both positivity and negativity; female presenters drew more polarity `[D 2018 MV19~]`. Amarasekara & Grant (2019), 450 videos, 23,005 comments coded by hand: female-hosted channels drew more appearance, hostile and sexist comments `[D 2019 MV22✓a]`. Thelwall et al. (2012) benchmark YouTube commenting patterns `[D 2012 MV24~]`. Tsou et al. (2014): on TED.com 72% of comments were about content vs 57% on YouTube (secondary figure; sample sizes disagree between reports) `[D 2014 MV17~]`.
*For us:* a sentiment score on our topic's videos mostly measures host, format and topic. Use it only to flag a video where comments run unusually negative or confused against its own channel, then read them.

**What comments cannot tell you.** Selection (who comments, who votes), ranking (Top comments are ordered by what YouTube predicts viewers will value; the exact signals are not published, and YouTube says the view may omit some content) `[O MV32~]`, truncation (first 500 in Siersdorfer; `max_comments` in tools), time (early comments dominate), and who is missing (silent finishers). 
*For us:* sample both sorts when available (`comment_sort=top` and `new` in yt-dlp's extractor arguments `[O MV34✓]`; `order=relevance` or `time` in the Data API, 1 quota unit per call, max 100 per call `[O MV33✓]`), say which was used, and never write "viewers think".

### Area 4: Structure, visuals, retention

**Shot length and cuts.** See `att N27`, `att N28` (Cutting: film shot lengths and attention) and `att N03/N04` (edits and arousal). Not repeated.
*For us:* measure shot lengths of storyboard-derived frames or detected cuts: TransNet V2 is an open shot-boundary detector `[D 2020 MV46~]`. In pixel films, motion inside a shot is not a cut, so count both cuts and "events" (a new thing moves or appears), and say which.

**Interaction peaks and drop-outs.** Kim et al. (2014): 61% of interaction peaks at a visual transition, 39% were replays of key verbal explanation, 23% returns to content that disappeared (`att V02`). Guo et al. (2014): drawing-in-progress and speaking rate effects (`att V01`).
*For us:* when a public "Most replayed" spike exists, find the second, read the transcript line and the storyboard frame there, and tag the cause: new fact, visual payoff, confusing line, joke, or end of an act.

**Retention data you can and cannot get.** YouTube Studio's graph (owner only): flat means watching start to finish, gradual decline is normal, spikes mean watched, re-watched or shared, dips mean left or skipped; key moments (intro, top moments, spikes, dips) need at least 60 s and 100 views; segment counts can exceed total views because of re-watching `[O MV30✓]`. For other people's videos only the public "Most replayed" heatmap exists (since 2022, desktop and mobile); conflicting reports say it needs "tens of thousands" or 50K views; Shorts do not get it `[P MV31~]`. It shows relative replay, so you can compare shape within a video, never absolute retention between videos `[A]`. Wu et al. normalise engagement against videos of the same length `att V23`; length alone explained over 58% of variance in average watched share (`att` platforms principle 2).
*For us:* use the heatmap only to find 1-3 spikes and the dip pattern of a video. Do not infer "this video retained 60%". The spike may also be a chapter jump, a timestamped comment link, or a sponsor skip.

**Chapters.** Creator-written chapter titles are free, timed, and a creator's own account of structure (YouTube treats them as navigation). Evidence on chapter effects on retention is vendor or creator claims only `[P att V30~]`.
*For us:* use chapters as the video's self-declared act list: count them, average length, and check whether the titles are questions, labels or promises. Compare with TextTiling.

**Structure coding.** Muñoz Morcillo et al.'s dramatic-means codebook (eye-catcher, in medias res, suspense, open or conclusive ending, final taste) `MV02`; Kulgemeyer's explaining categories `MV07/MV09`; Mayer-based features in Shoufan `MV05`. No study I found codes the question-then-answer ladder of an explainer in a way that is tied to a learning or retention outcome.
*For us:* code each video with a small fixed sheet: first 7 s (what is shown), first question and when (time), number of loops opened and paid, re-hook times, the peak, how it ends (conclusive / open / call-to-action), person, number of chapters. Use the 30 s mark and the midpoint as fixed checkpoints.

### Area 5: Inference traps

**Rich get richer; popularity is path-dependent.** In Salganik et al.'s artificial market (14,341 participants), social influence increased inequality and unpredictability; the best songs rarely did badly and the worst rarely did well, but anything in between could happen `[D 2006 MV26~]`.
*For us:* the top video of a topic is partly luck and early momentum. Take the top and the median performer of the same period and format; ask what both share.

**Survivorship and selection.** Top results are what the ranking surfaced (Allgaier found fewer than half of 200 climate videos matched scientific consensus, so the top of a search is not a quality sample) `[D 2019 MV25~]`. A study of "popular" channels (Muñoz Morcillo, Welbourne) includes only survivors.
*For us:* include the quiet videos of a topic (good explainer, low views) from the same search; note when a top video is ranked by search relevance rather than by quality.

**Confounding by channel and topic demand.** `MV03`, `MV08`, and the thumbnail study (soap pump 0.27x vs CPU 6.5x for the same channel) show that topic demand and channel dominate. 
*For us:* record the channel's median views, the video's age, and the ratio. Describe a "hit" only against its channel (outlier ratio of 2x or more with age over two weeks); label topic demand separately (search volume, news hook).

**Reverse causality.** Likes and comments follow views; hosts who are popular get more engagement (`MV03`); pace and "energy" may follow a bigger budget (`MV01`).
*For us:* never write "more X causes more views". Write "videos with X had more views, in a sample of n".

**Small samples.** Replications failed (`MV06`) and effects flipped across topics (likes: not significant in mechanics, r = .37 in quantum) (`MV07`, `MV08`).
*For us:* ten videos is a case study. Report counts, not percentages, below n = 20; mark everything as a hypothesis for a test (our own Test & Compare and retention curves are the experiment).

**Auto-caption errors.** Parton (2016) judged auto-captions too inaccurate to serve as the only captions for courses `[D 2016 MV38~]`; a 2017 study found comprehension suffered when viewers relied on high-error captions `[D 2017 MV39~]`. Error rates differ by dialect and race (Tatman & Kasten 2017) and an earlier gender difference did not replicate `[D 2017 MV35~, MV36~]`. Whisper-class models emit punctuation and casing, can loop, skip first or last words of a segment, or hallucinate text on long audio; the authors say long-form decoding needs more research `[D 2022 MV37✓]`. The punctuation that ASR does emit is model-guessed, not the speaker's. YouTube publishes no official accuracy figures (reported secondhand `~`).
*For us:* use caption text for counts of words, word classes, repeats and timing; do not quote it, and do not trust sentence boundaries. For per-sentence measures, say "punctuation is the model's" and use medians over many sentences.

---

## 3) The measurement sheet

`A` = scriptable from captions/metadata; `J` = needs a reader's judgment; `A/J` = script proposes, reader checks. Evidence strength: **S** = measured in at least one real study of videos or talks; **W** = plausible, no direct study; **C** = codebook adopted from a study.

| Feature | How to measure | Mode | Evidence | How to interpret | Known traps |
|---|---|---|---|---|---|
| Views, age, channel median, outlier ratio | metadata (views, upload date, channel's last 30 uploads older than 2 weeks); ratio = views / median | A | S (`MV03`, `MV08`, thumbnail study) | A hit is relative to its channel; compare top 6 vs bottom 6 of the same channel | topic demand; views per day biased for new videos; members-only uploads skew medians |
| Format and presenter continuity | read channel page and 5 videos: animation / vlog / talk; same voice across uploads? | J | S (`MV01`, `MV03`) | Compare only same-format videos; continuity is a channel feature | one coder; single-format channels cannot test style |
| Length | metadata | A | S (n.s. with views in `MV01`, `MV03`) | Only relative to the same topic's set; shorter rarely mattered in those studies | confounded with format; retention depends on length (`att V23`) |
| Words per minute (whole video) | caption word count / duration | A | S (`MV01`) | Position against field mean about 153-169; not a target | includes silence; intro music; non-speech; auto-caption word counts are reliable, words are not |
| Active wpm and pause profile | word timestamps (json3 / VTT with word timing): words per second after removing gaps > 0.7 s; gap-length histogram | A | W | Pause rate shows breathing room and act boundaries; compare to our own voice timing | rolling auto-caption duplicates need cleaning; timing precision about 0.1 s |
| First-person, second-person ("you"), "we" rates per 1,000 words | regex on caption tokens | A | S (`MV15`, `MV18`) | High "you" = address to the viewer; "I" linked to views in TED | talking-head vs animation differ; transcript includes quoted speech |
| Affect and sentiment of the narration | LIWC-like or VADER on caption text | A | S (`MV15`, `MV41`) | Tone profile only | lexicon models misread irony, jargon; do not equate with quality |
| Analytic vs narrative register | share of long words, prepositions, nouns vs verbs and pronouns (POS tagger) | A/J | S (`MV15`, `MV18`) | More analytic language went with fewer views in TED; animations more analytic than talks | needs POS tagging on unpunctuated text; noisy |
| Lexical density and variety | content-word share; types / tokens per 1,000 words | A | W (`hv §1.1`) | Compare with other transcripts only | length-dependent; speech baselines differ from writing |
| Concreteness of nouns | mean concreteness rating of nouns per Brysbaert et al. norms | A | W (norms exist, `MV40`; no video-outcome study found) | Concrete first, abstract after is the teaching pattern | many terms missing from norms; domain words |
| Question rate and placement | count "?" if punctuation is real; else count wh- word openers + rising-pause heuristics; list timestamps of the first three questions | A/J | W | First question by 30 s; whether answered and how fast | auto-captions have no "?"; "what" as a relative pronoun |
| Mean sentence length, SD, share short / long | tells.py logic on punctuated transcripts only | A (punctuated) | W | See tells.py thresholds for our own scripts; for others, compare medians | invalid on raw auto-captions; punctuation restoration invents boundaries |
| Repeats and stock phrases | n-gram counts (3-6 words) within and across the channel's videos | A | W | Habit phrases show a channel's voice or a template | caption duplicates |
| Hook (first 7 s and first 30 s) | transcript of 0:00-0:30 + frame at 0, 3, 7 s | J | C (`MV02`) | Does the picture show the promise? what question is open by 30 s? | thumbnail/title promise must be read first |
| Dramatic means coding | eye-catcher / in medias res / suspense / open vs conclusive ending / final taste | J | C (`MV02`) | Compare frequencies with the published base rate | published percentages may differ between preprint and journal |
| Narrative person and plot points | first/third person; count of turning points | J | C (`MV02`) | Genre description, not effect | subjective |
| Explaining-quality categories | Kulgemeyer's 31 (short version: summary, misconception named, term glossed, example linked) | J | S (`MV07`, `MV08`, `MV09`) | Ordinal score per video; one coder | does not capture feeling or visuals |
| Metaphors carrying the explanation | list "like / as / imagine" lines; literal sentence within two beats? break point stated? | J | W (MIPVU is the formal method, `MV44`) | The teaching law's test, applied to others | MIPVU full coding is slow; use only for the key 1-3 images |
| Misconception named and corrected | search transcript for "you might think / most people / actually / myth"; reader confirms | A/J | S (`MV11`, `MV10`) | Present = high effort per Muller; may lower perceived clarity | phrase search misses paraphrase |
| Segment map | TextTiling on 30-s windows; creator chapters; reader's act list | A/J | W (`MV42`) | Where topics shift; how long each act runs | boundaries are rough; chapters are creator-marketing too |
| Shot / cut count and median shot length | cut detector on frames (TransNet V2 or storyboard diffs) | A | S (`att N27`) | Cuts per minute; in pixel art, also count "events" | storyboard frames are sparse (low rate); animation hides motion inside shots |
| Visual transitions near spikes | frame at each heatmap spike +/- 2 s | J | S (`att V02`) | Tag cause: reveal, number, joke, confusing line | spike may be a chapter jump or a linked timestamp |
| Public heatmap shape | extract peaks of "Most replayed" (if present) and their timestamps | A/J | O/P (`MV30`, `MV31`) | Shape and spike positions within one video | relative not absolute; threshold unknown; yt-dlp field not verified by me (`~`) |
| Chapters count, mean length, title type | metadata | A | W | Self-declared structure | creator may add chapters after the fact |
| Comment sample: top and newest, with sort named | yt-dlp `comment_sort`, `max_comments`; or Data API `order` | A | O (`MV33`, `MV34`) | A sample of expressed reactions | sorting not published; truncation; early bias |
| Content-related comment share | regex for timestamps, terms, "I didn't understand", "why/how"; then reader samples 50 | A/J | S (`MV07`, `MV08`) | Correlated with explaining quality in two studies | counts vs share; bots, spam, sponsors |
| Confusion and misconception comments | reader tags 50 comments per video: question / objection / confusion at a time / thanks / joke | J | S (`MV20`) | What to explain better, in viewers' words | do not quote; a few loud commenters |
| Comment sentiment | VADER/LIWC on comments | A | S (`MV18`, `MV19`) | Only against the channel's own baseline | format, host and topic drive it |
| Search-rank position and date of query | record query, rank, date | A | W (`MV25`) | Reproducibility of the sample | personalised and shifting ranking |

---

## 4) Myths

| Myth | What the evidence says | IDs |
|---|---|---|
| "The most-viewed video on a topic is the best explainer." | Views and dislikes did not track explaining quality when subscribers were controlled; likes tracked weakly. | `MV07✓` `MV08✓` |
| "Shorter videos get more views." | No relationship between length and views in two samples (r = -0.03; r = 0.005). | `MV01✓` `MV03✓` |
| "Faster talkers win." | A weak link (r about .2) in one sample; unknown causation and delivery vs production budget. | `MV01✓` |
| "Professional production beats amateur." | User-generated channels were more popular; editing-feature count was negligible. | `MV01✓` `MV03✓` |
| "A high like ratio means viewers learned." | Misconception videos were liked and rated clear, and taught less. | `MV10✓` |
| "More comments means better engagement with the content." | Total comments follow views; only content-related comments tracked explaining quality. | `MV07✓` `MV08✓` |
| "Sentiment of comments scores the video." | It varies with format (animation neutral) and presenter gender. | `MV19~` `MV18✓` |
| "Flesch grade tells us if the script is easy to hear." | Built for print; validity on speech not established. | `MV49~` `[A]` |
| "Auto-captions are fine for reading sentence structure." | They have no punctuation reliability; error rates vary by speaker group. | `MV35~` `MV37✓` |
| "The 'Most replayed' bump is the best moment." | A spike can be re-watching because it was unclear; YouTube's own text says both. | `MV30✓` |
| "A feature list from a few top videos is what works." | A 105-video feature model did not replicate; the sample was topic-bound. | `MV05~` `MV06~` |
| "The top of the search page is a fair sample." | Rankings reflect momentum and platform value models, and can surface weak content. | `MV25~` `MV26~` |

---

## 5) Open questions

1. Does the public "Most replayed" data expose a machine-readable curve to tools, and how is it scaled? I did not confirm the yt-dlp field, and YouTube does not document the graph's calculation.
2. No study I found tested whether transcript features (question rate, pronouns, concreteness, pause rate) predict retention or learning in 6-10 minute animated explainers. All outcomes were views, ratings or comments.
3. How much does auto-caption punctuation restoration change per-sentence measures against manual punctuation? Needs a small test on 5 videos with hand-punctuated transcripts.
4. Which transcript source is allowed and practical: creator captions when present, YouTube auto-captions, or re-transcription from audio? Check YouTube's terms and the owner's policy before bulk work; I did not review the terms.
5. Is there a reliable way to measure "picture before word" in others' videos from storyboard frames (sparse sampling)? Probably only by hand at spikes.
6. Does Kulgemeyer's 31-category score generalise beyond physics? Only physics topics were tested.
7. How should "outlier ratio" be defined for channels that change format? No study; our thumbnail study uses the median of uploads older than two weeks.

---

## 6) Sources

| ID | Citation | URL | Mark | Note |
|---|---|---|---|---|
| MV01 | Welbourne, D.J., Grant, W.J. (2016). Science communication on YouTube: factors that affect channel and video popularity. *Public Understanding of Science* 25(6):706-718 | https://openresearch-repository.anu.edu.au/items/2ad42d3f-aea2-491a-bbc5-b4fe620eb35b | ✓ | full text read via local PDF conversion; 390 videos, 39 channels |
| MV02 | Muñoz Morcillo, J., Czurda, K., Robertson-von Trotha, C.Y. (2016). Typologies of the popular science web video. *JCOM* 15(04):A02 (preprint arXiv 1506.06149) | https://jcom.sissa.it/archive/15/04/JCOM_1504_2016_A02 ; https://arxiv.org/abs/1506.06149 | ✓ preprint; ✓a JCOM | JCOM 190/95, preprint 200/100; percentages from preprint |
| MV03 | Velho, R.M., Mendes, A.M.F., Azevedo, C.L.N. (2020). Communicating science with YouTube videos: how nine factors relate to and affect video views. *Front. Commun.* 5:567606 | https://www.frontiersin.org/journals/communication/articles/10.3389/fcomm.2020.567606/full | ✓ | 441 videos; internal inconsistencies noted |
| MV04 | Shoufan, A. (2019). What motivates university students to like or dislike an educational online video? A sentimental framework. *Computers & Education* 134:132-144 | https://khazna.ku.ac.ae/en/publications/what-motivates-university-students-to-like-or-dislike-an-educatio/ | ✓a | catalogue abstract |
| MV05 | Shoufan, A. (2019). Estimating the cognitive value of YouTube's educational videos: a learning analytics approach. *Computers in Human Behavior* 92 | https://khazna.ku.ac.ae/en/publications/estimating-the-cognitive-value-of-youtubes-educational-videos-a-l/ | ~ | numbers via search summary |
| MV06 | Mulders, M., Wendt, J. (2022). replication of Shoufan's model (CSEDU 2022, "Beyond Viewing Counts, Likes & Co") | https://www.scitepress.org/Papers/2022/110328/ | ~ | reported in search summary; PDF unreadable to the fetch tool |
| MV07 | Kulgemeyer, C., Peters, C.H. (2016). Exploring the explaining quality of physics online explanatory videos. *Eur. J. Phys.* 37, 065705 | https://iopscience.iop.org/article/10.1088/0143-0807/37/6/065705 | ✓ (teach E09) | opened in the teaching brief |
| MV08 | Bitzenbauer, P. et al. (2022). Exploring the relationship between surface features and explaining quality of YouTube explanatory videos. arXiv 2207.05872 | https://ar5iv.labs.arxiv.org/html/2207.05872 | ✓ | 60 videos; table of r values |
| MV09 | Kulgemeyer, C. (2020). A framework of effective science explanation videos informed by criteria for instructional explanations. *Res. Sci. Educ.* 50:2441-2462 | https://link.springer.com/10.1007/s11165-018-9787-7 | ~ | design seen; effects not read (teach E10) |
| MV10 | Kulgemeyer, C., Wittwer, J. (2022). Misconceptions in physics explainer videos and the illusion of understanding. *IJSME* | https://www.ncbi.nlm.nih.gov/pmc/articles/PMC8932681/ | ✓ (teach E11) | from teaching brief |
| MV11 | Muller, D.A., Bewes, J., Sharma, M.D., Reimann, P. (2008). Saying the wrong thing. *JCAL* 24:144-155 | https://doi.org/10.1111/j.1365-2729.2007.00248.x | ✓a (teach M48) | from teaching brief |
| MV12 | Bucher, H.-J., Niemann, P. (2012). Visualizing science: the reception of PowerPoint presentations. *Visual Communication* 11(3) | https://www.bohrium.com/paper-details/visualizing-science-the-reception-of-powerpoint-presentations/813291477386919937-5707 | ~ | abstract-level only; about reception, not popularity |
| MV13 | Guo, Kim, Rubin (2014), edX MOOC video production | see att V01 | ✓ (att) | cross-reference |
| MV14 | Kim et al. (2014), in-video dropouts and interaction peaks | see att V02 | ✓ (att) | cross-reference |
| MV15 | MacKrill, K., Silvester, C., Pennebaker, J.W., Petrie, K.J. (2021). Language of TED talks and viewer ratings. *JASIST* 72(8):1028-1038 | https://ideas.repec.org/a/bla/jinfst/v72y2021i8p1028-1038.html | ✓a | 1,866 transcripts, LIWC |
| MV16 | Tanveer, M.I. et al. (2019). Predicting TED talk ratings from language and prosody. arXiv 1906.03940 | https://arxiv.org/abs/1906.03940 | ✓a | AUC 0.83; features not read |
| MV17 | Tsou, A., Thelwall, M., Mongeon, P., Sugimoto, C.R. (2014). A community of curious souls: commenting on TED talks videos. *PLoS ONE* 9(4):e93609 | https://pmc.ncbi.nlm.nih.gov/articles/PMC3981706 | ~ | page blocked; 72% vs 57% from a secondary report |
| MV18 | Motnikar, L. (2019). Comment sentiment associations with linguistic features of educational video content. Information Society 2019 | https://is.ijs.si/wp-content/uploads/2019/10/10-Motnikar-Comment-sentiment-associations-with-linguistic-features-of-educational-video-content.pdf | ✓ | full text read via local conversion |
| MV19 | Veletsianos, G., Kimmons, R., Larsen, R., Dousay, T.A., Lowenthal, P.R. (2018). Public comment sentiment on educational videos. *PLoS ONE* 13(6):e0197331 | https://doi.org/10.1371/journal.pone.0197331 | ~ | via search results and press |
| MV20 | Dubovi, I., Tabak, I. (2020). An empirical analysis of knowledge co-construction in YouTube comments. *Computers & Education* 156:103939 | https://cris.bgu.ac.il/en/publications/an-empirical-analysis-of-knowledge-co-construction-in-youtube-com-2/ | ✓a | 1,530 comments |
| MV21 | Dubovi, I., Tabak, I. (2021). Interactions between emotional and cognitive engagement with science on YouTube. *Public Underst. Sci.* 30(6) | https://pmc.ncbi.nlm.nih.gov/articles/PMC8314998 | ~ | via search summary |
| MV22 | Amarasekara, I., Grant, W.J. (2019). Exploring the YouTube science communication gender gap: a sentiment analysis. *Public Underst. Sci.* 28(1):68-84 | https://researchportalplus.anu.edu.au/en/publications/exploring-the-youtube-science-communication-gender-gap-a-sentimen/ | ✓a | 450 videos, 23,005 comments hand-coded |
| MV23 | Siersdorfer, S., Chelaru, S., Nejdl, W., San Pedro, J. (2010). How useful are your comments? *WWW '10* | https://archives.iw3c2.org/www2010/proceedings/www/p891.pdf | ✓ (partial text) | 6M comments, 67,000 videos; first 500 comments each |
| MV24 | Thelwall, M., Sud, P., Vis, F. (2012). Commenting on YouTube videos. *JASIST* 63(3):616-629 | https://ideas.repec.org/a/bla/jamist/v63y2012i3p616-629.html | ~ | abstract-level |
| MV25 | Allgaier, J. (2019). Science and environmental communication on YouTube. *Front. Commun.* 4:36 | https://www.frontiersin.org/journals/communication/articles/10.3389/fcomm.2019.00036/text | ~ | via search results and press |
| MV26 | Salganik, M.J., Dodds, P.S., Watts, D.J. (2006). Experimental study of inequality and unpredictability in an artificial cultural market. *Science* 311:854-856 | https://www.cs.toronto.edu/~bor/303s19/docs/salganik_dodds_watts.pdf | ~ | via search summary |
| MV27 | Boyd, Blackburn, Pennebaker (2020), the narrative arc | see att C22 | (att) | cross-reference |
| MV28 | Berger, Milkman (2012), what makes online content viral | see att C25 | (att) | cross-reference |
| MV29 | Cutting et al. (2010, 2011), shot length | see att N27, N28 | (att) | cross-reference |
| MV30 | YouTube Help: Measure key moments for audience retention | https://support.google.com/youtube/answer/9314415 | ✓ (O) | spikes, dips, thresholds (60 s, 100 views) |
| MV31 | Coverage of the public "Most replayed" feature (Digit; Business Today; vidIQ) | https://www.businesstoday.in/amp/technology/news/story/youtube-gets-a-most-replayed-feature-that-marks-out-most-popular-parts-of-videos-334363-2022-05-20 | ~ (P) | thresholds conflict across sources |
| MV32 | YouTube Help: Choose comment settings (Top comments vs Newest first) | https://support.google.com/youtube/answer/9482556 | ~ | summarised by search |
| MV33 | YouTube Data API: commentThreads.list | https://developers.google.com/youtube/v3/docs/commentThreads/list | ✓ (O) | order = time or relevance; 1 unit; max 100 |
| MV34 | yt-dlp README (subtitle and extractor options) | https://github.com/yt-dlp/yt-dlp | ✓ (partial) | `--write-auto-subs`, `--sub-format`, `comment_sort`, `max_comments`; heatmap field not seen |
| MV35 | Tatman, R. (2017). Gender and dialect bias in YouTube's automatic captions. *EthNLP* | https://aclanthology.org/W17-1606.pdf | ~ | via search |
| MV36 | Tatman, R., Kasten, C. (2017). Effects of talker dialect, gender and race on accuracy of Bing Speech and YouTube automatic captions. *Interspeech* | https://www.isca-archive.org/interspeech_2017/tatman17_interspeech.html | ~ | gender effect did not replicate |
| MV37 | Radford, A. et al. (2022). Robust speech recognition via large-scale weak supervision (Whisper). arXiv 2212.04356 | https://ar5iv.labs.arxiv.org/html/2212.04356 | ✓ (first 100k chars) | punctuation, normaliser, failure modes |
| MV38 | Parton, B.S. (2016). Video captions for online courses: do YouTube's auto-generated captions meet deaf students' needs? *J. Open, Flexible and Distance Learning* | https://doaj.org/article/73f1567130d54791890aa676bbaabc68 | ~ | via search |
| MV39 | Study of comprehension with high-error YouTube auto-captions, *Online Learning* (2017; authors not retrieved) | https://doaj.org/article/c9426556b37f4724a90db27902a39b0d | ~ | via search |
| MV40 | Brysbaert, M., Warriner, A.B., Kuperman, V. (2014). Concreteness ratings for 40 thousand generally known English word lemmas. *Behav. Res. Methods* 46(3):904-911 | https://doi.org/10.3758/s13428-013-0403-5 | ~ | norms for about 37,000 words |
| MV41 | Hutto, C.J., Gilbert, E. (2014). VADER. *ICWSM-14* | https://ojs.aaai.org/index.php/icwsm/article/view/14550 | ~ | rule-based sentiment; tuned for social media |
| MV42 | Hearst, M.A. (1997). TextTiling. *Computational Linguistics* 23(1):33-64 | https://aclanthology.org/J97-1003/ | ~ | topic segmentation by lexical overlap |
| MV43 | Mann, W.C., Thompson, S.A. (1988). Rhetorical structure theory. *Text* 8(3):243-281 | https://doi.org/10.1515/text.1.1988.8.3.243 | ~ | bibliographic confirmation only |
| MV44 | Steen, G.J. et al. (2010). *A Method for Linguistic Metaphor Identification: From MIP to MIPVU.* Benjamins | https://doi.org/10.1075/celcr.14 | ~ | agreement figures not retrieved |
| MV45 | Pragglejaz Group (2007). MIP: a method for identifying metaphorically used words in discourse. *Metaphor and Symbol* 22(1):1-39 | https://doi.org/10.1080/10926480709336752 | ~ | cited via secondary pages |
| MV46 | Souček, T., Lokoč, J. (2020). TransNet V2: shot transition detection. arXiv 2008.04838 | https://arxiv.org/abs/2008.04838 | ~ | open code and weights |
| MV47 | Tauroza, S., Allison, D. (1990). Speech rates in British English. *Applied Linguistics* 11(1):90-105 | https://doi.org/10.1093/applin/11.1.90 | ~ | figures not read |
| MV48 | Halliday (1985), Biber (1988): lexical density, involved vs informational register | see hv §1.1, §1.3 | (hv) | cross-reference |
| MV49 | Expression of Concern on a study of readability in 381,609 political speeches | https://www.ncbi.nlm.nih.gov/pmc/articles/PMC9662719/ | ~ | existence seen in search; page blocked; reason not read |
| MV50 | Wu, Rizoiu, Xie (2018), relative engagement; Park, Naaman, Berger (2016) | see att V23, V24 | (att) | cross-reference |
| MV52 | Brame, C. (2016). Effective educational videos. *CBE-LSE* 15(4):es6 | see att V28 | ~ (att) | cross-reference |

---

### Appendix: which of tells.py's measures transfer to others' transcripts

`skills/human-voice/scripts/tells.py` measures our own scripts, which have real punctuation and {pause} marks. Auto-captions have neither.

| tells.py measure | Needs punctuation? | Transfers to auto-captions? |
|---|---|---|
| words and estimated minutes | no | yes (use caption timing for true minutes) |
| mean sentence length, sd/mean, share <= 3 words, share >= 16 words, runs of <= 5-word sentences, "So" openers, same-word openers | yes | no on raw captions; yes on creator-written captions or punctuation-restored text (then say so, and use medians) |
| questions per minute; answered in the next sentence | yes ("?") | no on raw captions; approximate with wh- openers and the pause after them (word timestamps) |
| pause-based "answered question" test | uses {pause} marks | replace with the gap before the next word (word timing) |
| rule habits ("not X, Y", naming stamps, commands to the viewer, announcements, reveal openers, hedge tails, parallel two-beat zingers) | mostly sentence-bound | partly: phrase-level regexes ("that's called", "let's", "here's the thing") work on words; sentence-shape rules do not |
| ALWAYS list (phrases heard as AI) | no | yes (phrase match) |
| lexical lists (lint_script banned words, teaching phrases: IOUs, vagueness, vague verbs) | no | yes (word match), with caption errors in mind |
| repeats (same sentence twice; across channel) | sentence match | use n-gram repeats instead |
| per-act rates | needs beat or act markers | use chapters or TextTiling segments |

New measures to add for others (scriptable): wpm and active wpm, gap histogram, pronoun and affect rates, lexical density, concreteness mean, n-gram repeats, first-question time (via wh- opener), number and length of chapters.
