import { ICON_SIZE } from '../core/constants';
import { drawMicro, drawText, measureMicro, measureText } from '../core/font';
import { wrappedIndex } from '../core/functions';
import { icon } from '../core/icons';
import { Bitmap } from '../core/raster';
import { NavDestination, NavDestinationAppearance } from './models';
import { NavRailLayout } from './types';

const PILL_W = 30;
const PILL_H = 18;
const PILL_TOP = 2;
const DESTINATION_H = 38;
const MIN_SIDE_ROOM = 8;
const LABEL_SIDE_ROOM = 6;
const LABEL_GAP = 4;
const MAX_BADGE_COUNT = 99;
const BADGE_H = 9;
const BADGE_MIN_W = 9;
const BADGE_PAD_X = 4;
const DOT_SIZE = 6;

const STEP_KEYS: Record<NavRailLayout, ReadonlyMap<string, number>> = {
  rail: new Map([
    ['ArrowDown', 1],
    ['ArrowUp', -1],
  ]),
  bar: new Map([
    ['ArrowRight', 1],
    ['ArrowLeft', -1],
  ]),
};

/** The destination an arrow key moves focus to from the one at `at`, wrapping round; null for other keys. */
export function navRailFocusIndex(
  key: string,
  layout: NavRailLayout,
  at: number,
  count: number,
): number | null {
  const step = STEP_KEYS[layout].get(key);
  return step && at >= 0 ? wrappedIndex(at, step, count) : null;
}

/** What a screen reader hears for a destination: its label, and how many are new. */
export function navDestinationName({ label, badge }: NavDestination): string {
  return badge ? `${label}, ${badge} new` : label;
}

function drawBadge(b: Bitmap, badge: number, pillX: number): void {
  const text = badge > 0 ? `${Math.min(badge, MAX_BADGE_COUNT)}` : '';
  const w = text ? Math.max(BADGE_MIN_W, measureMicro(text) + BADGE_PAD_X) : DOT_SIZE;
  const h = text ? BADGE_H : DOT_SIZE;
  const x = pillX + PILL_W - w + 2;
  b.fillRound(x - 1, PILL_TOP - 2, w + 2, h + 2, 4, 0);
  b.fillRound(x, PILL_TOP - 1, w, h, 3);
  if (text) drawMicro(b, text, x + Math.floor((w - measureMicro(text)) / 2), PILL_TOP + 1, 0);
}

/**
 * A rail destination: its icon in a pill, filled when current and outlined
 * under the pointer, an optional badge on the pill's corner, and the label
 * below. It is as wide as its pill or its label, whichever is wider.
 */
export function drawNavDestination({
  destination,
  current,
  hovered,
  focusVisible,
}: NavDestinationAppearance): Bitmap {
  const labelW = measureText(destination.label);
  const w = Math.max(PILL_W + MIN_SIDE_ROOM, labelW + LABEL_SIDE_ROOM);
  const b = new Bitmap(w, DESTINATION_H);
  const pillX = (w - PILL_W) / 2;
  const radius = PILL_H / 2;
  if (current) b.fillRound(pillX, PILL_TOP, PILL_W, PILL_H, radius);
  else if (hovered) b.frameRound(pillX, PILL_TOP, PILL_W, PILL_H, radius, 1);
  b.blit(
    icon(destination.icon),
    (w - ICON_SIZE) / 2,
    PILL_TOP + (PILL_H - ICON_SIZE) / 2,
    current ? 'clear' : 'or',
  );
  if (destination.badge !== undefined) drawBadge(b, destination.badge, pillX);
  drawText(b, destination.label, Math.floor((w - labelW) / 2), PILL_TOP + PILL_H + LABEL_GAP, {
    clipLeft: 0,
    clipRight: w,
  });
  if (focusVisible) b.frameRound(pillX - 2, PILL_TOP - 2, PILL_W + 4, PILL_H + 4, radius + 2, 1);
  return b;
}
