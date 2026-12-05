---
name: field-study
description: Study what already exists before writing a Why Arcade short - 5-8 existing short-form videos on the topic (public search and public pages only: their on-screen words, hook, structure, length, sound, and the comments that show what viewers misunderstood or asked) and, once per channel, the best short-form channels in the area - to find what the whole field assumes, then make something different and better, never a copy. Use at ideation before the beat sheet, when choosing or repairing an angle, before locking a beat sheet (the overlap check on the words and a resemblance review), when refreshing the channel's craft benchmark, and when results come back. Thumbnails and covers stay with the thumbnail skill; distribution with virality.
---

# Field study (short-form)

Someone has usually made a short about our topic already, and the genre's leader has made dozens.
Their on-screen words show how they framed it, their comments show what viewers still did not get or
wanted next, and the set shows what every one of them assumes. A field study reads all of that, decides
what we keep, change, avoid and add, and then gets out of the way while we write. Its output is
**decisions in our own words**, never a pile of notes and never a model to imitate. Every Why Arcade film
is bespoke and never a copy of another channel or anyone else; competitor films are for side-by-side
quality checks and for finding the angle nobody took.

## Two modes

- **Topic scan** (every film, at ideation, before the beat sheet): 5-8 short-form videos on the topic ->
  `films/why-arcade/<slug>/research/field.md`.
- **Masters study** (once at setup, then every ~20 films): the best short-form channels in the area,
  measured with our own instrument -> `channels/why-arcade/field.md`.

## How (search and public pages only)

1. **Draft first.** Before opening any video, write our own ten-line version, dated: the question, the
   surprise, the first picture, the hook plate, the two turns, the number. Then study, then compare.
2. **Choose on purpose, 5-8 videos**: the top outlier on the topic, a typical result, a flop with a good
   idea, a master's take, a viewer-test or reversal version, one from a nearby field. Judge each against
   its own channel's median, never raw views (outlier ratio); old videos inflate it.
3. **Public sources only.** The platform's public search results and public watch or post pages, and public
   comments. No login, no scraping behind a login, no downloading of video files; raw text and comments stay
   local and git-ignored. (The owner's decision on automated reading of platform pages is pending: until it
   is made, reading a handful of public pages by hand or with `search.py`/`fetch.py` for YouTube is the limit.)
   A video is never a source for the ledger: trace every fact to a primary source.
4. **Read what is on screen, not a transcript.** Most of these shorts are silent. Write for each: length,
   the first plate and what changed in the first 3 s, plates per film and words per plate, the number and
   where it lands, the turn, the meter, the loop, the sound events you can hear (hook, beat, drop). A
   voiced short has a transcript (`fetch.py`). Type the plates into `<id>/plates.txt` (one per line) so the
   overlap check can compare them. Frames last, only at the moments that matter.
5. **Mine the comments** (`comments.py`): the questions ("but why does X?"), the confusions, the corrections,
   the "now do Y" requests. Popular is not correct. Each confusion is a misconception to name and break, or a
   next film.
6. **Find what the field assumes**: the same hero, first picture, number framing, hook type, structure,
   metaphor. Challenge one: keep the search words and the question, change the angle, hero, first picture, turns.
7. **Write the decision note** in `research/field.md`: keep / change / avoid / gap, the misconceptions to fix,
   what makes our version differ in its first 3 seconds.

## Instagram outlier study

Weekly, and per film for the topic: which posts beat their own account's median, and with which hook type.

- **Data, one TSV** (`account followers media_id posted_at type views likes comments caption permalink source`;
  optional `shares reach saves`), captured by hand from public pages in your own browser. Never scraping, never a browser
  agent on Instagram, never Apify.
- **Run:** `python3 -I skills/field-study/scripts/outliers.py <tsv> [--measure views|likes|engagement] [--min-age-days 3] [--top 15] --out <film>/research/ig-outliers-<YYYY-MM-DD>.md`.
  Per account: median over aged posts, each post's multiple, hook type (number, question, test, reversal, what-if, other; it may abstain).
  Under 5 aged posts: no multiples. Views fall back to likes where missing; the swipe file says which.
- **Keep:** the swipe file describes counts ("about 8x its median"), never pastes raw tables; the TSV stays out of git and is deleted
  after 30 days.
- **Use:** hook types that beat medians go into the film's `research/field.md` angle; the outliers
  feed the topic scan's sample. Patterns are described, never copied; the overlap gate still applies.
- **Our own Reels:** `--own` ranks our posts by multiple over our median (sends per reach when `shares` and `reach` columns exist).
  One film's rank is an observation, not a rule.

## Before the beat sheet locks

- `python3 -I skills/field-study/scripts/overlap.py films/why-arcade/<slug>/short.js films/why-arcade/<slug>/research/field/raw`
  (exit 1 = ALARM blocks the lock); studied folders hold `plates.txt` or `transcript.json`. Facts are not owned
  (a shared number is fine); a shared sentence or plate is rewritten from its fact.
- A fresh reviewer gets the plates and the reverse outlines of the studied videos and answers: does any beat
  follow a studied video's order of the same examples, reuse its signature picture, hook or number framing?
  Rework any yes. A shared hook type is allowed; a shared first 3 seconds is not.

## Tools

`search.py` (candidates and outlier ratio; for shorts run it without `--long-only`), `fetch.py` (YouTube
transcripts, chapters, comments), `measure.py` (our words beside theirs), `comments.py`, `overlap.py`, `outliers.py` (Instagram outlier study);
commands in CLAUDE.md. Method and evidence: [references/method.md](references/method.md),
[references/research/](references/research/).
Stage checklists: [checklists.md](checklists.md).
