# Explanation review: the teacher lens

This review audits whether a film *teaches*: whether every idea lands in literal terms, pays
off at once, is guided by the voice, and fits what the channel has already taught. It runs at
the script, shot-list, animatic and screening gates, like the review panel
([review-panel.md](../../pixel-film/references/review-panel.md)). The laws behind each question
are in [SKILL.md](../SKILL.md).

Run it in a fresh context. Give the reviewer only the inputs listed for the gate, never your
outline, notes or intentions. The reviewer judges what a viewer would understand, not what you
meant. To stay within the owner's cap of about 5 agents, follow the folding rule in
review-panel.md. The teach-back without the metaphor (step 1 below) also runs inside the
narration skill's naive viewer, who sees only the spoken text.

## Prompt: script gate

Inputs:
- the script with its `{visual notes}` and `[bN]` beats (`lint_script.py <script> --beats`, or `script.md` minus the `## Outline`);
- `channels/<id>/knowledge.md`;
- `narration/questions.md` (the comprehension questions).

> You are a teacher reviewing a narrated explainer film for 18-20-year-olds before it is
> animated. The viewer hears it once and can't rewind. Use only the script and the channel's
> knowledge map. Do not use your own knowledge to fill gaps.
>
> 1. **Teach-back without the metaphor.** List every term the film teaches. For each one, write
>    in one sentence what it is and what it does, using none of the script's metaphor nouns
>    (press, door, notes, dial, tower…). Mark it `LITERAL` if the script gave you the words.
>    Mark it `METAPHOR-ONLY` if you can only repeat the comparison. Mark it `NAMED-ONLY` if
>    the script named it without saying what it does. Quote the beat.
> 2. **Order.** For each term: was it shown working, then explained, then named? Flag every
>    term used before its meaning, and every new term spoken before its card or label.
> 3. **IOUs and payoffs.** List every question the script opens and the beat that answers it.
>    Flag every IOU ("hold on to", "remember this, it matters later", "keep that", "comes back",
>    "we'll get to") and every question left open for more than about 90 s with no partial
>    answer, except the central question. Flag every term named before the beat that first
>    needs it (a name planted "for later" is an IOU without the words).
> 4. **Landing.** For each explanation unit, quote the sentence that states its full point. If
>    there is none, write `NO LANDING`. Is there a `{pause}` after the line that clicks, with
>    the result on screen in the visual note? Then read only the landing sentences in order.
>    Do they form a chain of causes? Name any missing step.
> 5. **Repetition.** For each key idea, count statements, rephrases and summaries. Flag
>    every `ECHO` (the same point in the same form within a few beats) and every fourth
>    appearance that isn't a callback in a later act.
> 6. **Voice and picture.** For each beat, is everything in the visual note named by the
>    narration as it appears? Flag elements the voice never names, beats that show more than
>    one new element per clause, finished diagrams revealed at once, more than one number read
>    in a beat, and charts whose axes are never read. Flag every line that describes what the
>    picture already shows instead of adding the because (`NARRATES PIXELS`), and every visual
>    note that brings an object in on or after the word that names it (`VOICE AHEAD`).
> 7. **Load and links.** Flag beats with two new ideas, vague verbs standing in for an
>    operation ("processes", "handles", "reshapes", "pulls from"), vagueness words ("basically",
>    "sort of", "stuff", "obviously", "not necessarily"), fragments that drop the because,
>    ratios the ear can't hold, and caveats that arrive before the idea lands. Does each unit
>    open with its question and a map of its steps?
> 8. **Misconception and guesses.** Is a wrong belief named, broken on screen and replaced?
>    Does each guess box ask about something new, and is it answered within seconds with the
>    *why*?
> 9. **Examples.** For each NEW concept, list its cases. Is there a second case with the same
>    structure and a different surface? Does the narration say what the two share and what
>    differs, with both on screen? Does the rule come after the contrast? Is there a near-miss
>    and a far case from the viewer's own life? Mark `ONE CASE`, `LOOK-ALIKE`, `NO COMPARISON`
>    or `RULE FIRST` where they apply.
> 10. **Room to think.** For each section, what is left to the viewer to work out? Flag a
>    section where every obvious next step is spelled out (`OVER-EXPLAINED`), one that leaves
>    two things, and any definition or step of a NEW concept left unsaid (`GAP`). Is each
>    question given a pause and then answered with its reason?
> 11. **Continuity** (against knowledge.md). For every concept the map already has:
>    - is it refreshed in one line in the map's words and picture, or re-taught (more than two
>      beats), or used bare?
>    - is the picture the canonical one?
>    - does a word the map uses for something else get a contrast clause?
>
>    Flag every term the script treats as known that no film taught. If the film builds on
>    another, is there a one- or two-sentence bridge in the first minute, after the hook?
> 12. **Comprehension.** Answer the questions in `questions.md` from the script alone, quoting
>     the line, or write "not answered".
> 13. **Score** criteria T1-T12 below, then give the five changes that would most improve
>     what a viewer understands, each with its beat and a rewrite.
>
> Be blunt. "It's clear" is not a finding. A term you can only explain with the film's
> metaphor is a failed beat, however vivid the metaphor.

## Prompt: shot-list gate

Inputs: `shots.md`, the script with visual notes, `knowledge.md`.

> For each explanation beat, check:
> - Does the picture build one element per spoken clause, on the cue word that names it?
> - Is there one accent cue at a time, on the named thing?
> - Is every element named by the voice, or dim and still?
> - Is the result held through each landing pause?
> - Does each element enter before the word that names it and stop moving by the word, with
>   no other motion starting at the key word?
> - Is case B built beside case A, with the shared part lit on "same"?
>
> Then check:
> - Does each central metaphor have a fade shot (metaphor → plain diagram → card)?
> - Do concepts from earlier films use the canonical picture in knowledge.md?
>
> Flag every shot where one sentence of narration can't walk the eye through the picture, and
> say what to remove.

## Prompt: animatic and final screening

Inputs: the animatic or MP4 (or `out/animatic/beats.md` with keyframes), the narration and
`knowledge.md`.

> Watch each explanation beat with the sound on.
> 1. At each naming moment, is your eye on the named thing within half a second? Was it
>    already there when the word came, or did the voice get ahead of it? Is anything moving or
>    lit that the voice hasn't reached yet?
> 2. Do you get time to see the result before the next idea starts?
> 3. Repeat step 1 of the script prompt from what you saw and heard. Which terms can you
>    explain without the metaphor?
> 4. Does each section end on a sentence you could repeat to a friend?
> 5. Verdict: PASS, or the blocking problems with timestamps and fixes.

## Scoring

Score each criterion 0 (fails), 1 (partly) or 2 (fully). These are the narration rubric's
criteria 21-27 split finer; the mapping is in brackets.

| # | Criterion | 2 | 1 | 0 |
|---|---|---|---|---|
| T1 | **Mechanism stated** [21] | Every term `LITERAL` | One `METAPHOR-ONLY` or `NAMED-ONLY` on a minor term | Any on a core term |
| T2 | **Order** [21] | Every term shown, said, then named | One term named before its meaning | Two or more |
| T3 | **Payoffs now** [22] | No IOUs; every question answered within its section | One question open too long | Any IOU |
| T4 | **Landing** [23] | Every unit has a landing sentence and a pause on the result, and the landings chain | One unit without | Two or more, or the chain has a gap |
| T5 | **No echoes** [23] | One statement, one rephrase, one summary per key idea | One echo | Two or more |
| T6 | **Voice guides the eye** [24] | Every element named as it appears, one cue at a time | One unguided picture | Two or more, or a finished diagram dumped |
| T7 | **Load and links** | One new idea per beat, operations named, because kept | One overloaded beat or vague verb | Repeated |
| T8 | **Misconception and guesses** | A wrong belief broken on screen; guesses go to new ideas, answered with why | Stated but not shown, or one guess on known material | None, where the topic has an obvious one |
| T9 | **Continuity** [25] | Refreshers in the map's words and picture; no re-teach; no untaught assumption; homonyms flagged | One re-teach, picture swap or unflagged homonym | Two or more, or a core concept assumed untaught |
| T10 | **Comprehension** | All questions answered from the script | One missed | Two or more |
| T11 | **Examples and contrast** [26] | Every NEW concept: two cases on different surfaces, compared out loud, rule after, a near-miss | One NEW concept with one case, look-alike cases or no comparison | Two or more |
| T12 | **Precise words, room to think** [27] | No vagueness words; units open with a question and a map; one step per section left to the viewer and given back with the why; no gap in a new concept | A few vagueness words, or one over-explained or gapped section | Repeated |

**Pass:** 18/24 or more, with no 0 on T1, T3, T6 or T9, and every core term `LITERAL`.

**For the narration rubric:** criterion 21 is the lower of T1 and T2, 22 is T3, 23 is the lower
of T4 and T5, 24 is T6, 25 is T9, 26 is T11 and 27 is T12. The rubric needs 11/14 on 21-27 with
no 0 on 21-25.

**Blocking at a gate:**
- a core term described only in metaphor, or only named;
- any IOU;
- an explanation unit with no landing;
- a picture the voice doesn't guide (confirmed on frames at the animatic);
- a re-teach from zero, or an untaught assumption, against `knowledge.md`.

Write the results to `narration/review.md` at the script gate, and to `review/<gate>/teacher.md`
after that.

## The audit's patterns, as a checklist

These are what our first four films got wrong. Each points to its rewrite in
[examples.md](examples.md).

- [ ] **(a) Metaphor or name with no mechanism.** "How fast it pours is its bandwidth." "Picture each number as a dial" with no word on what a dial does. Prefill "processes the prompt".
- [ ] **(b) Deferred payoff.** "Remember that. It matters later." "Keep that clue." "Hold that guess." "Hold on to prefill. It comes back." A COMES BACK LATER prop.
- [ ] **(c) Repetition with no new angle.** The same rule three times; last film's test replayed as new.
- [ ] **(d) Point never landed.** The section ends on a caveat, a ratio or a tease; the film's verdict gets one clipped line.
- [ ] **(e) Picture the narration can't guide.** Two models and 336 lamps under one sentence; chart axes never read; provenance in the main frame.
- [ ] **(f) Continuity.** Re-taught from zero; a new picture for an old concept; an old word with a new meaning, unflagged; a term assumed that no film taught; last film's vocabulary unused where it would pay off.
- [ ] Definition after use ("one game", "heads", "megawatts", "scheduler").
- [ ] Two new ideas in one beat.
- [ ] Vague verbs where an operation belongs.
- [ ] Fragments that drop the because ("Look back. Reshape.").
- [ ] Ratios and ranges the ear can't hold.
- [ ] Caveats before the idea lands.
- [ ] Guess boxes for things the viewer already knows.
- [ ] Evidence shown away from the point it proves.
- [ ] A key concept taught from one case, or two cases with no comparison said.
- [ ] A line that narrates the pixels instead of adding the because.
- [ ] An object that arrives on or after its word; a sentence that ends over moving picture.
- [ ] Vagueness words ("basically", "kind of", "of course", "not quite").
- [ ] Every next step spelled out, or a gap in a new concept.
