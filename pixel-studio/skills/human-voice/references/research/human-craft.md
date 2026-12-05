# Human craft: how the best presenters write and talk

Research for the `human-voice` skill. It extends, and does not repeat,
`skills/narration/references/plain-spoken-style.md`, `research.md` (sections 5-6)
and the teaching and attention skills.

## How to read this file

Tags on every claim:

- **[E]** evidence: a study, a corpus, data.
- **[P]** practitioner: a named person describing their own method, with a source.
- **[O]** observation: pattern seen across many explainers, or our own inference. Treat as a hypothesis.

Source confidence. These were fetched or searched in this session and are
quoted as found: CGP Grey's "Iteration" post, the "Very Normal" script post,
Kurzgesagt's "Our video process" page, Parker and Stone's NYU talk (via press
write-ups), Fox Tree 2001 (abstract level), Mayer's effect-size table (secondary
summary), Chafe's one-new-idea constraint (review papers). Items marked
"(memory)" come from the author's prior knowledge of the person's work and were
not re-fetched. Check them before quoting any wording in a viewer-facing place.
Never quote any of these people in a film. This file is for craft only.

Links used:

- CGP Grey, Iteration: https://cgpgrey.substack.com/p/iteration
- Very Normal, How I write my scripts: https://verynormal.substack.com/p/issue-36-how-i-write-my-scripts
- Kurzgesagt, Our video process: https://kurzgesagt.org/youtube/
- Kurzgesagt, 1200 hours video: https://rosetta.to/u/kurzgesagt/how-to-make-a-kurzgesagt-video-in-1200-hours
- Parker and Stone at NYU: https://www.cheatsheet.com/entertainment/south-park-trey-parker-and-matt-stone-1-rule.html/ and https://thewrap.com/south-park-creators-visit-nyu-class-lessons-storytelling-30806
- Ira Glass, building blocks (summaries): https://visakanv.com/archives/2013/03/19/building-blocks-of-storytelling-ira-glass and https://www.storycenter.org/storycenter-blog/blog/2013/7/1/ira-glass-on-storytelling
- Fox Tree 2001, Memory & Cognition 29(2): https://link.springer.com/article/10.1023/a:1021980931292
- Chafe intonation units: https://languagelog.ldc.upenn.edu/myl/IRCS_Prosody1992/Chafe_IRCS_Prosody1992.pdf
- Halliday lexical density summary: https://en.wikipedia.org/wiki/Lexical_density
- Mayer principles table: https://www.unh.edu/teaching-learning-resource-hub/sites/default/files/media/2023-06/itow-research-based-principles-for-designing-multimedia-instruction-mayer.pdf
- BBC "Pictures and words" training film (1968): https://www.acmi.net.au/works/71558--pictures-and-words
- Patrick Uden on commentary: https://thetalentmanager.com/blog/229/8am-london-patrick-uden-on-making-commentary-work
- Grant Sanderson, Lex Fridman #118 and Q&A: https://rosetta.to/u/lexfridman/grant-sanderson-math-manim-neural-networks-teaching-with-3blue1brown-lex-fridman and https://rosetta.to/u/3blue1brown/q-a-with-grant-sanderson-3blue1brown
- Tom Scott process summary: https://rosetta.to/u/waveform/how-tom-scott-makes-videos
- MIT OCW "Becoming the next Bill Nye": https://ocw.mit.edu/courses/20-219-becoming-the-next-bill-nye-writing-and-hosting-the-educational-show-january-iap-2015/

The core finding in one paragraph. Good spoken explanation is not
"written text read aloud" and not "rambling". It is a chain of short
spoken units. Each unit adds one thing. Each is joined to the last by a real
logical link ("so", "but", "which means", "because"). The chain answers one
question the listener actually has. The picture does the showing. The voice does
the thinking the picture cannot show. Most AI scripts fail on the chain, not on
the vocabulary: the units are fine, the links are decorative.

---

## Part 1. The linguistics of speech

### 1.1 Speech is clause-heavy, writing is noun-heavy (Halliday)

- Halliday (Spoken and Written Language, 1985) says neither mode is simpler.
  They are complex in different ways. Writing packs many content words into one
  clause (lexical density, about 40 percent or more content words in written
  English, lower in speech). Speech strings many clauses together
  (grammatical intricacy): "and so ... which means ... because ...". [E/P]
  https://en.wikipedia.org/wiki/Lexical_density
- Written style turns processes into things (nominalisation): "the compression
  of the data enabled a reduction in latency". Speech keeps the process and the
  actor: "it squeezes the data, so it arrives sooner." [E]
- Technique: **de-nominalise.** Turn each heavy noun phrase back into who does
  what to what, then chain with "so".
  - Written: "Charge retention in the capacitor determines data persistence."
  - Spoken: "The capacitor holds a charge. As long as it holds, the bit is
    still there. When the charge leaks out, the bit is gone."
  - Fake: swapping long words for short ones but keeping the noun-heavy
    skeleton. "The charge staying power of the tiny tank decides bit life."
    Still a written sentence.
- Technique: **the clause chain.** Speech grows by adding a clause to the end,
  not by stuffing the middle: "There's a tiny switch, and it's either on or off,
  which means it can hold one bit, and a billion of them make a chip." Each
  clause is a place the voice can breathe. Limit: keep each link causal, and
  cap a chain at about three links before a full stop.
  - Fake: "and" chains that join things with no cause ("The chip is small and
    it is fast and it is cheap"). That is a list wearing a chain's clothes.

### 1.2 Intonation units: one new idea per breath (Chafe)

- Chafe (Discourse, Consciousness and Time, 1994) found that people speak in
  intonation units: short bursts, about 4-5 words, under about 2 seconds, each
  ending in a pitch change or pause. His "one new idea constraint": a unit
  tends to carry at most one new idea, because consciousness lights up one thing
  at a time. [E] Reviews (and some 2026 cross-language tests) support it as a
  strong tendency, not a hard cognitive law; denser units are sometimes understood fine. [E]
  https://languagelog.ldc.upenn.edu/myl/IRCS_Prosody1992/Chafe_IRCS_Prosody1992.pdf
- Pattern in real speech: given information is light (pronouns, repeats), the
  new thing is one noun or verb phrase at the end of the unit. [E]
- Technique: **write in breath units.** Break each sentence in the script at the
  places a speaker would pause. Each line gets one new thing. Test: say the line
  and count new nouns. More than one, split.
  - Example (a pixel film on DRAM):
    "Here is one cell. / It's a tiny bucket. / A full bucket means one. / An empty one means zero."
  - Fake: lines broken for looks, with no pause logic, or one idea per line but
    each line a fragment ("Tiny. Fast. Everywhere."). Fragment stacking is a
    tic, not rhythm.
- Technique: **given then new.** Start each line with the thing already on
  screen, end with the new fact. "That bucket leaks. / In about sixty
  milliseconds it's empty." [E/O]

### 1.3 Involved versus informational register (Biber)

- Biber (Variation Across Speech and Writing, 1988) found a main dimension
  running from "involved" (conversation: first and second person pronouns,
  contractions, private verbs like "think" and "feel", "that" deletion, hedges,
  "so" and "because" clause links, present tense) to "informational"
  (nouns, long words, prepositional phrases, passives). Good explainers sit in
  the middle: informational content, involved delivery. [E]
- Technique: **keep the content words precise and the glue conversational.**
  Technical nouns stay exact ("capacitor", "transistor"). Everything around
  them is contraction, "you", "so", "because", "I think".
  - Fake: informational content in involved costume: "So, basically, the
    transistor, you know, is kind of a switch." The glue is there, the
    precision is gone, and "basically" and "kind of" hedge nothing.

### 1.4 Orality (Ong)

- Ong (Orality and Literacy, 1982) lists habits of thought that sound
  "oral": additive rather than subordinative (and, and, and), aggregative
  (stock epithets), redundant (repeat so the listener who zoned out can rejoin),
  agonistic (framed as contest or problem), close to the human lifeworld
  (concrete, situational), empathetic and participatory. [P]
- Use: **redundancy is a feature in speech.** A listener cannot re-read. A
  second pass in different words is a kindness. (Teaching skill's "one rephrase"
  is this.) **Concrete over abstract**: "a mile of wire", not "a long conductor".
  **Agon**: framing things as a struggle (the charge leaks, the engineers
  fight it) is natural oral thinking.
  - Fake: redundancy as padding ("In other words ... Put simply ... To put it
    another way ..." three times in a row) or recap lines that restate with no
    new angle.

### 1.5 Discourse markers do real work

- "So", "now", "well", "okay", "right", "actually", "anyway", "look" are not
  filler. They mark structure: the speaker's move between units (Schiffrin,
  Discourse Markers, 1987; Fox Tree & Schrock on "oh" and "well"). [E]
  - "So" = this follows from what I just said, or I am starting the next step.
  - "Now" = shift of frame or time; the next bit is the new focus.
  - "Well" = the answer is not the simple one expected.
  - "Okay" = checkpoint, we agree on this, moving on.
  - "Actually" = correcting an expectation (yours or the listener's).
  - "But" = the thing I just set up is going to fail or complicate.
  - "Look" / "Here's the thing" = the stance is about to be stated. Ration it.
- Technique: **a marker only goes where its move happens.** Use "so" where a
  result follows, "but" where an expectation breaks, "now" where the frame
  shifts, and "okay" at a true checkpoint after a hard step.
  - Example: "The chip reads the cell. Okay, now the problem. Reading drains it."
  - Fake: markers sprinkled as decoration. "So, ..." opening every sentence,
    "Now, ..." with no shift, "Actually, ..." with no wrong expectation.
    Count them: more than one marker per three or four sentences, or the same
    one twice in a row, reads as a tic.

### 1.6 Disfluency, repair and restart

- Fox Tree (2001): "uh" and "um" can speed up recognition of the word that
  follows and heighten attention to it; a sentence with "um" is no harder to
  understand. Other studies: answers after "uh/um" were rated less likely to be
  correct than after silent pauses; Arnold et al. (2003) found listeners expect
  new or hard-to-name referents after a disfluency; Corley & Stewart (2008)
  conclude listeners track hesitations but speakers do not use them on purpose. [E]
  https://link.springer.com/article/10.1023/a:1021980931292
- So: disfluency works as an attention cue for the next word, and as a
  signal of effort and honesty. It costs credibility if overdone. [E/O]
- **A written repair can help** if it models real thinking: "It's the
  thing that, no, wait, it's the other way round." That is a self-correction
  that corrects a wrong picture the listener also has. It works when it follows
  a real slip a viewer would make.
  - Example: "The cell holds a charge. Well, a leaky charge. It holds it for
    about sixty milliseconds, and then it's gone."
  - Fake: scripted "um"s and "you know"s, or the fake false start to simulate
    thinking ("It's... how do I say this... it's a switch."). The voice model
    will read them as stage business, and a listener catches rhythm that is too
    regular. Rule: no written "um", "uh" or "like". A repair must correct a
    real, specific wrong idea.
- Technique: **the well-actually repair, used 1-3 times in a film.** State the
  simple version, then correct it with a sharper one. "Not quite" only after a
  true oversimplification. Pairs with the teaching skill's misconception move.

---

## Part 2. How the best explainers say they work

### 2.1 Grant Sanderson (3Blue1Brown)

- Script and animation are built together. The script is a plan that is
  revised after the visuals are seen; a script is "done" when the "aha" has
  landed. When a promised video never ships, it is usually because he could not
  get the script to feel compelling. [P] Q&A and Fridman #118 summaries above.
- On teaching approach (memory, check): he writes for his past self, who did not
  yet understand; he tries to find the problem a concept was invented to solve,
  and lets the viewer feel the need before the definition ("make the viewer
  discover or want the idea"). [P]
- Technique: **the need before the name.** Show the problem the idea solves,
  let the viewer reach for a fix, then give the idea. This is "pose, try,
  reveal".
  - Example: "Two numbers. A million wires. How do you find the right one
    without checking them all? Try it. Now watch what the chip does."
  - Fake: "You might be wondering how it works." The need is announced, not felt.
- Technique: **write the narration after you know the animation's beats.**
  Draft the spine, sketch each beat's picture, then rewrite the line to the
  picture. [P]

### 2.2 Derek Muller (Veritasium)

- His PhD work on misconceptions in video: viewers who heard a clear, correct
  explanation often felt they understood and learned nothing; videos that
  first aired the common wrong idea did better. [E] (Muller 2008 thesis and
  papers; already used in research.md.)
- In interviews he describes starting a video from a question people get wrong,
  using street interviews to show the wrong answer, and spending long on
  choosing the one demonstration. (memory, check) [P]
- Technique: **let the wrong answer be said by a person.** In a pixel film,
  a character in the world guesses wrong, out loud, in the viewer's voice.
  - Fake: "Most people think X. But they're wrong." A claim about people, no
    person, no stake.

### 2.3 Kurzgesagt

- Their own process page: research from books and papers, expert review, then
  drafts: "roughly a dozen" per their page, with a planning slide "Write many,
  many, many drafts" in a secondary report. Writing is the bottleneck. After the
  script, a sketching phase fixes visual metaphors, then illustration. The
  narrator's recorded voice sets the timing that animators follow. [P]
  https://kurzgesagt.org/youtube/
- Technique: **the script is allowed many drafts, and each draft has one job.**
  Draft 1 facts and spine, draft 2 cut, draft 3 voice, draft 4 picture fit,
  draft 5 listen. See Part 7.
- Their house habit, visible in the videos: one framing question, a scale
  comparison for every big number, and a fixed beat where a viewer's naive
  model is stated and broken. [O]

### 2.4 CGP Grey

- Process, in his own words: collect a folder of material, a very rough
  "zeroth draft" built up over weeks (often on walks), then promote to active.
  Start at 5,000-10,000 words and iterate with two goals, "Clearer" and
  "Shorter", to 800-1,200 coherent words. About 30-50 drafts. Stuck? Draft with
  pen and paper, which reveals what to cut and a better order. "Too little
  butter over too much bread." About one in three active scripts is still
  dropped. [P] https://cgpgrey.substack.com/p/iteration
- Technique: **overwrite, then cut for clarity.** Pour in everything, then
  repeatedly ask of each paragraph "does it make the next thing clearer?" and
  "can it be shorter?" A script that is too long is usually a spine problem,
  not a trimming problem.
- Technique: **paper reorder.** Print the beats on cards or paper. Order is
  easier to see away from the editor.
- Fake: asking a model for "a 10 minute script" in one pass. That yields
  evenly spread bread with no butter. The human method is the reverse: pile
  high, cut hard, find the through-line by cutting.

### 2.5 Tom Scott

- Heavily scripted, written in roughly the way he talks, researched widely and
  then condensed into a narrative. [P] summary above. (He has also said the
  script is for the voice: sentence length follows breath. memory)
- Technique: **write the script as the take.** If you would not say it to a
  friend in that sentence, rewrite it until you would.

### 2.6 Vsauce (Michael Stevens)

- Style: the "mind-bending" chain. A question leads by associative steps to an
  unexpected one, each step a small surprise that is also logical, and the
  video returns to the first question at the end. Slow, curious delivery;
  long pauses; "or is it?" stance of live thinking. [O/memory]
- Technique: **ladder of questions.** Each answer opens the next question, and
  the last answer loops back to the first. See 4.4.
- Fake: random-feeling "but wait, there's more" leaps with no thread.

### 2.7 Wendover and Half as Interesting (Sam Denby)

- Pattern: open on a puzzling real-world observation, give a human-scale
  reason, then escalate by economics: "which means ... so ... and that is why".
  Tight cause-and-effect and numbers made human. [O/memory]
- Technique: **the reason behind the reason.** Ask "why is that?" three times,
  and let the third answer be the surprising one. "Why is the runway there?
  Because land is cheap. Why cheap? Because nobody wants the noise. Why?" Each
  "why" is a unit; the three form one chain.

### 2.8 Johnny Harris

- Journalist's method: begin with a scene or a personal question, then widen to
  the system; on-camera, he says what he does not yet know and what he found
  surprising. Maps and paper-craft as the visual language. (memory; he also has
  a "How I write" podcast, not fetched) [P]
- Technique: **name your own not-knowing.** "I thought it was just a switch. It
  isn't." A narrator who changes their mind in front of you is easier to trust.
  Fake: see Part 5, surprise.

### 2.9 Steve Mould and Mark Rober

- Mould: starts with the demonstration, does it before explaining it, and
  explains in plain steps, plus a stated "this is where it gets weird". (memory) [P]
- Rober (memory, check wording): his videos follow a rhythm of hook, build,
  small failures that go wrong on camera, a payoff bigger than promised, and a
  scene where the point is said plainly. He has said the first 30 seconds make
  or break and that failure is the middle of the story. [P]
- Technique: **the demonstration is the explanation.** Run the effect first,
  say what happened, then why. In a pixel film, the thing runs in the world,
  and the line says what it did.
- Technique: **small failures in the middle.** A try that does not work (the
  cell loses its charge) is a better "but" than any rhetorical question.

### 2.10 Feynman and Walter Lewin

- Feynman's lectures and interviews (memory): picks a concrete, physical
  image; admits what is not known ("I don't know"); refuses to use a term
  without giving what it does; stays curious in the voice. His "fun to
  imagine" tone treats the viewer as capable of the real answer. [P]
  Interview "Fun to Imagine" (BBC, 1983). Check before quoting.
- Lewin (MIT 8.01, memory): physical demonstrations with stakes (the pendulum
  to the face), stated prediction before the demonstration, calm explanation
  after. [P]
- Technique: **predict, then run, then explain.** Say the bet aloud before
  the result. "I think it falls. Let's see."
- Technique: **say "I don't know" when it is true.** Sourced uncertainty is the
  most human sentence a script can contain, and the cheapest to fake.

### 2.11 Radio and audio storytelling

- Ira Glass: a story is two building blocks. The anecdote: a sequence of
  actions ("this happened, then this") that keeps raising and answering small
  questions. The moment of reflection: the point, the "why are we telling you
  this", usually said plainly. Alternate them. Without reflection, an anecdote
  is just events. [P] Summaries above; original is a 2009 video series.
- Glass also says: write like you talk, and "kill your darlings". On tape, the
  best bits are where a person stops sounding like they are performing. (memory) [P]
- Radiolab (Jad Abumrad, memory): the format is a conversation between two
  curious people who build up a puzzle; sound design is used as punctuation;
  they leave in the "wait, what?" and the sound of figuring it out. [P]
- NPR training (Sound Reporting, memory): write for one listener, one idea per
  sentence, put the verb early, say a number once, no parentheses, "tell the
  story, then tell what it means". [P]
- BBC radio and TV (memory): "write for the ear", read aloud, short sentences,
  never rely on a listener remembering the first half of a long sentence. [P]
- Technique: **action beat then reflection beat.** After a stretch where
  something happens in the world, one line says what it means. Then the world
  moves again.
  - Example: action: "The cell is read. The charge pours out. The bit is read
    as one." Reflection: "So reading the cell destroys it. That's the whole
    problem."
  - Fake: the reflection line is "And that changes everything." It does not say
    what it changes.
- Technique: **the host is a person who is figuring it out with you.** The
  narrator's job is the thinking aloud, not the announcing.

---

## Part 3. Words and pictures

### 3.1 What TV documentary writers teach

- The BBC's 1968 training film "Pictures and words" is about writing commentary
  to picture: shot lists, timing words to pictures, letting images carry the
  story, and showing how the same pictures tell a different story under
  different words. [P] https://www.acmi.net.au/works/71558--pictures-and-words
- Patrick Uden (former BBC director, NFTS tutor) says in effect that, ideally,
  the rest is done by music, actuality and sound effects, and commentary does
  the minimum. [P] https://thetalentmanager.com/blog/229/8am-london-patrick-uden-on-making-commentary-work
- Common rules in commentary-writing teaching (memory, widely repeated; not
  traced to one source): "don't say what we see, say what we can't"; "touch the
  pictures", meaning the word lands at, or just after, the thing it names;
  "write to the cut"; leave gaps; commentary adds meaning, place, time, stakes,
  or feeling that the picture cannot. [P/O]
- Attenborough (memory): sparse narration, a sentence or two then silence;
  the line often lands on the cut or on the animal's move; plain words, one
  precise verb, a dry joke; very few adjectives; he often says what the
  animal is doing a half-second after the viewer has started to see it. [P/O]

Techniques:

1. **Say what the picture cannot show.** Each beat, ask: what is on screen, and
   what is the one thing a viewer cannot see? Say only that. Do not narrate the
   image.
   - Picture: a pixel bucket draining. Weak: "The bucket drains." Good:
     "Sixty milliseconds. That's all the time you get."
   - Fake: describing the picture in nicer words ("The little tank slowly
     empties.") or ignoring the picture and talking about something else.
2. **Land on the move.** The name comes just after the thing appears or moves.
   Voice first by a beat, picture second, never the reverse (the attention
   skill's "sound leads"). In practice: the line starts as the thing begins,
   and the key word lands at the cut.
3. **Leave gaps.** After a line that lands, let two to four seconds of picture
   and sound carry. The film should have shots where nobody speaks.
   Rule: no stretch of more than about 25 seconds of speech without a
   deliberate gap in a visual-heavy section. [O]
4. **Write to picture, not to a topic.** Every line is attached to a beat's
   picture. If no picture can be drawn for it, the line is probably an essay
   paragraph and belongs cut or turned into an action.
5. **Same job, different division of labour.** Picture: show, scale, motion,
   comparison. Voice: cause, stakes, the number, the name, the feeling. [O]

### 3.2 The research (Mayer and cognitive load)

- Temporal contiguity: learners do far better when narration and the matching
  picture arrive together, not one after the other. Reported d about 1.2-1.3
  (8 of 8 tests in the latest table). [E] Mayer table above.
- Signaling: cues that point at what matters (a highlight, an arrow, a word
  stress) help. d about 0.7. [E]
- Redundancy: adding on-screen text that duplicates narration does not help,
  and often hurts (effects vary by edition, from d 0.1 to larger harm in some
  tables). [E] Practical: do not put the full sentence on screen as well as in
  the voice. Show a label or a number, say the sentence.
- Coherence: remove interesting extras that do not serve the point (d about
  0.86). [E] This is the research case for cutting the fun fact that does not
  serve the spine.
- Dual coding (Paivio) and modality: words in voice plus pictures beats words in
  text plus pictures, because the two channels do not fight. [E]
- Technique: **the on-screen word is a label, the voice is the sentence.** Never
  both the same sentence. Key numbers appear as pictures, with the spoken number
  matching the visual.
- Technique: **point, then say.** Where the screen is busy, move or highlight
  the thing at the same instant the voice names it.

### 3.3 How channels plan visuals with the script

- 3Blue1Brown: script and animation are developed together, the animation
  changes the script. [P] Q&A above.
- Kurzgesagt: script, then sketch/storyboard to fix the visual metaphor for
  each scene, then illustration, with voiceover timing animation. [P]
- MinuteEarth: storyboard first, final drawings only after direction is
  settled. [P]
- BBC style: the two-column AV script. Left: picture (shot, action, graphic).
  Right: sound (commentary, music, effects). Each row is a beat. [P/O]
- Technique: **the two-column script.** For us: for each beat, left cell is the
  pixel scene (what moves, where the eye goes), right cell is the narration
  line and the sound cue. A row with a long right cell and a vague left cell is
  a failure. A row with no right cell is allowed and often best.

---

## Part 4. Long-form coherence

This is the owner's main pain. A 10-minute film feels like "a series of
paragraphs" when each section answers its own question and none answers the
film's question.

### 4.1 One spine

- **Spine**: one question the whole film answers, and one sentence the viewer
  can say at the end ("It takes a million tiny leaky buckets and a refresh
  every sixty milliseconds"). Every section either moves toward that answer or
  is cut. (Coherence principle, Mayer: extras hurt. [E]) (CGP Grey's "Clearer,
  Shorter" is this in practice. [P])
- The test: can you say the film in one sentence of the form "X seems like Y,
  but actually Z, because W"? If not, there is no spine yet. [O]
- Technique: **write the last line first.** The ending sentence the viewer
  will repeat fixes what everything else is for. Then write the question that
  makes that sentence a good answer.
  - Fake: a "theme" ("memory is amazing") instead of a question with an answer.

### 4.2 But and therefore (Parker and Stone)

- Stone and Parker told an NYU class: between every pair of beats there should
  be "therefore" or "but", never "and then". If the connector is "and then",
  the beat has no causal tie and can be cut or reordered. They outline on a
  whiteboard and check the connector at each joint. [P]
  https://www.cheatsheet.com/entertainment/south-park-trey-parker-and-matt-stone-1-rule.html/
- For explainers: the beats of a mechanism are naturally "therefore": the
  cell holds a charge, therefore it can store a bit. The "but" is where the
  design fails: but the charge leaks. Therefore it needs a refresh. But
  refresh uses power. Therefore ... Each "but" is a new open question.
- Technique: **the joint check.** Write the beat list. Between each two beats
  write the connector (BUT, THEREFORE, BECAUSE). Any joint that reads "AND
  THEN" or "ALSO" or "NEXT" is a defect. Fix by finding the real tie, merging,
  or cutting.
  - Fake: "But" and "so" used as sentence starters while the actual relation is
    still "and then". The word is there, the logic is not. Test: delete the
    connector word and ask whether the second beat still needs the first.
    If it does not, the beats are a list.

### 4.3 Setup and payoff, escalation, the turn

- Every item in the film is either a setup (a question, a promise, a
  constraint) or a payoff (its answer, the cost, the twist). The film's
  quality is the ratio of paid to unpaid. (Attention skill: "every loop pays
  off".) [O]
- **Escalation**: each solution creates a harder problem. The leaky bucket
  needs a refresh; the refresh costs time; the time limits speed; speed is the
  thing we wanted. Each step is a bigger cost, not a different topic. [O]
- **Act turn**: at about the midpoint, something should change the question:
  the thing we thought we were solving turns out to be a different problem.
  This is also the re-hook. [O] (Attention skill: re-hook by changing the
  question, not the scenery.)
- **The long-form pattern that works**: one question, a wrong first answer,
  a try, a failure, a better try, a bigger failure, the real answer, a coda
  that sends the answer back to the opening picture. [O]
- Technique: **the problem ladder.** Write the film as 5-8 rungs. Each rung:
  "We need X. Try A. It fails because B. So we need Y." The bottom rung is the
  question; the top rung is the answer. Rungs make the sections; the sections
  inherit the "but".

### 4.4 Transitions that carry a question

- The cheap transition announces: "Now let's look at how the refresh works."
  The good transition makes the next topic the answer to the last problem:
  "So the bucket leaks. What's the fix? Fill it back up, before it's empty.
  Every sixty milliseconds." The new section is the solution to the open
  question. [O]
- Technique: **end every section on an unanswered question that the next
  section's first line answers or opens.** The question must be one the viewer
  almost asked. The last line of a section is the "but". The first line of the
  next is the "therefore".
  - Fake: "Next, let's talk about...", or the rhetorical hook "But how does
    this actually work?" A question the viewer did not have and the script does
    not answer in the next line.
- Technique: **never name the next section.** Put the next problem in. See
  attention skill: never signal the ending.

### 4.5 Why arc beats list

- Stories are remembered better and are more engaging than lists of the same
  facts; narrative transportation reduces counter-arguing (Green & Brock 2000);
  causal links are what readers use to recall (Trabasso & van den Broek 1985,
  causal-chain events are recalled more). [E]
- In plain terms: a viewer keeps the facts they can hang on a cause. Facts with
  no link are the first to go. [O]
- Practical: a "5 reasons" structure is allowed only if it escalates (each
  reason bigger or stranger than the last) and each reason sets up the next.
  Otherwise use a chain.

### 4.6 Drafting methods that keep the whole in view

1. **Talk it out first.** Tell the story to a person or a mic with no notes,
   then transcribe and edit. Many audio and video makers do this; Grey's
   morning-walk zeroth draft is the written cousin. [P/O]
   What it fixes: you discover what you actually know, in what order you need
   it, and where you say "wait, I have to explain X first". The words you use
   unprompted are the plain ones.
2. **The bar test**: explain it to a friend in the time of one drink. What did
   you say first? What did you skip? Whatever you skipped is probably the
   cut. Whatever you backtracked to explain is a missing setup. [O]
3. **One-sentence and one-minute versions.** If the film cannot be told in a
   sentence and in a minute, it will not make sense in ten. [O]
4. **Outline with bullets as you would say them.** (Very Normal: write bullets
   as spoken lines, not topic labels, to avoid long sentences; alternate
   between the hook and the middle; leave knowledge gaps as bullets and fill
   them from research.) [P]
5. **Read-aloud pass** at speaking pace, standing. Mark where you breathe wrongly,
   stumble, or run out of air. Fix those lines. [P/O: radio and BBC practice]
6. **Table read.** A second reader (or a different voice) reads it cold.
   Where they stumble, or where they ask "what?", is a defect. For agents: a
   fresh-context reviewer reads the script once and writes back what they
   understood, with no help. [O]
7. **A day away.** Review after a break. (Very Normal.) [P]
8. **Cut for clarity, then for length.** (Grey.) [P]

---

## Part 5. Conversational presence, and the cheap imitation

Models fake presence by inserting the markers of it. The rule for each: the
marker is allowed only if the thing behind it is real and specific in the
script, and the viewer can see where it came from.

### 5.1 Stance and opinion

- Real: the narrator commits: "That's a bad design, and here is why." or
  "I think this is the clever part." A stance gives the listener something to
  agree or argue with. It is a claim, with a reason, about the material. [O]
- Fake: "Honestly, ..." "To be fair ..." "And that's the crazy part." Words
  that signal sincerity without any claim. Or a balanced "some say this, some
  say that" with no view.
- Technique: **one stance per section.** One sentence per section that
  says "this is the good part", "this is the dumb part", or "this is where
  engineers cheated", and gives the reason in the next line. Where the
  sources disagree, say so and say which is better supported.

### 5.2 Specific concrete detail

- Real: the one detail only someone who looked closely would know: "The first
  chips held 1,024 bits. The word 'kilobit' was new." [O]
- Fake: generic color ("a tiny but mighty marvel"), or round invented numbers.
  Every number and fact maps to the ledger (project rule 6).
- Technique: **the detail that does work.** A detail earns its place if
  it changes what the viewer understands or expects. Cut details that only
  decorate.

### 5.3 Genuine reactions ("this surprised me")

- Real: a reaction tied to a specific expectation and a specific finding:
  "I expected the chip to hold the bit for hours. It holds it for a sixtieth of
  a second." The surprise is the gap between a stated expectation and a stated
  fact. [O]
- Fake: "But here's where it gets interesting." "And this is where things get
  wild." "You won't believe what happens next." A surprise label with no
  expectation set and no gap shown. Test: if you cut the label, does the next
  sentence still land? Then the label was empty. If you cut the expectation,
  does it fail? Then the surprise was never real.
- Technique: **expectation, then gap.** One line for what a smart viewer would
  guess (given in the voice and the picture), then the fact. The number does the
  surprising. Never say "surprisingly".
- Hard limit: a narrator who has not read the thing "feeling" surprise is a
  lie by construction. Allowed: reactions to facts a first-time reader would
  find surprising ("Most people would guess..."), stated as the viewer's guess.
  Not allowed: personal first-person stories that did not happen. The owner's
  rule: no invented experiences.

### 5.4 Humor from the material

- Real: the dry observation that is simply true and a little absurd: "Every
  sixty milliseconds, the chip rewrites its memory, just to keep it. Memory
  that has to be told every second what it remembers." Humor comes from
  precise understatement. [O]
- Attenborough, Kurzgesagt, Wendover all rely on dry understatement and
  scale. [O]
- Fake: jokes pasted on ("Talk about a bad day!"), pop-culture references, "I
  mean, wow." A joke should be removable only by losing information.
- Technique: **find the absurd in the number or the process, and say it flat.**
  Understatement: state the huge thing in a small word. "That's a lot of
  buckets."

### 5.5 Understatement and restraint

- Real: say less after the big number. Let the picture sit. "Sixteen billion.
  (pause)" [O]
- Fake: hype adjectives ("insane", "mind-blowing"), or an exclamation after
  every fact. Hype tells the viewer how to feel and takes the feeling away. Also
  plain-spoken-style.md bans these.
- Technique: **big fact, small words, then silence.**

### 5.6 Concessions and honest doubt

- Real: "This sounds wrong. It did to the engineers too, at first." or
  "Nobody knows exactly why." A concession names the listener's objection before
  they raise it. [O] It also lines up with the teaching skill's naming the
  wrong idea. Hedging by evidence level (research.md) belongs here.
- Fake: "Now, you might be thinking..." followed by a thought nobody has.
  Or hedging everything ("maybe", "perhaps") so nothing is claimed.
- Technique: **the objection a real viewer would have, said in their voice,
  then answered in the next line.** Write the objection by imagining the
  fresh reviewer's confused comment.

### 5.7 Direct address, honestly done

- Real: "you" where the viewer is actually asked to do something: guess,
  look, or imagine. "Look at the top row." "Which bucket empties first?" [O]
- Fake: "As you can see", "You've probably heard", "Let's dive in", "Buckle up",
  and "we" for what only the film does ("Let's see what happens" when nothing
  waits to be seen). Also fake intimacy ("I know what you're thinking").
- Technique: **address only when there is an action.** Each "you" or "let's"
  maps to something the viewer does on screen.

### 5.8 Real questions

- Real: the question is one the viewer is already holding, and the next line
  starts to answer it or the world starts to show it. [O]
- Fake: formulaic questions: "But what does this mean?" "So how does it work?"
  "Why does this matter?" at a section start with no particular object. Test:
  could the question be pasted into any film? Then it is formulaic. A real
  question names things in this film: "Why doesn't the bucket just stay full?"
- Technique: **a question names its objects.** If a question has no specific
  noun from the film in it, rewrite it.
- Technique: **ask once, answer at once.** Max one open question at a time
  (attention skill), stated as a question the viewer could shout at the screen.

### 5.9 Rhythm, pauses and the turn

- Real: mixed length, with the longest line carrying the least new information
  and the shortest carrying the most. A pause after the line that clicks. A
  very short line after a long build. [O/P: radio]
- Fake: uniform rhythm (every sentence 8 words), or "short. punchy. fragments."
  repeated as a pattern, or the rule of three used every paragraph ("fast,
  small, cheap"). Models lean on triads and on "It's not X, it's Y".
  Count them: more than one "not X, it's Y" per two minutes is a tell.
- Technique: **the long-long-short.** Two longer explanatory lines, then a
  short one that states the point. Do not repeat the same shape twice in a row.
- Technique: **pause marks are decided with the picture.** A pause is placed
  where the picture needs a moment: a number lands, a thing moves, a title
  appears. `{pause 1.5s}` is paired with a beat in the left column.

### 5.10 The shape of an anecdote beat (Glass)

- Real: "A, then B, then, to everyone's surprise, C." Then one line of what
  it means. The beats are actions with people or things doing them.
- Fake: abstract summary of an event ("There were many challenges") or
  inventing a scene. Reconstructions must be labelled (project rule 6).
- Technique: **action, action, turn, reflection.** Four lines.

---

## Part 6. A catalogue of fake-human tells in model scripts

Use as a grep and a read-aloud checklist. Each one is allowed at most once per
film, and only with the real thing behind it.

- Empty surprise labels: "here's where it gets interesting", "but wait",
  "what happens next will...", "and that's when things got wild".
- Empty sincerity labels: "honestly", "to be fair", "let's be real", "the truth is".
- Section-opening rhetorical questions with no film nouns: "So, how does it work?"
- "Imagine..." as a default metaphor opener, then no mapping and no break.
- "It's not X, it's Y" and "not just X, but Y" repeated.
- Triads: three adjectives or three clauses by reflex.
- "Let's dive in", "let's break it down", "buckle up", "Now, let's turn to".
- Signposting the structure: "First ... second ... finally ..." in a 10-minute
  narrative that should have a causal chain.
- Meta-sentences about the explanation: "This is important", "Remember this",
  "This is the key insight". Say the insight instead.
- Fake disfluency: "um", "like", "you know", false restarts.
- Summary-restating paragraphs that add no angle.
- Uniform sentence length and uniform section length (every section 90 s).
- Narrator reactions to things the narrator never encountered ("I was shocked").
- Closing with a grand statement about "the future" or "what it means for all of us".

(Overlaps with `skills/narration/references/ai-tells.md`; keep that file as
the master lint list and merge any additions there.)

---

## Part 7. Results

### (a) The 20 most useful techniques, ranked

Ranking is by: how much it fixes the owner's stated problem (a ten-minute whole
that fits the picture) first, then by how often models get it wrong.

1. **One spine sentence, written first** ("X seems like Y, but Z, because W").
   (4.1)
2. **The joint check: every beat connects with BUT, THEREFORE or BECAUSE,
   never AND THEN.** (4.2, Parker and Stone)
3. **The problem ladder: 5-8 rungs, each "need, try, fail because, so need".**
   (4.3)
4. **End each section on the open question the next section's first line
   answers; never announce the next topic.** (4.4)
5. **Say what the picture cannot show; never narrate the image.** (3.1)
6. **The two-column AV script: a picture cell and a voice cell for every beat.**
   (3.3)
7. **Talk it out loud first, transcribe, then edit.** (4.6)
8. **Expectation, then gap: a surprise is a stated guess plus a fact.** (5.3)
9. **Write in breath units: one new idea per line, given before new.** (1.2)
10. **De-nominalise and chain clauses: actors and verbs, "so", "which means",
    "because".** (1.1)
11. **Action beat, then one reflection beat (Glass).** (2.11, 5.10)
12. **The need before the name: show the problem the idea solves, then the
    idea.** (2.1)
13. **Land on the move: the key word arrives with the thing's motion or cut;
    leave gaps with no speech.** (3.1)
14. **Overwrite, then cut for "clearer" and "shorter" (Grey); reorder on paper.**
    (2.4)
15. **Small failures in the middle: a try that goes wrong is the "but".**
    (2.9, 4.3)
16. **One stance per section, with its reason.** (5.1)
17. **The objection a real viewer would raise, in their voice, answered at
    once; the well-actually repair used 1-3 times.** (1.6, 5.6)
18. **Discourse markers only where their move happens.** (1.5)
19. **Predict, run, explain: say the bet before the result.** (2.10)
20. **Fresh-reader table read plus a read-aloud pass at speaking pace.** (4.6)

### (b) A drafting method for a 10-minute script that holds together and fits the picture

An agent can follow this in order. Each step has an output and a check. About
1,350-1,500 spoken words at the channel's pace; adjust to the channel's wpm.

**Step 1. Spine (output: 4 lines).**
Write: the question the film answers; the answer in one sentence the viewer
can repeat; the common wrong answer; the opening picture. Check: the sentence
has the form "X seems like Y, but Z, because W". If you cannot write it, the
research is not finished, go back.

**Step 2. Problem ladder (output: 5-8 rungs).**
For each rung: "We need ___. Try ___. It fails because ___. So we need ___."
The last rung is the answer and the first sentence of the spine. Check: read
only the "fails because" and "so we need" phrases. They should read as one
story. Each rung is one section of about 60-90 seconds. Put the biggest
surprise at or before the midpoint. Put the turn (the question changes) there
too.

**Step 3. Joint check (output: connectors).**
Write BUT / THEREFORE / BECAUSE between every pair of rungs and between the
beats inside each rung. Any "and then", "also", "next" is a defect. Fix by
re-ordering, merging, or cutting. Check: delete the connector words, and ask if
each beat still needs the one before it.

**Step 4. Talk it out (output: a rough transcript).**
Tell the film aloud, no notes, from the ladder, in 8-12 minutes. Transcribe
(a model may transcribe; the telling must follow the ladder, not be invented).
Mark: the places you backtracked (missing setup), the places you skipped
(probably cut), and the plain words you used for each term. Check: the transcript
contains the spine sentence, in your own words, near the end.

**Step 5. Beat table with picture (output: two-column table).**
Break each rung into beats of 15-30 words of voice. Left cell: the pixel scene,
what moves, where the eye goes, what is on screen as a label or number. Right
cell: the voice line, the sound cue. Rules:
- the voice never describes the picture; it says the cause, the stakes, the
  number, the name, or the feeling the picture lacks;
- every key word is attached to a picture event ("lands on the move");
- a number is a picture, the voice says it once;
- at least 1 beat in 4 in visual sections has no voice or a half-line, and each
  rung has one deliberate gap (2-4 s);
- an on-screen word is a label, never the sentence being spoken.
Check: cover the right column and the viewer still sees something happen on
every beat; cover the left column and the voice still makes sense as a
telling.

**Step 6. Set up and pay off (output: loop ledger).**
List every question, term, promise and constraint the script raises, with the
line that pays it. Anything unpaid is cut or paid. Teaching rules apply: a metaphor is
followed within two beats by the literal sentence and where it breaks; a term
is named only where it first does work.

**Step 7. Voice pass (output: script.md).**
Write each line as the take: contractions, "you" only where the viewer does
something, de-nominalised verbs, breath units, given before new, markers only
where their move happens. Add the presence items with their real support:
one stance per section; at most 2-3 genuine surprises, each an expectation
plus a number; one or two concessions; one or two "well, actually" repairs; one
dry understatement per act. Apply the fake-tell list (Part 6) as a search.

**Step 8. Sections as units (output: act ends).**
Check each section's last line: it states the full point of the section in one
plain sentence, then the open question. Check each section's first line: it
answers or opens from the last. Vary section lengths.

**Step 9. Read aloud (output: edits).**
Read at speaking pace, standing, and breathe only where the script lets you.
Mark every stumble, breath problem, and line you would not say to a friend, and
rewrite. Run `python3 skills/narration/scripts/lint_script.py`.

**Step 10. Fresh read (output: reviewer notes).**
A fresh-context reviewer gets the script and the beat table only. They write:
the spine in one sentence; what each section's question was; every term
defined without the metaphor; every place they were lost or bored; every line
that sounds like marketing. Compare with Step 1. A mismatch is a coherence bug.
Fix, then repeat from Step 9 once. A day's rest between drafts is better than
a third pass in a row.

**Step 11. Cut.** Ask of each paragraph: does it make the next thing clearer?
Can it be shorter? Remove any interesting fact that does not serve the spine
(Mayer's coherence effect). Aim to end 10-15 percent under the first complete
draft.

### (c) Before and after: how a great presenter would say it

Before = typical model prose. After = the same facts, spoken, with the craft
above. Wording of "after" is ours, in the channel's plain style.

**1. How a chip stores memory (DRAM).**

Before:
"At the heart of every computer is memory, a remarkable technology that stores
billions of bits of information. Each bit is held in a tiny component called a
capacitor, which stores an electrical charge. But here's where it gets
interesting: this charge doesn't last forever."

After (picture: one pixel bucket, a drip falling out):
"This is one cell. A tiny bucket. Full means one. Empty means zero. / And that's
all it is. / But look at it. It's leaking. / In about sixty milliseconds, it's
empty, and the one has turned into a zero. {pause} / So the chip has to do
something odd. Before the bucket runs dry, it reads it, and fills it up again.
Every sixty milliseconds. For every bucket. Billions of them."
Why it works: one idea per line (1.2); the "but" is a real failure shown (4.2,
2.9); the surprise is a number (5.3); the humour is the flat last line (5.4).

**2. How a model learns (gradient descent).**

Before:
"Neural networks learn through a process called gradient descent, which
iteratively adjusts parameters to minimize a loss function. Essentially, the
model gets better at its task over time."

After (picture: a ball on a bumpy hill of error, and the dial on each wire):
"The model starts out wrong. Completely wrong. It guesses, and we score the
guess. A big score means a bad guess. / Now the question is which wire to turn.
So it tries a tiny nudge on one wire, and checks: did the score go down?
If yes, keep it. If no, nudge the other way. / It does this for every wire, a
few billion times. Nothing clever. Just a lot of small corrections, each one
pointed downhill. / So what does 'learning' mean here? Numbers on wires
changing until the score stops falling. That's the whole thing."
Why: the need (a score) before the name (2.1); the literal sentence after the
picture (teaching rule); "so what does learning mean" is a question that names
film objects (5.8).

**3. How a transistor works.**

Before:
"The transistor is the fundamental building block of modern electronics,
acting as a switch that controls the flow of current."

After (picture: a pipe with a gate, a pixel valve):
"Here's a pipe with water in it. Nothing moves, because there's a gate. / Now
touch the gate with a tiny charge. And the gate lifts. / That's it. A tiny
charge controls a big flow. So one switch can turn another on, and that one
another, and that is all a computer ever does. / The honest part: real
transistors have no moving parts. The gate is an electric field. The pipe is
silicon. The picture is a story, and the real thing is smaller and weirder."
Why: prediction by picture, mechanism after (3.1); the metaphor break said at
once (teaching); stance in "the honest part" with content behind it (5.1).

**4. Why a hash table is fast.**

Before:
"A hash table is a data structure that maps keys to values using a hash
function, enabling constant-time lookups on average."

After (picture: a wall of numbered boxes and a name going into a machine):
"You have a million names and you want one. You could check them all. That's a
million checks. / Or: put every name through a machine that turns it into a
number, and the number tells you which box. / Go to the box. Look. One check. /
Okay, now the catch. Two names can give the same number. Then they share a box,
and you check a couple of names. Not a million. / So it isn't magic. It's
turning 'search the whole room' into 'walk to one shelf'."
Why: the clause chain and "so" where a result follows (1.1, 1.5); the
concession ("Okay, now the catch") at a true checkpoint (1.5, 5.6); the point
said plainly at the end.

**5. How a CPU decides what to do next (fetch, decode, execute).**

Before:
"The CPU operates in a cycle of fetching, decoding and executing instructions,
which is the fundamental rhythm that drives all computation."

After (picture: a pixel clerk and a long ribbon of numbers):
"Watch the ribbon. The chip reads one number off it. That number is an order:
add these two. / It does it. Then it reads the next number. / That is the
whole life of a processor. Read a number, do what it says, read the next one.
Three billion times a second. / No plan. No idea what the program is for. And
yet this is how a game, a video, a message to a friend all happen. / The
strange thing is how little there is to it."
Why: the voice names what to look at (teaching); literal after metaphor; the
stance ("the strange thing") is a real claim about the material; the big number
comes with small words (5.5).

---

## Open questions and caveats

- Several practitioner claims are marked "(memory)". Before this file is used to
  justify a rule in the skill, verify those against the original interview or
  talk. The best leads: Lex Fridman #118 (Sanderson), Ira Glass's four-part video
  on storytelling, Muller's "Khan Academy and the effectiveness of science
  videos" and his thesis, the BBC Academy commentary-writing pages, MIT OCW
  20.219 notes.
- The one-new-idea-per-unit claim is a strong tendency, not a law. Treat it as a
  drafting heuristic.
- Redundancy effect sizes vary a lot between Mayer's editions. The safe
  instruction is "do not put the spoken sentence on screen".
- Disfluency research is mixed. The safe instruction is to write repair for
  content (correcting a real wrong idea) and never to write filler.
- None of these techniques is a quality guarantee. Test with a fresh-context
  reader (Step 10) and with the owner's ear.
