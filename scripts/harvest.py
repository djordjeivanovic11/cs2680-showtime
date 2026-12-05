#!/usr/bin/env python3
# needs the author's machine; outputs are committed in data/
"""Harvest the evidence already in the Showtime repo into CSVs for the CS2680 final project.

    python3 -I scripts/harvest.py                 # everything (about 2-4 min, no renders)
    python3 -I scripts/harvest.py --skip-gates    # films, platform, render, reviews only
    python3 -I scripts/harvest.py --lint full     # also run lint.mjs per film (renders frames
                                                                      # in memory: hours for the whole catalogue)

Run from the repo root. Writes data/*.csv and data/raw/ (raw scanner output per film).

What it never does: render or encode video, call ElevenLabs or any network API, write inside films/, post anything.
policy_check.py runs with --no-write (so it does not write <film>/review/policy-check.md) and a fixed --today, and
beatsheet.mjs runs with --check (so it does not rewrite audio/timing.json or beats.md).

Outputs
  films.csv          one row per film folder in films/why-arcade/ (folders starting with _ and plain files skipped)
  gates.csv          one row per (film, gate): exit code, ERROR/WARN/BLOCK/INFO counts, rule codes, raw output path
  platform.csv       Instagram scoreboard: history.md rows plus the local ops store (social.sqlite, read-only) if present
  platform_account.csv  account-level Instagram metrics from the ops store
  render.csv         one row per out/render-report.json written by render.mjs when the master was made
  reviews.csv        reviewer verdicts: overnight review table (2026-11-14) and the batch audit (2026-11-13)
  env.json           machine, tool versions, git commit, date of the harvest

Every value is read from a file or a command; nothing is estimated here. Empty cell = not present / not measured.
"""

import argparse
import concurrent.futures as cf
import csv
import glob
import json
import os
import platform as pyplatform
import re
import sqlite3
import subprocess
import sys
from datetime import datetime, timezone

ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
COURSE = ROOT
DATA = os.path.join(COURSE, "data")
RAW = os.path.join(DATA, "raw")
FILMS = os.path.join(ROOT, "films", "why-arcade")
TODAY = "2026-12-03"
OPS_HOME = os.environ.get("SHOWTIME_OPS_HOME") or os.path.expanduser("~/Library/Application Support/showtime-ops")


def rel(p):
    return os.path.relpath(p, ROOT)


def run(cmd, timeout=300):
    """Run a command from the repo root; return (exit, combined output). Exit -9 means timeout."""
    try:
        p = subprocess.run(cmd, cwd=ROOT, capture_output=True, text=True, timeout=timeout)
        return p.returncode, (p.stdout or "") + (("\n[stderr]\n" + p.stderr) if p.stderr.strip() else "")
    except subprocess.TimeoutExpired as e:
        out = e.stdout.decode() if isinstance(e.stdout, bytes) else (e.stdout or "")
        return -9, out + f"\n[timeout after {timeout}s]"


def write_csv(name, rows, cols):
    path = os.path.join(DATA, name)
    with open(path, "w", newline="") as f:
        w = csv.DictWriter(f, fieldnames=cols, extrasaction="ignore")
        w.writeheader()
        for r in rows:
            w.writerow({k: ("" if r.get(k) is None else r.get(k)) for k in cols})
    print(f"wrote {rel(path)} ({len(rows)} rows)")


def film_dirs():
    out = []
    for name in sorted(os.listdir(FILMS)):
        p = os.path.join(FILMS, name)
        if name.startswith(("_", ".")) or not os.path.isdir(p) or name == "scout":
            continue
        out.append(p)
    return out


# ---------------------------------------------------------------- films.csv

LEDGER_ROW = re.compile(r"^\|\s*\**([A-Z]{0,3}-?\d+[a-z]?)\**\s*\|")
ISO = re.compile(r"\b(2026-1[0-2]-\d{2})\b")


def ledger_facts(d):
    p = os.path.join(d, "research", "ledger.md")
    if not os.path.exists(p):
        return {"has_ledger": 0}
    txt = open(p, encoding="utf-8", errors="replace").read()
    rows = [l for l in txt.splitlines() if LEDGER_ROW.match(l)]
    head_dates = ISO.findall("\n".join(txt.splitlines()[:6]))
    return {"has_ledger": 1, "ledger_entries": len(rows), "ledger_date": min(head_dates) if head_dates else None}


def git_first_add(path):
    code, out = run(["git", "log", "--diff-filter=A", "--follow", "--format=%ad", "--date=short", "--", rel(path)], 60)
    dates = [l.strip() for l in out.splitlines() if ISO.match(l.strip())]
    return dates[-1] if dates else None


def ffprobe(mp4):
    code, out = run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries",
                     "stream=width,height,r_frame_rate,avg_frame_rate,nb_frames,codec_name:format=duration,size",
                     "-of", "json", rel(mp4)], 60)
    try:
        j = json.loads(out.split("\n[stderr]")[0])
        s = j["streams"][0]
        num, den = s.get("r_frame_rate", "0/1").split("/")
        return {"mp4_duration_s": round(float(j["format"]["duration"]), 3), "mp4_width": s.get("width"),
                "mp4_height": s.get("height"), "mp4_fps": round(float(num) / float(den), 3) if float(den) else None,
                "mp4_codec": s.get("codec_name"), "mp4_size_mb": round(int(j["format"]["size"]) / 1e6, 2)}
    except Exception:
        return {"mp4_probe_error": out[:120]}


def credits(d):
    """Credits from machine-written files (observed = the API's own figure; estimate = a dry-run ceiling)."""
    r = {}
    prov = os.path.join(d, "audio", "provenance.json")
    if os.path.exists(prov):
        try:
            items = json.load(open(prov))
            items = items if isinstance(items, list) else items.get("lines", [])
            gen = [i for i in items if isinstance(i, dict) and i.get("provider") == "elevenlabs"]
            r["voice_generations"] = len(gen)
            r["voice_chars_generated"] = sum(int(i.get("characters") or 0) for i in gen)
            rep = [i.get("creditsReported") for i in gen if i.get("creditsReported") is not None]
            r["voice_credits_reported_observed"] = sum(int(x) for x in rep) if rep else None
            r["voice_generations_with_report"] = len(rep)
        except Exception as e:
            r["voice_generations"] = f"parse error: {e}"[:60]
    takes, ceil, seen = 0, 0, 0
    for f in glob.glob(os.path.join(d, "audio", "music", "*.json")):
        try:
            j = json.load(open(f))
        except Exception:
            continue
        if "estimateCeiling" in j or "creditsSeen" in j:
            takes += 1
            ceil += int(j.get("estimateCeiling") or 0)
            seen += int(j.get("creditsSeen") or 0)
    r["music_eleven_takes"] = takes
    r["music_ceiling_estimate"] = ceil if takes else None
    r["music_credits_seen_observed"] = seen if takes else None
    sp = os.path.join(d, "audio", "sound-spend.json")
    if os.path.exists(sp):
        try:
            r["sound_spend_json_credits"] = json.load(open(sp)).get("elevenlabs_credits_spent")
        except Exception:
            pass
    return r


NUM = r"\*{0,2}~?(?:about\s+)?(\d{1,3}(?:,\d{3})+|\d{2,6})\*{0,2}"
CEIL = re.compile(r"ceiling\s*(?:of\s*|about\s*|\*\*)?" + NUM + r"|" + NUM + r"\s*credits?\s*\(?ceiling|" + r"ceiling\s+" + NUM, re.I)
OBS = re.compile(NUM + r"\s*credits?\s*(?:reported|spent|measured)|real spend:?\s*" + NUM + r"|spend:?\s*" + NUM + r"\s*credits", re.I)


def status_facts(d):
    p = os.path.join(d, "STATUS.md")
    if not os.path.exists(p):
        return {"has_status": 0}
    txt = open(p, encoding="utf-8", errors="replace").read()

    def nums(rx):
        out = []
        for m in rx.finditer(txt):
            v = next((g for g in m.groups() if g), None)
            if v:
                out.append(int(v.replace(",", "")))
        return out

    ce, ob = nums(CEIL), nums(OBS)
    first = next((l.strip() for l in txt.splitlines() if l.strip()), "")
    return {"has_status": 1, "status_first_line": first[:90].replace("|", "/"),
            "status_ceiling_mentions_estimate": ";".join(map(str, ce)),
            "status_spend_mentions_observed": ";".join(map(str, ob))}


def film_row(d):
    slug = os.path.basename(d)
    r = {"slug": slug}
    sj = os.path.join(d, "short.js")
    r["has_short_js"] = int(os.path.exists(sj))
    r["has_film_js"] = int(os.path.exists(os.path.join(d, "film.js")))
    r["short_js_first_commit"] = git_first_add(sj) if r["has_short_js"] else None
    r.update(ledger_facts(d))
    if r["has_short_js"]:
        code, out = run(["node", rel(os.path.join(COURSE, "scripts", "dump_short.mjs")), rel(d)], 60)
        try:
            j = json.loads(out.strip().splitlines()[0])
        except Exception:
            j = {"ok": False, "error": out[:120]}
        r["short_js_import_ok"] = int(bool(j.get("ok")))
        for k in ("title", "bpm", "beats", "music_beats", "say_lines", "say_words", "plate_words", "has_choices",
                  "has_character", "has_openings", "beats_exported"):
            v = j.get(k)
            r[k] = int(v) if isinstance(v, bool) else v
        if not j.get("ok"):
            r["short_js_error"] = j.get("error")
    tj = os.path.join(d, "audio", "timing.json")
    if os.path.exists(tj):
        try:
            t = json.load(open(tj))
            r["timing_json_duration_s"] = t.get("duration")
            r["timing_json_synthetic"] = int(bool(t.get("synthetic")))
            r["timing_json_source"] = t.get("source")
        except Exception:
            pass
    bm = os.path.join(d, "beats.md")
    if os.path.exists(bm):
        m = re.search(r"(\d+) beats · ([\d.]+) s", open(bm, encoding="utf-8").read())
        if m:
            r["beats_md_beats"], r["beats_md_duration_s"] = int(m.group(1)), float(m.group(2))
    dur = r.get("timing_json_duration_s") or r.get("beats_md_duration_s")
    r["planned_duration_s"] = dur
    r["planned_duration_source"] = "audio/timing.json" if r.get("timing_json_duration_s") else ("beats.md" if dur else None)
    if dur and r.get("say_words"):
        r["spoken_words_per_s"] = round(r["say_words"] / float(dur), 2)
    mp4s = sorted(glob.glob(os.path.join(d, "out", "*.mp4")))
    r["mp4_count"] = len(mp4s)
    main = os.path.join(d, "out", "film.mp4")
    if mp4s:
        pick = main if os.path.exists(main) else mp4s[0]
        r["mp4_file"] = rel(pick)
        r.update(ffprobe(pick))
    r.update(status_facts(d))
    r.update(credits(d))
    return r


FILM_COLS = ["slug", "short_js_first_commit", "ledger_date", "has_short_js", "has_film_js", "short_js_import_ok",
             "title", "has_ledger", "ledger_entries", "beats", "beats_md_beats", "music_beats", "bpm", "say_lines",
             "say_words", "plate_words", "spoken_words_per_s", "has_choices", "has_character", "has_openings",
             "beats_exported", "planned_duration_s", "planned_duration_source", "timing_json_duration_s",
             "timing_json_synthetic", "beats_md_duration_s", "mp4_count", "mp4_file", "mp4_duration_s", "mp4_width",
             "mp4_height", "mp4_fps", "mp4_codec", "mp4_size_mb", "has_status", "status_first_line",
             "voice_generations", "voice_generations_with_report", "voice_chars_generated",
             "voice_credits_reported_observed", "music_eleven_takes", "music_ceiling_estimate",
             "music_credits_seen_observed", "sound_spend_json_credits", "status_ceiling_mentions_estimate",
             "status_spend_mentions_observed", "short_js_error"]


# ---------------------------------------------------------------- gates.csv

LINE_LEVEL = re.compile(r"^\s*-\s*(ERROR|WARN|BLOCK|INFO|NOTE)\s+([A-Z][A-Z0-9-]+)")
BANNED = [r"\bDate\.now\s*\(", r"\bnew Date\s*\(", r"\bMath\.random\s*\(", r"\bperformance\.now\s*\(",
          r"\b(setTimeout|setInterval|requestAnimationFrame)\s*\("]  # copied from toolkits/pixel-space/tools/lint.mjs
RAW_CUE = re.compile(r"\b(at|from|to|until)\s*:\s*-?\d")
RAW_SPAN = re.compile(r"\bspan\s*:\s*\[\s*-?\d")


def save_raw(slug, tool, text):
    d = os.path.join(RAW, "gates", slug)
    os.makedirs(d, exist_ok=True)
    p = os.path.join(d, f"{tool}.txt")
    open(p, "w").write(text)
    return rel(p)


def count_levels(text):
    c = {"ERROR": 0, "WARN": 0, "BLOCK": 0, "INFO": 0}
    rules = []
    for l in text.splitlines():
        m = LINE_LEVEL.match(l)
        if m:
            lvl = "INFO" if m.group(1) == "NOTE" else m.group(1)
            c[lvl] += 1
            rules.append(m.group(2))
    return c, rules


def gate_rows(d, lint_mode, lint_timeout):
    slug = os.path.basename(d)
    sj = os.path.join(d, "short.js")
    rows = []

    def add(tool, code, c, rules, status, raw, extra=""):
        rows.append({"slug": slug, "gate": tool, "exit": code, "status": status, "n_error": c.get("ERROR", 0),
                     "n_warn": c.get("WARN", 0), "n_block": c.get("BLOCK", 0), "n_info": c.get("INFO", 0),
                     "rules": ";".join(sorted(set(rules))), "detail": extra, "raw": raw})

    # human-voice tells (JSON)
    code, out = run(["python3", "-I", "skills/human-voice/scripts/tells.py", rel(sj), "--json"])
    raw = save_raw(slug, "tells", out)
    try:
        j = json.loads(out.split("\n[stderr]")[0])
        c = {"ERROR": 0, "WARN": 0, "BLOCK": 0, "INFO": 0}
        rules = []
        for i in j.get("issues", []):
            c[i.get("level", "INFO")] = c.get(i.get("level", "INFO"), 0) + 1
            rules.append(re.sub(r"[^A-Za-z0-9]+", "-", str(i.get("rule", "")))[:40].strip("-"))
        m = j.get("metrics", {})
        add("tells", code, c, rules, "ran", raw, f"words={m.get('words')};plates={m.get('plates')}")
    except Exception:
        add("tells", code, {}, [], "parse-failed", raw)

    # human-voice tells on the spoken lines (short.js `say`), one per line in a text file (tells.py's "script" mode)
    code, out = run(["node", rel(os.path.join(COURSE, "scripts", "dump_short.mjs")), rel(d)], 60)
    try:
        says = json.loads(out.strip().splitlines()[0]).get("says") or []
    except Exception:
        says = []
    if says:
        lp = os.path.join(RAW, "gates", slug, "say_lines.txt")
        os.makedirs(os.path.dirname(lp), exist_ok=True)
        open(lp, "w").write("\n".join(s.replace("*", "").strip() for s in says) + "\n")
        code, out = run(["python3", "-I", "skills/human-voice/scripts/tells.py", rel(lp), "--json"])
        raw = save_raw(slug, "tells_spoken", out)
        try:
            j = json.loads(out.split("\n[stderr]")[0])
            c = {"ERROR": 0, "WARN": 0, "BLOCK": 0, "INFO": 0}
            rules = []
            for i in j.get("issues", []):
                c[i.get("level", "INFO")] = c.get(i.get("level", "INFO"), 0) + 1
                rules.append(re.sub(r"[^A-Za-z0-9]+", "-", str(i.get("rule", "")))[:40].strip("-"))
            add("tells_spoken", code, c, rules, "ran", raw, f"lines={len(says)}")
        except Exception:
            add("tells_spoken", code, {}, [], "parse-failed", raw)
    else:
        add("tells_spoken", "", {}, [], "skipped-no-lines", "")

    for tool, script in (("creative_check", "skills/creativity/scripts/creative_check.py"),
                         ("character_check", "skills/character/scripts/character_check.py")):
        code, out = run(["python3", "-I", script, rel(sj)])
        raw = save_raw(slug, tool, out)
        c, rules = count_levels(out)
        status = "skipped-no-beats" if "no beats yet" in out else "skipped-no-lines" if "no spoken lines yet" in out else "ran"
        head = next((l for l in out.splitlines() if l.startswith(("CREATIVITY SCAN", "CHARACTER SCAN"))), "")
        detail = head.split("):", 1)[1].strip() if "):" in head else ""
        add(tool, code, c, rules, status, raw, detail)

    code, out = run(["python3", "-I", "skills/platform-policy/scripts/policy_check.py", rel(d), "--json", "--no-write",
                     "--today", TODAY])
    raw = save_raw(slug, "policy_check", out)
    try:
        j = json.loads(out.split("\n[stderr]")[0])
        c = {"ERROR": 0, "WARN": 0, "BLOCK": 0, "INFO": 0}
        rules = []
        for i in j.get("items", []):
            c[i["level"]] = c.get(i["level"], 0) + 1
            if i["level"] != "INFO":
                rules.append(i.get("rule", "-"))
        add("policy_check", code, c, rules, "ran", raw, f"verdict={j.get('verdict')}")
    except Exception:
        add("policy_check", code, {}, [], "parse-failed", raw)

    code, out = run(["node", "toolkits/pixel-space/tools/beatsheet.mjs", rel(d), "--check"])
    raw = save_raw(slug, "beatsheet_check", out)
    probs = []
    if "## Problems" in out:
        probs = [l for l in out.split("## Problems", 1)[1].splitlines() if l.startswith("- ")]
    m = re.search(r"(\d+) beats · ([\d.]+) s", out)
    add("beatsheet_check", code, {"ERROR": len(probs)}, [], "ran" if m else "failed", raw,
        f"plan_beats={m.group(1)};plan_duration_s={m.group(2)}" if m else out.strip().splitlines()[-1][:100] if out.strip() else "")

    if lint_mode in ("static", "both"):
        # The static half of lint.mjs (determinism bans in all film code, raw seconds in scenes); no frames drawn.
        errs = []
        for root, dirs, files in os.walk(d):
            dirs[:] = [x for x in dirs if x not in ("out", "node_modules")]
            if os.path.join(d, "tools") in root:
                continue
            for fn in files:
                if not re.search(r"\.m?js$", fn):
                    continue
                fp = os.path.join(root, fn)
                cues = f"{os.sep}scenes{os.sep}" in fp
                for i, line in enumerate(open(fp, encoding="utf-8", errors="replace"), 1):
                    code_part = re.sub(r"//.*$", "", line)
                    for rx in BANNED:
                        if re.search(rx, code_part):
                            errs.append(f"{rel(fp)}:{i}: determinism ({rx})")
                    if cues and "not-a-time" not in line and (RAW_CUE.search(code_part) or RAW_SPAN.search(code_part)):
                        errs.append(f"{rel(fp)}:{i}: raw seconds where a cue belongs")
        raw = save_raw(slug, "lint_static", "\n".join(errs) or "clean")
        det = sum("determinism" in e for e in errs)
        add("lint_static", 1 if errs else 0, {"ERROR": len(errs)}, (["DETERMINISM"] if det else []) +
            (["RAW-CUE"] if len(errs) > det else []), "ran", raw, f"determinism={det};raw_cue={len(errs) - det}")
    if lint_mode in ("full", "both"):
        code, out = run(["node", "toolkits/pixel-space/tools/lint.mjs", rel(d)], lint_timeout)
        raw = save_raw(slug, "lint_full", out)
        c = {"ERROR": sum(l.startswith("ERROR") for l in out.splitlines()),
             "WARN": sum(l.startswith("WARN") for l in out.splitlines())}
        add("lint_full", code, c, [], "timeout" if code == -9 else "ran", raw)
    return rows


GATE_COLS = ["slug", "gate", "exit", "status", "n_error", "n_warn", "n_block", "n_info", "rules", "detail", "raw"]


# ---------------------------------------------------------------- platform.csv

TITLE_TO_SLUG = [("owl", "owl-head-270"), ("cheapest car", "yugo-cheapest-car"), ("grand theft auto", "grand-theft-auto"),
                 ("cops", "gta-cop-bug"), ("hotel tv", "gta-hotel-leak")]


def num(s):
    s = (s or "").replace("*", "").replace(",", "").strip()
    m = re.match(r"^(-?\d+(?:\.\d+)?)", s)
    return float(m.group(1)) if m else None


def platform_rows():
    rows = []
    hist = os.path.join(ROOT, "channels", "why-arcade", "history.md")
    txt = open(hist, encoding="utf-8").read()
    sec = txt.split("## Scoreboard (Instagram)", 1)[1].split("\n## ", 1)[0]
    for l in sec.splitlines():
        cells = [c.strip() for c in l.strip().strip("|").split("|")]
        if len(cells) < 12 or not ISO.match(cells[0]):
            continue
        read, film, spec, posted, length, reach, skip, watch, share, like, save, follows = cells[:12]
        wm = re.search(r"([\d.]+)\s*s\s*\((\d+)%\)", watch.replace("*", ""))
        sm = re.search(r"\((\d+)\)", share)
        vm = re.search(r"\((\d+)\)", save)
        rows.append({"source": "channels/why-arcade/history.md (Scoreboard, from ops.social pull)", "platform": "instagram",
                     "read": read, "film": film.split(" ")[0], "spec": spec, "posted": posted, "length_s": num(length),
                     "reach": num(reach), "skip_rate_pct": num(skip), "avg_watch_s": float(wm.group(1)) if wm else None,
                     "avg_watch_pct_of_length": float(wm.group(2)) if wm else None, "share_rate_pct": num(share),
                     "shares": int(sm.group(1)) if sm else None, "like_rate_pct": num(like),
                     "save_rate_pct": num(save), "saves": int(vm.group(1)) if vm else None,
                     "notes": (cells[12] if len(cells) > 12 else "")[:160]})
    acct = []
    db = os.path.join(OPS_HOME, "social.sqlite")
    if os.path.exists(db):
        con = sqlite3.connect(f"file:{db}?mode=ro", uri=True)
        posts = {r[0]: (r[1], r[2], r[3]) for r in con.execute("select remote_id, created_at, title, platform from remote_posts")}
        met = {}
        for rid, pulled, age, metric, value in con.execute(
                "select remote_id, pulled_at, age_hours, metric, value from post_metrics"):
            met.setdefault((rid, pulled, age), {})[metric] = value
        for (rid, pulled, age), m in sorted(met.items(), key=lambda x: x[0][1]):
            created, title, plat = posts.get(rid, (None, "", None))
            slug = next((s for k, s in TITLE_TO_SLUG if k in (title or "").lower()), None)
            reach = m.get("reach")
            rows.append({"source": "ops store social.sqlite post_metrics (Instagram Graph API via ops.social pull; read-only)",
                         "platform": plat, "read": pulled, "film": slug, "posted": created, "age_hours": age,
                         "title": (title or "").split("\n", 1)[0][:80],
                         "notes": "follows: not reported per Reel by the Graph API (account total only)",
                         "reach": reach, "views": m.get("views"),
                         "skip_rate_pct": round(m["skip_rate_3s"] * 100, 1) if m.get("skip_rate_3s") is not None else None,
                         "avg_watch_s": m.get("avg_watch_s"), "total_watch_s": m.get("total_watch_s"),
                         "shares": m.get("shares"), "saves": m.get("saves"), "likes": m.get("likes"),
                         "comments": m.get("comments"), "interactions": m.get("interactions"),
                         "share_rate_pct": round(100 * m["shares"] / reach, 3) if reach and m.get("shares") is not None else None,
                         "save_rate_pct": round(100 * m["saves"] / reach, 3) if reach and m.get("saves") is not None else None,
                         "like_rate_pct": round(100 * m["likes"] / reach, 2) if reach and m.get("likes") is not None else None})
        for plat, account, day, metric, value, pulled in con.execute(
                "select platform, account, day, metric, value, pulled_at from account_metrics order by day, metric"):
            acct.append({"source": "ops store social.sqlite account_metrics", "platform": plat, "day": day,
                         "metric": metric, "value": value, "read": pulled})
        con.close()
    # followers over time: the API store keeps no follower count; history.md records it per read
    m = re.search(r"\*\*(\d+) followers\*\* at this read", txt)
    if m:
        acct.append({"source": "channels/why-arcade/history.md (ops.social check at the 2026-11-17 pull)",
                     "platform": "instagram", "day": "2026-11-17", "metric": "followers_count",
                     "value": float(m.group(1)), "read": "2026-11-17"})
    return rows, acct


PLAT_COLS = ["source", "platform", "read", "film", "title", "spec", "posted", "age_hours", "length_s", "reach", "views",
             "skip_rate_pct", "avg_watch_s", "avg_watch_pct_of_length", "total_watch_s", "shares", "share_rate_pct",
             "saves", "save_rate_pct", "likes", "like_rate_pct", "comments", "interactions", "follows", "notes"]


# ---------------------------------------------------------------- render.csv

def render_rows():
    rows = []
    for f in sorted(glob.glob(os.path.join(FILMS, "*", "out", "render-report.json"))):
        try:
            j = json.load(open(f))
        except Exception:
            continue
        lo = j.get("loudness") or {}
        rows.append({"slug": f.split(os.sep)[-3], "frames": j.get("frames"), "rendered": j.get("rendered"),
                     "workers": j.get("workers"), "render_wall_s": j.get("renderWallS"), "render_fps": j.get("renderFps"),
                     "per_frame_ms_per_worker": j.get("perFrameMs"), "encoder": j.get("encoder"),
                     "encode_s": j.get("encodeS"), "encode_fps": j.get("encodeFps"), "total_s": j.get("totalS"),
                     "lufs": lo.get("lufs"), "true_peak_dbtp": lo.get("truePeak"), "loudness_ok": lo.get("ok"),
                     "runtime": j.get("runtime"), "is_remux_note": int("note" in j),
                     "fully_rendered": int(bool(j.get("frames")) and j.get("rendered") == j.get("frames") and (j.get("workers") or 0) > 0),
                     "mtime": datetime.fromtimestamp(os.path.getmtime(f), timezone.utc).strftime("%Y-%m-%d"),
                     "source": rel(f)})
    return rows


REND_COLS = ["slug", "frames", "rendered", "workers", "render_wall_s", "render_fps", "per_frame_ms_per_worker", "encoder",
             "encode_s", "encode_fps", "total_s", "lufs", "true_peak_dbtp", "loudness_ok", "fully_rendered",
             "is_remux_note", "runtime", "mtime", "source"]


# ---------------------------------------------------------------- reviews.csv

def review_rows():
    rows = []
    st = os.path.join(FILMS, "_review", "overnight-2026-11-14", "STATUS.md")
    if os.path.exists(st):
        for l in open(st, encoding="utf-8"):
            cells = [c.strip() for c in l.strip().strip("|").split("|")]
            if len(cells) >= 9 and cells[0] not in ("Film", "---") and not cells[0].startswith("-") and "`" not in cells[0] \
                    and l.startswith("| ") and re.match(r"^[a-z0-9-]+$", cells[0]):
                v = cells[3].replace("*", "")
                cls = ("not reviewed" if "not reviewed" in v else "no verdict" if "no verdict" in v else
                       "fix first" if v.startswith("fix first") else "rebuild" if "rebuild" in v else
                       "ready on picture, no narrator" if "ready on picture" in v else
                       "ready for the owner" if v.startswith("ready for the owner") else v)
                rows.append({"source": rel(st), "date": "2026-11-14", "film": cells[0], "where": cells[1],
                             "verdict": v, "verdict_class": cls, "must_fix_open": cells[4], "narrator": cells[5],
                             "master_on_release": cells[6], "listened_by_person": cells[8],
                             "report_exists": int(os.path.exists(os.path.join(os.path.dirname(st), cells[0] + ".md")))})
    ba = os.path.join(ROOT, "channels", "why-arcade", "audits", "batch-review-2026-11-13.md")
    if os.path.exists(ba):
        sec = open(ba, encoding="utf-8").read().split("## 1. Per film", 1)[1].split("**", 1)[0]
        for l in sec.splitlines():
            cells = [c.strip() for c in l.strip().strip("|").split("|")]
            if len(cells) == 2 and cells[1] in ("SHIP", "FIX", "REWORK"):
                rows.append({"source": rel(ba), "date": "2026-11-13", "film": cells[0], "verdict": cells[1],
                             "verdict_class": cells[1].lower()})
    return rows


REV_COLS = ["source", "date", "film", "where", "verdict", "verdict_class", "must_fix_open", "narrator",
            "master_on_release", "listened_by_person", "report_exists"]


# ---------------------------------------------------------------- main

def env():
    def v(cmd):
        c, o = run(cmd, 30)
        return o.strip().splitlines()[0] if o.strip() else None
    return {"harvested_at_utc": datetime.now(timezone.utc).isoformat(timespec="seconds"), "today_flag": TODAY,
            "git_commit": v(["git", "rev-parse", "HEAD"]), "git_branch": v(["git", "rev-parse", "--abbrev-ref", "HEAD"]),
            "machine": v(["sysctl", "-n", "machdep.cpu.brand_string"]) or pyplatform.processor(),
            "cpu_count": os.cpu_count(), "os": pyplatform.platform(), "python": sys.version.split()[0],
            "node": v(["node", "-v"]), "ffprobe": v(["ffprobe", "-version"]),
            "ops_store_present": os.path.exists(os.path.join(OPS_HOME, "social.sqlite"))}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--skip-gates", action="store_true")
    ap.add_argument("--lint", choices=("static", "full", "both", "off"), default="static")
    ap.add_argument("--lint-timeout", type=int, default=1800)
    ap.add_argument("--jobs", type=int, default=4)
    ap.add_argument("--only", help="comma-separated slugs (debugging)")
    a = ap.parse_args()
    os.makedirs(RAW, exist_ok=True)
    dirs = film_dirs()
    if a.only:
        dirs = [d for d in dirs if os.path.basename(d) in a.only.split(",")]
    e = env()
    json.dump(e, open(os.path.join(DATA, "env.json"), "w"), indent=1)

    with cf.ThreadPoolExecutor(a.jobs) as ex:
        films = list(ex.map(film_row, dirs))
    write_csv("films.csv", films, FILM_COLS)

    if not a.skip_gates:
        targets = [d for d in dirs if os.path.exists(os.path.join(d, "short.js"))]
        with cf.ThreadPoolExecutor(a.jobs) as ex:
            gates = [r for rows in ex.map(lambda d: gate_rows(d, a.lint, a.lint_timeout), targets) for r in rows]
        write_csv("gates.csv", gates, GATE_COLS)
        for tool, script in (("creative_channel", "skills/creativity/scripts/creative_check.py"),
                             ("character_channel", "skills/character/scripts/character_check.py")):
            c, o = run(["python3", "-I", script, "--channel", "films/why-arcade"])
            open(os.path.join(RAW, f"{tool}.txt"), "w").write(f"exit {c}\n{o}")

    plat, acct = platform_rows()
    write_csv("platform.csv", plat, PLAT_COLS)
    write_csv("platform_account.csv", acct, ["source", "platform", "day", "metric", "value", "read"])
    write_csv("render.csv", render_rows(), REND_COLS)
    write_csv("reviews.csv", review_rows(), REV_COLS)


if __name__ == "__main__":
    main()
