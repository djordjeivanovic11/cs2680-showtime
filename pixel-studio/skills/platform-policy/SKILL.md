---
name: platform-policy
description: "Check a Why Arcade film or the channel against the platform rules in force today - Instagram Reels, TikTok and YouTube Shorts - in three layers (will it stay up, be recommended, stay eligible for platform programs): inauthentic and mass-produced risk, near-duplicates, labels for code-drawn pixel art with code-composed music, sensitive topics. Use at ideation (topic risk), at beat-sheet lock (originality and sensitive topics), before releasing a batch (policy_check.py short-form mode plus the fresh originality review), when a video is limited, labelled or loses reach, and monthly to re-verify the register. The virality skills own how to win distribution; this skill owns the rules and their consequences."
---

# Platform policy

A film can be excellent and still go nowhere: removed, kept out of recommendations, or refused
platform programs. The platforms now judge whole channels, and their sharpest rules (inauthentic content,
reused material, unoriginal accounts) are aimed at exactly the shape of this studio: one operator and one
pipeline making films with code, which looks mass-produced from outside. This skill keeps every film clearly on the
right side, and keeps the rules current, because they change every few months.

The rules live in [references/register.md](references/register.md), each with an ID, its source, its
confidence and the date it was last verified. The judgement half of the gate is
[references/originality-review.md](references/originality-review.md).

## Three layers, every platform

| Layer | The question | Failure looks like |
|---|---|---|
| **Stay up** (removal) | Does it break a community guideline, spam, misinformation, copyright or disclosure rule? | removed, struck, a Short blocked by Content ID |
| **Be recommended** | Will the platform show it to people who don't follow us? | "For You-ineligible", "not recommended to new audiences", Shorts reach cut for unoriginal content |
| **Stay eligible** | Does the channel qualify for the platform's programs? | refused or removed for inauthentic content, limited ads |

A film that passes the first layer can still fail the other two silently: nothing is removed, the
views just never come. That silent failure is the one this skill exists to prevent.

## What protects us

Our films are original by every platform's own test: our research, our beat sheet, our code-drawn
world, a story with a point of view and a sourced number. The risks are all about **looking
mass-produced**:

1. **Sameness** (Y-MON-1, Y-REM-1, T-REC-1, T-REC-4): interchangeable first 3 seconds, one hook
   formula, one cover layout, one structure every film follows, boilerplate captions. Reviewers and
   classifiers judge the account's newest and most-viewed films together, so one templated film
   taints the rest.
2. **Near-duplicates and reposts** (T-REC-1, I-REC-2, Y-REC-1): the same file twice on one platform,
   a re-cut with the same plates, another app's export with its watermark, a clip from another
   creator (never ours to post).
3. **Unoriginal sources** (another channel and any genre peer): the genre is open, their
   identity is not: no copied name, wording, topics, characters or look (identity.md bans).
4. **Labels decided carelessly** (X-DIS, Y-DIS, T-DIS, I-DIS), see Labels below.
5. **Inhuman pace** (H-CAD): bursts of posts on one account. Never more than 2 posts within one hour;
   a new account earns its volume gradually. `policy_check.py` WARNs on a burst.
6. **Graphic or unsettled sensitive content** (Y-ADS-SENS, T-REC-2, I-REC-3); health, money, law or
   politics are explained with sources, never as advice.

None of these is fixed by editing words. Each is fixed upstream: a different topic, hero, hook
type, first picture or cut.

**What keeps a batch safe:** (1) each film bespoke: its own topic, world, hero, hue, hook
type, meter type, camera move and first 3 seconds, tracked in `channels/why-arcade/continuity.md`'s
rotation log; (2) no reposts: a film goes up once per platform, as the same clean master with a
platform-specific caption, cover and hashtags, never an export from another app; (3) no
near-duplicates: `policy_check.py` compares on-screen words and covers against every other short and
the fresh originality review reads the batch together, not film by film; (4) a quality floor
the owner has seen: batch approval, a sample watched; (5) a step back on any
notice, any sharp reach drop on three films in a row, or two near-alike films; (6) no engagement
bait, no foreign marks, sourced numbers; (7) symbolic, non-graphic treatment of sensitive history.
If volume ever forces a template, post fewer films.

## Labels for code-drawn pixel art with a synthetic narrator

The pictures are clearly non-realistic animation, the music is composed in code or by a music model, the
effects come from a sound library, and the narrator (Annika) is a synthetic voice. Each platform words its
rule differently, so decide per platform and note the reason:
- **YouTube** `containsSyntheticMedia`: required for realistic altered or synthetic content, not animation;
  AI music asks for disclosure only when it is the main focus (Y-DIS). A realistic synthetic voice is the
  case to think about.
- **TikTok** AI label: the rule covers "realistic-looking scenes or people" (T-DIS); accept an automatic
  label if TikTok applies one (C2PA, detection).
- **Instagram** AI info: Meta's rule names realistic pictures and realistic-sounding audio (I-DIS); a
  realistic synthetic narrator can fall under it. When unsure, label.
Labels are visible to viewers, so decide them per film with a reason and note the choice in
`channels/why-arcade/learnings.md`. Never write "AI" in anything a viewer reads except a platform's own label (H-NOAI).

## When to use it

| Stage | Do |
|---|---|
| **Ideation** (brief) | Check the topic against the sensitive-topic rules (elections, war, health, money): fine to make, but plan the neutral, non-graphic, sourced treatment now. Check the hook shape and structure against the channel's last 5 films (rotation in `channels/<id>/continuity.md`). |
| **Beat-sheet lock** | Run `policy_check.py <film>` (short-form mode reads captions.md and short.js text). Run the originality review, questions 1-6. |
| **A batch** | N films whose first 3 s, hue, hero and hook type all differ; each unique to one account per platform; the batch read together by one fresh reviewer. |
| **Release** (captions written) | Run `policy_check.py <film>` again (add `--short` to force the mode): no BLOCK, every WARN answered in the report's reviewer notes. Run the full originality review on the master. |
| **A video is limited, labelled or loses reach** | Find the rule in the register, read the platform's notice (Studio, Account Status, TikTok Studio), and repair the earliest artifact that caused it. Record the case in `channels/<id>/learnings.md`. |
| **Monthly** | Re-verify the register (below). |

## The check

```bash
python3 -I skills/platform-policy/scripts/policy_check.py films/<channel>/<slug>
uv run -q --with pillow python -I skills/platform-policy/scripts/policy_check.py films/<channel>/<slug>   # adds thumbnail look-alikes
```

It writes `<film>/review/policy-check.md` and exits 1 on any BLOCK. Areas: publish drafts (kids and AI
decisions made with reasons, Short length, label defaults per platform), text (engagement bait,
viewer-facing AI credit), audio provenance, sameness against every other film on every channel,
pace per account, sensitive topics, and the register's freshness.

Verdicts:

- **BLOCK**: fix before release. Missing kids or AI decisions; a Short over 3 minutes; narration that
  repeats another of our films (10%+ shared 6-word phrases, or a 40-word run).
- **WARN**: a reviewer reads it and writes, under "Reviewer notes", why it's fine or what changed.
  A WARN answered by "accepted" without a reason counts as unanswered.
- **INFO**: context for the reviewer.

The script is half the gate. The other half is the originality review, by a fresh reviewer, with the
inputs and questions in [references/originality-review.md](references/originality-review.md).

## Owner decisions

Labels are visible to viewers, so the label choice per film and platform is the owner's. Record it in
`channels/<id>/learnings.md` with its reason. The viewer-facing text never credits AI (H-NOAI). Also the
owner's: raising the pace of posting, and accepting a RISK the originality review leaves open.

## Keeping the register current

Platforms change these rules every few months (the Shorts originality change of 2026-10-01, TikTok's
guidelines of 2026-09-24, Instagram's carousel rule of 2026-04-30, YouTube's July 2026 clarification).
So:

1. **Monthly**, and whenever `policy_check.py` reports rules older than 30 days: re-verify the
   register. One fresh researcher per platform, each given that platform's section of the register
   and told to confirm each rule on the official page, find anything new or changed since its
   `verified:` date, and return the same entry format with a short verbatim quote and a confidence.
2. Update each entry's text, source and `verified:` date. Put a changed rule's old wording under
   "superseded" with the date, so a past decision can still be understood.
3. Never promote a single third-party report to a rule; list it under "Unconfirmed reports".
4. When a change affects distribution craft, update the matching virality platform skill too, and
   say in its evidence file that the register supersedes it.
5. When a rule tightens, run `policy_check.py` on every film still waiting for release.

## Boundaries

- `virality` and its platform skills own how to win the click, the share and the feed. This skill
  owns what the rules allow and what they pay for. Where they disagree on a rule, the register is
  newer; fix the virality file.
- `field-study` owns originality against other creators (`overlap.py`). This skill owns originality
  across our own catalogue.
- `continuity` owns what varies between films (hook and structure rotation). This skill checks that
  the rotation actually happened.
- A policy pass never replaces the owner's approval, and the owner's approval never waives a BLOCK.
