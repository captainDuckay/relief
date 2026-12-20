import { contentWidth, drawContent } from '../core/draw';
import { wrappedIndex } from '../core/functions';
import { Bitmap } from '../core/raster';
import { TabAppearance } from './models';

const TAB_H = 22;
const PAD_X = 9;
const CAP_TOP = 5;
const BAR_H = 3;
const BAR_OVERHANG = 2;

const KEY_TARGETS = new Map<string, (at: number, count: number) => number>([
  ['ArrowRight', (at, count) => wrappedIndex(at, 1, count)],
  ['ArrowLeft', (at, count) => wrappedIndex(at, -1, count)],
  ['Home', () => 0],
  ['End', (_, count) => count - 1],
]);

/** The tab a key selects from the tab at `at` among `count`, wrapping round; null for other keys. */
export function tabIndexForKey(key: string, at: number, count: number): number | null {
  const target = KEY_TARGETS.get(key);
  return target && count > 0 ? target(at, count) : null;
}

/**
 * A tab: its label on the shared baseline, the active one carrying a bar
 * that sits on that line, a hovered one a dotted line.
 */
export function drawTab({ tab, active, hovered, focusVisible }: TabAppearance): Bitmap {
  const cw = contentWidth(tab.label, tab.icon);
  const w = cw + 2 * PAD_X;
  const b = new Bitmap(w, TAB_H);
  drawContent(b, { label: tab.label, icon: tab.icon, x: PAD_X, capTop: CAP_TOP, ink: 1 });
  b.hline(0, TAB_H - 1, w);
  const barX = PAD_X - BAR_OVERHANG;
  const barW = cw + 2 * BAR_OVERHANG;
  if (active) b.fillRound(barX, TAB_H - 1 - BAR_H, barW, BAR_H, 1);
  else if (hovered) b.dottedHline(barX, TAB_H - BAR_H, barW);
  if (focusVisible) b.frameRound(2, 1, w - 4, TAB_H - 6, 3, 1);
  return b;
}
