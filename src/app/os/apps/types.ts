export type AppId =
  | 'finder'
  | 'documents'
  | 'calculator'
  | 'readme'
  | 'notepad'
  | 'clipboard'
  | 'settings';

/** A window of a program that is not part of the desktop. */
export type ProgramWindowId = `program-${number}`;

export type WindowId = AppId | ProgramWindowId;
