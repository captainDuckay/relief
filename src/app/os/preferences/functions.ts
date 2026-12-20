import { Bitmap, PATTERNS, ReliefContrast } from '../../../lib/relief';
import { CONTRAST_STEPS, DENSE_BELOW_PX } from './constants';
import { Density, WallpaperPattern } from './types';

export const contrastFor = (brightness: number): ReliefContrast =>
  CONTRAST_STEPS.find(([from]) => brightness > from)?.[1] ?? 'ambient';

export const defaultDensity = (viewportWidth: number): Density =>
  viewportWidth < DENSE_BELOW_PX ? 'dense' : 'standard';

export function wallpaperBitmap(
  [width, height]: readonly number[],
  pattern: WallpaperPattern,
): Bitmap | null {
  if (pattern === 'plain' || !width || !height) return null;
  return new Bitmap(width, height).fillPattern(
    0,
    0,
    width,
    height,
    PATTERNS[pattern],
  );
}
