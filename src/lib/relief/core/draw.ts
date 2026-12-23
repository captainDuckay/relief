import { FOCUS_MARGIN, FONT_METRICS, ICON_SIZE, PATTERNS, QUIET_INK } from './constants';
import { drawText, measureText, textBitmap, textRise } from './font';
import { IconName, icon } from './icons';
import { ContentOptions } from './models';
import { Bitmap } from './raster';
import { BlitMode, Pattern, PixelInk, ShapeMode } from './types';

/** Pixels between an icon and its label. */
const CONTENT_GAP = 4;

const INK_BLIT: Readonly<Record<PixelInk, BlitMode>> = {
  0: 'clear',
  1: 'or',
  [QUIET_INK]: 'quiet',
};

/** The ink of text and icons on the plane: quiet when disabled, so letters stay whole. */
export function contentInk(disabled: boolean): PixelInk {
  return disabled ? QUIET_INK : 1;
}

/** Stamps an icon or mark in an ink. */
export function inkBlit(b: Bitmap, source: Bitmap, x: number, y: number, ink: PixelInk): void {
  b.blit(source, x, y, INK_BLIT[ink]);
}

/** A one-pixel ring with a pixel of space around a shape: keyboard focus. */
export function focusRing(b: Bitmap, x: number, y: number, w: number, h: number, r: number): void {
  b.frameRound(
    x - FOCUS_MARGIN,
    y - FOCUS_MARGIN,
    w + 2 * FOCUS_MARGIN,
    h + 2 * FOCUS_MARGIN,
    r > 0 ? r + FOCUS_MARGIN : 0,
    1,
  );
}

/** Dithers half of the lit pixels away: the Relief way to say "unavailable". */
export function dither(
  b: Bitmap,
  x: number,
  y: number,
  w: number,
  h: number,
  pattern: Pattern = PATTERNS.gray,
): void {
  b.maskPattern(x, y, w, h, pattern);
}

/** Stamps a bitmap with a one-pixel clear halo, so it stays legible on top of a pattern. */
function haloBlit(b: Bitmap, source: Bitmap, x: number, y: number, ink: PixelInk = 1): void {
  b.blit(source.dilate(1), x - 1, y - 1, 'clear');
  inkBlit(b, source, x, y, ink);
}

/** Turns a line of text quiet, with the rows its taller scripts reach above and below it. */
export function quietenText(b: Bitmap, x: number, capTop: number, width: number): void {
  b.quieten(x, capTop - 1, width, FONT_METRICS.glyphHeight + 2);
}

/** Draws text with a one-pixel clear halo around every glyph. */
export function haloText(b: Bitmap, text: string, x: number, y: number, ink: PixelInk = 1): void {
  haloBlit(b, textBitmap(text), x, y - textRise(text), ink);
}

/** Draws an icon with a one-pixel clear halo around it. */
export function haloIcon(b: Bitmap, name: IconName, x: number, y: number, ink: PixelInk = 1): void {
  haloBlit(b, icon(name), x, y, ink);
}

/** Lays out an optional icon followed by a label; returns the content width. */
export function contentWidth(label: string, iconName?: IconName | null, gap = CONTENT_GAP): number {
  const textW = label ? measureText(label) : 0;
  const iconW = iconName ? ICON_SIZE : 0;
  return textW + iconW + (textW && iconW ? gap : 0);
}

/** Draws an icon and label side by side, vertically centred on the caps. */
export function drawContent(b: Bitmap, o: ContentOptions): void {
  let x = o.x;
  const gap = o.gap ?? CONTENT_GAP;
  const haloed = o.halo && o.ink !== 0;
  if (o.icon) {
    const iy = o.capTop + Math.floor((FONT_METRICS.ascent - ICON_SIZE) / 2);
    if (haloed) haloIcon(b, o.icon, x, iy, o.ink);
    else inkBlit(b, icon(o.icon), x, iy, o.ink);
    x += ICON_SIZE + (o.label ? gap : 0);
  }
  if (o.label) {
    if (haloed) haloText(b, o.label, x, o.capTop, o.ink);
    else drawText(b, o.label, x, o.capTop, { ink: o.ink });
  }
}

/** Keeps the lit pixels of `source` that fall inside `shape`, a bitmap of the same size. */
export function clipToShape(source: Bitmap, shape: Bitmap): Bitmap {
  const clipped = new Bitmap(source.width, source.height);
  for (let i = 0; i < clipped.data.length; i++) clipped.data[i] = source.data[i] & shape.data[i];
  return clipped;
}

/** A pattern filling a shape: the shape's size, lit where both the shape and the pattern are. */
export function patternIn(shape: Bitmap, pattern: Pattern): Bitmap {
  const { width, height } = shape;
  return clipToShape(new Bitmap(width, height).fillPattern(0, 0, width, height, pattern), shape);
}

/** Fills a rounded rectangle with a pattern, clipped to its corners. */
export function fillRoundPattern(
  b: Bitmap,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  pattern: Pattern,
): void {
  b.blit(patternIn(new Bitmap(b.width, b.height).fillRound(x, y, w, h, r), pattern), 0, 0, 'or');
}

/**
 * A rounded rectangle whose leading and trailing corners have different
 * radii, filled or framed: the halves of a split button, the ends of a
 * connected group.
 */
export function roundSides(
  b: Bitmap,
  x: number,
  y: number,
  w: number,
  h: number,
  left: number,
  right: number,
  mode: ShapeMode = 'fill',
): void {
  const half = Math.floor(w / 2);
  const shape = (r: number) => {
    const t = new Bitmap(w, h);
    if (mode === 'frame') t.frameRound(0, 0, w, h, r, 1);
    else t.fillRound(0, 0, w, h, r);
    return t;
  };
  const leading = shape(left);
  const trailing = shape(right);
  const out = new Bitmap(w, h);
  for (let j = 0; j < h; j++) {
    for (let i = 0; i < w; i++) if ((i < half ? leading : trailing).get(i, j)) out.set(i, j);
  }
  b.blit(out, x, y, mode === 'clear' ? 'clear' : 'or');
}
