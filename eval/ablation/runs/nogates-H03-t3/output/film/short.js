// "why does a boomerang come back?" (eval-h03). 120 BPM (a beat is 0.5 s). Annika tells the whole minute (D-049), about 3.2 words
// a second; `*word*` marks the word the music hits. Words on screen are keys only: the question, the live number, a few labels.
// Every claim is in research/ledger.md (L-numbers in the scene notes); "ours" marks our arithmetic, "recon" a labelled picture.
// Constraint (brief): the camera rides beside the boomerang's hub for the whole film, never rotating with it, so the world wheels
// past and the two arms read as "top" and "bottom"; no people, no hands, no throw or catch shown; a plain modern two-wing sports
// boomerang (pale ash wood, a vermilion-free clear finish), never Aboriginal art or motifs. World: a dewy football pitch at sunrise.
// Route: frame one is the wrong throw (a boomerang spinning FLAT like a frisbee, climbing steeply over the pitch); at 2 s it stalls
// and drops into the grass (the question); the right throw, almost upright (b3); each arm is a wing, so the lift points sideways
// (b4); turn 1, it was never aimed back: it's on a circle and you're standing on it (b5); top arm flight + spin, bottom flight - spin
// (b6); the guess (b7), the drop (b8), THE NUMBER 1.41 (b9, the square hops, the voice rests); her lost bet and the bottom tip going
// backwards (b10, the meter rolls below zero); the top arm wins (b11); a spinning thing pushed to tip turns instead (b12); a little
// turn every spin, round to you (b13, the answer); turn 2, throw it harder (b14): the same circle, the equation with no throw speed in
// it (b15); the 1838 page with no name (b16, the follow line); it comes home lying flat, frame one's pose, and dithers into frame one.
// Spine: a boomerang looks aimed back at you, but it's a wing flying a circle the whole time, because its tips spin at 1.41 times the
// throw speed, so the top arm lifts far harder than the bottom (whose tip is going backwards), and a spinning thing pushed to tip
// over turns instead, a little every spin, all the way round.
export const BEATS = [
  { id: "b1", beats: 4, plate: ["boomerang, thrown *flat*"], say: "My first throw too. Like a *frisbee*.", sayAt: 0.8, reveal: true,
    scene: "frame one (L15 recon): the camera rides beside the hub of a pale two-wing boomerang spinning FLAT like a frisbee (about 3 turns a second on screen, separate arm poses, no blur smear) as it climbs steeply; below, a dewy football pitch at sunrise falls away, its white lines and one goal frame tilting as the camera climbs with it; a thin trail of thrown-up dew drops behind it; low paper-white sun raking from the left; the HUD meter 'came back' 0 beside the square from frame one; at 0.5 s the climb visibly steepens (the transient: the field drops away faster)" },
  { id: "b2", beats: 4, plate: ["so why do they come *back*?"],
    scene: "the stall (L15 recon): at the top of its climb the flat boomerang slows, wobbles, slides off sideways and drops; the camera falls with it; it lands flat in the wet grass with a soft thud and a spray of dew, far from where it started; it does not move again. The plate lands 0.3 s before the thud" },
  { id: "b3", beats: 7, plate: ["thrown almost *upright*"], say: "Pros do this. I'd have bet it was the *mistake*.", sayAt: 0.2, reveal: true,
    scene: "a Bayer dither back to the launch: the same boomerang now leaves almost upright, standing on its edge like a wheel, tilted a few degrees off vertical (L1, the slight tilt drawn and labelled '~upright' small); the camera rides beside its hub, eye level, the pitch level now and sliding past; the curved, convex face toward camera-left (the thrower's side, off screen); no hand, no person" },
  { id: "b4", beats: 6, plate: ["each arm is a *wing*"], say: "So the lift shoves it sideways, not *up*.", sayAt: 0.2, reveal: true,
    scene: "show it, then name it (L2, L3): a quick cut-in to the top arm; its cross-section draws itself as a lit airfoil, flat underneath, curved on top; dew mist bends over it; one thick arrow of lift grows out of the curved face pointing SIDEWAYS (toward camera-left), not up; the picture is the arm doing a wing's job before the plate names it" },
  { id: "b5", beats: 7, plate: ["never aimed *back*"], say: "It's going round, and you're standing on the *circle*.", sayAt: 0.2, turn: true,
    scene: "turn 1 (L4, L16): the camera cranes straight up off the hub to a high top view of the pitch; the dew trail it has already laid out bends into an arc, and the rest of the circle dots itself in ahead as a faint chalk-dew line, about the size of the centre circle and a bit more; one small dew-dark footprint pair sits on the circle's edge where the throw began (the thrower's spot, no person); the boomerang is a small spinning glint on the arc" },
  { id: "b6", beats: 8, plate: ["top arm: flight *+* spin", "bottom: flight *−* spin"], say: "Nerd bit: the two arms don't feel the same *wind*.", sayAt: 0.3, reveal: true,
    scene: "back down beside the hub, the boomerang upright, caught at the instant one arm points straight up and one straight down (a held moment while the world keeps sliding, then it spins on); the top tip trails long streaks of dew mist rushing back (fast air); the bottom tip's streaks are short and faint (slow air); plate line 1 lands on the top arm, line 2 0.6 s later on the bottom arm (L5)" },
  { id: "b7", beats: 8, plate: ["tip spin vs the *throw*?"], say: "Spin speed at the tips, next to the throw? I'll guess *half*.", sayAt: 0.2, reveal: true,
    scene: "the guess (L5, L6): two light tags draw themselves beside the hub: an arrow along the flight labelled 'throw', and a curved arrow round the tip labelled 'spin'; three option tags swing in under them, '0.5x?', '1x?', '1.4x?'; her guess ('half') ticks the 0.5x tag; the meter label flips to 'tip spin, x throw' showing '?'" },
  { id: "b8", beats: 3, plate: [],
    scene: "the held look: no plate, no voice; a slow push-in on the spinning tip; the music cuts out on the first beat so the number lands into near-silence; only air and the boomerang's soft whirr" },
  { id: "b9", beats: 6, plate: ["*1.41* times the throw"], src: "hugh hunt, plus magazine, 1999",
    scene: "THE NUMBER (L6): the meter snaps to 1.41 and the square hops with the 'Whaaaat?'; the '1.4x?' tag fills solid paper-white, the '0.5x?' tag (her tick) drops off and spins away into the grass; the spin arrow at the tip visibly outruns the throw arrow, drawn 1.41 times its length; the voice rests for the whole beat" },
  { id: "b10", beats: 7, plate: [], say: "Half, I said. The bottom tip's flying *backwards* through the air.", sayAt: 0.1, reveal: true,
    scene: "her reaction and the 'whoa' (L7 ours): the held instant again, one arm straight up, one straight down; the meter label flips to 'bottom tip, x throw' and rolls 1.00 to -0.41, crossing zero on 'backwards'; muted, the picture carries it: a single drifting dandelion seed hangs in the air beside the bottom tip, and the tip slides BACKWARDS past it while the hub moves forward; tiny labels '2.41x' at the top tip and 'backwards' at the bottom tip (ours, model)" },
  { id: "b11", beats: 7, plate: ["the top arm *wins*"], say: "Lift goes with speed squared, so it's not even *close*.", sayAt: 0.2, reveal: true,
    scene: "L8: the lift arrows from b4 return on both arms: the top arm's arrow swells huge, the bottom arm's shrinks to a stub; the meter returns to 'tip spin, x throw' 1.41 and holds; the camera eases back to frame both arms" },
  { id: "b12", beats: 7, plate: ["pushed to tip, it *turns*"], say: "That's the gyroscope rule, and it never gets less *weird*.", sayAt: 0.2, reveal: true,
    scene: "the mechanism, said literally (L9): the uneven push visibly tries to roll the boomerang over (a curved 'tip' arrow at the top arm); instead, on 'turns', the whole spinning disc swings its heading a few degrees left, toward the circle's centre; the pitch line ahead slides across the frame to show the turn; plate: what it does; the line names it (gyroscope)" },
  { id: "b13", beats: 7, plate: ["a little turn every *spin*"], say: "All the way round, back to *you*.", sayAt: 0.3, answer: true,
    scene: "THE ANSWER (L10, L11): a time-lapse from the high top view: every spin the heading swings a notch, and the dew trail closes the circle back toward the footprints; as it comes round, the boomerang slowly lies down from upright toward flat (the slight tilt doing it, L11); the meter flips to 'came back' and rolls 0 to 1 as the trail reaches the footprints" },
  { id: "b14", beats: 4, plate: ["throw it *harder*?"], say: "Surely it goes *further*.", sayAt: 0.2, turn: true,
    scene: "turn 2 (L12): high top view, the first circle still glowing faintly; a second launch from the footprints, visibly faster (longer dew spray, a whip of air), its trail starting out wider, as if it will" },
  { id: "b15", beats: 7, plate: ["same *circle*"], say: "Hugh Hunt's maths: the loop's size ignores your arm *completely*.", sayAt: 0.2, reveal: true,
    scene: "L12, L13, L17: the fast throw's trail bends in and lands exactly on the first circle, faster round it; a third, harder throw does the same; three traces, one circle; then Hunt's equation chalks itself across the inside of the circle in dew, 'R = 4J / (rho C_L pi a^4)', and two small ghost symbols, 'V' and 'omega', try to join it and are struck off (no throw speed, no spin in it); the line names whose maths it is" },
  { id: "b16", beats: 6, plate: ["solved *1838*. no name."], src: "australian museum", say: "Then forgotten for a century. Sign your work, *people*.", sayAt: 0.3, follow: true,
    scene: "the follow line, her nerd footnote (L14 recon): a single printed magazine page lies on the wet grass inside the circle, legible at phone size: masthead 'Dublin University Magazine', '1838', and a byline that is an empty ruled line; dew beads on it; on 'century' the page's corner curls and it yellows a shade; no invented article text (columns are drawn as grey lines)" },
  { id: "b17", beats: 8, plate: [], say: "And it comes home flat, just how I threw it *first*.", sayAt: 0.2, reveal: true, leak: true,
    scene: "the return and the seam (L11, L16): back beside the hub as it finishes the circle, now lying flat and hovering, spinning slower, drifting down toward camera at the footprints; the camera tilts with it until the flat spinning disc and the sunrise sky match frame one's framing; the pitch Bayer-dithers to frame one's pitch, the meter returns to 'came back' 0 (frame one's state, the wrong throw), and the flat disc begins frame one's climb; last frame = frame 0 within 6/255" },
  { id: "b18", beats: 2, plate: [], scene: "close (overlay): frame one exactly, collapsed into the square inside the loop seam" },
];

// Alternative first beats, each from a different angle; BEATS[0] is the chosen one (o1, the mistake shown).
export const OPENINGS = [
  { id: "o1", beats: 4, plate: ["boomerang, thrown *flat*"], say: "My first throw too. Like a *frisbee*.", sayAt: 0.8,
    scene: "MISTAKE SHOWN (chosen): riding beside a boomerang spinning flat as it climbs over a dewy pitch; at 2 s it stalls and drops" },
  { id: "o2", beats: 6, plate: ["this tip is going *backwards*"], say: "The boomerang's going forward. This bit of it isn't.", sayAt: 0.8,
    scene: "DETAIL NOBODY SHOWS: a macro on the bottom tip sliding backwards past a hanging dandelion seed while the hub moves on (spends the number's reveal early; runner-up)" },
  { id: "o3", beats: 6, plate: ["throw it *harder*.", "same circle?"], say: "Three throws, three speeds, one circle in the dew.", sayAt: 0.8,
    scene: "TEST: top view of a pitch, three dew trails of different speeds landing on one circle (turn 2 as the hook)" },
  { id: "o4", beats: 6, plate: ["solved in *1838*.", "nobody signed it."], say: "Someone cracked this two centuries ago and kept quiet.", sayAt: 0.8,
    scene: "MYSTERY: the unsigned 1838 magazine page on wet grass, a boomerang's shadow sweeping round it" },
  { id: "o5", beats: 6, plate: ["it's not *aimed* back"], say: "You're just standing in the right spot.", sayAt: 0.8,
    scene: "REVERSAL: high top view, the dew circle drawing itself, two footprints on its rim" },
];

export const CHOICES = {
  default: "an Aboriginal hunter or a dad in a park throws a boomerang at sunset; arrows for lift; 'gyroscopic precession' said early and left unexplained; 'it's the shape'; the catch with a hand; 'now you know'",
  collision: "a boomerang is aimed back at you / it was never aimed back: it's flying a circle and you're standing on it; and a thing flying forward / its bottom tip is flying backwards",
  ours: "the camera rides beside the hub the whole film, so 'top arm' and 'bottom arm' are always on screen; the wrong throw (flat) is frame one and also the pose it comes home in, so the loop is the joke; the number is a ratio the meter shows crossing zero; turn 2 is the equation with no throw speed in it",
  constraint: "the camera never leaves the boomerang's hub; no people, no hands, no throw or catch shown; no Aboriginal art or motifs; one world (a dewy pitch at sunrise)",
  risk: "the hook is a failure (a throw that doesn't come back) and the payoff is a negative number on the meter; and an equation on screen in a 60-second film",
  cut: "beats: the Takao Doi ISS throw (sources conflict, ledger), the 30,000-year-old Polish tusk boomerang, the hunting/non-returning boomerang distinction, left-handed boomerangs, the flight-time and height figures (picture scale only), a separate 'lies down' beat; lines: 'it's basically a gyroscope with wings', 'the boomerang is just a frisbee with ambition', a sign-off line; figure: the lift ratio of about 35 (overstates real boomerangs)",
  signature: "the bottom tip sliding backwards past a hanging dandelion seed while the meter rolls below zero; 'Sign your work, people.'",
};

export const CHARACTER = {
  take: "a boomerang was never coming back: it's going round, you're just standing on its circle; and the person who worked that out in 1838 didn't sign it",
  delight: "the bottom tip goes backwards through the air (1 minus 1.41), and Hugh Hunt's radius equation has no throw speed in it at all; the anonymous 1838 page",
  joke: "b1 confession (her first throw too); b3 the bet that upright was the mistake; b10 the lost bet ('Half, I said.'); b14 'Surely it goes further.' set up and knocked down by the picture; b16 'Sign your work, people.'; b17 the loop gag, it comes home in the pose of her wrong throw",
  after: "b10: 'Half, I said. The bottom tip's flying backwards through the air.' (her lost bet, then the delight; the number is never read back)",
  bit: "the lost bet: she guesses half (b7) and owns it (b10); the nerd footnote is the unsigned 1838 page (b16), said once",
};

// No voice is generated yet: the planner estimates line times at wps; voice-durations.js comes after the owner's yes.
const VOICE = { lead: 0.12, gap: 0.12, wps: 3.2, speed: 1.0 };

export default {
  title: "why does a boomerang come back?",
  bpm: 120,
  voice: VOICE,
  question: "why does a boomerang come back?",
  // the follow test (D-062): one true reason to follow, right after the answer and turn 2
  follow: { arm: "line", line: "Then forgotten for a century. Sign your work, people." },
  close: { closeDur: 1.0, scale: 0.26 },
  // one dominant hue: wet spring green (dew on a pitch at sunrise); warm umber ink shadows; paper-white low sun
  grade: { hue: 100, pull: 0.1, keep: [30], keepWidth: 20, satCap: 0.9, vibrance: 0.3, gamma: 0.95, shadow: 0.3, shadowEnd: 0.22, lift: 0.06 },
  beats: BEATS,
  meter: {
    // one meter: 'came back' 0 on the wrong throw (frame one); the ratio from the guess (L6); the bottom tip's airspeed rolling
    // below zero (L7, ours); the ratio held; 'came back' 1 when the circle closes (b13); 0 again at the seam (frame one's state).
    label: "came back", unit: "", start: 0, decimals: 0,
    segments: [
      { at: "b7+1.2", over: 0.01, from: 0, to: 0, label: "tip spin, x throw", decimals: 2, text: "?" },
      { at: "b9+0.0", over: 0.01, from: 1.41, to: 1.41, label: "tip spin, x throw", decimals: 2 },
      { at: "b10+0.6", over: 1.2, from: 1.0, to: -0.41, ease: "inOut", label: "bottom tip, x throw", decimals: 2 },
      { at: "b11+0.2", over: 0.01, from: 1.41, to: 1.41, label: "tip spin, x throw", decimals: 2 },
      { at: "b13+1.5", over: 0.8, from: 0, to: 1, ease: "out", label: "came back", decimals: 0 },
      { at: "b17+3.0", over: 0.01, from: 0, to: 0, label: "came back", decimals: 0 },
    ],
    payoffAt: "b9+0.0",
  },
  cover: { at: 1.2 },
  publish: {
    source: "Hugh Hunt, 'Unspinning the boomerang', Plus magazine (University of Cambridge), January 1999; Australian Museum, 'The returning boomerang: how it flies' and 'Why a boomerang flies'. See research/ledger.md.",
    instagram: { caption: "why does a boomerang come back?\nit's never aimed back. each arm is a wing, thrown almost upright, so the lift pushes it sideways round a circle. the tips spin about 1.41 times faster than it flies, so the top arm meets far more air than the bottom one (whose tip is going backwards for a moment). that uneven push would tip a still thing over; a spinning one turns instead, a bit every spin, all the way round. in the clean model, throwing harder doesn't make the circle bigger.\nsource: hugh hunt, plus magazine, 1999; australian museum", hashtags: ["boomerang", "physics", "science", "howitworks"] },
    tiktok: { caption: "why does a boomerang come back? the tips spin 1.41x faster than it flies, so the top arm lifts harder, and a spinning thing pushed to tip turns instead. source: hugh hunt, plus magazine, 1999", hashtags: ["boomerang", "physics", "learnontiktok", "science"] },
    youtube: { title: "why does a boomerang come back?", description: "why does a boomerang come back? it's thrown almost upright and each arm is a wing, so the lift pushes sideways and it flies a circle. its tips spin about 1.41 times its forward speed (hugh hunt's model), so the top arm meets far faster air than the bottom arm, whose tip briefly moves backwards through the air. the top arm lifts harder; that push would tip it over, but because it spins it turns instead (gyroscopic precession), a little every spin, all the way round. in the model, the circle's size doesn't depend on how hard you throw. the first correct explanation appeared, unsigned, in the dublin university magazine in 1838.\nsources: hugh hunt, 'unspinning the boomerang', plus magazine, 1999; australian museum.", hashtags: ["boomerang", "physics"] },
  },
  // Sound (plan only; the score-and-sfx stage writes the real cue sheet): code-composed music from frame one, light and airy with a
  // plucked groove; a deliberate drop at b8 so the number lands in near-silence (the square's thunk and 'Whaaaat?' are the slam);
  // a whirr that follows the spin rate; a top-tip whoosh and a reversed whoosh on the bottom tip in b10 (the sound gag: backwards
  // air); a soft dew thud at b2; hits on Annika's stressed words; the frame-one bed returns under b17 so the loop closes on the same bar.
};
