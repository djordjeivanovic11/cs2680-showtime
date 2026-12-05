# Why Arcade: the film format

The format every Why Arcade film follows: about 60 seconds, vertical, one question, one live number, two turns, a seamless loop, music and effects from frame one, and a light narrator (Annika) who gives the reaction and the "because" without reading the plates. Plates stay short labels (claim, question, label, number) so the film still works muted; the narrator carries the reaction and the because. Music, effects and the "Whaaaat?" stay.

Some numbers below are SET targets (our decision, to test), not facts about the world: change one only when your own results say so. Never take from another channel: their name or "8-bit", VCR words, plate box, characters, topics-as-a-list, or wording.

## 1. The share-first cut: this overrides section 2 where they differ

The first films reached strangers, then went flat: few shares, a drop after the hook (setup too early) and a cliff at the outro. This cut fixes those.

| Time | What happens | Rule |
|---|---|---|
| 0-1 s | the payoff picture or the viewer's test already happening; the question plate (6 words or fewer); the live number with the square | Open on the surprising thing, never on setup. |
| by 5 s | the first twist, shown and said ("you have a hole in your vision right now") | No setup in 3-10 s: hook, twist, then the because. |
| every 7 s or less | a re-hook: a new question, a turn, a reveal or the number (mark `turn: true` / `reveal: true`) | `short_map.py` REHOOK. |
| about 55-65% | the exact sourced number lands; the square hops with "Whaaaat?" | One number. |
| by 70% | the answer to the exact question in one plain sentence, said and carried on screen (`answer: true`) | A nearby fact isn't an answer. |
| right after the payoff | one true reason to follow, at most 8 words, on a beat marked `follow: true` ("a new why every day") | About 35% are still there; about 5% are at the end. Never bait. |
| last 15-25% | the second twist or the scale-up, ending on a line that flows into frame one | No wind-down, no outro: the collapse is squeezed into the loop seam (under 1 s). |

- **The look is the owl's, every film**:
  lit 3D (SDF) with glowing sources, bloom, particles and depth; **one rich dominant hue** (never a pale or washed-out
  sky; deep colour with warm light against it); **a hero with a face** that reacts, in close-ups that fill the frame;
  low and dramatic camera angles; every frame something you'd stop on. No flat backgrounds with a small object, no
  grey-on-pale scenes, no empty half-frames. Gate: put the film's keyframe sheet beside the owl's before voicing and
  rendering. If it isn't as eye-catching, fix the world first.
- **Length 40-50 s.** Annika at 3.5-3.7 words a second (`voice.speed` 1.12, `tempo` tuned on the dry run), about
  130-160 words.
- **The topic** has one "wait, what?" a stranger sends, or a test they try on themselves. If most people already
  know the answer, drop it (the owl: everyone knows owls turn their heads). Universal first: the body, money,
  everyday things, mysteries. A trend only when the why surprises non-fans (fan trivia does worst).
- **Our targets per Reel** (ours, not Instagram's): skip rate under 25%, shares 0.5% of reach or more, average
  watch at least 60% of the length. A Reel that hits the share target is the likeliest to get a second wave.

## 2. The Why Arcade film: second by second (about 40 s)

Frame rate 30 fps native with a 60 fps option for the score and camera (decide at build). Canvas 360x640 x3 to 1080x1920. All plate and meter text lives in the safe area (section 5).

| Time | What the viewer sees and hears | Rule |
|---|---|---|
| 0.0 (frame 1) | the hero and the world already moving; the plate already on screen with the claim or question; the meter already at its first value; a short sound mark on frame 1 | The promise is a picture, not a title card. The topic noun is in the first plate (search words). No logo animation, no fade-in, no black frame. |
| 0.0-1.0 | the hook plate, 3-6 words, the number or the "your ..." in it; the camera starts moving | Skip rate is judged on the first 2-3 s (Instagram), so something changes at 0.5 s (a zoom, a reaction, a meter jump). |
| 1.0-3.0 | the question: "WHY ...?" or the test ("HOLD YOUR BREATH WITH ME"); the hero reacts; first sound effect on the reaction | The question is open by 3 s. A guessable question ("Which is bigger?", "How long can you last?") on screen with the options drawn. |
| 3-9 | setup: one dive or one close-up that shows what the thing is made of; a plate each 2.5-3 s | One new idea per plate. Show it, then the plate names it. |
| 9-16 | the mechanism, steps one and two; the meter climbs | Each step is a picture change plus a plate. No step is only text. |
| 16-20 | the turn: the thing you assumed is wrong (white flash, hard sound drop, or hero's face changes) | One real surprise by the midpoint. This is the re-hook: a new question, not new scenery. |
| 20-28 | escalation to scale: the crowd or the zoom reaches the big number; peak of the film by about 24 s (60%) | The best moment is before the 70% mark, not at the end. |
| 28-34 | the exact sourced number lands: plate with the number and a source cue ("NASA, 2019"), an accent sound, the meter freezes on it | Held 3 s with the picture still moving behind it. One number only. |
| 34-37 | the sendable line: a final plate the viewer can repeat to a friend, or the test result ("HOW LONG DID YOU LAST?") | This is the share line; it must stand alone. |
| 37-40 | the collapse close (about 3 s), the last frame is the first frame; sound resolves on the downbeat | No "the end". The loop is seamless so the replay is the hook. |

Total plates 9-12; total words 55-75; one meter; 6-8 world changes at most; zero cuts to black.

## 3. Plate rules

- **Words per line:** at most 6 words in a plate, in 2 lines of 3 or fewer (identity allows 7). One yellow key word.
- **Hold time:** 0.5 s per word, minimum 1.8 s, so 6 words = 3.0 s. A number plate holds 3 s even if it is 2 words.
- **Change rate:** a plate or a meter jump or a camera event every 1.5-3 s; never two plates changing in the same 0.5 s.
- **Order:** the plate appears 0.3-0.5 s before the picture event it names, never after. The plate says the new word, the picture shows it.
- **Place:** over the area the eye already is (the hero), inside the safe area, never covering the meter or the hero's face.
- **Plates and the narrator never repeat each other:** the line does not read the plate aloud and the plate is not the line's caption. The plate gives the label or number, the line gives the reaction or the because. Cut the plate, not the line, if both say the same thing; muted, the plates and picture alone still carry the answer and the number.
- **Words, not captions:** plates are not a transcript. Each is a claim, a question, a label of the thing moving or a number. No full sentences with commas.
- **Source cue:** the payoff number carries a source cue (3 words). Every film does it: trust is a recommendation signal.
- **Text is a hook, not a slide:** no list of facts, no quote card.

## 4. The meter (the score)

- One meter, top right in vt323 with glow, label 1-3 words naming what it counts (BLOOD CELLS, METRES DOWN, MPH, YEARS).
- Five types: a **climb** (cell count 1 to 1,155), a **countdown or fall**, a **zoom factor** (x1 to x34,000,000), a **real-time clock the viewer runs** (breath stopwatch), a **"since you hit play" counter** (blood cells 3,000,000 to 65,400,000). Prefer the last two when the topic allows: they make the viewer part of the film.
- The meter is on screen from frame 1 and visibly changes at least once every 0.5 s while it is climbing; it freezes on the payoff number when the number plate lands (about 80% of the film).
- It is not decoration: if the meter could be removed with no loss, the film has no number yet.
- The meter's end value equals the film's one exact number, or the film's number is the ratio of start to end.

## 5. Sound rules

- Sound from frame 0 (an accent sound on the hook and on the payoff). Music in the 100-130 BPM identity band.
- A transient sound locked to every plate change, reaction and meter jump (about 2 events a second, including the beat). Vary the sound; a repeated whoosh stops working (attention law 4).
- Keep one deviance: a drop to near-silence, a stinger or a pitch change at the turn (16-20 s) and the number landing. A max of 3 per film.
- Mix for a phone speaker: energy at 0.5-3 kHz, -14 LUFS integrated, true peak below -1 dBTP.
- Light narrator: Annika's lines sit on the beat after the plate lands; music ducks under the voice and comes back on the bar; the "Whaaaat?" and the brand sounds play with no voice over them. No lyrics. Music resolves on the loop point and restarts the first beat, so the end and the start are one bar.
- Sound is a source of the hook: the first 3 s carry 5-6 events.

## 6. The loop

- The ending device lasts about 3 s and the freeze-frame picture is the film's opening frame, not a title card.
- The last frame equals the first frame (pixel difference under 6 of 255); the first plate re-appears on the replay.
- The replay should reward: one object on screen in the last 2 s reads differently once you know the answer (the number is now in the opening plate and means something).
- Looping inflates Instagram views (rewatches count since Aug 2024): judge on reach, average watch time and the retention chart, not views.

## 7. What makes a topic work

A topic passes when it clears four of five (the pillars apply first):

1. **A familiar thing in three words** ("your knuckles", "a salt grain", "a flamingo"). The viewer knows the object before the film starts.
2. **One exact number that surprises as a ratio** (1,000,000 atoms wide, 10 moons wide, 2.4 million a second, 0 pain sensors) and has a primary source.
3. **Something the viewer can do or notice in 5 s** (hold, close an eye, press a tongue to the roof of the mouth, count the seconds between thunder and lightning). Body and self-test first.
4. **A mechanism the camera can travel through** in one dive or one crowd (scale, a crowd of 300 things, a path).
5. **A line worth sending**: one sentence that gives the viewer something to say.

Weak topics (the usual losers): abstract mechanisms with no body or daily-life link, object chains with numbered steps, a number that does not surprise.

Rotation: no two films in a row in the same pillar; each pillar at least once in six films; one participation film in every four.

## 8. Title, cover and caption per platform

Films must work muted (plates and picture carry the topic), so the plate text and caption carry the topic; the narrator adds the because for viewers with sound.

**Instagram Reels** (virality-instagram)
- Caption line 1 = the hook as a question or claim with the topic noun ("Why your knuckles pop"); line 2, a short sentence; at most 5 hashtags; no links.
- Cover: the hook plate and the hero inside the central 3:4 of the 9:16 frame, 7 words or fewer; one cover style across the grid.
- Length 38-45 s in the 45-60 s sweet spot's neighbourhood; test 55-60 s later. Under 3 min always.
- Trial reels once eligible (200+ followers on a professional account per 2026 guides): test only the first 2-3 s, body identical.

**TikTok** (virality-tiktok)
- Caption line 1 = the searchable question; 3-5 hashtags; no engagement bait.
- The topic word on screen in the first 3 s (the plate already does it); the plate is the search text (the spoken line is not read by search).
- Same master, not an Instagram export (no watermarks); different caption and cover frame.
- 40 s films are for reach; a 60 s version for Creator Rewards (needs 1 minute) is a later experiment, never a padded one.

**YouTube Shorts** (virality-youtube)
- Title under 40 characters naming the topic noun first ("Why your knuckles pop"), no #Shorts needed in the title, question or number in it, never bait.
- The first frame must be the thumbnail-readable one: Shorts feed shows the first frame, so frame 1 is also the cover.
- Same film; description line 1 repeats the question and gives the source of the number.

Labels: the film has no speech, so Instagram's realistic-audio AI rule has nothing to cover; decide per platform and note it in `learnings.md`. Never write "AI" in anything viewers read.

## 9. Pre-build checklist (every film)

- [ ] The title in under 40 characters, topic noun first; the number written in one line with its primary source.
- [ ] Frame 1: hero + plate + meter + sound; the question open by 3 s.
- [ ] A turn by 20 s; the peak by 24 s; the number plate 28-34 s; the ending from 37 s.
- [ ] Plates: at most 6 words, held 0.5 s a word, a plate before its picture; 9-12 in total.
- [ ] One live meter, label 1-3 words, ends on the number.
- [ ] Sound: an accent sound on frame 1 and the payoff, a transient on every plate, 1-3 deviances, -14 LUFS, true peak under -1 dBTP.
- [ ] Last frame equals first; countdown 3-2-1; no black.
- [ ] Hook type, meter type and camera move differ from the last two films.
- [ ] Safe-area check on all three platforms; the cover reads at 320x180 and inside the 3:4 crop.
- [ ] A fresh reviewer watches it without sound and says what the film is about in the first 3 s.
