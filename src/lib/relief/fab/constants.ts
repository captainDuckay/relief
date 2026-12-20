import { FabMetrics } from './models';
import { FabSize } from './types';

export const FAB_SIZES: Record<FabSize, FabMetrics> = {
  md: { side: 28, radius: 8 },
  lg: { side: 36, radius: 10 },
};

/** A FAB floats higher than anything else on its plane. */
export const FAB_ELEVATION = 2.2;
