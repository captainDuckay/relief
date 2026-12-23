import { FileEntry } from '../file-list/models';

/** A file, and where it is. */
export interface FileDialogFile {
  readonly file: FileEntry;
  /** The folders from the top down to the file, joined with `/`. */
  readonly path: string;
}

/** What was chosen in an open dialog. */
export interface FileDialogOpen extends FileDialogFile {
  readonly folder: string;
  /** Every file that was chosen; the first is `file`. */
  readonly all: readonly FileDialogFile[];
}

/** A folder chosen in a folder dialog. */
export interface FileDialogFolder {
  readonly folder: string;
  readonly path: string;
}

/** A kind of file to show, by what the names look like. */
export interface FileFilter {
  readonly id: string;
  /** What it is called: "Pictures". */
  readonly label: string;
  /** What a name has to look like, such as `*.png`. One of them is enough. */
  readonly patterns: readonly string[];
}

/** A folder and name chosen in a save dialog. */
export interface FileDialogSave {
  readonly folder: string;
  readonly name: string;
  readonly path: string;
  /** The file already there under that name, which saving would replace. */
  readonly replaces: FileEntry | null;
}
