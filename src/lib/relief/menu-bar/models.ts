import { MenuItem } from '../menu/models';

export interface MenuBarMenu {
  readonly label: string;
  readonly items: readonly MenuItem[];
}

/** An item chosen from one of the bar's menus. */
export interface MenuBarSelection {
  readonly menu: string;
  readonly item: MenuItem;
}

/** The menus that did not fit, folded into one: their items, and which menu each came from. */
export interface MenuOverflow {
  readonly items: readonly MenuItem[];
  readonly owners: ReadonlyMap<MenuItem, string>;
}
