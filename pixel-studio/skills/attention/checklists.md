# Attention checklists

The text the attention hooks inject (`scripts/attention-hook.mjs`). The `compass` section goes into every session and
subagent. Each `stage:` section goes in the first time an agent writes that stage's file in a session. The method is in
[SKILL.md](SKILL.md) (60-second shorts); keep each section short.

## compass

ATTENTION COMPASS (Why Arcade; full method in skills/attention/SKILL.md). Each film is about 60 seconds, vertical, with a light narrator (Annika, 6-10 short lines): music, sound effects, on-screen words and the voice over lit pixel art, watched by a stranger in a feed, often with the sound off. A viewer stays while the payoff they expect beats the cost of following and the next swipe. Before you call anything viewer-facing done, check:
1. Frame one is the promise as a picture: the hero already moving, the first line and the live number on screen, no logo, no fade, no black.
2. A question is open by 3 s, one the viewer can almost guess, and it stays open until the number lands. Never a parked term.
3. Something changes every 1.5-3 s (a plate, a camera event, a reaction, a meter jump), one new thing per change. A hold past 3.5 s is a flag; fast cuts plus dense words plus loud peaks together overload.
4. Each shot has one place to look: the plate sits where the eye is, names the thing that moves, and arrives 0.3-0.5 s before the picture event.
5. Two turns: the first (about 15-20 s) breaks the assumption, the second (about 38-45 s) breaks the new answer or scales it past belief; each opens a new question, not new scenery. The best moment comes before 70%.
6. The number is a picture the viewer watches change, then one exact sourced figure held about 3 s.
7. Sound leads (a transient on every change, one or two deliberate drops) and the film also makes sense with the sound off. The narrator points where the picture points, lands just after its plate, never talks over dense fast changes, never reads a plate aloud, and rests while the number lands.
8. At most 6 words a plate, held about 0.5 s a word; plates are claims, questions, labels or numbers, never captions of the picture or lists.
9. The loop is the ending: last frame equals the first, the close pays the question, the replay rewards. Never signal the end.
10. Never promise what the film does not pay.
Self-rated clarity is worthless: check with a fresh reviewer watching the first 3 s with no sound, and run `python3 skills/attention/scripts/short_map.py <film>`.
Before building or deciding anything viewer-facing (an idea, beat sheet, shot, scene, sound, caption, cover), load the `attention` skill with the Skill tool, together with `virality`.

## stage: idea

- Write the question as a stranger would ask it in a feed, in about five words, and check they can half-guess the answer. Curiosity peaks near 50% confidence; trivia they cannot touch or already know does not pull.
- Write the promise in one sentence and the exact number that pays it (with its primary source). The first frame must show the promise as a picture.
- Name the viewer (feed, sound off, half-attention) and the one wrong belief they hold about this thing.
- Find the two turns: what breaks the assumption, and what scales or breaks the new answer. If the topic has only one, it is a 40 s film or a weak topic.
- Something the viewer can do or notice in 5 s, a hero who can have a face, a world the camera can travel through.
- Title and cover promise exactly what the film pays; no bait.

## stage: script

(The beat sheet `short.js`: its plates are the film's words.)
- **Question log:** for every beat, write the question the viewer is asking at that second. Any beat where you cannot is where thumbs move.
- **Change interval:** a plate, camera event, reaction or meter jump every 1.5-3 s; never two plates changing inside 0.5 s; no beat over 3.5 s.
- **Words:** at most 6 a plate, 2 lines of 3, held 0.5 s a word (minimum 1.8 s), 55-75 words in total, one idea per plate, the plate before its picture.
- **Loop ledger:** the opening question and any planted loop each have a payoff beat; all closed by the close; the last frame equals the first.
- **Turns:** turn 1 by about 20 s, turn 2 by about 45 s, number plate by about 50 s; the peak before 70%.
- Run `python3 skills/attention/scripts/short_map.py <film>` after `beatsheet.mjs`; LATE-Q, SLOW, DENSE are advisory, fix or justify.
- **Three openings:** write 3 alternative first beats (`export const OPENINGS`), run `python3 -I skills/attention/scripts/hook_check.py <film>` (a filter: it rejects weak openings, it does not pick winners), animatic the survivors' first 3 s, a fresh reviewer picks one muted; after 1,000 followers the runners-up become trial reels with an identical body.

## stage: world

- The world serves the hero and the number: one dominant hue, one place to look per shot, a clear path for the camera through scale, no decoration that moves harder than the subject.
- Frame one is composed for a 9:16 feed at phone size, with the safe areas for all three platforms free for plates and the live number.
- Each world change has a reason (the scale jump, the turn) and a transient sound.

## stage: shots

- One line per shot: the thing to look at, the plate on it, the picture event, the sound event. A shot with no event for 3 s gets one or is cut.
- Camera moves have a reason (reveal, follow, punch-in), never drift to fake life.
- Plan the first 3 s second by second: five or six sound or picture events, the question open, the square's pop at 0.3-0.6 s.

## stage: scenes

- Render frames and read them. At feed size (about 320 px wide), does the eye land on the hero within 0.3 s? Is the plate readable over the picture at the moment it appears, and nothing else competing?
- Frame one equals the last frame within noise; no black frame anywhere.

## stage: sound

- Sound from frame one: an accent on the hook and on the payoff, a transient on every plate and meter jump, varied so one whoosh never repeats.
- At most 3 deliberate deviances (a drop to near silence, a stinger, a pitch change) at the turns and the number.
- The film must work muted; check it once with the sound off, plates and picture alone still whole. Mix for a phone speaker, with the music ducked under the narrator's lines and back on the bar.
- Each spoken line: after its plate, on the thing the picture shows, not over a dense run of changes, not over the number's landing or the "Whaaaat?".

## stage: packaging

- Cover, title and caption promise exactly the answer; the topic noun is early and the question is on the first frame.
- First frame doubles as the cover on feeds that show it; the cover reads at 320x180 and inside the 3:4 crop.
- Caption line 1 repeats the question; the number's source is stated.

## stage: shorts

- A re-cut or teaser is its own complete short, not a clip; it still opens on the promise as a picture, with a question by 3 s and its own loop.
