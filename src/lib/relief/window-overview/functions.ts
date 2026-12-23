import { bigIcon } from '../core/big-icons';
import { BIG_ICON_SIZE, FONT_METRICS } from '../core/constants';
import { drawText, measureText, truncateText } from '../core/font';
import { Bitmap } from '../core/raster';
import { matchesSearch } from '../preferences/functions';
import {
  CARD_BAR_TILES,
  CARD_HEIGHT_TILES,
  CARD_WIDTH_TILES,
  CLOSE_BOX_INSET_TILES,
  CLOSE_BOX_TILES,
  NAME_TOP_TILES,
} from './constants';
import { OverviewWindow, WindowCardFace } from './models';

const NAME_PADDING = 3;
const NAME_HEIGHT = FONT_METRICS.ascent + 2 * NAME_PADDING;
/** Rows the name's tails reach below its band. */
const TAIL_ROOM = 1;
const STRIPE_SPACING = 2;

/** The windows a search finds, by title or keyword, in the order they were given. */
export const foundWindows = (
  windows: readonly OverviewWindow[],
  query: string,
): readonly OverviewWindow[] =>
  windows.filter(({ label, keywords = [] }) => matchesSearch({ label, keywords }, query));

/** The card that is gone to when the one at `at` closes, of `count` that are left. */
export const afterClosing = (at: number, count: number): number => Math.min(at, count - 1);

/** Where the picture lies in the small window, in tiles. */
export const cardPicture = (): { readonly x: number; readonly y: number } => ({
  x: (CARD_WIDTH_TILES - BIG_ICON_SIZE) / 2,
  y: CARD_BAR_TILES + Math.floor((CARD_HEIGHT_TILES - CARD_BAR_TILES - BIG_ICON_SIZE) / 2),
});

/** A small window with its title beneath; the chosen one has a striped title bar and an inverted title. */
export function drawWindowCard({ icon, label, chosen }: WindowCardFace): Bitmap {
  const [width, height] = [CARD_WIDTH_TILES, CARD_HEIGHT_TILES];
  const bitmap = new Bitmap(width, NAME_TOP_TILES + NAME_HEIGHT + TAIL_ROOM);
  bitmap
    .frameRect(0, 0, width - 1, height - 1)
    .vline(width - 1, 1, height - 1)
    .hline(1, height - 1, width - 1)
    .hline(1, CARD_BAR_TILES - 1, width - 3);
  if (chosen) {
    const from = 2 * CLOSE_BOX_INSET_TILES + CLOSE_BOX_TILES;
    for (let y = CLOSE_BOX_INSET_TILES; y < CARD_BAR_TILES - 2; y += STRIPE_SPACING) {
      bitmap.hline(from, y, width - from - CLOSE_BOX_INSET_TILES - 1);
    }
  }
  drawCloseBox(bitmap);
  const picture = cardPicture();
  if (icon) bitmap.blit(bigIcon(icon, false), picture.x, picture.y);
  drawName(bitmap, label, chosen);
  return bitmap;
}

function drawCloseBox(bitmap: Bitmap): void {
  const at = CLOSE_BOX_INSET_TILES;
  bitmap.frameRect(at, at, CLOSE_BOX_TILES, CLOSE_BOX_TILES);
}

function drawName(bitmap: Bitmap, label: string, chosen: boolean): void {
  const name = truncateText(label, bitmap.width - 2 * NAME_PADDING);
  const width = measureText(name);
  const x = Math.floor((bitmap.width - width) / 2);
  if (chosen) {
    bitmap.fillRect(x - NAME_PADDING, NAME_TOP_TILES, width + 2 * NAME_PADDING, NAME_HEIGHT);
  }
  drawText(bitmap, name, x, NAME_TOP_TILES + NAME_PADDING, { ink: chosen ? 0 : 1 });
}
