---
name: attention
description: How attention is won and kept in a 60-second vertical short watched with the sound often off - frame one that already shows the promise, a question open by 3 s, a change every 1.5-3 s, one place to look, the second turn, the number as a picture, the loop that makes a rewatch, sound-off and half-attention viewing. Use at every stage of every Why Arcade film (idea, beat sheet, world, shots, scenes, sound, packaging), when reviewing an animatic or final cut, when reading a retention curve, and whenever you explain anything to anyone. The narration skill owns the on-screen words, the virality skills own distribution; this skill is the attention layer across all of them.
---

# Attention (60-second shorts)

A stranger scrolling a feed gives a film about one second, then decides again every second after.
They stay while what they expect to get beats what it costs and beats the next swipe. Why Arcade
films are built to win that trade 60 times in a row: the mission is one "why", one exact number,
told in lit pixel art with music, sound effects, on-screen words and a light narrator (Annika)
(`channels/why-arcade/format.md`, `identity.md`).

## The laws, at 60 seconds

1. **Frame one is the promise.** The hero is already moving, the first line is on screen, the live
   number and the square are there. No logo, no fade-in, no black frame. Skip is judged on 2-3 s; a
   viewer who sees nothing happen in the first second has gone.
2. **A question is open by 3 s**, one the viewer can almost guess ("why can't you catch a dollar?"),
   with the options drawn if it is a guess. It stays open until the payoff. A loop is a question, never
   a parked term; plant and pay each one.
3. **A change every 1.5-3 s.** A new plate, a camera event, a reaction, a meter jump or a cut to a new
   world. Orienting responses decay; a held frame past 3.5 s is a flag. But one new thing per change:
   fast cuts, dense words and high arousal together overload (Lang's limited-capacity model).
4. **One place to look.** The plate sits where the eye already is, the thing the plate names is the
   thing that moves, and it arrives 0.3-0.5 s before its word is read. Nothing else moves harder.
5. **Two turns, no sag.** Turn 1 (about 15-20 s) breaks the assumption; turn 2 (about 38-45 s) breaks
   the new answer or scales it past belief. Each is a new question, not new scenery. The best moment
   arrives before 70% of the film, then the number lands, then the close.
6. **The number is a picture.** The viewer watches it change (a counter, a crowd, a zoom) before they
   read it. One exact, sourced number, held about 3 s with the picture still moving behind it.
7. **Sound leads and sound-off works.** A transient on every change (about 2 events a second with the
   beat), one or two deliberate deviances (a drop, a stinger) at the turns. Most feeds start muted: the
   film must make sense with the sound off, and the sound adds the feel. Test both. The narrator
   (6-10 short lines) reacts and gives the because; plates carry the claim, label and number, so the
   muted film is still whole.
8. **Voice and picture point at the same thing.** A line lands just after its plate while the eye is
   already on the thing; no dense talk over fast changes (voice, plates and a cut every 1.5 s together
   overload); the voice rests while the number lands and the square hops. Never a line that reads
   a plate aloud: two copies of one fact cost attention and add nothing.
9. **Words are for glancing.** At most 6 words a plate, in lines of 3 or fewer, held about 0.5 s a word,
   never a caption of what the picture shows, never a list. Reading and watching share one channel:
   words beside a busy picture cost double.
10. **The loop is the end.** The last frame is the first frame; the close pays the question, then the
   replay is free and rewards (the opening line now means something). Never signal the ending.
10. **Never promise what the film does not pay.** The first plate and cover promise exactly the answer.

## The viewer

Name them before building: a person in a feed with the sound off, a thumb ready, half-attention, who
knows the object by name but not the surprise. Three checks, run cold (a reviewer who has not seen the
film): what is it about at 3 s (watched with no sound), what question is open at 20 s, what would they
send to a friend.

## Three openings (the hook test before trial reels)

Until the account is eligible for trial reels (200+ followers on a professional account per 2026 guides), every hook test is a live post: filter first.
At the beat-sheet stage write **ten** alternative first beats (`export const OPENINGS = [ {id, beats,
plate, say, sayAt, scene}, ... ]` in `short.js`, each shaped like a `BEATS` entry; `BEATS[0]` is the
chosen one; the extra export changes nothing at runtime): different pictures, hook types and plates, not
ten rewordings. Open on the payoff picture (the thing the number counts, already happening), not the
setup. Keep the best **three** that pass step 1 for the animatics.
1. `python3 -I skills/attention/scripts/hook_check.py films/why-arcade/<slug>` drops openings that are
   vague, lack the topic noun on screen by 3 s, run over the word limit, open no question, start on
   "did you know" or the like. It is a **filter, not a ranker**: it catches weak hooks, it cannot pick
   among good ones (specificity separated winners from losers in the one public test we know of).
2. Animatic the survivors' first 3 s: `animatic.mjs` renders what `audio/timing.json` and `film.js`
   hold (flags `--no-video`, `--out <dir>`), so swap each survivor into `BEATS[0]` on a scratch copy.
3. A fresh reviewer watches the first 3 s of each **muted** and says what it promises; they pick one.
4. Once trial reels are available the runners-up become trial reels with an identical body (virality-instagram, 2).

## Re-hooks, the answer and the follow test

- **Re-hook at least every 7 s:** a new question, a turn ("but", "until"), a reveal or the number. `short_map.py`
  flags longer gaps (REHOOK).
- **Pay the question by 80%:** the beat marked `answer: true` and the number plate land before 80% of the film
  (ANSWER). A nearby fact isn't an answer.
- **The follow test:** the close may carry one true spoken reason to follow (`follow.arm: line`), or
  tomorrow's question (`door`, only when that film is rendered), against films with none
  (`none`). It breaks rule 10 ("never signal the ending"), which is why it is a test: alternate
  the arms across films, compare follows per reach and average watch time per arm after at least 10
  films an arm, and drop the loser. Never an arrow at the platform's buttons, a fake button or a held-back
  answer (bait, X-BAIT).

## Tools and review

- `python3 skills/attention/scripts/short_map.py films/why-arcade/<slug>` (or `attention_map.py`, which
  delegates when `audio/timing.json` comes from the beat sheet): per-beat change interval and flags
  LATE-Q, SLOW, DENSE, FAST, LENGTH, END-OPEN. Advisory.
- `python3 -I skills/attention/scripts/hook_check.py <film>`: the opening filter above; exit 1 when `BEATS[0]` fails.
- [references/attention-review.md](references/attention-review.md): the fresh-reviewer protocol
  (at short scale, review the first 3 s sound-off, the change interval, the two
  turns, the loop). Our own retention curves decide the thresholds (`learnings.md`).
- Stage checklists: [checklists.md](checklists.md) (injected by the hook).
- Research behind the laws: [references/research/](references/research/).

Self-rated clarity is worthless. Check with a fresh-context reviewer.
