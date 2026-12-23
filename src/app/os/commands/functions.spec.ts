import { IconName } from '../../../lib/relief';
import { MENU_LAYOUT } from './constants';
import { logOutLabel, menuBar, menuItems } from './functions';
import { CommandView } from './models';
import { CommandId } from './types';

describe('desktop commands', () => {
  const view: CommandView = {
    label: (id: CommandId) => id.toUpperCase(),
    shortcut: (id: CommandId) => (id === 'copy' ? '⌘C' : ''),
    icon: (id: CommandId): IconName | undefined => (id === 'trash' ? 'trash' : undefined),
    enabled: (id: CommandId) => id !== 'paste',
  };

  it('turns slots into menu items, with dividers between groups', () => {
    expect(menuItems(['copy', 'divider', 'paste'], view)).toEqual([
      {
        value: 'copy',
        label: 'COPY',
        icon: undefined,
        shortcut: '⌘C',
        disabled: false,
      },
      { divider: true },
      {
        value: 'paste',
        label: 'PASTE',
        icon: undefined,
        shortcut: undefined,
        disabled: true,
      },
    ]);
  });

  it('lays out every menu of the bar', () => {
    expect(menuBar(MENU_LAYOUT, view).map((menu) => menu.label)).toEqual([
      'File',
      'Edit',
      'Special',
      'Window',
      'Help',
    ]);
  });

  it('names who logs out', () => {
    expect(logOutLabel('Ada')).toBe('Log Out Ada…');
    expect(logOutLabel('')).toBe('Log Out…');
  });
});
