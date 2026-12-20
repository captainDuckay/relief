import { FileEntry } from '../file-list/models';

/** A file chosen in an open dialog. */
export interface FileDialogOpen {
  readonly folder: string;
  readonly file: FileEntry;
  /** The folders from the top down to the file, joined with `/`. */
  readonly path: string;
}

/** A folder and name chosen in a save dialog. */
export interface FileDialogSave {
  readonly folder: string;
  readonly name: string;
  readonly path: string;
  /** The file already there under that name, which saving would replace. */
  readonly replaces: FileEntry | null;
}
