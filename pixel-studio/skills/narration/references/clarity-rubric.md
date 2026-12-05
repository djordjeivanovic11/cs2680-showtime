# Clarity rubric and reviewer prompts

## How to run a review

1. Run `scripts/lint_script.py` first and fix every ERROR.
2. Spawn **fresh** subagents. Give each one *only* the inputs listed for it.
   Reviewers A and B are below. The teacher, who scores criteria 21-27, runs
   the teaching skill's
   [explanation-review.md](../../teaching/references/explanation-review.md). The 10-year-old (who scores criteria 16-20)
   and the YouTube viewer are in the pixel-film
   [review-panel.md](../../pixel-film/references/review-panel.md); add the
   neutrality reviewer there for political or contested topics.
3. Each reviewer does its teach-back or fact check **before** it scores.
   Writing your own explanation first makes jargon-padded explanations easier
   to spot (Cruz & Lombrozo 2025).
4. Combine the results into `narration/review.md`. Revise the script, then
   re-run steps 1–3. Stop after 3 rounds at most.

## Reviewer A: the naive viewer

**Input:** the spoken script only. Strip `{…}` and `[bN]`, and include no
research or outline. Also include the writer's 5 comprehension questions, kept
in a separate file so they aren't mixed into the script.

> You are reviewing a narration script for a YouTube documentary. You know only
> what the script tells you. Do not use outside knowledge, even if you have it.
>
> 1. **Teach-back.** Explain the main mechanism or story in numbered steps,
>    using only what the script says. After each step, write `[SCRIPT]` if the
>    script stated it, or `[GAP]` if you had to fill it in yourself.
> 1b. **Without the metaphor.** For every term the script teaches, write in one
>    sentence what it is and what it does, using none of the script's metaphor
>    words. If you can only repeat the comparison ("it's the printing press"),
>    write `METAPHOR-ONLY`.
> 2. **Context audit.** List every person, place, organization, term, acronym,
>    number and date. For each one, say whether you knew what it was and why it
>    mattered *at the moment it first appeared*. Answer `ok`, `late` or
>    `never`.
> 3. **Comprehension.** Answer the 5 questions using only the script. Quote the
>    line that answers each one, or say "not answered".
> 4. **Attention.** Mark every spot where a curious 10-year-old would get
>    bored, lost or tempted to click away, and explain why in one line.
> 5. **Ear test.** List any sentence that is hard to say aloud or to follow on
>    one hearing.
>
> Be blunt. A confusing script that you call "clear" is a failed review.

## Reviewer B: accuracy

**Input:** the spoken script plus `research/ledger.md`.

> For every factual sentence in the script:
> - Find its ledger entry, or flag it as `UNSOURCED`.
> - Flag any `OVERSTATED` claims, where the script is more certain or more
>   dramatic than the source.
> - Flag any `FALSE SIMPLIFICATION`, where the plain version is no longer true.
>   Suggest a plain version that stays true.
>
> Also flag:
> - quotes that are not verbatim from a source;
> - allegations stated as facts;
> - any reconstruction that isn't framed as one.

## Rubric

Score each criterion 0 (fails), 1 (partly) or 2 (fully).
- Criteria 1-15 are about clarity and accuracy.
- Criteria 16-20 are the [house quality bar](../../pixel-film/references/showtime-standard.md)
  (fun, hook, numbers as pictures, recognition), scored by the 10-year-old.
- Criteria 21-27 are teaching, scored by the teacher with the teaching skill's
  [explanation-review.md](../../teaching/references/explanation-review.md).
- Criteria 28-30 are the human voice, scored by the ear reviewer with the
  human-voice skill's [ear-review.md](../../human-voice/references/ear-review.md).

**The script passes when:**
- criteria 1-20 total at least 30 of 40, with no 0 on criteria 1-4 or 16-18,
  **and**
- criteria 21-27 total at least 11 of 14, with no 0 on 21-25, **and**
- criteria 28-30 total at least 5 of 6, with no 0 on any of them, **and**
- at least 4 of the 5 comprehension questions are answered correctly from
  the script.

| # | Criterion | Test |
|---|---|---|
| 1 | **Context before content** | In Reviewer A's context audit, all items are `ok`. One `late` scores 1, and any `never` scores 0. |
| 2 | **Complete causal chain** | The teach-back has no `[GAP]` steps (scores 2). One gap scores 1, and two or more score 0. |
| 3 | **Parts before process** | The key components are named and shown before the explanation that uses them. |
| 4 | **Everyday words** | Every technical term is needed and explained in place. There's roughly one new term per minute at most, three acronyms or fewer in the film, and none of them unexplained. |
| 5 | **Ear-friendly sentences** | One new idea per clause, a maximum of 25 words, a mean of 12-16 with a real spread (no runs of fragments; the linter's `voice:` rhythm lines clear), and no dashes, semicolons, colons or parentheses. Each sentence passes Reviewer A's ear test. |
| 6 | **Concrete over abstract** | Every abstract claim gets an image, example or familiar comparison within 2 sentences. |
| 7 | **Analogy quality** | Each analogy has a familiar source, an explicit mapping, says where it breaks, and is followed by the real thing in literal words. Score 2 if there are no analogies and none were needed. |
| 8 | **Misconception handled** | At least one common wrong belief is stated, tested and corrected. |
| 9 | **Signposting** | The central question is posed by 0:30. The viewer always knows where we are, and act breaks have a one-sentence recap. |
| 10 | **Coherence** | No seductive details: every fact serves the central question. |
| 11 | **Numbers for the ear** | Numbers are rounded, one per sentence, compared to something familiar, and written the way they're spoken. |
| 12 | **Conversational, not chummy** | Uses "you"/"we," contractions and real questions, with no hype adjectives or false enthusiasm. |
| 13 | **Picture sync** | Each beat points at or adds to its visual `{…}` instead of captioning it. New names and terms are flagged for an on-screen label. |
| 14 | **AI-tell density** | `tells.py` (human-voice skill) and the linter's lexical lists. No ERROR and every WARN fixed or justified scores 2; WARNs left unjustified score 1; any ERROR scores 0. |
| 15 | **Teach-back and comprehension** | Comprehension questions answered correctly from the script: 5/5 scores 2, 4/5 scores 1, and 3 or fewer score 0. |
| 16 | **Hook in 30 s** | The topic is named in the first sentence (the first 5 s) and the question is asked by 0:30. The 10-year-old can say what the video is about and what it will answer after 30 s. Both scores 2; the topic named but the question late or fuzzy scores 1; the topic missing from the first sentence scores 0. |
| 17 | **Spoken-number load** | Few numbers are spoken, never two in a row or stacked in one beat, said round, and none is needed to follow the story. At most one spoken number per beat scores 2; one stacked pair or a number the story leans on scores 1; a list of figures or years read aloud, or the 10-year-old lost in numbers, scores 0. |
| 18 | **Fun log** | The 10-year-old's fun log (one mark per 15-20 s) has no `BORED` stretch over 20 s and names at least 3 moments worth telling a friend. One `BORED` stretch over 20 s, or fewer than 3 such moments, scores 1; two or more `BORED` stretches over 20 s, or none worth telling, scores 0. |
| 19 | **Recognizable people and places** | Every person and place the story leans on is named and drawable as itself (a likeness, a real landmark), and visual notes ask for them instead of generic stand-ins. One generic stand-in where a recognizable one belongs scores 1; anonymous figures or metaphors throughout score 0. |
| 20 | **Picture-first numbers** | Every important number has a picture planned in its `{…}` visual note (a crowd, a row, a size comparison), with the exact figure on screen if needed. One important number with no picture scores 1; numbers carried mainly by the voice score 0. |
| 21 | **Every metaphor concretized** | In the teach-back without the metaphor (Reviewer A 1b and the teacher), every term is defined in literal words, shown working before it is named, and named the moment its meaning lands. One `METAPHOR-ONLY` or named-only minor term scores 1; any core term scores 0. |
| 22 | **Payoffs immediate** | No IOU phrase ("hold on to that", "remember this, it matters later", "it comes back"). Every question opened is answered within its section, except the central question, which keeps paying smaller answers along the way. One question left open too long scores 1; any IOU scores 0. |
| 23 | **Sections end on the full point** | Every explanation unit ends on a pause and a plain landing sentence, and each act on its point; the landing sentences, read in order, form the film's causal chain. Each key idea gets one rephrase at most, with no echoes. One unit without a landing, or one echo, scores 1; two or more score 0. |
| 24 | **Visuals guided by voice** | Every element in a visual note is named by the narration as it appears, one new element per clause, one number read per beat, charts read aloud. One unguided picture scores 1; two or more, or a finished diagram revealed at once, score 0. |
| 25 | **Continuity with the knowledge map** | Concepts in `channels/<id>/knowledge.md` get the map's one-line refresher and picture, never a re-teach from zero; nothing is assumed that no film taught; homonyms get a contrast clause. One slip scores 1; two or more, or a core concept assumed without teaching, score 0. A channel's first film scores 2 if it assumes nothing. |
| 26 | **Examples compared** | Every NEW concept has two cases on different surfaces, the narration says what they share and what differs, the rule comes after the contrast, and there's a near-miss (teacher T11). One concept with one case or no comparison scores 1; two or more score 0. |
| 27 | **Precise words, room to think** | No vagueness words (the linter's warnings cleared or justified); each unit opens with its question and a map; one step per section is left to the viewer and given back with its reason; no gap in a new concept (teacher T12). |
| 28 | **Sounds like a person** | Scored by the ear reviewer: at most one machine mark per three minutes, none in the first 60 s, and no `tells.py` ERROR scores 2; one mark per minute or less, or one in the first 60 s, scores 1; more, any cluster, or a `tells.py` ERROR scores 0. |
| 29 | **One telling** | The spine the ear reviewer heard matches the outline's, every section's question follows from the one before, and no two sections share a shape. The spine matches but one section restarts or two share a shape: 1. The spine differs, or the film reads as segments: 0. |
| 30 | **Voice and picture as a pair** | The voice never describes the picture, every beat adds what the picture can't show, each section has a gap where the picture carries it, and no on-screen text repeats the spoken sentence. One captioning line or unguided picture per act: 1. Captioning throughout: 0. |

## Story checks

These are not scored, but every item must be true before the script ships:

- [ ] The hook delivers the title's promise, or visibly starts to, within 30
      seconds.
- [ ] Every beat-to-beat connector is BUT or THEREFORE. No "and then" remains.
- [ ] There's a re-hook about every 2–3 minutes.
- [ ] Minutes 1–6 hold the strongest, simplest material.
- [ ] The ending answers the central question with an insight, returns to the
      bookend, and stops.
- [ ] The structure and hook type differ from the last 3 films on this channel.
- [ ] The length is within ±5% of the word budget.
