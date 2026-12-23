import type { ValidationError } from '@angular/forms/signals';
import { contentInk, dither, inkBlit, quietenText } from '../core/draw';
import { caretOffset, drawText, measureText, textDirection } from '../core/font';
import { FONT_METRICS, ICON_SIZE } from '../core/constants';
import { icon } from '../core/icons';
import { Bitmap } from '../core/raster';
import { CLEAR_MARGIN, CLEAR_SIZE, FRAME_HEIGHT, FRAME_TOP } from './constants';
import { FieldInsets, TextFieldDrawing } from './models';
import { TextSelection } from './types';

const PAD = 8;
const SEARCH_PAD = PAD + 3;
const ICON_GAP = 4;
const OUTLINE_RADIUS = 4;
const SUPPORT_TOP = FRAME_TOP + FRAME_HEIGHT + 3;
const CARET_OVERHANG = 2;
/** Tiles kept between the caret and the end of the visible text when it scrolls. */
const CARET_LEAD = 3;
/** How far up the label must be before the border opens for it, and before a placeholder shows under it. */
const NOTCH_OPENS_AT = 0.5;
const PLACEHOLDER_SHOWS_AT = 0.9;
const FALLBACK_ERROR = 'Check this field';

export const easeOutCubic = (t: number): number => 1 - Math.pow(1 - t, 3);

/** The text a password field shows: one dot per character. */
export const maskedText = (value: string, password: boolean): string =>
  password ? '•'.repeat(value.length) : value;

/** The insets of the text and its icon; a search pill keeps room at the end for its clear box. */
export function fieldInsets(search: boolean, hasIcon: boolean): FieldInsets {
  const iconInset = search ? SEARCH_PAD : PAD;
  return {
    icon: iconInset,
    text: hasIcon ? iconInset + ICON_SIZE + ICON_GAP : PAD,
    end: search ? CLEAR_SIZE + 6 : PAD,
  };
}

/** Rows the field takes: the frame, and a line of support text under it when there is any. */
export const fieldHeight = (hasSupport: boolean): number =>
  hasSupport
    ? SUPPORT_TOP + Math.max(ICON_SIZE, FONT_METRICS.glyphHeight)
    : FRAME_TOP + FRAME_HEIGHT;

/** The message under the field: an explicit error, then a form error, then the hint. */
export function supportMessage(
  error: string,
  showError: boolean,
  errors: readonly ValidationError.WithOptionalFieldTree[],
  hint: string,
): string {
  if (error) return error;
  if (showError) return errors[0]?.message ?? FALLBACK_ERROR;
  return hint;
}

/** How far the text scrolls so the caret stays within `visible` pixels. */
export function caretScroll(text: string, caret: number, visible: number): number {
  return Math.max(0, measureText(text.slice(0, caret)) - visible + CARET_LEAD);
}

/** The character boundary nearest `x` pixels into the text, by Relief Sans metrics. */
export function nearestBoundary(text: string, x: number): number {
  if (textDirection(text) === 'rtl') {
    const distances = Array.from({ length: text.length + 1 }, (_, i) =>
      Math.abs(caretOffset(text, i) - x),
    );
    return distances.indexOf(Math.min(...distances));
  }
  for (let i = 0; i <= text.length; i++) {
    const right = measureText(text.slice(0, i));
    if (right >= x) {
      const left = i > 0 ? measureText(text.slice(0, i - 1)) : 0;
      return x - left < right - x ? Math.max(0, i - 1) : i;
    }
  }
  return text.length;
}

/** The run of non-space characters around `index`. */
export function wordAt(text: string, index: number): TextSelection {
  let start = index;
  let end = index;
  while (start > 0 && /\S/.test(text[start - 1])) start--;
  while (end < text.length && /\S/.test(text[end])) end++;
  return [start, end];
}

function drawFrame(b: Bitmap, f: TextFieldDrawing, thickness: number): void {
  const radius = f.search ? FRAME_HEIGHT / 2 : OUTLINE_RADIUS;
  b.frameRound(0, FRAME_TOP, f.width, FRAME_HEIGHT, radius, thickness);
  if (f.search && f.focused)
    b.frameRound(2, FRAME_TOP + 2, f.width - 4, FRAME_HEIGHT - 4, FRAME_HEIGHT / 2 - 2, 1);
}

/** The label climbs from inside the field into a notch it opens in the border. */
function drawLabel(b: Bitmap, f: TextFieldDrawing, capTop: number, thickness: number): void {
  if (!f.label || f.search) return;
  const y = Math.round(capTop * (1 - f.lift));
  const x = Math.round(f.insets.text + (PAD - f.insets.text) * f.lift);
  if (f.lift > NOTCH_OPENS_AT)
    b.fillRect(x - 2, 0, measureText(f.label) + 4, FRAME_TOP + thickness, 0);
  drawText(b, f.label, x, y, { ink: contentInk(f.disabled) });
}

function drawSelection(
  b: Bitmap,
  f: TextFieldDrawing,
  x0: number,
  capTop: number,
  clip: { left: number; right: number },
): void {
  const [start, end] = f.selection;
  const [startX, endX] = f.selection
    .map((index) => x0 + caretOffset(f.text, index))
    .sort((a, b) => a - b);
  const height = FONT_METRICS.glyphHeight + CARET_OVERHANG + 1;
  if (start !== end) {
    const from = Math.max(clip.left - 1, startX - 1);
    b.invertRect(from, capTop - CARET_OVERHANG, Math.min(clip.right, endX) - from, height);
  } else if (f.caretOn) {
    b.fillRect(Math.max(clip.left - 1, startX), capTop - CARET_OVERHANG, 1, height);
  }
}

function drawSupport(b: Bitmap, f: TextFieldDrawing): void {
  const ink = contentInk(f.disabled);
  let x = PAD;
  if (f.error) {
    inkBlit(b, icon('warning'), PAD, SUPPORT_TOP, ink);
    x += ICON_SIZE + ICON_GAP;
  }
  drawText(b, f.support, x, SUPPORT_TOP + 2, { clipRight: f.width, ink });
  if (!f.error) quietenText(b, x, SUPPORT_TOP + 2, f.width - x);
}

export function textFieldBitmap(f: TextFieldDrawing): Bitmap {
  const { width, insets } = f;
  const b = new Bitmap(width, f.height);
  const thickness = (f.focused || f.error) && !f.search ? 2 : 1;
  const capTop = FRAME_TOP + (FRAME_HEIGHT - FONT_METRICS.ascent) / 2;
  const ink = contentInk(f.disabled);

  drawFrame(b, f, thickness);
  if (f.disabled) dither(b, 0, 0, width, b.height);
  drawLabel(b, f, capTop, thickness);
  if (f.icon)
    inkBlit(b, icon(f.icon), insets.icon, FRAME_TOP + (FRAME_HEIGHT - ICON_SIZE) / 2, ink);
  if (f.clearBox) {
    const x = width - CLEAR_SIZE - CLEAR_MARGIN;
    const y = FRAME_TOP + (FRAME_HEIGHT - CLEAR_SIZE) / 2;
    inkBlit(b, icon('close'), x + 2, y + 2, ink);
  }

  const clip = { left: insets.text, right: width - insets.end + 2 };
  const x0 = insets.text - f.scroll;
  const clipping = { clipLeft: clip.left, clipRight: clip.right, ink };
  if (f.text) {
    drawText(b, f.text, x0, capTop, clipping);
  } else if (f.placeholder && (f.lift > PLACEHOLDER_SHOWS_AT || f.search)) {
    drawText(b, f.placeholder, x0, capTop, clipping);
    quietenText(b, insets.text, capTop, width - insets.text - insets.end);
  }
  if (f.focused) drawSelection(b, f, x0, capTop, clip);
  if (f.support) drawSupport(b, f);
  return b;
}
