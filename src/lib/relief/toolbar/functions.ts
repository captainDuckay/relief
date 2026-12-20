import { PATTERNS } from '../core/constants';
import { wrappedIndex } from '../core/functions';
import { Bitmap } from '../core/raster';
import { ToolbarOrientation, ToolbarVariant } from './types';

type RovingTarget = (at: number, count: number) => number;

const next: RovingTarget = (at, count) => wrappedIndex(at, 1, count);
const previous: RovingTarget = (at, count) => wrappedIndex(at, -1, count);
const first: RovingTarget = () => 0;
const last: RovingTarget = (_, count) => count - 1;

const KEY_TARGETS: Record<ToolbarOrientation, ReadonlyMap<string, RovingTarget>> = {
  horizontal: new Map([
    ['ArrowRight', next],
    ['ArrowLeft', previous],
    ['Home', first],
    ['End', last],
  ]),
  vertical: new Map([
    ['ArrowDown', next],
    ['ArrowUp', previous],
    ['Home', first],
    ['End', last],
  ]),
};

/** The control a key moves focus to from the one at `at`, wrapping round; null for other keys. */
export function toolbarFocusIndex(
  key: string,
  orientation: ToolbarOrientation,
  at: number,
  count: number,
): number | null {
  const target = KEY_TARGETS[orientation].get(key);
  return target && at >= 0 ? target(at, count) : null;
}

const drawDockedLedge = (b: Bitmap, w: number): void => {
  b.hline(0, 0, w);
  b.fillPattern(0, 1, w, 2, PATTERNS.dust);
  b.hline(0, 3, w);
};

const drawFloatingPill = (b: Bitmap, w: number, h: number): void => {
  const r = Math.floor(Math.min(w, h) / 2);
  b.frameRound(0, 0, w, h, r, 1);
  b.frameRound(2, 2, w - 4, h - 4, r - 2, 1);
};

const PAINTERS: Record<ToolbarVariant, (b: Bitmap, w: number, h: number) => void> = {
  docked: drawDockedLedge,
  floating: drawFloatingPill,
};

/**
 * A toolbar's chrome, its size in tiles: docked, a rule with a dotted band
 * above it like a ledge; floating, a pill whose inner rim catches the light.
 */
export function drawToolbar(variant: ToolbarVariant, width: number, height: number): Bitmap {
  const b = new Bitmap(width, height);
  PAINTERS[variant](b, width, height);
  return b;
}
