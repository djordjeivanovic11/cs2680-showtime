#!/usr/bin/env python3
"""Blind the picture test's films for rating.

For every run with a film it writes, under eval/video/ratings/:
  blind/<id>.mp4        the film, muted, renamed to a random id
  blind/<id>-sheet.png  eight stills at 5%, 17%, ... 93% of its length, in a 4x2 grid
  sheet.csv             one row per film for the owner's scores (1-5) and a rank per question
The key (id -> run) goes to ~/cs2680-private/video-key.csv, outside the repo, until the ratings are in.

  python3 -I eval/video/make_blind.py
"""
import csv, hashlib, os, subprocess

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.expanduser("~/cs2680-video")
OUT = os.path.join(HERE, "ratings")
KEY = os.path.expanduser("~/cs2680-private/video-key.csv")
ITEMS = ["looks_3d_pixel_art", "shapes_anatomy", "motion_camera", "explains_question", "would_post"]


def blind_id(run_id):
    return hashlib.sha256(f"cs2680-video-2680-{run_id}".encode()).hexdigest()[:6]


def main():
    os.makedirs(os.path.join(OUT, "blind"), exist_ok=True)
    os.makedirs(os.path.dirname(KEY), exist_ok=True)
    rows = list(csv.DictReader(open(os.path.join(HERE, "runs.csv"))))
    key, sheet = [], []
    for r in sorted(rows, key=lambda r: blind_id(r["run_id"])):
        film = os.path.join(ROOT, r["run_id"], "film.mp4")
        bid = blind_id(r["run_id"])
        key.append({"blind_id": bid, "run_id": r["run_id"], "qid": r["qid"], "arm": r["arm"], "film": r["film"]})
        sheet.append({"blind_id": bid, "question": r["qid"], "film_made": r["film"], **{i: "" for i in ITEMS},
                      "rank_in_question": "", "notes": ""})
        if r["film"] != "yes":
            continue
        mp4 = os.path.join(OUT, "blind", f"{bid}.mp4")
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", film, "-an", "-c:v", "copy", mp4], check=True)
        dur = float(r["duration_s"] or 0) or 60.0
        tiles = []
        for k in range(8):
            png = os.path.join(OUT, "blind", f".{bid}-{k}.png")
            subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", f"{dur * (0.05 + k * 0.125):.2f}", "-i", film,
                            "-frames:v", "1", "-vf", "scale=360:640:force_original_aspect_ratio=decrease,pad=360:640:(ow-iw)/2:(oh-ih)/2", png], check=True)
            tiles.append(png)
        inputs = sum((["-i", p] for p in tiles), [])
        # every still is fitted into a 360x640 tile (padded if the film is not 9:16)
        grid = "".join(f"[{k}]" for k in range(8)) + "xstack=inputs=8:layout=" + \
            "|".join(f"{(k % 4) * 360}_{(k // 4) * 640}" for k in range(8))
        subprocess.run(["ffmpeg", "-v", "error", "-y", *inputs, "-filter_complex", grid,
                        os.path.join(OUT, "blind", f"{bid}-sheet.png")], check=True)
        for p in tiles:
            os.remove(p)
    with open(KEY, "w", newline="") as fh:
        w = csv.DictWriter(fh, fieldnames=list(key[0]))
        w.writeheader(); w.writerows(key)
    with open(os.path.join(OUT, "sheet.csv"), "w", newline="") as fh:
        w = csv.DictWriter(fh, fieldnames=list(sheet[0]))
        w.writeheader(); w.writerows(sorted(sheet, key=lambda s: (s["question"], s["blind_id"])))
    print(f"{len(sheet)} films blinded -> {OUT}/blind/, sheet {OUT}/sheet.csv, key {KEY}")


if __name__ == "__main__":
    main()
