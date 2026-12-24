import { Bitmap, PixelPoint } from '../../../lib/relief';
import { Heading, Mood } from './types';

/** Someone who lives on the tiles. `x` is their middle, `y` the row their feet are on. */
export interface Resident extends PixelPoint {
  readonly id: number;
  readonly mood: Mood;
  readonly heading: Heading;
  /** Ticks left of what they are doing, for moods that pass by themselves. */
  readonly rest: number;
}

export interface Surroundings {
  readonly ground: Bitmap;
  readonly night: boolean;
  readonly visitor: PixelPoint | null;
}
