# Research and claims

Every factual claim in a film traces to a source. This file defines the claim
ledger, the sourcing order, how the script links to the ledger, and the rules
for reconstructions, quotes, real people and originality. QA fails a film on
any untraced fact (see `qa.md`).

## Workflow

1. Research the topic, primary sources first. Log every usable fact in
   `research/ledger.md` as you find it, not afterwards.
2. Write the outline from the ledger. Hook, stakes and turns must be ledger rows.
3. Write `short.js`. Every plate and every spoken line maps to a ledger row.
4. Fill the ledger's `beat` column from the script, and the `visual idea`
   column while writing `shots.md`.
5. Before voicing, re-run the mapping check below. Re-run it after every
   script edit.

## Sourcing hierarchy

| Rank | Kind | Examples | Use |
|---|---|---|---|
| 1 | **Primary** | Original documents and records, datasets, official statistics, court records, patents, engineering and inquiry reports, papers reporting original results, letters and diaries, contemporaneous newspapers (for what was reported at the time) | First choice for every date, number, quote and event |
| 2 | Scholarly secondary | Peer-reviewed reviews, academic books, official histories | Interpretation, context, consensus; cross-check primaries |
| 3 | Reference and journalism | Museum and archive pages, specialist reference works, outlets with a corrections policy | Corroboration and leads |
| 4 | Tertiary | Encyclopedias, Wikipedia, textbooks | Finding sources only. Never cite as the source. |
| — | Not citable | Content farms, AI-generated summaries, unsourced social posts, other creators' videos, forums | Leads only. Trace to rank 1–3 or drop. |

Famous quotes and round numbers are the most often wrong. Trace them to the
original before using them.

## Ledger format: `research/ledger.md`

```
# Ledger: <film slug>
Updated: 2026-11-01

## Claims
| id | claim | source | primary/secondary | confidence | beat | visual idea |
|---|---|---|---|---|---|---|
| c1 | The Tacoma Narrows Bridge collapsed on 7 Nov 1940 | S1, p. <n> | primary | high | b1 | Deck twisting in wind; date stamp |
| c2 | Wolves were reintroduced to Yellowstone in 1995 | S3, <locator> | primary | high | b6 | Crates opened in snow, map pin |
| c3 | How far the wolves' return reshaped the park's rivers is debated | S4; S5 | secondary | disputed | b41 | Two field notebooks, both labelled |
| c4 | QUOTE: "<verbatim text>", <speaker>, <date> | S2, <locator> | primary | high | b22 | Quote card on a telegram |
| c5 | Charged with <offence> in <year>; acquitted in <year> | S6, docket <n> | primary | high | b88 | Court docket, ALLEGATION stamp |
| c6 | Ship length ÷ tower height ≈ <n> | derived: c7 ÷ c8 | derived | high | b30 | Ship stood on end beside the tower |

## Sources
S1. <Author or organisation>. *<Title>*. <Publisher or archive>, <year>.
    <URL or DOI>. Archived: <archive URL>. Accessed 2026-11-01.
S2. …

## Disputes
- c3: S4 argues <position>; S5 argues <position>. Narrated as a dispute at b41.

## Open questions
- <What is still unverified, and what would settle it>
```

The example rows show the format. Their placeholders are not research.

| Column | Rule |
|---|---|
| `id` | `c` + integer, never reused. The script cites these. |
| `claim` | One checkable statement, as precise as the source allows, with units. Prefix quotes with `QUOTE:` and give them verbatim. |
| `source` | Source-list id(s) plus a locator: page, table, folio, timestamp. For calculations write `derived:` with the input claim ids and the arithmetic. |
| `primary/secondary` | `primary`, `secondary` or `derived` (inherits its inputs' weakest rank). |
| `confidence` | `high`, `medium`, `low` or `disputed` (table below). |
| `beat` | The beat id(s) where the claim is spoken or shown; `—` if unused. |
| `visual idea` | How the fact appears in the world: a sign, a document, a map, a physical chart. |

| Confidence | Meaning | How it may be narrated |
|---|---|---|
| high | A primary source, or two independent rank 2–3 sources agree; no credible dispute | Plain statement |
| medium | One reliable secondary source, or a primary with known gaps | Plain statement, attributed where natural ("according to the company's own records") |
| low | One weak or unverified source | Not as fact. Drop it, or attribute explicitly ("one account claims") if it matters to the story |
| disputed | Credible sources conflict | As a dispute: both positions and who holds them |

Source-list entries need full citations: author or organisation, title,
publisher or archive, year, URL or DOI, an archived copy where possible, and
the access date. `youtube.md` reproduces this list in full.

## Mapping the script to the ledger

- A factual sentence is any statement about the world: who, what, when,
  where, how many, what caused what. Each one ends with its tag(s):
  `The canal opened in 1914.[c12]` or `…by 1923.[c18,c19]`.
- No tag on questions, transitions and framing ("To understand why, go back
  a few years."). The film's own conclusions tag the claims they rest on.
- On-screen facts (numbers on signs, dates on cards, map labels) carry their
  claim ids in the on-screen-text column of `shots.md`.
- A sentence is never stronger than its row. If the row says "about", the
  sentence says "about".
- Pass condition: every factual sentence has a tag, every tag resolves to a
  row, every row with a beat appears at that beat, and no `low` claim is
  narrated as fact.

## Disputes

- Record every credible position with its source. Mark the row `disputed`.
- Narrate the dispute: "Historians disagree. Some argue … Others point to …"
- Never pick the more dramatic side silently.
- Death tolls, crowd sizes, costs and "firsts" are often disputed. Give the
  range and say who estimated it.
- When the dispute is central, show both readings on the same scaffold, each
  labelled with its source.

## Numbers

- Always a unit. Always a denominator for rates (per year, per 100,000, out
  of how many).
- Money: nominal or inflation-adjusted, with the base year and index.
- Give the year a figure applies to. Compare like with like.
- Counts are not rates. One case is not a rate.
- Distinguish percent from percentage points, and mean from median when it
  changes the picture.
- Round in narration; keep the exact value in the ledger and on screen.
- Scale comparisons ("as tall as …") are `derived` rows with the arithmetic shown.

## Stating uncertainty

| The evidence says | Narration | On screen |
|---|---|---|
| A range | "between 20,000 and 25,000" | Both bounds; fuzzy or dithered edge on the physical chart |
| An estimate | "an estimated", "roughly" | `ESTIMATE` stamp |
| A minimum | "at least" | The figure with a `+` |
| An inference | "probably", "the evidence suggests" | `INFERRED` label on that part of the scaffold |
| Unknown | "No one knows. The records were lost." | An empty slot, drawn as empty |

## Reconstructions and dramatizations

Everything is drawn, so the stamp tells the viewer what kind of picture it is.
The stamp sits in one fixed corner, in Silkscreen, for the whole span it
applies to.

| Stamp | Use for |
|---|---|
| `RECONSTRUCTION` | A specific real event, place or moment shown as it may have looked, built from documentary evidence |
| `ILLUSTRATIVE` | A generic, representative picture (a typical 1850s street), not a specific event |
| `SCHEMATIC` | A simplified mechanism or process |
| `NOT TO SCALE` | Sizes distorted for clarity |
| `ESTIMATE` / `PROJECTION` | Estimated figures; models and forecasts |
| `ALLEGATION` | A charge, accusation or claim in a lawsuit shown on screen, with its legal status in the source line |
| `AFTER A PHOTO, <year>` | A pixel redraw of a real photograph or document; cite it in the source line |

- On the first reconstruction in a sequence, say so in the narration: "No
  footage survives. From the inquiry's testimony, it may have looked like this."
- Reconstructed people do only what is documented. They speak only verbatim
  words from the record, and are otherwise silent.
- Undocumented details (clothing, room layout) stay generic and plausible.
  Never invent an identifying detail.

## Quotes

- Verbatim, from a `QUOTE:` row with a locator. Trace famous lines to the
  original; misattribution is common.
- Mark cuts with an ellipsis and never change the meaning. Label translations
  and name the translator.
- No paraphrase inside quotation marks, no composite quotes, no invented
  dialogue.
- The narrator reads quotes with attribution. Never synthesize or clone a real
  person's voice.
- On screen: a quote card with the speaker, date and source.

## Real people

- Documented facts only. No invented thoughts, motives or feelings. If a diary
  or testimony records them, attribute: "She later wrote that she was terrified."
- Depict real people in original pixel art, respectfully. No mocking caricature.
- **Public figures should be recognizable.** Draw a respectful pixel likeness
  from their documented look: hair shape and colour, glasses, build,
  signature clothes and gestures. A recognizable president beats an anonymous
  silhouette, and recognition is often the hook. This is encouraged, not just
  allowed; nothing in the platform policies asks for faceless stand-ins.
- **Equal treatment across sides:** the same size, care, screen time and
  range of poses for every side's figures, and no unflattering version for
  one side only.
- Poses and reactions (a wave, a shrug, a sweat drop) are illustration. Never
  present an invented action, scene or remark as something that really
  happened: stamp it `RECONSTRUCTION` (a documented event redrawn) or
  `ILLUSTRATIVE` (a representative picture), per the stamps above.
- Keep private individuals (relatives, bystanders, minors) unidentifiable
  unless their identity is essential and already public.
- **Allegations are called allegations.** State the legal status and its
  date ("charged in 1987, acquitted in 1989"). Include the accused's documented
  response. Re-check the status of living people's cases before delivery.
- Never imply guilt through the edit: no sinister sting under an acquitted
  person, no `RECONSTRUCTION` of an act that was never proven.
- Victims keep their dignity. Show violence by implication, not detail.

## Originality

YouTube's Partner Program update of July 15, 2025 demonetizes "inauthentic",
mass-produced, repetitive content. AI-assisted films are fine when they are
original and add value. So:

- Every film gets its own `world.md`: locations, topic heroes, palette and
  colour script, motifs, signature-transition variant and bookend. It also
  gets its own hook, and its own story shape where the material allows.
- Before locking `world.md`, compare it with every previous film's `world.md`
  and hook. If the hook image, hero, main location or story shape repeats a
  previous film, rework it. A batch must not read as one template with the
  nouns swapped.
- The research and narration are original syntheses of the sources. Never
  adapt another creator's script or follow their structure scene by scene.
  Quote other works only briefly, with attribution.
- The `field-study` skill studies the existing videos on purpose, so the
  guard is structural: our blank-page draft before any video is opened,
  decisions written in our own words after the tabs are closed, then
  `overlap.py` (no ALARM) and a fresh resemblance review on every script
  draft. A fact first met in a video is traced to a primary source before it
  enters the ledger.
- Draw real places, objects and people in original pixel art. Never reproduce
  copyrighted characters, game sprites or artwork.

## Checklist before voicing

- [ ] Every factual sentence tagged; every tag resolves; no `low` claim stated as fact.
- [ ] Every number has a unit, a denominator where relevant, and a year.
- [ ] Disputes narrated as disputes; uncertainty in words and on screen.
- [ ] Every quote is verbatim with a locator; no invented dialogue.
- [ ] Allegations labelled with their legal status; real people get documented facts only.
- [ ] Reconstructions are stamped and framed in the narration.
- [ ] Source list complete with access dates; originality check against previous films done.
