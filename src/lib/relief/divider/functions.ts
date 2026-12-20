import { Bitmap } from '../core/raster';
import { DividerVariant } from './types';

/** A rule `width` tiles long; a double rule is two lines with a row of space between. */
export function dividerBitmap(width: number, variant: DividerVariant): Bitmap {
  const rule = new Bitmap(width, variant === 'double' ? 3 : 1);
  if (variant === 'dotted') rule.dottedHline(0, 0, width);
  else rule.hline(0, 0, width);
  if (variant === 'double') rule.hline(0, 2, width);
  return rule;
}
