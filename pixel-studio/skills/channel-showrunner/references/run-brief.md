# Unattended run brief

An overnight or batch run starts from a written brief. Claude Code reads it once at the start and
again after any resume, so it must hold everything a fresh session needs. Write the concrete brief
for a channel in `films/<channel>/OVERNIGHT-BRIEF.md` (or a dated name). It is a run file, not a skill:
it names films, voices and budgets; this template names none.

## Template

```markdown
# Run brief: <channel>, <date>

## Goal
<one sentence: which films reach which gate, e.g. "every film in scope reaches story-locked and a
silent-draft visual pass, with re-record estimates ready for the owner">

## In scope, in order
1. films/<channel>/<slug>: current status, target gate
2. ...
Out of scope (read-only): <published films, other channels, films/tests>

## Authority
- Allowed without asking: <creative calls, script rewrites, scene repairs, local renders, local commits on a run branch>
- Forbidden: paid generation, upload/publish/delete, push/merge, editing skills/ or shared repo rules, reading secrets
- Owner decisions to prepare, not take: <voice, credits, publication, angle changes beyond the brief>

## Budgets and limits
- Agents: <max concurrent, e.g. 3 including any workflow agents>; one author per film stage
- Wall clock / disk: <e.g. stop new work at 07:00; keep 30 GB free>
- Retries: two attempts per diagnosis, then mark blocked and move on

## Gates and exit criteria
<per film: which gates must pass, with which evidence; the status words from SKILL.md>

## Where state lives
- Per film: <film>/review/production-state.md (run-state.md)
- Batch digest: films/<channel>/OVERNIGHT-STATUS.md (links to each film's state; never a competing truth)
- Channel lessons: channels/<channel>/audits/ and learnings.md (orchestrator only)

## Resume
On any restart: read this brief, the digest and each production-state.md; verify against the
checkout (run-state.md, "Resume verification"); continue from the next safe action. Resume a
paused Workflow with its run id rather than starting it again.

## Final report
<the fields the owner wants in the morning digest; SKILL.md "Owner digest" is the default>
```

## Writing it well

- Give the goal as a gate, not "finish everything". A run that cannot pay for voice cannot reach a
  voiced gate, so say which gate is the honest ceiling.
- Order the films so later ones benefit from what the first teaches: usually the film closest to
  done first, unless an earlier stage is broken across all of them.
- Name what each film's existing paid artifacts are and what a change would invalidate, so the
  run can batch script changes and produce one re-record estimate per film.
- Keep the agent count at the number of independent lanes. A fresh reviewer per gate matters more
  than parallel authors.
- If the run uses the Workflow tool, the brief must say so in the owner's words ("use a workflow"),
  and the workflow should be one film at a time with its own resumable phases.
