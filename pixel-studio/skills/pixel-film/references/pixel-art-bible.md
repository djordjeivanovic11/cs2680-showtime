# Pixel-art bible

House rules for the look of every film. They apply to every shot and every new
kit asset. Each film's `world.md` sets the specifics (canvas, palette, colour
script, heroes) inside these rules. Never tune pixel art blind: render frames,
read the PNGs, and fix what you see.

## Canvas and timing

| Setting | Rule |
|---|---|
| Logical canvas | 480×270 (×8) or 640×360 (×6), chosen per film in `world.md`. 480×270 is chunkier; 640×360 gives room for dense information. |
| Output | Exactly 3840×2160, nearest-neighbour upscale only |
| Frame rate | 30 fps output |
| Sprite animation | On steps, about 8–12 fps: hold each drawing for 3–4 output frames |
| Camera, particles, light | Advance every frame at 30 fps *when they move*. Camera moves need a reason (see Life and motion). |
| At rest | Whole logical-pixel positions and integer zoom |

Every size in this file is in logical px on 480×270. On 640×360, multiply by 4/3.

## Composition

Every shot is a composed illustration:

- foreground, midground and background;
- one clear light source;
- atmosphere: fog, dust, haze, rain or particles;
- a focal point the eye goes to first.

The focal point is the area of highest contrast and the biggest motion, and it
is what the narration is talking about.

## Colour

- **House master palette** in the kit, plus a **per-film palette** that stays
  inside it. Keep each film tightly limited: as a guide, 24–32 colours including
  all ramps (Pixel Quest used about 25).
- **Hue-shifted ramps** of 4–6 steps: cooler, less saturated shadows and warmer
  highlights. Space the steps evenly in value.
- **Colour script per act**, written in `world.md`, for example warm hope →
  cold crisis → dawn resolution. Acts should be distinguishable by colour on
  the contact sheet.
- **Background at least two steps darker or less saturated** than the hero and
  any data.

| Act (example) | Mood | Light | Palette |
|---|---|---|---|
| Cold open | Dread | Storm grey, one warm window | Desaturated, cool |
| 1 | Hope | Golden hour | Warm highlights |
| 2 | Crisis | Blue night, alarm red | Cool; alarm colour in use |
| 3 | Resolution | Low dawn sun | Warmth returns, softer |
| Bookend | Changed | Same place, new light | Act 3 palette on the opening layout |

## Palette discipline

Colours are **semantic, not decorative**. Each film's `world.md` assigns hex
values to these roles from its palette. Pixel Quest's values are shown for
reference.

| Role | Pixel Quest | Use |
|---|---|---|
| Ink | `#0d0b1a` | Every outline and text panel; the darkest shadow |
| Background ramps | `#11132e` `#1b1f47` `#2a3064` `#3d4688` | Sky, terrain, buildings. Always the quietest colours. |
| Cream | `#f4f1e8` | Labels, highlights, the brightest neutral |
| Greys | (4 steps) | Small print, metal, concrete, asphalt |
| **Accent** | `#ffd447` | Emphasis: "look here". The stamp, light sources, painted arrows. |
| **Data 1** | `#ff9a3c` | The primary series: the one that grows, "ours", the hero's number |
| **Data 2** | `#4fd6e8` | The contrast series: baseline, "theirs", "on paper" |
| **Alarm** | `#ff5a5f` | Reserved for the one thing that is going wrong |
| **Fix / good** | `#2bb58f` / `#a8f07a` | The remedy, success, the resolution |
| Hero-only | per film | The hero's own colours, used nowhere else, so the hero pops |

- **A colour never carries meaning alone.** Every coloured mark also has a text
  label, a letter, a shape or a pattern.
- Data 1 and Data 2 differ in value as well as hue. Alarm and Fix also differ in
  shape or label, because red/green is the most common colour-blind confusion.
- Never use Alarm decoratively. If everything is red, nothing is.
- **Familiar colours win over these roles.** When the topic has colours the
  audience already reads (party colours, a flag, a team), they take the Data 1
  and Data 2 roles. See "Familiar and recognizable" below.

## Craft

- Integer coordinates. No anti-aliasing. Never scale a pixel layer by a
  non-integer factor at rest.
- Clean outlines. Selective outlining is fine (a darker ramp step instead of ink
  on the lit side).
- Lines use consistent step patterns (1-1, 2-1, 2-2) to avoid jaggies. Avoid
  pillow shading and banding.
- Dither for gradients and atmosphere, sparingly. Do not dither small sprites,
  and never dither behind text.
- Prefer dithering or ramp-step shifts to alpha blends. If you must blend,
  quantize the result back to the palette.
- Build limbs, wings, sails and leaves from rotated ellipses with carved
  detail, not rectangles.

## Readability

- Heroes have clear silhouettes and are large enough to read an emotion:
  **at least 56 px tall** when a pose or reaction matters. Crowd figures can be
  tiny (5×10) when they are texture.
- Poses change the silhouette, not just the face. Fill the sprite with ink: the
  pose should still read.
- When the hero is the focus of a beat (a reaction, a decision, a quote card),
  dim the background one or two ramp steps and simplify it to flatter shapes.
  Never use a soft blur: it creates off-palette colours.
- Minimum text sizes (cap height): big numbers ≥ 24 px, act cards and titles
  ≥ 12 px, labels ≥ 8 px, small print and source lines ≥ 5 px. Then run the
  phone test on the contact sheet.

## Type

- Only the three bundled pixel fonts (OFL, in `toolkits/pixel-space/kit/fonts/`):

| Font (atlas id) | Native size | Use |
|---|---|---|
| Silkscreen Bold (`silkscreen`) | 8 px, cap 5 | Title and act cards, stamps, big numbers (scale 2-4), chips |
| Pixelify Sans (`pixelify`) | 11.1 px, cap 7 | Mixed-case labels, signs, source lines, small print |
| VT323 (`vt323`) | 25 px, cap 14 | Large terminal, CRT and typewriter text only (its strokes are drawn two grid cells wide, so it has no small size) |

- Text is rendered as **1-bit bitmap glyphs on the logical grid**: each glyph
  is rasterized once at its native pixel size, thresholded (no anti-aliasing),
  and placed at integer positions. Make larger text by integer multiples only.
- One glyph per character, so **ligatures are impossible by construction**.
  Never fall back to the browser's or canvas library's text drawing for
  on-screen text.
- **Hand-draw missing glyphs** on the same grid and stroke weight.
  `toolkits/pixel-space/tools/build-fonts.mjs` reads each font's cmap and draws what is
  missing (`→ ← ↑ ↓ Σ ×` and friends) from the font's own cap height, stem
  width and bar height. `toolkits/pixel-space/tools/lint.mjs` fails a film that asks for a
  character no atlas has.
- Centre text in its frame from the computed block height, not the baseline.
- Text changes with a swap (fast out, then in), never a crossfade.

## Life and motion

- **Life comes from action in the world.** Every shot has something
  *happening* that the narration is about: people walk, wave, cheer, sweat;
  seats flip; ballots fall; a building lights up. `shots.md` names it in the
  action column.
- **Texture is not motion.** Little life (smoke, water, birds, flickering
  lights, dust, drifting clouds) keeps a world alive, but it never counts as
  the shot's motion.
- **Camera moves need a reason:** a reveal, following an actor, or a punch-in
  on a beat. Never add drift or parallax to a held frame to make it look busy.
  A static hold with something happening in it is fine, and a still frame for
  reading a label is fine.
- Animation principles: anticipation before big actions, follow-through and
  overlapping action after, secondary motion (a coat tail, a cable sway,
  ripples). Move along arcs.
- Keep idle motion small and away from the focal point. Motion pulls the eye.
- **Persistence:** the same id across consecutive beats is the same object, and
  it moves or changes instead of popping. A changed look (pose, state, damage)
  swaps on a sprite step. A different object gets a new id.
- Drive things that travel along a path (a road, a river, a route, an orbit)
  with a path parameter, so they follow the path, corners included. Never use a
  straight-line tween between two points on a path.

## Familiar and recognizable

Use what the audience already knows before inventing anything. Recognition is
the hook.

- **Colours:** the conventions the audience already reads, such as red for
  Republicans and blue for Democrats in the US, or a country's own flag
  colours. Never make viewers learn a private colour code. If a topic truly has
  no familiar code and you invent one, re-teach it on screen every time it
  returns, with a legend that stays visible. When red is a side's colour, the
  Alarm role moves to a shape or another colour.
- **Public figures:** draw recognizable, respectful pixel likenesses: hair
  shape and colour, glasses, build, signature clothes and gestures. A real
  president beats an anonymous silhouette. Every side gets the same size, the
  same care and no mockery (rules in `research-and-claims.md` → Real people).
- **Places:** draw the real landmarks the story names (the White House, the
  Capitol, a polling station, a TV studio, the map) before reaching for a
  stylized metaphor. A metaphor comes after the viewer knows where they are.

## Information lives in the world

| Information | In-world form |
|---|---|
| A number | A picture first (a crowd, a row of objects, a size); then, if needed, a sign, ledger, screen, odometer, scoreboard, price tag or headline |
| A comparison or series | Physical charts: stacks of coins, buildings, queues of people, sacks of grain, a big crowd against a small one |
| A place or route | A map with the route being drawn |
| How something works | A cutaway or cross-section of the machine, building, body or earth |
| A size | A scale comparison beside something known |
| A date or place | A stamp, a calendar page, a location card painted on a wall |
| A quote | A telegram, letter or transcript |

- Data is drawn exactly: true values, units, denominators and uncertainty, all legible.
- Metaphors are drawn first, then labelled in-world when the narration names them.
- Text is minimal and set in pixel fonts. Draw any glyph the fonts lack (`→`,
  `Σ`, …). Ligatures are off.

## Originality

- Real places, objects and people can be depicted in original pixel art.
- Never reproduce copyrighted characters, game sprites or artwork.
- Redraws of photographs (`AFTER A PHOTO`) work from public-domain or licensed
  images; record the image's rights status in the ledger.
- Each film gets its own world: see `research-and-claims.md` → Originality.

## Determinism

- Every frame is a pure function of `t`: `frame(t)` gives identical pixels
  every time, in any order, on any worker.
- Use seeded RNG only, with seeds derived from stable ids (film, sequence,
  layer, instance). No state carried from the previous frame: particles,
  crowds and weather are computed from `t` and the seed.
- Banned: `Date.now()`, `Math.random()`, `performance.now()`, and real-time
  loops. `node toolkits/pixel-space/tools/lint.mjs` enforces this, and
  `node toolkits/pixel-space/tools/determinism.mjs <film-dir>` proves it.

## Pitfalls already hit (from Pixel Quest)

Each of these cost real time once. Check for them on every new asset and shot.

| Pitfall | What happened | Rule |
|---|---|---|
| Hero too small | The original Pixel Quest hero, at 34 px tall, could not show a reaction | 56 px worked. Use chibi proportions (big head, big eye) for small heroes. |
| Plank wings | Rectangular wings read as boards | Rotated ellipses with carved feather fingers (`paintWing`). Same for limbs, sails, fins and leaves. |
| Missing glyphs | All three fonts lack `→`; VT323 lacks `Σ`. The fallback looked like "Ξ". | Hand-draw missing glyphs on the pixel grid. |
| `fi` ligature | Pixelify's `fi` ligature turned "five" into "Ave" | One glyph per character; ligatures never apply. |
| Double text | Crossfading one text into another showed both at once | Swap text: fast out, then in. |
| Diagonal fliers | An object (a crowd) that kept its id flew diagonally across the scene when it should have been a new object somewhere else | Same id only for the same object. Use a new id when it should not travel. |
| Zoom double exposure | The camera zoom showed both scenes at once | Camera and objects share one easing. On a dive in, the incoming scene is opaque at once. On a surface out, the outgoing scene stays on top and opaque. |
| Wrong transform origin | A reaction bubble riding the camera became a giant "?" | Compute transforms about each layer's own origin. Keep small screen-space props out of the camera scale. |
| Christmas-tree lamps | Light cones drawn as half-tone triangles looked like Christmas trees. On a wide 480 px shot even one pixel in sixteen of warm yellow still read as dotted triangles. | A dithered glow around the lamp head, a pool of light on the ground, and between them only a faint cool haze (one pixel in sixteen, in the lit-edge blue, thinning toward the ground). (`city.lamp`) |
| Checker noise | Seeded lit windows behind a dither "glass" overlay made noisy checker artefacts | Behind glass, draw window-less silhouettes and a few dithered bokeh discs. |
| Background competes | Map blocks as bright as the data competed with it | Keep background art at least two steps darker than any data colour. |
| Off-centre text | Text sat in the top half of its frame | Compute the text block height in logical px and centre it. |
| Mixed scales | A shelter drawn 100 px tall (sized to frame a mascot) next to a 34 px bus and 22 px people read as a giant's shelter | Fix one pixels-per-metre scale per location (people about 20-22 px, so roughly 11 px/m) and size every prop to it; exaggerate a prop of interest by at most about 1.5x. |
| Fly-past giants | During a dive, a person standing beside the target swept past at 8x zoom as a giant blocky head | Keep the dive path clear: nothing within about one target-width of the object being dived into. |
