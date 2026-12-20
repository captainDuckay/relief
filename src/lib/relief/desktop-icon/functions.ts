import { bigIcon } from '../core/big-icons';
import { BIG_ICON_SIZE, FONT_METRICS } from '../core/constants';
import { drawText, measureText } from '../core/font';
import { Bitmap } from '../core/raster';
import { DesktopIconFace } from './models';

const WIDTH = 76;
const LABEL_PADDING = 3;
const LABEL_HEIGHT = FONT_METRICS.ascent + 2 * LABEL_PADDING;
const LABEL_TOP = BIG_ICON_SIZE + 3;
const FOCUS_RING_GAP = 2;

/** The picture with its name beneath; selected, both invert. */
export function drawDesktopIcon({ icon, label, selected, focusVisible }: DesktopIconFace): Bitmap {
  const bitmap = new Bitmap(WIDTH, LABEL_TOP + LABEL_HEIGHT);
  bitmap.blit(bigIcon(icon, selected), (WIDTH - BIG_ICON_SIZE) / 2, 0);
  const labelWidth = Math.min(measureText(label), WIDTH - 2 * LABEL_PADDING);
  const labelX = Math.floor((WIDTH - labelWidth) / 2);
  if (selected) {
    bitmap.fillRect(
      labelX - LABEL_PADDING,
      LABEL_TOP,
      labelWidth + 2 * LABEL_PADDING,
      LABEL_HEIGHT,
    );
  }
  drawText(bitmap, label, labelX, LABEL_TOP + LABEL_PADDING, {
    ink: selected ? 0 : 1,
    clipLeft: labelX,
    clipRight: labelX + labelWidth,
  });
  if (focusVisible) {
    const ring = LABEL_PADDING + FOCUS_RING_GAP;
    bitmap.frameRect(
      labelX - ring,
      LABEL_TOP - FOCUS_RING_GAP,
      labelWidth + 2 * ring,
      LABEL_HEIGHT + 2 * FOCUS_RING_GAP,
      1,
    );
  }
  return bitmap;
}
