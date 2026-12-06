# why don't spiders stick to their own webs?

A 60-second vertical explainer (1080x1920, 60 fps), drawn entirely in code: a CPU sphere-tracing
renderer in plain JavaScript renders 360x640 pixel-art frames. The frames are scaled up 3x with nearest
neighbour, and vector type is added with @napi-rs/canvas.

- `LEDGER.md`: research ledger (every claim + primary source). The film's number, **1,500 pushes per
  hind leg per web**, is from Briceño & Eberhard 2012, *Naturwissenschaften* 99:337–341.
- `src/beats.js`: beat sheet, the single source of timing. Scenes refer to beats by name.
- `src/renderer.js`: SDF sphere tracer with passes for flat palette colour, key + sky light, soft shadows,
  AO, 3-band shading with 8x8 Bayer dither, specular glint, rim, fog, a 1-px ink outline, silk lines,
  points, quantized bloom, light shafts and an amber grade.
- `src/creatures.js`: golden silk orb-weaver (*Trichonephila clavipes*) with IK legs and a tetrapod gait; a fly.
- `src/macro.js`: tarsus with jittered, distally angled, branched setae (domain repetition), claws, glue droplets.
- `src/web.js`, `src/bg.js`, `src/scenes.js`, `src/overlay.js`, `src/timeline.js`.

Each frame is a pure function of `t = frame / 60`. Nothing uses random numbers or clocks; "random" values come from seeded hashes.

```
npm install
node stills.js out/ 3.0 31.5        # PNG stills at given seconds
node render.js --out film.mp4       # worker threads, 150-frame chunks -> ffmpeg -> concat
```

## Beat sheet

| beat | words on screen | picture |
|---|---|---|
| hook | why don't spiders stick / to their own webs? | spider walks a radial of its glinting orb; camera drifts in |
| trap | this web is a trap | a fly hits the spiral and sticks; the web bulges; the spider turns, lifts its front legs, approaches |
| beads | beads of glue | macro dolly along the sticky spiral: glue droplets on a thread |
| spokes | the spokes stay dry | pan to the smooth dry radial; the hairy clawed foot descends and hooks it |
| build | building means touching glue | spider lays the sticky spiral; hind leg thrusts on the glue line; counter starts |
| count | again and again | pull back to time-lapse, spiral fills in, counter races |
| hairs | 1. a forest of hairs | side view of the foot: angled, branched setae; the glue line lands on the hair tips |
| driptip | glue slides off the tips | foot withdraws along its axis; droplets slide to the tips and release one by one |
| pullback | 2. pull straight back | top view of the hind leg: thrust, hold, quick withdrawal along its own axis |
| coat | 3. a non-stick coat | an oily sheen sweeps the foot; the glue line taps the tips and lifts away clean |
| washed | wash it off: it sticks | washed, dull foot: glue slides to the hair bases, smears, and the line is dragged along |
| answer | 1,500 · pushes per hind leg, one web · never once stuck | finished orb, spider at the hub waves; counter lands on 1,500 at centre; source credit |
