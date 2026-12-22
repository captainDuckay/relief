import { drawText, measureText, truncateText } from '../core/font';
import { FONT_METRICS } from '../core/constants';
import { Bitmap } from '../core/raster';

const KEYCAP_H = 14;
const KEYCAP_PAD = 3;
const KEYCAP_MIN_W = 13;
const KEYCAP_GAP = 2;
const KEYCAP_RADIUS = 3;
const ROW_H = 16;
const LABEL_GAP = 8;

export const keycapWidth = (label: string): number =>
  Math.max(KEYCAP_MIN_W, measureText(label) + KEYCAP_PAD * 2);

export const keycapsWidth = (labels: readonly string[]): number =>
  labels.reduce((w, label, i) => w + keycapWidth(label) + (i ? KEYCAP_GAP : 0), 0);

/** A key: a rounded frame with a deeper bottom edge, its legend centred. */
function drawKeycap(b: Bitmap, label: string, x: number, y: number): void {
  const w = keycapWidth(label);
  b.frameRound(x, y, w, KEYCAP_H, KEYCAP_RADIUS, 1);
  b.hline(x + KEYCAP_RADIUS - 1, y + KEYCAP_H, w - 2 * (KEYCAP_RADIUS - 1));
  const capTop = y + Math.floor((KEYCAP_H - FONT_METRICS.ascent) / 2);
  const cx = x + Math.floor((w - measureText(label)) / 2);
  drawText(b, label, cx, capTop);
}

/** A row of the shortcut help: what it does on the left, its keys on the right. */
export function shortcutRowBitmap(
  width: number,
  label: string,
  keycaps: readonly string[],
): Bitmap {
  const b = new Bitmap(width, ROW_H);
  const capsW = keycapsWidth(keycaps);
  const capsX = width - capsW - 1;
  const capTop = Math.floor((ROW_H - FONT_METRICS.ascent) / 2) - 1;
  drawText(b, truncateText(label, capsX - LABEL_GAP), 0, capTop);
  let x = capsX;
  for (const cap of keycaps) {
    drawKeycap(b, cap, x, 0);
    x += keycapWidth(cap) + KEYCAP_GAP;
  }
  return b;
}
