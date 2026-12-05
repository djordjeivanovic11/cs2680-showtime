# Research basis and design choices

Checked 2026-11-07; rows added 2026-11-08 were opened that day. These studies concern instructional animations and narrated lessons, not the project's pixel films or YouTube retention. They support the kind of defect this skill looks for; the project's exact frame, hold and cut numbers are editorial/engineering choices in `CLAUDE.md` and existing skills. Observe actual audience retention and owner feedback before treating those numbers as channel evidence.

| Finding | Primary source | What this skill takes from it |
|---|---|---|
| Coordinating corresponding words and animation improves learning across the experiments reviewed; separated streams require more memory to connect. | [Mayer, *Temporal Contiguity Principle* (2001)](https://www.cambridge.org/core/books/multimedia-learning/temporal-contiguity-principle/2B975B185589B381663F342F0363515F) | Inspect the encoded voice and visual event together at the clause, not only a script beside a contact sheet. |
| Coherence, signaling, redundancy and temporal contiguity each have experimental support in multimedia instruction. | [Mayer and Fiorella, *Principles for Reducing Extraneous Processing* (2014)](https://www.cambridge.org/core/books/abs/cambridge-handbook-of-multimedia-learning/principles-for-reducing-extraneous-processing-in-multimedia-learning-coherence-signaling-redundancy-spatial-contiguity-and-temporal-contiguity-principles/CD5B7AE1279A9AB81F8EEBB53DBEC86E) | Remove competing details, cue the relevant object, and avoid repeating spoken sentences as visible text. These are candidate repairs, then re-screen. |
| In a controlled narrated slideshow experiment, key points appearing sequentially with corresponding narration outperformed whole-slide and voice-first versions for post-test performance/efficiency. | [Study abstract, *A new application of the temporal contiguity effect* (2022)](https://pubmed.ncbi.nlm.nih.gov/35125846/) | Prefer building a complex explanation as the words reach its parts; do not infer that any fixed offset guarantees comprehension. |
| Visual cues can guide selection, but looking at a location does not by itself prove conceptual understanding. | [de Koning et al., *Towards a Framework for Attention Cueing in Instructional Animations* (2009)](https://doi.org/10.1007/s10648-009-9098-7) | Pair focal-point inspection with an independent teach-back of the mechanism. |
| Cuts that break the action are perceived as event boundaries far more than cuts that break only place or time. In one commercial narrative film (41 viewers segmenting; 24 in a scanner), discontinuities in action had the biggest effect on event segmentation; space and time discontinuities had minor effects. | [Magliano and Zacks, *The Impact of Continuity Editing in Narrative Film on Event Segmentation*, Cognitive Science 35(8), 2011](https://pmc.ncbi.nlm.nih.gov/articles/PMC3208769) (abstract and method opened) | Change the picture where the idea or action changes, not on a verb in the middle of one. This is evidence about one live-action film, not pixel explainers. |
| Closer is not always better for labels: in two experiments (N = 98 and N = 85) medium proximity of text to its picture gave the best transfer, and in the second the best retention. The paper also restates the earlier meta-analytic split-attention effect (d = 0.85, 95% CI 0.68-1.02) and that it shrinks for low-complexity material (d = 0.28, n.s.), as secondary reporting of an earlier meta-analysis I did not open. | [Beege et al., *Spatial Continuity Effect vs. Spatial Contiguity Failure*, Frontiers in Education 4, 2019](https://www.frontiersin.org/journals/education/articles/10.3389/feduc.2019.00086/full) (opened; temporal contiguity not discussed) | Judge a label by whether the viewer can connect it to its object while the word is spoken, not by a fixed pixel distance. A label that touches the object but sits under a mover or a persistent card still fails. |

**Not verified, and so not relied on.** Walter Murch's six criteria for a cut (emotion, story, rhythm, eye-trace,
two-dimensional plane, three-dimensional space, from *In the Blink of an Eye*, 1995): I could not open the book,
and secondary pages disagree on whether it gives percentage weights, so none are used. The skill uses the
ordering idea as a practitioner heuristic only: when two properties of a cut conflict, protect what the viewer
should feel and understand before continuity of screen geometry. The signaling meta-analyses (Schneider et al.
2018; Alpizar et al. 2020) and Ginns (2006) were found only through search summaries and publisher pages that
would not open, so their effect sizes are not quoted. Audiovisual-asynchrony tolerance studies (e.g. Vatakis and
Spence 2006) are cited by the `teaching` skill; the abstract did not open this session, so the 4-frame voice-lead
limit stays a production heuristic.

Local evidence: [voice-and-picture.md](../../teaching/references/research/voice-and-picture.md) separates measured
audiovisual windows from the studio's timing choices; [explanation-review.md](../../teaching/references/explanation-review.md)
records failures such as unspoken claims, captioning the image, dumped diagrams and voice-ahead objects. Those are
diagnostic priors, not a verdict on the current encoded artifact. Channel audits live in
`channels/<id>/audits/`; read the current channel's before screening.

This skill's first-view pass, timestamped repair table and re-screening rule are production methods inferred from these sources and the repo's observed failure modes. No cited study establishes that an AI reviewer perceives like the channel audience, that a 2-frame sync tolerance guarantees understanding, or that static frame samples substitute for audiovisual playback.
