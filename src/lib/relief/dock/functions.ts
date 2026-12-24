import { bigIcon } from '../core/big-icons';
import { BIG_ICON_SIZE, FONT_METRICS } from '../core/constants';
import { drawText, measureText } from '../core/font';
import { Bitmap } from '../core/raster';
import { DockItem } from './models';

const ICON_MARGIN = 2;
const ITEM_WIDTH = BIG_ICON_SIZE + 2 * ICON_MARGIN;
const ITEM_HEIGHT = BIG_ICON_SIZE + 6;
const RUNNING_DOT_SIZE = 3;
const NAME_PADDING = 5;
const NAME_PADDING_TOP = 4;
const NAME_HEIGHT = FONT_METRICS.ascent + 2 * NAME_PADDING_TOP;
const NAME_CORNER_RADIUS = 4;

/** The item's icon, with a dot beneath it while it runs. */
export function drawDockIcon(item: DockItem): Bitmap {
  const bitmap = new Bitmap(ITEM_WIDTH, ITEM_HEIGHT);
  bitmap.blit(bigIcon(item.icon), ICON_MARGIN, 0);
  if (item.running) {
    bitmap.fillRect(
      ITEM_WIDTH / 2 - 1,
      ITEM_HEIGHT - RUNNING_DOT_SIZE,
      RUNNING_DOT_SIZE,
      RUNNING_DOT_SIZE,
    );
  }
  return bitmap;
}

/** The item's name in an inverse bubble, an even number of tiles wide so it centres on the grid. */
export function drawDockName(label: string): Bitmap {
  const textWidth = measureText(label);
  const width = textWidth + (textWidth % 2) + 2 * NAME_PADDING;
  const bitmap = new Bitmap(width, NAME_HEIGHT);
  bitmap.fillRound(0, 0, width, NAME_HEIGHT, NAME_CORNER_RADIUS);
  drawText(bitmap, label, NAME_PADDING, NAME_PADDING_TOP, { ink: 0 });
  return bitmap;
}
