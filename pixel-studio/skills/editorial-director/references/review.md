# Whole-film editorial review

Use at the script gate and again when a complete rough cut exists. It supplements the existing `skills/pixel-film/references/review-panel.md`; do not duplicate its per-beat teacher, ear, attention, accuracy, or screening tasks.

## Inputs and independence

At the script gate, give a fresh reviewer the proposed title and thumbnail concept plus **only the spoken script** from `python3 skills/narration/scripts/lint_script.py <film>/script.md --spoken`. Do not provide the outline, intended spine, ledger, review notes, or this film's prior editorial score. If a thumbnail is drawn, show its 320×180 image. The reviewer must not look up the topic or fill a gap from its own expertise.

At a rough cut, use the actual video with audio at normal speed. If the draft is silent or uses estimated timing, state that constraint and limit the verdict to story order and visible promise. Prefer one uninterrupted first pass before seeking timestamps, frames, or source code. Reuse the screening panel's fresh director where the agent cap is tight.

## Reviewer prompt

> You are a first-time viewer. Experience this once in order. Do not read the creator's outline or infer what they meant from specialist knowledge.
>
> 1. In one sentence, what question did the title and opening promise to answer? In one sentence, what answer did you hear? State its reason.
> 2. Retell the film as a short chain: “I first thought …; then this evidence changed …; that made the next problem …; by the end … .” Use only events or claims you actually encountered. Mark a missing link `I HAD TO GUESS` and cite its beat or timestamp.
> 3. For each section, name the evidence, changed belief, emotional stake, visual moment, or consequence it contributed. Mark a section `DETACHABLE` if removing it would weaken none of these or the final payoff; mark `RESTART` if it opens a new topic without a bridge.
> 4. What was the decisive turn? Did it follow from evidence or from the narrator announcing a surprise? Did the ending pay the opening's specific promise? Which expectation, if any, went unpaid?
> 5. For each section break, say whether the question the earlier section ended on was answered by the next section. If not, cite where it was answered, or say it was not. Name any clue, term or puzzle that you were handed and could not use for a long stretch, and where it was finally explained.
> 6. Name the first place you lost track of who or what was being followed, and the first place where you could not explain why one section followed another. If neither happened, say so.
> 7. Where did you first have the whole answer? Did the film keep going after that, and what did the remaining sections add? Give the film's last recap in your own words: did it say why the answer is true, or only list the parts?
> 8. Rank up to five structural fixes by impact. For each, cite the location, the viewer's mistaken or missing inference, and the smallest cut, move, or replacement that repairs it. Avoid line edits unless structure is already sound.
> 9. Verdict: `PASS`, `REVISE`, or `BLOCKED`, with evidence. Limit the verdict to the artifact you actually encountered.

After the reviewer finishes, reveal `<film>/narration/editorial.md` and compare intended versus heard question, answer, turn, and section route. The writer repairs the material, not the reviewer. Re-run the independent retelling after a structural revision; a self-review cannot close its own finding.

## Report shape

In `<film>/narration/editorial.md`, keep one current, concise record:

| Field | Record |
|---|---|
| Artifact and revision | Script hash or render path/hash, date, real or estimated timing |
| Contract | Audience, title/thumbnail promise, question, answer with cause, evidence limit |
| Section route | Section/beat, viewer question, evidence, changed understanding, reason next follows, planted items and where they are paid |
| Cut decisions | Keep, cut, combine, move, or defer to another film; cite claim ids |
| Fresh retelling | Heard question/answer, missing links, detachable sections, unanswered seams, planted items and their distance, where the whole answer first landed, reviewer verdict |
| Gate | PASS/REVISE/BLOCKED; what passed, what still needs a different gate |

Do not use a numeric story score to hide a missing premise. Any missing link needed for the central answer or any unpaid title promise blocks this gate.
