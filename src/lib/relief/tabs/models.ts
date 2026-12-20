import { IconName } from '../core/icons';

/** One tab: its id, label and optional icon. */
export interface TabItem {
  readonly id: string;
  readonly label: string;
  readonly icon?: IconName;
}

/** Everything a tab is drawn from. */
export interface TabAppearance {
  readonly tab: TabItem;
  readonly active: boolean;
  readonly hovered: boolean;
  readonly focusVisible: boolean;
}
