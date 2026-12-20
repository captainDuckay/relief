import { IconName } from '../core/icons';
import { FabSize } from '../fab/types';

export interface FabMenuItem {
  readonly id: string;
  readonly label: string;
  readonly icon: IconName;
}

export interface FabMenuButtonDrawing {
  readonly icon: IconName;
  readonly size: FabSize;
  readonly open: boolean;
  readonly focusVisible: boolean;
}
