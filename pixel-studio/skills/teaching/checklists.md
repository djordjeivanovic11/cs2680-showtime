# Teaching checklists

The text the teaching hook injects (`scripts/teaching-hook.mjs`). The `compass` section goes into every session and
subagent. Each `stage:` section goes in the first time an agent writes that stage's file in a session. The method is in
[SKILL.md](SKILL.md) (60-second shorts); keep each section short.

## compass

TEACHING COMPASS (Why Arcade; full method in skills/teaching/SKILL.md). Each film teaches one "why" in about 60 seconds: the viewer learns it on one pass, often with the sound off, from the picture and a few on-screen words, and with sound a light narrator (6-10 short lines) adds the reaction and the because. Never read a plate aloud (redundancy); the voice names what to look at, and the muted film still teaches. It has landed when they can tell a friend what the thing is and why, with the number, without the picture. Before you call a beat sheet, shot list or any explanation done, check:
1. One new idea per beat (1.5-3 s). The picture shows the thing working; the plate names it or adds the because or the number, and never says what the picture already shows.
2. Context before the name: the viewer watches a thing do its job, then a plate names it, once, in their words. A film may need no term at all.
3. Within two beats of any metaphor, a plate says literally what happens, using none of the metaphor's nouns, and where the picture breaks.
4. Pay now. Never "hold on to that" or "later". A question may stay open until the number; a term or fact never waits for its meaning.
5. The number is one exact, sourced figure with its unit, made felt by a ratio or scale the viewer owns, drawn before it is written; say what is counted.
6. Name the wrong idea and break it with the picture (turn 1); the second turn scales or breaks the new answer.
7. Where the viewer has a basis, let them guess (options drawn) before the reveal.
8. One name and one picture per concept across the channel: read channels/why-arcade/knowledge.md; a taught concept gets a one-line callback, never a re-teach, never a new nickname.
9. Precise words (no "processes", "basically", "stuff"); one specific hedge where truly uncertain, with its source.
10. The last turn lands in one full plain share line a viewer can repeat alone.
Feeling clear is not understanding: a fresh reviewer who saw only the film (sound off, then on) must define each term without the metaphor and give the number's meaning.
Before writing or revising a beat sheet, shot list, scene's on-screen explanation or any explanation to anyone, load the `teaching` skill with the Skill tool.

## stage: idea

- Write the one-sentence answer with its cause, and the one thing the viewer can say afterward. If you cannot, there is no film.
- Name the wrong idea most people hold; the film's first turn breaks it with a picture.
- Check the number: exact, sourced (primary source), a ratio or scale the viewer can feel, and what it counts.
- List the terms the film needs. Fewer is better; each must be shown working before it is named.
- Read channels/why-arcade/knowledge.md: which earlier concept is reused (one-line callback), which is new.

## stage: script

(The beat sheet `short.js`: plates are the words.)
- For each beat, write the one idea it carries and the picture event that shows it. Two ideas in one beat: split or cut.
- Every plate adds something the picture cannot (the name, the because, the number); delete plates that describe the picture.
- Every narrator line adds the reaction or the because and never repeats a plate; the muted film alone still carries the claim and the number.
- Every metaphor has its literal line within two beats and its break. Every term appears after it has been shown working.
- Nothing waits ("later", "remember"). The number plate carries its unit, what it counts and its source cue.
- The last plate is the share line: full, plain, with its because, standing alone.
- Ledger check: every factual plate maps to research/ledger.md; reconstructions are labelled.

## stage: shots

- Each shot shows its one idea working before its plate names it; plates arrive 0.3-0.5 s ahead of the event they name.
- The comparison that makes the number felt is a drawn picture (a crowd, a stack, a zoom), with the unit visible.
- The metaphor's break is drawn, not just written.

## stage: scenes

- Render frames and read them: with no plate, can a viewer still guess what is happening? With the plate, does the name fit what moves?
- The live number and its label read at feed size; the unit is visible.

## stage: review

- Give a fresh reviewer only the viewer-facing film (sound off first). Ask them to define every term without the metaphor, say the because, and give the number's meaning. Their confusion is evidence; fix the earliest cause.
- Check: one idea per beat, picture before name, literal within two beats, nothing waiting, one name per concept across the channel.
