import { PixelPoint } from '../../../lib/relief';

/** A brick on the drawing: its top left stud and how many studs it covers. */
export interface PlacedBrick extends PixelPoint {
  readonly width: number;
  readonly height: number;
}

export interface BrickOrder {
  /** Such as `2×4`, short side first. */
  readonly size: string;
  readonly count: number;
}
