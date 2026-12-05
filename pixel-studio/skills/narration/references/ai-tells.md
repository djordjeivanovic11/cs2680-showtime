# AI tells: what to avoid and what to write instead

**The master catalogue is now the human-voice skill's
[tells.md](../../human-voice/references/tells.md)**: every AI tendency in
writing, narration and explaining, including the rhythm and structure habits
our audit found (fragment runs, self-answered questions, naming stamps,
two-beat closers, disguised "not X, Y"), with `tells.py` to find them. This
file keeps the lexical and teaching tables that `lint_script.py` enforces.
Don't paste either list into a writer's prompt, because naming a phrase primes
it. Writers draft from the positive rules in `skills/human-voice/SKILL.md`.

`scripts/lint_script.py` flags most of these. **Look for clusters.** A single
hit can be fine, but three in one paragraph means it should be rewritten.
Sources are in [research.md](research.md) §7.

| Avoid | Why | Write instead |
|---|---|---|
| delve, underscore, showcase, intricate, tapestry, testament, pivotal, crucial, landscape, foster, realm, multifaceted, palpable, meticulous, nuanced, robust, seamless, leverage, harness, paradigm, embark, beacon, myriad, plethora, bustling, vibrant, navigate | These words are measured as overused by LLMs (Kobak; Juzek & Ward; Reinhart) | The plain word ("look at," "shows," "important"). Better still, say *what specifically* matters. |
| "It's not X, it's Y" / "not just X, but Y" | The most persistent AI tic | Say Y directly. If X really is a common belief, tell it once per act as a story: what people expect, then the fact that breaks it ("Most people would bet on the faster chip, and the chip sits idle most of the time"). |
| Reflexive triplets ("fast, cheap, and reliable") | Groups of three as a habit, not a choice | Keep the one or two items that matter, each with a concrete detail. |
| "…, highlighting/underscoring/reflecting the importance of…" | Participial tails appear at 2–5× the human rate | Delete the tail, or make it a sentence with a real claim: "That mattered because…" |
| Em dashes, semicolons, colons, parentheses | The narrator can't perform them, and they are AI tells | A clause joined with "which", "because" or "so", or a second full sentence. Never a fragment. |
| "In a world where…," "Since the dawn of time…," "Imagine a world…" | Generic openers with no context | A specific scene, object or question. |
| "changed history forever," "pivotal moment," "seismic shift," "stands as a testament" | Inflated significance | The specific consequence, with a number or an example. |
| breathtaking, stunning, remarkable, groundbreaking, unprecedented, revolutionary | Unearned superlatives that sound promotional | A measurable detail: how fast, how big, compared to what. |
| "Experts say," "many believe," "some argue" | Vague attribution | Name who it is (role, name, year), or drop the claim. |
| "It's important to note," "It's worth mentioning," "Interestingly" | Editorial filler | Just say it. |
| Moreover, Furthermore, Additionally | Written connectors | And, But, So, Then. |
| "In summary," "Overall," "In conclusion," a recap at the end of every paragraph | Compulsive summaries | One plain landing sentence per explanation unit, and the act's point at each act break, as the answer to its question. Never a recap after every beat, and never the "In summary" words. |
| "from tiny villages to vast empires" | False ranges | One specific example. |
| Swapping synonyms for the same thing | Elegant variation confuses listeners | Repeat the word. |
| "the implementation of," "the utilization of" | Nominalizations | Subject plus verb: "they built," "we use". |
| Names, acronyms or terms with no introduction | Curse of knowledge | Role → name, with an on-screen label. |
| "may potentially," "arguably," "it could be said" | Stacked hedges | One honest qualifier, only where the uncertainty is real. |
| "Let's dive in," "Buckle up," "Here's the kicker," "The answer? …" | False enthusiasm | Get to the point. Let the content create the pull. |
| "a delicate dance," "a symphony of," "nature's masterpiece" | Personified abstraction with nothing concrete to picture | The actual physical action. |
| "Only time will tell," "the future is bright" | Platitude endings | A specific consequence or an open question tied to the topic. |
| "And then" between beats | A list instead of a story | BUT or THEREFORE, or cut the beat. |
| "5 key factors…" listicle structure | AI formatting habit | A causal story, or the S6 puzzle list from hooks-and-structures.md. |

## Teaching tells

From the audit of a channel's first four films (2026-11-07; see `channels/<id>/audits/teaching.md`). The fixes are in
the `teaching` skill (`skills/teaching/SKILL.md`), with before/after examples in its
`references/examples.md`.

| Avoid | Why | Write instead |
|---|---|---|
| "Hold on to that," "Hold that thought/guess," "Remember this, it matters later," "Keep that clue," "Keep that in mind," "It comes back later," "More on that later," "We'll get to that," a COMES BACK LATER prop | IOUs. The viewer carries a label with no meaning, and when it returns minutes later it's gone. Unfinished things are not remembered better | Pay now. Explain it here, or ask an open question the next scene starts answering. "Remember…" is fine only for something already explained. |
| "Picture X as a Y. Engineers call it Z." and nothing more | Metaphor without landing: the term lives inside the comparison, and nobody can say what it does | Within two beats, one literal sentence with none of the metaphor's nouns: what is multiplied, compared, copied, stored or sent. Then say where the metaphor breaks. |
| "How fast it pours is its bandwidth," "a label for what might match" | A definition made of metaphor words | "Bandwidth is how many bytes memory can send to the calculators each second." |
| "processes," "handles," "deals with," "reshapes its numbers," "runs it through its numbers," "pulls from" | Vague verbs where the mechanism should be | Name the operation. If you can't, research more. |
| The same point twice or three times in a few beats, in the same form | Hollow repetition. Echoes feel helpful and teach less | One statement, one rephrase from a new angle (a number, a consequence, a contrast), one section summary. |
| A visual note full of elements the narration never names; "as you can see"; a finished diagram revealed at once; an unread chart | Unguided visuals. Viewers look at what's named and learn less of the rest | Name each thing as it appears, one new element per clause; cut what the voice doesn't reach; read the axes aloud. |
| Re-teaching a concept an earlier film taught, or a new picture for it | Bores returning viewers, and throws away the channel's picture | The knowledge map's one-liner and picture, naming the film. |
| An earlier film's word reused with a new meaning, unflagged ("batch", "router") | Prior knowledge interferes | A contrast clause in the same breath. |
| "Look back. Reshape." | Fragments that drop the because | Short sentences that keep the reason: "so", "because", "which means". |
| "basically", "sort of", "kind of", "pretty much", "stuff", "and so on" | Vagueness terms. In ten classroom experiments they lowered achievement; the listener hears a speaker who doesn't command the point (teaching law 19) | The number, the exact claim or the named thing. The linter warns. |
| "obviously", "clearly", "of course", "as you know", "not necessarily", "not quite" | Bluffing and negated intensifiers: they skip a step or hide a condition | Say the step, or the condition ("only past 4,000 tokens"). |
| "Now we see a grid of squares, and each square lights up" | Narrating the pixels. The viewer can see it, and the sentence is lost to the because | Point in a few words ("each word gets a square"), then say why it matters. |
| One example for a key idea, or "for example X, and also Y" where X and Y look alike | One case teaches its look, not its structure | Two cases on different surfaces, and say what they share: "Same… but…" (teaching skill, the example ladder). |
| Every next step spelled out, with nothing left for the viewer | Over-explaining. Telling also narrows what the viewer looks for | Once per section, ask the step the viewer can take, pause, then answer with the reason. |
