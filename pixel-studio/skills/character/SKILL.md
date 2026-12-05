---
name: character
description: Give a channel's narrator a person inside the voice - a take on every fact, delight in the specific detail and the person who measured it, wit that comes out of the fact itself, one or two first-person bets or guesses, a real reaction around the number, uneven human rhythm, recurring bits that build a relationship without becoming a formula - and let character live in the picture and the sound too (the hero's reaction, comic timing on the music, a sound gag from the fact). Use for every Why Arcade film when writing or revising the narrator's lines (`say` in short.js), at the idea stage (her take), when directing the voice, designing the hero's reaction, and when reviewing a beat sheet or render for "is anybody there?". Reads the channel's narrator bible (Why Arcade: channels/why-arcade/annika.md); declares the film's `export const CHARACTER` in short.js; character_check.py scans the lines for an empty narrator and the hook runs it on every write. human-voice removes machine habits; this skill adds the person.
---

# Character

**The goal:** within three lines a viewer knows somebody specific is talking: someone who checked,
who finds this delicious or absurd, who has a view and would bet on it. That belief, more than any single
fact, is what makes a stranger trust, follow and send a channel.

Without this skill nobody is there: in a first batch of 101 beat sheets almost no narrator line used the
first person, held an opinion or reacted, and one sign-off was spoken in 11 films
(`character_check.py --channel` measures this). The cause is the system: every gate (tells.py, the ear
review, the hype ban) *removes* machine habits and none asks for a stance, a reaction or a joke, so a
narrator with no person in her passes all of them. This skill is the gate that adds..

## What makes people believe a person is speaking

- **A mind making choices, audibly:** direct address, sincerity, uniqueness, an opinion, admitting
  uncertainty, specific taste. A voice alone can carry it: podcast hosts and nature
  narrators build relationships without a face.
- **The words give a synthetic voice away, not the timbre.** Listeners spot an ElevenLabs voice only about
  60% of the time on short clips. Sameness and emptiness do the rest: over 90% of a model's jokes
  were the same 25, and suspected-machine content loses about half its trust.
- **Expressed enthusiasm is contagious** and raises attention and learning, heard in the
  voice alone. Passion reads as *specific* knowledge, the detail only an obsessive would know.
  Generic delight reads as hype.
- **Wit is a violation that is also benign**: the fact's own absurdity, said straight. Funny lines
  are remembered better, but humour that *replaces* the key point hurts learning: the joke
  sits next to the point, and the answer line stays plain. It counts only when people find it funny: a lot of wit means a lot of *landed* wit; an unfunny line is cut.
- **Nerdiness is lovable when it is delight, not display:** the exact decimal, the footnote, the name of
  whoever measured it, the insider word said once with relish, never jargon left standing or a correction
  aimed at the viewer.
- **A stable worldview, a varying everything else.** The creators with character keep one outlook
  (Kurzgesagt's rationality and optimism, Attenborough's restraint) and let the topic change the rest.

## The method, per film

1. **Write her take before the spine.** One sentence: what the narrator thinks about this fact ("a coin
   that loses money is ridiculous, and they made billions"). No take, no film: that is a reading.
2. **Find the obsessive detail,** one level deeper than the field goes, from the ledger.
3. **Find the person who measured it,** by name or role, from the sources. People connect with people,
   and it shows the work is sourced. Only if the ledger names them.
4. **Find the joke inside the fact,** or decide honestly there isn't one; then delight or awe carries the
   film. Never a joke that needs a fact the ledger doesn't hold, never at a victim, never at the viewer.
5. **Plan the reactions around the number:** one line before it that sets up the guess; silence while the
   square hops and the "Whaaaat?" plays (fixed brand); then *her own* reaction, never the number read back.
   Rotate its shape (arithmetic, a felt comparison, an understatement, a correction of her own guess).
6. **Draft the lines in her voice,** with the dose the channel's bible sets. For Why Arcade (owner,
   2026-11-19: "a lot of wit, nerdiness"): wit as the texture (most lines carry a wink, at least three real
   jokes, each from the fact), one nerd footnote said with relish, two to four first-person lines (a bet, a
   guess, a dare, a nerd confession; present or conditional, never a biography), one opinion, one reaction
   that isn't a sentence of fact, one real question. The answer line and her one sincere line stay plain.
   A line that isn't actually funny is cut, not kept "as the joke"; the floors keep the person present,
   the variety rules keep her from becoming a template.
7. **Check the last ten films:** openers, closes, follow lines and bits must differ. A follow line is
   written fresh from this film, in her voice, at most 8 words, never a stock line.
8. **Concede once, in her voice,** where the ledger is uncertain.
9. **Read it aloud, then direct it:** mark the stress word, where she rests, where the laugh is. Vary
   loudness on the stress word, not pitch. Test any performance cue (a laugh) in the free dry run
   before relying on it (`voice-performance`).
10. **Give the picture and sound their share:** the topic hero reacts to the number in its own way; a half-
    bar rest before her punchline so it lands on the downbeat; a sound gag from the fact (the penny's tiny
    "ting" against the press's heavy "clunk"); hold one beat longer on the absurd detail. The square and the
    "Whaaaat?" stay fixed; character lives around them.
11. **Declare it and scan it:**

```js
export const CHARACTER = {
  take: "a coin that loses money on every strike is ridiculous, and they made three billion a year",
  delight: "the zinc under the copper skin",          // the obsessive detail
  joke: "b2: understatement about the business plan",   // or "none: awe carries it"
  after: "b8: her own reaction after the hop (arithmetic)",
  bit: "none",                                         // or one recurring bit from the bible, never the last film's
};
```

(Illustration only; every film writes its own.) Then `character_check.py`, `tells.py`, and the fresh
character review.

## Guardrails (they win any conflict)

Honest and sourced: a joke never adds a fact, a number or a quote. No invented biography (no past, job,
trip or memory; "I'd have guessed" yes, "when I was a kid" no). Never mentions AI. Never reads a plate.
The film still works muted. No catchphrase; no line in common across films (callbacks are marked
`callback: true` and chosen on purpose). Never smug, never mean, never begging for a follow. The square is
never a character and the brand has no face (CLAUDE.md rule 3).

## Where it meets the other skills

- `human-voice` removes machine habits (and its tells.py still runs); this skill adds the person. Both.
- `narration` writes the lines; it loads this skill and the channel's narrator bible.
- `creativity` supplies the angle and the second frame the joke grows from; this skill supplies who says it.
- `voice-performance` and `voiceover` deliver the reactions (stress, rests, laughs) the lines plan.
- `continuity` logs recurring bits and callbacks; `world-builder` and `audiovisual-director` own the hero's
  reaction and the comic timing on screen and in the mix.

## Tools

- `python3 -I skills/character/scripts/character_check.py films/why-arcade/<slug>/short.js`: NO-TAKE, NO-I,
  NO-STANCE, NO-REACTION, ALL-DECLARATIVE, EVEN-SHAPE, NO-PERSON, SAME-LINE (ERROR), SAME-OPENER,
  BIT-REPEAT (ERROR). `--channel films/why-arcade` gives the channel numbers. The hook runs it on every
  `short.js` write. Fix a flag from the fact and her take, never by sprinkling the words it counts: a stance
  word with no stance behind it is a worse tell than none.
- [references/review.md](references/review.md): the fresh character review.
- The narrator bible: `channels/why-arcade/annika.md` (channel facts stay in `channels/`, CLAUDE.md rule 2).
- Stage checklists: [checklists.md](checklists.md).
