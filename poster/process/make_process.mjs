#!/usr/bin/env node
// "Use the tool to explain the tool": still images of how one Showtime frame is made, drawn by the toolkit itself.
//
//   node poster/process/make_process.mjs            (from the repo root; single frames only, no video)
//
// Film: films/why-arcade/pistol-shrimp, frame at FRAME_T (beat b5, the bubble swelling in the jet's wake).
// Everything here calls the film's real code (film.js -> scenes -> kit/sdf.js render3d, kit/lit.js, kit/grade.js,
// kit/shortbrand.js via render/composite.mjs). To isolate a layer we switch parts of the real passes off with flags:
// a Node module-loader hook (below) rewrites a few lines of kit/sdf.js and the film's scenes/common.js IN MEMORY so that
// each pass checks globalThis.__PV before it runs. With every flag off, the code is the shipped code, and the script
// checks that the rebuilt frame is byte-identical to the compositor's own frame (see "verify" in captions.json).
// Nothing in the repo is modified.
import fs from "node:fs";
import path from "node:path";
import { register, createRequire } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";

// ---------- 1. the instrumentation hook (in-memory source patches, each must match exactly once) ----------
const PATCHES = {
  "/toolkits/pixel-space/kit/sdf.js": [
    // geometry and albedo views, taken straight from the shading pass's own buffers
    ["      it.material(h);\n      let r = h.r, g = h.g, b = h.b;\n",
     "      it.material(h);\n      let r = h.r, g = h.g, b = h.b;\n" +
     "      { const __m = globalThis.__PV && globalThis.__PV.mode;\n" +
     "        if (__m === 'depth') { const v = Math.max(0, Math.min(1, 1 - (Math.log(t) - Math.log(globalThis.__PV.dNear)) / (Math.log(globalThis.__PV.dFar) - Math.log(globalThis.__PV.dNear)))); const a = [0.07, 0.066, 0.063], z = [0.953, 0.941, 0.91]; COL[o3] = a[0] + (z[0] - a[0]) * v; COL[o3 + 1] = a[1] + (z[1] - a[1]) * v; COL[o3 + 2] = a[2] + (z[2] - a[2]) * v; OLM[i] = 0; continue; }\n" +
     "        if (__m === 'normal') { COL[o3] = nx * 0.5 + 0.5; COL[o3 + 1] = ny * 0.5 + 0.5; COL[o3 + 2] = nz * 0.5 + 0.5; OLM[i] = 0; continue; }\n" +
     "        if (__m === 'albedo') { COL[o3] = r; COL[o3 + 1] = g; COL[o3 + 2] = b; OLM[i] = 0; continue; } }\n"],
    ["      if (oi < 0) {\n        const c = sky(DX[i], DY[i], DZ[i], X, Y);\n",
     "      if (oi < 0) {\n        const __m = globalThis.__PV && globalThis.__PV.mode;\n        const c = __m === 'depth' ? [0.07, 0.066, 0.063] : __m === 'normal' ? [0.07, 0.066, 0.063] : sky(DX[i], DY[i], DZ[i], X, Y);\n"],
    ["        if (h.spec > 0) {", "        if (h.spec > 0 && !(globalThis.__PV && globalThis.__PV.noSpec)) {"],
    ["        if (rimF > 0.38 + ", "        if (!(globalThis.__PV && globalThis.__PV.noRim) && rimF > 0.38 + "],
    ["      r += h.er; g += h.eg; b += h.eb;\n      if (fog) {",
     "      if (!(globalThis.__PV && globalThis.__PV.noEmit)) { r += h.er; g += h.eg; b += h.eb; }\n      if (fog && !(globalThis.__PV && globalThis.__PV.noFog)) {"],
    ["      if (ol && OLM[i]) {", "      if (ol && OLM[i] && !(globalThis.__PV && globalThis.__PV.noOutline)) {"],
    ["  const th = 0.5 + (BIT(X, Y) - 0.5) * dw;", "  const th = 0.5 + (BIT(X, Y) - 0.5) * (globalThis.__PV && globalThis.__PV.noDither ? 0 : dw);"],
  ],
  "/films/why-arcade/pistol-shrimp/scenes/common.js": [
    // the 2D passes the film runs on the finished 3D picture
    ["  godRays(g.fb, { t, strength: rays,", "  if (!(globalThis.__PV && globalThis.__PV.post === false)) godRays(g.fb, { t, strength: rays,"],
    ["  if (flash && flash.k > 0.01 && flash.draw !== false) drawFlash(", "  if (!(globalThis.__PV && globalThis.__PV.post === false) && flash && flash.k > 0.01 && flash.draw !== false) drawFlash("],
    ["  bloom(g.fb, { threshold: 0.8, radius: 6, strength: bloomK });", "  if (!(globalThis.__PV && (globalThis.__PV.post === false || globalThis.__PV.noBloom))) bloom(g.fb, { threshold: 0.8, radius: 6, strength: bloomK });"],
    ["  vignette(g.fb, { amount: vig, color: \"#02252e\" });", "  if (!(globalThis.__PV && (globalThis.__PV.post === false || globalThis.__PV.noBloom))) vignette(g.fb, { amount: vig, color: \"#02252e\" });"],
    ["  if (ink) frameInk(g.fb);", "  if (ink && !(globalThis.__PV && (globalThis.__PV.post === false || globalThis.__PV.noBloom))) frameInk(g.fb);"],
  ],
};
const HOOKS = `
const PATCHES = ${JSON.stringify(PATCHES)};
export async function load(url, context, next) {
  const r = await next(url, context);
  for (const [suffix, list] of Object.entries(PATCHES)) {
    if (!url.endsWith(suffix)) continue;
    let src = typeof r.source === "string" ? r.source : Buffer.from(r.source).toString("utf8");
    for (const [a, b] of list) {
      const n = src.split(a).length - 1;
      if (n !== 1) throw new Error("process patch for " + suffix + " matched " + n + " times: " + a.slice(0, 60));
      src = src.replace(a, () => b);
    }
    return { ...r, source: src, shortCircuit: true };
  }
  return r;
}`;
register("data:text/javascript," + encodeURIComponent(HOOKS), import.meta.url);

// ---------- 2. setup ----------
const require = createRequire(import.meta.url);
const { createCanvas, GlobalFonts } = require("@napi-rs/canvas");
const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "../..");
const FILM = path.join(ROOT, "films/why-arcade/pistol-shrimp");
const OUT = HERE;
for (const d of ["layers", "pixels", "code", "time", "sdf"]) fs.mkdirSync(path.join(OUT, d), { recursive: true });
const K = (p) => pathToFileURL(path.join(ROOT, p)).href;
const { loadFilm } = await import(K("toolkits/pixel-space/render/load.mjs"));
const { makeCompositor } = await import(K("toolkits/pixel-space/render/composite.mjs"));
const { film, def } = await loadFilm(FILM);
const comp = await makeCompositor(film);
const short = (await import(pathToFileURL(path.join(FILM, "short.js")).href));
const FRAME_T = 31.0; // b5 + 2.22 s: the bubble at its swell, the shrimp watching behind it
const F = Math.round(FRAME_T * film.fps);
const W = film.W, H = film.H;
GlobalFonts.registerFromPath(path.join(ROOT, "poster/fonts/GeistMono.ttf"), "Geist Mono");

const save = (name, c) => { fs.writeFileSync(path.join(OUT, name), c.toBuffer("image/png")); console.log("wrote", name, `${c.width}x${c.height}`); };
const fbToCanvas = (fb) => { const c = createCanvas(fb.w, fb.h); const x = c.getContext("2d"); const img = x.createImageData(fb.w, fb.h); img.data.set(new Uint8Array(fb.data.buffer.slice(0))); x.putImageData(img, 0, 0); return c; };
const upscale = (src, k) => { const c = createCanvas(src.width * k, src.height * k); const x = c.getContext("2d"); x.imageSmoothingEnabled = false; x.drawImage(src, 0, 0, c.width, c.height); return c; };
const seqAt = (f) => { const t = f / film.fps; let i = 0; while (i + 1 < film.sequences.length && t >= film.sequences[i + 1].start) i++; return film.sequences[i]; };

/** The film's own sequence render at frame f under flags pv (pre-grade unless grade = true). */
function logical(f, pv = null, { grade = false } = {}) {
  globalThis.__PV = pv;
  const fb = film.newFramebuffer();
  if (film.sequencesAt(f).length !== 1) throw new Error(`frame ${f} sits in a transition; pick another`);
  seqAt(f).render(fb, f / film.fps);
  if (grade && def.post) def.post(fb, f / film.fps, f);
  globalThis.__PV = null;
  return fb;
}
const captions = { film: "films/why-arcade/pistol-shrimp", frame: { t: FRAME_T, index: F, fps: film.fps, beat: "b5", sequence: seqAt(F).id }, files: {} };
const cap = (file, o) => { captions.files[file] = o; };

// ---------- 3. layers: the same frame built up pass by pass ----------
const BASE = { post: false, dNear: 5, dFar: 70 };
const STAGES = [
  ["01-depth", { ...BASE, mode: "depth" }, "Distance along each pixel's view ray to the first surface (sphere-traced signed distance fields, kit/sdf.js render3d, plus the analytic sand plane and sphere sets); near = light, far = dark, sky = ink. Colour ramp chosen for the image, log scale 5-70 scene units."],
  ["02-normals", { ...BASE, mode: "normal" }, "Surface normal per pixel (x,y,z mapped to r,g,b), from the tetrahedron gradient of each SDF in render3d. Sky = ink."],
  ["03-albedo", { ...BASE, mode: "albedo" }, "Material colour only: each object's material(h) function (procedural noise textures on shrimp, coral, rocks, sand) with no light. Sky is the film's underwater sky gradient."],
  ["04-key-light", { ...BASE, noSpec: true, noRim: true, noEmit: true, noFog: true, noOutline: true }, "Key light and sky/ground ambient, quantised to 3 cel bands with Bayer-dithered seams, with soft SDF shadows and ambient occlusion (render3d shadePass). No specular, rim, emission, fog or outline yet."],
  ["05-rim-specular", { ...BASE, noEmit: true, noFog: true, noOutline: true }, "Adds the specular highlight (half-vector, Bayer-thresholded spot) and the rim light (a thin lit edge from behind, also Bayer-thresholded)."],
  ["06-emission-fog", { ...BASE, noOutline: true }, "Adds emitted light (the caustic net of sunlight on the sand, the glow inside the bubble) and the stepped, dithered water fog by distance. This is the full shading pass."],
  ["07-outline", { ...BASE }, "Adds the ink outline (depth-jump and crease edges darkened and tinted). This is render3d's finished output (64 levels per channel)."],
  ["08-post-2d", { dNear: 5, dFar: 70, noBloom: true }, "Adds the film's 2D passes drawn on the logical canvas after the 3D render: god rays (kit/sdf-underwater.js). No bloom, vignette or frame ink yet."],
  ["09-bloom-vignette", null, "Adds bloom (kit/lit.js), vignette (kit/lit.js) and the film's top/bottom ink darkening (scenes/common.js frameInk). This is the sequence's finished logical picture, before the house grade."],
];
const stack = [];
for (const [name, pv, how] of STAGES) {
  const fb = logical(F, pv);
  const c = upscale(fbToCanvas(fb), 5);
  save(`layers/${name}.png`, c); stack.push(c);
  cap(`layers/${name}.png`, { layer: name.slice(3), how, logical: "360x640", saved_at: "x5 nearest neighbour (1800x3200)" });
}
const graded = logical(F, null, { grade: true });
save("layers/10-house-grade.png", upscale(fbToCanvas(graded), 5));
cap("layers/10-house-grade.png", { layer: "house-grade", how: `kit/grade.js makeGrade with the film's short.grade (${JSON.stringify(short.default.grade)}): warm ink shadows, paper highlights, saturation cap, one dominant hue. Exactly the 360x640 picture the renderer upscales.`, logical: "360x640", saved_at: "x5 nearest neighbour (1800x3200)" });
const final = comp.canvas(F);
const finalCopy = createCanvas(final.width, final.height); finalCopy.getContext("2d").drawImage(final, 0, 0);
save("layers/11-composite-1080x1920.png", finalCopy);
cap("layers/11-composite-1080x1920.png", { layer: "composite", how: "render/composite.mjs: the graded picture upscaled x3 nearest neighbour to 1080x1920, then kit/shortbrand.js draws the crisp vector type (Instrument Sans plate, Geist Mono live number), the ? mark with its vermilion square and the film's vector art layer (scenes/art.js) at output resolution with @napi-rs/canvas. Same function the renderer calls per frame.", saved_at: "1080x1920 native" });

// verify: the rebuilt graded picture equals the compositor's own logical picture for this frame
const ref = comp.picture(F).getContext("2d").getImageData(0, 0, W, H).data;
const mine = new Uint8Array(graded.data.buffer);
let diff = 0; for (let i = 0; i < ref.length; i++) if (ref[i] !== mine[i]) diff++;
captions.verify = { rebuilt_equals_renderer: diff === 0, differing_bytes: diff, note: "layers/10 (flags off, film's sequence render + film's grade) compared byte for byte with render/composite.mjs picture(f)" };
console.log("verify: differing bytes =", diff);

// exploded strip of all layers (for a quick look; the poster places the single files)
{
  const tiles = [...stack.map((c) => c), upscale(fbToCanvas(graded), 5)];
  const tw = 600, th = 1067, gap = 24;
  const s = createCanvas(tiles.length * tw + (tiles.length - 1) * gap + 2 * gap, th + 2 * gap), x = s.getContext("2d");
  x.fillStyle = "#121110"; x.fillRect(0, 0, s.width, s.height); x.imageSmoothingEnabled = false;
  tiles.forEach((c, i) => x.drawImage(c, gap + i * (tw + gap), gap, tw, th));
  save("layers/strip.png", s);
}

// ---------- 4. dither: the same frame with the Bayer seams switched off (hard cel bands) vs on ----------
{
  // shown at the key-light stage (layers/04), where the stepped light bands are the only thing on the surfaces
  const KEY = { ...BASE, noSpec: true, noRim: true, noEmit: true, noFog: true, noOutline: true };
  const off = logical(F, { ...KEY, noDither: true }), on = logical(F, KEY);
  const crop = CROP_DITHER();
  for (const [name, fb] of [["dither-off", off], ["dither-on", on]]) {
    const c = fbToCanvas(fb); const z = createCanvas(crop.w * 24, crop.h * 24); const x = z.getContext("2d");
    x.imageSmoothingEnabled = false; x.drawImage(c, crop.x, crop.y, crop.w, crop.h, 0, 0, z.width, z.height);
    save(`pixels/${name}.png`, z);
  }
  cap("pixels/dither-off.png", { how: "Key-light stage of the same frame (as layers/04, before grade) with the Bayer 8x8 threshold removed from render3d's stepped light bands: hard cel edges.", crop_logical: crop, scale: 24 });
  cap("pixels/dither-on.png", { how: "Key-light stage as shipped (layers/04, same crop): the band seams use the Bayer 8x8 ordered-dither threshold.", crop_logical: crop, scale: 24 });
}
function CROP_DITHER() { return { x: 120, y: 200, w: 64, h: 64 }; }

// ---------- 5. pixels: logical canvas, a zoomed grid inset, and the final composite ----------
{
  const INSET = { x: 73, y: 211, w: 40, h: 40 }; // the shrimp's eye, ink outline and striped carapace
  const pic = fbToCanvas(graded);
  const big = upscale(pic, 5);
  const bx = big.getContext("2d"); bx.strokeStyle = "#ff4a1c"; bx.lineWidth = 8; bx.strokeRect(INSET.x * 5, INSET.y * 5, INSET.w * 5, INSET.h * 5);
  save("pixels/logical-360x640-x5.png", big);
  const s = 40, z = createCanvas(INSET.w * s, INSET.h * s), x = z.getContext("2d");
  x.imageSmoothingEnabled = false; x.drawImage(pic, INSET.x, INSET.y, INSET.w, INSET.h, 0, 0, z.width, z.height);
  x.strokeStyle = "rgba(18,17,16,0.55)"; x.lineWidth = 2;
  for (let i = 0; i <= INSET.w; i++) { x.beginPath(); x.moveTo(i * s, 0); x.lineTo(i * s, z.height); x.stroke(); }
  for (let j = 0; j <= INSET.h; j++) { x.beginPath(); x.moveTo(0, j * s); x.lineTo(z.width, j * s); x.stroke(); }
  save("pixels/inset-40x40-grid.png", z);
  save("pixels/composite-1080x1920.png", finalCopy);
  // side-by-side panel: logical (nearest) | inset | composite, all 3200 px tall
  const Hh = 3200, gap = 60, insetSide = 1600;
  const p = createCanvas(1800 + gap + insetSide + gap + 1800, Hh), px = p.getContext("2d");
  px.fillStyle = "#121110"; px.fillRect(0, 0, p.width, p.height);
  px.imageSmoothingEnabled = false; px.drawImage(big, 0, 0);
  px.drawImage(z, 1800 + gap, (Hh - insetSide) / 2, insetSide, insetSide);
  px.imageSmoothingEnabled = true; px.imageSmoothingQuality = "high"; px.drawImage(finalCopy, 1800 + gap + insetSide + gap, 0, 1800, 3200);
  save("pixels/panel.png", p);
  cap("pixels/logical-360x640-x5.png", { how: "The graded 360x640 logical frame, every logical pixel drawn as a 5x5 block (nearest neighbour). The vermilion box marks the inset.", inset_logical: INSET });
  cap("pixels/inset-40x40-grid.png", { how: "40x40 logical pixels from the box, each drawn 40x40 with a grid line between pixels: 1,600 countable pixels.", inset_logical: INSET });
  cap("pixels/composite-1080x1920.png", { how: "The finished output frame (x3 upscale + vector type, number, mark and art layer), as written to the video." });
  cap("pixels/panel.png", { how: "logical-360x640-x5 | inset-40x40-grid | composite (composite smoothly scaled from 1080x1920 to 1800x3200 for layout only)." });
}

// ---------- 6. code -> pixels ----------
{
  const b5 = short.BEATS.find((b) => b.id === "b5");
  const sceneSrc = fs.readFileSync(path.join(FILM, "scenes/s05-bubble.js"), "utf8").split("\n");
  const drawFrom = sceneSrc.findIndex((l) => l.startsWith("function draw(g, t)"));
  const drawLines = sceneSrc.slice(drawFrom, drawFrom + 6).map((l) => (l.length > 150 ? l.slice(0, 147) + "..." : l));
  const beatLines = [
    `{ id: "b5", beats: ${b5.beats}, plate: ${JSON.stringify(b5.plate)},`,
    `  say: ${JSON.stringify(b5.say)} }`,
  ];
  const excerpt = [
    "// films/why-arcade/pistol-shrimp/short.js  (the beat: music beats, on-screen word, Annika's line)",
    ...beatLines,
    "",
    `// films/why-arcade/pistol-shrimp/scenes/s05-bubble.js  (lines ${drawFrom + 1}-${drawFrom + 6}, long lines cut with ...)`,
    ...drawLines,
  ].join("\n");
  fs.writeFileSync(path.join(OUT, "code/excerpt.txt"), excerpt + "\n");
  // a short excerpt for print: the beat and the call that draws this frame
  const shortEx = [
    "// short.js",
    `{ id: "b5", plate: ["bubble"],`,
    `  say: "The bubble swells, then the sea crushes it." }`,
    "",
    "// scenes/s05-bubble.js",
    "reefShot(g, t, {",
    "  camera: swellCam(t),",
    "  objects: [shrimp(slowPose(t)), ...fx.objects],",
    "  spheres: fx.spheres, rays: 0.2 });",
  ].join("\n");
  fs.writeFileSync(path.join(OUT, "code/excerpt-short.txt"), shortEx + "\n");
  save("code/frame.png", finalCopy);
  // optional typeset panel (Geist Mono) with the frame
  const lines = shortEx.split("\n"), padL = 110;
  const panel = createCanvas(1800 + 1800, 3200), x = panel.getContext("2d");
  x.fillStyle = "#121110"; x.fillRect(0, 0, panel.width, panel.height);
  x.font = `100px "Geist Mono"`;
  const widest = Math.max(...lines.map((l) => x.measureText(l).width));
  const fs_ = Math.floor(100 * (1800 - 2 * padL) / widest), lh = Math.round(fs_ * 1.45);
  x.font = `${fs_}px "Geist Mono"`; x.textBaseline = "top";
  const y0 = (3200 - lines.length * lh) / 2;
  lines.forEach((l, i) => { x.fillStyle = l.startsWith("//") ? "#8f8a80" : "#F3F0E8"; x.fillText(l, padL, y0 + i * lh); });
  x.imageSmoothingEnabled = true; x.imageSmoothingQuality = "high"; x.drawImage(finalCopy, 1800, 0, 1800, 3200);
  save("code/panel.png", panel);
  cap("code/frame.png", { how: `Composite at t = ${FRAME_T} s (beat b5); the frame the excerpt draws.` });
  cap("code/excerpt.txt", { how: "Verbatim: the b5 beat from short.js (plate and say; scene note omitted) and the draw function of scenes/s05-bubble.js (long lines truncated with ...)." });
  cap("code/excerpt-short.txt", { how: "Shortened for print: the b5 beat with the first sentence of its say line, and the reefShot call from s05-bubble.js with the near/flash options left out. At this time (before CUT5A = 3.0 s into b5) the camera is swellCam." });
  cap("code/panel.png", { how: "excerpt-short.txt typeset in Geist Mono beside the frame (optional; the poster may typeset excerpt-short.txt itself)." });
}

// ---------- 7. time: one frame per beat ----------
{
  const PICK = [["b1", 0.3], ["b2", 9.0], ["b3", 16.0], ["b4", 24.0], ["b5", 31.0], ["b6", 44.0], ["b7", 47.0], ["b9", 62.0]];
  const beats = film.timing.json?.beats || JSON.parse(fs.readFileSync(path.join(FILM, "audio/timing.json"), "utf8")).beats;
  const frames = [];
  const tiles = [];
  for (const [id, t] of PICK) {
    const f = Math.round(t * film.fps);
    const c = comp.canvas(f); const cc = createCanvas(c.width, c.height); cc.getContext("2d").drawImage(c, 0, 0);
    const file = `time/${String(frames.length + 1).padStart(2, "0")}-${id}-t${t.toFixed(1)}.png`;
    save(file, cc); tiles.push(cc);
    const b = short.BEATS.find((x) => x.id === id);
    frames.push({ file, beat: id, t, frame: f, beat_start: beats[id], plate: b.plate.join(" ").replace(/\*/g, ""), say: b.say || null });
  }
  fs.writeFileSync(path.join(OUT, "time/frames.json"), JSON.stringify({ film: "films/why-arcade/pistol-shrimp", duration_s: +film.duration.toFixed(3), fps: film.fps, bpm: short.default.bpm, frames }, null, 1) + "\n");
  const tw = 540, th = 960, gap = 20;
  const s = createCanvas(tiles.length * tw + (tiles.length + 1) * gap, th + 2 * gap), x = s.getContext("2d");
  x.fillStyle = "#121110"; x.fillRect(0, 0, s.width, s.height); x.imageSmoothingEnabled = true; x.imageSmoothingQuality = "high";
  tiles.forEach((c, i) => x.drawImage(c, gap + i * (tw + gap), gap, tw, th));
  save("time/strip.png", s);
  cap("time/strip.png", { how: "The eight composites of time/frames.json side by side, each scaled from 1080x1920 to 540x960." });
}

// ---------- 8. one SDF, as a distance field and lit ----------
{
  const { render3d } = await import(K("toolkits/pixel-space/kit/sdf.js"));
  const { Framebuffer } = await import(K("toolkits/pixel-space/runtime/framebuffer.js"));
  const common = await import(pathToFileURL(path.join(FILM, "scenes/common.js")).href);
  const { slowPose } = await import(pathToFileURL(path.join(FILM, "scenes/slow.js")).href);
  const pose = { ...slowPose(FRAME_T), yaw: 0 }; // the hero frame's pose, turned to face +z so we can look at it side-on
  const obj = common.shrimp(pose);
  const s = obj.s || 1, o = obj.o;
  const BG = [0.07, 0.066, 0.063];
  const D = 60; // camera distance: far, with a narrow lens, so the view is close to orthographic and the slice lines up
  // a camera at +x looking toward -x, framing world window [zc +- hw] x [yc +- hh] (screen right = world -z)
  const camFor = (zc, yc, hh) => ({ pos: [o[0] + D, yc, zc], target: [o[0], yc, zc], fov: 2 * Math.atan(hh / D) * 180 / Math.PI });
  // pass 1: wide, to find the silhouette's box
  const [bx, by, bz, br] = obj.bound;
  let zc = o[2] + bz * s, yc = o[1] + by * s, hh = br * s * 1.1;
  const probe = new Framebuffer(400, 400);
  render3d(probe, { camera: camFor(zc, yc, hh), light: common.LIGHT, sky: () => BG, objects: [obj], outline: false, levels: 255 });
  const bg = probe.data[0];
  let x0 = 1e9, x1 = -1, y0 = 1e9, y1 = -1;
  for (let Y = 0; Y < 400; Y++) for (let X = 0; X < 400; X++) if (probe.data[Y * 400 + X] !== bg) { x0 = Math.min(x0, X); x1 = Math.max(x1, X); y0 = Math.min(y0, Y); y1 = Math.max(y1, Y); }
  const px2w = (2 * hh) / 400;
  const zc2 = zc - ((x0 + x1) / 2 - 200) * px2w, yc2 = yc - ((y0 + y1) / 2 - 200) * px2w;
  const spanW = (x1 - x0) * px2w, spanH = (y1 - y0) * px2w;
  const RW = 640, RH = 360; // 16:9 study, shown x5 (3200x1800)
  const hh2 = Math.max(spanH / 2, (spanW / 2) * RH / RW) * 1.12;
  const camera = camFor(zc2, yc2, hh2);
  const hw2 = hh2 * RW / RH;
  const fbL = new Framebuffer(RW, RH);
  render3d(fbL, { camera, light: common.LIGHT, sky: () => BG, objects: [common.lit(obj, FRAME_T)], outline: common.OUTLINE });
  // the distance field, seen along the camera's rays: for each pixel a ray parallel to the view axis (-x) is sphere-traced
  // through the same map(x, y, z); outside the silhouette we keep the closest the ray came to the surface (the minimum of
  // the SDF along it), inside we keep the hit depth.
  const fbD = new Framebuffer(RW, RH);
  const ink = [18, 17, 16], warm = [255, 106, 60], teal = [46, 168, 176], paper = [243, 240, 232];
  const xs = o[0] + (bx + br) * s + 0.5, xe = o[0] + (bx - br) * s - 0.5;
  let hitMin = 1e9, hitMax = -1e9; const HIT = new Float32Array(RW * RH).fill(NaN), MIN = new Float32Array(RW * RH);
  for (let Y = 0; Y < RH; Y++) for (let X = 0; X < RW; X++) {
    const wz = zc2 - ((X + 0.5) / RW * 2 - 1) * hw2, wy = yc2 + (1 - (Y + 0.5) / RH * 2) * hh2;
    let x = xs, m = 1e9, hit = NaN;
    for (let k = 0; k < 400 && x > xe; k++) {
      const d = obj.map((x - o[0]) / s, (wy - o[1]) / s, (wz - o[2]) / s) * s;
      if (d < m) m = d;
      if (d < 0.004) { hit = xs - x; break; }
      x -= Math.max(d * 0.9, 0.01);
    }
    MIN[Y * RW + X] = m; HIT[Y * RW + X] = hit;
    if (hit === hit) { hitMin = Math.min(hitMin, hit); hitMax = Math.max(hitMax, hit); }
  }
  for (let i = 0; i < RW * RH; i++) {
    let c;
    const hit = HIT[i], d = MIN[i];
    if (hit === hit) {
      const u = (hit - hitMin) / Math.max(1e-6, hitMax - hitMin); // 0 = nearest
      const band = Math.floor(u * 8) % 2 ? 0.82 : 1;
      c = [0, 1, 2].map((k) => (ink[k] + (warm[k] - ink[k]) * (1 - 0.55 * u)) * band);
    } else if (d < 0.03) c = paper;
    else {
      const fade = Math.exp(-d * 0.9);
      const band = Math.cos(d * 2 * Math.PI / 0.2) > 0 ? 1 : 0.6;
      c = [0, 1, 2].map((k) => ink[k] + (teal[k] - ink[k]) * band * fade);
    }
    fbD.data[i] = ((255 << 24) | (Math.round(c[2]) << 16) | (Math.round(c[1]) << 8) | Math.round(c[0])) >>> 0;
  }
  save("sdf/shrimp-lit.png", upscale(fbToCanvas(fbL), 5));
  save("sdf/shrimp-distance-field.png", upscale(fbToCanvas(fbD), 5));
  cap("sdf/shrimp-lit.png", { how: `The film's shrimp SDF (scenes/shrimp.js, the hero frame's pose turned side-on) rendered alone by kit/sdf.js render3d with the film's LIGHT, lit() material wrapper and OUTLINE on a flat ink background; ${RW}x${RH} logical, x5. Near-orthographic camera (distance ${D}, narrow lens).` });
  cap("sdf/shrimp-distance-field.png", { how: "The same shrimp map(x, y, z), sphere-traced along parallel rays on the lit view's axis, in the same frame. Outside the silhouette: the closest each ray came to the surface (minimum signed distance along the ray), drawn as teal contour steps every 0.2 scene units (about 2 mm at the film's 1 unit = 1 cm scale) that fade to ink with distance. Paper line: rays that passed within 0.03 units. Warm: rays that hit, banded by hit depth (8 bands, nearer = brighter). This is the quantity the renderer's sphere tracer steps by. The straight vertical seam is real: the film's map() only evaluates the abdomen and tail where z < 0.6 in body coordinates, because a sphere tracer only needs distances that are exact near the surface and never too large. Colours chosen for the image." });
}

fs.writeFileSync(path.join(OUT, "captions.json"), JSON.stringify(captions, null, 1) + "\n");
console.log("wrote captions.json");
