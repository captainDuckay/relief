import { contentWidth } from '../core/draw';
import { FOCUS_MARGIN } from '../core/constants';
import { MenuItem } from '../menu/models';
import { MenuBarMenu, MenuOverflow } from './models';

/** Horizontal padding inside a menu-bar title, matching `rl-menu variant="bar"`. */
const BAR_TITLE_PAD = 12;

/** How many tiles a menu-bar title takes, focus margin included. */
export const barMenuWidth = (label: string): number =>
  contentWidth(label) + BAR_TITLE_PAD + 2 * FOCUS_MARGIN;

/**
 * How many menus fit in `available` tiles, from the left. When some do
 * not, room is kept for the menu that holds them. An unmeasured bar
 * (available 0) shows them all.
 */
export function fitMenus(
  widths: readonly number[],
  available: number,
  moreWidth: number,
  gap: number,
): number {
  const total = (n: number) => widths.slice(0, n).reduce((sum, w) => sum + w + gap, 0);
  if (available <= 0 || total(widths.length) <= available) return widths.length;
  let fit = widths.length - 1;
  while (fit > 0 && total(fit) + moreWidth > available) fit--;
  return fit;
}

/**
 * Folds menus into one: each menu's name as a heading that cannot be
 * chosen, then its items, with a line between menus.
 */
export function foldMenus(menus: readonly MenuBarMenu[]): MenuOverflow {
  const items: MenuItem[] = [];
  const owners = new Map<MenuItem, string>();
  menus.forEach((menu, i) => {
    if (i > 0) items.push({ divider: true });
    items.push({ label: menu.label, disabled: true });
    for (const item of menu.items) {
      items.push(item);
      owners.set(item, menu.label);
    }
  });
  return { items, owners };
}
