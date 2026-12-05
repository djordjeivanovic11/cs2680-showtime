#!/usr/bin/env python3
"""Platform policy check for one film: will YouTube, TikTok and Instagram let it stay up, recommend it and pay for it?
usage: python3 -I skills/platform-policy/scripts/policy_check.py films/<channel>/<slug> [--json] [--no-write]
       [--today YYYY-MM-DD] [--max-age 30] [--short | --long]

Short-form mode (automatic when the film has no script.md but has short.js or captions.md, or with --short):
the film is the Short and has no narration, so sameness compares the on-screen words and captions (and the first
three words of the opening line) against every other short, covers are compared as well as thumbnails, cadence
applies the new-account ramp (1-2 a day in the first week, 3-6 to day 28, a hard ceiling of 12 a day per account),
topics read the on-screen text, and the "links_to a film" funnel warning is dropped.

The deterministic half of the platform-policy skill (skills/platform-policy/SKILL.md). It reads the film's own files and
the rest of the catalogue, never the network, and checks what a script can check:

  manifests   every YouTube publish manifest (publish/*.json, kind publish) and short-form post (publish/social/*.json):
              the made-for-kids and AI-disclosure decisions are made and carry a reason; Shorts over 60 s and the
              Content ID rule; per-platform label defaults (register Y-DIS, T-DIS, I-DIS); Creator Rewards length
  text        titles, descriptions, captions, tags: engagement bait (demoted on every platform) and viewer-facing AI
              attribution (CLAUDE.md guardrail)
  audio       every music cue has a provenance sidecar from a source we own; every library SFX the mix uses has one
  sameness    the film's spoken narration against every other film on every channel: shared 6-word shingles, the
              longest shared run, the opening; title openings repeated across the channel; thumbnails that look
              alike (dHash, if Pillow is installed). This is the "mass-produced / templated" signal (Y-MON-1, T-REC-1,
              I-REC-1) that a reviewer at YouTube judges across a channel, not one video.
  cadence     scheduled uploads per channel and per account against the house limits (H-CAD)
  topics      sensitive subjects in the narration (elections, war, health, self-harm...) that need the review in
              references/register.md before release; they never fail the check on their own
  register    the register's oldest `verified:` date; rules older than --max-age days must be re-verified

Verdicts: BLOCK (exit 1: fix before release), WARN (a reviewer must read it and write a reason), INFO.
It writes <film>/review/policy-check.md unless --no-write. A PASS here is necessary, never sufficient: the
originality review (references/originality-review.md) by a fresh reviewer is the other half.
Stdlib only (Pillow optional, for thumbnails: `uv run -q --with pillow python -I ...`). Tooling; never used in a render.
"""
import argparse, glob, json, os, re, subprocess, sys
from datetime import date, datetime, timedelta

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, "..", "..", ".."))
sys.path.insert(0, os.path.join(ROOT, "skills", "field-study", "scripts"))
sys.path.insert(0, os.path.join(ROOT, "skills", "narration", "scripts"))
import overlap as O  # noqa: E402  (norm_words, shingles, stock_mask, ok_span, longest)
import lint_script as L  # noqa: E402

REGISTER = os.path.join(HERE, "..", "references", "register.md")

# Phrases every platform treats as engagement bait, or that the policies call out. Lowercase, matched as substrings.
BAIT = [
    "like and subscribe", "smash that", "hit that like", "comment below", "comment if", "comment yes", "tag a friend",
    "tag someone", "share this with", "share if", "wait for it", "you won't believe", "you wont believe",
    "watch till the end", "watch until the end", "watch to the end", "follow for part", "part 2 in", "stay till the end",
    "this will shock you", "gone wrong", "not clickbait",
]
# Viewer-facing AI attribution (CLAUDE.md: never). The platform's own label toggle is a separate, allowed thing.
AI_CREDIT = [
    "ai voice", "ai-voiced", "voiced by ai", "ai narrat", "ai-generated video", "ai generated video", "made with ai",
    "created with ai", "generated with ai", "made by ai", "elevenlabs", "text-to-speech", "text to speech", "synthetic voice",
]
# Sensitive subjects and the register section a reviewer must read for each. Word-boundary matches on the narration.
TOPICS = {
    "elections and politics": (r"\b(election|elections|ballot|ballots|voter|voters|voting|midterms?|campaign|candidate|"
                                r"senate|congress|parliament|president's party)\b", "Y-ADS-SENS, Y-MON-3, T-REC-2, T-REC-4, I-REC-3"),
    "war and violence": (r"\b(war|wars|killed|killing|bomb|bombs|bombing|massacre|genocide|shooting|execution|"
                         r"battle|troops|invasion|casualties|dead bodies|atrocit\w*)\b", "Y-ADS-SENS, T-REM-3, I-REC-3"),
    "health and medicine": (r"\b(vaccine|vaccines|cancer|cure|cures|covid|disease|treatment|medication|diagnos\w*|"
                            r"pandemic|virus)\b", "Y-MON-3, T-REC-2, T-REC-4, I-REC-3"),
    "money and finance advice": (r"\b(invest|investing|investment|stocks?|crypto|bitcoin|retirement|portfolio|"
                                 r"get rich|passive income)\b", "Y-MON-3, T-REC-4, I-REC-3"),
    "self-harm and suicide": (r"\b(suicide|self-harm|self harm|overdose)\b", "Y-ADS-SENS, I-REC-3"),
    "drugs, weapons, crime": (r"\b(cocaine|heroin|fentanyl|firearm|firearms|gun|guns|explosive|explosives|terroris\w*)\b",
                              "Y-ADS-SENS, I-REC-3"),
    "children": (r"\b(kids|children|child|toddler|preschool)\b", "Y-KIDS"),
}

# House limits (our assumptions, not platform numbers; see register H-CAD). Uploads past these look like a content farm.
CADENCE = {"long_per_7d": 3, "shorts_per_day": 3, "social_per_day": 3, "network_long_per_day": 5}
SAMENESS = {"shingle": 6, "warn_share": 0.03, "block_share": 0.10, "warn_run": 20, "block_run": 40, "open_words": 30,
            "open_share": 0.30, "dhash_warn": 8}
OWNED_AUDIO = {"elevenlabs", "own", "showtime", "recorded", "cc0", "composed", "code"}
# Short-form mode (Why Arcade): the ramp for a new account, and sameness on on-screen words (our assumptions, register H-CAD).
RAMP = {"week1_per_day": 2, "to_day28_per_day": 6, "ceiling_per_day": 12}
SAMENESS_SHORT = {"shingle": 3, "warn_share": 0.25, "block_share": 0.60, "open_words": 3}
SHORT_MODE = False


class Report:
    def __init__(self):
        self.items = []

    def add(self, level, area, rule, msg):
        self.items.append({"level": level, "area": area, "rule": rule, "msg": msg})

    def count(self, level):
        return sum(1 for i in self.items if i["level"] == level)


def rel(p):
    return os.path.relpath(p, ROOT)


def read_text(p):
    with open(p, encoding="utf-8") as f:
        return f.read()


def load_json(p):
    try:
        with open(p, encoding="utf-8") as f:
            return json.load(f)
    except (OSError, ValueError):
        return None


def channel_of(film):
    parts = rel(film).split(os.sep)
    return parts[1] if len(parts) >= 3 and parts[0] == "films" else None


def catalogue(exclude=None):
    """Every real film folder (films/<channel>/<slug>/ with a script.md, short.js or captions.md), tests excluded."""
    out = set()
    for name in ("script.md", "short.js", "captions.md"):
        for s in glob.glob(os.path.join(ROOT, "films", "*", "*", name)):
            d = os.path.dirname(s)
            if rel(d).split(os.sep)[1] in ("tests", "scout") or (exclude and os.path.abspath(d) == os.path.abspath(exclude)):
                continue
            out.add(d)
    return sorted(out)


def is_short_film(film):
    return not os.path.isfile(os.path.join(film, "script.md")) and any(
        os.path.isfile(os.path.join(film, n)) for n in ("short.js", "captions.md"))


def onscreen_words(film):
    """The words a viewer reads in a silent short: captions.md plus the text-like string literals of short.js."""
    text = ""
    for n in ("captions.md",):
        try:
            text += " " + read_text(os.path.join(film, n))
        except OSError:
            pass
    try:
        js = read_text(os.path.join(film, "short.js"))
        text += " " + " ".join(m for m in re.findall(r"""["'`]([^"'`\\\n]{6,120})["'`]""", js) if " " in m and not re.search(r"[{}();=/]", m))
    except OSError:
        pass
    return O.norm_words(text)


def first_words(film, n):
    try:
        raw = read_text(os.path.join(film, "captions.md"))
    except OSError:
        return None
    w = O.norm_words(next((l for l in raw.splitlines() if l.strip() and not l.lstrip().startswith(("#", "<!--", "---"))), ""))
    return tuple(w[:n]) if len(w) >= n else None


def spoken_words(script_path):
    if SHORT_MODE:
        return onscreen_words(os.path.dirname(script_path))
    try:
        raw = read_text(script_path)
    except OSError:
        return []
    sec = L.narration_section(raw)
    text = L.strip_markup(raw if sec is None else sec, sec is None)
    return O.norm_words(text)


# ---------------------------------------------------------------- manifests

def youtube_manifests(film):
    out = []
    for p in sorted(glob.glob(os.path.join(film, "publish", "*.json"))):
        if re.search(r"\.(approval|receipt)\.json$|receipt\.json$", p):
            continue
        d = load_json(p)
        if isinstance(d, dict) and d.get("kind") in ("publish", "update") and "status" in d:
            out.append((p, d))
    return out


def social_manifests(film):
    out = []
    for p in sorted(glob.glob(os.path.join(film, "publish", "social", "*.json"))):
        if p.endswith(".approval.json"):
            continue
        d = load_json(p)
        if isinstance(d, dict) and d.get("kind") == "social-post":
            out.append((p, d))
    return out


def is_short(path, d):
    v = (d.get("video") or {})
    dur = v.get("duration_s")
    name = (os.path.basename(path) + " " + str(v.get("path", ""))).lower()
    return "short" in name or (dur is not None and dur <= 180 and "film.mp4" not in name.replace("shorts/", "x/"))


def platform_of(account):
    a = (account or "").lower()
    for p in ("instagram", "tiktok", "youtube"):
        if p in a or (p == "instagram" and re.search(r"\big\b|-ig$", a)) or (p == "tiktok" and re.search(r"-tt$", a)):
            return p
    try:
        txt = read_text(os.path.join(ROOT, "ops", "social", "accounts.yaml"))
        m = re.search(rf"^\s*{re.escape(account)}:\s*\n((?:\s+.+\n)+)", txt, re.M)
        if m:
            pm = re.search(r"platform:\s*(\w+)", m.group(1))
            if pm:
                return pm.group(1)
    except OSError:
        pass
    return None


def probe_duration(path):
    try:
        out = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", path],
                             capture_output=True, text=True, timeout=20)
        return float(out.stdout.strip())
    except (OSError, ValueError, subprocess.SubprocessError):
        return None


def scan_text(rep, where, text):
    t = (text or "").lower()
    for b in BAIT:
        if b in t:
            rep.add("WARN", "text", "X-BAIT", f"{where}: engagement-bait phrase \"{b}\" (demoted on every platform; write the reason or cut it)")
    for a in AI_CREDIT:
        if a in t:
            rep.add("WARN", "text", "H-NOAI", f"{where}: viewer-facing AI attribution \"{a}\" (CLAUDE.md guardrail; fine only if the film's topic needs the words)")


def check_manifests(rep, film, uses_generated_music):
    yms, sms = youtube_manifests(film), social_manifests(film)
    if not yms and not sms:
        rep.add("INFO", "manifests", "-", "no publish manifests yet: packaging checks skipped (run again before release)")
    for p, d in yms:
        name, st, rs = rel(p), d.get("status") or {}, d.get("reasons") or {}
        if not isinstance(st.get("selfDeclaredMadeForKids"), bool) or not str(rs.get("kids", "")).strip():
            rep.add("BLOCK", "manifests", "Y-KIDS", f"{name}: made-for-kids must be set explicitly with a reason")
        if not isinstance(st.get("containsSyntheticMedia"), bool) or not str(rs.get("disclosure", "")).strip():
            rep.add("BLOCK", "manifests", "Y-DIS", f"{name}: containsSyntheticMedia must be decided with a reason")
        elif st.get("containsSyntheticMedia") is False and uses_generated_music and "music" not in str(rs.get("disclosure", "")).lower() \
                and "score" not in str(rs.get("disclosure", "")).lower():
            rep.add("WARN", "manifests", "Y-DIS", f"{name}: the score is AI-generated but the disclosure reason doesn't mention music (YouTube lists AI music separately)")
        sn = d.get("snippet") or {}
        scan_text(rep, name, " ".join([str(sn.get("title", "")), str(sn.get("description", "")), " ".join(map(str, sn.get("tags") or []))]))
        if is_short(p, d):
            dur = (d.get("video") or {}).get("duration_s")
            if dur and dur > 180:
                rep.add("BLOCK", "manifests", "Y-SHORT-LEN", f"{name}: {dur:.0f} s is over the 3-minute Shorts limit")
            elif dur and dur > 60:
                rep.add("INFO", "manifests", "Y-SHORT-CID", f"{name}: Short over 60 s; any Content ID claim blocks it worldwide, so its audio must be ours (see audio)")
    for p, d in sms:
        name, plat = rel(p), platform_of(d.get("account"))
        dis = d.get("disclosure") or {}
        if not isinstance(dis.get("ai_label"), bool) or not str(dis.get("reason", "")).strip():
            rep.add("BLOCK", "manifests", "X-DIS", f"{name}: disclosure.ai_label must be decided with a reason")
        elif plat == "instagram" and dis.get("ai_label") is False:
            rep.add("WARN", "manifests", "I-DIS", f"{name}: Instagram post without AI info; Meta's rule covers realistic-sounding synthetic audio (default true; owner decision)")
        scan_text(rep, name, " ".join([str(d.get("title", "")), str(d.get("caption", "")), " ".join(map(str, d.get("hashtags") or []))]))
        if not (d.get("links_to") or {}) and not SHORT_MODE:
            rep.add("WARN", "manifests", "X-FUNNEL", f"{name}: no links_to; every short should send viewers to a film")
        vpath = os.path.join(ROOT, d.get("film", rel(film)), (d.get("video") or {}).get("path", ""))
        dur = probe_duration(vpath) if os.path.isfile(vpath) else None
        if dur is None:
            continue
        if plat == "tiktok" and dur < 60:
            rep.add("INFO", "manifests", "T-MON-1", f"{name}: {dur:.0f} s; under 1 minute earns no Creator Rewards (fine for a teaser)")
        if plat == "instagram" and dur > 180:
            rep.add("WARN", "manifests", "I-REC-LEN", f"{name}: {dur:.0f} s; Reels over 3 minutes aren't recommended to non-followers")
    if yms or sms:
        rep.add("INFO", "manifests", "X-DIS", f"{len(yms)} YouTube manifest(s) and {len(sms)} short-form post(s) checked")
    return yms, sms


# ---------------------------------------------------------------- audio

def check_audio(rep, film):
    """Returns True when the film uses generated music (for the disclosure check)."""
    adir = os.path.join(film, "audio")
    if not os.path.isdir(adir):
        rep.add("INFO", "audio", "-", "no audio/ yet: provenance checks skipped")
        return False
    generated = False
    cues = sorted(glob.glob(os.path.join(adir, "music", "*.mp3")) + glob.glob(os.path.join(adir, "music", "*.wav")))
    for c in cues:
        side = load_json(os.path.splitext(c)[0] + ".json")
        prov = str((side or {}).get("provider", "")).lower()
        if not side:
            rep.add("WARN", "audio", "X-RIGHTS", f"{rel(c)}: music cue without a provenance sidecar (Content ID and licence unknown)")
        elif prov not in OWNED_AUDIO:
            rep.add("WARN", "audio", "X-RIGHTS", f"{rel(c)}: provider \"{prov}\" is not a source we own; check the licence covers YouTube, TikTok and Instagram")
        if prov == "elevenlabs":
            generated = True
    if os.path.isfile(os.path.join(adir, "voice.json")) and not os.path.isfile(os.path.join(adir, "provenance.json")):
        rep.add("WARN", "audio", "X-RIGHTS", "audio/provenance.json missing: the narration's source is unrecorded")
    sound = load_json(os.path.join(adir, "sound.json")) or {}
    libs = set()
    for v in (sound.get("sfx") or {}).values():
        if isinstance(v, dict) and v.get("lib"):
            libs.add(v["lib"])
    for v in sound.get("beds") or []:
        if isinstance(v, dict) and v.get("lib"):
            libs.add(v["lib"])
    missing = [lb for lb in sorted(libs) if not os.path.isfile(os.path.join(ROOT, "assets", "sfx", lb + ".json"))
               and not glob.glob(os.path.join(adir, "**", os.path.basename(lb) + ".json"), recursive=True)]
    if missing:
        rep.add("WARN", "audio", "X-RIGHTS", f"{len(missing)} library sound(s) without a sidecar, e.g. {', '.join(missing[:3])}")
    if cues or libs:
        rep.add("INFO", "audio", "X-RIGHTS", f"{len(cues)} music cue(s), {len(libs)} library sound(s) checked")
    return generated


# ---------------------------------------------------------------- sameness

def shingle_set(words, k):
    mask = O.stock_mask(words)
    return {tuple(words[i:i + k]) for i in range(len(words) - k + 1) if O.ok_span(words, i, k, mask)}


def dhash(path):
    try:
        from PIL import Image
    except ImportError:
        return None
    try:
        im = Image.open(path).convert("L").resize((9, 8))
    except OSError:
        return None
    px = list(im.getdata())
    bits = 0
    for r in range(8):
        for c in range(8):
            bits = (bits << 1) | (px[r * 9 + c] > px[r * 9 + c + 1])
    return bits


def check_sameness_short(rep, film):
    ours = onscreen_words(film)
    cfg = SAMENESS_SHORT
    if len(ours) < 8:
        rep.add("INFO", "sameness", "-", "on-screen words missing or too short (no captions.md / short.js text yet): text sameness skipped")
    else:
        k = cfg["shingle"]
        mine = shingle_set(ours, k)
        rows = []
        for other in catalogue(exclude=film):
            theirs = onscreen_words(other)
            if len(theirs) < 8:
                continue
            rows.append((len(mine & shingle_set(theirs, k)) / max(1, len(mine)), other))
        for share, other in sorted(rows, reverse=True)[:3]:
            if share >= cfg["block_share"]:
                rep.add("BLOCK", "sameness", "Y-MON-1", f"on-screen words repeat {rel(other)}: {share:.0%} shared {k}-word phrases (a near-duplicate film)")
            elif share >= cfg["warn_share"]:
                rep.add("WARN", "sameness", "Y-MON-1", f"on-screen words close to {rel(other)}: {share:.0%} shared {k}-word phrases; vary the hook, plates and number")
        if rows:
            top = max(rows)
            rep.add("INFO", "sameness", "Y-MON-1", f"compared with {len(rows)} short(s); closest {rel(top[1])} at {top[0]:.0%}")
        mine_open = first_words(film, 4)
        if mine_open:
            twins = [rel(o) for o in catalogue(exclude=film) if first_words(o, 4) == mine_open]
            if twins:
                rep.add("WARN", "sameness", "Y-MON-1", f"first caption line starts with the same 4 words as {twins[0]}: a formula opener reads as a template; vary the hook type")
    # covers and thumbnails look-alikes
    h0 = None
    for name in ("cover.png", "thumbnail.png"):
        p = os.path.join(film, "out", name)
        if os.path.isfile(p):
            h0 = dhash(p)
            break
    if h0 is None:
        rep.add("INFO", "sameness", "-", "cover sameness skipped (no out/cover.png or out/thumbnail.png, or Pillow not installed)")
        return
    for other in catalogue(exclude=film):
        for name in ("cover.png", "thumbnail.png"):
            p = os.path.join(other, "out", name)
            h1 = dhash(p) if os.path.isfile(p) else None
            if h1 is not None and bin(h0 ^ h1).count("1") <= SAMENESS["dhash_warn"]:
                rep.add("WARN", "sameness", "Y-MON-1", f"cover looks like {rel(p)} (dHash distance {bin(h0 ^ h1).count('1')}): two neighbouring grid tiles must differ in hue and composition")


def check_sameness(rep, film):
    if SHORT_MODE:
        return check_sameness_short(rep, film)
    ours = spoken_words(os.path.join(film, "script.md"))
    if len(ours) < 50:
        rep.add("INFO", "sameness", "-", "script too short or missing: narration sameness skipped")
    else:
        k = SAMENESS["shingle"]
        mine = shingle_set(ours, k)
        opening = shingle_set(ours[:SAMENESS["open_words"]], 3)
        worst = []
        for other in catalogue(exclude=film):
            theirs = spoken_words(os.path.join(other, "script.md"))
            if len(theirs) < 50:
                continue
            share = len(mine & shingle_set(theirs, k)) / max(1, len(mine))
            run, _, _ = O.longest(ours, theirs)
            op = len(opening & shingle_set(theirs[:SAMENESS["open_words"]], 3)) / max(1, len(opening))
            worst.append((share, run, op, other))
        for share, run, op, other in sorted(worst, reverse=True):
            who = rel(other)
            if share >= SAMENESS["block_share"] or run >= SAMENESS["block_run"]:
                rep.add("BLOCK", "sameness", "Y-MON-1", f"narration repeats {who}: {share:.1%} shared {k}-word phrases, longest run {run} words")
            elif share >= SAMENESS["warn_share"] or run >= SAMENESS["warn_run"]:
                rep.add("WARN", "sameness", "Y-MON-1", f"narration close to {who}: {share:.1%} shared {k}-word phrases, longest run {run} words")
            if op >= SAMENESS["open_share"]:
                rep.add("WARN", "sameness", "Y-MON-1", f"opening ({SAMENESS['open_words']} words) shares {op:.0%} of its phrasing with {who}: a templated intro is allowed only if the body differs; vary the hook")
        if worst:
            top = max(worst)
            rep.add("INFO", "sameness", "Y-MON-1", f"compared with {len(worst)} film(s); closest {rel(top[3])} at {top[0]:.1%}, longest run {top[1]} words")
    # title openings across the channel
    ch = channel_of(film)
    titles = []
    for d in [f for f in catalogue() if channel_of(f) == ch]:
        for p, m in youtube_manifests(d):
            if not is_short(p, m):
                t = str((m.get("snippet") or {}).get("title", "")).lower().split()
                if t:
                    titles.append((" ".join(t[:2]), rel(p)))
    heads = {}
    for h, p in titles:
        heads.setdefault(h, []).append(p)
    for h, ps in heads.items():
        if len(ps) >= 3:
            rep.add("WARN", "sameness", "Y-MON-1", f"{len(ps)} long-form titles on {ch} start \"{h} ...\": a title formula reads as a template")
    # thumbnails
    mine_t = os.path.join(film, "out", "thumbnail.png")
    h0 = dhash(mine_t) if os.path.isfile(mine_t) else None
    if h0 is None:
        rep.add("INFO", "sameness", "-", "thumbnail sameness skipped (no out/thumbnail.png, or Pillow not installed)")
        return
    for other in catalogue(exclude=film):
        p = os.path.join(other, "out", "thumbnail.png")
        h1 = dhash(p) if os.path.isfile(p) else None
        if h1 is not None and bin(h0 ^ h1).count("1") <= SAMENESS["dhash_warn"]:
            rep.add("WARN", "sameness", "Y-MON-1", f"thumbnail looks like {rel(p)} (dHash distance {bin(h0 ^ h1).count('1')})")


# ---------------------------------------------------------------- cadence

def parse_when(s):
    try:
        return datetime.strptime(s, "%Y-%m-%dT%H:%M:%SZ")
    except (TypeError, ValueError):
        return None


def check_cadence_short(rep, film):
    """The ramp for a new account: 1-2 a day in the first 7 days, 3-6 until day 28, never more than 12 in 24 h."""
    ch = channel_of(film)
    per_acc = {}
    for d in catalogue():
        if channel_of(d) != ch:
            continue
        for p, m in social_manifests(d):
            when = parse_when(m.get("schedule_at"))
            if when:
                per_acc.setdefault(m.get("account", "?"), []).append(when)
        for p, m in youtube_manifests(d):
            when = parse_when((m.get("status") or {}).get("publishAt"))
            if when:
                per_acc.setdefault("youtube", []).append(when)
    def peak(times, lo, hi, days=1):
        times = sorted(t for t in times if lo <= t < hi)
        return max((sum(1 for u in times[i:] if u - t < timedelta(days=days)) for i, t in enumerate(times)), default=0)
    for acc, ts in sorted(per_acc.items()):
        start = min(ts)
        w1, w4 = start + timedelta(days=7), start + timedelta(days=28)
        far = datetime.max
        if peak(ts, start, w1) > RAMP["week1_per_day"]:
            rep.add("WARN", "cadence", "H-CAD", f"{acc}: {peak(ts, start, w1)} posts within 24 h in the account's first week (ramp: {RAMP['week1_per_day']} a day)")
        if peak(ts, w1, w4) > RAMP["to_day28_per_day"]:
            rep.add("WARN", "cadence", "H-CAD", f"{acc}: {peak(ts, w1, w4)} posts within 24 h before day 28 (ramp: {RAMP['to_day28_per_day']} a day)")
        if peak(ts, start, far) > RAMP["ceiling_per_day"]:
            rep.add("BLOCK", "cadence", "H-CAD", f"{acc}: {peak(ts, start, far)} posts within 24 h (ceiling {RAMP['ceiling_per_day']}; beyond it the account looks mass-produced)")
        # posts bunched inside one hour read as a burst
        bursts = peak(ts, start, far, days=1 / 24)
        if bursts > 2:
            rep.add("WARN", "cadence", "H-CAD", f"{acc}: {bursts} posts within one hour; spread the day's films (11:00-14:00 and 18:00-22:00 ET windows)")
    rep.add("INFO", "cadence", "H-CAD", f"{ch}: " + (", ".join(f"{a} {len(t)} scheduled" for a, t in sorted(per_acc.items())) or "nothing scheduled") + " (ramp: 1-2 a day week one, 3-6 to day 28, ceiling 12)")


def check_cadence(rep, film):
    if SHORT_MODE:
        return check_cadence_short(rep, film)
    ch = channel_of(film)
    longs, shorts, social, network = [], [], {}, []
    for d in catalogue():
        for p, m in youtube_manifests(d):
            when = parse_when((m.get("status") or {}).get("publishAt"))
            if not when:
                continue
            network.append(when)
            if channel_of(d) == ch:
                (shorts if is_short(p, m) else longs).append(when)
        if channel_of(d) == ch:
            for p, m in social_manifests(d):
                when = parse_when(m.get("schedule_at"))
                if when:
                    social.setdefault(m.get("account", "?"), []).append(when)
    def peak(times, days):
        times = sorted(times)
        best = 0
        for i, t in enumerate(times):
            best = max(best, sum(1 for u in times[i:] if u - t < timedelta(days=days)))
        return best
    if peak(longs, 7) > CADENCE["long_per_7d"]:
        rep.add("WARN", "cadence", "H-CAD", f"{ch}: {peak(longs, 7)} long-form films scheduled within 7 days (house limit {CADENCE['long_per_7d']})")
    if peak(shorts, 1) > CADENCE["shorts_per_day"]:
        rep.add("WARN", "cadence", "H-CAD", f"{ch}: {peak(shorts, 1)} Shorts scheduled within 24 h (house limit {CADENCE['shorts_per_day']})")
    for acc, ts in social.items():
        if peak(ts, 1) > CADENCE["social_per_day"]:
            rep.add("WARN", "cadence", "H-CAD", f"{acc}: {peak(ts, 1)} posts within 24 h (house limit {CADENCE['social_per_day']})")
    if peak(network, 1) > CADENCE["network_long_per_day"]:
        rep.add("WARN", "cadence", "H-CAD", f"network: {peak(network, 1)} YouTube uploads within 24 h (quota and network-spam risk)")
    rep.add("INFO", "cadence", "H-CAD", f"{ch}: {len(longs)} long-form and {len(shorts)} Shorts scheduled; {sum(map(len, social.values()))} social posts")


# ---------------------------------------------------------------- topics, register

def check_topics(rep, film, extra_text=""):
    if SHORT_MODE:
        text = (" ".join(onscreen_words(film)) + " " + extra_text).lower()
    else:
        try:
            raw = read_text(os.path.join(film, "script.md"))
        except OSError:
            return
        sec = L.narration_section(raw)
        text = (L.strip_markup(raw if sec is None else sec, sec is None) + " " + extra_text).lower()
    for name, (rx, rules) in TOPICS.items():
        hits = re.findall(rx, text)
        if len(hits) >= 2:
            words = sorted({h if isinstance(h, str) else h[0] for h in hits})[:6]
            rep.add("WARN", "topics", rules, f"{name} ({len(hits)} mentions: {', '.join(words)}): do the topic review for {rules} and write its outcome")


def check_register(rep, today, max_age):
    try:
        txt = read_text(REGISTER)
    except OSError:
        rep.add("BLOCK", "register", "-", "references/register.md is missing")
        return
    dates = [date.fromisoformat(d) for d in re.findall(r"verified:\s*(\d{4}-\d{2}-\d{2})", txt)]
    if not dates:
        rep.add("WARN", "register", "-", "no `verified:` dates in the register")
        return
    old = min(dates)
    age = (today - old).days
    stale = sum(1 for d in dates if (today - d).days > max_age)
    if stale:
        rep.add("WARN", "register", "-", f"{stale} rule(s) last verified over {max_age} days ago (oldest {old}, {age} days): re-verify before release (SKILL.md, keeping the register current)")
    else:
        rep.add("INFO", "register", "-", f"{len(dates)} rules, all verified within {max_age} days (oldest {old})")


# ---------------------------------------------------------------- main

def render_md(film, rep):
    verdict = "BLOCK" if rep.count("BLOCK") else ("REVIEW" if rep.count("WARN") else "PASS")
    lines = [f"# Policy check: {rel(film)}", "",
             f"Verdict: **{verdict}** ({rep.count('BLOCK')} block, {rep.count('WARN')} warn, {rep.count('INFO')} info). "
             "Made by `skills/platform-policy/scripts/policy_check.py`; rule IDs are in "
             "`skills/platform-policy/references/register.md`. A pass here is half the gate: the fresh originality "
             "review (`references/originality-review.md`) is the other half.", ""]
    for area in ("manifests", "text", "audio", "sameness", "cadence", "topics", "register"):
        its = [i for i in rep.items if i["area"] == area]
        if not its:
            continue
        lines += [f"## {area}", ""]
        order = {"BLOCK": 0, "WARN": 1, "INFO": 2}
        for i in sorted(its, key=lambda x: order[x["level"]]):
            lines.append(f"- **{i['level']}** `{i['rule']}` {i['msg']}")
        lines.append("")
    lines += ["## Reviewer notes", "", "<!-- For every WARN: the reason it is fine, or what was changed. -->", ""]
    return "\n".join(lines), verdict


def main():
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("film")
    ap.add_argument("--json", action="store_true")
    ap.add_argument("--no-write", action="store_true")
    ap.add_argument("--today", help="YYYY-MM-DD (default: today)")
    ap.add_argument("--max-age", type=int, default=30)
    ap.add_argument("--short", action="store_true", help="short-form mode (default when the film has no script.md but short.js or captions.md)")
    ap.add_argument("--long", action="store_true", help="force long-form mode")
    a = ap.parse_args()
    film = os.path.abspath(a.film)
    if not os.path.isdir(film):
        sys.exit(f"not a folder: {a.film}")
    today = date.fromisoformat(a.today) if a.today else date.today()
    global SHORT_MODE
    SHORT_MODE = (a.short or is_short_film(film)) and not a.long
    rep = Report()
    if SHORT_MODE:
        rep.add("INFO", "manifests", "-", "short-form mode: on-screen words, covers and the new-account ramp are checked")
    generated = check_audio(rep, film)
    yms, sms = check_manifests(rep, film, generated)
    check_sameness(rep, film)
    check_cadence(rep, film)
    titles = " ".join(str((m.get("snippet") or {}).get("title", "")) for _, m in yms)
    check_topics(rep, film, titles)
    check_register(rep, today, a.max_age)
    md, verdict = render_md(film, rep)
    if not a.no_write:
        os.makedirs(os.path.join(film, "review"), exist_ok=True)
        with open(os.path.join(film, "review", "policy-check.md"), "w", encoding="utf-8") as f:
            f.write(md)
    if a.json:
        print(json.dumps({"film": rel(film), "verdict": verdict, "items": rep.items}, indent=1))
    else:
        print(md)
    sys.exit(1 if verdict == "BLOCK" else 0)


if __name__ == "__main__":
    main()
