# Attention during viewing: platform research (YouTube first, then short-form)

Research for a skill guiding 6-8 minute narrated, animated (pixel-art) explainer documentaries. Scope: what happens *after the click*: when and why viewers stay or leave. Packaging (titles, thumbnails, CTR) is covered elsewhere in the repo and is skipped here except where it causes in-video dropout.

Tag key: `[type year Vnn✓]`. Type: **O** official platform statement, **D** data-backed study, **P** practitioner consensus, **A** anecdote. `✓` = I opened the source and confirmed the number in the text; `✓s` = opened, but it is a secondary report of the primary; `~` = seen only in search snippets or secondary summaries, not confirmed. Compiled 2026-11-06.

---

## 1) Top 12 principles, ranked

Ranked by strength of evidence × how much they should change what we make.

1. **Most of the loss happens at the very start, and a lot of it is a mismatch between the promise and what the viewer sees.** In 862 edX videos, 55.2% of sessions dropped out before the end, and about two-thirds of those (36.6 points) left within the first 3% of the video's length. YouTube's own "intro" metric is the share still watching at 30 s, and its fix for a weak intro is "make your thumbnail and title better match the content." `[D 2014 V02✓] [O 2025 V04✓]` *For us:* the first 20-30 s must show the thing the title and thumbnail promised, as a picture, right away. No logo sting, no "in this video", no context before the question.

2. **Judge retention against videos of the same length, never against an absolute target.** Length alone explains more than 58% of the variance in average percentage watched across 5.3M YouTube videos. YouTube's "typical retention" compares a video with your last 10 videos of similar length. `[D 2018 V23✓] [O 2025 V04✓]` *For us:* there is no universal "good" percentage. Track each film against the channel's own 6-8 min films. Vendor numbers like "50% is good" are noise.

3. **Every minute costs retention, so every minute has to earn its place. 6-8 min is inside the zone that works.** In edX data (6.9M sessions), median engagement time was capped at about 6 minutes whatever the video's length. Students often watched less than half of videos longer than 9 minutes. Dropout rises with the log of length: a predicted 53% for a 5-minute video and 71% for a 20-minute one. `[D 2014 V01✓] [D 2014 V02✓]` *For us:* cut anything that doesn't move the story. A 7-minute film that should be 6 loses viewers in the extra minute. The ~6-minute figure comes from learners who had to watch, so treat it as a ceiling, not a target.

4. **Not all watch time counts: YouTube asks viewers whether the time was worth it.** YouTube surveys viewers ("rate the video from one to five stars"). It counts only 4-5 star time as "valued watchtime" and trains a model to predict that rating for everyone. Todd Beaupré (2026): "We don't want to just assume that all time is valuable," for example viewers who wait for a payoff that never comes. `[O 2021 V05✓] [O 2026 V06✓s]` *For us:* never stretch a film by withholding the answer. Pay off each curiosity loop and open the next. A viewer who reaches the end feeling cheated is a negative signal even if the watch time looks good.

5. **Energy beats slowness: brisk, enthusiastic narration held people longer.** Within each length bucket, engagement rose by up to 2x with speaking rate (range 48-254 wpm, mean 156). Mid-pace speakers (145-165 wpm) were the least engaging, and the authors put that down to their low energy. edX editors cut "umm"s and pauses. Speaking rate is "merely a surface feature that correlates with enthusiasm." `[D 2014 V01✓]` *For us:* tight, energetic narration around 150-175 wpm, with dead air edited out. Speeding up a flat read won't help. Deliberate `{pause}`s belong only before reveals.

6. **Continuous motion and drawing on screen beat static slides.** Khan-style tablet drawing held students 1.5-2x as long as slides or screencasts. It also lifted follow-up problem attempts (40% vs 31%). The recommendation: "Introduce motion and continuous visual flow." `[D 2014 V01✓]` *For us:* this is the strongest evidence-based argument for the pixel-space look. Things should be built, drawn and moved while the narrator talks. Avoid held title cards and static infographics.

7. **Visual transitions are where viewers act. Don't pull information off screen before it can be read.** 61% of interaction peaks (rewatch/play spikes) sat at a visual transition. 23% of peaks were viewers going back to content that "disappears shortly after", which the authors read as a pacing problem: "Avoid abrupt visual transitions." `[D 2014 V02✓]` *For us:* hold any number, label or map on screen long enough to read twice, at 1.5x playback too. A spike right before a cut means the cut came too early.

8. **Put the strongest material early, and keep the back half from feeling like it's winding down.** YouTube: if your "top moments" come late, "introduce that content earlier." The MrBeast memo puts "the most exciting and interesting content that is also very simple" in minutes 3-6. It admits weaker content drifts to the back half, and says don't "signal the end of the video." `[O 2025 V04✓] [P 2024 V21✓]` *For us:* a 6-8 min film should have its best set piece by the midpoint and a second one near the end. Never narrate "finally" or "to wrap up". End crisply on the payoff.

9. **Re-engage on a rhythm: each payoff should open the next question.** The MrBeast memo: "It's important to re-engage the viewer around this time because they could get bored." Creators agree widely that flat pacing with no re-hooks gives a steady slide. Evidence is practitioner-level only. `[P 2024 V21✓] [P 2025 V32~]` *For us:* roughly every 45-90 s, a new question, a reveal or a change of scene or scale. These are beats in the shot list, not decoration.

10. **On the TV, the audio carries the film.** TV is now the #1 place Americans watch YouTube, at over 1 billion hours a day on TV screens. YouTube was 12.4% of all US TV viewing in April 2025. On YouTube-on-TV, eyes are on the screen only about 52% of the time someone is in the room, and only about 26% of playback for creator content. Most people (78% in one 2024 EMEA survey) use a second screen while watching TV. `[O 2025 V07✓s] [D 2025 V08✓] [D 2025 V09✓s] [D 2024 V26~]` *For us:* narration has to tell the story without the picture, and the picture has to reward the eyes when they come back. Don't hide key facts in small on-screen text. Make numbers big. 4K pixel art suits large screens.

11. **Spikes mean rewatches and shares. Dips mean skips. Both can be designed for.** YouTube: "Spikes are moments in your video that were re-watched or shared"; dips "were either skipped" or where viewers left. In MOOCs, 39% of peaks were replays of a key verbal explanation, and peaks were taller where a visual transition sat nearby. `[O 2025 V03✓] [D 2014 V02✓]` *For us:* build one or two "pause-worthy" frames per film (a dense, delightful pixel tableau, a striking comparison). Read every dip as "this segment told them nothing new."

12. **"Attention spans are collapsing" is overclaimed. Don't dumb films down or over-cut them because of it.** The 8-second/goldfish stat has no source. Gloria Mark's 47 s measures how long office workers stay on one screen before switching, not how long they will watch a film. Short-form use is associated with poorer attention (r = -.38 across 71 studies), but the studies are mostly cross-sectional. Meanwhile long-form watch time on TVs keeps rising. `[D 2025 V15✓] [D 2023 V17✓] [A 2017 V18~]` *For us:* the bar is "never boring," not "never longer than a few seconds per idea." People will watch 7 minutes if every minute delivers.

---

## 2) Detailed findings

### 2.1 Large-sample educational video studies (the hardest data on in-video attention)

**Guo, Kim & Rubin 2014, "How video production affects student engagement" (L@S '14)** `[D 2014 V01✓]`. 6.9M video-watching sessions, 4 edX courses, Fall 2012. Engagement is measured as session length plus whether the student attempted the follow-up problem. Sessions under 5 s were filtered out as autoplay.
- *Length was "by far the most significant indicator of engagement."* "Median engagement time is at most 6 minutes, regardless of total video length." Students "often make it less than halfway through videos longer than 9 minutes." For 0-3 min videos, 75% of sessions lasted over three-quarters of the video.
- *Problem attempts fall with length.* Across five length buckets: 56%, 48%, 43%, 41%, 31%. So longer videos hurt the next action as well as watch time.
- *Talking head mixed with slides* beats slides alone. *Informal setting* (instructor at a desk, eye contact) beats a high-budget studio.
- *Khan-style tutorials:* 1.5-2x engagement and a 40% vs 31% problem-attempt rate. The paper cites prior work that "the natural motion of human handwriting can be more engaging than static computer-rendered fonts."
- *Speaking rate:* 48-254 wpm (mean 156, sd 31). Engagement rose with rate (up to 2x). For 6-12 min videos it dipped in the middle bucket (145-165 wpm), and the authors watched the videos and found those speakers "the least energetic". The fastest videos (254 wpm) were still understandable "since the same information was also presented visually."
- *Playback speed:* only 76% of sessions were at 1x, so about a quarter of learners sped up.
- *Caveat in the paper:* session length "cannot capture whether a watcher is actively paying attention... or just playing it in the background." These viewers were enrolled learners, not people browsing YouTube, so YouTube early-drop is probably steeper.
- *For a 6-8 min explainer, this means:* we sit just above the 6-minute median ceiling, so the film must earn that last 1-2 minutes. Constant drawing and motion plus energetic narration are the two production choices with the clearest evidence behind them.

**Kim, Guo, Seaton, Mitros, Gajos & Miller 2014, "Understanding in-video dropouts and interaction peaks" (L@S '14)** `[D 2014 V02✓]`. Second-by-second logs, 862 videos, 4 edX MOOCs. Peak analysis on 80 videos.
- *Dropout:* 55.2% (sd 14.7) of sessions left before the end. 36.6 percentage points of those left within the first 3% of the video's length, which leaves 18.6 points spread across the rest. Caveat: edX autoplayed, which inflates very early exits. The authors also blame "misleading video titles," and cite YouTube's tip that leaving before 5-10 s suggests the title doesn't represent the content.
- *Length model:* dropout ≈ linear in log(length), adj. R² = 0.55. Predicted dropout is 53% for a 5-min video (35 points in the first 3%) and 71% for 20 min (47 points). Using the same model (my interpolation, not the paper's): about 57% at 7 min and 59% at 8 min.
- *Re-watchers* drop out more (78.6% vs 48.6%) because they hunt for a specific part. *Tutorials* (61.3%) drop out more than lectures (54.1%).
- *Peaks:* 61% coincide with a visual transition. Types: beginning of new material 25%, returning to content that disappeared too quickly 23%, a tutorial step 7%, replaying a segment 6%, re-hearing a non-visual explanation 39% ("introducing an important concept... or making a joke"). Peaks next to visual transitions were significantly taller.
- *Design advice:* "Avoid abrupt visual transitions." Type 1 peaks mark natural chapter points.
- *For a 6-8 min explainer, this means:* the early cliff is the main battle. Spikes in our own graphs will mostly fall at scene changes: either good (a fresh scene viewers return to) or bad (we cut away from a data graphic too soon).

**Brame 2016, CBE-Life Sciences Education** `[D 2016 V28~]`. A synthesis built on cognitive load theory: *signaling* (cue key ideas visually), *segmenting* (short chunks), *weeding* (strip extraneous music, backgrounds and animation flourishes), plus conversational style. The length guidance comes from Guo. *For us:* weeding is the warning for pixel art. Ambient world animation must not compete with the element the narrator is explaining. Keep background motion low-contrast when a data element is on screen.

### 2.2 Large-sample YouTube studies

**Wu, Rizoiu & Xie 2018, "Beyond Views" (ICWSM)** `[D 2018 V23✓]`. 5.3M YouTube videos (2016).
- Duration "alone explains more than 58% of the variance of watch percentage." Watch time rises roughly linearly with duration on a log-log scale, and the variance widens with length.
- They propose *relative engagement*: rank of watch percentage within videos of the same duration. It is "stable over time," unlike views, which follow promotion. It correlates with quality markers in Music and News.
- Average watch percentage is predictable before upload from context, topic and channel features (R² = 0.77).
- *For us:* (a) compare like with like by length; (b) retention depends on the film itself, not on luck, so it is a real craft signal; (c) topic choice moves engagement, so pick topics viewers want to *finish*, not just click.

**Park, Naaman & Berger 2016, "A data-driven study of view duration on YouTube" (ICWSM)** `[D 2016 V24~]`. 1,125 random videos plus 1,814 logged sessions. View duration is positively associated with view count, likes per view, and *negative* sentiment in comments (arousal, not just approval). *For us:* view duration and approval go together. A film can be controversial and still hold people.

### 2.3 What YouTube says it measures during viewing

- **Key moments** (Help) `[O 2025 V03✓]`: *Intro*: "what percentage of your audience still watched your video after the first 30 seconds." *Top moments*: "almost no one dropped off." *Spikes*: "more viewers are watching, rewatching, or sharing." *Dips*: moments "either skipped" or abandoned. Shown only if the video is "at least 60 seconds long and have at least 100 views." "Continuous decline" is not an official label.
- **Content tab tips** (Help) `[O 2025 V04✓]`: AVD "could also be a good indicator of how long your videos should be." Typical retention means "the last 10 of your videos of a similar length." The Help page (as fetched) says a typical intro is about 30 s and that videos keeping ≥50% past it are flagged as above-typical intros. Fixes it gives: match thumbnail/title to content, try different styles in the first 30 s, move late top moments earlier, review dips.
- **Recommendation system post** (Cristos Goodrow, 2021) `[O 2021 V05✓]`: watch time was added in 2012 at the cost of "an immediate 20% drop in views"; "not all watchtime is equal"; valued watch time = 4-5 star survey ratings, extended to everyone by an ML model; likes and shares predict satisfaction, dislikes predict dissatisfaction.
- **Todd Beaupré, Inside YouTube podcast, Creator Insider, 2026-09-01** `[O 2026 V06✓s]`: "No metric on its own is a good indicator of value"; not all time is valuable (the payoff-that-never-comes case); "viewers don't want to be picking up the remote every five to 10 minutes"; "people are watching on television and they want longer videos." Also: subscribers ignore about 90% of uploads in their feed, which is normal.
- *For a 6-8 min explainer, this means:* our Studio review should read four things in order: the intro (30 s) number, dips, spikes, and the film against typical retention. The satisfaction layer is invisible to us, so the proxy is: does the ending pay off the title?

### 2.4 YouTube on TV: lean-back viewing

- **Scale.** Neal Mohan's letters: over 1B hours a day of YouTube on TVs (2024, repeated 2025). In 2025, living-room TVs were "the #1 place for people in the U.S. to watch YouTube content." `[O 2025 V07✓s]` Nielsen Gauge: YouTube had 12.4% of total US TV viewing in April 2025 `[D 2025 V08✓]`, and 13.4% in July 2025 per secondary reports `[D 2025 V08b~]`.
- **What people watch on TV** (TVision panel via TVREV) `[D 2025 V09✓s]`: under 6 min is 16.8% of sessions, 6-20 min 34.3%, 21-60 min 32.5%. Shorts are "watched on mobile". Attention-to-presence (eyes on screen while in the room): creator content 52.1%, studio 57.2%, News & Politics 66.7% (highest). Attention-to-duration across playback: creator 25.8%, studio 34.6%. YouTube attention is polarised: more time than other CTV in both the lowest-attention bucket (26.1% vs 20.5%) and the highest (25.4% vs 23.5%).
- **VAB/TVision "Impression Gap"** (an industry body representing TV networks, so it has a stake against YouTube) `[D 2025 V10~]`: premium streamers had about 14% higher eyes-on-screen than YouTube, and YouTube ranked last on session length among 22 platforms. Treat this as a motivated source.
- **Second screen** `[D 2024 V26~]`: Nexxen/IAB UK EMEA 2024 found 78% use a second screen while watching TV (13% always, 30% often, 35% occasionally).
- *For a 6-8 min explainer, this means:* our length class (6-20 min) is the biggest single TV bucket. The TV viewer is often half-watching, so (1) the narration must tell the full story, (2) reveals need a sound cue (SFX/music sting) that pulls eyes back to the screen, and (3) on-screen text must be readable at TV distance, which 8 px silkscreen at x8 is. A run of autoplayed films helps us, since Beaupré says TV viewers don't want to pick a new video every 5-10 min. End screens and series framing matter on TV.

### 2.5 Short-form attention (TikTok, Reels, Shorts)

- **Meta feed time** (Facebook IQ, 2016) `[D 2016 V11✓]`: people spend 1.7 s with a piece of feed content on mobile vs 2.5 s on desktop. Fors Marsh tests: 0.25 s of exposure gives statistically significant recall of mobile feed content. Sample: 965 video ads, 2,183 ratings, 600+ ads matched to 200+ Nielsen Brand Effect studies. (Ad research, not editorial content.)
- **TikTok Marketing Science** (vendor) `[D 2023 V12~]`: 50% of an ad's impact in the first 2 s and 90% of cumulative ad-recall impact in the first 6 s (2021 "Value of a View" meta-analysis, cited in a 2023 TikTok article). MediaScience lab study for TikTok (n=343): ads on screen ≤6 s still delivered 38% of the recall of ads viewed 20 s+. All TikTok-commissioned and about ads. The common "63% of top ads hook in 3 s" line has no primary source I could find.
- **Swipe timing is bimodal and set by the content** (Dashlet, NSDI 2023) `[D 2023 V13✓]`: 133 MTurk users (15,344 swipes) plus a campus cohort (3,069 swipes). 29% of swipes fall in the first 20% of a video and 42% in the last 20%. Only 6% (campus) fall in the 60-80% band. Per-video swipe distributions varied a lot (one video had 60% of swipes in its first 20%, others had 80% at the very end) but were *stable across separate user groups*. So the video, not the viewer, decides when people leave.
- **Kuaishou industrial practice** `[D 2025 V14~]`: views under 3 s are treated as negative feedback, and analyses of KuaiRand data find most skips in the first 5 s.
- **YouTube Shorts metrics** `[O 2025 V29~]`: since 2025-03-31 a Shorts "view" counts every start or replay with no minimum. The old metric survives as "engaged views," which still drives monetisation. Studio shows "viewed vs swiped away"; YouTube publishes no official benchmark.
- *For a 6-8 min explainer, this means:* Shorts and TikToks cut from a film need the subject on screen in the first 1-2 s. Exits happen right after the start and right at the end, so a teaser should end on a sharp unresolved question pointing to the film. Since swipe shape belongs to the video, test cut variants, not posting times. (The repo's virality skills own the posting side.)

### 2.6 Does short-form "ruin" attention?

- **Nguyen et al. 2025, Psychological Bulletin 151(9)** `[D 2025 V15✓]`: 71 studies, 98,299 participants. Short-form video use was associated with poorer cognition (r = -.34), most strongly attention (r = -.38) and inhibitory control (r = -.41). Associations were strongest when use was measured with *addiction* scales. Abstract: few studies cover memory or reasoning. Secondary coverage: mostly cross-sectional, and only about 1 in 10 controlled for general social-media use, so causation could run either way.
- **Chiossi et al. 2023 (CHI)** `[D 2023 V16✓]`: N=60, between-subjects. Watching TikTok during a prospective-memory task degraded performance. Twitter, YouTube and no activity did not. The authors attribute this to short videos plus rapid context switching. It is a small lab study of an *acute* effect.
- **Verdict:** heavy, compulsive short-form use is associated with worse attention and may cause an acute switching cost. There is no evidence that it makes audiences unable to watch a 7-minute film, and TV watch time on YouTube keeps growing. *For us:* switch scenes because the story moves, not to imitate TikTok. Kim's data says abrupt transitions push viewers to rewind rather than engage.

### 2.7 The attention-span literature (what survives scrutiny)

- **Gloria Mark** (UC Irvine; *Attention Span*, 2023) `[D 2023 V17✓]`: average time on one screen before switching was 150 s in 2003, about 75 s around 2012, and 47 s across studies from 2016-2020 (median about 40 s, per interviews). It measures *self-directed switching during computer work*. She also finds people self-interrupt more as external interruptions fall, out of habit, boredom or curiosity. *Useful for us:* the urge to switch comes from inside the viewer, set off by boredom or a lull. A film competes with the viewer's own impulse to check something else at every lull, and lulls are what we can remove.
- **Herbert Simon (1971)** `[A 1971 V20~]`: "a wealth of information creates a poverty of attention." Attention is the scarce resource and the cost falls on the recipient. *Useful for us:* respect the viewer's attention as a cost they pay. Every redundant sentence is a charge.
- **Tim Wu, *The Attention Merchants*; Johann Hari, *Stolen Focus*; Nir Eyal, *Hooked* / *Indistractable*:** history and argument, not datasets about watching video. Hari's causal claims are contested, and Eyal's Hook model (trigger → action → variable reward → investment) is a product-design framework, not an evidence base. I did not open these. They give nothing beyond what the studies above already show, so they should not be cited as evidence in the skill.
- **Film editing** (Cutting, DeLong & Nothelfer 2010, *Psychological Science*) `[D 2010 V27~]`: across 150 Hollywood films (1935-2005), shot lengths became more correlated with their neighbours and closer to a 1/f pattern, which the authors argue suits the natural rhythm of attention. Average shot length fell (secondary reports say from about 8-10 s in the 1960s to 3-4 s by 2005, unverified). A 2018 follow-up says part of the 1/f trend is a measurement artefact. *For us:* vary shot length in clusters (fast runs, then held moments) rather than cutting at a fixed rate.

### 2.8 Practitioner data

- **MrBeast production memo** (leaked 2024, unofficial; full text mirrored) `[P 2024 V21✓]`: "The first minute of each video is the most important minute"; "we lost 21 million viewers in the first minute," still above platform average. Minutes 1-3 move from hype to showing the content. Minutes 3-6: "all the most exciting and interesting content that is also very simple." "Re-engage the viewer around this time"; "the not as good content would be in the back half"; don't "signal the end"; "no dull moments"; "an abrupt ending." *For us:* the structure carries over well to 6-8 min. The spectacle doesn't. "Very simple" is the key word for explainers: the most exciting segment should also be the easiest to follow.
- **Retention Rabbit "benchmark report" 2025** (vendor, primary not found) `[P 2025 V22~]`: platform average retention 23.7%; about 1 in 6 videos clear 50%; 5-10 min videos average 31.5%; over 55% of viewers leave within the first minute; how-to and education about 42%. Methodology and sampling are unknown. Use for orientation only, never as a target.
- **Veritasium (Derek Muller)** `[A 2023 V31~]`: per secondary summaries, avoid slow "TV-style" openings and start inside a mystery, experiment or discrepancy. He separates honest "Type I" clickbait (accurately represents the video) from misleading "Type II".
- **3Blue1Brown, Kurzgesagt:** I found no first-person, numbers-backed statements on pacing or re-hooks. Sanderson's FAQ says only that pacing depends on video type. Don't attribute "pattern interrupt" rules to them.
- **Paddy Galloway:** what I found was all about idea and packaging filters, not in-video retention data.

### 2.9 Chapters, seeking and playback speed

- **Chapters:** I found no official or peer-reviewed data on how chapters affect retention. Vendor claims run from "+8-10% retention" (attributed to TubeBuddy) to "chapters let viewers hopscotch and lower AVD." vidIQ's view is a "probably minuscule" negative effect on watch time. `[A 2024 V30~]` Kim's Type 1 peaks (25%) show viewers already jump to the start of new material, so chapters formalise behaviour that exists. YouTube now shows chapters on the retention chart, so the effect can be measured per film.
- **Playback speed:** in edX, 24% of sessions were not at 1x `[D 2014 V01✓]`. Murphy et al. 2022 (*Applied Cognitive Psychology*): comprehension at 1.5x and 2x was close to 1x (about 25-26/40 correct) and fell at 2.5x (about 22/40) `[D 2022 V25~]`. *For us:* expect a share of viewers at 1.25-2x. Visual holds that are just long enough at 1x are too short at 1.5x, which is another reason to hold key data frames longer than feels necessary.

---

## 3) Retention-curve diagnostic table

Read against *typical retention* (your last 10 films of similar length) and YouTube's key-moment labels. "Rel." = relative to typical.

| Curve shape | Likely cause | Fix (for a narrated pixel film) |
|---|---|---|
| Cliff in the first 5-10 s, worse than typical | Title/thumbnail promise not visible on screen; slow logo or establishing shot; wrong audience clicked | Open on the promised image or number in frame 1; cut any cold-open preamble; check traffic source (browse vs search) for mismatch |
| Steady heavy bleed through 0-30 s, intro under 50% | Context before question; narrator explains why it matters before showing what it is | Ask the question in sentence 1 and show the hero by second 3-5; move background facts after the hook (V01, V02, V04) |
| Holds through 30 s, then a step drop at 30-60 s | The hook was a trailer that didn't start the story; or the first "explainer" block arrives as a lecture | Turn the hook straight into the first scene of action; keep one open question unanswered |
| Sharp single dip at a mid-film timestamp | Recap, tangent, sponsor-like aside, a slow transition, or a visually static stretch | Cut or compress it; replace static holds with motion (V01 Khan-style) |
| Dip that recovers within seconds | Viewers skipping ahead past a segment (skim) | That segment is filler or predictable; trim it or turn it into a reveal; check whether it starts a chapter |
| Spike just before a scene cut | Rewatch: information disappeared too fast (Kim Type 2, 23% of peaks) | Hold the frame/number longer, especially for 1.5x viewers; or restate the number in narration |
| Spike on a verbal line with no visual change | Key idea or joke being replayed (Kim Type 5, 39%) | Good if delightful; if confusing, add a visual to carry the idea |
| Spike at a scene opening | Viewers seeking to start of new material (Kim Type 1); possibly external links/timestamps | Fine; marks a natural chapter boundary |
| Smooth, steeper-than-typical linear decline with no features | Flat pacing: no re-hooks, no scale or location changes, monotone narration | Add a question/reveal every 45-90 s; vary shot length in clusters; re-record with more energy (V01 speaking-rate finding) |
| Strong first half, sudden slide after midpoint | Title question answered too early; nothing left to wait for | Move the full payoff later; open a bigger second question before answering the first (MrBeast back-half note) |
| Late drop 20-40 s before the end | Narration signals the end ("so", "in conclusion"), outro or end-card stretch | Never signal the end; finish on the payoff line; keep end screen to the final ~5-10 s over still-moving picture |
| Bump up at the very end | Viewers jumping to the conclusion | Answer is guessable from the title; add a twist or the "so what" after the answer |
| Good relative retention, low views | Not an attention problem: packaging/topic | Hand off to the packaging skill (CTR, title, thumbnail) |
| Retention fine on mobile, weak on TV | Small text, information only on screen, quiet audio | Larger labels; narration carries every fact; SFX cues on reveals (V09) |

---

## 4) Myths and overclaims

| Claim | Status | Why |
|---|---|---|
| "Human attention span is 8 seconds, shorter than a goldfish's (9 s)" | **Myth** | Traces to a 2015 Microsoft Canada consumer-insights deck citing "Statistic Brain", which gives no study. The BBC (2017) found no evidence for the goldfish figure, and psychologists call "average attention span" meaningless because attention depends on the task `[A 2017 V18~] [A 2015 V19~]` |
| "Attention spans dropped to 47 seconds, so videos must cut every few seconds" | **Overclaim** | Mark's 47 s is time on one screen before switching during work, not tolerance for media `[D 2023 V17✓]` |
| "Keep videos under 6 minutes" | **Overclaim** | Comes from MOOC lectures (Guo). Median engagement capped at about 6 min there, but YouTube's length class 6-20 min is the biggest on TV and Beaupré says TV viewers want longer videos. The real rule is that length costs retention, so earn every minute |
| "Retention under 50% (or 70%) is bad" | **Myth** | No official benchmark; YouTube compares against your own same-length videos; length explains over 58% of variance `[D 2018 V23✓]` |
| "YouTube's algorithm needs 85% retention at 30 s" | **Unsupported** | No official source; the YouTube Help wording is a 50%-at-30 s "above typical intro" label at most `[O 2025 V04✓]` |
| "63% of top TikTok ads hook in 3 s / highest CTR" | **Unsourced** | No primary source found. The real TikTok figures are 50%/2 s and 90%/6 s of ad-recall impact, vendor-commissioned, about ads |
| "Short-form video has been proven to destroy attention" | **Overclaim** | Moderate negative *associations*, mostly cross-sectional, strongest with addiction-scale measures `[D 2025 V15✓]`; one small acute lab study `[D 2023 V16✓]` |
| "Chapters boost retention 20-40%" | **Unsupported** | Vendor claims, no methods; effect probably small and could go either way |
| "Watch time is all that matters" | **Outdated** | YouTube weights survey-based valued watch time and many signals `[O 2021 V05✓] [O 2026 V06✓s]` |
| "Satisfaction has replaced watch time" | **Overclaim** | YouTube says it uses many signals together, with weights that vary by viewer; SEO sites overstate it |
| "Slower narration helps comprehension" | **Not supported for engagement** | Slow, mid-pace delivery was least engaging in edX; 1.5-2x playback costs little comprehension `[D 2014 V01✓] [D 2022 V25~]`. (Clarity still matters; speed isn't the variable) |
| "0.25 s is enough for people to get the message" | **Misapplied** | Fors Marsh found *recall of having seen* feed content at 0.25 s, in ad studies, not understanding of an explainer `[D 2016 V11✓]` |

---

## 5) Open questions

1. **Our own curve shape.** No public, independent dataset gives second-by-second retention for 6-8 min animated explainers on YouTube. The first 3-5 films are the real benchmark. Log intro %, AVD %, and dips per film in `publish/`.
2. **Do chapters help or hurt a 6-8 min narrative film?** No evidence. An A/B (Test & Compare does not cover chapters) or a before/after on our own films could answer it. A reasonable default: few, descriptive chapters by act.
3. **How much does pixel-art motion density matter vs narration energy?** Guo can't separate enthusiasm from speaking rate. We can: same narration, two animatic densities, via YouTube's full-video A/B testing if available (Creator Insider covered it in Sept 2026; per search, not verified).
4. **TV vs mobile attention for *our* films.** Studio splits by device type. Does the TV curve sit flatter (lean-back) or lower (eyes off screen)? TVision suggests polarisation.
5. **Optimal re-hook interval.** "Every 45-90 s" is practitioner consensus, not data. Testable by reading dips in our curves against the shot list.
6. **Satisfaction survey outcomes are invisible to creators.** The proxies (likes per view, comments, returning viewers) are untested for this genre.
7. **Short-form → long-form transfer.** Do Shorts viewers who click through retain worse than browse viewers? No public data; check traffic-source retention in Studio.
8. **Primary sources not opened:** Retention Rabbit, VAB Impression Gap, TikTok "Value of a View", BBC goldfish article and the Microsoft deck, Brame full text, Murphy 2022 full text. Confirm before quoting numbers from them in viewer-facing work.

---

## 6) Sources

| ID | Citation | URL | Type | Verified? |
|---|---|---|---|---|
| V01 | Guo, Kim, Rubin (2014). How video production affects student engagement: An empirical study of MOOC videos. L@S '14, 41-50 | https://www.cs.rochester.edu/hci/pubs/pdfs/edX-MOOC-video-production-and-engagement_LAS-2014.pdf | D | ✓ full text |
| V02 | Kim, Guo, Seaton, Mitros, Gajos, Miller (2014). Understanding in-video dropouts and interaction peaks in online lecture videos. L@S '14, 31-40 | https://pg.ucsd.edu/publications/edX-MOOC-in-video-dropouts-peaks_LAS-2014.pdf | D | ✓ full text |
| V03 | YouTube Help: Measure key moments for audience retention | https://support.google.com/youtube/answer/9314415 | O | ✓ |
| V04 | YouTube Help: Content tab analytics tips | https://support.google.com/youtube/answer/12942217 | O | ✓ (via summarising fetch) |
| V05 | Goodrow, C. (2021). On YouTube's recommendation system. YouTube Official Blog | https://blog.youtube/inside-youtube/on-youtubes-recommendation-system/ | O | ✓ |
| V06 | Beaupré, T., interviewed by R. Ritchie, Inside YouTube podcast / Creator Insider, 2026-09-01 (reported by PPC Land) | https://ppc.land/subscribers-skip-90-of-uploads-in-their-feed-youtube-director-says/ | O (secondary) | ✓s |
| V07 | Mohan, N. 2025 letter, reported by Tubefilter (2025-02-11); 2024 letter on blog.google | https://www.tubefilter.com/2025/02/11/neal-mohan-youtube-letter-2025-youtube-tv-watch-time-creator-studio-businesses/ | O (secondary) | ✓s |
| V08 | Nielsen (2025). YouTube maintains largest share of TV viewing… (April 2025: 12.4%) | https://www.nielsen.com/ja/news-center/2025/youtube-maintains-largest-share-of-tv-viewing-among-media-companies-for-third-consecutive-month/ | D | ✓ |
| V08b | July 2025 Gauge 13.4% (secondary reports, e.g. informitv) | https://informitv.com/2025/08/26/youtube-increases-share-of-viewing/ | D | ~ |
| V09 | TVREV: TVision study, What we watch when we watch YouTube on TV | https://www.tvrev.com/news/tvision-study-youtube-on-tv | D (secondary) | ✓s |
| V10 | VAB & TVision (2025). The Impression Gap (reported) | https://ppc.land/vab-and-tvision-report-premium-video-beats-youtube-on-every-ctv-metric/ | D (motivated) | ~ |
| V11 | Facebook IQ (2016). Capturing attention in feed: the science behind effective video creative | https://www.facebook.com/business/news/insights/capturing-attention-feed-video-creative | D (vendor) | ✓ |
| V12 | TikTok Marketing Science / MediaScience "Value of a View" (2021), via TikTok blog & secondary | https://ads.tiktok.com/business/en/blog/mediascience-study-brands-memorable-tiktok | D (vendor) | ~ (page body didn't load) |
| V13 | Li et al. (2023). Dashlet: Taming swipe uncertainty for robust short video streaming. NSDI '23 | https://www.cs.princeton.edu/~ravian/publications/dashlet_nsdi23.pdf | D | ✓ full text |
| V14 | Kuaishou/KuaiRand skip analyses (arXiv, 2025-2026) | https://arxiv.org/pdf/2504.03107 | D | ~ |
| V15 | Nguyen et al. (2025). Feeds, feelings, and focus… Psychological Bulletin 151(9), 1125-1146. doi:10.1037/bul0000498 | https://ifp.nyu.edu/2025/journal-article-abstracts/bul0000498/ | D | ✓ abstract |
| V16 | Chiossi et al. (2023). Short-form videos degrade our capacity to retain intentions. CHI '23. doi:10.1145/3544548.3580778 | https://arxiv.org/abs/2302.03714 | D | ✓ abstract |
| V17 | Mark, G. (2024). How to sharpen your attention… UC Newsroom; *Attention Span* (2023) | https://universityofcalifornia.edu/news/how-sharpen-your-attention-and-meet-your-goals-2024 | D (author summary) | ✓ (150 s → 47 s; median 40 s from interviews ~) |
| V18 | Maybin, S. (2017). Busting the attention span myth. BBC News | https://www.bbc.com/news/health-38896790 | A (journalism) | ~ (blocked; snippets) |
| V19 | Microsoft Canada (2015). Attention spans, consumer insights | (deck; not opened) | A | ~ |
| V20 | Simon, H. (1971). Designing organizations for an information-rich world | https://www.gwern.net/doc/design/1971-simon.pdf | A (essay) | ~ |
| V21 | MrBeast (Donaldson), "How to succeed in MrBeast production" (leaked memo, 2024) | https://www.alexanderjarvis.com/memo-how-to-succeed-in-mrbeast-production/ | P | ✓ (unofficial text) |
| V22 | Retention Rabbit benchmark report 2025 (via secondary sites, e.g. Stripo research) | https://research.stripo.email/youtube-benchmarks | P (vendor) | ~ |
| V23 | Wu, Rizoiu, Xie (2018). Beyond views: Measuring and predicting engagement in online videos. ICWSM | https://arxiv.org/pdf/1709.02541 | D | ✓ full text |
| V24 | Park, Naaman, Berger (2016). A data-driven study of view duration on YouTube. ICWSM | https://arxiv.org/abs/1603.08308 | D | ~ |
| V25 | Murphy et al. (2022). Learning in double time. Applied Cognitive Psychology 36, 69-82 | https://castel.psych.ucla.edu/wp-content/uploads/sites/111/2022/03/Applied-Cognitive-Psychology-2021-Murphy-Learning-in-double-time-The-effect-of-lecture-video-speed-on-immediate-and.pdf | D | ~ |
| V26 | Nexxen / IAB UK (2024). Dual Screen Action, EMEA | https://iabuk.com/sites/default/files/member-content/2024-10/External_EMEA_2024_Dual%20Screen%20Action%20%E2%80%93%20Nexxen%20Research.pdf | D (vendor survey) | ~ |
| V27 | Cutting, DeLong, Nothelfer (2010). Attention and the evolution of Hollywood film. Psychological Science | https://www.sciencedaily.com/releases/2010/02/100223121435.htm | D | ~ |
| V28 | Brame, C. (2016). Effective educational videos. CBE-Life Sciences Education 15(4) es6 | https://pmc.ncbi.nlm.nih.gov/articles/PMC5132380 | D (review) | ~ (captcha) |
| V29 | YouTube Shorts view-count change, 2025-03-31 (TechCrunch) | https://techcrunch.com/2025/03/26/youtube-is-changing-how-youtube-shorts-views-are-counted | O (secondary) | ~ |
| V30 | Chapters and retention: vendor/creator claims (InfluencerMarketingHub, vidIQ) | https://influencermarketinghub.com/youtube-chapters-key-moments/ | A | ~ |
| V31 | Veritasium/Derek Muller statements (secondary summaries; "Clickbait is unreasonably effective") | https://en.wikipedia.org/wiki/Derek_Muller | A | ~ |
| V32 | Creator-community re-hook/flat-pacing guidance (e.g. Pixflow, VidPros on Mario Joos) | https://vidpros.com/retention-editing-what-you-can-learn-from-mario-joos/ | P | ~ |
