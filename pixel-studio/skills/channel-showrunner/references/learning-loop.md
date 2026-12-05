# Learning loop

The loop should improve the channel without teaching it superstition.

## Inputs

Keep the sources distinct:

| Source | What it can support |
|---|---|
| owner direction | immediate channel preference or constraint, tagged `[OWNER date]` |
| final screening | a production defect and the gate that missed it |
| comments or viewer interviews | hypotheses about confusion, interest or trust; quote and count, do not treat as representative |
| one film's analytics | an observation tied to exact beats and packaging |
| repeated comparable films | a channel learning |
| preregistered platform experiment | a causal packaging result within the tool's limits |
| public research or platform documentation | a prior or policy, not proof about this channel's audience |

Raw authorized analytics stay in the approved local store. Repository memory contains concise
conclusions, dates, sample sizes, comparisons and provenance, not copied API dumps.

## Promotion ladder

1. **Observation:** one artifact, one comment cluster, one film, or an uncontrolled comparison.
   Record the fact and at least two plausible explanations. It changes no general rule.
2. **Hypothesis:** a repeatable claim with a predicted metric or viewer response and a planned
   comparison. Write it before the next film or test.
3. **Channel learning:** repeated evidence under comparable conditions, or a platform experiment.
   Record scope, sample, effect, uncertainty and expiry/recheck date. Apply it to this channel.
4. **Shared rule candidate:** a channel learning that also appears in another channel or agrees
   with strong external evidence. Draft the specialist-skill change for owner review.
5. **Retired:** later evidence reversed it, the platform changed, or the channel changed audience.
   Preserve the history and explain why it no longer directs work.

`skills/virality/FEEDBACK_LOOP.md` supplies the platform-post bars: a group of fewer than 5
comparable posts is "too few for a rule", and from 10+ posts each post is judged against the
channel's own median. For long films, which arrive far more slowly, treat any single film as an
observation and require at least two later comparable films before promoting. These are governance
thresholds, not claims of statistical significance.

At every commission, check the previous film's `review/production-state.md` "Learning carried" row:
record in `learnings.md` whether the learning was implemented and what the evidence showed. A
learning that was never implemented has not been tested.

## Diagnosis before a lesson

For each dip, spike, low click result, complaint or owner rejection:

1. Locate the exact title, thumbnail, beat, frame, line and sound state.
2. Compare against the film's planned promise and the relevant skill checks.
3. List competing causes. A spike can mean delight or confusion; a dip can be the topic, traffic
   source, pace, load, a broken promise or ordinary taper.
4. Look for disconfirming moments in the same film and comparable moments in earlier films.
5. Choose the smallest useful conclusion.
6. State what the next film will keep fixed and what it will change.

Avoid using a single global number as a verdict. Compare retention to similar-length videos and
the channel's own history. Judge packaging with downstream watch and satisfaction, not clicks
alone.

## `channels/<id>/learnings.md`

Use this structure:

```markdown
# <channel> learnings

## Owner direction
<!-- [OWNER YYYY-MM-DD] preference, reason/context, affected stages -->

## Active channel learnings
<!-- [OURS YYYY-MM-DD n=N confidence=...] claim; evidence; scope; next recheck -->

## Hypotheses being tested
<!-- prediction; controlled change; comparison; decision date -->

## Film observations
<!-- one film only; competing explanations; next test -->

## Retired learnings
<!-- old rule; contrary evidence or platform change; retirement date -->
```

At the start of a commission, read active learnings and hypotheses. Cite the exact learning in
the brief when it changes a creative decision. At the end of the film, record whether the decision
was actually implemented; otherwise the outcome cannot test it.

## Owner feedback closes the quality loop

Translate feedback into an observable symptom before editing. Examples:

- "sounds AI" becomes the timestamped cadence, wording or performed-prosody marks caught by the
  ear and voice-performance reviews;
- "the visual makes no sense" becomes the missing referent, late object, competing motion,
  unspoken label or metaphor-only mechanism found by audiovisual and teaching review;
- "boring" becomes the point where the question, stakes, action or tonal variation disappeared.

Repair the film and also ask why its earlier gate passed. Update the gate prompt or diagnostic
only after the pattern appears repeatedly; avoid growing a ban list from every rejection.

## Data and platform boundary

YouTube's current developer policies require express consent before API writes and constrain
storage, display and derivation of API data. Before automating a new metric or retaining a derived
join, verify that the approved API use case permits it. Keep editorial notes separate from raw API
metrics when permission is unclear. Never publish private channel analytics.

## The channel history

Every result, decision and lesson also goes into `channels/<id>/history.md`, the same day: a day-log entry, the
scoreboard rows (with the spec each film was made to), the trajectory medians and the five-line "Where we are"
(injected into every session). The history shows whether each change worked; `learnings.md` keeps only what repeated.
