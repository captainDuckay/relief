import { FOCUS_MARGIN, PATTERNS } from '../core/constants';
import { dither, haloIcon, patternIn } from '../core/draw';
import { icon } from '../core/icons';
import { Bitmap } from '../core/raster';
import { IconButtonDrawing } from './models';

const DIAMETER = 20;

/** Draws a round icon button. A filled toggle shows its "off" state as an outline. */
export function drawIconButton(button: IconButtonDrawing): Bitmap {
  const m = FOCUS_MARGIN;
  const size = DIAMETER + 2 * m;
  const b = new Bitmap(size, size);
  const c = m + DIAMETER / 2;
  const r = DIAMETER / 2;
  const { variant } = button;
  const pressed = button.pressed && !button.disabled;
  const solid =
    pressed || (variant === 'filled' ? button.selected !== false : button.selected === true);
  const glyph = icon(button.icon);
  const ix = m + (DIAMETER - glyph.width) / 2;
  const iy = m + (DIAMETER - glyph.height) / 2;
  const dusted = variant === 'tonal' || (variant === 'standard' && button.hovered);

  if (solid) {
    b.disc(c, c, r);
    b.blit(glyph, ix, iy, 'clear');
  } else {
    if (variant === 'outlined' || variant === 'filled') b.ring(c, c, r, r - 1);
    if (dusted) {
      const face = new Bitmap(size, size).disc(c, c, r - (variant === 'tonal' ? 1 : 0));
      b.blit(patternIn(face, PATTERNS.light), 0, 0);
      if (variant === 'tonal') b.ring(c, c, r, r - 1);
      haloIcon(b, button.icon, ix, iy);
    } else {
      b.blit(glyph, ix, iy);
    }
  }
  if (button.disabled) dither(b, 0, 0, size, size);
  if (button.focusVisible) b.ring(c, c, r + 2, r + 1);
  return b;
}
