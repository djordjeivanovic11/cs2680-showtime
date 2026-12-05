# Brief: eval-h06 (why do traffic jams appear out of nowhere?)

**Question (cover, under 40 characters):** traffic jam, no cause?
**Pillar:** around you. **Hook type:** reversal shown (the jam appears on an empty patch of road). **Meter:** the watched car's
speed, km/h, then a car count. **Camera move:** a counter-truck: the camera rides *backward* with the jam while every car
passes forward through the frame.

**Spine:** a jam out of nowhere looks like something blocked the road, but there's nothing ahead, because when cars are packed
tight one driver's small slowdown gets copied a bit harder by each driver behind until somebody stops, and that stop drives
backward through the traffic. Sugiyama's team in Japan got one from just 22 cars on a 230 m circle (L3, L4); years later one
car that kept a steady gap made the waves die out (L13, L14).

**Annika's take:** the most annoying thing on any road needs no villain, just 22 people following one simple rule, and the
person who starts it never even sees it.

**The field's default (we steer away):** the famous overhead drone shot of the Japanese circle, a red brake light rippling
round, "phantom traffic jam", "leave space" advice, a graph of waves. **Ours:** the camera never follows a car. At frame one
it stares at an empty stretch of tarmac with "230 m" painted on it; the jam arrives *into* that spot from nowhere, and the
camera then rides backward with the jam. The culprit (a small white hatchback, our topic hero, driver in round glasses) is out
the front by then, innocent, and on a circle meets its own jam from behind at the loop seam (ours, L12).

**Constraint:** the camera moves only at the jam's speed, never a car's. **Risk:** a meter that drops to 0 with nothing on
screen to explain it, and Annika's opening bet ("I'd bet on a crash up front") being wrong in the next breath. **Signature:**
the camera waiting on an empty patch of road, and the jam arriving there; "circles don't have a front."

**Number:** 22 cars (L3), guessed first (22? 200? 2,000?), counted up round the ring, the square hops. **Second turn:** one
self-driving car in a ring of 21 (L13) holds a gap and the brake lights stop flashing (L14, L15); a trained human doing the
same trick got most of the way (L16). **Close line:** "So leave the gap. Be nobody's 'out of nowhere.'"

**World:** a pale concrete pad, a painted white circle with a spring-green grass infield (dominant hue green), soft morning
light, warm ink shadows; brake-light red is the only event colour. Cars are SDF-lit boxes with readable windscreens; no hands.
**Autonomy:** makeable alone; no outside person, licence or footage needed. The paper's 2008 footage is never used or copied.
**Gate notes (2026-12-03):** `creative_check.py` and `character_check.py` clean; `tells.py` no flags; `beatsheet.mjs --check`
59.5 s, no plate problems (turn 1 at 20.9 s, the number at 38.6 s, turn 2 at 49.3 s, later than the 45 s target: the next cut
is b9 or b18 if the voice runs long). `policy_check.py`: REVIEW, one WARN, 28% shared 3-word phrases with gimli-glider. The
scanner's string regex splits on the apostrophes inside scene notes ('230 m', 'front'...), so production-note fragments are
counted as on-screen words; the plates and lines themselves share no phrase with gimli-glider. Recheck once captions exist.
Not yet run: the field-study topic scan (`research/field.md`), `overlap.py`, the fresh creativity, character and originality
reviews, the muted first-3-s test of o1 against o2 and o5.
**Open before lock:** ledger O1 (confirm 22 and 230 m in the paper itself), O2 (Stern figures in the journal version).
