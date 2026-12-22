import { IconName } from '../core/icons';

/** One tab: its id, label and optional icon. */
export interface TabItem {
  readonly id: string;
  readonly label: string;
  readonly icon?: IconName;
}

/** Where a tab's bar runs, in tiles from the start of the tabs; `end` is exclusive. */
export interface TabBar {
  readonly start: number;
  readonly end: number;
}

/** Everything a tab is drawn from. */
export interface TabAppearance {
  readonly tab: TabItem;
  readonly active: boolean;
  readonly focusVisible: boolean;
}
