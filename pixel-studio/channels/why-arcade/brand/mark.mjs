// The Why Arcade mark: a question mark drawn as one round-capped stroke, whose dot is one
// vermilion square. Pure vector, deterministic. Geometry from the brand strategist's "Asker" sketch, without the face.
// Units of R (the ring's centreline radius); origin = ring centre, y down.

export const INK = "#121110", PAPER = "#F3F0E8", VERMILION = "#FF4A1C";
export const STROKE = 0.52;
const D2R = Math.PI / 180;

function qPath(x) {
  x.beginPath();
  x.arc(0, 0, 1, 196 * D2R, 28 * D2R + 2 * Math.PI, false); // clockwise over the top
  const ex = Math.cos(28 * D2R), ey = Math.sin(28 * D2R);
  x.bezierCurveTo(ex - 0.28, ey + 0.55, 0.0, 1.05, 0.0, 1.62);
  x.lineTo(0, 1.9);
}

/** Ink box of the mark in R units: { x0, x1, y0, y1 } (the square included, at rest). */
export function markBox(stroke = STROKE) {
  const sqBottom = 1.9 + stroke / 2 + 0.34 + stroke;
  return { x0: -(1 + stroke / 2), x1: 1 + stroke / 2, y0: -(1 + stroke / 2), y1: sqBottom };
}

/**
 * Draw the mark so its ink box (at rest) is `height` px tall and centred on (cx, cy).
 * o: fg, acc, stroke (fraction of R), dotLift (R units: the square's hop), squash (0..1 square squash on landing)
 * Returns { R, box } in px.
 */
export function drawMark(x, cx, cy, height, o = {}) {
  const { fg = PAPER, acc = VERMILION, stroke = STROKE, dotLift = 0, squash = 0 } = o;
  const b = markBox(stroke);
  const R = height / (b.y1 - b.y0);
  const ox = cx - ((b.x0 + b.x1) / 2) * R, oy = cy - ((b.y0 + b.y1) / 2) * R;
  x.save(); x.translate(ox, oy); x.scale(R, R);
  x.lineCap = "round"; x.lineJoin = "round"; x.lineWidth = stroke; x.strokeStyle = fg;
  qPath(x); x.stroke();
  const sq = stroke, w = sq * (1 + 0.25 * squash), h = sq * (1 - 0.3 * squash);
  const bottom = 1.9 + stroke / 2 + 0.34 + sq - dotLift;
  x.fillStyle = acc; x.fillRect(-w / 2, bottom - h, w, h);
  x.restore();
  return { R, box: { x0: ox + b.x0 * R, x1: ox + b.x1 * R, y0: oy + b.y0 * R, y1: oy + b.y1 * R } };
}
