# Project memory: films made with pixel-studio

This project makes short films with the pixel-studio plugin: about 60 seconds, vertical (1080x1920, 60 fps),
lit and 3D pixel art drawn in code, each answering one "why" about the world with one exact, sourced number,
told with music, sound effects, a few on-screen words and a narrator. A film lives in `films/<channel>/<slug>/`;
the channel's identity, format and brand live in `channels/<channel>/` (a copy of Why Arcade until you rewrite
it). `init` wrote this file; edit it for your project.

## Non-negotiables

1. **Drawn in code.** No stock footage or images and no AI image generation. Pixel art on a logical canvas
   (360x640), lit and 3D (`toolkits/pixel-space/kit/lit.js`, `kit/sdf.js`), upscaled 3x. On-screen words and
   the brand are crisp vector type composited at output resolution.
2. **The beat sheet, the music and the narrator's lines drive timing.** `short.js` lists beats; each beat's
   spoken line (`say`) sits inside it; scenes bind to beat ids, never raw seconds. `audio/timing.json` is
   generated from them (`tools/beatsheet.mjs`).
3. **Deterministic.** A frame is a pure function of its index. No `Date.now`, `Math.random`,
   `performance.now` or timers in film or kit code; seeded `rng`/`hash` only; no network during a render.
4. **Honest and sourced.** One exact number per film with a primary source in `research/ledger.md`; every
   on-screen and spoken claim maps to a ledger row; reconstructions are labelled; no invented quotes.
5. **Every film is bespoke.** Its own idea, world, hero, hook and first picture. Never a template, and never a
   copy of another channel's name, characters, topics, wording or look.
6. **Show, then verify.** After every visual change render frames (`tools/short-frames.mjs`,
   `tools/keyframes.mjs`) and look at the PNGs. A film is judged on its real render, with and without sound.
7. **Human words.** Plates, spoken lines, titles and captions follow `skills/human-voice`; run `tells.py` on them.
8. **Sound from frame one,** -14 LUFS, true peak under -1 dBTP. Nothing ships silent.

## Working on films: the skills, every time

Load the skills with the Skill tool before each stage, and tell any subagent which to load.

| Stage | Load |
|---|---|
| Idea (topic, why, number, first picture) | `field-study`, `creativity`, `character`, `attention`, `teaching`, `virality` |
| Research and ledger | `field-study`, `teaching`; the number needs a primary source |
| Beat sheet and on-screen words (`short.js`) | `pixel-film`, `creativity`, `character`, `attention`, `teaching`, `human-voice`, `narration`, `editorial-director` |
| World and scenes | `pixel-film`, `world-builder`, `audiovisual-director`, `attention` |
| Narrator's lines and voice (dry run, estimate, yes, generate) | `narration`, `character`, `human-voice`, `voice-performance`, `voiceover` |
| Sound (music, effects, mix with ducking) | `score-and-sfx` |
| Render and checks | `pixel-film`, `audiovisual-director` |
| Cover, caption, title | `thumbnail`, `virality` and its platform skills, `human-voice` |
| A whole film end to end | `/why-film <topic>` (it loads the skills stage by stage) |

## Guardrails

- "The owner" is you, the person running the studio. Never spend ElevenLabs credits (voice, music, effects)
  without printing the dry-run estimate first and getting the owner's yes.
- Nothing is posted anywhere by these tools; the owner reviews and uploads.
- Never commit secrets; keep `ELEVENLABS_API_KEY` in `.env` (git-ignored) or the environment.

## Commands

`<film>` is `films/<channel>/<slug>`.

```bash
node toolkits/pixel-space/tools/short.mjs <film>                  # the one command per film (voice, plan, sound, render, verify, covers)
node toolkits/pixel-space/tools/beatsheet.mjs <film> --check      # plate limits and the timing plan, free
node toolkits/pixel-space/tools/short-frames.mjs <film> --at 0,3.2   # finished stills
node toolkits/pixel-space/preview/serve.mjs <film>                # browser scrubber with sound
node toolkits/pixel-space/render/render.mjs <film> --no-remote    # the MP4, out/film.mp4
node toolkits/pixel-space/tools/verify-mp4.mjs <film>
node toolkits/pixel-space/tools/determinism.mjs <film> --n 20 --no-browser
python3 -I skills/human-voice/scripts/tells.py <film>/short.js
python3 -I skills/creativity/scripts/creative_check.py <film>/short.js
python3 -I skills/character/scripts/character_check.py <film>/short.js
```

## Conventions

- Canvas 360x640 x3 -> 1080x1920 at 60 fps. Sprites step at 8-12 fps; camera, light and particles move every frame.
- One dominant hue per film; warm ink shadows, paper highlights. Scene transitions are an 8x8 ordered dither.
- Colours are palette keys with roles; hex only when defining a palette.
- Improve the kit (`toolkits/pixel-space/kit/`, `skills/world-builder`) rather than drawing one-offs: kit assets
  are pure, seeded, time-aware and parametric.
