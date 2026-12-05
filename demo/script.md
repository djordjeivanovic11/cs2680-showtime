# Live demo: two minutes, offline, nothing rendered, nothing paid

The script for the CS2680 poster-session demo. The commands run on the private studio repository (not included),
at git `f236f5b5`; their real output, captured on 2026-12-03 on an Apple M2 Max, is in `fallback/terminal.txt`, so
the demo can also be read here without the studio.

The demo has one job: let a visitor see, in two minutes, that the number on screen is a typed string with a
source behind it, that one edit changes one thing, that a gate catches a planted bad line, and that no gate
catches a wrong number yet. That last part is the gap the experiment measured (the setup made no fewer wrong
numbers than plain Claude), so I show it on purpose.

---

## 1. The 30-second pitch

> I run a one-person explainer channel. To make a one-minute video about one fact, you can make it by hand
> in an editor like CapCut, or ask an AI video tool, which is fast but has no step that says where the
> number came from. Showtime is a Claude Code agent that writes text files: a source ledger, a beat sheet,
> scene code. Plain code turns them into the film, so the number is typed text and one edit changes one beat.
> It made 107 films. People watched about a third of each and almost nobody shared them. Then I tested the
> skills, hooks and checks on six new questions, 90 runs: they didn't make fewer wrong numbers than plain Claude,
> whose scripts a model judge found clearer, though it would rather watch mine.

(About 100 words, about 37 seconds aloud. Experiment: `eval/ablation/RESULTS.md`, model-graded. Sources: 107 masters, `data/summary.json:catalogue.with_mp4`;
watch share median 36% of length and median share rate 0.00% over 5 Reels, `summary.json:instagram`.)

---

## 2. Set up

1. From the studio repository root, stage the demo inputs outside `films/`:
   ```bash
   STAGE=~/cs2680-demo bash demo/prepare.sh
   ```
   It copies 112 beat sheets into `$STAGE/channel/`, plants a shared spoken line in one copy of eel-volts,
   plants a stock phrase in another, and changes the record plate from 860 to 680 in a third, then re-plans
   it. It prints the exit code of every demo command into `$STAGE/expected.txt`: original eel-volts
   `character_check` exit 0 and `tells` exit 0; planted line exit 1; planted phrase exit 1; the 680 copy passes
   `beatsheet`, `tells` and `hook_check` (exit 0 each); the copied ledger holds 0 rows with "680"; 2 lines of
   `timing.json` differ after the edit.
2. Open, in this order of windows:
   - QuickTime: `films/why-arcade/eel-volts/out/film.mp4`, muted, at 0:00. It is 70.83 s, 1080x1920, 60 fps,
     H.264 with AAC, and its `out/verify.md` reads "question on screen at 0.0 s".
   - Editor, split in two: `films/why-arcade/eel-volts/short.js` at line 23 (b10, plate `*860* volts`, source
     line "de santana et al. 2019 · measured in air") and `films/why-arcade/eel-volts/research/ledger.md` at
     line 7 (the 860 V row: de Santana et al., Nature Communications, 2019, measured out of water).
   - Terminal, font at least 20 pt, in the repo root, with `STAGE=~/cs2680-demo` exported.
   - Browser: `node toolkits/pixel-space/preview/serve.mjs films/why-arcade/eel-volts` prints a URL; open it,
     press End then Home once so the film is loaded.
   - `fallback/terminal.txt` in a spare tab.
3. Wi-Fi off. The demo is offline.

Do not run `policy_check.py` on a real film during the demo: it rewrites `<film>/review/policy-check.md`. Do not
edit anything inside `films/why-arcade/`.

---

## 3. The two minutes

| Time | Do | Say (roughly) |
|---|---|---|
| 0:00-0:15 | Play the eel film, muted, first 12 s | "This is one of my films, with the sound off. The question and the number are on screen from the first frame." |
| 0:15-0:35 | Editor: point at `short.js` line 23, then the ledger row | "Here is that number in the beat sheet. It's a typed string, not pixels. And here is its source, written before the script. Nothing in code links these two lines. A reviewer does that today." |
| 0:35-0:55 | Terminal: `diff <(python3 -m json.tool $STAGE/timing.before.json) <(python3 -m json.tool $STAGE/edit/eel-volts/audio/timing.json)` (stills only if made and checked) | "I changed 860 to 680 in a copy and re-planned it. One line of the timing plan changed: the number itself. Nothing else moved." |
| 0:55-1:15 | `python3 -I skills/human-voice/scripts/tells.py $STAGE/edit/eel-volts/short.js; echo $?` then `grep -c 680 $STAGE/edit/eel-volts/research/ledger.md` | "Does anything catch the wrong number? The scanner passes it, exit zero, and the ledger has no 680 anywhere. That's the hole. A check that compares the two is my next tool, and on new questions my skills and checks didn't make these errors rarer." |
| 1:15-1:30 | `python3 -I skills/character/scripts/character_check.py $STAGE/channel/eel-volts-planted/short.js; echo $?` | "What gates do catch: I planted a sign-off line. The scanner says it's already spoken in 11 other films and fails the script, exit one." |
| 1:30-1:48 | Browser: press Right a few times, then Home, then seek back to the same frame; reload and seek again | "Same frame index, same picture. In 10 of 10 films I checked, two Node processes drew identical frames. The browser preview agrees on 4 of the 5 films I tested. One film differs, and I haven't found why yet." |
| 1:48-2:00 | Point at the audience figure on the poster | "Five Reels measured, about a third watched, seven shares in total. Every film meets the spec; people watch a third and don't send it. That's the part I haven't solved." |

Numbers said aloud and their sources: "one line" is the diff in `fallback/terminal.txt` (`66c66`, `"w": "860"`
to `"w": "680"`); "11 other films" is the scanner's own count ("ai-cheat-test, ant-sized-you, autoresearch and
8 more", `fallback/terminal.txt`); "10 of 10 films" and "4 of the 5" are from
`data/raw/determinism/` (octopus-hearts differs on 11 of 20 frames); "seven shares" and
"five Reels" from `summary.json:instagram`.

**If there is extra time or a visitor asks for more:**
- The stock phrase: `python3 -I skills/human-voice/scripts/tells.py $STAGE/plate/eel-volts/short.js` (ERROR
  stock-phrase, exit 1).
- The real catch, not a planted one: `python3 -I skills/character/scripts/character_check.py films/why-arcade/autoresearch/short.js`
  exits 1 on the same sign-off; that film was written before the gate existed (`notes/architecture.md` §2).
- Note that the preview draws the picture without the on-screen words: they are drawn at output resolution
  by the renderer (`toolkits/pixel-space/SHORTS.md`, "Determinism and preview"). So the preview can't show the
  plate edit; only stills drawn by the renderer can.

---

## 4. Fallbacks

| What fails | Do this |
|---|---|
| The browser preview will not load | Skip it. Say the determinism line and point at the hash table in `films/why-arcade/owl-head-270/out/determinism.md` (20 frames, Node, worker and Chromium identical) |
| A command errors or hangs | Open `fallback/terminal.txt` and read the matching block. It is the real output from 2026-12-03 |
| The laptop dies or the screen will not mirror | Show a 15 s excerpt of the eel film on a phone (cut with a stream copy: `ffmpeg -ss 0 -t 15 -i films/why-arcade/eel-volts/out/film.mp4 -c copy eel-15s.mp4`, which re-muxes without re-encoding), then talk through the poster's architecture figure |
| No device at all | Give the 30-second pitch, then walk the poster: the plate traced to its ledger row in the architecture figure, then the gates panel, then "expected to lose" |

---

## 5. The eight hardest questions

**1. "Why not just use Veo, or InVideo?"**
For a viewer who never checks a number, InVideo already solves this, and I say so on the poster. Generators
draw text as pixels: a 2025 benchmark of ten text-to-video systems found most "struggle to generate legible,
consistent text", and a 2026 benchmark says Veo 3.1 still "often fail[s] to render the text perfectly
legible" (`notes/related-work.md` §5). Veo makes 4, 6 or 8 s clips, so fixing one beat means regenerating a
clip and hoping it still matches its neighbours (§1.1 there). Two practical points: the Veo 3.1 preview left
the Gemini API on 2026-10-22 and the Sora 2 API shut down on 2026-09-24 (§1.1-1.2), and 60 s at Runway's
$0.40/s Veo rate is $24 before retries (my arithmetic). InVideo sets its words as typed subtitles, so against
it the legibility point doesn't apply. What I haven't shown yet is that my scripts carry fewer wrong numbers
than theirs. I did not run that comparison.

**2. "Is it really your work if Claude wrote the code?"**
Claude wrote most of the code under my direction, and the blog's AI-use note says so. What I did:
chose the problem, set the rules the agents work under (one sourced number, drawn in code, frame as a pure
function of its index, my approval before any spend or upload), rejected work that did not meet them,
and designed this evaluation. My decision log has 66 entries (private studio repository, not included), and the rejections are in it: a
first cut thrown back for feeling like a slide deck, and a whole illustrated look rejected as "looks horrible"
and replaced. The course allows AI use with a note. The question I'm testing,
whether the skills, hooks and checks around the model change the error rate, is itself about how much of the result is the
model and how much is the system.

**3. "Where are the controlled results?"**
In the blog ("Does the setup beat a plain agent?") and `eval/ablation/RESULTS.md`. Six held-out questions,
five setups (full, no hooks, no gates, toolkit only, plain Claude in an empty folder), three runs each: 90
fresh sessions, same model, isolation-checked. A model fact-checker graded every claim blind against answer keys;
people haven't graded yet, so it is labelled model-graded. Wrong values were rare everywhere (12 in 90 scripts), so
my main test hit its floor: it can't tell the setups apart, and I don't claim a win. Counting unsupported and
overstated numbers too, plain Claude had the fewest (0.83 a script against 1.44 for the full setup, within the
noise) at a tenth of the cost, and the judge found its scripts clearer. The judge would rather watch the repo
setups' scripts (16 of 18 pairs). The hooks didn't earn their place either: without them, errors were 1.17.

**4. "If no gate checks the number, what keeps it right?"**
Today: the agent writes the source ledger before the script, the skills tell it to use only ledger numbers,
and fresh-context reviewers read both. That is instructions and review, not code, and the demo shows a wrong
number passing every scanner. My own reviewers found at least four wrong or badly sourced numbers in finished
films, among them a meter count not in the ledger and a figure carried by a news article
(`data/review_faults.csv`). So the claim is a lower error rate per script, never zero. A checker that matches every number in the beat sheet against the ledger is the next tool; it wasn't
ready for the experiment, so it wasn't tested.

**5. "HyperFrames already does this. What's new?"**
HeyGen's HyperFrames has the same architecture: agent skills writing frames that a headless browser renders
to a deterministic MP4, Apache 2.0 (`notes/related-work.md` §3). I don't claim the architecture. My bet is
the layer on top: the research ledger before the script, and the gates and reviewers. I did not run
Claude Code with HyperFrames' skills on the held-out questions. Plain Claude, which did run,
already matched my setup on wrong numbers, so I don't claim the layer on top keeps numbers right; it gives the
pipeline and the sources a person can check.

**6. "Nobody shared your films. Didn't it fail?"**
At reaching people, yes, so far. Five Reels: 8,867 accounts reached, 7 shares, 25 saves, about a third of
each film watched, against my own targets of 0.5% shares and 60% watched (`summary.json:instagram`). That is
five Reels read once, four posted within 17 minutes of each other, so it's an observation, not a verdict. The
course project is about the number being right and the edit being cheap, which is a separate question from
whether strangers send the film. I report both.

**7. "Your agent passes your scanners. Isn't that just grading itself?"**
Yes, and that's why scanner flags are never the headline. The full arm sees three scanners while it writes,
so flags are reported in two groups, the ones it saw and the ones it didn't. Numeric errors were graded
by a model with answer keys, and preference was judged by a model, both from the same family as the systems
under test and labelled that way; no person has graded yet. No scanner computes either. The overnight agent review of 85 films marked 26 "ready
for the owner" (the review agent's label for ready to ship), and the reviewer couldn't play sound (`summary.json:reviews`). That is the self-grading
problem in my own data.

**8. "Does it work anywhere but your laptop? What does a film cost?"**
Every local number is from one Apple M2 Max (`REPO.md`, "Machine and software"). The public repo lets a stranger
render one of five example films from committed source and the finished audio mix, with no API credits. I did
that from a fresh copy (rubber-ducks, 9 minutes on an M2 Max; `REPO.md`), but not on another machine. Browser parity fails for 1
film of 5 checked. On cost: voice is a median of 379 ElevenLabs credits a film (`summary.json:credits`); music
spend and Claude usage were not tracked, and drawing frames is slow, 2,063 to 6,856 ms a frame per worker on
the three logged cold renders (`summary.json:render`). I expect to be slower and more expensive per film than
one-click tools, and say so on the poster.
