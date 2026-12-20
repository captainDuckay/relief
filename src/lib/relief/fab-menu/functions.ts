import { FOCUS_MARGIN, FONT_METRICS, PATTERNS } from '../core/constants';
import { contentWidth, drawContent, fillRoundPattern } from '../core/draw';
import { icon } from '../core/icons';
import { Bitmap } from '../core/raster';
import { FAB_SIZES } from '../fab/constants';
import { drawFab } from '../fab/functions';
import { FabMenuButtonDrawing, FabMenuItem } from './models';

const ITEM_HEIGHT = 22;
const ITEM_PAD = 9;
const ITEM_ICON_GAP = 5;
const CLOSE_RADIUS = 10;

/** Draws the FAB, or once open, the round close button it shrinks into, centred where it stood. */
export function drawFabMenuButton(button: FabMenuButtonDrawing): Bitmap {
  const { icon: glyph, size, focusVisible } = button;
  if (!button.open) return drawFab({ icon: glyph, text: '', size, focusVisible });
  const m = FOCUS_MARGIN;
  const { side } = FAB_SIZES[size];
  const b = new Bitmap(side + 2 * m, side + 2 * m);
  const c = m + side / 2;
  const cross = icon('close');
  b.disc(c, c, CLOSE_RADIUS);
  b.blit(cross, Math.round(c - cross.width / 2), Math.round(c - cross.height / 2), 'clear');
  if (focusVisible) b.ring(c, c, CLOSE_RADIUS + 2, CLOSE_RADIUS + 1);
  return b;
}

/** Draws one action of the stack: tonal at rest, solid under the pointer or keyboard. */
export function drawFabMenuItem(item: FabMenuItem, active: boolean): Bitmap {
  const m = FOCUS_MARGIN;
  const w = contentWidth(item.label, item.icon, ITEM_ICON_GAP) + 2 * ITEM_PAD;
  const b = new Bitmap(w + 2 * m, ITEM_HEIGHT + 2 * m);
  const r = ITEM_HEIGHT / 2;
  if (active) b.fillRound(m, m, w, ITEM_HEIGHT, r);
  else {
    fillRoundPattern(b, m + 1, m + 1, w - 2, ITEM_HEIGHT - 2, r - 1, PATTERNS.light);
    b.frameRound(m, m, w, ITEM_HEIGHT, r, 1);
  }
  drawContent(b, {
    label: item.label,
    icon: item.icon,
    x: m + ITEM_PAD,
    capTop: m + Math.floor((ITEM_HEIGHT - FONT_METRICS.ascent) / 2),
    ink: active ? 0 : 1,
    halo: !active,
    gap: ITEM_ICON_GAP,
  });
  return b;
}
