# Anatomy and motion: hands, people and animals

Why this exists: on 2026-11-13 the owner stopped a film on a frame where a thumb passed straight through a coin, and
said: "Hands are super fucked up in videos ... fix movements, shape and how they fold and look ... if not, reduce the use
of hands since we are very bad at showing it, or make rules that will help us define human and other animal motion
better." A viewer forgives simple shapes; they never forgive a body that bends or touches wrong. Bodies are the first
thing a human eye checks.

## 1. First choice: frame around the weakness

**Make hands good; never ship a bad one.** The owner wants real hands ("try your best to create it, it would be
great"), and also: a missing hand is invisible while a bad hand is all a viewer sees ("even without hands is better
than this!", on a floating fist holding a seatbelt plate). So invest in the rig and keep a hand shot once it passes
the hand review with an arm attached at a believable scale; if a shot still doesn't read after real effort, show the
object acting on its own (the belt pulls out, the coin flips into frame, the bill drops from the top edge). Never a
disembodied hand or fist.

Before drawing a body part close up, ask whether the film needs it close up.

- **Hands:** prefer a mid shot (the whole person, the hand small), a silhouette, a glove or mitten, or the object
  alone with the hand implied (it enters from the frame edge, the object reacts). A hand larger than about a quarter
  of the frame height needs the hand review (section 4) passed first.
- **Faces of people:** use the kit's character rigs at mid distance. A big human face in close-up shows every flaw;
  an animal or object face with a strong, simple design (the coin, the panda) reads better.
- **Any body part we cannot yet draw well:** cut away to what it does (the coin spinning, the belt locking) instead of
  showing the part doing it. One clean reaction beats one wrong close-up.

## 2. Hands: what must be true in every frame

Proportions (real-hand ratios, check them on the review sheet):
- The middle finger is the longest. The index and the ring are about equal, each about 7/8 of the middle. The little
  finger's tip reaches about the last joint (the crease nearest the tip) of the ring finger.
- Fingers are about as long as the palm (wrist crease to the knuckles). Each finger has three segments, each about
  2/3 the length of the one before it, and gets narrower toward the tip.
- The knuckles form an arc, not a straight line: the middle knuckle highest. The fingers fan slightly from the wrist.
- The thumb starts low on the palm, near the wrist (not beside the index knuckle). Relaxed, its tip reaches about the
  index finger's first knuckle. It has two visible bends, and its base (the pad) is a big soft mass.
- The palm is wider than it is thick, with soft pads under the fingers and at the thumb's base; the back of the hand
  shows the knuckles as bumps when the hand closes.

Joints and folding:
- Fingers bend only toward the palm, each joint 0-90 degrees (the tip joint about 0-70). They never bend sideways or
  backward beyond a few degrees. Curling is staggered: the little finger curls a bit more and a bit earlier than the
  index.
- A fist folds every finger at all three joints; the thumb wraps across the middle segments of the index and middle
  fingers, outside them.
- The thumb rotates to face the fingers (opposition); a pinch is thumb tip to index tip, with the two pads touching.

Contact (the coin failure):
- Nothing passes through anything. A hand holding an object touches its surface with the finger pads, and the object
  sits in front of the fingers that wrap behind it. Grips are solved from the object: place the object, then put each
  fingertip on its surface (a contact point and normal), then compute the joint angles to reach it.
- Check contact in the renderer: at every grip frame, the signed distance from each fingertip to the object should be
  about 0 (touching), never clearly negative (inside).
- Weight shows at contact: a held thing presses the pads a little; a flick snaps the thumb out from behind the index.

## 3. Motion rules for people and animals

- **Arcs.** Hands, heads and paws move along curves, not straight lines. Joints rotate; they don't slide.
- **Anticipation, action, follow-through.** A flick pulls back first; a jump crouches first; after the move, the
  loose parts (fingers, ears, tail, hair, sleeve) settle a few frames later.
- **Timing.** Ease in and out of every hold. Fast actions are fast (a flick about 0.1-0.15 s); a held pose still
  breathes (a slight shift every 1-2 s). Sprites and limbs step at 8-12 fps; the camera and light move every frame.
- **Weight and balance.** The body's centre of mass stays over the feet unless it is falling or jumping. Heavy things
  start slowly and stop slowly.
- **Ranges of motion.** Respect the joint limits of the real animal: elbows and knees bend one way; a cat's spine
  twists, a dog's neck tilts about 30-45 degrees, an owl's head turns 270 degrees but its eyes don't move. Look up the
  animal's real range before animating it, and say so in the ledger if the film depends on it.
- **Faces.** Eyes lead: the eyes move first, then the head, then the body. Blinks every 2-6 s, quicker when surprised.
  Mouths open on the vowel, close on m, b and p.
- **Contact with the ground.** Feet and paws plant and don't slide while they carry weight.

## 4. The hand review (and the same idea for any body)

Before a hand appears larger than about a quarter of the frame height:
1. Render the kit's hand sheet (`node toolkits/pixel-space/tools/kitsheet.mjs`, the hand cells): open, relaxed, point,
   fist, pinch, cup, grip on a coin, grip on a card, flick start and end, from the front, side and three-quarter.
2. Compare it with the proportions in section 2 and look for: a thumb in the wrong place, sausage fingers of equal
   length, fingers bending sideways, a pad sunk into an object, a mitten-like silhouette.
3. Render the film's own hand shots at the key frames (contact frames especially) and read them at full size and at
   phone size.
4. If it still reads wrong, reframe (section 1). Don't ship a hand that looks wrong.
5. Step through every shot with a body in motion frame by frame (every 2-4 frames through each move, not only the
   key frames): fingers attached to a palm, joints bending only the real way, contact with a contact shadow and no
   penetration, arcs and timing, and nothing crossing the brand overlay (mark, meter, plates). Keep a short frame log
   (time, problem, fix) in the film's `review/` folder and re-check the same frames after the fix.

The same review applies to any new character rig: a turnaround sheet (front, side, back, three-quarter), the key poses,
and the contact frames, read before the first full render.

## 5. Lessons from the hands v2 rebuild (2026-11-13)

- **The old rig bent the fingers the wrong way.** The index curled to the back of the hand (z -0.3) while the thumb went to the palm side, so every "pinch" looked wrong and film code was tuned around the error. When a body looks wrong in every film, suspect the rig's sign conventions before the shots: print the tip positions in hand space (index and thumb on opposite sides of the palm is the tell).
- **Solve poses, do not guess them.** `kit/sdf-hands.js` now has `solveGrip` (fingertip pads onto contact points, joint limits, no segment inside the object), `fitGrip` (also slides the hand), `settleHand` (snap every pad that is near a surface onto it) and `handClearance` (signed distance of every tip and segment to an object; negative = inside, a bug). A film builds its grip poses once from tip targets in the palm's frame, never from curl numbers by eye. Pinch targets sit at about y 0.17-0.22 in front of the palm (the thumb is shorter than the index; a pinch above y 0.3 is out of its reach).
- **The aperture lies in the palm's plane.** Thumb tip and index tip are separated within the palm plane, so to pinch a thin sheet front-to-back the palm faces sideways (`placeHand` in falling-dollar: thumb axis = -gap, palm = fingers x thumb axis).
- **Hands are the real size; the object may not be.** A folded block shrinks to millimetres while the hand stays 185 mm; the camera then fills the frame with a knuckle (paper-folds 9 s). Hold the camera back (a smaller zoom-in exponent) until two forearms and hands read, or cut away.
- **A floating fist is the worst case.** A hand always has a forearm and a sleeve that leave the frame (`arm` of 4-7 hand units), coming from a believable direction (seatbelt: from the viewer's side, never behind the seat). A hand with no arm is removed, not tuned.
- **Overlay first.** Check the hand, arm and watch against the mark, the live number and the plates in every frame; a watch on the wrist under the number is cut (paper-folds, seatbelt).
- **Frame-by-frame review.** Step each hand shot every 2-4 frames through its motion (anticipation, the strike, the catch, the close, the release), not only at key frames: the penetration is in the frames in between (coin-flip's coin crossing the fingers during the slide back to frame one). Where the object rides the hand (a coin carried to a rest point), interpolate it from the hand's own points rather than from the old coin path.
- **Check a hand at the size it will be seen.** `node toolkits/pixel-space/tools/hand-sheet.mjs` writes `tools/out/hands/hands-full.png` and `hands-phone.png` (poses x front, side, three-quarter, back; the grips print their minimum clearance).

## Real references and physical consistency
The owner rejected a chameleon that didn't read as a chameleon and an elephant whose ear passed behind its front leg while its eye bulged out. So, for every animal, person or real object:
1. **Reference first:** web-search 3-5 photos of the real thing (side, three-quarter, front), look at them, and list the defining features: silhouette, proportions, where each part attaches. A stranger must name it from one still.
2. **Consistency in every shot:** no part clips through another; depth order is correct (ears in front of shoulders, limbs and tails on the right side); eyes sit in their sockets; feet and grips touch what they stand on or hold; proportions hold across shots and camera angles; anything leaving the body (a tongue, a spray) leaves from and returns to the right place.
3. **Compare and log:** a sheet of the render beside the references, with the checks logged in the film's `review/physical-check.md`.
4. **Fresh reviewer with the references** before the full render: does it read as the real thing; is anything impossible, clipping or in the wrong depth order?
