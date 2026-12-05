# Platform policy checklists

The text the platform-policy hooks inject (`scripts/platform-policy-hook.mjs`). The `compass` goes
into every session and subagent; each `stage:` section goes in the first time an agent writes that
stage's file in a session. The rules and sources are in [references/register.md](references/register.md). Keep each section short.

## compass

PLATFORM POLICY COMPASS (full method in skills/platform-policy/SKILL.md, rules with IDs and sources in references/register.md). Why Arcade makes about 60-second pixel films for Instagram, TikTok and YouTube Shorts. A film can be excellent and still go nowhere: removed, kept out of recommendations, or refused platform programs. Platforms judge whole accounts, and their sharpest rules target one operator running one pipeline. Before a topic, beat sheet, caption or release batch is done:
1. Three layers on every platform: stays up, gets recommended, stays eligible for platform programs. The silent failures are the last two.
2. Never interchangeable: no film's first 3 seconds, hook, structure, ending, caption opener or cover layout may be swappable with another's (inauthentic and mass-produced content, judged at account level). Rotate world, hero, hue, hook type, meter type, camera move.
3. Each film goes up once per platform, as one clean master with its own caption, cover and hashtags; never a repost, never another app's export, never a near-duplicate, never a copy of another channel's name, wording, topics or look.
4. Volume is earned: post at a pace where every film is bespoke; never more than 2 in an hour. A notice, a sharp reach drop or two near-alike films means slow down.
5. On health, money, law or politics explain with sources and never advise; conflict symbolically and non-graphic.
6. Labels decided per platform with a reason; viewers never read an AI credit.
Run `python3 -I skills/platform-policy/scripts/policy_check.py <film>` (short-form mode is automatic for a film with short.js or captions.md) at beat-sheet lock and release, plus the fresh originality review. Before ideating, planning cadence, writing captions or diagnosing lost reach, load the `platform-policy` skill with the Skill tool.

## stage: idea

- Sensitive topic (elections, war, health, money, self-harm)? Fine to make: plan the neutral, sourced, non-graphic, symbolic treatment now, and no claim about anything not settled.
- Compare the hook shape, first picture and structure with the last 5 films and the batch: it must not be swappable with any of them, and never resemble another channel's topics or wording.
- Are the N films in the batch all different in pillar, hue and hook type?

## stage: script

- Run `policy_check.py <film>`: no near-duplicate on-screen words against our other shorts; answer every topic and sameness WARN in the reviewer notes.
- The first plate and the opening are this film's own, not the channel's formula; the caption's first line differs from the last films' openers.
- The exact number has its source on screen; no advice on health, money, law or politics.

## stage: release

- Every YouTube upload sets `selfDeclaredMadeForKids` and `containsSyntheticMedia` with reasons; every social post sets its AI label with a reason.
- No engagement bait and no AI credit in titles, captions, hashtags or tags; no links in captions.
- Each film unique to one post per platform, one clean master; a Short over 60 s has audio we own (Content ID blocks it worldwide).
- Posts are spread out: none within an hour of another on the same account.
