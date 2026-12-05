# The kit: ready-made objects from 107 films

Every film the studio made added what it needed to a shared kit, so a new film starts with hundreds of objects
already drawn. Every asset is code: parametric (size, colour, pose, expression), seeded (the same seed always
draws the same thing) and time-aware (it moves with `t`), so one asset gives many variations. Import it from
`toolkits/pixel-space/kit/index.js` (2D) or the `kit/sdf-*.js` file (3D).

![15 films, each with its own 3D hero](docs/films-3d-showcase.jpg)

*Stills from 15 of the films, showing 3D heroes and sets from the kit below.*

## 2D pixel art: 288 assets

Flat pixel art in the spirit of 8-bit and 16-bit games: skies, land, sea, cities and landmarks, buildings and
interiors, vehicles, people and crowds, props (desks, TVs, newspapers, ballots, gauges, signs), charts and meters,
maps, cards, badges and effects. The full catalogue, every asset drawn with its default parameters:
[`docs/kit-2d-catalog.png`](docs/kit-2d-catalog.png). Redraw it, or any part of it, yourself:

```bash
node toolkits/pixel-space/tools/kitsheet.mjs                         # every asset -> toolkits/pixel-space/tools/out/kit/catalog.png
node toolkits/pixel-space/tools/kitsheet.mjs --only props,vehicles   # one family
node toolkits/pixel-space/tools/kitsheet.mjs --palette daylight      # in another palette
```

Palettes (`kit/palettes.js`): `nightCity`, `daylight`, `goldenHour`, `dusk`; a film can define its own.

## 3D objects: 75 modules

Lit 3D models drawn with signed distance fields (`kit/sdf.js`) and shaded as pixel art: animals with faces and
rigs, people, body parts and cells, vehicles, rooms, landscapes and skies. Each was built for a film and drawn
from real references; most take pose and expression parameters.

| Module | What it draws |
|---|---|
| `sdf-airfield` | A disused wartime airfield turned weekend racetrack: two long parallel asphalt runways with faded threshold bars, painted numbers and centreline... |
| `sdf-airliner` | A twin-engine wide-body airliner whose wings bend: a round fuselage with a tapered nose and cockpit windows, a row of cabin windows, swept tapered... |
| `sdf-assets` | Parametric 3D assets: rigged creatures, hands, cells, crowd agents |
| `sdf-axolotl` | An axolotl: a pale pink salamander with a wide flat head, a long smile, two small dark eyes set wide, three feathery gill stalks a side (each a... |
| `sdf-bamboo` | Bamboo: a misty mountain bamboo grove as a sky function (layers of culms fading into mist, leaf sprays, sun shafts that can sweep), near culms as... |
| `sdf-banknote` | A generic paper banknote with a face |
| `sdf-bathroom` | A sunny tiled bathroom: tiled walls with a window of warm daylight, a tiled floor, a clawfoot bathtub with brass feet, clear bath water that tints... |
| `sdf-bathtoys` | Floating bath toys: a duck, a beaver, a turtle and a frog, each a soft hollow-plastic toy with a painted face (eyes and lids from kit faceLayer)... |
| `sdf-beetle` | A bombardier beetle, drawn after a Brachinus bombardier beetle: a small oval beetle about 1 cm long, an orange head, pronotum (the "neck shield")... |
| `sdf-birds` | A perched owlafter real owl anatomy (great horned owl): a pear-shaped body whose shoulders melt into a broad round head (no neck, no collar), a... |
| `sdf-bodytilt` | Tilt any SDF object (a rig from kit/sdf-crew.js, sdf-chibi.js, ...) as a whole about a pivot, so a person can lean back, fall, lie down or spin... |
| `sdf-brain` | A human brain in lateral view: a pink cerebrum with wormy folds (ridged noise cut into the surface), a frontal bulge, a temporal lobe, a lateral... |
| `sdf-car` | A car, inside and out: carInterior() is the driver's corner of a car's cabin (a bucket seat with stitched channels, headrest, the door-side... |
| `sdf-cards` | Playing cards: a card that bends (riffles, bridges, flicks), faces with real pip layouts, corner indices and court cards with faces (king, queen... |
| `sdf-cargoship` | A container ship and a loose shipping container |
| `sdf-cat` | A rigged 3D cat with a real face |
| `sdf-chameleon` | A pygmy chameleon: a leaf-shaped Rhampholeon-style pygmy chameleon perched on a twig: a tall flat body with a crest of dorsal spines, a pointed... |
| `sdf-chibi` | A chibi person: a big round head with an expressive face (kit faceLayer), hair with a bun or a bob, a padded jacket with a scarf, trousers and... |
| `sdf-cockpit` | An early glass airliner cockpit, about a 1982-85 Boeing 757/767 flight deck, with the power out or on: six CRT displays (per pilot an attitude... |
| `sdf-coin` | Coins: a minted coin with raised relief on both faces, a reeded edge and a raised rim; a tumbling-coin pose that follows real torque-free motion... |
| `sdf-contestant` | A game-show contestant: a kid of about ten seen from the waist up (behind a podium, a desk, a counter, a window), with round glasses, hair in two... |
| `sdf-crew` | A whole-body person: a work crew member (hard hat, hi-vis vest with reflective bands, work trousers, boots) or, with another look, a passenger in... |
| `sdf-dna` | A DNA double helix: two sugar-phosphate backbones twisting round a vertical axis with base pair rungs between them (each rung in two coloured... |
| `sdf-dog` | A rigged 3D dog with a real face |
| `sdf-dogyawn` | A yawning dog:, Why Arcade "contagious-yawn"): kit/sdf-dog.js with a real jaw |
| `sdf-earth` | The Earth seen from space, as a render3d sky: an analytic ray-sphere Earth with hand-drawn continents (coarse atlas polygons, rastered once)... |
| `sdf-elephant` | A rigged 3D African elephant with a real face |
| `sdf-eye` | Eyes: a real 3D eyeball with a detailed iris (radial stroma fibres, the collarette, crypts, a dark limbal ring, a pupil that can widen and narrow... |
| `sdf-eyeball` | A cut-open vertebrate eyeball: a section through the eye along its axis, so the layers can be shown working |
| `sdf-face` | A friendly kid, built for faces seen from mid distance: a stylised head with real 3D eyes in sockets (kit/sdf-eye.js eyeMaterial: the iris follows... |
| `sdf-facewall` | A wall of round faces: a cols x rows grid of people (round heads with hair, shoulders in pastel shirts, a face painted on the front) where each... |
| `sdf-feast` | Parametric 3D props for a festive dinner table: a roast bird (turkey or chicken), a serving platter, a lit candle in a brass stick, a glass... |
| `sdf-ferry` | An old harbour steam ferry: a long low hull with a sheer and a rubbing strake, a main deck house with a row of windows, an open upper deck with a... |
| `sdf-fish` | A rigged bony fish (teleost) |
| `sdf-fly` | A biting fly (horsefly / stable fly): banded abdomen, big green compound eyes, two glassy wings, six legs |
| `sdf-flyover` | The ground seen from an airliner's altitude at a low evening sun: a ground plane whose material paints, in one pass, a land of three kinds and a... |
| `sdf-garden` | A sunny flower garden: a garden sky by view direction (blue sky, soft clouds, a far hedge with blossoms, dusk and night with stars), a lawn... |
| `sdf-gasgiant` | Gas giants, ring systems, toy planets and cut-open balls that are NOT in space: a banded planet with a face and its ring system as one SDF object... |
| `sdf-giraffe` | A rigged 3D giraffe with a real face, plus its cutaway anatomy |
| `sdf-globe` | A small, bright, tilted Earth diagrams: the same hand-drawn continents as kit/sdf-earth.js, drawn on a ball that can sit anywhere, spin about ANY... |
| `sdf-greenland-shark` | A rigged 3D Greenland shark (Somniosus microcephalus) with a face |
| `sdf-hands` | A posable human hand with a forearm, a striped sleeve and a wristwatch |
| `sdf-hoofed` | Rigged 3D hoofed animals with real faces: a zebra, a plain bay horse and a Japanese Black cow share one parametric build (, Why Arcade... |
| `sdf-hummingbird` | A hummingbird, drawn after a male broad-tailed hummingbird (Selasphorus platycercus): a compact torso with a full chest, a round head (enlarged a... |
| `sdf-lakeice` | A frozen lake: clear black lake ice with white gas bubbles frozen inside it at many depths (seen through the ice with parallax, so they sit IN the... |
| `sdf-livingroom` | A lived-in living room, plus the props a pet film needs: the room shell (back wall with a doorway into a second room, a side wall with a sunny... |
| `sdf-market` | Parametric 3D assets: toy-scale townsfolk with faces, bread, a printing press with a face, a wheelbarrow, stacks of banknotes, and a 2D banknote... |
| `sdf-meteor` | Meteors: a meteoroid grain with a face that heats and boils, the glowing gas it sheds, the air molecules that hit it, and two screen-space helpers... |
| `sdf-microbes` | Microbes with faces: a crowd of soft single cells (round cocci, capsule rods, chains of beads) with dot faces that chew, puff, blink and look... |
| `sdf-molecules` | Molecule characters: amino acids as round little heroes with faces, each wearing its own side chain as a hat (tryptophan's two fused rings... |
| `sdf-panda` | A rigged 3D giant panda with a real face |
| `sdf-paperfold` | A sheet of paper being folded in half again and again: the stack after k folds (2^k layers, a rounded block whose edges show the layer lines)... |
| `sdf-planet` | Planets, stars and suns in space: a lit planet ball with a surface look (cratered rock, banded cloud deck, ice, ocean world), an optional... |
| `sdf-reindeer` | A rigged 3D reindeer (Rangifer tarandus) with a real face |
| `sdf-retina` | The inside of an eye |
| `sdf-retractor` | A seat-belt retractor (an emergency-locking reel) as a cutaway: the steel frame, the spool with the belt wound on it (its roll grows and shrinks... |
| `sdf-rocket` | A generic stainless-steel orbital rocket stage and a catch tower: no brand, no markings |
| `sdf-scarab` | A dung beetle (scarab), drawn after photos of Onthophagus taurus on Wikimedia Commons: a compact, broad oval beetle, matte black; a big domed... |
| `sdf-sea` | An open sea: a flat ground plane whose material shades a moving wave field (normals from a sum of travelling waves with deep-water speeds), so the... |
| `sdf-shrew` | A shrew: drawn after the Etruscan shrew (Suncus etruscus), the smallest mammal by mass, and fit for any small shrew |
| `sdf-sky` | A dusk-to-night sky: an elevation gradient that slides from a warm dusk (gold at the horizon, rose, warm brown, warm ink) to night (warm ink, a... |
| `sdf-sparks` | Friction sparks and smoke for a metal-on-concrete scrape (a nose sliding on a runway, a car's exhaust dragging, a hull on rock), for scenes... |
| `sdf-starling` | A common starling (Sturnus vulgaris), in winter plumage: a compact, short-tailed body with a full chest, a round head (enlarged a little so a face... |
| `sdf-station` | A space station modelled on the International Space Station, simplified for the eye: a long lattice truss carrying four pairs of big... |
| `sdf-statue` | A robed colossus: a standing figure in a long draped robe with vertical folds and a diagonal sash, one arm raised high holding a torch with a... |
| `sdf-toad` | A common toad: a squat warty olive-brown toad with a wide head, big bulging golden eyes with horizontal pupils and lids, a wide mouth that opens... |
| `sdf-tongue` | A human tongue and a taste bud, drawn from references (Wikimedia Commons: "Human tongue taste papillae.svg", "Taste bud.svg", "Child tongue.jpg"... |
| `sdf-tube` | An organic tunnel, seen from inside: a gut, a vein, a burrow, a pipe |
| `sdf-turn` | Turn any render3d sdfObject by a 3x3 rotation about its own origin, so a rig that only knows a yaw (a person, an animal) can stand on a globe, lie... |
| `sdf-underwater` | Under the sea: the open-water "sky" seen from inside the sea (bright toward the surface, deep toward the bottom, Snell's window and the sun's blur... |
| `sdf-whale` | A rigged 3D rorqual whale (blue whale by default) with a face |
| `sdf-winter` | A snowy winter night: snow-laden spruce trees (one tree or a whole forest by domain repetition), a small cabin with a snow-covered pitched roof... |
| `sdf-winterwear` | Winter clothes for the crew rig (kit/sdf-crew.js): a parka look (puffy coat, dark trousers, snow boots), a hood pulled up with a fur trim round... |
| `sdf-wombat` | A rigged 3D wombat with a real face |
| `sdf-woodfrog` | A wood frog (Lithobates sylvaticus), rebuilt as the classic SITTING frog from five Wikimedia Commons photographs... |

Two helpers apply to any 3D object: `sdf-turn` (rotate it) and `sdf-bodytilt` (lean, fall or lie a person down).

## Transitions

Between scenes (`runtime/transitions.js`), all in pixel space, never a soft blend:

| Name | What it does |
|---|---|
| `cut` | hard cut (also match cuts: the match is in the art) |
| `dissolve` | Bayer 8x8 ordered dither, no off-palette colours |
| `iris` | the next scene opens in a pixel circle from a point |
| `whip` | both scenes rush sideways with row streaks |
| `dive` | the camera flies into a rectangle of one scene until it becomes the next |
| `surface` | the reverse of `dive` |

## Adding to the kit

Ask Claude to use the `world-builder` skill: it draws a new asset as a general, parametric, seeded part of the
kit (with a `meta` entry and a demo cell for the catalogue), renders it and checks it, so the next film can use it.
