import { IconName } from '../core/icons';

/** A place a navigation drawer leads to, optionally starting a new section. */
export interface DrawerDestination {
  readonly id: string;
  readonly label: string;
  readonly icon: IconName;
  /** A count, or a short word, at the end of the row. */
  readonly badge?: number | string;
  /** Starts a new section with this heading. */
  readonly section?: string;
}

/** Everything a drawer row is drawn from, its width in tiles. */
export interface DrawerRowAppearance {
  readonly destination: DrawerDestination;
  readonly width: number;
  readonly current: boolean;
  readonly hovered: boolean;
  readonly focusVisible: boolean;
}
