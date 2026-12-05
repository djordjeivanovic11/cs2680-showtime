# skills/virality/: distribution skills

How to package and diagnose a finished film on Instagram Reels, TikTok and YouTube Shorts. They sit after
production (`skills/pixel-film`). Nothing here posts anything: you publish yourself. Read this file first,
then the platform skill.

| Skill | Use it for | Loads as |
|---|---|---|
| [SKILL.md](SKILL.md) | the hook, the share line, covers, captions and hashtags across platforms | `virality` |
| [youtube/SKILL.md](youtube/SKILL.md) | YouTube Shorts: titles, first frame, viewed vs swiped away | `virality-youtube` |
| [instagram/SKILL.md](instagram/SKILL.md) | Reels, trial reels to test hooks, carousels | `virality-instagram` |
| [tiktok/SKILL.md](tiktok/SKILL.md) | TikTok: search keywords, captions, labels | `virality-tiktok` |
| [scripts/cut_plan.py](scripts/cut_plan.py) | optional: finds self-contained beat ranges in a finished film for a re-cut | `python3 skills/virality/scripts/cut_plan.py <film>` |

What happens *after* the click is covered by the attention skill
([skills/attention/SKILL.md](../attention/SKILL.md)): the first seconds, curiosity
gaps, one place to look, pacing and load, sound, and reading a retention curve. Use its
`stage: shorts` and `stage: packaging` checklists with these skills.

## How to read a claim

Every claim carries a tag: `[O 2026-08 Y07]`.

- **Letter = confidence.** `O` official: the platform says so (help pages, creator academy, API docs, an executive on the record). `D` data-backed: a study with a stated sample or method. `P` practitioner consensus: several independent experts agree. `A` anecdote.
- **Date** = when the source was published (or `undated`).
- **ID** = the row in that skill's `sources.md` (`Y` YouTube, `I` Instagram, `T` TikTok).
- **✓** = the source was opened and the wording checked; **⚠** = may be out of date.

Treat `O` as what the platform *says*, which is not always what it *does*. Treat `D` numbers as
directional: vendor samples skew to brands, and their denominators differ. When an `O` and a `D` claim
disagree, write down both and test it on your own posts.

## Principles that hold on all three platforms

1. **Every platform is trying to predict viewer satisfaction, and watch time is the core of that.**
   - YouTube's published ranker optimised expected watch time because ranking by clicks "promotes clickbait" [D 2016 Y023⚠].
   - Instagram names watch time, likes and sends as its top three signals [O 2025-01 I001✓].
   - TikTok predicts finish, skip, watch time, shares and follows, and combines them into one score with weights it doesn't publish [O undated T001✓].
   - So write the packaging so it can be kept: the first seconds must confirm what the title, cover or hook promised.
2. **New posts are tested on viewers who don't follow you.**
   - On TikTok, only about 30-50% of what a user sees exploits interests TikTok already knows; the rest is exploration [D 2024-03 T006✓].
   - Instagram's trial reels are shown to non-followers first [O 2024-12 I012✓].
   - YouTube says it judges each video on its own merits, with no "penalty box" for a weak upload [O 2024-03 Y022].
   - So a small account can break out with one strong post. Equally, one strong post doesn't carry the next one.
3. **The first 2-3 seconds feed a model directly.**
   - Instagram predicts "watch less than 3 seconds" and counts skips within 2 seconds [O 2025-11 I005].
   - Instagram's Insights report a 3-second skip rate [O 2025-08 I042✓].
   - YouTube's Shorts metric is "viewed vs swiped away" [O 2023 Y061✓].
   - 4. **Shares and sends drive reach to new viewers.**
   - Mosseri: sends per reach "correlate more ... with overall reach than anything else" [O 2024-05 I002✓].
   - Shares are a predicted outcome on TikTok [O undated T001✓] and on Instagram [O 2025-11 I005✓].
   - Educational content earns shares when it gives the viewer something to *say*: a surprising, true, one-sentence fact.
5. **Original beats recycled, and synthetic content is under scrutiny everywhere.**
   - YouTube renamed "repetitious" content to "inauthentic content" in July 2025, aimed at mass-produced, templated videos [O 2025-07 Y004✓].
   - Instagram recommends only the original when copies exist, and stops recommending accounts that mostly post unoriginal content [O 2024-04 I020] [O undated I021✓].
   - TikTok: "unoriginal or reused material without anything new" is ineligible for For You [O 2026-08 T004✓].
   - The defence is that every film is bespoke: its own world, research and script. Keep it that way in the shorts. Cut each one natively from the film's beats, with no copy-paste templates, and don't post the same file twice on one platform.
6. **The AI label works differently on each platform.**
   - YouTube needs disclosure only for *realistic* synthetic content. Code-drawn pixel art is outside that [O undated Y007✓]. AI-generated music is a separate trigger to decide film by film [O undated Y007✓].
   - Meta requires the "AI info" label on *realistic-sounding audio* that was digitally created. A realistic synthetic narrator falls under this [O 2024-02 I049✓].
   - TikTok requires the label on realistic-looking AI scenes or people [O 2026-08 T004✓]. It doesn't say whether stylised animation with a synthetic voice needs one.
   - Each platform skill gives the decision for our films. Disclosure decisions are logged in the post manifest (`disclosure.reason`).

## Guardrails

- Nothing goes public without the owner's approval.
- No viewer-facing "AI-generated" or "how it's made" lines. Platform AI labels are a separate thing: they are legal and policy settings, decided per film, and they are allowed.
- No scraping, no browser automation of any platform, no engagement bait, no fake engagement.
- Every factual sentence in a short traces to the film's research ledger.
