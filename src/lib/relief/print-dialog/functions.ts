import { PATTERNS } from '../core/constants';
import { Bitmap } from '../core/raster';
import { MAX_COPIES } from './constants';
import { PrintPreview } from './models';

const SHEET = { short: 44, long: 62 } as const;
/** How far each sheet of a pile shows from under the one on top. */
const PILE_STEP = 3;
const PILE_LIMIT = 4;
const PREVIEW_SIDE = SHEET.long + (PILE_LIMIT - 1) * PILE_STEP;
const PAGE_MARGIN = 6;
const LINE_STEP = 4;
const CORNER = 9;

/**
 * The pages a range such as "1-3, 5" means, each once and in order. Null when
 * it is not a range, or names a page that is not there.
 */
export function parsePages(range: string, total: number): number[] | null {
  const parts = range.split(',').map((part) => part.trim());
  const pages = new Set<number>();
  for (const part of parts) {
    const [, first, last = first] = /^(\d+)(?:\s*[-–]\s*(\d+))?$/.exec(part) ?? [];
    const [from, to] = [Number(first), Number(last)];
    if (!first || from < 1 || to > total || from > to) return null;
    for (let page = from; page <= to; page++) pages.add(page);
  }
  return [...pages].sort((a, b) => a - b);
}

/** Every copy starts on a sheet of its own. */
export const sheetCount = (pages: number, copies: number, twoSided: boolean): number =>
  Math.ceil(pages / (twoSided ? 2 : 1)) * copies;

export const sheetLabel = (sheets: number): string =>
  sheets === 1 ? '1 sheet' : `${sheets} sheets`;

export const changedCopies = (copies: number, by: number): number =>
  Math.min(MAX_COPIES, Math.max(1, copies + by));

/** The top sheet with its text, on the pile that will come out of the printer. */
export function drawPrintPreview({ landscape, sheets, twoSided }: PrintPreview): Bitmap {
  const b = new Bitmap(PREVIEW_SIDE, PREVIEW_SIDE);
  const [width, height] = landscape ? [SHEET.long, SHEET.short] : [SHEET.short, SHEET.long];
  const under = Math.min(PILE_LIMIT, Math.max(1, sheets)) - 1;
  const pile = under * PILE_STEP;
  const left = Math.floor((PREVIEW_SIDE - width - pile) / 2);
  const top = Math.floor((PREVIEW_SIDE - height - pile) / 2);
  for (let sheet = under; sheet >= 0; sheet--) {
    const [x, y] = [left + sheet * PILE_STEP, top + sheet * PILE_STEP];
    b.fillRect(x, y, width, height, 0);
    b.frameRect(x, y, width, height, 1);
  }
  if (!sheets) return b;
  const textWidth = width - 2 * PAGE_MARGIN;
  b.fillRect(left + PAGE_MARGIN, top + PAGE_MARGIN, Math.floor(textWidth / 2), 2);
  for (let y = PAGE_MARGIN + 6; y < height - PAGE_MARGIN; y += LINE_STEP) {
    const lastOfParagraph = (y - PAGE_MARGIN - 6) % (LINE_STEP * 5) === LINE_STEP * 4;
    b.hline(left + PAGE_MARGIN, top + y, lastOfParagraph ? textWidth - 12 : textWidth);
  }
  if (twoSided) turnCorner(b, left + width, top + height);
  return b;
}

/** The corner of the top sheet, turned over to show that there is something behind. */
function turnCorner(b: Bitmap, right: number, bottom: number): void {
  const [x, y] = [right - CORNER, bottom - CORNER];
  b.fillRect(x - 1, y - 1, CORNER, CORNER, 0);
  b.fillPattern(x, y, CORNER, CORNER, PATTERNS.gray);
  for (let step = 0; step < CORNER; step++) {
    b.fillRect(x + CORNER - step, y + step, step, 1, 0);
    b.set(x + CORNER - 1 - step, y + step);
  }
  b.hline(x, y, CORNER);
  b.vline(x, y, CORNER);
}
