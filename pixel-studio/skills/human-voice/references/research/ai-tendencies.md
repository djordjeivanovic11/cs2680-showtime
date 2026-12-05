# AI writing, narration and explaining tendencies: a catalogue (as of 2026-11-07)

Purpose: every LLM tendency a viewer or listener can notice in a narrated
explainer, with evidence, a human alternative, and a way to detect it. It extends
`skills/narration/references/ai-tells.md` and `research.md` §7-8 and does not repeat
their lists. Words already in `lint_script.py` (BANNED_WORDS, BANNED_PHRASES,
PARTICIPIAL_TAIL, PUNCT_RULES) are not re-proposed.

Tags: **[E]** evidence (study or data), **[P]** practitioner or editor consensus,
**[O]** observation or my own judgement (no source). Every [E] and [P] has a link.

## 0. How reliable is this, and how tells move

- [E] Readers who use LLMs a lot are very good detectors. Five such annotators
  got 299 of 300 articles right by majority vote, including paraphrased and
  "humanized" text. People who rarely use LLMs scored 56.7%, near chance.
  [Russell et al., ACL 2025](https://arxiv.org/html/2501.15654v2)
  Our audience (YouTube explainer viewers) skews to the first group.
- [P] The tells move with each model generation. Wikipedia's guide lists words by
  era: 2023-mid 2024 (delve, tapestry, testament, intricate, pivotal, landscape,
  garner, interplay, meticulously); mid 2024-mid 2025 (align with, fostering,
  showcasing, enhance, enduring); mid 2025-mid 2026 (emphasizing, highlighting,
  enhance, plus notability phrases); mid 2026 on (challenge, clearer, dependable,
  echoed, matters, practical, prioritize, quietly, steady, universally, and more
  commas and periods in sentences of 8-20 words). "Delve" fell sharply in 2025.
  I read this through a page summariser, so verify the latest era list before
  hard-coding it.
  [Wikipedia: Signs of AI writing](https://en.wikipedia.org/wiki/Wikipedia:Signs_of_AI_writing)
- [E] Different models have different slop. A 67-model study found the top
  overrepresented words are mostly fiction words ("flickered" in 98.5% of models'
  top 120), and each model has its own fingerprint.
  [Antislop, Paech et al.](https://arxiv.org/html/2510.15061)
  Our writer is Claude, so Claude's own habits (section 1.C) matter most.
- [P] Single signs are weak. Wikipedia warns that surface fixes alone "could just
  make detection harder", and that clusters matter, not single words.
  Humans also wrote "not X but Y" long before LLMs
  ([HN thread](https://news.ycombinator.com/item?id=48350149)). So lint for
  **density and clusters**, and fix the thinking behind the sentence, not the word.
- Source gaps, stated plainly: I could not read the Atlantic article directly
  (secondhand via aggregators), nothing I found measures YouTube narration cues
  with listeners, and "Here's where it gets interesting", "Let that sink in" and
  "What happened next" are confirmed as clichés by practitioners and my own
  observation, not by a frequency study. They are tagged [O] below.

---

## 1. Lexical tendencies

### 1.A Vocabulary and phrase families beyond the existing list

**L1. Significance and legacy inflation (copula swaps)**
- Examples: "The bridge stands as a symbol of the city's resilience." "It marks a turning point."
- Why AI: models swap "is" for "serves as / stands as / marks / functions as / boasts / features / offers" and attach a verdict of importance. [P] Wikipedia lists "stands/serves as", "key turning point", "indelible mark", "evolving landscape", and situating a subject "amid broader debates".
  [Wikipedia](https://en.wikipedia.org/wiki/Wikipedia:Signs_of_AI_writing)
- Pangram's phrase counts versus human text: "serves as a powerful" 10,000x, "serves as a testament" 4,000x, "reminder of the enduring" 31,000x, "as a poignant" 49,000x, "as a powerful reminder" 43,000x. [E]
  [Pangram](https://www.pangram.com/blog/walking-through-ai-phrases)
- Human alternative: "is", then one concrete consequence with a number.
- Regex: yes (A14, A15 below).

**L2. Promotional and travel-guide register**
- Examples: "nestled in the heart of", "boasts a rich history", "a diverse array of", "renowned for".
- Why AI: press-release prose. Wikipedia says it was most common 2023-2025, less after. [P] Our hero places and objects must be described by what a person would see.
- Human alternative: what is physically there, how big, how old.
- Regex: yes (A13).

**L3. Stock emotional and abstract framing (Pangram, GPTZero)**
- Examples: "faced numerous challenges", "newfound sense of purpose", "into the complex interplay", "In the ever-evolving", "today's fast-paced world", "play a significant role in shaping", "notable figures", "aims to", "providing valuable insights into".
- Evidence [E]: GPTZero measured multipliers against human text: "play a significant role in shaping" 182x, "today's fast-paced world" 107x, "notable works include / notable figures" over 120x, "aims to" at least 50x, "showcasing" 20x, "remarked" 18x, "aligns" 16x, "surpassing" 12x, "tragically" 11x, "impacting" 11x (3.3M texts).
  [GPTZero](https://gptzero.me/news/most-common-ai-vocabulary/)
  Pangram: "faced numerous challenges" 30,000x, "In the ever-evolving" 11,000x, "intricate nature" 6,000x, "vibrant tapestry" 17,000x, "important to note" 3,000x.
  A limit: a BEA 2025 study found GPTZero's vocabulary method drops to near random on Claude essays, so these lists are ChatGPT-weighted.
  [GPTZero AI vocabulary note via search](https://preview.aclanthology.org/landing_page/2025.bea-1.71.pdf)
- Why AI: they name a feeling or importance without any event. Human alternative: the event.
- Regex: yes (A13).

**L4. Sincerity and hidden-drama adverbs (the 2025-26 shift)**
- Examples: "This is genuinely hard." "Honestly, the first model was a mess." "Quietly, the number kept climbing." "It's actually fascinating." "Simply put." "A truly remarkable machine."
- Why AI: "honestly/personally" fake an opinion, "genuinely/truly" fake sincerity, "quietly" fakes insider drama, "simply/just/actually" fake obviousness or surprise, "unusually" flatters. [P]
  [Penpoint](https://penpointwriting.com/honestly-quietly-genuinely-chatgpts-adverb-habit/),
  [Forbes Feb 2026 via search](https://www.forbes.com/sites/jodiecook/2026/02/03/the-15-new-giveaway-signs-of-ai-generated-content-in-february-2026/): a Reddit user flagged "quietly" as consistent across Claude, ChatGPT and Gemini. The HN "load-bearing vocabulary of Claude" tool, built from GitHub PR text, lists load-bearing, plainly, quietly, refusal, survived near the top. [P, informal]
  [Show HN](https://news.ycombinator.com/item?id=49461817)
  Wikipedia's mid-2026 list also contains "quietly". [P]
- Human alternative: delete it. If the fact is surprising, the number does that. If a person has a view, attribute it to a named person.
- Regex: yes (A10), with density limits because "actually" and "just" are normal speech.

**L5. Claude-specific metaphor and placement verbs**
- Examples: "The risk lives in the cache." "That's load-bearing." "The whole game is bandwidth." "Tension is the engine." "The idea carries weight." "It hits hardest at the edges." "Sit with that." "The shape of the problem." "It turns on one number." "Reaching for the answer." "That compounds."
- Why AI: [P] A living banlist of Claude-era tells (claudisms.ai) catalogues these: pseudo-deep filler ("sit with", "the question I keep coming back to", "where I landed"), crowned framing ("the one that surprised me most", "the whole game", "the only thing that matters"), placement metaphors ("lives", "shape", "engine", "hold", "carry", "moves", "points", "hands you"), "real" as an empty intensifier, catastrophizing verbs ("wreck", "shatter"), and invented origin credit ("nobody handed you that").
  [claudisms.ai](https://claudisms.ai/)
  It is a practitioner list, not a measurement, but it matches the HN data on "load-bearing".
- Human alternative: the plain verb ("is", "happens", "depends on", "gives you"). Say how big.
- Regex: yes (A11, A12, A7).

**L6. Crowned and singular framing; "the real X"**
- Examples: "The real problem is memory." "The one thing that matters." "The whole point." "What surprised me most."
- Why AI: invents a ranking or a hidden truth to create a peak. [P] claudisms.ai ("real", "the whole [X]", "the only thing that"). The Atlantic ties this family to the same root as "not X, it's Y": first say what a thing is not, then crown the truth.
- Human alternative: state the cause and its size. If something is the biggest, give the number that proves it.
- Regex: yes (A7).

**L7. Announcer, epiphany and stage-direction phrases**
- Examples: "Here's the thing." "Here's where it gets interesting." "The catch?" "The twist." "Let's break it down." "At its core". "When it comes to". "The key takeaway". "This is where X comes in". "It cannot be overstated."
- Why AI and why it hurts a film: it narrates the content's importance instead of delivering it. [P] claudisms.ai lists these. Attention research says the pull must come from the content, which our attention skill already holds.
- Human alternative: say the surprising thing first and let it be surprising.
- Regex: yes (A1, A2, A4, A5).

**L8. Chatbot residue and flattery**
- Examples: "Great question." "Certainly!" "You're absolutely right." "I hope this helps." "Would you like me to...". [P] Wikipedia Communication section.
  Rare in a finished script, but sub-agents leak it in notes or beat summaries. Cheap to catch.
- Regex: yes (A18).

**L9. Corporate and consultant verbs**
- Examples: "unpack", "lean into", "double-click on", "north star", "pressure-test", "leverage" (verb), "surface" (verb), "throughline", "paradigm shift", "game-changer", "supercharge", "unlock", "elevate", "deep dive", "rabbit hole".
- Why AI: [P] claudisms.ai and Wikipedia "promotional" list. "Deep dive" and "rabbit hole" are also YouTube-explainer clichés [O].
- Regex: yes (A11, A15, A16).

**L10. Vague quantity and vague connection**
- Examples: "numerous challenges", "a variety of factors", "various", "countless", "in connection with", "associated with".
- Why AI: quantity words with no number. [P] Wikipedia lists "vague connection or association" and exaggerated source counts. It is also the lexical face of "no lived detail" (section 3).
- Human alternative: the number or the name. "Eleven studies" or cut.
- Regex: yes (A19, A20). INFO density.

**L11. Fiction and scene slop (matters for story-led films)**
- Examples: "voice barely above a whisper", "heart hammered", "took a deep breath", "the air was thick with", "flickered", "shimmered", "eyes never leaving", "a shiver ran down", names Elara, Elias, Mara, Kael; a lighthouse keeper, a quiet coastal village, a dusty attic, a clockmaker.
- Evidence [E]: in 20,000 LLM stories (ChatGPT, Claude, Gemini, OLMo), 11 words appeared in 88.3% of stories; "Elias" in 26.5%, "Mara" 16.7%, "Elara" 13.1%; over half had a lighthouse. Authors suspect preference data (WildChat) as the source.
  [Hamilton and Mimno, EMNLP 2026, Cornell](https://news.cornell.edu/node/333804)
  Antislop: "elara" 85,513x human rate in one model; "heart hammered ribs", "voice trembling slightly", "felt profound sense" are top trigrams; "flickered" tops 67 models.
  [Antislop](https://arxiv.org/html/2510.15061)
- Human alternative: names and places from the ledger; one odd true detail instead of a stock beat.
- Regex: yes (A28, A29).

**L12. Elegant variation (synonym cycling)**
- Example: "the model... the system... the network... the algorithm" for one thing in four sentences.
- Why AI: older models had repetition penalties that pushed word swaps; Wikipedia treats it as a weak sign. [P] For a listener it is also a clarity bug (research.md §6, teaching skill: one name per thing).
- Human alternative: repeat the word.
- Regex: partly. Compute: count distinct head nouns for the film's defined terms. Use the channel's term list from `knowledge.md`. INFO.

**L13. "Rather than" reversed contrast and "does not by itself establish" (newest)**
- Examples: "Treat it as a clue rather than proof." "This does not by itself explain the drop." "should not be confused with".
- Why AI: [P] Wikipedia's mid-2026 hedging entry; it names "Y rather than X" as a recent negative-parallelism form.
  [Wikipedia](https://en.wikipedia.org/wiki/Wikipedia:Signs_of_AI_writing)
- Human alternative: state Y. Name who believes X if X is a real misconception.
- Regex: yes, density only (NP9).

---

## 2. Syntactic and rhetorical tendencies

### 2.A The negation family (most noticed)

**S1. "Not X, but Y" and its disguises**
- Evidence [E/P]: Pangram researchers estimate "not just X but Y" at about 3x its human rate; one Washington Post message dataset showed variations in about 6% of messages in July; Antislop measured it at 6.3x in some models and suppresses it fully with regex bans; OpenAI reportedly conceded it overuses it. All of that is via aggregator summaries of the Atlantic piece, so treat the figures as indicative.
  [AI Weekly on the Atlantic](https://aiweekly.co/alerts/atlantic-ais-its-not-x-its-y-tic-proves-hardest-to-shake)
  Wikipedia: "Not just X, but also Y", "Not X, but Y / It's not..., it's...", and "Y rather than X". [P]
  Sam Paech's slop-score weights it at 25% of its score, with 10 surface regexes and 35 POS-tag regexes. [P]
  [slop-score](https://github.com/sam-paech/slop-score)
- Disguises to detect (the current linter catches only the first two forms):
  1. "It's not X, it's Y." (caught)
  2. "Not just X, but Y." (caught)
  3. "This isn't about X. It's about Y." / "The question isn't X. It's Y."
  4. "Not X. Y." ("Not because it was fast. Because it was cheap.")
  5. "X? No. Y." ("A bug? No. A feature.")
  6. "Less X, more Y." / "More than just X."
  7. "No X. No Y. Just Z." (staccato negation, claudisms bans it outright)
  8. Tailing negation: "The data loads instantly, no waiting." [P, refine.so]
     [refine.so](https://refine.so/blog/negative-parallelism-ai-pattern)
  9. "Forget X. Think Y." / "X wasn't the problem. Y was."
  10. "It doesn't X, it Ys." (verb version)
- Why AI: it makes any claim sound like it corrects a strawman, which adds drama without evidence. Preference data seems to reward it. [P]
- Human alternative: say Y. If X is a belief real viewers hold, use the misconception move once per film and name who holds it ("Most people guess...").
- Regex: yes, many forms (NP1-NP11).

**S2. Question-then-answer reveals and "The answer?"**
- Examples: "The answer? Memory." "The catch? It's slow." "Why? Because the cache is full." "So what happened? The ice melted."
- Why AI: a fake open loop that closes in one word. It is also stagey when spoken: the TTS gives each fragment the same rising then falling contour. The existing linter catches only "The answer?" in the ai-tells table, not the lint file. [O]
- Human alternative: one real question with a delay and a real guess (the attention skill), or a plain statement.
- Regex: yes (R1, R2).

**S3. Fake engagement questions**
- Examples: "You might be wondering why." "Sounds simple, right?" "Sound complicated? It isn't." "Now you're probably thinking..."
- Why AI: simulates a conversation partner, always predicts the objection the writer wanted. [O]
- Human alternative: ask the question that the viewer truly has at that frame, then answer it with substance.
- Regex: yes (R3).

**S4. Staccato fragment stacks**
- Examples: "One cable. One tank. One long night." "No filter. No second chances. Just physics." "Fast. Loud. Ruthless."
- Why AI: rhythm without content. claudisms bans four or more short declaratives in a row. [P] On TTS each fragment gets a full stop contour, so it sounds like a trailer. [O]
- Human alternative: one sentence with a verb and a because.
- Regex: partly. Compute runs of sentences of 4 words or fewer (C1).

**S5. Tricolons and triple adjectives**
- Examples: "fast, cheap, and reliable", "bold, brave, and brilliant", "the old, the new, and the unknown".
- Why AI: Wikipedia ("Rule of three"), Russell experts (consistently listing three items, part of the 35.9% who cited sentence structure) [E]. The group of three is a habit, not a choice.
- Human alternative: two items, or four, or one with detail. Break the pattern deliberately.
- Regex: weak; use density (A42). INFO per hit, WARN for 3+ per 500 words.

**S6. Anaphora and mirrored parallelism**
- Examples: "It was the first X. It was the last Y. It was never Z." "On one hand... On the other..." "Whether you're a student or a CEO..."
- Why AI: symmetric structure looks designed. [O]
- Human alternative: let successive sentences start differently and be different sizes.
- Regex: compute (C3) for same first-two-words across 3 sentences; regex for "whether you're an X or a Y".

**S7. Aphoristic closers and one-line zingers**
- Examples: "And that's the point." "That changes everything." "Some things can't be unseen." "The rest is history." "Because X is a Y."
- Why AI: every unit ends on a quotable. The "hook, explain, zinger" loop. Wikipedia: "outline-like conclusions" and compulsive section summaries. [P]
- Human alternative: end on the next action or the next question, or just end when the point is made.
- Regex: yes (A27); plus structural check C4.

**S8. False ranges**
- Example: "from tiny villages to vast empires", "from quarks to quasars". Already caught when a comma follows. Add "whether X or Y" and "everything from X to Y". Regex: extend.

**S9. Dashes and punctuation drift**
- Em dashes: [E] a single-author preprint found GPT-4.1 used em dashes 3.28x the human rate in essays; the preprint argues the dash is markdown structure leaking into prose and that suppression just shifts the fingerprint to other patterns (rhythm).
  [Freeburg, arXiv 2603.27006 (preprint, unreplicated)](https://arxiv.org/abs/2603.27006)
  Wikipedia: AI em dashes are often spaced; newer models that avoid them use more commas and periods, "its own sign". A July 2026 study reportedly found only Claude above professional writers. [P, via summariser]
  The narrator cannot say a dash, but captions, descriptions and on-screen text can show it.
- Also AI: spaced hyphen as a dash ("word - word") after dashes get banned, colons that introduce a list or reveal, curly quotes and markdown residue in text fields. [P]
- Regex: yes (A36, A37).

**S10. Even sentence length (low burstiness)**
- Evidence is mixed. [E] A 2026 NeurIPS paper says the usual burstiness measure is confounded by length; across 200 matched articles and nine model families, 32 of 45 model outputs came out flatter than humans, 8 no different, 5 more dispersed, and prompting changed it only partly. An industry write-up (unverified method) found matched-pair AUROC 0.52 for sentence-length burstiness.
  [NeurIPS 2026 abstract](https://neurips.cc/virtual/2026/164820),
  [opace.agency](https://opace.agency/tools/ai/content-verification-integrity/research/ai-writing-myths-measured/)
  Wikipedia says the newest models write mostly 8-20 word sentences. [P]
- Practical stance: do not treat burstiness as a detector. Treat uniform rhythm as a **listening** problem: every sentence landing at the same length and contour is monotonous on TTS. Calibrate a threshold on our own human-written reference scripts.
- Regex: no. Compute (C2).

**S11. Hedging stacks and disclaimer sentences**
- Examples: "may potentially", "can often tend to", "likely", "is not widely documented", "should not be confused with".
- Evidence: [P] Wikipedia hedging section by year: "it's important to note" (2023-24), "aren't widely documented", "likely", "maintains a low profile" (2024-25), "rather than", "does not by itself establish" (2026).
- Human alternative: one qualifier where uncertainty is real, with the reason ("the logbook ends in 1931").
- Regex: yes (A31, A30).

**S12. Sycophancy and flattery of the viewer**
- Examples: "You're smarter than you think." "Great question, and here's why." "Most people get this wrong, but not you."
- Evidence [E]: in ELEPHANT, models preserved the user's face about 45 points more than humans, and affirmed behaviour crowds judged wrong in 42% of AITA cases (v1 numbers 47% and 42%; v2 revised).
  [ELEPHANT, Cheng et al.](https://arxiv.org/abs/2505.13995v2)
  In scripts the form is flattery by contrast with "most people". It is also why LLM scripts avoid taking a stance.
- Regex: partial (A18, A30).

**S13. Signposting and announcing structure**
- Examples: "Let's explore", "Now let's turn to", "Before we dive in", "In this video we'll", "First... second... finally."
- Why AI: [P] claudisms bans signposting and "announcing structure". In a film the picture already tells us.
- Human alternative: start doing the next thing.
- Regex: yes (A5, A48).

**S14. Participial and result tails beyond the current list**
- Examples: "..., making it faster", "..., allowing engineers to", "..., ensuring that", "..., leading to", "..., resulting in".
- Evidence [E]: 2-5x the human rate of present participial clauses, and tuning widened it. [Reinhart et al.](https://arxiv.org/html/2410.16107v2) The current regex covers the "highlighting" family only.
- Human alternative: a new sentence with its own subject and "so" or "because".
- Regex: yes (A32).

**S15. Cleft sentences and thesis setups**
- Examples: "What matters is...", "The thing about X is...", "All it takes is...", "What changed is the...".
- Why AI: [P] claudisms flags "what moved is", "what changed is"; the structure postpones the point to stage it. [O]
- Regex: yes (A38).

**S16. "Despite its X, Y faces challenges" and outline conclusions**
- Wikipedia: "Despite its... faces several challenges", "Challenges and Legacy", "Future Outlook". [P]
- Regex: yes (A33).

---

## 3. Structural and long-form tendencies

**T1. Every section the same shape ("hook, explain, zinger")**
- Pattern: a question or bold claim, three to five sentences of explanation, a quotable last line, repeated in every beat and act.
- Evidence: [P] VidRush names "structural sameness" (cold open, context, reveal, consequence, cliffhanger), "flat stakes", "encyclopedia voice", and "missing POV" as the faceless-channel tells.
  [VidRush](https://vidrush.ai/blog/why-faceless-youtube-videos-feel-generic) (vendor blog)
  [E] "Narrative Flattening": post-training makes continuations more uniform than human text in themes, drains high-intensity emotion toward neutral, and shrinks style variety; the New Yorker baseline is compressed most.
  [Li et al., arXiv 2605.27878](https://www.alphaxiv.org/abs/2605.27878)
- Human alternative: assign structure per beat (see section 7, W7): a demonstration, a story, a question, a number, a silence, a counter-example. Vary beat length on purpose.
- Detect: compute (C4, C5).

**T2. Summary at the end of every section, and restating the premise**
- Evidence: [P] Wikipedia: "In summary / Overall", compulsive section summaries. [O] LLMs also restate the thesis in the last sentence of an act.
  Our teaching skill wants **one** plain landing sentence per section. The failure is the second and third restatement. Distinguish them.
- Detect: compute (C6) overlap of content words between a section's last sentence and its earlier sentences.

**T3. Symmetric paragraphs, even act lengths**
- 3-4 sentences per paragraph, 3 items per list, acts of near-equal length. [O]
- Detect: compute (C5).

**T4. Listicle thinking**
- Examples: "five key factors", "three things to know", first/second/third.
- Evidence: [P] claudisms "McKinsey-style structure"; VidRush "dying 1-10 listicle"; existing ai-tells row 30.
- Regex: yes (A48).

**T5. Drift, repetition and loss of the through-line in long texts**
- Symptoms: the same metaphor reused each act, the same closing line, the same transition ("But here's the thing"), definitions restated, the premise re-asked every few minutes. [O]
- Why: each beat is generated from a local view, and high-probability phrases return.
- Human alternative: keep a one-line through-line and a running list of used metaphors, openers and closers; each new beat must not reuse any.
- Detect: compute repeated 4-grams (C7) and repeated sentence openers (C3).

**T6. Flat energy arc**
- All beats at the same stakes, no midpoint peak, ending signalled. [P] VidRush "flat stakes"; [E] Narrative Flattening (affect drift to neutral).
- Detect: reviewer, not regex. The attention skill's `attention_map.py` is the right tool.

**T7. Mode collapse: the same examples, names, settings and ideas**
- Evidence [E]: "Artificial Hivemind" (NeurIPS 2025 oral): across 25 models, open-ended answers repeat inside a model and agree between models; reward models and LLM judges are poorly calibrated on content people rate idiosyncratically.
  [Jiang et al.](https://neurips.cc/virtual/2025/oral/121422)
  Stories from 10 LLMs are more alike than human stories, and negative prompting and temperature do not fix it.
  [arXiv 2606.17350](https://www.alphaxiv.org/abs/2606.17350)
  A tracked test of models from 2023 to 2026 suggests open-ended creativity is flat or falling (authors call it preliminary). [Unite.AI](https://www.unite.ai/ai-models-creative-output-is-becoming-similar-across-providers/)
  Cause per the verbalized sampling paper: typicality bias in preference data (54-62% across datasets).
  [Zhang et al.](https://arxiv.org/html/2510.01171v1)
- Generic example tells [O]: "imagine a small business", "say you're a farmer", "a student named Sarah", "a city like New York" used in place of the specific case the ledger holds.
- Human alternative: the specific case, named, dated, sourced. A fact the model could not have guessed.
- Regex: yes for stock names and stock setups (A28). The ideas themselves need a different method (W6, W7).

**T8. No stance, both-sidesing**
- Examples: "It's complicated." "There are valid points on both sides." "It depends." "Some say X, others say Y."
- Evidence: [E] ELEPHANT found models affirmed both sides of a moral conflict in 48% of cases. [P] VidRush: "clear authorial POV" is the fix.
- Human alternative: a verdict supported by the evidence, with its limits stated once.
- Regex: yes (A30).

**T9. Absence of lived or specific detail**
- A script full of abstractions: "factors", "challenges", "dynamics", "systems" with no number, name or place.
- Evidence [E]: Russell experts flagged AI text as "safe", lacking surprise, and over-explaining or including irrelevant detail (23.7% originality, 19.5% clarity). Quotes sounded formal and mirrored the article's style (22.3%).
- Detect: compute a specificity density per beat (digits, capitalised names, units, dates). A beat with zero is a flag (C8).

**T10. Signalled endings and viewer-reflection closers**
- Examples: "The next time you open an app, remember...", "So what does this mean for you?", "Only time will tell", "Let me know in the comments."
- [P] ai-tells row 28 covers some. Add the "next time you" form. Attention skill: never signal the ending.
- Regex: yes (A26).

**T11. Cliffhanger on every beat**
- Examples: "But that's not the whole story." "But there was a catch." "What happened next surprised everyone."
- Why AI: a re-hook formula without a changed question. [O] The attention skill wants a new question every 60-90 s, not every 20 s.
- Regex: yes (A3).

**T12. Format residue in text fields (descriptions, captions, on-screen labels)**
- Title Case headings, bold run-ins, bulleted "Label: explanation" lines, emoji, `---` dividers, curly quotes. [P] Wikipedia Style section. Not narration, but our youtube.md and descriptions can leak it.
- Regex: yes for emoji and `**`.

---

## 4. Explaining tendencies

**E1. Metaphor stacking**
- Examples: "Think of the cache as a desk. The desk is a kitchen counter. Every request is a chef..."
- Why AI: [E] the CMU analysis says model explanations run longer, less lexically diverse and more syntactically elaborate than learner utterances; [E] GPT-4o analogies can oversimplify and create overconfidence, and some break commonsense physics.
  [CMU preprint](https://arxiv.org/html/2602.01015v1),
  [LLM analogies in class](https://arxiv.org/pdf/2502.16895)
- Fix in the teaching skill: one metaphor, then the literal sentence, then where it breaks.
- Regex: yes, density (A23).

**E2. "Think of it as", "imagine", "picture this" openers**
- Why AI: reflexive entry to every concept. [O] Used once with a landing it works; used per beat it is a template.
- Regex: yes (A23).

**E3. Personifying the machine**
- Examples: "The model wants to be helpful." "The network decides." "The computer understands." "The algorithm tries."
- Why AI: easy explanation by intent. On a channel that explains AI it also teaches a false mental model. [O] ("learns" and "attends" are technical terms and need a literal definition once.)
- Human alternative: the operation. "It multiplies the vector by...".
- Regex: yes, narrow verb list (A22).

**E4. Vague verbs where the mechanism belongs**
- Examples: "processes", "handles", "deals with", "works through", "figures out", "makes sense of", "under the hood", "behind the scenes".
- Already in the teaching skill's table; not in lint_script. Regex yes (A21).

**E5. Definition by synonym, circular definitions, filler glosses**
- Examples: "Latency refers to the delay." "A token is essentially a piece of text." "In other words..." "Simply put..." "is the process of".
- Evidence: [E] LLMs overestimate learners' ability (GPT-5 rho 0.34 for item difficulty), and model explanations stay above target reading level (grade 9-13 vs 6-8 target) (already in research.md §7).
- Human alternative: a definition that uses a different type of word than the term (a number, a unit, an action).
- Regex: partly (A24: "refers to", "is the process of", "essentially").

**E6. Over-explaining the obvious while skipping the hard step**
- Pattern: three sentences on what a CPU is, then "and so the weights get updated" with no step. [E] The curse-of-knowledge results above, and the "expert blind spot" in LLM explanation (CMU) are the nearest evidence. [E]
- Minimizers mark the skipped step: "just", "simply", "easily", "obviously", "of course".
- Detect: regex for minimizers (A24); step-skipping needs a reviewer (teach-back).

**E7. Authority without source**
- Examples: "Studies show", "research suggests", "experts agree", "scientists believe".
- Evidence: [P] Wikipedia "vague attributions"; already partly in BANNED_PHRASES.
- Regex: yes (A19).

**E8. Fake "aha" labelling**
- Examples: "This is the key insight." "Here's the big idea." "This is crucial." "That's the whole trick."
- Regex: yes (A4, A7).

**E9. Cause chains as a drumbeat**
- Examples: "which led to... which in turn led to...", "a ripple effect", "a domino effect".
- Regex: yes (A15, A13).

**E10. War, race and journey frames**
- Examples: "the arms race", "the battle for", "the race to", "a journey through".
- Why AI: stock framing for competition and process. [O] Moderate FP (real arms races exist).
- Regex: INFO.

---

## 5. Spoken narration and TTS tendencies

**V1. Script clichés of AI-voiced explainers**
- Examples: "But here's where it gets interesting." "What happened next will surprise you." "Let that sink in." "Read that again." "And that's not all." "But wait." "Stay with me." "Fast forward to." "Little did they know." "Believe it or not." "Turns out..." "Strap in."
- Evidence: [P/O] A practitioner post tells faceless-channel writers to search drafts for "important to note", "worth noting", "that said", "ultimately", "dive", "delve", "game-changer", "in today's" and replace nearly all hits; it quotes a viewer complaint that every sentence was the same length and none said anything.
  [hookproof](https://hookproof-rho.vercel.app/blog/ai-scripts-without-ai-slop)
  I found no frequency study of YouTube narration clichés. These are tagged [O].
- Regex: yes (A3).

**V2. Even cadence: every sentence one length, one contour**
- On TTS, a run of declaratives of the same length gives the same pitch fall and the same pause at every full stop. Listeners hear a metronome. [O]
- Evidence on text variance is mixed (S10). On audio: [P] vendor guides name flat intonation, uneven pacing and tonal drift over long runs as the main complaints, with manual fixes (punctuation, split text). Treat as weak.
  [ElevenLabs on robotic TTS](https://elevenlabs.io/en/blog/how-to-make-text-to-speech-sound-less-robotic)
- Detect on audio: compute the spread of inter-sentence gaps in `audio/timing.json` (C9). A script can be varied while the voice flattens it back. Check both.

**V3. Written register spoken aloud**
- Examples: "thus", "hence", "thereby", "whereby", "consequently", uncontracted "it is / does not / cannot" everywhere, long subordinate clauses, parentheticals, "whom".
- Evidence [E]: LLM-written phone conversations over-align with the other speaker, use coordinators and discourse markers unnaturally, and open and close conversations differently from people; disfluencies are usually absent, and adding them made TTS sound more spontaneous at a small intelligibility cost.
  [Switchboard comparison](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC12401190/),
  [Hassan et al.](https://arxiv.org/html/2412.12710v1)
  An unreviewed preprint found MOS 4.30 to 4.65 when filled pauses and discourse markers were kept in the TTS script (LLM judges only).
  [preprint](https://lissin-naturalness-preprint.pages.dev/naturalness_from_the_script_preprint.pdf)
- Caution: [P] claudisms says sprinkled "um/you know" is itself a tell when mechanical. A film narrator should use sparse, placed discourse markers ("so", "well", "okay") at real shifts, not scatter fillers.
- Regex: yes (A49 for formal connectors; contraction ratio is computed, C10).

**V4. Wrong emphasis and unreadable punctuation**
- TTS puts stress from punctuation, capitals and position. Scare quotes, parentheses, colons, semicolons and italics-for-emphasis do not survive speech. Numbers, acronyms and homographs need respelling. [O, supported by the voiceover skill's pronunciation setup]
- Stack of short fragments gives every sentence equal stress. [O]
- Regex: yes (A35, A37; existing PUNCT_RULES).

**V5. Pauses: none, or the same everywhere**
- A uniform gap between sentences, or no pause after a payoff line. [O] The teaching compass asks for a pause after the line that clicks.
- Detect: C9 on timing.json; also check that planned `{pause}` marks sit after payoffs, not after setup lines.

**V6. Voice recognizability and the trust penalty**
- [E] In a study of 1,000+ listeners, 58% mistook cloned AI voices for human, but generic AI voices were mostly spotted.
  [Euronews](https://www.euronews.com/next/2025/10/12/most-people-cant-tell-the-difference-between-ai-and-human-voices-study-finds)
- [E, vendor-commissioned] A Vocal Image study (Feb 2026) found approval fell once listeners detected a synthetic voice (r = -0.80), with ElevenLabs and Descript as exceptions that kept liking. [IT Brief](https://itbrief.co.uk/story/uk-listeners-spot-ai-voices-faster-trust-them-less)
- [E] Blind tests of audiobooks and radio show little or no gap: Edison Research for Spoken (May 2026, n=1,005) had 61% favourable for an AI cast versus 53% for a human; a peer-reviewed April 2026 study found small differences; a radio study found 55-59% identification either way, with negative comments centred on trust once told.
  [Digital Trends](https://www.digitaltrends.com/computing/can-ai-audiobooks-narrate-better-than-humans-this-study-says-many-listeners-think-so/),
  [Radio Ink](https://radioink.com/2026/07/07/radio-listeners-cant-detect-ai-voice-but-dont-trust-it-either/)
- Reading: the voice is not the main tell. The script and suspicion are. Do not spend effort on voice tricks before the text is clean.
- [P] Default stock voices are recognised fast; match voice to topic mood. [VidRush]

**V7. Sentence openers that feel like YouTube autopilot**
- High share of sentences starting with And/But/So/Now. Humans use them; stacked at 30%+ they become a pattern. [O]
- Detect: compute (C11).

---

## 6. How readers and listeners perceive it, and the penalty

- [E] Russell et al. (ACL 2025): 300 non-fiction articles from GPT-4o, Claude 3.5 Sonnet and o1-Pro.
  Expert majority 99.3% TPR at 0% FPR; non-experts 56.7%. Detectors: Pangram 98.0% (2% FPR), GPTZero 85.3%, Fast-DetectGPT 80.0%, Binoculars 40.0%.
  On o1-Pro humanized: experts 100%, Pangram 90%, GPTZero 46.7%.
  [Russell et al.](https://arxiv.org/html/2501.15654v2)
- Cues the experts cited (share of explanations): vocabulary 53.1% (testament, crucial, vibrant, significantly, delve, showcase, "beacon of hope"), sentence structure 35.9% ("not only... but also", always three items), grammar and punctuation too clean 24.8%, originality 23.7% (safe, no humor or surprise), quotes 22.3% (too formal, echo the article), clarity 19.5% (over-explains, irrelevant detail). They also noted "notes/explains" where people write "says".
  Implication: **punctuation variety and a bit of human mess count**. A script that is perfectly even is itself a cue.
- [E] The same authors prompted an LLM with a guidebook built from the experts' explanations. It did fine on easy cases and struggled on humanized text. So a reviewer agent with the guidebook is a useful but not perfect check.
- [P] Wikipedia cites one study with a 57% recognition rate for AI text, and says human detection is unreliable. [Wikipedia]
- [E, via news] Suspicion is enough to cost: in preregistered reviews and profile experiments, the penalty followed perceived AI authorship, not actual authorship. A 16-experiment project (27,491 participants) found readers devalued creative work once AI was involved, mediated by perceived authenticity; Zhu and Molnar (2026) found senders judged lazier or insincere when AI was suspected or disclosed.
  [Fast Company](https://www.fastcompany.com/91529584/ai-written-text-messages-research-study),
  [authenticity penalty summary](https://zk8xobzkidue2qet2.mags.novamag.de/de/2026/research-shows-why-readers-consistently-devalue-ai-generated-creative-)
  I read these through news write-ups, not the papers.
- [E, press] Platform side: YouTube replaced "repetitious" with "inauthentic content" (July 2025), tested asking viewers "Does this feel like AI slop?" (March 2026), and its detector reportedly flagged Kurzgesagt wrongly (August 2026). See research.md §8.
- Our rule 6 (never attribute to AI in viewer-facing text) stands. The practical consequence of this section: assume a sizeable share of viewers are expert detectors, that the cost of being suspected is real, and that stylised pixel animation raises misclassification risk, so text and voice must carry the human signal.

---

## 7. What actually makes an LLM stop (evidence for the skill's design)

**W1. Banned-word lists, substitution and priming**
- [E] Token-level banning becomes unusable around 2,000 patterns, and at 8,000 patterns writing quality fell to 28/100 with repetition and spelling artifacts; it also blocks innocent words sharing tokens ("catatonic" blocks "cat...").
  [Antislop](https://arxiv.org/html/2510.15061)
- [E] Telling a model "do not use word X" primes X. In Qwen2.5-7B-Instruct, 87.5% of failures were priming (mentioning the word kept it active) and 12.5% were late-layer override; violation rose from about 9% (low pressure) to over 46% (high). Single 7B model, single-token words, so suggestive only. Suggested alternatives (untested there): do not name the word, use category constraints, state a positive instruction, filter after generation.
  [Rana, Semantic Gravity Wells](https://arxiv.org/html/2601.08070v1)
  [E] A related paper finds "ironic rebound" in transformers right after a negation, worse with longer text and distractors.
  [Mann et al.](https://arxiv.org/pdf/2511.12381)
- [E] Negative prompting did not reduce story homogeneity in a 10-LLM study. [arXiv 2606.17350]
- Substitution (whack-a-mole) is real but weakly documented. [P/E weak] Wikipedia shows "delve" falling and "quietly" rising across generations; a preprint argues that suppressing the em dash shifts the fingerprint to rhythm and other patterns (author's argument, unreplicated). The Atlantic reports the "not X, it's Y" tic outliving corrections. [Freeburg](https://arxiv.org/abs/2603.27006)
- Design consequence: the writing agent's prompt should not carry a long "never say" list. Keep the list in a **linter run after drafting**, and send the *rewrite* instruction as a positive one ("state the claim directly, with its number").

**W2. Antislop sampling and backtracking**
- [E] The Antislop sampler backtracks to the start of a banned string, lowers that token and resamples. It suppresses 8,000+ patterns, including regex ("not X, it's Y" fully suppressed). FTPO fine-tuning cuts about 90% of slop while keeping MMLU, GSM8K and creative writing scores; DPO suppresses less and hurts quality (writing score 54.6 at 8k bans vs 67.5 for FTPO).
  [Antislop, ICLR 2026](https://arxiv.org/abs/2510.15061)
- We cannot touch sampling on a hosted model. **Emulate backtracking at beat level**: generate a beat, lint it, regenerate only that beat with the violated rule stated as a positive instruction, up to a few tries, then escalate to a human-style rewrite.

**W3. Style exemplars (few-shot) versus instructions**
- [E] Few-shot beats zero-shot at imitating a style, but human text keeps higher perplexity and the output stays detectable.
  [Catch Me If You Can? Not Yet](https://arxiv.org/html/2509.14543v1),
  [arXiv 2509.24930](https://arxiv.org/abs/2509.24930v1)
- [E, code only] Examples shape the first draft's form while concise instructions give stable control. [arXiv 2511.13972](https://arxiv.org/html/2511.13972v1) Transfer to prose is unproven.
- Design consequence: give the writer a few **real human excerpts** of the target voice (our own approved beats, transcribed human documentary narration with licence cleared) plus 5-7 short positive rules, then lint. Do not rely on exemplars alone. Rotate exemplars per beat so they do not become a new template.

**W4. Revision passes and external signals**
- [E] Self-Refine (generate, critique, revise) improves outputs by about 20 points on average across tasks (already in research.md). Self-critique on style is weaker than critique against an **external** signal. [O]
- [E] Reward against a detector works: RL fine-tuning against detector scores took one detector's AUROC from 0.84 to 0.62 with little perplexity change, and generalised to other detectors; AuthorMist reports 78.6-96.2% evasion with semantic similarity above 0.94.
  [Nicks et al., ICLR 2024](https://iclr.cc/virtual/2024/poster/19453),
  [AuthorMist](https://arxiv.org/html/2503.08716v1)
  Pangram claims robustness to humanizers, vendor-reported. [DAMAGE](https://arxiv.org/html/2501.03437v1)
- Design consequence: our "detector in the loop" is the lint score plus a fresh-context reviewer given the Russell cue table. We do not need to evade commercial detectors. We need readers and listeners to feel a person's choices. Optimising against a detector alone yields humanizer artifacts (broken readability), which the AuthorMist authors note.

**W5. Diversity by prompt: verbalized sampling**
- [E, preprint, ICML 2026 poster] Asking for several candidates with probabilities in one call raised creative diversity 1.6-2.1x, human-rated quality 25.7%, and recovered 66.8% of the base model's diversity versus 23.8% for direct prompting; gains scale with model capability.
  [Zhang et al.](https://arxiv.org/html/2510.01171v1)
- Use for hooks, example choice, cold opens, titles and metaphors: ask for five candidates with probabilities, then pick from the low-probability tail, then check against the ledger.

**W6. External entropy and assigned variety**
- [O, motivated by W5 and the Hivemind results] A model asked to "vary" varies in a narrow band. Variety imposed from outside works better: draw a different form per beat from a list, force a source-specific detail into each beat from the ledger, and ban reusing any opener, closer or metaphor already used (a running register).
- Test before trusting: A/B scripts with and without assigned forms, scored by lint plus a fresh expert-reader agent.

**W7. Specifics from the ledger**
- [O] The cure for T7 and T9 is material, not style: every beat starts from a ledger fact, a number and a named thing, and the prose is built around it. Russell's experts flagged "safe, no surprise" and "irrelevant detail" together, which is the symptom of writing without concrete material.

**W8. "Write by talking"**
- No study found. [O] Proposal worth testing: have the agent draft a beat as a spoken answer to a friend's question (with the friend's follow-ups), then compress to a script. It should lower written-register tells (V3) and uniform symmetric paragraphs, but LLM dialogue also over-aligns and misplaces discourse markers [E, Switchboard], so run it through the same lint and a human-listening check, and measure rather than assume.

**W9. Separate writer and critic, and refresh the lists**
- [E] The expert-guidebook LLM from Russell et al. suggests a critic agent working from a cue table is workable.
- [E] Slop is model-specific, and drifts. Keep the word and phrase lists in a **data file with dates and sources**, review them each quarter against Wikipedia's era list and a sample of our own agents' drafts (the slop-forensics method: compare against a human baseline, count overrepresentation, require the pattern in 3+ independent prompts).

**W10. Do not over-suppress**
- [P] Humans use "not just X but Y", tricolons and em dashes. Wikipedia and HN commenters both warn that banning single devices punishes real rhetoric and breeds self-censorship. Use density caps (for example, at most one negation contrast per film that is a deliberate misconception move, at most one tricolon per three beats), not zero tolerance for everything. [O: thresholds are my proposals.]

---

## 8. Deliverables

### (a) Top 25 most noticeable (ranked)

Ranking is my judgement from the evidence above: how often a heavy-LLM reader or a casual listener names it, how many sources agree, and how loud it is in speech.

1. Not-X-but-Y in all its forms (S1)
2. Announcer phrases: "Here's the thing", "here's where it gets interesting", "the catch", "the twist" (L7)
3. Question-reveal: "The answer?", "Why? Because...", "A bug? No. A feature." (S2)
4. Staccato fragment stacks, "No X. No Y. Just Z." (S4)
5. Aphoristic closer or zinger on every beat: "And that's the point." (S7, T1)
6. Hidden-drama and sincerity adverbs: quietly, genuinely, honestly (L4)
7. Classic vocabulary: delve, tapestry, testament, pivotal, landscape, underscore (existing list)
8. Em dashes and dash substitutes in any text (S9)
9. Tricolons and triple adjectives (S5)
10. Cliffhanger clichés: "What happened next", "Let that sink in", "But wait" (V1, T11)
11. Every section the same shape, with a recap at the end (T1, T2)
12. "Think of it as / imagine / picture" and metaphor stacking (E1, E2)
13. Significance inflation: "stands as", "serves as", "marks a turning point" (L1)
14. Participial and result tails: "..., making it", "..., highlighting" (S14)
15. Crowned and "real" framing: "the real problem", "the whole point" (L6)
16. Personifying the machine (E3)
17. Even cadence and identical pauses (S10, V2, V5)
18. Generic examples and stock names or settings (T7, L11)
19. No stance, both-sidesing (T8)
20. Signposting: "Let's explore", "Before we dive in" (S13)
21. Vague verbs: processes, handles, "under the hood" (E4)
22. Vague authority and vague quantity: "studies show", "numerous" (E7, L10)
23. Fake engagement questions: "You might be wondering", "Sounds simple, right?" (S3)
24. Claude placement metaphors: load-bearing, lives, carries, sit with, shape of (L5)
25. Hedge stacks and "important to note" style disclaimers (S11)

### (b) Proposed new linter rules

Not in `lint_script.py` today. Level is the proposed level, FP risk is the chance a legitimate human line triggers it. The regexes are in the code block below the table, keyed by ID. Apply with `re.I` to the stripped spoken text (apostrophes can be straight or curly, hence `['’]`).

| ID | Catches | Level | FP risk |
|---|---|---|---|
| NP1 | "isn't about X. It's about Y", "question isn't X" | ERROR | low |
| NP2 | "Not X. Y." sentence-initial | WARN | medium |
| NP3 | "Less X, more Y" | WARN | low |
| NP4 | "more than just/merely" | ERROR | low |
| NP5 | "No X. No Y. Just Z." and comma form | ERROR | low |
| NP6 | "X? No. Y." | ERROR | low |
| NP7 | tailing negation ", no guessing." | WARN | medium |
| NP9 | "rather than", "instead of" (density) | INFO | high |
| NP10 | "the real/true question/problem isn't" | ERROR | low |
| NP11 | "Forget X." opener | WARN | medium |
| R1 | "The answer?", "The catch:" reveal | ERROR | low |
| R2 | question then "Because/Simple/Well" | ERROR | medium |
| R3 | fake engagement questions | WARN | low |
| A1 | "here's the thing/catch/twist/part" | ERROR | low |
| A2 | "where it gets interesting" | ERROR | low |
| A3 | cliffhanger and stage-direction clichés | ERROR | low |
| A4 | "at its core", "when it comes to", "key takeaway" | WARN | medium |
| A5 | signposting | WARN | medium |
| A6 | "worth noting/asking/a look" family | ERROR | low |
| A7 | "the real/whole/only X" | WARN | medium |
| A10a | quietly, genuinely, honestly, truly, profoundly | WARN | medium |
| A10b | actually, simply, ultimately, essentially (density) | INFO | high |
| A11 | Claude metaphors: load-bearing, sit with, engine of, heavy lifting | ERROR for load-bearing, else WARN | low |
| A13 | stock poetic and promotional phrases | ERROR | low |
| A14 | "serves/stands/functions as a" | WARN | medium |
| A15 | legacy and cliché nouns | ERROR | low |
| A16 | newer-generation and corporate words | WARN | medium |
| A18 | chatbot residue | ERROR | low |
| A19 | "studies show" and vague attributors | WARN | medium |
| A20 | vague quantity (density) | INFO | high |
| A21 | vague mechanism verbs | WARN (INFO for "process") | high |
| A22 | personifying the machine | WARN | medium |
| A23 | metaphor markers (density 2 per 200 words) | WARN | high |
| A24 | minimizers and filler glosses | INFO, WARN on density | high |
| A26 | "next time you", "let me know" closers | ERROR | low |
| A27 | zinger closers | ERROR | low |
| A28 | generic example openers, stock names and settings | WARN | medium |
| A29 | fiction slop phrases | WARN | low |
| A30 | both-sidesing | WARN | medium |
| A31 | hedge stack | WARN | medium |
| A32 | result and participial tails (density 2 per 300 words) | WARN | high |
| A33 | "Despite X, Y faces" | WARN | low |
| A36 | spaced hyphen or double hyphen as dash | ERROR | low |
| A37 | colon in spoken text | WARN | medium |
| A38 | cleft setups | WARN | medium |
| A48 | listicle and first/second/third | WARN | medium |
| A49 | written-register connectors | ERROR | low |
| C1 | 3+ consecutive sentences of 4 words or fewer | ERROR | low |
| C2 | sentence length coefficient of variation too low per 300 words | WARN | high until calibrated |
| C3 | 3+ consecutive sentences share the first two words | WARN | medium |
| C4 | zinger rhythm: last sentence of a beat is 6 words or fewer and the beat before it ran 15+, in 40%+ of beats | WARN | medium |
| C5 | beat or act length CV, paragraph sentence-count sameness | INFO | high |
| C6 | last sentence of a section repeats earlier content words | WARN | medium |
| C7 | any 5-gram repeated 3+ times, opener or closer reused | WARN | low |
| C8 | beat with zero specifics (digits, proper nouns, units) | WARN | medium |
| C9 | timing.json sentence-gap spread too low | WARN | medium |
| C10 | contraction ratio: uncontracted "is not/do not/cannot" pairs | INFO | medium |
| C11 | share of sentences starting And/But/So/Now above 30% | WARN | medium |

```python
# Regexes for the table above. Use with re.I on stripped spoken text.
Q = r"['’]"   # apostrophe class helper: write as f-strings or paste the class directly.
NP = {
 "NP1": r"\b(?:isn['’]t|wasn['’]t|is not|was not)\s+(?:really\s+|just\s+)?about\b[^.?!]{1,60}[.,;]\s*(?:it|this|that)['’]?s?\s+(?:is\s+|was\s+)?about\b",
 "NP2": r"(?:^|[.!?]\s+)Not\s+(?:because|that|a|an|the|just|only|every|all|even)?\b[^.?!]{2,60}\.\s+(?:But |It |It['’]s |Because |Just |Instead)",
 "NP3": r"\bless\s+(?:of\s+)?(?:a\s+)?\w+(?:\s+\w+)?,\s*more\b",
 "NP4": r"\bmore than (?:just|merely|simply)\b",
 "NP5": r"(?:^|[.!?]\s+)No\s+[^.?!]{1,30}\.\s+No\s+[^.?!]{1,30}\.\s+(?:Just|Only|Simply)\b"
        r"|\bno [\w ]{1,25}, no [\w ]{1,25}(?:, (?:and )?no [\w ]{1,25})?,? (?:just|only)\b",
 "NP6": r"\?\s+(?:No|Nope|Not quite|Not exactly|Not even close)[.,]\s+\w",
 "NP7": r",\s+no (?:guessing|wasted|fuss|hassle|surprises|waiting|need|more|extra)\b[^.?!]{0,25}[.]",
 "NP9": r"\b(?:rather than|instead of)\b",   # count only
 "NP10": r"\bthe (?:real |actual |true |only )?(?:question|problem|issue|point|story|lesson|catch|trick) (?:isn['’]t|is not|wasn['’]t|was not)\b",
 "NP11": r"(?:^|[.!?]\s+)Forget (?:about )?[^.?!]{1,40}\.",
}
REVEAL = {
 "R1": r"(?:^|[.!?]\s+)(?:The |Here['’]s the |And the |So the )?(?:answer|result|catch|problem|reason|truth|twist|kicker|solution|secret|difference|culprit|verdict|surprise|trick|upshot|punchline|payoff)\s*[?:]",
 "R2": r"(?:^|[.!?]\s+)(?:So |But |And )?(?:Why|How|What|Where|Who|When|Which)\b[^.?!]{3,90}\?\s+(?:Because|Simple|Simply|Well,|The (?:short )?answer|It['’]s (?:because|simple)|Turns out)\b",
 "R3": r"\b(?:you (?:might|may|could) (?:be )?(?:wonder|think|ask|say)\w*|you['’]re (?:probably )?(?:wondering|thinking)|sounds? (?:simple|easy|boring|complicated|crazy|impossible|obvious)[^.?!]{0,20}[?.]|(?:right|no|yeah)\?\s)",
}
ANNOUNCE = {
 "A1": r"\bhere['’]?s (?:the )?(?:thing|catch|twist|kicker|problem|part|deal|what|why|how)\b",
 "A2": r"\bwhere (?:it|things|this|that) gets? (?:interesting|weird|strange|wild|crazy|complicated|tricky)\b",
 "A3": r"\b(?:what happened next|let that sink in|think about that|read that again|and that['’]s not all|but wait|stay with me|little did (?:they|he|she|we) know|fast[- ]forward to|believe it or not|you won['’]t believe|strap in)\b",
 "A3b": r"\b(?:as it turns out|it turns out|turns out)\b",              # WARN
 "A4": r"\b(?:at its core|at the end of the day|when it comes to|the (?:bottom line|takeaway|key (?:takeaway|insight|point|idea)|big (?:idea|picture))|this is (?:the )?(?:key|crucial|critical) )",
 "A5": r"\b(?:let['’]s (?:explore|unpack|break|take a (?:closer )?look|look at|talk about|turn to|get (?:into|started))|before we (?:dive|jump|get)|in this (?:video|film|episode)|we['’]ll (?:explore|look at|cover)|moving on to)\b",
 "A6": r"\bworth (?:noting|mentioning|asking|a look|considering|exploring|examining|pausing|remembering|knowing|pointing out)\b",
 "A7": r"\bthe (?:real|actual|true|honest|whole|entire|only)\s+(?:\w+\s+)?(?:point|problem|question|story|reason|secret|issue|answer|culprit|lesson|difference|danger|magic|game|deal|work|thing)\b",
}
ADVERBS = {
 "A10a": r"\b(?:quietly|genuinely|honestly|truly|profoundly|undeniably|personally)\b",
 "A10b": r"\b(?:actually|simply|ultimately|essentially|effectively|fundamentally|remarkably|surprisingly|inevitably|crucially|unusually)\b",
}
VOCAB = {
 "A11": r"\b(?:load[- ]bearing|sit(?:s|ting)? with|the engine of|(?:does|doing) the (?:heavy )?(?:work|lifting)|hits? (?:the )?hardest|lands? hardest|reach(?:es|ing)? for|the whole game|the shape of|the physics of|rides? along|lean(?:s|ing)? into|unpack(?:s|ing)?|double[- ]click|throughline|north star|pressure[- ]test)\b",
 "A13": r"\b(?:poignant|enduring|interplay|ever[- ](?:evolving|changing)|fast[- ]paced world|rich (?:history|tapestry)|sense of purpose|powerful reminder|nestled|in the heart of|boasts?|renowned|diverse array|a (?:rich|vast) (?:array|range|tapestry))\b",
 "A14": r"\b(?:serves|stands|functions|marks|represents) as (?:a|an|the)\b",
 "A15": r"\b(?:indelible mark|enduring legacy|lasting legacy|turning point|watershed|sea change|game[- ]chang(?:er|ing)|paradigm shift|ripple effect|domino effect)\b",
 "A16": r"\b(?:garner(?:ed|s)?|bolster(?:ed|s)?|emphasi[sz]ing|align(?:s|ed)? with|resonat(?:e|es|ed) with|shed(?:s|ding)? light|pave(?:s|d)? the way|valuable insights|comprehensive|holistic|cutting[- ]edge|elevate|unlock(?:s|ed|ing)?|unleash(?:es|ed)?|supercharg\w+|deep dive|rabbit hole|dive (?:in|into|deeper))\b",
 "A18": r"\b(?:certainly[!,]|great question|good question|i hope this helps|let me know if|you['’]re absolutely right|as an ai|would you like me to)\b",
 "A19": r"\b(?:studies|research|data|evidence|analyses|surveys) (?:show|shows|suggest|suggests|indicate|indicates|reveal|reveals|has shown|have shown)\b"
        r"|\b(?:industry (?:reports|observers|experts)|observers (?:have )?(?:noted|cited)|critics (?:argue|say)|many (?:people|experts|scientists)|some (?:people|experts|critics))\b",
 "A20": r"\b(?:numerous|countless|a (?:variety|range|number|host|wide range|wide variety) of|various|a wide array of)\b",
}
EXPLAIN = {
 "A21": r"\b(?:under the hood|behind the scenes|crunch(?:es|ing)? (?:the )?numbers|makes? sense of|figur(?:e|es|ing) out|deal(?:s|ing)? with|handl(?:e|es|ing)|works? through|runs? (?:it |them )?through)\b",
 "A22": r"\b(?:the )?(?:model|network|AI|algorithm|system|computer|machine|program|chatbot|LLM) (?:\w+ ){0,2}?(?:wants|thinks|decides|knows|understands|tries|realizes|believes|feels|struggles|wonders|guesses|imagines|notices|remembers|forgets)\b",
 "A23": r"\b(?:think of (?:it|this|that|\w+) as|imagine (?:that|a|an|you|if)|picture (?:a|an|this|that|it)|it['’]s (?:a bit |a little |kind of |sort of )?like (?:a|an)|as if|acts like|works like|you can think of|as though)\b",   # density
 "A24": r"\b(?:just|simply|easily|obviously|of course|clearly|naturally|basically|essentially|in essence|in simple terms|put simply|simply put|in other words|as you can see|refers to|is the process of)\b",
}
CLOSE = {
 "A26": r"\bthe next time you\b|\bwhat do you think\b|\blet me know\b|\bin the comments\b",
 "A27": r"\b(?:and )?that['’]?s (?:the|exactly the|precisely the) (?:point|thing|whole|catch|beauty|magic|genius|idea|difference|secret|trick)\b|\bthat['’]?s (?:it|all)[.!]|\band that changes everything\b|\beverything changed\b|\bnothing (?:would|was|will) (?:ever )?be the same\b|\bthe rest is history\b",
 "A28": r"\b(?:imagine|picture|suppose|say) (?:a|an|you(?:['’]re| are)? )\s*(?:small business|company|farmer|student|teacher|doctor|user|customer|baker|city|town|village|friend|person|family)\b|\bsay you(?:['’]re| are)\b"
        r"|\b(?:Elara|Elias|Mara|Kael|Lyra|Thorne|Sarah Chen|Elena Voss)\b|\b(?:lighthouse keeper|small (?:coastal |fishing )?(?:town|village)|quiet (?:village|town)|dusty (?:attic|library)|old clockmaker)\b",
 "A29": r"\b(?:voice (?:barely|just) above a whisper|heart (?:hammered|pounded|raced)|took a (?:deep|shaky) breath|air (?:was )?thick with|eyes (?:never|didn['’]t) leav\w+|shimmer(?:ed|ing)|flicker(?:ed|ing)|a shiver (?:ran|went) down)\b",
 "A30": r"\b(?:on (?:the )?one hand|on the other hand|valid points on both|reasonable people (?:disagree|differ)|it['’]s complicated|the truth (?:is|lies) (?:somewhere )?in (?:the )?(?:middle|between)|it depends)\b",
 "A31": r"\b(?:may|might|could|tends? to|often|generally|typically|usually|somewhat|relatively|arguably|perhaps|potentially|possibly)\b(?:\W+\w+){0,6}?\W+(?:may|might|could|tends? to|often|generally|typically|usually|somewhat|relatively|arguably|perhaps|potentially|possibly)\b",
 "A32": r",\s+(?:making|allowing|ensuring|enabling|leading to|resulting in|turning|helping|giving|offering|providing|creating|sparking|fueling|driving|triggering|shaping|prompting|forcing)\s+(?:it|them|him|her|us|this|that|the|a|an|new|more|even|sure)\b",   # density
 "A33": r"\bdespite (?:its|these|this|the|such|all)\b[^.?!]{3,80},\s*(?:it|the \w+|\w+)\s+(?:still\s+)?(?:faces|continues to face|remains|continues|struggles)\b",
 "A36": r"\w\s-\s\w|\s--\s|\w--\w",
 "A37": r"[A-Za-z]:\s",
 "A38": r"\b(?:what (?:matters|counts|makes|really|actually) (?:\w+ ){0,3}is|the thing (?:about|is|that)|the (?:trick|key|secret|idea|catch|point) (?:is|here is)|all (?:it|that) (?:does|takes|is) is)\b",
 "A48": r"\b(?:three|four|five|six|seven|\d)\s+(?:key |main |big |major |simple |important )?(?:things|factors|reasons|ways|lessons|steps|secrets|rules|ideas|mistakes|myths)\b|\b(?:first(?:ly)?|second(?:ly)?|third(?:ly)?|finally|lastly),",
 "A49": r"\b(?:consequently|subsequently|nevertheless|nonetheless|accordingly|thus|hence|thereby|whereby|henceforth|that said|having said that|with that said)\b",
}
```

Computed rules (no regex), with starting thresholds to calibrate on our own approved human reference beats:

- C1: three or more consecutive sentences of four words or fewer, ERROR; two, INFO.
- C2: coefficient of variation of sentence length over a sliding 300 words below about 0.45 (a guess; calibrate), WARN. Do not use as a detector, use as a listening flag.
- C3: three consecutive sentences with the same first two words.
- C4: in 40% or more of beats, a last sentence of six words or fewer after a sentence of fifteen or more.
- C5: coefficient of variation of beat word counts and of act word counts; sentence-count-per-paragraph with no variation.
- C6: Jaccard overlap of content words between a section's last sentence and its earlier sentences above about 0.5.
- C7: any 5-gram repeated three or more times in the script, or the same opener or closer on three beats.
- C8: a beat with no digit, capitalised name, unit or date.
- C9: standard deviation of inter-sentence gaps in `audio/timing.json` below a calibrated floor, or no gap above 0.6 s in a minute.
- C10: share of "is not / do not / cannot / it is / that is" written out where a contraction fits above 40%.
- C11: share of sentences starting with And, But, So or Now above 30%.

Cluster rule (matters most): add a score of WARN-weighted hits per 100 spoken words and
raise an ERROR when a beat holds 3 or more distinct rule families, matching Wikipedia's
advice and the existing "three in one paragraph" line in ai-tells.md.

### (c) Design implications for the skill

1. **Keep the "never say" list out of the writer's prompt.** Naming a word primes it
   [Rana], long bans do not hold [Antislop], and negative prompting did nothing for
   homogeneity [2606.17350]. The writer gets positive craft rules plus real exemplars.
   The list lives in the linter and in the reviewer's checklist.
2. **Lint after drafting, rewrite per beat (backtracking at beat level).** Generate a beat,
   lint it, regenerate that beat only, stating the fix positively ("say the claim with its
   number"). Cap retries, then escalate to a hand rewrite. This copies the Antislop
   sampler's shape at the only granularity we control.
3. **Lint for density and clusters, not single hits.** Single devices are legitimate human
   rhetoric. Use caps per film (one deliberate misconception contrast, one tricolon per
   three beats) and a cluster ERROR. This also limits whack-a-mole, because there is
   less to substitute.
4. **Expect substitution and refresh the lists.** Keep words and phrases in a dated data
   file with sources, review quarterly against Wikipedia's era list and our own drafts.
   Our writer is Claude, so weight Claude's tells (quietly, load-bearing, placement
   metaphors, "the real X", pseudo-deep filler).
5. **Fix the cause, not the word.** Most tells come from missing material: no specific
   fact, no stance, no real question. Start each beat from a ledger fact and a stated
   claim; assign each beat a different form from outside the model (W6); use
   verbalized sampling and pick from the tail for hooks, examples and metaphors (W5).
6. **Structure sameness needs structural rules.** Keep a running register of used
   openers, closers, metaphors and examples; forbid reuse; compute beat-length and
   closing-line rhythm (C4, C5, C7). The teaching skill's one landing sentence per
   section stays, but only one.
7. **Check the ear, not just the page.** Add checks on `audio/timing.json` (C9), a
   contraction ratio, a no-colon, no-parenthesis, no-scare-quote rule, and a listening
   pass. The voice is not the main tell, but flat pauses make a clean script sound
   machine-read.
8. **Use a fresh-context expert-reader reviewer with the Russell cue table**
   (vocabulary, sentence structure, too-clean punctuation, originality, formal quotes,
   over-explaining). Frequent LLM users catch what a linter misses (299/300), and a
   guidebook-prompted LLM is a workable, imperfect stand-in.
9. **Test "write by talking" and exemplar rotation as experiments**, not assumptions. Score
   lint hits per 1,000 words, reviewer verdicts and a short listening panel on the same
   beats under each method, and keep what moves the numbers.
10. **Do not chase detectors.** Our target is a viewer who feels a person's choices.
    Optimising against a detector alone produces humaniser artifacts. Remember rule 6:
    nothing viewer-facing says AI, and the suspicion penalty is the reason the text and
    voice must hold up on their own.

### Sources not yet used and worth a follow-up
- Primary Atlantic article on "not X, it's Y" (theatlantic.com) and the Pangram prevalence study behind its 3x figure.
- Full Antislop Appendix L (the regex blocklist) and Appendix G (per-model slop lists): fetch the PDF, copy the regexes, test against our scripts.
- Slop-score `data/` word and trigram lists (MIT): reuse as a starting data file.
- A controlled listener study on narration cues (script cadence versus voice); none was found.
