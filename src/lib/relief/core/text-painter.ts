import { PaintedText, TextStyle } from './models';
import { TextPainter } from './types';

/** The fonts that came closest to Relief Sans, then whatever the computer uses. */
const FAMILIES = 'Verdana, "DejaVu Sans", system-ui, sans-serif';
/** Room around the text, as a share of its size: tall marks and long tails reach past the font's own box. */
const ROOM = { above: 1.5, below: 0.75, sides: 0.5 };

let ctx: CanvasRenderingContext2D | null | undefined;

function canvasContext(): CanvasRenderingContext2D | null {
  if (ctx === undefined) {
    const canvas = typeof document === 'undefined' ? null : document.createElement('canvas');
    ctx = canvas?.getContext?.('2d', { willReadFrequently: true }) ?? null;
    if (typeof ctx?.fillText !== 'function' || typeof ctx.getImageData !== 'function') ctx = null;
  }
  return ctx;
}

/** Paints with the fonts of the browser. Null without a canvas that can write. */
const canvasPainter: TextPainter = (text: string, { size, weight }: TextStyle) => {
  const context = canvasContext();
  if (!context) return null;
  const font = `${weight} ${size}px ${FAMILIES}`;
  context.font = font;
  const width = Math.ceil(context.measureText(text).width + 2 * ROOM.sides * size);
  const height = Math.ceil((ROOM.above + ROOM.below) * size);
  const baseline = Math.round(ROOM.above * size);
  // A new size also clears the canvas and forgets the font.
  context.canvas.width = width;
  context.canvas.height = height;
  context.font = font;
  context.fillStyle = '#000';
  context.fillText(text, ROOM.sides * size, baseline);
  const { data } = context.getImageData(0, 0, width, height);
  return { width, height, baseline, data } satisfies PaintedText;
};

let painter: TextPainter | null = canvasPainter;
const forgetters = new Set<() => void>();

/**
 * Sets what paints the letters Relief Sans does not have, for a host with no
 * canvas or with fonts of its own. Null draws a box for each of them.
 * Call it before the first text is drawn: what is on the screen stays.
 */
export function setTextPainter(next: TextPainter | null): void {
  painter = next;
  forgetters.forEach((forget) => forget());
}

/** Runs `forget` whenever another painter is set. */
export function onTextPainterChange(forget: () => void): void {
  forgetters.add(forget);
}

export const paintText: TextPainter = (text, style) => painter?.(text, style) ?? null;
