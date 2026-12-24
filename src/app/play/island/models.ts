import { PixelSize } from '../../../lib/relief';

/** Land as a height for every tile, from 0 for the deep to 1 for the highest peak. */
export interface Terrain extends PixelSize {
  readonly heights: Float32Array;
}
