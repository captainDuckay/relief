import { CommandDefinition, MenuLayout } from './models';
import { MenuSlot } from './types';

export const COMMANDS: readonly CommandDefinition[] = [
  {
    id: 'new-folder',
    label: 'New Folder',
    icon: 'folder',
    keys: 'mod+n',
    group: 'File',
  },
  { id: 'open', label: 'Open…', keys: 'mod+o', group: 'File' },
  {
    id: 'save',
    label: 'Save',
    keys: 'mod+s',
    group: 'Note Pad',
    allowInInputs: true,
  },
  {
    id: 'save-as',
    label: 'Save As…',
    keys: 'mod+shift+s',
    group: 'Note Pad',
    allowInInputs: true,
  },
  { id: 'close', label: 'Close Window', keys: 'mod+w', group: 'File' },
  { id: 'info', label: 'Get Info', keys: 'mod+i', group: 'File' },
  {
    id: 'trash',
    label: 'Move to Trash',
    icon: 'trash',
    keys: 'mod+backspace',
    group: 'File',
  },
  { id: 'undo', label: 'Undo', shownKeys: 'mod+z', group: 'Edit' },
  { id: 'cut', label: 'Cut', keys: 'mod+x', group: 'Edit' },
  { id: 'copy', label: 'Copy', keys: 'mod+c', group: 'Edit' },
  { id: 'paste', label: 'Paste', keys: 'mod+v', group: 'Edit' },
  { id: 'select-all', label: 'Select All', keys: 'mod+a', group: 'Note Pad' },
  { id: 'show-clipboard', label: 'Show Clipboard', group: 'Edit' },
  { id: 'empty-trash', label: 'Empty Trash…', icon: 'trash', group: 'Special' },
  {
    id: 'settings',
    label: 'System Settings…',
    icon: 'sliders',
    keys: 'mod+,',
    group: 'Special',
  },
  {
    id: 'lock',
    label: 'Lock Screen',
    icon: 'lock',
    keys: 'ctrl+mod+q',
    group: 'Special',
  },
  {
    id: 'log-out',
    label: 'Log Out',
    icon: 'power',
    keys: 'mod+shift+q',
    group: 'Special',
  },
  { id: 'about', label: 'About Relief', icon: 'sparkle', group: 'Help' },
  {
    id: 'shortcuts',
    label: 'Keyboard Shortcuts',
    icon: 'keyboard',
    shownKeys: 'mod+/',
    group: 'Help',
  },
];

export const MENU_LAYOUT: readonly MenuLayout[] = [
  {
    label: 'File',
    slots: [
      'new-folder',
      'open',
      'divider',
      'save',
      'save-as',
      'divider',
      'close',
      'info',
      'divider',
      'trash',
    ],
  },
  {
    label: 'Edit',
    slots: [
      'undo',
      'divider',
      'cut',
      'copy',
      'paste',
      'select-all',
      'divider',
      'show-clipboard',
    ],
  },
  {
    label: 'Special',
    slots: ['empty-trash', 'divider', 'settings', 'divider', 'lock', 'log-out'],
  },
  { label: 'Help', slots: ['shortcuts', 'about'] },
];

export const FILE_CONTEXT_SLOTS: readonly MenuSlot[] = [
  'open',
  'info',
  'divider',
  'cut',
  'copy',
  'paste',
  'divider',
  'trash',
];

export const DESKTOP_CONTEXT_SLOTS: readonly MenuSlot[] = [
  'new-folder',
  'show-clipboard',
  'divider',
  'settings',
  'empty-trash',
];

export const USER_MENU_SLOTS: readonly MenuSlot[] = [
  'settings',
  'divider',
  'lock',
  'log-out',
];
