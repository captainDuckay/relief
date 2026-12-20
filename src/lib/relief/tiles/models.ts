import { PaintKind } from './types';

/** One paint of a tiles element, as recorded in the paint log. */
export interface PaintRecord {
  /** The tiles element that painted. */
  readonly element: Element;
  /** Tag of the nearest Relief component around the tiles, such as `rl-button`. */
  readonly owner: string;
  readonly kind: PaintKind;
  readonly durationMs: number;
  readonly litTiles: number;
  /** Device pixels of the ink and shadow canvases together. */
  readonly canvasPixels: number;
}
