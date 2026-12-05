# Worked examples: intervals where voice, picture and sound meet

Neutral illustrations built from recurring defect types. The films, times and words are invented; every
example has the same shape: the interval, what the viewer sees and hears, why meaning is lost, the smallest
causal repair and its owner (line, picture, order, cue, cut or mix), and what the repair invalidates. Use
them to recognise a pattern in a real interval, then confirm it in the actual artifact. Times are offsets
from the cue word's onset in `audio/timing.json` at 30 fps; the tolerances come from the `teaching` skill's
picture-and-voice table and the project's QA, and are production heuristics.

## 1. The object arrives on its noun and leaves before the clause ends

- **Interval:** a beat of 4 s: "A pebble gets dropped, and it splits into two halves." Word "pebble" at 10.08 s,
  "splits" at 10.9 s, "halves" at 11.6 s.
- **Sees and hears:** the frame at 10.0 s is empty; the pebble appears at 10.1 s, splits by 10.8 s, and the two
  halves are on screen at 11.0 s with the first half already moving off.
- **Why meaning is lost:** the noun and the object arrive together, so the viewer finds the object while the voice
  is already on the verb. The whole before-state is visible for under a second, so "it splits" has no starting
  picture to compare with.
- **Smallest repair, owner cue:** put the pebble in place about 0.5-1 s before "pebble" (about 9.3 s) and
  start the split on "splits". If the shot cannot spare the time, owner order: lengthen the pause before the beat.
- **Invalidates:** the scene's cue and the sound cue on the split; not the script, not the voice.

## 2. The number is spoken before it can be read

- **Interval:** "In that time it could do about eighteen sums." "eighteen" at 20.4 s.
- **Sees and hears:** at 20.5 s a meter is still filling and has no readout; the readout appears at 21.6 s,
  after the sentence has ended.
- **Why meaning is lost:** the ear gets a figure the eye cannot place for about 1.1 s (33 frames); the viewer
  either hunts for it or keeps the word without the picture. A sentence that carries the beat's key number
  must not trail its picture by more than 4 frames.
- **Smallest repair, owner cue (or shot):** land the readout on the word (`w:eighteen`), and keep it up 1.5 s
  past the next cut. If the meter needs 2 s to fill, owner line: say the number after the fill ends.
- **Invalidates:** the shot's timing and any sound hit tied to the readout; the number's source stays valid.

## 3. The voice offers two options; the screen offers three

- **Interval:** a guess box with A, B and C. Voice: "First? Tenth?" (2 s), then the answer.
- **Sees and hears:** the correct option C is on screen and unspoken; the pointer reaches A one second after
  "First?" The half-watcher who only listens never learns a third option existed.
- **Why meaning is lost:** the guess only teaches if the viewer's candidate answers are the ones in play;
  the correct one is the one the ear never receives, and the pointer trails the words.
- **Smallest repair, owner line:** read all three options in the order the pointer visits them. Then owner
  cue: pointer on each option on its word, with the answer after a still 1.5-2 s hold.
- **Invalidates:** the narration chunk for that beat (new audio, timing, captions, mix) because the words
  changed; a cue-only fix would leave it unchanged.

## 4. The picture and the voice name one thing with two names

- **Interval:** voice: "How much it holds is its capacity. How fast it moves is its rate." On screen, two
  dials labelled SPACE and SPEED; a persistent reminder card covers the left dial's rim.
- **Sees and hears:** the eye reads SPACE / SPEED while the ear gets capacity / rate. The reminder card
  hides part of the dial the sentence is about.
- **Why meaning is lost:** two names for each thing double the vocabulary the viewer must reconcile, and the
  occluded dial removes the very object the clause names.
- **Smallest repair, owner picture:** relabel each dial with the spoken term, appearing on its word, and move
  the reminder card off the dial. If the picture word is the better one, owner line instead: say the picture's word.
- **Invalidates:** the label art and any caption file; the script only if the line changes.

## 5. A heading announces an idea the voice has not reached

- **Interval:** voice, 590-598 s: three sentences about a small example; the section heading "THE SAME
  METHOD, BIGGER" is on screen from 590 s; the voice first says "the same method" at 600 s.
- **Sees and hears:** the heading names the next idea about 10 s before the voice does, over a picture of
  the old example. The second picture the voice calls "beside" the first is not yet in the frame.
- **Why meaning is lost:** the viewer reads the heading as the answer to a question not yet asked; the
  comparison the voice makes has only one side on screen.
- **Smallest repair, owner cue or cut:** bring the heading in on "the same method"; keep the first example
  on screen beside the new one so the comparison has both sides.
- **Invalidates:** the sequence's card cue and the framing of the next shot; not the voice.

## 6. The result and the next question share one hold

- **Interval:** the answer to a question ends at 40.2 s ("it only memorised"); the next question starts at 42.6 s.
- **Sees and hears:** the picture the answer needed (a second panel) is still half drawn at the answer; the scene
  changes 2.4 s after the last word.
- **Why meaning is lost:** the line lands but the picture is unfinished, then the picture leaves; the eye gets
  neither the confirmation nor the time to hold the result.
- **Smallest repair, owner order:** finish the panel by the last word, hold it 1-1.5 s with one transient sound, then
  change the question. If the voice must hurry, owner line: shorten the answer.
- **Invalidates:** the shot's length and the cut; the sound cue sheet if the hold moves a hit.

## 7. A passing interval: the place arrives on its word

- **Interval:** "They crossed the ocean to America." "America" at 12.86 s.
- **Sees and hears:** at 12.0 s a ship alone on open water (nothing else to look at while "crossed the ocean" is
  said); at 12.9 s a harbour skyline and its name sign appear as the word ends.
- **Why it passes:** one new thing per clause, the picture event lands on the landing word, no other mover at
  that moment, and the sign adds a spelling the voice did not need to say.
- **Use:** check a passing interval the same way as a failing one, so the sheet's evidence is symmetrical. A
  pass still needs playback to confirm the sound and the pace.
- **Invalidates:** nothing; record it so a later cue edit does not move it.

## 8. A verdict on the wrong artifact

- **Interval:** the review sheet quotes "total 11:29 (estimated at 150 wpm)"; the encoded film is 11:03.
- **Sees and hears:** flags such as HOLD and DENSE are located by an estimate; a rewatch of "0:23-0:38"
  looks at the wrong beats; a mix is older than the cue sheet it should implement.
- **Why meaning is lost:** a reviewer can pass or fail the right words against the wrong picture times, or
  review a sound that no longer matches the current plan.
- **Smallest repair, owner process:** re-run the attention map and the screening sheet from the current
  `audio/timing.json`, regenerate the mix after the last cue change, and record hashes in the report.
- **Invalidates:** every finding time derived from the old file.
