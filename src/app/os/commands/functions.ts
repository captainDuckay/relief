import { MenuBarMenu, MenuItem } from '../../../lib/relief';
import { CommandView, MenuLayout } from './models';
import { MenuSlot } from './types';

export function menuItems(
  slots: readonly MenuSlot[],
  view: CommandView,
): MenuItem[] {
  return slots.map((slot) =>
    slot === 'divider'
      ? { divider: true }
      : {
          value: slot,
          label: view.label(slot),
          icon: view.icon(slot),
          shortcut: view.shortcut(slot) || undefined,
          disabled: !view.enabled(slot),
        },
  );
}

export const menuBar = (
  layout: readonly MenuLayout[],
  view: CommandView,
): MenuBarMenu[] =>
  layout.map((menu) => ({
    label: menu.label,
    items: menuItems(menu.slots, view),
  }));

export const logOutLabel = (firstName: string): string =>
  firstName ? `Log Out ${firstName}…` : 'Log Out…';
