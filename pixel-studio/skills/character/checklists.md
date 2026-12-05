# Character checklists

The text the character hook injects (`scripts/character-hook.mjs`). The `compass` section goes into every
session and subagent. Each `stage:` section goes in the first time an agent writes that stage's file in a
session. Every write of a `short.js` is also scanned by `scripts/character_check.py`, and a changed report
is shown to the writer.

Keep these positive: say what the narrator does. Never list sample phrases here (a phrase in a prompt
becomes the template); the bible's illustrations are marked "never reuse".

## compass

CHARACTER COMPASS (Why Arcade; full method in skills/character/SKILL.md; the narrator bible in channels/why-arcade/annika.md). Within three lines a viewer must know somebody specific is talking: someone who checked, who finds this delicious or absurd, who has a view. Today nobody is there: almost no first person, opinion or reaction in our narrator's lines, and one sign-off spoken in 11 films. Every other gate removes machine habits; this one adds the person:
1. Write her take on the fact in one sentence before the spine. No take, no film.
2. Find the obsessive detail one level deeper than the field, and the person who measured it (only if the ledger names them).
3. Find the joke inside the fact (a benign violation, said straight, next to the point, never replacing it), or decide honestly there isn't one and let delight or awe carry it.
4. Around the number: a line that sets up the guess, silence for the square's hop and the "Whaaaat?", then her own reaction, never the number read back.
5. Per film: wit as the texture (most lines wink, at least three real jokes from the fact), one nerd footnote said with relish (the decimal, the paper, who measured it), two to four first-person bets, guesses or confessions (never a biography), one opinion, one reaction, one real question. The answer line and her one sincere line stay plain; an unfunny line is cut. Uneven lengths, the punch word last.
6. Nothing in common with the last ten films: no shared line, opener, close, follow line or bit (a callback is marked and chosen).
7. Character also lives in the picture and the sound: the hero's own reaction, a rest before the punchline, a sound gag from the fact. The square and the "Whaaaat?" stay fixed.
8. Declare `export const CHARACTER = { take, delight, joke, after, bit }` in short.js.
Honest and sourced (a joke never adds a fact), never mentions AI, never reads a plate, works muted. Run `python3 -I skills/character/scripts/character_check.py <short.js>` and a fresh character review (skills/character/references/review.md). Before writing the narrator's lines, a brief's angle, the voice direction or a hero's reaction, load the `character` skill with the Skill tool, together with `human-voice` and `narration`.

## stage: idea

- Write her take in one sentence: what the narrator thinks about this fact. If she'd have no view, the topic is weak or the research isn't done.
- Note the obsessive detail and, if the ledger names one, the person who measured, dug or counted.
- Note whether the fact is funny (something wrong that is also harmless) and where; or note "awe" or "delight" instead.
- Check the last ten films' bits in continuity.md before choosing one.

## stage: script

- `export const CHARACTER = { take, delight, joke, after, bit }` is written before the `say` lines, from this film's ledger.
- Tell the film aloud to a friend in her voice first, then cut it into lines; don't write fact sentences and season them afterwards.
- Dose: wit through most lines (at least three real jokes, each from the fact), one nerd footnote said with relish, two to four first-person lines (present or conditional), one opinion, one reaction, one real question, one honest concession where the ledger is uncertain; the answer line and the sincere line plain.
- Read it as a stand-up would: mark every line meant to be funny and cut the ones that aren't.
- The line after the number is her reaction in a shape the last films didn't use.
- Any follow line is fresh, from this film, in her voice, at most 8 words; never a line another film speaks.
- Lengths vary: one line three words, another runs on. Read every line aloud; a line a newsreader could read unchanged needs her in it.
- Run `character_check.py` and `tells.py`; fix each flag from the fact and her take.

## stage: voice

- Mark the stress word in each line (vary loudness on it, not pitch), where she rests, and where a laugh or smile sits.
- Try any performance cue (a laugh, a whisper) in the free dry run before relying on it; a cue that comes out wrong is cut, not forced.
- Keep the silence under the square's hop; her reaction comes after, not over it.
- The pace may slow for her one aside and speed up for the run of facts; an even pace through every line is a reader.

## stage: world

- Give the topic hero one reaction to the number, specific to that hero and readable at 8-12 fps (faces and posture, not fussy hands).
- Plan a half-bar rest or drop before her punchline, so it lands on the downbeat.
- Look for a sound gag in the fact (a small sound against a big one); keep it under the voice.
- Hold one beat longer on the absurd detail rather than adding a new element.

## stage: review

- Run the fresh character review (references/review.md) with the lines alone first, then the film with sound.
- `character_check.py` shows no ERROR; each WARN fixed or answered in the review note.
- "She sounds fine" is not evidence. The reviewer's one-sentence summary of what she thinks is.
