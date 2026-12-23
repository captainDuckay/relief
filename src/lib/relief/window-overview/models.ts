import { BigIconName } from '../core/types';

/** A window that can be gone to from the overview. */
export interface OverviewWindow {
  readonly id: string;
  /** Its title. */
  readonly label: string;
  readonly icon: BigIconName;
  /** The address of a program's own icon, shown as it is in place of `icon`. */
  readonly picture?: string;
  /** Other words the search finds it by, such as the name of its program. */
  readonly keywords?: readonly string[];
}

/** What a card shows, for drawing it. */
export interface WindowCardFace {
  /** Null leaves room for a program's own picture. */
  readonly icon: BigIconName | null;
  readonly label: string;
  readonly chosen: boolean;
}
