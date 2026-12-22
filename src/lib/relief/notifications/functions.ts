import { FONT_METRICS, ICON_SIZE } from '../core/constants';
import { drawText, measureText, truncateText } from '../core/font';
import { icon } from '../core/icons';
import { Bitmap } from '../core/raster';
import { ReliefNotification } from './models';

const LINE_HEIGHT = FONT_METRICS.ascent + 6;
const MAX_BODY_LINES = 2;
const PADDING = 8;
const CONTENT_TOP = 7;
const ICON_TEXT_GAP = 6;
const CORNER_RADIUS = 5;
const SHADOW_INSET = 4;
const CLOSE_BOX_RIGHT = 15;
const CLOSE_BOX_TOP = 6;
const CLOSE_BOX_SIZE = 7;
const TIME_GAP = 6;
const TITLE_GAP = 4;
const VERTICAL_PADDING = 14;

/** Breaks text into at most `maxLines` lines that fit `width`; what is cut ends in "…". */
export function wrapLines(text: string, width: number, maxLines = MAX_BODY_LINES): string[] {
  const lines: string[] = [];
  let line = '';
  for (const word of text.trimEnd().split(' ')) {
    const next = line ? `${line} ${word}` : word;
    const onLastLine = lines.length === maxLines - 1;
    if (measureText(next) <= width || !line || onLastLine) line = next;
    else {
      lines.push(line);
      line = word;
    }
  }
  if (line) lines.push(line);
  return lines.map((cut) => truncateText(cut, width));
}

/** The ids in `timers` that are no longer among `ids`. */
export const departedIds = (
  timers: ReadonlyMap<string, unknown>,
  ids: ReadonlySet<string>,
): string[] => [...timers.keys()].filter((id) => !ids.has(id));

/** A card: a rounded frame with a hard shadow, the icon, title, time, close box and up to two lines of text. */
export function drawNotificationCard(note: ReliefNotification, width: number): Bitmap {
  const textX = note.icon ? PADDING + ICON_SIZE + ICON_TEXT_GAP : PADDING;
  const body = note.body ? wrapLines(note.body, width - PADDING - textX) : [];
  const height = VERTICAL_PADDING + LINE_HEIGHT * (1 + body.length);
  const bitmap = new Bitmap(width, height + 1);
  bitmap.frameRound(0, 0, width - 1, height, CORNER_RADIUS, 1);
  bitmap.hline(SHADOW_INSET, height, width - 2 * SHADOW_INSET);
  bitmap.vline(width - 1, SHADOW_INSET, height - 2 * SHADOW_INSET);
  if (note.icon) bitmap.blit(icon(note.icon), PADDING, CONTENT_TOP);
  const closeX = width - CLOSE_BOX_RIGHT;
  const timeWidth = note.time ? measureText(note.time) : 0;
  const titleRight = closeX - (note.time ? timeWidth + TIME_GAP + TITLE_GAP : TITLE_GAP);
  drawText(bitmap, truncateText(note.title, titleRight - textX), textX, CONTENT_TOP);
  if (note.time) drawText(bitmap, note.time, closeX - TIME_GAP - timeWidth, CONTENT_TOP);
  drawCloseBox(bitmap, closeX);
  body.forEach((line, i) => drawText(bitmap, line, textX, CONTENT_TOP + LINE_HEIGHT * (i + 1)));
  return bitmap;
}

function drawCloseBox(bitmap: Bitmap, x: number): void {
  const y = CLOSE_BOX_TOP;
  bitmap.frameRect(x, y, CLOSE_BOX_SIZE, CLOSE_BOX_SIZE, 1);
  bitmap.line(x + 2, y + 2, x + 4, y + 4);
  bitmap.line(x + 4, y + 2, x + 2, y + 4);
}
