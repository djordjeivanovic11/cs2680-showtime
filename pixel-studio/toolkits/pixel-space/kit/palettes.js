// Palettes. Keys are semantic, not decorative (see pixel-art-bible.md):
// K ink, Y accent, O data 1, C data 2, R alarm, G/L fix and good.
// Single-character keys keep sprite rows readable.
//
// Every kit palette carries EVERY key below, so any kit asset draws under
// any palette and a film recolours the whole world by deriving one.
// `KEYS` is the list; `assertComplete(p)` checks a palette against it.
//
// Key roles (nightCity is the reference night grade, daylight the day one):
//   ink        K
//   sky        N top, B middle band, n horizon (and far silhouettes / haze)
//   built      u wall / building, v its lit edge
//   map        M lightbox or sea base of a map, g block / land, j block edge
//   neutrals   W cream white, w light grey, m metal, c concrete / asphalt, a asphalt dark
//   warm light Y ACCENT, y dim warm (lit windows, ochre, wheat), l pale glow
//   data       O DATA 1 / o dark, C DATA 2 / i dark   (never regraded by a film)
//   alarm      R ALARM / r dark                         (the one thing going wrong)
//   good       G FIX / t dark, L fix highlight          (the remedy; money that helps)
//   cloth      b vehicle body cream, p cool light cloth, q cool cloth shade, h cool highlight,
//              z workwear blue (overalls, boiler suits), Z its shade
//   extras     P purple, k pink (pennants, signs, neon; small doses)
//   wood       D wood, d wood dark
//   green      J foliage in sun, f grass, F grass dark
//   clay       T roof tile / brick, Q its shade
//   water      S water, s deep water
//   hero       H hero body, E hero shade, e hero highlight, x heater glow
//              (the hero's own colours: used for the film's hero object only)
//   regions    5 6 7 8 9 0: six categorical fills for map regions, ordered so
//              that 5..0 read apart as neighbours; one value band under the data
//   skin       1 light, 2 medium, 3 brown, 4 deep
//
// Added 2026-11 (films/lab/yugo world bible): B, J, T, Q, S, s, H, E, e, x and
// the region keys 5-0. nightCity received night values for each. Added in
// the yugo polish pass: z / Z (workwear blue, so overalls never read as a
// lab coat or a shirt).

import { definePalette } from "../runtime/palette.js";

/** Every key a kit palette must define. */
export const KEYS = [
  "K", "N", "B", "n", "u", "v", "M", "g", "j", "W", "w", "m", "c", "a", "Y", "y", "l",
  "O", "o", "C", "i", "R", "r", "G", "t", "L", "b", "p", "q", "h", "z", "Z", "P", "k", "D", "d",
  "J", "f", "F", "T", "Q", "S", "s", "H", "E", "e", "x", "5", "6", "7", "8", "9", "0",
  "1", "2", "3", "4",
];

/** Throw if a palette lacks any kit key (run by films and the swatch tool). */
export function assertComplete(p) {
  const missing = KEYS.filter((k) => !p.keys.includes(k));
  if (missing.length) throw new Error(`palette ${p.name} lacks keys: ${missing.join(" ")}`);
  return p;
}

/** The Pixel Quest night palette (the house's first world), completed with every kit key. */
export const nightCity = definePalette(
  {
    K: "#0d0b1a", // ink: every outline, text panels
    N: "#11132e", // night sky, top
    B: "#161a3a", // night sky, middle band
    n: "#1b1f47", // night sky, horizon; far silhouettes
    u: "#2a3064", // buildings
    v: "#3d4688", // building lit edge
    M: "#0f2442", // map lightbox base (backlit)
    g: "#142d4c", // map city block
    j: "#1f4370", // map block edge
    W: "#f4f1e8", // cream white: stops, text, highlights
    w: "#b9bccb", // light gray: small print, metal light
    m: "#6b6f88", // metal
    c: "#3a3d55", // concrete / asphalt
    a: "#25283b", // asphalt dark, tile joints
    Y: "#ffd447", // ACCENT: emphasis, light sources
    y: "#b8892a", // dim warm: lit windows
    l: "#ffe9a3", // pale glow
    O: "#ff9a3c", // DATA 1
    o: "#9c561d", // data 1 dark
    C: "#4fd6e8", // DATA 2
    i: "#1f7f8f", // data 2 dark
    R: "#ff5a5f", // ALARM
    r: "#972b35", // alarm dark
    G: "#2bb58f", // FIX / good / livery
    t: "#1a7259", // livery dark
    L: "#a8f07a", // fix highlight
    b: "#e6dec6", // vehicle body cream
    p: "#9aa3c4", // cool light cloth
    q: "#69719a", // cool cloth shade
    h: "#cfd5ea", // cool highlight
    z: "#3a5aa6", // workwear blue (overalls)
    Z: "#25386e", // workwear shade
    P: "#b07de6", // purple accent
    k: "#ff8fa8", // pink accent
    D: "#8a5a34", // wood
    d: "#5a3820", // wood dark
    J: "#2f6d48", // foliage catching lamp light
    f: "#24583c", // grass / park
    F: "#173d2b", // grass dark
    T: "#6a2f3a", // roof tile / brick at night
    Q: "#3d1f33", // tile / brick shade
    S: "#173a6b", // water under night sky
    s: "#0d2347", // deep water
    H: "#d8382e", // hero body (night)
    E: "#7a1c2a", // hero shade
    e: "#ff7a5a", // hero highlight (lamp catch)
    x: "#ff8c1a", // heater glow: hot lines, embers, filaments
    5: "#3f8a4a", // region 1 (green)
    6: "#a8743a", // region 2 (apricot)
    7: "#6f4fa0", // region 3 (lilac)
    8: "#a04a4a", // region 4 (coral)
    9: "#2f8a80", // region 5 (aqua)
    0: "#9a9a3a", // region 6 (lemon)
    1: "#f2c19a", // skin, light
    2: "#c98d68", // skin, medium
    3: "#9a6440", // skin, brown
    4: "#5c3a22", // skin, deep
  },
  "night-city",
);

/**
 * Daylight: the house's day palette. A clear midday under a deep blue sky,
 * hue-shifted ramps (cool violet shadows, warm cream highlights), saturated
 * enough for the vivid look; distance reads by fading toward the horizon
 * blue (u/v and n), never by greying out. Data, alarm and fix keep the same
 * hues as nightCity so a chart means the same thing in any light.
 */
export const daylight = definePalette(
  {
    K: "#1b1230", // ink: outlines, text panels; a deep violet, never pure black
    N: "#2361d1", // sky top: deep cobalt
    B: "#4a96ec", // sky middle band (dithered between N and n)
    n: "#a6dcf7", // sky at the horizon; the haze far hills fade into
    u: "#6f86c4", // distant buildings and far hills: blue-violet aerial haze
    v: "#a3b5e6", // their lit edge
    M: "#1f5a96", // map sea / map base
    g: "#e9d9ae", // map land (paper cream)
    j: "#b49a6a", // map land edge, coastline shade
    W: "#fff8e6", // cream white: paper, labels, the brightest neutral
    w: "#cfcbe0", // light grey: small print, chrome, concrete in sun
    m: "#8c89aa", // metal, steel girders (cool)
    c: "#5c5878", // asphalt, concrete in shade
    a: "#3b3754", // dark asphalt, tile joints, deep shadow
    Y: "#ffd23f", // ACCENT: the sun, light sources, "look here"
    y: "#dc9e3c", // warm ochre: wheat, sunlit wood, warm shade of gold
    l: "#fff1b3", // pale glow: sun halo, glints, lamp bloom
    O: "#ff8a2a", // DATA 1: the primary series ("ours", the hero's numbers)
    o: "#a8521a", // data 1 dark
    C: "#3fcfe6", // DATA 2: the contrast series ("theirs", the baseline)
    i: "#1d7f99", // data 2 dark
    R: "#ff4466", // ALARM: rosier than the hero red, reserved
    r: "#9a2340", // alarm dark
    G: "#22b88a", // FIX / good: the remedy, dollars that help
    t: "#137058", // fix dark
    L: "#b6f27a", // fix highlight
    b: "#f0e4c4", // vehicle body cream
    p: "#a5b4e0", // cool light cloth: shirts, denim light
    q: "#6c78ae", // cool cloth shade: denim, suits
    h: "#dfe8fb", // cool highlight: glass glare, chrome catch
    z: "#3c68cc", // workwear blue: overalls and boiler suits (never near-white)
    Z: "#26428c", // workwear shade
    P: "#9b62e6", // purple: pennants, neon, 80s accents (small doses)
    k: "#ff86b6", // pink: pennants, signage, big-hair 80s (small doses)
    D: "#b8743c", // wood: crates, desks, poles
    d: "#6e4224", // wood dark
    J: "#97d24c", // foliage in full sun
    f: "#4c9c3c", // grass, hills
    F: "#2b6a3c", // grass dark, tree shade
    T: "#d4623e", // clay: terracotta roof tiles, red brick
    Q: "#8e3534", // clay shade
    S: "#2a9ad6", // water
    s: "#17609e", // deep water, wave troughs
    H: "#e8402a", // hero body: a warm vermilion red, distinct from alarm R
    E: "#8c1f26", // hero shade
    e: "#ff9a6a", // hero highlight (sun catch on the roof edge)
    x: "#ff8c1a", // heater glow: the defroster lines, sparks, molten metal
    5: "#a6e08a", // region 1: mint green (pastel fills, a value band under data)
    6: "#f7c873", // region 2: apricot
    7: "#c7a0f0", // region 3: lilac
    8: "#f59a8c", // region 4: coral
    9: "#7fd6c8", // region 5: aqua
    0: "#e6e46a", // region 6: lemon
    1: "#f6c8a2", // skin, light
    2: "#d0956c", // skin, medium
    3: "#9e6642", // skin, brown
    4: "#5e3b24", // skin, deep
  },
  "daylight",
);

/**
 * Golden hour: daylight graded warm, low sun. Sky deepens, the horizon goes
 * gold, shadows turn violet. For harvest fields, warm towns, send-offs.
 */
export const goldenHour = daylight.derive(
  {
    N: "#2d4fb8", // sky top, deeper as the sun drops
    B: "#6f8fe0", // middle band, cooling to lavender
    n: "#ffd89a", // gold horizon
    u: "#8a7ab8", // far hills in violet haze
    v: "#c9a6c8", // their lit edge, rose
    w: "#e0cdb8", // warm light grey
    m: "#9a86a0", // metal, warm
    c: "#6a5a76", // asphalt in warm light
    a: "#433452", // violet shadow
    y: "#e8a43a", // ochre, wheat in low sun
    J: "#b8d84a", // foliage, lit gold-green
    f: "#5aa03a", // grass
    F: "#2f6a40", // grass shade
  },
  "golden-hour",
);

/**
 * Dusk: the sun just down. A saturated violet-to-rose sky, cool blue
 * ground, lights coming on. Bright enough to stay out of colorcheck's DARK
 * band; for melancholy, never grey mud.
 */
export const dusk = daylight.derive(
  {
    K: "#160e28", // ink
    N: "#2b2a78", // sky top: indigo
    B: "#5a3f9a", // middle band: violet
    n: "#ef8a9a", // rose horizon
    u: "#5a5aa0", // far hills, buildings in blue shadow
    v: "#8d7cc4", // lit edge: lavender
    W: "#f6eef6", // cream, slightly rose
    w: "#bab2d4", // light grey
    m: "#7e78a4", // metal
    c: "#4c4874", // asphalt
    a: "#2f2b52", // dark asphalt
    y: "#d29a48", // lit windows
    f: "#3f8070", // grass going teal
    F: "#265452", // grass dark
    J: "#6aa880", // foliage, last light
    T: "#b0544e", // roof tile at dusk
    Q: "#6a3046", // tile shade
    S: "#3d64b8", // water reflecting the sky
    s: "#283c84", // deep water
    z: "#3a5cb8", // workwear blue at dusk
    Z: "#262f78", // workwear shade
  },
  "dusk",
);

[nightCity, daylight, goldenHour, dusk].forEach(assertComplete);
