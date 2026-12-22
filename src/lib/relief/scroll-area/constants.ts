import { ScrollOverflow } from './models';

/** Width of the scroll bar. */
export const BAR_WIDTH_TILES = 14;

/** Height of the arrow box at each end of the bar. */
export const ARROW_BOX_TILES = 14;

/** Tiles left open between the bar and a window's resize grip below it. */
export const GRIP_GAP_TILES = 1;

/** How far an arrow box scrolls per step. */
export const LINE_SCROLL_PX = 40;

/** How much of the visible height a press on the track scrolls per step. */
export const PAGE_SCROLL_FRACTION = 0.9;

/** How often a held press on an arrow box or the track repeats its step. */
export const STEP_REPEAT_MS = 120;

export const NO_OVERFLOW: ScrollOverflow = { tall: false, wide: false };
