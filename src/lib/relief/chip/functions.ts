import { FOCUS_MARGIN, FONT_METRICS } from '../core/constants';
import { contentInk, contentWidth, dither, drawContent, focusRing } from '../core/draw';
import { IconName } from '../core/icons';
import { Bitmap } from '../core/raster';
import { ChipDrawing } from './models';

const HEIGHT = 16;
const PAD = 6;
const RADIUS = 4;
const ICON_GAP = 3;
/** An icon sits this much closer to the leading edge than a label would. */
const ICON_PULL = 2;

/** Draws a filter chip. Pressing previews the other state; selected shows a tick. */
export function drawChip(chip: ChipDrawing): Bitmap {
  const m = FOCUS_MARGIN;
  const iconName: IconName | null = chip.selected ? 'check' : chip.icon;
  const w = contentWidth(chip.label, iconName, ICON_GAP) + 2 * PAD;
  const b = new Bitmap(w + 2 * m, HEIGHT + 2 * m);
  const solid = chip.selected !== chip.pressed;
  if (solid) b.fillRound(m, m, w, HEIGHT, RADIUS);
  else b.frameRound(m, m, w, HEIGHT, RADIUS, 1);
  if (chip.disabled) dither(b, 0, 0, b.width, b.height);
  drawContent(b, {
    label: chip.label,
    icon: iconName,
    x: m + PAD - (iconName ? ICON_PULL : 0),
    capTop: m + Math.floor((HEIGHT - FONT_METRICS.ascent) / 2),
    ink: solid ? 0 : contentInk(chip.disabled),
    gap: ICON_GAP,
  });
  if (chip.focusVisible) focusRing(b, m, m, w, HEIGHT, RADIUS);
  return b;
}
