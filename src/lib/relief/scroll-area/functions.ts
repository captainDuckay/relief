import { Bitmap } from '../core/raster';
import { PATTERNS } from '../core/constants';
import { ARROW_BOX_TILES, BAR_WIDTH_TILES } from './constants';
import { ScrollExtent, ScrollOverflow, ScrollThumb } from './models';
import { ScrollBarPart } from './types';

const MIN_TRACK_TILES = 8;
const MIN_THUMB_TILES = 10;
const MIN_DRAWN_HEIGHT = 2 * ARROW_BOX_TILES + 4;
const ARROW_INSET = 4;
const UP_ARROW_ROWS = ['...#...', '..#.#..', '.#...#.', '###.###', '..#.#..', '..###..'];
const UP_ARROW = Bitmap.fromRows(UP_ARROW_ROWS);
const DOWN_ARROW = Bitmap.fromRows([...UP_ARROW_ROWS].reverse());

/** Layout rounds, so a pixel over still fits. */
export const isLarger = (content: number, room: number): boolean => content > room + 1;

export const sameOverflow = (a: ScrollOverflow, b: ScrollOverflow): boolean =>
  a.tall === b.tall && a.wide === b.wide;

/** The thumb on a bar `height` tiles tall; null when everything fits. */
export function scrollThumb(
  height: number,
  { top, total, visible }: ScrollExtent,
): ScrollThumb | null {
  const track = height - 2 * ARROW_BOX_TILES;
  if (track < MIN_TRACK_TILES || total <= visible + 1) return null;
  const length = Math.max(MIN_THUMB_TILES, Math.round((track * visible) / total));
  const at = Math.round(((track - length) * top) / (total - visible));
  return { at: ARROW_BOX_TILES + at, length, track };
}

/** The part of the bar at `y` tiles from its top; null on an empty track. */
export function scrollBarPartAt(
  y: number,
  height: number,
  thumb: ScrollThumb | null,
): ScrollBarPart | null {
  if (y < ARROW_BOX_TILES) return 'up';
  if (y > height - ARROW_BOX_TILES) return 'down';
  if (!thumb) return null;
  if (y < thumb.at) return 'track-before';
  if (y > thumb.at + thumb.length) return 'track-after';
  return 'thumb';
}

/** Content pixels per tile of thumb travel. */
export const scrollPerTile = (scrollRange: number, thumb: ScrollThumb): number =>
  scrollRange / Math.max(1, thumb.track - thumb.length);

/** The bar: arrow boxes at both ends and, when there is somewhere to scroll, a dotted track and the thumb. */
export function drawScrollBar(height: number, thumb: ScrollThumb | null): Bitmap | null {
  if (height < MIN_DRAWN_HEIGHT) return null;
  const width = BAR_WIDTH_TILES;
  const bitmap = new Bitmap(width, height);
  bitmap.frameRect(0, 0, width, height, 1);
  bitmap.hline(0, ARROW_BOX_TILES - 1, width);
  bitmap.hline(0, height - ARROW_BOX_TILES, width);
  bitmap.blit(UP_ARROW, ARROW_INSET, ARROW_INSET);
  bitmap.blit(DOWN_ARROW, ARROW_INSET, height - ARROW_BOX_TILES + ARROW_INSET);
  if (thumb) {
    bitmap.fillPattern(1, ARROW_BOX_TILES, width - 2, height - 2 * ARROW_BOX_TILES, PATTERNS.gray);
    bitmap.fillRect(1, thumb.at, width - 2, thumb.length, 0);
    bitmap.hline(1, thumb.at, width - 2);
    bitmap.hline(1, thumb.at + thumb.length - 1, width - 2);
  }
  return bitmap;
}
