# Craft: how the best presenters talk

The twelve rules in [SKILL.md](../SKILL.md#the-human-voice) say what to do. This file gives each one
its evidence, the people who do it well, how to use it in a pixel explainer, a beat in our script
format, and the cheap imitation a model writes instead.

## Who we sound like

Think of the best presenter you know, telling one friend about something they understand well.
They aren't reading. They're talking, so their sentences run on with "because" and "so", and they
stop short only when something lands. They point at the thing, say what you can't see, have an
opinion and give the reason for it, and when a number surprised them they let the number do the
work. The target is **speech**, not prose read aloud. A script that reads well on the page can
still sound like a stack of captions once a voice says it, which is what audits of our own scripts found
(`channels/<id>/audits/human-voice.md`).

- Read this with the narration skill's [plain-spoken-style.md](../../narration/references/plain-spoken-style.md),
  which owns the sentence basics, introduction templates, numbers and analogies. Nothing here repeats it.
- The cheap imitations are described by their shape, so you can spot one in a draft. The phrase
  lists live in `scripts/tell_rules.py` and [tells.md](tells.md), because naming a banned phrase
  to a writer tends to prime it ([research/ai-tendencies.md](research/ai-tendencies.md) §7, W1).
- Tags: **[E]** evidence, **[P]** a practitioner on their own method, **[O]** observation or our
  inference. "Reportedly" marks a method the research couldn't re-check. Never quote these
  people in a film.
- The examples are shapes. Check every fact against the film's `research/ledger.md` before use.

## 1. Material first

**What it is.** Every beat starts from something specific: a ledger fact, a number, a named person,
place or object, or an objection a real viewer would raise, and the sentence is built around it.
Most machine prose is fluent style with nothing underneath, and polish can't fix a beat with no fact.

**Who does it, and the evidence.**
- [E] Russell et al. (ACL 2025): expert readers flagged AI text as "safe", without surprise, and
  padded with irrelevant detail, the sound of writing with no material ([ai-tendencies](research/ai-tendencies.md) §3, §7 W7).
- [P] CGP Grey gathers a folder of material for weeks before a draft, and warns against "too
  little butter over too much bread". [P] Kurzgesagt start from books, papers and expert review.
- [O] The detail that earns its place is one only a close looker would know, and it changes what
  the viewer expects.

**Apply it.** Write the ledger row ID next to each beat before its sentence. No row, no beat. Pick
the one detail in the row that changes the picture in the viewer's head, and end the sentence on it.

```
[b9] {small rear-engined cars pile toward a line marked 1,000,000 and stop just short · label: 1955-1985}
Kragujevac built the Fića on a licence bought from Fiat, for thirty years, and the pile stopped just short of a million cars.
```

**The cheap imitation.** A sentence about how remarkable or important the subject is, with no
number, name or event in it, where generic colour stands in for detail and round numbers appear
that no source gave.

## 2. Speech rhythm, not a metronome

**What it is.** Speech grows by adding clauses to the end: this happens, so that follows, which
means the next thing. Writing packs nouns into one clause. A spoken script keeps the actors and
verbs, chains them with real links, and varies its length: a mean of 12-16 words, at least one
sentence in six past 16 words carrying a reason, and very short ones kept for a landing.

**Who does it, and the evidence.**
- [E] Halliday: writing is lexically dense, speech is grammatically intricate, many clauses strung
  together. Neither is simpler. [E] Biber: good explainers keep precise content in involved glue
  (you, contractions, "so" and "because", the present tense).
- [P] Tom Scott writes heavily scripted videos in roughly the way he talks, and reportedly lets
  sentence length follow his breath.
- [P] Ong: oral thinking is concrete and repeats on purpose, because a listener can't re-read.

**Apply it.** De-nominalise: "the retention of the charge" becomes "the cell holds its charge".
Chain by adding to the end, never by stuffing the middle, and stop after about three causal links.
Our punctuation is full stops, commas and question marks, so an aside becomes a clause joined with
"which", "because" or "so", never a three-word sentence of its own.

```
[b31] {each crate squashes to half its height as its numbers lose digits · label: 16 → 8 SWITCHES}
Store each number with half the switches and the model takes about half the bytes, which means every token has half as much to pour from memory, so it writes close to twice as fast.
```

**The cheap imitation.** Fragment stacks, every idea in its own two- or three-word sentence, so the
listener hears a ticking clock. Its twins are the "and" chain with no cause in it (a list dressed
as speech), and the written skeleton with short words swapped in, still a heap of nouns.

## 3. One breath, one new idea

**What it is.** A spoken sentence comes out in short bursts, and each burst adds one new thing to
what the listener already holds. Put the given part first (the thing on screen, the word from the
last line) and the new part at the end. A long sentence is fine when each clause adds one step.

**Who does it, and the evidence.**
- [E] Chafe: speech comes in intonation units of about four or five words, under about two
  seconds, and each tends to carry at most one new idea. Reviews call it a strong tendency, not a law.
- [E] Mayer: words arriving with their matching picture beat words and picture in sequence by a
  large margin (d about 1.2), so the new idea should land as its picture moves.
- [P] NPR's radio training reportedly asks for one idea per sentence, the verb early, a number said once.

**Apply it.** Read each line and count the new nouns. Two new things in one breath means a split,
or a clause that hands one to the next breath. Open with the pronoun or the repeated word for what's
already there, and end on the fact.

```
[b40] {the notes on every floor thicken as the chat runs on · label: 32,000 TOKENS}
Those notes grow with every token in the chat, and by thirty-two thousand tokens the model was writing at about half its speed.
```

**The cheap imitation.** Lines broken for looks, one idea each, which reads like a poem and sounds
like a list. Or three new terms crammed into one clause because the sentence "flows", and the
listener catches none of them.

## 4. Real questions, few of them

**What it is.** A question stays open in the viewer's head all film long, but the narrator speaks
one only when they want a real guess. It gets a pause, then the wrong guess the viewer probably
made, then the answer with its reason. Otherwise the picture answers, or the narrator just says
it. About one spoken question a minute is the most.

**Who does it, and the evidence.**
- [E] Our audits: scripts asked 1.3-2.4 questions a minute, most answered by the next sentence,
  often in a word or two. Faraday asks about 0.37 a minute and answers 13 of his 14 himself, so
  answering isn't the problem. The rate is.
- [P] Grant Sanderson reportedly looks for the problem an idea was invented to solve, so the viewer
  feels the need before the definition. [P] Walter Lewin reportedly states a prediction before
  each demonstration.
- Teaching law 10: a guess the viewer has a basis for, then the reveal with the why.

**Apply it.** A real question names objects from this film. If it could open any film, cut it. Give
it `{pause 1.5-2s}` with the picture holding the setup, and say the wrong guess fairly, as the viewer's.

```
[b22] {two laptops, one with a memory shelf twice as long, both pouring through the same door · label: 2x MEMORY}
Double the memory in this laptop, and does the model write any faster? {pause 2s}
[b23] {the long-shelf laptop's counter ticks at exactly the old rate}
Most people would say yes, but the model already fitted, and the door it pours through didn't get any wider.
```

**The cheap imitation.** A question at the top of every section that could open any film, answered
by the next line before anyone could think. It sounds like a quiz host talking to himself, and at
two a minute it becomes the film's pulse.

## 5. Name in the flow

**What it is.** Show the thing working, say what it does, then give its name inside a sentence that
is doing other work, while the word card on screen does the stamping. From then on, that one name
every time, across the channel.

**Who does it, and the evidence.**
- Teaching law 2 and its definition protocol: concept before name, one plain mechanism sentence,
  then the name, then the same word every time.
- [E] Our audits: 4-12 naming stamps per film, sentences whose only job is to announce a term.
- [E] Mayer's redundancy finding: the spoken sentence repeated on screen doesn't help and can
  hurt, so the card carries a label and the voice carries the sentence.
- [P] Feynman reportedly refused to use a word without saying what the thing does.

**Apply it.** Put the name in apposition inside the working sentence, where the term first does
work, never earlier "for later". A term an earlier film taught keeps that film's word and gets a
one-line refresher from the knowledge map, never a second stamp.

```
[b39] {crates stream through the door from the memory towers to the calculators · label: BANDWIDTH}
For every token, each number is copied across the wires to the calculators, and how many bytes those wires deliver a second, the bandwidth, sets how fast the answer comes out.
```

**The cheap imitation.** A sentence whose only content is the name, in the voice of a museum
placard, repeated until the viewer can predict it. Or the synonym, a new word each section so the
prose sounds varied, and the viewer thinks it's a new thing.

## 6. Land in a full sentence

**What it is.** A section ends on its whole point, said once and plainly, as a complete sentence
with its because, over the finished picture (teaching law 9). Then the open question that the next
section picks up. The point is said, not built to be quoted.

**Who does it, and the evidence.**
- [P] Ira Glass: a story alternates the anecdote (things happening) with the moment of reflection,
  where the teller says plainly why we're hearing it.
- [P] Parker and Stone: beats join with "therefore" or "but", never "and then", so a section's last
  line carries its cause into the next.
- [E] Our audits: a parallel two-beat closer every 20-30 seconds, two short sentences with one frame
  and one word swapped. Our own "end on one plain sentence" rule turned into that zinger.

**Apply it.** Write the closer as one sentence a viewer could repeat to a friend with nothing else to
go on, keeping its because. Read only the closers in order: they should tell the film. The card
over it is a label or the key number, never the sentence.

```
[b88] {the warehouse wall: a ROOM dial full, a SPEED needle low}
The memory does two separate jobs, because how much it holds decides which models can run at all, while how fast it pours decides how quickly they write.
```

**The cheap imitation.** The symmetrical two-beat line built for a quote card, or a reflection that
names no content, a closing sentence about how much something matters that never says what changed.

## 7. Surprise is an expectation, then a fact

**What it is.** Say what a smart viewer would expect, in the voice and the picture, then show the
number or event that breaks it. The gap is the surprise. The narrator never announces it or tells
the viewer how to feel.

**Who does it, and the evidence.**
- [E] Muller: explainers that first state the common wrong idea and then break it teach more than
  clear correct ones, which viewers rate highly and learn little from.
- [P] Johnny Harris reportedly says on camera what he expected and what he found. [P] Mark Rober
  reportedly builds his middles from small failures, a try that goes wrong in front of you.
- [O] Cut the label and the fact still lands, so the label was empty. Cut the expectation and the
  fact falls flat, so the expectation was doing the work.

**Apply it.** One line for the guess, said fairly, then the fact with its number: big fact, small
words, and the picture holds a beat. Two or three a film, at the turns of the problem ladder. The
narrator claims a surprise of their own only for something we really ran or measured.

```
[b89] {the hall of calculators while one person's answer is written, one lamp in twenty lit · label: 1 IN 20 BUSY}
You'd think a chip this expensive works flat out while it writes your answer, but at any moment about one calculator in twenty has something to do, and the rest are waiting for numbers.
```

**The cheap imitation.** A label promising that something strange is coming, with no expectation set
before it, or an adverb that tells the viewer the next fact is surprising and so takes the surprise away.

## 8. Stance with a reason

**What it is.** The narrator has a view about the material and says why: the clever part, the weak
part, the part people should know. One per section, with content behind it. A reaction is narrated
only where the narrator really found something, in our own run or measurement.

**Who does it, and the evidence.**
- [E] Biber: "think", "find" and other private verbs mark the involved register of real talk.
- [P] Feynman reportedly said "I don't know" when it was true, and was openly delighted by the parts
  he found beautiful, which is stance with something behind it.
- The owner's rule: no invented experiences. The narrator never claims a place visited or a feeling
  that didn't happen.

**Apply it.** Write the stance as a claim about the material, with the reason in the same sentence or
the next. Where sources disagree, take the better-supported side and say why.

```
[b26] {the folded strip opens on the next words in the book, a lie from a character's mouth · label: WHAT CAME NEXT}
This is the part of training I'd want everyone to know, because the target is whatever came next in the book, so when a character lies, the model is scored on learning the lie.
```

**The cheap imitation.** Sincerity words that promise candour with no claim after them, a both-sides
paragraph with no view, and reactions to things the narrator never met.

## 9. Concede once, with a source

**What it is.** When a fact is uncertain or a claim sounds wrong, say so once, in the passage where
it matters, and name whose number it is. Everywhere else, state the fact plainly.

**Who does it, and the evidence.**
- CLAUDE.md rule 6 and narration rule 14: honest and sourced, the hedge sized to the evidence.
- [E] Our audits: one draft carried nine disclaimer sentences, a hedge after almost every
  claim, until the viewer stopped hearing any of them.
- [O] A concession that names its source is among the most human sentences a script can hold, and a
  vague hedge is the cheapest to fake.

**Apply it.** One hedge per passage, naming the study, team or record and what exactly is in doubt,
and tie it to a picture so the doubt has a place on screen.

```
[b47] {a contract card drifts between two cities on the map, its date smudged · label: 1954}
Zastava bought its licence from Fiat in nineteen fifty-four, and that's as exact as anyone can be, because the company's own records and the historians who studied them disagree about the day and even the city.
```

**The cheap imitation.** A soft disclaimer after every claim, never naming who is unsure or about
what. It reads as legal cover, and it makes the solid claims sound shaky too.

## 10. Say the obvious objection in the viewer's voice, and answer it

**What it is.** Where a real viewer would push back, the narrator says the objection for them, in
their words, and answers it at once. One to three per film, only where the confusion is real.

**Who does it, and the evidence.**
- Teaching law 11: name the wrong idea out loud, break it on screen, then build the right one.
- [P] Derek Muller reportedly opens videos with real people giving the wrong answer, so the
  misconception has a voice and a stake.
- [O] The best source is a fresh reviewer's confused comment, not imagination.

**Apply it.** Phrase it the way the viewer would, with "but" and the film's own nouns, and answer with
something they can see, ideally something we ran. A character in the pixel world can voice the
wrong idea, which saves the narrator from arguing with himself.

```
[b70] {the sealed envelope of test text beside the open shelf of fifty-one novels}
But if the model only ever learned from these books, how is it doing anything more than reciting them? {pause 1.5s}
[b71] {a search light sweeps the shelf and comes back with a four-word scrap · label: LONGEST MATCH: 4 WORDS}
We searched all fifty-one books for its sentences, and the longest run it shares with any of them is four words.
```

**The cheap imitation.** The narrator announcing what you're probably thinking, followed by a thought
nobody had, or fake intimacy that claims to read the viewer's mind.

## 11. Markers where their move happens

**What it is.** A discourse marker signals the speaker's next move, so it goes only where that move
happens. "So" means a result follows. "But" means the setup is about to fail. "Now" means the frame
or scene changes. "Well" means the simple answer isn't the right one. "Okay" is a checkpoint after
a hard step.

**Who does it, and the evidence.**
- [E] Schiffrin (1987), and Fox Tree and Schrock on "oh" and "well": markers carry structure, and
  listeners use them to predict what comes next.
- [E] Language models writing dialogue misplace markers compared with real phone conversations
  ([ai-tendencies](research/ai-tendencies.md) §7, W8). Our audits: 5-9% of sentences open with "So".

**Apply it.** Delete the marker and reread. If the link is still clear, it was decoration. If the beat
now seems unrelated, it was carrying a real link and stays. No marker twice in a row, and about one
per three or four sentences at most.

```
[b49] {a tollbooth counter on the door, its needle stopping well short of the number painted on the box}
Well, the number on the box is a best case, and in real use the memory delivered less than half of it.
```

**The cheap imitation.** "So" opening every third line, "now" with no change of scene, a correction
marker with no wrong idea before it. The words sound conversational and the logic is still "and then".

## 12. Different every time

**What it is.** No two sections are built the same way, and no opener, closer, metaphor or example is
reused within a film or carried over from the last one. The only deliberate repeat is the knowledge
map's refresher, which uses an earlier film's words and picture on purpose.

**Who does it, and the evidence.**
- [E] Russell et al.: "lack of originality" was one of the main cues expert readers named.
- [E] Our audits: the same five moves (short line, question, short answer, naming stamp, two-beat
  closer) every 20-30 seconds, across six films.
- [E] Telling models not to repeat didn't reduce sameness in a 10-model study, while asking for
  several candidates and picking from the unlikely end raised variety (a preprint, §7 W5). [O]
  Variety imposed from outside works better than variety asked for (§7 W6).

**Apply it.** Keep a register in `narration/outline.md` and check each new opener, closer and metaphor
against it. Draw each section's shape from a list (an action in the world, a number, a viewer's wrong
guess, an objection, a failed try, two cases compared). For hooks, metaphors and closers, write five
candidates and take the least expected one that the ledger still supports.

```
openers:   b1 an action (the laptop goes see-through) · b24 a number (13x) · b51 a viewer's wrong guess
closers:   b23 a cause in one sentence · b50 a cost said plainly · b80 the viewer's own case
metaphors: warehouse door (earlier film, canonical, refresher) · printing press (new) · no third
```

**The cheap imitation.** Variety by synonym. The words change from section to section and the skeleton
stays the same, so the listener hears the pattern before the content.

## Speech rhythm in numbers (rule 2, reported by `tells.py`)

- **Halliday.** Written English runs at about 40% content words or more, and speech lower. Speech
  makes up for it with intricacy, clauses joined by "and", "so", "which" and "because". A spoken
  sentence can be long, provided it grows at the end.
- **Chafe.** A breath unit is about four or five words, under about two seconds, with one new idea.
  A 20-word sentence is four or five of them, which a listener follows when each adds one step.
- **Biber.** Conversation and lecture sit at the involved end of the scale: "you", "I think",
  contractions, causal links. Good explainers keep that glue around precise technical nouns.

Faraday's *Chemical History of a Candle*, a transcript of a great teacher talking to children, is
our human reference. Machine-written scripts from past films are a comparison, not a model (their numbers are in `channels/<id>/audits/human-voice.md`).

| | Mean sentence (words) | 16+ words | 3 words or fewer | Spoken questions a minute |
|---|---|---|---|---|
| Faraday, *Candle* | 26 | 74% | 2% | 0.37 |
| Audited machine-made scripts | 8-12 | | 1-16% | 0.7-2.4 |
| **Our target** | **12-16** | **one in six (17%) or more** | **5% or fewer** | **1 or fewer** |

**Why the target sits between them.** Faraday spoke to a hall in the register of the 1860s, with
demonstrations on the bench. Our viewer has a picture changing every few seconds and a voice at about
150 words a minute, and a beat is 15-30 words, so his 26-word mean would bury the picture [O]. Our
scripts went the other way, under ten words, and that's the metronome viewers hear as a machine. The
target keeps his habit of joining ideas with their reasons, and keeps the short sentence for the
moment something lands.

**What the scanner flags.** ERROR: a mean under 9.5 words, more than 10% of sentences at three words
or fewer, four short sentences (five words or fewer) in a row, over 1.5 spoken questions a minute,
over one self-answered question a minute. WARN: a mean under 11, more than 5% very short, under 12%
long, a run of three short sentences, over one question a minute, over 0.6 self-answered a minute.

## Exemplars

Written for this file in the target voice, on the kinds of topic our channels cover. As a set they
pass `tells.py` with no ERROR or WARN (mean sentence 17.1 words, no fragments, one question). Read
them for the rhythm, then put them away, because an exemplar copied into a script becomes a template
(rule 12, §7 W3). The facts are illustrative: check each against a ledger before using it.

**Memory that has to keep copying itself.**
> Every bit in your laptop's memory is a tiny electric charge sitting in a cell. The charge leaks away
> on its own. The makers only promise that it lasts sixty-four milliseconds, so the chip goes along
> every row of cells, reads it and writes the same values back. It never stops while the power is on.
> Your memory spends part of its working life copying itself just to stay where it is.

Why it works: material first (the 64 ms promise), the longest sentence carries the mechanism, and the
close is dry understatement drawn from the process, with no label telling the viewer it's odd.

**The switch that never learned anything.**
> In nineteen seventy-one Intel sold a processor with about two thousand three hundred transistors on
> it. Each one was a switch that a small voltage turns on or off. The biggest chips today carry tens of
> billions. You'd expect the switch to have learned new tricks on the way, but it does the same single
> job it did then. Everything a phone does comes from wiring more of them together and flipping them faster.

Why it works: the expectation is said fairly and broken in the same sentence (rule 7), numbers are
written as spoken, and the close is the full point, not a pair of matched halves.

**How the dials learn.**
> After every guess the model gets a score for how surprised it was by the word that really came next,
> the loss. Training has one aim, which is to push that number down. Backpropagation works out, for
> every dial at once, which way a turn would move the loss and by how much. Then the optimizer turns
> each dial a hair in the helpful direction. Nobody ever tells a dial what it's for, and after billions
> of these small turns the dials hold what the text taught them.

Why it works: two names arrive inside working sentences, each after what it does (rule 5), every
clause adds one step in order, and the channel's words (dial, loss) come from the knowledge map.

**A cheap car's weak point.**
> For three thousand nine hundred and ninety dollars, an American in nineteen eighty-five got a small
> hatchback with front-wheel drive, power brakes and a wiper on the back window. It was built in
> Kragujevac, in works that started out casting cannon in eighteen fifty-three. The price was why anyone
> looked at it, and it was also the weak point. A car that cheap only works while the parts bought
> abroad can be paid for, and the factory was already short of the foreign money to pay.

Why it works: details a buyer would notice, a place with a past, and a stance with its reason (rule
8). The turn rides on "and it was also", not on a contrast formula.

**Why writing is slow.**
> When the model writes your answer, each new token needs every one of its numbers. So for every word,
> the chip copies the whole model out of memory and across to its calculators. The sums themselves are
> quick. The time goes on the copying, which is why a chip with a faster path to its memory writes
> faster even when its calculators are no better.

Why it works: given before new in every sentence (rule 3), the one "So" is a real result, and the
short sentence clears the wrong suspect before the long one names the real one.

**The letter it can't see.**
> Ask many chatbots how many times the letter r appears in strawberry, and for a long time they got it
> wrong. Why would something that can write an essay miss a letter? {pause 1.5s} Most people guess it
> can't count, but the trouble starts earlier. The model never sees letters at all. Your word arrives
> as a few tokens, chunks of text that each stand for one number, and the r's are buried inside chunks
> it has no way to look into.

Why it works: one real question, with a pause and the wrong guess named (rule 4), and the answer is
the mechanism, with "tokens" named inside the sentence that explains them.

**Who the model learns to please.**
> To teach a model to answer well, people were shown two of its answers to the same question and asked
> which was better. A second model learned to predict what they would pick, and it can grade the first
> one millions of times, far more often than any team of people could. The catch, which OpenAI's own
> InstructGPT paper points out, is that it learns what those particular raters preferred. A few dozen
> people hired by one company don't speak for everyone.

Why it works: the concession comes once, where it matters, and names its source (rule 9), and the
process is told as who does what to what, with no nouns standing in for verbs.
