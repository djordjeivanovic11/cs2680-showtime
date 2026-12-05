#!/usr/bin/env python3
"""Build a plumbing-test fixture of fake runs from existing films, so the scorers can be tested without a run.

    CS2680_ABLATION=/some/scratch/dir python3 -I eval/lib/fixture.py

FIXTURE ONLY. The film behind each fake run answers a different question than the run id says, and no model was
called. Nothing made from a fixture is a result; the script refuses to write into the real eval/ablation folder.
Fake runs:
  full-H01-t1   <- films/why-arcade/gimli-glider (written after the creativity and character gates)
  full-H01-t2   <- films/why-arcade/autoresearch
  bare-H01-t1   <- films/why-arcade/eel-volts
  bare-H01-t2   <- films/why-arcade/cat-pupils
  alone-H01-t1  <- answer.json made from films/why-arcade/card-shuffle's plates and lines
"""

import json
import os
import shutil
import subprocess
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import common as C  # noqa: E402

REPO_RUNS = {"full-H01-t1": "gimli-glider", "full-H01-t2": "autoresearch", "bare-H01-t1": "eel-volts",
             "bare-H01-t2": "cat-pupils"}
ALONE_RUNS = {"alone-H01-t1": "card-shuffle"}


def dump(film):
    out = subprocess.run(["node", os.path.join(C.EVAL, "lib", "dump_beats.mjs"), film], capture_output=True, text=True,
                         timeout=60).stdout
    return out


def main():
    if not os.environ.get("CS2680_ABLATION") or os.path.abspath(C.ABLATION) == os.path.join(C.EVAL, "ablation"):
        raise SystemExit("set CS2680_ABLATION to a scratch folder; the fixture never writes into eval/ablation")
    os.makedirs(C.RUNS, exist_ok=True)
    for rid, slug in REPO_RUNS.items():
        src = os.path.join(C.ROOT, "films", "why-arcade", slug)
        rd = os.path.join(C.RUNS, rid)
        shutil.rmtree(rd, ignore_errors=True)
        os.makedirs(os.path.join(rd, "output"))
        film = os.path.join(rd, "output", "film")
        os.makedirs(os.path.join(film, "research"))
        for f in ("short.js", "brief.md"):
            if os.path.exists(os.path.join(src, f)):
                shutil.copy(os.path.join(src, f), film)
        if os.path.exists(os.path.join(src, "research", "ledger.md")):
            shutil.copy(os.path.join(src, "research", "ledger.md"), os.path.join(film, "research"))
        aud = os.path.join(src, "audio")
        if os.path.isdir(aud):  # the small planner inputs short.js imports (voice-durations.js), never audio files
            os.makedirs(os.path.join(film, "audio"))
            for f in os.listdir(aud):
                if f.endswith((".js", ".json")):
                    shutil.copy(os.path.join(aud, f), os.path.join(film, "audio"))
        open(os.path.join(rd, "beats.json"), "w").write(dump(src))
        open(os.path.join(rd, "FIXTURE"), "w").write(f"copied from films/why-arcade/{slug}\n")
        print(f"{rid:14s} <- films/why-arcade/{slug}")
    for rid, slug in ALONE_RUNS.items():
        j = json.loads(dump(os.path.join(C.ROOT, "films", "why-arcade", slug)))
        rd = os.path.join(C.RUNS, rid)
        shutil.rmtree(rd, ignore_errors=True)
        os.makedirs(os.path.join(rd, "output"))
        ans = {"title": j.get("title"), "beats": [{"plate": b["plate"], "say": b["say"], "picture": b["picture"][:200]}
                                                  for b in j["beats"]],
               "sources": [{"claim": "fixture", "source": f"films/why-arcade/{slug}/research/ledger.md"}]}
        json.dump(ans, open(os.path.join(rd, "output", "answer.json"), "w"), indent=1)
        open(os.path.join(rd, "FIXTURE"), "w").write(f"made from films/why-arcade/{slug}\n")
        print(f"{rid:14s} <- films/why-arcade/{slug} (as answer.json)")
    print(f"fixture in {C.ABLATION}: plumbing test only, never a result")


if __name__ == "__main__":
    main()
