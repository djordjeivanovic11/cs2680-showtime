# Field study tooling: what each access path returns, how it fails, and what we may keep

Probed hands-on on 2026-11-08 on this Mac (macOS 24.6, Python 3.13 via uv, Node 20.19). Test videos:
`aircAruvnKk` (3Blue1Brown, manual captions, 12 chapters), `QqsLTNkzvaY` (Kurzgesagt, manual en-GB but no manual `en`),
`TkwXa7Cvfr8` (Emergent Garden, auto captions only), `cxCzhFVyUdw` (Terra X, German, auto only), `1fQrOek4buQ` (c't uplink,
manual en and de), `jmmW0F0biz0` (IBM, manual). Mark: ✓ = I opened the source or ran the probe myself; ~ = not opened,
from memory or a secondary source. The scripts are in `skills/field-study/scripts/`.

## 1. Access paths

**FT01 youtube-transcript-api 1.2.5 ✓.** `YouTubeTranscriptApi().list(id)` returns every track with `language_code`,
`is_generated`, `is_translatable`, and 18 translation targets on translatable tracks. `fetch()` returns snippets
`{text, start, duration}` (about 5-8 s each for manual captions, 3-4 s for auto). No API key, no browser. Works for all
six probe videos. Observed: 3Blue1Brown has 30 manual tracks plus an English auto track; StatQuest and c't have manual
and auto tracks of the same language side by side; Emergent Garden and Terra X have only an auto track.
- Pitfall found ✓: `fetch(id, languages=["en"])` returned the English AUTO track for Kurzgesagt although a manual `en-GB`
  track exists. Always call `list()` and choose: manual in `en*`, then generated, then the original language
  (`fetch.py` does this and records `source: manual|generated` plus every available track).
- Manual text carries `\n` and non-breaking spaces (IBM, StatQuest, with `>>` speaker marks); music appears as `[Music]` /
  `[Musik]`. `fetch.py` folds whitespace; `measure.py` and `overlap.py` drop bracket tags and `>>`.
- Translation (`.translate("de")`) exists but it is machine translation of a machine track; not used.
- Failure modes (exception classes verified present ✓, never triggered during the probes): `RequestBlocked` and
  `IpBlocked` (YouTube blocks cloud and heavily used IPs; a home IP is usually fine), `TranscriptsDisabled`,
  `VideoUnavailable`, `NotTranslatable`, `CookieError`. Fix for a block: stop, wait hours, change network; fallback
  `yt-dlp --write-subs/--write-auto-subs --sub-format json3`. `fetch.py` backs off on `RequestBlocked` (30 s, 90 s) and
  aborts the run on `IpBlocked`. No rate limit was hit at 6 videos in about 1 minute; stay under a few videos a minute.
- Auto captions are lower case with no punctuation and no sentence boundaries (see section 3).

**FT02 yt-dlp 2026.10.26 ✓ (`uvx --quiet yt-dlp`, nothing installed globally; about 2 s per dump).**
`--dump-single-json --skip-download` returns title, channel, `view_count`, `like_count`, `comment_count`, `duration`,
`upload_date`, `tags` (3Blue1Brown: empty), `categories`, `channel_follower_count`, `language`, full `description`.
- `chapters`: 12 for 3Blue1Brown, 7 Emergent Garden, 6 Terra X, none for Kurzgesagt (title, start, end).
- `heatmap` ("most replayed"): 100 bins `{start_time, end_time, value 0..1}`, present on all four. Bin 0 is the "everyone
  starts here" spike (value 1.0 on Kurzgesagt and Terra X); the interesting peaks are elsewhere (3Blue1Brown peaks at 549-560 s,
  the sentence "what we'll do is assign a weight to each one of the connections"). Absent on small or new videos.
- `subtitles` / `automatic_captions`: formats `json3, srv1-3, ttml, srt, vtt` with URLs; the auto list has 162 targets (all
  translations). Not needed when FT01 works; it is the fallback.
- Warning on stderr ✓: "No JavaScript runtime could be found. Only deno is enabled by default" (deno and bun are not
  installed; node is). Metadata, comments and storyboards still worked; some video formats may be missing, which we never use.
  If extraction starts failing, `uvx yt-dlp --js-runtimes node` is the first fix, then upgrading yt-dlp (uvx fetches the newest).
- Unavailable video: stdout is the string `null` and stderr has `ERROR: ... This video is unavailable`; `fs_common.yt_dlp_json`
  turns that into a clear error.

**FT03 comments through yt-dlp ✓.** `--write-comments --extractor-args "youtube:max_comments=TOTAL,PARENTS,REPLIES,PER_THREAD,DEPTH;comment_sort=top"`.
Fields: `text`, `like_count`, `author`, `author_is_uploader`, `is_pinned`, `parent` (`root` or the parent id), `_time_text`,
`timestamp`. Two traps found ✓: TOTAL counts parents plus replies (set it to N + N x replies, or replies get no room),
and DEPTH must be 2 to get any replies at all. There is no reply-count field, only the replies fetched, so
`comments.json` stores `replies_fetched` and `replies_capped` (a lower bound). 300 top comments with 1 reply each took
about 15 s. "Top" sort is YouTube's ranking, not strict likes: the first 60 differ slightly between runs. The most-liked comments
are jokes and praise; learner confusion is in the middle (see `comments.py`, which also finds time-stamped comments such as the
14:38 "B_n should be B_k" typo thread on 3Blue1Brown, an actual correction cluster).

**FT04 storyboards ✓.** yt-dlp lists formats `sb0` 320x180, `sb1` 160x90, `sb2` 80x45, `sb3` 48x27 (`ext mhtml`), each a list of
fragment URLs (sprite sheets on i.ytimg.com, signed with `sigh`), 3 x 3 frames per sheet (the last sheet is partial).
Sheets download with a plain GET and slice with Pillow: 113 frames for the 18:40 3Blue1Brown video, 148 for Kurzgesagt, 154
and 93 for the two auto-caption videos. I read a sheet: you can see what is on screen, but only as a thumbnail.
- Sampling interval ✓ = fragment duration / 9: 9.9 s for 3Blue1Brown (1120 s) and Emergent Garden (1528 s), 4.97 s for
  Kurzgesagt (735 s), 4.56 s for the 7.6-minute Terra X. Roughly 100-150 frames per video whatever the length.
- So a storyboard cannot give a cut rate. It shows the picture every 5-10 s and whether it changed between samples (a floor).
  `measure.py` reports the share of sampled steps whose 80x45 grey picture changed by more than 12/255 mean absolute
  difference; 0.5 to 0.9 on the four probes; it saturates for busy films. For true shot lengths one would need the video stream
  (ffmpeg scene detection on a 144p download); not built, and heavier on the terms (section 4).

**FT05 search ✓.** Two routes, both in `search.py`. (a) the results page `https://www.youtube.com/results?search_query=...&sp=EgIQAQ%253D%253D`
(videos only), parsed from `ytInitialData` the way `skills/thumbnail/scripts/feed.mjs` does: about 20 `videoRenderer` per page with
id, title, channel, exact views ("25,165,377 views"), length, age ("9y ago"), channel handle. No continuation is followed, so one
page = about 20. (b) `yt-dlp ytsearchN:query --flat-playlist --dump-json`: any N, views and duration and channel id, but no
age. The page layout changes without notice; `search.py` falls back to (b) when (a) returns nothing. Results depend on the
requesting country and on YouTube's ranking, which favours big channels and old hits: the list is a map of what exists, not a
ranking of quality.

**FT06 Channel outlier ratio ✓.** Reused from `skills/thumbnail/scripts/study/channel.py` (run as a subprocess, medians cached 14 days
in `<cache>/channels.json`): median views of the channel's latest uploads older than 2 weeks; ratio = video views / median. Limits found ✓: the channel page lists only about 30 uploads and
rounds views (7.9M), so the median is approximate; a daily uploader like CrashCourse had only 2-7 uploads older than 2 weeks;
and an old video measured against TODAY's median is inflated (StatQuest's 6-year-old explainer scores 77x). `search.py` prints
`views_per_year` next to the ratio and blanks the ratio when under 3 uploads qualify or the video is under 14 days old. Read the ratio
only inside a channel and an age band. I fixed one bug on the way: "1mo ago" parsed as minutes, which emptied the median
for every channel with monthly uploads (`fs_common.age_days`).

**FT07 YouTube Data API v3 (not used).** Quota costs, opened ✓ on developers.google.com/youtube/v3/determine_quota_cost on
2026-11-08: `search.list` 1 unit but its own limit of 100 calls a day; `commentThreads.list`, `comments.list`, `videos.list` 1 unit;
`captions.list` 50 units; `captions.download` is not in the table. (The brief said search.list = 100 units; that was the old
cost, and `ops/quota/costs.py` already records the 2026-10-15 change.) ~ From memory: `captions.download` needs OAuth by the video
owner (or edit permission), so it cannot fetch other people's captions, and the API has no transcript or heatmap or chapter-less
storyboard for others' videos. `ops/youtube.py` is an OAuth client for OUR channels with a quota ledger (`captions_list` exists,
no comments or search method); making it a research client would mean a new Cloud project key and ledger bucket, to get
comments and `videos.list` that yt-dlp already gives us. Not worth it. Its one real advantage is a sanctioned route; see 4.3.

## 2. Reproduce it

```bash
python3 -I skills/field-study/scripts/search.py "how do neural networks learn" --n 20 --long-only
uv run -q --with youtube-transcript-api --with pillow python -I skills/field-study/scripts/fetch.py aircAruvnKk TkwXa7Cvfr8 --comments 100 --frames
uv run -q --with pillow python -I skills/field-study/scripts/measure.py .cache/field-study --ours films/<channel>/<slug>/script.md
python3 -I skills/field-study/scripts/overlap.py films/<channel>/<slug>/script.md .cache/field-study
python3 -I skills/field-study/scripts/comments.py .cache/field-study --min-likes 1
```

Time, 4 videos with 60 comments and frames each: 47 s. Cache default `<repo>/.cache/field-study/<id>/` (already git-ignored by the
`.cache/` line). For one film, use `--out films/<channel>/<slug>/research/field/raw/` and add this line to `.gitignore`:
`films/**/research/field/raw/`. Never re-downloads a cached file (`--refresh` forces).

## 3. Measurement validity

- **The same instrument.** `measure.py` imports `tells.py` and runs `scan()` on the transcript text exactly as on our script, so mean
  sentence length, share of 16+ word sentences, questions per minute, self-answered questions and the tell rules are the same
  functions. Allowances scale with the video's real minutes.
- **Manual captions only** for everything sentence-based: sentence length, questions, "first ?", the tell rules, repeats.
  Captions are broken into display lines by the captioner; sentences are rebuilt by joining lines and splitting on `.?!` before a
  capital. Good enough for means, wrong for any single sentence.
- **Auto captions** (no punctuation, lower case): only wpm, per-minute pace, pronoun, connective and number rates, chapters, heatmap and
  visuals are reported; sentence columns show `-`. Word counts run a few percent off (misheard words, "um" dropped or kept), and the
  Emergent Garden transcript shows "Universal function approximators why is" with no boundary. `measure.py` decides by the
  track's `source` and by the share of words ending in `.?!` (2% minimum).
- **Timing:** a caption's words are spread evenly across its duration, so a time is good to a few seconds. wpm = words / video
  duration (silence and sponsor reads included), and per-minute wpm uses the caption start. Ours uses `audio/timing.json` when present.
- **Language:** pronoun and connective lists are English. On the German video they read 0.0 for you/we/I; ignore them for other languages.
- **Heatmap:** relative within the video (1.0 = its own peak), not across videos; bin = duration/100 (11 s for an 18-minute video);
  viewers replay what they just heard, so `measure.py` shows the text from 8 s before the bin to its end. Bin 0 is skipped as a peak.
- **Comments:** top-sorted sample; likes reward jokes. Regex tags are candidates, read them.
- **Overlap:** shingles of 6 normalised words with at least 3 content words and a stoplist of stock phrases; proven on a planted
  29-word lift from 3Blue1Brown (56.7% shared shingles, ALARM) and 0 on 4 real comparisons with a real script.

First comparison (real data, `measure.py`): wpm 140-180 for the field vs 153 for Hit Enter 2; first spoken question at 19 s
(Kurzgesagt), 27 s (ours), 171 s (3Blue1Brown); tell flags per 10 min 5.7 and 10.7 for the two manual-caption field videos vs 1.5
for our script. One manual transcript is a sample of one: do not set thresholds from this.

## 4. Legal and terms of service

Not legal advice. Sources opened ✓ on 2026-11-08 unless marked ~.

**4.1 YouTube Terms of Service ✓** (https://www.youtube.com/t/terms, dated 15 December 2023). Under "Permissions and Restrictions" you
may not "access the Service using any automated means (such as robots, botnets or scrapers) except" public search engines acting
under robots.txt, or with YouTube's prior written permission (the full exception list was cut off in my fetch; ~ read it in full before
relying on it); nor "collect or harvest any information that might identify a person"; nor "circumvent, disable ... or otherwise
interfere with any part of the Service"; and Content may be used only "as expressly authorized by the Service", with personal,
non-commercial viewing allowed. Reading: yt-dlp and youtube-transcript-api are automated access and sit outside the exceptions. Small,
slow, public-data research use is common and YouTube's enforcement is technical (rate blocks, IP blocks), but it is a terms breach, not
a legal grey area to argue away. Mitigations we build in: low volume (tens of videos per film), pauses and backoff, a local cache so
nothing is fetched twice, no login or cookies, no circumvention. Comment author names are personal data: `comments.json` keeps them
only in the local raw cache; do not copy names into committed notes.

**4.2 YouTube API Services Developer Policies ✓** (https://developers.google.com/youtube/terms/developer-policies). Binds anyone who uses
the API, not people who do not. III.E.4: stored API data must be deleted or refreshed within 30 days (non-authorized data limited
amounts, 30 days); deletion on a user's request within 7 days; III.E.4.h: no creating "new or derived data or metrics" from API data;
III.E.6: no scraping of YouTube applications. We do not use the API for this, so the storage clock does not formally apply, but it shows
YouTube's own idea of a reasonable retention period (30 days) and it forbids derived metrics from API data. If we ever switched to the
API (FT07), we would have to delete raw data after 30 days and could not publish derived numbers. That is a reason to stay on
the page-data route for measuring, and a reason to delete raw data on a schedule either way.

**4.3 Copyright status.** A transcript is a copy of the video's spoken text: protected by the creator's copyright (manual captions
also by the captioner's). An auto-generated caption is a machine transcription of the creator's words, so it reproduces their expression
(~ no case I opened decides auto captions specifically). Comments: the ToS ✓ says users "retain ownership rights in" their Content and
license YouTube and "each other user of the Service" a worldwide, non-exclusive, royalty-free licence, with comments listed as Content;
that licence is for using the Service, not for republishing. So both are other people's text: fine to analyse, not to republish in
bulk. Facts and ideas (the number, the explanation's structure, a sequence of steps) are not owned; their wording is.

**4.4 Fair use (US) ✓.** Authors Guild v. Google, 804 F.3d 202 (2d Cir. 2015): copying whole books to build a full-text searchable
database was held fair use; "the creation of a full-text searchable database is a quintessentially transformative use" (p. 217,
quoting HathiTrust); copying everything was "literally necessary to achieve that purpose" (p. 221); the ngram tool, which tells readers
word frequencies, also had a transformative purpose. The result did not substitute for the books and snippets were limited. The case supports
measuring and indexing; it protects our purpose (counting words, finding where an explanation lands), not republishing a transcript,
and a court looks at the facts again each time. Source read: bitlaw.com copy of the opinion (first 100,000 of 112,000 characters).

**4.5 EU and UK text-and-data-mining ✓.** EU Directive 2019/790, Article 4 (read on legislation.gov.uk's copy): an exception for
"reproductions and extractions of lawfully accessible works" for text and data mining, copies kept "as long as is necessary", but only if
rightholders have not reserved their rights "in an appropriate manner, such as machine-readable means" for online content. Article 3 (research
organisations and cultural heritage institutions, not reservable) and the Article 2(2) definition: EUR-Lex returned empty pages to my
fetch tool, so ~ not read. A YouTube creator's reservation (the platform's terms, robots.txt) may count as an opt-out; commentators
differ (~ not opened beyond the search snippets). UK CDPA 1988 s.29A ✓ (legislation.gov.uk): copying for text and data analysis for "the
sole purpose of research for a non-commercial purpose", with lawful access and sufficient acknowledgement, and contract terms that try to
block it are unenforceable; it does not cover a monetized channel's commercial work, and copies may not be passed on or used for another
purpose. The studio's channel may be commercial, so the UK research exception does not apply and the EU Article 4 exception is the only one in
view, subject to opt-outs. Treat both as background, not a licence.

## 5. Recommended storage and quotation policy

1. **Raw stays local and ignored.** Transcripts, comments (with author names), storyboard frames and thumbnails live only in `.cache/field-study/`
   or `films/<channel>/<slug>/research/field/raw/` (add `films/**/research/field/raw/` to `.gitignore`). Never committed, never in a
   published artifact, never in a viewer-facing file, never sent into a render.
2. **Committed notes hold derived facts and short quotes.** A note may carry numbers (`measure.py` output), structure (chapter titles,
   heatmap bins with a pointer such as "3Blue1Brown aircAruvnKk 549-560 s"), and at most one line (under about 25 words) of a quote where the wording
   is the point, with video id and time. No comment authors' names, no pasted paragraphs, no full transcripts.
3. **Delete raw after the film locks** (or after 30 days, YouTube's own storage figure), keeping `measures.json`, the comments summary
   without names, and the per-video id list so the study can be reproduced. `overlap.py` needs the raw transcripts: run it on the
   final script before deleting, and record its result in the film's research notes.
4. **Originality is checked, never assumed.** `overlap.py` on every script draft against every studied transcript; an ALARM (a 12-word run or 5%
   shared shingles) is rewritten from the ledger fact, in our voice. We study how others explained; we never reuse their wording, order of
   examples, or jokes. Facts still map to our own `research/ledger.md` with primary sources, not to a YouTuber.
5. **Be a light visitor.** Tens of videos per film, 2-3 s pauses, one pass, cached, no login or cookies, no circumvention, stop at the first
   block instead of rotating IPs. If the owner wants a clean legal footing, the options are the official API for metadata (with its 30-day
   rule and no transcripts of others) or asking creators for permission; flag to the owner that the ToS prohibits automated access.

## 6. Known limits of the scripts

- `search.py` html route returns about 20; the yt-dlp route has no ages (so no outlier ratio for videos under 14 days is possible, and
  `views_per_year` is blank).
- `fetch.py` replies are a lower bound; storyboard URLs expire (signed), so `--frames` later than the first fetch re-dumps metadata
  only if `frames/` is missing (use `--refresh`).
- No live or members-only support; videos with comments disabled were not tested.
- yt-dlp and the YouTube page format change monthly; `uvx` always runs the newest yt-dlp, so a break usually fixes itself within days.
