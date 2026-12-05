# /// script
# requires-python = ">=3.10"
# dependencies = ["matplotlib>=3.8"]
# ///
"""Estimated dollars to make one 60-second narrated vertical explainer, by route.

Estimates from published prices, not runs: nothing here buys a generation.
Showtime's own row is built from measured files (data/films.csv, data/render.csv).
Every price, its URL and the date it was read are in notes/cost-estimates.md.

Run from the repo root:
    uv run scripts/cost_figure.py

Writes:
    data/cost_per_video.csv
    figures/fig-cost.png and fig-cost.svg
"""
import csv
import os
import statistics as st

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt  # noqa: E402
from matplotlib import font_manager  # noqa: E402

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)  # repo root
DATA = os.path.join(ROOT, "data")
POSTER = os.path.join(ROOT, "figures")  # the chart; the poster draws its own

PAPER, INK, VERMILION, GREY, LIGHT = "#f3efe6", "#1f1a16", "#e8421f", "#8a8178", "#cfc7b8"
DATE = "2026-12-03"
SECONDS = 60          # one film
TAKES_HIGH = 3        # assumption: 3 generations per kept clip
CLIPS = 8             # assumption: a 60 s film cut from about 8 clips of up to 8-10 s

# ElevenLabs list price per credit = plan price / credits in plan (elevenlabs.io/pricing, read DATE)
EL_PRO = 99 / 600_000       # $0.000165
EL_CREATOR = 22 / 121_000   # $0.000182
EL_STARTER = 6 / 30_000     # $0.000200
# Azure 64-core render VMs, pay-as-you-go $/hour (the studio's render notes, not included)
AZ_LOW, AZ_HIGH = 3.616, 4.384
AZ_CORES = 64


def num(x):
    return float(x) if x not in ("", None) else None


def showtime():
    films = list(csv.DictReader(open(os.path.join(DATA, "films.csv"))))
    voice = [num(f["voice_credits_reported_observed"]) for f in films if num(f["voice_credits_reported_observed"])]
    music = [num(f["music_ceiling_estimate"]) for f in films
             if num(f["music_eleven_takes"]) and num(f["music_ceiling_estimate"])]
    renders = [r for r in csv.DictReader(open(os.path.join(DATA, "render.csv"))) if r["fully_rendered"] == "1"]
    core_h = sorted(num(r["per_frame_ms_per_worker"]) * num(r["frames"]) / 3.6e6 for r in renders)
    v_med, v_max = st.median(voice), max(voice)
    m_med, m_max = st.median(music), max(music)
    low = v_med * EL_PRO + 0 + core_h[0] * AZ_LOW / AZ_CORES
    mid = v_med * EL_CREATOR + m_med * EL_CREATOR + st.median(core_h) * (AZ_LOW + AZ_HIGH) / 2 / AZ_CORES
    high = v_max * EL_STARTER + m_max * EL_STARTER + AZ_HIGH * 1.0  # one whole VM-hour billed
    parts = dict(voice_n=len(voice), v_med=v_med, v_max=v_max, music_n=len(music), m_med=m_med, m_max=m_max,
                 core_h=core_h, films_n=len(films))
    return low, mid, high, parts


def rows():
    T = TAKES_HIGH
    ai_cant = ("words drawn as pixels, often misspelled; nothing checks the number or cites a source; "
               "each clip is a separate take so the hero and world drift; changing one beat means regenerating it")
    r = [
        # route, group, unit price, unit, formula, low, central, high, clip limit, audio, cannot do, source
        ("Veo 3.1 (Google)", "AI text-to-video", 0.40, "$/s, 1080p, with audio",
         f"0.40 x {SECONDS} s x 1 take .. x {T} takes", 0.40 * SECONDS, 0.40 * SECONDS, 0.40 * SECONDS * T,
         "8 s per generation", "generated per clip", ai_cant,
         "docs.dev.runwayml.com/guides/pricing (Veo 3.1 with audio $0.40/s); invideo.io/blog/ai-video-model-pricing (8 s cap)"),
        ("Veo 3.1 Fast (Google)", "AI text-to-video", 0.12, "$/s, 1080p, with audio",
         f"0.12 x {SECONDS} x 1 .. x {T}", 0.12 * SECONDS, 0.12 * SECONDS, 0.12 * SECONDS * T,
         "8 s per generation", "generated per clip", ai_cant, "invideo.io/blog/ai-video-model-pricing (Aug 2026 rate card)"),
        ("Sora 2 Pro (closed Sep 2026)", "AI text-to-video", 0.70, "$/s, 1080x1920",
         f"0.70 x {SECONDS} x 1 .. x {T}", 0.70 * SECONDS, 0.70 * SECONDS, 0.70 * SECONDS * T,
         "4-20 s steps; API shut down 2026-09-24", "generated per clip", ai_cant + "; no longer sold",
         "developers.openai.com/api/docs/models/sora-2-pro"),
        ("Kling 3.0", "AI text-to-video", 0.168, "$/s, 1080p, with audio",
         f"0.168 x {SECONDS} x 1 .. x {T}", 0.168 * SECONDS, 0.168 * SECONDS, 0.168 * SECONDS * T,
         "not stated on price page", "generated per clip", ai_cant, "kling.ai/document-api/pricing/base/video.md"),
        ("Runway Gen-4.5", "AI text-to-video", 0.12, "$/s, 720x1280, no audio",
         f"0.12 x {SECONDS} x 1 .. x {T} (voice extra)", 0.12 * SECONDS, 0.12 * SECONDS, 0.12 * SECONDS * T,
         "up to 10 s", "none: voice and music bought separately", ai_cant + "; silent, and 720p not 1080p",
         "docs.dev.runwayml.com/guides/pricing; developers.cloudflare.com/ai/models/runwayml/gen-4.5 (2-10 s)"),
        ("HeyGen", "Explainer generator", 29 / 600, "$/credit (Creator $29 / 600 credits)",
         "credits/min x $/credit: 4 cr (Avatar III) .. 48 cr (Avatar V); annual $24 for low",
         4 * 24 / 600, 20 * 29 / 600, 48 * 29 / 600, "per plan export", "AI voice included",
         "a talking presenter, not a picture of how the thing works; no sources",
         "heygen.com/pricing; help.heygen.com/en/articles/15126059"),
        ("Pictory", "Explainer generator", 14.50 / 30, "$/min (Starter, 30 min/mo)",
         "annual 12.50x12/360 .. monthly 14.50/30 (sale) .. list 29/30", 12.50 * 12 / 360, 14.50 / 30, 29 / 30,
         "per plan export", "AI voice included",
         "stock footage cut to a script: looks like every other channel's; no sources; no drawn mechanism",
         "pictory.ai/pricing"),
        ("Fliki", "Explainer generator", 28 / 180, "$/min (Standard $28, 180 min/mo, third-party)",
         "annual 21/180 .. monthly 28/180 .. 28x12/180 if 180 min is per year", 21 / 180, 28 / 180, 28 * 12 / 180,
         "15 min export (Standard)", "AI voice included",
         "stock clips and slides; no sources; allowance unclear on the official page",
         "fliki.ai/resources/pricing (credits); shelby-ai.com/pricing/fliki and aimojo.io/fliki-pricing ($)"),
        ("InVideo AI", "Explainer generator", 60 / 2000, "$/credit (Plus $60 / 2,000 credits)",
         f"stock: 20 cr/min x $0.0144 (annual) .. generative: $60/52 clips x {CLIPS} clips x 1 .. x {T}",
         20 * 24 / 2000, 60 / 52 * CLIPS, 60 / 52 * CLIPS * T, "per clip (model dependent)", "AI voice included",
         "stock mode looks generic; generative mode has the same text and drift problems as AI video; no sources",
         "invideo.io/pricing; help.invideo.io (20 credits/min Generative, may be outdated)"),
        ("Freelance animator", "Hire a person", None, "$ per finished minute",
         "published guides: $1,000-5,000 (yumyum, manypixels) and $3,000-8,000 (pixune)", 1000, 3000, 8000,
         "", "voice actor usually extra",
         "6-9 weeks for a minute; one film at a time, not one a day",
         "yumyumvideos.com/how-much-does-animation-cost-per-minute-of-video; pixune.com/blog/animated-explainer-video-cost"),
        ("Animation studio", "Hire a person", None, "$ per finished minute",
         "$5,000-25,000; median quote $9,680 for a 60 s explainer (61 quotes, July 2026)", 5000, 9680, 25000,
         "", "included",
         "same weeks per minute and a higher price; the cost of a daily channel is out of reach",
         "manypixels.co/blog/motion-design/cost; yumyumvideos.com (same survey)"),
    ]
    lo, mid, hi, p = showtime()
    r.append((
        "Showtime (measured)", "This project", None, "voice + music credits + render compute",
        (f"voice {p['v_med']:.0f} credits (median of {p['voice_n']}) x $/credit; music 0 .. {p['m_med']:.0f} "
         f"(median ceiling, {p['music_n']} films) .. {p['m_max']:.0f}; render {p['core_h'][0]:.2f}-{p['core_h'][-1]:.2f} "
         f"core-hours x Azure ${AZ_LOW}-{AZ_HIGH}/h / 64 cores; high bills one whole VM-hour. Claude usage NOT included (not logged)"),
        lo, mid, hi, "none (whole film in one plan)", "Annika, ElevenLabs",
        "only lit pixel and 3D art; needs Claude Code usage (unknown cost) and my watch; about 1-3 h render per film on a laptop",
        "data/films.csv; data/render.csv; elevenlabs.io/pricing"))
    return r, p


def main():
    r, p = rows()
    cols = ["route", "group", "unit_price_usd", "unit", "formula", "low_usd", "central_usd", "high_usd",
            "clip_limit", "audio", "cannot_do_for_this_task", "sources", "date_read"]
    with open(os.path.join(DATA, "cost_per_video.csv"), "w", newline="") as fh:
        w = csv.writer(fh)
        w.writerow(cols)
        for row in r:
            w.writerow([*(f"{x:.4f}" if isinstance(x, float) else ("" if x is None else x) for x in row), DATE])

    for f in ("InstrumentSans.ttf", "GeistMono.ttf"):
        font_manager.fontManager.addfont(os.path.join(POSTER, "fonts", f))
    plt.rcParams.update({"font.family": "Instrument Sans", "font.size": 22, "svg.fonttype": "none",
                         "text.color": INK, "axes.labelcolor": INK, "xtick.color": INK, "ytick.color": INK})

    order = sorted(r, key=lambda x: x[6])
    fig, ax = plt.subplots(figsize=(14, 10), dpi=150)
    fig.patch.set_facecolor(PAPER)
    ax.set_facecolor(PAPER)
    for i, row in enumerate(order):
        name, group, lo, mid, hi = row[0], row[1], row[5], row[6], row[7]
        is_us = group == "This project"
        color = VERMILION if is_us else (INK if group == "Hire a person" else GREY)
        ax.barh(i, mid - lo if mid > lo else lo * 0.06, left=lo, height=0.56, color=color,
                hatch="//" if is_us else None, edgecolor=PAPER if not is_us else INK, linewidth=0 if not is_us else 1.2)
        ax.plot([mid, hi], [i, i], color=color, lw=2.5, solid_capstyle="butt")
        ax.plot([hi, hi], [i - 0.18, i + 0.18], color=color, lw=2.5)
        ax.plot([lo, lo], [i - 0.18, i + 0.18], color=color, lw=2.5)
        lab = f"${mid:,.2f}" if mid < 100 else f"${mid:,.0f}"
        ax.text(hi * 1.25, i, lab, va="center", fontsize=20, family="Geist Mono",
                fontweight="bold" if is_us else "normal")
    ax.set_yticks(range(len(order)))
    ax.set_yticklabels([x[0] for x in order], fontsize=22)
    for t, row in zip(ax.get_yticklabels(), order):
        if row[1] == "This project":
            t.set_fontweight("bold")
            t.set_color(VERMILION)
    ax.set_xscale("log")
    ax.set_xlim(0.05, 3e5)
    ax.set_xticks([0.1, 1, 10, 100, 1000, 10000])
    ax.set_xticklabels(["$0.10", "$1", "$10", "$100", "$1,000", "$10,000"], fontsize=20)
    ax.set_xlabel("dollars for one 60-second video (log scale)", fontsize=22)
    ax.grid(axis="x", color=LIGHT, lw=1)
    ax.set_axisbelow(True)
    for s in ("top", "right", "left"):
        ax.spines[s].set_visible(False)
    ax.spines["bottom"].set_color(INK)
    ax.tick_params(axis="y", length=0)
    fig.text(0.01, 0.025,
             f"Estimates from published prices, not runs (read {DATE}). Bar: low to typical; whisker: up to "
             f"{TAKES_HIGH} takes per kept clip or the dearest plan.\nShowtime: measured voice and music credits and render time; "
             "Claude usage not included. Grey: AI video and generators; black: hiring a person.",
             fontsize=14, color=INK)
    fig.subplots_adjust(left=0.33, right=0.97, top=0.97, bottom=0.17)
    for ext in ("png", "svg"):
        fig.savefig(os.path.join(POSTER, f"fig-cost.{ext}"), facecolor=PAPER)
    for row in order:
        print(f"{row[0]:24s} {row[5]:10.2f} {row[6]:10.2f} {row[7]:10.2f}")
    print(p)


if __name__ == "__main__":
    main()
