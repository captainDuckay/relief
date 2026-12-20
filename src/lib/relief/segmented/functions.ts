import { FOCUS_MARGIN, FONT_METRICS, ICON_SIZE } from '../core/constants';
import { clipToShape } from '../core/draw';
import { drawText, measureText } from '../core/font';
import { icon } from '../core/icons';
import { Bitmap } from '../core/raster';
import { SegmentLayout, SegmentOption, SegmentedDrawing } from './models';

const HEIGHT = 20;
const PAD = 8;
const ICON_SLOT = ICON_SIZE + 3;
const DIVIDER = 1;
const HOVER_LINE_RISE = 4;
const FOCUS_INSET = 2;
const FOCUS_RADIUS = 6;
/** An icon is taller than the caps; it overhangs them equally above and below. */
const ICON_OVERHANG = (ICON_SIZE - FONT_METRICS.ascent) / 2;

const ARROW_STEPS: Readonly<Record<string, number>> = {
  ArrowRight: 1,
  ArrowDown: 1,
  ArrowLeft: -1,
  ArrowUp: -1,
};

/** How far an arrow key moves the choice: 1, -1, or 0 for any other key. */
export const arrowStep = (key: string): number => ARROW_STEPS[key] ?? 0;

export function segmentLayout(options: readonly SegmentOption[]): SegmentLayout {
  const m = FOCUS_MARGIN;
  const widths = options.map((o) => PAD + ICON_SLOT + measureText(o.label) + PAD);
  const total =
    widths.reduce((sum, w) => sum + w, 0) + DIVIDER * Math.max(0, widths.length - 1);
  const full = total + 2 * m;
  const xs = widths.map((_, i) => m + widths.slice(0, i).reduce((x, w) => x + w + DIVIDER, 0));
  const boxes = widths.map((w, i) => ({ left: (xs[i] / full) * 100, width: (w / full) * 100 }));
  return { widths, xs, total, boxes };
}

/**
 * Draws the pill. The chosen segment fills, clipped to the pill's round
 * ends, and shows a tick in place of its icon.
 */
export function drawSegmented(segmented: SegmentedDrawing): Bitmap {
  const m = FOCUS_MARGIN;
  const { widths, xs, total } = segmented.layout;
  const r = HEIGHT / 2;
  const b = new Bitmap(total + 2 * m, HEIGHT + 2 * m);
  const pill = new Bitmap(b.width, b.height).fillRound(m, m, total, HEIGHT, r);
  const capTop = m + (HEIGHT - FONT_METRICS.ascent) / 2;
  b.frameRound(m, m, total, HEIGHT, r, 1);
  segmented.options.forEach((option, i) => {
    const x = xs[i];
    const w = widths[i];
    const selected = i === segmented.selectedIndex;
    if (i > 0) b.vline(x - DIVIDER, m, HEIGHT);
    if (selected) {
      b.blit(clipToShape(new Bitmap(b.width, b.height).fillRect(x, m, w, HEIGHT), pill), 0, 0);
    } else if (i === segmented.hoveredIndex) {
      b.dottedHline(x + PAD, m + HEIGHT - HOVER_LINE_RISE, w - 2 * PAD);
    }
    const glyph = selected ? icon('check') : option.icon ? icon(option.icon) : null;
    if (glyph) b.blit(glyph, x + PAD, capTop - ICON_OVERHANG, selected ? 'clear' : 'or');
    drawText(b, option.label, x + PAD + ICON_SLOT, capTop, { ink: selected ? 0 : 1 });
    if (i === segmented.focusedIndex)
      b.frameRound(
        x + FOCUS_INSET,
        m + FOCUS_INSET,
        w - 2 * FOCUS_INSET,
        HEIGHT - 2 * FOCUS_INSET,
        FOCUS_RADIUS,
        1,
        'xor',
      );
  });
  return b;
}
