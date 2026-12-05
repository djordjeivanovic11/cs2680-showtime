# Ledger: why does a boomerang come back? (eval-h03)

Every claim the film makes, on screen or spoken, with its primary source. Grades: SAFE (read verbatim in the source),
OURS (our arithmetic from SAFE inputs, labelled "our sum" on screen), CHECK (true in the source as read, with a caveat
to clear before lock). Read 2026-12-04. A video is never a source.

## Sources

- **S1** Yang Liu, Colin Jones, Aude Billard (EPFL), "Robotic Boomerang Throwing via Model-Based Release Design",
  arXiv:2610.10472v1 [cs.RO], 7 Oct 2026. https://arxiv.org/html/2610.10472 (HTML read; Sec. III-A, Sec. IV-A, IV-C, Table I).
- **S2** Sahra Talamo, Nicole Casaccia, Michael P. Richards et al., "Boomerang and bones: Refining the chronology of the
  Early Upper Paleolithic at Obłazowa Cave, Poland", PLoS One 20(6): e0324911, 25 June 2025 (correction 21(3): e0344302,
  4 Mar 2026). https://journals.plos.org/plosone/article?id=10.1371/journal.pone.0324911 (abstract and introduction read verbatim).
- **S3** Australian Museum, "The returning boomerang: how it flies".
  https://australian.museum/learn/cultures/first-nations-collections/boomerangs/the-returning-boomerang-how-it-flies/
- **S4** Australian Museum, "The search for the hunting boomerang".
  https://australian.museum/learn/cultures/first-nations-collections/boomerangs/the-search-for-the-hunting-boomerang/
- **S5** Lift grows with the square of airspeed: NASA Glenn Research Center, "The Lift Equation",
  https://www.grc.nasa.gov/www/k-12/airplane/lifteq.html (standard; used only in the ledger's reasoning, never as an on-screen figure).

## Claims

| ID | Claim (film words) | Beat | Source and quote | Grade |
|---|---|---|---|---|
| L1 | A robot arm throws a returning boomerang (EPFL, Lausanne) | b1 | S1 title and header: authors at EPFL; Sec. IV-C item 3: the returning throw "released at ω0 = 51 rad/s". EPFL is in Lausanne, Switzerland (epfl.ch). | SAFE |
| L2 | The boomerang weighs 6 grams, palm-sized (85 mm radius) | b1 (say), scenes | S1 Table I, nominal boomerang: thickness 0.6 mm, radius 85.00 mm, mass 6.000 g. (Sec. III-A also mentions "44-50 g" for "lightweight boomerangs considered here", which conflicts with Table I; Table I is the boomerang that was flown. CHECK before lock.) | CHECK |
| L3 | It is back on the ground near the arm in 1.85 s, four throws in a row | b2, b3 | S1 Sec. IV-C item 3: 1.9 s of free flight to touchdown; four repeats, "the flight time is 1.85±0.04s". On screen: "1.85 s. four times." Spoken: "under two seconds". | SAFE |
| L4 | One of Europe's oldest boomerangs is carved from mammoth tusk, about 40,000 years old, from a cave in Poland | b4 | S2 abstract: "a complete mammoth tusk boomerang from Layer VIII of Obłazowa Cave"; "The mammoth-ivory boomerang, calibrated to 42,290−39,280 cal BP with a 95.4% probability". "40,000" on screen is a round figure inside that range. Never "the world's oldest". | SAFE |
| L5 | That one doesn't come back: in test flights it flies, and stays gone | b5 | S2 introduction: "experimental work has demonstrated its capability to fly as a non-returning boomerang". | SAFE |
| L6 | Not every boomerang is built to return | b5, b6 | S2 (L5); S4: the Central Australian type "can be both hand-held and thrown, but cannot return". We never say "most". | SAFE |
| L7 | It's thrown on its edge, nearly upright | b7 | S3: "Typically the boomerang is thrown almost vertically with its arms pointing out forwards". | SAFE |
| L8 | Each arm is a small wing | b6 | S3 describes the pressure difference over each arm (the "pulling and pushing force"); S1 Sec. III-A models the arms as blades producing lift. | SAFE |
| L9 | The top arm's speed is the throw plus the spin; the bottom arm's is the throw minus the spin | b8 | S3: "The upper arm of the boomerang moves faster because its speed consists of forward motion plus the speed of rotation." S1 Sec. III-A: "The advancing blade also experiences a higher airspeed than the retreating blade". The "minus" is the same geometry on the other side. | SAFE |
| L10 | **THE NUMBER: the top arm moves about 6.7 times faster through the air than the bottom arm (fastest hand throw)** | b11 | Inputs, S1: fastest human throw 5.95 m/s with spin 51.9 rad/s (Sec. IV-C Discussion; nine hand-thrown flights, V0 in [5.1, 6.1] m/s, ω0 in [37.4, 51.9] rad/s, Sec. IV-A); radius 85 mm (Table I). Our sum: spin speed at 85 mm = 51.9 × 0.085 = 4.41 m/s; top 5.95 + 4.41 = 10.36 m/s; bottom 5.95 − 4.41 = 1.54 m/s; 10.36 / 1.54 = 6.73, shown as "6.7×". Caveats to clear before lock: (a) S1 calls R the "effective radius" (the model's blade radius), not stated as the tip; (b) the ratio holds at 85 mm out, not along the whole arm; (c) it depends on the throw: the robot's fastest throw (9.74 m/s, 53.3 rad/s) gives about 2.7×, so the plate's source cue names the hand throw. On screen: "fastest hand throw · epfl 2026 · our sum". | OURS + CHECK |
| L11 | Faster air means more lift, so the top arm pushes harder and tries to tip it over | b13 | S1 Sec. III-A: the higher airspeed of the advancing blade produces "an aerodynamic rolling moment". S3: "The difference in pressure exerts a more powerful pulling and pushing force on the upper arm." S5: lift grows with airspeed squared (reasoning only). | SAFE |
| L12 | Because it spins, the push to tip it becomes a turn (gyroscopic precession) | b14, b15 | S1 Sec. III-A: "this moment causes gyroscopic precession"; lift acting sideways "bend[s] the flight path". | SAFE |
| L13 | The paper names it in its third section | b15 (say) | S1 Sec. III-A, as above. | SAFE |
| L14 | The steering never stops, so the path curves all the way round (a right-handed throw curves left) | b16 | S3: "So the boomerang is continually turning left, with its faster rotating arm staying on the outer side of its circular flight path." | SAFE |
| L15 | Near the end it lies flat and the same push holds it up | b17 | S3: "Just a slight upwards tilt ... is enough to make the boomerang 'lie down'"; once flat, "the strong pulling and pushing forces change from dragging the boomerang left and begin lifting it upwards." | SAFE |
| L16 | Annika's throws land in hedges | b3, b18 | Her confession, a joke about herself; no fact claimed. | n/a |

## Not used (cut or unverified)

- "World's oldest boomerang" (S2 coverage says one of Europe's oldest; we say "ice age" and the age only).
- The 72 cm length of the Obłazowa boomerang (not read verbatim).
- Hess 1968 (Scientific American 219(5):124-136) and Hunt's radius-independent-of-throw result: not read in full; kept out of the film.
- Flight-circle radius: S1 gives only a 1.22 m curvature radius over the first 2 m (nominal); not a circle size, so not used.
- Typical flight "about eight seconds", peak "up to 15 metres" (S3): true for full-size boomerangs, unused (our hero is the 6 g one).
