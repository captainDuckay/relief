/** How long tiles take to arrive when revealed, in milliseconds. */
export const DEFAULT_REVEAL_DURATION_MS = 900;

/**
 * Put an array of `PaintRecord`s on `globalThis` under this key and every
 * tiles element appends one per paint. Nothing is recorded without it.
 */
export const PAINT_LOG_KEY = '__reliefPaintLog';
