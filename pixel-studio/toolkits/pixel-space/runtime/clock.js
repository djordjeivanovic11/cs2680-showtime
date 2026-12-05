// Frame/time conversion and stepped animation clocks.

/** Time (s) of frame f. */
export const timeOf = (f, fps) => f / fps;

/** First frame whose time is at or after t (an event at t first shows here). */
export const frameAt = (t, fps) => Math.ceil(t * fps - 1e-9);

/**
 * Stepped counter for sprite animation: increments `rate` times per second.
 * Sprites animate on steps (8-12 fps) while camera and light move at the full
 * frame rate.
 */
export const step = (t, rate = 10, phase = 0) => Math.floor(t * rate + phase);

/** Cyclic frame index of an n-frame animation at `rate` fps. */
export const cycle = (t, n, rate = 10, phase = 0) => ((step(t, rate, phase) % n) + n) % n;
