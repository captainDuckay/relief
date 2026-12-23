import { Bitmap } from '../core/raster';
import { BigIconName } from '../core/types';

export interface SwitcherApp {
  readonly id: string;
  readonly label: string;
  readonly icon: BigIconName;
  /** The address of a program's own icon, shown as it is in place of `icon`. */
  readonly picture?: string;
}

/** Where a program's own icon lies on the switcher's panel, in tiles. */
export interface SwitcherPicture {
  readonly src: string;
  readonly fallback: Bitmap;
  readonly left: string;
  readonly top: string;
}
