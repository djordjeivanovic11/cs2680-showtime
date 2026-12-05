---
name: human-voice
description: Make every word a viewer reads or hears on a Why Arcade film sound like a person - on-screen lines (plates), the light narrator's spoken lines (speech rhythm), captions, titles, covers and comments that are short, specific and never in an AI rhythm. Use with the narration skill for every beat sheet and caption revision, for every title, cover line, caption and hashtag set, whenever the words sound machine-written, templated or flat, and when reviewing any of them. The tells.py scanner reads short.js plates and captions.md (and the spoken lines from a one-per-line text file), and the fresh-ear review applies.
---

# Human voice (on-screen words and captions)

**The goal:** a viewer never once thinks "a machine wrote this". A Why Arcade film has two kinds of
words: the ones a viewer reads (the plates over the picture, the live number's label, the cover line, the
caption) and the ones they hear (a light narrator, voice Annika, 6-10 short lines). They must read like the best friend who just found something out and is showing you,
exact, plain, a little amused, never smug. This skill owns how the words sound; `narration` owns the
workflow and format, `teaching` owns whether they teach, `attention` owns whether they hold.
Load it with `narration`, always.

## Spoken lines (the narrator)

Speech has its own rhythm, and a line that reads well can sound like a model when said. Write each line
as you would say it to a friend who is looking at the same picture: contractions, one thought, short
and uneven sentences, a reaction first ("huh, it's slower than you'd think") and then the "because".
Never read the plate aloud, never a list, never announce ("here's the surprising part"), never the same
opening twice in a film or in two films running. Say it aloud before it goes in; a line you stumble on
is the line to rewrite. Run `tells.py` on the lines (put them one per line in a text file until the
scanner reads `say` in `short.js`; it reads plates only today) and fix each flag from the fact, not with
a synonym. The ear reviewer reads the lines alone, then hears them.

## Why it still matters

Viewers detect machine words in seconds and trust them less, and platforms judge a one-operator channel
for looking mass-produced. Written or spoken, the tells are the same family.

Viewers detect machine text in seconds and trust it less, and platforms judge a one-operator channel
for looking mass-produced. In a plate of five words the tells are different from a script's: not rhythm
over minutes, but the same shape in every film (the same hook, the same "X is not Y, it's Z", the same
closing zinger), stock hype, a question on every plate, a plate that narrates the picture. The
machine sound lives in repetition and habit, not in vocabulary.

## The method, for 60 seconds

1. **Start from the material.** Each plate begins from a ledger fact, the number, a named thing or a
   real objection, and says something specific about it ("a dollar falls 6.5 inches before you close
   your hand"), never a generic frame ("the surprising truth").
2. **Say it the way you would say it to one person.** Contractions, the word you actually use ("pops",
   not "cavitates", unless the term is the point). Short because plates are short, not because short
   sounds punchy. A plate is a claim, a question, a label, or a number; where it holds a reason, keep
   the "because" in it.
3. **One spine, said before drafting:** "X looks like Y, but Z, because W." Every plate follows from
   the one before for a reason; read the plates top to bottom as one telling.
4. **Ask rarely and mean it.** One real question by 3 s; at most one more at the turn. Most plates
   tell. A question the next plate answers in two words is not a question.
5. **Have a stance.** One plate says what is odd, funny or uncomfortable about the fact, in your voice;
   concede what is uncertain once, with its source cue. No hedge on every claim. Since plates shrank
 the stance lives mostly in the spoken lines: the `character` skill owns it.
6. **Vary the shape across the channel.** Never the same opener, the same number plate or the same last
   line twice running; `tells.py --channel` and the continuity skill check it. Repeated plates inside
   a film are only the loop's opening line.
7. **Captions and titles are the same voice**, written for their platform: line 1 is the question or
   the claim with the topic noun, then one specific sentence, the source of the number, few hashtags.
   No "you won't believe", no "in this video", no list of adjectives, never a mention of AI.
8. **When a scan or reviewer flags a line, rewrite the beat from its fact.** Never swap in a synonym.

Draft from these rules, never from a ban list (a banned phrase in a prompt primes it).

## Tools

- `python3 skills/human-voice/scripts/tells.py films/why-arcade/<slug>/short.js` scans the plates
  (one line per beat); the same for `captions.md`. Lexical and habit rules, repeats inside the film
  and (with `--channel`) across the channel; rhythm rules are skipped for plates. ERROR: rewrite.
  The hook runs it on every write of those files.
- [references/ear-review.md](references/ear-review.md): a fresh reader marks every line that sounds
  written by a model and names the habit (works on plates: give them the plates and caption only).
- [references/tells.md](references/tells.md): the catalogue. For reviewers and the linter, not writers.
- [references/craft.md](references/craft.md), [references/examples.md](references/examples.md) and
  [references/research/](references/research/) hold the evidence.
- Stage checklists: [checklists.md](checklists.md).
