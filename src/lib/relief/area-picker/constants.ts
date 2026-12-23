import { AreaHandle } from './types';

/** The smallest area that can be picked, in tiles. */
export const MIN_AREA_TILES = 8;

/** Thickness of the frame: two lines and the paper between them. */
export const FRAME_TILES = 3;

/** Side of the square drawn at each corner. */
export const HANDLE_TILES = 9;

/** How far an arrow key moves or resizes an area, and with Alt held. */
export const AREA_STEP_TILES = 4;
export const AREA_FINE_STEP_TILES = 1;

export const AREA_HANDLES: readonly AreaHandle[] = ['n', 'e', 's', 'w', 'nw', 'ne', 'se', 'sw'];

/** Room the size needs beneath an area. */
export const LABEL_ROOM_TILES = 24;
