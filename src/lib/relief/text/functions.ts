import { FONT_METRICS, PATTERNS } from '../core/constants';
import { drawText, measureText, wrapText } from '../core/font';
import { magnify } from '../core/functions';
import { Bitmap } from '../core/raster';
import { TextBlock } from './models';
import { TextAlign } from './types';

/** Extra pixels around inverse text, so the solid block frames it. */
const INVERSE_PADDING = 3;
/** Room kept after a line for the caret of a typing animation. */
const CARET_ROOM = 4;
const CARET_GAP = 2;

const ALIGN_OFFSET: Readonly<Record<TextAlign, (free: number) => number>> = {
  start: () => 0,
  center: (free) => Math.floor(free / 2),
  end: (free) => free,
};

/**
 * The width text wraps at, in pixels. Filling text wraps at the tiles it is
 * given, never past `maxWidth` if that is set; magnified glyphs take more
 * room each, so they wrap at a fraction of it.
 */
export function wrapWidth(
  maxWidth: number,
  fill: boolean,
  availableTiles: number,
  magnification: number,
): number {
  const scale = Math.max(1, Math.floor(magnification));
  const room = fill ? Math.floor(availableTiles / scale) : 0;
  if (room <= 0) return maxWidth;
  return maxWidth > 0 ? Math.min(room, maxWidth) : room;
}

/** Sets a block of text in Relief Sans on a bitmap sized to fit it. */
export function drawTextBlock(block: TextBlock): Bitmap {
  const { text, wrapWidth: width, inverse } = block;
  const lines = width > 0 ? wrapText(text, width) : text.split('\n');
  const pad = block.padding + (inverse ? INVERSE_PADDING : 0);
  const caretRoom = block.caret || block.visibleChars >= 0 ? CARET_ROOM : 0;
  const contentWidth =
    width > 0 ? width : Math.max(1, ...lines.map((l) => measureText(l))) + caretRoom;
  const lineCount = Math.max(1, lines.length);
  const height = (lineCount - 1) * FONT_METRICS.lineHeight + FONT_METRICS.glyphHeight + 2 * pad;
  const bitmap = new Bitmap(contentWidth + 2 * pad, height);
  const ink = inverse ? 0 : 1;
  if (inverse) bitmap.fillRect(0, 0, bitmap.width, bitmap.height);

  let budget = block.visibleChars < 0 ? Infinity : block.visibleChars;
  let caretAt: [number, number] = [pad, pad];
  lines.forEach((line, i) => {
    if (budget < 0) return;
    const shown = line.slice(0, Math.max(0, Math.min(line.length, budget)));
    budget -= line.length + 1;
    const x = pad + ALIGN_OFFSET[block.align](contentWidth - measureText(line));
    const y = pad + i * FONT_METRICS.lineHeight;
    const end = drawText(bitmap, shown, x, y, {
      ink,
      underline: block.underline && shown === line,
    });
    caretAt = [shown.length ? end + CARET_GAP : x, y];
  });
  if (block.caret) {
    bitmap.fillRect(caretAt[0], caretAt[1] - 1, 1, FONT_METRICS.glyphHeight + 1, ink);
  }
  if (block.secondary && !inverse) {
    bitmap.maskPattern(0, 0, bitmap.width, bitmap.height, PATTERNS.dark);
  }
  return magnify(bitmap, block.magnify);
}
