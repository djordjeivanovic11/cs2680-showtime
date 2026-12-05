// The world kit: parametric, seeded, time-aware pixel assets. Import as
//   import * as kit from "<root>/toolkits/pixel-space/kit/index.js";
// Every draw function takes (g, ...position, { t, seed, ... }) and is a pure
// function of its arguments. See skills/world-builder/SKILL.md before adding
// assets, and keep `meta` current: it feeds the kit gallery.

import "./fonts/index.js";
import * as palettes from "./palettes.js";
import * as sprites from "./sprites.js";
import * as sky from "./sky.js";
import * as city from "./city.js";
import * as vehicles from "./vehicles.js";
import * as people from "./people.js";
import * as fx from "./fx.js";
import * as map from "./map.js";
import * as cards from "./cards.js";
import * as industry from "./industry.js";
import * as sea from "./sea.js";
import * as land from "./land.js";
import * as props from "./props.js";
import * as charts from "./charts.js";

export { palettes, sprites, sky, city, vehicles, people, fx, map, cards, industry, sea, land, props, charts };

/** Catalogue of every asset (name, tags, params) for the kit gallery. */
export const catalog = [sprites, sky, city, vehicles, people, fx, map, cards, industry, sea, land, props, charts].flatMap((m) => m.meta || []);

// Theatre stage machinery (flown props, cloths, cloud, rig, lamps, beams): appended.
import * as stage from "./stage.js";
export { stage };
catalog.push(...(stage.meta || []));

// Assembly chambers (hemicycle of lamp seats, desks in arcs, rostrum, gallery): appended.
import * as chamber from "./chamber.js";
export { chamber };
catalog.push(...(chamber.meta || []));

// Sets (TV studio, polling place, report card, thermometer, lesson car,
// portrait hall, office): appended. Their gallery names follow the module
// that re-exports them (props.*, charts.thermometer, vehicles.lessonCar*).
import * as sets from "./sets.js";
export { sets };
catalog.push(...(sets.meta || []));

// Paper (graph-paper sheet, fill-in reveal, pens, peel, wordmark) and compute
// (keycap, chat box, token tiles): appended for Pixel Paper, generic.
import * as paper from "./paper.js";
import * as compute from "./compute.js";
export { paper, compute };
catalog.push(...(paper.meta || []), ...(compute.meta || []));

// Lit pixel art: light ramps, glow, bloom, shaded volumes with faces, crowds; and the short-film
// HUD (on-screen plate and live meter, neutral and styled by params) for no-narration shorts.
import * as lit from "./lit.js";
import * as hud from "./hud.js";
export { lit, hud };
catalog.push(...(lit.meta || []), ...(hud.meta || []));

// 3D-to-pixel SDF renderer and its assets (cat, hand, jelly hero, crowd material): appended.
import * as sdf from "./sdf.js";
import * as sdfAssets from "./sdf-assets.js";
export { sdf, sdfAssets };
catalog.push(...(sdf.meta || []), ...(sdfAssets.meta || []));

// The tabby with a real face (righting-reflex rig, cone collar, cast) and small sitting-cat icons for counts (2026-11-12, cat-feet): appended.
import * as sdfCat from "./sdf-cat.js";
import * as catIcons from "./cat-icons.js";
export { sdfCat, catIcons };
catalog.push(...(sdfCat.meta || []), ...(catIcons.meta || []));

// Market folk with faces, bread with price stickers, a printing press with a face, wheelbarrows, banknote blocks and piles,
// and a 2D banknote flurry (2026-11-12, print-money): appended.
import * as sdfMarket from "./sdf-market.js";
export { sdfMarket };
catalog.push(...(sdfMarket.meta || []));

// A rigged wombat with a real face (gait, nudge, sniff, moods, x-ray shell), the wombat scat block, and an organic tunnel seen
// from inside (folds, squeeze wave, lengthwise stiff bands, a glowing mark) (2026-11-13, wombat-cubes): appended.
import * as sdfWombat from "./sdf-wombat.js";
import * as sdfTube from "./sdf-tube.js";
export { sdfWombat, sdfTube };
catalog.push(...(sdfWombat.meta || []), ...(sdfTube.meta || []));

// Playing cards: bendable cards with real pip layouts, court cards with faces and moods, lattice backs, piles; the Gilbert-Shannon-
// Reeds riffle and rising sequences (2026-11-13, card-shuffle): appended.
import * as sdfCards from "./sdf-cards.js";
export { sdfCards };
catalog.push(...(sdfCards.meta || []));

// A festive dinner table (roast turkey or chicken, platter, bowls, pie, candles, glass measuring tubes, table with cloth, chair),
// and molecule characters (amino acids with faces and side-chain hats, a membrane wall with carrier doors, red blood cells)
// (2026-11-13, turkey-sleepy): appended.
import * as sdfFeast from "./sdf-feast.js";
import * as sdfMolecules from "./sdf-molecules.js";
export { sdfFeast, sdfMolecules };
catalog.push(...(sdfFeast.meta || []), ...(sdfMolecules.meta || []));

// Hoofed animals with faces (zebra, bay horse with a striped coat, Japanese Black cow that can be painted with stripes) and a biting fly
// (2026-11-13, zebra-stripes): appended.
import * as sdfHoofed from "./sdf-hoofed.js";
import * as sdfFly from "./sdf-fly.js";
export { sdfHoofed, sdfFly };
catalog.push(...(sdfHoofed.meta || []), ...(sdfFly.meta || []));

// The axolotl: a smiling aquatic salamander with feathery external gills and four small legs, poseable leg length for
// regeneration close-ups (2026-11-14, axolotl-leg): appended.
import * as sdfAxolotl from "./sdf-axolotl.js";
export { sdfAxolotl };
catalog.push(...(sdfAxolotl.meta || []));
