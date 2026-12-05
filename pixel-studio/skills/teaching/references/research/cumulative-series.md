# Research: cumulative learning across a series or channel

For: the `teaching` skill, used when writing and animating narrated
explainer films that belong to a channel (the first channel taught how AI works, for
18-20-year-olds). Date: 2026-11-07.

**Scope.** How should one film use what earlier films on the same channel
taught? This brief covers:

- Ausubel's advance organizers and subsumption, and Bruner's spiral curriculum.
- When prior knowledge helps and when it hurts.
- Prerequisite graphs and backward design.
- Spacing and retrieval across episodes.
- The serial-TV recap ("previously on") and binge-watching.
- How MOOC learners really move through a course: out of order, sampling, skipping.
- How the best educational creators refer back to earlier videos, in their own words and video text.
- The YouTube tools that carry continuity (cards, end screens, chapters, series playlists, Courses).

It ends with a concrete design for a per-channel **knowledge map**.

Not re-covered here: Mayer's principles, the curse of knowledge, Muller's
misconception videos and jargon (in
[../../../narration/references/research.md](../../../narration/references/research.md)).
Also not re-covered: cognitive load, given-new, curiosity gaps, pretesting,
Zeigarnik, and the expertise-reversal basics (in
[../../../attention/references/research/](../../../attention/references/research/)).

**Tag legend.** `[D 2008 C18✓]` means:

- **D** = data (an experiment, a meta-analysis or log data). **P** = practitioner or design framework. **O** = official platform documentation. **A** = anecdote or theory without direct test.
- The year is the publication year.
- **Cnn** is the ID in the sources table at the end. These IDs are local to this file. The skill should cite them as `cumulative-series C08`.
- **✓** means the primary text, the abstract or the page itself was opened this session and the claim checked against it. **~** means the claim was seen only in a summary, a secondary citation or search-indexed text. Re-check any ~ claim before it reaches a viewer.

**The problem in past films.** The owner's critique (2026-11-07) was visible in an audited channel's scripts: one concept (a cache of earlier work) was taught from scratch three times with three different pictures; a second concept was redrawn in a later film and then deferred with a "hold on to it"; and one word, "batch", meant two different things on one channel with no contrast line. The per-film table is kept in `channels/<id>/audits/teaching.md` and `channels/<id>/audits/teaching-examples.md`.

This brief is about fixing exactly these patterns.


## 1) Ranked principles for writing and animating a film that sits in a series

Each principle is ranked by evidence strength × usefulness for a 6-20 min
narrated explainer that is one of several on a channel.

### 1. Assume they've probably seen it, but never require it

Write for the returning viewer. Protect the newcomer with a one-line refresher, never a re-teach.

**Most viewers arrive mid-series:**
- Over 70% of YouTube watch time comes from recommendations, not from a playlist the viewer chose to follow `[O 2018 C59~]`.
- MOOC learners who earn a certificate still skip 22% of content and jump backwards `[D 2014 C32✓]`.
- "Sampling" learners are a standard engagement type `[D 2013 C34~]`.

**But returning viewers pay for every re-teach.** Guidance that helps novices can hurt people who already have the schema `[D 2003 C11✓]`, and the same holds for explicit, fully spelled-out text `[D 1996 C10✓]`.

**The best series creators split the difference.**
- 3Blue1Brown opens chapter-to-chapter with "As a quick recap, here is some context to have in mind" and "If you're coming from the last chapter, you're already familiar with…" `[P C46✓]`.
- StatQuest puts the prerequisite in the description: "NOTE: This StatQuest assumes that you already know the main ideas behind… Neural Networks… The Chain Rule… Gradient Descent", with links `[P C48✓]`.

*This means for our scripts:* a concept taught in an earlier film gets one sentence of five seconds or less. That sentence carries:
- the callback cue;
- the plain, literal definition;
- the same picture as before;
- a YouTube card to that film.

It never gets a fresh three-beat lesson.

- **Before** (film 2, b122-b124, three beats re-teaching): "To avoid redoing old work, the model saves notes about every earlier token in your chat. They're stored as keys and values, so engineers call them the KV cache."
- **After** (film 2, if film 1 had been the reference): {film 1's K/V notes pinned to the tiles return · card → film 1} "Remember the KV cache from the last film: the notes the model keeps for every earlier word, so it never redoes them. Here's the problem: every chat has its own."

### 2. Give the new idea something to hang on before you give the idea

Ausubel's claim is that new material is learned when it can be "subsumed" under a relevant concept the learner already holds. An "organizer" presented first makes that subsumer available `[D 1960 C03✓]`.

- **Meta-analysis.** A meta-analysis of 135 studies found organizers facilitate both learning and retention `[D 1980 C04✓]`. The effect is small to moderate, and secondary sources report spoken organizers roughly twice as effective as written ones `[C04~]`.
- **Mayer's re-analysis.** Organizers work when the material is unfamiliar or poorly organized and when the test measures transfer rather than verbatim recall `[D 1979 C05✓]`.
- **Bransford & Johnson.** Telling people the topic *before* a passage made it comprehensible, while telling them *after* did not help `[D 1972 C07~]`.

*This means for our scripts:* before a new mechanism, name the old idea it extends, in one line, out loud. Say it, because the effect is stronger aurally. Name the idea, not the film.

- **Before** (film 3, b89): "One cuts the essay into chunks, and reads one chunk alongside each step of decode. That's chunked prefill." The viewer meets "chunk" with no hook.
- **After:** "You know the model reads your whole prompt in one burst. That's prefill. A huge prompt makes that burst freeze everyone else. So: cut it into slices." {press stamps one thin slice per clack} "That's chunked prefill."

### 3. Prior knowledge can hurt as well as help, so manage what the viewer already "knows"

**What the meta-analysis found.** Across 8,776 effect sizes, prior knowledge strongly predicted *final* knowledge (r = .53). It did not predict *gains*: the correlation with normalized gains was r = −.06, with a 95% prediction interval from −.69 to .62 `[D 2022 C08✓]`.

**How old knowledge gets in the way.** The paper lists the mechanisms through which old knowledge harms new learning `[C08✓]`:
- misconceptions;
- selective attention to familiar features;
- interference between similar items;
- negative transfer ("whole-number knowledge interferes with fractions").

The CMU principle puts it plainly: "Students' prior knowledge can help or hinder learning" `[P C44✓]`. A commentary calls for teaching that deliberately connects to correct prior knowledge and confronts incorrect prior knowledge `[D 2021 C09✓]`.

*This means for our scripts:* a channel creates its own prior knowledge, including its own interference. When a word returns with a different meaning, say so in the same breath.

- **Before** (*how-ai-learns*, b85-b86): "Every batch is different text, so the line jitters." A viewer of film 2, where "batching" meant many people sharing one pour, is now quietly confused.
- **After:** "In training, a batch is a tray of practice sentences averaged into one nudge. That's a different batch from the chip film, where it meant many people's answers in one step."

### 4. One concept, one picture, one name, across the whole channel

**Why consistency matters.** Multiple representations only help when learners can relate them. Translating between them is itself a cognitive task that often fails `[D/P 2006 C36~]`. Novices get little out of help that is supposed to link representations `[D 2003 C37~]`.

**The career of a metaphor.** A metaphor starts as a comparison the listener must work out. With repeated use it becomes a category name that is understood directly `[D 2005 C38✓]`. So a channel metaphor can earn the right to be used as a label. That only works if the *same* metaphor returns: a notebook in one film and a drawer in the next restarts the comparison each time.

This principle is a synthesis; no study tests picture-consistency across episodes.

*This means for our scripts:* the knowledge map fixes one canonical picture per concept, and the first film to draw it owns it. Later films reuse the kit asset, deepen it (the notebook grows pages, gets paged, rides a dumbwaiter) and never swap it.

- **Before:** the KV cache is film 1's pinned notes, film 2's drawer and film 3's notebook.
- **After:** film 1 draws the notebook, with one page per token and K and V on the cover. Film 2 shows the same notebook filling the chip's shelf. Film 3 shows the same notebook paged into loose leaves.

The literal definition rides with the picture every time, which answers the owner's metaphor critique. A metaphor's first appearance spells out the mapping and where it breaks. Later appearances can use the picture as a name.

### 5. Turn callbacks into retrieval: ask, pause, then show

Retrieving beats re-reading:

| Comparison | Effect | Source |
|---|---|---|
| Testing vs restudy | g ≈ 0.50 (recall-type tests helped more than recognition) | `[D 2014 C22✓]` |
| Classroom studies, 48,478 students | g = 0.499 | `[D 2021 C24✓]` |
| Applied studies with medium or large benefits | 57% | `[D 2021 C25✓]` |
| Transfer to new questions | d = 0.40 | `[D 2018 C26✓]` |

**Thinking the answer counts.** Answering silently in your head ("covert retrieval") worked as well as answering out loud `[D 2013 C28✓]`. That is exactly what a narrated question asks of a viewer, but only if there's time to retrieve.

**Restating gives false confidence.** Repeated studying raised students' *confidence* while producing worse retention at 2 days and 1 week than repeated testing `[D 2006 C27✓]`.

*This means for our scripts:* the refresher of principle 1, when the concept is load-bearing, becomes a question, then a `{pause 1.5s}`, then the answer with the canonical picture. Answering the question is the reward, and it is immediate.

- **Before:** "Remember torque? Here's why it matters."
- **After:** "Quick: push a door near its hinge, or far from it. Which is easier?" {pause 1.5s} {the door from the earlier film: two arrows} "Far from it, because the push gets a longer lever. That is torque, and this gear train uses it."

### 6. The release schedule is a spacing schedule, so revisit the core ideas on purpose

**The ideal gap.** For a test a week away, the best gap between first study and review is about 20-40% of that delay. For a test a year away it falls to 5-10%, and too short a gap wastes the review `[D 2008 C18✓]`. The best gap grows as the retention interval grows `[D 2006 C17~]`. Spaced retrieval beats massed retrieval (g ≈ 0.74), and expanding schedules are no better than even ones `[D 2021 C19~]`.

**What bingeing does.** Bingeing a TV series gave the best memory right after, but "does not appear to benefit sustained memory of viewed content". Daily and weekly viewers forgot less by day 140 (N = 51, one show) `[D 2017 C21✓]`.

**Forgetting is steep at first.** The forgetting curve replicates `[D 2015 C20✓]`.

*This means for our scripts:* a two-week cadence puts each film at a useful spacing gap for the one before it. Exploit that:
- Each film reuses 2-4 core ideas from earlier films as *working tools* in its new problem.
- Reused ideas aren't recap blocks.
- The "AI words" Shorts act as spaced reminders between films.
- Track which core ideas haven't come back in three films and give them a job.

- **Before:** *how-we-teach-ai-to-behave* re-introduces "text is divided into pieces, the model predicts a next piece, training changes numerical settings" as an entry ramp of fresh teaching.
- **After:** the same three ideas arrive as moves in the new story. {the token tiles from film 1 slide in} "The model still does one thing: guess the next token. We're about to change *which* guesses it likes."

### 7. Spiral means revisit and deepen. Never repeat, never defer

**What a spiral is.** Bruner proposed revisiting core ideas at rising levels of sophistication `[A 1960 C01~]`. Harden spells out what a spiral is *not*: "not simply the repetition of a topic taught". It requires "the deepening of it, with each successive encounter building on the previous one" `[P 1999 C02~]`.

**Inside a film, the same logic forbids "hold that thought".**
- Unfinished tasks are *not* remembered better (the Zeigarnik effect is not supported; attention brief C18).
- A half-explained term just sits in working memory as an unbound symbol.
- The reward the owner asks for (understanding, now) comes only from closing the explanation.

*This means for our scripts:*
- Explain every concept *to the depth this film needs*, at the moment it is introduced.
- A later visit (later in the film, or a later film) adds a layer: a consequence, a number, a failure case.
- It never finishes a definition left hanging.
- Banned phrases: "hold on to X", "it comes back later", "remember that, it matters later", "we'll get to that".
- A question may stay open (that's curiosity). A *definition* may not.

- **Before** (film 3, b45a-b48): "Reading your whole prompt at once is called prefill… Hold on to prefill. It comes back."
- **After:** "Reading your whole prompt at once is called prefill. On this laptop it ran thirteen times faster than writing. So it's a burst: short, and hungry for power." {pause 1s} Act 4 then *uses* that burst, without re-teaching it: "That burst is a problem when it's a whole essay."

### 8. Design the course backward from what the viewer should be able to do, and keep a prerequisite graph

**Backward design** has three stages `[P C14✓]`:
1. Identify desired results. "What should students know, understand, and be able to do? What is the ultimate transfer we seek?"
2. Determine the evidence that they got there.
3. Plan the learning.

It exists to "avoid the twin sins of activity-oriented and coverage-oriented" planning.

**Prerequisite structure.**
- Gagné's learning hierarchies model skills as built on subordinate skills. Validating specific hierarchies proved harder than the idea `[D/P 1968 C15~]`.
- Knowledge-space theory formalizes prerequisites as a partial order. Its "outer fringe" is the set of things a learner is ready to learn next `[A 1985 C16~]`.

*This means for our scripts:* every film declares 1-3 "after this you can…" outcomes, and each one names a concept. The brief lists the concepts the film *needs* and classifies each against the knowledge map (section 3). A film's new concepts should sit on the channel's outer fringe: one step past what the course has built.

- **Before:** a film plans "cover prefill, decode, chunked prefill, disaggregated prefill, Splitwise power" (coverage).
- **After:** "After this film you can explain why a long prompt makes everyone else's answer stutter, and name one fix." Every beat is then judged against that sentence.

### 9. Show where we are on the course, but keep the map tiny

Studying a node-link concept map helps retention compared with text. Effects range from small to large, with significant heterogeneity, across 55 studies and 5,818 learners `[D 2006 C12✓]`. Secondary sources report about d = 0.4 for studying a provided map, more for constructing one, and an updated g ≈ 0.58 `[D 2018 C13~]`.

A well-organized "bird's-eye view of the task supplies the student with a useful perspective of what lies ahead" `[P 1976 C06✓]`. But an on-screen map is also more stuff to look at, which bears on the owner's critique 6 (visual overload).

*This means for our scripts:* a recurring, three-to-five-stop "course map" picture (for a film on a bridge: deck → cable → tower) appears at most twice per film, at the open and at an act break. It moves one stop, and the narration names the stop. A full concept web never goes on screen.

- **Before:** the act-3 opener is a dense diagram of every component met so far.
- **After:** {the three-stop strip: WORD · CHIP · **BUILDING**; the cursor clicks to BUILDING} "We've been inside one chip. Now: the whole building."

### 10. Say what this film builds on: as an offer in the narration, as a requirement nowhere

How creators phrase it:
- Karpathy: "I recommend people watch the earlier makemore videos to get comfortable with… which we take for granted in this video" `[P C50✓]`.
- StatQuest: "This StatQuest assumes that you already know…" `[P C48✓]`.
- 3Blue1Brown: "In the last lesson we explored the structure of a neural network… As a reminder, our goal is…" `[P C45✓]`.

The YouTube tools:

| Tool | What it does | Source |
|---|---|---|
| Cards | Up to five, timed to a moment | `[O C53✓]` |
| End screens | Last 5-20 s, up to four elements | `[O C54✓]` |
| Chapters | Let viewers jump back to earlier parts | `[O C56✓]` |
| Series playlists | Mark "an official set of videos that should be viewed together", which may feed recommendations within the set | `[O C55✓]` |
| Courses | At least 3 videos, "designed to actively teach viewers" | `[O C57✓]` |

In MOOC logs, peaks in re-watching include "returning to missed content" `[D 2014 C33✓]`.

*This means for our scripts:*
- Put the dependency in the description ("Builds on: The Token, The Chip").
- Put a card at each refresher beat, pointing to the film that taught it.
- Name chapters after the concepts, so a returning viewer can jump to them.
- Never open a film with "watch part 1 first". Hook first. The refresher comes where the concept is needed, not as a preamble.

### 11. Recaps re-load working memory. Keep them short, inside the story, and late

**What TV scholarship says.** TV recaps keep story elements in memory and orient viewers across long serial runs `[P 2016 C42~]`. Serial TV uses dialogue reminders and recaps to manage fading memory, and can exploit that fading for surprise `[P 2015 C42~]`. Netflix trialled a Skip Recap button alongside Skip Intro, which suggests what returning, bingeing viewers think of long recaps `[A 2017 C60~]`.

**Repetition is a strategy for preschoolers.** Repeating a whole episode raised preschoolers' comprehension and involvement `[D 1999 C30✓]`. That audience lacks schemas; ours (18-20) has them, so expertise reversal applies `[C11✓]`.

**Weave the reminder into the story.** In educational TV, content that is integral to the narrative (small "distance") competes less for working memory than content bolted on `[D/A 2000 C31✓]`.

*This means for our scripts:*
- No "previously on" block at the open; the attention skill's hook rules win.
- Each refresher is one sentence, *at the moment of use*, and is part of the action: the old object does something new.
- Use at most 3-4 refreshers per film.
- If a film needs more than that, the course order is wrong, or the film needs its own short teaching beat for a concept the channel never taught.

### 12. Prior knowledge has to be measured, not assumed

Prior knowledge predicts where learners end up, not how much they gain `[D 2022 C08✓]`. Lectures and books produce the feeling of understanding without the thing: "it's easy to attend a lecture and feel that you understand" `[P 2019 C41✓]`. YouTube reports, per channel, new viewers, "casual" viewers (back on and off, one to five months of the past year) and "regular" viewers (at least once a month for more than six months) `[O C58✓]`.

*This means for our scripts:* the knowledge map tracks, per concept:
- how many times it was taught and retrieved;
- which picture was used;
- a status: `fragile` (taught once) or `solid` (taught, then used or retrieved in two later films).

Fragile concepts get the question-pause-answer refresher (principle 5), solid ones the one-liner. After publishing, the film's share of returning viewers and the retention at each refresher timestamp tell us whether refreshers cost anything (section 5).

### 13. The glossary is the channel's memory: one source of truth, mirrored to viewers

Precedents:
- StatQuest's index is ordered "from basic concepts to complicated concepts" and keeps a "Musical Dictionary" of short term-definitions `[P C49✓]`.
- Khan Academy's giant viewer-facing knowledge map was retired in favour of telling learners "where to start" `[P C52~]`. Huge maps help designers more than viewers.
- Embedding retrieval prompts in an explanatory essay (Quantum Country) produced durable retention for most readers. The authors flag selection and survivorship effects themselves `[D/P 2019 C40✓]`.

*This means for our scripts:* the knowledge map (section 3) is internal and machine-checked. Viewers see it as:
- the "AI words" Shorts, one per canonical concept, using the canonical picture and literal one-liner;
- the "Builds on:" lines and cards;
- the course playlist in order.

### 14. Learning styles are not a reason to vary the picture

Pashler et al. found no credible evidence that matching instruction to a learner's preferred "style" helps `[D 2008 C35✓]`. What helps is the right representation for the *content* (principle 4), the same for everyone.

*This means for our scripts:* never justify a second picture of the same concept as "for visual learners". Give one picture, one name and one literal definition.

---

## 2) Detailed findings

### 2.1 Organizers and subsumption (Ausubel, Mayer, Bransford & Johnson)

**Ausubel 1960.** Ausubel hypothesized that "learning and retention of unfamiliar but meaningful verbal material can be facilitated by the advance introduction of relevant subsuming concepts (organizers)". The premise is that cognitive structure is hierarchical, and that forgetting is "obliterative subsumption" of details into their more general idea `[D 1960 C03✓]`.

*For us:*
1. The general idea must come first and be stated plainly.
2. Over time, details collapse into the general idea. So the *one_line* a viewer keeps from a film is the general idea, not the mechanism's details, and the refresher should be that general idea.

**The meta-analytic record.**
- **Luiten et al. 1980** (135 studies): organizers facilitate learning and retention `[D 1980 C04✓]`. Moderators examined were grade, subject, presentation mode and ability. Secondary reports say the effect held for all ability levels, with no special benefit for low-ability learners, and aural organizers were about twice as effective as written ones `[C04~]`.
- **Earlier null reading.** Barnes & Clawson (1975) had concluded organizers "as presently constructed, do not facilitate learning".
- **Mayer 1979.** Mayer re-ran nine tests addressing their methodological problems. He concluded the evidence "clearly favor[s] an assimilation encoding theory" and shows organizers work "if used in appropriate situations and measured properly" `[D 1979 C05✓]`: unfamiliar material, learners lacking the prerequisite, and transfer measures.

*For us:* organizers are a modest, reliable, *conditional* tool. They matter most exactly where a newcomer lacks the subsumer. Spoken organizers suit narrated video.

**Hartley & Davies 1976.** They reviewed pretests, behavioural objectives, overviews and organizers together: "A well-organized bird's-eye-view of the task supplies the student with a useful perspective of what lies ahead" `[P 1976 C06✓]`. The later literature split these apart:
- **Objectives** help learning of the targeted material and can reduce incidental learning of the rest `[D 1974/1984 C39~]`.
- **Prequestions** behave the same way (attention brief C35-C36).

*For us:* state the film's *question*, not a list of objectives. Objectives stay internal (principle 8).

**Bransford & Johnson 1972.** Four studies (the "washing clothes" passage) found that giving the topic before the passage produced much higher comprehension ratings and recall than giving it after or not at all `[D 1972 C07~]`.

*For us:* in a series, the topic-before is often "this is the thing from last time, now doing X". Lead with that clause, never trail it.

### 2.2 Prior knowledge: power and interference

**Simonsmeier, Flaig, Deiglmayr, Schalk & Schneider 2022** (*Educational Psychologist*; accepted manuscript read) `[D 2022 C08✓]`:
- 8,776 effect sizes; pretest-posttest correlation r = .534; prior knowledge vs normalized gains r = −.059, prediction interval [−.688, .621].
- The authors: this "falsifies general statements such as 'knowledge is power' or 'prior knowledge is negligible'".
- They list five negative mediators: misconceptions; selective attention trained by past problems (Einstellung); inflexibility from automatized procedures; "intrusions or interferences" among related knowledge elements; and negative transfer from a similar-looking domain.

**Brod 2021** `[D 2021 C09✓]` is a commentary on that meta-analysis. It separates outcomes (where prior knowledge dominates) from gains (where it doesn't on average), and calls for research on *when* it helps.

**CMU's teaching principles** `[P C44✓]` give the classroom version: inaccurate prior knowledge "can interfere with or impede new learning", and knowledge "connected in inaccurate or random ways" fails to be retrieved or applied.

*For us:* the channel is a source of prior knowledge, good and bad. The interference mediators are concrete script risks:

| Risk | Example on our channel |
|---|---|
| Similar items interfere | inference batch vs training batch; parameters vs settings vs weights vs dials |
| Negative transfer | film 1's "attention" (heads looking left) vs the everyday "pay attention" |
| An early simplification hardens into a misconception | "the model reads the book for every word" |

The map records each concept's *simplifications* (section 3, `caveats`) so later films upgrade them explicitly ("Earlier we said X. The fuller picture is Y.").

### 2.3 Text cohesion and expertise reversal: why newcomers and returners need different things

**McNamara, Kintsch, Songer & Kintsch 1996.** "Readers who know little about the domain of the text benefit from a coherent text, whereas high-knowledge readers benefit from a minimally coherent text." The poorly connected text forced knowledgeable readers into "compensatory processing to infer unstated relations". The benefit showed on situation-model measures (inference, problem solving), not on recall `[D 1996 C10✓]`.

**Kalyuga, Ayres, Chandler & Sweller 2003.** Techniques "highly effective with inexperienced learners can lose their effectiveness and even have negative consequences when used with more experienced learners" `[D 2003 C11✓]`.

*For us:* the one-line refresher is the cohesion device for the newcomer. It is short enough that the returner still does the connecting work, and that work is the active processing that builds understanding. A three-beat re-teach is the over-cohesive text that bores and can even hurt the returner.

No study tests this split in serial video. The design is an inference from these two findings.

### 2.4 Spacing, forgetting and serial viewing

**Cepeda, Vul, Rohrer, Wixted & Pashler 2008** `[D 2008 C18✓]`:
- More than 1,350 people learned facts, got a review after a gap of up to 3.5 months, and were tested up to a year later.
- "An increase in the interstudy gap at first increased, and then gradually reduced, final test performance."
- The optimal gap fell from "about 20 to 40% of a 1-week test delay to about 5 to 10% of a 1-year test delay".

**Cepeda et al. 2006** pooled 839 assessments across 317 experiments. The optimal gap rises with the retention interval `[D 2006 C17~]`. **Latimier, Peyre & Ramus 2021**: spaced retrieval beats massed retrieval (g ≈ 0.74, 29 studies), and expanding intervals are no better than uniform ones `[D 2021 C19~]`. **Murre & Dros 2015** replicated Ebbinghaus's savings curve, including its steep early loss `[D 2015 C20✓]`. **Dunlosky et al. 2013** rate distributed practice and practice testing the most broadly useful of ten techniques `[D 2013 C29✓]` (ratings ~ from memory of the monograph). **Carpenter, Pan & Butler 2022** review spacing and retrieval practice for applied settings `[D 2022 C43~]`.

**Horvath, Horton, Lodge & Hattie 2017** `[D 2017 C21✓]`:
- 51 students watched a BBC drama in a binge, daily or weekly schedule.
- Bingers scored best right after the series, but their memory declined most by 140 days, and they enjoyed it less.
- Abstract: binge watching "does not appear to benefit sustained memory of viewed content".

*For us:*
- A two-week cadence is a reasonable spacing gap for a course whose payoff we want to last months.
- Viewers who binge the playlist get the massed version. The refresher-as-question (2.5) gives them retrieval even then.
- The forgetting curve says a film-1 concept is mostly gone by film 3 for a casual viewer. That is why the refresher exists even for viewers who did watch.

### 2.5 Retrieval inside a narrated film

**Testing vs restudy:**

| Study | Scope | Finding |
|---|---|---|
| Rowland 2014 | 159 effect sizes, 61 studies `[D 2014 C22✓]` | Overall g ≈ 0.50 (effect size from secondary summaries). Recall tests give larger benefits than recognition tests, which supports "effortful processing". Benefits grow with feedback and with delay, and vanish when initial retrieval mostly fails (moderators per secondary summaries ~). |
| Adesope, Trevisan & Sundararajan 2017 | 272 effect sizes `[D 2017 C23✓]` | Practice tests beat restudying and every other comparison condition. |
| Yang et al. 2021 | 222 classroom studies, 48,478 students `[D 2021 C24✓]` | g = 0.499; larger with corrective feedback. |
| Agarwal, Nunes & Blunt 2021 | 50 classroom experiments `[D 2021 C25✓]` | 57% of effects medium or large. |
| Pan & Rickard 2018 | 192 effect sizes `[D 2018 C26✓]` | Transfer d = 0.40, strongest to application and inference questions. After publication-bias correction, transfer depends on moderators such as "elaborated retrieval practice". |
| Roediger & Karpicke 2006 `[D 2006 C27✓]` | Prose passages | At 2 days and 1 week, testing beat restudying "even though repeated studying increased students' confidence". |
| Smith, Roediger & Karpicke 2013 `[D 2013 C28✓]` | Four experiments | Covert retrieval, "thinking of but not producing responses", matched overt retrieval and beat restudying, including after 2 days. Experiment 1 used a procedure "designed to ensure that subjects would retrieve". |

*For us:*
1. A callback phrased as a question the viewer can answer, with a silent beat to answer it, is the closest a film gets to retrieval practice. A statement ("Remember prefill? It's…") is restudy.
2. The answer must follow immediately with the picture. That is the corrective feedback that raises the effect, and it is the "click" the owner wants.
3. Retrieval only works if it mostly succeeds. Ask about concepts the viewer was actually taught (the map tells us which), and ask at the level of the one-liner, not the details.
4. Interpolated tests also halve mind wandering in recorded lectures (attention brief C38). Callbacks-as-questions do double duty as re-hooks.

### 2.6 Spirals and prerequisite structures

**Bruner.** In *The Process of Education* (1960), Bruner claims "any subject can be taught effectively in some intellectually honest form to any child at any stage of development". He proposes a curriculum that revisits core ideas at increasing levels `[A 1960 C01~]`. Critics accept the spiral and reject the universality claim `[C01~]`.

**Harden 1999** lists the features of a spiral: topics are revisited, at increasing difficulty, with new learning related to previous learning and competence rising. It is "not simply the repetition of a topic taught" `[P 1999 C02~]`. The spiral is a design idea with little direct experimental test. Its parts (spacing, retrieval, elaboration) are what carry the evidence.

**Prerequisite structures:**
- **Gagné:** acquiring higher skills depended on mastering subordinate ones in his 1962 study. White's 1970s work showed validating a specific hierarchy is methodologically hard and often partial `[D/P 1962-1974 C15~]`.
- **Knowledge spaces (Doignon & Falmagne):** a prerequisite partial order over items. A learner's "outer fringe" is what they are ready to learn next. This model drives ALEKS-style adaptive systems `[A 1985/2015 C16~]`.

*For us:* the knowledge map's `needs` field is a lightweight prerequisite graph. Its use is diagnostic, not adaptive. The `needs` of a film's new concepts must be on the channel, refreshed in this film, or taught in this film.

### 2.7 Backward design

From the UbD white paper `[P C14✓]`:
- Its two key ideas are "focus on teaching and assessing for understanding and learning transfer" and "design curriculum 'backward' from those ends".
- Stage 1 asks "What should students know, understand, and be able to do?… What enduring understandings are desired?"
- "The bottom-line goal of education is transfer."
- Planning that starts from activities (Stage 3) instead of results produces "the twin sins of activity-oriented and coverage-oriented curriculum planning".

*For us:* a film's teaching objectives file already exists in each film (`teaching/objectives.md`). The new rule is that objectives live *in the channel map* too, so the next film can see what the course has made viewers able to do.

### 2.8 How viewers really move through a course

**Guo & Reinecke 2014** (140,546 students, four edX MOOCs) `[D 2014 C32✓]`:
- Certificate earners "skip on average 22% of the course content" and "frequently employ non-linear navigation by jumping backward to earlier lecture sequences".
- Older learners are more non-linear.

**Kim, Guo, Seaton, Mitros & Gajos 2014** (862 videos) `[D 2014 C33✓]`:
- Re-watching sessions show sharper interaction peaks.
- 61% of peaks accompany visual transitions.
- The five activity patterns include "returning to missed content" and "repeating a non-visual explanation".

**Kizilcec, Piech & Schneider 2013** classify learners into longitudinal trajectories: completing, auditing, disengaging, sampling `[D 2013 C34~]`.

**YouTube.** More than 70% of watch time comes from recommendations (Mohan, CES 2018) `[O 2018 C59~]`. Analytics split each channel's monthly audience into new, casual and regular viewers `[O C58✓]`.

*For us:*
- Most viewers of any one film arrive without the previous one, which rules out "required".
- A meaningful minority come back for one concept, which argues for concept-named chapters and canonical pictures that are easy to spot when scrubbing.
- "Repeating a non-visual explanation" is a re-watch trigger: an explanation that only lives in the voice gets replayed. Pair every definition with its picture (owner's critique 6).

### 2.9 What the best series creators do (their own text)

- **3Blue1Brown, neural networks, chapter 2** `[P C45✓]`. Opens "In the last lesson we explored the structure of a neural network", then "As a reminder, our goal is to recognize handwritten digits". It then gives a compact recap of the network's structure, using the same running example as chapter 1 (the 28x28 digit grid, two hidden layers of 16 neurons, 13,002 parameters). It also points forward with a promise that the next chapter keeps: backpropagation "which we'll dig into in the next lesson".
- **3Blue1Brown, attention chapter** `[P C46✓]`. "As a quick recap, here is some context to have in mind", then three facts (predict next token, tokens, embeddings) in a few sentences. It is written for both groups: "If you're coming from the last chapter, you're already familiar with…"
- **3Blue1Brown's advice for explainers** `[P C47✓]`. "Concrete before abstract": "Give examples before general frameworks." "Never start with definitions": definitions should be the conclusion. "Every movement on the screen should be deliberate, with an identifiable purpose."

  This does not conflict with stating the literal definition (owner's critique 2). The definition comes *after* the concrete case, as the conclusion. It is not skipped.
- **StatQuest** `[P C48✓, C49✓]`. Each description carries "NOTE: This StatQuest assumes that you already know the main ideas behind…" with links. The index runs "from basic concepts to complicated concepts". A "Musical Dictionary" section holds term-sized videos.
- **Karpathy, Zero to Hero** `[P C50✓]`. States course prerequisites ("solid programming (Python), intro-level math"). Each lecture names what it inherits: "We take the 2-layer MLP from previous video and make it deeper". The GPT lecture recommends earlier videos "which we take for granted in this video".
- **Welch Labs** `[P 2015 C51~]`. Built "Imaginary Numbers Are Real" as a planned ten-part weekly series (it grew to 13), with a companion workbook of exercises and a test.
- **Khan Academy** `[P C52~]`. Replaced its whole-domain knowledge map with course mastery and recommended next steps. Staff said there are no plans to bring the map back.

*Pattern:* the series that age well:
- state the dependency in one place (description or first line);
- refresh in a few sentences with the *same* visuals;
- keep every forward promise;
- define after the concrete case.

None of them re-teach a prior chapter from scratch.

### 2.10 Serial-TV recaps

- **Mittell, *Complex TV* (2015).** Mittell analyses how serials manage viewers' fading memories, through recaps, dialogue reminders and "surprise memory": being surprised by information "you already know but do not have within working memory" `[P 2015 C42~]`.
- **Bisoni, *The TV Recap* (2016).** Treats the recap as a map for orienting viewers in a long narrative world `[P 2016 C42~]`.
- **Streaming.** The Skip Recap button `[A 2017 C60~]` and the move toward recaps woven into the story (diegetic recaps) for binge viewing `[C42~]` point the same way: a separate recap block is skippable overhead, and a reminder inside the story is not.

There is no experimental study of "previously on" recaps and comprehension that we could find. Treat this as craft knowledge.

### 2.11 Picture consistency and metaphor careers

- **Ainsworth 2006 (DeFT).** Multiple representations "can provide unique benefits" but "this promise is not always achieved", because learners must also understand how the representations relate `[D/P 2006 C36~]`.
- **Seufert 2003.** Help with linking representations did little for low-prior-knowledge learners `[D 2003 C37~]`. A later reanalysis disputes this.
- **Bowdle & Gentner 2005.** Metaphors shift "from comparison to categorization as metaphors are conventionalized", and the language used to state them shifts too `[D 2005 C38✓]`.

*For us:*
- A channel metaphor is an investment. On first use, spell out the mapping (what the notebook's pages *are*) and where it breaks (it is numbers per layer, not text).
- Once the same metaphor has recurred, "the notebook" can be used as a name.
- Swapping metaphors between films throws that investment away and doubles the translation work.

### 2.12 Media that build in memory

- **Matuschak & Nielsen, Quantum Country.** Retrieval prompts embedded in an essay and reviewed on a schedule. The median late-2019 reader "had demonstrated 2-week retention on 95%+" of prompts by session 9 `[D/P 2019 C40✓]`. The authors themselves ask whether this is "a selection effect" or survivorship, and treat the causal effect as open.
- **Matuschak, "Why books don't work."** Books and lectures rest on "transmissionism"; "it's easy to attend a lecture and feel that you understand" `[P 2019 C41✓]`.

*For us:* a video cannot schedule reviews per viewer. A channel can approximate it with a callback-as-question in the next film, the words Shorts between films, and the end-screen route to the film that taught the concept.

---

## 3) Design: the per-channel knowledge map

**File.** `channels/<id>/knowledge-map.yaml`: one per channel, versioned with the channel. YAML so a lint can read it. Each film's `teaching/` folder stays as is (objectives, prerequisites, misconceptions for *that* film). The map is the cross-film layer that those files read from and write back to.

### 3.1 Schema

```yaml
channel: example-channel
updated: 2026-11-07
courses:                                  # pillars.md courses, in teaching order
  - key: machines
    stops: [lever, gear, clock]           # the tiny course-map strip (principle 9)
films:                                    # release order
  - id: machines-1-the-lever
    course: machines
    status: published                     # planned | scripted | voiced | published
    published: 2026-11-0X
    url: https://youtu.be/...             # for cards and "Builds on:" lines
    can_do:                               # 1-3 outcomes, backward design (principle 8)
      - "Explain why a long bar lifts a heavy weight with a small push."
      - "Say what torque is and why a longer lever gives more of it."
concepts:
  - id: torque                            # stable slug, never reused for another sense
    term: "torque"                        # the one spoken name
    say_also: ["the twist"]               # the only allowed spoken variants
    sense: mechanics                      # disambiguates homonyms (see below)
    one_line: "how hard a push turns something, which grows with how far from the pivot you push"
                                          # <= 20 words, literal, no new metaphor: THE refresher
    definition: >                         # the precise truth the picture stands for
      Force times the perpendicular distance from the pivot to the line
      along which the force acts.
    picture:                              # one canonical picture (principle 4)
      object: "a bar over a pivot, an arrow at the push, a second arrow for the distance"
      asset: kit/info/lever.js#leverBar     # or the film scene that owns it
      first_drawn: {film: machines-1-the-lever, beat: b31}
    metaphor:                             # only if the picture is a metaphor
      vehicle: seesaw
      maps: "child far out balances an adult near the middle"
      breaks: "a seesaw balances; a lever can also lift"
      stage: comparison                   # comparison -> conventional (Bowdle & Gentner)
    needs: [force, pivot]                 # prerequisite concepts (ids)
    caveats:                              # simplifications to upgrade later (2.2)
      - {said: "push far from the pivot", fuller: "the part of the push at right angles to the bar", upgraded_in: null}
    taught:                               # each time the concept was explained, not merely used
      - {film: machines-1-the-lever, beats: b28-b34, depth: introduce, picture_ok: true}
      - {film: machines-2-the-gear, beats: b12-b14, depth: reteach, picture_ok: false}  # a door picture: drift
      - {film: machines-3-the-clock, beats: b40-b48, depth: deepen, picture_ok: true}   # gear teeth as levers
    used:                                 # used as a working tool without re-teaching
      - {film: machines-3-the-clock, beats: b60-b62}
    retrieved: []                         # question -> pause -> answer callbacks (principle 5); none yet
    status: solid                         # fragile (taught once) | solid (taught + used/retrieved in 2 later films) | stale (not seen in 3 films)
    ledger: [machines-1-the-lever:c12, machines-2-the-gear:c07]
    shorts: [words/torque]                # the words Short that mirrors it (principle 13)
homonyms:                                 # same word, different concept (principle 3)
  - word: work
    senses: [work-physics, work-job]
    rule: "On first use in any film, say which work, and contrast it with the other in one clause."
retired_pictures:                         # pictures that must not come back
  - {concept: torque, picture: "a door with a handle", film: machines-2-the-gear, why: "drift from the bar picture"}
```

**The depth ladder** for `taught.depth`:

| Depth | Meaning |
|---|---|
| `mention` | Named, no explanation. Only allowed if the concept is `solid`. |
| `refresh` | The one-liner + picture + card, at most 5 s (principle 1). |
| `introduce` | First full teaching: concrete case, picture, literal definition, name, the metaphor's mapping and breaks. |
| `deepen` | A new layer on a known concept: a number, a consequence, a failure. Opens with a refresh. |
| `reteach` | A from-scratch repeat of an already-taught concept. Always a lint warning. |

### 3.2 How each stage uses it

1. **Ideation and brief.** List the concepts the film needs. For each, look up the map and classify it:
   - **NEW:** not on the map. Teach it here at `introduce`, and check that its `needs` are covered.
   - **KNOWN:** `solid`. Refresh, or just use it.
   - **FRAGILE:** taught once. Use a question-pause-answer refresh.
   - **DEEPEN:** a new layer.
   - **COLLIDES:** a homonym. Add a contrast clause.
   - **FAR:** a prerequisite the channel never taught. Teach the minimum here, or cut it.

   Check that the NEW concepts sit one step past what the course has built (the outer fringe, 2.6). More than 3-4 NEW concepts in one act is the attention skill's load limit.
2. **Script** (narration skill). Write refreshers from `one_line` verbatim or near-verbatim, and put the canonical picture in the `{visual note}`. Rules:
   - Any explanation of a KNOWN concept longer than two beats is a `reteach` and needs a reason.
   - No deferral phrases (principle 7).
   - Each `introduce` states the literal `definition` in plain words after the concrete case. The metaphor's mapping is said once.
3. **Shots and scenes.** Reuse the `picture.asset`. Deepening may add to the picture (pages, a dumbwaiter) but never replace it. A new picture for a mapped concept needs an entry in `retired_pictures` with the reason.
4. **Packaging.** Write the "Builds on:" line in the description from the film's KNOWN and FRAGILE concepts' `taught[0].film` URLs. Put cards at each refresh beat. Name chapters after concepts. The end screen points to the film that the most-needed next concept comes from (or the next in the course).
5. **After publishing.** Append `taught`, `used` and `retrieved` rows with beats and timestamps. Recompute each concept's `status`, and record `can_do` and the URL. Read the retention curve at each refresh timestamp and the film's returning-viewer share (open questions, section 5).

### 3.3 A lint, later (`skills/teaching/scripts/`)

A `knowledge_map.py <film>` check could:
- parse `script.md` for every `term` and `say_also` in the map;
- flag synonyms used for a mapped term that aren't in `say_also`;
- flag a KNOWN concept explained over more than two beats (`reteach`);
- flag a mapped concept whose visual note doesn't mention its `picture.object` keywords;
- flag homonyms without a contrast clause on first use;
- flag deferral phrases;
- flag NEW terms used before their `introduce` beat;
- list `stale` concepts the film could give a job to.

The owner's critique becomes checkable, not just advice.

### 3.4 Seed entries from an audit

A channel's first knowledge map is seeded from the audit of its earlier films: for each concept, first taught, the canonical picture to adopt, and the issue found (re-taught, redrawn, a homonym, deferred). Each channel's seed table is kept with its audits (`channels/<id>/audits/teaching-examples.md`) and the map itself is `channels/<id>/knowledge.md`.

---

## 4) Myths and overclaims

| Claim | Status | Evidence |
|---|---|---|
| "Every film must re-explain everything, because newcomers might not have seen the earlier ones" | **Over-cautious.** Re-teaching costs returners (expertise reversal, reverse cohesion). A one-line refresher plus a card serves newcomers. | C10✓, C11✓, C45✓, C46✓, C48✓ |
| "Viewers watched the last film, so we can build on it freely" | **False for YouTube.** Most watch time comes from recommendations; even committed MOOC learners skip and jump around. | C59~, C32✓, C34~ |
| "A spiral curriculum means covering the topic again each time" | **Misreading.** A spiral needs deepening, each encounter building on the last; repetition alone isn't a spiral. | C02~ |
| "Advance organizers boost learning a lot" | **Small to moderate and conditional.** The strongest case is unfamiliar material, missing prerequisites and transfer tests. The early literature had nulls. | C04✓, C05✓ |
| "Knowledge is power: viewers who know more learn more" | **Not on average.** Prior knowledge predicts final level (r ≈ .53), not gains (r ≈ −.06, very wide spread). It can interfere. | C08✓, C09✓ |
| "Tell them what you'll teach, teach it, tell them what you taught" | **Weak as stated.** Listing objectives helps targeted learning and can reduce the rest. Repeating statements is restudy, which raises confidence more than retention. | C39~, C27✓ |
| "Saying 'remember this, it matters later' makes it stick" | **No support.** Unfinished items aren't better remembered (Zeigarnik, attention C18). Retrieval at the moment of use is what helps. | attention C18✓, C22✓, C28✓ |
| "A recap at the start helps everyone" | **Craft claim without experimental support.** Long recaps are skipped (Skip Recap) and delay the hook. Brief reminders woven into the story are the serial-TV direction. | C42~, C60~ |
| "Bingeing the whole playlist is the best way to learn" | **Short-term only.** In one small study, better at 24 h and worse at 140 days. | C21✓ |
| "Some viewers are visual learners, so show them a second picture" | **Myth (learning styles).** No credible meshing evidence. | C35✓ |
| "A big on-screen concept map makes the course clear" | **Weak for viewers.** Studying a provided map helps modestly, constructing one helps more, and big viewer-facing maps were retired at Khan. On screen it adds visual load. | C12✓, C13~, C52~ |
| "Repetition helps comprehension, as with Blue's Clues" | **True for preschoolers rewatching an episode.** That doesn't transfer to 18-20-year-olds hearing the same explanation again in a new film. | C30✓, C11✓ |
| "Varying the metaphor keeps it fresh" | **Costly.** Each new metaphor restarts the comparison; a repeated one becomes a usable category. | C38✓, C36~ |

---

## 5) Open questions (for the skill and for our analytics)

1. **What share of a film's viewers saw the film it builds on?** Measure:
   - returning viewers per video (YouTube Analytics audience segments, C58);
   - click-through on the "Builds on" card;
   - traffic from the end screen and playlist vs browse and suggested.

   Until we have data, design for a mostly-new audience with a returning minority.
2. **Do refreshers cost retention?** Compare the retention curve at each refresh timestamp with the film's baseline. If a refresh dips, shorten it or fold it into action. If it's flat, the one-line budget is right.
3. **How long can the question-pause-answer callback be before it reads as a stall?** The 1.5 s pause is a guess from the covert-retrieval procedure, which ensured retrieval happened. Test 1 s vs 2 s in an animatic with fresh-context reviewers.
4. **When does a concept become `solid`?** "Taught + used or retrieved in two later films" is a heuristic, not a finding. Revisit it once we have comment-based evidence (viewers using the term correctly).
5. **Spoken synonyms.** We found no direct test of whether inconsistent terms for one referent confuse novices. One multi-document study found varied terms could prompt *more* elaboration. Our rule (one name plus listed `say_also`) is a cautious default.
6. **Do the words Shorts work as spaced retrieval?** Unknown. Track whether Shorts viewers who later watch the film retain better (comments, quiz posts), or at least whether they drive returning views.
7. **Course-map strip.** Does a 2-second "you are here" picture help teens orient, or is it noise? Test it in the animatic panel.
8. **Mid-course entry.** Should each course's films carry a self-contained 20-second "entry ramp" chapter for search arrivals (named in chapters so returners can skip it)? This trades one chapter against refreshers spread through the film. No evidence either way.

---

## 6) Sources

| ID | Source | URL | Kind | Checked |
|---|---|---|---|---|
| C01 | Bruner, J. S. (1960). *The Process of Education*. Harvard University Press | https://infed.org/mobi/jerome-bruner-and-the-process-of-education/ ; https://files.eric.ed.gov/fulltext/EJ1286824.pdf | A/P (book) | ~ secondary quotes only |
| C02 | Harden, R. M. (1999). What is a spiral curriculum? *Medical Teacher* 21(2), 141-143 | https://doi.org/10.1080/01421599979752 | P | ~ abstract-level secondary |
| C03 | Ausubel, D. P. (1960). The use of advance organizers in the learning and retention of meaningful verbal material. *J. Educational Psychology* 51, 267-272 | https://doi.org/10.1037/h0046669 | D | ✓ abstract/opening (OpenAlex) |
| C04 | Luiten, J., Ames, W., & Ackerson, G. (1980). A meta-analysis of the effects of advance organizers on learning and retention. *AERJ* 17(2), 211-218 | https://doi.org/10.3102/00028312017002211 | D (meta) | ✓ abstract; effect sizes ~ secondary |
| C05 | Mayer, R. E. (1979). Can advance organizers influence meaningful learning? *Review of Educational Research* 49(2), 371-383; and Twenty years of research on advance organizers. *Instructional Science* 8, 133-167 | https://doi.org/10.3102/00346543049002371 ; https://doi.org/10.1007/BF00117008 | D (review + experiments) | ✓ RER abstract; Instr. Sci. ~ |
| C06 | Hartley, J., & Davies, I. K. (1976). Preinstructional strategies: pretests, behavioral objectives, overviews and advance organizers. *Review of Educational Research* 46(2), 239-265 | https://doi.org/10.3102/00346543046002239 | D (review) | ✓ abstract opening |
| C07 | Bransford, J. D., & Johnson, M. K. (1972). Contextual prerequisites for understanding. *J. Verbal Learning and Verbal Behavior* 11, 717-726 | https://doi.org/10.1016/S0022-5371(72)80006-9 | D | ~ abstract via secondary |
| C08 | Simonsmeier, B. A., Flaig, M., Deiglmayr, A., Schalk, L., & Schneider, M. (2022). Domain-specific prior knowledge and learning: A meta-analysis. *Educational Psychologist* 57(1), 31-54 | https://doi.org/10.1080/00461520.2021.1939700 ; https://www.uni-trier.de/fileadmin/fb1/prof/PSY/PAE/Team/Schneider/SimonsmeierEtAl_2021.pdf | D (meta, 8,776 ES) | ✓ accepted manuscript read |
| C09 | Brod, G. (2021). Toward an understanding of when prior knowledge helps or hinders learning. *npj Science of Learning* 6, 24 | https://doi.org/10.1038/s41539-021-00103-w | P (commentary) | ✓ opening text |
| C10 | McNamara, D. S., Kintsch, E., Songer, N. B., & Kintsch, W. (1996). Are good texts always better? *Cognition and Instruction* 14(1), 1-43 | https://doi.org/10.1207/s1532690xci1401_1 | D | ✓ abstract |
| C11 | Kalyuga, S., Ayres, P., Chandler, P., & Sweller, J. (2003). The expertise reversal effect. *Educational Psychologist* 38(1), 23-31 | https://doi.org/10.1207/S15326985EP3801_4 | D (review) | ✓ abstract |
| C12 | Nesbit, J. C., & Adesope, O. O. (2006). Learning with concept and knowledge maps: A meta-analysis. *Review of Educational Research* 76(3), 413-448 | https://doi.org/10.3102/00346543076003413 ; https://www.sfu.ca/~jcnesbit/articles/nesbitadesope2006.htm | D (meta) | ✓ abstract; subgroup d ~ |
| C13 | Schroeder, N. L., Nesbit, J. C., Anguiano, C. J., & Adesope, O. O. (2018). Studying and constructing concept maps: a meta-analysis. *Educational Psychology Review* 30, 431-455 | https://doi.org/10.1007/s10648-017-9403-9 | D (meta) | ~ g = 0.58 from secondary |
| C14 | McTighe, J., & Wiggins, G. Understanding by Design Framework (ASCD white paper) | https://jaymctighe.com/wp-content/uploads/2024/10/UbD-White-Paper.pdf | P | ✓ full text read |
| C15 | Gagné, R. M. (1962, 1968). Learning hierarchies; White, R. T. (1973-1976) on validating hierarchies | https://apps.dtic.mil/sti/pdfs/ADA083732.pdf ; https://doi.org/10.1007/BF00052420 | D/P | ~ secondary |
| C16 | Doignon, J.-P., & Falmagne, J.-C. (1999). *Knowledge Spaces*; Falmagne & Doignon (2015). Knowledge spaces and learning spaces | https://arxiv.org/abs/1511.06757 ; https://en.wikipedia.org/wiki/Knowledge_space | A (formal theory) | ~ |
| C17 | Cepeda, N. J., Pashler, H., Vul, E., Wixted, J. T., & Rohrer, D. (2006). Distributed practice in verbal recall tasks. *Psychological Bulletin* 132(3), 354-380 | https://doi.org/10.1037/0033-2909.132.3.354 | D (meta, 839 assessments) | ~ abstract via search |
| C18 | Cepeda, N. J., Vul, E., Rohrer, D., Wixted, J. T., & Pashler, H. (2008). Spacing effects in learning: A temporal ridgeline of optimal retention. *Psychological Science* 19(11), 1095-1102 | https://www.evullab.org/pdf/CepedaVulRohrerWixtedPashler-PS-2008.pdf | D | ✓ PDF abstract and intro read |
| C19 | Latimier, A., Peyre, H., & Ramus, F. (2021). A meta-analytic review of the benefit of spacing out retrieval practice episodes on retention. *Educational Psychology Review* 33, 959-987 | https://doi.org/10.1007/s10648-020-09572-8 | D (meta) | ~ g = 0.74 from secondary |
| C20 | Murre, J. M. J., & Dros, J. (2015). Replication and analysis of Ebbinghaus' forgetting curve. *PLOS ONE* 10(7) | https://doi.org/10.1371/journal.pone.0120644 | D (replication) | ✓ abstract |
| C21 | Horvath, J. C., Horton, A. J., Lodge, J. M., & Hattie, J. A. C. (2017). The impact of binge watching on memory and perceived comprehension. *First Monday* 22(9) | https://firstmonday.org/ojs/index.php/fm/article/view/7729 | D (N = 51) | ✓ abstract |
| C22 | Rowland, C. A. (2014). The effect of testing versus restudy on retention: a meta-analytic review. *Psychological Bulletin* 140(6), 1432-1463 | https://doi.org/10.1037/a0037559 | D (meta) | ✓ abstract; g and moderators ~ secondary |
| C23 | Adesope, O. O., Trevisan, D. A., & Sundararajan, N. (2017). Rethinking the use of tests: a meta-analysis of practice testing. *Review of Educational Research* 87(3), 659-701 | https://doi.org/10.3102/0034654316689306 | D (meta) | ✓ abstract |
| C24 | Yang, C., Luo, L., Vadillo, M. A., Yu, R., & Shanks, D. R. (2021). Testing (quizzing) boosts classroom learning. *Psychological Bulletin* 147(4), 399-435 | https://doi.org/10.1037/bul0000309 | D (meta, 222 studies) | ✓ abstract |
| C25 | Agarwal, P. K., Nunes, L. D., & Blunt, J. R. (2021). Retrieval practice consistently benefits student learning. *Educational Psychology Review* 33, 1409-1453 | https://doi.org/10.1007/s10648-021-09595-9 | D (systematic review) | ✓ abstract |
| C26 | Pan, S. C., & Rickard, T. C. (2018). Transfer of test-enhanced learning: meta-analytic review and synthesis. *Psychological Bulletin* 144(7), 710-756 | https://doi.org/10.1037/bul0000151 | D (meta) | ✓ abstract |
| C27 | Roediger, H. L., & Karpicke, J. D. (2006). Test-enhanced learning. *Psychological Science* 17(3), 249-255 | https://doi.org/10.1111/j.1467-9280.2006.01693.x | D | ✓ abstract |
| C28 | Smith, M. A., Roediger, H. L., & Karpicke, J. D. (2013). Covert retrieval practice benefits retention as much as overt retrieval practice. *JEP: LMC* 39(6), 1712-1725 | https://doi.org/10.1037/a0033569 | D | ✓ abstract |
| C29 | Dunlosky, J., Rawson, K. A., Marsh, E. J., Nathan, M. J., & Willingham, D. T. (2013). Improving students' learning with effective learning techniques. *Psychological Science in the Public Interest* 14(1), 4-58 | https://doi.org/10.1177/1529100612453266 | D (review) | ✓ abstract; utility ratings ~ |
| C30 | Crawley, A. M., Anderson, D. R., Wilder, A., Williams, M., & Santomero, A. (1999). Effects of repeated exposures to a single episode of *Blue's Clues*. *J. Educational Psychology* 91(4), 630-637 | https://doi.org/10.1037/0022-0663.91.4.630 | D | ✓ abstract |
| C31 | Fisch, S. M. (2000). A capacity model of children's comprehension of educational content on television. *Media Psychology* 2(1), 63-91 | https://doi.org/10.1207/S1532785XMEP0201_4 | D/A (model + review) | ✓ abstract |
| C32 | Guo, P. J., & Reinecke, K. (2014). Demographic differences in how students navigate through MOOCs. *L@S 2014* | https://pg.ucsd.edu/publications/edX-MOOC-demographics-and-navigation_LAS-2014.txt | D (140,546 students) | ✓ full text |
| C33 | Kim, J., Guo, P. J., Seaton, D. T., Mitros, P., Gajos, K. Z., & Miller, R. C. (2014). Understanding in-video dropouts and interaction peaks in online lecture videos. *L@S 2014* | https://doi.org/10.1145/2556325.2566237 | D (862 videos) | ✓ abstract + text |
| C34 | Kizilcec, R. F., Piech, C., & Schneider, E. (2013). Deconstructing disengagement. *LAK 2013* | https://doi.org/10.1145/2460296.2460330 | D | ~ abstract; category names from background |
| C35 | Pashler, H., McDaniel, M., Rohrer, D., & Bjork, R. (2008). Learning styles: concepts and evidence. *Psychological Science in the Public Interest* 9(3), 105-119 | https://doi.org/10.1111/j.1539-6053.2009.01038.x | D (review) | ✓ abstract |
| C36 | Ainsworth, S. (2006). DeFT: a conceptual framework for considering learning with multiple representations. *Learning and Instruction* 16(3), 183-198 | https://doi.org/10.1016/j.learninstruc.2006.03.001 | D/P (framework) | ~ abstract opening via repository |
| C37 | Seufert, T. (2003). Supporting coherence formation in learning from multiple representations. *Learning and Instruction* 13(2), 227-237 | https://doi.org/10.1016/S0959-4752(02)00022-1 | D | ~ abstract via secondary; disputed by a reanalysis |
| C38 | Bowdle, B. F., & Gentner, D. (2005). The career of metaphor. *Psychological Review* 112(1), 193-216 | https://doi.org/10.1037/0033-295X.112.1.193 | D (3 experiments + theory) | ✓ abstract |
| C39 | Duchastel, P. C., & Brown, B. R. (1974). Incidental and relevant learning with instructional objectives; Klauer, K. J. (1984). Intentional and incidental learning with instructional texts: a meta-analysis | https://synapsesocial.com/papers/W2059101856 | D | ~ secondary |
| C40 | Matuschak, A., & Nielsen, M. Quantum Country working notes: "readers reliably develop detailed retention for embedded questions" | https://notes.andymatuschak.org/zRxhtQqHvLpatPLB4BvzMRB | D/P (self-published log data) | ✓ page read |
| C41 | Matuschak, A. (2019). Why books don't work | https://andymatuschak.org/books/ | P | ✓ page read |
| C42 | Mittell, J. (2015). *Complex TV*, "Comprehension" chapter; Bisoni, C. (2016). *The TV Recap: Knowledge, Memory, and Complex Narrative Orientation*. Routledge | https://scalar.usc.edu/works/complex-television/comprehension ; https://cris.unibo.it/handle/11585/561724 | P (media studies) | ~ (site errored; search-indexed text and abstract only) |
| C43 | Carpenter, S. K., Pan, S. C., & Butler, A. C. (2022). The science of effective learning with spacing and retrieval practice. *Nature Reviews Psychology* 1, 496-511 | https://doi.org/10.1038/s44159-022-00089-1 | D (review) | ~ |
| C44 | Carnegie Mellon Eberly Center. Principles of learning (from Ambrose et al., *How Learning Works*, 2010) | https://www.cmu.edu/teaching/principles/learning.html | P | ✓ page read |
| C45 | 3Blue1Brown. Gradient descent, how neural networks learn (lesson text, Deep Learning ch. 2) | https://www.3blue1brown.com/lessons/gradient-descent | P (creator's own text) | ✓ page read |
| C46 | 3Blue1Brown. Attention in transformers (lesson text, Deep Learning ch. 6) | https://www.3blue1brown.com/lessons/attention | P | ✓ page read |
| C47 | 3Blue1Brown. FAQ: advice for making math videos (SoME) | https://www.3blue1brown.com/faq/ | P | ✓ page read |
| C48 | StatQuest (J. Starmer). Neural Networks Pt. 2: Backpropagation Main Ideas, video description | https://www.youtube.com/watch?v=IN2XmBhILt4 | P | ✓ description text fetched |
| C49 | StatQuest video index | https://statquest.org/video_index.html | P | ✓ page read |
| C50 | Karpathy, A. Neural Networks: Zero to Hero (course page) | https://karpathy.ai/zero-to-hero.html | P | ✓ page read |
| C51 | Welch, S. (2015). Imaginary Numbers Are Real, Part 1 (series announcement) | https://stephen-welch-jzec.squarespace.com/blog/2015/8/28/imaginary-numbers-are-real-part-1-introduction | P | ~ search-indexed |
| C52 | Khan Academy support: "What happened to the knowledge map?"; Campus Technology (2013) on missions | https://support.khanacademy.org/hc/de/community/posts/360058025692/comments/360012904612 ; https://campustechnology.com/articles/2013/09/26/khan-adds-personal-tutoring-to-help-identify-skills-gap.aspx | P | ~ |
| C53 | YouTube Help. Add cards to videos | https://support.google.com/youtube/answer/6140493 | O | ✓ |
| C54 | YouTube Help. Add end screens to videos | https://support.google.com/youtube/answer/6388789 | O | ✓ |
| C55 | YouTube Help. Create a series playlist | https://support.google.com/youtube/answer/6084043 | O | ✓ |
| C56 | YouTube Help. Video chapters | https://support.google.com/youtube/answer/9884579 | O | ✓ |
| C57 | YouTube Help. Create a Course in YouTube Studio | https://support.google.com/youtube/answer/15128409 | O | ✓ |
| C58 | YouTube Help. Understand new, casual and regular viewers | https://support.google.com/youtube/answer/10246996 | O | ✓ |
| C59 | Mohan, N. (CES 2018): recommendations drive more than 70% of watch time (Tubefilter; Variety guest column) | https://www.tubefilter.com/2018/01/11/youtube-most-watch-time-driven-by-recommendations/ | O (exec statement via press) | ~ |
| C60 | Channel News (2017). Netflix trials Skip Intro and Skip Recap buttons | https://www.channelnews.com.au/netflix-trials-skip-intro-button-for-shows/ | A | ~ |

**Repo evidence cited** (not sources in the table):

- The first channel's scripts, prerequisites files and `pillars.md` (paths in its `channels/<id>/audits/teaching.md`).
