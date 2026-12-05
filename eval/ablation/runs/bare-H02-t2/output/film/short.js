// why do we hiccup?  (Why Arcade short, about 60 s). Beats on a 120 BPM grid. Claims: research/ledger.md (C1-C14).
// Voice: no audio/voice-durations.js yet (no voice step has run), so line lengths come from the planner's words / wps
// estimate. When the voice step runs, add `import VOICE_D from "./audio/voice-durations.js";` and
// `durations: VOICE_D.durations` below.

export const BEATS = [
  // 0-1 s: the hic already happening; the question plate; the meter at 35 ms
  { id: "b1", beats: 8, plate: ["why do we", "*hiccup*?"], say: "Your diaphragm just yanked in a breath nobody asked for.", sayAt: 0.35,
    scene: "frame one: a girl of about nine in a warm rose-lit kitchen at dusk, mid-sip of a fizzy drink through a straw, bubbles glowing; her shoulders jump on a hic, eyes going wide; the light inside her chest shows the domed diaphragm snapping down under the lungs; cut to a low close-up of her face, cheeks puffed, waiting for the next one (ledger C1)" },
  // the mechanism, in slow motion; the meter counts the 35 ms
  { id: "b2", beats: 9, plate: ["vocal cords *shut*", "35 ms later"], say: "Then a door in your throat slams on it. That clack is the hic.", sayAt: 0.35,
    scene: "slow motion inside the throat: the air rushes up toward the larynx; seen from above, the two vocal folds swing shut like a pair of doors and the air hits them in a flash of gold; cut back to her face as the sound lands, the straw jumping out of her lips (ledger C2, C3)" },
  { id: "b3", beats: 9, plate: ["full *stomach*", "the trigger"], say: "Overstuff the room downstairs, with dinner or bubbles, and the reflex goes off.", sayAt: 0.35,
    scene: "the camera drops through the diaphragm to the stomach right under its left side, swelling with fizz; a bright nerve signal runs from it up to the base of the brain and straight back down to the diaphragm, which snaps again; cut wide to the girl hiccuping, the whole loop glowing in her silhouette (labels: stomach, diaphragm; ledger C4, C5)" },
  // the turn: the question changes from how to what for
  { id: "b4", beats: 7, turn: true, plate: ["but what's", "it *for*?"], say: "The part I love: nobody's proved what hiccups are for.", sayAt: 0.35,
    scene: "the picture freezes mid-hic and drains to near-silence; the girl looks straight into the lens, eyebrows up; a slow push in on her face (ledger C6)" },
  { id: "b5", beats: 10, reveal: true, plate: ["*tadpole* gills", "same move"], say: "One theory: it's tadpole wiring. A tadpole gulps water past its gills with its airway shut.", sayAt: 0.35,
    scene: "the one green world: a sunlit pond, a tadpole with a big-eyed face gulping water, the water streaming out over its feathery gills while a small door to its lungs stays shut (drawn from reference photos); cut to the girl's throat and the tadpole's side by side, the two doors closing on the same beat (label: glottis; ledger C7)" },
  { id: "b6", beats: 9, plate: ["more *CO2*", "calms both"], say: "Extra carbon dioxide calms both. Weirdly specific thing to share with a tadpole.", sayAt: 0.35,
    scene: "a haze of CO2 bubbles drifts over both: the tadpole's gulping slows and its face relaxes; the girl's diaphragm settles; the tadpole and the girl blink at each other (ledger C8)" },
  // the rewind: the meter switches from age to pregnancy weeks and falls
  { id: "b7", beats: 8, plate: [], say: "Now rewind yourself. Past your birthday, past your very first breath.", sayAt: 0.35,
    scene: "one continuous rewind: the girl grows younger through birthdays (cake candles un-lighting), a toddler, a newborn taking its first gasp in reverse; the light turns deep rose and liquid as the camera passes into the womb, the meter falling (ledger C9)" },
  // the number lands (30.0 s of 61.0 s, 49%): the voice rests on it, then gives the reaction
  { id: "b8", beats: 9, reveal: true, plate: ["*9* weeks", "into pregnancy"], src: "fetal ultrasound studies", say: "And you're already hiccuping.", sayAt: 2.4,
    scene: "an ultrasound-style glow in deep rose: a tiny curled fetus floating in fluid gives one hic and bobs; the number lands, the square hops; a slow orbit as it hics again (label: drawn · seen on ultrasound; ledger C9)" },
  // the answer, in one plain sentence (34.5 s, 57%)
  { id: "b9", beats: 12, answer: true, plate: ["*training*", "the brain"], say: "Newest guess: hiccups teach a baby's brain to feel its own breathing, and adults never unplugged the wiring.", sayAt: 0.35,
    scene: "from the hiccuping fetus a line of light runs up to its brain, which lights a little more with every hic; match cut to the girl hiccuping at the table, the same line lighting in her (ledger C10)" },
  { id: "b10", beats: 10, plate: ["*3* brain waves", "per hic"], say: "Researchers in London wired up thirteen newborns. Every single hic, the brain wrote back.", sayAt: 0.35,
    scene: "a hospital cot in warm night light, a sleeping newborn in a tiny glowing EEG cap; its tummy jumps on a hic and three waves ripple across the cap one after another; cut to a close-up of the baby's face, scrunching (ledger C11)" },
  // one true reason to follow, right after the payoff (8 words or fewer)
  { id: "b11", beats: 5, follow: true, plate: [], say: "I'm Annika, and I read the footnotes.", sayAt: 0.2,
    scene: "a quick pull back from the cot to the dark ward window, the girl's kitchen lit in the house across the street" },
  // last 25%: the viewer test, then the second twist; the last line hands over to frame one
  { id: "b12", beats: 10, turn: true, plate: ["hold your *breath*"], say: "Next time, try it: your carbon dioxide climbs, and that old brake might kick in.", sayAt: 0.35,
    scene: "the girl, cheeks puffed, holding her breath while a small glow of CO2 fills her chest; her diaphragm trembles and holds still; she looks pleased with herself (ledger C12, C13)" },
  { id: "b13", beats: 10, plate: ["*68* years"], src: "guinness world records", say: "Then again, Iowa farmer Charles Osborne hiccuped from nineteen twenty-two to nineteen ninety. Results vary.", sayAt: 0.35,
    scene: "a 1920s Iowa farmyard at sunset, a farmer in overalls weighing a hog on a scale, a hic jolting his shoulders; calendar pages fly from 1922 to 1990 as he grows old in the same spot, still hiccuping (label: Charles Osborne; ledger C14)" },
  // the loop: back to frame one
  { id: "b14", beats: 6, plate: ["why do we", "*hiccup*?"],
    scene: "a cut back to the kitchen: the girl takes a breath, picks up her fizzy drink and sips, so the last frame is frame one" },
];

export default {
  title: "why do we hiccup?",
  bpm: 120,
  // Annika at the share-first pace (format 2a: 3.5-3.7 words a second)
  voice: { lead: 0.35, gap: 0.12, wps: 3.5 },
  question: "why do we hiccup?",
  // deep rose body-light with warm gold; the pond in b5-b6 is the only green
  grade: { hue: 345, pull: 0.06, keep: [40, 110, 345], keepWidth: 34, satCap: 1, vibrance: 0.22, gamma: 0.95, shadow: 0.34, shadowEnd: 0.24, lift: 0.08 },
  beats: BEATS,
  meter: {
    label: "the hic", unit: " ms", start: 35, decimals: 0,
    segments: [
      // the hic in slow motion: the door shuts 35 ms after the breath starts (ledger C2)
      { at: "b2+0.2", over: 0.01, from: 35, to: 0, label: "slow motion" },
      { at: "b2+0.5", over: 2.4, to: 35, ease: "linear", label: "slow motion" },
      { at: "b2+3.0", over: 0.01, to: 35, label: "door shut" },
      // the rewind: her age falls to zero, then pregnancy weeks fall from 40 to the first hiccups (ledger C9)
      { at: "b7+0.2", over: 0.01, to: 9, unit: " yr", label: "age" },
      { at: "b7+0.4", over: 1.6, to: 0, unit: " yr", ease: "in", label: "age" },
      { at: "b7+2.1", over: 0.01, to: 40, unit: " wk", label: "pregnancy" },
      { at: "b7+2.2", over: 1.7, to: 9, unit: " wk", ease: "out", label: "pregnancy" },
      { at: "b8", over: 0.01, to: 9, unit: " wk", label: "first hiccups" },
      // the loop: back to frame one's value
      { at: "b14", over: 0.01, to: 35, unit: " ms", label: "the hic" },
    ],
    payoffAt: "b8",
  },
  cover: { at: 1.0 },
  publish: {
    source: "Whitehead et al., Clinical Neurophysiology 2019 (hiccups and newborn brain responses; fetal hiccups from 9 weeks, citing Pillai & James 1990 and de Vries & Fong 2006); Straus et al., BioEssays 2003; Howes, BioEssays 2012; Guinness World Records. See research/ledger.md.",
    instagram: {
      caption: "why do we hiccup? your diaphragm yanks in a breath and your vocal cords slam shut on it. you were already doing it 9 weeks into pregnancy. sources: whitehead et al., clinical neurophysiology, 2019; straus et al., bioessays, 2003",
      hashtags: ["hiccups", "humanbody", "science", "biology"],
    },
    tiktok: {
      caption: "why do we hiccup? you were already hiccuping 9 weeks into pregnancy. source: whitehead et al. 2019",
      hashtags: ["hiccups", "humanbody", "science", "learnontiktok"],
    },
    youtube: {
      title: "why do we hiccup?",
      description: "why do we hiccup? a hiccup is a sudden contraction of the diaphragm, and about 35 milliseconds later the vocal cords snap shut, which makes the sound. nobody has proved what it is for. hiccups show on fetal ultrasound from 9 weeks into pregnancy, and a 2019 study of 13 newborns found each hiccup set off responses in the brain, which may help it learn to feel its own breathing. another hypothesis traces the reflex to how tadpoles pump water over their gills.\nsources: Whitehead et al., Clinical Neurophysiology 2019; Straus et al., BioEssays 2003; Howes, BioEssays 2012; Guinness World Records (Charles Osborne, 1922-1990).",
      hashtags: ["hiccups", "science", "humanbody"],
    },
  },
  sound: {
    music: {
      style: "marimba", key: "D", mode: "major", seed: 61, level: -1, drums: "full",
      progression: ["I", "V", "vi", "IV"],
      sections: [
        { from: "b1", energy: 2 }, { from: "b3", energy: 3 }, { from: "b4", energy: 0 }, { from: "b5", energy: 2 },
        { from: "b7", energy: 3 }, { from: "b8", energy: 4 }, { from: "b9", energy: 2 }, { from: "b12", energy: 1 },
        { from: "b13", energy: 3 }, { from: "b14", energy: 2 },
      ],
    },
    // Library effects are placed on picture events at the scene stage. Planned events: a gulp and a hic on b1 (frame 1),
    // the slowed door clack on b2+3.0, the nerve zip in b3, the drop to near-silence at b4, pond plops in b5, the
    // rewind tape-spin in b7, the hic and the thunk at b8, three soft pulses per hic in b10, a held-breath hum in b12,
    // calendar flaps in b13.
    sfx: [],
  },
};
