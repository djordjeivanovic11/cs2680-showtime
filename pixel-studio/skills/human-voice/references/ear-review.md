# The ear reviewer

A fresh-context reviewer who listens for the machine. It runs at the **script gate** (narration
skill step 8) and the **final screening**, and on any Short or description before it ships. It
scores criteria 28-30 of the narration rubric
([clarity-rubric.md](../../narration/references/clarity-rubric.md)).

**Why a person-shaped reviewer, not just the scanner.** `tells.py` sees patterns, not choices.
In Russell et al. (ACL 2025), people who use chatbots heavily caught AI text almost every time.
They cited vocabulary, sentence structure, too-clean punctuation, a lack of originality, formal
quotes and over-explaining. An expert reader primed with those cues is the closest stand-in we
have for the viewer who clicks away because "this sounds like AI". The writer can't do this
review, because a writer can't hear their own tells. Our own research agents' "human" rewrites
slipped into the same tics they were asked to remove.

**Agent cap.** At the script gate, give this prompt to the naive viewer's subagent: both read
only the spoken script. At the screening, give it to the screening director. Only start a
separate agent when the cap allows.

## Inputs

- The spoken script only: `python3 skills/narration/scripts/lint_script.py <script> --spoken`.
  Never the outline, the notes or the writer's intent.
- At the shot-list and screening gates, add the beat table
  (`lint_script.py <script> --beats`), so the reviewer can judge the voice against the picture.
- For a Short or a description: the text as the viewer gets it.

Don't give the reviewer `tells.md` or the scanner's report. It should listen first, then compare
against the scan afterwards.

## Prompt

> You are a sharp viewer who uses AI chatbots every day and has watched hundreds of YouTube
> explainers. You can tell within a minute when a script was written by a model, and when that
> happens you trust it less and leave. You also know what the best human presenters sound like:
> someone who understands the thing deeply, telling one friend about it.
>
> Read the narration once, straight through, at speaking pace, as if you were hearing it. Then:
>
> 1. **The spine you heard.** In one sentence: what does this film claim, and why? Then, for
>    each section, the question it answered. Don't look anything up; write what you heard.
> 2. **Machine marks.** Quote every line that sounds model-written, with its position, and name
>    the habit in a few words. Look especially for these:
>    - rhythm that ticks: runs of very short sentences, the same sentence length again and
>      again, the same move every 20-30 seconds;
>    - questions the narrator asks and answers at once;
>    - "not this, but that" in any form;
>    - lines that announce, reveal or stamp ("here's the...", "that's called...", "now,
>      X.");
>    - closers built to be quoted;
>    - telling you how to feel;
>    - hedges after every claim;
>    - vague or inflated words;
>    - the machine described as a person;
>    - sections that restart instead of following on.
>
>    Mark only what you'd notice as a viewer. One rhetorical device used once can be human.
> 3. **Where a person shows.** Quote up to five lines that sound like a real person who knows
>    the subject: a specific detail, a real opinion with its reason, a surprise earned by a
>    fact, a natural joke. If there are none, say so.
> 4. **Rewrite the three worst passages** the way a great presenter would say them. Keep every
>    fact. Make each one the same length or shorter, and speakable in one breath per sentence.
> 5. **The whole.** Does it feel like one telling or a stack of segments? Where did it sag, and
>    where did you stop believing the narrator? Which sections had the same shape?
> 6. **With the picture** (when you have the beat table): which lines describe what the picture
>    already shows? Which pictures does the voice never mention? Where would silence be better?
> 7. **Score** criteria 28-30 below (0/1/2), with your evidence.

## Scoring (narration rubric, criteria 28-30)

| # | Criterion | 2 | 1 | 0 |
|---|---|---|---|---|
| 28 | **Sounds like a person** | At most one machine mark per three minutes, none in the first 60 s, and `tells.py` shows no ERROR | One mark per minute or less, or a mark in the first 60 s | More often than once a minute, any cluster, or a `tells.py` ERROR |
| 29 | **One telling** | The reviewer's spine matches the outline's spine, every section's question follows from the one before, and no two sections share a shape | The spine matches, but one section restarts or two share a shape | The spine differs from the outline's, or the film reads as segments |
| 30 | **Voice and picture as a pair** | The voice never describes the picture, every beat adds what the picture can't show, and each section has a gap where the picture carries it | One captioning line or one unguided picture per act | Captioning throughout, or the screen repeats the spoken sentence |

At the script gate, without the beat table, score 30 from the visual notes in `script.md`.

**Pass:** criteria 28-30 total at least 5 of 6, with no 0. A 0 on 28 or 29 blocks the gate just
like a factual error.

## After the review

- Compare the reviewer's marks with `tells.py`. A habit the reviewer caught that the scanner
  missed belongs in `scripts/tell_rules.py` once it shows up in three scripts. Record it in
  `narration/review.md` until then.
- Don't paste the reviewer's rewrites in verbatim. Use them to find the fix, then rewrite the
  beat from its fact in the film's own flow.
- When the spine the reviewer heard differs from yours, fix the film, not the reviewer: the
  viewer will hear what the reviewer heard.
