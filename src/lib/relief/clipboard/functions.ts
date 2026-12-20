import { dither } from '../core/draw';
import { drawText } from '../core/font';
import { FONT_METRICS, ICON_SIZE, PATTERNS } from '../core/constants';
import { icon } from '../core/icons';
import { Bitmap } from '../core/raster';
import { ClipboardContents, ClipboardItem } from './models';

const plural = (n: number, one: string, many: string): string => `${n} ${n === 1 ? one : many}`;

/** A sentence about what is on the clipboard: `2 items, cut from Documents.` */
export function describeContents(
  contents: ClipboardContents | null,
  sourceLabel = contents?.source ?? '',
): string {
  if (!contents?.items.length) return 'The clipboard is empty.';
  const what =
    contents.items.length === 1
      ? contents.items[0].label
      : plural(contents.items.length, 'item', 'items');
  const how = contents.mode === 'cut' ? 'cut' : 'copied';
  return sourceLabel ? `${what}, ${how} from ${sourceLabel}.` : `${what}, ${how}.`;
}

const ENTRY_H = 16;
const ENTRY_PAD = 4;
const ENTRY_GAP = 5;
/** Where the kind column starts, as a share of the row. */
const KIND_AT = 0.6;

/** A row of the clipboard viewer: icon, name, and its kind dithered at the right. */
export function entryBitmap(width: number, item: ClipboardItem, cut: boolean): Bitmap {
  const b = new Bitmap(width, ENTRY_H);
  const capTop = Math.floor((ENTRY_H - FONT_METRICS.ascent) / 2);
  let x = ENTRY_PAD;
  if (item.icon) {
    b.blit(icon(item.icon), x, Math.floor((ENTRY_H - ICON_SIZE) / 2));
    x += ICON_SIZE + ENTRY_GAP;
  }
  const kindX = Math.round(width * KIND_AT);
  drawText(b, item.label, x, capTop, { clipRight: item.kind ? kindX - ENTRY_GAP : width });
  if (cut) dither(b, 0, 0, kindX, ENTRY_H);
  if (item.kind) {
    drawText(b, item.kind, kindX, capTop, { clipRight: width });
    dither(b, kindX, 0, width - kindX, ENTRY_H, PATTERNS.dark);
  }
  return b;
}
