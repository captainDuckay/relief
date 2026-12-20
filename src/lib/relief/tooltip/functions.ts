import { FONT_METRICS } from '../core/constants';
import { drawText, measureText } from '../core/font';
import { Bitmap } from '../core/raster';
import { TooltipDrawing } from './models';
import { TooltipAlign } from './types';

const PAD_X = 5;
const PAD_Y = 2;
const TEXT_TOP = 3;
const RADIUS = 3;
const POINT_HEIGHT = 3;

const POINT_X: Record<TooltipAlign, (bubbleWidth: number, anchorWidth: number) => number> = {
  center: (bubbleWidth) => Math.floor(bubbleWidth / 2),
  start: (_, anchorWidth) => Math.floor(anchorWidth / 2),
  end: (bubbleWidth, anchorWidth) => bubbleWidth - Math.floor(anchorWidth / 2),
};

/** Draws the text knocked out of a solid block, with a three-pixel point below it. */
export function drawTooltip(tooltip: TooltipDrawing): Bitmap {
  const w = measureText(tooltip.text) + 2 * PAD_X;
  const h = FONT_METRICS.glyphHeight + 2 * PAD_Y;
  const cx = POINT_X[tooltip.align](w, tooltip.anchorWidth);
  const b = new Bitmap(w, h + POINT_HEIGHT).fillRound(0, 0, w, h, RADIUS);
  drawText(b, tooltip.text, PAD_X, TEXT_TOP, { ink: 0 });
  b.hline(cx - 2, h, 5)
    .hline(cx - 1, h + 1, 3)
    .set(cx, h + 2);
  return b;
}
