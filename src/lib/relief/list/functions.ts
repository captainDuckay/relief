import { FONT_METRICS, ICON_SIZE, PATTERNS } from '../core/constants';
import { dither } from '../core/draw';
import { drawText, measureText } from '../core/font';
import { ICON_NAMES, IconName, icon } from '../core/icons';
import { Bitmap } from '../core/raster';
import { ListItemAppearance } from './models';

const ONE_LINE_H = 22;
const TWO_LINE_H = 34;
const PAD_X = 8;
const RADIUS = 4;
const TWO_LINE_HEAD_TOP = 6;
const LINE_PITCH = 13;

/** A list item's height in tiles: taller with a line of supporting text. */
export function listItemHeight(hasSupporting: boolean): number {
  return hasSupporting ? TWO_LINE_H : ONE_LINE_H;
}

function isIconName(name: string): name is IconName {
  return (ICON_NAMES as readonly string[]).includes(name);
}

function trailingGlyph(trailing: string): IconName | null {
  if (trailing === 'chevron') return 'chevron-right';
  return isIconName(trailing) ? trailing : null;
}

/**
 * A list item: an optional icon, a headline, optional supporting text dimmed
 * with a dither, and a chevron, icon or short value at the end. Selected or
 * pressed it is a solid rounded bar with the content cut out of it.
 */
export function drawListItem(item: ListItemAppearance): Bitmap {
  const { width: w, headline, supporting, trailing, highlighted: on } = item;
  const h = listItemHeight(!!supporting);
  const b = new Bitmap(w, h);
  if (on) b.fillRound(0, 0, w, h - 1, RADIUS);
  else if (item.hovered) b.fillPattern(1, 1, w - 2, h - 3, PATTERNS.dust);
  if (item.focusVisible) b.frameRound(0, 0, w, h - 1, RADIUS, 1, on ? 0 : 1);
  const ink = on ? 0 : 1;
  const blitMode = on ? 'clear' : 'or';
  const iconTop = Math.floor((h - 1 - ICON_SIZE) / 2);
  const capTop = Math.floor((h - 1 - FONT_METRICS.ascent) / 2);
  let x = PAD_X;
  if (item.icon) {
    b.blit(icon(item.icon), x, iconTop, blitMode);
    x += ICON_SIZE + PAD_X;
  }
  const glyph = trailingGlyph(trailing);
  const trailingW = glyph ? ICON_SIZE : trailing ? measureText(trailing) : 0;
  const right = w - PAD_X - (trailingW ? trailingW + PAD_X : 0);
  const headTop = supporting ? TWO_LINE_HEAD_TOP : capTop;
  drawText(b, headline, x, headTop, { ink, clipRight: right });
  if (supporting) {
    const supportingTop = headTop + LINE_PITCH;
    drawText(b, supporting, x, supportingTop, { ink, clipRight: right });
    if (!on) dither(b, x, supportingTop, right - x, FONT_METRICS.glyphHeight, PATTERNS.dark);
  }
  if (trailing) {
    const trailingX = w - PAD_X - trailingW;
    if (glyph) {
      b.blit(icon(glyph), trailingX, iconTop, blitMode);
    } else {
      drawText(b, trailing, trailingX, capTop, { ink });
      if (!on) dither(b, trailingX, 0, trailingW, h, PATTERNS.dark);
    }
  }
  if (item.divider && !on) b.dottedHline(x, h - 1, w - x);
  return b;
}
