#!/usr/bin/env python3
"""Copy each picture-test run's record from ~/cs2680-video/<run>/ into eval/video/runs/<run>/:
prompt.txt and the saved session stream, gzipped (cli.jsonl.gz), with the images the session viewed omitted and each
long tool output cut to its first 4,000 characters (the full streams stay in ~/cs2680-video/). The films themselves stay out of git (about
200 MB each); their blinded copies are in ratings/blind/ locally, and their contact sheets are committed there.

  python3 -I eval/video/collect_runs.py
"""
import gzip, json, os, re, shutil

B64 = re.compile(r'"data":\s*"[A-Za-z0-9+/=]{200,}"')

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.expanduser("~/cs2680-video")
for run in sorted(os.listdir(ROOT)):
    src = os.path.join(ROOT, run)
    if not os.path.exists(os.path.join(src, "cli.jsonl")):
        continue
    dst = os.path.join(HERE, "runs", run)
    os.makedirs(dst, exist_ok=True)
    shutil.copy(os.path.join(src, "prompt.txt"), dst)
    # images the session looked at (base64 inside tool results) are replaced by a marker to keep the repo small
    with open(os.path.join(src, "cli.jsonl"), errors="replace") as f, gzip.open(os.path.join(dst, "cli.jsonl.gz"), "wt", 9) as g:
        for line in f:
            line = B64.sub('"data": "<image omitted>"', line)
            try:
                o = json.loads(line)
            except ValueError:
                g.write(line); continue
            if o.get("type") == "user":  # long tool outputs (file reads, logs) are cut to their first 4,000 characters
                for c in o.get("message", {}).get("content", []) if isinstance(o.get("message", {}).get("content"), list) else []:
                    if isinstance(c, dict) and isinstance(c.get("content"), str) and len(c["content"]) > 4000:
                        c["content"] = c["content"][:4000] + f" [... {len(c['content']) - 4000} characters cut]"
                    if isinstance(c, dict) and isinstance(c.get("content"), list):
                        for d in c["content"]:
                            if isinstance(d, dict) and isinstance(d.get("text"), str) and len(d["text"]) > 4000:
                                d["text"] = d["text"][:4000] + f" [... {len(d['text']) - 4000} characters cut]"
                o.pop("tool_use_result", None)
                line = json.dumps(o) + "\n"
            g.write(line)
    print(run)
