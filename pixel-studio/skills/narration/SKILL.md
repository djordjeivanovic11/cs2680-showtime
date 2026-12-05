---
name: narration
description: Write the words of a Why Arcade short - the beat sheet's plates (films/why-arcade/<slug>/short.js), the narrator's spoken lines (the `say` field, Annika) and the publish captions (captions.md) for Instagram, TikTok and YouTube Shorts. The film is music, sound effects, a light narrator and words over lit pixel art: plates are short labels that work muted, the lines react and give the because and never read the plates. Use for every new film's beat sheet, every revision, every caption set, and whenever on-screen words sound AI-written, templated, too dense or missing the number. Always load the human-voice skill with it.
---

# Narration (the writer of the plates, the narrator's lines and the captions)

Why Arcade films are about 60 seconds, vertical, with music, sound effects, on-screen words and a
**light narrator** (voice Annika). This skill writes three artifacts: the beat sheet's plates,
the narrator's lines and the captions. `voiceover` and `voice-performance` handle the
light narrator's voice.

Load `human-voice` (how the words sound), `character` (who is talking: her take, reaction and wit, from
`channels/why-arcade/annika.md`), `creativity` (the angle and the cut), `teaching` (one idea per beat),
`attention` (the clock) and `continuity` with this skill. The brief and the claim ledger (`research/ledger.md`) come first: no plate
states a fact the ledger does not hold.

## The artifact: `short.js`

`films/why-arcade/<slug>/short.js` default-exports `{ title, bpm, beats: [...] }`; each beat is
`{ id: "b1", plate: ["line one", "*key* word"], say: "optional spoken line", meter, scene, ... }`
(`say` is being added to the toolkit; the lines are generated through `voiceover` and mixed by
`score-and-sfx`'s `short-mix.mjs` with the music ducked under the voice; format and timing rules in
`toolkits/pixel-space/runtime/beatsheet.js`). `node toolkits/pixel-space/tools/beatsheet.mjs <film>`
writes `audio/timing.json` and `beats.md`: a beat's length comes from its words (reading time snapped to
the music's beat grid), so the writing sets the clock. Write plates, then run it, then read the table.

## How to write the narrator's lines (`say`)

Write the plates first (the film must work muted), then the lines.

1. **Annika tells the whole minute.** A line on most beats, resting at the number, the hop and
   the close. **Pace for new films: about 3.2-3.7 words a second** (owner widened it from 3.5), so about **170-200 words** for a
   60 s film: set `voice: { speed: 1.12, tempo, gap: 0.12 }` in `short.js` and tune
   `tempo` on the free dry run until the measured pace sits in the channel's `narration.target_wps`
   (`channel.yaml`). Films already voiced keep their pace. Each line is a friend reacting ("wait, that's
   slower than a walk") or giving the because ("because the air has nowhere to go"), in speech rhythm:
   contractions, short sentences, one thought.
2. **Never duplicate a plate.** Not the same words, not a paraphrase, not the number read out when the
   plate shows it. If plate and line say the same thing, cut the plate or rewrite the line.
3. **The line points where the picture points**, lands just after its plate, and never talks over a
   dense run of fast changes; the voice rests while the number lands and the square hops (the
   "Whaaaat?" plays alone).
4. **Spoken numbers are written as said** ("four thousand eight hundred kilometres", "a tenth of a
   second"), the name once; no abbreviations or symbols the voice would misread.
5. **No line before the hook plate has landed (about 1-2 s in); the share line may be spoken once**,
   never also read from its plate.
6. Plates shrink to the question, the number and a few labels; run `tells.py` on the lines too.
7. **Pay the question by 80%.** Mark the beat whose line answers the exact question in one plain
   sentence with `answer: true`; it and the number plate land before 80% of the film. An interesting fact
   nearby isn't an answer. `short_map.py` checks it (ANSWER), plus a re-hook at least every 7 s (REHOOK).
8. **The follow test:** when the film's `follow.arm` is `line` or `door`, the close beat carries
   one spoken line of at most 8 words: a reason to follow that's true, written fresh from this film in
   the narrator's voice and never a line another film speaks (`character_check.py` SAME-LINE), or for
   `door` tomorrow's question, only when that film is rendered and scheduled. Never "follow for more",
   never a hidden answer, never an arrow at the platform's buttons.

## How to write the plates

1. **Spine first** (human-voice): one sentence, "X looks like Y, but Z, because W". Then the route:
   hook, question, setup, turn 1, escalation, number, turn 2, share line, close
   (editorial-director owns the route).
2. **Plates are claims, questions, labels or numbers.** At most 7 words a line and 3 lines (the
   tool's hard limit); aim for at most 6 words in 2 lines of 3, `*emphasis*` on one key word, no colour,
   no box. Total about 55-75 words; 12-20 plates; one idea each.
3. **Plate before picture.** The plate appears 0.3-0.5 s before the event it names, over where the eye
   is, never covering the live number or the hero's face.
4. **First plate = the promise**: the topic noun and, where it fits, the number or "your ..." in it,
   readable with the sound off on frame one (the narrator may add to it, never replace it). A question is open by 3 s.
5. **Words add what no pixel can**: the name, the because, the number's meaning, the stance. Never a
   caption of the picture. No list, no quote card, no transcript sentence with commas.
6. **The live number** (`meter`) and its label (1-3 words, unit visible) are written with the beats; its
   end value is the film's one exact number; the number plate carries a source cue ("NASA, 2019"), held
   about 3 s.
7. **The share line** is the last plate: one full plain sentence with its because, standing alone. The
   close then collapses into the square; the first plate returns on the loop.
8. **Never templated.** Rotate the hook type (number, question, test, reversal), the meter and the
   structure; check against the channel's earlier `short.js` files (`tells.py --channel`).

## Captions: `captions.md`

Per platform, written for it, never pasted (virality skills own the platform detail): Instagram (line 1
the question with the topic noun, one specific sentence, at most 5 hashtags), TikTok (the searchable
question first, 3-5 hashtags), YouTube Shorts (title under 40 characters, topic noun first, line 1 of the
description repeats the question and gives the number's source). Never "AI", never bait, never "in this
video". Same voice as the plates.

## Check before it moves on

```bash
node toolkits/pixel-space/tools/beatsheet.mjs films/why-arcade/<slug> --check   # plate limits, timing table
python3 skills/human-voice/scripts/tells.py films/why-arcade/<slug>/short.js --channel   # AI tells, repeats (plates and say lines)
python3 skills/human-voice/scripts/tells.py films/why-arcade/<slug>/captions.md
python3 skills/attention/scripts/short_map.py films/why-arcade/<slug>      # change interval, LATE-Q, DENSE
```

`lint_script.py` reads narrated `script.md` only; it has no short-form mode, use the four commands above.
Then a fresh reviewer reads only the plates and captions (sound off) and says what the film claims and
why, and a second reads the lines alone for speech rhythm (teaching, ear-review). Voice credits are
never spent here: that is the `voiceover` step, with the estimate and the owner's yes.

References still useful: [clarity-rubric](references/clarity-rubric.md),
[hooks-and-structures](references/hooks-and-structures.md) (hook and structure families to rotate; adapt
to plates), [ai-tells](references/ai-tells.md), [plain-spoken-style](references/plain-spoken-style.md).
