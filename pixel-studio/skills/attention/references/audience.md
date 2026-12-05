# Know the viewer, and give them all the context

The brief behind this skill: "You don't want to lose them … understanding your audience and understanding how
to simply give all of the context." Losing a viewer to confusion and losing them to boredom are
the same failure: attention can't find anything to engage with [D 2012 N35✓]. This page is the
method. The narration skill's [25 rules](../../narration/SKILL.md) put it into words, and
[plain-spoken-style.md](../../narration/references/plain-spoken-style.md) has the
context-introduction template.

## 1. Write the audience card (top of `narration/outline.md`)

| Field | Write |
|---|---|
| Who clicked | One sentence: where they were, on what screen, and why this title caught them |
| What they already know | The 3-5 things you can assume, and nothing else |
| What they wrongly believe | The misconception the film will overturn |
| What they're wondering at 0:05 | The question the title and thumbnail planted |
| What would make them leave | Confusion (where?), boredom (where?), a broken promise (which?) |

Then keep three viewers in mind at once:

- **The curious 10-year-old** (the house quality bar). They know almost nothing and are
  bright. They leave at "wait, what?" and at a held frame.
- **The busy adult on a TV.** Their eyes are on the screen about half the time
  [D 2025 V09✓]. The narration must carry the story, and a sound cue must bring them back
  for each reveal.
- **The expert.** They know the topic and leave at padding or repetition. Guidance that
  helps novices bores experts [D 2003 C32~]. Explain each thing once, clearly, and move on.
  Never explain the same point twice in different words.

## 2. The context ladder

For every idea the film needs, climb in this order:

1. **Why care.** The stakes for a person, said or shown before any detail.
2. **What it is.** A description first, then the name, and the name only if you'll reuse it.
   Give the role before the person ("a 23-year-old engineer named…").
3. **The parts.** Show and name the pieces before running the machine (pre-training).
4. **The process.** One causal step per sentence, every "because" said out loud.
5. **What it means.** The consequence, phrased as the answer to the question you opened.

Skip a rung and the viewer either guesses or leaves. Experts leave if you climb the same rung
twice.

## 3. Given before new, in every sentence

Listeners link each sentence to something they already have, then attach the new part
[D 1974 C30~]. Start each sentence from what is on screen or was just said, and end with the
new thing. A pixel scene can set up the "given" before the narration adds the "new". That is
the main advantage of narration over a drawn world.

## 4. Never more than about 4

Working memory holds about 4 chunks [D 2001 C34~]. Count the new interacting things (names,
parts, numbers, places) in each beat. At 3-4, stop and compress them into one named thing
("call it the pump"), then build on that. `attention_map.py` counts new names per window.

## 5. Make them guess, then show they were wrong

Guessing before the answer improves learning of that content, even when the guess is wrong
(g = 0.54) [D 2024 C36~]. A wrong guess followed by the reveal is when curiosity does the most for
memory [D 2009 C02✓]. Start from the viewer's wrong belief, offer 2-3 drawable options, hold for a
beat, then reveal. Explaining clearly without first refuting the wrong belief leaves viewers
confident and still wrong (Muller, in narration research.md).

## 6. Recap as a question

At act breaks, ask the viewer the answer instead of restating it ("So why did the poles
never rot?"). Retrieval resets attention and re-study doesn't [D 2013 N34✓].

## 7. Check with someone who doesn't know

The curse of knowledge means the writer can't see their own gaps (narration research.md).
The only reliable check is a reader without your context: the naive-viewer subagent, the
comprehension questions and the attention review. Never your own sense that it reads well.

## Beyond films

The same method applies to everything an agent explains: a report to the owner, an
upload description, a brief for a subagent. Start with what they need, give the context
before the detail, say what each thing is before you name it, introduce one new thing at a
time, and end on the answer.
