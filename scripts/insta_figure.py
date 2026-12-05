#!/usr/bin/env python3
"""Poster figure: Why Arcade on Instagram, views per Reel, from data/platform.csv and platform_account.csv.

Run from the repo root:
    uv run --no-project --with matplotlib python -I scripts/insta_figure.py

Reads only the CSVs that harvest.py writes from the local ops store (Instagram Graph API via
`ops.social pull`, read-only). Uses the newest API read per Reel. Writes:
    poster/fig-instagram.png   (300 dpi)
    poster/fig-instagram.svg
    poster/fig-instagram.csv   (the exact rows drawn)

Style: warm paper, ink, one vermilion accent for the best Reel; legible in grayscale (the accent bar is
also hatched and labelled). Fonts: the brand's Instrument Sans and Geist Mono from poster/fonts.
"""
import csv
import os

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt  # noqa: E402
from matplotlib import font_manager  # noqa: E402

HERE = os.path.dirname(os.path.abspath(__file__))
COURSE = os.path.dirname(HERE)
DATA = os.path.join(COURSE, "data")
OUT = os.path.join(COURSE, "poster")

PAPER, INK, GREY, LIGHT, ACCENT = "#f3efe6", "#1f1a16", "#6f675e", "#cfc6b6", "#e8421f"

for f in ("InstrumentSans.ttf", "GeistMono.ttf"):
    p = os.path.join(OUT, "fonts", f)
    if os.path.exists(p):
        font_manager.fontManager.addfont(p)
SANS = "Instrument Sans"
MONO = "Geist Mono"
plt.rcParams.update({"font.family": SANS, "svg.fonttype": "none", "text.color": INK,
                     "axes.edgecolor": INK, "hatch.color": INK, "hatch.linewidth": 2.0, "axes.labelcolor": INK, "xtick.color": INK, "ytick.color": INK})


def load(name):
    with open(os.path.join(DATA, name), newline="") as f:
        return list(csv.DictReader(f))


def fnum(s):
    try:
        return float(s)
    except (TypeError, ValueError):
        return None


def main():
    rows = [r for r in load("platform.csv") if r["source"].startswith("ops store") and r["platform"] == "instagram"]
    latest = {}
    for r in rows:  # newest read per Reel
        if r["film"] not in latest or r["read"] > latest[r["film"]]["read"]:
            latest[r["film"]] = r
    reels = sorted(latest.values(), key=lambda r: fnum(r["views"]) or 0)
    if not reels:
        raise SystemExit("no Instagram API rows in data/platform.csv")
    best = max(reels, key=lambda r: fnum(r["views"]) or 0)
    read = max(r["read"] for r in reels)
    acct = {r["metric"]: r for r in load("platform_account.csv")}
    followers = acct.get("followers_count")

    # the rows drawn
    cols = ["film", "title", "posted", "read", "views", "reach", "likes", "comments", "shares", "saves",
            "avg_watch_s", "skip_rate_pct", "source"]
    with open(os.path.join(OUT, "fig-instagram.csv"), "w", newline="") as f:
        w = csv.DictWriter(f, fieldnames=cols, extrasaction="ignore")
        w.writeheader()
        for r in reversed(reels):
            w.writerow(r)

    fig, ax = plt.subplots(figsize=(12, 7.6), dpi=100)
    fig.patch.set_facecolor(PAPER)
    ax.set_facecolor(PAPER)
    y = range(len(reels))
    views = [fnum(r["views"]) for r in reels]
    colors = [ACCENT if r is best else INK for r in reels]
    bars = ax.barh(list(y), views, height=0.62, color=colors, edgecolor=INK, linewidth=1.5)
    for b, r in zip(bars, reels):
        if r is best:
            b.set_hatch("//")
            b.set_edgecolor(INK)

    labels = [r["film"] for r in reels]
    ax.set_yticks(list(y))
    ax.set_yticklabels(labels, fontsize=21, fontfamily=MONO)
    xmax = max(views) * 1.55
    ax.set_xlim(0, xmax)
    ax.set_xticks([t for t in range(0, int(xmax) + 1, 500) if t <= xmax * 0.9])
    ax.set_xlabel("views per Reel (plays)", fontsize=26, labelpad=12)
    ax.tick_params(axis="x", labelsize=22, length=6, width=1.5)
    ax.tick_params(axis="y", length=0, pad=12)
    for s in ("top", "right"):
        ax.spines[s].set_visible(False)
    ax.spines["left"].set_linewidth(1.5)
    ax.spines["bottom"].set_linewidth(1.5)
    ax.xaxis.grid(True, color=LIGHT, linewidth=1.2)
    ax.set_axisbelow(True)

    for i, r in enumerate(reels):
        v = fnum(r["views"])
        sh, sv = int(fnum(r["shares"]) or 0), int(fnum(r["saves"]) or 0)
        hit = r is best
        ax.text(v + xmax * 0.015, i + 0.13, f"{v:,.0f}", va="center", ha="left", fontsize=24, fontfamily=MONO,
                color=INK)
        ax.text(v + xmax * 0.015, i - 0.25, f"{sh} share{'' if sh == 1 else 's'}, {sv} save{'' if sv == 1 else 's'}" + ("  (best)" if hit else ""),
                va="center", ha="left", fontsize=17, color=ACCENT if hit else GREY)

    total_views = sum(views)
    total_reach = sum(fnum(r["reach"]) or 0 for r in reels)
    head = f"5 Reels, {total_views:,.0f} views, {total_reach:,.0f} reach"
    if followers:
        head += f", {fnum(followers['value']):.0f} followers"
    fig.text(0.02, 0.965, head, fontsize=28, fontweight="bold", ha="left", va="top")
    fig.text(0.02, 0.895, "@whyarcade, first Reels (16-17 Nov 2026). Red: the best, a mystery with stakes.", fontsize=20, color=GREY,
             ha="left", va="top")
    fig.text(0.02, 0.02, f"Source: Instagram Graph API via ops.social pull, read {read[:10]} {read[11:16]} UTC.\n"
             "Followers: same read (channels/why-arcade/history.md). Reach summed per Reel.",
             fontsize=14, color=GREY, ha="left", va="bottom", fontfamily=MONO)

    fig.subplots_adjust(left=0.30, right=0.98, top=0.82, bottom=0.25)
    for ext in ("png", "svg"):
        fig.savefig(os.path.join(OUT, f"fig-instagram.{ext}"), facecolor=PAPER, dpi=300 if ext == "png" else None)
    print(f"best {best['film']} {fnum(best['views']):,.0f} views; total {total_views:,.0f} views, "
          f"{total_reach:,.0f} reach; read {read}")


if __name__ == "__main__":
    main()
