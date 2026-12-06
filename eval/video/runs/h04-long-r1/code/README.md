# why don't spiders stick to their own webs?

A 60 s vertical (1080x1920, 60 fps) pixel-art explainer, drawn entirely in code.

- `ledger.md`: research ledger (primary source: Briceño & Eberhard 2012, *Naturwissenschaften* 99:337-341)
- `beats.md` / `src/beats.js`: beat sheet; `src/beats.js` holds the only timing numbers
- `src/engine.js`: SDF sphere tracer at 360x640 (smooth-min blending, soft shadows, AO, 3-band toon light with
  8x8 Bayer dithering, rim, specular, fog, depth/object outline, bloom, warm grade, ordered-dither posterize)
- `src/creatures.js`: golden silk orb-weaver (IK legs, banded legs with tufts) and fly
- `src/web.js`, `src/sky.js`, `src/webscene.js`: orb web (lit threads, glue-bead impostors), backlit forest, web shots
- `src/macro.js`: tarsus macro (branched setae, glue drops sliding to tips, staggered release, coat, shaved leg)
- `src/film.js`: frame f -> 3x nearest-neighbour upscale + vector text (@napi-rs/canvas)

Build:

    npm install
    node render.js film.mp4 11        # worker threads, 150-frame chunks -> ffmpeg -> concat
    node still.js out/ hook:0 tips:2  # stills by beat name + offset
