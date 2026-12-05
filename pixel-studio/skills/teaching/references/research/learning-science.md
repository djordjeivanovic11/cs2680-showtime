# Research L: how people learn from an explanation (for narrated, animated explainers)

Researched 2026-11-07. For the `teaching` skill, written after the owner's critique of a channel's first four films. It covers what happens in a viewer's head while an explanation plays, and what makes it land:
- prior knowledge and schemas;
- cognitive load (element interactivity, the transient-information effect, segmenting, worked examples, expertise reversal);
- analogy, metaphor and concreteness;
- generative learning (self-explanation, prediction, pretesting);
- retrieval, spacing and cumulative learning across a channel;
- misconceptions and conceptual change;
- feedback, insight ("aha") and the cost of delaying the answer;
- how much repetition helps (redundancy, restating, summaries);
- why felt clarity is not learning.

Not repeated here, because the repo already has them: Mayer's multimedia principles, the curse of knowledge, Muller's misconception videos, the jargon studies (Shulman 2020, Cruz & Lombrozo 2025) and seductive details at a basic level, all in [../../../narration/references/research.md](../../../narration/references/research.md). Also not repeated: curiosity and information gaps (C01-C06), the Zeigarnik meta-analysis (C18), given-new (C30), Cowan's 4 chunks (C34), the prequestion meta-analysis (C36) and interpolated tests (C38), all in [../../../attention/references/research/curiosity-story-audience.md](../../../attention/references/research/curiosity-story-audience.md). They are cited by their IDs where they matter.

**Tag legend.** `[D 2022 L01✓]`:
- **Type:** D = data (an experiment, meta-analysis or review of experiments); P = practitioner (a teacher, creator or textbook, in their own words); A = anecdote.
- **Year:** the year the source was published.
- **Lnn:** the ID in the sources table.
- **Verification:** ✓ = I opened the primary text (full PDF, or the publisher or indexed abstract) and checked the number or wording. ~ = checked only through abstracts seen in search, or through secondary summaries. Re-check any ~ claim before it is quoted on screen.

**Caveat for every section.** Nearly all of this evidence comes from students learning school or university material from text, lectures or short lab videos, usually tested within a week. None of it tests a 6-8 minute pixel-art film watched once, for fun, on YouTube. The "this means" lines are inferences from that evidence, not measured results for our format.

---

## 0) Diagnosis: the owner's six critiques, in the evidence's terms

| Owner's critique (2026-11-07) | What the evidence calls it | Main sources |
|---|---|---|
| (1) No continuity; every film starts from zero | Prior knowledge drives what is learned. Spaced, cued retrieval of earlier material is the strongest memory tool known. Re-explaining in full to someone who already knows it is redundancy (expertise reversal). | L01, L02, L03, L05, L06, L14, L17-L19 |
| (2) Metaphors that never land; no definition of prefill | Learners rarely map an analogy onto the target unless the mapping is made explicit. Analogies breed misconceptions when their limits go unsaid. A concept needs a definition and examples together, and the concrete version has to fade into the real thing. | L38-L47 |
| (3) "Keep a note, we'll come back to it" | A short wait for the answer to a question the viewer cares about can help. A label to hold with no question attached is only load. Its meaning arrives minutes later, after the spoken trace has faded. Unfinished things are not remembered better (C18). | L28-L31, L51, C02, C18 |
| (4) Pauses, rephrasing and summing up should let things land | Segmenting and pauses help (small to medium effects). Spaced, varied restatement beats an immediate echo. A short summary at the end of a segment helps recall. | L17, L53, L54, L57-L59 |
| (5) Overly repetitive | Massed repetition feels effective but adds little. Verbatim redundancy (the same words twice, or on-screen text identical to the voice) hurts. | L14, L17, L20, L57, L58 |
| (6) Visuals too much without the voice guiding | Coherence and signalling, and the transient-information effect. The voice must say where to look. | L51, L55, L56 |

---

## 1) Ranked principles (evidence strength × usefulness for writing and animating narration)

1. **Land every concept in literal terms. A metaphor is a bridge to the real mechanism, not a destination.** People seldom apply an analogy unless someone shows them how it maps. In Gick & Holyoak's classic study, few solvers used a story that held the answer until they were told to (about 10-30% without the hint, about 75-90% with it, in secondary summaries) `[D 1980 L38~]`. Teachers whose analogies work keep the source and the target visible together, gesture between them, and say where the analogy breaks `[D 2015 L41✓]` `[D 2007 L40✓]`. A single analogy pushes learners toward a reduced, wrong model of a complex idea `[D 1989 L42~]`. Learning a concept takes its definition plus examples, not either one alone `[D 2015 L47~]`. A concrete picture should fade into the real thing (concreteness fading) `[D 2014 L45~]`.
   *This means for our scripts:* every metaphor beat is followed, within a few seconds, by a literal beat that says what actually happens, in plain words and with the real objects named. Then the name. Then, if it matters, where the metaphor fails.
   - **Before (a past film):** "Reading your whole prompt at once is called prefill." (a printing press slams down)
   - **After:** "Before the model writes anything, it reads your whole prompt in one pass, every token side by side on the chip. For each token it saves a few lists of numbers it will need for every word it writes later. That first pass is called prefill. The press is the picture: one slam, the whole page. But a press only copies. Prefill computes."

2. **Pay off in the same beat. Never hand the viewer a label to carry without its meaning.** Curiosity raises memory for the answer, and people will wait seconds for an answer they want (C02, C03). In one study a 2-8 s delay before the answer helped memory, but only for questions people were curious about `[D 2014 L30~]`. What drives learning is the gap between the reward expected and the information received (an "information prediction error") `[D 2016 L31✓]`. When the answer is postponed to the end of a session, a failed attempt stops helping for weakly meaningful material `[D 2013 L28✓]`. The benefit survives a delay only for rich, meaningful questions `[D 2014 L29~]`. Unfinished items are not remembered better (C18). Spoken words fade within seconds, so whatever the viewer must hold costs working memory `[D 2011 L51~]`.
   *This means for our scripts:* a deferred **answer to a vivid question** is fine for seconds to a minute ("Which is faster? Watch."). A deferred **meaning** is never fine ("Hold on to prefill. It comes back.").
   - **Before (a past film):** "Something about writing is slow. Keep that clue."
   - **After:** "Writing is slow because every new token means hauling the whole model out of memory again." Then, later in the film: "Remember the haul? Now thirty people share it." That is a callback with a one-line re-cue, not a promise.

3. **Give the context before the content, and build on what the viewer already knows.** In the "laundry" study, listeners who got the topic or the picture *before* a passage recalled about twice as much as those who got it after or never. Context given after did not help `[D 1972 L03~]`. Across 8,776 effect sizes, prior knowledge correlated r = .53 with what people knew after instruction. It barely predicted *gains* (r = −.06), with a wide spread, so prior knowledge helps or hurts depending on how instruction uses it `[D 2022 L01✓]`. Weak readers who knew baseball out-recalled strong readers who didn't `[D 1988 L02~]`. Expert teachers open a lesson with a short review of previous learning `[P 2012 L06✓]`.
   *This means for our scripts:* say what a thing is for, and what it connects to, *before* its details. Open each act by reactivating the one piece of prior knowledge the act depends on.
   - **Before:** "The KV cache grows with every token."
   - **After:** "Every new token has to look back at every token before it. To skip redoing that work, the model keeps notes on each earlier token. Those notes are the KV cache. They grow with every token."

4. **A channel is a course: treat earlier films as spaced retrieval, not as a script to repeat.** Retrieving beats rereading. In Roediger & Karpicke, students who restudied recalled more after 5 minutes. A week later, those who had tested themselves recalled 61% against 40%, even though the restudy group felt more confident `[D 2006 L14✓]`. Practice testing and distributed practice are the only two techniques rated "high utility" in the standard review `[D 2013 L20✓]`. Spaced study beats massed study across 839 assessments in 184 articles. The best gap grows with how long you want the memory to last `[D 2006 L17✓]`, at about 20-40% of a one-week horizon `[D 2008 L18~]`. A review lecture 8 days after the first one beat a review 1 day after, five weeks later, including for application questions and items never reviewed `[D 2015 L19~]`. Expert teachers add weekly and monthly reviews `[P 2012 L06✓]`. For viewers who already know the material, re-explaining it in full is redundant and can hurt `[D 2007 L05✓]` `[D 1996 L04~]`.
   *This means for our scripts:* when a film reuses an idea from an earlier film, give a one-line cue that a returning viewer can answer in their head and a new viewer can follow. Bring back the same picture from the earlier film. Then move on. Don't skip the cue, and don't re-lecture.
   - **Before (two failure modes):** "Because of the KV cache, of course…" (assumes it), or a 40-second re-explanation of tokens (re-teaches it).
   - **After:** "In the first film we watched the model write one token at a time, one chunk of a word per step. {the film-1 tile row returns} Keep that loop in your head. It explains this whole film." Note that "keep" here refers to something already understood, not a promise.

5. **Felt clarity is not learning. Test understanding with someone who hasn't seen the script.** A fluent lecturer raised how much students *thought* they learned, not how much they did `[D 2013 L11~]`. Students in active physics classes learned more but felt they learned less `[D 2019 L12~]`. A force video built on two misconceptions was as "understood" as the correct one, but left 65% vs 35% misconception answers and less correct knowledge (partial η² = .48 and .21). That is an illusion of understanding `[D 2022 L09✓]`. Learners prefer on-screen text identical to the narration, even though it teaches worse `[D 2013 L57✓]`. Restudy breeds confidence that testing doesn't `[D 2006 L14✓]`. A short follow-up task after a video cut the illusion (d = 0.69) `[D 2025 L10✓]`.
   *This means for our scripts:* "it reads clearly" is never the gate. The gate is a fresh-context teach-back: "Without the metaphor, what is prefill and why is it fast?" If the reviewer can only repeat the metaphor ("it's like a printing press"), the beat failed.

6. **Name the wrong idea out loud, show it fail, then give the right one.** Refutation texts beat ordinary expository texts (g = 0.41 overall and 0.36 against expository text; 44 comparisons, N = 3,869; g = 0.28 after a bias adjustment) `[D 2022 L36✓]`. Misconceptions that feel like everyday experience are rated *easier* to understand than the truth `[D 2022 L09✓]`. Robust misconceptions need a change of category, not a corrected fact (e.g. "the model is looking things up" → "the model is computing a probability") `[D 2008 L37~]`. Errors held with high confidence are the ones most often corrected after feedback (the hypercorrection effect, widely replicated; the errors creep back after about a week) `[D 2001 L35~]`.
   *This means for our scripts:* for each film, list the 1-3 beliefs a smart 19-year-old brings. State one as the viewer would, break it with a picture, then explain. (This is Muller's finding; see narration research §5.)
   - **Before:** "Quantization stores each weight in fewer bits."
   - **After:** "You'd think fewer bits means less work, so everything gets faster. Reading your prompt took exactly as long. {two carts tie} Here's why: reading a prompt was never waiting on memory. It was waiting on math."

7. **Make the viewer predict before the reveal, but with a concrete choice and a fast answer.** Self-explanation prompts beat no prompt (g = 0.55, 69 effects, about 5,900 learners). They also beat *being given* an explanation (g = 0.35) `[D 2018 L23✓]`. Pretests during a 26-minute recorded lecture reduced mind wandering and raised final scores (79% vs 72%). The gain was specific to the pretested content (d = 0.82); untested content didn't improve `[D 2020 L27✓]`. Another study found broader benefits with a short video `[D 2017 L26~]`. Insight memory comes from *generating* a correct answer, feeling sure of it, and enjoying it `[D 2020 L33✓]`. Caveat: all of these needed an actual response. Whether a silent guess during a pause works is untested (open question 1).
   *This means for our scripts:* pose the prediction as a visible two- or three-way choice, give it a beat of silence, then reveal within seconds.
   - **Before:** "Prefill ran about thirteen times faster than decode."
   - **After:** "Reading a thousand tokens of prompt, or writing a thousand tokens of answer. Which is faster? {two lanes ready; pause 1.5s} Reading. About thirteen times faster."

8. **One new idea at a time, then a pause while the picture holds the result.** Segmenting helps, with small-to-medium effects on retention and transfer across 56 studies (88 comparisons), and it lowers cognitive load `[D 2019 L53~]`. Pauses and boundary cues each do part of that work `[D 2010 L54~]`. Spoken explanations are transient: past a certain length, audio plus diagram loses its edge to written text plus diagram, because the words fade before they can be joined up `[D 2011 L51~]`. Animation beat still pictures for short sections and lost the advantage for long ones `[D 2012 L51~]`. Effective teachers present "small amounts of new material at any time" `[P 2012 L06✓]`.
   *This means for our scripts:* after any sentence that carries a new mechanism, write `{pause 0.8-1.5s}` and hold the image of the result. Never put two new terms in one sentence.
   - **Before:** "Prefill builds the KV cache, then decode reads it every step while batching shares the weights."
   - **After:** one of those per beat, each with its picture and a pause.

9. **Repeat by re-encoding, never by echo.** Spaced presentations beat massed ones even when the test is under a minute away (+9 points) `[D 2006 L17✓]`. Massed rereading adds little ("low utility"), and spaced rereading does better `[D 2013 L20✓]`. On-screen text identical to the narration impaired learning. Slightly *reworded* text helped, and heavily different text hurt again `[D 2013 L57✓]`. A few on-screen key words that condense the narration help; full redundant text doesn't `[D 2012 L58~]`.
   *This means for our scripts:* say a key idea once, clearly. Restate it **once**, later (at least one beat apart), in a different form: as a question, a number, or a new picture. On-screen labels are 1-4 key words, never the sentence being spoken.
   - **Before:** "Decode is slow. It's slow because it reads memory. So decode is the slow part."
   - **After:** "Decode is slow because each token means reading the whole model from memory." Then, 30 s later, over a new picture: "Why did the chat stall? The same haul, thirty times over."

10. **The voice leads the eye. The picture shows only what the voice is about.** Signalling helps retention (g ≈ 0.53) and transfer (g ≈ 0.33) `[D 2018 L55~]`. Interesting but irrelevant extras hurt (g ≈ −0.33, 58 studies) `[D 2020 L56~]`. Animation stops helping when too much moves at once `[D 2012 L51~]`. Grant Sanderson: every animation "should have a purpose and reinforce the narration rather than compete with it" (paraphrase of his FAQ) `[P L48✓]`.
    *This means for our scripts:* when a shot holds more than one element, the narration names the element as it appears ("watch the left lane"). An element the voice never mentions is cut or held static.

11. **Teach a mechanism as a worked example, then compare two cases.** Worked examples improve maths performance (g = 0.48) `[D 2023 L61~]`. Unguided discovery loses to explicit instruction (d = −0.38), while guided discovery with feedback, worked examples and elicited explanations wins (d = +0.30) `[D 2011 L49✓]`. Comparing two cases side by side transferred far better than studying the same two cases one after the other `[D 2003 L39~]`. Sanderson: "concrete before abstract", open with the key exercise, "never start with definitions" (they are where an explanation ends) `[P L48✓]`.
    *This means for our scripts:* follow one real token end to end with real numbers before generalising. Then show a contrasting second case (a short prompt against a long one), side by side.

12. **Make the click visible: confirm it, and let it feel certain.** Solutions that came with an "aha" were recalled better two weeks later `[D 2013 L32~]`. The advantage comes from reaching a correct answer, being sure of it, and the pleasure of the moment; a sudden restructuring isn't required `[D 2020 L33✓]`. Induced insight items were recognised better after 24 h (hits .48 vs .39, d = 0.96) `[D 2016 L34✓]`. Information acts as a reward, and the surprise relative to expectation drives memory `[D 2016 L31✓]`.
    *This means for our scripts:* the payoff beat shows the mechanism *working*: the prediction comes true on screen, the number lands. A short, confident line seals it ("That's the whole trick."). Then silence, not a new idea.

13. **End each act with its question answered in one sentence. End the film on the full answer.** Lecturer summaries spliced into the middle and end of lecture videos improved recall `[D 2017 L59✓]` (quasi-experiment, 118 students). Short summaries can beat full text for the main ideas (Mayer et al. 1996 "When less is more", not opened) `[D 1996 L60~]`. The attention skill already phrases recaps as answered questions.
    *This means for our scripts:* at each act break, one sentence: "So why is the first word slow? Because the model has to read your whole prompt first." At the end, the answer to the title's question in one sentence a viewer could repeat to a friend. One summary per act, not a recap after every beat.

14. **Pitch to the viewer you have, and fade the scaffolding as the series advances.** Guidance that helps novices becomes redundant, and can hurt, for viewers who already know the material (the expertise reversal effect) `[D 2007 L05✓]`. High-knowledge readers learned *more* from a less explicit text, which made them do the bridging themselves `[D 1996 L04~]`. Learners with more prior knowledge also benefit more from segmenting `[D 2019 L53~]`.
    *This means for our scripts:* a concept already taught in an earlier film gets the short cue (principle 4) and no new metaphor. Each new film's metaphors go only to *new* ideas. For an 18-20-year-old audience, define the term; don't simplify the idea itself.

---

## 2) Detailed findings

### 2.1 Prior knowledge and schemas: comprehension depends on what the listener brings

**Context must come first.** Bransford & Johnson (1972) read passages that made no sense without a frame. In the best-known version, listeners got a picture of a man serenading through a microphone hung on balloons. Those given the context *before* the passage recalled about 8.0 of 14 idea units. Those given no context recalled 3.6, those given it *after* 3.6, and those given partial context 4.0. The "washing clothes" passage showed the same pattern for a title given before vs after `[D 1972 L03~]` (numbers from teaching summaries; the paper's abstract confirms the direction). *For us:* the frame ("this is about why the first word is slow") goes before the mechanism, never after it as a reveal.

**Knowledge is powerful, but not automatically.** Simonsmeier et al.'s meta-analysis (8,776 effect sizes) found prior knowledge highly stable (pretest-posttest r = .534). Yet its correlation with normalized *gains* was about zero (−.059), with a prediction interval from −.69 to +.62. "This strong variability falsifies general statements such as 'knowledge is power' or 'prior knowledge is negligible'." Prior knowledge helps when instruction connects to it. Wrong prior knowledge (misconceptions) hurts. Demanding instruction widened gaps between high- and low-knowledge learners (a Matthew effect) `[D 2022 L01✓]`. *For us:* referring to earlier films only helps if the reference is *activated* (said, shown, retrieved). Merely having made the earlier film does nothing.

**Topic knowledge can beat general skill.** In Recht & Leslie, poor readers with baseball knowledge out-recalled good readers without it, when reconstructing a half-inning on a model field `[D 1988 L02~]`. Shanahan cautions that the reader groups differed less than claimed. *For us:* a viewer who has seen film 1 is a different viewer. Write cues that let them use what they know.

**Coherence depends on the reader.** McNamara et al. (1996): low-knowledge readers needed highly coherent text, with every bridge spelled out. High-knowledge readers did better on deep questions with a *less* coherent text, because filling the gaps made them process actively `[D 1996 L04~]`. *For us:* returning viewers are hurt by a full re-explanation, and new viewers by a missing bridge. A one-line bridge serves both.

### 2.2 Cognitive load: why one idea at a time, why pauses, why worked examples

**Element interactivity.** Intrinsic load is set by how many elements must be held *together* to understand something (C33). Prefill vs decode, compute-bound vs memory-bound, and batching are highly interactive. Each makes sense only alongside the others, which is why they must be built one at a time on an established base (Mayer's pre-training principle, in the narration research).

**Transient information.** Speech disappears. Leahy & Sweller (2011) found the usual modality advantage (narration + diagram > text + diagram) for short explanations and a *reversal* for long ones `[D 2011 L51~]`. Wong et al. (2012) found animation beat still pictures for short sections but not for long ones (N = 66) `[D 2012 L51~]`. *For us:* narration is our most transient channel. Long chains of reasoning in one breath are the format's worst case. The fixes are short segments, pauses, and a picture that *persists* the result (the picture is the viewer's external memory).

**Segmenting.** A meta-analysis of 56 investigations (88 comparisons) found small-to-medium segmenting effects on retention and transfer, lower overall load, and longer learning time. High-prior-knowledge learners benefited more on retention `[D 2019 L53~]`. Spanjers et al. propose two mechanisms: pauses give time to process the transient information, and boundaries signal the event structure. Their 2012 test (N = 161) found that both pauses and cues contribute, in different ways `[D 2010 L54~]`. *For us:* a `{pause}` after a key line and a sound or visual boundary between ideas are evidence-backed, not decoration. In a one-pass YouTube film the viewer can't pace it, so the script has to pace it for them.

**Worked examples and guidance.** Worked examples beat unguided problem solving (maths meta-analysis g = 0.48) `[D 2023 L61~]`. In Alfieri et al. (164 studies), explicit instruction beat unassisted discovery (d = −0.38), while *enhanced* discovery beat other instruction (d = +0.30): "unassisted discovery does not benefit learners, whereas feedback, worked examples, scaffolding, and elicited explanations do" `[D 2011 L49✓]`. Productive failure (trying a problem before instruction) helps conceptual knowledge (g = 0.36, 53 studies) `[D 2021 L50~]`. But it needs a real, sustained attempt, which a passive viewer doesn't make. *For us:* we explain. We don't leave the viewer to discover. A 1.5 s "guess" is the most we ask (principle 7).

**Expertise reversal.** Kalyuga (2007): "the relative effectiveness of different learning conditions reverses with changes in the level of learner expertise". Information that helps novices becomes redundant for experts and wastes their working memory. Most materials "assume novices as intended learners" `[D 2007 L05✓]`. *For us:* a channel's audience is not a fixed level. It rises across the series, so scaffolding should fade film to film (principle 14).

### 2.3 Analogy, metaphor and concreteness: where the owner's main critique lives

**Analogies don't transfer by themselves.** Gick & Holyoak (1980) gave solvers a military story whose solution (converge small forces from many sides) matched a medical "radiation problem". Without a hint to use the story, few did. Told to use it, most did. Secondary summaries put this at roughly 10-30% without the hint and 75-90% with it, depending on the experiment `[D 1980 L38~]`. Two analogous stories compared together transferred better than one `[D 2003 L39~]`. *For us:* the viewer won't do the mapping. The narration must do it out loud ("the press is prefill; each slam is one pass over the prompt").

**The supports that make analogies work.** Richland, Zur & Holyoak (2007) coded the TIMSS 1999 classroom videos. US teachers used analogies as often as teachers in Hong Kong and Japan, but gave fewer cognitive supports: visual imagery, spatial cues, gestures. Without them "there is no guarantee that... the students are actually benefiting from the analogies" `[D 2007 L40✓]`. Vendetti et al. (2015) list the supports, each of which has a direct animation equivalent `[D 2015 L41✓]`:
1. compare new concepts with previously learned ones;
2. present source and target *simultaneously*;
3. use gestures (for us, motion or a highlight) that "move between the two contexts";
4. highlight similarities *and differences*, and "indicate explicitly where the analogy 'breaks down'";
5. use relational language.

The FAR guide (Focus, Action, Reflection) makes the same steps a teaching routine: check what students know, map shared features and say where the analogy fails, then reflect on whether it worked `[P 2008 L43~]`.

**Analogies can mislead.** Spiro et al. (1989) documented how a single analogy for a complex concept (for example, heart muscle as a rubber band) leads learners to reduce the target to the source's simpler core. Their antidote is several analogies, each covering what the others miss `[D 1989 L42~]`. In a related line of work, a single-word metaphor ("crime is a beast" vs "a virus") shifted readers' proposed solutions `[D 2011 L44~]`. A follow-up with a literal control could not separate a metaphor effect from simple exposure `[D 2014 L44~]`. *For us:* a metaphor imports inferences we didn't choose (a printing press *copies*; a factory has *workers*). The literal beat and the "where it breaks" line exist to cancel the wrong imports.

**Definitions plus examples. Concrete, then abstract.** Rawson et al. (2015): studying illustrative examples improved learning of declarative concepts (key terms with short definitions) more than restudying definitions alone. Classification improved further when definitions were presented with the examples `[D 2015 L47~]`. Concreteness fading moves from a concrete version through an iconic bridge to the abstract form. It is recommended over either concrete-only or abstract-only teaching `[D 2014 L45~]`, though a 2020 review questions how broadly it applies. Kaminski et al. (2008) reported abstract symbols beating concrete examples for transfer `[D 2008 L46~]`. A critical replication showed that better-designed concrete examples did as well or better `[D 2020 L46~]`. *For us:* the sequence for any AI concept is: a concrete picture or metaphor → the explicit mapping → the literal mechanism in plain words → the term → (later) the number or formal version. The term is the label at the end, never the explanation. Feynman's point that knowing the name of a bird tells you nothing about the bird is the folk version of this. Cruz & Lombrozo's finding that jargon makes an explanation feel *more* satisfying while making it harder to follow is the evidence (narration research §5).

**Kulgemeyer's explanation-video framework.** Kulgemeyer & Wittwer (2022) list seven factors of effective explainer videos `[D 2022 L09✓]`:
- structure ("rule-example structure if the learning goal is factual knowledge");
- adaptation to the addressees' "potential knowledge, misconceptions, or interests";
- tools for adaptation (examples, analogies, representations, language);
- minimal explanation;
- highlighting relevance;
- follow-up learning tasks;
- a focus on principles.

Each tool, analogy included, serves adaptation. None replaces the principle.

### 2.4 Generative learning: making a passive viewer do a little thinking

**Self-explanation.** Bisra et al.'s meta-analysis (69 effects, 64 reports, N ≈ 5,917): prompting learners to explain to themselves gave g = .55 [.45, .65] over no prompt. Against learners *given* an instructional explanation it still won, g = .354 (k = 6). "Conceptualize" prompts (define or elaborate a named concept) are one of the coded types `[D 2018 L23✓]`. Wittwer & Renkl's meta-analysis found that adding instructional explanations to worked examples helps only a little, and no more than self-explaining `[D 2010 L08~]`. Their framework paper explains why explanations so often fail: they are not adapted to what the learner knows, they don't focus on principles, and they replace rather than prompt the learner's own thinking `[D 2008 L07~]`. *For us:* the strongest move a film has is to make the viewer *generate* something: a guess, a next step, the reason. We can't collect an answer, so we stage the generation (a visible choice, a beat of silence, a reveal).

**Engagement modes.** In the ICAP framework, learning rises from passive (receiving) to active (manipulating) to constructive (generating inferences) to interactive (co-constructing) `[D 2014 L25~]`. Some experiments have failed to confirm the ordering. Fiorella & Mayer review eight generative strategies: summarizing, mapping, drawing, imagining, self-testing, self-explaining, teaching and enacting `[D 2016 L24~]`. *For us:* video is passive by default. "Imagine you're the chip: which token do you read first?" invites constructive processing at no cost.

**Prequestions in video.** Carpenter & Toftness (2017; N = 85, a 3-segment Easter Island video) found prequestions improved learning of both prequestioned and *non*-prequestioned content. They argue that viewers can't skip ahead in a video, so they attend to all of it `[D 2017 L26~]`. Pan et al. (2020) used a 26-minute recorded lecture. Pretests cut mind wandering and raised the final score, 79% vs 72%. The gain was specific to pretested content (83% vs 72% for the control's same items, d = 0.82). Untested content was unchanged `[D 2020 L27✓]`. A 2018 study with authentic lecture videos and a 2022 study (N = 195) found weaker or null effects. *For us:* ask about the thing you will explain next, not about side facts. The question is only worth its seconds if the explanation answers it directly.

### 2.5 Retrieval, spacing and cumulative learning across a channel

**Testing beats restudy, and feels worse.** Roediger & Karpicke (2006), prose passages. Experiment 1: after a week, the study-test group recalled 56% vs 42% for study-study (d = 0.83). Experiment 2: STTT 61% vs SSST 56% vs SSSS 40% after a week. After 5 minutes the ranking was reversed, and repeated study "increased students' confidence" `[D 2006 L14✓]`. Meta-analyses: practice tests beat restudy and other comparisons (Adesope et al. 2017, 272 effects, N = 15,472) `[D 2017 L15~]`. Testing transfers to new questions and contexts (d ≈ 0.40), but mainly when certain moderators are present (Pan & Rickard 2018, 192 effects) `[D 2018 L16~]`.

**Spacing.** Cepeda et al. (2006): across 839 assessments, spaced presentations beat massed ones. Even with retention intervals under a minute, spacing raised final performance by 9 points. The optimal gap grows with the retention interval `[D 2006 L17✓]`. Cepeda et al. (2008, N > 1,350): the optimal gap is about 20-40% of a one-week horizon and about 5-10% of a one-year horizon `[D 2008 L18~]`. Kapler et al. (2015, N = 169): reviewing a lecture after 8 days beat reviewing after 1 day on a test 5 weeks later. The benefit held for higher-level questions and for items not explicitly reviewed `[D 2015 L19~]`. Willingham's teacher-facing summary gives the older meta-analytic effect as d = .42, and recommends revisiting key ideas over weeks and months and using transitions for quick review `[P 2002 L21✓]`.

**The medium has to do the review.** Matuschak argues books and lectures rest on "transmissionism", the idea that knowledge transfers by being stated, and that readers retain far less than they feel they do. His *Quantum Country* builds spaced review into the medium itself `[P 2019 L22✓]`. Rosenshine's principles, drawn from classroom research, start with "a short review of previous learning" and end with "weekly and monthly review" `[P 2012 L06✓]`.

*For us (cumulative channel design):*
- **Callbacks are reviews.** A one-line cue plus the returning picture, ideally phrased so the returning viewer *retrieves* it ("What did the model do with each token? It wrote one at a time.") rather than rereads it.
- **Spacing across films is free.** Films a week or a month apart are near the optimal gaps for long-term memory, so the core ideas of a series (token, weights, memory vs compute) should recur in every film, each time doing new work.
- **Design for two viewers at once.** The cue must make sense to a newcomer (a one-sentence gist), while costing a returning viewer only a couple of seconds (expertise reversal).
- **Don't assume, and don't re-teach.** Never use an earlier film's term bare ("the KV cache, as we saw…") without the gist, and never re-explain it at full length.

### 2.6 Misconceptions and conceptual change

Refutation text works. Schroeder & Kucera (2022), 44 comparisons, N = 3,869: g = 0.41 [0.30, 0.51]; trim-and-fill adjusted 0.28. Refutation vs expository text: g = 0.36 (k = 30). The effect held across media, with or without images, and when the texts were the same length. It is defined as text that "states a common misconception about a subject, refutes it," and explains the correct idea. The authors caution it is not "the panacea" `[D 2022 L36✓]`. Chi distinguishes false beliefs (fixed by refutation), flawed mental models (need transformation) and category mistakes (need a shift to a new category, which is hard when the learner has no alternative category to shift into) `[D 2008 L37~]`. High-confidence errors are hypercorrected after feedback, an effect attributed to the attention that surprising feedback draws `[D 2001 L35~]`.

*For us:* AI misconceptions are often category mistakes. "It's looking it up", "it understands like a person", "it's a database" all need the new category (a next-token probability machine) built *before* the refutation. The refutation itself should hit a belief the viewer holds with some confidence, which is where the hypercorrection effect works.

### 2.7 Feedback, insight, and whether to delay the payoff

**Feedback content matters most.** Wisniewski, Zierer & Hattie (2020; 435 studies, 994 effects, about 61,000 people) found d = 0.48 overall. Reinforcement or punishment gave 0.24, corrective feedback 0.46, high-information feedback 0.99: "Feedback is more effective the more information it contains." Timing was not tested (earlier reviews were inconsistent) `[D 2020 L52✓]`. *For us:* the "feedback" in a film is the reveal after a prediction. It should explain *why*, not just say right or wrong.

**Insight is rewarding, and it sticks.** Danek et al. (2013): magic-trick solutions accompanied by an Aha! were recalled better two weeks later. Correctness and the aha had independent benefits `[D 2013 L32~]`. Danek & Wiley (2020): the advantage is "the joint consequence of finding correct solutions, the subjective feeling that one has found a correct solution (certainty), and experiencing an emotional pleasurable reaction". It "did not seem to rely on" sudden restructuring `[D 2020 L33✓]`. Kizilirmak et al. (2016) induced insight with solution words for remote-associate puzzles. Recognition 24 h later: hits .48 vs .39, d = 0.955. The fMRI result points to schema congruency and reward-based encoding `[D 2016 L34✓]`. Marvin & Shohamy (2016): information "functions as a reward", and "it is not the absolute value of information that drives learning but... an 'information prediction error'" `[D 2016 L31✓]`.

**Delaying the answer: when it helps and when it hurts.** The evidence splits by what is delayed and for how long.
- **Seconds, for a question the viewer cares about: helps.** Curiosity rises with anticipation (C02), and nearby content is remembered better (C03). Variable 2-8 s delays helped only high-curiosity items `[D 2014 L30~]`. Another study failed to replicate the curiosity interaction.
- **Minutes or hours, after a failed attempt: depends on meaning.** Hays, Kornell & Bjork: "failed tests followed by immediate feedback produced greater retention than did a presentation-only condition. Failed tests followed by delayed feedback, by contrast, did not produce such a benefit" (weakly associated word pairs) `[D 2013 L28✓]`. Kornell (2014): for meaningful trivia, the benefit survived delays of up to 24 h `[D 2014 L29~]`.
- **A label with no question: no evidence it helps at all.** Unfinished items are not remembered better (C18). The label is transient speech (L51), and the viewer has no reason to rehearse it. When it returns minutes later, the viewer has most likely lost it, and the callback lands on nothing.

*Synthesis for one-pass video.* Open a **question** and answer it in seconds to about a minute, with the hard explanation inside the wait (as in the attention skill). Never open a **definition debt**. If a concept matters later, teach it fully now and *retrieve* it later. A film can still hold a big question across acts (the central question). But it pays smaller dividends along the way, and every term it uses is understood the moment it is used.

### 2.8 Repetition: how much helps and how much harms

- **Massed repetition: weak.** Rereading is "low utility", "much less effective" than other techniques. Spaced rereading beats massed `[D 2013 L20✓]`. Restudy feels better and works worse (L14).
- **Spacing works even inside one session.** +9 points even under a minute (L17). In a film, a restatement two or three beats later beats an immediate echo.
- **Verbatim redundancy hurts; slight rewording helps.** Yue, Bjork & Bjork (2013), 2 experiments, an animated star life-cycle lesson. On-screen text identical to the narration impaired learning. "A small amount of discrepancy" helped, "too much discrepancy" hurt as much as identical text, and learners preferred the identical version `[D 2013 L57✓]`. Adesope & Nesbit's meta-analysis found condensed key words helped where full redundant text didn't `[D 2012 L58~]`.
- **Redundancy relative to expertise.** What is useful the first time becomes redundant for someone who knows it (L05). That is the exact mechanism behind "overly repetitive" in a series.
- **Summaries: modest, positive, cheap.** Summaries at the middle and end of lecture videos improved recall over the same videos without them `[D 2017 L59✓]`. Short summaries can teach the main ideas as well as or better than full text `[D 1996 L60~]`.

*Rule of thumb from the evidence:* one clear statement, one later re-encoding in a new form, one act-end summary phrased as an answered question. A fourth occurrence needs a reason (a callback in a later act or film, which is spacing, not repetition).

### 2.9 Why explanations feel clear and still fail (and why agents produce them)

Fluency misleads both learner and teacher. Bjork & Bjork: rereading "can provide a sense of familiarity or perceptual fluency that we interpret as understanding". "Conditions of learning that make performance improve rapidly often fail to support long-term retention and transfer". Desirable difficulties (spacing, interleaving, variation, testing) are desirable only if the learner has the background "to respond to them successfully" `[D 2011 L13✓]`. The same pattern appears for a fluent lecturer (L11), active vs passive classes (L12), explainer videos with misconceptions (L09) and learners' preference for redundant text (L57).

*For agents specifically:* an LLM writer's sense that a beat "explains" prefill is itself a fluency judgment. The narration research already documents the curse of knowledge in LLMs (they overestimate what students know). The fix is an external check: a fresh reviewer with no context answers the comprehension question in literal terms (principle 5). The repo's attention skill states the same rule ("self-rated clarity is worthless").

### 2.10 Practitioners in their own words

- **Grant Sanderson (3Blue1Brown), FAQ** `[P L48✓]`:
  - "Concrete before abstract": open with examples and the key exercise.
  - "Never start with definitions": definitions are where an explanation ends, and teaching order often differs from logical order.
  - "Be visual."
  - Animate only with purpose, reinforcing the narration rather than competing with it.
  - "Know your genre": pacing suits the audience.
- **Andy Matuschak, "Why books don't work"** `[P 2019 L22✓]`: books are "surprisingly bad at conveying knowledge, and readers mostly don't realize it"; "to understand something, you must actively engage with it". The medium itself can schedule review.
- **Barak Rosenshine, "Principles of Instruction"** `[P 2012 L06✓]`:
  - review previous learning first;
  - present "small amounts of new material at any time";
  - check for understanding;
  - give models and worked examples;
  - review weekly and monthly.

  Rosenshine also notes that the most effective teachers taught the basic material first and only then moved to hands-on activities.
- **Derek Muller (Veritasium):** see the narration research. Clear exposition produced confidence without learning, and refuting misconceptions produced the gains.

---

## 3) Myths and overclaims

| Myth | What the evidence says | IDs |
|---|---|---|
| "A good metaphor *is* the explanation" | Learners rarely map analogies on their own. Without explicit mapping and limits, analogies breed misconceptions. A definition plus examples is what teaches the concept. | L38, L40-L42, L47 |
| "If it feels clear, they learned it" | Fluency raises felt learning, not actual learning. Misconception videos feel *easier*. | L09, L11, L12, L14, L57 |
| "Say it three times and they'll remember" | Massed repetition is low utility. Spaced, reworded restatement works. Verbatim echo hurts. | L17, L20, L57 |
| "Open loops are remembered because they're unfinished" (Zeigarnik) | No memory advantage for unfinished tasks (2025 meta-analysis). Curiosity about a *question* helps; an unexplained *label* doesn't. | C18, L28-L30 |
| "Delayed feedback is always better" / "always worse" | Short delays help curious learners. Long delays erase the benefit of a failed attempt unless the material is meaningful. Timing effects are inconsistent overall. | L28-L30, L52 |
| "Prior knowledge always helps" | It predicts outcomes (r = .53) but not gains (r ≈ −.06). It helps only when instruction activates and builds on it, and wrong prior knowledge hurts. | L01 |
| "Concrete is always better" / "abstract is always better" | Kaminski 2008's abstract advantage faded with better concrete examples. Concreteness fading (concrete to abstract) is the best-supported sequence, with doubts about how broadly it applies. | L45, L46 |
| "Let them discover it" | Unassisted discovery loses (d = −0.38). Guided discovery and productive failure need real attempts and feedback. | L49, L50 |
| "Pretesting boosts everything" | The effect is mostly for the pretested content. Authentic-lecture replications are weaker or null. | L26, L27, C36 |
| "The aha needs a sudden restructuring" | The memory benefit comes from correctness + certainty + pleasure. | L33 |
| "Learners have visual or auditory learning styles; match them" | No adequate evidence for the meshing hypothesis. Match the representation to the *content*, not the person. | L62 |
| "Summaries are a weak technique" | *Learner-made* summarization rated low utility (Dunlosky). *Provided*, short summaries at segment ends help recall (modest evidence). | L20, L59, L60 |
| "Adding a definition fixes jargon" | Definitions did not rescue jargon-heavy text (Shulman 2020). The fix is explanation first, the name last. | narration research §5 |

---

## 4) Open questions (no direct evidence found)

1. **Do silent, rhetorical predictions work?** Every pretesting and self-explanation study collected a real response. Whether "Which is faster? {pause 1.5s}" produces a prediction-error benefit in a viewer who never commits is untested. A visible choice probably helps. Measure it with our own retention dips around prediction beats.
2. **The best gap between a question and its answer in one-pass video.** The lab data cover 2-30 s (L30, L31) or whole sessions (L28, L29). Nothing covers 1-3 minutes inside a narrated film. Working assumption: seconds for a factual reveal, up to about a minute for a mechanism, an act for the central question.
3. **Do callbacks to earlier films help new viewers or lose them?** No study tests cross-episode cues in a YouTube series. A/B is impossible within a film. Compare retention at callback beats across films, and the share of viewers who arrive from the earlier film.
4. **How many metaphors per film?** Spiro favours several analogies for one complex concept. Coherence research favours fewer elements. The likely answer is one *governing* picture per concept, plus a second analogy only to cover where the first breaks.
5. **Does a "where it breaks" line cost attention?** It adds words, and the evidence that it prevents misconceptions comes from classrooms (L41, L43), not from fast-paced video.
6. **The interaction of pace and pauses.** Our pace decision (about 135 wpm, still open in the attention skill) and pause lengths have no direct evidence for our format. The segmenting studies used learner-paced pauses, while ours are fixed.
7. **The level of returning viewers.** We don't know what share of a film's viewers saw the previous one. Read it from YouTube analytics (returning viewers, and traffic from the end screen or playlist) before tuning how much to re-explain.

---

## 5) Sources

| ID | Citation | URL | Kind | Verified |
|---|---|---|---|---|
| L01 | Simonsmeier, B.A., Flaig, M., Deiglmayr, A., Schalk, L., Schneider, M. (2022). Domain-specific prior knowledge and learning: a meta-analysis. *Educational Psychologist* 57(1), 31-54 | https://www.uni-trier.de/fileadmin/fb1/prof/PSY/PAE/Team/Schneider/SimonsmeierEtAl_2021.pdf | D (meta, 8,776 ES) | ✓ accepted MS read (abstract, moderators) |
| L02 | Recht, D.R., Leslie, L. (1988). Effect of prior knowledge on good and poor readers' memory of text. *J Educ Psych* 80(1), 16-20 | https://shanahanonliteracy.com/blog/prior-knowledge-or-he-isnt-going-to-pick-on-the-baseball-study | D | ~ secondary (incl. Shanahan's critique) |
| L03 | Bransford, J.D., Johnson, M.K. (1972). Contextual prerequisites for understanding. *JVLVB* 11, 717-726 | https://psychologyrocks.org/bransford-and-johnson-1972/ | D | ~ abstract excerpt + teaching summaries |
| L04 | McNamara, D.S., Kintsch, E., Songer, N.B., Kintsch, W. (1996). Are good texts always better? *Cognition and Instruction* 14(1), 1-43 | https://editingresearch.byu.edu/2022/11/23/how-less-clarity-could-improve-active-processing | D | ~ |
| L05 | Kalyuga, S. (2007). Expertise reversal effect and its implications for learner-tailored instruction. *Educ Psychol Rev* 19, 509-539 | https://www.uky.edu/~gmswan3/EDC608/Kalyuga2007_Article_ExpertiseReversalEffectAndItsI.pdf | D (review) | ✓ full PDF (abstract, redundancy section) |
| L06 | Rosenshine, B. (2012). Principles of instruction: research-based strategies that all teachers should know. *American Educator* 36(1), 12-19 | https://www.aft.org/sites/default/files/periodicals/Rosenshine.pdf | P (research synthesis) | ✓ full PDF |
| L07 | Wittwer, J., Renkl, A. (2008). Why instructional explanations often do not work. *Educational Psychologist* 43(1), 49-64 | https://theelearningcoach.com/elearning_design/instructional-explanations/ | D (review) | ~ |
| L08 | Wittwer, J., Renkl, A. (2010). How effective are instructional explanations in example-based learning? A meta-analytic review. *Educ Psychol Rev* 22, 393-409 | https://link.springer.com/doi/10.1007/s10648-010-9136-5 | D (meta, 21 studies) | ~ |
| L09 | Kulgemeyer, C., Wittwer, J. (2022). Misconceptions in physics explainer videos and the illusion of understanding. *Int J Sci Math Educ* | https://pmc.ncbi.nlm.nih.gov/articles/PMC8932681/ | D (N = 149) | ✓ full text |
| L10 | Hörnlein, M., Kulgemeyer, C. (2025). Learning tasks after physics explainer videos and the illusion of understanding (2 studies). arXiv 2512.02824 | https://arxiv.org/abs/2512.02824 | D (preprint, N = 244, 175) | ✓ abstract |
| L11 | Carpenter, S.K., Wilford, M.M., Kornell, N., Mullaney, K.M. (2013). Appearances can be deceiving: instructor fluency increases perceptions of learning without increasing actual learning. *Psychon Bull Rev* 20, 1350-1356 | https://digest.bps.org.uk/2013/05/14/engaging-lecturers-can-breed-overconfidence/ | D | ~ |
| L12 | Deslauriers, L., McCarty, L.S., Miller, K., Callaghan, K., Kestin, G. (2019). Measuring actual learning versus feeling of learning. *PNAS* 116(39), 19251-19257 | https://newsroom.unl.edu/announce/csmce/10018/58996 | D | ~ |
| L13 | Bjork, E.L., Bjork, R.A. (2011). Making things hard on yourself, but in a good way: creating desirable difficulties to enhance learning. In *Psychology and the Real World* | https://bjorklab.psych.ucla.edu/wp-content/uploads/sites/13/2016/04/EBjork_RBjork_2011.pdf | D (review) | ✓ full PDF |
| L14 | Roediger, H.L., Karpicke, J.D. (2006). Test-enhanced learning. *Psychological Science* 17(3), 249-255 | https://www.gwern.net/docs/spaced-repetition/2006-roediger.pdf | D | ✓ full PDF |
| L15 | Adesope, O.O., Trevisan, D.A., Sundararajan, N. (2017). Rethinking the use of tests: a meta-analysis of practice testing. *Rev Educ Res* 87(3), 659-701 | https://education.wsu.edu/documents/2018/01/rethinking-use-tests.pdf/ | D (meta, 272 ES) | ~ |
| L16 | Pan, S.C., Rickard, T.C. (2018). Transfer of test-enhanced learning: meta-analytic review and synthesis. *Psych Bull* 144(7), 710-756 | https://sc-pan.github.io/pdf/PR_2018.pdf | D (meta, 192 ES) | ~ |
| L17 | Cepeda, N.J., Pashler, H., Vul, E., Wixted, J.T., Rohrer, D. (2006). Distributed practice in verbal recall tasks. *Psych Bull* 132(3), 354-380 | https://www.evullab.org/pdf/CepedaPashlerVulWixtedRohrer-PB-2006.pdf | D (meta, 839 assessments) | ✓ full PDF |
| L18 | Cepeda, N.J., Vul, E., Rohrer, D., Wixted, J.T., Pashler, H. (2008). Spacing effects in learning: a temporal ridgeline of optimal retention. *Psych Science* 19(11), 1095-1102 | https://pubmed.ncbi.nlm.nih.gov/19076480/ | D (N > 1,350) | ~ abstract via search |
| L19 | Kapler, I.V., Weston, T., Wiseheart, M. (2015). Spacing in a simulated undergraduate classroom. *Learning and Instruction* 36, 38-45 | https://www.yorku.ca/ncepeda/publications/KWW2015.pdf | D (N = 169) | ~ |
| L20 | Dunlosky, J., Rawson, K.A., Marsh, E.J., Nathan, M.J., Willingham, D.T. (2013). Improving students' learning with effective learning techniques. *PSPI* 14(1), 4-58 | https://www.whz.de/fileadmin/lehre/hochschuldidaktik/docs/dunloskiimprovingstudentlearning.pdf | D (review) | ✓ full PDF |
| L21 | Willingham, D.T. (2002). Allocating student study time: "massed" versus "distributed" practice. *American Educator* | https://www.aft.org/ae/summer2002/willingham | P | ✓ |
| L22 | Matuschak, A. (2019). Why books don't work | https://andymatuschak.org/books/ | P | ✓ |
| L23 | Bisra, K., Liu, Q., Nesbit, J.C., Salimi, F., Winne, P.H. (2018). Inducing self-explanation: a meta-analysis. *Educ Psychol Rev* 30, 703-725 | https://www.Gwern.net/doc/psychology/spaced-repetition/2018-bisra.pdf | D (meta, 69 ES) | ✓ full PDF |
| L24 | Fiorella, L., Mayer, R.E. (2016). Eight ways to promote generative learning. *Educ Psychol Rev* 28, 717-741 | https://link.springer.com/doi/10.1007/s10648-015-9348-9 | D (review) | ~ |
| L25 | Chi, M.T.H., Wylie, R. (2014). The ICAP framework. *Educational Psychologist* 49(4), 219-243 | https://chilab.asu.edu/sites/default/files/lcl/chiwylie2014icap_2.pdf | D (review) | ~ |
| L26 | Carpenter, S.K., Toftness, A.R. (2017). The effect of prequestions on learning from video presentations. *JARMAC* 6, 104-109 | https://www.bps.org.uk/research-digest/heres-simple-way-boost-your-learning-videos-prequestion | D (N = 85) | ~ |
| L27 | Pan, S.C., Schmitt, A.G., Bjork, E.L., Sana, F. (2020). Pretesting reduces mind wandering and enhances learning during online lectures. *JARMAC* 9, 542-554 | https://sc-pan.github.io/pdf/PSSB_2020.pdf | D | ✓ full PDF |
| L28 | Hays, M.J., Kornell, N., Bjork, R.A. (2013). When and why a failed test potentiates the effectiveness of subsequent study. *JEP: LMC* 39(1), 290-296 | https://sites.lifesci.ucla.edu/psych-bjorklab/wp-content/uploads/sites/13/2016/07/Hays_Kornell_RBjork_inpress.pdf | D | ✓ full PDF (abstract) |
| L29 | Kornell, N. (2014). Attempting to answer a meaningful question enhances subsequent learning even when feedback is delayed. *JEP: LMC* 40(1), 106-114 | https://www.scientificamerican.com/article/the-pluses-of-getting-it-wrong/ | D | ~ |
| L30 | Mullaney, K.M., Carpenter, S.K., Grotenhuis, C., Burianek, S. (2014). Waiting for feedback helps if you want to know the answer: the role of curiosity in the delay-of-feedback benefit. *Memory & Cognition* 42, 1273-1284 | https://www.pubmed.gov/24990492/ | D | ~ |
| L31 | Marvin, C.B., Shohamy, D. (2016). Curiosity and reward: valence predicts choice and information prediction errors enhance learning. *JEP: General* 145(3), 266-272 | https://shohamylab.zuckermaninstitute.columbia.edu/sites/default/files/2017-02/Curiosity.pdf | D | ✓ full PDF |
| L32 | Danek, A.H., Fraps, T., von Müller, A., Grothe, B., Öllinger, M. (2013). Aha! experiences leave a mark: facilitated recall of insight solutions. *Psych Research* 77, 659-669 | https://link.springer.com/doi/10.1007/s00426-012-0454-8 | D | ~ (via L33's description) |
| L33 | Danek, A.H., Wiley, J. (2020). What causes the insight memory advantage? *Cognition* 205 | https://www.Gwern.net/doc/psychology/cognitive-bias/illusion-of-depth/2020-danek.pdf | D | ✓ full PDF |
| L34 | Kizilirmak, J.M., Thuerich, H., Folta-Schoofs, K., Schott, B.H., Richardson-Klavehn, A. (2016). Neural correlates of learning from induced insight. *Frontiers in Psychology* 7, 1693 | https://www.frontiersin.org/articles/10.3389/fpsyg.2016.01693/full | D | ✓ full text |
| L35 | Butterfield, B., Metcalfe, J. (2001). Errors committed with high confidence are hypercorrected. *JEP: LMC* 27(6), 1491-1494 | https://pmc.ncbi.nlm.nih.gov/articles/PMC4084803 | D | ~ |
| L36 | Schroeder, N.L., Kucera, A.C. (2022). Refutation text facilitates learning: a meta-analysis of between-subjects experiments. *Educ Psychol Rev* 34, 957-987 | https://pmc.ncbi.nlm.nih.gov/articles/PMC8784251 | D (meta, 44 comparisons) | ✓ full text |
| L37 | Chi, M.T.H. (2008). Three types of conceptual change. In Vosniadou (Ed.), *Handbook of Research on Conceptual Change*, 61-82 | https://www.public.asu.edu/~mtchi/papers/Chi_concpetualchangechapter.pdf | D (theory/review) | ~ |
| L38 | Gick, M.L., Holyoak, K.J. (1980). Analogical problem solving. *Cognitive Psychology* 12, 306-355 | https://deepblue.lib.umich.edu/handle/2027.42/23210 | D | ~ (percentages vary by summary) |
| L39 | Gentner, D., Loewenstein, J., Thompson, L. (2003). Learning and transfer: a general role for analogical encoding. *J Educ Psych* 95(2), 393-408 | https://dedregentner.owlstown.net/publications/38525-learning-and-transfer-a-general-role-for-analogical-encoding | D | ~ |
| L40 | Richland, L.E., Zur, O., Holyoak, K.J. (2007). Cognitive supports for analogies in the mathematics classroom. *Science* 316, 1128-1129 | https://www.eurekalert.org/news-releases/743133 | D | ✓ press release |
| L41 | Vendetti, M.S., Matlen, B.J., Richland, L.E., Bunge, S.A. (2015). Analogical reasoning in the classroom: insights from cognitive science. *Mind, Brain, and Education* 9(2), 100-106 | https://escholarship.org/content/qt5019j24r/qt5019j24r_noSplash_5c8ea06b37cf716d75b5d7714ab7d5b3.pdf | D (review) | ✓ full PDF |
| L42 | Spiro, R.J., Feltovich, P.J., Coulson, R.L., Anderson, D.K. (1989). Multiple analogies for complex concepts: antidotes for analogy-induced misconception. In *Similarity and Analogical Reasoning*, 498-531 | https://www.cambridge.org/core/books/similarity-and-analogical-reasoning/multiple-analogies-for-complex-concepts-antidotes-for-analogyinduced-misconception-in-advanced-knowledge-acquisition/FF07DBE3F194DB258119713D3000E730 | D/theory | ~ |
| L43 | Harrison, A.G., Coll, R.K. (2008). *Using Analogies in Middle and Secondary Science Classrooms: The FAR Guide*. Corwin; Harrison & Treagust (1993) | https://uk.sagepub.com/en-gb/eur/book/using-analogies-middle-and-secondary-science-classrooms | P | ~ |
| L44 | Thibodeau, P.H., Boroditsky, L. (2011). Metaphors we think with. *PLoS ONE* 6(2); Steen, G.J., Reijnierse, W.G., Burgers, C. (2014). When do natural language metaphors influence reasoning? *PLoS ONE* 9(12) | https://www.ncbi.nlm.nih.gov/pmc/articles/PMC4260786/ | D (+ failed follow-up) | ~ |
| L45 | Fyfe, E.R., McNeil, N.M., Son, J.Y., Goldstone, R.L. (2014). Concreteness fading in mathematics and science instruction: a systematic review. *Educ Psychol Rev* 26, 9-25 | https://pc.cogs.indiana.edu/?p=885 | D (review) | ~ |
| L46 | Kaminski, J.A., Sloutsky, V.M., Heckler, A.F. (2008). The advantage of abstract examples in learning math. *Science* 320, 454-455; Trninic, D., Kapur, M., Sinha, T. (2020). The disappearing "advantage of abstract examples". *CogSci* | https://edrl.berkeley.edu/publications/trninic-d-kapur-m-sinha-t-2020-the-disappearing-advantage-of-abstract-examples-in-learning-math/ | D (+ critical replication) | ~ |
| L47 | Rawson, K.A., Thomas, R.C., Jacoby, L.L. (2015). The power of examples: illustrative examples enhance conceptual learning of declarative concepts. *Educ Psychol Rev* 27, 483-504 | https://www.fachportal-paedagogik.de/literatur/vollanzeige.html?FId=eric_ej1071985 | D | ~ |
| L48 | Sanderson, G. (3Blue1Brown). FAQ: advice for new math video creators | https://www.3blue1brown.com/faq/ | P | ✓ |
| L49 | Alfieri, L., Brooks, P.J., Aldrich, N.J., Tenenbaum, H.R. (2011). Does discovery-based instruction enhance learning? *J Educ Psych* 103(1), 1-18 | https://www.fisme.science.uu.nl/publicaties/literatuur/2011_alfieri_discovery_learning.pdf | D (meta, 164 studies) | ✓ full PDF (abstract) |
| L50 | Sinha, T., Kapur, M. (2021). When problem solving followed by instruction works: evidence for productive failure. *Rev Educ Res* 91(5), 761-798 | https://www.x-mol.com/paper/1406031499744456704 | D (meta, 53 studies) | ~ |
| L51 | Leahy, W., Sweller, J. (2011). Cognitive load theory, modality of presentation and the transient information effect. *Applied Cognitive Psychology* 25, 943-951; Wong, A., Leahy, W., Marcus, N., Sweller, J. (2012). Cognitive load theory, the transient information effect and e-learning. *Learning and Instruction* 22, 449-457 | https://researchers.mq.edu.au/en/publications/cognitive-load-theory-and-the-effects-of-transient-information-on/ | D | ~ |
| L52 | Wisniewski, B., Zierer, K., Hattie, J. (2020). The power of feedback revisited: a meta-analysis of educational feedback research. *Frontiers in Psychology* 10, 3087 | https://pmc.ncbi.nlm.nih.gov/articles/PMC6987456 | D (meta, 435 studies) | ✓ full text |
| L53 | Rey, G.D., Beege, M., Nebel, S., Wirzberger, M., Schmitt, T.H., Schneider, S. (2019). A meta-analysis of the segmenting effect. *Educ Psychol Rev* 31, 389-419 | https://is.tuebingen.mpg.de/publications/rey2018segmenting | D (meta, 56 studies) | ~ abstract via search (numbers not opened) |
| L54 | Spanjers, I.A.E., van Gog, T., van Merriënboer, J.J.G. (2010). A theoretical analysis of how segmentation of dynamic visualizations optimizes students' learning. *Educ Psychol Rev* 22; Spanjers et al. (2012) *Computers & Education* 59 | https://repub.eur.nl/pub/19682 | D | ~ |
| L55 | Schneider, S., Beege, M., Nebel, S., Rey, G.D. (2018). A meta-analysis of how signaling affects learning with media. *Educ Research Review* 23, 1-24 | https://inspire.acu.edu.au/articles/signalling | D (meta) | ~ secondary |
| L56 | Sundararajan, N., Adesope, O. (2020). Keep it coherent: a meta-analysis of the seductive details effect. *Educ Psychol Rev* 32, 707-734 | https://sciencedaily.com/releases/2020/03/200319103223.htm | D (meta, 58 studies) | ~ |
| L57 | Yue, C.L., Bjork, E.L., Bjork, R.A. (2013). Reducing verbal redundancy in multimedia learning: an undesired desirable difficulty? *J Educ Psych* 105(2), 266-277 | https://sites.lifesci.ucla.edu/psych-bjorklab/wp-content/uploads/sites/13/2016/07/YueBjorkBjork2013_redundancy.pdf | D | ✓ full PDF |
| L58 | Adesope, O.O., Nesbit, J.C. (2012). Verbal redundancy in multimedia learning environments: a meta-analysis. *J Educ Psych* 104(1), 250-263 | https://rex.libraries.wsu.edu/esploro/outputs/journalArticle/Verbal-Redundancy-in-Multimedia-Learning-Environments/99900601157101842 | D (meta, 57 studies) | ~ |
| L59 | Fanguy, M., Costley, J., Baldwin, M. (2017). Pinch hitter: the effectiveness of content summaries delivered by a guest lecturer in online course videos. *IRRODL* 18(7) | https://www.irrodl.org/index.php/irrodl/article/view/3208/4482 | D (quasi-exp., N = 118) | ✓ full text |
| L60 | Mayer, R.E., Bove, W., Bryman, A., Mars, R., Tapangco, L. (1996). When less is more: meaningful learning from visual and verbal summaries of science textbook lessons. *J Educ Psych* 88, 64-73 | https://data.zhenzhi.com/details/1/912942952 | D | ~ citation only; results not opened |
| L61 | Barbieri, C.A., Miller-Cotto, D., Clerjuste, S.N., Chawla, K. (2023). A meta-analysis of the worked examples effect on mathematics performance. *Educ Psychol Rev* 35, 11 | https://link.springer.com/content/pdf/10.1007/s10648-023-09745-1.pdf | D (meta) | ~ |
| L62 | Pashler, H., McDaniel, M., Rohrer, D., Bjork, R. (2008). Learning styles: concepts and evidence. *PSPI* 9(3), 105-119 | https://scholarcommons.usf.edu/psy_facpub/1765 | D (review) | ~ |

**Cross-references used above (not re-listed):** C02 Kang et al. 2009, C03 Gruber et al. 2014, C18 Ghibellini & Meier 2025 (Zeigarnik meta-analysis), C30 Haviland & Clark 1974, C33 Sweller et al. 2019, C34 Cowan 2001, C36 St. Hilaire et al. 2024, in the attention research. Mayer's principles, Muller 2008, Shulman 2020, Cruz & Lombrozo 2025 and the LLM curse-of-knowledge studies are in the narration research.

**Verification note.** Full texts were read for L01, L05, L06, L09, L13, L14, L17, L20, L23, L27, L28, L31, L33, L34, L36, L41, L49, L52, L57 and L59. Abstracts or official pages were read for L10, L21, L22, L40 and L48. Springer, Elsevier and several repositories blocked automated access. Everything marked ~ rests on search-indexed abstracts or reliable secondary summaries.
