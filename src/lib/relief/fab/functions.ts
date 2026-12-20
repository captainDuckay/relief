import { FOCUS_MARGIN, FONT_METRICS, ICON_SIZE } from '../core/constants';
import { drawContent, focusRing } from '../core/draw';
import { measureText } from '../core/font';
import { Bitmap } from '../core/raster';
import { FAB_SIZES } from './constants';
import { FabDrawing } from './models';

const LABEL_GAP = 5;
const EXTENDED_TRAILING_PAD = 2;

/** Draws a FAB: a solid square with the icon knocked out, extended by its text. */
export function drawFab(fab: FabDrawing): Bitmap {
  const m = FOCUS_MARGIN;
  const { side, radius } = FAB_SIZES[fab.size];
  const { text } = fab;
  const pad = Math.floor((side - ICON_SIZE) / 2);
  const w = text
    ? pad + ICON_SIZE + LABEL_GAP + measureText(text) + pad + EXTENDED_TRAILING_PAD
    : side;
  const b = new Bitmap(w + 2 * m, side + 2 * m);
  b.fillRound(m, m, w, side, radius);
  drawContent(b, {
    label: text,
    icon: fab.icon,
    x: m + pad,
    capTop: m + Math.floor((side - FONT_METRICS.ascent) / 2),
    ink: 0,
    gap: LABEL_GAP,
  });
  if (fab.focusVisible) focusRing(b, m, m, w, side, radius);
  return b;
}
