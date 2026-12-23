import { WindowPlacement } from '../../../lib/relief';
import { WindowId } from '../apps/types';

export interface FocusRequest {
  readonly app: WindowId;
}

/** Asks a window to fill the desktop or half of it. */
export interface PlaceRequest {
  readonly app: WindowId;
  readonly placement: WindowPlacement;
}
