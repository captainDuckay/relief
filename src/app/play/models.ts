import { Bitmap, PixelPoint } from '../../lib/relief';

export interface StageLayer {
  readonly bitmap: Bitmap;
  readonly elevation: number;
  /** How far the layer is moved over the plane, in whole tiles. */
  readonly offset: PixelPoint;
}

/** A piece of a pointer's path over the stage, in tiles. */
export interface StageStroke {
  readonly from: PixelPoint;
  readonly to: PixelPoint;
  /** The pointer has just been pressed. */
  readonly first: boolean;
}
