---
description: Full fresh-context review panel on a rendered Why Arcade film (attention, editorial, audiovisual, teaching, human-voice, continuity, platform policy, originality)
argument-hint: "<film folder, e.g. films/why-arcade/<slug>>"
---

Review the rendered film `$ARGUMENTS`. You coordinate; the reviewers must not be the film's authors, and each starts with fresh context (spawn agents, at most about 5 at once, and tell each exactly which skills to load).

Evidence first: the film's `out/short.mp4` (watched muted and with sound), `audio/narration.wav` when present, `out/contact-sheet.png`, `out/verify.md`, `out/covers/`, `captions.md`, `short.js`, `research/ledger.md`, `brief.md`. A silent draft gets only a visual verdict.

Reviewers and what each loads and applies:
1. Attention: `attention` (`references/attention-review.md` if present), `python3 skills/attention/scripts/short_map.py <film>`; first 3 s with sound off.
2. Editorial: `editorial-director`; the one causal story, two turns, share line, the number lands by about 80%.
3. Audiovisual: `audiovisual-director`; plate against picture, each narrator line against its plate (the redundancy rule), ducking, the square's moments, music hits, loop point; sound on and off.
4. Teaching: `teaching` (explanation review): can a viewer who saw only the film say the why and the number?
5. Human voice (ear reviewer): `human-voice` (`references/ear-review.md`); `python3 skills/human-voice/scripts/tells.py <film>/short.js` and `captions.md`, plus the narrator's lines read alone and heard (speech rhythm; no line reads a plate).
6. Continuity: `continuity`; hallmarks fixed, world/hero/hue/hook/meter/camera varied against `channels/why-arcade/continuity.md`.
7. Platform policy and originality: `platform-policy` (`python3 -I skills/platform-policy/scripts/policy_check.py <film>`, `references/originality-review.md`) and `field-study` (`overlap.py`, resemblance review); and the house quality bar panel in `skills/pixel-film/references/review-panel.md`.

Write each verdict (PASS, REPAIR with named fixes, or BLOCK) to `<film>/review/<skill>.md`, and a summary to `<film>/review/panel.md`. Repairs go back to the stage's owner, then to a different reviewer. Report the verdict table to the owner; do not edit the film yourself, and never post or spend.
