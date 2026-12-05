# Attention review

The review runs at three gates (script, animatic, final screening) plus one
post-publish read of the retention curve. Run it as a subagent in a fresh context,
like the review panel ([review-panel.md](../../pixel-film/references/review-panel.md)).
To stay within the owner's cap of about 5 agents, give this prompt to the
screening director's subagent instead of starting a new one. It doesn't need to
be a separate agent.

Give the reviewer only what is listed for each gate: never your outline, notes or
intentions. The reviewer judges what a viewer would experience, not what you meant.

## Prompt: script gate

Inputs: the spoken script (`lint_script.py <script> --spoken`), the top title and
thumbnail text, and `narration/attention.md` from `attention_map.py --write`.

> You are an ordinary YouTube viewer who clicked this title on a TV in the evening, phone
> in hand. Read the narration as if hearing it once, at speaking pace.
> 1. **Every 15 s**, write the question you are wondering right now. Write NONE if you
>    aren't wondering anything, and REACH FOR PHONE where you would.
> 2. **The promise:** did the first 30 s show what the title promised? At what second
>    did you know what the film is about, and what question it will answer?
> 3. **Loops:** list every question the film made you want answered, with where it opened
>    and where it closed. Flag any that never closed, and any stretch with more than 3
>    open at once.
> 4. **Load:** list every moment you had to hold more than three new things at once, and
>    every name you heard before knowing what it was.
> 5. **Peak and end:** which moment was the best, and when? How did the ending make you
>    feel? Did any line signal the end early?
> 6. **The map:** for each flag in attention.md, say whether you felt it (real) or not
>    (false alarm), and why.
> 7. **Verdict:** the three changes that would most improve your retention, in order.

## Prompt: animatic and final screening

Inputs: the animatic or final MP4 (or the keyframe contact sheet plus timing),
`narration/attention.md` and the title and thumbnail. If you can only see frames,
read `out/animatic/beats.md`.

> Watch as a viewer who looks away from the screen for about half of the film and comes back.
> 1. **One place to look:** for each beat's frame, say where your eye goes in the first
>    half-second. Is it the thing the narration names? Flag every frame with two or more
>    competing focal points (faces, labels, bright motion).
> 2. **Change rhythm:** flag any stretch over 6 s (over 4 s in the hook) where nothing in
>    the world changes, and any cut that adds a new place, hero and number at once.
> 3. **Readable holds:** flag any number or label that leaves the screen before you could
>    read it twice.
> 4. **Sound (final only):** is the voice always effortless to hear? Do key changes have a
>    sync sound? Do any stingers repeat until they stop working? Is the music loud under a
>    hard sentence?
> 5. **The half-watcher:** close your eyes for a minute in the middle and listen. Could you
>    follow from the narration alone? When you look back, does a sound cue pull you back
>    in at the reveal?
> 6. **First 30 s and last 30 s:** does frame 1 keep the thumbnail's promise? Does the film
>    end on its payoff image?
> 7. **Verdict:** PASS, or the blocking problems with timestamps and fixes.

**Blocking at a gate:**
- a DRY or HOLD stretch the reviewer confirms;
- a frame with no single place to look at a key beat;
- a broken promise in the first 30 s;
- a loop opened and never closed;
- a voice that is hard to hear.

## After publishing: reading the retention curve

Read the curve after 7 days, against YouTube's *typical retention*: the channel's last
10 videos of similar length [O 2025 V04✓]. Length alone explains over 58% of the
spread in percentage watched [D 2018 V23✓], so never compare the curve to an absolute
target. Read four things in this order: the intro (share left at 30 s), dips, spikes,
then the whole curve against typical. Overlay it on `narration/attention.md` and
`shots.md`, and write the result in [../learnings.md](../learnings.md).

| Curve shape | Likely cause | Fix |
|---|---|---|
| Cliff in the first 5-10 s, worse than typical | The title or thumbnail's promise isn't on screen; slow opening shot; wrong audience clicked | Open on the promised image in frame 1; cut any preamble; check traffic source for a mismatch |
| Heavy bleed through 0-30 s, intro under typical | Context before the question | Ask the question in sentence 1 and show the hero by second 3-5; move background after the hook |
| Holds to 30 s, then a step drop at 30-60 s | The hook was a trailer that didn't start the story, or a lecture block followed | Turn the hook straight into the first scene of action; keep one question open |
| Sharp single dip mid-film | A recap, tangent, slow transition or static stretch | Cut or compress it; replace static holds with action |
| Dip that recovers within seconds | Viewers skipping a predictable segment | Trim it or turn it into a reveal |
| Spike just before a cut | Information left the screen too fast (23% of rewatch spikes [V02✓]) | Hold the frame longer, or restate it in the narration |
| Spike on a line with no visual change | A key idea or joke being replayed | Fine if delightful; if confusing, add a picture |
| Smooth decline steeper than typical, no features | Flat pacing: no re-hooks, flat voice | A question or reveal every 60-90 s; vary shot length; more vocal energy |
| Strong first half, slide after the midpoint | The title question was answered too early | Open a bigger second question before answering the first |
| Drop 20-40 s before the end | The narration signalled the end, or a long outro | End on the payoff; keep the end screen to the last 5-10 s over moving picture |
| Bump at the very end | Viewers jumping to the answer | Add the twist or the "so what" after the answer |
| Good retention, low views | Not an attention problem | Packaging: see the `virality-youtube` skill |
| Fine on mobile, weak on TV | Small text, facts only on screen, quiet audio | Bigger labels; narration carries every fact; sound cues on reveals |
