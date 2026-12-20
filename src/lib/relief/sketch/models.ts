import { Stroke } from './types';

/** What a sketch draws: its size, its strokes, and how far along them the pen has gone. */
export interface SketchDrawing {
  readonly width: number;
  readonly height: number;
  readonly strokes: readonly Stroke[];
  readonly drawn: number;
  readonly pen: number;
  readonly framed: boolean;
}
