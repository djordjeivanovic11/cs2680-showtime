# Research and priors

Checked 2026-11-07. Primary sources define platform and tool behavior; the project's own artifacts
define the production method.

## Claude Code

- [Settings](https://code.claude.com/docs/en/settings): shared project settings live in
  `.claude/settings.json`; run from the project root and verify loaded sources with `/status`.
- [Feature overview](https://code.claude.com/docs/en/features-overview): persistent rules belong
  in `CLAUDE.md`, reusable workflows in skills, fresh isolated work in subagents, deterministic
  event behavior in hooks. This supports a short always-on compass plus stage skills.
- [Troubleshooting](https://code.claude.com/docs/en/troubleshooting): `claude --continue` and
  `claude --resume` recover a conversation after restart. They do not validate repository or
  external state, which is why the showrunner keeps an artifact-indexed resume record.

## YouTube measurement and experiments

- [Analytics metrics](https://developers.google.com/youtube/analytics/metrics):
  `audienceWatchRatio` is absolute viewing at a point and may exceed 1 with rewatches;
  `relativeRetentionPerformance` compares with similar-length videos. Neither identifies cause.
- [Audience-retention moments](https://support.google.com/youtube/answer/9314415): dips may be
  skips or abandonment; spikes may be rewatching or sharing and can also signal confusion. The
  diagnostic therefore records competing explanations before promoting a learning.
- [YouTube title and thumbnail tests](https://support.google.com/youtube/answer/16391400): the
  native experiment can test up to three packages and selects on watch time. It is stronger
  packaging evidence than uncontrolled before/after comparisons.
- [YouTube API developer policies](https://developers.google.com/youtube/terms/developer-policies):
  API writes require prior express consent; authorized analytics and statistics may be stored while
  authorization and source objects are reverified at least every 30 days.
- [Additional derived-metrics policy](https://developers.google.com/youtube/terms/derived-metrics-policy):
  expanded derived metrics and longer statistical-data storage require the accepted analytics-use
  amendment. Verify the approved use case before adding or retaining a derived join. the project's
  current implementation deliberately purges snapshots and derived reports after 30 days.

## Repository priors

- `skills/virality/FEEDBACK_LOOP.md`: observations, learnings and rules with minimum samples.
- Channel audits in `channels/<id>/audits/`: per-channel evidence of how finished films failed
  (scripts that passed lexical lint but kept machine rhythms; explanations that left gaps in a
  mechanism). They show why component linters cannot approve a whole film, and why causal editorial
  and audiovisual gates must come before expensive production. Read the current channel's audits;
  this skill cites none, because it serves every channel.

## Project judgments

These choices are governance decisions rather than findings from one study:

- a single showrunner owns dependency state and cross-skill conflicts;
- a fresh reviewer does not receive the author's intent or earlier verdict;
- a channel learning needs repeated comparable evidence before it becomes a shared skill rule;
- owner feedback applies immediately as channel direction, while the underlying gate changes only
  after a recurring failure pattern;
- final owner watch and publication authorization remain the last two human controls.

