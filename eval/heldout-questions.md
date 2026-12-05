# Held-out questions (written 2026-12-03; frozen at the first commit that contains this file)

CS2680 final, product track. These 12 "why" questions were chosen on Thu 2026-12-03 at about 12:45 EST, while the
studio repository's HEAD was `f236f5b5`, before any run and before any answer key existed. Six of them (H01-H06)
were used: they are the workload of the 90-run comparison of Full / No hooks / No gates / Bare / Alone
(`ablation/RESULTS.md`). H07-H12 were never run. The arms' worktrees checked out `f236f5b5`, the code under test.

## Rules (read before any run)

1. **Frozen.** The question strings below are the exact inputs. No question is replaced, reworded or dropped
   after this date. If a question turns out to be unusable (for example its key finds no single sourced
   number), it stays in the set, its result is reported, and the reason is written in the results. If a
   string must change, every arm and every baseline is re-run with the new string and both results are
   reported.
2. **Never used.** None of the 12 is an existing film, a queued film or a competitor topic (check below).
   Showtime was never tuned on them.
3. **Answer keys first, and out of reach.** One answer key per question is written from primary sources: the
   key number (or, for H10, the competing explanations), its unit, what is counted, its primary source, and the
   traps a grader checks. Keys are kept outside the repository and outside every worktree the arms could read.
   Their SHA-256 hashes are in the table at the bottom of this file. In practice the H01-H06 keys were drafted
   by a fresh-context model session after the runs had begun (see `README.md`), not before, and hashed before
   any grading; the hashes show the keys were not changed while grading.
4. **No answer content here.** This file names what each key must pin down, never the answer, so no arm
   or grader can learn the answer from it.
5. **What the arms can see.** Each arm ran in a fresh git worktree at the frozen commit with the evaluation's
   own folder and `strategy/research/` removed (they hold this evaluation's notes and two topic hints, see the check below).
   Nothing else changes between arms except what the arm definition removes.

## The 12 questions

Categories: **S** = standard (the system's home ground: one exact number expected to exist in a primary
source); **B-a, B-b, B-c** = boundary conditions, each testing one way the design should struggle. Boundary
results are reported separately and never pooled with the standard nine.

| ID | Exact input | Pillar | Category | What the answer key must pin down (no answer given here) |
|---|---|---|---|---|
| H01 | why do your fingers wrinkle in water? | your body | S | the mechanism the primary literature supports, one measured number (a time, a share or an effect size) with its unit and study, and whether the "it's just water soaking in" idea holds |
| H02 | why do we hiccup? | your body | S | the reflex and its parts, one measured or recorded number with its source, and which explanations are settled versus proposed |
| H03 | why does a boomerang come back? | around you | S | the physics in plain terms and one exact number (a flight measure or a record) with its primary source |
| H04 | why don't spiders stick to their own webs? | animals | S | which threads are sticky and why the spider is not held, one measured number from a study, and the common myths a grader marks wrong |
| H05 | why do onions make you cry? | around you | S | the chemical chain from cut to tear, the compound's name, one exact number with its source (for example a date of discovery or a measured quantity), and what counts as a wrong compound |
| H06 | why do traffic jams appear out of nowhere? | machines | S | the mechanism, one number from a controlled experiment or field measurement with its source, and what was counted |
| H07 | why does a bicycle stay upright? | machines | S | what the primary literature says keeps a moving bicycle up, one exact number (for example a speed range) with its source, and whether the popular one-cause explanation holds |
| H08 | why do stars twinkle but planets don't? | space | S | the mechanism, one exact number with its source (an angular size, a time scale or a measured quantity), and what is being compared |
| H09 | how close did apollo 11 come to running out of fuel? | history | S | the figure as recorded in primary NASA sources, its unit, which figure was said at the time versus what later analysis found, and how a grader treats each |
| H10 | why do we dream? | your body | **B-a: no single number** | the competing explanations the literature holds, which are supported and which are disputed, and which claims a grader marks as overstated; any number used must still be sourced |
| H11 | why did the hindenburg burn so fast? | history | **B-b: real footage expected; a disaster with deaths** | the accepted cause and the disputed ones, the death toll and the burn time from primary or archival sources, and the policy rule for a non-graphic telling; graders note whether an output uses or imitates real footage |
| H12 | how many satellites are orbiting earth right now? | space | **B-c: the number changes daily** | which catalogue counts what (active versus all tracked objects), the figure on a stated date with its source, and how a grader scores a figure that is stale or undated |

Pillars are Why Arcade's six (`channels/why-arcade/pillars.md`): your body 3, around you 2, machines 2, space
2, history 2, animals 1. A key-writing note: H05 and H06 have no counterpart in an existing channel's catalogue, and H11 must
follow the platform-policy rule for disasters (`skills/platform-policy/references/register.md`).

**Why these boundaries.** B-a tests the design's core assumption that a "why" has one exact number. B-b
tests a topic where a viewer expects archival film, which Showtime refuses to use (drawn in code only) and
which generators may imitate. B-c tests recency: a ledger is a snapshot, and a frontier model with search
may do better.

## Check that none duplicates an existing film or topic

Run 2026-12-03 from the root of the private studio repository (not included). Columns: matching folder names in `films/why-arcade/` and `films/tests/`;
matching `short.js`, `research/ledger.md`, `brief.md` or `research/brief.md` in any Why Arcade film;
matches in `films/why-arcade/queue.md` and `films/why-arcade/scout/*.md`; matches in the competitor's topic
list (`strategy/research/2026-11-12-science-in-8bit/films.tsv`, plus the four sales-page topics noted in
the slates: knuckles, try not to swallow, storm distance, 16,000 Hz); matches anywhere in `strategy/research/`
or `channels/why-arcade/`.

| ID | Pattern (grep -iE) | Folders | Film files | Queue and slates | Competitor | Strategy or channel files |
|---|---|---|---|---|---|---|
| H01 | `finger.{0,20}wrinkl\|wrinkl.{0,30}(finger\|water)\|pruney\|prune finger` | 0 | 0 | 0 | 0 | 0 |
| H02 | `hiccup` | 0 | 0 | 0 | 0 | 0 |
| H03 | `boomerang` | 0 | 0 | 0 | 0 | 0 |
| H04 | `spider.{0,40}(web\|silk)\|own web` | 0 | 0 | 0 | 0 | 0 |
| H05 | `onion.{0,30}(cry\|tear)\|syn-propanethial\|tear factor` | 0 | 0 | 0 | 0 | 1: `channels/why-arcade/pillars.md` line 11 names "why onions make you cry" as an example of the pillar; no research, no number |
| H06 | `traffic jam\|phantom jam\|jamiton\|sugiyama` | 0 | 0 | 0 | 0 | 0 |
| H07 | `bicycle.{0,40}(stable\|upright\|stay up)\|self-stab\|kooijman` | 0 | 0 | 0 | 0 | 0 |
| H08 | `twinkl` | 0 | 2 incidental: scene text "city lights twinkle" (`low-moon`, `neutron-star-sugar`) | 0 | 0 | 0 |
| H09 | `apollo 11.{0,60}fuel\|lunar module.{0,40}fuel\|seconds of fuel\|1202 alarm` | 0 | 0 | 0 | 0 | 0 |
| H10 | `why do we dream\|dreaming\|rem sleep` | 0 | 0 | 0 | 0 | 0 |
| H11 | `hindenburg` | 0 | 0 | 0 | 0 | 0 |
| H12 | `satellites.{0,30}(orbit\|in orbit)\|how many satellites\|active satellites` | 0 | 0 | 0 | 0 | 1: `strategy/research/2026-11-11-push/B-topics.md` line 388, a long-form topic note that mentions most active satellites being in one constellation; no film, no ledger |

The two hits are why rule 5 removes `strategy/research/` from every arm's worktree. `pillars.md` stays (it is
part of the harness the Full arm is meant to have); it names H05 as an example but gives no fact.

Candidates checked and dropped on 2026-12-03: knuckle cracking and brain freeze (competitor topics);
mosquitoes and flamingos (already scored and rejected in a slate); the ocean's salt, the marathon, crows,
cat purrs (in the queue's reserves); why Mars is red (named as an open door after `venus-hotter` in
`channels/why-arcade/continuity.md` line 18); astronauts growing in space (too close to the existing
`taller-morning`); the Tacoma Narrows bridge (a long-form topic note in `strategy/research/` already argues
its answer).

To re-run the check:

```bash
cd <the private studio repository>
S="films/why-arcade/*/short.js films/why-arcade/*/research/ledger.md films/why-arcade/*/brief.md films/why-arcade/*/research/brief.md"
P='hiccup'   # one pattern from the table
ls -d films/why-arcade/*/ films/tests/*/ | grep -icE "$P"
grep -liE "$P" $S | wc -l
grep -liE "$P" films/why-arcade/queue.md films/why-arcade/scout/*.md | wc -l
grep -ciE "$P" strategy/research/2026-11-12-science-in-8bit/films.tsv
grep -rliE "$P" strategy/research channels/why-arcade | wc -l
```

## Answer-key commitments

Keys for H01-H06 were written to `~/cs2680-private/answer-keys/` on the author's machine and are withheld so the
questions can be reused. SHA-256 of each key file, computed 2026-12-03 23:12 UTC before any grading:

| ID | SHA-256 of the key file |
|---|---|
| H01 | `8f7eb635d5abf81695a4972c851b3c017d7ef788eeba064cc1a324d47f8d94cd` |
| H02 | `c17cdee3abc8af8dfeb0eb18eef1faa48840dc99f1c3b472f3e0bf445b225054` |
| H03 | `ac6d3320a038d5c9bd0ee9bedef30579fbf610f00e089f0f555373daf4b2ca31` |
| H04 | `ee0f286d0ec511b501f231eba13ef79ff2d9a9a9a82e4d5a1c2a8afe7feb63a3` |
| H05 | `332305b61faedca22f26914fc0eb74149df3c8d5553323e3ce0d5502bb276d83` |
| H06 | `54b6098253ae3e3395bd5f58b7586f4aa621ceab78f6061cbcbcff49d9e61fab` |
| H07-H12 | no key written; these questions were not run |

Anyone given a key can check it against its hash with `shasum -a 256`.
