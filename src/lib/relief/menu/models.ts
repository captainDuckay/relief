import { IconName } from '../core/icons';
import { MenuVariant } from './types';

/** One row of a menu: a choice, or a divider between groups of them. */
export interface MenuItem {
  readonly value?: string;
  readonly label?: string;
  readonly icon?: IconName;
  /** Shown right-aligned, for example a key combination. */
  readonly shortcut?: string;
  readonly disabled?: boolean;
  readonly divider?: boolean;
  /** Shows a tick in front of the label. */
  readonly checked?: boolean;
}

/** How big a menu panel is, and the top of each of its rows, in bitmap pixels. */
export interface MenuLayout {
  readonly width: number;
  readonly height: number;
  readonly tops: readonly number[];
}

/** A row's box as a percentage of the panel bitmap, for a native button laid over it. */
export interface MenuRow {
  readonly top: number;
  readonly height: number;
}

/** Everything a menu's trigger is drawn from. */
export interface MenuTrigger {
  readonly label: string;
  readonly icon: IconName | null;
  /** Leaves room for a picture in place of the icon and the label. */
  readonly pictured?: boolean;
  /** A dot in the corner: something wants to be looked at. For `bar`. */
  readonly marked?: boolean;
  readonly variant: MenuVariant;
  readonly open: boolean;
  readonly pressed: boolean;
  readonly focusVisible: boolean;
  readonly disabled: boolean;
}
