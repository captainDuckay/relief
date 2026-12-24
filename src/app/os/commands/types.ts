export type CommandId =
  | 'new-folder'
  | 'open'
  | 'save'
  | 'save-as'
  | 'close'
  | 'info'
  | 'trash'
  | 'undo'
  | 'cut'
  | 'copy'
  | 'paste'
  | 'select-all'
  | 'show-clipboard'
  | 'empty-trash'
  | 'settings'
  | 'lock'
  | 'log-out'
  | 'about'
  | 'shortcuts';

export type MenuSlot = CommandId | 'divider';
