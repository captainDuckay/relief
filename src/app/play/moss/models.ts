import { PixelSize } from '../../../lib/relief';

/** How quickly a kind is fed and how quickly it withers. */
export interface MossRecipe {
  readonly feed: number;
  readonly wither: number;
}

/** What grows on the stage: food and moss for every tile, and room to work out the next step. */
export interface Culture extends PixelSize {
  readonly food: Float32Array;
  readonly moss: Float32Array;
  readonly spareFood: Float32Array;
  readonly spareMoss: Float32Array;
}
