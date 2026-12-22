import { contentWidth, drawContent } from '../core/draw';
import { wrappedIndex } from '../core/functions';
import { Bitmap } from '../core/raster';
import { TabAppearance, TabBar, TabItem } from './models';

const TAB_H = 22;
const PAD_X = 9;
const CAP_TOP = 5;
const BAR_H = 3;
const BAR_OVERHANG = 2;
const BAR_INSET = PAD_X - BAR_OVERHANG;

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

/** The bar of each tab, for tabs laid side by side. */
export function tabBars(tabs: readonly TabItem[]): readonly TabBar[] {
  let left = 0;
  return tabs.map((tab) => {
    const width = contentWidth(tab.label, tab.icon) + 2 * PAD_X;
    const bar = { start: left + BAR_INSET, end: left + width - BAR_INSET };
    left += width;
    return bar;
  });
}

/**
 * One dotted line under every tab, for the hover line to show a stretch of.
 * It leaves out the active bar: ink drawn over ink would come out darker.
 */
export function drawHoverTrack(bars: readonly TabBar[], active?: TabBar): Bitmap {
  const width = bars.at(-1)?.end ?? 0;
  const b = new Bitmap(width, 1);
  b.dottedHline(0, 0, width);
  if (active) b.hline(active.start, 0, active.end - active.start, 0);
  return b;
}

/**
 * A tab: its label on the shared baseline, the active one carrying a bar
 * that sits on that line.
 */
export function drawTab({ tab, active, focusVisible }: TabAppearance): Bitmap {
  const cw = contentWidth(tab.label, tab.icon);
  const w = cw + 2 * PAD_X;
  const b = new Bitmap(w, TAB_H);
  drawContent(b, { label: tab.label, icon: tab.icon, x: PAD_X, capTop: CAP_TOP, ink: 1 });
  b.hline(0, TAB_H - 1, w);
  if (active) b.fillRound(BAR_INSET, TAB_H - 1 - BAR_H, w - 2 * BAR_INSET, BAR_H, 1);
  if (focusVisible) b.frameRound(2, 1, w - 4, TAB_H - 6, 3, 1);
  return b;
}
