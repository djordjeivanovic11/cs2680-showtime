# deck.js format

A deck is one folder with a `deck.js` that default-exports an object. Build it with
`node <plugin>/skills/pixel-deck/scripts/deck.mjs <folder>`.

```js
export default {
  slug: "virtual-memory",          // output name: out/<slug>.pptx (default: folder name)
  title: "virtual memory",         // PPTX metadata
  author: "",
  look: { hue: "#3fb6a8", hueDeep: "#12504b", accent: "#ff8a3d" },   // overrides of the colour roles
  fonts: { head: "Jost", body: "Instrument Sans", mono: "Geist Mono" }, // optional
  pageNumbers: true,
  slides: [ /* slide objects, below */ ],
};
```

## Colour roles (`look`)

| Role | Default | Use |
|---|---|---|
| `ink` | `#17130f` | backdrop and shadows (warm, never purple) |
| `ink2` | `#241c16` | a second dark |
| `paper` | `#f2e9d8` | text, highlights |
| `muted` | `#9c9081` | secondary labels, page numbers |
| `hue` | `#3fb6a8` | the deck's one dominant colour (kickers, the main object) |
| `hueDeep` | `#145a55` | the hue in shadow (backdrop glow, floors) |
| `accent` | `#ff6a3d` | the one thing that matters on a slide |
| `warn` | `#f0c24b` | a second highlight, sparingly |

Labels take a role name (`"accent"`, `"muted"`) or a `"#hex"`.

## Slide

```js
{
  layout: "split",                  // "title" | "split" | "full" | "text"
  kicker: "step 2",                 // small mono line above the title (title, split, text)
  title: "the page table maps each page to a frame",  // a claim, lowercase
  body: ["line", "line"],           // 2-4 short lines; bullets unless bullets: false
  bullets: true,
  labels: [                         // vector text on the picture, logical px (480 x 270)
    { x: 41, y: 60, text: "vpn", align: "center", mono: true, size: 12, color: "accent" },
  ],
  notes: "Full explanation for later reading.",
  sources: ["Intel SDM Vol. 3A, ch. 4"],   // appended to the notes
  art(g, ctx) { /* draw the picture */ },
  // optional: backdrop: false, bloom: false, vignette: false, seed: 3,
  //           sizes: { title: 24, body: 15 }, titleBox: [x, y, w, h], bodyBox: [x, y, w, h]
}
```

### Layouts (logical px on 480 x 270; 1 px = 1/36 in on the slide)

| Layout | Picture area (`ctx.area`) | Text |
|---|---|---|
| `title` | whole canvas; keep the lower left calm | kicker, big title on the bottom of [28, 150, 280, 60], subtitle body below |
| `split` | left 292 px | right column from x 304: kicker, title (26 pt), body (16 pt) right under the title |
| `full` | whole canvas below y 46 | one-line title at the top (24 pt); everything else is labels |
| `text` | whole canvas, kept quiet | kicker, title, up to ~6 body lines (recaps, check-yourself) |

The body box follows the title's real height. The builder warns when any text overflows its box.

### `art(g, ctx)`

`g` is a `Surface` over the slide's framebuffer: `g.rect`, `g.line`, `g.ellipse`, `g.ring`, `g.poly`,
`g.frame`, `g.px`, `g.dither`, `g.translate`, `g.clip`, `g.opacity`, with colours as `"#hex"`.

`ctx` holds `W`, `H`, `look`, `area` ({x, y, w, h}), `textAreas`, `layout`, `index`, `slide`, `deck`,
`seed`, `rng()` (seeded), `hash(...)`, `lit` (the kit's light module: `glow`, `orb`, `block`,
`gradient`, `radial`, `tint`, `ramp`, `bloom`, ...), and `art` (the diagram pieces in
`scripts/art.js`). Anything else from the kit can be imported at the top of deck.js with a path to
`<plugin>/toolkits/pixel-space/kit/...`.

The builder draws `art.backdrop` first (unless `backdrop: false`), then your art, then bloom and a
vignette.

## Output

```
out/<slug>.pptx          the deck: picture per slide + native text boxes + notes
out/art/slide-NN.png     each picture alone (1920 x 1080)
out/preview/slide-NN.png picture + text as the slide should look
out/preview/contact.png  all slides on one sheet
```

Flags: `--only 3,5` (redraw those slides; the PPTX still has all), `--no-preview`, `--no-pptx`.
