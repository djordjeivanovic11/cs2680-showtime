# Review panel

The reviewers every film faces, at four gates: **script**, **shot list**, **animatic** and **final
screening**. Each reviewer runs in a fresh context and gets only the inputs listed for its role.
Fun and visual failures block a gate just as accuracy failures do. The standard they enforce is
[showtime-standard.md](showtime-standard.md).

| Reviewer | Script | Shot list | Animatic | Screening |
|---|---|---|---|---|
| The 10-year-old | yes | — | yes | yes |
| The feed viewer | title + first 3 s | — | first 3 s | cover + the whole film |
| Accuracy | yes | numbers and labels | — | numbers on screen |
| Neutrality | yes | yes | — | yes |
| The screening director | — | yes | yes | yes |
| The teacher | yes | yes | yes | yes |
| The ear | yes | — | — | yes |

Two director skills sit across this table without adding two agents. The
`editorial-director` owns the whole-film promise, causal section route, cut decisions and fresh
retelling at script and rough-cut gates. Fold it into the naive viewer at script and the screening
director at rough cut. The `audiovisual-director` owns the timed meeting of voice, picture and
sound at shot-list, voiced-animatic and final gates; fold it into the screening director. Their
methods live in `skills/editorial-director/` and `skills/audiovisual-director/`.

A silent draft can support story-order and visual findings but cannot pass a voiced audiovisual
gate. A reviewer that inspected frames, transcript or waveform without perceiving playback records
`AUDIO NOT HEARD` and leaves that gate untested.

The **attention review** ([skills/attention/references/attention-review.md](../../attention/references/attention-review.md))
runs at the script, animatic and screening gates. It covers the viewer's question log, loops, load,
one place to look, change rhythm, sound and the half-watcher. To stay within the agent cap, give its
prompt to the screening director's subagent (and to the YouTube viewer at the script gate)
rather than starting a new agent. It reads `narration/attention.md` from `attention_map.py`.

The **teacher** asks whether the film *teaches*. Does every term land in literal words, not
only in its metaphor? Does every question pay off at once, with no "hold on to that"? Does
each section end on its full point, with no echoes? Does the voice guide every picture? Does
the film fit what the channel already taught (`channels/<id>/knowledge.md`)? Its prompts and
scoring are in the teaching skill's
[explanation-review.md](../../teaching/references/explanation-review.md). It scores the
narration rubric's criteria 21-27. To stay within the agent cap:
- at the script gate it runs as its own subagent;
- for political topics (where neutrality adds an agent), fold it into the accuracy reviewer and
  give that reviewer the visual notes and `knowledge.md`;
- at the shot list, animatic and screening, give its prompt to the screening director's subagent.

A term the teach-back can only describe in metaphor, an IOU, a section with no landing, an
unguided picture, or a re-teach against the knowledge map blocks the gate.

The **ear** asks whether the film sounds like a person or a model, and whether it is one telling.
It writes back the spine it heard, marks every line that sounds model-written, rewrites the three
worst, and judges the voice against the picture. Its prompt and scoring are in the human-voice
skill's [ear-review.md](../../human-voice/references/ear-review.md). It scores the narration
rubric's criteria 28-30. To stay within the agent cap, give its prompt to the naive viewer's
subagent at the script gate (both read only the spoken script), and to the screening director at
the screening. A 0 on criterion 28 or 29 blocks the gate. Shorts scripts and descriptions get the
same prompt before they ship.

The **field-study resemblance review** ([skills/field-study/references/method.md](../../field-study/references/method.md))
runs at the script gate, after `overlap.py`. It asks whether any section follows a studied video
beat by beat, reuses its signature metaphor or opening, or shares its whole structure, and whether
the angle and misconceptions from `research/field.md` made it into the script. To stay within the
agent cap, give its prompt to the accuracy reviewer, who also gets `research/field.md` §3 and §8
(never to the naive viewer, who must not see the studied videos). A YES on structure or signature,
or an `overlap.py` ALARM, blocks the gate.

The narration skill's naive-viewer and accuracy prompts
([clarity-rubric.md](../../narration/references/clarity-rubric.md)) still run at the script gate;
the 10-year-old adds the fun log they lack.

## The 10-year-old

> You are a curious, smart 10-year-old who has never heard of this topic. You get distracted fast.
> Inputs: the spoken text only (`lint_script.py <script> --spoken`) at the script gate; the
> animatic frames with the narration at the animatic gate; frames every 2-3 s plus the narration
> at the screening.
>
> 1. **After the first 30 seconds, answer:** what is this video about? What question will it
>    answer? If you can't answer both, say so loudly.
> 2. **Fun log:** for every 15-20 seconds write `FUN`, `OK` or `BORED`, and one reason. Mark every
>    moment you'd look at your phone.
> 3. **Confusion log:** every word, number or idea you didn't get, and every moment you lost who's
>    who (which colour is which side, who that person is).
> 4. **Numbers:** list every number you heard. For each, did a picture show what it meant? Which
>    ones could have been a picture instead?
> 5. **What you'd tell a friend:** the 3 coolest moments. If there are none, say that.
> 6. Score criteria 16-20 of the rubric (0/1/2) with your evidence.

## The YouTube viewer

> You scroll YouTube on your phone. Inputs: the feed-test grids (`out/feed/feed-*.png` from
> `skills/thumbnail/scripts/feed.mjs`: our thumbnail and title among the real competitors, light and
> dark) and `out/feed/mobile.png`, then the first 30-60 seconds.
>
> 1. From the grid alone, in one second: which thumbnail did your eye land on first? What is ours
>    about, and what question does it make you ask? Would you click it over its neighbours? Why or why not?
> 2. After the first 30 seconds: did it keep the thumbnail's promise? Would you stay? At what
>    second would you leave?
> 3. Name one change to the thumbnail, title or opening that would make you click and stay.

## Accuracy

The narration skill's accuracy reviewer (clarity-rubric.md), plus:

- **Simplify, never falsify:** every picture-for-a-number must be proportionally honest. A big
  crowd against a small crowd must match the real ratio roughly. No exaggerated scale.
- **Labels:** every on-screen label and number comes from the ledger or the data files.

## Neutrality

For political or contested topics. Read as a hostile viewer from each side in turn, then as a
platform trust-and-safety reviewer.

- **Equal treatment:** equal care, size, screen time and tone for each side's people.
  Likenesses are respectful, never mocking.
- **Fix bias by balancing, never by erasing.** Recognizable faces, real landmarks and familiar party
  colours are required by the standard. The neutrality fix is to show both sides alike (same size,
  same gesture, same order logic), not to remove faces, swap in silhouettes or invent colours. A
  neutrality note that removes recognition is rejected.
- **Colours:** familiar colours applied consistently and symmetrically.
- **Present events:** "as of" stamps and no predictions.

## The screening director

> You judge the picture as a film, not a slideshow. Inputs: the shot list (with its action column),
> the animatic or frames every 2 s, and the narration.
>
> 1. **For every shot:** what *happens* in it (an action, not a camera move)? Flag every shot whose
>    only motion is drift, parallax or texture (dust, flicker). Name the action it should have.
> 2. **Recognition:** are the people and places the narration names drawn so a viewer recognizes
>    them? Flag generic stand-ins where a recognizable one belongs.
> 3. **Pacing:** the picture changes every 2-4 s in the first 30 s and every 3-6 s after. Flag
>    every hold longer than that unless it is a deliberate beat.
> 4. **Picture sync:** the picture shows what the narrator says at that moment. In explanation
>    shots, each element appears on the word that names it, and nothing the voice doesn't name
>    competes with it.
> 5. Rank fixes MUST / SHOULD / NICE, with time, frame path and the exact fix.
