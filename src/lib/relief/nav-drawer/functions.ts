import { FONT_METRICS, ICON_SIZE, PATTERNS } from '../core/constants';
import { fillRoundPattern } from '../core/draw';
import { drawText, measureText } from '../core/font';
import { wrappedIndex } from '../core/functions';
import { icon } from '../core/icons';
import { Bitmap } from '../core/raster';
import { DrawerDestination, DrawerRowAppearance } from './models';

const ROW_H = 22;
const ROW_MARGIN = 2;
const HEADING_H = 18;
const HEADING_RULE_H = 6;
const PAD_X = 10;
const ICON_GAP = 6;
const BADGE_GAP = 6;
const WORD_BADGE_PAD_X = 4;
const MAX_BADGE_COUNT = 999;

const KEY_TARGETS = new Map<string, (at: number, count: number) => number>([
  ['ArrowDown', (at, count) => wrappedIndex(at, 1, count)],
  ['ArrowUp', (at, count) => wrappedIndex(at, -1, count)],
  ['Home', () => 0],
  ['End', (_, count) => count - 1],
]);

/** The row a key moves focus to from the row at `at`, wrapping round; null for other keys. */
export function drawerFocusIndex(key: string, at: number, count: number): number | null {
  const target = KEY_TARGETS.get(key);
  return target && at >= 0 ? target(at, count) : null;
}

/** What a screen reader hears for a row, read the way the rail reads it: a count is so many new. */
export function drawerDestinationName({ label, badge }: DrawerDestination): string {
  if (typeof badge === 'number') return `${label}, ${badge} new`;
  return badge ? `${label}, ${badge}` : label;
}

/** A section heading, with a dotted rule above it when `ruled`. */
export function drawDrawerHeading(text: string, width: number, ruled: boolean): Bitmap {
  const b = new Bitmap(width, HEADING_H + (ruled ? HEADING_RULE_H : 0));
  if (ruled) b.dottedHline(PAD_X, 3, width - 2 * PAD_X);
  drawText(b, text, PAD_X + 2, b.height - FONT_METRICS.ascent - 4, {
    clipLeft: 0,
    clipRight: width - PAD_X,
  });
  return b;
}

/**
 * Draws a row's badge at its end and returns the width it takes: a count is
 * plain text, a word is set in a small pill of its own.
 */
function drawBadge(
  b: Bitmap,
  badge: number | string,
  right: number,
  capTop: number,
  ink: 0 | 1,
): number {
  const isCount = typeof badge === 'number';
  const text = isCount ? `${Math.min(badge, MAX_BADGE_COUNT)}` : badge;
  const w = measureText(text) + (isCount ? 0 : 2 * WORD_BADGE_PAD_X);
  const x = right - w;
  if (isCount) {
    drawText(b, text, x, capTop, { ink });
  } else {
    b.fillRound(x, capTop - 3, w, FONT_METRICS.ascent + 6, 4, ink);
    drawText(b, text, x + WORD_BADGE_PAD_X, capTop, { ink: ink ? 0 : 1 });
  }
  return w;
}

/**
 * A drawer row: the current one a solid pill, the one under the pointer a
 * dotted pill with an outline, then the icon, the label and any badge.
 */
export function drawDrawerRow({
  destination,
  width,
  current,
  hovered,
  focusVisible,
}: DrawerRowAppearance): Bitmap {
  const b = new Bitmap(width, ROW_H + 2 * ROW_MARGIN);
  const x = ROW_MARGIN;
  const y = ROW_MARGIN;
  const w = width - 2 * ROW_MARGIN;
  const r = ROW_H / 2;
  if (current) {
    b.fillRound(x, y, w, ROW_H, r);
  } else if (hovered) {
    fillRoundPattern(b, x, y, w, ROW_H, r, PATTERNS.dust);
    b.frameRound(x, y, w, ROW_H, r, 1);
  }
  const ink = current ? 0 : 1;
  const capTop = y + Math.floor((ROW_H - FONT_METRICS.ascent) / 2);
  b.blit(icon(destination.icon), x + PAD_X, y + (ROW_H - ICON_SIZE) / 2, current ? 'clear' : 'or');
  const textX = x + PAD_X + ICON_SIZE + ICON_GAP;
  const right = x + w - PAD_X;
  const { badge } = destination;
  const badgeRoom =
    badge !== undefined && badge !== '' ? drawBadge(b, badge, right, capTop, ink) + BADGE_GAP : 0;
  drawText(b, destination.label, textX, capTop, {
    ink,
    clipLeft: 0,
    clipRight: right - badgeRoom,
  });
  if (focusVisible) b.frameRound(x - 2, y - 2, w + 4, ROW_H + 4, r + 2, 1);
  return b;
}
