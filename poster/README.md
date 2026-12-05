# Poster (36 x 24 in, landscape)

The printed poster is [`poster.pdf`](poster.pdf): one page, 2592 x 1728 pt. Every number on it is read
from `data/` when the page is built, and [`SOURCES.md`](SOURCES.md) says where each one comes from.

| Path | What it is |
|---|---|
| `build.mjs` | builds the page from `data/`; writes `poster.html`, `poster.pdf` and `poster.png` |
| `make_insets.py`, `inset*` | the stretched depth inset |
| `fig-instagram.csv` | the five Reels' reach, saves and shares that the page reads (`scripts/insta_figure.py`) |
| `qr-*.png` | the QR codes (whyarcade.com, Instagram) |
| `process/` | the layer-by-layer pictures of one frame (`make_process.mjs`, which needs the private studio's toolkit; the layers are committed) |
| `gallery/` | stills of the films and Instagram covers (`extract_gallery.sh`, needs the private studio's rendered films; the stills are committed) |
| `frames/` | four stills from existing masters, with `frames/SOURCES.md` |
| `fonts/` | Jost, Instrument Sans, Geist Mono (SIL OFL, licence files included) |

## Rebuild

From the repository root, after `npm ci` in `pixel-studio/` (Playwright's Chromium:
`npx playwright install chromium` if missing):

```bash
node poster/build.mjs              # poster.html, .pdf, .png
node poster/build.mjs --html-only  # the page only, no browser
```
