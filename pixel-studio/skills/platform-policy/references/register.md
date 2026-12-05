# Platform policy register

The rules that decide whether a film **stays up**, **gets recommended** and **stays eligible for platform programs**, on YouTube, TikTok and Instagram (with Facebook cross-posting). Every
rule has an ID that `scripts/policy_check.py` and reviews cite, the date it was last verified, and
what it means for code-drawn pixel films narrated by a synthetic voice that imitates no real person,
with a generated score.

How to read an entry:

- **layer**: removal (taken down or struck), recommendation (shown to people who don't follow us),
  monetization (eligibility to earn), disclosure (labels).
- **confidence**: `OV` an official page we read; `OS` an official source seen only through search
  or press; `3P` third party. A `3P` rule is a risk to plan around, never a fact to quote to a viewer.
- **verified**: the last date someone read the source. `policy_check.py` warns when any rule is older
  than 30 days, and then the register is re-verified (SKILL.md, "Keeping the register current").
- **check**: `script` means `policy_check.py` tests it; `review` means the fresh originality review
  (`originality-review.md`) or the topic review judges it.

Quotes come from fetches that summarise pages. Re-read the live page before quoting one anywhere else.

Verified 2026-11-10 by three researchers, one per platform. It updates and partly corrects the
platform evidence in `skills/virality/{youtube,tiktok,instagram}/references/evidence.md`.

---

## YouTube

### Y-REM-1 Spam: mass production and coordinated networks
- layer: removal · confidence: OV · verified: 2026-11-10 · check: script (cadence, sameness) + review
- Rule: automated or AI mass production of repetitive uploads is prohibited. A few variations of one video are fine. The policy names "coordinated networks of channels". No upload-volume number is published.
- Source: https://support.google.com/youtube/answer/2801973
- Us: one operator and one pipeline is the shape this rule describes. Each channel must be visibly its own (identity, look, voice, hook), uploads must keep a human pace (H-CAD), and no metadata or description boilerplate may be shared across channels.

### Y-REM-2 Misleading metadata ("malicious clickbait")
- layer: removal · confidence: OV · verified: 2026-11-10 · check: script (X-BAIT) + review
- Rule: titles, thumbnails or descriptions that promise what the video doesn't deliver.
- Source: https://support.google.com/youtube/answer/2801973
- Us: the title and thumbnail promise is paid in the film (virality skill). A reviewer checks the promise against the script.

### Y-REC-1 Shorts: original content first
- layer: recommendation · confidence: OS · verified: 2026-11-10 · check: review
- Rule: Shorts feeds prioritise original Shorts and reduce reach for channels that mostly re-upload others' clips. Not enough to count as original: "VO descriptions of what's happening on screen, minor technical edits, or template-based bulk changes" (Rene Ritchie, via SEJ). Reach is re-evaluated when a channel changes.
- Source: https://support.google.com/youtube/blog/470890423/prioritizing-original-content-on-shorts (page shell only); https://www.searchenginejournal.com/youtube-original-shorts-reposted-clips-reach/591774/
- Us: Shorts re-composed from our own films aren't the target. The risks are narration that only describes the picture and Shorts built from one template. Every Short is a complete fact, re-composed in 9:16.

### Y-REC-2 The "AI slop" viewer survey
- layer: recommendation · confidence: 3P · verified: 2026-11-10 · check: review
- Rule: since about 2026-03-17 some mobile viewers are asked how much a video "feels like AI slop". YouTube hasn't said how answers are used. The CEO's January 2026 letter named reducing low-quality AI content a priority.
- Source: https://www.digitaltrends.com/movies/youtube-is-now-asking-viewers-if-videos-feel-like-ai-slop/
- Us: assume viewers' answers feed ranking. The originality review asks this question of every film and Short.

### Y-MON-1 Inauthentic content (channel-level)
- layer: monetization · confidence: OV · verified: 2026-11-10 · check: script (sameness) + review
- Rule: not monetizable: mass-produced or repetitive content; templated storylines; image slideshows or scrolling text "with minimal or no narrative, commentary, or educational value"; "AI-generated content made with generic or unoriginal templates giving the impression of mass production". "Channels where content feels interchangeable from video to video are not allowed to monetize." Same intro and outro are allowed if the body differs; a series is allowed if each video has its own storyline. AI tools are acceptable when the video shows creative vision and educational value. Renamed from "repetitious content" on 2025-07-15.
- Enforcement: reviewers look at the channel as a whole and "may focus on" its main theme, most-viewed videos, newest videos, biggest share of watch time, metadata and About section.
- Source: https://support.google.com/youtube/answer/1311392
- Us: **the existential rule for a network.** Our whole channel, not one film, is judged. The newest and most-viewed films must each show a bespoke world, story and point of view.

### Y-MON-2 Reused content
- layer: monetization · confidence: OV · verified: 2026-11-10 · check: review
- Rule: repurposing content already on YouTube without meaningful added value, even with permission, including content that only reads out material you didn't write. Applies to the channel as a whole.
- Source: https://support.google.com/youtube/answer/1311392
- Us: our narration is our own writing from the ledger; `overlap.py` (field-study) keeps it ours. Shorts cut from our own films aren't reused content.

### Y-MON-3 July 2026 clarification: three kinds of unmonetizable content
- layer: monetization · confidence: 3P · verified: 2026-11-10 · check: review (topic)
- Rule (press, YouTube calls it "not a new policy"): (1) generic or repetitive; (2) unsatisfying or off-putting, such as shock or emotional-manipulation formulas; (3) AI personas on sensitive health, legal, financial or political topics presented as a human expert. Reapplication after 90 days.
- Source: https://www.tubefilter.com/2026/07/13/youtube-inauthentic-content-monetization-policy-update/ ; https://metricool.com/youtube-ai-content-rules-monetization/
- Us: our narrator is a synthetic voice. On health, money, law or politics it explains what happened and why, with sources; it never presents itself as a person or gives personal advice ("you should invest...").

### Y-ADS-SENS Advertiser-friendly guidelines
- layer: monetization (ads) · confidence: OV · verified: 2026-11-10 · check: script (topics) + review
- Rule: non-graphic educational coverage of war, tragedy and loss of life can keep full ads; graphic injury, dead bodies or violence without educational context get none; electoral misinformation gets none; "Creators may not monetize content that profits from or exploits a sensitive event." Educational or documentary context must be in the video itself, not only the title.
- Source: https://support.google.com/youtube/answer/6162278
- Us: depict conflict symbolically (smoke over a map, never bodies), in the film and the thumbnail. On elections, every claim maps to the ledger, neutrally.

### Y-KIDS Made for kids
- layer: monetization (and features) · confidence: OV · verified: 2026-11-10 · check: script (set with reason) + review
- Rule: the creator declares it. Animation alone doesn't decide it; "animated content that appeals to everyone" is general audience. Made for Kids switches off comments, personalised ads, cards, end screens and notifications. YouTube's classifier may override the setting.
- Source: https://support.google.com/youtube/answer/9527654 ; https://support.google.com/youtube/answer/9528076
- Us: pixel art can be read as child-directed. Set `selfDeclaredMadeForKids: false` with the reason, keep themes, vocabulary and title adult-general, and watch Studio for an override.

### Y-DIS Altered or synthetic content disclosure
- layer: disclosure · confidence: OV (music wording from a fetch summary; re-read before quoting) · verified: 2026-11-10 · check: script (decision + reason)
- Rule: required for realistic content: a real person saying or doing what they didn't, altered footage of a real event or place, a realistic scene that never happened, and music that is **the main focus** of the video. Not required: non-realistic or animated content, AI help with scripts, titles or thumbnails, cloning your own voice. YouTube may label automatically (its own tools, C2PA, detection) and may apply a label manually to creators who "consistently choose not to disclose". Repeated non-disclosure can bring removal or YPP suspension. Disclosure alone doesn't limit audience or earnings.
- Source: https://support.google.com/youtube/answer/14328491
- Us: **corrects the virality skill**, which read AI music as listed without qualification. A background score that isn't the focus doesn't need the label. Record the decision per channel in `channels/<id>/learnings.md` and per film in the manifest's `reasons.disclosure`.

### Y-SHORT-CID Content ID and Shorts over one minute
- layer: removal (blocking) · confidence: OV · verified: 2026-11-10 · check: script (X-RIGHTS)
- Rule: "Any Short that is over one minute in duration with an active copyright claim of any type" is blocked worldwide and not monetizable. No strike; it is unblocked when the claim clears.
- Source: https://support.google.com/youtube/answer/15424877
- Us: our score and SFX are generated for us, so every cue needs its provenance sidecar. Check Studio for claims before a Short goes public.

### Y-SHORT-LEN Shorts length
- layer: format · confidence: OV · verified: 2026-11-10 · check: script
- Rule: square or vertical uploads up to 3 minutes are Shorts (uploads from 2024-10-15).
- Source: https://support.google.com/youtube/answer/15424877

---

## TikTok

### T-REM-1 Misinformation and misleading AI
- layer: removal · confidence: OV · verified: 2026-11-10 · check: review
- Rule: "we don't allow misinformation that could cause significant harm to individuals or society." AI content misleading about matters of public importance isn't allowed even when labelled. Guidelines released 2026-08-25, effective 2026-09-24.
- Source: https://www.tiktok.com/community-guidelines/en/integrity-authenticity
- Us: never present a reconstruction as real footage; every claim is in the ledger.

### T-REM-2 Unlabelled realistic AI
- layer: removal · confidence: OV · verified: 2026-11-10 · check: script (T-DIS decision)
- Rule: "Unlabeled content may be removed, restricted, or labeled by our team."
- Source: https://www.tiktok.com/community-guidelines/en/integrity-authenticity

### T-REM-3 Graphic and violent content
- layer: removal · confidence: OV · verified: 2026-11-10 · check: script (topics) + review
- Rule: "We don't allow extremely graphic, violent, or disturbing content", nor glorification of violence. (The repo's earlier "graphic war footage is For You-ineligible" wasn't re-confirmed on this page.)
- Source: https://www.tiktok.com/community-guidelines/en/overview

### T-REM-4 Spam, fake engagement, automation, multiple accounts
- layer: removal · confidence: OV · verified: 2026-11-10 · check: script (cadence) + review
- Rule: spam, services that "artificially boost engagement or trick the recommendation system", and scripts or tools that bypass TikTok's systems are prohibited. "You can have multiple accounts" but "not to deceive others or break the rules." No account or frequency cap is published.
- Source: https://www.tiktok.com/community-guidelines/en/integrity-authenticity
- Us: one account per channel; never the same file on two accounts.

### T-REC-1 Unoriginal or reused material
- layer: recommendation · confidence: OV · verified: 2026-11-10 · check: review
- Rule: "Content is also ineligible for the FYF if it includes unoriginal or reused material without anything new."
- Source: https://www.tiktok.com/community-guidelines/en/integrity-authenticity
- Us: the biggest TikTok risk. A raw clip of the long film, the same cut posted twice, or two cuts sharing most of their footage can read as reused. Re-compose each cut; give each account its own cuts.

### T-REC-2 Moderate-harm misinformation; unverified crisis and civic-event information
- layer: recommendation · confidence: OV · verified: 2026-11-10 · check: script (topics) + review
- Rule: FYF-ineligible: misinformation "that may cause moderate harm", and unverified information about crises and major civic events.
- Source: https://www.tiktok.com/community-guidelines/en/integrity-authenticity
- Us: news-tied films (elections) show their sources on screen and state results only once they're called.

### T-REC-3 Manipulating likes, follows and gifts
- layer: recommendation · confidence: OV · verified: 2026-11-10 · check: script (X-BAIT)
- Rule: content that "tries to manipulate people into giving gifts or inflating likes or follows isn't eligible for the FYF." (The repo's "follow for part 2" example couldn't be re-confirmed on the page; keep banning it.)
- Source: https://www.tiktok.com/community-guidelines/en/integrity-authenticity

### T-REC-4 Account-level AI-spam detection (test)
- layer: recommendation · confidence: 3P · verified: 2026-11-10 · check: script (cadence, sameness) + review
- Rule: TikTok said on 2026-07-14 it will test detecting accounts that post AI-generated spam, at account level, aimed at politics and current events, financial advice and medical content. The enforcement that follows wasn't stated. It also joined the C2PA steering committee and is adding invisible watermarks.
- Source: https://www.tubefilter.com/2026/07/14/tiktok-ai-transparency-tools-content-labels/amp/ (and Search Engine Journal coverage)
- Us: politics, money and health posts from a synthetic-voice account sit in the named categories. Keep accounts few, distinct and at a human pace.

### T-MON-1 Creator Rewards eligibility
- layer: monetization · confidence: OV (2024 Newsroom; EEA terms Apr 2025; the US terms of 2026-07-20 didn't load) · verified: 2026-11-10 · check: script (length)
- Rule: 18+, 10,000 followers, 100,000 views in the last 30 days, a personal account in good standing, an eligible country. Videos must be "one minute or longer", posted publicly, and "original content and produced entirely by the creator and/or adds new ideas to preexisting content". Paid on the 15th once the balance reaches US$50.
- Source: https://newsroom.tiktok.com/en-us/introducing-the-new-creator-rewards-program ; https://www.tiktok.com/legal/page/global/tiktok-creator-rewards-program-eea/en
- Us: sub-minute teasers earn nothing; make the film 1 minute or longer if the story is not padded by it. Countries: check TikTok Studio.

### T-MON-3 "Produced primarily by AI" counts as unoriginal (Growth Challenge terms)
- layer: monetization · confidence: OV for those terms; nothing official for Creator Rewards itself · verified: 2026-11-10 · check: review
- Rule: TikTok's Growth Challenge terms (updated 2026-09-24): "AI-generated content (AIGC) is not original content" for its reward, and "Videos produced primarily by artificial intelligence will not count". Detection is by TikTok's AIGC systems. Creator Rewards terms don't mention AI; third parties disagree.
- Source: https://www.tiktok.com/legal/page/global/tiktok-creator-follower-challenge-program-terms-conditions/en
- Us: the direction of travel. Our pictures are drawn in code, not generated, but voice and music are synthetic. Don't budget on TikTok rewards; treat TikTok as a funnel.

### T-DIS AI label
- layer: disclosure · confidence: OV · verified: 2026-11-10 · check: script (decision + reason)
- Rule: creators must label AI-generated or significantly edited content "that shows realistic-looking scenes or people". TikTok also labels from C2PA credentials and its own detection; over 3 billion videos are labelled (Oct 2026, press). The page doesn't say whether a synthetic voice alone needs a label.
- Source: https://www.tiktok.com/community-guidelines/en/overview
- Us: default `ai_label: false` with the logged reason (non-realistic pixel art, a voice imitating no real person). Owner decision per channel. Accept an auto-label if one appears and note it.

---

## Instagram (and Facebook cross-posting)

### I-REC-1 Original content, including photos and carousels
- layer: recommendation · confidence: OV · verified: 2026-11-10 · check: review
- Rule: an account that "primarily posts unoriginal reels, photos, or carousels you didn't create or edit in a material way" isn't shown where Instagram recommends content. Judged on a rolling 30 days; followers are unaffected; appeal in Account Status. Reels since 2024-04-30, photos and carousels since 2026-04-30. Original means made by you or materially enhanced with new context or viewpoint; borders, watermarks, subtitles, speed changes or credit don't count.
- Source: https://creators.instagram.com/blog/rewarding-original-creators-on-instagram ; https://creators.instagram.com/original-content-guidelines

### I-REC-2 Copies: only the original is recommended
- layer: recommendation · confidence: OV · verified: 2026-11-10 · check: review
- Rule: when identical copies exist only the original is recommended, and copies get a link to it. A new voiceover or a meaningful edit makes a different work.
- Source: https://creators.instagram.com/recommendations-and-originality
- Us: the same Reel on two of our accounts risks one being treated as the copy. One native master per account.

### I-REC-3 Allowed but not recommended
- layer: recommendation · confidence: OV · verified: 2026-11-10 · check: script (topics, X-BAIT) + review
- Rule: kept from non-followers: self-harm and eating disorders, violence, sexually suggestive material, regulated products, cosmetic procedures, exaggerated health claims and misleading finance, political content, clickbait and engagement bait, low-quality repurposed content, misinformation. Repeated violations can make the whole account ineligible for a time. (Viewers can raise or lower political content in settings since Jan 2025.)
- Source: https://creators.instagram.com/recommendations-and-originality

### I-REC-LEN Reel quality and length
- layer: recommendation · confidence: OV · verified: 2026-11-10 · check: script
- Rule: recommended Reels should be "3 minutes or less, free of watermarks", not blurry or visibly recycled. If the account is ineligible, none of its content is recommended; only public accounts are recommended. Account Status shows eligibility.
- Source: https://creators.instagram.com/blog/instagram-recommendations-eligibility-tips-creators

### I-REC-5 "AI-generated profile" label
- layer: recommendation · confidence: 3P · verified: 2026-11-10 · check: review (channel setup)
- Rule: accounts whose featured person was "generated or substantially created with AI" must carry the label; unlabelled ones lose Reels and Explore recommendations. People using AI only as a tool don't need it. Announced 2026-08-31.
- Source: https://techcrunch.com/2026/08/31/instagram-puts-new-limits-on-undisclosed-ai-profiles/
- Us: our accounts have no AI person. Re-check before any channel gets a synthetic on-screen presenter.

### I-DIS "AI info" for realistic-sounding audio
- layer: disclosure · confidence: OV · verified: 2026-11-10 · check: script (default true)
- Rule: Meta may require a label for photorealistic video or realistic-sounding audio that was digitally created or altered; unlabelled required content "may be penalised". Its help page names "a reel with a realistic AI voiceover" as needing a label and "a cartoon-style landscape video" as not. Content with detectable AI signals is labelled "AI info" automatically.
- Source: https://www.meta.com/en-gb/help/artificial-intelligence/1783222608822690/
- Us: the narrator is a synthetic voice, so a realistic voiceover can fall under this rule; the pictures are non-realistic code-drawn pixel art and the music is composed in code or by a music model. The rule's text names realistic pictures and realistic audio, not music, so the label is a judgement call decided per film with its reason in learnings.md (SKILL.md, Labels).

### I-MON-2 Facebook penalties for unoriginal content
- layer: monetization · confidence: 3P · verified: 2026-11-10 · check: review
- Rule: accounts that repeatedly reuse others' content lose reach on everything and lose Facebook monetization for a time (announced 2025-07-14); "duplicative or ... minor edits to another creator's post" are deprioritised (March 2026). Spam networks of many accounts sharing the same content lose monetization and reach.
- Source: https://ppc.land/facebook-introduces-stronger-measures-against-unoriginal-content-creators/ ; https://www.tubefilter.com/2026/03/14/facebook-original-content-creator-impersonation/

---

## Cross-platform and house rules

### X-BAIT Engagement bait
- layer: recommendation · confidence: OV (Y-REM-2, T-REC-3, I-REC-3) · verified: 2026-11-10 · check: script
- Rule: "like and subscribe", "comment yes", "tag a friend", "wait for it", "watch till the end", "follow for part 2" and the like are demoted everywhere. CLAUDE.md bans them anyway.

### X-DIS Every label decision is made and logged
- layer: disclosure · confidence: house · verified: 2026-11-10 · check: script
- Rule: every publish draft decides the platform's AI label with a reason: YouTube `containsSyntheticMedia` (Y-DIS), TikTok and Instagram AI label (T-DIS, I-DIS). Labels are visible to viewers, so the choice is the owner's. The viewer-facing text never credits AI (H-NOAI); the platform toggle is a separate thing.

### X-RIGHTS Every sound and picture has a recorded source we own
- layer: removal (claims) · confidence: house · verified: 2026-11-10 · check: script
- Rule: each music cue and library sound has a provenance sidecar (provider, request, date). Third-party music needs a licence covering every platform we post to. Missing provenance on a Short over 60 s is a Y-SHORT-CID risk.

### X-FUNNEL Every short links to its longer film (long-form mode only)
- layer: recommendation · confidence: house · verified: 2026-11-12 · check: script (skipped in short-form mode)
- Rule: when a channel also publishes longer films, its short-form manifests carry `links_to`. The Why Arcade film is itself the Short, so `policy_check.py` skips this check in short-form mode.

### H-CAD Human pace
- layer: recommendation and removal · confidence: house assumption, not a platform number · verified: 2026-11-12 · check: script
- Rule: a new account earns volume gradually. No more than 2 posts within one hour on an account, and a burst of posts on a young account reads as automation. Any notice, a sharp reach drop on three films in a row, or two near-alike films means slow down. TikTok's Direct Post API caps about 15 posts per creator per day across apps (O039).

### H-NOAI No viewer-facing AI attribution
- layer: house · confidence: house · verified: 2026-11-10 · check: script
- Rule: titles, descriptions, captions and on-screen text never say "AI voice", "made with AI" and the like (CLAUDE.md guardrail). A film whose topic is AI may use the words about its subject.

---

## Unconfirmed reports (not rules; watch them)

- **Meta graded penalties for unlabelled AI Reels** (24-hour demotion, then 7 days plus a monetization hold, then removal from partner programs, "effective April 30, 2026"): one site only (howsociable.com), no Meta source, and the date matches a different real announcement. Our default label avoids it either way.
- **YouTube January 2026 sweep** of 16 large AI channels (~35M subscribers) and thousands of smaller demonetizations: press only (The Next Web and others), no YouTube announcement.
- **Labels cost reach**: third-party claims of 15-80% drops for labelled Reels cite no Meta source. Meta and YouTube both say a correct label alone doesn't limit reach.
- **TikTok US joint venture** (TikTok USDS Joint Venture LLC, formed 2026-01-22) retrains US recommendations on US data; no measured creator effect yet. Log our own numbers.
