import { BigIconName } from '../core/types';

export interface DockItem {
  readonly id: string;
  readonly label: string;
  readonly icon: BigIconName;
  /** Shows a dot beneath the icon. */
  readonly running?: boolean;
}
