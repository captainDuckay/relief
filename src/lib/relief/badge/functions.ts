import { MICRO_HEIGHT } from '../core/constants';
import { drawMicro, measureMicro } from '../core/font';
import { Bitmap } from '../core/raster';

const DOT_DIAMETER = 6;
const PILL_PAD = 2;
const PILL_RADIUS = 3;

/** The count as shown: empty for a plain dot, capped at `max` with a plus. */
export function badgeText(count: number | null, max: number): string {
  if (count === null) return '';
  return count > max ? `${max}+` : `${count}`;
}

/** Draws a plain dot for empty text, else the text knocked out of a solid pill. */
export function drawBadge(text: string): Bitmap {
  if (!text)
    return new Bitmap(DOT_DIAMETER, DOT_DIAMETER).disc(
      DOT_DIAMETER / 2,
      DOT_DIAMETER / 2,
      DOT_DIAMETER / 2,
    );
  const textW = measureMicro(text);
  const h = MICRO_HEIGHT + 2 * PILL_PAD;
  const w = Math.max(h, textW + 2 * PILL_PAD);
  const b = new Bitmap(w, h).fillRound(0, 0, w, h, PILL_RADIUS);
  drawMicro(b, text, Math.floor((w - textW) / 2), PILL_PAD, 0);
  return b;
}
