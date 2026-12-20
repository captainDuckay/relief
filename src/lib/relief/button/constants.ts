import { ButtonMetrics } from './models';
import { ButtonSize } from './types';

export const BUTTON_SIZES: Record<ButtonSize, ButtonMetrics> = {
  sm: { height: 16, pad: 7, radius: 5 },
  md: { height: 20, pad: 10, radius: 6 },
  lg: { height: 26, pad: 14, radius: 9 },
};

/** How high an elevated button floats, against 1 for the rest. */
export const ELEVATED_ELEVATION = 1.9;
