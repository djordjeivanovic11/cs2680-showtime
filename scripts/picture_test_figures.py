#!/usr/bin/env python3
"""Labelled figures for the picture test, from the contact sheets in eval/video/ratings/sheets/ and the key.

- blog/figures/fig21_compare_<question>.png: for one question (first repeat), one row per setup, four stills
  (5%, 30%, 55% and 80% of the film).
- blog/figures/fig23_tools_boomerang.png: the plugin's boomerang film (repeat 1) above the three online tools' films
  (Fliki, Pictory, HeyGen; stills from eval/video/tools/<tool>/), at the same four moments.
- blog/figures/fig22_defects.png: one still per kind of defect the side-by-side judge named, boxed in red, and
  a plugin still before and after the bottom strip is cut.

  uv run --no-project --with pillow python -I scripts/picture_test_figures.py
"""
import csv, os
from PIL import Image, ImageDraw, ImageFont

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
R = os.path.join(REPO, "eval", "video", "ratings")
OUT = os.path.join(REPO, "blog", "figures")
F = "/System/Library/Fonts/Supplemental/Arial.ttf"
FB = "/System/Library/Fonts/Supplemental/Arial Bold.ttf"
ARMS = [("plugin", "Plugin"), ("long", "Long prompt"), ("short", "Short prompt")]
Q = {"H03": "boomerang", "H04": "spider", "H06": "traffic"}
TW, TH = 360, 640  # one still in a contact sheet
INK, SOFT, RED = (46, 44, 39), (107, 106, 99), (214, 40, 40)


def font(path, size):
    try:
        return ImageFont.truetype(path, size)
    except OSError:
        return ImageFont.load_default()


def tile(bid, k):
    """Still k (0-7) of a film's contact sheet: 4 across, 2 down."""
    sheet = Image.open(os.path.join(R, "sheets", f"{bid}.jpg")).convert("RGB")
    x, y = (k % 4) * TW, (k // 4) * TH
    return sheet.crop((x, y, x + TW, y + TH))


def compare(key):
    s = 0.75  # tiles at 270x480
    w, h, left, top = int(TW * s), int(TH * s), 190, 50
    for q, name in Q.items():
        img = Image.new("RGB", (left + 4 * (w + 8), top + 3 * (h + 12)), "white")
        d = ImageDraw.Draw(img)
        for c, pct in enumerate(["5%", "30%", "55%", "80%"]):
            d.text((left + c * (w + 8) + w // 2, top - 14), f"{pct} into the film", fill=SOFT, font=font(F, 20), anchor="ms")
        for r, (arm, label) in enumerate(ARMS):
            bid = next(k["blind_id"] for k in key if k["qid"] == q and k["arm"] == arm and k["run_id"].endswith("1"))
            y = top + r * (h + 12)
            d.text((12, y + h // 2), label, fill=INK, font=font(FB, 26), anchor="lm")
            for c, k in enumerate([0, 2, 4, 6]):
                img.paste(tile(bid, k).resize((w, h), Image.LANCZOS), (left + c * (w + 8), y))
        img.save(os.path.join(OUT, f"fig21_compare_{name}.png"), optimize=True)


def defects(key):
    bid = {k["run_id"]: k["blind_id"] for k in key}
    panels = [  # (film, still, red box in still coordinates or None, crop bottom, caption)
        (bid["h03-short-r2"], 1, (40, 30, 320, 125), False, "Short prompt: caption\ncut off mid-word\n(\"comes back t\")"),
        (bid["h03-long-r2"], 6, (220, 240, 360, 420), False, "Long prompt: the boomerang\npasses through the\nrabbit's head"),
        (bid["h03-plugin-r1"], 0, (2, 520, 358, 638), False, "Plugin: the dark strip\nunder the platforms'\ncaption area"),
        (bid["h03-plugin-r1"], 0, None, True, "The same still with the\nbottom 360 of 1,920 rows\ncut, as in the crop check"),
    ]
    gap, cap = 24, 110
    img = Image.new("RGB", (4 * TW + 3 * gap, TH + cap), "white")
    d = ImageDraw.Draw(img)
    for i, (b, k, box, crop, text) in enumerate(panels):
        t = tile(b, k)
        if crop:
            t = t.crop((0, 0, TW, 520))
        x = i * (TW + gap)
        img.paste(t, (x, 0))
        if box:
            ImageDraw.Draw(img).rectangle((x + box[0], box[1], x + box[2], box[3]), outline=RED, width=5)
        d.multiline_text((x + 4, TH + 12), text, fill=INK, font=font(F, 22), spacing=4)
    img.save(os.path.join(OUT, "fig22_defects.png"), optimize=True)


def tools(key):
    s = 0.75
    w, h, left, top = int(TW * s), int(TH * s), 190, 50
    rows = [("Plugin", None), ("HeyGen", "heygen"), ("Pictory", "pictory"), ("Fliki", "fliki")]
    img = Image.new("RGB", (left + 4 * (w + 8), top + len(rows) * (h + 12)), "white")
    d = ImageDraw.Draw(img)
    for c, pct in enumerate(["5%", "30%", "55%", "80%"]):
        d.text((left + c * (w + 8) + w // 2, top - 14), f"{pct} into the film", fill=SOFT, font=font(F, 20), anchor="ms")
    plug = next(k["blind_id"] for k in key if k["qid"] == "H03" and k["arm"] == "plugin" and k["run_id"].endswith("1"))
    for r, (label, tool) in enumerate(rows):
        y = top + r * (h + 12)
        d.text((12, y + h // 2), label, fill=INK, font=font(FB, 26), anchor="lm")
        for c, (k, pct) in enumerate(zip([0, 2, 4, 6], ["05", "30", "55", "80"])):
            t = tile(plug, k) if tool is None else Image.open(os.path.join(REPO, "eval", "video", "tools", tool, f"{tool}-{pct}.png")).convert("RGB")
            img.paste(t.resize((w, h), Image.LANCZOS), (left + c * (w + 8), y))
    img.save(os.path.join(OUT, "fig23_tools_boomerang.png"), optimize=True)


def main():
    key = list(csv.DictReader(open(os.path.join(R, "key.csv"))))
    compare(key)
    defects(key)
    tools(key)
    print("wrote fig21_compare_*.png, fig22_defects.png and fig23_tools_boomerang.png in", OUT)


if __name__ == "__main__":
    main()
