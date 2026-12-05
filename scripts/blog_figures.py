# needs the author's machine; outputs are committed in data/ (the film covers and frames come from the private studio's rendered films)
"""Blog figure set for the CS2680 final (blog/figures/).

Run from the repo root:
    uv run --no-project --with matplotlib --with pillow --with "qrcode[pil]" \
        python -I scripts/blog_figures.py

Reads only files already in the repo (data/*.csv, data/*.json, the poster's process PNGs, the films' existing
cover PNGs and the frame PNGs the keyframe tool wrote during production). Renders no video, spends no credits,
writes nothing outside blog/figures/. Each figure is written as PNG + SVG next to the CSV it plots. File numbers are this
script's own; the images carry no figure number, so the post numbers them in reading order.

Two inputs come from other scripts in this folder, run beforehand (both free and local):
    python3 -I scripts/number_ledger.py     -> data/number_ledger.csv
    python3 -I scripts/claude_sessions.py   -> data/claude_sessions_by_film.csv
"""
import csv
import datetime as dt
import json
import statistics
import textwrap
from pathlib import Path

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt
import matplotlib.ticker
from matplotlib import font_manager
from matplotlib.patches import FancyBboxPatch, Patch
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[1]
C = ROOT
DATA = C / "data"
OUT = C / "blog" / "figures"
OUT.mkdir(parents=True, exist_ok=True)
FONTS = ROOT / "channels" / "why-arcade" / "brand" / "fonts"
FILMS = ROOT / "films" / "why-arcade"

PAPER, INK, VERM = "#f3efe6", "#1f1a16", "#e8421f"
GREY, LIGHT = "#8a8178", "#cfc7b8"

for f in ("InstrumentSans.ttf", "GeistMono.ttf"):
    font_manager.fontManager.addfont(str(FONTS / f))
SANS = font_manager.FontProperties(fname=str(FONTS / "InstrumentSans.ttf")).get_name()
MONO = font_manager.FontProperties(fname=str(FONTS / "GeistMono.ttf")).get_name()
plt.rcParams.update({
    "font.family": SANS, "font.size": 13, "axes.facecolor": PAPER, "figure.facecolor": PAPER,
    "savefig.facecolor": PAPER, "axes.edgecolor": INK, "axes.labelcolor": INK, "xtick.color": INK,
    "ytick.color": INK, "text.color": INK, "axes.spines.top": False, "axes.spines.right": False,
    "hatch.color": INK, "text.parse_math": False, "hatch.linewidth": 0.8, "svg.fonttype": "none",
})

# ElevenLabs list price per credit (Creator plan, $22 / 121,000 credits; notes/cost-estimates.md section d)
USD_PER_CREDIT = 22 / 121000
# render compute: CPU time of the 3 films rendered cold, priced at $4.00 per 64-core VM-hour (cost-estimates.md)
USD_PER_CORE_HOUR = 4.00 / 64


def rd(name, base=DATA):
    with open(base / name, newline="") as fh:
        return list(csv.DictReader(fh))


def num(x):
    try:
        return float(x)
    except (TypeError, ValueError):
        return 0.0


def wcsv(name, header, rows):
    with open(OUT / name, "w", newline="") as fh:
        w = csv.writer(fh)
        w.writerow(header)
        w.writerows(rows)


def save(fig, stem):
    fig.savefig(OUT / f"{stem}.png", dpi=150, bbox_inches="tight")
    fig.savefig(OUT / f"{stem}.svg", bbox_inches="tight")
    plt.close(fig)


def pil_font(size, mono=False):
    return ImageFont.truetype(str(FONTS / ("GeistMono.ttf" if mono else "InstrumentSans.ttf")), size)


def compose_grid(cells, stem, cell_w, title, note, cols=None, label_lines=2):
    """cells: list of (PIL image, label). Pictures in rows of `cols`, plain labels under each picture."""
    import base64
    cols = cols or len(cells)
    pad, gap, lab_h, head = 30, 18, 32 * label_lines + 18, 60
    ims = [im.convert("RGB").resize((cell_w, round(im.height * cell_w / im.width)), Image.LANCZOS) for im, _ in cells]
    cell_h = max(i.height for i in ims)
    nrows = (len(ims) + cols - 1) // cols
    W = pad * 2 + cols * cell_w + (cols - 1) * gap
    notes = note.split("\n") if note else []
    H = pad + head + nrows * (cell_h + lab_h) + (nrows - 1) * gap + 34 * len(notes) + 10 + pad
    can = Image.new("RGB", (W, H), PAPER)
    d = ImageDraw.Draw(can)
    d.text((pad, pad), title, font=pil_font(34), fill=INK)
    f = pil_font(26)
    for i, (im, (_, lab)) in enumerate(zip(ims, cells)):
        x = pad + (i % cols) * (cell_w + gap)
        y0 = pad + head + (i // cols) * (cell_h + lab_h + gap)
        can.paste(im, (x, y0))
        d.rectangle([x, y0, x + cell_w - 1, y0 + im.height - 1], outline=INK, width=2)
        lines = [w for part in lab.split("\n") for w in textwrap.wrap(part, width=max(8, cell_w // 11))]
        for j, line in enumerate(lines[:label_lines]):
            d.text((x, y0 + cell_h + 10 + j * 32), line, font=f, fill=INK)
    for j, line in enumerate(notes):
        d.text((pad, H - pad - 34 * (len(notes) - j)), line, font=pil_font(22), fill=GREY)
    can.save(OUT / f"{stem}.png")
    # SVG wrapper embedding the PNG, so every figure also has an SVG
    b64 = base64.b64encode((OUT / f"{stem}.png").read_bytes()).decode()
    (OUT / f"{stem}.svg").write_text(
        f'<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="{W}" '
        f'height="{H}" viewBox="0 0 {W} {H}"><image width="{W}" height="{H}" '
        f'xlink:href="data:image/png;base64,{b64}"/></svg>\n')


def quart(v):
    q = statistics.quantiles(v, n=4)
    return statistics.median(v), q[0], q[2]


films = {r["slug"]: r for r in rd("films.csv")}
finished = {s: r for s, r in films.items() if r["mp4_count"] not in ("", "0")}
skills_n = sum(1 for p in (ROOT / "skills").iterdir() if p.is_dir())

# ---------------------------------------------------------------- Figure 1: the pipeline
fig, ax = plt.subplots(figsize=(13, 6.4))
ax.set_xlim(0, 13); ax.set_ylim(0, 6.4); ax.axis("off")


def box(x, y, w, h, head, body, dark=False, dashed=False):
    ax.add_patch(FancyBboxPatch((x, y), w, h, boxstyle="square,pad=0", lw=2, ls="--" if dashed else "-",
                                facecolor=INK if dark else PAPER, edgecolor=INK))
    col = PAPER if dark else INK
    ax.text(x + 0.12, y + h - 0.16, head, family=MONO, fontsize=11.5, color=col, va="top")
    ax.text(x + 0.12, y + h - 0.5, body, fontsize=12, color=col, va="top", linespacing=1.2)


def arrow(x0, x1, y):
    ax.annotate("", (x1, y), (x0, y), arrowprops=dict(arrowstyle="-|>", color=INK, lw=2))


ax.add_patch(FancyBboxPatch((0.05, 3.25), 12.9, 3.1, boxstyle="square,pad=0", lw=1.5, facecolor="#ebe5d8", edgecolor=INK))
ax.text(0.2, 6.2, "Claude Code writes text files in films/why-arcade/<slug>/ (steps 1-4)", fontsize=14, va="top")
top = [("1 question", "one \"why\"\nabout the world"), ("2 research/ledger.md", "each claim,\nits source, where\nthe film uses it"),
       ("3 short.js", "beats on the music's\nbars: on-screen\nwords + spoken line"), ("4 scenes/*.js", "JavaScript that\ncalls the pixel\nand 3D kit")]
for i, (h, b) in enumerate(top):
    box(0.25 + i * 3.2, 4.25, 2.85, 1.5, h, b)
    if i:
        arrow(0.25 + i * 3.2 - 0.33, 0.25 + i * 3.2 - 0.03, 5.0)
box(0.25, 3.4, 12.5, 0.7, "", "", dashed=True)
ax.text(0.4, 3.75, f"around every step: {skills_n} skills (method files) · hooks run scanners after each write · "
        "a fresh Claude session reviews · I approve spend", fontsize=11, va="center")
ax.text(6.5, 2.95, "below: code only. A frame is a pure function of its time, so the same files give the same frames",
        ha="center", fontsize=12.5, style="italic")
ax.add_patch(FancyBboxPatch((0.05, 0.05), 12.9, 2.6, boxstyle="square,pad=0", lw=1.5, facecolor="#ddd5c6", edgecolor=INK))
ax.text(0.2, 2.55, "sound and my renderer (steps 5-6); then step 7, the checks: 6 scripts, a reviewer session, me", fontsize=14, va="top")
bot = [("5 sound", "ElevenLabs voice,\nmusic, effects;\nmixer ducks music"), ("6a timing.json", "planner puts each\nbeat on the bars"),
       ("6b frame(t)", "360x640 pixels in\nNode workers,\nlit.js light, sdf.js 3D"), ("6c x3 + type", "@napi-rs/canvas:\n1080x1920, words\nas vector text"),
       ("6d ffmpeg", "the MP4:\n1080x1920,\n60 fps")]
for i, (h, b) in enumerate(bot):
    box(0.25 + i * 2.55, 0.25, 2.25, 1.85, h, b, dark=True)
    if i:
        arrow(0.25 + i * 2.55 - 0.29, 0.25 + i * 2.55 - 0.02, 1.2)
ax.set_title("The Showtime pipeline", loc="left", fontsize=15)
fig.text(0.01, -0.02, "Files and tools named as in the repo: films/why-arcade/<slug>/, toolkits/pixel-space/ (runtime, kit/lit.js, "
         "kit/sdf.js, render/render.mjs).\nThe browser is used only for the preview scrubber. Skill count: ls -d skills/*/.",
         fontsize=10.5, color=GREY)
save(fig, "fig01_pipeline")
wcsv("fig01_pipeline.csv", ["step", "what", "source"],
     [[h, b.replace("\n", " "), "notes/architecture.md"] for h, b in top + bot] + [["skills", skills_n, "ls -d skills/*/"]])

# ---------------------------------------------------------------- Figure 2: how one frame is made
PROC = C / "poster" / "process"
cap = json.loads((PROC / "captions.json").read_text())
STAGES = [("layers/01-depth.png", "1 depth: how far each pixel is"),
          ("layers/02-normals.png", "2 surface angle (normals)"),
          ("layers/03-albedo.png", "3 flat colour, no light"),
          ("layers/04-key-light.png", "4 sunlight in 3 dithered shades"),
          ("layers/07-outline.png", "5 + shine, glow, fog, outline"),
          ("layers/10-house-grade.png", "6 + rays, bloom, colour grade"),
          ("layers/11-composite-1080x1920.png", "7 x3 upscale + vector text")]
wcsv("fig02_one_frame.csv", ["order", "file", "label", "layer", "how"],
     [[i + 1, f"poster/process/{f}", lab, cap["files"][f].get("layer", ""), cap["files"][f]["how"]]
      for i, (f, lab) in enumerate(STAGES)])
fr = cap["frame"]
compose_grid([(Image.open(PROC / f), lab) for f, lab in STAGES], "fig02_one_frame", 250,
             f"How one frame is made: pistol-shrimp film, t = {fr['t']} s (frame {fr['index']:,}), passes left to right",
             "Stages 1-6 are the 360 x 640 logical canvas (shown enlarged); stage 7 is the 1080 x 1920 output. "
             "Images: poster/process/ (captions.json).")

# ---------------------------------------------------------------- Figure 3: twelve covers
GALLERY = ["owl-head-270", "octopus-hearts", "chameleon-tongue", "zebra-stripes", "giraffe-blood", "rubber-ducks",
           "saturn-float", "diamonds-neptune", "move-37", "yugo-cheapest-car", "roller-coaster-loops", "pisa-tower"]
rows, cells = [], []
for s in GALLERY:
    p = FILMS / s / "out" / "covers" / "tiktok.png"
    dur = float(films[s]["mp4_duration_s"])
    rows.append([s, films[s]["title"], f"{dur:.1f}", str(p.relative_to(ROOT))])
    cells.append((Image.open(p), f"{s.replace('-', ' ')} · {dur:.0f} s"))
wcsv("fig03_covers.csv", ["slug", "title", "mp4_duration_s", "cover_png"], rows)
compose_grid(cells, "fig03_covers", 300,
             f"Twelve of the {len(finished)} finished films, by their covers (a frame plus the question)",
             "Every picture is drawn by code in the same renderer; world, hero and hue change per film. "
             "Source: films/why-arcade/<slug>/out/covers/tiktok.png", cols=6, label_lines=1)

# ---------------------------------------------------------------- Figure 4: twenty mid-film frames
# (slug, frame file stem written by the keyframe tool, topic label chosen by me for the spread)
FRAMES = [("grand-theft-auto", "t033.00", "game"), ("gta-hotel-leak", "t033.00", "game"), ("gta-cop-bug", "t030.00", "game"),
          ("card-shuffle", "t033.60", "maths"), ("rain-smell", "t040.00", "everyday"), ("print-money", "t033.60", "money"),
          ("tunguska-1908", "t021.60", "history"), ("napoleon-height", "t031.20", "history"), ("planets-before-moon", "t031.20", "space"),
          ("venus-hotter", "t046.50", "space"), ("earth-speed", "t018.00", "space"), ("plane-wings", "t031.00", "machine"),
          ("seatbelt-lock", "t017.00", "machine"), ("ship-catch", "t024.00", "machine"), ("chatbot-next-word", "t045.60", "AI"),
          ("strongest-animal", "t031.20", "animal"), ("woodpecker-headache", "t033.60", "animal"), ("sneeze-speed", "t033.60", "body"),
          ("taller-morning", "t028.00", "body"), ("lake-ice-fire", "t031.50", "nature")]
rows, cells = [], []
for s, stem, topic in FRAMES:
    p = FILMS / s / "out" / "frames" / f"{stem}.png"
    t = float(stem[1:])
    rows.append([s, topic, f"{t:.2f}", str(p.relative_to(ROOT)), films[s]["mp4_duration_s"]])
    cells.append((Image.open(p), f"{ {'woodpecker-headache': 'woodpecker'}.get(s, s.replace('-', ' '))}\nat {t:.0f} s"))
wcsv("fig04_frames.csv", ["slug", "topic", "time_s", "source_png", "mp4_duration_s"], rows)
compose_grid(cells, "fig04_frames", 250,
             f"Mid-film frames from {len(FRAMES)} films: games, maths, history, space, machines, animals, the body",
             "Frames the keyframe tool wrote during production (films/why-arcade/<slug>/out/frames/t<seconds>.png); "
             "some may predate the film's final master.\nTopic labels are mine. Nothing was rendered for this figure.",
             cols=10, label_lines=2)

# ---------------------------------------------------------------- Figure 5: cost per video by route
cpv = rd("cost_per_video.csv")
SHORT = {"Veo 3.1 (Google)": "Veo 3.1", "Veo 3.1 Fast (Google)": "Veo 3.1 Fast", "Sora 2 Pro (closed Sep 2026)":
         "Sora 2 Pro (closed)", "Kling 3.0": "Kling 3.0", "Runway Gen-4.5": "Runway Gen-4.5", "HeyGen": "HeyGen",
         "Pictory": "Pictory", "Fliki": "Fliki", "InVideo AI": "InVideo AI", "Freelance animator": "freelance animator",
         "Animation studio": "animation studio", "Showtime (measured)": "Showtime"}
rows5 = [(SHORT[r["route"]], r["group"], float(r["low_usd"]), float(r["central_usd"]), float(r["high_usd"])) for r in cpv]
rows5.sort(key=lambda t: t[3])
wcsv("fig05_cost_per_video.csv", ["route", "group", "low_usd", "central_usd", "high_usd", "kind"],
     [[n, g, lo, mid, hi, "logged credits + estimated compute" if n == "Showtime" else "estimate from published price"]
      for n, g, lo, mid, hi in rows5])
HATCH = {"AI text-to-video": "//", "Explainer generator": "..", "Hire a person": "xx", "This project": ""}
fig, ax = plt.subplots(figsize=(10, 6.2))
for i, (n, g, lo, mid, hi) in enumerate(rows5):
    show = n == "Showtime"
    ax.barh(i, mid, color=VERM if show else LIGHT, edgecolor=INK, hatch=HATCH[g], height=0.62)
    ax.plot([lo, hi], [i, i], color=INK, lw=1.5)
    ax.plot([lo, hi], [i, i], "|", color=INK, ms=9)
    lab = f"${mid:,.2f}" if mid < 100 else f"${mid:,.0f}"
    if show:
        lab += " + plan"
    ax.text(max(hi, mid) * 1.25, i, lab, va="center", fontsize=12, fontweight="bold" if show else "normal")
ax.set_yticks(range(len(rows5)))
ax.set_yticklabels([r[0] for r in rows5])
for t in ax.get_yticklabels():
    if t.get_text() == "Showtime":
        t.set_color(VERM); t.set_fontweight("bold")
ax.set_xscale("log"); ax.set_xlim(0.08, 4e5)
ax.set_xticks([0.1, 1, 10, 100, 1000, 10000])
ax.set_xticklabels(["$0.10", "$1", "$10", "$100", "$1,000", "$10,000"])
ax.set_xlabel("cost of one 60 s video, US$ (log scale); bar = central, line = low to high")
ax.legend(handles=[Patch(facecolor=LIGHT, edgecolor=INK, hatch=h, label=g + " (published price)") for g, h in HATCH.items()
                   if g != "This project"]
          + [Patch(facecolor=VERM, edgecolor=INK, label="Showtime (logged credits + estimated compute)")],
          loc="lower right", fontsize=10.5, frameon=False)
ax.set_title("Cost per video by route", loc="left", fontsize=15)
fig.text(0.01, -0.07, "Others: estimates from published prices, not runs; per-minute plan prices assume the allowance is fully used.\n"
         "Showtime: logged voice credits, music at its dry-run ceiling, render CPU time priced at cloud VM rates (an estimate).\n"
         "Plus Claude Code on my fixed $100/month plan, paid anyway. Data: data/cost_per_video.csv, notes/cost-estimates.md.",
         fontsize=10.5, color=GREY)
save(fig, "fig05_cost_per_video")

# ---------------------------------------------------------------- Figure 6: Showtime's paid inputs, film by film
ren = rd("render.csv")
cold = [r for r in ren if r["fully_rendered"] == "1"]
core_h = {r["slug"]: num(r["per_frame_ms_per_worker"]) * num(r["frames"]) / 3.6e6 for r in cold}
r_lo, r_hi = min(core_h.values()) * USD_PER_CORE_HOUR, max(core_h.values()) * USD_PER_CORE_HOUR
r_mid = core_h["owl-head-270"] * USD_PER_CORE_HOUR
pi = []
for s, r in finished.items():
    v = num(r["voice_credits_reported_observed"]) * USD_PER_CREDIT
    took = num(r["music_eleven_takes"]) > 0
    m = max(num(r["music_ceiling_estimate"]), num(r["music_credits_seen_observed"])) * USD_PER_CREDIT if took else 0.0
    pi.append((s, v, m, int(took)))
pi.sort(key=lambda t: t[1] + t[2])
wcsv("fig06_paid_inputs.csv", ["slug", "voice_usd", "music_usd_upper", "eleven_music_take", "render_usd_low", "render_usd_mid",
                               "render_usd_high", "total_usd_mid"],
     [[s, f"{v:.4f}", f"{m:.4f}", t, f"{r_lo:.4f}", f"{r_mid:.4f}", f"{r_hi:.4f}", f"{v + m + r_mid:.4f}"] for s, v, m, t in pi])
tot_mid = [v + m + r_mid for _, v, m, _ in pi]
med6, q16, q36 = quart(tot_mid)
fig, ax = plt.subplots(figsize=(11, 5))
xs = range(len(pi))
vv = [v for _, v, _, _ in pi]; mm = [m for _, _, m, _ in pi]
ax.bar(xs, vv, color=INK, width=0.85, label="narration (logged credits)")
ax.bar(xs, mm, bottom=vv, color=VERM, edgecolor=INK, linewidth=0.3, width=0.85, label="music (dry-run ceiling; 0 if code-composed)")
ax.bar(xs, [r_mid] * len(pi), bottom=[a + b for a, b in zip(vv, mm)], color=LIGHT, edgecolor=INK, linewidth=0.3, hatch="//",
       width=0.85, label=f"render CPU (owl-head-270, ${r_mid:.3f}; range ${r_lo:.2f}-${r_hi:.2f} over 3 cold films)")
ax.errorbar([len(pi) - 1 + 2.5], [r_mid], yerr=[[r_mid - r_lo], [r_hi - r_mid]], fmt="none", ecolor=INK, capsize=5, lw=1.5)
ax.text(len(pi) + 3.2, r_mid, "render\nrange", fontsize=10, va="center")
ax.axhline(med6, color=INK, ls="--", lw=1.3)
ax.text(1, med6 + 0.02, f"median ${med6:.2f} (quartiles ${q16:.2f}-${q36:.2f})", fontsize=12)
ax.axhline(0.4531, color=INK, ls=":", lw=1.5)
ax.text(1, 0.4531 + 0.02, "headline $0.45 (median voice + median music ceiling + owl render)", fontsize=12)
ax.set_xlim(-1, len(pi) + 6)
ax.set_ylim(0, max(tot_mid) * 1.12)
ax.yaxis.set_major_formatter(matplotlib.ticker.FuncFormatter(lambda v, _: f"${v:.2f}"))
ax.set_xticks([])
ax.set_xlabel(f"the {len(pi)} finished films, sorted by voice + music")
ax.set_ylabel("paid inputs per film, US$")
ax.legend(loc="upper left", bbox_to_anchor=(0, -0.08), fontsize=10.5, frameon=False, ncol=1)
ax.set_title("Showtime's paid inputs, film by film (Claude Code plan not included)", loc="left", fontsize=15)
fig.text(0.01, -0.3, f"Credits from each film's audio/provenance.json via data/films.csv, priced at ${USD_PER_CREDIT:.6f} a credit "
         f"(ElevenLabs Creator list price). Music: the larger of the dry-run ceiling and the credits the API reported,\nonly for "
         f"the {sum(t for *_, t in pi)} films that used an ElevenLabs take. Render: CPU time from render-report.json x "
         f"${USD_PER_CORE_HOUR:.4f} per core-hour (cloud VM price; assumes a Mac core equals a vCPU, an estimate to a factor of two).",
         fontsize=10, color=GREY)
save(fig, "fig06_paid_inputs")

# ---------------------------------------------------------------- Figure 7: Claude Code usage per day, all logged days
summ = json.loads((DATA / "claude_usage_summary.json").read_text())
w0, w1 = summ["window"]
byday = {r["day"]: float(r["usd"]) for r in rd("claude_usage_by_day.csv")}
d0 = dt.date.fromisoformat(min(byday)); d1 = dt.date.fromisoformat(max(byday))
days = [d0 + dt.timedelta(n) for n in range((d1 - d0).days + 1)]
vals = [byday.get(x.isoformat(), 0.0) for x in days]
inw = [w0 <= x.isoformat() <= w1 for x in days]
wcsv("fig07_claude_cost_by_day.csv", ["day", "usd_api_equivalent", "logged", "in_film_window"],
     [[x.isoformat(), f"{v:.2f}", int(x.isoformat() in byday), int(k)] for x, v, k in zip(days, vals, inw)])
tot_all = sum(vals); tot_w = sum(v for v, k in zip(vals, inw) if k)
tot_pre = sum(v for v, x in zip(vals, days) if x.isoformat() < w0); tot_post = sum(v for v, x in zip(vals, days) if x.isoformat() > w1)
fig, ax = plt.subplots(figsize=(12, 4.8))
xs = range(len(days))
ax.bar([i for i in xs if not inw[i]], [vals[i] for i in xs if not inw[i]], color=PAPER, edgecolor=INK, hatch="..", width=0.75,
       label=f"toolkit build, 1-11 Nov (${tot_pre:,.0f}) and 3 Dec (${tot_post:,.0f})")
ax.bar([i for i in xs if inw[i]], [vals[i] for i in xs if inw[i]], color=LIGHT, edgecolor=INK, hatch="//", width=0.75,
       label=f"film window, 12-30 Nov (${tot_w:,.0f})")
pk = max((i for i in xs if inw[i]), key=lambda i: vals[i])
ax.bar([pk], [vals[pk]], color=VERM, edgecolor=INK, width=0.75)
ax.annotate(f"${vals[pk]:,.0f} on {days[pk]:%d %b}", (pk, vals[pk]), xytext=(14, -14), textcoords="offset points", fontsize=12)
ax.set_xticks(list(xs)[::2]); ax.set_xticklabels([f"{x.day} {x:%b}" if x.day in (1,) or i == 0 else f"{x.day}" for i, x in enumerate(days[::2])], fontsize=10)
ax.set_xlabel("day, November to 3 December 2026")
ax.set_ylabel("Claude Code usage, US$ per day\n(API-price equivalent)")
ax.legend(loc="upper right", fontsize=10.5, frameon=False)
ax.set_title(f"Claude Code usage per day: ${tot_all:,.0f} at API prices over all logged days", loc="left", fontsize=15)
fig.text(0.01, -0.1, "Token counts from the local Claude Code logs priced at Anthropic API list prices. Not money paid: Claude Code runs "
         "on a fixed $100/month plan.\nA lower bound (sessions outside this repo folder, the cloud render machines and another coding "
         "agent are missing). Data: data/claude_usage_by_day.csv.", fontsize=10.5, color=GREY)
save(fig, "fig07_claude_cost_by_day")

# ---------------------------------------------------------------- Figure 8: Claude Code usage per film
pf = sorted(((r["slug"], float(r["usd"])) for r in rd("claude_usage_by_film.csv")), key=lambda t: t[1])
wcsv("fig08_claude_cost_per_film.csv", ["rank", "slug", "usd_direct_api_equivalent"],
     [[i + 1, s, f"{u:.4f}"] for i, (s, u) in enumerate(pf)])
us = [u for _, u in pf]
med = statistics.median(us)
allin = summ["all_in_usd_per_film"]
fig, ax = plt.subplots(figsize=(10, 4.8))
cols = [VERM if s == "gimli-glider" else LIGHT for s, _ in pf]
ax.bar(range(len(us)), us, color=cols, edgecolor=INK, linewidth=0.4, width=0.85)
ax.set_yscale("log")
ax.yaxis.set_major_formatter(matplotlib.ticker.FuncFormatter(lambda v, _: f"${v:g}"))
ax.axhline(med, color=INK, ls="--", lw=1.4)
ax.text(1, med * 1.15, f"median direct ${med:.2f}", fontsize=12)
ax.axhline(allin, color=INK, ls=":", lw=1.6)
ax.text(1, allin * 1.15, f"all-in ${allin:.2f} (window total / {summ['films_in_repo']} folders)", fontsize=12)
ax.annotate(f"gimli-glider ${us[-1]:.0f}", (len(us) - 1, us[-1]), xytext=(-150, -6), textcoords="offset points", fontsize=12,
            arrowprops=dict(arrowstyle="-", color=INK))
ax.set_xlim(-1, len(us))
ax.set_xticks([0, 24, 49, 74, len(us) - 1]); ax.set_xticklabels(["1", "25", "50", "75", str(len(us))])
ax.set_xlabel(f"film, sorted by usage ({len(us)} films with a session attributed to them)")
ax.set_ylabel("Claude Code usage per film, US$\n(API-price equivalent, log scale)")
ax.set_title("Claude Code usage charged directly to each film, 12-30 Nov", loc="left", fontsize=15)
fig.text(0.01, -0.08, f"Direct: transcripts whose tool calls are >=60% about one film (min 3 mentions); they hold "
         f"{summ['direct_share_of_window'] * 100:.0f}% of the window's usage.\nAll-in also spreads toolkit, skill and site "
         "work over the folders. Neither is money paid: Claude Code is a fixed $100/month plan. "
         "Data: data/claude_usage_by_film.csv.", fontsize=10.5, color=GREY)
save(fig, "fig08_claude_cost_per_film")

# ---------------------------------------------------------------- Figure 9: usage per film against when its script was first committed
def rank(a):
    o = sorted(range(len(a)), key=lambda i: a[i]); r = [0.0] * len(a); i = 0
    while i < len(o):
        j = i
        while j + 1 < len(o) and a[o[j + 1]] == a[o[i]]:
            j += 1
        for k in range(i, j + 1):
            r[o[k]] = (i + j) / 2
        i = j + 1
    return r


pts = []
for s, u in pf:
    c = films.get(s, {}).get("short_js_first_commit", "")
    if c:
        pts.append((s, dt.datetime.fromisoformat(c.replace("Z", "+00:00")), u))
rho = statistics.correlation(rank([p[1].timestamp() for p in pts]), rank([p[2] for p in pts]))
wcsv("fig09_usage_vs_date.csv", ["slug", "short_js_first_commit", "usd_direct_api_equivalent"],
     [[s, t.isoformat(), f"{u:.4f}"] for s, t, u in pts])
byd = {}
for s, t, u in pts:
    byd.setdefault(t.date(), []).append(u)
fig, ax = plt.subplots(figsize=(10, 4.6))
dlist = sorted(byd)
for i, d in enumerate(dlist):
    v = sorted(byd[d])
    jit = [(k / max(1, len(v) - 1) - 0.5) * 0.5 for k in range(len(v))]
    ax.scatter([i + j for j in jit], v, s=22, facecolor=LIGHT, edgecolor=INK, lw=0.7, zorder=3)
    ax.plot([i - 0.32, i + 0.32], [statistics.median(v)] * 2, color=VERM, lw=3, zorder=4)
    ax.text(i, 0.06, f"n={len(v)}", ha="center", fontsize=10.5, color=GREY)
ax.set_yscale("log"); ax.set_ylim(0.04, 400)
ax.yaxis.set_major_formatter(matplotlib.ticker.FuncFormatter(lambda v, _: f"${v:g}"))
ax.set_xticks(range(len(dlist))); ax.set_xticklabels([f"{d:%d %b}" for d in dlist])
k = sum(1 for d in dlist if d < dt.date(2026, 11, 19))
ax.axvline(k - 0.5, color=INK, ls="--", lw=1.2)
ax.text(k - 0.42, 1.0, "19 Nov: creativity and\ncharacter checks added", fontsize=10.5, va="center")
ax.set_xlabel("day the film's short.js was first committed (an ordering, not when the work happened)")
ax.set_ylabel("direct usage per film, US$\n(API-price equivalent, log)")
ax.set_title(f"Usage per film by script date: no rise as checks grew (Spearman rho = {rho:.2f}, n = {len(pts)})", loc="left", fontsize=14)
fig.text(0.01, -0.12, "Bar = median per day. The one film after 19 Nov is gimli-glider; its script was committed on 3 Dec, "
         "after its sessions in November.\nFilms made inside multi-film batch sessions get less usage charged to them directly, "
         "which can lower a whole day (14 Nov).\nData: data/claude_usage_by_film.csv joined to data/films.csv (short_js_first_commit).",
         fontsize=10.5, color=GREY)
save(fig, "fig09_usage_vs_date")

# ---------------------------------------------------------------- Figure 10: time per film from the session logs
ses = rd("claude_sessions_by_film.csv")
agent = sorted(num(r["agent_min"]) for r in ses)
span = sorted(num(r["span_h"]) * 60 for r in ses)
wcsv("fig10_session_time.csv", ["slug", "transcripts", "span_h", "agent_min", "human_prompts"],
     [[r["slug"], r["transcripts"], r["span_h"], r["agent_min"], r["human_prompts"]] for r in ses])
fig, ax = plt.subplots(figsize=(10, 3.8))
for y, v, lab, colr in ((1, agent, "agent minutes", INK), (0, span, "wall-clock span", GREY)):
    ax.scatter(v, [y] * len(v), marker="|", s=300, color=colr)
    m, a, b = quart(v)
    ax.plot([a, b], [y, y], color=VERM, lw=6, alpha=0.9, solid_capstyle="butt")
    ax.plot([m], [y], marker="D", ms=10, color=VERM, mec=INK)
    fm = (lambda x: f"{x:.0f} min") if y else (lambda x: f"{x / 60:.1f} h")
    ax.text(m, y + 0.25, f"{lab}: median {fm(m)} (quartiles {fm(a)}-{fm(b)})", ha="center", fontsize=11)
ax.set_xscale("log")
ax.set_xticks([1, 10, 60, 600, 1440, 6000]); ax.set_xticklabels(["1 min", "10 min", "1 h", "10 h", "1 day", "4 days"])
ax.set_ylim(-0.6, 1.7); ax.set_yticks([0, 1]); ax.set_yticklabels(["wall clock", "agent"])
ax.set_xlabel("time per film (log scale)")
ax.set_title(f"Time per film in the Claude Code logs ({len(ses)} films, 12-30 Nov)", loc="left", fontsize=15)
fig.text(0.01, -0.16, "Agent minutes: gaps of 5 min or less between logged events in the film's transcripts, summed (parallel subagents "
         "add up). Wall clock: first to last event,\nincluding nights. Same attribution rule as the per-film usage chart; a lower bound. "
         "Data: data/claude_sessions_by_film.csv (scripts/claude_sessions.py).", fontsize=10.5, color=GREY)
save(fig, "fig10_session_time")

# ---------------------------------------------------------------- Figure 11: where the time goes in a render
crow = []
for r in cold:
    draw, enc, tot_s = float(r["render_wall_s"]), float(r["encode_s"]), float(r["total_s"])
    crow.append([r["slug"], r["frames"], r["workers"], round(draw / 60, 1), round(enc / 60, 1),
                 round(max(0.0, tot_s - draw - enc) / 60, 1), round(tot_s / 60, 1), r["per_frame_ms_per_worker"],
                 round(100 * draw / tot_s, 1), round(core_h[r["slug"]], 2)])
warm = [r for r in ren if r["encode_s"] and r["fully_rendered"] == "0" and float(r["rendered"] or 0) == 0]
wrow = [[r["slug"], round(float(r["encode_s"]) / 60, 2), round(float(r["total_s"]) / 60, 1)] for r in warm]
other = [[r["slug"], r["frames"], r["rendered"], "remux note, no timers" if r["is_remux_note"] == "1" else "partial re-render"]
         for r in ren if r["fully_rendered"] != "1" and r not in warm]
wcsv("fig11_render_time_cold.csv", ["slug", "frames", "workers", "draw_min", "encode_min", "other_min", "total_min",
                                    "per_frame_ms_per_worker", "draw_share_pct", "cpu_core_hours"], crow)
wcsv("fig11_render_time_warm.csv", ["slug", "encode_min", "total_min"], wrow)
wcsv("fig11_render_time_other.csv", ["slug", "frames", "frames_drawn", "why_not_in_a_panel"], other)
fig, (a1, a2) = plt.subplots(1, 2, figsize=(12, 4.8), gridspec_kw={"width_ratios": [1.1, 1]})
crow.sort(key=lambda t: t[6])
ys = range(len(crow))
lefts = [0] * len(crow)
for k, (lab, col, hat) in enumerate([("drawing frames (3 worker threads)", VERM, ""),
                                     ("x264 encode", INK, ""), ("other: load, plan, wait for a render slot", PAPER, "xx")]):
    v = [c[3 + k] for c in crow]
    a1.barh(ys, v, left=lefts, color=col, edgecolor=INK, hatch=hat, label=lab, height=0.6)
    lefts = [l + x for l, x in zip(lefts, v)]
for i, c in enumerate(crow):
    a1.text(c[6] + 2, i, f"{c[6]:.0f} min, {c[8]:.0f}% drawing", va="center", fontsize=11)
a1.set_yticks(list(ys)); a1.set_yticklabels([c[0] for c in crow])
a1.set_xlim(0, max(c[6] for c in crow) * 1.45)
a1.set_xlabel("minutes per film (one run of render.mjs)")
a1.set_title(f"(a) the {len(crow)} films rendered from scratch", loc="left", fontsize=13)
a1.legend(loc="upper center", bbox_to_anchor=(0.5, -0.2), ncol=1, fontsize=10.5, frameon=False)
encs = sorted(w[1] for w in wrow); tots = sorted(w[2] for w in wrow)
a2.scatter(encs, [1] * len(encs), marker="|", s=300, color=INK)
a2.scatter(tots, [0] * len(tots), marker="|", s=300, color=GREY)
for y, v, lab in ((1, statistics.median(encs), "encode only"), (0, statistics.median(tots), "whole run")):
    a2.plot([v], [y], marker="D", ms=10, color=VERM, mec=INK)
    a2.text(v, y + 0.22, f"{lab}: median {v:.1f} min", ha="center", fontsize=11)
a2.set_xscale("log"); a2.xaxis.set_major_formatter(matplotlib.ticker.FuncFormatter(lambda v, _: f"{v:g}"))
a2.set_ylim(-0.6, 1.6); a2.set_yticks([0, 1]); a2.set_yticklabels(["whole run", "encode"])
a2.set_xlabel("minutes per film (log scale)")
a2.set_title(f"(b) the {len(wrow)} masters made from cached frames", loc="left", fontsize=13)
fig.suptitle("Where the time goes in a render", x=0.01, ha="left", fontsize=15)
fig.text(0.01, -0.33, "(a) render-report.json timers: drawing = renderWallS, encode = encodeS, other = totalS minus both. "
         "The reports don't record the machine.\n(b) frames were already in the cache or came from a remote render machine, so "
         "the whole run is loading, fetching, waiting and encoding.\n"
         f"Not shown: {len(other)} reports ({', '.join(o[0] + ' ' + o[3] for o in other)}). Data: data/render.csv.",
         fontsize=10.5, color=GREY)
save(fig, "fig11_render_time")

# ---------------------------------------------------------------- Figure 13: checks across the catalogue
GLAB = {"beatsheet_check": "beat-sheet plan", "tells": "plate words (tells)", "lint_static": "determinism lint",
        "tells_spoken": "spoken lines (tells)", "policy_check": "platform policy", "creative_check": "creativity",
        "character_check": "character"}
gates = rd("gates.csv")
cnt = {g: [0, 0, 0, 0] for g in GLAB}
for r in gates:
    if r["gate"] not in cnt:
        continue
    k = cnt[r["gate"]]
    if r["status"].startswith("skipped"):
        k[3] += 1
    elif r["exit"] != "0" or int(r["n_error"] or 0) or int(r["n_block"] or 0):
        k[2] += 1
    elif int(r["n_warn"] or 0):
        k[1] += 1
    else:
        k[0] += 1
nfilms = len({r["slug"] for r in gates})
wcsv("fig13_gates.csv", ["gate", "label", "films", "clean", "warnings_only", "error_or_block", "skipped"],
     [[g, GLAB[g], sum(v), *v] for g, v in cnt.items()])
order = sorted(cnt, key=lambda g: cnt[g][0])
fig, ax = plt.subplots(figsize=(10, 4.8))
left = [0] * len(order)
for k, (lab, col, hat) in enumerate([("clean", INK, ""), ("warnings only", LIGHT, "//"), ("error or block", VERM, ""),
                                     ("skipped (nothing to read)", PAPER, "..")]):
    v = [cnt[g][k] for g in order]
    ax.barh(range(len(order)), v, left=left, color=col, edgecolor=INK, hatch=hat, label=lab, height=0.62)
    left = [l + x for l, x in zip(left, v)]
for i, g in enumerate(order):
    ax.text(nfilms + 1.5, i, f"{cnt[g][0]} clean", va="center", fontsize=11)
ax.set_yticks(range(len(order))); ax.set_yticklabels([GLAB[g] for g in order])
ax.set_xlim(0, nfilms * 1.17)
ax.set_xlabel(f"film folders (n = {nfilms} folders with a script)")
ax.legend(loc="upper center", bbox_to_anchor=(0.45, -0.17), ncol=4, fontsize=10.5, frameon=False)
ax.set_title("Free checks re-run on the whole catalogue", loc="left", fontsize=15)
fig.text(0.01, -0.2, "Re-run on 3 Dec 2026 over the finished files with today's rules. The creativity and character checks were added on "
         "19 Nov, after most films were made,\nso many of their flags mark films made before the rule. 112 folders include 5 with "
         "no finished MP4.\nData: data/gates.csv (raw outputs in data/raw/gates/).", fontsize=10.5, color=GREY)
save(fig, "fig13_gates")

# ---------------------------------------------------------------- Figure 12: is the content right? reviewer faults and the number check
faults = rd("review_faults.csv")
FLAB = {"other": "other (no keyword matched)", "meter_or_live_number": "meter or live number", "plate_or_label": "plate or label",
        "empty_dark_or_unreadable_shot": "empty, dark or unreadable shot", "claim_vs_source": "claim vs source",
        "voice_timing_overrun": "voice runs past its beat", "stale_master": "stale master"}
fi, ff = {k: 0 for k in FLAB}, {k: set() for k in FLAB}
for r in faults:
    for c in r["categories"].split(";"):
        fi[c] += 1; ff[c].add(r["film"])
nrev = len({r["film"] for r in faults})
nl = rd("number_ledger.csv")
nl_cnt = {"in ledger, 3+ digits or a decimal": sum(1 for r in nl if r["status"] == "in ledger" and r["short_number"] == "0"),
          "in ledger, 1-2 digit number": sum(1 for r in nl if r["status"] == "in ledger" and r["short_number"] == "1"),
          "not in ledger": sum(1 for r in nl if r["status"] == "not in ledger"),
          "no number found by the script": sum(1 for r in nl if r["status"] == "no number found")}
wcsv("fig12_content_checks.csv", ["panel", "category", "items", "films"],
     [["a", FLAB[k], fi[k], len(ff[k])] for k in FLAB] + [["b", k, v, v] for k, v in nl_cnt.items()])
fig, (b1, b2) = plt.subplots(1, 2, figsize=(13, 4.8), gridspec_kw={"width_ratios": [1.25, 1]})
ordf = sorted(FLAB, key=lambda k: fi[k])
b1.barh(range(len(ordf)), [fi[k] for k in ordf], color=[LIGHT if k == "other" else (VERM if k == "claim_vs_source" else INK) for k in ordf],
        edgecolor=INK, hatch=["//" if k == "other" else "" for k in ordf], height=0.62)
for i, k in enumerate(ordf):
    b1.text(fi[k] + 2, i, f"{fi[k]} items in {len(ff[k])} films", va="center", fontsize=11)
b1.set_yticks(range(len(ordf))); b1.set_yticklabels([FLAB[k] for k in ordf])
b1.set_xlim(0, max(fi.values()) * 1.6)
b1.set_xlabel("fix items (one item can match several categories)")
b1.set_title(f"(a) reviewer fix items: {len(faults)} over {nrev} reviewed films", loc="left", fontsize=13)
left = 0
NLC = [INK, LIGHT, VERM, PAPER]; NLH = ["", "//", "", ".."]
for (k, v), c, h in zip(nl_cnt.items(), NLC, NLH):
    b2.barh([0], [v], left=left, color=c, edgecolor=INK, hatch=h, height=0.5, label=f"{k}: {v}")
    left += v
b2.set_xlim(0, len(nl)); b2.set_yticks([]); b2.set_ylim(-0.5, 2.3)
b2.set_xlabel(f"finished films (n = {len(nl)})")
b2.legend(loc="upper left", fontsize=10.5, frameon=False)
b2.set_title("(b) does the on-screen number appear in the film's ledger?", loc="left", fontsize=13)
fig.suptitle("Is the content right? Reviewer faults and a string check of each film's number", x=0.01, ha="left", fontsize=15)
fig.text(0.01, -0.3, "(a) Overnight review of 14 Nov; categories are keyword matches on each item's header (scripts/review_faults.py), "
         "not a person's reading. Of the 8 'claim vs source' items,\nreading them by hand: 4 are about a number, 1 a general claim, "
         "3 layout. Data: data/review_faults.csv. (b) scripts/number_ledger.py: the number on the plate when the meter lands,\n"
         "searched as a string in research/ledger.md. A match says the string is there, not that the source supports it. "
         "Data: data/number_ledger.csv.", fontsize=10.5, color=GREY)
save(fig, "fig12_content_checks")

# ---------------------------------------------------------------- Figure 14: Instagram per Reel
plat = rd("platform.csv")
api = {r["film"]: r for r in plat if r["source"].startswith("ops store")}
hist = {r["film"]: r for r in plat if r["source"].startswith("channels/")}
NAME = {"yugo-cheapest-car": "Yugo", "gta-hotel-leak": "GTA 6 hotel leak", "gta-cop-bug": "GTA cops",
        "owl-head-270": "owl head", "grand-theft-auto": "\"grand theft\""}
reels = sorted(api, key=lambda f: -float(api[f]["views"]))
r7 = [[f, NAME[f], api[f]["read"], int(float(api[f]["views"])), float(api[f]["skip_rate_pct"]),
       round(float(api[f]["avg_watch_s"]), 1), float(hist[f]["length_s"]), float(hist[f]["avg_watch_pct_of_length"])]
      for f in reels]
wcsv("fig14_instagram.csv", ["film", "short_name", "read", "views", "skip_rate_pct", "avg_watch_s_per_view", "length_s",
                             "avg_watch_pct_of_length"], r7)
fig, axs = plt.subplots(1, 3, figsize=(12, 4.4))
names = [r[1] for r in r7]
best = max(range(len(r7)), key=lambda i: r7[i][3])
for ax, idx, ylab, fmt, ttl in ((axs[0], 3, "views", "{:,.0f}", "views per Reel"),
                                (axs[1], 4, "skip rate, % of viewers", "{:.1f}%", "left in the first 3 s"),
                                (axs[2], 5, "average watch per view, s", "{:.0f} s", "average watch per view")):
    v = [r[idx] for r in r7]
    ax.bar(range(len(v)), v, color=[VERM if i == best else LIGHT for i in range(len(v))], edgecolor=INK,
           hatch=["//" if i == best else "" for i in range(len(v))], width=0.7)
    for i, x in enumerate(v):
        ax.text(i, x * 1.01, fmt.format(x), ha="center", va="bottom", fontsize=10.5)
    if idx == 5:
        for i, r in enumerate(r7):
            ax.text(i, r[5] / 2, f"of {r[6]:.0f} s\n({r[7]:.0f}%)", ha="center", va="center", fontsize=9.5,
                    bbox=dict(boxstyle="round,pad=0.2", facecolor=PAPER, edgecolor="none"))
    ax.set_xticks(range(len(v))); ax.set_xticklabels(names, rotation=30, ha="right", fontsize=11)
    ax.set_ylabel(ylab); ax.set_title(ttl, loc="left", fontsize=13)
    ax.set_ylim(0, max(v) * 1.15)
fig.suptitle(f"The 5 posted Reels on Instagram: {sum(r[3] for r in r7):,} views", x=0.01, ha="left", fontsize=15)
fig.text(0.01, -0.1, "Read via the Instagram Graph API on 17 Nov 2026, 6-29 hours after posting; on 3 Dec the account lost "
         "API access, so no later read exists.\nHatched = most viewed. Average watch is total watch time / views. "
         "Data: data/platform.csv.", fontsize=10.5, color=GREY)
fig.tight_layout()
save(fig, "fig14_instagram")

# ---------------------------------------------------------------- QR to the website
import qrcode
qr = qrcode.QRCode(error_correction=qrcode.constants.ERROR_CORRECT_M, border=2, box_size=20)
qr.add_data("https://whyarcade.com")
qr.make(fit=True)
qr.make_image(fill_color=INK, back_color=PAPER).save(OUT / "qr-whyarcade.png")

# ---------------------------------------------------------------- numbers the blog quotes (printed, so each can be checked)
print(json.dumps({
    "paid_inputs_per_film": {"n": len(pi), "median": round(med6, 3), "q1": round(q16, 3), "q3": round(q36, 3),
                             "min": round(min(tot_mid), 3), "max": round(max(tot_mid), 3),
                             "voice_median": round(statistics.median(vv), 3),
                             "render_low_mid_high": [round(r_lo, 3), round(r_mid, 3), round(r_hi, 3)],
                             "core_hours": {k: round(v, 2) for k, v in core_h.items()}},
    "claude_usd": {"all_logged_days": round(tot_all, 2), "before_window": round(tot_pre, 2), "window": round(tot_w, 2),
                   "after_window": round(tot_post, 2)},
    "usage_vs_commit_date_spearman": round(rho, 3),
    "session_time": {"agent_min": [round(x, 1) for x in quart(agent)], "span_h": [round(x / 60, 2) for x in quart(span)]},
    "faults": {"items": len(faults), "films": nrev, **{k: [fi[k], len(ff[k])] for k in FLAB}},
    "number_ledger": nl_cnt,
    "render_other": other,
}, indent=1))
print("wrote", sorted(p.name for p in OUT.iterdir()))
