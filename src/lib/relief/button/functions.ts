import { FOCUS_MARGIN, FONT_METRICS, ICON_SIZE, PATTERNS } from '../core/constants';
import {
  contentInk,
  contentWidth,
  dither,
  drawContent,
  fillRoundPattern,
  focusRing,
} from '../core/draw';
import { Bitmap } from '../core/raster';
import { BUTTON_SIZES } from './constants';
import { ButtonDrawing } from './models';

const TEXT_VARIANT_PAD_TRIM = 4;
const TEXT_VARIANT_MIN_PAD = 4;
/** An icon is taller than the caps; it overhangs them equally above and below. */
const ICON_OVERHANG = (ICON_SIZE - FONT_METRICS.ascent) / 2;

/** Draws a push button. Pressing inverts it: whatever was outlined becomes solid. */
export function drawButton(button: ButtonDrawing): Bitmap {
  const { height, pad, radius } = BUTTON_SIZES[button.size];
  const { label, variant, icon } = button;
  const m = FOCUS_MARGIN;
  const labelWidth = contentWidth(label, icon);
  const iconOnly = !!icon && !label;
  const iconTop = m + Math.floor((height - ICON_SIZE) / 2);
  const sidePad = iconOnly
    ? iconTop - m
    : variant === 'text'
      ? Math.max(TEXT_VARIANT_MIN_PAD, pad - TEXT_VARIANT_PAD_TRIM)
      : pad;
  const w = labelWidth + 2 * sidePad;
  const b = new Bitmap(w + 2 * m, height + 2 * m);
  const capTop = m + Math.floor((height - FONT_METRICS.ascent) / 2);
  const solid = variant === 'filled' || (button.pressed && !button.disabled);

  if (solid) {
    b.fillRound(m, m, w, height, radius);
  } else if (variant !== 'text') {
    b.frameRound(m, m, w, height, radius, 1);
    if (variant === 'tonal')
      fillRoundPattern(b, m + 1, m + 1, w - 2, height - 2, radius - 1, PATTERNS.light);
  }
  if (button.disabled) dither(b, 0, 0, b.width, b.height);
  drawContent(b, {
    label,
    icon,
    x: m + sidePad,
    capTop: iconOnly ? iconTop + ICON_OVERHANG : capTop,
    ink: solid ? 0 : contentInk(button.disabled),
    halo: variant === 'tonal' && !solid,
  });
  if (variant === 'text' && button.hovered && !solid) {
    b.dottedHline(m + sidePad, capTop + FONT_METRICS.glyphHeight, labelWidth);
  }
  if (button.focusVisible) focusRing(b, m, m, w, height, radius);
  return b;
}
