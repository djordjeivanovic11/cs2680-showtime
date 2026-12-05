# Operating loop

Use this for a whole film, a queue, an overnight run, or a weekly channel cycle.

## 1. Resume from reality

Start with the current checkout and actual artifacts. Record:

- HEAD and working-tree changes;
- active channel and films;
- latest source, timing, audio, preview and master for each film;
- last independent review and unresolved MUSTs;
- paid or external dependencies;
- the earliest unpassed gate.

Historical reports are evidence about their recorded revision. Verify a finding against current
source or frames before repairing it again.
Use [run-state.md](run-state.md) for the canonical per-film state and downgrade any status whose
artifact identity or gate evidence no longer matches the checkout.

## 2. Choose the next unit of work

Prioritize in this order:

1. a failed upstream gate that makes downstream work wasteful;
2. a nearly finished film with a safe, bounded repair;
3. a channel promise owed by the next film;
4. measured learning that the next film can test;
5. new production.

Keep one authoring lane per film. Parallel work is useful across independent research, rendering
and fresh review. It is harmful when agents edit the same script, shared channel memory, or scene
group without a single integrator.

Prefer finishing an upstream gate over opening another half-built film. Set an explicit time,
compute and disk ceiling for an overnight run; use the remaining budget only for independent safe
lanes that can leave a coherent checkpoint.

## 3. Stage contract

Every stage handoff contains:

- inputs and their revisions;
- output artifact;
- checks run and actual results;
- reviewer identity and whether they were fresh to the work;
- downstream artifacts now stale;
- remaining uncertainty;
- next safe action.

The receiving stage reads the artifact and evidence. It does not infer a pass from the author's
confidence.

## 4. Film route

### Commission

Load `field-study`, `virality`, the platform skill, `thumbnail`, `continuity`, `attention`,
`teaching`, `human-voice`, and `editorial-director`. Produce an honest package question, audience
model, spine, research plan, course position and autonomy check. Run the field study's topic scan
after the first package and before research: our blank-page draft first, then 5-8 existing videos,
ending in `research/field.md`'s decision note. Its angle, misconceptions and "avoid" list feed the
editorial contract and the teaching plan. One agent can run the scan as an independent lane while
another drafts the ledger plan; the integrator reads the decision note, not the raw transcripts.

### Research and story

Build the claim ledger first; a fact first met in a studied video enters only with its own primary
source. The editorial director decides the causal story from the material. Then use `narration`
with `human-voice`, `teaching`, `attention`, `continuity` and `virality`. Run the script panel from
viewer-facing inputs, plus `overlap.py` and the field-study resemblance review. Repair the
earliest broken joint.

### Visual system

Load `pixel-film`, `continuity`, `attention`, `teaching` and `world-builder`. Turn the script's
two-column voice-picture plan into the world and shots. Each shot has one necessary action and one
place to look. Run the shot-list gate before scene construction.

### Scratch animatic

Use labelled estimated timing or a free scratch voice. Screen the complete artifact with
`audiovisual-director`; include the child, teacher, ear, attention and continuity lenses through
the existing review-panel folding rules. Repair the script or shot plan before detailed polish.

### Performance and sound

Use `voice-performance` to direct and approve an audition, pronunciation plan and final delivery.
Use `voiceover` for authorized generation and timing; then `score-and-sfx`. A changed spoken line
invalidates timing, captions, mix and cue-dependent picture.

### Picture, master and package

Build to real timing. Run `audiovisual-director` on the encoded cut, then pixel-film QA and the
final panel. Use `thumbnail`, `virality`, `human-voice`, `continuity` and `attention` for packaging.
The title, thumbnail, first seconds and ending must make and pay the same promise.

### Release and learn

Prepare a hash-pinned manifest and owner preview. Publication uses `ops` and its approval receipt.
After release, follow the learning loop. Feed an established channel learning into the next
commission as a hypothesis or constraint, then test it again.

### Channel craft (masters study)

When a channel is set up, after every five films, or when owner feedback points at craft (pace,
rhythm, how explanations land), refresh `channels/<id>/field.md` with the field-study masters
study: the best presenters in the channel's area measured beside our latest locked scripts. Hand
its hypotheses to `human-voice`, `teaching`, `attention` and `voice-performance`; promote one into
`learnings.md` only with repeated evidence.

## 5. Overnight behavior

Before leaving an unattended task, create or verify `<film>/review/production-state.md` using
[run-state.md](run-state.md). Update it after each gate and before any long render. A requested
batch report links to each film's state rather than becoming a competing source of truth.

An overnight run should:

- use no more agents than independent lanes justify;
- checkpoint after each coherent repair;
- record commands, exit results and viewed artifacts;
- set a stop condition for retryable work and never repeat an unchanged failed command or repair;
- continue to another safe film when one is blocked;
- leave paid generation, publication, destructive actions and final owner watch as explicit next
  actions;
- end with exact current states rather than one batch-wide PASS.

