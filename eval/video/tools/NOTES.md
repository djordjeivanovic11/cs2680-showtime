# The online tools on the boomerang question (run 6 December 2026)

Baseline 1 for the product track: the strongest existing tools, run on my task. I ran Fliki, Pictory and HeyGen
by hand in a browser, on their free plans, on the boomerang question from the picture test. Each got the detailed
prompt below, the closest these tools have to the long prompt Claude Code got. I accepted every default and edited
nothing.

| Tool | Asked for | What came back | Notes |
|---|---|---|---|
| Fliki | 55-65 s | 720x1280, 30 fps, 40.2 s, with voice and music, "Fliki.ai" watermark | a smooth cartoon 3D look with smiling faces on the boomerang, no pixels; a glider plane stands in for the wing; captions cut mid-word ("SPINN", "hits faster air than") |
| Pictory | 55-65 s | generated, but the free plan would not download it | stills are screenshots of the editor's preview at 780x1396; one of the eight moments (70%) could not be captured; flat 8-bit sprites; captions caught mid-reveal; the number shown is 427.2 m ("longest") |
| HeyGen (Video Agent) | 55-65 s, then 35-40 s | first account: ran 1,652 s (27.5 min) of planning, research and building, then stopped with "Free videos can be up to 60 seconds. Upgrade your plan", no video. Second account, 40 s prompt: 720x1280, 25 fps, 35.9 s, with voice and music, "HeyGen" watermark | the look changes from shot to shot (flat 2D sprites, then a voxel boomerang on a purple grid); the number is 238 metres, the returning-throw record |

The full exports are kept outside the repository (they are made of the vendors' stock and voices); only the stills
are here, in `fliki/`, `pictory/` and `heygen/`, named by the percentage of the film they were taken at.

Judged like the picture-test films by `eval/video/score_tools.py`: scores in `../ratings/tool_scores.csv`, the
six-film side-by-side ranking in `../ratings/tool_ranks.csv`, contact sheets in `../ratings/sheets/tool-*.jpg`.

## The prompt (HeyGen's second run used the same text with the times scaled to 40 s)

```
Make a vertical (9:16) explainer video, 55 to 65 seconds, that answers: "why does a boomerang come back?"

Look: retro pixel art that feels 3D. Every object is a lit, shaded 3D shape with depth and soft shadows, shown as
crisp, visible square pixels, like a modern pixel-art video game. One warm light from the upper left, a thin bright
rim on the edges, one main colour per scene. No photos, no live-action footage, no cartoon clip art. Keep the same
boomerang and the same thrower in every scene.

Story, in order:
1. (0-5 s) A boomerang spins toward the viewer. On screen: "why does a boomerang come back?"
2. (5-15 s) It's thrown across a field and curves away, out of sight.
3. (15-30 s) Close-up of one arm in cross-section: it's shaped like a wing, so air flowing over it makes lift.
4. (30-45 s) The spinning boomerang from above: the arm moving forward meets faster air than the arm moving back,
   so one side lifts more, and the spin turns that tilt into a steady turn.
5. (45-55 s) The full circle of its flight, drawn as a path, ending back at the thrower's hand.
6. (55-60 s) One exact number about boomerangs, from a source you found, large on screen with a few words saying
   what it is and where it's from.

On-screen words: lowercase, at most 6 words at a time, large and readable, in the upper part of the frame, never
cut off. Narration: friendly and plain, one short sentence per scene, never reading the on-screen words aloud.
Music: light and curious.
```
