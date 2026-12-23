import { BigIconName } from '../core/types';

/** A program that can be started. */
export interface LauncherApp {
  readonly id: string;
  readonly label: string;
  readonly icon: BigIconName;
  /** The address of a program's own icon, shown as it is in place of `icon`. */
  readonly picture?: string;
  /** Other words the search finds it by, such as "internet". */
  readonly keywords?: readonly string[];
}
