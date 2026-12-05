# Tells: the catalogue of machine habits in writing, narration and explaining

Updated 2026-11-07. This file is for reviewers, the ear reviewer and anyone rewriting a
flagged beat. A writer drafting a script works from the method in [../SKILL.md](../SKILL.md)
and never from this file, because naming a phrase in a writer's prompt primes it
([research/ai-tendencies.md](research/ai-tendencies.md) §7, W1).

## How to use this file

- **One device is human rhetoric. A habit is the tell.** People say "not X but Y", answer their
  own questions and list three things. A viewer hears a machine when the same move returns every
  20-30 seconds, or when three different moves pile into one beat. `tells.py` counts most rules
  against an allowance per minute, and raises an ERROR when one beat holds three or more
  families (the cluster rule).
- **Rewrite the beat from its fact.** Find the ledger fact, the number and the named thing the
  beat exists for, then tell it the way you would tell a friend across a table, with its cause.
  Put the fix to yourself as a positive instruction ("say the claim with its number and its
  reason in one sentence"). After three tries on one beat, rewrite the section from the spine.
- **Never swap a synonym.** "Here's the snag" is the same tell as "Here's the catch". When the
  linter banned the literal "it's not X, it's Y", the habit moved into forms it couldn't see
 . Change the move and keep the fact.
- **Evidence tags.** [E] a study or data, [P] practitioner or editor consensus, [O] observation
  or judgement. The id after a tag (S1, L4, T5, V2) is the entry in
  [research/ai-tendencies.md](research/ai-tendencies.md). "Audit §3.2" is
  the channel audit, `channels/<id>/audits/human-voice.md`. Per-film counts and beat ids live in that audit, not here.
- **The Check column.** A code-formatted id such as `contrast` is a rule in
  `scripts/tell_rules.py`. `rhythm`, `questions`, `act-end` and `repeats` are checks computed
  in `scripts/tells.py` with no rule id. `lint` is the narration linter's lists
  (`BANNED_WORDS`, `BANNED_PHRASES`, `TEACHING_PHRASES`, the punctuation and triplet checks),
  which `tells.py` also runs. **human** means only a reader catches it, **ear** means only
  listening does (the ear reviewer, the read-aloud, the voiceover's hook sample).
- **Refresh every quarter.** Tells drift with each model generation: "delve" fell in 2025 and
  "quietly" rose (§0, L4). Re-read Wikipedia's era list, run `tells.py` over the latest drafts
  of every channel, add any phrase found in three or more independent scripts to
  `tell_rules.py`, and add its row here.

## Top 25 a viewer notices first

Ranked by how often heavy chatbot users name it, how many sources agree, how loud it is in
speech and how often our own past scripts did it (ai-tendencies §8a, reordered with the audits).

1. "Not X, Y" in every disguise (family 3)
2. The question the narrator answers in the next breath (2)
3. Staccato stacks, "Every token. Every time." (1)
4. Announcers, "Here's the thing", "where it gets interesting" (4)
5. Reveal questions, "The answer? Memory." (2)
6. The two-beat zinger that ends a section (1, 6)
7. Naming stamps, "That's called batching." (5)
8. Sincerity and drama adverbs: quietly, genuinely, honestly (7)
9. The classic words: delve, tapestry, testament, pivotal (7)
10. Dashes in any text, and spaced hyphens standing in for them (12)
11. Every section built the same way, ending on a recap (10)
12. Even cadence, every sentence one length (1, 13)
13. Cliffhanger clichés, "Let that sink in", "But wait" (4)
14. "Think of it as" openers and stacked metaphors (9)
15. Significance inflation, "serves as", "a turning point" (7)
16. Result tails, "..., making it faster" (7)
17. Crowned framing, "the real problem", "the whole point" (6)
18. The machine as a person, "the model wants" (9)
19. Groups of three by reflex (1)
20. A hedge after every claim, "one team's test, not a promise" (8)
21. Commands to the viewer, "Picture...", "Notice..." (4)
22. Generic examples and stock names, "imagine a baker", Elara (9)
23. Roadmaps and signposts, "Today we follow...", "Let's look at" (4)
24. Fake engagement, "Sounds simple, right?" (2)
25. No stance, both sides weighed equally (8, 11)

## 1. Rhythm

Our films' machine sound lives here more than in any word. Audited scripts averaged
8-9 words a sentence, and their length spread was close to identical.

| Tendency | Example | Why it reads as machine | What a person says instead | Check |
|---|---|---|---|---|
| The metronome | "Same laptop. Same program. Only the numbers inside it changed." | Every line gets the same pitch fall and the same pause, so the voice ticks [O] V2 | Chain clauses the way speech does, with so, because and which. Mean 12-16 words, and one sentence in six past 16 words carrying a reason | `rhythm`: mean under 9.5 ERROR, under 11 WARN, under 12% at 16+ words WARN |
| Fragments | "Gibberish." "Mostly, waiting." | A label said as a sentence drops the because [O] S4 | Put the word inside the sentence that explains it: "Its first attempt was gibberish." | `rhythm`: 3-word sentences over 5% WARN, over 10% ERROR |
| Staccato stacks | "Guess. Score. Work back. Turn." "No filter. No second chances. Just physics." | Rhythm with no content, the sound of a trailer [P] S4 | One sentence with a verb and a because. Keep a short line for the moment something lands, a few times a section | `rhythm`: run of 3+ lines of 5 words or fewer (4+ ERROR), `contrast-hard` |
| Uniform length | sd/mean 0.43-0.50 in audited scripts | Weak as a detector, tiring to the ear [E] S10 | Vary on purpose: a sentence that builds, then a short one after the payoff | `rhythm` reports it, **ear** |
| "So" opening every few lines | dozens of sentence-initial "So" per film, densest in the middle sections | A marker that does no work becomes a tic [O] V7 | "So" when a result follows, "but" at a turn, "now" when the scene changes | `rhythm`: over 5% WARN |
| Anaphora | "It was the first X. It was the last Y. It was never Z." | Mirrored structure looks designed [O] S6 | Start each sentence differently and let the sizes differ | `rhythm`: three openers alike WARN |
| Parallel two-beat lines | "Room decides what can run. Speed decides how fast it writes." | Built to be quoted, so it sounds written [O] | Join the pair with its link: "Room decides which models fit, and the pour decides how fast they write." | `rhythm`: parallel two-beat WARN |
| Groups of three by reflex | "A tower of numbers, a chip that reads them, a building that keeps the chips busy." | Experts named "always three items" as a cue [E] S5 | Two items, or four, or one with its detail | `lint` triplet INFO, **human** |

## 2. Questions

Six films asked 141 questions in about 74 minutes and answered 120 of them in the very next
sentence. A question every 25 seconds stops being a question.

| Tendency | Example | Why it reads as machine | What a person says instead | Check |
|---|---|---|---|---|
| Self-answered question | "Which would make it write faster? A bigger shelf, or a wider door? The door." | The loop opens and shuts in one breath, so the viewer never gets to guess [O] S2 | Ask about once a minute at most. Give it `{pause 1.5-2s}`, say the wrong guess the viewer probably made, then answer with the reason. Otherwise state it | `questions`: over 1 a minute WARN, over 1.5 ERROR, self-answered over 0.6 a minute |
| One-word answers | "Will the model fit in their memory? No." "Did we break it? No." | Yes-no ping-pong in the same voice [O] | Say the fact with its consequence: "The model is too big for one chip's memory, so it has to be split." | `questions`: answer of 4 words or fewer |
| Question chains | "A person? A rulebook? The text itself." | Three contours in a row, then the reveal [O] | One question that carries its options in a sentence, or a statement | `questions`, **human** |
| Guess prompts with no time to guess | "Pick one." "Take a guess.", answered at once | The line says guess and gives no guess [O] | A real pause and the likely wrong answer named, or cut the prompt | `command`, `questions` |
| Reveal questions | "The answer? Memory." "The catch? It's slow." "Why? Because the cache is full." | A fake open loop that closes in one word, and TTS gives each piece the same contour [O] S2 | Say the surprising thing as a statement with its cause | `reveal` ERROR |
| Connector questions | "So what actually happens...?" | A transition dressed as a question, dozens per film [O] | Start doing the next thing. If the viewer truly wonders, say it in their words | `connector-q` |
| Fake engagement | "You might be wondering why." "Sounds simple, right?" | A partner who always asks the convenient thing [O] S3 | The objection a real viewer has at that frame, in their voice, answered with substance, 1-3 per film | `fake-engagement` |

## 3. Contrast: "not X, Y" and every disguise

The most noticed tic, at about three times the human rate in some measures [E/P] S1. It makes
any claim sound like a correction of a strawman. The linter's two literal forms found zero in
audited films, while the disguises held 33 regex hits and about 15 more found by hand.

| Form | Example | Check |
|---|---|---|
| Literal | "It's not X, it's Y." "Not just X, but Y." | `contrast`, `lint` |
| Comma tail | "A ceiling, not a speed." "It's a soft brake, not a safety wall." | `contrast` |
| Two-sentence pivot | "It doesn't pick the answer. It picks the next token, by spinning a weighted wheel." | `contrast` |
| Fragment | "Not one guess. A chance for every token it knows..." | `contrast` (misses "Not one" on purpose) |
| About-frame | "This isn't about speed. It's about memory." "The question isn't X." | `contrast-hard`, `contrast` |
| Question then no | "A bug? No. A feature." | `contrast-hard` |
| Less, more | "Less a library, more a guess." "More than just a chip." | `contrast-hard` |
| Staccato negation | "No X. No Y. Just Z." | `contrast-hard` |
| Tailing negation | "The data loads instantly, no waiting." | `contrast` |
| Forget | "Forget the chip. Think memory." | `contrast` |
| Antithesis pair | "The score says better. The job says worse." | `rhythm`, **human** |
| Quiet form | "So space is not a fridge." "a clue rather than proof" (L13) | **human** |

**What a person says instead.** Say Y. When X is a belief real viewers hold, tell it once per
act as a small story: who expects what, then the event or number that breaks it, with the
because. "Space is freezing, so you'd expect cooling to be easy. On Earth, fans push air over hot
chips and the air carries the heat away. In space there's no air to carry it, so all that cold
doesn't help.", rewrite 8)

## 4. Announcers, reveals, signposts and commands

| Tendency | Example | Why it reads as machine | What a person says instead | Check |
|---|---|---|---|---|
| Announcers | "Here's the thing." "Here's the catch." "But here's where it gets interesting." | It narrates the importance instead of delivering it [P] L7 | Say the surprising thing first and let it surprise | `announcer` ERROR, `lint` |
| Cliffhanger clichés | "Let that sink in." "What happened next..." "But wait." "Stay with me." "Believe it or not." | YouTube autopilot phrases [O] V1, T11 | Change what the viewer wants to know, about every 60-90 s, with a new question the material raises | `announcer` ERROR |
| Reveal openers | "Here's something odd." "It turns out..." | A drumroll before the fact [O] | The odd thing itself, with its number | `reveal-opener` |
| Roadmaps | "Today we follow your question in. And we'll simulate..." "Let's follow your question all the way through." | Announces the structure the picture already shows [P] S13 | One promise at the open, as a question, then start doing the work | `signpost` |
| Announced transitions | "Now, safety." "Now the heat." "First... Second... Third... Fourth..." | A list of segments read aloud [O] | Bridge with the cause: "All that power ends up as heat, and space has no air to carry it off." | `signpost`, `listicle` |
| Commands | "Notice what's missing." "Imagine..." four times in one film | dozens of imperatives per film, a drill instead of a talk [O] | Point inside a sentence that adds something: "Nothing in this tower checks whether blue is true." | `command` |

## 5. Stamps, captions and meta lines

| Tendency | Example | Why it reads as machine | What a person says instead | Check |
|---|---|---|---|---|
| Naming stamp | "That's called continuous batching." "That's called overfitting." | "Show it, then name it" turned into a sentence of its own, 46 times with "called" [O] | Name it inside a sentence doing other work: "...and that rate, the bandwidth, is what sets the speed." The card stamps it | `naming-stamp` |
| Stamp without "called" | "That's tensor parallelism." "That's backpropagation." | The same stamp, about 15 more per audited film | As above | **human** |
| Caption lines | "This is the loss curve." "Here's one real dial in our model." | The voice repeats the pixels [O] | Point in a few words, then add what no pixel shows: the cause, the stakes, what the number means | `caption` |
| Meta lines | "That's the whole trick." "This is the key insight." "But the big idea is simple." | A fake aha that grades its own explanation [O] E8 | Give the idea and let the viewer judge it | `meta`, `real-x` |
| Highlighter echo | The highlighted on-screen line repeats the spoken line word for word | The sentence is built to be quoted, then said twice [O] | A label of 1-3 words on screen, the full sentence in the voice | **human** (shot list) |

## 6. Closers and zingers

| Tendency | Example | Why it reads as machine | What a person says instead | Check |
|---|---|---|---|---|
| Act-end zinger | "Save the old notes. Never redo old work." "A better score is a clue. The request is still the point.". About 14 of 44 acts end this way | The "hook, explain, zinger" loop [P] S7, T1 | One plain, complete sentence with its because, then the open question the next section picks up | `act-end`, `rhythm` |
| Aphorism | "And that changes everything." "The rest is history." "That's it." | A quotable with nothing behind it [P] S7 | Stop when the point is made, or name the next consequence | `meta` |
| Crowned framing | "The real problem is memory." "The whole point." "The one thing that matters." | Invents a ranking or a hidden truth to make a peak [P] L6 | The cause and its size. If it is the biggest, give the number that shows it | `real-x` |
| Chatty and platitude closers | "The next time you open an app, remember..." "Let me know in the comments." "Only time will tell." | Signals the end and fills it with nothing [P] T10 | End on the payoff | `closer`, `lint` |
| Cliffhanger after every beat | "But that's not the whole story." "But there was a catch." | A re-hook formula with no new question [O] T11 | A new question every 60-90 s, raised by the material | `announcer` partly, **human** |
| A closer reused across films | "That's our next film." ends two films on the same channel | The channel sounds templated [O] | A bridge written from this film's last fact | `repeats` with `--channel` |

## 7. Vocabulary

Audited films had zero banned words in 11,000, so this family matters most for
descriptions, titles, Shorts and new channels.

| Tendency | Example | Why it reads as machine | What a person says instead | Check |
|---|---|---|---|---|
| The classic words | delve, tapestry, testament, pivotal, crucial, landscape, underscore, vibrant, seamless | Measured LLM overuse, the first cue experts named (53%) [E] §6 | The plain word, or better, the specific thing that matters | `lint` `BANNED_WORDS` ERROR |
| Newer favourites | tapestries, enduring, nestled, boasts, resonates, synergy | Era drift [P] §0 | As above | `EXTRA_WORDS` in `tell_rules.py` |
| Sincerity and drama adverbs | "This is genuinely hard." "Quietly, the number kept climbing." "Honestly, the first model was a mess." | Fake sincerity, fake insider drama. "Quietly" is flagged across Claude, ChatGPT and Gemini [P] L4 | Delete it. If the fact surprises, the number does that | `drama-adverb` (one per film) |
| Model-favourite metaphors | load-bearing, sit with that, the shape of the problem, the engine of, doing the heavy lifting, the whole game, lean into | Claude-era phrases [P] L5 | The plain verb: is, happens, depends on, gives you. Then how big | `claude-metaphor` ERROR |
| Placement verbs | "The risk lives in the cache." "The idea carries weight." "It hits hardest at the edges." | Abstractions given an address [P] L5 | Where it happens, in what step, by how much | **human** |
| Stock and promotional phrases | "serves as a", "stands as", "a turning point", "pave the way", "shed light", "unlock", "deep dive", "rabbit hole", "fascinating" | Copula swaps and inflation, up to thousands of times the human rate [E] L1, L3, L9 | "Is", then one concrete consequence with a number | `stock-phrase` ERROR, `lint` |
| Result tails | "..., making it faster" "..., allowing engineers to..." "..., highlighting the importance of" | Participial clauses at 2-5 times the human rate [E] S14 | A new sentence with its own subject and "so" or "because" | `result-tail`, `lint` |
| Written connectors | thus, hence, consequently, that said, moreover, furthermore | Page register read aloud [E] V3 | And, but, so, then | `written-connector`, `lint` |
| Chatbot residue | "Great question." "I hope this helps." "Would you like me to..." | Leaks from sub-agent notes [P] L8 | Delete it | `chatbot` ERROR |
| Vague authority and quantity | "studies show", "many experts", "numerous challenges", "a variety of factors" | A source and a number missing [P] E7, L10 | Name who, when and how many, or cut the claim | `vague-authority`, `lint` |
| Cute diminutives | "tiny" and "little" a dozen times a film ("six little pieces") | Makes the world cute and the voice samey [O] | The size as a number or a comparison | **human** |
| Generic openers | "In a world where..." "Since the dawn of..." | No context, no scene [P] | A specific scene, object or question | `lint` |

## 8. Hedges and both-sidesing

| Tendency | Example | Why it reads as machine | What a person says instead | Check |
|---|---|---|---|---|
| Hedge tail after every claim | "That's one team's test, not a promise for every request.", nine in one film. "In our estimate, power is possible." | Honesty rules written as a clause after each claim [O] | Concede once per passage, where it matters, naming whose number it is | `hedge` |
| Hedge stacks | "may potentially", "could perhaps tend to" | Stacked qualifiers [P] S11 | One qualifier with its reason: "the logbook ends in 1931" | `hedge` |
| Editorial filler | "It's important to note", "It's worth mentioning" | Throat-clearing [E] L3 | Just say it | `lint` |
| Both sides weighed equally | "It's complicated." "On the one hand..." "Some say X, others say Y." | Models affirmed both sides of a conflict in 48% of cases [E] T8 | A verdict the evidence supports, with its limit stated once | `both-sides` |
| Bluffing and negated intensifiers | "obviously", "of course", "not necessarily" | Hides a step or a condition (teaching law 19) | Say the step, or the condition: "only past 4,000 tokens" | `lint` `TEACHING_PHRASES` |

## 9. Explaining tells

| Tendency | Example | Why it reads as machine | What a person says instead | Check |
|---|---|---|---|---|
| Metaphor stacking | "Think of the cache as a desk. The desk is a kitchen counter. Every request is a chef..." | Model analogies run long and can mislead [E] E1 | One metaphor, then one literal sentence with none of its nouns, then where it breaks (teaching law 1) | `metaphor-marker` (density), **human** |
| Metaphor reflex | "Think of it as", "imagine", "picture this" opening every concept [O] E2 | A template entry to every idea | Start from the thing working on screen | `metaphor-marker`, `command` |
| Definition in metaphor words | "How fast it pours is its bandwidth." | The term lives inside the comparison (ai-tells.md teaching table) | "Bandwidth is how many bytes memory can send out each second." | **human** |
| The same picture twice | "Picture each number as a dial." word for word in two films | Re-teaching, word for word [O] | The knowledge map's one-line refresher, naming the earlier film | `repeats` with `--channel` |
| The machine as a person | "The model wants to be helpful." "The network decides." | Explanation by intent, and a false mental model [O] E3 | The operation: "it multiplies the vector by..." | `personify` |
| Vague verbs | processes, handles, deals with, under the hood | The mechanism is missing [P] E4 | Name the operation: multiply, compare, copy, store, send, pick | `lint` `TEACHING_PHRASES` |
| Definition by synonym | "Latency refers to the delay." "A token is essentially a piece of text." | Circular, and above the target level [E] E5 | A definition in a different kind of word: a number, a unit, an action | **human** |
| Generic examples | "imagine a small business", "a student named Sarah", Elara, a lighthouse keeper | Models converge on the same cases and names [E] T7, L11 | The specific case from the ledger, named, dated, sourced | `stock-example` WARN |
| Over-explaining the obvious, skipping the hard step | Three sentences on what a chip is, then "and so the weights get updated" | Experts flagged over-explaining [E] E6, §6 | Spend the words on the step a viewer can't take alone, and leave one easy step per section for them | **human** (teach-back), `lint` minimizers in part |
| The voice paints the picture | "Picture eight people on our laptop server... What happens to everyone else? They freeze." over the same animation | The voice does the picture's job [O] | Let the picture show it and say why it happens | **human** |

## 10. Structure across a long film

None of these is in a single sentence, so `tells.py` sees only their traces. The ear reviewer
writes back the spine it heard, and `attention_map.py` shows the flat stretches.

| Tendency | Example | Why it reads as machine | What a person says instead | Check |
|---|---|---|---|---|
| Every section the same shape | One film ran question, "Imagine our note...", a published study, a hedge at least eight times | Structural sameness, flattened style [P/E] T1 | A different form per beat: a demonstration, a story, a number, a counter-example, a silence | **human**, `act-end` partly |
| Recap after each section | The premise restated in the last line of every act | Compulsive summaries [P] T2 | One landing sentence per section, said once | `lint` ("in summary"), **human** |
| Drift and repeats | Two sentences repeat word for word within one film. The same transition returns each act | Each beat written from a local view [O] T5 | Keep a register of openers, closers, metaphors and examples, and reuse none | `repeats` |
| A list instead of a story | One film lists four jobs in a row, another walks six topics as segments | Listicle thinking [P] T4 | BUT and THEREFORE between beats, each rung of the problem ladder caused by the last | `listicle`, `lint` ("and then"), **human** |
| Flat energy | The rate of questions and short lines is the same in minute 1 and minute 14, with no building sentence and no peak | Affect drains to neutral [E] T6 | The biggest surprise by the midpoint, pace changes with the material | **human**, `attention_map.py` |
| The same move every 20-30 s | Question, short answer, stamp, zinger, again (audit finding) | The pattern is the tell even when each line is fine | Assign the move from the material, and check the register | `tells.py` counts each move, the pattern is **human** |
| Nothing borrowed from material | Beats about "factors", "challenges", "systems" with no number, name or place | "Safe, no surprise", 24% of expert cues [E] T9 | Every beat starts from a ledger fact, a number and a named thing | **human** |
| One sentence per paragraph | One film had 157 paragraphs of 14 words on average, a pause every 5-6 s | Chunking turns into a beat on every line | Paragraphs that hold a thought | **human**, **ear** |

## 11. Narrator persona

| Tendency | Example | Why it reads as machine | What a person says instead | Check |
|---|---|---|---|---|
| Telling the viewer what to feel | "Think about what that means." "Strange, but real." "Now here's a monster." "This is wild." | The narrator does the reacting the material should cause [O] | Say what anyone would expect, then the fact that breaks it | `feel-for-you` for the loud forms, **human** for the quiet ones |
| Fake surprise and pretend discovery | "Did we break it?" "Will it answer?" | Suspense the script already resolved [O] | React only to what we really found, our run or our measurement, and say what we measured | **human** |
| Fake stance, or none | "Honestly, ..." with no reason. One film said "you" once in 8 minutes and "we/our" 25 times | An opinion with nothing behind it, or a report with nobody in it [P] L4 | One view per section with its reason: "The odd thing is how little the chip knows." Talk to one person | **human**, `drama-adverb` partly |
| Flattering the viewer | "Most people get this wrong, but not you." | Sycophancy, measured in models [E] S12 | Name the wrong idea, credit why it is reasonable, then correct it | **human** |
| Claims of doing | "I ran here", "we checked" | Fine when true, odd when it is the only "I" in a channel [O] | Keep one stable "we" for what the channel really did, and no invented biography | **human** |

## 12. Punctuation and captions

| Tendency | Example | Why it reads as machine | What a person says instead | Check |
|---|---|---|---|---|
| Dashes | em dashes, spaced hyphens "word - word", double hyphens | 3.28 times the human rate in one preprint, often spaced [E] S9 | In speech, a clause with which, because or so. In text, a comma or two sentences | `dash` ERROR, `lint` |
| Colons, semicolons, parentheses in narration | "The result: chaos." | The narrator can't perform them, and a reveal colon is a stage cue [P] S9, V4 | A clause joined with which, because or so, never a new fragment | `lint` ERROR, `reveal` for "The result:" |
| Scare quotes and italics for emphasis | the "memory" of a model | TTS reads past them, so the irony is lost [O] V4 | Say who calls it that, or use the plain word | **human** |
| Format residue in text fields | Title Case headings, bold run-ins, "Label: explanation" bullets, emoji, curly quotes in descriptions | Chat formatting in a YouTube field [P] T12 | Plain sentences, the way a person writes a description | **human** (`tells.py` on the file catches dashes and phrases) |
| On-screen text that repeats the voice | See family 5, highlighter echo | | Labels of 1-3 words | **human** |

## 13. Voice delivery (the voiceover stage)

The voice is a smaller tell than the script [E] V6, so fix the text first. Then listen.

| Tendency | Example | Why it reads as machine | What a person says instead | Check |
|---|---|---|---|---|
| Even cadence | Every sentence falls in pitch the same way and lands on the same pause | Flat intonation is the main listener complaint about TTS [P] V2 | Vary sentence length in the script, then retake chunks that flatten it | **ear** |
| Identical pauses, or none after a payoff | The same gap after every full stop, nothing after the line that clicks | Pauses carry no meaning [O] V5 | `{pause}` after payoffs and real questions, short gaps after setup lines | **ear** (a timing.json gap check is proposed, C9, not built) |
| Equal stress across fragments | "Every token. Every time." read as two equal blows | Fragments flatten stress [O] V4 | Longer sentences give the voice a peak to stress | **ear** |
| Written register aloud | "it is not", "does not", "cannot" where a person contracts | Page grammar heard as speech [E] V3 | Contract where a speaker would | **human** (contraction ratio C10 proposed, not built) |
| Mechanical fillers | "um" or "you know" sprinkled at fixed intervals | Scattered disfluency is its own tell [P] V3 | A few placed markers at real shifts: so, well, okay | **ear** |

## Where our own rules caused it

The audit traced most of our tics to our own instructions. SKILL.md's table
"Where the other skills' rules mean something specific in speech" gives the readings in full.

| Our rule | What it produced | Read it as |
|---|---|---|
| Full stops, commas and question marks only | Every aside became a fragment, mean 7.7-9.2 words | An aside becomes a clause with which, because or so |
| Persona: "a very short one for impact", start with And, But or So | The fragment stamp, 87 "So" openers | A short line where something lands, a few per section |
| Linter with a ceiling of 15 words and no floor | Drift to the floor, FK grade 3 passes | `tells.py` now has a floor and a spread |
| "A question always open", guess boxes | A spoken question every 25 s, answered at once | The viewer wonders. A spoken question gets a pause and a named guess |
| "Show it, then name it", one index card per term | "That's called X." 46 times | The name arrives inside a sentence, the card stamps it |
| One plain sentence per section, the highlighter hallmark | A quotable two-beat line per act, repeated on screen | One complete sentence with its because, a short label on screen |
| The red pen, the misconception move | 33 disguised "not X, Y" | Once per act, told as a story |
| Sourcing and "simplify, never falsify" | A hedge clause after every claim | One hedge per passage, with its source |
| "Each line points at what's on screen" | Captions: "This is the loss curve." | Point in a few words, then the because |
| Model sentences in identity.md and the persona ("It does not get bored.") | Agents copied the two-beat shape | Examples in the voice we want |
| A `[bN]` beat every 8-20 words | Lines cut to a picture's length, not a breath | Talk it out first, then cut into beats |
| A ban list of old tells only | The habit moved to the next slot | Ban lists in the scanner, positive method for the writer |

## The older table

`skills/narration/references/ai-tells.md` keeps its tables. They document the linter's lexical
lists (`BANNED_WORDS`, `BANNED_PHRASES`) and the teaching tells (`TEACHING_PHRASES`: IOUs,
vagueness terms, vague verbs, unguided visuals), which the teaching skill owns. This file is the
master catalogue. Where the two disagree, follow this one, and add new tells here and in
`tell_rules.py`.
