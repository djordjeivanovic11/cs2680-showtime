# Depth inset for the poster's frame figure, with its contrast stretched for display.
#   uv run --no-project --with pillow python -I poster/make_insets.py
# Reads process/layers/01-depth.png (x5 nearest neighbour of the 360x640 depth layer), crops the poster's inset
# region (REGION, logical pixels; build.mjs uses the same numbers) and maps its grey range linearly onto 0-255.
# The region's raw grey values span only 139-207, so the unstretched crop reads as a flat grey square.
# Every other inset on the poster is the layer PNG itself, untouched.
import json
from pathlib import Path
from PIL import Image

HERE = Path(__file__).resolve().parent
REGION = json.loads((HERE / "inset.json").read_text())          # {"x":..,"y":..,"w":..,"h":..}
x, y, w, h = REGION["x"], REGION["y"], REGION["w"], REGION["h"]
src = Image.open(HERE / "process" / "layers" / "01-depth.png").convert("L")
crop = src.crop((x * 5, y * 5, (x + w) * 5, (y + h) * 5))
lo, hi = crop.getextrema()
out = crop.point(lambda v: round((v - lo) * 255 / (hi - lo)))
out.save(HERE / "inset-depth-stretched.png")
print(f"region {REGION}, raw grey {lo}-{hi} stretched to 0-255 -> inset-depth-stretched.png")
