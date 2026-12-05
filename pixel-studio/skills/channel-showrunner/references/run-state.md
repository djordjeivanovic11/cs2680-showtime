# Durable production state

Use `<film>/review/production-state.md` as the canonical resume index for a film. A batch report
summarizes several of these files; it does not replace them. This state file is an index to actual
artifacts, commands and gate reports, not a new review or a claim that those reports passed.

## Required record

Keep the file short and update it after a coherent unit of work, after a gate, before a long job,
and before ending an unattended run.

```markdown
# Production state: <channel>/<slug>

- Updated (UTC): <timestamp>
- Source: HEAD <sha>; working tree <clean or exact relevant dirty paths>
- Status: <most specific achieved status>
- Artifact ceiling: <plan | silent draft | voiced animatic | cut | master>
- Active gate: <gate and PASS | REVISE | BLOCKED | UNTESTED>

## Current evidence
| input or artifact | revision/hash | evidence actually inspected | gate report |
|---|---|---|---|

## Stale dependencies
| artifact | invalidated by | rebuild or recheck required |
|---|---|---|

## Blockers and authority
- <owner decision, credential, budget, unavailable capability, or literal failure>
- Paid/external actions completed: <receipt or none>
- Paid/external actions forbidden or pending: <exact action>

## Next safe action
- Action: <one bounded action>
- Prerequisites: <files, approval, free space, tool availability>
- Command, when deterministic: `<command>`
- Stop condition: <observable pass, failure, attempt limit, or time/compute ceiling>

## Learning carried
- Hypothesis or channel learning: <exact entry or none>
- Implementation evidence: <where it appears in this film, or not implemented>
```

Use a file hash for generated audio, video, package images and manifests when identity matters.
For editable source, record HEAD plus relevant dirty paths and the file revision or hash used by
the gate. Do not claim the whole working tree is clean without checking it. Keep raw analytics,
tokens, private read-backs and secrets out of this repository file.

## Resume verification

Treat the state file as a claim to verify:

1. Inspect the checkout and relevant dirty paths.
2. Confirm that every current artifact exists and matches its recorded identity.
3. Open the linked gate report and confirm it covers that same identity and artifact ceiling.
4. Check whether an upstream input changed after the report.
5. Downgrade the status and mark affected rows stale when any check fails.
6. Read the publisher journal before retrying an external operation; never infer failure merely
   because a previous session ended.

Conversation continuation can recover context, but it is not production state. A fresh session
must be able to find the next safe action from the checkout alone.

## Invalidation map

Invalidate the narrowest truthful set, then verify the transitive effects:

| Change | Usually stale or requires recheck |
|---|---|
| title or thumbnail promise | package review, opening hook, ending payoff |
| central claim, evidence or mechanism | editorial contract, script, teaching/accuracy review, affected pictures and all spoken/cue-dependent outputs |
| spoken script text | performance, narration audio, timing, captions, mix, animatic and cue-dependent renders |
| selected narration take or assembly | timing, captions, mix, word-cued picture and all voiced audiovisual screenings |
| world, shot or scene | visual-plan/animatic evidence, affected renders and audiovisual screening |
| music, SFX or mix | encoded cut, intelligibility check and audiovisual/final screening |
| channel identity, terminology or taught knowledge | affected package, script, visuals and continuity reviews; do not rewrite unrelated locked films automatically |

An entry may say `recheck` instead of `rebuild` when the underlying artifact did not change and the
old evidence still covers its identity. Explain why. Never preserve a downstream PASS only because
regeneration is expensive.
