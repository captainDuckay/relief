import { IconName } from '../core/icons';
import { FabSize } from './types';

/** The square a FAB stands in, in pixels. */
export interface FabMetrics {
  readonly side: number;
  readonly radius: number;
}

export interface FabDrawing {
  readonly icon: IconName;
  /** Visible text; empty for a plain square FAB. */
  readonly text: string;
  readonly size: FabSize;
  readonly focusVisible: boolean;
}
