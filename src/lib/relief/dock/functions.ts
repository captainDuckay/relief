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

const ATTENTION_BAR_WIDTH = 23;

/** What stands beneath the icon: a bar when the app asks for attention, a dot while it runs. */
const markWidth = ({ running, attention }: DockItem): number =>
  attention ? ATTENTION_BAR_WIDTH : running ? RUNNING_DOT_SIZE : 0;

/** What a screen reader calls the item. */
export const dockItemLabel = ({ label, running, attention }: DockItem): string =>
  [label, running && 'running', attention && 'asks for attention'].filter(Boolean).join(', ');

/** The item's icon, unless the program brings its own picture, with its mark beneath it. */
export function drawDockIcon(item: DockItem): Bitmap {
  const bitmap = new Bitmap(ITEM_WIDTH, ITEM_HEIGHT);
  if (!item.picture) bitmap.blit(bigIcon(item.icon), ICON_MARGIN, 0);
  const mark = markWidth(item);
  bitmap.fillRect(
    ITEM_WIDTH / 2 - Math.floor(mark / 2),
    ITEM_HEIGHT - RUNNING_DOT_SIZE,
    mark,
    RUNNING_DOT_SIZE,
  );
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
