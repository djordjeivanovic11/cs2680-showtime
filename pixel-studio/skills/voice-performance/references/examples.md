# Worked examples: risk, likely symptom, first repair, what it invalidates

Each example is a neutral illustration of a pattern that `scripts/performance_scan.py` or a timing audit finds in real scripts. The scripts here are invented for teaching; no channel or film is named. The "symptom" is a **hypothesis to confirm by listening**, never a finding: the scan and the audits did not hear any audio. A repair is judged by a new take heard in context ([listening-review.md](listening-review.md)).

How the pipeline caches decides what a repair costs. A chunk's cache key hashes its own text, the last 400 characters of the chunk before it, the first 400 of the chunk after it, the voice, model, settings and seed (`voiceover.mjs` line 158; see [provider.md](provider.md) section 3). So:

- editing a chunk's text regenerates **that chunk and both neighbours**;
- joining two chunks regenerates the merged chunk and the neighbours of the join;
- changing `voice_settings`, `seed`, `model_id` or `voice_id` regenerates **every** chunk;
- changing only `pause` values or an authored `{pause}` regenerates nothing (assembly-only) but moves every later timestamp;
- any change that moves timestamps invalidates `timing.json`, captions, the animatic, cue-based scenes, the sound mix and renders until rebuilt; `--assemble` is free when all current chunks exist.

Always run the dry run first; it lists which chunks would be new, with the credit estimate.

---

## 1. A short passage that stands alone

**Script (three one-line paragraphs after an act break):**

> [act:2 "The pump"]
> [b30] So what pushes the water up?
> [b31] Try it yourself. Guess before it moves. {pause 2s}

**Scan:** SHORT_CHUNK (fewer than 10 words, set off by an act gap of 1.4 s, then a 2 s authored pause), STACCATO_RUN.
**Likely symptom:** the passage is generated alone with almost no continuous speech to anchor tone; a short take can differ in pitch, brightness and pace from the long takes around it, and sound like a different, brighter speaker or a fresh announcement. A timing audit shows it as a pace outlier (a short chunk read far faster or slower than the film median).
**First repair:** put the question into the end of the previous thought when the previous paragraph is the same section, or attach the next explanatory sentence so the passage is 40+ words and continuous. Keep the authored `{pause 2s}` after the question; it is the guess.
**Invalidates:** the new merged chunk and its two neighbours regenerate; the whole timeline after it shifts, so captions, cue timing, sound and renders rebuild. Cost is a handful of chunks, not the film.
**Do not:** retake the same short chunk unchanged. The request is identical (same text, context, settings, seed), and the provider says determinism is best effort: you may get a near-identical take.

## 2. A because/so split by a chunk boundary

**Script:** two paragraphs, 360 and 190 characters, with a merge limit of 420.

> [b52] The reservoir sits far below the town, so every drop has to be lifted two hundred metres before it reaches a tap, and lifting is slow work.
> [b53] So the pump runs all night, which is why the tank is only full by morning.

**Scan:** CAUSE_SPLIT: the second passage opens on "So" after a plain 0.5 s gap, and the greedy merge put the boundary where the next paragraph did not fit, not where a thought ended.
**Likely symptom:** the result sounds like a new announcement, not a consequence of the cause just heard; the pitch resets and the "so" stress reads as a topic change.
**First repair:** make the two paragraphs one chunk by making the merge budget fit the thought (raise `merge_short_paragraphs_chars`) or by merging them in the script. If the break is really a new thought, author it: end the first paragraph with `{pause 1s}`, which makes the boundary hard and intended.
**Invalidates:** raising the merge budget changes chunking film-wide: most chunks' text and keys change, so plan a regeneration of many chunks and read the dry-run estimate. Merging two paragraphs in the script, or adding one `{pause}`, touches only that join and its neighbours.
**Precision caveat:** the scan cannot tell a result from a new question opening with "so". Listen to a sample of ten before changing the film-wide setting.

## 3. A run of staccato sentences

**Script:**

> [b80] Guess. Score. Work back. Turn. That's one step.

**Scan:** SAME_LENGTH_RUN and STACCATO_RUN (five sentences of five words or fewer; the human-voice scan flags the same beat from the text side).
**Likely symptom:** each fragment gets its own sentence-final fall, giving a drumbeat of equal-sized falls; a listener reads it as a recited list, and the text-side tells (zinger, fragment stack) are audible as rhythm.
**First repair (script, not setting):** chain it as clauses that carry the reason: "The model guesses, scores the guess, works backward to see which dials were wrong, and turns them a little, and that is one step." Run the human-voice scan again.
**Invalidates:** the beat's chunk and its neighbours; beat markers inside keep their ids so scene cues survive, but their times move.
**Do not:** treat it as a voice problem and spend credits changing a setting; the evidence says the shape is in the text.

## 4. Metronomic silence

**Timing audit:** 36 gaps between chunks; 32 are exactly 0.80 s. Silence between chunks is 4% of the film.
**Scan:** UNIFORM_GAPS.
**Likely symptom:** the pause after a thought that lands is the same as the pause after a throwaway line; nothing is given room, and the listener never gets thinking time after a question the film wants answered.
**First repair:** author `{pause 1.5s}` after the sentence where a result must sink in or a guess is invited. An authored pause replaces the paragraph gap before the next chunk (it does not add to it), so check the gap you intend. Leave other joins alone.
**Invalidates:** nothing is regenerated; `--assemble` rebuilds the narration and `timing.json` for free; the timeline after each pause shifts.
**Limit:** the pipeline cannot lengthen a pause inside a chunk; pauses inside a chunk are the voice's own, shaped by punctuation.

## 5. A question that may be read as a statement

**Script:** "The door?" / "You said blue, didn't you?"

**Scan:** QUESTIONS lists each question with a statement-risk flag (four words or fewer, or not opening with a question word or auxiliary). It also shows whether an authored pause follows.
**Likely symptom:** a falling contour on a question mark, so the invited guess does not sound invited.
**First repair:** listen first. If it falls, restructure so the question opens with a question word ("Which one opens, the door or the window?") or end the paragraph on the question with a `{pause 1.5s}` so the silence does the asking.
**Invalidates:** one chunk and its neighbours.

## 6. A term the voice has to guess

**Scan:** NO_ALIAS WARN: an acronym ("GPU"), a model-style name with digits ("4K"), a decade ("1980s": the normalizer has no rule), a symbol or unit ("GB/s"). INFO for plain proper nouns and four-digit numbers read as years.
**Likely symptom:** letters read as a word, a year said for a quantity ("1994 tokens" as "nineteen ninety-four"), a name stressed on the wrong syllable.
**First repair:** find the intended pronunciation in a primary source (a pronunciation dictionary, published IPA, the owner or organisation's own recording); put a respelling alias in `voice.json` (`"GPU": "G P U"`); for a quantity, write it as said in the script ("fifteen hundred tokens"). Listen to the retaken chunk.
**Invalidates:** only chunks containing the word, plus a neighbour when the word is within 400 characters of the join.
**Limit:** an alias is a respelling in the text. Letter-by-letter respellings change rhythm. An alias can instead be inline IPA (documented for v4; see case 11 and [provider.md](provider.md) G5).

## 7. A homophone

**Script:** "They rode up a tower." A recogniser heard "wrote".
**Likely symptom:** the viewer hears the wrong verb, which in a film about writing is a real mis-hearing. No alias can fix it, because the captions come from the script and would then disagree with the voice.
**First repair:** reword ("They climbed a tower"). Do not respell.
**Invalidates:** the chunk and both neighbours, captions change with the script.

## 8. A stress the direction cannot reach

**Plan:** `audio/performance.md` says the key word is "still" in "The new token still reads the old notes."
**Reality:** the pipeline has no per-chunk direction field and rejects square-bracket audio tags in the script ([provider.md](provider.md) G1), so the plan cannot be sent to the generator.
**Likely symptom:** the voice stresses "new" or "old" instead; the claim stays true, but the point lands softly.
**First repair:** put the word to be stressed last in its clause ("...and the new token still reads them") so the natural stress lands there; one retake with the changed text; then listen. After two failed attempts, accept or rewrite the sentence's claim; do not keep paying.
**Invalidates:** one chunk and its neighbours per attempt.

## 9. A fast hook

**Timing audit:** the first act reads 15% faster than the rest of the film and the first 16-word chunk reads 25% faster.
**Likely symptom:** the opening, which has the most to prove, feels rushed.
**First repair:** a hook of short sentences gets read quickly; first lengthen one sentence with its reason so the opening carries a clause. If still fast after listening, trial `speed` below 1 on one audition passage.
**Invalidates:** a `speed` change regenerates every chunk. Audition it on a passage in a small test film before touching the real film.

## 10. A mixed word that vanishes

**Signal:** the dry narration is clear; a loudness or ducking check on the final mix is not.
**First repair:** `score-and-sfx` level or cue placement. A mix repair does not regenerate speech and does not change `timing.json`.
**Invalidates:** the mix and the render only.

## 11. Wrong stress in another language

**Film:** `films/tests/drasko-u-mlecima`, Montenegrin verse (Njegoš) on `eleven_v4` with `language_code: "sr"`.
**Owner heard:** "dužde" stressed on the second syllable (the dictionary has dȕžd, so the stress belongs on the first), and the imperfect "pojahu" drawn out "in this long way".
**Cause:** the model guesses stress for archaic forms and names. A first IPA draft that marked vowel length (`ː`) would have made it worse, because the voice turns a length mark into a stretched, stressed-sounding vowel.
**First repair:** `research/accents.md` lists about forty risky words, each with its dictionary lemma accent (Wiktionary, dated), beat, speaker, a stress-only IPA such as `/ˈpojaxu/`, and a confidence; names that appear in every chunk and words no source has are marked "ask owner". Three accent-test clips (one per speaker) went to the owner before the whole list went into `voice.json`.
**Invalidates:** only the chunks containing an aliased word, plus a neighbour within 400 characters of a join. A name in every chunk invalidates the film, which is why it waits for the owner's ear.
**Limit:** whether inline IPA moves the stress without making this voice sound foreign was unheard when this was written (2026-11-08). Record the owner's verdict here and in [provider.md](provider.md) G5.

## Settings changes are the last lever

A change to `stability`, `speed`, `seed`, model or voice regenerates the whole film and is a decision about the *voice*, not one passage. The provider documents voice choice as the strongest control, then model, then settings, and does not document which settings the current model honours ([provider.md](provider.md)). Use script, chunking and authored pauses first; audition any setting on one 60-90 second passage in an isolated test film, compare heard takes at matched level, and keep a record in `audio/performance.md`.
