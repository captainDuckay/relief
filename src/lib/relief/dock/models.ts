import { BigIconName } from '../core/types';

export interface DockItem {
  readonly id: string;
  readonly label: string;
  readonly icon: BigIconName;
  /** The address of a program's own icon, shown as it is in place of `icon`. */
  readonly picture?: string;
  /** Shows a dot beneath the icon. */
  readonly running?: boolean;
  /** The app has something to say: the dot becomes a bar as wide as the icon. */
  readonly attention?: boolean;
}
