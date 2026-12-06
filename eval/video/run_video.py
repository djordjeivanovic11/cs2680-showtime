#!/usr/bin/env python3
"""The picture test: Claude Code with the pixel-studio plugin against Claude Code without it.

Three arms, the same model and the same task prompt (prompts/task.txt):
  plugin  a project made by pixel-studio's init (--examples), with the plugin loaded (--plugin-dir)
  short   an empty folder and the task prompt only
  long    an empty folder and the task prompt plus prompts/method.txt, the plugin's method written out as a prompt

Each run must leave ./film.mp4. Nothing paid can run: API keys are stripped from the environment.
Resumable: a run with a row in runs.csv is skipped.

  python3 -I eval/video/run_video.py --dry-run
  python3 -I eval/video/run_video.py --yes            # all planned runs, two at a time
"""
import argparse, csv, json, os, random, re, shutil, subprocess, sys, time
from concurrent.futures import ThreadPoolExecutor

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.dirname(os.path.dirname(HERE))
PLUGIN = os.path.join(REPO, "pixel-studio")
RUNS_CSV = os.path.join(HERE, "runs.csv")
QUESTIONS = {
    "H03": "why does a boomerang come back?",
    "H04": "why don't spiders stick to their own webs?",
    "H06": "why do traffic jams appear from nowhere?",
}
ARMS = ["plugin", "short", "long"]
SECRET_ENV = re.compile(r"ELEVEN|OPENAI|GEMINI|GOOGLE|YOUTUBE|TIKTOK|INSTAGRAM|META_|FACEBOOK|UPLOAD_POST|VERCEL|"
                        r"GITHUB_TOKEN|GH_TOKEN|AWS_|AZURE|ANTHROPIC_API", re.I)
COLS = ["run_id", "qid", "arm", "rep", "started", "wall_min", "cost_usd", "turns", "result", "film", "width",
        "height", "fps", "duration_s", "plugin_loaded", "pixel_skills", "skills_used", "error"]


def plan(args):
    runs = [(q, a, r) for r in range(1, args.reps + 1) for q in args.questions for a in args.arms]
    random.Random(2680).shuffle(runs)
    return [{"run_id": f"{q.lower()}-{a}-r{r}", "qid": q, "arm": a, "rep": r} for q, a, r in runs]


def done_ids():
    if not os.path.exists(RUNS_CSV):
        return set()
    return {row["run_id"] for row in csv.DictReader(open(RUNS_CSV))}


def prompt_for(arm, qid):
    p = open(os.path.join(HERE, "prompts", "task.txt")).read().replace("{question}", QUESTIONS[qid])
    if arm == "long":
        p += open(os.path.join(HERE, "prompts", "method.txt")).read()
    return p


def setup(run, root):
    d = os.path.join(root, run["run_id"])
    proj = os.path.join(d, "project")
    if os.path.exists(d):
        shutil.rmtree(d)
    os.makedirs(proj)
    subprocess.run(["git", "init", "-q"], cwd=proj, check=True)
    if run["arm"] == "plugin":
        subprocess.run(["node", os.path.join(PLUGIN, "scripts", "init.mjs"), "--examples"], cwd=proj, check=True,
                       capture_output=True)
    return d, proj


def cmd_for(arm, prompt, args):
    off = json.dumps({"enabledPlugins": {"vercel@claude-plugins-official": False, "marketing@synced": False}})
    cmd = ["claude", "-p", prompt, "--model", args.model, "--effort", args.effort, "--output-format", "stream-json",
           "--verbose", "--no-session-persistence", "--max-budget-usd", f"{args.budget:.2f}",
           "--permission-prompts", "none", "--settings", off, "--strict-mcp-config", "--setting-sources", "project",
           "--permission-mode", "acceptEdits",
           "--allowedTools", "Read", "Write", "Edit", "Glob", "Grep", "Bash", "WebSearch", "WebFetch", "Skill",
           "Agent", "Task", "TodoWrite",
           "--disallowedTools", "Bash(git push*)", "Bash(*--generate*)", "Bash(*elevenlabs*)"]
    if arm == "plugin":
        cmd += ["--plugin-dir", PLUGIN]
    return cmd


def probe(path):
    try:
        out = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries",
                              "stream=width,height,r_frame_rate:format=duration", "-of", "json", path],
                             capture_output=True, text=True, timeout=60).stdout
        j = json.loads(out)
        s, f = j["streams"][0], j["format"]
        num, den = s["r_frame_rate"].split("/")
        return s["width"], s["height"], round(int(num) / int(den), 2), round(float(f["duration"]), 2)
    except Exception:
        return "", "", "", ""


def run_one(run, args):
    d, proj = setup(run, os.path.expanduser(args.root))
    prompt = prompt_for(run["arm"], run["qid"])
    open(os.path.join(d, "prompt.txt"), "w").write(prompt)
    env = {k: v for k, v in os.environ.items() if not SECRET_ENV.search(k)}
    t0 = time.time()
    row = dict(run, started=time.strftime("%Y-%m-%dT%H:%M:%S"), error="")
    log = open(os.path.join(d, "cli.jsonl"), "w")
    try:
        p = subprocess.run(cmd_for(run["arm"], prompt, args), cwd=proj, env=env, stdout=log,
                           stderr=subprocess.STDOUT, timeout=args.timeout_min * 60)
        row["error"] = "" if p.returncode == 0 else f"exit {p.returncode}"
    except subprocess.TimeoutExpired:
        row["error"] = f"timeout {args.timeout_min} min"
    log.close()
    row["wall_min"] = round((time.time() - t0) / 60, 1)
    skills_used, turns, cost, result, plugin_loaded, pixel_skills = set(), "", "", "", "", ""
    for line in open(os.path.join(d, "cli.jsonl"), errors="replace"):
        try:
            o = json.loads(line)
        except ValueError:
            continue
        if o.get("type") == "system" and o.get("subtype") == "init":
            plugin_loaded = "pixel-studio" in [p.get("name") for p in o.get("plugins", [])]
            pixel_skills = sum(1 for s in o.get("skills", []) if s.startswith("pixel-studio:"))
        if o.get("type") == "assistant":
            for c in o.get("message", {}).get("content", []):
                if c.get("type") == "tool_use" and c.get("name") == "Skill":
                    skills_used.add(str(c.get("input", {}).get("skill", "")))
        if o.get("type") == "result":
            cost, turns, result = o.get("total_cost_usd", ""), o.get("num_turns", ""), o.get("subtype", "")
    film = os.path.join(proj, "film.mp4")
    if os.path.exists(film):
        shutil.copy(film, os.path.join(d, "film.mp4"))
        row["film"] = "yes"
        row["width"], row["height"], row["fps"], row["duration_s"] = probe(film)
    else:
        row["film"] = "no"
    row.update(cost_usd=cost, turns=turns, result=result, plugin_loaded=plugin_loaded, pixel_skills=pixel_skills,
               skills_used=";".join(sorted(skills_used)))
    new = not os.path.exists(RUNS_CSV)
    with open(RUNS_CSV, "a", newline="") as fh:
        w = csv.DictWriter(fh, fieldnames=COLS)
        if new:
            w.writeheader()
        w.writerow({k: row.get(k, "") for k in COLS})
    print(f"[{row['run_id']}] film={row['film']} {row['wall_min']} min ${cost} {row['error']}", flush=True)
    return row


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--questions", default="H03,H04,H06")
    ap.add_argument("--arms", default=",".join(ARMS))
    ap.add_argument("--reps", type=int, default=1)
    ap.add_argument("--root", default="~/cs2680-video")
    ap.add_argument("--jobs", type=int, default=2)
    ap.add_argument("--model", default="claude-opus-5-5")
    ap.add_argument("--effort", default="high")
    ap.add_argument("--budget", type=float, default=30.0)
    ap.add_argument("--timeout-min", type=int, default=150)
    ap.add_argument("--only", default="")
    ap.add_argument("--dry-run", action="store_true")
    ap.add_argument("--yes", action="store_true")
    args = ap.parse_args()
    args.questions = args.questions.split(",")
    args.arms = args.arms.split(",")
    todo = [r for r in plan(args) if r["run_id"] not in done_ids()]
    if args.only:
        todo = [r for r in todo if r["run_id"] in args.only.split(",")]
    for r in todo:
        print(r["run_id"])
    if args.dry_run or not args.yes:
        print(f"{len(todo)} runs planned; pass --yes to run them, {args.jobs} at a time")
        return
    with ThreadPoolExecutor(max_workers=args.jobs) as ex:
        list(ex.map(lambda r: run_one(r, args), todo))


if __name__ == "__main__":
    sys.exit(main())
