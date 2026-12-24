import { BigIconName } from '../core/types';

/** What a desktop icon shows, for drawing it. */
export interface DesktopIconFace {
  readonly icon: BigIconName;
  readonly label: string;
  readonly selected: boolean;
  readonly focusVisible: boolean;
}
