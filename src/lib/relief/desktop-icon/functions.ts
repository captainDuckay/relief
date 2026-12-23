import { bigIcon } from '../core/big-icons';
import { BIG_ICON_SIZE, FONT_METRICS } from '../core/constants';
import { drawText, measureText, textRise, truncateText, wrapText } from '../core/font';
import { Bitmap } from '../core/raster';
import { DesktopIconFace } from './models';

const WIDTH = 76;
const LABEL_PADDING = 3;
const LABEL_HEIGHT = FONT_METRICS.ascent + 2 * LABEL_PADDING;
const LABEL_TOP = BIG_ICON_SIZE + 3;
const LINE_HEIGHT = FONT_METRICS.glyphHeight + 1;
const FOCUS_RING_GAP = 2;

/** The name in at most `most` lines; what is left over ends the last one in an ellipsis. */
export function nameLines(name: string, most: number): readonly string[] {
  const room = WIDTH - 2 * LABEL_PADDING;
  if (most <= 1) return [truncateText(name, room)];
  const lines = wrapText(name, room);
  if (lines.length <= most) return lines;
  return [...lines.slice(0, most - 1), truncateText(lines.slice(most - 1).join(' '), room)];
}

/** The picture with its name beneath; selected, both invert. */
export function drawDesktopIcon(face: DesktopIconFace): Bitmap {
  const { icon, selected, focusVisible } = face;
  const lines = nameLines(face.label, face.labelLines);
  const rise = textRise(face.label);
  const lineHeight = LINE_HEIGHT + 2 * rise;
  const labelHeight = LABEL_HEIGHT + 2 * rise + (lines.length - 1) * lineHeight;
  const bitmap = new Bitmap(WIDTH, LABEL_TOP + labelHeight);
  if (icon) bitmap.blit(bigIcon(icon, selected), (WIDTH - BIG_ICON_SIZE) / 2, 0);
  const labelWidth = Math.max(...lines.map(measureText));
  const labelX = Math.floor((WIDTH - labelWidth) / 2);
  if (selected) {
    bitmap.fillRect(labelX - LABEL_PADDING, LABEL_TOP, labelWidth + 2 * LABEL_PADDING, labelHeight);
  }
  lines.forEach((line, row) => {
    const x = Math.floor((WIDTH - measureText(line)) / 2);
    const y = LABEL_TOP + LABEL_PADDING + rise + row * lineHeight;
    drawText(bitmap, line, x, y, { ink: selected ? 0 : 1 });
  });
  if (focusVisible) {
    const ring = LABEL_PADDING + FOCUS_RING_GAP;
    bitmap.frameRect(
      labelX - ring,
      LABEL_TOP - FOCUS_RING_GAP,
      labelWidth + 2 * ring,
      labelHeight + 2 * FOCUS_RING_GAP,
      1,
    );
  }
  return bitmap;
}
