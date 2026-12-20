import { TextAlign } from './types';

/** Everything that decides how a block of text is set in tiles. */
export interface TextBlock {
  readonly text: string;
  /** Wrap at this many pixels; 0 keeps every line whole. */
  readonly wrapWidth: number;
  readonly align: TextAlign;
  /** Knock the text out of a solid block. */
  readonly inverse: boolean;
  readonly underline: boolean;
  /** A quarter of the tiles dithered away. */
  readonly secondary: boolean;
  /** Integer magnification of the glyphs. */
  readonly magnify: number;
  /** Characters shown so far; negative shows everything. */
  readonly visibleChars: number;
  readonly caret: boolean;
  readonly padding: number;
}
