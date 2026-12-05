# The originality review (fresh context)

Run by an agent that did not write the film, at beat-sheet lock and at the final render. Give it the beat
sheet (plates, `say` lines, scene notes) or the render, and the film's `CHOICES`. Hand it the five-line
default film (`CHOICES.default`) only after its first read, for check 2. It writes
`films/<channel>/<slug>/review/creativity.md` with a verdict per check and PASS, REVISE or FAIL overall.

1. **Swap test.** Could another explainer channel have made this exact film? Name the beat only we would
   make. None: REVISE.
2. **Default test.** Now read the default film. Does ours share its angle, first picture or ending? A shared
   first 3 s fails (as in `field-study`).
3. **What was cut?** `CHOICES.cut` names at least one beat and one line, and they are gone. Empty: REVISE.
4. **The one choice.** In eight words or fewer, the choice that is ours. If you can only name the topic or
   the format, FAIL.
5. **First-idea test.** Is the chosen angle or opening the first one generated, or the field's? Then where is
   the written reason?
6. **Specific test.** One named person, place, date or physical detail on screen that a generic version
   would not have?
7. **Risk test.** What might a viewer dislike? "Nothing" is a finding: REVISE.
8. **Voice test** (with `character`): does the narrator once react, wonder, doubt or judge in her own words?
   Zero: flag to the character review.
9. **Retell test.** Describe the film's shape without its topic ("question, twist, number, follow line,
   second twist, loop"). If that sentence fits the last five films, the format made this film: REVISE.

Then rewrite the weakest of the nine as a direction (an angle, a cut, a specific), never as a polish of
the same idea. The reviewer judges the choices; `creative_check.py` has already counted the habits.
