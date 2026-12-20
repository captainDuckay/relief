import { MenuDismissal } from './types';

/** Whether focus goes back to where the menu was opened from after each dismissal. */
export const MENU_DISMISSAL_REFOCUSES: Record<MenuDismissal, boolean> = {
  escape: true,
  tab: false,
};
