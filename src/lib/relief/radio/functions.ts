import { FOCUS_MARGIN, FONT_METRICS, PATTERNS } from '../core/constants';
import { contentInk, dither, patternIn } from '../core/draw';
import { drawText, measureText } from '../core/font';
import { Bitmap } from '../core/raster';
import { RadioOptionDrawing } from './models';

const DOT = 12;
const CHECKED_DOT_RADIUS = 3.3;
const LABEL_GAP = 6;

/** Draws one choice: a ring, filled with a dot when chosen, and its label. */
export function drawRadioOption(option: RadioOptionDrawing): Bitmap {
  const m = FOCUS_MARGIN;
  const textW = LABEL_GAP + measureText(option.label);
  const b = new Bitmap(m + DOT + textW + m, m + DOT + m);
  const c = m + DOT / 2;
  const r = DOT / 2;
  b.ring(c, c, r, r - 1);
  if (option.checked) b.disc(c, c, CHECKED_DOT_RADIUS);
  else if (option.pressed) {
    b.blit(patternIn(new Bitmap(b.width, b.height).disc(c, c, r - 1), PATTERNS.gray), 0, 0);
  }
  if (option.disabled) dither(b, 0, 0, b.width, b.height);
  drawText(b, option.label, m + DOT + LABEL_GAP, m + (DOT - FONT_METRICS.ascent) / 2, {
    ink: contentInk(option.disabled),
  });
  if (option.focusVisible) b.ring(c, c, r + 2, r + 1);
  return b;
}
