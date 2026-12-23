/** Where a window is put on the desktop: filling it, one half of it or one quarter. */
export type WindowPlacement =
  | 'full'
  | 'left'
  | 'right'
  | 'top-left'
  | 'top-right'
  | 'bottom-left'
  | 'bottom-right';

/** What a window's own menu can do with it. */
export type WindowCommand = WindowPlacement | 'back' | 'roll' | 'minimize' | 'close';
