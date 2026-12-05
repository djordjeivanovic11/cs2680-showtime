# Ledger: eval-h03 (why does a boomerang come back?)

Updated: 2026-12-04, at the beat sheet. Each "exact wording" line was read on the page named, on 2026-12-04. No video
was used as a source.

Grades: **A** primary (a peer-reviewable research paper with the measurements, a university's own release quoting
the researcher); **B** reputable secondary; **C** other, or our own reconstruction. SAFE = fine to show or say as
written in "Film use". Arithmetic on ledger numbers is labelled **ours**.

## Sources

- **S1** Liu, Yang; Jones, Colin; Billard, Aude. "Robotic Boomerang Throwing via Model-Based Release Design."
  arXiv:2610.10472v1 [cs.RO], 7 Oct 2026. EPFL (LASA lab; Automatic Control Lab). HTML read at
  https://arxiv.org/html/2610.10472. Section names below are the paper's.
- **S2** Rosengreen, Carley. "Boomerangs return with greater insights into ample uses." Griffith University News,
  15 Apr 2021. https://news.griffith.edu.au/2021/04/15/boomerangs-return-with-greater-insights-into-ample-uses/
  (quotes Eva Martellotta, PhD candidate, Griffith ARCHE).
- **S3** Hess, F. (1975). *Boomerangs, aerodynamics and motion.* PhD thesis, University of Groningen. Known only as
  S1's reference [1]; **not read**. The classic source for the mechanism; read it before lock (see open items).
- **Not used:** Hunt, H. "Boomerang theory" (Cambridge, PDF): fetched but its text couldn't be extracted here, so
  its claim that the flight circle's radius doesn't depend on throw speed or spin is **not** in the film. National
  Museum of Australia boomerang page: HTTP 403, not read. A Met Museum line ("Most, however, were non-returning")
  was seen only as a search snippet, not on the page; not used.

## Claims

### The robot and its throws (the film's world, reconstructed)

| # | Claim | Exact wording in the source | Source | Grade | Film use |
|---|---|---|---|---|---|
| L1 | A robot arm at EPFL throws a returning boomerang; authors and labs as above. | Title "Robotic Boomerang Throwing via Model-Based Release Design"; header "arXiv:2610.10472v1 [cs.RO] 07 Oct 2026" | S1 header | A | SAFE: "a robot in Lausanne" (EPFL's home city) throws a boomerang. The lab picture is a **reconstruction**: no photo was studied; the arm's face is ours (a stylised camera eye) |
| L2 | Its best returning throw: 51 rad/s (8.1 rev/s), range 2.03 m, back to touch down 0.31 m from the robot's base after 1.9 s of flight. | "the boomerang is released at 51 rad/s (8.1 rev/s), reaches 2.03 m from the robot base," / "and returns to touch down 0.31 m from the base." (Abstract); "touches down 0.31 m from the base after 1.9 s of free flight" (Sec. IV-C (3)) | S1 | A | SAFE: meter "spins a second" 8.1; plate "1.9 s round trip"; plate "31 cm from the arm" |
| L3 | Repeated: return distance 0.41 ± 0.11 m, range 2.04 ± 0.03 m, flight 1.85 ± 0.04 s. | "the return distance is 0.41±0.11 m, the flight range is 2.04±0.03 m," / "the flight time is 1.85±0.04 s." (Sec. IV-C, repeatability) | S1 | A | Background: the 0.31 m throw is the best one, not the typical one; the plate names that one throw (b18 picture is that throw) |
| L4 | An earlier throw, at 45 rad/s, flew nearly straight, climbed and hit the wall before returning. | "The boomerang is released at ω0=45 rad/s, follows a nearly straight path," / "climbs, and strikes the wall before returning." (Sec. IV-C (1)) | S1 | A | SAFE: "try one flew straight into the wall"; plate "less spin" (45 < 51 rad/s). Never say the spin was the *only* difference: the grip and the boomerang variant also changed (L5, L6) |
| L4a | 45 rad/s is about 7.2 spins a second. | 45 / 2π = 7.16 | ours | C | SAFE: meter "try one, spins a second" 7.2 |
| L5 | Changing the grip raised the spin to 53 rad/s: range 3.2 m, landed 1.91 m from the base. | "the release spin increases to ω0=53 rad/s." / "It reaches a range of 3.2 m and lands 1.91 m from the robot base." (Sec. IV-C (2)) | S1 | A | Not in the film (cut: the three-try ladder) |
| L6 | The returning throw (L2) used the "thin" variant; Table I lists radius 85.00 mm. Table I gives masses of 4.000-9.375 g, but Sec. III-A's prose says "44–50g". | Table I cells; "For the lightweight boomerangs considered here (44–50g" (Sec. III-A) | S1 | A, conflicting | **Do not state a mass.** "Palm-sized" in the picture only; no size or mass on screen |
| L7 | Released nearly vertical, much of the lift acts sideways and bends the path. | "When released nearly vertical, with initial bank angle β0≈0 (β=0 denotes a vertical disk)," / "much of the lift acts sideways and bends the flight path." (Sec. III-A, "Why a boomerang returns.") | S1 | A | SAFE: plate "thrown upright"; line "the lift points sideways, and the path starts to bend" |
| L8 | Its spinning blades make lift. | "Released with sufficient forward speed and spin, its rotating blades generate lift," (Sec. I); "A returning boomerang can be approximated as a spinning disk that generates aerodynamic lift." (Sec. III-A) | S1 | A | SAFE: "each arm is a little wing"; plate "two wings". Don't claim an airfoil cross-section: this card boomerang's shape isn't described |
| L9 | The advancing blade meets the air faster than the retreating one, which makes a rolling moment. | "The advancing blade also experiences a higher airspeed than the retreating blade," / "producing an aerodynamic rolling moment." (Sec. III-A) | S1 | A | SAFE: plate "top wing: faster"; line "up top, the spin adds to the throw; down low, it takes away" (see L9a for "top") |
| L9a | In a near-vertical overhand release, the advancing blade is the one at the top (the spin carries the top forward, with the throw). | (not stated in S1, which says "advancing blade") | ours, from the geometry; the standard account is S3 / Hess | C | Used as "top wing" and "bottom wing". **Open item:** confirm in Hess before lock; if the spin direction is ever drawn the other way, the faster wing must be the one moving with the throw |
| L10 | On the fast-spinning boomerang, that moment causes gyroscopic precession, which turns the spin axis together with the flight path. | "On the rapidly spinning boomerang, this moment causes gyroscopic precession" / "and turns the spin axis together with the flight path." (Sec. III-A) | S1 | A | SAFE: plate "should tip over" (the ghost tipping is a **counterfactual** picture, drawn as a ghost); line "it doesn't fall; it steers"; plate "gyroscopic precession" |
| L11 | As it lays over, part of the lift turns upward against gravity. | "As the disk gradually lays over, part of the lift rotates upward to oppose gravity." (Sec. III-A) | S1 | A | SAFE: plate "floats down"; line "it lies down and the lift starts holding it up" |
| L12 | A returning flight needs enough forward speed and spin. | "For the near-vertical release considered here, a returning flight therefore requires sufficient forward speed and spin." (Sec. III-A) | S1 | A | SAFE: supports "less spin" at try one (with L4's caveat) |
| L13 | Advance ratio U = V/(ωR): throw speed over blade-tip speed. | "The advance ratio U=V/ωR compares the translational speed with the characteristic blade-tip speed ωR." (Sec. III-A) | S1 | A | Background for L15 |
| L14 | The fastest-spin hand throw in the study: 51.9 rad/s at 5.95 m/s, U0 = 1.35; the robot's: 53.3 rad/s at 9.74 m/s, U0 = 2.15. | "The fastest-spin human and robot throws in our experiments reach similar spin rates (51.9 and 53.3 rad/s)," / "but their release speeds differ (5.95 and 9.74 m/s), giving advance ratios of U0=1.35 and 2.15" (Sec. IV-C, Discussion) | S1 | A | The inputs to the film's number (L15). Source cue names the hand throw |

### The number (ours, from S1's measured hand throw)

| # | Claim | Working | Source | Grade | Film use |
|---|---|---|---|---|---|
| L15 | **At release, the top wing tip meets the air about 6.7 times faster than the bottom wing tip** (the study's fastest-spin hand throw). | Tip speed ωR = V/U0 = 5.95/1.35 = 4.41 m/s (R = 0.085 m, matching Table I). Top tip ≈ V + ωR = 10.36 m/s; bottom tip ≈ V − ωR = 1.54 m/s; 10.36 / 1.54 = 6.7. Same as (1 + 1/U0)/(1 − 1/U0) = 2.35/0.35 = 6.71. | ours, on S1 L13, L14 | C (inputs A) | THE NUMBER: plate "6.7× faster", source cue "epfl hand throw, 2026 · our sum". Simplified: tips only, at the top and bottom of the spin, ignoring the air the boomerang itself sets moving. Say "about" if voiced (it isn't). Never "6.7× the lift" (lift isn't simply proportional; not in S1). For the robot's own throw it is 3.15/1.15 = 2.7 (ours), so never put 6.7 on the robot's throw |
| L15a | The bottom tip moves through the air at about 1.5 m/s. | from L15 | ours | C | SAFE: line "poor bottom wing; it's barely moving" (relative to 10.4 m/s on top) |

### Most boomerangs don't come back

| # | Claim | Exact wording in the source | Source | Grade | Film use |
|---|---|---|---|---|---|
| L16 | Not all boomerangs come back; most were for hunting and fighting, and the returning ones are often children's toys or for games and learning. | "Not all boomerangs come back. Most are used for hunting and fighting purposes," / "whereas the returning ones are often children's toys or used for games and learning purposes," (Eva Martellotta) | S2 | A (the researcher, in her university's release) | SAFE: plate "most don't come back"; line "most boomerangs were for hunting and fighting; the ones that return were often toys". Picture: a long non-returning throwing stick in flight, **object only, no people**, no specific nation's design copied; never sacred or ceremonial objects |

## Do not say

- That throwing harder makes no bigger circle (Hunt's result: not read here).
- A mass or size for the robot's boomerang (L6 conflict).
- "6.7 times the lift", or 6.7 for the robot's throw (L15).
- That spin alone made try one fail (L4: the grip and the variant also changed).
- Anything about who invented the boomerang or how old the oldest is (not in the ledger).

## Open items before lock

1. Read Hess (S3) or Hunt for the spin direction (L9a) and the near-vertical overhand release, and grade L9a up.
2. A reference image of the EPFL setup if the paper's figures show one (the arm's make and colour); until then the arm
   is a generic six-axis arm, labelled reconstruction in the notes.
