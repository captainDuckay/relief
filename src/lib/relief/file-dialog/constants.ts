import { FileDialogMode } from './types';

/** The title and the default button of each kind of dialog. */
export const MODE_WORDS: Readonly<Record<FileDialogMode, { title: string; confirm: string }>> = {
  open: { title: 'Open', confirm: 'Open' },
  save: { title: 'Save As', confirm: 'Save' },
  folder: { title: 'Choose a Folder', confirm: 'Choose' },
};
