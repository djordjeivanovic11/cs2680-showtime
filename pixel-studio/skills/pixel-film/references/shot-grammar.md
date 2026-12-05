# Shot grammar

How the picture moves: shot types, camera moves, transitions, pacing, and how
to review the result. Use it when writing `shots.md` and building sequences.
Every visual event is bound to a beat or a word in the narration, never to
hand-typed seconds.

## Shot types

| Shot | What it's for | Typical duration | Camera | Pixel-art example |
|---|---|---|---|---|
| Establishing wide | Place, era, scale and mood at the start of a sequence | 4–10 s | Locked, or a pan that reveals something | A 1900s harbour at dawn: cranes, tug smoke, gulls, lit portholes |
| Push-in | Point attention at one detail; raise tension | 3–8 s | Push in to the next integer zoom step, eased | A whole control room narrowing to one blinking amber console light |
| Tracking / follow | Stay with the hero as it moves | 6–20 s | Follow with parallax; keep lead space ahead of the hero | A salmon pushing upstream, the river's layers sliding at three speeds |
| In-world diagram | Explain the mechanism on the scaffold | 15–60 s, changing every 3–8 s | Locked; push-ins on parts | A blueprint pinned to a drafting table, its lines drawing themselves; tokens moved on a map table |
| Cutaway / cross-section | Show the inside of something | 8–30 s | Locked, or a slow tilt along the section | An earth cross-section with magma rising; a hull opened to show the boilers |
| Time-lapse | Compress hours, years or centuries | 3–10 s | Locked: the world changes, not the camera | A skyline rising over decades with day–night flicker; a glacier retreating |
| Reconstruction (labelled) | A documented event that no image survives of | 8–40 s | Any; the stamp stays fixed on screen | People queueing at a street pump in 1854, `RECONSTRUCTION` in the corner |
| Archival-style photo, newspaper, document | Evidence, dates, what was said at the time | 4–10 s | Slow push-in or pan across; dive into a detail | A halftone-dithered pixel photo with a deckled edge; a front page; a court filing with redaction bars |
| Scale comparison | Make a size or quantity graspable | 6–15 s | Pull out to reveal the larger thing | A container ship stood on end beside a skyscraper; a virus beside a red blood cell |
| Map journey | Movement through geography | 8–25 s | Follow the route marker; pull out at the end | A dotted route drawing itself across a parchment map, a ship icon on it, a distance counter ticking |
| Interior dollhouse cutaway | Many simultaneous lives or parts inside one building or vehicle | 10–30 s | Pan or tilt room to room | A four-storey tenement with every room lit; a submarine's compartments |
| Act card drawn in-world | Chapter break | 3–5 s | Locked; the card arrives on a beat | `PART II · THE DIG` painted on a warehouse wall; chalk on a blackboard; a ship's log page |

A shot longer than 15 s must contain a new action or a motivated camera move,
and something must still happen in the world every 3–6 s.

## Camera vocabulary

| Move | What it does | Use for | Rules |
|---|---|---|---|
| Drift | Slow continuous travel, a few px per second | Rarely: a slow approach that builds dread or awe | Needs a reason, like any move. Never added to a held frame to make it look busy: drift is not action. A locked frame with something happening beats a drifting one where nothing does. |
| Pan / tilt | Slide across the scene | Revealing, following a line | Start and end on beats; ease in and out |
| Push-in | Zoom toward a point | Attention, tension | Lands on the next integer zoom step |
| Pull-out | Zoom away | Context, scale, consequence | Lands on an integer zoom step |
| Dolly with parallax | Camera travels; layers move at different rates | Depth, travel | Typical factors: sky 0.05–0.1, far 0.2–0.4, main 1.0, foreground 1.2–1.6 |
| Follow | Camera tracks a target | Journeys, chases | Lead space in the direction of travel; slight lag |
| Shake | Seeded, decaying, whole-pixel jitter | Impacts, launches, explosions | ≤ 0.5 s, 1–4 px; never under text being read |
| Zoom step | ×1, ×2, ×3 | Changing framing | Integer at rest; non-integer only in flight |

- **At rest:** whole logical-pixel positions and an integer zoom. Never leave a
  layer at a fractional scale.
- Every move starts and ends on a beat or word cue, and has a reason: a
  reveal, following an actor, or a punch-in on a beat.
- Anything that must stay locked to the camera mid-move (a map inside its
  frame, a label on a building) uses the camera's easing.
- Screen-space overlays (stamp, source line, quote cards) do not scale with
  the camera.
- Hold the camera still while on-screen text is being read.

## Transitions

| Transition | Tells the viewer | Duration | Use when | Avoid |
|---|---|---|---|---|
| Cut | Next | 0 | Default. Cut on a beat word or on action. | — |
| Match cut | These two are connected | 0 | A shape, position or motion rhymes across place, era or scale: porthole → moon, coin → manhole cover, pupil → planet | A forced rhyme |
| Bayer dither dissolve | Time has passed; same place, new state | 0.5–1.5 s | Before and after, seasons, eras at one location | Unrelated locations (reads as mush) |
| Iris | A beat closes; isolate one thing | 0.5–1 s | Turns; spotlighting a hero or detail | More than once or twice a film |
| Whip pan | Energy; "meanwhile, nearby" | 0.3–0.5 s | Two places in the same world | Grave or quiet moments |
| Time-lapse | A long duration, compressed | 3–10 s | Construction, decay, growth, day → night | Decoration with no story purpose |
| **Dive** | Going inside, or down a level of explanation | 1–2 s | Into a window, screen, map, document, microscope, eye | A target that isn't already on screen |
| **Surface** | Back out to the world | 1–2 s | Closing a loop that a dive opened | A surface with no matching dive |

The Bayer dissolve is pixel-native. Each pixel switches from the outgoing to
the incoming frame when the progress passes its 8×8 ordered-dither threshold.
No blended colours appear.

### Dive and surface: how to build them

1. Plant the target (window, screen, map, document, lens) on screen a beat or
   more before the dive.
2. Scale the outgoing scene about the target's rectangle until the target
   fills the frame.
3. Inside the object's rectangle the incoming scene is **opaque from the first
   frame**, and it grows with **the same zoom (about one fixed point), easing
   and progress** as the outgoing scene, so it stays locked to the object.
4. Outside the object the outgoing world keeps zooming (its pixels grow) and
   the incoming surroundings dither in mid-flight (`surround`, default 35-85 %
   of the move). Showing the whole incoming frame at once around the object
   reads as a box pasted on top, not a camera flying through.
5. Surface is the reverse: the outer scene sits behind, and the inner scene
   stays **on top and opaque** while it shrinks back into its rectangle.
6. Compute every transform about each layer's own origin, not the stage
   origin. Keep the path clear: anything standing next to the object sweeps
   past at huge zoom.
7. Land on an integer zoom and whole pixels.
8. After diving, keep context at the frame edges: a window frame, the post of
   the sign, the rim of the lens. The viewer should still know where they are.
9. Render frames at 25 %, 50 % and 75 % of the transition and look at them.
   Any double exposure fails.

### Choosing

- Cut by default. Most of the film is cuts and camera moves.
- One signature transition per film, named in `world.md`. The dive is the
  house signature; each film chooses its own dive objects.
- Dissolve for time, match cut for connection, iris for an act ending.
- Never put two non-cut transitions back to back. Every transition starts on a beat.

## Pacing

| Element | Target |
|---|---|
| Picture change (an action, an event, new info; a camera move alone doesn't count) | every 2–4 s in the hook, every 3–6 s after |
| New shot or major camera move | every 6–15 s |
| Hold with nothing happening | ≤ 4 s, only for deliberate emphasis or reading |
| Hook (cold open on the most dramatic image) | 0:00–0:30; the topic visible on screen in the first 5 s |
| Central question stated | by 0:30 |
| Re-hook ("but there was a problem…") | every 2–3 min |
| Act card | every 3–6 min |
| Bookend | the opening image returns, changed, at the end |

## Every shot is a composed illustration

- [ ] Foreground, midground and background, each in its own value range.
- [ ] One clear light source; highlights and shadows agree with it.
- [ ] Atmosphere: fog, dust, haze, rain, particles or light shafts.
- [ ] One focal point the eye reaches first, where the narration is pointing.
- [ ] Background at least two ramp steps darker or less saturated than heroes and data.
- [ ] Something happens: the action-column event is on screen. Idle life
      (dust, flicker) and camera drift are texture and don't count.
- [ ] Idle life somewhere in frame, but not competing with the focal point.
- [ ] The people and places the narration names are recognizable as
      themselves, not generic stand-ins.
- [ ] Any text is minimal, in-world and in a pixel font.
- [ ] Evidence shots carry a stamp and a source line.

**Template test:** could this frame pass for a slide with a picture pasted on
(a title at the top, boxes with numbers, a footer)? If yes, redraw it so the
information sits on an object in the world.

## Sequences

A sequence is one location with continuous camera work, usually 20–90 s and
several beats. A 60-second film has roughly 8-14 sequences.

| Part | Beats | What happens |
|---|---|---|
| Entry | 1 | Transition in on a beat: a cut, a match cut or a dive from the previous sequence |
| Establish | 1–2 | Where, when, who. The hero is visible. |
| Develop | 2–8 | The scaffold changes one nameable thing per beat. A new action every 3–6 s. |
| Turn | 1 | A reveal, a key number or a re-hook |
| Exit | 1 | Transition out on a beat, on motion or on the image the next sequence picks up |

- Plan the camera path as keyframes on beats.
- Keep one id per object for the whole sequence. Use a new id when something
  should not travel across the scene (a crowd at a different place).
- Write one `shots.md` row per beat. The **action** column is required: it
  names what happens in the world (who or what does what). A camera move,
  drift, parallax or texture is never an action; the screening director
  ([review-panel.md](review-panel.md)) rejects a row whose only motion is one.

```
| beat | seq            | shot              | camera                  | action                 | on-screen text     | SFX            |
|------|----------------|-------------------|-------------------------|------------------------|--------------------|----------------|
| b31  | s07-launch-pad | establishing wide | locked, ×1              | crowd arrives, waves   | —                  | bed: coast-dawn |
| b33  | s07-launch-pad | push-in           | ×1 → ×2 on tower        | tower lights blink     | —                  | —              |
| b35  | s07-launch-pad | date card         | locked                  | card drops on its sign | JULY 16, 1969 [c22] | low thud       |
```

## Contact-sheet review

Run `node toolkits/pixel-space/tools/keyframes.mjs <film-dir>` and view the contact sheet in
`out/`. Sample a frame per beat (about 20-30 frames for a 60-second film). Then
check:

- [ ] Every frame is a full-bleed scene in the same world; none reads as a slide.
- [ ] The hero appears throughout and reacts to what is said.
- [ ] The scaffold persists and returns at least once.
- [ ] The last frame equals the first.
- [ ] **Squint test:** the most important thing in each frame is the most visible.
- [ ] **Phone test:** at about 25 % size, key numbers and labels still read.
- [ ] **Sound-off test:** played in order without narration, the frames still
      tell the gist.
- [ ] Mid-transition frames are clean (no double exposures).

Pick the **5 weakest shots**, redo them, re-render, and check again. Record
which shots were redone, and why, in `out/qa-report.md`.
