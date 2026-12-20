import { MenuItem } from '../../../lib/relief';

export const CLOCK_TICK_MS = 1000;

export const FILE_MENU: readonly MenuItem[] = [
  { value: 'new', label: 'New plane', icon: 'plus', shortcut: '⌘N' },
  { value: 'open', label: 'Open…', icon: 'folder', shortcut: '⌘O' },
  { divider: true },
  { value: 'close', label: 'Close', shortcut: '⌘W' },
];

export const EDIT_MENU: readonly MenuItem[] = [
  { value: 'undo', label: 'Undo', shortcut: '⌘Z' },
  { divider: true },
  { value: 'cut', label: 'Cut', shortcut: '⌘X' },
  { value: 'copy', label: 'Copy', shortcut: '⌘C' },
  { value: 'paste', label: 'Paste', shortcut: '⌘V' },
  { value: 'clear', label: 'Clear', disabled: true },
];

export const VIEW_PITCHES: readonly { pitch: number; label: string }[] = [
  { pitch: 2, label: 'Dense' },
  { pitch: 3, label: 'Standard' },
  { pitch: 4, label: 'Large' },
  { pitch: 6, label: 'Monument' },
];

export const TILT_ITEM_VALUE = 'tilt';
