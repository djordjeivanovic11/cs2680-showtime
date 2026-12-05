# Research PO: how to provoke curiosity and pondering, and when to stop explaining (for narrated, animated explainers)

Researched 2026-11-07. For the `teaching` skill (and the `attention` and `narration` skills that borrow from it), written after the owner's note: "Audio and visual come together to capture attention, capture curiosity, push someone into interesting pondering, but also not excessively explain things. [This channel] is a teaching channel."

**Scope.** This brief answers one question: how much to leave to the viewer, where, and for how long. It covers:
- the generation effect and desirable difficulty, and when difficulty turns bad;
- over-explaining (the assistance dilemma, "telling narrows exploration", bridging inferences, the illusion of explanatory depth);
- curiosity mechanics (near-knowing, prediction, surprise, confusion, interest development);
- questions and silence (wait time, rhetorical and adjunct questions, pause lengths);
- ending on a question, and how that fits the repo's "pay now" rule;
- practitioners (3Blue1Brown, Vsauce, Veritasium, Papert, Resnick, Victor).

**Not repeated here, cited by ID.** Information gap, the 50% curiosity peak, incidental memory under curiosity (C01-C03), Zeigarnik meta-analysis (C18), prequestion meta-analysis (C36), silent retrieval (CS28), self-explanation g = .55 and ICAP (L23, L25), pretests in lecture video d = .82 (L27), failed guess plus immediate or delayed answer (L28, L29), productive failure g = .36 (learning-science.md section 2.7), hypercorrection (L35), refutation texts (L36, M48), feedback with the why (L52), bridging inferences in text (L04, E39), expertise reversal (L05), designer-placed pauses (M27, M22).

**Tag legend.** `[D 2007 PO04✓]`:
- **Type:** D = data (an experiment, meta-analysis or review of experiments); P = practitioner or theory (a maker or theorist in their own words); A = anecdote.
- **Year:** publication year.
- **POnn:** the ID in the sources table (section 6).
- **Verification:** ✓ = I opened the primary text (full HTML or PMC page) and checked the number or wording. ~ = only the abstract, a search summary or a secondary source. Re-check any ~ claim before it is quoted on screen. Several PDFs could not be read here (the tool returned raw PDF), so many ~ marks are about access, not doubt.

**Caveat for every section.** Nearly all of this is lab work: word lists, trivia, preschoolers with toys, university students and lectures, tested within days. Almost nothing tests a 6-8 minute pixel film watched once on YouTube. Where the jump to our format is a guess, the text says "guess". Our own retention curves outrank everything here.

---

## 1) Ranked principles (evidence strength x usefulness)

**1. Make the viewer commit to a prediction about something they half-know, then reveal with the reason.**
- Predicting differs from guessing. A prediction needs "at least some familiarity", is made with some confidence, and gets immediate feedback. A guess is a low-confidence answer to something unfamiliar [P 2021 PO11✓].
- Chain proposed by Brod: wrong prediction, then surprise, then more attention to the answer, then stronger encoding [P 2021 PO11✓]. In pupil data, the surprise response appeared only when people had committed to a prediction first, and its size tracked learning [D 2018 PO10~].
- Memory after a prediction is U-shaped in how unexpected the outcome was: both the expected and the very surprising outcomes are remembered best. After a post hoc estimate, memory simply fell as outcomes got more unexpected. Study 1: 23 students, study 2: 28 students, both small; the effect was clearest for high-confidence predictions [D 2022 PO12✓].
- Wrong high-confidence answers are the ones feedback fixes best (L35, hypercorrection). Pretests inside a recorded lecture cut mind wandering and raised scores (d = .82, L27). Predicting and self-explaining both beat being told (L23, g = .35 against being given the explanation).
- Boundary conditions: predictions only helped recall when they were semantically close to the answer (Cyr & Anderson 2018, via PO11✓). The benefit was shown for simple facts, not concepts [P 2021 PO11✓]. A study of overall retention found higher curiosity after predicting but no retention difference (Brod & Breitwieser 2019, via PO11✓). No study tests a silent prediction in a one-pass film. Guess.
- *For our films:* give a two or three way choice on screen, only about the new idea, only where the viewer has some basis (a picture, a number, a rule just taught). Reveal within seconds and say why. Before: "The model picks the next word using probabilities." After: "{prompt on screen: 'The cat sat on the ...'; three words drawn: mat, moon, democracy} Which one does the model rate highest? {pause 2s} Mat. And it did not look anything up. It scored every word it knows, and mat scored highest because of the words before it."

**2. Leave a gap only when it is one step wide and the viewer holds every premise.**
- Inference generation: readers do not make every possible inference. They build the ones their goals and the text's coherence demand ("search after meaning") [D 1994 PO20~]. So a bridging step is something the viewer will do only if they are already trying to explain why the thing happened.
- Reverse cohesion: low-knowledge readers learn more from complete, well-linked text. Some high-knowledge readers learn more from text with gaps because the gaps force them to connect ideas. It is not robust: one study (n = 143) found the low-cohesion benefit only for less skilled high-knowledge readers; later replications are mixed [D 2007 PO21~]. L04 and E39 already say low-knowledge readers need the bridges spelled out.
- *For our films:* the viewer is a novice on the new concept. Spell out every cause for a NEW concept. Leave the last step open only when it is a repeat of a step the film just taught (the same operation on a new input), and make it a visible question, not a silent omission. A gap the viewer cannot fill is not a puzzle, it is a hole (see principle 4).

**3. Telling narrows exploration, so tell what must be known and ask about what can be found.**
- Preschoolers (n = 85) played with a toy that had four hidden functions. After a teaching demonstration of one, they found 0.72 other functions on average, against 1.15 to 1.3 in the other groups, and tried fewer kinds of actions (4.0 against 5.3 to 6.15) [D 2011 PO01✓]. In experiment 2 (n = 64) the narrowing also followed overheard teaching of another child (3.9 kinds of action, 0.75 extra functions) but not of an adult (5.3, 1.31) [D 2011 PO01✓].
- The authors' reading: a knowledgeable teacher who shows one thing is evidence that nothing else is there. Teaching speeds learning of what is taught and cuts discovery of what is not. The balance depends on the lesson [D 2011 PO01✓].
- Questions seem to avoid the narrowing: children asked pedagogical questions spent longer solving a problem before asking for help than children given direct instruction (CogSci 2019 paper, summary only) [D 2019 PO02~].
- Boundary: children, one toy, a museum. Adults and abstract content are untested. Guess for film: a viewer told "there is exactly one way this works" stops looking for others.
- *For our films:* when the point is the viewer's own sense of "I could have worked that out" (why attention needs a score, why a bigger model overfits), pose it as a question and let the picture hold the answer. Do not say "the only thing it can do is...". When the point is a fact they cannot find (a term, a number, a history), say it.

**4. Difficulty helps only if the viewer can win. Cut the difficulty that is just missing information.**
- Desirable difficulties are challenges that slow practice but raise later learning: spacing, interleaving, retrieval. Most other difficulties are not desirable. A difficulty is desirable only if the learner has the background knowledge to meet it [P 2011 PO05~][D 2015 PO06~]. Performance during study is a poor guide to learning [D 2015 PO06~].
- A film-specific warning, from the same line: learners preferred and believed in redundant on-screen text (identical to the voice) although they scored lower. 80 undergraduates, 9-minute slideshow: applied comprehension 63% (redundant) against 76% (complementary text), and 51.5% (redundant) against 76% (sparse), while their rating of their own understanding was higher for the redundant version [D 2014 PO07✓]. Same pattern as L57 and L09: what feels easy is not what taught.
- Confusion is a bet. Induced confusion that is regulated and resolved can help; the authors caution against confusing struggling learners or doing it when stakes are high [D 2014 PO15~]. In a trivia task with three studies (N = 102, 373, 125), confusion predicted exploration only in two of three; surprise and curiosity were the stable predictors [D 2020 PO16~].
- *For our films:* the "difficulty" we may add is one the viewer can reach in 2 to 3 seconds with what is on screen (a prediction, a one-step inference, a "what comes next?"). Never add difficulty through missing definitions, two new terms in a beat or a picture the voice does not guide. Those are the undesirable kind.

**5. Aim the question at the "almost know" zone, and reveal in steps.**
- Curiosity is best predicted by what a learner thinks they know, more than by what they actually know. Learning is best predicted by curiosity and real knowledge together. The learning boost from curiosity alone was small, and knowledge may drive both [D 2019 PO08~].
- Region of proximal learning: curiosity is highest when people feel close to knowing but do not yet know. Evidence reviewed: tip-of-the-tongue states, high-confidence errors and corrections, and what people choose to study [D 2020 PO09~]. Curiosity versus confidence is an inverted U [P 2021 PO11✓].
- Curious people wait longer for an answer and ask for hints rather than the full answer; hint taking predicted later recall. Three experiments, N = 26, 24, 24. Mean waits were short: 2.87 s (exp 1), 4.19 s when curious against 3.08 s when not (exp 2). The authors read this as a need for agency, the wish to get there oneself [D 2021 PO13✓]. Caveat: the answer was one click away, the wait is a button latency, and the items were trivia.
- Incomplete information creates curiosity, which makes the eventual resolution more enjoyable. Seven studies. Readers rated the teaser version better, yet when they could choose, they preferred to get everything at once [D 2018 PO14~]. People like the result of a teaser, not the waiting.
- *For our films:* ladder the reveal. Show the question, then a hint (one piece of the picture), then the answer. Use it for the one or two big "why" moments, not every beat. Keep each rung short. Do not stretch a wait for its own sake: viewers do not choose it.

**6. Surprise needs a committed expectation first.**
- 11-month-olds (N = 110) learned a new property of an object that violated their expectation (a ball passing through a wall) better than of an expected object, and explored the surprising one more, with looking time matched [D 2015 PO17~].
- Adults: surprise and curiosity predicted knowledge exploration in three studies; high-confidence errors drove epistemic emotions [D 2020 PO16~]. Brod 2022 above: surprise helps memory for highly violating outcomes after an explicit prediction [D 2022 PO12✓].
- *For our films:* a surprise lands only after the viewer has a belief. Name or draw the wrong expectation first (law 11 of the teaching skill), give it a beat, then break it with a visible event. A "wow" with no prior expectation is just information.

**7. Give the question a beat of silence, and keep silence tied to a question the viewer can answer.**
- Live classrooms: wait times of 3 seconds or more after a question were linked to longer, more varied answers and, in Tobin's review, higher cognitive level achievement in science. Teachers typically waited about 1 second or less (Rowe) and in later observations about 1.5 s [D 1987 PO18~][D 1994 PO19~]. These are observational classroom studies, mostly secondary science, and the 3 s figure is a summary, not a dose-response curve.
- A silence is not a learning event in itself. Silence at clause boundaries helped recall and silence at random points did not [D 1999 M68~, via the teaching skill]. A viewer left in silence with nothing to think about will not think.
- *For our films:* pause lengths are in the dial (section 3). Almost none of them is measured for video. See open question 1.

**8. Ask to be explained: expose the illusion of depth, then fill it.**
- People rate their understanding of how devices work highly, then rate it lower after trying to explain the mechanism step by step [D 2002 PO22~]. Fernbach et al. found that having people explain how a policy would work, not just why they favour it, lowered their confidence and moderated their attitudes [D 2013 PO23~]. A critique argued the first ratings were ambiguous about what was being rated [PO22~].
- Uses for a film: a "can you actually say how it does that?" moment before a mechanism. The effect is on felt knowledge, so it motivates the explanation; it does not replace it.
- *For our films:* before a mechanism the audience thinks it knows (autocomplete, "it looks it up"), ask for the steps: "Say how it picks the next word. Step one? {pause 2s} Most of us stop at step zero." Then teach it at once. Guess: works best on things viewers use daily.

**9. Close the section's question fully, then open the next question the new idea makes visible.**
- No study tests an open question at the end of a lesson. Closest facts: curiosity can rise after the answer is revealed and predicted asking for more information, and a week later memory was tested (conference abstract, 2024) [D 2024 PO25~]. Curiosity about one question can lift memory for nearby incidental items (C03), but the 'curiosity state' did not transfer from a pretest to unrelated material in one test [D 2023 PO26~]. Unfinished tasks are not better remembered (C18).
- Reconciliation with law 3 (pay now): law 3 forbids deferring a meaning. A question that arises from what the film just explained is not a deferred meaning. It is a new gap the viewer can now see only because they learned the thing.
- *For our films:* see the end-of-film row in the dial and open question 3.

**10. Practitioners agree on the shape: concrete first, definition last, make the viewer do a step, aim attention.**
- 3Blue1Brown's published design principles: open with the key exercise rather than ending on it; examples first, "topic definitions should not be seen as a starting point, but an ending point"; best order of ideas is often not the logical order; every movement should have an identifiable purpose [P PO27✓]. His "could have invented it" line is attributed in secondary summaries only [P PO28~].
- Muller (Veritasium): misconception videos rated more confusing and effortful, with larger gains [D 2008 repo M48✓].
- Bret Victor: explorables keep the reader active and guide attention to a phenomenon. Victor criticises widgets that dump you in a sandbox and say "figure it out" [P 2011 PO30~].
- Papert and Resnick: build something personally meaningful; wide walls (many paths) over high ceilings [P 1998 PO31~]. Resnick's summary is that people learn best making things, which suggests ending a film with something the viewer could build or test.
- Vsauce (Stevens): a question-led format meant to infect viewers with curiosity; process details not verified [A PO32~].

---

## 2) Detailed findings by topic

### 2.1 Generation and desirable difficulty

- **Generation effect.** Material you generate is remembered better than material you read. Bertsch et al. 2007: across 86 studies, d = .40, larger on cued recall (d = .55 per a later review) and growing with retention interval [D 2007 PO03~]. McCurdy et al. 2020: 126 articles, 310 experiments, 1,653 estimates. The amount of constraint on what you generate (how guided) moderates the effect and some of seven theories fit better than others [D 2020 PO04~]. A newer review of text generation reports g = .41 [D 2023 PO03b~].
- Most generation work uses single words and fill-in-the-blank. Generating a rule or reasoning step is a different task, so treat d = .40 as an upper reference for facts.
- **Self-explanation and prediction in video.** Self-explaining beats no prompt (g = .55, L23). In a narrated kidney video, an explain group beat a draw group (retention d = .60, transfer d = .67) [D PO33~]. In a 40-minute lecture video (124 students after the pretest, 95 at three weeks) prompts to write principles or elaborations changed what students wrote but not learning outcomes (F(3,120) = 1.50, p = .219; conceptual knowledge also null). Self-reported interruptions predicted worse conceptual knowledge (beta = -.20) [D 2023 PO34✓]. Prompts that force a typed answer are not the same as a silent two-second guess.
- **Covert generation.** Smith, Roediger & Karpicke found covert retrieval worked as well as overt (CS28). Putnam & Roediger 2013 found little or no difference for paired associates. For key-term definitions, overt practice did better in Tauber et al. (secondary) and a meta-analysis found a small overt edge (d = .07) [D 2013 PO35~]. So covert is fine for simple items and untested for reasoning. For a film it is the only option, because the voice cannot hear the viewer.
- **When difficulty is undesirable.** Low-knowledge learners cannot respond to the difficulty, so it is just a failure [P 2011 PO05~]. Redundant text felt better and taught worse (PO07✓). Learners are poor judges: ratings of difficulty and understanding in PO07 pointed the wrong way.

*For our films:* silent generation is cheap and probably safe for one-step, concrete items (which of these two lanes is faster? what does this arrow connect?). Do not rely on it for multi-step reasoning. The viewer has no way to check themselves except the reveal, so the reveal must show the working.

### 2.2 Over-explaining

- **Assistance dilemma.** Koedinger & Aleven: learning environments must balance giving information and withholding it; there is no single best setting, and the answer depends on the specific condition and parameters [P 2007 PO36~]. The idea recurs in the repo's own sources: worked examples for novices, fading support for those who know more (L05).
- **Telling narrows discovery** (PO01✓, principle 3). The effect needs a knowledgeable-looking teacher and a limited toy. It is a fine reminder that an authoritative narrator's silence about an alternative reads as "there is none".
- **Expertise reversal.** What helps novices can hurt people who already know it (L05). For a channel this means: do not re-teach what an earlier film taught. Across multimedia meta-analyses prior knowledge did not reliably change effects (M04), so the surer cost is time and boredom.
- **Redundancy** is its own failure: identical on-screen text and voice lowers scores (L57, PO07✓).
- **Productive failure.** A meta-analysis of 53 studies (166 comparisons) found problem solving before instruction beat instruction before problem solving, with a bias-corrected g = 0.87 in the headline figure and 0.37 to 0.58 for high-fidelity designs; the repo's earlier note puts it at g = .36 [D 2021 PO37~]. The numbers differ because they compare different contrasts and the abstract was unclear. Younger learners and general skills favoured instruction first. For a film the problem-solving step is covert, short and without the delayed instruction, so expect much less.
- **Illusion of explanatory depth** (principle 8).
- **Over-explaining a bridge.** Graesser's theory says readers infer what they need for coherence. Spelling every inference out wastes time for the viewer who already made it, but cutting it harms those who did not (PO20~, PO21~). A better test: can a fresh reviewer, hearing only the film, state the missing step? If not, say it.

*For our films:* add a "leave it" test to the explanation review. For each section, list the steps the viewer should derive themselves. Check each against three conditions: the premises were stated in the last 30 seconds, they sit on screen, and a fresh reviewer fills it in under 3 seconds.

### 2.3 Curiosity mechanics for teaching

- **Near knowing (principle 5).** Wade & Kidd, Metcalfe's RPL, and Brod's inverted U agree that curiosity needs some knowledge and some doubt.
- **Prediction and surprise** (principles 1 and 6). Surprise comes from a violated expectation and raises arousal and attention [P 2021 PO11✓].
- **Epistemic emotions.** Surprise, curiosity and confusion each predicted exploration of more information; confusion was the least stable [D 2020 PO16~]. A replication by the same group largely held (summary only).
- **Confusion** (principle 4): helpful if regulated and resolved (PO15~).
- **Interest development.** Hidi & Renninger: triggered situational interest, maintained situational interest, emerging individual interest, well-developed individual interest. Knowledge and value grow with interest [P 2006 PO24~]. The model has limited empirical support, and later work proposes amendments (summary only). For a film, a hook triggers interest. Keeping it needs meaningful tasks and a feeling of progress. The step to individual interest needs a reason to come back, not just a cliffhanger.
- **Children's curiosity as tolerance for uncertainty.** Jirout & Klahr define curiosity as the threshold of desired uncertainty that leads to exploration, and show preference for ambiguity varies [P 2012 PO38~]. A film cannot tune to the individual; aim at the middle, and give a hint ladder for those who want less uncertainty.

*For our films:* before each big question, ask whether the viewer has a belief to be wrong about. If not, a few seconds of set-up (the common belief, a picture of the normal case) comes first.

### 2.4 Questions and silence

- **Wait time** (principle 7). Rowe's name for the pause after a question (wait time 1) and after an answer (wait time 2). Findings: more thinking and more varied answers beyond about 3 s; teachers wait about 1 s or less by default; Stahl 1994 found observed waits near 1.5 s [D PO18~][D PO19~]. Seifert's undergraduate classroom observations (about 25 observers, wristwatch timing) found a median just over 3 s with a range to 19 s, a weak source [PO19~].
- **Rhetorical questions.** Petty, Cacioppo & Heesacker 1981 (reported n = 160, 2x2x2 design): the effect depended on how involved the audience was. Under low involvement, rhetorical questions seemed to increase processing of argument quality; under high involvement the effect differed. Later work calls it more nuanced. Zillman's earlier claim was that rhetorical questions make arguments seem stronger [D 1981 PO39~]. These are persuasion messages, not explanations. There is no study of rhetorical questions in explainer video that I could find. Guess: a rhetorical question without a pause is closer to a rhythm device than a thinking prompt.
- **Adjunct questions** (questions inserted in text). Hamaker's 1986 review: adjunct questions at all levels helped repeated test questions a lot and related questions less; higher-order adjunct questions also helped unrelated higher-order tests [D 1986 PO40~]. Szpunar et al. 2013: tests between lecture segments cut mind wandering (about 40% of probes with no tests, roughly halved with tests), raised note-taking and improved learning (press and abstract figures) [D 2013 PO41~]. These tests were real tests with answers typed and scored. L27 (pretests, d = .82) is the nearest to ours.
- **Pause and think prompts** in a video lecture: no clean video-lecture result in the sources I reached. Self-reported interruptions hurt (PO34✓). Guess: a prompt that the film itself resolves in seconds is not an interruption. A prompt that stops the film for the viewer to click is.
- **Pedagogical questions** (the questioner knows the answer): found to empower exploration in children (PO02~). A parent-child study of the same type exists (Yu, Bonawitz & Shafto 2019, Child Development) [D PO02b~].

*For our films:* a viewer cannot answer aloud, so the silence is for a covert guess. Make sure the question is answerable from the screen, give the options, hold the options on screen through the pause, then reveal.

### 2.5 Ending with something to ponder

- Open loops do not help memory by themselves (C18). Curiosity about a specific question helps for that question (C02, C03). Delaying an answer erased the failed-guess benefit for weak pairs (L28) and survived a day for meaningful trivia (L29).
- Teasing: curiosity raises enjoyment, but people choose full information when given the choice (PO14~).
- Reflection prompts at the end of videos: results are mixed and the studies use typed answers. One 72-student eye-tracking study found reflection prompts changed fixation and load (summary only); a flipped-class study found embedded prompts at start, middle and end helped processes and outcomes without more reported effort; a British Journal of Educational Technology study found critical reflection beat plain reflection on transfer with equal retention (all abstract level) [D PO42~]. None tested silent reflection on a closing line.
- Practitioner pattern: 3Blue1Brown ends on a challenge or the next question the idea opens (typical, not documented here); Resnick ends on making (PO31~).
- Verdict: the research supports one thing only. A real question that the film's own answer makes possible, asked after the answer has landed, can keep curiosity alive. It does not support a long open ending, and nothing supports a hook that withholds the meaning.

*For our films:* the last 20 to 30 seconds. State the full answer to the title question in one plain sentence over the finished picture. Hold it (1.5 to 2 s). Then one question that the viewer can now ask, in words they now own, with no promise to answer it. End on the picture, not on "next time". Label the series door (the next film) separately from the pondering question, because the first is a promise and the second is not.

---

## 3) A dial: explain vs leave to the viewer

Pause lengths are marked E (grounded in some evidence) or G (guess). Silences are for a covert answer with options held on screen. A viewer who must read, count or compute needs the longer value.

| Situation | Say | Leave to the viewer | Pause | Evidence |
|---|---|---|---|---|
| New concept for a novice | Everything: the literal mechanism, the because, then the name | Nothing about the mechanism. Leave only the choice of where to look. | 0.8-1.5 s after the line that lands (G, matches teaching skill) | L04, E39 (novices need bridges); PO21~ (benefit of gaps limited to some high-knowledge readers); PO05~ |
| A step the viewer can infer (same operation, new input, premises on screen) | The setup and the question: "Same trick. What does it do to this word?" | The step itself | 1.5-2 s (G); reveal the result and one reason | PO20~ (inferences made when goal-driven); PO21~; L23 |
| Prediction moment (a choice with a basis) | The question, the options, then the answer plus why | The guess | 2 s for two options, 2.5-3 s for three or one-step reasoning (G; classroom wait time is 3 s, E weak) | PO10~, PO11✓, PO12✓, L27, L35, PO18~ |
| Bridge to something the viewer thinks they know (autocomplete, "it looks it up") | A prompt to explain: "Say the steps" | The felt gap | 2 s (G), then teach at once | PO22~, PO23~ |
| Wrong belief to break | Name the belief, draw it, break it visibly | Nothing; the right idea is built on screen | 1 s on the broken picture (G) | L36, M48 |
| Big "why" with a hint ladder (1 or 2 per film) | Question, hint, answer | The jump between the hint and the answer | 1.5-2 s per rung (G), 3-4 s total | PO13✓ (hints preferred to full answers; N = 24-26, trivia), PO09~ |
| Section end | The full point in one sentence over the finished picture | Nothing | 1.5-2.5 s (teaching skill; G) | L59, M64 |
| A tangent or an advanced detail | One plain sentence that says what it does, and say where the film stops | The rest | none | teaching skill ("where the film stops"); PO01✓ (do not imply nothing else exists) |
| Film end | Full answer to the title question, one sentence | One new question the answer makes visible, in owned words, no promise | 1.5-2 s after the answer (G), then end on the picture | C18 (open loops do not stick), PO14~, PO24~; the open-question verdict is a guess |

Rule of thumb: for each section, exactly one thing is left to the viewer, never two. Total silence for pondering in a 7-minute film should be about 10 to 25 seconds, spent on the 3 to 5 hardest beats (G; the teaching skill already budgets pauses for the 2-4 hardest beats).

---

## 4) Myths and overclaims

| Claim | Status |
|---|---|
| "Make them struggle and they learn more" | Only desirable difficulties, and only if the learner can meet them. Most difficulties are not desirable [PO05~][PO06~]. |
| "Telling is always better than discovery" or the reverse | Telling speeds the taught thing and narrows exploration of the rest (PO01✓). Unassisted discovery is not supported either (Alfieri, cited in learning-science.md section 2.7). |
| "Curiosity boosts learning a lot" | Small after accounting for knowledge in one trivia study; curiosity and knowledge feed each other [PO08~]. |
| "An open loop at the end makes it stick" | Zeigarnik did not replicate (C18). Curiosity about one question helps memory for that question. |
| "Rhetorical questions make people think" | Persuasion studies, conditional on involvement; nothing on explainer video [PO39~]. |
| "3 seconds of wait time is proven" | Observational classroom work, mostly secondary science, observed waits are around 1 to 1.5 s; the 3 s is a summary threshold [PO18~][PO19~]. |
| "People want suspense" | Teasers raise enjoyment, but people choose all the information at once when they can [PO14~]. |
| "Confusion is good for learning" | Only if resolved; the authors warn against inducing it for strugglers; confusion effects on exploration were unstable [PO15~][PO16~]. |
| "Prediction always helps" | Helps for simple facts when the learner has some basis and feedback is immediate. Close predictions help, distant ones do not [PO11✓]. |
| "Feeling you understood = understood" | Redundant text felt better and scored 13 to 24 points lower [PO07✓]. |
| "Silent pause = thinking" | Silence helped only at clause boundaries, not randomly (M68~). |
| "Hidi & Renninger's four phases are a proven ladder" | Limited empirical support [PO24~]. |
| "3Blue1Brown says viewers should feel they could have invented it" | Seen in secondary summaries only. His FAQ says definitions end the lesson and examples come first [PO27✓][PO28~]. |

---

## 5) Open questions

1. **How long should a silent beat be in a one-pass film?** No study. Classroom wait time (3 s), curious-viewer waits (3 to 4 s on a button) and our own pause rules all point to 1.5 to 3 s. Test two versions of one guess beat in an animatic and read the retention at that second.
2. **Does a silent guess work in video at all?** Every study collected an answer. Look for a sharper retention dip after a guess beat (viewers leaving) or a rise in content-related comments.
3. **Can an open closing question help recall or return viewing without breaking "pay now"?** Untested. The Duke finding is a conference abstract. Compare ending A (answer, then question) with ending B (answer only) on end-screen clicks and next-film views.
4. **Do viewers who commit to a prediction stay longer?** In pretest studies mind wandering fell (L27). Check retention at the question and at the reveal.
5. **Where is the line between a leave-it step and a hole?** The "fresh reviewer fills it in under 3 s" test is our proposal. Calibrate it on the next film's reviews.
6. **Does the "illusion of depth" prompt work on adults in a video?** Evidence is on ratings, not learning, and with a critique [PO22~].
7. **Do hint ladders help when the viewer cannot request a hint?** Metcalfe's participants chose hints; ours would not.

---

## 6) Sources

| ID | Citation | URL | ✓/~ |
|---|---|---|---|
| PO01 | Bonawitz, E., Shafto, P., Gweon, H., Goodman, N.D., Spelke, E., Schulz, L. (2011). The double-edged sword of pedagogy: Instruction limits spontaneous exploration and discovery. *Cognition* 120(3), 322-330 | https://pmc.ncbi.nlm.nih.gov/articles/PMC3369499 | ✓ |
| PO02 | Jean, Daubert, Yu, Shafto, Bonawitz (2019). Pedagogical questions empower exploration. *CogSci 41* (summary only) | https://ccdlab.hsites.harvard.edu/publications/pedagogical-questions-empower-exploration | ~ |
| PO02b | Yu, Y., Bonawitz, E., Shafto, P. (2019). Pedagogical questions in parent-child conversations. *Child Development* 90, 147-161 | https://ccdlab.hsites.harvard.edu/resource/yuetal2019btxt | ~ |
| PO03 | Bertsch, S., Pesta, B.J., Wiscott, R., McDaniel, M.A. (2007). The generation effect: a meta-analytic review. *Memory & Cognition* 35(2), 201-210 | https://pubmed.ncbi.nlm.nih.gov/17645161/ | ~ |
| PO03b | Schindler & Richter (2023). Generation effect for text (meta-analysis), *Educ Psychol Rev* | https://link.springer.com/article/10.1007/s10648-023-09758-w | ~ |
| PO04 | McCurdy, M.P., Viechtbauer, W., Sklenar, A.M., Frankenstein, A.N., Leshikar, E.D. (2020). Theories of the generation effect and the impact of generation constraint. *Psychon Bull Rev* 27(6), 1139-1165 | https://link.springer.com/content/pdf/10.3758/s13423-020-01762-3.pdf | ~ |
| PO05 | McDaniel, M.A., Butler, A.C. (2011). A contextual framework for understanding when difficulties are desirable. In Benjamin (Ed.), *Successful remembering and successful forgetting* | https://profiles.wustl.edu/en/publications/a-contextual-framework-for-understanding-when-difficulties-are-de/ | ~ |
| PO06 | Soderstrom, N.C., Bjork, R.A. (2015). Learning versus performance: an integrative review. *Perspectives on Psychological Science* 10(2), 176-199 | https://journals.sagepub.com/doi/abs/10.1177/1745691615569000 | ~ |
| PO07 | Fenesi, B., Kim, J.A. (2014). Learners misperceive the benefits of redundant text in multimedia learning. *Frontiers in Psychology* 5, 710 (also cites Yue, Bjork & Bjork 2013, the "undesired desirable difficulty" paper, only through abstract) | https://www.frontiersin.org/articles/10.3389/fpsyg.2014.00710/full | ✓ |
| PO08 | Wade, S., Kidd, C. (2019). The role of prior knowledge and curiosity in learning. *Psychon Bull Rev* 26, 1377-1387 | https://www.kiddlab.com/_files/ugd/0975fd_fe8691bfabc3409b96b14d668cc6bf39.pdf | ~ |
| PO09 | Metcalfe, J., Schwartz, B.L., Eich, T.S. (2020). Epistemic curiosity and the region of proximal learning. *Curr Opin Behav Sci* 35, 40-47 | https://par.nsf.gov/servlets/purl/10302121 | ~ |
| PO10 | Brod, G., Hasselhorn, M., Bunge, S.A. (2018). When generating a prediction boosts learning: the element of surprise. *Learning and Instruction* 55, 22-31 | https://www.pedocs.de/volltexte/2021/23315/pdf/Developmental_Science_2020_3_Brod_et_al_Being_proven_wrong_A.pdf (related follow-up; the 2018 paper itself via abstract) | ~ |
| PO11 | Brod, G. (2021). Predicting as a learning strategy. *Psychon Bull Rev* 28, 1839-1847 | https://pmc.ncbi.nlm.nih.gov/articles/PMC8642250/ | ✓ |
| PO12 | Brod, G., Greve, A., Jolles, D., Theobald, M., Galeano-Keiner, E. (2022). Explicitly predicting outcomes enhances learning of expectancy-violating information. *Psychon Bull Rev* 29, 2192-2201 | https://pmc.ncbi.nlm.nih.gov/articles/PMC9722848 | ✓ |
| PO13 | Metcalfe, J., Kennedy-Pyers, T., Vuorre, M. (2021). Curiosity and the desire for agency: wait, wait ... don't tell me! *Cogn Res Princ Implic* 6, 69 | https://pmc.ncbi.nlm.nih.gov/articles/PMC8566623/ | ✓ |
| PO14 | Ruan, B., Hsee, C.K., Lu, Z.Y. (2018). The teasing effect: an underappreciated benefit of creating and resolving an uncertainty. *Journal of Marketing Research* 55(4), 556-570 | https://iro.uiowa.edu/esploro/outputs/journalArticle/The-Teasing-Effect-An-Underappreciated-Benefit/9984380448802771 | ~ |
| PO15 | D'Mello, S., Lehman, B., Pekrun, R., Graesser, A. (2014). Confusion can be beneficial for learning. *Learning and Instruction* 29, 153-170 | https://acuresearchbank.acu.edu.au/item/8v7v6/confusion-can-be-beneficial-for-learning | ~ |
| PO16 | Vogl, E., Pekrun, R., Murayama, K., Loderer, K. (2020). Surprised-curious-confused: epistemic emotions and knowledge exploration. *Emotion* 20(4), 625-641 | https://opus.bibliothek.uni-augsburg.de/opus4/frontdoor/index/index/docId/68926 | ~ |
| PO17 | Stahl, A.E., Feigenson, L. (2015). Observing the unexpected enhances infants' learning and exploration. *Science* 348, 91-94 | https://pubmed.ncbi.nlm.nih.gov/25838378/ | ~ |
| PO18 | Tobin, K. (1987). The role of wait time in higher cognitive level learning. *Review of Educational Research* 57(1), 69-95 | https://bibbase.org/network/publication/tobin-theroleofwaittimeinhighercognitivelevellearning-1987 | ~ |
| PO19 | Rowe, M.B. (1986/1987). Wait time: slowing down may be a way of speeding up. *Journal of Teacher Education* 37, 43-50 / *American Educator* 11; Stahl (1994) via Seifert's page | https://home.cc.umanitoba.ca/~seifert/wait.time.paper.html | ~ |
| PO20 | Graesser, A.C., Singer, M., Trabasso, T. (1994). Constructing inferences during narrative text comprehension. *Psychological Review* 101(3), 371-395 | https://pubmed.ncbi.nlm.nih.gov/7938337/ | ~ |
| PO21 | O'Reilly, T., McNamara, D.S. (2007). Reversing the reverse cohesion effect. *Discourse Processes* 43, 121-152 (also McNamara 2001, *Can J Exp Psychol* 55, 51-62) | https://informahealthcare.com/doi/full/10.1080/01638530709336895 | ~ |
| PO22 | Rozenblit, L., Keil, F. (2002). The misunderstood limits of folk science: an illusion of explanatory depth. *Cognitive Science* 26(5), 521-562 | https://bibbase.org/network/publication/rozenblit-keil-themisunderstoodlimitsoffolkscienceanillusionofexplanatorydepth-2002 | ~ |
| PO23 | Fernbach, P.M., Rogers, T., Fox, C.R., Sloman, S.A. (2013). Political extremism is supported by an illusion of understanding. *Psychological Science* 24(6), 939-946 | https://journals.sagepub.com/doi/abs/10.1177/0956797612464058 | ~ |
| PO24 | Hidi, S., Renninger, K.A. (2006). The four-phase model of interest development. *Educational Psychologist* 41(2), 111-127 | https://works.swarthmore.edu/fac-education/12 | ~ |
| PO25 | Duke University (2024). Curiosity can open new gaps after an answer (conference poster abstract, Cognitive Neuroscience Society) | https://www.cogneurosociety.org/poster/?id=654 | ~ |
| PO26 | Pre-testing effects are target-specific and are not driven by a generalised state of curiosity (2023, Southampton eprint) | https://eprints.soton.ac.uk/474491/ | ~ |
| PO27 | 3Blue1Brown FAQ and lesson design principles | https://www.3blue1brown.com/faq/ | ✓ (P) |
| PO28 | Sanderson, G., interviews (Lex Fridman #118, Dwarkesh, Stanford Daily); "reinvent it" ideas via secondary summaries | https://podcasts.happyscribe.com/lex-fridman-podcast-artificial-intelligence-ai/118-grant-sanderson-math-manim-neural-networks-teaching-with-3blue1brown | ~ (P) |
| PO30 | Victor, B. (2011). Explorable explanations | https://worrydream.com/ExplorableExplanations/ | ~ (P) |
| PO31 | Resnick, M. (1998). Technologies for lifelong kindergarten. *ETR&D* 46(4); Papert, S. (1980). *Mindstorms* | https://web.media.mit.edu/~mres/papers/lifelongk/ | ~ (P) |
| PO32 | Stevens, M. (Vsauce), interviews (Nautilus, Digiday) | https://nautil.us/the-creator-of-vsauce-wants-us-to-stop-underestimating-peoples-intelligence-236921 | ~ (A) |
| PO33 | Fiorella, L., Stull, A.T., Kuhlmann, S., Mayer, R.E. (2019). Fostering generative learning from video lessons (kidney video: explain vs draw) | https://ecrhub.org/publications/fostering-generative-learning-video-lessons-benefits-instructor-generated-drawings-and | ~ |
| PO34 | Can prompts improve self-explaining an online video lecture? Yes, but do not disturb! (2023). *Int J Educ Technol High Educ* | https://pmc.ncbi.nlm.nih.gov/articles/PMC9998143/ | ✓ |
| PO35 | Putnam, A.L., Roediger, H.L. (2013). Does response mode affect amount recalled or the magnitude of the testing effect? *Memory & Cognition* 41, 36-48; Sundqvist et al. (2017) meta-analysis; Tauber et al. (2013) | https://link.springer.com/content/pdf/10.3758/s13421-013-0374-x.pdf | ~ |
| PO36 | Koedinger, K.R., Aleven, V. (2007). Exploring the assistance dilemma in experiments with Cognitive Tutors. *Educ Psychol Rev* 19(3), 239-264 | https://pslcdatashop.web.cmu.edu/KDDCup/FAQ/Koedinger-Aleven-EPR-07.pdf | ~ |
| PO37 | Sinha, T., Kapur, M. (2021). When problem solving followed by instruction works: evidence for productive failure. *Review of Educational Research* | https://www.research-collection.ethz.ch/entities/publication/087241d3-ca0e-469e-a7f3-df9c122e2585 | ~ |
| PO38 | Jirout, J., Klahr, D. (2012). Children's scientific curiosity: in search of an operational definition of an elusive concept. *Developmental Review* 32, 125-160 | https://www.cmu.edu/dietrich/psychology/pdf/klahr/PDFs/Scientific%20curiosity.pdf | ~ |
| PO39 | Petty, R.E., Cacioppo, J.T., Heesacker, M. (1981). Effects of rhetorical questions on persuasion: a cognitive response analysis. *JPSP* 40(3), 432-440 | https://core.ac.uk/download/236303309.pdf (secondary discussion) | ~ |
| PO40 | Hamaker, C. (1986). The effects of adjunct questions on prose learning. *Review of Educational Research* 56(2), 212-242 | https://core.ac.uk/download/4826176.pdf | ~ |
| PO41 | Szpunar, K.K., Khan, N.Y., Schacter, D.L. (2013). Interpolated memory tests reduce mind wandering and improve learning of online lectures. *PNAS* 110(16), 6313-6317 | https://pmc.ncbi.nlm.nih.gov/articles/PMC3631699 | ~ |
| PO42 | Reflection prompts in video learning (eye-tracking study; flipped-class self-regulation prompts; critical reflection study), abstract level only | https://www.bohrium.com/paper-details/flipping-the-classroom-embedding-self-regulated-learning-prompts-in-videos/814570036738916352-98828 | ~ |

**Not verified, and why.**
- Four primary PDFs (Bertsch 2007, Wade & Kidd 2019, Metcalfe 2020, Koedinger & Aleven 2007) returned as raw PDF the reader could not decode. Their numbers come from abstracts and search summaries.
- Rowe 1974/1986 and Tobin 1987 primaries were not reached. The 3 s figure and the observed 0.7-1.5 s waits come from secondary pages.
- The Petty 1981 pattern (low involvement versus high) and the 160-participant design come from reviews and a blog summary.
- Sanderson's "could have invented it" and any pause-and-ponder practice are not confirmed. Vsauce's process details are not confirmed.
- PO10: I read the follow-up study and Brod 2021's summary of the 2018 paper, not the 2018 paper's own text.
- Ruan, Hsee & Lu 2018 and Duke 2024 were read at abstract level.
