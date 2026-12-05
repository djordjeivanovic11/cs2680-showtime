# The short-form loop (Why Arcade)

Detail for `SKILL.md`.

## Files per film (films/why-arcade/<slug>/)

| File | Stage | Owner |
|---|---|---|
| `brief.md` | topic, question line, number and source, pillar, hook/meter/camera/hue/hero, first-3-s description | showrunner |
| `research/ledger.md` | every number and claim with its primary source; reconstruction labels | researcher |
| `short.js` | the beat sheet: plates, the live number, timing cues, scenes | beat-sheet author |
| `scenes/`, `data/` | the lit and 3D pixel world | scene author |
| `audio/` | music, effects, mix (`score-and-sfx`) | sound author |
| `out/short.mp4`, `out/cover.png` | render and cover | render, cover author |
| `captions.md` | per-platform caption, hashtags, title | caption author |
| `publish.md` | per-platform caption drafts written by `short.mjs` | caption author |
| `review/production-state.md`, `review/policy-check.md` | state and gates | showrunner |

The batch plan: `films/why-arcade/batch-<date>.md` (one row per film: slug, pillar, question line, number,
hook, meter, camera, hue, hero, first-3-s, status).

## The batch read (the sameness gate)

One fresh reviewer, given only the batch's frame sheets (frames at 0 s, 0.5 s, 1 s, 3 s, the turn, the number,
the close), the cover grid at 360 px and the captions, answers per pair: could a viewer swap these two
films? Alike first 3 s, the same hue, the same hero, the same hook formula or the same caption opener fails
the pair; the fix is upstream (a different angle, hero or first picture), never a recolour. `policy_check.py`
short-form mode adds the mechanical comparison of on-screen words and covers against every film on the channel.

## Resuming

`review/production-state.md` per film (format in run-state.md) and the batch plan are the resume index. A
resumed run reads them, checks the artifacts' hashes, marks stale dependencies (a changed beat sheet stales
timing, sound, render, cover and captions), and continues from the earliest unpassed gate.
