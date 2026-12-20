import { IconName } from '../core/icons';
import { ClipboardMode } from './types';

/** Something that can be cut, copied and pasted: a file, a note, a shape. */
export interface ClipboardItem {
  readonly id: string;
  readonly label: string;
  readonly icon?: IconName;
  /** What sort of thing it is, as the clipboard viewer says: `Text document`. */
  readonly kind?: string;
  readonly data?: unknown;
}

/** What is on the clipboard. */
export interface ClipboardContents<T extends ClipboardItem = ClipboardItem> {
  readonly items: readonly T[];
  readonly mode: ClipboardMode;
  /** Where the items came from, for example a folder id, so a cut can remove them there. */
  readonly source: string | null;
}
