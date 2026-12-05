# Creativity checklists

The text the creativity hook injects (`scripts/creativity-hook.mjs`). The `compass` section goes into
every session and subagent. Each `stage:` section goes in the first time an agent writes that stage's file
in a session. Every write of a `short.js` is also scanned by `scripts/creative_check.py`, and a changed
report is shown to the writer.

Keep these positive: say what a maker does. The catalogue of habits lives in the scanner and the review.

## compass

CREATIVITY COMPASS (Why Arcade; full method in skills/creativity/SKILL.md). A stranger must feel that somebody chose this film, for a reason, and that no other channel would have made it. People don't spot a machine in one piece; they spot sameness across pieces and the absence of choices, and platforms demote "interchangeable" channels. Our films have been competent and generic: the field's default angle in the house skeleton. Add wide, then cut deep:
1. Write the field's default film in five lines first (question, angle, first picture, hero, ending) and steer away from it.
2. Find the collision: two frames that shouldn't both be true. The question, and the joke, live where they meet. No collision, no film.
3. Generate twenty angles through different lenses (the real person, the object's view, the viewer's body, the absurd consequence, someone's mistake, the detail nobody shows), drop the first five, and select fresh, against the safe pick.
4. Put one specific only the research gives (a name, a place, a date, an odd physical detail) in the picture.
5. One constraint for this film, and one named risk: something a cautious system wouldn't do.
6. Cut on schedule: without this beat, line or format element, does the "wait, what?" survive? Cut at least one beat and one line. An addition must make the film less like the others, never more.
7. Name the signature a viewer would retell to a friend. If they could only name the topic, there is none.
8. Declare it in `export const CHOICES = { default, collision, ours, constraint, risk, cut, signature }` in short.js.
The brand stays fixed (the square, the "Whaaaat?", the type, the grade); everything else is chosen again. Run `python3 -I skills/creativity/scripts/creative_check.py <short.js>` and a fresh reviewer (skills/creativity/references/review.md). Before choosing an angle, writing a brief, a beat sheet or OPENINGS, load the `creativity` skill with the Skill tool, together with `character`.

## stage: idea

- Write the field's default film in five lines (from the field study and your own first instinct): this is the film we are not making.
- Write the collision as two frames ("X should mean A / but B"). If you can't, the topic is a fact, not a film: pick another.
- Generate twenty angles, each through a different lens; no two share a hero or a first picture; drop the first five before choosing.
- Have the choice made fresh (another agent, or after another task), aiming at "most advanced, yet acceptable"; a pick from the first five carries a written reason.
- Name the specific from the ledger that goes in the picture, the one constraint, and the risk.
- For a slate: no two films may share a collision shape or a lens; a slate of the field's defaults is a slate of templates.

## stage: script

- The beat sheet opens with `export const CHOICES = {...}` (default, collision, ours, constraint, risk, cut, signature), written from this film's ledger and never copied from another film.
- `OPENINGS` come from different angles and different first pictures, not ten wordings of the chosen one.
- The format is the base, not the film: move where the answer lands, what the turn is and what the number is set against so the skeleton differs from the last films.
- Subtraction pass before lock: for each beat, line and format element ask whether the "wait, what?" survives without it; cut at least one beat and one line and list them in `CHOICES.cut`.
- Every addition must make the film less like the others (a specific, a risk, a second frame); a re-hook, label or standard line added because the format has a slot for it is drift.
- Find the scale the viewer owns in this film's world before reaching for a comparison every explainer uses.

## stage: world

- The specific from the ledger is drawn, not only said: the real object, place, person or detail on screen.
- The film's one constraint shows in the picture (one shot, no diagram, the viewer as the object...).
- The signature image is designed first and given the most care: it is what a viewer will describe to a friend.
- Hold one beat longer on the absurd detail (visual understatement) instead of adding another element.

## stage: review

- Give the fresh reviewer the beat sheet (or the render) and `CHOICES`, and the five-line default only after their first read: they run references/review.md (swap, default, cut, one choice, first idea, specific, risk, voice, retell).
- `creative_check.py` warnings fixed or answered in the review note; NO-CHOICES is never acceptable at lock.
- "It feels fresh to me" is not evidence. The reviewer's named choice (eight words or fewer) and the retell test are.
