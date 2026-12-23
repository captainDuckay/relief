import { FONT_METRICS } from '../core/constants';
import { drawText, measureText, truncateText } from '../core/font';
import { Bitmap } from '../core/raster';
import { DisplayBoxLook, DisplayPlace, MapBox, MapScale } from './models';
import { DisplaySide } from './types';

/** How much of the map the displays fill; the rest is room to drag them in. */
const FILLED = 0.75;
/** The least two displays share of an edge, as a part of the smaller one. */
const SHARED_EDGE = 0.25;
/** Edges this close, as a part of the display's size, line up. */
const LINE_UP = 0.12;
const MIN_BOX = 12;
const LABEL_PADDING = 4;
const MENU_BAR_TOP = 5;

const SIDES: readonly DisplaySide[] = ['left', 'right', 'above', 'below'];
const SIDE_KEYS: Readonly<Partial<Record<string, DisplaySide>>> = {
  ArrowLeft: 'left',
  ArrowRight: 'right',
  ArrowUp: 'above',
  ArrowDown: 'below',
};

/** The side an arrow key asks for, or null for any other key. */
export const sideForKey = (key: string): DisplaySide | null => SIDE_KEYS[key] ?? null;

/** Moves all displays so that the outermost ones start at 0, 0. */
export function fromOrigin(displays: readonly DisplayPlace[]): DisplayPlace[] {
  const left = Math.min(...displays.map(({ x }) => x));
  const top = Math.min(...displays.map(({ y }) => y));
  return displays.map((display) => ({ ...display, x: display.x - left, y: display.y - top }));
}

/** The scale at which all displays fit in the middle of a map of `width` by `height` tiles. */
export function mapScale(
  displays: readonly DisplayPlace[],
  width: number,
  height: number,
): MapScale | null {
  if (!displays.length || !width || !height) return null;
  const left = Math.min(...displays.map(({ x }) => x));
  const top = Math.min(...displays.map(({ y }) => y));
  const right = Math.max(...displays.map((display) => display.x + display.width));
  const bottom = Math.max(...displays.map((display) => display.y + display.height));
  const pixelsPerTile = Math.max(
    (right - left) / (width * FILLED),
    (bottom - top) / (height * FILLED),
  );
  return {
    pixelsPerTile,
    left: width / 2 - (left + right) / 2 / pixelsPerTile,
    top: height / 2 - (top + bottom) / 2 / pixelsPerTile,
  };
}

/** The box of a display on the map, in whole tiles, so that neighbours share an edge. */
export function mapBox(display: DisplayPlace, scale: MapScale): MapBox {
  const column = (x: number) => Math.round(scale.left + x / scale.pixelsPerTile);
  const row = (y: number) => Math.round(scale.top + y / scale.pixelsPerTile);
  const x = column(display.x);
  const y = row(display.y);
  return {
    x,
    y,
    width: Math.max(MIN_BOX, column(display.x + display.width) - x),
    height: Math.max(MIN_BOX, row(display.y + display.height) - y),
  };
}

const between = (low: number, value: number, high: number): number =>
  Math.max(low, Math.min(high, value));

/** Where `size` starts along an edge from `start` of `length`: near `at`, lined up when close. */
function along(at: number, size: number, start: number, length: number): number {
  const shared = Math.min(size, length) * SHARED_EDGE;
  const kept = between(start - size + shared, at, start + length - shared);
  const linedUp = [start, start + length - size, start + (length - size) / 2];
  const close = linedUp.find((edge) => Math.abs(edge - kept) <= size * LINE_UP);
  return Math.round(close ?? kept);
}

/** `display` against one side of `other`, as near as that allows to where it is now. */
function beside(display: DisplayPlace, other: DisplayPlace, side: DisplaySide): DisplayPlace {
  if (side === 'left' || side === 'right') {
    return {
      ...display,
      x: side === 'left' ? other.x - display.width : other.x + other.width,
      y: along(display.y, display.height, other.y, other.height),
    };
  }
  return {
    ...display,
    x: along(display.x, display.width, other.x, other.width),
    y: side === 'above' ? other.y - display.height : other.y + other.height,
  };
}

const overlap = (a: DisplayPlace, b: DisplayPlace): boolean =>
  a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;

const distance = (a: DisplayPlace, b: DisplayPlace): number => Math.hypot(a.x - b.x, a.y - b.y);

/** The arrangement with `moved` put against the side of another display nearest to where it is. */
export function settled(
  displays: readonly DisplayPlace[],
  moved: DisplayPlace,
  sides: readonly DisplaySide[] = SIDES,
): DisplayPlace[] {
  const others = displays.filter(({ id }) => id !== moved.id);
  const free = others
    .flatMap((other) => sides.map((side) => beside(moved, other, side)))
    .filter((place) => !others.some((other) => overlap(place, other)))
    .sort((a, b) => distance(a, moved) - distance(b, moved));
  const place = free[0];
  if (!place) return [...displays];
  return fromOrigin(displays.map((display) => (display.id === moved.id ? place : display)));
}

/** A display as a box with its name in it; the one with the menu bar has a line for it. */
export function drawDisplayBox(
  display: DisplayPlace,
  box: MapBox,
  { selected, focusVisible }: DisplayBoxLook,
): Bitmap {
  const { width, height } = box;
  const bitmap = new Bitmap(width, height);
  bitmap.frameRect(0, 0, width, height, 1);
  if (display.primary) bitmap.hline(1, MENU_BAR_TOP, width - 2);
  const label = truncateText(display.label, width - 2 * LABEL_PADDING);
  drawText(
    bitmap,
    label,
    Math.floor((width - measureText(label)) / 2),
    Math.floor((height - FONT_METRICS.ascent) / 2),
  );
  if (selected) bitmap.fillRect(2, 2, width - 4, height - 4, 'xor');
  if (focusVisible) bitmap.frameRect(3, 3, width - 6, height - 6, 1, 'xor');
  return bitmap;
}
