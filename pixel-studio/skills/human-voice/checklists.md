# Human-voice checklists

The text the human-voice hook injects (`scripts/human-voice-hook.mjs`). The `compass` section goes
into every session and subagent. Each `stage:` section goes in the first time an agent writes
that stage's file in a session. Separately, every write of a `script.md` or Shorts plan is scanned
by `scripts/tells.py`, and new hits are reported back to the writer.

Keep these sections **positive**: say what a person does, not which phrases to avoid. Naming a
phrase in a writer's prompt primes it (references/research/ai-tendencies.md §7). The catalogue of
tells lives in `references/tells.md`, the linter and the reviewer, never here.

## compass

HUMAN VOICE COMPASS (Why Arcade; full method in skills/human-voice/SKILL.md). Every word a viewer reads (plates over the picture, the live number's label, the cover line, the caption, the title) and hears (the light narrator's 6-10 short lines, Annika) must sound like the best friend who just found something out and is showing you. Viewers recognise machine text within seconds and trust it less; a one-operator channel is also judged for looking mass-produced. Before you call a beat sheet, caption, title or explanation done:
1. Start from material: each plate begins from a ledger fact, the number, a named thing or a real objection, and says something specific about it.
2. Say it the way you would to one person: the word you really use, contractions, a claim, question, label or number per plate, with its "because" where it holds a reason.
3. One spine before drafting ("X looks like Y, but Z, because W"); read the plates top to bottom as one telling, each following from the last.
4. Ask rarely: one real question by 3 s, at most one more at the turn; most plates tell, plainly.
5. Have a stance: one plate says what is odd or funny in the fact; concede what is uncertain once, with its source cue.
6. Vary the shape across the channel: no favourite opener, number plate or closing line twice running, nothing borrowed from an earlier film unless it is a deliberate callback.
7. Captions and titles use the same voice: line 1 the question or claim with the topic noun, one specific sentence, the source, few hashtags; never bait, never "AI".
8. When a scan or reviewer flags a line, rewrite the beat from its fact; never swap in a synonym.
Self-judged naturalness is worthless: run `python3 skills/human-voice/scripts/tells.py <short.js or captions.md>` and a fresh ear reviewer (skills/human-voice/references/ear-review.md).
Spoken lines use speech rhythm (contractions, one thought, uneven short sentences, a reaction then the because), never read a plate, and get the same scan and a read-aloud. Before writing or revising a beat sheet, narrator line, caption, title, cover line or any on-screen word, load the `human-voice` skill with the Skill tool, together with `narration`.

## stage: idea

- Write the spine now, in one sentence: "X looks like Y, but Z, because W." If you cannot, the research is not done.
- Write the title as you would say it to a friend: a lowercase "why" question naming the everyday thing, under 40 characters, no bait.
- Note the specific material each turn rests on: the ledger fact, the number, the named thing, the objection a real viewer would raise.
- Pick the film's shape so it differs from the last three films (hook type, number plate, closing line); write down the openers and closers you will not reuse.

## stage: script

(The beat sheet `short.js`: its plates are the words.)
- Tell the film out loud in two sentences to a friend first, then shape that telling into plates; do not compose plate by plate from a blank page.
- Each plate: a claim, a question, a label or a number; at most 6 words; the "because" kept where it carries the reason. No plate describes what the picture shows.
- At most two questions in the film. No zinger pair ("X does A. Y does B."), no "not X, it is Y" shape, no stock hype.
- The last plate is a full plain line with its because that a viewer can repeat alone.
- Run `python3 skills/human-voice/scripts/tells.py films/why-arcade/<slug>/short.js --channel`. Fix each ERROR by rewriting its beat from the fact, at most three tries per beat, then ask for a fresh draft.
- Read the plates aloud top to bottom: mark every line you would not say to a friend.
- Narrator lines (`say`, 60-90 words): say each aloud; run `tells.py` on them (one per line in a text file; the scanner reads `.js` plates only today); no line repeats a plate, opens like another line in this film or the last film, announces a surprise, or lists.

## stage: shots

- The picture shows and the plate adds what no pixel can (the because, the name, the number's meaning). If the plate still makes sense with the picture covered, it is describing it: cut or change it.
- On-screen words are labels, claims and numbers, never a transcript or the closing line repeated.

## stage: packaging

- Titles, captions, covers and hashtags get the same voice: specific, plain, one claim with its number, no hype words, never "AI", never "in this video".
- Each platform's caption is written for it (line 1 the question with the topic noun), not pasted; scan `captions.md` with `tells.py`.
- A re-cut short has its own plates and caption, not the film's lines cut.

## stage: review

- Run the ear reviewer (`references/ear-review.md`) in a fresh context with only the plates, the narrator's lines and the caption (and the film, sound off, then with the voice); for the lines, mark what sounds read rather than said. It marks every line that sounds written by a model, names the habit, rewrites the three worst, and writes back the spine in one sentence. A spine that differs from the brief's is a coherence bug.
- `tells.py` must show no ERROR; every WARN fixed or justified in the review note.
- "It sounds fine to me" is not evidence. The scan, the ear reviewer's marks and a read-aloud are.
