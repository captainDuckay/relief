import { IconName } from '../core/icons';

/** A place a navigation rail or bar leads to. */
export interface NavDestination {
  readonly id: string;
  readonly label: string;
  readonly icon: IconName;
  /** A count to badge the destination with, or 0 for a dot. */
  readonly badge?: number;
}

/** Everything a rail destination is drawn from. */
export interface NavDestinationAppearance {
  readonly destination: NavDestination;
  readonly current: boolean;
  readonly hovered: boolean;
  readonly focusVisible: boolean;
}
