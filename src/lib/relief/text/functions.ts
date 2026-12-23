import { FONT_METRICS } from '../core/constants';
import {
  caretOffset,
  drawText,
  measureText,
  textDirection,
  textRise,
  wrapText,
} from '../core/font';
import { magnify } from '../core/functions';
import { Bitmap } from '../core/raster';
import { graphemes } from '../core/scripts';
import { TextBlock } from './models';
import { TextAlign } from './types';

/** Extra pixels around inverse text, so the solid block frames it. */
const INVERSE_PADDING = 3;
/** Room kept after a line for the caret of a typing animation. */
const CARET_ROOM = 4;
const CARET_GAP = 2;

const ALIGN_OFFSET: Readonly<Record<'left' | 'center' | 'right', (free: number) => number>> = {
  left: () => 0,
  center: (free) => Math.floor(free / 2),
  right: (free) => free,
};

/** The room left of a line. A line that runs from right to left starts at the right. */
function alignOffset(align: TextAlign, line: string, free: number): number {
  if (align === 'center') return ALIGN_OFFSET.center(free);
  const isAtRight = (align === 'end') !== (textDirection(line) === 'rtl');
  return ALIGN_OFFSET[isAtRight ? 'right' : 'left'](free);
}

/** The start of a line, up to a number of code units but never half a character. */
function lineStart(line: string, length: number): string {
  if (length >= line.length) return line;
  let start = '';
  for (const char of graphemes(line)) {
    if (start.length + char.length > length) break;
    start += char;
  }
  return start;
}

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
  const rise = textRise(text);
  const height =
    (lineCount - 1) * FONT_METRICS.lineHeight +
    FONT_METRICS.glyphHeight +
    2 * (pad + rise) +
    (block.underline ? rise : 0);
  const bitmap = new Bitmap(contentWidth + 2 * pad, height);
  const ink = inverse ? 0 : 1;
  if (inverse) bitmap.fillRect(0, 0, bitmap.width, bitmap.height);

  let budget = block.visibleChars < 0 ? Infinity : block.visibleChars;
  let caretAt: [number, number] = [pad, pad + rise];
  lines.forEach((line, i) => {
    if (budget < 0) return;
    const shown = lineStart(line, budget);
    budget -= line.length + 1;
    const isRtl = textDirection(line) === 'rtl';
    const lineLeft = pad + alignOffset(block.align, line, contentWidth - measureText(line));
    const x = lineLeft + (isRtl ? measureText(line) - measureText(shown) : 0);
    const y = pad + rise + i * FONT_METRICS.lineHeight;
    drawText(bitmap, shown, x, y, {
      ink,
      underline: block.underline && shown === line,
    });
    const caret = x + caretOffset(shown, shown.length);
    caretAt = [isRtl ? caret - CARET_GAP : caret + (shown ? 1 : 0), y];
  });
  if (block.caret) {
    bitmap.fillRect(caretAt[0], caretAt[1] - 1, 1, FONT_METRICS.glyphHeight + 1, ink);
  }
  if (block.secondary && !inverse) {
    bitmap.quieten(0, 0, bitmap.width, bitmap.height);
  }
  return magnify(bitmap, block.magnify);
}
