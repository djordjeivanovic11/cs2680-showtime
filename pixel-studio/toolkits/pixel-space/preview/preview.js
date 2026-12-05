// Browser preview: scrub, play (with narration/mix audio when present), jump
// to beats, grid overlay. Frames come from the same runtime the renderer
// uses, at frame f = floor(t * fps), so preview and render pixels match.
// The real-time clock below only chooses which frame to show; frames
// themselves never read the clock.

import { compileFilm } from "../runtime/film.js";
import "../kit/fonts/index.js";

const q = new URLSearchParams(location.search);
const filmPath = (q.get("film") || "films/tests/night-street-spike").replace(/\/$/, "");
const $ = (id) => document.getElementById(id);

async function exists(url) {
  try {
    const r = await fetch(url, { method: "HEAD" });
    return r.ok;
  } catch {
    return false;
  }
}

async function boot() {
  const def = (await import(`/${filmPath}/film.js`)).default;
  // ?timing=<repo path> selects a non-production timing (draft-timing.mjs);
  // its audio would not match, so the preview stays silent.
  const timingPath = q.get("timing");
  const timing = await (await fetch(timingPath ? `/${timingPath.replace(/^\//, "")}` : `/${filmPath}/audio/timing.json`)).json();
  const film = compileFilm(def, timing);
  const fb = film.newFramebuffer();
  const view = $("view");
  const overlay = $("overlay");
  view.width = film.W;
  view.height = film.H;
  const ctx = view.getContext("2d");
  const img = new ImageData(new Uint8ClampedArray(fb.data.buffer), film.W, film.H);

  let audio = null;
  for (const name of timingPath ? [] : ["mix.wav", "narration.wav", "narration.mp3"]) {
    if (await exists(`/${filmPath}/audio/${name}`)) {
      audio = new Audio(`/${filmPath}/audio/${name}`);
      audio.preload = "auto";
      break;
    }
  }

  let frame = Number(q.get("f") || 0);
  let playing = false;
  let grid = false;
  let clockStart = 0;
  let frameStart = 0;
  const beats = Object.entries(film.timing.beats).sort((a, b) => a[1] - b[1]);

  function fit() {
    const k = Math.max(1, Math.floor(Math.min((innerWidth - 24) / film.W, ($("stage").clientHeight - 16) / film.H)));
    for (const c of [view, overlay]) {
      c.style.width = `${film.W * k}px`;
      c.style.height = `${film.H * k}px`;
    }
    overlay.width = film.W * k;
    overlay.height = film.H * k;
    drawOverlay(k);
  }

  function drawOverlay(k = overlay.width / film.W) {
    const o = overlay.getContext("2d");
    o.clearRect(0, 0, overlay.width, overlay.height);
    if (!grid) return;
    o.strokeStyle = "rgba(255,212,71,0.18)";
    o.lineWidth = 1;
    for (let x = 0; x <= film.W; x += 16) {
      o.beginPath();
      o.moveTo(x * k + 0.5, 0);
      o.lineTo(x * k + 0.5, overlay.height);
      o.stroke();
    }
    for (let y = 0; y <= film.H; y += 16) {
      o.beginPath();
      o.moveTo(0, y * k + 0.5);
      o.lineTo(overlay.width, y * k + 0.5);
      o.stroke();
    }
    // Title-safe area (5%) and the 8 px text margin.
    o.strokeStyle = "rgba(79,214,232,0.6)";
    o.strokeRect(film.W * 0.05 * k, film.H * 0.05 * k, film.W * 0.9 * k, film.H * 0.9 * k);
    o.strokeStyle = "rgba(255,90,95,0.5)";
    o.strokeRect(8 * k, 8 * k, (film.W - 16) * k, (film.H - 16) * k);
  }

  function beatAt(t) {
    let cur = "";
    for (const [id, bt] of beats) if (bt <= t + 1e-9) cur = id;
    return cur;
  }

  function show(f) {
    frame = Math.max(0, Math.min(film.frameCount - 1, f));
    film.renderFrame(fb, frame);
    ctx.putImageData(img, 0, 0);
    const t = frame / film.fps;
    const b = beatAt(t);
    $("scrub").value = frame;
    $("status").textContent = `${t.toFixed(3)}s / ${film.duration.toFixed(2)}s · frame ${frame} · ${b || "-"} · ${film.sequencesAt(frame).join(" > ")}${audio ? "" : " · no audio"}${timing.draft ? " · DRAFT ESTIMATED timing" : film.timing.synthetic ? " · synthetic timing" : ""}`;
    for (const el of document.querySelectorAll("button.beat")) el.classList.toggle("on", el.dataset.id === b);
  }

  function seek(f) {
    show(f);
    if (audio) audio.currentTime = frame / film.fps;
    clockStart = performance.now();
    frameStart = frame;
  }

  function tick() {
    if (!playing) return;
    const t = audio ? audio.currentTime : frameStart / film.fps + (performance.now() - clockStart) / 1000;
    const f = Math.floor(t * film.fps + 1e-6);
    if (f >= film.frameCount) {
      setPlaying(false);
      show(film.frameCount - 1);
      return;
    }
    if (f !== frame) show(f);
    requestAnimationFrame(tick);
  }

  function setPlaying(on) {
    playing = on;
    $("play").textContent = on ? "pause" : "play";
    if (on) {
      if (frame >= film.frameCount - 1) show(0);
      clockStart = performance.now();
      frameStart = frame;
      if (audio) {
        audio.currentTime = frame / film.fps;
        audio.play();
      }
      requestAnimationFrame(tick);
    } else if (audio) audio.pause();
  }

  $("scrub").max = film.frameCount - 1;
  $("scrub").addEventListener("input", (e) => seek(Number(e.target.value)));
  $("play").addEventListener("click", () => setPlaying(!playing));
  for (const [id, bt] of beats) {
    const b = document.createElement("button");
    b.className = "beat";
    b.dataset.id = id;
    b.textContent = id;
    b.title = `${bt.toFixed(2)}s`;
    b.addEventListener("click", () => seek(Math.ceil(bt * film.fps - 1e-9)));
    $("beats").appendChild(b);
  }
  addEventListener("keydown", (e) => {
    if (e.key === " ") {
      e.preventDefault();
      setPlaying(!playing);
    } else if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
      e.preventDefault();
      const dir = e.key === "ArrowRight" ? 1 : -1;
      if (e.shiftKey) {
        const t = frame / film.fps;
        const list = dir > 0 ? beats.filter(([, bt]) => bt > t + 1e-6) : beats.filter(([, bt]) => bt < t - 1e-6).reverse();
        if (list.length) seek(Math.ceil(list[0][1] * film.fps - 1e-9));
      } else seek(frame + dir);
    } else if (e.key === "g" || e.key === "G") {
      grid = !grid;
      drawOverlay();
    } else if ((e.key === "m" || e.key === "M") && audio) {
      audio.muted = !audio.muted;
    } else if (e.key === "Home") seek(0);
    else if (e.key === "End") seek(film.frameCount - 1);
  });
  addEventListener("resize", fit);
  fit();
  show(frame);

  // Hooks for tools (determinism and parity checks, benchmarks).
  window.__pf = {
    film,
    frameCount: film.frameCount,
    async hashFrame(f) {
      film.renderFrame(fb, f);
      const d = await crypto.subtle.digest("SHA-256", fb.bytes());
      return [...new Uint8Array(d)].map((x) => x.toString(16).padStart(2, "0")).join("");
    },
    timeFrames(f0, n) {
      const t0 = performance.now();
      for (let i = 0; i < n; i++) film.renderFrame(fb, (f0 + i) % film.frameCount);
      return performance.now() - t0;
    },
    show,
  };
  document.body.dataset.ready = "1";
}

boot().catch((e) => {
  $("err").textContent = String(e.stack || e);
  document.body.dataset.ready = "error";
});
