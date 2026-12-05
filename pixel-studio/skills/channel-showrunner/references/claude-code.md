# Claude Code execution

This repository is a Claude Code project plugin. Run Claude Code from the repository root so it
loads `CLAUDE.md`, the project skills and `.claude/settings.json` hooks.

## Context design

- `CLAUDE.md` holds the short invariants that apply to every film.
- Skills hold stage methods and are loaded only when relevant.
- Hooks inject short compasses and deterministic checks; they do not replace reading a skill.
- Subagents provide fresh context for independent research or review.
- Durable state belongs in repository artifacts and review reports, not only in chat history.

At the start of a full run, explicitly invoke `channel-showrunner` and name the channel or film.
The showrunner loads stage skills as work reaches them. Do not load every long reference into every
agent.

For an unattended run, give Claude Code a bounded run brief: channel and films in scope, desired
gate, priority order, wall-clock/compute/disk ceiling, allowed external effects, forbidden paid or
destructive actions, and the owner-digest destination. "Finish everything" is not a safe retry or
publication policy.

## Agent pattern

Use a small team:

1. **Showrunner/integrator:** owns status, shared channel files, dependencies and final decisions.
2. **Stage author:** researches or repairs one bounded stage.
3. **Fresh reviewer:** receives only viewer-facing inputs required by the gate.
4. **Specialist reviewer when needed:** accuracy, contested-topic neutrality or technical render
   evidence.

Fold review lenses according to `skills/pixel-film/references/review-panel.md`. More agents do not
create more independence when all receive the author's intentions and earlier verdicts. Give a
fresh reviewer the artifact, rubric and minimum context, then compare its result to the automated
checks.

## Delegation contract

Every delegated task names:

- exact files or subtree it owns;
- skills and references to load;
- read-only context;
- output and gate;
- tests or renders to run;
- external actions that are outside scope;
- requirement to report literal failures.

Do not let parallel agents edit shared channel memory or the same film stage. The showrunner
integrates one completed unit before starting dependent work.

## Resumability

An unattended run records after every gate:

- source revision;
- artifact paths and hashes when material;
- commands and exit codes;
- what was visually or audibly inspected;
- current status and stale dependencies;
- next command and its prerequisites.

Write those fields to the canonical file defined in [run-state.md](run-state.md). On resume, read
the file and inspect the checkout before relying on conversation continuation. Do not replay
completed paid or external actions. Publishing uses the idempotent journal in `ops`.

`claude --continue` or `claude --resume` can restore conversational context, but neither proves
that artifacts, approvals or external jobs are current. The repository state remains authoritative.

## Hooks

Keep global hooks short. The existing attention, virality, teaching, continuity and human-voice
compasses belong at session and subagent start because they affect every viewer-facing artifact.
The four orchestration skills are stage owners, so load them explicitly through the showrunner
rather than injecting their full methods into every edit. `scripts/director-hook.mjs` (PostToolUse
on Write|Edit) only reminds: the first time a session writes one of their stage files it prints
that skill's stage checklist from its `checklists.md`:

| File written | Skill and stage |
|---|---|
| `films/<channel>/queue.md` | showrunner `commission` |
| `channels/<id>/learnings.md` | showrunner `learn` |
| `<film>/review/production-state.md` | showrunner `production` |
| `<film>/publish/*.json\|md` | showrunner `release` |
| `<film>/brief.md` | editorial-director `idea` |
| `<film>/script.md`, `<film>/narration/editorial.md` | editorial-director `script` |
| `<film>/review/rough-cut/*.md` | editorial-director `rough-cut` |
| `<film>/shots.md` | audiovisual-director `shots` |
| `<film>/review/animatic/*.md`, `<film>/review/final/*.md` | audiovisual-director `animatic`, `final` |
| `<film>/audio/performance.md`, `<film>/audio/voice.json` | voice-performance `plan` |

Renaming a `## stage:` section in a checklist breaks this map; `director-hook.test.mjs` catches it.

## Skills stay channel-agnostic

Skills hold methods that serve every channel. Channel facts live in `channels/<id>/`: identity,
pillars, continuity, knowledge, learnings, and `audits/` (how that channel's films actually failed
each skill's checks). Film facts live in `films/<channel>/<slug>/`. A skill may describe what a
channel file contains and when to read it, never one channel's films, voice or settings. When a
run discovers a channel-specific lesson, write it to that channel's files; change a skill only for
a pattern that would hold on any channel.

Claude Code reloads shared project settings from `.claude/settings.json`; confirm the active
configuration with `/status`, and use `claude doctor` when a skill or hook is not discovered.

