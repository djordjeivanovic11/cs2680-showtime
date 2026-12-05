# Voice and picture at fine grain: what the voice says given what the picture shows, and when

For: the `teaching` and `narration` skills, and the scene and shot-list stages, writing and animating 6-8 min narrated pixel-art explainers (the first channel teaches how AI works to 18-20-year-olds). Every scene is timed to cue words (`"w:prefill"`, `"b31+0.4s"`), so this brief turns the research into frame-level timing.
Date: 2026-11-07. Angle: the owner's point that teaching is audio and visual together, that the audio follows the visual, and that the two should pull attention and curiosity without over-explaining.

**Scope.** New ground only: which comes first (picture or word) and by how much; what the voice should add and what it should leave to the picture; verbal pointing (naming, deixis, pitch accent); pointers, gestures and drawing; motion while talking; sentence ends, sounds and visual change at event boundaries; and what practitioners say. **Not repeated** (cite the IDs instead): Mayer contiguity d = 1.31 `M02`, `M19`, `M20`; naming steers gaze `M10`, `M15`; colour cues and onset sync `M06`, `M11`, `M12`; segmenting and pauses `M22`, `M24`, `M27`; transient information `M29`; labels vs captions `M39`; TV-news redundancy basics `M58`-`M61`; drawing `M45`, `M51`; pip-and-pop, characteristic sounds, synchresis, pitch variation `S02`-`S06`, `S18`. Where I use them I add the timing, not the principle. **Honest limit:** the search tool returned abstracts and summaries for most journal papers, and publishers blocked many PDFs. I opened and checked 9 primary texts (marked ✓) and read the rest through abstracts or secondary summaries (marked ~). I found about 30 new sources plus the repo IDs reused, short of the 35-60 asked for; the gaps are listed in §5.

**Tag legend.** `[D 1984 VP01~]`: D = data-backed study, P = practitioner or theory, A = anecdote. The year is the publication year. VPnn is the ID in §6 (Mnn and Snn are the IDs in `video-multimedia.md` and `sound.md`). ✓ = I opened the primary text and checked the claim. ~ = abstract, summary or secondary source only, treat with care.

**Read the numbers this way.** Almost everything here comes from short lab lessons with undergraduates (pulleys, pumps, TV news clips) or from eye-tracking tasks with 4-12 objects and instructions like "hang the blue ball". Nothing tests a one-pass YouTube film, pixel art, or a synthetic voice. Every frame count in §3 is a design rule built from lab windows plus my judgement. Where it is a guess it says so. Our retention curves outrank all of it.

---

## 1) Ranked principles (evidence strength × usefulness)

### 1. Let the picture arrive first, by a beat, and let the word name it. Never let the voice name something that is not on screen yet.
Pictures shown briefly before spoken text work as a spatial scaffold: after only 600 ms or 2 s of a pulley-system picture, students listening to text about it made more eye movements in the shape of the picture, and understood the system's principle better than text-only students (ηp² = .10); N = 85, 105 and 39 across three experiments `[D 2013 VP05✓]`. The big review (42 studies) says the order effect is conditional: some studies favour picture first, some text first, and the medium that carries the *less complex* information should go first `[D 2015 VP04~]`. In the oldest timing study, a narrated assembly film was best when voice and film matched; a 21 s misalignment in either direction hurt later assembly performance `[D 1984 VP01~; design checked in VP02✓]`. Secondary summaries say a 7 s picture lead was as good as sync, with narration leading worse, but they conflict on direction, so treat that as unresolved `[D 1984 VP01~]`. Whole-block "animation, then narration" lost to concurrent on problem solving and tied on retention `[D 1992 VP03✓]`. People also tolerate a visible lead better than a spoken lead (§2.1).
**This means for our scenes:** an object appears and settles roughly half a second before the sentence says its name, and the voice then names it as it is already there. The cue word is the nail, the picture is the board that is already in place.
- Before: the voice says "the cache strip" while the strip is still sliding in.
- After: `{the cache strip slides in and stops}` 0.5 s before the word, `"w:cache"` lights it in Y.

### 2. Point with words: say the new thing last in the clause, stress only it, and leave the already-visible thing unstressed.
Listeners' eyes go to a likely referent before the noun is finished. In German listeners (N = 24 in Experiment 1) a contrastive pitch accent on a colour adjective made them look earlier at the contrast object ("red scissors, then PURPLE scissors") than when the adjective was not accented `[D 2006 VP10✓]`. In English, an accent on a contrastive adjective produced fixations to the right object before the noun began, and a *misplaced* accent sent eyes to the wrong object: fixations to the right object began rising about 200 ms after noun onset with the felicitous pattern, about 300 ms with the infelicitous one `[D 2008 VP09✓]`. Accent also marks new against given: listeners read accented nouns as new things and deaccented nouns as things already in the discourse `[D 2002 VP11✓]`. In our setting "given" includes "already on screen and already named".
**This means for our scripts:** write each sentence so the new word lands at the end of its clause (where English puts the natural accent). Do not re-stress a thing that is already on screen and named; stress the *new* property of it. A synthetic voice that stresses the wrong word costs viewers about 100 ms or sends their eyes elsewhere. This is inference from lab tasks with 4-12 objects, not a learning test.
- Before: "The model keeps the KEYS and the VALUES for each WORD." (everything stressed)
- After: "The model keeps two lists for every word it has read. {the two strips light in turn} The keys. {pause} And the values." The new noun ends each clause.

### 3. Give a silent look before a complex new picture: 0.6 s for a simple layout, about 2 s for a scene of five or more parts.
Global layout is taken in fast: students drew a pulley system's overall structure accurately after 600 ms of looking, and 2 s gave no further gain on that test. Local detail and "mental animation" (running the system in the head) gained only when students looked as long as they wanted `[D 2013 VP05✓]`. Designer-placed pauses before complex sections beat continuous play `[D 2022 M27✓]`.
**This means for our scenes:** an establishing hold before the first word of a new mechanism picture. The hold buys the layout, not the detail. Detail comes from the voice walking the eye through the parts, one per clause. Never expect 2 s of silence to teach local detail.
- Before: scene cut, "So the model has twelve layers, and each layer..." starts on frame 0.
- After: `{scene arrives, still, 20 frames}` then "Twelve floors." `{the floors light bottom to top as counted}`.

### 4. Let the voice add what the picture cannot (cause, reason, consequence, a name), and say the visible part only as a pointer.
When narration is tightly matched to its footage, TV-news viewers remembered more: the high-correspondence version gave the most efficient division of attention and the best visual and factual recognition, while a no-correspondence version gave the weakest attention to the picture `[D 1990 VP12~]`. Generic "standard pictures" that did not match the words did not help `[M60✓]`. Redundancy raises memory for the audio facts and costs some for the picture details (`M59`, `M61`). Findings on *dissonance* are thinner: the 1991 paper's title says mild audio-visual dissonance may exceed viewers' capacity, and I could not open its results `[D 1991 VP13~]`. Practice says the same: "let the pictures tell the story, wherever possible" `[P 2020 VP28✓]`, and documentary writers use a two-column page with the voice on one side and the visuals on the other `[P 2025 M78]`. Chion's "added value": sound changes what we see, and we see in the image what the sound has already put there (`S06`).
**This means for our scripts:** two jobs for the voice. (a) The pointer: one noun or verb that names what moves ("the strip grows"). (b) The addition: the *because* and the *so what* that no pixel can show ("so it never reads them again"). Never narrate pixel detail that anyone can see ("a green box, then a blue box"). There is a real conflict in the evidence: matching helps recall of facts, while documentary practice says not to say what we see. The resolution I propose (inference): name the referent in a few words, then spend the rest of the sentence on the part the picture cannot say.
- Before: "Now we see a grid of squares, and each square has a number, and the squares light up one by one."
- After: "Each word gets its own square. {squares light one by one} The model scores each one against the question, so it knows where to look."

### 5. One thing moves per spoken clause, and nothing else competes at the moment of the key word.
Picture complexity draws attention from sound: Murch recalls that a simple image left room for a dense soundtrack, and a large sharp colour picture took it away `[P 2009 VP26~]`. With narration instead of written text, learners spent more time on the animation, and visual attention was largely steered by the text, in two eye-tracking experiments (N = 90 system-paced, N = 31 self-paced) `[D 2010 VP18~]`. Narrative and educational content compete for one limited pool of capacity, and the closer they are, the less they compete `[D 2000 VP17~]`. Faster pacing lowers audio memory (`N05`, in the attention skill). Motion onsets and looming grab the eye (`N30`, `N07`), so a second mover at the key word steals the look.
**This means for our scenes:** at the exact word that carries the point, the named thing is the only thing with a motion onset. Ambient motion sits at low contrast and stops (or holds still) from about 0.3 s before the key word to 0.5 s after it. The `attention_map` HOLD and DENSE flags are the coarse version of this.
- Before: "...so the cache grows" over a scene where the cache grows, birds cross, a counter ticks and a light blinks.
- After: only the cache strip grows on "grows"; birds and counter hold still for that second.

### 6. End a sentence where an event ends, and start the next picture at the boundary.
People perceive activity as events because predictions fail at changes; information at boundaries is processed more and remembered better; surface cues that match event structure (breaks at boundaries) help memory and cues that conflict hurt it `[D 2007 VP24✓]`. Film cuts produce transient responses at event boundaries (characters, objects, place, goals, causes) `[D 2010 VP25~]`. Murch: at a cut the audience's attention is momentarily dislocated, "if the audience is not ready, the cut will feel awkward" `[P 2009 VP26✓]`. I found no experiment on J-cuts and L-cuts (§4).
**This means for our scripts and scenes:** the landing word of a sentence is the frame where the picture's event completes (the last piece snaps in, the line arrives), with the transient sound on that frame. The next scene or the next element begins at that boundary, not mid-sentence. Never cut away on a verb.
- Before: "...and the result goes into the cache" and the scene changes on "goes into".
- After: `{the result drops into the strip on "cache", click}` hold 0.5 s, `{next scene}`.

### 7. A pointer must belong to the world and be made by someone or something: a travelling highlight, a drawn line, an actor's hand.
Instructor pointing beat nonhuman cues (highlighting) and no cues on learning, N = 84, and beat no gesture in a later study, N = 120, whether or not the instructor also looked at the slide `[D 2017 VP19~][D 2019 VP20~]`. A model who gazes and gestures at a task area shifts viewers' looks from the model to the task `[D 2015 VP21~]`. Drawing only paid off when the hand was visible: drawing without the hand did not beat finished diagrams (d = −0.16 on transfer), and hand-only beat full body (d = 0.36) `[D 2016 VP22~]`. Explaining the drawing afterwards mattered more than the drawing (retention d = 0.60 and transfer d = 0.67 against the draw-only group, N = 196) `[D 2020 VP23~]`. Arrows, spotlights and labels did not help transfer in the signaling meta-analysis, colour did (`M06`).
**This means for our scenes:** the pixel equivalent of a hand is a small in-world carrier (a sprite, a spark, a travelling cursor) that moves *to* the next named item and arrives on its word, leaving a Y line behind it. A highlight that just appears is weaker than one that is seen to arrive (inference from VP22, not tested for pixel art).

### 8. Write to the picture, and treat the narration as the clock.
3Blue1Brown: "each visual and movement should communicate the same point that the narration is, so that they reinforce one another, rather than competing" `[P 2021 VP29✓]`. Sanderson lays animations out on a timeline, then records the voiceover `[P 2024 VP30✓]`, and his FAQ warns against trying to sync narration into the animation tool, since it makes clips to be edited together later `[P 2021 VP29✓]`. Kurzgesagt's page says the script is the foundation, narration sets the timing, and animators build scenes around it `[P 2024 VP31~]`. Our pipeline is voice first, then picture (CLAUDE.md rule 4), which matches Kurzgesagt, not Sanderson.
**This means for our process:** the visual note in the script should say what appears or moves on which word, in the two-column spirit of `M78`.

### 9. Tolerance windows are wide, but they are about faces and simultaneity, not about teaching. Use them as a floor.
Speech and a talking face are judged in sync when the sound leads by up to about 131 ms or the picture leads by up to about 225 ms (N = 30) `[D 2006 VP06✓]`; a second study found 215 and 246 ms (N = 39) `[D 2013 VP07✓]`; the first such study found about 131 and 258 ms `[D 1980 VP08~]`. The window is lopsided: a picture that leads is accepted more than a voice that leads. For non-speech events (a flash and a beep) the window was narrower, about 150-173 ms each side `[D 2013 VP07✓]`.
**This means for our scenes:** a sound effect must sit within about 3 frames of its visual event (`S02`, `S03`). The voice must not get ahead of its picture by more than about 4 frames (130 ms). The picture can lead by more, even by seconds, if it is already static and about to be named (principle 1).

---

## 2) Detailed findings by topic

### 2.1 Which comes first, and by how much

- **Baggett (1984)** is the root. Students watched a film of how to use an assembly kit; the voice overlay was either simultaneous with its film portion or earlier or later by 21 s, and simultaneous students did better on the later assembly task `[D 1984 VP01~; VP02✓ for the design]`. Secondary summaries add conditions at 7 and 14 s and say a 7 s picture lead was as good as sync, but they disagree about which direction hurts more `[VP01~]`. I could not open the paper. No effect size extracted.
- **Mayer and Anderson (1992)**: concurrent presentation of animation and narration gave better problem solving than animation and narration presented one after the other in four successive orderings, and the same retention. Retention needs the words and pictures both once, problem solving needs them *connected* `[D 1992 VP03✓]`.
- **Short alternation is fine** (`M20`: alternating small bites tied simultaneous; in Mayer's four comparisons the median effect size was 0.08 `[VP02✓]`). So the limit is large blocks, not a sentence of lag.
- **Eitel et al. (2013)**: 600 ms and 2 s picture previews before spoken text raised comprehension of the principle (ηp² = .10) and shaped the eyes' spatial pattern while listening (ηp² = .10). Only self-paced previews helped mental animation (ηp² = .14) and local detail `[D 2013 VP05✓]`. The picture was a static pulley system, the text a 105 s spoken description, the participants university students. Boundary: the previews showed the structure; no motion.
- **Eitel and Scheiter (2015)**: across 42 studies picture-first was not universally better. The proposed moderator is relative complexity: put the simpler channel first `[D 2015 VP04~]`. The Wikipedia line that picture-first helps low-knowledge learners is not verified in the paper.
- **Temporal binding**: see principle 9 and §3. Windows depend on stimulus, task and criterion: do not compare them across studies, and the speech values come from a few syllables or words by one talker `[VP06✓, VP07✓]`. Exposure to asynchronous speech can widen the window `[D 2005 VP08~]`, which is a reason not to build a film on a habitual lag.
- **Eye lag**: oculomotor planning takes about 150-200 ms (Weber et al. say this explicitly) `[D 2006 VP10✓]`; fixations on the target began about 200-300 ms after word onset in the English tasks `[D 2008 VP09✓]`. So a viewer's eye is "on the noun" about a quarter second after the noun *starts*, and a highlight that fires at word onset is seen about when the eye arrives.
- *For our films:* picture leads, sound sync is ±3 frames, voice-before-picture is avoided. Details in §3. The 7 s lead is an unverified number: do not build on it.

### 2.2 Redundancy and complementarity between voice and picture

- **Matching helps, modestly and unevenly.** Reese (1984) is cited for "illustrations work best when they reinforce the script" `[D 1984 VP14~]`. Grimes 1990 (three versions of four news stories, high, medium, no correspondence): high correspondence best on attention division and on visual and factual recognition; the medium version equalled it on factual items; no correspondence gave good visual recognition but the worst visual attention, read as capacity overwhelmed `[D 1990 VP12~]`. Drew and Grimes: high redundancy raised audio recall and lowered visual recall (`M59`). Lang: audio memory gains most from redundancy (`M61`). Walma van der Molen and colleagues: with 192 and with 96+96 children and adults, TV learned best in children's formats where words matched pictures, and the TV advantage vanished for adult news with less match (`VP15~`). Fox (2004) is on signal-detection of redundancy effects; I only found the citation `[VP16~]`.
- **What the voice should add.** The cited studies measure *how well words and pictures match*, not *what the words add*. The addition rule (cause, reason, consequence) comes from the teaching skill, from documentary practice and from Chion, not from these studies. Practitioner statements agree: let the pictures tell the story `[P VP28✓]`; 3Blue1Brown, same point, no competing `[P VP29✓]`; Murch: "the audience, without knowing it, is hungry for metaphor" when sound does not simply mirror the screen `[P VP27~]`.
- **Conflict to keep visible:** redundancy raises *audio-fact* recall and costs *visual-detail* recall (`M59`). For explainers where the picture carries the mechanism, a viewer who hears the mechanism read aloud may remember the words better and see the picture less. Ours is a picture-carried mechanism, so the safer design is that the voice names the part and gives the reason, and the picture carries the detail.
- *For our films:* in a script review, mark every sentence "pointer", "addition" or "both". A sentence that is neither (it describes visible detail without naming a referent and adds no reason) is cut. A sentence that is only a pointer is allowed once per element and must be followed by an addition within two beats.

### 2.3 Verbal pointing

- **Deixis and pointer words.** Mautone and Mayer (2001) found previews, headings and pointer words ("because", "as a result") improved transfer in spoken and animated versions (`M09`). I found no study that tests "this", "here" and "watch the..." in narrated animation. Their effect on gaze would work through the word-object link of `M10` and `M15`, which is inference.
- **Anticipation.** Verbs pull eyes to likely objects early (`M18`, via `M15`). Contrastive accent pulls them early to the contrast object `[VP09✓, VP10✓]`.
- **Given and new.** Accent marks new, deaccent marks given `[D 2002 VP11✓]`.
- **Vocal emphasis as signaling.** Intonation cues gave transfer g = 0.70 in the signaling meta-analysis but k = 2 (`M06`). No study I found measures targeted stress on key words in a narrated animation with eye tracking. A related finding: a weak-prosody human voice raised germane load against a strong-prosody one for non-native listeners; this is about overall prosody level, not targeted emphasis `[D 2019 VP32~, search summary only]`.
- **ElevenLabs.** No data. Practical inference: phrasing and clause order steer a synthetic voice better than markup (new word last, short sentences, a comma or full stop after the key word). Listen to the take before locking the picture, as the voiceover skill already does.
- *For our films:* "pointer" words that need no stress: "here", "this one", "the next one". Stress goes on the new noun or verb, at clause end. If the take stresses the wrong word, rewrite the sentence rather than re-record.

### 2.4 Pointers, gestures and drawing

- **Pointing.** Instructor pointing beat highlight cues and no cue, N = 84 (Pi, Hong and Yang), with benefits strongest on slides with a lot of information `[D 2017 VP19~]`; later, N = 120, pointing improved learning, visual search efficiency and attention to the pointed content regardless of directed gaze `[D 2019 VP20~]`. Gaze plus gesture shifted attention from the model's face to the task; the companion older-adult study did not find strong learning gains from gestures `[D 2015 VP21~]`.
- **Eye-movement modeling examples.** Showing a model's eye movements fostered learning in `M82`, and the attention-guidance review is `M13`/`M14`. I could not open the van Gog chapters.
- **Drawing.** Fiorella and Mayer (2016): the effect depends on the visible hand `[D VP22~]`. Fiorella et al. (2020): explaining after the lesson mattered most, and drawing alone did not beat re-watching `[D VP23~]`. Khan-style drawing held viewers 1.5-2x longer (`M51`).
- **Boundary:** all of these use human instructors and slide or diagram lessons. None tests an abstract cursor or a pixel sprite.
- *For our films:* a carried pointer, a drawn line, and a voice that explains the result. The "hand" is a world object doing a job.

### 2.5 Motion while talking

- **Capacity.** Narrative and educational content compete for working memory, more when they are far apart `[D 2000 VP17~]`. Pacing reduces audio memory in arousing material (`N05`). Murch's view is the practitioner version `[P VP26~]`.
- **What guides the eye.** In narrated lightning animations, the text (spoken or written) guided most of the visual attention `[D 2010 VP18~]`. So the voice is the stronger steerer, and a motion onset is the strongest competitor (`N30`, `N07`).
- **Speed of animation vs speech.** I found no study that varies animation speed against narration rate. `M34` says slow it when the motion is the lesson.
- **The silent look.** See principle 3.
- *For our films:* the voice names the mover, the mover moves on the name. During a key sentence no other element has a motion onset. After the click, hold.

### 2.6 Event boundaries, J-cuts and L-cuts

- **Event segmentation** `[D 2007 VP24✓]`: boundaries are processed more and remembered better; matching surface cues help; cues that conflict with the structure hurt memory; time shifts in narratives make earlier information harder to recall (the working-memory reset).
- **Film** `[D 2010 VP25~]`: boundaries line up with changes in characters, objects, place, goals and causes. I found nothing about sound-led boundaries, and the claim that sound changes mark boundaries is **not** supported by what I found.
- **J-cut and L-cut.** The popular claims (a J-cut "leads the viewer in", an L-cut "keeps them grounded", "3-12 frames of overlap") are practitioner heuristics, not tested `[P VP33~]`. Murch's cut advice is about readiness `[P VP26✓]`.
- *For our films:* narration is continuous, so the voice is never "cut". The equivalent of a J-cut is a picture that arrives before the sentence that explains it; an L-cut is the voice finishing a sentence over a held finished picture. Both are good practice, neither is evidence-backed here.

### 2.7 Practitioners (mark P)

- **3Blue1Brown:** same point in picture and voice, every movement deliberate `[VP29✓]`; animations on a timeline, voice after `[VP30✓]`; clips are edited together later `[VP29✓]`.
- **Kurzgesagt:** script first, narration sets the timing, scenes built to it `[VP31~]`. Their stated method is "a visual metaphor" per scene (`M76`).
- **Phil Edwards (ex-Vox):** two-column script, voice left, visuals right (`M78`).
- **Common Craft:** reads the script aloud scene by scene and thinks of visuals that match those words `[P VP34~]`.
- **Documentary and TV news:** "let the pictures tell the story, wherever possible" `[VP28✓]`.
- **Not found:** Primer, Steve Mould, and Vox's Joss Fong describing how they pair voice and picture. Veritasium appeared only in thin interviews. Do not cite them.
- *For our films:* the common practice is "voice sets the clock, picture is built to it, each movement does the sentence's job".

---

## 3) Timing rules for our cue system (30 fps; 1 frame = 33 ms)

Read the "Evidence" column as how far the rule is supported: lab window (numbers from studies) or design rule (my judgement from the evidence). Offsets are from the **onset** of the cue word in `timing.json`.

| Event | When the picture moves, relative to the word | Frames | Evidence |
|---|---|---|---|
| A new object enters and is named | Enters about 0.5-1.0 s before the noun, and **stops moving** at least 0.3 s before it | −15 to −30 f; never later than −9 f | Eitel 600 ms and 2 s picture previews help (VP05✓); eye lag 150-300 ms (VP09✓, VP10✓); design rule |
| A label (1-3 words) | On the word onset, or up to 0.2 s before | 0 to −6 f; never after the word ends | Labels at the object (`M39`); picture leads (VP05); design rule |
| Y highlight on the named thing | On the word onset | 0 to +2 f | Colour cue synced to onset (`M11`, `M06`); eye arrives ~200-300 ms later (VP09✓), design rule |
| The event the verb describes (grow, drop, flow) | Starts on the verb onset, runs about the verb's length, completes on the last word of the clause | start 0 to +3 f; end = last word | Sync with event onset (`M11`); event boundary (VP24✓); design rule |
| Landing click (picture completes + one transient SFX) | On the last word of the landing sentence | 0 to +3 f | Boundaries help memory (VP24✓); pip-and-pop (`S02`, `S03`) |
| Spot SFX tied to a visual change | On the exact frame of the visual change | ±3 f at most (±1 f for pip-and-pop) | Speech/non-speech sync windows are 130-250 ms, so ±3 f stays inside (VP06✓, VP07✓); `S03` |
| Voice before picture (unavoidable) | The picture arrives no later than 4 frames after the word | +4 f maximum | Audio-lead window about 131 ms (VP06✓, VP08~), narrowest side of the window; design rule |
| Picture leads voice (deliberate preview) | Any lead up to a sentence is fine if the picture is still and the voice names it next. Up to 7 s is probably fine; 21 s is not | up to ~30 f routine; up to ~200 f extreme | Baggett 21 s hurt (VP02✓); 7 s unverified (VP01~) |
| Silent look before a new complex picture | Picture on screen, voice silent | 18 f (simple layout, ~0.6 s); 30-60 f (five or more parts, 1-2 s) | Eitel: layout in 600 ms (VP05✓), detail needs longer; `M27` |
| Pause after a landing line | Picture held finished | 24-45 f (0.8-1.5 s) | `M22`, `M27`; teaching skill's estimate |
| Pointer sweep along a list | Starts on the first named item's onset, lights each item during its own word, arrives at the last item on its onset | one item per word | Cues that show relations beat entities (`M12`); design rule |
| New scene, new idea | Scene is on screen and still 0.3-0.5 s before the first sentence of the new idea | −10 to −15 f | Cuts dislocate attention (VP26✓); event boundaries (VP24✓); design rule |
| Numbers | The number appears on its word, stays at least 1.5x the time needed to read it twice | 0 to +3 f | `V02` (attention skill); design rule |
| Items named in one sentence | At most 3, one lit at a time | n/a | Working memory about 4 (`C34`); design rule |
| Motion elsewhere during a key word | No motion onsets from 0.3 s before to 0.5 s after the key word | −9 to +15 f | VP17~, VP26~, `N30`; design rule |

**Self-check before a lock:** play the animatic with the picture muted and read the `{visual note}` column against `timing.json`. Every named noun has its picture already on screen at its word onset, nothing else has a motion onset on that frame, and no sentence ends over a picture that is still moving.

---

## 4) Myths and overclaims

| Claim | Status |
|---|---|
| "Narration should describe what is on screen" | Matching helps recall of audio facts and costs some picture-detail recall (`M59`, `M61`, VP12~). Name the referent, do not narrate the pixels |
| "Never say what we can see" (documentary rule) | Practitioner rule `[P VP28✓]`. Naming a referent as it appears is exactly what raises its learning (`M10`). The rule means "don't describe", not "don't name" |
| "Picture always first" | Mixed across 42 studies, complexity decides `[VP04~]` |
| "Words first, then picture, builds curiosity" | No study found. Words-first by 21 s hurt (VP02✓). A visual-world "words lead eyes" effect exists at 200 ms, not at sentence scale |
| "A 7 s picture lead is optimal (Baggett)" | Secondary summaries only, conflicting on direction `[VP01~]` |
| "Lip-sync tolerance (about 130-250 ms) applies to our picture" | It is measured for talking faces and syllables; our pictures have no lips. Use it as a sound-sync floor only |
| "Stress key words in ElevenLabs with caps and italics" | Untested. Sentence structure is the reliable lever (inference) |
| "Arrows and spotlights guide attention" | Not significant for transfer in the meta-analysis (`M06`); pointing gestures did help (`VP19~`) |
| "Mild mismatch between voice and picture is harmless" | The 1991 paper's title says mild dissonance may exceed capacity, results not opened `[VP13~]` |
| "An instructor's drawing hand always beats a finished diagram" | Needed the visible hand (d = −0.16 without) `[VP22~]` |
| "J-cuts and L-cuts keep attention" | Practitioner claims; no experiments found `[VP33~]` |
| "Sound changes are what segment events in film" | Not found in the film-segmentation study (VP25~) |

---

## 5) Open questions

1. **How far ahead can a picture lead before it is a spoiler?** Principle 1 and the table say 0.5-1.0 s routinely and a sentence at most. Nothing measures the best lead for a continuous explainer. A test: the same scene with the picture at −0.5 s and at 0 s, scored by a fresh reviewer.
2. **Baggett's 7 s.** Get the paper and settle the direction of the asymmetry.
3. **Does accent placement by a synthetic voice move viewers' eyes?** No test. A cheap proxy: render a scene with the stress on the wrong word and ask a fresh reviewer where they looked.
4. **What should the voice add?** The studies measure match, not content. The cause-reason-consequence rule is practice and theory, not a tested effect.
5. **Silent looks longer than 2 s** are untested in a watched film (`M27` held longer pauses with learner control).
6. **Pixel pointers.** A travelling highlight, a carried line, a sprite's hand: none tested against appearing highlights.
7. **J-cuts and L-cuts in explainers.** No experiments found on audio-leading or audio-trailing cuts for learning.
8. **Unread primaries.** Baggett 1984 and 1989; Grimes 1990 and 1991 results; Brosius 1993; Fox 2004; Reese 1984; Lang 2000; Pi 2017, 2019; Ouwehand 2015; Fiorella and Mayer 2016, 2020; Zacks 2010; Stevenson and Wallace's details beyond the 50% window. Read these before citing a number in a film file.

---

## 6) Sources

| ID | Citation | URL | ✓/~ |
|---|---|---|---|
| VP01 | Baggett, P. (1984). The role of temporal overlap of visual and auditory material in forming dual media associations. *J. Educ. Psych.* 76(3), 408-417 (and Baggett 1989; Baggett & Ehrenfeucht 1983) | https://doi.org/10.1037/0022-0663.76.3.408 (not opened; conditions via search summaries) | ~ |
| VP02 | Mayer, R. E. (2002). Multimedia learning. *Psychology of Learning and Motivation* 41 (the chapter reviewing Baggett's 21 s design and Mayer's four alternation comparisons, median d = 0.08) | https://www.jsu.edu/online/faculty/MULTIMEDIA%20LEARNING%20by%20Richard%20E.%20Mayer.pdf | ✓ |
| VP03 | Mayer, R. E., & Anderson, R. B. (1992). The instructive animation: helping students build connections between words and pictures. *J. Educ. Psych.* 84(4), 444-452 | https://mrbartonmaths.com/resourcesnew/8.%20Research/Explicit%20Instruction/Instructive%20Animation.pdf | ✓ (abstract and design) |
| VP04 | Eitel, A., & Scheiter, K. (2015). Picture or text first? Explaining sequence effects when learning with pictures and text. *Educ. Psych. Review* 27, 153-180 | https://doi.org/10.1007/s10648-014-9264-4 | ~ |
| VP05 | Eitel, A., Scheiter, K., Schüler, A., Nyström, M., & Holmqvist, K. (2013). How a picture facilitates the process of learning from text: evidence for scaffolding. *Learning & Instruction* 28, 48-63 | https://nschwartz.yourweb.csuchico.edu/Evidence%20for%20Scaffolding%20of%20Picture%20for%20Text%20Comprehension%20Eitel%20Scheiter%20Schuler%20Nystrom%20Holmqvist.pdf | ✓ |
| VP06 | Conrey, B., & Pisoni, D. B. (2006). Auditory-visual speech perception and synchrony detection for speech and nonspeech signals. *J. Acoust. Soc. Am.* 119(6), 4065-4073 | https://pmc.ncbi.nlm.nih.gov/articles/PMC3314884 | ✓ |
| VP07 | Stevenson, R. A., & Wallace, M. T. (2013). Multisensory temporal integration: task and stimulus dependencies. *Exp. Brain Res.* | https://pmc.ncbi.nlm.nih.gov/articles/PMC3711231 | ✓ |
| VP08 | Dixon, N. F., & Spitz, L. (1980). The detection of auditory visual desynchrony. *Perception* 9(6), 719-721 (and Navarra, Vatakis, Spence et al. 2005 on widening windows) | https://bibbase.org/network/publication/dixon-spitz-thedetectionofauditoryvisualdesynchrony-1980 | ~ |
| VP09 | Ito, K., & Speer, S. R. (2008). Anticipatory effects of intonation: eye movements during instructed visual search. *J. Memory & Language* 58, 541-573 | https://thegricean.github.io/xprag-ling247/readings/ito2008.pdf | ✓ (N not extracted) |
| VP10 | Weber, A., Braun, B., & Crocker, M. W. (2006). Finding referents in time: eye-tracking evidence for the role of contrastive accents. *Language & Speech* 49(3), 367-392 | https://www.coli.uni-saarland.de/~crocker/documents/weber-lang-speech.pdf | ✓ |
| VP11 | Dahan, D., Tanenhaus, M. K., & Chambers, C. G. (2002). Accent and reference resolution in spoken-language comprehension. *J. Memory & Language* 47, 292-314 | https://www.cs.columbia.edu/~julia/papers/Dahan_etalMs.pdf | ✓ (abstract) |
| VP12 | Grimes, T. (1990). Audio-video correspondence and its role in attention and memory. *ETR&D* 38(3), 15-25 | https://link.springer.com/article/10.1007/BF02298178 | ~ |
| VP13 | Grimes, T. (1991). Mild auditory-visual dissonance in television news may exceed viewer attention capacity. *Human Communication Research* 18, 268-298 | (citation only) | ~ (title only) |
| VP14 | Reese, S. D. (1984). Visual-verbal redundancy effects on television news learning. *J. Broadcasting* 28(1), 79-87 | https://scilit.com/publications/7ce16bc27f016019f50e76cd1ffeef9c | ~ |
| VP15 | Walma van der Molen, J. H., & van der Voort, T. (2000). Children's and adults' recall of television and print news in children's and adult news formats. *Communication Research*; and Walma van der Molen (2001), coding scheme for text-picture correspondence, *JBEM* | https://scilit.com/publications/2d66199005c88530a22c7ef6cf35395b | ~ |
| VP16 | Fox, J. R. (2004). A signal detection analysis of audio/video redundancy effects in television news video. *Communication Research* 31(5), 524-536 | (citation only, via dblp) | ~ (title only) |
| VP17 | Fisch, S. M. (2000). A capacity model of children's comprehension of educational content on television. *Media Psychology* 2(1), 63-91 | https://www.scilit.net/publications/b0c0ba146f0269d509140a0302cabe80 | ~ |
| VP18 | Schmidt-Weigand, F., Kohnert, A., & Glowalla, U. (2010). A closer look at split visual attention in system- and self-paced instruction in multimedia learning. *Learning & Instruction* 20(2), 100-110 | https://doi.org/10.1016/j.learninstruc.2009.02.011 | ~ |
| VP19 | Pi, Z., Hong, J., & Yang, J. (2017). Effects of the instructor's pointing gestures on learning performance in video lectures. *BJET* 48(4), 1020-1029 | https://doi.org/10.1111/bjet.12471 | ~ |
| VP20 | Pi, Z., Zhang, Y., Zhu, F., Xu, K., Yang, J., & Hu, W. (2019). Instructors' pointing gestures improve learning regardless of their use of directed gaze in video lectures. *Computers & Education* | https://peeref.com/works/17294287 | ~ |
| VP21 | Ouwehand, K., van Gog, T., & Paas, F. (2015). Designing effective video-based modeling examples using gaze and gesture cues. *Educ. Technology & Society* 18(4), 78-88 | https://ro.uow.edu.au/articles/journal_contribution/Designing_effective_video-based_modeling_examples_using_gaze_and_gesture_cues/27707844 | ~ |
| VP22 | Fiorella, L., & Mayer, R. E. (2016). Effects of observing the instructor draw diagrams on learning from multimedia messages. *J. Educ. Psych.* 108(4), 528-546 | https://escholarship.org/uc/item/55v7s9t1 | ~ (via dissertation summary) |
| VP23 | Fiorella, L., Stull, A., Kuhlmann, S., & Mayer, R. E. (2020). Fostering generative learning from video lessons. *J. Educ. Psych.* 112(5), 895-906 | https://ecrhub.org/publications/fostering-generative-learning-video-lessons-benefits-instructor-generated-drawings-and | ~ |
| VP24 | Zacks, J. M., Speer, N. K., Swallow, K. M., Braver, T. S., & Reynolds, J. R. (2007). Event perception: a mind/brain perspective. *Psych. Bulletin* 133, 273-293 | https://pmc.ncbi.nlm.nih.gov/articles/2852534/ | ✓ (first half) |
| VP25 | Zacks, J. M., Speer, N. K., Swallow, K. M., & Maley, C. J. (2010). The brain's cutting-room floor: segmentation of narrative cinema. *Frontiers in Human Neuroscience* 4:168 | https://www.frontiersin.org/articles/10.3389/fnhum.2010.00168/text | ~ |
| VP26 | Murch, W.: transition and cut readiness, and on image complexity vs sound (Designing Sound excerpt; Web of Stories) | https://designingsound.org/2009/10/21/walter-murch-special-the-process-of-transition-and-the-role-of-sound-in-the-image-interpretation/ | ✓ (cut quotes) / ~ (image-vs-sound, via search) |
| VP27 | Murch, W. on the audience being "hungry for metaphor" (Web of Stories) | https://www.webofstories.com/play/56353 | ~ |
| VP28 | Media Helping Media. Guidelines for reporters writing scripts for TV packages (same page as `M80`) | https://mediahelpingmedia.org/basics/guidelines-for-reporters-writing-scripts-for-tv-packages/ | ✓ |
| VP29 | Sanderson, G. 3Blue1Brown FAQ (same as `M75`) | https://www.3blue1brown.com/faq/ | ✓ |
| VP30 | Sanderson, G., with Patel, D. Dwarkesh Podcast (same as `M77`) | https://www.dwarkesh.com/p/grant-sanderson | ✓ (partial: first 100,000 characters) |
| VP31 | Kurzgesagt. Our video process (same as `M76`; "narration sets the timing" from a search summary of this page) | https://kurzgesagt.org/youtube/ | ~ |
| VP32 | Prosody in multimedia learning, *Computers & Education* 2019 (weak vs strong prosodic human voice, non-native listeners) | https://unpaywall.org/10.1016%2Fj.compedu.2019.103605 | ~ (search summary only) |
| VP33 | Practitioner guides to J-cuts and L-cuts (Backstage, TechSmith, Boris FX, and others; no experiments) | https://www.techsmith.com/blog/video-cuts-you-should-know/ | ~ |
| VP34 | Common Craft. Behind the scenes: brainstorming video visuals | https://news.commoncraft.com/posts/behind-the-scenes-brainstorming-video-visuals | ~ |
| VP35 | Salverda, A. P., Brown, M., & Tanenhaus, M. K. (2011) = `M15`; Mayer, R. E., & Moreno, R. (2002) Animation as an aid to multimedia learning, *Educ. Psych. Review* 14(1) | https://www.sfu.ca/~jcnesbit/EDUC220/ThinkPaper/MayerMoreno2002.pdf | ~ (not opened) |

**Repo IDs reused (not re-verified here):** `M02`, `M06`, `M09`-`M13`, `M15`, `M18`-`M20`, `M22`, `M24`, `M27`, `M29`, `M34`, `M39`, `M45`, `M51`, `M58`-`M61`, `M75`-`M78`, `M80`, `M82`, `S02`-`S06`, `S18`, and the attention skill's `N05`, `N07`, `N30`, `V02`, `C34`.
