# Related work and the gap

CS2680 final project, product track. Notes on existing work and the gap, written 2026-12-03 and used for the blog's related-work section.

**Our task, stated once.** Input: one "why" question about the world (for example "why are cat pupils
slits?"). Output: a finished vertical video (1080x1920, 60 fps, about 60-75 s) with full narration,
music, effects and a few on-screen words, built around **one exact number that has a primary source**,
which still makes sense with the sound off, and which can be **edited one beat at a time and re-rendered
bit-identically**. Our system (Showtime) does this with a Claude Code agent harness (31 skills, hooks,
scanners) over a deterministic code renderer (pixel art, frame = pure function of index). *Note: the renderer is not HTML; it is a pure-JavaScript framebuffer drawn in Node worker threads, upscaled with @napi-rs/canvas and encoded by ffmpeg. A browser is used only for the preview scrubber (`architecture.md` §1).*

**The five properties I compare every alternative on** (none was run against Showtime; the comparison is from
published sources and prices):

| Code | Property | Why it matters for our task |
|---|---|---|
| P1 | Sourced exact numbers: the on-screen and spoken number matches a primary source, and text on screen is legible and correct | the whole film is built on one number; one wrong digit fails the film |
| P2 | Editable per beat: one beat (about 2-5 s) can be changed without touching the others | review finds one bad beat far more often than a bad film |
| P3 | Deterministic re-render: same inputs give the same file | regression tests, review diffs, cheap fixes |
| P4 | Sound-off legibility: the question and the answer survive muted viewing | most feed viewing starts muted (channel rule, `channels/why-arcade/format.md`) |
| P5 | Cost and time per finished minute | the toolkit is meant for up to 12 films a day (`CLAUDE.md`) |

Every number below has its source next to it. Prices were read on 2026-12-03 unless marked; vendor
prices move monthly, and third-party price pages disagree, so prices from non-vendor pages are marked
**(secondary)**. Anything I did not measure on our own task is marked "not measured".

Facts about our own system used here come from commands run on 2026-12-03 at commit `f236f5b5`
(branch `creativity-character-gimli-glider`), Node v20.19.4:

- 107 Why Arcade films have a rendered `out/*.mp4` (`for d in films/why-arcade/*/; do ls $d/out/*.mp4 ...; done | wc -l`).
- 31 skills (`ls skills | wc -l`).
- Example master: `films/why-arcade/cat-pupils/out/film.mp4` is 1080x1920, 60/1 fps, 74.42 s
  (`ffprobe -show_entries stream=width,height,r_frame_rate:format=duration`).
- Six existing films (the T1-T6 tasks in `eval/answer-key.md`) measure 60.03 to 74.42 s, all 1080x1920 at
  60 fps, integrated loudness -13.9 LUFS each, true peak -2.2 to -1.5 dBTP (ffprobe; `ffmpeg -vn -af
  ebur128=peak=true`).
- Determinism reports exist for 5 films (`ls films/why-arcade/*/out/determinism.md | wc -l`); e.g.
  `films/why-arcade/grand-theft-auto/out/determinism.md`: 5 seeded frames of 4350, SHA-256 identical
  across Node main thread and a worker thread in reverse order; browser parity untested.

---

## 1. Text-to-video generation models

These turn a prompt (and optionally images) into short clips with generated pixels, and since 2025
often with generated audio. They are the "just ask the frontier model for the video" baseline.

### 1.1 Google Veo 3.1

- **What it does.** Text- and image-to-video with native audio. GA model id `veo-3.1-generate-001`;
  clip lengths 4, 6 or 8 s (image-to-video limited to 8 s); optional `seed` (uint32) documented as
  making output deterministic "when the other parameters stay the same"; extension of earlier Veo
  videos is documented for the preview ids, and extended videos do not support 1080p output.
  Source: Google Cloud Vertex AI docs, <https://docs.cloud.google.com/vertex-ai/generative-ai/docs/models/veo/3-1-generate>,
  <https://docs.cloud.google.com/gemini-enterprise-agent-platform/models/video/extend-a-veo-video>.
- **Availability change.** The Veo 3.1 Preview in the Gemini API was shut down on 2026-10-22; Google
  points users to Gemini Omni Flash (3-15 s clips) or GA Veo on the Gemini Enterprise Agent Platform.
  Source: <https://aistudio.google.com/docs/video> (redirect target of ai.google.dev/gemini-api/docs/video).
- **Cost.** Runway's developer API lists `veo3.1` at 40 credits/s with audio and 20 without, at
  $0.01 per credit, i.e. $0.40/s with audio (<https://docs.dev.runwayml.com/guides/pricing/>). At that
  rate 60 s of footage is $24 before any retries (our arithmetic: 60 x $0.40). Third-party pages give the
  same $0.40/s for Google's own API (secondary: <https://invideo.io/blog/ai-video-model-pricing>).
- **Reported evaluation.** Google publishes no factuality or on-screen-text accuracy number for Veo.
  AVGen-Bench (2026) reports that even Veo 3.1 "often fail[s] to render the text perfectly legible or
  place it on the correct object", and that models hallucinate gibberish for unprompted background text
  (<https://arxiv.org/pdf/2604.08540>).
- **How it fails for our task.** P1: no research step and no source; on-screen numbers are pixels the
  model draws, and text-to-video models garble text (T2VTextBench, §4). P2: an 8 s clip is the unit of
  change; editing one beat means regenerating that clip and hoping continuity holds with its
  neighbours. P3: a seed exists on Vertex, but deterministic output across model versions is not
  promised, and the preview model we would have tested is already gone. P4: legibility depends on the
  model drawing text. P5: $24 per raw minute plus retries. A 60 s film needs at least 8 clips of 8 s
  stitched by hand or in Flow. Not run here.

### 1.2 OpenAI Sora 2

- **What it does.** Text-to-video with audio, 720p (Sora 2) up to 1080x1920 (Sora 2 Pro).
- **Cost.** $0.10/s (Sora 2, 720x1280); Sora 2 Pro $0.30/s (720p), $0.50/s (1024x1792), $0.70/s
  (1080x1920). Source: <https://developers.openai.com/api/docs/models/sora-2>.
- **Availability.** The same page: "The Sora 2 models and Videos API were shut down on September 24,
  2026 and are no longer available", "There is no one-to-one replacement API."
- **How it fails for our task.** It cannot be run as a baseline any more; this is itself a finding for
  the blog: a pipeline built on a hosted generator can lose its renderer overnight, while a code
  renderer re-renders old films years later (P3). Reported only as related work, not as a baseline.

### 1.3 Runway Gen-4 / Gen-4.5

- **What it does.** Text/image-to-video in 5 or 10 s outputs (Gen-4: 60 credits for 5 s, 120 for 10 s;
  Runway help centre, flagged by Runway as an older-generation article:
  <https://help.runwayml.com/hc/en-us/articles/37327109429011>). API: `gen4.5` 12 credits/s,
  `gen4_turbo` 5 credits/s, $0.01/credit (<https://docs.dev.runwayml.com/guides/pricing/>), i.e. $0.12/s
  and $0.05/s (our arithmetic).
- **How it fails for our task.** Same structural failures as Veo (P1-P4): generated pixels, no source
  step, clip-level edits, no bit-identical re-render. No native narration in Gen-4 itself; voice and
  words are added in an editor. Runway also resells Kling, Veo, Seedance and others through one API
  (same page), which makes it a convenient single account for anyone running baselines.

### 1.4 Kling (Kuaishou) 3.0

- **What it does.** Text/image-to-video with optional native audio; clips of 3-15 s reported by several
  third parties (secondary: <https://apiframe.ai/guides/kling-3-0-guide>, <https://openrouter.ai/kwaivgi/kling-v3.0-pro>).
- **Cost.** Kling's own pricing table (seen via search snippet, verify before quoting): Kling 3.0 with
  native audio $0.168/s at 1080p, without audio $0.112/s (<https://kling.ai/document-api/pricing/base/video.md>).
  Runway API: `kling3.0_pro` 12 credits/s (no audio) and 17 (audio) (<https://docs.dev.runwayml.com/guides/pricing/>).
- **How it fails for our task.** As Veo. Cheaper per second, so it is the realistic "volume" generator a
  faceless channel would use.

**Section summary.** Text-to-video models win on photoreal motion and are the strongest picture
generators available. For our task they lack a research and sourcing step (P1), edit at the clip level
rather than the beat level (P2), are not reproducible across versions and can be withdrawn (P3), and
draw their on-screen text as pixels (P4).

---

## 2. Explainer and faceless-video generators (commercial, end to end)

These are the closest **products** to "question in, finished short out". Most combine an LLM script,
stock or generated footage, a synthetic voice and auto-captions.

### 2.1 InVideo AI

- **What it does.** Prompt to a full video: script, scenes, stock footage, voiceover, captions,
  generated together; the v4 "agent" is advertised as making up to 30 minutes from one prompt
  (secondary: <https://usagepricing.com/blueprint/invideo-ai>). InVideo also resells frontier generators
  (Veo, Kling, Sora while it lasted) inside the editor (<https://invideo.io/ai-models/kling-3/>).
- **Cost.** Sources conflict. InVideo's own FAQ says the Max plan ($100/month) is the best fit for
  regular AI video creators (<https://invideo.io/faq/which-invideo-pricing-plan-is-best-for-ai-video-creators/>);
  third-party pages give Plus at $20-25/month (secondary). Record the plan actually bought.
- **Reported evaluation.** None published on factual accuracy.
- **How it fails for our task (expected, to be measured).** P1: the script's numbers come from the LLM
  with no ledger; we expect wrong or unsourced figures, especially for exact numbers. P2: the editor
  allows text-command edits ("change scene 3"), which is the strongest per-beat edit among the products;
  whether it leaves other scenes untouched is measured. P3: regenerating is not repeatable. P4: auto
  captions read the narration, so muted viewing becomes reading subtitles. Visual: stock footage, not
  a bespoke world. Not run here.

### 2.2 Pictory, Fliki

- **What they do.** Script/blog/URL to video with stock B-roll, synthetic voice and captions. Pictory
  Starter about $25 and Professional about $35/month on annual billing; assembler tools estimated at
  $0.08-0.56 per finished minute (secondary, <https://aivideopicks.com/posts/ai-video-pricing-compared-2026.html>).
- **How they fail.** Same as InVideo but with a weaker script step; they assume you bring the script.
  Given only the question, the factual content is whatever the bundled LLM writes (P1).

### 2.3 Synthesia, HeyGen (avatar presenters)

- **What they do.** A talking avatar reads a script; strong lip-sync and translation. Synthesia: Basic
  $0/month (10 Studio minutes), Starter $19/month (up to about 12 minutes), Pro $89/month (up to about
  60 minutes) on monthly billing (<https://www.synthesia.io/pricing>, read 2026-12-03).
- **How they fail.** The product is the presenter, not the explanation; the picture does not show the
  mechanism (our teaching rule: "show it, then name it"). P1 depends entirely on the script you give.
  P4 fails by design: a talking head muted explains nothing. They are the right baseline for corporate
  training, not for a sourced "why" short. Mentioned, not run.

### 2.4 Revid.ai, AutoShorts.ai (faceless Shorts automation)

- **What they do.** The full faceless-Shorts loop: script, voice, B-roll or AI clips, captions, and
  scheduled auto-posting, with "series" automation (secondary, competitor-authored comparisons:
  <https://www.revid.ai/vs/autoshorts-ai>, <https://faceless.so/compare/autoshorts-vs-revid>).
  AutoShorts priced by posting frequency, $19-69/month; Revid from about $24-39/month depending on the
  source (secondary).
- **How they fail.** These are exactly the "mass-produced" pattern the platforms demote (our
  `skills/platform-policy` register): the same skeleton per film, stock visuals, caption-as-picture.
  P1 has no source step. They are the closest competitor in **workflow** (question to posted Short),
  so one of them is run. Not run here.

**Section summary.** The end-to-end products solve the workflow (prompt to captioned MP4 in minutes)
and win on speed and on low effort. None has a sourcing step, none re-renders identically, and their
muted versions are subtitles over stock footage. **This is the honest threat to our project: for a
viewer who does not check numbers, InVideo-class tools already "solve" the task.** Our claim therefore
has to be about measured factual accuracy, per-beat edit cost and reproducibility, not about producing
a video at all.

---

## 3. Code-based video frameworks (no AI inside; the substrate an agent writes)

These render video from code, deterministically by construction, which is the substrate our system
uses (our renderer is our own: `toolkits/pixel-space/`). None decides what to say.

| Framework | What it is | Facts | URL |
|---|---|---|---|
| Remotion | React components rendered frame by frame to MP4 | Free for individuals and companies up to 3 people; "Remotion for Automators" $0.01 per render with a $100/month minimum (Remotion terms, via search) | <https://www.remotion.dev/docs/license> |
| Motion Canvas | TypeScript animation library with an editor | Rendering requires a button press in its UI (Revideo docs) | <https://motioncanvas.io> |
| Revideo | Fork of Motion Canvas for programmatic video: headless render endpoint, audio | Forked because audio and other video features were out of scope for Motion Canvas | <https://github.com/redotvideo/revideo>, <https://docs.re.video/> |
| Manim (Community) | Python library for mathematical animation (3Blue1Brown lineage) | The substrate of TheoremExplainAgent, Code2Video, Manimator | <https://www.manim.community> |
| HeyGen HyperFrames | HTML/CSS/JS + seekable animations to "deterministic MP4"; headless Chrome seeks each frame, FFmpeg encodes; Apache 2.0, "no per-render fees"; ships 9 agent skills for Claude Code, Codex, Cursor, Gemini CLI | Studio Pro $25/month adds HeyGen-hosted video, image, voice and music models (secondary) | <https://github.com/heygen-com/hyperframes> |

- **How they fail for our task.** They pass P2 and P3 by construction (code is editable, rendering is
  a function of the code), which is why we use the same idea. What they lack is everything above the
  renderer: the research and ledger (P1), the beat sheet timed to music and voice, a pixel/3D look kit,
  the narration, and the quality gates. **HyperFrames is the strongest alternative to our design**: it is
  the same architecture (agent skills + code-drawn frames + deterministic render) released by a major vendor. *Note: HyperFrames renders HTML in headless Chrome; Showtime draws frames in a Node framebuffer, not HTML.*
  The fair baseline is therefore "a frontier coding agent with HyperFrames skills, given the same
  question", not "HyperFrames alone". Not run here.

---

## 4. Research systems for educational and explainer video (LLM agents)

| System | Pipeline | Reported evaluation (from the paper) | How it fails for our task | URL |
|---|---|---|---|---|
| TheoremExplainAgent (Ku et al., ACL 2025) | Planner agent writes story plan + narration; coding agent writes Manim; videos over 5 min | TheoremExplainBench: 240 theorems, 5 automated metrics; o3-mini agent 93.8% success rate, overall 0.77; "most videos have minor layout issues" (abstract). Render failures from hallucinated Manim functions and LaTeX errors (search summary; verify in paper) | Long-form lecture, not 60 s vertical; topic is a theorem, so "facts" are the theorem itself, with no external numeric source to check; no music/sound design; no sound-off design | <https://arxiv.org/abs/2502.19400> |
| Code2Video (Chen, Lin, Shou; NeurIPS 2025 listing, ICML 2026 as "Educational Video Creation") | Planner, Coder, Critic (VLM refines layout); executable Manim code | MMMC benchmark of professional discipline-specific videos; TeachQuiz metric (a VLM must recover the knowledge after watching); "40% improvement over direct code generation" (abstract) | Closest research system in architecture (code-centric, agentic, critic). Lecture style, landscape, no narration-music timing, no per-claim sourcing; TeachQuiz measures knowledge transfer, not numeric correctness against a source | <https://arxiv.org/abs/2510.01174>, code <https://github.com/showlab/Code2Video> |
| Paper2Video / PaperTalker (Zhu, Lin, Shou; NeurIPS 2025) | Paper to Beamer slides, cursor grounding, subtitles, TTS, talking head | 101 papers with author-made talks; metrics Meta Similarity, PresentArena, PresentQuiz, IP Memory; PaperTalker +10% PresentQuiz accuracy over human-made talks (search summary of abstract) | Input is a paper (facts given); output is a slide talk, not a picture-led short | <https://arxiv.org/abs/2510.05096> |
| Preacher (ICCV 2025) | Paper to video abstract; top-down decomposition, bottom-up segment generation, Progressive CoT | "high-quality video abstracts across five research fields"; abstract gives no benchmark numbers | Uses generated video segments: inherits §1 failures | <https://arxiv.org/abs/2508.09632> |
| Manimator (2025) | LLM writes scene description, code LLM writes Manim, render | No quantitative benchmark found; authors say quality depends heavily on the LLM | Single pass, no critic, no sourcing | <https://arxiv.org/abs/2507.14306> |
| VideoAgent (2509.11253) | Paper to personalized presentation video: parser, requirement analyzer, planner, synthesizer | (not read in full) | Slide-presentation output | <https://arxiv.org/pdf/2509.11253> |
| LASEV (Baidu, 2026) | Hierarchical multi-agent educational video; illustration agent writes Manim | (not read in full) | Same family as Code2Video | <https://arxiv.org/pdf/2602.11790> |
| Kubrick (2024) | LLM-Director, LLM-Programmer, VLM-Reviewer write Blender Python | (not read in full) | Code-to-video with a visual critic loop, closest ancestor of our review loop; no narration/sourcing | <https://arxiv.org/abs/2408.10453> |
| MAViS (2025) | Long-sequence story video: script, shots, characters, keyframes, animation, audio | (not read in full); compares to MovieAgent's script-scene-shot hierarchy | Storytelling with generated pixels; no facts | <https://arxiv.org/abs/2508.08487> |
| Manim RL training (2604.18364, 2026) | SFT + GRPO + agentic inference for Manim code | (not read in full) | Improves the coder; orthogonal to sourcing | <https://arxiv.org/abs/2604.18364> |
| See Before You Code (2605.15585, 2026) | Vision agent plans keyframe layout before code | Argues spatial layout is the core bottleneck | Supports our design choice of rendering keyframes and reading them (rule 8 "show, then verify") | <https://arxiv.org/pdf/2605.15585> |

**What the research line establishes.** (a) Writing code that renders the video beats generating
pixels for educational content (Code2Video's 40% over direct code generation is about the agent
structure, and all of these chose code over pixels). (b) The dominant failure is layout, not content
(TheoremExplainAgent, See Before You Code). (c) Evaluation uses quiz-style knowledge transfer
(TeachQuiz, PresentQuiz) judged by a VLM. **The gap for us:** none of them checks a claim against an
external primary source, none targets the 60 s vertical feed format with music-timed beats and muted
viewing, and none reports per-beat edit cost or bit-identical re-render.

---

## 5. Factuality and text in generated video

- **T2VTextBench (2025)**: "the first human-evaluation benchmark dedicated to evaluating on-screen text
  fidelity and temporal consistency"; ten systems, open-source to commercial; "most struggle to generate
  legible, consistent text" (abstract, <https://arxiv.org/abs/2505.04946>). Reported pattern (search
  summary): models render familiar words better than arbitrary strings, which is exactly the case of an
  exact number like "860 volts".
- **AVGen-Bench (2026)**: prompted text shows "glyph collapse" and layout errors; unprompted text is
  hallucinated gibberish; Veo 3.1 and Wan 2.6 named as still failing (<https://arxiv.org/pdf/2604.08540>).
- **ViBe (TrustNLP 2025)**: 3,782 videos from 10 T2V models on 837 MS COCO captions, manually annotated
  into five hallucination types (search summary; <https://arxiv.org/abs/2411.10867>). Visual hallucination,
  not factual claims.
- **VMDT (2025)**: trustworthiness benchmark for video foundation models with an OCR hallucination
  scenario (<https://arxiv.org/abs/2511.05682>).
- **Consequence for our design.** Our on-screen words and the number are vector text composited at
  output resolution from strings in `short.js` (`CLAUDE.md`, Conventions), so P1's text-rendering failure
  cannot occur; the remaining factual risk moves upstream to the script and the ledger, which is what
  our evaluation measures (errors traced to the ledger vs. to the script vs. to rendering).

## 6. Evaluating video with models (LLM/VLM-as-judge)

- **VideoScore (EMNLP 2024)**: MLLM evaluator fine-tuned on human ratings (VideoFeedback); Spearman 77.1
  with humans on its test split; general MLLMs (GPT-4o, Gemini 1.5) agreed poorly with humans in their
  experiments (search summary; <https://arxiv.org/abs/2406.15252>). **VideoScore2** adds reasoning before
  scoring (<https://arxiv.org/abs/2509.22799>).
- **VBench-2.0 (2025)**: intrinsic faithfulness across Human Fidelity, Controllability, Creativity,
  Physics, Commonsense (18 capabilities), VLM/LLM judges plus specialist detectors, human-aligned
  (<https://arxiv.org/abs/2503.21755>).
- **Judging LLM-as-a-Judge (Zheng et al., NeurIPS 2023)**: strong LLM judges agree with humans at about
  the rate humans agree with each other on MT-Bench, with position, verbosity and self-enhancement
  biases (<https://arxiv.org/abs/2306.05685>).
- **Consequence.** Generic video-quality judges score motion and aesthetics, not "is 860 the right
  number and is it sourced". Our factual-error metric is therefore counted by a human against the
  ledger (blind to system), with an LLM judge as a secondary, calibrated measure. Our own fresh-context
  reviewer agents (`skills/*/references/review*.md`) are LLM judges and inherit these biases; the
  evaluation must report their agreement with the human count, not assume it.

## 7. Agent harness and context engineering (course-relevant)

- **Agent Skills (Anthropic, 2025)**: skills are folders loaded by progressive disclosure: only name and
  description sit in context until the task needs the body
  (<https://www.anthropic.com/engineering/equipping-agents-for-the-real-world-with-agent-skills>).
  Our harness is a direct application: 31 skills, a stage-to-skill table in `CLAUDE.md`, and hooks
  (`.claude/hooks/goal-hook.mjs`, `marketing-hook.mjs`) that inject each skill's short "compass" at session
  start, compaction and into every subagent, plus PostToolUse scanners.
- **Effective context engineering for AI agents (Anthropic, 2025)**: context is a finite resource whose
  recall degrades as it grows ("context rot"); curate the smallest high-signal set
  (<https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents>, 2025-09-29:
  "Context, therefore, must be treated as a finite resource with diminishing marginal returns.").
- **ACE, Agentic Context Engineering (Zhang et al., ICLR 2026)**: contexts as evolving playbooks via
  generation, reflection and curation; +10.6% on agent benchmarks and +8.6% on finance over strong
  baselines, about 86.9% lower adaptation latency (abstract/v1 excerpt; <https://arxiv.org/abs/2510.04618>).
  Closest academic analogue to our `channels/why-arcade/learnings.md` + decision-log loop (private studio repository, not included), which
  turns review findings into rules for the next film.
- **HyperFrames skills** (§3) show the vendor version of the same idea: skills that teach a coding agent
  a render loop. The difference to measure is what our extra layers (ledger gate, beat sheet on music,
  muted-viewing checks, scanners, fresh reviewers) buy over that loop. That is the ablation in the
  evaluation plan: run our harness with skills/hooks/scanners removed, leaving the renderer.

---

## 8. Summary table (how each class does on P1-P5, before our measurements)

Entries are expectations from the sources above; "not measured" cells were never run.

| Class (representative) | P1 sourced number, correct text | P2 edit one beat | P3 identical re-render | P4 muted | P5 cost / 60 s |
|---|---|---|---|---|---|
| Text-to-video (Veo 3.1 via Flow) | No source step; garbled text reported (AVGen-Bench) | Regenerate a clip | Seed on Vertex only; models withdrawn (Sora 2 API, Veo 3.1 preview) | Depends on drawn text | about $24 raw at $0.40/s (Runway API rate x 60), plus retries (not measured) |
| Faceless generator (InVideo AI) | LLM script, no ledger (not measured) | Text-command scene edit (not measured) | No | Subtitles | Plan price / minutes (not measured) |
| Coding agent + HyperFrames | Whatever the agent researches (not measured) | Yes (code) | Yes (claimed by vendor; not measured) | Depends on agent | Agent tokens (not measured) |
| Code2Video / TheoremExplainAgent | Theorem or lecture content, no external source | Yes (code) | Yes in principle (Manim) | Lecture text | API tokens; not 60 s vertical |
| Frontier model directly (chat) | not measured | not measured | not measured | not measured | Subscription |
| Showtime (ours) | Ledger gate; vector text | Yes (beat ids in `short.js`) | Pixel hashes match for 5 films' seeded frames (main vs worker thread); full-file hash not compared | Designed for it; no muted viewer test | $0.45 plus a flat plan (`cost-estimates.md`) |

---

## 9. What the comparison did and did not test

I did not run any of the alternatives above. The only measured comparison is the 90-run experiment in `eval/`,
which compares Showtime's setup with plain Claude on the same model. The testable gaps that this survey suggests
were:

1. **Factual accuracy:** wrong, unsourced or illegible numbers per video, counted blind against a ledger. The
   90-run experiment tests a version of this against plain Claude (no measurable difference; see the blog).
2. **Edit cost and reproducibility:** changing one beat of a film means one edit to `short.js` and leaves every
   other frame identical. The determinism check (Node main thread against a worker, 125 frames) supports the
   second half; minutes per edit were not measured.
3. **Muted comprehension per dollar:** not tested; it needs viewers.

Limits of this survey: it compares published prices and vendor claims, an existing tool may already cover the
workflow (§2), HyperFrames is architecturally close (§3), and two of the named models (Sora 2 API, Veo 3.1
preview) disappeared in autumn 2026, so some entries describe products I could not run.
