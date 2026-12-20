const MIN_TEXT_WIDTH = 60;
const MAX_TEXT_WIDTH = 220;
const TYPICAL_CHAR_WIDTH = 7;

/** How wide, in tiles, a snackbar lets its message run before wrapping. */
export function snackbarTextWidth(message: string): number {
  return Math.min(MAX_TEXT_WIDTH, Math.max(MIN_TEXT_WIDTH, message.length * TYPICAL_CHAR_WIDTH));
}
