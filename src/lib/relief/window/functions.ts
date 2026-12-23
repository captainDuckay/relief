import { ClientPoint } from '../core/models';
import { drawText, measureText } from '../core/font';
import { FONT_METRICS, PATTERNS } from '../core/constants';
import { Bitmap } from '../core/raster';
import { DesktopSize } from '../desktop/types';
import { MenuItem } from '../menu/models';
import {
  CORNER_REACH_TILES,
  EDGE_REACH_TILES,
  GRIP_SIZE_TILES,
  KEPT_ON_DESKTOP_TILES,
  MIN_HEIGHT_TILES,
  MIN_WIDTH_TILES,
  NUDGE_LARGE_TILES,
  NUDGE_TILES,
  SHADOW_TILES,
  TITLE_BAR_HEIGHT_TILES,
  ZOOM_MARGIN_TILES,
} from './constants';
import { TilePoint, WindowChrome, WindowFrame, WindowLimits, WindowMenuState } from './models';
import { WindowCommand, WindowPlacement } from './types';

const MIN_DRAWN_WIDTH = 24;
const TITLE_MIN_X = 26;
/** Room the title text leaves for the boxes at either end. */
const TITLE_BOXES_ROOM = 60;
const TITLE_GAP_PADDING = 5;
const STRIPE_INSET = 4;
const STRIPE_SPACING = 2;
const BOX_SLOT_TOP = 2;
const BOX_SLOT_WIDTH = 14;
const BOX_SIZE = 10;
const BOX_INSET = 2;
const ZOOM_INNER_BOX_SIZE = 6;
const MINIMIZE_BAR_WIDTH = 6;
const GRIP_SQUARE_INSET = 3;
const GRIP_SQUARE_SIZE = GRIP_SIZE_TILES - 4;

const NUDGE_DIRECTIONS: Readonly<Partial<Record<string, TilePoint>>> = {
  ArrowLeft: { x: -1, y: 0 },
  ArrowRight: { x: 1, y: 0 },
  ArrowUp: { x: 0, y: -1 },
  ArrowDown: { x: 0, y: 1 },
};

/** A length in tiles, as CSS. */
export const tileLength = (tiles: number): string => `calc(var(--rl-u) * ${tiles})`;

/** How far a pointer is from where it was pressed, rounded to whole tiles of `tileSize` CSS pixels. */
export const tileOffset = (from: ClientPoint, to: ClientPoint, tileSize: number): TilePoint => ({
  x: Math.round((to.clientX - from.clientX) / tileSize),
  y: Math.round((to.clientY - from.clientY) / tileSize),
});

/** The window's position moved to `x`, `y`, keeping its title bar on the desktop. */
export function clampToDesktop(
  x: number,
  y: number,
  width: number,
  [desktopWidth, desktopHeight]: DesktopSize,
): TilePoint {
  const maxX = desktopWidth ? desktopWidth - KEPT_ON_DESKTOP_TILES : Infinity;
  const maxY = desktopHeight ? desktopHeight - TITLE_BAR_HEIGHT_TILES : Infinity;
  return {
    x: Math.max(KEPT_ON_DESKTOP_TILES - width, Math.min(maxX, x)),
    y: Math.max(0, Math.min(maxY, y)),
  };
}

/** The frame, moved only when its title bar would be out of reach on the desktop. */
export const withinReach = (frame: WindowFrame, desktop: DesktopSize): WindowFrame => ({
  ...frame,
  ...clampToDesktop(frame.x, frame.y, frame.width, desktop),
});

/** The size a resize from `start` reaches after the pointer moves `offset`. */
export const resizedFrame = (
  start: WindowFrame,
  offset: TilePoint,
  smallest: WindowLimits = { width: MIN_WIDTH_TILES, height: MIN_HEIGHT_TILES },
): WindowFrame => ({
  ...start,
  width: Math.max(smallest.width, start.width + offset.x),
  height: Math.max(smallest.height, start.height + offset.y),
});

/** The frame that fills the desktop, or null while the desktop has no size. */
export function zoomedFrame([desktopWidth, desktopHeight]: DesktopSize): WindowFrame | null {
  if (!desktopWidth || !desktopHeight) return null;
  const inset = 2 * ZOOM_MARGIN_TILES + SHADOW_TILES;
  return {
    x: ZOOM_MARGIN_TILES,
    y: ZOOM_MARGIN_TILES,
    width: desktopWidth - inset,
    height: desktopHeight - inset,
  };
}

/** The frame a placement gives a window, or null while the desktop has no size. */
export function placedFrame(placement: WindowPlacement, desktop: DesktopSize): WindowFrame | null {
  const full = zoomedFrame(desktop);
  if (!full || placement === 'full') return full;
  const half = (length: number) => Math.floor((length - 3 * ZOOM_MARGIN_TILES) / 2);
  const [width, height] = [half(desktop[0]), half(desktop[1])];
  const horizontal = {
    x: placement.endsWith('left') ? ZOOM_MARGIN_TILES : desktop[0] - ZOOM_MARGIN_TILES - width,
    width: width - SHADOW_TILES,
  };
  if (placement === 'left' || placement === 'right') return { ...full, ...horizontal };
  return {
    ...horizontal,
    y: placement.startsWith('top') ? ZOOM_MARGIN_TILES : desktop[1] - ZOOM_MARGIN_TILES - height,
    height: height - SHADOW_TILES,
  };
}

/**
 * Where a window dropped with the pointer at `x`, `y` of the desktop goes: the
 * top edge fills the desktop, a side fills that half, a corner a quarter.
 * Null anywhere else: the window stays where it is dropped.
 */
export function landingAt(
  { x, y }: TilePoint,
  [width, height]: DesktopSize,
): WindowPlacement | null {
  if (!width || !height) return null;
  const side = x <= EDGE_REACH_TILES ? 'left' : x >= width - EDGE_REACH_TILES ? 'right' : null;
  if (!side) return y <= 0 ? 'full' : null;
  if (y <= CORNER_REACH_TILES) return `top-${side}`;
  return y >= height - CORNER_REACH_TILES ? `bottom-${side}` : side;
}

/** The frame a filled window gets back when it is pulled off its place, still under the pointer. */
export function pulledFrame(
  placed: WindowFrame,
  before: WindowFrame,
  pointer: TilePoint,
): WindowFrame {
  const share = (pointer.x - placed.x) / placed.width;
  return { ...before, x: Math.round(pointer.x - before.width * share), y: placed.y };
}

/** The outline of where a window would land. */
export function drawLanding({ width, height }: WindowFrame): Bitmap {
  return new Bitmap(width, height)
    .fillPattern(0, 0, width, height, PATTERNS.light)
    .frameRect(0, 0, width, height, 2);
}

const command = (value: WindowCommand, label: string, disabled = false): MenuItem => ({
  value,
  label,
  disabled,
});

/** What the window's own menu offers, from what the window allows. */
export function windowMenu(state: WindowMenuState): MenuItem[] {
  const { placement } = state;
  const places = [
    ...(state.zoomable
      ? [placement ? command('back', 'Restore') : command('full', 'Fill the screen')]
      : []),
    ...(state.zoomable && state.resizable
      ? [
          command('left', 'Fill the left half', placement === 'left'),
          command('right', 'Fill the right half', placement === 'right'),
        ]
      : []),
  ];
  const leaving = [
    ...(state.minimizable ? [command('minimize', 'Minimize')] : []),
    ...(state.closable ? [command('close', 'Close')] : []),
  ];
  return [
    ...places,
    command('roll', state.collapsed ? 'Roll down' : 'Roll up'),
    ...(leaving.length ? [{ divider: true }, ...leaving] : []),
  ];
}

/** How far an arrow key moves a window, or null for any other key. */
export function nudgeOffset(key: string, large: boolean): TilePoint | null {
  const direction = NUDGE_DIRECTIONS[key];
  if (!direction) return null;
  const step = large ? NUDGE_LARGE_TILES : NUDGE_TILES;
  return { x: direction.x * step, y: direction.y * step };
}

/** The window's frame, title bar and grip; null while it is too small to draw. */
export function drawWindowChrome(chrome: WindowChrome): Bitmap | null {
  const { width, height, title, active, collapsed } = chrome;
  if (width < MIN_DRAWN_WIDTH || height < TITLE_BAR_HEIGHT_TILES) return null;
  const bitmap = new Bitmap(width, height);
  drawFrame(bitmap, collapsed || chrome.bare);
  if (chrome.bare) return bitmap;
  const titleWidth = Math.min(measureText(title), width - TITLE_BOXES_ROOM);
  const titleX = Math.max(TITLE_MIN_X, Math.floor((width - 1 - titleWidth) / 2));
  if (active) drawActiveTitleBar(bitmap, chrome, titleX, titleWidth);
  drawText(
    bitmap,
    title,
    titleX,
    Math.floor((TITLE_BAR_HEIGHT_TILES - 1 - FONT_METRICS.ascent) / 2),
    { clipRight: titleX + titleWidth },
  );
  if (active && chrome.resizable && !collapsed) drawGrip(bitmap);
  return bitmap;
}

function drawFrame(bitmap: Bitmap, plain: boolean): void {
  const { width, height } = bitmap;
  bitmap.frameRect(0, 0, width - SHADOW_TILES, height - SHADOW_TILES, 1);
  bitmap.vline(width - 1, 1, height - 1);
  bitmap.hline(1, height - 1, width - 1);
  if (!plain) bitmap.hline(1, TITLE_BAR_HEIGHT_TILES - 1, width - 3);
}

function drawActiveTitleBar(
  bitmap: Bitmap,
  chrome: WindowChrome,
  titleX: number,
  titleWidth: number,
): void {
  const { width } = bitmap;
  const slotHeight = TITLE_BAR_HEIGHT_TILES - 2 * BOX_SLOT_TOP;
  for (let y = STRIPE_INSET; y < TITLE_BAR_HEIGHT_TILES - STRIPE_INSET; y += STRIPE_SPACING) {
    bitmap.hline(3, y, width - 7);
  }
  bitmap.fillRect(
    titleX - TITLE_GAP_PADDING,
    BOX_SLOT_TOP,
    titleWidth + 2 * TITLE_GAP_PADDING,
    slotHeight,
    0,
  );
  const drawBox = (slotX: number): number => {
    bitmap.fillRect(slotX, BOX_SLOT_TOP, BOX_SLOT_WIDTH, slotHeight, 0);
    const boxX = slotX + BOX_INSET;
    bitmap.frameRect(boxX, BOX_SLOT_TOP + BOX_INSET, BOX_SIZE, BOX_SIZE, 1);
    return boxX;
  };
  if (chrome.closable) drawBox(5);
  if (chrome.zoomable) {
    const boxX = drawBox(width - 21);
    bitmap.frameRect(boxX, BOX_SLOT_TOP + BOX_INSET, ZOOM_INNER_BOX_SIZE, ZOOM_INNER_BOX_SIZE, 1);
  }
  if (chrome.minimizable) {
    const boxX = drawBox(width - 37);
    bitmap.hline(boxX + 2, 11, MINIMIZE_BAR_WIDTH);
  }
}

function drawGrip(bitmap: Bitmap): void {
  const x = bitmap.width - GRIP_SIZE_TILES - 2;
  const y = bitmap.height - GRIP_SIZE_TILES - 2;
  bitmap.hline(x, y, GRIP_SIZE_TILES);
  bitmap.vline(x, y, GRIP_SIZE_TILES);
  bitmap.frameRect(
    x + GRIP_SQUARE_INSET,
    y + GRIP_SQUARE_INSET,
    GRIP_SQUARE_SIZE,
    GRIP_SQUARE_SIZE,
    1,
  );
}
