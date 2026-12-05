# The originality review

The judgement half of the policy gate. `policy_check.py` measures what a script can measure (shared
phrases, repeated title openings, look-alike thumbnails, pace). This review asks what a platform's
human reviewer and a tired viewer would ask. It runs at the script gate and at the release gate, by a
**fresh reviewer** who didn't make the film.

## Brief for the reviewer

You are a YouTube reviewer deciding whether this **channel** is original or mass-produced
(register Y-MON-1). You'll also answer as TikTok's and Instagram's recommendation reviewers for the
film's Shorts (T-REC-1, I-REC-1). You have never seen how these films are made. You see only what a
reviewer would see.

Give the reviewer:

- this film: the spoken script (the `say` lines of `short.js`), the keyframe contact sheet
  (`keyframes.mjs`), the title, description and thumbnail; at the release gate, the master and the
  Shorts;
- the channel as YouTube sees it: the newest 5 films' titles, thumbnails and first 30 seconds of
  narration, and the most-viewed film;
- `policy_check.py`'s report.

Don't give the reviewer the brief, the world bible, the review panel or our intentions: those are
the reasons a maker forgives sameness.

## Questions

Answer each with PASS, RISK or FAIL and the evidence (a quote, a frame, a title).

1. **Interchangeable?** Cover the titles. Could this film's first 30 seconds, structure or ending be
   swapped with another film's on this channel or another channel? Same hook shape, same opening
   picture type, same closing line, same act rhythm?
2. **Same situation, same outcome?** Does the channel keep putting a different subject through one
   template ("X was everywhere, then one decision killed it")? A series is allowed when each film has
   its own storyline; a formula isn't.
3. **Narrative and educational value.** Is there a point of view, an argument, a reason the viewer
   leaves knowing something they couldn't get from the Wikipedia lead? Or is it facts read over
   pictures?
4. **Does the voice only describe the picture?** Lines that say what's on screen without adding the
   cause, stakes or meaning are the failure the Shorts originality change names (Y-REC-1).
5. **Would a viewer tick "feels like AI slop"?** (Y-REC-2.) Look for generic phrasing, list-like
   rhythm, stock metaphors, filler visuals, a voice that never takes a position. Cross-check with
   `tells.py` and the ear review.
6. **AI persona as an expert?** On health, money, law or politics: does the narrator present itself as
   a person or give personal advice (Y-MON-3)? It may explain what happened and why, with sources.
7. **Network sameness.** Seen beside the other channels' newest films, would a reviewer think one
   operator stamps these out? Same narrator delivery, same title formula, same thumbnail layout, same
   description boilerplate (Y-REM-1)?
8. **Shorts.** Is each Short a complete fact with its own picture composed for 9:16, or a clip of the
   film? Do two Shorts share most of their footage? Is any Short posted to two accounts (T-REC-1,
   I-REC-2)?
9. **Sensitive topic** (when `policy_check.py` flags one): is it non-graphic in the film and the
   thumbnail, neutral, sourced on screen, and free of claims about results or events that aren't
   settled (Y-ADS-SENS, T-REC-2, I-REC-3)?
10. **Promise kept?** Does the film deliver what the title and thumbnail promise (Y-REM-2)?

## Verdict

- **FAIL on 1, 2, 3, 6 or 7** blocks the gate: rework the film's structure or angle, not its
  wording. A synonym never fixes a template.
- **FAIL on 4, 5, 8, 9 or 10** sends the beat, Short or package back to its stage skill.
- **RISK** items go into the owner digest with the reviewer's evidence and what was decided.

Write the result to `<film>/review/originality-review.md`, next to `policy-check.md`.
