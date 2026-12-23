import { breakableParts, drawText, measureText } from '../core/font';
import { FONT_METRICS, PATTERNS } from '../core/constants';
import { Bitmap } from '../core/raster';
import { LineBox, TextAreaDrawing, TextLine } from './models';

/** Tiles between the frame and the text on every side. */
const PAD = 5;
const LINE_HEIGHT = FONT_METRICS.ascent + 6;

const BASELINE_OFFSET = 3;
/** How far a selection that runs on past a line's end reaches beyond its last character. */
const LINE_BREAK_SELECTION = 3;

/**
 * The index just past the word starting at `from`, with the spaces after it,
 * or past its first character in a script without spaces.
 */
function wordEnd(text: string, from: number, end: number): number {
  let i = from;
  while (i < end && text[i] !== ' ') i++;
  const [first, ...rest] = breakableParts(text.slice(from, i));
  if (rest.length) return from + first.length;
  while (i < end && text[i] === ' ') i++;
  return i;
}

/** Wraps text at spaces to fit `width`, keeping every character's index. */
function wrapLines(text: string, width: number): TextLine[] {
  const lines: TextLine[] = [];
  let start = 0;
  for (const paragraph of text.split('\n')) {
    const end = start + paragraph.length;
    let lineStart = start;
    let lineEnd = start;
    for (let i = start; i < end;) {
      const next = wordEnd(text, i, end);
      const fits = measureText(text.slice(lineStart, next).trimEnd()) <= width;
      if (!fits && lineEnd > lineStart) {
        lines.push({ start: lineStart, end: lineEnd, text: text.slice(lineStart, lineEnd) });
        lineStart = lineEnd;
      }
      lineEnd = next;
      i = next;
    }
    lines.push({ start: lineStart, end, text: text.slice(lineStart, end) });
    start = end + 1;
  }
  return lines;
}

/** The lines of text in an area `areaWidth` pixels wide, inside its padding. */
export const layoutLines = (text: string, areaWidth: number): TextLine[] =>
  wrapLines(text, areaWidth - 2 * PAD);

/** The line a character index falls on. */
export function lineOf(lines: readonly TextLine[], index: number): number {
  const row = lines.findIndex((line) => index <= line.end);
  return row < 0 ? lines.length - 1 : row;
}

/** The character index in a line nearest `x` pixels from its start. */
export function indexInLine(line: TextLine, x: number): number {
  let best = line.start;
  let bestDistance = Math.abs(x);
  for (let i = line.start + 1; i <= line.end; i++) {
    const distance = Math.abs(measureText(line.text.slice(0, i - line.start)) - x);
    if (distance < bestDistance) {
      best = i;
      bestDistance = distance;
    }
  }
  return best;
}

/** The character index nearest a point in the tiled layout. */
export function indexAtPoint(lines: readonly TextLine[], x: number, y: number): number {
  const row = Math.max(0, Math.min(lines.length - 1, Math.floor((y - PAD) / LINE_HEIGHT)));
  return indexInLine(lines[row], x - PAD);
}

/** How far into its line a character index sits, in pixels. */
export function offsetInLine(line: TextLine, index: number): number {
  return measureText(line.text.slice(0, index - line.start));
}

/** Where the caret lands moving one line up or down from `head`, aiming for `goalX`. */
export function verticalTarget(
  lines: readonly TextLine[],
  head: number,
  step: -1 | 1,
  goalX: number,
  textLength: number,
): number {
  const next = lineOf(lines, head) + step;
  if (next < 0) return 0;
  if (next >= lines.length) return textLength;
  return indexInLine(lines[next], goalX);
}

const areaHeight = (rows: number, lineCount: number): number =>
  2 * PAD + Math.max(rows, lineCount) * LINE_HEIGHT;

/** The box of the line a character index falls on. */
export function lineBoxOf(lines: readonly TextLine[], index: number, rows: number): LineBox {
  const percent = 100 / areaHeight(rows, lines.length);
  return {
    top: (PAD + lineOf(lines, index) * LINE_HEIGHT) * percent,
    height: LINE_HEIGHT * percent,
  };
}

export function textAreaBitmap(d: TextAreaDrawing): Bitmap {
  const { width, lines, focused } = d;
  const height = areaHeight(d.rows, lines.length);
  const b = new Bitmap(width, height);
  const [start, end] = d.selection;
  b.frameRect(0, 0, width, height, 1);
  if (focused) b.frameRect(1, 1, width - 2, height - 2, 1);
  if (d.empty && d.placeholder) {
    drawText(b, d.placeholder, PAD, PAD + BASELINE_OFFSET, { clipRight: width - PAD });
    b.maskPattern(PAD, PAD, width - 2 * PAD, LINE_HEIGHT, PATTERNS.gray);
  }
  lines.forEach((line, row) => {
    const y = PAD + row * LINE_HEIGHT;
    drawText(b, line.text, PAD, y + BASELINE_OFFSET, { clipRight: width - PAD });
    if (focused && end > start && start <= line.end && end >= line.start) {
      const x0 = PAD + offsetInLine(line, Math.max(start, line.start));
      const runsOn = end > line.end ? LINE_BREAK_SELECTION : 0;
      const x1 = PAD + offsetInLine(line, Math.min(end, line.end)) + runsOn;
      b.invertRect(x0 - 1, y + 1, Math.max(1, x1 - x0 + 1), LINE_HEIGHT - 2);
    }
  });
  if (focused && start === end && d.caretOn) {
    const row = lineOf(lines, start);
    const x = PAD + offsetInLine(lines[row], start);
    b.fillRect(x - 1, PAD + row * LINE_HEIGHT + 1, 1, LINE_HEIGHT - 2, 'xor');
  }
  return b;
}
