import { FOCUS_MARGIN, FONT_METRICS, PATTERNS } from '../core/constants';
import { contentInk, dither, focusRing } from '../core/draw';
import { drawText, measureText } from '../core/font';
import { Bitmap } from '../core/raster';
import { CheckboxDrawing } from './models';

/** An 8×6 tick with 2-pixel strokes, knocked out of the filled box. */
const TICK = Bitmap.fromRows([
  '......##',
  '.....###',
  '##..###.',
  '######..',
  '.####...',
  '..##....',
]);
const TICK_LEFT = 2;
const TICK_TOP = 3;
const BOX = 12;
const BOX_RADIUS = 2;
const DASH_INSET = 3;
const DASH_HEIGHT = 2;
const LABEL_GAP = 6;

/** Draws a checkbox and its label. Indeterminate shows a dash in place of the tick. */
export function drawCheckbox(checkbox: CheckboxDrawing): Bitmap {
  const m = FOCUS_MARGIN;
  const { label } = checkbox;
  const textW = label ? LABEL_GAP + measureText(label) : 0;
  const b = new Bitmap(m + BOX + textW + m, m + BOX + m);
  if (checkbox.checked || checkbox.indeterminate) {
    b.fillRound(m, m, BOX, BOX, BOX_RADIUS);
    if (checkbox.indeterminate)
      b.fillRect(m + DASH_INSET, m + (BOX - DASH_HEIGHT) / 2, BOX - 2 * DASH_INSET, DASH_HEIGHT, 0);
    else b.blit(TICK, m + TICK_LEFT, m + TICK_TOP, 'clear');
  } else {
    b.frameRound(m, m, BOX, BOX, BOX_RADIUS, 1);
    if (checkbox.pressed) b.fillPattern(m + 1, m + 1, BOX - 2, BOX - 2, PATTERNS.gray);
  }
  if (checkbox.disabled) dither(b, 0, 0, b.width, b.height);
  if (label)
    drawText(b, label, m + BOX + LABEL_GAP, m + (BOX - FONT_METRICS.ascent) / 2, {
      ink: contentInk(checkbox.disabled),
    });
  if (checkbox.focusVisible) focusRing(b, m, m, BOX, BOX, BOX_RADIUS);
  return b;
}
