// Normalize written tokens for speech, one token at a time, so every written
// word keeps its own spoken form (captions show "1919", the voice says
// "nineteen nineteen", and the word's timing covers both).
//
// Handles: pronunciation dictionary, money, percentages, ordinals, years,
// "January 15" style dates, decimals, thousands separators, number-word
// compounds ("50-foot"), common units after numbers, a few abbreviations.
// Anything ambiguous should be written out in script.md the way it is said.

const ONES = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen"];
const TENS = ["", "", "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"];
const SCALES = [[1e12, "trillion"], [1e9, "billion"], [1e6, "million"], [1e3, "thousand"]];
const MONTHS = new Set(["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december", "jan", "feb", "mar", "apr", "jun", "jul", "aug", "sep", "sept", "oct", "nov", "dec"]);
const SCALE_WORDS = new Set(["thousand", "million", "billion", "trillion"]);
const UNITS = {
  mph: "miles per hour",
  kph: "kilometres per hour",
  "km/h": "kilometres per hour",
  km: "kilometres",
  m: "metres",
  cm: "centimetres",
  mm: "millimetres",
  ft: "feet",
  in: null, // "in" is usually the word, never expand
  mi: "miles",
  kg: "kilograms",
  g: "grams",
  lb: "pounds",
  lbs: "pounds",
  t: "tonnes",
  "°c": "degrees Celsius",
  "°f": "degrees Fahrenheit",
  kw: "kilowatts",
  mw: "megawatts",
  gw: "gigawatts",
  kwh: "kilowatt hours",
  hz: "hertz",
  khz: "kilohertz",
  mhz: "megahertz",
  ghz: "gigahertz",
};
const ABBREV = {
  "Dr.": "Doctor",
  "Mr.": "Mister",
  "Mrs.": "Missus",
  "Ms.": "Miz",
  "Prof.": "Professor",
  "Gen.": "General",
  "Capt.": "Captain",
  "Lt.": "Lieutenant",
  "Sgt.": "Sergeant",
  "Jr.": "Junior",
  "Sr.": "Senior",
  "vs.": "versus",
  "e.g.": "for example",
  "i.e.": "that is",
  "etc.": "et cetera",
  "approx.": "approximately",
  "ca.": "circa",
};

/** Cardinal words for a non-negative integer. */
export function cardinal(n) {
  n = Math.floor(n);
  if (n < 20) return ONES[n];
  if (n < 100) return TENS[Math.floor(n / 10)] + (n % 10 ? `-${ONES[n % 10]}` : "");
  if (n < 1000) return `${ONES[Math.floor(n / 100)]} hundred` + (n % 100 ? ` ${cardinal(n % 100)}` : "");
  for (const [v, w] of SCALES) {
    if (n >= v) return `${cardinal(Math.floor(n / v))} ${w}` + (n % v ? ` ${cardinal(n % v)}` : "");
  }
  return String(n);
}

/** Ordinal words: 1 -> first, 21 -> twenty-first, 15 -> fifteenth. */
export function ordinal(n) {
  const words = cardinal(n);
  const m = /([a-z]+)$/.exec(words);
  const last = m[1];
  const irregular = { one: "first", two: "second", three: "third", five: "fifth", eight: "eighth", nine: "ninth", twelve: "twelfth" };
  const ord = irregular[last] || (last.endsWith("y") ? `${last.slice(0, -1)}ieth` : `${last}th`);
  return words.slice(0, -last.length) + ord;
}

/** Year words: 1919 -> nineteen nineteen, 1905 -> nineteen oh five, 2008 -> two thousand eight. */
export function year(n) {
  if (n >= 2000 && n < 2010) return cardinal(n);
  const hi = Math.floor(n / 100);
  const lo = n % 100;
  if (lo === 0) return `${cardinal(hi)} hundred`;
  return `${cardinal(hi)} ${lo < 10 ? `oh ${ONES[lo]}` : cardinal(lo)}`;
}

/** "2.3" -> "two point three"; "2,300" -> "two thousand three hundred". */
export function number(s) {
  const clean = s.replace(/,/g, "");
  if (!/^\d+(\.\d+)?$/.test(clean)) return s;
  const [int, frac] = clean.split(".");
  let out = cardinal(Number(int));
  if (frac) out += ` point ${[...frac].map((d) => ONES[Number(d)]).join(" ")}`;
  return out;
}

const split = (tok) => {
  const m = /^([“"'‘(\[]*)(.*?)([.,;:!?”"'’)\]…]*)$/.exec(tok);
  return { lead: m[1], core: m[2], trail: m[3] };
};

/**
 * Spoken forms for a token list. tokens: [{ text }]. dict: { written: spoken }.
 * Returns array of spoken strings, same length.
 */
export function normalizeTokens(tokens, dict = {}) {
  const parts = tokens.map((t) => split(t.text));
  const spoken = [];
  const appendNext = new Map();
  const lowerDict = Object.fromEntries(Object.entries(dict).map(([k, v]) => [k.toLowerCase(), v]));
  for (let i = 0; i < parts.length; i++) {
    const { lead, core, trail } = parts[i];
    const prev = i > 0 ? parts[i - 1].core.toLowerCase() : "";
    const next = i + 1 < parts.length ? parts[i + 1].core.toLowerCase() : "";
    const prevIsNumber = i > 0 && /^\$?[\d,]+(\.\d+)?$/.test(parts[i - 1].core);
    let s = null;
    let m;
    const full = parts[i].lead + core + parts[i].trail;
    if (dict[full] || dict[core]) s = dict[full] ? dict[full] : dict[core];
    else if (lowerDict[core.toLowerCase()]) s = lowerDict[core.toLowerCase()];
    else if (ABBREV[core + trail.slice(0, 1)] && trail.startsWith(".")) {
      s = ABBREV[core + "."];
      parts[i].trail = trail.slice(1);
    } else if ((m = /^\$([\d,]+(?:\.\d+)?)$/.exec(core))) {
      const words = number(m[1]);
      if (SCALE_WORDS.has(next)) {
        s = words;
        appendNext.set(i + 1, " dollars");
      } else s = `${words} dollars`;
    } else if ((m = /^([\d,]+(?:\.\d+)?)%$/.exec(core))) s = `${number(m[1])} percent`;
    else if ((m = /^(\d+)(st|nd|rd|th)$/i.exec(core))) s = ordinal(Number(m[1]));
    else if (/^\d{1,2}$/.test(core) && MONTHS.has(prev)) s = ordinal(Number(core));
    else if (/^\d{4}$/.test(core) && Number(core) >= 1100 && Number(core) <= 2099 && !UNITS[next] && !SCALE_WORDS.has(next)) s = year(Number(core));
    else if ((m = /^(\d[\d,]*(?:\.\d+)?)-([A-Za-z].*)$/.exec(core))) s = `${number(m[1])}-${m[2]}`;
    else if (/^\d[\d,]*(\.\d+)?$/.test(core)) s = number(core);
    else if (prevIsNumber && UNITS[core.toLowerCase()]) s = UNITS[core.toLowerCase()];
    spoken.push((s == null ? lead + core : lead + s) + parts[i].trail);
  }
  for (const [i, suffix] of appendNext) {
    if (i < spoken.length) {
      const { trail } = parts[i];
      spoken[i] = spoken[i].slice(0, spoken[i].length - trail.length) + suffix + trail;
    }
  }
  return spoken;
}
