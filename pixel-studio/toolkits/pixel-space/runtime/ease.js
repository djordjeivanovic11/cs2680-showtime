// Easing curves, u in [0, 1] -> [0, 1] (outBack overshoots).

export const EASE = {
  linear: (u) => u,
  step: (u) => (u < 1 ? 0 : 1),
  inSine: (u) => 1 - Math.cos((u * Math.PI) / 2),
  outSine: (u) => Math.sin((u * Math.PI) / 2),
  inOutSine: (u) => -(Math.cos(Math.PI * u) - 1) / 2,
  inQuad: (u) => u * u,
  outQuad: (u) => 1 - (1 - u) * (1 - u),
  inOutQuad: (u) => (u < 0.5 ? 2 * u * u : 1 - (-2 * u + 2) ** 2 / 2),
  inCubic: (u) => u * u * u,
  outCubic: (u) => 1 - (1 - u) ** 3,
  inOutCubic: (u) => (u < 0.5 ? 4 * u * u * u : 1 - (-2 * u + 2) ** 3 / 2),
  inOutQuint: (u) => (u < 0.5 ? 16 * u ** 5 : 1 - (-2 * u + 2) ** 5 / 2),
  outBack: (u) => {
    // exact at the ends: the formula gives ~2e-16 at u = 0, which made
    // `progress(..., "outBack") > 0` true before its cue
    if (u <= 0) return 0;
    if (u >= 1) return 1;
    const c1 = 1.70158;
    const c3 = c1 + 1;
    return 1 + c3 * (u - 1) ** 3 + c1 * (u - 1) ** 2;
  },
};

/** Resolve an easing name or function (default inOutCubic, the house move). */
export function ease(e) {
  if (typeof e === "function") return e;
  if (e == null) return EASE.inOutCubic;
  const f = EASE[e];
  if (!f) throw new Error(`unknown easing "${e}" (have: ${Object.keys(EASE).join(", ")})`);
  return f;
}

export const clamp01 = (u) => (u < 0 ? 0 : u > 1 ? 1 : u);
export const lerp = (a, b, u) => a + (b - a) * u;
