import type { PATTERNS } from './constants';
import type { PaintedText, TextStyle } from './models';

/** An 8×8 fill pattern, one byte per row, most significant bit on the left. */
export type Pattern = readonly [number, number, number, number, number, number, number, number];

export type PatternName = keyof typeof PATTERNS;

/** What a pixel holds: unlit, lit, or lit in quiet ink (see `QUIET_INK`). */
export type PixelInk = 0 | 1 | 2;

/** Value written by a drawing call: light a pixel, clear it, or flip it. */
export type Ink = PixelInk | 'xor';

/**
 * How a source bitmap lands on another:
 * - `or` lights the source's lit pixels
 * - `quiet` lights them in quiet ink
 * - `clear` clears them (knock-out)
 * - `xor` flips them
 * - `copy` writes lit and unlit alike
 */
export type BlitMode = 'or' | 'quiet' | 'clear' | 'xor' | 'copy';

/** How a rounded shape is drawn: filled, as a one-pixel outline, or knocked out. */
export type ShapeMode = 'fill' | 'frame' | 'clear';

/** The look a tile gets from the device pixels it covers: the resolution tiers of the brand guide. */
export type Tier = 'grid' | 'relief' | 'monument';

/** Paints text large, for Relief to fit to its tiles. Null when it has nothing to paint with. */
export type TextPainter = (text: string, style: TextStyle) => PaintedText | null;

/**
 * How a piece of text is drawn: from Relief Sans, or fitted from an ordinary
 * font as a letter, as a character of a square script, as an emoji, or as a
 * word whose letters join.
 */
export type PieceKind = 'own' | 'letter' | 'square' | 'emoji' | 'word';

/** Where a character stands in a cell wider than itself. */
export type CellAlign = 'left' | 'center' | 'right';

export type TextDirection = 'ltr' | 'rtl';

export type RevealDirection = 'none' | 'right' | 'left' | 'down' | 'up' | 'diagonal' | 'scatter';

export type BigIconName =
  | 'folder'
  | 'folder-open'
  | 'document'
  | 'text'
  | 'picture'
  | 'app'
  | 'disk'
  | 'trash'
  | 'trash-full'
  | 'mail'
  | 'clock'
  | 'paint'
  | 'calculator'
  | 'settings'
  | 'terminal'
  | 'music'
  | 'caution'
  | 'stop'
  | 'lock'
  | 'power'
  | 'note';
