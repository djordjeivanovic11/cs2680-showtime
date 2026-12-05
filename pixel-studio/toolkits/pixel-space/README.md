# Pixel Space

The pixel-art toolkit behind the plugin: a deterministic runtime, a parametric world kit and a renderer that
draws every frame in code on a 360x640 logical canvas, upscales it exactly x3 to 1080x1920 at 60 fps, and
composites the brand overlay as crisp vector type at output resolution. The one-command pipeline for a film is
described in [SHORTS.md](SHORTS.md); the conventions are in the project's `CLAUDE.md`
(the template is `../../templates/CLAUDE.md`) and the kit is in [../../KIT.md](../../KIT.md).

The renderer can also draw other sizes (a 480x270 canvas upscaled x8 to 3840x2160, used by the PPTX deck skill
and the older long-form films).

## When to use it

- Short explainer films where the story is people, places, machines and events.
- Maps, charts and diagrams drawn as pixel art (`kit/map.js`, `kit/charts.js`).
- Data from a subject engine (a trajectory, a molecule's 2D coordinates, a boundary set) redrawn by the kit, so
  the film keeps one look.

Use a different tool when the subject needs continuous geometry the grid can't hold: equations being rewritten
term by term, 3D structure seen from moving angles, or exact scientific views.

## Layout

```
runtime/   isomorphic runtime (no Node or DOM imports): framebuffer, surface, bitmap
           text, palette, timing and cues, tweens, camera, scene graph, transitions,
           film compiler
kit/       world kit: palettes, sprites, sky, city, land, sea, industry, vehicles,
           people, props, fx, map, charts, cards, fonts/
render/    render.mjs: worker pool -> FFV1 cache per sequence -> x8 nearest -> H.264
preview/   serve.mjs + browser scrubber (same runtime, same pixels)
tools/     keyframes, animatic, lint, determinism, colorcheck, thumbnail, youtube,
           kitsheet, verify-mp4, bench, build-fonts
```

## Commands

`<film>` is a film folder such as `films/why-arcade/rubber-ducks`. The full list is in the project's `CLAUDE.md`.

```bash
node toolkits/pixel-space/render/render.mjs <film>          # -> <film>/out/film.mp4
node toolkits/pixel-space/preview/serve.mjs <film>          # browser scrubber
node toolkits/pixel-space/tools/keyframes.mjs <film>        # beat frames + contact sheet
node toolkits/pixel-space/tools/lint.mjs [<film>]           # determinism + cue lint (no argument: every film)
node toolkits/pixel-space/tools/determinism.mjs <film>      # Node vs worker vs Chromium hashes
```

Before a voice exists, add `--timing draft` to any of these (and to animatic,
motion, colorcheck) for an estimated, clearly labelled, silent preview under
`<film>/out/draft/`: see [DRAFT_TIMING.md](DRAFT_TIMING.md).

## Performance

Rendering draws every frame, so a first render takes a while; the cache then re-renders only the sequences that
changed. A sequence's cache key follows every module and data file its scene imports, transitively and wherever
it lives (`../` paths outside the film folder, JSON, dynamic `import()`, `new URL(..., import.meta.url)`), so a
proof film importing `../../scenes/s01.js` re-renders when that scene changes. Cloud rendering
(`render/remote.mjs`) is off by default and needs your own machine; ignore it. Some numbers are in
[BENCHMARK.md](BENCHMARK.md).

## Determinism

A frame is a pure function of its index: no `Date.now`, `Math.random`,
`performance.now` or timers in `runtime/`, `kit/` or film code, and seeded `rng`/`hash`
only. `tools/lint.mjs` enforces it and `tools/determinism.mjs` proves it
(Node main thread, worker and Chromium preview must hash the same).
