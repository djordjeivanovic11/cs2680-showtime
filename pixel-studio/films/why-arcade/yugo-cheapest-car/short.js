// "why did america's cheapest car vanish?": the beat sheet, the live meter and the sound plan (Why Arcade; frames and code only).
// 108 BPM (one music beat = 0.556 s, a bar = 2.22 s). Annika tells the whole film; the words on screen are
// keys only (the question from frame one, the live number, a few labels drawn in scenes/art.js). Every claim is in research/ledger.md.
// Spine: a brand-new car for $3,990 looks as if it died of its own jokes, but the year the reviews came out its importer sold 35,959
// and could not get enough, because what ended it was supply: its parts came from all over one country, the country came apart,
// the maker left America by April 1992 and the UN import ban followed. The car itself outlasted the country.
import VOICE_D from "./audio/voice-durations.js";
import SFX from "./audio/sfx.js";

const VOICE = { durations: VOICE_D.durations, lead: 0.2, gap: 0.2 };
export const BEATS = [
  { id: "b1", beats: 10, plate: ["why did america's", "cheapest car *vanish*?"], say: "In 1985, America got a brand-new car for under four thousand dollars.", sayAt: 0.5,
    scene: "frame one: a small red hatchback bounces onto a sunny dealer's lot under strings of pennants, a white price card in its windscreen, its driver grinning; a queue of buyers behind a rope turns to look; low three-quarter view, then a cut to the queue as the car rolls past them" },
  { id: "b2", beats: 9, plate: [], say: "The Yugo, from Yugoslavia. Orders ran thousands ahead of the ships.", sayAt: 0.2,
    scene: "from above the lot: the car parks at the showroom door, the buyers crowd round it and hop, a second and a third car roll in behind; label 'yugo gv, 1985'; then down the queue, which runs out of frame" },
  { id: "b3", beats: 10, plate: [], say: "Then came the jokes. People said it doubled in value when you filled the tank.", sayAt: 0.15,
    scene: "the car at a petrol pump, the pump's drum of digits spinning; cut to the car head-on and low: 'ha' marks pop round it, it sinks on its springs and its lamps dim; label 'the joke'" },
  { id: "b4", beats: 8, plate: [], say: "But in 1986, dealers still couldn't get enough.", sayAt: 0.2,
    scene: "the dock: a red-hulled ship at a quay, its ramp down, red cars driving off in a stream toward the camera and parking in rows; the camera cranes up as the rows fill and the meter counts" },
  { id: "b5", beats: 6, plate: ["*35,959* sold", "in one year"], src: "yugo america, via upi, 1987",
    scene: "the number lands: from high over the quay, red cars in rows to the horizon, the ship small beside them; the square hops" },
  { id: "b6", beats: 8, plate: [], say: "Bad reviews hurt sales, but they aren't what ended it.", sayAt: 0.2,
    scene: "the factory hall: a line of red body shells moving under hanging lamps; the camera pushes in on one finished car on a stand" },
  { id: "b7", beats: 12, plate: [], say: "Its seats came from Kosovo, its plastic from Croatia, and other parts from Slovenia and Serbia.", sayAt: 0.15,
    scene: "the car comes apart in the air: the seats float out to one side, the bumpers and the dashboard to another, the engine and the wheels to a third, the shell stays; a label and a leader for each: 'seats: kosovo', 'plastic: croatia', 'other parts: slovenia, serbia'" },
  { id: "b8", beats: 18, plate: [], say: "Then Yugoslavia broke apart. The historian Jason Vuic says you couldn't put the car together, just like you couldn't put the country back together.", sayAt: 0.2,
    scene: "from above: the hall's floor splits along dark seams into slabs that drift apart, each carrying its parts away from the shell; the hanging lamps go out one by one and the line of shells stops; label '1991-92', then the quote's credit 'jason vuic, historian'" },
  { id: "b9", beats: 19, plate: [], say: "By April 1992 the maker had left America, unable to promise a steady supply. Weeks later, the United Nations banned imports from Serbia and Montenegro.", sayAt: 0.15,
    scene: "the same quay, grey and empty: no ship, painted bays with nothing in them, one last red car, gulls; label 'april 1992'; then a striped barrier comes down across the quay road in front of the car; label 'un resolution 757, 30 may 1992'" },
  { id: "b10", beats: 18, plate: [], say: "The car outlasted its country. In 2010, a 1991 Yugo carried a radio host past the White House, and didn't break down.", sayAt: 0.2,
    scene: "a bright avenue: the red car trundles past a white house with columns behind a fence, its driver grinning, a passer-by waving; label 'washington, 2010'; cut to the car head-on, lamps bright" },
  { id: "b11", beats: 3, plate: [], scene: "back to frame one exactly (the loop)" },
  { id: "b12", beats: 7, plate: [], scene: "close (overlay)" },
];

export default {
  title: "why did america's cheapest car vanish?",
  bpm: 108,
  voice: VOICE,
  question: "why did america's cheapest car vanish?",
  // one dominant hue: the car's own red (a blue-leaning cherry, clear of the brand's orange vermilion); kept: cream and gold light,
  // the teal of glass and sea, the olive of grass
  grade: { hue: 356, pull: 0.06, keep: [40, 185, 95, 12], keepWidth: 30, ban: [262, 325], banTo: 350, satCap: 0.95, vibrance: 0.2, gamma: 0.97, shadow: 0.3, shadowEnd: 0.22, lift: 0.07 },
  beats: BEATS,
  meter: {
    label: "price, 1985", unit: "", start: 0, decimals: 0, text: "$3,990",
    segments: [
      { at: "b4+0.5", over: 3.9, from: 0, to: 35959, ease: "inOut", label: "sold in 1986", text: null },
      { at: "b11", over: 0.01, from: 35959, to: 35959, label: "price, 1985", text: "$3,990" },
    ],
    payoffAt: "b5+0.2",
  },
  cover: { at: 1.0 },   // before the "reconstruction" tag comes in (1.2 s), so the cover carries only the picture and the question
  publish: {
    source: "UPI, \"Yugo says 1986 sales hampered by availability\" (6 January 1987); UPI, \"More Yugos arrive for U.S. sale\" (21 November 1985); Chicago Tribune, \"Yugo Backs Out Of U.S. As Civil War Takes Toll\" (21 April 1992); NPR, Guy Raz with Jason Vuic (13 March 2010); UN Security Council Resolution 757 (30 May 1992). See research/ledger.md.",
    instagram: { caption: "why did america's cheapest car vanish?\nthe yugo cost $3,990 new and became a national joke, but in 1986 its importer sold 35,959 and couldn't get enough. its seats came from kosovo, its plastic from croatia. when yugoslavia broke apart, so did the supply.\nsource: upi, 1987; chicago tribune, 1992; npr, 2010", hashtags: ["yugo", "cars", "history", "carhistory"] },
    tiktok: { caption: "why did america's cheapest car vanish? the $3,990 yugo sold 35,959 in 1986. the jokes didn't end it. its country coming apart did. sources: upi 1987, chicago tribune 1992, npr 2010", hashtags: ["yugo", "cars", "history", "learnontiktok"] },
    youtube: { title: "why did america's cheapest car vanish?", description: "why did america's cheapest car vanish? the yugo went on sale in the united states in 1985 at $3,990. it became a punch line, yet in 1986 its importer said it sold 35,959 and could not get enough cars. the seats were made in kosovo, the plastic in croatia, other parts in slovenia and serbia. when yugoslavia broke apart the maker could no longer promise a steady supply, and by april 1992 it had left the american market; the un banned imports from serbia and montenegro on 30 may 1992.\nsources: UPI (21 November 1985; 6 January 1987); Chicago Tribune (21 April 1992); NPR, Guy Raz with Jason Vuic (13 March 2010); UN Security Council Resolution 757; U.S. Department of State, \"The Breakup of Yugoslavia, 1990-1992\".", hashtags: ["yugo", "cars"] },
  },
  sound: {
    music: {
      // code-composed (no generated music): a bouncy showroom tune that thins out for the factory and the quay and comes back for 2010
      style: "bounce", key: "E", mode: "major", progression: ["I", "vi", "IV", "V"], seed: 86, level: -3, drums: "soft",
      sections: [
        { from: "b1", energy: 3 }, { from: "b3", energy: 2 }, { from: "b4", energy: 3 }, { from: "b5", energy: 1 }, { from: "b6", energy: 2 },
        { from: "b8", energy: 1 }, { from: "b9", energy: 1 }, { from: "b10", energy: 3 }, { from: "b11", energy: 3 },
      ],
    },
    sfx: SFX,
  },
};
