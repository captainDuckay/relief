import { FOCUS_MARGIN, FONT_METRICS } from '../core/constants';
import { contentWidth, drawContent, roundSides } from '../core/draw';
import { Bitmap } from '../core/raster';
import { ButtonGroupItemDrawing, ButtonGroupOption, SideRadii } from './models';

const HEIGHT = 20;
const PAD = 9;
const OUTER_RADIUS = 6;
const INNER_RADIUS = 2;
/** How far a pressed button pushes into its neighbours, in pixels. */
const SQUEEZE = 4;
const HOVER_INSET = 2;
const FOCUS_OUTSET = 2;

const ARROW_STEPS: Readonly<Record<string, number>> = { ArrowRight: 1, ArrowLeft: -1 };

/** How far an arrow key moves focus: 1, -1, or 0 for any other key. */
export const arrowStep = (key: string): number => ARROW_STEPS[key] ?? 0;

/**
 * Each button's width. A pressed one widens by borrowing from its
 * neighbours, so the row keeps its length.
 */
export function squeezedWidths(
  options: readonly ButtonGroupOption[],
  pressedIndex: number,
): number[] {
  const widths = options.map((o) => contentWidth(o.label, o.icon) + 2 * PAD);
  if (pressedIndex < 0 || options.length < 2) return widths;
  const hasLeft = pressedIndex > 0;
  const hasRight = pressedIndex < options.length - 1;
  widths[pressedIndex] += SQUEEZE;
  if (hasLeft && hasRight) {
    widths[pressedIndex - 1] -= SQUEEZE / 2;
    widths[pressedIndex + 1] -= SQUEEZE / 2;
  } else if (hasLeft) widths[pressedIndex - 1] -= SQUEEZE;
  else widths[pressedIndex + 1] -= SQUEEZE;
  return widths;
}

/** Outer ends of the row are round, inner ends tight; the chosen button is a pill. */
export function itemRadii(chosen: boolean, first: boolean, last: boolean): SideRadii {
  if (chosen) return { left: HEIGHT / 2, right: HEIGHT / 2 };
  return {
    left: first ? OUTER_RADIUS : INNER_RADIUS,
    right: last ? OUTER_RADIUS : INNER_RADIUS,
  };
}

export function drawButtonGroupItem(item: ButtonGroupItemDrawing): Bitmap {
  const m = FOCUS_MARGIN;
  const { width: w, radii, solid } = item;
  const { left, right } = radii;
  const b = new Bitmap(w + 2 * m, HEIGHT + 2 * m);
  roundSides(b, m, m, w, HEIGHT, left, right, solid ? 'fill' : 'frame');
  if (!solid && item.hovered)
    roundSides(
      b,
      m + HOVER_INSET,
      m + HOVER_INSET,
      w - 2 * HOVER_INSET,
      HEIGHT - 2 * HOVER_INSET,
      Math.max(0, left - HOVER_INSET),
      Math.max(0, right - HOVER_INSET),
      'frame',
    );
  const labelWidth = contentWidth(item.label, item.icon);
  drawContent(b, {
    label: item.label,
    icon: item.icon,
    x: m + Math.floor((w - labelWidth) / 2),
    capTop: m + Math.floor((HEIGHT - FONT_METRICS.ascent) / 2),
    ink: solid ? 0 : 1,
  });
  if (item.focusVisible) {
    const ringW = w + 2 * FOCUS_OUTSET;
    const ringH = HEIGHT + 2 * FOCUS_OUTSET;
    const ring = new Bitmap(ringW, ringH);
    roundSides(ring, 0, 0, ringW, ringH, left + FOCUS_OUTSET, right + FOCUS_OUTSET, 'frame');
    b.blit(ring, m - FOCUS_OUTSET, m - FOCUS_OUTSET);
  }
  return b;
}
