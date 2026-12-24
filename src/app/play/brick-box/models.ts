import { PixelPoint } from '../../../lib/relief';

export interface Brick extends PixelPoint {
  readonly toX: number;
  readonly toY: number;
  /** Ticks it still rests before it sets off. */
  readonly wait: number;
}
