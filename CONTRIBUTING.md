# Contributing to Showtime

Thanks for wanting to help. Showtime is a Claude Code plugin (`pixel-studio/`) plus the evaluation and write-up of a
course project. Contributions to the plugin are most welcome: new drawing assets, renderer fixes, better checks,
clearer skills, bug reports and example films.

## Get set up

You need Node.js 20 or newer, Python 3.11 or newer and ffmpeg with libx264.

```bash
git clone https://github.com/djordjeivanovic11/cs2680-showtime.git
cd cs2680-showtime/pixel-studio
npm ci
npm test        # about 8 s; draws no video, needs no key or network
```

To try a change on a real film, make a demo project with the five example films (see the
[README](README.md#install-about-5-minutes-no-api-keys)) and render frames from it:

```bash
mkdir ../demo-project && cd ../demo-project && git init
node ../pixel-studio/scripts/init.mjs --examples
node toolkits/pixel-space/tools/short-frames.mjs films/why-arcade/rubber-ducks --at 0,12.5,30.2 --out stills
```

## Where things live

| You want to change | Look in |
|---|---|
| How frames are drawn (light, 3D, upscale, text) | `pixel-studio/toolkits/pixel-space/kit/` (`lit.js`, `sdf.js`) and `runtime/` |
| The render pipeline (workers, cache, ffmpeg) | `pixel-studio/toolkits/pixel-space/render/` |
| Drawing assets (creatures, props, rooms) | `pixel-studio/toolkits/pixel-space/kit/`; the method is in `skills/world-builder/` |
| How Claude works on a film | `pixel-studio/skills/<skill>/SKILL.md` and its `references/` |
| Automatic checks and guidance | `pixel-studio/hooks/hooks.json` and each skill's `scripts/` |
| The experiments and their analysis | `eval/` (see `eval/README.md` and `eval/video/README.md`) |
| The write-up | `blog/index.md`; numbers must trace to a file listed in `REPO.md` |

## The rules a change must keep

1. **A frame is a pure function of its time.** Film, kit and runtime code may not read the clock (`Date.now`,
   `performance.now`), call `Math.random`, use timers or touch the network. Use the seeded `rng`/`hash` helpers.
   Check with `node toolkits/pixel-space/tools/lint.mjs <film>` and
   `node toolkits/pixel-space/tools/determinism.mjs <film> --no-browser`.
2. **Drawn in code.** No stock footage, no generated images, no copied artwork. Kit assets are parametric,
   seeded, aware of `t`, and have a `meta` entry so they show up in `kitsheet.mjs` and `KIT.md`.
3. **Nothing topic-specific in the toolkit.** A creature or prop goes in the kit as a general asset; anything
   that belongs to one film stays in that film's folder.
4. **Look at the result.** After any visual change, render frames and look at them, and include a before/after
   still in your pull request.
5. **No secrets, no spending.** Never commit `.env`, API keys or account tokens. Code that calls a paid service
   (ElevenLabs) must print a dry-run estimate and wait for the user's yes before it spends anything.
6. **Tests pass.** Add a test next to the code you change (`*.test.mjs` for Node, `test_*.py` for Python) and add
   new test files to the `test` script in `pixel-studio/package.json`.

## Changing a skill

Skills are written for Claude, not as tutorials. Keep each `SKILL.md` short and specific, move long material into
`references/`, and describe a method rather than a list of banned phrases. If a skill ships a scanner, add a
test case for the habit it catches. If you change a hook's compass text, run that skill's `*-hook.test.mjs`.

## Changing the evaluation

The experiments' plans were written before their runs; please don't edit the frozen files (`eval/heldout-questions.md`,
`eval/video/prompts/`, the saved runs in `eval/ablation/runs/` and `eval/video/runs/`). New analysis is welcome as a
new script that reads the saved data. After changing an analysis script, re-run it and commit the regenerated output:

```bash
python3 -I scripts/summarize.py
python3 -I eval/summarize_ablation.py
python3 -I eval/video/analyze_video.py
```

## Pull requests

- One change per pull request, with a short description of what and why.
- For visual changes: a still before and after.
- `npm test` passes (the CI runs it, plus the analysis scripts, on every pull request).
- Update the README, `KIT.md` or the skill's docs if your change affects them, and add a line to
  [`CHANGELOG.md`](CHANGELOG.md) under "Unreleased".

## Reporting a bug or asking for a feature

Open an issue with the templates provided. For a rendering bug, include the film, the frame or time, the command you
ran, your OS, `node -v` and `ffmpeg -version`, and a screenshot if you can. For security problems, see
[`SECURITY.md`](SECURITY.md) instead.

By contributing you agree that your work is released under the [Apache License 2.0](LICENSE), and to follow the
[code of conduct](CODE_OF_CONDUCT.md).
