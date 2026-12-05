# Field study: templates and the resemblance review

The laws and steps are in [../SKILL.md](../SKILL.md). This file holds the two templates and the
prompt for the fresh reviewer. Notes are in our own words; quotes are at most one short line with
video id and time; no comment authors' names (SKILL.md, "Data, terms and storage").

## Template: `films/<channel>/<slug>/research/field.md`

```markdown
# Field study: <film title>

- Date: <YYYY-MM-DD>; queries: "<q1>", "<q2>", "<q3>" (search.py, --long-only)
- Raw: research/field/raw/ (git-ignored; delete after lock). Measures: research/field/measures.md

## 1. Blank page (written <date/time>, before any video was opened)
- The question:
- The surprise:
- The first picture:
- The first example:
- The order (5-7 steps):
- This study must decide: <angle? opening? misconceptions? evidence?>

## 2. Sample
| id | channel | title | views | age | ratio (views/yr) | caption | why chosen (outlier / typical / flop / master / nearby field) |
|---|---|---|---|---|---|---|---|

## 3. Reverse outlines (one block per video, our words)
### <id> <channel>, <length>
- Hook (0-7 s / by 30 s): <picture, first line paraphrased, the question opened>
- Beats: 1. ... 2. ... (claim; example or metaphor; the question left open)
- Key metaphors: <metaphor> - literal sentence follows? where it breaks?
- Replay peaks: <time> - <what was said / shown there>
- Ending: <answer, recap, call to action, door>
- Decision worth noting: <what they chose and why it works or fails for the viewer>

## 4. Accuracy
| claim (paraphrased) | video, time | confirmed / wrong / unsourced | primary source |
|---|---|---|---|
- Misconceptions repeated or ignored:

## 5. The audience (comments, tagged by hand)
| kind | what viewers said (paraphrase) | where (video, time) | likes | for us |
|---|---|---|---|---|

## 6. Numbers (from measures.md)
<the comparison table, field medians against our blank-page target; auto-caption rows marked>

## 7. What the field assumes
- Shared metaphor / first example / order / villain / definition:
- The one we challenge, or the gap the comments show:

## 8. Decision note (written after closing the tabs)
- Keep (principle + reason):
- Change (what we do differently + why):
- Avoid (surface features that would make us look like any one video):
- The angle in one sentence:
- Misconceptions to fix (in viewers' words) -> teaching plan:
- Predictions to check after release:

## 9. Originality record
| draft | overlap.py verdict (worst video, longest run) | resemblance review (reviewer, verdict) |
|---|---|---|
```

## Template: `channels/<id>/field.md` (the masters study)

```markdown
# <Channel>: masters study

- Date: <YYYY-MM-DD>; next refresh: after film <n> or on owner craft feedback
- Raw: .cache/field-study/ (git-ignored)

## Who and why
| presenter / channel | why they matter to our audience | videos measured (id, caption type) |
|---|---|---|

## The numbers, beside ours
<measure.py table: masters (manual captions) and our last 2-3 locked scripts; one line on what
is invalid on auto-captions>

## How each one explains (one paragraph each, our words, one short quote at most)

## Craft hypotheses for this channel (3-5)
- H1: <observation with numbers> -> <what we will try> -> <how we will know> (owner skill: human-voice / teaching / attention / voice-performance)

## Refreshes
| date | what changed |
|---|---|
```

## The resemblance review (fresh reviewer, at every script draft and before lock)

Give a reviewer who did not write the script only: the script's narration, `field.md` §3 (the
reverse outlines) and §8 (the decision note). Ask:

> For each studied video, does any section of this script follow it beat by beat (the same
> examples in the same order), reuse its signature metaphor or its opening move, or share its
> overall structure from start to end? Answer per video: NO, or YES with the script's beat ids,
> the video's beat, and what exactly matches. Then: is the angle in the decision note visible in
> the script's first 30 seconds? Is each listed misconception named and fixed, or deliberately
> left out?

A YES on structure or signature blocks the script gate until the beat is rebuilt from the
decision note. A shared fact or a standard order forced by the subject (cause before effect,
chronology) is not resemblance; say so when it applies.
