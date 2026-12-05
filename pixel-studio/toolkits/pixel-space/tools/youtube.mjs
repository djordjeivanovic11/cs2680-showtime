// Upload metadata: <film>/out/youtube.md (spec §6, references/qa.md item 10).
//
//   node toolkits/pixel-space/tools/youtube.mjs <film-dir>               # chapters from audio/timing.json
//   node toolkits/pixel-space/tools/youtube.mjs <film-dir> --wpm         # no timing yet: ESTIMATED chapters at voice.json wpm
//   node toolkits/pixel-space/tools/youtube.mjs <film-dir> --wpm 142     # ... at 142 wpm
//   options: --duration <s> (video length; default: ffprobe out/film.mp4, else timing), --out <file>
//
// Writes 3 title options, the description (summary, chapters, sources line,
// links, the ledger's full source list), the chapter table, tags, the
// synthetic-media setting and, when the sources do not fit the description, a
// pinned-comment block. Prints problems and exits 1 on any; the file is still
// written, headed NOT READY, so you can see what is wrong.
//
// Inputs: script.md (acts), audio/timing.json (act start times), narration/
// packaging.md ("## Top 3"), research/ledger.md ("## Sources"), brief.md
// (summary), audio/voice.json (pauses and wpm for --wpm), publish/*.json or channels/<id>/channel.yaml (containsSyntheticMedia),
// and optional <film>/youtube.json overrides:
//   { "titles": [..3], "intro": "...", "tags": [...], "links": [{ "label", "url" }],
//     "disclosure": "...", "channel": "lab",
//     "sources": "research/sources-public.md"   (a file with its own "## Sources", e.g. the
//                ledger's list cleaned of research notes; default research/ledger.md),
//     "hashtags": ["#Midterms"]                 (1-3, the description's last line),
//     "containsSyntheticMedia": "owner-decision", "disclosureReason": "..."  (recorded, not set) }
//
// YouTube limits (checked 2026-11-02):
// - Chapters: "Make sure that the first timestamp you list starts with 00:00.
//   Your video should have at least three timestamps listed in ascending order.
//   The minimum length for video chapters is 10 seconds."
//   https://support.google.com/youtube/answer/9884579
// - Data API videos resource (https://developers.google.com/youtube/v3/docs/videos):
//   snippet.title max 100 characters; snippet.description max 5000 *bytes*;
//   neither may contain < or >. snippet.tags[] max 500 characters in total,
//   "commas between items in the list count toward the limit", and a tag with a
//   space counts as if wrapped in quotation marks ("Foo Baz" = 9).
// - Comments: 10,000 characters (third-party counters agree; the API reference
//   gives no number), so a long source list is split into a pinned comment plus
//   replies of at most that size.

import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";
import { parseScript } from "../../../skills/voiceover/scripts/parse-script.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");

export const LIMITS = { title: 100, descriptionBytes: 5000, tags: 500, comment: 10000, chapters: 3, chapterSeconds: 10 };
export const DEFAULT_PAUSE = { lead: 0.4, paragraph: 0.6, act: 1.2, tail: 1.0 };

// ---------- pure helpers ----------

export const chars = (s) => [...s].length;
export const bytes = (s) => Buffer.byteLength(s, "utf8");

// 0:00, 4:07, 1:02:03 (YouTube's own forms). Whole seconds, floored.
export function formatTimestamp(sec) {
  const s = Math.max(0, Math.floor(sec + 1e-6));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const ss = String(s % 60).padStart(2, "0");
  return h ? `${h}:${String(m).padStart(2, "0")}:${ss}` : `${m}:${ss}`;
}

// Acts in script order: [{ n, title }].
export function scriptActs(paragraphs) {
  return paragraphs.filter((p) => p.act).map((p) => ({ n: p.act.n, title: p.act.title }));
}

// The voiceover's own estimate (voiceover.mjs): lead silence, words at `wpm`,
// a paragraph / act / {pause Ns} gap before each paragraph, a tail. Returns
// act start times keyed like timing.json and the estimated duration.
export function estimateTiming(paragraphs, { wpm, pause = DEFAULT_PAUSE }) {
  if (!(wpm > 0)) throw new Error("estimate: wpm must be > 0");
  const P = { ...DEFAULT_PAUSE, ...pause };
  const acts = {};
  let t = 0;
  let prevPause = null;
  paragraphs.forEach((p, i) => {
    t += i === 0 ? P.lead : p.act ? Math.max(P.act, prevPause ?? 0) : prevPause ?? P.paragraph;
    if (p.act) acts[`act${p.act.n}`] = { n: p.act.n, title: p.act.title, t: i === 0 ? 0 : +t.toFixed(3) };
    t += (p.tokens.length / wpm) * 60;
    prevPause = p.pauseAfter ?? null;
  });
  return { acts, duration: +(t + P.tail).toFixed(3) };
}

// Chapters from the script's acts and timing.acts. The first is forced to 0
// (YouTube requires 0:00); starts are floored to whole seconds, as written.
export function buildChapters(acts, timingActs, duration) {
  const problems = [];
  const warnings = [];
  const chapters = [];
  acts.forEach((a, i) => {
    const ta = timingActs?.[`act${a.n}`];
    if (!ta) return problems.push(`act ${a.n} "${a.title}" has no time in timing.json (re-run the voiceover)`);
    if (ta.title != null && ta.title !== a.title) warnings.push(`act ${a.n}: script says "${a.title}", timing.json says "${ta.title}" (timing is older than the script?)`);
    chapters.push({ n: a.n, title: a.title, t: i === 0 ? 0 : Math.floor(ta.t + 1e-6) });
  });
  chapters.forEach((c, i) => (c.end = i + 1 < chapters.length ? chapters[i + 1].t : duration));
  return { chapters, problems, warnings };
}

export function validateChapters(chapters, duration) {
  const out = [];
  if (chapters.length < LIMITS.chapters) out.push(`${chapters.length} chapter(s): YouTube needs at least ${LIMITS.chapters} (add [act:N "Title"] markers)`);
  if (chapters.length && chapters[0].t !== 0) out.push(`first chapter starts at ${formatTimestamp(chapters[0].t)}, not 0:00`);
  chapters.forEach((c, i) => {
    if (!c.title.trim()) out.push(`chapter ${i + 1} has no title`);
    if (i && c.t <= chapters[i - 1].t) out.push(`chapter ${i + 1} "${c.title}" (${formatTimestamp(c.t)}) does not come after "${chapters[i - 1].title}" (${formatTimestamp(chapters[i - 1].t)})`);
    const end = i + 1 < chapters.length ? chapters[i + 1].t : duration;
    if (end - c.t < LIMITS.chapterSeconds) out.push(`chapter ${i + 1} "${c.title}" is ${(end - c.t).toFixed(1)} s long: YouTube needs at least ${LIMITS.chapterSeconds} s`);
  });
  return out;
}

// Tag length as the API counts it.
export function tagsLength(tags) {
  if (!tags.length) return 0;
  return tags.reduce((n, t) => n + chars(t) + (/\s/.test(t) ? 2 : 0), 0) + tags.length - 1;
}

// Hashtags: 1-3 (YouTube ignores all of them above 60, and our evidence says 1-2),
// each "#" plus letters, digits or underscores.
export function checkHashtags(hashtags = []) {
  const out = [];
  if (hashtags.length > 3) out.push(`${hashtags.length} hashtags: use at most 3 (1-2 recommended)`);
  hashtags.forEach((h) => /^#[\p{L}\p{N}_]+$/u.test(h) || out.push(`hashtag "${h}" must be # plus letters, digits or underscores`));
  return out;
}

export function checkLimits({ titles = [], description = "", tags = [] }) {
  const out = [];
  if (titles.length < 3) out.push(`${titles.length} title option(s): need 3 (narration/packaging.md "## Top 3" or youtube.json "titles")`);
  titles.forEach((t, i) => {
    if (!t.trim()) out.push(`title ${i + 1} is empty`);
    if (chars(t) > LIMITS.title) out.push(`title ${i + 1} is ${chars(t)} characters (max ${LIMITS.title}): "${t}"`);
    if (/[<>]/.test(t)) out.push(`title ${i + 1} contains < or >, which YouTube refuses`);
  });
  if (bytes(description) > LIMITS.descriptionBytes) out.push(`description is ${bytes(description)} bytes (max ${LIMITS.descriptionBytes})`);
  if (/[<>]/.test(description)) out.push(`description contains < or > (YouTube refuses them): "${description.match(/.{0,30}[<>].{0,30}/)[0]}"`);
  const tl = tagsLength(tags);
  if (tl > LIMITS.tags) out.push(`tags are ${tl} characters as YouTube counts them (max ${LIMITS.tags})`);
  tags.forEach((t) => /[<>,]/.test(t) && out.push(`tag "${t}" contains < > or a comma`));
  return out;
}

// Section body under "## <name>" up to the next "## ".
export function section(md, name) {
  const re = new RegExp(`^##\\s+${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\s*$`, "mi");
  const m = re.exec(md);
  if (!m) return null;
  const rest = md.slice(m.index + m[0].length);
  const next = rest.search(/^##\s+/m);
  return next < 0 ? rest : rest.slice(0, next);
}

// packaging.md: "## Top 3" items "1. **Title.** why". The bold text ends in a
// sentence period that is not part of the title unless the 30-title table has
// the title with it.
export function parseTopTitles(md) {
  const top = section(md, "Top 3");
  if (!top) return [];
  const table = new Set();
  for (const line of md.split("\n")) {
    const cells = line.split("|").map((c) => c.trim());
    if (cells.length > 3 && /^\d+$/.test(cells[1])) table.add(cells[2]);
  }
  const titles = [];
  for (const m of top.matchAll(/^\s*\d+\.\s+\*\*(.+?)\*\*/gm)) {
    let t = m[1].trim();
    if (t.endsWith(".") && !table.has(t)) t = t.slice(0, -1).trim();
    titles.push(t);
  }
  return titles.slice(0, 3);
}

// ledger.md "## Sources": entries "S1. ..." or "- S1. ...", wrapped lines
// joined. A blank line ends an entry, so a note after the list ("Not used:
// ...") is not glued onto the last source. Returns [{ id, text }].
export function parseSources(md) {
  const body = section(md, "Sources");
  if (body == null) return [];
  const out = [];
  let open = false;
  for (const raw of body.replace(/<!--[\s\S]*?-->/g, "").split("\n")) {
    const line = raw.trim();
    if (!line) {
      open = false;
      continue;
    }
    const m = /^(?:[-*]\s+)?(S\d+[a-z]?)[.:)]\s*(.*)$/.exec(line);
    if (m) {
      out.push({ id: m[1], text: m[2] });
      open = true;
    } else if (open) out[out.length - 1].text += " " + line.replace(/^[-*]\s+/, "");
  }
  return out;
}

// Plain-text citation for YouTube: markdown emphasis and code ticks removed,
// autolinks unwrapped, the ledger's empty "Archived: none captured." note
// dropped. Everything else is kept as the ledger wrote it.
export function citation(s) {
  return `${s.id}. ${s.text}`
    .replace(/<(https?:\/\/[^>\s]+)>/g, "$1")
    .replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g, "$1 $2")
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/(^|[^\w*])\*([^*\n]+)\*(?=[^\w*]|$)/g, "$1$2")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/\s*Archived:\s*(none captured|n\/a)\.?/gi, "")
    .replace(/\s+/g, " ")
    .trim();
}

// brief.md: the "**Topic:**" bullet (with its wrapped lines), else the first
// prose paragraph. One sentence-cased line ending in a period.
export function briefSummary(md) {
  const lines = md.split("\n");
  let text = "";
  const i = lines.findIndex((l) => /^\s*[-*]\s+\*\*Topic:\*\*/i.test(l));
  if (i >= 0) {
    text = lines[i].replace(/^\s*[-*]\s+\*\*Topic:\*\*/i, "");
    for (let k = i + 1; k < lines.length && /^\s+\S/.test(lines[k]) && !/^\s*[-*]\s/.test(lines[k]); k++) text += " " + lines[k];
  } else {
    const para = md.split(/\n\s*\n/).map((p) => p.trim()).find((p) => p && !/^[#|>-]/.test(p) && !/^\*\s/.test(p));
    text = para || "";
  }
  text = text.replace(/\*\*([^*]+)\*\*/g, "$1").replace(/\*([^*]+)\*/g, "$1").replace(/`([^`]+)`/g, "$1").replace(/\s+/g, " ").trim();
  if (!text) return "";
  text = text[0].toUpperCase() + text.slice(1);
  return /[.!?]$/.test(text) ? text : text + ".";
}

// The viewer-facing sources line. The owner's rule: the film and its text never
// attribute the work to AI; source attribution is the only credit line.
export function sourcesLine({ sourcesWhere = "below" }) {
  return sourcesWhere ? `Every fact is sourced ${sourcesWhere}.` : null;
}

// Greedy split of lines into blocks of at most `max` characters (joined by \n).
export function splitBlocks(lines, max) {
  const blocks = [];
  let cur = [];
  let len = 0;
  for (const l of lines) {
    const add = chars(l) + (cur.length ? 1 : 0);
    if (cur.length && len + add > max) {
      blocks.push(cur);
      cur = [];
      len = 0;
    }
    cur.push(l);
    len += chars(l) + (cur.length > 1 ? 1 : 0);
  }
  if (cur.length) blocks.push(cur);
  return blocks.map((b) => b.join("\n"));
}

export function chaptersText(chapters) {
  return chapters.map((c) => `${formatTimestamp(c.t)} ${c.title}`).join("\n");
}

// Description with the full source list if it fits in 5000 bytes, else with a
// pointer and the list moved to a pinned comment (+ replies).
export function buildDescription({ intro, chapters, disclosure, links = [], sources, hashtags = [] }) {
  const head = [intro, chapters.length ? `Chapters\n${chaptersText(chapters)}` : null].filter(Boolean);
  const linkBlock = links.length ? `Links\n${links.map((l) => `${l.label}: ${l.url}`).join("\n")}` : null;
  const cites = sources.map(citation);
  const tagLine = hashtags.length ? hashtags.join(" ") : null;
  const make = (where, srcBlock) =>
    [...head, disclosure({ sourcesWhere: where }), linkBlock, srcBlock, tagLine].filter(Boolean).join("\n\n");
  const full = make(cites.length ? "below" : null, cites.length ? `Sources\n${cites.join("\n")}` : null);
  if (!cites.length || bytes(full) <= LIMITS.descriptionBytes) return { description: full, sourcesIn: "description", comments: [] };
  const n = cites.length;
  const description = make("in the pinned comment", `Sources: the full list of ${n} sources is in the pinned comment.`);
  const header = (i, k) => `Sources (${i}/${k}), the full list for this film:`;
  const blocks = splitBlocks(cites, LIMITS.comment - 40);
  const comments = blocks.map((b, i) => `${header(i + 1, blocks.length)}\n${b}`);
  return { description, sourcesIn: "pinned comment", comments };
}

function fence(text) {
  const runs = text.match(/`{3,}/g) || [];
  return "`".repeat(Math.max(3, ...runs.map((r) => r.length + 1)));
}

// ---------- CLI ----------

function args(argv) {
  const out = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith("--")) {
      const v = argv[i + 1];
      // --wpm takes an optional number: "--wpm films/x" leaves the film dir alone.
      if (v != null && !v.startsWith("--") && (a !== "--wpm" || /^\d/.test(v))) {
        out[a.slice(2)] = v;
        i++;
      } else out[a.slice(2)] = true;
    } else out._.push(a);
  }
  return out;
}

const readText = (f) => (fs.existsSync(f) ? fs.readFileSync(f, "utf8") : null);
const readJSON = (f) => (fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, "utf8")) : null);

function probeDuration(file) {
  if (!fs.existsSync(file)) return null;
  const r = spawnSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", file], { encoding: "utf8" });
  const d = Number(String(r.stdout).trim());
  return r.status === 0 && d > 0 ? d : null;
}

// containsSyntheticMedia: youtube.json > the film's publish manifest > channel default.
function syntheticSetting(dir, cfg) {
  if (cfg.containsSyntheticMedia === "owner-decision") return { value: "OWNER DECISION (not set)", reason: cfg.disclosureReason || "", from: "youtube.json", owner: true };
  if (cfg.containsSyntheticMedia != null) return { value: cfg.containsSyntheticMedia, reason: cfg.disclosureReason || "set in youtube.json", from: "youtube.json" };
  const pub = path.join(dir, "publish");
  if (fs.existsSync(pub)) {
    for (const f of fs.readdirSync(pub).filter((f) => f.endsWith(".json")).sort()) {
      const m = readJSON(path.join(pub, f));
      if (m?.kind === "publish" && m.status && "containsSyntheticMedia" in m.status)
        return { value: m.status.containsSyntheticMedia, reason: m.reasons?.disclosure || "", from: `publish/${f}` };
    }
  }
  const yaml = cfg.channel ? readText(path.join(ROOT, "channels", cfg.channel, "channel.yaml")) : null;
  const m = yaml && /disclosure_default:\s*\n\s+containsSyntheticMedia:\s*(true|false)\s*\n\s+reason:\s*"([^"]*)"/.exec(yaml);
  if (m) return { value: m[1] === "true", reason: m[2], from: `channels/${cfg.channel}/channel.yaml` };
  return { value: null, from: "no publish manifest or channel", reason: "Not decided yet: set it in the publish manifest (every channel's default is false for non-realistic pixel art with a stock synthetic voice; re-decide per film)" };
}

export function main(argv = process.argv.slice(2)) {
  const A = args(argv);
  const dir = A._[0] && path.resolve(A._[0]);
  const badNum = (v) => v != null && v !== true && !(Number(v) > 0);
  if (!dir || !fs.existsSync(dir) || A._.length > 1 || badNum(A.wpm) || badNum(A.duration) || A.duration === true || A.out === true) {
    console.error("usage: node toolkits/pixel-space/tools/youtube.mjs <film-dir> [--wpm [N]] [--duration s] [--out file]");
    return 2;
  }
  const rel = path.relative(path.join(ROOT, "films"), dir);
  const slug = rel.startsWith("..") ? path.basename(dir) : rel.split(path.sep).join("/");
  const problems = [];
  const warnings = [];
  const cfg = readJSON(path.join(dir, "youtube.json")) || {};

  // Acts and times.
  const scriptMd = readText(path.join(dir, "script.md"));
  let paragraphs = [];
  if (!scriptMd) problems.push("no script.md: chapters come from its [act:N \"Title\"] markers");
  else {
    try {
      paragraphs = parseScript(scriptMd);
    } catch (e) {
      problems.push(e.message);
    }
  }
  const acts = scriptActs(paragraphs);
  const timing = readJSON(path.join(dir, "audio", "timing.json"));
  const voice = readJSON(path.join(dir, "audio", "voice.json"));
  let timingActs = null;
  let duration = null;
  let chapterSource;
  let estimated = false;
  if (A.wpm || !timing) {
    if (!A.wpm) {
      problems.push("no audio/timing.json: run the voiceover, or pass --wpm for ESTIMATED chapters");
    } else {
      const wpm = A.wpm === true ? voice?.wpm_estimate || 150 : Number(A.wpm);
      const est = estimateTiming(paragraphs, { wpm, pause: voice?.pause });
      timingActs = est.acts;
      duration = est.duration;
      estimated = true;
      chapterSource = `script.md word counts at ${wpm} wpm with voice.json pauses (no real timing used)`;
      warnings.push(`chapters are ESTIMATED at ${wpm} wpm: re-run after the voiceover before uploading`);
    }
  } else {
    timingActs = timing.acts || {};
    duration = timing.duration;
    chapterSource = "audio/timing.json (word-aligned narration)";
    if (timing.synthetic) {
      estimated = true;
      chapterSource = "audio/timing.json, SYNTHETIC timing (not narration)";
      warnings.push("timing.json is synthetic: chapters are ESTIMATED");
    }
  }
  const probed = probeDuration(path.join(dir, "out", "film.mp4"));
  if (A.duration) duration = Number(A.duration);
  else if (probed && !estimated) duration = probed;
  const durationFrom = A.duration ? "--duration" : probed && !estimated ? "out/film.mp4 (ffprobe)" : estimated ? "estimate" : "timing.json";

  let chapters = [];
  if (timingActs && acts.length) {
    const b = buildChapters(acts, timingActs, duration);
    chapters = b.chapters;
    problems.push(...b.problems);
    warnings.push(...b.warnings);
    problems.push(...validateChapters(chapters, duration));
  } else if (paragraphs.length && !acts.length) problems.push('script.md has no [act:N "Title"] markers: no chapters');

  // Titles, summary, sources, tags.
  const packaging = readText(path.join(dir, "narration", "packaging.md"));
  const titles = cfg.titles || (packaging ? parseTopTitles(packaging) : []);
  const titlesFrom = cfg.titles ? "youtube.json" : packaging ? "narration/packaging.md (Top 3)" : "none";
  const brief = readText(path.join(dir, "brief.md"));
  const intro = cfg.intro || (brief ? briefSummary(brief) : "");
  if (!intro) problems.push("no summary: add brief.md (Topic) or youtube.json \"intro\"");
  const sourcesFile = cfg.sources || "research/ledger.md";
  const ledger = readText(path.join(dir, sourcesFile));
  const sources = ledger ? parseSources(ledger) : [];
  if (!ledger) problems.push(`no ${sourcesFile}: the description must carry the full source list`);
  else if (!sources.length) problems.push(`${sourcesFile} has no "## Sources" entries (S1. ...)`);
  const tags = cfg.tags || [];
  if (!tags.length) warnings.push('no tags: add "tags" to youtube.json');
  const links = cfg.links || [];
  const hashtags = cfg.hashtags || [];
  problems.push(...checkHashtags(hashtags));

  // The sources line (youtube.json "disclosure" overrides it).
  const disclosure = ({ sourcesWhere }) => (cfg.disclosure ? cfg.disclosure : sourcesLine({ sourcesWhere }));
  const synth = syntheticSetting(dir, cfg);
  if (synth.owner) warnings.push("containsSyntheticMedia is an OWNER DECISION: set it in the publish manifest once the owner decides");

  const { description, sourcesIn, comments } = buildDescription({ intro, chapters, disclosure, links, sources, hashtags });
  problems.push(...checkLimits({ titles, description, tags }));
  comments.forEach((c, i) => {
    if (chars(c) > LIMITS.comment) problems.push(`pinned comment part ${i + 1} is ${chars(c)} characters (max ${LIMITS.comment}): one source is too long`);
  });
  if (sourcesIn === "pinned comment") {
    warnings.push(`the ${sources.length} sources (${bytes(sources.map(citation).join("\n"))} bytes) do not fit the 5000-byte description: they go in a pinned comment` + (comments.length > 1 ? ` plus ${comments.length - 1} repl${comments.length > 2 ? "ies" : "y"}` : ""));
  }

  // youtube.md
  const L = [];
  L.push(`# YouTube: ${slug}`, "");
  L.push(`Generated by \`node toolkits/pixel-space/tools/youtube.mjs ${rel.startsWith("..") ? dir : "films/" + slug}${A.wpm ? " --wpm" + (A.wpm === true ? "" : " " + A.wpm) : ""}\`. Edit the inputs or \`youtube.json\` and re-run; do not hand-edit.`, "");
  L.push(problems.length ? `**NOT READY: ${problems.length} problem(s).**` : estimated ? "**Chapters are ESTIMATED. Not ready to upload until real timing exists.**" : "**Passes YouTube's limits.** The owner still watches the film before upload.", "");
  if (problems.length) L.push("## Problems", "", ...problems.map((p) => `- ${p}`), "");
  if (warnings.length) L.push("## Warnings", "", ...warnings.map((w) => `- ${w}`), "");
  L.push("## Titles", "", `From ${titlesFrom}. YouTube allows ${LIMITS.title} characters; search shows about 60.`, "");
  titles.forEach((t, i) => L.push(`${i + 1}. ${t} (${chars(t)} chars)`));
  if (!titles.length) L.push("(none)");
  L.push("");
  const f = fence(description);
  L.push("## Description", "", `${bytes(description)} / ${LIMITS.descriptionBytes} bytes. Sources: ${sourcesIn}. Paste everything inside the block.`, "", f + "text", description, f, "");
  if (comments.length) {
    L.push("## Pinned comment", "");
    L.push(`The full source list (${sources.length} sources) does not fit the description, so it goes here. Post part 1 as a comment from the channel and pin it${comments.length > 1 ? `; post the other parts as the channel's replies to it, in order` : ""}. It contains links: the channel's comment rule (docs/CHANNEL_OPS_SPEC.md, "never post links") makes posting it the owner's call.`, "");
    comments.forEach((c, i) => {
      const cf = fence(c);
      L.push(`### Part ${i + 1}${i ? " (reply)" : " (pin)"}: ${chars(c)} / ${LIMITS.comment} characters`, "", cf + "text", c, cf, "");
    });
  }
  L.push(`## Chapters${estimated ? " (ESTIMATED)" : ""}`, "", `From ${chapterSource}. Video length ${duration != null ? formatTimestamp(duration) + ` (${duration.toFixed(2)} s, ${durationFrom})` : "unknown"}. Starts are floored to whole seconds; the first is 0:00.`, "");
  if (chapters.length) {
    L.push("| # | Start | Length | Act | Title |", "|---|---|---|---|---|");
    chapters.forEach((c, i) => L.push(`| ${i + 1} | ${formatTimestamp(c.t)} | ${(c.end - c.t).toFixed(1)} s | ${c.n} | ${c.title} |`));
  } else L.push("(none)");
  L.push("");
  L.push("## Tags", "", `${tagsLength(tags)} / ${LIMITS.tags} characters as YouTube counts them (from ${cfg.tags ? "youtube.json" : "nowhere: add \"tags\" to youtube.json"}).`, "");
  L.push(tags.length ? tags.join(", ") : "(none)", "");
  L.push("## Hashtags", "", hashtags.length ? `${hashtags.join(" ")} (the description's last line; ${hashtags.length} of at most 3).` : "(none)", "");
  L.push("## Sources line and upload setting", "");
  L.push(`- Description line: "${disclosure({ sourcesWhere: !sources.length ? null : sourcesIn === "description" ? "below" : "in the pinned comment" })}"`);
  L.push(`- Upload setting \`containsSyntheticMedia\`: ${synth.value == null ? "undecided" : synth.value} (from ${synth.from}). ${synth.reason}`, "");
  L.push("## Sources", "", `${sources.length} sources from ${sourcesFile}${sources.length ? ` (${sources[0].id} to ${sources[sources.length - 1].id})` : ""}, all of them in the ${sourcesIn}.`, "");

  const outFile = path.resolve(A.out || path.join(dir, "out", "youtube.md"));
  fs.mkdirSync(path.dirname(outFile), { recursive: true });
  fs.writeFileSync(outFile, L.join("\n"));

  console.log(`${slug}: ${titles.length} titles, ${chapters.length} chapters${estimated ? " (ESTIMATED)" : ""}, ${sources.length} sources in the ${sourcesIn}, description ${bytes(description)}/${LIMITS.descriptionBytes} bytes, tags ${tagsLength(tags)}/${LIMITS.tags}`);
  for (const c of chapters) console.log(`  ${formatTimestamp(c.t).padStart(7)}  ${c.title}`);
  for (const w of warnings) console.log(`WARN  ${w}`);
  for (const p of problems) console.log(`ERROR ${p}`);
  console.log(`-> ${path.relative(process.cwd(), outFile)}`);
  return problems.length ? 1 : 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL((await import("node:fs")).realpathSync(path.resolve(process.argv[1]))).href) process.exitCode = main();
