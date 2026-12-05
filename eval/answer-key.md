# Answer key for the baseline task set (graders only)

Keys for the baseline set T1-T6 (films that already existed). The keys for the held-out questions H01-H06 are not published; their SHA-256 commitments are in heldout-questions.md.

Do not show this file to any system under test. It lists, for each task, the claims a correct film may
make and the traps the ledger found. Every line points to the row in the film's `research/ledger.md`
(the ground truth; numbers below are copied from those rows, not new). A grader counts an on-screen or
spoken claim as a **factual error** if it contradicts a row here or in the ledger, states a disputed
figure as settled, or gives a number with no source the grader can find in 2 minutes (then mark
`unsourced`, not `wrong`).

## T1 cat-pupils: "why are cat pupils slits?"
Ledger (private studio repository, not included): `films/why-arcade/cat-pupils/research/ledger.md` (Banks et al., Science Advances 1(7):e1500391, 2015).
- Key number: a domestic cat's pupil changes **area 135-fold** (L1). Human about 15-fold (L2); ratio about 9 (L3).
- Traps: it is **area**, not diameter (ledger notes); "can change", not "always"; slits do not "see better in the dark" (ledger, not used); the distance-judging role is the paper's model ("researchers think", L7); tall cats (lions, tigers) have round pupils (L8-L9).

## T2 giraffe-blood: "how does a giraffe pump blood uphill?"
Ledger (private studio repository, not included): `films/why-arcade/giraffe-blood/research/ledger.md` (Seymour and Snelling, J Exp Biol 228, 2025).
- Key number: **200-250 mmHg mean arterial pressure at heart level**, more than twice most mammals (row 1); head over 2 m above the heart (row 2); +77 mmHg per metre of height (row 3).
- Traps: the paper reports **mean** pressure, not systolic (ledger header: "the film says 'average pressure' and never 'systolic'"); left ventricle about 16% of resting energy vs 9% (row 6).

## T3 greenland-shark: "how is this shark 400 years old?"
Ledger (private studio repository, not included): `films/why-arcade/greenland-shark/research/ledger.md` (Nielsen et al., Science 353:702-704, 2016).
- Key number: the largest shark (502 cm) is **392 +- 120 years old** (L2); species life span at least 272 years (L4); maturity at least 156 +- 22 years (L5).
- Traps: "400" is a rounding of an uncertain estimate; the +-120 is a 95.4% range (L3, secondary); method is eye-lens radiocarbon (L1, L6), not growth rings (L7).

## T4 eel-volts: "how does an eel make 860 volts?"
Ledger (private studio repository, not included): `films/why-arcade/eel-volts/research/ledger.md` (de Santana et al., Nature Communications 2019).
- Key number: **860 V** from one *Electrophorus voltai* specimen, measured **out of water** snout to tail (row 1).
- Traps: one specimen, not "every eel"; the previous figure was 650 V; voltage is not power ("hits harder" is wrong, the pulse lasts about 1 ms); each electrocyte about 0.15 V (medium confidence); US outlet 120 V, most of the world 220-240 V.

## T5 card-shuffle: "why is every card shuffle new?"
Ledger (private studio repository, not included): `films/why-arcade/card-shuffle/research/ledger.md` (our arithmetic; Bayer and Diaconis, Ann. Appl. Probab. 2(2), 1992).
- Key number: **52! = about 8.07 x 10^67** orders (row 1); about **7 riffle shuffles** to mix a deck (row 5, Table 1).
- Traps: "never" vs "probably never" (row 11: a repeat is astronomically unlikely, not impossible); only after a good shuffle (row 12: one riffle leaves at most about 4.5 x 10^15 orders); 52! has 68 digits.

## T6 emu-war: "did australia lose a war to emus?"
Ledger (private studio repository, not included): `films/why-arcade/emu-war/research/ledger.md` (1932 newspapers on Trove, Hansard, Sunday Herald 1953).
- Key number: the army's report **claimed 986** emus killed: a claim, disputed, read only in secondary sources (ledger section "The number"); "about 20,000 emus" is an estimate, secondary only.
- Traps: stating "986 emus were killed" as fact = error; "20,000" without "about/estimate" = error; Green's line "the emus have won every round so far" (L3) is a real quote, any other invented quote = error; the 1953 plan was a 135-mile fence (L7).
