#!/usr/bin/env python3
# needs the author's machine and the private studio repository (not included); results are committed in eval/ablation/
"""Ablation runner: one beat sheet (or script) per held-out question, arm and trial, through `claude -p`.

    python3 -I eval/run_ablation.py --dry-run                  # plan + cost ceiling, runs nothing
    python3 -I eval/run_ablation.py --dry-run --questions H01-H06 --arms full,bare
    python3 -I eval/run_ablation.py --questions H01-H06 --pilot --yes     # one run per arm, after the dry run

Arms (eval/lib/common.py ARMS):
  full    (A)   fresh worktree at the frozen commit, skills + hooks + scanners + CLAUDE.md
  bare    (B)   fresh worktree, toolkit + channels/why-arcade/format.md + one example film only; no skills,
                hooks, scanners, CLAUDE.md or other method docs
  alone   (C)   the same model in an empty folder, safe mode (no CLAUDE.md, skills, plugins, hooks), asked for a
                60 s script with plates and narration as JSON
  nohooks (A-h) full, with the hooks removed from .claude/settings.json            (optional, --arms)
  nogates (A-g) full, with the three scanner calls stubbed out of the edit hooks and the scanner scripts
                deleted from the worktree                                            (optional, --arms)

Fixed per run: model id, effort, prompt file (sha256 recorded), per-run budget cap (--max-budget-usd, enforced by
the CLI), allowed tools, no session persistence. The CLI has no temperature flag, so sampling is the model's
default; the 3 trials measure that spread.

What it never does: render or encode video, call ElevenLabs, commit, push or post. Repo arms run with an allowlist
(--permission-prompts none denies anything not on it): file tools, skills, subagents, web search, and Bash only for
the free scanners and `beatsheet.mjs`. Keys for every other service are stripped from the child's environment, and
a fresh worktree has no `.env` (git-ignored).

Outputs under eval/ablation/:
  plan.csv            the randomized run order (seed 2680), written before the first run
  runs/<run_id>/      prompt.txt, cmd.json, cli.json (the CLI's stream-json output), init.json (the session's init
                      event: tools, skills, plugins, MCP servers it loaded), stderr.txt, beats.json,
                      output/ (the film folder, or answer.json for arm alone), git_status.txt
  runs.csv            one row per finished run: tokens, cost, time, turns, exit status (appended; resumable)
"""

import argparse
import datetime as dt
import hashlib
import json
import os
import random
import re
import shutil
import subprocess
import sys
import time

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "lib"))
import common as C  # noqa: E402

PROMPTS = os.path.join(C.EVAL, "prompts")
PLAN_CSV = os.path.join(C.ABLATION, "plan.csv")
RUNS_CSV = os.path.join(C.ABLATION, "runs.csv")
RUN_COLS = ["run_id", "arm", "letter", "qid", "category", "trial", "order", "model_requested", "models_seen", "effort",
            "budget_cap_usd", "web", "commit", "prompt_sha256", "start_utc", "wall_s", "exit_code", "is_error",
            "subtype", "num_turns", "duration_ms", "duration_api_ms", "total_cost_usd", "input_tokens",
            "output_tokens", "cache_creation_input_tokens", "cache_read_input_tokens", "output_found",
            "files_changed_outside_film", "cli_version", "init_found", "n_tools", "n_skills", "n_plugins",
            "n_mcp_servers", "n_slash_commands", "skills_loaded", "plugins_loaded", "mcp_servers_loaded", "builtin_plugins", "isolation",
            "notes"]

DEFAULT_MODEL = "claude-opus-5-5"
DEFAULT_EFFORT = "high"
BUDGET_REPO = 4.00   # USD cap per repo-arm run (a chosen ceiling, not a measurement)
BUDGET_ALONE = 1.00  # USD cap per alone-arm run (a chosen ceiling, not a measurement)

REMOVE_ALWAYS = ["course", "strategy/research"]  # heldout-questions.md rule 5
BARE_REMOVE = [".claude", ".agents", ".claude-plugin", "CLAUDE.md", "AGENTS.md", "AZURE.md", "DECISIONS.md", "GOAL.md",
               "STRATEGY.md", "README.md", "skills", "commands", "plugins", "plugin.json", "docs", "strategy", "ops",
               "site", "channels/_network", "channels/_persona", "films/tests"]
BARE_KEEP_CHANNEL = {"format.md", "brand", "short-brand.mjs"}
NOGATES_HOOKS = ["skills/creativity/scripts/creativity-hook.mjs", "skills/character/scripts/character-hook.mjs",
                 "skills/human-voice/scripts/human-voice-hook.mjs"]
NOGATES_DELETE = ["skills/creativity/scripts/creative_check.py", "skills/character/scripts/character_check.py",
                  "skills/human-voice/scripts/tells.py", "skills/platform-policy/scripts/policy_check.py",
                  "skills/attention/scripts/hook_check.py"]

ALLOWED_REPO = ["Read", "Write", "Edit", "Glob", "Grep", "Skill", "Agent", "Task", "TodoWrite",
                "Bash(python3 -I skills/*)", "Bash(python3 skills/*)",
                "Bash(node toolkits/pixel-space/tools/beatsheet.mjs *)",
                "Bash(ls *)", "Bash(cat *)", "Bash(head *)", "Bash(grep *)", "Bash(wc *)", "Bash(mkdir *)"]
DENIED_REPO = ["Bash(node toolkits/pixel-space/render/*)", "Bash(node toolkits/pixel-space/tools/short.mjs *)",
               "Bash(node toolkits/pixel-space/tools/keyframes.mjs *)", "Bash(*--generate*)", "Bash(git commit*)",
               "Bash(git push*)", "Bash(uv run*)", "Bash(curl*)", "Bash(npm *)"]
WEB_TOOLS = ["WebSearch", "WebFetch"]
SECRET_ENV = re.compile(r"ELEVEN|OPENAI|GEMINI|GOOGLE|YOUTUBE|TIKTOK|INSTAGRAM|META_|FACEBOOK|UPLOAD_POST|VERCEL|"
                        r"GITHUB_TOKEN|GH_TOKEN|AWS_|AZURE", re.I)


def slug_for(qid):
    return f"eval-{qid.lower()}"


def prompt_for(arm, q):
    name = "alone.txt" if arm == "alone" else "repo_arm.txt"
    text = open(os.path.join(PROMPTS, name), encoding="utf-8").read()
    return text.replace("{QUESTION}", q["question"]).replace("{SLUG}", slug_for(q["id"])), name


def build_plan(arms, questions, trials):
    rows = []
    for q in questions:
        for arm in arms:
            for t in range(1, trials + 1):
                rows.append({"run_id": f"{arm}-{q['id']}-t{t}", "arm": arm, "letter": C.ARMS[arm]["letter"],
                             "qid": q["id"], "category": q["category"], "trial": t})
    rnd = random.Random(C.SEED)
    rnd.shuffle(rows)  # one fixed order, so fatigue, rate limits and model drift are not tied to one arm
    for i, r in enumerate(rows, 1):
        r["order"] = i
    return rows


def user_plugins_off():
    """Settings JSON that switches off every user-installed and claude.ai-synced plugin for the child session.

    --safe-mode still loaded the user's vercel plugin in the pilot (2026-12-03), and --setting-sources project does
    not drop plugins synced from claude.ai, so each one is named and disabled explicitly. Built-in CLI plugins
    (path "builtin") stay: they ship inside the CLI and load in every arm alike (check_isolation records them)."""
    off = {"vercel@claude-plugins-official": False, "marketing@synced": False}
    try:
        user = json.load(open(os.path.expanduser("~/.claude/settings.json")))
        off.update({k: False for k in (user.get("enabledPlugins") or {})})
    except (OSError, ValueError):
        pass
    return json.dumps({"enabledPlugins": off})


def claude_cmd(arm, prompt, args):
    cap = args.budget_repo if C.ARMS[arm]["repo"] else args.budget_alone
    # stream-json (with --verbose) so the session's init event is kept: it lists the tools, skills, plugins, MCP
    # servers and slash commands the run actually loaded, which is the isolation check (check_isolation below).
    cmd = ["claude", "-p", prompt, "--model", args.model, "--effort", args.effort, "--output-format", "stream-json",
           "--verbose",
           "--no-session-persistence", "--max-budget-usd", f"{cap:.2f}", "--permission-prompts", "none",
           "--settings", user_plugins_off(), "--strict-mcp-config"]
    web = WEB_TOOLS if args.web == "on" else []
    if arm == "alone":
        cmd += ["--safe-mode", "--tools", ",".join(web) if web else "", "--permission-mode", "dontAsk"]
        if web:
            cmd += ["--allowedTools", *web]
        if args.json_schema:
            cmd += ["--json-schema", open(os.path.join(PROMPTS, "alone.schema.json")).read()]
    else:
        cmd += ["--setting-sources", "project", "--permission-mode", "acceptEdits",
                "--allowedTools", *(ALLOWED_REPO + web), "--disallowedTools", *DENIED_REPO]
        if arm == "bare":
            cmd += ["--disable-slash-commands"]
    return cmd, cap


def child_env():
    env = {k: v for k, v in os.environ.items() if not SECRET_ENV.search(k)}
    env["CLAUDE_CS2680_EVAL"] = "1"
    return env


def sh(cmd, cwd=None, timeout=600):
    p = subprocess.run(cmd, cwd=cwd, capture_output=True, text=True, timeout=timeout)
    return p.returncode, p.stdout, p.stderr


def make_worktree(arm, run_id, args):
    path = os.path.join(os.path.expanduser(args.worktree_root), run_id)
    if os.path.exists(path):
        sh(["git", "-C", C.ROOT, "worktree", "remove", "--force", path])
        shutil.rmtree(path, ignore_errors=True)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    code, out, err = sh(["git", "-C", C.ROOT, "worktree", "add", "--detach", path, args.commit])
    if code:
        raise RuntimeError(f"git worktree add failed: {err.strip()}")
    removed = []
    for p in REMOVE_ALWAYS:
        if os.path.exists(os.path.join(path, p)):
            shutil.rmtree(os.path.join(path, p), ignore_errors=True)
            removed.append(p)
    if arm == "bare":
        for p in BARE_REMOVE:
            fp = os.path.join(path, p)
            if os.path.isdir(fp):
                shutil.rmtree(fp, ignore_errors=True); removed.append(p)
            elif os.path.exists(fp):
                os.remove(fp); removed.append(p)
        ch = os.path.join(path, "channels", "why-arcade")
        for name in os.listdir(ch):
            if name not in BARE_KEEP_CHANNEL:
                fp = os.path.join(ch, name)
                shutil.rmtree(fp) if os.path.isdir(fp) else os.remove(fp)
                removed.append(f"channels/why-arcade/{name}")
        films = os.path.join(path, "films", "why-arcade")
        for name in os.listdir(films):
            if name != args.bare_example:
                fp = os.path.join(films, name)
                shutil.rmtree(fp) if os.path.isdir(fp) else os.remove(fp)
        removed.append(f"films/why-arcade/* except {args.bare_example}")
    if arm == "nohooks":
        sp = os.path.join(path, ".claude", "settings.json")
        s = json.load(open(sp))
        s.pop("hooks", None)
        json.dump(s, open(sp, "w"), indent=2)
        removed.append(".claude/settings.json:hooks")
    if arm == "nogates":
        for h in NOGATES_HOOKS:
            fp = os.path.join(path, h)
            lines = open(fp).read().splitlines(keepends=True)
            hits = [i for i, l in enumerate(lines) if 'execFileSync("python3"' in l]
            if len(hits) != 1:
                raise RuntimeError(f"nogates: expected one scanner call in {h}, found {len(hits)}")
            lines[hits[0]] = '    return ""; // CS2680 nogates arm: scanner call removed\n'
            open(fp, "w").write("".join(lines))
        for p in NOGATES_DELETE:
            if os.path.exists(os.path.join(path, p)):
                os.remove(os.path.join(path, p)); removed.append(p)
        removed.append("scanner calls in " + ", ".join(NOGATES_HOOKS))
    nm = os.path.join(C.ROOT, "node_modules")
    if os.path.isdir(nm) and not os.path.exists(os.path.join(path, "node_modules")):
        os.symlink(nm, os.path.join(path, "node_modules"))
    base = sh(["git", "-C", path, "status", "--porcelain", "--untracked-files=all"])[1]
    open(os.path.join(path, ".cs2680_status_before"), "w").write(base)
    return path, removed


def parse_cli_output(out):
    """Return (result_event, init_event) from the CLI's stdout.

    stream-json prints one JSON object per line: a system/init event first, a result event last. A single JSON
    object (the older --output-format json) is accepted as the result with no init event."""
    out = (out or "").strip()
    if not out:
        return None, None
    try:
        j = json.loads(out)
        if isinstance(j, dict):
            return j, None
    except Exception:
        pass
    init, result = None, None
    for line in out.splitlines():
        line = line.strip()
        if not line.startswith("{"):
            continue
        try:
            ev = json.loads(line)
        except Exception:
            continue
        if not isinstance(ev, dict):
            continue
        if init is None and ev.get("type") == "system" and ev.get("subtype") == "init":
            init = ev
        if ev.get("type") == "result":
            result = ev
    return result, init


def _names(items):
    out = []
    for it in items or []:
        if isinstance(it, str):
            out.append(it)
        elif isinstance(it, dict):
            out.append(str(it.get("name") or it.get("id") or it.get("path") or it))
    return sorted(set(out))


def showtime_skill_names():
    d = os.path.join(C.ROOT, "skills")
    return {n for n in os.listdir(d) if os.path.isdir(os.path.join(d, n))} if os.path.isdir(d) else set()


def check_isolation(arm, init):
    """What the run loaded, and whether anything leaked in that the arm definition forbids.

    Built-in CLI plugins (path "builtin", e.g. cc-plugin-privacy) are part of the CLI, identical in every arm, and are
    recorded but not counted as a leak. Any arm: no other plugin, no plugin-namespaced skill ("plugin:skill") and no MCP server may load; they come from the
    user's own setup, not from the frozen worktree. Arms bare and alone: no Showtime skill may load either."""
    if not init:
        return {"init_found": "no", "isolation": "unknown: no init event"}
    skills = _names(init.get("skills"))
    plugins = _names([p for p in (init.get("plugins") or []) if not (isinstance(p, dict) and p.get("path") == "builtin")])
    builtin = _names([p for p in (init.get("plugins") or []) if isinstance(p, dict) and p.get("path") == "builtin"])
    mcp = _names(init.get("mcp_servers"))
    slash = _names(init.get("slash_commands"))
    leaks = []
    if plugins:
        leaks.append("plugins " + ",".join(plugins))
    if mcp:
        leaks.append("mcp " + ",".join(mcp))
    ns = [s for s in skills if ":" in s]
    if ns:
        leaks.append("plugin skills " + ",".join(ns))
    if arm in ("bare", "alone"):
        own = showtime_skill_names()
        hit = [s for s in skills + slash if s.split(":")[-1].lstrip("/") in own]
        if hit:
            leaks.append("showtime skills " + ",".join(hit))
    return {"init_found": "yes", "n_tools": len(init.get("tools") or []), "n_skills": len(skills),
            "n_plugins": len(plugins), "n_mcp_servers": len(mcp), "n_slash_commands": len(slash),
            "skills_loaded": ";".join(skills)[:2000], "plugins_loaded": ";".join(plugins),
            "mcp_servers_loaded": ";".join(mcp), "builtin_plugins": ";".join(builtin), "isolation": ("LEAK: " + " | ".join(leaks)) if leaks else "ok"}


def usage_row(j):
    u = (j or {}).get("usage") or {}
    mu = (j or {}).get("modelUsage") or (j or {}).get("model_usage") or {}
    return {"is_error": (j or {}).get("is_error", ""), "subtype": (j or {}).get("subtype", ""),
            "num_turns": (j or {}).get("num_turns", ""), "duration_ms": (j or {}).get("duration_ms", ""),
            "duration_api_ms": (j or {}).get("duration_api_ms", ""),
            "total_cost_usd": (j or {}).get("total_cost_usd", (j or {}).get("cost_usd", "")),
            "input_tokens": u.get("input_tokens", ""), "output_tokens": u.get("output_tokens", ""),
            "cache_creation_input_tokens": u.get("cache_creation_input_tokens", ""),
            "cache_read_input_tokens": u.get("cache_read_input_tokens", ""),
            "models_seen": ";".join(sorted(mu.keys())) if isinstance(mu, dict) else ""}


def extract_answer(j):
    """Arm alone: the structured output if the CLI returned one, else the first JSON object in the result text."""
    if not j:
        return None
    for k in ("structured_output", "structuredOutput"):
        if isinstance(j.get(k), dict):
            return j[k]
    text = j.get("result") or ""
    m = re.search(r"```(?:json)?\s*(\{.*?\})\s*```", text, re.S) or re.search(r"(\{.*\})", text, re.S)
    if m:
        try:
            return json.loads(m.group(1))
        except Exception:
            return {"_unparsed": text}
    return {"_unparsed": text} if text else None


def one_run(row, q, args, cli_version):
    arm = row["arm"]
    rd = os.path.join(C.RUNS, row["run_id"])
    if os.path.exists(rd):
        shutil.rmtree(rd)
    os.makedirs(os.path.join(rd, "output"))
    prompt, pname = prompt_for(arm, q)
    open(os.path.join(rd, "prompt.txt"), "w").write(prompt)
    cmd, cap = claude_cmd(arm, prompt, args)
    removed = []
    if C.ARMS[arm]["repo"]:
        cwd, removed = make_worktree(arm, row["run_id"], args)
    else:
        cwd = os.path.join(os.path.expanduser(args.worktree_root), row["run_id"])
        shutil.rmtree(cwd, ignore_errors=True)
        os.makedirs(cwd)
    json.dump({"argv": [a if a != prompt else "<prompt.txt>" for a in cmd], "cwd": cwd, "removed": removed,
               "prompt_file": f"prompts/{pname}"}, open(os.path.join(rd, "cmd.json"), "w"), indent=1)
    start = dt.datetime.now(dt.timezone.utc)
    t0 = time.monotonic()
    try:
        p = subprocess.run(cmd, cwd=cwd, capture_output=True, text=True, env=child_env(), timeout=args.timeout_min * 60)
        code, out, err = p.returncode, p.stdout, p.stderr
    except subprocess.TimeoutExpired as e:
        code, out, err = -9, (e.stdout or b"").decode() if isinstance(e.stdout, bytes) else (e.stdout or ""), "timeout"
    wall = time.monotonic() - t0
    open(os.path.join(rd, "stderr.txt"), "w").write(err or "")
    open(os.path.join(rd, "cli.json"), "w").write(out or "")
    j, init = parse_cli_output(out)
    if init is not None:
        json.dump(init, open(os.path.join(rd, "init.json"), "w"), indent=1)
    found, outside = "no", ""
    if C.ARMS[arm]["repo"]:
        film = os.path.join(cwd, "films", "why-arcade", slug_for(row["qid"]))
        if os.path.isdir(film):
            shutil.copytree(film, os.path.join(rd, "output", "film"), ignore=shutil.ignore_patterns("node_modules", "out"))
            found = "yes" if os.path.exists(os.path.join(film, "short.js")) else "no-short.js"
            c2, o2, _ = sh(["node", os.path.join(C.EVAL, "lib", "dump_beats.mjs"), film], timeout=60)
            open(os.path.join(rd, "beats.json"), "w").write(o2)
        c3, o3, _ = sh(["git", "-C", cwd, "status", "--porcelain", "--untracked-files=all"])
        open(os.path.join(rd, "git_status.txt"), "w").write(o3)
        before = set(open(os.path.join(cwd, ".cs2680_status_before")).read().splitlines())
        skip = (f"films/why-arcade/{slug_for(row['qid'])}/", "node_modules", ".cs2680_status_before")
        changed = [l for l in o3.splitlines() if l not in before and not l[3:].startswith(skip)]
        open(os.path.join(rd, "changed_outside_film.txt"), "w").write("\n".join(changed))
        outside = str(len(changed))
        if not args.keep_worktrees:
            sh(["git", "-C", C.ROOT, "worktree", "remove", "--force", cwd])
            shutil.rmtree(cwd, ignore_errors=True)
    else:
        ans = extract_answer(j)
        if ans is not None:
            json.dump(ans, open(os.path.join(rd, "output", "answer.json"), "w"), indent=1)
            found = "yes" if isinstance(ans, dict) and ans.get("beats") else "unparsed"
        if not args.keep_worktrees:
            shutil.rmtree(cwd, ignore_errors=True)
    rec = dict(row)
    rec.update(usage_row(j))
    rec.update(check_isolation(arm, init))
    rec.update({"model_requested": args.model, "effort": args.effort, "budget_cap_usd": f"{cap:.2f}", "web": args.web,
                "commit": args.commit if C.ARMS[arm]["repo"] else "", "start_utc": start.isoformat(timespec="seconds"),
                "wall_s": round(wall, 1), "exit_code": code, "output_found": found,
                "files_changed_outside_film": outside, "cli_version": cli_version,
                "prompt_sha256": hashlib.sha256(prompt.encode()).hexdigest()[:16]})
    return rec


def append_run(rec):
    rows = [r for r in C.read_csv(RUNS_CSV) if r["run_id"] != rec["run_id"]]
    rows.append(rec)
    C.write_csv(RUNS_CSV, rows, RUN_COLS)


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--arms", default=",".join(C.DEFAULT_ARMS), help="comma list from: " + ", ".join(C.ARMS))
    ap.add_argument("--questions", default="all", help="all | standard | boundary | H01-H06 | H01,H04")
    ap.add_argument("--trials", type=int, default=3)
    ap.add_argument("--limit", type=int, default=0, help="run at most N runs from the plan (0 = all)")
    ap.add_argument("--pilot", action="store_true",
                    help="run only the first planned run of each arm (one per arm), to read cost and check isolation")
    ap.add_argument("--allow-leak", action="store_true",
                    help="keep going after a run whose init event shows a plugin, MCP server or forbidden skill")
    ap.add_argument("--model", default=DEFAULT_MODEL)
    ap.add_argument("--effort", default=DEFAULT_EFFORT)
    ap.add_argument("--budget-repo", type=float, default=BUDGET_REPO, help="USD cap per repo-arm run")
    ap.add_argument("--budget-alone", type=float, default=BUDGET_ALONE, help="USD cap per alone-arm run")
    ap.add_argument("--web", choices=["on", "off"], default="on", help="WebSearch/WebFetch for every arm alike")
    ap.add_argument("--json-schema", action=argparse.BooleanOptionalAction, default=True,
                    help="arm alone: ask the CLI for schema-checked JSON (default on)")
    ap.add_argument("--commit", default=C.FROZEN_COMMIT)
    ap.add_argument("--bare-example", default="eel-volts", help="the one example film the bare arm keeps")
    ap.add_argument("--worktree-root", default="~/cs2680-worktrees")
    ap.add_argument("--timeout-min", type=int, default=45)
    ap.add_argument("--keep-worktrees", action="store_true")
    ap.add_argument("--rerun", action="store_true", help="re-run runs already in runs.csv")
    ap.add_argument("--dry-run", action="store_true")
    ap.add_argument("--yes", action="store_true", help="required to start real runs (they use Claude usage)")
    args = ap.parse_args()

    arms = [a.strip() for a in args.arms.split(",") if a.strip()]
    bad = [a for a in arms if a not in C.ARMS]
    if bad:
        raise SystemExit(f"unknown arms {bad}")
    qs = C.pick_questions(args.questions)
    qmap = {q["id"]: q for q in qs}
    plan = build_plan(arms, qs, args.trials)
    done = {r["run_id"] for r in C.read_csv(RUNS_CSV)} if not args.rerun else set()
    todo = [r for r in plan if r["run_id"] not in done]
    if args.pilot:
        first = {}
        for r in todo:
            first.setdefault(r["arm"], r)
        todo = sorted(first.values(), key=lambda r: r["order"])
    if args.limit:
        todo = todo[:args.limit]

    caps = [args.budget_repo if C.ARMS[r["arm"]]["repo"] else args.budget_alone for r in todo]
    print(f"Ablation plan: {len(plan)} runs in the full plan ({len(arms)} arms x {len(qs)} questions x {args.trials} trials), "
          f"{len(done & {r['run_id'] for r in plan})} already in runs.csv, {len(todo)} to run now")
    print(f"model {args.model} · effort {args.effort} · web {args.web} · commit {args.commit[:8]} · seed {C.SEED}")
    for a in arms:
        n = sum(r["arm"] == a for r in todo)
        cap = args.budget_repo if C.ARMS[a]["repo"] else args.budget_alone
        print(f"  {a:8s} ({C.ARMS[a]['letter']:3s}) {n:3d} runs x cap ${cap:.2f} = ${n * cap:,.2f}   {C.ARMS[a]['label']}")
    print(f"Cost ceiling (sum of per-run --max-budget-usd caps, which the CLI enforces): ${sum(caps):,.2f}")
    print("Expected cost per run: unknown until a pilot (--pilot, one run per arm); then read total_cost_usd in runs.csv")
    if args.dry_run:
        print("\nFirst runs in order:")
        for r in todo[:min(8, len(todo))]:
            cmd, _ = claude_cmd(r["arm"], "<prompt>", args)
            print(f"  #{r['order']:3d} {r['run_id']:16s} " + " ".join(a if " " not in a else repr(a) for a in cmd[:16]) + " ...")
        sample = next((r for r in todo if C.ARMS[r["arm"]]["repo"]), None)
        if sample:
            print(f"\nRepo arms run in a fresh worktree under {args.worktree_root} at {args.commit[:8]}, minus: "
                  + ", ".join(REMOVE_ALWAYS))
            if "bare" in arms:
                print("  bare also removes: " + ", ".join(BARE_REMOVE) + f"; channels/why-arcade/* except "
                      + ", ".join(sorted(BARE_KEEP_CHANNEL)) + f"; films/why-arcade/* except {args.bare_example}")
            if "nogates" in arms:
                print("  nogates stubs the scanner call in " + ", ".join(NOGATES_HOOKS) + " and deletes " + ", ".join(NOGATES_DELETE))
        print("\nDry run: nothing was run, no worktree was made, plan.csv was not written.")
        return
    if not args.yes:
        raise SystemExit("Refusing to start: real runs use Claude usage. Read the dry run, then add --yes.")
    if shutil.which("claude") is None:
        raise SystemExit("claude CLI not found on PATH")
    os.makedirs(C.RUNS, exist_ok=True)
    C.write_csv(PLAN_CSV, plan, ["order", "run_id", "arm", "letter", "qid", "category", "trial"])
    cli_version = sh(["claude", "--version"])[1].strip()
    for i, r in enumerate(todo, 1):
        print(f"[{i}/{len(todo)}] {r['run_id']} ...", flush=True)
        rec = one_run(r, qmap[r["qid"]], args, cli_version)
        append_run(rec)
        print(f"    exit {rec['exit_code']} · {rec['wall_s']} s · ${rec['total_cost_usd']} · output {rec['output_found']}"
              f" · isolation {rec.get('isolation', '')}")
        if str(rec.get("isolation", "")).startswith(("LEAK", "unknown")) and not args.allow_leak:
            raise SystemExit(f"Stopping: {r['run_id']} isolation is '{rec['isolation']}'. Read runs/{r['run_id']}/init.json; "
                             "fix the arm (for example --strict-mcp-config, or disable the user plugin) and re-run with "
                             "--rerun. --allow-leak overrides.")


if __name__ == "__main__":
    main()
