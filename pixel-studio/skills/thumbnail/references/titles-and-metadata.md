# Titles and metadata

The thumbnail's partner text. See the title data in `skills/virality/youtube/` (tags Y). Limits are enforced by
`toolkits/pixel-space/tools/youtube.mjs`.

## The title

**Its job:** name the topic in the words people search, and finish the question the picture opens.

- **The split** (SKILL.md §8):
  - The title says *what* and holds the search words. The picture says *why you should care*: the oddity, the stakes, the feeling.
  - Share as few words as possible. Among 2026 breakouts only 6.3% repeat the title verbatim [D 2026 P17].
- **The topic noun comes early.** No official truncation numbers exist. Third-party guides say ~40-55 characters show on mobile
  search and ~60-70 on desktop [A P24]. Keep the topic in the first ~40.
- **Length:**
  - The data disagrees:
    - 1of10's 2025 outliers favoured 5 words / 30 characters or fewer [D Y028];
    - AIR (18K channels) finds 30-50 characters best in most niches, under 30 only in Gaming, Entertainment and Food [D 2026 P25];
    - Eden finds the breakout rate *rises* with title length (26% under 30 characters, 36% over 75) [D 2026 P17].
  - So: short and clear is the default, usually under 50 characters, but never cut the topic or the honest angle to hit a count.
- **Form** (all correlational, vendor data):
  - **Question:** neutral on average (49.9% win rate, 891 matched pairs [D 2026 P26]), mildly positive in Education, Science
    and Tech [D P25]. Use it when it is the film's real question ("What Really Killed the Beetle?").
  - **Curiosity phrasing** ("the real reason", "why X actually…"): the one pattern positive in every niche [D P25]. It's fine only
    when the film pays it off.
  - **Numbers:** help only as a specific promise in Tech or Business [D P25]; one study found them about 11% worse [D Y028].
    Put the number on the picture instead, where it is a visual.
  - **Case:** mixed case. ALL-CAPS titles are negative in Education [D P25]. One capitalised word for stress at most.
  - **Negative framing** did better in one study [D Y028]. Honest stakes, yes; doom for clicks, no.
- **Collisions:**
  - Before choosing, search the title and read the results (`feed.mjs` does this and flags titles that nearly match).
  - Four competitors already used "Why AI Needs So Much Memory".
  - **Change the title** when an identical or near-identical title already sits in the top results with more views,
    or when there are 3 or more collisions. Lead with the angle only our film has, and keep the search words in
    the description, chapters and tags.
  - **Keep it** only if the collisions are weak (1-2 small channels), the words are what people search, and the
    thumbnail is clearly different in the grid.
  - Test the collided title against the angle title in a Test & Compare title round.
- **Write ~30, pick one, keep 2 alternates** for a Test & Compare title test (run it after the thumbnail test, with the
  thumbnail fixed). Push each to its most extreme form, then pull back to the honest one [P Y043].
- **Honesty:** the title is true of the film's answer. If the honest answer is "it's complicated", the title asks the
  question instead of claiming an answer. News-leaning titles must be literally covered in the film (the "egregious
  clickbait" policy [A P09]).

## Description

- **The first line** is the hook or the question in plain words. It shows in search and under the player. Never "In this video".
- **Then:**
  - chapters (00:00 first, at least 3, each 10 s or longer), which `youtube.mjs` builds from `timing.json` and the act titles;
  - sources (the only credit line; no AI attribution);
  - hashtags last.
- Deceptive descriptions fall under the same malicious-clickbait policy as thumbnails [O P08].

## Tags

YouTube: tags play a minimal role; title, thumbnail and description matter more. They are mainly useful for commonly
misspelled subjects, and excessive tags count as spam [O P15]. Use 5-10 specific tags:
- the topic;
- the key person and place names;
- misspellings people actually type, checked in autocomplete;
- the series name.

No generic tags. `youtube.mjs` caps them at 500 characters.

## Hashtags

YouTube shows up to 3 hashtags above the title; more than 60 on a video means all are ignored; misleading or unrelated hashtags
can get the video removed [O P29]. One study links hashtags on long-form to fewer views [D Y026]. Use 0-2, on topic or series
(`#HowAIWorks`), on the description's last line, never in the title. `youtube.mjs` refuses more than 3.

## Localized titles

Translate the chosen title for each language you publish in. Translate the meaning, not word by word,
and check the topic noun as people search for it in that language. The thumbnail usually needs no translation if it has
0 words: one more reason to prefer pictures over words.
