# pixel-studio (Claude Code plugin)

A Claude Code plugin that turns a "why" question into a **60-second vertical film (1080x1920, 60 fps)**: lit and
3D pixel art drawn in code, one exact sourced number, music, sound effects, a few on-screen words and a light
narrator. Output is an **MP4 with sound**; any finished film can also be exported as a **PPTX or PDF show**, and
the plugin builds **PPTX study decks** (`pixel-deck`).

Names, once: **pixel-studio** is this plugin. **Why Arcade** is the example channel the films were made for
(its brand, format and narrator Annika live in `channels/why-arcade/`). **Showtime** is the name of the whole
project this folder belongs to (the repository's README tells that story).

"The studio" in these files is the author's own workspace this plugin was extracted from.

Skills are written for Claude, not as tutorials: they are method files Claude loads stage by stage. To use the
plugin, start with [`FIRST-FILM.md`](FIRST-FILM.md) and `skills/pixel-film`.

Skills say "the owner" for the person running the studio: you. Nothing spends money or posts without your yes.

## Folder map

```
pixel-studio/
  FIRST-FILM.md  KIT.md  README.md   start here; the kit's catalogue; this file
  .claude-plugin/        plugin manifest
  agents/                showrunner (runs a batch of films)
  commands/              /why-film  /why-batch  /why-review  /deck
  hooks/hooks.json       each skill's short compass at session start, its scanner after every edit
  skills/                the methods (pixel-film is the main one), with their scanners and tests
  toolkits/pixel-space/  the engine: runtime/, kit/ (lit.js, sdf.js, 288 2D assets, 75 3D models), render/, preview/, tools/
  channels/why-arcade/   the example channel: identity, format, pillars, narrator, brand/ (mark, fonts, sound logo)
  channels/_persona/     the narrator's voice settings
  films/why-arcade/      five finished example films: source, research, audio mix
  examples/              the source of a finished 14-slide PPTX study deck
  profiles/  fonts/      deck profiles; the OFL fonts
  scripts/init.mjs       sets up any repository to make films with this plugin
  templates/CLAUDE.md    the house rules `init` copies into your project
  docs/                  the two kit pictures KIT.md shows
```

## What is inside

| Folder | What |
|---|---|
| `toolkits/pixel-space/` | The engine: runtime (framebuffer, beat-sheet planner, scene graph), `kit/` (lit.js light, sdf.js 3D, 288 2D assets and 75 3D models), `render/`, `preview/`, `tools/` (`short.mjs` the one command per film, `keyframes.mjs`, `short-frames.mjs`, `verify-mp4.mjs`, `show.mjs`, ...) and its docs (`SHORTS.md`, `README.md`) |
| `skills/` | The craft skills: `pixel-film`, `channel-showrunner`, `attention`, `teaching`, `human-voice`, `narration`, `editorial-director`, `continuity`, `creativity`, `character`, `field-study`, `world-builder`, `audiovisual-director`, `voiceover`, `voice-performance`, `score-and-sfx`, `thumbnail`, `virality` (+ instagram, tiktok, youtube), `platform-policy`, `carousel`, plus `pixel-deck` |
| `agents/` | `showrunner` |
| `commands/` | `/why-film`, `/why-batch`, `/why-review`, `/deck` |
| `channels/why-arcade/` | The channel the skills and films read: identity, format, pillars, continuity, knowledge, learnings, narrator (`annika.md`), `channel.yaml`, `short-brand.mjs`, `brand/` (the "?" mark, fonts Jost / Instrument Sans / Geist Mono, the "Whaaaat?" sound logo). `channels/_persona/` holds the narrator's voice settings |
| `hooks/hooks.json` | The skills' hooks: each skill's short compass injected at session and subagent start, and its scanner run after every edit |
| `films/why-arcade/` | Five finished example films (below) |
| `examples/os-virtual-memory/` | The source (`deck.js`) of a 14-slide PPTX study deck (`pixel-deck`) |
| `profiles/`, `fonts/` | Deck profiles and the OFL fonts |

Left out on purpose: platform tokens, publishing code and the studio's other films. Nothing in this plugin
posts anywhere. Cloud rendering (`toolkits/pixel-space/render/remote.mjs`) is off by default and needs your own
machine; ignore it.

The kit's ready-made objects, 288 flat 2D assets and 75 3D models from the studio's films, are listed with pictures in
[`KIT.md`](KIT.md).

## The five examples

Each has the source (`short.js` beat sheet, `film.js`, `scenes/`), research with the sourced ledger,
`beats.md`, the audio plan files (`timing.json`, `voice-durations.js`, `sfx.js`, voice lines) and the finished
mix as `audio/mix.flac` (lossless; `init` decodes it to the `mix.wav` the render reads). They render to the real
films.

| Film | The film's question | Look |
|---|---|---|
| `rubber-ducks` (46.5 s) | why did 28,800 ducks cross the ocean? | open sea, bath toys, the North Pacific gyre on a chart |
| `yugo-cheapest-car` (75 s) | why did america's cheapest car vanish? | 3D cars and a crew, a long road |
| `tunguska-1908` (47.7 s) | what blew up over siberia in 1908? | a meteor airburst over a forest, a reconstruction |
| `owl-head-270` (72 s) | why can owls turn their heads 270 degrees? | a night owl in SDF 3D |
| `panda-gibbon` (50.4 s) | why did an ai call a panda a gibbon? | a panda and a bamboo grove in 3D, a live confidence meter |

Not shipped (large, paid or regenerable): the voice takes (`audio/chunks/`), music stems, tempo-shifted
copies, covers and the rendered MP4s. A new film needs its own voice and music (below).

## Install

From a local folder (this one, or a clone of it):

```
/plugin marketplace add /path/to/pixel-studio
/plugin install pixel-studio@pixel-studio
```

From GitHub, this folder is `pixel-studio/` inside the repository
[github.com/djordjeivanovic11/cs2680-showtime](https://github.com/djordjeivanovic11/cs2680-showtime). Clone it and add the folder:

```
git clone https://github.com/djordjeivanovic11/cs2680-showtime.git
/plugin marketplace add /path/to/cs2680-showtime/pixel-studio
/plugin install pixel-studio@pixel-studio
```

Or try it without installing: `claude --plugin-dir /path/to/pixel-studio`.

System needs: **Node 20+**, **ffmpeg and ffprobe** on PATH, Python 3 for the text scanners
(`tells.py`, `policy_check.py`). `npm ci` installs `playwright` too; run `npx playwright install chromium` only for the browser leg of the
determinism check.

## Set up a project: `init`

In the repository where you want to make films:

```
node /path/to/pixel-studio/scripts/init.mjs [--channel <id>] [--examples]
```

It does, and is safe to re-run:

- symlinks `toolkits/pixel-space`, `skills` (only if the project has no `skills/` folder; otherwise it
  warns and the tools still use the plugin's skills) and `assets/sfx` into the project;
- copies `channels/why-arcade` to `channels/<id>` (default `why-arcade`; any other id starts as a copy
  you rewrite: identity, format, pillars, brand) and `channels/_persona`;
- creates `films/<id>/`;
- copies `templates/CLAUDE.md` to the project's `CLAUDE.md` if there is none: the house rules and which
  skills to load at each stage, for Claude Code working in that project;
- runs `npm install` in the plugin folder if its `node_modules` is missing (`@napi-rs/canvas`, `pptxgenjs`);
- `--examples` copies the five films to `films/why-arcade/` (they import `channels/why-arcade`) and
  decodes each `audio/mix.flac` to `audio/mix.wav`.

Node resolves symlinks to real paths, so a film's `../../../toolkits/pixel-space/...` imports and the
tools' own imports are one module set. One consequence: the tools find `skills/`, `assets/` and
`channels/` (for `youtube.mjs`, `lint.mjs` with no argument) relative to the plugin, not the project.

## Make a film

New here? [`FIRST-FILM.md`](FIRST-FILM.md) walks through a first film: keys, costs, what to review, your own brand.

The one command per film (idempotent, cached per step, never posts, never spends):

```
node toolkits/pixel-space/tools/short.mjs films/<id>/<slug>
```

It runs voice measure, beat sheet (`short.js` to `audio/timing.json` and `beats.md`), sound, render,
verify, covers, captions, caption drafts (`publish.md`) and a contact sheet. Use `--only render,verify`, `--skip ...`,
`--encoder vt` (macOS hardware encoder, fast drafts), `--jobs N`, `--clean` (drops the multi-GB render
caches after a good master).

To make a new film with Claude, run `/why-film <slug or topic>` (one film, stops at the owner) or
`/why-batch <N>`, and `/why-review <film>` for a fresh-context review panel; they load the right skills at each stage. The house rules are in the project's `CLAUDE.md` (from
`templates/CLAUDE.md`) and mirrored in the skills: drawn in code, one exact sourced number per film, bespoke every
time, show then verify, sound from frame one, human words (`tells.py`).

Useful tools: `keyframes.mjs <film>` (beat frames and contact sheet), `short-frames.mjs <film> --at 0,3.2`
(composited stills), `beatsheet.mjs <film> --check`, `lint.mjs <film>`, `verify-mp4.mjs <film>`,
`preview/serve.mjs <film>` (browser scrubber with sound; pixel art only, no on-screen words), `kitsheet.mjs` (every kit asset as a labelled cell).

## Render an example

```
node /path/to/pixel-studio/scripts/init.mjs --examples
node toolkits/pixel-space/tools/short-frames.mjs films/why-arcade/rubber-ducks --at 0,12.5,30.2,45 --out /tmp/ducks
node toolkits/pixel-space/tools/short.mjs films/why-arcade/rubber-ducks --only render,verify --encoder vt   # drop --encoder vt off macOS
node toolkits/pixel-space/tools/short.mjs films/why-arcade/rubber-ducks --only render --clean              # later: drop the caches
```

Use `--only render,verify` for the examples: the voice and sound steps need the voice takes and music
stems, which are not shipped (the finished mix is).

## Export a film as a PPTX or PDF show

```
node toolkits/pixel-space/tools/show.mjs films/why-arcade/rubber-ducks --format pptx|pdf|both [--layout wide|portrait] [--every 2] [--clips]
```

One slide per beat from the film's real frames (picture, grade and the crisp vector overlay), the beat's
spoken line, a time code; `--clips` embeds each slide's segment from `out/film.mp4`. Output goes to
`<film>/out/show/`.

## Study decks

`/pixel-studio:deck <topic or path>` builds a 16:9 PPTX whose slides are lit pixel art with native editable
text and notes with sources (`skills/pixel-deck`, example in `examples/os-virtual-memory/`):

```
node <plugin>/skills/pixel-deck/scripts/deck.mjs decks/<slug>          # pptx + previews
node <plugin>/skills/pixel-deck/scripts/setup.mjs --install-fonts      # optional: fonts for PowerPoint / Keynote
```

## Credits and money (read before a new film)

Rendering, frames, shows, decks, the beat sheet and the scanners are free and local. **ElevenLabs** is
used only for a new film's voice (Annika, `voiceover` skill), music and any missing effects
(`score-and-sfx`); it needs `ELEVENLABS_API_KEY` in the environment or a `.env` in the project. The rule,
kept in the skills: print the dry-run estimate first (`short-voice.mjs`, `sound.mjs` without
`--generate`) and get the owner's yes before any generation. Without it a film is `awaiting: voice approval`,
never silent. Nothing here posts to a platform; you approve and upload.

## Not shipped in this public copy

The studio's paid sound-effect library (`assets/sfx/`): `init` still creates the link, which points nowhere
and is harmless for the examples; a new film's sound step then generates or needs its own effects.
This folder was copied from the studio's private repository on 2026-12-05.

## Licences

Code and skills: Apache License 2.0 (the repository's `LICENSE`); fonts SIL OFL 1.1 (licence files in `fonts/` and
`channels/why-arcade/brand/fonts/`).
