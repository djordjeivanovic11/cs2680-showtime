---
name: creativity
description: Make each Why Arcade film a visible human choice instead of the field's average - write the default film first and steer away from it, find the collision of two frames that makes the "wait, what?", generate angles at distance and select against the safe pick, put one real specific in the picture, set one constraint, name the risk, then cut deep (add wide, cut deep) and name the signature a viewer would retell. Use between the topic pick and the beat sheet for every film, whenever a film or a slate feels competent but generic, interchangeable or templated, when choosing among OPENINGS, and when reviewing a beat sheet or render for originality. Declares the film's choices in `export const CHOICES` in short.js; creative_check.py scans for template habits (same skeleton, same opener, alternatives that reword one picture, stock comparisons) and the hook runs it on every write. The character skill owns the narrator's personality; this skill owns the idea, the angle and the cut.
---

# Creativity

**The goal:** a stranger who watches a Why Arcade film can feel that somebody chose this, for a reason,
and could not have got it from any other channel. Our films were competent and generic: high on fit, low
on novelty, the field's default angle in the house skeleton, every time. People can't tell
machine work from one piece; they read **sameness across pieces** and the **absence of choices** as
"made in quantity", and platforms judge exactly that (YouTube's "interchangeable",
`platform-policy`).

## What creativity is here

- **Novelty plus fit, together.** Novel-but-empty fails fit; competent-but-generic fails novelty. The
  target is "most advanced, yet acceptable": a familiar base (the house format, the exact number) with
  **one atypical element**.
- **It must be specific and chosen.** A real name, place, object detail or stance, a risk a cautious
  system wouldn't take. Specifics read as attention; visible intention and care raise the rating of
  the same work.
- **Add wide, then cut deep.** Idea generation is additive: more ideas, further from the first, give a
  better best idea. The film is subtractive: people and models add by default and overlook removal
  unless it is scheduled. Two tests decide every change:
  - **A cut is right** if the film's "wait, what?" survives it.
  - **An addition is right** only if it makes this film *less* like the others (a specific, a risk, a
    second frame), never more like them (another re-hook, another label, a standard line).
- **Constraints help on an inverted U**. The house format already supplies many; add exactly one
  that belongs to this film.
- **Style is the constraints a maker keeps and breaks**, re-chosen over time, not a template. Rotation of
  world, hue and camera varies the surface; this skill varies the thinking.

## The method (between topic and beat sheet; about one agent pass)

1. **Write the field's default film first, in five lines, and set it aside.** Question, angle, first
   picture, hero and ending, as the top existing videos (from `field-study`) and our own first instinct
   would make it. The first idea is the most common idea; naming it is the only way to steer away from it.
2. **Find the collision.** Write the topic as two frames that should not both be true ("a blast flattens
   everything" / "the trees nearest it stood"). The question lives where they meet; it is also where the
   joke lives (bisociation). No collision: the topic is a fact, not a film. Choose another topic.
3. **Generate twenty angles at distance, then drop the first five.** Each angle uses a different lens:
   the real person, the object's own view, the viewer's body, the absurd consequence, someone's mistake,
   the counterfactual, the money, the scale, the joke, the detail nobody shows. No two angles share a hero
   or a first picture. `OPENINGS` are then drawn from different angles, not ten wordings of one.
4. **Select fresh, against the safe pick.** A different agent from the generator (or the same one after
   another task) picks the most original angle that still pays the exact number and can be drawn. If the
   pick is one of the first five, or matches step 1, it writes why. People choose feasible over original; the fresh judge corrects it.
5. **Find the one specific only the research gives,** and put it **in the picture**: a name, a date, a
   place, an odd physical detail from the ledger that no generic version would contain. A stock figure
   ("the searcher") where the ledger names a person is a choice against specificity; make it knowingly.
6. **Set one constraint for this film.** A preclude/promote pair: "no diagram, the hero's body explains
   it", "one continuous shot", "told backwards", "the viewer is the object", "no line over eight words".
7. **Name the risk.** The one thing a cautious system wouldn't do: a held silence, a joke, an opinion, an
   unanswered question, a strange camera, a broken house rhythm. If nobody could dislike anything, it is
   generic.
8. **Cut, on schedule, and log it.** For each beat, line, plate and format element: without it, does the
   "wait, what?" survive? Cut at least one beat and one line. Cut format furniture (a follow line, a label,
   an extra re-hook) wherever it serves the pipeline, not this film. The cut list goes in `CHOICES.cut`.
9. **Name the signature.** The image or line a viewer would use to describe the film to a friend ("the one
   where only the middle trees survived"). If the only description is the topic, there is no signature.
10. **Log the taste.** After the review and again after the numbers, add one line to
    `channels/<id>/continuity.md` (the rotation log): the constraint, the risk and the cut, and whether they
    landed. One film is an observation (`channel-showrunner`).

Steps 1-9 end in the beat sheet's declaration, which the scanner reads and the reviewer checks:

```js
export const CHOICES = {
  default: "airburst explainer: fireball, no crater, 'asteroid or comet?'",   // step 1, the film we are not making
  collision: "a blast flattens everything / the trees nearest it stood",       // step 2
  ours: "the forest where only the middle survived, from above",               // step 4, the angle picked, and why
  constraint: "no diagram: the trees explain it",                              // step 6
  risk: "the number lands in silence; no music under it",                      // step 7
  cut: "the 1927 camp dig; the butterfly map; the follow line",                // step 8, at least one beat and one line
  signature: "only the middle trees are standing",                             // step 9
};
```

(Illustration only. Each film writes its own, from its own ledger; a CHOICES line copied from another
film is the template coming back.)

## Where it meets the other skills

- `field-study` supplies the field for step 1 and runs the overlap gate; a topic worth making has a collision
  in it.
- `editorial-director` builds the causal chain from the chosen angle; `attention` and `virality` keep the
  clock and the hook; the format (`channels/why-arcade/format.md`) is the familiar base, never the film.
- `character` owns who is visibly making the choice: the narrator's stance, reaction and joke. A witty
  narrator over the default angle is decoration; a sharp angle in a newsreader's voice still reads as a
  pipeline. Run both.
- `continuity` keeps the brand fixed (the square, the "Whaaaat?", type, grade). A repeated gesture with
  character is a signature; a repeated line or skeleton without it is a template.

## Tools

- `python3 -I skills/creativity/scripts/creative_check.py films/why-arcade/<slug>/short.js`: NO-CHOICES,
  NO-CUT, SAME-SKELETON (beat flags against the last 10 films), SAME-OPENER, NEAR-OPENINGS, STOCK-COMPARISON.
  `--channel films/why-arcade` gives the channel-wide numbers. The hook runs it on every `short.js` write.
  Spoken lines repeated across films are `character_check.py`'s SAME-LINE; plate sameness is
  `policy_check.py`'s.
- [references/review.md](references/review.md): the fresh reviewer's nine checks (swap test, default test,
  what was cut, the one choice, first-idea, specific, risk, voice, retell).
- Stage checklists: [checklists.md](checklists.md).

A scan finds habits; it can't find a good idea. Passing it is the floor.
