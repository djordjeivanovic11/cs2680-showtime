# What one 60-second explainer costs, by route

Estimates from published prices, read on 2026-12-03. Nothing was bought or generated: no AI-video credits, no
ElevenLabs credits, no renders. Showtime's own row uses numbers already measured in `data/`.

Made by `scripts/cost_figure.py` (run `uv run scripts/cost_figure.py` from the repo root), which
writes `data/cost_per_video.csv` and `figures/fig-cost.png` / `.svg` (the blog's chart, `blog/figures/fig05_cost_per_video.png`, is drawn by `scripts/blog_figures.py` from the same CSV). Every formula below is the one in that script.

## The answer in one table

Dollars for one 60-second vertical video with narration. Low, typical and high are defined per route below.

| route | low | typical | high | what it can't do for this task |
|---|---:|---:|---:|---|
| Showtime (measured, Claude usage not included) | $0.20 | $0.45 | $5.55 | only lit pixel and 3D art; Claude Code usage is not in this row (priced at API rates it is in `data/claude_usage_summary.json`; I pay a flat plan); I still watch every film; a render takes 1-3 h on a laptop |
| Fliki | $0.12 | $0.16 | $1.87 | stock clips and slides; nothing checks the facts; the official page doesn't say plainly how many minutes a plan gives |
| Pictory | $0.42 | $0.48 | $0.97 | stock footage cut to a script, so it looks like every other channel; no sources; can't draw how a thing works |
| HeyGen | $0.16 | $0.97 | $2.32 | a talking presenter, not a picture of the mechanism; no sources |
| InVideo AI | $0.24 | $9.23 | $27.69 | stock mode looks generic; generative mode has the same text and drift problems as AI video; no sources |
| Veo 3.1 Fast | $7.20 | $7.20 | $21.60 | see "AI video" below |
| Runway Gen-4.5 | $7.20 | $7.20 | $21.60 | AI video problems, plus silent (voice and music bought separately) and 720x1280, not 1080x1920 |
| Kling 3.0 | $10.08 | $10.08 | $30.24 | see "AI video" below |
| Veo 3.1 | $24.00 | $24.00 | $72.00 | see "AI video" below |
| Sora 2 Pro | $42.00 | $42.00 | $126.00 | AI video problems; and the API closed on 2026-09-24, so it can't be bought now |
| Freelance animator | $1,000 | $3,000 | $8,000 | 6-9 weeks for one finished minute; one film at a time |
| Animation studio | $5,000 | $9,680 | $25,000 | same weeks, higher price |

**AI video, what goes wrong for an explainer:** on-screen words are drawn as pixels, so labels and numbers often come
out misspelled; nothing checks the number or cites where it came from; each 8-10 s clip is a separate take, so the hero
and the world change between clips; and fixing one beat means generating that clip again and hoping it matches.

Plain reading: per video, Showtime's paid inputs cost about what the cheapest generators charge, and about 16 to 90 times less
than AI video at one take each. It is not the cheapest row, and it leaves out its biggest unknown (Claude usage). The
real difference isn't price, it's the right column.

## Assumptions (the same for every AI-video row)

- One film = 60 s of generated video. Showtime's real films run longer (median 69.6 s, `summary.json`), so its row is
  a little pessimistic against the others.
- A 60 s film is cut from about 8 clips (Veo caps a generation at 8 s, Runway at 10 s). Billing is per generated
  second, so the clip count only matters for retries.
- Retries: **low = 1 take per kept clip** (every generation usable, which won't happen); **high = 3 takes per kept
  clip** (assumption, not a measurement). Formula: `price per second x 60 s x takes`.
- For plan-based generators, cost per minute = plan price / minutes or credits in the plan, at list price, assuming
  the whole allowance gets used. Unused allowance makes the real figure higher.

## Prices, sources and formulas

### (a) AI text-to-video models

| model | price | source (read 2026-12-03) | formula 1x / 3x |
|---|---|---|---|
| Veo 3.1, 1080p, with audio | $0.40/s; 8 s per generation | [Runway API pricing](https://docs.dev.runwayml.com/guides/pricing/) lists Veo 3.1 with audio at 40 credits = $0.40/s; [invideo, AI video model pricing (Aug 2026)](https://invideo.io/blog/ai-video-model-pricing) gives Google's rate card $0.40/s at 720p-1080p and the 8 s cap. Google's own pricing page didn't load the Veo section; the Gemini API docs say the Veo 3.1 Preview models were shut down on 2026-10-22 ([aistudio.google.com/docs/video](https://aistudio.google.com/docs/video)) | 0.40 x 60 = $24; x 3 = $72 |
| Veo 3.1 Fast, 1080p, with audio | $0.12/s | [invideo (Aug 2026)](https://invideo.io/blog/ai-video-model-pricing) | 0.12 x 60 = $7.20; x 3 = $21.60 |
| Sora 2 Pro, 1080x1920 | $0.70/s ($0.30 at 720x1280) | [OpenAI model page](https://developers.openai.com/api/docs/models/sora-2-pro): shut down 2026-09-24, no replacement API | 0.70 x 60 = $42; x 3 = $126 (historical price) |
| Kling 3.0, 1080p, native audio | 1.2 units/s x $0.14 = $0.168/s | [Kling API pricing](https://kling.ai/document-api/pricing/base/video.md) | 0.168 x 60 = $10.08; x 3 = $30.24 |
| Runway Gen-4.5 | 12 credits/s = $0.12/s; no audio; portrait 720:1280; 2-10 s | [Runway API pricing](https://docs.dev.runwayml.com/guides/pricing/); duration and ratios from [Cloudflare's Gen-4.5 schema](https://developers.cloudflare.com/ai/models/runwayml/gen-4.5/) | 0.12 x 60 = $7.20; x 3 = $21.60 (voice extra) |

Veo 3.1 Lite ($0.08/s at 1080p, same invideo source) would be $4.80 / $14.40; left out of the figure to keep one
row per vendor tier that ships 1080p with audio at standard quality.

### (b) Explainer and faceless-video generators

| tool | plan facts | source | formula (low / typical / high) |
|---|---|---|---|
| Pictory | Starter $14.50/mo (Cyber Monday; list $29), $12.50/mo annual; 30 min/mo, 360 min/yr | [pictory.ai/pricing](https://pictory.ai/pricing) | 12.50x12/360 = $0.42 / 14.50/30 = $0.48 / 29/30 = $0.97 |
| Fliki | Standard 180 credits/mo; estimator 0.5 credits a minute (official page shows no dollar amounts); $28/mo or $21/mo annual and "180 minutes" from third-party pages, one of which says the 180 minutes are per year | [fliki.ai/resources/pricing](https://fliki.ai/resources/pricing); [shelby-ai.com/pricing/fliki](https://www.shelby-ai.com/pricing/fliki/); [aimojo.io/fliki-pricing](https://aimojo.io/fliki-pricing/) | 21/180 = $0.12 / 28/180 = $0.16 / 28x12/180 = $1.87 (if per year) |
| HeyGen | Creator $29/mo ($24 annual), 600 credits; Avatar III video look 4 credits/min, Avatar 6 Turbo 20/min, Avatar V 48/min; generated b-roll from 12/min | [heygen.com/pricing](https://www.heygen.com/pricing); [help.heygen.com, credits](https://help.heygen.com/en/articles/15126059-how-to-use-credits-on-heygen) | 4x24/600 = $0.16 / 20x29/600 = $0.97 / 48x29/600 = $2.32 |
| InVideo AI | Plus $60/mo ($24 annual), 2,000 credits, "~52 Seedance 2 videos"; older help article: Generative 20 credits/min; video models now priced per second | [invideo.io/pricing](https://invideo.io/pricing); [invideo help, plan limits](https://invideo.io/help/billing/plan-limits/); search snippet of [help.invideo.io credit article](https://help.invideo.io/en/articles/11537168-understanding-invideo-ai-credit-system) (20 credits/min, may be outdated) | stock: 20 x 24/2000 = $0.24 / generative: 60/52 x 8 clips = $9.23 / x 3 takes = $27.69 |

### (c) Hiring a person

| who | price per finished minute | source |
|---|---|---|
| freelancer | $1,000-5,000 | [Yum Yum Videos, cost per minute](https://www.yumyumvideos.com/how-much-does-animation-cost-per-minute-of-video) (updated 2026-11-20); [ManyPixels](https://www.manypixels.co/blog/motion-design/cost) (2026-11-18) repeats the same survey |
| freelancer or small studio | $3,000-8,000 (2D explainer) | [Pixune](https://pixune.com/blog/animated-explainer-video-cost/) (updated 2026-06-17) |
| studio | $5,000-25,000; median quote **$9,680** for a custom 60 s explainer (61 quotes, $2,800-27,000, July 2026) | ManyPixels, citing the Yum Yum survey |
| turnaround | "one minute of professional animation commonly takes six to nine weeks"; median about seven weeks | Yum Yum Videos |

Freelance row: low $1,000, high $8,000 (the widest of the two guides), typical $3,000 (the lowest figure both
guides include, not a measured median). Studio row: $5,000 / $9,680 (survey median) / $25,000. These guides are
written by studios that sell animation, so the high end leans toward their pitch. Pixel-art or 3D work is quoted
higher than plain 2D by the same guides.

### (d) Showtime, measured

| input | measured | price | per film |
|---|---|---|---|
| Narration (Annika, ElevenLabs) | **379 credits** median over 107 films (283-2,216); the API's own per-request figure (`films.csv` `voice_credits_reported_observed`; `summary.json:credits`) | list price per credit = plan price / plan credits ([elevenlabs.io/pricing](https://elevenlabs.io/pricing)): Pro $99/600,000 = $0.000165; Creator $22/121,000 = $0.000182; Starter $6/30,000 = $0.000200 | 379 x 0.000182 = **$0.069** |
| Music (ElevenLabs) | 45 of 107 films used an ElevenLabs music take (the rest use code-composed music or library cues). Median dry-run ceiling **1,042 credits** for those films, max 3,600. The API returned a figure for only some takes (18,140 of a 57,240 ceiling), so real music spend is unknown; the ceiling is used as an upper estimate | same per-credit price | 0 to 1,042 x 0.000182 = **$0 to $0.19** |
| Render compute | three films rendered fully from cold (`render.csv`, `fully_rendered = 1`): render wall 51-181 min with 3 workers, plus 2-3 min x264 encode. CPU time = per-frame ms per worker x frames: owl-head-270 3.12, rain-smell 2.43, card-shuffle 8.47 core-hours. The reports don't record the machine; the course harvest ran on the Apple M2 Max (`env.json`) | Azure 64-core render VMs, $3.616-4.384 per VM-hour pay-as-you-go (the studio's render-pool setup notes, private studio repository, not included; three together $12.064/h). Per core-hour: $0.0565-0.0685 | 3.12 x 4.00/64 = **$0.20** |
| Claude Code usage | **not included in this row.** Priced at API rates from the local session logs it is a median $5.35 per film for sessions tied to one film, or $20.13 a film counting every session (`data/claude_usage_summary.json`) | - | - |
| My time watching and approving | not measured | - | - |

Showtime formulas (in the script):

- **low $0.20** = 379 x $0.000165 (voice, Pro) + no ElevenLabs music + 2.43 core-h x $3.616/64
- **typical $0.45** = 379 x $0.000182 + 1,042 x $0.000182 + 3.12 core-h x $4.00/64 (mid Azure price)
- **high $5.55** = 2,216 x $0.000200 (dearest voice film, Starter price) + 3,600 x $0.000200 (dearest music ceiling)
  + one whole VM-hour billed at $4.384 (a VM that wakes up for one film and bills the hour)

Caveat on the core-hour price: it assumes an M2 Max core and an Azure vCPU do the same work per hour. They don't
exactly; the figure is an estimate to the nearest factor of two, which doesn't move the row on a log axis.

## Limits of this comparison

1. **Showtime's row leaves out Claude usage**, its largest likely cost. Until there is a usage log per film, say
   "$0.20-5.55 in voice, music and compute, plus Claude usage we haven't measured".
2. Generator prices change monthly and several were on Black Friday / Cyber Monday sale when read. Sale prices
   are marked.
3. The AI-video "1 take" figure is a floor no one reaches. The 3-take figure is an assumption.
4. The routes don't make the same product. AI video and generators can make a 60-second clip; none of them checks
   the number, sources it, or draws the mechanism as pixel art. That difference is the right column, not the price.
