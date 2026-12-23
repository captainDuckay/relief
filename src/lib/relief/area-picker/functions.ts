import { Bitmap } from '../core/raster';
import { DesktopSize } from '../desktop/types';
import { TilePoint } from '../window/models';
import { FRAME_TILES, HANDLE_TILES, MIN_AREA_TILES } from './constants';
import { ScreenArea } from './models';
import { AreaHandle } from './types';

const between = (value: number, low: number, high: number): number =>
  Math.max(low, Math.min(high, value));

/** What is picked before anything is dragged: half of the screen, in the middle. */
export const middleArea = ([width, height]: DesktopSize): ScreenArea => ({
  x: Math.floor(width / 4),
  y: Math.floor(height / 4),
  width: Math.floor(width / 2),
  height: Math.floor(height / 2),
});

/** The area between two points, in whichever order they are, on the screen. */
export function areaBetween(from: TilePoint, to: TilePoint, screen: DesktopSize): ScreenArea {
  const [x1, x2] = [from.x, to.x].map((x) => between(x, 0, screen[0])).sort((a, b) => a - b);
  const [y1, y2] = [from.y, to.y].map((y) => between(y, 0, screen[1])).sort((a, b) => a - b);
  return { x: x1, y: y1, width: x2 - x1, height: y2 - y1 };
}

export const isWorthPicking = ({ width, height }: ScreenArea): boolean =>
  width >= MIN_AREA_TILES && height >= MIN_AREA_TILES;

/** The area moved, all of it still on the screen. */
export const movedArea = (area: ScreenArea, by: TilePoint, screen: DesktopSize): ScreenArea => ({
  ...area,
  x: between(area.x + by.x, 0, screen[0] - area.width),
  y: between(area.y + by.y, 0, screen[1] - area.height),
});

/** The area with a side or corner pulled; the opposite one stays where it is. */
export function pulledArea(
  area: ScreenArea,
  handle: AreaHandle,
  by: TilePoint,
  screen: DesktopSize,
): ScreenArea {
  const right = area.x + area.width;
  const bottom = area.y + area.height;
  const x = handle.includes('w') ? between(area.x + by.x, 0, right - MIN_AREA_TILES) : area.x;
  const y = handle.includes('n') ? between(area.y + by.y, 0, bottom - MIN_AREA_TILES) : area.y;
  const farX = handle.includes('e')
    ? between(right + by.x, area.x + MIN_AREA_TILES, screen[0])
    : right;
  const farY = handle.includes('s')
    ? between(bottom + by.y, area.y + MIN_AREA_TILES, screen[1])
    : bottom;
  return { x, y, width: farX - x, height: farY - y };
}

/** How an area's size is written, in pixels of the screen. */
export const areaSize = ({ width, height }: ScreenArea, pixelsPerTile: number): string =>
  `${Math.round(width * pixelsPerTile)} × ${Math.round(height * pixelsPerTile)}`;

/** One side of the frame: two lines with paper between them; `strong` fills it. */
export function drawFrameSide(length: number, upright: boolean, strong = false): Bitmap {
  const bitmap = upright ? new Bitmap(FRAME_TILES, length) : new Bitmap(length, FRAME_TILES);
  if (strong) return bitmap.fillRect(0, 0, bitmap.width, bitmap.height);
  for (const at of [0, FRAME_TILES - 1]) {
    if (upright) bitmap.vline(at, 0, length);
    else bitmap.hline(0, at, length);
  }
  return bitmap;
}

/** The square at a corner of the frame. */
export const drawFrameCorner = (): Bitmap =>
  new Bitmap(HANDLE_TILES, HANDLE_TILES)
    .frameRect(0, 0, HANDLE_TILES, HANDLE_TILES)
    .fillRect(2, 2, HANDLE_TILES - 4, HANDLE_TILES - 4);
