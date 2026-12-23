/** Height of the title bar. */
export const TITLE_BAR_HEIGHT_TILES = 18;

/** Side of the resize grip's drawing in the bottom right corner. */
export const GRIP_SIZE_TILES = 12;

/** Side of the resize grip's hit area: the drawing plus the frame and its shadow. */
export const GRIP_AREA_TILES = GRIP_SIZE_TILES + 2;

/** The narrowest a window can be made. */
export const MIN_WIDTH_TILES = 60;

/** The least room a resize leaves below the title bar. */
export const MIN_BODY_HEIGHT_TILES = 24;

/** The lowest a window can be made. */
export const MIN_HEIGHT_TILES = TITLE_BAR_HEIGHT_TILES + MIN_BODY_HEIGHT_TILES;

/** Where a fullscreen window sits: over the menu bar, the dock and the notifications. */
export const FULLSCREEN_LAYER = 1500;

/** How much of a window's width always stays on the desktop, so its title bar can be grabbed. */
export const KEPT_ON_DESKTOP_TILES = 24;

/** How far an arrow key moves a window from its title bar, and with Shift held. */
export const NUDGE_TILES = 4;
export const NUDGE_LARGE_TILES = 16;

/** Gap left round a zoomed window. */
export const ZOOM_MARGIN_TILES = 2;

/** A window's hard shadow, one tile to the right and below its frame. */
export const SHADOW_TILES = 1;

/** How close to the side of the desktop a dragged window's pointer fills that half. */
export const EDGE_REACH_TILES = 1;

/** How far from a corner, up or down, the pointer still fills that quarter. */
export const CORNER_REACH_TILES = 24;

/** How far a filled window is pulled before it comes off its place. */
export const PULL_TILES = 3;
