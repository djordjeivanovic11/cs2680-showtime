---
name: score-and-sfx
description: Give a film its sound after the voiceover - write the cue sheet (audio/sound.json), generate the bespoke music cues and any missing library SFX/ambience with ElevenLabs (dry run and credit estimate first, never without the owner's yes), then mix narration, music, beds and spot effects into audio/mix.wav at -14 LUFS for render.mjs. Use for every film; nothing ships silent.
---

# Score and SFX

Narration is the lead and sets all timing. This skill adds the rest: one
bespoke score per film, ambience beds per location, and spot effects on scene
events. Then it mixes everything into the file that `render.mjs` muxes.
The rules and craft are in
[sound-design.md](../pixel-film/references/sound-design.md); read it first.
How sound steers attention is law 7 of the attention skill
([../attention/SKILL.md](../attention/SKILL.md), checklist `stage: sound`):
- a transient sound on each key visual change;
- the voice first, intelligible on a TV and on a phone;
- a deviance budget of 3-5 distinct stingers or silences;
- music ducked under each act's hardest sentence.

## Order

1. **Voice locked.** `audio/timing.json` comes from the voiceover. Every cue
   resolves against it, so sound comes after voice.
2. **Cue sheet: `films/<channel>/<slug>/audio/sound.json`** (format below). Its sound
   palette comes from `world.md`, and the channel's music palette from
   `channels/<id>/identity.md`.
3. **Dry run (free):**
   ```bash
   node skills/score-and-sfx/scripts/sound.mjs films/<channel>/<slug>
   ```
   This resolves every cue against the compiled film and lists, in
   `audio/sound-plan.md`:
   - each music cue and the seconds to generate;
   - each bed and each spot effect, with its time;
   - which library items are reused (free) and which are new;
   - a credit **ceiling**: music about 15 credits/s (900/min), effects
     40 credits/s at a set duration;
   - the account balance.

   It also reports problems: a scene event with no mapping, a bed that
   doesn't loop, a missing library request. A mapping no scene uses yet is
   only a warning. Library requests that no event or bed uses (alternate
   takes `<slug>-t2`, `-t3` for a picker to choose from, or effects for
   scenes not built yet) are generated and estimated with the rest, but never
   mixed; a film keeps its take picker in its own `tools/` folder (an example is noted in the lab channel's learnings).
4. **Owner approves the estimate**, together with the voiceover estimate.
   Then run:
   ```bash
   node skills/score-and-sfx/scripts/sound.mjs films/<channel>/<slug> --generate --yes --max-credits <approved>
   ```
   - Music goes to `audio/music/<cue>.mp3`.
   - New effects go to `assets/sfx/<category>/<slug>.mp3`, shared and reused
     by later films.
   - Each file gets a `.json` sidecar: prompt, model, settings, date, plan,
     request/song id, and the credits actually used, measured from the
     balance before and after.
   - `--redo <id>` keeps the old take as `.replaced-*.mp3` and regenerates
     that one item.
5. **Mix:**
   ```bash
   node skills/score-and-sfx/scripts/mix.mjs films/<channel>/<slug>
   ```
   This produces `audio/mix.wav` (48 kHz stereo, two-pass loudnorm to
   −14 LUFS, about −1.5 dBTP) and `audio/mix-report.md`, which lists every
   placement and the measured loudness.
6. **Render:** `node toolkits/pixel-space/render/render.mjs films/<channel>/<slug>`.
   - It muxes `mix.wav` and measures loudness on the encoded MP4.
   - It **refuses to render without a mix**; only engine fixtures pass
     `--allow-silent`.
   - Platforms expect an audio track too.
7. **Listen.** Once on laptop speakers and once on a phone at low volume. If a
   word is lost, fix the mix, never the narration.

Shorts (`short-mix.mjs`) may opt in to music that hits the narrator's stressed words (`sound.music.hits`) and drops
before a twist (`sound.music.drops`): the fast format. Hits are their own stem, never ducked,
capped under the voice.

## `audio/sound.json`

```json
{
  "palette": "film-wide sound palette, repeated verbatim in every music prompt",
  "music": [
    { "id": "m01", "from": "start", "to": "b9", "prompt": "what this cue does emotionally", "level_db": -8,
      "fade_in": 1.5, "fade_out": 2.5, "xfade": 2.5 }
  ],
  "beds": [ { "seq": "s01-street", "lib": "ambience/city-night-bus-stop", "level_db": -20 } ],
  "sfx": {
    "bus-pass": { "lib": "vehicles/city-bus-pass-by", "level_db": -6, "offset": 0, "align": "start" }
  },
  "library": {
    "vehicles/city-bus-pass-by": { "prompt": "…", "duration": 3, "loop": false, "tags": ["bus", "vehicle"] }
  },
  "duck": { "music_db": -11, "bed_db": -6, "attack": 0.2, "release": 0.6, "merge_gap": 1.5 },
  "master": { "lufs": -14, "true_peak": -1.5 }
}
```

- **Levels (`level_db`) are dB relative to the narration.**
  - `mix.mjs` measures the voice and every source file, so `-8` means "8 dB
    under the voice" however loud the generated file is.
  - Music sits at `level_db` when nobody speaks and drops by `duck.music_db`
    under speech. With the defaults (−8, then −11) that is 19 dB under the
    voice while the narrator talks.
  - Defaults: music −8, beds −20 (−26 under speech), effects −6.
  - Guard rails flag anything that would compete with the voice: music above
    −3 in gaps or −14 under speech, beds above −12, effects above 0.
  - Tuning is free: change the numbers and re-run `mix.mjs`. Only generation
    costs credits.
  - The final −14 LUFS master is one gain on the finished mix, so these
    relative levels survive it.
- **`music`**
  - `from` and `to` are cues, the same language as scenes: `start`, `end`,
    `b12`, `w:ignition`, `b31+0.4s`.
  - Consecutive cues that meet crossfade over `xfade`.
  - A cue's generated length is its span plus fades plus 3 s (3 s minimum,
    600 s maximum).
  - Prompts always end "Instrumental only, no vocals".
- **`beds`:** one per sequence. A bed covers its sequence, loops with
  crossfaded seams, and crossfades into the next bed across the boundary's
  transition. On a dive, the inner bed rises as the outer one falls.
- **`sfx`:** maps the `sfx` name of each scene event (`events: [{ at: "b2",
  sfx: "bus-approach" }]`) to a library item.
  - `offset` shifts the effect, in seconds.
  - `align: "peak"` puts the loudest sample on the event frame, for impacts
    and blips.
- **`library`:** generation requests for items not yet in `assets/sfx/`.
  - **Bed prompts (learned 2026-11-04):** words like "faint", "quiet", "soft room air" or "room tone" make the effects model return near-silence or sub-30 Hz rumble. Describe a continuous, present, mid-range texture ("a continuous warm buzz of hanging lamps, steady ventilation air, creaks every few seconds; close and present, even, clearly audible, no deep rumble, no silence") and let the mix set the level. Prompts are capped at 450 characters.
  - Search the library and reuse first; reused items cost nothing.
  - Effects run 0.5–30 s. Beds must set `"loop": true`.
- **`duck`:** gain automation from the word timestamps. Music and beds dip
  under every phrase, and gaps shorter than `merge_gap` stay down.

## Cost guard

- Same rules as the voiceover: show the dry-run estimate and get the owner's
  yes. Pass `--max-credits` slightly above the approved figure.
- The estimate is a ceiling at list rates. This pay-as-you-go account has been
  billed below list, and the measured cost is in each sidecar.
- Budget:
  - a full score costs about 900 credits per scored minute, so score sparsely
    (silence is a tool);
  - reuse library effects;
  - and raise the plan with the owner before a long film.
- Music licensing: Eleven Music is cleared for commercial use on paid plans.
  Confirm the account's terms before the first public upload.

## Tests

`npm test` runs `skills/score-and-sfx/scripts/sound.test.mjs`. It covers:
- ducking, phrase merging and loop seams;
- transient alignment on the event frame;
- the dive bed crossfade;
- plan resolution, library reuse, the estimate, and the problem checks.

`films/tests/sound-test/` is the end-to-end fixture.
