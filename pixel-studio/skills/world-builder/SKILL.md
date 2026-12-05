---
name: world-builder
description: Add or improve a pixel-art asset in the shared Pixel Films world kit (toolkits/pixel-space/kit) to the house quality bar - skies, terrain, buildings, interiors, vehicles, people, info objects, micro/abstract, FX, cards. Use when a film needs something the kit lacks, or an existing asset looks weak. Draw it as a general, parametric, seeded, time-aware asset, render it, look at it, fix it.
---

# World builder

The kit (`toolkits/pixel-space/kit/`) is the shared library every film draws from. Each
asset you add makes the next film cheaper and richer, so build **general**
assets: a `launchTower(g, x, y, { era, height, gantry, t, seed })`, not
"the Saturn V tower in film 3". Keep an asset inside a film's `scenes/` only
if it is truly one-off.

Read [../pixel-film/references/pixel-art-bible.md](../pixel-film/references/pixel-art-bible.md)
first. Every rule and pitfall there applies. For attention (attention skill, law 3):
- Heroes need a face or silhouette readable at a glance.
- Ambient animation needs a low-contrast, slow setting, so it never competes with the
  subject the narration names.

**Bodies (hands, people, animals):** read [references/anatomy-and-motion.md](references/anatomy-and-motion.md) before
drawing or animating one: frame around what we can't yet draw well, real proportions and joint limits, nothing passes
through anything (grips solved from the object's surface), arcs, anticipation and follow-through, and the hand review
before any hand larger than a quarter of the frame.

## The asset contract

```js
/** One-line description. Coordinates and units in the doc comment. */
export function thing(g, x, y, { t = 0, seed = 1, era = "modern", state = "intact", ...params } = {}) {
  // draw with g.rect / g.px / g.line / g.ellipse / g.poly / g.dither /
  // g.sprite / g.text, using palette KEYS ("K", "W", "Y", ...), never hex
}
export const meta = [{ name: "module.thing", tags: ["..."], params: { t: "s", seed: "int", ... } }];
```

- **Pure function of its arguments.** Time comes in as `t` (seconds). Use
  `rng(seed)` / `hash(seed, ...)` from `toolkits/pixel-space/runtime/rng.js` for every
  random choice. Never `Math.random`, `Date.now`, `performance.now`, timers.
  `node toolkits/pixel-space/tools/lint.mjs` enforces this.
- **Animate on steps** for sprites (`step(t, 10)`, `cycle(t, n, 10)` from
  `toolkits/pixel-space/runtime/clock.js`); move light, particles and position at full rate.
  Motion driven by distance (`travel`) for anything that walks or rolls, so
  feet and wheels never slide.
- **Integer pixels, palette keys.** The surface rounds; you place. Shading by
  ramps (shade/fill/light keys), cooler shadows, warmer highlights. Selective
  1-px ink outlines (`K`) for heroes and props; backgrounds stay two steps
  darker than heroes and data.
- **Parametric.** Era, size, state (intact/damaged/under construction),
  palette role keys, seed. Recombining parameters should give new-looking
  worlds. Recolour by palette (a film derives a palette that remaps keys), not
  by hard-coded colours.
- **Scale.** About 11 px per metre at street scale (people 20-22 px). State
  the scale in the doc comment if different (a map, a cell, a planet).
- **Sprites from parts.** For characters and organic props use the grid
  painters in `toolkits/pixel-space/kit/sprites.js` (`grid`, `paintEllipse`, `paintPoly`,
  `paintLimb`, `paintRows`, `paintMask` with outline) and `memo()` the result
  per pose/frame/look.
- **Life.** Give it idle motion where it makes sense: flicker, sway, smoke,
  blink, drift. A static asset is a frozen frame.
- **Catalogue it.** Add a `meta` entry (name, tags, params, and
  `demo: { w, h, draw(g, t) }`: a small cell showing the asset with its
  default params) and export the module from `toolkits/pixel-space/kit/index.js`, so the
  kit gallery lists it: `node toolkits/pixel-space/tools/kitsheet.mjs --only module.thing --t 0,0.5,1`
  (a `--spec file.mjs` exporting `[{ name, w, h, draw(g, t) }]` shows several
  params, views or poses in one sheet). `npm test` checks every demo draws.

## The loop (never tune blind)

1. Sketch the plan in 3-6 lines: silhouette, size in px, palette keys, parts,
   idle motion, parameters.
2. Write the asset. Use it in a scene or a scratch film.
3. Render the asset alone in the kit gallery, then in a frame, and **look at them**:
   `node toolkits/pixel-space/tools/kitsheet.mjs --only module.thing --t 0,0.5,1 --scale 3`
   (sheet in `toolkits/pixel-space/tools/out/kit/`), then
   `node toolkits/pixel-space/tools/keyframes.mjs <film-dir> --at 1.0,2.5,4.0 --scale 3`
   then read the PNGs in `<film-dir>/out/keyframes/` and the sheet. Check
   motion at several `t` values, not one.
4. Fix what you see: silhouette, readability at 1x, value contrast against
   its background, scale against people and vehicles, outline gaps, banding,
   noisy dithers, colour off-palette.
5. Repeat until it holds up next to the best assets in the kit. Then run
   `node toolkits/pixel-space/tools/lint.mjs` and `node toolkits/pixel-space/tools/determinism.mjs <film-dir>`.

## Quality bar

- Reads at 1x on a phone: the silhouette alone says what it is.
- Belongs to the house look: same outline weight, same light logic, same
  palette roles as `city.js`, `vehicles.js`, `people.js`.
- Never a copy of copyrighted characters, game sprites or artwork. Real
  places, objects and people are drawn as original pixel art.
